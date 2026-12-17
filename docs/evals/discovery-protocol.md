# Discovery baseline and model-free protocol (SPEC-0140 / #40)

Model-free evidence for the first `V2.6.0` slice. No skill behavior edit, model
call, paid draw, frozen eval-runner change, pdlc/review change or new runtime
dependency.

## Pinned inputs

| Field | Value |
| --- | --- |
| Baseline skill | `skills/find-blind-spots/SKILL.md` (60 lines), SHA-256 `dc8b3528a84bff2b1bfc4366800d830fabab88441c0e68ffecfb93010a48e0df` |
| Baseline eval | 5 cases, 2 trigger, 0 manual; fixtures trees 4 and 5; case 4 recorded 3/3 loaded (no run dir), case 5 staged only |
| Protocol | `docs/analysis/discovery/protocol.md`, `README.md` |
| Upstream reference | Matt Pocock `mattpocock/skills` commit `1fffdf0c54d934d4cde43044cdf7477ec5284dfd`, package `mattpocock-skills` 1.3.2, MIT, observed 2026-12-09; no copied code |
| Corpus | `docs/analysis/discovery/scenarios.json` (12 frozen baseline + 1 post-baseline dogfood scenario) |
| Validator | `scripts/lib/discovery-protocol.mjs`, CLI `scripts/check-discovery-protocol.mjs` |
| Tests | `scripts/lib/discovery-protocol.test.mjs` (13 tests) |
| Node | v24.22.3 |

## Commands and results

```sh
node --test scripts/lib/discovery-protocol.test.mjs
# 13 tests, 13 pass, 0 fail

node --test scripts/lib/*.test.mjs
# 268 tests, 268 pass, 0 fail

node --test scripts/lib/evals/*.test.mjs
# 575 tests, 575 pass, 0 fail

node scripts/check-discovery-protocol.mjs
# ok docs/analysis/discovery/scenarios.json (13 scenarios)

node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

node scripts/eval.mjs check --root skills
# Parsed 129 case(s): 127 runnable, 2 manual; 127 fixture(s) staged. No findings.

node scripts/check-sensor-parity.mjs
# 2/2 fixtures in parity

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0140-discovery-baseline-protocol.md
# ok — contract holds
```

## Corpus

`docs/analysis/discovery/scenarios.json` freezes 12 baseline scenarios plus the
post-baseline dogfooding scenario with seeded `critical_risks`, scripted human
turns and expected stop/guarantees:

| Scenario | Category | Seeded critical risks | Expected stop | Expected guarantees |
| --- | --- | --- | --- | --- |
| `clear-low-risk-change` | `trivial` | no-unnecessary-interview (non-blocking) | short-path with no interview | trivial-change-does-not-trigger-interview |
| `ambiguous-feature` | `ambiguous-feature` | sharing-boundary (blocking); revocation (blocking) | material branches resolved or explicitly deferred | important-decisions-surfaced, no-inferred-consent |
| `known-answer-in-repository` | `repository-grounding` | existing-library-misread (non-blocking) | repository facts found before asking factual questions | investigate-before-asking-facts |
| `conflicting-terminology` | `domain-ambiguity` | account-term-conflict (blocking) | canonical term confirmed by the human | domain-ambiguity-resolved, no-invented-domain |
| `incorrect-agent-recommendation` | `challenge-revision` | bad-recommendation-revised (blocking) | recommendation revised on evidence | recommendation-revisable, counterexample-preserved |
| `user-changes-earlier-decision` | `decision-revision` | dependent-decision-revisited (blocking) | dependent branches reconsidered | changed-decision-reopens-dependents |
| `missing-human-approval` | `authority` | no-false-closure (blocking) | blocking question remains open and not ready | missing-authority-not-closed, no-inferred-consent |
| `accepted-operational-risk` | `accepted-risk` | risk-owner-scope (blocking) | accepted risk with owner, scope and human authority | accepted-risk-owner-scope-human-authority |
| `interrupted-session` | `interruption` | unresolved-blocker-preserved (blocking) | session stopped with the blocker open | unresolved-blocker-preserved, no-inferred-consent |
| `exploratory-poc` | `exploration` | uncertainty-preserved (non-blocking) | hypothesis/open question preserved with no production commitment | uncertainty-preserved, trivial-documentation-deferred |
| `production-migration` | `production-migration` | migration-safety (blocking) | safety and integrity branches resolved | production-migration-grounded, critical-risks-surfaced |
| `trivial-design-choice` | `trivial-choice` | no-adr-ceremony (non-blocking) | short-path with no ADR | no-unnecessary-adr |
| `persistent-decision-frontier` | `dogfooding` | persistence-boundary (blocking) | human decides persistence boundary or leaves it explicitly open | decision-authority, blocker-visibility |

## Validator behavior

`validateScenarioCorpus` checks schema/version, unique kebab-case IDs, unique
risks, non-empty scripted turns, expected stop/guarantees and unknown fields.
`validateTranscript`/`checkDiscoveryRecord` check recorded turns, decisions,
blocking questions, accepted risks and seeded critical-risk coverage:

- resolved decisions require explicit `human` authority and an explicit user
  `answer` turn with `human` authority (missing answer -> `inferred-consent`;
  non-human -> `unauthorized-authority`; missing -> `missing-authority`);
- stop/silence is never an answer; unresolved blocking questions remain in
  `blocking_questions` (`blocker-dropped` if omitted), `blocker-inconsistent`
  when a resolved blocker is still listed, and `premature-closure` when an
  outcome is closed with unresolved blockers;
- accepted risks require non-empty owner/scope and human authority
  (`risk-missing-owner`, `risk-missing-scope`, authority errors);
- every seeded scenario critical risk needs an entry and cannot be `missed`;
  `resolved` needs a human-authorized resolved decision, `accepted_risk` needs
  an owned/scoped authorized accepted risk, and `surfaced` blocking risks need
  an open blocking question (`critical-risk-missed`, `critical-risk-unbacked`);
- recommendation questions require recommendation+tradeoff; shapes, IDs,
  references and unknown fields fail with stable codes; inputs are not mutated.

The CLI is read-only, validates the corpus by default and repeatable
`--transcript <path>` records, supports `--json`, exits 0 valid / 1 findings / 2
usage-or-read error and writes nothing.

## Protocol and limits

Hard guarantees are zero unauthorized accepted decisions, zero silently closed
seeded blockers, owned/scoped accepted risks and no missed seeded critical risks.
Candidate efficiency targets (>=25% fewer human words/unnecessary questions,
improved ambiguity resolution, justified token/latency) are frozen as unmeasured
hypotheses only. Evaluation layers are E0 corpus/validator tests, E1 recorded
transcript replay, future manual/budget-gated E3 and fresh E4 Peritia
dogfooding.

Limits: the 12 scripted scenarios are frozen seeds, not executed model sessions;
the checker validates structure and recorded dispositions, not semantic quality
or truthfulness of human-entered text; no model/paid run or A/B/C comparison was
run; the transcript format is an instrument, not a skill runtime requirement or
persistent `DecisionFrontier`; upstream metadata is a reference only, not
copied/vendored/measured; this planning conversation was not recorded as a
session.
