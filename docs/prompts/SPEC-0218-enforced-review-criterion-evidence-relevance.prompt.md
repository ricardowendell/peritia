---
spec: SPEC-0218
spec_sha: c8c0d679ccb00673e89aaa9221ef980ff568a833ef5d5f1054ef7e14ab66c2a0
contract_sha: 706018c39f0f83a3f2f7cea1529cf79bcf17ed594cefc7f67e6e19d533fcac4c
---

# Implementation Prompt: SPEC-0218 Atomic enforced review authority and relevance repair

## Source Spec

- docs/specs/active/SPEC-0218-enforced-review-criterion-evidence-relevance.md
- docs/specs/active/SPEC-0217-enforced-review-semantic-authority-handover.md (paused design record and illustrative candidate schema)
- docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
- docs/analysis/evidence/relevance-lineage.md

## Requirements

- [required] [OB-1] The enforced review boundary MUST require explicit caller-authorized criterion-to-evidence eligibility for deterministic coverage references. (source: SPEC-0218 OB-1).
- [required] [OB-2] Missing, unknown, malformed, mismatched or unauthorized mappings MUST NOT yield `allow` for a satisfied criterion. (source: SPEC-0218 OB-2).
- [required] [OB-3] The CLI and wrapper MUST deliver the separately supplied caller authority to the boundary in the same atomic change; assessment (source: SPEC-0218 OB-3).
- [required] [OB-4] historical artifacts MUST remain readable. (source: SPEC-0218 OB-4).
- [required] [OB-5] Missing authority MUST NOT restore permissive coverage. (source: SPEC-0218 OB-5).
- [required] [OB-6] The boundary itself MUST validate `authority.subject`, approved semantic judgments and approved eligibility entries strictly on every direct or CLI enforced call before using any supplied authority. (source: SPEC-0218 OB-6).
- [required] [OB-7] Missing, malformed or mismatched bindings or observations MUST produce named `incomplete`/`deny` outcomes for direct callers as well as the CLI. (source: SPEC-0218 OB-7).
- [required] [OB-8] Current enforcement MUST reject bare evidence-reference aliases and accept explicit forms only. (source: SPEC-0218 OB-8).
- [required] [OB-9] Matching MUST be exact and case-sensitive; malformed, ambiguous (source: SPEC-0218 OB-9).
- [required] [OB-10] extra delimiters MUST fail closed. (source: SPEC-0218 OB-10).
- [required] [OB-11] Current enforcement MUST reject whole-receipt references and observation-presence references as criterion support. (source: SPEC-0218 OB-11).
- [required] [OB-12] Offline assessment and historical artifact readability MUST remain unchanged. (source: SPEC-0218 OB-12).
- [required] [OB-13] The direct CLI help and `docs/cli.md` MUST document the new option. (source: SPEC-0218 OB-13).
- [required] [OB-14] The wrapper's existing frozen `review gate --help` output and `scripts/lib/fixtures/cli-contract-v1.json` MUST remain byte-identical. (source: SPEC-0218 OB-14).
- [required] [OB-15] The public CLI helper MUST be included in the runtime archive allowlist (source: SPEC-0218 OB-15).
- [required] [OB-16] and the maintained module-count baseline MUST be updated for the new helper; no other allowlist/baseline item may change. (source: SPEC-0218 OB-16).
- [required] [OB-17] Eligibility mappings MUST bind the exact criterion and evidence reference to the reviewed subject and spec digest. (source: SPEC-0218 OB-17).
- [required] [OB-18] A changed binding MUST require caller and reviewer reassessment (source: SPEC-0218 OB-18).
- [required] [OB-19] the mapping MUST NOT claim evidence completeness. (source: SPEC-0218 OB-19).
- [required] [OB-20] A satisfied criterion with missing `evidence_refs` MUST NOT yield `allow` in current enforcement. (source: SPEC-0218 OB-20).
- [required] [OB-21] Offline assessment and historical artifact readability MUST remain intact. (source: SPEC-0218 OB-21).
- [required] [OB-22] Authority MUST remain separate from packet, findings, verdict, stored artifact and receipt claims. (source: SPEC-0218 OB-22).
- [required] [OB-23] The boundary MUST NOT infer eligibility from a passing check, an evidence reference, a supplied semantic judgment or artifact text. (source: SPEC-0218 OB-23).
- [required] [OB-24] A mixed-support criterion MUST NOT use an ineligible green reference to evade semantic-only subjective-criterion requirements. (source: SPEC-0218 OB-24).
- [required] [OB-25] Existing failing checks, stale observations, semantic rejections and exception rules MUST retain their fail-closed behavior. (source: SPEC-0218 OB-25).
- [required] [OB-26] Pure assessment and frozen assessment fixtures MUST retain their current behavior. (source: SPEC-0218 OB-26).
- [required] [OB-27] Any enforced-mode compatibility change MUST be explicit and tested. (source: SPEC-0218 OB-27).
- [required] [OB-28] Tests MUST cover relevant versus unrelated pass references, missing and malformed authority, wrong criterion, mixed support, each supported reference form, stale or failed evidence, forged artifact authority, rejection of bare aliases and extra delimiters, rejected whole-receipt and observation refs, omitted and empty evidence refs, and duplicate observed identities. (source: SPEC-0218 OB-28).
- [required] [OB-29] Documentation MUST distinguish caller-authorized eligibility from objective proof, identity authentication, reviewer independence and merge authority. (source: SPEC-0218 OB-29).
- [required] [OB-30] The enforced-only `--semantic-authority <file>` MUST contain exactly `subject`, `subjectiveCriteria`, `semanticJudgments` and `evidenceEligibility`. (source: SPEC-0218 OB-30).
- [required] [OB-31] Each reference component MUST be a nonempty identifier with no whitespace, `:` or `#`. (source: SPEC-0218 OB-31).
- [required] [OB-32] Deterministic components MUST match freshly observed identities (source: SPEC-0218 OB-32).
- [required] [OB-33] the same literal reference MUST appear in caller eligibility and coverage (source: SPEC-0218 OB-33).
- [required] [OB-34] semantic components MUST match caller-supplied judgments. (source: SPEC-0218 OB-34).
- [required] [OB-35] Unknown or nonexistent identifiers MUST fail closed. (source: SPEC-0218 OB-35).
- [required] [OB-36] Control characters MUST be rejected (source: SPEC-0218 OB-36).
- [required] [OB-37] comparisons MUST be exact without trimming or Unicode normalization. (source: SPEC-0218 OB-37).
- [required] [OB-38] A reference MUST resolve uniquely: duplicate observed receipt (source: SPEC-0218 OB-38).
- [required] [OB-39] predicate identities MUST NOT resolve by first match or map overwrite. (source: SPEC-0218 OB-39).
- [required] [OB-40] Every referenced item MUST be authorized and resolve (source: SPEC-0218 OB-40).
- [required] [OB-41] another valid reference MUST NOT mask an invalid or ineligible one. (source: SPEC-0218 OB-41).
- [required] [OB-42] The input object MUST contain exactly `subject`, `subjectiveCriteria`, `semanticJudgments` and `evidenceEligibility`. (source: SPEC-0218 OB-42).
- [required] [OB-43] `subject` MUST contain exactly `reviewed_subject_digest`, `spec_digest` and `policy_digest`, each a `sha256:` prefix followed by 64 lowercase hexadecimal characters. (source: SPEC-0218 OB-43).
- [required] [OB-44] Each judgment MUST contain exactly nonempty `id`, `criterion` and nonblank `statement` (source: SPEC-0218 OB-44).
- [required] [OB-45] each eligibility entry MUST contain exactly nonempty `criterion` and `reference`, with a deterministic reference only. (source: SPEC-0218 OB-45).
- [required] [OB-46] The enforced boundary MUST apply the same strict judgment and eligibility schemas as the CLI; legacy direct-caller aliases (`reason`, `rationale`, judgment-level `subjective`) (source: SPEC-0218 OB-46).
- [required] [OB-47] extra keys MUST NOT be accepted there. (source: SPEC-0218 OB-47).
- [required] [OB-48] All three collections MUST be arrays. (source: SPEC-0218 OB-48).
- [required] [OB-49] Existing separately supplied trusted producers, exceptions, required checks and time MUST NOT be overridden by this input. (source: SPEC-0218 OB-49).
- [required] [OB-50] The option MUST occur at most once (source: SPEC-0218 OB-50).
- [required] [OB-51] MUST be rejected in assessment mode. (source: SPEC-0218 OB-51).
- [required] [OB-52] The CLI MUST reject duplicate JSON object keys, including escaped-equivalent keys, unknown keys, wrong types, duplicate judgment identifiers, duplicate subjective criteria and duplicate criterion/reference pairs. (source: SPEC-0218 OB-52).
- [required] [OB-53] The authority input MUST be no larger than 1 MiB and no deeper than 32 JSON nesting levels, with the outermost object at depth 1. (source: SPEC-0218 OB-53).
- [required] [OB-54] Values MUST have the types and nonempty fields of the candidate example in SPEC-0217; criteria (source: SPEC-0218 OB-54).
- [required] [OB-55] deterministic references MUST be checked against the freshly observed spec and reference identities. (source: SPEC-0218 OB-55).
- [required] [OB-56] The duplicate-key-safe parser MUST be bounded and tested, use no new dependency (source: SPEC-0218 OB-56).
- [required] [OB-57] MUST NOT change assessment-mode parsing. (source: SPEC-0218 OB-57).
- [required] [OB-58] The authority-only parser MUST read no more than 1 MiB plus one byte before rejecting oversize input, reject invalid UTF-8, and completely scan JSON structure and strings before parsing or constructing the value. (source: SPEC-0218 OB-58).
- [required] [OB-59] It MUST reject invalid JSON, trailing content, malformed escapes and excessive depth. (source: SPEC-0218 OB-59).
- [required] [OB-60] It MUST compare decoded object keys within each object so escaped-equivalent duplicates are rejected (source: SPEC-0218 OB-60).
- [required] [OB-61] and MUST handle prototype-named keys without prototype mutation. (source: SPEC-0218 OB-61).
- [required] [OB-62] Tests MUST cover exact and over-limit input, depths 32 and 33, nested and escaped duplicates, string escapes and structural characters, invalid UTF-8, malformed JSON and prototype-named keys. (source: SPEC-0218 OB-62).
- [required] [OB-63] Malformed invocation, read, JSON, grammar or shape errors MUST exit 2. (source: SPEC-0218 OB-63).
- [required] [OB-64] A well-formed authority input with unknown criterion or observed identity, missing authority, stale binding or other enforcement failure MUST produce a named non-allow decision and exit 1. (source: SPEC-0218 OB-64).
- [required] [OB-65] JSON output MUST retain the semantic judgment disclosure (source: SPEC-0218 OB-65).
- [required] [OB-66] text output MUST identify semantic support without calling it proof. (source: SPEC-0218 OB-66).
- [required] [OB-67] After the human supplies their actual verdict, the pdlc review record MUST truthfully identify the human reviewer and the one-time exception (source: SPEC-0218 OB-67).
- [required] [OB-68] and MUST NOT claim an enforced allow. (source: SPEC-0218 OB-68).
- [required] [OB-69] Temporary authority and evidence artifacts MUST remain outside the observed worktree (source: SPEC-0218 OB-69).
- [required] [OB-70] the reviewer MUST re-observe the frozen candidate after checks and require reassessment if it changes. (source: SPEC-0218 OB-70).
- [required] [OB-71] The reviewer MUST independently assess the appropriateness and sufficiency of the caller's mappings and judgments; the mapping is not a representation of partial-criterion proof. (source: SPEC-0218 OB-71).

