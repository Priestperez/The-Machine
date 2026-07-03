# Integration Guide: The-Machine v1.0.0

## Quick Start

### 1. Installation

```bash
npm install
npm run build
npm link  # Make CLI available globally (or use: npx src/cli.ts)
```

### 2. Basic Analysis

```bash
# Analyze single contract
the-machine analyze ./contracts/Token.sol

# Analyze entire project
the-machine project ./contracts

# Get JSON output
the-machine analyze ./Token.sol --format json --output ./reports
```

### 3. View Results

Generated reports in `./reports/`:
- `{contract}-report.json` - Detailed JSON with SWC metadata
- `{contract}-report.sarif` - SARIF format for IDE/GitHub integration
- `{contract}-report.csv` - Spreadsheet format

---

## Architecture Overview

```
The-Machine
├── Detectors (7 types)
│   ├── Reentrancy (with order detection)
│   ├── Access Control
│   ├── Integer Overflow/Underflow
│   ├── Unchecked Call
│   ├── DelegateCall Risk
│   ├── Timestamp Dependency
│   └── Frontrunning
│
├── Analysis Pipeline
│   ├── AST Parsing
│   ├── Pattern Detection
│   ├── Confidence Scoring
│   └── Finding Correlation
│
├── Output Formatting
│   ├── JSON (with SWC metadata)
│   ├── SARIF (industry standard)
│   ├── CSV (spreadsheet analysis)
│   └── Text (console output)
│
├── AI Layer
│   ├── Local Explanations (default)
│   ├── OpenAI Integration
│   └── Anthropic Integration
│
└── CLI Interface
    ├── Single contract analysis
    ├── Project analysis
    ├── Format conversion
    └── Batch processing
```

---

## Key Components Usage

### 1. SWC Registry

```typescript
import { SWCRegistry, VulnerabilityType } from "the-machine";

// Map vulnerability to standard ID
const swcId = SWCRegistry.getSWCId(VulnerabilityType.REENTRANCY);
// Output: "SWC-107"

// Get full mapping
const mapping = SWCRegistry.getMapping(VulnerabilityType.REENTRANCY);
// {
//   swcId: "SWC-107",
//   title: "Reentrancy",
//   description: "...",
//   consequence: "...",
//   cwe: "CWE-663"
// }

// Get help URL
const url = SWCRegistry.getRegistryUrl(VulnerabilityType.REENTRANCY);
// https://swcregistry.io/SWC-107
```

### 2. Confidence Scoring

```typescript
import { ConfidenceScoringEngine } from "the-machine";

const criteria = {
  vulnerabilityType: VulnerabilityType.REENTRANCY,
  patternMatchStrength: 0.95,      // Pattern clearly matches
  codeAnalysisDepth: 0.85,         // Deep analysis performed
  riskProfileMatch: 0.90,          // High risk pattern confirmed
  constraintAnalysisPass: true     // Constraints verified
};

const confidence = ConfidenceScoringEngine.calculateConfidence(criteria);
// 0.87 (87%)

const rating = ConfidenceScoringEngine.getRatingLabel(confidence);
// "High"

// Validate against severity
const isAdequate = ConfidenceScoringEngine.isConfidenceAdequate(
  confidence,
  SeverityLevel.HIGH
);
// true (0.87 >= 0.75 minimum for HIGH)
```

### 3. JSON Report Formatting

```typescript
import { JSONReportFormatter } from "the-machine";

// Generate JSON with all features
const json = JSONReportFormatter.generateJSONReport(report, {
  includeSWC: true,
  includeSeverityStats: true,
  prettyPrint: true,
  separateBySeverity: true
});

// Save to file
const filePath = JSONReportFormatter.saveJSONReport(
  report,
  "./reports",
  { includeSWC: true }
);

// Generate SARIF for GitHub/IDE
const sarif = JSONReportFormatter.generateSARIFReport(report);

// Generate CSV for Excel/Sheets
const csv = JSONReportFormatter.generateCSVReport(report);
JSONReportFormatter.saveCSVReport(report, "./reports");
```

### 4. AI Explanations

```typescript
import { AIExplainer } from "the-machine";

// Initialize with local provider (no API needed)
const explainer = new AIExplainer({ provider: "local" });

// Explain a finding
const explanation = await explainer.explain(finding, sourceCode);
// {
//   summary: "Reentrancy vulnerability detected",
//   technicalDetails: "External calls made before state updates...",
//   impact: "Unauthorized contract state changes or fund theft",
//   likelihood: "HIGH",
//   mitigation: ["Use checks-effects-interactions pattern", ...],
//   references: ["https://...", ...],
//   generatedAt: "2026-03-01T10:30:00Z"
// }

// Explain multiple findings
const findings = [...];
const explained = await explainer.explainFindings(findings, sourceCode);
```

### 5. CLI Integration

```bash
# Single format output
the-machine analyze ./Token.sol --format json --output ./results

# With all features
the-machine analyze ./Token.sol \
  --format json \
  --output ./reports \
  --verbose

# Project-wide analysis
the-machine project ./contracts \
  --format sarif \
  --output ./security-reports

# Quiet mode for CI/CD
the-machine analyze ./Token.sol \
  --format json \
  --output ./reports \
  --quiet \
  --no-ai
```

---

## CI/CD Integration Examples

The repository includes a ready‑made GitHub Actions workflow at `.github/workflows/ci.yml`. On each push or pull request it:

