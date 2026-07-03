/**
 * Permit Replay Detector
 */

import { BaseDetector } from "./base.detector";
import { Finding, SeverityLevel, VulnerabilityType } from "../types";

export class PermitReplayDetector extends BaseDetector {

  detect(): Finding[] {

    const hasPermit = this.contractSource.includes("permit(");

    if (!hasPermit) return this.findings;

    const missingNonce =
      !this.contractSource.includes("nonces") &&
      !this.contractSource.includes("_useNonce");

    if (missingNonce) {
      const finding = this.createFinding(
        VulnerabilityType.SIGNATURE_REPLAY,
        SeverityLevel.CRITICAL,
        "Permit Replay Attack",
        "Permit function without nonce tracking allows signature replay",
        {
          file: this.filePath,
          line: 1,
          column: 0,
          startLine: 1,
          endLine: 1,
          startChar: 0,
          endChar: 0
        },
        0.95
      );

      (finding as any).bugBountyEligible = true;
      this.findings.push(finding);
    }

    return this.findings;
  }
}