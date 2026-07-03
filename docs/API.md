# The-Machine API Reference

## Core Classes

### AnalysisOrchestrator

Main entry point for contract analysis.

#### Constructor

```typescript
constructor(config: AnalyzerConfig)
```

**Parameters:**
- `config` - Configuration object with analyzer settings

**Example:**

```typescript
const orchestrator = new AnalysisOrchestrator({
  enableAI: true,
  aiProvider: 'local',
  detectionMethods: ['reentrancy', 'access-control'],
  scoringWeights: { /* ... */ },
  exploitSimulationEnabled: true,
  learningEnabled: true
});
```

#### Methods

##### analyzeContract(filePath, contractName)

Analyze a single smart contract.

```typescript
async analyzeContract(
  filePath: string,
  contractName: string
): Promise<VulnerabilityReport>
```

**Parameters:**
- `filePath` - Path to the Solidity file
- `contractName` - Name of the contract to analyze

**Returns:** Promise resolving to `VulnerabilityReport` object

**Example:**

```typescript
const report = await orchestrator.analyzeContract(
  './contracts/Token.sol',
  'Token'
);
console.log(`Found ${report.findings.length} vulnerabilities`);
```

##### analyzeProject(projectPath)

Analyze all Solidity files in a project.

```typescript
async analyzeProject(projectPath: string): Promise<VulnerabilityReport[]>
```

**Parameters:**
- `projectPath` - Root directory containing Solidity contracts

**Returns:** Promise resolving to array of `VulnerabilityReport` objects

**Example:**

```typescript
const reports = await orchestrator.analyzeProject('./contracts');
reports.forEach(report => {
  console.log(`${report.contractName}: ${report.findings.length} findings`);
});
```

##### generateReport(reports, format)

Generate a formatted report from multiple analyses.

```typescript
generateReport(
  reports: VulnerabilityReport[],
  format: 'json' | 'markdown' | 'html'
): string
```

**Parameters:**
- `reports` - Array of vulnerability reports
- `format` - Output format

**Returns:** Formatted report string

**Example:**

```typescript
const markdownReport = orchestrator.generateReport(reports, 'markdown');
console.log(markdownReport);
```

##### saveReports(reports, outputDir)

Save reports to the file system.

```typescript
saveReports(
  reports: VulnerabilityReport[],
  outputDir: string
): void
```

**Parameters:**
- `reports` - Array of vulnerability reports
- `outputDir` - Directory to save reports

**Example:**

```typescript
orchestrator.saveReports(reports, './reports');
```

##### getLearningSystem()

Get access to the learning system.

```typescript
getLearningSystem(): LearningSystem
```

**Returns:** `LearningSystem` instance

##### getScorer()

Get access to the scoring engine.

```typescript
getScorer(): ScoringEngine
```

**Returns:** `ScoringEngine` instance

---

### DetectorManager

Manages vulnerability detection.

#### Methods

##### registerDetector(detector)

Register a custom detector.

```typescript
registerDetector(detector: BaseDetector): void
```

**Parameters:**
- `detector` - Custom detector instance

**Example:**

```typescript
class CustomDetector extends BaseDetector {
  detect(): Finding[] {
    // Custom detection logic
    return [];
  }
}

manager.registerDetector(new CustomDetector(name, path, source, ast));
```

##### initializeDefaultDetectors(contractName, filePath, source, ast)

Initialize the default detector suite.

```typescript
initializeDefaultDetectors(
  contractName: string,
  filePath: string,
  source: string,
  ast: any
): void
```

##### detectVulnerabilities()

Run all registered detectors.

```typescript
detectVulnerabilities(): DetectionResult
```

**Returns:** `DetectionResult` with findings and metadata

**Example:**

```typescript
const result = manager.detectVulnerabilities();
console.log(`Found ${result.vulnerabilities.length} vulnerabilities`);
```

---

### ScoringEngine

Calculates risk scores and metrics.

#### Constructor

```typescript
constructor(weights?: Partial<ScoringWeights>)
```

#### Methods

