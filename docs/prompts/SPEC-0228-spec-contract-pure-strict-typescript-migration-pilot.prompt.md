---
spec: SPEC-0228
spec_sha: fa76c048886d9ef1b9f62abd718cc0f84761b502f774a4def835f487ed83691a
contract_sha: 0b1ae2a5687d983ec525770ff1b4c74f5399edc5f47edc9756f769dc344e795c
---

# Implementation Prompt: SPEC-0228 Spec contract pure strict-TypeScript migration pilot

## Source Spec

- docs/specs/active/SPEC-0228-spec-contract-pure-strict-typescript-migration-pilot.md
- backlog/tasks/task-253 - architecture-spec-contract-pure-strict-TypeScript-migration-pilot.md
- https://github.com/ricardowendell/peritia/issues/106
- docs/decisions/ADR-0016-strict-typescript-target-for-maintained-runtime.md
- docs/decisions/ADR-0017-tiered-contract-schema-and-strict-type-policy.md
- docs/analysis/architecture/typescript-target-proposal.md
- docs/analysis/architecture/typescript-migration-rules.md

## Requirements

- [required] [OB-1] The implementation MUST freeze and record the pre-extraction baseline in `docs/evals/spec-contract-migration-pilot.md`: exact revision, host/tool versions, `scripts/lib/spec-contract.mjs` line count and SHA-256, the 11 exported names/surface, fixture/test file digests, existing command results and measured single-host pre-migration typecheck/focused-test/old-module import timing baseline (exact commands, sample count and raw samples or explicit single-run/non-statistical label).. (source: SPEC-0228 OB-1).
- [required] [OB-2] The implementation MUST extract the pure projection/readiness/rendering logic into `src/capabilities/spec/contract.ts` as strict Node 24 native erasable TypeScript under `tsconfig.json`, with explicit types, no filesystem/process/git/network/clock/randomness/model dependency, no cycles, only deterministic imports (existing kernel markdown parser, `canonical` from `src/capabilities/evidence/contract.ts`, and `node:crypto` for deterministic SHA-256; no duplicated canonical helper), the repository type-aware lint/escape-hatch discipline (no `any`, non-null assertions, unsafe `as` assertions or `@ts-ignore`/`@ts-expect-error`; validate unknown inputs at the explicit boundary), and no semantic, ordering, error-code, message or digest change.. (source: SPEC-0228 OB-2).
- [required] [OB-3] The implementation MUST keep `scripts/lib/spec-contract.mjs` as a thin compatibility re-export of the single typed source, preserving all 11 export names (`SPEC_CONTRACT_SCHEMA_VERSION`, `READINESS_SCHEMA_VERSION`, `CONTRACT_PRODUCER`, `READINESS_PRODUCER`, `PROFILES`, `DEFAULT_PROFILE`, `MODALITIES`, `projectSpecContract`, `evaluateSpecReadiness`, `renderSpecContract`, `renderSpecReadiness`), runtime values/identity, argument handling, thrown errors, return shapes, deterministic output and existing CLI/consumer behavior.. (source: SPEC-0228 OB-3).
- [required] [OB-4] The implementation MUST add `scripts/lib/spec-contract-typed.test.mjs` with model-free tests proving: wrapper export parity and thinness; the exact 11-export surfaces from both wrapper and typed owner; full serialized `contract`, `readiness`, rendered Markdown text and canonical digests across every frozen fixture case plus explicit edge/error inputs (missing frontmatter, invalid/array profile, unversioned contract/readiness, question cycles, CRLF/fences), asserting wrapper outputs equal recorded pre-extraction oracle outputs and digests captured from the baseline revision (embedded in `scripts/lib/spec-contract-typed.test.mjs` and/or the evidence page; no new fixture file and `scripts/lib/fixtures/spec-contracts.json` stays frozen); a deliberate drift negative control that fails when an output/digest changes; frozen fixture/test hashes; purity/no-effect/no-cycle imports; CLI JSON/text parity; wrapper compatibility for implementation-contract/decision-frontier consumers; and no writes/network/model access.. (source: SPEC-0228 OB-4).
- [required] [OB-5] The implementation MUST record exact model-free commands/results/counts, old/new parity matrix, module/import/ownership map and measured single-host cost evidence in `docs/evals/spec-contract-migration-pilot.md`: pre-migration old-module import, focused-test and `npm run --silent typecheck` baseline; post-migration wrapper import, direct typed import, focused-test and typecheck samples; exact commands, sample counts, host/platform/Node/npm versions, raw samples or explicit single-run/non-statistical limit and no threshold or speedup claim.. (source: SPEC-0228 OB-5).
- [required] [OB-6] The implementation MUST update `docs/architecture.md` and `docs/diagrams/README.md` in the same bounded change for the changed module layout/import graph (D3/D8 module counts, accessible text, registry provenance/regeneration notes) per the normative architecture rule, without publishing new diagrams or changing architecture rules.. (source: SPEC-0228 OB-6).
- [required] [OB-7] The implementation MUST leave ADR-0007/modern historical ADRs, historical evidence and frozen artifacts untouched; the pilot outcome is recorded only in `docs/evals/spec-contract-migration-pilot.md` and this spec.. (source: SPEC-0228 OB-7).
- [required] [OB-8] The implementation MUST NOT change any schema/version/field, canonical JSON algorithm, digest, readiness finding, CLI contract, authority/policy, dependency/package/lock, CI, frozen fixture/test expectation, historical evidence, `docs/README.md`, skill or file outside the seven declared files.. (source: SPEC-0228 OB-8).
- [required] [OB-9] The implementation MUST update this spec's Results and status to implemented only after all declared gates pass in the worktree.. (source: SPEC-0228 OB-9).
- [suggested] First bounded strict-TypeScript migration pilot after ADR-0016: freeze baseline, extract pure spec-contract logic to strict TS behind unchanged wrapper, prove full output/digest/edge/drift parity and purity, record measured cost baseline and sync D3/D8; no schema/behavior/CLI/dependency/policy/history change. (source: SPEC-0228 Prompt Notes Requirements).

