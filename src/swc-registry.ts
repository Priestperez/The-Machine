/**
 * SWC Registry
 * Smart Contract Weakness Classification System
 * Maps vulnerability types to official SWC IDs
 * https://swcregistry.io/
 */

import { VulnerabilityType } from "./types";

export interface SWCMapping {
  swcId: string;
  title: string;
  description: string;
  consequence: string;
  cwe: string;
}

export class SWCRegistry {
  private static readonly REGISTRY: Record<VulnerabilityType, SWCMapping> = {
    [VulnerabilityType.REENTRANCY]: {
      swcId: "SWC-107",
      title: "Reentrancy",
      description: "Functions can be called repeatedly before the first invocation of the function was finished. This can lead to unexpected behavior.",
      consequence: "An attacker might be able to call a function multiple times and extract value or cause undesired behavior.",
      cwe: "CWE-663"
    },
    [VulnerabilityType.ACCESS_CONTROL]: {
      swcId: "SWC-105",
      title: "Unprotected Ether Withdrawal",
      description: "The contract does not protect against unauthorized ether withdrawal.",
      consequence: "An attacker can withdraw all ether from the contract.",
      cwe: "CWE-284"
    },
    [VulnerabilityType.INTEGER_OVERFLOW]: {
      swcId: "SWC-101",
      title: "Integer Overflow and Underflow",
      description: "An integer overflow/underflow happens when an arithmetic operation reaches the maximum or minimum size of an integer type.",
      consequence: "Unexpected behavior or financial loss.",
      cwe: "CWE-190"
    },
    [VulnerabilityType.INTEGER_UNDERFLOW]: {
      swcId: "SWC-101",
      title: "Integer Overflow and Underflow",
      description: "An integer overflow/underflow happens when an arithmetic operation reaches the maximum or minimum size of an integer type.",
      consequence: "Unexpected behavior or financial loss.",
      cwe: "CWE-191"
    },
    [VulnerabilityType.UNCHECKED_CALL]: {
      swcId: "SWC-104",
      title: "Unchecked Call Return Value",
      description: "The return value of an external call is not checked.",
      consequence: "An attacker can cause the contract to behave unexpectedly.",
      cwe: "CWE-252"
    },
    [VulnerabilityType.DELEGATECALL_RISK]: {
      swcId: "SWC-112",
      title: "Delegatecall to Untrusted Callee",
      description: "Delegatecall to an address provided as a function argument is vulnerable to state manipulation.",
      consequence: "An attacker can modify the contract state through the delegatecall.",
      cwe: "CWE-829"
    },
    [VulnerabilityType.TIMESTAMP_DEPENDENCY]: {
      swcId: "SWC-116",
      title: "Block Values as a Proxy for Time",
      description: "Contracts often need access to time values to perform certain types of functionality. Values such as block.timestamp are useful for some purposes, but can be manipulated by miners.",
      consequence: "Miners can influence the outcome of transactions that depend on timestamps.",
      cwe: "CWE-829"
    },
    [VulnerabilityType.FRONTRUNNING]: {
      swcId: "SWC-114",
      title: "Transaction Order Dependence",
      description: "Contracts that depend on the order of transactions can be exploited.",
      consequence: "An attacker can manipulate transaction order to their advantage.",
      cwe: "CWE-362"
    },
    [VulnerabilityType.DENIAL_OF_SERVICE]: {
      swcId: "SWC-123",
      title: "Denial of Service",
      description: "Operation paths that can be blocked by out-of-gas, revert loops, or unbounded loops causing service stoppage.",
      consequence: "Contract functionality may become unavailable to users.",
      cwe: "CWE-404"
    },
    [VulnerabilityType.SIGNATURE_REPLAY]: {
      swcId: "SWC-135",
      title: "Replay Protection Missing",
      description: "Signature verification flows lack nonce/deadline/domain separation, enabling replay attacks across transactions, chains, or contracts.",
      consequence: "An attacker can replay signed operations and authorize repeated execution.",
      cwe: "CWE-347"
    },
    [VulnerabilityType.ENTROPY_ILLUSION]: {
      swcId: "SWC-136",
      title: "Entropy Illusion in Randomness",
      description: "Randomness based on block attributes or predictable on-chain values is vulnerable to miner manipulation and scripting attack.",
      consequence: "An attacker can bias or predict random outcomes, causing unfair advantage or fund theft.",
      cwe: "CWE-331"
    },
    [VulnerabilityType.TOKEN_MINT_BURN]: {
      swcId: "SWC-137",
      title: "Token Mint/Burn Manipulation",
      description: "Mint or burn functions are improperly guarded, allowing unauthorized inflation or deflation of supply.",
      consequence: "Attacker can create or destroy tokens, causing economic abuse or fund theft.",
      cwe: "CWE-385"
    },
    [VulnerabilityType.LOGIC_ERROR]: {
      swcId: "SWC-103",
      title: "Floating Pragma",
      description: "The contract has a logic error that allows unexpected behavior.",
      consequence: "Unexpected behavior or financial loss.",
      cwe: "CWE-699"
    },
    [VulnerabilityType.GAS_OPTIMIZATION]: {
      swcId: "SWC-102",
      title: "Outdated Compiler Version",
      description: "The contract uses an outdated version of the Solidity compiler.",
      consequence: "Potential security issues from older compiler versions.",
      cwe: "CWE-1021"
    },
    [VulnerabilityType.BEST_PRACTICE]: {
      swcId: "SWC-100",
      title: "Function Default Visibility",
      description: "Function does not specify visibility and defaults to public.",
      consequence: "Functions can be called by anyone.",
      cwe: "CWE-1021"
    },
    [VulnerabilityType.TOKEN_INFLATION]: {
      swcId: "SWC-138",
      title: "Token Inflation",
      description: "Unrestricted token minting without proper access controls.",
      consequence: "Attacker can inflate token supply, causing economic damage.",
      cwe: "CWE-284"
    },
    [VulnerabilityType.INITIALIZATION]: {
      swcId: "SWC-139",
      title: "Unprotected Initialization",
      description: "Contract initialization functions lack proper guards.",
      consequence: "Contract can be initialized multiple times or by unauthorized parties.",
      cwe: "CWE-665"
    },
    [VulnerabilityType.STORAGE_COLLISION]: {
      swcId: "SWC-140",
      title: "Storage Collision",
      description: "Upgradeable contracts missing storage gaps.",
      consequence: "Storage layout changes can corrupt contract state.",
      cwe: "CWE-664"
    }
  };

