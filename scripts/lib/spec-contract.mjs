// spec-contract.mjs — thin compatibility re-export for the strict TypeScript
// spec contract extraction (SPEC-0228 / ADR-0016).
//
// The pure deterministic projection/readiness/rendering logic lives in
// src/capabilities/spec/contract.ts. This legacy path keeps every existing
// export name, runtime value, error/return shape and behavior for current
// consumers; it adds no implementation, effects or dependency.

export {
  SPEC_CONTRACT_SCHEMA_VERSION,
  READINESS_SCHEMA_VERSION,
  CONTRACT_PRODUCER,
  READINESS_PRODUCER,
  PROFILES,
  DEFAULT_PROFILE,
  MODALITIES,
  projectSpecContract,
  evaluateSpecReadiness,
  renderSpecContract,
  renderSpecReadiness,
} from "../../src/capabilities/spec/contract.ts"
