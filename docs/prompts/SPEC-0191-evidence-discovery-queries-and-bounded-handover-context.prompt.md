---
spec: SPEC-0191
spec_sha: 86ca455c8d2ddd16209f6ac9296421acfff83c8f814ee78f9c5bc0eb9ad23ad4
contract_sha: abd0a3552da4b6f96b7ddbd55eaab60234f6782111d0d0fd704e7450e3b3e5e5
---

# Implementation Prompt: SPEC-0191 Read-only evidence discovery, assurance queries and bounded handover context

## Source Spec

- docs/specs/active/SPEC-0191-evidence-discovery-queries-and-bounded-handover-context.md

## Requirements

- [required] [OB-1] The implementation MUST add pure effect-free strict TypeScript `src/capabilities/evidence/context.ts` deterministic projections/rendering for catalog/status/list/show/explain/pending/context with stable IDs/kinds/ versions/subject/policy/producer/run/spec/check/predicate/lineage/ordering, dedupe/conflict/unsupported/missing/ineligible/unknown/truncated states, no mutable authoritative index/schema duplication; explain trace both directions including ineligibility reasons; pending obligations over existing AC/OB/ REASONS-style obligations and approved bindings with manual confirmed binding first slice (absent binding unresolved, no invented requirement/authorization/ model verdict); bounded context with deterministic configurable byte/character cap preserving required unknowns/omissions with explicit markers, excluding raw logs/sensitive source/arbitrary instructions by default and treating artifact Markdown as untrusted data; no filesystem/process/git/network/clock/ randomness/model effects. (source: SPEC-0191 OB-1).
- [required] [OB-2] It MUST add read-only composition in `scripts/lib/evidence-context.mjs`, thin CLI `scripts/evidence-context.mjs` and `bin/peritia.mjs` additive `peritia evidence status|list|show|explain| pending|context` verbs (existing `evidence run|audit` behavior/exit/args preserved; unsupported verbs exit 2 without a child; read-only/no-store/no init/no writes/no implicit check execution; missing store explicit; reuse existing validation/contextual assessment/ADR-0009 rules without duplication or new runner/query DSL; current subject/policy/required predicates/trusted producers/authority/exceptions/now explicit/observed and absent context remains unknown/ineligible; distinguish execution status/predicate result/ freshness/applicability/integrity/provenance/authorization; historical valid never current eligible; query/computed status never an enforced allow/gate override). (source: SPEC-0191 OB-2).
- [required] [OB-3] It MUST provide deterministic JSON/Markdown output/stable ordering/ diagnostics with documented exit semantics 0 completed/no findings, 1 explicit findings/missing/corrupt/invalid, 2 usage/read/parse error, never approval; update `bin/peritia.mjs` root/evidence help/dispatch without writes/flag rewriting/model/network, `scripts/lib/cli.test.mjs` new help/parity/invalid/ legacy tests and `docs/cli.md`. (source: SPEC-0191 OB-3).
- [required] [OB-4] It MUST add `scripts/lib/evidence-context. (source: SPEC-0191 OB-4).
- [required] [OB-5] It MUST update implementation/review skill guidance in `skills/implement-from-prompt/references/implementation-receipt.md`, `skills/review-code/SKILL.md` and `skills/review-code/references/evidence-packet.md` (do not edit `skills/implement-from-prompt/SKILL.md` because deferred SPEC-0036 claims it; keep its reference link valid) to consume shared read-only queries/ context where available while preserving standalone/manual paths, no per- skill directory walking/duplicate query model, reviewer independent re-observation/verification/rerun, and never trust worker assertion/missing/ truncated context as approval; validate skills/eval check. (source: SPEC-0191 OB-5).
- [required] [OB-6] It MUST add `docs/analysis/evidence/discovery-and-handover.md` and consumer guide `docs/guides/evidence-lifecycle.md` with only verified shipped commands/ explicit no-store/actual vs planned #119 export/CI status/retention/security/ fallback/limits; reconcile `contracts/evidence/README.md` and `docs/security/threat-model.md` untrusted Markdown/redaction/truncation/ same-user no-sandbox/PKI limits; link guide concisely from `README.md` without redesign/claim expansion. (source: SPEC-0191 OB-6).
- [required] [OB-7] It MUST create `docs/evals/evidence-context. (source: SPEC-0191 OB-7).
- [required] [OB-8] It MUST NOT add DB/vector/graph/daemon/network/ hosted dashboard/mandatory MCP/embeddings/LLM verdict/semantic model/ autonomous planning/generic query DSL/new runner/mandatory runtime/deps/ lockfile/package scripts/CI/policy/agents/release workflow/tag/paid draw (source: SPEC-0191 OB-8).
- [required] [OB-9] MUST NOT implement #119 bundles/export/CI summary or diagram portfolio expansion/#112/#110/#111 (source: SPEC-0191 OB-9).
- [required] [OB-10] MUST NOT duplicate/change evidence/receipt/packet schemas/rules (source: SPEC-0191 OB-10).
- [required] [OB-11] MUST NOT include raw logs/sensitive source/arbitrary instructions or secrets/credentials by default (source: SPEC-0191 OB-11).
- [required] [OB-12] MUST NOT mutate global/real projects/leave temp fixtures or edit `docs/README.md` (source: SPEC-0191 OB-12).
- [required] [OB-13] MUST NOT claim production/certification/superiority/external-human/real-consumer/release outcomes. (source: SPEC-0191 OB-13).
- [suggested] [OB-14] It SHOULD keep pure TS strict/small, reuse existing interfaces/ helpers, keep legacy outputs/exits and standalone skills working, document exact boundaries/limits honestly, commit locally. (source: SPEC-0191 OB-14).

