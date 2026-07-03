/**
 * Elite Reentrancy Detector
 * Bug bounty grade detection (FIXED)
 */

import { BaseDetector } from "./base.detector";
import { Finding, SeverityLevel, VulnerabilityType } from "../types";
import { ASTAnalyzer } from "./ast.analyzer";

export class ReentrancyDetector extends BaseDetector {
  private astAnalyzer: ASTAnalyzer;

  private TRUSTED_PATTERNS = [
    "authority",
    "owner",
    "address(this)",
    "super.",
    "accessmanager",
    "math.",
    "address.",
    "arrays.",
    "memory.",
    "safemath.",
    "strings.",
    "byteslib.",
    "context.",
    "ownable.",
    "erc20.",
    "ierc20",
    "ierc165",
    "ierc1155",
    "_"
  ];

  constructor(contractName: string, filePath: string, contractSource: string, ast: any) {
    super(contractName, filePath, contractSource, ast);
    this.astAnalyzer = new ASTAnalyzer();
  }

  detect(): Finding[] {
    const contract = this.astAnalyzer.parse(
      this.contractSource,
      this.filePath,
      this.contractName
    );

    const seen = new Set<string>();

    contract.functions.forEach(func => {
      if (func.isConstructor) return;

      const findings = this.detectReentrancyInFunction(func);
      const cross = this.detectCrossFunctionReentrancy(func, contract);

      [...findings, ...cross].forEach(f => {
        const key = `${f.title}-${f.location.line}`;
        if (!seen.has(key)) {
          this.findings.push(f);
          seen.add(key);
        }
      });
    });

    return this.findings;
  }

  // -------------------------------------------------
  // MAIN FUNCTION REENTRANCY
  // -------------------------------------------------
  private detectReentrancyInFunction(func: any): Finding[] {
    const findings: Finding[] = [];

    // Skip view/pure functions - they cannot modify state
    if (func.stateMutability === "view" || func.stateMutability === "pure") {
      return findings;
    }

    if (
      this.astAnalyzer.hasNonReentrantModifier(func) ||
      this.isProtectedByReentrancyGuard(func)
    ) {
      return findings;
    }

    const rawCalls = this.astAnalyzer.findExternalCalls(func.body);

    // 🔴 CRITICAL FIX: filter only REAL external calls
    const externalCalls = rawCalls.filter(c => this.isRealExternalInteraction(c));

    const stateModifications =
      this.astAnalyzer.findStateModifications(func.body);

    if (!externalCalls.length || !stateModifications.length) {
      return findings;
    }

    externalCalls.forEach(call => {
      if (!this.isDangerousCall(call)) return;
      if (this.isTrustedCall(call)) return;
      if (this.isInternalFunctionCall(call)) return;

      const mod = stateModifications.find(m => call.line < m.line);
      if (!mod) return;

      const score = this.calculateReentrancyScore(call, mod, func);
      const eligible = score >= 5;
      const severity = this.mapSeverity(score);

      // Calculate confidence score with adjustments for false positive patterns
      let confidenceScore = Math.min(score / 10, 0.85);

      // Reduce confidence if call looks like a library call
      if (this.looksLikeLibraryCall(call)) {
        confidenceScore *= 0.4;
      }

      // Don't report if confidence is too low
      if (confidenceScore < 0.3) return;

      findings.push(
        this.createFinding(
          VulnerabilityType.REENTRANCY,
          severity,
          "Reentrancy Vulnerability",
          this.buildDescription(call, mod, score, eligible),
          {
            file: this.filePath,
            line: call.line,
            column: call.column,
            startLine: call.line,
            endLine: call.line,
            startChar: 0,
            endChar: 0
          },
          confidenceScore
        )
      );
    });

    return findings;
  }

  // -------------------------------------------------
  // CROSS FUNCTION REENTRANCY (FIXED)
  // -------------------------------------------------
  private detectCrossFunctionReentrancy(func: any, contract: any): Finding[] {
    const findings: Finding[] = [];

    const rawCalls = this.astAnalyzer.findExternalCalls(func.body);
    const externalCalls = rawCalls.filter(c =>
      this.isRealExternalInteraction(c)
    );

    if (!externalCalls.length) return findings;

    contract.functions.forEach((other: any) => {
      if (other.name === func.name) return;

      const stateMods =
        this.astAnalyzer.findStateModifications(other.body);
      if (!stateMods.length) return;

      externalCalls.forEach(call => {
        stateMods.forEach(mod => {
          if (!this.isSensitiveVariable(mod.variable)) return;
          if (this.isInternalFunctionCall(call)) return;
          // Skip library calls in cross-function detection too
          if (this.isLibraryCall(call)) return;

          // Calculate confidence based on actual risk
          let confidenceScore = 0.55;
          if (this.looksLikeLibraryCall(call)) {
            confidenceScore *= 0.3;
          }

          // Don't report if confidence is too low
          if (confidenceScore < 0.3) return;

          findings.push(
            this.createFinding(
              VulnerabilityType.REENTRANCY,
              SeverityLevel.MEDIUM,
              "Cross-function Reentrancy",
              `External interaction in ${func.name} may reenter ${other.name} modifying ${mod.variable}`,
              {
                file: this.filePath,
                line: call.line,
                column: call.column,
                startLine: call.line,
                endLine: call.line,
                startChar: 0,
                endChar: 0
              },
              confidenceScore
            )
          );
        });
      });
    });

    return findings;
  }

