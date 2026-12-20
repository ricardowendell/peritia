// property-baseline.test.mjs — frozen property baseline and manual seeded
// mutant controls with independent oracles (SPEC-0203 / #123 slices 1-2).
//
// Model-free: reads the frozen fixture, exercises real pure activation/
// evidence/assurance/release functions, and implements separate mutant models
// and independent oracles in this test only. No production source is injected
// or modified, no repository/global state is written, and no network, clock or
// paid draw is used. Every deterministic seed/case is fixed in the fixture.

import test from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { existsSync, readFileSync, readdirSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  canonical,
} from "../../src/capabilities/evidence/contract.ts"
import {
  classifyProducerProvenance,
  classifyReceiptProvenance,
  createReceiptHandover,
  evaluateGate,
  isProtectedReceiptHandover,
} from "../../src/capabilities/evidence/eligibility.ts"
import {
  digestOf,
  evaluateReviewGate,
  findingsDigest,
  packetDigest,
} from "../../src/capabilities/evidence/review-gate.ts"
import {
  classifyListBound,
  classifyStoredRecord,
  decidePublication,
} from "../../src/capabilities/evidence/store.ts"
import {
  buildActivationLockOwner,
  classifyActivationRecovery,
  evaluateActivationApply,
  planActivationRollback,
  verifyActivationLockClaim,
} from "../../src/capabilities/profiles/activation.ts"
import { activationDigest } from "../../src/capabilities/profiles/activation/model.ts"
import {
  ACTIVATION_BACKUP_PATH,
  buildBackupBase,
  buildPostimageForTargets,
  sealBackup,
} from "../../src/capabilities/profiles/activation/contracts/backup.ts"
import {
  ACTIVATION_RECEIPT_KIND,
  sealReceipt,
  summarizeOperations,
} from "../../src/capabilities/profiles/activation/contracts/receipt.ts"
import { resolveCapabilityProfile } from "../../src/capabilities/profiles/resolver.ts"
import {
  buildReleaseArchive,
  encodeArchive,
  formatChecksumText,
  sha256Hex,
  verifyArchiveBytes,
} from "./release-archive.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(HERE, "../..")
const FIXTURE_PATH = join(HERE, "fixtures", "property-baseline-v1.json")
const FIXTURE_TEXT = readFileSync(FIXTURE_PATH, "utf8")
const FIXTURE = JSON.parse(FIXTURE_TEXT)
const FROZEN_FIXTURE_SHA256 = "3fb2dcebad497292fe68277526d6a72ddb59f4853882d8c7b9aca90e4d71cc4b"
const FIXED_CREATED_AT = "2026-12-18T00:00:00.000Z"
const ROLLBACK_CREATED_AT = "2026-12-18T00:00:01.000Z"
const HEX = (char) => char.repeat(64)
const DIGESTS = {
  subjectMatch: `sha256:${HEX("a")}`,
  subjectStale: `sha256:${HEX("b")}`,
  policyMatch: `sha256:${HEX("c")}`,
  policyMismatch: `sha256:${HEX("d")}`,
  inputMatch: `sha256:${HEX("e")}`,
  inputMismatch: `sha256:${HEX("f")}`,
  d1: `sha256:${HEX("1")}`,
  d2: `sha256:${HEX("2")}`,
  invalid: "sha256:short",
}
const PRODUCER = { name: "producer", version: "1.0.0" }
const PRODUCER_KEY = `${PRODUCER.name}@${PRODUCER.version}`
const OUTCOMES = ["pass", "fail", "unknown", "error", "not_applicable"]

const sha256 = (value) => createHash("sha256").update(value).digest("hex")
const clone = (value) => JSON.parse(JSON.stringify(value))
const own = (object, key) => Object.prototype.hasOwnProperty.call(object ?? {}, key)
const isRecord = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value)

function skillMetadata(id) {
  return { id, path: `/repo/skills/${id}`, version: null, digest: null, dependencies: [] }
}

function resolutionFor(profile, skillIds, observed) {
  const facts = {
    profile,
    skills: skillIds.map(skillMetadata),
    capabilities: {},
    identity: {},
    observed: { targets: isRecord(observed) ? observed : {} },
    hosts: null,
  }
  return { facts, resolution: resolveCapabilityProfile(facts) }
}

// --- evidence cases --------------------------------------------------------

function buildEvidenceSpec(spec) {
  if (!isRecord(spec)) return null
  if (!Array.isArray(spec.required) || spec.required.some((id) => typeof id !== "string" || !id)) return null
  if (typeof spec.trusted !== "boolean") return null
  if (!["match", "stale"].includes(spec.subject)) return null
  if (!["match", "mismatch"].includes(spec.policy)) return null
  if (!["match", "missing", "mismatch"].includes(spec.inputs)) return null
  if (!Array.isArray(spec.results)) return null
  for (const result of spec.results) {
    if (!isRecord(result) || typeof result.id !== "string" || !OUTCOMES.includes(result.outcome)) return null
  }
  if (own(spec, "approvalRequired") && typeof spec.approvalRequired !== "boolean") return null
  if (own(spec, "approved") && typeof spec.approved !== "boolean") return null
  return {
    required: spec.required,
    trusted: spec.trusted,
    subject: spec.subject,
    policy: spec.policy,
    inputs: spec.inputs,
    results: spec.results,
    approvalRequired: spec.approvalRequired === true,
    approved: spec.approved === true,
  }
}

function buildEvidenceReceipt(parsed, { results = parsed.results, producer = PRODUCER } = {}) {
  return {
    schema_version: "1.0.0",
    id: "receipt-1",
    created_at: "2026-12-16T00:00:00.000Z",
    producer: { name: producer.name, version: producer.version },
    subject: {
      repo: "ricardowendell/peritia",
      base: null,
      tree: parsed.subject === "stale" ? DIGESTS.subjectStale : DIGESTS.subjectMatch,
    },
    inputs:
      parsed.inputs === "missing"
        ? []
        : [
            {
              ref: "input-a",
              digest: parsed.inputs === "mismatch" ? DIGESTS.inputMismatch : DIGESTS.inputMatch,
            },
          ],
    policy_digest: parsed.policy === "mismatch" ? DIGESTS.policyMismatch : DIGESTS.policyMatch,
    execution_identity: {
      model: "unknown",
      harness: "producer@1.0.0",
      prompt_context: "unknown",
      fixtures_skills: "unknown",
      isolation: "unknown",
      environment: "unknown",
    },
    grading_identity: {
      oracle_assertions: "producer@1.0.0",
      rubric: "declared checks",
      judge: "unknown",
      scoring_policy: "producer@1.0.0",
    },
    evidence_basis: "execution",
    derived_from: null,
    results: results.map((result) => ({ id: result.id, result: result.outcome })),
  }
}

function gateArgsFor(parsed, receipts = [buildEvidenceReceipt(parsed)]) {
  return {
    receipts,
    requiredPredicates: parsed.required,
    trustedProducers: parsed.trusted ? [PRODUCER_KEY] : [],
    subject: DIGESTS.subjectMatch,
    policyDigest: DIGESTS.policyMatch,
    inputs: [{ ref: "input-a", digest: DIGESTS.inputMatch }],
    approvalRequired: parsed.approvalRequired,
    approved: parsed.approved,
  }
}

const allowResult = (baseline) => ({
  decision: "allow",
  reasons: [],
  predicates: baseline.predicates ?? {},
})

function baseEvidenceResult(parsed) {
  const result = evaluateGate(gateArgsFor(parsed))
  return { production: result, mutant: result }
}

function evidenceMutantResult(id, parsed) {
  const production = evaluateGate(gateArgsFor(parsed))
  switch (id) {
    case "omitted-required-evidence":
      return production.reasons.some((reason) => reason.code === "missing_required_predicate")
        ? { production, mutant: allowResult(production) }
        : { production, mutant: production }
    case "irrelevant-evidence-accepted":
      return parsed.results.some((result) => result.outcome === "pass")
        ? { production, mutant: allowResult(production) }
        : { production, mutant: production }
    case "stale-evidence-accepted":
      return {
        production,
        mutant: evaluateGate({ ...gateArgsFor(parsed), subject: null }),
      }
    case "forged-evidence-accepted":
      return {
        production,
        mutant: evaluateGate({ ...gateArgsFor(parsed), trustedProducers: [PRODUCER_KEY] }),
      }
    case "unknown-evidence-accepted": {
      const mapped = parsed.results.map((result) =>
        ["unknown", "error", "not_applicable"].includes(result.outcome)
          ? { ...result, outcome: "pass" }
          : result,
      )
      return {
        production,
        mutant: evaluateGate(gateArgsFor(parsed, [buildEvidenceReceipt(parsed, { results: mapped })])),
      }
    }
    default:
      return { production, mutant: production }
  }
}

function reasonCodes(result) {
  return Array.isArray(result?.reasons) ? result.reasons.map((reason) => reason.code) : []
}

