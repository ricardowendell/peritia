// decision-frontier.mjs — thin compatibility re-export for the strict
// TypeScript DecisionFrontier owner (SPEC-0234 / ADR-0016).
//
// The pure implementation, type-only domain declarations, validation and
// readiness bridge live in src/capabilities/decisions/decision-frontier.ts.
// This legacy path keeps every existing export name, runtime value and behavior
// for current consumers; it adds no logic, effects or dependency.

export {
  SCHEMA_VERSION,
  PRODUCER,
  DISPOSITIONS,
  shouldPersistFrontier,
  validateDecisionFrontier,
  projectUnresolvedQuestions,
  applyFrontierToReadiness,
  renderDecisionFrontier,
} from "../../src/capabilities/decisions/decision-frontier.ts"
