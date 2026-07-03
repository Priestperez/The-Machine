#!/usr/bin/env python3
"""
ProtocolActions Report Analyzer - POC
Advanced analysis and insights for security findings
"""

import json
import sys
from pathlib import Path
from typing import Dict, List, Any
from collections import Counter
from datetime import datetime
import re


class JSONReportAnalyzer:
    """Comprehensive analyzer for security report JSON"""

    def __init__(self, report_path: str):
        """Initialize with report file"""
        with open(report_path, 'r') as f:
            self.report = json.load(f)
        self.findings = self.report.get('findings', [])

    def print_header(self, title: str, width: int = 70):
        """Print formatted header"""
        print(f"\n{'=' * width}")
        print(f"{title.center(width)}")
        print(f"{'=' * width}\n")

    def generate_overview(self) -> str:
        """Generate high-level overview"""
        metadata = self.report.get('metadata', {})
        summary = self.report.get('summary', {})
        scoring = self.report.get('scoring', {})

        overview = f"""
CONTRACT SECURITY ANALYSIS REPORT
{'='*70}

📋 CONTRACT INFORMATION
  Contract Name: {metadata.get('contractName', 'N/A')}
  Source File: {metadata.get('filePath', 'N/A')}
  Analysis Date: {metadata.get('analysisTimestamp', 'N/A')}

📊 FINDINGS SUMMARY
  Total Findings: {summary.get('totalFindings', 0)}
  Risk Level: {scoring.get('riskLevel', 'UNKNOWN')}
  Overall Score: {scoring.get('overallScore', 'N/A')}/10

🎯 SEVERITY BREAKDOWN
  🔴 CRITICAL: {summary.get('bySeverity', {}).get('critical', 0)}
  🟠 HIGH:     {summary.get('bySeverity', {}).get('high', 0)}
  🟡 MEDIUM:   {summary.get('bySeverity', {}).get('medium', 0)}
  🟢 LOW:      {summary.get('bySeverity', {}).get('low', 0)}
  ⚪ INFO:     {summary.get('bySeverity', {}).get('info', 0)}

🔐 VULNERABILITY TYPES DETECTED
  {', '.join(summary.get('uniqueVulnerabilityTypes', []))}

💡 KEY RECOMMENDATIONS
  {chr(10).join(f'  {i+1}. {r}' for i, r in enumerate(scoring.get('recommendations', [])))}
"""
        return overview

    def analyze_findings_distribution(self) -> Dict[str, Any]:
        """Analyze how findings are distributed"""
        severity_dist = Counter(f['severity'].lower() for f in self.findings)
        type_dist = Counter(f['type'] for f in self.findings)
        confidence_scores = [f['confidence']['score'] for f in self.findings]

        return {
            'by_severity': dict(severity_dist),
            'by_type': dict(type_dist),
            'avg_confidence': sum(confidence_scores) / len(confidence_scores) if confidence_scores else 0,
            'findings_per_line': self._findings_per_line()
        }

    def _findings_per_line(self) -> Dict[int, int]:
        """Count findings per line of code"""
        line_counts = Counter(f['location']['line'] for f in self.findings)
        # Return top 10 lines with most findings
        return dict(sorted(line_counts.items(), key=lambda x: x[1], reverse=True)[:10])

    def get_high_risk_findings(self, limit: int = 10) -> List[Dict[str, Any]]:
        """Get high-risk findings ranked by severity and confidence"""
        severity_order = {'critical': 0, 'high': 1, 'medium': 2, 'low': 3, 'info': 4}
        
        sorted_findings = sorted(
            self.findings,
            key=lambda f: (
                severity_order.get(f['severity'].lower(), 5),
                -f['confidence']['score']
            )
        )
        
        return sorted_findings[:limit]

    def find_findings_by_type(self, finding_type: str) -> List[Dict[str, Any]]:
        """Get all findings of a specific type"""
        return [f for f in self.findings if f['type'] == finding_type]

    def find_findings_by_location(self, file_pattern: str = None, line_number: int = None) -> List[Dict[str, Any]]:
        """Find findings at specific location"""
        results = self.findings
        
        if file_pattern:
            results = [f for f in results if file_pattern.lower() in f['location']['file'].lower()]
        
        if line_number:
            results = [f for f in results if f['location']['line'] == line_number]
        
        return results

    def calculate_risk_metrics(self) -> Dict[str, Any]:
        """Calculate various risk metrics"""
        total = len(self.findings)
        if total == 0:
            return {}

        critical = sum(1 for f in self.findings if f['severity'].lower() == 'critical')
        exploitable = sum(1 for f in self.findings if f['confidence']['score'] >= 0.8)
        avg_confidence = sum(f['confidence']['score'] for f in self.findings) / total

        return {
            'total_findings': total,
            'critical_count': critical,
            'critical_percentage': (critical / total) * 100,
            'exploitable_count': exploitable,
            'exploitable_percentage': (exploitable / total) * 100,
            'average_confidence': avg_confidence * 100
        }

    def get_mitigation_summary(self) -> Dict[str, List[str]]:
        """Collect all unique mitigation strategies"""
        mitigations = {}
        
        for finding in self.findings:
            ftype = finding['type']
            if ftype not in mitigations:
                mitigations[ftype] = []
            
            if 'aiExplanation' in finding and 'mitigation' in finding['aiExplanation']:
                mitigations[ftype].extend(finding['aiExplanation']['mitigation'])
        
        # Remove duplicates per type
        for ftype in mitigations:
            mitigations[ftype] = list(set(mitigations[ftype]))
        
        return mitigations

    def export_to_markdown(self, output_file: str) -> None:
        """Export analysis to Markdown"""
        print(f"[*] Generating Markdown report: {output_file}")

        with open(output_file, 'w') as f:
            f.write("# Security Analysis Report\n\n")
            f.write(f"**Date:** {datetime.now().isoformat()}\n\n")

            # Executive Summary
            f.write("## Executive Summary\n\n")
            f.write(self.generate_overview())

            # Key Metrics
            f.write("\n## Risk Metrics\n\n")
            metrics = self.calculate_risk_metrics()
            f.write(f"- **Total Findings:** {metrics.get('total_findings', 0)}\n")
            f.write(f"- **Critical Issues:** {metrics.get('critical_count', 0)} ({metrics.get('critical_percentage', 0):.1f}%)\n")
            f.write(f"- **Highly Exploitable:** {metrics.get('exploitable_count', 0)}\n")
            f.write(f"- **Average Confidence:** {metrics.get('average_confidence', 0):.1f}%\n\n")

            # Critical Findings
            f.write("## Top Critical Findings\n\n")
            for i, finding in enumerate(self.get_high_risk_findings(10), 1):
                f.write(f"### {i}. {finding['title']}\n\n")
                f.write(f"- **ID:** {finding['id']}\n")
                f.write(f"- **Severity:** {finding['severity']}\n")
                f.write(f"- **Location:** `{finding['location']['file']}:{finding['location']['line']}`\n")
                f.write(f"- **Description:** {finding['description']}\n")
                f.write(f"- **Confidence:** {finding['confidence']['score']*100:.0f}%\n\n")

            # Mitigation Guide
            f.write("## Mitigation Strategies\n\n")
            mitigations = self.get_mitigation_summary()
            for ftype, strategies in mitigations.items():
                f.write(f"### {ftype}\n\n")
                for strategy in strategies[:5]:  # Limit to 5 per type
                    f.write(f"- {strategy}\n")
                f.write("\n")

        print(f"[✓] Markdown report generated: {output_file}")

    def create_compact_json_summary(self, output_file: str) -> None:
        """Create compact JSON summary"""
        summary = {
            'report_date': datetime.now().isoformat(),
            'contract': self.report.get('metadata', {}).get('contractName'),
            'total_findings': len(self.findings),
            'risk_level': self.report.get('scoring', {}).get('riskLevel'),
            'overall_score': self.report.get('scoring', {}).get('overallScore'),
            'severity_distribution': {
                f['severity']: sum(1 for finding in self.findings if finding['severity'] == f['severity'])
                for f in self.findings
            },
            'top_risks': [
                {
                    'id': f['id'],
                    'type': f['type'],
                    'severity': f['severity'],
                    'title': f['title'],
                    'location': f"{f['location']['file']}:{f['location']['line']}",
                    'confidence': f['confidence']['score']
                }
                for f in self.get_high_risk_findings(5)
            ]
        }

        # Remove None values and deduplicate
        summary['severity_distribution'] = {
            k: v for k, v in summary['severity_distribution'].items() if v > 0
        }

        with open(output_file, 'w') as f:
            json.dump(summary, f, indent=2)

        print(f"[✓] JSON summary generated: {output_file}")

    def print_analysis_report(self) -> None:
        """Print comprehensive analysis report"""
        self.print_header("SECURITY ANALYSIS REPORT")
        print(self.generate_overview())

        self.print_header("DISTRIBUTION ANALYSIS")
        dist = self.analyze_findings_distribution()
        print("By Severity:")
        for severity, count in sorted(dist['by_severity'].items(), key=lambda x: x[1], reverse=True):
            print(f"  {severity.upper():10} : {count:3}")

        print("\nBy Type:")
        for ftype, count in sorted(dist['by_type'].items(), key=lambda x: x[1], reverse=True):
            print(f"  {ftype:20} : {count:3}")

        print(f"\nAverage Confidence Score: {dist['avg_confidence']*100:.1f}%")

        self.print_header("HIGH-RISK FINDINGS (Top 10)")
        for i, finding in enumerate(self.get_high_risk_findings(10), 1):
            print(f"{i:2}. [{finding['severity']:8}] {finding['title'][:55]}")
            print(f"    Location: {finding['location']['file']}:{finding['location']['line']}")
            print(f"    Confidence: {finding['confidence']['score']*100:.0f}%\n")

        self.print_header("RISK ASSESSMENT")
        metrics = self.calculate_risk_metrics()
        print(f"Critical Issues: {metrics['critical_count']} ({metrics['critical_percentage']:.1f}%)")
        print(f"Highly Exploitable: {metrics['exploitable_count']} ({metrics['exploitable_percentage']:.1f}%)")

        self.print_header("MITIGATION STRATEGIES")
        mitigations = self.get_mitigation_summary()
        for ftype, strategies in mitigations.items():
            print(f"\n{ftype}:")
            for strategy in strategies[:3]:
                print(f"  • {strategy}")

        print("\n" + "="*70)


def main():
    """Main entry point"""
    if len(sys.argv) < 2:
        report_path = 'reports/ProtocolActions-report.json'
    else:
        report_path = sys.argv[1]

    if not Path(report_path).exists():
        print(f"Error: Report file not found: {report_path}")
        sys.exit(1)

    analyzer = JSONReportAnalyzer(report_path)
    analyzer.print_analysis_report()

    # Generate output files
    output_dir = Path('poc/analysis-output')
    output_dir.mkdir(parents=True, exist_ok=True)

    analyzer.export_to_markdown(str(output_dir / 'report.md'))
    analyzer.create_compact_json_summary(str(output_dir / 'summary.json'))

    print(f"\n[✓] Analysis complete! Output files in: {output_dir}")


if __name__ == '__main__':
    main()
