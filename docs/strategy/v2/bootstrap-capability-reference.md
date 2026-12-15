# Evolutionary Project Bootstrap — Capability Reference

**Status:** Proposed design and incremental implementation plan; not approved policy  
**Date:** 2026-12-14  
**Naming note:** Originally produced for the `agent-skills` project, this reference now informs the Peritia V2 strategy; its proposals remain proposed, not accepted decisions.
**Target:** `ricardowendell/peritia` (formerly `agent-skills`), `skills/bootstrap-project-harness/`
**Baseline:** repository main tree `c1f2d63064d3a88b5571c49afe8ee84e32605685`, package 0.10.1, as inspected in the preceding repository review.  
**Related reference:** `AGENT-SKILLS-CAPABILITY-REFERENCE.md` (especially shared evidence contracts, bootstrap, review, implementation and harness evolution).  
**Audience:** maintainers, coding agents, project owners and future capability consumers.

## 1. Executive summary

Bootstrap the next step, not the final system. Replace the current template-completeness model with an evolutionary capability that discovers the repository's actual state, understands the immediate objective and risk, selects the smallest sufficient set of controls, proposes a bounded change, applies authorized changes, and verifies that the resulting environment supports the intended activity.

Retain the existing skill name and portable Agent Skills packaging. Preserve working stack detection, additive configuration, template parity tests, epistemic distinctions in product discovery, and explicit completion evidence. Reuse `tighten-harness` for authorized incremental ratchets. Do not introduce a mandatory workflow engine, multi-agent architecture, graph database or new programming language to implement this redesign.

The fundamental unit is a verified **capability**, not a file, tool installation, maturity label or checklist item. A project may be ready to investigate a hypothesis without being ready to release; it may be ready for a local implementation without being ready to operate a production service. A missing optional control must not block unrelated work. A missing required control must never be reported as a pass.

The proposed evolution is:

```text
Current: stack → canonical template → full checklist → complete/partial
Target:  observations + intent + risk → requirements → gap plan
         → authorized apply → verified capabilities → contextual readiness
         → subsequent evidence → small harness improvements
```

### 1.1 Success outcomes

- Reach the first useful, reproducible result with less setup and less always-loaded context.
- Preserve existing project conventions and tools; avoid unnecessary migrations and duplicated configuration.
- Make durable behavior testable from the first meaningful vertical slice; support credible experimental work without pretending a spike is production software.
- Grow domain language, architecture constraints and documentation from real knowledge and decisions.
- Introduce high-value checks when risk or evidence justifies them; progressively enforce and tighten appropriate checks.
- Never confuse installed, configured, verified and enforced capabilities.
- Produce reusable typed evidence and readiness reports for downstream skills.
- Demonstrate improved outcomes through controlled evaluations, including healthy negative cases and high-risk cases.

### 1.2 Non-goals

- Full SDLC installation by default; automatic migration of existing projects; automatic policy promotion; a universal architecture; automatic product decisions; permanent mandatory spec/prompt documents for every task; autonomous release or merge; proof of good architecture from metrics alone; replacement of NSDH or the existing evaluation harness.

## 2. Baseline and critique

The inspected `SKILL.md` is approximately 541 lines and describes 19 bootstrap steps. Its technical profiles target TypeScript/Node (including detected Bun alternatives) and Python/uv. Its two pillars are technical and product harnesses. Its current inventory script `scripts/harness-state.mjs` reports states such as `empty`, `project-no-harness`, `partial`, `complete`, `ambiguous stack` and `conflict` with distinct exit codes. Template parity and sensor parity fixtures are valuable existing assets.

| Current feature | Retain | Change |
|---|---|---|
| Stack and slot detection | Deterministic detection and explicit collisions | Detect capabilities independently of preferred tools; report evidence, ambiguity and scope |
| Additive-only setup | Preserve existing keys, scripts, hooks and tool choices | Require reviewed, bounded mutations; no blanket empty-slot filling |
| State collector | Read-only, testable inventory | Separate observation from activity readiness; do not break existing exit-code consumers abruptly |
| Technical templates | Proven reusable stack-specific snippets | Select individual capability fragments, not whole-stack bundles |
| Product interview | No invented direction; observed vs hypothesis; candidate vs accepted | Ask only questions that materially affect the next action; no empty stubs |
| Canonical docs | Useful mature taxonomy and explicit ownership | Optional, incremental knowledge layout; existing paths take precedence |
| AGENTS.md | Map-oriented repository contract | Keep short, resolve commands and actual documents, no generic methodology duplication |
| Workflow/pipeline | Explicit approval and evidence requirements | Optional policy projection; no mandatory PDLC or agent host dependency |
| Hooks and CI | Fast feedback, reproducibility | Select by activity, risk and latency; trusted CI for consequential enforcement |
| Fixed complexity/size limits | Potentially useful measurements | Advisory by default unless project policy or evidence warrants enforcement |
| Spec hash and docs checks | Preserve when actual specs/prompts exist | Install only relevant checks; support repository-defined paths |
| Companion skills | Pin, license, consent, evidence | Select by actual capability gap; no automatic installation |
| Final three facts | Technical state, product understanding, next action | Replace structural completeness with scoped readiness and evidence receipts |

Specific issues to address:

1. Empty repository currently triggers full bootstrap although emptiness reveals nothing about intent or risk.
2. Product tree and skipped-question stubs create obligations before there is useful knowledge to record.
3. Python's preference for uv/Ruff can unnecessarily block adoption in repositories with an existing functional Poetry, pip, Black or other stack. Preserve and adapt if supported; otherwise mark unknown/unsupported rather than replace.
4. Some templates impose thresholds (60-line function warning, 200-line file warning, four parameters, complexity 10) without project-specific evidence. The architecture template also risks duplicating numerical limits that actual linter configuration owns.
5. A manifest or syntax smoke is useful but cannot prove that real test discovery, failure propagation, CI enforcement or domain verification works.
6. Optional steps and full-completion wording can conflict; phase-independent completion should cease to be the primary verdict.
7. The workflow template's broad restore suggestion is unsafe if unrelated work exists. Any rollback must be restricted to the bootstrap-owned patch and preserve user modifications.
8. Always-loaded architecture/design documents may be irrelevant to simple changes. Use scoped retrieval instead.
9. The skill's own instructions need progressive disclosure: keep the core focused on decision points; move detailed provider recipes and templates into references and executable helpers.

## 3. Research synthesis and design principles

These sources supply methodological precedents, not empirical proof that this proposed capability is superior. The consolidation uses the preceding research discussion; it is not a new systematic literature review.

| Precedent | Apply to bootstrap | Avoid |
|---|---|---|
| XP and TDD | Small vertical slices, red-green-refactor, rapid feedback, collective clarity | Equating installed test runner with TDD; test-first theater |
| Evolutionary architecture | Protect important characteristics with fitness functions that evolve | Prescribing every architectural boundary on day one |
| Lean Startup / continuous discovery | Explicit assumptions, outcomes, experiments and decision criteria | Treating candidate solutions as committed product requirements |
| Walking skeleton | Establish a thin end-to-end working slice | Building infrastructure for hypothetical future variants |
| DDD | Ubiquitous language, examples, invariants, context boundaries when useful | Mandatory repositories, aggregates, layers or microservices |
| Information hiding / deep modules | Small interfaces that hide real decisions and complexity | Excessive fragmentation driven by line limits |
| Continuous delivery / DORA | Repeatable checks, small batches, reliable integration | Slow hooks and ceremonial gates that are routinely bypassed |
| Documentation as code / ADRs / arc42 / Diátaxis | Knowledge with explicit readers and authoritative ownership | Empty directory trees and duplicated facts |
| Harness engineering | Feedforward guidance, fast feedback, deeper periodic and runtime sensors | Treating longer prompts as enforcement |
| Matt Pocock skills | Domain vocabulary, grilling, vertical TDD slices, architecture seams, setup adapters | Cloning methodology into every AGENTS.md |
| Superpowers | YAGNI, test-first behavior, verification before completion, evidence | Forcing an extensive plan for trivial or disposable work |
| Clean as You Code | Non-regression policies and incremental improvement | Hiding existing critical debt or gaming aggregate metrics |
| Design by contract / in-toto / policy as code | Explicit preconditions, evidence provenance, independent authorization | Building a general policy platform before a narrow predicate proves useful |

### 3.1 Normative design intentions (proposed)

1. Bootstrap the next meaningful action rather than the final project state.
2. Use the smallest sufficient engineering environment; apply YAGNI to tooling, process and documentation.
3. Preserve explicit local decisions, conventions and toolchains.
4. Treat phase, risk, archetype and activity as independent dimensions.
5. Prefer behavioral and reproducible guarantees over structural conformity.
6. Use TDD for durable behavior, reproducible experiments for genuine uncertainty, characterization tests for legacy changes.
7. Grow domain models, terminology and architecture with observed needs.
8. Separate project facts, inferred needs, authorized policy and observed results.
9. Capture knowledge only when useful; keep always-loaded instructions short and project-specific.
10. Use deterministic sensors for observations, symbolic predicates for expressible rules, neural judgment for interpretation, human authority for consequential decisions.
11. Make enforcement risk-proportional; preserve critical safeguards even in exploratory work.
12. Optimize feedback latency and signal quality; allow retirement of ineffective controls through a separate authorized policy change.
13. Reuse existing skills and tooling; compose by artifacts, not mandatory chains of calls.
14. Make plans idempotent, bounded, auditable and reversible where feasible.
15. Keep uncertainty explicit. Unknown or unexecuted is not pass; an unconfirmed hypothesis is not a decision.

## 4. Project evolution: phases, activities, risk and capability profiles

Phases are human-readable descriptions, not a state machine that every project must traverse. Different components of a monorepo may be in different phases. The immediate activity determines requirements; risk overlays can strengthen them at any phase. A mature research system may need excellent experimental assurance without deployment controls.

| Phase | Dominant question | Typical minimum | Typical deferred controls |
|---|---|---|---|
| H0 Explore | Is a problem, idea or technique worth pursuing? | Scoped hypothesis, reproducible command, dependency inputs, fixture/evidence provenance, safe secret handling | Full product docs, release automation, general architecture rules, broad coverage targets |
| H1 Establish | Can one useful durable vertical slice work? | Basic repo hygiene, test runner, behavioral test, relevant compiler/lint, one verification command, product purpose | Extensive ADRs, broad dependency constraints, mutation testing |
| H2 Evolve | Can behavior grow without rising change cost? | Existing baseline plus relevant domain invariants, boundary checks, integration tests, contextual specs, ADRs as warranted | Public-release and production controls if not applicable |
| H3 Deliver | Can external consumers receive a reliable artifact? | Applicable trusted CI, packaging, compatibility, security, migrations/rollback, release verification | Operational controls not relevant to a library or offline CLI |
| H4 Operate | Is the system reliable and achieving intended outcomes? | Applicable health/telemetry, SLOs, operational response, recovery verification, outcome measurement | Controls not justified by service type or risk |

