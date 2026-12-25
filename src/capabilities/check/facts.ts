// facts.ts — pure bounded check observation/execution facts and named
// predicate outcomes for V2.34.0 `#135` S2 (SPEC-0244).
//
// Strict Node 24 erasable TypeScript and effect-free: this module imports only
// the unchanged evidence contract values/types and the bundle exact-bytes and
// canonical-JSON digests. It performs no filesystem, child-process, network,
// clock, randomness, subject observation, check execution or store/bundle
// write. The five evidence outcomes stay separate and are never mapped or
// conflated here; unknown identity is explicit and never inferred equivalent.

import {
  OUTCOMES,
  type EvidenceOutcome,
} from "../evidence/contract.ts"
import type { EvidenceBasis } from "../evidence/contract.ts"
import { canonicalJsonDigestOf, exactBytesDigestOf } from "../evidence/bundle.ts"

const RAW_ORACLE_KINDS: readonly ["exit_codes"] = ["exit_codes"]
export const ORACLE_KINDS = Object.freeze(RAW_ORACLE_KINDS)

const RAW_DEFAULT_ACCEPTED_EXIT_CODES: readonly number[] = [0]
export const DEFAULT_ACCEPTED_EXIT_CODES = Object.freeze(RAW_DEFAULT_ACCEPTED_EXIT_CODES)

const RAW_ISOLATION_POLICIES: readonly ["none", "required"] = ["none", "required"]
export const ISOLATION_POLICIES = Object.freeze(RAW_ISOLATION_POLICIES)

const RAW_ENVIRONMENT_MODES: readonly ["inherit", "allowlist"] = ["inherit", "allowlist"]
export const ENVIRONMENT_MODES = Object.freeze(RAW_ENVIRONMENT_MODES)

export const ISOLATED_WORKSPACE_AVAILABILITY = "unavailable"

const RAW_NOT_EXECUTED_REASONS: readonly [
  "approval_required_not_granted",
  "isolation_unavailable",
  "descriptor_input_missing",
  "descriptor_input_unreadable",
  "descriptor_input_unverified",
] = [
  "approval_required_not_granted",
  "isolation_unavailable",
  "descriptor_input_missing",
  "descriptor_input_unreadable",
  "descriptor_input_unverified",
]
export const NOT_EXECUTED_REASONS = Object.freeze(RAW_NOT_EXECUTED_REASONS)

const RAW_S2_REUSE_REJECTION_REASONS: readonly [
  "evidence_basis_not_accepted",
  "receipt_identity_mismatch",
  "reuse_blocked_identity_unknown",
] = [
  "evidence_basis_not_accepted",
  "receipt_identity_mismatch",
  "reuse_blocked_identity_unknown",
]
export const S2_REUSE_REJECTION_REASONS = Object.freeze(RAW_S2_REUSE_REJECTION_REASONS)

export const PREDICATE_OUTCOMES = OUTCOMES

export type OracleDeclaration = {
  readonly kind: "exit_codes"
  readonly accepted_exit_codes: readonly number[]
}

export type EnvironmentMode = (typeof ENVIRONMENT_MODES)[number]

export type EnvironmentIdentity = {
  readonly mode: EnvironmentMode
  readonly count: number
  readonly digest: string
}

export type ToolIdentity = {
  readonly command: string
  readonly resolved_path: string | null
  readonly digest: string
}

export type InputIdentityEntry = {
  readonly path: string
  readonly digest: string
  readonly bytes: number
}

export type InputIdentity = {
  readonly declared: boolean
  readonly entries: readonly InputIdentityEntry[]
  readonly digest: string | null
}

export type ArtifactReference = {
  readonly ref: string
  readonly digest: string
  readonly bytes: number
}

export type ExecutionFact = {
  readonly check_id: string
  readonly outcome: EvidenceOutcome
  readonly message: string
  readonly exit_status: number | null
  readonly oracle: OracleDeclaration
  readonly oracle_assertions: string
  readonly scoring_policy: "exit-status"
  readonly evidence_basis: "execution"
  readonly isolation: "none"
  readonly environment: EnvironmentIdentity
  readonly tool: ToolIdentity
  readonly dependency: InputIdentity
  readonly inputs: InputIdentity
  readonly stdout: ArtifactReference
  readonly stderr: ArtifactReference
  readonly fact_digest: string
}

