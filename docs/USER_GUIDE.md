# The-Machine User Guide

## Introduction

The-Machine is a multi-layer static analysis framework for Solidity smart contracts. It combines AST-based detection, AI-assisted explanations, vulnerability scoring, exploit simulation, and a learning-oriented architecture to help developers and auditors spot contract risks before deployment.

This guide covers:
- installation and environment setup
- local usage
- detector details and independent usage
- configuration options
- programmatic integration
- output and reporting
- advanced integration points

---

## 1. Installation

### 1.1 Prerequisites

The-Machine is built as a Node.js project.

Minimum requirements:
- Node.js 18.x or later
- npm 9.x or later
- git (optional, for cloning the repository)

### 1.2 Clone the repository

```bash
cd C:\Users\uchen\OneDrive\Desktop
git clone https://github.com/your-org/the-machine.git
cd The-Machine
```

### 1.3 Install dependencies

```bash
npm install
```

### 1.4 Build the project

```bash
npm run build
```

This compiles TypeScript into `dist/`.

---

## 2. Quick Local Usage

The main entrypoint is `src/cli.ts`.

### 2.1 Analyze a single contract

```bash
npm run analyze -- ./test_contracts/xUSDC_ERC1967Proxy.sol
```

### 2.2 Analyze a project folder

```bash
npm run dev -- project ./contracts
```

### 2.3 Use the CLI with no AI explanations

```bash
npm run dev -- analyze ./test_contracts/xUSDC_ERC1967Proxy.sol --no-ai
```

### 2.4 Save output in a specific format

The CLI supports `text`, `json`, `sarif`, and `csv`.

```bash
npm run dev -- analyze ./test_contracts/xUSDC_ERC1967Proxy.sol --format json --output ./reports
```

### 2.5 View available commands

```bash
npm run dev -- --help
```

---

## 3. What The-Machine Does

### 3.1 Core capabilities

- **Static vulnerability detection:** scans Solidity code for common contract security risks.
- **AI explanation layer:** translates findings into clear summaries, impact analysis, and mitigation suggestions.
- **Risk scoring:** calculates severity and overall contract risk.
- **Exploit simulation:** produces attack scenarios for key vulnerabilities.
- **Project scanning:** recursively analyzes Solidity files in a directory.
- **Report generation:** supports multiple output formats.

### 3.2 Primary components

- `src/cli.ts` — CLI command parsing and user interaction.
- `src/orchestrator.ts` — orchestrates analyzers, scoring, AI explanations, and simulation.
- `src/detectors/` — modular vulnerability detectors.
- `src/ai/explainer.ts` — AI explanation provider.
- `src/exploit/simulator.ts` — exploit simulation engine.
- `src/types.ts` — data models, findings, and report structures.

---

## 4. Detectors and Independent Use

The-Machine uses a modular detector architecture. Each detector is a TypeScript class in `src/detectors/` that extends `BaseDetector`.

### 4.1 Default detector set

The default CLI run initializes this set of detectors in `src/detectors/detector.manager.ts`:

- `ReentrancyDetector`
- `AccessControlDetector`
- `UncheckedCallDetector`
- `IntegerOverflowDetector`
- `DelegateCallDetector`
- `TimestampDependencyDetector`
- `FrontrunningDetector`
- `DenialOfServiceDetector`
- `SignatureReplayDetector`
- `EntropyIllusionDetector`
- `TokenMintBurnDetector`

These detectors cover the most common Solidity risk categories.

### 4.2 How to use each detector independently

The current CLI runs the full default detector set, but each detector can also be used directly in code.

#### Example: run the Access Control detector alone

```ts
import { AccessControlDetector } from './src/detectors/access-control.detector';
import { ASTAnalyzer } from './src/detectors/ast.analyzer';

const source = fs.readFileSync('./test_contracts/xUSDC_ERC1967Proxy.sol', 'utf-8');
const ast = {}; // use the parser or a simplified AST object as required
const detector = new AccessControlDetector('xUSDC_ERC1967Proxy', './test_contracts/xUSDC_ERC1967Proxy.sol', source, ast);
const findings = detector.detect();
console.log(findings);
```

> Note: `src/orchestrator.ts` currently supplies a placeholder AST object when parsing contracts. If you want to use a detector independently, ensure the underlying AST parser matches the detector’s expectations.

### 4.3 Detector behavior summary

#### Reentrancy Detector
- Flags functions that may perform external calls before making state updates.
- Typical impact: fund theft, recursive withdrawal attacks.

