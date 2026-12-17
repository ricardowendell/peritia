# Micro-decision-first discovery (SPEC-0157 / #97)

Model-free evidence for the developer-experience slice in `V2.14.0`. The
`find-blind-spots` skill defaults to concise, atomic, independently approvable
propositions with recommendation-led questions while preserving repository
grounding, adversarial depth, progressive domain modeling, consent boundaries
and no file writes. No paid/model comparison, new runtime, plugin, DSL or
schema/runner change was introduced.

## Pinned inputs

| Field | Value |
| --- | --- |
| Previous skill | `skills/find-blind-spots/SKILL.md` (107 lines; SHA-256 `42af16e8587a8f3fe8a4cfb7fce3ceb9c25e493bcf3860af1f8d6b28b955b9fb`) |
| Revised skill | `skills/find-blind-spots/SKILL.md` (105 lines; SHA-256 `2e759cf7853edb19d7cf0ea5197cc12742a5f19a700096b654d1958d2e574d8f`) |
| References | `references/domain-modeling.md` (58 lines; SHA-256 `ea2aededdc6982d4c35014ff786e0d22738fda2cbd7b98a676a0bbf41b56e68c`), `references/question-graph.md` (93 lines; SHA-256 `0b8ec957d1179e4276801ee91c3431b623dfcc4e2d703f1400b131b7446478fa`) |
| Glossary terms | **Micro-decision**, **Conversation frontier** (`docs/glossary.md`) |
| Staged case | `evals/find-blind-spots/cases.md` case 7 + `fixtures/7/{AGENTS.md,plan.md}` |
| Coverage | `find-blind-spots` 7 cases / 2 triggers / tree 7; total 136 cases / 37 triggers / 2 manual / 134 fixtures |
| Runtime | Node v24.22.3 |
| Frozen discovery corpus | `docs/analysis/discovery/scenarios.json` (13 scenarios, untouched) |

## Commands and observed results

