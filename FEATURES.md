# The-Machine: Enhanced Features Documentation

## Overview

This document describes the new professional-grade features added to The-Machine smart contract vulnerability analyzer.

---

## 1. SWC ID Mapping

### What is SWC?

The Smart Contract Weakness (SWC) Classification System is an official registry of known smart contract vulnerabilities. It maps Ethereum smart contract security issues to Common Weakness Enumeration (CWE) identifiers.

**Registry**: https://swcregistry.io/

### Module: `swc-registry.ts`

Purpose: Map all vulnerability types to official SWC identifiers and metadata

#### Key Classes

**SWCRegistry**
```typescript
// Get SWC mapping for a vulnerability type
const mapping = SWCRegistry.getMapping(VulnerabilityType.REENTRANCY);
// Result: {
//   swcId: "SWC-107",
//   title: "Reentrancy",
//   description: "Functions can be called repeatedly...",
//   consequence: "An attacker might be able to call...",
//   cwe: "CWE-663"
// }

// Get just the SWC ID
const swcId = SWCRegistry.getSWCId(VulnerabilityType.REENTRANCY);  // "SWC-107"

// Get registry URL for external linking
const url = SWCRegistry.getRegistryUrl(VulnerabilityType.REENTRANCY);
// https://swcregistry.io/SWC-107

// Resolve SWC ID to human-readable title
const title = SWCRegistry.resolveSWCTitle("SWC-107");  // "Reentrancy"
```

#### SWC ID Mappings

| Vulnerability Type | SWC ID | CWE |
|---|---|---|
| REENTRANCY | SWC-107 | CWE-663 |
| ACCESS_CONTROL | SWC-105 | CWE-284 |
| INTEGER_OVERFLOW | SWC-101 | CWE-190 |
| INTEGER_UNDERFLOW | SWC-101 | CWE-191 |
| UNCHECKED_CALL | SWC-104 | CWE-252 |
| DELEGATECALL_RISK | SWC-112 | CWE-829 |
| TIMESTAMP_DEPENDENCY | SWC-116 | CWE-829 |
| FRONTRUNNING | SWC-114 | CWE-362 |

---

## 2. Enhanced Confidence Scoring

### Module: `confidence-scoring.ts`

Purpose: Calculate precise confidence levels for vulnerability detections based on multiple factors

#### Confidence Factors

The system evaluates four key confidence factors:

1. **Pattern Match** (35% weight)
   - How well the code pattern matches known vulnerable patterns
   - Type-specific multipliers account for vulnerability certainty
   - Reentrancy: 1.2x (high certainty), Logic Error: 0.7x (low certainty)

2. **Code Analysis** (30% weight)
   - Depth of static analysis performed
   - More thorough analysis → higher confidence

3. **Risk Profile** (25% weight)
   - Match against known vulnerable behavior patterns
   - Context-specific risk assessment

4. **Constraint Analysis** (10% weight)
   - Whether constraints and guards are properly analyzed
   - Pass/fail basis for this factor

#### Usage Example

```typescript
import { ConfidenceScoringEngine } from "./confidence-scoring";

const criteria = {
  vulnerabilityType: VulnerabilityType.REENTRANCY,
  patternMatchStrength: 0.95,
  codeAnalysisDepth: 0.85,
  riskProfileMatch: 0.90,
  constraintAnalysisPass: true
};

const confidence = ConfidenceScoringEngine.calculateConfidence(criteria);
// Returns: 0.87 (87%)

// Get individual factor breakdown
const factors = ConfidenceScoringEngine.calculateFactors(criteria);
// {
//   patternMatch: 0.90,
//   codeAnalysis: 0.85,
//   riskProfile: 0.90,
//   constraintAnalysis: 1.0
// }

// Get confidence rating label
const label = ConfidenceScoringEngine.getRatingLabel(0.87);  // "High"

// Check if confidence meets severity requirement
const adequate = ConfidenceScoringEngine.isConfidenceAdequate(0.87, SeverityLevel.HIGH);
// Returns: true (0.87 >= 0.75 minimum for HIGH)
```

