const vscode = require('vscode');

let purgCore;

async function getPurgCore() {
    if (!purgCore) {
        purgCore = await import('purg');
    }
    return purgCore;
}

function requireTrustedWorkspace() {
    if (vscode.workspace.isTrusted) {
        return true;
    }

    vscode.window.showWarningMessage(
        'Purg requires Workspace Trust before it can format files.',
    );
    return false;
}

function formatLanguage(languageId) {
    switch (languageId) {
        case 'javascript':
        case 'javascriptreact':
            return 'javascript';
        case 'typescript':
        case 'typescriptreact':
            return 'typescript';
        case 'json':
        case 'jsonc':
            return 'json';
        case 'c':
        case 'cpp':
            return 'c++';
        default:
            return languageId;
    }
}

function fullDocumentRange(document) {
    const lastLine = document.lineAt(document.lineCount - 1);
    return new vscode.Range(
        new vscode.Position(0, 0),
        new vscode.Position(lastLine.lineNumber, lastLine.text.length),
    );
}

function formatErrors(errors) {
    return errors
        .map((error) => error.file ? `${error.file}: ${error.message}` : error.message)
        .join('\n');
}

async function formatCurrentDocument() {
    if (!requireTrustedWorkspace()) {
        return;
    }

    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        vscode.window.showWarningMessage('Open a supported file before running Purg.');
        return;
    }

    const document = editor.document;
    const { formatCode } = await getPurgCore();
    const result = await formatCode(document.getText(), {
        language: formatLanguage(document.languageId),
    });

    if (result.errors.length) {
        vscode.window.showErrorMessage(`Purg could not format this file:\n${formatErrors(result.errors)}`);
        return;
    }

    if (!result.changed) {
        vscode.window.showInformationMessage('Purg found no changes.');
        return;
    }

    const edit = new vscode.WorkspaceEdit();
    edit.replace(document.uri, fullDocumentRange(document), result.code);
    const applied = await vscode.workspace.applyEdit(edit);
    if (!applied) {
        vscode.window.showErrorMessage('Purg could not apply the formatting changes.');
        return;
    }

    vscode.window.showInformationMessage('Purg formatted the current file.');
}

async function selectFolder(commandArgument) {
    if (commandArgument instanceof vscode.Uri && commandArgument.scheme === 'file') {
        return commandArgument;
    }

    const selected = await vscode.window.showOpenDialog({
        canSelectFiles: false,
        canSelectFolders: true,
        canSelectMany: false,
        openLabel: 'Select Folder',
    });
    return selected?.[0];
}

async function getFolderChanges(folder, dryRun) {
    const { formatProject } = await getPurgCore();
    return formatProject(folder.fsPath, { dryRun });
}

async function formatFolder(commandArgument) {
    if (!requireTrustedWorkspace()) {
        return;
    }

    const folder = await selectFolder(commandArgument);
    if (!folder) {
        return;
    }

    const result = await getFolderChanges(folder, true);
    if (result.errors.length && result.changes.length === 0) {
        vscode.window.showErrorMessage(`Purg could not format the folder:\n${formatErrors(result.errors)}`);
        return;
    }

    if (result.changes.length === 0) {
        vscode.window.showInformationMessage('Purg found no changes in the selected folder.');
        return;
    }

    const edit = new vscode.WorkspaceEdit();
    const documents = [];
    for (const change of result.changes) {
        const uri = vscode.Uri.joinPath(folder, change.file);
        const document = await vscode.workspace.openTextDocument(uri);
        edit.replace(
            uri,
            fullDocumentRange(document),
            change.after,
        );
        documents.push(document);
    }

    const applied = await vscode.workspace.applyEdit(edit);
    if (!applied) {
        vscode.window.showErrorMessage('Purg could not apply the folder formatting changes.');
        return;
    }

    const saved = await Promise.all(documents.map((document) => document.save()));
    if (saved.some((resultSaved) => !resultSaved)) {
        vscode.window.showWarningMessage(
            'Purg applied some folder changes, but VS Code could not save every file.',
        );
        return;
    }

    if (result.errors.length) {
        vscode.window.showWarningMessage(
            `Purg formatted ${result.changes.length} file(s), but skipped some files:\n${formatErrors(result.errors)}`,
        );
        return;
    }

    vscode.window.showInformationMessage(
        `Purg formatted ${result.changes.length} file(s). Use Undo to revert the changes.`,
    );
}

async function previewFolder(commandArgument) {
    if (!requireTrustedWorkspace()) {
        return;
    }

    const folder = await selectFolder(commandArgument);
    if (!folder) {
        return;
    }

    const result = await getFolderChanges(folder, true);
    if (result.errors.length && result.changes.length === 0) {
        vscode.window.showErrorMessage(`Purg could not preview the folder:\n${formatErrors(result.errors)}`);
        return;
    }

    if (result.changes.length === 0) {
        vscode.window.showInformationMessage('Purg found no changes in the selected folder.');
        return;
    }

    const changes = await vscode.window.showQuickPick(
        result.changes.map((change) => ({
            label: change.file,
            description: 'Changes available',
            change,
        })),
        {
            canPickMany: false,
            placeHolder: 'Select a file to preview Purg changes',
        },
    );
    if (!changes) {
        return;
    }

    const beforeDocument = await vscode.workspace.openTextDocument({
        content: changes.change.before,
    });
    const afterDocument = await vscode.workspace.openTextDocument({
        content: changes.change.after,
    });
    await vscode.commands.executeCommand(
        'vscode.diff',
        beforeDocument.uri,
        afterDocument.uri,
        `Purg preview: ${changes.change.file}`,
    );

    if (result.errors.length) {
        vscode.window.showWarningMessage(
            `Purg could not inspect every file:\n${formatErrors(result.errors)}`,
        );
    }
}

function activate(context) {
    context.subscriptions.push(
        vscode.commands.registerCommand('purg.purg', async () => {
            try {
                await formatCurrentDocument();
            } catch (error) {
                vscode.window.showErrorMessage(`Purg failed: ${error instanceof Error ? error.message : String(error)}`);
            }
        }),
        vscode.commands.registerCommand('purg.formatFolder', async (argument) => {
            try {
                await formatFolder(argument);
            } catch (error) {
                vscode.window.showErrorMessage(`Purg failed: ${error instanceof Error ? error.message : String(error)}`);
            }
        }),
        vscode.commands.registerCommand('purg.previewFolder', async (argument) => {
            try {
                await previewFolder(argument);
            } catch (error) {
                vscode.window.showErrorMessage(`Purg failed: ${error instanceof Error ? error.message : String(error)}`);
            }
        }),
    );
}

function deactivate() {}

module.exports = {
    activate,
    deactivate,
};
