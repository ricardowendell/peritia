---
id: SPEC-0218
title: Atomic enforced review authority and relevance repair
status: implemented
priority: high
profile: bug
milestone: V2.31.0
task: TASK-244
capabilities:
  - pipeline
  - evidence
created_at: 2026-12-21
updated_at: 2026-12-21
source_docs:
  - backlog/tasks/task-244 - review-bind-enforced-coverage-to-authorized-relevance.md
  - docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
  - docs/analysis/evidence/relevance-lineage.md
  - docs/specs/active/SPEC-0174-relevant-evidence-lineage.md
  - docs/specs/active/SPEC-0217-enforced-review-semantic-authority-handover.md
depends_on:
  - SPEC-0174-relevant-evidence-lineage
blocks:
  - SPEC-0219-final-preview-and-readiness-evidence-refresh
files:
  - src/capabilities/evidence/review-gate.ts
  - scripts/check-review-gate.mjs
  - scripts/lib/authority-json.mjs
  - scripts/lib/authority-json.test.mjs
  - scripts/lib/release-archive.mjs
  - scripts/lib/typescript-migration-rules.test.mjs
  - bin/peritia.mjs
  - scripts/lib/review-gate.test.mjs
  - scripts/lib/review-integration.test.mjs
  - scripts/lib/cli.test.mjs
  - scripts/lib/assurance-domain-typed.test.mjs
  - scripts/lib/evidence-vertical-journey.test.mjs
  - docs/cli.md
  - skills/review-code/references/evidence-packet.md
  - docs/analysis/evidence/relevance-lineage.md
  - docs/specs/active/SPEC-0218-enforced-review-criterion-evidence-relevance.md
tests:
  - node --test scripts/lib/review-gate.test.mjs
  - node --test scripts/lib/authority-json.test.mjs
  - node --test scripts/lib/assurance-domain-typed.test.mjs
  - node --test scripts/lib/review-integration.test.mjs
  - node --test scripts/lib/cli.test.mjs
  - node --test scripts/lib/evidence-vertical-journey.test.mjs
  - node --test scripts/lib/cli-contract.test.mjs
  - node --test scripts/lib/release-archive.test.mjs
  - node --test scripts/lib/typescript-migration-rules.test.mjs
  - node scripts/validate-skills.mjs --root skills
---

# SPEC-0218: Atomic enforced review authority and relevance repair

## Purpose

The enforced coverage resolver currently recognizes observed passing checks,
predicates, receipts and observations without establishing that the particular
evidence is eligible for the criterion. An unrelated green reference can thus
be counted as deterministic support, including in a mixed semantic/deterministic
case. The CLI cannot supply the semantic or eligibility authority needed by a
repaired boundary. Independent design review found that the relevance and CLI
changes must land atomically rather than stranding enforced CLI callers.

## User Outcome

An enforced review cannot count a passing evidence reference toward a criterion
unless independently supplied caller authority explicitly identifies that
reference as eligible for that criterion. Such a mapping is an accountable
caller assertion, not proof that the evidence is actually relevant.

## Scope

- The enforced review boundary MUST require explicit caller-authorized
  criterion-to-evidence eligibility for deterministic coverage references.
  Missing, unknown, malformed, mismatched or unauthorized mappings MUST NOT
  yield `allow` for a satisfied criterion.
- The CLI and wrapper MUST deliver the separately supplied caller authority to
  the boundary in the same atomic change; assessment and historical artifacts
  MUST remain readable. Missing authority MUST NOT restore permissive coverage.
- The boundary itself MUST validate `authority.subject`, approved semantic
  judgments and approved eligibility entries strictly on every direct or CLI
  enforced call before using any supplied authority. Missing, malformed or
  mismatched bindings or observations MUST produce named `incomplete`/`deny`
  outcomes for direct callers as well as the CLI. Existing direct callers must
  add the matching binding; no unbound compatibility fallback is permitted.
- Current enforcement MUST reject bare evidence-reference aliases and accept
  explicit forms only. Matching MUST be exact and case-sensitive; malformed,
  ambiguous or extra delimiters MUST fail closed.
