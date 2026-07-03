/**
 * AST Analyzer
 * Parses and traverses Solidity AST for pattern detection
 */

import { parse } from "@solidity-parser/parser";
import { SourceLocation } from "../types";

export interface ASTNode {
  type: string;
  name?: string;
  operator?: string;
  expression?: ASTNode;
  left?: ASTNode;
  right?: ASTNode;
  arguments?: ASTNode[];
  members?: ASTNode[];
  body?: ASTNode[];
  statements?: ASTNode[];
  [key: string]: any;
}

export interface ParsedContract {
  name: string;
  source: string;
  filePath: string;
  ast: ASTNode;
  functions: FunctionNode[];
  stateVariables: StateVariableNode[];
  modifiers: ModifierNode[];
}

export interface FunctionNode {
  name: string;
  visibility: string;
  stateMutability: string;
  parameters: ParameterNode[];
  body: ASTNode[];
  isConstructor: boolean;
  modifiers: string[];
  lineStart: number;
  lineEnd: number;
}

export interface CodeLocation {
  line: number;
  column: number;
  endLine: number;
  endColumn: number;
  source: string;
}

export interface ExternalCall {
  name: string;
  line: number;
  column: number;
  type: 'call' | 'delegatecall' | 'staticcall' | 'transfer' | 'send';
  location: CodeLocation;
  isChecked: boolean;
}

export interface StateModification {
  variable: string;
  line: number;
  column: number;
  type: 'assignment' | 'increment' | 'decrement';
  location: CodeLocation;
}

export interface StateVariableNode {
  name: string;
  type: string;
  visibility: string;
  immutable: boolean;
  value?: ASTNode;
  line: number;
}

export interface ModifierNode {
  name: string;
  parameters: ParameterNode[];
  body: ASTNode[];
}

export interface ParameterNode {
  name: string;
  type: string;
}

export class ASTAnalyzer {
  private contract: ParsedContract | null = null;

  /**
   * Parse Solidity contract source
   */
  parse(source: string, filePath: string, contractName: string): ParsedContract {
    try {
      const ast = parse(source, { loc: true, range: true });
      
      const contract = {
        name: contractName,
        source,
        filePath,
        ast,
        functions: this.extractFunctions(ast),
        stateVariables: this.extractStateVariables(ast),
        modifiers: this.extractModifiers(ast)
      };

      this.contract = contract;
      return contract;
    } catch (error) {
      console.error(`Failed to parse contract ${contractName}:`, error);
      throw error;
    }
  }

  /**
   * Extract all functions from AST
   */
  private extractFunctions(ast: ASTNode): FunctionNode[] {
    const functions: FunctionNode[] = [];
    this.walkAST(ast, (node: ASTNode) => {
      if (node.type === "FunctionDefinition") {
        functions.push({
          name: node.name || "constructor",
          visibility: node.visibility || "internal",
          stateMutability: node.stateMutability || "nonpayable",
          parameters: node.parameters?.params?.map((p: any) => ({
            name: p.name,
            type: p.typeName?.namePath || "unknown"
          })) || [],
          body: (node.body as any)?.statements || node.body || [],
          isConstructor: node.isConstructor || node.name === null,
          modifiers: node.modifiers?.map((m: any) => m.name) || [],
          lineStart: node.loc?.start?.line || 0,
          lineEnd: node.loc?.end?.line || 0
        });
      }
    });
    return functions;
  }

  /**
   * Extract state variables
   */
  private extractStateVariables(ast: ASTNode): StateVariableNode[] {
    const variables: StateVariableNode[] = [];
    this.walkAST(ast, (node: ASTNode) => {
      if (node.type === "StateVariableDeclaration") {
        node.variables?.forEach((v: any) => {
          variables.push({
            name: v.name,
            type: v.typeName?.namePath || "unknown",
            visibility: v.visibility || "internal",
            immutable: v.isImmutable || false,
            value: v.expression,
            line: node.loc?.start?.line || 0
          });
        });
      }
    });
    return variables;
  }

  /**
   * Extract modifiers
   */
  private extractModifiers(ast: ASTNode): ModifierNode[] {
    const modifiers: ModifierNode[] = [];
    this.walkAST(ast, (node: ASTNode) => {
      if (node.type === "ModifierDefinition") {
        modifiers.push({
          name: node.name || "unknown",
          parameters: node.parameters?.params?.map((p: any) => ({
            name: p.name,
            type: p.typeName?.namePath || "unknown"
          })) || [],
          body: (node.body as any)?.statements || node.body || []
        });
      }
    });
    return modifiers;
  }

