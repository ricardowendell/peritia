# Validation-layer ownership and cross-family canonical/digest parity (`SPEC-0238`)

Status: model-free analysis and parity evidence for `SPEC-0238` (`V2.33.0`,
`TASK-263`, issue `#106`), the `F19 Validation-layer/canonical identity` gap
P5/S5 slice queued by [`tier-2-contract-parity-audit.md`](tier-2-contract-parity-audit.md).
This page records observed ownership, duplicated algorithms, input-selection/
framing differences and the non-extraction boundary at pinned baseline
`d5060a60f9d5e49b548e0129c2254e23191d643f` (`d5060a6`). It changes no
production source, helper, wrapper, CLI, schema, existing fixture, dependency,
policy, authority or behavior; it adds one frozen synthetic vector fixture, one
model-free parity test and the companion evidence page
[`docs/evals/canonical-digest-parity.md`](../../evals/canonical-digest-parity.md).
Exact commands, counts, hashes and limits are in that evidence page.

Related accepted records: [`ADR-0008`](../../decisions/ADR-0008-narrow-pure-kernel.md)
(narrow pure kernel and admission criteria), [`ADR-0009`](../../decisions/ADR-0009-explicit-review-enforcement-and-provenance.md)
(explicit review enforcement and provenance), [`ADR-0017`](../../decisions/ADR-0017-tiered-contract-schema-and-strict-type-policy.md)
(tiered contract schema/strict-type policy), [`docs/architecture.md`](../../architecture.md),
[`enforcement-boundary.md`](../evidence/enforcement-boundary.md),
[`relevance-lineage.md`](../evidence/relevance-lineage.md) and
`docs/architecture.md` section 2.

## 1. Four validation layers and their actual owners

The four layers stay separate in the current implementation. Canonical/digest
helpers are deterministic serialization or hashing primitives; they never decide
structural, semantic, contextual or policy outcomes themselves.

| Layer | Actual ownership at `d5060a6` | What it owns | What it must not do |
| --- | --- | --- | --- |
| **Structural** | Per-family validators: [`evidence/contract.ts`](../../../src/capabilities/evidence/contract.ts) `validateReceiptStructure` (`:157`), [`decision-contract.ts`](../../../src/capabilities/decisions/decision-contract.ts), [`correction-proposal.ts`](../../../src/capabilities/decisions/correction-proposal.ts) (`validateProposal` `:618`), [`decision-frontier.ts`](../../../src/capabilities/decisions/decision-frontier.ts) (`validateDecisionFrontier` `:398`), [`spec/contract.ts`](../../../src/capabilities/spec/contract.ts) (`projectSpecContract` `:565`, `assertContract` `:628`), [`domain-projection.ts`](../../../src/capabilities/decisions/domain-projection.ts) (`validateDomainItem` `:186`, `validateDomainMarkdown` `:313`), [`experiment-contract.ts`](../../../src/capabilities/exploration/experiment-contract.ts) (`validateExperimentContract` `:201`) | JSON/document shape, required keys/types/enums, digest syntax (`sha256:<64 hex>`), version fields owned per family (`schema_version`, `contractVersion`, `contract_version`, `version`) | Cross-field meaning, trust, approval or policy |
| **Cross-field semantic** | Same family owners' pure validators: duplicate predicate ids (`evidence/contract.ts` documented at [`relevance-lineage.md`](../evidence/relevance-lineage.md) `:212`), duplicate/conflicting question/answer rules and question-digest binding (`decision-contract.ts`), cycle/unknown-dependency rules (`decision-frontier.ts` `:450-500`, `spec/contract.ts`), question dependency cycles/blocking questions/accepted-risk owner-scope (`spec/contract.ts:636-733`), domain candidate/duplicate rules (`domain-projection.ts`), experiment digest recomputation and arm equality (`experiment-contract.ts:435-500`) | Cross-field consistency, digest chains and lineage, stale overview/context detection, dependency/cycle checks | Infer unobserved facts, rewrite stored records, uplift trust or write status |
| **Contextual / trust** | Caller-supplied contexts and protected handover: [`evidence/eligibility.ts`](../../../src/capabilities/evidence/eligibility.ts) `validateReceipt` (`:63`), `evaluateGate` (`:177`), `classifyProducerProvenance` (`:599`), `classifyReceiptProvenance` (`:620`); [`review-gate.ts`](../../../src/capabilities/evidence/review-gate.ts) provenance/enforcement separation; [`docs/analysis/evidence/enforcement-boundary.md`](../evidence/enforcement-boundary.md) `:8-19, 51-53, 76-89`; [`ADR-0009`](../../decisions/ADR-0009-explicit-review-enforcement-and-provenance.md) `:24-49` | Trusted producers, subject/spec/policy/input binding, observed current facts, protected in-memory receipt handover, explicit provenance levels (`declared` → `attested` reserved) | Read authority/policy from embedded packet/fixture; turn schema validity or allowlisting into trust; self-waive required predicates |
| **Policy / authority** | Readiness/gate/projection outputs and human gates: `spec/contract.ts:730` `authorization: false`; `decision-frontier.ts:622` `authorization: false`; `domain-projection.ts:434,497` `semantic_equivalence: "unknown"`, `authority: "human"`; `correction-proposal.ts:84` `PROMOTION = "none"`; `experiment-contract.ts:63,955` `scientific_validity: "not_assessed"`; `evidence/eligibility.ts:177` gate decisions; `bundle.ts`/`store.ts` assessment-only outputs (`enforce_eligible: false`, authorization none); `docs/architecture.md` `:596-606`, `:727`; `docs/pipeline.md` human gates | Explicit caller/human decisions, approval/merge/status changes, policy and authority | Validators/projections inventing approval, writing status, merging, pushing or replacing a capability contract |

