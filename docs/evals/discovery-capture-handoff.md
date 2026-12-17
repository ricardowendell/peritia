# Proposal-only discovery capture and handoff (SPEC-0158 / #98)

Model-free evidence for the second developer-experience slice in `V2.14.0`,
depending on `SPEC-0157`. The `find-blind-spots` interview keeps an ephemeral
**Conversation frontier**, preserves exact **Micro-decision** state and produces
a compact natural-stop handoff while remaining read-only and proposal-only.
No persistent draft files, apply path, session database, workflow engine,
parallel knowledge model, schema/runner rewrite, paid run or #88 authority work
was added.

## Pinned inputs

| Field | Value |
| --- | --- |
| Previous skill | `skills/find-blind-spots/SKILL.md` from SPEC-0157 (105 lines; SHA-256 `2e759cf7853edb19d7cf0ea5197cc12742a5f19a700096b654d1958d2e574d8f`) |
| Updated skill | `skills/find-blind-spots/SKILL.md` (117 lines; SHA-256 `22834bb1…`) |
| Updated reference | `references/question-graph.md` (102 lines; SHA-256 `7a007a34…`) |
| New reference | `references/capture-handoff.md` (74 lines; SHA-256 `977e1333…`) |
| Glossary terms | **Micro-decision**, **Conversation frontier** (`docs/glossary.md`) |
| Staged case | `evals/find-blind-spots/cases.md` case 8 + `fixtures/8/{AGENTS.md,plan.md}` |
| Coverage | `find-blind-spots` 8 cases / 2 triggers / trees 4–8; total 137 cases / 37 triggers / 2 manual / 135 fixtures |
| Existing contracts | `SPEC-0146`–`SPEC-0148`, `ADR-0006`; `record-decision`/`groom-backlog` unchanged |
| Runtime | Node v24.22.3 |
| Frozen discovery corpus | `docs/analysis/discovery/scenarios.json` (13 scenarios, untouched) |

## Commands and observed results

```sh
node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

node scripts/eval.mjs check --root skills
# Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged.
# No findings.

node scripts/check-discovery-protocol.mjs --corpus docs/analysis/discovery/scenarios.json
# ok docs/analysis/discovery/scenarios.json (13 scenarios)

node --test scripts/lib/discovery-protocol.test.mjs
# 13 tests, 13 pass, 0 fail

node --test scripts/lib/decision-integrity.test.mjs scripts/lib/domain-projection.test.mjs
# 13 tests, 13 pass, 0 fail

node --test scripts/lib/*.test.mjs
# 327 tests, 327 pass, 0 fail

node --test scripts/lib/evals/*.test.mjs
# 575 tests, 575 pass, 0 fail

node scripts/check-sensor-parity.mjs
# 2/2 fixtures in parity

node scripts/check-evidence.mjs
# 6 documents, 0 errors, 0 warnings
```

## Behavior mapping

- **Ephemeral Conversation frontier:** `SKILL.md` and `capture-handoff.md`
  state the frontier lives only in the conversation; it is not persisted, not
  an authority-bearing store and not a `DecisionFrontier` without explicit
  human authorization through the existing process.
- **Exact Micro-decision preservation:** proposition, identity, evidence
  provenance, recommendation/trade-off, human acceptance/corrections/
  conditions, status, dependencies and agent-proposed vs accepted vs
  user-authored rationale are tracked; no invented rationale, owner or scope;
  REASONS only when applicable without mandatory empty sections.
- **Uncertainty and reopening:** reject/defer/reconsider/`back`/stop semantics
  retain uncertainty; changes reopen dependents; candidates/hypotheses stay out
  of accepted glossary and downstream obligations; accepted risks need named
  human owner/bounded scope.
- **Compact natural-stop handoff:** accepted material decisions (with exact
  conditions/provenance), confirmed domain terms, unresolved blockers, deferred
  items/accepted risks and recommended next activity; no duplicate ADRs for
  routine choices; ready-to-explore and ready-to-implement stay distinct.
- **Existing mapping, no parallel model:** accepted intent maps through
  existing readiness/REASONS and domain projections; `record-decision` and
  `groom-backlog` behavior and fixtures remain unchanged.
- **Proposal-only persistence:** if the user asks to persist/apply, the skill
  proposes an exact scoped patch naming existing spec/glossary/ADR destinations
  and evidence; canonical mutation requires separate explicit authorization and
  existing `record-decision`/approved transaction semantics with stale-plan/
  scope/dependency checks. While #88's approved apply path is deferred, the
  skill stays proposal-only and never bypasses it. Default, decline and stop
  perform no filesystem mutation; case 8 is staged with unchanged/no-file
  assertions.

## Limitations

- **No persistence/apply:** draft files, canonical edits and transaction apply
  are deliberately outside this slice and remain open under #98/#88; the
  minimal capture is conversational/proposal-only.
- **No paid or behavioral run:** case 8 is staged only and the skill is
  Markdown guidance; no model/paid comparison or usability claim is made. The
  frozen discovery protocol/corpus and historical evidence were not rewritten;
  no schema/validator/runner or other skill was changed.
- **Semantic quality:** handoff completeness and rationale truth remain
  human-reviewed, not deterministically proved; deterministic checks cover
  lint, staging, protocol guarantees, existing decision/domain fixtures and
  evidence citations.