  /**
   * Walk entire AST and apply visitor function
   */
  walkAST(node: ASTNode | null, visitor: (node: ASTNode) => void): void {
    if (!node) return;
    
    visitor(node);
    
    if (Array.isArray(node)) {
      node.forEach((n: ASTNode) => this.walkAST(n, visitor));
      return;
    }

    for (const key in node) {
      if (key === "loc" || key === "range") continue;
      
      const value = node[key];
      if (value && typeof value === "object") {
        if (Array.isArray(value)) {
          value.forEach((item: any) => {
            if (item && typeof item === "object") {
              this.walkAST(item, visitor);
            }
          });
        } else {
          this.walkAST(value as ASTNode, visitor);
        }
      }
    }
  }

  /**
   * Find all external calls with detailed location info
   */
  findExternalCalls(functionBody: ASTNode[]): ExternalCall[] {
    const calls: ExternalCall[] = [];
    
    functionBody.forEach(stmt => {
      this.walkAST(stmt, (node: ASTNode) => {
        if (node.type === "FunctionCall") {
          const line = node.loc?.start?.line || 0;
          const column = node.loc?.start?.column || 0;
          const endLine = node.loc?.end?.line || line;
          const endColumn = node.loc?.end?.column || column;
          
          let callName = "";
          
          if (node.expression?.type === "MemberAccess") {
            const obj = node.expression.object?.name || node.expression.object?.namePath || "";
            const prop = node.expression.property?.name || node.expression.property?.namePath || "";
            callName = obj ? `${obj}.${prop}` : prop;
          } else if (node.expression?.namePath) {
            callName = node.expression.namePath;
          } else if (node.expression?.name) {
            // Direct function call like require(), assert(), etc.
            callName = node.expression.name;
          } else if (node.names) {
            callName = node.names.join(".");
          } else {
            // Fallback: extract from source - get the function name before the opening parenthesis
            const sourceLine = this.extractSourceAtLocation(line).trim();
            const parenIndex = sourceLine.indexOf('(');
            if (parenIndex > 0) {
              // Extract everything before the first parenthesis and get the last word
              const beforeParen = sourceLine.substring(0, parenIndex).trim();
              const words = beforeParen.split(/\s+/);
              callName = words[words.length - 1] || "unknown_call";
            } else {
              callName = "unknown_call";
            }
          }
          
          // Skip Solidity built-in functions that are not external calls
          const builtInFunctions = [
            'require', 'assert', 'revert', 'keccak256', 'sha256', 'ripemd160', 'ecrecover', 'addmod', 'mulmod', 'blockhash',
            // Math operations
            'min', 'max', 'average', 'abs', 'sqrt', 'mod',
            // String/Bytes operations
            'length', 'concat', 'slice', 'compare', 'tostring', 'tohexstring',
            // OpenZeppelin utilities
            'functioncall', 'functioncallwithvalue', 'iscontract', 'sendvalue', 'sendvaluesafe',
            // Arrays operations
            'unsafeaccess', 'unsafesetlength', 'push', 'pop', 'shift', 'unshift',
            // Memory utilities
            'getfreememorypointer', 'allocate', 'copy',
            // SafeMath
            'add', 'sub', 'mul', 'div',
            // Common checks
            'haserole', 'getchainid', 'getschedule', 'getadmin', 'getoperations',
            // Internal wrappers (lowercase)
            'delegatecall', 'staticcall', 'getchain', 'hasrole', 'encode', 'decode',
            // Proxy/Upgrades
            'implementation', 'admin', 'beacon', 'initcode',
            // Common view/pure utilities
            'balanceof', 'allowance', 'totalsupply', 'decimals', 'symbol', 'name',
            'owner', 'ispending', 'isexecuted', 'iscancelled',
            // Misc utilities
            'log', 'log1', 'log2', 'log3', 'log4'
          ];
          if (builtInFunctions.includes(callName.toLowerCase())) {
            return;
          }
          
          // Determine call type
          let callType: 'call' | 'delegatecall' | 'staticcall' | 'transfer' | 'send' = 'call';
          if (callName.includes('delegatecall')) callType = 'delegatecall';
          else if (callName.includes('staticcall')) callType = 'staticcall';
          else if (callName.includes('transfer')) callType = 'transfer';
          else if (callName.includes('send')) callType = 'send';
          
          calls.push({
            name: callName,
            line,
            column,
            type: callType,
            location: {
              line,
              column,
              endLine,
              endColumn,
              source: this.extractSourceAtLocation(line)
            },
            isChecked: false
          });
        }
      });
    });

    return calls;
  }

