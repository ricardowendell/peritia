---
spec: SPEC-0178
spec_sha: 1faf3ed7add0e08ba310e24ada088262dd0e87b69d231bde8350e12f46d2a38f
contract_sha: 2242b7f207a2f1c0d6294a67c3e12d0b4ce676fbeb05238af286c3978e861d27
---

# Implementation Prompt: SPEC-0178 Schema tooling and commodity library evaluation spike

## Source Spec

- docs/specs/active/SPEC-0178-schema-tooling-spike.md

## Requirements

- [required] [OB-1] MUST compare baseline A, JSON Schema-first generated-TS + Ajv B, and TypeBox + Ajv C on frozen real EvidenceReceipt and small ReviewPacket fixtures, and existing canonical JSON vs RFC 8785 JCS golden vectors, with reproducible isolated measurements (source: SPEC-0178 OB-1).
- [required] [OB-2] MUST record exact versions/licenses/footprint/import closure/Node-platform, owned LOC/duplicate definitions, parity/diagnostic/type behavior, startup and throughput/memory with raw samples/limits, and canonical bytes/errors (source: SPEC-0178 OB-2).
- [required] [OB-3] MUST deliver a decision matrix/no-adopt option/risk mitigation/recommendation and draft ADR direction; no adoption (source: SPEC-0178 OB-3).
- [required] [OB-4] MUST NOT modify repo dependencies/package files, normative contracts/validators/fixtures/history, policy/CI/hooks, runtime validators, use runtime network/schema fetch/dynamic untrusted code, paid/model/network draw or tag; no coercion/defaults/field removal; no optional fast-check/Commander/mdast/Execa/Biome mini-spikes (source: SPEC-0178 OB-4).
- [suggested] [OB-5] SHOULD use isolated temp installs and freeze oracle expectations before runs (source: SPEC-0178 OB-5).
- [required] Cover frozen fixtures/golden oracle, isolated A/B/C + canonical measurements, decision matrix/recommendation/draft ADR direction, exact evidence/commands/limits (source: SPEC-0178 Scope F0–F2).

## Entities

- [required] Arm A current JSON Schema + handwritten validators, Arm B JSON Schema-first generated TS + Ajv 2020-12, Arm C TypeBox + Ajv, EvidenceReceipt, ReviewPacket/Findings/Verdict subset, JSON Schema 2020-12, structural vs semantic/contextual/policy validation, RFC 8785 JCS, canonical golden vectors, historical digests, candidate versions/licenses/footprint/import closure, diagnostics, measurement matrix/weights/hard constraints, no-adopt, draft ADR (source: SPEC-0178 Prompt Notes Entities).

## Approach

- [required] Read SPEC-0177 inventory/#108 protocol/current schema/tests; freeze fixtures/golden oracle; provision candidates isolated in temp dirs; run A/B/C and canonical measurements reproducibly; write decision matrix/recommendation/evidence limits; run gates/spec-check; no repo package/config changes (source: SPEC-0178 Prompt Notes Approach).

## Structure

- [write] `docs/analysis/architecture/schema-tooling-fixtures.json` (source: SPEC-0178 files)
- [write] `docs/analysis/architecture/schema-tooling-spike.md` (source: SPEC-0178 files)
- [write] `docs/evals/schema-tooling.md` (source: SPEC-0178 files)
- [write] `docs/specs/active/SPEC-0178-schema-tooling-spike.md` (source: SPEC-0178 files)
- [read] `docs/architecture.md` (source: SPEC-0178 source docs)
- [read] `docs/decisions/ADR-0007-modular-node-typescript-core.md` (source: SPEC-0178 source docs)
- [read] `docs/decisions/ADR-0008-narrow-pure-kernel.md` (source: SPEC-0178 source docs)
- [read] `docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md` (source: SPEC-0178 source docs)
- [read] `contracts/evidence/README.md` (source: SPEC-0178 source docs)
- [read] `contracts/evidence/evidence.schema.json` (source: SPEC-0178 source docs)
- [read] `contracts/review/README.md` (source: SPEC-0178 source docs)
- [read] `docs/specs/active/SPEC-0177-schema-typing-inventory.md` (source: SPEC-0178 source docs)
- [read] `backlog/tasks/task-201 - architecture-evaluate-schema-tooling-and-commodity-libraries-against-evidence-review-contracts.md` (source: SPEC-0178 source docs)

## Operations

- [required] Step 1: Read #106 inventory/#108 protocol/current schema/tests; freeze fixtures/golden oracle/hard constraints/measurement commands. Step 2: Provision candidates isolated in temp dirs (record versions/licenses/lockfiles/footprint/closure) and run A/B/C parity/diagnostics/types/startup/throughput/memory. Step 3: Run canonical JSON vs JCS golden vectors/historical compatibility checks; record raw output/errors. Step 4: Write decision matrix/recommendation/draft ADR direction and evidence commands/results/limits; update spec Results/status implemented; run gates and spec-check `--base HEAD~1`; confirm only 4 files changed. (source: SPEC-0178 Scope F0–F2, AC-1–AC-4)

## Norms

- [required] Model-free spike, honest evidence/no fabricated scores; preserve historical digests; isolated provisioning; Conventional Commit locally, no push (source: SPEC-0178 Prompt Notes Norms).

## Safeguards

- [required] Do not modify repo package/lockfile/dependency policy or normative contracts/validators/schema/frozen fixtures/history; no adoption/auto-ADR/policy/CI change; no runtime network/schema fetch/dynamic untrusted code/secrets egress/model/paid draw; restore temp dirs and keep repo clean; optional mini-spikes deferred (source: SPEC-0178 Non-Goals/Safeguards).

## Verification

- [required] [AC-1] Verify frozen fixtures/golden vectors/protocol define real evidence/review/adversarial/canonical cases, digests and independent oracle expectations reproducibly. (source: SPEC-0178 AC-1)
- [required] [AC-2] Verify isolated A/B/C comparison records candidate versions/licenses/lockfiles/footprint/closure/Node-platform, owned LOC/duplicate definitions, parity/diagnostics/types, startup and throughput/memory raw samples/limits, canonical bytes/errors/historical digests. (source: SPEC-0178 AC-2)
- [required] [AC-3] Verify decision matrix with measured evidence, no-adopt option, risks/mitigations, recommendation and draft ADR direction only; deferred mini-spikes named. (source: SPEC-0178 AC-3)
- [required] [AC-4] Verify evidence commands/results/sample sizes/noise/limits, no repo package/config/contract/fixture/history changes, only 4 files changed; run listed gates and `spec-check --base HEAD~1`, update Results/status. (source: SPEC-0178 AC-4)

Done when every acceptance criterion passes, listed gates are green with only declared files changed, and this spec's Results and status are updated.