#### Access Control Detector
- Identifies `public` and `external` functions that modify state and lack access control.
- Typical mitigation: add `require` checks, `onlyOwner`, or role-based authorization.

#### Unchecked Call Detector
- Finds external calls whose return values are not verified.
- Typical impact: contract state may assume success when the call has failed.

#### Integer Overflow Detector
- Detects arithmetic operations that could overflow/underflow.
- Typical mitigation: `SafeMath` or Solidity 0.8+ built-in overflow checks.

#### Delegatecall Detector
- Flags dangerous uses of `delegatecall` that can alter caller storage.
- Typical mitigation: restrict targets and avoid untrusted delegate calls.

#### Timestamp Dependency Detector
- Detects contract logic that depends on `block.timestamp` for critical decisions.
- Typical mitigation: use `block.number` or larger timing windows.

#### Frontrunning Detector
- Looks for transaction-order vulnerabilities and state changes that depend on ordering.
- Typical mitigation: commit-reveal, slippage limits, or transaction batching.

#### Denial of Service Detector
- Detects patterns that can lock or permanently disable contract functions.
- Typical impact: service disruption and loss of contract usability.

#### Signature Replay Detector
- Flags replayable signature or transaction patterns.
- Typical mitigation: use nonces and strict signature validation.

#### Entropy Illusion Detector
- Detects weak randomness sources such as `block.timestamp` or block hashes.
- Typical mitigation: use Chainlink VRF or verified randomness.

#### Token Mint/Burn Detector
- Identifies unusual minting or burning patterns in token contracts.
- Typical mitigation: add supply caps and access restrictions.

---

## 5. Configuration and Customization

### 5.1 CLI options

The CLI supports these options in `src/cli.ts`:

- `--format`, `-f` — output format: `text`, `json`, `sarif`, or `csv`
- `--output`, `-o` — output directory
- `--quiet`, `-q` — minimize console output
- `--verbose`, `-v` — print debug details
- `--no-ai` — disable AI explanation generation
- `--no-swc` — disable SWC metadata in JSON output

Example:

```bash
npm run dev -- analyze ./test_contracts/xUSDC_ERC1967Proxy.sol --format sarif --output .\reports --no-ai
```

### 5.2 Default analyzer configuration

Default analyzer settings live in `src/cli.ts`:

```ts
const DEFAULT_CONFIG: AnalyzerConfig = {
  enableAI: true,
  aiProvider: 'local',
  detectionMethods: ['reentrancy', 'access-control', 'unchecked-call', 'integer-overflow', 'delegatecall', 'timestamp', 'frontrunning'],
  scoringWeights: {
    vulnerabilityScore: 0.6,
    codeComplexity: 0.2,
    bestPractices: 0.2
  },
  exploitSimulationEnabled: true,
  learningEnabled: true
};
```

To change the default detector set, edit `detectionMethods` or modify the orchestration logic in `src/orchestrator.ts`.

### 5.3 AI provider settings

AI explanations are provided by `src/ai/explainer.ts`.

Providers supported today:
- `local` — built-in rule-based explanations
- `openai` — OpenAI-style API integration placeholder
- `anthropic` — Anthropic-style API integration placeholder

To enable external AI providers, set an API key in your environment and change `aiProvider`.

Example environment variables for PowerShell:

```powershell
$env:AI_API_KEY = 'sk-...'
```

Example config snippet:

```ts
const config: AnalyzerConfig = {
  ...DEFAULT_CONFIG,
  aiProvider: 'openai',
  aiModel: 'gpt-4'
};
```

### 5.4 Exploit simulator

Exploit simulation is enabled by default with `exploitSimulationEnabled: true`.
In `src/exploit/simulator.ts`, the engine builds attack scenarios for findings such as reentrancy, access control bypass, and unchecked call failures.

If you want to disable exploit simulation:

```ts
const config: AnalyzerConfig = {
  ...DEFAULT_CONFIG,
  exploitSimulationEnabled: false
};
```

---

## 6. Programmatic Integration

The-Machine can be embedded in custom Node.js scripts.

### 6.1 Basic programmatic use

