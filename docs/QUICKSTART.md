# The-Machine - Smart Contract Analysis Framework

## Quick Start

### Installation

```bash
# Clone the repository
git clone https://github.com/your-org/the-machine.git
cd the-machine

# Install dependencies
npm install

# Build the project
npm run build
```

### Basic Usage

#### Command Line

```bash
# Analyze a single contract
npx ts-node src/cli.ts analyze contracts/Token.sol

# Analyze entire project
npx ts-node src/cli.ts project contracts/

# View version
npx ts-node src/cli.ts version
```

#### Programmatic Usage

```typescript
import AnalysisOrchestrator from './src/orchestrator';
import { AnalyzerConfig } from './src/types';

const config: AnalyzerConfig = {
  enableAI: true,
  aiProvider: 'local',
  detectionMethods: ['reentrancy', 'access-control', 'unchecked-call'],
  scoringWeights: {
    vulnerabilityScore: 0.6,
    codeComplexity: 0.2,
    bestPractices: 0.2
  },
  exploitSimulationEnabled: true,
  learningEnabled: true
};

const orchestrator = new AnalysisOrchestrator(config);
const report = await orchestrator.analyzeContract('./contracts/Token.sol', 'Token');

// Save reports
orchestrator.saveReports([report], './reports');
```

## Features

### 1. AST-Based Detection
- **Reentrancy Detection**: Identifies external calls followed by state modifications
- **Access Control Checks**: Finds public/external functions lacking authorization
- **Unchecked Return Values**: Detects external calls without return value checks
- **Pattern Matching**: Rule-based pattern detection across contracts

### 2. AI Explanations
- Automatic vulnerability explanations using LLM (OpenAI, Anthropic, or local)
- Risk assessment and impact analysis
- Mitigation strategy recommendations
- Best practice suggestions

### 3. Vulnerability Scoring
- CVSS-inspired severity scoring system
- Contract complexity metrics
- Code quality assessment
- Risk aggregation and trending

### 4. Exploit Simulation
- Attack path simulation for reentrancy
- Access control bypass scenarios
- Impact assessment and likelihood calculation
- Recovery analysis

### 5. Learning from Audits
- Audit report database
- Vulnerability statistics and patterns
- Detection accuracy metrics
- Improvement recommendations

### 6. Web Dashboard
- Real-time analysis visualization
- Interactive findings explorer
- Risk score dashboard
- Report generation and export

### 7. CI/CD Integration
- GitHub Actions support
- CircleCI Orb support
- Automated analysis on every push/PR
- Fail on critical issues option

## Detectors

### Current Detectors

| Detector | Type | Severity | Status |
|----------|------|----------|--------|
| Reentrancy | STATE_CHANGE | CRITICAL | ✅ Implemented |
| Access Control | AUTHORIZATION | HIGH | ✅ Implemented |
| Unchecked Call | EXTERNAL_CALL | MEDIUM | ✅ Implemented |

### Planned Detectors

- Integer Overflow/Underflow
- DelegateCall Risks
- Timestamp Dependency
- Front-Running Patterns
- Logic Errors
- Gas Optimization

## Architecture

### Core Components

```
src/
├── detectors/          # Vulnerability detection engines
├── ai/                # AI explanation layer
├── output/            # Report formatters
├── scoring/           # Risk scoring engine
├── exploit/           # Exploit simulation
├── learning/          # Audit database and learning
├── orchestrator.ts    # Main orchestration
├── cli.ts             # Command-line interface
└── types.ts           # TypeScript types
```

### Data Flow

```
Contract Source
    ↓
AST Parsing
    ↓
Detection (Multiple Detectors)
    ↓
AI Explanation
    ↓
Scoring & Risk Assessment
    ↓
Exploit Simulation
    ↓
Report Generation
```

## Configuration

### Environment Variables

```bash
# AI Provider Configuration
AI_API_KEY=your-api-key
AI_PROVIDER=openai|anthropic|local
AI_MODEL=gpt-4|claude-3|default

# Report Settings
REPORT_FORMAT=json|markdown|html
OUTPUT_DIR=./reports

# Learning System
AUDIT_DB_PATH=./audit-database.json
ENABLE_LEARNING=true
```

### Configuration File

Create `the-machine.config.json`:

```json
{
  "enableAI": true,
  "aiProvider": "local",
  "aiModel": "gpt-4",
  "detectionMethods": [
    "reentrancy",
    "access-control",
    "unchecked-call"
  ],
  "scoringWeights": {
    "vulnerabilityScore": 0.6,
    "codeComplexity": 0.2,
    "bestPractices": 0.2
  },
  "exploitSimulationEnabled": true,
  "learningEnabled": true
}
```

## GitHub Actions Integration

### Basic Workflow

Create `.github/workflows/security.yml`:

