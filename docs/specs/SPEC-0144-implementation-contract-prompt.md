---
id: SPEC-0144
title: Implementation contracts preserve REASONS obligations and exact scope in implementation prompts
status: implemented
priority: high
task: TASK-126
milestone: V2.8.0
capabilities:
  - pipeline
  - evidence
  - evals
profile: feature
created_at: 2026-12-16
updated_at: 2026-12-16
source_docs:
  - backlog/tasks/task-126 - pipeline-the-implementation-prompt-separates-mandatory-from-suggested-and-reuse-becomes-a-reasoned-default.md
  - https://github.com/ricardowendell/peritia/issues/39
  - docs/milestones/V2.8.0.md
  - docs/strategy/v2/reconciliation.md
  - docs/decisions/ADR-0005-spec-contracts-are-provenance-bound-projections.md
  - docs/glossary.md
  - docs/specs/active/SPEC-0139-spec-contract-readiness.md
related_decisions:
  - ADR-0005
depends_on: []
blocks: []
files:
  - scripts/lib/implementation-contract.mjs
  - scripts/lib/implementation-contract.test.mjs
  - scripts/lib/fixtures/implementation-contracts.json
  - scripts/implementation-contract.mjs
  - skills/write-implementation-prompt/SKILL.md
  - skills/write-implementation-prompt/references/implementation-contract.md
  - docs/analysis/controlled-language/arms/08-write-implementation-prompt-1.json
  - docs/analysis/controlled-language/arms/09-write-implementation-prompt-4.json
  - docs/evals/controlled-language.md
  - scripts/lib/controlled-language-screen.test.mjs
  - evals/write-implementation-prompt/cases.md
  - evals/write-implementation-prompt/fixtures/7/AGENTS.md
  - evals/write-implementation-prompt/fixtures/7/docs/specs/SPEC-0001-demo.md
  - docs/evals/coverage.md
  - docs/evals/implementation-contracts.md
  - docs/specs/active/SPEC-0144-implementation-contract-prompt.md
tests:
  - node --test scripts/lib/implementation-contract.test.mjs
  - node --test scripts/lib/controlled-language.test.mjs scripts/lib/controlled-language-screen.test.mjs
  - node scripts/check-controlled-language.mjs docs/analysis/controlled-language
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0144-implementation-contract-prompt.md
  - node scripts/check-sensor-parity.mjs
---

# SPEC-0144: Implementation contracts preserve REASONS obligations and exact scope in implementation prompts