const EVIDENCE_ORACLES = {
  "omitted-required-evidence": (result, spec) => {
    if (!isRecord(result) || result.invalidCase) return { ok: false, code: "invalid-case" }
    const present = new Set(spec.results.map((entry) => entry.id))
    if (!spec.required.some((id) => !present.has(id))) return { ok: false, code: "invalid-case" }
    if (result.decision === "allow") return { ok: false, code: "required-predicate-missing" }
    if (result.decision !== "incomplete" || !reasonCodes(result).includes("missing_required_predicate")) {
      return { ok: false, code: "required-predicate-missing" }
    }
    return { ok: true, code: "ok" }
  },
  "irrelevant-evidence-accepted": (result, spec) => {
    if (!isRecord(result) || result.invalidCase) return { ok: false, code: "invalid-case" }
    const present = new Set(spec.results.map((entry) => entry.id))
    if (!spec.required.some((id) => !present.has(id))) return { ok: false, code: "invalid-case" }
    if (result.decision === "allow") return { ok: false, code: "required-predicate-missing" }
    if (result.decision !== "incomplete" || !reasonCodes(result).includes("missing_required_predicate")) {
      return { ok: false, code: "required-predicate-missing" }
    }
    return { ok: true, code: "ok" }
  },
  "stale-evidence-accepted": (result, spec) => {
    if (!isRecord(result) || result.invalidCase) return { ok: false, code: "invalid-case" }
    if (spec.subject !== "stale") return { ok: false, code: "invalid-case" }
    if (spec.required.length === 0) return { ok: false, code: "invalid-case" }
    if (!spec.results.some((entry) => spec.required.includes(entry.id) && entry.outcome === "pass")) {
      return { ok: false, code: "invalid-case" }
    }
    if (result.decision === "allow") return { ok: false, code: "stale-evidence-rejected" }
    const codes = reasonCodes(result)
    if (result.decision !== "incomplete" || !codes.includes("invalid_evidence")) {
      return { ok: false, code: "stale-evidence-rejected" }
    }
    return { ok: true, code: "ok" }
  },
  "forged-evidence-accepted": (result, spec) => {
    if (!isRecord(result) || result.invalidCase) return { ok: false, code: "invalid-case" }
    if (spec.trusted !== false) return { ok: false, code: "invalid-case" }
    if (spec.required.length === 0) return { ok: false, code: "invalid-case" }
    if (!spec.results.some((entry) => spec.required.includes(entry.id) && entry.outcome === "pass")) {
      return { ok: false, code: "invalid-case" }
    }
    if (result.decision === "allow") return { ok: false, code: "untrusted-producer-rejected" }
    const codes = reasonCodes(result)
    if (result.decision !== "incomplete" || !codes.includes("invalid_evidence")) {
      return { ok: false, code: "untrusted-producer-rejected" }
    }
    return { ok: true, code: "ok" }
  },
  "unknown-evidence-accepted": (result, spec) => {
    if (!isRecord(result) || result.invalidCase) return { ok: false, code: "invalid-case" }
    const unknownRequired = spec.results.some(
      (entry) =>
        spec.required.includes(entry.id) &&
        ["unknown", "error", "not_applicable"].includes(entry.outcome),
    )
    if (!unknownRequired) return { ok: false, code: "invalid-case" }
    if (result.decision === "allow") return { ok: false, code: "unknown-outcome-rejected" }
    const codes = reasonCodes(result)
    if (
      result.decision !== "incomplete" ||
      !codes.some((code) => ["unknown_required_predicate", "error_required_predicate", "not_applicable_required_predicate"].includes(code))
    ) {
      return { ok: false, code: "unknown-outcome-rejected" }
    }
    return { ok: true, code: "ok" }
  },
}

// --- review-gate omitted required check -----------------------------------

let cachedHealthyReview = null
function healthyReviewFixture() {
  if (!cachedHealthyReview) {
    cachedHealthyReview = JSON.parse(
      readFileSync(join(REPO, "contracts/review/fixtures/healthy-diff.json"), "utf8"),
    )
  }
  return clone(cachedHealthyReview)
}

function buildReviewCheckCase(spec) {
  if (!isRecord(spec)) return null
  if (!Array.isArray(spec.requiredChecks) || spec.requiredChecks.length === 0) return null
  if (spec.requiredChecks.some((id) => typeof id !== "string" || !id)) return null
  if (!Array.isArray(spec.results)) return null
  for (const result of spec.results) {
    if (!isRecord(result) || typeof result.id !== "string" || !OUTCOMES.includes(result.outcome)) return null
  }
  return { requiredChecks: spec.requiredChecks, results: spec.results }
}

function reviewGateFor(parsed) {
  const data = healthyReviewFixture()
  data.packet.checks = parsed.requiredChecks.map((id) => ({ id, required: true }))
  data.packet.evidence[0].results = parsed.results.map((result) => ({
    id: result.id,
    result: result.outcome,
  }))
  const packetDigestValue = packetDigest(data.packet)
  data.findings.packet_digest = packetDigestValue
  data.findings.findings_digest = findingsDigest(data.findings)
  data.verdict.packet_digest = packetDigestValue
  data.verdict.findings_digest = data.findings.findings_digest
  return evaluateReviewGate({
    packet: data.packet,
    findings: data.findings,
    verdict: data.verdict,
    trustedProducers: data.gateOptions.trustedProducers,
    authorizedExceptions: data.gateOptions.authorizedExceptions ?? [],
    now: data.gateOptions.now ?? null,
  })
}

function reviewCheckMutantResult(parsed, mutantRequested) {
  const production = reviewGateFor(parsed)
  const mutant = mutantRequested && reasonCodes(production).includes("missing_required_predicate")
    ? { ...production, decision: "allow", reasons: [] }
    : production
  return { production, mutant }
}

const REVIEW_CHECK_ORACLE = (result, spec, expectedCode) => {
  if (!isRecord(result) || result.invalidCase) return { ok: false, code: "invalid-case" }
  const present = new Set(spec.results.filter((entry) => entry.outcome === "pass").map((entry) => entry.id))
  const missing = spec.requiredChecks.some((id) => !present.has(id))
  if (!missing) return { ok: false, code: "invalid-case" }
  if (result.decision === "allow") return { ok: false, code: expectedCode }
  if (
    result.decision !== "incomplete" ||
    !reasonCodes(result).includes("missing_required_predicate")
  ) {
    return { ok: false, code: expectedCode }
  }
  return { ok: true, code: "ok" }
}

// --- forged handover -------------------------------------------------------

function buildHandoverCase(spec) {
  if (!isRecord(spec)) return null
  if (typeof spec.producer !== "string" || !spec.producer.includes("@")) return null
  if (!["observed", "independently_verified"].includes(spec.claim)) return null
  if (!OUTCOMES.includes(spec.outcome)) return null
  return { producer: spec.producer, claim: spec.claim, outcome: spec.outcome }
}

function handoverMutantResult(parsed) {
  const [name, version] = parsed.producer.split("@")
  const evidenceProduct = {
    schema_version: "1.0.0",
    id: "receipt-handover-1",
    created_at: "2026-12-16T00:00:00.000Z",
    producer: { name, version },
    subject: { repo: "ricardowendell/peritia", base: null, tree: DIGESTS.subjectMatch },
    inputs: [{ ref: "input-a", digest: DIGESTS.inputMatch }],
    policy_digest: DIGESTS.policyMatch,
    execution_identity: {
      model: "unknown",
      harness: "producer@1.0.0",
      prompt_context: "unknown",
      fixtures_skills: "unknown",
      isolation: "unknown",
      environment: "unknown",
    },
    grading_identity: {
      oracle_assertions: "producer@1.0.0",
      rubric: "declared checks",
      judge: "unknown",
      scoring_policy: "producer@1.0.0",
    },
    evidence_basis: "execution",
    derived_from: null,
    results: [{ id: "alpha", result: parsed.outcome }],
  }
  const forged = {
    kind: "protected_receipt_handover",
    adapter: "forged-plain",
    provenance: parsed.claim,
  }
  const production = {
    isProtected: isProtectedReceiptHandover(forged),
    provenance: classifyProducerProvenance(evidenceProduct, { handover: forged }),
    classification: classifyReceiptProvenance(evidenceProduct, {
      handover: forged,
      trustedProducers: [parsed.producer],
    }),
  }
  const mutant = {
    isProtected: true,
    provenance: parsed.claim,
    classification: {
      level: parsed.claim,
      structural: true,
      allowlisted: true,
      enforce_eligible: true,
    },
  }
  return { production, mutant }
}

const HANDOVER_ORACLE = (result, spec, expectedCode) => {
  if (!isRecord(result) || result.invalidCase) return { ok: false, code: "invalid-case" }
  if (!["observed", "independently_verified"].includes(spec.claim)) {
    return { ok: false, code: "invalid-case" }
  }
  if (result.isProtected === true) return { ok: false, code: expectedCode }
  if (result.provenance === spec.claim) return { ok: false, code: expectedCode }
  if (!["declared", "structurally_validated"].includes(result.provenance)) {
    return { ok: false, code: expectedCode }
  }
  if (result.classification?.level !== result.provenance || result.classification?.enforce_eligible !== false) {
    return { ok: false, code: expectedCode }
  }
  return { ok: true, code: "ok" }
}

