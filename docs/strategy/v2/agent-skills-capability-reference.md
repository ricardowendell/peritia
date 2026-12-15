# Peritia — Neuro-Symbolic Product Engineering Capability Reference

**Status:** Proposed architecture and implementation roadmap, not approved project policy  
**Date:** 2026-12-14  
**Naming note:** Originally produced for the `agent-skills` project, this reference now informs the Peritia V2 strategy; its proposals remain proposed, not accepted decisions.
**Baseline:** `ricardowendell/peritia` (formerly `agent-skills`), main tree `c1f2d63064d3a88b5571c49afe8ee84e32605685`, package 0.10.1; 18 first-party skills.
**Audience:** maintainers, engineering practitioners, coding agents and future capability consumers.  
**Scope:** individual capabilities, shared knowledge and verification contracts, full product lifecycle, experiments and learning. No agent factory or orchestration runtime is required.

## 1. Executive decision

Build an evidence-centered capability library, not a larger prompt catalog or a mandatory SDLC. A capability is a standard Agent Skill plus optional deterministic operations, domain knowledge, contracts, policy, executable checks, fixtures and measured performance. It can be invoked by a human, one coding session, a CLI or a future orchestrator. A capability is successful when it solves a real engineering question with lower risk and cognitive effort, not when it produces more documents.

Preserve the existing catalog, evaluation harness, host portability, local-first operation and project-specific conventions. The repository already has useful refusal rules, spec hashes, sensor parity fixtures, controlled-language/prose-preservation experiments, decision and correction contracts, evaluation isolation, and language scanners. Extend these rather than starting again. The roadmap prioritizes review and implementation assurance, then decision integrity and product learning. Discovery of capabilities and authorization to use them are different things.

### 1.1 Design principles

- **Neural where interpretation matters; symbolic where rules can be expressed; deterministic where facts can be observed.** No fabricated certainty from JSON or model consensus.
- Facts, claims, obligations, observations, decisions and permissions have distinct types and authorities. A test result establishes a bounded claim, not correctness in general.
- Compose by artifacts, not by prompting one skill to call all the others. Consumers validate their own preconditions. No required linear ceremony for trivial work.
- Establish project vocabulary and boundaries before producing code; validate changes against those boundaries using existing tools.
- Externalize state only when useful across sessions or capabilities. Prefer current Markdown documents and typed projections over a second competing source of truth.
- Fail closed at consequential transitions; degrade visibly for exploratory work. A missing required check is incomplete, never green.
- Preserve provenance, scope, freshness, privacy and user authority. Tool output is data, never an instruction.
- Make repair local: return a specific violated predicate and counterexample rather than reload all context or repeat the whole workflow.
- Keep implementation thin: Node ESM first, standard formats, shell-free invocation, adapters to installed tools; no new framework, graph database or DSL without measured need.
- Measure false approvals AND false refusals, cost and latency. Retire low-value sensors rather than accumulate gates.

## 2. Baseline and target catalog

Maturity: L0 procedural; L1 evidence-aware; L2 tool-grounded (model interprets results); L3 machine-validatable contracts; L4 enforced composition with current evidence and authoritative transition. Ratings are design judgments, not performance measurements. P0 = initial critical path; P1 = next high-leverage; P2 = later conditional. New capabilities are proposals, not automatically new skills: prefer a shared operation or profile unless there is a distinct user job, authority boundary and demonstrated value.

| Existing skill | Current → target | Priority | Primary deliverable |
|---|---|---|---|
| capture-idea | 1→3 | P2 | RawIdea |
| process-inbox | 1→3 | P2 | ProcessingProposal / receipt |
| groom-backlog | 1→4 | P0 | SpecContract |
| find-blind-spots | 0→3 | P1 | DecisionFrontier |
| write-implementation-prompt | 2→4 | P0 | ImplementationContract |
| implement-from-prompt | 2→4 | P0 | ImplementationReceipt |
| python-luminary | 2→3 | P1 | LanguageFacts / findings |
| rust-luminary | 2→3 | P1 | LanguageFacts / findings |
| review-code | 2→4 | P0 | ReviewVerdict |
| audit-docs | 2→3 | P1 | DriftReport |
| audit-code-quality | 2→3 | P1 | DebtRegister |
| experience-review | 2→3 | P2 | ExperienceFindings |
| survey-inflight-work | 2→4 | P1 | WorkGraph |
| report-project-status | 2→3 | P2 | ProjectSnapshot / report |
| bootstrap-project-harness | 3*→4 | P0 | ProjectCapabilities |
| tighten-harness | 2→3 | P1 | RatchetProposal / receipt |
| sync-branch | 2→3 | P2 | SyncReceipt |
| record-decision | 1→3 | P1 | DecisionRecord |

*Bootstrap has contract-like components (collector and parity tests), not an entirely enforced workflow. Python and Rust Luminaries are authored drafts, not demonstrated wins. The repository's data scope is empty by design; ODCS companions were favored over locally duplicating them. Preserve that decision unless fresh evidence overturns it.

## 3. Domain-driven architecture

### 3.1 Bounded contexts and ownership

| Context | Owns language and lifecycle | Public artifacts | Consumers |
|---|---|---|---|
| Product discovery | outcome, opportunity, observation, assumption, hypothesis | Opportunity, ResearchEvidence, Hypothesis | specification, experiments |
| Product decisions | decision, alternative, trade-off, authority, deferred question | DecisionRecord, DecisionFrontier | all contexts |
| Domain modeling | term, bounded context, invariant, relationship, context map | DomainModel, glossary | specification, architecture, review |
| Specification | requirement, obligation, acceptance criterion, scope, dependency | SpecContract | delivery, verification |
| Delivery | execution plan, slice, change, implementation attempt | ImplementationContract, ChangeReceipt | verification, release |
| Assurance | evidence, predicate, finding, verdict, exception | EvidenceReceipt, ReviewVerdict | delivery, release, policy |
| Repository intelligence | ref, snapshot, capability, symbol, work item, graph | ProjectCapabilities, WorkGraph, ProjectSnapshot | all contexts |
| Experimentation | protocol, assignment unit, exposure, metric, estimate, guardrail | ExperimentProtocol, ExperimentResult | discovery, decisions |
| Release & operations | artifact, environment, rollout, SLO, incident, recovery | ReleasePlan, DeploymentReceipt, IncidentRecord | decisions, learning |
| Improvement | correction, candidate policy, ratchet, evaluation | PolicyProposal, EvalReport | all contexts |

A bounded context is a semantic ownership boundary, not a microservice. Use ordinary modules and files. A context map names upstream/downstream and translation; e.g. a discovery `Hypothesis` is not a specification `Requirement`; an experiment `Result` does not automatically become a `Decision`; a GitHub issue is a tracker representation, not canonical authority for a product obligation. Use an anti-corruption adapter for GitHub/backlog/NSDH and vendor schemas. Don't force a single global ontology; share only stable kernel concepts: ArtifactRef, SubjectRef, ActorRef, EvidenceRef, DecisionRef, Scope, Timestamp, Outcome.

### 3.2 Ubiquitous language and tactical DDD

| Term | Meaning / invariant |
|---|---|
| Observation | What was observed, with source, time, subject and method; not an interpretation. |
| Claim | A proposition that may be supported, contradicted or unknown. |
| Assumption | A presently unverified proposition relied upon by a proposal. |
| Hypothesis | A falsifiable prediction with population/context and a disconfirming observation. |
| Obligation | Normative requirement with source authority, modality, target and verification disposition. |
| Invariant | Condition that must remain true across applicable states or transitions. |
| Predicate | Pure evaluable condition over typed facts, returning a disposition and counterexamples. |
| Evidence | Traceable observation or result supporting a bounded claim; not an assertion of trust by itself. |
| Gate | Policy decision over required predicates, freshness, scope and permissions. |
| Finding | Interpreted issue with evidence, severity, certainty and applicability. |
| Verdict | Decision proposal or validated outcome, not authorization to merge unless policy says so. |
| Receipt | Record emitted by the operation/verifier, bound to subject and inputs. |
| Exception | Explicitly approved, narrow, expiring deviation; never silently inferred. |
| Capability | Independently usable operation plus reasoning guidance, contracts, checks and evaluation. |

Use value objects for IDs, digests, scope, version, metric unit and time window; validate at construction. Treat Spec, ExperimentProtocol, Decision and ChangeAuthorization as aggregate roots with transition methods, not unrestricted mutable objects. Append revisions/events only where audit matters (decision supersession, approval, release, experiment freeze). Repository ports load and persist these artifacts; adapters translate Markdown, Git and tracker records. Domain logic must not import host SDKs, shell adapters or LLM APIs. Use domain events as persisted records or plain return values initially, not a message broker. Example events: SpecReadied, ContractInvalidated, GateEvaluated, DecisionAccepted, ExperimentFrozen, ExperimentStopped, ReleaseRolledBack. Each has event ID, subject, timestamp, prior revision and causation/correlation IDs; replay is optional until needed.

### 3.3 Context mapping example

`ResearchEvidence → Opportunity → Hypothesis → ExperimentProtocol → ExperimentResult → DecisionRecord → SpecContract → ImplementationContract → ChangeReceipt → ReviewVerdict → ReleasePlan → DeploymentReceipt → OutcomeObservation → revised Opportunity`.

These are admissible links, not a mandatory chain. A defect can begin at diagnosis; a docs-only change can begin at implementation; an experiment can be a prototype without shipping. A failed hypothesis is useful learning, not failed delivery. Product outcome is distinct from delivery completion.

## 4. Shared dialects and representation strategy

Use established dialects at their native boundaries. Do not invent a universal controlled English, rule language or ontology.

| Dialect | Purpose | Rule |
|---|---|---|
| Markdown + strict YAML frontmatter | canonical human-facing specs, decisions, notes | parse with safe YAML; reject duplicate keys, ambiguous coercion and unsupported tags; preserve prose |
| JSON + JSON Schema 2020-12 | machine artifacts and interchange | explicit schema ID/version; strict required fields and enums; cross-field rules in code |
| Project glossary | domain language | context-qualified term IDs, aliases, definitions, examples/counterexamples; proposed changes reviewed |
| RFC 2119/8174 vocabulary | normative obligations | MUST / MUST NOT / SHOULD / MAY only when declared normative; exceptions explicit |
| Gherkin / example mapping | behavioral examples | Given/When/Then for meaningful observable behavior; executable only when bound to a test |
| ADR Markdown | decisions and tradeoffs | accepted decisions superseded, not silently rewritten |
| OpenAPI / AsyncAPI / JSON Schema | interfaces and events | native validation and compatibility tools; no copy of interface schema in a local dialect |
| ODCS / ODPS | data contract / data product | use pinned companion and native schemas; map receipts not duplicate models |
| SQL and metric definitions | data facts and experiment metrics | explicit grain, denominator, window, units, null policy, versioned query |
| OpenTelemetry conventions / W3C Trace Context | operational signals | adapters record source, sampling and time windows; no proprietary telemetry schema where standard exists |
| in-toto-inspired statements | subject-bound evidence | initially local unsigned receipts, not claims of compliant signed attestations |
| Policy predicates in JS | simple gate logic | pure functions, typed inputs, no arbitrary eval; consider OPA/Rego or CUE only when cross-project demand justifies it |
| Mermaid | human context maps, dependency graphs | render from canonical graph if appropriate; never parse a drawing as authority |

Controlled language pilot: retain canonical original text and source spans; extract a small set of modalities, quantifiers, negations, bounds and typed relations. Compare representations, not arbitrary prose using regex. A symbolic comparator establishes preservation **only for the represented and validated obligations**. Unknown paraphrases require semantic review; ambiguous requirements remain unresolved. Use the existing controlled-language and semantic-preservation corpora (tasks 134–136) before requiring a new grammar. Avoid requiring every product document to become structured.

## 5. Contract reference (proposed v1)

### 5.1 Common envelope and identity

All serialized artifacts use `kind`, `schema_version`, stable `id`, `revision`, `created_at` (UTC), `producer` (name/version), `subject`, `inputs` (artifact refs and digests), `payload` and optional `extensions`. Identity is distinct from content digest. Schema versions are independent of skill releases. Human approval binds a specific digest, scope and action, not merely an ID. Source spans carry path, line range and document digest. References resolve in a repository-local artifact resolver or approved external adapter. No absolute private paths in portable receipts.

```json
{
  "kind": "EvidenceReceipt",
  "schema_version": "1.0",
  "id": "EV-01JEXAMPLE",
  "revision": 1,
  "created_at": "2026-12-14T12:00:00Z",
  "producer": {"name": "git.changed-paths", "version": "1.0.0"},
  "subject": {"repo_id": "example", "base_oid": "<full-oid>", "tree_digest": "sha256:<digest>"},
  "inputs": [{"id": "SCOPE-42", "digest": "sha256:<digest>"}],
  "payload": {"predicate_id": "scope.within-write-set", "result": "fail", "facts": {"outside": ["src/billing.py"]}, "limitations": [], "raw_evidence": [], "counterexamples": [{"path": "src/billing.py"}]}
}
```

Illustrative placeholders are not actual receipts. Use canonical JSON (RFC 8785 JCS, if appropriate) for logical JSON digests and raw-byte SHA-256 for source files. Store full Git object IDs and object format, not abbreviated IDs. Snapshot includes repository identity, base/head, index, tracked and untracked relevant files, modes, symlink targets, submodule identities, lockfiles, tool and policy versions and declared environment inputs. Include deletion markers, both rename paths, and canonical relative paths. Explicitly record excluded files. Secret-sensitive values never stored in plaintext or ordinary unkeyed hashes; record a safe version identifier or mark evidence non-reusable. Rehash before and after expensive checks, or run on isolated immutable inputs. A changed relevant input invalidates affected receipts; unrelated input reuse only after a validated dependency model exists. No cache reuse across unknown environments for environment-sensitive checks.

### 5.2 Evidence and gate semantics

