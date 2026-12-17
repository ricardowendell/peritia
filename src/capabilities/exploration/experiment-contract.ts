// experiment-contract.ts — pure structural validator for the portable
// experiment contract v1 (SPEC-0170 / #93).
//
// It validates structure, declared freeze/oracle/input digests, arm equality,
// amendment/post-hoc boundaries and outcome/run consistency over caller-supplied
// JSON. It has no filesystem, process, git, network, clock, randomness or model
// access and makes no scientific-validity claim: structural integrity is E0
// evidence only, and unknown/judgment-required items are reported as such.

import { createHash } from "node:crypto"

export const SCHEMA_VERSION = "1.0.0"
export const PRODUCER = Object.freeze({ name: "experiment-contract", version: "1.0.0" })
export const MODES = ["confirmatory", "exploratory", "lightweight"] as const
export const OUTCOMES = ["supported", "rejected", "inconclusive", "invalid"] as const
export const OPERATORS = [">=", "<=", ">", "<", "==", "!="] as const
export const RUN_STATUSES = ["completed", "failed", "aborted", "missing"] as const
export const ARM_ROLES = ["baseline", "candidate", "observation"] as const
export const AMENDMENT_KINDS = ["pre-measurement", "post-hoc"] as const
export const AMENDMENT_TARGETS = ["criteria", "oracle", "inputs", "budget", "other"] as const
export const DISPOSITIONS = ["discard", "iterate", "retain evidence", "promote"] as const

export type Severity = "error" | "warning" | "info"
export type ExperimentMode = (typeof MODES)[number]
export type OutcomeClass = (typeof OUTCOMES)[number]
export type RunStatus = (typeof RUN_STATUSES)[number]
export type ArmRole = (typeof ARM_ROLES)[number]
export type AmendmentKind = (typeof AMENDMENT_KINDS)[number]
export type AmendmentTarget = (typeof AMENDMENT_TARGETS)[number]
export type DispositionDecision = (typeof DISPOSITIONS)[number]

export type Finding = {
  code: string
  severity: Severity
  path: string
  message: string
}

export type ComputedDigests = {
  criteria_digest: string | null
  oracle_digest: string | null
  inputs_digest: string | null
}

export type ValidationResult = {
  ok: boolean
  schema_version: string
  producer: { name: string; version: string }
  id: string | null
  mode: ExperimentMode | null
  outcome: OutcomeClass | null
  judgment_required: string[]
  unknown: string[]
  findings: Finding[]
  summary: {
    errors: number
    warnings: number
    info: number
    runs: number
    completed_runs: number
  }
  computed: ComputedDigests
  scientific_validity: "not_assessed"
}

type JsonObject = Record<string, unknown>

const CONTRACT_KEYS = [
  "contract_version",
  "id",
  "mode",
  "question",
  "hypothesis",
  "arms",
  "inputs",
  "controls",
  "criteria",
  "oracle",
  "freeze",
  "budget",
  "runs",
  "amendments",
  "outcome",
  "limitations",
  "uncertainty",
  "disposition",
  "declared_differences",
] as const
const HYPOTHESIS_KEYS = ["statement", "falsifiable"] as const
const ARM_KEYS = ["id", "role", "description", "inputs", "controls"] as const
const INPUT_KEYS = ["ref", "digest"] as const
const CRITERIA_KEYS = ["metric", "operator", "threshold", "unit", "predeclared"] as const
const ORACLE_KEYS = ["provenance", "digest", "predeclared"] as const
const FREEZE_KEYS = ["status", "criteria_digest", "oracle_digest", "inputs_digest"] as const
const BUDGET_KEYS = ["limit", "stop_rule"] as const
const RUN_KEYS = [
  "id",
  "arm",
  "status",
  "command",
  "identity",
  "environment",
  "exit_code",
  "observations",
  "artifacts",
  "cost",
] as const
const OBSERVATION_KEYS = ["metric", "value"] as const
const ARTIFACT_KEYS = ["ref", "digest"] as const
const COST_KEYS = ["amount", "currency"] as const
const AMENDMENT_KEYS = ["id", "kind", "target", "reason", "before_digest", "after_digest"] as const
const OUTCOME_KEYS = ["classification", "rationale", "judgment_required", "unknown", "invalid_reason"] as const
const UNCERTAINTY_KEYS = ["status", "detail"] as const
const DISPOSITION_KEYS = ["decision", "rationale", "authority"] as const
const DECLARED_DIFFERENCE_KEYS = ["field", "arms", "reason"] as const

const DIGEST_PATTERN = /^sha256:[a-f0-9]{64}$/
const isObject = (value: unknown): value is JsonObject =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value)
const nonEmpty = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0
const isDigest = (value: unknown): value is string =>
  typeof value === "string" && DIGEST_PATTERN.test(value)
const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value)
const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string")
const isOneOf = <T extends string>(list: readonly T[], value: unknown): value is T =>
  typeof value === "string" && (list as readonly string[]).includes(value)
const includes = (list: readonly string[], value: string): boolean => list.includes(value)

type AddFinding = (severity: Severity, code: string, path: string, message: string) => void

