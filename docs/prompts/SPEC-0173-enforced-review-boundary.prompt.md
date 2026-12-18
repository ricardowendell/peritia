---
spec: SPEC-0173
spec_sha: 783e7f9c666e32b8bcc3fa833db3287688dec74cb7b903892f5bf7c02197308a
contract_sha: 9596da82f24a97b6dd4c60f446e793622d68608b8aeb04790f1c91b6f1178197
---

# Implementation Prompt: SPEC-0173 Enforced review boundary with current-subject binding, producer provenance and explicit authority

## Source Spec

- docs/specs/active/SPEC-0173-enforced-review-boundary.md

## Requirements

- [required] [OB-1] MUST preserve pure assessment behavior for frozen review fixtures and E3 artifacts (source: SPEC-0173 OB-1).
- [required] [OB-2] MUST add an explicit enforced review boundary taking separately observed current subject/spec/policy/required-check/input facts and caller authority, with enforced CLI mode freshly observing locally through a protected caller-controlled adapter/receipt handover using caller-supplied check descriptors rather than a separate observation JSON authority file (source: SPEC-0173 OB-2).
- [required] [OB-3] MUST reject missing observations as incomplete and stale/mismatched/removed-check/recomputed-packet cases as deny (source: SPEC-0173 OB-3).
- [required] [OB-4] MUST NOT let a packet or fixture choose mandatory checks/policy/authority or make self-authored receipts observed (source: SPEC-0173 OB-4).
- [required] [OB-5] MUST make producer provenance classification explicit while retaining the allowlist as compatibility configuration (source: SPEC-0173 OB-5).
- [required] [OB-6] MUST validate time inputs whenever supplied and require independent valid `now` for expiring exceptions in enforced mode (source: SPEC-0173 OB-6).
- [required] [OB-7] MUST preserve assessment exits and add enforced exits `0` only allow, `1` deny/incomplete/requires_approval, `2` invalid/error with no merge/write/model/network (source: SPEC-0173 OB-7).
- [required] [OB-8] MUST NOT add PKI, runtime dependency, schema migration, collector/schema changes, new skill, policy/CI change or tag (source: SPEC-0173 OB-8).
- [suggested] [OB-9] SHOULD reuse existing review/evidence helpers and collector logic and vocabulary (source: SPEC-0173 OB-9).
- [required] Cover assessment vs enforcement separation, observed facts, provenance levels (`declared`, `structurally_validated`, `observed`, `independently_verified`, optional `attested`), protected handover, expiry/time rules, fixture authority exclusion, CLI help/docs and threat model/evidence docs (source: SPEC-0173 Scope F0–F2).

## Entities

- [required] ReviewPacket, ReviewFindings, ReviewVerdict, ReviewGateDecision, Evidence receipt, Producer, Subject, Gate, Review exception, Approval, observed current facts, caller authority, provenance levels, protected caller-controlled adapter/receipt handover, assessment vs enforced mode, expiring exception, exit codes (source: SPEC-0173 Prompt Notes Entities).

## Approach

- [required] Inspect existing `review-gate.mjs`, `evidence-contract.mjs`, `check-review-gate.mjs`, `bin/peritia.mjs`, frozen fixtures/E3 and review docs; implement the enforced boundary/provenance/CLI mode without breaking pure assessment; add deterministic model-free tests; document evidence and run gates (source: SPEC-0173 Prompt Notes Approach).
- [suggested] SHOULD reuse existing review/evidence helpers, collector observation helpers where practical, and accepted glossary terms without duplicating a policy engine (source: SPEC-0173 OB-9).

## Structure

- [write] `scripts/lib/review-gate.mjs` (source: SPEC-0173 files)
- [write] `scripts/lib/evidence-contract.mjs` (source: SPEC-0173 files)
- [write] `scripts/check-review-gate.mjs` (source: SPEC-0173 files)
- [write] `scripts/lib/review-gate.test.mjs` (source: SPEC-0173 files)
- [write] `scripts/lib/evidence-contract.test.mjs` (source: SPEC-0173 files)
- [write] `scripts/lib/review-integration.test.mjs` (source: SPEC-0173 files)
- [write] `bin/peritia.mjs` (source: SPEC-0173 files)
- [write] `docs/cli.md` (source: SPEC-0173 files)
- [write] `contracts/review/README.md` (source: SPEC-0173 files)
- [write] `docs/analysis/evidence/enforcement-boundary.md` (source: SPEC-0173 files)
- [write] `docs/evals/evidence-enforcement.md` (source: SPEC-0173 files)
- [write] `docs/specs/active/SPEC-0173-enforced-review-boundary.md` (source: SPEC-0173 files)
- [read] `backlog/tasks/task-196 - review-enforce-current-subject-binding-provenance-and-explicit-authority-at-the-review-gate-boundary.md` (source: SPEC-0173 source docs)
- [read] `docs/glossary.md` (source: SPEC-0173 source docs)
- [read] `docs/architecture.md` (source: SPEC-0173 source docs)
- [read] `docs/decisions/ADR-0003-portable-review-gate.md` (source: SPEC-0173 source docs)
- [read] `docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md` (source: SPEC-0173 source docs)
- [read] `docs/cli.md` (source: SPEC-0173 source docs)
- [read] `contracts/review/README.md` (source: SPEC-0173 source docs)
- [read] `contracts/evidence/README.md` (source: SPEC-0173 source docs)
- [read] `docs/evals/review-gate-integration.md` (source: SPEC-0173 source docs)
- [read] `docs/evals/review-enforcement-behavior.md` (source: SPEC-0173 source docs)
- [read] `docs/specs/active/SPEC-0126-review-packet-gate.md` (source: SPEC-0173 source docs)

