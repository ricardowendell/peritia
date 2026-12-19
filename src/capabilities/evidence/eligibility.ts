// eligibility.ts — semantic evidence validation, gate evaluation, regrade
// eligibility and protected handover/provenance context policy extracted from
// scripts/lib/evidence-contract.mjs (SPEC-0200 / #121 slice B).
//
// Strict TypeScript and effect-free: this module imports only the pure
// structural contract (./contract.ts) and performs no filesystem,
// child-process, network, wall-clock, randomness or model access. Schema
// validity is structural; truth/authenticity comes only from caller-supplied
// trusted producers, subject/policy/input binding and protected in-memory
// receipt handover. The legacy .mjs path stays a thin compatibility
// re-export with the same runtime values and behavior.

import {
  DIGEST_PATTERN,
  EXECUTION_KEYS,
  GRADING_KEYS,
  OUTCOMES,
  PROTECTED_HANDOVER_PROVENANCE,
  canonical,
  isArrayValue,
  isNonEmptyString,
  isObjectValue,
  textListIncludes,
  validateReceiptStructure,
} from "./contract.ts"
import type {
  ContractError,
  EvidenceOutcome,
  ProtectedHandoverProvenance,
  ProvenanceLevel,
  ValidationResult,
} from "./contract.ts"

export type ExpectedReceiptInput = {
  ref: string
  digest?: unknown
}

export type ReceiptValidationContext = {
  trustedProducers?: ReadonlySet<unknown> | ReadonlyArray<unknown> | null | undefined
  subject?: string | Readonly<Record<string, unknown>> | null | undefined
  policyDigest?: unknown
  inputs?:
    | ReadonlyArray<ExpectedReceiptInput>
    | Readonly<Record<string, unknown>>
    | null
    | undefined
}

function add(errors: ContractError[], code: string, field: string, message: string): void {
  errors.push({ code, field, message })
}

function entriesOf(value: unknown): Array<[string, unknown]> {
  return Object.entries(value ?? {})
}

function isExpectedInputArray(value: unknown): value is ReadonlyArray<ExpectedReceiptInput> {
  return Array.isArray(value)
}

// Structural schema rules plus caller-supplied subject/policy/input/trust checks.
export function validateReceipt(
  receipt: unknown,
  context: ReceiptValidationContext = {},
): ValidationResult {
  const structural = validateReceiptStructure(receipt)
  const errors = structural.errors
  if (!structural.ok) return { ok: false, errors }

  if (!isObjectValue(receipt)) return { ok: false, errors }
  const producer = isObjectValue(receipt.producer) ? receipt.producer : {}
  const subject = isObjectValue(receipt.subject) ? receipt.subject : {}
  const inputs = isArrayValue(receipt.inputs) ? receipt.inputs : []

  // Trust is caller-supplied; schema validity alone never grants it.
  const trusted: { has(value: unknown): boolean } =
    context.trustedProducers instanceof Set
      ? context.trustedProducers
      : new Set(isArrayValue(context.trustedProducers) ? context.trustedProducers : [])
  const producerKey = `${String(producer.name)}@${String(producer.version)}`
  if (!trusted.has(producerKey)) {
    add(
      errors,
      "untrusted_producer",
      "producer",
      `producer ${producerKey} is not in the trusted-producer set`,
    )
  }
  if (context.subject !== undefined && context.subject !== null) {
    const expectedTree =
      typeof context.subject === "string" ? context.subject : context.subject.tree
    if (expectedTree && subject.tree !== expectedTree) {
      add(
        errors,
        "stale_subject",
        "subject.tree",
        `subject tree ${subject.tree} does not match expected ${expectedTree}`,
      )
    }
    const expectedBase =
      typeof context.subject === "object" ? context.subject.base : undefined
    if (expectedBase !== undefined && subject.base !== expectedBase) {
      add(errors, "stale_subject", "subject.base", "subject base does not match expected base")
    }
  }
  if (
    context.policyDigest !== undefined &&
    context.policyDigest !== null &&
    receipt.policy_digest !== context.policyDigest
  ) {
    add(
      errors,
      "policy_mismatch",
      "policy_digest",
      "policy digest does not match expected policy",
    )
  }
  if (context.inputs !== undefined && context.inputs !== null) {
    let expectedInputs: ReadonlyArray<ExpectedReceiptInput>
    if (isExpectedInputArray(context.inputs)) {
      expectedInputs = context.inputs
    } else {
      expectedInputs = entriesOf(context.inputs).map(([ref, digest]) => ({ ref, digest }))
    }
    for (const expected of expectedInputs) {
      const actual = inputs.find(
        (input) => isObjectValue(input) && input.ref === expected.ref,
      )
      if (!actual) {
        add(errors, "missing_input", expected.ref, `missing input ${expected.ref}`)
      } else if (isObjectValue(actual) && actual.digest !== expected.digest) {
        add(
          errors,
          "mismatched_input",
          expected.ref,
          `input ${expected.ref} digest does not match expected`,
        )
      }
    }
  }
  return { ok: errors.length === 0, errors }
}

