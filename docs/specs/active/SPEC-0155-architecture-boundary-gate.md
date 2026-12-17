---
id: SPEC-0155
title: Peritia enforces architecture boundaries through a pinned dependency-cruiser gate
status: implemented
priority: high
task: TASK-178
milestone: V2.13.0
capabilities:
  - pipeline
  - evals
profile: feature
created_at: 2026-12-17
updated_at: 2026-12-17
source_docs:
  - backlog/tasks/task-178 - architecture-enforce-codebase-boundaries-with-a-pinned-dependency-cruiser-gate.md
  - https://github.com/ricardowendell/peritia/issues/91
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - docs/architecture.md
  - docs/evals/architecture-core.md
  - docs/milestones/V2.13.0.md
  - docs/pipeline.md
related_decisions:
  - docs/decisions/ADR-0007-modular-node-typescript-core.md
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
depends_on: []
blocks:
  - SPEC-0156-kernel-markdown-parser-extraction
files:
  - package.json
  - package-lock.json
  - .gitignore
  - .dependency-cruiser.mjs
  - .github/workflows/skills.yml
  - .githooks/pre-commit
  - docs/evals/architecture-boundaries.md
  - CONTRIBUTING.md
  - README.md
  - docs/README.md
  - docs/specs/active/SPEC-0155-architecture-boundary-gate.md
