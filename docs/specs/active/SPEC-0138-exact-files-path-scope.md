---
id: SPEC-0138
title: Spec files entries are exact file paths and the gate rejects directories and globs
status: implemented
priority: high
task: TASK-161
milestone: V2.5.0
capabilities:
  - pipeline
  - evals
created_at: 2026-12-16
updated_at: 2026-12-16
source_docs:
  - backlog/tasks/task-161 - harness-state-that-files-entries-are-exact-file-paths-and-reject-directories-and-globs.md
  - https://github.com/ricardowendell/peritia/issues/32
  - docs/milestones/V2.5.0.md
  - docs/strategy/v2/reconciliation.md
  - docs/glossary.md
  - docs/decisions/ADR-0005-spec-contracts-are-provenance-bound-projections.md
related_decisions:
  - ADR-0005
depends_on: []
blocks: []
files:
  - CONTRIBUTING.md
  - docs/evals/spec-scope.md
  - scripts/lib/evals/speccheck.mjs
  - scripts/lib/evals/speccheck.test.mjs
  - scripts/spec-check.mjs
  - docs/specs/active/SPEC-0124-offline-semantic-decision-extension.md
  - docs/specs/active/SPEC-0125-typed-readiness-evaluator-spike.md
  - docs/specs/active/SPEC-0126-review-packet-gate.md
  - docs/specs/active/SPEC-0138-exact-files-path-scope.md
tests:
  - node --test scripts/lib/evals/speccheck.test.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0138-exact-files-path-scope.md
  - node scripts/eval.mjs check --root skills
  - node scripts/check-sensor-parity.mjs
---

# SPEC-0138: Spec files entries are exact file paths and the gate rejects directories and globs

