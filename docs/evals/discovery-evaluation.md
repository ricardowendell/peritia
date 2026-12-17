# Discovery evaluation and fresh Peritia dogfooding (SPEC-0142 / #40)

Model-free E0/E1 evaluation for the final `V2.6.0` slice plus one fresh
human-reviewed Peritia discovery session. No paid/model A/B run, eval-runner
change, protocol-semantics change, skill edit or promotion to a mandatory gate.

## Pinned inputs

| Field | Value |
| --- | --- |
| Evolved skill | `skills/find-blind-spots/SKILL.md` SHA-256 `42af16e8587a8f3fe8a4cfb7fce3ceb9c25e493bcf3860af1f8d6b28b955b9fb` |
| Corpus | `docs/analysis/discovery/scenarios.json` (12 frozen baseline scenarios + 1 post-baseline dogfooding scenario), SHA-256 `6b699919264f9f71a61c23c10f8fb3b8e8f56d8b5d4f7858206e4b1df75c9e88` |
| Session transcript | `docs/analysis/discovery/sessions/peritia-decision-frontier.json`, SHA-256 `3a4bc902d33ebca742ffc86ca9bef71545bf736929af712a07b1d04698ab98e3` |
| Validator / CLI | `scripts/lib/discovery-protocol.mjs`, `scripts/check-discovery-protocol.mjs` |
| Protocol tests | `scripts/lib/discovery-protocol.test.mjs` (13 tests) |
| Node | v24.22.3 |

## Commands and results

```sh
node --test scripts/lib/discovery-protocol.test.mjs
# 13 tests, 13 pass, 0 fail

node scripts/check-discovery-protocol.mjs --transcript docs/analysis/discovery/sessions/peritia-decision-frontier.json --json
# ok: true; corpus scenarios 13 valid; transcript peritia-decision-frontier
# scenario persistent-decision-frontier; errors 0

node --test scripts/lib/*.test.mjs
# 268 tests, 268 pass, 0 fail

node --test scripts/lib/evals/*.test.mjs
# 575 tests, 575 pass, 0 fail

node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

node scripts/eval.mjs check --root skills
# Parsed 130 case(s): 128 runnable, 2 manual; 128 fixture(s) staged. No findings.

node scripts/check-sensor-parity.mjs
# 2/2 fixtures in parity

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0142-discovery-evaluation-dogfooding.md
# contract holds (warning: depends_on-asymmetric against frozen SPEC-0141 blocks)
```

## Fresh Peritia dogfooding session

A fresh session was held after `SPEC-0141` merged; the earlier planning
conversation was not used. The recorded transcript is sanitized and structured
(no raw unrelated chat, secrets or external content).

- **Question Q-1** (recommendation kind, blocking): Should Peritia persist a
  `DecisionFrontier` only when a discovery session contains consequential
  unresolved decisions or needs to be resumed, rather than persisting one for
  every conversation?
- **Recommendation/trade-off**: yes, persist only when consequential unresolved
  decisions or explicit resume need exist; short sessions without a persisted
  frontier rely on conversation context and a follow-up may need to reconstruct
  context.
- **Human answer/authority**: "yes", explicit `human` answer (turn 2).
- **Decision D-1**: persist a `DecisionFrontier` only when a session contains
  consequential unresolved decisions or needs to be resumed; not every
  conversation. Authority `human`; source turn 2.
- **Blocking questions**: none (Q-1 resolved). Accepted risks: none. Seeded
  critical risk `persistence-boundary`: resolved with decision D-1.

## Deterministic evaluation and promotion status

- **E0:** validator tests cover valid/invalid corpus and transcript shapes,
  inferred consent, unauthorized/missing authority, dropped/inconsistent/
  prematurely closed blockers, accepted-risk owner/scope/authority, missed/
  unbacked/unknown critical risks and malformed-shape findings; 13 tests pass.
- **E1:** the recorded fresh session passes `checkDiscoveryProtocol` against the
  13-scenario corpus (one transcript, zero errors), demonstrating explicit human
  authority, no inferred consent, blocker integrity, accepted-risk rules and
  seeded critical-risk coverage on a real Peritia decision.
- **Baseline/candidate comparison:** no paid/model or multi-turn behavioral run
  was performed. The 12 baseline scenarios remain frozen and unchanged; the
  post-baseline dogfood scenario and single session are screening/structure
  evidence, not a pass rate or separation claim. Candidate efficiency targets
  (25% fewer human words/questions, ambiguity improvement, token/latency) remain
  unmeasured.
- **Promotion status:** the structural guarantees checked by E0/E1 hold on this
  recorded session; the evolved skill remains advisory/opt-in, not a mandatory
  gate/runtime, and no persistent `DecisionFrontier` is implemented. Promotion
  requires later held-out/manual or budget-approved evidence and a human policy
  decision.

## Limits

- One session and one scenario (authored post-baseline) are evidence of a
  recorded path, not statistical reliability; no independent judge or paid
  comparison exists.
- The checker validates structure and recorded dispositions, not the semantic
  quality/truth of the human-entered text; the transcript is a sanitized summary.
- The skill is Markdown guidance; no multi-turn simulator, runner change or
  external-repo dogfooding was added.
- The frozen baseline hash in `protocol.md` remains the pre-change snapshot by
  design; current skill hash is recorded above.