export type ExecutionFactInput = {
  readonly check_id: string
  readonly outcome: EvidenceOutcome
  readonly message: string
  readonly exit_status: number | null
  readonly oracle?: OracleDeclaration
  readonly environment: EnvironmentIdentity
  readonly tool: ToolIdentity
  readonly dependency: InputIdentity
  readonly inputs: InputIdentity
  readonly stdout: string
  readonly stderr: string
}

export type ReceiptIdentityInput = {
  readonly ref: string
  readonly digest: string
}

export type ReceiptCompatibilityReason = {
  readonly code: string
  readonly field: string | null
}

export type ReceiptCompatibilityInput = {
  readonly receipt: unknown
  readonly descriptor: {
    readonly id: string
    readonly accepted_bases?: readonly EvidenceBasis[]
  }
  readonly expected: {
    readonly oracle: OracleDeclaration
    readonly environment: EnvironmentIdentity
    readonly tool: ToolIdentity
    readonly dependency: InputIdentity
    readonly inputs: InputIdentity
    readonly base_inputs?: readonly ReceiptIdentityInput[]
  }
}

export type ReceiptCompatibilityResult = {
  readonly compatible: boolean
  readonly reasons: readonly ReceiptCompatibilityReason[]
}

export type ReceiptIdentityInputsInput = {
  readonly check_id: string
  readonly oracle: OracleDeclaration
  readonly environment: EnvironmentIdentity
  readonly tool: ToolIdentity
  readonly dependency: InputIdentity
  readonly inputs: InputIdentity
}

export type ExitOracleResult = {
  readonly outcome: EvidenceOutcome
  readonly message: string
  readonly exit: number | null
}

const DIGEST_PATTERN = /^sha256:[a-f0-9]{64}$/
const ORACLE_KIND_SET = new Set<string>(ORACLE_KINDS)
const ENVIRONMENT_MODE_SET = new Set<string>(ENVIRONMENT_MODES)

export const UNDECLARED_INPUT_IDENTITY: InputIdentity = deepFreeze<InputIdentity>({
  declared: false,
  entries: [],
  digest: null,
})

export const DEFAULT_ORACLE: OracleDeclaration = deepFreeze<OracleDeclaration>({
  kind: "exit_codes",
  accepted_exit_codes: [...RAW_DEFAULT_ACCEPTED_EXIT_CODES],
})

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0
}

function isDigestString(value: unknown): value is string {
  return typeof value === "string" && DIGEST_PATTERN.test(value)
}

function compareCodeUnits(left: string, right: string): number {
  if (left < right) return -1
  if (left > right) return 1
  return 0
}

function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null) {
    for (const key of Object.keys(value)) {
      deepFreeze(Reflect.get(value, key))
    }
    Object.freeze(value)
  }
  return value
}

function fail(message: string): never {
  throw new Error(message)
}

export function normalizeOracle(value?: unknown): OracleDeclaration {
  if (value === undefined) return DEFAULT_ORACLE
  if (!isRecord(value)) fail("oracle must be a plain object")
  const keys = Object.keys(value)
  if (
    keys.length !== 2 ||
    !Object.prototype.hasOwnProperty.call(value, "kind") ||
    !Object.prototype.hasOwnProperty.call(value, "accepted_exit_codes")
  ) {
    fail("oracle must have exactly keys kind and accepted_exit_codes")
  }
  const kind = value.kind
  if (typeof kind !== "string" || !ORACLE_KIND_SET.has(kind) || kind !== "exit_codes") {
    fail("oracle kind must be exit_codes")
  }
  const rawCodes = value.accepted_exit_codes
  if (!Array.isArray(rawCodes) || rawCodes.length === 0) {
    fail("oracle accepted_exit_codes must be a non-empty array of integers 0..255")
  }
  const codes: number[] = []
  const seen = new Set<number>()
  for (const item of rawCodes) {
    if (typeof item !== "number" || !Number.isInteger(item) || item < 0 || item > 255) {
      fail("oracle accepted_exit_codes must be integers 0..255")
    }
    if (seen.has(item)) fail("oracle accepted_exit_codes must be unique")
    seen.add(item)
    codes.push(item)
  }
  codes.sort((left, right) => left - right)
  return deepFreeze({ kind: "exit_codes", accepted_exit_codes: codes })
}

