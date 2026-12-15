---
id: SPEC-0121
title: The evidence contract is portable and rejects invalid receipts
status: ready
priority: P0
task: TASK-146
milestone: V2.0.0
capabilities: [evidence, evals]
created_at: 2026-12-15
updated_at: 2026-12-15
source_docs:
  - backlog/tasks/task-146 - v2-shared-evidence-contract-and-portable-protocol.md
  - https://github.com/ricardowendell/agent-skills/issues/37
  - docs/strategy/v2/reconciliation.md
  - docs/strategy/v2/agent-skills-capability-reference.md
  - docs/strategy/v2/capability-implementation-languages.md
  - docs/milestones/V2.0.0.md
related_decisions: []
depends_on: []
blocks: []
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
  - scripts/lib/evidence-contract.mjs
  - scripts/lib/evidence-contract.test.mjs
  - docs/specs/active/SPEC-0121-shared-evidence-contract.md
tests:
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0121-shared-evidence-contract.md
  - node --test scripts/lib/evidence-contract.test.mjs
  - node scripts/eval.mjs check --root skills
  - node scripts/check-sensor-parity.mjs
---

# SPEC-0121: The evidence contract is portable and rejects invalid receipts

> **First v2 spec.** Groomed 2026-12-15 for horizon `V2.0.0` (issue #37, portfolio M0).
> It defines the contract and fixtures only; no existing helper is migrated and
> the frozen eval mechanism is not touched.

## Purpose

The repository already produces evidence in several places — the evidence-doc
checker, spec and policy hashes, the eval runner, decision/correction contracts
and the run metrics sidecars — but each uses its own shape and vocabulary. So
"passed", "not run", "stale", "wrong subject" and "came from an untrusted tool"
need a reader to inspect each producer separately. Before adding any new
mechanism, one portable vocabulary has to say what a receipt is, what its
outcomes mean and what validation can and cannot prove.

## User Outcome

A reader, script or later consumer of the evidence contract can validate a
receipt against one versioned schema and one pure validator, see why an invalid
receipt was rejected (malformed, stale, mismatched, untrusted producer, or
unknown required predicate), and know from the trust-boundary note which claims
remain unproven. Existing skills and the eval runner keep working unchanged.

## Scope

- **F0 — inventory.** Write `docs/strategy/v2/evidence-inventory.md` mapping the
  existing evidence producers/contracts (`scripts/check-evidence.mjs`,
  `scripts/spec-check.mjs`, `scripts/check-sensor-parity.mjs`,
  `scripts/lib/decision-contract.mjs`, `decision-replay.mjs`,
  `correction-proposal.mjs`, `tdd-signature.mjs`, `prose.mjs`, and the eval/run
  records) to: shape, outcome vocabulary, subject/policy binding, trust stance,
  gap against the new contract, and disposition (reuse, adapt later, defer).
  Reconcile tasks 129, 137 and 139 and say what this slice does not rewrite.
- **F1 — versioned contract.** Add `contracts/evidence/evidence.schema.json`
  (JSON Schema 2020-12) with `$defs` for Observation, PredicateResult and
  EvidenceReceipt, plus the common envelope: `kind`, `schema_version`, `id`,
  `revision`, `created_at`, `producer` (name + version), `subject` (repo id,
  base/tree digest), `inputs` (artifact refs + digests), `policy_digest`, and
  `payload`. `PredicateResult.result` is exactly `pass | fail | unknown | error |
  not_applicable`; no field conflates certainty, severity or outcome.
- **F2 — pure validator and gate.** Add `scripts/lib/evidence-contract.mjs`
  with no runtime dependency: a strict validator for a parsed receipt against
  the schema's core rules, explicit rejection codes, and a pure gate evaluator
  over a required-predicate list returning `allow | deny | incomplete |
  requires_approval`. `allow` requires every applicable required predicate to
  be `pass`; any `fail` yields `deny`; any missing, stale, malformed, `unknown`
  or `error` required predicate yields `incomplete` (never `allow`); an
  otherwise pass with an unverified approval requirement yields
  `requires_approval`. Input/receipt validation checks: subject revision,
  policy digest and fixture/input digest match; stale or mismatched inputs are
  reported by name; a producer outside the caller-supplied trusted set is
  rejected as untrusted. Schema validity alone never establishes authenticity.
- **F3 — fixtures and tests.** Add the valid receipt fixture and one fixture per
  rejection class (malformed missing producer, stale subject, mismatched policy,
  forged/untrusted producer, required predicate unknown), each with the
  validator's expected reason code. `scripts/lib/evidence-contract.test.mjs`
  uses only `node:test`/`node:assert`, proves every invalid fixture is rejected
  for the named reason, the valid fixture passes, `unknown`/`error` required
  predicates cannot pass a gate, deterministic output on repeat, and no network
  or filesystem mutation.
- **F4 — trust boundary and migration.** Write `contracts/evidence/README.md`
  stating what validation cannot prove (authenticity/authority beyond the
  trusted-producer set, model judgment, environment correctness, code
  execution), how a receipt binds its subject/policy/fixture, and the migration
  route from each inventoried helper to this vocabulary (reuse/adapt/defer).
**Blast radius.** New contract, fixtures, docs and two test/validator files. No
edit to `scripts/eval.mjs`, `scripts/spec-check.mjs`,
`scripts/check-evidence.mjs`, existing helpers, skills, pdlc policy or
dependencies.

## Non-Goals

- **No harness unfreeze.** No new assertion/matcher kind, `eval.mjs` command or
  flag, pdlc stage, isolation layer or store schema; the freeze from SPEC-0081
  still binds.
- **No migration or rewrite of existing helpers.** The inventory names their
  future disposition; none is edited in this slice.
- **No CLI, daemon or enforcement gate.** The validator and gate are pure
  library functions; wiring into pdlc, CI or a skill belongs to #38.
- **No exceptions, approval workflow, signature/attestation or network trust
  model.** `requires_approval` is a result value only; signatures and protected
  CI are later decisions.
- **No model calls, paid draws or measured performance claim.**
- **No new runtime dependency.** JSON Schema is a data artifact; validation is
  implemented with the existing Node runtime.

## Flow

1. Read the existing helpers and task-129/137/139 records; write the inventory
   with concrete file/function references and gaps.
2. Freeze the JSON Schema and reason-code vocabulary; keep IDs/versions
   explicit and deterministic.
3. Implement the pure validator and gate evaluator without touching existing
   scripts; keep all outcomes and rejections named.
4. Write valid/invalid fixtures and tests; prove unknown required predicates
   cannot pass and stale/mismatched/untrusted receipts are rejected.
5. Write the trust-boundary/migration README.
6. Run the named tests, `spec-check`, lint/parity and `eval.mjs check`.

## Acceptance Criteria

1. `docs/strategy/v2/evidence-inventory.md` covers every helper named in F0 and
   tasks 129/137/139, with shape, outcome vocabulary, subject/policy binding,
   trust stance, gap and disposition for each; it states nothing is rewritten.
2. `contracts/evidence/evidence.schema.json` declares `schema_version`, the
   common envelope fields and the three `$defs`, with `result` constrained to
   exactly `pass`, `fail`, `unknown`, `error`, `not_applicable`.
3. `scripts/lib/evidence-contract.mjs` exports a validator and pure gate
   evaluator; schema validity alone cannot yield `pass` for an untrusted
   producer, and `unknown`, `error`, missing or stale required predicates
   produce `incomplete`, never `allow`.
4. The six fixtures are present; the valid one is accepted and each invalid one
   is rejected with its named reason (malformed, stale, mismatched, untrusted,
   unknown-required).
5. `node --test scripts/lib/evidence-contract.test.mjs` passes and covers
   determinism, every rejection class and the no-unknown-pass invariant.
6. Existing behaviour is untouched: `git diff --name-only` for the change adds
   no edit to `scripts/eval.mjs`, existing helpers, skills, pdlc policy or
   `package.json`; `node scripts/eval.mjs check --root skills` still reports no
   findings.
7. `contracts/evidence/README.md` names the trust limits explicitly and maps
   each inventoried helper to reuse/adapt/defer, and `spec-check` reports no
   errors.

## Open Questions

- **Should the trusted-producer set be a parameter or a file?** The first slice
  passes it as an argument to the validator; a persisted trust registry is a
  later decision if #38 needs one.
- **Which existing helper migrates first?** The inventory records candidates;
  the actual adapter belongs to #38 and must not change existing helper output
  before a caller consumes it.
- **Do `PolicyDigest` and `FixtureDigest` need separate fields or one inputs
  list?** This slice defines both via `inputs` with typed refs plus
  `policy_digest`; revisit only if conformance fixtures show ambiguity.

## Prompt Notes

- Requirements: one vocabulary, pure validation, named rejections, frozen
  harness untouched.
- Entities: Observation, PredicateResult, EvidenceReceipt, SubjectReference,
  Producer, trusted-producer set, gate decision.
- Approach: inventory first, then schema, validator/tests, docs.
- Structure: `contracts/evidence/`, `scripts/lib/evidence-contract.{mjs,test.mjs}`,
  `docs/strategy/v2/evidence-inventory.md`.
- Norms: stdlib-only; JSON stdout/stderr not relevant yet; no new deps; English;
  no invented measured claims.
- Safeguards: do not touch `eval.mjs`, pdlc files, existing helpers or skills;
  never treat schema validity as authenticity; never turn unknown into pass.
- Tests: `node --test scripts/lib/evidence-contract.test.mjs`,
  `spec-check`, `eval.mjs check --root skills`, `check-sensor-parity.mjs`.
