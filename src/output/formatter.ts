/**
 * Output Formatters
 * Generates reports in various formats
 */

import { VulnerabilityReport, Finding, ReportSummary, SeverityLevel } from "../types";
import * as fs from "fs";

export class OutputFormatter {
  /**
   * Generate report summary
   */
  static generateSummary(findings: Finding[]): ReportSummary {
    const summary: ReportSummary = {
      totalFindings: findings.length,
      criticalCount: 0,
      highCount: 0,
      mediumCount: 0,
      lowCount: 0,
      infoCount: 0,
      averageSeverity: 0,
      uniqueVulnerabilityTypes: new Set()
    };

    let severitySum = 0;

    findings.forEach(finding => {
      switch (finding.severity) {
        case SeverityLevel.CRITICAL:
          summary.criticalCount++;
          severitySum += 10;
          break;
        case SeverityLevel.HIGH:
          summary.highCount++;
          severitySum += 8;
          break;
        case SeverityLevel.MEDIUM:
          summary.mediumCount++;
          severitySum += 5;
          break;
        case SeverityLevel.LOW:
          summary.lowCount++;
          severitySum += 2;
          break;
        case SeverityLevel.INFO:
          summary.infoCount++;
          severitySum += 1;
          break;
      }
      summary.uniqueVulnerabilityTypes.add(finding.type);
    });

    if (findings.length > 0) {
      summary.averageSeverity = severitySum / findings.length;
    }

    return summary;
  }

  /**
   * Format as JSON
   */
  static toJSON(report: VulnerabilityReport): string {
    return JSON.stringify(report, (_key, value) => {
      if (value instanceof Set) {
        return Array.from(value);
      }
      return value;
    }, 2);
  }

  /**
   * Format as JSON (compact)
   */
  static toJSONCompact(report: VulnerabilityReport): string {
    return JSON.stringify(report, (_key, value) => {
      if (value instanceof Set) {
        return Array.from(value);
      }
      return value;
    });
  }

  /**
   * Format as Markdown
   */
  static toMarkdown(report: VulnerabilityReport): string {
    let output = `# Smart Contract Security Report\n\n`;
    output += `**Contract:** ${report.contractName}\n`;
    output += `**File:** ${report.filePath}\n`;
    output += `**Analysis Time:** ${report.analysisTimestamp}\n`;
    output += `**Analyzer Version:** ${report.analyzerVersion}\n\n`;

    // Summary section
    output += `## Summary\n\n`;
    output += `- **Total Findings:** ${report.summary.totalFindings}\n`;
    output += `- **Critical:** ${report.summary.criticalCount}\n`;
    output += `- **High:** ${report.summary.highCount}\n`;
    output += `- **Medium:** ${report.summary.mediumCount}\n`;
    output += `- **Low:** ${report.summary.lowCount}\n`;
    output += `- **Info:** ${report.summary.infoCount}\n`;
    output += `- **Average Severity Score:** ${report.summary.averageSeverity.toFixed(2)}\n\n`;

    // Scoring section
    if (report.scoring) {
      output += `## Overall Risk Assessment\n\n`;
      output += `- **Risk Level:** ${report.scoring.riskLevel}\n`;
      output += `- **Overall Score:** ${report.scoring.overallScore.toFixed(2)}/10\n\n`;
    }

    // Findings
    output += `## Detailed Findings\n\n`;
    report.findings.forEach((finding, index) => {
      output += `### ${index + 1}. ${finding.title}\n`;
      output += `**Type:** ${finding.type}\n`;
      output += `**Severity:** ${finding.severity}\n`;
      output += `**Confidence:** ${(finding.confidence * 100).toFixed(0)}%\n`;
      output += `**Location:** ${finding.location.file}:${finding.location.line}\n\n`;
      output += `**Description:**\n${finding.description}\n\n`;

      if (finding.codeSnippet) {
        output += `**Code:**\n\`\`\`solidity\n${finding.codeSnippet.code}\n\`\`\`\n\n`;
      }

      if (finding.aiExplanation) {
        output += `**AI Analysis:**\n`;
        output += `- **Summary:** ${finding.aiExplanation.summary}\n`;
        output += `- **Impact:** ${finding.aiExplanation.impact}\n`;
        output += `- **Likelihood:** ${finding.aiExplanation.likelihood}\n`;
        output += `- **Mitigations:**\n`;
        finding.aiExplanation.mitigation.forEach(m => {
          output += `  - ${m}\n`;
        });
        output += `\n`;
      }
      output += `---\n\n`;
    });

    return output;
  }

