// implementation-receipt.mjs — pure implementation receipt/closeout validator
// (SPEC-0145 / #39B).
//
// Binds the SPEC-0144 implementation contract to observed implementation
// evidence: spec/prompt/contract/subject digests, exact changed files, read
// dependency snapshot, AC/OB dispositions, authorized exceptions, trusted
// evidence receipts, observed runner outcomes and optional TDD chronology.
//
// No filesystem, network, clock, randomness, model or writes. Markdown/REASONS
// and the prompt remain authoritative; the helper is optional/advisory and the
// TDD chronology is evidence only, never a quality claim.

import { createHash } from "node:crypto"
import { evaluateTestRun } from "../../skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs"
import { evaluateGate, validateReceipt } from "./evidence-contract.mjs"
import { parseFrontmatter } from "../../src/kernel/contracts/markdown.ts"
import { signature as readTddSignature } from "./tdd-signature.mjs"

export const SCHEMA_VERSION = "1.0.0"
export const PRODUCER = Object.freeze({ name: "implementation-receipt", version: "1.0.0" })
export const EXCEPTION_KINDS = Object.freeze([
  "documentation_only",
  "spike",
  "legacy_characterization",
  "behavioral_refactor",
])
export const TEST_WAIVER_KINDS = Object.freeze(["documentation_only", "spike"])
export const CRITERION_STATUSES = Object.freeze(["pass", "fail", "unknown", "waived"])
export const OBLIGATION_DISPOSITIONS = Object.freeze(["satisfied", "violated", "unknown", "waived"])

const DIGEST = /^sha256:[a-f0-9]{64}$/
const HEX64 = /^[a-f0-9]{64}$/
const AC_ID = /^AC-[1-9]\d*$/
const OB_ID = /^OB-[1-9]\d*$/
const GLOB = /[*?[\]{}]/
const DOC_EXTENSION = /\.(?:md|mdx|txt|rst|adoc)$/i
const isDocumentationPath = (path) => path.startsWith("docs/") || DOC_EXTENSION.test(path)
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

const isObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value)
const nonEmpty = (value) => typeof value === "string" && value.trim().length > 0
const normalize = (value) => String(value ?? "").replace(/\s+/g, " ").trim()
const sha256Hex = (text) => createHash("sha256").update(String(text ?? ""), "utf8").digest("hex")
const sha256Digest = (text) => `sha256:${sha256Hex(text)}`
const digestOf = (value) => sha256Digest(JSON.stringify(value))
const normalizePath = (value) => String(value ?? "").trim().replace(/^\.\//, "")
const add = (findings, level, code, path, message) => findings.push({ level, code, path, message })
const error = (findings, code, path, message) => add(findings, "error", code, path, message)
const info = (findings, code, path, message) => add(findings, "info", code, path, message)

function normalizeDigest(value) {
  const text = String(value ?? "").trim().toLowerCase()
  if (DIGEST.test(text) || HEX64.test(text)) return text
  return null
}

function normalizeSubject(subject) {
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

function checkRepoPath(findings, value, pathLabel) {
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

function normalizeInputs(raw, findings = null, label = "context.inputs") {
  if (raw === undefined || raw === null) return null
  const entries = Array.isArray(raw)
    ? raw
    : isObject(raw)
      ? Object.entries(raw).map(([ref, digest]) => ({ ref, digest }))
      : null
  if (!entries) {
    if (findings) error(findings, "invalid-evidence", label, "observed inputs must be an array or object of ref/digest")
    return null
  }
  const map = new Map()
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

const ORACLE_KEYS = Object.freeze(["id", "provider", "command", "harness", "oracle_assertions"])

function normalizeOracle(value) {
  if (!isObject(value)) return null
  const oracle = {}
  for (const key of ORACLE_KEYS) {
    if (value[key] !== undefined) {
      if (!nonEmpty(value[key])) return null
      oracle[key] = value[key]
    }
  }
  return Object.keys(oracle).length > 0 ? oracle : null
}

function oracleMatchesRun(oracle, run) {
  if (!oracle || !isObject(run.oracle)) return false
  if (!nonEmpty(oracle.provider) || !nonEmpty(oracle.command)) return false
  if (run.oracle.provider !== oracle.provider || run.oracle.command !== oracle.command) return false
  if (run.provider !== oracle.provider || run.command !== oracle.command) return false
  if (oracle.id !== undefined && run.oracle.id !== undefined && run.oracle.id !== oracle.id) return false
  return true
}

function oracleMatchesEvidence(oracle, receipt) {
  if (!oracle) return false
  const harness = receipt.execution_identity?.harness
  const oracleAssertions = receipt.grading_identity?.oracle_assertions
  if (oracle.harness === undefined && oracle.oracle_assertions === undefined) return false
  if (oracle.harness !== undefined && harness !== oracle.harness) return false
  if (oracle.oracle_assertions !== undefined && oracleAssertions !== oracle.oracle_assertions) return false
  return true
}

function normalizeEligibilitySection(raw, findings, kind) {
  const map = new Map()
  if (raw === undefined || raw === null) return map
  if (!isObject(raw)) {
    error(findings, "invalid-eligibility", `eligibility.${kind}`, `eligibility.${kind} must be an object keyed by AC/OB id`)
    return map
  }
  for (const [id, entry] of Object.entries(raw)) {
    const path = `eligibility.${kind}.${id}`
    if (!isObject(entry)) {
      error(findings, "invalid-eligibility", path, "eligibility entry must be an object with deterministic refs or a semantic judgment")
      continue
    }
    for (const key of Object.keys(entry)) {
      if (!["deterministic", "semantic"].includes(key)) {
        error(findings, "invalid-eligibility", `${path}.${key}`, `unknown eligibility field ${key}`)
      }
    }
    const deterministic = []
    if (entry.deterministic !== undefined) {
      if (!Array.isArray(entry.deterministic) || entry.deterministic.some((ref) => !nonEmpty(ref))) {
        error(findings, "invalid-eligibility", `${path}.deterministic`, "deterministic must be an array of evidence refs")
      } else {
        for (const ref of entry.deterministic) {
          if (deterministic.includes(ref)) {
            error(findings, "invalid-eligibility", `${path}.deterministic`, `duplicate eligible ref ${ref}`)
            continue
          }
          deterministic.push(ref)
        }
      }
    }
    const semantic = []
    const rawSemantic = entry.semantic === undefined || entry.semantic === null ? [] : Array.isArray(entry.semantic) ? entry.semantic : [entry.semantic]
    if (entry.semantic !== undefined && entry.semantic !== null && !Array.isArray(entry.semantic) && !isObject(entry.semantic)) {
      error(findings, "invalid-eligibility", `${path}.semantic`, "semantic must be a judgment object or array of judgment objects")
    } else {
      const seenIds = new Set()
      for (const [index, judgment] of rawSemantic.entries()) {
        const jPath = Array.isArray(entry.semantic) ? `${path}.semantic[${index}]` : `${path}.semantic`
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
          error(findings, "invalid-eligibility", `${jPath}.statement`, "semantic judgment needs an explicit statement or rationale")
          continue
        }
        if (judgment.label !== undefined && judgment.label !== "semantic") {
          error(findings, "invalid-eligibility", `${jPath}.label`, "semantic judgment label must be semantic")
          continue
        }
        if (seenIds.has(judgment.id)) {
          error(findings, "invalid-eligibility", `${jPath}.id`, `duplicate semantic judgment id ${judgment.id}`)
          continue
        }
        seenIds.add(judgment.id)
        semantic.push({ id: judgment.id, statement, label: "semantic" })
      }
    }
    if (deterministic.length === 0 && semantic.length === 0) {
      error(findings, "invalid-eligibility", path, "eligibility entry needs deterministic refs or an explicit semantic judgment")
      continue
    }
    map.set(id, { deterministic, semantic })
  }
  return map
}

function normalizeEligibility(raw, findings) {
  if (raw === undefined || raw === null) return { criteria: new Map(), obligations: new Map(), present: false }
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

function normalizeSnapshot(snapshot, findings = null) {
  const map = new Map()
  if (snapshot === undefined || snapshot === null) return map
  const entries = Array.isArray(snapshot)
    ? snapshot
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
    const path = findings ? checkRepoPath(findings, entry.path, "context.readSnapshot") : normalizePath(entry.path)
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

function parseReceipt(receipt, findings) {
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
  if (
    !isObject(receipt.producer) ||
    receipt.producer.name !== PRODUCER.name ||
    receipt.producer.version !== PRODUCER.version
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

  const changedFiles = []
  if (!Array.isArray(receipt.changed_files) || receipt.changed_files.length === 0) {
    error(findings, "malformed-receipt", "changed_files", "changed_files must be a non-empty array")
  } else {
    const seen = new Set()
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

  const readDependencies = []
  if (!Array.isArray(receipt.read_dependencies)) {
    error(findings, "malformed-receipt", "read_dependencies", "read_dependencies must be an array")
  } else {
    receipt.read_dependencies.forEach((entry, index) => {
      if (!isObject(entry) || !nonEmpty(entry.path) || !DIGEST.test(String(entry.digest ?? ""))) {
        error(findings, "malformed-receipt", `read_dependencies[${index}]`, "read dependency needs path and sha256 digest")
        return
      }
      const path = checkRepoPath(findings, entry.path, `read_dependencies[${index}]`)
      if (!path) return
      readDependencies.push({ path, digest: entry.digest })
    })
  }

  const criteria = []
  if (!Array.isArray(receipt.criteria)) {
    error(findings, "malformed-receipt", "criteria", "criteria must be an array")
  } else {
    receipt.criteria.forEach((entry, index) => {
      if (!isObject(entry) || !nonEmpty(entry.id) || !CRITERION_STATUSES.includes(entry.status)) {
        error(findings, "malformed-receipt", `criteria[${index}]`, "criterion needs id and status pass|fail|unknown|waived")
        return
      }
      if (!Array.isArray(entry.evidence_refs) || entry.evidence_refs.some((ref) => !nonEmpty(ref))) {
        error(findings, "malformed-receipt", `criteria[${index}].evidence_refs`, "evidence_refs must be an array of non-empty strings")
        return
      }
      criteria.push({ id: entry.id, status: entry.status, evidence_refs: [...entry.evidence_refs] })
    })
  }

  const obligations = []
  if (!Array.isArray(receipt.obligations)) {
    error(findings, "malformed-receipt", "obligations", "obligations must be an array")
  } else {
    receipt.obligations.forEach((entry, index) => {
      if (!isObject(entry) || !nonEmpty(entry.id) || !OBLIGATION_DISPOSITIONS.includes(entry.disposition)) {
        error(findings, "malformed-receipt", `obligations[${index}]`, "obligation needs id and disposition satisfied|violated|unknown|waived")
        return
      }
      if (!Array.isArray(entry.evidence_refs) || entry.evidence_refs.some((ref) => !nonEmpty(ref))) {
        error(findings, "malformed-receipt", `obligations[${index}].evidence_refs`, "evidence_refs must be an array of non-empty strings")
        return
      }
      obligations.push({
        id: entry.id,
        disposition: entry.disposition,
        evidence_refs: [...entry.evidence_refs],
        ...(entry.reason !== undefined ? { reason: String(entry.reason) } : {}),
      })
    })
  }

  const exceptions = []
  if (!Array.isArray(receipt.exceptions)) {
    error(findings, "malformed-receipt", "exceptions", "exceptions must be an array")
  } else {
    receipt.exceptions.forEach((entry, index) => {
      const path = `exceptions[${index}]`
      if (!isObject(entry)) {
        error(findings, "unauthorized-exception", path, "exception must be an object")
        return
      }
      if (!EXCEPTION_KINDS.includes(entry.kind)) {
        error(findings, "unauthorized-exception", path, `unknown exception kind ${JSON.stringify(entry.kind)}`)
        return
      }
      if (entry.authority !== "human" || !nonEmpty(entry.approved_by) || !nonEmpty(entry.reason)) {
        error(findings, "unauthorized-exception", path, "exception requires authority human, approved_by and reason")
        return
      }
      let scope = []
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
      let covers = null
      if (entry.covers !== undefined) {
        if (!Array.isArray(entry.covers) || entry.covers.some((item) => !nonEmpty(item))) {
          error(findings, "malformed-receipt", `${path}.covers`, "covers must be an array of AC/OB ids")
          return
        }
        covers = [...entry.covers]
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
  let chronology = null
  if (receipt.chronology !== undefined && receipt.chronology !== null) {
    if (!isObject(receipt.chronology)) {
      error(findings, "malformed-receipt", "chronology", "chronology must be an object or null")
    } else {
      const out = {}
      for (const key of ["test_first", "red_before_implementation"]) {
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

function promptBodyDigest(promptText) {
  const parsed = parseFrontmatter(String(promptText ?? ""))
  return sha256Digest(parsed.body ?? "")
}

function evaluationForRun(run, findings, index) {
  if (!isObject(run) || !nonEmpty(run.id)) {
    error(findings, "invalid-evidence", `context.runs[${index}]`, "observed run needs an id")
    return null
  }
  try {
    const observation = evaluateTestRun({
      provider: run.provider,
      command: run.command,
      exitCode: run.exitCode,
      stdout: run.stdout ?? "",
      stderr: run.stderr ?? "",
      timeout: run.timeout === true,
    })
    return { id: run.id, provider: run.provider, command: run.command, ...observation }
  } catch (cause) {
    error(findings, "invalid-evidence", `context.runs.${run.id}`, `observed run could not be evaluated: ${cause.message}`)
    return { id: run.id, provider: run.provider, command: run.command, outcome: "invalid", passed: false, detail: cause.message }
  }
}

function outcomeCode(outcome) {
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

function predicateCode(result) {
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

function resolveRef(ref, runs, predicates) {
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

function semanticRefId(ref) {
  return ref.startsWith("semantic:") ? ref.slice("semantic:".length) : null
}

function validateEligibilityRefs(findings, eligibility, runs, predicates, contractIds, kind) {
  for (const [id, entry] of eligibility) {
    const path = `eligibility.${kind}.${id}`
    if (contractIds && !contractIds.has(id)) {
      error(findings, "unknown-eligibility", path, `${id} is not part of the projected contract`)
    }
    for (const ref of entry.deterministic) {
      const resolved = resolveRef(ref, runs, predicates)
      if (!resolved.ok) {
        if (resolved.reason === "unresolved-evidence") {
          error(findings, "unresolved-eligibility-ref", path, `eligible deterministic reference ${ref} does not resolve to observed evidence`)
        } else if (resolved.reason) {
          error(findings, resolved.reason, path, `eligible deterministic reference ${ref} is not bound observed evidence`)
        } else {
          error(findings, "ineligible-eligibility-ref", path, `eligible deterministic reference ${ref} has non-passing outcome ${resolved.outcome}`)
        }
      }
    }
  }
}

function checkSupport(findings, refs, path, id, {
  runs,
  predicates,
  eligibility,
  requireEvidence = true,
} = {}) {
  const entry = eligibility.get(id)
  let sawDeterministic = false
  let sawSemantic = false
  const usedSemantic = []
  if (!entry) {
    error(findings, "missing-eligibility", path, `${id} pass/satisfied claim needs caller-context eligibility mapping`)
  }
  if (refs.length === 0 && (!entry || entry.semantic.length === 0)) {
    if (requireEvidence) error(findings, "self-asserted-success", path, "pass/satisfied disposition needs evidence_refs")
    return { support: "none", deterministic: 0, semantic: 0 }
  }
  for (const ref of refs) {
    const semanticId = semanticRefId(ref)
    if (semanticId !== null) {
      if (!entry || !entry.semantic.some((judgment) => judgment.id === semanticId)) {
        error(findings, "ineligible-evidence-ref", path, `semantic reference ${ref} is not an explicit eligible semantic judgment for ${id}`)
        continue
      }
      sawSemantic = true
      usedSemantic.push(semanticId)
      continue
    }
    if (entry && !entry.deterministic.includes(ref)) {
      error(findings, "ineligible-evidence-ref", path, `evidence reference ${ref} is not eligible for ${id} under caller-context eligibility`)
      continue
    }
    const resolved = resolveRef(ref, runs, predicates)
    if (!resolved.ok) {
      if (resolved.reason) error(findings, resolved.reason, path, `evidence reference ${ref} does not resolve to bound observed evidence`)
      if (resolved.code) error(findings, resolved.code, path, `evidence reference ${ref} has non-passing outcome ${resolved.outcome}`)
      if (!resolved.reason && !resolved.code) error(findings, "invalid-evidence", path, `evidence reference ${ref} has non-passing outcome ${resolved.outcome}`)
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
      error(findings, "missing-test-evidence", path, "no eligible evidence reference resolved to a passing run or trusted predicate")
    }
    return { support: "none", deterministic: 0, semantic: 0 }
  }
  if (sawSemantic) {
    for (const semanticId of [...new Set(usedSemantic)]) {
      info(findings, "semantic-support", path, `${id} supported by explicit semantic judgment ${semanticId}; not deterministic proof`)
    }
  }
  const support = sawDeterministic && sawSemantic ? "mixed" : sawSemantic ? "semantic" : "deterministic"
  return {
    support,
    deterministic: sawDeterministic ? 1 : 0,
    semantic: sawSemantic ? 1 : 0,
  }
}

function exceptionCovers(exception, id) {
  return exception.covers === null || exception.covers.includes(id)
}

function indexDispositions(entries, key, contractIds, findings, kind) {
  const map = new Map()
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

/**
 * Validate one implementation receipt against its observed context.
 * Pure: no filesystem, writes, network, clock or model.
 */
export function projectImplementationReceipt({ receipt, context = {} } = {}) {
  const findings = []
  const normalized = parseReceipt(receipt, findings)
  const contractResult = isObject(context.contract) && isObject(context.contract.contract)
    ? context.contract.contract
    : context.contract
  const contract = isObject(contractResult) ? contractResult : null
  if (!contract) {
    error(findings, "invalid-evidence", "context.contract", "context.contract must be the SPEC-0144 projection")
  }
  if (!normalized) {
    return { ok: false, findings, receipt: null }
  }

  // ---- digest binding -----------------------------------------------------
  let observedSpecDigest = null
  if (!nonEmpty(context.specText)) {
    error(findings, "stale-spec", "context.specText", "context.specText is required to bind the spec digest")
  } else {
    observedSpecDigest = sha256Digest(context.specText)
  }
  let observedPromptDigest = null
  if (!nonEmpty(context.promptText)) {
    error(findings, "stale-prompt", "context.promptText", "context.promptText is required to bind the prompt body digest")
  } else {
    observedPromptDigest = promptBodyDigest(context.promptText)
  }
  if (contract) {
    if (contract.spec?.id !== normalized.spec?.id) {
      error(findings, "stale-spec", "spec.id", `receipt spec id ${normalized.spec?.id} does not match contract ${contract.spec?.id}`)
    }
    if (observedSpecDigest && (normalized.spec?.digest !== observedSpecDigest || contract.spec?.digest !== observedSpecDigest)) {
      error(findings, "stale-spec", "spec.digest", "receipt/contract spec digest does not match the observed spec text")
    }
    if (observedPromptDigest && (normalized.prompt?.body_digest !== observedPromptDigest || contract.prompt?.body_digest !== observedPromptDigest)) {
      error(findings, "stale-prompt", "prompt.body_digest", "receipt/contract prompt body digest does not match the observed prompt text")
    }
    if (normalized.prompt?.path !== contract.prompt?.path) {
      error(findings, "stale-prompt", "prompt.path", "receipt prompt path does not match the projected contract")
    }
    const contractSha = normalizeDigest(contract.contract_sha)
    if (!contractSha || normalized.contract?.digest !== contractSha) {
      error(findings, "contract-mismatch", "contract.digest", "receipt contract digest does not match the projected contract_sha")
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
      error(findings, "missing-binding-context", "context.policyDigest", "current policy digest is required to bind observed evidence")
    }
    if (!inputClosure || inputClosure.size === 0) {
      error(findings, "missing-binding-context", "context.inputs", "observed current input closure is required to bind observed evidence")
    }
    if (!observedOracle) {
      error(findings, "missing-binding-context", "context.oracle", "expected oracle/command identity is required to bind observed evidence")
    }
  }

  // ---- exact changed files ------------------------------------------------
  const writeTargets = new Set(
    (Array.isArray(contract?.write_targets) ? contract.write_targets : []).map(normalizePath),
  )
  if (contract && !Array.isArray(contract.write_targets)) {
    error(findings, "invalid-evidence", "context.contract.write_targets", "contract needs write_targets to scope changes")
  }
  for (const file of normalized.changed_files) {
    if (contract && Array.isArray(contract.write_targets) && !writeTargets.has(file)) {
      error(findings, "out-of-scope-change", `changed_files.${file}`, `${file} is not a projected write target`)
    }
  }
  if (!Array.isArray(context.changedFiles)) {
    error(findings, "unverified-changes", "context.changedFiles", "context.changedFiles observation is required")
  } else {
    const observed = new Set()
    for (const entry of context.changedFiles) {
      if (!nonEmpty(entry)) {
        error(findings, "invalid-evidence", "context.changedFiles", "observed changed files must be non-empty paths")
        continue
      }
      const path = checkRepoPath(findings, entry, "context.changedFiles")
      if (path) observed.add(path)
    }
    const declared = new Set(normalized.changed_files)
    const same =
      declared.size === observed.size &&
      [...declared].every((path) => observed.has(path))
    if (!same) {
      error(findings, "mismatched-changes", "changed_files", "declared changed_files do not match the observed change set")
    }
  }

  // ---- read dependencies --------------------------------------------------
  const contractReadDeps = new Set(
    (Array.isArray(contract?.read_dependencies) ? contract.read_dependencies : []).map(normalizePath),
  )
  const readSnapshot = normalizeSnapshot(context.readSnapshot, findings)
  const declaredRead = new Map(normalized.read_dependencies.map((entry) => [entry.path, entry.digest]))
  for (const dep of contractReadDeps) {
    if (!declaredRead.has(dep)) {
      error(findings, "missing-read-dependency", `read_dependencies.${dep}`, `read dependency ${dep} is missing from the receipt`)
    }
  }
  for (const entry of normalized.read_dependencies) {
    const observed = readSnapshot.get(entry.path)
    if (!observed) {
      error(findings, "unverified-read-dependency", `read_dependencies.${entry.path}`, "read dependency is not in the observed snapshot")
      continue
    }
    if (observed !== entry.digest) {
      error(findings, "stale-read-dependency", `read_dependencies.${entry.path}`, "read dependency digest does not match the observed snapshot")
    }
  }
  for (const dep of contractReadDeps) {
    if (!readSnapshot.has(dep)) {
      error(findings, "unverified-read-dependency", `read_dependencies.${dep}`, "contract read dependency is missing from the observed snapshot")
    }
  }

  // ---- observed runs and evidence ----------------------------------------
  const runs = new Map()
  if (!Array.isArray(context.runs)) {
    error(findings, "invalid-evidence", "context.runs", "context.runs must be an array of observed test runs")
  } else {
    context.runs.forEach((run, index) => {
      const evaluated = evaluationForRun(run, findings, index)
      if (!evaluated) return
      if (runs.has(evaluated.id)) {
        error(findings, "invalid-evidence", `context.runs.${evaluated.id}`, `duplicate run id ${evaluated.id}`)
        return
      }
      const runPath = `context.runs.${evaluated.id}`
      let bound = true
      const runSubject = normalizeSubject(run.subject)
      if (!runSubject) {
        error(findings, "unverified-run-binding", `${runPath}.subject`, "observed run needs bound subject base/tree digests")
        bound = false
      } else if (
        !observedSubject ||
        runSubject.tree !== observedSubject.tree ||
        runSubject.base !== observedSubject.base
      ) {
        error(findings, "stale-run-binding", `${runPath}.subject`, "observed run subject does not match the current observed subject")
        bound = false
      }
      const runPolicy = normalizeDigest(run.policy_digest)
      if (!runPolicy || !DIGEST.test(runPolicy)) {
        error(findings, "unverified-run-binding", `${runPath}.policy_digest`, "observed run needs a bound policy_digest")
        bound = false
      } else if (policyDigestBound && runPolicy !== observedPolicy) {
        error(findings, "stale-run-binding", `${runPath}.policy_digest`, "observed run policy_digest does not match the current policy")
        bound = false
      } else if (!policyDigestBound) {
        bound = false
      }
      const runInputs = normalizeInputs(run.inputs, findings, `${runPath}.inputs`)
      if (!runInputs || runInputs.size === 0) {
        error(findings, "unverified-run-binding", `${runPath}.inputs`, "observed run needs bound input digests")
        bound = false
      } else if (!inputClosure || inputClosure.size === 0) {
        bound = false
      } else {
        for (const [ref, digest] of runInputs) {
          if (!inputClosure.has(ref) || inputClosure.get(ref) !== digest) {
            error(findings, "stale-run-binding", `${runPath}.inputs.${ref}`, `observed run input ${ref} does not match the current input closure`)
            bound = false
          }
        }
      }
      if (!isObject(run.oracle)) {
        error(findings, "unverified-run-binding", `${runPath}.oracle`, "observed run needs an explicit oracle/command identity")
        bound = false
      } else if (observedOracle && !oracleMatchesRun(observedOracle, run)) {
        error(findings, "oracle-mismatch", `${runPath}.oracle`, "observed run oracle/provider/command does not match the expected oracle")
        bound = false
      } else if (!observedOracle) {
        bound = false
      }
      runs.set(evaluated.id, { ...evaluated, bound })
    })
  }

  const trustedProducers = context.trustedProducers instanceof Set
    ? [...context.trustedProducers]
    : Array.isArray(context.trustedProducers)
      ? context.trustedProducers
      : []
  const predicates = new Map()
  const evidenceSubject = observedSubject ?? normalized.subject
  const bindingInputs = inputClosure
    ? [...inputClosure.entries()].map(([ref, digest]) => ({ ref, digest }))
    : context.inputs
  normalized.evidence.forEach((evidenceReceipt, index) => {
    const checked = validateReceipt(evidenceReceipt, {
      trustedProducers,
      subject: evidenceSubject,
      policyDigest: policyDigestBound ? observedPolicy : context.policyDigest,
      inputs: bindingInputs,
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
    if (observedOracle && !oracleMatchesEvidence(observedOracle, evidenceReceipt)) {
      error(findings, "oracle-mismatch", `evidence[${index}].oracle`, "evidence receipt harness/oracle_assertions does not match the expected oracle")
    }
    if (inputClosure) {
      for (const input of evidenceReceipt.inputs) {
        if (!inputClosure.has(input.ref)) {
          error(findings, "unverified-evidence-input", `evidence[${index}].inputs.${input.ref}`, "evidence receipt input is not in the current observed input closure")
        } else if (inputClosure.get(input.ref) !== input.digest) {
          error(findings, "stale-evidence", `evidence[${index}].inputs.${input.ref}`, "evidence receipt input digest does not match the current input closure")
        }
      }
    }
    for (const result of evidenceReceipt.results) {
      if (!predicates.has(result.id)) {
        predicates.set(result.id, { result: result.result, receiptId: evidenceReceipt.id })
      } else {
        const existing = predicates.get(result.id)
        error(findings, "invalid-evidence", `evidence.${result.id}`, "predicate result appears more than once across receipts")
        if (existing.result !== result.result) predicates.set(result.id, { result: "error", receiptId: evidenceReceipt.id })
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
      inputs: context.inputs ?? null,
      approvalRequired: context.approvalRequired === true,
      approved: context.approved === true,
    })
    if (gate.decision === "deny") error(findings, "gate-denied", "evidence", "required evidence gate denied")
    else if (gate.decision === "incomplete") error(findings, "gate-incomplete", "evidence", "required evidence gate is incomplete")
    else if (gate.decision === "requires_approval") error(findings, "requires-approval", "evidence", "required evidence gate needs explicit human approval")
  }

  // ---- dispositions -------------------------------------------------------
  const criteriaIds = new Set((contract?.criteria ?? []).map((criterion) => criterion.id))
  const obligationsIds = new Set((contract?.obligations ?? []).map((obligation) => obligation.id))
  const criteriaById = indexDispositions(normalized.criteria, "criterion", criteriaIds, findings, "criterion")
  const obligationsById = indexDispositions(normalized.obligations, "obligation", obligationsIds, findings, "obligation")

  const waiverKinds = new Set(normalized.exceptions.map((exception) => exception.kind))
  const testWaiver = TEST_WAIVER_KINDS.some((kind) => waiverKinds.has(kind))

  const eligibility = normalizeEligibility(context.eligibility, findings)
  validateEligibilityRefs(findings, eligibility.criteria, runs, predicates, criteriaIds, "criteria")
  validateEligibilityRefs(findings, eligibility.obligations, runs, predicates, obligationsIds, "obligations")

  const supportSummary = { criteria: {}, obligations: {} }
  let semanticSupportUsed = false

  for (const [id, entry] of criteriaById) {
    const path = `criteria.${id}`
    if (entry.status === "pass") {
      const support = checkSupport(findings, entry.evidence_refs, path, id, {
        runs,
        predicates,
        eligibility: eligibility.criteria,
      })
      supportSummary.criteria[id] = support.support
      if (support.semantic > 0) semanticSupportUsed = true
    } else if (entry.status === "fail") {
      supportSummary.criteria[id] = "failed"
      error(findings, "criterion-failed", path, `${id} did not pass`)
    } else if (entry.status === "unknown") {
      supportSummary.criteria[id] = "unknown"
      error(findings, "criterion-unknown", path, `${id} outcome is unknown`)
    } else if (entry.status === "waived") {
      supportSummary.criteria[id] = "waived"
      const covering = normalized.exceptions.filter(
        (exception) => TEST_WAIVER_KINDS.includes(exception.kind) && exceptionCovers(exception, id),
      )
      if (covering.length === 0) {
        error(findings, "unauthorized-waiver", path, `${id} waiver needs an authorized documentation_only or spike exception`)
      } else {
        info(findings, "waived-by-exception", path, `${id} waived by ${covering[0].kind} approved by ${covering[0].approved_by}`)
      }
    }
  }

  for (const [id, entry] of obligationsById) {
    const path = `obligations.${id}`
    if (entry.disposition === "satisfied") {
      const support = checkSupport(findings, entry.evidence_refs, path, id, {
        runs,
        predicates,
        eligibility: eligibility.obligations,
      })
      supportSummary.obligations[id] = support.support
      if (support.semantic > 0) semanticSupportUsed = true
    } else if (entry.disposition === "violated") {
      supportSummary.obligations[id] = "violated"
      error(findings, "obligation-violated", path, `${id} disposition is violated`)
    } else if (entry.disposition === "unknown") {
      supportSummary.obligations[id] = "unknown"
      error(findings, "obligation-unknown", path, `${id} disposition is unknown`)
    } else if (entry.disposition === "waived") {
      supportSummary.obligations[id] = "waived"
      const covering = normalized.exceptions.filter((exception) => exceptionCovers(exception, id))
      if (covering.length === 0) {
        error(findings, "unauthorized-waiver", path, `${id} waiver needs an authorized exception`)
      } else {
        info(findings, "waived-by-exception", path, `${id} waived by ${covering[0].kind} approved by ${covering[0].approved_by}`)
      }
    }
  }

  // ---- global test evidence and exception paths -------------------------
  const passingRun = [...runs.values()].some((run) => run.outcome === "passed")
  const passingPredicate = [...predicates.values()].some((predicate) => predicate.result === "pass")
  if (!passingRun && !passingPredicate && !testWaiver) {
    if (semanticSupportUsed) {
      info(findings, "semantic-support-only", "evidence", "no deterministic passing test evidence; dispositions rely on explicit semantic judgment, not deterministic proof")
    } else {
      error(findings, "missing-test-evidence", "evidence", "no observed passing test run or trusted passing predicate")
    }
  }
  if (waiverKinds.has("documentation_only")) {
    for (const file of normalized.changed_files) {
      if (!isDocumentationPath(file)) {
        error(findings, "documentation-only-scope", `changed_files.${file}`, "documentation_only exception only covers documentation paths")
      }
    }
  }
  if (waiverKinds.has("legacy_characterization")) {
    const hasTestChange = normalized.changed_files.some((file) => TEST_PATH.test(file))
    if (!hasTestChange) {
      error(findings, "characterization-test-missing", "changed_files", "legacy_characterization requires a characterization test path")
    }
  }
  if (waiverKinds.has("behavioral_refactor") && !passingRun && !passingPredicate) {
    // already covered by missing-test-evidence when no doc/spike waiver; keep explicit for reviewers
    error(findings, "missing-test-evidence", "evidence", "behavioral_refactor requires passing test evidence")
  }

  // ---- chronology (evidence only, never a quality grade) ----------------
  let observedChronology = null
  if (nonEmpty(context.transcript)) {
    const observed = readTddSignature(context.transcript)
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
    for (const key of ["test_first", "red_before_implementation"]) {
      if (normalized.chronology[key] !== undefined && normalized.chronology[key] !== observedChronology[key]) {
        error(findings, "mismatched-chronology", `chronology.${key}`, `claimed ${key} contradicts the observed transcript`)
      }
    }
  }

  const canonicalReceipt = {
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

export function renderImplementationReceipt(result) {
  if (!isObject(result) || !Array.isArray(result.findings)) {
    throw new Error("renderImplementationReceipt requires a versioned receipt result")
  }
  const { receipt } = result
  if (receipt !== null && (!isObject(receipt) || receipt.schema_version !== SCHEMA_VERSION)) {
    throw new Error("renderImplementationReceipt requires a versioned receipt result")
  }
  const lines = []
  if (isObject(receipt)) {
    lines.push(
      `ImplementationReceipt ${receipt.spec?.id ?? "?"} — ${result.ok ? "OK" : "FINDINGS"}`,
      `spec: ${receipt.spec?.digest} | prompt: ${receipt.prompt?.body_digest} | contract: ${receipt.contract?.digest}`,
      `subject: ${receipt.subject?.tree} | changed: ${receipt.changed_files.length} | quality_claim: ${receipt.quality_claim}`,
      `chronology: test_first=${receipt.chronology.test_first} red_before_implementation=${receipt.chronology.red_before_implementation} (evidence only)`,
    )
  } else {
    lines.push(`ImplementationReceipt — ${result.ok ? "OK" : "FINDINGS"}`)
  }
  for (const finding of result.findings) {
    lines.push(`[${finding.level}] ${finding.code} ${finding.path} — ${finding.message}`)
  }
  if (result.findings.length === 0) lines.push("no findings")
  return `${lines.join("\n")}\n`
}
