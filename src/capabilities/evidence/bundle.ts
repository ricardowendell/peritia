// bundle.ts — pure, effect-free strict-TypeScript contract for the versioned
// portable evidence directory bundle manifest (SPEC-0223 / ADR-0015).
//
// The pure module owns the 1.0.0 manifest shape/validation, deterministic
// bundle identity, export manifest projection, read-only inspection projection
// and deterministic result rendering/exit mapping. It performs no filesystem,
// process, git, network, clock, randomness or model access; callers supply
// normalized observed facts. Persistence, copying or structural validity never
// uplifts provenance, current eligibility or authorization: every result keeps
// `enforce_eligible: false` and `authorization: none` assessment data only.
// The module does not duplicate the EvidenceReceipt schema; packet/receipt
// artifacts inside a bundle are validated through the existing contract/gate/
// store validators and keep schema version 1.0.0.

import { createHash } from "node:crypto"
import {
  SCHEMA_VERSION as EVIDENCE_SCHEMA_VERSION,
  canonical,
  isValidReceiptTimestamp,
  validateReceiptStructure,
} from "./contract.ts"
import { digestOf, validatePacket } from "./review-gate.ts"
import {
  classifyRecordLineage,
  classifyStoreManifest,
  validateDigestValue,
  validateStoreRelativePath,
  type StoreManifest,
} from "./store.ts"

export const BUNDLE_CONTRACT_VERSION = "1.0.0"
export const BUNDLE_SCHEMA_VERSION = "1.0.0"
export const SUPPORTED_BUNDLE_VERSIONS = Object.freeze(["1.0.0"] as const)
export const BUNDLE_KIND = "peritia-evidence-bundle"
export const BUNDLE_MANIFEST_FILE = "bundle-manifest.json"
export const BUNDLE_SOURCE_MANIFEST_FILE = "store-manifest.json"
export const BUNDLE_RESULT_SCHEMA = "peritia/evidence-bundle-result/1"
export const BUNDLE_PRODUCER = Object.freeze({ name: "peritia-evidence-bundle", version: "1.0.0" })
export const BUNDLE_AUTHORIZATION =
  "none — assessment data only; never approval or an enforced gate allow"
export const BUNDLE_DIGEST_ALGORITHM = "sha256"
export const BUNDLE_DIGEST_DOMAINS = Object.freeze(["exact-bytes", "canonical-json"] as const)
export type BundleDigestDomain = (typeof BUNDLE_DIGEST_DOMAINS)[number]

export const MAX_BUNDLE_ENTRIES = 512
export const MAX_BUNDLE_ARTIFACT_BYTES = 4 * 1024 * 1024
export const MAX_BUNDLE_TOTAL_BYTES = 16 * 1024 * 1024
export const MAX_BUNDLE_MANIFEST_BYTES = 1024 * 1024

export const BUNDLE_ARTIFACT_ROLES = Object.freeze(["source-manifest", "packet", "receipt"] as const)
export type BundleArtifactRole = (typeof BUNDLE_ARTIFACT_ROLES)[number]

export const BUNDLE_OMISSION_CODES = Object.freeze([
  "raw-logs-excluded",
  "secrets-credentials-excluded",
  "source-contents-excluded",
  "transcripts-excluded",
  "unlisted-store-files-excluded",
] as const)

const DIGEST_PATTERN = /^sha256:[0-9a-f]{64}$/
const SAFE_SEGMENT_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/

export type BundleDigest = {
  readonly algorithm: "sha256"
  readonly domain: BundleDigestDomain
  readonly value: string
}

export type BundleArtifactProvenance = {
  readonly source: "peritia-project-local-evidence-store"
  readonly run_id: string
  readonly source_ref: string
}

export type BundleArtifactEntry = {
  readonly path: string
  readonly role: BundleArtifactRole
  readonly id: string | null
  readonly media_type: "application/json"
  readonly size: number
  readonly digest: BundleDigest
  readonly canonical_json_digest: BundleDigest
  readonly provenance: BundleArtifactProvenance
}

export type BundleLineageParent = {
  readonly receipt_id: string
  readonly kind: "receipt" | "artifact"
  readonly id: string
  readonly digest: string
  readonly resolved: boolean
}

export type BundleLineageOmission = {
  readonly code: string
  readonly detail: string
  readonly ref: string
}

export type BundleOmission = {
  readonly code: string
  readonly detail: string
  readonly scope: string
}

export type BundleUnknown = {
  readonly code: string
  readonly detail: string
  readonly ref: string | null
}

export type BundleAssessmentContext = {
  readonly mode: "assessment"
  readonly enforced: false
  readonly authorization: string
}

export type EvidenceBundleManifest = {
  readonly schema_version: "1.0.0"
  readonly kind: "peritia-evidence-bundle"
  readonly bundle_id: string
  readonly created_at: string
  readonly producer: { readonly name: string; readonly version: string }
  readonly supported_versions: readonly string[]
  readonly original_provenance: {
    readonly source_kind: "peritia-project-local-evidence-store"
    readonly store_layout_version: string
    readonly run_id: string
    readonly source_manifest: {
      readonly path: string
      readonly exact_bytes_digest: string
      readonly canonical_json_digest: string
    }
    readonly source_created_at: string
    readonly original_producers: readonly { readonly name: string; readonly version: string }[]
  }
  readonly subject: {
    readonly base: string | null
    readonly head: string | null
    readonly working_tree_digest: string | null
    readonly reviewed_subject_digest: string
  }
  readonly policy_digest: string
  readonly spec: {
    readonly id: string
    readonly digest: string
    readonly scope: readonly string[]
  }
  readonly digest_algorithm: "sha256"
  readonly digest_domains: readonly ["exact-bytes", "canonical-json"]
  readonly scope: {
    readonly kind: "single-run-evidence"
    readonly run_id: string
    readonly selection: "store-manifest-references-only"
    readonly paths: readonly string[]
  }
  readonly artifacts: readonly BundleArtifactEntry[]
  readonly lineage: {
    readonly status: "complete" | "unknown"
    readonly parents: readonly BundleLineageParent[]
    readonly omissions: readonly BundleLineageOmission[]
  }
  readonly omissions: readonly BundleOmission[]
  readonly unknowns: readonly BundleUnknown[]
  readonly assessment_vs_enforced: BundleAssessmentContext
  readonly authorization: string
}

export type BundleError = {
  readonly code: string
  readonly field: string
  readonly message: string
}

export type BundleManifestValidation = {
  readonly ok: boolean
  readonly errors: readonly BundleError[]
  readonly manifest: EvidenceBundleManifest | null
}

export type BundleFinding = {
  readonly code: string
  readonly message: string
  readonly path: string | null
}

export type BundleExportResult = {
  readonly schema: typeof BUNDLE_RESULT_SCHEMA
  readonly contract_version: string
  readonly verb: "export"
  readonly outcome: "exported" | "refused" | "error"
  readonly exit_code: 0 | 1 | 2
  readonly query_only: false
  readonly authorization: string
  readonly enforce_eligible: false
  readonly assessment_vs_enforced: BundleAssessmentContext
  readonly run_id: string | null
  readonly bundle: {
    readonly schema_version: string | null
    readonly bundle_id: string | null
    readonly manifest_path: string | null
    readonly entry_count: number
    readonly byte_size: number
    readonly entries: readonly BundleResultEntry[]
  }
  readonly recovery_required: boolean
  readonly cleanup: {
    readonly staging_removed: boolean | null
    readonly output_removed: boolean | null
    readonly state: "clean" | "restored" | "recovery-required" | "not-started"
  }
  readonly findings: readonly BundleFinding[]
  readonly error: { readonly code: string; readonly message: string } | null
}

export type BundleResultEntry = {
  readonly path: string
  readonly role: BundleArtifactRole
  readonly id: string | null
  readonly size: number
  readonly digest: string
  readonly canonical_json_digest: string
}

export type BundleInspectionResult = {
  readonly schema: typeof BUNDLE_RESULT_SCHEMA
  readonly contract_version: string
  readonly verb: "inspect-bundle"
  readonly outcome: "valid" | "findings" | "error"
  readonly exit_code: 0 | 1 | 2
  readonly query_only: true
  readonly authorization: string
  readonly enforce_eligible: false
  readonly bundle: {
    readonly schema_version: string | null
    readonly kind: string | null
    readonly bundle_id: string | null
    readonly created_at: string | null
    readonly producer: { readonly name: string; readonly version: string } | null
    readonly supported_versions: readonly string[]
    readonly original_provenance: Record<string, unknown> | null
    readonly subject: Record<string, unknown> | null
    readonly policy_digest: string | null
    readonly spec: Record<string, unknown> | null
    readonly digest_algorithm: string | null
    readonly digest_domains: readonly string[]
    readonly scope: Record<string, unknown> | null
    readonly lineage: Record<string, unknown> | null
    readonly omissions: readonly BundleOmission[]
    readonly unknowns: readonly BundleUnknown[]
    readonly assessment_vs_enforced: BundleAssessmentContext | null
  }
  readonly artifacts: readonly BundleResultEntry[]
  readonly integrity: "valid" | "findings"
  readonly recorded_provenance: {
    readonly status: "recorded" | "invalid"
    readonly level: "declared"
    readonly authorization: string
    readonly original_provenance: Record<string, unknown> | null
  }
  readonly applicability: {
    readonly status: "unknown" | "current" | "stale" | "mismatched" | "invalid"
    readonly current_supplied: boolean
    readonly supplied_fields: readonly string[]
    readonly states: {
      readonly subject: "unknown" | "match" | "mismatch" | "invalid"
      readonly policy: "unknown" | "match" | "mismatch" | "invalid"
      readonly spec: "unknown" | "match" | "mismatch" | "invalid"
      readonly inputs: "unknown" | "match" | "mismatch" | "invalid"
      readonly tool_version: "unknown" | "match" | "mismatch" | "invalid"
    }
  }
  readonly authorization_status: string
  readonly findings: readonly BundleFinding[]
  readonly error: { readonly code: string; readonly message: string } | null
}

export type BundleCurrentObligation = {
  readonly id: string
  readonly kind: string
  readonly statement: string | null
  readonly task: string | null
  readonly spec: string | null
}

export type BundleCurrentBinding = {
  readonly obligation: string
  readonly predicate: string
  readonly confirmed: boolean | null
  readonly confirmedBy: string | null
  readonly scope: readonly string[] | null
}

export type BundleCurrentException = {
  readonly predicate: string
  readonly subjectDigest: string
  readonly specDigest: string
  readonly scope: readonly string[]
  readonly reason: string
  readonly authorizedBy: string
  readonly expiresAt: string | null
}

export type NormalizedBundleCurrent = {
  readonly supplied: boolean
  readonly suppliedFields: readonly string[]
  readonly subject: {
    readonly base: string | null
    readonly head: string | null
    readonly workingTreeDigest: string | null
    readonly reviewedSubjectDigest: string | null
  } | null
  readonly policyDigest: string | null
  readonly spec: {
    readonly id: string | null
    readonly digest: string | null
    readonly scope: readonly string[] | null
  } | null
  readonly trustedProducers: readonly string[] | null
  readonly requiredChecks: readonly string[] | null
  readonly authorizedExceptions: readonly BundleCurrentException[] | null
  readonly obligations: readonly BundleCurrentObligation[] | null
  readonly bindings: readonly BundleCurrentBinding[] | null
  readonly inputs: readonly { readonly ref: string; readonly digest: string }[] | null
  readonly now: string | null
}

// ---------------------------------------------------------------------------
// Small pure helpers

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0
}

function isDigestString(value: unknown): value is string {
  return typeof value === "string" && DIGEST_PATTERN.test(value)
}

function compareText(left: string, right: string): number {
  return left === right ? 0 : left < right ? -1 : 1
}

function isSafeBundlePath(value: unknown): value is string {
  if (!isNonEmptyString(value)) return false
  if (value.includes("\\") || value.includes("\0")) return false
  const segments = value.split("/")
  if (segments.length === 0) return false
  for (const segment of segments) {
    if (!SAFE_SEGMENT_PATTERN.test(segment)) return false
    if (segment === "." || segment === "..") return false
  }
  return validateStoreRelativePath(value).ok
}

function isBundleArtifactRole(value: unknown): value is BundleArtifactRole {
  return value === "source-manifest" || value === "packet" || value === "receipt"
}

function recordValue(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {}
}

function stringValue(value: unknown): string {
  return typeof value === "string" ? value : ""
}

function nullableStringValue(value: unknown): string | null {
  if (value === null) return null
  return typeof value === "string" ? value : null
}

function stringListValue(value: unknown): string[] {
  const out: string[] = []
  if (Array.isArray(value)) {
    for (const item of value) {
      if (typeof item === "string") out.push(item)
    }
  }
  return out
}

function extractValidatedManifest(value: Record<string, unknown>): EvidenceBundleManifest {
  const original = recordValue(value.original_provenance)
  const sourceManifest = recordValue(original.source_manifest)
  const producers: Array<{ name: string; version: string }> = []
  if (Array.isArray(original.original_producers)) {
    for (const raw of original.original_producers) {
      if (!isRecord(raw)) continue
      producers.push({ name: stringValue(raw.name), version: stringValue(raw.version) })
    }
  }
  const subject = recordValue(value.subject)
  const spec = recordValue(value.spec)
  const scope = recordValue(value.scope)
  const artifacts: BundleArtifactEntry[] = []
  if (Array.isArray(value.artifacts)) {
    for (const raw of value.artifacts) {
      if (!isRecord(raw)) continue
      const digest = recordValue(raw.digest)
      const canonicalDigest = recordValue(raw.canonical_json_digest)
      const provenance = recordValue(raw.provenance)
      const role: BundleArtifactRole = isBundleArtifactRole(raw.role) ? raw.role : "packet"
      artifacts.push({
        path: stringValue(raw.path),
        role,
        id: nullableStringValue(raw.id),
        media_type: "application/json",
        size: typeof raw.size === "number" ? raw.size : 0,
        digest: { algorithm: "sha256", domain: "exact-bytes", value: stringValue(digest.value) },
        canonical_json_digest: {
          algorithm: "sha256",
          domain: "canonical-json",
          value: stringValue(canonicalDigest.value),
        },
        provenance: {
          source: "peritia-project-local-evidence-store",
          run_id: stringValue(provenance.run_id),
          source_ref: stringValue(provenance.source_ref),
        },
      })
    }
  }
  const lineageRaw = recordValue(value.lineage)
  const parents: BundleLineageParent[] = []
  if (Array.isArray(lineageRaw.parents)) {
    for (const raw of lineageRaw.parents) {
      if (!isRecord(raw)) continue
      const kind = raw.kind === "artifact" ? "artifact" : "receipt"
      parents.push({
        receipt_id: stringValue(raw.receipt_id),
        kind,
        id: stringValue(raw.id),
        digest: stringValue(raw.digest),
        resolved: raw.resolved === true,
      })
    }
  }
  const lineageOmissions: BundleLineageOmission[] = []
  if (Array.isArray(lineageRaw.omissions)) {
    for (const raw of lineageRaw.omissions) {
      if (!isRecord(raw)) continue
      lineageOmissions.push({
        code: stringValue(raw.code),
        detail: stringValue(raw.detail),
        ref: stringValue(raw.ref),
      })
    }
  }
  const omissions: BundleOmission[] = []
  if (Array.isArray(value.omissions)) {
    for (const raw of value.omissions) {
      if (!isRecord(raw)) continue
      omissions.push({
        code: stringValue(raw.code),
        detail: stringValue(raw.detail),
        scope: stringValue(raw.scope),
      })
    }
  }
  const unknowns: BundleUnknown[] = []
  if (Array.isArray(value.unknowns)) {
    for (const raw of value.unknowns) {
      if (!isRecord(raw)) continue
      unknowns.push({
        code: stringValue(raw.code),
        detail: stringValue(raw.detail),
        ref: nullableStringValue(raw.ref),
      })
    }
  }
  const assessment = recordValue(value.assessment_vs_enforced)
  const subjectBase = nullableStringValue(subject.base)
  const subjectHead = nullableStringValue(subject.head)
  const subjectWorking = nullableStringValue(subject.working_tree_digest)
  return {
    schema_version: BUNDLE_SCHEMA_VERSION,
    kind: BUNDLE_KIND,
    bundle_id: stringValue(value.bundle_id),
    created_at: stringValue(value.created_at),
    producer: { name: stringValue(recordValue(value.producer).name), version: stringValue(recordValue(value.producer).version) },
    supported_versions: stringListValue(value.supported_versions),
    original_provenance: {
      source_kind: "peritia-project-local-evidence-store",
      store_layout_version: stringValue(original.store_layout_version),
      run_id: stringValue(original.run_id),
      source_manifest: {
        path: stringValue(sourceManifest.path),
        exact_bytes_digest: stringValue(sourceManifest.exact_bytes_digest),
        canonical_json_digest: stringValue(sourceManifest.canonical_json_digest),
      },
      source_created_at: stringValue(original.source_created_at),
      original_producers: producers,
    },
    subject: {
      base: subjectBase,
      head: subjectHead,
      working_tree_digest: subjectWorking,
      reviewed_subject_digest: stringValue(subject.reviewed_subject_digest),
    },
    policy_digest: stringValue(value.policy_digest),
    spec: {
      id: stringValue(spec.id),
      digest: stringValue(spec.digest),
      scope: stringListValue(spec.scope),
    },
    digest_algorithm: BUNDLE_DIGEST_ALGORITHM,
    digest_domains: [...BUNDLE_DIGEST_DOMAINS],
    scope: {
      kind: "single-run-evidence",
      run_id: stringValue(scope.run_id),
      selection: "store-manifest-references-only",
      paths: stringListValue(scope.paths),
    },
    artifacts,
    lineage: {
      status: lineageRaw.status === "unknown" ? "unknown" : "complete",
      parents,
      omissions: lineageOmissions,
    },
    omissions,
    unknowns,
    assessment_vs_enforced: {
      mode: "assessment",
      enforced: false,
      authorization: stringValue(assessment.authorization),
    },
    authorization: stringValue(value.authorization),
  }
}

