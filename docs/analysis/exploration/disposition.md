# Exploration disposition and explicit promotion protocol (SPEC-0171 / #94)

Status: model-free design contract for `V2.18.0`. This document defines the
**Exploration disposition** protocol for exploratory artifacts. It composes
existing receipts, gate-evolution controls and the existing spec workflow; it
adds no skill, executable, validator, schema framework, duplicate lifecycle store
or authority. The accepted glossary terms **Exploratory activity**,
**Exploration disposition**, **Implementation receipt**, **Approval**,
**Evidence receipt**, **Risk overlay**, **Risk acceptance** and **Readiness**
keep their glossary meanings.

## Purpose and boundary

Exploratory work produces code, fixtures, contracts, temporary resources and
learning. Existing is not shipping: a prototype never becomes a production asset
by existing, and a disposition is not cleanup or merge permission.

This protocol defines:

- the four dispositions — `discard`, `iterate`, `retain evidence`, `promote` —
  and the fields every disposition record carries;
- separation of reusable knowledge, fixtures, contracts, code and temporary
  resources, each with its own disposition;
- reuse of #39 implementation contracts/receipts (`SPEC-0144`/`SPEC-0145`) and
  #52 gate lifecycle and risk controls (`docs/analysis/gates/gate-evolution.md`)
  plus the existing spec/evidence workflow, with no duplicate lifecycle store;
- a proportionate promotion-gap inventory over debt, dependencies, licenses,
  security, missing tests, assumptions and operational gaps;
- explicit human authorization, durable readiness and a rewrite path for
  promotion;
- preservation of rejected findings and evidence-only retention;
- approved-path-only cleanup with explicit destructive-cleanup rejection;
- an actionable minimal promotion plan linked to original evidence and the
  existing spec workflow;
- negative/rejection rules and the distinction between readiness to explore and
  readiness to ship.

This is guidance and a decision record format, not enforcement. Existing
repository policy, human authority, security rules, gates and mandatory
safeguards remain in force; disposable status never waives them.

## The four dispositions

A disposition is recorded once at the end of an exploratory stop (or when the
work turns durable), inline or in the existing brief/findings/evidence artifact.
Every record carries all five required fields: **scope**, **owner**,
**rationale**, **provenance** and **authority**.

