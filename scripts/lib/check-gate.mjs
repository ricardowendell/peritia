// check-gate.mjs — thin compatibility wrapper for the strict TypeScript
// check-gate evaluator (SPEC-0246).
//
// The pure gate logic lives in src/capabilities/check/gate.ts. This wrapper
// only binds the canonical catalog through `resolveCatalogCheckPlan` when a
// request supplies an own `plan_request`; it contains no gate logic, reads no
// files, spawns no process, performs no network call and never mutates the
// request or the canonical catalog.
//
// A `.mjs` module cannot re-export TypeScript types, so the request/result
// types are documented here and owned by `gate.ts` and `plan.ts`:
//
// @typedef {import("../../src/capabilities/check/gate.ts").CheckGateRequest} CheckGateRequest
// @typedef {import("../../src/capabilities/check/gate.ts").CheckGateResult} CheckGateResult
// @typedef {import("../../src/capabilities/check/plan.ts").CheckPlanRequest} CheckPlanRequest
// @see ../../src/capabilities/check/gate.ts

import {
  CHECK_GATE_DECISIONS,
  CHECK_GATE_LOCAL_REASONS,
  CHECK_GATE_MODES,
  evaluateCheckGate,
} from "../../src/capabilities/check/gate.ts"
import { resolveCatalogCheckPlan } from "./check-plan.mjs"

export {
  CHECK_GATE_DECISIONS,
  CHECK_GATE_LOCAL_REASONS,
  CHECK_GATE_MODES,
  evaluateCheckGate,
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

/**
 * Evaluate the check gate, resolving a canonical catalog check plan when the
 * request carries an own `plan_request` field.
 *
 * @param {CheckGateRequest} [request]
 * @returns {CheckGateResult}
 */
export function evaluateCatalogCheckGate(request = {}) {
  if (!isPlainObject(request)) return evaluateCheckGate(request)
  if (!Object.prototype.hasOwnProperty.call(request, "plan_request")) {
    return evaluateCheckGate(request)
  }
  const { plan_request: planRequest, ...rest } = request
  if (planRequest === undefined || planRequest === null) {
    return evaluateCheckGate(rest)
  }
  if (isPlainObject(planRequest)) {
    const plan = resolveCatalogCheckPlan(planRequest)
    return evaluateCheckGate({ ...rest, plan })
  }
  const withoutPlan = { ...rest }
  delete withoutPlan.plan
  return evaluateCheckGate(withoutPlan)
}