export type GatePredicateOutcome = EvidenceOutcome
export type GateReason = {
  code: string
  message?: string
  predicate?: string
  receipt?: unknown
}

export type GateOptions = {
  receipts?: ReadonlyArray<unknown>
  requiredPredicates?: ReadonlyArray<unknown>
  trustedProducers?: ReadonlySet<unknown> | ReadonlyArray<unknown> | null | undefined
  subject?: ReceiptValidationContext["subject"]
  policyDigest?: unknown
  inputs?: ReceiptValidationContext["inputs"]
  approvalRequired?: boolean
  approved?: boolean
}

export type GateResult = {
  decision: "deny" | "incomplete" | "requires_approval" | "allow"
  reasons: GateReason[]
  predicates: Record<string, GatePredicateOutcome>
}

function isEvidenceOutcome(value: unknown): value is EvidenceOutcome {
  return typeof value === "string" && textListIncludes(OUTCOMES, value)
}

// Pure gate over required predicates. Context entries are strings (required) or
// objects `{id, optional?, applies?, approval?}`. A producer's not_applicable
// never self-exempts unless the requirement itself is optional/inapplicable.
export function evaluateGate({
  receipts = [],
  requiredPredicates = [],
  trustedProducers = [],
  subject = null,
  policyDigest = null,
  inputs = null,
  approvalRequired = false,
  approved = false,
}: GateOptions = {}): GateResult {
  const reasons: GateReason[] = []
  const requirements: Array<{ id: string; optional: boolean; approval: boolean }> = []
  for (const entry of requiredPredicates) {
    if (typeof entry === "string") {
      requirements.push({ id: entry, optional: false, approval: false })
    } else if (isObjectValue(entry) && isNonEmptyString(entry.id)) {
      requirements.push({
        id: entry.id,
        optional: entry.optional === true || entry.applies === false,
        approval: entry.approval === true,
      })
    } else {
      reasons.push({
        code: "invalid_requirement",
        message: "requiredPredicates entries must be a string or {id,...}",
      })
    }
  }

  const predicates = new Map<
    string,
    { result: EvidenceOutcome; message: unknown; receiptId: unknown }
  >()
  const duplicates = new Map<string, { count: number; outcomes: Set<EvidenceOutcome> }>()
  const validationErrors: Array<{ receipt: unknown; errors: ContractError[] }> = []
  for (const receipt of receipts) {
    const check = validateReceipt(receipt, {
      trustedProducers,
      subject,
      policyDigest,
      inputs,
    })
    if (!check.ok) {
      validationErrors.push({
        receipt: isObjectValue(receipt) ? (receipt.id ?? null) : null,
        errors: check.errors,
      })
      continue
    }
    const receiptRecord = isObjectValue(receipt) ? receipt : {}
    const results = isArrayValue(receiptRecord.results) ? receiptRecord.results : []
    for (const result of results) {
      if (!isObjectValue(result)) continue
      const resultId = result.id
      const resultOutcome = result.result
      if (!isNonEmptyString(resultId) || !isEvidenceOutcome(resultOutcome)) continue
      const existing = predicates.get(resultId)
      if (existing) {
        const pair = duplicates.get(resultId) ?? {
          count: 0,
          outcomes: new Set<EvidenceOutcome>(),
        }
        pair.count++
        pair.outcomes.add(existing.result)
        pair.outcomes.add(resultOutcome)
        duplicates.set(resultId, pair)
      } else {
        predicates.set(resultId, {
          result: resultOutcome,
          message: result.message ?? null,
          receiptId: receiptRecord.id,
        })
      }
    }
  }

  let failed = false
  let incomplete = false
  let approvalNeeded = approvalRequired
  for (const requirement of requirements) {
    if (requirement.optional) continue
    const observed = predicates.get(requirement.id)
    if (duplicates.has(requirement.id)) {
      reasons.push({
        code: "duplicate_predicate",
        predicate: requirement.id,
        message: "required predicate appears more than once",
      })
      incomplete = true
      continue
    }
    if (!observed) {
      reasons.push({
        code: "missing_required_predicate",
        predicate: requirement.id,
        message: "required predicate has no result",
      })
      incomplete = true
      continue
    }
    switch (observed.result) {
      case "pass":
        if (requirement.approval) approvalNeeded = true
        break
      case "fail":
        reasons.push({
          code: "required_predicate_failed",
          predicate: requirement.id,
          message: "required predicate failed",
        })
        failed = true
        break
      case "unknown":
        reasons.push({
          code: "unknown_required_predicate",
          predicate: requirement.id,
          message: "required predicate is unknown",
        })
        incomplete = true
        break
      case "error":
        reasons.push({
          code: "error_required_predicate",
          predicate: requirement.id,
          message: "required predicate errored",
        })
        incomplete = true
        break
      case "not_applicable":
        reasons.push({
          code: "not_applicable_required_predicate",
          predicate: requirement.id,
          message:
            "producer reported not_applicable for a required predicate without caller authorization",
        })
        incomplete = true
        break
      default:
        reasons.push({
          code: "invalid_result",
          predicate: requirement.id,
          message: "unknown predicate outcome",
        })
        incomplete = true
    }
  }
  for (const [id, pair] of duplicates) {
    reasons.push({
      code: pair.outcomes.size > 1 ? "conflicting_predicate" : "duplicate_predicate",
      predicate: id,
      message: `predicate ${id} appeared more than once across receipts`,
    })
    incomplete = true
  }
  for (const error of validationErrors) {
    reasons.push({
      code: "invalid_evidence",
      receipt: error.receipt,
      message: "received receipt failed validation",
    })
    incomplete = true
  }
  for (const reason of reasons) {
    if (reason.code === "invalid_requirement") incomplete = true
  }

  let decision: GateResult["decision"]
  if (failed) decision = "deny"
  else if (incomplete) decision = "incomplete"
  else if (approvalNeeded && approved !== true) decision = "requires_approval"
  else decision = "allow"
  return {
    decision,
    reasons,
    predicates: Object.fromEntries(
      [...predicates.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([id, value]) => [id, value.result]),
    ),
  }
}

