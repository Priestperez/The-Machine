/**
 * Learning System
 * Learns from audit reports and improves detection
 */

import { AuditReport, Finding, VulnerabilityType } from "../types";
import * as fs from "fs";

export interface DetectionPattern {
  id: string;
  type: VulnerabilityType;
  patterns: string[];
  falsePositiveRate: number;
  detectionRate: number;
  lastUpdated: string;
}

export interface AuditDatabase {
  reports: AuditReport[];
  patterns: DetectionPattern[];
  vulnerabilityFrequency: Map<VulnerabilityType, number>;
}

export class LearningSystem {
  private database: AuditDatabase;
  private dbPath: string;

  constructor(dbPath: string = "./audit-database.json") {
    this.dbPath = dbPath;
    this.database = this.loadDatabase();
  }

  /**
   * Load audit database from file
   */
  private loadDatabase(): AuditDatabase {
    if (fs.existsSync(this.dbPath)) {
      try {
        const data = fs.readFileSync(this.dbPath, "utf-8");
        return JSON.parse(data);
      } catch (error) {
        console.error("Error loading database:", error);
      }
    }

    return {
      reports: [],
      patterns: [],
      vulnerabilityFrequency: new Map()
    };
  }

  /**
   * Save database to file
   */
  private saveDatabase(): void {
    const data = {
      reports: this.database.reports,
      patterns: this.database.patterns,
      vulnerabilityFrequency: Array.from(this.database.vulnerabilityFrequency.entries())
    };

    fs.writeFileSync(this.dbPath, JSON.stringify(data, null, 2), "utf-8");
  }

  /**
   * Add audit report to database
   */
  addAuditReport(report: AuditReport): void {
    this.database.reports.push(report);

    // Update vulnerability frequency
    report.findings.forEach(finding => {
      const count = this.database.vulnerabilityFrequency.get(finding.type) || 0;
      this.database.vulnerabilityFrequency.set(finding.type, count + 1);
    });

    this.saveDatabase();
  }

  /**
   * Get vulnerability statistics from audit history
   */
  getVulnerabilityStats(): {
    type: VulnerabilityType;
    count: number;
    percentage: number;
  }[] {
    const total = Array.from(this.database.vulnerabilityFrequency.values()).reduce((a, b) => a + b, 0);

    if (total === 0) {
      return [];
    }

    return Array.from(this.database.vulnerabilityFrequency.entries())
      .map(([type, count]) => ({
        type,
        count,
        percentage: (count / total) * 100
      }))
      .sort((a, b) => b.count - a.count);
  }

  /**
   * Compare detections with audit findings
   */
  validateDetection(findings: Finding[], auditReport: AuditReport): {
    truePositives: number;
    falsePositives: number;
    falseNegatives: number;
    precision: number;
    recall: number;
  } {
    const detectedTypes = new Set(findings.map(f => f.type));
    const auditTypes = new Set(auditReport.findings.map(f => f.type));

    const truePositives = [...detectedTypes].filter(t => auditTypes.has(t)).length;
    const falsePositives = [...detectedTypes].filter(t => !auditTypes.has(t)).length;
    const falseNegatives = [...auditTypes].filter(t => !detectedTypes.has(t)).length;

    const precision = truePositives / (truePositives + falsePositives) || 0;
    const recall = truePositives / (truePositives + falseNegatives) || 0;

    return {
      truePositives,
      falsePositives,
      falseNegatives,
      precision,
      recall
    };
  }

  /**
   * Extract patterns from audit findings
   */
  extractPatterns(auditReport: AuditReport): DetectionPattern[] {
    const patterns: DetectionPattern[] = [];

    auditReport.findings.forEach(finding => {
      const pattern: DetectionPattern = {
        id: `${finding.type}-${Date.now()}`,
        type: finding.type,
        patterns: this.extractCodePatterns(finding.description),
        falsePositiveRate: 0.1, // Initial estimate
        detectionRate: 0.8,
        lastUpdated: new Date().toISOString()
      };

      patterns.push(pattern);
    });

    this.database.patterns.push(...patterns);
    this.saveDatabase();

    return patterns;
  }