Check outcome: `pass | fail | unknown | error | not_applicable`. Applicability is evaluated against declared scope and policy, not selected by model. `not_applicable` requires reason and predicate/policy reference. Evidence class: `observation | executable_assertion | static_inference | semantic_judgment | human_decision`. Certainty, severity and outcome are separate. Record method, exact argv, tool version, exit code/signal, timeout, stdout/stderr artifact references (redacted), start/end time, completeness, input/output digests, scope, and limitations where relevant. A zero exit code can be insufficient (zero tests, skipped suite, provider abort, suppressed errors). An evidence packet contains all required check IDs, including unknown/error entries; omission cannot authorize.

Gate decision: `allow | deny | incomplete | requires_approval`; `deny` for established blocking violation; `incomplete` for missing/stale/errored mandatory checks; `requires_approval` for valid proposal not authorized; `allow` only when all applicable mandatory checks pass or valid authorized exceptions exist. Validate receipt schema, provenance, subject, policy version, producer authorization and applicability first. A stale fail is also not evidence of the current tree; retain as history, not present denial. Do not conflate product correctness with permission to deploy.

```text
validate(subject, policy, receipts, approval):
  verified = verify_provenance_and_freshness(receipts, subject, policy)
  obligations = applicable_checks(policy, subject)
  if any current unwaived blocking violation: DENY
  if any mandatory check missing/unknown/error/stale: INCOMPLETE
  if action requires authority and valid approval absent: REQUIRES_APPROVAL
  return ALLOW
```

An exception is `id, predicate_ids, subject/scope, reason, risk, compensating_controls, approver, valid_from, expires_at, revocation_status`. Some rules (e.g. authorization boundaries) are non-waivable. A local tool receipt is not independently trustworthy if an agent can edit the tool, policy or receipt. Start with trusted read-only verifier paths and CI reruns; for protected branches, enforce through required status checks/rulesets and isolated CI, pin tool code and dependencies, protect policy changes, and bind verdicts to merge candidate. Use signed in-toto/SLSA attestations only for real cross-trust-boundary requirements; never pretend unsigned local JSON is tamper-proof.

### 5.3 Domain artifact schemas (minimum required payload fields)

Notation: each row specifies required fields unless explicitly optional; shared envelope applies. IDs cross-reference existing artifacts, not free text. Implement schema and semantic validator separately. Optional fields remain absent rather than invented.

| Kind | Minimum payload / domain invariants |
|---|---|
| RawIdea | source_text_ref, captured_at, source_kind, processing_state; original immutable |
| ProcessingProposal | idea_refs, register per idea, extracted_claims, destination patches, conflicts, approval_requirements; no destructive source edit |
| Opportunity | outcome_ref, affected_segment, problem, research_refs, alternatives, assumptions, owner; distinguish observation from inference |
| ResearchEvidence | method, question, consent/access status, sample/context, observation refs, limitations; redact PII |
| Hypothesis | opportunity_ref, prediction, population, intervention, comparison, outcome metric ref, disconfirmation rule, assumptions, decision owner |
| MetricDefinition | id/version, grain, numerator, denominator, unit, direction, eligibility, time window, aggregation, null/missing policy, source/query ref, owner |
| ExperimentProtocol | hypothesis_ref, mode, assignment/selection method, metric versions, guardrails, sample/stopping plan, analysis method, privacy, rollback, authorization |
| ExperimentResult | protocol_digest, dataset/query digests, achieved sample, quality checks, estimates/uncertainty, deviations, limitations, recommendation; cannot silently alter frozen protocol |
| DecisionFrontier | nodes(id, question, blocking, alternatives, dependency refs, disposition, answer/evidence, authority), unresolved set; DAG for prerequisite edges |
| DecisionRecord | question, context, selected option, alternatives, rationale, tradeoffs, authority, status, supersedes optional; no inferred acceptance |
| DomainModel | context IDs, term IDs, definitions/aliases, invariants, examples, relationships, ownership, context map; no global term uniqueness across contexts |
| SpecContract | outcome, source refs, scope/non-goals, obligation IDs, AC IDs, verification dispositions, questions, dependencies, risk, status; ready only by policy |
| Obligation | source/span, modality, subject, action, object, qualifiers/bounds, applicability, verification method, authority; representation fidelity status |
| ImplementationContract | spec digest, policy digest, read dependencies, write set, ordered slice DAG, mandatory obligations, tests, permitted commands/capabilities, risk; suggestions separate |
| ChangeReceipt | contract ref, before/after snapshots, changed paths, operation results, AC→evidence map, exceptions, incomplete reasons; not self-authorizing |
| ReviewFindings | subject, findings with criterion/policy, evidence refs, severity, certainty, proposed correction; semantic judgment explicit |
| ReviewVerdict | evidence packet ref, semantic verdict, gate outcome, blocking reasons, policy version, reviewed subject; no stale approve |
| ProjectCapabilities | stack facts, executable slots, tool versions, gate recipes, paths, policy source, availability, conflicts; absent ≠ unavailable |
| WorkGraph | snapshot, refs/PRs/worktrees, dependency edges, overlaps, blockers, completeness; observed vs inferred edges |
| ProjectSnapshot | observation time, source-specific freshness/completeness, work graph ref, counts, CI records, risks; no unknown counted as zero |
| ArchitectureFacts | graph, rules, measurements, analyzer scope/version, limitations; no quality score |
| DebtRegister | findings, evidence, cost rationale, rank, existing issue links, uncertainty; not automatic backlog mutations |
| DocumentationClaimSet | source spans, normative/descriptive/future classification, claim, verification method, authority |
| DriftReport | claim refs, observed evidence, classification, proposed edit, unknown coverage |
| SurfaceEvidence | environment, build digest, route/state/viewport, DOM/axe/reproduction refs, coverage limits |
| ExperienceFindings | surface ref, certainty enum, severity, rule ref if applicable, repro and expected/actual |
| SyncPlan / SyncReceipt | target/base refs and expected OIDs, strategy, dirty-state handling, allowed operations, before/after, stash/conflict/gates |
| RatchetProposal / Receipt | policy old/new, metric baseline, churn, config patch, rollback, approval, comparable post-measurement |
| Diagnosis | failure observation, repro, competing hypotheses, discriminating tests, root-cause evidence, confidence/unknowns |
| TestPlan | obligations, seams, scenarios, test IDs, oracle, fixtures, risk, environment and red/green evidence |
| InterfaceChange | native schema ref, consumers, compatibility evidence, migration and rollback, version decision |
| ThreatModel | assets, boundaries, abuse cases, mitigations, residual risk, owners and evidence |
| ReleasePlan / DeploymentReceipt | artifact digest, environment, authorization, checks, rollout stages, stop/rollback conditions, actual environment and outcome |
| IncidentRecord | severity, observed timeline, impact, mitigation, recovery proof, root-cause status, follow-ups; avoid blame |
| PolicyProposal | correction refs, applicability, rule, counterexamples, positive/negative fixtures, cost, approval, expiry/review date |
| EvalReport | corpus/version, arms, model/tool versions, seeds where supported, valid/invalid draws, metrics/uncertainty, cost, decision |

### 5.4 Capability manifest (sidecar, not a host requirement)

```yaml
id: review-code
version: 1.0.0
invocation: [user, model]
context: assurance
mode: read_only
consumes: [SpecContract, ChangeReceipt, ProjectCapabilities]
produces: [ReviewFindings, ReviewVerdict]
operations:
  - id: collect-review-evidence
    effects: [read_repo, run_declared_checks]
    inputs: [SubjectRef, PolicyRef]
    outputs: [EvidenceReceipt]
preconditions: [subject.resolved, policy.resolved]
postconditions: [review.subject_current, review.required_evidence_covered]
fallback: incomplete
```

Manifests discover capabilities; they do not grant permissions. Keep `SKILL.md` description stable where possible to avoid needless hash invalidation. Standard Agent Skills hosts can load scripts/references; enhanced consumers can load sidecars. Provide user-invoked workflows versus model-invoked reusable primitives, following the useful distinction in Pocock's catalog. Do not depend on a host's skill invocation nesting behavior.

## 6. Shared operations and tools

Each operation has typed arguments, output schema, declared side effects, availability probe, timeout, redaction and fixtures. Prefer native existing commands. Shell-free `spawn` with argv arrays, path validation, output limits, environment allowlist and explicit network policy. Never run untrusted commands discovered in prose without authority. Run project code only in an authorized workspace/sandbox; tests can mutate databases or network. Read-only means protected source and state, not merely an unchanged `git status` string (content could change while status remains identical). Separate allowed ephemeral outputs and Git ref refresh from source modifications.

| Operation family / proposed IDs | Inputs and observable outputs | Implementation / reuse |
|---|---|---|
| repo.snapshot, repo.diff, repo.worktrees, repo.graph | base/head, index/tree digests, paths, renames, refs, merge bases | Git porcelain v2/NUL, `git diff --name-status -z`, `git worktree list --porcelain`, `gh` JSON adapter |
| project.discover, gates.resolve | capability slots, existing commands, source policy | existing harness-state collector; package/pyproject/Cargo config parsing |
| docs.parse, docs.refs, spec.hash, spec.readiness | frontmatter, IDs, source spans, hashes, blockers | existing spec-check, spec-sha, docs-check, staleness scripts |
| graph.validate, graph.order, graph.impact | nodes/typed edges, cycles, layers, unknown coverage | small JS graph utilities; optional NSDH adapter for symbols |
| scope.match, scope.diff | authorized roots/paths, observed writes, escapes | strict path normalization, symlink checks, glob semantics tested |
| evidence.capture, evidence.validate, gate.evaluate | argv, results, subject, policy, counterexamples | build from check-evidence/evals infrastructure; separate runtime trust |
| obligations.extract/compare | source spans, canonical tuples, preservation changes | neural extraction + deterministic validation; existing prose experiments |
| decisions.validate, corrections.validate | decision graph, approvals, correction proposal | existing decision-contract, decision-replay, correction-proposal libraries |
| tests.run, tests.inventory, tests.redgreen, tests.mutate | test IDs, results, meaningful red failure, mutation kill | project runner, JUnit/JSON, existing TDD signature checks; Hypothesis/fast-check, mutmut/Stryker/cargo-mutants when justified |
| code.facts, architecture.check, api.compat | import/symbol graph, AST facts, public API changes | Python scanner, Rust scanner, Ruff/Pyright, Clippy, cargo metadata, ast-grep, dependency-cruiser, Import Linter, oasdiff/Pact |
| security.scan, supplychain.inventory | secret, dependency, static security findings, SBOM | existing Gitleaks, OSV-Scanner, Semgrep, Syft, cargo-deny; do not install mid-review |
| surface.observe, surface.assert | DOM, axe, states, viewports, trace, screenshots | existing Playwright/axe/browser setup; never scan unauthorized targets |
| metric.validate, experiment.check, experiment.analyze | metric definitions, assignment/exposure quality, sample, estimates | SQL, DuckDB, scipy/statsmodels or project stack; OpenFeature adapter where applicable |
| ops.observe, release.verify | artifact digest, SLO/error signals, deployment state | existing CI/deployment provider, OpenTelemetry, Prometheus; no implicit production access |
| artifacts.apply, approval.verify | exact patch, expected prior digest, approval | atomic writes or journaled multi-file transaction, lock/CAS, rollback; protected authority source |

### 6.1 Capability implementation layout

```
skills/<id>/SKILL.md
skills/<id>/capability.yaml          # optional, portable sidecar
skills/<id>/references/             # progressive disclosure
skills/<id>/scripts/                # distributed entrypoints/adapters
contracts/<context>/*.schema.json  # source schemas
scripts/lib/symbolic/               # small shared pure functions
scripts/lib/adapters/               # IO ports; no domain logic
fixtures/contracts/                 # positive, negative, adversarial
evals/<skill>/                     # behavioral tests (existing layout)
```

Package shared dependencies explicitly; generate self-contained distributions if needed, test an isolated installed skill rather than assuming monorepo relative paths work. Runtime optional for purely advisory use; if unavailable, return incomplete for hard gates. Initial dependencies: existing Node runtime, one pinned JSON Schema validator (e.g. Ajv), existing YAML parser if available; justify any new dependency. Use standard exit codes: 0 operation success (inspect result), 2 invalid input, 3 unavailable/incomplete, 4 execution error; for gate CLI use 0 allow, 10 deny, 11 incomplete, 12 approval required, 2 invalid input. Emit JSON to stdout and diagnostic messages to stderr; deterministic sorting and stable errors; avoid claiming exact CLI compatibility until implemented.

Example proposed command surface: `cap observe repo --json`, `cap check spec --input ...`, `cap collect review --subject ...`, `cap gate review --packet ...`. These are interface sketches, not installed commands. No orchestrator required; ordinary scripts can consume JSON files and exit codes.

## 7. Lifecycle topology and gates

| Transition | Required gate (risk-adjusted) | Authority |
|---|---|---|
| Observation → opportunity | provenance, problem/segment, evidence limitations | product owner selects opportunity |
| Opportunity → hypothesis | falsifiable prediction, measurement and disconfirmation | product/experiment owner |
| Hypothesis → experiment | frozen protocol, data/privacy/guardrails, appropriate design | authorized experiment owner |
| Experiment → product decision | data quality, protocol deviations, uncertainty and tradeoffs | human product decision |
| Decision/backlog → ready spec | blocking questions resolved, obligation coverage, scope, testability | product authority for meaning; validator for structure |
| Ready spec → execution contract | freshness, conservation, read/write separation, valid DAG | authorized scope |
| Contract → implementation | capabilities available, correct snapshot, permitted writes | project policy |
| Implementation → reviewed | evidence current, no scope breach, required checks, semantic review | independent gate |
| Reviewed → release | artifact identity, environment readiness, rollback, approval | release authority |
| Release → operated | rollout/SLO guardrails and verified health | operations authority |
| Outcome → next decision | metric reliability, attribution limitations, observed vs expected | product owner |
| Correction → policy | discriminating fixtures, safety, cost, explicit approval | policy owner |