function identityComplete(identity: unknown, keys: ReadonlyArray<string>): boolean {
  return isObjectValue(identity) && keys.every((key) => isNonEmptyString(identity[key]))
}

export type RegradeEligibilityOptions = {
  original?: unknown
  regraded?: unknown
  artifactSufficient?: boolean
  originalDigest?: unknown
}

export type RegradeEligibilityResult = {
  status: "unknown" | "incompatible" | "compatible"
  eligible: boolean
  reason: string
  unknown_fields?: string[]
  execution_identity_equivalence?: "declared_equal"
  semantic_equivalence?: "unknown"
}

// Can a derived grading receipt safely reuse the original immutable execution?
// Consequential reuse requires: a resolved immutable parent whose caller-
// supplied digest matches derived_from, a sufficient execution artifact, a
// structurally valid pair, complete execution identities, and unchanged
// relevant execution context (subject/policy/inputs/execution identity).
// Unknown or absent lineage is never inferred to be equivalent.
export function regradeEligibility({
  original = null,
  regraded = null,
  artifactSufficient = false,
  originalDigest = null,
}: RegradeEligibilityOptions = {}): RegradeEligibilityResult {
  if (!isObjectValue(original) || !isObjectValue(regraded)) {
    return { status: "unknown", eligible: false, reason: "missing_receipt" }
  }
  if (!artifactSufficient) {
    return { status: "unknown", eligible: false, reason: "insufficient_execution_artifact" }
  }
  if (!validateReceiptStructure(original).ok) {
    return { status: "unknown", eligible: false, reason: "unverifiable_parent" }
  }
  if (regraded.evidence_basis === "derived_grading" && !isObjectValue(regraded.derived_from)) {
    return { status: "incompatible", eligible: false, reason: "missing_derived_from" }
  }
  if (!validateReceiptStructure(regraded).ok) {
    return { status: "incompatible", eligible: false, reason: "invalid_regraded_receipt" }
  }
  if (
    !identityComplete(original.execution_identity, EXECUTION_KEYS) ||
    !identityComplete(regraded.execution_identity, EXECUTION_KEYS)
  ) {
    return { status: "unknown", eligible: false, reason: "missing_execution_identity" }
  }
  if (
    !identityComplete(original.grading_identity, GRADING_KEYS) ||
    !identityComplete(regraded.grading_identity, GRADING_KEYS)
  ) {
    return { status: "unknown", eligible: false, reason: "missing_grading_identity" }
  }
  if (canonical(original.execution_identity) !== canonical(regraded.execution_identity)) {
    return { status: "incompatible", eligible: false, reason: "execution_identity_changed" }
  }
  if (canonical(original.subject) !== canonical(regraded.subject)) {
    return { status: "incompatible", eligible: false, reason: "parent_subject_changed" }
  }
  if (original.policy_digest !== regraded.policy_digest) {
    return { status: "incompatible", eligible: false, reason: "parent_policy_changed" }
  }
  if (canonical(original.inputs) !== canonical(regraded.inputs)) {
    return { status: "incompatible", eligible: false, reason: "parent_inputs_changed" }
  }
  if (regraded.evidence_basis !== "derived_grading") {
    return { status: "incompatible", eligible: false, reason: "not_derived_grading" }
  }
  const derivedFrom = regraded.derived_from
  if (!isObjectValue(derivedFrom)) {
    return { status: "incompatible", eligible: false, reason: "missing_derived_from" }
  }
  if (!textListIncludes(["receipt", "artifact"], derivedFrom.kind)) {
    return { status: "incompatible", eligible: false, reason: "derived_from_mismatch" }
  }
  if (derivedFrom.kind === "receipt" && derivedFrom.id !== original.id) {
    return { status: "incompatible", eligible: false, reason: "derived_from_mismatch" }
  }
  if (derivedFrom.kind === "artifact" && !isNonEmptyString(derivedFrom.id)) {
    return { status: "incompatible", eligible: false, reason: "derived_from_mismatch" }
  }
  const resolvedDigest = normalizeDigestLike(originalDigest)
  if (!resolvedDigest || !DIGEST_PATTERN.test(resolvedDigest)) {
    return { status: "unknown", eligible: false, reason: "unresolved_parent_digest" }
  }
  if (derivedFrom.digest !== resolvedDigest) {
    return { status: "incompatible", eligible: false, reason: "derived_from_digest_mismatch" }
  }
  const originalExecution = isObjectValue(original.execution_identity)
    ? original.execution_identity
    : {}
  const regradedExecution = isObjectValue(regraded.execution_identity)
    ? regraded.execution_identity
    : {}
  const unknownExecutionFields = EXECUTION_KEYS.filter(
    (key) =>
      originalExecution[key] === "unknown" || regradedExecution[key] === "unknown",
  )
  if (unknownExecutionFields.length > 0) {
    return {
      status: "incompatible",
      eligible: false,
      reason: "unknown_execution_identity",
      unknown_fields: unknownExecutionFields,
    }
  }
  const gradingChanged = canonical(original.grading_identity) !== canonical(regraded.grading_identity)
  return {
    status: "compatible",
    eligible: true,
    reason: gradingChanged ? "grading_identity_changed" : "same_grading_identity",
    execution_identity_equivalence: "declared_equal",
    semantic_equivalence: "unknown",
  }
}

