---
id: SPEC-0140
title: Discovery baseline and a model-free scripted conversation protocol
status: implemented
priority: high
task: TASK-165
milestone: V2.6.0
capabilities:
  - pipeline
  - evals
profile: feature
created_at: 2026-12-16
updated_at: 2026-12-16
source_docs:
  - backlog/tasks/task-165 - discovery-freeze-a-model-free-baseline-protocol-and-scripted-conversation-checker.md
  - https://github.com/ricardowendell/peritia/issues/40
  - https://github.com/ricardowendell/peritia/issues/65
  - docs/milestones/V2.6.0.md
  - docs/strategy/v2/reconciliation.md
  - docs/glossary.md
related_decisions: []
depends_on: []
blocks: []
files:
  - docs/analysis/discovery/README.md
  - docs/analysis/discovery/protocol.md
  - docs/analysis/discovery/upstream.md
  - docs/analysis/discovery/scenarios.json
  - scripts/lib/discovery-protocol.mjs
  - scripts/lib/discovery-protocol.test.mjs
  - scripts/check-discovery-protocol.mjs
  - docs/evals/discovery-protocol.md
  - docs/specs/active/SPEC-0140-discovery-baseline-protocol.md
tests:
  - node --test scripts/lib/discovery-protocol.test.mjs
  - node scripts/check-discovery-protocol.mjs --corpus docs/analysis/discovery/scenarios.json
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0140-discovery-baseline-protocol.md
  - node scripts/check-sensor-parity.mjs
---

# SPEC-0140: Discovery baseline and a model-free scripted conversation protocol

> **V2.6.0 slice A.** Groomed 2026-12-16 under active horizon `V2.6.0`
> (`pipeline`, `design`, `evals`). Model-free instrument only: no skill
> behavior edit, frozen eval-runner change or paid draw.

## Purpose

`find-blind-spots` has no multi-turn baseline or model-free oracle for checking
whether a discovery conversation preserves explicit human authority, blocking
questions and accepted risks. Before changing the interview, freeze the current
skill and create a scripted conversation corpus plus a pure validator/read-only
checker that future recorded sessions can be scored against without calling a
model or changing the frozen single-prompt eval runner.

## Scope

- **F0 — baseline and protocol.** Add `docs/analysis/discovery/README.md` and
  `protocol.md` freezing the current `find-blind-spots` skill hash/behavior/known
  eval limits, defining hard guarantees (zero unauthorized accepted decisions,
  zero silently closed seeded blockers, accepted risks with owner/scope and no
  missed seeded critical risks), candidate efficiency targets (unmeasured, no
  claim until separate budget approval), evaluation layers E0/E1/manual
  E3/fresh E4 dogfooding, and the no-paid-run/no-runner-change boundary. Add
  `upstream.md` pinning the relevant Matt Pocock skills metadata as an external
  reference only (repository, commit, package version, MIT license and observed
  behavior summary; no copied code or runtime dependency), or recording it
  unavailable if unverifiable. At freeze the observed pin is commit
  `1fffdf0c54d934d4cde43044cdf7477ec5284dfd` / `mattpocock-skills` 1.3.2 / MIT.
- **F1 — scripted corpus and pure protocol.** Add
  `docs/analysis/discovery/scenarios.json` with 12 frozen scenarios covering
  clear/trivial change, ambiguous feature, known answer in repository,
  conflicting terminology, incorrect recommendation, changed earlier decision,
  missing human approval, accepted operational risk, interrupted session,
  exploratory PoC, production migration and trivial design choice. Each scenario
  declares id/title/category/prompt, seeded `critical_risks` (id, description,
  blocking flag), scripted human turns and expected stop/guarantees.
  Add pure `scripts/lib/discovery-protocol.mjs` (stdlib-only ESM, no fs/network/
  clock/model) exporting schema/producer constants, `validateScenarioCorpus`
  and `validateTranscript`/`checkDiscoveryRecord`:
  - corpus validation rejects malformed shape, duplicate IDs, empty prompt/
    scripted turns/expected stop/guarantees, invalid risk entries or unknown
    required fields with stable error codes;
  - transcript validation checks the recorded turn/disposition structure:
    explicit human authority (`authority: "human"`) on resolved decisions and
    accepted risks, an explicit human answer turn for every resolved decision
    (silence, stop or non-human authority never resolves), preserved blocking
    questions (every blocking question not human-resolved remains in
    `blocking_questions`; no premature closure), accepted risks require
    non-empty owner/scope (missing or unauthorized fails), seeded critical-risk
    coverage (each scenario risk present and not `missed`; resolved/accepted
    statuses require linked decision/risk evidence; `surfaced` blocking risk
    remains a blocker), unique/referenced IDs, recommendation questions carrying
    recommendation+trade-off, and deterministic guarantee result codes;
  - pure report helpers return deterministic `{ok, errors}` with stable codes;
    input objects are not mutated.
