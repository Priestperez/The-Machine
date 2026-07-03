/**
 * Vulnerability Scoring Engine
 * Calculates risk scores and severity levels
 */

import { Finding, SeverityLevel, ScoringResult, AnalysisTrend } from "../types";

export interface ScoringWeights {
  vulnerabilityScore: number;
  codeComplexity: number;
  bestPractices: number;
}

export class ScoringEngine {
  private weights: ScoringWeights;
  private scoreHistory: AnalysisTrend[] = [];

  constructor(weights?: Partial<ScoringWeights>) {
    this.weights = {
      vulnerabilityScore: 0.6,
      codeComplexity: 0.2,
      bestPractices: 0.2,
      ...weights
    };
  }

  /**
   * Calculate overall vulnerability score
   */
  calculateVulnerabilityScore(findings: Finding[]): number {
    if (findings.length === 0) {
      return 10.0; // Perfect score
    }

    let totalScore = 0;
    findings.forEach(finding => {
      totalScore += finding.score * finding.confidence;
    });

    // Average score and normalize to 0-10 scale
    const avgScore = totalScore / findings.length;
    // Convert from 0-10 to score where 10 is worst
    return Math.min(10, avgScore);
  }

  /**
   * Estimate code complexity (0-10)
   */
  calculateCodeComplexity(findings: Finding[]): number {
    // Simple heuristic: count unique functions/contracts mentioned
    const uniqueLocations = new Set(findings.map(f => f.location.line));
    const complexity = (uniqueLocations.size / 50) * 10; // Assume 50 is average
    return Math.min(10, complexity);
  }

  /**
   * Calculate best practices score (0-10)
   */
  calculateBestPracticesScore(findings: Finding[]): number {
    const bestPracticeCount = findings.filter(
      f => f.severity === SeverityLevel.INFO
    ).length;
    const score = (bestPracticeCount / Math.max(1, findings.length)) * 10;
    return Math.min(10, score);
  }

  /**
   * Generate overall scoring result
   */
  calculateScore(findings: Finding[]): ScoringResult {
    const vulnScore = this.calculateVulnerabilityScore(findings);
    const complexityScore = this.calculateCodeComplexity(findings);
    const practicesScore = this.calculateBestPracticesScore(findings);

    // Weighted calculation
    const overallScore =
      vulnScore * this.weights.vulnerabilityScore +
      complexityScore * this.weights.codeComplexity +
      practicesScore * this.weights.bestPractices;

    // Inverse score: 10 is best, 0 is worst
    const finalScore = 10 - overallScore;

    const riskLevel = this.getRiskLevel(finalScore, findings);
    const recommendations = this.generateRecommendations(findings, finalScore);

    return {
      overallScore: Math.max(0, Math.min(10, finalScore)),
      riskLevel,
      scoreBreakdown: {
        vulnerabilityScore: Math.max(0, 10 - vulnScore),
        codeComplexity: 10 - complexityScore,
        bestPractices: 10 - practicesScore
      },
      recommendations,
      trends: this.getRecentTrends()
    };
  }

  /**
   * Determine risk level from score
   */
  private getRiskLevel(score: number, findings: Finding[]): string {
    const criticalCount = findings.filter(f => f.severity === SeverityLevel.CRITICAL).length;

    if (criticalCount > 0) {
      return "CRITICAL";
    }

    if (score < 3) {
      return "CRITICAL";
    } else if (score < 5) {
      return "HIGH";
    } else if (score < 7) {
      return "MEDIUM";
    } else if (score < 8.5) {
      return "LOW";
    } else {
      return "SAFE";
    }
  }

  /**
   * Generate recommendations
   */
  private generateRecommendations(findings: Finding[], score: number): string[] {
    const recommendations: string[] = [];

    if (findings.length === 0) {
      return ["Contract appears to be secure based on static analysis"];
    }

    const criticalFindings = findings.filter(f => f.severity === SeverityLevel.CRITICAL);
    if (criticalFindings.length > 0) {
      recommendations.push(`Address ${criticalFindings.length} critical vulnerability (ies) immediately`);
    }

    const accessControlIssues = findings.filter(f => f.type === "ACCESS_CONTROL");
    if (accessControlIssues.length > 0) {
      recommendations.push("Review and strengthen access control mechanisms");
    }

    const reentrancyIssues = findings.filter(f => f.type === "REENTRANCY");
    if (reentrancyIssues.length > 0) {
      recommendations.push("Implement reentrancy guards (e.g., OpenZeppelin ReentrancyGuard)");
    }

    if (score < 7 && findings.length > 3) {
      recommendations.push("Consider professional smart contract audit given the number of issues");
    }

    if (score >= 7) {
      recommendations.push("Continue with security testing and code review");
    }

    return recommendations;
  }

  /**
   * Record a scoring result in history
   */
  recordScore(score: number, findings: Finding[]): void {
    const criticalCount = findings.filter(f => f.severity === SeverityLevel.CRITICAL).length;
    
    this.scoreHistory.push({
      date: new Date().toISOString(),
      score,
      criticalCount,
      totalFindings: findings.length
    });

    // Keep only last 30 days
    if (this.scoreHistory.length > 30) {
      this.scoreHistory = this.scoreHistory.slice(-30);
    }
  }

  /**
   * Get recent trends
   */
  private getRecentTrends(): AnalysisTrend[] {
    return this.scoreHistory.slice(-10);
  }

  /**
   * Get score history
   */
  getScoreHistory(): AnalysisTrend[] {
    return [...this.scoreHistory];
  }

  /**
   * Calculate severity distribution
   */
  calculateSeverityDistribution(findings: Finding[]): Record<SeverityLevel, number> {
    const distribution: Record<SeverityLevel, number> = {
      [SeverityLevel.CRITICAL]: 0,
      [SeverityLevel.HIGH]: 0,
      [SeverityLevel.MEDIUM]: 0,
      [SeverityLevel.LOW]: 0,
      [SeverityLevel.INFO]: 0
    };

    findings.forEach(finding => {
      distribution[finding.severity]++;
    });

    return distribution;
  }

  /**
   * Compare two scores
   */
  compareScores(oldScore: number, newScore: number): {
    improved: boolean;
    difference: number;
    percentChange: number;
  } {
    const difference = newScore - oldScore;
    const percentChange = (difference / oldScore) * 100;

    return {
      improved: newScore > oldScore,
      difference,
      percentChange
    };
  }
}

export default ScoringEngine;