export function formatOracleAssertions(oracle: OracleDeclaration): string {
  const normalized = normalizeOracle(oracle)
  if (
    normalized.accepted_exit_codes.length === 1 &&
    normalized.accepted_exit_codes[0] === 0
  ) {
    return "exit==0"
  }
  return `exit in [${normalized.accepted_exit_codes.join(",")}]`
}

export function evaluateExitOracle(
  result: ExitOracleResult,
  oracle: OracleDeclaration,
): ExitOracleResult {
  const normalized = normalizeOracle(oracle)
  if (
    result.outcome === "error" ||
    result.outcome === "unknown" ||
    result.outcome === "not_applicable"
  ) {
    return { outcome: result.outcome, message: result.message, exit: result.exit }
  }
  const exit = result.exit
  if (typeof exit !== "number" || !Number.isInteger(exit)) {
    return { outcome: "error", message: "exit status unavailable", exit: null }
  }
  const accepted = normalized.accepted_exit_codes.includes(exit)
  return {
    outcome: accepted ? "pass" : "fail",
    message: `exit ${exit}`,
    exit,
  }
}

export function environmentIdentity(
  mode: EnvironmentMode,
  entries: ReadonlyArray<readonly [string, string]>,
): EnvironmentIdentity {
  if (typeof mode !== "string" || !ENVIRONMENT_MODE_SET.has(mode)) {
    fail(`environment mode must be one of ${ENVIRONMENT_MODES.join(", ")}`)
  }
  if (!Array.isArray(entries)) fail("environment entries must be an array")
  const seen = new Set<string>()
  const normalizedEntries: Array<readonly [string, string]> = []
  for (const item of entries) {
    if (!Array.isArray(item) || item.length !== 2) {
      fail("environment entries must be [name, value] pairs")
    }
    const name = item[0]
    const value = item[1]
    if (!isNonEmptyString(name)) fail("environment variable names must be non-empty")
    if (typeof value !== "string") fail("environment variable values must be strings")
    if (name.includes("\0") || name.includes("=")) {
      fail("environment variable names must be valid environment names")
    }
    if (seen.has(name)) fail("environment variable names must be unique")
    seen.add(name)
    normalizedEntries.push([name, value])
  }
  normalizedEntries.sort((left, right) => compareCodeUnits(left[0], right[0]))
  const variables = normalizedEntries.map(([name, value]): readonly [string, string] => [name, value])
  const digest = canonicalJsonDigestOf({
    domain: "check-environment",
    mode,
    variables,
  })
  return deepFreeze({ mode, count: variables.length, digest })
}

export function toolIdentity(
  command: string,
  resolved_path: string | null,
): ToolIdentity {
  if (!isNonEmptyString(command)) fail("tool command must be a non-empty string")
  if (resolved_path !== null && !isNonEmptyString(resolved_path)) {
    fail("tool resolved_path must be null or a non-empty string")
  }
  const digest = canonicalJsonDigestOf({
    domain: "check-tool",
    command,
    resolved_path,
  })
  return deepFreeze({ command, resolved_path, digest })
}

function isValidRelativePath(value: unknown): value is string {
  if (!isNonEmptyString(value)) return false
  if (value.includes("\0")) return false
  if (value.startsWith("/") || value.startsWith("\\")) return false
  if (/^[A-Za-z]:[\\/]/.test(value)) return false
  if (value === ".") return false
  const segments = value.split("/")
  return !segments.includes("..")
}