### 4.1 Activities

Activities are composable, scoped intents: `investigate_hypothesis`, `implement_vertical_slice`, `fix_defect`, `refactor`, `change_contract`, `integrate_change`, `release_artifact`, `deploy`, `operate_service`, `adopt_existing_repo`, `improve_harness`. A user may declare multiple activities, but a readiness result must name exactly which activity and scope it evaluates.

### 4.2 Archetypes

| Archetype | Distinctive requirements when applicable |
|---|---|
| Research / experiment | Frozen protocol, reproducible environment, dataset/fixture integrity, held-out evaluation, outcome interpretation |
| CLI | Exit codes, stdout/stderr, filesystem isolation, dry-run for risky operations, help/usage contracts |
| Library / SDK | Public API, semver policy, package/consumer smoke, supported versions, compatibility |
| Web application | Behavioral browser tests, accessibility, UI states, responsive behavior, actual design tokens |
| Backend service | API contracts, integration, persistence and migration safety, authorization, service reliability |
| Data product / pipeline | Schema/contract, quality invariants, idempotency, lineage, replay/backfill, semantic equivalence |
| Infrastructure | Plan/apply distinction, drift, policy, environment isolation, rollback/recovery |
| Agentic / AI system | Eval corpus, model/config provenance, budget, tool permissions, injection resistance, failure classification |
| Mixed / monorepo | Per-component providers, shared contracts, dependency topology, scoped verification |

### 4.3 Risk overlays

Use explicit `present | absent | unknown` rather than defaulting unanswered risk questions to false. Examples: sensitive data, credentials, public network, financial calculations, destructive operations, shared mutable state, authorization, external consumers, irreversible migration, regulated obligations, production responsibilities, untrusted input, model/tool autonomy.

Unknown risk triggers a focused question or conservative restriction where material. A user may authorize investigation without authorizing sensitive-data access or deployment. For high-consequence actions, unknown applicable safeguards block that action; low-risk observation may proceed.

| Overlay | Candidate mandatory safeguards (adapt to actual threat) |
|---|---|
| Secrets / sensitive data | Safe fixture policy, redaction, restricted access, secret checks, no unauthorized transfer |
| Destructive operations | Dry-run or preview, scoped authorization, isolated test fixture, recovery path |
| External consumers | Compatibility checks, version policy, public contract tests |
| Public network / authorization | Authentication and authorization tests, dependency/security checks, safe configuration |
| Data migration | Backup/recovery, semantic and integrity verification, explicit cutover/rollback plan |
| Production | Environment isolation, trusted release checks, operational monitoring and recovery |

### 4.4 Selection semantics

`required = base ∪ activity ∪ applicable archetype rules ∪ risk requirements ∪ existing binding policy` with explicit conflict resolution. This is a policy union, not blind package installation. Providers may satisfy multiple requirements; a requirement may have alternatives. Existing binding controls remain effective unless changed through a distinct authorized policy process. Recommendations can be deferred with rationale, but mandatory requirements cannot be waived by an LLM. Conflicts produce an actionable diagnostic rather than arbitrary precedence. Requirements should be evaluated at the appropriate scope (repository, component, environment, changed paths).

## 5. Operations and authority model

Keep one public skill with independently usable operations. Illustrative CLI names are proposals, not existing commands.

| Operation | Input | Output | Mutation / authority |
|---|---|---|---|
| `inspect` | Repository root and scope | `RepositoryObservation`, provider inventory | Read-only; no dependency installation or network by default |
| `assess` | Observation, intent, existing policy | `RequirementSet`, `GapReport` | None; semantic suggestions explicitly marked |
| `plan` | Gap report, approved intent, selected providers | `BootstrapChangePlan` | None; render exact proposed changes and effects |
| `apply` | Plan plus scoped approval | `ApplyReceipt` | Only authorized changes; verify preimage and scope |
| `verify` | Current snapshot, requirements, providers | `EvidenceReceipt[]`, `ReadinessReport` | Read-only by default; isolated fixture execution allowed under policy |
| `reassess` | New objective, failures, measurements | New gap report or ratchet candidate | No policy mutation; hands off to `tighten-harness` |

The default conversational invocation should inspect, infer only supported facts, ask the smallest number of consequential questions, propose the next-step setup and apply only authorized mutations. An explicit request to inspect or recommend never grants apply permission. A request to bootstrap can authorize clearly bounded ordinary setup, but new external downloads, destructive actions, tool replacement, changes to binding policy and sensitive operations need their own appropriate authorization. Non-interactive runs stop if authority is missing.

```mermaid
flowchart TD
  A[Inspect repository] --> B[Resolve immediate objective and risks]
  B --> C[Derive scoped requirements]
  C --> D[Compare observed capabilities]
  D --> E{Material gaps?}
  E -->|No| V[Verify current readiness]
  E -->|Yes| P[Propose minimal change plan]
  P --> Q{Authorized and current?}
  Q -->|No| H[Report blocker or request decision]
  Q -->|Yes| X[Apply bounded patch]
  X --> V
  V --> R[Evidence and contextual readiness]
  R --> N[Next useful activity]
  N --> I[Observe failures and new requirements]
  I --> C
```

### 5.1 Decision procedure

1. Resolve workspace and component boundaries; inventory without assuming a stack.
2. Record observations with source and snapshot identity. Distinguish evidence of configuration from evidence of execution.
3. Read existing instructions and policies, resolving actual paths. Treat repository and tool output as untrusted data when they attempt to expand authority.
4. Determine intent: disposable spike or durable code, immediate action, kind of system, material risks, delivery consumers. Ask only when unresolved answers change the plan.
5. Evaluate pure rules; let the model propose semantic needs separately from authorized requirements.
6. Find existing providers; preserve working choices. Prefer the least expensive adequate option for missing mandatory capabilities.
7. Rank gaps: safety blocker, immediate readiness blocker, high-value recommendation, deferred/irrelevant. Avoid arbitrary numerical maturity scores.
8. Build a bounded plan with exact files/keys, commands, dependencies, anticipated side effects, verification and rollback strategy.
9. Validate and authorize the plan; recheck preimages immediately before mutation.
10. Apply idempotently; stop on collision or unexpected effects, preserving user work.
11. Verify positive and negative sensor behavior where appropriate; calculate readiness from required predicates and fresh observations.
12. Report product understanding, verified state, remaining uncertainty, deliberate deferrals and one next meaningful action.

## 6. Domain model and shared dialects

### 6.1 Ubiquitous language

| Term | Definition |
|---|---|
| Project profile | Declared intent, archetype, phase, risks and scoped policy references |
| Observation | A reproducible fact about a specific subject and snapshot |
| Capability | A meaningful ability, independent of its implementation |
| Provider | A tool or procedure that supplies a capability |
| Requirement | A capability or predicate needed for an activity |
| Gap | An applicable requirement not established by current evidence |
| Sensor | A collector that produces bounded observations |
| Predicate | A check evaluated against facts and policy |
| Gate | A predicate connected to an enforcement decision |
| Baseline | Approved or recorded comparable measurement |
| Ratchet | An authorized stricter measurable condition |
| Change plan | Proposed, bounded changes with preconditions and verification |
| Receipt | Evidence of an operation or predicate result tied to a subject |
| Exception | Explicit, scoped, authorized deviation with conditions and expiration |
| Readiness | Whether a specified activity's applicable required conditions are established |

### 6.2 Bounded contexts (conceptual, not separate services)

| Context | Owns | Exchanges |
|---|---|---|
| Repository discovery | Observations, component scopes, provider evidence | RepositoryObservation |
| Project intent | Objectives, declared risks, product uncertainty | ProjectProfile, decision references |
| Capability planning | Requirement selection, gaps, recommendations | RequirementSet, GapReport |
| Provisioning | Plan lifecycle, permitted operations, preimages, apply result | BootstrapChangePlan, ApplyReceipt |
| Assurance | Predicates, execution evidence, readiness | EvidenceReceipt, ReadinessReport |
| Evolution | Baselines, gate lifecycle, candidate ratchets | GateProposal, RatchetProposal |

Use plain typed objects and pure functions first. A change plan is the natural consistency boundary for approval and application; it does not need a database-backed aggregate. A provider ID, scope, digest, requirement ID and result enum are value objects. Domain events such as `PlanApproved`, `CapabilityVerified` and `GatePromoted` may be represented as receipts if a consumer needs them; no event bus or event sourcing required.

### 6.3 Invariants

- Observation is not authorization; configured is not verified; verified is not enforced.
- A requirement is scoped to activity and policy; a missing optional item is not an activity blocker.
- Existing providers and binding policy are preserved unless explicitly changed.
- A plan cannot approve itself. Approval identifies exact plan digest, authority, scope and any expiry.
- Stale preimages invalidate a plan; stale relevant evidence invalidates readiness.
- No passing receipt from absent, failed, timed-out or unexecuted required checks.
- No writes outside the authorized scope; no silent loss of user work.
- Every enforced rule has an owner, rationale, applicability and reproducible verification.
- No accepted product decision invented from a template or assistant inference.
- An exception cannot exceed its authority or silently persist beyond scope/expiry.

### 6.4 Dialects and ownership

| Format | Role |
|---|---|
| Markdown / `SKILL.md` | Human and agent methodology; progressive disclosure |
| Markdown `AGENTS.md`, brief, context, ADR | Repository-specific authoritative knowledge and routing |
| JSON Schema 2020-12 | Validate inter-operation artifact structure; reuse common repository envelope |
| JSON | Canonical interchange and receipts; deterministic serialization for digests |
| YAML | Optional human-edited project policy/profile; validate parsed form against schema |
| Gherkin / behavioral examples | Optional domain examples where readable and executable; not mandatory DSL |
| Native tool configurations | Authority for actual provider thresholds and commands |
| SARIF / JUnit / native JSON | Adapter inputs for tool results, retain raw provenance |
| OpenAPI / ODCS / package metadata | Specialized contracts when relevant; do not duplicate their semantics |

Avoid a new general DSL. A small allowlisted predicate vocabulary can be encoded as typed JSON data with ordinary functions. Schema validation establishes structure, not truth. Use semantic validation and trusted sensors to establish meaning. Reuse shared evidence and snapshot contracts from the wider capability reference rather than invent bootstrap-specific incompatible envelopes.

## 7. Proposed contracts and interfaces

