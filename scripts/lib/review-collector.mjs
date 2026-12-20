// review-collector.mjs — compatibility re-export for the strict TypeScript
// review collector effects (SPEC-0202 / #121 slice C2).
//
// The bounded Git/subprocess observation, filesystem scanning via
// filesystem-io.ts and ReviewPacket assembly live in
// src/adapters/evidence/git-observation.ts. This legacy path keeps every
// existing export name, runtime value, error/return shape and behavior for
// current consumers; it adds no implementation, effects or dependency.

export {
  COLLECTOR_VERSION,
  DEFAULT_TIMEOUT_MS,
  EFFECT_CLASSES,
  MAX_OUTPUT_BYTES,
  MAX_TIMEOUT_MS,
  PRODUCER,
  collectReviewPacket,
  diffFiles,
  frameEntriesDigest,
  normalizeCheckDescriptors,
  parseSpec,
  resolveCommit,
  reviewPolicyDigest,
  reviewedSubjectDigest,
  scanIgnored,
  scanWorkingTree,
  workingTreeDigest,
} from "../../src/adapters/evidence/git-observation.ts"
