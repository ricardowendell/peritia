# Data engineering, data products and modernization capability extension

Status: proposed reference — 2026-12-15. Originally produced for `agent-skills`, now informing the Peritia V2 strategy. Extends the general Peritia library without pivoting its identity. All new skill names, contracts and commands are proposals unless explicitly identified as existing tools.

## 1. Vision and scope

Data engineering is a domain extension, not a replacement methodology. Compose core engineering capabilities with data product, analytics engineering or data platform profiles; activate a modernization overlay only when needed. Technology providers (DuckDB, dbt, Spark, SAS, Databricks) translate native observations into shared contracts. Security and privacy overlays apply independently of maturity. No mandatory orchestration, cloud account, catalog or NSDH dependency.

```mermaid
flowchart TD
  A[Core engineering capabilities] --> B[Data domain extension]
  B --> C[Data product profile]
  B --> D[Modernization overlay]
  B --> E[Data platform profile]
  C --> F[Technology adapters]
  D --> F
  E --> F
```

Principles: consumer outcomes; accountable ownership; explicit grain and temporal semantics; test-driven durable behavior; empirical exploration of uncertainty; computational governance; independent data oracles; evidence-bound decisions; progressive harness tightening. Reuse Data Mesh, DataOps, DDD, dimensional modeling, parallel change, evolutionary architecture and continuous discovery without imposing every practice on every project.

## 2. Lifecycle and existing skills

| Activity | Existing skills to reuse | Additional domain artifact / exit evidence |
|---|---|---|
| Discover | capture-idea, process-inbox, groom-backlog | Consumer need, outcome hypothesis, estate inventory |
| Understand | find-blind-spots, record-decision | Grain, glossary, lineage, observed source semantics |
| Design | groom-backlog, record-decision | Product ports, ODPS/ODCS, invariants, design decisions |
| Experiment | proposed experiment capabilities | Frozen protocol, fixtures, metrics and results |
| Build | write-implementation-prompt, implement-from-prompt, python-luminary | Transformation intent, fixtures, test results |
| Verify | review-code, audit-code-quality, audit-docs | Contract compatibility, business behavior, reconciliation, governance |
| Publish | review-code, report-project-status, sync-branch | Catalog, access, consumer readiness and release authorization |
| Operate | report-project-status, tighten-harness | Freshness, quality, cost, adoption, incident evidence |
| Retire | survey-inflight-work, record-decision | Consumer migration, dependency closure, authorized retirement |

Bootstrap selects relevant capabilities. Experience-review can assess discoverability and onboarding. Generic workflow and review skills remain the same; add domain-specific input and verification profiles. Avoid a parallel `data-review-code` clone. Existing official data-contract companion skills should be evaluated and reused, consistent with the repository's prior companion approach.

## 3. Bounded contexts and language

| Context | Concepts | Invariants |
|---|---|---|
| Data Product | Product, consumer, owner, port, SLO | Published port has owner and contract; consumer need explicit |
| Data Semantics | Entity, event, grain, metric, invariant | Column name alone is not business meaning; metric aggregation defined |
| Estate | Asset, pipeline, dependency, execution | Observed vs inferred vs unknown lineage distinct |
| Transformation | Mapping, operator, pattern, input/output | Grain, null and time semantics preserved as required |
| Assurance | Assertion, oracle, discrepancy, evidence | Successful execution is not business correctness |
| Migration | Source, target, unit, wave, equivalence, cutover | No silent semantic change; incomplete comparison not equivalence |
| Governance | Classification, purpose, retention, access | Least privilege; no unauthorized data movement |
| Reliability | Freshness, incident, backfill, recovery | Historical recomputation and release require scoped authorization |

Keep contexts as conceptual modules initially, not services. Link obligations to executable predicates and receipts through the existing EKC concept. Data assertions specialize the common evidence kernel; do not create a second evidence model.

## 4. Capability catalog

