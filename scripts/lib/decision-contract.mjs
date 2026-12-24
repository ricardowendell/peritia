// decision-contract.mjs — thin compatibility re-export for the strict
// TypeScript DecisionContract owner (SPEC-0236 / ADR-0016).
//
// The pure implementation, type-only domain declarations, validation and rules
// arm live in src/capabilities/decisions/decision-contract.ts. This legacy path
// keeps every existing export name, runtime value and behavior for current
// consumers; it adds no logic, effects or dependency.

export {
  CONTRACT_VERSION,
  QUESTION_KINDS,
  FUNCTION_IDS,
  SPLITS,
  FEATURES,
  ABSTAIN_REASONS,
  ERROR_CODES,
  SCORE_TOLERANCE,
  RULES_PROVENANCE,
  digestOf,
  questionDigest,
  questionFor,
  validateQuestion,
  validateAnswer,
  validatePair,
  distributionFor,
  decide,
} from "../../src/capabilities/decisions/decision-contract.ts"
