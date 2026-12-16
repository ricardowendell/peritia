# Operational foundations

Progressive guide for the bootstrap skill's use of test-runner signals, domain
knowledge and explicit architecture rules. Nothing here is a mandatory call or
a new gate; existing skill owners (for example `groom-backlog`, `record-decision`,
`audit-docs`, `audit-code-quality`, `review-code`) stay optional links.

## Test runner signals

A runner exit is a signal, never proof of TDD chronology, behavioral
completeness or quality. `node:test` and `pytest` observation shapes map to the
same fail-closed outcomes in `scripts/bootstrap-operational.mjs`:

| Observation | `node:test` shape | `pytest` shape | Outcome |
| --- | --- | --- | --- |
| Passing tests | exit 0, summary `tests > 0`, `pass > 0`, `fail 0`, `cancelled 0` | exit 0, summary `N passed` with `N > 0` and no failure/error | `passed` (still not TDD/quality proof) |
| Failing tests | summary `fail > 0` or nonzero exit | exit 1 or summary `failed`/`errors` | `failed` |
| No tests | summary `tests 0` or zero passing (all skipped) | exit 5, `collected 0 items` or `no tests ran` | `no_tests` — never passes |
| Import / collection failure | `ERR_MODULE_NOT_FOUND`, `Cannot find module`, `SyntaxError`, unsupported import | exit 2 or `ERROR collecting` / `ImportError` / `ModuleNotFoundError` / `SyntaxError` | `collection_error` — never passes |
| Timeout | timeout flag before verdict | timeout flag before verdict | `timeout` — never passes |
| Invalid usage / internal error | malformed/missing summary | exit 3/4 or malformed summary | `invalid` or `unknown` — never passes |
| Unknown output | missing summary | missing summary | `unknown` — never passes |

`behavioral_completeness` and `tdd_signature` deliberately remain `unknown` and
`not_evaluated`. Reuse `scripts/lib/tdd-signature.mjs` for recorded transcript
chronology claims; a green runner alone is not such evidence.

## Knowledge triggers

Signals are optional prompts to consult an existing owner, not mandatory calls
and never a forced workflow:

| Trigger | When it fires | Existing owner | Suggested optional skills |
| --- | --- | --- | --- |
| `TRIGGER-DOMAIN-LANGUAGE` | operator-confirmed term, rename or multiple spellings | existing ubiquitous-language/glossary document | `groom-backlog`, `record-decision` |
| `TRIGGER-ACCEPTED-INVARIANT` | rule that must hold across valid states or a known violation | existing domain/architecture doc and its test | `review-code`, `record-decision` |
| `TRIGGER-CONSEQUENTIAL-ADR` | public-contract, boundary, dependency or reversibility decision with alternatives | existing ADR convention | `record-decision`, `groom-backlog` |
| `TRIGGER-ARCHITECTURE-FITNESS` | explicit accepted dependency/layering rule | accepted constraint with a named source | `audit-code-quality`, `audit-docs`, `record-decision` |

`evaluateKnowledgeSignals` returns `mandatory: false` for every trigger and
`triggers: []` for empty input or a one-off identifier. Record only confirmed
domain terms; do not invent product language or a new glossary owner from a
template. No trigger invokes a skill automatically.

## Architecture fitness rule example

A fitness rule comes from an explicit accepted constraint, not an assumed
architecture. Example from the frozen fixture:

```json
{
  "id": "domain-no-ui",
  "source": "docs/architecture.md#accepted-constraints",
  "from_prefix": "src/domain/",
  "forbidden_prefix": "src/ui/",
  "reason": "the domain layer must not depend on UI"
}
```

`checkArchitectureFitness({ rule, edges })` checks supplied import edges:
`src/domain/order.js -> src/ui/page.js` is a violation with the rule id/source;
allowed edges such as `src/ui/page.js -> src/domain/order.js` or
`src/domain/order.js -> src/domain/money.js` pass. This is a small explicit
prefix rule, not a glob parser or speculative policy engine. A later project
can wire the same check as a test or CI predicate only with its own
authorization.

## Domain invariant example

An explicit project invariant is a predicate over records, not an invented rule
from a template:

```js
const result = checkInvariant({
  id: "INV-NONNEGATIVE-AMOUNT",
  description: "transfer amounts are never negative",
  records: [{ amount: 10 }, { amount: -1 }, { amount: 0 }],
  holds: (record) => typeof record.amount === "number" && record.amount >= 0,
})
// violated_indices: [1]; satisfied: false; blocking: true
```

Only strict `true` passes; a false, undefined or nonboolean result fails closed.
Finite records never prove a universal invariant; they expose known violations
so the slice cannot claim success while one is present.

## Advisory size metrics

A cohesive healthy module can exceed an advisory line limit without becoming an
architectural failure. `evaluateAdvisoryMetrics` returns `status: "advisory"`
with `blocking: false` for 240 lines over a 200-line advisory limit on a
cohesive module; within the limit returns `status: "ok", blocking: false`.
Measured evidence must justify any future ratchet; no universal threshold or
automatic promotion is added here.