  /**
   * Get SWC mapping for a vulnerability type
   */
  static getMapping(type: VulnerabilityType): SWCMapping {
    return this.REGISTRY[type] || this.getDefaultMapping();
  }

  /**
   * Get SWC ID for a vulnerability type
   */
  static getSWCId(type: VulnerabilityType): string {
    return this.getMapping(type).swcId;
  }

  /**
   * Get all SWC mappings
   */
  static getAllMappings(): Record<VulnerabilityType, SWCMapping> {
    return { ...this.REGISTRY };
  }

  /**
   * Resolve SWC ID to title
   */
  static resolveSWCTitle(swcId: string): string {
    for (const mapping of Object.values(this.REGISTRY)) {
      if (mapping.swcId === swcId) {
        return mapping.title;
      }
    }
    return "Unknown Weakness";
  }

  /**
   * Get default mapping for unknown types
   */
  private static getDefaultMapping(): SWCMapping {
    return {
      swcId: "SWC-999",
      title: "Generic Code Weakness",
      description: "A code weakness that does not fit into the standard SWC categories.",
      consequence: "Unexpected behavior.",
      cwe: "CWE-699"
    };
  }

  /**
   * Generate SWC registry URL for a type
   */
  static getRegistryUrl(type: VulnerabilityType): string {
    const swcId = this.getSWCId(type);
    return `https://swcregistry.io/${swcId}`;
  }
}
