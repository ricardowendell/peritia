// contract.ts — pure structural evidence contract, canonical JSON
// serialization and v1 schema constants extracted from
// scripts/lib/evidence-contract.mjs (SPEC-0200 / #121 slice B).
//
// Strict TypeScript and effect-free: this module has no imports and performs
// no filesystem, child-process, network, wall-clock, randomness or model
// access. Structural validity only checks shape; caller trust, subject/policy/
// input binding, gate evaluation, regrade eligibility and protected handover
// provenance live in eligibility.ts. The legacy .mjs path stays a thin
// compatibility re-export with the same runtime values and behavior.

export const SCHEMA_VERSION = "1.0.0"

export type EvidenceOutcome = "pass" | "fail" | "unknown" | "error" | "not_applicable"
export const OUTCOMES: ReadonlyArray<EvidenceOutcome> = Object.freeze([
  "pass",
  "fail",
  "unknown",
  "error",
  "not_applicable",
])

export type EvidenceBasis = "execution" | "replay" | "derived_grading"
export const EVIDENCE_BASES: ReadonlyArray<EvidenceBasis> = Object.freeze([
  "execution",
  "replay",
  "derived_grading",
])

// Producer provenance classification. "attested" is reserved for a future
// attestation service; this slice creates no signatures or PKI. The producer
// allowlist is compatibility trust configuration, not authentication: being
// allowlisted never raises a receipt's provenance level.
export type ProvenanceLevel =
  | "declared"
  | "structurally_validated"
  | "observed"
  | "independently_verified"
  | "attested"
export const PROVENANCE_LEVELS: ReadonlyArray<ProvenanceLevel> = Object.freeze([
  "declared",
  "structurally_validated",
  "observed",
  "independently_verified",
  "attested",
])

export type ProtectedHandoverProvenance = "observed" | "independently_verified"
export const PROTECTED_HANDOVER_PROVENANCE: ReadonlyArray<ProtectedHandoverProvenance> =
  Object.freeze(["observed", "independently_verified"])

export const ALLOWLIST_COMPATIBILITY_NOTE =
  "trustedProducers is compatibility trust configuration, not authentication or provenance"

export type ExecutionIdentityKey =
  | "model"
  | "harness"
  | "prompt_context"
  | "fixtures_skills"
  | "isolation"
  | "environment"
export const EXECUTION_KEYS: ReadonlyArray<ExecutionIdentityKey> = Object.freeze([
  "model",
  "harness",
  "prompt_context",
  "fixtures_skills",
  "isolation",
  "environment",
])

export type GradingIdentityKey = "oracle_assertions" | "rubric" | "judge" | "scoring_policy"
export const GRADING_KEYS: ReadonlyArray<GradingIdentityKey> = Object.freeze([
  "oracle_assertions",
  "rubric",
  "judge",
  "scoring_policy",
])

export type ReceiptKey =
  | "schema_version"
  | "id"
  | "created_at"
  | "producer"
  | "subject"
  | "inputs"
  | "policy_digest"
  | "execution_identity"
  | "grading_identity"
  | "evidence_basis"
  | "derived_from"
  | "results"
export const RECEIPT_KEYS: ReadonlyArray<ReceiptKey> = Object.freeze([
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

export const DIGEST_PATTERN = /^sha256:[a-f0-9]{64}$/
export const RECEIPT_TIMESTAMP =
  /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])T([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d)(?:\.(\d+))?)?(Z|[+-]([01]\d|2[0-3]):([0-5]\d))$/

export type ContractError = {
  code: string
  field: string
  message: string
}

export type ValidationResult = {
  ok: boolean
  errors: ContractError[]
}

// Shared structural predicates used by both the structural contract and the
// semantic/context-policy module. They mirror the original isObject/nonEmpty
// helpers exactly (Date/Map-like objects count as objects; arrays do not).
export function isObjectValue(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0
}

export function isArrayValue(value: unknown): value is unknown[] {
  return Array.isArray(value)
}

export function textListIncludes(list: ReadonlyArray<string>, value: unknown): boolean {
  return typeof value === "string" && list.includes(value)
}

export function isValidReceiptTimestamp(value: unknown): boolean {
  if (typeof value !== "string") return false
  const match = RECEIPT_TIMESTAMP.exec(value)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
  const daysInMonth = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  const maxDay = daysInMonth[month - 1]
  return maxDay !== undefined && day >= 1 && day <= maxDay
}