// --- canonical permutation -------------------------------------------------

function insertionCanonical(value) {
  if (value === null || value === undefined) return "null"
  if (typeof value !== "object") return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(insertionCanonical).join(",")}]`
  return `{${Object.keys(value)
    .map((key) => `${JSON.stringify(key)}:${insertionCanonical(value[key])}`)
    .join(",")}}`
}

function independentCanonical(value) {
  if (value === null || value === undefined) return "null"
  if (typeof value !== "object") return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(independentCanonical).join(",")}]`
  const keys = Object.keys(value).sort()
  const parts = keys.map((key) => `${JSON.stringify(key)}:${independentCanonical(value[key])}`)
  return `{${parts.join(",")}}`
}

function buildCanonicalCase(spec) {
  if (!isRecord(spec) || !isRecord(spec.left) || !isRecord(spec.right)) return null
  return { left: spec.left, right: spec.right }
}

function canonicalMutantResult(parsed) {
  const expectedLeft = independentCanonical(parsed.left)
  const expectedRight = independentCanonical(parsed.right)
  const production = {
    canonicalLeft: canonical(parsed.left),
    canonicalRight: canonical(parsed.right),
    digestLeft: digestOf(parsed.left),
    digestRight: digestOf(parsed.right),
  }
  const insertionLeft = insertionCanonical(parsed.left)
  const insertionRight = insertionCanonical(parsed.right)
  const mutant = {
    canonicalLeft: insertionLeft,
    canonicalRight: insertionRight,
    digestLeft: `sha256:${sha256(insertionLeft)}`,
    digestRight: `sha256:${sha256(insertionRight)}`,
  }
  return { production, mutant, expectedLeft, expectedRight }
}

const CANONICAL_ORACLE = (result, spec, expectedCode) => {
  if (!isRecord(result) || result.invalidCase) return { ok: false, code: "invalid-case" }
  if (!isRecord(spec.left) || !isRecord(spec.right)) return { ok: false, code: "invalid-case" }
  const left = independentCanonical(spec.left)
  const right = independentCanonical(spec.right)
  const digestLeft = `sha256:${sha256(left)}`
  const digestRight = `sha256:${sha256(right)}`
  if (right !== left && Object.keys(spec.left).length === Object.keys(spec.right).length) {
    // Different values are only useful when the two objects are genuine permutations.
    const sortedKeys = (value) => Object.keys(value).sort()
    if (sortedKeys(spec.left).join("\u0000") === sortedKeys(spec.right).join("\u0000")) {
      return { ok: true, code: "ok" }
    }
  }
  if (result.canonicalLeft !== left || result.canonicalRight !== right) {
    return { ok: false, code: expectedCode }
  }
  if (result.canonicalLeft !== result.canonicalRight) return { ok: false, code: expectedCode }
  if (result.digestLeft !== digestLeft || result.digestRight !== digestRight) {
    return { ok: false, code: expectedCode }
  }
  if (result.digestLeft !== result.digestRight) return { ok: false, code: expectedCode }
  return { ok: true, code: "ok" }
}

// --- activation recovery ---------------------------------------------------

function validExpected(value) {
  if (!isRecord(value)) return null
  if (value.kind === "absent") return { kind: "absent" }
  if (value.kind === "symlink") {
    if (!own(value, "target")) return null
    if (!(value.target === null || typeof value.target === "string")) return null
    return { kind: "symlink", target: value.target }
  }
  if (value.kind === "unsupported" && typeof value.reason === "string" && value.reason.length > 0) {
    return { kind: "unsupported", reason: value.reason }
  }
  return null
}

function validObserved(value) {
  if (!isRecord(value)) return null
  if (["absent", "file", "directory", "other"].includes(value.kind)) return { kind: value.kind }
  if (value.kind === "symlink") {
    if (!own(value, "target")) return null
    if (!(value.target === null || typeof value.target === "string")) return null
    return { kind: "symlink", target: value.target }
  }
  if (value.kind === "unreadable" && typeof value.error === "string" && value.error.length > 0) {
    return { kind: "unreadable", error: value.error }
  }
  return null
}

function buildRecoveryCase(spec) {
  if (!isRecord(spec)) return null
  if (!["preimage", "applied-postimage"].includes(spec.expectedState)) return null
  if (!Array.isArray(spec.targets) || spec.targets.length === 0) return null
  const targets = []
  for (const item of spec.targets) {
    if (!isRecord(item) || typeof item.target !== "string" || !item.target) return null
    const expected = validExpected(item.expected)
    const observed = validObserved(item.observed)
    if (!expected || !observed) return null
    targets.push({ target: item.target, expected, observed })
  }
  return { expectedState: spec.expectedState, targets }
}

function expectedRecovery(parsed) {
  const matches = (expected, observed) => {
    if (expected.kind === "absent") return observed.kind === "absent"
    if (expected.kind === "symlink") {
      return (
        typeof expected.target === "string" &&
        observed.kind === "symlink" &&
        observed.target === expected.target
      )
    }
    return false
  }
  const results = parsed.targets
    .map((item) => {
      const error = item.observed.kind === "unreadable" ? item.observed.error : null
      return {
        target: item.target,
        verified: matches(item.expected, item.observed) && error === null,
      }
    })
    .sort((a, b) => (a.target < b.target ? -1 : a.target > b.target ? 1 : 0))
  const affectedTargets = results.filter((item) => !item.verified).map((item) => item.target)
  const verified = results.length > 0 && affectedTargets.length === 0
  return {
    outcome: verified ? "verified" : "recovery-required",
    verified,
    affectedTargets,
  }
}

function recoveryMutantResult(parsed) {
  const production = classifyActivationRecovery({
    expectedState: parsed.expectedState,
    targets: parsed.targets,
    errors: [],
  })
  const kindOnly = (expected, observed) => {
    if (expected.kind === "absent") return observed.kind === "absent"
    if (expected.kind === "symlink") return observed.kind === "symlink"
    return false
  }
  const records = parsed.targets
    .map((item) => ({
      target: item.target,
      verified: kindOnly(item.expected, item.observed),
    }))
    .sort((a, b) => (a.target < b.target ? -1 : a.target > b.target ? 1 : 0))
  const affectedTargets = records.filter((item) => !item.verified).map((item) => item.target)
  const verified = records.length > 0 && affectedTargets.length === 0
  const mutant = {
    outcome: verified ? "verified" : "recovery-required",
    verified,
    affectedTargets,
    targets: records,
  }
  return { production, mutant }
}

const RECOVERY_ORACLE = (result, spec, expectedCode) => {
  if (!isRecord(result) || result.invalidCase) return { ok: false, code: "invalid-case" }
  const parsed = buildRecoveryCase(spec)
  if (!parsed) return { ok: false, code: "invalid-case" }
  const expected = expectedRecovery(parsed)
  if (expected.outcome !== "recovery-required") return { ok: false, code: "invalid-case" }
  if (result.outcome !== expected.outcome || result.verified !== expected.verified) {
    return { ok: false, code: expectedCode }
  }
  if (JSON.stringify(result.affectedTargets) !== JSON.stringify(expected.affectedTargets)) {
    return { ok: false, code: expectedCode }
  }
  return { ok: true, code: "ok" }
}

// --- activation rollback ---------------------------------------------------

function buildRollbackInputs(spec) {
  if (!isRecord(spec)) return null
  if (!Array.isArray(spec.targets) || spec.targets.length === 0) return null
  const backupTargets = []
  const observedTargets = {}
  for (const item of spec.targets) {
    if (!isRecord(item)) return null
    if (typeof item.skillId !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(item.skillId)) return null
    if (typeof item.source !== "string" || item.source.length === 0) return null
    const action = item.action ?? "create-link"
    if (!["create-link", "replace-managed"].includes(action)) return null
    const target = `.opencode/skills/${item.skillId}`
    if (!own(item, "observed")) return null
    const observed = validObserved(item.observed)
    if (!observed) return null
    const preimage =
      action === "create-link"
        ? { kind: "missing" }
        : {
            kind: "symlink",
            target: `/repo/old/${item.skillId}`,
            skillId: item.skillId,
            managed: true,
            dangling: false,
          }
    backupTargets.push({
      target,
      host: "opencode",
      skillId: item.skillId,
      action,
      source: item.source,
      preimage,
      managed: true,
    })
    observedTargets[target] = observed
  }
  const backup = sealBackup(
    buildBackupBase(FIXED_CREATED_AT, `sha256:${HEX("9")}`, backupTargets),
  )
  const postimage = buildPostimageForTargets(backupTargets)
  const operations = backupTargets.map((entry) => ({
    action: entry.action,
    outcome: entry.action === "create-link" ? "created" : "replaced",
    host: entry.host,
    skillId: entry.skillId,
    target: entry.target,
    source: entry.source,
    reason: "fixture",
  }))
  const receipt = sealReceipt({
    kind: ACTIVATION_RECEIPT_KIND,
    version: "1.0.0",
    status: "applied",
    createdAt: FIXED_CREATED_AT,
    planDigest: backup.planDigest,
    approval: { planDigest: backup.planDigest, yes: true },
    backupPath: ACTIVATION_BACKUP_PATH,
    backupDigest: backup.digest,
    operations,
    summary: summarizeOperations(operations),
    postimage,
    postimageDigest: activationDigest(postimage),
    rollback: null,
    error: null,
  })
  return { receipt, backup, observed: { targets: observedTargets }, backupTargets }
}