Evidence for the structural/semantic split already exists for the evidence
family: `contracts/evidence/fixtures/schema-parity.json` holds 16 differential
cases, an explicit `boundary` field and 17 canonical golden vectors, with
duplicate predicate ids accepted structurally by JSON Schema and rejected by the
runtime semantic rule (`relevance-lineage.md:197-218`). This slice adds
cross-family canonical/digest parity vectors; it does not change that fixture or
its count.

## 2. Canonical/digest owner inventory

### 2.1 Fixture-covered families (strict TypeScript and compatibility wrappers)

The new fixture `scripts/lib/fixtures/canonical-digest-parity.json` pins exact
current outputs from these owners through both the strict-TS module and the
thin compatibility wrapper where one exists.

| Family / owner | Canonical/digest algorithm and input framing | Wrapper and duplication |
| --- | --- | --- |
| **Evidence `canonical`** — [`src/capabilities/evidence/contract.ts`](../../../src/capabilities/evidence/contract.ts) `:418-427` | Canonical JSON: arrays preserve order; primitives use `JSON.stringify`; object keys sorted; null/undefined serialize to `null`. SHA-256 is applied by callers (for example frontier/spec/adapter) over the canonical string, framed `sha256:<hex>`; no family/domain tag. | [`scripts/lib/evidence-contract.mjs`](../../../scripts/lib/evidence-contract.mjs) `:21` re-exports the typed function; fixture asserts wrapper/typed identity and exact agreement. |
| **DecisionContract** — [`src/capabilities/decisions/decision-contract.ts`](../../../src/capabilities/decisions/decision-contract.ts) | Private canonical JSON (`:332-342`), SHA-256 (`:344-346`), exported `digestOf` (`:349-351`) over the entire supplied value; `questionDigest` (`:358-369`) over nine selected question fields (`contractVersion`, `functionId`, `caseId`, `questionKind`, `candidates`, `rubric`, `contextDigest`, `contextRef`, `budget`); `questionFor` (`:374-389`) builds the question object. | [`scripts/lib/decision-contract.mjs`](../../../scripts/lib/decision-contract.mjs) `:19-21` re-exports; independent canonical helper duplicated from evidence. |
| **CorrectionProposal** — [`src/capabilities/decisions/correction-proposal.ts`](../../../src/capabilities/decisions/correction-proposal.ts) | `contextDigest` (`:313-315`) hashes the raw UTF-8 frozen context text with SHA-256 (`String(text ?? "")`), not canonical JSON; no domain tag. | [`scripts/lib/correction-proposal.mjs`](../../../scripts/lib/correction-proposal.mjs) `:21` re-exports; raw-text hashing duplicated in spec/domain/bundle/store-io owners (see 2.2). |
| **DecisionFrontier** — [`src/capabilities/decisions/decision-frontier.ts`](../../../src/capabilities/decisions/decision-frontier.ts) | `sha256Digest` (`:237-240`) over `canonical(value)` from the typed evidence owner (`:13`). `applyFrontierToReadiness` (`:597-625`) sets `frontier.digest = sha256Digest(frontier)` at `:611` over the **supplied** frontier object (not a normalized subset), plus normalized validation (`:398`, `:528`) and projection (`projectUnresolvedQuestions` `:544`) outputs; readiness report keeps `authorization: false` (`:622`). | [`scripts/lib/decision-frontier.mjs`](../../../scripts/lib/decision-frontier.mjs) `:16` re-exports; reuses typed evidence `canonical` while `applyFrontierToReadiness` keeps its own wrapper function around it. |
| **SpecContract / readiness** — [`src/capabilities/spec/contract.ts`](../../../src/capabilities/spec/contract.ts) | `sha256Digest` (`:41-42`) over raw UTF-8 string; `digestOf` (`:43`) over canonical JSON. `projectSpecContract` (`:565`) sets `spec.digest = sha256Digest(text)` (`:600`) from the raw spec text; `evaluateSpecReadiness` (`:636`) sets `contract_digest = digestOf(contract)` (`:707`) over the projected contract object; obligations/text quotes also use raw text digests (`:299`, `:453`); report keeps `authorization: false` (`:730`). | [`scripts/lib/spec-contract.mjs`](../../../scripts/lib/spec-contract.mjs) `:17-18` re-exports; imports typed evidence `canonical` (`:16`) and duplicates raw-text SHA-256 shape. |
| **DomainProjection** — [`src/capabilities/decisions/domain-projection.ts`](../../../src/capabilities/decisions/domain-projection.ts) | `sha256Digest` (`:165-166`) over raw UTF-8 input; `validateDomainMarkdown` (`:313`) sets `source_digest = sha256Digest(markdown)` (`:424`) on the raw confirmed-domain Markdown; `projectGlossaryTerms` (`:443`) sets `source_digest = sha256Digest(glossaryMarkdown)` (`:487`); outputs `authority: "human"`, `semantic_equivalence: "unknown"` (`:434`, `:497`). | [`scripts/lib/domain-projection.mjs`](../../../scripts/lib/domain-projection.mjs) `:21` re-exports; duplicates raw-text SHA-256 helper shape. |
| **ExperimentContract** — [`src/capabilities/exploration/experiment-contract.ts`](../../../src/capabilities/exploration/experiment-contract.ts) | Exported `canonical` (`:136-145`) and `sha256Digest` (`:147-149`) over canonical JSON; validation recomputes declared input/criteria/oracle digests (`:435-500`) and records `scientific_validity: "not_assessed"` (`:63`, `:955`). | Strict-TS owner; independent canonical helper duplicated from evidence. Fixture covers canonical/SHA-256 agreement, not full validation. |
| **Evidence adapter** — [`scripts/lib/evidence-adapter.mjs`](../../../scripts/lib/evidence-adapter.mjs) | `digestOf` (`:15-17`) hashes `canonical(value)` from the evidence wrapper; producer identity is an explicit mapping (`:11-13`) with no inferred trust; `subject.tree`, policy/identity/input digests are canonical JSON or explicit `"unknown"`. | No strict-TS wrapper; imports evidence `canonical`. Fixture covers `digestOf` parity only. |
| **Eval cache** — [`scripts/lib/evals/cache.mjs`](../../../scripts/lib/evals/cache.mjs) | Exported `canonical` (`:31-38`) with sorted keys and null/undefined → `null`; used by `reuseDecision` (`:70`) to compare the six identity inputs. No family/domain tag. | Independent legacy canonical helper duplicated from evidence; fixture covers canonical JSON agreement. |
| **Profile resolver** — [`src/capabilities/profiles/resolver.ts`](../../../src/capabilities/profiles/resolver.ts) | Private `canonicalize` (`:153-165`), exported `canonicalJson` (`:167-169`), private `digestOf` (`:171-173`) framing `sha256:` over canonical JSON; resolution `digest` set in `finishResolution` (`:175-180`) used by `resolveCapabilityProfile` (`:312`). No domain tag. | Strict-TS owner with its own duplicated canonical helper; fixture covers exported `canonicalJson` agreement. |

