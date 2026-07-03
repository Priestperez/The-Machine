/**
 * The-Machine Core Types
 * Defines all shared types and interfaces
 */

export enum SeverityLevel {
  CRITICAL = "CRITICAL",
  HIGH = "HIGH",
  MEDIUM = "MEDIUM",
  LOW = "LOW",
  INFO = "INFO"
}

export enum VulnerabilityType {
  REENTRANCY = "REENTRANCY",
  ACCESS_CONTROL = "ACCESS_CONTROL",
  INTEGER_OVERFLOW = "INTEGER_OVERFLOW",
  INTEGER_UNDERFLOW = "INTEGER_UNDERFLOW",
  UNCHECKED_CALL = "UNCHECKED_CALL",
  DELEGATECALL_RISK = "DELEGATECALL_RISK",
  TIMESTAMP_DEPENDENCY = "TIMESTAMP_DEPENDENCY",
  FRONTRUNNING = "FRONTRUNNING",
  DENIAL_OF_SERVICE = "DENIAL_OF_SERVICE",
  SIGNATURE_REPLAY = "SIGNATURE_REPLAY",
  ENTROPY_ILLUSION = "ENTROPY_ILLUSION",
  TOKEN_MINT_BURN = "TOKEN_MINT_BURN",
  LOGIC_ERROR = "LOGIC_ERROR",
  GAS_OPTIMIZATION = "GAS_OPTIMIZATION",
  BEST_PRACTICE = "BEST_PRACTICE",
  TOKEN_INFLATION = "TOKEN_INFLATION",
  INITIALIZATION = "INITIALIZATION",
  STORAGE_COLLISION = "STORAGE_COLLISION"
}

export interface SourceLocation {
  file: string;
  line: number;
  column: number;
  startLine: number;
  endLine: number;
  startChar: number;
  endChar: number;
}

export interface CodeSnippet {
  code: string;
  language: string;
  highlightLines: number[];
}

export interface Finding {
  id: string;
  type: VulnerabilityType;
  severity: SeverityLevel;
  title: string;
  description: string;
  location: SourceLocation;
  codeSnippet: CodeSnippet;
  aiExplanation?: AIExplanation;
  remediation?: {
    fix: string;
    poc: string;
    references?: string[];
  };
  score: number;
  confidence: number;
  confidenceFactors?: ConfidenceFactors;
  detectionMethod: string;
  swcId?: string;
  relatedFindings?: string[];
}

export interface ConfidenceFactors {
  patternMatch: number;
  codeAnalysis: number;
  riskProfile: number;
  constraintAnalysis: number;
}

export interface AIExplanation {
  summary: string;
  technicalDetails: string;
  impact: string;
  likelihood: string;
  mitigation: string[];
  references: string[];
  generatedAt: string;
}

export interface VulnerabilityReport {
  contractName: string;
  filePath: string;
  analysisTimestamp: string;
  analyzerVersion: string;
  findings: Finding[];
  summary: ReportSummary;
  scoring: ScoringResult;
}

export interface ReportSummary {
  totalFindings: number;
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  infoCount: number;
  averageSeverity: number;
  uniqueVulnerabilityTypes: Set<VulnerabilityType>;
}

export interface ScoringResult {
  overallScore: number;
  riskLevel: string;
  scoreBreakdown: {
    vulnerabilityScore: number;
    codeComplexity: number;
    bestPractices: number;
  };
  recommendations: string[];
  trends?: AnalysisTrend[];
}

export interface AnalysisTrend {
  date: string;
  score: number;
  criticalCount: number;
  totalFindings: number;
}

export interface ExploitSimulation {
  vulnerabilityId: string;
  exploitPath: TransactionSequence[];
  preconditions: string[];
  impact: string;
  likelihood: number;
  recoveryPossible: boolean;
  gasUsed: number;
}

export interface TransactionSequence {
  step: number;
  function: string;
  parameters: Record<string, unknown>;
  expectedState: Record<string, unknown>;
  actualState?: Record<string, unknown>;
  success: boolean;
}

export interface AuditReport {
  id: string;
  contractAddress: string;
  contractName: string;
  auditDate: string;
  findings: AuditFinding[];
  severity: "CRITICAL" | "HIGH" | "MEDIUM";
}

export interface AuditFinding {
  type: VulnerabilityType;
  severity: SeverityLevel;
  description: string;
  impact: string;
  remediation: string;
  verified: boolean;
}

export interface AnalyzerConfig {
  enableAI: boolean;
  aiProvider: "openai" | "anthropic" | "local";
  aiModel?: string;
  detectionMethods: string[];
  scoringWeights: Record<string, number>;
  exploitSimulationEnabled: boolean;
  learningEnabled: boolean;
  enableSymbolic?: boolean; // toggle symbolic exploit simulation
}

export interface DetectionResult {
  vulnerabilities: Finding[];
  metadata: {
    detectionTime: number;
    filesAnalyzed: number;
    astNodesProcessed: number;
  };
}