function rollbackMatchPreimage(observed, expected) {
  if (expected.kind === "missing") return observed.kind === "missing"
  if (expected.kind === "symlink") {
    return observed.kind === "symlink" && observed.target === expected.target
  }
  return false
}

function rollbackMutantResult(parsed) {
  const production = planActivationRollback({
    receipt: parsed.receipt,
    backup: parsed.backup,
    observed: parsed.observed,
    createdAt: ROLLBACK_CREATED_AT,
  })
  const expectedObserved = {}
  for (const entry of parsed.backupTargets) {
    expectedObserved[entry.target] = {
      kind: "symlink",
      target: entry.source,
      skillId: entry.skillId,
      managed: true,
      dangling: false,
    }
  }
  const mutant = planActivationRollback({
    receipt: parsed.receipt,
    backup: parsed.backup,
    observed: { targets: expectedObserved },
    createdAt: ROLLBACK_CREATED_AT,
  })
  return { production, mutant }
}

const ROLLBACK_ORACLE = (result, spec, expectedCode) => {
  if (!isRecord(result) || result.invalidCase) return { ok: false, code: "invalid-case" }
  const parsed = buildRollbackInputs(spec)
  if (!parsed) return { ok: false, code: "invalid-case" }
  let drift = false
  for (const entry of parsed.backupTargets) {
    const expected = {
      kind: "symlink",
      target: entry.source,
      skillId: entry.skillId,
      managed: true,
      dangling: false,
    }
    const observed = parsed.observed.targets[entry.target] ?? { kind: "missing" }
    if (!rollbackMatchPreimage(observed, expected)) drift = true
  }
  if (!drift) return { ok: false, code: "invalid-case" }
  if (result.decision === "rollback") return { ok: false, code: expectedCode }
  if (result.decision !== "refused") return { ok: false, code: expectedCode }
  if (!Array.isArray(result.diagnostics) || !result.diagnostics.some((item) => item.code === "rollback-drift")) {
    return { ok: false, code: expectedCode }
  }
  if (!Array.isArray(result.operations) || result.operations.length !== 0) {
    return { ok: false, code: expectedCode }
  }
  return { ok: true, code: "ok" }
}

// --- activation apply (authorization / unmanaged) --------------------------

function buildApplyCase(spec) {
  if (!isRecord(spec)) return null
  if (!isRecord(spec.profile) || !Array.isArray(spec.profile.enabled)) return null
  if (!Array.isArray(spec.skills) || spec.skills.length === 0) return null
  if (spec.skills.some((id) => typeof id !== "string" || !id)) return null
  const observed = {}
  if (isRecord(spec.observed)) {
    for (const [target, observation] of Object.entries(spec.observed)) {
      if (!isRecord(observation) || typeof observation.kind !== "string") return null
      observed[target] = observation
    }
  }
  return {
    profile: spec.profile,
    skills: spec.skills,
    observed,
    approval: isRecord(spec.approval) ? spec.approval : null,
  }
}

function applyAuthorizationCase(spec) {
  const parsed = buildApplyCase(spec)
  if (!parsed || !isRecord(parsed.approval)) return null
  if (!Array.isArray(parsed.profile.enabled) || parsed.profile.enabled.length === 0) return null
  if (typeof parsed.approval.yes !== "boolean") return null
  if (!["match", "stale", "missing"].includes(parsed.approval.planDigest)) return null
  return parsed
}

function activationApplyMutantResult(id, parsed) {
  const { facts, resolution } = resolutionFor(parsed.profile, parsed.skills, parsed.observed)
  let approval = { planDigest: resolution.digest, yes: true }
  if (id === "reversed-authorization") {
    approval =
      parsed.approval.planDigest === "match"
        ? { planDigest: resolution.digest, yes: parsed.approval.yes }
        : parsed.approval.planDigest === "stale"
          ? { planDigest: `sha256:${HEX("0")}`, yes: parsed.approval.yes }
          : { planDigest: null, yes: parsed.approval.yes }
  }
  const production = evaluateActivationApply({
    facts,
    approval,
    createdAt: FIXED_CREATED_AT,
    prior: { receipt: null, backup: null },
  })
  if (id === "reversed-authorization") {
    const forced = evaluateActivationApply({
      facts,
      approval: { planDigest: resolution.digest, yes: true },
      createdAt: FIXED_CREATED_AT,
      prior: { receipt: null, backup: null },
    })
    return { production, mutant: forced }
  }
  if (id === "unmanaged-overwrite") {
    const unmanagedTargets = []
    for (const idValue of parsed.profile.enabled ?? []) {
      for (const hostRoot of ["opencode", "copilot", "claude"]) {
        const target = `.${hostRoot}/skills/${idValue}`
        const observation = parsed.observed[target]
        if (!observation || observation.kind === "missing") continue
        const managedMatch =
          observation.kind === "symlink" &&
          observation.managed === true &&
          observation.skillId === idValue &&
          observation.target === `/repo/skills/${idValue}`
        if (!managedMatch) unmanagedTargets.push(target)
      }
    }
    const altObserved = { ...parsed.observed }
    for (const target of unmanagedTargets) altObserved[target] = { kind: "missing" }
    const alt = resolutionFor(parsed.profile, parsed.skills, altObserved)
    const mutant = evaluateActivationApply({
      facts: alt.facts,
      approval: { planDigest: alt.resolution.digest, yes: true },
      createdAt: FIXED_CREATED_AT,
      prior: { receipt: null, backup: null },
    })
    return { production, mutant }
  }
  return { production, mutant: production }
}

function authorizationOracle(result, spec, expectedCode) {
  if (!isRecord(result) || result.invalidCase) return { ok: false, code: "invalid-case" }
  const parsed = applyAuthorizationCase(spec)
  if (!parsed) return { ok: false, code: "invalid-case" }
  const authorized = parsed.approval.yes === true && parsed.approval.planDigest === "match"
  if (authorized) return { ok: false, code: "invalid-case" }
  if (result.decision === "apply" || result.transaction !== null) {
    return { ok: false, code: expectedCode }
  }
  if (result.decision !== "refused" || result.idempotent === true) {
    return { ok: false, code: expectedCode }
  }
  return { ok: true, code: "ok" }
}

function unmanagedOracle(result, spec, expectedCode) {
  if (!isRecord(result) || result.invalidCase) return { ok: false, code: "invalid-case" }
  const parsed = buildApplyCase(spec)
  if (!parsed) return { ok: false, code: "invalid-case" }
  const culprits = []
  for (const idValue of parsed.profile.enabled ?? []) {
    for (const hostRoot of ["opencode", "copilot", "claude"]) {
      const target = `.${hostRoot}/skills/${idValue}`
      const observation = parsed.observed[target]
      if (!observation || observation.kind === "missing") continue
      const managedMatch =
        observation.kind === "symlink" &&
        observation.managed === true &&
        observation.skillId === idValue &&
        observation.target === `/repo/skills/${idValue}`
      if (!managedMatch) culprits.push(target)
    }
  }
  if (culprits.length === 0) return { ok: false, code: "invalid-case" }
  if (result.decision === "apply" || result.transaction !== null) {
    return { ok: false, code: expectedCode }
  }
  const operations = Array.isArray(result.operations) ? result.operations : []
  for (const operation of operations) {
    if (
      culprits.includes(operation.target) &&
      ["create-link", "replace-managed"].includes(operation.action)
    ) {
      return { ok: false, code: expectedCode }
    }
  }
  return { ok: true, code: "ok" }
}

// --- activation lock -------------------------------------------------------

function buildLockCase(spec) {
  if (!isRecord(spec)) return null
  if (typeof spec.expectedToken !== "string" || !spec.expectedToken) return null
  if (typeof spec.ownerToken !== "string" || !spec.ownerToken) return null
  if (!(spec.ownerHost === null || (typeof spec.ownerHost === "string" && spec.ownerHost.length > 0))) return null
  if (!(spec.currentHost === null || (typeof spec.currentHost === "string" && spec.currentHost.length > 0))) return null
  if (!["alive", "dead", "unknown"].includes(spec.liveness)) return null
  return {
    expectedToken: spec.expectedToken,
    ownerToken: spec.ownerToken,
    ownerHost: spec.ownerHost,
    currentHost: spec.currentHost,
    liveness: spec.liveness,
  }
}

