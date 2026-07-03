/**
 * Token Mint/Burn Risk Detector
 * Detects incorrect mint/burn mechanics in ERC-20 style contracts.
 * Historical attack concepts covered:
 *   - uncontrolled mint/burn access (anyone can mint/burn)
 *   - improper owner checks / missing onlyOwner or role checks
 *   - totalSupply mismatch / underflow/overflow on burn/mint
 *   - missing event emissions (Transfer from zero / to zero)
 *   - no cap / no max supply on open mint
 *   - unchecked mint/burn in ERC-777 hooks or bad call flow
 */

import { BaseDetector } from "./base.detector";
import { Finding, SeverityLevel, VulnerabilityType } from "../types";
import { ASTAnalyzer } from "./ast.analyzer";

export class TokenMintBurnDetector extends BaseDetector {
  private astAnalyzer: ASTAnalyzer;

  constructor(contractName: string, filePath: string, contractSource: string, ast: any) {
    super(contractName, filePath, contractSource, ast);
    this.astAnalyzer = new ASTAnalyzer();
  }

  detect(): Finding[] {
    const contract = this.astAnalyzer.parse(this.contractSource, this.filePath, this.contractName);

    contract.functions.forEach(func => {
      const name = func.name.toLowerCase();

      if (name.includes("mint") || name.includes("burn")) {
        const body = JSON.stringify(func.body);

        const hasAccessControl = /onlyowner|owner\s*==|hasrole|isowner|accesscontrol|onlyrole/.test(body.toLowerCase());
        const hasTotalSupply = /totalsupply/.test(body.toLowerCase());
        const hasEvent = /emit\s+transfer/.test(body.toLowerCase()) || /emit\s+mint/.test(body.toLowerCase()) || /emit\s+burn/.test(body.toLowerCase());
        const hasSafeMath = /(?:safeadd|safesub|checked|solidity\s*>=\s*0\.8)/.test(body.toLowerCase());

        if (!hasAccessControl) {
          this.findings.push(this.createFinding(
            VulnerabilityType.TOKEN_MINT_BURN,
            SeverityLevel.CRITICAL,
            "Mint/Burn Authorization Missing",
            `Function ${func.name} likely allows mint/burn without access control. Must require onlyOwner/OnlyRole or governance-controlled behavior to avoid inflation/deflation exploits.`,
            {
              file: this.filePath,
              line: func.lineStart,
              column: 0,
              startLine: func.lineStart,
              endLine: func.lineEnd,
              startChar: 0,
              endChar: 0
            },
            0.97
          ));
        }

        if (!hasTotalSupply) {
          this.findings.push(this.createFinding(
            VulnerabilityType.TOKEN_MINT_BURN,
            SeverityLevel.HIGH,
            "Missing totalSupply Update",
            `Function ${func.name} may not update totalSupply properly. Verify that mint increments and burn decrements totalSupply atomically and safely.`,
            {
              file: this.filePath,
              line: func.lineStart,
              column: 0,
              startLine: func.lineStart,
              endLine: func.lineEnd,
              startChar: 0,
              endChar: 0
            },
            0.90
          ));
        }

        if (!hasEvent) {
          this.findings.push(this.createFinding(
            VulnerabilityType.TOKEN_MINT_BURN,
            SeverityLevel.MEDIUM,
            "Missing Mint/Burn Event",
            `Function ${func.name} does not emit expected Transfer/Mint/Burn events. This breaks ERC-20 tracking and can hide malicious supply changes from off-chain monitors.`,
            {
              file: this.filePath,
              line: func.lineStart,
              column: 0,
              startLine: func.lineStart,
              endLine: func.lineEnd,
              startChar: 0,
              endChar: 0
            },
            0.75
          ));
        }

        if (!hasSafeMath) {
          this.findings.push(this.createFinding(
            VulnerabilityType.TOKEN_MINT_BURN,
            SeverityLevel.HIGH,
            "No Overflow/Underflow Check on Mint/Burn",
            `Function ${func.name} may not guard against overflow/underflow in supply/balance updates. Use Solidity 0.8 builtins, SafeMath, and explicit require checks.`,
            {
              file: this.filePath,
              line: func.lineStart,
              column: 0,
              startLine: func.lineStart,
              endLine: func.lineEnd,
              startChar: 0,
              endChar: 0
            },
            0.91
          ));
        }
      }
    });

    // global scan for open mint with no cap
    if (/function\s+(mint|mintTo|issue)/i.test(this.contractSource)) {
      if (!/MAX_SUPPLY|maxSupply|cap|mintCap/i.test(this.contractSource)) {
        this.findings.push(this.createFinding(
          VulnerabilityType.TOKEN_MINT_BURN,
          SeverityLevel.HIGH,
          "Unlimited Mint / No Cap",
          "Mint function exists without an explicit max supply or cap control. This can lead to unlimited inflation and historic token impl attacks. Add maxSupply and enforce in mint conditions.",
          {
            file: this.filePath,
            line: 1,
            column: 0,
            startLine: 1,
            endLine: 1,
            startChar: 0,
            endChar: 0
          },
          0.92
        ));
      }
    }

    return this.findings;
  }
}
