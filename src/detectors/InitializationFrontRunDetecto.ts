/**
 * Initialization Front-run Detector
 */

import { BaseDetector } from "./base.detector";
import { Finding, SeverityLevel, VulnerabilityType } from "../types";

export class InitializationFrontRunDetector extends BaseDetector {

  detect(): Finding[] {

    const hasInitializer = this.contractSource.includes("initialize(");

    if (!hasInitializer) return this.findings;

    const protectedInit =
      this.contractSource.includes("initializer") ||
      this.contractSource.includes("onlyInitializing");

    if (!protectedInit) {
      const finding = this.createFinding(
        VulnerabilityType.INITIALIZATION,
        SeverityLevel.CRITICAL,
        "Unprotected Initializer",
        "initialize() function missing initializer guard",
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