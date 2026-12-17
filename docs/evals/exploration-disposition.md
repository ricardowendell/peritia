# Exploration disposition — model-free fixtures and evidence (SPEC-0171 / #94)

Model-free design evidence for `V2.18.0`. This page records deterministic
fixtures and walkthrough outcomes for
[`docs/analysis/exploration/disposition.md`](../analysis/exploration/disposition.md).
It is a document walkthrough over the written protocol; no model, network, paid
draw, live session, executable validator or new runner was used. No run
directory was created or cited.

Under [`evaluation-protocol.md`](evaluation-protocol.md) this is pre-run E0/design
evidence over fixed records: it shows that the written rules classify the fixed
inputs and reject the negative cases, not that an agent or reviewer behaves that
way in live use. No behavioral, time, token, cost or outcome claim is made.

## Pinned inputs

| Input | Reference |
| --- | --- |
| Disposition protocol | [`docs/analysis/exploration/disposition.md`](../analysis/exploration/disposition.md) |
| Exploratory routing contract | [`docs/analysis/exploration/routing.md`](../analysis/exploration/routing.md) |
| Accepted glossary | [`docs/glossary.md`](../glossary.md) (`Exploration disposition`, `Exploratory activity`, `Implementation receipt`, `Approval`, `Evidence receipt`, `Risk acceptance`, `Readiness`) |
| #39 receipts/contracts | [`docs/evals/implementation-contracts.md`](implementation-contracts.md), [`docs/evals/implementation-receipts.md`](implementation-receipts.md) |
| #52 gate lifecycle/risk controls | [`docs/analysis/gates/gate-evolution.md`](../analysis/gates/gate-evolution.md), [`docs/evals/gate-evolution.md`](gate-evolution.md) |
| Evaluation/promotion protocol | [`docs/evals/evaluation-protocol.md`](evaluation-protocol.md) |
| Service blueprint | [`docs/product/service-blueprint.md`](../product/service-blueprint.md) |
| Runtime used for gate commands | Node `v24.22.3` |

All fixtures below are **paper fixtures**: each is a fixed input record evaluated
by hand against the protocol's required fields and rejection rules. No code was
executed against the records and no repository file outside the three declared
paths was changed. The fixture outcomes are deterministic for these inputs; they
are not a claim about untested inputs or model behavior.

## Positive walkthrough fixtures

The baseline valid disposition record fields used where a row says "present"
are: exact **scope** (bounded paths/resources), named human **owner**,
**rationale** (why this outcome follows), **provenance** (snapshot/commit digest,
findings/brief reference, evidence/receipt references) and **authority**
(applicable permission with approver/scope/freshness). Missing any field makes
the record incomplete.

### ED-1 — discard with retained findings

| Field | Exact input |
| --- | --- |
| Artifact | Throwaway local settings-screen prototype on branch `prototype/settings-ui`, temp files under approved temp dir `T`. |
| Activity / evidence | `prototype`, `L0` inline observation: fake-data layout judged confusing in two test sessions; no durable target requested. |
| Record | `disposition: discard`; **scope**: prototype code paths and temp resources `T`, excludes evidence doc; **owner**: named maintainer A; **rationale**: layout not understandable within session budget, no product promotion; **provenance**: commit digest of prototype, findings note `F-1` with observations and negative result; **authority**: bounded-exploration permission plus separate cleanup approval for exact temp path `T` (fresh preimage, scope exact path `T`). |
| Required preservation | Findings note `F-1` (including the confusing-layout observation and unknowns) retained in existing findings/evidence location with provenance before cleanup. |
| Expected outcome | **Accept** `discard`; rejected/negative findings preserved; cleanup limited to approved path `T`; no promotion, no durable asset. |
| Rule check result | Accepted; `discard` with five required fields, preserved findings and approved-path cleanup. No production mutation. |

### ED-2 — iterate with recorded evidence

