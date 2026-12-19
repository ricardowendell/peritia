// evidence-context.mjs — read-only composition for evidence discovery,
// assurance queries and bounded handover context (SPEC-0191 / #118).
//
// Reads the project-local store through the existing SPEC-0190 read-only
// adapter and reuses existing evidence-contract/review-gate/store validation
// rules. Never writes, initializes, caches, executes checks, calls a model or
// touches the network. Current subject/policy/spec/authority/now are explicit
// caller inputs; absent context stays unknown and ineligible. Query output is
// assessment data only, never approval or an enforced gate allow.

import { readFileSync } from "node:fs"
import {
  classifyReceiptProvenance,
  validateReceipt,
  validateReceiptStructure,
} from "./evidence-contract.mjs"
import { isValidReviewTimestamp } from "./review-gate.mjs"
import { getRecord, listRuns, loadStoredReviewPacket } from "./evidence-store-io.mjs"
import {
  classifyListBound,
  classifyRecordLineage,
  validateRunId,
} from "../../src/capabilities/evidence/store.ts"
import {
  MAX_CONTEXT_CAP,
  buildBoundedContext,
  exitCodeForResult,
  projectExplain,
  projectList,
  projectPending,
  projectShow,
  projectStatus,
  renderResult,
  sanitizeUntrustedText,
} from "../../src/capabilities/evidence/context.ts"

const VERBS = new Set(["status", "list", "show", "explain", "pending", "context"])

class InputError extends Error {}

function inputError(message) {
  throw new InputError(message)
}

function isRecord(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

function isStringOrNull(value) {
  return value === null || value === undefined || typeof value === "string"
}

function checkAllowedKeys(value, allowed, label) {
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) inputError(`${label} has unknown field '${key}'`)
  }
}

const DIGEST = /^sha256:[0-9a-f]{64}$/
const isValidDigest = (value) => typeof value === "string" && DIGEST.test(value)

function field(value, label, fallback = "") {
  if (value === undefined) return fallback
  if (value === null) return null
  if (typeof value !== "string") inputError(`${label} must be a string or null`)
  return value
}

function requiredString(value, label) {
  if (typeof value !== "string") inputError(`${label} must be a string`)
  return value
}

function stringArray(value, label) {
  if (value === undefined || value === null) return null
  if (!Array.isArray(value)) inputError(`${label} must be an array of strings`)
  return value.map((item, index) => requiredString(item, `${label}[${index}]`))
}

function normalizeExceptionInput(entry, label) {
  if (!isRecord(entry)) inputError(`${label} must be an object`)
  checkAllowedKeys(
    entry,
    [
      "predicate",
      "subject_digest",
      "spec_digest",
      "subjectDigest",
      "specDigest",
      "scope",
      "reason",
      "authorized_by",
      "authorizedBy",
      "expires_at",
      "expiresAt",
    ],
    label,
  )
  let scope = []
  if (entry.scope !== undefined && entry.scope !== null) {
    scope = stringArray(entry.scope, `${label}.scope`)
  }
  const expiresRaw = entry.expires_at !== undefined ? entry.expires_at : entry.expiresAt
  const expiresAt = field(expiresRaw, `${label}.expires_at`, null)
  return {
    predicate: field(entry.predicate, `${label}.predicate`, ""),
    subjectDigest: field(
      entry.subject_digest !== undefined ? entry.subject_digest : entry.subjectDigest,
      `${label}.subject_digest`,
      "",
    ),
    specDigest: field(entry.spec_digest !== undefined ? entry.spec_digest : entry.specDigest, `${label}.spec_digest`, ""),
    scope,
    reason: field(entry.reason, `${label}.reason`, ""),
    authorizedBy: field(
      entry.authorized_by !== undefined ? entry.authorized_by : entry.authorizedBy,
      `${label}.authorized_by`,
      "",
    ),
    expiresAt: expiresAt === null ? null : expiresAt,
  }
}

