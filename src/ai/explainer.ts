/**
 * AI Explanation Layer
 * Generates human-readable explanations for vulnerabilities using LLM
 */

import { Finding, AIExplanation } from "../types";

export interface AIProviderConfig {
  provider: "openai" | "anthropic" | "local";
  apiKey?: string;
  model?: string;
  temperature?: number;
}

export abstract class AIProvider {
  protected config: AIProviderConfig;

  constructor(config: AIProviderConfig) {
    this.config = config;
  }

  abstract explain(finding: Finding, codeContext: string): Promise<AIExplanation>;

  /**
   * Generate prompt for LLM
   */
  protected generatePrompt(finding: Finding, codeContext: string): string {
    return `
You are a smart contract security expert. Analyze the following vulnerability finding and provide:
1. A concise technical summary
2. Why this is problematic (impact)
3. Likelihood of exploitation
4. Specific mitigation steps

Vulnerability Type: ${finding.type}
Severity: ${finding.severity}
Title: ${finding.title}
Description: ${finding.description}

Code Context:
\`\`\`solidity
${codeContext}
\`\`\`

Please provide your analysis in JSON format with keys: summary, technicalDetails, impact, likelihood, mitigation (array), references (array).
`;
  }
}

export class OpenAIProvider extends AIProvider {

  constructor(config: AIProviderConfig) {
    super(config);
    if (!config.apiKey) {
      throw new Error("OpenAI API key is required");
    }
    // In production, this would import OpenAI client
    // For now, we'll create a mock
  }

  async explain(finding: Finding, codeContext: string): Promise<AIExplanation> {
    try {
      const prompt = this.generatePrompt(finding, codeContext);
      
      // Mock response for demonstration
      // In production, would call OpenAI API
      const response = await this.mockApiCall(prompt);
      
      return {
        summary: response.summary,
        technicalDetails: response.technicalDetails,
        impact: response.impact,
        likelihood: response.likelihood,
        mitigation: response.mitigation,
        references: response.references,
        generatedAt: new Date().toISOString()
      };
    } catch (error) {
      console.error("Error generating AI explanation:", error);
      throw error;
    }
  }

  private async mockApiCall(_prompt: string): Promise<any> {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 100));
    
    return {
      summary: "This vulnerability requires immediate attention",
      technicalDetails: "The code pattern indicates a potential security issue that could be exploited",
      impact: "Could lead to loss of funds or unauthorized state modifications",
      likelihood: "HIGH",
      mitigation: [
        "Add proper access control checks",
        "Use checks-effects-interactions pattern",
        "Add event logging"
      ],
      references: [
        "https://consensys.github.io/smart-contract-best-practices/",
        "https://swcregistry.io/"
      ]
    };
  }
}

export class AnthropicProvider extends AIProvider {
  async explain(finding: Finding, codeContext: string): Promise<AIExplanation> {
    try {
      const prompt = this.generatePrompt(finding, codeContext);
      
      // Mock response for demonstration
      const response = await this.mockApiCall(prompt);
      
      return {
        summary: response.summary,
        technicalDetails: response.technicalDetails,
        impact: response.impact,
        likelihood: response.likelihood,
        mitigation: response.mitigation,
        references: response.references,
        generatedAt: new Date().toISOString()
      };
    } catch (error) {
      console.error("Error generating AI explanation:", error);
      throw error;
    }
  }

  private async mockApiCall(_prompt: string): Promise<any> {
    await new Promise(resolve => setTimeout(resolve, 100));
    
    return {
      summary: "Potential security vulnerability detected",
      technicalDetails: "Analysis of the code reveals a pattern that could compromise security",
      impact: "Possible exploitation leading to system compromise",
      likelihood: "MEDIUM",
      mitigation: [
        "Implement defensive programming patterns",
        "Add comprehensive input validation",
        "Review function permissions"
      ],
      references: [
        "https://docs.soliditylang.org/",
        "https://ethereum.org/en/developers/"
      ]
    };
  }
}

export class LocalProvider extends AIProvider {
  async explain(finding: Finding, codeContext: string): Promise<AIExplanation> {
    // Use rule-based explanations without external API
    return this.generateLocalExplanation(finding, codeContext);
  }