> **M3 first slice (issue #32).** Groomed 2026-12-16 under active horizon
> `V2.5.0` (capabilities `pipeline`, `evals`). A stricter validation of an
> existing field, not a new assertion kind or eval-harness command; the queue is
> migrated to exact paths.

## Purpose

`scripts/spec-check.mjs` currently accepts a trailing-slash entry as a subtree
and does not reject glob entries, while pdlc verify compares `files:` entries
literally. A spec can therefore pass local checks and fail only after
implementation. The active queue also still contains three `files:` glob entries
from earlier specs. This slice makes the local gate and CONTRIBUTING state one
exact-path rule and enumerates the existing entries so both checkers agree.

## Scope

- **F0 — exact-path validation.** In `scripts/lib/evals/speccheck.mjs`:
  - stop treating trailing-slash entries as subtrees; match only exact declared
    paths against the diff;
  - report every trailing-slash entry as an error with rule
    `files-entry-is-a-directory`, naming the entry and saying directories must
    be enumerated;
  - report every entry containing glob metacharacters (`*`, `?`, `[` or `]`)
    as an error with rule `files-entry-is-a-glob`, naming the entry;
  - keep exact-path matching, untouched-declared warnings, undeclared-touched
    errors, `files-empty`, task/dependency and Results status checks unchanged;
  - update the module comment and CLI usage to describe exact file paths.
- **F1 — documentation and queue migration.** Add a short `files:` rule to
  `CONTRIBUTING.md` stating entries are exact repo-relative file paths and
  directories/globs must be enumerated, with the two rule codes. Enumerate the
  existing `/**` entries in `SPEC-0124`, `SPEC-0125` and `SPEC-0126` to the
  actual files under those directories; do not change their behavior, Results
  or historical evidence.
- **F2 — tests and evidence.** Update `scripts/lib/evals/speccheck.test.mjs`:
  remove subtree-acceptance expectations, prove directory and glob rejection
  (including without `--base`), exact-path drift still fails, and run the CLI
  over every spec in `docs/specs/active/` to prove the active queue is clean.
  Add `docs/evals/spec-scope.md` with pinned commands/results, the migrated
  corpus and the freeze note (no new assertion kind, command, manifest or
  pipeline change).

**Blast radius.** One pure spec checker and its tests, one documentation rule,
three active-spec file lists, one new spec and one short evidence doc. No
`docs/pipeline.md`, manifest, eval-harness assertion, pdlc or skill change.

## Non-Goals

- Expanding globs automatically, inferring directories without trailing slash,
  or adding a new validation command/assertion kind.
- Changing `docs/pipeline.md`, milestone manifests, the frozen eval harness,
  pdlc or the review gate.
- Rewriting historical specs, Results or evidence outside the three active
  `files:` lists.
- Paid draws or behavioral claims.

## Flow

1. Implement exact-entry validation and rule codes in `speccheck.mjs`.
2. Update tests and CLI usage; update CONTRIBUTING.
3. Enumerate the active queue's three glob entries; verify all active specs pass.
4. Record evidence, run gates, spec Results, review and merge.

## Acceptance Criteria

1. `CONTRIBUTING.md` states that `files:` entries are exact repo-relative file
   paths and that directories and globs must be enumerated, naming the
   `files-entry-is-a-directory` and `files-entry-is-a-glob` errors.
2. `checkSpec`/`spec-check` exit non-zero for trailing-slash entries
   (`files-entry-is-a-directory`) and glob entries (`files-entry-is-a-glob`),
   naming the offending entry, including when no `--base` diff is supplied;
   exact paths still match the diff exactly and produce untouched-declared
   warnings and undeclared-touched errors as before.
3. `SPEC-0124`, `SPEC-0125` and `SPEC-0126` enumerate their files; every spec in
   `docs/specs/active/` passes `spec-check` without directory/glob findings; the
   test suite proves the rejection and exact-path cases.
4. `docs/evals/spec-scope.md` records the commands, exact test counts, migrated
   corpus and limitations. No `docs/pipeline.md`, manifest, frozen assertion
   kind/command or historical Results change occurs.

## Open Questions

None.

## Prompt Notes

- Requirements: enforce exact file paths, migrate the three active glob entries,
  document the convention and prove the queue is clean.
- Entities: `files:` entry, exact path, directory entry, glob entry.
- Approach: adjust `checkSpec` first, then tests/docs/queue migration.
- Structure: `scripts/lib/evals/speccheck.mjs`, its test file, CONTRIBUTING,
  three active specs, new evidence doc.
- Operations: test directory/glob rejection red first; implement; migrate queue;
  run all gates; record Results.
- Norms: pure function/no new dependency; existing finding shape
  `{level, rule, message, file}`; Conventional Commits.
- Safeguards: do not change unrelated checks; do not touch pipeline/manifests/
  harness; do not add glob expansion; do not rewrite historical outcomes.
- Tests: directory error, glob error, exact equality, queue CLI check.

## Results

Implemented 2026-12-16 with no paid draws. `checkSpec` now treats `files:` as
exact repo-relative paths, reports trailing-slash entries with
`files-entry-is-a-directory` and glob entries (`*`, `?`, `[`, `]`) with
`files-entry-is-a-glob` (including without a diff), matches only exact declared
paths against the diff, and leaves untouched/undeclared/task/dependency/status
rules unchanged. Updated the module comment and CLI usage, added the
`CONTRIBUTING.md` Spec file scope rule, enumerated the three active specs that
used `/**` (SPEC-0124: 36 files, SPEC-0125: 22, SPEC-0126: 17) without changing
their Results, and added `docs/evals/spec-scope.md`. Tests replaced the subtree
acceptance cases with directory/glob rejection and added an active-queue CLI
check over all 23 specs. Gates: 26 speccheck tests, 575 eval-lib tests and 241
lib tests pass; active spec-check 23/23, eval check 127 cases/125 runnable/2
manual, validate-skills all clear, sensor parity 2/2. No pipeline, manifest,
frozen eval-harness assertion/command, pdlc or historical evidence change.
