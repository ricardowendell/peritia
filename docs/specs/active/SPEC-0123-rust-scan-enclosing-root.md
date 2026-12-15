---
id: SPEC-0123
title: The Rust scan copies a bounded enclosing root and labels incomplete copies
status: implemented
priority: P1
task: TASK-149
milestone: V2.0.0
capabilities:
  - languages
  - evals
created_at: 2026-12-15
updated_at: 2026-12-15
source_docs:
  - backlog/tasks/task-149 - rust-luminary-scan-copies-the-enclosing-repo-root-and-labels-copy-incomplete.md
  - https://github.com/ricardowendell/peritia/issues/36
  - docs/strategy/v2/reconciliation.md
  - docs/milestones/V2.0.0.md
related_decisions: []
depends_on: []
blocks: []
files:
  - skills/rust-luminary/scripts/scan.mjs
  - skills/rust-luminary/scripts/scan.test.mjs
  - skills/rust-luminary/SKILL.md
  - evals/rust-luminary/workspaces/above-root-embed/localization/messages/en.json
  - evals/rust-luminary/workspaces/above-root-embed/engine/Cargo.toml
  - evals/rust-luminary/workspaces/above-root-embed/engine/src/lib.rs
  - docs/specs/active/SPEC-0123-rust-scan-enclosing-root.md
tests:
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0123-rust-scan-enclosing-root.md
  - node --test skills/rust-luminary/scripts/scan.test.mjs
  - node skills/rust-luminary/scripts/scan.mjs --root evals/rust-luminary/workspaces/above-root-embed evals/rust-luminary/workspaces/above-root-embed/engine --json
  - node scripts/eval.mjs check --root skills
  - node scripts/validate-skills.mjs --root skills
---

# SPEC-0123: The Rust scan copies a bounded enclosing root and labels incomplete copies

