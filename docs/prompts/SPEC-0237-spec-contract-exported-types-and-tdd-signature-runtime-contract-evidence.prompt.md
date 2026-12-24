---
spec: SPEC-0237
spec_sha: 0a2dd22cb78794c8fe8297950ea5a78815491ebd95cd71cdecf85d855ad0cd6d
contract_sha: 9f378ea1f2c5b5b3609ac4623afce2010fbfd823ef4ad82057b94f22d50c0b49
---

# Implementation Prompt: SPEC-0237 SpecContract exported types and tdd-signature runtime contract evidence

## Source Spec

- backlog/tasks/task-262 - architecture-SpecContract-exported-types-and-tdd-signature-runtime-contract-evidence.md
- https://github.com/ricardowendell/peritia/issues/106
- docs/analysis/architecture/tier-2-contract-parity-audit.md
- docs/decisions/ADR-0016-strict-typescript-target-for-maintained-runtime.md
- docs/decisions/ADR-0017-tiered-contract-schema-and-strict-type-policy.md
- docs/architecture.md
- src/capabilities/spec/contract.ts
- src/capabilities/evidence/tdd-signature.ts
- scripts/lib/spec-contract-typed.test.mjs
- scripts/lib/tdd-signature.test.mjs
- docs/evals/spec-contracts.md

## Requirements

- [required] [OB-1] The implementation MUST add type-only exported TypeScript declarations to `src/capabilities/spec/contract.ts` covering the public contract/readiness/ finding/criterion/obligation domain shapes, with NO new runtime export, value, signature, output, digest, error, behavior or fixture change; the existing 11 runtime exports, `SPEC_CONTRACT_SCHEMA_VERSION = "1.0.0"`, `READINESS_SCHEMA_VERSION = "1.0.0"`, producers, captured pre-extraction oracles and frozen `scripts/lib/fixtures/spec-contracts.json` (11 cases, SHA-256 unchanged) remain byte-identical/green. (source: SPEC-0237 OB-1).
- [required] [OB-2] The implementation MUST add strict typed `src/capabilities/spec/contract.test.ts` proving type-only imports/`satisfies` assertions for the exported types and typed-owner runtime smoke/export-count checks under existing `node --test "src/**/*.test.ts"` discovery with no package/CI/catalog change; keep wrapper parity in the unchanged `.mjs` `scripts/lib/spec-contract-typed.test.mjs` suite and do not statically import the `.mjs` wrapper from the typed test (no `allowJs`). (source: SPEC-0237 OB-2).
- [required] [OB-3] The implementation MUST refresh `docs/evals/spec-contracts.md` stale owner/test-count references to the actual strict-TS owner `src/capabilities/spec/contract.ts` behind the 21-line compatibility wrapper and exact current observed counts: the unchanged existing `scripts/lib` suites (`spec-contract.test.mjs` 14 + `spec-contract-typed.test.mjs` 11 = 25) plus the observed new `src/capabilities/spec/contract.test.ts` count from running; refresh the owner row, test-count row and the stale `speccheck.mjs` parsing- helper claim (`projectSpecContract` now uses kernel `parseFrontmatter`/ `asListForCorpus` and typed `canonical`), and explicitly mark retained old command outputs as historical or replace them with current observed output. (source: SPEC-0237 OB-3).
- [required] [OB-4] The implementation MUST create `docs/analysis/architecture/tdd-signature-runtime-contract.md` documenting the existing pure `src/capabilities/evidence/tdd-signature.ts` runtime contract, transcript input/event shapes (`PathClass`, `TranscriptEvent`, `TddSignature`), `SIGNATURE_VERSION` derivation, `classifyPath` rules, `parseEvents` and `signature` output fields/ordering/truncation/error behavior, purity/ authority limits (chronology is evidence not a pass condition; no store/flag/ schema/assertion-kind change), wrapper `scripts/lib/tdd-signature.mjs`, CLI `scripts/check-tdd-signature.mjs` (read-only run-dir/output/exit behavior), sole existing caller `scripts/lib/implementation-receipt.mjs` including its read-only/authority boundary, with exact code citations. (source: SPEC-0237 OB-4).
- [required] [OB-5] The implementation MUST create a frozen golden `scripts/lib/fixtures/tdd-signature-golden.json` with deterministic synthetic (no secrets/absolute paths) transcript cases pinning exact `PathClass`, `TddSignature` fields, signature/version/hash values, ordering and truncated/ malformed behaviors observed from the existing owner, and `scripts/lib/tdd-signature-golden.test.mjs` model-free parity test proving both wrapper and typed owner reproduce the fixture, output/key-order determinism and non-mutation, and asserting the fixture SHA-256/case count and observed `SIGNATURE_VERSION` derivation/value; existing `scripts/lib/tdd-signature.test.mjs` 11 tests, `SIGNATURE_VERSION` and wrapper contract remain unchanged and green. (source: SPEC-0237 OB-5).
- [required] [OB-6] The implementation MUST create `docs/evals/tdd-signature.md` with exact model-free commands/results/counts, fixture path/SHA-256, wrapper/typed parity observations, references to the runtime-contract page, and honest limits (synthetic transcripts only, no live host/model/network/paid draw, no historical evidence rewrite). (source: SPEC-0237 OB-6).
- [required] [OB-7] The implementation MUST NOT change runtime/CLI/validator/gate/collector/ reviewer/evidence/spec-contract/tdd-signature behavior, schemas, versions, prompts, historical evidence, frozen fixtures, glossary/ADR/policy/authority, package/lockfile/CI or dependencies; no formal JSON Schema, schema tooling, generated types/build step, new module outside declared files, paid/model/ network draw is introduced. (source: SPEC-0237 OB-7).
- [required] [OB-8] The implementation MUST update this spec's Results and `status: implemented` only after all declared gates pass in the worktree; only the eight declared files may change. (source: SPEC-0237 OB-8).
- [required] [OB-9] `src/capabilities/spec/contract.ts` MUST export the existing internal declarations verbatim as type-only exports: `Modality`, `Criterion`, `Obligation`, `Question`, `AcceptedRisk`, `SpecContract`, `FindingLevel`, `Finding`, `ReadinessStatus` and `SpecReadinessReport` (no new option type is required; inline pre-extraction options remain unchanged) while keeping the exact 11 runtime exports (`SPEC_CONTRACT_SCHEMA_VERSION`, `READINESS_SCHEMA_VERSION`, `CONTRACT_PRODUCER`, `READINESS_PRODUCER`, `PROFILES`, `DEFAULT_PROFILE`, `MODALITIES`, `projectSpecContract`, `evaluateSpecReadiness`, `renderSpecContract`, `renderSpecReadiness`) and all captured oracle values unchanged. (source: SPEC-0237 OB-9).
- [suggested] add type-only exported declarations to existing F8 strict-TS spec contract owner with no runtime export/behavior/digest/fixture change; add strict typed contract.test.ts and refresh docs/evals/spec-contracts.md owner/test counts; create dedicated F20d tdd-signature runtime-contract analysis page, frozen golden fixture + model-free wrapper/typed parity test and evidence page; existing tests/versions/wrapper/historical evidence unchanged; no schema/typegen/dependency/behavior/authority/policy change; eight declared files. (source: SPEC-0237 Prompt Notes Requirements).

