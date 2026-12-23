// implementation-contract.mjs — thin compatibility re-export for the strict
// TypeScript implementation contract extraction (SPEC-0230).
//
// The pure deterministic projection/validation logic lives in
// src/capabilities/evidence/implementation-contract.ts. This legacy path keeps
// every existing export name, runtime value, error/return shape and behavior
// for current consumers; it adds no implementation, effects or dependency.

export {
  SCHEMA_VERSION,
  PRODUCER,
  EXCEPTIONS,
  REASONS_SECTIONS,
  MODALITIES,
  projectImplementationContract,
  validateImplementationPrompt,
  stampContractSha,
  renderImplementationContract,
} from "../../src/capabilities/evidence/implementation-contract.ts"
