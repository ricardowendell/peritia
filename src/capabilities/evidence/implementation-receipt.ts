// implementation-receipt.ts — pure implementation receipt/closeout projection
// (SPEC-0145 / #39B, extracted by SPEC-0201).
//
// Binds the SPEC-0144 implementation contract to observed implementation
// evidence: spec/prompt/contract/subject digests, exact changed files, read
// dependency snapshot, AC/OB dispositions, authorized exceptions, trusted
// evidence receipts, observed runner outcomes and optional TDD chronology.
//
// Strict TypeScript and effect-free apart from deterministic node:crypto
// hashing of caller-supplied data. No filesystem, child-process, network,
// wall-clock, randomness, model or skill access. Markdown/REASONS and the prompt
// remain authoritative; the projection is optional/advisory and the TDD
// chronology is evidence only, never a quality claim. The observed test-run
// evaluator is injected by the compatibility wrapper (the legacy skill adapter
// composition stays outside this pure capability module).

import { createHash } from "node:crypto"
import { parseFrontmatter } from "../../kernel/contracts/markdown.ts"
import { evaluateGate, validateReceipt } from "./eligibility.ts"
import type { ExpectedReceiptInput, ReceiptValidationContext } from "./eligibility.ts"

export const SCHEMA_VERSION = "1.0.0"

export const PRODUCER: {
  readonly name: "implementation-receipt"
  readonly version: "1.0.0"
} = Object.freeze({
  name: "implementation-receipt",
  version: "1.0.0",
})

export type ExceptionKind =
  | "documentation_only"
  | "spike"
  | "legacy_characterization"
  | "behavioral_refactor"
export const EXCEPTION_KINDS: ReadonlyArray<ExceptionKind> = Object.freeze([
  "documentation_only",
  "spike",
  "legacy_characterization",
  "behavioral_refactor",
])

export type TestWaiverKind = "documentation_only" | "spike"
export const TEST_WAIVER_KINDS: ReadonlyArray<TestWaiverKind> = Object.freeze([
  "documentation_only",
  "spike",
])

export type CriterionStatus = "pass" | "fail" | "unknown" | "waived"
export const CRITERION_STATUSES: ReadonlyArray<CriterionStatus> = Object.freeze([
  "pass",
  "fail",
  "unknown",
  "waived",
])

export type ObligationDisposition = "satisfied" | "violated" | "unknown" | "waived"
export const OBLIGATION_DISPOSITIONS: ReadonlyArray<ObligationDisposition> = Object.freeze([
  "satisfied",
  "violated",
  "unknown",
  "waived",
])

// Type-only ImplementationReceipt input artifact matching
// contracts/implementation/implementation-receipt.schema.json. The runtime
// parser also tolerates unknown keys inside open nested receipt objects; that
// openness is not expressed in this structural type. Embedded evidence
// entries stay open objects owned by the evidence contract.
export type ImplementationReceiptProducer = {
  name: "implementation-receipt"
  version: "1.0.0"
}
export type ImplementationReceiptSpec = {
  id: string
  digest: string
}
export type ImplementationReceiptPrompt = {
  path: string
  body_digest: string
}
export type ImplementationReceiptContract = {
  digest: string
}
export type ImplementationReceiptSubject = {
  base: string | null
  tree: string
}
export type ImplementationReceiptReadDependency = {
  path: string
  digest: string
}
export type ImplementationReceiptCriterion = {
  id: string
  status: CriterionStatus
  evidence_refs: string[]
}
export type ImplementationReceiptObligation = {
  id: string
  disposition: ObligationDisposition
  evidence_refs: string[]
  reason?: unknown
}
export type ImplementationReceiptException = {
  kind: ExceptionKind
  authority: "human"
  approved_by: string
  reason: string
  scope?: string[]
  covers?: string[]
}
export type ImplementationReceiptEmbeddedEvidence = Record<string, unknown>
export type ImplementationReceiptChronology = {
  test_first?: boolean
  red_before_implementation?: boolean
}
export type ImplementationReceipt = {
  schema_version: typeof SCHEMA_VERSION
  producer: ImplementationReceiptProducer
  id: string
  created_at: string
  spec: ImplementationReceiptSpec
  prompt: ImplementationReceiptPrompt
  contract: ImplementationReceiptContract
  subject: ImplementationReceiptSubject
  changed_files: string[]
  read_dependencies: ImplementationReceiptReadDependency[]
  criteria: ImplementationReceiptCriterion[]
  obligations: ImplementationReceiptObligation[]
  exceptions: ImplementationReceiptException[]
  evidence: ImplementationReceiptEmbeddedEvidence[]
  chronology?: ImplementationReceiptChronology | null
}

export type FindingLevel = "error" | "info"
export type ProjectionFinding = {
  level: FindingLevel
  code: string
  path: string
  message: string
}

export type SupportKind = "none" | "deterministic" | "semantic" | "mixed"
export type SupportSummaryState =
  | SupportKind
  | "failed"
  | "unknown"
  | "waived"
  | "violated"

// Explicit discriminated outcome states behind the flat legacy summary fields:
// verified deterministic/semantic/mixed support is distinct from failed,
// unknown and authorized-waived outcomes, and semantic support is never
// promoted to deterministic proof.
export type CriterionOutcomeState =
  | { readonly kind: "verified"; readonly status: "pass"; readonly support: SupportKind }
  | { readonly kind: "fail"; readonly status: "fail" }
  | { readonly kind: "unknown"; readonly status: "unknown" }
  | {
      readonly kind: "waived"
      readonly status: "waived"
      readonly exceptionKind: TestWaiverKind | null
    }

export type ObligationOutcomeState =
  | { readonly kind: "verified"; readonly disposition: "satisfied"; readonly support: SupportKind }
  | { readonly kind: "violated"; readonly disposition: "violated" }
  | { readonly kind: "unknown"; readonly disposition: "unknown" }
  | {
      readonly kind: "waived"
      readonly disposition: "waived"
      readonly exceptionKind: ExceptionKind | null
    }

export type ObservedChronology = {
  test_first: boolean
  red_before_implementation: boolean
  version: string
  source: "observed"
}

export type UnknownChronology = {
  test_first: "unknown"
  red_before_implementation: "unknown"
  source: "unknown"
}

export type CanonicalChronology = ObservedChronology | UnknownChronology

const DIGEST = /^sha256:[a-f0-9]{64}$/
const HEX64 = /^[a-f0-9]{64}$/
const GLOB = /[*?[\]{}]/
const DOC_EXTENSION = /\.(?:md|mdx|txt|rst|adoc)$/i
const isDocumentationPath = (path: string): boolean =>
  path.startsWith("docs/") || DOC_EXTENSION.test(path)
const TEST_PATH = /(^|\/)(?:tests?|__tests__|spec)\/|\.(?:test|spec)\.[^/]+$/i

const RECEIPT_KEYS = Object.freeze([
  "schema_version",
  "producer",
  "id",
  "created_at",
  "spec",
  "prompt",
  "contract",
  "subject",
  "changed_files",
  "read_dependencies",
  "criteria",
  "obligations",
  "exceptions",
  "evidence",
  "chronology",
])

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

function nonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0
}

function normalize(value: unknown): string {
  return String(value ?? "").replace(/\s+/g, " ").trim()
}

function sha256Hex(text: unknown): string {
  return createHash("sha256").update(String(text ?? ""), "utf8").digest("hex")
}

function sha256Digest(text: unknown): string {
  return `sha256:${sha256Hex(text)}`
}