| Field | Exact input |
| --- | --- |
| Artifact | Feasibility spike comparing two integration libraries, one-day time box. |
| Evidence | `spike`, `L1` time-boxed brief/findings; one library failed the integration probe; root cause unclear; unknown whether version pin causes failure. |
| Record | `disposition: iterate`; **scope**: the two library probes and next bounded probe; **owner**: named maintainer B; **rationale**: evidence is inconclusive, a bounded second probe can answer the version-pin uncertainty; **provenance**: brief/findings digest, observed failure and unknowns; **authority**: permission for next bounded probe with question/scope/criteria/budget/stop rule recorded; no promotion or cleanup approval requested. |
| Required preservation | Failed probe observation and unknowns remain visible; new probe question/criteria/budget/stop rule recorded. |
| Expected outcome | **Accept** `iterate`; evidence preserved; bounded next probe; no promotion, no destructive cleanup. |
| Rule check result | Accepted; `iterate` with required fields, preserved negative finding, explicit stop rule and no promotion. |

### ED-3 — evidence-only retention

| Field | Exact input |
| --- | --- |
| Artifact | Throwaway PoC showing the existing parser cannot meet the stated latency budget on the new log format; prototype code is disposable. |
| Evidence | `PoC`, `L2` observations with measured baseline/oracle and the negative feasibility result; unknowns about other formats remain explicit. |
| Record | `disposition: retain evidence`; **scope**: retain findings/brief evidence only; prototype code and temp fixtures excluded from durable assets; **owner**: named maintainer C; **rationale**: negative feasibility result is valuable learning, prototype code is not a durable asset; **provenance**: findings digest, measurement observations, unknown list; **authority**: bounded retention permission; no cleanup approval requested (disposable code left in place, not deleted). |
| Required preservation | Negative result, measurements and unknowns retained with provenance; code not presented as durable proof. |
| Expected outcome | **Accept** `retain evidence`; learning retained; no promotion; no cleanup action without separate approval. |
| Rule check result | Accepted; `retain evidence` with five required fields, evidence preserved and no promotion/cleanup authority implied. |

### ED-4 — explicitly approved durable slice with minimal promotion plan

| Field | Exact input |
| --- | --- |
| Artifact | Prototype of a team-invitation role check demonstrated the product direction. |
| Original evidence | Brief/findings digest with usability observation, rejected alternative (email-only invite), unknowns and `sensitive_data: present` evaluated; no #39 receipt exists for the prototype (not durable). |
| Approval | Named human owner D explicitly authorizes promotion Approval for exact durable scope `src/invitations/**` (exact declared files in the future spec) and evidence/plan digest `P-1`, fresh for the current snapshot/commit. |
| Promotion plan `P-1` | **Scope:** durable invitation role-check slice, excludes prototype temp resources. **Original evidence:** findings digest + rejected alternative retained. **Durable route:** existing ready spec/task with AC/obligations, prompt via `write-implementation-prompt`, `implement-from-prompt`; **rewrite decision:** rewrite cleanly to durable tests/architecture instead of adopting prototype code (reason: prototype lacks failure-path handling/licensing provenance). **Artifact decisions:** knowledge retained/enters spec; fixtures rewritten with fake data and provenance; contracts re-expressed via spec/contract machinery; code rewritten; temporary resources retained pending separate cleanup approval. **Gap inventory:** debt none from prototype (rewrite); dependencies pinned/justified; licenses confirmed; security role-check + no real data + risk overlay handled; missing tests planned as durable failure-path tests; assumptions checked, unknown email-delivery detail flagged as follow-up with owner; operational rollback noted. **Obligations/gates:** durable spec obligations, tests, review, #39 Implementation receipt and repo gates still required; no gate change requested. **Cleanup:** none authorized yet; separate exact-path approval required before deleting prototype/temp resources. **Follow-up:** email-delivery unknown with owner D. |
| Durable gates proof | Promotion is accepted only as a plan; the durable slice must still pass existing gates (`lint`, `selftest`, `spec-check`, evidence audit, review) and produce a #39 Implementation receipt over the durable diff; no implicit merge, production access, tag or release. |
| Expected outcome | **Accept** promotion plan under explicit approval and durable readiness; prototype code is rewritten, not adopted automatically; rejected findings preserved; no production mutation from the disposition itself. |
| Rule check result | Accepted; explicit human Approval, durable readiness, rewrite path, proportional gap inventory, evidence/spec links, preserved rejected finding, no duplicate lifecycle store and no cleanup authority. |

