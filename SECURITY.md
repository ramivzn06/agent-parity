# Security

agent-parity reads a repository and, with `--fix`, may create a symlink or add an `@AGENTS.md` line. It does not execute repository scripts and it does not send repository contents to a network service.

## Reporting

Report a vulnerability privately through [GitHub security advisories](https://github.com/ramivzn06/agent-parity/security/advisories/new). Do not open a public issue for a vulnerability.

Include the version, the command, and a repository layout that reproduces the problem. If `--fix` writes outside the repository, or follows a symlink out of the repository, say so.

## Supported versions

| Version | Supported |
| ------- | --------- |
| 1.0.x   | yes       |
| 0.1.x   | no        |
