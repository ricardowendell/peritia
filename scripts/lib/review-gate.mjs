// review-gate.mjs — compatibility re-export for the strict TypeScript review
// gate extraction (SPEC-0201 / #121 slice C1).
//
// The pure review artifact validation, digest, assessment gate and explicit
// enforced review boundary live in
// src/capabilities/evidence/review-gate.ts. This legacy path keeps every
// existing export name, runtime value, error/return shape and behavior for
// current consumers; it adds no implementation, effects or dependency.

export {
  COVERAGE_STATUSES,
  SCHEMA_VERSION,
  SEVERITIES,
  VERDICT_STATES,
  digestOf,
  evaluateEnforcedReviewBoundary,
  evaluateReviewGate,
  findingsDigest,
  isValidReviewTimestamp,
  packetDigest,
  validateFindings,
  validatePacket,
  validateVerdict,
  verdictDigest,
} from "../../src/capabilities/evidence/review-gate.ts"
