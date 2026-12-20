// activation-io.mjs — compatibility facade for the typed activation effect
// adapters under `src/adapters/activation/` (SPEC-0199).
//
// The bounded effects now live in strict Node 24 erasable TypeScript adapters;
// this legacy module path stays a thin re-export preserving every existing
// export name, async/Promise contract, error class identity, hook seam,
// ordering and behavior for all current callers and tests. It owns no
// behavior and shares no storage/transaction logic with the evidence store.

export {
  ActivationInputError,
  ActivationRevalidationError,
} from '../../src/adapters/activation/filesystem.ts'

export { readActivationObservation } from '../../src/adapters/activation/observation.ts'

export {
  acquireActivationLock,
  releaseActivationLock,
} from '../../src/adapters/activation/lock.ts'

export {
  formatApplyText,
  formatRollbackText,
  resolveCreatedAt,
  runActivationApply,
  runActivationRollback,
} from '../../src/adapters/activation/executor.ts'