```yaml
name: Smart Contract Security Check

on: [push, pull_request]

jobs:
  analyze:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: the-machine/analysis-action@v1
        with:
          contracts-path: ./contracts
          ai-provider: local
          fail-on-critical: true
```

### Workflow Features

- ✅ Automatic analysis on every push
- ✅ PR comments with findings
- ✅ Artifact upload for reports
- ✅ Fail-on-critical option
- ✅ Workflow summary integration

## CircleCI Integration

### Orb Usage

```yaml
version: 2.1

orbs:
  the-machine: the-machine/orb@1.0.0

workflows:
  security:
    jobs:
      - the-machine/analyze:
          contracts-path: ./contracts
          ai-provider: local
          fail-on-critical: true
```

## Output Formats

### JSON Report

```json
{
  "contractName": "Token",
  "filePath": "contracts/Token.sol",
  "analysisTimestamp": "2024-03-01T10:30:00Z",
  "findings": [
    {
      "id": "token-reentrancy-123",
      "type": "REENTRANCY",
      "severity": "CRITICAL",
      "title": "Potential Reentrancy Vulnerability",
      "description": "...",
      "location": {
        "file": "contracts/Token.sol",
        "line": 45,
        "column": 0
      },
      "score": 10.0,
      "confidence": 0.85,
      "aiExplanation": {
        "summary": "...",
        "impact": "...",
        "mitigation": [...]
      }
    }
  ],
  "scoring": {
    "overallScore": 4.2,
    "riskLevel": "HIGH",
    "scoreBreakdown": {...},
    "recommendations": [...]
  }
}
```

### Markdown Report

Generates human-readable markdown with:
- Executive summary
- Vulnerability breakdown
- Detailed findings with code snippets
- Risk scores and trends
- Recommendations

### HTML Report

Interactive HTML dashboard with:
- Visual severity indicators
- Searchable findings
- Code syntax highlighting
- Charts and metrics

## API Reference

### AnalysisOrchestrator

```typescript
class AnalysisOrchestrator {
  // Analyze single contract
  analyzeContract(filePath: string, contractName: string): Promise<VulnerabilityReport>
  
  // Analyze entire project
  analyzeProject(projectPath: string): Promise<VulnerabilityReport[]>
  
  // Generate reports
  generateReport(reports: VulnerabilityReport[], format: string): string
  
  // Save reports to files
  saveReports(reports: VulnerabilityReport[], outputDir: string): void
  
  // Access subsystems
  getLearningSystem(): LearningSystem
  getScorer(): ScoringEngine
}
```

### DetectorManager

```typescript
class DetectorManager {
  registerDetector(detector: BaseDetector): void
  initializeDefaultDetectors(contractName: string, filePath: string, source: string, ast: any): void
  detectVulnerabilities(): DetectionResult
}
```

### ScoringEngine

```typescript
class ScoringEngine {
  calculateScore(findings: Finding[]): ScoringResult
  calculateVulnerabilityScore(findings: Finding[]): number
  calculateCodeComplexity(findings: Finding[]): number
  calculateBestPracticesScore(findings: Finding[]): number
  recordScore(score: number, findings: Finding[]): void
  getScoreHistory(): AnalysisTrend[]
}
```

## Development

### Running Tests

```bash
npm test
npm run test:watch
```

### Building

```bash
npm run build
```

### Linting

```bash
npm run lint
npm run format
```

### Type Checking

```bash
npm run type-check
```

## Best Practices

### For Users

1. **Regular Analysis**: Run analysis on every code change
2. **Fix Critical Issues**: Address CRITICAL severity findings immediately
3. **Review AI Explanations**: Use AI explanations to understand vulnerabilities
4. **Professional Audit**: Combine with professional security audit for production
5. **Learning Integration**: Add audit findings to improve detection

### For Developers

1. **Extend Detectors**: Create custom detectors for specific patterns
2. **Fine-tune Scoring**: Adjust scoring weights for your use case
3. **Integrate with CI/CD**: Automate analysis in your pipeline
4. **Track Metrics**: Monitor vulnerability trends over time

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## Roadmap

- [ ] Support for multiple Solidity versions
- [ ] Machine learning-based anomaly detection
- [ ] Integration with Slither for enhanced detection
- [ ] Custom detector builder UI
- [ ] Real-time monitoring dashboard
- [ ] Integration with block explorers
- [ ] Vulnerability database integration

## License

MIT License - See LICENSE file for details

## Support

- 📖 [Documentation](./docs)
- 🐛 [Issue Tracker](https://github.com/your-org/the-machine/issues)
- 💬 [Discussions](https://github.com/your-org/the-machine/discussions)
- 📧 [Contact Us](mailto:security@your-org.com)

## Disclaimer

This tool is provided for educational and testing purposes. While it aims to identify vulnerabilities, it does not guarantee complete security. Always conduct professional audits for production contracts.