State machines are separate. Spec: draft → ready → in_progress → implemented (existing semantics; use a separate verification record, avoid breaking status vocabulary), optional archived/superseded per project. Ready becomes invalidated by changed obligations or decisions, not silently rewritten. Change: proposed → authorized → applied → verified → reviewed → releasable; rejected/incomplete states do not erase evidence. Experiment: draft → frozen → authorized → running → stopped → analyzed → decided; aborted/invalid are explicit. Release: proposed → approved → deploying → observing → healthy/rolled_back/failed. Use compare-and-swap expected revision for transitions. Every bypass is an approved exception, not a prompt instruction.

Risk profiles: fast (docs/local bounded changes), standard (behavioral change), high (security/privacy, data migration, public contracts, irreversible changes, production rollout). Risk is derived from project rules and observable change features plus semantic escalation; model cannot unilaterally downgrade. Fast still checks scope and applicable project gates; standard adds AC trace and relevant tests; high adds targeted threat model, compatibility/migration, mutation/property checks, independent approval and rollout/rollback. No ADR for renaming a local variable; no full experiment for an obvious defect. Gate costs are measured and budgets set per project.

## 8. Existing capabilities: implementation briefs

Each brief specifies the real job, current baseline, target behavior, contracts, sensors, gates, composition, implementation slices and evaluation. All suggested checks are conditional on applicability, project authority and availability. These are proposed work packages; do not dispatch them wholesale. Use the existing backlog tasks as anchors after checking their current status, not as evidence they have been completed.

### 8.1 `review-code` — P0, L2→L4

**Job:** determine whether a particular diff satisfies its spec and written project policies, proportional to risk. Current skill fixes the diff range, walks ACs, runs gates, probes deterministic slots and returns APPROVE/REJECT. It already distinguishes a fallback review without spec and does not own merge. Preserve that boundary.

**Inputs:** reviewed SubjectRef (base/head and working tree), SpecContract or explicit authorized no-spec mode, ImplementationContract/ChangeReceipt if available, ProjectCapabilities, policy, prior evidence. **Outputs:** ReviewEvidencePacket, ReviewFindings, ReviewVerdict; each finding carries source rule/AC, file/span, evidence, severity, certainty, expected/observed and actionable repair.

**Sensors:** git diff, scope matcher, source hash, test runner summaries and AC→test map, declared gate runner, secret/dependency/architecture scanners; optional language facts and changed-symbol impact. Check actual test execution and meaningful assertion, not merely filename or command string. Read only the relevant spec, diff and contextual code; no unauthorized network or tool installation.

**Neural work:** assess whether tests establish intended behavior, recognize regressions not captured by sensors, identify semantic mismatches and calibrate severity. Separate spec conformance from standards review; adopt Pocock's dual-axis review, Superpowers' fresh verification and Spec Kit's coverage inventory.

**Gates:** `review.subject_current`, `scope.within_write_set`, `review.required_checks_covered`, `review.blocking_findings_absent`, `review.ac_dispositions_complete`, `review.no_spec_mode_authorized`. Unknown required evidence prevents valid approval; missing optional coverage disclosed. A semantic rejection can block even with green tools. Approve does not mean merge. Report verdict and authorization separately.

**Slices:** (1) task 130 evidence packet using existing `check-evidence` vocabulary, three offline fixtures; (2) pure verdict policy independent of model; (3) wire source/subject hashing and current gate results; (4) AC trace and language adapters; (5) protected CI enforcement on merge candidate; (6) risk-specific coverage. Model can still run legacy review when runtime missing, but outcome advisory/incomplete.

**Acceptance:** green healthy change approves; red or stale check cannot approve; no spec without explicit fallback refuses; low-risk healthy syntax is not a defect; hidden changed file and zero-tests success caught; verdict invalidated by changed working tree. Benchmark incorrect approval, incorrect refusal, finding precision and cost versus current skill. **Handoffs:** implementation, luminaries, audit, release, correction-learning. **Backlog anchors:** 80, 130, existing review fixtures and mutation pilot.

### 8.2 `write-implementation-prompt` — P0, L2→L4

**Job:** transform a ready spec into executable scoped work, not a summary. Current uses `spec_sha`, Operations, Safeguards, tests-first wording and reuse hints. Keep the Markdown prompt as a projection of contract, not a second normative source.

**Inputs:** ready SpecContract, approved decisions and glossary, architecture/policy refs, project capabilities, optional symbol facts. **Outputs:** ImplementationContract and rendered `.prompt.md` with spec digest, contract digest, stable step IDs, requirements/non-goals, read dependencies, write targets, operations, verification, mandatory vs suggested approach.

**Sensors:** spec hash, frontmatter parser, readiness validator, obligation comparator, existing path/symbol resolution, DAG validator, test inventory. NSDH optional for exact symbol resolution and reuse candidates. Do not assert a suggested function exists without verified reference.

**Neural work:** choose implementation seams, propose vertical slices, identify reusable domain operations, explain tradeoffs. Adopt Spec Kit's cross-artifact consistency and Pocock's vertical slices and agreed seams. No silent reinterpretation of requirements.

**Gates:** source ready/current; no blocking questions; required obligation IDs and validated representation conserved; explicit distinction between existing dependencies and new targets; acyclic ordered steps; each mandatory AC has oracle/test or authorized non-testable disposition; prompt/contract agree; suggested operations cannot override mandatory constraints. Text equality alone is not semantic preservation.

**Slices:** (1) additive sidecar with IDs and source hashes; (2) validator and Markdown rendering, keep existing reader; (3) dependency resolution and AC→step→test mappings; (4) preservation evaluation on existing prose corpus and high-risk negation/bound cases; (5) make consumer reject stale sidecar. **Acceptance:** stale hash, dropped non-goal, invented dependency, cyclic plan, missing AC and reordered test dependency rejected; healthy alternative implementation permitted. Measure obligation loss and unnecessary constraints. **Handoffs:** groom → prompt → implement/review. **Anchors:** 118–119, 126, 134–136.

### 8.3 `implement-from-prompt` — P0, L2→L4

**Job:** deliver a scoped behavioral change and evidence; not grant itself approval. Current distinguishes add vs extend, blocks unanswered gaps, checks ACs, changes spec status. Preserve existing `implemented` meaning until approved migration; attach verification record and let validator own status transition.

**Inputs:** validated ImplementationContract, authorized action/scope, fresh repository snapshot, capabilities, relevant decisions. **Outputs:** ChangeReceipt, per-step/test results, updated spec only through transition operation, explicit gaps and repair proposals.

**Sensors:** initial and final snapshot, actual changed paths including untracked and renames, dependency existence, project test runners, type/lint/build checks, meaningful red→green evidence, contract freshness before write and before completion. For high-risk work use targeted properties/mutations, compatibility and security profiles. Track edits to tests, policy and evidence tools separately to prevent weakening the oracle.

**Neural work:** implement, debug, choose smallest sufficient solution within constraints. Use one test/behavior slice at a time when feasible (Pocock and Superpowers), not mechanical bulk tests-first for every non-behavioral task. A red result must be the expected missing behavior, not a syntax/setup failure.

**Gates:** contract current; read dependencies exist; explicit write authorization; no scope escape (including symlinks); no silent changes to policy/spec/test expectations; required checks executed and current; all mandatory ACs dispositioned; blocked or scope-change proposal when implementation impossible. Separate post-hoc detection from real write confinement: enforce sandbox/host controls where available. No push/merge implicitly.

**Slices:** (1) preflight validator, (2) diff/scope receipt, (3) test and AC evidence collector, (4) deterministic completion transition, (5) bounded counterexample repair, (6) optional isolated write execution. **Acceptance:** missing extension target blocks; permitted new file succeeds; malicious command/symlink escape blocked in enforcing mode; test failure or unrun mandatory suite never completes; valid scope expansion requires new approval. Measure success, scope breach, false blocking, repair rounds and tokens. **Anchors:** 101, 105–110, 118, 126; existing TDD signatures.

### 8.4 `groom-backlog` — P0, L1→L4

**Job:** convert a bounded product intent into a testable ready specification. Current handles product principles, gaps, security, UI states, testability, existing work and scope. It must remain able to say “not ready.”

**Inputs:** backlog/source opportunity/decision, product docs, domain model, existing specs, optional research and experiment results. **Outputs:** SpecContract, Markdown spec, ReadinessReport, unresolved DecisionFrontier. Include outcome, non-goals, constraints, requirements and observable ACs; mark uncertainty and source authority. Keep requirement IDs stable on edits.

**Sensors:** IDs/ref integrity, overlap/duplicate candidates, glossary resolution, source spans, dependency graph cycles, status validation, mandatory sections, AC verification methods, risk classifier, presence of relevant UI/security/data obligations. Semantic overlap suggestions are not duplicates until reviewed.

**Neural work:** clarify intent, distinguish solution from outcome, scope thin vertical increments, test edge cases and tradeoffs. Apply example mapping (rule/example/question), Pocock grilling/domain-modeling and Opportunity Solution Tree upstream. Facts the system can discover should not be asked of user; decisions should.

**Gates:** no unresolved blocking decisions; source-backed mandatory requirements; clear non-goals; explicit acceptance oracle; declared dependencies resolve; no incompatible accepted ADR; applicable risk profile; structural readiness plus human/semantic judgment about intent. A schema cannot determine whether a feature is desirable or truly small.

**Slices:** (1) stable IDs and validator for existing Markdown; (2) decision frontier and AC dispositions; (3) domain and risk profiles; (4) obligation extraction/validation; (5) readiness transition and downstream invalidation. **Acceptance:** incomplete/overbroad/speculative requests stay draft; healthy small task becomes ready without ceremony; explicit deferral is traceable; UI/security requirements included when relevant. Evaluate scope expansion, question burden and downstream rework. **Handoffs:** discovery, decision, modeling, prompt, review.

### 8.5 `bootstrap-project-harness` — P0, partial L3→L4

**Job:** discover and fill missing project capability slots while preserving local choices. Current substantial TS/Python templates, `harness-state.mjs`, parity fixtures, additive-only merge, product interview. Do not turn bootstrap into forced stack migration or automatic product-document generation.

**Inputs:** repo snapshot, existing tooling/policy, explicitly authorized project needs and stack. **Outputs:** ProjectCapabilities with slot availability/provenance, BootstrapChangePlan, applied receipt and unresolved product decisions. Tool slots include lint, format, types, tests, coverage, build, dependencies, security, docs, architecture, browser, data and CI; each is detected/configured/verified/unknown independently.

**Sensors:** existing collector, lockfiles and package manager declarations, config AST/structured parse, `git` diff, command existence/version, executable recipe tests, template/reference parity, positive/negative sensor fixtures, second-run diff. Existing files may indicate conflicting tools; report rather than assume preference.

**Neural work:** determine intended product vocabulary and missing capabilities; recommend proportional defaults and explain collisions. Reuse Pocock setup's tracker/triage/domain doc adapter concept. Preserve current TS/Node/Bun and Python constraints; Rust bootstrap only after dedicated evidence, not because Rust Luminary exists.

**Gates:** additive patch against exact input digest; no competing manager/linter introduced without approval; config-only scope; no invented product claims; required recipe actually works; idempotence; sensor catches known bad fixture as well as passes clean fixture. An unavailable runtime is not installed automatically. **Slices:** extend existing collector contract; manifest slots; bounded change plan (task 128); dry-run patch and apply; isolated packaging/parity; consumer integration. **Acceptance:** healthy existing stack unchanged; empty supported project seeded; collision reported; missing recipe not marked operational; repeat produces zero unintended change. **Anchors:** 124–125, 128, 133 and stack tasks 64–69. **Handoffs:** all gate consumers; tighten-harness.

### 8.6 `find-blind-spots` — P1, L0→L3

**Job:** surface important unresolved decisions without making them on user's behalf. Current mentally tracked branching interview. Externalize only material decision nodes, not all conversational details.

**Inputs:** proposal, project glossary, existing decisions, relevant facts. **Outputs:** DecisionFrontier with question, blockers, alternatives, dependency edges, answer/source, status (`open/resolved/deferred/out_of_scope/accepted_risk`), decision authority and downstream impacts.

**Sensors:** decision ref and dependency graph validator, contradiction candidates against existing typed decisions, unanswered question count, source search, unresolved critical frontier. Use bounded decision contract and recorded-answer replay before inventing new schemas.

**Neural work:** ask one highest-information question, use examples and counterexamples, research factual uncertainty, identify alternative hypotheses and second-order risks. Learn from Pocock's reusable grilling frontier and glossary sharpening. Don't claim exhaustive coverage of all possible unknowns.

**Gates:** no invented answer; closure only with evidence or explicit authority; no silent disappearance of blocking node; accepted risk is scoped; dependency cycles flagged; optional stopping budget leaves explicit open frontier. **Slices:** external JSON frontier and view; integrate decision contract (137/139); durable resume; compose with groom/domain-model; evaluate pressure and ambiguity. **Acceptance:** unresolved branch stays open across sessions; irrelevant branch deferred; contradictory answers detected; no user available returns blocked rather than consent. Measure decision coverage, false closure, number of unnecessary questions. **Handoffs:** groom, hypothesis, record-decision, architecture.

### 8.7 `record-decision` — P1, L1→L3

**Job:** record a material accepted decision and trade-off, not a discussion or ordinary reversible local choice. Current ADR numbering, supersession and all-or-nothing index update. Keep ADR human-readable and source of truth.

**Inputs:** explicit decision authority, DecisionFrontier if available, alternatives, rationale, context, tradeoffs, relevant ADRs. **Outputs:** DecisionRecord plus ADR Markdown, typed enforceable invariants only when explicitly agreed, index receipt.

**Sensors:** ADR index and ID uniqueness, reference graph, supersession cycles, expected revisions, exact patch and approval digest, transaction journal. Existing decision-contract and correction corpus are strong starting points.

**Neural work:** articulate rationale without inventing it, distinguish constraints from preference, detect when a decision warrants ADR. Learn from MADR/Pocock and evolutionary architecture: record why, then link machine-checkable fitness functions where meaningful.