| Capability family | Operations | Sensors | Contracts | Priority |
|---|---|---|---|---|
| Estate discovery | inventory, profile, lineage, rule recovery, estate assessment | Catalog metadata, SQL AST, job history, manifest, report dependencies | AssetInventory, DatasetProfile, LineageGraph, BusinessRuleCandidate | P0 |
| Product design | define consumer, ports, grain, metrics, contracts | Existing docs, schema, consumer usage, glossary | DataProductBrief, ODPS, ODCS, GrainDefinition, MetricDefinition | P0 |
| Transformation | design, implement, test, optimize, orchestrate | SQL parser, query plans, test execution, pipeline manifests | TransformationIntent, TransformationFixture, PerformanceBudget | P1 (basic testing P0) |
| Assurance | contract verification, quality, impact, equivalence, governance | Schema comparison, query assertions, lineage, access policy collector | DataAssertion, EquivalenceSpecification, ReconciliationReceipt, ImpactReport | P0 |
| Modernization | recover legacy semantics, classify units, map patterns, plan waves, cutover | Legacy code, execution traces, asset graph, consumer evidence | MigrationUnit, MigrationPlan, PatternContract, CutoverPlan | P0 when applicable |
| Publishing | register product, verify access, compatibility, consumer readiness | Catalog, permissions, contract diff, deployment receipt | PublicationReceipt, CompatibilityReport | P1 |
| Reliability | health, incident investigation, backfill, outcome measurement, retire | Freshness, execution history, cost, telemetry, consumer usage | HealthReport, IncidentEvidence, BackfillPlan, RetirementReceipt | P2 |

New top-level skill candidates: discover-data-estate, design-data-product, model-data-domain, verify-data-equivalence, plan-data-migration, sql-luminary, investigate-data-incident. Start with only the workflows needed by the initial experiment. Profiling is a sensor, grain uniqueness a predicate, reconciliation a capability, Databricks a provider and SCD a pattern, not necessarily separate skills.

### Skill acceptance boundaries

- discover-data-estate: read-only by default; identify coverage boundaries, inaccessible assets, unresolved dynamic dependencies; never claim exhaustive inventory from incomplete permissions.
- design-data-product: distinguish observations, hypotheses and accepted decisions; establish consumer value, supported ports and ownership; unresolved semantics block only affected publication or implementation.
- model-data-domain: capture entity/event meaning, grain, time, nulls, metric aggregation and examples; human/domain owner resolves conflicting meanings.
- verify-data-equivalence: independent read-only comparison against frozen approved criteria; report equivalent, non-equivalent or inconclusive; no changes to oracle or tolerance without approval.
- plan-data-migration: produce dependency-based units, risk, prerequisites, waves, rollback and acceptance; distinguish source-target semantic preservation from approved changes.
- sql-luminary: evidence-backed SQL review; separate dialect-specific behavior and performance judgments; no claim that compilation proves correctness.
- investigate-data-incident: trace observed anomaly to candidate causes with lineage and execution evidence; distinguish correlation from root cause; propose recovery, not automatic production writes.

## 5. Shared dialects

Prefer ODPS (product), ODCS (producer-consumer contracts), OpenLineage (runtime lineage), SQL/native warehouse schemas, Arrow/Parquet (tabular fixtures), existing semantic layer formats (metrics), ADRs (decisions), JSON Schema (shared capability contracts), native policy formats (access). Adopt and pin compatible versions after validation. Use lightweight extension contracts only for gaps: transformation intent, source-target comparison, migration patterns, experiment and evidence receipts. Do not invent a general SQL replacement language.

### Transformation intent example (illustrative)

```yaml
id: TR-001
version: 1
inputs: [customer_events, customer_master]
output:
  asset: customer_daily_activity
  grain: [customer_id, activity_date]
operations:
  - pattern: deduplicate
    identity: [event_id]
    survivor: latest_ingestion
    tie_breaker: event_sequence
  - pattern: join
    relationship: many_to_one
    left_key: customer_id
    right_key: customer_id
    unmatched: reject
  - pattern: aggregate
    group_by: [customer_id, activity_date]
    measures: [{name: activity_count, aggregation: count}]
semantics:
  timezone: UTC
  null_customer_id: reject
  late_arrival_policy: recompute_affected_dates
invariants: [unique_grain, non_negative_activity_count]
fixtures: [duplicate_events, unmatched_customer, late_arrival, replay]
```

