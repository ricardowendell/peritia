# Implementation receipts and honest closeout (SPEC-0145 / #39B)

Model-free evidence for the second V2.8.0 slice. The receipt validator reuses
the existing evidence contract, runner outcome evaluator and TDD signature
reader; it is pure, read-only and optional/advisory. Markdown/REASONS and
prompts remain authoritative; no review/pdlc/frozen-eval-harness change and no
paid draw.

## Pinned inputs

| Field | Value |
| --- | --- |
| Validator | `scripts/lib/implementation-receipt.mjs` (schema `1.0.0`, producer `implementation-receipt`) |
| Read-only helper | `scripts/implementation-receipt.mjs --receipt <path> --context <path> [--json]` |
| Reused modules | `scripts/lib/evidence-contract.mjs` (`validateReceipt`, `evaluateGate`), `skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs` (`evaluateTestRun`), `scripts/lib/tdd-signature.mjs` (`signature`), `scripts/lib/evals/speccheck.mjs` (`parseFrontmatter`) |
| Frozen fixtures | `scripts/lib/fixtures/implementation-receipts.json` (47 cases) |
| Tests | `scripts/lib/implementation-receipt.test.mjs` (7 tests) |
| Skill updates | `skills/implement-from-prompt/SKILL.md` + `references/implementation-receipt.md`; controlled-language arms #01–#03 refreshed (source hash `aafdf955…`; obligations #01 20 / #02 12 / #03 13, frozen subsets preserved); fixture-surface arms #04–#05 unchanged |
| Staged eval case | `evals/implement-from-prompt/cases.md` #16 + `fixtures/16` (ready spec + prompt with `spec_sha`/`contract_sha`, exact scope and `AGENTS.md` read dependency) |
| Dogfooding prompt | `docs/prompts/SPEC-0145-implementation-receipt.prompt.md` authored with `write-implementation-prompt` and validated by `implementation-contract.mjs` (`contract_sha 3d1322c2…`) |
| Node | v24.22.3 |

## Commands and results

```sh
node --test scripts/lib/implementation-receipt.test.mjs
# 7 tests, 7 pass, 0 fail

node --test scripts/lib/*.test.mjs
# 291 tests, 291 pass, 0 fail

node --test scripts/lib/evals/*.test.mjs
# 575 tests, 575 pass, 0 fail

node --test scripts/lib/controlled-language.test.mjs scripts/lib/controlled-language-screen.test.mjs
# 46 tests, 46 pass, 0 fail

node scripts/check-controlled-language.mjs docs/analysis/controlled-language
# 12 cases, 0 findings (0 errors, 0 warnings); corpus treeHash 84058851…

node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

node scripts/eval.mjs check --root skills
# Parsed 132 case(s): 130 runnable, 2 manual; 130 fixture(s) staged. No findings.

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0145-implementation-receipt.md
# ok — contract holds (depends_on asymmetry warning only)

node scripts/check-sensor-parity.mjs
# 2/2 fixtures in parity
```

## Receipt behavior

- `projectImplementationReceipt({receipt, context})` (alias
  `validateImplementationReceipt`) re-derives and compares spec/prompt/contract/
  subject digests, validates exact changed files against contract write targets
  and the observed diff, checks read-dependency snapshot digests, resolves each
  AC/OB disposition to observed runs (`run:<id>`) or trusted evidence predicates
  (`evidence:<predicate>`) and records observed chronology without treating it
  as a pass condition or quality claim. It never mutates inputs and returns
  `{ok, findings, receipt}` with `quality_claim: "not_claimed"` and
  `semantic_equivalence: "unknown"`.
- Every observed run is classified by `evaluateTestRun`; `failed`, `no_tests`,
  `collection_error`, `timeout`, `invalid` and `unknown` map to stable errors
  (`failing-test`, `no-tests`, `collection-error`, `test-timeout`,
  `invalid-evidence`, `unknown-test-outcome`). Embedded evidence receipts go
  through `validateReceipt` and optional required predicates through
  `evaluateGate` (`untrusted-evidence`, `invalid-evidence`, `stale-evidence`,
  `gate-denied`, `gate-incomplete`, `requires-approval`).
- Exceptions require `kind` in `documentation_only`, `spike`,
  `legacy_characterization`, `behavioral_refactor`, authority `human`, an
  approver and a reason. Only `documentation_only`/`spike` may waive test
  evidence; `documentation_only` is limited to documentation paths and
  `legacy_characterization` needs a test path in the change.