- Current enforcement MUST reject whole-receipt references and
  observation-presence references as criterion support. Offline assessment and
  historical artifact readability MUST remain unchanged.
- The direct CLI help and `docs/cli.md` MUST document the new option. The
  wrapper's existing frozen `review gate --help` output and
  `scripts/lib/fixtures/cli-contract-v1.json` MUST remain byte-identical.
- The public CLI helper MUST be included in the runtime archive allowlist, and
  the maintained module-count baseline MUST be updated for the new helper; no
  other allowlist/baseline item may change.
- Eligibility mappings MUST bind the exact criterion and evidence reference to
  the reviewed subject and spec digest. A changed binding MUST require caller
  and reviewer reassessment; the mapping MUST NOT claim evidence completeness.
- A satisfied criterion with missing `evidence_refs` MUST NOT yield `allow` in
  current enforcement. Offline assessment and historical artifact readability
  MUST remain intact.
- Authority MUST remain separate from packet, findings, verdict, stored artifact
  and receipt claims. The boundary MUST NOT infer eligibility from a passing
  check, an evidence reference, a supplied semantic judgment or artifact text.
- A mixed-support criterion MUST NOT use an ineligible green reference to evade
  semantic-only subjective-criterion requirements. Existing failing checks,
  stale observations, semantic rejections and exception rules MUST retain their
  fail-closed behavior.
- Pure assessment and frozen assessment fixtures MUST retain their current
  behavior. Any enforced-mode compatibility change MUST be explicit and tested.
  Existing enforced consumers without eligibility or coverage may newly receive
  non-allow. No silent permissive fallback or schema version change is allowed.
- Tests MUST cover relevant versus unrelated pass references, missing and
  malformed authority, wrong criterion, mixed support, each supported reference
  form, stale or failed evidence, forged artifact authority, rejection of bare
  aliases and extra delimiters, rejected whole-receipt and observation refs,
  omitted and empty evidence refs, and duplicate observed identities.
- Documentation MUST distinguish caller-authorized eligibility from objective
  proof, identity authentication, reviewer independence and merge authority.

## Non-Goals

- Inventing relevance mappings, subjective classifications or judgments for
  SPEC-0216; changing its reviewer verdict; waiving any gate.
- A second implementation of paused SPEC-0217, changing pdlc policy or
  rewriting frozen fixtures, historical records or schema versions.

## Authority contract

The enforced-only `--semantic-authority <file>` MUST contain exactly
`subject`, `subjectiveCriteria`, `semanticJudgments` and `evidenceEligibility`.
`subject` binds `reviewed_subject_digest`, `spec_digest` and the existing
`policy_digest`. The latter binds the spec and normalized check descriptors;
it does **not** bind all caller settings. The caller and human reviewer must
inspect actual descriptors, required checks, trusted producers, exceptions,
time and effect classes separately.

The candidate authority shape and an illustrative JSON example are preserved in
paused SPEC-0217. Each eligibility entry names one criterion and one explicit,
case-sensitive reference; each semantic judgment names its criterion and a
nonempty statement. The caller is accountable for the assertions, and the human
reviewer independently evaluates relevance and sufficiency. The file is not
authentication or proof of reviewer independence.

Approved explicit forms are `check:<id>`, `predicate:<id>`,
`receipt:<id>#<predicate-id>` and `semantic:<judgment-id>`. The implementation
must not infer alias equivalence; empty components and extra separators are
rejected. Whole-receipt and observation-presence references cannot support
criterion coverage in current enforcement. Each reference component MUST be a
nonempty identifier with no whitespace, `:` or `#`. Deterministic components
MUST match freshly observed identities and the same literal reference MUST
appear in caller eligibility and coverage; semantic components MUST match
caller-supplied judgments. Unknown or nonexistent identifiers MUST fail closed.
Control characters MUST be rejected; comparisons MUST be exact without trimming
or Unicode normalization. A reference MUST resolve uniquely: duplicate observed
receipt or predicate identities MUST NOT resolve by first match or map overwrite.
Every referenced item MUST be authorized and resolve; another valid reference
MUST NOT mask an invalid or ineligible one.