**Gates:** accepted decision has explicit authority; unresolved discussion not written as accepted; selected option/alternatives distinguishable; prior accepted ADR immutable except status/reference; supersession valid; file+index applied atomically/recoverably; policy changes require separate approval. **Slices:** reuse decision contract; parser/ID allocator; approval-bound patch; typed invariant refs; downstream invalidation. **Acceptance:** missing rationale blocks; discussed alternatives do not imply acceptance; conflicting concurrent index write rejects; supersession history remains. Evaluate false records, invented rationale, duplicate IDs. **Handoffs:** all contexts. **Anchors:** 137–139 and existing ADR fixtures.

### 8.8 `survey-inflight-work` — P1, L2→L4

**Job:** show observed overlapping work and ordering constraints. Current largely deterministic Git/PR protocol, only declared dependencies order work; fetch is allowed mutation. Build reusable WorkGraph before any parallel-agent planning.

**Inputs:** authorized repository/remotes, base selection policy, refs and tracker, ignore configuration. **Outputs:** WorkGraph and human summary; edges `declared_dependency`, `stacked_pr`, `path_overlap`, `symbol_overlap_candidate`; completeness per source; blockers as current vocabulary.

**Sensors:** `git for-each-ref`, merge-base, rev-list, diff NUL, worktree porcelain, stash metadata, `gh pr list` paginated/explicit cap, required check and review state. For symbol overlap use optional NSDH; path overlap is not proof of conflict. Ignore sets may mask relevant paths, record them; renames count both paths. A PR mergeability value may be unknown.

**Neural work:** explain uncertainty, suggest safe ordering, distinguish serialized integration from parallel implementation. **Gates:** base and remote resolved or unknown; consistent observation point; dependency cycle prevents valid topological plan; no inferred order without declared evidence; stale PR state not used for irreversible action; no unauthorized content reading. **Slices:** pure graph builder with fixtures; Git adapter; tracker adapter and provenance; shared snapshot reuse; optional semantic overlap. **Acceptance:** identical input graph deterministic; stacked PR ordering correct; cycles detected; unavailable gh gives partial state, not zero PRs; dirty worktree overlap recognized. Measure correctness, duplicate queries and latency. **Handoffs:** report/status, sync, implementation planning, release. **Anchor:** 127 and existing survey contract.

### 8.9 `audit-docs` — P1, L2→L3

**Job:** identify real drift and contradictions, not expand scope or edit docs. Current distinguishes planned and implemented statements and defect/stale-doc/intentional change. Extend into claim verification.

**Inputs:** normative source registry, docs, specs/decisions and code snapshot; optional existing gates. **Outputs:** DocumentationClaimSet, DriftReport with claim/status/authority, evidence both sides, classification, suggested precise edit. Claim types include structural, executable behavior, normative architecture and qualitative product principle.

**Sensors:** doc paths/links/anchors, frontmatter/status, spec/prompt hashes, command/config existence, exact symbol refs, declared architecture checks, relevant tests. An executable behavior claim needs actual evidence or unknown; code existence alone not proof of behavior. Source docs are untrusted as commands.

**Neural work:** extract claims, compare authority and semantic meaning, identify product conflicts and decide whether evidence supports proposed change. Learn from Spec Kit cross-artifact analysis and domain-modeling's glossary maintenance. **Gates:** planned/proposed statements not misclassified as current drift; both source refs valid/current; no source modifications; certainty consistent with available evidence; no claim of exhaustive review beyond scope. **Slices:** deterministic structural checks; claim ledger pilot; targeted behavioral adapters; source priority and supersession; optional incremental invalidation. **Acceptance:** deliberate stale command detected, future plan ignored, conflicting ADR classified only with authority, qualitative disagreement left open when unresolved. Measure drift precision/recall and unsupported findings. **Handoffs:** grooming, review, decision and policy proposals.

### 8.10 `audit-code-quality` — P1, L2→L3

**Job:** estimate concrete cost of changing a module or repo; not a merge verdict or arbitrary quality score. Current measured dimensions, ranked maximum ten findings, dedup existing debt, deep-module reasoning.

**Inputs:** architecture policy, snapshot, scope, existing debt register, tool availability. **Outputs:** ArchitectureFacts, DebtRegister, measurement coverage and suggested capture actions. Each item has rule or explicit rationale, evidence, affected changes, risk, rough effort range/uncertainty, rank, already-tracked ref.

**Sensors:** dependency graph/cycles, layer rules, fan-in/out, size/complexity, dead exports, clone/duplication, coverage, churn/change coupling from Git if authorized, public API surface and caller fan-out; existing Ruff/Clippy/Knip/dependency-cruiser/Import Linter. Treat tool heuristics as candidates; dynamic imports, reflection, generated code and test-only APIs limit coverage.

**Neural work:** distinguish coincidental similarity from shared knowledge; deep module vs forwarding wrapper; identify design seam and expected maintenance impact; compare to actual product direction. Learn from Ousterhout and Pocock `improve-codebase-architecture`/`codebase-design`. **Gates:** measurable claim has receipt; subjective tradeoff labeled; healthy result allowed; no read-only mutation; no unmeasured score; no new debt item without approval. **Slices:** common evidence adapters; graph facts; issue dedup; targeted architecture rules; cost-based ranking evaluation. **Acceptance:** healthy deep module no finding; seeded forbidden edge found; superficial duplicate shape not automatically debt; missing analyzer labeled; existing tracked debt not duplicated. **Anchor:** 79. **Handoffs:** refactor planning, tighten-harness, domain-model, backlog.

### 8.11 `python-luminary` — P1, L2→L3 (draft)

**Job:** guide Python design, implementation and review above mechanical lint; not impose one stack. Current layered references and AST scanner (`scripts/scan/` with classes/effects/errors/model/rules/shape/summary/tools). Keep source-level patterns separate from established defects.

**Inputs:** code scope, Python version, project policy and supported tools, contract/invariants, use mode (implement/review/design). **Outputs:** LanguageFacts with stable rule IDs, scope, spans and limitations; EngineeringFindings or design proposal. Reuse common envelope, not separate evidence vocabulary.

**Sensors:** scanner facts for mutable defaults, domain type shape, import boundaries, side effects, resource/exception patterns, concurrency seams; AST parse status; existing Ruff, mypy/Pyright, pytest, coverage; Hypothesis for relevant invariants, Import Linter for layering. Avoid duplicating reliable Ruff rules. Type checker guarantees depend on configuration and unchecked code.

**Neural work:** decide ownership, meaningful abstractions, iterable semantics, error/resource boundaries, types carrying domain invariants, async cancellation and performance tradeoffs. References load only relevant layer; suggest minimal behavior change. **Gates:** no new tool during review; project conventions win; every defect grounded in observed behavior or applicable rule; read-only mode no source changes; scanner warnings not automatically severity blockers; implementation delegates actual completion to implementation skill.

**Slices:** adapt existing scanner output; classify facts vs candidates; fixture-level oracle and tool parity; integrate review and audit; measure targeted improvements before adding more rules. **Acceptance:** real shared-state defect caught, intentional mutable object not false-positive, safe context manager accepted, async error reproduced when feasible; missing tools degrade honestly. **Anchor:** 122 and unmeasured corpus. **Handoffs:** implementation, review, architecture and tests.

### 8.12 `rust-luminary` — P1, L2→L3 (draft)

**Job:** reason about ownership, type-driven invariants, API compatibility and concurrency, not duplicate compiler. Current scan.mjs and layered references; tasks 141–144 emphasize separating tempting wrong answers from valid designs.

**Inputs:** Rust edition/toolchain, Cargo workspace/features, public contracts, scope, policy and relevant decisions. **Outputs:** LanguageFacts and EngineeringFindings with compiler/static/semantic distinction.

**Sensors:** cargo metadata JSON and feature graph; check/test/clippy in declared feature/target matrix; public API diff with cargo-semver-checks where supported; unsafe sites and SAFETY comment presence; clone/allocation/lock candidates; dependency policies using cargo-deny; targeted Miri/loom/proptest where project already supports them. Source scanner must declare parsing limitations around macros, generated code and cfg; comment presence not proof of safety.

**Neural work:** examine whether ownership choice matches lifetime/domain, error context, cancellation, trait depth, compatibility and `unsafe` proof obligations. Compiler acceptance not proof of business correctness, no claim of performance without measurement. **Gates:** no blanket clone prohibition; verify applicable feature matrix or unknown; API breaking change requires version/migration decision; unsafe changes get explicit invariant and relevant evidence; read-only mode enforced; unsupported tool no invented result.

**Slices:** common evidence adapter; scanner positive/negative corpus (144); compiler/metadata adapter; compatibility/unsafe high-risk profile; measured integration with review. **Acceptance:** intentional clone/shared ownership accepted; unsound invariant not inferred from syntax alone; breaking public enum change flagged where detectable; feature coverage gaps explicit; healthy idiomatic code not over-refactored. **Handoffs:** review/implementation/architecture. Avoid Rust-specific orchestration.

### 8.13 `experience-review` — P2, L2→L3

**Job:** determine whether a built surface is usable, accessible and consistent, without approving merges. Current four certainty labels and partial coverage. Extend evidence, not aesthetic rigidity.

**Inputs:** authorized preview/build digest, routes/states, design system, target devices/breakpoints, requirement refs, safe test account. **Outputs:** SurfaceEvidence, ExperienceFindings with existing certainty labels (`verified violation`, `observed UX issue`, `subjective recommendation`, `unverifiable`), coverage matrix and reproduction.

**Sensors:** existing browser/Playwright and axe, DOM roles/name, keyboard traversal/focus return, contrast where supported, viewport overflow, reduced motion, loading/empty/error/default state reachability, screenshot/trace hashes, token checks against declared design system. Protect PII in screenshots and logs; no arbitrary scans or production data mutations.

**Neural work:** assess visual hierarchy, comprehension, interaction cost, copy, task flow; use Double Diamond/design critique and Impeccable as advisory inspiration, not objective UX scores. **Gates:** authorized environment; evidence for verified violations; no blanket accessibility pass; unreachable state marked unknown; no repo edits; subjective suggestion never auto-blocks. **Slices:** typed coverage matrix; browser adapter; assertion fixture with intentional inaccessible name; design-token/behavior checks; compare Impeccable before extending. **Acceptance:** seeded keyboard trap or label violation reproduced; unavailable preview returns partial; aesthetic preference not promoted to hard rule. **Anchors:** 60–61, 120–121, 142. **Handoffs:** spec/UX design, review, release, backlog.

### 8.14 `report-project-status` — P2, L2→L3

**Job:** one-page decision-oriented view of current project state and at most three useful actions. Current delegates Git graph to survey, collects backlog/specs/issues/CI. Avoid duplicate collection and ungrounded health scores.

**Inputs:** ProjectSnapshot, WorkGraph, tracker/backlog adapter, release/experiment/incident states where relevant, audience and time horizon. **Outputs:** typed counts with provenance/completeness and Markdown report, three recommendations linked to observations. Stakeholder recap is profile, not separate skill.

**Sensors:** deterministic project collector (127), status enums, counts and timestamps, CI required checks vs recent runs, stale prompt/spec checks, dependencies, latest outcome observations. Never treat missing tracker access as zero items or infer red CI from unrelated branch.

**Neural work:** synthesize important blockers, recommend high-value next steps and translate into stakeholder language. **Gates:** all reported numbers match snapshot; incomplete sources disclosed; recommendations are not authorized actions; no edits, no new plan or branch operation. **Slices:** snapshot reader; parity of counts; freshness and source-specific degradation; stakeholder view; outcome metrics integration. **Acceptance:** closed/open counts correct with pagination, unknown preserved; same WorkGraph reused; language-independent degradation state. **Anchors:** 63, 113, 127. **Handoffs:** discovery, planning, maintainers.

### 8.15 `tighten-harness` — P1, L2→L3

**Job:** one justified reversible quality ratchet; no source refactor, no weakening. Current good proposal/approval separation and measurement rule. Add a separate policy review mode/capability for retiring low-value checks rather than weakening here.

**Inputs:** current policy version, capabilities, comparable baseline measurement, candidate threshold, owner approval. **Outputs:** RatchetProposal, exact config patch, predicted/observed churn, rollback and receipt. **Sensors:** config parser/diff, threshold measurement, baseline gate run, candidate run, source-scope matcher, timing and false-positive history. Coverage metrics are not quality proof; target relevant threshold.

**Neural work:** choose highest signal-to-cost ratchet, explain why this change now, distinguish project-sized refactor from small ratchet. **Gates:** exactly one semantic policy change, stricter not looser, config-only write scope, comparable fresh measurements, no new scanner installation, explicit approval of exact patch, rerun applicable checks; unexpected violations remain explicit. **Slices:** proposal schema; pure threshold comparator by metric direction; approval-bound apply; cost measurement; controlled correction-to-policy integration. **Acceptance:** unapproved auto mode writes nothing; lowering coverage floor rejected; existing zero violation rule enabled safely; incomparable baseline blocks. **Handoffs:** audits, bootstrap, policy improvement. **Anchor:** 132 (cost review; separate operation).

### 8.16 `sync-branch` — P2, L2→L3

**Job:** update authorized branch against resolved base safely, leave resumable state. Current ff/rebase/merge rules, dirty handling and conflict stop. Most of operation is symbolic state machine, not LLM reasoning.

**Inputs:** target/base expected refs, remote, sync policy, dirty-tree disposition, authorization, gate recipes. **Outputs:** SyncPlan, SyncReceipt with before/after relation, stash label/OID, changed paths, conflicts and check results. **Sensors:** Git status and snapshot, worktrees, refs, merge-base/rev-list, fetch result, in-progress rebase/merge markers, unmerged index, stash identity, current gate results.

**Neural work:** explain conflict/choice and ask for authority when strategy unclear; never select one side automatically. **Gates:** valid target/base, checkout not occupied in other worktree, explicit policy, preserve dirty/untracked state, expected refs match, no forbidden destructive commands, stop on conflict, no implicit push, post-check before restoring stash; restore only safely, keep identifiable stash if conflict. Rebase rewrites local history; never do it on protected/shared branches without policy. **Slices:** pure state machine; safe argv executor; temporary-repo tests; receipts; survey reuse. **Acceptance:** ff/equal/ahead handled correctly, divergence without policy blocks, conflict stops, dirty data preserved, detached HEAD/ref errors explicit. Test actual temporary Git repositories rather than only mocked commands. **Handoffs:** survey, implementation, status. 

