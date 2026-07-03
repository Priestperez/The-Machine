#!/usr/bin/env node

/**
 * Smart Contract Analyzer CLI
 * The-Machine command-line interface
 */

import chalk from "chalk";
import * as path from "path";
import AnalysisOrchestrator from "./orchestrator";
import { AnalyzerConfig } from "./types";
import { JSONReportFormatter } from "./json-report-formatter";
import * as fs from "fs";

const DEFAULT_CONFIG: AnalyzerConfig = {
  enableAI: true,
  aiProvider: "local", // Use local provider by default
  detectionMethods: ["reentrancy", "access-control", "unchecked-call", "integer-overflow", "delegatecall", "timestamp", "frontrunning"],
  scoringWeights: {
    vulnerabilityScore: 0.6,
    codeComplexity: 0.2,
    bestPractices: 0.2
  },
  exploitSimulationEnabled: true,
  learningEnabled: true
};

interface CLIOptions {
  format?: "text" | "json" | "sarif" | "csv";
  output: string;
  quiet?: boolean;
  verbose?: boolean;
  withAI?: boolean;
  withSWC?: boolean;
  outputSpecified?: boolean;
}

async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args[0] === "--help") {
    printHelp();
    return;
  }

  const command = args[0];
  const filePath = args[1];
  const options = parseOptions(args.slice(2));

  try {
    switch (command) {
      case "analyze":
        await handleAnalyze(filePath, options);
        break;
      case "project":
        await handleProjectAnalysis(filePath, options);
        break;
      case "report":
        await handleReportOnly(filePath, options);
        break;
      case "version":
        console.log(chalk.blue("The-Machine v1.0.0"));
        break;
      case "--help":
      case "-h":
        printHelp();
        break;
      default:
        console.error(chalk.red(`Unknown command: ${command}`));
        printHelp();
        process.exit(1);
    }
  } catch (error) {
    console.error(chalk.red("Error:"), error instanceof Error ? error.message : error);
    if (options.verbose && error instanceof Error) {
      console.error(chalk.gray(error.stack));
    }
    process.exit(1);
  }
}

function parseOptions(args: string[]): CLIOptions {
  const options: CLIOptions = {
    format: "text",
    output: "./reports",
    quiet: false,
    verbose: false,
    withAI: true,
    withSWC: true,
    outputSpecified: false
  };

  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case "--format":
      case "-f":
        options.format = (args[++i] as any) || "text";
        break;
      case "--output":
      case "-o":
        options.output = args[++i];
        options.outputSpecified = true;
        break;
      case "--quiet":
      case "-q":
        options.quiet = true;
        break;
      case "--verbose":
      case "-v":
        options.verbose = true;
        break;
      case "--no-ai":
        options.withAI = false;
        break;
      case "--no-swc":
        options.withSWC = false;
        break;
    }
  }

  // Resolve output path to absolute if it's a relative path
  if (!path.isAbsolute(options.output)) {
    options.output = path.resolve(options.output);
  }

  return options;
}

async function handleAnalyze(filePath: string, options: CLIOptions) {
  if (!filePath) {
    console.error(chalk.red("Error: File path required"));
    console.log("Usage: the-machine analyze <file.sol> [options]");
    process.exit(1);
  }

  if (!options.quiet) {
    console.log(chalk.bold.blue("\n🤖 The-Machine - Smart Contract Analyzer\n"));
    console.log(chalk.gray(`Analyzing: ${filePath}`));
  }

  const orchestrator = new AnalysisOrchestrator(DEFAULT_CONFIG);
  const contractName = path.basename(filePath, ".sol");

  const report = await orchestrator.analyzeContract(filePath, contractName);

  // Print summary unless quiet
  if (!options.quiet) {
    printSummary(report, options);
  }

  // Generate reports in requested formats
  await generateReports(report, options);
}

async function handleProjectAnalysis(projectPath: string, options: CLIOptions) {
  if (!projectPath) {
    console.error(chalk.red("Error: Project path required"));
    console.log("Usage: the-machine project <path> [options]");
    process.exit(1);
  }

  if (!options.quiet) {
    console.log(chalk.bold.blue("\n🤖 The-Machine - Project Analyzer\n"));
    console.log(chalk.gray(`Analyzing project: ${projectPath}`));
  }

  const orchestrator = new AnalysisOrchestrator(DEFAULT_CONFIG);
  const reports = await orchestrator.analyzeProject(projectPath);

  if (!options.quiet) {
    console.log(chalk.blue(`\nFound ${reports.length} contract(s)\n`));
  }

  // Create project-specific output folder if using default reports directory
  if (!options.outputSpecified) {
    const folderName = path.basename(projectPath);
    options.output = path.resolve("./reports", folderName);
  }

  reports.forEach(report => {
    if (!options.quiet) {
      printSummary(report, options);
    }
  });

  // Generate reports
  for (const report of reports) {
    await generateReports(report, options);
  }

  if (!options.quiet) {
    console.log(chalk.green(`✅ Reports saved to ${options.output}`));
  }
}

async function handleReportOnly(filePath: string, options: CLIOptions) {
  // Used to convert existing analysis results to different formats
  if (!filePath || !fs.existsSync(filePath)) {
    console.error(chalk.red("Error: Report file not found"));
    process.exit(1);
  }

  const reportData = JSON.parse(fs.readFileSync(filePath, "utf-8"));
  await generateReports(reportData, options);

  if (!options.quiet) {
    console.log(chalk.green("✅ Report converted successfully"));
  }
}