function parseCurrentFile(path) {
  if (!path) return null
  let text
  try {
    text = readFileSync(path, "utf8")
  } catch (error) {
    inputError(`cannot read current context file: ${error && error.message ? error.message : "read error"}`)
  }
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch (error) {
    inputError(`current context file is not valid JSON: ${error && error.message ? error.message : "parse error"}`)
  }
  if (!isRecord(parsed)) inputError("current context JSON must be an object")
  checkAllowedKeys(
    parsed,
    [
      "subject",
      "policy_digest",
      "policyDigest",
      "spec",
      "trusted_producers",
      "trustedProducers",
      "required_checks",
      "requiredChecks",
      "authorized_exceptions",
      "authorizedExceptions",
      "now",
      "obligations",
      "bindings",
      "inputs",
    ],
    "current context",
  )
  const suppliedFields = []
  let subject = null
  if (parsed.subject !== undefined && parsed.subject !== null) {
    if (!isRecord(parsed.subject)) inputError("current.subject must be an object or null")
    checkAllowedKeys(
      parsed.subject,
      ["base", "head", "working_tree_digest", "workingTreeDigest", "reviewed_subject_digest", "reviewedSubjectDigest"],
      "current.subject",
    )
    const wt = parsed.subject.working_tree_digest ?? parsed.subject.workingTreeDigest
    const rs = parsed.subject.reviewed_subject_digest ?? parsed.subject.reviewedSubjectDigest
    subject = {
      base: field(parsed.subject.base, "current.subject.base", null),
      head: field(parsed.subject.head, "current.subject.head", null),
      workingTreeDigest: field(wt, "current.subject.working_tree_digest", null),
      reviewedSubjectDigest: field(rs, "current.subject.reviewed_subject_digest", null),
    }
    suppliedFields.push("subject")
  }
  const policyRaw = parsed.policy_digest !== undefined ? parsed.policy_digest : parsed.policyDigest
  const policyDigest = field(policyRaw, "current.policy_digest", null)
  if (policyDigest !== null) suppliedFields.push("policy_digest")
  let spec = null
  if (parsed.spec !== undefined && parsed.spec !== null) {
    if (!isRecord(parsed.spec)) inputError("current.spec must be an object or null")
    checkAllowedKeys(parsed.spec, ["id", "digest", "scope"], "current.spec")
    const scopeRaw = parsed.spec.scope
    let scope = null
    if (scopeRaw !== undefined && scopeRaw !== null) {
      scope = stringArray(scopeRaw, "current.spec.scope")
    }
    spec = {
      id: field(parsed.spec.id, "current.spec.id", null),
      digest: field(parsed.spec.digest, "current.spec.digest", null),
      scope,
    }
    suppliedFields.push("spec")
  }
  const trustedRaw =
    parsed.trusted_producers !== undefined ? parsed.trusted_producers : parsed.trustedProducers
  const trustedProducers = stringArray(trustedRaw, "current.trusted_producers")
  if (trustedProducers !== null) suppliedFields.push("trusted_producers")
  const requiredRaw = parsed.required_checks !== undefined ? parsed.required_checks : parsed.requiredChecks
  const requiredChecks = stringArray(requiredRaw, "current.required_checks")
  if (requiredChecks !== null) suppliedFields.push("required_checks")
  let authorizedExceptions = null
  const exceptionsRaw =
    parsed.authorized_exceptions !== undefined
      ? parsed.authorized_exceptions
      : parsed.authorizedExceptions
  if (exceptionsRaw !== undefined && exceptionsRaw !== null) {
    if (!Array.isArray(exceptionsRaw)) inputError("current.authorized_exceptions must be an array")
    authorizedExceptions = exceptionsRaw.map((entry, index) =>
      normalizeExceptionInput(entry, `current.authorized_exceptions[${index}]`),
    )
    suppliedFields.push("authorized_exceptions")
  }
  const now = field(parsed.now, "current.now", null)
  if (now !== null) {
    if (!isValidReviewTimestamp(now)) inputError("current.now is not a valid ISO-8601 timestamp")
    suppliedFields.push("now")
  }
  const obligations = []
  if (parsed.obligations !== undefined && parsed.obligations !== null) {
    if (!Array.isArray(parsed.obligations)) inputError("current.obligations must be an array")
    for (const [index, entry] of parsed.obligations.entries()) {
      const label = `current.obligations[${index}]`
      if (!isRecord(entry)) inputError(`${label} must be an object`)
      checkAllowedKeys(entry, ["id", "kind", "statement", "task", "spec"], label)
      const id = requiredString(entry.id, `${label}.id`)
      const kind = entry.kind === undefined || entry.kind === null ? "AC" : requiredString(entry.kind, `${label}.kind`)
      obligations.push({
        id,
        kind,
        statement: field(entry.statement, `${label}.statement`, null),
        task: field(entry.task, `${label}.task`, null),
        spec: field(entry.spec, `${label}.spec`, null),
        source: "caller-supplied",
      })
    }
    suppliedFields.push("obligations")
  }
  const bindings = []
  if (parsed.bindings !== undefined && parsed.bindings !== null) {
    if (!Array.isArray(parsed.bindings)) inputError("current.bindings must be an array")
    for (const [index, entry] of parsed.bindings.entries()) {
      const label = `current.bindings[${index}]`
      if (!isRecord(entry)) inputError(`${label} must be an object`)
      checkAllowedKeys(
        entry,
        ["obligation", "predicate", "confirmed", "confirmed_by", "confirmedBy", "scope"],
        label,
      )
      const obligation = requiredString(entry.obligation, `${label}.obligation`)
      const predicate = requiredString(entry.predicate, `${label}.predicate`)
      let confirmed = null
      if (entry.confirmed !== undefined && entry.confirmed !== null) {
        if (typeof entry.confirmed !== "boolean") inputError(`${label}.confirmed must be a boolean or null`)
        confirmed = entry.confirmed
      }
      const confirmedByRaw =
        entry.confirmed_by !== undefined ? entry.confirmed_by : entry.confirmedBy
      const confirmedBy = field(confirmedByRaw, `${label}.confirmed_by`, null)
      let scope = null
      if (entry.scope !== undefined && entry.scope !== null) {
        scope = stringArray(entry.scope, `${label}.scope`)
      }
      bindings.push({ obligation, predicate, confirmed, confirmedBy, scope })
    }
    suppliedFields.push("bindings")
  }
  let inputs = null
  if (parsed.inputs !== undefined && parsed.inputs !== null) {
    if (!Array.isArray(parsed.inputs)) inputError("current.inputs must be an array")
    inputs = parsed.inputs.map((entry, index) => {
      const label = `current.inputs[${index}]`
      if (!isRecord(entry)) inputError(`${label} must be an object`)
      checkAllowedKeys(entry, ["ref", "digest"], label)
      return {
        ref: requiredString(entry.ref, `${label}.ref`),
        digest: requiredString(entry.digest, `${label}.digest`),
      }
    })
    suppliedFields.push("inputs")
  }
  return {
    supplied: true,
    suppliedFields: [...new Set(suppliedFields)].sort(),
    subject,
    policyDigest,
    spec,
    trustedProducers,
    requiredChecks,
    authorizedExceptions,
    now,
    obligations,
    bindings,
    inputs,
  }
}