The input object MUST contain exactly `subject`, `subjectiveCriteria`,
`semanticJudgments` and `evidenceEligibility`. `subject` MUST contain exactly
`reviewed_subject_digest`, `spec_digest` and `policy_digest`, each a
`sha256:` prefix followed by 64 lowercase hexadecimal characters. Each judgment
MUST contain exactly nonempty `id`, `criterion` and nonblank `statement`;
each eligibility entry MUST contain exactly nonempty `criterion` and
`reference`, with a deterministic reference only. The enforced boundary MUST
apply the same strict judgment and eligibility schemas as the CLI; legacy
direct-caller aliases (`reason`, `rationale`, judgment-level `subjective`) and
extra keys MUST NOT be accepted there. All three collections MUST be arrays.
Existing separately supplied trusted producers, exceptions, required checks and
time MUST NOT be overridden by this input. The option MUST occur at most once
and MUST be rejected in assessment mode.

The CLI MUST reject duplicate JSON object keys, including escaped-equivalent
keys, unknown keys, wrong types, duplicate judgment identifiers, duplicate
subjective criteria and duplicate criterion/reference pairs. The authority
input MUST be no larger than 1 MiB and no deeper than 32 JSON nesting levels,
with the outermost object at depth 1.
Empty arrays are valid when no corresponding authorization is needed. Values
MUST have the types and nonempty fields of the candidate example in SPEC-0217;
criteria and deterministic references MUST be checked against the freshly
observed spec and reference identities. Invalid invocation,
read, parse or shape returns exit 2; valid but non-authorizing or stale input
produces a non-allow decision and exit 1. The duplicate-key-safe parser MUST be
bounded and tested, use no new dependency and MUST NOT change assessment-mode
parsing.

The authority-only parser MUST read no more than 1 MiB plus one byte before
rejecting oversize input, reject invalid UTF-8, and completely scan JSON
structure and strings before parsing or constructing the value. It MUST reject
invalid JSON, trailing content, malformed escapes and excessive depth. It MUST
compare decoded object keys within each object so escaped-equivalent duplicates
are rejected, and MUST handle prototype-named keys without prototype mutation.
Tests MUST cover exact and over-limit input, depths 32 and 33, nested and
escaped duplicates, string escapes and structural characters, invalid UTF-8,
malformed JSON and prototype-named keys.

Malformed invocation, read, JSON, grammar or shape errors MUST exit 2. A
well-formed authority input with unknown criterion or observed identity, missing
authority, stale binding or other enforcement failure MUST produce a named
non-allow decision and exit 1. JSON output MUST retain the semantic judgment
disclosure; text output MUST identify semantic support without calling it proof.
The unchanged wrapper help cannot advertise the option; direct CLI help and
`docs/cli.md` provide discovery.

The approved one-time human-governed transition applies only to this atomic
repair. The user independently reviews the frozen candidate and separately
decides merge. After the human supplies their actual verdict, the pdlc review
record MUST truthfully identify the human reviewer and the one-time exception,
and MUST NOT claim an enforced allow. Temporary authority and evidence artifacts
MUST remain outside the observed worktree; the reviewer MUST re-observe the
frozen candidate after checks and require reassessment if it changes. If pdlc
cannot represent this record truthfully, stop. The repaired CLI is used for
later reviews only after merge.

## Acceptance Criteria

1. A fresh, passing deterministic reference with explicit matching caller
   eligibility may support its named criterion; a passing reference with no
   matching caller eligibility cannot establish that criterion.
2. An unrelated or unapproved green reference cannot turn semantic-only support
   into accepted mixed support or satisfy an unrelated criterion. This holds
   across supported evidence reference forms.
3. Malformed, missing, stale, mismatched and artifact-embedded authority, failing
   required checks and semantic rejections never produce an `allow`; tests name
   the observed non-allow outcomes.
4. Assessment and frozen fixture behavior remain unchanged; enforced
   compatibility changes and caller-accountability limits are documented.
