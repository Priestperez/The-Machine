import * as fs from 'fs';
import * as path from 'path';

interface Finding {
  id: string;
  type: string;
  severity: string;
  title: string;
  description: string;
  location: {
    file: string;
    line: number;
    column: number;
  };
  confidence: {
    score: number;
    rating: string;
  };
  swc?: {
    id: string;
    title: string;
  };
  codeSnippet?: {
    code: string;
  };
  aiExplanation?: {
    summary: string;
    impact: string;
    likelihood: string;
    mitigation: string[];
  };
}

interface Report {
  metadata: {
    contractName: string;
    filePath: string;
    analysisTimestamp: string;
    totalFindings: number;
  };
  summary: {
    totalFindings: number;
    bySeverity: {
      critical: number;
      high: number;
      medium: number;
      low: number;
      info: number;
    };
    uniqueVulnerabilityTypes: string[];
    averageSeverity: number;
  };
  scoring: {
    overallScore: number;
    riskLevel: string;
    scoreBreakdown: {
      vulnerabilityScore: number;
      codeComplexity: number;
      bestPractices: number;
    };
    recommendations: string[];
  };
  findings: Finding[];
}

class ReportAnalyzer {
  private report: Report;

  constructor(reportPath: string) {
    const content = fs.readFileSync(reportPath, 'utf-8');
    this.report = JSON.parse(content);
  }

  // Generate executive summary
  getExecutiveSummary(): string {
    const { metadata, summary, scoring } = this.report;
    
    return `
╔════════════════════════════════════════════════════════════════════╗
║            SECURITY ANALYSIS - EXECUTIVE SUMMARY                   ║
╚════════════════════════════════════════════════════════════════════╝

Contract: ${metadata.contractName}
File: ${metadata.filePath}
Analysis Date: ${new Date(metadata.analysisTimestamp).toLocaleString()}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
OVERVIEW
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Total Findings: ${summary.totalFindings}
Risk Level: ${scoring.riskLevel}
Overall Score: ${scoring.overallScore.toFixed(2)}/10

Severity Breakdown:
  🔴 CRITICAL: ${summary.bySeverity.critical}
  🟠 HIGH:     ${summary.bySeverity.high}
  🟡 MEDIUM:   ${summary.bySeverity.medium}
  🟢 LOW:      ${summary.bySeverity.low}

Vulnerability Types:
  ${summary.uniqueVulnerabilityTypes.map(t => `• ${t}`).join('\n  ')}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
KEY RECOMMENDATIONS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

${scoring.recommendations.map((r, i) => `${i + 1}. ${r}`).join('\n')}

`;
  }

  // Get findings by severity
  findingsBySeverity(): Map<string, Finding[]> {
    const map = new Map<string, Finding[]>();
    
    for (const finding of this.report.findings) {
      const severity = finding.severity.toLowerCase();
      if (!map.has(severity)) {
        map.set(severity, []);
      }
      map.get(severity)!.push(finding);
    }

    return map;
  }

  // Get findings by type
  findingsByType(): Map<string, Finding[]> {
    const map = new Map<string, Finding[]>();
    
    for (const finding of this.report.findings) {
      if (!map.has(finding.type)) {
        map.set(finding.type, []);
      }
      map.get(finding.type)!.push(finding);
    }

    return map;
  }

  // Get critical findings details
  getCriticalFindings(): Finding[] {
    return this.report.findings.filter(f => f.severity.toLowerCase() === 'critical');
  }

  // Generate detailed report
  generateDetailedReport(outputPath: string): void {
    let report = this.getExecutiveSummary();

    // Critical Findings Section
    const criticalFindings = this.getCriticalFindings();
    if (criticalFindings.length > 0) {
      report += `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
CRITICAL FINDINGS (${criticalFindings.length})
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

`;
      criticalFindings.slice(0, 10).forEach((finding, index) => {
        report += `${index + 1}. ${finding.title}
   ${finding.description}
   Location: ${finding.location.file}:${finding.location.line}
   Confidence: ${(finding.confidence.score * 100).toFixed(0)}%
   ${finding.swc ? `SWC: ${finding.swc.id} (${finding.swc.title})` : ''}
   
`;
      });

      if (criticalFindings.length > 10) {
        report += `\n... and ${criticalFindings.length - 10} more critical findings\n`;
      }
    }

    // Findings by Type
    report += `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
FINDINGS BY VULNERABILITY TYPE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

`;

    const byType = this.findingsByType();
    byType.forEach((findings, type) => {
      const critical = findings.filter(f => f.severity.toLowerCase() === 'critical').length;
      const high = findings.filter(f => f.severity.toLowerCase() === 'high').length;
      report += `${type}: ${findings.length} findings
  Critical: ${critical}, High: ${high}
  
`;
    });

    fs.writeFileSync(outputPath, report);
    console.log(`Report generated: ${outputPath}`);
  }

