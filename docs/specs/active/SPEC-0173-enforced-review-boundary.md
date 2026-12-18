---
id: SPEC-0173
title: Enforced review boundary with current-subject binding, producer provenance and explicit authority
status: implemented
priority: high
milestone: V2.20.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-196
profile: feature
created_at: 2026-12-17
updated_at: 2026-12-17
source_docs:
  - backlog/tasks/task-196 - review-enforce-current-subject-binding-provenance-and-explicit-authority-at-the-review-gate-boundary.md
  - https://github.com/ricardowendell/peritia/issues/107
  - https://github.com/ricardowendell/peritia/issues/106
  - https://github.com/ricardowendell/peritia/issues/38
  - https://github.com/ricardowendell/peritia/issues/37
  - docs/glossary.md
  - docs/architecture.md
  - docs/decisions/ADR-0003-portable-review-gate.md
  - docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
  - docs/cli.md
  - contracts/review/README.md
  - contracts/evidence/README.md
  - docs/evals/review-gate-integration.md
  - docs/evals/review-enforcement-behavior.md
  - docs/specs/active/SPEC-0126-review-packet-gate.md
depends_on: []
blocks:
  - SPEC-0174-relevant-evidence-lineage
files:
  - scripts/lib/review-gate.mjs
  - scripts/lib/evidence-contract.mjs
  - scripts/check-review-gate.mjs
  - scripts/lib/review-gate.test.mjs
  - scripts/lib/evidence-contract.test.mjs
  - scripts/lib/review-integration.test.mjs
  - bin/peritia.mjs
  - docs/cli.md
  - contracts/review/README.md
  - docs/analysis/evidence/enforcement-boundary.md
  - docs/evals/evidence-enforcement.md
  - docs/specs/active/SPEC-0173-enforced-review-boundary.md