## Entities

- [suggested] Use accepted vocabulary from docs/glossary.md: caller authority, evidence eligibility, semantic support, ReviewPacket, ReviewFinding, ReviewVerdict and ReviewGateDecision. (source: SPEC-0218 Prompt Notes Entities).
- [required] Only paths listed under Structure may be written; existing callers and frozen fixtures are regression surfaces. (source: SPEC-0218 Prompt Notes Entities).

## Approach

- [required] Work in the supplied isolated worktree. Read the spec, the relevant declarations in src/capabilities/evidence/review-gate.ts and scripts/check-review-gate.mjs, the existing tests named under Structure, docs/analysis/evidence/relevance-lineage.md, the review-skill reference and docs/cli.md before editing. Preserve unrelated behavior. (source: SPEC-0218 Prompt Notes Approach).
- [required] Follow the proven reproduction: currently the boundary allows a non-subjective semantic-only criterion once an unrelated passing check is added, omitted evidence_refs allow in enforcement, and the CLI has no semantic-authority option. Add failing tests demonstrating these before implementation and report only observed outcomes. (source: SPEC-0218 Prompt Notes Approach).
- [required] Implement the minimal strict contract directly in the pure boundary and CLI adapter without a general policy engine or new dependency. Reuse existing normalization, collector observation, receipt-handover, canonical digest and gate-result machinery where applicable. Add only the bounded authority JSON helper and tests declared in the spec. (source: SPEC-0218 Prompt Notes Approach).
- [required] Use the exact authority JSON shape and semantics in the Authority contract section of SPEC-0218. Deterministic eligibility references are check:<id>, predicate:<id> or receipt:<id>#<predicate-id>; semantic references are semantic:<judgment-id>. Bare aliases, whole-receipt, observation-presence, empty, malformed, control-character and ambiguous references must fail closed in enforcement. Do not weaken assessment mode. (source: SPEC-0218 Prompt Notes Approach).
- [required] Use fresh observations and separate caller authority. The boundary validates strict authority schema and its subject bindings on every direct and CLI enforced call before using judgments or eligibility. No implicit fallback may restore permissive coverage. Keep descriptors and other caller settings separate; policy_digest covers only spec and normalized check descriptors as stated in the spec. (source: SPEC-0218 Prompt Notes Approach).
- [required] Keep transient generated authority, packet, findings, verdict and review artifacts in a temporary directory outside the repository and clean them up. Do not mutate the frozen candidate while collecting or reviewing. Freeze a clean commit for the human reviewer. (source: SPEC-0218 Prompt Notes Approach).
- [required] Update documentation truthfully for the direct-CLI option, strict parsing/reference semantics, fail-closed enforced behavior, judgment-not-proof wording and human-review limitation. Leave frozen wrapper review-gate help and the cli-contract-v1 fixture byte-identical; the wrapper forwards argv to the CLI. (source: SPEC-0218 Prompt Notes Approach).