function emptyCurrent() {
  return {
    supplied: false,
    suppliedFields: [],
    subject: null,
    policyDigest: null,
    spec: null,
    trustedProducers: null,
    requiredChecks: null,
    authorizedExceptions: null,
    now: null,
    obligations: [],
    bindings: [],
    inputs: null,
  }
}

function normalizeLineage(receipt) {
  const result = classifyRecordLineage(receipt)
  if (!result.ok) {
    const parent = isRecord(receipt) && isRecord(receipt.derived_from) ? receipt.derived_from : null
    return {
      parentKind: parent && typeof parent.kind === "string" ? parent.kind : null,
      parentId: parent && typeof parent.id === "string" ? parent.id : null,
      parentDigest: parent && typeof parent.digest === "string" ? parent.digest : null,
      status: "invalid-lineage",
      detail: result.detail,
    }
  }
  const parent = isRecord(receipt) && isRecord(receipt.derived_from) ? receipt.derived_from : null
  return {
    parentKind: parent && typeof parent.kind === "string" ? parent.kind : null,
    parentId: parent && typeof parent.id === "string" ? parent.id : null,
    parentDigest: parent && typeof parent.digest === "string" ? parent.digest : null,
    status: result.checked ? "valid" : "none",
    detail: result.detail,
  }
}

