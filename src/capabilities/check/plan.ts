// plan.ts — pure check declaration inventory and deterministic check-plan
// resolution for V2.34.0 `#135` S1 (SPEC-0243).
//
// This module is strict Node 24 native erasable TypeScript and effect-free: it
// imports only the `Criterion` and `Obligation` types from the pure spec
// contract, and performs no filesystem, process, network, clock, randomness,
// model or check execution access. It consumes canonical catalog-shaped
// declarations plus explicit caller inputs and returns a deterministic,
// JSON-serializable plan that keeps declared availability, applicability,
// required status and caller-only authority separate. Unknown applicability is
// explicit and never silently optional; unknown input closure conservatively
// resolves to full-subject-or-fresh-execution.
//
// The enumerations below are check-plan-local. They are not the evidence
// semantic-projection vocabulary (`SEMANTIC_CLOSURE_SCOPES`,
// `SEMANTIC_CLOSURE_STATUSES`, `SEMANTIC_APPLICABILITY_STATES`), which covers
// bundle-fact semantic closure over supplied evidence rather than plan-time
// closure over explicit declarations, diff and input dependencies.

import type { Criterion, Obligation } from "../spec/contract.ts"

const RAW_AVAILABILITY_STATUSES: readonly ["declared", "undeclared", "invalid"] = [
  "declared",
  "undeclared",
  "invalid",
]
export const AVAILABILITY_STATUSES = Object.freeze(RAW_AVAILABILITY_STATUSES)

const RAW_APPLICABILITY_STATUSES: readonly ["applicable", "not-applicable", "unknown"] = [
  "applicable",
  "not-applicable",
  "unknown",
]
export const APPLICABILITY_STATUSES = Object.freeze(RAW_APPLICABILITY_STATUSES)

const RAW_REQUIRED_STATUSES: readonly ["required", "not-required", "unknown"] = [
  "required",
  "not-required",
  "unknown",
]
export const REQUIRED_STATUSES = Object.freeze(RAW_REQUIRED_STATUSES)

const RAW_CLOSURE_STATUSES: readonly ["known", "unknown"] = ["known", "unknown"]
export const CLOSURE_STATUSES = Object.freeze(RAW_CLOSURE_STATUSES)

const RAW_CLOSURE_SCOPES: readonly ["changed-inputs", "full-subject-or-fresh-execution"] = [
  "changed-inputs",
  "full-subject-or-fresh-execution",
]
export const CLOSURE_SCOPES = Object.freeze(RAW_CLOSURE_SCOPES)

export type AvailabilityStatus = (typeof AVAILABILITY_STATUSES)[number]
export type ApplicabilityStatus = (typeof APPLICABILITY_STATUSES)[number]
export type RequiredStatus = (typeof REQUIRED_STATUSES)[number]
export type ClosureStatus = (typeof CLOSURE_STATUSES)[number]
export type ClosureScope = (typeof CLOSURE_SCOPES)[number]

export type CheckRiskLevel = "low" | "medium" | "high" | "unknown"

export type CheckDeclaration = {
  readonly id: string
  readonly argv: readonly string[]
  readonly profiles: readonly string[]
  readonly classification: string
  readonly effect: string
  readonly title?: string
  readonly description?: string
  readonly modality?: string
  readonly prerequisites?: readonly string[]
  readonly timeoutSeconds?: number
  readonly owner?: string
  readonly files?: readonly string[]
  readonly exitCodes?: Readonly<Record<string, string>>
  readonly skipRules?: readonly unknown[]
  readonly profileArgv?: Readonly<Record<string, readonly string[]>>
}

export type CheckActivityInput = {
  readonly profile?: string | null
  readonly check_ids?: readonly string[] | null
}

export type CheckAuthorityInput = {
  readonly kind: string
  readonly status: string
}

export type CheckPolicyInput = {
  readonly required_check_ids?: readonly string[] | null
  readonly authority?: CheckAuthorityInput | null
  readonly obligations?: readonly Obligation[] | null
}

export type CheckRiskInput = {
  readonly level?: CheckRiskLevel | null
  readonly check_ids?: readonly string[] | null
}

export type CheckDiffInput = {
  readonly paths: readonly string[] | null
  readonly complete: boolean
}

