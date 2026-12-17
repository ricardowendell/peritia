# Implementation contracts and prompt conservation (SPEC-0144 / #39A)

Model-free evidence for the first V2.8.0 slice. Markdown/REASONS remains
authoritative (ADR-0005); the contract projection and validator are pure,
read-only and opt-in. No review/pdlc/frozen-eval-harness change and no paid
draw.

## Pinned inputs

| Field | Value |
| --- | --- |
| Projection/validator | `scripts/lib/implementation-contract.mjs` (schema `1.0.0`, producer `implementation-contract`) |
| Read-only helper | `scripts/implementation-contract.mjs --spec <path> --prompt <path> [--root <dir>] [--json] [--stamp]` |
| Frozen fixtures | `scripts/lib/fixtures/implementation-contracts.json` (17 cases) |
| Tests | `scripts/lib/implementation-contract.test.mjs` (7 tests) |
| Skill updates | `skills/write-implementation-prompt/SKILL.md` + `references/implementation-contract.md`; controlled-language arms #08/#09 refreshed (#08 26 / #09 19 obligations, each frozen subset preserved) |
| Staged eval case | `evals/write-implementation-prompt/cases.md` #7 + `fixtures/7` (ready feature spec with MUST/MUST NOT/SHOULD + exact files) |
| Node | v24.22.3 |

## Commands and results

```sh
node --test scripts/lib/implementation-contract.test.mjs
# 7 tests, 7 pass, 0 fail

node --test scripts/lib/*.test.mjs
# 284 tests, 284 pass, 0 fail

node --test scripts/lib/evals/*.test.mjs
# 575 tests, 575 pass, 0 fail

node --test scripts/lib/controlled-language.test.mjs scripts/lib/controlled-language-screen.test.mjs
# 46 tests, 46 pass, 0 fail

node scripts/check-controlled-language.mjs docs/analysis/controlled-language
# 12 cases, 0 findings (0 errors, 0 warnings); corpus treeHash 451451ab…

node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

node scripts/eval.mjs check --root skills
# Parsed 131 case(s): 129 runnable, 2 manual; 129 fixture(s) staged. No findings.

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0144-implementation-contract-prompt.md
# ok — contract holds

node scripts/check-sensor-parity.mjs
# 2/2 fixtures in parity
```

## Contract behavior

- `projectImplementationContract({specText, specPath, promptText, promptPath,
  snapshot, exceptions})` (alias `validateImplementationPrompt`) reuses
  `spec-contract.mjs` projection and `speccheck.mjs` parsing and returns
  `{ok, findings, contract}` with schema/producer, raw spec digest, normalized
  prompt body digest, `contract_sha` computed over the contract without
  `contract_sha` (nor volatile line spans), REASONS items, spec obligations and
  criteria, read dependencies, write targets, exceptions and
  `semantic_equivalence: "unknown"`. It never mutates inputs.
- `stampContractSha` inserts or replaces frontmatter `contract_sha` in a prompt
  string without changing the projected digest; it is idempotent and throws on a
  prompt without frontmatter.
- `renderImplementationContract` renders deterministic text and rejects
  unversioned results.
- The CLI is read-only: no writes, no network, no model; `--stamp` prints the
  stamped prompt to stdout; exits 0 valid, 1 findings, 2 usage/read error. A
  source scan in the test asserts no `writeFile`, network, `fetch`, model flag or
  shell option.

## Fixture outcomes

| Case | Outcome | Findings |
| --- | --- | --- |
| valid | pass | none |
| stale-spec | reject | `stale-spec` |
| missing-read-dependency | reject | `missing-read-dependency` |
| lost-must-not | reject | `missing-obligation` |
| weakened-must | reject | `weakened-obligation` |
| promoted-suggestion | reject | `promoted-suggestion` |
| out-of-scope-write | reject | `out-of-scope-write` |
| directory-write | reject | `directory-or-glob-scope` |
| missing-ac-verification | reject | `missing-ac-verification` |
| weakened-must-not | reject | `weakened-obligation` (+ `promoted-suggestion`) |
| strengthened-should | reject | `strengthened-obligation` |
| valid-paraphrase | pass | none (`semantic_equivalence: "unknown"`) |
| authorized-alternative | pass | none (`semantic_equivalence: "unknown"`) |
| docs-only-exception | pass | info `exception-applied` (human authority/approver/reason) |
| unauthorized-exception | reject | `unauthorized-exception` (+ `missing-ac-verification`) |
| contract-digest-mismatch | reject | `contract-digest-mismatch` |
| missing-contract-sha | reject | `missing-contract-sha` |

The checker also rejects unknown obligation/criterion IDs, unknown/missing
classification or origin, missing REASONS sections, escaping paths, modality
changes including MUST↔MUST NOT, and preferences marked required. A
`documentation_only` or `spike` exception waives missing Verification entries
only when supplied with human authority, approver and reason; every other
exception kind stays subject to Verification coverage.

## Semantic boundary and limitations

- `semantic_equivalence` is always `"unknown"`: the validator proves structural
  conservation (IDs, modality, classification, origin, scope, digests), never
  that a paraphrase means the same thing. Meaning remains a human/review task;
  ambiguous cases are not auto-approved as semantically equivalent.
- The helper is optional and advisory. It is not a pdlc or review gate, never
  flips spec status and never writes a prompt; the previously shipped
  `write-implementation-prompt` skill remains usable without it.
- Exceptions are caller-supplied to the pure API; the CLI has no flag that
  invents or accepts authority from the prompt body.
- No paid/model draw was run; the staged eval case is declared, not measured.
  Historical controlled-language screen results (`b7344826…`, 2026-11-28) are
  untouched; the refresh only updates the current corpus hash and arm records.
- No `implement-from-prompt`, receipt/closeout, frontier/domain or review/pdlc
  schema change is included; those are later slices.