##### calculateScore(findings)

Calculate overall risk score.

```typescript
calculateScore(findings: Finding[]): ScoringResult
```

**Returns:** `ScoringResult` with scores and recommendations

**Example:**

```typescript
const result = scorer.calculateScore(findings);
console.log(`Risk Level: ${result.riskLevel}`);
console.log(`Score: ${result.overallScore}/10`);
```

##### calculateVulnerabilityScore(findings)

Calculate vulnerability-specific score.

```typescript
calculateVulnerabilityScore(findings: Finding[]): number
```

**Returns:** Score from 0-10

##### recordScore(score, findings)

Record score in history.

```typescript
recordScore(score: number, findings: Finding[]): void
```

##### getScoreHistory()

Get historical scores.

```typescript
getScoreHistory(): AnalysisTrend[]
```

---

### AIExplainer

Generates AI-powered explanations.

#### Constructor

```typescript
constructor(config: AIProviderConfig)
```

**Parameters:**
- `config.provider` - 'openai', 'anthropic', or 'local'
- `config.apiKey` - API key for provider
- `config.model` - Model to use

**Example:**

```typescript
const explainer = new AIExplainer({
  provider: 'openai',
  apiKey: process.env.OPENAI_API_KEY,
  model: 'gpt-4'
});
```

#### Methods

##### explain(finding, codeContext)

Generate explanation for a finding.

```typescript
async explain(
  finding: Finding,
  codeContext: string
): Promise<AIExplanation>
```

**Returns:** `AIExplanation` with summary, impact, and recommendations

**Example:**

```typescript
const explanation = await explainer.explain(finding, codeSnippet);
console.log(explanation.summary);
```

##### explainFindings(findings, codeContext)

Generate explanations for multiple findings.

```typescript
async explainFindings(
  findings: Finding[],
  codeContext: string
): Promise<Finding[]>
```

**Returns:** Array of findings with explanations attached

---

### ExploitSimulator

Simulates potential exploits.

#### Methods

##### generateExploitSimulations(findings)

Generate exploit simulations for findings.

```typescript
generateExploitSimulations(findings: Finding[]): ExploitSimulation[]
```

**Returns:** Array of `ExploitSimulation` objects

**Example:**

```typescript
const exploits = simulator.generateExploitSimulations(findings);
exploits.forEach(exploit => {
  console.log(`Likelihood: ${exploit.likelihood * 100}%`);
});
```

##### generateAttackNarrative(simulation)

Create a human-readable attack narrative.

```typescript
generateAttackNarrative(simulation: ExploitSimulation): string
```

**Returns:** Markdown-formatted attack description

---

### LearningSystem

Learns from audit reports.

#### Constructor

```typescript
constructor(dbPath: string = "./audit-database.json")
```

#### Methods

##### addAuditReport(report)

Add an audit report to the database.

```typescript
addAuditReport(report: AuditReport): void
```

**Example:**

```typescript
learning.addAuditReport({
  id: 'audit-2024-01',
  contractAddress: '0x...',
  contractName: 'Token',
  auditDate: '2024-01-01',
  findings: [
    {
      type: 'REENTRANCY',
      severity: 'CRITICAL',
      description: '...',
      impact: '...',
      remediation: '...',
      verified: true
    }
  ],
  severity: 'CRITICAL'
});
```

##### getVulnerabilityStats()

Get vulnerability statistics.

```typescript
getVulnerabilityStats(): Array<{
  type: VulnerabilityType;
  count: number;
  percentage: number;
}>
```

##### validateDetection(findings, auditReport)

Compare detected findings with audit.

```typescript
validateDetection(
  findings: Finding[],
  auditReport: AuditReport
): {
  truePositives: number;
  falsePositives: number;
  falseNegatives: number;
  precision: number;
  recall: number;
}
```

##### getRecommendedImprovements()

Get recommendations for detector improvements.

```typescript
getRecommendedImprovements(): string[]
```

##### predictFixEffort(findingType)

Estimate effort to fix a finding.

