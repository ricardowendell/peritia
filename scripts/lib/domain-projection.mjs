// domain-projection.mjs — thin compatibility re-export for the strict
// TypeScript DomainProjection owner (SPEC-0235 / ADR-0016).
//
// The pure implementation, type-only domain declarations, validation, parser,
// projection and renderer live in
// src/capabilities/decisions/domain-projection.ts. This legacy path keeps
// every existing export name, runtime value and behavior for current
// consumers; it adds no logic or effects. The side-effect-free import of the
// legacy decision-integrity module keeps that pure module in the public CLI
// runtime closure/archive allowlist while its glossary helpers delegate to the
// typed glossary owner.

import "./decision-integrity.mjs"

export {
  SCHEMA_VERSION,
  PRODUCER,
  ITEM_TYPES,
  validateDomainItem,
  parseDomainMarkdown,
  validateDomainMarkdown,
  projectGlossaryTerms,
  renderDomainProjection,
} from "../../src/capabilities/decisions/domain-projection.ts"