> **Groomed 2026-12-15 for `V2.0.0` (issue #36, portfolio M0).** Concrete bug
> fix in `rust-luminary`; independent of #37/#65.

## Purpose

`scan.mjs` copies only the target directory to a temporary tree so the scan
stays read-only. A crate that embeds a file above its cargo root (for example
`include_str!(concat!(env!("CARGO_MANIFEST_DIR"), "/../localization/…"))`) then
fails to compile in the copy although it builds in place. The scan reports the
missing path as `compile`, the worst false positive because it buries real
compile errors and ends with "failed with no parsed diagnostic".

## User Outcome

Scanning a workspace whose member embeds a file above its cargo root reports
its real findings, not a false compile error, while still leaving the checkout
untouched. An unreadable copy is named `copy-incomplete` with the path, and the
scan reports phase timings, copied size and commands so cost is visible.

## Scope

- **F0 — bounded copy root.** Add `--root <dir>` to the scan and default to the
  nearest enclosing repository root (or the target when none is found), never an
  arbitrary ancestor beyond that root. Copy from that root into the temp tree,
  preserving target relative paths, and run cargo at the target's path inside
  the copy. Exclude `.git` and `target/` as before; do not follow symlinks out
  of the copied root. Keep read-only behavior: original tree hash unchanged,
  `git status` clean, no `target/` or `Cargo.lock` created under the checkout.
- **F1 — honest failure labels.** When a required file cannot be read or copied
  (including a path outside the bounded root), emit a named `copy-incomplete`
  finding with the path, not `compile`; keep genuine compiler diagnostics as
  `compile`. Keep `cargo check`, `clippy`, `fmt --check` and `test --no-run` as
  separate checks and never imply tests passed. Record scan phase durations,
  copied bytes/file count and executed commands in the JSON result (human output
  may summarize) without changing existing finding kinds outside this fix.
- **F2 — fixture and tests.** Add
  `evals/rust-luminary/workspaces/above-root-embed/` (outside the auto-scanned
  `evals/rust-luminary/fixtures/` directory) staging a cargo workspace/crate
  under `engine/` that embeds a JSON localisation asset from above its cargo
  root; scanning it with
  `--root evals/rust-luminary/workspaces/above-root-embed` and target
  `evals/rust-luminary/workspaces/above-root-embed/engine` compiles with no
  `compile`/`couldn't read` finding and reports the real findings. Leave
  existing fixtures, their default scan and eval cases unchanged. Add
  `skills/rust-luminary/scripts/scan.test.mjs` (node:test) covering: above-root
  embed via explicit root and workspace target; original tree hash unchanged and
  no `target/`/`Cargo.lock` left behind; unreadable-path labeling as
  `copy-incomplete`; symlinked/outside-repo target behavior; control fixture
  still reports unchanged findings. Tests may skip Rust toolchain compilation
  only with an explicit `toolchain-missing` result; the copy/path assertions
  must still run.
- **F3 — skill text.** Update the scan paragraph in `SKILL.md` to name the
  bounded root and `copy-incomplete` semantics without adding a mandatory scan
  procedure.

**Blast radius.** One skill scan script, its test, the skill paragraph and one
new fixture tree. No edit to `eval.mjs`, corpus cases, stored runs, harness
policy, other skills or dependencies.

## Non-Goals

- Resolving files outside the enclosing repository root; name them instead.
- A virtual filesystem, bind mount or build sandbox.
- Changing the eval harness, adding an assertion/matcher or making a paid run.
- Selective scanner phases or broader adaptive Luminary lenses (#43 belongs to a
  later slice); only record phase measures needed for this fix.

## Flow

1. Reproduce the false compile with the above-root workspace fixture.
2. Implement bounded root resolution/copy and path-relative commands.
3. Separate `copy-incomplete` from `compile`; add phase/size/command metrics.
4. Add fixture and deterministic tests; verify original tree unchanged.
5. Update `SKILL.md` scan wording; run named gates.

## Acceptance Criteria

1. Scanning a workspace whose member embeds a file above its cargo root reports
   no `compile` error and no `couldn't read`; explicit `--root` and enclosing
   root resolution both work with bounded scope.
2. The original tree hash is identical before/after, `git status` stays clean
   and no `target/` or `Cargo.lock` appears under the checkout; symlinked and
   outside-repo targets keep the behavior fixed in `3b02e69`.
3. An unreadable copy is a named `copy-incomplete` finding with its path, not
   `compile`; compile/clippy/fmt/test-build stay distinct and never imply tests
   passed.
4. JSON output records phase durations, copied bytes/files and executed commands.
5. The workspace fixture under `evals/rust-luminary/workspaces/above-root-embed/`
   stages the above-root embed; `scan.test.mjs` proves the fix, control behavior
   and read-only invariants; existing fixtures, default fixture scan and eval
   cases are unchanged.
6. `spec-check`, `eval.mjs check --root skills` and `validate-skills` pass; no
   change to `eval.mjs`, stored runs, pdlc policy or `package.json`.

## Open Questions

- **Which ancestor is "enclosing repository" without a `.git`?** Use the nearest
  ancestor containing `.git`; if none, use the explicit `--root` or the target
  itself. The workspace fixture uses `--root` to stay bounded inside the
  checkout and lives outside the default `fixtures/` scan root.
- **How is copy completeness detected?** Prefer checking copy result/paths and
  compiler diagnostics that name a missing path inside the temp copy; emit
  `copy-incomplete` only when the temp copy, not the source, caused it.

## Prompt Notes

- Requirements: path-correct bounded copy, read-only guarantee, named
  `copy-incomplete`, deterministic tests, existing cases unchanged.
- Entities: target, bounded root, temp copy, phase timing, copied bytes/files,
  findings, checks.
- Approach: reproduce → fix copy root/labeling → fixture/tests → skill wording.
- Norms: Node stdlib only; deterministic JSON; English; no new dependencies.
- Safeguards: never write under checkout; never copy outside bounded root;
  never report missing temp path as compile; no eval harness change.
- Tests: `node --test skills/rust-luminary/scripts/scan.test.mjs`, scan CLI on
  the above-root workspace fixture, `eval.mjs check --root skills`,
  `validate-skills`.
