/**
 * The-Machine Main Index
 * Exports all public APIs
 */

// Types
export * from "./types";

// Detectors
export { BaseDetector, ASTAnalyzer, DetectorManager } from "./detectors";

// AI Explanations
export { AIExplainer, AIProvider, OpenAIProvider, AnthropicProvider, LocalProvider } from "./ai/explainer";

// Output Formatting
export { OutputFormatter } from "./output/formatter";
export { JSONReportFormatter } from "./json-report-formatter";

// SWC Registry
export { SWCRegistry } from "./swc-registry";

// Confidence Scoring
export { ConfidenceScoringEngine } from "./confidence-scoring";

// Scoring
export { ScoringEngine } from "./scoring/scoring.engine";

// Exploit Simulation
export { ExploitSimulator } from "./exploit/simulator";
export { SymbolicExecutor } from "./exploit/symbolic-executor";

// Learning System
export { LearningSystem } from "./learning/learning.system";

// Training Utilities
export { VulnerabilityClassifier } from "./training/classifier";

// Orchestrator
export { AnalysisOrchestrator } from "./orchestrator";