// Structural rules are the pure JSON-Schema-aligned checks. They never consult
// caller trust configuration, subject/policy/input context or a trusted
// producer set; those contextual/semantic checks live in validateReceipt.
export function validateReceiptStructure(receipt: unknown): ValidationResult {
  const errors: ContractError[] = []
  if (!isObjectValue(receipt)) {
    add(errors, "malformed_receipt", "receipt", "receipt must be an object")
    return { ok: false, errors }
  }
  for (const key of Object.keys(receipt)) {
    if (!textListIncludes(RECEIPT_KEYS, key)) {
      add(errors, "unknown_field", key, `unknown receipt field ${key}`)
    }
  }
  if (receipt.schema_version !== SCHEMA_VERSION) {
    add(
      errors,
      "unsupported_schema_version",
      "schema_version",
      `schema_version must be ${SCHEMA_VERSION}`,
    )
  }
  if (!isNonEmptyString(receipt.id)) {
    add(errors, "malformed_id", "id", "id must be a non-empty string")
  }
  if (!isValidReceiptTimestamp(receipt.created_at)) {
    add(
      errors,
      "malformed_created_at",
      "created_at",
      "created_at must be an ISO-8601 timestamp string",
    )
  }
  const producer = receipt.producer
  if (!isObjectValue(producer)) {
    add(
      errors,
      "missing_producer",
      "producer",
      "producer must be an object with name and version",
    )
  } else {
    for (const key of Object.keys(producer)) {
      if (!textListIncludes(["name", "version"], key)) {
        add(errors, "unknown_field", `producer.${key}`, `unknown producer field ${key}`)
      }
    }
    if (!isNonEmptyString(producer.name) || !isNonEmptyString(producer.version)) {
      add(
        errors,
        "missing_producer",
        "producer",
        "producer requires non-empty name and version",
      )
    }
  }
  const subject = receipt.subject
  if (!isObjectValue(subject)) {
    add(errors, "malformed_subject", "subject", "subject must be an object")
  } else {
    for (const key of Object.keys(subject)) {
      if (!textListIncludes(["repo", "base", "tree"], key)) {
        add(errors, "unknown_field", `subject.${key}`, `unknown subject field ${key}`)
      }
    }
    if (!isNonEmptyString(subject.repo)) {
      add(
        errors,
        "malformed_subject",
        "subject.repo",
        "subject.repo must be a non-empty string",
      )
    }
    if (!DIGEST_PATTERN.test(String(subject.tree ?? ""))) {
      add(
        errors,
        "malformed_subject",
        "subject.tree",
        "subject.tree must be a sha256 digest",
      )
    }
    if (
      !Object.prototype.hasOwnProperty.call(subject, "base") ||
      subject.base === undefined
    ) {
      add(
        errors,
        "missing_subject_base",
        "subject.base",
        "subject.base is required and must be a sha256 digest or null",
      )
    } else if (!(subject.base === null || DIGEST_PATTERN.test(String(subject.base)))) {
      add(
        errors,
        "malformed_subject",
        "subject.base",
        "subject.base must be a sha256 digest or null",
      )
    }
  }
  const inputs = receipt.inputs
  if (!isArrayValue(inputs)) {
    add(errors, "malformed_inputs", "inputs", "inputs must be an array")
  } else {
    inputs.forEach((input, index) => {
      if (!isObjectValue(input)) {
        add(errors, "malformed_inputs", `inputs[${index}]`, "observation must be an object")
        return
      }
      for (const key of Object.keys(input)) {
        if (!textListIncludes(["ref", "digest"], key)) {
          add(
            errors,
            "unknown_field",
            `inputs[${index}].${key}`,
            "unknown observation field",
          )
        }
      }
      if (!isNonEmptyString(input.ref)) {
        add(
          errors,
          "malformed_inputs",
          `inputs[${index}].ref`,
          "observation ref must be non-empty",
        )
      }
      if (!DIGEST_PATTERN.test(String(input.digest ?? ""))) {
        add(
          errors,
          "malformed_inputs",
          `inputs[${index}].digest`,
          "observation digest must be sha256",
        )
      }
    })
  }
  if (!DIGEST_PATTERN.test(String(receipt.policy_digest ?? ""))) {
    add(
      errors,
      "malformed_policy_digest",
      "policy_digest",
      "policy_digest must be a sha256 digest",
    )
  }
  checkIdentity(errors, receipt.execution_identity, EXECUTION_KEYS, "execution_identity")
  checkIdentity(errors, receipt.grading_identity, GRADING_KEYS, "grading_identity")
  if (!textListIncludes(EVIDENCE_BASES, receipt.evidence_basis)) {
    add(
      errors,
      "invalid_evidence_basis",
      "evidence_basis",
      `evidence_basis must be one of ${EVIDENCE_BASES.join(", ")}`,
    )
  }
  if (receipt.evidence_basis === "derived_grading") {
    const parent = receipt.derived_from
    if (!isObjectValue(parent)) {
      add(
        errors,
        "invalid_derived_from",
        "derived_from",
        "derived_grading requires one parent reference object",
      )
    } else {
      for (const key of Object.keys(parent)) {
        if (!textListIncludes(["kind", "id", "digest"], key)) {
          add(errors, "unknown_field", `derived_from.${key}`, "unknown derived_from field")
        }
      }
      if (!textListIncludes(["receipt", "artifact"], parent.kind)) {
        add(
          errors,
          "invalid_derived_from",
          "derived_from.kind",
          "kind must be receipt or artifact",
        )
      }
      if (!isNonEmptyString(parent.id)) {
        add(
          errors,
          "invalid_derived_from",
          "derived_from.id",
          "derived_from.id must be non-empty",
        )
      }
      if (!DIGEST_PATTERN.test(String(parent.digest ?? ""))) {
        add(
          errors,
          "invalid_derived_from",
          "derived_from.digest",
          "derived_from.digest must be sha256",
        )
      }
    }
  } else if (receipt.derived_from !== undefined && receipt.derived_from !== null) {
    add(
      errors,
      "invalid_derived_from",
      "derived_from",
      "derived_from is only valid for evidence_basis derived_grading",
    )
  }
  const results = receipt.results
  if (!isArrayValue(results)) {
    add(errors, "malformed_results", "results", "results must be an array")
  } else {
    const seen = new Set<string>()
    results.forEach((result, index) => {
      if (!isObjectValue(result)) {
        add(
          errors,
          "malformed_results",
          `results[${index}]`,
          "predicate result must be an object",
        )
        return
      }
      for (const key of Object.keys(result)) {
        if (!textListIncludes(["id", "result", "message"], key)) {
          add(
            errors,
            "unknown_field",
            `results[${index}].${key}`,
            "unknown predicate result field",
          )
        }
      }
      if (!isNonEmptyString(result.id)) {
        add(
          errors,
          "malformed_results",
          `results[${index}].id`,
          "predicate id must be non-empty",
        )
      } else if (seen.has(result.id)) {
        add(
          errors,
          "duplicate_predicate",
          `results[${index}].id`,
          `duplicate predicate id ${result.id}`,
        )
      } else seen.add(result.id)
      if (!textListIncludes(OUTCOMES, result.result)) {
        add(
          errors,
          "invalid_result",
          `results[${index}].result`,
          `result must be one of ${OUTCOMES.join(", ")}`,
        )
      }
      if (result.message !== undefined && typeof result.message !== "string") {
        add(
          errors,
          "malformed_results",
          `results[${index}].message`,
          "message must be a string",
        )
      }
    })
  }
  return { ok: errors.length === 0, errors }
}

export function canonical(value: unknown): string | undefined {
  if (value === null || value === undefined) return "null"
  if (typeof value !== "object") return JSON.stringify(value)
  if (isArrayValue(value)) return `[${value.map(canonical).join(",")}]`
  if (!isObjectValue(value)) return JSON.stringify(value)
  return `{${Object.keys(value)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`)
    .join(",")}}`
}

function add(errors: ContractError[], code: string, field: string, message: string): void {
  errors.push({ code, field, message })
}

function checkIdentity(
  errors: ContractError[],
  identity: unknown,
  keys: ReadonlyArray<string>,
  field: string,
): void {
  if (!isObjectValue(identity)) {
    add(errors, `invalid_${field}`, field, `${field} must be an object`)
    return
  }
  for (const key of Object.keys(identity)) {
    if (!textListIncludes(keys, key)) {
      add(errors, "unknown_field", `${field}.${key}`, `unknown ${field} field ${key}`)
    }
  }
  for (const key of keys) {
    if (!isNonEmptyString(identity[key])) {
      add(
        errors,
        `invalid_${field}`,
        `${field}.${key}`,
        `${field}.${key} must be a non-empty string (use "unknown" explicitly if unavailable)`,
      )
    }
  }
}