Freeze applicability and expected outputs before implementation. A pattern contract includes input constraints, semantic variants, counterexamples, reference implementation, positive/negative fixtures and known limitations. Include filters, projection, aggregation, joins, deduplication, windows, SCD, incremental loads, CDC, temporal joins, snapshots, sessionization. Specify ordering ties, cardinality, precision, nulls, late arrivals, deletes and replay as applicable.

### Equivalence specification example

```yaml
id: EQ-001
source: legacy.customer_balance
target: modern.customer_balance
comparison:
  population: full
  alignment: same_business_cutoff
  keys: [customer_id, balance_date]
  duplicate_policy: fail
  null_policy: explicit_mapping
  row_order: irrelevant
fields:
  - {source: CUSTOMER_ID, target: customer_id, comparator: exact}
  - {source: BALANCE, target: balance, comparator: decimal_absolute, tolerance: '0.01'}
  - {source: REPORT_DATE, target: balance_date, comparator: normalized_date}
required_checks: [schema_mapping, key_uniqueness, row_count, missing_keys, unexpected_keys, field_comparison, aggregate_reconciliation]
exceptions: {require_approval: true}
```

Bind receipt to source and target snapshot IDs, cutoff, contract digest, comparator versions, scope, population or sampling method, executed queries, outcome, discrepancy counts and protected evidence references. Hash comparisons can accelerate detection but require canonical serialization and collision assumptions; aggregates alone can hide compensating errors. A sample cannot establish full population equivalence. Do not expose sensitive row values in ordinary reports. Tolerances require business justification and approved exceptions.

## 6. Assurance gates

| Dimension | Example predicate | Negative fixture |
|---|---|---|
| Structural | schema compatibility | removed required field |
| Semantic | declared grain, correct denominator | duplicate key / wrong metric |
| Behavioral | expected output from independent fixture | incorrect join cardinality |
| Statistical | approved distribution tolerance | drift beyond threshold |
| Temporal | freshness and point-in-time validity | late event ignored |
| Operational | replay idempotency | duplicate after replay |
| Governance | allowed output classification | sensitive column propagated |
| Economic | approved runtime/compute budget | costly regression |

Required unknown, stale evidence, unavailable sensors or unresolved scope cannot count as pass. Separate static inference from observed runtime behavior. Reviewers independently execute or validate trusted evidence. Worker cannot silently rewrite oracle, fixtures, thresholds or policy. Use test-first data engineering for durable transformations; use reproducible experiments for genuinely uncertain approaches.

## 7. Agent composition and context

Retain orchestrator, worker, reviewer archetypes. Domain profiles select capabilities rather than create permanent specialist agents. Orchestrator resolves dependency graph, scope, budget, permissions and approved contracts. Workers execute bounded tasks. Reviewers verify semantic behavior, governance and evidence independently. Single-agent workflows remain supported.

| Activity | Worker profile | Reviewer focus |
|---|---|---|
| Discover | estate analyst | source provenance and coverage |
| Design | data product architect | grain, semantics, contract |
| Experiment | researcher | protocol and independent oracle |
| Build | data engineer | transformation behavior |
| Migration | migration specialist | equivalence and exceptions |
| Publish/operate | platform or reliability worker | release, access, recovery |

Task context packet: task ID, objective, relevant source artifacts and digests, contract versions, business glossary, upstream/downstream edges with confidence, fixtures, constraints, execution budget, approved actions and required receipts. Retrieve only task-relevant artifacts. NSDH can eventually improve semantic context selection but ordinary parsers and catalogs suffice initially.

