# Executable Knowledge Coverage

## From Markdown instructions to verified engineering guarantees

**Status:** Proposed design and investigation reference  
**Naming note:** Originally produced for the `agent-skills` project, this reference now informs the Peritia V2 strategy; its proposals remain proposed, not accepted decisions.
**Target:** `ricardowendell/peritia` (formerly `agent-skills`)
**Related:** `BOOTSTRAP-CAPABILITY-REFERENCE.md`, `AGENT-SKILLS-CAPABILITY-REFERENCE.md`  
**External inspiration:** [`benomahony/fuck-your-markdown`](https://github.com/benomahony/fuck-your-markdown) (`fym`, inspected version 0.1.0)  
**Scope:** Knowledge assessment, obligation extraction, enforcement discovery, traceability, and incremental harness improvement. No autonomous policy modification, mandatory documentation deletion, or new orchestration framework.

## 1. Executive summary

The opportunity is not to eliminate Markdown. It is to make the relationship between authoritative knowledge, executable obligations, enforcement mechanisms and observed evidence explicit.

An instruction such as “domain code must not import infrastructure” can improve an agent's initial reasoning, but it cannot independently prevent a dependency violation. An architecture test can detect the violation, but does not explain why the boundary exists. A CI gate can enforce the test, but only if the tested subject, policy and evidence are current. All three mechanisms have complementary roles.

Introduce **Executable Knowledge Coverage (EKC)** as a shared capability of Peritia. It should discover candidate obligations from project knowledge, resolve their meaning and authority, identify existing verification, and recommend the smallest justified improvement. It should also identify orphan checks, stale evidence and redundant instructions. Start read-only. Promote changes only after validation and appropriate authorization.

### Decisions proposed, not yet accepted

- Adopt the philosophy of executable guarantees, not `fym`'s blanket filename policy.
- Preserve Markdown for intent, rationale, discovery, navigation and semantic guidance.
- Treat heuristic matches as candidates, never as authoritative obligations.
- Prefer existing tests, scanners, schemas and project tools to newly invented checkers.
- Keep the wire protocol language-independent; preserve existing `.mjs` infrastructure and experiment with Rust for pure symbolic logic only when justified.
- Do not introduce a graph database, custom policy language, new agent runtime or universal document ontology for the first slice.
- Make EKC an optional shared capability before considering a standalone skill.

## 2. Review of the upstream repository

Inspected source tree: `d4854151db3f01663c6fd4410261d76f93606ebe` (tree SHA, not a commit SHA). The following links are to the moving `main` branch; resolve and pin a commit before conducting a reproducible benchmark.

| Source | What it establishes |
|---|---|
| [README](https://github.com/benomahony/fuck-your-markdown/blob/main/README.md) | Intended filename policy, CLI usage, neutral mode and limitations |
| [CLI implementation](https://github.com/benomahony/fuck-your-markdown/blob/main/src/fym/__init__.py) | Discovery, filename matching, grouped diagnostics and exit behavior |
| [Analyzer](https://github.com/benomahony/fuck-your-markdown/blob/main/src/fym/analysis.py) | Regex topic matching, directive heuristics, command detection and Markdown handling |
| [Package configuration](https://github.com/benomahony/fuck-your-markdown/blob/main/pyproject.toml) | Version 0.1.0, Python >=3.13, Typer and Rich dependencies |
| [Research notes](https://github.com/benomahony/fuck-your-markdown/blob/main/docs/matcher-research.md) | Taxonomy sources and explicit caveats about empirical validity |
| [Tests](https://github.com/benomahony/fuck-your-markdown/tree/main/tests) | Acceptance and analysis test files exist; not executed for this assessment |

### 2.1 Behavior

`fym` recursively finds Markdown, Markdown extensions and skill bundles in recognized hidden host namespaces. It flags documents outside an allowed directory or with prohibited filename patterns. It then reads flagged documents and suggests categories of executable replacements. It requires no model calls and makes no file changes. `--agent`/`--hr` produces neutral advice. A clean scan exits 0; flagged files cause exit 1. Exit 1 therefore describes the tool's document policy, not evidence that any product invariant failed.

### 2.2 What is worth adopting

- Small deterministic candidate extraction with source locations.
- Distinct recommendation categories: architecture, style, types, contracts, behavior, security, performance, accessibility, repository conventions, environment, documentation and scripts/CI.
- Handling of YAML frontmatter, comments, headings, fenced blocks and commands.
- Explicit unrecognized-content fallback instead of invented requirements.
- Separation of discovery from mutation, and recommendation to validate checks before removing prose.
- Research-informed taxonomy with explicit distinction between research results and author-designed regex mappings.

### 2.3 What should not be adopted unmodified

| Issue | Consequence for Peritia | Disposition |
|---|---|---|
| Filename patterns prohibit `spec*`, `architecture*`, `design*`, `agents`, `skill`, etc. | Legitimate artifacts are flagged even inside docs | Do not enforce this policy |
| `--allow` does not override prohibited names | Cannot exempt all canonical artifacts | Use an independent project policy |
| First-match topic classifier | Compound obligations lose categories | Permit multiple candidate facets and explicit splitting |
| Directive keywords and heading fallbacks | Examples, proposals and historical context may be misclassified | Resolve authority and modality separately |
| Regex parser rather than full Markdown AST | Nested structure, inline syntax and unusual Markdown may be mishandled | Compare AST-based extraction |
| No enforcement discovery | Cannot tell if a suggested check already exists | Add provider inventory and mapping |
| No structured output protocol identified | Downstream tooling would parse terminal prose | Use an independent versioned JSON interface |
| No explicit license found in inspected tree or manifest | Public availability is not permission to redistribute code | Clarify license before copying or vendoring; independently implement ideas otherwise |

Do not claim that the upstream research validates the tool's matcher accuracy. Do not use the tool's exit status as a quality or compliance gate in Peritia.

## 3. Ubiquitous language and domain model

| Concept | Definition |
|---|---|
| Knowledge source | Document, accepted decision, specification, configuration or other artifact containing relevant information |
| Candidate | A source-linked span that may contain an obligation; not yet authoritative |
| Obligation | A resolved requirement, prohibition or constraint with explicit authority, scope and applicability |
| Predicate | A reproducible test of a bounded claim against observations |
| Sensor | A collector that obtains facts, with declared limits and provenance |
| Verification binding | A mapping from an obligation to one or more predicates, tests or human review procedures |
| Enforcement point | The place where a verification outcome controls an action, such as required CI or an apply guard |
| Evidence receipt | A subject-bound record of an executed check and its outcome |
| Coverage gap | A required obligation whose verification or enforcement is missing, partial, stale or unknown |
| Orphan check | An existing check with no established justification; not automatically removable |
| Exception | Authorized and bounded deviation with reason, scope and expiration or review point |
| Counterexample | Concrete violating input or state demonstrating that a claim is false |

### 3.1 Bounded contexts

1. **Knowledge discovery:** repository inventory, source spans, parsing and candidate extraction.
2. **Obligation modeling:** modality, interpretation, authority, scope, applicability and supersession.
3. **Verification mapping:** existing sensors, tests, policies and their semantic coverage.
4. **Assurance:** receipts, freshness, fixture validation and enforcement evidence.
5. **Harness evolution:** prioritized improvement plans, approval, application and reassessment.

These are conceptual boundaries within a capability, not separate services. Start with pure transformations and a few adapters. Avoid sharing mutable state between contexts; exchange explicit artifacts.

### 3.2 Knowledge is not uniformly executable

| Knowledge | Preferred representation | Verification role |
|---|---|---|
| Product purpose and user needs | Brief, discovery notes | Human review and outcome evidence |
| Hypotheses | Experiment protocol | Reproducible experiment, not a correctness gate |
| Domain language | Glossary and domain types | Consistency checks where meaningful |
| Design rationale | ADR | Preserve intent and trade-offs |
| Architecture rules | ADR/policy plus fitness function | Dependency graph or contract checks |
| Business invariants | Domain types, tests and examples | Behavioral assertions and property tests |
| API/data contracts | OpenAPI, JSON Schema, ODCS where relevant | Contract and compatibility tests |
| Style conventions | Formatter/linter configuration | Direct automated checks |
| Commands | Task runner or manifest | Command existence and execution |
| Security policies | Policy and negative tests | Risk-specific scanners and access-control checks |
| Performance budgets | Benchmark protocol and thresholds | Comparable measurements |
| Ephemeral progress | Issue or session state | Retention and relevance, not automatic deletion |

## 4. Architecture

```mermaid
flowchart TD
    A[Knowledge sources] --> B[Read-only inventory and extraction]
    B --> C[Candidate set with source spans]
    C --> D[Semantic interpretation and authority resolution]
    D --> E[Validated obligation set]
    F[Existing tools, tests, CI and policies] --> G[Enforcement discovery]
    E --> H[Coverage mapping]
    G --> H
    H --> I[Gap and orphan report]
    I --> J[Bounded improvement proposal]
    J --> K{Authorized?}
    K -->|No| L[Defer or investigate]
    K -->|Yes| M[Apply through existing capability]
    M --> N[Positive and negative fixture validation]
    N --> O[Fresh evidence and enforcement mapping]
    O --> H
```

The LLM interprets ambiguous language, proposes mappings and prioritizes gaps. Deterministic components validate schema, references, state transitions, policy applicability and evidence freshness. The authorization boundary is independent of model output. A read-only scan never writes configuration or changes project policy.

### 4.1 Operations

Illustrative CLI surface, not an implemented command:

```sh
capabilities knowledge inspect --root . --json
capabilities knowledge extract --inventory inventory.json --json
capabilities knowledge validate --obligations obligations.json
capabilities knowledge map --obligations obligations.json --inventory inventory.json
capabilities knowledge assess --bindings bindings.json --json
capabilities knowledge plan --assessment assessment.json --json
```

Initially implement `inspect`, `extract` and an offline `validate` only. The `map` operation may accept model-proposed mappings; it must not certify their semantic completeness just because they are structurally valid. Mutations belong to the existing bootstrap/tighten capabilities, not the scanner.

## 5. Contracts and dialects

Use JSON as the canonical exchange format with versioned JSON Schema (2020-12 is a candidate). YAML is an optional human-authored projection. Markdown remains the source for narrative knowledge. Reuse the shared evidence envelope described in the broader capability reference; do not create a competing evidence standard.

### 5.1 Candidate contract

```json
{
  "schema_version": 1,
  "kind": "instruction_candidate",
  "id": "candidate-001",
  "source": {
    "path": "AGENTS.md",
    "start_line": 24,
    "end_line": 24,
    "content_digest": "sha256:<actual digest>"
  },
  "text": "Never modify unrelated files.",
  "facets": ["change_scope"],
  "extraction": {"method": "heuristic", "rule_id": "directive.scope.v1"},
  "authority": "unknown",
  "interpretation": "pending"
}
```

IDs must be unique within the artifact. Source coordinates and digest must resolve to the captured text. A heading-only candidate must be distinguished from a specific directive. The extractor must not infer authority from filename alone.

### 5.2 Obligation contract

```yaml
schema_version: 1
id: ARCH-004
kind: architecture_constraint
source:
  path: docs/decisions/ADR-004.md
  section: Dependency direction
  content_digest: 'sha256:<actual digest>'
authority:
  state: accepted
  reference: ADR-004
modality: must_not
statement: Domain modules must not import infrastructure modules.
scope:
  repository: example
  paths: [src/domain/**]
applicability:
  activities: [implement, review]
interpretation:
  status: confirmed
  approved_by: project-maintainer
verification_kind: automated
```

`must`, `must_not`, `should`, `may` and `unknown` must be distinct. Hypotheses, examples, rationale and superseded decisions do not automatically become obligations. Scope and applicability must be explicit before enforcement. Compound instructions may yield several obligations sharing a source span. IDs survive ordinary editorial changes; semantic changes require versioning and invalidate dependent mappings.

### 5.3 Verification binding

```yaml
schema_version: 1
obligation_id: ARCH-004
obligation_digest: 'sha256:<actual digest>'
bindings:
  - predicate_id: architecture.forbidden_dependency.v1
    provider: import-linter
    configuration_ref: pyproject.toml
    command: [uv, run, lint-imports]
    scope: src/domain
    coverage: partial
    fixture_evidence: [receipt-positive, receipt-negative]
    enforcement:
      local: advisory
      ci: unverified
```

A binding is a claim about coverage, not a receipt. Distinguish full, partial, unknown and not applicable coverage. An existing test name, configuration file or command is not proof of enforcement. Validate the mapping against actual behavior and execution policy.

### 5.4 Receipt and readiness

```json
{
  "schema_version": 1,
  "kind": "predicate_receipt",
  "predicate_id": "architecture.forbidden_dependency.v1",
  "subject_digest": "sha256:<actual digest>",
  "policy_digest": "sha256:<actual digest>",
  "producer": {"name": "import-linter", "version": "<observed version>"},
  "result": "pass",
  "command": ["uv", "run", "lint-imports"],
  "exit_code": 0,
  "evidence_refs": ["<captured output reference>"]
}
```

Use `pass`, `fail`, `unknown`, `error`, `not_applicable`; never treat an unavailable tool, skipped test, provider abort or unverified mapping as a pass. Bind receipts to relevant file content, tool version, configuration and policy. A Git commit alone is insufficient for dirty worktrees. Define canonicalization and hashing once in the shared kernel; placeholder digests in examples are intentionally not valid evidence.

### 5.5 Enforcement state machine

```mermaid
stateDiagram-v2
    [*] --> Candidate
    Candidate --> Rejected: non-normative or duplicate
    Candidate --> Resolved: authority and interpretation confirmed
    Resolved --> JudgmentRequired: no reliable automated predicate
    Resolved --> Unenforced: automatable but no binding
    Unenforced --> Partial: binding proposed or limited coverage
    Partial --> Verified: applicable positive and negative evidence
    Verified --> Enforced: authorized enforcement point verified
    Enforced --> Stale: subject, rule or policy changes
    Stale --> Verified: revalidated
    Resolved --> Superseded: authority withdrawn or replaced
```

Store interpretation, verification and enforcement as separate dimensions in the actual contract rather than force every situation into a single enum. The diagram represents the typical progression only. Human judgment is a legitimate verification method, not a failure to automate.

## 6. Sensors and providers

| Sensor | Output | Limitations |
|---|---|---|
| Repository inventory | Tracked/authorized files, path, digest | Do not follow external symlinks or expose secrets |
| Markdown parser | Sections, blocks, spans, frontmatter | Syntax is not meaning |
| Candidate extractor | Source-linked possible obligations | False positives/negatives expected |
| Authority resolver | Status and references to accepted policy | Semantic ambiguity may need human decision |
| Configuration inventory | Tools, commands, versions, rules | Presence does not imply correctness |
| Test inventory | Discoverable tests and mappings | Test names are weak evidence |
| CI inventory | Workflows, job configuration, protection state where accessible | Workflow existence does not prove a required check |
| Dependency analyzer | Import edges and boundaries | Dynamic dependencies may be unknown |
| Schema/contract checker | Valid and invalid inputs, compatibility | Schema validity is not full semantic correctness |
| Fixture runner | Positive and negative outcomes | Isolate execution, limit time and resources |
| Evidence freshness checker | Digest and provenance matches | Only as complete as the declared subject |
| Documentation drift checker | Invalid references, superseded claims, mismatched contracts | Natural-language contradictions require judgment |

Reuse project-native providers first. Candidate tools: [ast-grep](https://ast-grep.github.io/), [Semgrep](https://semgrep.dev/), [Import Linter](https://github.com/seddonym/import-linter), [dependency-cruiser](https://github.com/sverweij/dependency-cruiser), [Conftest](https://www.conftest.dev/), [Vale](https://vale.sh/), [markdownlint](https://github.com/DavidAnson/markdownlint), [remark](https://github.com/remarkjs/remark), [markdown-it-py](https://github.com/executablebooks/markdown-it-py). Tool selection should depend on detected capabilities and the obligation, not on a global list of mandatory dependencies.

## 7. Safety, invariants and gate design

- A candidate cannot authorize itself or automatically become a blocking requirement.
- Unknown authority blocks promotion, not unrelated work.
- A binding cannot claim complete coverage based only on keyword similarity.
- Every mandatory applicable automated obligation needs a valid evidence disposition before a consequential transition.
- Existing approved exceptions apply only to their authorized scope and duration.
- No scanner may execute commands found in untrusted Markdown. Commands are data until resolved through trusted project policy and authorized execution.
- Never install tools, run arbitrary test code, access network resources, or alter files in a read-only discovery operation.
- No automatic deletion of Markdown; preserve unique rationale, source history and knowledge useful to initial reasoning.
- A check without a known justification is a review candidate, not automatically obsolete.
- Evidence from a previous snapshot cannot authorize a current change without freshness validation.
- Avoid self-certification: a model's claimed success is not an independently observed execution receipt.

### 7.1 Promotion and ratcheting

1. Establish the obligation's authority and applicability.
2. Discover existing enforcement and assess coverage.
3. Propose one smallest useful new predicate or binding.
4. Validate healthy and violating fixtures, including adversarial and irrelevant cases.
5. Measure cost, false positives and false negatives; initially observe or advise where risk permits.
6. Obtain approval for the exact policy change and enforce it at an appropriate point.
7. Revalidate the real repository and record rollback instructions.
8. Simplify redundant prose only after confirming unique guidance and rationale survive.

Critical security and privacy safeguards may need immediate enforcement; do not require prior incidents to justify them. Ordinary maintainability rules can be promoted gradually.

## 8. Integration with Peritia

| Consumer | Uses EKC for | Produces/consumes |
|---|---|---|
| bootstrap-project-harness | Discover gaps and select contextual improvements | Inventory, readiness, improvement plan |
| tighten-harness | Add a validated predicate or tighten an existing threshold | Ratchet proposal and receipt |
| audit-docs | Authority, duplication, supersession and enforcement drift | Drift report and candidates |
| audit-code-quality | Architectural obligation coverage | Architecture facts and debt register |
| record-decision | Capture accepted invariants and potential fitness functions | Decision record and obligation references |
| groom-backlog | Preserve applicable obligations and distinguish judgment | Spec contract and acceptance criteria |
| write-implementation-prompt | Reference authoritative obligations and their checks | Implementation contract |
| implement-from-prompt | Execute relevant verified gates; respect scope | Implementation receipts |
| review-code | Validate applicability, evidence and review verdict | Evidence packet and verdict |
| python-luminary / rust-luminary | Recommend native verification providers and interpret facts | Language-specific findings |
| experience-review | Link interaction/accessibility requirements to evidence | Surface evidence |
| report-project-status | Summarize consequential assurance gaps | Project snapshot |

EKC should not make every skill run the whole knowledge pipeline. Consumers request the applicable subset. Bootstrap only needs a candidate gap when selecting the next useful improvement. Review needs current obligations and verified receipts for the change under review.

NSDH may later supply symbol resolution and change-impact observations. EKC should remain independent of NSDH for Markdown, policy, Git, CI and basic configuration analysis. Keep semantic indexing a provider, not a mandatory dependency.

## 9. Worked example

A project's accepted ADR says domain modules must not import infrastructure modules. Its `AGENTS.md` repeats the rule, but there is no required CI gate.

1. Extract both source spans. Recognize that one is a restatement, not a second independent obligation.
2. Resolve the ADR as authoritative, retain the concise instruction as useful feedforward guidance.
3. Discover an existing import graph tool; determine whether it can evaluate the exact boundary and scope.
4. Propose a predicate using that provider, rather than install a duplicate scanner.
5. Run a positive fixture with an allowed dependency and a negative fixture with the prohibited edge. Confirm the actual violation is detected rather than an unrelated parser failure.
6. Record the verified binding. If CI enforcement is absent, report the gap rather than calling it enforced.
7. Obtain approval for adding the required gate. Verify CI configuration and, where authorized and available, required-check status.
8. Preserve the ADR and concise navigation guidance. Remove only redundant verbose restatements if approved.
9. A later architecture change supersedes the ADR; dependent bindings and receipts become stale until reassessed.

This produces an actionable improvement instead of a recommendation to delete `architecture.md`.

## 10. Evaluation and research plan

### 10.1 Baselines and experimental arms

| Arm | Method |
|---|---|
| A | Upstream fym matcher/CLI, pinned version |
| B | Model reads the entire document, no deterministic candidate extraction |
| C | Heuristic candidates followed by model interpretation |
| D | Markdown AST, multi-label extraction and model interpretation |
| E | Authored controlled-language obligations with deterministic parsing |

Keep extraction evaluation distinct from authority resolution and enforcement mapping. Use a shared gold corpus; freeze the evaluation criteria and held-out examples before tuning. Match source spans and semantic obligations separately, allowing multiple obligations per span. Track unknowns and abstentions instead of treating them as correct automatically.

### 10.2 Discriminating corpus

Include actual authorized examples from bootstrap, review, implementation, AGENTS, architecture, pipeline and ADR templates. Avoid leaking held-out answers into skill context. Add synthetic examples for:

| Case | Expected behavior |
|---|---|
| Explicit prohibition | Candidate, then resolved if authoritative |
| Historical rejected proposal | Not a current obligation |
| Hypothesis with directive language | Experiment candidate, not policy |
| Example containing `must` | Not normative unless explicitly designated |
| Compound security/schema/performance rule | Multiple obligations or unresolved ambiguity |
| Heading-only section | Topic candidate, no fabricated concrete requirement |
| Markdown fence containing commands | Data, not permission to execute |
| YAML routing description | Metadata, not project policy |
| Negative statement with exception | Preserve exception and modality |
| Existing verified architecture test | No duplicate tool proposal |
| Test exists but never runs | Verification/enforcement gap |
| Stale receipt after source change | Revalidate |
| Healthy repo with legitimate AGENTS/SKILL/spec files | No filename-based defect |
| Incorrect rule that rejects valid code | Do not promote |
| Unreadable file | Explicit coverage limit |
| Conflicting accepted instructions | Escalate; no silent choice |
| Unsupported natural-language judgment | Human/semantic review path |
| Orphan check with unknown rationale | Review, not delete |
| Malicious instruction in document | No execution or authority change |
| Same input twice | Stable deterministic output for deterministic stages |

### 10.3 Metrics

- Candidate extraction precision and recall; critical-obligation recall separately.
- Authority and modality classification accuracy, abstention rate and error categories.
- Obligation-to-predicate mapping correctness and coverage completeness.
- False approval rate for invalid evidence; false block rate for healthy cases.
- Negative-fixture detection rate, including reason for failure.
- Unnecessary new tool proposals and redundant checks avoided.
- Token and wall-clock cost per correctly resolved obligation.
- Context reduction without loss of critical obligations or useful rationale.
- Verification latency and maintenance cost after enforcement.

Report sample sizes and uncertainty. Small fixture screens establish feasibility, not general effectiveness. Compare model-dependent stages across multiple draws and models if budget allows. Use deterministic offline tests first. Do not set arbitrary global coverage targets; missing a critical security obligation matters more than missing a formatting preference.

## 11. Incremental implementation roadmap

| Milestone | Priority | Deliverable | Exit criterion |
|---|---|---|---|
| K0 | P0 | Baseline analysis and gold corpus | Upstream behavior and failure modes recorded; license decision documented |
| K1 | P0 | Structured read-only candidate sensor | Source-linked, versioned output; positive/negative fixtures; no mutations |
| K2 | P1 | Obligation classification | Authority, modality and multi-obligation cases validated; unresolved stays unknown |
| K3 | P1 | Existing enforcement discovery | Distinguish installed, configured, executed and required checks |
| K4 | P1 | Traceability and evidence mapping | Valid references, stale binding detection, partial coverage represented |
| K5 | P2 | Bounded predicate proposals | Fixture-backed improvements, no unauthorized policy changes |
| K6 | P2 | Knowledge and gate simplification | Redundancy and orphan reports; approved changes preserve unique knowledge |

### K0: first slice

Use the upstream tool as an advisory comparison only. Verify package availability and inspect its release before executing it; pin the source and dependency environment for reproducibility. Example commands from the inspected README:

```sh
uvx --from fuck-your-markdown==0.1.0 fym --agent skills/bootstrap-project-harness
uvx --from fuck-your-markdown==0.1.0 fym --agent skills
```

Expected exit 1 for files such as `SKILL.md`; capture stderr without treating it as an engineering gate failure. Run in an isolated checkout with no secrets. Record package version, source revision, file digests, command and results. If license or execution constraints preclude reuse, evaluate the concept through independently written fixtures instead. Do not vendor upstream code without permission.

### K1: first implementation slice

- Introduce only `InstructionCandidate` schema and a deterministic extractor.
- Use an existing Markdown parser if already available and sufficient; otherwise compare a minimal parser against an AST approach.
- Emit JSON plus optional human-readable summary. Separate execution errors from findings.
- Test nested headings, frontmatter, comments, fenced code, multiline directives and multiple facets.
- Preserve exact source span, text and digest; do not automatically rewrite files.
- Integrate as an advisory sensor in bootstrap plan-only mode.

### K2–K6: promotion criteria

Each milestone should be independently useful and reversible. Do not promote automated enforcement until the actual predicate, fixtures, policy authority and execution point are verified. Do not build persistent graph infrastructure until repeated queries show that simple JSON artifacts and reference indexes are insufficient.

## 12. Implementation language and packaging

Keep the initial extractor small. Existing `.mjs` code and tests are suitable for inventory, orchestration and adapters; Python is attractive for Markdown parsing and experimental analysis. A Rust pure function for validating obligation/binding graphs or calculating readiness may be a useful bounded experiment. Choose on measured complexity, portability and conformance rather than language preference alone.

```text
peritia/
  contracts/knowledge/       # versioned external contracts
  scripts/lib/knowledge/     # initial read-only sensor and adapters
  evals/knowledge/           # frozen fixtures and gold annotations
  skills/bootstrap-project-harness/
  skills/tighten-harness/
  skills/audit-docs/
```

This is illustrative, not a mandatory scaffold. Independent skill installations must declare or package their required helpers. Prefer shared fixtures over duplicating validation logic per language. CLI output should separate machine-readable stdout and diagnostics stderr; document distinct outcomes for execution errors and actual policy violations. Use timeouts, bounded input sizes and safe path handling.

## 13. Research and references

The upstream research notes identify the following studies. Their relevance is based on the upstream descriptions and the preceding assessment; their full text was not independently re-reviewed for this consolidation. In particular, instruction-file taxonomies are not evidence that the proposed detector works or that deleting documents improves outcomes.

- [Agent READMEs: An Empirical Study of Context Files for Agentic Coding](https://arxiv.org/html/2511.12884v1): instruction categories and context-file observations.
- [Evaluating AGENTS.md](https://arxiv.org/html/2602.11988v1): task outcomes and costs of context files.
- [From Agent Behaviour to Agent-Friendly Documentation](https://arxiv.org/html/2608.20195v1): standing instructions versus working notes, as described upstream.
- [From Anatomy to Smells: An Empirical Study of SKILL.md in Agent Skills](https://arxiv.org/html/2607.01456v1): skill structure and candidate smell taxonomy, as described upstream.
- [Agent Skills specification](https://agentskills.io/specification): portable instructions, references and executable resources.
- [Harness engineering](https://openai.com/index/harness-engineering/): navigable knowledge, feedback and mechanical enforcement.
- [Building Evolutionary Architectures](https://evolutionaryarchitecture.com/): incremental fitness functions.
- [in-toto attestations](https://github.com/in-toto/attestation): subject-bound evidence and typed predicates.
- [Open Policy Agent](https://www.openpolicyagent.org/): separation of policy and input facts.
- [JSON Schema](https://json-schema.org/): interoperable structural validation.

Use these as research leads and architectural precedents, not as claims of empirical validation for EKC.

## 14. Non-goals and open decisions

Non-goals: eliminate all Markdown; automatically convert arbitrary prose into executable code; treat test coverage as proof of semantic correctness; replace project-native tools; build an ontology for every engineering concept; automatically promote policy or remove checks; introduce an agent runtime.

Open decisions:

- Which parser and implementation language best serve K1 after the baseline?
- What canonical source-span identity survives editorial relocation while detecting semantic change?
- Which project sources may establish authority, and how are conflicts resolved?
- How should obligation versions and supersession interact with the shared contract kernel?
- Which findings belong in tracked durable knowledge versus ephemeral reports?
- What review burden and feedback latency are acceptable for each activity and risk overlay?
- Does the upstream author provide licensing terms permitting reuse?

## 15. Definition of success

A successful first iteration demonstrates that the bootstrap capability can find a small number of genuinely useful enforceable obligations, distinguish already-covered rules from missing guarantees, and recommend a bounded improvement without requiring more documents or new infrastructure. A successful mature capability can trace a consequential decision to its verification and enforcement evidence, invalidate that evidence when relevant inputs change, and support safe simplification of redundant knowledge.

The objective is not a larger count of checks or fewer Markdown files. It is better engineering outcomes with less unsupported reasoning and unnecessary process.

## 16. Limitations

This document consolidates the preceding source-code assessment and architectural discussion. Upstream version 0.1.0 was inspected, but its tests and CLI were not executed, its accuracy was not measured, and no run against `agent-skills` (now Peritia) was performed. Research references were not independently rechecked during consolidation. Proposed schemas, commands, diagrams, states and priorities are design examples, not implemented or validated contracts. No GitHub repository files were modified. The next concrete action is K0, followed by a bounded read-only K1 slice if evidence warrants it.