function normalizeReceipt(
  receipt,
  { runId, ref, source, exactByteDigest = null, canonicalJsonDigest = null, current, issue = null, issueDetail = null, id = null },
) {
  if (!isRecord(receipt)) {
    return {
      id: id ?? (isRecord(receipt) && typeof receipt.id === "string" ? receipt.id : "unknown"),
      runId,
      ref,
      source,
      schemaVersion: null,
      producerName: null,
      producerVersion: null,
      evidenceBasis: null,
      subjectTree: null,
      subjectBase: null,
      policyDigest: null,
      inputs: [],
      results: [],
      lineage: null,
      execution: null,
      grading: null,
      exactByteDigest,
      canonicalJsonDigest,
      provenance: { level: "declared", structural: false, allowlisted: false, enforceEligible: false },
      structuralOk: false,
      structuralErrors: ["malformed_receipt"],
      contextErrors: [],
      issue: issue ?? "malformed-receipt",
      issueDetail: issueDetail ?? "receipt is not an object",
    }
  }
  const structural = validateReceiptStructure(receipt)
  const structuralErrors = structural.errors.map((error) => error.code)
  const provenanceRaw = classifyReceiptProvenance(receipt, {
    handover: null,
    trustedProducers: current.trustedProducers ?? [],
  })
  const provenance = {
    level: provenanceRaw.level,
    structural: provenanceRaw.structural,
    allowlisted: provenanceRaw.allowlisted,
    enforceEligible: provenanceRaw.enforce_eligible,
  }
  const lineage = normalizeLineage(receipt)
  let contextErrors = []
  if (source === "stored-artifact" && structural.ok) {
    const context = {
      trustedProducers: current.trustedProducers ?? [],
    }
    if (current.subject && isValidDigest(current.subject.reviewedSubjectDigest)) {
      context.subject = { tree: current.subject.reviewedSubjectDigest }
    }
    if (isValidDigest(current.policyDigest)) context.policyDigest = current.policyDigest
    if (Array.isArray(current.inputs)) context.inputs = current.inputs
    const contextual = validateReceipt(receipt, context)
    contextErrors = contextual.ok ? [] : contextual.errors.map((error) => error.code)
  }
  const producer = isRecord(receipt.producer) ? receipt.producer : null
  const subject = isRecord(receipt.subject) ? receipt.subject : null
  const executionIdentity = isRecord(receipt.execution_identity) ? receipt.execution_identity : null
  const gradingIdentity = isRecord(receipt.grading_identity) ? receipt.grading_identity : null
  const inputs = Array.isArray(receipt.inputs)
    ? receipt.inputs
        .filter((entry) => isRecord(entry) && typeof entry.ref === "string" && typeof entry.digest === "string")
        .map((entry) => ({ ref: entry.ref, digest: entry.digest }))
    : []
  const results = Array.isArray(receipt.results)
    ? receipt.results
        .filter(isRecord)
        .map((entry) => ({
          id: typeof entry.id === "string" ? entry.id : "",
          result: typeof entry.result === "string" ? entry.result : "invalid",
          message: typeof entry.message === "string" ? entry.message : null,
        }))
    : []
  return {
    id: typeof receipt.id === "string" ? receipt.id : "unknown",
    runId,
    ref,
    source,
    schemaVersion: typeof receipt.schema_version === "string" ? receipt.schema_version : null,
    producerName: producer && typeof producer.name === "string" ? producer.name : null,
    producerVersion: producer && typeof producer.version === "string" ? producer.version : null,
    evidenceBasis: typeof receipt.evidence_basis === "string" ? receipt.evidence_basis : null,
    subjectTree: subject && typeof subject.tree === "string" ? subject.tree : null,
    subjectBase: subject && typeof subject.base === "string" ? subject.base : null,
    policyDigest: typeof receipt.policy_digest === "string" ? receipt.policy_digest : null,
    inputs,
    results,
    lineage,
    execution: executionIdentity
      ? {
          model: typeof executionIdentity.model === "string" ? sanitizeUntrustedText(executionIdentity.model, 80) : null,
          harness: typeof executionIdentity.harness === "string" ? sanitizeUntrustedText(executionIdentity.harness, 80) : null,
          isolation: typeof executionIdentity.isolation === "string" ? sanitizeUntrustedText(executionIdentity.isolation, 80) : null,
        }
      : null,
    grading: gradingIdentity
      ? {
          oracleAssertions:
            typeof gradingIdentity.oracle_assertions === "string"
              ? sanitizeUntrustedText(gradingIdentity.oracle_assertions, 80)
              : null,
          judge: typeof gradingIdentity.judge === "string" ? sanitizeUntrustedText(gradingIdentity.judge, 80) : null,
        }
      : null,
    exactByteDigest,
    canonicalJsonDigest,
    provenance,
    structuralOk: structural.ok,
    structuralErrors,
    contextErrors,
    issue,
    issueDetail,
  }
}

