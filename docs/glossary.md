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

**Producer provenance**:
The explicit trust classification of an **Evidence receipt** or **Observation**
producer — declared, structurally validated, observed, independently verified
or optionally attested — kept separate from structural validity and producer
allowlisting; only protected caller-controlled handover can support observed or
independently-verified claims in enforced mode, and an allowlist is
compatibility configuration rather than authentication.
_Avoid_: signature, trust score, verified producer (alone), allowlist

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

**Enforcement boundary**:
The explicit caller-controlled boundary that obtains current observations of the
**Subject**, spec/policy and required checks and places them with separately
supplied caller authority before treating a **Gate** or **ReviewGateDecision**
as current authorization; pure assessment of supplied or archived facts is
distinct, and an enforcement decision still grants no merge, write or approval
authority beyond the caller's policy.
_Avoid_: gate, approval, merge authorization, signature

**AcceptanceCriterion**:
A numbered condition in a spec's Acceptance Criteria that a **ReviewFinding** or
**ReviewVerdict** must address; until REASONS adds stable identifiers its id is
positional within one spec digest.
_Avoid_: obligation, requirement (reserved for REASONS)

**Evidence eligibility**:
The caller's explicit assertion that particular evidence may support a
particular **AcceptanceCriterion**; an independent reviewer judges whether the
assertion is appropriate. Eligibility is not proof of relevance.
_Avoid_: proof of relevance, passing check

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

**Semantic support**:
An explicitly identified reviewer judgment supporting an acceptance criterion or
obligation that is not deterministic **Predicate result** evidence; it must stay
labeled as judgment, never be promoted to proof, and does not require synthetic
test evidence for subjective criteria.
_Avoid_: proof, deterministic evidence, test pass, hidden judgment

**Review exception**:
A narrow, explicitly authorized deviation from a required review condition;
unauthorized or mismatched exceptions have no effect, and an authorized
exception yields requires_approval rather than automatic allowance.
_Avoid_: waiver, override

**Effect class**:
The declared effect classification of a caller-authorized check descriptor (for
example read-only, writes-ignored or unknown) recorded by the review collector
to make side-effect assumptions explicit; it is not a sandbox and unknown is
never treated as read-only.
_Avoid_: sandbox, isolation guarantee, permission

## Bootstrap and readiness

**Capability**:
A meaningful ability needed for a scope and **ProjectActivity** in the
bootstrap/readiness context, named independently of the tool that supplies it,
such as testing, linting or documentation sensing. This term is scoped to
bootstrap/readiness; use **Engineering capability** for consumer-facing
capabilities.
_Avoid_: slot, feature, requirement, engineering capability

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


## Product capabilities and kernel

**Engineering capability**:
A reusable engineering outcome an agent or workflow can invoke through one or
more interfaces (skills, contracts, tools), independent of host harness and
distinct from the evaluation lab or skill packaging.
_Avoid_: offering, feature, service

**Service category**:
A presentation grouping of engineering capabilities by consumer job in the
service blueprint (Discover, Engineer, Assure, Explore, Improve); not a skill,
installed profile or authority boundary.
_Avoid_: capability, phase, profile

**Host**:
An agent CLI or harness that discovers and invokes skills, such as OpenCode,
GitHub Copilot CLI or Claude Code, with its own discovery roots, precedence and
opt-in behavior; host support is claimed separately from capability availability.
_Avoid_: platform, runtime, harness (when the agent host is meant)

**Evidence maturity**:
A label describing how far recorded evidence supports a published capability
claim — current, historical, stale, inconclusive or absent — kept distinct from
availability and linked to its provenance.
_Avoid_: confidence score, truth level, status

**Capability profile**:
A declarative selection and configuration of **Engineering capability**
interfaces for a project, such as a named starting profile extended with
enabled, disabled, manual or required entries, version pins and hosts; it is
distinct from bootstrap **ProjectProfile**, **Service category**, an installed
state and any authority to run or waive mandatory gates.
_Avoid_: project profile (bootstrap), service category, installed profile, permission

**Activation**:
The explicit, authorized placement of selected **Capability profile** interfaces
into project-local **Host** discovery roots; it grants visibility only, never
authority, gate waiver or global configuration change, and is distinct from
obtaining or installing the Peritia CLI or checkout.
_Avoid_: CLI install, global setup, sync, permission

**Exploratory activity**:
An activity such as prototype (value/usability), PoC (feasibility), spike
(uncertainty), experiment (hypothesis) or durable work (reliable delivery),
where activity, durability, risk and evidence rigor are independent dimensions
and mixed activities are allowed; it is distinct from bootstrap
**ProjectActivity** and is not a mandatory stage or profile, and safety or
authorization are never waived because work is disposable.
_Avoid_: lifecycle phase, mandatory stage, disposable exemption

**Exploration disposition**:
The explicit outcome of exploratory work — discard, iterate, retain evidence
or promote — with scope, owner, rationale/provenance and applicable authority;
promotion requires explicit authorization and durable readiness, preserves
rejected findings and never happens automatically or turns artifacts into
production assets.
_Avoid_: automatic promotion, merge approval, cleanup permission

