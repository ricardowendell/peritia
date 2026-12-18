// evidence-contract.mjs — pure validator, gate and regrade eligibility for the
// shared evidence receipt vocabulary (SPEC-0121 / #37).
//
// No filesystem, network, clock or dependency. Schema validity is structural:
// truth/authenticity comes only from the caller-supplied trusted-producer set,
// subject/policy/input binding and explicit predicate outcomes.

export const SCHEMA_VERSION = "1.0.0"
export const OUTCOMES = Object.freeze(["pass", "fail", "unknown", "error", "not_applicable"])
export const EVIDENCE_BASES = Object.freeze(["execution", "replay", "derived_grading"])
// Producer provenance classification. "attested" is reserved for a future
// attestation service; this slice creates no signatures or PKI. The producer
// allowlist is compatibility trust configuration, not authentication: being
// allowlisted never raises a receipt's provenance level.
export const PROVENANCE_LEVELS = Object.freeze([
  "declared",
  "structurally_validated",
  "observed",
  "independently_verified",
  "attested",
])
export const PROTECTED_HANDOVER_PROVENANCE = Object.freeze(["observed", "independently_verified"])
export const ALLOWLIST_COMPATIBILITY_NOTE =
  "trustedProducers is compatibility trust configuration, not authentication or provenance"
export const EXECUTION_KEYS = Object.freeze(["model", "harness", "prompt_context", "fixtures_skills", "isolation", "environment"])
export const GRADING_KEYS = Object.freeze(["oracle_assertions", "rubric", "judge", "scoring_policy"])
export const RECEIPT_KEYS = Object.freeze([
  "schema_version",
  "id",
  "created_at",
  "producer",
  "subject",
  "inputs",
  "policy_digest",
  "execution_identity",
  "grading_identity",
  "evidence_basis",
  "derived_from",
  "results",
])

const DIGEST = /^sha256:[a-f0-9]{64}$/
export const RECEIPT_TIMESTAMP = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])T([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d)(?:\.(\d+))?)?(Z|[+-]([01]\d|2[0-3]):([0-5]\d))$/
const isObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value)
const nonEmpty = (value) => typeof value === "string" && value.length > 0

export function isValidReceiptTimestamp(value) {
  if (typeof value !== "string") return false
  const match = RECEIPT_TIMESTAMP.exec(value)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
  const daysInMonth = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  return day >= 1 && day <= daysInMonth[month - 1]
}