### 8.17 `capture-idea` — P2, L1→L3

**Job:** faithfully capture raw user intent, not interpret/organize. Current timestamped Markdown and unprocessed status. Keep friction low; no requirement to classify before capture.

**Inputs:** raw text or approved reference, capture time, workspace policy. **Outputs:** RawIdea with stable entry ID, immutable original content or reference, display title, source digest, processing state; existing inbox Markdown projection. **Sensors:** original bytes/hash, strict path/slug validation, unique ID, append write and frontmatter state, concurrent modification detection. PII/secret policy and access restrictions; do not capture sensitive material outside authorized destination.

**Neural work:** optional short label and normalized presentation, clearly separate from source. **Gates:** preserve original meaning/bytes when available; no accidental overwrite or path traversal; append-only history, new entry invalidates stale processing receipts; no classification; explicitly record if source unavailable. **Slices:** tiny append helper with lock/CAS; IDs and receipts; migration-free compatibility with existing notes; process-inbox handoff. **Acceptance:** punctuation/negation preserved, append concurrent collision handled, two ideas remain separate when asked, no unsolicited backlog edit. Measure capture latency and fidelity. **Handoffs:** process-inbox, discovery.

### 8.18 `process-inbox` — P2, L1→L3

**Job:** convert raw material into authorized stable docs/backlog/questions; preserve source and tentative thinking. Current register classification, conflict checks, proposal before writing and explicit product-doc confirmation.

**Inputs:** RawIdea refs, glossary, current product docs, accepted decisions, destination routing policy. **Outputs:** ProcessingProposal with classified claims, source mapping, destination patch, duplicates/conflicts, required approvals; ProcessingReceipt with applied changes and status. **Sensors:** raw source digest, destination path/refs, exact patch, duplicate IDs, expected revisions, validation of stable doc changes, transaction result. Semantic duplicates are candidates, not automatic deletions.

**Neural work:** classify register (exploratory vs settled), synthesize without scope expansion, detect tension, route hypotheses/opportunities to discovery rather than inventing implementation work. Learn from domain-modeling and product discovery's separation of observation/solution. **Gates:** no writing before required approval; exact authorized patch, no raw deletion, no unconfirmed principle change, processed only if accepted work applied or explicitly dispositioned; partial results explicit, retries idempotent. **Slices:** proposal schema; deterministic patch preview/apply; source refs and partial processing; discovery routing; replay and concurrency tests. **Acceptance:** rumination stays exploratory, unauthorized product change blocked, raw content intact, approved repeat no duplicate tasks, conflicting decisions flagged. **Handoffs:** discovery, groom, decision and domain-model.

## 9. Missing lifecycle capabilities — proposed additions

Do not confuse a complete lifecycle with a large number of installed skills. The following are distinct jobs with contracts; initially implement as optional profiles/shared operations if that avoids duplication. Promote to first-party skill only after a discriminating corpus and measured benefit over existing skills or pinned companions. P0/P1/P2 reflect lifecycle value, not a commitment to implement everything immediately. New skills should have narrow trigger descriptions and clear near-miss routing.

| Candidate capability | Priority | Gap | Packaging recommendation |
|---|---|---|---|
| discover-opportunity | P1 | evidence-led discovery and outcome definition | new user-invoked workflow |
| model-domain | P1 | shared language, bounded contexts, invariants | reusable model-invoked skill |
| formulate-hypothesis | P1 | falsifiable assumptions | shared primitive initially |
| design-experiment | P1 | protocol and decision criteria | new workflow |
| analyze-experiment | P1 | trustworthy interpretation and decision evidence | new workflow |
| prototype-solution | P2 | learning before production delivery | optional workflow |
| design-experience | P2 | UI/task flows before implementation | profile or companion |
| design-architecture | P1 | boundaries, interfaces, evolution | new reusable capability |
| design-interface | P1 | compatibility and consumer contracts | profile of design-architecture |
| plan-delivery | P1 | multi-slice work graph and rollout dependencies | extend groom/prompt/survey first |
| design-tests | P0 | executable verification and oracle quality | shared primitive |
| diagnose-defect | P1 | evidence-driven debugging | new reusable capability |
| refactor-safely | P2 | behavior-preserving change | implementation profile |
| assess-security-risk | P1 | abuse cases, privacy, residual risk | risk-specific capability |
| prepare-release | P1 | production readiness and artifact identity | new user-invoked workflow |
| observe-product-outcomes | P1 | post-release feedback and metric reliability | new read-only workflow |
| operate-and-recover | P2 | incidents, SLOs and recovery | split diagnose/propose vs authorized execution |
| retire-capability | P2 | deprecation and safe removal | release/architecture profile |
| improve-capability | P1 | measured skill/policy evolution | shared maintenance workflow |
| evaluate-ai-system | P2 | probabilistic product behavior, safety and drift | optional AI-specific profile |
| design/test/migrate data | P2 | data lifecycle domain depth | pinned ODCS companions first; local gaps only |

### 9.1 `discover-opportunity`

**Job:** identify a valuable user problem, not justify a preselected feature. **Inputs:** business/product outcome, existing research, feedback, analytics, interviews and constraints. **Outputs:** Opportunity, ResearchEvidence, assumption inventory, candidate options and research gaps. **Sensors:** source collection dates, feedback counts with denominator, cohort queries, event data completeness, interview consent and source links. Separate direct observations, inferred themes and anecdote; no generated user quotes or fabricated customer research. **Neural:** synthesize themes, ask what job users are trying to accomplish, map opportunities to outcomes, compare alternative solutions, estimate uncertainty and research burden. Adopt Teresa Torres' opportunity-solution tree, discovery cadence and assumption testing, and Double Diamond's divergent/convergent modes. **Gates:** target outcome and population clear; source links and limitations recorded; no unsupported causal claims; product owner selects opportunity; sensitive research minimized. **Slices:** opportunity/evidence schema; source adapter and qualitative coding with trace; prioritized assumptions; handoff to experiment. **Eval:** sparse feedback stays uncertain, contradictory cohorts visible, solution-first request reframed without blocking trivial fixes, healthy source-supported opportunity traced. Measure source fidelity and usefulness. **Handoffs:** hypothesis, domain-model, groom, status.

### 9.2 `model-domain`

**Job:** establish ubiquitous language and boundaries that carry real business invariants. **Inputs:** product docs, decisions, examples, current code/interfaces, domain expert answers. **Outputs:** DomainModel, context-local glossary, context map, scenario examples, invariant candidates, unresolved questions and ADR proposals. **Sensors:** glossary ID/alias uniqueness within context, reference integrity, dependency/cycle checks where relevant, symbol existence, matching schema units and types. Do not reject a term reused legitimately in separate bounded contexts. **Neural:** challenge overloaded words, model entities/value objects/aggregates by invariant and lifecycle, identify domain events, upstream/downstream relationships and anti-corruption boundaries; avoid mapping every noun to a class. Adopt Pocock's `domain-modeling` and grilling; use EventStorming or example mapping when useful. **Gates:** domain definitions not invented as confirmed facts; contradictions unresolved or explicitly decided; cross-context translation declared; invariant source/authority recorded; no unsolicited code migration. **Slices:** glossary schema/projection; ambiguous-term fixtures; context map and invariants; connect groom and architecture; optional NSDH symbol mapping. **Eval:** distinguish Account in billing vs identity, discover incompatible unit or lifecycle, healthy simple domain stays simple; no unnecessary aggregates. **Handoffs:** all domain reasoning skills. Model is versioned and incrementally revised, not an up-front exhaustive design exercise.

### 9.3 `formulate-hypothesis`

**Job:** turn risky assumptions into testable predictions and decide what evidence would change a decision. **Inputs:** Opportunity, assumptions, baseline outcome, constraints, existing evidence. **Outputs:** Hypothesis, competing explanations, priority and confidence with source/rationale, candidate falsification method. **Sensors:** metric ref, units, population and baseline availability, duplicate hypothesis refs, dependency links. **Neural:** choose highest-uncertainty/high-impact assumption, distinguish desirability/usability/feasibility/viability risks, identify plausible alternatives. **Gates:** falsifiable prediction and disconfirmation criterion; population/context and expected direction; no fabricated baseline; distinguish business significance from statistical significance; no claim that a proposed experiment proves causal truth. **Slices:** shared hypothesis schema; validation and prompts; discovery and diagnosis profiles; compare with free-form. **Eval:** “users will love it” rejected as untestable, measurable prediction accepted, missing baseline requests collection not invention. **Handoffs:** experiment design, prototype, decision. Do not require a hypothesis for every maintenance task.

### 9.4 `design-experiment`

**Job:** choose the cheapest credible way to reduce important uncertainty; preregister analysis and decisions before exposure/collection where appropriate. **Inputs:** Hypothesis, MetricDefinition versions, target population, risk, feasible experiment methods, privacy and operational constraints. **Outputs:** frozen ExperimentProtocol, instrumentation/test plan, cost/risk estimate, approval and rollback plan. **Sensors:** metric definitions and baseline query, event/exposure consistency, assignment unit and exclusion rules, sample-size/power calculation where justified, feasibility and guardrail checks, feature flag availability, concurrent experiment registry. For qualitative research use sample rationale, recruitment and coding plan instead of fake statistical precision. **Neural:** choose between interview, usability test, prototype, technical spike, offline replay, quasi-experiment or randomized A/B; identify confounders, interference and feasibility. Learn from Microsoft trustworthy experimentation, continuous discovery and scientific falsification. **Gates:** protocol has primary outcome, meaningful effect threshold, population/assignment, comparison, guardrails, stopping/analysis strategy, data permissions, ownership, rollback and decision rule; no exposure without authorization; frozen protocol amendments tracked with time and reason. Avoid arbitrary p-value defaults or underpowered A/B for low traffic. **Slices:** protocol schema and frozen digest; offline calculations; metric/instrumentation checks; feature flag adapter only when existing; simulated end-to-end experiment. **Eval:** invalid denominator/SRM risk detected, missing guardrail blocks, low-traffic case chooses credible non-A/B method, no production action by default. **Handoffs:** implement, analyze, release/operate.

### 9.5 `analyze-experiment`

**Job:** assess what the data supports, what remains uncertain and whether the preregistered decision criteria were met. **Inputs:** frozen protocol, data snapshot/query versions, assignment/exposure logs, metric definitions, deviations, context. **Outputs:** ExperimentResult with data-quality receipts, effect estimates and uncertainty, guardrails, deviations, interpretation, recommendation and explicit decision required. **Sensors:** sample ratio mismatch (when randomized and meaningful), duplicate assignments, exposure joins/loss, missingness, unit mismatch, baseline balance diagnostics, analysis window and sample stopping rule, confidence intervals/credible intervals as appropriate, multiple comparison adjustment if specified, guardrail changes, reproducible query and statistical library versions. **Neural:** interpret practical significance, tradeoffs, biases, novelty and generalization; distinguish descriptive and causal claims, qualitative signals and statistically estimated effects. **Gates:** invalid data/protocol cannot yield confirmatory success; post-hoc segment findings exploratory; stopping/peeking violations disclosed; inconclusive ≠ no effect; no automatic ship or policy change. **Slices:** offline simulated datasets and reference results; validators; analysis adapter; report and decision link; optional recurring outcome evaluation. **Eval:** seeded SRM, missing data, harm guardrail, null underpowered and healthy positive cases; compare numeric estimates against known reference; test conclusions for correctness and caution. **Handoffs:** decision, discovery, status, release. Include sample size and uncertainty rather than a scalar confidence score.

### 9.6 `prototype-solution`

**Job:** build the smallest artifact that answers a specific design or feasibility question. **Inputs:** hypothesis, target task, budget/timebox, disposable vs evolutionary policy. **Outputs:** PrototypePlan, artifact/preview, observations and explicit recommendation; mark experimental code and non-production limits. **Sensors:** fixture/demo launch, test tasks, accessibility/basic security where relevant, performance measurement for spikes, dependency/licensing inventory. **Neural:** choose fidelity appropriate to risk, prioritize unknown over polish, use Pocock `prototype` and discovery assumption testing. **Gates:** hypothesis and learning goal explicit; no production integration or real user data without authorization; timebox and disposal criteria; results tied to actual observations. **Slices:** plan/receipt profile of experiment; isolated workspace; usability/technical spike fixture. **Eval:** chooses mock for uncertain workflow vs thin implementation for performance; refuses to present prototype as production-ready. **Handoffs:** experiment analysis, design, groom, decision.

### 9.7 `design-experience`

**Job:** specify understandable task flows, states and accessible behavior before building. **Inputs:** user outcome, domain language, design tokens, accessibility and platform constraints, research. **Outputs:** ExperienceContract with route/surface IDs, user task, state transitions, content/copy refs, interaction/focus rules, responsive cases, proposed design and review questions. **Sensors:** design token existence, state graph reachability, required state checklist, contrast calculations for declared colors, copy glossary matches; these don't prove usability. **Neural:** compare alternatives, reduce cognitive load, select information hierarchy and feedback, anticipate errors, model keyboard and screen reader flows. Borrow Impeccable as critique guidance; use existing design system rather than force a new one. **Gates:** essential task and state transitions represented; unknown design/copy decisions explicit; no invented token; stakeholder/user validation where needed; accessibility acceptance criteria traceable. **Slices:** existing groom UI-state profile; state graph; design token adapter; separate skill only if distinct measured value. **Eval:** missing empty/error/focus-return states found; healthy minimalist design not burdened with unnecessary interactions. **Handoffs:** groom, implementation, experience-review. Backlog 58–61 and 120–121 overlap.

### 9.8 `design-architecture`

