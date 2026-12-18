---
id: SPEC-0175
title: Review collector exact-path, read-failure, fingerprint and effect-boundary hardening
status: implemented
priority: high
milestone: V2.20.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-198
profile: feature
created_at: 2026-12-17
updated_at: 2026-12-17
source_docs:
  - backlog/tasks/task-198 - review-harden-collector-exact-paths-read-failures-fingerprints-and-effect-boundaries.md
  - https://github.com/ricardowendell/peritia/issues/107
  - https://github.com/ricardowendell/peritia/issues/106
  - https://github.com/ricardowendell/peritia/issues/38
  - docs/glossary.md
  - docs/architecture.md
  - docs/decisions/ADR-0003-portable-review-gate.md
  - docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
  - contracts/review/README.md
  - docs/evals/review-packet-collector.md
  - docs/evals/review-gate-integration.md
  - docs/specs/active/SPEC-0126-review-packet-gate.md
  - docs/specs/active/SPEC-0127-review-packet-collector.md
depends_on: []
blocks: []
files:
  - scripts/lib/review-collector.mjs
  - scripts/lib/review-collector.test.mjs
  - scripts/lib/cli.test.mjs
  - docs/analysis/evidence/collector-boundary.md
  - docs/evals/evidence-collector-hardening.md
  - docs/specs/active/SPEC-0175-collector-evidence-hardening.md