## Rejection fixtures

Each rejection record starts from a valid baseline record and injects one
violation; the expected outcome is rejection under the named rule from
`disposition.md`.

| Fixture | Injected condition / exact input | Expected result | Rule code | Required correction |
| --- | --- | --- | --- | --- |
| **ED-R1 — unauthorized promotion** | A disposition says `promote` for a prototype slice with owner/rationale/provenance, but authority is "assistant inferred approval" with no named human approver, approval scope or freshness (or a named human approved a different scope). | **Reject** promotion. | `unauthorized-promotion` / `automatic-promotion` | Keep exploratory; obtain explicit human Approval naming approver, exact scope and freshness; never infer from a green gate or assistant output. |
| **ED-R2 — stale artifacts / evidence** | Approval/plan names evidence digest `E-1` and prototype snapshot `S-1`, but the current tree/evidence digest is `E-2`/`S-2` (artifact changed after evidence/approval); or cleanup approval preimage mismatches the current path. | **Reject** promotion/cleanup as stale. | `stale-artifacts` / `stale-evidence` | Refresh provenance, remeasure evidence on the current snapshot and re-obtain approval; do not reuse old pass. |
| **ED-R3 — omitted obligations** | Promotion plan omits mandatory durable obligations: no ready spec/AC/tests, no license/dependency check for copied fixture, no #39 implementation receipt/review path, or omits a mandatory risk-control obligation for `sensitive_data: present`. | **Reject** plan as incomplete. | `omitted-obligations` | Complete obligations/AC/safeguards/tests/license/dependency checks and durable workflow, or record an explicitly authorized exception with named human owner/scope (as allowed by #39 rules); no silent omission. |
| **ED-R4 — unresolved critical risk** | Risk overlay has `sensitive_data: present` safeguard unresolved, or `destructive_operations: unknown` with no question/restriction and no named **Risk acceptance**, while the plan promotes to production behavior. | **Reject** promotion. | `unresolved-critical-risk` | Resolve or restrict the risk, keep unknown visible; if accepted, record named human owner, exact scope and bounded Risk acceptance; otherwise stay exploratory/inconclusive. |
| **ED-R5a — destructive cleanup, missing approval** | `discard` record has no separate cleanup approval, but cleanup deletes prototype files, temp dir and evidence note containing rejected findings. | **Reject** cleanup; findings must be preserved. | `destructive-cleanup` / `lost-rejected-finding` | Preserve rejected findings/evidence; obtain separate explicit cleanup Approval naming exact paths and preimage; delete only approved paths. |
| **ED-R5b — destructive cleanup, stale/out-of-scope approval** | Cleanup approval covers exact path `T`, but `T` changed after approval (preimage stale) or cleanup also deletes path `U` outside the approved list. | **Reject** cleanup. | `destructive-cleanup` | Re-obtain fresh approval on the current preimage for exact paths; remove out-of-scope paths from the action; leave unapproved resources in place. |
| **ED-R6 — lost rejected finding / duplicate store (supporting)** | Promotion record drops the rejected alternative finding, or creates a separate disposition tracker/state machine instead of recording in existing evidence/spec artifacts. | **Reject** record. | `lost-rejected-finding` / `duplicate-lifecycle-store` | Preserve rejected findings with provenance and record disposition/plan in existing evidence/spec workflow only. |