function readInputEntries(value: unknown, label: string): InputIdentityEntry[] {
  if (!Array.isArray(value)) fail(`${label} entries must be an array`)
  const seen = new Set<string>()
  const entries: InputIdentityEntry[] = []
  for (const item of value) {
    if (!isRecord(item)) fail(`${label} entries must be objects`)
    const path = item.path
    const digest = item.digest
    const bytes = item.bytes
    if (!isValidRelativePath(path)) {
      fail(`${label} entries must have non-empty relative paths`)
    }
    if (!isDigestString(digest)) {
      fail(`${label} entries must have sha256 digests`)
    }
    if (typeof bytes !== "number" || !Number.isInteger(bytes) || bytes < 0) {
      fail(`${label} entries must have non-negative integer byte counts`)
    }
    if (seen.has(path)) fail(`${label} entries must have unique paths`)
    seen.add(path)
    entries.push({ path, digest, bytes })
  }
  return entries
}

export function inputIdentity(
  entries: ReadonlyArray<InputIdentityEntry>,
): InputIdentity {
  const normalized = readInputEntries(entries, "input identity")
  normalized.sort((left, right) => compareCodeUnits(left.path, right.path))
  const digest = canonicalJsonDigestOf({
    domain: "check-inputs",
    entries: normalized,
  })
  return deepFreeze({ declared: true, entries: normalized, digest })
}

export function artifactReference(
  ref: string,
  content: string,
): ArtifactReference {
  if (!isNonEmptyString(ref)) fail("artifact reference ref must be non-empty")
  if (typeof content !== "string") fail("artifact reference content must be a string")
  return deepFreeze({
    ref,
    digest: exactBytesDigestOf(content),
    bytes: Buffer.byteLength(content, "utf8"),
  })
}

function readEnvironmentIdentity(value: unknown, label: string): EnvironmentIdentity {
  if (!isRecord(value)) fail(`${label} environment identity must be an object`)
  const mode = value.mode
  const count = value.count
  const digest = value.digest
  if (typeof mode !== "string" || !ENVIRONMENT_MODE_SET.has(mode)) {
    fail(`${label} environment identity mode is invalid`)
  }
  if (typeof count !== "number" || !Number.isInteger(count) || count < 0) {
    fail(`${label} environment identity count must be a non-negative integer`)
  }
  if (!isDigestString(digest)) fail(`${label} environment identity digest must be sha256`)
  if (mode !== "inherit" && mode !== "allowlist") {
    fail(`${label} environment identity mode is invalid`)
  }
  return { mode, count, digest }
}

function readToolIdentity(value: unknown, label: string): ToolIdentity {
  if (!isRecord(value)) fail(`${label} tool identity must be an object`)
  const command = value.command
  const resolvedPath = value.resolved_path
  const digest = value.digest
  if (!isNonEmptyString(command)) fail(`${label} tool identity command must be non-empty`)
  if (resolvedPath !== null && !isNonEmptyString(resolvedPath)) {
    fail(`${label} tool identity resolved_path must be null or a non-empty string`)
  }
  if (!isDigestString(digest)) fail(`${label} tool identity digest must be sha256`)
  return { command, resolved_path: resolvedPath, digest }
}

function readInputIdentity(value: unknown, label: string): InputIdentity {
  if (!isRecord(value)) fail(`${label} input identity must be an object`)
  const declared = value.declared
  if (typeof declared !== "boolean") fail(`${label} input identity declared must be boolean`)
  const entries = readInputEntries(value.entries, `${label} input identity`)
  let digest: string | null
  if (declared) {
    if (!isDigestString(value.digest)) {
      fail(`${label} declared input identity digest must be sha256`)
    }
    digest = value.digest
  } else {
    if (value.digest !== null) {
      fail(`${label} undeclared input identity digest must be null`)
    }
    if (entries.length > 0) {
      fail(`${label} undeclared input identity must have no entries`)
    }
    digest = null
  }
  return { declared, entries, digest }
}

