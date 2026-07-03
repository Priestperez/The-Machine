/**
 * Confidence Scoring Engine
 * Calculates confidence levels for vulnerability detections
 */

import { VulnerabilityType, SeverityLevel, ConfidenceFactors } from "./types";

export interface ConfidenceCriteria {
  vulnerabilityType: VulnerabilityType;
  patternMatchStrength: number; // 0-1
  codeAnalysisDepth: number; // 0-1
  riskProfileMatch: number; // 0-1
  constraintAnalysisPass: boolean;
}

export class ConfidenceScoringEngine {
  /**
   * Calculate overall confidence based on multiple factors
   */
  static calculateConfidence(criteria: ConfidenceCriteria): number {
    const factors = this.calculateFactors(criteria);
    
    // Weighted average of factors
    const weights = {
      patternMatch: 0.35,
      codeAnalysis: 0.30,
      riskProfile: 0.25,
      constraintAnalysis: 0.10
    };

    const confidence = 
      (factors.patternMatch * weights.patternMatch) +
      (factors.codeAnalysis * weights.codeAnalysis) +
      (factors.riskProfile * weights.riskProfile) +
      (factors.constraintAnalysis * weights.constraintAnalysis);

    return Math.min(1.0, Math.max(0.0, confidence));
  }

  /**
   * Calculate individual confidence factors
   */
  static calculateFactors(criteria: ConfidenceCriteria): ConfidenceFactors {
    return {
      patternMatch: this.scorePatternMatch(criteria),
      codeAnalysis: this.scoreCodeAnalysis(criteria),
      riskProfile: this.scoreRiskProfile(criteria),
      constraintAnalysis: criteria.constraintAnalysisPass ? 1.0 : 0.5
    };
  }

  /**
   * Score pattern matching confidence
   */
  private static scorePatternMatch(criteria: ConfidenceCriteria): number {
    const baseScore = criteria.patternMatchStrength;
    
    // Adjust based on vulnerability type certainty
    const typeMultiplier = this.getTypePatternMultiplier(criteria.vulnerabilityType);
    
    return Math.min(1.0, baseScore * typeMultiplier);
  }

  /**
   * Score code analysis confidence
   */
  private static scoreCodeAnalysis(criteria: ConfidenceCriteria): number {
    // Deep analysis increases confidence
    return criteria.codeAnalysisDepth;
  }

  /**
   * Score risk profile match
   */
  private static scoreRiskProfile(criteria: ConfidenceCriteria): number {
    // How well the pattern matches known vulnerable patterns
    return criteria.riskProfileMatch;
  }

  /**
   * Get type-specific pattern multiplier
   */
  private static getTypePatternMultiplier(type: VulnerabilityType): number {
    const multipliers: Record<VulnerabilityType, number> = {
      [VulnerabilityType.REENTRANCY]: 1.2, // High certainty for clear patterns
      [VulnerabilityType.ACCESS_CONTROL]: 1.0,
      [VulnerabilityType.INTEGER_OVERFLOW]: 0.95, // Needs context
      [VulnerabilityType.INTEGER_UNDERFLOW]: 0.95, // Needs context
      [VulnerabilityType.UNCHECKED_CALL]: 1.1, // Easy to detect
      [VulnerabilityType.DELEGATECALL_RISK]: 1.15, // Clear pattern
      [VulnerabilityType.TIMESTAMP_DEPENDENCY]: 0.85, // Can be intentional
      [VulnerabilityType.FRONTRUNNING]: 0.8, // Context dependent
      [VulnerabilityType.DENIAL_OF_SERVICE]: 0.95, // High-risk class with strong heuristic checks
      [VulnerabilityType.SIGNATURE_REPLAY]: 0.94, // high certainty if ecrecover/meta-transaction is detected without replay protection
      [VulnerabilityType.ENTROPY_ILLUSION]: 0.93, // strong heuristic rely on predictable on-chain entropy fields
      [VulnerabilityType.TOKEN_MINT_BURN]: 0.94, // severe manipulation of token economics
      [VulnerabilityType.LOGIC_ERROR]: 0.7, // Hardest to detect
      [VulnerabilityType.GAS_OPTIMIZATION]: 0.9, // Usually clear
      [VulnerabilityType.BEST_PRACTICE]: 0.75, // Subjective
      [VulnerabilityType.TOKEN_INFLATION]: 0.95, // Critical token economics
      [VulnerabilityType.INITIALIZATION]: 0.9, // Clear pattern
      [VulnerabilityType.STORAGE_COLLISION]: 0.85 // Upgradeable contracts
    };

    return multipliers[type] || 1.0;
  }

  /**
   * Suggest confidence threshold for severity level
   */
  static getMinimumConfidenceForSeverity(severity: SeverityLevel): number {
    const thresholds: Record<SeverityLevel, number> = {
      [SeverityLevel.CRITICAL]: 0.85,
      [SeverityLevel.HIGH]: 0.75,
      [SeverityLevel.MEDIUM]: 0.60,
      [SeverityLevel.LOW]: 0.50,
      [SeverityLevel.INFO]: 0.40
    };

    return thresholds[severity];
  }

  /**
   * Validate if confidence is adequate for severity
   */
  static isConfidenceAdequate(confidence: number, severity: SeverityLevel): boolean {
    return confidence >= this.getMinimumConfidenceForSeverity(severity);
  }

  /**
   * Get confidence rating label
   */
  static getRatingLabel(confidence: number): string {
    if (confidence >= 0.9) return "Very High";
    if (confidence >= 0.75) return "High";
    if (confidence >= 0.6) return "Medium";
    if (confidence >= 0.4) return "Low";
    return "Very Low";
  }

  /**
   * Batch score multiple findings
   */
  static scoreBatch(criteriaList: ConfidenceCriteria[]): number[] {
    return criteriaList.map(criteria => this.calculateConfidence(criteria));
  }
}