  /**
   * Format as HTML
   */
  static toHTML(report: VulnerabilityReport): string {
    let html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Smart Contract Security Report - ${report.contractName}</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 20px; background: #f5f5f5; }
    .container { background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    h1 { color: #333; border-bottom: 2px solid #007bff; padding-bottom: 10px; }
    h2 { color: #555; margin-top: 30px; }
    .summary { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .stat { padding: 10px; background: #f8f9fa; border-radius: 4px; }
    .critical { color: #d32f2f; font-weight: bold; }
    .high { color: #f57c00; font-weight: bold; }
    .medium { color: #fbc02d; font-weight: bold; }
    .low { color: #388e3c; font-weight: bold; }
    .finding { margin: 20px 0; padding: 15px; border-left: 4px solid #007bff; background: #f8f9fa; }
    pre { background: #f5f5f5; padding: 10px; overflow-x: auto; border-radius: 4px; }
    .code { background: #282c34; color: #abb2bf; padding: 15px; border-radius: 4px; overflow-x: auto; }
  </style>
</head>
<body>
  <div class="container">`;

    html += `<h1>Smart Contract Security Report</h1>`;
    html += `<p><strong>Contract:</strong> ${report.contractName}</p>`;
    html += `<p><strong>File:</strong> ${report.filePath}</p>`;
    html += `<p><strong>Analysis Time:</strong> ${report.analysisTimestamp}</p>`;

    // Summary
    html += `<h2>Summary</h2>`;
    html += `<div class="summary">`;
    html += `<div class="stat"><strong>Total:</strong> <span>${report.summary.totalFindings}</span></div>`;
    html += `<div class="stat"><strong>Critical:</strong> <span class="critical">${report.summary.criticalCount}</span></div>`;
    html += `<div class="stat"><strong>High:</strong> <span class="high">${report.summary.highCount}</span></div>`;
    html += `<div class="stat"><strong>Medium:</strong> <span class="medium">${report.summary.mediumCount}</span></div>`;
    html += `<div class="stat"><strong>Low:</strong> <span class="low">${report.summary.lowCount}</span></div>`;
    html += `</div>`;

    // Findings
    html += `<h2>Findings</h2>`;
    report.findings.forEach((finding, i) => {
      html += `<div class="finding">`;
      html += `<strong>${i + 1}. ${finding.title}</strong>`;
      html += `<p>Type: ${finding.type} | Severity: <span class="${finding.severity.toLowerCase()}">${finding.severity}</span></p>`;
      html += `<p>${finding.description}</p>`;
      if (finding.codeSnippet) {
        html += `<pre class="code">${finding.codeSnippet.code}</pre>`;
      }
      html += `</div>`;
    });

    html += `</div></body></html>`;
    return html;
  }

  /**
   * Save report to file
   */
  static saveToFile(report: VulnerabilityReport, filePath: string, format: "json" | "markdown" | "html" = "json"): void {
    let content = "";
    let extension = ".json";

    switch (format) {
      case "markdown":
        content = this.toMarkdown(report);
        extension = ".md";
        break;
      case "html":
        content = this.toHTML(report);
        extension = ".html";
        break;
      case "json":
      default:
        content = this.toJSON(report);
        extension = ".json";
        break;
    }

    const outputPath = filePath.endsWith(extension) ? filePath : filePath + extension;
    fs.writeFileSync(outputPath, content , "utf-8");
    console.log(`Report saved to ${outputPath}`);
  }
}
