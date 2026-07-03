/**
 * Signature Replay Detector
 * Detects signature-based authentication flows vulnerable to replay in EVM contracts.
 * Concepts:
 *   - ecrecover usage without nonce/deadline/chainId/domain separation
 *   - missing nonces in meta-transactions or permit-style operations
 *   - no replay guard (used[nonce] pattern)
 *   - no domain-dependent enforcement (chainId + contract address + function selector)
 */

import { BaseDetector } from "./base.detector";
import { Finding, SeverityLevel, VulnerabilityType } from "../types";
import { ASTAnalyzer } from "./ast.analyzer";

export class SignatureReplayDetector extends BaseDetector {
  private astAnalyzer: ASTAnalyzer;

  constructor(contractName: string, filePath: string, contractSource: string, ast: any) {
    super(contractName, filePath, contractSource, ast);
    this.astAnalyzer = new ASTAnalyzer();
  }

  detect(): Finding[] {
    const contract = this.astAnalyzer.parse(this.contractSource, this.filePath, this.contractName);

    contract.functions.forEach(func => {
      const sourceLower = (this.contractSource || "").toLowerCase();
      const isSignatureFlow = sourceLower.includes("ecrecover") || sourceLower.includes("permit(") || sourceLower.includes("meta-transaction") || sourceLower.includes("metatx");

      if (!isSignatureFlow) return;

      // check for common replay protections
      const hasNonce = /\bnonce\b/.test(func.body?.map((node: any) => node?.loc?.source ?? "").join(" ") || "") || /\bnonces\b/.test(this.contractSource);
      const hasDeadline = /\bdeadline\b/.test(this.contractSource);
      const hasDomainFields = /chainid|contractaddress|this\.address/.test(this.contractSource.toLowerCase());
      const hasSignatureGuard = /used\s*\[.*nonce.*\]|usedNonce|nonceUsed|replay/.test(this.contractSource.toLowerCase());

      if (!hasNonce || !hasDeadline || !hasDomainFields || !hasSignatureGuard) {
        const line = func.lineStart || (func.body?.[0]?.loc?.start?.line ?? 0);
        this.findings.push(this.createFinding(
          VulnerabilityType.SIGNATURE_REPLAY,
          SeverityLevel.CRITICAL,
          "Signature Replay Risk in Off-chain Signing Flow",
          `Function ${func.name} is part of a signature-based workflow (ecrecover/permit/meta-transaction pattern) and lacks one or more replay protections: ` +
          `${hasNonce ? "nonce" : "nonce (missing)"}, ${hasDeadline ? "deadline" : "deadline (missing)"}, ${hasDomainFields ? "domain separation" : "domain separation (missing)"}, ${hasSignatureGuard ? "replay guard" : "replay guard (missing)"}. ` +
          "Ensure nonces are strictly tracked, deadlines are enforced, chainId/contract address are in signed payload, and one-time signature consumption is recorded.",
          {
            file: this.filePath,
            line,
            column: 0,
            startLine: line,
            endLine: line,
            startChar: 0,
            endChar: 0
          },
          0.94
        ));
      }

      if (/\becrecover\b/.test(this.contractSource.toLowerCase())) {
        const recLine = this.findLineOfPhrase("ecrecover");
        if (recLine > 0) {
          this.findings.push(this.createFinding(
            VulnerabilityType.SIGNATURE_REPLAY,
            SeverityLevel.HIGH,
            "ecrecover Replay Resistance Check",
            "Direct ecrecover use should be paired with replay nonces and typed data domain separator. Consider using EIP-712 and optional nonce + deadline checks to avoid replay.",
            {
              file: this.filePath,
              line: recLine,
              column: 0,
              startLine: recLine,
              endLine: recLine,
              startChar: 0,
              endChar: 0
            },
            0.88
          ));
        }
      }
    });

    return this.findings;
  }

  private findLineOfPhrase(phrase: string): number {
    const lines = this.contractSource.split("\n");
    const lower = phrase.toLowerCase();
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].toLowerCase().includes(lower)) {
        return i + 1;
      }
    }
    return 0;
  }
}