## Structure

- [write] `src/capabilities/evidence/review-gate.ts` — pure enforced-boundary schema, binding, exact eligibility/reference validation and missing-coverage failure; no effects. (source: SPEC-0218 files).
- [write] `scripts/check-review-gate.mjs` — enforced-only --semantic-authority option, bounded strict parser integration and exit behavior; assessment parsing unchanged. (source: SPEC-0218 files).
- [write] `scripts/lib/authority-json.mjs` — dependency-free bounded UTF-8 byte reader/lexer/parser with duplicate decoded-key and depth checks. (source: SPEC-0218 files).
- [write] `scripts/lib/authority-json.test.mjs` — parser boundary and negative tests. (source: SPEC-0218 files).
- [write] `scripts/lib/release-archive.mjs` — add only the new public-CLI helper to the runtime library allowlist. (source: SPEC-0218 files).
- [write] `scripts/lib/typescript-migration-rules.test.mjs` — update only the maintained scripts/lib module-count baseline for the new helper. (source: SPEC-0218 files).
- [write] `bin/peritia.mjs` — only if wrapper forwarding needs adjustment; existing help output must not change. (source: SPEC-0218 files).
- [write] `scripts/lib/review-gate.test.mjs` — direct-boundary tests and enforced test updates. (source: SPEC-0218 files).
- [write] `scripts/lib/review-integration.test.mjs` — direct and wrapper CLI tests, stored/direct parity and frozen-assessment regression. (source: SPEC-0218 files).
- [write] `scripts/lib/assurance-domain-typed.test.mjs` — update typed authority inputs/assertions for strict bound authority. (source: SPEC-0218 files).
- [write] `scripts/lib/evidence-vertical-journey.test.mjs` — update journey inputs/assertions for bound authority and exact refs. (source: SPEC-0218 files).
- [write] `docs/cli.md` — document the option and limits. (source: SPEC-0218 files).
- [write] `skills/review-code/references/evidence-packet.md` — document authority, eligibility and judgment-not-proof boundary. (source: SPEC-0218 files).
- [write] `docs/analysis/evidence/relevance-lineage.md` — document enforced eligibility resolution and compatibility boundaries. (source: SPEC-0218 files).
- [write] `docs/specs/active/SPEC-0218-enforced-review-criterion-evidence-relevance.md` — record implementation evidence and final status only after verification. (source: SPEC-0218 files).