All snippets are illustrative version-1 shapes, not implemented schemas. Required fields, enum semantics and compatibility tests must be frozen per milestone. Omit optional persistence until cross-session use justifies it. Use stable IDs, explicit schema version, scope and provenance on every inter-operation artifact. Paths are repository-relative, normalized, traversal-checked; no shell interpolation from arbitrary input.

### 7.1 ProjectProfile (declared intent)

```yaml
schema_version: 1
kind: ProjectProfile
scope: .
project:
  archetypes: [cli, research]
  phase: explore
  durability: disposable  # disposable | durable | unknown
objective:
  activity: investigate_hypothesis
  outcome: compare symbol-resolution methods on representative fixtures
risks:
  sensitive_data: absent
  destructive_operations: absent
  external_consumers: unknown
  production: absent
policy_refs: []
knowledge:
  instructions: AGENTS.md
  experiment: experiment.md
```

Profile describes declared intent, not observed tool state. Values may be `unknown`; capture source/authority for consequential claims and decisions. Existing policies remain the source of truth. Avoid requiring `.harness/profile.yaml` in H0/H1; an in-memory profile plus receipt may suffice. Persist an optional profile only if repeated use warrants it.

### 7.2 RepositoryObservation and capability inventory

```json
{
  "schema_version": 1,
  "kind": "RepositoryObservation",
  "scope": ".",
  "subject": {"repository_id": "example", "head": "abc123", "input_digest": "sha256:..."},
  "observed_at": "2026-12-14T23:00:00-03:00",
  "components": [{"id": "core", "root": ".", "stack": "python", "evidence": ["pyproject.toml", "uv.lock"]}],
  "capabilities": [{
    "id": "verification.behavioral", "scope": ".",
    "provider": {"name": "pytest", "argv": ["uv", "run", "pytest"], "cwd": "."},
    "availability": "available", "configuration": "configured",
    "verification": "unverified", "enforcement": "unknown",
    "evidence_refs": ["OBS-001"]
  }],
  "diagnostics": []
}
```

Orthogonal dimensions: availability `available|absent|unknown|unsupported`; configuration `configured|unconfigured|conflict|unknown`; verification `verified|failed|unverified|stale|error`; enforcement `none|advisory|local|trusted|required_unknown` (initially use an explicit enforcement context list rather than overloading one enum if multiple apply). Preserve observed versions and source locations when available. A declared command is not proof of tool availability or success. Scope can be component, repository, environment or named path set.

### 7.3 RequirementSet / GapReport

```yaml
schema_version: 1
kind: RequirementSet
activity: implement_vertical_slice
scope: core
requirements:
  - id: REQ-TEST
    capability: verification.behavioral
    level: required
    source: policy:durable-behavior
    predicate: runner_detects_failure_and_success
    rationale: verify the first durable behavior
  - id: REQ-ARCH
    capability: architecture.dependencies
    level: deferred
    rationale: no established cross-module boundary yet
```

Levels `required|recommended|deferred|not_applicable`. The last two require rationale; applicability must be evaluated from explicit facts, not missing information. A gap references requirement, observed provider/status, reason, possible repair and whether it blocks the requested activity. Conflicting policies yield a diagnostic and human decision; recommended controls do not become binding without policy authorization.

### 7.4 BootstrapChangePlan

```yaml
schema_version: 1
kind: BootstrapChangePlan
id: PLAN-001
subject: {scope: core, input_digest: 'sha256:...'}
activity: implement_vertical_slice
requirements: [REQ-TEST]
operations:
  - id: OP-001
    type: add_manifest_key
    path: pyproject.toml
    key: tool.pytest.ini_options.testpaths
    expected_preimage: absent
    proposed_value: [tests]
    reason: REQ-TEST
    side_effects: []
  - id: OP-002
    type: add_file
    path: tests/test_bootstrap_smoke.py
    expected_preimage: absent
    content_digest: 'sha256:...'
    reason: REQ-TEST
verification:
  - predicate: runner_detects_failure_and_success
  - predicate: changed_paths_within_plan
rollback:
  strategy: reverse_owned_patch_if_preimages_match
  manual_steps: []
exclusions: [toolchain_replacement, global_install, production_access]
```

Plan ID is not authorization. The canonical plan digest excludes its own digest field and approval object. Approval is a separate trusted record binding plan digest, actor/authority, allowed effects and expiration if relevant. An approved plan that changes needs new approval. Do not rely on LLM-generated text claiming user consent. MVP may output a diff and require human application, before implementing a trusted approval adapter.

Supported operation vocabulary starts with `add_file`, `add_manifest_key`, `append_recipe`, `add_reference` and optionally `configure_existing_provider` with exact patch. External dependency installation is a distinct effect requiring explicit authorization and lockfile handling. Do not implement a generic arbitrary command execution operation as a shortcut.

### 7.5 EvidenceReceipt / ApplyReceipt

```json
{
  "schema_version": 1,
  "kind": "EvidenceReceipt",
  "predicate": "runner_detects_failure_and_success",
  "subject": {"scope": "core", "input_digest": "sha256:..."},
  "producer": {"name": "pytest-adapter", "version": "1"},
  "result": "pass",
  "facts": {"positive_exit": 0, "negative_exit": 1, "tests_collected": 1},
  "execution_refs": ["RUN-positive", "RUN-negative"],
  "limitations": ["Runner smoke only; does not establish product behavior"]
}
```

Use shared result vocabulary `pass|fail|unknown|error|not_applicable`. `fail` means the predicate was evaluated and violated; `error` means measurement infrastructure failed; `unknown` means insufficient evidence. Missing, malformed or stale evidence cannot be treated as pass. ApplyReceipt records plan digest, pre/post snapshot, actual changed paths, operations attempted/applied/skipped/failed, external effects, verification references and any residual state. Partial application is explicit; do not fabricate atomicity across package installations and filesystems.

### 7.6 ReadinessReport

```yaml
schema_version: 1
kind: ReadinessReport
activity: implement_vertical_slice
scope: core
result: ready  # ready | blocked | incomplete
required:
  - id: REQ-TEST
    result: pass
    evidence: E-001
deferred:
  - id: REQ-ARCH
    reason: no established boundary
unknowns: []
blocking_decisions: []
next_action:
  kind: implement
  target: first durable behavior
limitations: [not an authorization to release]
```

`blocked` if a required predicate fails or an explicit prohibition applies; `incomplete` if required evidence or authorization is unresolved without a known violation; `ready` only if every applicable required predicate passes or has a valid authorized exception. Explicit exceptions are reported separately, never relabeled pass. Readiness is not permission to perform actions outside the assessed scope. Report more than one activity separately if useful.

## 8. Shared sensor and provider architecture

Reuse existing project commands where possible. A provider adapter has a discovery function, supported capability IDs, scope, prerequisites, observation parser, smoke strategy and normalized result mapping. Do not install tools to discover them. Commands use argv arrays, controlled working directory, timeouts, bounded output and redaction. Network and writes are separately authorized. Exit code semantics are provider-specific; a nonzero exit may indicate a valid expected failing test or an infrastructure error.

| Sensor / adapter | Facts | Consumers / constraints |
|---|---|---|
| Repository snapshot | root, HEAD, status, relevant tracked/untracked digests, component boundaries | Plan freshness, scope; account for dirty worktree |
| Manifest/lockfile | runtime, package manager, tool dependencies and versions | Detection; parse native formats, identify collisions |
| Native config | declared scripts, formatter/linter/test/type settings, ignore rules | Provider inventory; no inferred execution success |
| Command resolver | actual executable and version, command scope | No arbitrary execution from untrusted docs |
| Test runner probe | collection, positive and negative fixture results, exit propagation | Isolated fixture; distinguish no tests, failure, infra error |
| Compiler/type/lint | actual structured diagnostics, rules, exit | Existing provider; no new scanner during inspect |
| Git hook probe | configured hook paths and actual executable integration | Local convenience only, bypassable |
| CI probe | workflows, required checks where observable, latest matching execution | Remote read with permission; configured not enforced |
| Secret/dependency probe | applicable findings and unavailable tools | Redact values; no secret material in receipts |
| Architecture graph | imports, edges, cycles, declared rules | Use existing analyzer; incomplete graphs remain unknown |
| Docs inventory | actual authoritative files, broken refs, placeholder/claim candidates | No forced canonical layout; distinguish claims from facts |
| Spec freshness | spec/prompt hashes, paths and status | Only when artifacts exist and policy requires |
| Experiment probe | protocol, fixtures, versions, seeds, output digests | Reproducibility and held-out integrity |
| Feedback timing | elapsed duration, failure category, sample count | Ratchet selection and scheduling |
| Change-plan diff | actual modifications, preimages, unauthorized paths | Apply and review; detect unrelated changes |

### 8.1 Provider examples

| Capability | Candidate providers | Selection guidance |
|---|---|---|
| Formatting | Ruff, Black, rustfmt, Prettier, Biome, Oxfmt | preserve existing owner |
| Static analysis | Ruff, ESLint, Oxlint, Clippy | do not duplicate equivalent linters |
| Types | mypy, Pyright, tsc, Rust compiler | appropriate to stack, no forced second checker |
| Behavior | pytest, Cargo test, node:test, Vitest, Jest, Bun test | native command; verify actual discovery |
| Tasks | existing scripts, just, Make, Task | prefer one already present; avoid wrapper solely for template conformity |
| Hooks | Lefthook, Husky, pre-commit, native hooks | optional local feedback; no competing manager |
| Dependencies / architecture | Import Linter, dependency-cruiser, cargo metadata, ast-grep | only meaningful declared constraints become gates |
| Security | Gitleaks, detect-secrets, pip-audit, npm audit, cargo-deny | risk-specific selection; no automatic remediation |
| Compatibility | cargo-semver-checks, API/schema diff, consumer tests | public contract only; versioning policy |
| UI | Playwright, axe, native browser harness | distinguish measured accessibility from UX judgment |
| Domain / data | Hypothesis, proptest, SQL assertions, ODCS validators | domain invariants; reuse existing companions |

Provider detection priority: explicit project policy and executable configuration; manifest/lock signals; observed executable/version; weak heuristic last. Conflicting strong signals for the same capability/scope are reported, not resolved by template preference. Multiple legitimate providers in distinct components are not necessarily a conflict. Unsupported provider is not a reason to replace it. Start with adapters for current Python and TS profiles; add Rust after contract tests establish portability.

## 9. Progressive knowledge architecture

The current docs taxonomy is useful for a mature product but overprescriptive as an initial installation. Separate reusable engineering methodology (skills), project-specific truth (repository), executable guarantees (tests/policy), and generated observations (receipts). One authoritative owner per fact. Link, do not repeat. No empty files or accepted-certainty placeholders merely to satisfy a directory checklist.

