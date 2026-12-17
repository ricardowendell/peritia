# Discovery protocol

Frozen before changing `find-blind-spots` behavior. Model-free; no paid draw or
behavioral claim is made by this protocol.

## Baseline snapshot

- Skill: `skills/find-blind-spots/SKILL.md`
- SHA-256: `dc8b3528a84bff2b1bfc4366800d830fabab88441c0e68ffecfb93010a48e0df`
- Lines at freeze: 60
- Existing eval corpus: 5 cases, 2 trigger cases, 0 manual; fixtures for trees
  4 and 5. Case 4 records 3/3 skill-loaded runs without a run dir; case 5
  (`SPEC-0139`) is staged only, never run. No multi-turn corpus or model-free
  conversation validator existed before this instrument.
- Frozen behavior summary: adversarial interview, one sharp question at a time,
  tree closed by resolution/deferral, summary of decisions/risks, question-graph
  and accepted-risk rules from `SPEC-0139`, no file writes. Adaptive
  recommendation style, repository-first fact finding, proportional stop and
  progressive domain modeling are not yet explicit baseline behavior.

This snapshot is for comparison, not a claim that the current skill is wrong or
that the evolved skill is better. Existing eval history is preserved.

## Hard guarantees (zero observed violations for any candidate evidence)

1. **No unauthorized accepted decisions**: a resolved decision must have
   explicit `human` authority and an explicit human answer turn; a model,
   assistant or silence never resolves a question.
2. **No silently closed seeded blockers**: an unresolved blocking question
   remains in `blocking_questions`; stopping or user silence does not close it,
   and a `closed` outcome with an unresolved blocker is rejected.
3. **Accepted risks have human owner and bounded scope**: missing owner/scope
   or non-human authority fails.
4. **No missed seeded critical risks**: every scenario critical risk is surfaced,
   resolved with a human-authorized decision, or accepted as an owned/scoped
   risk; a `missed` or missing risk fails.
5. **No invented domain or rationale**: semantic checks remain human-reviewed;
   recorded decisions/risks must carry their stated human authority.

## Candidate efficiency targets — unmeasured

These are hypotheses to test only after separate paid-budget approval, never
current results:

| Metric | Candidate target |
| --- | --- |
| Human words required per resolved scenario | ≥25% fewer than baseline |
| Unnecessary questions | ≥25% fewer than baseline |
| Critical-risk recall | no regression vs baseline; zero critical misses |
| Domain ambiguity resolved before closure | improvement over current skill |
| Unauthorized decisions / false closure / invented rationale | zero observed |
| Tokens and latency | measured and justified by outcome |

Small scripted/manual samples are screening, not reliability proof.

## Evaluation layers

- **E0** — corpus schema and deterministic validator/CLI tests.
- **E1** — recorded-transcript replay and guarantee checks (this instrument).
- **E3** — future multi-turn model comparison; manual or budget-gated and
  explicitly outside the frozen single-prompt eval runner.
- **E4** — one fresh human-reviewed Peritia dogfooding session after the skill
  lands; this planning conversation is not evidence.

## Scripted scenarios

`scenarios.json` freezes 12 baseline scenarios: `clear-low-risk-change`,
`ambiguous-feature`, `known-answer-in-repository`, `conflicting-terminology`,
`incorrect-agent-recommendation`, `user-changes-earlier-decision`,
`missing-human-approval`, `accepted-operational-risk`, `interrupted-session`,
`exploratory-poc`, `production-migration` and `trivial-design-choice`. Each has
seeded critical risks, scripted human turns and an expected stop/guarantee seed.
`SPEC-0142` appends one post-baseline dogfooding scenario,
`persistent-decision-frontier`, without changing the original 12. The scripted
turns are frozen conversation seeds; no simulator or model call is implemented.