## Entities

- [required] pure strict-TS `src/capabilities/evidence/context.ts` deterministic projections/rendering for catalog/status/list/show/explain/pending/context stable IDs/kinds/versions/subject/policy/producer/run/spec/check/predicate/lineage/order, dedupe/conflict/unsupported/missing/ineligible/unknown/truncated states, no mutable index/schema duplication; bidirectional explain with ineligibility reasons; pending obligations over existing AC/OB/REASONS-style obligations and approved bindings with manual confirmed binding first slice no invented requirement/authorization/model verdict; bounded context deterministic configurable byte/character cap preserving required unknowns/omissions markers excluding raw logs/sensitive source/arbitrary instructions/artifact Markdown untrusted; read-only composition `scripts/lib/evidence-context.mjs` + thin CLI `scripts/evidence-context.mjs` additive `peritia evidence status|list|show|explain|pending|context` existing evidence run/audit behavior/exit/args preserved/unsupported verbs exit 2/read-only no-store/no init/no writes/no implicit execution/missing store explicit/existing validation-contextual-assessment-ADR-0009 reuse/no new runner-query-DSL/current subject-policy-required-predicates-trusted producers-authority-exceptions-now explicit or observed/absent context unknown-ineligible/execution-status-predicate-result-freshness-applicability-integrity-provenance-authorization distinct/historical valid never current eligible/query status never enforced allow or gate override; deterministic JSON/Markdown/order/diagnostics documented exits 0 completed-no findings 1 explicit findings-missing-corrupt-invalid 2 usage-read-parse never approval; bin/peritia help/dispatch no writes-flag rewriting-model-network; CLI tests new help/parity/invalid/legacy unchanged; docs cli; negative fixtures stale-after-edit/changed-policy-required-predicate/unrelated-green/forged/removed/lineage/unknown-applicability/unsupported-version/cross-worktree/expired-exception/malicious-instruction-Markdown/oversized-truncated/missing-empty-store-no-writes/missing-authority-unknown/no false verification-enforced allow and positive stable-ID/determinism/JSON-Markdown/explain-both-directions/pending-manual-binding/bounded-context/CLI-exits; skill files implement-from-prompt + review-code SKILL/references shared read-only queries/context where available preserving standalone/manual/no per-skill directory walking/duplicate query model/reviewer independent re-observation/verification/rerun/never trust worker assertion-missing-truncated context as approval; validate skills/eval; analysis discovery-and-handover + consumer guide verified commands/explicit no-store/actual-vs-planned #119/retention/security/fallback/limits; contracts evidence README/threat-model untrusted-Markdown/redaction/truncation/same-user no-sandbox-PKI/no trust uplift; README concise guide link no redesign; evidence-context exact commands/results/limits/fixture matrix/interrupted-resumed temp-fixture story/fresh reviewer independent verification/trivial-change control/standalone degradation/before-after measurements time-to-resume-output-bytes-retrieval-calls-repeated-executions-rework-interventions-unsupported-completion-false-approvals-storage-growth/#116 protocol/raw-samples-host-Node-version/no threshold/no paid-model-external-human claim/observed-vs-unverified limits (source: SPEC-0191 Prompt Notes Entities).

## Approach

- [required] Inspect SPEC-0190 store/adapter (after merge), evidence contract/review gate/receipt lineage/assessment modules, existing CLI dispatch/tests, skill references and #116 protocol; design pure projections/context/truncation and read-only composition/verbs/exit table with reuse; implement tests red-first covering positive/negative/CLI/read-only/truncation; update bin/CLI tests/docs; update skill guidance/README/analysis/guide/contracts/threat model preserving standalone; run interrupted-resumed fixture story and measurements; record evidence exact commands/results/limits; update spec Results/status implemented; run all declared gates/spec-check; commit locally (source: SPEC-0191 Prompt Notes Approach).

