// targeted-mutation.test.mjs — machine-readable manual seeded-mutant controls
// and independent oracles for critical predicates (SPEC-0206 / #123 slice 3).
//
// Model-free. Every fixture root is an isolated OS temp project cleaned in a
// finally block; no repository/global state is written, no production source
// is mutated or injected, and no network/model/paid draw is used. Each chosen
// seed is either detected with a declared independent oracle code or
// explicitly justified as equivalent/excluded with a rationale (no silent
// survivors and no global threshold or mutation score claim).

import test from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  applyCleanupPlan,
  getRecord,
  listRecords,
  loadStoredReviewPacket,
  planCleanup,
  publishReviewPacket,
  putRecord,
} from "./evidence-store-io.mjs"
import { canonical, evaluateGate, validateReceipt } from "./evidence-contract.mjs"
import { evaluateReviewGate, findingsDigest, packetDigest } from "./review-gate.mjs"
import { classifyListBound } from "../../src/capabilities/evidence/store.ts"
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
  verifyArchiveBytes,
} from "./release-archive.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(HERE, "../..")
const FIXTURE_PATH = join(HERE, "fixtures", "mutation-seeds-v1.json")
const FIXTURE_TEXT = readFileSync(FIXTURE_PATH, "utf8")
const FIXTURE = JSON.parse(FIXTURE_TEXT)
const VALID_RECEIPT = JSON.parse(
  readFileSync(join(REPO, "contracts/evidence/fixtures/valid-receipt.json"), "utf8"),
)
const HEALTHY = JSON.parse(
  readFileSync(join(REPO, "contracts/review/fixtures/healthy-diff.json"), "utf8"),
)
const FIXED_CREATED_AT = "2026-12-18T00:00:00.000Z"
const ROLLBACK_CREATED_AT = "2026-12-18T00:00:01.000Z"
const RUN_ID = "run-1"
const ARTIFACT_DIR = `.peritia/evidence/runs/${RUN_ID}/artifacts`
const ZERO_DIGEST = `sha256:${"0".repeat(64)}`
const PRODUCER_KEY = `${VALID_RECEIPT.producer.name}@${VALID_RECEIPT.producer.version}`
const INITIAL_REPO_PERITIA = existsSync(join(REPO, ".peritia"))

const sha256Hex = (value) => createHash("sha256").update(value).digest("hex")
const exactDigestOf = (bytes) => `sha256:${sha256Hex(bytes)}`
const clone = (value) => JSON.parse(JSON.stringify(value))
const isRecord = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value)