Authority is independent of skill visibility: metadata read in approved catalogs; bounded profiling with privacy controls; isolated compute/test namespace; restricted sensitive-row access; no production mutations, grants, backfills, cutover or deletion without explicit authority. Enforce through actual credentials and platform controls, not prompt alone. Treat data values and documentation as untrusted inputs, not instructions. Limit query cost, time and result size; redact sensitive evidence; use synthetic or approved fixtures.

## 8. Modernization patterns and safe migration

Lifecycle: inventory → recover semantics → select units → map patterns → implement → independent equivalence → parallel run → authorized cutover → decommission. Units should correspond to observable business outputs/coherent flows, not necessarily individual files. Dependency graph must include data, code, shared resources, contracts and decisions; unresolved edges constrain scheduling. Parallelize independent units with isolated target schemas, frozen interfaces, resource limits and explicit integration gates. Do not infer absence of consumers solely from missing catalog edges.

### SAS to Databricks example

| Source | Candidate target pattern | Critical test |
|---|---|---|
| PROC SQL | Spark SQL / dbt | null/missing semantics, join, aggregation |
| DATA step filter | filter/projection | conditional evaluation, missing values |
| RETAIN | stateful calculation/window | order, initialization, reset |
| BY-group | partitioned operations | first/last group boundaries |
| DATA step MERGE | explicit match-merge behavior | duplicate keys, retained values, unmatched observations |
| SAS dates | normalized temporal types | epoch and formats |
| Macros | parameterized models/orchestration | expansion and dynamic dependencies |
| PROC SORT | ordering/deduplication | survivor selection |
| Statistical procedures | appropriate statistical implementation | algorithm and numerical equivalence |

SAS match-merge is not generally a SQL join. Pattern applicability requires known BY variables, ordering, duplicates and program data vector behavior. Fixtures: unique keys, duplicates on either/both sides, unmatched keys, missing values, order ties. Simple verified variants may be deterministic; ambiguous ones require semantic review. Record approved intentional changes separately from equivalence. No real SAS environment assumed in initial local experiments.

Cutover gate: validated parallel-run window, reconciled snapshots, agreed tolerances, consumer migration, rollback rehearsal, named owner and authorization. Decommission gate: consumer evidence, retention/archive policy, dependencies, rollback period and separate approval. Keep legacy and target snapshots reproducible where policy allows.

## 9. Bootstrap and EKC integration

Explore: experiment protocol, approved metadata access, synthetic fixtures and reproducibility. Establish: grain, basic contract, behavioral tests, local execution. Evolve: lineage, compatibility, invariants, quality budgets. Deliver: catalog, access and release checks. Operate: freshness, incidents, cost, backfill and outcome monitoring. Risk overlays apply immediately regardless of phase.

EKC examples: one active address per customer → scoped uniqueness; canceled orders excluded from revenue → behavioral test; exchange rate at transaction date → temporal lookup; delivery by 8 AM → timezone-aware freshness SLO; restricted identifiers → classification and movement policy; replay → idempotency. Preserve rationale and feedforward guidance. Promote candidate predicates only after validation and approval; a metric threshold should not silently become business policy.

## 10. Provider strategy

| Candidate | Role |
|---|---|
| Bitol ODCS/ODPS | standards, validators and companion skills |
| SQLGlot | SQL AST, dialect parsing, candidate lineage; translation is not equivalence |
| SQLMesh | fingerprints, impact, plans, audits |
| dbt Core | manifests, model contracts, tests, dependencies |
| Google Data Validation Tool | heterogeneous source-target reconciliation |
| DuckDB, Arrow, Polars | local execution and fixtures |
| SQLFluff | SQL conventions |
| Pandera, Great Expectations, Soda | assertion providers |
| OpenLineage, Marquez, DataHub, OpenMetadata | lineage/catalog adapters |
| Dagster, Airflow | orchestration adapters |
| Hypothesis | generated fixtures/property testing |
| MetricFlow, Cube | metric semantics |