- installs dependencies
- builds both the core and VS Code extension
- runs a sample contract analysis and uploads SARIF results
- packages the VS Code extension for publishing

Use this as a template for your own pipelines or adapt it for GitLab/Jenkins as shown below.



### GitHub Actions

```yaml
name: Smart Contract Security Check

on: [push, pull_request]

jobs:
  analyze:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Setup Node.js
        uses: actions/setup-node@v2
        with:
          node-version: '18'
      
      - name: Install The-Machine
        run: |
          npm install
          npm run build
      
      - name: Analyze Contracts
        run: |
          the-machine project ./contracts \
            --format sarif \
            --output ./sarif-reports \
            --quiet
      
      - name: Upload to GitHub Security
        uses: github/codeql-action/upload-sarif@v2
        with:
          sarif_file: ./sarif-reports/
          category: 'smart-contract-security'
```

### GitLab CI

```yaml
smart_contract_audit:
  stage: security
  script:
    - npm install && npm run build
    - the-machine project ./contracts --format sarif --output ./reports
  artifacts:
    reports:
      sast: ./reports/*.sarif
    paths:
      - ./reports/
```

### Jenkins Pipeline

```groovy
pipeline {
    agent any
    
    stages {
        stage('Build') {
            steps {
                sh 'npm install && npm run build'
            }
        }
        
        stage('Security Analysis') {
            steps {
                sh '''
                    the-machine project ./contracts \
                        --format json \
                        --output ./security-reports \
                        --quiet
                '''
            }
        }
        
        stage('Archive Results') {
            steps {
                archiveArtifacts artifacts: 'security-reports/**/*'
                publishHTML([
                    reportDir: 'security-reports',
                    reportFiles: '*.json',
                    reportName: 'Smart Contract Security Report'
                ])
            }
        }
    }
}
```

---

## File Structure

```
The-Machine/
├── src/
│   ├── cli.ts                      # Enhanced CLI with format options
│   ├── index.ts                    # Updated exports
│   ├── types.ts                    # Enhanced Finding interface
│   ├── swc-registry.ts             # NEW: SWC ID mapping
│   ├── confidence-scoring.ts       # NEW: Confidence engine
│   ├── json-report-formatter.ts    # NEW: Multi-format reports
│   │
│   ├── detectors/
│   │   ├── timestamp.detector.ts   # NEW: Timestamp dependency
│   │   ├── frontrunning.detector.ts # NEW: Transaction order
│   │   ├── integer-overflow.detector.ts  # NEW: Arithmetic overflow
│   │   ├── delegatecall.detector.ts      # NEW: DelegateCall risks
│   │   ├── reentrancy.detector.ts  # ENHANCED: Order detection
│   │   └── detector.manager.ts     # UPDATED: Registers all detectors
│   │
│   ├── ai/
│   │   └── explainer.ts            # ENHANCED: All vulnerability types
│   │
│   ├── output/
│   │   └── formatter.ts            # Text formatter
│   │
│   └── ... (other modules unchanged)
│
├── FEATURES.md                     # NEW: Feature documentation
└── README.md
```

---

## Performance Metrics

### Analysis Speed
- Single contract: ~100-200ms (depends on size)
- Project (10 contracts): ~1-2s
- CI/CD pipeline: Suitable for every commit

### Memory Usage
- Typical contract: ~20-50MB
- Large project: ~100-200MB
- Streaming mode available for huge codebases

### Report Generation
- JSON report: ~2-5ms
- SARIF report: ~3-8ms
- CSV report: ~1-3ms

---

## Troubleshooting

### Issue: "Command not found: the-machine"
**Solution**: Run `npm link` or use full path: `npx node src/cli.ts`

### Issue: No SWC IDs in output
**Solution**: Check that `--no-swc` flag is not set. SWC is included by default.

### Issue: SARIF file not uploading to GitHub
**Solution**: Ensure file is in correct format. Validate with: https://sarifvalidator.azurewebsites.net/

### Issue: AI explanations not appearing
**Solution**: If using local provider (default), explanations should appear. For API-based providers, check API key.

### Issue: Performance degradation
**Solution**: 
- Use `--quiet` flag to skip console output
- Run on smaller file sets first
- Check available disk space for reports

---

## Advanced Configuration

### Custom Detection Methods

```typescript
const config: AnalyzerConfig = {
  enableAI: true,
  aiProvider: "local",
  detectionMethods: [
    "reentrancy",
    "access-control",
    "unchecked-call",
    "integer-overflow",
    "delegatecall",
    "timestamp",
    "frontrunning"
  ],
  scoringWeights: {
    vulnerabilityScore: 0.6,
    codeComplexity: 0.2,
    bestPractices: 0.2
  },
  exploitSimulationEnabled: true,
  learningEnabled: true
};

const orchestrator = new AnalysisOrchestrator(config);
```

### Custom Report Options

```typescript
JSONReportFormatter.saveJSONReport(report, "./reports", {
  includeSWC: true,           // Add SWC mapping
  includeSeverityStats: true, // Add statistics
  includeTimestamp: true,     // Add analysis time
  prettyPrint: true,          // Format for readability
  separateBySeverity: true    // Group by severity
});
```

---

## Support & Resources

- **GitHub Issues**: Report bugs and request features
- **SWC Registry**: https://swcregistry.io/
- **Solidity Docs**: https://docs.soliditylang.org/
- **Best Practices**: https://consensys.github.io/smart-contract-best-practices/