For all covered canonical-JSON helpers, the fixture/test proves byte-identical
canonical JSON and identical SHA-256 digests on the same controlled nested input
(`combined-nested-unicode-scalars`), and key-order stability when object keys are
reversed. For every raw-text digest (`correction-proposal` context, spec raw
`spec.digest`, domain `source_digest`), the fixture/test proves the digest equals
`sha256:` over the raw UTF-8 text and differs from the canonical-JSON digest of
the same string. The decision-frontier vector additionally pins validator and
projection outputs (`ok: true`, `open_questions`), `frontier.digest` over the
supplied frontier, and the readiness bridge status/blockers; `questionDigest`
coverage and selected-field framing are pinned by the question vector (an extra
field changes `digestOf` but not `questionDigest`).

### 2.2 Documented-only owners (not fixture-covered by this slice)

These inspected owners participate in canonical/digest identity but are not
pinned in the new fixture; they remain documented here and in the evidence page
as documented-only. No helper was extracted or changed.

| Owner | Current canonical/digest behavior | Why documented-only |
| --- | --- | --- |
| **Evidence bundle** — [`src/capabilities/evidence/bundle.ts`](../../../src/capabilities/evidence/bundle.ts) | Declares `BUNDLE_DIGEST_ALGORITHM = "sha256"` and `BUNDLE_DIGEST_DOMAINS = ["exact-bytes", "canonical-json"]` (`:41-42`, `:151`); `exactBytesDigestOf` hashes raw bytes (`:536-539`); `canonicalJsonDigestOf` uses `review-gate.ts` `digestOf` (`:541-543`), which hashes `canonical(value)` (`review-gate.ts:267-270`); canonical core appears at `:1510`. | Bundle manifest/inspection needs store/packet fixtures and effect adapters; this slice pins algorithm parity only, not bundle workflows. Existing bundle suite passes unchanged. |
| **Evidence store** — [`src/capabilities/evidence/store.ts`](../../../src/capabilities/evidence/store.ts) | Validates digest syntax with `validateDigestValue` (`:821-829`), validates digest pairs (`exact-bytes` + `canonical-json`) with `validateDigestPair` (`:840-862`) and compares pairs (`:867-890`); it validates/normalizes digest values and does not itself add a domain tag. | Store contract is a large temp-project/data-model surface already covered by its own suite; fixture would require multi-artifact store state, outside this docs/parity slice. |
| **Evidence store adapter** — [`src/adapters/evidence/store-io.ts`](../../../src/adapters/evidence/store-io.ts) | `exactBytesDigest` hashes raw bytes (`:269-271`); canonical round-trip check hashes parsed/value with `review-gate.ts` `digestOf` (`:342-389`); `canonicalJsonDigest` computed at `:1104-1120`. | Effectful filesystem adapter; documented-only here to avoid a store/filesystem fixture and any behavior coupling. Existing store-io suite passes unchanged. |