export function receiptIdentityInputs(
  input: ReceiptIdentityInputsInput,
): ReadonlyArray<ReceiptIdentityInput> {
  if (!isRecord(input)) fail("receipt identity inputs input must be an object")
  const checkId = input.check_id
  if (!isNonEmptyString(checkId)) fail("receipt identity inputs check_id must be non-empty")
  const oracle = normalizeOracle(input.oracle)
  const environment = readEnvironmentIdentity(input.environment, "receipt identity")
  const tool = readToolIdentity(input.tool, "receipt identity")
  const dependency = readInputIdentity(input.dependency, "receipt identity")
  const inputs = readInputIdentity(input.inputs, "receipt identity")
  const refs: ReceiptIdentityInput[] = [
    {
      ref: `oracle:${checkId}`,
      digest: canonicalJsonDigestOf({ domain: "check-oracle", oracle }),
    },
    {
      ref: `isolation:${checkId}`,
      digest: canonicalJsonDigestOf({ domain: "check-isolation", isolation: "none" }),
    },
    { ref: `tool:${checkId}`, digest: tool.digest },
    { ref: `environment:${checkId}`, digest: environment.digest },
  ]
  if (dependency.declared) {
    refs.push({ ref: `dependency:${checkId}`, digest: dependency.digest ?? "" })
  }
  if (inputs.declared) {
    refs.push({ ref: `inputs:${checkId}`, digest: inputs.digest ?? "" })
  }
  return Object.freeze(refs.map((entry) => Object.freeze(entry)))
}

export function createExecutionFact(input: ExecutionFactInput): ExecutionFact {
  if (!isRecord(input)) fail("execution fact input must be an object")
  const checkId = input.check_id
  if (!isNonEmptyString(checkId)) fail("execution fact check_id must be non-empty")
  const outcome = input.outcome
  if (!PREDICATE_OUTCOMES.some((value) => value === outcome)) {
    fail(`execution fact outcome must be one of ${OUTCOMES.join(", ")}`)
  }
  const message = input.message
  if (typeof message !== "string") fail("execution fact message must be a string")
  const exitStatus = input.exit_status
  if (exitStatus !== null && (typeof exitStatus !== "number" || !Number.isInteger(exitStatus))) {
    fail("execution fact exit_status must be an integer or null")
  }
  const stdout = input.stdout
  const stderr = input.stderr
  if (typeof stdout !== "string") fail("execution fact stdout must be a string")
  if (typeof stderr !== "string") fail("execution fact stderr must be a string")
  const oracle =
    input.oracle === undefined ? DEFAULT_ORACLE : normalizeOracle(input.oracle)
  const environment = readEnvironmentIdentity(input.environment, "execution fact")
  const tool = readToolIdentity(input.tool, "execution fact")
  const dependency = readInputIdentity(input.dependency, "execution fact")
  const inputs = readInputIdentity(input.inputs, "execution fact")
  const base: Omit<ExecutionFact, "fact_digest"> = {
    check_id: checkId,
    outcome,
    message,
    exit_status: exitStatus,
    oracle,
    oracle_assertions: formatOracleAssertions(oracle),
    scoring_policy: "exit-status",
    evidence_basis: "execution",
    isolation: "none",
    environment,
    tool,
    dependency,
    inputs,
    stdout: artifactReference(`stdout:${checkId}`, stdout),
    stderr: artifactReference(`stderr:${checkId}`, stderr),
  }
  const factDigest = canonicalJsonDigestOf({
    domain: "check-execution-fact",
    fact: base,
  })
  const fact: ExecutionFact = {
    ...base,
    fact_digest: factDigest,
  }
  return deepFreeze(fact)
}

function readReceiptInputs(value: unknown): Map<string, string[]> {
  const map = new Map<string, string[]>()
  if (!Array.isArray(value)) return map
  for (const item of value) {
    if (!isRecord(item)) continue
    const ref = item.ref
    const digest = item.digest
    if (!isNonEmptyString(ref) || typeof digest !== "string") continue
    const existing = map.get(ref)
    if (existing === undefined) map.set(ref, [digest])
    else existing.push(digest)
  }
  return map
}

