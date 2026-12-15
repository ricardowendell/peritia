# ADR-0002: Shared evidence kernel with separate execution and grading identity

- **Status:** Accepted
- **Date:** 2026-12-15

## Context

Peritia produces evidence in several contexts — the eval runner and stored runs,
citation checking, bootstrap readiness and language sensors — with different
local shapes for observations, outcomes, subjects and provenance. V2 introduced
the evaluation pyramid, safe regrading and model-free economics needs, while the
harness freeze and the rejection of new frameworks constrain how a common
vocabulary can be introduced. A single unified evidence domain model or policy
engine would be premature; per-helper contracts would keep stale, untrusted and
regradable evidence ambiguous.

## Decision

Use one small **shared boundary vocabulary** for evidence rather than one unified
domain model. `EvidenceReceipt` is one producer evaluation over one subject,
inputs, policy digest and fixture, carrying named `PredicateResult`s and separate
`execution_identity` and `grading_identity`; each context keeps its own local
model and translates through a thin adapter.

- Keep the contract and pure validator/gate dependency-free; JSON Schema documents
  the boundary and the validator implements only its core rules.
- `grading_identity` is the canonical term for oracle/rubric/judge/scoring
  version; an `evaluation identity` field is not added.
- Derived grading names its immutable parent (`derived_from`) and is allowed only
  when execution identity is unchanged and the recorded execution artifact is
  sufficient; otherwise the result is unknown or a fresh execution is required.
- The producer reports `not_applicable`; the caller's requirement decides whether
  a required predicate may be inapplicable, so a producer cannot self-exempt a
  mandatory guarantee. Duplicate or conflicting predicate ids fail closed.
- Bind one real existing producer/consumer pair (`checkRun` → `check-eval-run`)
  through the thin adapter with existing default output preserved. Do not add a
  new framework, runtime, DSL, policy engine or harness surface.
- Canonical terms live in [`docs/glossary.md`](../glossary.md).

## Alternatives considered

- **Per-helper contracts only:** rejected — keeps subject/policy/identity
  semantics incompatible and cannot support portable evidence, review or
  regrading.
- **Unified evidence domain / general policy engine:** rejected — speculative
  abstraction and a new framework before concrete consumers justify it.
- **Separate execution and grading receipt frameworks:** rejected — duplicates
  shapes and provenance; one receipt vocabulary carries both identities.
- **Rewrite existing eval/helpers:** rejected — loses V1 historical evidence and
  violates the harness freeze; one bounded adapter proves the boundary first.

## Consequences

M0 keeps the evidence contract, validator, fixtures, trust boundary and one real
adapter small; #38 remains the first review consumer. Cross-context semantics
such as readiness and evaluation economics translate into this vocabulary rather
than widening it. Future changes to identity or regrading require a new decision
record and conformance fixtures.
