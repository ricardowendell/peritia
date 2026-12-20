// context.ts — compatibility barrel for the pure effect-free evidence
// discovery, assurance query and bounded handover context projections
// (SPEC-0191 / #118; decomposed under SPEC-0208 / #121 follow-up).
//
// Strict TypeScript and effect-free: the implementation lives in the eight
// cohesive context/* modules and performs no filesystem, child-process, git,
// network, clock, randomness or model access. This path preserves the complete
// previous export surface (values and types) and behavior for every consumer.
// Callers supply normalized observations produced by the existing
// evidence-contract / review-gate / store-adapter/modules; the modules only
// project, dedupe, sort, explain, check bounded context budgets and render
// deterministically. Query results are assessment data, never approval or an
// enforced gate allow.

export {
  CONTEXT_CONTRACT_VERSION,
  DEFAULT_CONTEXT_MAX_BYTES,
  DEFAULT_LIST_LIMIT,
  EXCLUDED_BY_DEFAULT,
  MAX_CONTEXT_CAP,
  MAX_LIST_LIMIT,
  SUPPORTED_EVIDENCE_SCHEMA_VERSION,
  UNTRUSTED_DATA_NOTICE,
} from "./context/contract.ts"
export type {
  BoundedContextProjection,
  ContextBudget,
  ContextCatalogInput,
  EvidenceDiagnostic,
  NormalizedBinding,
  NormalizedCheck,
  NormalizedCurrent,
  NormalizedException,
  NormalizedFilters,
  NormalizedObligation,
  NormalizedProvenance,
  NormalizedReceipt,
  NormalizedReceiptResult,
  NormalizedRun,
  QueryResult,
} from "./context/contract.ts"
export {
  codePointLength,
  escapeMarkdownData,
  quoteUntrustedMarkdown,
  sanitizeUntrustedText,
  stableJson,
  utf8ByteLength,
} from "./context/primitives.ts"
export {
  projectExplain,
  projectList,
  projectPending,
  projectShow,
  projectStatus,
} from "./context/projections.ts"
export {
  exitCodeForResult,
  renderContextMarkdown,
  renderResult,
} from "./context/render.ts"
export { buildBoundedContext } from "./context/handover.ts"
