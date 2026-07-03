import * as vscode from 'vscode';
import { AnalysisOrchestrator } from '../src/orchestrator';
import { AnalyzerConfig } from '../src/types';

let outputChannel: vscode.OutputChannel;

export function activate(context: vscode.ExtensionContext) {
    outputChannel = vscode.window.createOutputChannel('The-Machine');
    console.log('The-Machine extension is now active');

    let analyzeCommand = vscode.commands.registerCommand('theMachine.analyze', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showErrorMessage('Open a Solidity (.sol) file first');
            return;
        }

        const document = editor.document;
        if (document.languageId !== 'solidity' && !document.fileName.endsWith('.sol')) {
            vscode.window.showErrorMessage('File is not a Solidity contract');
            return;
        }

        const filePath = document.fileName;
        const contractName = filePath.split('/').pop()?.replace('.sol','') || 'Contract';

        outputChannel.show(true);
        outputChannel.appendLine(`Analyzing ${filePath}...`);

        const config: AnalyzerConfig = {
            enableAI: true,
            aiProvider: 'local',
            detectionMethods: ['reentrancy','access-control','unchecked-call','integer-overflow','delegatecall','timestamp','frontrunning'],
            scoringWeights: {
                vulnerabilityScore: 0.6,
                codeComplexity: 0.2,
                bestPractices: 0.2
            },
            exploitSimulationEnabled: true,
            learningEnabled: false
        };

        const orchestrator = new AnalysisOrchestrator(config);
        try {
            const report = await orchestrator.analyzeContract(filePath, contractName);
            outputChannel.appendLine(`Found ${report.findings.length} vulnerabilities`);
            vscode.window.showInformationMessage(`Analysis complete: ${report.findings.length} findings`);
        } catch (err) {
            outputChannel.appendLine('Error: ' + err);
            vscode.window.showErrorMessage('Analysis failed. See output channel for details.');
        }
    });

    let showDashboard = vscode.commands.registerCommand('theMachine.showDashboard', () => {
        const panel = vscode.window.createWebviewPanel(
            'theMachineDashboard',
            'The-Machine Dashboard',
            vscode.ViewColumn.One,
            {
                enableScripts: true
            }
        );

        // load local html (simplified path)
        const htmlPath = vscode.Uri.file(
            context.extensionPath + '/../../ui/web/index.html'
        );
        panel.webview.html = `<iframe src="${htmlPath}" style="width:100%;height:100%;border:none"></iframe>`;
    });

    context.subscriptions.push(analyzeCommand, showDashboard, outputChannel);
}

export function deactivate() {}