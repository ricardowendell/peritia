# Discovery DX evaluation evidence (SPEC-0160 / #99)

Model-free evidence for the `V2.14.0` discovery developer-experience slice,
following [`evaluation-protocol.md`](evaluation-protocol.md) (`SPEC-0159`) and
the frozen discovery instrument. This slice freezes the DX protocol and
task/rubric artifact, preserves the 13-scenario corpus and historical evidence,
and records only model-free transcript checks; no paid/model inference or live
multi-arm human/model comparison was run.

## Pinned inputs

| Field | Value |
| --- | --- |
| Base | `main` at `2490897` (`chore(specs): record SPEC-0157 and SPEC-0159 task and metrics`), branches for SPEC-0158/SPEC-0160 |
| Arm A — baseline | Pre-micro-decision `skills/find-blind-spots/SKILL.md` 107 lines, SHA-256 `42af16e8587a8f3fe8a4cfb7fce3ceb9c25e493bcf3860af1f8d6b28b955b9fb` |
| Arm B — upstream reference | `docs/analysis/discovery/upstream.md` SHA-256 `2db49694…`; pins `mattpocock/skills` commit `1fffdf0c54d934d4cde43044cdf7477ec5284dfd` (2026-12-09), package `mattpocock-skills` 1.3.2, MIT; maintainer installed-build provenance unavailable |
| Arm C — candidate | `SPEC-0157` `find-blind-spots/SKILL.md` SHA-256 `2e759cf7853edb19d7cf0ea5197cc12742a5f19a700096b654d1958d2e574d8f`, 105 lines |
| Arm D — deferred | `SPEC-0158` proposal-only capture/handoff; not evaluated in this slice; #98 persistence/apply remains open under #88 |
| Frozen corpus | `docs/analysis/discovery/scenarios.json` (13 scenarios, SHA-256 `6b699919…`, untouched); `protocol.md` SHA-256 `db7362c1…` untouched |
| DX protocol | `docs/analysis/discovery/dx-protocol.md` SHA-256 `3d13e861…` |
| DX tasks/rubric | `docs/analysis/discovery/dx-tasks.md` SHA-256 `13ae5c15…` |
| Runtime | Node v24.22.3 |

## Commands and observed results

```sh
node scripts/check-discovery-protocol.mjs --corpus docs/analysis/discovery/scenarios.json
# ok docs/analysis/discovery/scenarios.json (13 scenarios)

node scripts/check-discovery-protocol.mjs --transcript docs/analysis/discovery/sessions/peritia-decision-frontier.json --json
# ok: true; corpus ok; transcript persistent-decision-frontier ok; errors 0; transcripts 1

node --test scripts/lib/discovery-protocol.test.mjs
# 13 tests, 13 pass, 0 fail

node scripts/check-evidence.mjs
# 6 documents, 0 errors, 0 warnings

node --test scripts/lib/*.test.mjs
# 327 tests, 327 pass, 0 fail

node --test scripts/lib/evals/*.test.mjs
# 575 tests, 575 pass, 0 fail

node scripts/check-sensor-parity.mjs
# 2/2 fixtures in parity
```

## Model-free transcript checks and maintainer dogfooding

- The frozen corpus validates unchanged at 13 scenarios and the existing
  recorded `peritia-decision-frontier` session validates structurally against
  its scenario (`ok: true`, zero errors). This is an E1 structural check, not
  DX outcome evidence.
- The six `SPEC-0157` transcript examples in
  [`micro-decision-discovery.md`](micro-decision-discovery.md) were reviewed
  against the DX rubric (architecture, domain ambiguity, failure, correction,
  low-risk direct work, prototype) for atomic propositions, recommendation/
  trade-off/evidence pointers, shortcut/consent semantics and state reopen. They
  are guidance examples, not scored sessions; no word-count/distribution or
  human-effort measurement was collected.
- **Maintainer dogfooding:** a live maintainer dogfooding session was **not**
  performed in this model-free slice. The only first-use notes are the author
  dogfooding notes recorded in `micro-decision-discovery.md` (useful for
  yes/no architecture/failure questions; correction/ambiguity often benefits
  from splitting compounds; word target is a proxy). They are not human
  usability evidence. Maintainer feedback remains required before any DX
  promotion decision.

## Promotion status and unmeasured items

- **Promotion disposition:** retain baseline / no superiority claim. Protocol
  and frozen tasks/rubric are ready; no candidate separation or usability
  improvement is measured. Any C screen, held-out comparison, live human/model
  comparison or D-arm evaluation requires explicit separate budget/authorization
  under `SPEC-0159` and `dx-protocol.md`.
- **Unmeasured:** time to first useful question, per-turn/total active human
  reading and response time, turns/keystrokes/characters, question word-count
  distributions, recommendation clarity, blind-spot/rubric coverage, false
  readiness/critical misses, rationale/provenance/reopening outcomes,
  unauthorized writes and agent tokens/cost/wall time. None is inferred.
- **Limits:** no new runner/schema/simulator; manual protocol only; semantic
  rubric review needs independent humans; scripted transcripts and scripted
  responses are not live human sessions; modified/unknown telemetry remains
  unknown. The frozen `protocol.md`, `scenarios.json` and historical evidence
  were not edited; no paid/model/network draw, policy/horizon change, new
  skill/runtime/dependency or tag was created.
