const vscode = require("vscode");
const assert = require("node:assert/strict");
async function until(condition, message) {
  const end = Date.now() + 12000;
  while (Date.now() < end) {
    if (condition()) return;
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error(message);
}
exports.run = async function () {
  const root = vscode.workspace.workspaceFolders[0].uri;
  const uri = vscode.Uri.joinPath(root, "index.ts");
  const claude = vscode.Uri.joinPath(root, "CLAUDE.md");
  const before = await vscode.workspace.fs.readFile(claude);
  await vscode.window.showTextDocument(await vscode.workspace.openTextDocument(uri));
  const ext = vscode.extensions.getExtension("ramivzn06.agent-parity");
  assert.ok(ext);
  await ext.activate();
  await vscode.commands.executeCommand("agentParity.inspect");
  const issues = () => vscode.languages.getDiagnostics(claude).filter((d) => d.source === "agent-parity");
  await until(
    () =>
      issues().some((i) => i.code === "INS02") &&
      vscode.languages
        .getDiagnostics()
        .flatMap(([, items]) => items)
        .some((i) => i.code === "CON01"),
    "No Agent Parity diagnostics received",
  );
  await vscode.commands.executeCommand("agentParity.verify");
  await until(
    () =>
      vscode.workspace.textDocuments.some(
        (doc) =>
          doc.uri.scheme === "output" &&
          doc.getText().includes("1/2 visibility checks passed") &&
          doc.getText().includes("MISSING"),
      ),
    "Visibility test report unavailable",
  );
  await vscode.commands.executeCommand("agentParity.preview");
  await until(
    () =>
      vscode.workspace.textDocuments.some(
        (doc) => doc.uri.scheme === "output" && doc.getText().includes("+@AGENTS.md"),
      ),
    "Preview did not render the import",
  );
  assert.deepEqual(await vscode.workspace.fs.readFile(claude), before);
  console.log("Agent Parity VS Code smoke passed");
};
