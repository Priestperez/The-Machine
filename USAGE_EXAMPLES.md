# The-Machine Usage Examples

## Table of Contents
1. [CLI Examples](#cli-examples)
2. [Programmatic Usage](#programmatic-usage)
3. [CI/CD Integration](#cicd-integration)
4. [Report Analysis](#report-analysis)

---

## CLI Examples

### Basic Contract Analysis

```bash
# Analyze single contract with default text output
the-machine analyze ./contracts/Token.sol

# Output:
# 🤖 The-Machine - Smart Contract Analyzer
#
# Contract: Token
# File: ./contracts/Token.sol
# Analysis Time: 2026-03-01T10:30:00Z
#
# Vulnerability Summary:
#   Total Findings: 3
#   High: 1
#   Medium: 2
# ...
```

### JSON Output with SWC Mapping

```bash
# Generate detailed JSON report with SWC IDs and confidence
the-machine analyze ./contracts/Token.sol --format json --output ./reports
```

**Generated JSON Structure**:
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
    }
  },
  "findings": [
    {
      "id": "vuln-001",
      "type": "REENTRANCY",
      "severity": "HIGH",
      "title": "Reentrancy Vulnerability",
      "location": {
        "file": "./contracts/Token.sol",
        "line": 42,
        "column": 8
      },
      "swc": {
        "id": "SWC-107",
        "title": "Reentrancy",
        "cwe": "CWE-663",
        "registryUrl": "https://swcregistry.io/SWC-107"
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
      "aiExplanation": {
        "summary": "Reentrancy vulnerability detected",
        "technicalDetails": "External calls made before state updates...",
        "impact": "Unauthorized contract state changes or fund theft",
        "likelihood": "HIGH",
        "mitigation": [
          "Use checks-effects-interactions pattern",
          "Add OpenZeppelin ReentrancyGuard",
          "Update state before external calls"
        ],
        "references": [
          "https://consensys.github.io/smart-contract-best-practices/attacks/reentrancy/",
          "https://swcregistry.io/SWC-107"
        ]
      }
    }
  ]
}
```

### SARIF for GitHub Integration

```bash
# Generate SARIF for GitHub Code Scanning
the-machine analyze ./contracts/Token.sol --format sarif --output ./reports

# This creates reports/Token-report.sarif which can be uploaded to GitHub
```

### CSV for Spreadsheet Analysis

```bash
# Generate CSV for Excel or Google Sheets
the-machine analyze ./contracts/Token.sol --format csv --output ./reports

# Output CSV with columns:
# ID,Type,Severity,Title,File,Line,Confidence,SWC ID,Description
```

### Project-Wide Analysis

```bash
# Analyze all contracts in a directory
the-machine project ./contracts --format json --output ./security-audit

# Analyzes all .sol files and generates individual reports for each
```

### CI/CD Friendly Mode

```bash
# Quiet mode with JSON output - perfect for pipelines
the-machine analyze ./Token.sol \
  --format json \
  --output ./results \
  --quiet \
  --no-ai

# No console output, just creates ./results/Token-report.json
```

### Verbose Debugging

```bash
# Show detailed error information
the-machine analyze ./Token.sol \
  --verbose \
  --format json \
  --output ./reports
```

---

## Programmatic Usage

### Basic Analysis with All Features

```typescript
import {
  AnalysisOrchestrator,
  JSONReportFormatter,
  SWCRegistry,
  ConfidenceScoringEngine,
  AIExplainer,
  VulnerabilityType,
  SeverityLevel
} from "the-machine";
import * as fs from "fs";

async function completeAnalysis() {
  // 1. Configure and run analysis
  const config = {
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
  const report = await orchestrator.analyzeContract(
    "./contracts/Token.sol",
    "Token"
  );

  // 2. Analyze findings with SWC mapping
  console.log("\n=== Vulnerability Report ===\n");
  
  report.findings.forEach((finding) => {
    const swcMapping = SWCRegistry.getMapping(finding.type);
    
    console.log(`[${swcMapping.swcId}] ${finding.title}`);
    console.log(`Severity: ${finding.severity}`);
    console.log(`Confidence: ${(finding.confidence * 100).toFixed(0)}%`);
    console.log(`Location: ${finding.location.file}:${finding.location.line}`);
    console.log(`CWE: ${swcMapping.cwe}`);
    console.log(`Description: ${finding.description}`);
    console.log(`Registry: ${SWCRegistry.getRegistryUrl(finding.type)}`);
    console.log();
  });

  // 3. Validate confidence levels
  console.log("\n=== Confidence Validation ===\n");
  
  report.findings.forEach((finding) => {
    const adequate = ConfidenceScoringEngine.isConfidenceAdequate(
      finding.confidence,
      finding.severity
    );
    const rating = ConfidenceScoringEngine.getRatingLabel(finding.confidence);
    
    const status = adequate ? "✅ PASS" : "❌ FAIL";
    console.log(
      `${finding.title}: ${(finding.confidence * 100).toFixed(0)}% (${rating}) ${status}`
    );
  });

  // 4. Generate multiple report formats
  console.log("\n=== Generating Reports ===\n");

  const jsonPath = JSONReportFormatter.saveJSONReport(
    report,
    "./output",
    {
      includeSWC: true,
      includeSeverityStats: true,
      prettyPrint: true,
      separateBySeverity: true
    }
  );
  console.log(`✅ JSON report: ${jsonPath}`);

  const sarifContent = JSONReportFormatter.generateSARIFReport(report);
  const sarifPath = "./output/Token-report.sarif";
  fs.writeFileSync(sarifPath, sarifContent);
  console.log(`✅ SARIF report: ${sarifPath}`);

  const csvPath = JSONReportFormatter.saveCSVReport(report, "./output");
  console.log(`✅ CSV report: ${csvPath}`);

  // 5. Verify AI explanations
  console.log("\n=== AI Explanations ===\n");
  
  if (report.findings[0]?.aiExplanation) {
    const exp = report.findings[0].aiExplanation;
    console.log(`Vulnerability: ${report.findings[0].title}`);
    console.log(`Summary: ${exp.summary}`);
    console.log(`Impact: ${exp.impact}`);
    console.log(`Likelihood: ${exp.likelihood}`);
    console.log(`Mitigations:`);
    exp.mitigation.forEach((m) => console.log(`  • ${m}`));
  }
}

completeAnalysis().catch(console.error);
```

### SWC Registry Usage

```typescript
import { SWCRegistry, VulnerabilityType } from "the-machine";

// Get SWC ID for a vulnerability
const swcId = SWCRegistry.getSWCId(VulnerabilityType.REENTRANCY);
console.log(swcId); // "SWC-107"

// Get full mapping
const mapping = SWCRegistry.getMapping(VulnerabilityType.REENTRANCY);
console.log(mapping);
// {
//   swcId: "SWC-107",
//   title: "Reentrancy",
//   description: "Functions can be called repeatedly...",
//   consequence: "An attacker might be able to...",
//   cwe: "CWE-663"
// }

// Get all mappings
const allMappings = SWCRegistry.getAllMappings();
Object.entries(allMappings).forEach(([type, mapping]) => {
  console.log(`${type}: ${mapping.swcId} - ${mapping.title}`);
});

// Resolve SWC ID to title
const title = SWCRegistry.resolveSWCTitle("SWC-107");
console.log(title); // "Reentrancy"

// Get registry URL for documentation
const url = SWCRegistry.getRegistryUrl(VulnerabilityType.REENTRANCY);
console.log(url); // https://swcregistry.io/SWC-107
```

### Confidence Scoring Usage

```typescript
import {
  ConfidenceScoringEngine,
  ConfidenceCriteria,
  VulnerabilityType,
  SeverityLevel
} from "the-machine";

// Calculate confidence for a detection
const criteria: ConfidenceCriteria = {
  vulnerabilityType: VulnerabilityType.REENTRANCY,
  patternMatchStrength: 0.95,     // Clear pattern match
  codeAnalysisDepth: 0.85,        // Deep analysis
  riskProfileMatch: 0.90,         // High risk profile
  constraintAnalysisPass: true    // Constraints verified
};

const confidence = ConfidenceScoringEngine.calculateConfidence(criteria);
console.log(`Overall confidence: ${(confidence * 100).toFixed(0)}%`);
// Output: "Overall confidence: 87%"

// Get factor breakdown
const factors = ConfidenceScoringEngine.calculateFactors(criteria);
console.log(factors);
// {
//   patternMatch: 0.90,
//   codeAnalysis: 0.85,
//   riskProfile: 0.90,
//   constraintAnalysis: 1.0
// }

// Get confidence rating
const rating = ConfidenceScoringEngine.getRatingLabel(confidence);
console.log(`Confidence rating: ${rating}`); // "High"

// Validate against severity
const isAdequate = ConfidenceScoringEngine.isConfidenceAdequate(
  confidence,
  SeverityLevel.HIGH
);
console.log(`Adequate for HIGH severity: ${isAdequate}`); // true

// Check minimum threshold for different severities
console.log("Min confidence by severity:");
console.log(`  CRITICAL: ${ConfidenceScoringEngine.getMinimumConfidenceForSeverity(SeverityLevel.CRITICAL)}`);
console.log(`  HIGH: ${ConfidenceScoringEngine.getMinimumConfidenceForSeverity(SeverityLevel.HIGH)}`);
console.log(`  MEDIUM: ${ConfidenceScoringEngine.getMinimumConfidenceForSeverity(SeverityLevel.MEDIUM)}`);
// Output:
//   CRITICAL: 0.85
//   HIGH: 0.75
//   MEDIUM: 0.6

// Batch score multiple findings
const criteriaList: ConfidenceCriteria[] = [
  { /* criteria 1 */ },
  { /* criteria 2 */ },
  { /* criteria 3 */ }
];
const scores = ConfidenceScoringEngine.scoreBatch(criteriaList);
console.log(scores); // [0.87, 0.72, 0.95]
```

### AI Explanation Layer

```typescript
import { AIExplainer, Finding } from "the-machine";

// Initialize with local provider (no API needed)
const explainer = new AIExplainer({ provider: "local" });

// Explain a single finding
const finding: Finding = {
  id: "vuln-001",
  type: VulnerabilityType.REENTRANCY,
  severity: SeverityLevel.HIGH,
  title: "Reentrancy Vulnerability",
  description: "External call before state update",
  location: { /* location info */ },
  codeSnippet: { /* code snippet */ },
  confidence: 0.87,
  detectionMethod: "order-based-analysis",
  score: 8.5
};

const sourceCode = `
  function transfer(address _to, uint256 _value) public {
    if (balances[msg.sender] >= _value) {
      _to.call.value(_value)("");  // Call before state update!
      balances[msg.sender] -= _value;  // This runs after
    }
  }
`;

const explanation = await explainer.explain(finding, sourceCode);
console.log(explanation);
// {
//   summary: "Reentrancy vulnerability detected",
//   technicalDetails: "External calls made before state updates...",
//   impact: "Unauthorized contract state changes or fund theft",
//   likelihood: "HIGH",
//   mitigation: [
//     "Use checks-effects-interactions pattern",
//     "Add OpenZeppelin ReentrancyGuard",
//     "Update state before external calls"
//   ],
//   references: [
//     "https://consensys.github.io/smart-contract-best-practices/attacks/reentrancy/",
//     "https://swcregistry.io/SWC-107"
//   ],
//   generatedAt: "2026-03-01T10:30:00Z"
// }

// Explain multiple findings
const findings = [...];
const explained = await explainer.explainFindings(findings, sourceCode);
// Returns: Finding[] with aiExplanation populated for each
```

### JSON Report Formatting

```typescript
import { JSONReportFormatter, VulnerabilityReport } from "the-machine";

const report: VulnerabilityReport = { /* report data */ };

// Generate pretty JSON with all features
const json = JSONReportFormatter.generateJSONReport(report, {
  includeSWC: true,
  includeSeverityStats: true,
  includeTimestamp: true,
  prettyPrint: true,
  separateBySeverity: false
});

console.log(json); // Formatted JSON string

// Save JSON report
const jsonPath = JSONReportFormatter.saveJSONReport(
  report,
  "./output",
  { includeSWC: true }
);
console.log(`Report saved to: ${jsonPath}`);

// Generate SARIF for GitHub
const sarif = JSONReportFormatter.generateSARIFReport(report);
fs.writeFileSync("./output/report.sarif", sarif);

// Generate CSV
const csv = JSONReportFormatter.generateCSVReport(report);
fs.writeFileSync("./output/report.csv", csv);

// Or save CSV directly
const csvPath = JSONReportFormatter.saveCSVReport(report, "./output");
```

---

## CI/CD Integration

### GitHub Actions

```yaml
name: Smart Contract Security Analysis

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  security-analysis:
    runs-on: ubuntu-latest
    
    steps:
      - name: Checkout code
        uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci && npm run build
      
      - name: Run The-Machine analysis
        run: |
          the-machine project ./contracts \
            --format sarif \
            --output ./sarif-reports \
            --quiet
      
      - name: Upload to GitHub Code Scanning
        uses: github/codeql-action/upload-sarif@v2
        with:
          sarif_file: ./sarif-reports/
          category: 'solidity-security'
      
      - name: Generate JSON reports
        run: |
          the-machine project ./contracts \
            --format json \
            --output ./json-reports
      
      - name: Archive reports
        uses: actions/upload-artifact@v3
        with:
          name: security-reports
          path: |
            ./sarif-reports/
            ./json-reports/
```

### GitLab CI

```yaml
stages:
  - security
  - report

smart_contract_audit:
  stage: security
  image: node:18
  script:
    - npm ci
    - npm run build
    - the-machine project ./contracts --format sarif --output ./reports
  artifacts:
    reports:
      sast: ./reports/*.sarif
    paths:
      - ./reports/
  only:
    - merge_requests
    - main
```

### Jenkins Pipeline

```groovy
pipeline {
    agent any
    
    environment {
        NODE_ENV = 'production'
    }
    
    stages {
        stage('Setup') {
            steps {
                sh 'npm ci && npm run build'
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
        
        stage('Generate SARIF') {
            steps {
                sh '''
                  the-machine project ./contracts \
                    --format sarif \
                    --output ./security-reports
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
    
    post {
        always {
            junit 'security-reports/*.json'
        }
    }
}
```

---

## Report Analysis

### Analyzing JSON Reports

```typescript
import * as fs from "fs";

const reportJson = fs.readFileSync("./reports/Token-report.json", "utf-8");
const report = JSON.parse(reportJson);

// Filter by severity
const criticalIssues = report.findings.filter(f => f.severity === "CRITICAL");
const highIssues = report.findings.filter(f => f.severity === "HIGH");

console.log(`Critical issues: ${criticalIssues.length}`);
console.log(`High issues: ${highIssues.length}`);

// Group by vulnerability type
const byType = {};
report.findings.forEach(finding => {
  if (!byType[finding.type]) byType[finding.type] = [];
  byType[finding.type].push(finding);
});

console.log("\nVulnerabilities by type:");
Object.entries(byType).forEach(([type, findings]) => {
  console.log(`  ${type}: ${findings.length}`);
});

// Analyze confidence levels
const lowConfidence = report.findings.filter(f => f.confidence.score < 0.6);
console.log(`\nFindings with low confidence (<60%): ${lowConfidence.length}`);

// Get recommendations from report
console.log("\nRecommendations:");
report.scoring.recommendations.forEach(rec => {
  console.log(`  • ${rec}`);
});

// Access AI explanations
report.findings.forEach(finding => {
  if (finding.aiExplanation) {
    console.log(`\n${finding.title}:`);
    console.log(`  Mitigation:`);
    finding.aiExplanation.mitigation.forEach(m => {
      console.log(`    - ${m}`);
    });
  }
});
```

---

## Complete End-to-End Example

```bash
#!/bin/bash

# 1. Run analysis with all features
the-machine project ./contracts \
  --format json \
  --output ./audit-results \
  --verbose

# 2. Generate SARIF for CI/CD
the-machine project ./contracts \
  --format sarif \
  --output ./audit-results \
  --quiet

# 3. Generate CSV for spreadsheet review
the-machine project ./contracts \
  --format csv \
  --output ./audit-results \
  --quiet

# 4. Create summary
echo "=== Smart Contract Audit Summary ===" > ./audit-results/SUMMARY.md
echo "Audit Date: $(date)" >> ./audit-results/SUMMARY.md
echo "" >> ./audit-results/SUMMARY.md
echo "Reports Generated:" >> ./audit-results/SUMMARY.md
echo "- JSON: audit-results/*-report.json" >> ./audit-results/SUMMARY.md
echo "- SARIF: audit-results/*-report.sarif" >> ./audit-results/SUMMARY.md
echo "- CSV: audit-results/*-report.csv" >> ./audit-results/SUMMARY.md

# 5. Archive results
tar -czf audit-results-$(date +%Y%m%d).tar.gz ./audit-results
```

---

This comprehensive guide covers all the new features added to The-Machine v1.0.0!