#### Confidence Thresholds by Severity

| Severity | Minimum Confidence |
|---|---|
| CRITICAL | 0.85 (85%) |
| HIGH | 0.75 (75%) |
| MEDIUM | 0.60 (60%) |
| LOW | 0.50 (50%) |
| INFO | 0.40 (40%) |

---

## 3. JSON Report Formatter

### Module: `json-report-formatter.ts`

Purpose: Generate structured reports in multiple formats for tool integration and analysis

#### Supported Formats

1. **JSON** - Structured, machine-readable format with SWC metadata
2. **SARIF** - Static Analysis Results Format (industry standard)
3. **CSV** - Spreadsheet-compatible format for analysis

#### JSON Report Generation

```typescript
import { JSONReportFormatter } from "./json-report-formatter";

const options = {
  includeSWC: true,           // Include SWC mapping info
  includeSeverityStats: true, // Include vulnerability statistics
  includeTimestamp: true,     // Include analysis timestamp
  prettyPrint: true,          // Human-readable formatting
  separateBySeverity: false   // Group by severity level
};

const jsonReport = JSONReportFormatter.generateJSONReport(report, options);
// Returns: Pretty-printed JSON string

// Save to file
const filePath = JSONReportFormatter.saveJSONReport(report, "./reports", options);
// Saves to: ./reports/{contractName}-report.json
```

#### JSON Report Structure

```json
{
  "metadata": {
    "contractName": "Token",
    "filePath": "./contracts/Token.sol",
    "analyzerVersion": "1.0.0",
    "analysisTimestamp": "2026-03-01T10:30:00Z",
    "totalFindings": 3
  },
  "summary": {
    "totalFindings": 3,
    "bySeverity": {
      "critical": 0,
      "high": 1,
      "medium": 2,
      "low": 0,
      "info": 0
    },
    "uniqueVulnerabilityTypes": ["REENTRANCY", "INTEGER_OVERFLOW"],
    "averageSeverity": 6.5
  },
  "scoring": {
    "overallScore": 6.2,
    "riskLevel": "HIGH",
    "scoreBreakdown": {
      "vulnerabilityScore": 5.8,
      "codeComplexity": 6.5,
      "bestPractices": 6.2
    },
    "recommendations": [...]
  },
  "findings": [
    {
      "id": "vuln-001",
      "type": "REENTRANCY",
      "severity": "HIGH",
      "title": "Reentrancy Vulnerability",
      "description": "...",
      "location": {
        "file": "./contracts/Token.sol",
        "line": 42,
        "column": 8,
        "startLine": 40,
        "endLine": 44
      },
      "swc": {
        "id": "SWC-107",
        "registryUrl": "https://swcregistry.io/SWC-107",
        "title": "Reentrancy",
        "cwe": "CWE-663"
      },
      "confidence": {
        "score": 0.87,
        "rating": "High",
        "factors": {
          "patternMatch": 0.90,
          "codeAnalysis": 0.85,
          "riskProfile": 0.90,
          "constraintAnalysis": 1.0
        }
      },
      "detectionMethod": "order-based-analysis",
      "relatedFindings": [],
      "aiExplanation": {
        "summary": "Reentrancy vulnerability detected",
        "technicalDetails": "...",
        "impact": "...",
        "likelihood": "HIGH",
        "mitigation": [...],
        "generatedAt": "2026-03-01T10:30:00Z"
      }
    }
  ]
}
```

#### SARIF Report Generation

```typescript
// Generate industry-standard SARIF format
const sarifReport = JSONReportFormatter.generateSARIFReport(report);
const filePath = path.join("./reports", "contract-report.sarif");
fs.writeFileSync(filePath, sarifReport);

// SARIF can be imported into:
// - GitHub Code Scanning
// - GitLab SAST
// - Azure DevOps
// - VSCode with Sarif Viewer
```