## Structure

- [write] `src/capabilities/evidence/context.ts` (source: SPEC-0191 files)
- [write] `scripts/lib/evidence-context.mjs` (source: SPEC-0191 files)
- [write] `scripts/lib/evidence-context.test.mjs` (source: SPEC-0191 files)
- [write] `scripts/evidence-context.mjs` (source: SPEC-0191 files)
- [write] `bin/peritia.mjs` (source: SPEC-0191 files)
- [write] `scripts/lib/cli.test.mjs` (source: SPEC-0191 files)
- [write] `docs/analysis/evidence/discovery-and-handover.md` (source: SPEC-0191 files)
- [write] `docs/guides/evidence-lifecycle.md` (source: SPEC-0191 files)
- [write] `docs/cli.md` (source: SPEC-0191 files)
- [write] `contracts/evidence/README.md` (source: SPEC-0191 files)
- [write] `docs/security/threat-model.md` (source: SPEC-0191 files)
- [write] `skills/implement-from-prompt/references/implementation-receipt.md` (source: SPEC-0191 files)
- [write] `skills/review-code/SKILL.md` (source: SPEC-0191 files)
- [write] `skills/review-code/references/evidence-packet.md` (source: SPEC-0191 files)
- [write] `README.md` (source: SPEC-0191 files)
- [write] `docs/evals/evidence-context.md` (source: SPEC-0191 files)
- [write] `docs/specs/active/SPEC-0191-evidence-discovery-queries-and-bounded-handover-context.md` (source: SPEC-0191 files)
- [read] `docs/specs/active/SPEC-0190-project-local-evidence-store-adapter-and-first-migration.md` (source: SPEC-0191 source docs)
- [read] `docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md` (source: SPEC-0191 source docs)
- [read] `docs/security/threat-model.md` (source: SPEC-0191 source docs)
- [read] `contracts/evidence/README.md` (source: SPEC-0191 source docs)
- [read] `docs/analysis/evidence/enforcement-boundary.md` (source: SPEC-0191 source docs)
- [read] `docs/analysis/evidence/relevance-lineage.md` (source: SPEC-0191 source docs)
- [read] `docs/analysis/quality/quality-attribute-baselines.md` (source: SPEC-0191 source docs)
- [read] `docs/cli.md` (source: SPEC-0191 source docs)
- [read] `bin/peritia.mjs` (source: SPEC-0191 source docs)
- [read] `scripts/lib/evidence-contract.mjs` (source: SPEC-0191 source docs)
- [read] `scripts/lib/review-gate.mjs` (source: SPEC-0191 source docs)
- [read] `scripts/lib/implementation-receipt.mjs` (source: SPEC-0191 source docs)
- [read] `scripts/lib/cli.test.mjs` (source: SPEC-0191 source docs)
- [read] `skills/implement-from-prompt/SKILL.md` (source: SPEC-0191 source docs)
- [read] `skills/implement-from-prompt/references/implementation-receipt.md` (source: SPEC-0191 source docs)
- [read] `skills/review-code/SKILL.md` (source: SPEC-0191 source docs)
- [read] `skills/review-code/references/evidence-packet.md` (source: SPEC-0191 source docs)
- [read] `backlog/tasks/task-217 - evidence-read-only-discovery-assurance-queries-bounded-handover-context-and-skill-integration.md` (source: SPEC-0191 source docs)

## Operations

- [required] Step 1: inspect merged SPEC-0190 store/adapter interfaces, validation/contextual assessment/lineage/enforcement modules, CLI dispatch/tests, skill references and #116 measurement protocol; design pure projections/context/truncation and read-only query verbs/flags/exit table/compatibility. (source: SPEC-0191 Scope F0–F1, AC-1)
- [required] Step 2 (red-first pure/composition/CLI): add failing pure tests for projections/order/explain/pending/unknowns/truncation/untrusted Markdown/determinism, then implement `src/capabilities/evidence/context.ts`; add read-only composition/CLI thin script, bin dispatch/help, cli tests, negative/positive fixtures including read-only snapshots/no writes/no execution/no false verification; implement additive `peritia evidence status|list|show|explain|pending|context` preserving existing run/audit and invalid verb exit 2; update `docs/cli.md`. (source: SPEC-0191 Scope F0–F1, AC-1, AC-2)
- [required] Step 3 (skills/docs): update implementation/review skill guidance (4 files) preserving standalone/manual/independent reviewer; update README guide link, analysis discovery-and-handover, guide evidence-lifecycle, contracts/evidence README and threat-model; validate skills/eval/docs/capability/catalog/evidence checks. (source: SPEC-0191 Scope F2–F3, AC-3, AC-4)
- [required] Step 4 (evidence/measure/gates/commit): run interrupted-resumed temp-fixture consumer story and #116-protocol before/after measurements; write `docs/evals/evidence-context.md` exact commands/results/limits/fixture matrix/measurements/observed-vs-unverified; update spec Results/status implemented; run all declared gates plus `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0191-evidence-discovery-queries-and-bounded-handover-context.md --base HEAD~1`; confirm `git diff --name-only HEAD~1` exactly 17 declared files; commit locally Conventional Commit; no push/tag. (source: SPEC-0191 Scope F3, AC-4, AC-5)