  // -------------------------------------------------
  // REAL EXTERNAL INTERACTION (NEW CORE FIX)
  // -------------------------------------------------
  private isRealExternalInteraction(call: any): boolean {
    const name = (call.name || "").toLowerCase();
    const type = (call.type || "").toLowerCase();

    // ignore internal calls (no dot)
    if (!name.includes(".")) return false;

    // Filter library calls - these are NOT external interactions
    if (this.isLibraryCall(call)) return false;

    return (
      type === "call" ||
      type === "delegatecall" ||
      type === "staticcall" ||
      type === "transfer" ||
      type === "send" ||
      name.includes(".call") ||
      name.includes(".delegatecall") ||
      name.includes(".staticcall") ||
      name.includes(".transfer") ||
      name.includes(".send")
    );
  }

  // -------------------------------------------------
  // LIBRARY CALL DETECTION
  // -------------------------------------------------
  private isLibraryCall(call: any): boolean {
    const name = (call.name || "").toLowerCase();
    const libraryPrefixes = [
      "math.",
      "address.",
      "arrays.",
      "memory.",
      "safemath.",
      "strings.",
      "byteslib.",
      "context.",
      "ownable.",
      "erc20.",
      "ierc20",
      "ierc165",
      "ierc1155",
      "console.",
      "console2.",
      "vm.",
      "stdmath.",
      "stdcheats.",
      "stdlib.",
      "token.",
      "uniswap.",
      "multicall.",
      "swapper."
    ];

    return libraryPrefixes.some(prefix => name.startsWith(prefix));
  }

  // -------------------------------------------------
  // INTERNAL FUNCTION CALL DETECTION
  // -------------------------------------------------
  private isInternalFunctionCall(call: any): boolean {
    const name = (call.name || "").toLowerCase();
    // Functions starting with _ are internal by convention
    if (name.startsWith("_")) return true;
    // Check for common internal patterns
    const internalPatterns = [
      "_getstorage",
      "_check",
      "_validate",
      "_update",
      "_consume",
      "_verify"
    ];
    return internalPatterns.some(pattern => name.includes(pattern));
  }

  // -------------------------------------------------
  // GUARD DETECTION
  // -------------------------------------------------
  private isProtectedByReentrancyGuard(func: any): boolean {
    if (!func.modifiers) return false;

    return func.modifiers.some((m: string) =>
      m === "nonReentrant" ||
      m.toLowerCase().includes("reentrancyguard")
    );
  }

  // -------------------------------------------------
  // DANGEROUS CALL
  // -------------------------------------------------
  private isDangerousCall(call: any): boolean {
    return [
      "call",
      "delegatecall",
      "send",
      "transfer"
    ].includes((call.type || "").toLowerCase());
  }

  private isTrustedCall(call: any): boolean {
    const name = (call.name || "").toLowerCase();
    return this.TRUSTED_PATTERNS.some(pattern =>
      name.includes(pattern)
    );
  }

  // -------------------------------------------------
  // SCORING
  // -------------------------------------------------
  private calculateReentrancyScore(call: any, mod: any, func: any): number {
    let score = 0;

    if (call.type === "delegatecall") score += 5;
    if (call.type === "call") score += 4;
    if (call.type === "transfer" || call.type === "send") score += 3;

    if (this.isSensitiveVariable(mod.variable)) score += 3;

    // Only payable functions are at higher risk
    if (func.stateMutability === "payable") score += 2;
    if (func.visibility === "public") score += 1;
    else if (func.visibility === "external") score += 1;

    // Apply penalty if call might be a library call (reduced confidence)
    if (this.looksLikeLibraryCall(call)) score -= 2;

    return Math.max(0, score);
  }

  private looksLikeLibraryCall(call: any): boolean {
    const name = (call.name || "").toLowerCase();
    // Check if call pattern suggests it's a library function
    if (name.includes(".") && !name.includes("address(")) {
      const parts = name.split(".");
      const prefix = parts[0];
      // Common library prefixes
      const libraryIndicators = [
        "math",
        "address",
        "arrays",
        "memory",
        "strings",
        "byteslib",
        "bytes32",
        "bytes16",
        "uint256"
      ];
      return libraryIndicators.some(lib => prefix.includes(lib));
    }
    return false;
  }

  private isSensitiveVariable(variable: string): boolean {
    const sensitive = [
      "balance",
      "balances",
      "totalsupply",
      "owner",
      "allowance",
      "shares",
      "nonce",
      "locked",
      "minted",
      "burned",
      "lastupdate"
    ];

    return sensitive.some(v =>
      variable?.toLowerCase().includes(v)
    );
  }

  private mapSeverity(score: number): SeverityLevel {
    if (score >= 8) return SeverityLevel.CRITICAL;
    if (score >= 6) return SeverityLevel.HIGH;
    if (score >= 4) return SeverityLevel.MEDIUM;
    return SeverityLevel.LOW;
  }

  private buildDescription(call: any, mod: any, score: number, eligible: boolean): string {
    return `
External ${call.type} interaction to ${call.name} occurs before state update of ${mod.variable}.
Exploitability Score: ${score}/10
Bug Bounty Eligible: ${eligible ? "YES" : "NO"}
`;
  }
}