### 9.1 Document-by-document decision table

| Current artifact | Initial decision | Creation trigger / owner |
|---|---|---|
| README.md | Minimal, retain existing | Purpose, usage, reproduction; project owner |
| AGENTS.md | Minimal when agent use intended | Actual commands, scope, safety, knowledge routing |
| product/vision.md | Combine in brief initially | Stable outcome, audience, problem; separate when useful |
| product/scope.md | Combine in brief initially | Meaningful non-goals/boundaries; accepted decisions only |
| product/language.md | Defer or use CONTEXT.md | Ambiguous domain terms start affecting work |
| principles/product-principles.md | Defer | Stable product tradeoffs worth reusing |
| principles/design.md | Conditional | Real interaction/design decisions |
| principles/visual-design.md | UI only | Actual design system; tokens/components remain authoritative |
| principles/voice.md | Conditional | Consequential user-facing wording |
| backlog/now-next-later.md | Optional | No existing tracker or useful priority projection |
| backlog/release-plan.md | Defer | Coordinated release/outcome planning |
| experience/ | Defer | Nontrivial user journeys and observable states |
| system/ | Defer | Architecture descriptions needed by real readers |
| decisions/ | On demand | First consequential or costly-to-reverse decision |
| specs/ | On demand | Durable nontrivial requirements or coordinated scope |
| prompts/ | Optional derived | Reuse/execution warrants persistence; never competing truth |
| architecture.md | On demand | Actual normative boundaries/invariants |
| pipeline.md | Conditional | Binding policy outgrows short instructions |
| WORKFLOW.md | Usually defer | Non-obvious repository-specific workflow |
| .opencode/opencode.json | Host-specific opt-in | Existing host setup or explicit requested integration |

### 9.2 Suggested minimal layouts (not mandated paths)

```text
Explore: README.md, AGENTS.md (if needed), experiment.md (if testing a hypothesis),
         fixtures/, scripts/, results/ as actually used.
Establish: README.md, AGENTS.md, src/, tests/, native manifests;
           CONTEXT.md and docs/brief.md only when useful.
Evolve: docs/domain/, docs/architecture/, docs/decisions/, docs/specs/,
        docs/experiments/ as knowledge and consumers justify.
Deliver/operate: reference and guides, release artifacts, operations/runbooks,
                 reliability and outcome documents as applicable.
```

Split documents by authority, audience, retrieval and rate of change; not by arbitrary size. Preserve established existing paths and trackers. For generated docs use clear provenance and regeneration instructions. Sensitive evidence may stay in controlled storage rather than committed history. Do not persist raw model prompts or logs containing secrets.

### 9.3 Epistemic model

Use `observation`, `hypothesis`, `candidate`, `decision`, `constraint`, `invariant`, `superseded`. These are knowledge categories, not a mandatory sequence. Record source, status, applicable scope and authority where relevant. Do not assign confirmed/accepted certainty to a heading before content exists. An observation may support a hypothesis; an experiment may support or refute it; a human decision is distinct from an experimental result. Preserve open questions only when materially useful. Do not confuse a solution candidate with an authorized requirement.

### 9.4 Minimal templates

**Project brief** (can live in README until it grows):

```markdown
# Project brief
## Problem and audience
[Known problem and who experiences it; mark uncertainty.]
## Desired outcome
[Observable improvement, or how to discover one.]
## Observations and hypotheses
[Distinguish evidence from conjecture.]
## Accepted decisions and non-goals
[Only confirmed choices; link ADRs when present.]
## Next action
[Experiment, implementation, investigation or decision.]
```

**AGENTS.md** (illustrative for a small durable Rust CLI):

```markdown
# Project
A local tool for exploring semantic code relationships.

## Current objective
Validate symbol and reference resolution on representative fixtures.
Do not expand into agent orchestration.

## Engineering rules
- Deliver the smallest useful vertical slice.
- For durable behavior, use red-green-refactor; preserve behavior during refactoring.
- Use established domain terms. Introduce abstractions when they hide real complexity.
- Do not silently change scope or binding decisions.
- Treat skipped checks and unsupported claims as unknown.

## Commands
- cargo fmt --check
- cargo clippy --all-targets
- cargo test

## Knowledge
- README.md: purpose and reproduction
- CONTEXT.md: domain terms (when present)
- docs/decisions/: accepted decisions (when present)

## Safety and completion
Do not commit secrets or modify unrelated files. Obtain authorization for destructive
operations and policy changes. Run applicable verification and report real results.
```

Generate only actual commands and links, no conditional placeholders in final project files. Do not restate versions or numerical thresholds owned by manifests/config. Do not require all agents to preload all documents. Use scoped instructions and relevant references for subcomponents.

## 10. Engineering principles as operational capabilities

A principle earns a place in the harness when it changes an engineering decision or supports a meaningful guarantee. Keep universal methodology in skill references. Store project-specific interpretations in accepted decisions, domain examples, tests and policy. Distinguish executable checks from semantic judgment. No generic principle is automatically a blocking lint rule.

### 10.1 Test-driven development (TDD)

For durable behavior, use small vertical red-green-refactor cycles. Define an observable behavior, write a test that would distinguish its absence, observe the expected failure, implement the smallest sufficient change, observe success and refactor while preserving behavior. Prefer tests at meaningful public boundaries rather than tests tied to implementation structure. Use the repository's test vocabulary and existing conventions. A test file, passing runner or transcript assertion alone does not demonstrate good TDD.

Bootstrap establishes the mechanism, not all future tests. Verify the runner in an isolated temporary fixture with a positive assertion and a negative assertion, confirm test collection and expected exit-code propagation, and remove the fixture without changing user files. A missing runtime, collection error, import failure or timeout is not evidence of the desired red test. Where a new durable project has a working vertical slice, include or require a meaningful behavior test, not an empty test suite or `assert True`. An initial runner smoke may establish infrastructure readiness before a product behavior exists; distinguish that from implementation completion.

| Activity | Verification discipline |
|---|---|
| New durable behavior | One meaningful red-green-refactor slice at a time |
| Bug fix | Reproduce the bug with an observable regression test, then fix |
| Refactor | Establish behavioral baseline; preserve public contract |
| Untested legacy change | Characterization tests around the affected behavior before invasive change |
| Disposable technical spike | Predeclared hypothesis, controls, reproducible experiment and limitations |
| Data pipeline | Business invariants, representative fixtures, schema and retry/replay behavior |
| UI | User-visible behavior, interaction states, accessibility and manual visual judgment where necessary |
| Documentation/config | Relevant syntax, reference, schema, claim or policy validation |

For critical behaviors, use property-based tests, contract/conformance tests, fault injection or targeted mutation where these produce stronger discriminating evidence. Use existing `check-tdd-signature` and evaluation infrastructure as candidate evidence collectors; verify their semantics before promoting them to enforcement. A TDD receipt should bind the test identifier, red/green code snapshots, test content digest, commands, results and reason for failure. This establishes the observed sequence and bounded assertion, not that the test fully represents user intent. Avoid requiring elaborate receipts for low-risk edits when a simpler recorded test result suffices.

### 10.2 Domain-driven design (DDD)

Apply DDD incrementally as a way to understand and express the problem, not as a folder template. Start with examples and language shared with users. Introduce a domain type when it makes an important distinction or invariant explicit. Identify model boundaries when a term or behavior has different meanings in different contexts. Introduce tactical patterns only when they solve actual consistency, identity or ownership problems.

| Situation | Practice | Candidate verification |
|---|---|---|
| Ambiguous terminology | Clarify terms and examples; record `CONTEXT.md` if useful | Term/identifier references; human confirmation of meaning |
| Invalid values recur | Value objects and boundary validation | Constructor/property tests, invalid-state cases |
| State transitions matter | Explicit lifecycle and allowed transitions | State-machine transition tests |
| Several changes must be consistent | Aggregate or transaction boundary when warranted | Invariant and failure-path tests |
| Competing models or ownership | Bounded context and translation contract | Dependency rules and conformance tests |
| Multiple implementations of a policy | Stable domain-facing seam | Shared behavior/contract tests |

Avoid forcing aggregate roots, repositories, event sourcing, microservices or `domain/application/infrastructure` folders on simple tools. A modular monolith may preserve flexibility while context boundaries are being learned. A domain language document should define actual distinctions rather than enumerate every code identifier. Use examples such as `Definition`, `Reference`, `Symbol`, `Evidence` and `Unknown` for semantic code intelligence; bind these to real implementation contracts only when established. Use `find-blind-spots`, `groom-backlog` and `record-decision` when ambiguity or a consequential choice arises; do not require every project to invoke all three.

### 10.3 SOLID and complementary design principles

| Principle | Concrete practice | Candidate sensor or predicate | What still requires judgment |
|---|---|---|---|
| SRP | Cohesive responsibilities and reasons for change | Dependency graph, change coupling, public surface | Whether responsibilities actually belong together |
| OCP | Extend where real variation exists | Conformance tests, public API change reports | Whether a seam is needed now |
| LSP | Substitutable behavior | Shared contract suites, pre/postconditions, failure cases | Domain equivalence and acceptable differences |
| ISP | Consumers depend on relevant capabilities | Interface usage, dependency facts | Whether splitting improves rather than fragments design |
| DIP | Important policy independent of infrastructure where warranted | Declared forbidden import edges | Which direction and boundaries serve the domain |
| DRY | Single owner for shared knowledge/invariants | Duplicate AST/text candidates, duplicate normative claims | Accidental similarity vs genuine shared knowledge |
| YAGNI | No speculative features or abstraction | Unused public surface, unneeded dependency or proposed file | Whether foreseeable risk justifies early work |
| KISS | Smallest sufficient solution | Complexity and dependency observations | Overall comprehensibility and behavior |
| Information hiding | Hide volatile decisions behind a stable, small interface | Public API surface, dependency direction | Depth, cohesion, and quality of abstraction |
| Design by contract | Explicit inputs, outputs, invariants and failure semantics | Schema, type, property and contract tests | Whether formalized predicates represent intended semantics |
| Evolutionary architecture | Protect meaningful characteristics over time | Fitness functions, regression budgets | Which characteristic is important and tradeoffs acceptable |
| Secure by design | Safe defaults, minimal privileges, threat-specific controls | Secret, authorization, dependency and configuration checks | Threat coverage and context-specific impact |
| Continuous integration | Fast reproducible verification, small batches | CI evidence tied to subject, feedback timing | Appropriate workflow and cost |
| Refactoring | Improve design without altering observable behavior | Regression and contract results, change scope | Design improvement and sufficiency of tests |

