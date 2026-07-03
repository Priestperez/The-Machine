# The-Machine: Multi-Layer Smart Contract Analyzer

A comprehensive smart contract static analysis framework combining Slither AST-based detection, AI-powered explanations, vulnerability scoring, exploit simulation, and learning from audit reports.

## Project Vision

Build an intelligent contract auditing tool that:
- Detects vulnerabilities using AST analysis
- Explains findings in human-readable terms with AI
- Runs in CI/CD pipelines
- Learns from real audit data
- Simulates potential exploits
- Provides security scoring

## Documentation

For full installation, configuration, detector usage, and integration guidance, see [docs/USER_GUIDE.md](docs/USER_GUIDE.md).

## Quick Start

```bash
npm install
npm run build
npm run dev -- analyze ./test_contracts/xUSDC_ERC1967Proxy.sol --format json --output ./reports
```

## Architecture Overview

```
The-Machine/
├── src/
│   ├── core/              # CLI & orchestration
│   ├── detectors/         # AST-based vulnerability detectors
│   ├── ai/                # LLM integration for explanations
│   ├── output/            # JSON/report formatters
│   ├── scoring/           # Vulnerability scoring engine
│   ├── exploit/           # Exploit simulation
│   ├── learning/          # Learning from audits
│   └── slither-adapter/   # Slither integration
├── ui/
│   └── web/               # Vue.js dashboard
├── ci/
│   ├── github-action/
│   └── circleci-orb/
├── tests/                 # Test suites
└── docs/                  # Documentation & resources
```

## Development Phases

### Phase 7: Professional Features (v1.1+)
- [x] Symbolic execution in exploit simulator
- [x] Custom vulnerability classifier training
- [x] VS Code extension with dashboard view
- [x] GitHub Actions CI workflow
- [x] Risk scoring dashboard charts

## Key Components

### Phase 1: Foundation (AST-based Detector)
- [ ] Slither integration adapter
- [ ] Simple AST detector framework
- [ ] Basic vulnerability detection (Reentrancy, Access Control, etc.)
- [ ] JSON output formatting

### Phase 2: AI & Explanation Layer
- [ ] LLM integration (OpenAI/Anthropic)
- [ ] Explanation generation for findings
- [ ] Risk assessment AI
- [ ] Report template system

### Phase 3: Scoring & Analysis
- [ ] Vulnerability severity scoring
- [ ] Risk aggregation engine
- [ ] Contract health metrics
- [ ] Trend analysis

### Phase 4: Advanced Detection
- [ ] Pattern-based detectors
- [ ] Taint analysis
- [ ] Data flow analysis
- [ ] Temporal analysis

### Phase 5: Exploitation & Learning
- [ ] Exploit simulation engine
- [ ] Audit report parser
- [ ] Machine learning feedback loop
- [ ] Vulnerability database

### Phase 6: UI & Integration
- [ ] Web dashboard
- [ ] Real-time analysis
- [ ] Report generation
- [ ] GitHub Actions integration
- [ ] CircleCI orb

## Key Components

### Detectors
- Reentrancy detection
- Access control vulnerabilities
- Integer overflow/underflow
- Function call checks
- Authorization patterns
- State management issues

### AI Explanation Layer
- Code snippet analysis
- Risk translation (severity/impact)
- Mitigation suggestions
- Best practice recommendations

### Scoring Engine
- CVSS-inspired scoring
- Contract complexity metrics
- Code quality assessment
- Risk aggregation

### Exploit Simulator
- Transaction flow simulation
- Attack path exploration
- Impact assessment
- Recovery analysis

## Getting Started

### CLI Commands
```bash
# analyze a single file
npm run analyze -- <contract.sol>

# train classifier using audit reports
npm run train -- ./reports/audit1.json ./reports/audit2.json

# run as a local server for UI (if implemented)
npm run ui
```

VS Code users can install the `The-Machine` extension from the marketplace or run `vsce install` after packaging.

### Running CI
The repository includes `.github/workflows/ci.yml` which builds, tests, runs a sample analysis and uploads SARIF results automatically.


```bash
# Install dependencies
npm install

# Build the project
npm run build

# Run analysis
npm run analyze -- <contract.sol>

# Start web UI
npm run ui

# Run tests
npm test
```

## Configuration

See [Configuration Guide](docs/configuration.md)

## API Documentation

See [API Reference](docs/api.md)

## Contributing

See [Contributing Guide](docs/CONTRIBUTING.md)

## License

MIT