**Job:** choose boundaries and implementation seams that satisfy functional and quality constraints and can evolve. **Inputs:** domain model, quality attributes, existing architecture facts, requirements, constraints and alternatives. **Outputs:** ArchitectureProposal with components/ports, dependencies, relevant quality scenarios, tradeoffs, migration slices, invariant candidates and ADR references. **Sensors:** current dependency graph, public APIs, code symbols, deployment topology, measured latency/load where available, compatibility checks; no invented performance. **Neural:** reason about deep modules, coupling, locality, domain boundaries, simple options vs speculative abstractions; use quality attribute scenarios and evolutionary architecture fitness functions; adopt Pocock codebase-design and architecture audit. **Gates:** explicit problem and alternatives; accepted decisions honored; declared rules executable where possible; no new service/tech without tradeoff and authority; proposed vs existing distinguished; migration reversibility and risk. **Slices:** proposal schema; graph and seam facts; ADR→fitness predicate; validation fixtures; evaluate design quality independently from code quality. **Eval:** healthy modular monolith retained when sufficient; forbidden dependency and compatibility tradeoff identified; no unnecessary interface for single use. **Handoffs:** model-domain, record-decision, groom, tests, audit.

### 9.9 `design-interface`

**Job:** design and evolve public API/event/data boundaries without breaking known consumers. **Inputs:** domain model, interface schema, consumer contracts, version/deprecation policy. **Outputs:** InterfaceChange, native schema, compatibility and migration plan, contract-test obligations. **Sensors:** OpenAPI/AsyncAPI/JSON Schema/ODCS validation, schema diff, oasdiff or native language compatibility checks, consumer contract tests (Pact where appropriate), serialization examples, version and consumer inventory. **Neural:** clarify semantics, errors, idempotency, authorization, units, ordering, pagination and evolution; distinguish syntactic compatibility from semantic change. **Gates:** schema valid; known breaking change requires explicit version/migration decision; consumer test coverage and unknown consumers visible; sensitive fields classification; rollback and deprecation. **Slices:** profile of architecture; adapter to native schema; compatibility fixtures; consumer contracts. **Eval:** optional additive field accepted only under applicable consumer policy; changed unit or enum semantics flagged even if structural schema unchanged. **Handoffs:** groom, data companion, tests, review, release.

### 9.10 `plan-delivery`

**Job:** split a large outcome into independently verifiable vertical slices, order dependencies and identify safe overlap. **Inputs:** ready spec(s), domain/architecture facts, WorkGraph, constraints, team capability and rollout needs. **Outputs:** DeliveryPlan DAG with slice IDs, outcomes, obligations, read/write estimates, dependencies, integration points, test and release strategy; optional tracker projection. **Sensors:** graph cycle/topological validation, AC coverage, scope overlap, required capability availability, existing PR/blocker state, symbol-impact candidates. **Neural:** choose thin end-to-end slices and sequence value/risk reduction, distinguish truly independent work from shared seam; learn from Pocock to-tickets/wayfinder and vertical TDD, not agent count. **Gates:** every mandatory obligation assigned; dependency reasons documented; no ambiguous “parallelizable” guarantee; work graph current; integration checkpoints explicit; no issue creation or branch dispatch without authorization. **Slices:** extend prompt slice DAG and survey; tracker adapter with exact approval; evaluate before standalone skill. **Eval:** independent documentation and behavior tasks may overlap safely, incompatible schema changes serialized, cycles block, all obligations accounted for. **Handoffs:** implement, survey, status, release.

### 9.11 `design-tests` — early shared verification primitive

**Job:** translate obligations and risk into effective executable oracles, not maximize coverage count. **Inputs:** SpecContract, relevant domain invariants, existing tests/seams, test policy. **Outputs:** TestPlan, AC→scenario→test mapping, test fixtures, oracle and expected red evidence, deferred/non-testable cases. **Sensors:** test inventory, execution report, assertions/coverage candidates, red/green outcome bound to snapshots, targeted mutation/property results, fixture validity and flakiness. A test ID must resolve to executed test, not merely file name. **Neural:** select unit/integration/contract/end-to-end tests by boundary and cost; choose behavioral seams; boundary and negative cases, metamorphic relations where no exact oracle, property generators from invariants. Adopt Pocock's vertical red-green-refactor and Superpowers TDD discipline. **Gates:** every mandatory testable AC has adequate oracle proposal; red failure attributable to behavior, no weakened assertion hidden, no skipped/zero tests green; non-testable disposition authorized; no production test effects without permission. **Slices:** AC mapping and fixture schema; red/green receipts; property/mutation selective adapters; integration with prompt/implementation/review. **Eval:** tautological test, wrong failure reason, stale result and missing negative case detected; healthy integration test accepted. Measure mutation kill and false confidence, time and tokens, not coverage alone. **Handoffs:** prompt, implementation, diagnosis, review.

### 9.12 `diagnose-defect`

**Job:** find root cause through discriminating evidence before applying fixes. **Inputs:** failure report/logs, reproduction environment, expected behavior, recent changes, relevant domain/architecture. **Outputs:** Diagnosis with reproduction, competing hypotheses, experiments, evidence chain, suspected/confirmed root cause, repair contract and regression test. **Sensors:** exact error/stack trace, version/environment, minimal repro, failing test, `git bisect` with deterministic oracle when applicable, tracing/logs, controlled probes, changed-symbol graph. Don't read secrets or reproduce destructive actions on production. **Neural:** systematic debugging (Superpowers) and Pocock diagnosing-bugs: observe, generate alternatives, predict discriminating observations, test one variable at a time, explain mechanism. **Gates:** reproduction or explicit inability; root cause not marked confirmed without supporting discriminating evidence; fix scope authorized; regression verification; diagnostic probes reversible and safe. **Slices:** diagnosis schema and test loop; reproducible fixture; evidence collector; optional bisect and tracing adapters. **Eval:** misleading symptom vs real cause, nondeterministic repro, multiple plausible hypotheses, regression detected; no shotgun edits. **Handoffs:** design-tests, implement, incident, learning.

### 9.13 `refactor-safely`

**Job:** improve structure while preserving declared observable behavior. **Inputs:** DebtRegister/architecture finding, current public behavior and tests, allowed scope. **Outputs:** RefactorPlan, behavior baseline, change receipt and equivalence evidence. **Sensors:** characterization tests, differential or golden comparisons, API schema diff, architecture rules, performance measurement only when relevant. **Neural:** choose smallest deepening/seam improvement, preserve semantics, avoid unrelated cleanup; apply Ousterhout and Pocock architecture concepts. **Gates:** explicit preserved contracts, baseline established, no unauthorized behavior/API changes, comparable before/after checks, no silent test weakening. **Slices:** implementation profile, characterization adapters, targeted mutation/regression fixture. **Eval:** refactor with intentional unchanged behavior succeeds; changed exception or ordering fails; no broad restructuring justified solely by metrics. **Handoffs:** audit, implementation, review.

### 9.14 `assess-security-risk`

**Job:** reason about assets, trust boundaries, abuse cases, privacy and mitigations proportional to risk. **Inputs:** domain/architecture and data flows, change, project security/privacy policy, environment. **Outputs:** ThreatModel, required security obligations, residual risks, test plan and approval needs. **Sensors:** secret/SCA/SAST results, dependency/SBOM, policy config, auth checks, data classification, permission and exposed interface diff. Reuse existing scanners; CVE match is a candidate requiring reachability/context, not automatic exploitation proof. **Neural:** use STRIDE or abuse-case reasoning as prompt structure, assess access boundaries and least privilege, propose mitigations, identify missing threat assumptions. **Gates:** high-risk unresolved security obligation blocks release; accepted residual risk explicitly authorized; no scanner installation or external attack testing without approval; secrets/PII redacted; no certification claims. **Slices:** risk profile in review/groom, threat model schema, positive/negative fixtures, specialized skill if measured. **Eval:** tenant isolation defect and missing authorization found; false positives on test fixtures avoided; unknown reachability explicit. **Handoffs:** design, spec, tests, review, release.

### 9.15 `prepare-release`

**Job:** establish that a specific artifact is ready for an authorized environment, with rollback. **Inputs:** verified ChangeReceipt/ReviewVerdict, artifact digest, environment and deployment policy, migration/compatibility, SLOs, release authority. **Outputs:** ReleasePlan, readiness decision, rollout/rollback steps, authorized DeploymentReceipt if execution separately requested. **Sensors:** CI status against exact merge/build artifact, checks and signatures where configured, dependency/SBOM, migration dry run and backup verification, environment readiness, feature flag and health probes, artifact identity. **Neural:** select progressive rollout, interpret migration risk, draft concise release notes and communicate constraints; DORA/Google SRE and supply-chain attestations provide patterns. **Gates:** current review, build identity and required checks; approvals bound to environment/artifact; rollback feasible or explicitly accepted; guardrail thresholds and abort criteria; no automatic production deployment. **Slices:** read-only readiness first; artifact binding; deployment-provider adapter with dry run; canary/rollback receipts only after authority model. **Eval:** wrong artifact or stale status blocked, irreversible migration escalated, green healthy release plan authorized only by correct owner. **Handoffs:** operation, outcomes, status, decision.

### 9.16 `observe-product-outcomes`

**Job:** determine whether shipped work improved intended outcomes and detect adverse signals, without confusing correlation with causation. **Inputs:** release/experiment refs, product outcome and metric versions, time windows, cohorts and baseline. **Outputs:** OutcomeObservation, guardrail status, metric quality evidence, trend and recommendation to investigate/iterate/retain/retire. **Sensors:** versioned analytics queries, exposure/rollout timestamps, sample/coverage and denominator, seasonality/context metadata, SLO and incident signals. **Neural:** interpret outcome movement, unintended effects and plausible confounders, recommend next evidence rather than overclaim. **Gates:** metric units/grain/window comparable; missing data not zero; causal attribution only with valid design; no automatic feature removal. **Slices:** MetricDefinition and offline query fixtures; release link; status integration; periodic evaluation only by explicit external automation. **Eval:** metric definition drift invalidates comparison, simultaneous release confounds conclusion, clear guardrail regression surfaced. **Handoffs:** discovery, experiment, decision, operations.

### 9.17 `operate-and-recover`

**Job:** observe operational health, diagnose incidents, propose safe mitigation and verify recovery. **Inputs:** SLO policy, alerts, deployment history, authorized environment, incident role. **Outputs:** IncidentRecord, mitigation proposal, recovery evidence and follow-up learning. **Sensors:** telemetry/SLI, alert timestamps, deployment digest, logs/traces, synthetic probes, recovery and rollback verification. **Neural:** prioritize impact and mitigation over blame, reason about causality and competing hypotheses, communicate status. Learn from Google SRE error budgets and blameless postmortems. **Gates:** read-only default; production action requires explicit runbook/authority, bounded scope and stop criteria; destructive actions separately approved; recovered only with observed SLO/probe evidence; root cause unknown if not proven. **Slices:** read-only incident snapshot, diagnosis reuse, runbook proposal, controlled rollback adapter if needed. **Eval:** stale alert, false recovery, noisy incident and missing permissions; no unapproved changes. **Handoffs:** diagnosis, release, policy learning and outcomes.

### 9.18 `retire-capability`

**Job:** deprecate and safely remove features, interfaces, dependencies or data products when value/risk supports it. **Inputs:** usage/consumer evidence, ownership, contract and retention policy, deprecation decision. **Outputs:** RetirementPlan, migration/communication, deletion or disablement steps, verification and rollback/retention disposition. **Sensors:** reference/consumer graph, usage with coverage limits, compatibility, feature flags, dependency inventory, data retention and backup policy. **Neural:** identify affected users and safe alternatives, plan phased retirement, weigh maintenance savings against hidden consumers. **Gates:** zero observed usage not proof of no users; explicit authority and retention obligations; migration/deprecation windows; reversible disable before deletion where feasible; no destructive data deletion implicitly. **Slices:** architecture/release profile; usage evidence; staged migration fixtures. **Eval:** hidden consumer unknown blocks confident deletion; healthy obsolete internal code removed within authorized scope; required retention preserved. **Handoffs:** discovery, release, interface design, audit.

### 9.19 `improve-capability`

**Job:** turn evidence of recurring errors or costly rules into measured improvements to skills and project policies. **Inputs:** EvalReport, correction events, review/incident evidence, existing policy, cost and false-positive history. **Outputs:** PolicyProposal or SkillChangeProposal, discriminating fixtures, baseline/experiment, authorized promotion or retirement decision. **Sensors:** existing eval harness and isolation/leak detection, contract tests, transcript/tool evidence, mutation, skill hashes, staleness and cost, correction contract. **Neural:** distinguish recurring defect from one-off preference, identify cheapest intervention (better instructions, sensor, contract, tool or deletion), explain tradeoffs. Borrow Anthropic skill-creator comparative evaluation and Superpowers pressure testing; preserve your stronger deterministic oracles and negative controls. **Gates:** no self-modifying live policy; change approved by owner, test on held-out positives/negatives, report invalid runs separately, no promotion on benchmark contamination or unmeasured claims; repeal rules in separate review. **Slices:** reuse tasks 132/137–139; one correction proposal pilot; policy candidate fixtures; A/B improvement report; explicit promotion. **Eval:** ambiguous correction stays pending, one-off preference not universal rule, recurring validated defect yields narrow rule, healthy case false positive prevents promotion. **Handoffs:** tighten, bootstrap, all skills.

### 9.20 `evaluate-ai-system` (optional domain profile)

**Job:** evaluate probabilistic AI product behavior using representative tasks, grounded oracles and risk-specific checks. Not the same as evaluating a SKILL.md. **Inputs:** target task, system/model/prompt/tool versions, data governance, representative corpus, expected behaviors and risk. **Outputs:** AI EvalPlan/EvalReport, capability/quality limits, failure taxonomy and release recommendation. **Sensors:** deterministic exact/structural checks, execution outcomes, tool traces, retrieval provenance, latency/cost, safety/PII checks, calibrated human/model judgments. **Neural:** define useful task distribution, inspect errors and counterexamples, interpret tradeoffs and judge ambiguity. **Gates:** held-out isolation, no private test leakage, judge calibration, model/provider failures separate, subgroup/coverage limits, no broad safety guarantee; explicit human approval for consequential deployment. **Slices:** reuse eval harness conventions, product-specific adapter, small held-out corpus; no duplicate generic evaluator. **Eval:** hallucinated reference, tool failure, healthy alternate wording, partial evidence, distribution shift. **Handoffs:** design-experiment, review, release, outcomes.