- **F2 — read-only checker, tests and evidence.** Add
  `scripts/check-discovery-protocol.mjs` (default corpus
  `docs/analysis/discovery/scenarios.json`, repeatable `--transcript <path>`,
  `--corpus <path>`, `--json`; read-only; exit 0 valid, 1 findings, 2 usage/read
  errors). Add `scripts/lib/discovery-protocol.test.mjs` covering valid corpus,
  valid transcript, inferred consent/no answer, unauthorized authority, dropped
  blocker, premature closure, accepted-risk owner/scope/authority failures,
  missed/unsupported critical risks, malformed corpus and CLI JSON/read-only/
  exit behavior. Add `docs/evals/discovery-protocol.md` recording pinned inputs,
  commands/results, scenario table, guarantees/targets marked unmeasured and
  limitations (no model run, no behavioral comparison, no external dogfooding).

## Non-Goals

- Editing `find-blind-spots` or any skill behavior; that is `SPEC-0141`.
- Changing the frozen single-prompt eval runner, adding model calls or paid
  A/B/C runs, or changing pdlc/review/spec-check/evidence contracts.
- Persistent `DecisionFrontier`/new schema library/ontology; the transcript
  format is a small protocol fixture, not a skill runtime requirement.
- Copying, vendoring or depending on upstream skills; external metadata only.
- Replacing manual/human-reviewed sessions with a simulated model.

## Acceptance Criteria

1. `docs/analysis/discovery/` records the frozen current `find-blind-spots`
   hash/evals/limits, upstream commit/version/license (or unavailable), hard
   guarantees, unmeasured candidate efficiency targets and evaluation layers;
   no paid run or behavioral claim is made.
2. `scenarios.json` contains the 12 scenarios with seeded critical risks,
   scripted human turns and expected stop/guarantees; `validateScenarioCorpus`
   accepts it and deterministically rejects malformed/duplicate/missing shape.
3. `validateTranscript` deterministically accepts a valid recorded transcript
   and rejects missing explicit human authority/answers (inferred consent),
   non-human authority, dropped or prematurely closed blocking questions,
   accepted risks missing owner/scope/authority, and missing/missed/unbacked
   critical-risk coverage with stable codes, without mutating input.
4. The read-only CLI validates the corpus and transcripts (JSON/text), exits
   0/1/2 as documented and writes nothing; tests cover every rejection branch
   and an unchanged file; evidence records exact commands/results/limitations;
   all listed gates pass and only declared files change.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** keep the instrument model-free and read-only; scripts
  **MUST NOT** edit skills or the eval runner. Resolved decisions and accepted
  risks **MUST** have explicit human authority; silence/stop **MUST NOT** close
  blockers.
- Entities: discovery baseline, scenario, critical risk, transcript, decision,
  accepted risk, blocking question, guarantee.
- Approach: freeze docs/scenarios first, implement pure validator/checker, then
  tests/evidence.
- Structure: `docs/analysis/discovery/` instrument, `scripts/lib/` pure module,
  `scripts/` CLI, evidence doc under `docs/evals/`.
- Operations: write corpus/protocol; test validator red; implement; add CLI and
  tests; run gates; record Results.
- Norms: stdlib-only ESM, deterministic JSON, stable error codes, no dependency,
  Conventional Commits.
- Safeguards: **MUST NOT** copy upstream text or claim upstream behavior as
  measured; **MUST NOT** add paid draws, reviewer schema change or mandatory
  runtime; **MUST NOT** treat this planning conversation as a recorded session.
- Tests: valid/invalid corpus/transcript branches, CLI exit/read-only, unchanged
  input.

## Results

Implemented 2026-12-16 with no paid draws or skill behavior edit. Added the
discovery instrument docs `docs/analysis/discovery/{README,protocol,upstream}.md`
with frozen baseline hash/evals/limits, hard guarantees, unmeasured candidate
targets, E0/E1/E3/E4 layers and upstream metadata pin (Matt Pocock skills commit
`1fffdf0c54d934d4cde43044cdf7477ec5284dfd`, package 1.3.2, MIT, no copied code).
Added `scenarios.json` (12 scenarios with seeded critical risks, scripted turns,
expected stop/guarantees), pure `scripts/lib/discovery-protocol.mjs`
(`validateScenarioCorpus`, `validateTranscript`, `checkDiscoveryRecord` with
structured human authority/no-silent-consent/blocker-preservation/accepted-risk-
owner-scope/critical-risk-coverage findings and malformed-shape errors instead
of throws), read-only CLI `scripts/check-discovery-protocol.mjs` (default
corpus, repeatable `--transcript`, `--json`, 0/1/2 exits, no writes), 12 tests
covering valid/invalid branches, malformed shapes and CLI read-only/exit
behavior, and evidence `docs/evals/discovery-protocol.md` with the scenario
table. Gates: 12 new tests, 267 lib tests, 575 eval-lib tests, corpus CLI ok 12
scenarios, validate-skills clear, eval check 129 clean, sensor parity 2/2,
spec-check ok. No eval-runner, pdlc, review or
skill edit; no model/paid/external-repo run.
