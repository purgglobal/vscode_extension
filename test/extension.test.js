const assert = require('assert');
const fs = require('fs/promises');
const os = require('os');
const path = require('path');
const vscode = require('vscode');

async function waitFor(predicate, timeout = 5000) {
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
        if (await predicate()) {
            return;
        }
        await new Promise((resolve) => setTimeout(resolve, 50));
    }
    throw new Error('Timed out waiting for condition');
}

suite('Purg extension', () => {
    let temporaryDirectory;

    suiteSetup(async () => {
        temporaryDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'purg-vscode-'));
        const extension = vscode.extensions.getExtension('purg.purg');
        assert.ok(extension, 'Purg development extension was not discovered');
        await extension.activate();
    });

    suiteTeardown(async () => {
        await vscode.commands.executeCommand('workbench.action.closeAllEditors');
        await fs.rm(temporaryDirectory, { recursive: true, force: true }).catch(() => {});
    });

    test('registers the existing and folder commands', async () => {
        const commands = await vscode.commands.getCommands(true);
        assert.ok(commands.includes('purg.purg'));
        assert.ok(commands.includes('purg.formatFolder'));
        assert.ok(commands.includes('purg.previewFolder'));
    });

    test('formats the current file and remains undoable', async () => {
        const uri = vscode.Uri.file(path.join(temporaryDirectory, 'current.js'));
        const original = 'const answer=42;\n';
        await fs.writeFile(uri.fsPath, original, 'utf8');

        const document = await vscode.workspace.openTextDocument(uri);
        await vscode.window.showTextDocument(document);
        await vscode.commands.executeCommand('purg.purg');

        await waitFor(() => document.getText().includes('const answer = 42'));
        assert.notStrictEqual(document.getText(), original);

        await vscode.commands.executeCommand('undo');
        await waitFor(() => document.getText() === original);
        assert.strictEqual(document.getText(), original);
    });

    test('formats a folder from the public core API and remains undoable', async () => {
        const folder = vscode.Uri.file(path.join(temporaryDirectory, 'folder'));
        const file = vscode.Uri.joinPath(folder, 'sample.js');
        const original = 'const folderAnswer=7;\n';
        await fs.mkdir(folder.fsPath, { recursive: true });
        await fs.writeFile(file.fsPath, original, 'utf8');

        await vscode.commands.executeCommand('purg.formatFolder', folder);
        await waitFor(async () => (await fs.readFile(file.fsPath, 'utf8')).includes('const folderAnswer = 7'));

        const document = await vscode.workspace.openTextDocument(file);
        await vscode.window.showTextDocument(document);
        await vscode.commands.executeCommand('undo');
        await waitFor(() => document.getText() === original);
        await document.save();
        assert.strictEqual(await fs.readFile(file.fsPath, 'utf8'), original);
    });
});