function normalizePath(value: unknown): string {
  return String(value ?? "").trim().replace(/^\.\//, "")
}

function add(
  findings: ProjectionFinding[],
  level: FindingLevel,
  code: string,
  path: string,
  message: string,
): void {
  findings.push({ level, code, path, message })
}

function error(findings: ProjectionFinding[], code: string, path: string, message: string): void {
  add(findings, "error", code, path, message)
}

function info(findings: ProjectionFinding[], code: string, path: string, message: string): void {
  add(findings, "info", code, path, message)
}

function normalizeDigest(value: unknown): string | null {
  const text = String(value ?? "").trim().toLowerCase()
  if (DIGEST.test(text) || HEX64.test(text)) return text
  return null
}

type NormalizedSubject = { base: string | null; tree: string }

function normalizeSubject(subject: unknown): NormalizedSubject | null {
  if (!isObject(subject)) return null
  const tree = normalizeDigest(subject.tree)
  if (!tree || !DIGEST.test(tree)) return null
  if (subject.base !== undefined && subject.base !== null) {
    const base = normalizeDigest(subject.base)
    if (!base || !DIGEST.test(base)) return null
    return { base, tree }
  }
  if (subject.base === undefined) return null
  return { base: null, tree }
}

function checkRepoPath(
  findings: ProjectionFinding[],
  value: unknown,
  pathLabel: string,
): string | null {
  const path = normalizePath(value)
  if (!path) {
    error(findings, "malformed-receipt", pathLabel, "path must be a non-empty string")
    return null
  }
  if (path.startsWith("/") || path.split("/").includes("..")) {
    error(findings, "path-escape", pathLabel, `path ${path} must stay inside the repository`)
    return null
  }
  if (path.endsWith("/") || GLOB.test(path)) {
    error(findings, "directory-or-glob-scope", pathLabel, `path ${path} must be one exact file path`)
    return null
  }
  return path
}

function normalizeInputs(
  raw: unknown,
  findings: ProjectionFinding[] | null = null,
  label = "context.inputs",
): Map<string, string> | null {
  if (raw === undefined || raw === null) return null
  const entries: Array<{ ref?: unknown; digest?: unknown }> | null = Array.isArray(raw)
    ? raw.map((entry) => (isObject(entry) ? entry : { ref: undefined, digest: undefined }))
    : isObject(raw)
      ? Object.entries(raw).map(([ref, digest]) => ({ ref, digest }))
      : null
  if (!entries) {
    if (findings) error(findings, "invalid-evidence", label, "observed inputs must be an array or object of ref/digest")
    return null
  }
  const map = new Map<string, string>()
  for (const entry of entries) {
    if (!isObject(entry) || !nonEmpty(entry.ref)) {
      if (findings) error(findings, "invalid-evidence", label, "each observed input needs a ref and sha256 digest")
      continue
    }
    const digest = normalizeDigest(entry.digest)
    if (!digest || !DIGEST.test(digest)) {
      if (findings) error(findings, "invalid-evidence", `${label}.${entry.ref}`, "observed input digest must be sha256")
      continue
    }
    if (map.has(entry.ref) && map.get(entry.ref) !== digest) {
      if (findings) error(findings, "invalid-evidence", `${label}.${entry.ref}`, "conflicting observed input digests")
      continue
    }
    map.set(entry.ref, digest)
  }
  return map
}

const ORACLE_KEYS: ReadonlyArray<string> = Object.freeze([
  "id",
  "provider",
  "command",
  "harness",
  "oracle_assertions",
])

function normalizeOracle(value: unknown): Record<string, unknown> | null {
  if (!isObject(value)) return null
  const oracle: Record<string, unknown> = {}
  for (const key of ORACLE_KEYS) {
    if (value[key] !== undefined) {
      if (!nonEmpty(value[key])) return null
      oracle[key] = value[key]
    }
  }
  return Object.keys(oracle).length > 0 ? oracle : null
}

function oracleMatchesRun(oracle: Record<string, unknown> | null, run: Record<string, unknown>): boolean {
  if (!oracle || !isObject(run.oracle)) return false
  if (!nonEmpty(oracle.provider) || !nonEmpty(oracle.command)) return false
  if (run.oracle.provider !== oracle.provider || run.oracle.command !== oracle.command) return false
  if (run.provider !== oracle.provider || run.command !== oracle.command) return false
  if (oracle.id !== undefined && run.oracle.id !== undefined && run.oracle.id !== oracle.id) return false
  return true
}

function oracleMatchesEvidence(
  oracle: Record<string, unknown> | null,
  receipt: unknown,
): boolean {
  if (!oracle) return false
  const receiptRecord = isObject(receipt) ? receipt : {}
  const execution = isObject(receiptRecord.execution_identity) ? receiptRecord.execution_identity : {}
  const grading = isObject(receiptRecord.grading_identity) ? receiptRecord.grading_identity : {}
  const harness = execution.harness
  const oracleAssertions = grading.oracle_assertions
  if (oracle.harness === undefined && oracle.oracle_assertions === undefined) return false
  if (oracle.harness !== undefined && harness !== oracle.harness) return false
  if (oracle.oracle_assertions !== undefined && oracleAssertions !== oracle.oracle_assertions) return false
  return true
}

function isCriterionStatus(value: unknown): value is CriterionStatus {
  return typeof value === "string" && CRITERION_STATUSES.some((status) => status === value)
}

function isObligationDisposition(value: unknown): value is ObligationDisposition {
  return (
    typeof value === "string" &&
    OBLIGATION_DISPOSITIONS.some((disposition) => disposition === value)
  )
}

function isExceptionKind(value: unknown): value is ExceptionKind {
  return typeof value === "string" && EXCEPTION_KINDS.some((kind) => kind === value)
}

function isTestWaiverKind(kind: ExceptionKind): kind is TestWaiverKind {
  return TEST_WAIVER_KINDS.some((waiver) => waiver === kind)
}

function testWaiverKindOf(exception: NormalizedException): TestWaiverKind | null {
  return isTestWaiverKind(exception.kind) ? exception.kind : null
}

type SemanticJudgment = {
  id: string
  statement: string
  label: "semantic"
}

type EligibilityEntry = {
  deterministic: string[]
  semantic: SemanticJudgment[]
}

const eligibilityPath = (kind: string, id: string): string => `eligibility.${kind}.${id}`

function normalizeEligibilitySection(
  raw: unknown,
  findings: ProjectionFinding[],
  kind: "criteria" | "obligations",
): Map<string, EligibilityEntry> {
  const map = new Map<string, EligibilityEntry>()
  if (raw === undefined || raw === null) return map
  if (!isObject(raw)) {
    error(
      findings,
      "invalid-eligibility",
      `eligibility.${kind}`,
      `eligibility.${kind} must be an object keyed by AC/OB id`,
    )
    return map
  }
  for (const [id, entryValue] of Object.entries(raw)) {
    const path = eligibilityPath(kind, id)
    if (!isObject(entryValue)) {
      error(
        findings,
        "invalid-eligibility",
        path,
        "eligibility entry must be an object with deterministic refs or a semantic judgment",
      )
      continue
    }
    for (const key of Object.keys(entryValue)) {
      if (!["deterministic", "semantic"].includes(key)) {
        error(findings, "invalid-eligibility", `${path}.${key}`, `unknown eligibility field ${key}`)
      }
    }
    const deterministic: string[] = []
    if (entryValue.deterministic !== undefined) {
      if (!Array.isArray(entryValue.deterministic) || entryValue.deterministic.some((ref) => !nonEmpty(ref))) {
        error(
          findings,
          "invalid-eligibility",
          `${path}.deterministic`,
          "deterministic must be an array of evidence refs",
        )
      } else {
        for (const ref of entryValue.deterministic) {
          if (!nonEmpty(ref)) continue
          if (deterministic.includes(ref)) {
            error(findings, "invalid-eligibility", `${path}.deterministic`, `duplicate eligible ref ${ref}`)
            continue
          }
          deterministic.push(ref)
        }
      }
    }
    const semantic: SemanticJudgment[] = []
    const rawSemantic =
      entryValue.semantic === undefined || entryValue.semantic === null
        ? []
        : Array.isArray(entryValue.semantic)
          ? entryValue.semantic
          : [entryValue.semantic]
    if (
      entryValue.semantic !== undefined &&
      entryValue.semantic !== null &&
      !Array.isArray(entryValue.semantic) &&
      !isObject(entryValue.semantic)
    ) {
      error(
        findings,
        "invalid-eligibility",
        `${path}.semantic`,
        "semantic must be a judgment object or array of judgment objects",
      )
    } else {
      const seenIds = new Set<string>()
      for (const [index, judgment] of rawSemantic.entries()) {
        const jPath = Array.isArray(entryValue.semantic)
          ? `${path}.semantic[${index}]`
          : `${path}.semantic`
        if (!isObject(judgment) || !nonEmpty(judgment.id)) {
          error(findings, "invalid-eligibility", jPath, "semantic judgment needs a non-empty id")
          continue
        }
        const statement = nonEmpty(judgment.statement)
          ? judgment.statement
          : nonEmpty(judgment.rationale)
            ? judgment.rationale
            : nonEmpty(judgment.reason)
              ? judgment.reason
              : null
        if (!statement) {
          error(
            findings,
            "invalid-eligibility",
            `${jPath}.statement`,
            "semantic judgment needs an explicit statement or rationale",
          )
          continue
        }
        if (judgment.label !== undefined && judgment.label !== "semantic") {
          error(findings, "invalid-eligibility", `${jPath}.label`, "semantic judgment label must be semantic")
          continue
        }
        if (seenIds.has(judgment.id)) {
          error(
            findings,
            "invalid-eligibility",
            `${jPath}.id`,
            `duplicate semantic judgment id ${judgment.id}`,
          )
          continue
        }
        seenIds.add(judgment.id)
        semantic.push({ id: judgment.id, statement, label: "semantic" })
      }
    }
    if (deterministic.length === 0 && semantic.length === 0) {
      error(
        findings,
        "invalid-eligibility",
        path,
        "eligibility entry needs deterministic refs or an explicit semantic judgment",
      )
      continue
    }
    map.set(id, { deterministic, semantic })
  }
  return map
}

type Eligibility = {
  criteria: Map<string, EligibilityEntry>
  obligations: Map<string, EligibilityEntry>
  present: boolean
}

function normalizeEligibility(raw: unknown, findings: ProjectionFinding[]): Eligibility {
  if (raw === undefined || raw === null) {
    return { criteria: new Map(), obligations: new Map(), present: false }
  }
  if (!isObject(raw)) {
    error(findings, "invalid-eligibility", "context.eligibility", "context.eligibility must be an object")
    return { criteria: new Map(), obligations: new Map(), present: true }
  }
  for (const key of Object.keys(raw)) {
    if (!["criteria", "obligations"].includes(key)) {
      error(findings, "invalid-eligibility", `context.eligibility.${key}`, `unknown eligibility section ${key}`)
    }
  }
  return {
    criteria: normalizeEligibilitySection(raw.criteria, findings, "criteria"),
    obligations: normalizeEligibilitySection(raw.obligations, findings, "obligations"),
    present: true,
  }
}

function normalizeSnapshot(
  snapshot: unknown,
  findings: ProjectionFinding[] | null = null,
): Map<string, string> {
  const map = new Map<string, string>()
  if (snapshot === undefined || snapshot === null) return map
  const entries: Array<{ path?: unknown; digest?: unknown }> | null = Array.isArray(snapshot)
    ? snapshot.map((entry) => (isObject(entry) ? entry : { path: undefined, digest: undefined }))
    : isObject(snapshot)
      ? Object.entries(snapshot).map(([path, digest]) => ({ path, digest }))
      : null
  if (!entries) {
    if (findings) error(findings, "invalid-evidence", "context.readSnapshot", "read snapshot must be an object or array")
    return map
  }
  for (const entry of entries) {
    if (!isObject(entry) || !nonEmpty(entry.path)) {
      if (findings) error(findings, "invalid-evidence", "context.readSnapshot", "each read snapshot entry needs a path and digest")
      continue
    }
    const path = findings
      ? checkRepoPath(findings, entry.path, "context.readSnapshot")
      : normalizePath(entry.path)
    const digest = normalizeDigest(entry.digest)
    if (!path) continue
    if (!digest || !DIGEST.test(digest)) {
      if (findings) error(findings, "invalid-evidence", `context.readSnapshot.${path}`, "read snapshot digest must be sha256")
      continue
    }
    map.set(path, digest)
  }
  return map
}

type NormalizedException = {
  kind: ExceptionKind
  authority: "human"
  approved_by: string
  reason: string
  scope: string[]
  covers: string[] | null
}

type NormalizedCriterion = {
  id: string
  status: CriterionStatus
  evidence_refs: string[]
}

type NormalizedObligation = {
  id: string
  disposition: ObligationDisposition
  evidence_refs: string[]
  reason?: string
}

type NormalizedChronology = {
  test_first?: boolean
  red_before_implementation?: boolean
}

type NormalizedSpec = { id: unknown; digest: unknown } | null
type NormalizedPrompt = { path: unknown; body_digest: unknown } | null
type NormalizedContract = { digest: string } | null

type NormalizedReceipt = {
  schema_version: unknown
  producer: { name: string; version: string }
  id: unknown
  created_at: unknown
  spec: NormalizedSpec
  prompt: NormalizedPrompt
  contract: NormalizedContract
  subject: NormalizedSubject | null
  changed_files: string[]
  read_dependencies: Array<{ path: string; digest: unknown }>
  criteria: NormalizedCriterion[]
  obligations: NormalizedObligation[]
  exceptions: NormalizedException[]
  evidence: unknown[]
  chronology: NormalizedChronology | null
}

function parseReceipt(receipt: unknown, findings: ProjectionFinding[]): NormalizedReceipt | null {
  if (!isObject(receipt)) {
    error(findings, "malformed-receipt", "receipt", "receipt must be an object")
    return null
  }
  for (const key of Object.keys(receipt)) {
    if (!RECEIPT_KEYS.includes(key)) error(findings, "malformed-receipt", key, `unknown receipt field ${key}`)
  }
  if (receipt.schema_version !== SCHEMA_VERSION) {
    error(findings, "malformed-receipt", "schema_version", `schema_version must be ${SCHEMA_VERSION}`)
  }
  const producer = isObject(receipt.producer) ? receipt.producer : null
  if (
    !producer ||
    producer.name !== PRODUCER.name ||
    producer.version !== PRODUCER.version
  ) {
    error(findings, "malformed-receipt", "producer", `producer must be ${PRODUCER.name}@${PRODUCER.version}`)
  }
  if (!nonEmpty(receipt.id)) error(findings, "malformed-receipt", "id", "id must be a non-empty string")
  if (!nonEmpty(receipt.created_at) || Number.isNaN(Date.parse(receipt.created_at))) {
    error(findings, "malformed-receipt", "created_at", "created_at must be a parseable timestamp")
  }

  const spec = isObject(receipt.spec) ? receipt.spec : null
  if (!spec || !nonEmpty(spec.id) || !DIGEST.test(String(spec.digest ?? ""))) {
    error(findings, "malformed-receipt", "spec", "spec needs id and sha256 digest")
  }
  const prompt = isObject(receipt.prompt) ? receipt.prompt : null
  if (!prompt || !nonEmpty(prompt.path) || !DIGEST.test(String(prompt.body_digest ?? ""))) {
    error(findings, "malformed-receipt", "prompt", "prompt needs path and sha256 body_digest")
  }
  const contract = isObject(receipt.contract) ? receipt.contract : null
  const contractDigest = normalizeDigest(contract?.digest)
  if (!contract || !contractDigest || !HEX64.test(contractDigest)) {
    error(findings, "malformed-receipt", "contract", "contract needs a 64-hex digest")
  }
  const subject = normalizeSubject(receipt.subject)
  if (!subject) error(findings, "malformed-receipt", "subject", "subject needs tree sha256 and base sha256 or null")

  const changedFiles: string[] = []
  if (!Array.isArray(receipt.changed_files) || receipt.changed_files.length === 0) {
    error(findings, "malformed-receipt", "changed_files", "changed_files must be a non-empty array")
  } else {
    const seen = new Set<string>()
    receipt.changed_files.forEach((entry, index) => {
      const path = checkRepoPath(findings, entry, `changed_files[${index}]`)
      if (!path) return
      if (seen.has(path)) {
        error(findings, "malformed-receipt", `changed_files[${index}]`, `duplicate changed file ${path}`)
        return
      }
      seen.add(path)
      changedFiles.push(path)
    })
  }

  const readDependencies: Array<{ path: string; digest: unknown }> = []
  if (!Array.isArray(receipt.read_dependencies)) {
    error(findings, "malformed-receipt", "read_dependencies", "read_dependencies must be an array")
  } else {
    receipt.read_dependencies.forEach((entry, index) => {
      if (!isObject(entry) || !nonEmpty(entry.path) || !DIGEST.test(String(entry.digest ?? ""))) {
        error(
          findings,
          "malformed-receipt",
          `read_dependencies[${index}]`,
          "read dependency needs path and sha256 digest",
        )
        return
      }
      const path = checkRepoPath(findings, entry.path, `read_dependencies[${index}]`)
      if (!path) return
      readDependencies.push({ path, digest: entry.digest })
    })
  }

  const criteria: NormalizedCriterion[] = []
  if (!Array.isArray(receipt.criteria)) {
    error(findings, "malformed-receipt", "criteria", "criteria must be an array")
  } else {
    receipt.criteria.forEach((entry, index) => {
      if (!isObject(entry) || !nonEmpty(entry.id) || !isCriterionStatus(entry.status)) {
        error(
          findings,
          "malformed-receipt",
          `criteria[${index}]`,
          "criterion needs id and status pass|fail|unknown|waived",
        )
        return
      }
      if (!Array.isArray(entry.evidence_refs) || entry.evidence_refs.some((ref) => !nonEmpty(ref))) {
        error(
          findings,
          "malformed-receipt",
          `criteria[${index}].evidence_refs`,
          "evidence_refs must be an array of non-empty strings",
        )
        return
      }
      const evidenceRefs: string[] = []
      for (const ref of entry.evidence_refs) {
        if (nonEmpty(ref)) evidenceRefs.push(ref)
      }
      criteria.push({ id: entry.id, status: entry.status, evidence_refs: evidenceRefs })
    })
  }

  const obligations: NormalizedObligation[] = []
  if (!Array.isArray(receipt.obligations)) {
    error(findings, "malformed-receipt", "obligations", "obligations must be an array")
  } else {
    receipt.obligations.forEach((entry, index) => {
      if (!isObject(entry) || !nonEmpty(entry.id) || !isObligationDisposition(entry.disposition)) {
        error(
          findings,
          "malformed-receipt",
          `obligations[${index}]`,
          "obligation needs id and disposition satisfied|violated|unknown|waived",
        )
        return
      }
      if (!Array.isArray(entry.evidence_refs) || entry.evidence_refs.some((ref) => !nonEmpty(ref))) {
        error(
          findings,
          "malformed-receipt",
          `obligations[${index}].evidence_refs`,
          "evidence_refs must be an array of non-empty strings",
        )
        return
      }
      const evidenceRefs: string[] = []
      for (const ref of entry.evidence_refs) {
        if (nonEmpty(ref)) evidenceRefs.push(ref)
      }
      const obligation: NormalizedObligation = {
        id: entry.id,
        disposition: entry.disposition,
        evidence_refs: evidenceRefs,
      }
      if (entry.reason !== undefined) obligation.reason = String(entry.reason)
      obligations.push(obligation)
    })
  }

  const exceptions: NormalizedException[] = []
  if (!Array.isArray(receipt.exceptions)) {
    error(findings, "malformed-receipt", "exceptions", "exceptions must be an array")
  } else {
    receipt.exceptions.forEach((entry, index) => {
      const path = `exceptions[${index}]`
      if (!isObject(entry)) {
        error(findings, "unauthorized-exception", path, "exception must be an object")
        return
      }
      if (!isExceptionKind(entry.kind)) {
        error(findings, "unauthorized-exception", path, `unknown exception kind ${JSON.stringify(entry.kind)}`)
        return
      }
      if (entry.authority !== "human" || !nonEmpty(entry.approved_by) || !nonEmpty(entry.reason)) {
        error(
          findings,
          "unauthorized-exception",
          path,
          "exception requires authority human, approved_by and reason",
        )
        return
      }
      const scope: string[] = []
      if (entry.scope !== undefined) {
        if (!Array.isArray(entry.scope) || entry.scope.some((item) => !nonEmpty(item))) {
          error(findings, "malformed-receipt", `${path}.scope`, "scope must be an array of exact paths")
          return
        }
        for (const item of entry.scope) {
          const checked = checkRepoPath(findings, item, `${path}.scope`)
          if (!checked) return
          scope.push(checked)
        }
      }
      let covers: string[] | null = null
      if (entry.covers !== undefined) {
        if (!Array.isArray(entry.covers) || entry.covers.some((item) => !nonEmpty(item))) {
          error(findings, "malformed-receipt", `${path}.covers`, "covers must be an array of AC/OB ids")
          return
        }
        covers = []
        for (const item of entry.covers) {
          if (nonEmpty(item)) covers.push(item)
        }
      }
      exceptions.push({
        kind: entry.kind,
        authority: "human",
        approved_by: normalize(entry.approved_by),
        reason: normalize(entry.reason),
        scope,
        covers,
      })
    })
  }

  if (!Array.isArray(receipt.evidence)) {
    error(findings, "malformed-receipt", "evidence", "evidence must be an array")
  }
  let chronology: NormalizedChronology | null = null
  if (receipt.chronology !== undefined && receipt.chronology !== null) {
    if (!isObject(receipt.chronology)) {
      error(findings, "malformed-receipt", "chronology", "chronology must be an object or null")
    } else {
      const out: NormalizedChronology = {}
      const chronologyKeys: ReadonlyArray<"test_first" | "red_before_implementation"> = [
        "test_first",
        "red_before_implementation",
      ]
      for (const key of chronologyKeys) {
        if (receipt.chronology[key] !== undefined) {
          if (typeof receipt.chronology[key] !== "boolean") {
            error(findings, "malformed-receipt", `chronology.${key}`, `${key} must be boolean`)
          } else {
            out[key] = receipt.chronology[key]
          }
        }
      }
      chronology = out
    }
  }

  return {
    schema_version: receipt.schema_version,
    producer: { ...PRODUCER },
    id: receipt.id,
    created_at: receipt.created_at,
    spec: spec && nonEmpty(spec.id) ? { id: spec.id, digest: spec.digest } : null,
    prompt: prompt && nonEmpty(prompt.path) ? { path: prompt.path, body_digest: prompt.body_digest } : null,
    contract: contract && contractDigest ? { digest: contractDigest } : null,
    subject,
    changed_files: changedFiles,
    read_dependencies: readDependencies,
    criteria,
    obligations,
    exceptions,
    evidence: Array.isArray(receipt.evidence) ? receipt.evidence : [],
    chronology,
  }
}

function promptBodyDigest(promptText: unknown): string {
  const parsed = parseFrontmatter(String(promptText ?? ""))
  return sha256Digest(parsed.body ?? "")
}

export type TestRunEvaluatorInput = {
  provider: unknown
  command: unknown
  exitCode: unknown
  stdout: unknown
  stderr: unknown
  timeout: boolean
}

export type TestRunEvaluator = (input: TestRunEvaluatorInput) => Record<string, unknown>

export type TddSignatureReader = (transcript: unknown) => {
  testFirst: boolean
  redBeforeImplementation: boolean
  version: string
}

export type ImplementationReceiptDependencies = {
  evaluateTestRun?: TestRunEvaluator
  readTddSignature?: TddSignatureReader
}

type RunEvaluation = {
  id: string
  provider: unknown
  command: unknown
  outcome?: unknown
  passed?: unknown
  detail?: unknown
  [key: string]: unknown
}

type BoundRun = RunEvaluation & { bound: boolean }

function thrownMessage(cause: unknown): string {
  if (isObject(cause) && "message" in cause) return String(cause.message)
  return "undefined"
}

function evaluationForRun(
  run: unknown,
  findings: ProjectionFinding[],
  index: number,
  evaluateRun: TestRunEvaluator | undefined,
): RunEvaluation | null {
  if (!isObject(run) || !nonEmpty(run.id)) {
    error(findings, "invalid-evidence", `context.runs[${index}]`, "observed run needs an id")
    return null
  }
  try {
    if (typeof evaluateRun !== "function") {
      throw new Error("test-run evaluator not supplied")
    }
    const observation = evaluateRun({
      provider: run.provider,
      command: run.command,
      exitCode: run.exitCode,
      stdout: run.stdout ?? "",
      stderr: run.stderr ?? "",
      timeout: run.timeout === true,
    })
    return { id: run.id, provider: run.provider, command: run.command, ...observation }
  } catch (cause) {
    const message = thrownMessage(cause)
    error(
      findings,
      "invalid-evidence",
      `context.runs.${run.id}`,
      `observed run could not be evaluated: ${message}`,
    )
    return {
      id: run.id,
      provider: run.provider,
      command: run.command,
      outcome: "invalid",
      passed: false,
      detail: message,
    }
  }
}

function outcomeCode(outcome: unknown): string | null {
  switch (outcome) {
    case "passed":
      return null
    case "failed":
      return "failing-test"
    case "no_tests":
      return "no-tests"
    case "collection_error":
      return "collection-error"
    case "timeout":
      return "test-timeout"
    case "invalid":
      return "invalid-evidence"
    case "unknown":
      return "unknown-test-outcome"
    default:
      return "invalid-evidence"
  }
}

function predicateCode(result: unknown): string | null {
  switch (result) {
    case "pass":
      return null
    case "fail":
      return "failing-test"
    case "unknown":
      return "unknown-test-outcome"
    case "error":
      return "invalid-evidence"
    case "not_applicable":
      return "invalid-evidence"
    default:
      return "invalid-evidence"
  }
}

type PredicateEntry = {
  result: unknown
  receiptId: unknown
}

type RefResolution = {
  ok: boolean
  reason?: string
  kind?: string
  outcome?: unknown
  code?: string | null
}

function resolveRef(
  ref: unknown,
  runs: Map<string, BoundRun>,
  predicates: Map<string, PredicateEntry>,
): RefResolution {
  if (typeof ref !== "string") return { ok: false, reason: "unresolved-evidence" }
  if (ref.startsWith("run:")) {
    const entry = runs.get(ref.slice(4))
    if (!entry) return { ok: false, reason: "unresolved-evidence" }
    if (!entry.bound) {
      return {
        ok: false,
        reason: "unverified-run-binding",
        kind: "run",
        outcome: entry.outcome,
        code: outcomeCode(entry.outcome),
      }
    }
    return { ok: entry.outcome === "passed", kind: "run", outcome: entry.outcome, code: outcomeCode(entry.outcome) }
  }
  if (ref.startsWith("evidence:")) {
    const entry = predicates.get(ref.slice("evidence:".length))
    if (!entry) return { ok: false, reason: "unresolved-evidence" }
    return { ok: entry.result === "pass", kind: "evidence", outcome: entry.result, code: predicateCode(entry.result) }
  }
  return { ok: false, reason: "unresolved-evidence" }
}

function semanticRefId(ref: string): string | null {
  return ref.startsWith("semantic:") ? ref.slice("semantic:".length) : null
}

function validateEligibilityRefs(
  findings: ProjectionFinding[],
  eligibility: Map<string, EligibilityEntry>,
  runs: Map<string, BoundRun>,
  predicates: Map<string, PredicateEntry>,
  contractIds: ReadonlySet<string> | null,
  kind: "criteria" | "obligations",
): void {
  for (const [id, entry] of eligibility) {
    const path = eligibilityPath(kind, id)
    if (contractIds && !contractIds.has(id)) {
      error(findings, "unknown-eligibility", path, `${id} is not part of the projected contract`)
    }
    for (const ref of entry.deterministic) {
      const resolved = resolveRef(ref, runs, predicates)
      if (!resolved.ok) {
        if (resolved.reason === "unresolved-evidence") {
          error(
            findings,
            "unresolved-eligibility-ref",
            path,
            `eligible deterministic reference ${ref} does not resolve to observed evidence`,
          )
        } else if (resolved.reason) {
          error(
            findings,
            resolved.reason,
            path,
            `eligible deterministic reference ${ref} is not bound observed evidence`,
          )
        } else {
          error(
            findings,
            "ineligible-eligibility-ref",
            path,
            `eligible deterministic reference ${ref} has non-passing outcome ${String(resolved.outcome)}`,
          )
        }
      }
    }
  }
}

function checkSupport(
  findings: ProjectionFinding[],
  refs: ReadonlyArray<string>,
  path: string,
  id: string,
  {
    runs,
    predicates,
    eligibility,
    requireEvidence = true,
  }: {
    runs: Map<string, BoundRun>
    predicates: Map<string, PredicateEntry>
    eligibility: Map<string, EligibilityEntry>
    requireEvidence?: boolean
  },
): { support: SupportKind; deterministic: number; semantic: number } {
  const entry = eligibility.get(id)
  let sawDeterministic = false
  let sawSemantic = false
  const usedSemantic: string[] = []
  if (!entry) {
    error(
      findings,
      "missing-eligibility",
      path,
      `${id} pass/satisfied claim needs caller-context eligibility mapping`,
    )
  }
  if (refs.length === 0 && (!entry || entry.semantic.length === 0)) {
    if (requireEvidence) error(findings, "self-asserted-success", path, "pass/satisfied disposition needs evidence_refs")
    return { support: "none", deterministic: 0, semantic: 0 }
  }
  for (const ref of refs) {
    const semanticId = semanticRefId(ref)
    if (semanticId !== null) {
      if (!entry || !entry.semantic.some((judgment) => judgment.id === semanticId)) {
        error(
          findings,
          "ineligible-evidence-ref",
          path,
          `semantic reference ${ref} is not an explicit eligible semantic judgment for ${id}`,
        )
        continue
      }
      sawSemantic = true
      usedSemantic.push(semanticId)
      continue
    }
    if (entry && !entry.deterministic.includes(ref)) {
      error(
        findings,
        "ineligible-evidence-ref",
        path,
        `evidence reference ${ref} is not eligible for ${id} under caller-context eligibility`,
      )
      continue
    }
    const resolved = resolveRef(ref, runs, predicates)
    if (!resolved.ok) {
      if (resolved.reason) {
        error(
          findings,
          resolved.reason,
          path,
          `evidence reference ${ref} does not resolve to bound observed evidence`,
        )
      }
      if (resolved.code) {
        error(
          findings,
          resolved.code,
          path,
          `evidence reference ${ref} has non-passing outcome ${String(resolved.outcome)}`,
        )
      }
      if (!resolved.reason && !resolved.code) {
        error(
          findings,
          "invalid-evidence",
          path,
          `evidence reference ${ref} has non-passing outcome ${String(resolved.outcome)}`,
        )
      }
      continue
    }
    sawDeterministic = true
  }
  if (entry && entry.semantic.length > 0 && !sawSemantic && refs.length === 0) {
    // Explicit caller-context semantic judgment without a synthetic test proof.
    sawSemantic = true
    for (const judgment of entry.semantic) usedSemantic.push(judgment.id)
  }
  if (!sawDeterministic && !sawSemantic) {
    if (refs.length > 0) {
      error(
        findings,
        "missing-test-evidence",
        path,
        "no eligible evidence reference resolved to a passing run or trusted predicate",
      )
    }
    return { support: "none", deterministic: 0, semantic: 0 }
  }
  if (sawSemantic) {
    for (const semanticId of [...new Set(usedSemantic)]) {
      info(
        findings,
        "semantic-support",
        path,
        `${id} supported by explicit semantic judgment ${semanticId}; not deterministic proof`,
      )
    }
  }
  const support: SupportKind =
    sawDeterministic && sawSemantic ? "mixed" : sawSemantic ? "semantic" : "deterministic"
  return {
    support,
    deterministic: sawDeterministic ? 1 : 0,
    semantic: sawSemantic ? 1 : 0,
  }
}

function exceptionCovers(exception: NormalizedException, id: string): boolean {
  return exception.covers === null || exception.covers.includes(id)
}

function indexDispositions<T extends { id: string }>(
  entries: ReadonlyArray<T>,
  key: "criterion" | "obligation",
  contractIds: ReadonlySet<string>,
  findings: ProjectionFinding[],
  kind: "criterion" | "obligation",
): Map<string, T> {
  const map = new Map<string, T>()
  for (const entry of entries) {
    if (!map.has(entry.id)) map.set(entry.id, entry)
  }
  for (const entry of entries) {
    const expected = contractIds.has(entry.id)
    if (!expected) {
      error(
        findings,
        kind === "criterion" ? "unknown-criterion" : "unknown-obligation",
        `${kind}s.${entry.id}`,
        `${entry.id} is not part of the projected contract`,
      )
    }
  }
  for (const id of contractIds) {
    if (!map.has(id)) {
      error(
        findings,
        kind === "criterion" ? "missing-criterion-disposition" : "missing-obligation-disposition",
        `${kind}s.${id}`,
        `contract ${kind} ${id} has no disposition`,
      )
    }
  }
  return map
}

export type CanonicalImplementationReceipt = {
  schema_version: string
  producer: { name: string; version: string }
  id: unknown
  created_at: unknown
  spec: NormalizedSpec
  prompt: NormalizedPrompt
  contract: NormalizedContract
  subject: NormalizedSubject | null
  changed_files: string[]
  read_dependencies: Array<{ path: string; digest: unknown }>
  criteria: NormalizedCriterion[]
  obligations: NormalizedObligation[]
  exceptions: NormalizedException[]
  evidence_summary: {
    receipts: number
    predicates: Array<{ id: string; result: unknown }>
    runs: Array<{ id: string; outcome: unknown; passed: unknown }>
  }
  support_summary: {
    criteria: Record<string, SupportSummaryState>
    obligations: Record<string, SupportSummaryState>
  }
  advisory_limits: string
  chronology: CanonicalChronology
  quality_claim: "not_claimed"
  semantic_equivalence: "unknown"
}

function criterionSummaryState(outcome: CriterionOutcomeState): SupportSummaryState {
  switch (outcome.kind) {
    case "verified":
      return outcome.support
    case "fail":
      return "failed"
    case "unknown":
      return "unknown"
    case "waived":
      return "waived"
  }
}

function obligationSummaryState(outcome: ObligationOutcomeState): SupportSummaryState {
  switch (outcome.kind) {
    case "verified":
      return outcome.support
    case "violated":
      return "violated"
    case "unknown":
      return "unknown"
    case "waived":
      return "waived"
  }
}

export type ImplementationReceiptProjection = {
  ok: boolean
  findings: ProjectionFinding[]
  receipt: CanonicalImplementationReceipt | null
}

export type ImplementationReceiptProjectionOptions = {
  receipt?: unknown
  context?: Record<string, unknown>
}

function fieldOf(value: unknown, key: string): unknown {
  return isObject(value) ? value[key] : undefined
}

// Adapt caller-supplied observed inputs to the typed receipt validator without
// changing their data: arrays keep their per-entry ref/digest, objects stay
// keyed maps, and other non-null values keep the legacy keyed entries view.
function receiptInputBinding(value: unknown): ReceiptValidationContext["inputs"] {
  if (value === undefined || value === null) return value
  if (Array.isArray(value)) {
    const list: ExpectedReceiptInput[] = []
    for (const entry of value) {
      if (isObject(entry) && typeof entry.ref === "string") {
        const item: ExpectedReceiptInput = { ref: entry.ref }
        if ("digest" in entry) item.digest = entry.digest
        list.push(item)
      } else if (isObject(entry)) {
        list.push({ ref: String(entry.ref), digest: entry.digest })
      } else {
        list.push({ ref: String(entry) })
      }
    }
    return list
  }
  if (isObject(value)) return value
  return Object.entries(value).map(([ref, digest]) => ({ ref, digest }))
}

/**
 * Validate one implementation receipt against its observed context.
 * Pure: no filesystem, writes, network, clock, model or skill access. The
 * wrapper injects the observed test-run evaluator adapter.
 */
export function projectImplementationReceipt(
  { receipt, context = {} }: ImplementationReceiptProjectionOptions = {},
  dependencies: ImplementationReceiptDependencies = {},
): ImplementationReceiptProjection {
  const findings: ProjectionFinding[] = []
  const normalized = parseReceipt(receipt, findings)
  const rawContract = context.contract
  const contractResult =
    isObject(rawContract) && isObject(rawContract.contract) ? rawContract.contract : rawContract
  const contract = isObject(contractResult) ? contractResult : null
  if (!contract) {
    error(findings, "invalid-evidence", "context.contract", "context.contract must be the SPEC-0144 projection")
  }
  if (!normalized) {
    return { ok: false, findings, receipt: null }
  }

  // ---- digest binding -----------------------------------------------------
  let observedSpecDigest: string | null = null
  if (!nonEmpty(context.specText)) {
    error(findings, "stale-spec", "context.specText", "context.specText is required to bind the spec digest")
  } else {
    observedSpecDigest = sha256Digest(context.specText)
  }
  let observedPromptDigest: string | null = null
  if (!nonEmpty(context.promptText)) {
    error(findings, "stale-prompt", "context.promptText", "context.promptText is required to bind the prompt body digest")
  } else {
    observedPromptDigest = promptBodyDigest(context.promptText)
  }
  if (contract) {
    if (fieldOf(contract.spec, "id") !== normalized.spec?.id) {
      error(
        findings,
        "stale-spec",
        "spec.id",
        `receipt spec id ${String(normalized.spec?.id)} does not match contract ${String(fieldOf(contract.spec, "id"))}`,
      )
    }
    if (
      observedSpecDigest &&
      (normalized.spec?.digest !== observedSpecDigest ||
        fieldOf(contract.spec, "digest") !== observedSpecDigest)
    ) {
      error(
        findings,
        "stale-spec",
        "spec.digest",
        "receipt/contract spec digest does not match the observed spec text",
      )
    }
    if (
      observedPromptDigest &&
      (normalized.prompt?.body_digest !== observedPromptDigest ||
        fieldOf(contract.prompt, "body_digest") !== observedPromptDigest)
    ) {
      error(
        findings,
        "stale-prompt",
        "prompt.body_digest",
        "receipt/contract prompt body digest does not match the observed prompt text",
      )
    }
    if (normalized.prompt?.path !== fieldOf(contract.prompt, "path")) {
      error(findings, "stale-prompt", "prompt.path", "receipt prompt path does not match the projected contract")
    }
    const contractSha = normalizeDigest(contract.contract_sha)
    if (!contractSha || normalized.contract?.digest !== contractSha) {
      error(
        findings,
        "contract-mismatch",
        "contract.digest",
        "receipt contract digest does not match the projected contract_sha",
      )
    }
  }

  const observedSubject = normalizeSubject(context.subject)
  if (!observedSubject) {
    error(findings, "missing-subject-context", "context.subject", "context.subject must carry observed base/tree digests")
  } else if (
    !normalized.subject ||
    normalized.subject.tree !== observedSubject.tree ||
    normalized.subject.base !== observedSubject.base
  ) {
    error(findings, "stale-subject", "subject", "receipt subject does not match the observed subject")
  }

  // Current binding context for observed runs and evidence receipts.
  const observedPolicy = normalizeDigest(context.policyDigest)
  const policyDigestBound = Boolean(observedPolicy && DIGEST.test(observedPolicy))
  const inputClosure = normalizeInputs(context.inputs, findings, "context.inputs")
  const observedOracle = normalizeOracle(context.oracle)
  const hasRunObservations = Array.isArray(context.runs) && context.runs.length > 0
  if (hasRunObservations || normalized.evidence.length > 0) {
    if (!policyDigestBound) {
      error(
        findings,
        "missing-binding-context",
        "context.policyDigest",
        "current policy digest is required to bind observed evidence",
      )
    }
    if (!inputClosure || inputClosure.size === 0) {
      error(
        findings,
        "missing-binding-context",
        "context.inputs",
        "observed current input closure is required to bind observed evidence",
      )
    }
    if (!observedOracle) {
      error(
        findings,
        "missing-binding-context",
        "context.oracle",
        "expected oracle/command identity is required to bind observed evidence",
      )
    }
  }

  // ---- exact changed files ------------------------------------------------
  const contractWriteTargets = contract?.write_targets
  const writeTargets = new Set(
    (Array.isArray(contractWriteTargets) ? contractWriteTargets : []).map(normalizePath),
  )
  if (contract && !Array.isArray(contract.write_targets)) {
    error(
      findings,
      "invalid-evidence",
      "context.contract.write_targets",
      "contract needs write_targets to scope changes",
    )
  }
  for (const file of normalized.changed_files) {
    if (contract && Array.isArray(contract.write_targets) && !writeTargets.has(file)) {
      error(
        findings,
        "out-of-scope-change",
        `changed_files.${file}`,
        `${file} is not a projected write target`,
      )
    }
  }
  if (!Array.isArray(context.changedFiles)) {
    error(findings, "unverified-changes", "context.changedFiles", "context.changedFiles observation is required")
  } else {
    const observed = new Set<string>()
    for (const entry of context.changedFiles) {
      if (!nonEmpty(entry)) {
        error(
          findings,
          "invalid-evidence",
          "context.changedFiles",
          "observed changed files must be non-empty paths",
        )
        continue
      }
      const path = checkRepoPath(findings, entry, "context.changedFiles")
      if (path) observed.add(path)
    }
    const declared = new Set(normalized.changed_files)
    const same = declared.size === observed.size && [...declared].every((path) => observed.has(path))
    if (!same) {
      error(
        findings,
        "mismatched-changes",
        "changed_files",
        "declared changed_files do not match the observed change set",
      )
    }
  }

  // ---- read dependencies --------------------------------------------------
  const contractReadDepsRaw = contract?.read_dependencies
  const contractReadDeps = new Set(
    (Array.isArray(contractReadDepsRaw) ? contractReadDepsRaw : []).map(normalizePath),
  )
  const readSnapshot = normalizeSnapshot(context.readSnapshot, findings)
  const declaredRead = new Map(normalized.read_dependencies.map((entry) => [entry.path, entry.digest]))
  for (const dep of contractReadDeps) {
    if (!declaredRead.has(dep)) {
      error(
        findings,
        "missing-read-dependency",
        `read_dependencies.${dep}`,
        `read dependency ${dep} is missing from the receipt`,
      )
    }
  }
  for (const entry of normalized.read_dependencies) {
    const observed = readSnapshot.get(entry.path)
    if (!observed) {
      error(
        findings,
        "unverified-read-dependency",
        `read_dependencies.${entry.path}`,
        "read dependency is not in the observed snapshot",
      )
      continue
    }
    if (observed !== entry.digest) {
      error(
        findings,
        "stale-read-dependency",
        `read_dependencies.${entry.path}`,
        "read dependency digest does not match the observed snapshot",
      )
    }
  }
  for (const dep of contractReadDeps) {
    if (!readSnapshot.has(dep)) {
      error(
        findings,
        "unverified-read-dependency",
        `read_dependencies.${dep}`,
        "contract read dependency is missing from the observed snapshot",
      )
    }
  }

  // ---- observed runs and evidence ----------------------------------------
  const runs = new Map<string, BoundRun>()
  const evaluateRun = dependencies.evaluateTestRun
  if (!Array.isArray(context.runs)) {
    error(
      findings,
      "invalid-evidence",
      "context.runs",
      "context.runs must be an array of observed test runs",
    )
  } else {
    context.runs.forEach((run, index) => {
      const evaluated = evaluationForRun(run, findings, index, evaluateRun)
      if (!evaluated) return
      if (runs.has(evaluated.id)) {
        error(
          findings,
          "invalid-evidence",
          `context.runs.${evaluated.id}`,
          `duplicate run id ${evaluated.id}`,
        )
        return
      }
      const runPath = `context.runs.${evaluated.id}`
      let bound = true
      const runRecord = isObject(run) ? run : {}
      const runSubject = normalizeSubject(runRecord.subject)
      if (!runSubject) {
        error(
          findings,
          "unverified-run-binding",
          `${runPath}.subject`,
          "observed run needs bound subject base/tree digests",
        )
        bound = false
      } else if (
        !observedSubject ||
        runSubject.tree !== observedSubject.tree ||
        runSubject.base !== observedSubject.base
      ) {
        error(
          findings,
          "stale-run-binding",
          `${runPath}.subject`,
          "observed run subject does not match the current observed subject",
        )
        bound = false
      }
      const runPolicy = normalizeDigest(runRecord.policy_digest)
      if (!runPolicy || !DIGEST.test(runPolicy)) {
        error(
          findings,
          "unverified-run-binding",
          `${runPath}.policy_digest`,
          "observed run needs a bound policy_digest",
        )
        bound = false
      } else if (policyDigestBound && runPolicy !== observedPolicy) {
        error(
          findings,
          "stale-run-binding",
          `${runPath}.policy_digest`,
          "observed run policy_digest does not match the current policy",
        )
        bound = false
      } else if (!policyDigestBound) {
        bound = false
      }
      const runInputs = normalizeInputs(runRecord.inputs, findings, `${runPath}.inputs`)
      if (!runInputs || runInputs.size === 0) {
        error(
          findings,
          "unverified-run-binding",
          `${runPath}.inputs`,
          "observed run needs bound input digests",
        )
        bound = false
      } else if (!inputClosure || inputClosure.size === 0) {
        bound = false
      } else {
        for (const [ref, digest] of runInputs) {
          if (!inputClosure.has(ref) || inputClosure.get(ref) !== digest) {
            error(
              findings,
              "stale-run-binding",
              `${runPath}.inputs.${ref}`,
              `observed run input ${ref} does not match the current input closure`,
            )
            bound = false
          }
        }
      }
      if (!isObject(runRecord.oracle)) {
        error(
          findings,
          "unverified-run-binding",
          `${runPath}.oracle`,
          "observed run needs an explicit oracle/command identity",
        )
        bound = false
      } else if (observedOracle && !oracleMatchesRun(observedOracle, runRecord)) {
        error(
          findings,
          "oracle-mismatch",
          `${runPath}.oracle`,
          "observed run oracle/provider/command does not match the expected oracle",
        )
        bound = false
      } else if (!observedOracle) {
        bound = false
      }
      runs.set(evaluated.id, { ...evaluated, bound })
    })
  }

  const trustedProducers =
    context.trustedProducers instanceof Set
      ? [...context.trustedProducers]
      : Array.isArray(context.trustedProducers)
        ? context.trustedProducers
        : []
  const predicates = new Map<string, PredicateEntry>()
  const evidenceSubject = observedSubject ?? normalized.subject
  const bindingInputs = inputClosure
    ? [...inputClosure.entries()].map(([ref, digest]) => ({ ref, digest }))
    : context.inputs
  normalized.evidence.forEach((evidenceReceipt, index) => {
    const checked = validateReceipt(evidenceReceipt, {
      trustedProducers,
      subject: evidenceSubject,
      policyDigest: policyDigestBound ? observedPolicy : context.policyDigest,
      inputs: receiptInputBinding(bindingInputs),
    })
    if (!checked.ok) {
      for (const item of checked.errors) {
        const code =
          item.code === "untrusted_producer"
            ? "untrusted-evidence"
            : ["stale_subject", "policy_mismatch", "missing_input", "mismatched_input"].includes(item.code)
              ? "stale-evidence"
              : "invalid-evidence"
        error(findings, code, `evidence[${index}].${item.field}`, item.message)
      }
      return
    }
    const receiptRecord = isObject(evidenceReceipt) ? evidenceReceipt : {}
    if (observedOracle && !oracleMatchesEvidence(observedOracle, evidenceReceipt)) {
      error(
        findings,
        "oracle-mismatch",
        `evidence[${index}].oracle`,
        "evidence receipt harness/oracle_assertions does not match the expected oracle",
      )
    }
    if (inputClosure) {
      const receiptInputs = Array.isArray(receiptRecord.inputs) ? receiptRecord.inputs : []
      for (const input of receiptInputs) {
        const inputRecord = isObject(input) ? input : {}
        if (!nonEmpty(inputRecord.ref)) continue
        if (!inputClosure.has(inputRecord.ref)) {
          error(
            findings,
            "unverified-evidence-input",
            `evidence[${index}].inputs.${inputRecord.ref}`,
            "evidence receipt input is not in the current observed input closure",
          )
        } else if (inputClosure.get(inputRecord.ref) !== inputRecord.digest) {
          error(
            findings,
            "stale-evidence",
            `evidence[${index}].inputs.${inputRecord.ref}`,
            "evidence receipt input digest does not match the current input closure",
          )
        }
      }
    }
    const receiptResults = Array.isArray(receiptRecord.results) ? receiptRecord.results : []
    for (const result of receiptResults) {
      const resultRecord = isObject(result) ? result : {}
      if (!nonEmpty(resultRecord.id)) continue
      const resultId = resultRecord.id
      const existing = predicates.get(resultId)
      if (!existing) {
        predicates.set(resultId, { result: resultRecord.result, receiptId: receiptRecord.id })
      } else {
        error(
          findings,
          "invalid-evidence",
          `evidence.${resultId}`,
          "predicate result appears more than once across receipts",
        )
        if (existing.result !== resultRecord.result) {
          predicates.set(resultId, { result: "error", receiptId: receiptRecord.id })
        }
      }
    }
  })

  if (Array.isArray(context.requiredPredicates) && context.requiredPredicates.length > 0) {
    const gate = evaluateGate({
      receipts: normalized.evidence,
      requiredPredicates: context.requiredPredicates,
      trustedProducers,
      subject: evidenceSubject,
      policyDigest: context.policyDigest ?? null,
      inputs: receiptInputBinding(context.inputs ?? null),
      approvalRequired: context.approvalRequired === true,
      approved: context.approved === true,
    })
    if (gate.decision === "deny") error(findings, "gate-denied", "evidence", "required evidence gate denied")
    else if (gate.decision === "incomplete") error(findings, "gate-incomplete", "evidence", "required evidence gate is incomplete")
    else if (gate.decision === "requires_approval") error(findings, "requires-approval", "evidence", "required evidence gate needs explicit human approval")
  }

  // ---- dispositions -------------------------------------------------------
  const contractCriteriaRaw = contract?.criteria
  const contractObligationsRaw = contract?.obligations
  const criteriaIds = new Set(
    (Array.isArray(contractCriteriaRaw) ? contractCriteriaRaw : [])
      .map((criterion) => (isObject(criterion) && nonEmpty(criterion.id) ? criterion.id : null))
      .filter((id): id is string => id !== null),
  )
  const obligationsIds = new Set(
    (Array.isArray(contractObligationsRaw) ? contractObligationsRaw : [])
      .map((obligation) => (isObject(obligation) && nonEmpty(obligation.id) ? obligation.id : null))
      .filter((id): id is string => id !== null),
  )
  const criteriaById = indexDispositions(normalized.criteria, "criterion", criteriaIds, findings, "criterion")
  const obligationsById = indexDispositions(normalized.obligations, "obligation", obligationsIds, findings, "obligation")

  const waiverKinds = new Set(normalized.exceptions.map((exception) => exception.kind))
  const testWaiver = TEST_WAIVER_KINDS.some((kind) => waiverKinds.has(kind))

  const eligibility = normalizeEligibility(context.eligibility, findings)
  validateEligibilityRefs(findings, eligibility.criteria, runs, predicates, criteriaIds, "criteria")
  validateEligibilityRefs(findings, eligibility.obligations, runs, predicates, obligationsIds, "obligations")

  const supportSummary: {
    criteria: Record<string, SupportSummaryState>
    obligations: Record<string, SupportSummaryState>
  } = { criteria: {}, obligations: {} }
  let semanticSupportUsed = false

  for (const [id, entry] of criteriaById) {
    const path = `criteria.${id}`
    let outcomeState: CriterionOutcomeState
    if (entry.status === "pass") {
      const support = checkSupport(findings, entry.evidence_refs, path, id, {
        runs,
        predicates,
        eligibility: eligibility.criteria,
      })
      if (support.semantic > 0) semanticSupportUsed = true
      outcomeState = { kind: "verified", status: "pass", support: support.support }
    } else if (entry.status === "fail") {
      error(findings, "criterion-failed", path, `${id} did not pass`)
      outcomeState = { kind: "fail", status: "fail" }
    } else if (entry.status === "unknown") {
      error(findings, "criterion-unknown", path, `${id} outcome is unknown`)
      outcomeState = { kind: "unknown", status: "unknown" }
    } else {
      const covering = normalized.exceptions.filter(
        (exception) => testWaiverKindOf(exception) !== null && exceptionCovers(exception, id),
      )
      if (covering.length === 0) {
        error(
          findings,
          "unauthorized-waiver",
          path,
          `${id} waiver needs an authorized documentation_only or spike exception`,
        )
        outcomeState = { kind: "waived", status: "waived", exceptionKind: null }
      } else {
        const first = covering[0]
        if (first) info(findings, "waived-by-exception", path, `${id} waived by ${first.kind} approved by ${first.approved_by}`)
        outcomeState = {
          kind: "waived",
          status: "waived",
          exceptionKind: first ? testWaiverKindOf(first) : null,
        }
      }
    }
    supportSummary.criteria[id] = criterionSummaryState(outcomeState)
  }

  for (const [id, entry] of obligationsById) {
    const path = `obligations.${id}`
    let outcomeState: ObligationOutcomeState
    if (entry.disposition === "satisfied") {
      const support = checkSupport(findings, entry.evidence_refs, path, id, {
        runs,
        predicates,
        eligibility: eligibility.obligations,
      })
      if (support.semantic > 0) semanticSupportUsed = true
      outcomeState = { kind: "verified", disposition: "satisfied", support: support.support }
    } else if (entry.disposition === "violated") {
      error(findings, "obligation-violated", path, `${id} disposition is violated`)
      outcomeState = { kind: "violated", disposition: "violated" }
    } else if (entry.disposition === "unknown") {
      error(findings, "obligation-unknown", path, `${id} disposition is unknown`)
      outcomeState = { kind: "unknown", disposition: "unknown" }
    } else {
      const covering = normalized.exceptions.filter((exception) => exceptionCovers(exception, id))
      if (covering.length === 0) {
        error(findings, "unauthorized-waiver", path, `${id} waiver needs an authorized exception`)
        outcomeState = { kind: "waived", disposition: "waived", exceptionKind: null }
      } else {
        const first = covering[0]
        if (first) info(findings, "waived-by-exception", path, `${id} waived by ${first.kind} approved by ${first.approved_by}`)
        outcomeState = {
          kind: "waived",
          disposition: "waived",
          exceptionKind: first ? first.kind : null,
        }
      }
    }
    supportSummary.obligations[id] = obligationSummaryState(outcomeState)
  }

  // ---- global test evidence and exception paths -------------------------
  const passingRun = [...runs.values()].some((run) => run.outcome === "passed")
  const passingPredicate = [...predicates.values()].some((predicate) => predicate.result === "pass")
  if (!passingRun && !passingPredicate && !testWaiver) {
    if (semanticSupportUsed) {
      info(
        findings,
        "semantic-support-only",
        "evidence",
        "no deterministic passing test evidence; dispositions rely on explicit semantic judgment, not deterministic proof",
      )
    } else {
      error(
        findings,
        "missing-test-evidence",
        "evidence",
        "no observed passing test run or trusted passing predicate",
      )
    }
  }
  if (waiverKinds.has("documentation_only")) {
    for (const file of normalized.changed_files) {
      if (!isDocumentationPath(file)) {
        error(
          findings,
          "documentation-only-scope",
          `changed_files.${file}`,
          "documentation_only exception only covers documentation paths",
        )
      }
    }
  }
  if (waiverKinds.has("legacy_characterization")) {
    const hasTestChange = normalized.changed_files.some((file) => TEST_PATH.test(file))
    if (!hasTestChange) {
      error(
        findings,
        "characterization-test-missing",
        "changed_files",
        "legacy_characterization requires a characterization test path",
      )
    }
  }
  if (waiverKinds.has("behavioral_refactor") && !passingRun && !passingPredicate) {
    // already covered by missing-test-evidence when no doc/spike waiver; keep explicit for reviewers
    error(findings, "missing-test-evidence", "evidence", "behavioral_refactor requires passing test evidence")
  }

  // ---- chronology (evidence only, never a quality grade) ----------------
  let observedChronology: ObservedChronology | null = null
  if (nonEmpty(context.transcript)) {
    const readSignature = dependencies.readTddSignature
    if (typeof readSignature !== "function") {
      throw new Error("implementation receipt projection requires an injected TDD signature reader for observed transcripts")
    }
    const observed = readSignature(context.transcript)
    observedChronology = {
      test_first: observed.testFirst,
      red_before_implementation: observed.redBeforeImplementation,
      version: observed.version,
      source: "observed",
    }
  } else if (normalized.chronology && Object.keys(normalized.chronology).length > 0) {
    error(findings, "unverified-chronology", "chronology", "chronology claims need an observed transcript")
  }
  if (observedChronology && normalized.chronology) {
    const chronologyKeys: ReadonlyArray<"test_first" | "red_before_implementation"> = [
      "test_first",
      "red_before_implementation",
    ]
    for (const key of chronologyKeys) {
      if (
        normalized.chronology[key] !== undefined &&
        normalized.chronology[key] !== observedChronology[key]
      ) {
        error(
          findings,
          "mismatched-chronology",
          `chronology.${key}`,
          `claimed ${key} contradicts the observed transcript`,
        )
      }
    }
  }

  const canonicalReceipt: CanonicalImplementationReceipt = {
    schema_version: SCHEMA_VERSION,
    producer: { ...PRODUCER },
    id: normalized.id,
    created_at: normalized.created_at,
    spec: normalized.spec,
    prompt: normalized.prompt,
    contract: normalized.contract,
    subject: normalized.subject,
    changed_files: [...new Set(normalized.changed_files)].sort(),
    read_dependencies: [...normalized.read_dependencies].sort((a, b) => a.path.localeCompare(b.path)),
    criteria: [...normalized.criteria].sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true })),
    obligations: [...normalized.obligations].sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true })),
    exceptions: normalized.exceptions,
    evidence_summary: {
      receipts: normalized.evidence.length,
      predicates: [...predicates.entries()]
        .map(([id, entry]) => ({ id, result: entry.result }))
        .sort((a, b) => a.id.localeCompare(b.id)),
      runs: [...runs.values()]
        .map((run) => ({ id: run.id, outcome: run.outcome, passed: run.passed }))
        .sort((a, b) => a.id.localeCompare(b.id)),
    },
    support_summary: supportSummary,
    advisory_limits: "semantic support is an explicit judgment, not deterministic proof; quality_claim stays not_claimed",
    chronology: observedChronology ?? {
      test_first: "unknown",
      red_before_implementation: "unknown",
      source: "unknown",
    },
    quality_claim: "not_claimed",
    semantic_equivalence: "unknown",
  }
  return { ok: !findings.some((finding) => finding.level === "error"), findings, receipt: canonicalReceipt }
}