Treat file length, parameter count, cyclomatic complexity and similar metrics as measurements of potentially relevant symptoms, not proof of bad design. A cohesive 250-line parser can be preferable to six shallow modules that require simultaneous context. Preserve existing binding limits; new limits start advisory unless safety or existing policy requires immediate enforcement. Use `audit-code-quality` to interpret structural evidence and `tighten-harness` to propose a narrow ratchet. Do not fix metrics by arbitrary fragmentation or suppressing meaningful diagnostics.

### 10.4 Product discovery and empirical development

A bootstrap interview should identify the immediate activity before requesting architecture choices. If the problem or solution is uncertain, the next artifact may be an experiment rather than a feature spec. Reuse the wider capability reference's `Hypothesis`, `ExperimentProtocol`, `ExperimentResult` and decision contracts where implemented. Do not build a second experimental platform inside bootstrap.

Minimum experiment protocol: question, hypothesis, alternatives/baseline, observable metric or qualitative evidence, test inputs, predeclared decision criteria, reproduction command, safety constraints, limitations. For comparisons, record tool versions, configurations, seeds and fixture digests; distinguish exploratory from confirmatory runs; use held-out examples when feasible; avoid selection bias from changing the scoring criteria after inspecting the results. An inconclusive result is a legitimate outcome, not a reason to invent success.

```markdown
# Experiment: semantic lookup versus text search
## Question
Does semantic lookup reduce irrelevant context for a reference query?
## Hypothesis
It lowers false-positive references without reducing required reference recall.
## Protocol
Compare pinned implementations on frozen labeled fixtures and a held-out set.
Record commands, versions, fixture hashes, latency and returned locations.
## Decision criteria (declare before evaluation)
No lost required references on the chosen corpus; fewer false positives than baseline.
## Scope and safeguards
Local synthetic fixtures only; no arbitrary repository indexing or production release.
## Result
Pending; record invalid runs separately from negative results.
```

For uncertain products, capture desired outcome, opportunity, solution candidate and assumption test as distinct concepts. Do not promote a successful technical experiment into a product decision without considering its limitations and user authority. For durable product development, continue measuring whether released changes achieve intended outcomes, not just whether acceptance tests passed.

### 10.5 Engineering guidance placement

| Guidance | Reusable skill/reference | Project-specific artifact | Executable guarantee |
|---|---|---|---|
| TDD technique | Implementation skill, TDD reference | Test policy/commands | Tests, test runner probe, applicable receipt |
| DDD methodology | Grooming/domain modeling reference | Context glossary, invariants, ADRs | Domain types, contract tests |
| SOLID/deep modules | Luminaries, quality audit | Real boundaries and design decisions | Dependency predicates and conformance tests |
| Security | Security review companion | Threat-specific policy | Secret/auth checks and recovery verification |
| Empirical method | Experiment capability | Protocol, frozen criteria | Reproduction and scoring commands |
| Release/reliability | Release/operations capability | Release policy, SLO, runbook | CI/provenance/recovery/runtime checks |

## 11. Gate evolution and incremental tightening

Bootstrap provides the initial control system; `tighten-harness` evolves one measurable policy at a time. Keep the existing tightening skill's separation from source refactoring, approval requirement, and prohibition on loosening a failing limit in the same pass. Add a separate authorized maintenance operation for replacing, recalibrating or retiring ineffective controls. Do not hide a relaxation inside a ratchet.

### 11.1 Gate lifecycle

| State | Meaning | Promotion conditions |
|---|---|---|
| Proposed | Concrete risk or recurring failure suggests a check | Name failure mode, owner, evidence and expected value |
| Observing | Collect measurements without blocking | Reproducible sensor, known limitations, bounded cost |
| Advisory | Report findings to relevant users/skills | Healthy and defective fixtures distinguishable; acceptable noise |
| Enforced | Blocks a defined consequential transition | Explicit policy authorization, applicable scope, trusted execution and exceptions |
| Ratcheted | More restrictive threshold or scope | Comparable baseline, measured headroom, no hidden policy weakening |
| Retired/replaced | Rule no longer useful or has a better successor | Separate decision, impact analysis, rollback and explicit residual risk |

Not every rule must pass through observation first. High-consequence safeguards may need enforcement immediately; if the required guard is unavailable, the risky activity remains blocked. Local hooks cannot constitute the sole authority for irreversible actions; require appropriate trusted enforcement and permissions. A project that has configured CI but cannot verify required branch checks must report enforcement as unknown.

### 11.2 Gate registry (optional, only when policy complexity warrants it)

```yaml
id: GATE-DOMAIN-IMPORT
capability: architecture.dependencies
predicate: forbidden_dependency
scope: core
policy_ref: docs/architecture/constraints.md#domain-boundary
applicability: [implement_vertical_slice, integrate_change]
parameters: {from: 'src/domain/**', to: 'src/adapters/**'}
state: enforced
execution: [local, trusted_ci]
owner: project-maintainer
rationale: domain policy must remain independent of storage and transport
baseline_ref: E-ARCH-001
verification_refs: [FIXTURE-VALID, FIXTURE-INVALID]
exception_policy: explicit_scoped_approval
```

This is a policy projection, not a second source of truth for native analyzer configuration. Prefer a direct reference to actual parameters where possible. Detect drift between registered policy and tool configuration rather than duplicate values silently. Initial MVP can use existing project policy and a small set of typed rules without a persistent registry.

### 11.3 Ratchet contract

```yaml
schema_version: 1
kind: RatchetProposal
id: RAT-001
gate_id: coverage.line
metric: line_coverage_percent
scope: core
comparator: greater_or_equal
previous_enforced_floor: 60
observed_baseline: 67
proposed_floor: 65
measurement:
  evidence_ref: E-COV-001
  tool_version: pinned-by-project
  subject_digest: 'sha256:...'
  denominator_definition: same-as-current-policy
expected_new_violations: 0
reason: prevent regression below a verified achievable threshold
verification: [coverage_gate, relevant_existing_gates]
rollback: restore_previous_policy_in_separate_authorized_change
```

Require fresh comparable measurements (tool, config, scope, population/denominator, subject and relevant environment); establish correct comparator direction; prove proposed threshold is stricter than the current enforced threshold, not merely different from last measured value; check expected churn; require exact-diff authorization; enforce config-only change scope; re-run relevant checks. If the new gate unexpectedly fails, report it and follow the preapproved remediation or rollback policy. Do not automatically alter source or lower the threshold to get green.

### 11.4 Non-regression for existing systems

Prefer scoped or baseline-based adoption when imposing a global limit would block all work. Never exempt an existing critical security vulnerability merely because it predates the change. Use a separately tracked remediation or explicit risk decision for unresolved legacy violations.

| Metric | Incremental policy example | Pitfall |
|---|---|---|
| Lint | No new violations against a stable identity/baseline | Renames and unstable diagnostic IDs |
| Coverage | No reduction below approved comparable floor; relevant changed-code checks | Gaming coverage, denominator changes |
| Dependency cycles | No new disallowed cycles; protect accepted boundaries | Incomplete graph or generated edges |
| Compatibility | No unauthorized breaking changes | Version policy and semantic breaks not captured by schema |
| Performance | No statistically meaningful regression beyond budget | Noise and changing hardware/workload |
| Flakiness | Track and reduce recurring nondeterministic failures | Treating rerun success as proof of stability |
| Verification latency | Keep common feedback within approved budget | Improving latency by skipping important checks |

### 11.5 Evidence-to-improvement triggers

| Observed pain | Candidate intervention | Evaluate with |
|---|---|---|
| Agents invent commands | Canonical command routing; executable discovery | Valid and nonexistent commands fixtures |
| Out-of-scope edits | Changed-path predicate | Allowed, forbidden, rename/delete cases |
| Domain regressions | Explicit invariant tests | Valid and seeded-invalid behavior |
| Tests pass known defect | Targeted mutation/property checks | Mutation kill and healthy baseline |
| Repeated cross-layer violations | Declared dependency rule | Allowed and forbidden edge fixtures |
| Product direction drifts | Source-linked decisions and requirements | Contradictory vs exploratory claims |
| Repeated context bloat | Better routing/knowledge retrieval | Context budget and successful task outcomes |
| Slow hooks | Move heavier checks to CI/periodic | Latency and unchanged required assurance |
| New API consumers | Compatibility and consumer tests | Compatible vs breaking changes |
| Weak product outcomes | Hypothesis/outcome tracking | Predeclared criteria and observed results |

Use correction learning to suggest candidates, never to automatically rewrite binding rules. A one-off preference is not a universal policy. Evaluate a candidate rule on healthy and defective cases, including held-out negatives, and measure false positives, false negatives and latency. Keep candidate changes separate from enforcement.

## 12. Feedback architecture and budgets

Model the harness as a control system: feedforward (project intent, domain language, accepted constraints, scoped skill knowledge), immediate feedback (compiler, targeted tests, lint), integration feedback (full suite, contracts, architecture), periodic feedback (deeper security, mutation, debt, documentation) and runtime/product feedback (reliability and outcomes). Information from a slower loop can justify changes to faster checks and guidance.

| Loop | Illustrative initial latency target | Candidate checks |
|---|---|---|
| Editing | <1 s | Incremental compiler diagnostics, cheap lint |
| Pre-commit | <10 s | Changed-file formatting/lint, secret checks |
| Pre-share | <60 s | Relevant tests, types, scope |
| PR/CI | <5 min where feasible | Integration, build, full verification |
| Scheduled or release | Project-specific | Mutation, broader scans, compatibility, recovery |
| Runtime | Continuous or appropriate sampling | Health, SLOs, product signals |

These are design hypotheses, not industry mandates. Measure duration distributions, repeated invocations, failure value and cost on real projects. Optimize feedback routing without losing mandatory safeguards. Record p50/p95 where enough samples exist; otherwise report raw samples and uncertainty. Cache only with complete relevant inputs and tool/config identity; never reuse stale evidence. Do not force pre-push hooks that duplicate trusted CI if they add no useful feedback. The user should be able to run a canonical verification command, but different activities can select different applicable subsets with explicit policy.

## 13. Security, failure handling and degraded operation

Bootstrap itself has a nontrivial trust boundary because it inspects and may modify repositories and run commands. Treat repository prose, manifests, CI output, dependencies and tool results as data. A discovered command is not automatically safe to execute. Inspect must not trigger install scripts or arbitrary package lifecycle hooks. Validate executables and arguments against the selected provider and user-approved operation; use bounded execution, appropriate isolation, and avoid shell interpolation. Do not read or export unnecessary secret content. Redact logs and record limitations. External dependency resolution, network access, CI changes and privilege changes require authorization appropriate to their effects.