## Operations

- [required] Step 1: Read the spec, source docs, gate/CLI/tests and current docs. Add focused tests that reproduce the existing failures; run each new test and see it fail before implementation, recording the red evidence. (source: SPEC-0218 Prompt Notes Operations order).
- [required] Step 2: Add parser tests (exact/over 1 MiB, depth 32/33, duplicate nested and escaped-equivalent keys, string escapes, invalid UTF-8/JSON/trailing data, prototype-named keys), authority schema/binding failures, missing/empty refs, bare aliases, whole-receipt and observation-presence rejection, exact unique reference resolution, related versus unrelated passing evidence, mixed semantic/deterministic support, semantic rejection, stale subject/spec/policy, wrapper parity and frozen assessment behavior. Run these red where behavior is missing. (source: SPEC-0218 Prompt Notes Operations order).
- [required] Step 3: Implement the bounded parser with no new dependency; keep it authority-only and preserve ordinary assessment JSON parsing. Implement strict authority validation/binding and exact reference eligibility at the pure enforced boundary; update tests encoding the stricter contract without weakening frozen fixtures or assessment assertions. (source: SPEC-0218 Prompt Notes Operations order).
- [required] Step 4: Add --semantic-authority to check-review-gate.mjs only in enforced mode with at-most-once validation, size/depth/duplicate decoded-key handling before parsing or using values, exit 2 for malformed invocation/read/JSON/shape, exit 1 for well-formed non-allow decisions, and exit 0 only on actual allow. Keep wrapper forwarding unchanged; verify direct/wrapper parity and unchanged frozen help output. (source: SPEC-0218 Prompt Notes Operations order).
- [required] Step 5: Update docs/cli.md, the review-code evidence-packet reference and relevance-lineage.md for the option, exact accepted reference forms, strict schema/grammar behavior, assessment/enforcement separation, caller accountability and trust limits. (source: SPEC-0218 Prompt Notes Operations order).
- [required] Step 6: Run every declared test and project policy gate from the worktree with npm ci --ignore-scripts --no-audit --no-fund --offline, the spec's declared tests, npm run --silent lint:code, npx tsc --noEmit, npm run --silent boundaries, docs/catalog/evidence/validate-skills/eval checks and post-commit spec-check as applicable. Report exact observed results and any unverified/human-only items honestly. (source: SPEC-0218 Prompt Notes Operations order).
- [required] Step 7: Verify only declared files changed, no temp artifacts remain and the worktree is clean; update Results in SPEC-0218 with exact commands/counts/limits and status implemented, then commit locally with a Conventional Commit. Do not push, create/move a tag, publish, or claim the human review/merge happened. (source: SPEC-0218 Prompt Notes Operations order).

