---
spec: SPEC-0167
spec_sha: 05a04d25334d57a75dda4f25cb297a97bc8b400209258f604cfcd582e02fd8be
contract_sha: 7e60e776df6c79b4b90089366e9beb58a3131b84f26d64174a6eeb7bafb5fb38
---

# Implementation Prompt: SPEC-0167 Bounded architecture and documentation assurance slice

## Source Spec

- docs/specs/active/SPEC-0167-architecture-assurance.md

## Requirements

- [required] [OB-1] MUST make existing audit skill contracts explicit for ArchitectureFacts/DebtRegister and DocumentationClaimSet/DriftReport (source: SPEC-0167 OB-1).
- [required] [OB-2] MUST freeze and execute the model-free pilot using accepted `kernel-inward-only` provenance/scope/tool binding and healthy/violating/irrelevant/stale-claim/future-doc cases (source: SPEC-0167 OB-2).
- [required] [OB-3] MUST record exact commands, timing/latency, false positives, evidence completeness/rework vs review-only and unknown/missing/stale/error handling (source: SPEC-0167 OB-3).
- [required] [OB-4] MUST NOT add an engine/schema/scanner/runtime dependency, change policy/CI/`.dependency-cruiser.mjs`, or promote policy automatically (source: SPEC-0167 OB-4).
- [suggested] [OB-5] SHOULD keep skill changes concise and reuse existing audit output shapes (source: SPEC-0167 OB-5).
- [required] [OB-6] MUST NOT edit `.dependency-cruiser.mjs`, CI/hooks/policy, source/skills beyond declared docs, runner/corpus or historical evidence; no new engine/dependency/scanner/model/network/paid draw; no automatic policy promotion; leave temp repo probes removed and read-only proof intact (source: SPEC-0167 OB-6).
- [required] Scope: update `skills/audit-code-quality/SKILL.md`, `skills/audit-code-quality/references/architecture.md` and `skills/audit-docs/SKILL.md`; write `docs/analysis/assurance/protocol.md` and `docs/evals/architecture-assurance.md`; update this spec's Results/status; exact declared files only (source: SPEC-0167 Scope F0–F2).
- [required] Pilot invariant `kernel-inward-only` with provenance ADR-0008/docs/architecture.md/.dependency-cruiser.mjs; cases healthy/violating/irrelevant/stale claim/future doc; exact edge/rule actionable finding, corrective recheck, read-only no score, missing/stale/error unknown, no model/network/paid draw (source: SPEC-0167 Scope F1).

## Entities

- [required] ArchitectureFacts, DebtRegister, DocumentationClaimSet, DriftReport, accepted constraint `kernel-inward-only`, provenance/scope/tool binding, healthy/violating/irrelevant probes, stale claim vs intentional evolution vs future intent, false-positive future doc, missing/stale/error unknown, review-only baseline, latency/false-positive/rework/cost (source: SPEC-0167 Prompt Notes Entities).

## Approach

- [required] Read existing audit skills/references/architecture/ADR/boundary evidence; update skills concisely; freeze protocol before probes; run existing dependency-cruiser gate/audit cases with temp probes (restore/cleanup) and record evidence/limitations (source: SPEC-0167 Prompt Notes Approach).
- [suggested] Reuse existing audit output shapes and avoid duplicating review-code/tighten-harness; no new scanner or policy promotion (source: SPEC-0167 Non-Goals).

## Structure

- [write] `skills/audit-code-quality/SKILL.md` (source: SPEC-0167 files)
- [write] `skills/audit-code-quality/references/architecture.md` (source: SPEC-0167 files)
- [write] `skills/audit-docs/SKILL.md` (source: SPEC-0167 files)
- [write] `docs/analysis/assurance/protocol.md` (source: SPEC-0167 files)
- [write] `docs/evals/architecture-assurance.md` (source: SPEC-0167 files)
- [write] `docs/specs/active/SPEC-0167-architecture-assurance.md` (source: SPEC-0167 files)
- [read] `docs/architecture.md` (source: SPEC-0167 source docs)
- [read] `docs/decisions/ADR-0008-narrow-pure-kernel.md` (source: SPEC-0167 source docs)
- [read] `.dependency-cruiser.mjs` (source: SPEC-0167 source docs)
- [read] `docs/evals/architecture-boundaries.md` (source: SPEC-0167 source docs)
- [read] `skills/audit-code-quality/references/deterministic-checks.md` (source: SPEC-0167 source docs)
- [read] `docs/evals/evaluation-protocol.md` (source: SPEC-0167 source docs)

## Operations

- [required] Step 1: Inspect existing audit skill docs/references and architecture/ADR/boundary evidence; define exact ArchitectureFacts/DebtRegister and DocumentationClaimSet/DriftReport additions. (source: SPEC-0167 Scope F0)
- [required] Step 2: Write `docs/analysis/assurance/protocol.md` freezing invariant provenance/scope/tool binding, cases, read-only commands/timings, unknown rules and review-only comparison before probing. (source: SPEC-0167 Scope F1)
- [required] Step 3: Run baseline boundary gate with timing; create temporary violating/irrelevant-change probes and verify exact edge/rule + corrective recheck, restore/delete and prove clean baseline; exercise stale-claim and false-positive future-doc cases with existing audit-docs drift procedure; record exact commands/results/limitations. (source: SPEC-0167 Scope F2)
- [required] Step 4: Update audit skill docs concisely and write `docs/evals/architecture-assurance.md`; update spec Results/status; run validate-skills, check-evidence, lib tests and spec-check `--base HEAD~1`; confirm only 6 declared files changed and no policy/config/code edits. (source: SPEC-0167 AC-1–AC-3)

## Norms

- [suggested] Concise accessible Markdown using existing glossary/evidence vocabulary; design principles Evidence over assertion, Honest degradation, Existing tools first, Human authority, Proportionality, Empirical improvement (source: SPEC-0167 Prompt Notes Norms).
- [required] Commit with Conventional Commits; no push (source: AGENTS.md, worker convention).

## Safeguards

- [required] Do not edit `.dependency-cruiser.mjs`, CI/hooks/policy, source, undeclared skills, runner/corpus or historical evidence; no new engine/dependency/scanner/model/network/paid draw; no automatic policy promotion; remove/restore temp probes and keep read-only proof intact (source: SPEC-0167 Safeguards, Non-Goals).
- [required] Do not fabricate metrics or upgrade judgment to rule; unknown/missing/stale/error never pass; only exact declared files change (source: SPEC-0167 Safeguards).

## Verification

- [required] [AC-1] Inspect audit skill changes for explicit facts/debt and docs-claim/drift boundaries, provenance/scope/tool binding, exact actionable findings, future-intent filtering, unknown handling, no score/facts-vs-judgment separation (source: SPEC-0167 AC-1).
- [required] [AC-2] Inspect protocol/evidence for frozen invariant/cases/commands/results, healthy/violating/irrelevant/stale/future cases, corrective recheck, timing/latency, false positives, evidence completeness/rework vs review-only and limitations (source: SPEC-0167 AC-2).
- [required] [AC-3] Run validate-skills, check-evidence, `node --test scripts/lib/*.test.mjs`, spec-check `--base HEAD~1`; confirm only declared files changed, temp probes removed, baseline green and no engine/schema/scanner/runtime/policy/CI/paid changes (source: SPEC-0167 AC-3).

Done when every acceptance criterion passes, listed gates are green with only declared files changed, and this spec's Results and status are updated.