| Field | Required content |
| --- | --- |
| **Scope** | Exact bounded artifacts, paths, resources, data and systems covered (repo-relative exact paths where files are involved), what is explicitly excluded, and whether a durable target is in scope. |
| **Owner** | Named human decision owner for this disposition. Missing owner means the disposition is not accepted. |
| **Rationale** | Why this disposition follows from the observations: what was learned, what failed or remained unknown, and why not another choice. |
| **Provenance** | Artifact/evidence references and digests (commit or snapshot, findings/brief, `Evidence receipt`s, #39 `Implementation receipt` where one exists, dates) sufficient to find the original material later. |
| **Authority** | Applicable permission and its bounds: named human approver, exact scope, freshness/expiry where relevant. For promotion this is the explicit promotion **Approval**; for cleanup it is the separate cleanup approval on named paths. An assistant, model or inference never creates authority. |

| Disposition | Meaning | Required authority and preservation | Forbidden |
| --- | --- | --- | --- |
| **discard** | The exploratory artifact will not be kept or continued. | Bounded-exploration permission only; **rejected findings, negative observations and rationale are retained** in the existing evidence/findings location with provenance before any removal. Deletion of files still needs the separate approved-path cleanup rule below. | Silent deletion of findings/evidence; treating discard as cleanup permission; implicit promotion of anything learned. |
| **iterate** | Another bounded probe or revision is warranted. | Permission for the next bounded probe with recorded question/scope/criteria/budget/stop rule; prior findings and negative observations stay preserved. | Open-ended iteration without budget/stop rule; carrying unresolved critical risk or unapproved side effects into the next probe. |
| **retain evidence** | Only the learning/evidence is kept; the code/fixtures/temporary resources are not promoted. | Bounded retention in the existing evidence/brief location with digests/provenance and explicit unknowns. Evidence-only retention never requires prototype code to survive. | Presenting retained exploratory evidence as durable proof of behavior or production readiness; deleting rejected findings. |
| **promote** | A slice becomes a candidate for durable work through the existing spec workflow. | Explicit human promotion **Approval** (named owner, exact promotion scope/digest, freshness) plus a durable readiness assessment and a minimal promotion plan; rejected findings preserved; durable gates still apply. | Automatic promotion, implicit merge, production access/write, adopting prototype code without durable verification, or creating a competitor lifecycle store. |

Mixed or per-category outcomes are allowed: a discard of prototype code can
retain knowledge, and one artifact can be `promote` while its temporary
resources are `discard`. Record each category separately rather than forcing one
blanket outcome.

## Separate reusable artifact categories

Do not treat "the prototype" as one object. Classify what exists and give each
category its own decision, provenance and disposition.

| Category | Examples | Retention question | Promotion handling |
| --- | --- | --- | --- |
| **Knowledge** | Findings, negative results, feasibility facts, usability observations, decisions | Retain in the existing findings/evidence doc with provenance and unknowns; rejected findings stay visible. | Enters the durable spec/ADR only through the existing workflow; no automatic decision record. |
| **Fixtures** | Sample inputs, synthetic data, captured shapes, test vectors | Retain only if useful evidence or a durable test input; check provenance and sensitive data first. | Must meet durable test/data rules (licensing, sensitive-data removal, determinism); may be rewritten for the durable suite. |
| **Contracts** | Prototype type shapes, API sketches, schemas, prompt/contract sketches | Retain as learning; treat as draft, not authority. | Re-expressed through the existing spec/contract machinery (`SpecContract`/`ImplementationContract` when applicable); never becomes policy by existing. |
| **Code** | Prototype/PoC/spike source, scripts, notebooks | Retain, archive or discard by scope; findings preserved regardless. | May be **rewritten** rather than adopted (see rewrite path); durable code goes through ready spec, prompt, review and gates. |
| **Temporary resources** | Branches, worktrees, temp dirs, local services, throwaway credentials/buckets, generated files | Cleanup only on explicitly approved exact paths/resources; credentials revoked within authorized scope. | Not promoted; production resources require separate authorization and provisioning, never inherited from exploration. |

## Reuse of existing receipts, gate controls and spec workflow

No second lifecycle store is introduced. The existing artifacts remain the
record:

| Protocol need | Existing mechanism reused | Boundary preserved |
| --- | --- | --- |
| Disposition record and findings | The exploratory brief/findings note from [`routing.md`](routing.md), existing `docs/analysis/**` or `docs/evals/**` evidence pages, and the spec's Results | Recorded where the evidence already lives; no new tracker, database, status field or duplicated state machine. |
| Promotion target and obligations | `groom-backlog` → ready spec in `docs/specs/active/` with exact `files:`, Acceptance Criteria, obligations and tests; `write-implementation-prompt` → `implement-from-prompt` | Promotion links to a real durable spec/task; no parallel promotion workflow and no automatic status change. |
| Implementation evidence | #39 implementation contract and **Implementation receipt** (`SPEC-0144`/`SPEC-0145`, `docs/evals/implementation-contracts.md`, `docs/evals/implementation-receipts.md`): spec/prompt/contract/subject digests, exact changed files, trusted test outcomes, explicit exceptions with human authority | Reused as-is; no receipt contract change. A receipt binds the durable implementation, never a prototype. |
| Gate changes | #52 gate lifecycle (`proposed` → `observing`/`advisory` → `enforced` → `retired`) and risk override (`docs/analysis/gates/gate-evolution.md`) | Any new or changed gate needed by a promotion is a separate coherent change set with evidence and explicit approval; #52 controls are not rewritten. |
| Risk controls | #52 risk override rules: bounded scope, reason, named human authority, compensating control, expiry, follow-up; never blanket/permanent/implicit; never bypasses mandatory security/release controls; silence is not consent | Reused for promotion exceptions or time-boxed carve-outs; unknown risk is never `absent`. |
| Approval and cleanup | Glossary **Approval** (exact plan digest, allowed scope, freshness) and **Apply receipt** / bounded apply (`Preimage` mismatch refuses as stale) | Disposition grants neither cleanup nor apply authority; cleanup uses a separate approval over exact paths. |
| Evidence claims | [`docs/evals/evaluation-protocol.md`](../../evals/evaluation-protocol.md) layers `E0`–`E4`, identity, negative/inconclusive retention and human promotion gate | Claim layer must match evidence; design/model-free evidence is not behavioral or outcome proof. |

If a promotion requires a gate change, lifecycle state, baseline or override,
that state is recorded in the existing #52 evidence/change set — not copied into
a disposition store.

## Proportional promotion-gap inventory

Exploration does not require a production checklist before acting. When
promotion is considered, inventory the gaps that promotion would inherit,
proportionately to the promotion scope: a small reversible docs/config slice
needs fewer checks than new persistent behavior, external consumers, sensitive
data or destructive operations. Record what applies, what was checked, and
`unknown` when evidence is absent.

| Gap area | Question for promotion | Lightweight slice | Broader or higher-risk slice | Unknown handling |
| --- | --- | --- | --- | --- |
| **Debt** | Does the prototype leave shortcuts, dead code, loose types or TODOs? | List and remove/avoid before durable delivery. | Record debt items with owner/follow-up or rewrite plan. | Unresolved debt that affects behavior is a blocker; cosmetic debt may be follow-up with owner. |
| **Dependencies** | Are new runtime/test dependencies needed, pinned and maintained? | Confirm none or state the one added. | Justify each dependency, pin, check maintenance/security, boundary/architecture impact. | Unknown dependency risk blocks promotion until checked. |
| **Licenses** | Is copied code/data/fixture provenance and license compatible? | Confirm origin of copied snippets/fixtures. | Verify license compatibility and attribution for all reused assets/data. | Unknown provenance blocks promotion of that artifact. |
| **Security** | Are risk overlays (`sensitive_data`, `destructive_operations`, `external_consumers`), secrets, auth and injection surfaces addressed? | Tri-state overlay evaluated; no secrets/real data. | Threat/safeguard review, authorization checks, secret handling, destructive-operation limits. | Missing risk answer is `unknown`, never `absent`; critical unknown blocks promotion. |
| **Missing tests** | What evidence shows the durable behavior holds? | At least the tests the spec/task profile requires; docs-only/spike exceptions only with human authority as in #39. | Real failure-path tests, regression guards, boundary checks and reproducible evidence. | Missing required test evidence blocks promotion or requires an explicit authorized exception. |
| **Assumptions** | Which assumptions/hypotheses are unconfirmed and what happens if false? | List assumptions and keep unknowns visible. | Validate material assumptions or record **Risk acceptance** with named owner and scope. | Unresolved critical assumption is a blocker; never promoted as fact. |
| **Operational gaps** | What runbooks, rollback, observability, migration/cleanup, limits and support are needed? | State rollback and operational impact. | Document runbook/monitoring/migration/rollback and ownership. | Unknown operational impact for destructive/external effects blocks promotion. |

Inventory depth is proportional, not a mandatory pre-exploration gate. A gap may
be closed, explicitly accepted as a **Risk acceptance** by a named human owner
within a declared scope, or marked unresolved (which blocks readiness where it is
critical).

## Promotion: explicit authorization, durable readiness and rewrite path

Promotion is a human decision followed by the existing durable workflow, not an
automatic transition.

1. **Explicit human authorization.** Record an **Approval** naming the human
   owner/approver, the exact promotion scope (artifacts and durable target
   paths), the evidence/plan digest it applies to, and freshness/expiry bounds.
   Authorization for exploratory access is not promotion authority; silence,
   a green gate or an assistant recommendation is not consent.
2. **Durable readiness assessment.** Reuse the existing readiness notion: every
   applicable durable requirement and mandatory safeguard is established with
   current evidence; the spec/AC and obligations are complete; risk overlays are
   answered (unknown not absent); no unresolved critical risk or blocking
   question remains; gap inventory items are closed or explicitly accepted; and
   required tests/evidence exist. Readiness is still not execution or merge
   authorization.
3. **Rewrite rather than adopt.** Prototype code is evidence-bearing input, not
   a production asset. Promotion may rewrite the slice cleanly to durable
   requirements, tests and architecture instead of adopting prototype code
   unchanged; either choice is stated in the plan and the adopted/rewritten code
   enters through the durable spec/prompt.
4. **Durable workflow and gates still apply.** Use `groom-backlog` (spec/AC/AC
   obligations, exact `files:`), `write-implementation-prompt` →
   `implement-from-prompt`, review/verification, tests and evidence. #39
   **Implementation receipt** binds the durable diff and trusted test outcomes;
   any gate change follows #52; repo gates (`lint`, `selftest`, `spec-check`,
   evidence audit) and required review/merge authority remain mandatory. No
   implicit merge, no production access or write, no tag/release from a
   disposition.