## Norms

- [suggested] Node 24+ ESM, strict TypeScript for pure domain modules, English prose and Conventional Commits. Match surrounding style; no formatter, auto-fix, repo-wide rewrite or dependency. Changes stay scoped and respect architecture dependency direction (pure boundary above effect adapters). Follow AGENTS.md and docs/pipeline.md; run the full gate suite in the isolated worktree before claiming success. (source: SPEC-0218 Prompt Notes Norms).

## Safeguards

- [required] Do not edit outside the declared files, including paused SPEC-0217, historical specs/ADRs/runs, frozen fixtures, policies, package files, release scripts or docs/README.md. Do not change pdlc policy, add a workflow/stage or implement a permanent bootstrap adapter. (source: SPEC-0218 Prompt Notes Safeguards).
- [required] Caller-supplied eligibility and judgments remain assertions, not proof of relevance, identity authentication, reviewer independence or merge authority. Never derive authority from packet, findings, verdict, receipts, stored artifacts, fixture content or worker assertions; never waive or replace the gate or fabricate an enforced allow. (source: SPEC-0218 Prompt Notes Safeguards).
- [required] The human will independently review the frozen candidate and separately decide merge. Do not invent that verdict or a merge approval; stop and report any genuine blocking constraint instead of bypassing it. (source: SPEC-0218 Prompt Notes Safeguards).
- [required] Do not claim live CI, publication, admin or external outcomes, paid draws or production readiness. Do not push, tag or publish. (source: SPEC-0218 Prompt Notes Safeguards).

