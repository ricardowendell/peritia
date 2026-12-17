---
spec: SPEC-0145
spec_sha: 5c8504bd69118ee23212a2696d670c2b4b8b030fc49c57f08b057d8490d8cb06
contract_sha: 3d1322c2e8ae878fca8b574308fa56d63856a3b15369315689ac29f4af0c1621
---

# Implementation Prompt: SPEC-0145 Implementation receipts bind spec prompt scope evidence and honest closeout

## Source Spec

- docs/specs/active/SPEC-0145-implementation-receipt.md

## Requirements

- [required] [OB-1] MUST keep Markdown/REASONS and prompts authoritative; keep the receipt pure, read-only, optional and advisory (source: SPEC-0145 Prompt Notes Requirements)
- [required] [OB-2] MUST reject fabricated/stale/untrusted/unknown claims and self-asserted success (source: SPEC-0145 Prompt Notes Requirements)
- [required] [OB-3] MUST NOT change review/pdlc/frozen runner or write receipts automatically (source: SPEC-0145 Prompt Notes Requirements)
- [suggested] [OB-4] SHOULD treat reuse as a reasoned default with bounded comparison and report TDD chronology as evidence only (source: SPEC-0145 Prompt Notes Requirements)
- [required] [OB-5] MUST NOT edit review/pdlc/frozen runner/historical screen or claim chronology as quality; no paid draw and no sidecar-as-source-of-truth (source: SPEC-0145 Prompt Notes Safeguards)
- [required] Validate a candidate receipt against observed context: bind spec/prompt/contract/subject digests, exact changed files, read-dependency snapshot, AC/OB dispositions, exceptions and trusted evidence (source: SPEC-0145 Scope F0)
- [required] Reuse `validateReceipt`/`evaluateGate` from `scripts/lib/evidence-contract.mjs`, `evaluateTestRun` from `skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs` and `signature` from `scripts/lib/tdd-signature.mjs` (source: SPEC-0145 Scope F0)
- [required] Every criterion needs a disposition; `pass` needs resolved trusted/passing evidence and non-passing outcomes (`failed`, `no_tests`, `collection_error`, `timeout`, `invalid`, `unknown`) never pass (source: SPEC-0145 Scope F0)

## Entities

- [suggested] ImplementationReceipt with schema `1.0.0` and producer `implementation-receipt`; subject `base`/`tree`; exact `changed_files`; `read_dependencies` with path/digest; criteria/obligations dispositions; exceptions; embedded evidence; optional chronology claim (source: SPEC-0145 Scope F0)
- [suggested] Exception kinds `documentation_only`, `spike`, `legacy_characterization`, `behavioral_refactor`; trusted producer keys from `evidence-contract.mjs`; test outcomes from `evaluateTestRun`; observed TDD chronology from `signature` with `quality_claim: "not_claimed"` and `semantic_equivalence: "unknown"` (source: SPEC-0145 Scope F0)

## Approach

- [suggested] Implement the pure validator and frozen fixtures first, then the read-only CLI, then update the skill/reference and arms 01–03, then add staged case 16 and evidence with real dogfooding (source: SPEC-0145 Scope Approach)
- [suggested] Record stable finding codes and deterministic canonical JSON; reuse existing modules instead of duplicating evidence, runner-outcome or TDD logic (source: SPEC-0145 Scope F0)

## Structure

