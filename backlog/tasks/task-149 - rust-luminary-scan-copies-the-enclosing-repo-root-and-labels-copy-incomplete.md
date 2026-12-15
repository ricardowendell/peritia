---
id: TASK-149
title: 'rust-luminary: scan copies the enclosing repo root and labels copy-incomplete'
status: Done
assignee: []
created_date: '2026-12-15T18:07:00Z'
updated_date: '2026-12-15T19:38:00Z'
labels:
  - v2
  - languages
  - evals
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/36
  - docs/strategy/v2/reconciliation.md
  - docs/milestones/V2.0.0.md
priority: high
type: bug
ordinal: 149000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Issue #36 (P1, portfolio M0): the Rust scan copies only the target directory, so a crate that embeds a file above its cargo root fails to compile in the copy. Fix the copy boundary (enclosing repo root or explicit --root), keep the original tree untouched, label unreadable files copy-incomplete rather than compile, and add an above-root embed fixture plus deterministic tests. Keep existing fixtures/cases unchanged and do not touch the eval harness. Record scan phase timings/copied bytes/commands and distinguish incomplete copy from genuine compiler error.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Scanning a workspace whose member embeds a file above its cargo root reports no compile error and no couldn't read; result is from the enclosing repo root or explicit --root with bounded scope.
- [ ] #2 Original tree is untouched (tree hash identical, git status clean, no target/ or Cargo.lock under checkout); symlinked/outside-repo targets keep prior behavior.
- [ ] #3 Unreadable files are named copy-incomplete findings, not compile; compile/clippy/fmt/test-build remain separate and never imply tests passed.
- [ ] #4 Above-root fixture and deterministic tests pass; existing fixtures and cases are unchanged and eval.mjs is untouched.
<!-- AC:END -->