export function exactBytesDigestOf(bytes: Buffer | string): string {
  const buffer = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes, "utf8")
  return `sha256:${createHash("sha256").update(buffer).digest("hex")}`
}

export function canonicalJsonDigestOf(value: unknown): string {
  return digestOf(value)
}

export function bundleDigest(
  domain: BundleDigestDomain,
  value: string,
): BundleDigest {
  return { algorithm: BUNDLE_DIGEST_ALGORITHM, domain, value }
}

export function defaultBundleOmissions(): readonly BundleOmission[] {
  const base: BundleOmission[] = [
    {
      code: "raw-logs-excluded",
      detail: "Raw logs are excluded by default; no inclusion flag is exposed in this slice.",
      scope: "bundle",
    },
    {
      code: "secrets-credentials-excluded",
      detail:
        "Secrets and credentials are excluded by default; redaction/leak checks are best-effort, not a guarantee or DLP claim.",
      scope: "bundle",
    },
    {
      code: "source-contents-excluded",
      detail: "Source-file contents are excluded by default; only allowlisted evidence records are copied.",
      scope: "bundle",
    },
    {
      code: "transcripts-excluded",
      detail: "Transcript contents are excluded by default; no inclusion flag is exposed in this slice.",
      scope: "bundle",
    },
    {
      code: "unlisted-store-files-excluded",
      detail:
        "Only store-manifest-referenced packet/receipt artifacts and the source store manifest are exported; other store files are omitted.",
      scope: "source-store",
    },
  ]
  return base.sort((left, right) => compareText(left.code, right.code))
}

// ---------------------------------------------------------------------------
// Sensitive-content detection. This guard MIRRORS (does not import) the
// existing best-effort redaction/leak pattern families in
// src/capabilities/evidence/context/primitives.ts and
// scripts/lib/release-archive.mjs; tests tie representative overlapping
// families together as a drift check. It is a high-confidence fail-closed
// guard, never an exhaustive DLP claim.

const SENSITIVE_PATTERNS: ReadonlyArray<{ readonly label: string; readonly pattern: RegExp }> = [
  { label: "private key material", pattern: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP |ENCRYPTED )?PRIVATE KEY-----/ },
  { label: "pem block", pattern: /-----BEGIN[\s\S]*?-----END[^-]*-----/ },
  { label: "AWS access key id", pattern: /\bAKIA[0-9A-Z]{16}\b/ },
  { label: "GitHub token", pattern: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/ },
  { label: "provider token", pattern: /\b(?:sk|pk|rk|gh[pousr]|xox[baprs]|AKIA|ASIA)[A-Za-z0-9_-]{8,}\b/ },
  { label: "API key token", pattern: /\bsk-[A-Za-z0-9]{20,}\b/ },
  { label: "Slack token", pattern: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/ },
  { label: "bearer/basic auth", pattern: /\b(?:Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{6,}/i },
  {
    label: "credential assignment",
    pattern:
      /\b(?:api[_-]?key|secret[_-]?key|access[_-]?token|token|secret|password|passwd|authorization|cookie)\b\s*[:=]\s*[^\s,;"']+/i,
  },
  {
    label: "credential-like assignment",
    pattern:
      /\b(?:api[_-]?key|secret[_-]?key|access[_-]?token|client[_-]?secret|password)\b\s*[:=]\s*["'][A-Za-z0-9+/=_-]{16,}["']/i,
  },
  {
    label: "credential-like assignment",
    pattern:
      /["']?(?:api[_-]?key|secret[_-]?key|access[_-]?token|client[_-]?secret|password|passwd|token)["']?\s*[:=]\s*["']?[A-Za-z0-9+/=_-]{8,}/i,
  },
]

export function findSensitiveContent(text: string): readonly string[] {
  const labels: string[] = []
  for (const check of SENSITIVE_PATTERNS) {
    if (check.pattern.test(text)) labels.push(check.label)
  }
  return [...new Set(labels)].sort(compareText)
}

export function containsSensitiveContent(text: string): boolean {
  return findSensitiveContent(text).length > 0
}

// ---------------------------------------------------------------------------
// Manifest validation (published JSON Schema parity + semantic rules)

function pushError(
  errors: BundleError[],
  code: string,
  field: string,
  message: string,
): void {
  errors.push({ code, field, message })
}

function checkUnknownKeys(
  errors: BundleError[],
  value: Record<string, unknown>,
  allowed: readonly string[],
  field: string,
): void {
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) {
      pushError(errors, "unknown_field", field ? `${field}.${key}` : key, `unknown field ${key}`)
    }
  }
}

function requireKey(
  errors: BundleError[],
  value: Record<string, unknown>,
  key: string,
  field: string,
): void {
  if (!Object.prototype.hasOwnProperty.call(value, key)) {
    pushError(errors, "missing_required_field", field ? `${field}.${key}` : key, `${key} is required`)
  }
}

function checkNonEmptyString(
  errors: BundleError[],
  value: unknown,
  field: string,
  code: string,
): boolean {
  if (!isNonEmptyString(value)) {
    pushError(errors, code, field, `${field} must be a non-empty string`)
    return false
  }
  return true
}

function checkDigestValue(
  errors: BundleError[],
  value: unknown,
  field: string,
  code: string,
): boolean {
  const checked = validateDigestValue(value)
  if (!checked.ok) {
    pushError(errors, code, field, `${field} ${checked.detail}`)
    return false
  }
  return true
}

function checkNullableDigest(
  errors: BundleError[],
  value: unknown,
  field: string,
  code: string,
): boolean {
  if (value === null) return true
  return checkDigestValue(errors, value, field, code)
}

function checkProducer(
  errors: BundleError[],
  value: unknown,
  field: string,
): boolean {
  if (!isRecord(value)) {
    pushError(errors, "invalid_producer", field, `${field} must be an object`)
    return false
  }
  checkUnknownKeys(errors, value, ["name", "version"], field)
  requireKey(errors, value, "name", field)
  requireKey(errors, value, "version", field)
  checkNonEmptyString(errors, value.name, `${field}.name`, "invalid_producer")
  checkNonEmptyString(errors, value.version, `${field}.version`, "invalid_producer")
  return true
}

function checkBundleDigestObject(
  errors: BundleError[],
  value: unknown,
  field: string,
  expectedDomain: BundleDigestDomain,
): boolean {
  if (!isRecord(value)) {
    pushError(errors, "invalid_digest", field, `${field} must be an object`)
    return false
  }
  checkUnknownKeys(errors, value, ["algorithm", "domain", "value"], field)
  requireKey(errors, value, "algorithm", field)
  requireKey(errors, value, "domain", field)
  requireKey(errors, value, "value", field)
  let ok = true
  if (value.algorithm !== BUNDLE_DIGEST_ALGORITHM) {
    pushError(errors, "invalid_digest_algorithm", `${field}.algorithm`, "digest algorithm must be sha256")
    ok = false
  }
  if (value.domain !== expectedDomain) {
    pushError(
      errors,
      "invalid_digest_domain",
      `${field}.domain`,
      `digest domain must be ${expectedDomain}`,
    )
    ok = false
  }
  if (!checkDigestValue(errors, value.value, `${field}.value`, "invalid_digest")) ok = false
  return ok
}

function validateArtifacts(
  errors: BundleError[],
  artifacts: unknown,
): void {
  if (!Array.isArray(artifacts)) {
    pushError(errors, "invalid_artifacts", "artifacts", "artifacts must be an array")
    return
  }
  if (artifacts.length > MAX_BUNDLE_ENTRIES) {
    pushError(
      errors,
      "entry_limit_exceeded",
      "artifacts",
      `artifacts exceeds maximum ${MAX_BUNDLE_ENTRIES} entries`,
    )
  }
  const seenPaths = new Set<string>()
  const seenIds = new Map<string, BundleArtifactEntry>()
  const seenRoles = new Map<string, number>()
  let previousPath: string | null = null
  let totalSize = 0
  for (const [index, raw] of artifacts.entries()) {
    const field = `artifacts[${index}]`
    if (!isRecord(raw)) {
      pushError(errors, "invalid_artifact_entry", field, "artifact entry must be an object")
      continue
    }
    checkUnknownKeys(
      errors,
      raw,
      [
        "path",
        "role",
        "id",
        "media_type",
        "size",
        "digest",
        "canonical_json_digest",
        "provenance",
      ],
      field,
    )
    for (const key of ["path", "role", "id", "media_type", "size", "digest", "canonical_json_digest", "provenance"]) {
      requireKey(errors, raw, key, field)
    }
    if (isNonEmptyString(raw.path)) {
      const validated = validateStoreRelativePath(raw.path)
      if (!validated.ok) {
        pushError(
          errors,
          validated.reason === "traversal-segment"
            ? "path_traversal"
            : validated.reason === "absolute-path"
              ? "absolute_path"
              : validated.reason === "backslash-separator"
                ? "backslash_separator"
                : validated.reason === "symlink-marker"
                  ? "symlink_marker"
                  : "invalid_path",
          `${field}.path`,
          `artifact path is invalid: ${validated.reason}: ${validated.detail}`,
        )
      } else {
        if (!isSafeBundlePath(raw.path)) {
          pushError(errors, "invalid_path", `${field}.path`, "artifact path must be a safe bundle-relative path")
        }
        if (seenPaths.has(raw.path)) {
          pushError(errors, "duplicate_artifact_path", `${field}.path`, `duplicate artifact path ${raw.path}`)
        }
        seenPaths.add(raw.path)
        if (previousPath !== null && compareText(previousPath, raw.path) > 0) {
          pushError(errors, "unsorted_artifacts", `${field}.path`, "artifact entries must be sorted by path")
        }
        previousPath = raw.path
      }
    } else {
      pushError(errors, "invalid_path", `${field}.path`, "artifact path must be a non-empty string")
    }
    if (!isBundleArtifactRole(raw.role)) {
      pushError(
        errors,
        "invalid_artifact_role",
        `${field}.role`,
        `role must be one of ${BUNDLE_ARTIFACT_ROLES.join(", ")}`,
      )
    } else {
      const role: BundleArtifactRole = raw.role
      seenRoles.set(role, (seenRoles.get(role) ?? 0) + 1)
      if (role === "receipt") {
        if (!isNonEmptyString(raw.id)) {
          pushError(errors, "missing_receipt_id", `${field}.id`, "receipt artifacts require a non-empty id")
        }
      } else if (raw.id !== null) {
        pushError(errors, "invalid_artifact_id", `${field}.id`, `${role} artifacts must set id to null`)
      }
      if (isNonEmptyString(raw.path)) {
        if (role === "source-manifest" && raw.path !== BUNDLE_SOURCE_MANIFEST_FILE) {
          pushError(
            errors,
            "invalid_artifact_path",
            `${field}.path`,
            `source-manifest path must be ${BUNDLE_SOURCE_MANIFEST_FILE}`,
          )
        }
        if (role === "packet" && !raw.path.startsWith("artifacts/")) {
          pushError(errors, "invalid_artifact_path", `${field}.path`, "packet path must be under artifacts/")
        }
        if (role === "receipt" && !raw.path.startsWith("receipts/")) {
          pushError(errors, "invalid_artifact_path", `${field}.path`, "receipt path must be under receipts/")
        }
      }
    }
    if (raw.media_type !== "application/json") {
      pushError(errors, "invalid_media_type", `${field}.media_type`, "media_type must be application/json")
    }
    if (typeof raw.size !== "number" || !Number.isSafeInteger(raw.size) || raw.size < 0) {
      pushError(errors, "invalid_size", `${field}.size`, "size must be a non-negative safe integer")
    } else {
      if (raw.size > MAX_BUNDLE_ARTIFACT_BYTES) {
        pushError(
          errors,
          "size_exceeded",
          `${field}.size`,
          `artifact size ${raw.size} exceeds maximum ${MAX_BUNDLE_ARTIFACT_BYTES}`,
        )
      }
      totalSize += raw.size
    }
    checkBundleDigestObject(errors, raw.digest, `${field}.digest`, "exact-bytes")
    checkBundleDigestObject(errors, raw.canonical_json_digest, `${field}.canonical_json_digest`, "canonical-json")
    if (!isRecord(raw.provenance)) {
      pushError(errors, "invalid_provenance", `${field}.provenance`, "provenance must be an object")
    } else {
      checkUnknownKeys(errors, raw.provenance, ["source", "run_id", "source_ref"], `${field}.provenance`)
      for (const key of ["source", "run_id", "source_ref"]) {
        requireKey(errors, raw.provenance, key, `${field}.provenance`)
      }
      if (raw.provenance.source !== "peritia-project-local-evidence-store") {
        pushError(
          errors,
          "invalid_provenance",
          `${field}.provenance.source`,
          "provenance source must be peritia-project-local-evidence-store",
        )
      }
      checkNonEmptyString(errors, raw.provenance.run_id, `${field}.provenance.run_id`, "invalid_provenance")
      checkNonEmptyString(errors, raw.provenance.source_ref, `${field}.provenance.source_ref`, "invalid_provenance")
    }
    if (isNonEmptyString(raw.role) && raw.role === "receipt" && isNonEmptyString(raw.id)) {
      const existing = seenIds.get(raw.id)
      if (existing !== undefined) {
        const firstPath = existing.path
        const samePath = firstPath === raw.path
        const sameDigest =
          isRecord(existing.digest) &&
          isRecord(raw.digest) &&
          existing.digest.value === raw.digest.value
        pushError(
          errors,
          samePath && sameDigest ? "duplicate_receipt_id" : "conflicting_receipt_id",
          `${field}.id`,
          `duplicate or conflicting receipt id ${raw.id}`,
        )
      } else if (isNonEmptyString(raw.path)) {
        const fakeDigest = isRecord(raw.digest) && typeof raw.digest.value === "string" ? raw.digest.value : ""
        seenIds.set(raw.id, {
          path: raw.path,
          role: "receipt",
          id: raw.id,
          media_type: "application/json",
          size: typeof raw.size === "number" ? raw.size : 0,
          digest: bundleDigest("exact-bytes", fakeDigest),
          canonical_json_digest: bundleDigest("canonical-json", fakeDigest),
          provenance: {
            source: "peritia-project-local-evidence-store",
            run_id: isRecord(raw.provenance) && typeof raw.provenance.run_id === "string" ? raw.provenance.run_id : "",
            source_ref: isRecord(raw.provenance) && typeof raw.provenance.source_ref === "string" ? raw.provenance.source_ref : "",
          },
        })
      }
    }
  }
  if (totalSize > MAX_BUNDLE_TOTAL_BYTES) {
    pushError(
      errors,
      "size_exceeded",
      "artifacts",
      `total artifact size ${totalSize} exceeds maximum ${MAX_BUNDLE_TOTAL_BYTES}`,
    )
  }
  if ((seenRoles.get("source-manifest") ?? 0) > 1) {
    pushError(errors, "duplicate_role", "artifacts", "exactly one source-manifest artifact is allowed")
  }
  if ((seenRoles.get("packet") ?? 0) > 1) {
    pushError(errors, "duplicate_role", "artifacts", "exactly one packet artifact is allowed")
  }
  if ((seenRoles.get("source-manifest") ?? 0) === 0) {
    pushError(errors, "missing_required_artifact", "artifacts", "source-manifest artifact is required")
  }
  if ((seenRoles.get("packet") ?? 0) === 0) {
    pushError(errors, "missing_required_artifact", "artifacts", "packet artifact is required")
  }
}