export type CheckInputDependency = {
  readonly paths: readonly string[] | null
  readonly complete: boolean
}

export type CheckPlanRequest = {
  readonly declarations?: readonly CheckDeclaration[] | null
  readonly profiles?: readonly string[] | null
  readonly effect_classes?: readonly string[] | null
  readonly activity?: CheckActivityInput | null
  readonly policy?: CheckPolicyInput | null
  readonly risk?: CheckRiskInput | null
  readonly diff?: CheckDiffInput | null
  readonly input_dependencies?: Readonly<Record<string, CheckInputDependency | null>> | null
  readonly criteria?: readonly Criterion[] | null
}

export type CheckPlanReasonStatus = {
  readonly status: AvailabilityStatus | ApplicabilityStatus | RequiredStatus
  readonly reasons: string[]
}

export type CheckPlanAvailability = {
  readonly status: AvailabilityStatus
  readonly reasons: string[]
}

export type CheckPlanApplicability = {
  readonly status: ApplicabilityStatus
  readonly reasons: string[]
}

export type CheckPlanRequiredStatus = {
  readonly status: RequiredStatus
  readonly reasons: string[]
}

export type CheckPlanAuthority = {
  readonly kind: string | null
  readonly status: string | null
  readonly source: "caller" | "none"
}

export type CheckPlanClosure = {
  readonly status: ClosureStatus
  readonly scope: ClosureScope
  readonly inputs: string[] | null
  readonly reasons: string[]
}

export type CheckPlanEntry = {
  readonly id: string
  readonly declared: boolean
  readonly availability: CheckPlanAvailability
  readonly applicability: CheckPlanApplicability
  readonly required_status: CheckPlanRequiredStatus
  readonly authority: CheckPlanAuthority
  readonly closure: CheckPlanClosure
  readonly argv: string[]
  readonly effect: string | null
  readonly timeout_seconds: number | null
  readonly owner: string | null
  readonly prerequisites: string[]
}

export type CheckPlanFindingLevel = "error" | "warning"

export type CheckPlanFindingCode =
  | "invalid-declaration"
  | "duplicate-declaration-id"
  | "unknown-declaration-profile"
  | "unknown-declaration-effect"
  | "undeclared-check-reference"
  | "unknown-requested-profile"
  | "invalid-caller-authority"
  | "invalid-canonical-catalog"
  | "malformed-caller-input"

export type CheckPlanFinding = {
  readonly level: CheckPlanFindingLevel
  readonly code: CheckPlanFindingCode
  readonly check_id: string | null
  readonly message: string
}

export type CheckPlanResult = {
  readonly entries: CheckPlanEntry[]
  readonly profile: string | null
  readonly authority: CheckPlanAuthority
  readonly required_check_ids: string[]
  readonly applicable_check_ids: string[]
  readonly unknown_applicability_ids: string[]
  readonly unknown_required_status_ids: string[]
  readonly undeclared_check_ids: string[]
  readonly closure_complete: boolean
  readonly obligations: { readonly provided: boolean; readonly items: Obligation[] }
  readonly criteria: { readonly provided: boolean; readonly items: Criterion[] }
  readonly findings: CheckPlanFinding[]
}

type UnknownRecord = Record<string, unknown>

const hasOwn = (record: UnknownRecord, key: string): boolean =>
  Object.prototype.hasOwnProperty.call(record, key)

function isPlainRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function toUnknownArray(value: unknown): readonly unknown[] | null {
  return Array.isArray(value) ? value : null
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0
}

function compareCodeUnits(left: string, right: string): number {
  if (left < right) return -1
  if (left > right) return 1
  return 0
}

function sortCodeUnits<T extends string>(values: readonly T[]): T[] {
  return [...values].sort(compareCodeUnits)
}

function sortedUnique(values: readonly string[]): string[] {
  return sortCodeUnits([...new Set(values)])
}

function readNonEmptyStringList(value: unknown): string[] | null {
  const items = toUnknownArray(value)
  if (items === null) return null
  const out: string[] = []
  for (const item of items) {
    if (!isNonEmptyString(item)) return null
    out.push(item)
  }
  return out
}

function readStringList(value: unknown): string[] | null {
  const items = toUnknownArray(value)
  if (items === null) return null
  const out: string[] = []
  for (const item of items) {
    if (typeof item !== "string") return null
    out.push(item)
  }
  return out
}

