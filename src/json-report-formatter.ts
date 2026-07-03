/**
 * JSON Report Formatter
 * Generates structured JSON reports for findings
 */

import { VulnerabilityReport, Finding, ReportSummary, SeverityLevel } from "./types";
import { SWCRegistry } from "./swc-registry";
import * as fs from "fs";
import * as path from "path";

export interface JSONReportOptions {
  includeSWC?: boolean;
  includeSeverityStats?: boolean;
  includeTimestamp?: boolean;
  prettyPrint?: boolean;
  separateBySeverity?: boolean;
}

export class JSONReportFormatter {
  /**
   * Generate JSON report for a single contract analysis
   */
  static generateJSONReport(
    report: VulnerabilityReport,
    options: JSONReportOptions = {}
  ): string {
    const defaultOptions: JSONReportOptions = {
      includeSWC: true,
      includeSeverityStats: true,
      includeTimestamp: true,
      prettyPrint: true,
      separateBySeverity: false
    };

    const opts = { ...defaultOptions, ...options };

    const jsonReport = {
      metadata: {
        contractName: report.contractName,
        filePath: report.filePath,
        analyzerVersion: report.analyzerVersion,
        analysisTimestamp: opts.includeTimestamp ? report.analysisTimestamp : undefined,
        totalFindings: report.findings.length
      },
      summary: opts.includeSeverityStats ? this.formatSummary(report.summary) : undefined,
      scoring: {
        overallScore: report.scoring.overallScore,
        riskLevel: report.scoring.riskLevel,
        scoreBreakdown: report.scoring.scoreBreakdown,
        recommendations: report.scoring.recommendations
      },
      remediation: this.generateRemediation(report.findings),
      findings: opts.separateBySeverity 
        ? this.groupFindingsBySeverity(report.findings, opts)
        : this.formatFindings(report.findings, opts)
    };

    // Remove undefined fields
    return opts.prettyPrint
      ? JSON.stringify(jsonReport, null, 2)
      : JSON.stringify(jsonReport);
  }

  /**
   * Format findings with optional SWC information
   */
  private static formatFindings(findings: Finding[], options: JSONReportOptions): any[] {
    return findings.map(finding => ({
      id: finding.id,
      type: finding.type,
      severity: finding.severity,
      title: finding.title,
      description: finding.description,
      location: {
        file: finding.location.file,
        line: finding.location.line,
        column: finding.location.column,
        startLine: finding.location.startLine,
        endLine: finding.location.endLine
      },
      codeSnippet: finding.codeSnippet,
      swc: options.includeSWC ? {
        id: SWCRegistry.getSWCId(finding.type),
        registryUrl: SWCRegistry.getRegistryUrl(finding.type),
        title: SWCRegistry.getMapping(finding.type).title,
        cwe: SWCRegistry.getMapping(finding.type).cwe
      } : undefined,
      confidence: {
        score: finding.confidence,
        rating: this.getConfidenceRating(finding.confidence),
        factors: finding.confidenceFactors
      },
      detectionMethod: finding.detectionMethod,
      relatedFindings: finding.relatedFindings || [],
      remediation: finding.remediation || this.getRemediation(finding),
      aiExplanation: finding.aiExplanation ? {
        summary: finding.aiExplanation.summary,
        technicalDetails: finding.aiExplanation.technicalDetails,
        impact: finding.aiExplanation.impact,
        likelihood: finding.aiExplanation.likelihood,
        mitigation: finding.aiExplanation.mitigation,
        generatedAt: finding.aiExplanation.generatedAt
      } : undefined
    }));
  }

  /**
   * Group findings by severity level
   */
  private static groupFindingsBySeverity(
    findings: Finding[],
    options: JSONReportOptions
  ): Record<string, any[]> {
    const grouped: Record<string, Finding[]> = {};
    
    findings.forEach(finding => {
      if (!grouped[finding.severity]) {
        grouped[finding.severity] = [];
      }
      grouped[finding.severity].push(finding);
    });

    const result: Record<string, any[]> = {};
    for (const [severity, severityFindings] of Object.entries(grouped)) {
      result[severity] = this.formatFindings(severityFindings, options);
    }

    return result;
  }