  /**
   * Find all function calls in a function body
   */
  findFunctionCalls(functionBody: ASTNode[]): Array<{
    name: string;
    arguments: ASTNode[];
    line: number;
  }> {
    const calls: Array<{ name: string; arguments: ASTNode[]; line: number }> = [];
    
    functionBody.forEach(stmt => {
      this.walkAST(stmt, (node: ASTNode) => {
        if (node.type === "FunctionCall") {
          calls.push({
            name: node.expression?.namePath || "unknown",
            arguments: node.arguments || [],
            line: node.loc?.start?.line || 0
          });
        }
      });
    });

    return calls;
  }

  /**
   * Find all state variable accesses
   */
  findStateAccesses(functionBody: ASTNode[]): Array<{
    name: string;
    line: number;
    isWrite: boolean;
  }> {
    const accesses: Array<{ name: string; line: number; isWrite: boolean }> = [];
    
    functionBody.forEach(stmt => {
      this.walkAST(stmt, (node: ASTNode) => {
        if (node.type === "Identifier") {
          accesses.push({
            name: node.name || "unknown",
            line: node.loc?.start?.line || 0,
            isWrite: node.parent?.type === "BinaryOperation" && node.parent?.operator === "="
          });
        }
      });
    });

    return accesses;
  }

  /**
   * Find all state modifications in function body with detailed info
   */
  findStateModifications(functionBody: ASTNode[]): StateModification[] {
    const modifications: StateModification[] = [];
    
    functionBody.forEach(stmt => {
      this.walkAST(stmt, (node: ASTNode) => {
        const line = node.loc?.start?.line || 0;
        const column = node.loc?.start?.column || 0;
        const endLine = node.loc?.end?.line || line;
        const endColumn = node.loc?.end?.column || column;
        
        if (node.type === "BinaryOperation" && node.operator === "=") {
          let variableName = "unknown";
          
          if (node.left?.type === "Identifier") {
            variableName = node.left.name || "unknown";
          } else if (node.left?.type === "MemberAccess") {
            // Handle cases like balances[msg.sender] or state.variable
            const obj = node.left.object?.name || node.left.object?.namePath || "";
            const prop = node.left.property?.name || node.left.property?.namePath || "";
            variableName = obj ? `${obj}.${prop}` : prop;
          } else if (node.left?.type === "IndexAccess") {
            // Handle array/map access like balances[address]
            const base = node.left.base?.name || node.left.base?.namePath || "unknown";
            variableName = `${base}[...]`;
          }
          
          modifications.push({
            variable: variableName,
            line,
            column,
            type: 'assignment',
            location: {
              line,
              column,
              endLine,
              endColumn,
              source: this.extractSourceAtLocation(line)
            }
          });
        } else if (node.type === "UnaryOperation") {
          if (node.operator === "++" || node.operator === "--") {
            if (node.argument?.type === "Identifier") {
              modifications.push({
                variable: node.argument.name,
                line,
                column,
                type: node.operator === "++" ? 'increment' : 'decrement',
                location: {
                  line,
                  column,
                  endLine,
                  endColumn,
                  source: this.extractSourceAtLocation(line)
                }
              });
            }
          }
        }
      });
    });

    return modifications;
  }

  /**
   * Extract source code at specific line
   */
  private extractSourceAtLocation(line: number): string {
    const lines = this.contract?.source.split("\n") || [];
    if (line > 0 && line <= lines.length) {
      return lines[line - 1].trim();
    }
    return "";
  }

  /**
   * Get parsed contract
   */
  getContract(): ParsedContract | null {
    return this.contract;
  }

  /**
   * Check if a function has the nonReentrant modifier
   */
  hasNonReentrantModifier(func: any): boolean {
    if (!func || !func.modifiers) {
      return false;
    }

    return func.modifiers.some((modifier: any) => {
      if (modifier.type === "ModifierInvocation") {
        const modifierName = modifier.name?.name || modifier.name;
        return modifierName === "nonReentrant";
      }
      return false;
    });
  }

  /**
   * Convert AST location to source location
   */
  toSourceLocation(node: ASTNode): SourceLocation {
    return {
      file: this.contract?.filePath || "unknown",
      line: node.loc?.start?.line || 0,
      column: node.loc?.start?.column || 0,
      startLine: node.loc?.start?.line || 0,
      endLine: node.loc?.end?.line || 0,
      startChar: node.range?.[0] || 0,
      endChar: node.range?.[1] || 0
    };
  }
}