## Entities

- [suggested] `SpecContract`/`SpecReadinessReport`, schema/readiness versions, producer identities, profiles, modalities, projection/readiness/render functions, 11-export compatibility surface, frozen `spec-contracts.json` fixture, canonical SHA-256 digests, pure capability boundary, measured typecheck/import/focused-test cost baseline. (source: SPEC-0228 Prompt Notes Entities).

## Approach

- [suggested] Freeze baseline hashes/counts/behavior and pre-extraction full outputs/digests/timings; port logic to strict TS with explicit types and deterministic imports; keep wrapper re-export only; write parity/purity/drift tests alongside; run gates; update architecture/diagram records and evidence; update Results/status only after green. (source: SPEC-0228 Prompt Notes Approach).

## Structure

- [write] `docs/specs/active/SPEC-0228-spec-contract-pure-strict-typescript-migration-pilot.md` — allowed implementation path.
- [write] `src/capabilities/spec/contract.ts` — allowed implementation path.
- [write] `scripts/lib/spec-contract.mjs` — allowed implementation path.
- [write] `scripts/lib/spec-contract-typed.test.mjs` — allowed implementation path.
- [write] `docs/evals/spec-contract-migration-pilot.md` — allowed implementation path.
- [write] `docs/architecture.md` — allowed implementation path.
- [write] `docs/diagrams/README.md` — allowed implementation path.

## Operations

- [suggested] Step 1: Freeze baseline revision/hashes/exports/command results, capture full pre-extraction outputs/digests and pre-migration timings. (source: SPEC-0228 Prompt Notes Operations).
- [suggested] Step 2: Write failing parity/export/purity/drift-oracle tests that demonstrate intended typed-owner delegation. (source: SPEC-0228 Prompt Notes Operations).
- [suggested] Step 3: Implement `src/capabilities/spec/contract.ts` and thin wrapper `scripts/lib/spec-contract.mjs`. (source: SPEC-0228 Prompt Notes Operations).
- [suggested] Step 4: Run focused/full gates including typecheck, lint:code, release archive/consumer smoke, and measure post-migration cost samples. (source: SPEC-0228 Prompt Notes Operations).
- [suggested] Step 5: Sync `docs/architecture.md` and `docs/diagrams/README.md` D3/D8 counts/provenance, write evidence/Results, update status, commit locally without push/tag. (source: SPEC-0228 Prompt Notes Operations).

## Norms

- [suggested] Evidence over opinion; preserve behavior/digests/errors/ordering; strict erasable TS under type-aware lint/escape-hatch rules, pure capability, no effects/cycles/new deps; reuse kernel parser and typed canonical helper; isolate temp fixtures and clean up; distinguish observed/unverified; conventional local commit. (source: SPEC-0228 Prompt Notes Norms).

## Safeguards

- [suggested] Never edit outside the seven declared files; never retire the wrapper, bulk-convert `.mjs`, change schema/canonical/digest/readiness/CLI or weaken/delete existing tests/fixtures; never edit historical ADRs/evidence or add dependency/build/bundler/policy/authority changes or paid/network/model/global mutation; stop and report a blocker instead of bypassing constraints. (source: SPEC-0228 Prompt Notes Safeguards).

## Verification

- [required] AC-1: `src/capabilities/spec/contract.ts` is the pure strict-TypeScript single source, passes `tsc --noEmit` and boundaries with no effects/cycles, and `scripts/lib/spec-contract.mjs` is a thin compatibility re-export preserving all 11 exports, runtime values, behavior, outputs, digests, readiness findings and thrown errors. (source: SPEC-0228 AC-1).
- [required] AC-2: Existing unmodified `scripts/lib/spec-contract.test.mjs` and downstream implementation-contract/decision-frontier/CLI tests stay green, and new `scripts/lib/spec-contract-typed.test.mjs` covers all frozen fixture cases plus explicit edge/error inputs against captured pre-extraction full outputs/digests, export parity/thinness, frozen hashes, determinism, deliberate-drift negative control, purity/no-cycle/effect checks, CLI/ consumer parity and non-vacuous failure checks. (source: SPEC-0228 AC-2).
- [required] AC-3: `docs/evals/spec-contract-migration-pilot.md` records the exact pinned baseline (revision/host/tools/line/hash/exports/fixture hashes), exact model-free commands/results/counts, old/new parity matrix, module/import map and measured single-host pre/post-migration typecheck/import/focused-test cost baseline with raw samples or explicit single-run limit, honest limits and no unobserved performance claim. (source: SPEC-0228 AC-3).
- [required] AC-4: Only the seven declared files change; no schema/canonical/behavior/CLI/ authority/policy/dependency/package/CI/fixture/historical/ADR/README/skill edit or global/paid/network draw occurs; wrapper retirement and further migration remain out of scope. (source: SPEC-0228 AC-4).
- [required] AC-5: All declared gates pass (`selftest`, focused and full tests, `typecheck`, `lint:code`, boundaries, release archive/consumer smoke, docs-assurance, catalog, check-evidence, validate-skills, spec-check holds), architecture/ diagram records are synced truthfully, and this spec carries updated Results and `status: implemented`. (source: SPEC-0228 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
