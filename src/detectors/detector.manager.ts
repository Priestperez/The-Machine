/**
 * Detector Manager
 * Orchestrates all vulnerability detectors
 */

import { BaseDetector } from "./base.detector";
import { Finding, DetectionResult } from "../types";
import { ReentrancyDetector } from "./reentrancy.detector";
import { AccessControlDetector } from "./access-control.detector";
import { UncheckedCallDetector } from "./unchecked-call.detector";
import { IntegerOverflowDetector } from "./integer-overflow.detector";
import { DelegateCallDetector } from "./delegatecall.detector";
import { TimestampDependencyDetector } from "./timestamp.detector";
import { FrontrunningDetector } from "./frontrunning.detector";
import { DenialOfServiceDetector } from "./denial-of-service.detector";
import { SignatureReplayDetector } from "./signature-replay.detector";
import { EntropyIllusionDetector } from "./entropy-illusion.detector";
import { TokenMintBurnDetector } from "./token-mint-burn.detector";

export class DetectorManager {
  private detectors: BaseDetector[] = [];

  /**
   * Register a detector
   */
  registerDetector(detector: BaseDetector): void {
    this.detectors.push(detector);
  }

  /**
   * Initialize default detectors
   */
  initializeDefaultDetectors(contractName: string, filePath: string, source: string, ast: any): void {
    this.detectors = [
      new ReentrancyDetector(contractName, filePath, source, ast),
      new AccessControlDetector(contractName, filePath, source, ast),
      new UncheckedCallDetector(contractName, filePath, source, ast),
      new IntegerOverflowDetector(contractName, filePath, source, ast),
      new DelegateCallDetector(contractName, filePath, source, ast),
      new TimestampDependencyDetector(contractName, filePath, source, ast),
      new FrontrunningDetector(contractName, filePath, source, ast),
      new DenialOfServiceDetector(contractName, filePath, source, ast),
      new SignatureReplayDetector(contractName, filePath, source, ast),
      new EntropyIllusionDetector(contractName, filePath, source, ast),
      new TokenMintBurnDetector(contractName, filePath, source, ast)
    ];
  }

  /**
   * Run all detectors
   */
  detectVulnerabilities(): DetectionResult {
    const startTime = Date.now();
    const allFindings: Finding[] = [];

    this.detectors.forEach(detector => {
      const findings = detector.detect();
      allFindings.push(...findings);
    });

    // Remove duplicates based on location and type
    const uniqueFindings = this.deduplicateFindings(allFindings);

    return {
      vulnerabilities: uniqueFindings,
      metadata: {
        detectionTime: Date.now() - startTime,
        filesAnalyzed: 1,
        astNodesProcessed: 0
      }
    };
  }

  /**
   * Deduplicate findings
   */
  private deduplicateFindings(findings: Finding[]): Finding[] {
    const seen = new Set<string>();
    return findings.filter(finding => {
      const key = `${finding.type}-${finding.location.line}-${finding.severity}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }

  /**
   * Get all registered detectors
   */
  getDetectors(): BaseDetector[] {
    return this.detectors;
  }

  /**
   * Clear detectors
   */
  clear(): void {
    this.detectors = [];
  }
}