> **V2.8.0 first slice (#39).** Groomed 2026-12-16 under active horizon
> `V2.8.0`. Markdown/REASONS remains authoritative; helper is pure/read-only or
> prints a stamped prompt; no review/pdlc schema change, frozen-harness edit or
> paid draw.

## Purpose

`write-implementation-prompt` already asks for `spec_sha`, REASONS sections and
test-first Operations, and `SPEC-0139` now projects stable `AC-n`/`OB-n`
obligations with modality/readiness. There is still no deterministic way to
verify that a prompt preserves every mandatory obligation/prohibition, separates
Required from Suggested with origin, binds the projected contract, declares
exact read/write scope and rejects stale/weakened/promoted/out-of-scope prompts.
This slice adds that contract while keeping the prompt human-readable and the
review/pdlc boundary unchanged.

## Scope

- **F0 — pure implementation contract/validator.** Add
  `scripts/lib/implementation-contract.mjs` (stdlib-only ESM, no fs/network/
  clock/model) exporting schema/producer constants, `projectImplementationContract`
  / `validateImplementationPrompt`, `stampContractSha`, and deterministic
  renderer helpers:
  - consume existing spec Markdown and prompt Markdown (reusing `spec-contract`
    projection and `speccheck` frontmatter/section parsing) plus caller-supplied
    snapshot `{files: [...]}` and authorized exceptions; do not mutate inputs;
  - bind raw spec digest, normalized `spec_sha` (64-hex or `sha256:` accepted),
    prompt body digest and canonical `contract_sha` computed from the contract
    excluding `contract_sha`; `stampContractSha` returns prompt text with
    frontmatter `contract_sha` inserted/replaced without changing the contract
    digest;
  - preserve REASONS sections (`Requirements`, `Entities`, `Approach`,
    `Structure`, `Operations`, `Norms`, `Safeguards`, `Verification`) and parse
    explicit bullet conventions documented in the reference: `[required]` or
    `[suggested]` classification, `(source: ...)` origin, `[OB-n]`/`[AC-n]`
    references, `[write] \`path\`` and `[read] \`path\`` exact path declarations.
    Every non-write/read bullet must be classified; every constraint needs an
    origin or a spec obligation/criterion reference;
  - validation findings (stable codes): missing REASONS section/structure,
    missing origin/classification, stale/mismatched `spec`/`spec_sha`,
    missing/mismatched `contract_sha`, missing obligation (`missing-obligation`,
    including dropped `MUST_NOT`), modality changed/weakened/strengthened
    (`modality-changed`/`weakened-obligation`/`strengthened-obligation`),
    preference promoted to required (`promoted-suggestion`), required
    weakend (`weakened-obligation`), unknown obligation/criterion, directory/glob
    or escaping write target (`directory-or-glob-scope`/`path-escape`),
    out-of-scope write (`out-of-scope-write`), missing read dependency
    (`missing-read-dependency`), missing AC verification
    (`missing-ac-verification`), invalid/unauthorized exception (human authority
    + approver + reason required; allowed kinds `documentation_only`, `spike`,
    `legacy_characterization`, `behavioral_refactor`). Authorized `documentation_only`
    or `spike` may waive missing tests for otherwise-verifiable ACs with disclosure;
  - valid paraphrase passes when IDs/modality/classification/origin are preserved;
    an authorized alternative approach expressed as `[suggested]` passes; the
    report always records `semantic_equivalence: "unknown"` (no semantic claim
    beyond structural conservation) so ambiguity is explicitly abstained rather
    than guessed;
  - return versioned `{ok, findings, contract}` with contract fields: schema/
    producer, spec id/digest, prompt path/body digest, `contract_sha`, REASONS
    presence, items (`classification`, text, modality, obligation/criterion refs,
    origin, section/line), obligations mapped from spec, criteria, read
    dependencies, write targets, exceptions, `semantic_equivalence: "unknown"`.
- **F1 — read-only helper CLI.** Add `scripts/implementation-contract.mjs`
  (`--spec <path> --prompt <path> [--root <dir>] [--json] [--stamp] [--help]`):
  reads files only; builds file snapshot under `--root`/cwd read-only; validates
  and prints findings/JSON; `--stamp` prints prompt text with generated
  `contract_sha` to stdout (never writes); exit 0 valid, 1 findings, 2 usage/read
  errors. No model/network/shell writes.
- **F2 — skill, controlled language, staged case and evidence.** Update
  `skills/write-implementation-prompt/SKILL.md` + add progressive
  `references/implementation-contract.md`:
  - keep `status: ready` gate/blocking questions return to groom;
  - keep REASONS, Required vs Suggested with origin, stable IDs/modality, exact
    read/write scope/exception conventions, spec_sha + generated contract_sha,
    human-readable prompt first-class, optional helper read-only/advisory when
    absent, test-first wording and existing spec-hash/AC/review boundary;
  - refresh controlled-language arms 08–09 (source hash/obligations/B/C/D text
    with new section/obligations/literals/spans), update corpus `treeHash` in
    `docs/evals/controlled-language.md` and hash assertion in
    `controlled-language-screen.test.mjs`; historical paid screen hash/result
    untouched;
  - append staged eval case 7/fixture 7 for prompt contract and update coverage;
  - add `docs/evals/implementation-contracts.md` with pinned files, commands/
    results, positive/negative fixture table (stale spec, missing read dep, lost
    MUST_NOT, weakened MUST, promoted suggestion, out-of-scope write, missing AC
    test, unauthorized exception, valid paraphrase/alternative), semantic unknown
    disclosure and limitations (no paid/model run).

## Non-Goals

- Changing `spec-contract.mjs`, review-packet/gate/review-code, pdlc, frozen
  single-prompt eval runner/harness or legacy script flags.
- Mandatory sidecar JSON/DSL; prompt remains the human-readable source and
  helper projection is optional.
- Claiming semantic equivalence or implementing code/review verdicts; no paid
  draws/multi-turn evaluation; no persistent frontier or domain projection.
- Changing `implement-from-prompt` or receipt/closeout (next slice).

## Acceptance Criteria

1. `projectImplementationContract`/`validateImplementationPrompt` deterministically
   bind spec/prompt/contract digests and REASONS items with Required/Suggested
   origin, stable AC/OB IDs/modality, exact read/write scope and authorized
   exceptions; missing/stale/weak/promoted/out-of-scope/missing-AC cases return
   stable findings; valid paraphrase and authorized suggestion alternative pass
   with `semantic_equivalence: "unknown"`; inputs are not mutated.
2. `stampContractSha` and the read-only CLI produce a valid contract_sha without
   writing files; CLI `--json`, `--stamp`, exit 0/1/2 and read-only behavior are
   tested.
3. `write-implementation-prompt` skill/reference document the contract,
   Required/Suggested origin and read/write/exception conventions while
   preserving ready/blocking rules, REASONS, spec hash/AC/review boundary and
   optional advisory fallback; controlled-language arms 08–09/corpus hash/test
   and documentation refresh pass (CLI 12 cases/0 findings; historical screen
   untouched).
4. Staged case 7/fixture/coverage + evidence record exact commands/results,
   fixture outcomes, semantic unknown and limitations; all listed gates pass
   and only declared files change; no paid draws or review/pdlc/harness edit.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** keep Markdown/REASONS authoritative and prompts
  human-readable; helper **MUST** be pure/read-only and report semantic
  equivalence unknown. **MUST** reject stale/weakened/promoted/out-of-scope/
  missing-AC prompts and **MUST NOT** change review/pdlc or auto-write prompts.
- Entities: ImplementationContract, prompt item, Required/Suggested, origin,
  Obligation, AcceptanceCriterion, read dependency, write target, exception,
  contract_sha, semantic equivalence unknown.
- Approach: implement pure contract module/CLI/fixtures first, update skill and
  controlled-language arms, add staged case/evidence, run gates.
- Structure: `scripts/lib/implementation-contract.mjs` + tests/fixtures, CLI,
  skill/reference, controlled-language arms 08–09 + corpus docs/test, staged
  eval case/fixture, evidence + this spec.
- Operations: test contract red first; implement; stamp/CLI; update arms/skill;
  add case/coverage/evidence; run gates/Results.
- Norms: stdlib ESM, deterministic JSON, stable finding codes, no dependency,
  Conventional Commits.
- Safeguards: **MUST NOT** edit review/pdlc/frozen runner/historical screen;
  **MUST NOT** invent semantic equivalence, copy/change historical results or
  write through helper; no paid draw.
- Tests: positive/negative fixtures, stamp/CLI read-only, controlled-language
  tests/CLI, validate/eval check/spec-check/sensor parity.

## Results

Implemented 2026-12-16 with no paid draw, model call, dependency or
review/pdlc/frozen-harness change. Added pure `scripts/lib/implementation-contract.mjs`
(contract schema `1.0.0`, producer `implementation-contract`) reusing
`spec-contract.mjs` and `speccheck.mjs`: binds spec digest, normalized prompt
body digest and `contract_sha` (excluding `contract_sha` and line spans),
preserves REASONS items with `[required]`/`[suggested]`, `(source: ...)`/OB/AC
origins, modalities, exact `[write]`/`[read]` paths and authorized exceptions;
rejects stale/missing digests, lost/weakened/strengthened/missing obligations
(including lost `MUST NOT` and MUST NOT→SHOULD NOT / SHOULD→MUST changes), promoted suggestions, unknown references,
directory/glob/escaping paths, out-of-scope writes, missing read dependencies,
missing AC verification and unauthorized exceptions; valid paraphrase and
authorized alternative pass with `semantic_equivalence: "unknown"`. Added
read-only `scripts/implementation-contract.mjs` (`--json`, `--stamp`, exits
0/1/2, stdout-only stamp; no writes/network/model). Added 17 frozen fixture
cases and 7 tests (fixtures, digests/mutation, paraphrase/unknown, exception
authority, idempotent stamping, renderer, CLI readonly/exit/source scan). Added
`skills/write-implementation-prompt/references/implementation-contract.md` and
updated `SKILL.md` with contract conventions while keeping the `ready` gate,
REASONS, test-first guidance and optional advisory helper fallback. Refreshed
controlled-language arms #08/#09 (source hash `8bfa2342…`, each arm's frozen
obligation subset preserved with OB-13–OB-26 appended, earlier spans relocated,
literals preserved), updated the corpus hash note/test
(`451451ab…`; historical `b7344826…` screen untouched), added staged eval case 7
with fixture 7 and coverage counts (131 cases/129 runnable/2 manual/129
fixtures), and added evidence `docs/evals/implementation-contracts.md`. Gates in
the worktree: 7 contract tests, 284 lib, 575 eval-lib, 46 controlled-language
tests; controlled-language CLI 12 cases/0 findings; validate-skills clear; eval
check 131/129/2/129 no findings; sensor parity 2/2; spec-check ok. No receipt,
frontier/domain, review/pdlc schema or legacy gate change.
