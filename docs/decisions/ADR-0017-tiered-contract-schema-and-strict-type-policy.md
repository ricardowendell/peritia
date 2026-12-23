# ADR-0017: Tiered contract schema and strict-TypeScript policy

- **Status:** Accepted
- **Date:** 2026-12-23
- **Authority:** human — Ricardo Wendell (human) in the 2026-12-23 grilled planning session
- **Source:** V2.33.0 Phase 1 review and grilled decisions 2026-12-23; docs/analysis/architecture/contract-semantic-refresh.md (SPEC-0226), docs/evals/contract-semantic-refresh.md, docs/analysis/architecture/schema-tooling-spike.md (#108)

## Context

SPEC-0226 recorded that only EvidenceReceipt and the evidence bundle have published JSON Schema 2020-12 contracts, while many other contract families use handwritten runtime validators, strict TypeScript or Markdown-authoritative records. Its tiered matrix proposed targets; review found that treating all seven Tier 1 families as one schema queue was broader than the active wire need. The human narrowed the policy to prioritized active-wire schema work while preserving explicit deferrals, strict-TypeScript contracts where schemas add little, and the #108 no-adopt schema-tooling decision.

## Decision

Adopt the tiered schema/strict-type target policy with this narrowed queue: retain F1 EvidenceReceipt and F2 evidence bundle as existing Tier 1 contracts; queue F3 ReviewPacket/ReviewFindings/ReviewVerdict and then F4 ImplementationContract/ImplementationReceipt for versioned JSON Schema 2020-12 plus exported strict TypeScript types and differential/golden parity tests; move F5 ExperimentContract, F6 CapabilityProfile/resolver/first-run and F7 activation state to Tier 2 (documented strict TypeScript/runtime contracts with parity/golden vectors; formal JSON Schema only on a concrete consumer); preserve the remaining Tier 2/3 assignments and explicit deferrals from the Phase 1A matrix. ReviewGateDecision remains a documented strict TypeScript/runtime contract for now unless a concrete external consumer justifies a schema. Keep schema tooling no-adopt (#108), no runtime schema dependency, generated types or build step, keep existing v1 schemas/frozen fixtures byte-identical without silent rehash, keep structural, semantic, contextual and policy validation layers separate, and record that the pinned Phase 1 analysis pages are historical proposals while this ADR is the human decision.

## Alternatives considered

- **Adopt all seven proposed Tier 1 families as one schema queue:** Rejected as broader than current active-wire needs for local profile/activation/experiment surfaces that already have strict TypeScript and tests.
- **Adopt no schemas and rely only on runtime validators:** Rejected because active review and implementation wire contracts benefit from versioned structural schemas and parity/golden tests.
- **Adopt schema/type-generation tooling to derive schemas and types:** Rejected by the existing #108 no-adopt decision; tooling would need its own bounded human-approved dependency decision.

## Consequences

Narrows immediate formal-schema coverage and defers schemas for F5-F7 until a real consumer appears, accepting local strict-TypeScript contracts and test-only parity instead of broader schema surface; active Review and Implementation wire contracts get bounded parity work next. No schema, type, validator, fixture, dependency or behavior changes in this decision.