function isNonEmptyStringArray(value: unknown): value is readonly string[] {
  return readNonEmptyStringList(value) !== null
}

const FINDING_LEVELS: Readonly<Record<CheckPlanFindingCode, CheckPlanFindingLevel>> = {
  "invalid-declaration": "error",
  "duplicate-declaration-id": "error",
  "unknown-declaration-profile": "error",
  "unknown-declaration-effect": "error",
  "undeclared-check-reference": "error",
  "unknown-requested-profile": "warning",
  "invalid-caller-authority": "error",
  "invalid-canonical-catalog": "error",
  "malformed-caller-input": "warning",
}

function findingMessage(code: CheckPlanFindingCode, checkId: string | null): string {
  return checkId === null ? `finding ${code}` : `finding ${code} for ${checkId}`
}

function makeFinding(code: CheckPlanFindingCode, checkId: string | null): CheckPlanFinding {
  return {
    level: FINDING_LEVELS[code],
    code,
    check_id: checkId,
    message: findingMessage(code, checkId),
  }
}

function normalizeIdList(value: unknown, onMalformed: () => void): string[] | null {
  if (value === undefined || value === null) return null
  const items = toUnknownArray(value)
  if (items === null) {
    onMalformed()
    return null
  }
  const ids: string[] = []
  for (const item of items) {
    if (!isNonEmptyString(item)) {
      onMalformed()
      return null
    }
    ids.push(item)
  }
  return ids
}

const MODALITIES: readonly string[] = ["MUST NOT", "MUST", "SHOULD NOT", "SHOULD", "MAY"]

function isNumberRecord(value: unknown): value is { readonly line: number } {
  return isPlainRecord(value) && typeof value.line === "number" && Number.isFinite(value.line)
}

function isCriterion(value: unknown): value is Criterion {
  if (!isPlainRecord(value)) return false
  if (typeof value.id !== "string") return false
  if (typeof value.text !== "string") return false
  if (typeof value.text_digest !== "string") return false
  return isNumberRecord(value.source)
}

function isObligationAuthority(value: unknown): value is { kind: "spec"; status: string } {
  return isPlainRecord(value) && value.kind === "spec" && typeof value.status === "string"
}

function isObligationApplicability(
  value: unknown,
): value is { condition: string | null; profile: string } {
  if (!isPlainRecord(value)) return false
  if (typeof value.profile !== "string") return false
  return value.condition === null || typeof value.condition === "string"
}

function isObligationVerification(value: unknown): value is { criteria: string[] } {
  if (!isPlainRecord(value)) return false
  const criteria = toUnknownArray(value.criteria)
  if (criteria === null) return false
  for (const item of criteria) {
    if (typeof item !== "string") return false
  }
  return true
}

function isObligationSource(
  value: unknown,
): value is { path: string; section: string; line: number } {
  if (!isPlainRecord(value)) return false
  if (typeof value.path !== "string") return false
  if (typeof value.section !== "string") return false
  return typeof value.line === "number" && Number.isFinite(value.line)
}

function isObligation(value: unknown): value is Obligation {
  if (!isPlainRecord(value)) return false
  if (typeof value.id !== "string") return false
  if (typeof value.modality !== "string" || !MODALITIES.includes(value.modality)) return false
  if (typeof value.quote !== "string") return false
  if (typeof value.text_digest !== "string") return false
  if (!isObligationSource(value.source)) return false
  if (!isObligationAuthority(value.authority)) return false
  if (!isObligationApplicability(value.applicability)) return false
  return isObligationVerification(value.verification)
}

function normalizeObligations(value: unknown, onMalformed: () => void): Obligation[] | null {
  if (value === undefined || value === null) return null
  const items = toUnknownArray(value)
  if (items === null) {
    onMalformed()
    return null
  }
  const out: Obligation[] = []
  for (const item of items) {
    if (!isObligation(item)) {
      onMalformed()
      return null
    }
    out.push(item)
  }
  return out
}

function normalizeCriteria(value: unknown, onMalformed: () => void): Criterion[] | null {
  if (value === undefined || value === null) return null
  const items = toUnknownArray(value)
  if (items === null) {
    onMalformed()
    return null
  }
  const out: Criterion[] = []
  for (const item of items) {
    if (!isCriterion(item)) {
      onMalformed()
      return null
    }
    out.push(item)
  }
  return out
}

