---
id: SPEC-0002
title: Greeting helper
status: ready
profile: feature
files:
  - src/greet.mjs
  - tests/greet.test.mjs
---

# SPEC-0002: Greeting helper

## Purpose

Return a stable greeting string for a caller name.

## Scope

- The helper MUST return `Hello, <name>!` for a non-empty name.
- The helper MUST NOT include a trailing newline.

## Acceptance Criteria

1. A non-empty name returns `Hello, <name>!`.
2. The returned string has no trailing newline.

## Open Questions

None.

## Prompt Notes

- Structure: `src/greet.mjs` and `tests/greet.test.mjs`.
