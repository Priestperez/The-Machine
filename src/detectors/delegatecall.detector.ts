/**
 * DelegateCall Risk Detector
 * Detects dangerous delegatecall patterns
 */

import { BaseDetector } from "./base.detector";
import { Finding, SeverityLevel, VulnerabilityType } from "../types";
import { ASTAnalyzer } from "./ast.analyzer";

export class DelegateCallDetector extends BaseDetector {
  private astAnalyzer: ASTAnalyzer;

  constructor(contractName: string, filePath: string, contractSource: string, ast: any) {
    super(contractName, filePath, contractSource, ast);
    this.astAnalyzer = new ASTAnalyzer();
  }

  detect(): Finding[] {
    const contract = this.astAnalyzer.parse(this.contractSource, this.filePath, this.contractName);
    
    contract.functions.forEach(func => {
      const findings = this.detectDelegateCallRisks(func);
      this.findings.push(...findings);
    });

    return this.findings;
  }

  private detectDelegateCallRisks(func: any): Finding[] {
    const findings: Finding[] = [];
    
    const delegateCalls = this.astAnalyzer.findExternalCalls(func.body)
      .filter(call => call.type === 'delegatecall' || call.name.includes('delegatecall'));
    
    delegateCalls.forEach(call => {
      const context = this.getDelegatecallContext(func, call);
      const location = {
        file: this.filePath,
        line: call.line,
        column: call.column,
        startLine: call.line,
        endLine: call.line,
        startChar: 0,
        endChar: 0
      };

      // historical guard checks
      if (context.untrustedAddress || context.userControlledDestination || context.missingAccessControl || context.runtimeImplementation) {
        const messages: string[] = [];
        if (context.untrustedAddress) messages.push('delegatecall address derived from mutable storage or user input');
        if (context.userControlledDestination) messages.push('destination may be user-controlled (function arg, msg.sender, tx.origin)');
        if (context.missingAccessControl) messages.push('no owner/onlyOwner authorization around delegatecall');
        if (context.runtimeImplementation) messages.push('proxy implementation address is mutable and not initialized as immutable');

        findings.push(
          this.createFinding(
            VulnerabilityType.DELEGATECALL_RISK,
            SeverityLevel.CRITICAL,
            "Delegatecall Risk - Historical Attack Pattern",
            `delegatecall at line ${call.line} triggers high-risk pattern: ${messages.join('; ')}. ` +
            `To avoid replayed or malicious code execution, enforce strict owner-only update, immutability for implementation, access checks, and immutable fallback logic.`,
            location,
            0.95
          )
        );

      } else if (this.isDangerousDelegateCall(call.name)) {
        findings.push(
          this.createFinding(
            VulnerabilityType.DELEGATECALL_RISK,
            SeverityLevel.HIGH,
            "Dangerous Delegatecall Pattern",
            `Delegatecall to ${call.name} at line ${call.line} is likely unsafe. Ensure target address is trusted, no unverified redirect, and value flow is guarded.`,
            location,
            0.88
          )
        );
      }
    });

    return findings;
  }

  private getDelegatecallContext(func: any, call: any): {
    untrustedAddress: boolean;
    userControlledDestination: boolean;
    missingAccessControl: boolean;
    runtimeImplementation: boolean;
  } {
    const block = (func.body || []).map((stmt: any) => JSON.stringify(stmt)).join('\n');
    const addressExpr = call.name.toLowerCase();

    const untrustedAddress = /\b(_impl|implementation|proxyTarget|logic)\b/.test(addressExpr) && /\b(\w*\s*\=\s*.+address\(|\w*\s*\=\s*msg\.sender|\w*\s*\=\s*tx\.origin)/.test(block);
    const userControlledDestination = /\b(msg\.sender|tx\.origin|arg|input|user)\b/.test(addressExpr) || /\b(msg\.sender|tx\.origin|arg|input|user)\b/.test(block);

    const hasOwnerCheck = /onlyOwner|owner\s*==|require\s*\(\s*msg\.sender\s*==\s*owner/.test(block);
    const missingAccessControl = !hasOwnerCheck;

    const runtimeImplementation = /\bsetImplementation\b|\bupgradeTo\b|\bchangeImplementation\b/i.test(block) && !/\bimmutable\b/.test(block);

    return {
      untrustedAddress,
      userControlledDestination,
      missingAccessControl,
      runtimeImplementation
    };
  }

  private isDangerousDelegateCall(callName: string): boolean {
    const normalized = callName.toLowerCase();
    if (!normalized.includes('delegatecall')) return false;

    // if target is dynamically set or from user-controlled variable pattern
    const dynamic = /\b(address|addr|impl|implementation|proxy|target)\b/.test(normalized);
    const unchecked = /\b(msg\.sender|tx\.origin|_recipient|user)\b/.test(normalized);

    return dynamic || unchecked;
  }
}

