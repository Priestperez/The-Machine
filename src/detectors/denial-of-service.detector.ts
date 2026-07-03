/**
 * Denial of Service Detector
 * Detects patterns that can cause DoS in EVM contracts, including historical EVM attack vectors.
 * Concepts covered:
 *   - Unbounded storage loops (batch / for/while over dynamic arrays/mappings)
 *   - External calls inside loops (blocked recipient DoS)
 *   - Fallback/receive with heavy operations, require/assert, gas-intensive state updates
 *   - Self-destruct / send/transfer to untrusted addresses in loops
 *   - Missing iteration limits and non-guarded throttling in batch operations
 */

import { BaseDetector } from "./base.detector";
import { Finding, SeverityLevel, VulnerabilityType } from "../types";
import { ASTAnalyzer, ASTNode } from "./ast.analyzer";

export class DenialOfServiceDetector extends BaseDetector {
  private astAnalyzer: ASTAnalyzer;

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

    contract.functions.forEach(func => {
      if (!func.body) return;

      this.findings.push(...this.detectUnboundedLoopRisk(func));
      this.findings.push(...this.detectExternalCallsInLoops(func));
      this.findings.push(...this.detectFallbackReceiveRisk(func));
      this.findings.push(...this.detectSelfDestructAndBlockedTransfer(func));
    });