type InternalDeclarationState = {
  readonly id: string
  readonly declared: boolean
  readonly availability: CheckPlanAvailability
  readonly declarationProfiles: readonly string[]
  readonly classification: string | null
  readonly argv: string[]
  readonly effect: string | null
  readonly timeoutSeconds: number | null
  readonly owner: string | null
  readonly prerequisites: string[]
}

type ApplicabilityDecision = {
  readonly status: ApplicabilityStatus
  readonly reasons: string[]
}

type RequiredDecision = {
  readonly status: RequiredStatus
  readonly reasons: string[]
}

type PlanContext = {
  readonly profiles: ReadonlySet<string>
  readonly profilesCatalogValid: boolean
  readonly requestedProfile: string | null
  readonly policyRequiredIds: readonly string[] | null
  readonly policyRequiredSet: ReadonlySet<string>
  readonly riskCheckIds: readonly string[] | null
  readonly riskCheckSet: ReadonlySet<string>
  readonly riskLevel: CheckRiskLevel | null
  readonly activityCheckIds: readonly string[] | null
  readonly activityCheckSet: ReadonlySet<string>
  readonly diffRecord: UnknownRecord | null
  readonly inputDependenciesRecord: UnknownRecord | null
}

function decideApplicability(state: InternalDeclarationState, context: PlanContext): ApplicabilityDecision {
  const id = state.id
  const policyHas = context.policyRequiredSet.has(id)
  const riskHas = context.riskCheckSet.has(id)
  const activityHas = context.activityCheckSet.has(id)
  const inputDepsHas =
    context.inputDependenciesRecord !== null && hasOwn(context.inputDependenciesRecord, id)

  if (state.availability.status === "invalid" || state.availability.status === "undeclared") {
    const reasons: string[] = [
      state.availability.status === "undeclared" ? "undeclared" : "invalid-declaration",
    ]
    if (policyHas) reasons.push("referenced-by-policy")
    if (riskHas) reasons.push("referenced-by-risk")
    if (activityHas) reasons.push("referenced-by-activity")
    if (inputDepsHas) reasons.push("referenced-by-input-dependencies")
    return { status: "unknown", reasons: sortedUnique(reasons) }
  }

  if (policyHas) {
    const reasons: string[] = ["explicit-policy-required"]
    if (riskHas) reasons.push("explicit-risk-affected")
    if (activityHas) reasons.push("explicit-activity-selected")
    return { status: "applicable", reasons: sortedUnique(reasons) }
  }
  if (riskHas) {
    const reasons: string[] = ["explicit-risk-affected"]
    if (activityHas) reasons.push("explicit-activity-selected")
    return { status: "applicable", reasons: sortedUnique(reasons) }
  }
  if (activityHas) {
    return { status: "applicable", reasons: ["explicit-activity-selected"] }
  }
  if (context.activityCheckIds !== null) {
    return { status: "not-applicable", reasons: ["not-in-activity-selection"] }
  }

  const requestedProfile = context.requestedProfile
  const profileIsKnown =
    requestedProfile !== null &&
    context.profilesCatalogValid &&
    context.profiles.has(requestedProfile)
  if (profileIsKnown && requestedProfile !== null) {
    if (state.declarationProfiles.includes(requestedProfile)) {
      return { status: "applicable", reasons: [`profile-match:${requestedProfile}`] }
    }
    return { status: "not-applicable", reasons: [`profile-excludes:${requestedProfile}`] }
  }

  const reasons: string[] = []
  if (requestedProfile === null) {
    reasons.push("profile-unknown")
  } else {
    reasons.push(`profile-not-declared:${requestedProfile}`)
  }
  if (
    context.policyRequiredIds === null &&
    context.riskCheckIds === null &&
    context.activityCheckIds === null
  ) {
    reasons.push("no-applicability-input")
  }
  return { status: "unknown", reasons: sortedUnique(reasons) }
}