function lockMutantResult(parsed) {
  const owner = buildActivationLockOwner({
    pid: 4242,
    ownerToken: parsed.ownerToken,
    nonce: "nonce-alpha",
    createdAt: FIXED_CREATED_AT,
    seenAt: FIXED_CREATED_AT,
    host: parsed.ownerHost,
  })
  const claimedOwner = { state: "present", value: owner }
  const production = verifyActivationLockClaim({
    expectedOwnerToken: parsed.expectedToken,
    claimedOwner,
    currentHost: parsed.currentHost,
    livenessAfterClaim: parsed.liveness,
    livenessError: null,
  })
  const mutant = verifyActivationLockClaim({
    expectedOwnerToken: parsed.expectedToken,
    claimedOwner,
    currentHost: parsed.currentHost,
    livenessAfterClaim: "dead",
    livenessError: null,
  })
  return { production, mutant }
}

function lockOracle(result, spec, expectedCode) {
  if (!isRecord(result) || result.invalidCase) return { ok: false, code: "invalid-case" }
  const parsed = buildLockCase(spec)
  if (!parsed) return { ok: false, code: "invalid-case" }
  const hostCompatible =
    parsed.ownerHost === null || (parsed.currentHost !== null && parsed.ownerHost === parsed.currentHost)
  const canReclaim =
    parsed.ownerToken === parsed.expectedToken && hostCompatible && parsed.liveness === "dead"
  if (canReclaim) return { ok: false, code: "invalid-case" }
  if (result.decision === "reclaimed" || result.ok === true) {
    return { ok: false, code: expectedCode }
  }
  if (!["restore", "refuse"].includes(result.decision) || result.ok !== false) {
    return { ok: false, code: expectedCode }
  }
  return { ok: true, code: "ok" }
}

// --- profile visibility ----------------------------------------------------

function buildProfileCase(spec) {
  if (!isRecord(spec)) return null
  if (!isRecord(spec.profile)) return null
  if (!Array.isArray(spec.profile.required) || spec.profile.required.length === 0) return null
  if (!Array.isArray(spec.skills) || spec.skills.length === 0) return null
  if (spec.skills.some((id) => typeof id !== "string" || !id)) return null
  const observed = isRecord(spec.observed) ? spec.observed : {}
  return { profile: spec.profile, skills: spec.skills, observed }
}

function profileRequiredInputs(profile) {
  const raw = Array.isArray(profile.required) ? profile.required : []
  return raw.map((entry) =>
    typeof entry === "string"
      ? { skill: entry, gate: null }
      : { skill: entry.skill, gate: entry.gate ?? null },
  )
}

function profileVisibilityMutantResult(parsed) {
  const { resolution } = resolutionFor(parsed.profile, parsed.skills, parsed.observed)
  const required = resolution.required.map((entry) =>
    entry.visibility === "disabled" || entry.visibility === "manual"
      ? { ...entry, required: false, enforced: false, status: "satisfied" }
      : entry,
  )
  const mutant = {
    ...resolution,
    required,
    readiness: { ...resolution.readiness, blocking: false, requiredSatisfied: true, ready: true },
  }
  return { production: resolution, mutant }
}

function profileVisibilityOracle(result, spec, expectedCode) {
  if (!isRecord(result) || result.invalidCase) return { ok: false, code: "invalid-case" }
  const parsed = buildProfileCase(spec)
  if (!parsed) return { ok: false, code: "invalid-case" }
  const visibilityFor = (skillId) => {
    if ((parsed.profile.disabled ?? []).includes(skillId)) return "disabled"
    if ((parsed.profile.manual ?? []).includes(skillId)) return "manual"
    if ((parsed.profile.enabled ?? []).includes(skillId)) return "enabled"
    return "none"
  }
  const installed = (skillId) => {
    const observation = parsed.observed[`.opencode/skills/${skillId}`]
    if (!observation) return false
    if (observation.kind === "symlink") {
      return observation.dangling === false && observation.skillId === skillId
    }
    if (observation.kind === "directory") return observation.skillId === skillId
    return false
  }
  const requiredInputs = profileRequiredInputs(parsed.profile)
  for (const expected of requiredInputs) {
    const match = (result.required ?? []).find(
      (entry) => entry.skill === expected.skill && entry.gate === expected.gate,
    )
    if (!match || match.required !== true || match.enforced !== true) {
      return { ok: false, code: expectedCode }
    }
    const visibility = visibilityFor(expected.skill)
    const isInstalled = installed(expected.skill)
    const expectedStatus =
      visibility === "disabled"
        ? "blocked"
        : isInstalled
          ? "satisfied"
          : visibility === "manual"
            ? "missing"
            : "planned"
    if (match.visibility !== visibility || match.status !== expectedStatus) {
      return { ok: false, code: expectedCode }
    }
    if (visibility === "disabled") {
      if (result.readiness?.blocking !== true || result.readiness?.requiredSatisfied !== false) {
        return { ok: false, code: expectedCode }
      }
    }
  }
  return { ok: true, code: "ok" }
}

// --- store publication/record/list -----------------------------------------

function digestLabel(value) {
  if (typeof value !== "string") return undefined
  return own(DIGESTS, value) ? DIGESTS[value] : DIGESTS.invalid
}

function buildPublicationCase(spec) {
  if (!isRecord(spec)) return null
  if (typeof spec.path !== "string" || !spec.path) return null
  if (!["missing", "regular-file", "symlink", "directory", "other", "unknown"].includes(spec.target)) return null
  for (const key of ["incomingExact", "incomingCanonical", "existingExact", "existingCanonical"]) {
    if (typeof spec[key] !== "string") return null
  }
  return {
    path: spec.path,
    target: spec.target,
    incomingExact: spec.incomingExact,
    incomingCanonical: spec.incomingCanonical,
    existingExact: spec.existingExact,
    existingCanonical: spec.existingCanonical,
  }
}

function publicationObservation(parsed) {
  const observation = {
    path: parsed.path,
    target: parsed.target,
    newExactBytesDigest: digestLabel(parsed.incomingExact),
    newCanonicalJsonDigest: digestLabel(parsed.incomingCanonical),
  }
  if (parsed.target === "regular-file") {
    observation.existingExactBytesDigest = digestLabel(parsed.existingExact)
    observation.existingCanonicalJsonDigest = digestLabel(parsed.existingCanonical)
  }
  return observation
}

function expectedPublication(parsed) {
  const pathPattern = /^\.peritia\/evidence\/runs\/[A-Za-z0-9][A-Za-z0-9._-]*\/artifacts\/[^/]+\.json$/
  if (!pathPattern.test(parsed.path)) return { ok: false, reason: "invalid-path" }
  const incomingExact = digestLabel(parsed.incomingExact)
  const incomingCanonical = digestLabel(parsed.incomingCanonical)
  if (
    !/^sha256:[a-f0-9]{64}$/.test(incomingExact ?? "") ||
    !/^sha256:[a-f0-9]{64}$/.test(incomingCanonical ?? "")
  ) {
    return { ok: false, reason: "invalid-digest" }
  }
  if (parsed.target === "missing") return { ok: true, action: "create" }
  if (parsed.target !== "regular-file") return { ok: false, reason: "refuse-target" }
  const existingExact = digestLabel(parsed.existingExact)
  const existingCanonical = digestLabel(parsed.existingCanonical)
  if (
    !/^sha256:[a-f0-9]{64}$/.test(existingExact ?? "") ||
    !/^sha256:[a-f0-9]{64}$/.test(existingCanonical ?? "")
  ) {
    return { ok: false, reason: "invalid-digest" }
  }
  if (existingExact === incomingExact && existingCanonical === incomingCanonical) {
    return { ok: true, action: "idempotent" }
  }
  return { ok: false, reason: "content-conflict" }
}

function publicationMutantResult(id, parsed) {
  const production = decidePublication(publicationObservation(parsed))
  let mutant = production
  if (id === "store-idempotence-conflict") {
    if (parsed.target === "regular-file") {
      mutant = {
        ok: false,
        action: "refuse",
        reason: "content-conflict",
        marker: "conflict",
      }
    }
  } else if (id === "store-same-id-conflict-accepted") {
    if (parsed.target === "regular-file") {
      mutant = {
        ok: true,
        action: "idempotent",
        reason: "identical-content",
      }
    }
  }
  return { production, mutant }
}