tests:
  - npm ci --ignore-scripts --no-audit --no-fund
  - npm run boundaries
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node --test scripts/lib/evals/*.test.mjs
  - node --test scripts/lib/*.test.mjs
  - node --test skills/bootstrap-project-harness/scripts/*.test.mjs
  - node scripts/check-sensor-parity.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0155-architecture-boundary-gate.md
---

# SPEC-0155: Peritia enforces architecture boundaries through a pinned dependency-cruiser gate

> **Architecture boundary gate infrastructure (V2.13.0, #91 groundwork, ADR-0008).**
> Pins dependency-cruiser as a development tool, declares the architecture
> invariants and existing debt exceptions, and wires the approved lint/CI/hook
> gate. No kernel code, runtime dependency, custom analyzer or policy change
> beyond the activation wiring.

## Purpose

`ADR-0008` adopts a narrow pure kernel and names declarative architecture
invariants (kernel purity/inward direction, no cycles, domain-to-eval-lab
boundaries, skill self-containment) with existing debt kept as explicit
exceptions. The repository currently has no automated dependency-boundary check;
drift is visible only by manual inspection. This slice makes the invariants
executable with a pinned `dependency-cruiser` gate, transparent baseline
exceptions and reproducible evidence, without building a bespoke AST scanner.

## Scope

- **F0 — pinned tool and package surface (`package.json`,
  `package-lock.json`, `.gitignore`, `.dependency-cruiser.mjs`).**
  Add `dependency-cruiser@18.9.1` as an exact devDependency with the updated
  lockfile; keep package identity (`agent-skills`, `1.0.0`, `private`, Node 24
  engine), bin mapping and legacy scripts unchanged; add the `boundaries`
  npm script that runs the pinned CLI with `.dependency-cruiser.mjs`; add
  `node_modules/` to `.gitignore`; keep runtime dependencies at zero and add no
  custom analysis framework or second runtime.
- **F1 — declarative invariant rules and explicit baseline exceptions
  (`.dependency-cruiser.mjs`).** Define error-severity rules with comments
  naming `ADR-0008`/`docs/architecture.md`:
  - **kernel purity and inward direction:** modules under `src/kernel/` may
    import only kernel-internal modules and allowed deterministic built-ins
    (for example `node:crypto`), and must not import `fs`, process, network,
    OS/git, clock/random/model APIs, capabilities/adapters/CLI, the eval lab,
    non-kernel scripts, `bin/` or skills;
  - **no dependency cycles** across the scanned production graph;
  - **domain runtime modules do not depend on the eval lab:** non-lab
    `scripts/lib/**` modules must not import `scripts/lib/evals/**`, with
    explicit per-edge exceptions for the existing debt: the five
    `speccheck.mjs` edges (`spec-contract`, `implementation-contract`,
    `implementation-receipt`, `review-collector`, `domain-projection`), the
    two `eval-economics` edges (`evals/cache.mjs`, `evals/runcheck.mjs`) and
    the `review-enforcement-e3` -> `evals/verdict.mjs` edge, each carrying a
    removal note (five are scheduled for `SPEC-0156`);
  - **skill self-containment and reverse-import boundary:** `skills/*/scripts/**`
    must not import repository-only paths, and repository runtime modules must
    not import skill-local paths except the explicit
    `implementation-receipt.mjs` -> `skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs`
    debt edge with a removal note.
  Scope the cruise to production modules (include `src`, `scripts`, `bin` and
  skill scripts; exclude tests, fixtures, templates, evals/docs/backlog/runs/
  `.lane`/`node_modules`); configure ESM/TypeScript handling for Node 24 so
  `.mjs`, `.js` and `.ts` are parsed. Rules must be strict errors with
  explicit per-edge exceptions, never a blanket warning downgrade.
- **F2 — approved gate wiring (`package.json`, `docs/pipeline.md` activation,
  `.github/workflows/skills.yml`, `.githooks/pre-commit`, docs).** The
  activation commit changes the `lint` policy gate to run `validate-skills`
  followed by `npm ci --ignore-scripts --no-audit --no-fund --silent` and
  `npm run --silent boundaries`; this spec verifies that wiring and does not
  modify `docs/pipeline.md` again. Add `npm ci --ignore-scripts --no-audit
  --no-fund` plus `npm run boundaries` to the CI `skills` workflow; make the
  pre-commit hook install dependencies only when the tool is absent and run
  the boundary check; update `CONTRIBUTING.md`, `README.md` and
  `docs/README.md` with the `npm ci`/`boundaries` prerequisite and command;
  keep `selftest` dependency-free.
- **F3 — reproducible evidence (`docs/evals/architecture-boundaries.md`).**
  Record exact commands/results for: clean `npm ci` and lockfile; the clean
  baseline with all rules and 9 documented exceptions; negative probes created
  temporarily and removed (new domain→eval-lab import, forbidden kernel effect
  or outward import, dependency cycle, skill→repo import) proving each rule
  fails on a violation and the baseline passes again; clean-checkout behavior;
  install/footprint and gate latency measurements; TS/ESM handling; tool
  version; rollback/stop criteria (fallback to minimal checks only if the tool
  is unsuitable) and limitations. No temporary probe files remain.

## Non-Goals

- Kernel parser extraction, `src/kernel/**` implementation, evidence-contract
  or digest migration, `tdd-signature` moves, or other `.mjs` conversion
  (owned by `SPEC-0156` and later slices).
- New runtime dependencies, a second runtime, bundler, npm workspace, custom
  AST/analysis framework, policy engine or rule engine; changing package
  identity, legacy scripts, CLI/skill behavior, tests to weaken them, existing
  schemas or historical evidence.
- Changing `docs/pipeline.md` beyond the activation-commit lint wiring, adding
  unrelated CI/policy gates, touching PR #96/product docs, paid/model/network
  draws or a release tag.

## Acceptance Criteria

1. `dependency-cruiser@18.9.1` is pinned in `package.json`/`package-lock.json`
   as a devDependency with a working `boundaries` script; `.gitignore` excludes
   `node_modules/`; zero runtime dependencies are added and package
   identity/legacy scripts remain unchanged.
2. `.dependency-cruiser.mjs` defines strict error rules for kernel
   purity/inward direction, no cycles, domain-to-eval-lab boundaries and skill
   self-containment, with exactly the 9 existing debt edges as explicit
   per-edge exceptions carrying removal notes and no blanket warning downgrade;
   the scan scope excludes tests/fixtures/templates/non-production paths and
   handles ESM/TS.
3. The boundary check is wired in the approved lint policy (with self-contained
   `npm ci`), CI workflow and pre-commit hook; `selftest` remains
   dependency-free; negative probes prove new forbidden imports/cycles fail
   while the clean baseline passes; clean-checkout `npm ci`/`boundaries` is
   reproducible.
4. `docs/evals/architecture-boundaries.md` records exact commands/results,
   rules/exceptions, negative probes, clean-checkout behavior, install and
   latency measurements, rollback/stop status and limitations; only the
   declared files change; all listed gates pass; no kernel code, runtime
   dependency, custom analyzer, policy beyond approved wiring, paid draw or
   tag.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** pin dependency-cruiser 18.9.1 with lockfile and a
  declarative `.dependency-cruiser.mjs` enforcing kernel purity/inward, no
  cycles, domain-to-eval-lab and skill boundaries with explicit per-edge
  exceptions for the 9 existing debt edges and removal notes, and **MUST** wire
  the approved lint/CI/pre-commit gate with `npm ci` while keeping `selftest`
  dependency-free. **MUST NOT** add kernel code, a runtime dependency, a custom
  analyzer/framework, weaken tests/legacy scripts/package identity, add policy
  beyond the activation lint wiring, run paid/model draws or create a tag.
  **SHOULD** record negative probes, clean-checkout, install/latency and
  rollback/limitations in `docs/evals/architecture-boundaries.md`.
- Entities: pinned `dependency-cruiser@18.9.1`; `.dependency-cruiser.mjs` rules
  and baseline exceptions (5 speccheck edges, 2 eval-economics edges, 1
  review-enforcement edge, 1 implementation-receipt→bootstrap-operational edge
  = 9); `boundaries` npm script; `lint` gate command from activation commit;
  CI `npm ci`/boundaries steps; pre-commit install-if-absent; `.gitignore`
  node_modules; evidence doc.
- Approach: pin/install in a bounded spec with `npm ci`; inspect dependency-
  cruiser config/rules for Node 24 ESM/TS and cruise scope; declare rules and
  exceptions; wire lint/CI/hook; run positive/negative probes and measurements;
  write evidence; update docs; run gates.
- Structure: `package.json`, `package-lock.json`, `.gitignore`,
  `.dependency-cruiser.mjs`, `.github/workflows/skills.yml`,
  `.githooks/pre-commit`, `docs/evals/architecture-boundaries.md`,
  `CONTRIBUTING.md`, `README.md`, `docs/README.md`, this spec.
- Operations: update package/lock/gitignore and config; wire CI/hook/docs; run
  clean `npm ci`, `npm run boundaries`, positive baseline, negative probes with
  temp files removed, `lint`, full model-free gates and spec-check; record
  evidence.
- Norms: Node 24 ESM, exact pin, deterministic output, English docs,
  Conventional Commits, no runtime dependencies; keep rule comments/removal
  notes explicit and update docs truthfully.
- Safeguards: **MUST NOT** edit kernel/parser or other runtime code, skills,
  evals/fixtures, historical evidence or `docs/pipeline.md` again; do not
  create a custom analyzer or generic framework; no temporary probes committed;
  no network/model/paid draw/tag; preserve `selftest` dependency-free.
- Tests: `npm ci --ignore-scripts --no-audit --no-fund`, `npm run boundaries`
  positive/negative probes, `validate-skills`, `eval check`, full eval/lib/
  bootstrap tests, sensor parity, evidence audit, spec-check.

## Results

Implemented 2026-12-17 on the V2.13.0 activation base `43c87ae` without kernel
code, a runtime dependency, a custom analyzer, policy change beyond the
activation lint wiring, paid/model draw or release tag.

- `package.json` pins `dependency-cruiser@18.9.1` and `@swc/core@1.16.31`
  (development parser required because dependency-cruiser supports TypeScript
  `<7.0.0`/`>=7.1.0` while this repository pins `typescript@7.0.2`) as exact
  devDependencies with `package-lock.json` lockfileVersion 3; runtime
  dependencies remain zero, package identity/bin/engines and legacy
  `lint`/`selftest`/`typecheck` scripts stay unchanged, `boundaries` runs the
  pinned CLI with `.dependency-cruiser.mjs`, and `.gitignore` ignores
  `node_modules/`.
- `.dependency-cruiser.mjs` declares 14 error-severity rules with no warning
  downgrade: `kernel-purity`, `kernel-inward-only`, `no-circular`,
  `domain-no-eval-lab` plus seven module-scoped debt exception rules, and
  `skill-scripts-self-contained`, `repo-runtime-no-skills` plus the
  implementation-receipt exception; the 9 existing debt edges are explicit
  per-edge allowlists with removal notes (five removed by SPEC-0156). Scope is
  production modules under `src`, `scripts`, `bin` and `skills/*/scripts`
  with ESM/TS parsed through `parser: "swc"`.
- Approved wiring is in place: `docs/pipeline.md` lint (from activation) runs
  `validate-skills`, `npm ci --ignore-scripts --no-audit --no-fund --silent`
  and `npm run --silent boundaries`; `.github/workflows/skills.yml` adds `npm
  ci` and `npm run boundaries`; `.githooks/pre-commit` installs only when
  `node_modules/.bin/depcruise` is absent then runs the boundary check;
  `CONTRIBUTING.md`, `README.md` and `docs/README.md` document the
  prerequisite and command; `selftest` stays dependency-free (exit 0 with
  `node_modules` moved away). Clean baseline: 101 modules, 303 dependencies,
  0 violations, exit 0. Temporary negative probes for new domain->lab, extra
  lab import from an exception module, kernel effect and outward import,
  cycle, skill->repo and new repo->skill edges all failed with the expected
  rule and exit codes; probes were removed and baseline passed again.
- `docs/evals/architecture-boundaries.md` records pinned inputs, rules and
  exceptions, exact commands/results, negative probes, clean-copy
  `npm ci`/boundaries (51 packages, ~48 MB, 1.51 s install / 0.80 s gate),
  warm gate latency (~0.75 s direct median), lint command (1.23 s), gates and
  rollback/stop/limitations. Gates: 18 SKILL.md clear, eval check 135 cases
  (133 runnable/2 manual/133 fixtures), 575 eval-lib, 319 lib, 90 bootstrap
  tests, sensor parity 2/2, evidence audit 6 docs/0 errors/0 warnings,
  spec-check contract holds. Only declared files changed.
