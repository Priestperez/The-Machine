/**
 * Integer Overflow/Underflow Detector
 * Detects arithmetic operations without SafeMath or checked operations
 */

import { BaseDetector } from "./base.detector";
import { Finding, SeverityLevel, VulnerabilityType } from "../types";
import { ASTAnalyzer, ASTNode } from "./ast.analyzer";

export class IntegerOverflowDetector extends BaseDetector {
  private astAnalyzer: ASTAnalyzer;

  constructor(contractName: string, filePath: string, contractSource: string, ast: any) {
    super(contractName, filePath, contractSource, ast);
    this.astAnalyzer = new ASTAnalyzer();
  }

  detect(): Finding[] {
    const contract = this.astAnalyzer.parse(this.contractSource, this.filePath, this.contractName);
    
    contract.functions.forEach(func => {
      const findings = this.detectUnsafeArithmetic(func);
      this.findings.push(...findings);
    });

    return this.findings;
  }

  private detectUnsafeArithmetic(func: any): Finding[] {
    const findings: Finding[] = [];
    const usedLibraries = this.checkSafeMathUsage(func);
    
    if (usedLibraries.includes('SafeMath') || func.stateMutability === 'view' || func.stateMutability === 'pure') {
      return findings; // Protected or read-only
    }

    func.body.forEach((stmt: any) => {
      this.astAnalyzer.walkAST(stmt, (node: ASTNode) => {
        if (this.isArithmeticOperation(node)) {
          const line = node.loc?.start?.line || 0;
          const operand = node.operator || '?';
          
          // Check if operation is checked
          if (!this.isOperationChecked(node)) {
            const location = {
              file: this.filePath,
              line,
              column: node.loc?.start?.column || 0,
              startLine: line,
              endLine: node.loc?.end?.line || line,
              startChar: 0,
              endChar: 0
            };

            const severity = operand === '+' || operand === '*' ? SeverityLevel.HIGH : SeverityLevel.MEDIUM;
            
            findings.push(
              this.createFinding(
                operand === '+' || operand === '*' ? VulnerabilityType.INTEGER_OVERFLOW : VulnerabilityType.INTEGER_UNDERFLOW,
                severity,
                `Unchecked Arithmetic Operation: ${operand}`,
                `Arithmetic operation '${operand}' at line ${line} is not protected. ` +
                `Use SafeMath library or Solidity 0.8+ with checked arithmetic.`,
                location,
                0.75
              )
            );
          }
        }
      });
    });

    return findings;
  }

  private isArithmeticOperation(node: ASTNode): boolean {
    return node.type === "BinaryOperation" && 
           !!node.operator && ['+', '-', '*', '/', '%'].includes(node.operator);
  }

  private isOperationChecked(node: ASTNode): boolean {
    // Check if operation is wrapped in require, assert, or similar
    const operationString = JSON.stringify(node);
    return operationString.includes('require') || 
           operationString.includes('assert') ||
           operationString.includes('SafeMath');
  }

  private checkSafeMathUsage(func: any): string[] {
    const libraries: string[] = [];
    const funcString = JSON.stringify(func);
    
    if (funcString.includes('SafeMath')) libraries.push('SafeMath');
    if (funcString.includes('checked')) libraries.push('checked');
    
    return libraries;
  }
}