5. The direct CLI and wrapper accept separately supplied approved authority,
   produce consistent enforced decisions, reject bare aliases, and preserve the
   frozen wrapper help and CLI fixture.
6. Only declared files change, declared tests and policy gates pass, and the
   human independently reviews every criterion and the authority boundary.

## Open Questions

None

## Prompt Notes

- **Entities:** caller authority, observed evidence, criterion, eligibility,
  semantic support and ReviewGateDecision as defined in existing documents.
- **Approach:** Reproduce unrelated-green and mixed-support false acceptance
  with failing tests at the real enforced boundary. Design the authority
  handover before implementation; preserve assessment behavior.
- **Safeguards:** A caller's mapping cannot prove relevance or authenticate
  identity. Do not make packet-controlled assertions authoritative; retain
  independent review and human merge gates. The reviewer MUST independently
  assess the appropriateness and sufficiency of the caller's mappings and
  judgments; the mapping is not a representation of partial-criterion proof.
- **Operations order:** First write failing tests for both proven defects and
  authority bounds. Implement the boundary binding and exact-reference rules,
  then the strict parser and CLI handover, update documentation and existing
  test inputs deliberately, and rerun the full declared gates. Freeze the
  candidate and hand the exact commit to the human reviewer without claiming
  their approval.

## Results

Implemented on the local candidate branch; this record claims no enforced
`allow`, approval or merge. The human reviewer independently reviews the frozen
candidate and separately decides merge (one-time human-governed transition per
the Authority contract).

- **Boundary repair (`src/capabilities/evidence/review-gate.ts`)**: enforced
  coverage now requires strict caller authority bound to observed
  `reviewed_subject_digest`/`spec_digest`/`policy_digest` with exact
  `subjectiveCriteria`, `semanticJudgments` (`id`/`criterion`/nonblank
  `statement`; legacy aliases rejected) and deterministic
  `evidenceEligibility` (`criterion` + exact literal `reference`). Only explicit
  `check:<id>`, `predicate:<id>`, `receipt:<id>#<predicate-id>` and
  `semantic:<judgment-id>` forms resolve; bare aliases, whole-receipt
  `receipt:<id>`, `observation:*`, extra delimiters, control characters,
  duplicate observed receipt/predicate identities and stale/missing/malformed
  authority fail closed (named non-allow reasons, including
  `missing_authority`, `invalid_authority_subject`, `stale_authority_binding`,
  `invalid_semantic_judgment`, `invalid_criterion_authority`,
  `invalid_evidence_eligibility`, `unresolved_evidence_eligibility`,
  `unauthorized_coverage_evidence`, `ambiguous_observed_identity`,
  `invalid_coverage_evidence_reference`, `invalid_coverage_evidence`,
  `unresolved_coverage_evidence`, `missing_coverage_evidence` and
  `semantic_support_not_subjective`). Omitted or empty `evidence_refs` no
  longer allow; ineligible green refs cannot mask invalid refs or evade
  mixed/semantic-subjective rules; existing failing checks, stale observations,
  exceptions, semantic rejections and frozen assessment fixtures retain their
  behavior. Offline assessment (`evaluateReviewGate`) is unchanged.
- **Bounded parser (`scripts/lib/authority-json.mjs`)**:
  dependency-free UTF-8 reader/lexer/parser capped at 1,048,576 bytes (reads at
  most bound + 1 byte), JSON nesting depth 32 (outermost object depth 1),
  rejects invalid UTF-8, malformed escapes/JSON/trailing content/raw controls,
  compares decoded keys per object (nested and escaped-equivalent duplicates
  rejected) and handles prototype-named keys without prototype mutation; it
  fully scans before constructing the value. No new dependency; assessment
  parsing unchanged.