#### CSV Report Generation

```typescript
// Generate spreadsheet-compatible CSV
const csvReport = JSONReportFormatter.generateCSVReport(report);
const filePath = JSONReportFormatter.saveCSVReport(report, "./reports");

// CSV includes: ID, Type, Severity, Title, File, Line, Confidence, SWC ID, Description
```

---

## 4. Enhanced CLI Tool

### Module: `cli.ts`

Purpose: Professional command-line interface with multiple output format support

#### Commands

```bash
# Analyze a single contract
the-machine analyze <file.sol> [options]

# Analyze an entire project
the-machine project <directory> [options]

# Convert existing reports to different formats
the-machine report <report.json> [options]

# Show version
the-machine version

# Show help
the-machine --help
```

#### CLI Options

```bash
--format, -f <format>    Output format: text, json, sarif, csv (default: text)
--output, -o <path>      Output directory for reports (default: ./reports)
--quiet, -q              Suppress console output
--verbose, -v            Show detailed error information
--no-ai                  Disable AI explanations
--no-swc                 Disable SWC ID mapping display
--help, -h               Show help message
```

#### Examples

```bash
# Analyze contract and get JSON report
the-machine analyze ./contracts/Token.sol --format json --output ./security-reports

# Analyze project with AI explanations and SARIF output
the-machine project ./contracts --format sarif --withAI

# Generate CSV for spreadsheet analysis
the-machine analyze ./Token.sol --format csv --output ./reports

# Quiet mode for CI/CD pipelines
the-machine analyze ./Token.sol --format json --quiet --output ./results

# Verbose output for debugging
the-machine analyze ./Token.sol --verbose
```

#### Integration with CI/CD

```yaml
# GitHub Actions Example
- name: Run The-Machine Analysis
  run: |
    the-machine analyze ./contracts/Token.sol \
      --format sarif \
      --output ./sarif-reports \
      --quiet

- name: Upload SARIF to GitHub
  uses: github/codeql-action/upload-sarif@v2
  with:
    sarif_file: ./sarif-reports/Token-report.sarif
```

---

## 5. Enhanced AI Explanation Layer

### Module: `ai/explainer.ts`

Purpose: Provide comprehensive, context-aware explanations for detected vulnerabilities

#### AI Providers

1. **LocalProvider** (Default)
   - No API key required
   - Instant analysis
   - Rule-based explanations for known vulnerability types
   - Best for development and CI/CD

2. **OpenAIProvider**
   - Uses OpenAI GPT API
   - More detailed analysis
   - Requires API key
   - Best for in-depth audits

3. **AnthropicProvider**
   - Uses Anthropic Claude API
   - Advanced reasoning
   - Requires API key
   - Best for complex vulnerability analysis

#### Configuration

```typescript
import { AIExplainer } from "./ai/explainer";

// Use local provider (no API key needed)
const explainer = new AIExplainer({
  provider: "local"
});

// Use OpenAI
const explainer = new AIExplainer({
  provider: "openai",
  apiKey: process.env.OPENAI_API_KEY,
  model: "gpt-4",
  temperature: 0.5
});

// Use Anthropic
const explainer = new AIExplainer({
  provider: "anthropic",
  apiKey: process.env.ANTHROPIC_API_KEY,
  model: "claude-3-opus",
  temperature: 0.5
});
```

#### Usage

```typescript
// Explain a single finding
const explanation = await explainer.explain(finding, codeContext);
// Returns AIExplanation with:
// - summary: Brief overview
// - technicalDetails: How it works
// - impact: Potential consequences
// - likelihood: Exploitation probability
// - mitigation: Specific fixes
// - references: External resources

// Explain multiple findings
const findings = [...];
const explained = await explainer.explainFindings(findings, codeContext);
```

