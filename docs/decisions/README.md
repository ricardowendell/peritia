# Decisions

Material project and architecture decisions for Peritia, one ADR per decision.
Accepted ADRs are superseded by a new record rather than silently edited; link
the code, specs or docs affected by each decision.

Format: `ADR-NNNN-short-name.md` with Status, Context, Decision, Alternatives
considered (when given) and Consequences.

## Index

| ADR | Status | Decision |
| --- | --- | --- |
| [ADR-0001](ADR-0001-peritia-identity.md) | Accepted | Rename `agent-skills` to Peritia and preserve V1.0 compatibility |
| [ADR-0002](ADR-0002-shared-evidence-kernel.md) | Accepted | Shared evidence kernel vocabulary with separate execution and grading identity |
| [ADR-0003](ADR-0003-portable-review-gate.md) | Accepted | Portable review artifacts and a model-independent fail-closed review gate |
| [ADR-0004](ADR-0004-bootstrap-observation-plan-boundary.md) | Accepted | Read-only bootstrap observation and plan-only boundary preserve legacy collector behavior |
| [ADR-0005](ADR-0005-spec-contracts-are-provenance-bound-projections.md) | Accepted | Specification and implementation contracts are deterministic projections of Markdown intent |
| [ADR-0006](ADR-0006-decision-frontier-persistence.md) | Accepted | Persist a DecisionFrontier only when a session contains consequential unresolved decisions or needs to be resumed; not every conversation. |
| [ADR-0007](ADR-0007-modular-node-typescript-core.md) | Accepted | Keep the modular Node 24 ESM core and adopt strict incremental TypeScript for new shared domain logic, with one bounded migration pilot |
| [ADR-0008](ADR-0008-narrow-pure-kernel.md) | Accepted | Adopt a narrow pure kernel for capability-neutral shared primitives, with strict invariants and a declarative boundary gate |
| [ADR-0009](ADR-0009-explicit-review-enforcement-and-provenance.md) | Accepted | Separate pure review assessment from an explicit enforced current-fact boundary with producer provenance and caller-supplied authority |
| [ADR-0010](ADR-0010-project-local-evidence-store.md) | Accepted | Project-local evidence store: tracked profile config vs ignored operational state, deterministic root/path contract, immutable publication and explicit lifecycle |
| [ADR-0011](ADR-0011-commander-cli-runtime-dependency.md) | Accepted | Adopt one exact pinned Commander runtime dependency confined to `src/cli/**` and distribute its allowlisted closure in the self-contained release archive, preserving the frozen CLI contract and offline zero-install workflow |
| [ADR-0012](ADR-0012-dev-only-property-and-mutation-testing-tooling.md) | Accepted | Adopt exact pinned `fast-check@5.0.1` as dev-only property-testing tooling with its dev-only `pure-rand` closure (excluded from runtime/archive), keep manual seeded-mutant controls with independent oracles, and evaluate Stryker only in SPEC-0206 with no automatic adoption |
| [ADR-0013](ADR-0013-stryker-dev-only-evaluation-pilot.md) | Accepted | Record the bounded dev-only evaluation pilot of exact pinned `@stryker-mutator/core@10.2.0` (excluded from runtime/archive) with no automatic adoption, mandatory mutation gate or score threshold |
| [ADR-0014](ADR-0014-type-aware-oxlint-dev-only-adoption.md) | Accepted | Adopt exact pinned dev-only lint-only `oxlint@1.98.0` + `oxlint-tsgolint@7.1.2000` with an explicit fingerprinted exception baseline and mandatory `lint:code` gate, no formatter/auto-fix/runtime/archive adoption |
| [ADR-0015](ADR-0015-additive-cli-contract-v2-for-evidence-bundle-verbs.md) | Accepted | Authorize additive `cli-contract-v2` evidence-family verbs `export` (explicit write) and `inspect-bundle` (read-only), preserving v1 fixture bytes as history and existing verb behavior |
