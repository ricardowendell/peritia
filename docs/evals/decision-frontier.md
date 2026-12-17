# Narrow DecisionFrontier and readiness blockers (SPEC-0147 / #40 remaining)

Model-free evidence for the second V2.9.0 slice. Adds a pure narrow
DecisionFrontier validator/projection and a read-only readiness bridge, then
updates `groom-backlog`; Markdown specs remain authoritative and no paid draw,
mandatory per-conversation persistence, invented answer, review/PDLC change or
`spec-contract.mjs` edit is made.

## Pinned inputs

| Field | Value |
| --- | --- |
| Pure model/bridge | `scripts/lib/decision-frontier.mjs` (schema `1.0.0`, producer `decision-frontier`) |
| Read-only helper | `scripts/decision-frontier.mjs --frontier <path> [--spec <path>] [--spec-id <id>] [--json]` |
| Frozen fixtures | `scripts/lib/fixtures/decision-frontiers.json` (25 validation cases, 4 projection cases, 6 readiness cases) |
| Tests | `scripts/lib/decision-frontier.test.mjs` (5 tests) |
| Skill update | `skills/groom-backlog/SKILL.md` + `references/decision-frontier.md`; no controlled-language arm exists for groom-backlog so the frozen corpus is unchanged (`84058851…`) |
| Staged eval case | `evals/groom-backlog/cases.md` #9 + `fixtures/9` (backlog item + persisted frontier with open blocking Q-1) |
| Dogfooding | Read-only CLI run against the real active `docs/specs/active/SPEC-0147-decision-frontier-readiness.md` with an unresolved blocking frontier question |
| Node | v24.22.3 |

## Commands and results

```sh
node --test scripts/lib/decision-frontier.test.mjs
# 5 tests, 5 pass, 0 fail

node --test scripts/lib/*.test.mjs
# 304 tests, 304 pass, 0 fail

node --test scripts/lib/evals/*.test.mjs
# 575 tests, 575 pass, 0 fail

node --test scripts/lib/controlled-language.test.mjs scripts/lib/controlled-language-screen.test.mjs
# 46 tests, 46 pass, 0 fail

node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

node scripts/eval.mjs check --root skills
# Parsed 134 case(s): 132 runnable, 2 manual; 132 fixture(s) staged. No findings.

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0147-decision-frontier-readiness.md
# ok — contract holds (depends_on asymmetry warning only)

node scripts/check-sensor-parity.mjs
# 2/2 fixtures in parity
```

## Model and readiness behavior

- `shouldPersistFrontier({consequentialUnresolved, needsResume})` is true only
  when one is true; `validateDecisionFrontier` rejects
  `persistence-not-warranted` and `missing-justification` otherwise.
- Nodes require stable `Q-n` ids, nonempty question/options, boolean blocking,
  known non-self acyclic dependencies (`empty`/`missing`/`duplicate`/`unknown-
  dependency`/`self-dependency`/`dependency-cycle`) and a closed disposition
  (`open`, `resolved`, `deferred`, `accepted_risk`). Resolved requires human
  `authority`, `answer`, `evidence`; deferred requires human authority and
  `reason`; accepted risk requires human authority, `owner` and `scope`; an
  open dependency prevents closing a dependent (`unresolved-dependency`); a
  blocking node closed without support reports `blocker-dropped`.
- `projectUnresolvedQuestions` exposes the OpenQuestionSet view
  (`blocking`, `open`, `blocked`, `deferred`, `accepted_risks`) without
  inventing answers or mutating input.
- `applyFrontierToReadiness(readiness, frontier, {specId})` copies the existing
  `SpecReadinessReport`, selects unresolved blocking nodes matching `specId` or
  global nodes, forces copy `status: "blocked"` with
  `unresolved-frontier-blocker` findings and `frontier_blockers`, sets
  `authorization: false`, and never mutates inputs or flips a spec's status.
  With no matching blocker it keeps the original status. `spec-contract.mjs` is
  unchanged.

## Fixture outcomes

| Group | Cases | Result |
| --- | --- | --- |
| Valid frontiers | `valid-open`, `valid-resolved`, `valid-deferred`, `valid-accepted-risk`, `resume-only-valid`, `blocker-deferred-authorized` | pass |
| Persistence boundary/content | `persistence-not-warranted`, `missing-justification`, `missing-nodes`, `missing-node-id`, `duplicate-node-id`, `missing-question`, `missing-options`, `invalid-disposition` | reject |
| Human authority/support | `missing-human-authority`, `missing-answer`, `missing-evidence`, `missing-reason`, `missing-risk-owner`, `missing-risk-scope`, `blocker-dropped-missing-support` | reject with `blocker-dropped` where a blocker is closed |
| Dependencies | `unknown-dependency`, `self-dependency`, `dependency-cycle`, `unresolved-dependency` | reject |
| Projection | `open-frontier`, `resolved-dependency`, `mixed-dispositions`, `invalid-frontier` | deterministic `blocking`/`open`/`blocked`/`deferred`/`accepted_risks`; invalid returns findings |
| Readiness bridge | `blocks-matching-spec`, `ignores-other-spec`, `global-blocker-applies`, `non-blocking-open-allowed`, `resolved-blocker-allowed`, `accepted-risk-allowed` | blocks only matching unresolved blockers; allowed cases stay ready; inputs unmutated |

## Dogfooding

The read-only CLI validated a frontier for `SPEC-0147` and applied it to the
real active spec `docs/specs/active/SPEC-0147-decision-frontier-readiness.md`
without writing files: the previously ready spec became `status: "blocked"`
with `frontier_blockers: ["Q-1"]`, `blocking_questions: ["Q-1"]` and an
`unresolved-frontier-blocker` finding; the projection listed `Q-1` as blocking
and open, and `authorization` stayed `false`. A non-blocking version of the same
question left readiness `ready`. Resolving the blocker requires a human answer
and evidence (and `record-decision` if an ADR is warranted), not the helper.

## Limitations

- No paid/model draw was run; staged eval case 9 is declared, not measured. No
  behavioral efficiency/quality claim is made.
- The frontier is optional and narrow; the helper never decides, invents
  answers/options/owners, writes files, flips spec status or acts as a pdlc or
  review gate. `OpenQuestionSet` remains a readiness view, not a second store.
- No domain projection (terms/invariants/examples/bounded contexts) is included;
  that is the next V2.9.0 spec. No controlled-language corpus change, no
  `spec-contract.mjs`/review/pdlc/frozen-runner change, no CLI1 work.
