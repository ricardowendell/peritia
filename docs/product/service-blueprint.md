# Service blueprint

**Feedback loop:** observe real engineering journeys, identify friction, derive sanitized reproducible cases, compare alternatives and promote validated improvements. Start from the current agreed progression (adoption/onboarding #100 + #68 with static #101; then #101/#69/#89; #102/#42/#52; exploratory activity, portable experiment contract and disposition/promotion slices #92–#94 delivered in V2.18.0, with comparative/live evaluation #95 deferred and budget-gated); #97–#99 delivered model-free/proposal-only slices in V2.14.0, with #98 persistence/apply and #99 live comparison open/budget-gated. Preserve read-only and approval boundaries; no transcript collection or analytics platform is required for adoption.

Status: target-state design for review, not validated customer research.
See [vision](vision.md), [principles](principles.md), the canonical
[capability value sheets](../capabilities.md), the
[diagram registry](../diagrams/README.md) and the
[service-category map](#service-category-map).

![Service blueprint](../diagrams/service-blueprint.svg)

The developer is the primary beneficiary, the agent the immediate capability
consumer, and the team a beneficiary of consistent engineering outcomes.
The stages below are touchpoints, not a mandatory sequence.

| Layer | Adopt | Discover | Shape | Build | Verify | Evolve |
| --- | --- | --- | --- | --- | --- | --- |
| Customer goal | First useful result | Understand problem | Choose viable approach | Implement effectively | Trust outcome | Improve practices |
| Developer actions | Activate | Describe intent | Choose trade-offs | Delegate, feedback | Inspect, approve exceptions | Correct and learn |
| Visible evidence | Readiness | Confirmed terms, questions | Decisions, plan | Code, tests, receipts | Findings, coverage gaps | Improvement proposal |
| Agent frontstage | Select relevant capabilities | Investigate, challenge | Compare and constrain | Implement, receive feedback | Assess evidence | Identify patterns |
| Peritia backstage | Resolve prerequisites | Discovery, frontier | REASONS, readiness | Expertise, sensors | ReviewPacket, gate | Evaluation, harness improvement |
| Support | Host, CLI | Git, context | Docs, policy | Compiler, tools | CI, oracles | Evaluation lab |
| Value metric | Time to first value | Rework | Intent loss | Quality and cost | Defects, false positives | Recurrence |

Line of interaction separates developer actions/evidence from agent frontstage;
line of visibility separates frontstage from internal mechanisms; line of
internal interaction separates capability implementation from supporting systems.

## Service-category map

Service categories are presentation groupings, not installed profiles or new
engineering capabilities. Implementation **availability** is separate from
**Evidence maturity**; each category links to the per-capability claim fields
(interfaces, prerequisites, observable outcome, effect/authority,
recovery/limitations, availability, evidence maturity and provenance) in
[`docs/capabilities.md`](../capabilities.md#capability-and-skill-coverage-map),
which remains the capability authority and uses the accepted glossary terms.
The availability labels `available`, `planned` and `not available` are kept
distinct from the evidence maturity labels `current`, `historical`, `stale`,
`inconclusive` and `absent`.

| Service category | Consumer outcome | Capability claim fields | Available foundations | Availability | Evidence maturity / limitation |
| --- | --- | --- | --- | --- | --- |
| Discover | Resolve material ambiguity and preserve scoped intent | [Engineering Discovery](../capabilities.md#engineering-discovery) | `find-blind-spots`, `groom-backlog`, `record-decision`, CLI spec/decision/domain read-only operations, read-only capability discovery/doctor and activation plan | `available` for delivered skills and read-only CLI operations, read-only capability discovery/doctor/activation plan, plan-only capability profile resolver, and first-run peritia init and peritia doctor (explicit profile writer and read-only profile-scoped doctor), and explicit project-local activation apply/rollback; `planned`/`not available`: sync, installer, registry, distribution, contextual activation. | `current` deterministic protocol, contracts and fixtures; `inconclusive` behavioral or outcome benefit (no paid benchmark). |
| Engineer | Apply contextual engineering judgment and carry obligations into code | [Intent Preservation](../capabilities.md#intent-preservation-verified-specification-and-implementation), [Engineering Expertise](../capabilities.md#engineering-expertise-luminaries) | `write-implementation-prompt`, `implement-from-prompt`, CLI implementation contract/receipt, `python-luminary`, `rust-luminary` | `available` for delivered skills, contracts and read-only CLI operations, read-only capability discovery/doctor/activation plan, plan-only capability profile resolver, and first-run peritia init and peritia doctor (explicit profile writer and read-only profile-scoped doctor), and explicit project-local activation apply/rollback; `planned`/`not available`: sync, installer, registry, distribution, contextual activation. | `current` deterministic contracts and partial Python case evidence; `inconclusive` general behavior or outcome; `absent` paid evidence for the rewritten Rust corpus (declared, not measured). |
| Assure | Produce evidence-backed review, audits and early invariant feedback | [Continuous Engineering Assurance](../capabilities.md#continuous-engineering-assurance-verified-review-and-audits) | `review-code`, CLI review packet/gate, `audit-docs`, `audit-code-quality`, `experience-review`, boundary gate and sensors | `available` for delivered skills, evidence and read-only assessments, read-only capability discovery/doctor and activation plan, and first-run peritia init and peritia doctor (explicit profile writer and read-only profile-scoped doctor), and explicit project-local activation apply/rollback; `planned`/`not available`: sync, installer, registry, distribution, contextual activation. | `current` review packet/gate, audits and deterministic gates; `inconclusive` general behavior or outcome; dependency-cruiser boundary gate live from V2.13.0; continuous architecture assurance remains partial. |
| Explore | Enable valid learning and explicit disposition | [Engineering Discovery](../capabilities.md#engineering-discovery), [Intent Preservation](../capabilities.md#intent-preservation-verified-specification-and-implementation) composition | Existing discovery and implementation composition plus delivered model-free exploratory activity routing, `ExperimentContract` structural verifier with local comparison evidence, and disposition/promotion protocol fixtures (V2.18.0) | `available` for existing discovery and implementation composition and the delivered model-free exploratory activity routing, portable experiment contract structural verifier/fixtures and disposition/promotion protocol; `planned`/`not available`: comparative/live evaluation (#95, deferred and budget-gated), sync, installer, registry, distribution, contextual activation. | `current` deterministic exploratory routing, experiment-contract and disposition/promotion fixtures; `inconclusive` composition outcome; `absent` comparative/live evaluation (#95, declared and not measured). |
| Improve | Improve the project harness, environment and awareness | [Bootstrap and harness](../capabilities.md#bootstrap-and-harness-supporting-capability), [Local CLI and evaluation](../capabilities.md#local-cli-and-evaluation-supporting-capability) | `bootstrap-project-harness`, `tighten-harness`, `survey-inflight-work`, `report-project-status`, `sync-branch`, `capture-idea`, `process-inbox` | `available` for delivered skills, read-only foundations and plan-only operations, read-only capability discovery/doctor/activation plan, first-run peritia init and peritia doctor (explicit profile writer and read-only profile-scoped doctor), and explicit project-local activation apply/rollback; `planned`/`not available`: sync, installer, registry, distribution, contextual activation, later feedback promotion (#24, #65). | `current` deterministic observation/plan/read-only foundations and CLI conformance; `inconclusive` several behavioral cells; `absent` paid Rust-profile run (declared, not measured). |

Two cross-cutting layers cut across these categories without forming extra
service categories: **activation** exposes only relevant capabilities (manual
on-demand remains the baseline; first-run `peritia init` writes an explicit
project profile and read-only `peritia doctor` reports its readiness plus
additive read-only activation recovery/target status; read-only capability
discovery/doctor, activation plan, plan-only profile resolver and explicit
project-local activation apply/rollback are available with a cooperative
exclusive project lock `.peritia/activation/lock/owner.json` (live/unknown/
malformed/incompatible/unreadable refusal exit 1 zero writes; verified stale
reclaim via atomic claim/recheck/restore; plan/read-only doctor lock-free),
immediate ancestor-path/target revalidation before mutations/state writes/
compensation (no-clobber create-link; fail-closed race refusals), a bounded
durable intent journal + preimage backup before mutation, observed
verified-recovery vs `recovery-required` failure reporting over every
transaction target, prior rollback ownership preservation and idempotent
observed reconciliation of interrupted transactions via existing rollback
(process-termination vs power-loss/platform fsync limits documented; POSIX
macOS/Linux cooperative lock/revalidation scope with documented same-user
TOCTOU residual limits and no new recovery command yet); sync, installer,
registry, distribution, npm/tarball packaging, native adapters and contextual
automatic activation are `planned`/not available in #68, #69, #70, #71) and
optional
**domain extensions** can verify domain-specific
semantics (a data-engineering extension is planned in #72–#74). Host support is
claimed separately from capability availability: host priority is OpenCode ->
GitHub Copilot CLI -> Claude Code, with Codex a further documented host; in
this slice host support is documented/untested and no host trial evidence is
claimed. The [README integration table](../../README.md#integration) is the
host-support view.

[Skill inventory](../../skills.index.json) is the current technical list.
[CLI contract](../cli.md) defines actual command availability and effects.
[Evaluation coverage](../evals/coverage.md) is the evidence authority and
[architecture rules](../architecture.md) are the normative code organization
rules.

## Alternative journeys

| Activity | Typical touchpoints | Primary success |
| --- | --- | --- |
| Quick reversible edit | Build, targeted verify | Correct change with little overhead |
| Product development | Discover, shape, build, verify | Useful, maintainable result |
| Prototype / PoC | Discover, shape, build, learn | Feasibility and learning |
| Experiment | Hypothesis, protocol, execution, analysis | Valid evidence, explicit disposition |
| Architecture evolution | Discover, shape, build, verify, evolve | Preserved boundaries and obligations |
| Independent review | Verify | Actionable findings and honest confidence |
| Harness improvement | Verify, evolve | Lower recurring failure cost |

Adoption is occasional, not repeated for every task. Exploration never exempts
security, access or organizational policy. Production promotion requires an
explicit decision and applicable verification.

## Moments of truth and recovery

| Touchpoint | Desired experience | Failure / recovery | Measure |
| --- | --- | --- | --- |
| First activation | Useful result quickly | Missing prerequisite: explain, offer advisory mode | Time to first result |
| Discovery | Material blind spot identified | Repeated questions: inspect repository first, stop proportionally | Rework, material unknowns |
| Planning | Decisions survive handoff | Lost reason: reopen affected decision rather than guess | Obligation preservation |
| Implementation | Early feedback | Violation: report exact rule and smallest corrective action | Latency, corrections |
| Review | Evidence-backed findings | Stale/missing evidence: withhold enforced approval, request recollection | Defect detection, false approval |
| Experiment | Fast defensible learning | Invalid protocol: mark inconclusive, preserve evidence | Time/cost to learning |
| Upgrade | Stable consumer interfaces | Incompatibility: explain migration and rollback | Upgrade failures |
| Improvement | Lower recurring failure rate | Ineffective control: narrow or retire after authorization | Recurrence and overhead |

## Current-to-target gaps

Manual activation, a local CLI, first-run `peritia init`/`peritia doctor`
(explicit project profile write and read-only profile-scoped doctor; evidence in
[`evals/first-run.md`](../evals/first-run.md)), read-only capability
discovery/doctor, activation plan, the plan-only profile resolver and explicit
project-local activation apply/rollback (cooperative exclusive project lock
`.peritia/activation/lock/owner.json` with live/unknown/malformed/incompatible/
unreadable refusal, safe stale reclaim and own-token finally release;
immediate ancestor-path/target revalidation with no-clobber create-link and
fail-closed parent-swap/escape/appearance/drift/compensation race refusals;
bounded durable intent journal + preimage backup before mutation with
file+parent fsync/atomic rename where supported and fail-closed behavior,
schema `1.0.0` receipt, observed failure recovery over every transaction target
that reports verified restoration or `recovery-required` from actual state with
deduplicated errors, prior rollback ownership preservation, drift refusal,
idempotent observed reconciliation of interrupted transactions via existing
rollback, and additive read-only activation status in existing `peritia doctor`
without taking the lock; limits include POSIX macOS/Linux cooperative lock/
revalidation scope, no NFS/cross-user/distributed/global lock or sandbox/PKI
claim, documented same-user TOCTOU residual limits, no claimed power-loss
durability on unsupported filesystems/platforms and no new recovery command;
evidence in [`evals/activation-apply.md`](../evals/activation-apply.md),
[`evals/activation-recovery.md`](../evals/activation-recovery.md),
[`evals/activation-recovery-protocol.md`](../evals/activation-recovery-protocol.md)
and [`evals/activation-concurrency.md`](../evals/activation-concurrency.md),
runbook in
[`analysis/profiles/activation-recovery.md`](../analysis/profiles/activation-recovery.md)) exist; sync,
installer, registry, distribution, npm/tarball packaging, native adapters and
contextual automatic activation remain planned (#68, #69, #70, #71). Discovery,
spec/decision/implementation contracts
and review gates exist; integrated end-to-end outcomes still require validation
(#40, #42, #65). V2.12.0 delivered the architecture baseline/ADR-0007,
migration protocol and bounded TypeScript pilot; V2.13.0 delivered the pinned
dependency-cruiser boundary gate and the first narrow pure-kernel parser slice,
while further kernel/architecture candidates (evidence-contract/digest slices
and remaining debt edges) remain open under #91. Continuous architecture
assurance needs practical vertical slices (#52); #95 comparative/live
evaluation remains deferred and budget-gated, while model-free exploratory
routing, experiment contract and disposition/promotion slices (#92–#94) were
delivered in V2.18.0. Feedback-driven improvement remains experimental (#24).

## Validation and prioritization

Link each significant issue to an engineering need, service outcome, capability
and measurable acceptance criterion. Start with one real journey, compare the
same agent with and without the relevant capability, and report cost and
limitations. Suggested hypotheses: first useful result within five minutes;
lightweight local checks within two seconds (excluding external heavy tools);
two tested hosts; no unauthorized writes on read-only paths. These are not
benchmarks or service-level commitments.

See [value and evidence](value-and-evidence.md) for promotion rules.
