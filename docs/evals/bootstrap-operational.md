# Operational foundations — runner signals, knowledge triggers and explicit rules (SPEC-0136 / #51)

Model-free B6 evidence for the `V2.4.0` horizon. No paid draws, no model/network
calls, no installs, no automatic skill invocation, no policy engine and no
eval-harness changes. The operational helpers are pure; the test file spawns
only the repository's current Node runtime in isolated temporary fixtures to
validate real `node:test` signals.

## Pinned inputs

| Field | Value |
| --- | --- |
| Module | `skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs` (schema `1.0.0`, producer `bootstrap-operational` 1.0.0) |
| Frozen fixture | `skills/bootstrap-project-harness/scripts/fixtures/operational-baseline.json` (schema `1.0.0`, 13 test-run records plus signals, fitness rule, invariant and advisory example) |
| Reference guide | `skills/bootstrap-project-harness/references/operational-foundations.md` (94 lines) |
| Updated surface | `skills/bootstrap-project-harness/SKILL.md` (583 lines; new Operational foundations section, 8 obligations) |
| Controlled-language arm #10 | source `7f148feeb4cdc307fe042f86b5001d32ee3e44d0d3be03253ce8d1a89e15f8a5`; 37 source obligations (17 prior + 12 B3 + 8 B6) |
| Corpus `treeHash` | `ddbcceaac3b9e5a8ad86b70930fa4b6a5d7412f3d60f5fc07dbfb3587d2b86d5` (15 files); 2026-11-28 frozen screen hash untouched |
| Node | `v24.22.3` |
| Python | `3.15.2` — `pytest` binary not installed on this host; no live pytest run claimed |

## Commands and results

```sh
node --test skills/bootstrap-project-harness/scripts/*.test.mjs
# 85 tests, 85 pass, 0 fail (78 prior + 7 operational tests)

node --test scripts/lib/controlled-language.test.mjs scripts/lib/controlled-language-screen.test.mjs
# 46 tests, 46 pass, 0 fail (17 controlled-language + 29 screen)

node scripts/check-controlled-language.mjs docs/analysis/controlled-language
# exit 0; 12 cases, 0 findings (0 errors, 0 warnings)

node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

node scripts/eval.mjs check --root skills
# Parsed 126 case(s): 124 runnable, 2 manual; 124 fixture(s) staged. No findings.

node scripts/check-sensor-parity.mjs
# 2/2 fixtures in parity

node scripts/check-evidence.mjs
# 6 documents, 0 errors, 0 warnings

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0136-bootstrap-operational-foundations.md
# ok — contract holds
```

## Test runner signal outcomes

`evaluateTestRun({provider, command, exitCode, stdout, stderr, timeout})`
returns a versioned observation with `outcome`, `passed` (`outcome === "passed"`
only), counts, `detail`, `behavioral_completeness: "unknown"` and
`tdd_signature: "not_evaluated"`. An exit code or green runner is never proof of
TDD chronology, behavioral completeness or quality.

| Frozen record | Provider | Exit / flag | Outcome | Counts highlighted |
| --- | --- | --- | --- | --- |
| `node-pass` | `node:test` | exit 0 | `passed` | tests 1, pass 1, fail 0 |
| `node-fail` | `node:test` | exit 1 | `failed` | tests 1, pass 0, fail 1 |
| `node-no-tests` | `node:test` | exit 0 | `no_tests` | tests 0 (never passes) |
| `node-import-error` | `node:test` | exit 1 + `ERR_MODULE_NOT_FOUND` | `collection_error` | tests 1, fail 1 (never passes) |
| `node-skipped-only` | `node:test` | exit 0 | `no_tests` | tests 1, pass 0, skipped 1 |
| `node-timeout` | `node:test` | timeout true | `timeout` | none (never passes) |
| `node-unknown` | `node:test` | exit 0, no summary | `unknown` | none (never passes) |
| `pytest-pass` | `pytest` | exit 0 | `passed` | collected 2, passed 2, failed 0 |
| `pytest-fail` | `pytest` | exit 1 | `failed` | collected 2, passed 1, failed 1 |
| `pytest-no-tests` | `pytest` | exit 5 | `no_tests` | collected 0 (never passes) |
| `pytest-collection-error` | `pytest` | exit 2 | `collection_error` | ImportError/ERROR collecting |
| `pytest-invalid` | `pytest` | exit 4 | `invalid` | usage error |
| `pytest-unknown` | `pytest` | exit 0, no summary | `unknown` | none (never passes) |