#### AI Explanation Structure

```typescript
interface AIExplanation {
  summary: string;           // Brief one-liner
  technicalDetails: string;  // Technical deep-dive
  impact: string;           // What can go wrong
  likelihood: string;       // HIGH/MEDIUM/LOW
  mitigation: string[];     // Step-by-step fixes
  references: string[];     // Documentation links
  generatedAt: string;      // Timestamp
}
```

#### Extended Explanation Coverage

The enhanced system now provides detailed explanations for all 11 vulnerability types:

- **REENTRANCY**: Checks-effects-interactions pattern, ReentrancyGuard
- **ACCESS_CONTROL**: require() checks, modifiers, RBAC
- **INTEGER_OVERFLOW**: SafeMath, Solidity 0.8+, bounds checking
- **INTEGER_UNDERFLOW**: SafeMath, explicit checks
- **UNCHECKED_CALL**: Return value verification, try-catch
- **DELEGATECALL_RISK**: Trusted contract validation, proxy patterns
- **TIMESTAMP_DEPENDENCY**: block.number, time-locks, VRF
- **FRONTRUNNING**: Slippage protection, commit-reveal, batch auctions
- **LOGIC_ERROR**: Testing, formal verification, code review
- **GAS_OPTIMIZATION**: Memory caching, loop optimization
- **BEST_PRACTICE**: Style guide, design patterns, documentation

---

## Integration Example

### Complete Workflow

```typescript
import {
  AnalysisOrchestrator,
  JSONReportFormatter,
  SWCRegistry,
  ConfidenceScoringEngine,
  AIExplainer
} from "the-machine";

// 1. Analyze contract
const orchestrator = new AnalysisOrchestrator(config);
const report = await orchestrator.analyzeContract("./Token.sol", "Token");

// 2. Generate multiple report formats
JSONReportFormatter.saveJSONReport(report, "./reports", {
  includeSWC: true,
  includeSeverityStats: true,
  prettyPrint: true
});

JSONReportFormatter.saveCSVReport(report, "./reports");

const sarifReport = JSONReportFormatter.generateSARIFReport(report);

// 3. Access SWC information
report.findings.forEach(finding => {
  const mapping = SWCRegistry.getMapping(finding.type);
  console.log(`${finding.type}: ${mapping.swcId} - ${mapping.title}`);
});

// 4. Use AI explanations
const explainer = new AIExplainer({ provider: "local" });
const explained = await explainer.explainFindings(report.findings, sourceCode);

// 5. Confidence metrics
report.findings.forEach(finding => {
  const isAdequate = ConfidenceScoringEngine.isConfidenceAdequate(
    finding.confidence,
    finding.severity
  );
  console.log(`${finding.title}: ${finding.confidence * 100}% confidence (${isAdequate ? 'PASS' : 'FAIL'})`);
});
```

---

## Version History

- **v1.1.0** (March 2026)
  - Added symbolic execution support to exploit simulator
  - Created VS Code extension with analysis command and dashboard
  - Added GitHub CI workflow for build/test/analysis
  - Enhanced risk scoring dashboard with charts
  - Introduced training module for custom vulnerability classifier


- **v1.0.0** (March 2026)
  - Added SWC ID mapping
  - Added confidence scoring engine
  - Added JSON/SARIF/CSV report formatters
  - Enhanced CLI with format options
  - Extended AI explanations for all vulnerability types
  - Added new detectors: IntegerOverflow, DelegateCall, Timestamp, Frontrunning

---

## References

- **SWC Registry**: https://swcregistry.io/
- **CWE**: https://cwe.mitre.org/
- **SARIF Spec**: https://sarifweb.azurewebsites.net/
- **Solidity Best Practices**: https://consensys.github.io/smart-contract-best-practices/
- **OpenZeppelin Contracts**: https://docs.openzeppelin.com/contracts/