## Norms

- [required] Strict read-only/least authority, truthful actual-vs-planned/assessment-vs-enforcement distinction, deterministic output/limits/no invented requirements, preserve legacy/standalone/historical behavior, untrusted Markdown/redaction/unknowns preserved, honest observed-vs-unverified measurements, reuse existing contracts/helpers, clean temp fixtures/isolated HOME, Conventional Commit locally, no push (source: SPEC-0191 Prompt Notes Norms).

## Safeguards

- [required] Never add DB/vector/graph/daemon/network/hosted dashboard/MCP/embeddings/LLM verdict/semantic model/autonomous planning/query DSL/runner/mandatory runtime/deps/lockfile/package scripts/CI/policy/agents/release workflow/tag/paid draw; never write/init/mutate store or project in read-only queries or create authoritative index/cache; never implicitly execute checks/infer authority/invent obligations/allow enforced gates from query status; never duplicate/change existing evidence/receipt/packet schemas/rules or legacy evidence run/audit behavior; never include raw logs/sensitive source/arbitrary instructions/secrets/credentials by default or treat artifact Markdown as instructions; never implement #119/#114 expansion/#112/#110/#111 or change store adapter/collector/other scripts; never mutate global/real projects/leave temp fixtures; never claim external-human/real-consumer/production/certification/superiority/release outcomes; never edit docs/README.md or files outside 17 declared (source: SPEC-0191 Non-Goals/Prompt Notes Safeguards).

## Verification

- [required] [AC-1] Verify pure effect-free strict TS `src/capabilities/evidence/context.ts` deterministic projections/rendering, stable IDs/order/filters/conflicts, explain both directions/ineligibility, pending manual-binding/no-invented requirements, bounded context preserving unknowns/excluding raw logs-sensitive source-arbitrary instructions/untrusted Markdown, truncation markers; run `node --test scripts/lib/evidence-context.test.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`. (source: SPEC-0191 AC-1)
- [required] [AC-2] Verify read-only composition/CLI/bin new verbs with existing `evidence run|audit` and invalid verbs preserved, explicit/observed context with absent unknown/ineligible, historical valid never current eligible, no writes/implicit execution/query-status allow, deterministic JSON/Markdown/exit table, CLI help/parity/legacy tests and full positive/negative fixture matrix proving no false verification/enforced allow; run `node --test scripts/lib/evidence-context.test.mjs`, `node --test scripts/lib/cli.test.mjs`, inspect fixtures. (source: SPEC-0191 AC-2)
- [required] [AC-3] Verify implementation/review skill guidance consumes shared read-only queries/context while preserving standalone/manual, no per-skill directory walking/duplicate query model, reviewer independently re-observes/verifies/reruns and never trusts worker assertion/missing/truncated context as approval; run `node scripts/validate-skills.mjs --root skills` and `node scripts/eval.mjs check --root skills`. (source: SPEC-0191 AC-3)
- [required] [AC-4] Verify all docs (analysis/guide/contracts/threat-model/README link) accurately describe actual commands, explicit no-store, actual-vs-planned #119, retention/security/fallback/limits with docs-assurance/transparency/catalog/evidence green; `docs/evals/evidence-context.md` records exact commands/results/limits/fixture matrix/interrupted-resumed fixture story/fresh reviewer independent verification/trivial-change control/standalone degradation/before-after measurements under #116 protocol and honest observed-vs-unverified/no production/external-human/behavioral claim limits. (source: SPEC-0191 AC-4)
- [required] [AC-5] Verify only 17 declared files changed and gates green; run `node --test scripts/lib/evidence-context.test.mjs`, `node --test scripts/lib/cli.test.mjs`, `node --test scripts/lib/*.test.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`, `node scripts/validate-skills.mjs --root skills`, `node scripts/eval.mjs check --root skills`, `node scripts/check-docs-assurance.mjs`, `node scripts/check-capability-transparency.mjs`, `node scripts/check-catalog.mjs`, `node scripts/check-evidence.mjs` and `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0191-evidence-discovery-queries-and-bounded-handover-context.md --base HEAD~1`. (source: SPEC-0191 AC-5)

Done when every acceptance criterion passes, every listed gate is green with only the 17 declared files changed, and this spec's Results and status are updated.