## Entities

- [suggested] F8 spec contract/readiness/findings/criteria/obligations exported types, 11 runtime exports (exact names in Contract), 25 tests; F20d PathClass/TranscriptEvent/ TddSignature/SIGNATURE_VERSION/classifyPath/parseEvents/signature, golden fixture/parity test, runtime-contract/evidence pages. (source: SPEC-0237 Prompt Notes Entities).

## Approach

- [suggested] inspect existing typed owners/wrappers/tests/fixture hashes; add type-only declarations/tests/docs; capture golden tdd outputs from existing owner; write page/evidence; run gates; update Results/status; commit locally. (source: SPEC-0237 Prompt Notes Approach).

## Operations

- [suggested] Step 1 baseline/current counts/types/outputs; Step 2 F8 types/test/ docs; Step 3 F20d contract page/golden fixture/test/evidence; Step 4 gates; Step 5 Results/status/commit locally. (source: SPEC-0237 Prompt Notes Operations).

## Norms

- [suggested] Model-free deterministic truthful citations/counts/hashes, strict types no casts/any/forbidden tokens, no behavior/schema/history rewrite, no unobserved claims. (source: SPEC-0237 Prompt Notes Norms).

## Safeguards

- [suggested] Only eight declared files; never change runtime behavior/versions/ existing tests/fixtures/wrapper contract/schema/policy/authority; stop and report blocker rather than bypass. (source: SPEC-0237 Prompt Notes Safeguards).

## Structure

- [write] `docs/specs/active/SPEC-0237-spec-contract-exported-types-and-tdd-signature-runtime-contract-evidence.md` — allowed implementation path.
- [write] `src/capabilities/spec/contract.ts` — allowed implementation path.
- [write] `src/capabilities/spec/contract.test.ts` — allowed implementation path.
- [write] `docs/evals/spec-contracts.md` — allowed implementation path.
- [write] `docs/analysis/architecture/tdd-signature-runtime-contract.md` — allowed implementation path.
- [write] `docs/evals/tdd-signature.md` — allowed implementation path.
- [write] `scripts/lib/fixtures/tdd-signature-golden.json` — allowed implementation path.
- [write] `scripts/lib/tdd-signature-golden.test.mjs` — allowed implementation path.

## Verification

- [required] AC-1: `src/capabilities/spec/contract.ts` exports type-only domain declarations with all 11 existing runtime exports/behavior/digests/frozen fixture unchanged; `src/capabilities/spec/contract.test.ts` proves type/import/ runtime parity; `docs/evals/spec-contracts.md` stale owner/test counts are refreshed accurately (owner row, existing 25 scripts/lib tests + observed new contract.test.ts count, stale parsing-helper claim). (source: SPEC-0237 AC-1).
- [required] AC-2: `docs/analysis/architecture/tdd-signature-runtime-contract.md` accurately documents the existing F20d runtime contract with citations; `scripts/lib/fixtures/tdd-signature-golden.json` + `scripts/lib/tdd-signature-golden.test.mjs` prove wrapper/typed golden parity/determinism/non-mutation plus pinned fixture SHA-256/case-count and observed SIGNATURE_VERSION derivation/value; existing 11 tests and SIGNATURE_VERSION unchanged/green. (source: SPEC-0237 AC-2).
- [required] AC-3: `docs/evals/tdd-signature.md` records exact model-free commands/results/ counts/fixture hash/references/limits; all declared docs/evidence/spec gates pass. (source: SPEC-0237 AC-3).
- [required] AC-4: Only the eight declared files change; no runtime/behavior/schema/version/ dependency/authority/policy/history/paid/model/network change occurs. (source: SPEC-0237 AC-4).
- [required] AC-5: This spec carries updated Results and `status: implemented`, spec-check holds, and `#106` remains open for the remaining Tier 2 slices. (source: SPEC-0237 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