  // Generate JSON summary
  generateJsonSummary(outputPath: string): void {
    const summary = {
      contract: this.report.metadata.contractName,
      timestamp: this.report.metadata.analysisTimestamp,
      totalFindings: this.report.summary.totalFindings,
      riskLevel: this.report.scoring.riskLevel,
      overallScore: this.report.scoring.overallScore,
      bySeverity: this.report.summary.bySeverity,
      byType: Array.from(this.findingsByType().entries()).reduce((acc, [type, findings]) => {
        acc[type] = findings.length;
        return acc;
      }, {} as Record<string, number>),
      topCritical: this.getCriticalFindings().slice(0, 5).map(f => ({
        id: f.id,
        title: f.title,
        location: `${f.location.file}:${f.location.line}`,
        confidence: f.confidence.score
      }))
    };

    fs.writeFileSync(outputPath, JSON.stringify(summary, null, 2));
    console.log(`JSON summary generated: ${outputPath}`);
  }

  // Find findings at specific line
  findingsByLine(lineNumber: number): Finding[] {
    return this.report.findings.filter(f => f.location.line === lineNumber);
  }

  // Get statistics
  getStats(): object {
    const avgConfidence = this.report.findings.reduce((sum, f) => sum + f.confidence.score, 0) / this.report.findings.length;
    
    return {
      totalFindings: this.report.findings.length,
      averageConfidence: (avgConfidence * 100).toFixed(2) + '%',
      severityDistribution: this.report.summary.bySeverity,
      vulnerabilityTypes: this.report.summary.uniqueVulnerabilityTypes,
      avgSeverityScore: this.report.summary.averageSeverity.toFixed(2)
    };
  }

  // Export findings to CSV
  exportToCsv(outputPath: string): void {
    const headers = ['ID', 'Type', 'Severity', 'Title', 'File', 'Line', 'Confidence', 'Description'];
    const rows = this.report.findings.map(f => [
      f.id,
      f.type,
      f.severity,
      f.title,
      f.location.file,
      f.location.line,
      (f.confidence.score * 100).toFixed(0) + '%',
      f.description.split('\n')[0]
    ]);

    const csv = [headers, ...rows].map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
    fs.writeFileSync(outputPath, csv);
    console.log(`CSV export generated: ${outputPath}`);
  }

  // Get mitigation strategies
  getMitigationStrategies(): Map<string, string[]> {
    const strategies = new Map<string, string[]>();

    for (const finding of this.report.findings) {
      if (finding.aiExplanation?.mitigation) {
        if (!strategies.has(finding.type)) {
          strategies.set(finding.type, []);
        }
        strategies.get(finding.type)!.push(...finding.aiExplanation.mitigation);
      }
    }

    // Remove duplicates
    strategies.forEach((strats, key) => {
      strategies.set(key, Array.from(new Set(strats)));
    });

    return strategies;
  }
}

// CLI Interface
if (require.main === module) {
  const reportPath = process.argv[2] || 'reports/ProtocolActions-report.json';
  
  if (!fs.existsSync(reportPath)) {
    console.error(`Report not found: ${reportPath}`);
    process.exit(1);
  }

  const analyzer = new ReportAnalyzer(reportPath);

  console.log(analyzer.getExecutiveSummary());
  console.log('\nStatistics:', analyzer.getStats());

  // Generate files
  const outputDir = 'poc/analysis-output';
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  analyzer.generateDetailedReport(path.join(outputDir, 'detailed-report.txt'));
  analyzer.generateJsonSummary(path.join(outputDir, 'summary.json'));
  analyzer.exportToCsv(path.join(outputDir, 'findings.csv'));

  console.log('\n✅ Analysis complete. Output files generated in:', outputDir);
}

export { ReportAnalyzer, Report, Finding };