function normalizeException(entry) {
  return {
    predicate: typeof entry.predicate === "string" ? entry.predicate : "",
    subjectDigest: typeof entry.subject_digest === "string" ? entry.subject_digest : "",
    specDigest: typeof entry.spec_digest === "string" ? entry.spec_digest : "",
    scope: Array.isArray(entry.scope) ? entry.scope.filter((item) => typeof item === "string") : [],
    reason: typeof entry.reason === "string" ? entry.reason : "",
    authorizedBy: typeof entry.authorized_by === "string" ? entry.authorized_by : "",
    expiresAt: typeof entry.expires_at === "string" ? entry.expires_at : null,
  }
}

function normalizePacket(runId, packet, issue = null) {
  if (!isRecord(packet)) return null
  const subject = isRecord(packet.subject) ? packet.subject : null
  const spec = isRecord(packet.spec) ? packet.spec : null
  const diff = isRecord(packet.diff) ? packet.diff : null
  const checks = Array.isArray(packet.checks)
    ? packet.checks.filter(isRecord).map((check) => ({
        id: typeof check.id === "string" ? check.id : "",
        required: check.required === true,
        approval: check.approval === true,
        acceptedBases: Array.isArray(check.accepted_bases)
          ? check.accepted_bases.filter((item) => typeof item === "string")
          : null,
      }))
    : []
  const exceptions = Array.isArray(packet.exceptions)
    ? packet.exceptions.filter(isRecord).map(normalizeException)
    : []
  const criteria = spec && Array.isArray(spec.criteria)
    ? spec.criteria.filter(isRecord).map((entry) => ({
        id: typeof entry.id === "string" ? entry.id : "",
        textDigest: typeof entry.text_digest === "string" ? entry.text_digest : null,
      }))
    : []
  return {
    id: typeof packet.id === "string" ? packet.id : null,
    schemaVersion: typeof packet.schema_version === "string" ? packet.schema_version : null,
    createdAt: typeof packet.created_at === "string" ? packet.created_at : null,
    subject: subject
      ? {
          base: typeof subject.base === "string" ? subject.base : null,
          head: typeof subject.head === "string" ? subject.head : null,
          workingTreeDigest: typeof subject.working_tree_digest === "string" ? subject.working_tree_digest : null,
          reviewedSubjectDigest:
            typeof subject.reviewed_subject_digest === "string" ? subject.reviewed_subject_digest : null,
        }
      : null,
    spec: spec
      ? {
          id: typeof spec.id === "string" ? spec.id : null,
          digest: typeof spec.digest === "string" ? spec.digest : null,
          scope: Array.isArray(spec.scope) ? spec.scope.filter((item) => typeof item === "string") : [],
          criteria,
        }
      : null,
    policyDigest: typeof packet.policy_digest === "string" ? packet.policy_digest : null,
    diffFiles: diff && Array.isArray(diff.files) ? diff.files.filter((item) => typeof item === "string") : [],
    checks,
    exceptions,
    issue,
  }
}