// Structural rules are the pure JSON-Schema-aligned checks. They never consult
// caller trust configuration, subject/policy/input context or a trusted
// producer set; those contextual/semantic checks live in validateReceipt.
export function validateReceiptStructure(receipt) {
  const errors = []
  if (!isObject(receipt)) {
    add(errors, "malformed_receipt", "receipt", "receipt must be an object")
    return { ok: false, errors }
  }
  for (const key of Object.keys(receipt)) {
    if (!RECEIPT_KEYS.includes(key)) add(errors, "unknown_field", key, `unknown receipt field ${key}`)
  }
  if (receipt.schema_version !== SCHEMA_VERSION) {
    add(errors, "unsupported_schema_version", "schema_version", `schema_version must be ${SCHEMA_VERSION}`)
  }
  if (!nonEmpty(receipt.id)) add(errors, "malformed_id", "id", "id must be a non-empty string")
  if (!isValidReceiptTimestamp(receipt.created_at)) {
    add(errors, "malformed_created_at", "created_at", "created_at must be an ISO-8601 timestamp string")
  }
  if (!isObject(receipt.producer)) {
    add(errors, "missing_producer", "producer", "producer must be an object with name and version")
  } else {
    for (const key of Object.keys(receipt.producer)) {
      if (!["name", "version"].includes(key)) add(errors, "unknown_field", `producer.${key}`, `unknown producer field ${key}`)
    }
    if (!nonEmpty(receipt.producer.name) || !nonEmpty(receipt.producer.version)) {
      add(errors, "missing_producer", "producer", "producer requires non-empty name and version")
    }
  }
  if (!isObject(receipt.subject)) {
    add(errors, "malformed_subject", "subject", "subject must be an object")
  } else {
    for (const key of Object.keys(receipt.subject)) {
      if (!["repo", "base", "tree"].includes(key)) add(errors, "unknown_field", `subject.${key}`, `unknown subject field ${key}`)
    }
    if (!nonEmpty(receipt.subject.repo)) add(errors, "malformed_subject", "subject.repo", "subject.repo must be a non-empty string")
    if (!DIGEST.test(String(receipt.subject.tree ?? ""))) add(errors, "malformed_subject", "subject.tree", "subject.tree must be a sha256 digest")
    if (!Object.prototype.hasOwnProperty.call(receipt.subject, "base") || receipt.subject.base === undefined) {
      add(errors, "missing_subject_base", "subject.base", "subject.base is required and must be a sha256 digest or null")
    } else if (!(receipt.subject.base === null || DIGEST.test(String(receipt.subject.base)))) {
      add(errors, "malformed_subject", "subject.base", "subject.base must be a sha256 digest or null")
    }
  }
  if (!Array.isArray(receipt.inputs)) {
    add(errors, "malformed_inputs", "inputs", "inputs must be an array")
  } else {
    receipt.inputs.forEach((input, index) => {
      if (!isObject(input)) {
        add(errors, "malformed_inputs", `inputs[${index}]`, "observation must be an object")
        return
      }
      for (const key of Object.keys(input)) {
        if (!["ref", "digest"].includes(key)) add(errors, "unknown_field", `inputs[${index}].${key}`, "unknown observation field")
      }
      if (!nonEmpty(input.ref)) add(errors, "malformed_inputs", `inputs[${index}].ref`, "observation ref must be non-empty")
      if (!DIGEST.test(String(input.digest ?? ""))) add(errors, "malformed_inputs", `inputs[${index}].digest`, "observation digest must be sha256")
    })
  }
  if (!DIGEST.test(String(receipt.policy_digest ?? ""))) {
    add(errors, "malformed_policy_digest", "policy_digest", "policy_digest must be a sha256 digest")
  }
  checkIdentity(errors, receipt.execution_identity, EXECUTION_KEYS, "execution_identity")
  checkIdentity(errors, receipt.grading_identity, GRADING_KEYS, "grading_identity")
  if (!EVIDENCE_BASES.includes(receipt.evidence_basis)) {
    add(errors, "invalid_evidence_basis", "evidence_basis", `evidence_basis must be one of ${EVIDENCE_BASES.join(", ")}`)
  }
  if (receipt.evidence_basis === "derived_grading") {
    const parent = receipt.derived_from
    if (!isObject(parent)) {
      add(errors, "invalid_derived_from", "derived_from", "derived_grading requires one parent reference object")
    } else {
      for (const key of Object.keys(parent)) {
        if (!["kind", "id", "digest"].includes(key)) add(errors, "unknown_field", `derived_from.${key}`, "unknown derived_from field")
      }
      if (!["receipt", "artifact"].includes(parent.kind)) add(errors, "invalid_derived_from", "derived_from.kind", "kind must be receipt or artifact")
      if (!nonEmpty(parent.id)) add(errors, "invalid_derived_from", "derived_from.id", "derived_from.id must be non-empty")
      if (!DIGEST.test(String(parent.digest ?? ""))) add(errors, "invalid_derived_from", "derived_from.digest", "derived_from.digest must be sha256")
    }
  } else if (receipt.derived_from !== undefined && receipt.derived_from !== null) {
    add(errors, "invalid_derived_from", "derived_from", "derived_from is only valid for evidence_basis derived_grading")
  }
  if (!Array.isArray(receipt.results)) {
    add(errors, "malformed_results", "results", "results must be an array")
  } else {
    const seen = new Set()
    receipt.results.forEach((result, index) => {
      if (!isObject(result)) {
        add(errors, "malformed_results", `results[${index}]`, "predicate result must be an object")
        return
      }
      for (const key of Object.keys(result)) {
        if (!["id", "result", "message"].includes(key)) add(errors, "unknown_field", `results[${index}].${key}`, "unknown predicate result field")
      }
      if (!nonEmpty(result.id)) add(errors, "malformed_results", `results[${index}].id`, "predicate id must be non-empty")
      else if (seen.has(result.id)) add(errors, "duplicate_predicate", `results[${index}].id`, `duplicate predicate id ${result.id}`)
      else seen.add(result.id)
      if (!OUTCOMES.includes(result.result)) {
        add(errors, "invalid_result", `results[${index}].result`, `result must be one of ${OUTCOMES.join(", ")}`)
      }
      if (result.message !== undefined && typeof result.message !== "string") {
        add(errors, "malformed_results", `results[${index}].message`, "message must be a string")
      }
    })
  }
  return { ok: errors.length === 0, errors }
}