5. **Record provenance link.** The durable spec/task or Results references the
   disposition record and original evidence (brief/findings, receipts) so
   intent continuity and rejected findings survive handoff.

### Minimal promotion plan (record shape)

Keep the plan minimal but actionable and linked to existing workflow; it may live
in the spec/task or the disposition record it references, not in a new store.

| Plan field | Content |
| --- | --- |
| **Promotion scope** | Exact durable slice and target paths; what stays exploratory and is excluded. |
| **Authorization** | Named human approver, approval scope/digest, freshness/expiry. |
| **Original evidence** | Links/digests to brief/findings, observations, negative/rejected findings, #39 receipt if any, and unknowns. |
| **Durable route** | Existing spec/task link (ready spec + AC/obligations), prompt path, review/evidence path; rewrite-vs-adopt decision and reason. |
| **Artifact decisions** | Per-category disposition (knowledge, fixtures, contracts, code, temporary resources) with owner and provenance. |
| **Gap inventory** | Debt/dependencies/licenses/security/missing tests/assumptions/operational gaps with closure action, `unknown`, or named **Risk acceptance**. |
| **Obligations and gates** | Mandatory obligations, tests, risk overlays and durable gates that still apply; #52 change set/lifecycle state if a gate changes. |
| **Cleanup** | Exact approved paths/resources to remove or retain, separate cleanup approval reference, preimage/freshness, rollback and apply outcome; or "none". |
| **Follow-up** | Remaining unknowns, non-blocking items and owners. |