```typescript
predictFixEffort(findingType: VulnerabilityType): {
  effort: 'TRIVIAL' | 'SIMPLE' | 'MODERATE' | 'COMPLEX';
  hours: number;
}
```

---

## Types

### VulnerabilityReport

```typescript
interface VulnerabilityReport {
  contractName: string;
  filePath: string;
  analysisTimestamp: string;
  analyzerVersion: string;
  findings: Finding[];
  summary: ReportSummary;
  scoring: ScoringResult;
}
```

### Finding

```typescript
interface Finding {
  id: string;
  type: VulnerabilityType;
  severity: SeverityLevel;
  title: string;
  description: string;
  location: SourceLocation;
  codeSnippet: CodeSnippet;
  aiExplanation?: AIExplanation;
  score: number;
  confidence: number;
  detectionMethod: string;
  relatedFindings?: string[];
}
```

### ScoringResult

```typescript
interface ScoringResult {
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
```

### AIExplanation

```typescript
interface AIExplanation {
  summary: string;
  technicalDetails: string;
  impact: string;
  likelihood: string;
  mitigation: string[];
  references: string[];
  generatedAt: string;
}
```

---

## Enums

### SeverityLevel

```typescript
enum SeverityLevel {
  CRITICAL = "CRITICAL",
  HIGH = "HIGH",
  MEDIUM = "MEDIUM",
  LOW = "LOW",
  INFO = "INFO"
}
```

### VulnerabilityType

```typescript
enum VulnerabilityType {
  REENTRANCY = "REENTRANCY",
  ACCESS_CONTROL = "ACCESS_CONTROL",
  INTEGER_OVERFLOW = "INTEGER_OVERFLOW",
  INTEGER_UNDERFLOW = "INTEGER_UNDERFLOW",
  UNCHECKED_CALL = "UNCHECKED_CALL",
  DELEGATECALL_RISK = "DELEGATECALL_RISK",
  TIMESTAMP_DEPENDENCY = "TIMESTAMP_DEPENDENCY",
  FRONTRUNNING = "FRONTRUNNING",
  LOGIC_ERROR = "LOGIC_ERROR",
  GAS_OPTIMIZATION = "GAS_OPTIMIZATION",
  BEST_PRACTICE = "BEST_PRACTICE"
}
```

---

## Error Handling

### Common Errors

```typescript
try {
  const report = await orchestrator.analyzeContract(filePath, name);
} catch (error) {
  if (error instanceof SyntaxError) {
    console.error('Invalid Solidity syntax');
  } else if (error instanceof FileNotFoundError) {
    console.error('File not found');
  } else {
    console.error('Analysis failed:', error.message);
  }
}
```

---

## Examples

### Complete Analysis Pipeline

```typescript
import { AnalysisOrchestrator } from 'the-machine';

const orchestrator = new AnalysisOrchestrator({
  enableAI: true,
  aiProvider: 'local',
  detectionMethods: ['reentrancy', 'access-control'],
  exploitSimulationEnabled: true,
  learningEnabled: true
});

// Analyze
const report = await orchestrator.analyzeContract(
  './contracts/Token.sol',
  'Token'
);

// Access components
const scorer = orchestrator.getScorer();
const learning = orchestrator.getLearningSystem();

// Save
orchestrator.saveReports([report], './reports');

console.log(`Risk Level: ${report.scoring.riskLevel}`);
console.log(`Findings: ${report.findings.length}`);
```

### Custom Detector

```typescript
import { BaseDetector, Finding, SeverityLevel, VulnerabilityType } from 'the-machine';

class CustomDetector extends BaseDetector {
  detect(): Finding[] {
    const findings: Finding[] = [];
    
    // Your detection logic here
    
    return findings;
  }
}

const detector = new CustomDetector(name, path, source, ast);
manager.registerDetector(detector);
```

---

## Support

For issues and questions, please visit:
- [GitHub Issues](https://github.com/your-org/the-machine/issues)
- [Documentation](./QUICKSTART.md)
- [Configuration Guide](./CONFIGURATION.md)
