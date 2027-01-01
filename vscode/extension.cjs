const vscode = require("vscode");
const { Worker } = require("node:worker_threads");
const fs = require("node:fs");
const path = require("node:path");

function activate(context) {
  if (!vscode.workspace.isTrusted) return;
  const changes = new vscode.EventEmitter();
  const problems = vscode.languages.createDiagnosticCollection("agent-parity");
  const output = vscode.window.createOutputChannel("Agent Parity");
  let nodes = [],
    timer,
    worker,
    revision = 0;
  const view = vscode.window.createTreeView("agentParity.inspector", {
    treeDataProvider: {
      onDidChangeTreeData: changes.event,
      getTreeItem: (item) => item,
      getChildren: (item) => (item ? item.children : nodes),
    },
  });
  const register = (name, action) =>
    context.subscriptions.push(vscode.commands.registerCommand("agentParity." + name, action));
  function update(items = [], message) {
    nodes = items;
    view.message = message;
    changes.fire(undefined);
  }
  function stop() {
    revision++;
    clearTimeout(timer);
    worker?.terminate();
    worker = undefined;
    problems.clear();
  }
  function target() {
    const uri = vscode.window.activeTextEditor?.document.uri;
    if (!uri || uri.scheme !== "file" || !vscode.workspace.isTrusted) return;
    const folder = vscode.workspace.getWorkspaceFolder(uri);
    if (folder) return { root: folder.uri.fsPath, file: uri.fsPath };
  }
  function localUri(root, relative) {
    const file = path.resolve(root, relative);
    const rel = path.relative(fs.realpathSync(root), fs.realpathSync(file));
    if (path.isAbsolute(rel) || rel.split(path.sep)[0] === ".." || !fs.statSync(file).isFile())
      throw new Error("Outside the workspace or missing");
    return vscode.Uri.file(file);
  }
  function item(label, icon, description, tooltip, children) {
    const result = new vscode.TreeItem(
      label,
      children?.length ? vscode.TreeItemCollapsibleState.Collapsed : vscode.TreeItemCollapsibleState.None,
    );
    result.iconPath = new vscode.ThemeIcon(icon);
    result.description = description;
    result.tooltip = tooltip;
    result.accessibilityInformation = { label: [label, description, tooltip].filter(Boolean).join(". ") };
    result.children = children || [];
    return result;
  }
  function fileItem(root, file, line, icon, label, description, detail) {
    const leaf = item(label, icon, description, detail);
    leaf.command = { command: "agentParity.open", title: "Go to source", arguments: [root, file, line] };
    return leaf;
  }
  function action(label, icon, command, detail) {
    const row = item(label, icon, undefined, detail);
    row.command = { command: "agentParity." + command, title: label };
    return row;
  }
  function render(root, { trace, issues }) {
    view.description = path.basename(trace.file);
    const rows = [];
    const diagnostics = new Map();
    const seen = new Map();
    const priority = { error: 0, warn: 1, info: 2 };
    issues.sort((a, b) => priority[a.severity] - priority[b.severity]);
    for (const issue of issues) {
      const { id, file, line = 1, message, severity, preview } = issue;
      const icon = severity === "warn" ? "warning" : severity;
      const row = fileItem(
        root,
        file,
        line,
        icon,
        severity.toUpperCase() + " · " + id + " · " + message,
        file + ":" + line,
        message + (preview ? "\nPreview available from the view title." : ""),
      );
      rows.push(row);
      try {
        if (!seen.has(file)) seen.set(file, localUri(root, file));
        const uri = seen.get(file);
        if (!diagnostics.has(uri)) diagnostics.set(uri, []);
        const idx = Math.max(0, line - 1);
        const diagnostic = new vscode.Diagnostic(
          new vscode.Range(idx, 0, idx, 1),
          message,
          severity === "error"
            ? vscode.DiagnosticSeverity.Error
            : severity === "warn"
              ? vscode.DiagnosticSeverity.Warning
              : vscode.DiagnosticSeverity.Information,
        );
        diagnostic.code = id;
        diagnostic.source = "agent-parity";
        diagnostics.get(uri).push(diagnostic);
      } catch {
        /* Missing files remain in the tree. */
      }
    }
    problems.set([...diagnostics]);
    const result = [];
    const matched = trace.agents.filter((agent) => agent.entries.some((entry) => entry.status === "loaded")).length;
    const total = trace.agents.length;
    const possible = trace.agents.filter((agent) => agent.entries.some((entry) => entry.status === "uncertain")).length;
    const hint =
      matched === 0
        ? "No confirmed match. Expand an agent to check its sources."
        : "Expand an agent to see its sources.";
    const description =
      matched +
      " of " +
      total +
      " agents match at least one source." +
      (possible ? " " + possible + " with conditional sources." : "");
    if (issues.some((issue) => issue.preview))
      result.push(
        action("Preview fixes", "diff", "preview", "Review suggested changes in Output. No files are edited."),
      );
    if (fs.existsSync(path.join(root, "agent-parity.tests.json")))
      result.push(
        action("Run visibility tests", "beaker", "verify", "Check the project’s required and forbidden sources."),
      );
    if (rows.length) {
      const group = item(
        "Project findings",
        "issues",
        String(rows.length),
        "All findings for this workspace folder",
        rows,
      );
      if (rows.length <= 3) group.collapsibleState = vscode.TreeItemCollapsibleState.Expanded;
      result.push(group);
    }
    for (const agent of trace.agents) {
      const count = (state) => agent.entries.filter((e) => e.status === state).length;
      const uncertain = count("uncertain");
      const summary = [
        count("loaded") + " matched",
        uncertain && uncertain + " possible",
        count("skipped") && count("skipped") + " skipped",
      ]
        .filter(Boolean)
        .join(" · ");
      const children = agent.entries.map((entry) =>
        fileItem(
          root,
          entry.path,
          1,
          { loaded: "check", skipped: "circle-slash", uncertain: "question" }[entry.status],
          entry.path,
          { loaded: "Matched", skipped: "Skipped", uncertain: "Possible" }[entry.status],
          entry.reason,
        ),
      );
      result.push(
        item(
          agent.label,
          uncertain ? "question" : count("loaded") ? "files" : "circle-outline",
          summary,
          trace.file + "\n" + summary,
          children,
        ),
      );
    }
    update(result, description + " " + hint + " Static estimate from saved files.");
  }
  function run(preview = false, verify = false) {
    stop();
    const current = target();
    view.description = undefined;
    if (!current) {
      const info = "Open a saved file in a trusted, local workspace folder.";
      if (preview || verify) vscode.window.showInformationMessage(info);
      update([], info);
      return;
    }
    const token = revision;
    update([], "Checking saved project files…");
    const fail = (err) => {
      if (token !== revision) return;
      update([], err.message + "\nCorrect the problem and select Refresh.");
      if (preview || verify) vscode.window.showErrorMessage(err.message);
    };
    try {
      worker = new Worker(path.join(__dirname, "analyze.mjs"), { workerData: { ...current, preview, verify } });
      worker.once("error", fail);
      worker.once("message", (result) => {
        if (token !== revision) return;
        worker = undefined;
        if (result.error) return fail(new Error(result.error));
        if (verify) {
          output.clear();
          output.appendLine("Visibility tests · " + current.root);
          output.appendLine(result.verification);
          output.show(true);
          if (view.visible) run();
          return;
        }
        if (preview) {
          output.clear();
          output.appendLine("Preview only · " + current.root);
          output.appendLine(result.diff);
          output.appendLine(
            "No files changed. Run agent-parity doctor --write from the project root to review and confirm repairs.",
          );
          output.show(true);
          if (view.visible) run();
          return;
        }
        render(current.root, result);
      });
    } catch (err) {
      fail(err);
    }
  }
  function schedule() {
    stop();
    if (view.visible) timer = setTimeout(() => run(), 350);
  }
  register("open", async (root, file, line) => {
    if (!vscode.workspace.isTrusted || !vscode.workspace.workspaceFolders?.some((folder) => folder.uri.fsPath === root))
      return;
    try {
      const uri = localUri(root, file);
      const idx = Math.max(0, (line || 1) - 1);
      await vscode.window.showTextDocument(uri, { selection: new vscode.Range(idx, 0, idx, 0) });
    } catch {
      vscode.window.showWarningMessage("This source is missing or outside the workspace folder.");
    }
  });
  register("inspect", async () => {
    await vscode.commands.executeCommand("agentParity.inspector.focus");
    run();
  });
  register("refresh", () => run());
  register("verify", () => run(false, true));
  register("preview", () => run(true));
  context.subscriptions.push(
    view,
    changes,
    problems,
    output,
    { dispose: stop },
    view.onDidChangeVisibility(schedule),
    vscode.window.onDidChangeActiveTextEditor(schedule),
    vscode.workspace.onDidSaveTextDocument(schedule),
    vscode.workspace.onDidChangeWorkspaceFolders(schedule),
    vscode.workspace.onDidRenameFiles(schedule),
    vscode.workspace.onDidDeleteFiles(schedule),
    vscode.workspace.onDidCreateFiles(schedule),
  );
  if (view.visible) schedule();
}
module.exports = { activate };