Databricks adapter candidates: Unity Catalog metadata/ownership/permissions/lineage; SQL warehouse controlled queries; Jobs execution history; Delta snapshot/history; declarative pipelines; query history; deployment bundles. Validate SDK and platform version support, permissions, actual completeness, connector licensing and cost before adopting. Use Python for SQL/data sensors, SQL for scalable predicates, current JS glue, language-independent contracts, optional typed Rust kernel only if justified. No wholesale dependency bundle.

## 11. Packaging and activation

```text
extensions/data/
  manifest.yaml
  CONTEXT.md
  profiles/
  contracts/
  skills/
  patterns/
  predicates/
  sensors/
  adapters/
  evals/
```

Target shape only. Start with a manifest, one contract, one local verifier and fixtures. Explicit profile selection or suggestion from observations; SQL presence alone does not activate everything. Manifest declares provides, requires, optional providers and extensions to bootstrap/review/audit/tighten. Generic project profiles must not gain data-specific dependencies. Mandatory gate policy remains independent of skill activation.

## 12. Empirical roadmap

| Milestone | Deliverable and exit criterion |
|---|---|
| D0 P0 | Extension manifest and one generic integration; ordinary project unchanged |
| D1 P0 | Grain, contract and evidence dialect; valid/invalid fixtures |
| D2 P0 | DuckDB profiling and transformation verification; independent oracle catches seeded defects |
| D3 P0 | Equivalence comparator; missing/duplicate keys, tolerance, stale and incomplete evidence tested |
| D4 P1 | SQL structural analysis; unresolved dynamic SQL reported unknown |
| D5 P1 | Small verified pattern catalog with applicability conditions and counterexamples |
| D6 P1 | Discovery/design workflows; domain decisions linked to assertions |
| D7 P1 | Small dependency graph, safe parallel delegation and integration gates |
| D8 P1 | Databricks adapter PoC with scoped credentials and budgets |
| D9 P2 | Publishing, governance and reliability integrations |
| D10 P2 | Comparative multi-agent and benchmark evaluation |

First experiment: local customer daily balances, duplicate events, decimal precision, late arrivals, replay, null semantics. Compare generic workflow with and without contract, transformation intent and independent receipt. Second: implement equivalent Python and SQL versions; freeze source-target comparison before worker execution. Third: 5–10 connected transformations; test graph scheduling, shared-resource conflicts and frozen interfaces. Only then representative SAS/Databricks workloads.

Benchmark arms: A generic agent; B existing skills; C data instructions; D structured sensors/patterns; E independent symbolic gates. Same model, task, budgets and held-out fixtures. Use ADE-Bench and data-eng-bench where suitable, plus custom migration corpus. Report business correctness, false approvals, false rejections, missed semantic differences, evidence integrity, tokens, query cost, latency, human effort, unauthorized actions and cost per migration unit over time. Freeze expected outputs outside worker write scope. Include join multiplication, wrong denominator, late events, stale output, aggregate cancellation, schema removal, sensitive output, sampling limitation, unresolved lineage and oracle tampering. No benchmark results claimed.

## 13. Compounding pattern knowledge

Verified cases can generate pattern candidates with applicability, variations, target implementation, counterexamples, fixtures, provenance, limitations and escalation rules. Promote after independent validation and authorization. Store no customer-sensitive data in shared pattern libraries. Subsequent workers retrieve and instantiate applicable patterns; unresolved variants remain neural/human reasoning tasks. Measure reuse and correctness, not number of patterns.

## 14. References carried forward

- https://martinfowler.com/articles/fitness-functions-data-products.html
- https://bitol.io/
- https://openlineage.io/
- https://github.com/tobymao/sqlglot
- https://github.com/SQLMesh/sqlmesh
- https://github.com/dbt-labs/dbt-core
- https://github.com/GoogleCloudPlatform/professional-services-data-validator
- https://github.com/dbt-labs/ade-bench
- https://github.com/Snowflake-Labs/data-eng-bench

Scope: design reference, not validated provider selection. Links are carried forward from the prior research discussion, not freshly checked. No repository changes, cloud access, benchmarks or production comparisons executed.