  /**
   * Format report summary statistics
   */
  private static formatSummary(summary: ReportSummary): any {
    return {
      totalFindings: summary.totalFindings,
      bySeverity: {
        critical: summary.criticalCount,
        high: summary.highCount,
        medium: summary.mediumCount,
        low: summary.lowCount,
        info: summary.infoCount
      },
      uniqueVulnerabilityTypes: Array.from(summary.uniqueVulnerabilityTypes),
      averageSeverity: summary.averageSeverity
    };
  }

  /**
   * Get confidence rating label
   */
  private static getConfidenceRating(confidence: number): string {
    if (confidence >= 0.9) return "Very High";
    if (confidence >= 0.75) return "High";
    if (confidence >= 0.6) return "Medium";
    if (confidence >= 0.4) return "Low";
    return "Very Low";
  }

  private static getRemediation(finding: Finding): { fix: string; poc: string; references?: string[] } {
    switch (finding.type) {
      case "REENTRANCY":
        return {
          fix: "Apply the checks-effects-interactions pattern and/or OpenZeppelin ReentrancyGuard, and update storage before external calls.",
          poc: "function vulnerable() public payable { uint amount = balances[msg.sender]; require(amount > 0); (bool ok,) = msg.sender.call{value: amount}(\"\"); require(ok); balances[msg.sender] = 0; }\n// fix: balances[msg.sender] = 0; before call; add nonReentrant modifier.",
          references: ["https://docs.openzeppelin.com/contracts/4.x/security-reentrancy"]
        };
      case "ENTROPY_ILLUSION":
        return {
          fix: "Do not use block.timestamp/now for randomness; use Chainlink VRF or blockhash-based randomness with extra entropy.",
          poc: "uint256 rand = uint256(keccak256(abi.encodePacked(block.timestamp, msg.sender))); // unsafe\n// safer: use Chainlink VRF call and fulfillRandomness().",
          references: ["https://consensys.github.io/smart-contract-best-practices/attacks/randomness_attack/"]
        };
      case "ACCESS_CONTROL":
        return {
          fix: "Enforce access permissions using module-specific modifiers onlyOwner, onlyRole, etc., and fail early.",
          poc: "modifier onlyOwner() { require(msg.sender == owner, \"Not owner\"); _; }\nfunction setFee(uint256 fee) external onlyOwner { ... }",
          references: ["https://docs.openzeppelin.com/contracts/4.x/api/access#Ownable"]
        };
      default:
        return {
          fix: "Review this finding and apply the appropriate security best practice for this vulnerability type.",
          poc: "n/a",
          references: []
        };
    }
  }

  private static generateRemediation(findings: Finding[]): any[] {
    return findings.map(finding => ({
      id: finding.id,
      type: finding.type,
      title: finding.title,
      fix: finding.remediation?.fix || this.getRemediation(finding).fix,
      poc: finding.remediation?.poc || this.getRemediation(finding).poc,
      references: finding.remediation?.references || this.getRemediation(finding).references
    }));
  }

  /**
   * Save JSON report to file
   */
  static saveJSONReport(
    report: VulnerabilityReport,
    outputPath: string,
    options: JSONReportOptions = {}
  ): string {
    const jsonContent = this.generateJSONReport(report, options);
    const fileName = `${report.contractName}-report.json`;
    const filePath = path.join(outputPath, fileName);

    // Ensure directory exists
    if (!fs.existsSync(outputPath)) {
      fs.mkdirSync(outputPath, { recursive: true });
    }

    try {
      fs.writeFileSync(filePath, jsonContent, "utf-8");
    } catch (error) {
      throw new Error(`Failed to save JSON report to ${filePath}: ${error}`);
    }
    return filePath;
  }

