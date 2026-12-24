# COP01

Date verified: 2026-12-24

This page is the provenance record for finding `COP01`. The shorter check page is [docs/checks/COP01.md](../checks/COP01.md).

Severity: warn

## Rationale

A path-specific Copilot instruction file needs applyTo frontmatter. Without it, Copilot does not know which files the instructions apply to.

## Fix

Add applyTo with a glob, for example applyTo: "\*_/_.ts". --fix does not edit frontmatter.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://docs.github.com/en/copilot/how-tos/configure-custom-instructions/add-repository-instructions

## Examples

- A repository that matches the rationale above produces `COP01`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://docs.github.com/en/copilot/how-tos/configure-custom-instructions/add-repository-instructions

Checked against the official vendor documentation on 2026-12-24.