## Specification and implementation

**SpecContract**:
A deterministic projection of the existing spec Markdown and frontmatter that
names the spec digest, outcome, scope, acceptance criteria, **Obligation**s,
open questions, accepted risks and applicable task profile; Markdown remains the
authoritative source and no sidecar is required.
_Avoid_: spec JSON, policy DSL, duplicated spec

**Obligation**:
A normative requirement, prohibition or constraint in a spec with a stable ID,
closed modality (`MUST`, `MUST NOT`, `SHOULD`, `SHOULD NOT`, `MAY`), source
provenance, authority and applicability, linked to acceptance criteria or
verification; it is distinct from a suggested approach.
_Avoid_: requirement (bootstrap), task, preference

**Task profile**:
The optional declared proportionality category
(`trivial`, `bug`, `feature`, `refactor`, `spike`, `data-migration`) selecting
which spec dimensions apply; absence means the minimal standard core and never
creates empty mandatory sections.
_Avoid_: project type, size estimate, ceremony level

**SpecReadinessReport**:
The deterministic result over a **SpecContract** naming blocking questions,
missing mandatory obligations, unverifiable criteria, unknown applicability and
accepted-risk gaps; readiness is not execution, merge or semantic authority.
_Avoid_: bootstrap ReadinessReport, completeness score, approval

**OpenQuestionSet**:
The recorded unresolved questions reported by spec readiness, with their
blocking relation; it is a readiness view/subset, not a competing decision
store. When a persistent `DecisionFrontier` exists later, this set is its
unresolved projection. An unresolved blocking question prevents `status: ready`
while a non-blocking question or accepted risk remains visible.
_Avoid_: DecisionFrontier, backlog, assumptions list

**Risk acceptance**:
An explicit acceptance of an identified risk by a named human owner within a
declared scope; missing owner, scope or authority leaves the risk unresolved.
_Avoid_: tolerance, known issue (unless explicitly owned)

**DecisionRecord**:
A record of a human-made decision with its question, context, selected option,
alternatives, trade-off and authority; it supersedes by new record rather than
rewriting history and is not created for reversible local choices.
_Avoid_: candidate, hypothesis, ADR (the Markdown artifact)

**DecisionFrontier**:
The fuller decision graph introduced only if persistence is justified: nodes
with question, options, blocking/dependency edges, disposition, answer or
evidence and human authority, including resolved, deferred and accepted-risk
states; its unresolved projection is an **OpenQuestionSet**, not a second store.
_Avoid_: open-questions file, mandatory per-conversation artifact

**Micro-decision**:
An atomic, independently approvable proposition (usually yes/no or small
mutually exclusive options) put to a human one at a time during discovery, with
a recommended answer, a trade-off or evidence pointer, and the exact scope and
conditions the human accepts or rejects; it is a conversation step, not a
**DecisionRecord**, **DecisionFrontier** or authority-bearing approval.
_Avoid_: questionnaire item, bundled question, implied consent

**Conversation frontier**:
The ephemeral working set of open, resolved and deferred **Micro-decision**s
and their dependencies in one discovery conversation; it is not persisted, not
an authority-bearing store, and only becomes part of a **DecisionFrontier** when
the human explicitly authorizes persistence through the existing process.
_Avoid_: working memory, persisted frontier, decision database

**Candidate**:
A proposed option or possible answer that has no decision authority until a
human accepts it; candidates may appear in specs or open questions but not as
accepted decisions or glossary terms.
_Avoid_: decision, requirement

**Hypothesis**:
A falsifiable statement that is not yet confirmed and authorizes no mandatory
obligation or decision until confirmed; hypotheses stay visible as hypotheses.
_Avoid_: assumption, fact, decision

**Glossary term**:
An accepted domain term with confirmed provenance and meaning in the glossary;
candidate vocabulary stays in working artifacts and never enters the accepted
glossary without human confirmation.
_Avoid_: dictionary, invented domain, assumption

**Exact path scope**:
A `files:` entry is one exact repo-relative file path; directories and glob
patterns must be enumerated to match the literal diff scope.
_Avoid_: subtree, glob, directory declaration

**ImplementationContract**:
A deterministic projection of a ready **SpecContract** and implementation
prompt binding spec and contract digests, stable obligation IDs and modality,
read dependencies, exact write scope, ordered steps, verification and authorized
exceptions; suggestions stay separate from mandatory work.
_Avoid_: second spec, sidecar prompt, hidden design authority

**Implementation receipt**:
An evidence-bound record of an implemented change naming spec, prompt, contract
and subject digests, exact changed files, trusted test/verification outcomes,
chronology where recorded and any authorized exception; fabricated or unknown
claims do not pass, and TDD chronology is evidence rather than a quality claim.
_Avoid_: apply receipt, self-asserted success, quality score

## Proposed shared delivery semantic alignment

See the [semantic alignment proposal](strategy/v2/semantic-alignment.md). This is planning guidance, not a change to current contracts, accepted decisions, active policy, historical milestones or implementation status. Preserve native semantics and evaluate incremental value before remodeling or introducing dependencies.