  private generateLocalExplanation(finding: Finding, _codeContext: string): AIExplanation {
    const explanations: Record<string, Partial<AIExplanation>> = {
      REENTRANCY: {
        summary: "Reentrancy vulnerability detected",
        technicalDetails: "External calls made before state updates. An attacker can recursively call back into the contract.",
        impact: "Unauthorized contract state changes or fund theft",
        likelihood: "HIGH",
        mitigation: [
          "Use checks-effects-interactions pattern",
          "Add OpenZeppelin ReentrancyGuard",
          "Update state before external calls"
        ],
        references: [
          "https://consensys.github.io/smart-contract-best-practices/attacks/reentrancy/",
          "https://swcregistry.io/SWC-107"
        ]
      },
      ACCESS_CONTROL: {
        summary: "Missing access control detected",
        technicalDetails: "Public/external function lacks authorization checks",
        impact: "Unauthorized users can call privileged functions",
        likelihood: "HIGH",
        mitigation: [
          "Add require() statements for authorization",
          "Use modifier pattern (onlyOwner, onlyAdmin)",
          "Implement role-based access control"
        ],
        references: [
          "https://consensys.github.io/smart-contract-best-practices/general-philosophy/",
          "https://swcregistry.io/SWC-105"
        ]
      },
      UNCHECKED_CALL: {
        summary: "Unchecked external call detected",
        technicalDetails: "Return value from external call is not verified",
        impact: "Failed external calls go undetected, potentially corrupting state",
        likelihood: "MEDIUM",
        mitigation: [
          "Check return value: require(success)",
          "Use try-catch for external calls",
          "Implement circuit breaker pattern"
        ],
        references: [
          "https://consensys.github.io/smart-contract-best-practices/",
          "https://swcregistry.io/SWC-104"
        ]
      },
      INTEGER_OVERFLOW: {
        summary: "Integer overflow vulnerability detected",
        technicalDetails: "Arithmetic operation can overflow to maximum value. Without overflow protection, large numbers wrap around.",
        impact: "Token balances or counters can wrap to unexpected values",
        likelihood: "MEDIUM",
        mitigation: [
          "Use SafeMath library from OpenZeppelin",
          "Use Solidity 0.8+ which has built-in overflow checks",
          "Implement explicit bounds checking with require()"
        ],
        references: [
          "https://docs.openzeppelin.com/contracts/4.x/api/utils#SafeMath",
          "https://swcregistry.io/SWC-101"
        ]
      },
      INTEGER_UNDERFLOW: {
        summary: "Integer underflow vulnerability detected",
        technicalDetails: "Subtraction operation can underflow below zero. Without protection, negative numbers wrap to maximum value.",
        impact: "Token balances can wrap to maximum uint256 value",
        likelihood: "MEDIUM",
        mitigation: [
          "Use SafeMath library or Solidity 0.8+",
          "Implement require(balance >= amount) before subtraction",
          "Use absolute value checks"
        ],
        references: [
          "https://docs.openzeppelin.com/contracts/4.x/api/utils#SafeMath",
          "https://swcregistry.io/SWC-101"
        ]
      },
      DELEGATECALL_RISK: {
        summary: "Dangerous delegatecall detected",
        technicalDetails: "delegatecall to an untrusted contract can modify caller's storage. Malicious contracts can manipulate state.",
        impact: "Complete contract takeover or storage manipulation",
        likelihood: "CRITICAL",
        mitigation: [
          "Only delegatecall to trusted, verified contracts",
          "Prefer regular calls over delegatecall",
          "Implement strict validation of delegatecall targets",
          "Use transparent proxy pattern carefully"
        ],
        references: [
          "https://consensys.github.io/smart-contract-best-practices/attacks/delegatecall/",
          "https://swcregistry.io/SWC-112"
        ]
      },
      TIMESTAMP_DEPENDENCY: {
        summary: "Block timestamp dependency detected",
        technicalDetails: "Function logic depends on block.timestamp for critical decisions. Miners can manipulate this value.",
        impact: "Miners can influence transaction outcomes for profit",
        likelihood: "MEDIUM",
        mitigation: [
          "Use block.number instead of block.timestamp",
          "Accept larger time variations in logic",
          "Implement time-locked mechanisms",
          "Use Chainlink VRF for randomness instead"
        ],
        references: [
          "https://consensys.github.io/smart-contract-best-practices/general-philosophy/#timestamp-dependence",
          "https://swcregistry.io/SWC-116"
        ]
      },
      FRONTRUNNING: {
        summary: "Transaction order dependency detected",
        technicalDetails: "Function outcome depends on transaction order which can be manipulated by miners/bots.",
        impact: "Users can lose value due to unfavorable transaction ordering",
        likelihood: "MEDIUM",
        mitigation: [
          "Implement slippage protection with min/max amounts",
          "Use batch operations with commit-reveal pattern",
          "Implement time-locks for sensitive operations",
          "Use private mempools or batch auctions"
        ],
        references: [
          "https://consensys.github.io/smart-contract-best-practices/attacks/frontrunning/",
          "https://swcregistry.io/SWC-114"
        ]
      },
      LOGIC_ERROR: {
        summary: "Logic error detected",
        technicalDetails: "Code contains logical flaws that can produce unexpected behavior.",
        impact: "Contract may not behave as intended, leading to loss of funds",
        likelihood: "MEDIUM",
        mitigation: [
          "Add comprehensive unit tests",
          "Implement property-based testing",
          "Use formal verification for critical paths",
          "Conduct thorough code review"
        ],
        references: [
          "https://consensys.github.io/smart-contract-best-practices/",
          "https://github.com/runtimeverification/verified-smart-contracts"
        ]
      },
      GAS_OPTIMIZATION: {
        summary: "Gas inefficiency detected",
        technicalDetails: "Code can be optimized to use less gas, improving transaction costs.",
        impact: "Higher transaction costs for users",
        likelihood: "LOW",
        mitigation: [
          "Cache storage variables in memory",
          "Use unchecked{} for overflow-safe arithmetic",
          "Optimize loop constructs",
          "Use appropriate data types (uint8 vs uint256)"
        ],
        references: [
          "https://docs.soliditylang.org/en/latest/gas-optimization.html",
          "https://ethereum.org/en/developers/tutorials/optimize-smart-contracts/"
        ]
      },
      BEST_PRACTICE: {
        summary: "Best practice violation detected",
        technicalDetails: "Code violates established smart contract best practices.",
        impact: "Reduced code quality and maintainability",
        likelihood: "LOW",
        mitigation: [
          "Follow Solidity style guide",
          "Use established design patterns",
          "Implement comprehensive documentation",
          "Use well-audited libraries"
        ],
        references: [
          "https://consensys.github.io/smart-contract-best-practices/",
          "https://solidity.readthedocs.io/en/latest/style-guide.html"
        ]
      }
    };

    const baseExplanation = explanations[finding.type] || {
      summary: "Vulnerability requires review",
      technicalDetails: finding.description,
      impact: "Potential security impact",
      likelihood: "UNKNOWN",
      mitigation: ["Review the code carefully", "Consider professional audit"],
      references: []
    };

    return {
      ...baseExplanation,
      generatedAt: new Date().toISOString()
    } as AIExplanation;
  }
}

export class AIExplainer {
  private provider: AIProvider;

  constructor(config: AIProviderConfig) {
    switch (config.provider) {
      case "openai":
        this.provider = new OpenAIProvider(config);
        break;
      case "anthropic":
        this.provider = new AnthropicProvider(config);
        break;
      case "local":
      default:
        this.provider = new LocalProvider(config);
        break;
    }
  }

  async explain(finding: Finding, codeContext: string): Promise<AIExplanation> {
    return this.provider.explain(finding, codeContext);
  }

  async explainFindings(findings: Finding[], codeContext: string): Promise<Finding[]> {
    const explained = await Promise.all(
      findings.map(finding =>
        this.explain(finding, codeContext)
          .then(explanation => ({ ...finding, aiExplanation: explanation }))
          .catch(error => {
            console.error(`Failed to explain ${finding.type}`, error);
            return finding;
          })
      )
    );

    return explained;
  }
}