```sh
node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

node scripts/eval.mjs check --root skills
# Parsed 136 case(s): 134 runnable, 2 manual; 134 fixture(s) staged.
# No findings.

node scripts/check-discovery-protocol.mjs --corpus docs/analysis/discovery/scenarios.json
# ok docs/analysis/discovery/scenarios.json (13 scenarios)

node --test scripts/lib/discovery-protocol.test.mjs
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

- **Proportionality:** a clear low-risk/reversible change is answered directly
  with a small useful recommendation; no interview, glossary or ADR ceremony.
- **Repository grounding:** facts are checked incrementally in code/docs/
  decisions/tests/config; repository-answerable questions are skipped and
  uncertainty is labelled; the interview writes no files.
- **One atomic proposition per turn:** normally a concrete yes/no or small
  mutually exclusive options; no compound consent, questionnaires or long
  recaps; short open question only for unknown intent.
- **Recommendation-led brevity:** question first, then recommended answer, one
  trade-off/reason and a compact evidence pointer when material; 40–80 words is
  a design target/proxy, not a hard safety or quality gate; longer replies are
  reserved for informed consent. No boilerplate, graph dumps or unnecessary ADR
  suggestions.
- **Frontier ranking:** upstream decisions before downstream; rank by blocking
  dependencies, reversal cost, uncertainty/risk reduced and human effort; skip
  repo-answerable/immaterial questions; delegate low-risk details only within
  authorized scope; no numeric priority engine.
- **Shortcut and consent semantics:** natural language is primary; `y`/`yes`,
  `n`/`no`, option number, `why`, `evidence`, `skip`/`defer`, `back`,
  `status`, `done` documented. Clarification does not advance; `no` rejects
  rather than implying the inverse; `back` reopens affected dependents; `done`
  never resolves blockers; defer keeps blocking/rationale; acceptance binds
  only the exact proposition and stated conditions.
- **Depth behind the surface:** adversarial assumption/failure/edge/alternative/
  cost/ownership challenges, correction handling and dependent reopening stay
  active; progressive domain modeling loads only when needed and never invents
  domain terms; candidate/hypothesis/decision, accepted-risk owner/scope and
  offer-only `record-decision` handoffs are preserved; `question-graph.md`
  now records the Conversation frontier and command semantics.

## Concise recommendation-led transcript examples

These are **draft examples for guidance/checking**, not measured model runs.
Each agent turn targets 40–80 words and leads with one atomic proposition.

### 1. Architecture dependency

**Agent:** Should the webhook worker reuse the existing `webhook_outbox` table?
**Yes (recommended):** it avoids a second delivery system and matches the
repository's Postgres-only queue convention. Trade-off: polling adds DB load and
latency vs SQS, which adds a new operational dependency.
Basis: `docs/architecture.md` and the existing outbox code.
**User:** y
**State:** accepted — retry transport uses `webhook_outbox`; dependent queue
metrics question remains.

### 2. Domain ambiguity

**Agent:** In this plan, does **account** mean the billing customer or the login
identity? **Recommended: billing customer**, matching `docs/glossary.md`; the
login identity is **user**. Trade-off: code and support docs that use "account"
for login need a follow-up naming pass.
Basis: glossary + billing module.
**User:** n — here a login identity; keep "customer" for billing.
**State:** corrected/reopened — "account" is user-login identity in this
context; any dependent auth/billing references reopen for confirmation.

### 3. Failure or invariant mode

**Agent:** If the poller crashes mid-delivery, should a retry be at-least-once
(duplicates possible) or exactly-once? **Recommended: at-least-once** with an
idempotency key; duplicates are recoverable, while exactly-once needs
distributed locking. Trade-off: receivers must deduplicate.
Basis: existing webhook handler is not idempotent yet.
**User:** yes — at-least-once; add idempotency key to receiver contract.
**State:** accepted with condition; receiver idempotency treated as a blocking
follow-up if not covered elsewhere.

### 4. Correction of a recommendation

**Agent:** Should retries cap at 24 hours? **Recommended: yes**, it bounds
outbox growth. Trade-off: billing webhooks may need weekend retries.
Basis: current retention policy is undefined.
**User:** n — billing disputes need 7 days; keep 24h for non-billing events?
**Agent:** Then the bounded proposal is: retain billing retries for **7 days**,
non-billing **24 hours** — accepted together, or split into two conditions?
**Recommended: split**, because the retention owner differs.
**User:** y, split.
**State:** previous recommendation revised; dependent retry-window branch
reopened and two conditional micro-decisions recorded.

### 5. Low-risk direct work

**Agent:** Rename the misspelled "Save" label in settings to "Save changes"?
This is a local, reversible copy fix with no behavior change; the existing
copy convention uses verb phrases. No decision or record is needed.
**User:** just do it.
**State:** no interview; direct action reported, no files written by the skill.

### 6. Prototype with `defer`/`done`

**Agent:** For the prototype, is an in-memory queue acceptable instead of a
durable one? **Recommended: yes**, it tests the UX quickly with no migration.
Trade-off: restarts lose queued events, so this cannot be promoted as-is.
**User:** defer — I need to check whether data must survive restarts. done for now.
**Agent:** Recorded as blocking/deferred (no decision on durability); the
prototype can continue as exploration, not as ready-to-implement. Next likely
question: must queued events survive restarts?
**State:** deferred blocker preserved; `done` does not close it; classification
is **ready to explore**, not ready to implement.

## First-use dogfood notes and limitations

- **Author dogfooding during this slice (not human usability evidence):**
  reviewing the six scenarios against the new skill text found the 40–80 word
  target comfortable for yes/no architecture/failure questions, while
  correction/ambiguity turns benefit from splitting a compound question into
  two atomic turns. Unresolved trade-off: the word target may pressure long
  evidence-heavy questions; it is intentionally a proxy, not a hard gate, and
  the text allows longer replies for informed consent.
- **Not measured:** no paid/model or human comparison was run; the staged case
  7 is staged only. Comparative DX/usability testing is `SPEC-0160`/#99 and any
  live comparison needs separate budget approval. The six transcript examples
  demonstrate the intended interaction shape, not behavioral outcomes.
- **Enforcement limits:** the skill is portable Markdown guidance; deterministic
  checks cover skill lint, eval staging, protocol guarantees and evidence
  citations, not free-text semantic quality. The frozen discovery baseline and
  historical evidence were left untouched; no schema/runner rewrite occurred.
