#!/usr/bin/env bash
# POC Quick Start Script
# This script demonstrates how to use the proof of concept tools

set -e

echo "════════════════════════════════════════════════════════════════"
echo "  ProtocolActions Report Analysis - POC Quick Start"
echo "════════════════════════════════════════════════════════════════"
echo ""

# Check if report exists
REPORT_PATH="../reports/ProtocolActions-report.json"
if [ ! -f "$REPORT_PATH" ]; then
    echo "❌ Error: Report not found at $REPORT_PATH"
    echo "   Please ensure ProtocolActions-report.json is in the reports directory"
    exit 1
fi

echo "✅ Found report: $REPORT_PATH"
echo ""

# Create output directory
OUTPUT_DIR="./analysis-output"
mkdir -p "$OUTPUT_DIR"
echo "📁 Output directory: $OUTPUT_DIR"
echo ""

echo "════════════════════════════════════════════════════════════════"
echo "  Available POC Tools"
echo "════════════════════════════════════════════════════════════════"
echo ""
echo "1️⃣  Interactive Web Dashboard"
echo "    Command: open report-analyzer.html"
echo "    Best for: Manual exploration, filtering, detailed analysis"
echo ""
echo "2️⃣  Python Analysis Tool"
echo "    Command: python3 report_analyzer.py $REPORT_PATH"
echo "    Best for: Automated reports, CI/CD integration"
echo ""
echo "3️⃣  TypeScript/Node.js Tool"
echo "    Command: npx ts-node report-analyzer.ts $REPORT_PATH"
echo "    Best for: Programmatic access, custom integration"
echo ""

echo "════════════════════════════════════════════════════════════════"
echo "  Quick Analysis Preview"
echo "════════════════════════════════════════════════════════════════"
echo ""

# Extract and display basic statistics using jq if available
if command -v jq &> /dev/null; then
    echo "📊 Report Statistics:"
    echo ""
    
    TOTAL=$(jq '.metadata.totalFindings' "$REPORT_PATH")
    CONTRACT=$(jq -r '.metadata.contractName' "$REPORT_PATH")
    RISK=$(jq -r '.scoring.riskLevel' "$REPORT_PATH")
    SCORE=$(jq '.scoring.overallScore' "$REPORT_PATH")
    
    echo "  Contract: $CONTRACT"
    echo "  Total Findings: $TOTAL"
    echo "  Risk Level: $RISK"
    echo "  Overall Score: $SCORE/10"
    echo ""
    
    echo "  Severity Distribution:"
    CRITICAL=$(jq '.summary.bySeverity.critical' "$REPORT_PATH")
    HIGH=$(jq '.summary.bySeverity.high' "$REPORT_PATH")
    MEDIUM=$(jq '.summary.bySeverity.medium' "$REPORT_PATH")
    LOW=$(jq '.summary.bySeverity.low' "$REPORT_PATH")
    
    echo "    🔴 CRITICAL: $CRITICAL"
    echo "    🟠 HIGH:     $HIGH"
    echo "    🟡 MEDIUM:   $MEDIUM"
    echo "    🟢 LOW:      $LOW"
    echo ""
    
    echo "  Vulnerability Types:"
    jq -r '.summary.uniqueVulnerabilityTypes[]' "$REPORT_PATH" | while read type; do
        COUNT=$(jq "[.findings[] | select(.type==\"$type\")] | length" "$REPORT_PATH")
        echo "    • $type: $COUNT findings"
    done
    echo ""
else
    echo "⚠️  jq not found - skipping quick statistics"
    echo "   Install jq for enhanced analysis: brew install jq"
    echo ""
fi

echo "════════════════════════════════════════════════════════════════"
echo "  Recommended Next Steps"
echo "════════════════════════════════════════════════════════════════"
echo ""
echo "Step 1: Start with Interactive Dashboard"
echo "        $ open report-analyzer.html"
echo ""
echo "Step 2: Generate Detailed Reports (requires Python 3.6+)"
echo "        $ python3 report_analyzer.py $REPORT_PATH"
echo ""
echo "Step 3: Review Generated Reports"
echo "        $ cat $OUTPUT_DIR/report.md"
echo ""
echo "Step 4: Use TypeScript Tools for Programmatic Access"
echo "        $ npx ts-node report-analyzer.ts $REPORT_PATH"
echo ""

echo "════════════════════════════════════════════════════════════════"
echo "  Environment Check"
echo "════════════════════════════════════════════════════════════════"
echo ""

# Check Python
if command -v python3 &> /dev/null; then
    PYTHON_VERSION=$(python3 --version 2>&1 | awk '{print $2}')
    echo "✅ Python 3: $PYTHON_VERSION"
else
    echo "⚠️  Python 3: Not found (recommended for analysis reports)"
fi

# Check Node.js
if command -v node &> /dev/null; then
    NODE_VERSION=$(node --version)
    echo "✅ Node.js: $NODE_VERSION"
else
    echo "⚠️  Node.js: Not found (recommended for TypeScript tool)"
fi

# Check for modern browser
if command -v open &> /dev/null; then
    echo "✅ Browser: Available (macOS)"
elif command -v xdg-open &> /dev/null; then
    echo "✅ Browser: Available (Linux)"
else
    echo "✅ Browser: Available (manual)"
fi

echo ""
echo "════════════════════════════════════════════════════════════════"
echo "  Quick Command Reference"
echo "════════════════════════════════════════════════════════════════"
echo ""
echo "# Open web dashboard"
echo "open report-analyzer.html"
echo ""
echo "# Run Python analysis"
echo "python3 report_analyzer.py $REPORT_PATH"
echo ""
echo "# View generated Markdown report"
echo "cat $OUTPUT_DIR/report.md"
echo ""
echo "# View JSON summary"
echo "cat $OUTPUT_DIR/summary.json"
echo ""
echo "# Run TypeScript tool"
echo "npx ts-node report-analyzer.ts $REPORT_PATH"
echo ""

echo "════════════════════════════════════════════════════════════════"
echo "  Documentation"
echo "════════════════════════════════════════════════════════════════"
echo ""
echo "For detailed documentation, see:"
echo "  • README.md - Complete documentation"
echo "  • POC-SETUP.md - Setup and usage guide"
echo ""

echo "✨ POC Setup Complete!"
echo ""