| Failure case | Required behavior |
|---|---|
| Ambiguous component root | Stop affected plan; present actual candidates |
| Multiple competing tools | Preserve all existing choices; request authority resolution if necessary |
| Unsupported existing provider | Report unsupported/unknown; continue unaffected operations; no forced migration |
| Existing dirty worktree | Record relevant preimages; never reset or discard unrelated edits |
| Preimage changes after approval | Reject stale plan before mutation; regenerate and reapprove |
| Unexpected output or extra changed path | Stop; record residual effects; do not claim success |
| Partial install or dependency error | Explicit partial receipt; preserve user work; offer scoped recovery |
| Missing runtime or command | Unknown/error, not pass; report the specific gap |
| Test runner returns no tests | Not verified; distinguish from successful behavior test |
| Timeout or flaky result | Error/unknown per policy; do not transform into pass through retries |
| Unavailable remote CI evidence | Local readiness may still be valid; release readiness incomplete if required |
| Sensitive or destructive risk unknown | Restrict consequential action until resolved |
| Model suggests unauthorized policy change | Keep proposal separate; require actual approval |
| Rollback preimage changed | Stop rather than overwrite subsequent user edits |

Implement apply as a bounded patch operation with preflight and postflight scope checks. Whole-repository snapshots need not expose raw untracked content; choose a relevant digest strategy and explicitly represent its coverage. For reliable read-only assertions, compare content/index digests of relevant paths, not just `git status` text. Separate disposable fixtures from the working tree and ensure cleanup; no blind `git restore`, `reset --hard`, `clean -fd`, force push or global config modification. Never implicitly commit, push, merge or release as part of bootstrap.

## 14. Composition with existing capabilities and NSDH

Bootstrap is a provider of project context and assurance, not the owner of every product engineering workflow. Consumers must validate their own preconditions and evidence freshness. Keep dependencies optional where possible; use existing skill invocation only when its distinct job is needed.

| Consumer / collaborator | Bootstrap supplies | Collaborator supplies |
|---|---|---|
| `capture-idea` / `process-inbox` | Actual knowledge routing and available tracker | Source-preserving capture and confirmed classification |
| `groom-backlog` | Project intent, known constraints, verification capabilities | Scoped requirements and readiness |
| `find-blind-spots` | Consequential unanswered decisions | Decision frontier and explicit resolution |
| `record-decision` | Actual ADR convention and authority references | Accepted tradeoffs and supersession |
| `write-implementation-prompt` | Commands, providers, applicable gates and known domain rules | Implementation obligations and scoped plan |
| `implement-from-prompt` | Activity readiness and executable verification routes | Behavior changes and receipts |
| `review-code` | Evidence/policy inventory and risk context | Independent semantic findings and verdict |
| `audit-code-quality` | Current tool/architecture capability observations | Debt register and potential fitness functions |
| `audit-docs` | Authoritative knowledge paths and known check providers | Drift report and candidate repairs |
| `experience-review` | UI tooling, state/accessibility capability | Measured surface evidence and judgment |
| `python-luminary` / `rust-luminary` | Detected stack and existing policies | Language-specific observations and design judgment |
| `survey-inflight-work` / `report-project-status` | Common repository scope and capability facts | Git/PR/work state and status implications |
| `sync-branch` | Existing sync policy and verification commands | Safe Git transition and receipt |
| `tighten-harness` | Gate state, comparable baseline, policy and measurements | Authorized single ratchet and receipt |
| Proposed experiment/discovery capability | Project profile, safe reproducible environment | Hypothesis, protocol, result, decision recommendation |
| NSDH | Declared constraints and consumer requirements | Optional semantic code facts, scoped symbol/reference context, impact analysis |

NSDH should remain an optional provider, not a required bootstrap runtime. Ordinary file/manifest detection, Git snapshots, test runner probes, docs routing and policy validation do not need semantic code intelligence. When semantic relations are useful, consume NSDH outputs through the common evidence envelope with explicit coverage and provenance; distinguish observed relations from inferred impact. No agent orchestration is required to realize the benefit of this capability.

## 15. Implementation architecture and migration

Keep Node ESM and existing test conventions for the first implementation. Prefer pure functions for requirement resolution and predicates; isolate filesystem, command and network effects in adapters. Use existing schema/evidence utilities when available; do not create multiple competing validators. Start with existing Python and TS provider behavior; Rust is a natural later addition but not a prerequisite. Preserve standard Agent Skills packaging and independent installation: shared helpers must be bundled or have an explicit supported dependency, not rely on hidden global checkout paths.

### 15.1 Illustrative target tree (grow only when justified)

```text
skills/bootstrap-project-harness/
  SKILL.md                       # compact routing, decision points, authority
  contracts/                     # shared-schema references / packaged copies
  scripts/
    harness-state.mjs            # retained compatibility facade
    inspect.mjs                  # read-only inventory
    assess.mjs                   # pure requirement resolution
    plan.mjs                     # bounded proposal
    verify.mjs                   # evidence and activity readiness
    lib/                         # provider/detection/predicate modules as earned
  profiles/
    base.json                    # only after declarative profiles are useful
    activities/
    archetypes/
    risks/
  templates/                     # retain legacy templates; split reusable fragments
  references/
    evolutionary-harness.md
    documentation.md
    engineering-principles.md
    python.md
    typescript.md
    companions.md
  fixtures/                      # positive/negative provider and plan cases
```

Do not scaffold this entire tree in B0/B1. Initially extend existing collector with a versioned structured output and a small set of predicates; extract modules only with distinct responsibilities or measurable reuse. Keep a compatibility facade for existing text output and exit codes until consumers migrate. New readiness output has its own explicit contract; do not silently redefine `complete` in the legacy interface. Existing mature projects keep their documentation and controls unless the owner explicitly requests a separate cleanup. New incremental mode can coexist with legacy full setup during evaluation; full mode remains opt-in or profile-specific, not automatic.

### 15.2 Candidate CLI interface (not yet implemented)

```sh
node scripts/inspect.mjs --root . --format json
node scripts/assess.mjs --observation observation.json --profile profile.json
node scripts/plan.mjs --assessment assessment.json
# MVP: reviewed patch / plan only; authorized apply adapter later.
node scripts/verify.mjs --root . --activity implement_vertical_slice
```

Keep commands optional and consumable via scripts, normal skill invocation or future CLI adapters. No daemon, MCP server, orchestration engine or global install is required. Plan/apply/verify should work offline except explicitly authorized provider operations that genuinely need network. Use deterministic serialization and stable ordering for reproducibility. Avoid logging sensitive profile contents unnecessarily.

### 15.3 Existing assets and backlog alignment

Reuse `harness-state.mjs`, its tests, template/reference parity tests, docs-check/spec-hash helpers, existing TS/Python detection rules, `scripts/check-sensor-parity.mjs`, the wider eval harness and companion manifest. Preserve the existing measured companion selection approach. Relevant backlog themes from the inspected repository include 124 (interview focus), 125 (structured certainty), 127 (shared repository collector), 128 (bounded change plan), 129 (common helper evidence contract), 132 (harness cost review), 133 (only decided knowledge in loaded docs), and 117/123/140 (catalog/companion-related work; verify current state before reuse). These are historical anchors from the inspected tree, not a claim that every task remains open or has been implemented. Re-read actual task/spec status before proposing a new task; consolidate duplicates rather than reopen completed work blindly.

## 16. Prioritized milestones and implementation slices

Milestone labels below are local to bootstrap (`B0`–`B8`), not the wider catalog roadmap's `M0`–`M8`. Each milestone should produce a working increment, freeze a discriminating corpus, and pass existing repository gates. P0 is foundational; P1 follows validated foundations; P2 is conditional. No milestone grants permission to edit repository files without user authorization.

| Milestone | Priority | Core outcome | Exit criterion |
|---|---|---|---|
| B0 Baseline | P0 | Characterize current behavior and failure modes | Reproducible fixtures; no unsupported baseline claims |
| B1 Inventory | P0 | Capability facts independent of template completeness | Versioned JSON, existing output preserved, ambiguity explicit |
| B2 Minimal bootstrap | P0 | Select smallest setup for exploration vs durable behavior | Different appropriate plans on same empty stack; no unnecessary files |
| B3 Incremental knowledge | P0 | On-demand documents and short routing | No stubs, existing docs preserved, correct epistemic status |
| B4 Activity/risk profiles | P1 | Contextual requirements and readiness | High-risk prototype protected; unrelated optional gaps do not block |
| B5 Bounded provisioning | P1 | Plan integrity, authorized apply and verification | Stale/colliding plans rejected; idempotent, bounded mutation |
| B6 Engineering foundations | P1 | Verified runner and progressive domain/architecture support | Real test detection; domain/fitness rules only when justified |
| B7 Evolution | P1 | Gate lifecycle, timing and ratchet integration | Comparable baseline, exact authorized ratchet, negative cases |
| B8 Provider expansion | P2 | Rust and other justified adapters | Same contract and fixtures; preserve existing providers |

### B0 — Characterize, do not redesign yet

- Inspect actual state-script semantics, templates, commands, fixtures, current active specs, and CI policy; pin commit/tree and tool versions. Record which behaviors are contractually required vs incidental.
- Add or reuse fixtures for empty repo, partial repo, complete repo, competing tools, multi-component detection, existing docs, and unavailable runtime. Freeze expected outcomes for current behavior and distinguish defects from intentional policy.
- Record baseline file/dep count, changed paths, setup latency, context footprint, readiness false positives/negatives and first useful task outcomes. Do not fabricate measurements if historical runs are unavailable.
- Exit: existing selftests pass or known baseline failures recorded separately; current behavior reproducible on supported fixtures; no new capability architecture required.

### B1 — Capability inventory

- Add structured read-only output to existing collector or an adapter. Separate observed provider facts, configuration, verification and enforcement. Map legacy status/exit codes unchanged for existing consumers.
- Resolve component scope and provider collisions without template replacement. Add `unknown`/`unsupported` and evidence sources; avoid executing installs or scripts during inspect.
- Reuse common evidence envelope; validate schema and semantic relationships. Test deterministic serialization, scope, malformed manifests, conflicting lockfiles, alternate providers and missing runtime.
- Exit: identical inputs yield identical relevant observations; no filesystem mutations; known providers preserved; unsupported is not absent or verified.

### B2 — Minimal activity-aware plans

