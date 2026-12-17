---
id: SPEC-0001
title: Demo feature
status: ready
profile: feature
files:
  - src/feature.mjs
  - tests/feature.test.mjs
---

# SPEC-0001: Demo feature

## Purpose

Keep the demo feature output stable for callers.

## User Outcome

Callers keep the existing output and receive an optional summary.

## Scope

- The feature MUST preserve existing output.
- The feature MUST NOT read outside the configured root.
- The output SHOULD include a summary when requested.

## Non-Goals

- Reading paths outside the repository.

## Acceptance Criteria

1. Existing output is preserved.
2. No path outside the configured root is read.
3. A summary appears when requested.

## Open Questions

None.

## Prompt Notes

- Requirements: preserve output, keep reads inside the root, offer a summary.
- Structure: `src/feature.mjs` and `tests/feature.test.mjs`; read `AGENTS.md`.
