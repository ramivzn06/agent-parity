# Agent Parity for VS Code

Open a saved file and run **Agent Parity: Inspect Current File** from the Command Palette. The Explorer panel shows what each coding agent is likely to read for that file. Expand an agent, hover for the reason or select a source to jump to the file.

- **Loaded** means the project rules match the file according to the static analysis.
- **Possible** means activation depends on context or a condition the analyzer cannot resolve.
- **Skipped** explains which sources do not apply.

**Project findings** includes repository-wide conflicts and appears in Problems when the source exists. Save your changes to refresh the view. Select **Preview Repository Fixes** in the panel toolbar to inspect suggested changes in Output. The extension never applies edits. Use the CLI's `agent-parity doctor` in your project to review and apply changes separately.

This extension runs only in trusted local workspace folders. It reads saved files using the bundled engine in a background worker. It needs no API key or global CLI installation. It never invokes a coding agent. An agent's actual behavior can differ from the prediction.

## Installation

In VS Code 1.100 or newer, run **Extensions: Install from VSIX…** and select `agent-parity-2.0.0.vsix`. Open a project folder. Use **Refresh Analysis** to pick up changes made outside the editor.

## Development

From the repository root, build the CLI with `npm ci && npm run build`. From `vscode/`, run `npm test` and `npm run package` on Node 22 or newer. Packaging uses the pinned VSCE CLI and copies the built JavaScript into a temporary directory.

For the optional extension-host test, use Node 24.5+ with `unzip` available. After packaging, `npm run test:editor` downloads VS Code and opens the unpacked VSIX in an isolated profile with a disposable project. It checks the diagnostics and fix preview and confirms that the saved file stays unchanged.