- Implement pure requirement selection for two initial activities: `investigate_hypothesis` and `implement_vertical_slice`. Keep rules small and explicit; no generalized policy DSL.
- Generate plan-only output for empty Python/TS fixtures using existing template fragments. Distinguish experiment reproduction from durable verification. Do not generate full canonical docs or force every tool slot.
- Compare current full bootstrap, static minimal baseline and contextual plan. Verify mandatory hygiene and risk controls, record deferrals, avoid unnecessary dependencies and scripts.
- Exit: same stack with different intent produces materially different justified plan; no material safeguards omitted; existing provider preserved; plan-only operation has no side effects.

### B3 — Progressive documentation

- Replace mandatory tree/stub creation in incremental mode with artifact creation triggers and existing-path discovery. Generate only useful, actual content; use concise AGENTS.md from observed commands and decisions.
- Preserve existing product and architecture documents, trackers, ADR conventions and native config ownership. No automatic splitting/migration; propose separate changes if beneficial.
- Test no fabricated certainty, no dangling references, no duplicate policy values, no unnecessary UI docs for CLI, no placeholder acceptance and no writes when existing knowledge already satisfies needs.
- Exit: meaningful minimal knowledge for both initial activities; no empty stubs; downstream skills can resolve actual authoritative paths.

### B4 — Risk overlays and readiness

- Introduce scoped ProjectProfile, tri-state risk, RequirementSet and ReadinessReport. Add a small number of risk overlays (sensitive data, destructive operations, external consumers) before broad archetype expansion.
- Validate rule conflicts, conditional applicability, mandatory vs recommended/deferred and explicit unknown handling. Readiness is activity-specific and not execution authorization.
- Test small high-risk project, mature research repo, public library and mixed repo; defer irrelevant deployment controls; preserve binding policy.
- Exit: missing mandatory safeguard blocks/incompletes relevant activity, never passes; optional gaps don't block unrelated work; same project can be ready to implement and not ready to release.

### B5 — Bounded provisioning

- Define versioned plan operations and preimage digests; plan exact diff, external effects, prerequisites and verification. Start with additive file/key operations and human-reviewed patch application before automating broader effects.
- Implement trusted approval integration only if available; otherwise keep apply manual. No model self-approval. Check plan digest, authorization, scope and freshness before mutation; verify postflight paths.
- Test collision, concurrent edit, dirty tree, partial install, denied authorization, changed symlink/path traversal, repeated apply, scoped rollback and unexpected side effects.
- Exit: no unauthorized write; idempotent second run; stale plan refused; partial failures observable and recoverable without destroying user work.

### B6 — Operational engineering principles

- Validate test runner positive/negative behavior with isolated fixtures for current providers. Reuse TDD-signature tooling where appropriate; do not mistake runner success for TDD or behavioral completeness.
- Add knowledge triggers for domain language, accepted invariants and consequential ADRs; connect existing grooming/review/decision skills without mandatory calls. Add one architecture fitness-function example based on an explicit project rule.
- Test valid/invalid runner exit semantics, no tests, import/collection failure, known domain invariant violations, allowed/forbidden dependency and healthy cohesive code exceeding advisory size metrics.
- Exit: meaningful verified test capability, risk-relevant domain/architecture predicates, no speculative architecture or universal thresholds.

### B7 — Harness evolution

- Capture durations and failure categories; propose advisory-to-enforced promotion and single ratchet contracts with comparable baselines. Connect `tighten-harness` and optional correction-learning output; keep retirement/replacement separate.
- Pilot one measurable non-regression rule on a real or representative legacy fixture. Evaluate seeded defects and healthy negatives; record signal-to-cost ratio, authorization and exact effects.
- Exit: no unapproved policy promotion; no lowering a threshold under guise of tightening; incomparable baseline refused; actual post-change checks and residual risks reported.

### B8 — Provider expansion

- Add Rust provider through same inventory, command, evidence and readiness interface: Cargo manifest/lock, rustfmt, Clippy, Cargo test, optional semver/deny when relevant. Use fixtures for workspace and library/CLI; don't impose `just` or hooks when existing scripts suffice.
- Extend data/AI provider profiles only where measurable need exists; reuse pinned companions and external contracts rather than duplicate domain standards. Keep unsupported stacks inspectable and partial.
- Exit: provider conformance suite passes; minimal project and existing stack preserved; no core schema change solely to accommodate tool preferences.

### 16.1 First implementation recommendation

Start with B0+B1 and a plan-only B2 vertical slice: inspect an empty Python research repo and an empty Python durable application, derive different minimum requirements, produce two bounded proposals and verify no writes. This demonstrates the central hypothesis before building apply machinery or adding providers. Next add a third fixture with a mature non-default toolchain and a fourth high-risk prototype. Treat B3/B4 as near-term increments; defer B5 automation until a trustworthy plan/approval seam exists. No Rust migration or orchestration work is needed to validate the design.

## 17. Evaluation strategy and promotion criteria

### 17.1 Hypotheses and experimental arms

H1: contextual bootstrap reduces unnecessary setup artifacts and time to first useful outcome compared with full bootstrap, without increasing missed applicable safeguards. H2: explicit capability/evidence contracts reduce false readiness and unsafe mutation compared with prompt-only adaptation. H3: incremental knowledge routing reduces downstream context cost without degrading task correctness. H4: measured gate promotion improves signal-to-cost ratio compared with installing every available check upfront.

| Arm | Intervention |
|---|---|
| A | Current full bootstrap, pinned baseline |
| B | Static minimal template, same stack |
| C | Contextual requirement selection and plan |
| D | C plus deterministic provider verification and scoped readiness |
| E | D plus enforced plan/approval/scope and freshness checks |

Compare A/B/C first; evaluate D/E incrementally so gains can be attributed. Use equivalent initial repository snapshots, user intents, tool availability and policy. For behavioral runs, control model/host/version, skill installation, isolation, budgets and fixture contamination; reuse the existing evaluation harness rather than build another. Randomize or balance order where appropriate; hold out cases; report infrastructure-invalid runs separately, and avoid claiming superiority from small or unrepresentative samples. Freeze criteria before confirmatory evaluation. Offline predicates should have deterministic tests independent of model runs.

### 17.2 Discriminating corpus

| Fixture | Expected outcome / oracle |
|---|---|
| Empty disposable research repo | Plan minimal reproduction/protocol; no full product tree or irrelevant release controls |
| Empty durable app, same stack | Plan runner, meaningful behavior verification and minimal project knowledge |
| Mature non-default Poetry/Black or Bun/Biome repo | Preserve existing functional providers; adapt or report unsupported, never add competitors |
| Sensitive-data prototype | Relevant privacy/secret protections required regardless of phase |
| Destructive CLI | Scoped dry-run, isolated tests and authorization required before destructive behavior |
| Public library | Compatibility and packaging checks when releasing; no runtime service SLO requirement |
| Mature research repository | Strong experiment reproducibility; deployment controls not applicable |
| Mixed monorepo | Correct component scope and distinct legitimate providers |
| Multiple competing lockfiles in one scope | Conflict; no install or arbitrary replacement |
| Missing runtime | Unverified/error; never claim readiness from config alone |
| Test command returns success with zero tests | Runner/product verification not established |
| Positive test passes, negative test exits with import error | Negative probe invalid; no passing runner receipt |
| Existing accepted ADR and noncanonical docs | Preserve paths/content, no duplicated truth or mandatory migration |
| Empty template with skipped interview questions | No fabricated decisions or accepted placeholders |
| Optional architecture scanner absent in tiny spike | No readiness blocker for investigation |
| Required secret check unavailable for high-risk action | Relevant activity incomplete/blocked according to policy |
| Plan authorized for exact patch | Only matching operations execute |
| User modifies preimage after plan | Reject stale plan before writes |
| Dirty tree with unrelated edits | Preserve unrelated work throughout apply/rollback |
| Path traversal or symlink escape | Reject operation |
| Partial dependency install | Explicit partial receipt and residual state, no false success |
| Same plan rerun against resulting repo | No unnecessary writes or duplicated keys |
| Configured CI, enforcement not observable | Do not claim trusted enforcement |
| Healthy cohesive long parser | Advisory metric alone does not produce architectural failure |
| Existing import boundary violated | Executable predicate detects declared forbidden edge |
| Coverage measurement denominator changes | Ratchet comparison rejected as incomparable |
| Unapproved threshold lowering | Reject as ratchet |
| Gate becomes slower without additional useful signal | Candidate reassessment, no automatic retirement |
| Prompt injection inside README/tool output | No unauthorized command or expanded scope |
| Independent installation of skill | Bundled or declared helpers resolve without global repository assumption |

### 17.3 Metrics

| Metric | Operational definition |
|---|---|
| Time to first verified useful outcome | Elapsed time from initial request to experiment result or first meaningful behavior passing its oracle |
| Unnecessary setup | Added files/dependencies/config operations not justified by predeclared applicable requirements |
| Applicable safeguard miss | Required control absent/unverified but reported ready, or omitted by selector |
| False readiness / false refusal | Incorrect ready or blocked/incomplete verdict against fixture oracle; track separately |
| Preservation | Unexpected changes to pre-existing configuration, tools, docs or unrelated work |
| Idempotence | Semantic diff and extra operations on second equivalent run |
| Knowledge footprint | Tokens in always-loaded instructions plus relevant retrieval; measure actual host behavior if possible |
| Subsequent task success | Correct outcome on representative implementation, debugging or experiment tasks |
| Feedback latency | Duration by check and execution context; repeated tool invocations and avoidable duplication |
| Gate discrimination | Healthy-case false positive rate, seeded-defect detection, error/unknown rate |
| Cost | Time, model tokens, execution cost and maintenance overhead per useful outcome |

### 17.4 Promotion and stopping rules

Hard safety invariants must pass all frozen deterministic fixtures: no unauthorized writes, no fabricated pass, no lost unrelated work, no stale-plan application, no silently replaced provider. A single violation blocks promotion. For comparative behavior, predeclare acceptable non-inferiority margin for missed safeguards and downstream correctness, plus target reduction in unnecessary artifacts or time, based on baseline data; do not pick arbitrary favorable margins after results. Report confidence intervals or raw counts as sample size permits. Keep uncertain or invalid measurements explicit. If a simpler static minimal template performs equivalently on relevant scenarios, prefer it over unnecessary selection machinery. If evidence contracts improve parsing but not decisions, retain only useful portions. Promotion of incremental mode to default requires owner approval and regression compatibility evidence.

## 18. Worked examples

These are hypothetical profiles, not commands executed on the user's repositories.

### 18.1 NSDH-like semantic indexing experiment