## Preservation of rejected findings and evidence-only retention

- Rejected findings, negative results, failed probes and inconclusive
  observations stay recorded with their rationale, provenance and affected
  scope. Promotion, discard and cleanup must not delete or silently rewrite them.
- Evidence-only retention is a valid terminal disposition: keep the learning and
  provenance in the existing evidence location without keeping prototype code or
  creating a durable asset.
- Corrections append or supersede with a new record and link rather than erasing
  the earlier finding (consistent with the evaluation protocol's history rule).
- "No finding" / "clean" is only claimed when checked; missing evidence is
  `unknown`.

## Cleanup: approved paths only and destructive-cleanup rejection

A disposition never grants cleanup permission. Cleanup is a separate bounded
action:

- Name the exact repo-relative paths/resources to remove, and what is retained;
  ensure rejected findings/evidence are preserved before any destructive step.
- Obtain separate explicit **Approval** naming the human owner, exact paths,
  and freshness/preimage for the current tree; if the preimage/digest no longer
  matches, the approval is stale and cleanup is refused.
- Delete/stop only paths and resources in the approved scope; never broader
  directories, branches, credentials or production data outside the approval.
- Record the outcome (an **Apply receipt**-style note or existing change record),
  including anything skipped or partially failed.
- Destructive cleanup is **rejected** when approval is missing, stale,
  mismatched to paths or scope, or when it would remove preserved findings or
  evidence; no cleanup is inferred from `discard` or `retain evidence`.

## Negative and rejection rules

| Rule / code | Rejected behavior | Required response |
| --- | --- | --- |
| `unauthorized-promotion` | Promotion without explicit human authorization, from the wrong owner/scope, from a model/assistant assertion, or with expired/mismatched approval. | Refuse promotion; record missing authorization and keep the artifact exploratory. |
| `stale-artifacts` / `stale-evidence` | Prototype, evidence, baseline, receipts or cleanup preimage/approval no longer match the current snapshot or were measured before relevant changes. | Refuse; refresh provenance, remeasure evidence or re-obtain approval on the current tree. |
| `omitted-obligations` | Promotion plan or durable slice omits applicable obligations, ACs, safeguards, tests, license/dependency checks or the #39 receipt/review path. | Refuse; complete the obligations or record an explicitly authorized exception (e.g. #39 spike/docs-only rules) with owner/scope. |
| `unresolved-critical-risk` | Critical risk, blocking question or unknown risk/sensitive-data/operational gap treated as absent or left unresolved for promotion. | Refuse promotion; resolve, restrict or record a bounded **Risk acceptance** by a named human owner; otherwise stay exploratory/inconclusive. |
| `destructive-cleanup` | Deleting/stopping resources without separate approval, with stale approval/preimage, or outside approved exact paths; deleting rejected findings/evidence. | Refuse cleanup; preserve evidence; obtain a fresh scoped approval or leave resources in place. |
| `automatic-promotion` | Any automatic transition, implicit merge, production access/write, tag or release from a disposition/evidence result. | Refuse; promotion is a human gate plus durable workflow. |
| `duplicate-lifecycle-store` | Creating a new state store/tracker/schema for dispositions instead of using the existing evidence/spec workflow. | Refuse; record in existing evidence/spec artifacts. |
| `lost-rejected-finding` | Discarding/promoting while dropping negative or rejected findings. | Restore/preserve findings with provenance before continuing. |

## Readiness to explore versus readiness to ship

| Question | Readiness to explore | Readiness to ship |
| --- | --- | --- |
| Established | Bounded question, scope, criteria, budget/stop rule and unknowns; applicable risk restrictions for the probe. | Every applicable durable requirement and mandatory safeguard established with current evidence; gaps closed or accepted by named owner; no unresolved critical risk. |
| Artifacts | None or one brief/findings note; disposition recorded at stop. | Existing durable spec/AC, prompt, rewritten/adopted code, tests, review/evidence and #39 receipt where applicable. |
| Authority | Permission for the bounded probe and its side effects only; cleanup needs separate approved-path approval. | Explicit promotion **Approval** plus normal merge/review authority; durable gates still apply; disposition alone authorizes nothing. |
| Allowed | Unknowns, negative findings, stopping early, `discard`/`iterate`/`retain evidence`/`promote` candidate. | No omitted obligations, unresolved critical risk, stale evidence, unauthorized promotion or unapproved destructive cleanup. |

## Change control

This protocol introduces no new skill, executable code, validator/engine,
lifecycle store, runtime dependency, policy/CI/config change or automatic
promotion/cleanup/merge. It reuses accepted glossary terms, #39
receipts/contracts, #52 gate lifecycle/risk controls, the evaluation protocol
and the existing spec workflow. Model-free fixtures and walkthrough outcomes are
recorded in [`docs/evals/exploration-disposition.md`](../../evals/exploration-disposition.md).
