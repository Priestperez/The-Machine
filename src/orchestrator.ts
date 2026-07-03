/**
 * Analysis Orchestrator
 * Coordinates all analysis components
 */

import fs from "fs";
import { DetectorManager } from "./detectors";
import { AIExplainer, AIProviderConfig } from "./ai/explainer";
import { OutputFormatter } from "./output/formatter";
import { ScoringEngine } from "./scoring/scoring.engine";
import { ExploitSimulator } from "./exploit/simulator";
import { LearningSystem } from "./learning/learning.system";
import { AnalyzerConfig, VulnerabilityReport } from "./types";

export class AnalysisOrchestrator {
  private detectorManager: DetectorManager;
  private aiExplainer: AIExplainer;
  private scoringEngine: ScoringEngine;
  private exploitSimulator: ExploitSimulator;
  private learningSystem: LearningSystem;
  private config: AnalyzerConfig;

  constructor(config: AnalyzerConfig) {
    this.config = config;
    this.detectorManager = new DetectorManager();
    this.scoringEngine = new ScoringEngine(config.scoringWeights);
    this.exploitSimulator = new ExploitSimulator(config);
    this.learningSystem = new LearningSystem();

    const aiConfig: AIProviderConfig = {
      provider: config.aiProvider,
      apiKey: process.env.AI_API_KEY,
      model: config.aiModel
    };
    this.aiExplainer = new AIExplainer(aiConfig);
  }

  /**
   * Analyze a single contract
   */
  async analyzeContract(filePath: string, contractName: string): Promise<VulnerabilityReport> {
    console.log(`\n🔍 Analyzing contract: ${contractName} (${filePath})`);

    // Read source file
    const source = fs.readFileSync(filePath, "utf-8");

    // Parse contract - in production, would use proper Solidity parser
    const ast = this.parseContract(source);

    // Initialize detectors
    this.detectorManager.initializeDefaultDetectors(contractName, filePath, source, ast);

    // Run detection
    console.log("🔎 Running vulnerability detectors...");
    const detectionResult = this.detectorManager.detectVulnerabilities();
    let findings = detectionResult.vulnerabilities;

    // Generate AI explanations if enabled
    if (this.config.enableAI && findings.length > 0) {
      console.log("🤖 Generating AI explanations...");
      findings = await this.aiExplainer.explainFindings(findings, source);
    }

    // Calculate scores
    console.log("📊 Calculating risk scores...");
    const scoring = this.scoringEngine.calculateScore(findings);

    // Generate exploit simulations if enabled
    if (this.config.exploitSimulationEnabled) {
      this.exploitSimulator.generateExploitSimulations(findings, source);
    }

    // Create report
    const report: VulnerabilityReport = {
      contractName,
      filePath,
      analysisTimestamp: new Date().toISOString(),
      analyzerVersion: "0.1.0",
      findings,
      summary: OutputFormatter.generateSummary(findings),
      scoring
    };

    // Record in learning system if learning is enabled
    if (this.config.learningEnabled && findings.length > 0) {
      // This would be populated from actual audit data
      // For now, it's a placeholder
    }

    console.log(`✅ Analysis complete. Found ${findings.length} vulnerability(ies)`);

    return report;
  }

  /**
   * Analyze multiple contracts
   */
  async analyzeProject(projectPath: string): Promise<VulnerabilityReport[]> {
    const reports: VulnerabilityReport[] = [];

    // Find all Solidity files
    const solidityFiles = this.findSolidityFiles(projectPath);
    console.log(`📁 Found ${solidityFiles.length} Solidity file(s)`);

    for (const file of solidityFiles) {
      const contractName = this.extractContractName(file);
      const report = await this.analyzeContract(file, contractName);
      reports.push(report);
    }

    return reports;
  }

  /**
   * Parse contract (simplified)
   */
  private parseContract(_source: string): any {
    // In production, would use solidity-parser-antlr
    return {
      type: "ContractDefinition",
      name: "Contract",
      body: []
    };
  }

  /**
   * Find all Solidity files in project
   */
  private findSolidityFiles(projectPath: string): string[] {
    const files: string[] = [];

    const walkDir = (dir: string) => {
      if (!fs.existsSync(dir)) return;

      fs.readdirSync(dir).forEach(file => {
        const fullPath = `${dir}/${file}`;
        const stat = fs.statSync(fullPath);

        if (stat.isDirectory()) {
          if (!file.startsWith(".") && file !== "node_modules") {
            walkDir(fullPath);
          }
        } else if (file.endsWith(".sol")) {
          files.push(fullPath);
        }
      });
    };

    walkDir(projectPath);
    return files;
  }

  /**
   * Extract contract name from file path
   */
  private extractContractName(filePath: string): string {
    return filePath.split("/").pop()?.replace(".sol", "") || "Contract";
  }

  /**
   * Generate comprehensive report
   */
  generateReport(reports: VulnerabilityReport[], _format: "json" | "markdown" | "html" = "json"): string {
    if (reports.length === 1) {
      return OutputFormatter.toJSON(reports[0]);
    }

    // Combine multiple reports
    const combined = {
      contracts: reports.length,
      analysisTime: new Date().toISOString(),
      totalFindings: reports.reduce((sum, r) => sum + r.findings.length, 0),
      reports
    };

    return JSON.stringify(combined, null, 2);
  }

  /**
   * Save reports to files
   */
  saveReports(reports: VulnerabilityReport[], outputDir: string): void {
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    reports.forEach((report) => {
      const basePath = `${outputDir}/${report.contractName}`;
      OutputFormatter.saveToFile(report, `${basePath}.json`, "json");
      OutputFormatter.saveToFile(report, `${basePath}.md`, "markdown");
      OutputFormatter.saveToFile(report, `${basePath}.html`, "html");
    });

    console.log(`📄 Reports saved to ${outputDir}`);
  }

  /**
   * Get learning system for audit data
   */
  getLearningSystem(): LearningSystem {
    return this.learningSystem;
  }

  /**
   * Get scorer for custom scoring
   */
  getScorer(): ScoringEngine {
    return this.scoringEngine;
  }
}

export default AnalysisOrchestrator;