const FATAL_REASONS = new Set([
  "invalid-input",
  "invalid-path",
  "invalid-reference",
  "permission-denied",
  "unreadable",
  "read-only-filesystem",
  "io-error",
  "no-space",
  "project-root-unavailable",
  "root-invalid",
  "root-nul-byte",
  "root-not-absolute",
  "root-not-normalized",
  "root-traversal",
  "root-filesystem-root",
  "root-too-long",
  "realpath-invalid",
  "symlink-ancestor-escape",
  "symlink-ancestry-unverified",
  "git-observation-missing",
  "git-observation-inconsistent",
  "git-top-level-missing",
  "worktree-root-missing",
  "nested-repository-root-missing",
  "submodule-root-missing",
  "cwd-outside-project-root",
  "realpath-outside-project-root",
  "realpath-observation-incomplete",
])

function storeFailure(error) {
  if (!error || typeof error.reason !== "string") {
    return { fatal: true, code: "io_error", detail: "unknown store error" }
  }
  if (FATAL_REASONS.has(error.reason)) {
    return { fatal: true, code: error.reason, detail: error.detail ?? error.reason }
  }
  const codeByReason = new Map([
    ["missing", "incomplete_run"],
    ["corrupt", "corrupt_record"],
    ["invalid-json", "corrupt_record"],
    ["incomplete-run", "incomplete_run"],
    ["unsupported-version", "unsupported_version"],
    ["invalid-lineage", "invalid_lineage"],
    ["invalid-packet", "invalid_packet"],
    ["unsafe-path", "unsafe_path"],
    ["unmanaged-path", "unsafe_path"],
    ["digest-mismatch", "corrupt_record"],
    ["content-conflict", "conflict"],
    ["conflict", "conflict"],
    ["duplicate-record", "conflict"],
    ["size-exceeded", "size_exceeded"],
    ["list-limit-exceeded", "list_limit_exceeded"],
    ["store-missing", "store_missing"],
  ])
  return {
    fatal: false,
    code: codeByReason.get(error.reason) ?? "corrupt_record",
    detail: error.detail ?? error.reason,
    reason: error.reason,
  }
}

function emptyRun(runId, entry, issue, detail) {
  return {
    runId,
    status: typeof entry.status === "string" ? entry.status : "invalid",
    reason: entry.reason ?? null,
    detail: detail ?? entry.detail ?? null,
    marker: entry.marker ?? null,
    issue,
    issueKind: issue,
    manifest: null,
    packet: null,
    storedReceipts: [],
    embeddedReceipts: [],
    orphans: [],
  }
}