function sortCompatibilityReasons(
  reasons: ReceiptCompatibilityReason[],
): ReceiptCompatibilityReason[] {
  return [...reasons].sort(
    (left, right) =>
      compareCodeUnits(left.code, right.code) ||
      compareCodeUnits(left.field ?? "", right.field ?? ""),
  )
}

export function receiptCompatibility(
  input: ReceiptCompatibilityInput,
): ReceiptCompatibilityResult {
  if (!isRecord(input)) fail("receipt compatibility input must be an object")
  const receipt = input.receipt
  if (!isRecord(receipt)) {
    return deepFreeze({
      compatible: false,
      reasons: [{ code: "receipt_identity_mismatch", field: null }],
    })
  }
  const descriptor = input.descriptor
  if (!isRecord(descriptor)) fail("receipt compatibility descriptor must be an object")
  const descriptorId = descriptor.id
  if (!isNonEmptyString(descriptorId)) {
    fail("receipt compatibility descriptor id must be non-empty")
  }
  const expected = input.expected
  if (!isRecord(expected)) fail("receipt compatibility expected must be an object")
  const oracle = normalizeOracle(expected.oracle)
  const environment = readEnvironmentIdentity(expected.environment, "receipt compatibility expected")
  const tool = readToolIdentity(expected.tool, "receipt compatibility expected")
  const dependency = readInputIdentity(expected.dependency, "receipt compatibility expected")
  const inputs = readInputIdentity(expected.inputs, "receipt compatibility expected")
  const reasons: ReceiptCompatibilityReason[] = []

  const acceptedBases = descriptor.accepted_bases
  if (
    Array.isArray(acceptedBases) &&
    acceptedBases.length > 0 &&
    !acceptedBases.some((basis) => basis === receipt.evidence_basis)
  ) {
    reasons.push({ code: "evidence_basis_not_accepted", field: "evidence_basis" })
  }

  const executionIdentity = isRecord(receipt.execution_identity)
    ? receipt.execution_identity
    : {}
  const gradingIdentity = isRecord(receipt.grading_identity)
    ? receipt.grading_identity
    : {}

  if (
    tool.resolved_path === null ||
    executionIdentity.environment === "unknown" ||
    executionIdentity.isolation === "unknown"
  ) {
    reasons.push({ code: "reuse_blocked_identity_unknown", field: "execution_identity" })
  }
  if (executionIdentity.environment !== environment.digest) {
    reasons.push({
      code: "receipt_identity_mismatch",
      field: "execution_identity.environment",
    })
  }
  if (executionIdentity.isolation !== "none") {
    reasons.push({
      code: "receipt_identity_mismatch",
      field: "execution_identity.isolation",
    })
  }
  if (gradingIdentity.oracle_assertions !== formatOracleAssertions(oracle)) {
    reasons.push({
      code: "receipt_identity_mismatch",
      field: "grading_identity.oracle_assertions",
    })
  }
  if (gradingIdentity.scoring_policy !== "exit-status") {
    reasons.push({
      code: "receipt_identity_mismatch",
      field: "grading_identity.scoring_policy",
    })
  }

  const receiptInputs = readReceiptInputs(receipt.inputs)
  const expectedInputs: ReceiptIdentityInput[] = [
    ...(expected.base_inputs ?? []),
    ...receiptIdentityInputs({
      check_id: descriptorId,
      oracle,
      environment,
      tool,
      dependency,
      inputs,
    }),
  ]
  for (const expectedInput of expectedInputs) {
    const found = receiptInputs.get(expectedInput.ref)
    if (found === undefined) {
      reasons.push({ code: "missing_input", field: expectedInput.ref })
    } else if (!found.some((digest) => digest === expectedInput.digest)) {
      reasons.push({ code: "mismatched_input", field: expectedInput.ref })
    }
  }

  const sortedReasons = sortCompatibilityReasons(reasons)
  return deepFreeze({
    compatible: sortedReasons.length === 0,
    reasons: sortedReasons,
  })
}
