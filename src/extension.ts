import * as vscode from 'vscode';

export function activate(context: vscode.ExtensionContext) {
	console.log('Quick Fix Search extension is now active');

	const disposable = vscode.commands.registerCommand('quickfix-search.searchQuickFix', async () => {
		await searchQuickFix();
	});

	context.subscriptions.push(disposable);
}

async function searchQuickFix() {
	const editor = vscode.window.activeTextEditor;
	
	if (!editor) {
		vscode.window.showErrorMessage('No active editor found');
		return;
	}

	const document = editor.document;
	const position = editor.selection.active;
	const range = new vscode.Range(position, position);

	try {
		// Fetch all available code actions at the current position
		const codeActions = await vscode.commands.executeCommand<vscode.CodeAction[]>(
			'vscode.executeCodeActionProvider',
			document.uri,
			range
		);

		if (!codeActions || codeActions.length === 0) {
			vscode.window.showInformationMessage('No code actions available at this position');
			return;
		}

		// Create QuickPick interface
		const quickPick = vscode.window.createQuickPick<CodeActionQuickPickItem>();
		quickPick.placeholder = 'Type to search code actions...';

		// Store all code actions for filtering (compact mode - title only)
		const allItems = codeActions.map(action => ({
			label: action.title,
			codeAction: action
		}));

		quickPick.items = allItems;

		// Handle selection
		quickPick.onDidAccept(() => {
			const selectedItem = quickPick.selectedItems[0];
			if (selectedItem) {
				executeCodeAction(selectedItem.codeAction);
			}
			quickPick.hide();
		});

		// Handle dismissal
		quickPick.onDidHide(() => {
			quickPick.dispose();
		});

		quickPick.show();

	} catch (error) {
		vscode.window.showErrorMessage(`Error fetching code actions: ${error}`);
	}
}

async function executeCodeAction(codeAction: vscode.CodeAction) {
	if (codeAction.edit) {
		// Apply workspace edit
		await vscode.workspace.applyEdit(codeAction.edit);
	}
	
	if (codeAction.command) {
		// Execute command
		await vscode.commands.executeCommand(
			codeAction.command.command,
			...(codeAction.command.arguments || [])
		);
	}
}

interface CodeActionQuickPickItem extends vscode.QuickPickItem {
	codeAction: vscode.CodeAction;
}

export function deactivate() {}
