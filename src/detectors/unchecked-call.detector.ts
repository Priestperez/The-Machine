/**
 * Unchecked Call Detector
 * Detects external calls without return value checks
 */

import { BaseDetector } from "./base.detector";
import { Finding, SeverityLevel, VulnerabilityType } from "../types";
import { ASTAnalyzer, ASTNode } from "./ast.analyzer";

export class UncheckedCallDetector extends BaseDetector {
  private astAnalyzer: ASTAnalyzer;

  constructor(contractName: string, filePath: string, contractSource: string, ast: any) {
    super(contractName, filePath, contractSource, ast);
    this.astAnalyzer = new ASTAnalyzer();
  }

  detect(): Finding[] {
    const contract = this.astAnalyzer.parse(this.contractSource, this.filePath, this.contractName);
    
    contract.functions.forEach(func => {
      const findings = this.detectUncheckedCalls(func);
      this.findings.push(...findings);
    });

    return this.findings;
  }

  private detectUncheckedCalls(func: any): Finding[] {
    const findings: Finding[] = [];
    const uncheckedCalls = this.findUncheckedCalls(func.body);

    uncheckedCalls.forEach(call => {
      const location = {
        file: this.filePath,
        line: call.line,
        column: 0,
        startLine: call.line,
        endLine: call.line,
        startChar: 0,
        endChar: 0
      };

      findings.push(
        this.createFinding(
          VulnerabilityType.UNCHECKED_CALL,
          SeverityLevel.MEDIUM,
          "Unchecked External Call",
          `External call to ${call.name} at line ${call.line} does not check return value. This can fail silently. Consider using require() or check the return value.`,
          location,
          0.75
        )
      );
    });

    return findings;
  }

  private findUncheckedCalls(body: any[]): Array<{ name: string; line: number }> {
    const uncheckedCalls: Array<{ name: string; line: number }> = [];
    const checkedCalls = new Set<number>();

    // First pass: find require/assert statements (checked calls)
    body.forEach(stmt => {
      this.astAnalyzer.walkAST(stmt, (node: ASTNode) => {
        if (node.type === "FunctionCall" && 
            (node.names?.includes("require") || node.names?.includes("assert"))) {
          if (node.arguments?.[0]) {
            const argLine = node.arguments[0].loc?.start?.line || 0;
            checkedCalls.add(argLine);
          }
        }
      });
    });

    // Second pass: find external calls
    body.forEach(stmt => {
      this.astAnalyzer.walkAST(stmt, (node: ASTNode) => {
        if (node.type === "FunctionCall") {
          const callName = node.expression?.namePath || node.names?.join(".") || "";
          const isExternal = callName.includes("call") || callName.includes("delegatecall") || 
                           callName.includes("transfer") || callName.includes("send");
          
          const line = node.loc?.start?.line || 0;
          
          if (isExternal && !checkedCalls.has(line)) {
            uncheckedCalls.push({
              name: callName,
              line
            });
          }
        }
      });
    });

    return uncheckedCalls;
  }
}