  /**
   * Extract code patterns from finding description
   */
  private extractCodePatterns(description: string): string[] {
    const patterns: string[] = [];

    // Simple pattern extraction - in production, use NLP
    const keywords = [
      "delegatecall", "selfdestruct", "fallback", "payable",
      "require", "assert", "revert", "call", "send", "transfer",
      "external", "public", "internal", "private",
      "modifier", "constructor", "receive", "view", "pure"
    ];

    keywords.forEach(keyword => {
      if (description.toLowerCase().includes(keyword)) {
        patterns.push(keyword);
      }
    });

    return patterns;
  }

  /**
   * Get recommended improvements
   */
  getRecommendedImprovements(): string[] {
    const recommendations: string[] = [];
    const stats = this.getVulnerabilityStats();

    if (stats.length === 0) {
      return ["No audit data available for recommendations"];
    }

    stats.forEach((stat, index) => {
      if (index < 3) {
        recommendations.push(
          `Focus detector improvements on ${stat.type} (${stat.count} occurrences)`
        );
      }
    });

    // Check for detection accuracy
    const patterns = this.database.patterns;
    const lowAccuracyPatterns = patterns.filter(p => p.detectionRate < 0.7);

    if (lowAccuracyPatterns.length > 0) {
      recommendations.push(
        `Improve detection for: ${lowAccuracyPatterns.map(p => p.type).join(", ")}`
      );
    }

    return recommendations;
  }

  /**
   * Predict effort to fix finding
   */
  predictFixEffort(
    findingType: VulnerabilityType
  ): { effort: "TRIVIAL" | "SIMPLE" | "MODERATE" | "COMPLEX"; hours: number } {
    const effortMap: Record<VulnerabilityType, { effort: "TRIVIAL" | "SIMPLE" | "MODERATE" | "COMPLEX"; hours: number }> = {
      [VulnerabilityType.REENTRANCY]: { effort: "COMPLEX", hours: 8 },
      [VulnerabilityType.ACCESS_CONTROL]: { effort: "MODERATE", hours: 4 },
      [VulnerabilityType.INTEGER_OVERFLOW]: { effort: "SIMPLE", hours: 2 },
      [VulnerabilityType.INTEGER_UNDERFLOW]: { effort: "SIMPLE", hours: 2 },
      [VulnerabilityType.UNCHECKED_CALL]: { effort: "SIMPLE", hours: 1 },
      [VulnerabilityType.DELEGATECALL_RISK]: { effort: "COMPLEX", hours: 6 },
      [VulnerabilityType.TIMESTAMP_DEPENDENCY]: { effort: "MODERATE", hours: 3 },
      [VulnerabilityType.FRONTRUNNING]: { effort: "COMPLEX", hours: 8 },
      [VulnerabilityType.DENIAL_OF_SERVICE]: { effort: "COMPLEX", hours: 10 },
      [VulnerabilityType.SIGNATURE_REPLAY]: { effort: "COMPLEX", hours: 10 },
      [VulnerabilityType.ENTROPY_ILLUSION]: { effort: "COMPLEX", hours: 8 },
      [VulnerabilityType.TOKEN_MINT_BURN]: { effort: "COMPLEX", hours: 10 },
      [VulnerabilityType.LOGIC_ERROR]: { effort: "COMPLEX", hours: 6 },
      [VulnerabilityType.GAS_OPTIMIZATION]: { effort: "TRIVIAL", hours: 0.5 },
      [VulnerabilityType.BEST_PRACTICE]: { effort: "TRIVIAL", hours: 0.5 },
      [VulnerabilityType.TOKEN_INFLATION]: { effort: "COMPLEX", hours: 8 },
      [VulnerabilityType.INITIALIZATION]: { effort: "MODERATE", hours: 3 },
      [VulnerabilityType.STORAGE_COLLISION]: { effort: "SIMPLE", hours: 2 }
    };

    return effortMap[findingType] || { effort: "MODERATE", hours: 4 };
  }

  /**
   * Get database stats
   */
  getDatabaseStats(): {
    totalReports: number;
    totalFindings: number;
    totalPatterns: number;
    vulnerabilityTypes: number;
  } {
    return {
      totalReports: this.database.reports.length,
      totalFindings: Array.from(this.database.vulnerabilityFrequency.values()).reduce((a, b) => a + b, 0),
      totalPatterns: this.database.patterns.length,
      vulnerabilityTypes: this.database.vulnerabilityFrequency.size
    };
  }
}