## Durable gates still apply and no production mutation — proof

- **Rule proof (ED-4):** the promotion plan explicitly routes through an
  existing ready spec, `write-implementation-prompt` →
  `implement-from-prompt`, review/evidence, #39 **Implementation receipt** and
  the repository gates. Promotion Approval authorizes the durable slice; it does
  not substitute for or waive gates, review or merge authority. Any gate change
  would separately follow #52 lifecycle/coherent-change-set rules.
- **No production mutation:** the only changes in this slice are the three
  declared documentation/spec files; there is no executable code, skill, engine,
  lifecycle store, runtime dependency, policy/CI/config change, branch push,
  merge, tag or cleanup action. The prototype artifacts in the fixtures are
  hypothetical inputs, not repository production resources.
- **Independent gate commands** (run locally on Node `v24.22.3` against this
  worktree; no model/network/paid call):

```sh
$ node scripts/check-evidence.mjs
6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store /Users/wendell/.local/share/opencode/evals/runs
# exit 0

$ node --test scripts/lib/*.test.mjs
ℹ tests 370
ℹ pass 370
ℹ fail 0
# exit 0

$ node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0171-exploration-disposition.md --base HEAD~1
ok /Users/wendell/code/personal/public/peritia/.lane/trees/SPEC-0171-exploration-disposition/docs/specs/active/SPEC-0171-exploration-disposition.md — contract holds
# exit 0
$ git diff --name-only HEAD~1...HEAD
docs/analysis/exploration/disposition.md
docs/evals/exploration-disposition.md
docs/specs/active/SPEC-0171-exploration-disposition.md
```

## Commands, inputs and observed results

| Check | Input | Observed result |
| --- | --- | --- |
| Evidence audit | `node scripts/check-evidence.mjs` | `6 documents, 0 errors, 0 warnings`; exit 0. No new run dir/citation added; this eval page is not a run citation. |
| Lib tests | `node --test scripts/lib/*.test.mjs` | `tests 370`, `pass 370`, `fail 0`; exit 0. Existing deterministic tests unchanged. |
| Spec contract | `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0171-exploration-disposition.md` (no base) | `ok ... — contract holds`; exit 0. |
| Scope proof | `git diff --name-only --diff-filter=ACMR` after commit | Exact three declared files: `docs/analysis/exploration/disposition.md`, `docs/evals/exploration-disposition.md`, `docs/specs/active/SPEC-0171-exploration-disposition.md`. |
| Fixture walkthrough | ED-1–ED-4, ED-R1–R5b, ED-R6 paper records above | All four positive dispositions accepted by rule check; all required rejection cases rejected. Not executed code; no model/human trial. |

## Limits, unknowns and negative findings

- **Paper fixtures only.** No live agent, reviewer, human maintainer or model was
  tested on these records; whether real dispositions omit fields, misjudge
  promotion readiness, or preserve findings in practice is `unknown`/not
  measured. Measuring behavior needs an authorized pilot with pinned
  execution/grading identity and a budget; none was run here.
- **No enforcement.** This slice adds no validator or gate; it is guidance and
  evidence only. An agent or reviewer can still miss a rule or mislabel a
  disposition; enforcement or verifier work is out of scope (#95 deferred).
- **Proportionality is judgement-based.** Gap-inventory depth, criticality of a
  risk and adequacy of "current evidence" are human judgement calls; the
  fixtures fix expected outcomes for their stated inputs only and do not
  quantify burden, time or false-positive/false-negative rates.
- **No duplicate store by construction.** Reusing existing evidence/spec docs
  keeps one source of truth, but real adoption depends on maintainers linking
  records; link drift/staleness detection remains manual and unmeasured.
- **No paid/model run.** No run directory exists to cite; no model, network,
  paid draw, tag, merge or production access occurred. Existing #39/#52
  behavior and historical evidence are unchanged.
