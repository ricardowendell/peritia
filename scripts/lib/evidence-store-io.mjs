// evidence-store-io.mjs — compatibility re-export for the strict TypeScript
// project-local evidence store effects (SPEC-0202 / #121 slice C2).
//
// The bounded filesystem read/write/publication/cleanup effects live in
// src/adapters/evidence/store-io.ts, which calls the pure contract imported
// from "../../src/capabilities/evidence/store.ts". The only fixed Git
// observation subprocess (spawnSync( with shell:false) lives in
// src/adapters/evidence/git-observation.ts. This legacy path keeps every
// existing export name, runtime value, error/return shape and behavior for
// current consumers; it adds no implementation, effects or dependency.

export {
  applyCleanupPlan,
  applyGitignorePlan,
  applyMigrationPlan,
  defaultReviewRunId,
  exactBytesDigest,
  getRecord,
  listOrphans,
  listRecords,
  listRuns,
  loadStoredReviewPacket,
  observeProjectRoot,
  planCleanup,
  planGitignore,
  planLegacyMigration,
  publishReviewPacket,
  putRecord,
  resolveRecord,
  serializeStoreJson,
} from "../../src/adapters/evidence/store-io.ts"
