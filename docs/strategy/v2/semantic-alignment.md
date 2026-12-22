# Proposed semantic alignment with a shared delivery model

Status: proposed next planning slice; not an accepted ADR, active horizon, shipped integration or public contract change. Peritia remains independently usable. APSD is the proposed common delivery vocabulary; consumers need not install it.

## Motivation and current baseline

Peritia already has a substantial domain model. Preserve the evidence receipt, subject, observation, predicate result, execution/grading identity, protected handover, review packet, finding, verdict and gate distinctions in the [glossary](../../glossary.md). The pure typed eligibility kernel (src/capabilities/evidence/eligibility.ts) checks caller-supplied trust, subject, policy and inputs after structure; the native enforcement boundary supplies independent current observations. Never collapse these into a generic pass.

The [roadmap](../../roadmap.md) and [architecture](../../architecture.md) document V2.32.0 / SPEC-0223–0225 portable bundles, assurance and review-ready projections, and a bounded external-side consumer round-trip. Reuse those deliverables; no live independent consumer or APSD conformance is established by them. The V2.32 horizon is closed; the successor requires the existing human policy commit.

## Target bounded context

Peritia owns reusable capability realizations, verification and evidence production. It may assess evidence and propose decisions; a caller owns contextual policy and consequential transition authority. A shared delivery language connects capability definitions, pathway invocations, intent, observations/evidence, obligations and decisions. The project does not become an orchestrator or a mandatory knowledge service.

| Native term | Candidate shared semantic role | Proposed disposition |
|---|---|---|
| Engineering capability / skill | Capability / capability realization | Distinguish definition from one implementation; retain skill names |
| Bootstrap capability / provider | Scoped requirement or ability / provider realization | Resolve contextual ambiguity; do not collapse readiness into product capabilities |
| Subject | StateSnapshot or artifact reference | Preserve tree/base, dirty state, digest domains |
| Observation / predicate result | Observation / VerificationResult or assessment | Preserve method, unknown/error/not applicable; no forced boolean |
| Evidence receipt | EvidenceRecord plus invocation/result references | Retain richer producer, execution/grading and eligibility semantics; avoid second evidence model |
| ReviewPacket | Assessment input/context | Keep immutable binding; not evidence of verdict |
| AcceptanceCriterion | AcceptanceCriterion; may motivate obligation | Positional IDs remain scoped to spec digest; never silently upgrade to stable obligation |
| ReviewFinding | Finding | Stable identity where justified, scope/severity/evidence and resolution history |
| ReviewVerdict | Assessment or DecisionRecord depending on role | Semantic judgment, not merge authorization |
| Gate / ReviewGateDecision | GateAssessment | Keep native outcomes and enforcement separate |
| Review exception | Scoped exception / possible waiver | Requires existing authority; not satisfied evidence |
| Experiment contract / disposition | ExperimentDefinition / ExperimentConclusion | Distinguish execution from hypothesis acceptance |
| Evaluation record | CapabilityEvaluation | Keep execution/grading identities and derived grading lineage |

Mappings are hypotheses requiring source and fixture validation. A native concept may realize several roles in one record; do not mechanically rename types or force a common physical store. Extend shared vocabulary when native semantics are stronger. Activation profiles are not product profiles or risk tiers.

## Proposed vertical slices and acceptance

1. Under #106/#121, refresh source/contract inventory against current main, freeze native receipts and review fixtures; record logical ID, revision, provenance, invariants, native semantics, mapping classification and migration decision. Replay existing negative controls first.
2. Under #119, compare the delivered export/projection with the minimal shared identity, reference and evidence contract. Preserve native payload, digest canonicalization, producer trust, unknowns and errors. Use additive projection or compatible reader where necessary; evaluate generated bindings only after real independent use. No new export engine, no duplicate schemas with divergent meaning.
3. Under #105/#102, execute one real delegated change with native evidence and a consumer. Compare direct native exchange and aligned exchange; after a relevant edit, reject stale evidence, preserve unaffected evidence only when input closure is established, and require fresh independent assessment. No weakening of caller authority, check scope or existing gate.
4. Under #121/#54/#41, remodel the smallest verified domain slice: use consistent names for equivalent semantics, decompose genuinely conflated roles, retain local concepts. Keep pure typed modules and compatibility barrels. Link specification/change/snapshot/invocation/evidence/finding/assessment with stable, revision-scoped refs. Prefer read-only traversal over existing project artifacts; no new graph store.
5. Under #65/#102, assess native vs aligned records for semantic parity, duplicated rules/mappings, interpretation errors, change effort, setup overhead, query accuracy and cost. Existing behavior/eval protocol remains the owner. No paid draw without approval.

Required tests: native contract regression and byte compatibility where promised; equivalent and non-equivalent mapping cases; unknown applicability; wrong subject/spec/policy; unsupported or lossy mappings; duplicate/dangling refs; stale/forged/missing/contradictory evidence; preservation of derived grading identity and protected handover; read-only query cannot authorize writes. Record exact revisions and independent expected results. Do not claim conformance from schema validation alone.

## Backlog and horizon proposal

| Existing issue | Proposed refinement | Sequence |
|---|---|---|
| #83 | Add semantic coherence and traversability as cross-cutting outcomes; keep portfolio structure | Planning spine |
| #106, #121 | Native entity audit, candidate glossary crosswalk and one compatible typed remodeling slice | First |
| #119 | Reuse V2.32 shipped export; add only necessary portable identity/relationships and consumer fixture | After audit |
| #105, #102 | Real independent consumer handover and negative controls | After mapping |
| #54, #41 | Obligation authority and read-only linked work/evidence graph | After real records |
| #65 | Shared benchmark with direct vs aligned semantics and native vs typed queries | Early protocol, later runs |
| #40, #92, #95 | Intent and experiment semantics only where the first slice or contrasting scenario needs them | Conditional |
| #129–132 | Retain existing evaluation work; no evaluation-runner redesign for semantic alignment | Independent/conditional |

GitHub capability milestones remain planning groups (not dispatch permission): #106/#121/#119 in native milestone ID 11; #105 in ID 9; #102/#65 in ID 6; #54 in ID 10; #41 in ID 15. Reuse these assignments; proposed next release horizon is a bounded semantic alignment/real handover slice, not a new portfolio milestone. Do not activate any horizon or change existing policy here. Future scope requires normal groomed specs, explicit human approval and review.

Non-goals: wholesale rename, a second evidence kernel, mandatory APSD runtime dependency, cross-project central database, replacement of native formats, broad capability expansion, or rewriting historical artifacts. A negative comparison is a valid reason to retain native terminology.
