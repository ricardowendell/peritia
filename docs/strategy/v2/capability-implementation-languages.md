# Capability implementation languages and portable execution contracts

Status: proposed architectural decision and experiment plan — 2026-12-15.
Scope: Peritia (originally produced for `agent-skills` and now informing the Peritia V2 strategy); complements AGENT-SKILLS-CAPABILITY-REFERENCE.md, BOOTSTRAP-CAPABILITY-REFERENCE.md and EXECUTABLE-KNOWLEDGE-COVERAGE.md. No migration is authorized by this document.

## Decision hypothesis

Keep working `.mjs` helpers and evaluation infrastructure. Use strict TypeScript selectively for growing Node components. Use Python for specialized data, AST and scientific sensors. Evaluate Rust for a small typed symbolic kernel, not a rewrite. Language-independent contracts are the architectural commitment; language selection is reversible.

| Option | Strength | Cost | Suitable use |
|---|---|---|---|
| JavaScript ESM | Existing tests, low friction, portable scripts | Weak static invariants | Small collectors, adapters, rendering, hashes |
| TypeScript | Incremental migration, discriminated unions | Runtime validation still necessary; runtime compatibility | Larger Node modules, host adapters, profile resolver |
| Python + uv | Data ecosystem, Pydantic, Hypothesis, inline script metadata | Interpreter and dependency distribution | SQL analysis, profiling, experiments, data assurance |
| Rust | Strong encapsulation, enums, explicit errors, native distribution | Build matrix, migration and release overhead | Candidate pure policy/evidence logic |

Node native TypeScript execution, where supported, strips erasable types; it does not type-check. Pin supported runtime versions and run explicit type checking. PEP 723 scripts can declare dependencies; pin or lock them for reproducibility. Do not adopt a new runtime solely to replace a reliable tiny script.

## Portable capability protocol

Use JSON Schema with explicit dialect and versions as an interchange boundary. A CLI accepts a JSON file or stdin, emits one JSON result on stdout and diagnostics on stderr. Human-readable output is optional and never a machine contract. Avoid arbitrary shell strings from untrusted inputs; represent executable and arguments separately. Declare side effects, working directory, timeout, resource budget and required authority. Version providers separately from schemas. No implicit network access or installation.

Illustrative commands (not implemented):

```sh
capabilities bootstrap inspect --root . --json
capabilities bootstrap assess --input assessment-input.json
capabilities evidence validate --input receipt.json
```

Example result envelope:

```json
{
  "schema_version": "1.0",
  "operation": "bootstrap.assess",
  "provider": {"id": "assessment", "version": "0.1.0"},
  "subject_digest": "sha256:<digest>",
  "outcome": "unknown",
  "diagnostics": [{"code": "REQUIRED_EVIDENCE_MISSING", "message": "Behavioral verification not established"}],
  "result": {"readiness": "blocked"}
}
```

Suggested process exits: 0 valid operation/result (even when a read-only assessment concludes blocked), 1 failed verification predicate when explicitly invoked as a gate, 2 invalid input, 3 unavailable provider, 4 execution error, 5 denied operation. Document each command's semantics; never infer a pass from process success alone. Keep `pass`, `fail`, `unknown`, `error`, `not_applicable` distinct. Bind evidence to actual relevant working-tree content, configuration, provider and input hashes, not Git HEAD alone. Validate both input and output; schemas do not prove semantic truth. Evidence from untrusted providers is not automatically authoritative.

## Domain modeling

Use small value objects for digest, capability ID, version, repository path, predicate ID and authorization scope. Model alternatives as tagged unions rather than unrelated Boolean flags. Distinguish installation, availability, configuration, verification and enforcement; these are independent dimensions, not necessarily a single linear state. Separate domain objects from serialization DTOs and validate conversions. Constructors enforce invariants; deserialization must not bypass checks.

```rust
pub struct ProposedPlan { /* private validated fields */ }
pub struct ApprovedPlan { /* private plan and authorization */ }
pub struct AppliedPlan { /* private execution receipt */ }

pub fn approve(plan: ProposedPlan, auth: Authorization)
    -> Result<ApprovedPlan, PolicyError> { /* validate digest, scope, expiry */ }
pub fn apply(plan: ApprovedPlan)
    -> Result<AppliedPlan, ExecutionError> { /* recheck freshness before writes */ }
```

Illustrative pseudocode, not compilable implementation. Type states help prevent accidental transitions but cannot prove authorization authenticity, external side effects, or absence of races. Separate pure policy evaluation from filesystem/process adapters. Treat execution receipts and human approval as different artifacts.

## First discriminating experiment

Implement `assess(observations, profile, policy) -> Assessment` as a pure function. Reuse existing JS inventory; do not start with a Rust filesystem scanner or config mutation engine. Compare equivalent strict TypeScript/JS and Rust implementations on a shared frozen corpus. Use JSON Schema fixtures, golden expected results, property tests and malformed input tests. Suggested properties: deterministic output for identical input; required unknown never ready; irrelevant optional capability never blocks; conflicts cannot silently select a provider; no unauthorized policy relaxation; stale evidence cannot satisfy requirements. Test duplicate IDs, missing fields, unsupported versions, inconsistent observations, contradictory policy, invalid digest, and ordering invariance where ordering is not semantic.

Metrics: development effort, defect classes caught, ease of adding a rule, conformance, startup latency, binary/package size, installation friction on macOS/Linux/Windows, maintenance and agent integration. Predeclare meaningful success thresholds before comparing. Rust adoption requires a demonstrated benefit sufficient to justify distribution overhead. A valid result is to retain TypeScript or JavaScript.

## Candidate tooling (evaluate, do not install wholesale)

- JS/TS: node:test, strict tsc, Ajv, fast-check, parseArgs, dependency-cruiser; Zod/TypeBox only if they simplify runtime validation without duplicating schemas.
- Python: uv, pytest, Hypothesis, Pydantic; native domain libraries.
- Rust: serde, serde_json, schemars, jsonschema, clap, thiserror, proptest, insta, assert_cmd; add petgraph, toml_edit, hashing or tracing only when required. Schema generation and validation need conformance tests to ensure the supported dialect is consistent.

## Incremental roadmap

1. L0 — preserve existing scripts; inventory their interfaces and consumers.
2. L1 — define one portable schema and golden fixtures; wrap an existing collector without behavior changes.
3. L2 — implement pure readiness evaluator in Rust as an experiment, compare against a baseline.
4. L3 — publish a stable CLI boundary only if the comparison supports it; maintain fallback during adoption.
5. L4 — connect bootstrap and evidence consumers; move only proven domain-intensive logic.
6. L5 — decide packaging and supported platforms; pin versions, verify checksums and test installation from fresh environments.

One crate or module initially. Avoid a plugin ABI, daemon, graph database, new DSL, shared runtime or mandatory NSDH dependency. Skill bundles must remain portable; package helpers explicitly with their dependencies or point at a pinned verified external provider. NSDH may supply semantic facts but must not be required for basic capabilities.

## References from the discussion

- Node TypeScript support: https://nodejs.org/api/typescript.html
- PEP 723: https://peps.python.org/pep-0723/
- uv scripts: https://docs.astral.sh/uv/guides/scripts/
- Schemars: https://docs.rs/schemars/
- JSON Schema: https://json-schema.org/

These references and proposals are carried forward from the discussion, not a fresh benchmark or repository implementation. No tests or migrations have been performed.
