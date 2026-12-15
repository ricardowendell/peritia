---
id: SPEC-0121
title: The evidence contract is portable and rejects invalid receipts
status: implemented
priority: P0
task: TASK-146
milestone: V2.0.0
capabilities:
  - evidence
  - evals
created_at: 2026-12-15
updated_at: 2026-12-15
source_docs:
  - backlog/tasks/task-146 - v2-shared-evidence-contract-and-portable-protocol.md
  - https://github.com/ricardowendell/agent-skills/issues/37
  - docs/strategy/v2/reconciliation.md
  - docs/strategy/v2/agent-skills-capability-reference.md
  - docs/strategy/v2/capability-implementation-languages.md
  - docs/milestones/V2.0.0.md
  - docs/glossary.md
  - docs/decisions/ADR-0002-shared-evidence-kernel.md
related_decisions: []
depends_on: []
blocks:
  - SPEC-0125-typed-readiness-evaluator-spike
files:
  - docs/strategy/v2/evidence-inventory.md
  - contracts/evidence/README.md
  - contracts/evidence/evidence.schema.json
  - contracts/evidence/fixtures/valid-receipt.json
  - contracts/evidence/fixtures/malformed-missing-producer.json
  - contracts/evidence/fixtures/stale-subject.json
  - contracts/evidence/fixtures/mismatched-policy.json
  - contracts/evidence/fixtures/forged-untrusted-producer.json
  - contracts/evidence/fixtures/unknown-required-predicate.json
  - contracts/evidence/fixtures/changed-execution-input.json
  - contracts/evidence/fixtures/regraded-same-execution.json
  - scripts/lib/evidence-contract.mjs
  - scripts/lib/evidence-contract.test.mjs
  - scripts/lib/evidence-adapter.mjs
  - scripts/lib/evidence-adapter.test.mjs
  - scripts/check-eval-run.mjs
  - docs/specs/active/SPEC-0121-shared-evidence-contract.md
tests:
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0121-shared-evidence-contract.md
  - node --test scripts/lib/evidence-contract.test.mjs
  - node --test scripts/lib/evidence-adapter.test.mjs
  - node scripts/eval.mjs check --root skills
  - node scripts/check-sensor-parity.mjs
---

# SPEC-0121: The evidence contract is portable and rejects invalid receipts