function validateLineage(
  errors: BundleError[],
  lineage: unknown,
  artifacts: unknown,
): void {
  if (!isRecord(lineage)) {
    pushError(errors, "invalid_lineage", "lineage", "lineage must be an object")
    return
  }
  checkUnknownKeys(errors, lineage, ["status", "parents", "omissions"], "lineage")
  for (const key of ["status", "parents", "omissions"]) requireKey(errors, lineage, key, "lineage")
  if (lineage.status !== "complete" && lineage.status !== "unknown") {
    pushError(errors, "invalid_lineage", "lineage.status", "lineage status must be complete or unknown")
  }
  const receiptIds = new Set<string>()
  const derivedReceiptIds = new Set<string>()
  if (Array.isArray(artifacts)) {
    for (const item of artifacts) {
      if (isRecord(item) && item.role === "receipt" && isNonEmptyString(item.id)) {
        receiptIds.add(item.id)
      }
    }
  }
  const parentIds = new Set<string>()
  if (!Array.isArray(lineage.parents)) {
    pushError(errors, "invalid_lineage", "lineage.parents", "lineage parents must be an array")
  } else {
    let previous: string | null = null
    for (const [index, raw] of lineage.parents.entries()) {
      const field = `lineage.parents[${index}]`
      if (!isRecord(raw)) {
        pushError(errors, "invalid_lineage", field, "lineage parent must be an object")
        continue
      }
      checkUnknownKeys(errors, raw, ["receipt_id", "kind", "id", "digest", "resolved"], field)
      for (const key of ["receipt_id", "kind", "id", "digest", "resolved"]) {
        requireKey(errors, raw, key, field)
      }
      if (!checkNonEmptyString(errors, raw.receipt_id, `${field}.receipt_id`, "invalid_lineage")) continue
      const receiptId = typeof raw.receipt_id === "string" ? raw.receipt_id : ""
      if (raw.kind !== "receipt" && raw.kind !== "artifact") {
        pushError(errors, "invalid_lineage", `${field}.kind`, "parent kind must be receipt or artifact")
      }
      checkNonEmptyString(errors, raw.id, `${field}.id`, "invalid_lineage")
      checkDigestValue(errors, raw.digest, `${field}.digest`, "invalid_lineage")
      if (typeof raw.resolved !== "boolean") {
        pushError(errors, "invalid_lineage", `${field}.resolved`, "resolved must be a boolean")
      }
      if (raw.resolved === true && raw.kind === "receipt" && isNonEmptyString(raw.id) && !receiptIds.has(raw.id)) {
        pushError(
          errors,
          "unresolved_lineage_parent",
          `${field}.id`,
          `resolved receipt parent ${raw.id} is not present in the bundle`,
        )
      }
      if (parentIds.has(receiptId)) {
        pushError(errors, "duplicate_lineage_parent", `${field}.receipt_id`, `duplicate lineage parent ${receiptId}`)
      }
      parentIds.add(receiptId)
      if (previous !== null && compareText(previous, receiptId) > 0) {
        pushError(errors, "unsorted_lineage", field, "lineage parents must be sorted by receipt_id")
      }
      previous = receiptId
      if (raw.resolved === false) derivedReceiptIds.add(receiptId)
    }
  }
  const omissionCodes = new Set<string>()
  if (!Array.isArray(lineage.omissions)) {
    pushError(errors, "invalid_lineage", "lineage.omissions", "lineage omissions must be an array")
  } else {
    let previous: string | null = null
    for (const [index, raw] of lineage.omissions.entries()) {
      const field = `lineage.omissions[${index}]`
      if (!isRecord(raw)) {
        pushError(errors, "invalid_lineage", field, "lineage omission must be an object")
        continue
      }
      checkUnknownKeys(errors, raw, ["code", "detail", "ref"], field)
      for (const key of ["code", "detail", "ref"]) requireKey(errors, raw, key, field)
      checkNonEmptyString(errors, raw.code, `${field}.code`, "invalid_lineage")
      checkNonEmptyString(errors, raw.detail, `${field}.detail`, "invalid_lineage")
      if (checkNonEmptyString(errors, raw.ref, `${field}.ref`, "invalid_lineage")) {
        if (previous !== null && compareText(previous, `${raw.code}\u0000${raw.ref}`) > 0) {
          pushError(errors, "unsorted_lineage_omissions", field, "lineage omissions must be sorted")
        }
        previous = `${raw.code}\u0000${raw.ref}`
        omissionCodes.add(`${raw.code}\u0000${raw.ref}`)
      }
    }
  }
  for (const receiptId of derivedReceiptIds) {
    if (!omissionCodes.has(`unresolved-derived-parent\u0000${receiptId}`)) {
      pushError(
        errors,
        "missing_lineage_omission",
        "lineage.omissions",
        `unresolved derived parent for receipt ${receiptId} requires an explicit lineage omission`,
      )
    }
  }
  if (lineage.status === "unknown" && (!Array.isArray(lineage.omissions) || lineage.omissions.length === 0)) {
    pushError(errors, "missing_lineage_omission", "lineage.omissions", "unknown lineage requires an explicit omission")
  }
  for (const parentId of parentIds) {
    if (!receiptIds.has(parentId)) {
      pushError(
        errors,
        "lineage_receipt_missing",
        "lineage.parents",
        `lineage parent references missing receipt ${parentId}`,
      )
    }
  }
}

/**
 * Validate a candidate 1.0.0 bundle manifest structurally and semantically.
 * Absent, malformed, unknown or newer versions fail closed; unknown fields,
 * duplicate/conflicting entries, unsafe paths and undeclared lineage omissions
 * are rejected. This never mutates or repairs the input.
 */
export function validateBundleManifest(value: unknown): BundleManifestValidation {
  const errors: BundleError[] = []
  if (!isRecord(value)) {
    return {
      ok: false,
      errors: [{ code: "malformed_manifest", field: "$", message: "bundle manifest must be a JSON object" }],
      manifest: null,
    }
  }
  const allowedKeys = [
    "schema_version",
    "kind",
    "bundle_id",
    "created_at",
    "producer",
    "supported_versions",
    "original_provenance",
    "subject",
    "policy_digest",
    "spec",
    "digest_algorithm",
    "digest_domains",
    "scope",
    "artifacts",
    "lineage",
    "omissions",
    "unknowns",
    "assessment_vs_enforced",
    "authorization",
  ]
  checkUnknownKeys(errors, value, allowedKeys, "")
  if (!Object.prototype.hasOwnProperty.call(value, "schema_version")) {
    pushError(errors, "missing_schema_version", "schema_version", "schema_version is required")
  } else if (typeof value.schema_version !== "string") {
    pushError(errors, "malformed_schema_version", "schema_version", "schema_version must be a string")
  } else if (!SUPPORTED_BUNDLE_VERSIONS.some((supported) => supported === value.schema_version)) {
    pushError(
      errors,
      "unsupported_schema_version",
      "schema_version",
      `unsupported bundle schema_version ${JSON.stringify(value.schema_version)}; supported: ${SUPPORTED_BUNDLE_VERSIONS.join(", ")}`,
    )
  }
  for (const key of allowedKeys) {
    if (key === "schema_version") continue
    if (!Object.prototype.hasOwnProperty.call(value, key)) {
      requireKey(errors, value, key, "")
    }
  }
  if (value.kind !== BUNDLE_KIND) {
    pushError(errors, "invalid_kind", "kind", `kind must be ${BUNDLE_KIND}`)
  }
  if (!isDigestString(value.bundle_id)) {
    pushError(errors, "invalid_bundle_id", "bundle_id", "bundle_id must be a sha256 digest")
  }
  if (!isValidReceiptTimestamp(value.created_at)) {
    pushError(errors, "invalid_timestamp", "created_at", "created_at must be a valid ISO-8601 timestamp")
  }
  checkProducer(errors, value.producer, "producer")
  if (!Array.isArray(value.supported_versions)) {
    pushError(errors, "invalid_supported_versions", "supported_versions", "supported_versions must be an array")
  } else {
    const supportedVersions: unknown[] = value.supported_versions
    if (!supportedVersions.every(isNonEmptyString)) {
      pushError(
        errors,
        "invalid_supported_versions",
        "supported_versions",
        "supported_versions entries must be non-empty strings",
      )
    }
    const strings = supportedVersions.filter(isNonEmptyString)
    if (!strings.includes(BUNDLE_SCHEMA_VERSION)) {
      pushError(
        errors,
        "unsupported_schema_version",
        "supported_versions",
        `supported_versions must include ${BUNDLE_SCHEMA_VERSION}`,
      )
    }
    if (strings.some((entry) => !SUPPORTED_BUNDLE_VERSIONS.some((supported) => supported === entry))) {
      pushError(
        errors,
        "unsupported_schema_version",
        "supported_versions",
        "supported_versions declares an unknown/newer version",
      )
    }
    const sorted = [...strings].sort(compareText)
    if (new Set(strings).size !== strings.length) {
      pushError(errors, "invalid_supported_versions", "supported_versions", "supported_versions must be unique")
    }
    if (sorted.some((entry, index) => entry !== strings[index])) {
      pushError(errors, "invalid_supported_versions", "supported_versions", "supported_versions must be sorted")
    }
  }
  if (!isRecord(value.original_provenance)) {
    pushError(errors, "invalid_original_provenance", "original_provenance", "original_provenance must be an object")
  } else {
    const p = value.original_provenance
    checkUnknownKeys(
      errors,
      p,
      ["source_kind", "store_layout_version", "run_id", "source_manifest", "source_created_at", "original_producers"],
      "original_provenance",
    )
    for (const key of [
      "source_kind",
      "store_layout_version",
      "run_id",
      "source_manifest",
      "source_created_at",
      "original_producers",
    ]) {
      requireKey(errors, p, key, "original_provenance")
    }
    if (p.source_kind !== "peritia-project-local-evidence-store") {
      pushError(
        errors,
        "invalid_original_provenance",
        "original_provenance.source_kind",
        "source_kind must be peritia-project-local-evidence-store",
      )
    }
    if (p.store_layout_version !== "1.0.0") {
      pushError(
        errors,
        "unsupported_schema_version",
        "original_provenance.store_layout_version",
        "store_layout_version must be 1.0.0",
      )
    }
    checkNonEmptyString(errors, p.run_id, "original_provenance.run_id", "invalid_original_provenance")
    if (!isRecord(p.source_manifest)) {
      pushError(
        errors,
        "invalid_original_provenance",
        "original_provenance.source_manifest",
        "source_manifest must be an object",
      )
    } else {
      checkUnknownKeys(
        errors,
        p.source_manifest,
        ["path", "exact_bytes_digest", "canonical_json_digest"],
        "original_provenance.source_manifest",
      )
      for (const key of ["path", "exact_bytes_digest", "canonical_json_digest"]) {
        requireKey(errors, p.source_manifest, key, "original_provenance.source_manifest")
      }
      if (p.source_manifest.path !== BUNDLE_SOURCE_MANIFEST_FILE) {
        pushError(
          errors,
          "invalid_original_provenance",
          "original_provenance.source_manifest.path",
          `source_manifest.path must be ${BUNDLE_SOURCE_MANIFEST_FILE}`,
        )
      }
      checkDigestValue(
        errors,
        p.source_manifest.exact_bytes_digest,
        "original_provenance.source_manifest.exact_bytes_digest",
        "invalid_digest",
      )
      checkDigestValue(
        errors,
        p.source_manifest.canonical_json_digest,
        "original_provenance.source_manifest.canonical_json_digest",
        "invalid_digest",
      )
    }
    if (!isValidReceiptTimestamp(p.source_created_at)) {
      pushError(
        errors,
        "invalid_timestamp",
        "original_provenance.source_created_at",
        "source_created_at must be a valid ISO-8601 timestamp",
      )
    }
    if (!Array.isArray(p.original_producers)) {
      pushError(
        errors,
        "invalid_original_provenance",
        "original_provenance.original_producers",
        "original_producers must be an array",
      )
    } else {
      let previous: string | null = null
      for (const [index, producer] of p.original_producers.entries()) {
        checkProducer(errors, producer, `original_provenance.original_producers[${index}]`)
        if (isRecord(producer) && isNonEmptyString(producer.name) && isNonEmptyString(producer.version)) {
          const key = `${producer.name}@${producer.version}`
          if (previous !== null && compareText(previous, key) > 0) {
            pushError(
              errors,
              "unsorted_original_producers",
              "original_provenance.original_producers",
              "original_producers must be sorted",
            )
          }
          if (previous === key) {
            pushError(
              errors,
              "duplicate_original_producer",
              "original_provenance.original_producers",
              `duplicate producer ${key}`,
            )
          }
          previous = key
        }
      }
    }
  }
  if (!isRecord(value.subject)) {
    pushError(errors, "invalid_subject", "subject", "subject must be an object")
  } else {
    const s = value.subject
    checkUnknownKeys(
      errors,
      s,
      ["base", "head", "working_tree_digest", "reviewed_subject_digest"],
      "subject",
    )
    for (const key of ["base", "head", "working_tree_digest", "reviewed_subject_digest"]) {
      requireKey(errors, s, key, "subject")
    }
    if (s.base !== null && !isNonEmptyString(s.base)) {
      pushError(errors, "invalid_subject", "subject.base", "subject.base must be a non-empty string or null")
    }
    if (s.head !== null && !isNonEmptyString(s.head)) {
      pushError(errors, "invalid_subject", "subject.head", "subject.head must be a non-empty string or null")
    }
    checkNullableDigest(errors, s.working_tree_digest, "subject.working_tree_digest", "invalid_subject")
    checkDigestValue(errors, s.reviewed_subject_digest, "subject.reviewed_subject_digest", "invalid_subject")
  }
  checkDigestValue(errors, value.policy_digest, "policy_digest", "invalid_policy_digest")
  if (!isRecord(value.spec)) {
    pushError(errors, "invalid_spec", "spec", "spec must be an object")
  } else {
    const s = value.spec
    checkUnknownKeys(errors, s, ["id", "digest", "scope"], "spec")
    for (const key of ["id", "digest", "scope"]) requireKey(errors, s, key, "spec")
    checkNonEmptyString(errors, s.id, "spec.id", "invalid_spec")
    checkDigestValue(errors, s.digest, "spec.digest", "invalid_spec")
    if (!Array.isArray(s.scope) || !s.scope.every(isNonEmptyString)) {
      pushError(errors, "invalid_spec", "spec.scope", "spec.scope must be an array of non-empty strings")
    }
  }
  if (value.digest_algorithm !== BUNDLE_DIGEST_ALGORITHM) {
    pushError(errors, "invalid_digest_algorithm", "digest_algorithm", "digest_algorithm must be sha256")
  }
  if (
    !Array.isArray(value.digest_domains) ||
    value.digest_domains.length !== BUNDLE_DIGEST_DOMAINS.length ||
    value.digest_domains.some((entry, index) => entry !== BUNDLE_DIGEST_DOMAINS[index])
  ) {
    pushError(
      errors,
      "invalid_digest_domain",
      "digest_domains",
      `digest_domains must be [${BUNDLE_DIGEST_DOMAINS.join(", ")}]`,
    )
  }
  if (!isRecord(value.scope)) {
    pushError(errors, "invalid_scope", "scope", "scope must be an object")
  } else {
    const scope = value.scope
    checkUnknownKeys(errors, scope, ["kind", "run_id", "selection", "paths"], "scope")
    for (const key of ["kind", "run_id", "selection", "paths"]) requireKey(errors, scope, key, "scope")
    if (scope.kind !== "single-run-evidence") {
      pushError(errors, "invalid_scope", "scope.kind", "scope.kind must be single-run-evidence")
    }
    checkNonEmptyString(errors, scope.run_id, "scope.run_id", "invalid_scope")
    if (scope.selection !== "store-manifest-references-only") {
      pushError(
        errors,
        "invalid_scope",
        "scope.selection",
        "scope.selection must be store-manifest-references-only",
      )
    }
    if (!Array.isArray(scope.paths) || !scope.paths.every(isNonEmptyString)) {
      pushError(errors, "invalid_scope", "scope.paths", "scope.paths must be an array of bundle-relative strings")
    } else {
      const scopePaths: string[] = scope.paths.filter(isNonEmptyString)
      const sorted = [...scopePaths].sort(compareText)
      if (new Set(scopePaths).size !== scopePaths.length) {
        pushError(errors, "duplicate_scope_path", "scope.paths", "scope.paths must be unique")
      }
      if (sorted.some((entry, index) => entry !== scopePaths[index])) {
        pushError(errors, "unsorted_scope_paths", "scope.paths", "scope.paths must be sorted")
      }
    }
    if (isRecord(value.original_provenance) && isNonEmptyString(value.original_provenance.run_id)) {
      if (scope.run_id !== value.original_provenance.run_id) {
        pushError(errors, "scope_run_mismatch", "scope.run_id", "scope.run_id must match original_provenance.run_id")
      }
    }
  }
  validateArtifacts(errors, value.artifacts)
  validateLineage(errors, value.lineage, value.artifacts)
  if (Array.isArray(value.artifacts) && isRecord(value.scope) && Array.isArray(value.scope.paths)) {
    const artifactPaths = value.artifacts
      .filter(isRecord)
      .map((entry) => entry.path)
      .filter(isNonEmptyString)
      .sort(compareText)
    const scopePaths = value.scope.paths.filter(isNonEmptyString)
    if (
      artifactPaths.length !== scopePaths.length ||
      artifactPaths.some((entry, index) => entry !== scopePaths[index])
    ) {
      pushError(errors, "scope_paths_mismatch", "scope.paths", "scope.paths must equal sorted artifact paths")
    }
  }
  if (!Array.isArray(value.omissions)) {
    pushError(errors, "invalid_omissions", "omissions", "omissions must be an array")
  } else {
    for (const [index, raw] of value.omissions.entries()) {
      const field = `omissions[${index}]`
      if (!isRecord(raw)) {
        pushError(errors, "invalid_omissions", field, "omission must be an object")
        continue
      }
      checkUnknownKeys(errors, raw, ["code", "detail", "scope"], field)
      for (const key of ["code", "detail", "scope"]) requireKey(errors, raw, key, field)
      checkNonEmptyString(errors, raw.code, `${field}.code`, "invalid_omissions")
      checkNonEmptyString(errors, raw.detail, `${field}.detail`, "invalid_omissions")
      checkNonEmptyString(errors, raw.scope, `${field}.scope`, "invalid_omissions")
    }
    const keys = value.omissions
      .filter(isRecord)
      .map((entry) => `${typeof entry.code === "string" ? entry.code : ""}\u0000${typeof entry.scope === "string" ? entry.scope : ""}`)
    const sorted = [...keys].sort(compareText)
    if (sorted.some((entry, index) => entry !== keys[index])) {
      pushError(errors, "unsorted_omissions", "omissions", "omissions must be sorted by code and scope")
    }
  }
  if (!Array.isArray(value.unknowns)) {
    pushError(errors, "invalid_unknowns", "unknowns", "unknowns must be an array")
  } else {
    let previous: string | null = null
    for (const [index, raw] of value.unknowns.entries()) {
      const field = `unknowns[${index}]`
      if (!isRecord(raw)) {
        pushError(errors, "invalid_unknowns", field, "unknown must be an object")
        continue
      }
      checkUnknownKeys(errors, raw, ["code", "detail", "ref"], field)
      for (const key of ["code", "detail", "ref"]) requireKey(errors, raw, key, field)
      checkNonEmptyString(errors, raw.code, `${field}.code`, "invalid_unknowns")
      checkNonEmptyString(errors, raw.detail, `${field}.detail`, "invalid_unknowns")
      if (raw.ref !== null && !isNonEmptyString(raw.ref)) {
        pushError(errors, "invalid_unknowns", `${field}.ref`, "ref must be a non-empty string or null")
      }
      const key = `${typeof raw.code === "string" ? raw.code : ""}\u0000${typeof raw.ref === "string" ? raw.ref : ""}`
      if (previous !== null && compareText(previous, key) > 0) {
        pushError(errors, "unsorted_unknowns", "unknowns", "unknowns must be sorted by code and ref")
      }
      previous = key
    }
  }
  if (!isRecord(value.assessment_vs_enforced)) {
    pushError(
      errors,
      "invalid_assessment_context",
      "assessment_vs_enforced",
      "assessment_vs_enforced must be an object",
    )
  } else {
    const a = value.assessment_vs_enforced
    checkUnknownKeys(errors, a, ["mode", "enforced", "authorization"], "assessment_vs_enforced")
    for (const key of ["mode", "enforced", "authorization"]) requireKey(errors, a, key, "assessment_vs_enforced")
    if (a.mode !== "assessment") {
      pushError(
        errors,
        "invalid_assessment_context",
        "assessment_vs_enforced.mode",
        "mode must be assessment",
      )
    }
    if (a.enforced !== false) {
      pushError(
        errors,
        "invalid_assessment_context",
        "assessment_vs_enforced.enforced",
        "enforced must be false",
      )
    }
    if (a.authorization !== BUNDLE_AUTHORIZATION) {
      pushError(
        errors,
        "invalid_assessment_context",
        "assessment_vs_enforced.authorization",
        `authorization must be ${JSON.stringify(BUNDLE_AUTHORIZATION)}`,
      )
    }
  }
  if (value.authorization !== BUNDLE_AUTHORIZATION) {
    pushError(
      errors,
      "invalid_authorization",
      "authorization",
      `authorization must be ${JSON.stringify(BUNDLE_AUTHORIZATION)}`,
    )
  }
  const sortedErrors = errors.slice().sort((left, right) => {
    const byField = compareText(left.field, right.field)
    if (byField !== 0) return byField
    const byCode = compareText(left.code, right.code)
    if (byCode !== 0) return byCode
    return compareText(left.message, right.message)
  })
  if (sortedErrors.length > 0) {
    return { ok: false, errors: sortedErrors, manifest: null }
  }
  return { ok: true, errors: [], manifest: extractValidatedManifest(value) }
}