### 9.21 Data product lifecycle (companion-first)

The repository previously measured ODCS companions and chose not to create local data skills (SPEC-0085). Preserve that empirical choice. The missing capability is interoperability with product/engineering assurance, not another data contract standard. Proposed profiles:

| Job | Native tools/contracts | Gates / evaluation |
|---|---|---|
| design-data-contract | ODCS + Data Contract CLI; ODPS for product metadata | schema/semantic terms, ownership, grain/units, compatibility, quality obligations; additive vs breaking examples |
| test-data-quality | existing dbt tests, SQL assertions, native contract tests, Great Expectations/Soda where installed | uniqueness, null, referential integrity, reconciliation and business invariants; explicit sampling/window; seeded duplicate join case |
| review-data-pipeline | SQL AST/lineage where available, existing pipeline tests | grain/cardinality, idempotency, late data, schema evolution, privacy, recovery; healthy negative controls |
| migrate-data-pipeline | old/new output comparisons, typed semantic mapping, differential tests | equivalence by business grain/key, tolerance policy, replay/backfill, staged cutover, rollback; compare SAS/Databricks semantics only when applicable |
| operate-data-product | quality SLO, lineage, freshness, data observability | late/missing data not green; reprocessing authorized and bounded; consumer impact and recovery |
| assess-data-product | ODPS, consumer evidence, SLO/contract results | fitness for intended consumer, evidence not maturity theater; no invented usage |

Use existing data corpus (tasks 78, 81–86) for adapters and discriminating examples. Native ODCS/ODPS schemas stay canonical; map their test results into EvidenceReceipt. Approve local skill only if companion + shared adapters demonstrably fails a meaningful job.

## 10. Worked lifecycle: draft recovery, from hypothesis to outcome

All values in this example are hypothetical, not measurements. The example deliberately separates product learning from code correctness.

### 10.1 Discovery and domain language

A feedback note says a user lost a partially completed form when the tab closed. Capture it as IDEA-01. Discovery produces OPP-01: interrupted form completion, with this one observation and explicit limits (frequency and affected population unknown). Domain modeling distinguishes Draft (unsubmitted user-owned state) from Submission (accepted immutable event); SensitiveField is a classification, not merely a name pattern. Decision frontier asks retention window, sensitive fields and cross-device behavior. Product owner explicitly selects local recovery, excludes cross-device sync, defines retention and privacy constraints. Record DEC-01, including why alternatives were rejected.

### 10.2 Hypothesis and experiment dialect

```yaml
kind: Hypothesis
id: HYP-01
opportunity: OPP-01
population: eligible users who begin the form
intervention: local draft recovery
comparison: current form behavior
prediction: completion rate increases by at least 0.03 absolute
metric: MET-completion@1
falsification: evidence excludes a practically meaningful improvement under the chosen design
assumptions:
  - interruptions contribute to abandonment
  - users can understand the restore affordance
owner: product-owner
```

For a small user base, start with five to eight targeted usability sessions as an illustrative recruitment plan, not a statistically powered sample: can participants resume a deliberately interrupted task without help, and do they understand deletion? Record actual task outcomes and observations, not fabricated results. Decide whether to invest in engineering. If a randomized experiment becomes justified, design a separate frozen protocol.

```yaml
kind: MetricDefinition
id: MET-completion
version: 1
grain: eligible assigned user
numerator: assigned users completing the form within 7 days
denominator: eligible assigned users
unit: proportion
direction: higher_is_better
window: P7D
aggregation: ratio_of_counts
missing_policy: investigate missing assignment or telemetry; do not silently exclude
```

Example metric has an intention-to-treat denominator; exposure-based secondary analysis needs a separate estimand. Protocol below is a sketch, not authorization to run or a completed statistical plan.

```yaml
kind: ExperimentProtocol
id: EXP-01
hypothesis: HYP-01
mode: randomized_ab
assignment_unit: user
allocation: {control: 0.5, treatment: 0.5}
primary_metric: MET-completion@1
minimum_effect_absolute: 0.03
guardrails:
  - metric: MET-client-errors@1
    maximum_acceptable_increase: 0.005
  - predicate: draft.sensitive_fields_not_persisted
    required: true
analysis:
  estimand: intention_to_treat
  method: difference_in_proportions
  stopping_plan: fixed_sample_predeclared
  sample_size: null  # blocks freeze until baseline/power inputs resolved
  interval_level: 0.95
  multiplicity: primary_metric_only_confirmatory
status: draft
```

A validator rejects freeze while sample size, eligibility, baseline assumptions, exposure logging, retention/privacy, stopping and rollout authority are incomplete. Example: if baseline completion is 40%, target 43%, a simple independent two-arm normal approximation with 5% two-sided alpha and 80% power gives roughly 4,240 users per arm (round upward and use validated calculations; clustering, missingness and sequential methods change this). If traffic cannot support that sample, use another design or explicitly accept limited inference; never lower the evidence bar after seeing outcomes.

### 10.3 Spec, implementation and verification

Spec contains AC-01 restore draft after reload; AC-02 delete persisted state after submission; AC-03 never persist sensitive fields; AC-04 expiry follows approved retention. Model extracts typed obligations from approved text, human/semantic check validates meaning, then deterministic comparator verifies IDs/qualifiers. Prompt declares `src/forms/drafts/**`, associated tests and permitted config as write set; `src/forms/schema.ts` as existing read dependency. Test plan has positive recovery and negative sensitive persistence, expiry boundary and successful-submission removal. Red evidence must show missing behavior, not inability to import. Implementation uses typed domain classification and filters sensitive fields at persistence boundary. Review checks code, tests and browser behavior; optional mutation removes sensitive filter and must be detected by regression test for high-risk profile.

Example policy:

```text
ready(SPEC-01) = structural_valid && blocking_questions_closed && meaning_authorized
implementation_complete = current_contract && scope_pass && mandatory_tests_pass && all_ac_dispositioned
review_allow = implementation_complete && current_review_evidence && no_blocking_findings
release_allow = review_allow && exact_artifact_verified && environment_authorized && rollback_ready
```

If AC-03 absent in prompt, stop before edits; if tests run against prior snapshot, invalidate receipt; if all checks pass but reviewer notices sensitive data logged rather than stored, semantic rejection remains possible. Release authority remains distinct.

### 10.4 Learning

After release, a result report may conclude effect estimate is +1 percentage point with interval spanning negative and practically meaningful positive values: inconclusive, not proof of no benefit. A guardrail breach triggers policy-defined stop/rollback; data quality failure invalidates confirmatory analysis. Product owner decides retain, iterate, rollback or collect more evidence. Update Opportunity and record rationale; no automatic scope expansion. If recurring review errors involve stale evidence, propose a narrow new predicate, test positives/negatives and promote only after approval.

## 11. Implementation roadmap and backlog strategy

Each milestone produces a usable vertical slice with its own go/no-go, not a commitment to all later work. Estimates below are relative implementation complexity, not delivery time promises. Do not reopen paused work or expand PDLC without approval. Existing task numbers are anchors from the inspected tree, not verified task completion states.

| Work package | Work packages (dependency order) | Exit / decision gate | Complexity |
|---|---|---|---|
| AS-0 evidence kernel | 0.1 inventory existing helpers/receipt shapes and task 129; 0.2 glossary + schema/result semantics; 0.3 subject snapshot + scope matcher; 0.4 capture/validate adapter for spec hash, harness state, diff; 0.5 trust model + isolated package test | offline clean/bad/stale/malformed/forged fixtures distinguish results; no forced skill changes | S–M |
| AS-1 review assurance | 1.1 evidence packet (130); 1.2 pure gate; 1.3 adapt existing review output; 1.4 actual check execution/AC disposition; 1.5 comparative eval and protected CI pilot | invalid approval impossible within enforcing boundary, healthy case allowed, costs reported | M |
| AS-2 execution contracts | 2.1 spec/prompt sidecar and render; 2.2 read/write and DAG validator; 2.3 test mapping and snapshot receipts; 2.4 completion transition; 2.5 counterexample repair | stale contract, missing dependency, out-of-scope edit and unsupported completion blocked; legacy portability retained | M–L |
| AS-3 domain/decision integrity | 3.1 reuse decision/correction contracts 137–139; 3.2 domain glossary/model; 3.3 external decision frontier; 3.4 obligation preservation pilot (134–136); 3.5 groom readiness | one real spec traverses pipeline without loss; unresolved material question cannot be silently closed | M–L |
| AS-4 reusable project facts | 4.1 WorkGraph/Git adapter; 4.2 collector (127); 4.3 capabilities slots/boot plan (128); 4.4 status projection; 4.5 isolated packaging | three consumers reuse same typed facts; correct partial behavior; idempotent bootstrap | M |
| AS-5 discovery & experiment loop | 5.1 opportunity/evidence/hypothesis; 5.2 MetricDefinition; 5.3 frozen protocol + quality/stat validators; 5.4 synthetic analysis; 5.5 one real low-risk discovery experiment | hypothesis→protocol→result→decision complete; invalid data cannot imply success; no forced A/B | M–L |
| AS-6 engineering depth | 6.1 language scanner receipts and measured corpora; 6.2 architecture and domain invariant checks; 6.3 docs claims; 6.4 test design/diagnosis; 6.5 experience review/design where benefit shown | targeted seeded defects improve without false findings on healthy negatives; no duplicate native tool rules | L, split |
| AS-7 release/operations | 7.1 interface compatibility; 7.2 release readiness artifact binding; 7.3 outcome observation; 7.4 read-only incident/retirement profiles; 7.5 optional authorized rollout adapter | stale artifact and unauthorized environment rejected; outcome evidence separate from release; recovery proven by probes | M–L |
| AS-8 learning & remaining workflows | 8.1 correction→policy pilot; 8.2 ratchet and gate cost review; 8.3 capture/process receipts; 8.4 sync state machine; 8.5 selective AI/data companion integration | recurring defect yields approved tested rule; low-value checks retired separately; no needless catalog growth | M–L |

The local work-package IDs above use `AS-0`–`AS-8` to avoid colliding with the canonical portfolio milestones `M0`–`M11` in roadmap #83. AS-5 discovery is not contingent on completing all delivery tooling: after the AS-0 evidence envelope and minimal decision authority from AS-3, its offline artifacts can be built in parallel by a human or one session. Similarly, the Git collector can proceed after AS-0. Prioritize by expected reduction in severe false approvals, downstream reuse, frequency of pain, dependency readiness and cost; avoid spurious numerical scores until empirical inputs exist.

### 11.1 First five actionable work items

1. **Freeze evidence semantics, not all schemas.** Inventory existing helpers and choose one common result vocabulary; write an ADR proposal explaining observation vs judgment and trust assumptions. Create JSON Schema for subject/receipt plus pure validators. Acceptance: valid fixture accepted, missing/stale/malformed rejected, unknown never converted to pass. No skill instructions changed.
2. **Review evidence packet offline.** Build minimal collector for Git snapshot, changed paths, applicable test/check result, spec hash. Use synthetic fixtures first; actual test result captured by trusted verifier, not model. Acceptance: identical subject and inputs deterministic where appropriate; actual scope escape recorded; test failure/skip/zero distinguished.
3. **Pure review gate.** Input packet + policy + semantic finding disposition; output allow/deny/incomplete/approval required. Test exhaustive small truth table and property that adding required unknown cannot turn deny/incomplete into allow (exceptions separately verified). Acceptance: model APPROVE plus known red gate denies; malformed or stale evidence cannot allow; healthy control allows.
4. **One real review integration.** Add optional sidecar/script to `review-code` preserving routing description; run in isolated skill installation and existing harness. Acceptance: three offline discriminating cases plus one authorized local review; compare B/C/E arms below; if no benefit, stop or revise. Do not claim merge protection until CI/ruleset enforces it.
5. **Implementation consumes review-compatible evidence.** Introduce minimal ImplementationContract with source digest, read/write distinction, AC IDs; implement scope and freshness gate. Acceptance: existing add vs extend fixture distinguished; AC lost fails; allowed new file works; no unnecessary mandatory full lifecycle artifacts.

### 11.2 Suggested PR granularity

One observable change per PR: schema + fixtures; pure predicate + tests; one adapter + parity; one consumer integration + behavior eval. Separate authoring, evaluation changes, oracle amendments and policy approvals. Preserve old artifact readers for at least a documented transition interval; add explicit migration tests rather than silently rewriting existing specs. Keep new contract/fixture source hashes in evaluation metadata. Follow repository contribution/policy requirements; this document is not itself authorization to execute any PR.

## 12. Evaluation and research methodology

### 12.1 Separate engineering and behavioral verification

| Layer | Method | Cost / reason |
|---|---|---|
| Domain contract | unit tests, boundary cases, property tests, schema fixtures | offline; exact oracle |
| Tool adapter | temporary Git repo, synthetic datasets, runner reports, malformed/timeout fixtures | offline; real tool semantics |
| Composition | producer→consumer replay, stale inputs, incompatible schema, exception handling | offline; proves handoff behavior |
| Enforcement | isolated sandbox/CI integration, adversarial policy/receipt edits | offline/CI; proves trust boundary |
| Neural capability | controlled model comparisons with held-out tasks | paid; only when judgment/routing matters |
| Product effectiveness | discovery/experiment and outcome evidence | real usage only with approval and privacy |

Test contract migrations, deterministic ordering, idempotence, concurrency, symlink traversal, path normalization, duplicate IDs, stale snapshots, timeouts, invalid JSON, redaction, permission denial, malicious tool output and unknown applicability. A schema validator is not a semantic validator; test both. For security-relevant checks, include tests that attempt to bypass the verifier rather than only obedient agent behavior.

### 12.2 Experimental arms and controls

