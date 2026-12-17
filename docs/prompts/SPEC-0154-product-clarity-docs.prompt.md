---
spec: SPEC-0154
spec_sha: 69e480c93ad2f7129a405da1558df943033c29f0c9b4e27f3d868f341ac6bdc3
contract_sha: 5cc7d74c885ed2437717beff0f8d568c43b43ca4748e577053279f460276d9f5
---

# Implementation Prompt: SPEC-0154 The README and capability value sheets state the delivered Peritia outcomes without historical drift

## Source Spec

- docs/specs/active/SPEC-0154-product-clarity-docs.md

## Requirements

- [required] [OB-1] MUST make README outcome-oriented/current-status truthful, fix concrete coverage/install/package-identity/CLI documentation drift and add grounded static capability value sheets (source: SPEC-0154 OB-1).
- [required] [OB-2] MUST NOT add code/schema/metadata engine, change policy/package identity/measurements or rewrite historical records, and never claim unmeasured superiority (source: SPEC-0154 OB-2).
- [suggested] [OB-3] SHOULD keep the secondary identity phrase and link to existing evidence/specs (source: SPEC-0154 OB-3).
- [required] [OB-4] MUST NOT edit runtime/code/scripts/skills/evals/gates/policy, `docs/evals/coverage.md` measurements, package name/version, or historical specs/evidence; no paid/model/network action, new engine or unmeasured claim (source: SPEC-0154 OB-4).
- [required] Scope F0: rewrite the opening path of `README.md` around Why Peritia? → Try it in 5 minutes → Use cases → Capabilities → Evidence → How it works → Integration → Limitations → Roadmap → Contributing; lead with engineering outcomes and graduated adoption (on-demand, project-aware, verified engineering, agentic integration) rather than internal mechanism inventory; keep "Knowledge into capability. Capability into evidence." as secondary identity; explain neuro-symbolic composition after value/outcome sections; distinguish delivered/verified capabilities from proposed/planned ones and preserve limitations/refusals; keep the historical migration note/record accurate and update current-status statements to delivered V2 slices (source: SPEC-0154 Scope F0).
- [required] Scope F1: reconcile concrete drift in `README.md`, `docs/README.md` and `docs/integrations/opencode.md` against the repository: `python-luminary` wording versus the 7 cases/partial evidence in `docs/evals/coverage.md`; installation instructions requiring manual global symlinks versus contextual activation planned under #68/#69/#89; package identity (`agent-skills`, private, `1.0.0`) as the deliberate ADR-0001 compatibility decision; stale historical CLI claims reconciled with `docs/cli.md` CLI0–CLI3; fix docs maps/links and preserve historical specs, evidence records, run artifacts, changelog and issue history unchanged (source: SPEC-0154 Scope F1).
- [required] Scope F2: add static `docs/capabilities.md` value sheets for the core engineering capabilities (at least Engineering Discovery, Intent Preservation/verified specification and implementation, Continuous Engineering Assurance/verified review and architecture/code/doc checks, Engineering Expertise/luminaries, and Bootstrap/CLI/evaluation mechanisms as supporting capabilities) naming problem solved, when to use, neural judgment, symbolic contracts/decisions/constraints, deterministic verification/receipts, observable result, limitations/unknowns and links to existing evidence/specs, grounded in existing specs/evals with no new benchmark/superiority claim and no metadata schema/generator (source: SPEC-0154 Scope F2).
- [required] Scope F3: verify links, current-status claims and concrete drift fixes by inspection/grep/diff against `coverage.md`, `docs/roadmap.md`, `docs/cli.md` and ADR-0001; run model-free gates; record doc-only verification in the spec Results and note issue #44 metadata drift/bookkeeping separately if addressed outside files; do not modify `docs/roadmap.md` policy or historical evidence (source: SPEC-0154 Scope F3).
- [required] Non-goals: no new capability/CLI/skill code, metadata schema/generator, package rename/version/publish, registry/install tooling, contextual activation implementation (#68/#69/#89), policy/pipeline/README-as-policy change, rewriting historical specs/evals/changelog or paid evaluations; no changing `docs/evals/coverage.md` measured results, claiming superiority/aggregate performance, or inventing product direction beyond existing issues/ADRs/specs and accepted review decisions; UI/voice-state work not applicable (source: SPEC-0154 Non-Goals).
- [required] Acceptance criteria: satisfy AC-1 through AC-4 with the consumer-oriented README, corrected traceable drift, grounded static capability value sheets and verified links/claims/green gates with only declared files changed (source: SPEC-0154 Acceptance Criteria).

## Entities

- [required] README sections and narrative: Why Peritia?, Try it in 5 minutes, Use cases, Capabilities, Evidence, How it works, Integration, Limitations, Roadmap, Contributing; graduated adoption levels; secondary identity phrase; delivered vs planned V2 capabilities/limitations (source: SPEC-0154 Scope F0).
- [required] Concrete drift items: `python-luminary` 7 cases/partial evidence in `docs/evals/coverage.md`; manual global install vs contextual activation (#68/#69/#89); ADR-0001 private package identity (`agent-skills`, `1.0.0`); stale CLI claims vs `docs/cli.md` CLI0–CLI3; docs maps/links (source: SPEC-0154 Scope F1).
- [required] Capability value sheets in `docs/capabilities.md`: problem solved, when to use, neural judgment, symbolic constraints, deterministic verification/receipts, observable result, limitations/unknowns and evidence/spec links for core capabilities, with supporting Bootstrap/CLI/evaluation capabilities (source: SPEC-0154 Scope F2).
- [required] Verification evidence: inspected links/claims/diffs against `coverage.md`, `docs/roadmap.md`, `docs/cli.md`, ADR-0001 and spec Results; issue #44 bookkeeping noted separately (source: SPEC-0154 Scope F3).

## Approach

- [suggested] Inventory current README/docs/evidence claims and concrete drift against repository files first, then rewrite the README narrative, fix drift/docs map, author static capability sheets from existing specs/evals, and verify links/claims plus gates (source: SPEC-0154 Prompt Notes Approach).
- [suggested] Ground every value claim in existing specs/evals/ADRs; point to evidence with repo-relative links and avoid aggregate scores or unmeasured superiority claims (source: SPEC-0154 Scope F2/F3, Norms).

## Structure

- [write] `README.md` (source: SPEC-0154 files)
- [write] `docs/README.md` (source: SPEC-0154 files)
- [write] `docs/capabilities.md` (source: SPEC-0154 files)
- [write] `docs/integrations/opencode.md` (source: SPEC-0154 files)
- [write] `docs/specs/active/SPEC-0154-product-clarity-docs.md` (source: SPEC-0154 files)
- [read] `docs/evals/coverage.md` (source: SPEC-0154 Scope F1/F2 evidence grounding)
- [read] `docs/decisions/ADR-0001-peritia-identity.md` (source: SPEC-0154 Scope F1 package identity)
- [read] `docs/cli.md` (source: SPEC-0154 Scope F1 CLI status)
- [read] `docs/roadmap.md` (source: SPEC-0154 Scope F1 current status)
- [read] `docs/milestones/README.md` (source: SPEC-0154 Scope F0/F1 horizon status)
- [read] `skills/find-blind-spots/SKILL.md` (source: SPEC-0154 Scope F0 proportional workflow reference)
- [read] `docs/specs/active/SPEC-0144-implementation-contract-prompt.md` (source: SPEC-0154 Scope F2 intent-preservation evidence)
- [read] `docs/specs/active/SPEC-0145-implementation-receipt.md` (source: SPEC-0154 Scope F2 intent-preservation evidence)
- [read] `docs/decisions/ADR-0002-shared-evidence-kernel.md` (source: SPEC-0154 Scope F2 how-it-works evidence)

## Operations

- [required] Step 1: inventory current README/docs claims and concrete drift against `docs/evals/coverage.md`, `docs/cli.md`, `docs/roadmap.md`, `docs/milestones/README.md` and ADR-0001 (source: SPEC-0154 Scope F1/F3, AC-2).
- [required] Step 2: rewrite `README.md` in the consumer-oriented section order with delivered vs planned V2 capabilities/limitations, graduated adoption and secondary identity phrase; fix drift in `README.md`, `docs/README.md` and `docs/integrations/opencode.md` while preserving historical records (source: SPEC-0154 Scope F0/F1, AC-1/AC-2).
- [required] Step 3: write static grounded value sheets in `docs/capabilities.md` covering the required core capabilities and supporting mechanisms with problem/when-to-use/neural/symbolic/verification/result/limitations/evidence links, without a metadata engine or schema (source: SPEC-0154 Scope F2, AC-3).
- [required] Step 4: verify changed claims/links by inspection/grep/diff against the source docs; run `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0154-product-clarity-docs.md`, `node scripts/validate-skills.mjs --root skills`, `node scripts/eval.mjs check --root skills` and `node scripts/check-sensor-parity.mjs`; update this spec's Results and `status: implemented` noting issue #44 bookkeeping separately if relevant (source: SPEC-0154 Scope F3, AC-4).

## Norms

- [suggested] Use English docs, exact repo-relative paths/links, plain consumer language, no aggregate score/speedup claims, Conventional Commits, and preserve history and evidence; no UI/voice ceremony for this repository (source: SPEC-0154 Prompt Notes Norms).
- [suggested] Use the review's consumer section order while staying truthful to current repository facts and limitations; cite existing evidence/specs instead of inventing new claims (source: SPEC-0154 Scope F0/F2).

## Safeguards

- [required] Do not edit runtime/code/scripts/skills/evals/gates/policy, `docs/evals/coverage.md` measurements, package name/version, or historical specs/evidence; no paid/model/network action, new engine or unmeasured claim (source: SPEC-0154 Safeguards, Non-Goals).
- [required] Do not add a metadata schema/generator or contextual activation implementation (#68/#69/#89); do not change `docs/roadmap.md` policy or historical evidence (source: SPEC-0154 Non-Goals).
- [required] Do not claim superiority or aggregate performance, invent product direction, or modify measured results; keep issue #44 metadata bookkeeping separate from file changes (source: SPEC-0154 Scope F3, Non-Goals).

## Verification

- [required] [AC-1] Inspect `README.md` for the required consumer-oriented sections, value/graduated-adoption narrative before internal mechanisms, truthful delivered vs planned V2 capabilities/limitations and secondary identity phrase (source: SPEC-0154 AC-1).
- [required] [AC-2] Inspect `README.md`, `docs/README.md` and `docs/integrations/opencode.md` against `docs/evals/coverage.md`, `docs/cli.md`, `docs/roadmap.md` and ADR-0001 to confirm the concrete drift fixes (`python-luminary` coverage wording, installation vs contextual activation status, ADR-0001 package identity, stale CLI claims) and untouched historical evidence/specs/run records (source: SPEC-0154 AC-2).
- [required] [AC-3] Inspect `docs/capabilities.md` for static value sheets covering problem, when-to-use, neural judgment, symbolic constraints, deterministic verification, result, limitations and evidence/spec links for the core capabilities, every claim grounded in repository evidence with no metadata engine/schema (source: SPEC-0154 AC-3).
- [required] [AC-4] Verify changed claims/links against current repository files and run `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0154-product-clarity-docs.md`, `node scripts/validate-skills.mjs --root skills`, `node scripts/eval.mjs check --root skills` and `node scripts/check-sensor-parity.mjs`; confirm only declared files changed with no code/runtime/policy/historical-evidence/paid/tag change (source: SPEC-0154 AC-4).

Done when every acceptance criterion passes, the listed gates are green with only declared files changed, and this spec's Results and status are updated.