tests:
  - node --test scripts/lib/review-gate.test.mjs
  - node --test scripts/lib/evidence-contract.test.mjs
  - node --test scripts/lib/review-integration.test.mjs
  - node --test scripts/lib/*.test.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0173-enforced-review-boundary.md
---

# SPEC-0173: Enforced review boundary with current-subject binding, producer provenance and explicit authority

> **V2.20 evidence-integrity slice (#107 I1/I2/I5, split from #107).** Adds an
> explicit enforced review boundary separate from the existing pure assessment
> gate, with independently observed current facts, producer provenance
> classification, external authority and documented enforcement exits. Preserves
> pure assessment behavior, the 13 frozen review fixtures and the frozen E3
> corpus. No PKI, new dependency, merge authority, schema migration or runtime.

## Purpose

The current review boundary is an offline assessment over a self-contained
`ReviewPacket`: `evaluateReviewGate` binds receipts to
`packet.subject.reviewed_subject_digest` and `packet.policy_digest`, and
`check-review-gate.mjs` exits 0 for every computed decision. That is useful for
E1/E3 replay, but it is not current authorization: a self-consistent historical
packet can still allow after the source, spec or policy changes, a removed
required check is not detected from the packet, edited packets can recompute
their own hashes, `--input` fixtures carry embedded `trustedProducers` and
`authorizedExceptions`, and an expiring exception is not checked when `now` is
absent. Producer allowlisting is self-declared compatibility metadata, not
provenance. Review enforcement needs an explicit boundary that observes current
facts separately from the packet and takes caller authority independently.

## User Outcome

A caller can still run offline assessment over archived packets and fixtures
with unchanged decisions and exits. A caller that chooses explicit enforcement
supplies current observed subject/spec/policy/required-check/input facts and
external authority separately; the enforcement boundary re-observes immediately
before deciding and marks a missing observation `incomplete`, a stale or
mismatched packet/check/spec/policy `deny`, and self-authored or unobserved
receipts untrusted for enforcement. Enforced mode returns documented nonzero
exits for deny, incomplete or requires-approval, validates current time for
expiring exceptions, never derives authority from packet/fixture content, and
never merges or writes state.

## Scope

- **F0 — explicit enforced boundary and provenance model
  (`scripts/lib/review-gate.mjs`, `scripts/lib/evidence-contract.mjs`).**
  - Preserve the pure `evaluateReviewGate` assessment path and its outputs for
    the 13 frozen review fixtures and frozen E3 base corpus. Do not rewrite
    frozen review fixtures, `contracts/review/e3/` or historical evidence.
  - Add an exported explicit enforced evaluation boundary (separate from the
    assessment function) that takes the packet/findings/verdict plus
    **separately supplied current observations** — observed subject
    (base/head/working-tree/reviewed digest), observed spec id/digest/scope/AC
    identity, observed check definitions and policy digest, relevant input
    closure and observed receipt handover — and **caller authority** (trusted
    producers, authorized exceptions, required-check authority, valid current
    time). It must not read required checks, policy, subject or trust from the
    packet/fixture as authoritative input.
  - Enforced behavior:
    - missing/unavailable observation yields `incomplete` with an explicit
      reason; missing required check definitions or unverifiable input closure
      yields `incomplete`;
    - observed subject/spec/policy/check-definition mismatch or removal versus
      the packet yields `deny` with explicit stale/mismatch/removed-check
      reasons;
    - a removed required check, edited packet with recomputed hashes, or
      internally consistent historical packet after source/spec/policy edit
      never yields `allow`; archived assessment remains distinct from current
      authorization;
    - exceptions must match approved predicate/subject/spec/policy/scope and
      external authority; no producer may self-waive; expiring exceptions in
      enforced mode require an independently supplied valid `now` (missing or
      invalid time yields `incomplete`/`deny`, never silent `allow`/approval).
  - Add explicit producer provenance classification — `declared`,
    `structurally_validated`, `observed`, `independently_verified`, optionally
    `attested` — with the existing allowlist retained as compatibility/trust
    configuration rather than authentication. A protected caller-controlled
    adapter/receipt handover may mark receipts `observed` or
    `independently_verified`; receipts embedded/self-authored in a packet or
    fixture are at most declared/structurally validated and are rejected as
    observed in enforced mode. No default PKI or signature service; document
    the trust boundary and residual risk when agents share workspace/process
    permissions.
- **F1 — thin effectful CLI boundary (`scripts/check-review-gate.mjs`,
  `bin/peritia.mjs`).**
  - Preserve assessment CLI behavior and exit contract (`0` for any computed
    assessment decision, `2` usage/read/JSON/argument errors; `--input` fixture
    mode remains assessment/test-only). Never derive enforcement authority from
    `--input` embedded `gateOptions`; explicit trusted test invocation may still
    evaluate frozen fixtures in assessment mode.
  - Add a documented explicit enforcement mode/option (`--enforce`, with
    final flag names documented in `--help` and `docs/cli.md`). The wrapper
    forwards argv unchanged; help/docs stay accurate and enforced exits are
    tested and documented: `0` only for `allow`, `1` for `deny`/`incomplete`/
    `requires_approval`, `2` for invalid invocation/read/observation error.
    Assessment remains `0` for any computed decision and `2` for errors. It is
    read-only for repository state, never merges, pushes, writes approvals or
    calls a model/network.
  - The enforced mode itself performs fresh read-only local observation of
    current subject/spec/policy/required-check facts immediately before the
    decision using a protected caller-controlled adapter/receipt handover and
    caller-supplied check descriptors (reusing collector logic where practical;
    a separate observation JSON file is not an enforcement authority source).
    Packet-embedded receipts remain claims only, never observed execution;
    reject fixture `--input`/embedded `gateOptions` as enforcement authority.
    Validate `--now`/time input as a real timestamp whenever supplied (invalid
    timestamp is a usage/read error, never a silent pass) and require an
    independent valid `now` when an exception has an expiry in enforced mode
    (missing/invalid time yields `incomplete`/usage error, never silent
    `allow`/approval).
- **F2 — protocol, CLI contract and model-free evidence
  (`docs/analysis/evidence/enforcement-boundary.md`,
  `docs/evals/evidence-enforcement.md`, `contracts/review/README.md`,
  `docs/cli.md`).**
  - Define assessment vs enforcement, observed facts, provenance levels,
    allowed/denied/incomplete/approval outcomes, external authority input,
    fixture/test boundary, time/expiry rules, exit codes and no-merge boundary.
    Document the threat model, allowlist-not-authentication, protected handover
    assumption and residual risks (shared workspace/process permissions,
    forged local files without a protected boundary, no signature/attestation
    claim).
  - Record exact model-free test commands/results and limitations, including
    edited/recomputed packets, removed required check, stale source/spec/policy,
    missing observation, fixture/embedded authority rejection, self-authored
    receipt rejection, external authority precedence, expiring exception with
    missing/invalid/valid time, assessment/enforcement exits and wrapper parity.
  - Update `docs/cli.md` review gate contract and `bin/peritia.mjs` help so the
    added enforcement mode and exits are truthful; keep existing assessment
    docs accurate.

## Non-Goals

- No signed attestations, PKI, certificate/key management, signature scheme,
  remote service or default crypto trust; no claim that local file/CLI input is
  protected from a caller with equal workspace/process permissions.
- No full #106 architecture layout, shared schema version migration, check
  harness, new DSL, policy engine or runner; schema/lineage changes belong to
  SPEC-0174, collector path/effect hardening to SPEC-0175.
- No change to implementation-receipt validation/relevance, evidence schema
  parity, review collector internals, frozen review fixtures/E3 artifacts,
  historical evidence, pdlc state machine or merge authority.
- No new skill, CLI framework, runtime dependency, model/network/paid draw,
  policy change, CI/hook change, write/apply operation or release tag.

## Acceptance Criteria

1. Existing pure assessment behavior and outputs remain intact on the 13
   frozen review fixtures and existing tests; an explicit enforced boundary is
   exported and tested with separately supplied observed current
   subject/spec/policy/required-check/input facts and caller authority. Missing
   observation yields incomplete; stale source/spec/policy, edited packet with
   recomputed hashes, removed required check or mismatch denies; packet/fixture
   cannot choose policy/required checks or override external authority.
2. Producer provenance classification is explicit (`declared`,
   `structurally_validated`, `observed`, `independently_verified`, optional
   `attested`); allowlist remains compatibility metadata, protected
   caller-controlled handover is required for observed/independently-verified
   receipts, and self-authored/embedded receipts never count as observed in
   enforced mode; `--input` fixture/embedded `gateOptions` cannot supply
   enforcement authority. Threat model and residual shared-permission risks are
   documented.
3. Assessment CLI exits remain `0`/`2` with `--input` assessment-only;
   explicit enforcement mode is implemented, forwarded by `bin/peritia.mjs`,
   and documented with tested `0` only for `allow`, `1` for `deny`/`incomplete`/
   `requires_approval`, and `2` for invalid/error; enforced mode freshly
   observes current facts locally through the protected caller-controlled
   adapter/handover using caller-supplied descriptors (not a separate
   observation JSON authority input); `--now` timestamps are validated whenever
   supplied and expiring exceptions without independent valid time never
   silently allow/approve; exceptions are scoped to approved predicates/
   subject/spec/policy/external authority with no producer self-waiver; no
   write, merge, push, model or network behavior is added.
4. `docs/analysis/evidence/enforcement-boundary.md`,
   `docs/evals/evidence-enforcement.md`, `contracts/review/README.md`,
   `docs/cli.md` and wrapper help are updated with protocols, commands,
   results and honest limits. Only the 12 declared files change; listed tests,
   full lib tests, `check-evidence` and `spec-check` pass.

## Open Questions

None.

## Prompt Notes

- Requirements: The implementation MUST preserve pure assessment behavior for
  frozen review fixtures and E3 artifacts. It MUST add an explicit enforced
  review boundary taking separately observed current subject/spec/policy/
  required-check/input facts and caller authority, with enforced CLI mode
  freshly observing locally through a protected caller-controlled adapter/
  receipt handover using caller-supplied check descriptors rather than a
  separate observation JSON authority file. It MUST reject missing
  observations as incomplete and stale/mismatched/removed-check/recomputed-
  packet cases as deny. It MUST NOT let a packet or fixture choose mandatory
  checks/policy/authority or make self-authored receipts observed. It MUST make
  producer provenance classification explicit while retaining the allowlist as
  compatibility configuration. It MUST validate time inputs whenever supplied
  and require independent valid `now` for expiring exceptions in enforced mode.
  It MUST preserve assessment exits and add enforced exits `0` only allow, `1`
  deny/incomplete/requires_approval, `2` invalid/error with no merge/write/
  model/network. It MUST NOT add PKI, runtime dependency, schema migration,
  collector/schema changes, new skill, policy/CI change or tag. It SHOULD reuse
  existing review/evidence helpers and collector logic and vocabulary.
- Entities: ReviewPacket, ReviewFindings, ReviewVerdict, ReviewGateDecision,
  Evidence receipt, Producer, Subject, Gate, Review exception, Approval,
  observed current facts, caller authority, provenance levels (declared,
  structurally_validated, observed, independently_verified, optional attested),
  protected caller-controlled adapter/receipt handover, assessment vs enforced
  mode, expiring exception, exit codes.
- Approach: Inspect existing `review-gate.mjs`, `evidence-contract.mjs`,
  `check-review-gate.mjs`, `bin/peritia.mjs`, frozen fixtures/E3 and review
  docs; design the enforced boundary and provenance model without breaking pure
  assessment; implement thin CLI enforcement/adapter; update docs/help; add
  deterministic model-free tests; record evidence; run gates.
- Structure: `scripts/lib/review-gate.mjs`, `scripts/lib/evidence-contract.mjs`,
  `scripts/check-review-gate.mjs`, `scripts/lib/review-gate.test.mjs`,
  `scripts/lib/evidence-contract.test.mjs`,
  `scripts/lib/review-integration.test.mjs`, `bin/peritia.mjs`,
  `docs/cli.md`, `contracts/review/README.md`,
  `docs/analysis/evidence/enforcement-boundary.md`,
  `docs/evals/evidence-enforcement.md`, this spec. No collector/schema/
  implementation-receipt changes.
- Operations: Step 1 inspect current gate/provenance/CLI/fixture behavior and
  freeze compatibility expectations. Step 2 add explicit provenance
  classification and enforced boundary pure logic with caller-supplied current
  observations/authority and missing/stale/removed-check/exception-time tests.
  Step 3 add enforcement mode to `check-review-gate.mjs`, keep assessment
  fixture behavior, update wrapper help/docs and add CLI/wrapper parity tests.
  Step 4 write protocol/evidence docs with exact commands/results/limits; run
  listed gates and `spec-check --base HEAD~1`; confirm only 12 files changed.
- Norms: Strict pure domain vs explicit effects per `docs/architecture.md`;
  Node 24 ESM, model-free, deterministic; concise docs truthfully distinguishing
  assessment from current authorization; no fabricated security claims; commit
  locally with Conventional Commits, no push.
- Safeguards: Do not rewrite frozen review fixtures, `contracts/review/e3/`
  or historical evidence. Never treat fixture `--input` or embedded
  `gateOptions` as enforcement authority. Never claim cryptographic identity,
  sandbox or merge authority. Never mutate repository state or global config;
  no new dependency/skill/runner/model/network/paid draw; restore temp artifacts.
- Tests: Pure tests for enforced boundary missing/stale/mismatched/removed
  check/recomputed packet/exception time and provenance classes; evidence
  contract tests for provenance classification/allowlist separation; CLI tests
  for assessment compatibility, fixture authority rejection, enforced exits,
  external authority precedence and ignored embedded authority; frozen 13
  fixtures/E3 preservation; full lib tests; `check-evidence`; `spec-check`.

## Results

Implemented the dedicated enforced review boundary without changing pure
assessment outputs on the 13 frozen review fixtures or the frozen E3 corpus.

- `scripts/lib/evidence-contract.mjs` exports explicit producer provenance
  levels (`declared`, `structurally_validated`, `observed`,
  `independently_verified`, optional reserved `attested`), protected
  caller-controlled receipt handover creation/reading/classification, and keeps
  the trusted-producer allowlist as compatibility trust configuration rather
  than authentication. Plain packet/fixture JSON cannot forge a protected
  handover; embedded receipts remain at most `structurally_validated` and are
  never observed in enforced mode.
- `scripts/lib/review-gate.mjs` adds `evaluateEnforcedReviewBoundary` separate
  from `evaluateReviewGate`. It takes separately supplied observed subject/
  spec/policy/diff/check-definition/input-closure/receipt-handover facts and
  caller authority (trusted producers, authorized exceptions, required-check
  authority, validated current time). Missing observation/handover/closure/
  check definitions yield `incomplete`; stale subject/spec/policy/diff, removed
  required check, mismatched check definition, edited packet with recomputed
  hashes, unprotected/self-authored provenance or conflicting packet evidence
  yield `deny`. Packet/fixture content cannot choose policy/checks/authority;
  exceptions require external matching records and an independent valid `now`
  whenever they expire.
- `scripts/check-review-gate.mjs` preserves assessment behavior and `0`/`2`
  exits with `--input` assessment-only, and adds `--enforce` freshly observing
  current facts locally through the protected adapter/handover using
  caller-supplied check descriptors and exported collector helpers (no separate
  observation JSON authority input). Enforced exits are `0` only for `allow`,
  `1` for `deny`/`incomplete`/`requires_approval`, `2` for invalid
  invocation/read/observation error; `--now` is validated whenever supplied,
  writes/merge/push/model/network behavior is absent, and repository state is
  read-only.
- `bin/peritia.mjs` help and `docs/cli.md` describe the enforced mode, flags,
  authority separation and exits; the wrapper forwards argv unchanged.
  `contracts/review/README.md`,
  `docs/analysis/evidence/enforcement-boundary.md` (assessment vs enforcement,
  provenance levels, protected handover/threat model, shared-permission
  residual risks, allowlist not auth, time/expiry, fixture boundary, exits/no
  merge) and `docs/evals/evidence-enforcement.md` (exact commands/results/
  limits) are updated.
- Verification: `node --test scripts/lib/review-gate.test.mjs` 12/12 pass,
  `node --test scripts/lib/evidence-contract.test.mjs` 10/10 pass,
  `node --test scripts/lib/review-integration.test.mjs` 9/9 pass,
  `node --test scripts/lib/*.test.mjs` 408/408 pass,
  `node scripts/check-evidence.mjs` 6 documents 0 errors/0 warnings, and
  `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0173-enforced-review-boundary.md --base HEAD~1`
  contract holds. Zero paid draws/model/network; only the 12 declared files
  changed.
