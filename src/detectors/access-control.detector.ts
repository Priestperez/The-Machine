/**
 * Access Control Detector
 * Detects missing or weak access control checks
 */

import { BaseDetector } from "./base.detector";
import { Finding, SeverityLevel, VulnerabilityType } from "../types";
import { ASTAnalyzer, ASTNode, FunctionNode } from "./ast.analyzer";

export class AccessControlDetector extends BaseDetector {
  private astAnalyzer: ASTAnalyzer;

  constructor(contractName: string, filePath: string, contractSource: string, ast: any) {
    super(contractName, filePath, contractSource, ast);
    this.astAnalyzer = new ASTAnalyzer();
  }

  detect(): Finding[] {
    const contract = this.astAnalyzer.parse(this.contractSource, this.filePath, this.contractName);
    
    // Check for critical functions without access control
    contract.functions.forEach(func => {
      const findings = this.checkFunctionAccess(func);
      this.findings.push(...findings);
    });

    return this.findings;
  }

  private checkFunctionAccess(func: FunctionNode): Finding[] {
    const findings: Finding[] = [];
    
    // Public/external functions that modify state should have access control
    if ((func.visibility === "public" || func.visibility === "external") && 
        this.modifiesState(func)) {
      
      // Check if function has modifiers
      const hasAccessControl = this.hasAccessControlModifier(func);
      
      if (!hasAccessControl) {
        const location = {
          file: this.filePath,
          line: func.lineStart,
          column: 0,
          startLine: func.lineStart,
          endLine: func.lineEnd,
          startChar: 0,
          endChar: 0
        };

        findings.push(
          this.createFinding(
            VulnerabilityType.ACCESS_CONTROL,
            SeverityLevel.HIGH,
            "Missing Access Control",
            `Function '${func.name}' is ${func.visibility} and modifies state but lacks access control modifiers. Consider adding require statements or modifiers like onlyOwner.`,
            location,
            0.80
          )
        );
      }
    }

    return findings;
  }

  private modifiesState(func: FunctionNode): boolean {
    // Check if function is not view/pure and has state modifications
    if (func.stateMutability === "view" || func.stateMutability === "pure") {
      return false;
    }

    // Look for assignments in function body
    let hasAssignment = false;
    func.body.forEach((stmt: any) => {
      this.astAnalyzer.walkAST(stmt, (node: ASTNode) => {
        if (node.type === "BinaryOperation" && node.operator === "=") {
          hasAssignment = true;
        }
      });
    });

    return hasAssignment;
  }

  private hasAccessControlModifier(func: FunctionNode): boolean {
    const accessControlModifiers = ["onlyOwner", "onlyAdmin", "onlyAuthorized", "require"];
    return func.modifiers?.some(mod => 
      accessControlModifiers.some(acm => mod.includes(acm))
    ) || false;
  }
}