## Verification

- [required] Verify AC-1: A fresh, passing deterministic reference with explicit matching caller eligibility may support its named criterion; a passing reference with no matching caller eligibility cannot establish that criterion. (source: SPEC-0218 AC-1).
- [required] Verify AC-2: An unrelated or unapproved green reference cannot turn semantic-only support into accepted mixed support or satisfy an unrelated criterion. This holds across supported evidence reference forms. (source: SPEC-0218 AC-2).
- [required] Verify AC-3: Malformed, missing, stale, mismatched and artifact-embedded authority, failing required checks and semantic rejections never produce an `allow`; tests name the observed non-allow outcomes. (source: SPEC-0218 AC-3).
- [required] Verify AC-4: Assessment and frozen fixture behavior remain unchanged; enforced compatibility changes and caller-accountability limits are documented. (source: SPEC-0218 AC-4).
- [required] Verify AC-5: The direct CLI and wrapper accept separately supplied approved authority, produce consistent enforced decisions, reject bare aliases, and preserve the frozen wrapper help and CLI fixture. (source: SPEC-0218 AC-5).
- [required] Verify AC-6: Only declared files change, declared tests and policy gates pass, and the human independently reviews every criterion and the authority boundary. (source: SPEC-0218 AC-6).

- [required] For every declared test file run node --test <file> and report observed pass/fail counts and exit status. For parser tests show exact, over-boundary, depth, duplicate-key, invalid UTF-8/JSON and prototype-key outcomes. For boundary/CLI tests show allow on a fully authorized fresh fixture and named non-allow reasons for each negative. Keep red-then-green chronology honest, preserve frozen fixtures/assessment tests, confirm scope by git diff --name-only base..HEAD, run full policy gates, then verify the post-commit spec check and clean worktree. (source: SPEC-0218 AC-1..AC-6).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated. The implementation is still awaiting the user's independent human review and separate merge decision; no enforced-allow claim may be recorded for that bootstrap.