- **CLI/wrapper (`scripts/check-review-gate.mjs`)**: enforced-only
  `--semantic-authority <file>` at most once, rejected in assessment mode,
  strict shape duplicate decoded-key-safe parse, exit 2 for malformed
  invocation/read/JSON/grammar/shape, exit 1 named non-allow for well-formed
  unknown/stale/unauthorized authority, exit 0 only actual allow. JSON retains
  `semantic_support` disclosure; enforced text identifies semantic support as
  “semantic judgment, not deterministic proof”. Direct CLI help and `docs/cli.md`
  document the option; wrapper forwards argv and its frozen `review gate
  --help`/`scripts/lib/fixtures/cli-contract-v1.json` stay byte-identical.
- **Declared test updates**: `scripts/lib/review-gate.test.mjs`,
  `scripts/lib/review-integration.test.mjs` (direct/wrapper parity, strict
  authority, parser/CLI exit behavior), `scripts/lib/cli.test.mjs` (enforced
  stored-packet `check:lint` + bound `--semantic-authority`; assessment and
  read-only assertions preserved), `scripts/lib/assurance-domain-typed.test.mjs`
  (bound authority and strict refs; frozen-artifact hash entries for the two
  updated declared test files only), `scripts/lib/evidence-vertical-journey.test.mjs`
  (explicit refs + bound authority, direct/stored parity),
  `scripts/lib/authority-json.test.mjs` (size/depth/duplicate/escape/UTF-8/
  malformed/prototype bounds), plus minimal runtime-archive allowlist
  (`scripts/lib/release-archive.mjs`) and module-count baseline
  (`scripts/lib/typescript-migration-rules.test.mjs`) updates.
- **Docs**: `docs/cli.md`, `skills/review-code/references/evidence-packet.md`
  and `docs/analysis/evidence/relevance-lineage.md` document the option,
  reference forms, strict parsing, assessment/enforcement split,
  fail-closed behavior and caller-accountability limits (caller eligibility and
  judgments are assertions, not objective proof, identity authentication,
  reviewer independence or merge authority; the independent reviewer evaluates
  mappings/judgments).
- **Observed verification in the isolated worktree** (Node v24.22.3, npm
  11.19.1):
  - `node --test scripts/lib/review-gate.test.mjs` — 18/18 pass
  - `node --test scripts/lib/authority-json.test.mjs` — 6/6 pass
  - `node --test scripts/lib/assurance-domain-typed.test.mjs` — 7/7 pass
  - `node --test scripts/lib/review-integration.test.mjs` — 10/10 pass
  - `node --test scripts/lib/cli.test.mjs` — 32/32 pass
  - `node --test scripts/lib/evidence-vertical-journey.test.mjs` — 4/4 pass
  - `node --test scripts/lib/cli-contract.test.mjs` — 9/9 pass
  - `node --test scripts/lib/release-archive.test.mjs` +
    `node --test scripts/lib/typescript-migration-rules.test.mjs` — 24/24 pass
  - `npm run --silent selftest` — exit 0; test summaries 575 evals + 770 lib +
    90 bootstrap + 7 staleness + 4 rust-luminary + 11 typed = 1457 pass, 0 fail
  - `node scripts/validate-skills.mjs --root skills`, full `lint` gate
    (including offline `npm ci` and `boundaries`), `npx tsc --noEmit`,
    `npm run --silent lint:code`, `npm run --silent check:catalog`,
    `npm run --silent docs:check`, `node scripts/eval.mjs check --root skills`,
    `node scripts/check-sensor-parity.mjs`, `node scripts/check-evidence.mjs` —
    all exit 0.
  - Parser bounds observed: exact 1,048,576-byte input accepted and
    1,048,577-byte input rejected; depth 32 accepted and depth 33 rejected;
    exact/over-limit file reading rejects over-limit; nested and
    escaped-equivalent duplicate keys, invalid UTF-8, malformed JSON/escapes,
    trailing content and malformed escapes rejected; prototype-named keys
    parsed without prototype mutation.
- **Limits / not run**: behavioural/paid evals were not run (not required and
  not a gate); no push, tag, publication or merge occurred; `package.json`
  defines no `test` script, so the full model-free suite was run via
  `npm run --silent selftest` plus the policy gates above; temporary authority
  and review artifacts lived under OS temp directories and were removed; the
  candidate remains frozen for independent human review and separate merge
  decision.