## Operations

- [required] Step 1 (test red): add pure tests in `scripts/lib/review-gate.test.mjs`/`evidence-contract.test.mjs` for enforcement missing observation, stale source/spec/policy, removed required check, edited packet with recomputed hashes, historical packet after edit, provenance classes/allowlist separation, self-authored receipts not observed, fixture/embedded authority rejection, exception expiry/time and exits; run `node --test scripts/lib/review-gate.test.mjs scripts/lib/evidence-contract.test.mjs` and see the new tests fail before implementation. (source: SPEC-0173 AC-1–AC-3)
- [required] Step 2 (implementation): extend `scripts/lib/evidence-contract.mjs` with explicit provenance classification/protected handover semantics and extend `scripts/lib/review-gate.mjs` with a separate exported enforced boundary using caller-supplied current observations/authority and missing/stale/removed-check rules without changing assessment outputs. (source: SPEC-0173 Scope F0, AC-1–AC-2)
- [required] Step 3 (CLI/wrapper): update `scripts/check-review-gate.mjs` with assessment-compatible behavior plus explicit enforced mode observing current facts locally via protected adapter/handover using caller-supplied descriptors, exact exits 0/1/2, time validation and fixture authority exclusion; update `bin/peritia.mjs` help and add CLI/wrapper parity tests in `scripts/lib/review-integration.test.mjs`. (source: SPEC-0173 Scope F1, AC-3)
- [required] Step 4 (docs/evidence): write `docs/analysis/evidence/enforcement-boundary.md` (assessment vs enforcement, provenance levels, protected handover/trust model, residual shared-permission risks, time/expiry, fixture boundary, exits/no merge), update `contracts/review/README.md` and `docs/cli.md`, and record exact commands/results/limits in `docs/evals/evidence-enforcement.md`; update spec Results/status implemented. (source: SPEC-0173 Scope F2, AC-4)
- [required] Step 5 (verify): run all listed tests, `node --test scripts/lib/*.test.mjs`, `node scripts/check-evidence.mjs`, `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0173-enforced-review-boundary.md --base HEAD~1`; confirm only the 12 declared files change and no frozen fixture/E3/history edits or out-of-scope writes. (source: SPEC-0173 AC-4)

## Norms

- [required] Strict pure domain vs explicit effects per `docs/architecture.md`; Node 24 ESM, deterministic, model-free; concise docs truthfully distinguishing assessment from current authorization; no fabricated security claims; commit locally with Conventional Commits, no push (source: SPEC-0173 Prompt Notes Norms).
- [suggested] SHOULD reuse existing review/evidence helpers and collector observation logic where practical (source: SPEC-0173 OB-9).

## Safeguards

- [required] Do not add signed attestations, PKI, certificate/key management, signature scheme, remote service or default crypto trust; do not claim local files/CLI input are protected from a caller with equal workspace/process permissions (source: SPEC-0173 Non-Goals).
- [required] Do not rewrite frozen review fixtures, `contracts/review/e3/`, historical evidence or existing frozen fixture expectations; never treat fixture `--input`/embedded `gateOptions` as enforcement authority; never claim sandbox or merge authority (source: SPEC-0173 Non-Goals/Safeguards).
- [required] Do not change implementation-receipt/relevance, evidence schema parity, review collector internals, pdlc state machine, global config or policy/CI; no new skill/framework/runtime dependency/model/network/paid draw/tag; restore temporary artifacts (source: SPEC-0173 Non-Goals).

## Verification

- [required] [AC-1] Verify pure assessment behavior/outputs remain intact on the 13 frozen review fixtures and existing tests; verify enforced boundary uses separately supplied observed current subject/spec/policy/required-check/input facts + caller authority, missing observation becomes incomplete, and stale source/spec/policy, recomputed edited packet, removed required check or mismatch denies; packet/fixture cannot choose policy/checks or override authority (source: SPEC-0173 AC-1).
- [required] [AC-2] Verify explicit provenance classification (`declared`/`structurally_validated`/`observed`/`independently_verified`/optional `attested`), allowlist not authentication, protected handover required for observed/independently-verified, self-authored/embedded receipts never observed in enforced mode, fixture `--input`/`gateOptions` cannot supply enforcement authority; verify threat model/residual risks documented (source: SPEC-0173 AC-2).
- [required] [AC-3] Verify assessment exits remain 0/2 with `--input` assessment-only; enforced mode is forwarded by `bin/peritia.mjs` and tested/documented with 0 only allow, 1 deny/incomplete/requires_approval, 2 invalid/error; `--now` always validated when supplied and missing/invalid time for expiring exceptions never silently allows/approves; exceptions scoped/authorized externally with no producer self-waiver; no write/merge/push/model/network behavior (source: SPEC-0173 AC-3).
- [required] [AC-4] Verify `docs/analysis/evidence/enforcement-boundary.md`, `docs/evals/evidence-enforcement.md`, `contracts/review/README.md`, `docs/cli.md` and wrapper help contain protocols/commands/results/limits; run listed tests, full lib tests, `check-evidence` and `spec-check`; confirm only the 12 declared files change and update spec Results/status (source: SPEC-0173 AC-4).

Done when every acceptance criterion passes, listed gates are green with only declared files changed, and this spec's Results and status are updated.
