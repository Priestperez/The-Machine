# Contributing to The-Machine

First off, thank you for considering contributing to The-Machine! It's people like you that make it such a great tool.

## Code of Conduct

This project and everyone participating in it is governed by our Code of Conduct. By participating, you are expected to uphold this code.

## How Can I Contribute?

### Reporting Bugs

Before creating bug reports, please check the issue list as you might find out that you don't need to create one. When you are creating a bug report, please include as many details as possible:

* **Use a clear and descriptive title**
* **Describe the exact steps which reproduce the problem**
* **Provide specific examples to demonstrate the steps**
* **Describe the behavior you observed after following the steps**
* **Explain which behavior you expected to see instead and why**
* **Include screenshots and animated GIFs if possible**
* **Include your environment details** (OS, Node version, etc.)

### Suggesting Enhancements

Enhancement suggestions are tracked as GitHub issues. When creating an enhancement suggestion, please include:

* **Use a clear and descriptive title**
* **Provide a step-by-step description of the suggested enhancement**
* **Provide specific examples to demonstrate the steps**
* **Describe the current behavior and expected behavior**
* **Explain why this enhancement would be useful**

### Creating a New Detector

1. Create a new file in `src/detectors/` following the naming convention: `<vulnerability-type>.detector.ts`

```typescript
import { BaseDetector } from "./base.detector";
import { Finding, SeverityLevel, VulnerabilityType } from "../types";
import { ASTAnalyzer } from "./ast.analyzer";

export class YourDetector extends BaseDetector {
  private astAnalyzer: ASTAnalyzer;

  constructor(contractName: string, filePath: string, contractSource: string, ast: any) {
    super(contractName, filePath, contractSource, ast);
    this.astAnalyzer = new ASTAnalyzer();
  }

  detect(): Finding[] {
    // Your detection logic
    return this.findings;
  }
}
```

2. Export your detector in `src/detectors/index.ts`
3. Register it in `DetectorManager.initializeDefaultDetectors()`
4. Add tests in `tests/detectors/`
5. Document in `docs/DETECTORS.md`

### Extending AI Providers

Create a new provider by extending `AIProvider`:

```typescript
export class YourProvider extends AIProvider {
  async explain(finding: Finding, codeContext: string): Promise<AIExplanation> {
    // Your implementation
    return {
      summary: "",
      technicalDetails: "",
      impact: "",
      likelihood: "",
      mitigation: [],
      references: [],
      generatedAt: new Date().toISOString()
    };
  }
}
```

### Pull Requests

* Fill in the required template
* Follow the TypeScript / JavaScript styleguides
* Include appropriate test cases
* Update documentation as needed
* End all files with a newline

## Development Setup

```bash
# Clone repository
git clone https://github.com/your-org/the-machine.git
cd the-machine

# Install dependencies
npm install

# Create feature branch
git checkout -b feature/AmazingFeature

# Make changes and test
npm test

# Format and lint
npm run format
npm run lint

# Type check
npm run type-check

# Push and create PR
git push origin feature/AmazingFeature
```

## Styleguides

### Commit Messages

* Use the present tense ("Add feature" not "Added feature")
* Use the imperative mood ("Move cursor to..." not "Moves cursor to...")
* Limit the first line to 72 characters or less
* Reference issues and pull requests liberally after the first line
* Examples:
  - `Add reentrancy detector`
  - `Fix type error in scoring engine`
  - `Improve AI explanation performance`

### TypeScript/JavaScript Style

* Use TypeScript for all new code
* Follow strict mode rules
* Use descriptive variable names
* Add JSDoc comments for functions
* 2-space indentation
* Use `const` by default, `let` when needed, avoid `var`

Example:

```typescript
/**
 * Analyze a contract for vulnerabilities
 * @param source - The Solidity source code
 * @param filePath - Path to the file
 * @returns Array of findings
 */
function analyzeContract(source: string, filePath: string): Finding[] {
  // Implementation
  return [];
}
```

### Documentation

* Markdown format for all documentation
* Use clear, concise language
* Include code examples
* Update README.md if adding features
* Add to relevant guide (QUICKSTART.md, API.md, etc.)

## Testing

```bash
# Run all tests
npm test

# Run specific test file
npm test -- tests/detectors/reentrancy.test.ts

# Watch mode
npm run test:watch

# With coverage
npm test -- --coverage
```

Test template:

```typescript
import { describe, it, expect } from 'vitest';
import { ReentrancyDetector } from '../src/detectors/reentrancy.detector';

describe('ReentrancyDetector', () => {
  it('should detect reentrancy vulnerability', () => {
    const source = `...solidity code...`;
    const detector = new ReentrancyDetector('Test', 'test.sol', source, {});
    const findings = detector.detect();
    
    expect(findings).toHaveLength(1);
    expect(findings[0].type).toBe('REENTRANCY');
  });
});
```

## Documentation Standards

### New Features

1. Add JSDoc/TSDoc comments in code
2. Update relevant `.md` files in `docs/`
3. Add to API.md if it's a public API
4. Add examples to QUICKSTART.md if user-facing
5. Update README.md if significant

### Bug Fixes

No additional documentation needed unless:
* It reveals a common misconception → add FAQ
* It changes documented behavior → update relevant docs

## Performance Considerations

* Keep detector execution fast (< 1s per contract)
* Minimize AST walking where possible
* Cache analysis results
* Use lazy loading for heavy operations

## Security

* Never commit API keys or secrets
* Sanitize user inputs
* Report security vulnerabilities privately
* Follow OWASP guidelines

## Recognition

Contributors will be:
* Listed in CONTRIBUTORS.md
* Mentioned in release notes
* Added to GitHub contributors page

## Questions?

Feel free to open an issue to ask questions about the codebase, architecture, or contribution process.

## License

By contributing, you agree that your contributions will be licensed under MIT License.

Thanks for contributing to The-Machine! 🤖
