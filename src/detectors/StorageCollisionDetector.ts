/**
 * Storage Collision Detector
 */

import { BaseDetector } from "./base.detector";
import { Finding, SeverityLevel, VulnerabilityType } from "../types";

export class StorageCollisionDetector extends BaseDetector {

  detect(): Finding[] {

    const isUpgradeable =
      this.contractSource.includes("Upgradeable") ||
      this.contractSource.includes("initializer");

    if (!isUpgradeable) return this.findings;

    const hasStorageGap =
      this.contractSource.includes("__gap") ||
      this.contractSource.includes("uint256[50]");

    if (!hasStorageGap) {
      const finding = this.createFinding(
        VulnerabilityType.STORAGE_COLLISION,
        SeverityLevel.HIGH,
        "Missing Storage Gap",
        "Upgradeable contract missing storage gap",
        {
          file: this.filePath,
          line: 1,
          column: 0,
          startLine: 1,
          endLine: 1,
          startChar: 0,
          endChar: 0
        },
        0.85
      );

      (finding as any).bugBountyEligible = true;
      this.findings.push(finding);
    }

    return this.findings;
  }
}