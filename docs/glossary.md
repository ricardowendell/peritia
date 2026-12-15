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
