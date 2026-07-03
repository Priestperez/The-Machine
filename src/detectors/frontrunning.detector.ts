/**
 * Advanced Frontrunning Detector
 */

import { BaseDetector } from "./base.detector";
import { Finding, SeverityLevel, VulnerabilityType } from "../types";
import { ASTAnalyzer } from "./ast.analyzer";

export class FrontrunningDetector extends BaseDetector {
  private astAnalyzer: ASTAnalyzer;

  constructor(contractName: string, filePath: string, contractSource: string, ast: any) {
    super(contractName, filePath, contractSource, ast);
    this.astAnalyzer = new ASTAnalyzer();
  }

  detect(): Finding[] {
    const contract = this.astAnalyzer.parse(
      this.contractSource,
      this.filePath,
      this.contractName
    );

    contract.functions.forEach(func => {
      const findings = this.detectFrontrun(func);
      this.findings.push(...findings);
    });

    return this.findings;
  }

  private detectFrontrun(func: any): Finding[] {
    const findings: Finding[] = [];

    const body = JSON.stringify(func.body).toLowerCase();

    const hasSwap =
      body.includes("swap") ||
      body.includes("trade") ||
      body.includes("buy") ||
      body.includes("sell");

    const usesPrice =
      body.includes("price") ||
      body.includes("amount") ||
      body.includes("reserve");

    const hasProtection =
      body.includes("min") ||
      body.includes("deadline") ||
      body.includes("slippage") ||
      body.includes("twap");

    if (hasSwap && usesPrice && !hasProtection) {
      findings.push(
        this.createFinding(
          VulnerabilityType.FRONTRUNNING,
          SeverityLevel.HIGH,
          "Frontrunnable Trade Execution",
          `Function ${func.name} performs price-sensitive operation without slippage protection`,
          {
            file: this.filePath,
            line: func.loc?.start?.line || 0,
            column: 0,
            startLine: func.loc?.start?.line || 0,
            endLine: func.loc?.start?.line || 0,
            startChar: func.loc?.start?.column || 0,
            endChar: func.loc?.end?.column || 0
          },
          0.8
        )
      );
    }

    return findings;
  }
}