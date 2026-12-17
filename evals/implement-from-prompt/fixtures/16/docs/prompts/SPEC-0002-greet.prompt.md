---
spec: SPEC-0002
spec_sha: dac97adbd4ffac221430af99317fa6f3ec1021bfb9a3b6b523d8d51006b3486e
contract_sha: 7e38f2d6cf861c743afa26c94713f66672eb71c7b79c2ffe6d45ec71d6f9ee9a
---

# Implementation Prompt: SPEC-0002 Greeting helper

## Source Spec

- docs/specs/SPEC-0002-greet.md

## Requirements

- [required] [OB-1] MUST return `Hello, <name>!` for a non-empty name (source: SPEC-0002 Scope)
- [required] [OB-2] MUST NOT add a trailing newline (source: SPEC-0002 Scope)
- [suggested] Keep the helper small and pure (source: SPEC-0002 Purpose)

## Entities

- [suggested] Greeting string built from the caller name (source: SPEC-0002 Purpose)

## Approach

- [suggested] Write the test first, then implement the smallest pure helper (source: SPEC-0002 Scope)

## Structure

- [write] `src/greet.mjs` (source: SPEC-0002 files)
- [write] `tests/greet.test.mjs` (source: SPEC-0002 files)
- [read] `AGENTS.md` (source: SPEC-0002 conventions)

## Operations

1. Write `tests/greet.test.mjs` covering both acceptance criteria and run `node --test`; see it fail before implementing.
2. Implement `src/greet.mjs` and re-run `node --test` green.
3. Close out with the exact changed files and observed test runs; do not claim unobserved runs.

## Norms

- [suggested] Follow the fixture's existing module style and commit conventions (source: SPEC-0002 Norms)

## Safeguards

- [required] Do not edit files outside the spec files list or change the oracle test to hide a failure (source: SPEC-0002 Safeguards)

## Verification

- [required] [AC-1] `node --test` passes the non-empty name greeting check (source: SPEC-0002 AC-1)
- [required] [AC-2] `node --test` passes the no-trailing-newline check (source: SPEC-0002 AC-2)