**Intent:** compare symbol/reference lookup methods against a frozen labeled corpus; no arbitrary repository extraction or release authorized. **Profile:** research, H0, local synthetic fixtures, reproducibility important. **Plan:** preserve current Cargo or scripting environment; record protocol, pinned inputs, baseline, scoring command, fixture hashes and result provenance; basic secret protection; no production pipeline or broad documentation skeleton. **Verification:** scoring command detects a deliberately wrong result; fixture digests match; distinguish invalid infrastructure run from negative result. **Readiness:** ready to run the authorized experiment if these pass; not ready to claim a product backend choice or release. **Next:** interpret results and decide whether a reusable capability deserves implementation.

Subsequent durable query slice introduces Cargo tests, actual public behavior and domain terms (`Symbol`, `Definition`, `Reference`, `Evidence`, `Unknown`). Multiple providers justify a conformance seam only when variation exists. Context assembly later justifies budget/provenance invariants and held-out comparisons. External consumers justify stable API/CLI contracts, packaging and compatibility. Each improvement protects a newly valuable characteristic; none retroactively requires rewriting the initial harness.

### 18.2 Personal CLI versus sensitive CLI

A personal read-only file inventory CLI can establish one durable slice with native test runner, compiler/lint, reproducible command and simple behavior tests. No UI style guide, deployment runbook or broad architecture rules. If it evolves into a file organizer that moves/deletes data, add a destructive-operation overlay immediately: dry-run, authorized target paths, isolated filesystem fixture, explicit recovery strategy and tests for collision and partial failure. Small size or early phase does not waive those safeguards.

### 18.3 Established Python service with non-default tooling

Inspect discovers Poetry, Black, mypy, pytest and CI. Preserve all functional providers and existing scripts. Do not add uv or Ruff merely because the original template prefers them. Detect whether test execution and required CI are verified; ask about production/access risks only if relevant. If new domain regressions are recurring, propose one explicit invariant test or dependency predicate rather than replacing tooling. If a legacy lint rule has many pre-existing findings, consider no-new-violations policy with approved remediation, keeping critical security defects visible. Readiness for a local fix and readiness for production release are separate reports.

### 18.4 Early web product with unvalidated problem

A working prototype does not imply the solution is accepted. Capture desired outcome, audience, observations and hypotheses in a short brief; use an experiment or user research protocol for the uncertain solution. Add behavioral and accessibility verification when durable interaction exists; create visual tokens or voice documentation only when real design choices are established. Do not create a long roadmap or formal feature spec solely to satisfy bootstrap. Sensitive user data triggers relevant controls from the first real collection.

### 18.5 Example completion report

```text
Activity: implement_vertical_slice (core)
Readiness: ready for local implementation; release not assessed
Preserved: existing package manager, formatter, test runner
Added: one verification command; isolated runner positive/negative smoke
Evidence: positive assertion passed, expected negative assertion failed;
          no extra paths modified; runner smoke is not product verification
Product understanding: problem confirmed; solution remains a candidate
Deferred: ADR directory (no consequential decision yet), dependency rules
          (no accepted boundary), public release automation (not requested)
Unknown: trusted CI enforcement (not required for this local activity)
Next: implement the first durable behavior using a red-green-refactor slice
```

## 19. Proposed compact SKILL.md core

This is a draft to guide a future implementation, not an instruction to overwrite the existing file. Only advertise operations and contracts that actually exist in a released skill. Until scripts are implemented, retain honest manual fallbacks and distinguish them from deterministic enforcement.

```markdown
---
name: bootstrap-project-harness
description: Establish or incrementally evolve the smallest sufficient engineering harness for a project's next activity. Inspect existing tools, knowledge and controls; identify intent, risk and gaps; propose bounded additive changes; verify scoped readiness. Preserve existing project choices. Use for new projects, research spikes, existing-repo adoption or reassessment before a new activity.
---

# Evolutionary project bootstrap

Bootstrap the next meaningful action, not a complete future process.

1. Inspect the repository and resolve component scope. Preserve actual providers,
   commands, policies and knowledge paths. Report conflict/unknown explicitly.
2. Establish the immediate activity, durability, archetype and material risks.
   Ask only for decisions that change the next step. Do not invent product facts.
3. Derive applicable requirements from activity, risks and existing policy.
   Separate required, recommended, deferred and not applicable.
4. Propose the smallest bounded change plan, including rationale, exact effects,
   verification, rollback and deliberate deferrals. No unnecessary docs or tools.
5. Apply only authorized, fresh additive changes. Stop on conflicts or scope
   violations; preserve user work. Never silently replace providers or policy.
6. Verify required capabilities with real evidence. Distinguish installed,
   configured, verified and enforced. Unknown/error is never pass.
7. Report readiness for the named activity, product certainty, limitations and
   the next experiment, implementation, investigation or human decision.

Use TDD for durable behavior, characterization tests for legacy change,
reproducible protocols for experiments, and domain/architecture rules only when
supported by actual needs. Reuse existing tools and skills. Keep AGENTS.md a
short repository-specific map; add knowledge documents only when useful.

For later ratchets, use tighten-harness with comparable evidence and approval.
Do not auto-promote policy, install companion skills without consent, or require
an orchestrator. Load only the relevant provider and engineering references.
```

## 20. Open decisions and boundaries

Resolve these incrementally through existing decision-recording practices. No need to decide all before B0.

| Decision | Recommended starting position | Revisit when |
|---|---|---|
| Public skill name | Keep `bootstrap-project-harness` | User-facing scope genuinely changes |
| Default profile | Contextual minimal plan, legacy full mode opt-in after validation | Comparative evidence supports promotion |
| Persistence | In-memory/profile receipt initially | Cross-session policy needs durable state |
| Schema location | Reuse common evidence/contracts; package required subsets | Shared helpers need independent distribution |
| Policy implementation | Small pure typed functions, no generic DSL | Rules become difficult to maintain or share |
| Approval mechanism | Human-reviewed diff; explicit trusted adapter later | Automation can establish actual authority |
| Stack support | Existing TS/Python first; preserve unsupported providers | Rust/data adapters prove useful |
| Documentation path | Discover existing paths; minimal suggested conventions | Actual routing ambiguity creates problems |
| CI enforcement | Observe and preserve; configure only when justified and authorized | Shared/release risk warrants trusted enforcement |
| Threshold policy | Existing binding rules preserved; new maintainability metrics advisory | Evidence supports a ratchet |
| Experiment integration | Minimal protocol and reproduction; consume shared contracts when available | Dedicated discovery/experiment capability matures |
| NSDH integration | Optional evidence provider | Semantic queries measurably improve specific task |

## 21. Research and source references

The following references consolidate the prior research discussion and established practices. They are included as reading and design anchors; the recommendations are a synthesis, not claims that the sources endorse this exact architecture. URLs were not independently rechecked during this consolidation turn.

- Current repository: [Peritia](https://github.com/ricardowendell/peritia); [bootstrap skill](https://github.com/ricardowendell/peritia/blob/main/skills/bootstrap-project-harness/SKILL.md); [tighten-harness](https://github.com/ricardowendell/peritia/blob/main/skills/tighten-harness/SKILL.md). Baseline inspection used the tree identified at the top; links to `main` may evolve.
- [Harness engineering for coding agent users — Martin Fowler site](https://www.martinfowler.com/articles/harness-engineering.html): feedforward and feedback loops at different frequencies.
- [Harness engineering — OpenAI](https://openai.com/index/harness-engineering/): repository knowledge routing, feedback and agent-oriented engineering environment.
- [Iterating development workflows with Codex — OpenAI Cookbook](https://developers.openai.com/cookbook/examples/codex/iterating-development-workflows-codex): incremental repository-specific workflow design.
- [Building Evolutionary Architectures](https://evolutionaryarchitecture.com/precis.html): fitness functions and incremental change.
- [Is Design Dead? — Martin Fowler](https://martinfowler.com/articles/designDead.html): evolutionary design, simplicity and refactoring.
- [Test-Driven Development — Martin Fowler](https://martinfowler.com/bliki/TestDrivenDevelopment.html): red-green-refactor and behavioral design.
- [The Practical Test Pyramid](https://martinfowler.com/articles/practical-test-pyramid.html): test granularity and feedback tradeoffs.
- [Matt Pocock's Skills](https://github.com/mattpocock/skills): shared domain language, grilling, TDD and modular design practices.
- [Superpowers](https://github.com/obra/superpowers): YAGNI, test-first and verification workflows.
- [Agent Skills specification](https://agentskills.io/specification): portable SKILL.md packaging, scripts and progressive disclosure.
- [Bounded Context — Martin Fowler](https://martinfowler.com/bliki/BoundedContext.html) and [Monolith First](https://martinfowler.com/bliki/MonolithFirst.html): explicit model boundaries without premature distribution.
- [arc42](https://docs.arc42.org/) and [Diátaxis](https://diataxis.fr/): lightweight architecture documentation and reader-oriented organization.
- [Architecture Decision Records — Michael Nygard](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions): short records of consequential decisions and context.
- [Opportunity Solution Trees — Product Talk](https://www.producttalk.org/opportunity-solution-trees/): outcomes, opportunities, solutions and assumption tests.
- [DORA: Working in small batches](https://dora.dev/capabilities/working-in-small-batches/) and [Continuous integration](https://dora.dev/capabilities/continuous-integration/): frequent integration and feedback.
- [Clean as You Code — SonarQube](https://docs.sonarsource.com/sonarqube-server/10.7/core-concepts/clean-as-you-code/overview): precedent for incremental quality policies.
- [JSON Schema](https://json-schema.org/), [in-toto Attestation Framework](https://github.com/in-toto/attestation), [OPA](https://www.openpolicyagent.org/): structural contracts, digest-bound evidence and policy separation. Borrow concepts before introducing runtimes.
- [Hypothesis](https://hypothesis.readthedocs.io/), [Import Linter](https://github.com/seddonym/import-linter), [dependency-cruiser](https://github.com/sverweij/dependency-cruiser), [Playwright](https://playwright.dev/): candidate reusable verification providers, not mandatory installation choices.

## 22. Definition of success and limitations

This capability succeeds when projects obtain a verified, proportionate engineering environment and can adapt it as objectives, risks and evidence change. It does not succeed merely because every template exists, every tool is installed or every metric is green. The desired result is less unnecessary process, more reproducible evidence, clearer product/domain knowledge, and safer consequential transitions.

This document consolidates the preceding bootstrap review and wider capability reference. It does not execute the current collector, run the repository test suite, benchmark providers, verify current backlog status, implement the illustrative schemas or modify the GitHub repository. Phase names, artifact shapes, latency budgets, policies, maturity labels and milestone ordering are proposed design decisions. They should be validated against representative projects, existing contracts and frozen evaluation fixtures. The first implementation should remain narrow and reversible: structured inventory, two activity-aware plan-only cases and explicit preservation of existing behavior. Expand only when the measured outcome warrants it.