function normalizeDigestLike(value: unknown): string | null {
  const text = String(value ?? "").trim().toLowerCase()
  return DIGEST_PATTERN.test(text) ? text : null
}

// Protected caller-controlled receipt handover (SPEC-0173). A handover is a
// live object branded in module-private state; plain JSON from a packet or
// fixture cannot forge it, so embedded/self-authored receipts stay at most
// declared/structurally_validated. This is a process-local trust boundary,
// not a signature: a caller with equal workspace/process permissions can still
// invoke the adapter or change the code it runs.
export type ProtectedReceiptHandover = {
  readonly kind: "protected_receipt_handover"
  readonly adapter: string
  readonly provenance: ProtectedHandoverProvenance
}

type ProtectedHandoverEntry = {
  adapter: string
  provenance: ProtectedHandoverProvenance
  receipts: ReadonlyArray<unknown>
}

export type ReceiptHandoverView = {
  adapter: string
  provenance: ProtectedHandoverProvenance
  receipts: unknown[]
}

const PROTECTED_HANDOVERS = new WeakMap<object, ProtectedHandoverEntry>()

function cloneJson(value: unknown): unknown {
  return JSON.parse(String(JSON.stringify(value)))
}

function producerKeyOf(receipt: unknown): string | null {
  if (!isObjectValue(receipt) || !isObjectValue(receipt.producer)) return null
  const { name, version } = receipt.producer
  if (!isNonEmptyString(name) || !isNonEmptyString(version)) return null
  return `${name}@${version}`
}