No per-family domain tag exists in any listed owner: canonical-JSON digests are
`sha256:` plus the SHA-256 of the canonical JSON string, and raw-text digests are
`sha256:` plus the SHA-256 of the raw UTF-8 bytes. Family separation is achieved
only by input selection/framing (raw text vs entire canonical value vs selected
fields) and by distinct contracts/versions, never by a hashed family/domain
prefix. This slice does not claim cryptographic domain separation beyond that
framing/selection difference.

## 3. Duplication and input-selection/framing observations

- **Duplicated canonical JSON implementations:** evidence contract (typed),
  decision-contract (private), experiment-contract (exported), eval cache
  (exported), profile resolver (private/exported wrapper), plus review-gate's
  canonical use through the evidence helper. The fixture proves they agree on
  valid JSON values at this revision; it does not authorize merging them.
- **Duplicated raw-text SHA-256 framing:** correction-proposal `contextDigest`,
  spec-contract `sha256Digest`/`spec.digest`/`text_digest`/`quote` digests,
  domain-projection `sha256Digest`/`source_digest`, bundle `exactBytesDigestOf`,
  and store-io `exactBytesDigest`. Each hashes raw UTF-8 text/bytes with the same
  `sha256:<hex>` shape and no domain tag.
- **Canonical JSON over the entire supplied value:** evidence `canonical` plus
  caller hashing, decision-contract `digestOf`, experiment-contract
  `sha256Digest`, decision-frontier `frontier.digest` over the supplied frontier,
  spec-contract `contract_digest` over the projected contract, evidence-adapter
  `digestOf`, profile-resolver `digestOf`, review-gate `digestOf`.
- **Canonical JSON over selected fields:** decision-contract `questionDigest`
  selects nine question fields (ignoring unrelated extra properties); evidence
  adapter and other families also hash explicit sub-objects/arrays for identity
  fields rather than arbitrary envelopes.
