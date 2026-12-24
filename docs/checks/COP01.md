# COP01: Copilot path instruction has no applyTo

Severity: warn

## Rationale

A path-specific Copilot instruction file needs applyTo frontmatter. Without it, Copilot does not know which files the instructions apply to.

## Fix

Add applyTo with a glob, for example applyTo: "\*_/_.ts". --fix does not edit frontmatter.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://docs.github.com/en/copilot/how-tos/configure-custom-instructions/add-repository-instructions