function buildCatalog({ project, cwd, current, filters, limit }) {
  const catalog = {
    query: filters.query ?? null,
    storePresent: false,
    runs: [],
    orphans: [],
    total: 0,
    limit: limit ?? null,
    truncated: false,
    storeNonEmpty: false,
    storeIssues: [],
    current,
    filters,
  }
  const listed = listRuns({ project, cwd, limit: limit ?? undefined })
  if (!listed.ok) {
    const failure = storeFailure(listed)
    if (failure.fatal) inputError(`store read failed (${failure.code}): ${failure.detail}`)
    if (failure.reason === "list-limit-exceeded" || failure.code === "list_limit_exceeded") {
      // The store exists; only the requested listing limit truncated the run
      // enumeration. Preserve presence/non-empty and report the explicit limit
      // finding/truncation without a false store_missing/store_empty state.
      catalog.storePresent = true
      catalog.total = typeof listed.total === "number" ? listed.total : 0
      catalog.limit = typeof listed.limit === "number" ? listed.limit : limit ?? null
      catalog.truncated = true
      catalog.storeNonEmpty = catalog.total > 0
      return catalog
    }
    catalog.storeIssues.push({ code: failure.code, detail: failure.detail })
    return catalog
  }
  catalog.storePresent = listed.storePresent === true
  catalog.total = typeof listed.total === "number" ? listed.total : listed.entries.length
  catalog.storeNonEmpty = catalog.total > 0
  catalog.limit = typeof listed.limit === "number" ? listed.limit : limit ?? null
  catalog.truncated = listed.truncated === true
  catalog.orphans = (listed.orphans ?? []).map((orphan) => ({
    path: orphan.path,
    kind: orphan.kind ?? null,
    size: orphan.size ?? null,
  }))
  for (const entry of listed.entries) {
    const runId = entry.runId
    if (entry.status !== "complete") {
      const issue =
        entry.status === "invalid-name"
          ? "invalid-name"
          : entry.status === "unsafe-path"
            ? "unsafe-path"
            : entry.status === "invalid-run"
              ? "invalid-run"
              : entry.reason ?? entry.status
      catalog.runs.push(
        emptyRun(runId, entry, issue, entry.detail ?? entry.reason ?? entry.status),
      )
      continue
    }
    const manifestResult = getRecord({
      project,
      cwd,
      kind: "manifest",
      runId,
    })
    if (!manifestResult.ok) {
      const failure = storeFailure(manifestResult)
      if (failure.fatal) inputError(`store read failed (${failure.code}): ${failure.detail}`)
      catalog.runs.push(
        emptyRun(runId, { status: "invalid-run", reason: manifestResult.reason }, failure.reason ?? "corrupt", failure.detail),
      )
      continue
    }
    const manifest = manifestResult.manifest
    const packetArtifactRef = manifest.packet.ref
    const loaded = loadStoredReviewPacket({
      project,
      cwd,
      reference: `${runId}/${packetArtifactRef}`,
    })
    if (!loaded.ok) {
      const failure = storeFailure(loaded)
      if (failure.fatal) inputError(`store read failed (${failure.code}): ${failure.detail}`)
      catalog.runs.push(
        emptyRun(runId, { status: "invalid-run", reason: loaded.reason }, failure.reason ?? "corrupt", failure.detail),
      )
      continue
    }
    const packet = loaded.packet
    const storedReceipts = []
    let receiptFailure = null
    for (const verified of loaded.receipts) {
      const receiptResult = getRecord({
        project,
        cwd,
        kind: "receipt",
        runId,
        ref: verified.ref,
      })
      if (!receiptResult.ok) {
        const failure = storeFailure(receiptResult)
        if (failure.fatal) inputError(`store read failed (${failure.code}): ${failure.detail}`)
        receiptFailure = receiptFailure ?? failure
        storedReceipts.push(
          normalizeReceipt(
            null,
            {
              runId,
              ref: verified.ref,
              source: "stored-artifact",
              exactByteDigest: verified.exactByteDigest ?? null,
              canonicalJsonDigest: verified.canonicalJsonDigest ?? null,
              current,
              issue: receiptResult.reason,
              issueDetail: receiptResult.detail,
              id: verified.id,
            },
          ),
        )
        continue
      }
      storedReceipts.push(
        normalizeReceipt(receiptResult.value, {
          runId,
          ref: verified.ref,
          source: "stored-artifact",
          exactByteDigest: receiptResult.exactByteDigest,
          canonicalJsonDigest: receiptResult.canonicalJsonDigest,
          current,
        }),
      )
    }
    const embeddedReceipts = Array.isArray(packet.evidence)
      ? packet.evidence
          .filter(isRecord)
          .map((receipt) =>
            normalizeReceipt(receipt, {
              runId,
              ref: null,
              source: "packet-embedded",
              current,
            }),
          )
      : []
    const manifestInfo = {
      layoutVersion: manifest.layout_version,
      status: manifest.status,
      collectionStatus: manifest.collection_status ?? null,
      createdAt: manifest.created_at,
      policyDigest: manifest.policy_digest,
      subjectReviewedDigest: manifest.subject_reviewed_digest,
      packetRef: manifest.packet.ref,
      receiptEntries: manifest.receipts.map((entry) => ({ id: entry.id, ref: entry.ref })),
    }
    catalog.runs.push({
      runId,
      status: "complete",
      reason: null,
      detail: receiptFailure ? receiptFailure.detail : null,
      marker: null,
      issue: null,
      issueKind: null,
      manifest: manifestInfo,
      packet: normalizePacket(runId, packet, null),
      storedReceipts,
      embeddedReceipts,
      orphans: [],
    })
  }
  return catalog
}

