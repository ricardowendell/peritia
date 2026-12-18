---
id: TASK-198
title: >-
  review: harden collector exact paths, read failures, fingerprints and effect
  boundaries
status: Done
assignee: []
created_date: '2026-12-18T00:21:00Z'
updated_date: '2026-12-18T01:54:00Z'
labels:
  - v2
  - evidence
  - review
  - hardening
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/107
  - https://github.com/ricardowendell/peritia/issues/106
  - docs/glossary.md
  - docs/evals/review-packet-collector.md
priority: high
type: feature
ordinal: 198000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #107 P0/P1 evidence integrity (I4), split into SPEC-0175. Harden review-collector exact Git/NUL path handling (whitespace, Unicode/newline, locale-independent ordering), fail-closed lstat/read error distinctions, subject/submodule/symlink/ignored/config/environment semantics with conservative closure, realpath cwd containment, bounded command/time/output behavior, explicit effect classes/authorized commands, documentation that before/after snapshots are not a sandbox, persistent/ignored/change-restore mutation tests, subprocess failure tests and hashing latency/bytes evidence without unsafe optimization. Spec: SPEC-0175.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 SPEC-0175 is implemented, independently reviewed/approved, declared gates/tests pass, and only its declared files change.
<!-- AC:END -->