tests:
  - node --test scripts/lib/review-collector.test.mjs
  - node --test scripts/lib/cli.test.mjs
  - node --test scripts/lib/*.test.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0175-collector-evidence-hardening.md
---

# SPEC-0175: Review collector exact-path, read-failure, fingerprint and effect-boundary hardening

> **V2.20 evidence-integrity slice (#107 I4, split from #107).** Hardens the
> read-only `ReviewPacket` collector: exact Git/NUL paths, read-failure
> distinctions, subject/symlink/submodule/ignored/config/environment closure,
> realpath cwd containment, bounded commands/output/time, explicit effect
> classes/authorized descriptors, and mutation-limit tests. Documents that
> before/after snapshots are not a sandbox and measures hashing cost without
> weakening invalidation. No collector replacement, sandbox, new dependency,
> schema migration or frozen-artifact rewrite.

## Purpose

`review-collector.mjs` is the portable producer of `ReviewPacket` observations,
but several path, read-error and effect assumptions are too loose: `splitNul`
trims exact Git paths and sorting is locale-dependent; lstat/read errors
collapse to `missing` rather than distinguishing ENOENT from unreadable/error;
submodule/symlink targets, ignored/generated config and environment/dependency
identity are not explicitly defined; `cwd` containment uses `resolve` rather
than realpath; descriptor commands are caller-supplied but effect classes and
authorization are not explicit; before/after snapshots leave change-and-restore
and ignored-file mutation limits undocumented. This slice makes those concrete
boundaries explicit and tested while preserving packet schema compatibility and
existing review/gate consumers.

## User Outcome

A collector run on an unusual Git repository (whitespace/newline/Unicode paths,
symlinks, submodules, ignored config, unreadable files) produces deterministic,
unambiguous subject/diff/ignored digests or an explicit incomplete/error state
rather than silently dropping or normalizing inputs. Cwd symlink escapes are
refused; descriptor commands remain explicitly authorized and bounded by
timeout/output limits with declared effect class; subprocess/timeout/signal/
max-buffer failures become error receipts; persistent tracked/ignored-relevant
mutations fail closed or are explicitly incomplete/disclosed; the lack of a
sandbox and change-and-restore limitation are documented with tests and cost
measurements.

## Scope

- **F0 — exact path handling, deterministic ordering and read-failure
  distinctions (`scripts/lib/review-collector.mjs`).**
  - Preserve exact NUL-separated Git paths without trimming whitespace/newlines/
    tabs/Unicode or locale normalization; use locale-independent ordering and
    unambiguous digest framing so names with newlines/whitespace cannot collide
    or collide with separators; cover unusual Unicode/newline/space names and
    digest collision tests using temporary Git repositories on supported hosts.
  - Distinguish ENOENT from unreadable/permission/IO errors and Git failures in
    working-tree, ignored and spec reads; required inputs that are unreadable/
    erroring fail closed/`incomplete` with explicit named reasons instead of
    silently becoming `missing`; record explicit missing vs unreadable vs
    unverified distinctions in collection reasons/evidence.
  - Explicitly define and test subject/ignored semantics for symlink target
    content vs link path, submodules/gitlinks, ignored/generated config files,
    relevant environment/dependency identity, and closure limits. When relevant
    input closure is unknown, conservatively use broader subject scope/fresh
    execution or report `incomplete`; never treat an unknown relevant input as
    unchanged.
- **F1 — cwd containment, bounds, explicit effect classes and authorized
  commands (`scripts/lib/review-collector.mjs`, `scripts/lib/cli.test.mjs`).**
  - Verify `cwd` containment with realpath resolution so a symlink inside the
    repository cannot escape outside the repository root; reject escaping cwd/
    descriptors and test the symlink-escape fixture. Keep descriptors as
    explicit caller-authorized commands; add optional descriptor field
    `effect_class` with allowed values `read_only`, `writes_ignored`, `unknown`;
    missing `effect_class` means an explicit `unknown` default with a
    disclosure, invalid values are rejected, and no effect class implies
    sandbox safety or changes caller authority. Record the normalized class in
    collection reasons/disclosures and descriptor/receipt inputs without
    changing the v1 `ReviewPacket` `checks` schema; update validators, defaults
    and CLI test descriptors consistently.
  - Verify bounded command/output/time behavior: timeout and max-output limits
    are enforced and surfaced, descriptor validation rejects out-of-range
    values, and spawn errors, signals/signals, timeouts, max-buffer overflow and
    nonzero exits become explicit error/fail receipts rather than `pass` or
    crashes. Document that `spawnSync(shell:false)` + before/after snapshots is
    **not a sandbox**; caller authority/trust remains the boundary.
  - Test mutation behavior on temporary repositories: persistent tracked or
    untracked relevant mutation yields `subject_changed_during_check`/
    `incomplete`; ignored relevant input mutation is detected/disclosed (and
    treated as incomplete when declared/known relevant, or explicitly disclosed
    with its limitation when not in closure); change-and-restore mutations may
    be undetected and that limitation is documented; subprocess failures never
    become passing receipts. Keep existing packet schema/consumer-compatible
    behavior and frozen evidence untouched.
- **F2 — protocol and measured evidence
  (`docs/analysis/evidence/collector-boundary.md`,
  `docs/evals/evidence-collector-hardening.md`).**
  - Document path/framing/order rules, read-error semantics, subject/symlink/
    submodule/ignored/config/environment/dependency closure rules, cwd realpath
    containment, descriptor effect classes/authorized commands, timeout/output
    bounds, mutation detection limits (persistent, ignored relevant,
    change-and-restore, no sandbox), supported-host assumptions and unknown
    closure behavior.
  - Record exact model-free commands/results and limitations, including odd
    path names, unreadable/error inputs, symlink escape, timeout/max-buffer/
    signal/spawn failures, persistent/ignored/change-restore mutation cases,
    preserved packet/gate compatibility and measured hashing latency/bytes on a
    reproducible temporary repository (no optimization without invalidation
    correctness; report conditions and variance/noise limits).

## Non-Goals

- No OS/container sandbox, process isolation layer, syscall tracing, new runner
  or mandatory environment provider; no claim that snapshotting prevents
  arbitrary command side effects.
- No packet schema migration, new evidence store, #106 check-harness/architecture
  redesign, review-gate enforced-boundary/provenance/lineage changes
  (SPEC-0173/SPEC-0174), new skill, runtime dependency, model/network/paid draw,
  policy/CI change or tag.
- No rewriting frozen review fixtures/E3 artifacts, historical runs, old
  evidence pages or changing existing test expectations except where this
  spec's explicit effect-class/descriptor contract requires compatibility
  updates.

## Acceptance Criteria

1. Collector path handling preserves exact whitespace/newline/Unicode Git
   paths, uses locale-independent deterministic ordering and unambiguous digest
   framing; tests cover odd names and separator-collision cases. Read/Git
   failures distinguish ENOENT from unreadable/error and required inputs fail
   closed/incomplete with explicit reasons; symlink target, submodule,
   ignored/generated config, environment/dependency identity and unknown-closure
   rules are defined/tested; conservative broader-fresh-run/incomplete behavior
   is verified.
2. Cwd containment uses realpath and rejects a symlink escape fixture; timeout/
   output bounds, descriptor validation, optional `effect_class`
   (`read_only`/`writes_ignored`/`unknown` with missing defaulting to explicit
   `unknown` disclosure and invalid values rejected) and authorized-command
   contract, and subprocess failure handling are tested; spawn error, timeout,
   signal, max-buffer overflow and nonzero exits yield explicit error/fail
   receipts and never `pass`. Persistent relevant mutation yields
   `subject_changed_during_check`/incomplete, ignored relevant mutation is
   detected/disclosed or incomplete per declared closure, change-and-restore
   limitation is tested/documented, and no sandbox claim is made.
3. `docs/analysis/evidence/collector-boundary.md` and
   `docs/evals/evidence-collector-hardening.md` record protocol, exact
   commands/results, supported-host limits and reproducible hashing latency/
   bytes measurements without unsafe optimization; existing packet consumers,
   frozen fixtures/E3 and CLI behavior remain compatible (except documented
   effect-class/additive reasons). Only the 6 declared files change; listed
   tests, full lib tests, `check-evidence` and `spec-check` pass.

## Open Questions

None.

## Prompt Notes

- Requirements: The implementation MUST preserve exact whitespace/newline/
  Unicode Git paths with locale-independent deterministic ordering and
  unambiguous digest framing. It MUST distinguish missing from unreadable/error
  inputs and fail closed/incomplete for required unreadable inputs. It MUST
  define explicit subject/symlink/submodule/ignored/config/environment/dependency
  and unknown-closure semantics with conservative broader/fresh/incomplete
  behavior. It MUST verify realpath cwd containment against symlink escape. It
  MUST enforce bounded timeout/output and validate optional `effect_class`
  (`read_only`/`writes_ignored`/`unknown`, missing means explicit `unknown`
  disclosure, invalid values rejected) and authorized caller descriptors,
  turning spawn/timeout/signal/max-buffer failures into explicit error/fail
  receipts. It MUST document and test persistent/ignored mutation,
  change-and-restore limitation and non-sandbox behavior. It MUST measure
  hashing latency/bytes without unsafe optimization. It MUST NOT add a sandbox,
  new runtime dependency, packet schema migration, frozen artifact rewrite,
  review-gate/lineage changes, skill/runner/model/network/paid draw/policy/CI
  change or tag. It SHOULD preserve existing packet consumers and deterministic
  model-free behavior.
- Entities: ReviewPacket, Subject, Observation, Evidence receipt, Producer,
  ignored snapshot, working-tree digest, reviewed subject digest, exact Git
  path/NUL framing, read error vs missing, symlink target, submodule/gitlink,
  ignored/generated config, environment/dependency identity, input closure,
  realpath cwd containment, check descriptor, optional effect class
  (`read_only`/`writes_ignored`/`unknown`, missing defaults to explicit
  `unknown` disclosure), authorized command,
  timeout/output bound, subprocess failure, persistent vs change-and-restore
  mutation, non-sandbox boundary, hashing latency/bytes.
- Approach: Inspect current collector/tests/CLI descriptors and packet
  consumers; freeze compatibility expectations; implement exact path/read/
  closure handling and realpath/bounds/effect-class validations; add temp-repo
  mutation/subprocess/escape tests and measurements; update docs/evidence; run
  gates/spec-check.
- Structure: `scripts/lib/review-collector.mjs`,
  `scripts/lib/review-collector.test.mjs`, `scripts/lib/cli.test.mjs`,
  `docs/analysis/evidence/collector-boundary.md`,
  `docs/evals/evidence-collector-hardening.md`, this spec. No review-gate/
  evidence-contract/implementation-receipt/schema/review-packet script changes.
- Operations: Step 1 inspect collector, CLI descriptor fixtures/tests and
  frozen packet/gate fixtures; define exact path/read/closure/effect rules and
  compatibility. Step 2 implement path/framing/order and read/error/closure
  hardening with temp-repo tests including unusual names and unreadable inputs.
  Step 3 implement realpath containment, bounds and explicit effect-class
  validation; test symlink escape, timeout/output/signal/spawn/max-buffer
  failures and mutation/change-restore behavior; update cli test descriptors if
  required. Step 4 measure hashing latency/bytes, write protocol/evidence docs,
  run listed gates and `spec-check --base HEAD~1`; confirm only 6 files changed.
- Norms: Read-only collector boundary, explicit effects in entry point/adapters
  per `docs/architecture.md`; Node 24 ESM deterministic model-free; no sandbox
  or cryptographic claims; document limits honestly; Conventional Commits
  locally, no push.
- Safeguards: Do not rewrite frozen fixtures/E3/historical runs/old evidence
  pages; no new dependency/skill/runner/model/network/paid draw; do not change
  packet schema incompatibly; preserve caller-supplied authority and no implicit
  command discovery; restore temp repositories/files and clean up.
- Tests: Temp Git repos for whitespace/newline/Unicode names and digest framing
  collisions; ENOENT vs permission/read errors and Git failure; symlink target/
  submodule/ignored/config/environment closure; realpath symlink-escape cwd;
  descriptor effect-class/authorization/timeout/output validation; spawn error/
  timeout/signal/max-buffer/nonzero exit receipts; persistent tracked/untracked,
  ignored relevant and change-and-restore mutation cases; existing packet/gate
  compatibility; hashing latency/bytes measurement; full lib tests;
  `check-evidence`; `spec-check`.

## Results

Implemented on branch `pdlc/SPEC-0175-collector-evidence-hardening` with only
the six declared files changed.

- `scripts/lib/review-collector.mjs` — exact NUL-preserving Git paths, UTF-16
  code-unit ordering, length-prefixed `frameEntriesDigest` framing; missing vs
  unreadable/unverified filesystem states and explicit Git failures; required
  unreadable/unverified inputs fail closed `incomplete` with named reasons and
  block receipt reuse/execution; symlink link-path/target-string semantics,
  submodule/gitlink index SHA + nested HEAD/clean or `incomplete` when dirty/
  uninitialized/unreadable, ignored/generated config snapshot closure and
  unknown environment/dependency disclosures; realpath cwd/spec containment
  rejects symlink escapes; descriptor/collection validation for optional
  `effect_class` (`read_only`/`writes_ignored`/`unknown`, missing defaults to
  explicit `unknown` disclosure, invalid rejected) and bounded
  `timeoutMs`/`maxOutputBytes`; spawn error/timeout/signal/ENOBUFS/nonzero
  become explicit error/fail receipts; normalized class/bounds recorded in
  reasons/disclosures and receipt inputs without changing v1 packet `checks`.
- `scripts/lib/review-collector.test.mjs` — 20 tests covering odd whitespace/
  newline/Unicode paths, locale-independent ordering, framing collisions,
  ENOENT vs unreadable/error/Git failures, fail-closed unreadable inputs,
  symlink/submodule/ignored-config/closure semantics, realpath escape fixture,
  effect-class/bounds validation, subprocess failure receipts, persistent
  tracked/untracked/ignored mutation, change-and-restore limitation with no
  sandbox claim, and reproducible full-bytes/latency hashing.
- `scripts/lib/cli.test.mjs` — CLI parity coverage for explicit/defaulted
  `effect_class` reasons, unchanged v1 `checks` schema, and invalid-class
  rejection.
- `docs/analysis/evidence/collector-boundary.md` — protocol for paths/framing/
  ordering, read/Git failure states, subject/closure rules, realpath
  containment, effect classes/authorized commands, bounds, non-sandbox and
  mutation limits, supported-host assumptions.
- `docs/evals/evidence-collector-hardening.md` — model-free commands/results,
  compatibility and reproducible temp-repo hashing measurements
  (3,276,800 bytes; digest `sha256:3ab7a475...`; scan median 30.62 ms, SHA-256
  median 1.08 ms on the recorded host; variance/noise limits).

Verification: `node --test scripts/lib/review-collector.test.mjs` (20/20 pass),
`node --test scripts/lib/cli.test.mjs` (23/23 pass),
`node --test scripts/lib/*.test.mjs` (409/409 pass),
`node --test scripts/lib/evals/*.test.mjs` (575/575 pass),
`node scripts/check-evidence.mjs` (0 errors/0 warnings),
`node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0175-collector-evidence-hardening.md --base HEAD~1`
(ok), skill validation/eval check and sensor parity green; no paid/model/
network draw, sandbox, new dependency, packet migration or frozen/E3 rewrite.
