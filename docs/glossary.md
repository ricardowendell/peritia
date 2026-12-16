# Peritia evidence vocabulary

Shared boundary language for evidence, execution and grading across Peritia's
evaluation, review and readiness contexts. It names the common vocabulary only;
each context keeps its own local model and translates at its boundary.

## Language

**Evidence receipt**:
A producer record binding one **Subject** and its **Observation** inputs to named
**Predicate result**s under a policy digest, with separate **Execution identity**
and **Grading identity**.
_Avoid_: certificate, proof, evidence bundle

**Subject**:
The specific repository tree, artifact or input state that an **Observation** or
**Evidence receipt** is about.
_Avoid_: target, source

**Observation**:
A recorded value or artifact reference with a digest, captured as input
evidence rather than as a judgement.
_Avoid_: finding, fact

**Predicate result**:
The named outcome of one check — pass, fail, unknown, error or not applicable —
without conflating certainty, severity or outcome.
_Avoid_: status, verdict

**Producer**:
The named tool or function and version that created an **Observation** or
**Evidence receipt**.
_Avoid_: checker, runner

**Execution identity**:
The inputs that determine run behaviour: model and provider revision (or
explicit unknown), harness and tool configuration, prompt and context, fixture
and skill digests, isolation contract and relevant environment.
_Avoid_: run hash, input hash

**Grading identity**:
The inputs that determine how recorded behaviour is judged: oracle and
assertion version, rubric and expected behaviour, judge configuration and
scoring policy.
_Avoid_: evaluation identity, scoring identity

**Derived grading**:
A new judgement over an unchanged **Execution identity**, made from a sufficient
immutable execution artifact and recorded as an **Evidence receipt** that names
its parent, while a changed **Execution identity** requires a fresh execution.
_Avoid_: re-score, relabel

**Gate**:
The pure decision over a required-predicate list against **Evidence receipt**s,
returning allow, deny, incomplete or requires_approval without granting
authority beyond the caller's trust policy.
_Avoid_: verdict, approval

**AcceptanceCriterion**:
A numbered condition in a spec's Acceptance Criteria that a **ReviewFinding** or
**ReviewVerdict** must address; until REASONS adds stable identifiers its id is
positional within one spec digest.
_Avoid_: obligation, requirement (reserved for REASONS)

**ReviewPacket**:
The immutable review input binding one **Subject**, spec digest, declared
scope, **AcceptanceCriterion** list, check requirements, **Evidence receipt**s
and claimed exceptions; it contains no findings or verdict.
_Avoid_: evidence packet, review bundle

**ReviewFinding**:
An interpreted review issue citing its **AcceptanceCriterion** or rule,
location, evidence and action, with severity blocking, should-fix or nit.
_Avoid_: comment, suggestion

**ReviewVerdict**:
The reviewer's semantic decision (APPROVE, REJECT or withheld) over a
**ReviewPacket** and its **ReviewFinding**s; it is not authorization to merge.
_Avoid_: approval, gate result

**ReviewGateDecision**:
The fail-closed policy result (allow, deny, incomplete or requires_approval)
over a **ReviewPacket**, findings and verdict, independent of and never
overridden by the semantic verdict.
_Avoid_: verdict, merge approval

**Review exception**:
A narrow, explicitly authorized deviation from a required review condition;
unauthorized or mismatched exceptions have no effect, and an authorized
exception yields requires_approval rather than automatic allowance.
_Avoid_: waiver, override

## Bootstrap and readiness

**Capability**:
A meaningful ability needed for a scope and **ProjectActivity**, named
independently of the tool that supplies it, such as testing, linting or
documentation sensing.
_Avoid_: slot, feature, requirement

**Provider**:
A named tool or procedure that supplies one or more **Capability** values, with
evidence of its observed presence or configuration.
_Avoid_: tool choice, plugin

**ProjectActivity**:
The immediate scoped intent for which **Requirement**s are evaluated, such as
investigating a hypothesis or implementing a vertical slice.
_Avoid_: phase, stage

**Requirement**:
A **Capability** or predicate that applies to a **ProjectActivity** and scope,
including existing binding policy.
_Avoid_: wish list, template item

**Gap**:
An applicable **Requirement** not established by the current **Observation**
and evidence.
_Avoid_: missing file, failure

**Change plan**:
A versioned deterministic proposal of bounded `preserve`, `add`, `merge`,
`defer` and `verify` operations with preconditions and verification, carrying
no authority to apply itself.
_Avoid_: patch, write list, bootstrap output

**Readiness**:
Whether a specified **ProjectActivity**'s applicable required conditions are
established by current **Observation** and evidence; it is not execution or
merge authorization.
_Avoid_: completeness, pass, approval

**ProjectProfile**:
The declared scope for planning and readiness: the immediate **ProjectActivity**,
archetype and tri-state **Risk overlay** answers, plus any existing binding
policy; missing risk answers are unknown, never absent.
_Avoid_: project type, maturity level, template selection

**Risk overlay**:
An explicit `present`, `absent` or `unknown` condition (such as sensitive data,
destructive operations or external consumers) that adds mandatory safeguards to
applicable **Requirement**s at any phase; unknown never counts as absent.
_Avoid_: risk score, severity, assumption

**RequirementSet**:
The resolved, activity-scoped **Requirement** list for a **ProjectProfile**,
separating required, recommended, deferred and not-applicable items together
with their source (base, activity, risk overlay or existing policy).
_Avoid_: checklist, template inventory

**ReadinessReport**:
The activity-scoped result over a **RequirementSet** and current evidence that
names unmet mandatory safeguards, **Gap**s, unknown-risk questions or
restrictions; ready requires every applicable required condition to be
established and is neither execution nor merge authorization.
_Avoid_: completeness score, pass, approval

**Preimage**:
The exact prior content digest of a target path or key that an operation
requires before any bounded mutation; a mismatch refuses the plan as stale.
_Avoid_: old version, snapshot

**Approval**:
Explicit caller-supplied authority identifying an exact plan digest, allowed
scope and freshness; an assistant, model or inference never creates one.
_Avoid_: consent, auto-approve

**Apply receipt**:
The recorded outcome of one authorized bounded apply: applied and skipped
operations, postimage/path verification and any partial-failure state or scoped
rollback, separate from approval and readiness.
_Avoid_: success log, mutation record
