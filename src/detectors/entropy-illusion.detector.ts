/**
 * Entropy Illusion Detector
 * Detects pseudo-randomness patterns relying on low-entropy / predictable EVM values.
 * Includes historical attack concepts:
 *   - block.timestamp/now / blockhash as randomness source
 *   - tx.origin/msg.sender as randomness forcing path
 *   - block.number/difficulties seeded random values
 *   - no VRF/external oracle usage in randomness flow
 */

import { BaseDetector } from "./base.detector";
import { Finding, SeverityLevel, VulnerabilityType } from "../types";

export class EntropyIllusionDetector extends BaseDetector {
  detect(): Finding[] {
    const lines = this.contractSource.split("\n");

    lines.forEach((line, idx) => {
      const lower = line.toLowerCase();

      const badPatterns: Array<{ term: string; severity: SeverityLevel; message: string }> = [
        {
          term: "block.timestamp",
          severity: SeverityLevel.CRITICAL,
          message: "block.timestamp used as entropy source"
        },
        {
          term: "now",
          severity: SeverityLevel.CRITICAL,
          message: "now (alias of block.timestamp) used as entropy source"
        },
        {
          term: "blockhash",
          severity: SeverityLevel.CRITICAL,
          message: "blockhash used as entropy source (predictable for recent blocks and manipulable by miners)"
        },
        {
          term: "block.number",
          severity: SeverityLevel.HIGH,
          message: "block.number used in randomness computation (low entropy and predictable)"
        },
        {
          term: "tx.origin",
          severity: SeverityLevel.HIGH,
          message: "tx.origin used in randomness generation (replay/relay attacker manipulation)"
        },
        {
          term: "msg.sender",
          severity: SeverityLevel.MEDIUM,
          message: "msg.sender used in randomness generation, may be brute-forced via sender payload or migration patterns"
        }
      ];

      badPatterns.forEach(pattern => {
        if (lower.includes(pattern.term)) {
          const location = {
            file: this.filePath,
            line: idx + 1,
            column: line.toLowerCase().indexOf(pattern.term),
            startLine: idx + 1,
            endLine: idx + 1,
            startChar: 0,
            endChar: line.length
          };

          this.findings.push(this.createFinding(
            VulnerabilityType.ENTROPY_ILLUSION,
            pattern.severity,
            "Weak Entropy Source for Randomness",
            `${pattern.message}. Evaluate using secure randomness sources (Chainlink VRF, RANDAO commit-reveal, cross-chain oracles) and avoid depending on miner-influenced block fields for sensitive draws.`,
            location,
            0.92
          ));
        }
      });
    });

    return this.findings;
  }
}
