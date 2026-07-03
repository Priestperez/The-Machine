/**
 * Timestamp Dependency Detector
 * Detects reliance on block.timestamp for critical logic
 */

import { BaseDetector } from "./base.detector";
import { Finding, SeverityLevel, VulnerabilityType } from "../types";
import { ASTAnalyzer, ASTNode } from "./ast.analyzer";

export class TimestampDependencyDetector extends BaseDetector {
  private astAnalyzer: ASTAnalyzer;

  constructor(contractName: string, filePath: string, contractSource: string, ast: any) {
    super(contractName, filePath, contractSource, ast);
    this.astAnalyzer = new ASTAnalyzer();
  }

  detect(): Finding[] {
    const contract = this.astAnalyzer.parse(this.contractSource, this.filePath, this.contractName);
    
    contract.functions.forEach(func => {
      const findings = this.detectTimestampDependencies(func);
      this.findings.push(...findings);
    });

    return this.findings;
  }

  private detectTimestampDependencies(func: any): Finding[] {
    const findings: Finding[] = [];
    const timestampUsages = this.findTimestampUsage(func.body);
    
    timestampUsages.forEach(usage => {
      // Check if timestamp is used in critical conditions
      if (this.isCriticalUsage(usage)) {
        const location = {
          file: this.filePath,
          line: usage.line,
          column: usage.column,
          startLine: usage.line,
          endLine: usage.line,
          startChar: 0,
          endChar: 0
        };

        findings.push(
          this.createFinding(
            VulnerabilityType.TIMESTAMP_DEPENDENCY,
            SeverityLevel.MEDIUM,
            "Block Timestamp Dependency",
            `Function uses block.timestamp at line ${usage.line} for critical logic. ` +
            `Miners can manipulate timestamps. Consider using block.number instead or accept small time deviation.`,
            location,
            0.70
          )
        );
      }
    });

    return findings;
  }

  private findTimestampUsage(body: any[]): Array<{ line: number; column: number; context: string }> {
    const usages: Array<{ line: number; column: number; context: string }> = [];

    body.forEach(stmt => {
      this.astAnalyzer.walkAST(stmt, (node: ASTNode) => {
        const nodeStr = JSON.stringify(node);
        if (nodeStr.includes('timestamp') || nodeStr.includes('now')) {
          usages.push({
            line: node.loc?.start?.line || 0,
            column: node.loc?.start?.column || 0,
            context: nodeStr.substring(0, 100)
          });
        }
      });
    });

    return usages;
  }

  private isCriticalUsage(usage: any): boolean {
    // Timestamp used in conditions or state-changing logic is more critical
    return usage.context.includes('if') || 
           usage.context.includes('require') ||
           usage.context.includes('=');
  }
}