function prepareLimits(options) {
  let limit = null
  if (options.limit !== undefined && options.limit !== null) {
    if (!Number.isInteger(options.limit)) inputError("--limit must be a positive integer")
    const bound = classifyListBound({ total: 0, limit: options.limit })
    if (!bound.ok) inputError(`invalid --limit: ${bound.detail}`)
    limit = bound.limit
  }
  const checkCap = (value, name) => {
    if (value === undefined || value === null) return null
    if (!Number.isInteger(value) || value < 1 || value > MAX_CONTEXT_CAP) {
      inputError(`${name} must be an integer between 1 and ${MAX_CONTEXT_CAP}`)
    }
    return value
  }
  const maxBytes = checkCap(options.maxBytes, "--max-bytes")
  const maxChars = checkCap(options.maxChars, "--max-chars")
  return { limit, maxBytes, maxChars }
}

function queryEvidenceInner(options) {
  const verb = options.verb
  if (typeof verb !== "string" || !VERBS.has(verb)) {
    inputError("unknown evidence query verb (expected status, list, show, explain, pending or context)")
  }
  const run = options.run ?? null
  if (run !== null) {
    if (typeof run !== "string" || run.length === 0) inputError("--run requires a run id")
    const checked = validateRunId(run)
    if (!checked.ok) inputError(`invalid --run: ${checked.detail}`)
  }
  if ((verb === "show" || verb === "explain") && run === null) {
    inputError(`${verb} requires --run <run-id>`)
  }
  const project = options.project ?? null
  const cwd = options.cwd ?? process.cwd()
  const filters = {
    run,
    spec: options.spec ?? null,
    task: options.task ?? null,
    obligation: options.obligation ?? null,
    predicate: options.predicate ?? null,
    query: verb,
  }
  const limits = prepareLimits(options)
  const current = options.currentFile ? parseCurrentFile(options.currentFile) : emptyCurrent()
  const catalog = buildCatalog({
    project,
    cwd,
    current,
    filters,
    limit: limits.limit,
  })
  const format = options.json ? "json" : "markdown"
  if (verb === "context") {
    const bounded = buildBoundedContext(catalog, {
      maxBytes: limits.maxBytes ?? undefined,
      maxChars: limits.maxChars ?? undefined,
    })
    return {
      ok: true,
      exitCode: bounded.exitCode,
      stdout: options.json ? bounded.json : `${bounded.markdown}\n`,
      result: bounded.projection,
    }
  }
  let result
  if (verb === "status") result = projectStatus(catalog)
  else if (verb === "list") result = projectList(catalog)
  else if (verb === "show") result = projectShow(catalog)
  else if (verb === "explain") result = projectExplain(catalog)
  else result = projectPending(catalog)
  const stdout = renderResult(result, format)
  return { ok: true, exitCode: exitCodeForResult(result), stdout, result }
}

export function queryEvidence(options = {}) {
  try {
    return queryEvidenceInner(options)
  } catch (error) {
    if (error instanceof InputError) {
      return {
        ok: false,
        exitCode: 2,
        stdout: "",
        stderr: `evidence-context: ${error.message}\n`,
      }
    }
    throw error
  }
}

// Exported for callers that want to format one query result deterministically.
export function renderEvidenceQuery(verb, result, format = "markdown") {
  if (!VERBS.has(verb)) throw new Error(`unknown evidence query verb '${verb}'`)
  return renderResult(result, format === "json" ? "json" : "markdown")
}