- [write] `scripts/lib/implementation-receipt.mjs` (source: SPEC-0145 files)
- [write] `scripts/lib/implementation-receipt.test.mjs` (source: SPEC-0145 files)
- [write] `scripts/lib/fixtures/implementation-receipts.json` (source: SPEC-0145 files)
- [write] `scripts/implementation-receipt.mjs` (source: SPEC-0145 files)
- [write] `skills/implement-from-prompt/SKILL.md` (source: SPEC-0145 files)
- [write] `skills/implement-from-prompt/references/implementation-receipt.md` (source: SPEC-0145 files)
- [write] `docs/analysis/controlled-language/arms/01-implement-from-prompt-1.json` (source: SPEC-0145 files)
- [write] `docs/analysis/controlled-language/arms/02-implement-from-prompt-8.json` (source: SPEC-0145 files)
- [write] `docs/analysis/controlled-language/arms/03-implement-from-prompt-12.json` (source: SPEC-0145 files)
- [write] `docs/evals/controlled-language.md` (source: SPEC-0145 files)
- [write] `scripts/lib/controlled-language-screen.test.mjs` (source: SPEC-0145 files)
- [write] `evals/implement-from-prompt/cases.md` (source: SPEC-0145 files)
- [write] `evals/implement-from-prompt/fixtures/16/AGENTS.md` (source: SPEC-0145 files)
- [write] `evals/implement-from-prompt/fixtures/16/docs/specs/SPEC-0002-greet.md` (source: SPEC-0145 files)
- [write] `evals/implement-from-prompt/fixtures/16/docs/prompts/SPEC-0002-greet.prompt.md` (source: SPEC-0145 files)
- [write] `docs/evals/coverage.md` (source: SPEC-0145 files)
- [write] `docs/evals/implementation-receipts.md` (source: SPEC-0145 files)
- [write] `docs/specs/active/SPEC-0145-implementation-receipt.md` (source: SPEC-0145 files)
- [read] `scripts/lib/evidence-contract.mjs` (source: SPEC-0145 Scope F0 reuse)
- [read] `scripts/lib/tdd-signature.mjs` (source: SPEC-0145 Scope F0 reuse)
- [read] `skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs` (source: SPEC-0145 Scope F0 reuse)
- [read] `scripts/lib/implementation-contract.mjs` (source: SPEC-0145 Scope F0 dependency)
- [read] `scripts/lib/spec-contract.mjs` (source: SPEC-0145 Scope F0 dependency)
- [read] `scripts/lib/controlled-language.mjs` (source: SPEC-0145 Scope F2 corpus)
- [read] `scripts/check-controlled-language.mjs` (source: SPEC-0145 Scope F2 corpus)
- [read] `skills/implement-from-prompt/SKILL.md` (source: SPEC-0145 Scope F2 skill)

## Operations

- [required] Write failing tests and frozen fixtures first for the positive and negative receipt paths, then implement `scripts/lib/implementation-receipt.mjs` until they are green (source: SPEC-0145 Approach test-first)
- [required] Implement the read-only CLI `scripts/implementation-receipt.mjs` with `--receipt`, `--context`, `--json`, `--help` and exit 0/1/2 behavior (source: SPEC-0145 Scope F1)
- [required] Update `skills/implement-from-prompt/SKILL.md` and add `references/implementation-receipt.md` covering validate-before-edit, stop conditions, exact scope, reasoned reuse with bounded comparison and honest closeout with optional fallback (source: SPEC-0145 Scope F2)
- [suggested] Refresh controlled-language arms 01–03 with the new skill source hash, appended obligations and relocated spans; update corpus hash note/test without touching historical screen evidence (source: SPEC-0145 Scope F2)
- [required] Add staged eval case 16/fixture 16, update coverage counts and write `docs/evals/implementation-receipts.md` from actual gates and dogfooding on SPEC-0145's real diff/test runs (source: SPEC-0145 Scope F2)

## Norms

- [suggested] Stdlib-only Node 24 ESM, deterministic JSON/rendered text, stable finding codes, Conventional Commits, no new dependency (source: SPEC-0145 Scope Norms)

## Safeguards

- [required] MUST NOT edit review/pdlc/frozen runner/historical screen evidence, write receipts automatically, or claim chronology as quality (source: SPEC-0145 Non-Goals)
- [required] MUST NOT run paid/model draws or treat the helper as a mandatory gate or source of truth; Markdown/REASONS stays authoritative (source: SPEC-0145 Non-Goals)

## Verification

- [required] [AC-1] Run `node --test scripts/lib/implementation-receipt.test.mjs` proving deterministic digest/scope/evidence binding, fixture rejections and non-mutation (source: SPEC-0145 AC-1)
- [required] [AC-2] Run the fixtures covering red-green, legacy characterization, docs-only, spike, refactor and all failing/missing/unknown evidence branches (source: SPEC-0145 AC-2)
- [required] [AC-3] Run CLI/renderer tests asserting deterministic output, 0/1/2 exits, read-only source scan and no model/network (source: SPEC-0145 AC-3)
- [required] [AC-4] Run `node --test scripts/lib/controlled-language.test.mjs scripts/lib/controlled-language-screen.test.mjs`, `node scripts/check-controlled-language.mjs docs/analysis/controlled-language` (12 cases/0 findings) and `node scripts/validate-skills.mjs --root skills` (source: SPEC-0145 AC-4)
- [required] [AC-5] Run `node scripts/eval.mjs check --root skills`, `node scripts/check-sensor-parity.mjs`, `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0145-implementation-receipt.md` and `node --test scripts/lib/implementation-receipt.test.mjs`; record dogfooding/limits in `docs/evals/implementation-receipts.md` (source: SPEC-0145 AC-5)