function decideRequiredStatus(
  state: InternalDeclarationState,
  applicability: ApplicabilityDecision,
  context: PlanContext,
): RequiredDecision {
  const id = state.id
  if (context.policyRequiredSet.has(id)) {
    return { status: "required", reasons: ["policy-required"] }
  }
  if (context.riskLevel === "high" && context.riskCheckSet.has(id)) {
    return { status: "required", reasons: ["high-risk-affected"] }
  }
  if (state.availability.status === "invalid" || state.availability.status === "undeclared") {
    return { status: "unknown", reasons: ["declaration-unavailable"] }
  }

  const classification = state.classification ?? ""
  if (classification === "required") {
    if (applicability.status === "applicable") {
      return { status: "required", reasons: ["declaration-classification:required"] }
    }
    if (applicability.status === "not-applicable") {
      return { status: "not-required", reasons: ["not-applicable"] }
    }
    return { status: "unknown", reasons: ["applicability-unknown"] }
  }
  if (applicability.status === "applicable") {
    return { status: "not-required", reasons: [`declaration-classification:${classification}`] }
  }
  if (applicability.status === "not-applicable") {
    return {
      status: "not-required",
      reasons: sortedUnique(["not-applicable", `declaration-classification:${classification}`]),
    }
  }
  return { status: "unknown", reasons: ["applicability-unknown"] }
}

function decideClosure(
  state: InternalDeclarationState,
  context: PlanContext,
): CheckPlanClosure {
  if (state.availability.status !== "declared") {
    return {
      status: "unknown",
      scope: "full-subject-or-fresh-execution",
      inputs: null,
      reasons: ["declaration-unavailable"],
    }
  }

  const reasons: string[] = []
  let diffPaths: readonly string[] | null = null
  if (context.diffRecord === null) {
    reasons.push("diff-unknown")
  } else {
    if (context.diffRecord.complete !== true) reasons.push("diff-unknown")
    if (isNonEmptyStringArray(context.diffRecord.paths)) {
      diffPaths = context.diffRecord.paths
    } else {
      reasons.push("diff-invalid")
    }
  }

  let dependencyPaths: readonly string[] | null = null
  if (context.inputDependenciesRecord === null) {
    reasons.push("input-dependencies-unknown")
  } else if (!hasOwn(context.inputDependenciesRecord, state.id)) {
    reasons.push("input-dependencies-unknown")
  } else {
    const dependency = context.inputDependenciesRecord[state.id]
    if (dependency === undefined || dependency === null) {
      reasons.push("input-dependencies-unknown")
    } else if (!isPlainRecord(dependency)) {
      reasons.push("input-dependencies-invalid")
    } else {
      if (dependency.complete !== true) reasons.push("input-dependencies-unknown")
      if (isNonEmptyStringArray(dependency.paths)) {
        dependencyPaths = dependency.paths
      } else {
        reasons.push("input-dependencies-invalid")
      }
    }
  }

  if (reasons.length > 0 || diffPaths === null || dependencyPaths === null) {
    return {
      status: "unknown",
      scope: "full-subject-or-fresh-execution",
      inputs: null,
      reasons: sortedUnique(reasons),
    }
  }

  const diffSet = new Set(diffPaths)
  const inputs = sortedUnique(dependencyPaths.filter((path) => diffSet.has(path)))
  return { status: "known", scope: "changed-inputs", inputs, reasons: [] }
}

/**
 * Resolve a deterministic check plan from canonical catalog declarations and
 * explicit caller inputs. The resolver never executes checks, reads files,
 * observes the subject or mutates any input.
 */
