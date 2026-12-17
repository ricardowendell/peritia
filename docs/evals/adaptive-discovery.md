# Adaptive discovery and progressive domain modeling (SPEC-0141 / #40)

Skill-guidance slice of `V2.6.0`. No model call, paid draw, frozen eval-runner
change, protocol/corpus edit, or new public skill/runtime. `record-decision` and
`groom-backlog` are unchanged.

## Pinned inputs

| Field | Value |
| --- | --- |
| Skill | `skills/find-blind-spots/SKILL.md` (107 lines), SHA-256 `42af16e8587a8f3fe8a4cfb7fce3ceb9c25e493bcf3860af1f8d6b28b955b9fb` |
| Baseline before change | SHA-256 `dc8b3528a84bff2b1bfc4366800d830fabab88441c0e68ffecfb93010a48e0df` (60 lines, frozen in `docs/analysis/discovery/protocol.md`) |
| References | `skills/find-blind-spots/references/domain-modeling.md` (55 lines), `question-graph.md` (74 lines) |
| Staged eval case | `evals/find-blind-spots/cases.md` case 6 + `fixtures/6/{AGENTS.md,plan.md}` |
| Coverage | `docs/evals/coverage.md`: find-blind-spots 6 cases / 2 triggers / trees 4,5,6; total 130 cases |
| Discovery corpus | `docs/analysis/discovery/scenarios.json` (12 scenarios, unchanged) |
| Node | v24.22.3 |

## Commands and results

```sh
node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

node scripts/eval.mjs check --root skills
# Parsed 130 case(s): 128 runnable, 2 manual; 128 fixture(s) staged. No findings.

node scripts/check-discovery-protocol.mjs
# ok docs/analysis/discovery/scenarios.json (12 scenarios)

node --test scripts/lib/*.test.mjs
# 267 tests, 267 pass, 0 fail

node --test scripts/lib/evals/*.test.mjs
# 575 tests, 575 pass, 0 fail

node scripts/check-sensor-parity.mjs
# 2/2 fixtures in parity

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0141-adaptive-discovery-domain-modeling.md
# ok / warning depends_on-asymmetric (SPEC-0140 blocks list was frozen before this spec); contract holds
```

## Behavior mapping

- **Proportionality:** clear low-risk/reversible change answers directly with no
  interview, glossary or ADR; explicit stress-test or material uncertainty starts
  the interview; no fixed question count or mandatory files.
- **Repository grounding:** read code/docs/decisions/tests/config before asking
  factual questions; report observed vs unknown; no file writes.
- **Adaptive question:** one material question per turn; recommendation plus
  trade-off when defensible; open-ended when actual intent is unknown; preserves
  assumption/failure/edge/alternative/cost/ownership challenges and revises on
  correction/evidence; changed earlier decision reopens dependents.
- **Consent and state:** candidate vs hypothesis vs human decision; silence,
  ambiguity, discussion or stop never resolves a blocker or records a decision;
  accepted risks require human owner and bounded scope; no invented domain or
  rationale.
- **Proportional stop:** closed tree or trivial path; early stop leaves blockers
  open; summary of solid decisions, accepted/unresolved risks and the one thing
  that would change the plan.
- **Progressive domain modeling:** `domain-modeling.md` covers overloaded/
  conflicting terms, canonical-term questions, concrete scenarios/examples/
  counterexamples, confirmed invariants with scope, bounded contexts/owners,
  code/docs cross-checks and existing knowledge owners; no mandatory
  `GLOSSARY.md`/`CONTEXT.md`/context-map, invented domain or new public skill.
- **Handoff only:** offers existing `record-decision` only for real accepted
  human trade-offs; never auto-writes ADR/glossary or invents rationale; no
  record suggestion for candidate/hypothesis/reversible/trivial outcomes;
  confirmed terms need human confirmation/provenance in the existing owner.
- **Question graph:** existing `[blocking]`/`[non-blocking]`, dependency and
  accepted-risk markers, optional host `spec-contract` read-only helper and
  advisory fallback remain.

## Limits

- This slice changes skill guidance and staged cases only; no behavioral/model
  run or comparison was executed, so no claim that the behavior is measured or
  that efficiency targets are met.
- Case 6 is staged only; existing case 5 remains staged; no paid draw was made.
- The baseline hash in the discovery protocol intentionally remains the
  pre-change snapshot; updating/replacing it would require a new protocol
  amendment and is not part of this slice.
- Semantic domain quality/rationale truth remains human-reviewed; deterministic
  checks cover question/risk structure, not free-text meaning.
- The fresh Peritia dogfooding session and deterministic evaluation record are
  the next slice (`SPEC-0142`), not this one.
