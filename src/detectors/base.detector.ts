/**
 * Base Detector Class
 * Abstract base for all vulnerability detectors
 */

import { Finding, SourceLocation, SeverityLevel, VulnerabilityType, CodeSnippet } from "../types";

export abstract class BaseDetector {
  protected contractSource: string;
  protected contractName: string;
  protected filePath: string;
  protected ast: any;
  protected findings: Finding[] = [];

  constructor(contractName: string, filePath: string, contractSource: string, ast: any) {
    this.contractName = contractName;
    this.filePath = filePath;
    this.contractSource = contractSource;
    this.ast = ast;
  }

  /**
   * Main detection method - must be implemented by subclasses
   */
  abstract detect(): Finding[];

  /**
   * Extract code snippet around a location
   */
  protected getCodeSnippet(location: SourceLocation, context: number = 3): CodeSnippet {
    const lines = this.contractSource.split("\n");
    const startLine = Math.max(0, location.startLine - context);
    const endLine = Math.min(lines.length, location.endLine + context);
    
    const snippetLines = lines.slice(startLine, endLine + 1);
    const highlightLines = Array.from(
      { length: location.endLine - location.startLine + 1 },
      (_, i) => location.startLine - startLine + i
    );

    return {
      code: snippetLines.join("\n"),
      language: "solidity",
      highlightLines
    };
  }

  /**
   * Create a finding
   */
  protected createFinding(
    type: VulnerabilityType,
    severity: SeverityLevel,
    title: string,
    description: string,
    location: SourceLocation,
    confidence: number = 0.8
  ): Finding {
    return {
      id: `${this.contractName}-${type}-${location.line}-${Date.now()}`,
      type,
      severity,
      title,
      description,
      location,
      codeSnippet: this.getCodeSnippet(location),
      score: this.calculateScore(severity),
      confidence,
      detectionMethod: this.constructor.name
    };
  }

  /**
   * Calculate score based on severity
   */
  protected calculateScore(severity: SeverityLevel): number {
    const scoreMap: Record<SeverityLevel, number> = {
      [SeverityLevel.CRITICAL]: 10.0,
      [SeverityLevel.HIGH]: 8.0,
      [SeverityLevel.MEDIUM]: 5.0,
      [SeverityLevel.LOW]: 2.0,
      [SeverityLevel.INFO]: 0.5
    };
    return scoreMap[severity];
  }

  /**
   * Get all findings
   */
  getFindings(): Finding[] {
    return this.findings;
  }

  /**
   * Reset findings
   */
  reset(): void {
    this.findings = [];
  }
}
