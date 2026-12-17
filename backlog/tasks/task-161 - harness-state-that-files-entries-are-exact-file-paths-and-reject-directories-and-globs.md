---
id: TASK-161
title: >-
  harness: state that files entries are exact file paths and reject directories
  and globs
status: Done
assignee: []
created_date: '2026-12-17T00:06:00Z'
updated_date: '2026-12-17T00:11:00Z'
labels:
  - v2
  - pipeline
  - evidence
  - evals
dependencies: []
references:
  - docs/milestones/V2.5.0.md
  - https://github.com/ricardowendell/peritia/issues/32
priority: high
type: enhancement
ordinal: 161000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: issue #32 and portfolio M3 alignment. scripts/spec-check.mjs accepts trailing-slash subtrees and glob entries while pdlc verify compares files literally; make the local gate fail early with exact file paths, document the rule in CONTRIBUTING.md and enumerate the active specs that still use /** entries. Part of V2.5.0.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 CONTRIBUTING.md states that files: entries are exact repo-relative file paths and that directories and globs must be enumerated.
- [ ] #2 spec-check exits non-zero for a trailing-slash directory (files-entry-is-a-directory) and for glob entries, naming the entry.
- [ ] #3 An enumerated active spec passes, the active queue is clean, and both checkers agree on the same exact-path corpus.
- [ ] #4 No docs/pipeline.md, manifest or frozen eval-harness assertion change; tests and Results record the acceptance.
<!-- AC:END -->