export type BundleIdValidation = {
  readonly ok: boolean
  readonly expected: string
  readonly declared: unknown
}

export function computeBundleId(manifest: Record<string, unknown>): string {
  const core: Record<string, unknown> = {}
  for (const key of Object.keys(manifest).sort(compareText)) {
    if (key === "bundle_id") continue
    core[key] = manifest[key]
  }
  const canonicalCore = canonical(core)
  return `sha256:${createHash("sha256").update(canonicalCore ?? "").digest("hex")}`
}

export function verifyBundleId(manifest: Record<string, unknown>): BundleIdValidation {
  const expected = computeBundleId(manifest)
  return { ok: manifest.bundle_id === expected, expected, declared: manifest.bundle_id }
}

// ---------------------------------------------------------------------------
// Export manifest builder (pure projection of validated source facts)

export type ExportSourceArtifact = {
  readonly role: BundleArtifactRole
  readonly id: string | null
  readonly path: string
  readonly sourceRef: string
  readonly bytes: Buffer
  readonly canonicalJsonDigest: string
}

export type BuildBundleManifestInput = {
  readonly storeManifest: StoreManifest
  readonly storeManifestExactDigest: string
  readonly storeManifestCanonicalDigest: string
  readonly packet: Record<string, unknown>
  readonly receiptValues: ReadonlyArray<Record<string, unknown>>
  readonly artifacts: readonly ExportSourceArtifact[]
}

function sortedUniqueProducers(
  entries: ReadonlyArray<{ name: string; version: string }>,
): Array<{ name: string; version: string }> {
  const seen = new Map<string, { name: string; version: string }>()
  for (const entry of entries) {
    if (!isNonEmptyString(entry.name) || !isNonEmptyString(entry.version)) continue
    seen.set(`${entry.name}@${entry.version}`, { name: entry.name, version: entry.version })
  }
  return [...seen.entries()]
    .sort((left, right) => compareText(left[0], right[0]))
    .map((entry) => entry[1])
}

export function buildBundleManifest(input: BuildBundleManifestInput): {
  readonly manifest: EvidenceBundleManifest
  readonly manifestText: string
  readonly manifestBytes: Buffer
  readonly manifestExactDigest: string
  readonly manifestCanonicalDigest: string
} {
  const { storeManifest, packet, receiptValues, artifacts } = input
  const packetSubject = isRecord(packet.subject) ? packet.subject : {}
  const packetSpec = isRecord(packet.spec) ? packet.spec : {}
  const subject = {
    base: isNonEmptyString(packetSubject.base) ? packetSubject.base : null,
    head: isNonEmptyString(packetSubject.head) ? packetSubject.head : null,
    working_tree_digest: isDigestString(packetSubject.working_tree_digest)
      ? packetSubject.working_tree_digest
      : null,
    reviewed_subject_digest: isDigestString(packetSubject.reviewed_subject_digest)
      ? packetSubject.reviewed_subject_digest
      : storeManifest.subject_reviewed_digest,
  }
  const spec = {
    id: isNonEmptyString(packetSpec.id) ? packetSpec.id : "unknown",
    digest: isDigestString(packetSpec.digest) ? packetSpec.digest : `sha256:${"0".repeat(64)}`,
    scope: Array.isArray(packetSpec.scope)
      ? packetSpec.scope.filter(isNonEmptyString)
      : [],
  }
  const producers: Array<{ name: string; version: string }> = []
  const evidence = Array.isArray(packet.evidence) ? packet.evidence : []
  for (const receipt of evidence) {
    if (isRecord(receipt) && isRecord(receipt.producer)) {
      if (isNonEmptyString(receipt.producer.name) && isNonEmptyString(receipt.producer.version)) {
        producers.push({ name: receipt.producer.name, version: receipt.producer.version })
      }
    }
  }
  const originalProducers = sortedUniqueProducers(producers)
  const entryBySourcePath = new Map<string, ExportSourceArtifact>()
  for (const artifact of artifacts) entryBySourcePath.set(artifact.sourceRef, artifact)
  const entries: BundleArtifactEntry[] = artifacts
    .map((artifact) => {
      const bytes = artifact.bytes
      const exact = exactBytesDigestOf(bytes)
      const canonicalValue = artifact.canonicalJsonDigest
      return {
        path: artifact.path,
        role: artifact.role,
        id: artifact.id,
        media_type: "application/json" as const,
        size: bytes.length,
        digest: bundleDigest("exact-bytes", exact),
        canonical_json_digest: bundleDigest("canonical-json", canonicalValue),
        provenance: {
          source: "peritia-project-local-evidence-store" as const,
          run_id: storeManifest.run_id,
          source_ref: artifact.sourceRef,
        },
      }
    })
    .sort((left, right) => compareText(left.path, right.path))
  const receiptIds = new Set<string>()
  for (const entry of entries) {
    if (entry.role === "receipt" && entry.id !== null) receiptIds.add(entry.id)
  }
  const lineageParents: BundleLineageParent[] = []
  const lineageOmissions: BundleLineageOmission[] = []
  const unknowns: BundleUnknown[] = []
  for (const receipt of receiptValues) {
    const receiptId = isNonEmptyString(receipt.id) ? receipt.id : null
    if (receiptId === null) continue
    const lineage = classifyRecordLineage(receipt)
    let derived: Record<string, unknown> | null = null
    if (isRecord(receipt.derived_from)) derived = receipt.derived_from
    if (derived !== null) {
      const kind = derived.kind === "artifact" ? "artifact" : "receipt"
      const id = isNonEmptyString(derived.id) ? derived.id : "unknown"
      const digest = isDigestString(derived.digest) ? derived.digest : `sha256:${"0".repeat(64)}`
      const resolved = kind === "receipt" && receiptIds.has(id)
      lineageParents.push({ receipt_id: receiptId, kind, id, digest, resolved })
      if (!resolved) {
        const entry = entryBySourcePath.get(`receipts/${id}.json`)
        const ref = id
        lineageOmissions.push({
          code: "unresolved-derived-parent",
          detail: `derived parent ${kind}:${id} is not present in the bundle${entry ? "" : " or source store artifacts"}; lineage remains unknown`,
          ref: receiptId,
        })
        unknowns.push({
          code: "unresolved-derived-parent",
          detail: `derived parent ${kind}:${id} could not be resolved in this bundle`,
          ref: receiptId,
        })
      }
    } else if (!lineage.ok) {
      lineageOmissions.push({
        code: "invalid-lineage",
        detail: `receipt ${receiptId} lineage is invalid: ${lineage.detail}`,
        ref: receiptId,
      })
      unknowns.push({
        code: "invalid-lineage",
        detail: `receipt ${receiptId} lineage is invalid: ${lineage.detail}`,
        ref: receiptId,
      })
    }
    const execution = isRecord(receipt.execution_identity) ? receipt.execution_identity : null
    if (execution !== null) {
      const unknownFields = Object.keys(execution)
        .filter((key) => execution[key] === "unknown")
        .sort(compareText)
      if (unknownFields.length > 0) {
        unknowns.push({
          code: "execution-identity-unknown",
          detail: `receipt ${receiptId} keeps explicit unknown execution identity fields: ${unknownFields.join(", ")}`,
          ref: receiptId,
        })
      }
    }
  }
  lineageParents.sort((left, right) => compareText(left.receipt_id, right.receipt_id))
  lineageOmissions.sort(
    (left, right) => compareText(left.code, right.code) || compareText(left.ref, right.ref),
  )
  const sortedUnknowns = unknowns.sort(
    (left, right) =>
      compareText(left.code, right.code) ||
      compareText(left.ref ?? "", right.ref ?? "") ||
      compareText(left.detail, right.detail),
  )
  const omissions = defaultBundleOmissions()
  const paths = entries.map((entry) => entry.path)
  const baseManifest: Record<string, unknown> = {
    schema_version: BUNDLE_SCHEMA_VERSION,
    kind: BUNDLE_KIND,
    bundle_id: `sha256:${"0".repeat(64)}`,
    created_at: storeManifest.created_at,
    producer: { ...BUNDLE_PRODUCER },
    supported_versions: [...SUPPORTED_BUNDLE_VERSIONS],
    original_provenance: {
      source_kind: "peritia-project-local-evidence-store",
      store_layout_version: storeManifest.layout_version,
      run_id: storeManifest.run_id,
      source_manifest: {
        path: BUNDLE_SOURCE_MANIFEST_FILE,
        exact_bytes_digest: input.storeManifestExactDigest,
        canonical_json_digest: input.storeManifestCanonicalDigest,
      },
      source_created_at: storeManifest.created_at,
      original_producers: originalProducers,
    },
    subject,
    policy_digest: isDigestString(packet.policy_digest)
      ? packet.policy_digest
      : storeManifest.policy_digest,
    spec,
    digest_algorithm: BUNDLE_DIGEST_ALGORITHM,
    digest_domains: [...BUNDLE_DIGEST_DOMAINS],
    scope: {
      kind: "single-run-evidence",
      run_id: storeManifest.run_id,
      selection: "store-manifest-references-only",
      paths,
    },
    artifacts: entries,
    lineage: {
      status: lineageOmissions.length > 0 ? "unknown" : "complete",
      parents: lineageParents,
      omissions: lineageOmissions,
    },
    omissions,
    unknowns: sortedUnknowns,
    assessment_vs_enforced: {
      mode: "assessment",
      enforced: false,
      authorization: BUNDLE_AUTHORIZATION,
    },
    authorization: BUNDLE_AUTHORIZATION,
  }
  const bundleId = computeBundleId(baseManifest)
  // Insert bundle_id in canonical position (after kind) for stable bytes.
  const ordered: Record<string, unknown> = {
    schema_version: baseManifest.schema_version,
    kind: baseManifest.kind,
    bundle_id: bundleId,
    created_at: baseManifest.created_at,
    producer: baseManifest.producer,
    supported_versions: baseManifest.supported_versions,
    original_provenance: baseManifest.original_provenance,
    subject: baseManifest.subject,
    policy_digest: baseManifest.policy_digest,
    spec: baseManifest.spec,
    digest_algorithm: baseManifest.digest_algorithm,
    digest_domains: baseManifest.digest_domains,
    scope: baseManifest.scope,
    artifacts: baseManifest.artifacts,
    lineage: baseManifest.lineage,
    omissions: baseManifest.omissions,
    unknowns: baseManifest.unknowns,
    assessment_vs_enforced: baseManifest.assessment_vs_enforced,
    authorization: baseManifest.authorization,
  }
  const validated = validateBundleManifest(ordered)
  if (!validated.ok || validated.manifest === null) {
    const codes = validated.errors.map((error) => `${error.code}@${error.field}`).join(", ")
    throw new Error(`built bundle manifest failed validation: ${codes}`)
  }
  const manifestText = `${JSON.stringify(ordered, null, 2)}\n`
  const manifestBytes = Buffer.from(manifestText, "utf8")
  return {
    manifest: validated.manifest,
    manifestText,
    manifestBytes,
    manifestExactDigest: exactBytesDigestOf(manifestBytes),
    manifestCanonicalDigest: canonicalJsonDigestOf(ordered),
  }
}

// ---------------------------------------------------------------------------
// Inspection projection (pure; adapter supplies read bytes/contents)

export type ObservedBundleFile = {
  readonly path: string
  readonly kind: "file" | "symlink" | "directory" | "other"
  readonly size: number | null
  readonly bytes: Buffer | null
  readonly read_error: string | null
}

export type InspectBundleFactsInput = {
  readonly manifestValue: unknown
  readonly manifestPresent: boolean
  readonly manifestParseError: string | null
  readonly manifestBytes: Buffer | null
  readonly files: readonly ObservedBundleFile[]
  readonly extraPaths: readonly string[]
  readonly current: NormalizedBundleCurrent
  readonly limitFindings?: readonly BundleFinding[]
  readonly manifestRequired?: boolean
}