export function canonical(value) {
  if (value === null || value === undefined) return "null"
  if (typeof value !== "object") return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`
  return `{${Object.keys(value)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`)
    .join(",")}}`
}

function add(errors, code, field, message) {
  errors.push({ code, field, message })
}

function checkIdentity(errors, identity, keys, field) {
  if (!isObject(identity)) {
    add(errors, `invalid_${field}`, field, `${field} must be an object`)
    return
  }
  for (const key of Object.keys(identity)) {
    if (!keys.includes(key)) add(errors, "unknown_field", `${field}.${key}`, `unknown ${field} field ${key}`)
  }
  for (const key of keys) {
    if (!nonEmpty(identity[key])) {
      add(errors, `invalid_${field}`, `${field}.${key}`, `${field}.${key} must be a non-empty string (use "unknown" explicitly if unavailable)`)
    }
  }
}

// Structural schema rules plus caller-supplied subject/policy/input/trust checks.
export function validateReceipt(receipt, context = {}) {
  const structural = validateReceiptStructure(receipt)
  const errors = structural.errors
  if (!structural.ok) return { ok: false, errors }

  // Trust is caller-supplied; schema validity alone never grants it.
  const trusted = context.trustedProducers instanceof Set
    ? context.trustedProducers
    : new Set(Array.isArray(context.trustedProducers) ? context.trustedProducers : [])
  const producerKey = `${receipt.producer.name}@${receipt.producer.version}`
  if (!trusted.has(producerKey)) {
    add(errors, "untrusted_producer", "producer", `producer ${producerKey} is not in the trusted-producer set`)
  }
  if (context.subject !== undefined && context.subject !== null) {
    const expectedTree = typeof context.subject === "string" ? context.subject : context.subject.tree
    if (expectedTree && receipt.subject.tree !== expectedTree) {
      add(errors, "stale_subject", "subject.tree", `subject tree ${receipt.subject.tree} does not match expected ${expectedTree}`)
    }
    const expectedBase = typeof context.subject === "object" ? context.subject.base : undefined
    if (expectedBase !== undefined && receipt.subject.base !== expectedBase) {
      add(errors, "stale_subject", "subject.base", "subject base does not match expected base")
    }
  }
  if (context.policyDigest !== undefined && context.policyDigest !== null && receipt.policy_digest !== context.policyDigest) {
    add(errors, "policy_mismatch", "policy_digest", "policy digest does not match expected policy")
  }
  if (context.inputs !== undefined && context.inputs !== null) {
    const expectedInputs = Array.isArray(context.inputs)
      ? context.inputs
      : Object.entries(context.inputs).map(([ref, digest]) => ({ ref, digest }))
    for (const expected of expectedInputs) {
      const actual = receipt.inputs.find((input) => input.ref === expected.ref)
      if (!actual) {
        add(errors, "missing_input", expected.ref, `missing input ${expected.ref}`)
      } else if (actual.digest !== expected.digest) {
        add(errors, "mismatched_input", expected.ref, `input ${expected.ref} digest does not match expected`)
      }
    }
  }
  return { ok: errors.length === 0, errors }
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
} = {}) {
  const reasons = []
  const requirements = []
  for (const entry of requiredPredicates) {
    if (typeof entry === "string") requirements.push({ id: entry, optional: false, approval: false })
    else if (isObject(entry) && nonEmpty(entry.id)) {
      requirements.push({
        id: entry.id,
        optional: entry.optional === true || entry.applies === false,
        approval: entry.approval === true,
      })
    } else {
      reasons.push({ code: "invalid_requirement", message: "requiredPredicates entries must be a string or {id,...}" })
    }
  }

  const predicates = new Map()
  const duplicates = new Map()
  const validationErrors = []
  for (const receipt of receipts) {
    const check = validateReceipt(receipt, { trustedProducers, subject, policyDigest, inputs })
    if (!check.ok) {
      validationErrors.push({ receipt: isObject(receipt) ? receipt.id ?? null : null, errors: check.errors })
      continue
    }
    for (const result of receipt.results) {
      const existing = predicates.get(result.id)
      if (existing) {
        const pair = duplicates.get(result.id) ?? { count: 0, outcomes: new Set() }
        pair.count++
        pair.outcomes.add(existing.result)
        pair.outcomes.add(result.result)
        duplicates.set(result.id, pair)
      } else {
        predicates.set(result.id, { result: result.result, message: result.message ?? null, receiptId: receipt.id })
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
      reasons.push({ code: "duplicate_predicate", predicate: requirement.id, message: "required predicate appears more than once" })
      incomplete = true
      continue
    }
    if (!observed) {
      reasons.push({ code: "missing_required_predicate", predicate: requirement.id, message: "required predicate has no result" })
      incomplete = true
      continue
    }
    switch (observed.result) {
      case "pass":
        if (requirement.approval) approvalNeeded = true
        break
      case "fail":
        reasons.push({ code: "required_predicate_failed", predicate: requirement.id, message: "required predicate failed" })
        failed = true
        break
      case "unknown":
        reasons.push({ code: "unknown_required_predicate", predicate: requirement.id, message: "required predicate is unknown" })
        incomplete = true
        break
      case "error":
        reasons.push({ code: "error_required_predicate", predicate: requirement.id, message: "required predicate errored" })
        incomplete = true
        break
      case "not_applicable":
        reasons.push({
          code: "not_applicable_required_predicate",
          predicate: requirement.id,
          message: "producer reported not_applicable for a required predicate without caller authorization",
        })
        incomplete = true
        break
      default:
        reasons.push({ code: "invalid_result", predicate: requirement.id, message: "unknown predicate outcome" })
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
    reasons.push({ code: "invalid_evidence", receipt: error.receipt, message: "received receipt failed validation" })
    incomplete = true
  }
  for (const reason of reasons) {
    if (reason.code === "invalid_requirement") incomplete = true
  }

  let decision
  if (failed) decision = "deny"
  else if (incomplete) decision = "incomplete"
  else if (approvalNeeded && approved !== true) decision = "requires_approval"
  else decision = "allow"
  return {
    decision,
    reasons,
    predicates: Object.fromEntries(
      [...predicates.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([id, value]) => [id, value.result]),
    ),
  }
}

function identityComplete(identity, keys) {
  return isObject(identity) && keys.every((key) => nonEmpty(identity[key]))
}

// Can a derived grading receipt safely reuse the original immutable execution?
// Consequential reuse requires: a resolved immutable parent whose caller-
// supplied digest matches derived_from, a sufficient execution artifact, a
// structurally valid pair, complete execution identities, and unchanged
// relevant execution context (subject/policy/inputs/execution identity).
// Unknown or absent lineage is never inferred to be equivalent.
export function regradeEligibility({ original = null, regraded = null, artifactSufficient = false, originalDigest = null } = {}) {
  if (!isObject(original) || !isObject(regraded)) {
    return { status: "unknown", eligible: false, reason: "missing_receipt" }
  }
  if (!artifactSufficient) {
    return { status: "unknown", eligible: false, reason: "insufficient_execution_artifact" }
  }
  if (!validateReceiptStructure(original).ok) {
    return { status: "unknown", eligible: false, reason: "unverifiable_parent" }
  }
  if (regraded.evidence_basis === "derived_grading" && !isObject(regraded.derived_from)) {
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
  if (!isObject(regraded.derived_from)) {
    return { status: "incompatible", eligible: false, reason: "missing_derived_from" }
  }
  if (!["receipt", "artifact"].includes(regraded.derived_from.kind)) {
    return { status: "incompatible", eligible: false, reason: "derived_from_mismatch" }
  }
  if (regraded.derived_from.kind === "receipt" && regraded.derived_from.id !== original.id) {
    return { status: "incompatible", eligible: false, reason: "derived_from_mismatch" }
  }
  if (regraded.derived_from.kind === "artifact" && !nonEmpty(regraded.derived_from.id)) {
    return { status: "incompatible", eligible: false, reason: "derived_from_mismatch" }
  }
  const resolvedDigest = normalizeDigestLike(originalDigest)
  if (!resolvedDigest || !DIGEST.test(resolvedDigest)) {
    return { status: "unknown", eligible: false, reason: "unresolved_parent_digest" }
  }
  if (regraded.derived_from.digest !== resolvedDigest) {
    return { status: "incompatible", eligible: false, reason: "derived_from_digest_mismatch" }
  }
  const unknownExecutionFields = EXECUTION_KEYS.filter(
    (key) => original.execution_identity[key] === "unknown" || regraded.execution_identity[key] === "unknown",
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

function normalizeDigestLike(value) {
  const text = String(value ?? "").trim().toLowerCase()
  return DIGEST.test(text) ? text : null
}

// Protected caller-controlled receipt handover (SPEC-0173). A handover is a
// live object branded in module-private state; plain JSON from a packet or
// fixture cannot forge it, so embedded/self-authored receipts stay at most
// declared/structurally_validated. This is a process-local trust boundary,
// not a signature: a caller with equal workspace/process permissions can still
// invoke the adapter or change the code it runs.
const PROTECTED_HANDOVERS = new WeakMap()

function cloneJson(value) {
  return JSON.parse(JSON.stringify(value))
}

function producerKeyOf(receipt) {
  if (!isObject(receipt) || !isObject(receipt.producer)) return null
  const { name, version } = receipt.producer
  if (!nonEmpty(name) || !nonEmpty(version)) return null
  return `${name}@${version}`
}

function structuralReceiptValid(receipt) {
  const key = producerKeyOf(receipt)
  if (!key) return false
  return validateReceipt(receipt, { trustedProducers: [key] }).ok
}

export function createReceiptHandover({ adapter, provenance = "observed", receipts = [] } = {}) {
  if (!nonEmpty(adapter)) throw new Error("protected receipt handover requires a caller-controlled adapter name")
  if (provenance === "attested") {
    throw new Error("attested provenance is optional and requires an attestation service not present in this slice")
  }
  if (!PROTECTED_HANDOVER_PROVENANCE.includes(provenance)) {
    throw new Error(`receipt handover provenance must be one of ${PROTECTED_HANDOVER_PROVENANCE.join(", ")}`)
  }
  if (!Array.isArray(receipts)) throw new Error("receipt handover receipts must be an array")
  const copies = receipts.map((receipt, index) => {
    if (!isObject(receipt)) throw new Error(`receipt handover receipts[${index}] must be an object`)
    return cloneJson(receipt)
  })
  const handover = Object.freeze({ kind: "protected_receipt_handover", adapter, provenance })
  PROTECTED_HANDOVERS.set(handover, Object.freeze({ adapter, provenance, receipts: Object.freeze(copies) }))
  return handover
}

export function isProtectedReceiptHandover(value) {
  return isObject(value) && PROTECTED_HANDOVERS.has(value)
}

export function readReceiptHandover(handover) {
  if (!isProtectedReceiptHandover(handover)) return null
  const entry = PROTECTED_HANDOVERS.get(handover)
  return {
    adapter: entry.adapter,
    provenance: entry.provenance,
    receipts: entry.receipts.map(cloneJson),
  }
}

// Highest provenance supported by protected handover, otherwise declared or
// structurally_validated. The trusted-producer allowlist is deliberately not
// consulted here: it is compatibility trust configuration, not authentication.
export function classifyProducerProvenance(receipt, { handover = null } = {}) {
  if (isProtectedReceiptHandover(handover)) {
    const entry = PROTECTED_HANDOVERS.get(handover)
    const wanted = canonical(receipt)
    if (entry.receipts.some((candidate) => canonical(candidate) === wanted)) return entry.provenance
  }
  return structuralReceiptValid(receipt) ? "structurally_validated" : "declared"
}

export function classifyReceiptProvenance(receipt, { handover = null, trustedProducers = [] } = {}) {
  const level = classifyProducerProvenance(receipt, { handover })
  const trusted = trustedProducers instanceof Set
    ? trustedProducers
    : new Set(Array.isArray(trustedProducers) ? trustedProducers : [])
  const key = producerKeyOf(receipt)
  const structural =
    level === "structurally_validated" || level === "observed" || level === "independently_verified"
      ? structuralReceiptValid(receipt)
      : false
  return {
    level,
    structural,
    allowlisted: Boolean(key && trusted.has(key)),
    enforce_eligible: PROTECTED_HANDOVER_PROVENANCE.includes(level),
  }
}