- Chronology from a transcript is reported as evidence; a claim without a
  transcript is unverified and a claim contradicting the transcript is
  rejected, while the absence of a red-green transcript never fails an
  otherwise evidenced receipt.

## Fixture outcomes

| Group | Cases | Result |
| --- | --- | --- |
| Durable red-green | `valid-red-green` | pass (chronology observed `true/true`, evidence only) |
| Legacy characterization | `valid-legacy-characterization`, `characterization-test-missing` | pass with test path/passing run; reject without test path |
| Docs-only | `valid-docs-only`, `documentation-only-scope`, `documentation-only-config-extension`, `documentation-only-extensionless` | pass with human exception and waived AC/OB; reject code/config/extensionless changes under docs-only |
| Spike | `valid-spike` | pass with human exception and waived AC/OB |
| Behavior-preserving refactor | `valid-behavioral-refactor` | pass with pre-existing passing tests and no red-before demo; chronology reported false, not a failure |
| Trusted evidence gate | `valid-trusted-evidence`, `untrusted-evidence`, `invalid-evidence`, `stale-evidence`, `gate-denied`, `gate-incomplete`, `requires-approval` | pass only valid trusted predicate/gate; all others reject |
| Digest/scope binding | `stale-spec`, `stale-prompt`, `contract-mismatch`, `stale-subject`, `out-of-scope-change`, `mismatched-changes`, `directory-or-glob-scope`, `path-escape` | reject |
| Read dependencies | `missing-read-dependency`, `stale-read-dependency`, `unverified-read-dependency` | reject |
| Test evidence | `missing-test-evidence`, `no-tests`, `collection-error`, `test-timeout`, `invalid-run`, `unknown-test-outcome` | reject; none passes |
| Self-assertion/chronology | `self-asserted-success`, `unresolved-evidence`, `mismatched-chronology`, `unverified-chronology` | reject |
| Exceptions/dispositions | `unauthorized-exception`, `unauthorized-waiver`, `criterion-failed`, `obligation-violated`, `obligation-unknown`, `missing-obligation-disposition`, `unknown-obligation` | reject |
| Malformed receipts | `malformed-receipt-not-object`, `missing-contract`, `missing-subject` | reject with findings (no throw; CLI exit 1 in JSON and text modes) |

The CLI test also asserts deterministic read-only behavior, 0/1/2 exits and the
absence of writes, network, model or shell options in the source.

## Dogfooding

- `write-implementation-prompt` authored `docs/prompts/SPEC-0145-implementation-receipt.prompt.md`
  from `docs/specs/active/SPEC-0145-implementation-receipt.md`; the read-only
  contract helper reported `ImplementationContract SPEC-0145 — OK` with
  `contract_sha 3d1322c2e8ae878fca8b574308fa56d63856a3b15369315689ac29f4af0c1621`
  and `semantic_equivalence: unknown`.
- The receipt validator was exercised as a self-check on this slice's real
  working-tree diff (the 18 declared files), read-dependency snapshot and
  observed `node --test` outputs (`receipt-tests` and `lib-tests` both
  `passed`), with the ready spec/prompt text at the dispatch base. The CLI
  returned exit 0 with no findings for all 5 criteria and 5 obligations,
  chronology `unknown`/`unknown` and `quality_claim: "not_claimed"`. The
  self-check is a dogfooding demonstration only: it is not a replacement for
  tests, independent review or the pdlc gate, and this evidence file is not
  validated by itself.

## Disclosure and limitations

- `quality_claim: "not_claimed"` and `semantic_equivalence: "unknown"` are
  deliberate: the validator proves evidence binding and the listed structural
  checks, not universal quality, behavioral completeness or that semantic
  paraphrases mean the same thing. TDD chronology is evidence only.
- The helper is optional and advisory; it never writes receipts, changes spec
  status, replaces tests or acts as a pdlc/review gate.
- Staged eval case 16 is declared, not measured; no paid/model draw was run.
  Historical controlled-language screen evidence (`b7344826…`, 2026-11-28) is
  untouched; the refresh only updates the current corpus hash and arm records.
- No review/pdlc/frozen-runner/legacy-script change, no persistent frontier or
  CLI1 work, and no fixture-surface arm changes are included.