// Canonical JSON and sha256 over caller-supplied data only; no clock, OS or
// environment input is involved.
export function canonical(value: unknown): string {
  if (value === null || value === undefined) return "null"
  if (typeof value !== "object") return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`
  const record = value as JsonObject
  return `{${Object.keys(record)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${canonical(record[key])}`)
    .join(",")}}`
}

export function sha256Digest(value: unknown): string {
  return `sha256:${createHash("sha256").update(canonical(value), "utf8").digest("hex")}`
}

function sortedUnique(values: readonly string[]): string[] {
  return [...new Set(values)].sort()
}

function sameSet(left: readonly string[], right: readonly string[]): boolean {
  const a = sortedUnique(left)
  const b = sortedUnique(right)
  return a.length === b.length && a.every((value, index) => value === b[index])
}

function checkKeys(record: JsonObject, allowed: readonly string[], basePath: string, add: AddFinding): void {
  for (const key of Object.keys(record)) {
    if (!includes(allowed, key)) {
      add("error", "unknown-field", basePath ? `${basePath}.${key}` : key, `unknown field ${key}`)
    }
  }
}

function nonEmptyArray(value: unknown, path: string, add: AddFinding): unknown[] {
  if (!Array.isArray(value)) {
    add("error", "malformed-contract", path, `${path} must be an array`)
    return []
  }
  if (value.length === 0) {
    add("error", "malformed-contract", path, `${path} must not be empty`)
    return []
  }
  return value as unknown[]
}

function stringList(value: unknown, path: string, allowEmpty: boolean, add: AddFinding): string[] {
  if (!Array.isArray(value)) {
    add("error", "malformed-contract", path, `${path} must be an array of strings`)
    return []
  }
  const list = value as unknown[]
  if (!allowEmpty && list.length === 0) {
    add("error", "malformed-contract", path, `${path} must not be empty`)
  }
  const result: string[] = []
  list.forEach((item, index) => {
    if (!nonEmpty(item)) {
      add("error", "malformed-contract", `${path}[${index}]`, `${path}[${index}] must be a non-empty string`)
    } else {
      result.push(item)
    }
  })
  return result
}

export function validateExperimentContract(input: unknown): ValidationResult {
  const findings: Finding[] = []
  const seen = new Set<string>()
  const add: AddFinding = (severity, code, path, message) => {
    const key = `${severity}\u0000${code}\u0000${path}\u0000${message}`
    if (seen.has(key)) return
    seen.add(key)
    findings.push({ code, severity, path, message })
  }

  let contractId: string | null = null
  let mode: ExperimentMode | null = null
  let outcomeClass: OutcomeClass | null = null
  let criteriaRecord: JsonObject | null = null
  let runCount = 0
  let completedRunCount = 0
  const judgmentRequired: string[] = []
  const unknownItems: string[] = []
  const computed: ComputedDigests = {
    criteria_digest: null,
    oracle_digest: null,
    inputs_digest: null,
  }

  if (!isObject(input)) {
    add("error", "malformed-contract", "contract", "contract must be a JSON object")
    return finalize(findings, {
      id: null,
      mode: null,
      outcome: null,
      judgmentRequired,
      unknownItems,
      runCount,
      completedRunCount,
      computed,
    })
  }

  const contract = input
  checkKeys(contract, CONTRACT_KEYS, "", add)

  if (contract.contract_version !== SCHEMA_VERSION) {
    add(
      "error",
      "malformed-contract",
      "contract_version",
      `contract_version must be ${SCHEMA_VERSION}`,
    )
  }
  if (!nonEmpty(contract.id)) {
    add("error", "malformed-contract", "id", "id must be a non-empty string")
  } else {
    contractId = contract.id
  }
  if (!isOneOf(MODES, contract.mode)) {
    add("error", "malformed-contract", "mode", `mode must be one of ${MODES.join(", ")}`)
  } else {
    mode = contract.mode
  }
  if (!nonEmpty(contract.question)) {
    add("error", "malformed-contract", "question", "question must be a non-empty string")
  }

  // --- hypothesis ---------------------------------------------------------
  if (!isObject(contract.hypothesis)) {
    add("error", "malformed-contract", "hypothesis", "hypothesis must be an object")
  } else {
    const hypothesis = contract.hypothesis
    checkKeys(hypothesis, HYPOTHESIS_KEYS, "hypothesis", add)
    if (!nonEmpty(hypothesis.statement)) {
      add("error", "malformed-contract", "hypothesis.statement", "hypothesis.statement must be a non-empty string")
    }
    if (typeof hypothesis.falsifiable !== "boolean") {
      add("error", "malformed-contract", "hypothesis.falsifiable", "hypothesis.falsifiable must be a boolean")
    } else if (hypothesis.falsifiable === false) {
      const severity: Severity = mode === "lightweight" ? "warning" : "error"
      add(
        severity,
        "hypothesis-not-falsifiable",
        "hypothesis.falsifiable",
        "the hypothesis is not declared falsifiable; this is not a confirmatory hypothesis",
      )
    }
  }

  // --- declared arm/input differences ------------------------------------
  const declaredDifferences: Array<{ field: string; arms: string[]; reason: string }> = []
  if (contract.declared_differences !== undefined) {
    if (!Array.isArray(contract.declared_differences)) {
      add("error", "malformed-contract", "declared_differences", "declared_differences must be an array")
    } else {
      ;(contract.declared_differences as unknown[]).forEach((item, index) => {
        const path = `declared_differences[${index}]`
        if (!isObject(item)) {
          add("error", "malformed-contract", path, `${path} must be an object`)
          return
        }
        checkKeys(item, DECLARED_DIFFERENCE_KEYS, path, add)
        if (item.field !== "inputs" && item.field !== "controls") {
          add("error", "malformed-contract", `${path}.field`, `${path}.field must be inputs or controls`)
        }
        const arms = stringList(item.arms, `${path}.arms`, false, add)
        if (!nonEmpty(item.reason)) {
          add("error", "malformed-contract", `${path}.reason`, `${path}.reason must be a non-empty string`)
        }
        if ((item.field === "inputs" || item.field === "controls") && arms.length > 0 && nonEmpty(item.reason)) {
          declaredDifferences.push({ field: item.field, arms, reason: item.reason })
        }
      })
    }
  }

  // --- arms ---------------------------------------------------------------
  const armRecords: Array<{ id: string; role: ArmRole; inputs: string[]; controls: string[] }> = []
  const armIds = new Set<string>()
  const armInputs = new Map<string, string[]>()
  const armControls = new Map<string, string[]>()
  const armRoles = new Map<string, ArmRole>()
  if (contract.arms === undefined) {
    add("error", "malformed-contract", "arms", "arms is required")
  } else if (!Array.isArray(contract.arms)) {
    add("error", "malformed-contract", "arms", "arms must be an array")
  } else {
    const arms = contract.arms as unknown[]
    if (arms.length === 0) {
      add("error", "malformed-contract", "arms", "arms must not be empty")
    }
    arms.forEach((item, index) => {
      const path = `arms[${index}]`
      if (!isObject(item)) {
        add("error", "malformed-contract", path, `${path} must be an object`)
        return
      }
      checkKeys(item, ARM_KEYS, path, add)
      let id = ""
      if (!nonEmpty(item.id)) {
        add("error", "malformed-contract", `${path}.id`, `${path}.id must be a non-empty string`)
      } else if (armIds.has(item.id)) {
        add("error", "duplicate-id", `${path}.id`, `duplicate arm id ${item.id}`)
      } else {
        id = item.id
        armIds.add(id)
      }
      if (!isOneOf(ARM_ROLES, item.role)) {
        add("error", "malformed-contract", `${path}.role`, `${path}.role must be one of ${ARM_ROLES.join(", ")}`)
        return
      }
      if (item.description !== undefined && typeof item.description !== "string") {
        add("error", "malformed-contract", `${path}.description`, `${path}.description must be a string`)
      }
      const inputs = stringList(item.inputs, `${path}.inputs`, true, add)
      const controls = stringList(item.controls, `${path}.controls`, true, add)
      if (id) {
        armInputs.set(id, inputs)
        armControls.set(id, controls)
        armRoles.set(id, item.role)
      }
      armRecords.push({ id, role: item.role, inputs, controls })
    })
  }

  if (mode === "confirmatory" || mode === "exploratory") {
    const roles = [...armRoles.values()]
    if (!roles.includes("baseline")) {
      add("error", "missing-baseline", "arms", "a controlled experiment requires a baseline arm")
    }
    if (!roles.includes("candidate")) {
      add("error", "missing-candidate", "arms", "a controlled experiment requires at least one candidate arm")
    }
  }
  if (armRecords.length > 0 && mode !== null && mode !== "lightweight") {
    const baseline = armRecords.find((arm) => arm.role === "baseline")
    if (baseline) {
      for (const arm of armRecords) {
        if (arm.role !== "candidate" || !arm.id) continue
        if (!sameSet(arm.inputs, baseline.inputs)) {
          const declared = declaredDifferences.some(
            (entry) => entry.field === "inputs" && entry.arms.includes(arm.id) && entry.arms.includes(baseline.id),
          )
          if (declared) {
            add("info", "declared-difference", `arms`, `inputs differ for ${arm.id} by explicit declaration`)
          } else {
            add(
              "error",
              "unequal-inputs",
              `arms[${armRecords.indexOf(arm)}].inputs`,
              `arm ${arm.id} inputs differ from baseline ${baseline.id} without a declared difference`,
            )
          }
        }
        if (!sameSet(arm.controls, baseline.controls)) {
          const declared = declaredDifferences.some(
            (entry) => entry.field === "controls" && entry.arms.includes(arm.id) && entry.arms.includes(baseline.id),
          )
          if (declared) {
            add("info", "declared-difference", `arms`, `controls differ for ${arm.id} by explicit declaration`)
          } else {
            add(
              "error",
              "unequal-controls",
              `arms[${armRecords.indexOf(arm)}].controls`,
              `arm ${arm.id} controls differ from baseline ${baseline.id} without a declared difference`,
            )
          }
        }
      }
    }
  }

  // --- inputs and controls ------------------------------------------------
  if (contract.inputs === undefined) {
    add("error", "malformed-contract", "inputs", "inputs is required")
  } else if (!Array.isArray(contract.inputs)) {
    add("error", "malformed-contract", "inputs", "inputs must be an array")
  } else {
    const inputs = contract.inputs as unknown[]
    if (mode !== "lightweight" && inputs.length === 0) {
      add("error", "malformed-contract", "inputs", "inputs must record at least one frozen input")
    }
    const refs = new Set<string>()
    inputs.forEach((item, index) => {
      const path = `inputs[${index}]`
      if (!isObject(item)) {
        add("error", "malformed-contract", path, `${path} must be an object`)
        return
      }
      checkKeys(item, INPUT_KEYS, path, add)
      if (!nonEmpty(item.ref)) {
        add("error", "malformed-contract", `${path}.ref`, `${path}.ref must be a non-empty string`)
      } else if (refs.has(item.ref)) {
        add("error", "duplicate-id", `${path}.ref`, `duplicate input ref ${item.ref}`)
      } else {
        refs.add(item.ref)
      }
      if (!isDigest(item.digest)) {
        add("error", "malformed-contract", `${path}.digest`, `${path}.digest must be a sha256 digest`)
      }
    })
    computed.inputs_digest = sha256Digest(contract.inputs)
  }

  const controls = stringList(contract.controls, "controls", mode === "lightweight", add)
  if (mode !== "lightweight" && controls.length === 0) {
    add("error", "missing-controls", "controls", "a controlled experiment must record at least one control")
  }

  // --- criteria -----------------------------------------------------------
  if (!isObject(contract.criteria)) {
    add("error", "malformed-contract", "criteria", "criteria must be an object")
  } else {
    criteriaRecord = contract.criteria
    const criteria = contract.criteria
    checkKeys(criteria, CRITERIA_KEYS, "criteria", add)
    if (!nonEmpty(criteria.metric)) {
      add("error", "malformed-contract", "criteria.metric", "criteria.metric must be a non-empty string")
    }
    if (!isOneOf(OPERATORS, criteria.operator)) {
      add("error", "malformed-contract", "criteria.operator", `criteria.operator must be one of ${OPERATORS.join(", ")}`)
    }
    if (!isFiniteNumber(criteria.threshold)) {
      add("error", "malformed-contract", "criteria.threshold", "criteria.threshold must be a finite number")
    }
    if (criteria.unit !== undefined && !nonEmpty(criteria.unit)) {
      add("error", "malformed-contract", "criteria.unit", "criteria.unit must be a non-empty string when present")
    }
    if (typeof criteria.predeclared !== "boolean") {
      add("error", "malformed-contract", "criteria.predeclared", "criteria.predeclared must be a boolean")
    } else if (criteria.predeclared === false) {
      if (mode === "confirmatory") {
        add(
          "error",
          "post-hoc-threshold",
          "criteria.predeclared",
          "confirmatory criteria must be predeclared before measurement",
        )
      } else {
        add("info", "post-hoc-recorded", "criteria.predeclared", "criteria were not predeclared; recorded as non-confirmatory")
      }
    }
    computed.criteria_digest = sha256Digest(contract.criteria)
  }

  // --- oracle -------------------------------------------------------------
  if (contract.oracle === undefined) {
    add("error", "malformed-contract", "oracle", "oracle is required (null is allowed only in lightweight mode)")
  } else {
    if (contract.oracle === null) {
      if (mode !== "lightweight") {
        add("error", "malformed-contract", "oracle", "a controlled experiment requires an oracle descriptor")
      }
    } else if (!isObject(contract.oracle)) {
      add("error", "malformed-contract", "oracle", "oracle must be an object or null")
    } else {
      const oracle = contract.oracle
      checkKeys(oracle, ORACLE_KEYS, "oracle", add)
      if (!nonEmpty(oracle.provenance)) {
        add("error", "malformed-contract", "oracle.provenance", "oracle.provenance must be a non-empty string")
      }
      if (!isDigest(oracle.digest)) {
        add("error", "malformed-contract", "oracle.digest", "oracle.digest must be a sha256 digest")
      }
      if (typeof oracle.predeclared !== "boolean") {
        add("error", "malformed-contract", "oracle.predeclared", "oracle.predeclared must be a boolean")
      } else if (oracle.predeclared === false) {
        if (mode === "confirmatory") {
          add("error", "post-hoc-oracle", "oracle.predeclared", "confirmatory oracle must be predeclared before measurement")
        } else {
          add("info", "post-hoc-recorded", "oracle.predeclared", "oracle was not predeclared; recorded as non-confirmatory")
        }
      }
      computed.oracle_digest = sha256Digest(contract.oracle)
    }
  }

  // --- freeze -------------------------------------------------------------
  let freezeStatus: string | null = null
  if (!isObject(contract.freeze)) {
    add("error", "malformed-contract", "freeze", "freeze must be an object")
    if (mode === "confirmatory") add("error", "missing-freeze", "freeze", "confirmatory experiments must freeze criteria/oracle/inputs")
  } else {
    const freeze = contract.freeze
    checkKeys(freeze, FREEZE_KEYS, "freeze", add)
    if (freeze.status !== "frozen" && freeze.status !== "not_required") {
      add("error", "malformed-contract", "freeze.status", "freeze.status must be frozen or not_required")
    } else {
      freezeStatus = freeze.status
    }
    if (freezeStatus === "frozen") {
      for (const key of ["criteria_digest", "oracle_digest", "inputs_digest"] as const) {
        if (!isDigest(freeze[key])) {
          add("error", "malformed-contract", `freeze.${key}`, `freeze.${key} must be a sha256 digest when frozen`)
        }
      }
      if (isDigest(freeze.criteria_digest) && computed.criteria_digest && freeze.criteria_digest !== computed.criteria_digest) {
        add("error", "stale-freeze", "freeze.criteria_digest", "frozen criteria digest does not match the current criteria")
      }
      if (isDigest(freeze.oracle_digest) && computed.oracle_digest && freeze.oracle_digest !== computed.oracle_digest) {
        add("error", "oracle-changed", "freeze.oracle_digest", "frozen oracle digests/provenance do not match the current oracle")
      }
      if (isDigest(freeze.inputs_digest) && computed.inputs_digest && freeze.inputs_digest !== computed.inputs_digest) {
        add("error", "inputs-changed", "freeze.inputs_digest", "frozen inputs digest does not match the current inputs")
      }
    } else if (freezeStatus === "not_required" && mode === "confirmatory") {
      add("error", "missing-freeze", "freeze.status", "confirmatory experiments require freeze.status frozen")
    }
  }

  // --- budget -------------------------------------------------------------
  if (!isObject(contract.budget)) {
    add("error", "malformed-contract", "budget", "budget must be an object")
  } else {
    const budget = contract.budget
    checkKeys(budget, BUDGET_KEYS, "budget", add)
    if (!nonEmpty(budget.limit)) {
      add("error", "malformed-contract", "budget.limit", "budget.limit must be a non-empty string")
    }
    if (!nonEmpty(budget.stop_rule)) {
      add("error", "malformed-contract", "budget.stop_rule", "budget.stop_rule must be a non-empty string")
    }
  }

  // --- outcome ------------------------------------------------------------
  if (!isObject(contract.outcome)) {
    add("error", "malformed-contract", "outcome", "outcome must be an object")
  } else {
    const outcome = contract.outcome
    checkKeys(outcome, OUTCOME_KEYS, "outcome", add)
    if (!isOneOf(OUTCOMES, outcome.classification)) {
      add("error", "malformed-contract", "outcome.classification", `outcome.classification must be one of ${OUTCOMES.join(", ")}`)
    } else {
      outcomeClass = outcome.classification
    }
    if (!nonEmpty(outcome.rationale)) {
      add("error", "malformed-contract", "outcome.rationale", "outcome.rationale must be a non-empty string")
    }
    if (outcome.judgment_required !== undefined) {
      const items = stringList(outcome.judgment_required, "outcome.judgment_required", true, add)
      judgmentRequired.push(...items)
    }
    if (outcome.unknown !== undefined) {
      const items = stringList(outcome.unknown, "outcome.unknown", true, add)
      unknownItems.push(...items)
    }
    if (outcome.invalid_reason !== undefined && outcome.invalid_reason !== null && typeof outcome.invalid_reason !== "string") {
      add("error", "malformed-contract", "outcome.invalid_reason", "outcome.invalid_reason must be a string or null")
    }
    if (outcomeClass === "invalid" && !nonEmpty(outcome.invalid_reason)) {
      add("error", "missing-invalid-reason", "outcome.invalid_reason", "an invalid outcome requires a non-empty invalid_reason")
    }
  }

  // --- runs ---------------------------------------------------------------
  const parsedRuns: Array<{
    index: number
    id: string
    arm: string
    status: RunStatus
    metrics: Array<{ metric: string; value: unknown }>
    observationCount: number
    artifactCount: number
  }> = []
  if (contract.runs === undefined) {
    add("error", "malformed-contract", "runs", "runs is required")
  } else if (!Array.isArray(contract.runs)) {
    add("error", "malformed-contract", "runs", "runs must be an array")
  } else {
    const runs = contract.runs as unknown[]
    runCount = runs.length
    if (runs.length === 0) {
      add("error", "malformed-contract", "runs", "runs must contain at least one recorded run")
    }
    const runIds = new Set<string>()
    runs.forEach((item, index) => {
      const path = `runs[${index}]`
      if (!isObject(item)) {
        add("error", "malformed-contract", path, `${path} must be an object`)
        return
      }
      checkKeys(item, RUN_KEYS, path, add)
      let id = ""
      if (!nonEmpty(item.id)) {
        add("error", "malformed-contract", `${path}.id`, `${path}.id must be a non-empty string`)
      } else if (runIds.has(item.id)) {
        add("error", "duplicate-id", `${path}.id`, `duplicate run id ${item.id}`)
      } else {
        id = item.id
        runIds.add(id)
      }
      let arm = ""
      if (!nonEmpty(item.arm)) {
        add("error", "malformed-contract", `${path}.arm`, `${path}.arm must be a non-empty string`)
      } else if (armIds.size > 0 && !armIds.has(item.arm)) {
        add("error", "unknown-arm", `${path}.arm`, `run arm ${item.arm} is not declared in arms`)
      } else if (armIds.size > 0) {
        arm = item.arm
      }
      let status: RunStatus | null = null
      if (!isOneOf(RUN_STATUSES, item.status)) {
        add("error", "malformed-contract", `${path}.status`, `${path}.status must be one of ${RUN_STATUSES.join(", ")}`)
      } else {
        status = item.status
      }
      for (const field of ["command", "identity", "environment"] as const) {
        if (!nonEmpty(item[field])) {
          add("error", "malformed-contract", `${path}.${field}`, `${path}.${field} must be a non-empty string`)
        }
      }
      if (!(item.exit_code === null || Number.isInteger(item.exit_code))) {
        add("error", "malformed-contract", `${path}.exit_code`, `${path}.exit_code must be an integer or null`)
      } else if (status === "completed" && item.exit_code !== 0) {
        add("error", "exit-inconsistent", `${path}.exit_code`, "a completed run must record exit_code 0")
      } else if (status === "failed" && item.exit_code === 0) {
        add("error", "exit-inconsistent", `${path}.exit_code`, "a failed run must not record exit_code 0")
      }
      if (status === "completed") completedRunCount++

      const observations: Array<{ metric: string; value: unknown }> = []
      if (!Array.isArray(item.observations)) {
        add("error", "malformed-contract", `${path}.observations`, `${path}.observations must be an array`)
      } else {
        ;(item.observations as unknown[]).forEach((observation, obsIndex) => {
          const obsPath = `${path}.observations[${obsIndex}]`
          if (!isObject(observation)) {
            add("error", "malformed-contract", obsPath, `${obsPath} must be an object`)
            return
          }
          checkKeys(observation, OBSERVATION_KEYS, obsPath, add)
          if (!nonEmpty(observation.metric)) {
            add("error", "malformed-contract", `${obsPath}.metric`, `${obsPath}.metric must be a non-empty string`)
          }
          const value = observation.value
          const validValue =
            value === null ||
            typeof value === "string" ||
            typeof value === "boolean" ||
            isFiniteNumber(value)
          if (!validValue) {
            add("error", "malformed-contract", `${obsPath}.value`, `${obsPath}.value must be a number, string, boolean or null`)
          }
          if (nonEmpty(observation.metric) && validValue) {
            observations.push({ metric: observation.metric, value })
          }
        })
      }

      if (!Array.isArray(item.artifacts)) {
        add("error", "malformed-contract", `${path}.artifacts`, `${path}.artifacts must be an array`)
      } else {
        ;(item.artifacts as unknown[]).forEach((artifact, artIndex) => {
          const artPath = `${path}.artifacts[${artIndex}]`
          if (!isObject(artifact)) {
            add("error", "malformed-contract", artPath, `${artPath} must be an object`)
            return
          }
          checkKeys(artifact, ARTIFACT_KEYS, artPath, add)
          if (!nonEmpty(artifact.ref)) {
            add("error", "malformed-contract", `${artPath}.ref`, `${artPath}.ref must be a non-empty string`)
          }
          if (!isDigest(artifact.digest)) {
            add("error", "malformed-contract", `${artPath}.digest`, `${artPath}.digest must be a sha256 digest`)
          }
        })
      }

      if (!isObject(item.cost)) {
        add("error", "malformed-contract", `${path}.cost`, `${path}.cost must be an object`)
      } else {
        const cost = item.cost
        checkKeys(cost, COST_KEYS, `${path}.cost`, add)
        const amount = cost.amount
        const currency = cost.currency
        const amountOk = amount === null || (isFiniteNumber(amount) && amount >= 0)
        const currencyOk = currency === null || nonEmpty(currency)
        if (!amountOk) {
          add("error", "malformed-contract", `${path}.cost.amount`, "cost.amount must be a non-negative number or null (unknown)")
        }
        if (!currencyOk) {
          add("error", "malformed-contract", `${path}.cost.currency`, "cost.currency must be a non-empty string or null (unknown)")
        }
        if ((amount === null) !== (currency === null)) {
          add(
            "error",
            "malformed-contract",
            `${path}.cost`,
            "cost.amount and cost.currency must both be recorded or both be null for unknown",
          )
        }
      }

      if (id && status) {
        parsedRuns.push({
          index,
          id,
          arm,
          status,
          metrics: observations,
          observationCount: Array.isArray(item.observations) ? (item.observations as unknown[]).length : 0,
          artifactCount: Array.isArray(item.artifacts) ? (item.artifacts as unknown[]).length : 0,
        })
      }
    })
  }

  // --- amendments ---------------------------------------------------------
  if (contract.amendments === undefined) {
    add("error", "malformed-contract", "amendments", "amendments is required (use [] when none)")
  } else if (!Array.isArray(contract.amendments)) {
    add("error", "malformed-contract", "amendments", "amendments must be an array")
  } else {
    const amendmentIds = new Set<string>()
    ;(contract.amendments as unknown[]).forEach((item, index) => {
      const path = `amendments[${index}]`
      if (!isObject(item)) {
        add("error", "malformed-contract", path, `${path} must be an object`)
        return
      }
      checkKeys(item, AMENDMENT_KEYS, path, add)
      if (!nonEmpty(item.id)) {
        add("error", "malformed-contract", `${path}.id`, `${path}.id must be a non-empty string`)
      } else if (amendmentIds.has(item.id)) {
        add("error", "duplicate-id", `${path}.id`, `duplicate amendment id ${item.id}`)
      } else {
        amendmentIds.add(item.id)
      }
      if (!isOneOf(AMENDMENT_KINDS, item.kind)) {
        add("error", "malformed-contract", `${path}.kind`, `${path}.kind must be one of ${AMENDMENT_KINDS.join(", ")}`)
      }
      if (!isOneOf(AMENDMENT_TARGETS, item.target)) {
        add("error", "malformed-contract", `${path}.target`, `${path}.target must be one of ${AMENDMENT_TARGETS.join(", ")}`)
      }
      if (!nonEmpty(item.reason)) {
        add("error", "malformed-contract", `${path}.reason`, `${path}.reason must be a non-empty string`)
      }
      for (const field of ["before_digest", "after_digest"] as const) {
        if (!isDigest(item[field])) {
          add("error", "malformed-contract", `${path}.${field}`, `${path}.${field} must be a sha256 digest`)
        }
      }
      if (item.kind === "post-hoc") {
        if (mode === "confirmatory") {
          if (item.target === "criteria") {
            add("error", "post-hoc-threshold", `${path}.kind`, "a confirmatory experiment cannot change its threshold post-hoc")
          } else if (item.target === "oracle") {
            add("error", "post-hoc-oracle", `${path}.kind`, "a confirmatory experiment cannot change its oracle post-hoc")
          } else {
            add("error", "post-hoc-amendment", `${path}.kind`, "a confirmatory experiment cannot apply a post-hoc amendment")
          }
        } else {
          add("info", "post-hoc-recorded", `${path}.kind`, `post-hoc ${String(item.target)} amendment recorded as non-confirmatory`)
        }
      }
    })
  }

  // --- limitations / uncertainty / disposition ---------------------------
  stringList(contract.limitations, "limitations", true, add)
  if (!isObject(contract.uncertainty)) {
    add("error", "malformed-contract", "uncertainty", "uncertainty must be an object")
  } else {
    const uncertainty = contract.uncertainty
    checkKeys(uncertainty, UNCERTAINTY_KEYS, "uncertainty", add)
    if (uncertainty.status !== "reported" && uncertainty.status !== "unknown") {
      add("error", "malformed-contract", "uncertainty.status", "uncertainty.status must be reported or unknown")
    }
    if (typeof uncertainty.detail !== "string") {
      add("error", "malformed-contract", "uncertainty.detail", "uncertainty.detail must be a string")
    } else if (uncertainty.status === "reported" && !nonEmpty(uncertainty.detail)) {
      add("error", "malformed-contract", "uncertainty.detail", "reported uncertainty requires a non-empty detail")
    }
  }
  if (!isObject(contract.disposition)) {
    add("error", "malformed-contract", "disposition", "disposition must be an object")
  } else {
    const disposition = contract.disposition
    checkKeys(disposition, DISPOSITION_KEYS, "disposition", add)
    if (!isOneOf(DISPOSITIONS, disposition.decision)) {
      add("error", "malformed-contract", "disposition.decision", `disposition.decision must be one of ${DISPOSITIONS.join(", ")}`)
    }
    if (!nonEmpty(disposition.rationale)) {
      add("error", "malformed-contract", "disposition.rationale", "disposition.rationale must be a non-empty string")
    }
    if (disposition.authority !== null && !nonEmpty(disposition.authority)) {
      add("error", "malformed-contract", "disposition.authority", "disposition.authority must be a non-empty string or null")
    }
    if (disposition.decision === "promote" && !nonEmpty(disposition.authority)) {
      add("error", "missing-authority", "disposition.authority", "promotion requires explicit recorded authority")
    }
  }

  // --- outcome consistency against recorded runs --------------------------
  if (outcomeClass && parsedRuns.length > 0) {
    const claimed = outcomeClass === "supported" || outcomeClass === "rejected"
    if (claimed && mode !== null && mode !== "confirmatory") {
      add(
        "warning",
        "non-confirmatory-claim",
        "outcome.classification",
        `a ${mode} experiment outcome is not confirmatory evidence`,
      )
    }
    if (criteriaRecord) {
      const metric = nonEmpty(criteriaRecord.metric) ? criteriaRecord.metric : null
      for (const run of parsedRuns) {
        if (run.status === "missing" || run.status === "aborted" || run.status === "failed") {
          const code =
            run.status === "missing" ? "missing-run" : run.status === "aborted" ? "aborted-run" : "failed-run"
          const severity: Severity = claimed ? "error" : outcomeClass === "inconclusive" ? "warning" : "info"
          add(
            severity,
            code,
            `runs[${run.index}].status`,
            `run ${run.id} is ${run.status}; it cannot count as completed evidence`,
          )
        }
        if (run.status !== "completed") continue
        const emptyEvidence = run.observationCount === 0 || run.artifactCount === 0
        const missingMetric =
          metric !== null && !run.metrics.some((entry) => entry.metric === metric)
        if (claimed) {
          if (emptyEvidence || missingMetric) {
            add(
              "error",
              "fabricated-evidence",
              `runs[${run.index}]`,
              `completed run ${run.id} lacks the recorded observations/artifacts needed to support a claimed outcome`,
            )
          }
          if (metric !== null) {
            const candidateRun = armRoles.get(run.arm) === "candidate"
            if (candidateRun) {
              const entry = run.metrics.find((item) => item.metric === metric)
              if (entry && entry.value === null) {
                add(
                  "error",
                  "unknown-not-pass",
                  `runs[${run.index}].observations`,
                  `run ${run.id} has an unknown (null) value for ${metric}; unknown cannot support a pass`,
                )
              }
            }
          }
        } else {
          if (run.observationCount === 0) {
            add("warning", "missing-observations", `runs[${run.index}].observations`, `completed run ${run.id} has no observations`)
          }
          if (run.artifactCount === 0) {
            add("warning", "missing-artifacts", `runs[${run.index}].artifacts`, `completed run ${run.id} has no artifacts`)
          }
        }
      }
      if (claimed && mode !== null && mode !== "lightweight") {
        for (const arm of armRecords) {
          if (arm.role !== "baseline" && arm.role !== "candidate") continue
          if (!arm.id) continue
          const runsForArm = parsedRuns.filter((run) => run.arm === arm.id)
          if (runsForArm.length === 0) {
            add("error", "missing-run", "arms", `arm ${arm.id} has no recorded run`)
          }
        }
      }
    }
  }

  return finalize(findings, {
    id: contractId,
    mode,
    outcome: outcomeClass,
    judgmentRequired,
    unknownItems,
    runCount,
    completedRunCount,
    computed,
  })
}

function finalize(
  findings: Finding[],
  data: {
    id: string | null
    mode: ExperimentMode | null
    outcome: OutcomeClass | null
    judgmentRequired: string[]
    unknownItems: string[]
    runCount: number
    completedRunCount: number
    computed: ComputedDigests
  },
): ValidationResult {
  const sorted = [...findings].sort((a, b) => {
    const left = `${a.path}\u0000${a.code}\u0000${a.severity}\u0000${a.message}`
    const right = `${b.path}\u0000${b.code}\u0000${b.severity}\u0000${b.message}`
    return left < right ? -1 : left > right ? 1 : 0
  })
  const errors = sorted.filter((finding) => finding.severity === "error").length
  const warnings = sorted.filter((finding) => finding.severity === "warning").length
  const info = sorted.filter((finding) => finding.severity === "info").length
  return {
    ok: errors === 0,
    schema_version: SCHEMA_VERSION,
    producer: { name: PRODUCER.name, version: PRODUCER.version },
    id: data.id,
    mode: data.mode,
    outcome: data.outcome,
    judgment_required: [...data.judgmentRequired],
    unknown: [...data.unknownItems],
    findings: sorted,
    summary: {
      errors,
      warnings,
      info,
      runs: data.runCount,
      completed_runs: data.completedRunCount,
    },
    computed: data.computed,
    scientific_validity: "not_assessed",
  }
}

export function renderExperimentContract(result: ValidationResult): string {
  if (!isObject(result) || result.schema_version !== SCHEMA_VERSION) {
    throw new Error("renderExperimentContract requires a versioned experiment contract result")
  }
  const lines: string[] = []
  lines.push(`experiment-contract ${result.schema_version}`)
  lines.push(`id: ${result.id ?? "unknown"}`)
  lines.push(`mode: ${result.mode ?? "unknown"}`)
  lines.push(`outcome: ${result.outcome ?? "unknown"}`)
  lines.push(`scientific_validity: ${result.scientific_validity}`)
  lines.push(`ok: ${result.ok}`)
  lines.push(
    `findings: ${result.summary.errors} errors, ${result.summary.warnings} warnings, ${result.summary.info} info`,
  )
  lines.push(`runs: ${result.summary.completed_runs}/${result.summary.runs} completed`)
  lines.push(`judgment_required: ${result.judgment_required.length ? result.judgment_required.join("; ") : "none"}`)
  lines.push(`unknown: ${result.unknown.length ? result.unknown.join("; ") : "none"}`)
  lines.push("computed:")
  lines.push(`  criteria_digest: ${result.computed.criteria_digest ?? "unknown"}`)
  lines.push(`  oracle_digest: ${result.computed.oracle_digest ?? "unknown"}`)
  lines.push(`  inputs_digest: ${result.computed.inputs_digest ?? "unknown"}`)
  if (result.findings.length) {
    lines.push("findings:")
    for (const finding of result.findings) {
      lines.push(`  ${finding.severity} ${finding.code} ${finding.path || "-"} — ${finding.message}`)
    }
  }
  return `${lines.join("\n")}\n`
}
