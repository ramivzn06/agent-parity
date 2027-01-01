# Security

The default scan reads local project files without calling a model. Review proposed edits before using write commands. Treat reports, local Studio URLs and logs as private. The hosted Studio reads selected JSON in the browser. Review the contents before sharing a file.

Session probes can start installed clients. Custom adapters execute with your account permissions. Use only trusted commands and endpoints. Avoid running adapters from untrusted pull requests or exposing the local Studio server.

## Reporting

Report a vulnerability privately through [GitHub security advisories](https://github.com/ramivzn06/agent-parity/security/advisories/new). Do not open a public issue for a vulnerability.

Include the version, the command, and a repository layout that reproduces the problem. If `--fix` writes outside the repository, or follows a symlink out of the repository, say so.