async function generateReports(report: any, options: CLIOptions): Promise<void> {
  const outputPath = path.resolve(options.output);

  // Ensure output directory exists
  if (!fs.existsSync(outputPath)) {
    fs.mkdirSync(outputPath, { recursive: true });
  }

  switch (options.format) {
    case "json":
      try {
        const jsonPath = JSONReportFormatter.saveJSONReport(report, outputPath, {
          includeSWC: options.withSWC,
          prettyPrint: true
        });
        if (!options.quiet) {
          console.log(chalk.green(`✅ JSON report saved: ${jsonPath}`));
        }
      } catch (error) {
        console.error(chalk.red(`Failed to save JSON report for ${report.contractName}: ${error}`));
      }
      break;

    case "sarif":
      const sarifContent = JSONReportFormatter.generateSARIFReport(report);
      const sarifPath = `${outputPath}/${report.contractName}-report.sarif`;
      fs.writeFileSync(sarifPath, sarifContent, "utf-8");
      if (!options.quiet) {
        console.log(chalk.green(`✅ SARIF report saved: ${sarifPath}`));
      }
      break;

    case "csv":
      const csvPath = JSONReportFormatter.saveCSVReport(report, outputPath);
      if (!options.quiet) {
        console.log(chalk.green(`✅ CSV report saved: ${csvPath}`));
      }
      break;

    case "text":
    default:
      // Text output - no file, just console
      break;
  }
}

function printSummary(report: any, options: CLIOptions) {
  console.log(chalk.bold("\n📊 Analysis Results:\n"));

  console.log(`Contract: ${chalk.yellow(report.contractName)}`);
  console.log(`File: ${chalk.yellow(report.filePath)}`);
  console.log(`Analysis Time: ${report.analysisTimestamp}\n`);

  const summary = report.summary;
  console.log(chalk.bold("Vulnerability Summary:"));
  console.log(`  Total Findings: ${summary.totalFindings}`);
  if (summary.criticalCount > 0) console.log(`  ${chalk.red("Critical:")} ${summary.criticalCount}`);
  if (summary.highCount > 0) console.log(`  ${chalk.yellow("High:")} ${summary.highCount}`);
  if (summary.mediumCount > 0) console.log(`  ${chalk.blue("Medium:")} ${summary.mediumCount}`);
  if (summary.lowCount > 0) console.log(`  ${chalk.green("Low:")} ${summary.lowCount}`);
  if (summary.infoCount > 0) console.log(`  ${chalk.cyan("Info:")} ${summary.infoCount}`);

  if (report.scoring) {
    console.log(chalk.bold("\n📈 Risk Assessment:"));
    console.log(`  Risk Level: ${getRiskColor(report.scoring.riskLevel)(report.scoring.riskLevel)}`);
    console.log(`  Overall Score: ${chalk.bold(report.scoring.overallScore.toFixed(2))}/10`);

    if (report.scoring.recommendations.length > 0) {
      console.log(chalk.bold("\n💡 Recommendations:"));
      report.scoring.recommendations.forEach((rec: string) => {
        console.log(`  • ${rec}`);
      });
    }
  }

  if (report.findings.length > 0) {
    console.log(chalk.bold("\n🔴 Detailed Findings:\n"));
    report.findings.slice(0, 5).forEach((finding: any, i: number) => {
      const severityColor = getSeverityColor(finding.severity);
      console.log(`${i + 1}. ${severityColor(finding.severity)} - ${finding.title}`);
      console.log(`   Type: ${finding.type}`);
      console.log(`   Location: ${finding.location.file}:${finding.location.line}`);
      console.log(`   Confidence: ${finding.confidence.toFixed(0)}%`);
      if (options.withSWC && finding.swcId) {
        console.log(`   SWC: ${finding.swcId}`);
      }
      console.log(`   Description: ${finding.description.substring(0, 80)}...\n`);
    });

    if (report.findings.length > 5) {
      console.log(chalk.gray(`... and ${report.findings.length - 5} more finding(s)\n`));
    }
  }

  console.log(chalk.green("✅ Reports saved to " + (options.output || "./reports") + "\n"));
}

function printHelp() {
  console.log(chalk.bold.blue("\n🤖 The-Machine - Smart Contract Analyzer\n"));
  console.log(chalk.bold("Usage:"));
  console.log("  the-machine analyze <file.sol>      Analyze a single contract");
  console.log("  the-machine project <path>          Analyze all contracts in a project");
  console.log("  the-machine version                 Show version");
  console.log("  the-machine --help                  Show this help message\n");
  console.log(chalk.bold("Examples:"));
  console.log("  the-machine analyze ./contracts/Token.sol");
  console.log("  the-machine project ./contracts\n");
}

function getSeverityColor(severity: string): (text: string) => string {
  switch (severity) {
    case "CRITICAL":
      return chalk.red;
    case "HIGH":
      return chalk.yellow;
    case "MEDIUM":
      return chalk.blue;
    case "LOW":
      return chalk.green;
    default:
      return chalk.cyan;
  }
}

function getRiskColor(level: string): (text: string) => string {
  switch (level) {
    case "CRITICAL":
      return chalk.bgRed.white.bold;
    case "HIGH":
      return chalk.bgYellow.black.bold;
    case "MEDIUM":
      return chalk.bgBlue.white.bold;
    case "LOW":
      return chalk.bgGreen.white.bold;
    default:
      return chalk.bgGray.white.bold;
  }
}

// Run CLI
main().catch(console.error);