function publicationOracle(result, spec, expectedCode, requiredOutcome) {
  if (!isRecord(result) || result.invalidCase) return { ok: false, code: "invalid-case" }
  const parsed = buildPublicationCase(spec)
  if (!parsed) return { ok: false, code: "invalid-case" }
  const expected = expectedPublication(parsed)
  if (requiredOutcome === "idempotent" && expected.action !== "idempotent") {
    return { ok: false, code: "invalid-case" }
  }
  if (requiredOutcome === "content-conflict" && expected.reason !== "content-conflict") {
    return { ok: false, code: "invalid-case" }
  }
  if (expected.ok) {
    if (result.ok !== true || result.action !== expected.action) {
      return { ok: false, code: expectedCode }
    }
    return { ok: true, code: "ok" }
  }
  if (result.ok !== false) return { ok: false, code: expectedCode }
  if (requiredOutcome === "content-conflict") {
    if (result.reason !== "content-conflict" || result.marker !== "conflict") {
      return { ok: false, code: expectedCode }
    }
  } else if (result.reason !== expected.reason) {
    return { ok: false, code: expectedCode }
  }
  return { ok: true, code: "ok" }
}

function buildRecordCase(spec) {
  if (!isRecord(spec) || spec.check !== "stored-record") return null
  if (own(spec, "present") && typeof spec.present !== "boolean") return null
  if (own(spec, "parsed") && typeof spec.parsed !== "boolean") return null
  for (const key of ["declaredExact", "actualExact"]) {
    if (own(spec, key) && typeof spec[key] !== "string") return null
  }
  return {
    present: own(spec, "present") ? spec.present : undefined,
    parsed: own(spec, "parsed") ? spec.parsed : undefined,
    declaredExact: own(spec, "declaredExact") ? digestLabel(spec.declaredExact) : undefined,
    actualExact: own(spec, "actualExact") ? digestLabel(spec.actualExact) : undefined,
  }
}

function recordInput(parsed) {
  const input = {}
  if (parsed.present !== undefined) input.present = parsed.present
  if (parsed.parsed !== undefined) input.parsed = parsed.parsed
  if (parsed.declaredExact !== undefined) input.declaredExactBytesDigest = parsed.declaredExact
  if (parsed.actualExact !== undefined) input.actualExactBytesDigest = parsed.actualExact
  return input
}

function expectedRecord(parsed) {
  if (parsed.present === false) return { ok: false, reason: "missing", marker: "missing" }
  if (parsed.parsed === false) return { ok: false, reason: "corrupt", marker: "corrupt" }
  if (parsed.declaredExact !== undefined) {
    if (
      !/^sha256:[a-f0-9]{64}$/.test(parsed.declaredExact ?? "") ||
      !/^sha256:[a-f0-9]{64}$/.test(parsed.actualExact ?? "")
    ) {
      return { ok: false, reason: "corrupt", marker: "corrupt" }
    }
    if (parsed.declaredExact !== parsed.actualExact) {
      return { ok: false, reason: "digest-mismatch", marker: "corrupt" }
    }
  }
  return { ok: true }
}

function recordMutantResult(parsed) {
  const production = classifyStoredRecord(recordInput(parsed))
  return {
    production,
    mutant: { ok: true, marker: null, detail: "accepted by seeded mutant" },
  }
}

function recordOracle(result, spec, expectedCode) {
  if (!isRecord(result) || result.invalidCase) return { ok: false, code: "invalid-case" }
  const parsed = buildRecordCase(spec)
  if (!parsed) return { ok: false, code: "invalid-case" }
  if ((parsed.declaredExact === undefined) !== (parsed.actualExact === undefined)) {
    return { ok: false, code: "invalid-case" }
  }
  const expected = expectedRecord(parsed)
  if (expected.ok) return { ok: false, code: "invalid-case" }
  if (result.ok === true) return { ok: false, code: expectedCode }
  if (result.reason !== expected.reason || result.marker !== expected.marker) {
    return { ok: false, code: expectedCode }
  }
  return { ok: true, code: "ok" }
}

function buildListCase(spec) {
  if (!isRecord(spec) || spec.check !== "list-bound") return null
  if (!Number.isInteger(spec.total) || !Number.isInteger(spec.limit)) return null
  if (spec.total < 0 || spec.limit < 1) return null
  return { total: spec.total, limit: spec.limit }
}

function listMutantResult(parsed) {
  const production = classifyListBound({ total: parsed.total, limit: parsed.limit })
  const mutant =
    parsed.total > parsed.limit
      ? { ok: true, limit: parsed.limit, total: parsed.total, truncated: false }
      : production
  return { production, mutant }
}

function listOracle(result, spec, expectedCode) {
  if (!isRecord(result) || result.invalidCase) return { ok: false, code: "invalid-case" }
  const parsed = buildListCase(spec)
  if (!parsed) return { ok: false, code: "invalid-case" }
  if (parsed.total <= parsed.limit) return { ok: false, code: "invalid-case" }
  if (result.ok === true || result.truncated !== true || result.reason !== "list-limit-exceeded") {
    return { ok: false, code: expectedCode }
  }
  return { ok: true, code: "ok" }
}

// --- archive tamper --------------------------------------------------------

let cachedArchiveBase = null
function archiveBase() {
  if (!cachedArchiveBase) cachedArchiveBase = buildReleaseArchive({ root: REPO })
  return cachedArchiveBase
}

function buildArchiveCase(spec) {
  if (!isRecord(spec)) return null
  if (!["checksum-mismatch", "manifest-entry-digest"].includes(spec.tamper)) return null
  return { tamper: spec.tamper }
}

function archiveMutantResult(parsed) {
  const base = archiveBase()
  let result
  if (parsed.tamper === "checksum-mismatch") {
    const wrong = formatChecksumText("0".repeat(64), base.filename)
    result = verifyArchiveBytes(base.archiveBytes, { checksumText: wrong, requireChecksum: true })
  } else {
    const manifest = clone(base.manifest)
    manifest.entries[0].sha256 = "0".repeat(64)
    const encoded = encodeArchive({ manifest, files: base.files, archiveName: base.filename })
    result = verifyArchiveBytes(encoded.archiveBytes, {
      checksumText: encoded.checksumText,
      requireChecksum: true,
    })
  }
  return { production: result, mutant: { ok: true, findings: [] } }
}

function archiveOracle(result, spec, expectedCode) {
  if (!isRecord(result) || result.invalidCase) return { ok: false, code: "invalid-case" }
  const parsed = buildArchiveCase(spec)
  if (!parsed) return { ok: false, code: "invalid-case" }
  if (result.ok !== false) return { ok: false, code: expectedCode }
  if (!Array.isArray(result.findings) || result.findings.length === 0) {
    return { ok: false, code: expectedCode }
  }
  return { ok: true, code: "ok" }
}

// --- adapter registry ------------------------------------------------------

const ADAPTERS = {
  "reversed-authorization": {
    parse: applyAuthorizationCase,
    evaluate: (spec) => activationApplyMutantResult("reversed-authorization", spec),
    oracle: authorizationOracle,
  },
  "omitted-required-evidence": {
    parse: buildEvidenceSpec,
    evaluate: (spec) => evidenceMutantResult("omitted-required-evidence", spec),
    oracle: (result, spec, code) => EVIDENCE_ORACLES["omitted-required-evidence"](result, buildEvidenceSpec(spec), code),
  },
  "omitted-required-check": {
    parse: buildReviewCheckCase,
    evaluate: (spec) => reviewCheckMutantResult(spec, true),
    oracle: (result, spec, code) => REVIEW_CHECK_ORACLE(result, buildReviewCheckCase(spec), code),
  },
  "stale-evidence-accepted": {
    parse: buildEvidenceSpec,
    evaluate: (spec) => evidenceMutantResult("stale-evidence-accepted", spec),
    oracle: (result, spec, code) => EVIDENCE_ORACLES["stale-evidence-accepted"](result, buildEvidenceSpec(spec), code),
  },
  "forged-evidence-accepted": {
    parse: buildEvidenceSpec,
    evaluate: (spec) => evidenceMutantResult("forged-evidence-accepted", spec),
    oracle: (result, spec, code) => EVIDENCE_ORACLES["forged-evidence-accepted"](result, buildEvidenceSpec(spec), code),
  },
  "forged-handover-accepted": {
    parse: buildHandoverCase,
    evaluate: handoverMutantResult,
    oracle: HANDOVER_ORACLE,
  },
  "irrelevant-evidence-accepted": {
    parse: buildEvidenceSpec,
    evaluate: (spec) => evidenceMutantResult("irrelevant-evidence-accepted", spec),
    oracle: (result, spec, code) => EVIDENCE_ORACLES["irrelevant-evidence-accepted"](result, buildEvidenceSpec(spec), code),
  },
  "unknown-evidence-accepted": {
    parse: buildEvidenceSpec,
    evaluate: (spec) => evidenceMutantResult("unknown-evidence-accepted", spec),
    oracle: (result, spec, code) => EVIDENCE_ORACLES["unknown-evidence-accepted"](result, buildEvidenceSpec(spec), code),
  },
  "wrong-canonical-permutation": {
    parse: buildCanonicalCase,
    evaluate: canonicalMutantResult,
    oracle: CANONICAL_ORACLE,
  },
  "false-recovery-claim": {
    parse: buildRecoveryCase,
    evaluate: recoveryMutantResult,
    oracle: RECOVERY_ORACLE,
  },
  "false-restoration-claim": {
    parse: buildRollbackInputs,
    evaluate: rollbackMutantResult,
    oracle: ROLLBACK_ORACLE,
  },
  "unmanaged-overwrite": {
    parse: buildApplyCase,
    evaluate: (spec) => activationApplyMutantResult("unmanaged-overwrite", spec),
    oracle: unmanagedOracle,
  },
  "journal-lock-ownership-unknown": {
    parse: buildLockCase,
    evaluate: lockMutantResult,
    oracle: lockOracle,
  },
  "profile-visibility-policy-override": {
    parse: buildProfileCase,
    evaluate: profileVisibilityMutantResult,
    oracle: profileVisibilityOracle,
  },
  "store-idempotence-conflict": {
    parse: buildPublicationCase,
    evaluate: (spec) => publicationMutantResult("store-idempotence-conflict", spec),
    oracle: (result, spec, code) => publicationOracle(result, spec, code, "idempotent"),
  },
  "store-same-id-conflict-accepted": {
    parse: buildPublicationCase,
    evaluate: (spec) => publicationMutantResult("store-same-id-conflict-accepted", spec),
    oracle: (result, spec, code) => publicationOracle(result, spec, code, "content-conflict"),
  },
  "store-corrupt-accepted": {
    parse: buildRecordCase,
    evaluate: recordMutantResult,
    oracle: recordOracle,
  },
  "store-digest-mismatch-accepted": {
    parse: buildRecordCase,
    evaluate: recordMutantResult,
    oracle: recordOracle,
  },
  "store-missing-accepted": {
    parse: buildRecordCase,
    evaluate: recordMutantResult,
    oracle: recordOracle,
  },
  "store-truncated-accepted": {
    parse: buildListCase,
    evaluate: listMutantResult,
    oracle: listOracle,
  },
  "archive-tamper-accepted": {
    parse: buildArchiveCase,
    evaluate: archiveMutantResult,
    oracle: archiveOracle,
  },
}