> **First v2 spec, amended after the 2026-12-15 V2 refinement.**
> Groomed for horizon `V2.0.0` (issue #37, portfolio M0). It defines the
> portable contract and fixtures, separates execution identity from grading
> identity, and binds one real existing producer/consumer through a thin
> adapter. Existing helper defaults and the frozen eval mechanism are untouched.

## Purpose

The repository already produces evidence in several places — the evidence-doc
checker, spec and policy hashes, the eval runner, decision/correction contracts
and the run metrics sidecars — but each uses its own shape and vocabulary. So
"passed", "not run", "stale", "wrong subject" and "came from an untrusted tool"
need a reader to inspect each producer separately. Before adding any new
mechanism, one portable vocabulary has to say what a receipt is, what its
outcomes mean, what execution identity vs grading identity fixes, and what
validation can and cannot prove.

## User Outcome

A reader, script or later consumer of the evidence contract can validate a
receipt against one versioned schema and one pure validator, see why an invalid
receipt was rejected (malformed, stale, mismatched, untrusted producer, unknown
required predicate, or incompatible execution identity), regrade evidence
safely when only grading identity changed, and know from the trust-boundary note
which claims remain unproven. Satisfying evidence comes from a real existing
producer/consumer path, not only fixtures. Existing skills, helper defaults and
the eval runner keep working unchanged.

## Scope

- **F0 — inventory.** Write `docs/strategy/v2/evidence-inventory.md` mapping the
  existing evidence producers/contracts (`scripts/check-evidence.mjs`,
  `scripts/spec-check.mjs`, `scripts/check-sensor-parity.mjs`,
  `scripts/lib/decision-contract.mjs`, `decision-replay.mjs`,
  `correction-proposal.mjs`, `tdd-signature.mjs`, `prose.mjs`, runcheck/run
  records and `runs/metrics` sidecars) to: shape, outcome vocabulary,
  execution/grading identity availability, subject/policy binding, trust stance,
  gap against the new contract, and disposition (reuse, adapt later, defer).
  Reconcile tasks 129, 137 and 139 and say what this slice does not rewrite.
- **F1 — versioned contract.** Add `contracts/evidence/evidence.schema.json`
  (JSON Schema 2020-12) with minimal `$defs` for Observation (an artifact/value
  ref plus digest, not a lifecycle object), PredicateResult (`id`, `result`,
  optional message) and EvidenceReceipt. The flat envelope has:
  `schema_version` (contract version), `id`, `created_at`, `producer`
  (name + version), `subject` (repo id, base/tree digest), `inputs`
  (Observation refs + digests), `policy_digest`, `execution_identity`,
  `grading_identity`, `evidence_basis` (`execution | replay | derived_grading`),
  `derived_from` (required for `derived_grading`, a single
  `{kind: "receipt" | "artifact", id, digest}` parent reference; rejected when
  empty/multiple) and `results` (zero or more PredicateResults). Do not add
  speculative envelope fields such as `kind` or `revision`.
  `PredicateResult.result` is exactly `pass | fail | unknown | error |
  not_applicable`; no field conflates certainty, severity or outcome.
  `execution_identity` covers model/provider revision (an explicit `"unknown"`
  is allowed and never fabricated), harness/tool configuration, prompt/context,
  fixture and skill digests, isolation contract and relevant environment;
  `grading_identity` covers oracle/assertions, rubric/expected behavior, judge
  configuration and scoring policy. One receipt shape carries both; no second
  evidence framework is introduced. One receipt is one producer evaluation over
  one subject/inputs/policy/fixture containing named predicate results; duplicate
  or conflicting predicate ids within/across receipts fail closed, never
  last-wins. `evaluation identity` is not added as a synonym for
  `grading_identity`.
- **F2 — pure validator, gate and regrade eligibility.** Add
  `scripts/lib/evidence-contract.mjs` with no runtime dependency: a strict
  validator for a parsed receipt against the schema's core rules, explicit
  rejection codes, and a pure gate evaluator over a required-predicate list
  returning `allow | deny | incomplete | requires_approval`. `allow` requires
  every applicable required predicate to be `pass`; any `fail` yields `deny`;
  any missing, stale, malformed, `unknown` or `error` required predicate yields
  `incomplete` (never `allow`); an otherwise pass with an unverified approval
  requirement yields `requires_approval`. A producer's `not_applicable` result
  yields `incomplete` for a required predicate unless the caller-supplied
  requirement explicitly declares that predicate optional/inapplicable for the
  subject — a producer cannot self-exempt a mandatory guarantee. Duplicate or
  conflicting predicate ids fail closed, never last-wins. Validation checks
  subject revision, policy digest and fixture/input digest match; stale or
  mismatched inputs are reported by name; a producer outside the
  caller-supplied trusted set is rejected as untrusted. Add a pure
  regrade-eligibility check: changed grading identity with unchanged execution
  identity may produce a derived grading receipt only when the immutable
  execution artifact is sufficient and `derived_from` names it; changed
  execution identity invalidates reuse; insufficient artifact returns `unknown`
  or requires a fresh execution, never a silent rewrite of history. Schema
  validity alone never establishes authenticity or new behavior.
- **F3 — fixtures and tests.** Add the valid receipt fixture and one fixture per
  rejection/decision class (malformed missing producer, stale subject,
  mismatched policy, forged/untrusted producer, required predicate unknown,
  changed execution input, regraded same execution), each with the validator's
  expected reason code. `scripts/lib/evidence-contract.test.mjs` uses only
  `node:test`/`node:assert`, proves every invalid fixture is rejected for the
  named reason, the valid fixture passes, `unknown`/`error` required predicates
  cannot pass a gate, a producer's `not_applicable` cannot self-exempt, duplicate
  predicate ids fail closed, changed execution identity cannot be reused, a
  regraded-same-execution receipt is allowed only with a sufficient immutable
  artifact named in `derived_from`, deterministic output on repeat, and no
  network or filesystem mutation.
- **F4 — trust boundary and migration.** Write `contracts/evidence/README.md`
  stating what validation cannot prove (authenticity/authority beyond the
  trusted-producer set, model judgment, environment correctness, code
  execution, reproducibility across unavailable provider revisions), how a
  receipt binds its subject/policy/fixture and execution/grading identities,
  and the migration route from each inventoried helper to this vocabulary
  (reuse/adapt/defer).
- **F5 — one real existing producer and consumer.** Bind the dedicated existing
  pair through a thin `scripts/lib/evidence-adapter.mjs`: the deterministic
  `checkRun()` verdict producer in `scripts/lib/evals/runcheck.mjs` and its
  direct existing consumer `scripts/check-eval-run.mjs`. The adapter maps a real
  run verdict into an `EvidenceReceipt` without guessing missing identity
  (explicit `unknown`), and `check-eval-run.mjs` validates that receipt through
  `scripts/lib/evidence-contract.mjs` internally before reporting its existing
  output/exit status. No new flag or JSON receipt output is added in this slice;
  default output and exit codes stay byte-compatible, and #38 owns packet/CLI
  output. `scripts/check-evidence.mjs` is not edited. The adapter declares an
  explicit producer name/version mapping rather than inferring from package or
  git state. `scripts/lib/evidence-adapter.test.mjs` exercises the real producer
  and consumer with a synthetic/run fixture and discriminating negative cases
  (red verdict, stale subject, unknown required predicate, untrusted producer),
  proving unknown never becomes `allow`.
**Blast radius.** New contract, fixtures, docs, validator, thin adapter and
tests; one bounded edit to `scripts/check-eval-run.mjs`. No edit to
`scripts/eval.mjs`, `scripts/spec-check.mjs`, `scripts/check-evidence.mjs`,
other existing helpers, skills, pdlc policy, dependencies or stored historical
runs.

## Non-Goals

- **No harness unfreeze.** No new assertion/matcher kind, `eval.mjs` command or
  flag, pdlc stage, isolation layer or store schema; the freeze from SPEC-0081
  still binds.
- **No migration or rewrite of existing helpers beyond the one thin adapter
  path.** The inventory names every helper's future disposition; only the
  bounded producer/consumer path is adapted, with default output preserved.
- **No CLI, daemon or enforcement gate.** The validator and gate are pure
  library functions; wiring into pdlc, CI or a skill belongs to #38.
- **No exceptions, approval workflow, signature/attestation or network trust
  model.** `requires_approval` is a result value only; signatures and protected
  CI are later decisions.
- **No model calls, paid draws, large evaluation matrix or measured performance
  claim.**
- **No new runtime dependency.** JSON Schema is a data artifact; validation is
  implemented with the existing Node runtime.

## Flow

1. Read the existing helpers and task-129/137/139 records; write the inventory
   with concrete file/function references, identity fields and gaps; name the
   existing producer/consumer pair.
2. Freeze the JSON Schema, identity separation, evidence basis and reason-code
   vocabulary; keep IDs/versions explicit and deterministic.
3. Implement the pure validator, gate and regrade-eligibility check without
   touching existing scripts.
4. Add the thin adapter and wire one real existing producer/consumer path while
   keeping existing output/exit behavior unchanged.
5. Write valid/invalid/regrade fixtures and tests; prove unknown required
   predicates cannot pass, changed execution cannot be reused, stale/mismatched/
   untrusted receipts are rejected, and the real producer/consumer path works.
6. Write the trust-boundary/migration README.
7. Run the named tests, `spec-check`, lint/parity, `check-eval-run` and
   `eval.mjs check`.

## Acceptance Criteria

1. `docs/strategy/v2/evidence-inventory.md` covers every helper named in F0 and
   tasks 129/137/139, with shape, outcome vocabulary, execution/grading identity
   availability, subject/policy binding, trust stance, gap and disposition for
   each; it names the bound producer/consumer pair and states what is not
   rewritten.
2. `contracts/evidence/evidence.schema.json` declares `schema_version`, the
   flat envelope fields (including `inputs`, `execution_identity`,
   `grading_identity`, `evidence_basis`, `derived_from`, `results`) and the
   three minimal `$defs`, with `result` constrained to exactly `pass`, `fail`,
   `unknown`, `error`, `not_applicable`; no speculative `kind`/`revision`.
3. `scripts/lib/evidence-contract.mjs` exports a validator, pure gate evaluator
   and regrade-eligibility check; schema validity alone cannot yield `pass` for
   an untrusted producer; `unknown`, `error`, missing, stale or self-exempted
   `not_applicable` required predicates produce `incomplete`, never `allow`;
   duplicate/conflicting predicate ids fail closed.
4. Changed grading identity alone permits a derived regrade only with a
   sufficient immutable execution artifact named in `derived_from`; changed
   execution identity invalidates reuse; insufficient artifact yields
   `unknown`/fresh execution and never rewrites a historical result.
5. The eight fixtures are present; the valid one is accepted and each invalid
   one is rejected with its named reason (malformed, stale, mismatched,
   untrusted, unknown-required, changed-execution); the regraded same-execution
   fixture is handled per F2.
6. `node --test scripts/lib/evidence-contract.test.mjs` and
   `node --test scripts/lib/evidence-adapter.test.mjs` pass and cover
   determinism, every rejection class, `not_applicable`/duplicate fail-closed
   rules, the no-unknown-pass invariant, identity separation/regrading and the
   real producer/consumer path.
7. Existing behavior is untouched apart from the bounded adapter wiring:
   `git diff --name-only` adds no edit to `scripts/eval.mjs`,
   `scripts/check-evidence.mjs`, other existing helpers, skills, pdlc policy or
   `package.json`; `node scripts/eval.mjs check --root skills` reports no
   findings and existing `check-eval-run` output/exit semantics for current
   fixtures are preserved.
8. `contracts/evidence/README.md` names the trust/regrading/identity limits
   explicitly and maps each inventoried helper to reuse/adapt/defer, and
   `spec-check` reports no errors.

## Open Questions

- **Should the trusted-producer set be a parameter or a file?** The first slice
  passes it as an argument to the validator; a persisted trust registry is a
  later decision if #38 needs one.
- **Do `PolicyDigest` and `FixtureDigest` need separate fields or one inputs
  list?** This slice defines both via `inputs` with typed refs plus
  `policy_digest`; revisit only if conformance fixtures show ambiguity.

## Prompt Notes

- Requirements: one vocabulary, pure validation, named rejections, separate
  execution/grading identity, one real producer/consumer path, frozen harness
  untouched, existing helper defaults preserved.
- Entities: Observation, PredicateResult, EvidenceReceipt, Subject, Producer,
  execution identity, grading identity, evidence basis, derived_from, gate
  decision, regrade eligibility (canonical terms in `docs/glossary.md`).
- Approach: inventory first, then schema, validator/tests, thin adapter/path,
  docs.
- Structure: `contracts/evidence/`, `scripts/lib/evidence-contract.{mjs,test.mjs}`,
  `scripts/lib/evidence-adapter.{mjs,test.mjs}`,
  `docs/strategy/v2/evidence-inventory.md`, bounded
  `scripts/check-eval-run.mjs` wiring; leave `scripts/check-evidence.mjs` and
  `scripts/eval.mjs` untouched.
- Norms: stdlib-only; JSON stdout/stderr not relevant yet; no new deps; English;
  no invented measured claims; unknown explicit, never fabricated.
- Safeguards: do not touch `eval.mjs`, pdlc files or stored runs; never treat
  schema validity as authenticity; never turn unknown into pass; never
  overwrite historical results; keep existing helper output/exit semantics.
- Tests: `node --test scripts/lib/evidence-contract.test.mjs`,
  `node --test scripts/lib/evidence-adapter.test.mjs`, `spec-check`,
  `eval.mjs check --root skills`, `check-sensor-parity.mjs`,
  existing `check-evidence`/`check-eval-run` tests.