```ts
import AnalysisOrchestrator from './src/orchestrator';
import { AnalyzerConfig } from './src/types';

const config: AnalyzerConfig = {
  enableAI: true,
  aiProvider: 'local',
  aiModel: undefined,
  detectionMethods: ['reentrancy', 'access-control', 'unchecked-call', 'integer-overflow'],
  scoringWeights: {
    vulnerabilityScore: 0.6,
    codeComplexity: 0.2,
    bestPractices: 0.2
  },
  exploitSimulationEnabled: true,
  learningEnabled: false
};

const orchestrator = new AnalysisOrchestrator(config);
const report = await orchestrator.analyzeContract('./test_contracts/xUSDC_ERC1967Proxy.sol', 'xUSDC_ERC1967Proxy');
console.log(JSON.stringify(report, null, 2));
```

### 6.2 Saving reports

The orchestrator offers helper methods for report storage.

```ts
orchestrator.saveReports([report], './reports');
```

### 6.3 Custom detector pipeline

Use `DetectorManager` and detector classes directly when you want fine-grained control.

```ts
import { DetectorManager } from './src/detectors/detector.manager';
import { AccessControlDetector } from './src/detectors/access-control.detector';

const manager = new DetectorManager();
manager.registerDetector(new AccessControlDetector('MyContract', './contracts/MyContract.sol', source, ast));
const result = manager.detectVulnerabilities();
console.log(result.vulnerabilities);
```

---

## 7. Output and Reporting

### 7.1 Supported formats

The CLI can generate:
- `text` (console summary)
- `json`
- `sarif`
- `csv`

### 7.2 Output location

Use `--output` to set the destination folder.
If you omit `--output`, the default folder is `./reports`.

### 7.3 Report contents

A report includes:
- contract name and file path
- analysis timestamp
- findings and severity
- summary counts by severity
- risk scoring and recommendations
- optional AI explanations

---

## 8. Advanced Integration

### 8.1 Web UI

A web dashboard exists under `ui/web`.
Start it with:

```bash
npm run ui
```

This launches a local development server for the dashboard.

### 8.2 VS Code extension

The repository includes a `vscode-extension` folder. This extension is intended to provide inline diagnostics and workflow integration inside Visual Studio Code.

### 8.3 CI and automation

The repo contains `ci/github-action` and `ci/circleci-orb` directories.
Use the CLI in CI to scan contracts on every pull request, for example:

```yaml
- name: Install dependencies
  run: npm install
- name: Run smart contract analysis
  run: npm run analyze -- ./contracts/Token.sol --format sarif --output ./reports
```

### 8.4 Adding new detectors

To add a new detector:
1. Create a new detector file in `src/detectors/`.
2. Extend `BaseDetector`.
3. Register it in `src/detectors/detector.manager.ts`.
4. Add tests in `tests/` and update the CLI or orchestrator if needed.

---

## 9. Troubleshooting

### 9.1 Common issues

- **Node version mismatch:** ensure `node -v` is 18.x or higher.
- **Missing contract file:** confirm the path passed to `analyze` or `project` is correct.
- **AI explanation failures:** if using `openai` or `anthropic`, set `AI_API_KEY` in your environment.
- **Report write failure:** ensure the output directory is writable.

### 9.2 Debugging

Use `--verbose` to print stack traces and additional details.

```bash
npm run dev -- analyze ./test_contracts/xUSDC_ERC1967Proxy.sol --verbose
```

---

## 10. Recommended Workflow

1. Install dependencies and build the project.
2. Run `npm run analyze -- <contract.sol>` for a first scan.
3. Review findings and AI explanations.
4. Adjust contract code or detector configuration.
5. Integrate the CLI into CI for automated gating.
6. Use the web dashboard for visual analysis if needed.

---

## 11. What Is Not Yet Fully Automated

The current tool is designed for developer use and audit workflows, but some functionality is intended to be extended:
- explicit CLI flags for enabling/disabling individual detectors
- Slither adapter integration
- fully wired external AI provider calls
- advanced AST-based project-wide analysis beyond basic `.sol` discovery

If you need that capability now, use the programmatic API and the modular detector classes.

---

## 12. File locations to know

- `package.json` — install scripts and project dependencies
- `src/cli.ts` — command-line entrypoint
- `src/orchestrator.ts` — analysis orchestration
- `src/detectors/` — individual vulnerability detectors
- `src/ai/explainer.ts` — AI explanation engine
- `src/exploit/simulator.ts` — exploit simulation logic
- `src/types.ts` — shared data models
- `ui/web` — front-end dashboard
- `vscode-extension` — VS Code integration
- `ci/github-action` — GitHub Actions support
- `ci/circleci-orb` — CircleCI integration
