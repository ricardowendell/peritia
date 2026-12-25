// check-plan.mjs — thin compatibility wrapper for the strict TypeScript check
// declaration inventory and deterministic check-plan resolver (SPEC-0243).
//
// The pure resolution logic lives in src/capabilities/check/plan.ts. This
// wrapper only binds the canonical catalog (`CHECKS`, `PROFILES`,
// `EFFECT_CLASSES`) and profile argv overrides from `check-catalog.mjs`; it
// contains no plan, applicability, closure or validation logic of its own, reads
// no files, spawns no process and never mutates the canonical `CHECKS` objects.
//
// A `.mjs` module cannot re-export TypeScript types, so the request/result types
// are documented here and owned by `plan.ts`:
//
// @typedef {import("../../src/capabilities/check/plan.ts").CheckPlanRequest} CheckPlanRequest
// @typedef {import("../../src/capabilities/check/plan.ts").CheckPlanResult} CheckPlanResult
// @typedef {import("../../src/capabilities/check/plan.ts").CheckPlanEntry} CheckPlanEntry
// @typedef {import("../../src/capabilities/check/plan.ts").CheckDeclaration} CheckDeclaration
// @typedef {import("../../src/capabilities/check/plan.ts").CheckPlanFinding} CheckPlanFinding
// @see ../../src/capabilities/check/plan.ts

import { CHECKS, EFFECT_CLASSES, PROFILES, argvFor } from "./check-catalog.mjs"
import {
  APPLICABILITY_STATUSES,
  AVAILABILITY_STATUSES,
  CLOSURE_SCOPES,
  CLOSURE_STATUSES,
  REQUIRED_STATUSES,
  resolveCheckPlan,
} from "../../src/capabilities/check/plan.ts"

export {
  APPLICABILITY_STATUSES,
  AVAILABILITY_STATUSES,
  CLOSURE_SCOPES,
  CLOSURE_STATUSES,
  REQUIRED_STATUSES,
  resolveCheckPlan,
}

/**
 * Resolve a check plan using the canonical catalog declarations, profiles and
 * effect classes. Canonical catalog inputs always override same-named values in
 * the request.
 *
 * @param {CheckPlanRequest} [request]
 * @returns {CheckPlanResult}
 */
export function resolveCatalogCheckPlan(request = {}) {
  const profile = typeof request?.activity?.profile === "string" ? request.activity.profile : null
  const declarations = CHECKS.map((entry) => ({
    ...entry,
    argv: [...argvFor(entry, profile)],
  }))
  return resolveCheckPlan({
    ...request,
    declarations,
    profiles: Object.keys(PROFILES),
    effect_classes: [...EFFECT_CLASSES],
  })
}