The test also actually spawns `node --test` in four isolated temporary
directories (passing test, failing assertion, no test files, missing import
module) using the current Node runtime and asserts `passed`, `failed`,
`no_tests` and `collection_error` respectively. Invalid provider/argument
shapes throw closed. Pytest behavior is validated from frozen recorded output
shapes only because `pytest` is unavailable on this host; no install or network
was attempted. The test runner's own recursion guard (`NODE_TEST_CONTEXT`) is
cleared for the isolated child runs.

## Knowledge triggers

`evaluateKnowledgeSignals` consumes closed signal kinds and returns optional
triggers, all with `mandatory: false` and `suggested_skills` as labels only
(nothing invokes a skill):

| Signal | Trigger emitted | Owner hint | Suggested optional skills |
| --- | --- | --- | --- |
| `term-renamed`, `term-multiple-spellings` | `TRIGGER-DOMAIN-LANGUAGE` | existing glossary/language owner | `groom-backlog`, `record-decision` |
| `invariant-crosses-states`, `invariant-violation` | `TRIGGER-ACCEPTED-INVARIANT` | existing domain/architecture owner and test | `review-code`, `record-decision` |
| `consequential-decision` | `TRIGGER-CONSEQUENTIAL-ADR` | existing ADR convention | `record-decision`, `groom-backlog` |
| `explicit-dependency-rule` | `TRIGGER-ARCHITECTURE-FITNESS` | accepted constraint with source | `audit-code-quality`, `audit-docs`, `record-decision` |
| `one-off-identifier` | none | — | — |

The frozen six-signal fixture returns four ordered deduplicated triggers;
empty input and a one-off identifier return `triggers: []`; duplicates collapse
to one; unknown kinds throw. No invented product language, mandatory workflow or
automatic policy change is produced.

## Explicit fitness rule, invariant and advisory example

- `checkArchitectureFitness` on the frozen explicit accepted rule
  `domain-no-ui` from `docs/architecture.md#accepted-constraints`:
  allowed edges `src/domain/order.js -> src/domain/money.js` and
  `src/ui/page.js -> src/domain/order.js` produce 0 violations, `satisfied:
  true`, `blocking: false`; adding `src/domain/order.js -> src/ui/page.js`
  produces one violation with rule id/reason/source, `satisfied: false`,
  `blocking: true`. Invalid source/edges/paths throw.
- `checkInvariant` with explicit predicate amount >= 0 over three records finds
  `violated_indices: [1]`, `satisfied: false`, `blocking: true`; valid records
  pass; a nonboolean predicate result (`"truthy"`, `undefined`) fails closed as
  a violation; invalid arguments throw. Finite records never claim universal
  proof.
- `evaluateAdvisoryMetrics` for a cohesive healthy module of 240 lines over a
  200-line advisory limit returns `status: "advisory"`, `blocking: false`,
  reason advisory-only/never architectural failure; 120 lines returns `status:
  "ok"`, `blocking: false`; missing/nonpositive limits and invalid counts throw.

`SKILL.md` adds the compact Operational foundations section pointing to the
reference guide and obligations: record confirmed domain terms in the existing
owner; never create a new glossary owner or invent terms from a template; treat
known invariant violations as failing checks; record consequential decisions in
the existing ADR convention; base fitness rules on explicit accepted
constraints; never promote advisory size metrics without evidence; treat runner
exit as signal only; never claim TDD chronology/behavioral completeness/quality
from a green run alone. Controlled-language arm #10 was refreshed to source
`7f148fee…` with 8 appended obligations (37 total) and matching B/C/D arms; the
historical 2026-11-28 paid-screen hash/result remain untouched.

## Limitations and unknowns

- Live `pytest` execution was not run (`pytest` binary absent); Python semantics
  use frozen output shapes and exit-code conventions only. No provider install
  or network call is performed.
- A test runner exit, parser pass or finite fixture never proves TDD chronology,
  behavioral completeness, code quality or universal invariants. Reuse
  `scripts/lib/tdd-signature.mjs` for recorded transcript chronology claims;
  this slice does not call it or add harness assertions.
- Knowledge triggers are advisory lookup tables; they cannot know product
  semantics and do not replace human confirmation or existing skills. No
  trigger is mandatory or automatically invoked.
- Fitness and invariant helpers are explicit small predicates over supplied
  edges/records, not language parsers or generic policy DSLs; wiring them into
  enforced CI/policy is a separate authorized decision.
- Deterministic fixture/actual-live-Node evidence only; no paid draws, no
  behavioral-rate, latency, quality or first-task claims.