- **Version field naming is family-local:** `schema_version` (evidence, frontier,
  readiness, domain, experiment result), `contractVersion` (decision/correction
  contracts), `contract_version` (experiment contract), `version` (profiles).
  This slice forces no version-field uniformity and changes no version.

## 4. Parity vector coverage

The frozen fixture `scripts/lib/fixtures/canonical-digest-parity.json`
(`schema_version` `1.0.0`, `case_count` 16, SHA-256
`b46e7e9f0e1d9810c893d99610916f6403e4d096a00b3411c9d75fddffa5b220`)
contains:

- **5 canonical vectors** (`canonical_vectors`): key ordering, arrays and
  scalars, string escaping and Unicode, nested objects, and a combined nested/
  Unicode/scalar value — each pinning canonical JSON, SHA-256 hex and framed
  digest through the typed evidence owner and wrapper.
- **10 family vectors** (`family_vectors`): decision-contract `digestOf` and
  `questionFor`/`questionDigest`; correction-proposal raw-text `contextDigest`;
  decision-frontier `applyFrontierToReadiness` `frontier.digest` plus validator/
  projection outputs; spec-contract raw `spec.digest` and canonical
  `contract_digest`; domain-projection raw-text `source_digest` and projection
  summary; experiment-contract canonical/SHA-256; evidence-adapter `digestOf`;
  eval-cache `canonical`; profile-resolver `canonicalJson`.
- **1 framing vector** (`framing_vectors`): the same string hashed as raw UTF-8
  text (`correction-proposal.contextDigest`) versus canonical JSON
  (`evidence` canonical + decision-contract `digestOf`), pinning both digests and
  their difference.

The fixture also records `domain_tag.exists: false`. The model-free test
`scripts/lib/canonical-digest-parity.test.mjs` pins fixture schema/version, case
count 16, byte length 16460 and SHA-256; verifies every vector through wrapper
and typed paths where applicable; asserts determinism, key-order stability and
input non-mutation with before/after deep compares; verifies cross-family
canonical agreement and no family label inside canonical JSON or digests; and
runs a temp-only negative control that mutates an expected canonical field, an
expected family digest, the case count and the schema version and proves the
parity comparison fails independent of the file-SHA-256 freeze check, leaving
the repository fixture untouched. The test source self-scans for forbidden tokens
and effect/network imports. No existing fixture or historical vector is
rewritten; the existing 17 golden canonical vectors in
`contracts/evidence/fixtures/schema-parity.json` remain unchanged.

## 5. Non-extraction boundary aligned with `ADR-0008`

This slice authorizes **no** shared canonical library, kernel module, package,
schema engine, policy DSL, generic abstraction, forced version-field uniformity
or behavior/signature change. The duplicated helpers remain where they are; the
fixture only pins their current behavior so future changes cannot drift silently.

`ADR-0008:26-31` admits a narrow pure shared primitive only when all hold:

1. at least two real capability consumers exist or the candidate removes an
   existing boundary violation;
2. there is an explicit named public interface;
3. behavior/parity and purity tests exist; and
4. ownership is recorded in a spec or decision (`ADR-0008:45-47`).

`ADR-0008:73-74` also sets the migration sequence: unify duplicated canonical/
digest helpers "only after per-module parity fixtures". This slice supplies a
cross-family parity fixture and ownership record but does **not** satisfy or
approve a kernel admission decision: no approved spec proposes a shared
canonical kernel/public interface, no boundary violation is removed, and the
parity fixture proves current agreement without making extraction desirable or
authorized. Any future unification of canonical/digest helpers requires its own
approved spec (with named interface, parity/purity tests, recorded ownership and
the `ADR-0008` admission check) and must preserve exact current bytes/digests;
no generic kernel, plugin system, policy DSL/rule engine, dispatcher framework
or workspace is authorized by this slice.

## 6. Limits

- Synthetic fixture vectors only; no external consumer, production data, real
  run artifact or historical fixture was fetched, rewritten or rehashed.
- One macOS arm64 host; no network, paid/model draw, schema-tooling adoption or
  runtime behavior change. No formal JSON Schema is added (the new fixture lives
  under `scripts/lib/fixtures`, not `contracts/`).
- Documented-only owners (`bundle`, `store`, `store-io`) are covered by existing
  suites and citations here, not by new fixture vectors.
- This page and the evidence page do not close `#106`, the `V2.33.0` horizon or
  any other slice; repository-recorded references and remaining slices remain
  open for separate human decisions.