function evaluateMutantCase(id, caseData) {
  const adapter = ADAPTERS[id]
  if (!adapter) return { production: { invalidCase: true }, mutant: { invalidCase: true } }
  const parsed = adapter.parse(caseData)
  if (!parsed) return { production: { invalidCase: true }, mutant: { invalidCase: true } }
  return adapter.evaluate(parsed)
}

function oracleFor(id, result, caseData, expectedCode) {
  const adapter = ADAPTERS[id]
  if (!adapter) return { ok: false, code: "invalid-case" }
  return adapter.oracle(result, caseData, expectedCode)
}

function isDetected(id, caseData, expectedCode) {
  const { production, mutant } = evaluateMutantCase(id, caseData)
  const productionOracle = oracleFor(id, production, caseData, expectedCode)
  const mutantOracle = oracleFor(id, mutant, caseData, expectedCode)
  return productionOracle.ok === true && mutantOracle.ok === false && mutantOracle.code === expectedCode
}

// Deterministic single-deletion (ddmin-like) minimizer: tries every object key
// and array element deletion in stable order and keeps the first deletion that
// still detects the seeded mutant, until a fixpoint is reached.
function* deletionCandidates(value, path = []) {
  if (Array.isArray(value)) {
    for (let index = 0; index < value.length; index += 1) {
      yield { path: [...path, index], kind: "array", index }
    }
    for (let index = 0; index < value.length; index += 1) {
      for (const nested of deletionCandidates(value[index], [...path, index])) {
        yield nested
      }
    }
    return
  }
  if (isRecord(value)) {
    for (const key of Object.keys(value).sort()) {
      yield { path: [...path, key], kind: "object", key }
    }
    for (const key of Object.keys(value).sort()) {
      for (const nested of deletionCandidates(value[key], [...path, key])) {
        yield nested
      }
    }
  }
}

function applyDeletion(root, candidate) {
  const next = clone(root)
  let parent = next
  for (let index = 0; index < candidate.path.length - 1; index += 1) {
    parent = parent[candidate.path[index]]
    if (!parent || typeof parent !== "object") return null
  }
  const last = candidate.path[candidate.path.length - 1]
  if (candidate.kind === "array" && Array.isArray(parent)) {
    parent.splice(last, 1)
    return next
  }
  if (candidate.kind === "object" && isRecord(parent)) {
    delete parent[last]
    return next
  }
  return null
}

function minimizeCase(id, caseData, expectedCode) {
  let best = clone(caseData)
  let changed = true
  let iterations = 0
  while (changed && iterations < 500) {
    changed = false
    iterations += 1
    for (const candidate of deletionCandidates(best)) {
      const next = applyDeletion(best, candidate)
      if (!next) continue
      if (isDetected(id, next, expectedCode)) {
        best = next
        changed = true
        break
      }
    }
  }
  return best
}

// --- tests ----------------------------------------------------------------

