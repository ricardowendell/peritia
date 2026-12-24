// correction-proposal.mjs — thin compatibility re-export for the strict
// TypeScript CorrectionProposal owner (SPEC-0236 / ADR-0016).
//
// The pure implementation, type-only domain declarations, validation and rules
// arm live in src/capabilities/decisions/correction-proposal.ts. This legacy
// path keeps every existing export name, runtime value and behavior for current
// consumers; it adds no logic, effects or dependency.

export {
  CONTRACT_VERSION,
  CLASSES,
  SPLITS,
  APPLICABILITY,
  RATIONALE_STATUSES,
  TARGETS,
  EVALUATION_KINDS,
  PROMOTION,
  ABSTAIN_REASONS,
  ERROR_CODES,
  RULES_PROVENANCE,
  contextDigest,
  analyze,
  proposeFor,
  validateProposal,
  validateProposals,
} from "../../src/capabilities/decisions/correction-proposal.ts"
