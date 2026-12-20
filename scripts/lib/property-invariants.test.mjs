// property-invariants.test.mjs — deterministic bounded fast-check properties
// over the pure activation/evidence/assurance modules (SPEC-0203).
//
// Model-free: every property uses a fixed seed and bounded sample budget from
// scripts/lib/fixtures/property-baseline-v1.json, an explicit independent
// oracle and non-vacuity counters. `PERITIA_PROPERTY_DEEP=1` opts into the
// deeper sample budget; no package script, CI job or network/model draw is
// added. Failures record the fast-check seed/path/counterexample; the control
// test proves shrinking and replay against the real gate with a seeded mutant.

import test from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { performance } from "node:perf_hooks"
import * as fc from "fast-check"
import { canonical } from "../../src/capabilities/evidence/contract.ts"
import { evaluateGate } from "../../src/capabilities/evidence/eligibility.ts"
import { digestOf, evaluateReviewGate, findingsDigest, packetDigest } from "../../src/capabilities/evidence/review-gate.ts"
import {
  classifyListBound,
  classifyStoredRecord,
  decidePublication,
} from "../../src/capabilities/evidence/store.ts"
import {
  buildActivationLockOwner,
  buildFailedActivationReceipt,
  classifyActivationRecovery,
  evaluateActivationApply,
  parseActivationLockOwner,
  parseActivationReceipt,
  planActivationRollback,
  verifyActivationLockClaim,
} from "../../src/capabilities/profiles/activation.ts"
import { sealReceipt } from "../../src/capabilities/profiles/activation/contracts/receipt.ts"
import { resolveCapabilityProfile } from "../../src/capabilities/profiles/resolver.ts"
import {
  ArchiveError,
  buildReleaseArchive,
  encodeArchive,
  formatChecksumText,
  sha256Hex,
  verifyArchiveBytes,
} from "./release-archive.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(HERE, "../..")
const FIXTURE = JSON.parse(
  readFileSync(join(HERE, "fixtures", "property-baseline-v1.json"), "utf8"),
)
const INVARIANTS = new Map(FIXTURE.invariants.map((item) => [item.id, item]))
const DEEP_ENV = FIXTURE.determinism.deepEnvVar
const DEEP_VALUE = FIXTURE.determinism.deepEnvValue
const FIXED_CREATED_AT = "2026-12-18T00:00:00.000Z"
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
const DECISION_RANK = { deny: 0, incomplete: 1, requires_approval: 2, allow: 3 }

const clone = (value) => JSON.parse(JSON.stringify(value))
const isRecord = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value)

function resolveRunBudget(env = process.env) {
  const deep = env[DEEP_ENV] === DEEP_VALUE
  return {
    deep,
    defaultBudgetMs: FIXTURE.determinism.defaultBudgetMs,
    budgetMs: deep ? FIXTURE.determinism.deepBudgetMs : FIXTURE.determinism.defaultBudgetMs,
  }
}

function entryFor(id) {
  const entry = INVARIANTS.get(id)
  assert.ok(entry, `fixture invariant missing: ${id}`)
  return entry
}

async function runInvariant(id, arbitrary, predicate, examples, checkSeen) {
  const entry = entryFor(id)
  const { deep, budgetMs } = resolveRunBudget()
  const numRuns = deep ? entry.deepRuns : entry.defaultRuns
  const started = performance.now()
  try {
    await fc.assert(fc.property(arbitrary, predicate), {
      seed: entry.seed,
      numRuns,
      examples: (examples ?? []).map((value) => [value]),
    })
  } catch (error) {
    assert.fail(
      `property ${id} failed (seed=${entry.seed}, numRuns=${numRuns}, deep=${deep}): ${error?.message ?? error}`,
    )
  }
  const elapsed = performance.now() - started
  assert.ok(
    elapsed < budgetMs,
    `${id}: elapsed ${elapsed.toFixed(1)}ms exceeds ${deep ? "deep" : "default"} budget ${budgetMs}ms`,
  )
  if (checkSeen) checkSeen()
  return { id, seed: entry.seed, numRuns, deep, elapsed }
}

function skillMetadata(id) {
  return { id, path: `/repo/skills/${id}`, version: null, digest: null, dependencies: [] }
}

// --- evidence gate helpers -------------------------------------------------

