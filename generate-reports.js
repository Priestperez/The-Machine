const fs = require('fs');
const path = require('path');

const reportPath = 'reports/ProtocolActions-report.json';
const outputDir = 'reports/vulnerability-reports';

// Ensure output directory exists
if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
}

const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));

report.findings.forEach(finding => {
    const fileName = `${finding.id}.md`;
    const filePath = path.join(outputDir, fileName);

    let content = `# ${finding.title}\n\n`;
    content += `**ID:** ${finding.id}\n\n`;
    content += `**Type:** ${finding.type}\n\n`;
    content += `**Severity:** ${finding.severity}\n\n`;
    content += `**Description:** ${finding.description}\n\n`;
    content += `**Location:** ${finding.location.file}:${finding.location.line}\n\n`;
    content += `**Code Snippet:**\n\`\`\`solidity\n${finding.codeSnippet.code}\n\`\`\`\n\n`;
    content += `**SWC:** ${finding.swc.title} (${finding.swc.id})\n\n`;
    content += `**CWE:** ${finding.swc.cwe}\n\n`;
    content += `**Confidence:** ${finding.confidence.rating} (${finding.confidence.score})\n\n`;
    content += `**Detection Method:** ${finding.detectionMethod}\n\n`;
    content += `**Related Findings:**\n`;
    finding.relatedFindings.forEach(rf => {
        content += `- ${rf}\n`;
    });
    content += `\n`;
    content += `**AI Explanation:**\n`;
    content += `- **Summary:** ${finding.aiExplanation.summary}\n`;
    content += `- **Technical Details:** ${finding.aiExplanation.technicalDetails}\n`;
    content += `- **Impact:** ${finding.aiExplanation.impact}\n`;
    content += `- **Likelihood:** ${finding.aiExplanation.likelihood}\n`;
    content += `- **Mitigation:**\n`;
    finding.aiExplanation.mitigation.forEach(m => {
        content += `  - ${m}\n`;
    });

    fs.writeFileSync(filePath, content);
});

console.log('Vulnerability reports generated successfully.');