  /**
   * Generate SARIF (Static Analysis Results Format) report
   * Standard format for static analysis tools
   */
  static generateSARIFReport(report: VulnerabilityReport): string {
    const sarifReport = {
      version: "2.1.0",
      $schema: "https://raw.githubusercontent.com/oasis-tcs/sarif-spec/master/Schemata/sarif-schema-2.1.0.json",
      runs: [
        {
          tool: {
            driver: {
              name: "The-Machine",
              version: report.analyzerVersion,
              informationUri: "https://github.com/yourusername/the-machine",
              rules: this.generateSARIFRules(report)
            }
          },
          results: this.generateSARIFResults(report)
        }
      ]
    };

    return JSON.stringify(sarifReport, null, 2);
  }

  /**
   * Generate SARIF rules from findings
   */
  private static generateSARIFRules(report: VulnerabilityReport): any[] {
    const uniqueTypes = new Set(report.findings.map(f => f.type));
    const rules: any[] = [];

    for (const type of uniqueTypes) {
      const mapping = SWCRegistry.getMapping(type);
      rules.push({
        id: mapping.swcId,
        shortDescription: {
          text: mapping.title
        },
        fullDescription: {
          text: mapping.description
        },
        help: {
          text: mapping.consequence
        },
        properties: {
          tags: ["security", "smart-contract"],
          cwe: mapping.cwe
        }
      });
    }

    return rules;
  }

  /**
   * Generate SARIF results from findings
   */
  private static generateSARIFResults(report: VulnerabilityReport): any[] {
    return report.findings.map(finding => ({
      ruleId: SWCRegistry.getSWCId(finding.type),
      level: this.mapSeverityToSARIFLevel(finding.severity),
      message: {
        text: finding.description
      },
      locations: [
        {
          physicalLocation: {
            address: {
              relativeAddress: 0
            },
            region: {
              startLine: finding.location.line,
              startColumn: finding.location.column,
              endLine: finding.location.endLine,
              endColumn: finding.location.endChar
            },
            artifactLocation: {
              uri: finding.location.file
            }
          }
        }
      ],
      properties: {
        confidence: finding.confidence,
        detectionMethod: finding.detectionMethod
      }
    }));
  }

  /**
   * Map severity level to SARIF level
   */
  private static mapSeverityToSARIFLevel(severity: SeverityLevel): string {
    const mapping: Record<SeverityLevel, string> = {
      [SeverityLevel.CRITICAL]: "error",
      [SeverityLevel.HIGH]: "error",
      [SeverityLevel.MEDIUM]: "warning",
      [SeverityLevel.LOW]: "note",
      [SeverityLevel.INFO]: "note"
    };
    return mapping[severity];
  }

  /**
   * Generate CSV format for spreadsheet analysis
   */
  static generateCSVReport(report: VulnerabilityReport): string {
    const headers = [
      "ID",
      "Type",
      "Severity",
      "Title",
      "File",
      "Line",
      "Confidence",
      "SWC ID",
      "Description"
    ];

    const rows = report.findings.map(finding => [
      finding.id,
      finding.type,
      finding.severity,
      finding.title,
      finding.location.file,
      finding.location.line,
      finding.confidence.toFixed(2),
      SWCRegistry.getSWCId(finding.type),
      `"${finding.description.replace(/"/g, '""')}"`
    ]);

    const csv = [
      headers.join(","),
      ...rows.map(row => row.join(","))
    ].join("\n");

    return csv;
  }

  /**
   * Save CSV report
   */
  static saveCSVReport(report: VulnerabilityReport, outputPath: string): string {
    const csvContent = this.generateCSVReport(report);
    const fileName = `${report.contractName}-report.csv`;
    const filePath = path.join(outputPath, fileName);

    if (!fs.existsSync(outputPath)) {
      fs.mkdirSync(outputPath, { recursive: true });
    }

    fs.writeFileSync(filePath, csvContent, "utf-8");
    return filePath;
  }
}