function buildEvidenceReceipt(spec, results = spec.results) {
  return {
    schema_version: "1.0.0",
    id: "receipt-1",
    created_at: "2026-12-16T00:00:00.000Z",
    producer: { name: PRODUCER.name, version: PRODUCER.version },
    subject: {
      repo: "ricardowendell/peritia",
      base: null,
      tree: spec.subject === "stale" ? DIGESTS.subjectStale : DIGESTS.subjectMatch,
    },
    inputs:
      spec.inputs === "missing"
        ? []
        : [
            {
              ref: "input-a",
              digest: spec.inputs === "mismatch" ? DIGESTS.inputMismatch : DIGESTS.inputMatch,
            },
          ],
    policy_digest: spec.policy === "mismatch" ? DIGESTS.policyMismatch : DIGESTS.policyMatch,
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

function gateArgs(spec, receipts = [buildEvidenceReceipt(spec)]) {
  return {
    receipts,
    requiredPredicates: spec.required,
    trustedProducers: spec.trusted ? [PRODUCER_KEY] : [],
    subject: DIGESTS.subjectMatch,
    policyDigest: DIGESTS.policyMatch,
    inputs: [{ ref: "input-a", digest: DIGESTS.inputMatch }],
    approvalRequired: spec.approvalRequired === true,
    approved: spec.approved === true,
  }
}

function referenceGateDecision(spec) {
  const resultIds = spec.results.map((entry) => entry.id)
  const structural = new Set(resultIds).size === resultIds.length
  const bound =
    spec.trusted === true &&
    spec.subject === "match" &&
    spec.policy === "match" &&
    spec.inputs === "match" &&
    structural
  const reasons = new Set()
  let failed = false
  let incomplete = false
  const approvalNeeded = spec.approvalRequired === true
  const predicates = new Map()
  if (!bound) {
    reasons.add("invalid_evidence")
    incomplete = true
  } else {
    for (const result of spec.results) {
      if (!predicates.has(result.id)) predicates.set(result.id, result.outcome)
    }
  }
  for (const requiredId of spec.required) {
    if (!bound || !predicates.has(requiredId)) {
      reasons.add("missing_required_predicate")
      incomplete = true
      continue
    }
    const outcome = predicates.get(requiredId)
    if (outcome === "pass") continue
    if (outcome === "fail") {
      reasons.add("required_predicate_failed")
      failed = true
    } else {
      reasons.add(`${outcome}_required_predicate`)
      incomplete = true
    }
  }
  const decision = failed
    ? "deny"
    : incomplete
      ? "incomplete"
      : approvalNeeded && spec.approved !== true
        ? "requires_approval"
        : "allow"
  return { decision, reasons: [...reasons], bound, failed, incomplete }
}

const evidenceSpecArb = fc.record({
  required: fc.uniqueArray(fc.constantFrom("alpha", "beta", "gamma"), { minLength: 1, maxLength: 3 }),
  trusted: fc.boolean(),
  subject: fc.constantFrom("match", "stale"),
  policy: fc.constantFrom("match", "mismatch"),
  inputs: fc.constantFrom("match", "missing", "mismatch"),
  results: fc.array(
    fc.record({
      id: fc.constantFrom("alpha", "beta", "gamma"),
      outcome: fc.constantFrom(...OUTCOMES),
    }),
    { maxLength: 4 },
  ),
  approvalRequired: fc.boolean(),
  approved: fc.boolean(),
})

function validEvidenceExample(results, overrides = {}) {
  return {
    required: ["alpha"],
    trusted: true,
    subject: "match",
    policy: "match",
    inputs: "match",
    results,
    approvalRequired: false,
    approved: false,
    ...overrides,
  }
}

// --- review gate helper ----------------------------------------------------

let cachedHealthy = null
function healthyReview() {
  if (!cachedHealthy) {
    cachedHealthy = JSON.parse(
      readFileSync(join(REPO, "contracts/review/fixtures/healthy-diff.json"), "utf8"),
    )
  }
  return clone(cachedHealthy)
}

function reviewWithBlockingFinding(line) {
  const data = healthyReview()
  data.findings.findings = [
    {
      id: "F-blocking",
      severity: "blocking",
      criterion_refs: ["AC-1"],
      file: "scripts/lib/review-gate.mjs",
      line,
      evidence_refs: ["lint"],
      expected: "clean",
      observed: "blocking finding",
      action: "fix it",
    },
  ]
  data.findings.findings_digest = findingsDigest(data.findings)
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

function reviewWithoutRequiredResult() {
  const data = healthyReview()
  data.packet.evidence[0].results = data.packet.evidence[0].results.filter(
    (result) => result.id !== "unit-tests",
  )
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

// --- canonical helpers -----------------------------------------------------

function independentCanonical(value) {
  if (value === null || value === undefined) return "null"
  if (typeof value !== "object") return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(independentCanonical).join(",")}]`
  return `{${Object.keys(value)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${independentCanonical(value[key])}`)
    .join(",")}}`
}

const jsonValueArb = fc.letrec((tie) => ({
  scalar: fc.oneof(
    fc.integer({ min: -5, max: 5 }),
    fc.boolean(),
    fc.constant(null),
    fc.string({ maxLength: 4 }),
  ),
  array: fc.array(tie("value"), { maxLength: 2 }),
  object: fc.dictionary(fc.string({ minLength: 1, maxLength: 3 }), tie("value"), { maxKeys: 2 }),
  value: fc.oneof(tie("scalar"), tie("array"), tie("object")),
})).value

const permutationCaseArb = fc
  .uniqueArray(fc.constantFrom("a", "b", "c", "d", "e"), { minLength: 1, maxLength: 5 })
  .chain((keys) =>
    fc
      .tuple(...keys.map(() => jsonValueArb))
      .chain((values) =>
        fc.shuffledSubarray(keys, { minLength: keys.length, maxLength: keys.length }).map((order) => ({
          original: Object.fromEntries(keys.map((key, index) => [key, values[index]])),
          permuted: Object.fromEntries(order.map((key) => [key, values[keys.indexOf(key)]])),
        })),
      ),
  )

// --- activation facts helpers ----------------------------------------------

function applyFacts(profile, skillIds, observedTargets) {
  return {
    profile,
    skills: skillIds.map(skillMetadata),
    capabilities: {},
    identity: {},
    observed: { targets: observedTargets },
    hosts: null,
  }
}

function applyFor(profile, skillIds, observedTargets) {
  const facts = applyFacts(profile, skillIds, observedTargets)
  const resolution = resolveCapabilityProfile(facts)
  return evaluateActivationApply({
    facts,
    approval: { planDigest: resolution.digest, yes: true },
    createdAt: FIXED_CREATED_AT,
    prior: { receipt: null, backup: null },
  })
}

const alphaProfile = { version: 1, enabled: ["alpha"] }
const alphaTarget = ".opencode/skills/alpha"
const alphaSource = "/repo/skills/alpha"

const observationArb = fc.oneof(
  fc.constant({ kind: "missing" }),
  fc.record({
    kind: fc.constant("directory"),
    skillId: fc.constantFrom("alpha", "beta", null),
    unmanaged: fc.boolean(),
  }),
  fc.record({ kind: fc.constant("file"), unmanaged: fc.boolean() }),
  fc.record({
    kind: fc.constant("symlink"),
    target: fc.constantFrom(alphaSource, "/repo/skills/beta", null),
    skillId: fc.constantFrom("alpha", "beta", null),
    managed: fc.boolean(),
    dangling: fc.boolean(),
  }),
  fc.record({ kind: fc.constant("unknown"), reason: fc.constant("fixture-unknown") }),
)

function observationIsMissing(observation) {
  return observation.kind === "missing"
}

// --- recovery / rollback helpers ------------------------------------------

const recoveryExpectedArb = fc.oneof(
  fc.constant({ kind: "absent" }),
  fc.record({
    kind: fc.constant("symlink"),
    target: fc.constantFrom("/repo/skills/alpha", "/repo/skills/beta", null),
  }),
  fc.constant({ kind: "unsupported", reason: "preimage not restorable" }),
)

const recoveryObservedArb = fc.oneof(
  fc.constant({ kind: "absent" }),
  fc.record({
    kind: fc.constant("symlink"),
    target: fc.constantFrom("/repo/skills/alpha", "/repo/skills/beta", null),
  }),
  fc.constant({ kind: "file" }),
  fc.constant({ kind: "directory" }),
  fc.constant({ kind: "other" }),
  fc.record({ kind: fc.constant("unreadable"), error: fc.constantFrom("EACCES", "EIO") }),
)

function expectedRecoveryOutcome(expectedState, targets) {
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
  const records = targets
    .map((item) => {
      const error = item.observed.kind === "unreadable" ? item.observed.error : null
      return {
        target: item.target,
        verified: matches(item.expected, item.observed) && error === null,
      }
    })
    .sort((a, b) => (a.target < b.target ? -1 : a.target > b.target ? 1 : 0))
  const affectedTargets = records.filter((item) => !item.verified).map((item) => item.target)
  return {
    outcome: records.length > 0 && affectedTargets.length === 0 ? "verified" : "recovery-required",
    verified: records.length > 0 && affectedTargets.length === 0,
    affectedTargets,
  }
}

const recoveryArb = fc.record({
  expectedState: fc.constantFrom("preimage", "applied-postimage"),
  targets: fc.array(
    fc.record({
      target: fc.constantFrom("t-a", "t-b", "t-c"),
      expected: recoveryExpectedArb,
      observed: recoveryObservedArb,
    }),
    { minLength: 1, maxLength: 3 },
  ),
})

let cachedRollback = null
function rollbackBase() {
  if (cachedRollback) return cachedRollback
  const decision = applyFor(alphaProfile, ["alpha"], {})
  assert.equal(decision.decision, "apply")
  assert.ok(decision.transaction)
  cachedRollback = { backup: decision.transaction.backup, receipt: decision.transaction.receipt }
  return cachedRollback
}

const rollbackObservedArb = fc.oneof(
  fc.constant({
    kind: "symlink",
    target: alphaSource,
    skillId: "alpha",
    managed: true,
    dangling: false,
  }),
  fc.record({
    kind: fc.constant("symlink"),
    target: fc.constantFrom(alphaSource, "/repo/skills/beta", null),
    skillId: fc.constantFrom("alpha", "beta", null),
    managed: fc.boolean(),
    dangling: fc.boolean(),
  }),
  fc.constant({ kind: "missing" }),
  fc.constant({ kind: "directory", skillId: "alpha", unmanaged: true }),
  fc.constant({ kind: "file", unmanaged: true }),
  fc.record({ kind: fc.constant("unknown"), reason: fc.constant("fixture-unknown") }),
)

function rollbackObservedMatches(observation) {
  return (
    observation.kind === "symlink" &&
    observation.target === alphaSource &&
    observation.skillId === "alpha" &&
    observation.managed === true &&
    observation.dangling === false
  )
}

// --- store helpers ---------------------------------------------------------

const digestLabelArb = fc.constantFrom("d1", "d2", "invalid")
function digestFromLabel(label) {
  return DIGESTS[label]
}
const publicationPathArb = fc.constantFrom(
  ".peritia/evidence/runs/run-1/artifacts/a.json",
  ".peritia/profile.json",
  "../outside.json",
)
const publicationTargetArb = fc.constantFrom(
  "missing",
  "regular-file",
  "symlink",
  "directory",
  "other",
  "unknown",
)
const publicationArb = fc.record({
  path: publicationPathArb,
  target: publicationTargetArb,
  incomingExact: digestLabelArb,
  incomingCanonical: digestLabelArb,
  existingExact: digestLabelArb,
  existingCanonical: digestLabelArb,
})

function expectedPublicationDecision(spec) {
  const validPath = /^\.peritia\/evidence\/runs\/[A-Za-z0-9][A-Za-z0-9._-]*\/artifacts\/[A-Za-z0-9._-]+\.json$/.test(
    spec.path,
  )
  if (!validPath) {
    if (spec.path.includes("..") || spec.path.startsWith("/")) {
      return { ok: false, reason: "invalid-path" }
    }
    return { ok: false, reason: "unmanaged-target" }
  }
  const incomingExact = digestFromLabel(spec.incomingExact)
  const incomingCanonical = digestFromLabel(spec.incomingCanonical)
  if (
    !/^sha256:[a-f0-9]{64}$/.test(incomingExact ?? "") ||
    !/^sha256:[a-f0-9]{64}$/.test(incomingCanonical ?? "")
  ) {
    return { ok: false, reason: "invalid-digest" }
  }
  if (spec.target === "missing") return { ok: true, action: "create" }
  if (spec.target === "unknown") return { ok: false, reason: "target-state-invalid" }
  if (spec.target === "symlink") return { ok: false, reason: "symlink-target" }
  if (spec.target === "directory") return { ok: false, reason: "directory-target" }
  if (spec.target === "other") return { ok: false, reason: "non-regular-target" }
  const existingExact = digestFromLabel(spec.existingExact)
  const existingCanonical = digestFromLabel(spec.existingCanonical)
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

const storedRecordArb = fc.record({
  branch: fc.constant("record"),
  present: fc.boolean(),
  regularFile: fc.boolean(),
  readable: fc.boolean(),
  parsed: fc.boolean(),
  checkSize: fc.boolean(),
  byteLength: fc.integer({ min: 0, max: 10 }),
  maxBytes: fc.integer({ min: 0, max: 10 }),
  checkDigests: fc.boolean(),
  declared: digestLabelArb,
  actual: digestLabelArb,
})

const listBoundArb = fc.record({
  branch: fc.constant("list"),
  total: fc.integer({ min: 0, max: 8 }),
  limit: fc.integer({ min: 1, max: 8 }),
})

const storeRecordCaseArb = fc.oneof(storedRecordArb, listBoundArb)

function storedRecordInput(spec) {
  const input = {
    present: spec.present,
    regularFile: spec.regularFile,
    readable: spec.readable,
    parsed: spec.parsed,
  }
  if (spec.checkSize) {
    input.byteLength = spec.byteLength
    input.maxBytes = spec.maxBytes
  }
  if (spec.checkDigests) {
    input.declaredExactBytesDigest = digestFromLabel(spec.declared)
    input.actualExactBytesDigest = digestFromLabel(spec.actual)
  }
  return input
}

function expectedStoredRecord(spec) {
  if (spec.present === false) return { ok: false, reason: "missing", marker: "missing" }
  if (spec.regularFile === false) return { ok: false, reason: "unsafe-path", marker: "unsafe-path" }
  if (spec.readable === false) return { ok: false, reason: "unreadable", marker: "unreadable" }
  if (spec.checkSize) {
    if (spec.maxBytes < 1) return { ok: false, reason: "invalid-input", marker: "invalid-input" }
    if (spec.byteLength > spec.maxBytes) {
      return { ok: false, reason: "size-exceeded", marker: "size-exceeded" }
    }
  }
  if (spec.parsed === false) return { ok: false, reason: "corrupt", marker: "corrupt" }
  if (spec.checkDigests) {
    const declared = digestFromLabel(spec.declared)
    const actual = digestFromLabel(spec.actual)
    if (
      !/^sha256:[a-f0-9]{64}$/.test(declared ?? "") ||
      !/^sha256:[a-f0-9]{64}$/.test(actual ?? "")
    ) {
      return { ok: false, reason: "corrupt", marker: "corrupt" }
    }
    if (declared !== actual) return { ok: false, reason: "digest-mismatch", marker: "corrupt" }
  }
  return { ok: true }
}

// --- lock helpers ----------------------------------------------------------

const lockCaseArb = fc.record({
  expectedToken: fc.constantFrom("token-alpha", "token-beta"),
  ownerToken: fc.constantFrom("token-alpha", "token-beta"),
  ownerHost: fc.constantFrom(null, "host-a", "host-b"),
  currentHost: fc.constantFrom(null, "host-a", "host-b"),
  liveness: fc.constantFrom("alive", "dead", "unknown"),
  livenessError: fc.constantFrom(null, "", "EPERM"),
  claimedState: fc.constantFrom("present", "absent"),
})

// --- profile visibility helpers -------------------------------------------

const profileCaseArb = fc
  .uniqueArray(fc.constantFrom("alpha", "beta", "gamma"), { minLength: 1, maxLength: 3 })
  .chain((skills) =>
    fc
      .tuple(
        fc.tuple(...skills.map(() => fc.constantFrom("enabled", "disabled", "manual", "none"))),
        fc.array(
          fc.tuple(fc.constantFrom(...skills), fc.constantFrom(null, "verify", "docs")),
          { minLength: 1, maxLength: 3 },
        ),
        fc.constantFrom("none", "installed-first"),
      )
      .map(([modes, requiredEntries, observedMode]) => ({
        profile: {
          version: 1,
          enabled: skills.filter((_, index) => modes[index] === "enabled"),
          disabled: skills.filter((_, index) => modes[index] === "disabled"),
          manual: skills.filter((_, index) => modes[index] === "manual"),
          required: requiredEntries.map(([skill, gate]) =>
            gate === null ? skill : { skill, gate },
          ),
        },
        skills,
        observed:
          observedMode === "installed-first"
            ? {
                [`.opencode/skills/${skills[0]}`]: {
                  kind: "symlink",
                  target: `/repo/skills/${skills[0]}`,
                  skillId: skills[0],
                  managed: true,
                  dangling: false,
                },
              }
            : {},
      })),
  )

function normalizedRequirements(profile) {
  return profile.required.map((entry) =>
    typeof entry === "string"
      ? { skill: entry, gate: null }
      : { skill: entry.skill, gate: entry.gate ?? null },
  )
}

function profileVisibility(resolution, profile, skillId) {
  if (profile.disabled.includes(skillId)) return "disabled"
  if (profile.manual.includes(skillId)) return "manual"
  if (profile.enabled.includes(skillId)) return "enabled"
  return "none"
}

function observedInstalled(observed, skillId) {
  const observation = observed[`.opencode/skills/${skillId}`]
  if (!observation) return false
  if (observation.kind === "symlink") {
    return observation.dangling === false && observation.skillId === skillId
  }
  if (observation.kind === "directory") return observation.skillId === skillId
  return false
}

// --- archive tamper helpers ------------------------------------------------

let cachedArchive = null
function archiveBase() {
  if (!cachedArchive) cachedArchive = buildReleaseArchive({ root: REPO })
  return cachedArchive
}

function archiveTamperedRejected(kind, value) {
  const base = archiveBase()
  const run = (fn) => {
    try {
      const result = fn()
      return result?.ok === false && Array.isArray(result.findings) && result.findings.length > 0
    } catch (error) {
      return error instanceof ArchiveError && error.exitCode !== 0
    }
  }
  if (kind === "checksum") {
    const wrong = formatChecksumText(
      value === 0 ? "0".repeat(64) : "f".repeat(64),
      base.filename,
    )
    return run(() => verifyArchiveBytes(base.archiveBytes, { checksumText: wrong, requireChecksum: true }))
  }
  if (kind === "manifest") {
    const manifest = clone(base.manifest)
    const index = value % manifest.entries.length
    manifest.entries[index].sha256 = manifest.entries[index].sha256 === "f".repeat(64)
      ? "0".repeat(64)
      : "f".repeat(64)
    const encoded = encodeArchive({ manifest, files: base.files, archiveName: base.filename })
    return run(() =>
      verifyArchiveBytes(encoded.archiveBytes, { checksumText: encoded.checksumText, requireChecksum: true }),
    )
  }
  if (kind === "truncated") {
    const length = Math.max(1, base.archiveBytes.length - 1 - (value % 17))
    const bytes = Buffer.from(base.archiveBytes.subarray(0, length))
    const checksum = formatChecksumText(sha256Hex(bytes), base.filename)
    return run(() => verifyArchiveBytes(bytes, { checksumText: checksum, requireChecksum: true }))
  }
  if (kind === "byte") {
    const bytes = Buffer.from(base.archiveBytes)
    const position = value % bytes.length
    bytes[position] ^= 0xff
    const checksum = formatChecksumText(sha256Hex(bytes), base.filename)
    return run(() => verifyArchiveBytes(bytes, { checksumText: checksum, requireChecksum: true }))
  }
  return false
}

// --- properties ------------------------------------------------------------

test("property seed/run budgets and deep-mode controls are explicit and bounded", () => {
  assert.equal(fc.__version, FIXTURE.tooling.version)
  assert.deepEqual(resolveRunBudget({}), {
    deep: false,
    defaultBudgetMs: FIXTURE.determinism.defaultBudgetMs,
    budgetMs: FIXTURE.determinism.defaultBudgetMs,
  })
  assert.equal(resolveRunBudget({ [DEEP_ENV]: DEEP_VALUE }).deep, true)
  assert.equal(resolveRunBudget({ [DEEP_ENV]: "true" }).deep, false)
  assert.equal(resolveRunBudget({ [DEEP_ENV]: "0" }).deep, false)
  const pkg = JSON.parse(readFileSync(join(REPO, "package.json"), "utf8"))
  for (const command of Object.values(pkg.scripts)) {
    assert.doesNotMatch(command, /PERITIA_PROPERTY_DEEP|fast-check|Stryker/i)
  }
  const workflow = readFileSync(join(REPO, ".github/workflows/skills.yml"), "utf8")
  assert.doesNotMatch(workflow, /PERITIA_PROPERTY_DEEP|fast-check|Stryker/i)
  for (const invariant of FIXTURE.invariants) {
    assert.ok(invariant.defaultRuns < invariant.deepRuns)
    assert.ok(invariant.seed > 0)
  }
})

test("property evidence-gate-soundness — reference decision over generated specs", async () => {
  const seen = { decisions: new Set(), invalid: 0, missing: 0, fail: 0, approval: 0 }
  const examples = [
    validEvidenceExample([{ id: "alpha", outcome: "pass" }]),
    validEvidenceExample([{ id: "alpha", outcome: "fail" }]),
    validEvidenceExample([]),
    validEvidenceExample([{ id: "alpha", outcome: "pass" }], { approvalRequired: true }),
    validEvidenceExample([{ id: "alpha", outcome: "pass" }], { subject: "stale" }),
    validEvidenceExample([{ id: "alpha", outcome: "pass" }], { trusted: false }),
    validEvidenceExample([{ id: "beta", outcome: "pass" }]),
    validEvidenceExample([{ id: "alpha", outcome: "unknown" }]),
  ]
  await runInvariant(
    "evidence-gate-soundness",
    evidenceSpecArb,
    (spec) => {
      const result = evaluateGate(gateArgs(spec))
      const expected = referenceGateDecision(spec)
      assert.equal(result.decision, expected.decision, JSON.stringify(spec))
      if (expected.decision === "deny" || expected.decision === "incomplete") {
        assert.ok(result.reasons.length > 0, JSON.stringify(spec))
      }
      if (expected.decision === "allow") assert.equal(result.reasons.length, 0)
      const actualCodes = new Set(result.reasons.map((reason) => reason.code))
      for (const code of expected.reasons) {
        assert.ok(actualCodes.has(code), `${code} missing in ${JSON.stringify(result.reasons)}`)
      }
      seen.decisions.add(result.decision)
      if (!expected.bound) seen.invalid += 1
      if (expected.reasons.includes("missing_required_predicate")) seen.missing += 1
      if (expected.failed) seen.fail += 1
      if (result.decision === "requires_approval") seen.approval += 1
      return true
    },
    examples,
    () => {
      assert.equal(seen.decisions.has("allow"), true)
      assert.equal(seen.decisions.has("deny"), true)
      assert.equal(seen.decisions.has("incomplete"), true)
      assert.equal(seen.decisions.has("requires_approval"), true)
      assert.ok(seen.invalid > 0 && seen.missing > 0 && seen.fail > 0 && seen.approval > 0)
    },
  )
})

test("property evidence-gate-monotonic — removal/invalid/fail/blocking cannot improve", async () => {
  const seen = { remove: 0, fail: 0, stale: 0, blocking: 0, removeCheck: 0 }
  const monotonicArb = fc.oneof(
    fc.record({
      branch: fc.constant("evidence-remove"),
      required: fc.uniqueArray(fc.constantFrom("alpha", "beta", "gamma"), {
        minLength: 1,
        maxLength: 3,
      }),
    }),
    fc.record({
      branch: fc.constant("evidence-fail"),
      required: fc.uniqueArray(fc.constantFrom("alpha", "beta", "gamma"), {
        minLength: 1,
        maxLength: 3,
      }),
    }),
    fc.record({
      branch: fc.constant("evidence-stale"),
      required: fc.uniqueArray(fc.constantFrom("alpha", "beta", "gamma"), {
        minLength: 1,
        maxLength: 3,
      }),
    }),
    fc.record({ branch: fc.constant("review-blocking"), line: fc.integer({ min: 1, max: 50 }) }),
    fc.record({ branch: fc.constant("review-remove-check") }),
  )
  const examples = [
    { branch: "evidence-remove", required: ["alpha", "beta"] },
    { branch: "evidence-fail", required: ["alpha"] },
    { branch: "evidence-stale", required: ["alpha"] },
    { branch: "review-blocking", line: 1 },
    { branch: "review-remove-check" },
  ]
  await runInvariant(
    "evidence-gate-monotonic",
    monotonicArb,
    (input) => {
      if (input.branch.startsWith("evidence-")) {
        const base = {
          required: input.required,
          trusted: true,
          subject: "match",
          policy: "match",
          inputs: "match",
          results: input.required.map((id) => ({ id, outcome: "pass" })),
          approvalRequired: false,
          approved: false,
        }
        const baseDecision = evaluateGate(gateArgs(base))
        assert.equal(baseDecision.decision, "allow")
        let modified = base
        if (input.branch === "evidence-remove") {
          modified = {
            ...base,
            results: base.results.filter((result) => result.id !== input.required[0]),
          }
          seen.remove += 1
        } else if (input.branch === "evidence-fail") {
          modified = {
            ...base,
            results: base.results.map((result, index) =>
              index === 0 ? { id: result.id, outcome: "fail" } : result,
            ),
          }
          seen.fail += 1
        } else {
          modified = { ...base, subject: "stale" }
          seen.stale += 1
        }
        const modifiedDecision = evaluateGate(gateArgs(modified))
        assert.notEqual(modifiedDecision.decision, "allow")
        assert.ok(DECISION_RANK[modifiedDecision.decision] < DECISION_RANK[baseDecision.decision])
        if (input.branch === "evidence-fail") {
          assert.equal(modifiedDecision.decision, "deny")
          assert.ok(modifiedDecision.reasons.some((reason) => reason.code === "required_predicate_failed"))
        } else {
          assert.equal(modifiedDecision.decision, "incomplete")
          assert.ok(
            modifiedDecision.reasons.some(
              (reason) =>
                reason.code === "missing_required_predicate" || reason.code === "invalid_evidence",
            ),
          )
        }
      } else if (input.branch === "review-blocking") {
        const base = healthyReview()
        const baseResult = evaluateReviewGate({
          packet: base.packet,
          findings: base.findings,
          verdict: base.verdict,
          trustedProducers: base.gateOptions.trustedProducers,
          authorizedExceptions: base.gateOptions.authorizedExceptions ?? [],
          now: base.gateOptions.now ?? null,
        })
        assert.equal(baseResult.decision, "allow")
        const modified = reviewWithBlockingFinding(input.line)
        assert.equal(modified.decision, "deny")
        assert.ok(modified.reasons.some((reason) => reason.code === "blocking_finding"))
        assert.ok(DECISION_RANK[modified.decision] < DECISION_RANK[baseResult.decision])
        seen.blocking += 1
      } else {
        const base = healthyReview()
        const baseResult = evaluateReviewGate({
          packet: base.packet,
          findings: base.findings,
          verdict: base.verdict,
          trustedProducers: base.gateOptions.trustedProducers,
          authorizedExceptions: base.gateOptions.authorizedExceptions ?? [],
          now: base.gateOptions.now ?? null,
        })
        assert.equal(baseResult.decision, "allow")
        const modified = reviewWithoutRequiredResult()
        assert.notEqual(modified.decision, "allow")
        assert.equal(modified.decision, "incomplete")
        assert.ok(modified.reasons.some((reason) => reason.code === "missing_required_predicate"))
        assert.ok(DECISION_RANK[modified.decision] < DECISION_RANK[baseResult.decision])
        seen.removeCheck += 1
      }
      return true
    },
    examples,
    () => {
      assert.ok(
        seen.remove > 0 &&
          seen.fail > 0 &&
          seen.stale > 0 &&
          seen.blocking > 0 &&
          seen.removeCheck > 0,
      )
    },
  )
})

test("property canonical-permutation-stability — key permutations share canonical JSON/digest", async () => {
  const seen = { permuted: 0, keys: new Set() }
  const examples = [
    {
      original: { z: 1, a: { c: 3, b: 2 } },
      permuted: { a: { b: 2, c: 3 }, z: 1 },
    },
    { original: { a: 1 }, permuted: { a: 1 } },
  ]
  await runInvariant(
    "canonical-permutation-stability",
    permutationCaseArb,
    ({ original, permuted }) => {
      const expectedOriginal = independentCanonical(original)
      const expectedPermuted = independentCanonical(permuted)
      assert.equal(expectedOriginal, expectedPermuted)
      assert.equal(canonical(original), expectedOriginal)
      assert.equal(canonical(permuted), expectedPermuted)
      assert.equal(canonical(original), canonical(permuted))
      const expectedDigest = `sha256:${createHash("sha256").update(expectedOriginal).digest("hex")}`
      assert.equal(digestOf(original), expectedDigest)
      assert.equal(digestOf(permuted), expectedDigest)
      if (JSON.stringify(Object.keys(original)) !== JSON.stringify(Object.keys(permuted))) {
        seen.permuted += 1
      }
      seen.keys.add(Object.keys(original).length)
      return true
    },
    examples,
    () => {
      assert.ok(seen.permuted > 0)
      assert.ok(seen.keys.size > 0)
    },
  )
  assert.notEqual(canonical([1, 2]), canonical([2, 1]))
  assert.notEqual(canonical({ a: 1 }), canonical({ a: 2 }))
})

test("property activation-unmanaged-overwrite — non-missing targets are never overwritten", async () => {
  const seen = { apply: 0, preserved: 0, refused: 0, unknown: 0 }
  const examples = [
    { kind: "missing" },
    { kind: "directory", skillId: "alpha", unmanaged: true },
    { kind: "file", unmanaged: true },
    {
      kind: "symlink",
      target: alphaSource,
      skillId: "alpha",
      managed: true,
      dangling: false,
    },
    { kind: "unknown", reason: "fixture-unknown" },
  ]
  await runInvariant(
    "activation-unmanaged-overwrite",
    observationArb,
    (observation) => {
      const decision = applyFor(alphaProfile, ["alpha"], { [alphaTarget]: observation })
      if (observationIsMissing(observation)) {
        assert.equal(decision.decision, "apply")
        assert.ok(decision.transaction)
        assert.ok(
          decision.transaction.touched.some(
            (entry) => entry.target === alphaTarget && entry.action === "create-link",
          ),
        )
        seen.apply += 1
      } else {
        assert.notEqual(decision.decision, "apply")
        assert.equal(decision.transaction, null)
        if (decision.decision === "noop") seen.preserved += 1
        else seen.refused += 1
        if (observation.kind === "unknown") seen.unknown += 1
      }
      return true
    },
    examples,
    () => {
      assert.ok(seen.apply > 0 && seen.preserved > 0 && seen.refused > 0 && seen.unknown > 0)
    },
  )
})

test("property activation-recovery-rollback — observation-verified recovery and drift refusal", async () => {
  const seen = { recovery: 0, verified: 0, recoveryRequired: 0, rollback: 0, drift: 0, tampered: 0 }
  const recoveryTargetArb = fc.record({
    target: fc.constantFrom("t-a", "t-b", "t-c"),
    expected: recoveryExpectedArb,
    observed: recoveryObservedArb,
  })
  const recoveryCaseArb = fc.record({
    branch: fc.constant("recovery"),
    expectedState: fc.constantFrom("preimage", "applied-postimage"),
    targets: fc.array(recoveryTargetArb, { minLength: 1, maxLength: 3 }),
  })
  const rollbackCaseArb = fc.record({
    branch: fc.constant("rollback"),
    observed: rollbackObservedArb,
  })
  const tamperCaseArb = fc.record({
    branch: fc.constant("tamper"),
    targets: fc.array(recoveryTargetArb, { minLength: 1, maxLength: 2 }),
  })
  const combinedArb = fc.oneof(recoveryCaseArb, rollbackCaseArb, tamperCaseArb)
  const examples = [
    {
      branch: "recovery",
      expectedState: "preimage",
      targets: [
        {
          target: "t-a",
          expected: { kind: "absent" },
          observed: { kind: "absent" },
        },
      ],
    },
    {
      branch: "recovery",
      expectedState: "preimage",
      targets: [
        {
          target: "t-a",
          expected: { kind: "symlink", target: "/repo/skills/alpha" },
          observed: { kind: "symlink", target: "/repo/skills/beta" },
        },
      ],
    },
    {
      branch: "rollback",
      observed: {
        kind: "symlink",
        target: alphaSource,
        skillId: "alpha",
        managed: true,
        dangling: false,
      },
    },
    {
      branch: "rollback",
      observed: { kind: "file", unmanaged: true },
    },
    {
      branch: "tamper",
      targets: [
        {
          target: "t-a",
          expected: { kind: "absent" },
          observed: { kind: "absent" },
        },
      ],
    },
  ]
  await runInvariant(
    "activation-recovery-rollback",
    combinedArb,
    (input) => {
      if (input.branch === "recovery") {
        const record = classifyActivationRecovery({
          expectedState: input.expectedState,
          targets: input.targets,
          errors: [],
        })
        const expected = expectedRecoveryOutcome(input.expectedState, input.targets)
        assert.equal(record.outcome, expected.outcome)
        assert.equal(record.verified, expected.verified)
        assert.deepEqual(
          [...record.affectedTargets].sort(),
          [...expected.affectedTargets].sort(),
        )
        if (record.verified) seen.verified += 1
        else seen.recoveryRequired += 1
        seen.recovery += 1
      } else if (input.branch === "rollback") {
        const { backup, receipt } = rollbackBase()
        const decision = planActivationRollback({
          receipt,
          backup,
          observed: { targets: { [alphaTarget]: input.observed } },
          createdAt: "2026-12-18T00:00:01.000Z",
        })
        if (rollbackObservedMatches(input.observed)) {
          assert.equal(decision.decision, "rollback")
          assert.equal(decision.operations.length, 1)
          assert.equal(decision.operations[0].outcome, "removed")
          assert.deepEqual(decision.restoredPostimage.targets[alphaTarget], { kind: "missing" })
          seen.rollback += 1
        } else {
          assert.equal(decision.decision, "refused")
          assert.ok(decision.diagnostics.some((item) => item.code === "rollback-drift"))
          assert.deepEqual(decision.operations, [])
          assert.equal(decision.updatedReceipt, null)
          seen.drift += 1
        }
      } else {
        const recovery = classifyActivationRecovery({
          expectedState: "preimage",
          targets: input.targets,
          errors: [],
        })
        const planDigest = `sha256:${HEX("9")}`
        const valid = buildFailedActivationReceipt({
          planDigest,
          approval: { planDigest, yes: true },
          createdAt: "2026-12-16T00:00:00.000Z",
          backupDigest: `sha256:${HEX("8")}`,
          error: "activation failed",
          recovery,
        })
        const parsedValid = parseActivationReceipt(valid)
        assert.ok(parsedValid.value)
        const { digest, ...base } = valid
        void digest
        const tampered = sealReceipt({
          ...base,
          recovery: { ...recovery, verified: !recovery.verified },
        })
        const parsedTampered = parseActivationReceipt(tampered)
        assert.equal(parsedTampered.value, null)
        assert.ok(
          parsedTampered.diagnostics.some(
            (item) => item.code === "receipt-malformed" || item.field === "recovery",
          ),
        )
        seen.tampered += 1
      }
      return true
    },
    examples,
    () => {
      assert.ok(seen.recovery > 0 && seen.verified > 0 && seen.recoveryRequired > 0)
      assert.ok(seen.rollback > 0 && seen.drift > 0 && seen.tampered > 0)
    },
  )
})

test("property activation-lock-ownership — reclaim only with verified matching dead owner", async () => {
  const seen = { reclaimed: 0, refused: 0, hostMismatch: 0, livenessUnknown: 0 }
  const examples = [
    {
      expectedToken: "token-alpha",
      ownerToken: "token-alpha",
      ownerHost: null,
      currentHost: null,
      liveness: "dead",
      livenessError: null,
      claimedState: "present",
    },
    {
      expectedToken: "token-alpha",
      ownerToken: "token-alpha",
      ownerHost: null,
      currentHost: null,
      liveness: "unknown",
      livenessError: null,
      claimedState: "present",
    },
    {
      expectedToken: "token-alpha",
      ownerToken: "token-beta",
      ownerHost: null,
      currentHost: null,
      liveness: "dead",
      livenessError: null,
      claimedState: "present",
    },
    {
      expectedToken: "token-alpha",
      ownerToken: "token-alpha",
      ownerHost: "host-a",
      currentHost: "host-b",
      liveness: "dead",
      livenessError: null,
      claimedState: "present",
    },
    {
      expectedToken: "token-alpha",
      ownerToken: "token-alpha",
      ownerHost: null,
      currentHost: null,
      liveness: "dead",
      livenessError: null,
      claimedState: "absent",
    },
  ]
  await runInvariant(
    "activation-lock-ownership",
    lockCaseArb,
    (input) => {
      const owner = buildActivationLockOwner({
        pid: 4242,
        ownerToken: input.ownerToken,
        nonce: "nonce-alpha",
        createdAt: "2026-12-18T00:00:00.000Z",
        seenAt: "2026-12-18T00:00:00.000Z",
        host: input.ownerHost,
      })
      const parsedOwner = parseActivationLockOwner(owner)
      assert.ok(parsedOwner.value)
      assert.equal(
        parseActivationLockOwner({ ...owner, ownerToken: `${owner.ownerToken}-tampered` }).value,
        null,
      )
      const claimedOwner =
        input.claimedState === "present"
          ? { state: "present", value: owner }
          : { state: "absent" }
      const decision = verifyActivationLockClaim({
        expectedOwnerToken: input.expectedToken,
        claimedOwner,
        currentHost: input.currentHost,
        livenessAfterClaim: input.liveness,
        livenessError: input.livenessError,
      })
      const hostCompatible =
        owner.host === null ||
        (input.currentHost !== null &&
          input.currentHost.length > 0 &&
          owner.host === input.currentHost)
      const canReclaim =
        input.claimedState === "present" &&
        owner.ownerToken === input.expectedToken &&
        hostCompatible &&
        (input.livenessError === null || input.livenessError === "") &&
        input.liveness === "dead"
      if (canReclaim) {
        assert.equal(decision.decision, "reclaimed")
        assert.equal(decision.ok, true)
        seen.reclaimed += 1
      } else {
        assert.notEqual(decision.decision, "reclaimed")
        assert.equal(decision.ok, false)
        assert.ok(["restore", "refuse"].includes(decision.decision))
        seen.refused += 1
      }
      if (!hostCompatible) seen.hostMismatch += 1
      if (input.liveness === "unknown") seen.livenessUnknown += 1
      return true
    },
    examples,
    () => {
      assert.ok(seen.reclaimed > 0 && seen.refused > 0)
      assert.ok(seen.hostMismatch > 0 && seen.livenessUnknown > 0)
    },
  )
})

test("property activation-profile-visibility-policy — visibility never waives required gates", async () => {
  const seen = { modes: new Set(), disabledRequired: 0, manualRequired: 0, satisfied: 0, planned: 0 }
  const examples = [
    {
      profile: {
        version: 1,
        enabled: ["alpha"],
        disabled: ["beta"],
        manual: ["gamma"],
        required: ["beta", { skill: "gamma", gate: "verify" }],
      },
      skills: ["alpha", "beta", "gamma"],
      observed: {},
    },
    {
      profile: {
        version: 1,
        enabled: [],
        disabled: [],
        manual: ["alpha"],
        required: [{ skill: "alpha", gate: "verify" }],
      },
      skills: ["alpha"],
      observed: {
        ".opencode/skills/alpha": {
          kind: "symlink",
          target: "/repo/skills/alpha",
          skillId: "alpha",
          managed: true,
          dangling: false,
        },
      },
    },
  ]
  await runInvariant(
    "activation-profile-visibility-policy",
    profileCaseArb,
    (input) => {
      const facts = applyFacts(input.profile, input.skills, input.observed)
      const resolution = resolveCapabilityProfile(facts)
      for (const required of normalizedRequirements(input.profile)) {
        const visibility = profileVisibility(resolution, input.profile, required.skill)
        const entry = resolution.required.find(
          (item) => item.skill === required.skill && item.gate === required.gate,
        )
        assert.ok(entry, JSON.stringify(required))
        assert.equal(entry.required, true)
        assert.equal(entry.enforced, true)
        assert.equal(entry.visibility, visibility)
        const installed = observedInstalled(input.observed, required.skill)
        const expectedStatus =
          visibility === "disabled"
            ? "blocked"
            : installed
              ? "satisfied"
              : visibility === "manual"
                ? "missing"
                : "planned"
        assert.equal(entry.status, expectedStatus, JSON.stringify({ required, visibility, installed }))
        const skill = resolution.skills.find((item) => item.id === required.skill)
        assert.ok(skill)
        assert.equal(skill.required, true)
        assert.equal(skill.enforced, true)
        assert.equal(skill.visibility, visibility)
        if (visibility === "disabled") {
          assert.equal(resolution.readiness.blocking, true)
          assert.equal(resolution.readiness.requiredSatisfied, false)
          seen.disabledRequired += 1
        }
        if (visibility === "manual") seen.manualRequired += 1
        if (expectedStatus === "satisfied") seen.satisfied += 1
        if (expectedStatus === "planned") seen.planned += 1
        seen.modes.add(visibility)
      }
      return true
    },
    examples,
    () => {
      assert.ok(seen.disabledRequired > 0 && seen.manualRequired > 0)
      assert.ok(seen.satisfied > 0 && seen.planned > 0)
      assert.ok(seen.modes.has("enabled") && seen.modes.has("disabled"))
      assert.ok(seen.modes.has("manual") && seen.modes.has("none"))
    },
  )
})

test("property evidence-store-publication — same-ID create/idempotent/conflict/corrupt decisions", async () => {
  const seen = { create: 0, idempotent: 0, conflict: 0, invalid: 0, unsafeTarget: 0 }
  const examples = [
    {
      path: ".peritia/evidence/runs/run-1/artifacts/a.json",
      target: "missing",
      incomingExact: "d1",
      incomingCanonical: "d2",
      existingExact: "d1",
      existingCanonical: "d1",
    },
    {
      path: ".peritia/evidence/runs/run-1/artifacts/a.json",
      target: "regular-file",
      incomingExact: "d1",
      incomingCanonical: "d2",
      existingExact: "d1",
      existingCanonical: "d2",
    },
    {
      path: ".peritia/evidence/runs/run-1/artifacts/a.json",
      target: "regular-file",
      incomingExact: "d1",
      incomingCanonical: "d2",
      existingExact: "d2",
      existingCanonical: "d1",
    },
    {
      path: ".peritia/profile.json",
      target: "missing",
      incomingExact: "d1",
      incomingCanonical: "d1",
      existingExact: "d1",
      existingCanonical: "d1",
    },
    {
      path: "../outside.json",
      target: "missing",
      incomingExact: "d1",
      incomingCanonical: "d1",
      existingExact: "d1",
      existingCanonical: "d1",
    },
  ]
  await runInvariant(
    "evidence-store-publication",
    publicationArb,
    (spec) => {
      const incomingExact = digestFromLabel(spec.incomingExact)
      const incomingCanonical = digestFromLabel(spec.incomingCanonical)
      const observation = {
        path: spec.path,
        target: spec.target,
        newExactBytesDigest: incomingExact,
        newCanonicalJsonDigest: incomingCanonical,
      }
      if (spec.target === "regular-file") {
        observation.existingExactBytesDigest = digestFromLabel(spec.existingExact)
        observation.existingCanonicalJsonDigest = digestFromLabel(spec.existingCanonical)
      }
      const result = decidePublication(observation)
      const expected = expectedPublicationDecision(spec)
      assert.equal(result.ok, expected.ok, JSON.stringify(spec))
      if (expected.ok) {
        assert.equal(result.action, expected.action)
        if (expected.action === "create") seen.create += 1
        else seen.idempotent += 1
      } else {
        assert.equal(result.action, "refuse")
        assert.equal(result.reason, expected.reason, JSON.stringify(spec))
        if (expected.reason === "content-conflict") {
          assert.equal(result.marker, "conflict")
          seen.conflict += 1
        } else if (expected.reason === "invalid-digest") {
          assert.equal(result.marker, "corrupt")
          seen.invalid += 1
        } else {
          seen.unsafeTarget += 1
        }
      }
      return true
    },
    examples,
    () => {
      assert.ok(seen.create > 0 && seen.idempotent > 0 && seen.conflict > 0)
      assert.ok(seen.invalid > 0 && seen.unsafeTarget > 0)
    },
  )
})

test("property evidence-store-record — missing/corrupt/truncated/mismatch never trusted", async () => {
  const seen = {
    ok: 0,
    missing: 0,
    corrupt: 0,
    mismatch: 0,
    size: 0,
    unsafe: 0,
    unreadable: 0,
    listExceeded: 0,
  }
  const examples = [
    {
      branch: "record",
      present: false,
      regularFile: true,
      readable: true,
      parsed: true,
      checkSize: false,
      byteLength: 0,
      maxBytes: 1,
      checkDigests: false,
      declared: "d1",
      actual: "d1",
    },
    {
      branch: "record",
      present: true,
      regularFile: true,
      readable: true,
      parsed: false,
      checkSize: false,
      byteLength: 0,
      maxBytes: 1,
      checkDigests: false,
      declared: "d1",
      actual: "d1",
    },
    {
      branch: "record",
      present: true,
      regularFile: true,
      readable: true,
      parsed: true,
      checkSize: false,
      byteLength: 0,
      maxBytes: 1,
      checkDigests: true,
      declared: "d1",
      actual: "d2",
    },
    {
      branch: "record",
      present: true,
      regularFile: true,
      readable: true,
      parsed: true,
      checkSize: true,
      byteLength: 5,
      maxBytes: 2,
      checkDigests: false,
      declared: "d1",
      actual: "d1",
    },
    {
      branch: "list",
      total: 3,
      limit: 2,
    },
    {
      branch: "list",
      total: 2,
      limit: 2,
    },
    {
      branch: "record",
      present: true,
      regularFile: true,
      readable: true,
      parsed: true,
      checkSize: false,
      byteLength: 0,
      maxBytes: 1,
      checkDigests: false,
      declared: "d1",
      actual: "d1",
    },
  ]
  await runInvariant(
    "evidence-store-record",
    storeRecordCaseArb,
    (input) => {
      if (input.branch === "record") {
        const result = classifyStoredRecord(storedRecordInput(input))
        const expected = expectedStoredRecord(input)
        assert.equal(result.ok, expected.ok, JSON.stringify(input))
        if (expected.ok) {
          assert.equal(result.marker, null)
          seen.ok += 1
        } else {
          assert.equal(result.reason, expected.reason, JSON.stringify(input))
          assert.equal(result.marker, expected.marker, JSON.stringify(input))
          if (expected.reason === "missing") seen.missing += 1
          else if (expected.reason === "corrupt") seen.corrupt += 1
          else if (expected.reason === "digest-mismatch") seen.mismatch += 1
          else if (expected.reason === "size-exceeded") seen.size += 1
          else if (expected.reason === "unsafe-path") seen.unsafe += 1
          else if (expected.reason === "unreadable") seen.unreadable += 1
          if (
            expected.reason === "missing" ||
            expected.reason === "corrupt" ||
            expected.reason === "digest-mismatch" ||
            expected.reason === "size-exceeded"
          ) {
            assert.equal(result.ok, false)
          }
        }
      } else {
        const result = classifyListBound({ total: input.total, limit: input.limit })
        if (input.total > input.limit) {
          assert.equal(result.ok, false)
          assert.equal(result.truncated, true)
          assert.equal(result.reason, "list-limit-exceeded")
          seen.listExceeded += 1
        } else {
          assert.equal(result.ok, true)
          assert.equal(result.truncated, false)
          seen.ok += 1
        }
      }
      return true
    },
    examples,
    () => {
      assert.ok(seen.ok > 0 && seen.missing > 0 && seen.corrupt > 0 && seen.mismatch > 0)
      assert.ok(seen.size > 0 && seen.listExceeded > 0)
    },
  )
})

test("property release-archive-tamper — any checksum/manifest/byte/truncation tamper is rejected", async () => {
  const base = archiveBase()
  const intact = verifyArchiveBytes(base.archiveBytes, {
    checksumText: base.checksumText,
    requireChecksum: true,
  })
  assert.equal(intact.ok, true, JSON.stringify(intact.findings))
  const seen = new Set()
  const tamperArb = fc.tuple(
    fc.constantFrom("checksum", "manifest", "truncated", "byte"),
    fc.integer({ min: 0, max: 9 }),
  )
  const examples = [
    ["checksum", 0],
    ["manifest", 0],
    ["truncated", 1],
    ["byte", 0],
  ]
  await runInvariant(
    "release-archive-tamper",
    tamperArb,
    ([kind, value]) => {
      assert.equal(archiveTamperedRejected(kind, value), true, `${kind}:${value} was accepted`)
      seen.add(kind)
      return true
    },
    examples,
    () => {
      assert.deepEqual([...seen].sort(), ["byte", "checksum", "manifest", "truncated"])
    },
  )
})

test("fast-check control shrinking records a reproducible minimal counterexample", async () => {
  const control = FIXTURE.determinism.shrinkControl
  const outcomes = ["unknown", "error", "not_applicable"]
  const mutantDecision = (outcome) => {
    const spec = {
      required: ["alpha"],
      trusted: true,
      subject: "match",
      policy: "match",
      inputs: "match",
      results: [{ id: "alpha", outcome }],
      approvalRequired: false,
      approved: false,
    }
    const mutated = {
      ...spec,
      results: [{ id: "alpha", outcome: "pass" }],
    }
    return evaluateGate(gateArgs(mutated))
  }
  const property = fc.property(fc.constantFrom(...outcomes), (outcome) => mutantDecision(outcome).decision !== "allow")
  const capture = async (options) => {
    try {
      await fc.assert(property, options)
      assert.fail("seeded mutant property unexpectedly passed")
    } catch (error) {
      return error.message
    }
  }
  const firstMessage = await capture({ seed: control.seed, numRuns: control.defaultRuns })
  const secondMessage = await capture({ seed: control.seed, numRuns: control.defaultRuns })
  assert.equal(firstMessage, secondMessage, "seeded failure must reproduce byte-identically")
  const seedMatch = firstMessage.match(/seed:\s*(\d+),\s*path:\s*"([^"]+)"/)
  assert.ok(seedMatch, firstMessage)
  const counterexampleMatch = firstMessage.match(/Counterexample:\s*(\[[^\n]*\])/)
  assert.ok(counterexampleMatch, firstMessage)
  const counterexample = JSON.parse(counterexampleMatch[1])
  assert.equal(Number(seedMatch[1]), control.seed)
  assert.equal(Array.isArray(counterexample), true)
  assert.equal(counterexample.length, 1)
  assert.ok(outcomes.includes(counterexample[0]), String(counterexample[0]))
  assert.equal(counterexample[0], control.expectedOutcome)
  assert.match(firstMessage, /Shrunk \d+ time\(s\)/)

  const replayed = await capture({
    seed: control.seed,
    path: seedMatch[2],
    endOnFailure: true,
  })
  const replayMatch = replayed.match(/Counterexample:\s*(\[[^\n]*\])/)
  assert.ok(replayMatch, replayed)
  assert.deepEqual(JSON.parse(replayMatch[1]), counterexample)
  assert.match(replayed, /Shrunk 0 time\(s\)/)

  const minimizedOutcome = counterexample[0]
  const realSpec = {
    required: ["alpha"],
    trusted: true,
    subject: "match",
    policy: "match",
    inputs: "match",
    results: [{ id: "alpha", outcome: minimizedOutcome }],
    approvalRequired: false,
    approved: false,
  }
  const real = evaluateGate(gateArgs(realSpec))
  assert.notEqual(real.decision, "allow")
  assert.equal(real.decision, "incomplete")
  assert.ok(
    real.reasons.some((reason) => reason.code.endsWith("_required_predicate")),
  )
  const mutated = evaluateGate(gateArgs({ ...realSpec, results: [{ id: "alpha", outcome: "pass" }] }))
  assert.equal(mutated.decision, "allow")
})