    return this.findings;
  }

  // ---------------------------------------------------------
  // Unbounded loop risk
  // ---------------------------------------------------------
  private detectUnboundedLoopRisk(func: any): Finding[] {
    const findings: Finding[] = [];

    this.astAnalyzer.walkAST(func.body, (node: ASTNode) => {
      if (
        node.type === "ForStatement" ||
        node.type === "WhileStatement" ||
        node.type === "DoWhileStatement"
      ) {
        const line = node.loc?.start?.line || 0;
        const conditionText = this.extractNodeText(node.condition || node);

        if (/\.length\b|\.size\b|\bkeys\b/i.test(conditionText)) {
          findings.push(
            this.createFinding(
              VulnerabilityType.DENIAL_OF_SERVICE,
              SeverityLevel.CRITICAL,
              "Unbounded Loop Risk in Denial of Service",
              `Loop starting at line ${line} depends on dynamically sized storage. ` +
                "This can lead to gas limit exhaustion / DoS. Use batching or pagination.",
              {
                file: this.filePath,
                line,
                column: node.loc?.start?.column || 0,
                startLine: line,
                endLine: node.loc?.end?.line || line,
                startChar: node.range?.[0] || 0,
                endChar: node.range?.[1] || 0
              },
              0.92
            )
          );
        }
      }
    });

    return findings;
  }

  // ---------------------------------------------------------
  // External calls inside loops (FIXED)
  // ---------------------------------------------------------
  private detectExternalCallsInLoops(func: any): Finding[] {
    const findings: Finding[] = [];

    this.astAnalyzer.walkAST(func.body, (node: ASTNode) => {
      if (
        node.type === "ForStatement" ||
        node.type === "WhileStatement" ||
        node.type === "DoWhileStatement"
      ) {
        const loopStartLine = node.loc?.start?.line || 0;

        this.astAnalyzer.walkAST(node.body as any, (inner: ASTNode) => {
          if (this.isRealExternalCall(inner)) {
            const line = inner.loc?.start?.line || 0;

            findings.push(
              this.createFinding(
                VulnerabilityType.DENIAL_OF_SERVICE,
                SeverityLevel.HIGH,
                "External Call Inside Loop (DoS Potential)",
                `External interaction detected inside loop (loop line ${loopStartLine}, call line ${line}). ` +
                  "A reverting or expensive recipient can block the entire loop.",
                {
                  file: this.filePath,
                  line,
                  column: inner.loc?.start?.column || 0,
                  startLine: line,
                  endLine: inner.loc?.end?.line || line,
                  startChar: inner.range?.[0] || 0,
                  endChar: inner.range?.[1] || 0
                },
                0.90
              )
            );
          }
        });
      }
    });

    return findings;
  }

  // ---------------------------------------------------------
  // fallback / receive DoS risk
  // ---------------------------------------------------------
  private detectFallbackReceiveRisk(func: any): Finding[] {
    const findings: Finding[] = [];
    const isFallback = func.name === "fallback" || func.name === "receive";

    if (!isFallback) return findings;

    const totalStatements = func.body?.length || 0;
    const containsExternalCall =
      this.astAnalyzer.findExternalCalls(func.body).length > 0;

    if (totalStatements > 1 || containsExternalCall) {
      const line =
        func.lineStart || func.body?.[0]?.loc?.start?.line || 0;

      findings.push(
        this.createFinding(
          VulnerabilityType.DENIAL_OF_SERVICE,
          SeverityLevel.HIGH,
          "Fallback/Receive Function DoS Risk",
          `The ${func.name} function contains complex logic. ` +
            "Fallback/receive should be minimal to avoid DoS.",
          {
            file: this.filePath,
            line,
            column: 0,
            startLine: line,
            endLine: func.lineEnd || line,
            startChar: 0,
            endChar: 0
          },
          0.78
        )
      );
    }

    return findings;
  }

  // ---------------------------------------------------------
  // selfdestruct & blocked transfer
  // ---------------------------------------------------------
  private detectSelfDestructAndBlockedTransfer(func: any): Finding[] {
    const findings: Finding[] = [];

    this.astAnalyzer.walkAST(func.body, (node: ASTNode) => {
      if (node.type === "FunctionCall") {
        const callName =
          node.expression?.namePath ||
          (node.expression?.property?.name
            ? `${node.expression.object?.name}.${node.expression.property?.name}`
            : "unknown");

        const line = node.loc?.start?.line || 0;

        if (/selfdestruct|destroy/i.test(callName)) {
          findings.push(
            this.createFinding(
              VulnerabilityType.DENIAL_OF_SERVICE,
              SeverityLevel.CRITICAL,
              "Selfdestruct Usage",
              `selfdestruct() at line ${line} can permanently disable contract.`,
              {
                file: this.filePath,
                line,
                column: node.loc?.start?.column || 0,
                startLine: line,
                endLine: node.loc?.end?.line || line,
                startChar: node.range?.[0] || 0,
                endChar: node.range?.[1] || 0
              },
              0.92
            )
          );
        }

        // strict transfer detection (FIXED)
        if (/\.(transfer|send|call)\b/.test(callName)) {
          findings.push(
            this.createFinding(
              VulnerabilityType.DENIAL_OF_SERVICE,
              SeverityLevel.MEDIUM,
              "Transfer May Cause DoS",
              `External transfer-like call at line ${line} may revert and block execution.`,
              {
                file: this.filePath,
                line,
                column: node.loc?.start?.column || 0,
                startLine: line,
                endLine: node.loc?.end?.line || line,
                startChar: node.range?.[0] || 0,
                endChar: node.range?.[1] || 0
              },
              0.70
            )
          );
        }
      }
    });

    return findings;
  }

  // ---------------------------------------------------------
  // STRICT external call detection (NEW)
  // ---------------------------------------------------------
  private isRealExternalCall(node: ASTNode): boolean {
    if (node.type !== "FunctionCall") return false;

    const callText = this.extractNodeText(node).toLowerCase();

    return (
      callText.includes(".call(") ||
      callText.includes(".delegatecall(") ||
      callText.includes(".staticcall(") ||
      callText.includes(".transfer(") ||
      callText.includes(".send(") ||
      /^[a-z0-9_]+\.[a-z0-9_]+\(/i.test(callText)
    );
  }

  // ---------------------------------------------------------
  // AST text extractor
  // ---------------------------------------------------------
  private extractNodeText(node: ASTNode | any): string {
    if (!node) return "";
    if (typeof node === "string") return node;

    if (node.type === "MemberAccess") {
      const object = node.object?.name || this.extractNodeText(node.object) || "";
      const prop = node.property?.name || "";
      return `${object}.${prop}`;
    }

    if (node.type === "FunctionCall") {
      return this.extractNodeText(node.expression);
    }

    if (
      node.type === "BinaryOperation" ||
      node.type === "LogicalOperation"
    ) {
      return `${this.extractNodeText(node.left)} ${
        node.operator || ""
      } ${this.extractNodeText(node.right)}`;
    }

    if (node.left || node.right) {
      return `${this.extractNodeText(node.left)} ${
        node.operator || ""
      } ${this.extractNodeText(node.right)}`;
    }

    return JSON.stringify(node);
  }
}