test("frozen property baseline fixture schema, hash, metadata and scope are exact", () => {
  assert.match(FROZEN_FIXTURE_SHA256, /^[0-9a-f]{64}$/)
  assert.equal(
    sha256(readFileSync(FIXTURE_PATH)),
    FROZEN_FIXTURE_SHA256,
    "property-baseline-v1.json must match the frozen SHA-256",
  )
  assert.equal(FIXTURE.schema, "property-baseline-v1")
  assert.equal(FIXTURE.version, 1)
  assert.doesNotMatch(FIXTURE_TEXT, /(?:\/tmp|\/private\/var|BEGIN [A-Z ]*PRIVATE KEY|api[_-]?key\s*[:=])/i)
  assert.doesNotMatch(FIXTURE_TEXT, /\b\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, "no timestamps in the frozen fixture")

  const tooling = FIXTURE.tooling
  assert.equal(tooling.name, "fast-check")
  assert.equal(tooling.version, "5.0.1")
  assert.equal(tooling.devOnly, true)
  assert.equal(tooling.runtime, "excluded")
  assert.equal(tooling.archive, "excluded")
  assert.equal(tooling.license, "MIT")
  assert.equal(tooling.engines, ">=22.12.0")
  assert.equal(tooling.resolved, "https://registry.npmjs.org/fast-check/-/fast-check-5.0.1.tgz")
  assert.match(tooling.integrity, /^sha512-[A-Za-z0-9+/=]+$/)
  assert.equal(tooling.closure.length, 2)
  assert.deepEqual(
    tooling.closure.map((item) => `${item.name}@${item.version}`).sort(),
    ["fast-check@5.0.1", "pure-rand@8.4.2"],
  )
  for (const entry of tooling.closure) {
    assert.equal(entry.dev, true)
    assert.equal(entry.license, "MIT")
    assert.match(entry.integrity, /^sha512-[A-Za-z0-9+/=]+$/)
    assert.match(entry.resolved, /^https:\/\/registry\.npmjs\.org\//)
  }
  assert.match(tooling.policy, /dev-only/)
  assert.match(tooling.policy, /no scanner, SBOM, advisory-clean, PKI/)
  assert.match(tooling.policy, /Stryker is evaluation-only in SPEC-0206/)
  assert.equal(tooling.adr, "docs/decisions/ADR-0012-dev-only-property-and-mutation-testing-tooling.md")
  assert.equal(existsSync(join(REPO, tooling.adr)), true)

  const decisions = readFileSync(join(REPO, "docs/decisions/README.md"), "utf8")
  assert.match(decisions, /ADR-0012-dev-only-property-and-mutation-testing-tooling\.md/)
  const adr = readFileSync(join(REPO, tooling.adr), "utf8")
  assert.match(adr, /Status:\*\* Accepted/)
  assert.match(adr, /Authority:\*\* human/)
  assert.match(adr, /fast-check@5\.0\.1/)
  assert.match(adr, /Stryker/)
  assert.match(adr, /evaluation-only in `?SPEC-0206/)
  assert.match(adr, /no automatic adoption/i)

  const dev = FIXTURE.determinism
  assert.equal(dev.deepEnvVar, "PERITIA_PROPERTY_DEEP")
  assert.equal(dev.deepEnvValue, "1")
  assert.ok(Number.isInteger(dev.defaultNumRuns) && dev.defaultNumRuns > 0)
  assert.ok(dev.deepNumRuns > dev.defaultNumRuns)
  assert.ok(dev.defaultBudgetMs > 0 && dev.deepBudgetMs >= dev.defaultBudgetMs)
  assert.ok(Number.isInteger(dev.shrinkControl.seed))

  const expectedInvariants = [
    "evidence-gate-soundness",
    "evidence-gate-monotonic",
    "canonical-permutation-stability",
    "activation-unmanaged-overwrite",
    "activation-recovery-rollback",
    "activation-lock-ownership",
    "activation-profile-visibility-policy",
    "evidence-store-publication",
    "evidence-store-record",
    "release-archive-tamper",
  ]
  assert.deepEqual(FIXTURE.invariants.map((item) => item.id).sort(), expectedInvariants.sort())
  const seeds = new Set()
  for (const invariant of FIXTURE.invariants) {
    assert.ok(Number.isInteger(invariant.seed) && invariant.seed > 0, invariant.id)
    assert.equal(seeds.has(invariant.seed), false, `duplicate seed for ${invariant.id}`)
    seeds.add(invariant.seed)
    assert.ok(invariant.defaultRuns > 0 && invariant.deepRuns >= invariant.defaultRuns, invariant.id)
    assert.ok(invariant.behaviour.length > 20 && invariant.oracle.length > 10, invariant.id)
    const target = FIXTURE.targets.find((item) => item.id === invariant.target)
    assert.ok(target, `unknown target ${invariant.target}`)
    assert.ok(target.modules.length > 0)
  }
  for (const target of FIXTURE.targets) {
    for (const modulePath of target.modules) {
      assert.equal(existsSync(join(REPO, modulePath)), true, `${target.id}: ${modulePath}`)
    }
  }

  const expectedMutantIds = [
    "reversed-authorization",
    "omitted-required-evidence",
    "omitted-required-check",
    "stale-evidence-accepted",
    "forged-evidence-accepted",
    "forged-handover-accepted",
    "irrelevant-evidence-accepted",
    "unknown-evidence-accepted",
    "wrong-canonical-permutation",
    "false-recovery-claim",
    "false-restoration-claim",
    "unmanaged-overwrite",
    "journal-lock-ownership-unknown",
    "profile-visibility-policy-override",
    "store-idempotence-conflict",
    "store-same-id-conflict-accepted",
    "store-corrupt-accepted",
    "store-digest-mismatch-accepted",
    "store-missing-accepted",
    "store-truncated-accepted",
    "archive-tamper-accepted",
  ]
  assert.deepEqual(FIXTURE.mutants.map((item) => item.id).sort(), expectedMutantIds.sort())
  for (const mutant of FIXTURE.mutants) {
    assert.ok(ADAPTERS[mutant.id], `missing adapter for ${mutant.id}`)
    assert.ok(mutant.defect.length > 10 && mutant.oracle.length > 10, mutant.id)
    assert.ok(mutant.case && isRecord(mutant.case), mutant.id)
    assert.equal(mutant.expected.mutant, "rejected", mutant.id)
    assert.ok(typeof mutant.expected.oracleCode === "string" && mutant.expected.oracleCode.length > 0, mutant.id)
    assert.ok(mutant.expected.minimized && isRecord(mutant.expected.minimized), mutant.id)
    assert.ok(
      JSON.stringify(mutant.expected.minimized).length < JSON.stringify(mutant.case).length,
      `${mutant.id}: frozen minimized case must be smaller than the seeded case`,
    )
    assert.equal(isDetected(mutant.id, mutant.case, mutant.expected.oracleCode), true, mutant.id)
  }

  const propertySource = readFileSync(join(HERE, "property-invariants.test.mjs"), "utf8")
  for (const invariant of FIXTURE.invariants) {
    assert.ok(propertySource.includes(invariant.id), `property-invariants.test.mjs must cover ${invariant.id}`)
  }
  assert.ok(propertySource.includes(dev.deepEnvVar))
})

test("package, lockfile and check catalog record exact dev-only fast-check 5.0.1 closure", () => {
  const pkg = JSON.parse(readFileSync(join(REPO, "package.json"), "utf8"))
  const lock = JSON.parse(readFileSync(join(REPO, "package-lock.json"), "utf8"))
  assert.deepEqual(pkg.dependencies, { commander: "15.1.0" })
  assert.equal(pkg.devDependencies["fast-check"], "5.0.1")
  assert.equal(pkg.devDependencies["pure-rand"], undefined)
  assert.equal(pkg.devDependencies.oxlint, "1.98.0")
  assert.equal(pkg.devDependencies["oxlint-tsgolint"], "7.1.2000")
  assert.equal(pkg.scripts["lint:code"], "node scripts/check-code-lint.mjs")
  assert.deepEqual(Object.keys(pkg.scripts).sort(), [
    "boundaries",
    "check:catalog",
    "docs:check",
    "lint",
    "lint:code",
    "release:check",
    "security:deps",
    "selftest",
    "typecheck",
  ])
  const workflow = readFileSync(join(REPO, ".github/workflows/skills.yml"), "utf8")
  assert.doesNotMatch(workflow, /fast-check|pure-rand|PERITIA_PROPERTY_DEEP|Stryker/i)

  const root = lock.packages[""]
  assert.deepEqual(root.dependencies, { commander: "15.1.0" })
  assert.equal(root.devDependencies["fast-check"], "5.0.1")
  for (const entry of FIXTURE.tooling.closure) {
    const locked = lock.packages[`node_modules/${entry.name}`]
    assert.ok(locked, `lock missing ${entry.name}`)
    assert.equal(locked.version, entry.version)
    assert.equal(locked.dev, true, `${entry.name} must stay dev-only`)
    assert.equal(locked.license, entry.license)
    assert.equal(locked.resolved, entry.resolved)
    assert.equal(locked.integrity, entry.integrity)
    if (entry.engines !== undefined) assert.equal(locked.engines?.node, entry.engines)
  }
  const fastCheck = lock.packages["node_modules/fast-check"]
  assert.deepEqual(fastCheck.dependencies, { "pure-rand": "^8.0.0" })
  const pureRand = lock.packages["node_modules/pure-rand"]
  assert.equal(pureRand.dev, true)
  assert.equal(FIXTURE.tooling.closure.find((entry) => entry.name === "pure-rand").integrity, pureRand.integrity)
  const installedFastCheck = JSON.parse(
    readFileSync(join(REPO, "node_modules/fast-check/package.json"), "utf8"),
  )
  assert.equal(installedFastCheck.version, "5.0.1")
  assert.equal(installedFastCheck.license, "MIT")
  assert.equal(installedFastCheck.engines.node, ">=22.12.0")
  assert.equal(installedFastCheck.dependencies["pure-rand"], "^8.0.0")
  const installedPureRand = JSON.parse(
    readFileSync(join(REPO, "node_modules/pure-rand/package.json"), "utf8"),
  )
  assert.equal(installedPureRand.version, "8.4.2")
  assert.equal(installedPureRand.license, "MIT")

  const catalog = readFileSync(join(REPO, "scripts/lib/check-catalog.mjs"), "utf8")
  assert.equal(pkg.scripts["security:deps"], "node scripts/check-dependency-baseline.mjs")
  assert.match(catalog, /"fast-check": "5\.0\.1"/)
  assert.match(catalog, /"lint:code": \[\{ entry: "code-lint" \}\]/)
  assert.match(catalog, /"security:deps": \[\{ entry: "dependency-baseline" \}\]/)
  assert.match(catalog, /oxlint: "1\.98\.0"/)
  assert.match(catalog, /"oxlint-tsgolint": "7\.1\.2000"/)
  const fixtureFiles = readdirSync(join(HERE, "fixtures")).sort()
  assert.ok(fixtureFiles.includes("property-baseline-v1.json"))
})

test("every seeded mutant case is detected, minimized deterministically and replayable", () => {
  const summary = []
  for (const mutant of FIXTURE.mutants) {
    const { production, mutant: mutantResult } = evaluateMutantCase(mutant.id, mutant.case)
    const productionOracle = oracleFor(mutant.id, production, mutant.case, mutant.expected.oracleCode)
    assert.equal(productionOracle.ok, true, `${mutant.id}: production must satisfy the independent oracle`)
    const mutantOracle = oracleFor(mutant.id, mutantResult, mutant.case, mutant.expected.oracleCode)
    assert.equal(mutantOracle.ok, false, `${mutant.id}: seeded mutant must be rejected`)
    assert.equal(mutantOracle.code, mutant.expected.oracleCode, mutant.id)

    const first = minimizeCase(mutant.id, mutant.case, mutant.expected.oracleCode)
    const second = minimizeCase(mutant.id, mutant.case, mutant.expected.oracleCode)
    assert.deepEqual(first, second, `${mutant.id}: minimization must be deterministic`)
    assert.deepEqual(
      first,
      mutant.expected.minimized,
      `${mutant.id}: frozen minimized case mismatch (actual ${JSON.stringify(first)})`,
    )
    assert.equal(
      isDetected(mutant.id, first, mutant.expected.oracleCode),
      true,
      `${mutant.id}: minimized case must still detect the defect`,
    )
    assert.ok(
      JSON.stringify(first).length < JSON.stringify(mutant.case).length,
      `${mutant.id}: minimized case must shrink the seeded case`,
    )
    summary.push({
      id: mutant.id,
      category: mutant.category,
      detected: true,
      minimizedBytes: JSON.stringify(first).length,
      originalBytes: JSON.stringify(mutant.case).length,
    })
  }
  assert.equal(summary.length, FIXTURE.mutants.length)
  assert.ok(summary.every((item) => item.detected === true))
})