export const validateImplementationReceipt = projectImplementationReceipt

export function renderImplementationReceipt(result: unknown): string {
  if (!isObject(result) || !Array.isArray(result.findings)) {
    throw new Error("renderImplementationReceipt requires a versioned receipt result")
  }
  const receipt = result.receipt
  if (receipt !== null && (!isObject(receipt) || receipt.schema_version !== SCHEMA_VERSION)) {
    throw new Error("renderImplementationReceipt requires a versioned receipt result")
  }
  const lines: string[] = []
  if (isObject(receipt)) {
    const receiptSpecId = fieldOf(receipt.spec, "id")
    const receiptSpecDigest = fieldOf(receipt.spec, "digest")
    const receiptPromptDigest = fieldOf(receipt.prompt, "body_digest")
    const receiptContractDigest = fieldOf(receipt.contract, "digest")
    const receiptSubjectTree = fieldOf(receipt.subject, "tree")
    const changedFiles = Array.isArray(receipt.changed_files) ? receipt.changed_files : []
    const chronology = isObject(receipt.chronology) ? receipt.chronology : {}
    lines.push(
      `ImplementationReceipt ${String(receiptSpecId ?? "?")} — ${result.ok ? "OK" : "FINDINGS"}`,
      `spec: ${String(receiptSpecDigest)} | prompt: ${String(receiptPromptDigest)} | contract: ${String(receiptContractDigest)}`,
      `subject: ${String(receiptSubjectTree)} | changed: ${changedFiles.length} | quality_claim: ${String(receipt.quality_claim)}`,
      `chronology: test_first=${String(chronology.test_first)} red_before_implementation=${String(chronology.red_before_implementation)} (evidence only)`,
    )
  } else {
    lines.push(`ImplementationReceipt — ${result.ok ? "OK" : "FINDINGS"}`)
  }
  for (const finding of result.findings) {
    const record = isObject(finding) ? finding : {}
    lines.push(
      `[${String(record.level)}] ${String(record.code)} ${String(record.path)} — ${String(record.message)}`,
    )
  }
  if (result.findings.length === 0) lines.push("no findings")
  return `${lines.join("\n")}\n`
}