function structuralReceiptValid(receipt: unknown): boolean {
  const key = producerKeyOf(receipt)
  if (!key) return false
  return validateReceipt(receipt, { trustedProducers: [key] }).ok
}

function isProtectedHandoverProvenance(value: unknown): value is ProtectedHandoverProvenance {
  return (
    typeof value === "string" &&
    textListIncludes(PROTECTED_HANDOVER_PROVENANCE, value)
  )
}

export type CreateReceiptHandoverOptions = {
  adapter?: unknown
  provenance?: unknown
  receipts?: unknown
}

export function createReceiptHandover({
  adapter,
  provenance = "observed",
  receipts = [],
}: CreateReceiptHandoverOptions = {}): ProtectedReceiptHandover {
  if (!isNonEmptyString(adapter)) {
    throw new Error("protected receipt handover requires a caller-controlled adapter name")
  }
  if (provenance === "attested") {
    throw new Error(
      "attested provenance is optional and requires an attestation service not present in this slice",
    )
  }
  if (!isProtectedHandoverProvenance(provenance)) {
    throw new Error(
      `receipt handover provenance must be one of ${PROTECTED_HANDOVER_PROVENANCE.join(", ")}`,
    )
  }
  if (!isArrayValue(receipts)) throw new Error("receipt handover receipts must be an array")
  const copies = receipts.map((receipt, index) => {
    if (!isObjectValue(receipt)) {
      throw new Error(`receipt handover receipts[${index}] must be an object`)
    }
    return cloneJson(receipt)
  })
  const handover: ProtectedReceiptHandover = Object.freeze({
    kind: "protected_receipt_handover",
    adapter,
    provenance,
  })
  PROTECTED_HANDOVERS.set(
    handover,
    Object.freeze({ adapter, provenance, receipts: Object.freeze(copies) }),
  )
  return handover
}

export function isProtectedReceiptHandover(
  value: unknown,
): value is ProtectedReceiptHandover {
  return isObjectValue(value) && PROTECTED_HANDOVERS.has(value)
}

export function readReceiptHandover(handover: unknown): ReceiptHandoverView | null {
  if (!isProtectedReceiptHandover(handover)) return null
  const entry = PROTECTED_HANDOVERS.get(handover)
  if (!entry) return null
  return {
    adapter: entry.adapter,
    provenance: entry.provenance,
    receipts: entry.receipts.map(cloneJson),
  }
}

// Highest provenance supported by protected handover, otherwise declared or
// structurally_validated. The trusted-producer allowlist is deliberately not
// consulted here: it is compatibility trust configuration, not authentication.
export function classifyProducerProvenance(
  receipt: unknown,
  { handover = null }: { handover?: unknown } = {},
): ProvenanceLevel {
  if (isProtectedReceiptHandover(handover)) {
    const entry = PROTECTED_HANDOVERS.get(handover)
    const wanted = canonical(receipt)
    if (entry && entry.receipts.some((candidate) => canonical(candidate) === wanted)) {
      return entry.provenance
    }
  }
  return structuralReceiptValid(receipt) ? "structurally_validated" : "declared"
}

export type ReceiptProvenanceClassification = {
  level: ProvenanceLevel
  structural: boolean
  allowlisted: boolean
  enforce_eligible: boolean
}

export function classifyReceiptProvenance(
  receipt: unknown,
  {
    handover = null,
    trustedProducers = [],
  }: {
    handover?: unknown
    trustedProducers?: ReadonlySet<unknown> | ReadonlyArray<unknown> | null | undefined
  } = {},
): ReceiptProvenanceClassification {
  const level = classifyProducerProvenance(receipt, { handover })
  const trusted: { has(value: unknown): boolean } =
    trustedProducers instanceof Set
      ? trustedProducers
      : new Set(isArrayValue(trustedProducers) ? trustedProducers : [])
  const key = producerKeyOf(receipt)
  const structural =
    level === "structurally_validated" ||
    level === "observed" ||
    level === "independently_verified"
      ? structuralReceiptValid(receipt)
      : false
  return {
    level,
    structural,
    allowlisted: Boolean(key && trusted.has(key)),
    enforce_eligible: textListIncludes(PROTECTED_HANDOVER_PROVENANCE, level),
  }
}