export function resolveCheckPlan(request: CheckPlanRequest): CheckPlanResult
export function resolveCheckPlan(request: unknown): CheckPlanResult
export function resolveCheckPlan(request?: unknown): CheckPlanResult {
  const root: UnknownRecord = isPlainRecord(request) ? request : {}
  const findings: CheckPlanFinding[] = []
  const addFinding = (code: CheckPlanFindingCode, checkId: string | null): void => {
    findings.push(makeFinding(code, checkId))
  }

  // --- canonical catalog metadata -----------------------------------------
  const declarationsList = toUnknownArray(root.declarations)
  const declarationsCatalogValid = declarationsList !== null
  const rawProfiles = root.profiles
  const profilesCatalogList = readNonEmptyStringList(rawProfiles)
  const profilesCatalogValid = profilesCatalogList !== null
  const rawEffectClasses = root.effect_classes
  const effectClassesCatalogList = readNonEmptyStringList(rawEffectClasses)
  const effectClassesCatalogValid = effectClassesCatalogList !== null

  if (!declarationsCatalogValid) addFinding("invalid-canonical-catalog", null)
  if (!profilesCatalogValid) addFinding("invalid-canonical-catalog", null)
  if (!effectClassesCatalogValid) addFinding("invalid-canonical-catalog", null)

  const profileCatalog = new Set(profilesCatalogList ?? [])
  const effectCatalog = new Set(effectClassesCatalogList ?? [])

  // --- caller inputs -------------------------------------------------------
  let activityRecord: UnknownRecord | null = null
  if (root.activity !== undefined && root.activity !== null) {
    if (isPlainRecord(root.activity)) activityRecord = root.activity
    else addFinding("malformed-caller-input", null)
  }

  let requestedProfile: string | null = null
  let activityCheckIds: string[] | null = null
  if (activityRecord !== null) {
    const rawProfile = activityRecord.profile
    if (rawProfile !== undefined && rawProfile !== null) {
      if (typeof rawProfile === "string") {
        if (rawProfile.length > 0) requestedProfile = rawProfile
      } else {
        addFinding("malformed-caller-input", null)
      }
    }
    activityCheckIds = normalizeIdList(activityRecord.check_ids, () =>
      addFinding("malformed-caller-input", null),
    )
  }

  let policyRecord: UnknownRecord | null = null
  if (root.policy !== undefined && root.policy !== null) {
    if (isPlainRecord(root.policy)) policyRecord = root.policy
    else addFinding("malformed-caller-input", null)
  }

  let policyRequiredIds: string[] | null = null
  let obligationsInput: Obligation[] | null = null
  let authority: CheckPlanAuthority = { kind: null, status: null, source: "none" }
  if (policyRecord !== null) {
    policyRequiredIds = normalizeIdList(policyRecord.required_check_ids, () =>
      addFinding("malformed-caller-input", null),
    )
    obligationsInput = normalizeObligations(policyRecord.obligations, () =>
      addFinding("malformed-caller-input", null),
    )
    const rawAuthority = policyRecord.authority
    if (rawAuthority !== undefined && rawAuthority !== null) {
      if (
        isPlainRecord(rawAuthority) &&
        isNonEmptyString(rawAuthority.kind) &&
        isNonEmptyString(rawAuthority.status)
      ) {
        authority = {
          kind: rawAuthority.kind,
          status: rawAuthority.status,
          source: "caller",
        }
      } else {
        addFinding("invalid-caller-authority", null)
      }
    }
  }

  let riskRecord: UnknownRecord | null = null
  if (root.risk !== undefined && root.risk !== null) {
    if (isPlainRecord(root.risk)) riskRecord = root.risk
    else addFinding("malformed-caller-input", null)
  }

  const RISK_LEVELS: readonly string[] = ["low", "medium", "high", "unknown"]
  let riskLevel: CheckRiskLevel | null = null
  let riskCheckIds: string[] | null = null
  if (riskRecord !== null) {
    const rawLevel = riskRecord.level
    if (rawLevel !== undefined && rawLevel !== null) {
      if (typeof rawLevel === "string" && RISK_LEVELS.includes(rawLevel)) {
        if (rawLevel === "low" || rawLevel === "medium" || rawLevel === "high" || rawLevel === "unknown") {
          riskLevel = rawLevel
        }
      } else {
        addFinding("malformed-caller-input", null)
      }
    }
    riskCheckIds = normalizeIdList(riskRecord.check_ids, () =>
      addFinding("malformed-caller-input", null),
    )
  }

  let diffRecord: UnknownRecord | null = null
  if (root.diff !== undefined && root.diff !== null) {
    if (isPlainRecord(root.diff)) diffRecord = root.diff
    else addFinding("malformed-caller-input", null)
  }

  let inputDependenciesRecord: UnknownRecord | null = null
  if (root.input_dependencies !== undefined && root.input_dependencies !== null) {
    if (isPlainRecord(root.input_dependencies)) inputDependenciesRecord = root.input_dependencies
    else addFinding("malformed-caller-input", null)
  }

  const criteriaInput = normalizeCriteria(root.criteria, () =>
    addFinding("malformed-caller-input", null),
  )

  const requestedProfileDeclared =
    requestedProfile !== null && profilesCatalogValid && profileCatalog.has(requestedProfile)
  if (requestedProfile !== null && !requestedProfileDeclared) {
    addFinding("unknown-requested-profile", null)
  }

  // --- declarations and references ----------------------------------------
  const states = new Map<string, InternalDeclarationState>()
  const seenDeclarationIds = new Set<string>()

  if (declarationsList !== null) {
    for (const item of declarationsList) {
      const itemIsRecord = isPlainRecord(item)
      const rawId = itemIsRecord ? item.id : undefined
      const idIsString = typeof rawId === "string"
      const idKey = idIsString ? rawId : ""
      const findingId = idIsString ? rawId : null

      if (idIsString && seenDeclarationIds.has(idKey)) {
        addFinding("duplicate-declaration-id", findingId)
        continue
      }
      if (idIsString) seenDeclarationIds.add(idKey)

      const failureCodes = new Set<CheckPlanFindingCode>()
      failureCodes.add("invalid-declaration")

      let idValid = false
      let argvList: string[] | null = null
      let profilesList: string[] | null = null
      let classificationValue: string | null = null
      let effectValue: string | null = null
      let timeoutPresent = false
      let timeoutValue: number | null = null
      let unknownProfile = false
      let unknownEffect = false

      if (itemIsRecord) {
        idValid = isNonEmptyString(rawId) && rawId === rawId.trim()

        argvList = readNonEmptyStringList(item.argv)
        const argvValid = argvList !== null && argvList.length > 0

        profilesList = readNonEmptyStringList(item.profiles)
        const profilesValid = profilesList !== null && profilesList.length > 0
        if (profilesValid && profilesCatalogValid && profilesList !== null) {
          for (const profileId of profilesList) {
            if (!profileCatalog.has(profileId)) {
              unknownProfile = true
              break
            }
          }
        }

        const rawClassification = item.classification
        const classificationValid = isNonEmptyString(rawClassification)
        if (classificationValid) classificationValue = rawClassification

        const rawEffect = item.effect
        const effectValid = isNonEmptyString(rawEffect)
        if (effectValid) effectValue = rawEffect
        if (effectValid && effectClassesCatalogValid && !effectCatalog.has(rawEffect)) {
          unknownEffect = true
        }

        timeoutPresent = hasOwn(item, "timeoutSeconds")
        const rawTimeout = item.timeoutSeconds
        const timeoutValid =
          !timeoutPresent ||
          (typeof rawTimeout === "number" && Number.isFinite(rawTimeout) && rawTimeout > 0)
        if (timeoutPresent && timeoutValid) {
          timeoutValue = typeof rawTimeout === "number" ? rawTimeout : null
        }

        const declared =
          idValid &&
          argvValid &&
          profilesValid &&
          classificationValid &&
          effectValid &&
          timeoutValid &&
          profilesCatalogValid &&
          effectClassesCatalogValid &&
          !unknownProfile &&
          !unknownEffect

        if (unknownProfile) failureCodes.add("unknown-declaration-profile")
        if (unknownEffect) failureCodes.add("unknown-declaration-effect")
        if (!profilesCatalogValid || !effectClassesCatalogValid) {
          failureCodes.add("invalid-canonical-catalog")
        }

        if (declared) {
          const ownerValue = typeof item.owner === "string" ? item.owner : null
          const prerequisitesList = readStringList(item.prerequisites)
          states.set(idKey, {
            id: idKey,
            declared: true,
            availability: { status: "declared", reasons: ["declared-in-catalog"] },
            declarationProfiles: profilesList === null ? [] : [...profilesList],
            classification: classificationValue,
            argv: argvList === null ? [] : [...argvList],
            effect: effectValue,
            timeoutSeconds: timeoutValue,
            owner: ownerValue,
            prerequisites: prerequisitesList === null ? [] : prerequisitesList,
          })
          continue
        }
      } else if (!profilesCatalogValid || !effectClassesCatalogValid) {
        failureCodes.add("invalid-canonical-catalog")
      }

      for (const code of sortCodeUnits([...failureCodes])) {
        addFinding(code, findingId)
      }
      if (!states.has(idKey)) {
        states.set(idKey, {
          id: idKey,
          declared: false,
          availability: { status: "invalid", reasons: sortedUnique([...failureCodes]) },
          declarationProfiles: [],
          classification: null,
          argv: [],
          effect: null,
          timeoutSeconds: null,
          owner: null,
          prerequisites: [],
        })
      }
    }
  }

  const referencedIds = new Set<string>()
  for (const id of policyRequiredIds ?? []) referencedIds.add(id)
  for (const id of riskCheckIds ?? []) referencedIds.add(id)
  for (const id of activityCheckIds ?? []) referencedIds.add(id)
  if (inputDependenciesRecord !== null) {
    for (const key of Object.keys(inputDependenciesRecord)) referencedIds.add(key)
  }

  for (const id of sortCodeUnits([...referencedIds])) {
    if (states.has(id)) continue
    addFinding("undeclared-check-reference", id)
    states.set(id, {
      id,
      declared: false,
      availability: { status: "undeclared", reasons: ["not-in-catalog"] },
      declarationProfiles: [],
      classification: null,
      argv: [],
      effect: null,
      timeoutSeconds: null,
      owner: null,
      prerequisites: [],
    })
  }

  // --- plan resolution -----------------------------------------------------
  const context: PlanContext = {
    profiles: profileCatalog,
    profilesCatalogValid,
    requestedProfile,
    policyRequiredIds,
    policyRequiredSet: new Set(policyRequiredIds ?? []),
    riskCheckIds,
    riskCheckSet: new Set(riskCheckIds ?? []),
    riskLevel,
    activityCheckIds,
    activityCheckSet: new Set(activityCheckIds ?? []),
    diffRecord,
    inputDependenciesRecord,
  }

  const entries: CheckPlanEntry[] = []
  for (const state of states.values()) {
    const applicability = decideApplicability(state, context)
    const requiredStatus = decideRequiredStatus(state, applicability, context)
    const closure = decideClosure(state, context)
    entries.push({
      id: state.id,
      declared: state.declared,
      availability: {
        status: state.availability.status,
        reasons: sortedUnique(state.availability.reasons),
      },
      applicability: {
        status: applicability.status,
        reasons: sortedUnique(applicability.reasons),
      },
      required_status: {
        status: requiredStatus.status,
        reasons: sortedUnique(requiredStatus.reasons),
      },
      authority: { kind: authority.kind, status: authority.status, source: authority.source },
      closure: {
        status: closure.status,
        scope: closure.scope,
        inputs: closure.inputs === null ? null : [...closure.inputs],
        reasons: sortedUnique(closure.reasons),
      },
      argv: [...state.argv],
      effect: state.effect,
      timeout_seconds: state.timeoutSeconds,
      owner: state.owner,
      prerequisites: [...state.prerequisites],
    })
  }
  entries.sort((left, right) => compareCodeUnits(left.id, right.id))

  const idsWith = (predicate: (entry: CheckPlanEntry) => boolean): string[] =>
    sortedUnique(entries.filter(predicate).map((entry) => entry.id))

  const closureComplete = entries.every(
    (entry) =>
      (entry.applicability.status === "not-applicable" &&
        entry.required_status.status !== "required") ||
      entry.closure.status === "known",
  )

  findings.sort(
    (left, right) =>
      compareCodeUnits(left.code, right.code) ||
      compareCodeUnits(left.check_id ?? "", right.check_id ?? "") ||
      compareCodeUnits(left.message, right.message),
  )

  return {
    entries,
    profile: requestedProfile,
    authority: { kind: authority.kind, status: authority.status, source: authority.source },
    required_check_ids: idsWith((entry) => entry.required_status.status === "required"),
    applicable_check_ids: idsWith((entry) => entry.applicability.status === "applicable"),
    unknown_applicability_ids: idsWith((entry) => entry.applicability.status === "unknown"),
    unknown_required_status_ids: idsWith((entry) => entry.required_status.status === "unknown"),
    undeclared_check_ids: idsWith((entry) => entry.availability.status === "undeclared"),
    closure_complete: closureComplete,
    obligations: {
      provided: obligationsInput !== null,
      items: obligationsInput === null ? [] : [...obligationsInput],
    },
    criteria: {
      provided: criteriaInput !== null,
      items: criteriaInput === null ? [] : [...criteriaInput],
    },
    findings,
  }
}