function finding(code: string, message: string, path: string | null = null): BundleFinding {
  return { code, message, path }
}

function sortFindings(list: BundleFinding[]): BundleFinding[] {
  return list
    .slice()
    .sort(
      (left, right) =>
        compareText(left.code, right.code) ||
        compareText(left.path ?? "", right.path ?? "") ||
        compareText(left.message, right.message),
    )
}

function dedupeFindings(list: BundleFinding[]): BundleFinding[] {
  const seen = new Set<string>()
  const out: BundleFinding[] = []
  for (const item of sortFindings(list)) {
    const key = `${item.code}\u0000${item.path ?? ""}\u0000${item.message}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push(item)
  }
  return out
}

function summaryOmissions(value: unknown): BundleOmission[] {
  const out: BundleOmission[] = []
  if (!Array.isArray(value)) return out
  for (const entry of value) {
    if (!isRecord(entry)) continue
    if (!isNonEmptyString(entry.code) || !isNonEmptyString(entry.detail) || !isNonEmptyString(entry.scope)) {
      continue
    }
    out.push({ code: entry.code, detail: entry.detail, scope: entry.scope })
  }
  return out
}

function summaryUnknowns(value: unknown): BundleUnknown[] {
  const out: BundleUnknown[] = []
  if (!Array.isArray(value)) return out
  for (const entry of value) {
    if (!isRecord(entry)) continue
    if (!isNonEmptyString(entry.code) || !isNonEmptyString(entry.detail)) continue
    out.push({
      code: entry.code,
      detail: entry.detail,
      ref: isNonEmptyString(entry.ref) ? entry.ref : null,
    })
  }
  return out
}

function emptyBundleSummary(manifest: Record<string, unknown> | null): BundleInspectionResult["bundle"] {
  return {
    schema_version: isNonEmptyString(manifest?.schema_version) ? manifest.schema_version : null,
    kind: isNonEmptyString(manifest?.kind) ? manifest.kind : null,
    bundle_id: isNonEmptyString(manifest?.bundle_id) ? manifest.bundle_id : null,
    created_at: isNonEmptyString(manifest?.created_at) ? manifest.created_at : null,
    producer:
      isRecord(manifest?.producer) &&
      isNonEmptyString(manifest.producer.name) &&
      isNonEmptyString(manifest.producer.version)
        ? { name: manifest.producer.name, version: manifest.producer.version }
        : null,
    supported_versions: Array.isArray(manifest?.supported_versions)
      ? manifest.supported_versions.filter(isNonEmptyString)
      : [],
    original_provenance: isRecord(manifest?.original_provenance)
      ? recordValue(manifest.original_provenance)
      : null,
    subject: isRecord(manifest?.subject) ? recordValue(manifest.subject) : null,
    policy_digest: isNonEmptyString(manifest?.policy_digest) ? manifest.policy_digest : null,
    spec: isRecord(manifest?.spec) ? recordValue(manifest.spec) : null,
    digest_algorithm: isNonEmptyString(manifest?.digest_algorithm) ? manifest.digest_algorithm : null,
    digest_domains: Array.isArray(manifest?.digest_domains)
      ? manifest.digest_domains.filter(isNonEmptyString)
      : [],
    scope: isRecord(manifest?.scope) ? recordValue(manifest.scope) : null,
    lineage: isRecord(manifest?.lineage) ? recordValue(manifest.lineage) : null,
    omissions: summaryOmissions(manifest?.omissions),
    unknowns: summaryUnknowns(manifest?.unknowns),
    assessment_vs_enforced:
      isRecord(manifest?.assessment_vs_enforced) &&
      manifest.assessment_vs_enforced.mode === "assessment" &&
      manifest.assessment_vs_enforced.enforced === false
        ? {
            mode: "assessment",
            enforced: false,
            authorization: isNonEmptyString(manifest.assessment_vs_enforced.authorization)
              ? manifest.assessment_vs_enforced.authorization
              : BUNDLE_AUTHORIZATION,
          }
        : null,
  }
}

export function emptyBundleCurrent(): NormalizedBundleCurrent {
  return {
    supplied: false,
    suppliedFields: [],
    subject: null,
    policyDigest: null,
    spec: null,
    trustedProducers: null,
    requiredChecks: null,
    authorizedExceptions: null,
    obligations: null,
    bindings: null,
    inputs: null,
    now: null,
  }
}

export function inspectBundleFacts(input: InspectBundleFactsInput): BundleInspectionResult {
  const findings: BundleFinding[] = []
  if (Array.isArray(input.limitFindings)) findings.push(...input.limitFindings)
  const current = input.current
  const currentSupplied = current.supplied === true
  const manifestObject = isRecord(input.manifestValue) ? input.manifestValue : null
  const manifestSummary = emptyBundleSummary(manifestObject)

  if (!input.manifestPresent) {
    if (input.manifestRequired !== false) {
      findings.push(
        finding(
          "missing_manifest",
          `bundle manifest ${BUNDLE_MANIFEST_FILE} is missing; the directory is not a complete bundle`,
          BUNDLE_MANIFEST_FILE,
        ),
      )
    }
  } else if (input.manifestParseError !== null) {
    findings.push(
      finding(
        "malformed_manifest",
        `bundle manifest is not valid JSON: ${input.manifestParseError}`,
        BUNDLE_MANIFEST_FILE,
      ),
    )
  } else if (input.manifestBytes !== null && input.manifestBytes.length > MAX_BUNDLE_MANIFEST_BYTES) {
    findings.push(
      finding(
        "size_exceeded",
        `bundle manifest exceeds maximum ${MAX_BUNDLE_MANIFEST_BYTES} bytes`,
        BUNDLE_MANIFEST_FILE,
      ),
    )
  }

  let manifest: EvidenceBundleManifest | null = null
  if (input.manifestPresent && input.manifestParseError === null) {
    const validated = validateBundleManifest(input.manifestValue)
    if (!validated.ok || validated.manifest === null) {
      for (const error of validated.errors) {
        findings.push(
          finding(
            error.code,
            `${error.field}: ${error.message}`,
            error.field.startsWith("artifacts") ? error.field : BUNDLE_MANIFEST_FILE,
          ),
        )
      }
    } else {
      manifest = validated.manifest
      if (manifestObject !== null) {
        const idCheck = verifyBundleId(manifestObject)
        if (!idCheck.ok) {
          findings.push(
            finding(
              "bundle_id_mismatch",
              "bundle_id does not match the canonical digest of the manifest content",
              BUNDLE_MANIFEST_FILE,
            ),
          )
        }
      }
    }
  }

  if (manifestObject !== null) {
    // Secret canary scan over the manifest itself (best-effort guard).
    if (containsSensitiveContent(JSON.stringify(manifestObject))) {
      findings.push(
        finding(
          "sensitive_content",
          "bundle manifest contains credential/secret-like content (best-effort leak/redaction check)",
          BUNDLE_MANIFEST_FILE,
        ),
      )
    }
  }

  const observedByPath = new Map<string, ObservedBundleFile>()
  for (const file of input.files) observedByPath.set(file.path, file)
  for (const extra of input.extraPaths) {
    if (extra === BUNDLE_MANIFEST_FILE) continue
    if (manifest === null) continue
    const listed = manifest.artifacts.some((entry) => entry.path === extra)
    if (!listed) {
      findings.push(
        finding(
          "unlisted_file",
          "bundle contains a file not listed in the bundle manifest allowlist",
          extra,
        ),
      )
    }
  }
  for (const file of input.files) {
    if (file.kind === "symlink") {
      findings.push(
        finding("unsafe_path", "symlink entry is not allowed in a bundle; symlinks are never followed", file.path),
      )
    } else if (file.kind !== "file") {
      findings.push(
        finding("unsafe_path", `bundle entry is ${file.kind}, not a regular file`, file.path),
      )
    }
  }

  const resultEntries: BundleResultEntry[] = []
  let integrityOk = true
  const artifactValues = new Map<string, unknown>()
  const parsedArtifactTexts = new Map<string, string>()

  if (manifest !== null) {
    for (const entry of manifest.artifacts) {
      resultEntries.push({
        path: entry.path,
        role: entry.role,
        id: entry.id,
        size: entry.size,
        digest: entry.digest.value,
        canonical_json_digest: entry.canonical_json_digest.value,
      })
      const observed = observedByPath.get(entry.path)
      if (observed === undefined) {
        integrityOk = false
        findings.push(
          finding("missing_artifact", `manifest artifact ${entry.path} is missing from the bundle directory`, entry.path),
        )
        continue
      }
      if (observed.kind !== "file") continue
      if (observed.read_error !== null) {
        if (observed.read_error === "limit_exceeded") {
          // Bounded inspection stopped reading bytes once a size/count limit
          // was exceeded; the explicit limit finding already records this.
          continue
        }
        integrityOk = false
        findings.push(
          finding("unreadable_artifact", `manifest artifact ${entry.path} could not be read: ${observed.read_error}`, entry.path),
        )
        continue
      }
      if (observed.bytes === null) {
        integrityOk = false
        findings.push(finding("missing_artifact", `manifest artifact ${entry.path} has no bytes`, entry.path))
        continue
      }
      const bytes = observed.bytes
      if (bytes.length !== entry.size) {
        integrityOk = false
        findings.push(
          finding(
            "size_mismatch",
            `artifact size ${bytes.length} does not match declared size ${entry.size}`,
            entry.path,
          ),
        )
      }
      const exact = exactBytesDigestOf(bytes)
      if (exact !== entry.digest.value) {
        integrityOk = false
        findings.push(
          finding(
            "digest_mismatch",
            "artifact exact-bytes digest does not match the declared digest; no rehash is performed",
            entry.path,
          ),
        )
      }
      const text = bytes.toString("utf8")
      parsedArtifactTexts.set(entry.path, text)
      const sensitive = findSensitiveContent(text)
      if (sensitive.length > 0) {
        integrityOk = false
        findings.push(
          finding(
            "sensitive_content",
            `artifact contains credential/secret-like content (${sensitive.join(", ")}; best-effort check, not a DLP guarantee)`,
            entry.path,
          ),
        )
      }
      let parsed: unknown = null
      let parseOk = false
      try {
        parsed = JSON.parse(text)
        parseOk = true
      } catch {
        findings.push(finding("corrupt_artifact", "artifact is not valid JSON", entry.path))
      }
      if (parseOk) {
        artifactValues.set(entry.path, parsed)
        const canonicalDigest = canonicalJsonDigestOf(parsed)
        if (canonicalDigest !== entry.canonical_json_digest.value) {
          integrityOk = false
          findings.push(
            finding(
              "canonical_digest_mismatch",
              "artifact canonical-json digest does not match the declared digest; no rehash is performed",
              entry.path,
            ),
          )
        }
      }
    }
  }

  // Domain validation via existing validators.
  let packetValue: Record<string, unknown> | null = null
  const receiptValues: Record<string, unknown>[] = []
  let sourceManifestValue: Record<string, unknown> | null = null
  let sourceManifestRecords: StoreManifest | null = null
  if (manifest !== null) {
    for (const entry of manifest.artifacts) {
      const parsed = artifactValues.get(entry.path)
      if (parsed === undefined) continue
      if (entry.role === "packet") {
        const packetCheck = validatePacket(parsed)
        if (!packetCheck.ok) {
          integrityOk = false
          findings.push(
            finding(
              "invalid_packet",
              `packet artifact failed validation: ${packetCheck.errors.map((error) => error.code).join(", ")}`,
              entry.path,
            ),
          )
        }
        if (isRecord(parsed)) packetValue = parsed
      } else if (entry.role === "receipt") {
        if (!isRecord(parsed)) {
          integrityOk = false
          findings.push(finding("invalid_receipt", "receipt artifact must be a JSON object", entry.path))
          continue
        }
        receiptValues.push(parsed)
        if (parsed.schema_version !== EVIDENCE_SCHEMA_VERSION) {
          integrityOk = false
          findings.push(
            finding(
              "unsupported_version",
              `receipt schema_version ${JSON.stringify(parsed.schema_version)} is unsupported; expected ${EVIDENCE_SCHEMA_VERSION}`,
              entry.path,
            ),
          )
        }
        const structural = validateReceiptStructure(parsed)
        if (!structural.ok) {
          integrityOk = false
          findings.push(
            finding(
              "invalid_receipt",
              `receipt artifact failed structural validation: ${structural.errors.map((error) => error.code).join(", ")}`,
              entry.path,
            ),
          )
        }
        const lineage = classifyRecordLineage(parsed)
        if (!lineage.ok) {
          integrityOk = false
          findings.push(
            finding("invalid_lineage", `receipt lineage is invalid: ${lineage.detail}`, entry.path),
          )
        }
        if (entry.id !== null && parsed.id !== entry.id) {
          integrityOk = false
          findings.push(
            finding(
              "receipt_id_mismatch",
              `receipt id ${JSON.stringify(parsed.id)} does not match manifest id ${JSON.stringify(entry.id)}`,
              entry.path,
            ),
          )
        }
      } else if (entry.role === "source-manifest") {
        if (!isRecord(parsed)) {
          integrityOk = false
          findings.push(finding("invalid_source_manifest", "source manifest must be a JSON object", entry.path))
          continue
        }
        sourceManifestValue = parsed
        const classified = classifyStoreManifest(parsed, manifest.original_provenance.run_id, {
          allowIncomplete: true,
        })
        if (!classified.ok) {
          integrityOk = false
          findings.push(
            finding(
              "invalid_source_manifest",
              `source store manifest failed validation: ${classified.detail}`,
              entry.path,
            ),
          )
        } else {
          sourceManifestRecords = classified.manifest
        }
      }
    }
  }

  // Cross-artifact lineage and manifest consistency checks.
  if (manifest !== null) {
    const receiptEntries = manifest.artifacts.filter((entry) => entry.role === "receipt")
    const receiptIds = new Set(
      receiptEntries.map((entry) => entry.id).filter((id): id is string => id !== null),
    )
    const packetEntry = manifest.artifacts.find((entry) => entry.role === "packet") ?? null
    const sourceEntry = manifest.artifacts.find((entry) => entry.role === "source-manifest") ?? null
    const packetEvidenceIds = new Set<string>()
    if (packetValue !== null && Array.isArray(packetValue.evidence)) {
      for (const receipt of packetValue.evidence) {
        if (isRecord(receipt) && isNonEmptyString(receipt.id)) packetEvidenceIds.add(receipt.id)
        if (isRecord(receipt)) receiptValues.push(receipt)
      }
    }
    if (sourceManifestRecords !== null) {
      const sourceReceiptIds = new Set(sourceManifestRecords.receipts.map((entry) => entry.id))
      const receiptPathById = new Map<string, string>()
      for (const entry of manifest.artifacts) {
        if (entry.role === "receipt" && entry.id !== null) receiptPathById.set(entry.id, entry.path)
      }
      for (const id of sourceReceiptIds) {
        if (!receiptIds.has(id)) {
          integrityOk = false
          findings.push(
            finding(
              "missing_required_receipt",
              `source store manifest requires receipt ${id} which is missing from the bundle manifest`,
              sourceEntry?.path ?? null,
            ),
          )
        }
      }
      for (const id of receiptIds) {
        if (!sourceReceiptIds.has(id)) {
          integrityOk = false
          findings.push(
            finding(
              "unrelated_receipt",
              `bundle receipt ${id} is not referenced by the source store manifest`,
              receiptPathById.get(id) ?? null,
            ),
          )
        }
      }
      // Cross-check original provenance digests against the actual
      // source-manifest artifact entry/digests (tampered provenance with a
      // recomputed bundle_id must still fail closed).
      if (sourceEntry !== null) {
        if (
          manifest.original_provenance.source_manifest.exact_bytes_digest !==
          sourceEntry.digest.value
        ) {
          integrityOk = false
          findings.push(
            finding(
              "manifest_lineage_mismatch",
              "original_provenance.source_manifest.exact_bytes_digest does not match the store-manifest artifact exact-bytes digest",
              sourceEntry.path,
            ),
          )
        }
        if (
          manifest.original_provenance.source_manifest.canonical_json_digest !==
          sourceEntry.canonical_json_digest.value
        ) {
          integrityOk = false
          findings.push(
            finding(
              "manifest_lineage_mismatch",
              "original_provenance.source_manifest.canonical_json_digest does not match the store-manifest artifact canonical-json digest",
              sourceEntry.path,
            ),
          )
        }
      }
      if (sourceManifestRecords.run_id !== manifest.original_provenance.run_id) {
        integrityOk = false
        findings.push(
          finding(
            "manifest_lineage_mismatch",
            "source store manifest run_id does not match original_provenance.run_id",
            sourceEntry?.path ?? null,
          ),
        )
      }
      if (sourceManifestRecords.policy_digest !== manifest.policy_digest) {
        integrityOk = false
        findings.push(
          finding(
            "mismatched_policy",
            "source store manifest policy_digest does not match the bundle manifest policy_digest",
            sourceEntry?.path ?? null,
          ),
        )
      }
      if (sourceManifestRecords.subject_reviewed_digest !== manifest.subject.reviewed_subject_digest) {
        integrityOk = false
        findings.push(
          finding(
            "mismatched_subject",
            "source store manifest subject_reviewed_digest does not match the bundle manifest subject",
            sourceEntry?.path ?? null,
          ),
        )
      }
      if (sourceManifestRecords.created_at !== manifest.created_at) {
        integrityOk = false
        findings.push(
          finding(
            "manifest_lineage_mismatch",
            "source store manifest created_at does not match the bundle manifest created_at",
            sourceEntry?.path ?? null,
          ),
        )
      }
      if (sourceManifestRecords.kind !== "review-packet") {
        integrityOk = false
        findings.push(
          finding("invalid_source_manifest", "source store manifest kind must be review-packet", sourceEntry?.path ?? null),
        )
      }
      if (sourceManifestRecords.status !== "completed") {
        integrityOk = false
        findings.push(
          finding(
            "incomplete_source",
            `source store manifest status is ${sourceManifestRecords.status}, not completed`,
            sourceEntry?.path ?? null,
          ),
        )
      }
      if (
        packetEntry !== null &&
        sourceManifestRecords.packet &&
        isRecord(sourceManifestRecords.packet) &&
        typeof sourceManifestRecords.packet.exact_byte_digest === "string"
      ) {
        if (packetEntry.digest.value !== sourceManifestRecords.packet.exact_byte_digest) {
          integrityOk = false
          findings.push(
            finding(
              "manifest_lineage_mismatch",
              "packet artifact digest does not match the source store manifest packet digest",
              packetEntry.path,
            ),
          )
        }
        if (
          typeof sourceManifestRecords.packet.canonical_json_digest === "string" &&
          packetEntry.canonical_json_digest.value !==
            sourceManifestRecords.packet.canonical_json_digest
        ) {
          integrityOk = false
          findings.push(
            finding(
              "manifest_lineage_mismatch",
              "packet artifact canonical-json digest does not match the source store manifest packet canonical-json digest",
              packetEntry.path,
            ),
          )
        }
      }
      if (
        packetEntry !== null &&
        sourceManifestRecords.packet &&
        isRecord(sourceManifestRecords.packet) &&
        typeof sourceManifestRecords.packet.ref === "string" &&
        packetEntry.id === null
      ) {
        // Packet path is checked structurally; matching ref is recorded in provenance.
        if (packetEntry.provenance.source_ref !== `artifacts/${sourceManifestRecords.packet.ref}`) {
          integrityOk = false
          findings.push(
            finding(
              "manifest_lineage_mismatch",
              "packet artifact provenance source_ref does not match the source store manifest packet ref",
              packetEntry.path,
            ),
          )
        }
      }
    }
    for (const id of packetEvidenceIds) {
      if (!receiptIds.has(id)) {
        integrityOk = false
        findings.push(
          finding(
            "missing_required_receipt",
            `packet embeds receipt ${id} which is missing from the bundle manifest`,
            packetEntry?.path ?? null,
          ),
        )
      }
    }
    // Packet subject/policy vs manifest subject/policy.
    if (packetValue !== null) {
      const packetSubject = isRecord(packetValue.subject) ? packetValue.subject : null
      if (packetSubject !== null) {
        if (manifest.subject.reviewed_subject_digest !== packetSubject.reviewed_subject_digest) {
          integrityOk = false
          findings.push(
            finding(
              "mismatched_subject",
              "bundle manifest subjected reviewed digest does not match the packet subject",
              packetEntry?.path ?? null,
            ),
          )
        }
        if (isDigestString(packetSubject.working_tree_digest)) {
          if (manifest.subject.working_tree_digest !== packetSubject.working_tree_digest) {
            integrityOk = false
            findings.push(
              finding(
                "mismatched_subject",
                "bundle manifest working_tree_digest does not match the packet subject",
                packetEntry?.path ?? null,
              ),
            )
          }
        }
      }
      if (isDigestString(packetValue.policy_digest) && manifest.policy_digest !== packetValue.policy_digest) {
        integrityOk = false
        findings.push(
          finding(
            "mismatched_policy",
            "bundle manifest policy_digest does not match the packet policy_digest",
            packetEntry?.path ?? null,
          ),
        )
      }
      const packetSpec = isRecord(packetValue.spec) ? packetValue.spec : null
      if (packetSpec !== null) {
        if (manifest.spec.id !== packetSpec.id || manifest.spec.digest !== packetSpec.digest) {
          integrityOk = false
          findings.push(
            finding(
              "mismatched_spec",
              "bundle manifest spec id/digest does not match the packet spec",
              packetEntry?.path ?? null,
            ),
          )
        }
      }
    }
    // Lineage: each receipt with derived_from has a manifest lineage parent.
    const lineageParentIds = new Set(manifest.lineage.parents.map((parent) => parent.receipt_id))
    const seenReceipts = new Set<string>()
    for (const entry of manifest.artifacts) {
      if (entry.role !== "receipt" || entry.id === null) continue
      if (seenReceipts.has(entry.id)) continue
      seenReceipts.add(entry.id)
      const value = artifactValues.get(entry.path)
      if (!isRecord(value)) continue
      if (isRecord(value.derived_from)) {
        if (!lineageParentIds.has(entry.id)) {
          integrityOk = false
          findings.push(
            finding(
              "missing_lineage_record",
              `receipt ${entry.id} has derived_from but no declared lineage parent record; lineage cannot be assumed complete`,
              entry.path,
            ),
          )
        }
      }
    }
    for (const parent of manifest.lineage.parents) {
      if (parent.resolved && parent.kind === "receipt" && !receiptIds.has(parent.id)) {
        integrityOk = false
        findings.push(
          finding(
            "unresolved_lineage_parent",
            `lineage parent ${parent.id} for receipt ${parent.receipt_id} is not present in the bundle`,
            null,
          ),
        )
      }
    }
    if (manifest.lineage.status === "unknown" && manifest.lineage.omissions.length === 0) {
      integrityOk = false
      findings.push(
        finding(
          "missing_lineage_omission",
          "unknown lineage requires an explicit recorded omission",
          BUNDLE_MANIFEST_FILE,
        ),
      )
    }
  }

  // Recorded provenance/assessment labels never uplift on copy or validity.
  const recordedProvenance = {
    status: manifest !== null ? ("recorded" as const) : ("invalid" as const),
    level: "declared" as const,
    authorization: BUNDLE_AUTHORIZATION,
    original_provenance: manifestSummary.original_provenance,
  }

  // Applicability under explicit current facts only; absent stays unknown.
  const states: {
    subject: "unknown" | "match" | "mismatch" | "invalid"
    policy: "unknown" | "match" | "mismatch" | "invalid"
    spec: "unknown" | "match" | "mismatch" | "invalid"
    inputs: "unknown" | "match" | "mismatch" | "invalid"
    tool_version: "unknown" | "match" | "mismatch" | "invalid"
  } = {
    subject: "unknown",
    policy: "unknown",
    spec: "unknown",
    inputs: "unknown",
    tool_version: "unknown",
  }
  if (manifest !== null && currentSupplied) {
    if (current.subject !== null) {
      const s = current.subject
      const matchedFields: string[] = []
      const mismatchedFields: string[] = []
      const checkField = (name: string, recorded: string | null, supplied: string | null) => {
        if (supplied === null) return
        if (recorded === supplied) matchedFields.push(name)
        else mismatchedFields.push(name)
      }
      checkField("reviewed_subject_digest", manifest.subject.reviewed_subject_digest, current.subject.reviewedSubjectDigest)
      checkField("base", manifest.subject.base, current.subject.base)
      checkField("head", manifest.subject.head, current.subject.head)
      checkField("working_tree_digest", manifest.subject.working_tree_digest, current.subject.workingTreeDigest)
      if (mismatchedFields.length > 0) {
        states.subject = "mismatch"
        findings.push(
          finding(
            "current_subject_mismatch",
            `explicit current subject differs from recorded subject on: ${mismatchedFields.join(", ")}`,
            null,
          ),
        )
      } else if (matchedFields.length > 0) {
        states.subject = "match"
      }
    }
    if (current.policyDigest !== null) {
      if (current.policyDigest === manifest.policy_digest) {
        states.policy = "match"
      } else {
        states.policy = "mismatch"
        findings.push(
          finding("current_policy_mismatch", "explicit current policy_digest differs from recorded policy_digest", null),
        )
      }
    }
    if (current.spec !== null) {
      const mismatchFields: string[] = []
      if (current.spec.id !== null && current.spec.id !== manifest.spec.id) mismatchFields.push("id")
      if (current.spec.digest !== null && current.spec.digest !== manifest.spec.digest) mismatchFields.push("digest")
      if (current.spec.scope !== null) {
        const recorded = [...manifest.spec.scope].sort(compareText)
        const supplied = [...current.spec.scope].sort(compareText)
        if (
          recorded.length !== supplied.length ||
          recorded.some((entry, index) => entry !== supplied[index])
        ) {
          mismatchFields.push("scope")
        }
      }
      if (mismatchFields.length > 0) {
        states.spec = "mismatch"
        findings.push(
          finding(
            "current_spec_mismatch",
            `explicit current spec differs from recorded spec on: ${mismatchFields.join(", ")}`,
            null,
          ),
        )
      } else if (current.spec.id !== null || current.spec.digest !== null || current.spec.scope !== null) {
        states.spec = "match"
      }
    }
    if (current.inputs !== null) {
      const recordedInputs = new Map<string, string>()
      for (const receipt of receiptValues) {
        if (!Array.isArray(receipt.inputs)) continue
        for (const item of receipt.inputs) {
          if (isRecord(item) && isNonEmptyString(item.ref) && isNonEmptyString(item.digest)) {
            recordedInputs.set(item.ref, item.digest)
          }
        }
      }
      const suppliedInputs = new Map(current.inputs.map((item) => [item.ref, item.digest]))
      const mismatched: string[] = []
      const missing: string[] = []
      const unrelated: string[] = []
      for (const [ref, digest] of recordedInputs) {
        const supplied = suppliedInputs.get(ref)
        if (supplied === undefined) missing.push(ref)
        else if (supplied !== digest) mismatched.push(ref)
      }
      for (const ref of suppliedInputs.keys()) {
        if (!recordedInputs.has(ref)) unrelated.push(ref)
      }
      if (mismatched.length > 0) {
        states.inputs = "mismatch"
        findings.push(
          finding(
            "current_input_mismatch",
            `explicit current inputs differ for recorded input(s): ${mismatched.sort(compareText).join(", ")}`,
            null,
          ),
        )
      }
      if (missing.length > 0) {
        states.inputs = "mismatch"
        findings.push(
          finding(
            "current_input_missing",
            `explicit current inputs omit recorded input(s): ${missing.sort(compareText).join(", ")}`,
            null,
          ),
        )
      }
      if (unrelated.length > 0) {
        states.inputs = "mismatch"
        findings.push(
          finding(
            "current_input_unrelated",
            `explicit current inputs add unreviewed/unrelated input(s): ${unrelated.sort(compareText).join(", ")}`,
            null,
          ),
        )
      }
      if (mismatched.length === 0 && missing.length === 0 && unrelated.length === 0) {
        states.inputs = recordedInputs.size > 0 ? "match" : "match"
      }
    }
    if (current.trustedProducers !== null) {
      const recordedProducers: string[] = []
      for (const receipt of receiptValues) {
        if (isRecord(receipt) && isRecord(receipt.producer)) {
          const name = receipt.producer.name
          const version = receipt.producer.version
          if (isNonEmptyString(name) && isNonEmptyString(version)) recordedProducers.push(`${name}@${version}`)
        }
      }
      const trusted = new Set(current.trustedProducers)
      const untrusted = [...new Set(recordedProducers)].filter((entry) => !trusted.has(entry)).sort(compareText)
      if (untrusted.length > 0) {
        states.tool_version = "mismatch"
        findings.push(
          finding(
            "producer_not_trusted",
            `recorded producer/tool version(s) not in explicit trusted_producers: ${untrusted.join(", ")}; this is compatibility configuration, not authentication`,
            null,
          ),
        )
      } else {
        states.tool_version = recordedProducers.length > 0 ? "match" : "unknown"
      }
    }
  }
  const applicabilityStatus: BundleInspectionResult["applicability"]["status"] =
    !currentSupplied
      ? "unknown"
      : states.subject === "invalid" ||
          states.policy === "invalid" ||
          states.spec === "invalid" ||
          states.inputs === "invalid" ||
          states.tool_version === "invalid"
        ? "invalid"
        : findings.some(
              (item) =>
                item.code.startsWith("current_") || item.code === "producer_not_trusted",
            )
          ? states.subject === "mismatch" || states.policy === "mismatch" || states.spec === "mismatch"
            ? "stale"
            : "mismatched"
          : Object.values(states).some((state) => state === "unknown")
            ? "unknown"
            : "current"

  const sortedFindings = dedupeFindings(findings)
  const hasFindings = sortedFindings.length > 0
  const isCurrentFinding = (code: string): boolean =>
    code.startsWith("current_") || code === "producer_not_trusted"
  const integrity =
    integrityOk && !sortedFindings.some((item) => !isCurrentFinding(item.code))
      ? "valid"
      : "findings"
  return {
    schema: BUNDLE_RESULT_SCHEMA,
    contract_version: BUNDLE_CONTRACT_VERSION,
    verb: "inspect-bundle",
    outcome: hasFindings ? "findings" : "valid",
    exit_code: hasFindings ? 1 : 0,
    query_only: true,
    authorization: BUNDLE_AUTHORIZATION,
    enforce_eligible: false,
    bundle: manifestSummary,
    artifacts: resultEntries,
    integrity,
    recorded_provenance: recordedProvenance,
    applicability: {
      status: applicabilityStatus,
      current_supplied: currentSupplied,
      supplied_fields: [...current.suppliedFields].sort(compareText),
      states,
    },
    authorization_status: BUNDLE_AUTHORIZATION,
    findings: sortedFindings,
    error: null,
  }
}

// ---------------------------------------------------------------------------
// Detailed inspection facts (SPEC-0225 additive, pure)
//
// `inspectBundleFacts` above stays byte/behavior-compatible. This additive
// helper exposes the normalized validated manifest/packet/receipt/current facts
// and deterministic packet-embedded-claim comparisons that the pure
// review-ready projection consumes without re-parsing, re-reading or
// re-validating anything.

export type DetailedReceiptResult = {
  readonly id: string
  readonly result: string
}

export type DetailedProducer = {
  readonly name: string
  readonly version: string
}

export type DetailedReceiptInput = {
  readonly ref: string
  readonly digest: string
}

export type DetailedBundleReceipt = {
  readonly id: string
  readonly bundle_path: string
  readonly source_ref: string
  readonly size: number
  readonly exact_bytes_digest: string
  readonly canonical_json_digest: string
  readonly provenance: BundleArtifactProvenance
  readonly status: "valid" | "invalid"
  readonly validation_errors: readonly string[]
  readonly schema_version: string | null
  readonly created_at: string | null
  readonly producer: DetailedProducer | null
  readonly subject: {
    readonly repo: string | null
    readonly base: string | null
    readonly tree: string | null
  } | null
  readonly policy_digest: string | null
  readonly evidence_basis: string | null
  readonly inputs: readonly DetailedReceiptInput[]
  readonly results: readonly DetailedReceiptResult[]
  readonly lineage: { readonly ok: boolean; readonly detail: string }
}

export type DetailedPacketCheck = {
  readonly id: string
  readonly required: boolean
  readonly approval: boolean | null
  readonly accepted_bases: readonly string[] | null
}

export type DetailedPacketCriterion = {
  readonly id: string
  readonly text_digest: string
}

export type DetailedPacketReceiptClaim = {
  readonly claim_index: number
  readonly id: string
  readonly results: readonly DetailedReceiptResult[]
  readonly producer: DetailedProducer | null
  readonly inputs: readonly DetailedReceiptInput[]
}

export type DetailedBundlePacket = {
  readonly artifact_path: string
  readonly valid: true
  readonly schema_version: string | null
  readonly id: string | null
  readonly created_at: string | null
  readonly subject: {
    readonly base: string | null
    readonly head: string | null
    readonly working_tree_digest: string | null
    readonly reviewed_subject_digest: string | null
  } | null
  readonly spec: {
    readonly id: string | null
    readonly digest: string | null
    readonly scope: readonly string[]
  } | null
  readonly policy_digest: string | null
  readonly criteria: readonly DetailedPacketCriterion[]
  readonly checks: readonly DetailedPacketCheck[]
  readonly receipt_claims: readonly DetailedPacketReceiptClaim[]
}

export type DetailedClaimComparison = {
  readonly receipt_id: string
  readonly claim_index: number
  readonly artifact_path: string | null
  readonly artifact_status: "valid" | "invalid" | null
  readonly status: "match" | "mismatch" | "missing_artifact"
  readonly mismatched_fields: readonly (
    | "artifact"
    | "id"
    | "results"
    | "producer"
    | "inputs"
  )[]
}

export type DetailedInputComparison = {
  readonly ref: string
  readonly recorded_digest: string | null
  readonly current_digest: string | null
  readonly state: "match" | "mismatch" | "missing" | "unrelated" | "unknown"
}

export type DetailedCurrentFacts = {
  readonly supplied: boolean
  readonly supplied_fields: readonly string[]
  readonly subject: NormalizedBundleCurrent["subject"]
  readonly policy_digest: string | null
  readonly spec: NormalizedBundleCurrent["spec"]
  readonly trusted_producers: readonly string[] | null
  readonly required_checks: readonly string[] | null
  readonly authorized_exceptions: readonly BundleCurrentException[] | null
  readonly obligations: readonly BundleCurrentObligation[]
  readonly bindings: readonly BundleCurrentBinding[]
  readonly inputs: readonly DetailedReceiptInput[] | null
  readonly now: string | null
  readonly recorded_inputs: readonly DetailedReceiptInput[]
  readonly input_comparison: readonly DetailedInputComparison[]
  readonly recorded_producers: readonly string[]
  readonly receipt_producers: readonly string[]
  readonly manifest_producers: readonly string[]
  readonly untrusted_producers: readonly string[]
  readonly tool_manifest_mismatch: boolean
  readonly dependency_coverage: "complete" | "partial" | "unknown"
  readonly applicability: {
    readonly status: BundleInspectionResult["applicability"]["status"]
    readonly current_supplied: boolean
    readonly supplied_fields: readonly string[]
    readonly states: BundleInspectionResult["applicability"]["states"]
  }
}

export type DetailedBundleFacts = {
  readonly inspection: BundleInspectionResult
  readonly manifest: EvidenceBundleManifest | null
  readonly packet: DetailedBundlePacket | null
  readonly receipts: readonly DetailedBundleReceipt[]
  readonly current: DetailedCurrentFacts
  readonly findings: readonly BundleFinding[]
  readonly claim_comparisons: readonly DetailedClaimComparison[]
  readonly claim_findings: readonly BundleFinding[]
}

function normalizeProducer(value: unknown): DetailedProducer | null {
  if (!isRecord(value)) return null
  if (!isNonEmptyString(value.name) || !isNonEmptyString(value.version)) return null
  return { name: value.name, version: value.version }
}

function normalizeInputList(value: unknown): DetailedReceiptInput[] {
  const out: DetailedReceiptInput[] = []
  if (!Array.isArray(value)) return out
  for (const item of value) {
    if (!isRecord(item)) continue
    if (typeof item.ref !== "string" || typeof item.digest !== "string") continue
    out.push({ ref: item.ref, digest: item.digest })
  }
  return out.sort((left, right) => compareText(left.ref, right.ref) || compareText(left.digest, right.digest))
}

function normalizeReceiptResults(value: unknown): DetailedReceiptResult[] {
  const out: DetailedReceiptResult[] = []
  if (!Array.isArray(value)) return out
  for (const item of value) {
    if (!isRecord(item)) continue
    if (typeof item.id !== "string" || item.id.length === 0) continue
    if (typeof item.result !== "string") continue
    out.push({ id: item.id, result: item.result })
  }
  return out.sort((left, right) => compareText(left.id, right.id) || compareText(left.result, right.result))
}

function producerKey(value: DetailedProducer): string {
  return `${value.name}@${value.version}`
}

type ObservedArtifactState = {
  readonly parsed: unknown
  readonly parsedOk: boolean
  readonly integrityErrors: readonly string[]
}

export function inspectBundleFactsDetailed(
  input: InspectBundleFactsInput,
): DetailedBundleFacts {
  const inspection = inspectBundleFacts(input)
  let manifest: EvidenceBundleManifest | null = null
  if (input.manifestPresent && input.manifestParseError === null) {
    const validated = validateBundleManifest(input.manifestValue)
    if (validated.ok && validated.manifest !== null) manifest = validated.manifest
  }

  const observedByPath = new Map<string, ObservedBundleFile>()
  for (const file of input.files) observedByPath.set(file.path, file)
  const artifactStates = new Map<string, ObservedArtifactState>()
  const artifactValues = new Map<string, unknown>()
  if (manifest !== null) {
    for (const entry of manifest.artifacts) {
      const errors: string[] = []
      const observed = observedByPath.get(entry.path)
      let bytes: Buffer | null = null
      if (observed === undefined) {
        errors.push("missing_artifact")
      } else if (observed.kind !== "file") {
        errors.push("unsafe_path")
      } else if (observed.read_error !== null) {
        errors.push(observed.read_error === "limit_exceeded" ? "size_exceeded" : "unreadable_artifact")
      } else if (observed.bytes === null) {
        errors.push("missing_artifact")
      } else {
        bytes = observed.bytes
        if (bytes.length !== entry.size) errors.push("size_mismatch")
        if (exactBytesDigestOf(bytes) !== entry.digest.value) errors.push("digest_mismatch")
      }
      let parsed: unknown = null
      let parsedOk = false
      if (bytes !== null) {
        const text = bytes.toString("utf8")
        try {
          parsed = JSON.parse(text)
          parsedOk = true
        } catch {
          errors.push("corrupt_artifact")
        }
        if (parsedOk && canonicalJsonDigestOf(parsed) !== entry.canonical_json_digest.value) {
          errors.push("canonical_digest_mismatch")
        }
        if (containsSensitiveContent(text)) errors.push("sensitive_content")
      }
      if (parsedOk) artifactValues.set(entry.path, parsed)
      artifactStates.set(entry.path, {
        parsed,
        parsedOk,
        integrityErrors: [...new Set(errors)].sort(compareText),
      })
    }
  }

  const packetEntry =
    manifest === null ? null : manifest.artifacts.find((entry) => entry.role === "packet") ?? null
  let packet: DetailedBundlePacket | null = null
  const packetValue = packetEntry === null ? undefined : artifactValues.get(packetEntry.path)
  if (packetEntry !== null && packetValue !== undefined && validatePacket(packetValue).ok && isRecord(packetValue)) {
    const packetRecord = packetValue
    const rawSubject = isRecord(packetRecord.subject) ? packetRecord.subject : null
    const rawSpec = isRecord(packetRecord.spec) ? packetRecord.spec : null
    const criteria: DetailedPacketCriterion[] = []
    if (rawSpec !== null && Array.isArray(rawSpec.criteria)) {
      for (const item of rawSpec.criteria) {
        if (!isRecord(item) || !isNonEmptyString(item.id) || !isNonEmptyString(item.text_digest)) continue
        criteria.push({ id: item.id, text_digest: item.text_digest })
      }
    }
    const checks: DetailedPacketCheck[] = []
    if (Array.isArray(packetRecord.checks)) {
      for (const item of packetRecord.checks) {
        if (!isRecord(item) || !isNonEmptyString(item.id)) continue
        checks.push({
          id: item.id,
          required: item.required === true,
          approval: typeof item.approval === "boolean" ? item.approval : null,
          accepted_bases:
            Array.isArray(item.accepted_bases) && item.accepted_bases.every((basis) => typeof basis === "string")
              ? [...item.accepted_bases].map(String).sort(compareText)
              : null,
        })
      }
    }
    const receiptClaims: DetailedPacketReceiptClaim[] = []
    if (Array.isArray(packetRecord.evidence)) {
      packetRecord.evidence.forEach((raw, claimIndex) => {
        if (!isRecord(raw)) return
        receiptClaims.push({
          claim_index: claimIndex,
          id: typeof raw.id === "string" ? raw.id : "",
          results: normalizeReceiptResults(raw.results),
          producer: normalizeProducer(raw.producer),
          inputs: normalizeInputList(raw.inputs),
        })
      })
    }
    packet = {
      artifact_path: packetEntry.path,
      valid: true,
      schema_version: typeof packetRecord.schema_version === "string" ? packetRecord.schema_version : null,
      id: typeof packetRecord.id === "string" ? packetRecord.id : null,
      created_at: typeof packetRecord.created_at === "string" ? packetRecord.created_at : null,
      subject: rawSubject === null
        ? null
        : {
            base: nullableStringValue(rawSubject.base),
            head: nullableStringValue(rawSubject.head),
            working_tree_digest: nullableStringValue(rawSubject.working_tree_digest),
            reviewed_subject_digest: nullableStringValue(rawSubject.reviewed_subject_digest),
          },
      spec: rawSpec === null
        ? null
        : {
            id: nullableStringValue(rawSpec.id),
            digest: nullableStringValue(rawSpec.digest),
            scope: stringListValue(rawSpec.scope).sort(compareText),
          },
      policy_digest: nullableStringValue(packetRecord.policy_digest),
      criteria: criteria.sort((left, right) => compareText(left.id, right.id) || compareText(left.text_digest, right.text_digest)),
      checks: checks.sort((left, right) => compareText(left.id, right.id) || Number(right.required) - Number(left.required)),
      receipt_claims: receiptClaims.sort((left, right) => compareText(left.id, right.id) || left.claim_index - right.claim_index),
    }
  }

  const sourceEntry =
    manifest === null
      ? null
      : manifest.artifacts.find((entry) => entry.role === "source-manifest") ?? null
  const sourceValue = sourceEntry === null ? undefined : artifactValues.get(sourceEntry.path)
  let sourceManifest: StoreManifest | null = null
  if (manifest !== null && sourceValue !== undefined) {
    const classified = classifyStoreManifest(sourceValue, manifest.original_provenance.run_id, {
      allowIncomplete: true,
    })
    if (classified.ok) sourceManifest = classified.manifest
  }

  const manifestReceiptByKey = new Map<string, BundleArtifactEntry>()
  if (manifest !== null) {
    for (const entry of manifest.artifacts) {
      if (entry.role === "receipt" && entry.id !== null) {
        manifestReceiptByKey.set(entry.path, entry)
      }
    }
  }
  const manifestReceiptById = new Map<string, BundleArtifactEntry>()
  for (const entry of manifestReceiptByKey.values()) {
    if (entry.id !== null && !manifestReceiptById.has(entry.id)) manifestReceiptById.set(entry.id, entry)
  }

  const receipts: DetailedBundleReceipt[] = []
  const sourceReceiptFindings: BundleFinding[] = []
  if (manifest !== null && sourceManifest !== null) {
    for (const ref of sourceManifest.receipts) {
      const entry = manifestReceiptById.get(ref.id)
      if (entry === undefined) continue
      const state = artifactStates.get(entry.path)
      const errors = new Set<string>()
      if (state === undefined) errors.add("missing_artifact")
      else for (const error of state.integrityErrors) errors.add(error)
      const parsed = state?.parsedOk === true ? state.parsed : undefined
      const record = isRecord(parsed) ? parsed : null
      const schemaVersion =
        record !== null && typeof record.schema_version === "string" ? record.schema_version : null
      if (record !== null && schemaVersion !== EVIDENCE_SCHEMA_VERSION) errors.add("unsupported_version")
      if (record === null) errors.add("invalid_receipt")
      if (record !== null) {
        const structural = validateReceiptStructure(record)
        if (!structural.ok) {
          errors.add("invalid_receipt")
          for (const error of structural.errors) errors.add(error.code)
        }
        const lineage = classifyRecordLineage(record)
        if (!lineage.ok) errors.add("invalid_lineage")
        if (entry.id !== null && record.id !== entry.id) errors.add("receipt_id_mismatch")
      }
      const lineageResult = record === null
        ? { ok: false, detail: "receipt artifact is missing or not a JSON object" }
        : classifyRecordLineage(record)
      if (ref.exact_byte_digest !== entry.digest.value) {
        errors.add("source_digest_mismatch")
        sourceReceiptFindings.push(
          finding(
            "manifest_lineage_mismatch",
            `source store manifest exact-bytes digest for receipt ${ref.id} does not match the bundle manifest receipt artifact digest`,
            entry.path,
          ),
        )
      }
      if (ref.canonical_json_digest !== entry.canonical_json_digest.value) {
        errors.add("source_digest_mismatch")
        sourceReceiptFindings.push(
          finding(
            "manifest_lineage_mismatch",
            `source store manifest canonical-json digest for receipt ${ref.id} does not match the bundle manifest receipt artifact digest`,
            entry.path,
          ),
        )
      }
      const rawSubject = record !== null && isRecord(record.subject) ? record.subject : null
      receipts.push({
        id: entry.id ?? ref.id,
        bundle_path: entry.path,
        source_ref: `receipts/${ref.ref}`,
        size: entry.size,
        exact_bytes_digest: entry.digest.value,
        canonical_json_digest: entry.canonical_json_digest.value,
        provenance: entry.provenance,
        status: errors.size === 0 ? "valid" : "invalid",
        validation_errors: [...errors].sort(compareText),
        schema_version: schemaVersion,
        created_at: record !== null && typeof record.created_at === "string" ? record.created_at : null,
        producer: record === null ? null : normalizeProducer(record.producer),
        subject:
          rawSubject === null
            ? null
            : {
                repo: nullableStringValue(rawSubject.repo),
                base: nullableStringValue(rawSubject.base),
                tree: nullableStringValue(rawSubject.tree),
              },
        policy_digest: record !== null ? nullableStringValue(record.policy_digest) : null,
        evidence_basis: record !== null ? nullableStringValue(record.evidence_basis) : null,
        inputs: record === null ? [] : normalizeInputList(record.inputs),
        results: record === null ? [] : normalizeReceiptResults(record.results),
        lineage: { ok: lineageResult.ok, detail: lineageResult.detail },
      })
    }
  }
  receipts.sort((left, right) => compareText(left.id, right.id) || compareText(left.bundle_path, right.bundle_path))

  const claimComparisons: DetailedClaimComparison[] = []
  const claimFindings: BundleFinding[] = []
  if (packet !== null) {
    const receiptById = new Map<string, DetailedBundleReceipt>()
    for (const receipt of receipts) {
      if (!receiptById.has(receipt.id)) receiptById.set(receipt.id, receipt)
    }
    for (const claim of packet.receipt_claims) {
      const artifact = receiptById.get(claim.id) ?? null
      const mismatchedFields: Array<"artifact" | "id" | "results" | "producer" | "inputs"> = []
      let status: "match" | "mismatch" | "missing_artifact" = "match"
      if (artifact === null) {
        status = "missing_artifact"
        mismatchedFields.push("artifact")
      } else {
        if (claim.id !== artifact.id) mismatchedFields.push("id")
        if (JSON.stringify(claim.results) !== JSON.stringify(artifact.results)) mismatchedFields.push("results")
        if (JSON.stringify(claim.producer) !== JSON.stringify(artifact.producer)) mismatchedFields.push("producer")
        if (JSON.stringify(claim.inputs) !== JSON.stringify(artifact.inputs)) mismatchedFields.push("inputs")
        status = mismatchedFields.length > 0 ? "mismatch" : "match"
      }
      claimComparisons.push({
        receipt_id: claim.id,
        claim_index: claim.claim_index,
        artifact_path: artifact === null ? null : artifact.bundle_path,
        artifact_status: artifact === null ? null : artifact.status,
        status,
        mismatched_fields: mismatchedFields,
      })
      if (status !== "match") {
        const detail =
          status === "missing_artifact"
            ? `packet-embedded receipt claim ${JSON.stringify(claim.id)} (index ${claim.claim_index}) has no referenced receipt artifact in the bundle`
            : `packet-embedded receipt claim ${JSON.stringify(claim.id)} (index ${claim.claim_index}) disagrees with the referenced receipt artifact on: ${mismatchedFields.join(", ")}; packet-embedded receipts are untrusted claims, never observed proof`
        claimFindings.push(finding("embedded_receipt_claim_mismatch", detail, packet.artifact_path))
      }
    }
  }
  claimComparisons.sort(
    (left, right) =>
      compareText(left.receipt_id, right.receipt_id) || left.claim_index - right.claim_index,
  )
  const sortedClaimFindings = dedupeFindings(claimFindings)
  const findings = dedupeFindings([...inspection.findings, ...sourceReceiptFindings])

  const validReceipts = receipts.filter((receipt) => receipt.status === "valid")
  const recordedInputMap = new Map<string, string>()
  for (const receipt of validReceipts) {
    for (const entry of receipt.inputs) {
      if (!recordedInputMap.has(entry.ref)) recordedInputMap.set(entry.ref, entry.digest)
    }
  }
  const recordedInputs: DetailedReceiptInput[] = [...recordedInputMap.entries()]
    .map(([ref, digest]) => ({ ref, digest }))
    .sort((left, right) => compareText(left.ref, right.ref))

  const current = input.current
  const currentSupplied = current.supplied === true
  const states: {
    subject: "unknown" | "match" | "mismatch" | "invalid"
    policy: "unknown" | "match" | "mismatch" | "invalid"
    spec: "unknown" | "match" | "mismatch" | "invalid"
    inputs: "unknown" | "match" | "mismatch" | "invalid"
    tool_version: "unknown" | "match" | "mismatch" | "invalid"
  } = {
    subject: "unknown",
    policy: "unknown",
    spec: "unknown",
    inputs: "unknown",
    tool_version: "unknown",
  }
  let inputComparison: DetailedInputComparison[] = []
  const receiptProducers: string[] = []
  const manifestProducers: string[] = []
  let untrustedProducers: string[] = []
  let toolManifestMismatch = false
  if (currentSupplied && manifest !== null) {
    if (current.subject !== null) {
      const s = current.subject
      const matchedFileds: string[] = []
      const mismatchedFields: string[] = []
      const checkField = (name: string, recorded: string | null, supplied: string | null) => {
        if (supplied === null) return
        if (recorded === supplied) matchedFileds.push(name)
        else mismatchedFields.push(name)
      }
      checkField("reviewed_subject_digest", manifest.subject.reviewed_subject_digest, s.reviewedSubjectDigest)
      checkField("base", manifest.subject.base, s.base)
      checkField("head", manifest.subject.head, s.head)
      checkField("working_tree_digest", manifest.subject.working_tree_digest, s.workingTreeDigest)
      if (mismatchedFields.length > 0) states.subject = "mismatch"
      else if (matchedFileds.length > 0) states.subject = "match"
    }
    if (current.policyDigest !== null) {
      states.policy = current.policyDigest === manifest.policy_digest ? "match" : "mismatch"
    }
    if (current.spec !== null) {
      const mismatchFields: string[] = []
      if (current.spec.id !== null && current.spec.id !== manifest.spec.id) mismatchFields.push("id")
      if (current.spec.digest !== null && current.spec.digest !== manifest.spec.digest) mismatchFields.push("digest")
      if (current.spec.scope !== null) {
        const recorded = [...manifest.spec.scope].sort(compareText)
        const supplied = [...current.spec.scope].sort(compareText)
        if (
          recorded.length !== supplied.length ||
          recorded.some((entry, index) => entry !== supplied[index])
        ) {
          mismatchFields.push("scope")
        }
      }
      if (mismatchFields.length > 0) states.spec = "mismatch"
      else if (current.spec.id !== null || current.spec.digest !== null || current.spec.scope !== null) {
        states.spec = "match"
      }
    }
    if (current.inputs === null) {
      inputComparison = recordedInputs.map((entry) => ({
        ref: entry.ref,
        recorded_digest: entry.digest,
        current_digest: null,
        state: "unknown" as const,
      }))
    } else {
      const suppliedInputs = new Map<string, string>()
      for (const item of current.inputs) suppliedInputs.set(item.ref, item.digest)
      let anyInputProblem = false
      for (const entry of recordedInputs) {
        const supplied = suppliedInputs.get(entry.ref)
        if (supplied === undefined) {
          anyInputProblem = true
          inputComparison.push({
            ref: entry.ref,
            recorded_digest: entry.digest,
            current_digest: null,
            state: "missing",
          })
        } else if (supplied === entry.digest) {
          inputComparison.push({
            ref: entry.ref,
            recorded_digest: entry.digest,
            current_digest: supplied,
            state: "match",
          })
        } else {
          anyInputProblem = true
          inputComparison.push({
            ref: entry.ref,
            recorded_digest: entry.digest,
            current_digest: supplied,
            state: "mismatch",
          })
        }
      }
      for (const [ref, digest] of suppliedInputs) {
        if (recordedInputMap.has(ref)) continue
        anyInputProblem = true
        inputComparison.push({
          ref,
          recorded_digest: null,
          current_digest: digest,
          state: "unrelated",
        })
      }
      inputComparison.sort(
        (left, right) =>
          compareText(left.ref, right.ref) ||
          compareText(left.recorded_digest ?? "", right.recorded_digest ?? "") ||
          compareText(left.current_digest ?? "", right.current_digest ?? "") ||
          compareText(left.state, right.state),
      )
      states.inputs = anyInputProblem ? "mismatch" : "match"
    }
    for (const receipt of validReceipts) {
      if (receipt.producer !== null) receiptProducers.push(producerKey(receipt.producer))
    }
    for (const producer of manifest.original_provenance.original_producers) {
      if (isNonEmptyString(producer.name) && isNonEmptyString(producer.version)) {
        manifestProducers.push(`${producer.name}@${producer.version}`)
      }
    }
    const uniqueReceiptProducers = [...new Set(receiptProducers)].sort(compareText)
    receiptProducers.length = 0
    receiptProducers.push(...uniqueReceiptProducers)
    const uniqueManifestProducers = [...new Set(manifestProducers)].sort(compareText)
    manifestProducers.length = 0
    manifestProducers.push(...uniqueManifestProducers)
    if (current.trustedProducers !== null) {
      const trusted = new Set(current.trustedProducers)
      untrustedProducers = receiptProducers.filter((entry) => !trusted.has(entry))
      toolManifestMismatch =
        manifestProducers.length > 0 &&
        (receiptProducers.length !== manifestProducers.length ||
          receiptProducers.some((entry, index) => entry !== manifestProducers[index]))
      if (untrustedProducers.length > 0 || toolManifestMismatch) states.tool_version = "mismatch"
      else states.tool_version = receiptProducers.length > 0 ? "match" : "unknown"
    }
  } else if (currentSupplied && manifest === null) {
    if (current.inputs !== null) {
      const suppliedInputs = new Map<string, string>()
      for (const item of current.inputs) suppliedInputs.set(item.ref, item.digest)
      inputComparison = [...suppliedInputs.entries()]
        .map(([ref, currentDigest]) => ({
          ref,
          recorded_digest: null,
          current_digest: currentDigest,
          state: "unrelated" as const,
        }))
        .sort((left, right) => compareText(left.ref, right.ref))
    }
  }

  const lineageUnknown =
    manifest !== null &&
    (manifest.lineage.status === "unknown" || manifest.lineage.omissions.length > 0)
  const dependencyCoverage: "complete" | "partial" | "unknown" =
    !currentSupplied || current.inputs === null || manifest === null || lineageUnknown
      ? "unknown"
      : inputComparison.some((entry) => entry.state !== "match")
        ? "partial"
        : "complete"

  const applicabilityStatus: BundleInspectionResult["applicability"]["status"] = !currentSupplied
    ? "unknown"
    : states.subject === "invalid" ||
        states.policy === "invalid" ||
        states.spec === "invalid" ||
        states.inputs === "invalid" ||
        states.tool_version === "invalid"
      ? "invalid"
      : states.subject === "mismatch" ||
          states.policy === "mismatch" ||
          states.spec === "mismatch" ||
          states.inputs === "mismatch" ||
          states.tool_version === "mismatch"
        ? states.subject === "mismatch" || states.policy === "mismatch" || states.spec === "mismatch"
          ? "stale"
          : "mismatched"
        : Object.values(states).some((state) => state === "unknown")
          ? "unknown"
          : "current"

  return {
    inspection,
    manifest,
    packet,
    receipts,
    current: {
      supplied: currentSupplied,
      supplied_fields: [...current.suppliedFields].sort(compareText),
      subject: current.subject,
      policy_digest: current.policyDigest,
      spec: current.spec,
      trusted_producers: current.trustedProducers,
      required_checks: current.requiredChecks,
      authorized_exceptions: current.authorizedExceptions,
      obligations: current.obligations ?? [],
      bindings: current.bindings ?? [],
      inputs: current.inputs,
      now: current.now,
      recorded_inputs: recordedInputs,
      input_comparison: inputComparison,
      recorded_producers: [...new Set([...manifestProducers, ...receiptProducers])].sort(compareText),
      receipt_producers: receiptProducers,
      manifest_producers: manifestProducers,
      untrusted_producers: untrustedProducers,
      tool_manifest_mismatch: toolManifestMismatch,
      dependency_coverage: dependencyCoverage,
      applicability: {
        status: applicabilityStatus,
        current_supplied: currentSupplied,
        supplied_fields: [...current.suppliedFields].sort(compareText),
        states,
      },
    },
    findings,
    claim_comparisons: claimComparisons,
    claim_findings: sortedClaimFindings,
  }
}

// ---------------------------------------------------------------------------
// Export result projection helpers

export function emptyExportResult(options: {
  readonly runId?: string | null
  readonly findings?: readonly BundleFinding[]
  readonly outcome?: "exported" | "refused" | "error"
  readonly exitCode?: 0 | 1 | 2
  readonly error?: { code: string; message: string } | null
  readonly recoveryRequired?: boolean
  readonly cleanupState?: BundleExportResult["cleanup"]["state"]
  readonly stagingRemoved?: boolean | null
  readonly outputRemoved?: boolean | null
} = {}): BundleExportResult {
  const findings = dedupeFindings([...(options.findings ?? [])])
  const outcome = options.outcome ?? (findings.length > 0 ? "refused" : "exported")
  const exitCode =
    options.exitCode ??
    (options.error ? 2 : findings.length > 0 || options.recoveryRequired ? 1 : 0)
  return {
    schema: BUNDLE_RESULT_SCHEMA,
    contract_version: BUNDLE_CONTRACT_VERSION,
    verb: "export",
    outcome,
    exit_code: exitCode,
    query_only: false,
    authorization: BUNDLE_AUTHORIZATION,
    enforce_eligible: false,
    assessment_vs_enforced: {
      mode: "assessment",
      enforced: false,
      authorization: BUNDLE_AUTHORIZATION,
    },
    run_id: options.runId ?? null,
    bundle: {
      schema_version: null,
      bundle_id: null,
      manifest_path: null,
      entry_count: 0,
      byte_size: 0,
      entries: [],
    },
    recovery_required: options.recoveryRequired === true,
    cleanup: {
      staging_removed: options.stagingRemoved ?? null,
      output_removed: options.outputRemoved ?? null,
      state: options.cleanupState ?? (options.error ? "not-started" : "clean"),
    },
    findings,
    error: options.error ?? null,
  }
}

export function exportedBundleResult(input: {
  readonly runId: string
  readonly manifest: EvidenceBundleManifest
  readonly manifestBytes: Buffer
  readonly entries: readonly BundleArtifactEntry[]
}): BundleExportResult {
  const byteSize =
    input.manifestBytes.length +
    input.entries.reduce((total, entry) => total + entry.size, 0)
  return {
    schema: BUNDLE_RESULT_SCHEMA,
    contract_version: BUNDLE_CONTRACT_VERSION,
    verb: "export",
    outcome: "exported",
    exit_code: 0,
    query_only: false,
    authorization: BUNDLE_AUTHORIZATION,
    enforce_eligible: false,
    assessment_vs_enforced: {
      mode: "assessment",
      enforced: false,
      authorization: BUNDLE_AUTHORIZATION,
    },
    run_id: input.runId,
    bundle: {
      schema_version: input.manifest.schema_version,
      bundle_id: input.manifest.bundle_id,
      manifest_path: BUNDLE_MANIFEST_FILE,
      entry_count: input.entries.length,
      byte_size: byteSize,
      entries: input.entries
        .map((entry) => ({
          path: entry.path,
          role: entry.role,
          id: entry.id,
          size: entry.size,
          digest: entry.digest.value,
          canonical_json_digest: entry.canonical_json_digest.value,
        }))
        .sort((left, right) => compareText(left.path, right.path)),
    },
    recovery_required: false,
    cleanup: { staging_removed: true, output_removed: false, state: "clean" },
    findings: [],
    error: null,
  }
}

// ---------------------------------------------------------------------------
// Deterministic rendering

function stableResultText(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`
}

export function renderBundleResult(
  result: BundleExportResult | BundleInspectionResult,
  format: "json" | "text" = "text",
): string {
  if (format === "json") return stableResultText(result)
  const lines: string[] = []
  lines.push(`peritia evidence ${result.verb}`)
  lines.push(`outcome: ${result.outcome}`)
  lines.push(`exit: ${result.exit_code}`)
  lines.push(`schema: ${result.schema} (contract ${result.contract_version})`)
  lines.push(`authorization: ${result.authorization}`)
  lines.push(`enforce_eligible: false`)
  if (result.verb === "export") {
    lines.push(`run_id: ${result.run_id ?? "<none>"}`)
    lines.push(`bundle_id: ${result.bundle.bundle_id ?? "<none>"}`)
    lines.push(`manifest_path: ${result.bundle.manifest_path ?? "<none>"}`)
    lines.push(`entries: ${result.bundle.entry_count}`)
    lines.push(`byte_size: ${result.bundle.byte_size}`)
    lines.push(`recovery_required: ${result.recovery_required}`)
    lines.push(`cleanup_state: ${result.cleanup.state}`)
    lines.push(`staging_removed: ${String(result.cleanup.staging_removed)}`)
    lines.push(`output_removed: ${String(result.cleanup.output_removed)}`)
    lines.push("entries:")
    if (result.bundle.entries.length === 0) lines.push("  [none]")
    for (const entry of result.bundle.entries) {
      lines.push(`  ${entry.path} role=${entry.role} id=${entry.id ?? "-"} size=${entry.size} digest=${entry.digest}`)
    }
  } else {
    lines.push(`bundle_schema_version: ${result.bundle.schema_version ?? "<none>"}`)
    lines.push(`bundle_id: ${result.bundle.bundle_id ?? "<none>"}`)
    lines.push(`query_only: ${String(result.query_only)}`)
    lines.push(`integrity: ${result.integrity}`)
    lines.push(`recorded_provenance_level: ${result.recorded_provenance.level}`)
    lines.push(`recorded_provenance_status: ${result.recorded_provenance.status}`)
    lines.push(`applicability: ${result.applicability.status}`)
    lines.push(`current_supplied: ${result.applicability.current_supplied}`)
    lines.push(
      `current_states: subject=${result.applicability.states.subject} policy=${result.applicability.states.policy} spec=${result.applicability.states.spec} inputs=${result.applicability.states.inputs} tool_version=${result.applicability.states.tool_version}`,
    )
    lines.push(`authorization_status: ${result.authorization_status}`)
    lines.push(`omissions: ${result.bundle.omissions.length}`)
    for (const omission of result.bundle.omissions) {
      lines.push(`  ${omission.code} (${omission.scope}): ${omission.detail}`)
    }
    lines.push(`unknowns: ${result.bundle.unknowns.length}`)
    for (const unknown of result.bundle.unknowns) {
      lines.push(`  ${unknown.code} ${unknown.ref ?? "-"}: ${unknown.detail}`)
    }
    lines.push(`artifacts: ${result.artifacts.length}`)
    for (const artifact of result.artifacts) {
      lines.push(
        `  ${artifact.path} role=${artifact.role} id=${artifact.id ?? "-"} size=${artifact.size} digest=${artifact.digest} canonical=${artifact.canonical_json_digest}`,
      )
    }
  }
  lines.push(`findings: ${result.findings.length}`)
  for (const item of result.findings) {
    lines.push(`  ${item.code}${item.path ? ` [${item.path}]` : ""}: ${item.message}`)
  }
  if (result.error !== null) {
    lines.push(`error: ${result.error.code}: ${result.error.message}`)
  }
  return `${lines.join("\n")}\n`
}

export function bundleErrorResult(
  verb: "export" | "inspect-bundle",
  code: string,
  message: string,
): BundleExportResult | BundleInspectionResult {
  if (verb === "export") {
    return emptyExportResult({
      outcome: "error",
      exitCode: 2,
      error: { code, message },
      cleanupState: "not-started",
    })
  }
  return {
    schema: BUNDLE_RESULT_SCHEMA,
    contract_version: BUNDLE_CONTRACT_VERSION,
    verb: "inspect-bundle",
    outcome: "error",
    exit_code: 2,
    query_only: true,
    authorization: BUNDLE_AUTHORIZATION,
    enforce_eligible: false,
    bundle: emptyBundleSummary(null),
    artifacts: [],
    integrity: "findings",
    recorded_provenance: {
      status: "invalid",
      level: "declared",
      authorization: BUNDLE_AUTHORIZATION,
      original_provenance: null,
    },
    applicability: {
      status: "unknown",
      current_supplied: false,
      supplied_fields: [],
      states: {
        subject: "unknown",
        policy: "unknown",
        spec: "unknown",
        inputs: "unknown",
        tool_version: "unknown",
      },
    },
    authorization_status: BUNDLE_AUTHORIZATION,
    findings: [],
    error: { code, message },
  }
}
