// evidence-contract.mjs — compatibility re-export for the strict TypeScript
// evidence contract extraction (SPEC-0200 / #121 slice B).
//
// The pure structural contract lives in
// src/capabilities/evidence/contract.ts and the semantic gate/eligibility/
// provenance rules live in src/capabilities/evidence/eligibility.ts. This
// legacy path keeps every existing export name, runtime value, error/return
// shape and behavior for current consumers; it adds no effects or dependency.

export {
  ALLOWLIST_COMPATIBILITY_NOTE,
  EVIDENCE_BASES,
  EXECUTION_KEYS,
  GRADING_KEYS,
  OUTCOMES,
  PROTECTED_HANDOVER_PROVENANCE,
  PROVENANCE_LEVELS,
  RECEIPT_KEYS,
  RECEIPT_TIMESTAMP,
  SCHEMA_VERSION,
  canonical,
  isValidReceiptTimestamp,
  validateReceiptStructure,
} from "../../src/capabilities/evidence/contract.ts"

export {
  classifyProducerProvenance,
  classifyReceiptProvenance,
  createReceiptHandover,
  evaluateGate,
  isProtectedReceiptHandover,
  readReceiptHandover,
  regradeEligibility,
  validateReceipt,
} from "../../src/capabilities/evidence/eligibility.ts"