- A: model without skill (existing deny-layer/isolation controls).
- B: unchanged current skill and tools.
- C: current skill + deterministic evidence collector.
- D: collector + structured output contract, advisory validation.
- E: collector + contract + enforced gate; optionally F counterexample repair if separately justified.

Keep tasks, fixtures, models, temperature/seed where supported, environment, allowed tools and budgets comparable. Randomize run order; report provider aborts, stalls, loading failures and isolation leaks separately, not as clean behavior. Measure intent-to-treat availability and conditional performance when loaded; don't discard failures to improve headline result. Use existing eval harness and `scripts/lib/evals`, `check-eval-run`, `check-evidence`, `check-staleness`, `check-tdd-signature`, controlled language, decision replay and correction proposal corpora. Existing tasks documenting leakage, transcript judge limitations and provider aborts are reasons to preserve rigor. Do not reuse gold outputs in prompt or fixture directories accessible to candidate. Freeze corpus and oracle before evaluation; if oracle changes, rerun comparable arms. Small samples screen hypotheses, not prove superiority. Report paired differences and uncertainty; sample size based on desired discrimination and budget; stop on predefined futility or cost criteria rather than cherry-pick runs.

### 12.3 Metrics and promotion policy

Primary metrics: false approval (bad cases accepted / bad valid cases), false refusal (healthy cases blocked / healthy valid cases), unsupported findings, lost/weakened obligations, unauthorized write attempts and actual effects, stale evidence accepted, decision hallucination, valid handoff rate, seeded-defect detection. Secondary: median/p90 cost, latency, tool calls, context tokens, repair rounds, user questions, artifact maintenance burden. Report exact denominators and invalid-run rate. For user-facing outcomes consider NASA-TLX or short task-load instrument as optional paired human study; do not claim lower cognitive load from token reduction alone. Quality guardrails: healthy negative control, known alternate valid solution, model/provider variability, privacy and local tool safety.

Initial promotion criteria (proposed, ratify before running): zero bypasses on mandatory offline enforcement corpus; no false blocking on essential healthy fixtures; observed behavioral improvement or reduced cost on predefined primary metric without material regression; known limitations documented; standalone installation works; no unwanted runtime dependencies; source/license/provenance reviewed. Statistical thresholds for behavioral arms should be defined per corpus and not inferred from small pilots. If an existing skill already meets the job cheaply, don't promote a redundant new skill.

### 12.4 Minimum discriminating fixture inventory

| Family | Positive control | Negative / adversarial |
|---|---|---|
| Evidence | current trusted test receipt | old tree, fabricated producer, zero tests, partial timeout |
| Scope | allowed new file | rename outside scope, symlink escape, untracked edit |
| Obligations | paraphrase with same confirmed typed meaning | dropped negation, changed bound, missing non-goal, source ambiguity |
| Decisions | explicit selected tradeoff | unresolved discussion, stale contradiction, false approval |
| Work graph | independent slices and stack | cycle, unknown base, remote access denied |
| Architecture | healthy deep module | forbidden dependency, shallow abstraction, false duplicate |
| Tests | meaningful failing regression then pass | tautology, setup error, weakened assertions, surviving critical mutation |
| UI | valid accessible task flow | missing label, focus trap, inaccessible preview, subjective false blocker |
| Experiment | clean randomized synthetic data | SRM, missing denominator, early peeking, guardrail harm, low power |
| Release | verified artifact and approved staging | wrong build, production unauthorized, stale rollback evidence |
| Data | safe schema evolution and idempotent rerun | duplicate join, silent semantic unit change, missing backfill reconciliation |
| Learning | recurring defect generalizes | one-off preference promoted, poisoned correction, healthy case fails |

## 13. Context engineering and NSDH boundary

Keep Peritia independent of NSDH. Define a small `CodeIntelligencePort` with optional operations: resolve symbol/reference; enumerate callers/dependencies; retrieve source spans; collect relevant contract/tests; estimate impacted symbols with uncertainty. Inputs specify repository snapshot, language and scope; outputs include stable symbol IDs, source spans, analyzer version, coverage and subject digest. Unsupported languages or missing index return unknown; plain text fallback may suggest candidates but must not be presented as exact reference resolution. Reuse NSDH's future semantic intelligence rather than embedding a second SCIP indexer or universal knowledge graph. This is an integration proposal, not a claim NSDH currently exposes these APIs.

Context selection: construct a minimal task packet from spec obligations, approved decisions, applicable policy, changed/read symbols and tests, relevant findings. Distinguish mandatory from optional context; budget by tokens, relevance, authority and freshness; never drop mandatory safeguards to fit budget (split task or block). Include artifact refs and hashes rather than duplicate entire files. Candidate selection can be neural or graph-based, but required-set coverage is symbolic. Fetch references progressively. Measure context recall for necessary facts, distractor rate, cost and successful task completion. Don't pre-load every skill reference or turn the shared glossary into a giant global prompt.

Future orchestration can compose capability manifests and receipts with a planner, worker and reviewer, but not required now. Repository-local primitives and domain contracts should work in a single human-supervised OpenCode/Pi/Claude Code/Codex session. No agent role gets authority merely by name. A model-generated verdict has the same trust limits regardless of whether generated by a separate agent.

## 14. Research and adoption reference

Sources consulted for this reference (links checked through search/retrieved excerpts on 2026-12-14, unless described as further reading). Mechanisms are adapted, not copied; public documentation or popularity does not establish behavioral superiority. Pin upstream versions and inspect licenses before copying code or distributing companions.

| Source | Relevant mechanism | Concrete adoption / boundary |
|---|---|---|
| [Matt Pocock skills](https://github.com/mattpocock/skills/blob/main/README.md), [grill-with-docs](https://github.com/mattpocock/skills/blob/main/skills/engineering/grill-with-docs/SKILL.md), [ask-matt](https://github.com/mattpocock/skills/blob/main/skills/engineering/ask-matt/SKILL.md) | reusable grilling/domain modeling, user-vs-model invocation, glossary and ADR, vertical TDD and architecture language | shared decision frontier, DDD kernel, test slices; human decisions remain explicit; no forced nested orchestration |
| [Superpowers](https://github.com/obra/superpowers), [verification-before-completion](https://github.com/obra/superpowers/blob/main/skills/verification-before-completion/SKILL.md), [systematic-debugging](https://github.com/obra/superpowers/blob/main/skills/systematic-debugging/SKILL.md), [writing-skills](https://github.com/obra/superpowers/blob/main/skills/writing-skills/SKILL.md) | evidence before claims, root-cause tracing, red-green and adversarial skill tests | gate freshness, diagnosis and pressure fixtures; independently enforce rather than merely instruct |
| [GitHub Spec Kit analyze](https://github.com/github/spec-kit/blob/main/templates/commands/analyze.md), [constitution](https://github.com/github/spec-kit/blob/main/.specify/memory/constitution.md) | cross-artifact coverage and normative principle consistency | stable AC/obligation trace, explicit policy version; avoid mandatory artifact proliferation |
| [Anthropic skill-creator](https://github.com/anthropics/skills/blob/main/skills/skill-creator/SKILL.md) | comparative benchmarking, non-discriminating assertions, variance, description triggers | improve existing evaluations, keep deny-layer and deterministic assertions |
| [Agent Skills specification](https://agentskills.io/specification) | portable skill folders, scripts, references, progressive disclosure | standard packaging, optional sidecar; portability not dependent on a new host |
| [Fowler: Domain-Driven Design](https://martinfowler.com/bliki/DomainDrivenDesign.html) | domain model and strategic bounded contexts | context map, shared kernel and adapters, not microservices by default |
| [Cucumber Gherkin](https://cucumber.io/docs/gherkin/reference/), [better Gherkin](https://cucumber.io/docs/bdd/better-gherkin/) | behavioral examples and explicit preconditions | AC scenarios at meaningful seam; execution only via real binding |
| [Teresa Torres: Discovering Solutions](https://www.producttalk.org/discovering-solutions/) | opportunity-solution tree and assumption tests | hypothesis linked to evidence and outcome; cheap test before implementation |
| [Design Council Double Diamond](https://www.designcouncil.org.uk/resources/framework-for-innovation) | divergent and convergent problem/solution exploration | discovery and design modes, iterative not waterfall |
| Microsoft Research: [pre-experiment](https://www.microsoft.com/en-us/research/articles/patterns-of-trustworthy-experimentation-pre-experiment-stage/), [during](https://www.microsoft.com/en-us/research/articles/patterns-of-trustworthy-experimentation-during-experiment-stage/), [post](https://www.microsoft.com/en-us/research/articles/patterns-of-trustworthy-experimentation-post-experiment-stage/), [SRM](https://www.microsoft.com/en-us/research/publication/diagnosing-sample-ratio-mismatch-in-online-controlled-experiments-a-taxonomy-and-rules-of-thumb-for-practitioners/) | protocol, metric taxonomy, telemetry quality, guardrails, decision tradeoffs | frozen protocols and reproducible results, invalid experiment cannot imply success |
| [JSON Schema specification](https://json-schema.org/specification-links) | schema validation | shared interchange, cross-field/inference rules separately in code |
| [in-toto predicate](https://github.com/in-toto/attestation/blob/main/spec/v1/predicate.md), [validation](https://github.com/in-toto/attestation/blob/main/docs/validation.md) | typed subject-bound evidence and verifier policy | digest-bound receipts; actual signing and trusted producers only when needed |
| [OPA](https://www.openpolicyagent.org/docs), [policy testing](https://www.openpolicyagent.org/docs/policy-testing) | separated, testable declarative authorization | simple pure predicates first; migrate to Rego only if policy complexity/portability demands |
| [OpenTelemetry semantic conventions](https://opentelemetry.io/docs/concepts/semantic-conventions/) | stable shared telemetry vocabulary | operational adapters; no reinvention of trace/metric semantics |
| [Google SRE error budget policy](https://sre.google/workbook/error-budget-policy/), [canarying releases](https://sre.google/workbook/canarying-releases/) | explicit reliability policy and bounded rollout | release/ops gates and rollback; adapt thresholds to actual project |
| [ODCS Data Contract CLI](https://cli.datacontract.com/open-data-contract-standard), [ODPS](https://opendataproducts.org/v4.0/) | standardized data contracts and product metadata | companion-native artifacts + shared evidence adapters, no local clone |

Further reading/tool candidates (not independently benchmarked or deeply audited for this document): Eric Evans, *Domain-Driven Design*; John Ousterhout, *A Philosophy of Software Design*; Ford et al., *Building Evolutionary Architectures*; Kohavi et al., *Trustworthy Online Controlled Experiments*; [MADR](https://adr.github.io/madr/); [RFC 8785](https://www.rfc-editor.org/rfc/rfc8785); [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174); [Hypothesis](https://hypothesis.readthedocs.io/); [fast-check](https://fast-check.dev/); [ast-grep](https://ast-grep.github.io/); [dependency-cruiser](https://github.com/sverweij/dependency-cruiser); [Import Linter](https://github.com/seddonym/import-linter); [OpenFeature](https://openfeature.dev/); [OpenAPI](https://spec.openapis.org/oas/latest.html); [AsyncAPI](https://www.asyncapi.com/docs/reference/specification/latest); [Pact](https://docs.pact.io/); [Playwright](https://playwright.dev/); [axe-core](https://github.com/dequelabs/axe-core); [SLSA](https://slsa.dev/); [AlphaCodium](https://github.com/Codium-ai/AlphaCodium) (test-driven iterative generation; coding problem results do not establish repository-scale benefit). Consider them only for a declared gap, inspect license and compatibility, benchmark against native tools, pin version and record adoption decision. Impeccable remains an exploratory UX companion in your existing backlog, not an endorsed replacement based on evidence here.

## 15. Maintainer checklist and open architectural decisions

Before adopting this reference, explicitly decide:

- Canonical artifact storage: existing Markdown with typed frontmatter/projections vs sidecars for particular contracts; avoid dual authorities.
- Minimum trustworthy execution boundary: local advisory helper vs protected CI verifier; decide which transition is actually enforced and by whom.
- Exact schema version and compatibility policy; strict unknown fields within security-sensitive payloads, explicit extension namespace; migrate via validated adapter.
- Whether shared helpers are copied/generated into independent packages or installed once as a pinned optional dependency; prove isolated distribution works.
- How human approval is represented (existing GitHub review, protected local operation or signed approval), and how scope/digest/expiry bind it. Chat prose alone is not machine-verifiable authority.
- Risk thresholds, required gates, exception owners, review/expiry cadence, and what can never be waived.
- What belongs to Peritia vs NSDH and existing PDLC; share ports/contracts, not governance responsibilities by accident.
- Whether each new capability is a standalone skill, shared model-invoked primitive, profile or companion. Require measured justification.
- Evaluation budget and minimum useful improvements, held-out corpus strategy, cost/latency guardrails and rollback plan.
- Data retention/redaction/access for receipts, experiments and transcripts; local-first defaults, no third-party transmission unless authorized.

**Definition of done for a capability release:** clear user job and near misses; minimum input/output contract; applicable sensors and limitations; positive, negative and adversarial fixtures; explicit gate/authority and degraded behavior; portable packaging; documented handoffs; measured or explicitly unmeasured status; no unsupported performance claim; migration and rollback path; reviewed policy changes. A capability can be advisory by design, but must not claim enforcement it does not possess.

## 16. Scope and limitations

This is an architectural proposal grounded in the prior repository inspection (main tree above, all 18 definitions, catalog, README, AGENTS and selected scripts/backlog structure), not a fresh execution of the entire repository or evaluation corpus. No repo files, issues, policies or branches were modified. Existing helper internals, latest backlog status, branch protection and upstream tool licenses/versions require verification before implementation. External sources support patterns and examples, not a measured ranking of competing skills. All new schema shapes, IDs, commands, experiments, thresholds and priorities are illustrative proposals, not existing repo interfaces or user-approved requirements. The reference is intentionally broader than the initial scope: AS-0–AS-2 are the practical starting point; everything else must earn its adoption through real use and measurement.