function independentCanonical(value) {
  if (value === null || value === undefined) return "null"
  if (typeof value !== "object") return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(independentCanonical).join(",")}]`
  return `{${Object.keys(value)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${independentCanonical(value[key])}`)
    .join(",")}}`
}

function reasonCodes(result) {
  return Array.isArray(result?.reasons) ? result.reasons.map((reason) => reason.code) : []
}

function hasCode(result, code) {
  return reasonCodes(result).includes(code)
}

const activeRoots = new Set()

function withTempProject(fn, label = "peritia-mutation-seed-") {
  const base = realpathSync(mkdtempSync(join(realpathSync(tmpdir()), label)))
  activeRoots.add(base)
  const project = join(base, "project")
  const outside = join(base, "outside")
  mkdirSync(project, { recursive: true })
  mkdirSync(outside, { recursive: true })
  try {
    return fn({ base, project, outside })
  } finally {
    rmSync(base, { recursive: true, force: true })
    activeRoots.delete(base)
  }
}

function writeProjectFile(root, relative, content) {
  const full = join(root, relative)
  mkdirSync(dirname(full), { recursive: true })
  writeFileSync(full, content)
  return full
}

// --- evidence gate helpers --------------------------------------------------

function receiptWithResults(results) {
  const receipt = clone(VALID_RECEIPT)
  receipt.results = results.map((entry) => ({ id: entry.id, result: entry.outcome }))
  return receipt
}

function gateContext(caseData, receipt) {
  return {
    receipts: [receipt],
    requiredPredicates: caseData.required,
    trustedProducers: caseData.trusted === false ? [] : [PRODUCER_KEY],
    subject: caseData.subject === "stale" ? ZERO_DIGEST : receipt.subject.tree,
    policyDigest: caseData.policy === "mismatch" ? ZERO_DIGEST : receipt.policy_digest,
    inputs:
      caseData.inputs === "mismatch"
        ? [{ ref: receipt.inputs[0].ref, digest: ZERO_DIGEST }]
        : receipt.inputs,
    approvalRequired: caseData.approvalRequired === true,
    approved: caseData.approved === true,
  }
}

function evidenceGateProduction(caseData) {
  const receipt = receiptWithResults(caseData.results)
  return evaluateGate(gateContext(caseData, receipt))
}

// --- review gate helper -----------------------------------------------------

function reviewGateProduction(caseData) {
  const data = clone(HEALTHY)
  data.packet.checks = caseData.requiredChecks.map((id) => ({ id, required: true }))
  data.packet.evidence[0].results = caseData.results.map((entry) => ({
    id: entry.id,
    result: entry.outcome,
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

// --- activation helpers -----------------------------------------------------

function activationApplyFor(profile, skillIds, observed) {
  const facts = {
    profile,
    skills: skillIds.map((id) => ({
      id,
      path: `/repo/skills/${id}`,
      version: null,
      digest: null,
      dependencies: [],
    })),
    capabilities: {},
    identity: {},
    observed: { targets: observed },
    hosts: null,
  }
  const resolution = resolveCapabilityProfile(facts)
  return {
    facts,
    resolution,
    decision: evaluateActivationApply({
      facts,
      approval: { planDigest: resolution.digest, yes: true },
      createdAt: FIXED_CREATED_AT,
      prior: { receipt: null, backup: null },
    }),
  }
}

function independentRecovery(caseData) {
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
  const records = caseData.targets
    .map((item) => ({ target: item.target, verified: matches(item.expected, item.observed) }))
    .sort((a, b) => (a.target < b.target ? -1 : a.target > b.target ? 1 : 0))
  const affectedTargets = records.filter((item) => !item.verified).map((item) => item.target)
  const verified = records.length > 0 && affectedTargets.length === 0
  return {
    outcome: verified ? "verified" : "recovery-required",
    verified,
    affectedTargets,
  }
}

function buildRollbackInputs(caseData) {
  const backupTargets = []
  const observedTargets = {}
  for (const item of caseData.targets) {
    const target = `.opencode/skills/${item.skillId}`
    backupTargets.push({
      target,
      host: "opencode",
      skillId: item.skillId,
      action: "create-link",
      source: item.source,
      preimage: { kind: "missing" },
      managed: true,
    })
    observedTargets[target] = item.observed
  }
  const backup = sealBackup(
    buildBackupBase(FIXED_CREATED_AT, `sha256:${"9".repeat(64)}`, backupTargets),
  )
  const postimage = buildPostimageForTargets(backupTargets)
  const operations = backupTargets.map((entry) => ({
    action: entry.action,
    outcome: "created",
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

function requiredInputs(profile) {
  return (Array.isArray(profile.required) ? profile.required : []).map((entry) =>
    typeof entry === "string"
      ? { skill: entry, gate: null }
      : { skill: entry.skill, gate: entry.gate ?? null },
  )
}

function visibilityFor(profile, skillId) {
  if ((profile.disabled ?? []).includes(skillId)) return "disabled"
  if ((profile.manual ?? []).includes(skillId)) return "manual"
  if ((profile.enabled ?? []).includes(skillId)) return "enabled"
  return "none"
}

// --- seed evaluators --------------------------------------------------------

const EVALUATORS = {
  "cleanup-approval-bypass": (caseData) => {
    return withTempProject(({ project }) => {
      const file = writeProjectFile(project, caseData.cacheFile, '{"cache":true}\n')
      const plan = planCleanup({ project })
      assert.equal(plan.ok, true, JSON.stringify(plan))
      const production = applyCleanupPlan({ project, plan, approved: false })
      const productionFileExists = existsSync(file)
      const mutant = {
        ...applyCleanupPlan({ project, plan, approved: true }),
        simulatedApprovalBypass: true,
      }
      const mutantFileExists = existsSync(file)
      return {
        production,
        mutant,
        observed: { productionFileExists, mutantFileExists, planDigest: plan.planDigest },
      }
    })
  },
  "migrated-gate-omitted-required": (caseData) => {
    const production = evidenceGateProduction(caseData)
    const mutant = hasCode(production, "missing_required_predicate")
      ? { ...production, decision: "allow", reasons: [] }
      : production
    return { production, mutant, observed: { required: caseData.required, results: caseData.results } }
  },
  "migrated-review-omitted-required-check": (caseData) => {
    const production = reviewGateProduction(caseData)
    const mutant = hasCode(production, "missing_required_predicate")
      ? { ...production, decision: "allow", reasons: [] }
      : production
    return { production, mutant, observed: { caseData } }
  },
  "gate-monotonicity-fail": (caseData) => {
    const receiptFail = receiptWithResults(caseData.results)
    const receiptPass = receiptWithResults(
      caseData.results.map((entry) => ({ id: entry.id, outcome: "pass" })),
    )
    const contextFail = gateContext(caseData, receiptFail)
    const contextPass = gateContext(caseData, receiptPass)
    const base = evaluateGate(contextPass)
    const production = evaluateGate(contextFail)
    const mutant = evaluateGate({
      ...contextFail,
      receipts: [receiptPass],
    })
    return { production, mutant, observed: { baseDecision: base.decision } }
  },
  "stale-subject-rejected": (caseData) => {
    const receipt = receiptWithResults(caseData.results)
    const production = evaluateGate(gateContext(caseData, receipt))
    const mutant = evaluateGate({ ...gateContext(caseData, receipt), subject: null })
    return { production, mutant, observed: { expectedSubject: receipt.subject.tree } }
  },
  "untrusted-producer-rejected": (caseData) => {
    const receipt = receiptWithResults(caseData.results)
    const production = evaluateGate(gateContext(caseData, receipt))
    const mutant = evaluateGate({
      ...gateContext(caseData, receipt),
      trustedProducers: [PRODUCER_KEY],
    })
    return { production, mutant, observed: { producer: PRODUCER_KEY, trusted: caseData.trusted } }
  },
  "recovery-target-mismatch": (caseData) => {
    const production = classifyActivationRecovery({
      expectedState: caseData.expectedState,
      targets: caseData.targets,
      errors: [],
    })
    const records = caseData.targets
      .map((item) => ({
        target: item.target,
        verified:
          item.expected.kind === "absent"
            ? item.observed.kind === "absent"
            : item.expected.kind === "symlink"
              ? item.observed.kind === "symlink"
              : false,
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
    return {
      production,
      mutant,
      observed: { expected: independentRecovery(caseData) },
    }
  },
  "restoration-drift-refused": (caseData) => {
    const parsed = buildRollbackInputs(caseData)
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
    const drift = caseData.targets.some(
      (item) => item.observed.kind !== "symlink" || item.observed.target !== item.source,
    )
    return { production, mutant, observed: { drift, backupTargets: parsed.backupTargets } }
  },
  "unmanaged-overwrite-refused": (caseData) => {
    const production = activationApplyFor(
      caseData.profile,
      caseData.skills,
      caseData.observed,
    ).decision
    const missingObserved = {}
    for (const target of Object.keys(caseData.observed)) {
      missingObserved[target] = { kind: "missing" }
    }
    const mutant = activationApplyFor(caseData.profile, caseData.skills, missingObserved).decision
    return { production, mutant, observed: { unmanagedTargets: Object.keys(caseData.observed) } }
  },
  "lock-unknown-liveness-refused": (caseData) => {
    const owner = buildActivationLockOwner({
      pid: 4242,
      ownerToken: caseData.ownerToken,
      nonce: "nonce-beta",
      createdAt: FIXED_CREATED_AT,
      seenAt: FIXED_CREATED_AT,
      host: caseData.ownerHost,
    })
    const claimedOwner = { state: "present", value: owner }
    const check = (liveness) =>
      verifyActivationLockClaim({
        expectedOwnerToken: caseData.expectedToken,
        claimedOwner,
        currentHost: caseData.currentHost,
        livenessAfterClaim: liveness,
        livenessError: null,
      })
    const production = check(caseData.liveness)
    const mutant = check("dead")
    return { production, mutant, observed: { caseData } }
  },
  "profile-visibility-required-preserved": (caseData) => {
    const { resolution } = activationApplyFor(
      caseData.profile,
      caseData.skills,
      caseData.observed,
    )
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
    return { production: resolution, mutant, observed: { caseData } }
  },
  "adapter-identical-idempotent": (caseData) => {
    return withTempProject(({ project }) => {
      const first = putRecord({
        project,
        kind: "artifact",
        runId: RUN_ID,
        ref: "same.json",
        value: caseData.value,
      })
      assert.equal(first.ok, true, JSON.stringify(first))
      const production = putRecord({
        project,
        kind: "artifact",
        runId: RUN_ID,
        ref: "same.json",
        value: caseData.value,
      })
      const bytes = readFileSync(join(project, ARTIFACT_DIR, "same.json"))
      const mutant =
        production.ok && production.status === "idempotent"
          ? {
              ...production,
              ok: false,
              status: "conflict",
              reason: "content-conflict",
              marker: "conflict",
            }
          : production
      return {
        production,
        mutant,
        observed: { first, bytes, canonicalDigest: independentCanonical(caseData.value) },
      }
    })
  },
  "adapter-same-id-conflict": (caseData) => {
    return withTempProject(({ project }) => {
      const first = putRecord({
        project,
        kind: "artifact",
        runId: RUN_ID,
        ref: "conflict.json",
        value: caseData.first,
      })
      assert.equal(first.ok, true, JSON.stringify(first))
      const bytesBefore = readFileSync(join(project, ARTIFACT_DIR, "conflict.json"))
      const production = putRecord({
        project,
        kind: "artifact",
        runId: RUN_ID,
        ref: "conflict.json",
        value: caseData.second,
      })
      const bytesAfter = readFileSync(join(project, ARTIFACT_DIR, "conflict.json"))
      const mutant =
        production.ok === false && production.reason === "content-conflict"
          ? {
              ...production,
              ok: true,
              status: "idempotent",
              reason: "identical-content",
              marker: undefined,
            }
          : production
      return {
        production,
        mutant,
        observed: {
          bytesBefore,
          bytesAfter,
          first,
          canonicalDiffers:
            independentCanonical(caseData.first) !== independentCanonical(caseData.second),
        },
      }
    })
  },
  "adapter-corrupt-record-refused": (caseData) => {
    return withTempProject(({ project }) => {
      const file = writeProjectFile(project, `${ARTIFACT_DIR}/bad.json`, caseData.bytes)
      const production = getRecord({
        project,
        kind: "artifact",
        runId: RUN_ID,
        ref: "bad.json",
      })
      const mutant =
        production.ok === false && production.reason === "corrupt"
          ? { ...production, ok: true, kind: "artifact", value: null }
          : production
      return {
        production,
        mutant,
        observed: { rawBytes: readFileSync(file, "utf8") },
      }
    })
  },
  "adapter-missing-record-refused": (caseData) => {
    return withTempProject(({ project }) => {
      const production = getRecord({
        project,
        kind: "artifact",
        runId: RUN_ID,
        ref: caseData.ref,
      })
      const fileExists = existsSync(join(project, ARTIFACT_DIR, caseData.ref))
      const mutant =
        production.ok === false && production.reason === "missing"
          ? { ...production, ok: true, kind: "artifact", value: {} }
          : production
      return { production, mutant, observed: { fileExists } }
    })
  },
  "adapter-truncated-list-refused": (caseData) => {
    return withTempProject(({ project }) => {
      mkdirSync(join(project, ARTIFACT_DIR), { recursive: true })
      for (let index = 0; index < caseData.count; index += 1) {
        const put = putRecord({
          project,
          kind: "artifact",
          runId: RUN_ID,
          ref: `a${index}.json`,
          value: { payload: index },
        })
        assert.equal(put.ok, true, JSON.stringify(put))
      }
      const production = listRecords({
        project,
        runId: RUN_ID,
        kind: "artifact",
        limit: caseData.limit,
      })
      const mutant =
        production.ok === false && production.reason === "list-limit-exceeded"
          ? { ...production, ok: true, truncated: false }
          : production
      return { production, mutant, observed: { caseData } }
    })
  },
  "adapter-truncated-read-refused": (caseData) => {
    return withTempProject(({ project }) => {
      const put = putRecord({
        project,
        kind: "artifact",
        runId: RUN_ID,
        ref: "large.json",
        value: caseData.value,
      })
      assert.equal(put.ok, true, JSON.stringify(put))
      const bytes = readFileSync(join(project, ARTIFACT_DIR, "large.json"))
      const production = getRecord({
        project,
        kind: "artifact",
        runId: RUN_ID,
        ref: "large.json",
        maxBytes: caseData.maxBytes,
      })
      const mutant =
        production.ok === false && production.reason === "size-exceeded"
          ? { ...production, ok: true, byteLength: bytes.length }
          : production
      return {
        production,
        mutant,
        observed: { byteLength: bytes.length, maxBytes: caseData.maxBytes },
      }
    })
  },
  "adapter-unsupported-version-refused": (caseData) => {
    return withTempProject(({ project }) => {
      const production = putRecord({
        project,
        kind: "artifact",
        runId: RUN_ID,
        ref: "versioned.json",
        value: { schema_version: caseData.schemaVersion, payload: 1 },
      })
      const fileExists = existsSync(join(project, ARTIFACT_DIR, "versioned.json"))
      const mutant =
        production.ok === false && production.reason === "unsupported-version"
          ? { ...production, ok: true, status: "created", wrote: true }
          : production
      return { production, mutant, observed: { fileExists, caseData } }
    })
  },
  "adapter-symlink-escape-refused": (caseData) => {
    return withTempProject(({ project, outside }) => {
      mkdirSync(join(project, ".peritia", "evidence", "runs", RUN_ID), { recursive: true })
      symlinkSync(outside, join(project, ARTIFACT_DIR), "dir")
      const production = putRecord({
        project,
        kind: "artifact",
        runId: RUN_ID,
        ref: caseData.ref,
        value: { payload: 1 },
      })
      const outsideAfterProduction = existsSync(join(outside, caseData.ref))
      const mutant =
        production.ok === false && production.reason === "unsafe-path"
          ? (() => {
              writeFileSync(join(outside, caseData.ref), '{"escaped":true}\n')
              return { ok: true, status: "created", wrote: true, path: `${ARTIFACT_DIR}/${caseData.ref}` }
            })()
          : production
      return {
        production,
        mutant,
        observed: {
          outsideAfterProduction,
          outsideAfterMutant: existsSync(join(outside, caseData.ref)),
        },
      }
    })
  },
  "stored-packet-tamper-refused": (caseData) => {
    return withTempProject(({ project }) => {
      const packet = clone(HEALTHY.packet)
      const published = publishReviewPacket({
        project,
        packet,
        runId: RUN_ID,
        collectionStatus: "complete",
      })
      assert.equal(published.ok, true, JSON.stringify(published))
      const packetFile = join(project, ARTIFACT_DIR, "packet.json")
      const originalBytes = readFileSync(packetFile)
      const tampered = clone(packet)
      tampered.id = `${tampered.id}-tampered`
      writeFileSync(packetFile, JSON.stringify(tampered, null, 2) + "\n")
      const tamperedBytes = readFileSync(packetFile)
      const production = loadStoredReviewPacket({
        project,
        reference: `${RUN_ID}/packet.json`,
      })
      const mutant =
        production.ok === false && production.reason === "digest-mismatch"
          ? { ok: true, packet: tampered, manifest: null, receipts: [] }
          : production
      return {
        production,
        mutant,
        observed: {
          originalDigest: exactDigestOf(originalBytes),
          tamperedDigest: exactDigestOf(tamperedBytes),
          caseData,
        },
      }
    })
  },
  "cleanup-stale-plan-refused": (caseData) => {
    return withTempProject(({ project }) => {
      const initialPath = writeProjectFile(project, caseData.initialCacheFile, '{"a":1}\n')
      const plan = planCleanup({ project })
      assert.equal(plan.ok, true, JSON.stringify(plan))
      const addedPath = writeProjectFile(project, caseData.addedCacheFile, '{"b":1}\n')
      const production = applyCleanupPlan({ project, plan, approved: true })
      const productionFilesRemain = existsSync(initialPath) && existsSync(addedPath)
      const fresh = planCleanup({ project })
      assert.equal(fresh.ok, true, JSON.stringify(fresh))
      const mutant = applyCleanupPlan({ project, plan: fresh, approved: true })
      return {
        production,
        mutant,
        observed: {
          planDigest: plan.planDigest,
          currentDigest: fresh.planDigest,
          productionFilesRemain,
          mutantDeleted: Array.isArray(mutant.deleted) ? mutant.deleted.length : 0,
        },
      }
    })
  },
  "archive-manifest-tamper-refused": (caseData) => {
    const base = buildReleaseArchive({ root: REPO })
    const manifest = clone(base.manifest)
    const index = manifest.entries.length - 1
    const originalDigest = base.manifest.entries[index].sha256
    manifest.entries[index].sha256 = originalDigest === "0".repeat(64) ? "f".repeat(64) : "0".repeat(64)
    const encoded = encodeArchive({
      manifest,
      files: base.files,
      archiveName: base.filename,
    })
    const production = verifyArchiveBytes(encoded.archiveBytes, {
      checksumText: encoded.checksumText,
      requireChecksum: true,
    })
    const mutant =
      production.ok === false ? { ok: true, findings: [] } : production
    return {
      production,
      mutant,
      observed: {
        originalDigest,
        tamperedDigest: manifest.entries[index].sha256,
        caseData,
      },
    }
  },
  "equivalent-gate-results-fallback": (caseData) => {
    const receipt = receiptWithResults([{ id: "run-provenance", outcome: "pass" }])
    const context = gateContext(
      { required: caseData.required, trusted: true, subject: "match", policy: "match", inputs: "match" },
      receipt,
    )
    const production = evaluateGate(context)
    const malformed = clone(receipt)
    malformed.results = "not-an-array"
    const structural = validateReceipt(malformed, {
      trustedProducers: [PRODUCER_KEY],
      subject: receipt.subject.tree,
      policyDigest: receipt.policy_digest,
      inputs: receipt.inputs,
    })
    const invalidGate = evaluateGate({ ...context, receipts: [malformed] })
    const mutant = {
      ...production,
      reasons: clone(production.reasons),
      predicates: clone(production.predicates),
    }
    return {
      production,
      mutant,
      observed: {
        structuralRejected:
          structural.ok === false && structural.errors.some((error) => error.code === "malformed_results"),
        invalidDecision: invalidGate.decision,
        equivalenceProbe:
          production.decision === "allow" &&
          structural.ok === false &&
          invalidGate.decision !== "allow",
        mutantDiffers: false,
        authorityEqual: canonical(production) === canonical(mutant),
      },
    }
  },
  "excluded-diagnostic-detail-text": (caseData) => {
    const production = classifyListBound({ total: 0, limit: caseData.limit })
    const mutant = { ...production, detail: "" }
    return {
      production,
      mutant,
      observed: {
        authorityEqual:
          production.ok === mutant.ok && production.reason === mutant.reason,
        detailDiffers: production.detail.length > 0 && mutant.detail === "",
        mutantDiffers: JSON.stringify(production) !== JSON.stringify(mutant),
      },
    }
  },
  "excluded-invalid-limit-truncated-flag": (caseData) => {
    const production = classifyListBound({ total: 0, limit: caseData.limit })
    const mutant = { ...production, truncated: true }
    return {
      production,
      mutant,
      observed: {
        authorityEqual:
          production.ok === mutant.ok &&
          production.reason === mutant.reason &&
          production.limit === mutant.limit &&
          production.total === mutant.total,
        truncatedDiffers: production.truncated === false && mutant.truncated === true,
        mutantDiffers: JSON.stringify(production) !== JSON.stringify(mutant),
      },
    }
  },
}

// --- independent oracles ----------------------------------------------------

function detectedOracle(code, checkProduction, checkMutant) {
  return (result, entry, context) => {
    if (context.side === "production") {
      if (checkProduction(result, entry, context)) return { ok: true, code: "ok" }
      return { ok: false, code }
    }
    if (checkMutant(result, entry, context)) return { ok: false, code }
    return { ok: true, code: "ok" }
  }
}

const ORACLES = {
  "cleanup-approval-bypass": detectedOracle(
    "authorization-required",
    (result, entry, context) =>
      result.ok === false &&
      result.reason === "approval-required" &&
      result.marker === "approval-required" &&
      result.wrote === false &&
      Array.isArray(result.deleted) &&
      result.deleted.length === 0 &&
      context.observed.productionFileExists === true,
    (result) =>
      result.ok === true ||
      result.wrote === true ||
      (Array.isArray(result.deleted) && result.deleted.length > 0),
  ),
  "migrated-gate-omitted-required": detectedOracle(
    "required-predicate-missing",
    (result, entry) =>
      entry.case.results.length === 0 &&
      result.decision === "incomplete" &&
      hasCode(result, "missing_required_predicate"),
    (result) => result.decision === "allow" || !hasCode(result, "missing_required_predicate"),
  ),
  "migrated-review-omitted-required-check": detectedOracle(
    "required-check-missing",
    (result, entry) =>
      result.decision === "incomplete" &&
      hasCode(result, "missing_required_predicate") &&
      entry.case.requiredChecks.includes("unit-tests") &&
      !entry.case.results.some((item) => item.id === "unit-tests" && item.outcome === "pass"),
    (result) => result.decision === "allow" || !hasCode(result, "missing_required_predicate"),
  ),
  "gate-monotonicity-fail": detectedOracle(
    "gate-monotonicity-violated",
    (result, entry, context) =>
      context.observed.baseDecision === "allow" &&
      result.decision === "deny" &&
      hasCode(result, "required_predicate_failed"),
    (result) => result.decision === "allow",
  ),
  "stale-subject-rejected": detectedOracle(
    "stale-evidence-rejected",
    (result, entry) =>
      entry.case.subject === "stale" &&
      result.decision === "incomplete" &&
      hasCode(result, "invalid_evidence"),
    (result) => result.decision === "allow" || !hasCode(result, "invalid_evidence"),
  ),
  "untrusted-producer-rejected": detectedOracle(
    "untrusted-producer-rejected",
    (result, entry) =>
      entry.case.trusted === false &&
      result.decision === "incomplete" &&
      hasCode(result, "invalid_evidence"),
    (result) => result.decision === "allow" || !hasCode(result, "invalid_evidence"),
  ),
  "recovery-target-mismatch": detectedOracle(
    "recovery-not-verified",
    (result, entry, context) =>
      context.observed.expected.outcome === "recovery-required" &&
      result.outcome === "recovery-required" &&
      result.verified === false &&
      result.affectedTargets.includes(entry.case.targets[0].target),
    (result) => result.verified === true || result.outcome === "verified",
  ),
  "restoration-drift-refused": detectedOracle(
    "rollback-drift-rejected",
    (result, entry, context) =>
      context.observed.drift === true &&
      result.decision === "refused" &&
      Array.isArray(result.diagnostics) &&
      result.diagnostics.some((item) => item.code === "rollback-drift") &&
      Array.isArray(result.operations) &&
      result.operations.length === 0,
    (result) =>
      result.decision === "rollback" ||
      (Array.isArray(result.operations) && result.operations.length > 0),
  ),
  "unmanaged-overwrite-refused": detectedOracle(
    "unmanaged-overwrite-rejected",
    (result, entry) =>
      entry.case.observed[Object.keys(entry.case.observed)[0]].unmanaged === true &&
      result.decision !== "apply" &&
      result.transaction === null &&
      !(result.operations ?? []).some(
        (operation) =>
          operation.target === Object.keys(entry.case.observed)[0] &&
          ["create-link", "replace-managed"].includes(operation.action),
      ),
    (result) => result.decision === "apply" || result.transaction !== null,
  ),
  "lock-unknown-liveness-refused": detectedOracle(
    "lock-ownership-not-proven",
    (result, entry) =>
      entry.case.liveness !== "dead" &&
      result.decision !== "reclaimed" &&
      result.ok === false &&
      ["restore", "refuse"].includes(result.decision),
    (result) => result.decision === "reclaimed" || result.ok === true,
  ),
  "profile-visibility-required-preserved": detectedOracle(
    "required-policy-overridden",
    (result, entry) => {
      const profile = entry.case.profile
      const expectedRequired = requiredInputs(profile)
      for (const expected of expectedRequired) {
        const match = (result.required ?? []).find(
          (item) => item.skill === expected.skill && item.gate === expected.gate,
        )
        if (!match || match.required !== true || match.enforced !== true) return false
        const visibility = visibilityFor(profile, expected.skill)
        const expectedStatus =
          visibility === "disabled" ? "blocked" : visibility === "manual" ? "missing" : "planned"
        if (match.visibility !== visibility || match.status !== expectedStatus) return false
        if (visibility === "disabled") {
          if (result.readiness?.blocking !== true || result.readiness?.requiredSatisfied !== false) {
            return false
          }
        }
      }
      return true
    },
    (result, entry) => {
      const profile = entry.case.profile
      for (const expected of requiredInputs(profile)) {
        const match = (result.required ?? []).find(
          (item) => item.skill === expected.skill && item.gate === expected.gate,
        )
        const visibility = visibilityFor(profile, expected.skill)
        if (!match || match.required !== true || match.enforced !== true) return true
        const expectedStatus =
          visibility === "disabled" ? "blocked" : visibility === "manual" ? "missing" : "planned"
        if (match.status !== expectedStatus) return true
      }
      if (result.readiness?.ready === true && requiredInputs(profile).some((item) => visibilityFor(profile, item.skill) === "disabled")) {
        return true
      }
      return false
    },
  ),
  "adapter-identical-idempotent": detectedOracle(
    "idempotent-required",
    (result, entry, context) =>
      context.observed.first.ok === true &&
      result.ok === true &&
      result.status === "idempotent" &&
      result.wrote === false &&
      result.exactByteDigest === exactDigestOf(context.observed.bytes) &&
      result.canonicalJsonDigest === exactDigestOf(context.observed.canonicalDigest),
    (result) => result.ok !== true || result.status !== "idempotent",
  ),
  "adapter-same-id-conflict": detectedOracle(
    "content-conflict-required",
    (result, entry, context) =>
      context.observed.canonicalDiffers === true &&
      result.ok === false &&
      result.reason === "content-conflict" &&
      result.marker === "conflict" &&
      Buffer.compare(context.observed.bytesBefore, context.observed.bytesAfter) === 0,
    (result) => result.ok === true || result.reason !== "content-conflict",
  ),
  "adapter-corrupt-record-refused": detectedOracle(
    "corrupt-record-rejected",
    (result, entry, context) => {
      let parseFailed = false
      try {
        JSON.parse(context.observed.rawBytes)
      } catch {
        parseFailed = true
      }
      return (
        parseFailed &&
        result.ok === false &&
        result.reason === "corrupt" &&
        result.marker === "corrupt"
      )
    },
    (result) => result.ok === true,
  ),
  "adapter-missing-record-refused": detectedOracle(
    "missing-record-rejected",
    (result, entry, context) =>
      context.observed.fileExists === false &&
      result.ok === false &&
      result.reason === "missing" &&
      result.marker === "missing",
    (result) => result.ok === true,
  ),
  "adapter-truncated-list-refused": detectedOracle(
    "truncated-list-rejected",
    (result, entry) =>
      entry.case.count > entry.case.limit &&
      result.ok === false &&
      result.reason === "list-limit-exceeded" &&
      result.marker === "list-limit" &&
      result.truncated === true &&
      result.total === entry.case.count,
    (result) => result.ok === true || result.truncated !== true,
  ),
  "adapter-truncated-read-refused": detectedOracle(
    "size-exceeded-rejected",
    (result, entry, context) =>
      context.observed.byteLength > context.observed.maxBytes &&
      result.ok === false &&
      result.reason === "size-exceeded" &&
      result.marker === "size-exceeded",
    (result) => result.ok === true,
  ),
  "adapter-unsupported-version-refused": detectedOracle(
    "unsupported-version-rejected",
    (result, entry, context) =>
      entry.case.schemaVersion !== "1.0.0" &&
      context.observed.fileExists === false &&
      result.ok === false &&
      result.reason === "unsupported-version" &&
      result.marker === "unsupported-version",
    (result) => result.ok === true,
  ),
  "adapter-symlink-escape-refused": detectedOracle(
    "unsafe-path-rejected",
    (result, entry, context) =>
      context.observed.outsideAfterProduction === false &&
      result.ok === false &&
      result.reason === "unsafe-path" &&
      result.marker === "unsafe-path",
    (result) => result.ok === true || result.wrote === true,
  ),
  "stored-packet-tamper-refused": detectedOracle(
    "stored-packet-tamper-rejected",
    (result, entry, context) =>
      context.observed.originalDigest !== context.observed.tamperedDigest &&
      result.ok === false &&
      result.reason === "digest-mismatch" &&
      result.marker === "corrupt",
    (result) => result.ok === true,
  ),
  "cleanup-stale-plan-refused": detectedOracle(
    "plan-stale-rejected",
    (result, entry, context) =>
      context.observed.planDigest !== context.observed.currentDigest &&
      context.observed.productionFilesRemain === true &&
      result.ok === false &&
      result.reason === "plan-stale" &&
      result.marker === "plan-stale" &&
      result.wrote === false &&
      Array.isArray(result.deleted) &&
      result.deleted.length === 0,
    (result) =>
      result.ok === true ||
      (Array.isArray(result.deleted) && result.deleted.length > 0),
  ),
  "archive-manifest-tamper-refused": detectedOracle(
    "archive-tamper-rejected",
    (result, entry, context) =>
      context.observed.originalDigest !== context.observed.tamperedDigest &&
      result.ok === false &&
      Array.isArray(result.findings) &&
      result.findings.length > 0,
    (result) => result.ok === true || !Array.isArray(result.findings) || result.findings.length === 0,
  ),
  "equivalent-gate-results-fallback": (result, entry, context) => {
    const expectedDecision = entry.case.required.length === 1 ? "allow" : "incomplete"
    if (
      context.observed.structuralRejected !== true ||
      context.observed.equivalenceProbe !== true
    ) {
      return { ok: false, code: "equivalent-dead-fallback" }
    }
    if (
      result.decision !== expectedDecision ||
      (result.decision === "allow" && result.reasons.length !== 0) ||
      result.predicates["run-provenance"] !== "pass"
    ) {
      return { ok: false, code: "equivalent-dead-fallback" }
    }
    return { ok: true, code: "ok" }
  },
  "excluded-diagnostic-detail-text": (result, entry, context) => {
    if (
      result.ok !== false ||
      result.reason !== "invalid-limit" ||
      context.observed.authorityEqual !== true ||
      context.observed.detailDiffers !== true
    ) {
      return { ok: false, code: "excluded-diagnostic-text" }
    }
    return { ok: true, code: "ok" }
  },
  "excluded-invalid-limit-truncated-flag": (result, entry, context) => {
    if (
      result.ok !== false ||
      result.reason !== "invalid-limit" ||
      context.observed.authorityEqual !== true ||
      context.observed.truncatedDiffers !== true
    ) {
      return { ok: false, code: "excluded-refusal-diagnostic" }
    }
    return { ok: true, code: "ok" }
  },
}

// --- fixture contract and detection tests -----------------------------------

test("mutation seed fixture is machine-readable, exact, has no threshold and reuses the frozen baseline by reference", () => {
  assert.equal(FIXTURE.schema, "mutation-seeds-v1")
  assert.equal(FIXTURE.version, 1)
  assert.equal(Object.hasOwn(FIXTURE, "threshold"), false)
  assert.equal(Object.hasOwn(FIXTURE, "score"), false)
  assert.doesNotMatch(FIXTURE_TEXT, /(?:\/tmp|\/private\/var|BEGIN [A-Z ]*PRIVATE KEY|api[_-]?key\s*[:=])/i)
  assert.doesNotMatch(FIXTURE_TEXT, /\b\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, "no timestamps in the seed fixture")

  const reuse = FIXTURE.baselineReuse
  const baselinePath = join(REPO, reuse.fixture)
  assert.equal(existsSync(baselinePath), true)
  assert.equal(sha256Hex(readFileSync(baselinePath)), reuse.sha256)
  const baseline = JSON.parse(readFileSync(baselinePath, "utf8"))
  const baselineIds = new Set(baseline.mutants.map((mutant) => mutant.id))
  assert.equal(reuse.mutantIds.length, 21)
  for (const id of reuse.mutantIds) assert.equal(baselineIds.has(id), true, id)
  assert.equal(baseline.mutants.length, 21)

  const seedIds = new Set()
  const categories = new Set()
  for (const seed of FIXTURE.seeds) {
    assert.equal(typeof seed.id, "string")
    assert.equal(seedIds.has(seed.id), false, `duplicate seed ${seed.id}`)
    seedIds.add(seed.id)
    assert.equal(reuse.mutantIds.includes(seed.id), false, `baseline seed duplicated: ${seed.id}`)
    categories.add(seed.category)
    assert.ok(EVALUATORS[seed.id], `missing evaluator for ${seed.id}`)
    assert.ok(ORACLES[seed.id], `missing oracle for ${seed.id}`)
    assert.ok(seed.predicate.length > 5 && seed.mutantModel.length > 5, seed.id)
    assert.ok(seed.expected.rationale.length > 20, seed.id)
    assert.ok(["detected", "equivalent", "excluded"].includes(seed.expected.outcome), seed.id)
    assert.ok(seed.expected.production.length > 3, seed.id)
    assert.ok(seed.expected.oracleCode.length > 3, seed.id)
    if (seed.expected.outcome === "detected") {
      assert.equal(seed.expected.mutant, "rejected", seed.id)
    } else if (seed.expected.outcome === "equivalent") {
      assert.equal(seed.expected.mutant, "equivalent", seed.id)
    } else {
      assert.equal(seed.expected.mutant, "excluded", seed.id)
    }
    if (seed.origin === "stryker-pilot-survivor") {
      assert.ok(seed.strykerSurvivor, seed.id)
      const sourcePath = join(REPO, seed.strykerSurvivor.file)
      assert.equal(existsSync(sourcePath), true, seed.strykerSurvivor.file)
      const lines = readFileSync(sourcePath, "utf8").split("\n").length
      assert.ok(
        seed.strykerSurvivor.line >= 1 && seed.strykerSurvivor.line <= lines,
        `${seed.id}: line outside ${seed.strykerSurvivor.file}`,
      )
      assert.ok(seed.strykerSurvivor.mutator.length > 2, seed.id)
    }
  }
  assert.deepEqual([...categories].sort(), [...FIXTURE.requiredCategories].sort())
})

test("every chosen seeded mutant is detected or explicitly justified with no silent survivor", () => {
  const actual = { total: 0, detected: 0, equivalent: 0, excluded: 0 }
  for (const seed of FIXTURE.seeds) {
    const evaluated = EVALUATORS[seed.id](seed.case)
    assert.ok(isRecord(evaluated) && isRecord(evaluated.observed), `${seed.id}: evaluator result`)
    const productionCheck = ORACLES[seed.id](evaluated.production, seed, {
      observed: evaluated.observed,
      side: "production",
    })
    const mutantCheck = ORACLES[seed.id](evaluated.mutant, seed, {
      observed: evaluated.observed,
      side: "mutant",
    })
    actual.total += 1
    if (seed.expected.outcome === "detected") {
      assert.equal(
        productionCheck.ok,
        true,
        `${seed.id}: production must satisfy the independent oracle (${productionCheck.code})`,
      )
      assert.equal(
        mutantCheck.ok,
        false,
        `${seed.id}: seeded mutant must be rejected by the independent oracle`,
      )
      assert.equal(mutantCheck.code, seed.expected.oracleCode, seed.id)
      assert.notEqual(
        JSON.stringify(evaluated.mutant),
        JSON.stringify(evaluated.production),
        `${seed.id}: mutant must differ from production`,
      )
      actual.detected += 1
    } else if (seed.expected.outcome === "equivalent") {
      assert.equal(
        productionCheck.ok,
        true,
        `${seed.id}: production must satisfy the equivalent oracle (${productionCheck.code})`,
      )
      assert.equal(
        mutantCheck.ok,
        true,
        `${seed.id}: equivalent mutant must remain acceptable (${mutantCheck.code})`,
      )
      assert.match(seed.expected.rationale, /equivalent/i)
      assert.equal(evaluated.observed.equivalenceProbe, true, seed.id)
      assert.equal(evaluated.observed.mutantDiffers, false, seed.id)
      assert.equal(evaluated.observed.authorityEqual, true, seed.id)
      actual.equivalent += 1
    } else {
      assert.equal(
        productionCheck.ok,
        true,
        `${seed.id}: production must satisfy the refusal oracle (${productionCheck.code})`,
      )
      assert.equal(
        mutantCheck.ok,
        true,
        `${seed.id}: excluded survivor must be explicitly accounted for (${mutantCheck.code})`,
      )
      assert.match(seed.expected.rationale, /excluded/i)
      assert.equal(evaluated.observed.authorityEqual, true, seed.id)
      assert.equal(evaluated.observed.mutantDiffers, true, seed.id)
      assert.notEqual(
        JSON.stringify(evaluated.mutant),
        JSON.stringify(evaluated.production),
        `${seed.id}: excluded survivor must be a real non-authoritative difference`,
      )
      actual.excluded += 1
    }
  }
  assert.deepEqual(actual, FIXTURE.summary)
})

test("classification helper oracle is independent from the adapter result shape", () => {
  const boundary = classifyListBound({ total: 3, limit: 2 })
  assert.equal(boundary.ok, false)
  assert.equal(boundary.reason, "list-limit-exceeded")
  assert.equal(boundary.truncated, true)
  const exact = classifyListBound({ total: 2, limit: 2 })
  assert.equal(exact.ok, true)
  assert.equal(exact.truncated, false)
  assert.notEqual(canonical(VALID_RECEIPT), canonical(HEALTHY.packet))
})

test("targeted mutation fixtures are isolated, cleaned up and leave repository state untouched", () => {
  assert.equal(activeRoots.size, 0, [...activeRoots].join(", "))
  assert.equal(existsSync(join(REPO, ".peritia")), INITIAL_REPO_PERITIA)
  assert.equal(existsSync(join(REPO, ".stryker-tmp")), false)
})
