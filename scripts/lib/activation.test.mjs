import test from "node:test"
import assert from "node:assert/strict"
import { spawn, spawnSync } from "node:child_process"
import {
  chmodSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { setTimeout as delay } from "node:timers/promises"
import {
  ACTIVATION_BACKUP_PATH,
  ACTIVATION_JOURNAL_KIND,
  ACTIVATION_JOURNAL_PATH,
  ACTIVATION_JOURNAL_VERSION,
  ACTIVATION_LOCK_KIND,
  ACTIVATION_LOCK_PATH,
  ACTIVATION_RECEIPT_PATH,
  ACTIVATION_SCHEMA_VERSION,
  activationDigest,
  assessActivationJournal,
  buildActivationJournal,
  buildActivationLockOwner,
  buildFailedActivationReceipt,
  classifyActivationLockObservation,
  classifyActivationPathChain,
  classifyActivationRecovery,
  classifyActivationTargetObservation,
  classifyActivationTargetRevalidation,
  decideActivationCreateSemantics,
  evaluateActivationApply,
  isSafeNativeTarget,
  isSafeRelativeActivationTarget,
  parseActivationBackup,
  parseActivationJournal,
  parseActivationLockOwner,
  parseActivationReceipt,
  planActivationRollback,
  reconcileActivationJournal,
  recoveryExpectedFromPreimage,
  summarizeActivationState,
  verifyActivationLockClaim,
  withActivationJournalPhase,
} from "../../src/capabilities/profiles/activation.ts"
import { resolveCapabilityProfile } from "../../src/capabilities/profiles/resolver.ts"
import {
  acquireActivationLock,
  releaseActivationLock,
  runActivationApply,
  runActivationRollback,
} from "./activation-io.mjs"

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, "..", "..")
const applyScript = join(repo, "scripts", "activation-apply.mjs")
const rollbackScript = join(repo, "scripts", "activation-rollback.mjs")
const profileScript = join(repo, "scripts", "capability-profile.mjs")
const doctorScript = join(repo, "scripts", "project-doctor.mjs")
const activationSource = join(repo, "src", "capabilities", "profiles", "activation.ts")
const coreSkills = ["find-blind-spots", "implement-from-prompt", "review-code"]
const FIXED_CREATED_AT = "2026-12-18T00:00:00.000Z"
const ROLLBACK_CREATED_AT = "2026-12-18T00:00:01.000Z"

function run(script, args, { cwd = repo, env = process.env } = {}) {
  return spawnSync(process.execPath, [script, ...args], { cwd, encoding: "utf8", env })
}

function tempRoot(prefix) {
  return mkdtempSync(join(tmpdir(), prefix))
}

function writeProfile(project, profile = { version: 1, extends: "core" }) {
  mkdirSync(join(project, ".peritia"), { recursive: true })
  writeFileSync(join(project, ".peritia", "profile.json"), `${JSON.stringify(profile, null, 2)}\n`)
}

function makeProject(base, name = "project", profile = { version: 1, extends: "core" }) {
  const project = join(base, name)
  mkdirSync(project, { recursive: true })
  writeProfile(project, profile)
  return project
}

function planDigest(project) {
  const result = run(profileScript, ["--project", project, "--json"])
  const report = JSON.parse(result.stdout)
  assert.ok(report.digest.startsWith("sha256:"), "plan digest should be present")
  return report.digest
}

function computedApplyDigest(project, env = process.env) {
  const refused = run(
    applyScript,
    [
      "--project",
      project,
      "--plan-digest",
      "sha256:0000000000000000000000000000000000000000000000000000000000000000",
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ],
    { env },
  )
  assert.equal(refused.status, 1, refused.stderr)
  const output = JSON.parse(refused.stdout)
  assert.equal(output.status, "refused")
  return output.computedPlanDigest
}

function snapshotTree(dir) {
  const entries = []
  const walk = (current, rel) => {
    for (const entry of readdirSync(current, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      const path = join(current, entry.name)
      const name = rel ? `${rel}/${entry.name}` : entry.name
      if (entry.isSymbolicLink()) {
        entries.push([name, "symlink", readlinkSync(path)])
      } else if (entry.isDirectory()) {
        entries.push([name, "dir"])
        walk(path, name)
      } else if (entry.isFile()) {
        entries.push([name, "file", readFileSync(path, "utf8")])
      } else {
        const stat = lstatSync(path)
        entries.push([name, "other", stat.isFIFO() ? "fifo" : "special"])
      }
    }
  }
  walk(dir, "")
  return entries
}

function existingOutcomes(project) {
  const outcomes = {}
  for (const id of coreSkills) {
    const target = join(project, ".opencode", "skills", id)
    if (!existsSync(target) && !isSymlink(target)) {
      outcomes[id] = "missing"
    } else if (isSymlink(target)) {
      outcomes[id] = ["symlink", readlinkSync(target)]
    } else {
      outcomes[id] = "other"
    }
  }
  return outcomes
}

function isSymlink(path) {
  try {
    return lstatSync(path).isSymbolicLink()
  } catch {
    return false
  }
}

function skill(id, overrides = {}) {
  return {
    id,
    path: `/repo/skills/${id}`,
    version: null,
    digest: null,
    dependencies: [],
    ...overrides,
  }
}

function baseFacts(overrides = {}) {
  return {
    profile: { version: 1, enabled: ["alpha"] },
    skills: [skill("alpha"), skill("beta")],
    capabilities: {},
    identity: {},
    observed: { targets: {} },
    hosts: null,
    ...overrides,
  }
}

function appliedObservation(target, source, skillId, overrides = {}) {
  return {
    targets: {
      [target]: {
        kind: "symlink",
        target: source,
        skillId,
        managed: true,
        dangling: false,
        ...overrides,
      },
    },
  }
}

// --- pure model -------------------------------------------------------------

test("pure activation module is strict, effect-free and digest-stable", () => {
  const source = readFileSync(activationSource, "utf8")
  assert.doesNotMatch(
    source,
    /from\s+["'](?:node:)?(?:fs|fs\/promises|child_process|http|https|net|tls|dgram|os|process|worker_threads|timers|cluster|vm|v8|readline|inspector)(?:\/[^"']*)?["']/,
  )
  assert.doesNotMatch(source, /\bfetch\s*\(/)
  assert.doesNotMatch(source, /\bDate\.now\b|\bnew Date\b|\bMath\.random\b|\bprocess\./)
  assert.doesNotMatch(source, /randomUUID|randomBytes/)
  const imports = [...source.matchAll(/from\s+"([^"]+)"/g)].map((match) => match[1]).sort()
  assert.deepEqual(imports, ["./model.ts", "./resolver.ts", "node:crypto"].sort())

  const facts = baseFacts()
  const resolution = resolveCapabilityProfile(facts)
  const input = {
    facts,
    approval: { planDigest: resolution.digest, yes: true },
    createdAt: FIXED_CREATED_AT,
    prior: { receipt: null, backup: null },
  }
  const first = evaluateActivationApply(input)
  const second = evaluateActivationApply(input)
  assert.deepEqual(first, second)
  assert.equal(first.decision, "apply")
  assert.equal(first.transaction.receipt.digest, second.transaction.receipt.digest)
  assert.equal(first.transaction.backup.digest, second.transaction.backup.digest)
})

test("pure apply requires exact digest and yes, refusing stale/missing/blocking/conflict/unknown with no transaction", () => {
  const facts = baseFacts()
  const digest = resolveCapabilityProfile(facts).digest
  const make = (approval, overrides = {}) =>
    evaluateActivationApply({
      facts: { ...facts, ...overrides },
      approval,
      createdAt: FIXED_CREATED_AT,
      prior: { receipt: null, backup: null },
    })

  const missing = make({ planDigest: null, yes: true })
  assert.equal(missing.decision, "refused")
  assert.equal(missing.transaction, null)
  assert.ok(missing.diagnostics.some((item) => item.code === "approval-plan-digest-missing"))

  const noYes = make({ planDigest: digest, yes: false })
  assert.equal(noYes.decision, "refused")
  assert.ok(noYes.diagnostics.some((item) => item.code === "approval-not-confirmed"))

  const stale = make({ planDigest: "sha256:deadbeef", yes: true })
  assert.equal(stale.decision, "refused")
  assert.ok(stale.diagnostics.some((item) => item.code === "plan-digest-mismatch"))
  assert.equal(stale.transaction, null)

  const blockingFacts = baseFacts({ profile: { version: 1, enabled: ["missing-skill"] } })
  const blockingDigest = resolveCapabilityProfile(blockingFacts).digest
  const blocking = evaluateActivationApply({
    facts: blockingFacts,
    approval: { planDigest: blockingDigest, yes: true },
    createdAt: FIXED_CREATED_AT,
    prior: { receipt: null, backup: null },
  })
  assert.equal(blocking.decision, "refused")
  assert.ok(blocking.diagnostics.some((item) => item.code === "plan-blocking"))
  assert.ok(blocking.diagnostics.some((item) => item.code === "skill-unknown"))
  assert.equal(blocking.transaction, null)

  const conflicting = baseFacts({
    observed: {
      targets: {
        ".opencode/skills/alpha": { kind: "file", unmanaged: true },
      },
    },
  })
  const conflictDigest = resolveCapabilityProfile(conflicting).digest
  const conflict = evaluateActivationApply({
    facts: conflicting,
    approval: { planDigest: conflictDigest, yes: true },
    createdAt: FIXED_CREATED_AT,
    prior: { receipt: null, backup: null },
  })
  assert.equal(conflict.decision, "refused")
  assert.ok(conflict.diagnostics.some((item) => item.code === "plan-conflict"))
  assert.ok(conflict.diagnostics.some((item) => item.code === "target-conflict"))
  assert.equal(conflict.transaction, null)

  const unknown = baseFacts({
    observed: {
      targets: {
        ".opencode/skills/alpha": { kind: "unknown", reason: "EACCES" },
      },
    },
  })
  const unknownDigest = resolveCapabilityProfile(unknown).digest
  const unknownResult = evaluateActivationApply({
    facts: unknown,
    approval: { planDigest: unknownDigest, yes: true },
    createdAt: FIXED_CREATED_AT,
    prior: { receipt: null, backup: null },
  })
  assert.equal(unknownResult.decision, "refused")
  assert.ok(unknownResult.diagnostics.some((item) => item.code === "target-unknown"))
  assert.equal(unknownResult.transaction, null)
})

test("pure apply preserves skip/preserve plans and builds deterministic create-link backup, postimage and schema 1.0.0 receipt", () => {
  const preserveFacts = baseFacts({
    observed: {
      targets: {
        ".opencode/skills/alpha": { kind: "directory", skillId: "alpha", unmanaged: true },
      },
    },
  })
  const preserveDigest = resolveCapabilityProfile(preserveFacts).digest
  const preserve = evaluateActivationApply({
    facts: preserveFacts,
    approval: { planDigest: preserveDigest, yes: true },
    createdAt: FIXED_CREATED_AT,
    prior: { receipt: null, backup: null },
  })
  assert.equal(preserve.decision, "noop")
  assert.equal(preserve.noopReason, "skip-only")
  assert.equal(preserve.transaction, null)
  assert.deepEqual(preserve.summary, { created: 0, replaced: 0, skipped: 0, preserved: 1 })
  assert.equal(preserve.operations[0].action, "preserve")

  const facts = baseFacts()
  const digest = resolveCapabilityProfile(facts).digest
  const applied = evaluateActivationApply({
    facts,
    approval: { planDigest: digest, yes: true },
    createdAt: FIXED_CREATED_AT,
    prior: { receipt: null, backup: null },
  })
  assert.equal(applied.decision, "apply")
  const { backup, receipt } = applied.transaction
  assert.equal(ACTIVATION_SCHEMA_VERSION, "1.0.0")
  assert.equal(backup.version, "1.0.0")
  assert.equal(backup.kind, "activation-backup")
  assert.equal(backup.createdAt, FIXED_CREATED_AT)
  assert.equal(backup.planDigest, digest)
  assert.deepEqual(backup.approval, { planDigest: digest, yes: true })
  assert.equal(backup.targets.length, 1)
  assert.deepEqual(backup.targets[0], {
    target: ".opencode/skills/alpha",
    host: "opencode",
    skillId: "alpha",
    action: "create-link",
    source: "/repo/skills/alpha",
    preimage: { kind: "missing" },
    managed: true,
  })
  assert.equal(parseActivationBackup(backup).value?.digest, backup.digest)
  assert.equal(receipt.version, "1.0.0")
  assert.equal(receipt.kind, "activation-receipt")
  assert.equal(receipt.status, "applied")
  assert.equal(receipt.backupDigest, backup.digest)
  assert.equal(receipt.backupPath, ACTIVATION_BACKUP_PATH)
  assert.deepEqual(receipt.summary, { created: 1, replaced: 0, skipped: 0, preserved: 0 })
  assert.equal(receipt.operations.length, 1)
  assert.equal(receipt.operations[0].action, "create-link")
  assert.equal(receipt.operations[0].outcome, "created")
  assert.deepEqual(receipt.postimage, {
    targets: {
      ".opencode/skills/alpha": {
        kind: "symlink",
        target: "/repo/skills/alpha",
        skillId: "alpha",
        managed: true,
        dangling: false,
      },
    },
  })
  assert.equal(receipt.postimageDigest, activationDigest(receipt.postimage))
  assert.equal(parseActivationReceipt(receipt).value?.digest, receipt.digest)
  assert.equal(isSafeNativeTarget(".opencode/skills/alpha", "opencode", "alpha"), true)
  assert.equal(isSafeNativeTarget(".opencode/skills/alpha", "claude", "alpha"), false)
  assert.equal(isSafeNativeTarget(".agents/skills/alpha", "opencode", "alpha"), false)
  assert.equal(isSafeNativeTarget(".opencode/skills/../alpha", "opencode", "../alpha"), false)
  assert.equal(isSafeRelativeActivationTarget(".github/skills/alpha"), true)
  assert.equal(isSafeRelativeActivationTarget(".agents/skills/alpha"), false)
})

test("pure replace-managed requires prior ownership and records the symlink preimage", () => {
  const initialFacts = baseFacts()
  const initialDigest = resolveCapabilityProfile(initialFacts).digest
  const initial = evaluateActivationApply({
    facts: initialFacts,
    approval: { planDigest: initialDigest, yes: true },
    createdAt: FIXED_CREATED_AT,
    prior: { receipt: null, backup: null },
  })

  const observed = {
    targets: {
      ".opencode/skills/alpha": {
        kind: "symlink",
        target: "/repo/skills/beta",
        skillId: "beta",
        managed: true,
        dangling: false,
      },
    },
  }
  const replaceFacts = baseFacts({ observed })
  const replaceDigest = resolveCapabilityProfile(replaceFacts).digest
  const unproven = evaluateActivationApply({
    facts: replaceFacts,
    approval: { planDigest: replaceDigest, yes: true },
    createdAt: FIXED_CREATED_AT,
    prior: { receipt: null, backup: null },
  })
  assert.equal(unproven.decision, "refused")
  assert.ok(unproven.diagnostics.some((item) => item.code === "managed-ownership-unproven"))

  const proven = evaluateActivationApply({
    facts: replaceFacts,
    approval: { planDigest: replaceDigest, yes: true },
    createdAt: FIXED_CREATED_AT,
    prior: { receipt: initial.transaction.receipt, backup: initial.transaction.backup },
  })
  assert.equal(proven.decision, "apply")
  const target = proven.transaction.backup.targets[0]
  assert.equal(target.action, "replace-managed")
  assert.equal(target.source, "/repo/skills/alpha")
  assert.deepEqual(target.preimage, {
    kind: "symlink",
    target: "/repo/skills/beta",
    skillId: "beta",
    managed: true,
    dangling: false,
  })
  assert.equal(proven.transaction.receipt.operations[0].outcome, "replaced")
  assert.equal(proven.transaction.receipt.summary.replaced, 1)
})

test("pure apply idempotence short-circuits matching applied postimages and refuses missing yes", () => {
  const facts = baseFacts()
  const digest = resolveCapabilityProfile(facts).digest
  const applied = evaluateActivationApply({
    facts,
    approval: { planDigest: digest, yes: true },
    createdAt: FIXED_CREATED_AT,
    prior: { receipt: null, backup: null },
  })
  const postObserved = appliedObservation(
    ".opencode/skills/alpha",
    "/repo/skills/alpha",
    "alpha",
  )
  const repeatFacts = baseFacts({ observed: postObserved })
  const repeat = evaluateActivationApply({
    facts: repeatFacts,
    approval: { planDigest: digest, yes: true },
    createdAt: FIXED_CREATED_AT,
    prior: { receipt: applied.transaction.receipt, backup: applied.transaction.backup },
  })
  assert.equal(repeat.decision, "noop")
  assert.equal(repeat.idempotent, true)
  assert.equal(repeat.noopReason, "idempotent")
  assert.equal(repeat.transaction, null)
  assert.equal(repeat.existingReceipt?.digest, applied.transaction.receipt.digest)

  const noYes = evaluateActivationApply({
    facts: repeatFacts,
    approval: { planDigest: digest, yes: false },
    createdAt: FIXED_CREATED_AT,
    prior: { receipt: applied.transaction.receipt, backup: applied.transaction.backup },
  })
  assert.equal(noYes.decision, "refused")
  assert.ok(noYes.diagnostics.some((item) => item.code === "approval-not-confirmed"))
  assert.equal(noYes.idempotent, false)

  const blockingRepeat = evaluateActivationApply({
    facts: baseFacts({
      profile: { version: 1, enabled: ["alpha", "ghost"] },
      observed: postObserved,
    }),
    approval: { planDigest: digest, yes: true },
    createdAt: FIXED_CREATED_AT,
    prior: { receipt: applied.transaction.receipt, backup: applied.transaction.backup },
  })
  assert.equal(blockingRepeat.decision, "refused")
  assert.equal(blockingRepeat.idempotent, false)
  assert.equal(blockingRepeat.transaction, null)
  assert.ok(blockingRepeat.diagnostics.some((item) => item.code === "plan-blocking"))
  assert.ok(blockingRepeat.diagnostics.some((item) => item.code === "skill-unknown"))

  const conflictRepeat = evaluateActivationApply({
    facts: baseFacts({
      observed: {
        targets: {
          ".opencode/skills/alpha": { kind: "file", unmanaged: true },
        },
      },
    }),
    approval: { planDigest: digest, yes: true },
    createdAt: FIXED_CREATED_AT,
    prior: { receipt: applied.transaction.receipt, backup: applied.transaction.backup },
  })
  assert.equal(conflictRepeat.decision, "refused")
  assert.equal(conflictRepeat.idempotent, false)
  assert.equal(conflictRepeat.transaction, null)
  assert.ok(conflictRepeat.diagnostics.some((item) => item.code === "plan-conflict"))
  assert.ok(conflictRepeat.diagnostics.some((item) => item.code === "target-conflict"))

  const newActionRepeat = evaluateActivationApply({
    facts: baseFacts({
      profile: { version: 1, enabled: ["alpha", "beta"] },
      observed: postObserved,
    }),
    approval: { planDigest: digest, yes: true },
    createdAt: FIXED_CREATED_AT,
    prior: { receipt: applied.transaction.receipt, backup: applied.transaction.backup },
  })
  assert.equal(newActionRepeat.decision, "refused")
  assert.equal(newActionRepeat.idempotent, false)
  assert.equal(newActionRepeat.transaction, null)
  assert.ok(newActionRepeat.diagnostics.some((item) => item.code === "plan-digest-mismatch"))
})

test("pure rollback plan restores/removes only applied targets, refuses drift with no operations and is a repeat no-op", () => {
  const facts = baseFacts()
  const digest = resolveCapabilityProfile(facts).digest
  const applied = evaluateActivationApply({
    facts,
    approval: { planDigest: digest, yes: true },
    createdAt: FIXED_CREATED_AT,
    prior: { receipt: null, backup: null },
  })
  const { backup, receipt } = applied.transaction
  const postObserved = appliedObservation(
    ".opencode/skills/alpha",
    "/repo/skills/alpha",
    "alpha",
  )

  const drift = planActivationRollback({
    receipt,
    backup,
    observed: {
      targets: {
        ".opencode/skills/alpha": {
          kind: "symlink",
          target: "/repo/skills/beta",
          skillId: "beta",
          managed: true,
          dangling: false,
        },
      },
    },
    createdAt: ROLLBACK_CREATED_AT,
  })
  assert.equal(drift.decision, "refused")
  assert.deepEqual(drift.operations, [])
  assert.equal(drift.updatedReceipt, null)
  assert.equal(drift.restoredPostimage, null)
  assert.ok(drift.diagnostics.some((item) => item.code === "rollback-drift"))

  const rollback = planActivationRollback({
    receipt,
    backup,
    observed: postObserved,
    createdAt: ROLLBACK_CREATED_AT,
  })
  assert.equal(rollback.decision, "rollback")
  assert.equal(rollback.operations.length, 1)
  assert.deepEqual(rollback.operations[0], {
    target: ".opencode/skills/alpha",
    host: "opencode",
    skillId: "alpha",
    action: "create-link",
    source: "/repo/skills/alpha",
    outcome: "removed",
  })
  assert.deepEqual(rollback.restoredPostimage, {
    targets: { ".opencode/skills/alpha": { kind: "missing" } },
  })
  assert.equal(rollback.updatedReceipt.status, "rolled_back")
  assert.equal(rollback.updatedReceipt.rollback.createdAt, ROLLBACK_CREATED_AT)
  assert.equal(rollback.updatedReceipt.rollback.postimageDigest, activationDigest(rollback.restoredPostimage))
  assert.equal(parseActivationReceipt(rollback.updatedReceipt).value?.status, "rolled_back")

  const noop = planActivationRollback({
    receipt: rollback.updatedReceipt,
    backup,
    observed: { targets: { ".opencode/skills/alpha": { kind: "missing" } } },
    createdAt: ROLLBACK_CREATED_AT,
  })
  assert.equal(noop.decision, "noop")
  assert.equal(noop.idempotent, true)
  assert.equal(noop.updatedReceipt, null)
  assert.equal(noop.operations[0].outcome, "removed")

  const restoredDrift = planActivationRollback({
    receipt: rollback.updatedReceipt,
    backup,
    observed: postObserved,
    createdAt: ROLLBACK_CREATED_AT,
  })
  assert.equal(restoredDrift.decision, "refused")
  assert.ok(restoredDrift.diagnostics.some((item) => item.code === "rollback-drift"))
})

test("pure rollback handles replaced managed preimages, missing/malformed/failed states, backup mismatch and unsafe targets", () => {
  const initialFacts = baseFacts()
  const initialDigest = resolveCapabilityProfile(initialFacts).digest
  const initial = evaluateActivationApply({
    facts: initialFacts,
    approval: { planDigest: initialDigest, yes: true },
    createdAt: FIXED_CREATED_AT,
    prior: { receipt: null, backup: null },
  })
  const replaceObserved = {
    targets: {
      ".opencode/skills/alpha": {
        kind: "symlink",
        target: "/repo/skills/beta",
        skillId: "beta",
        managed: true,
        dangling: false,
      },
    },
  }
  const replaceFacts = baseFacts({ observed: replaceObserved })
  const replaceDigest = resolveCapabilityProfile(replaceFacts).digest
  const replaced = evaluateActivationApply({
    facts: replaceFacts,
    approval: { planDigest: replaceDigest, yes: true },
    createdAt: FIXED_CREATED_AT,
    prior: { receipt: initial.transaction.receipt, backup: initial.transaction.backup },
  })
  const replaceRollback = planActivationRollback({
    receipt: replaced.transaction.receipt,
    backup: replaced.transaction.backup,
    observed: appliedObservation(".opencode/skills/alpha", "/repo/skills/alpha", "alpha"),
    createdAt: ROLLBACK_CREATED_AT,
  })
  assert.equal(replaceRollback.decision, "rollback")
  assert.equal(replaceRollback.operations[0].outcome, "restored")
  assert.deepEqual(replaceRollback.restoredPostimage.targets[".opencode/skills/alpha"], {
    kind: "symlink",
    target: "/repo/skills/beta",
    skillId: "beta",
    managed: true,
    dangling: false,
  })
  const replaceNoop = planActivationRollback({
    receipt: replaceRollback.updatedReceipt,
    backup: replaced.transaction.backup,
    observed: {
      targets: {
        ".opencode/skills/alpha": {
          kind: "symlink",
          target: "/repo/skills/beta",
          skillId: "beta",
          managed: true,
          dangling: false,
        },
      },
    },
    createdAt: ROLLBACK_CREATED_AT,
  })
  assert.equal(replaceNoop.decision, "noop")

  assert.ok(
    planActivationRollback({
      receipt: null,
      backup: null,
      observed: { targets: {} },
      createdAt: ROLLBACK_CREATED_AT,
    }).diagnostics.some((item) => item.code === "receipt-missing"),
  )
  const malformed = planActivationRollback({
    receipt: { kind: "activation-receipt" },
    backup: null,
    observed: { targets: {} },
    createdAt: ROLLBACK_CREATED_AT,
  })
  assert.equal(malformed.decision, "refused")
  assert.ok(malformed.diagnostics.some((item) => item.code === "receipt-malformed"))

  const failedReceipt = buildFailedActivationReceipt({
    planDigest: initialDigest,
    approval: { planDigest: initialDigest, yes: true },
    createdAt: FIXED_CREATED_AT,
    backupDigest: initial.transaction.backup.digest,
    error: "injected",
  })
  const failed = planActivationRollback({
    receipt: failedReceipt,
    backup: initial.transaction.backup,
    observed: { targets: {} },
    createdAt: ROLLBACK_CREATED_AT,
  })
  assert.equal(failed.decision, "refused")
  assert.ok(failed.diagnostics.some((item) => item.code === "receipt-not-applied"))

  const missingBackup = planActivationRollback({
    receipt: initial.transaction.receipt,
    backup: null,
    observed: { targets: {} },
    createdAt: ROLLBACK_CREATED_AT,
  })
  assert.equal(missingBackup.decision, "refused")
  assert.ok(missingBackup.diagnostics.some((item) => item.code === "backup-missing"))

  const alteredBackupBase = {
    ...initial.transaction.backup,
    createdAt: "2026-01-01T00:00:00.000Z",
  }
  delete alteredBackupBase.digest
  const alteredBackup = {
    ...alteredBackupBase,
    digest: activationDigest(alteredBackupBase),
  }
  const backupMismatch = planActivationRollback({
    receipt: initial.transaction.receipt,
    backup: alteredBackup,
    observed: { targets: {} },
    createdAt: ROLLBACK_CREATED_AT,
  })
  assert.equal(backupMismatch.decision, "refused")
  assert.ok(backupMismatch.diagnostics.some((item) => item.code === "backup-mismatch"))

  const unsafeBackupBase = {
    ...initial.transaction.backup,
    targets: [
      {
        ...initial.transaction.backup.targets[0],
        target: ".agents/skills/alpha",
      },
    ],
  }
  delete unsafeBackupBase.digest
  const unsafeBackup = { ...unsafeBackupBase, digest: activationDigest(unsafeBackupBase) }
  const unsafePostimage = {
    targets: {
      ".agents/skills/alpha": {
        kind: "symlink",
        target: "/repo/skills/alpha",
        skillId: "alpha",
        managed: true,
        dangling: false,
      },
    },
  }
  const unsafeReceiptBase = {
    ...initial.transaction.receipt,
    backupDigest: unsafeBackup.digest,
    postimage: unsafePostimage,
    postimageDigest: activationDigest(unsafePostimage),
  }
  delete unsafeReceiptBase.digest
  const unsafeReceipt = { ...unsafeReceiptBase, digest: activationDigest(unsafeReceiptBase) }
  const unsafe = planActivationRollback({
    receipt: unsafeReceipt,
    backup: unsafeBackup,
    observed: { targets: {} },
    createdAt: ROLLBACK_CREATED_AT,
  })
  assert.equal(unsafe.decision, "refused")
  assert.ok(unsafe.diagnostics.some((item) => item.code === "target-unsafe"))
})

test("pure recovery classification verifies only matching expected preimage/applied postimage and lists mismatches and read errors", () => {
  const source = readFileSync(activationSource, "utf8")
  assert.doesNotMatch(source, /\bfetch\s*\(/)
  assert.doesNotMatch(source, /\bDate\.now\b|\bnew Date\b|\bMath\.random\b|\bprocess\./)

  const verifiedPreimage = classifyActivationRecovery({
    expectedState: "preimage",
    errors: ["original apply error"],
    targets: [
      {
        target: ".opencode/skills/alpha",
        expected: recoveryExpectedFromPreimage({ kind: "missing" }),
        observed: { kind: "absent" },
      },
      {
        target: ".claude/skills/beta",
        expected: recoveryExpectedFromPreimage({
          kind: "symlink",
          target: "/repo/skills/old-beta",
          skillId: "beta",
          managed: true,
          dangling: false,
        }),
        observed: { kind: "symlink", target: "/repo/skills/old-beta" },
      },
    ],
  })
  assert.equal(verifiedPreimage.outcome, "verified")
  assert.equal(verifiedPreimage.verified, true)
  assert.equal(verifiedPreimage.expectedState, "preimage")
  assert.deepEqual(verifiedPreimage.affectedTargets, [])
  assert.deepEqual(verifiedPreimage.errors, ["original apply error"])
  assert.equal(verifiedPreimage.targets.length, 2)
  assert.equal(verifiedPreimage.targets.every((item) => item.verified), true)
  assert.ok(verifiedPreimage.nextSteps.length > 0)
  assert.deepEqual(
    verifiedPreimage,
    classifyActivationRecovery({
      expectedState: "preimage",
      errors: ["original apply error"],
      targets: [
        {
          target: ".claude/skills/beta",
          expected: { kind: "symlink", target: "/repo/skills/old-beta" },
          observed: { kind: "symlink", target: "/repo/skills/old-beta" },
        },
        {
          target: ".opencode/skills/alpha",
          expected: { kind: "absent" },
          observed: { kind: "absent" },
        },
      ],
    }),
    "classification is deterministic and order-independent",
  )

  const verifiedApplied = classifyActivationRecovery({
    expectedState: "applied-postimage",
    targets: [
      {
        target: ".opencode/skills/alpha",
        expected: { kind: "symlink", target: "/repo/skills/alpha" },
        observed: { kind: "symlink", target: "/repo/skills/alpha" },
      },
    ],
  })
  assert.equal(verifiedApplied.outcome, "verified")
  assert.equal(verifiedApplied.verified, true)

  const mismatches = [
    [
      "absent preimage but symlink remains",
      { kind: "absent" },
      { kind: "symlink", target: "/repo/skills/alpha" },
    ],
    ["symlink target mismatch", { kind: "symlink", target: "/repo/skills/old" }, { kind: "symlink", target: "/repo/skills/other" }],
    ["file instead of symlink", { kind: "symlink", target: "/repo/skills/old" }, { kind: "file" }],
    ["directory instead of absent", { kind: "absent" }, { kind: "directory" }],
    ["other entry instead of symlink", { kind: "symlink", target: "/repo/skills/old" }, { kind: "other" }],
    [
      "unreadable observation",
      { kind: "symlink", target: "/repo/skills/old" },
      { kind: "unreadable", error: "EACCES: permission denied" },
    ],
    ["missing target for applied postimage", { kind: "symlink", target: "/repo/skills/alpha" }, { kind: "absent" }],
  ]
  for (const [label, expected, observed] of mismatches) {
    const result = classifyActivationRecovery({
      expectedState: "preimage",
      targets: [
        {
          target: ".opencode/skills/alpha",
          expected,
          observed,
          error: label === "unreadable observation" ? null : "compensation error",
        },
      ],
    })
    assert.equal(result.outcome, "recovery-required", label)
    assert.equal(result.verified, false, label)
    assert.deepEqual(result.affectedTargets, [".opencode/skills/alpha"], label)
    assert.equal(result.targets.length, 1, label)
    assert.equal(result.targets[0].verified, false, label)
    assert.deepEqual(result.targets[0].expected, expected, label)
    assert.deepEqual(result.targets[0].observed, observed, label)
    if (label === "unreadable observation") {
      assert.equal(result.targets[0].error, "EACCES: permission denied", label)
    } else {
      assert.equal(result.targets[0].error, "compensation error", label)
    }
    assert.ok(result.nextSteps.length > 0, label)
    assert.match(result.message, /recovery-required/, label)
  }

  const mixed = classifyActivationRecovery({
    expectedState: "applied-postimage",
    targets: [
      {
        target: ".opencode/skills/missing",
        expected: { kind: "symlink", target: "/repo/skills/missing" },
        observed: { kind: "absent" },
        error: "compensation failed",
      },
      {
        target: ".opencode/skills/kept",
        expected: { kind: "symlink", target: "/repo/skills/kept" },
        observed: { kind: "symlink", target: "/repo/skills/kept" },
      },
    ],
  })
  assert.equal(mixed.outcome, "recovery-required")
  assert.equal(mixed.expectedState, "applied-postimage")
  assert.deepEqual(mixed.affectedTargets, [".opencode/skills/missing"])
  assert.deepEqual(
    mixed.targets.map((item) => [item.target, item.verified]),
    [
      [".opencode/skills/kept", true],
      [".opencode/skills/missing", false],
    ],
  )
})

test("parseActivationReceipt keeps v1 receipts without recovery readable and round-trips additive recovery records", () => {
  const facts = baseFacts()
  const digest = resolveCapabilityProfile(facts).digest
  const applied = evaluateActivationApply({
    facts,
    approval: { planDigest: digest, yes: true },
    createdAt: FIXED_CREATED_AT,
    prior: { receipt: null, backup: null },
  })
  assert.equal("recovery" in applied.transaction.receipt, false)
  assert.equal(parseActivationReceipt(applied.transaction.receipt).value?.status, "applied")
  assert.equal(parseActivationBackup(applied.transaction.backup).value?.version, ACTIVATION_SCHEMA_VERSION)

  const legacyFailed = buildFailedActivationReceipt({
    planDigest: digest,
    approval: { planDigest: digest, yes: true },
    createdAt: FIXED_CREATED_AT,
    backupDigest: applied.transaction.backup.digest,
    error: "legacy failed receipt",
  })
  assert.equal("recovery" in legacyFailed, false)
  const parsedLegacy = parseActivationReceipt(legacyFailed)
  assert.equal(parsedLegacy.value?.status, "failed")
  assert.equal(parsedLegacy.value?.recovery, undefined)

  const recovery = classifyActivationRecovery({
    expectedState: "preimage",
    errors: ["original failure", "compensation failure"],
    targets: [
      {
        target: ".opencode/skills/alpha",
        expected: recoveryExpectedFromPreimage({ kind: "missing" }),
        observed: { kind: "symlink", target: "/repo/skills/alpha" },
        error: "compensation failure",
      },
    ],
  })
  const failedWithRecovery = buildFailedActivationReceipt({
    planDigest: digest,
    approval: { planDigest: digest, yes: true },
    createdAt: FIXED_CREATED_AT,
    backupDigest: applied.transaction.backup.digest,
    error: "original failure",
    recovery,
  })
  assert.deepEqual(failedWithRecovery.recovery, recovery)
  const parsed = parseActivationReceipt(failedWithRecovery)
  assert.deepEqual(parsed.diagnostics, [])
  assert.deepEqual(parsed.value?.recovery, recovery)
  assert.equal(
    parseActivationReceipt({ ...failedWithRecovery, recovery: { ...recovery, message: "tampered" } }).value,
    null,
  )
  const malformedBase = {
    ...failedWithRecovery,
    recovery: { outcome: "unknown" },
  }
  delete malformedBase.digest
  const malformed = parseActivationReceipt({
    ...malformedBase,
    digest: activationDigest(malformedBase),
  })
  assert.equal(malformed.value, null)
  assert.ok(malformed.diagnostics.some((item) => item.code === "receipt-malformed"))
})

// --- temp-project integration ----------------------------------------------

test("activation-apply creates only project-local native symlinks with preimage backup and deterministic receipt, then repeats as noop", () => {
  const base = tempRoot("peritia activation apply ")
  try {
    const home = join(base, "home")
    mkdirSync(join(home, ".config", "opencode", "skills", "unrelated-skill"), { recursive: true })
    writeFileSync(join(home, ".config", "opencode", "skills", "unrelated-skill", "SKILL.md"), "sentinel\n")
    const env = { ...process.env, HOME: home, XDG_CONFIG_HOME: join(home, ".config") }
    const beforeHome = snapshotTree(home)
    const project = makeProject(base, "project with spaces")
    const digest = planDigest(project)
    const args = [
      "--project",
      project,
      "--plan-digest",
      digest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ]
    const appliedRun = run(applyScript, args, { env })
    assert.equal(appliedRun.status, 0, appliedRun.stderr)
    assert.equal(appliedRun.stderr, "")
    const output = JSON.parse(appliedRun.stdout)
    assert.equal(output.status, "applied")
    assert.equal(output.ok, true)
    assert.equal(output.planDigest, digest)
    assert.equal(output.computedPlanDigest, digest)
    assert.equal(output.backupPath, ACTIVATION_BACKUP_PATH)
    assert.equal(output.receiptPath, ACTIVATION_RECEIPT_PATH)
    assert.match(output.backupDigest, /^sha256:[0-9a-f]{64}$/)
    assert.match(output.receiptDigest, /^sha256:[0-9a-f]{64}$/)
    assert.match(output.postimageDigest, /^sha256:[0-9a-f]{64}$/)
    assert.deepEqual(output.summary, { created: 3, replaced: 0, skipped: 0, preserved: 0 })
    assert.equal(output.operations.length, 3)
    assert.equal(output.operations.every((item) => item.outcome === "created"), true)

    for (const id of coreSkills) {
      const link = join(project, ".opencode", "skills", id)
      assert.equal(isSymlink(link), true, `${id} symlink`)
      assert.equal(readlinkSync(link), join(repo, "skills", id))
    }
    const backup = JSON.parse(readFileSync(join(project, ".peritia", "activation", "backup.json"), "utf8"))
    assert.equal(backup.createdAt, FIXED_CREATED_AT)
    assert.equal(backup.planDigest, digest)
    assert.equal(backup.targets.length, 3)
    assert.equal(backup.targets.every((item) => item.action === "create-link" && item.preimage.kind === "missing"), true)
    assert.equal(parseActivationBackup(backup).value?.digest, output.backupDigest)
    const receipt = JSON.parse(readFileSync(join(project, ".peritia", "activation", "receipt.json"), "utf8"))
    assert.equal(receipt.version, "1.0.0")
    assert.equal(receipt.kind, "activation-receipt")
    assert.equal(receipt.status, "applied")
    assert.equal(receipt.createdAt, FIXED_CREATED_AT)
    assert.equal(receipt.planDigest, digest)
    assert.equal(receipt.digest, output.receiptDigest)
    assert.equal(receipt.postimageDigest, output.postimageDigest)
    assert.equal(parseActivationReceipt(receipt).value?.digest, receipt.digest)
    assert.equal(receipt.operations.every((item) => item.outcome === "created"), true)

    const afterApply = snapshotTree(project)
    const repeatJson = run(applyScript, args, { env })
    assert.equal(repeatJson.status, 0, repeatJson.stderr)
    const repeat = JSON.parse(repeatJson.stdout)
    assert.equal(repeat.status, "noop")
    assert.equal(repeat.ok, true)
    assert.equal(repeat.receiptDigest, output.receiptDigest)
    assert.equal(repeat.backupDigest, output.backupDigest)
    assert.equal(repeat.message, "already applied with matching postimage; no changes")
    assert.deepEqual(snapshotTree(project), afterApply, "repeat apply must not rewrite files")
    const repeatAgain = run(applyScript, args, { env })
    assert.equal(repeatAgain.stdout, repeatJson.stdout, "repeat apply output is deterministic")
    assert.equal(repeatAgain.status, 0)
    assert.deepEqual(snapshotTree(home), beforeHome, "global HOME root is untouched")
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("activation-apply preserves unmanaged directories and refuses conflicts and unknown targets with zero writes", (t) => {
  const base = tempRoot("peritia activation preserve conflict ")
  try {
    const preserveProject = makeProject(base, "preserve")
    const preservedDir = join(preserveProject, ".opencode", "skills", "find-blind-spots")
    mkdirSync(preservedDir, { recursive: true })
    writeFileSync(join(preservedDir, "SKILL.md"), "custom unmanaged skill\n")
    const beforePreserve = snapshotTree(preserveProject)
    const preserveDigest = planDigest(preserveProject)
    const preservedRun = run(applyScript, [
      "--project",
      preserveProject,
      "--plan-digest",
      preserveDigest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ])
    assert.equal(preservedRun.status, 0, preservedRun.stderr)
    const preserved = JSON.parse(preservedRun.stdout)
    assert.equal(preserved.status, "applied")
    assert.equal(preserved.summary.created, 2)
    assert.equal(preserved.summary.preserved, 1)
    assert.equal(preserved.operations.some((item) => item.action === "preserve" && item.outcome === "preserved"), true)
    const backup = JSON.parse(readFileSync(join(preserveProject, ".peritia", "activation", "backup.json"), "utf8"))
    assert.equal(backup.targets.length, 2)
    assert.equal(backup.targets.some((item) => item.target.includes("find-blind-spots")), false)
    assert.equal(readFileSync(join(preservedDir, "SKILL.md"), "utf8"), "custom unmanaged skill\n")
    assert.notDeepEqual(snapshotTree(preserveProject), beforePreserve)

    const rollbackRun = run(rollbackScript, [
      "--project",
      preserveProject,
      "--created-at",
      ROLLBACK_CREATED_AT,
      "--json",
    ])
    assert.equal(rollbackRun.status, 0, rollbackRun.stderr)
    const rolled = JSON.parse(rollbackRun.stdout)
    assert.equal(rolled.status, "rolled_back")
    assert.equal(rolled.operations.length, 2)
    assert.equal(readFileSync(join(preservedDir, "SKILL.md"), "utf8"), "custom unmanaged skill\n")
    assert.equal(existsSync(join(preserveProject, ".opencode", "skills", "implement-from-prompt")), false)
    assert.equal(existsSync(join(preserveProject, ".opencode", "skills", "review-code")), false)

    const conflictProject = makeProject(base, "conflict")
    const conflictTarget = join(conflictProject, ".opencode", "skills", "review-code")
    mkdirSync(dirname(conflictTarget), { recursive: true })
    writeFileSync(conflictTarget, "unmanaged file\n")
    const beforeConflict = snapshotTree(conflictProject)
    const conflictDigest = planDigest(conflictProject)
    const conflictRun = run(applyScript, [
      "--project",
      conflictProject,
      "--plan-digest",
      conflictDigest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ])
    assert.equal(conflictRun.status, 1, conflictRun.stderr)
    assert.equal(conflictRun.stderr, "")
    const conflict = JSON.parse(conflictRun.stdout)
    assert.equal(conflict.status, "refused")
    assert.equal(conflict.ok, false)
    assert.equal(conflict.diagnostics.some((item) => item.code === "plan-conflict"), true)
    assert.equal(conflict.diagnostics.some((item) => item.code === "target-conflict"), true)
    assert.equal(existsSync(join(conflictProject, ".peritia", "activation")), false)
    assert.deepEqual(snapshotTree(conflictProject), beforeConflict)

    const mkfifo = spawnSync("mkfifo", ["--version"], { encoding: "utf8" })
    if (mkfifo.error || (mkfifo.status !== 0 && !/mkfifo/i.test(`${mkfifo.stdout}${mkfifo.stderr}`))) {
      t.skip("mkfifo unavailable for unknown-target fixture")
      return
    }
    const unknownProject = makeProject(base, "unknown")
    const unknownTarget = join(unknownProject, ".opencode", "skills", "review-code")
    mkdirSync(dirname(unknownTarget), { recursive: true })
    const fifo = spawnSync("mkfifo", [unknownTarget], { encoding: "utf8" })
    assert.equal(fifo.status, 0, fifo.stderr)
    const beforeUnknown = snapshotTree(unknownProject)
    const unknownDigest = planDigest(unknownProject)
    const unknownRun = run(applyScript, [
      "--project",
      unknownProject,
      "--plan-digest",
      unknownDigest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ])
    assert.equal(unknownRun.status, 1, unknownRun.stderr)
    const unknown = JSON.parse(unknownRun.stdout)
    assert.equal(unknown.status, "refused")
    assert.equal(unknown.diagnostics.some((item) => item.code === "target-unknown"), true)
    assert.equal(existsSync(join(unknownProject, ".peritia", "activation")), false)
    assert.deepEqual(snapshotTree(unknownProject), beforeUnknown)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("activation-apply refuses an old applied digest after the current resolution becomes blocking or conflicting", () => {
  const base = tempRoot("peritia activation stale current ")
  try {
    const blockingProject = makeProject(base, "blocking")
    const blockingDigest = planDigest(blockingProject)
    const first = run(applyScript, [
      "--project",
      blockingProject,
      "--plan-digest",
      blockingDigest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ])
    assert.equal(first.status, 0, first.stderr)
    assert.equal(JSON.parse(first.stdout).status, "applied")

    writeFileSync(
      join(blockingProject, ".peritia", "profile.json"),
      `${JSON.stringify({ version: 1, enabled: ["find-blind-spots", "ghost"] }, null, 2)}\n`,
    )
    const beforeBlocking = snapshotTree(blockingProject)
    const blocking = run(applyScript, [
      "--project",
      blockingProject,
      "--plan-digest",
      blockingDigest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ])
    assert.equal(blocking.status, 1, blocking.stderr)
    assert.equal(blocking.stderr, "")
    const blockingOutput = JSON.parse(blocking.stdout)
    assert.equal(blockingOutput.status, "refused")
    assert.equal(blockingOutput.ok, false)
    assert.equal(blockingOutput.diagnostics.some((item) => item.code === "plan-blocking"), true)
    assert.equal(blockingOutput.diagnostics.some((item) => item.code === "skill-unknown"), true)
    assert.equal(blockingOutput.diagnostics.some((item) => item.code === "plan-digest-mismatch"), true)
    assert.equal(blockingOutput.operations.length, 0)
    assert.deepEqual(snapshotTree(blockingProject), beforeBlocking)

    const conflictProject = makeProject(base, "conflict after apply")
    const conflictDigest = planDigest(conflictProject)
    const applied = run(applyScript, [
      "--project",
      conflictProject,
      "--plan-digest",
      conflictDigest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ])
    assert.equal(applied.status, 0, applied.stderr)
    const target = join(conflictProject, ".opencode", "skills", "review-code")
    rmSync(target)
    writeFileSync(target, "unmanaged file after apply\n")
    const beforeConflict = snapshotTree(conflictProject)
    const conflict = run(applyScript, [
      "--project",
      conflictProject,
      "--plan-digest",
      conflictDigest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ])
    assert.equal(conflict.status, 1, conflict.stderr)
    const conflictOutput = JSON.parse(conflict.stdout)
    assert.equal(conflictOutput.status, "refused")
    assert.equal(conflictOutput.diagnostics.some((item) => item.code === "plan-conflict"), true)
    assert.equal(conflictOutput.diagnostics.some((item) => item.code === "target-conflict"), true)
    assert.deepEqual(snapshotTree(conflictProject), beforeConflict)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("activation-apply refuses missing/stale approval, invalid timestamps, read errors and symlinked host/state escapes with zero writes", () => {
  const base = tempRoot("peritia activation approvals ")
  try {
    const project = makeProject(base)
    const digest = planDigest(project)
    const before = snapshotTree(project)

    for (const [args, code] of [
      [["--project", project, "--yes", "--created-at", FIXED_CREATED_AT, "--json"], "approval-plan-digest-missing"],
      [["--project", project, "--plan-digest", digest, "--created-at", FIXED_CREATED_AT, "--json"], "approval-not-confirmed"],
      [
        [
          "--project",
          project,
          "--plan-digest",
          "sha256:1111111111111111111111111111111111111111111111111111111111111111",
          "--yes",
          "--created-at",
          FIXED_CREATED_AT,
          "--json",
        ],
        "plan-digest-mismatch",
      ],
    ]) {
      const result = run(applyScript, args)
      assert.equal(result.status, 1, `${args.join(" ")}: ${result.stderr}`)
      assert.equal(result.stderr, "")
      const output = JSON.parse(result.stdout)
      assert.equal(output.status, "refused")
      assert.equal(output.diagnostics.some((item) => item.code === code), true, code)
      assert.equal(output.operations.length, 0)
      assert.deepEqual(snapshotTree(project), before, `${code} must not write`)
    }

    const invalidTime = run(applyScript, [
      "--project",
      project,
      "--plan-digest",
      digest,
      "--yes",
      "--created-at",
      "not-a-timestamp",
      "--json",
    ])
    assert.equal(invalidTime.status, 2)
    assert.equal(invalidTime.stdout, "")
    assert.match(invalidTime.stderr, /invalid --created-at timestamp/)
    assert.deepEqual(snapshotTree(project), before)

    const usage = run(applyScript, ["--project", project, "--plan-digest"])
    assert.equal(usage.status, 2)
    assert.equal(usage.stdout, "")
    assert.match(usage.stderr, /requires a value/)
    const unknownOption = run(applyScript, ["--project", project, "--wat"])
    assert.equal(unknownOption.status, 2)
    assert.equal(unknownOption.stdout, "")
    assert.match(unknownOption.stderr, /unknown option/)
    const help = run(applyScript, ["--help"])
    assert.equal(help.status, 0)
    assert.equal(help.stderr, "")
    assert.match(help.stdout, /^Usage: node scripts\/activation-apply\.mjs/)

    const missingProfileProject = join(base, "missing profile")
    mkdirSync(missingProfileProject, { recursive: true })
    const missingProfile = run(applyScript, [
      "--project",
      missingProfileProject,
      "--plan-digest",
      digest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
    ])
    assert.equal(missingProfile.status, 2)
    assert.equal(missingProfile.stdout, "")
    assert.match(missingProfile.stderr, /cannot read profile/)

    const malformedProject = makeProject(base, "malformed")
    writeFileSync(join(malformedProject, ".peritia", "profile.json"), "{ not json")
    const beforeMalformed = snapshotTree(malformedProject)
    const malformedProfile = run(applyScript, [
      "--project",
      malformedProject,
      "--plan-digest",
      digest,
      "--yes",
    ])
    assert.equal(malformedProfile.status, 2)
    assert.equal(malformedProfile.stdout, "")
    assert.match(malformedProfile.stderr, /cannot parse profile/)
    assert.deepEqual(snapshotTree(malformedProject), beforeMalformed)

    const outside = join(base, "outside")
    mkdirSync(join(outside, "skills"), { recursive: true })
    writeFileSync(join(outside, "sentinel.txt"), "outside untouched\n")
    const beforeOutside = snapshotTree(outside)

    const symlinkStateProject = makeProject(base, "symlink state")
    const stateDigest = planDigest(symlinkStateProject)
    symlinkSync(outside, join(symlinkStateProject, ".peritia", "activation"))
    const beforeStateProject = snapshotTree(symlinkStateProject)
    const symlinkState = run(applyScript, [
      "--project",
      symlinkStateProject,
      "--plan-digest",
      stateDigest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ])
    assert.equal(symlinkState.status, 1, symlinkState.stderr)
    const stateOutput = JSON.parse(symlinkState.stdout)
    assert.equal(stateOutput.status, "refused")
    assert.equal(stateOutput.diagnostics.some((item) => item.code === "state-path-unsafe"), true)
    assert.deepEqual(snapshotTree(symlinkStateProject), beforeStateProject)
    assert.deepEqual(snapshotTree(outside), beforeOutside)

    const symlinkHostProject = makeProject(base, "symlink host")
    symlinkSync(outside, join(symlinkHostProject, ".opencode"))
    const beforeHostProject = snapshotTree(symlinkHostProject)
    const hostDigest = planDigest(symlinkHostProject)
    const symlinkHost = run(applyScript, [
      "--project",
      symlinkHostProject,
      "--plan-digest",
      hostDigest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ])
    assert.equal(symlinkHost.status, 1, symlinkHost.stderr)
    const hostOutput = JSON.parse(symlinkHost.stdout)
    assert.equal(hostOutput.status, "refused")
    assert.equal(
      hostOutput.diagnostics.some(
        (item) => item.code === "target-unknown" || item.code === "plan-conflict" || item.code === "host-root-unsafe",
      ),
      true,
    )
    assert.deepEqual(snapshotTree(symlinkHostProject), beforeHostProject)
    assert.deepEqual(snapshotTree(outside), beforeOutside)
    assert.equal(existsSync(join(outside, "skills", "find-blind-spots")), false)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("activation-apply skip-only plan is a no-op and writes no backup or receipt", () => {
  const base = tempRoot("peritia activation skip only ")
  try {
    const project = makeProject(base)
    mkdirSync(join(project, ".opencode", "skills"), { recursive: true })
    for (const id of coreSkills) {
      symlinkSync(join(repo, "skills", id), join(project, ".opencode", "skills", id))
    }
    const before = snapshotTree(project)
    const digest = planDigest(project)
    const result = run(applyScript, [
      "--project",
      project,
      "--plan-digest",
      digest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ])
    assert.equal(result.status, 0, result.stderr)
    const output = JSON.parse(result.stdout)
    assert.equal(output.status, "noop")
    assert.equal(output.ok, true)
    assert.equal(output.message, "plan contains only skip/preserve operations; no changes")
    assert.deepEqual(output.summary, { created: 0, replaced: 0, skipped: 3, preserved: 0 })
    assert.equal(output.receiptDigest, null)
    assert.equal(output.backupDigest, null)
    assert.deepEqual(snapshotTree(project), before)
    assert.equal(existsSync(join(project, ".peritia", "activation")), false)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("malformed or literal null receipt/backup state maps to exit 2 while missing receipt stays exit 1", () => {
  const base = tempRoot("peritia activation malformed state ")
  try {
    const project = makeProject(base, "rollback malformed")
    const activationDir = join(project, ".peritia", "activation")
    mkdirSync(activationDir, { recursive: true })
    const receiptPath = join(activationDir, "receipt.json")
    for (const content of ["null\n", "[]\n", "\"receipt\"\n", "{}\n"]) {
      writeFileSync(receiptPath, content)
      const before = snapshotTree(project)
      const result = run(rollbackScript, ["--project", project, "--created-at", ROLLBACK_CREATED_AT, "--json"])
      assert.equal(result.status, 2, `${content.trim()}: ${result.stderr}`)
      assert.equal(result.stdout, "", content.trim())
      assert.match(result.stderr, /malformed activation receipt/, content.trim())
      assert.deepEqual(snapshotTree(project), before, `${content.trim()} must not change files`)
    }

    const backupProject = makeProject(base, "backup null")
    const backupDigest = planDigest(backupProject)
    assert.equal(
      run(applyScript, [
        "--project",
        backupProject,
        "--plan-digest",
        backupDigest,
        "--yes",
        "--created-at",
        FIXED_CREATED_AT,
      ]).status,
      0,
    )
    writeFileSync(join(backupProject, ".peritia", "activation", "backup.json"), "null\n")
    const beforeBackupRollback = snapshotTree(backupProject)
    const backupRollback = run(rollbackScript, [
      "--project",
      backupProject,
      "--created-at",
      ROLLBACK_CREATED_AT,
      "--json",
    ])
    assert.equal(backupRollback.status, 2, backupRollback.stderr)
    assert.equal(backupRollback.stdout, "")
    assert.match(backupRollback.stderr, /malformed activation backup/)
    assert.deepEqual(snapshotTree(backupProject), beforeBackupRollback)

    const applyProject = makeProject(base, "apply malformed")
    const applyDigest = planDigest(applyProject)
    mkdirSync(join(applyProject, ".peritia", "activation"), { recursive: true })
    writeFileSync(join(applyProject, ".peritia", "activation", "receipt.json"), "null\n")
    const beforeApplyMalformed = snapshotTree(applyProject)
    const applyMalformed = run(applyScript, [
      "--project",
      applyProject,
      "--plan-digest",
      applyDigest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ])
    assert.equal(applyMalformed.status, 2, applyMalformed.stderr)
    assert.equal(applyMalformed.stdout, "")
    assert.match(applyMalformed.stderr, /malformed activation receipt/)
    assert.deepEqual(snapshotTree(applyProject), beforeApplyMalformed)

    const applyBackupProject = makeProject(base, "apply backup malformed")
    const applyBackupDigest = planDigest(applyBackupProject)
    assert.equal(
      run(applyScript, [
        "--project",
        applyBackupProject,
        "--plan-digest",
        applyBackupDigest,
        "--yes",
        "--created-at",
        FIXED_CREATED_AT,
      ]).status,
      0,
    )
    writeFileSync(join(applyBackupProject, ".peritia", "activation", "backup.json"), "null\n")
    const beforeApplyBackup = snapshotTree(applyBackupProject)
    const applyBackupMalformed = run(applyScript, [
      "--project",
      applyBackupProject,
      "--plan-digest",
      applyBackupDigest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ])
    assert.equal(applyBackupMalformed.status, 2, applyBackupMalformed.stderr)
    assert.equal(applyBackupMalformed.stdout, "")
    assert.match(applyBackupMalformed.stderr, /malformed activation backup/)
    assert.deepEqual(snapshotTree(applyBackupProject), beforeApplyBackup)

    const missingProject = makeProject(base, "missing receipt")
    const beforeMissing = snapshotTree(missingProject)
    const missing = run(rollbackScript, [
      "--project",
      missingProject,
      "--created-at",
      ROLLBACK_CREATED_AT,
      "--json",
    ])
    assert.equal(missing.status, 1, missing.stderr)
    assert.equal(JSON.parse(missing.stdout).status, "refused")
    assert.equal(JSON.parse(missing.stdout).diagnostics.some((item) => item.code === "receipt-missing"), true)
    assert.deepEqual(snapshotTree(missingProject), beforeMissing)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("activation apply preserves pre-existing unmanaged temp-collision entries", () => {
  const base = tempRoot("peritia activation temp collision ")
  try {
    const project = makeProject(base)
    mkdirSync(join(project, ".opencode", "skills"), { recursive: true })
    const symlinkCollision = join(project, ".opencode", "skills", "find-blind-spots.peritia-tmp")
    writeFileSync(symlinkCollision, "unmanaged symlink temp collision\n")
    mkdirSync(join(project, ".peritia", "activation"), { recursive: true })
    const stateCollision = join(project, ".peritia", "activation", "backup.json.tmp")
    writeFileSync(stateCollision, "unmanaged state temp collision\n")
    const digest = planDigest(project)
    const applied = run(applyScript, [
      "--project",
      project,
      "--plan-digest",
      digest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ])
    assert.equal(applied.status, 0, applied.stderr)
    assert.equal(JSON.parse(applied.stdout).status, "applied")
    assert.equal(readFileSync(symlinkCollision, "utf8"), "unmanaged symlink temp collision\n")
    assert.equal(readFileSync(stateCollision, "utf8"), "unmanaged state temp collision\n")
    assert.deepEqual(
      readdirSync(join(project, ".opencode", "skills")).sort(),
      [...coreSkills, "find-blind-spots.peritia-tmp"].sort(),
    )
    assert.deepEqual(
      readdirSync(join(project, ".peritia", "activation")).sort(),
      ["backup.json", "backup.json.tmp", "journal.json", "receipt.json"],
    )
    const rolled = run(rollbackScript, [
      "--project",
      project,
      "--created-at",
      ROLLBACK_CREATED_AT,
      "--json",
    ])
    assert.equal(rolled.status, 0, rolled.stderr)
    assert.equal(readFileSync(symlinkCollision, "utf8"), "unmanaged symlink temp collision\n")
    assert.equal(readFileSync(stateCollision, "utf8"), "unmanaged state temp collision\n")
    assert.deepEqual(readdirSync(join(project, ".opencode", "skills")), ["find-blind-spots.peritia-tmp"])
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("activation-io writes preimage backup before mutation and reports verified restoration after mid-apply failure with a failure receipt", async () => {
  const base = tempRoot("peritia activation failure ")
  try {
    const hookProject = makeProject(base, "hook")
    const hookDigest = planDigest(hookProject)
    const events = []
    let backupBeforeFirstOperation = false
    let receiptDuringOperation = null
    const applied = await runActivationApply(
      {
        project: hookProject,
        planDigest: hookDigest,
        yes: true,
        createdAt: FIXED_CREATED_AT,
      },
      {
        hooks: {
          beforeWrite({ kind }) {
            events.push(`write:${kind}`)
          },
          beforeOperation({ index }) {
            events.push(`operation:${index}`)
            if (index === 0) {
              const backupPath = join(hookProject, ".peritia", "activation", "backup.json")
              const receiptPath = join(hookProject, ".peritia", "activation", "receipt.json")
              backupBeforeFirstOperation = existsSync(backupPath)
              const backup = JSON.parse(readFileSync(backupPath, "utf8"))
              backupBeforeFirstOperation =
                backupBeforeFirstOperation && backup.targets.length === 3 && backup.createdAt === FIXED_CREATED_AT
              receiptDuringOperation = existsSync(receiptPath)
            }
          },
        },
      },
    )
    assert.equal(applied.status, "applied")
    assert.equal(backupBeforeFirstOperation, true, "backup exists with preimages before first mutation")
    assert.equal(receiptDuringOperation, false, "receipt is written only after mutations")
    assert.equal(events[0], "write:journal", "durable intent journal is written first")
    assert.equal(
      events.indexOf("write:backup") > events.indexOf("write:journal"),
      true,
      "durable preimage backup follows the intent journal and precedes mutation",
    )
    assert.equal(events[events.length - 1], "write:journal")
    assert.equal(
      events.filter((event) => event === "write:receipt").length,
      1,
      "apply writes the receipt once after mutations",
    )
    assert.equal(events.indexOf("write:receipt") > events.lastIndexOf("operation:2"), true)
    assert.equal(events.indexOf("operation:0") > events.indexOf("write:backup"), true)

    const failProject = makeProject(base, "fail")
    const failDigest = planDigest(failProject)
    const failed = await runActivationApply(
      {
        project: failProject,
        planDigest: failDigest,
        yes: true,
        createdAt: FIXED_CREATED_AT,
      },
      {
        hooks: {
          beforeOperation({ index }) {
            if (index === 1) throw new Error("injected mid-apply failure")
          },
        },
      },
    )
    assert.equal(failed.status, "failed")
    assert.equal(failed.ok, false)
    assert.equal(failed.diagnostics.some((item) => item.code === "apply-failed"), true)
    assert.match(failed.message, /injected mid-apply failure/)
    assert.equal(existsSync(join(failProject, ".opencode", "skills", "find-blind-spots")), false)
    assert.equal(existsSync(join(failProject, ".opencode", "skills", "implement-from-prompt")), false)
    assert.equal(existsSync(join(failProject, ".opencode", "skills", "review-code")), false)
    const backup = JSON.parse(readFileSync(join(failProject, ".peritia", "activation", "backup.json"), "utf8"))
    assert.equal(backup.targets.length, 3)
    assert.equal(backup.createdAt, FIXED_CREATED_AT)
    const failureReceipt = JSON.parse(
      readFileSync(join(failProject, ".peritia", "activation", "receipt.json"), "utf8"),
    )
    assert.equal(failureReceipt.status, "failed")
    assert.match(failureReceipt.error, /injected mid-apply failure/)
    assert.equal(parseActivationReceipt(failureReceipt).value?.status, "failed")
    assert.equal(failed.receiptDigest, failureReceipt.digest)

    const rollbackAfterFailure = run(rollbackScript, [
      "--project",
      failProject,
      "--created-at",
      ROLLBACK_CREATED_AT,
      "--json",
    ])
    assert.equal(rollbackAfterFailure.status, 1, rollbackAfterFailure.stderr)
    const refused = JSON.parse(rollbackAfterFailure.stdout)
    assert.equal(refused.status, "refused")
    assert.equal(refused.diagnostics.some((item) => item.code === "receipt-not-applied"), true)
    assert.equal(existsSync(join(failProject, ".peritia", "activation", "receipt.json")), true)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("activation-apply replaces managed targets with prior ownership and rollback restores/removes only applied managed targets and repeats as noop", () => {
  const base = tempRoot("peritia activation rollback ")
  try {
    const project = makeProject(base)
    const initialDigest = planDigest(project)
    const first = run(applyScript, [
      "--project",
      project,
      "--plan-digest",
      initialDigest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ])
    assert.equal(first.status, 0, first.stderr)
    assert.equal(JSON.parse(first.stdout).status, "applied")

    const unmanagedFile = join(project, ".opencode", "skills", "unmanaged-note.txt")
    writeFileSync(unmanagedFile, "keep me\n")
    const findTarget = join(project, ".opencode", "skills", "find-blind-spots")
    rmSync(findTarget)
    const reviewTarget = join(project, ".opencode", "skills", "review-code")
    rmSync(reviewTarget)
    symlinkSync(join(repo, "skills", "python-luminary"), reviewTarget)

    const secondPlan = run(profileScript, ["--project", project, "--json"])
    assert.equal(secondPlan.status, 0, secondPlan.stderr)
    const secondPlanReport = JSON.parse(secondPlan.stdout)
    const secondDigest = secondPlanReport.digest
    assert.equal(
      secondPlanReport.plan.operations.some(
        (item) => item.action === "replace-managed" && item.skillId === "review-code",
      ),
      true,
      "public activation plan reports the managed replacement",
    )
    const second = run(applyScript, [
      "--project",
      project,
      "--plan-digest",
      secondDigest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ])
    assert.equal(second.status, 0, second.stderr)
    const secondOutput = JSON.parse(second.stdout)
    assert.equal(secondOutput.status, "applied")
    assert.equal(secondOutput.computedPlanDigest, secondDigest)
    assert.deepEqual(secondOutput.summary, { created: 1, replaced: 1, skipped: 1, preserved: 0 })
    assert.equal(secondOutput.operations.some((item) => item.action === "replace-managed" && item.outcome === "replaced"), true)
    assert.equal(secondOutput.operations.some((item) => item.action === "create-link" && item.outcome === "created"), true)
    const secondBackup = JSON.parse(
      readFileSync(join(project, ".peritia", "activation", "backup.json"), "utf8"),
    )
    assert.equal(secondBackup.targets.length, 2)
    const replacedBackup = secondBackup.targets.find((item) => item.action === "replace-managed")
    assert.equal(replacedBackup.target, ".opencode/skills/review-code")
    assert.equal(replacedBackup.preimage.kind, "symlink")
    assert.equal(replacedBackup.preimage.target, join(repo, "skills", "python-luminary"))
    assert.equal(readFileSync(unmanagedFile, "utf8"), "keep me\n")

    const repeatPlan = run(profileScript, ["--project", project, "--json"])
    assert.equal(repeatPlan.status, 0, repeatPlan.stderr)
    const repeatPlanDigest = JSON.parse(repeatPlan.stdout).digest
    const repeatViaPlan = run(applyScript, [
      "--project",
      project,
      "--plan-digest",
      repeatPlanDigest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ])
    assert.equal(repeatViaPlan.status, 0, repeatViaPlan.stderr)
    const repeatViaPlanOutput = JSON.parse(repeatViaPlan.stdout)
    assert.equal(repeatViaPlanOutput.status, "noop")
    assert.equal(repeatViaPlanOutput.computedPlanDigest, repeatPlanDigest)
    assert.deepEqual(repeatViaPlanOutput.summary, { created: 0, replaced: 0, skipped: 3, preserved: 0 })

    const rollback = run(rollbackScript, [
      "--project",
      project,
      "--created-at",
      ROLLBACK_CREATED_AT,
      "--json",
    ])
    assert.equal(rollback.status, 0, rollback.stderr)
    const rolled = JSON.parse(rollback.stdout)
    assert.equal(rolled.status, "rolled_back")
    assert.equal(rolled.ok, true)
    assert.equal(rolled.operations.length, 2)
    assert.equal(rolled.operations.some((item) => item.outcome === "removed"), true)
    assert.equal(rolled.operations.some((item) => item.outcome === "restored"), true)
    assert.equal(existsSync(findTarget), false, "created target removed")
    assert.equal(isSymlink(reviewTarget), true)
    assert.equal(readlinkSync(reviewTarget), join(repo, "skills", "python-luminary"), "preimage restored")
    assert.equal(
      readlinkSync(join(project, ".opencode", "skills", "implement-from-prompt")),
      join(repo, "skills", "implement-from-prompt"),
      "skipped managed target untouched",
    )
    assert.equal(readFileSync(unmanagedFile, "utf8"), "keep me\n")
    const rolledReceipt = JSON.parse(
      readFileSync(join(project, ".peritia", "activation", "receipt.json"), "utf8"),
    )
    assert.equal(rolledReceipt.status, "rolled_back")
    assert.equal(rolledReceipt.digest, rolled.receiptDigest)
    assert.equal(rolledReceipt.rollback.createdAt, ROLLBACK_CREATED_AT)
    assert.equal(parseActivationReceipt(rolledReceipt).value?.status, "rolled_back")
    assert.equal(existsSync(join(project, ".peritia", "activation", "backup.json")), true)
    assert.equal(rolledReceipt.backupDigest, activationDigest(
      (() => {
        const { digest, ...rest } = secondBackup
        return rest
      })(),
    ))

    const afterRollback = snapshotTree(project)
    const repeat = run(rollbackScript, [
      "--project",
      project,
      "--created-at",
      ROLLBACK_CREATED_AT,
      "--json",
    ])
    assert.equal(repeat.status, 0, repeat.stderr)
    const repeatOutput = JSON.parse(repeat.stdout)
    assert.equal(repeatOutput.status, "noop")
    assert.equal(repeatOutput.ok, true)
    assert.equal(repeatOutput.message, "already rolled back with matching restored preimage; no changes")
    assert.equal(repeatOutput.receiptDigest, rolled.receiptDigest)
    assert.deepEqual(snapshotTree(project), afterRollback)
    const repeatText = run(rollbackScript, [
      "--project",
      project,
      "--created-at",
      ROLLBACK_CREATED_AT,
    ])
    assert.equal(repeatText.status, 0)
    assert.equal(repeatText.stderr, "")
    assert.match(repeatText.stdout, /^activation rollback \(project-local\)\nstatus: noop/)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("activation-rollback refuses drift and missing/malformed state with no removals, and removes only applied links on a fresh rollback", () => {
  const base = tempRoot("peritia activation rollback refuse ")
  try {
    const fresh = join(base, "fresh")
    mkdirSync(fresh, { recursive: true })
    writeProfile(fresh)
    const beforeFresh = snapshotTree(fresh)
    const missing = run(rollbackScript, ["--project", fresh, "--created-at", ROLLBACK_CREATED_AT, "--json"])
    assert.equal(missing.status, 1, missing.stderr)
    assert.equal(missing.stderr, "")
    const missingOutput = JSON.parse(missing.stdout)
    assert.equal(missingOutput.status, "refused")
    assert.equal(missingOutput.diagnostics.some((item) => item.code === "receipt-missing"), true)
    assert.deepEqual(snapshotTree(fresh), beforeFresh)

    const project = makeProject(base, "drift")
    const digest = planDigest(project)
    const applied = run(applyScript, [
      "--project",
      project,
      "--plan-digest",
      digest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ])
    assert.equal(applied.status, 0, applied.stderr)
    const target = join(project, ".opencode", "skills", "review-code")
    rmSync(target)
    writeFileSync(target, "unmanaged replacement\n")
    const beforeDriftRollback = snapshotTree(project)
    const drift = run(rollbackScript, ["--project", project, "--created-at", ROLLBACK_CREATED_AT, "--json"])
    assert.equal(drift.status, 1, drift.stderr)
    assert.equal(drift.stderr, "")
    const driftOutput = JSON.parse(drift.stdout)
    assert.equal(driftOutput.status, "refused")
    assert.equal(driftOutput.operations.length, 0)
    assert.equal(driftOutput.diagnostics.some((item) => item.code === "rollback-drift"), true)
    assert.deepEqual(snapshotTree(project), beforeDriftRollback, "drift refusal removes nothing")
    assert.equal(
      readlinkSync(join(project, ".opencode", "skills", "find-blind-spots")),
      join(repo, "skills", "find-blind-spots"),
    )

    const simple = makeProject(base, "simple")
    const simpleDigest = planDigest(simple)
    assert.equal(
      run(applyScript, [
        "--project",
        simple,
        "--plan-digest",
        simpleDigest,
        "--yes",
        "--created-at",
        FIXED_CREATED_AT,
      ]).status,
      0,
    )
    const rollback = run(rollbackScript, [
      "--project",
      simple,
      "--created-at",
      ROLLBACK_CREATED_AT,
      "--json",
    ])
    assert.equal(rollback.status, 0, rollback.stderr)
    for (const id of coreSkills) {
      assert.equal(existsSync(join(simple, ".opencode", "skills", id)), false, `${id} removed`)
    }
    const rollbackText = run(rollbackScript, [
      "--project",
      simple,
      "--created-at",
      ROLLBACK_CREATED_AT,
    ])
    assert.equal(rollbackText.status, 0)
    assert.match(rollbackText.stdout, /status: noop/)

    const malformedProject = makeProject(base, "malformed receipt")
    mkdirSync(join(malformedProject, ".peritia", "activation"), { recursive: true })
    const receiptPath = join(malformedProject, ".peritia", "activation", "receipt.json")
    writeFileSync(receiptPath, "{ not json")
    const malformed = run(rollbackScript, ["--project", malformedProject, "--json"])
    assert.equal(malformed.status, 2)
    assert.equal(malformed.stdout, "")
    assert.match(malformed.stderr, /cannot parse activation receipt/)
    writeFileSync(receiptPath, JSON.stringify({ kind: "activation-receipt" }))
    const malformedSchema = run(rollbackScript, ["--project", malformedProject, "--json"])
    assert.equal(malformedSchema.status, 2)
    assert.equal(malformedSchema.stdout, "")
    assert.match(malformedSchema.stderr, /receipt-malformed|must be/)
    assert.equal(existsSync(join(malformedProject, ".opencode")), false)

    const missingBackupProject = makeProject(base, "missing backup")
    const missingBackupDigest = planDigest(missingBackupProject)
    assert.equal(
      run(applyScript, [
        "--project",
        missingBackupProject,
        "--plan-digest",
        missingBackupDigest,
        "--yes",
        "--created-at",
        FIXED_CREATED_AT,
      ]).status,
      0,
    )
    rmSync(join(missingBackupProject, ".peritia", "activation", "backup.json"))
    const beforeBackupRollback = snapshotTree(missingBackupProject)
    const noBackup = run(rollbackScript, [
      "--project",
      missingBackupProject,
      "--created-at",
      ROLLBACK_CREATED_AT,
      "--json",
    ])
    assert.equal(noBackup.status, 1, noBackup.stderr)
    const noBackupOutput = JSON.parse(noBackup.stdout)
    assert.equal(noBackupOutput.status, "refused")
    assert.equal(noBackupOutput.diagnostics.some((item) => item.code === "backup-missing"), true)
    assert.deepEqual(snapshotTree(missingBackupProject), beforeBackupRollback)

    const usage = run(rollbackScript, ["--project"])
    assert.equal(usage.status, 2)
    assert.equal(usage.stdout, "")
    assert.match(usage.stderr, /requires a value/)
    const invalidTimestamp = run(rollbackScript, ["--project", simple, "--created-at", "2026-99-99"])
    assert.equal(invalidTimestamp.status, 2)
    assert.equal(invalidTimestamp.stdout, "")
    assert.match(invalidTimestamp.stderr, /invalid --created-at timestamp/)
    const help = run(rollbackScript, ["--help"])
    assert.equal(help.status, 0)
    assert.equal(help.stderr, "")
    assert.match(help.stdout, /^Usage: node scripts\/activation-rollback\.mjs/)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("activation apply compensation failure reports observed recovery-required state, receipt and never claims auto-restore", async () => {
  const base = tempRoot("peritia activation recovery apply ")
  try {
    const project = makeProject(base, "project")
    const digest = planDigest(project)
    const skillsDir = join(project, ".opencode", "skills")
    mkdirSync(skillsDir, { recursive: true })
    const unmanaged = join(skillsDir, "unmanaged-note.txt")
    writeFileSync(unmanaged, "keep me\n")
    const failed = await runActivationApply(
      {
        project,
        planDigest: digest,
        yes: true,
        createdAt: FIXED_CREATED_AT,
      },
      {
        hooks: {
          beforeOperation({ index }) {
            if (index === 1) throw new Error("injected mid-apply failure")
          },
          beforeCompensation({ target }) {
            if (target === ".opencode/skills/find-blind-spots") {
              throw new Error("injected compensation failure")
            }
          },
        },
      },
    )
    assert.equal(failed.status, "failed")
    assert.equal(failed.ok, false)
    assert.equal(failed.recovery.outcome, "recovery-required")
    assert.equal(failed.recovery.expectedState, "preimage")
    assert.deepEqual(failed.recovery.affectedTargets, [".opencode/skills/find-blind-spots"])
    assert.equal(
      failed.recovery.targets.length,
      3,
      "every touched transaction target is observed and classified",
    )
    assert.deepEqual(
      failed.recovery.targets.map((item) => [item.target, item.verified]),
      [
        [".opencode/skills/find-blind-spots", false],
        [".opencode/skills/implement-from-prompt", true],
        [".opencode/skills/review-code", true],
      ],
    )
    const targetState = failed.recovery.targets[0]
    assert.equal(targetState.target, ".opencode/skills/find-blind-spots")
    assert.equal(targetState.verified, false)
    assert.deepEqual(targetState.expected, { kind: "absent" })
    assert.deepEqual(targetState.observed, {
      kind: "symlink",
      target: join(repo, "skills", "find-blind-spots"),
    })
    assert.match(targetState.error, /injected compensation failure/)
    assert.ok(failed.recovery.errors.some((item) => /injected mid-apply failure/.test(item)))
    assert.deepEqual(
      failed.recovery.errors.filter((item) => /injected compensation failure/.test(item)),
      ["injected compensation failure"],
      "one compensation failure is not duplicated as target-prefixed and raw error text",
    )
    assert.equal(
      failed.recovery.errors.some((item) => /^\.opencode\/skills\/find-blind-spots:/.test(item)),
      false,
    )
    assert.ok(failed.recovery.nextSteps.length > 0)
    assert.match(failed.message, /recovery-required/)
    assert.doesNotMatch(failed.message, /auto-restored|reverted|verified restoration/i)

    const findPath = join(skillsDir, "find-blind-spots")
    assert.equal(isSymlink(findPath), true)
    assert.equal(readlinkSync(findPath), join(repo, "skills", "find-blind-spots"))
    assert.equal(existsSync(join(skillsDir, "implement-from-prompt")), false)
    assert.equal(existsSync(join(skillsDir, "review-code")), false)
    assert.equal(readFileSync(unmanaged, "utf8"), "keep me\n")

    const backup = JSON.parse(
      readFileSync(join(project, ".peritia", "activation", "backup.json"), "utf8"),
    )
    assert.equal(backup.targets.length, 3)
    const receipt = JSON.parse(
      readFileSync(join(project, ".peritia", "activation", "receipt.json"), "utf8"),
    )
    assert.equal(receipt.status, "failed")
    assert.match(receipt.error, /injected mid-apply failure/)
    assert.deepEqual(receipt.recovery, failed.recovery)
    assert.equal(failed.receiptDigest, receipt.digest)
    assert.equal(failed.backupDigest, receipt.backupDigest)
    const parsedReceipt = parseActivationReceipt(receipt)
    assert.equal(parsedReceipt.value?.status, "failed")
    assert.deepEqual(parsedReceipt.value?.recovery, failed.recovery)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("activation apply receipt-write failure is reported without masking verified observed recovery", async () => {
  const base = tempRoot("peritia activation receipt write failure ")
  try {
    const project = makeProject(base, "project")
    const digest = planDigest(project)
    const failed = await runActivationApply(
      {
        project,
        planDigest: digest,
        yes: true,
        createdAt: FIXED_CREATED_AT,
      },
      {
        hooks: {
          beforeWrite({ kind }) {
            if (kind === "receipt") throw new Error("injected receipt write failure")
          },
        },
      },
    )
    assert.equal(failed.status, "failed")
    assert.equal(failed.ok, false)
    assert.equal(failed.recovery.outcome, "verified")
    assert.equal(failed.recovery.verified, true)
    assert.equal(failed.recovery.expectedState, "preimage")
    assert.deepEqual(failed.recovery.affectedTargets, [])
    assert.equal(failed.recovery.targets.length, 3)
    for (const targetState of failed.recovery.targets) {
      assert.equal(targetState.verified, true)
      assert.deepEqual(targetState.expected, { kind: "absent" })
      assert.deepEqual(targetState.observed, { kind: "absent" })
      assert.equal(targetState.error, null)
    }
    assert.ok(failed.diagnostics.some((item) => item.code === "apply-failed"))
    assert.ok(failed.diagnostics.some((item) => item.code === "failure-receipt-failed"))
    assert.match(failed.message, /verified restoration/)
    assert.doesNotMatch(failed.message, /auto-restored|reverted/i)
    for (const id of coreSkills) {
      assert.equal(existsSync(join(project, ".opencode", "skills", id)), false)
    }
    assert.equal(existsSync(join(project, ".peritia", "activation", "backup.json")), true)
    assert.equal(existsSync(join(project, ".peritia", "activation", "receipt.json")), false)
    assert.equal(failed.receiptDigest, null)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("activation rollback failure observes applied postimage, preserves receipt/unmanaged state and never claims reversion", async () => {
  const base = tempRoot("peritia activation recovery rollback ")
  try {
    const project = makeProject(base, "project")
    const digest = planDigest(project)
    const applied = run(applyScript, [
      "--project",
      project,
      "--plan-digest",
      digest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ])
    assert.equal(applied.status, 0, applied.stderr)
    const skillsDir = join(project, ".opencode", "skills")
    const unmanaged = join(skillsDir, "unmanaged-note.txt")
    writeFileSync(unmanaged, "keep me\n")
    const backupPath = join(project, ".peritia", "activation", "backup.json")
    const receiptPath = join(project, ".peritia", "activation", "receipt.json")
    const backupBytes = readFileSync(backupPath, "utf8")
    const receiptBytes = readFileSync(receiptPath, "utf8")
    const backup = JSON.parse(backupBytes)
    const firstEntry = backup.targets[0]
    const secondEntry = backup.targets[1]
    const firstTargetAbs = join(project, firstEntry.target)
    const secondTargetAbs = join(project, secondEntry.target)

    const failed = await runActivationRollback(
      {
        project,
        createdAt: ROLLBACK_CREATED_AT,
      },
      {
        hooks: {
          beforeOperation({ index }) {
            if (index === 1) throw new Error("injected rollback failure")
          },
          beforeCompensation({ target }) {
            if (target === firstEntry.target) {
              throw new Error("injected rollback compensation failure")
            }
          },
        },
      },
    )
    assert.equal(failed.status, "failed")
    assert.equal(failed.ok, false)
    assert.equal(failed.recovery.outcome, "recovery-required")
    assert.equal(failed.recovery.expectedState, "applied-postimage")
    assert.deepEqual(failed.recovery.affectedTargets, [firstEntry.target])
    assert.equal(
      failed.recovery.targets.length,
      3,
      "every transaction target (including the failed rollback target) is observed",
    )
    assert.deepEqual(
      failed.recovery.targets.map((item) => [item.target, item.verified]),
      [
        [firstEntry.target, false],
        [secondEntry.target, true],
        [backup.targets[2].target, true],
      ],
    )
    const targetState = failed.recovery.targets[0]
    assert.equal(targetState.target, firstEntry.target)
    assert.equal(targetState.verified, false)
    assert.deepEqual(targetState.expected, { kind: "symlink", target: firstEntry.source })
    assert.deepEqual(targetState.observed, { kind: "absent" })
    assert.match(targetState.error, /injected rollback compensation failure/)
    assert.ok(failed.recovery.errors.some((item) => /injected rollback failure/.test(item)))
    assert.deepEqual(
      failed.recovery.errors.filter((item) => /injected rollback compensation failure/.test(item)),
      ["injected rollback compensation failure"],
      "rollback compensation failure is not duplicated as target-prefixed and raw error text",
    )
    assert.equal(
      failed.recovery.errors.some((item) => item.startsWith(`${firstEntry.target}:`)),
      false,
    )
    assert.ok(failed.recovery.nextSteps.length > 0)
    assert.match(failed.message, /recovery-required/)
    assert.doesNotMatch(failed.message, /reverted/i)

    assert.equal(existsSync(firstTargetAbs), false)
    assert.equal(isSymlink(secondTargetAbs), true)
    assert.equal(readlinkSync(secondTargetAbs), secondEntry.source)
    const untouched = backup.targets[2]
    assert.equal(isSymlink(join(project, untouched.target)), true)
    assert.equal(readFileSync(unmanaged, "utf8"), "keep me\n")
    assert.equal(readFileSync(receiptPath, "utf8"), receiptBytes)
    assert.equal(readFileSync(backupPath, "utf8"), backupBytes)
    const receipt = JSON.parse(readFileSync(receiptPath, "utf8"))
    assert.equal(receipt.status, "applied")
    assert.equal(failed.receiptDigest, receipt.digest)

    // A rollback receipt-write failure with successful compensation verifies
    // the applied postimage and still keeps the applied receipt intact.
    const secondProject = makeProject(base, "second")
    const secondDigest = planDigest(secondProject)
    const secondApply = run(applyScript, [
      "--project",
      secondProject,
      "--plan-digest",
      secondDigest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ])
    assert.equal(secondApply.status, 0, secondApply.stderr)
    const secondReceiptPath = join(secondProject, ".peritia", "activation", "receipt.json")
    const secondReceiptBytes = readFileSync(secondReceiptPath, "utf8")
    const verifiedRollback = await runActivationRollback(
      { project: secondProject, createdAt: ROLLBACK_CREATED_AT },
      {
        hooks: {
          beforeWrite({ kind }) {
            if (kind === "receipt") throw new Error("injected rollback receipt write failure")
          },
        },
      },
    )
    assert.equal(verifiedRollback.status, "failed")
    assert.equal(verifiedRollback.ok, false)
    assert.equal(verifiedRollback.recovery.outcome, "verified")
    assert.equal(verifiedRollback.recovery.expectedState, "applied-postimage")
    assert.deepEqual(verifiedRollback.recovery.affectedTargets, [])
    assert.equal(verifiedRollback.recovery.targets.length, 3)
    assert.equal(verifiedRollback.recovery.targets.every((item) => item.verified), true)
    assert.match(verifiedRollback.message, /verified/)
    assert.doesNotMatch(verifiedRollback.message, /reverted/i)
    assert.equal(readFileSync(secondReceiptPath, "utf8"), secondReceiptBytes)
    for (const id of coreSkills) {
      const target = join(secondProject, ".opencode", "skills", id)
      assert.equal(isSymlink(target), true)
      assert.equal(readlinkSync(target), join(repo, "skills", id))
    }
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

// --- durable journal, reconciliation, doctor and fault-injection -------------

function baseAppliedTransaction() {
  const facts = baseFacts()
  const digest = resolveCapabilityProfile(facts).digest
  const applied = evaluateActivationApply({
    facts,
    approval: { planDigest: digest, yes: true },
    createdAt: FIXED_CREATED_AT,
    prior: { receipt: null, backup: null },
  })
  return applied.transaction
}

function validJournal(overrides = {}) {
  const transaction = baseAppliedTransaction()
  const journal = buildActivationJournal({
    createdAt: FIXED_CREATED_AT,
    receipt: transaction.receipt,
    backup: transaction.backup,
    phase: "prepared",
    previous: { receipt: null, backup: null },
  })
  return { ...journal, ...overrides }
}

function resealReceipt(receipt) {
  const { digest: _drop, ...base } = receipt
  return { ...base, digest: activationDigest(base) }
}

function resealBackup(backup) {
  const { digest: _drop, ...base } = backup
  return { ...base, digest: activationDigest(base) }
}

function resealJournal(journal) {
  const { digest: _drop, ...base } = journal
  return { ...base, digest: activationDigest(base) }
}

test("pure activation journal is deterministic, versioned, bounded and rejects unknown/incompatible state without destroying legacy v1 readability", () => {
  const transaction = baseAppliedTransaction()
  const journal = validJournal()
  assert.equal(ACTIVATION_JOURNAL_KIND, "activation-journal")
  assert.equal(ACTIVATION_JOURNAL_VERSION, "1.0.0")
  assert.equal(journal.kind, "activation-journal")
  assert.equal(journal.version, "1.0.0")
  assert.equal(journal.phase, "prepared")
  assert.equal(journal.planDigest, transaction.receipt.planDigest)
  assert.equal(journal.backupDigest, transaction.backup.digest)
  assert.equal(journal.postimageDigest, transaction.receipt.postimageDigest)
  assert.deepEqual(journal.previous, { receipt: null, backup: null })
  assert.equal(journal.operations.length, 1)
  assert.deepEqual(journal.operations[0], {
    target: ".opencode/skills/alpha",
    host: "opencode",
    skillId: "alpha",
    action: "create-link",
    source: "/repo/skills/alpha",
    preimage: { kind: "missing" },
    postimage: {
      kind: "symlink",
      target: "/repo/skills/alpha",
      skillId: "alpha",
      managed: true,
      dangling: false,
    },
  })
  assert.deepEqual(validJournal(), journal, "journal construction is deterministic")
  const parsed = parseActivationJournal(journal)
  assert.deepEqual(parsed.diagnostics, [])
  assert.deepEqual(parsed.value, journal)
  const mutating = withActivationJournalPhase(journal, "mutating")
  assert.equal(mutating.phase, "mutating")
  assert.notEqual(mutating.digest, journal.digest)
  assert.equal(parseActivationJournal(mutating).value?.phase, "mutating")
  assert.equal(parseActivationJournal({ ...journal, phase: "unknown-phase" }).value, null)

  for (const [label, candidate, pattern] of [
    ["future version", { ...journal, version: "2.0.0" }, /journal-version-incompatible/],
    ["wrong kind", { ...journal, kind: "future-journal" }, /journal-version-incompatible/],
    ["tampered digest", { ...journal, digest: "sha256:" + "0".repeat(64) }, /journal-malformed/],
    ["tampered operations", { ...journal, operations: [] }, /journal-malformed/],
    ["malformed previous", { ...journal, previous: { receipt: { kind: "activation-receipt" }, backup: null } }, /journal-malformed/],
  ]) {
    const result = parseActivationJournal(candidate)
    assert.equal(result.value, null, label)
    assert.ok(
      result.diagnostics.some((item) => pattern.test(item.code)),
      `${label}: ${result.diagnostics.map((item) => item.code).join(",")}`,
    )
  }
  const badPostimage = resealJournal({
    ...journal,
    postimage: { targets: { ".opencode/skills/alpha": { kind: "missing" } } },
    postimageDigest: activationDigest({ targets: { ".opencode/skills/alpha": { kind: "missing" } } }),
  })
  assert.equal(parseActivationJournal(badPostimage).value, null)

  // Versioned v1 receipts/backups keep parsing; future/incompatible versions
  // fail closed with an explicit version-incompatible diagnostic.
  assert.equal(parseActivationReceipt(transaction.receipt).value?.version, "1.0.0")
  assert.equal(parseActivationBackup(transaction.backup).value?.version, "1.0.0")
  const futureReceipt = resealReceipt({ ...transaction.receipt, version: "2.0.0" })
  const futureReceiptResult = parseActivationReceipt(futureReceipt)
  assert.equal(futureReceiptResult.value, null)
  assert.ok(futureReceiptResult.diagnostics.some((item) => item.code === "receipt-version-incompatible"))
  const futureBackup = resealBackup({ ...transaction.backup, version: "2.0.0" })
  const futureBackupResult = parseActivationBackup(futureBackup)
  assert.equal(futureBackupResult.value, null)
  assert.ok(futureBackupResult.diagnostics.some((item) => item.code === "backup-version-incompatible"))
})

test("recovery fields are rejected on non-failed receipts and compensation error text is deduplicated", () => {
  const transaction = baseAppliedTransaction()
  const recovery = classifyActivationRecovery({
    expectedState: "preimage",
    errors: ["same error", "same error", "other failure"],
    targets: [
      {
        target: ".opencode/skills/alpha",
        expected: { kind: "absent" },
        observed: { kind: "absent" },
        error: "same error",
      },
      {
        target: ".claude/skills/beta",
        expected: { kind: "absent" },
        observed: { kind: "absent" },
        error: "other failure",
      },
    ],
  })
  assert.deepEqual(recovery.errors, ["same error", "other failure"])

  for (const status of ["applied", "rolled_back"]) {
    const base = resealReceipt({
      ...transaction.receipt,
      status,
      ...(status === "rolled_back" ? { rollback: nonNullRollback(transaction) } : {}),
      recovery,
    })
    const parsed = parseActivationReceipt(base)
    assert.equal(parsed.value, null, `${status} receipt must reject recovery`)
    assert.ok(parsed.diagnostics.some((item) => item.code === "receipt-malformed"))
    assert.ok(
      parsed.diagnostics.some((item) => /recovery fields are only allowed when status is failed/.test(item.message)),
    )
  }
  const legacyFailed = buildFailedActivationReceipt({
    planDigest: transaction.receipt.planDigest,
    approval: transaction.receipt.approval,
    createdAt: FIXED_CREATED_AT,
    backupDigest: transaction.backup.digest,
    error: "failed",
    recovery,
  })
  assert.equal(parseActivationReceipt(legacyFailed).value?.status, "failed")
  assert.equal(parseActivationReceipt(legacyFailed).value?.recovery?.errors.length, 2)
})

function nonNullRollback(transaction) {
  return {
    createdAt: ROLLBACK_CREATED_AT,
    operations: [
      {
        target: ".opencode/skills/alpha",
        host: "opencode",
        skillId: "alpha",
        action: "create-link",
        source: "/repo/skills/alpha",
        outcome: "removed",
      },
    ],
    postimage: { targets: { ".opencode/skills/alpha": { kind: "missing" } } },
    postimageDigest: activationDigest({ targets: { ".opencode/skills/alpha": { kind: "missing" } } }),
  }
}

test("pure journal assessment and reconciliation classify every operation target against preimage/applied postimage/unexpected/unreadable", () => {
  const transaction = baseAppliedTransaction()
  const journal = validJournal()
  const matchingReceipt = transaction.receipt
  const applied = assessActivationJournal(
    withActivationJournalPhase(journal, "applied"),
    matchingReceipt,
    transaction.backup,
  )
  assert.equal(applied.state, "applied")
  assert.equal(applied.incomplete, false)
  assert.equal(applied.recoveryRequired, false)
  const prepared = assessActivationJournal(journal, null, transaction.backup)
  assert.equal(prepared.state, "incomplete")
  assert.equal(prepared.incomplete, true)
  assert.equal(prepared.recoveryRequired, true)
  assert.equal(prepared.active, true)
  const mismatched = assessActivationJournal(
    withActivationJournalPhase(journal, "applied"),
    null,
    transaction.backup,
  )
  assert.equal(mismatched.incomplete, true)
  assert.equal(mismatched.recoveryRequired, true)
  const rollbackIncomplete = assessActivationJournal(
    withActivationJournalPhase(journal, "rolling-back"),
    matchingReceipt,
    transaction.backup,
  )
  assert.equal(rollbackIncomplete.incomplete, true)
  assert.equal(rollbackIncomplete.recoveryRequired, true)
  assert.equal(assessActivationJournal(withActivationJournalPhase(journal, "failed"), matchingReceipt, transaction.backup).state, "failed")
  assert.equal(assessActivationJournal(withActivationJournalPhase(journal, "rolled-back"), matchingReceipt, transaction.backup).state, "rolled-back")

  const absent = reconcileActivationJournal({
    journal,
    observations: { ".opencode/skills/alpha": { kind: "absent" } },
  })
  assert.equal(absent.decision, "noop")
  assert.equal(absent.outcome, "verified")
  assert.equal(absent.verified, true)
  assert.deepEqual(absent.affectedTargets, [])
  assert.deepEqual(absent.preimageTargets, [".opencode/skills/alpha"])
  assert.deepEqual(absent.postimageTargets, [])

  const stillApplied = reconcileActivationJournal({
    journal,
    observations: {
      ".opencode/skills/alpha": { kind: "symlink", target: "/repo/skills/alpha" },
    },
  })
  assert.equal(stillApplied.decision, "restore")
  assert.equal(stillApplied.safeToRestore, true)
  assert.equal(stillApplied.verified, false)
  assert.deepEqual(stillApplied.postimageTargets, [".opencode/skills/alpha"])
  assert.deepEqual(stillApplied.affectedTargets, [".opencode/skills/alpha"])
  assert.match(stillApplied.message, /recovery-required/)
  assert.ok(stillApplied.nextSteps.some((step) => /peritia activation rollback/.test(step)))

  for (const [label, observed, state] of [
    ["file", { kind: "file" }, "unexpected"],
    ["directory", { kind: "directory" }, "unexpected"],
    ["other", { kind: "other" }, "unexpected"],
    ["wrong symlink", { kind: "symlink", target: "/repo/skills/other" }, "unexpected"],
    ["unreadable", { kind: "unreadable", error: "EACCES: denied" }, "unreadable"],
  ]) {
    const result = reconcileActivationJournal({
      journal,
      observations: { ".opencode/skills/alpha": observed },
    })
    assert.equal(result.decision, "recovery-required", label)
    assert.equal(result.safeToRestore, false, label)
    assert.equal(result.verified, false, label)
    assert.deepEqual(result.affectedTargets, [".opencode/skills/alpha"], label)
    assert.equal(result.targets[0].state, state, label)
    assert.ok(result.nextSteps.length > 0, label)
    assert.match(result.message, /recovery-required/, label)
  }
  const missingObservation = reconcileActivationJournal({ journal, observations: {} })
  assert.equal(missingObservation.decision, "recovery-required")
  assert.deepEqual(missingObservation.unreadableTargets, [".opencode/skills/alpha"])
  assert.ok(missingObservation.errors.some((item) => /no observation supplied/.test(item)))

  assert.deepEqual(
    classifyActivationTargetObservation({
      expectedPreimage: { kind: "absent" },
      expectedPostimage: { kind: "symlink", target: "/repo/skills/alpha" },
      observed: { kind: "symlink", target: "/repo/skills/alpha" },
    }),
    { state: "applied-postimage", verified: true, error: null },
  )
})

test("pure activation doctor summary reports inactive/applied/rolled_back/failed/verified/recovery-required/incomplete/broken states", () => {
  const empty = {
    stateDirExists: false,
    stateDirError: null,
    receipt: { exists: false, value: null, error: null },
    backup: { exists: false, value: null, error: null },
    journal: { exists: false, value: null, error: null },
    observed: {},
  }
  assert.equal(summarizeActivationState(empty).status, "inactive")
  assert.equal(summarizeActivationState(empty).readOnly, true)

  const transaction = baseAppliedTransaction()
  const journal = validJournal()
  const appliedJournal = withActivationJournalPhase(journal, "applied")
  const observed = {
    ".opencode/skills/alpha": { kind: "symlink", target: "/repo/skills/alpha" },
  }
  const applied = summarizeActivationState({
    stateDirExists: true,
    stateDirError: null,
    receipt: { exists: true, value: transaction.receipt, error: null },
    backup: { exists: true, value: transaction.backup, error: null },
    journal: { exists: true, value: appliedJournal, error: null },
    observed,
  })
  assert.equal(applied.status, "applied")
  assert.equal(applied.journal.incomplete, false)
  assert.equal(applied.targets[0].state, "applied-postimage")
  assert.equal(applied.targets[0].verified, true)
  assert.deepEqual(applied.affectedTargets, [])

  const incomplete = summarizeActivationState({
    stateDirExists: true,
    stateDirError: null,
    receipt: { exists: false, value: null, error: null },
    backup: { exists: true, value: transaction.backup, error: null },
    journal: { exists: true, value: journal, error: null },
    observed,
  })
  assert.equal(incomplete.status, "incomplete-journal")
  assert.equal(incomplete.active, true)
  assert.equal(incomplete.journal.incomplete, true)
  assert.equal(incomplete.journal.recoveryRequired, true)
  assert.deepEqual(incomplete.affectedTargets, [".opencode/skills/alpha"])
  assert.ok(incomplete.nextSteps.some((step) => /peritia activation rollback/.test(step)))

  const verification = classifyActivationRecovery({
    expectedState: "preimage",
    errors: ["original failure"],
    targets: [
      {
        target: ".opencode/skills/alpha",
        expected: { kind: "absent" },
        observed: { kind: "absent" },
      },
    ],
  })
  const verifiedFailed = buildFailedActivationReceipt({
    planDigest: transaction.receipt.planDigest,
    approval: transaction.receipt.approval,
    createdAt: FIXED_CREATED_AT,
    backupDigest: transaction.backup.digest,
    error: "original failure",
    recovery: verification,
  })
  const verified = summarizeActivationState({
    stateDirExists: true,
    stateDirError: null,
    receipt: { exists: true, value: verifiedFailed, error: null },
    backup: { exists: true, value: transaction.backup, error: null },
    journal: { exists: true, value: withActivationJournalPhase(journal, "failed"), error: null },
    observed: { ".opencode/skills/alpha": { kind: "absent" } },
  })
  assert.equal(verified.status, "verified-recovery")
  assert.equal(verified.receipt.verifiedRecovery, true)
  assert.equal(verified.receipt.recoveryOutcome, "verified")

  const stillThere = classifyActivationRecovery({
    expectedState: "preimage",
    errors: ["original failure"],
    targets: [
      {
        target: ".opencode/skills/alpha",
        expected: { kind: "absent" },
        observed: { kind: "file" },
        error: "EACCES",
      },
    ],
  })
  const recoveryRequiredFailed = buildFailedActivationReceipt({
    planDigest: transaction.receipt.planDigest,
    approval: transaction.receipt.approval,
    createdAt: FIXED_CREATED_AT,
    backupDigest: transaction.backup.digest,
    error: "original failure",
    recovery: stillThere,
  })
  const required = summarizeActivationState({
    stateDirExists: true,
    stateDirError: null,
    receipt: { exists: true, value: recoveryRequiredFailed, error: null },
    backup: { exists: true, value: transaction.backup, error: null },
    journal: { exists: true, value: withActivationJournalPhase(journal, "failed"), error: null },
    observed: { ".opencode/skills/alpha": { kind: "file" } },
  })
  assert.equal(required.status, "recovery-required")
  assert.deepEqual(required.affectedTargets, [".opencode/skills/alpha"])
  assert.equal(required.receipt.recoveryOutcome, "recovery-required")

  const broken = summarizeActivationState({
    ...empty,
    stateDirExists: true,
    journal: { exists: true, value: { kind: "activation-journal", version: "9.9.9" }, error: null },
  })
  assert.equal(broken.status, "broken")
  assert.ok(broken.errors.some((item) => /journal-version-incompatible/.test(item)))
  assert.ok(broken.nextSteps.length > 0)
  const parseBroken = summarizeActivationState({
    ...empty,
    stateDirExists: true,
    journal: { exists: true, value: null, error: "cannot parse activation journal: bad json" },
  })
  assert.equal(parseBroken.status, "broken")
  assert.ok(parseBroken.journal.error && /cannot parse/.test(parseBroken.journal.error))
})

function spawnTerminationChild(mode, project, digest) {
  const moduleUrl = pathToFileURL(join(here, "activation-io.mjs")).href
  const code = `
import { runActivationApply } from ${JSON.stringify(moduleUrl)}
const project = process.env.PERITIA_TEST_PROJECT
const digest = process.env.PERITIA_TEST_DIGEST
const mode = process.env.PERITIA_TEST_MODE
const hooks = {}
if (mode === "after-backup") hooks.afterBackup = () => process.kill(process.pid, "SIGKILL")
if (mode === "between-mutations") hooks.afterOperation = ({ index }) => { if (index === 0) process.kill(process.pid, "SIGKILL") }
if (mode === "before-receipt") hooks.beforeWrite = ({ kind }) => { if (kind === "receipt") process.kill(process.pid, "SIGKILL") }
await runActivationApply(
  { project, planDigest: digest, yes: true, createdAt: ${JSON.stringify(FIXED_CREATED_AT)} },
  { hooks },
)
`
  return spawnSync(process.execPath, ["--input-type=module", "-e", code], {
    encoding: "utf8",
    env: {
      ...process.env,
      PERITIA_TEST_MODE: mode,
      PERITIA_TEST_PROJECT: project,
      PERITIA_TEST_DIGEST: digest,
    },
  })
}

function spawnRollbackTerminationChild(project) {
  const moduleUrl = pathToFileURL(join(here, "activation-io.mjs")).href
  const code = `
import { runActivationRollback } from ${JSON.stringify(moduleUrl)}
const project = process.env.PERITIA_TEST_PROJECT
await runActivationRollback(
  { project, createdAt: ${JSON.stringify(ROLLBACK_CREATED_AT)} },
  {
    hooks: {
      afterOperation({ index }) {
        if (index === 0) process.kill(process.pid, "SIGKILL")
      },
    },
  },
)
`
  return spawnSync(process.execPath, ["--input-type=module", "-e", code], {
    encoding: "utf8",
    env: { ...process.env, PERITIA_TEST_PROJECT: project },
  })
}

test("real process termination after backup/between mutations/before receipt leaves a durable incomplete journal; apply refuses and rollback recovers idempotently", () => {
  const base = tempRoot("peritia activation termination ")
  try {
    for (const [mode, expectedPhase, mutatedCount] of [
      ["after-backup", "prepared", 0],
      ["between-mutations", "mutating", 1],
      ["before-receipt", "mutating", 3],
    ]) {
      const project = makeProject(base, mode)
      const digest = planDigest(project)
      const child = spawnTerminationChild(mode, project, digest)
      assert.equal(child.signal, "SIGKILL", `${mode}: ${child.stderr}`)
      const journalPath = join(project, ".peritia", "activation", "journal.json")
      const backupPath = join(project, ".peritia", "activation", "backup.json")
      const receiptPath = join(project, ".peritia", "activation", "receipt.json")
      const journal = JSON.parse(readFileSync(journalPath, "utf8"))
      assert.equal(parseActivationJournal(journal).value?.phase, expectedPhase, mode)
      assert.equal(existsSync(backupPath), true, `${mode}: durable backup exists`)
      assert.equal(existsSync(receiptPath), false, `${mode}: no receipt before termination`)
      const actualMutated = coreSkills.filter((id) =>
        isSymlink(join(project, ".opencode", "skills", id)),
      )
      assert.equal(actualMutated.length, mutatedCount, `${mode}: mutated target count`)

      assert.equal(
        existsSync(join(project, ACTIVATION_LOCK_PATH, "owner.json")),
        true,
        `${mode}: killed holder leaves a stale lock`,
      )
      const beforeRefusal = snapshotTree(project)
      const beforeRefusalWithoutLock = beforeRefusal.filter(
        ([name]) => name !== ACTIVATION_LOCK_PATH && !name.startsWith(`${ACTIVATION_LOCK_PATH}/`),
      )
      const refused = run(applyScript, [
        "--project",
        project,
        "--plan-digest",
        digest,
        "--yes",
        "--created-at",
        FIXED_CREATED_AT,
        "--json",
      ])
      assert.equal(refused.status, 1, `${mode}: ${refused.stderr}`)
      const refusedOutput = JSON.parse(refused.stdout)
      assert.equal(refusedOutput.status, "refused", mode)
      assert.ok(refusedOutput.diagnostics.some((item) => item.code === "journal-incomplete"), mode)
      assert.ok(refusedOutput.diagnostics.some((item) => item.code === "recovery-required"), mode)
      assert.match(refusedOutput.message, /recovery-required/, mode)
      assert.ok(refusedOutput.recovery, `${mode}: recovery record present`)
      assert.equal(refusedOutput.recovery.targets.length, 3, mode)
      assert.equal(
        existsSync(join(project, ACTIVATION_LOCK_PATH)),
        false,
        `${mode}: stale lock is reclaimed and the next invocation's own lock is released`,
      )
      assert.deepEqual(
        snapshotTree(project),
        beforeRefusalWithoutLock,
        `${mode}: stale-lock reclaim changes nothing except the reclaimed lock`,
      )

      const recovered = run(rollbackScript, [
        "--project",
        project,
        "--created-at",
        ROLLBACK_CREATED_AT,
        "--json",
      ])
      assert.equal(recovered.status, 0, `${mode}: ${recovered.stderr}`)
      const recoveredOutput = JSON.parse(recovered.stdout)
      assert.ok(
        recoveredOutput.status === "rolled_back" || recoveredOutput.status === "noop",
        `${mode}: ${recoveredOutput.status}`,
      )
      assert.equal(recoveredOutput.recovery.outcome, "verified", mode)
      assert.deepEqual(recoveredOutput.recovery.affectedTargets, [], mode)
      for (const id of coreSkills) {
        assert.equal(isSymlink(join(project, ".opencode", "skills", id)), false, `${mode}: ${id}`)
      }
      const finalized = JSON.parse(readFileSync(journalPath, "utf8"))
      assert.equal(parseActivationJournal(finalized).value?.phase, "rolled-back", mode)
      assert.equal(existsSync(receiptPath), false, `${mode}: no receipt invented`)
      const afterRecovery = snapshotTree(project)
      const repeated = run(rollbackScript, [
        "--project",
        project,
        "--created-at",
        ROLLBACK_CREATED_AT,
        "--json",
      ])
      assert.equal(repeated.status, 0, `${mode}: ${repeated.stderr}`)
      assert.equal(JSON.parse(repeated.stdout).status, "noop", mode)
      assert.deepEqual(snapshotTree(project), afterRecovery, `${mode}: repeated recovery idempotent`)
      const reapplied = run(applyScript, [
        "--project",
        project,
        "--plan-digest",
        digest,
        "--yes",
        "--created-at",
        FIXED_CREATED_AT,
        "--json",
      ])
      assert.equal(reapplied.status, 0, `${mode}: ${reapplied.stderr}`)
      assert.equal(JSON.parse(reapplied.stdout).status, "applied", mode)
    }
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("real process termination during rollback leaves rolling-back journal; rollback safely completes and repeats as noop", () => {
  const base = tempRoot("peritia activation rollback termination ")
  try {
    const project = makeProject(base)
    const digest = planDigest(project)
    const applied = run(applyScript, [
      "--project",
      project,
      "--plan-digest",
      digest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ])
    assert.equal(applied.status, 0, applied.stderr)
    const child = spawnRollbackTerminationChild(project)
    assert.equal(child.signal, "SIGKILL", child.stderr)
    const journalPath = join(project, ".peritia", "activation", "journal.json")
    const receiptPath = join(project, ".peritia", "activation", "receipt.json")
    const journal = JSON.parse(readFileSync(journalPath, "utf8"))
    assert.equal(parseActivationJournal(journal).value?.phase, "rolling-back")
    assert.equal(JSON.parse(readFileSync(receiptPath, "utf8")).status, "applied")
    assert.equal(isSymlink(join(project, ".opencode", "skills", "find-blind-spots")), false)
    assert.equal(isSymlink(join(project, ".opencode", "skills", "implement-from-prompt")), true)

    const recovered = run(rollbackScript, [
      "--project",
      project,
      "--created-at",
      ROLLBACK_CREATED_AT,
      "--json",
    ])
    assert.equal(recovered.status, 0, recovered.stderr)
    const output = JSON.parse(recovered.stdout)
    assert.equal(output.status, "rolled_back")
    assert.equal(output.recovery.outcome, "verified")
    assert.equal(JSON.parse(readFileSync(receiptPath, "utf8")).status, "rolled_back")
    assert.equal(parseActivationJournal(JSON.parse(readFileSync(journalPath, "utf8"))).value?.phase, "rolled-back")
    for (const id of coreSkills) {
      assert.equal(isSymlink(join(project, ".opencode", "skills", id)), false, id)
    }
    const after = snapshotTree(project)
    const repeated = run(rollbackScript, [
      "--project",
      project,
      "--created-at",
      ROLLBACK_CREATED_AT,
      "--json",
    ])
    assert.equal(repeated.status, 0, repeated.stderr)
    assert.equal(JSON.parse(repeated.stdout).status, "noop")
    assert.deepEqual(snapshotTree(project), after)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("prior applied rollback ownership is restored after a verified failed new apply and preserved in the journal on recovery-required", async () => {
  const base = tempRoot("peritia activation prior ownership ")
  try {
    // Case 1: verified compensation restores prior receipt/backup and rollback
    // still owns the prior applied transaction.
    const project = makeProject(base, "restored")
    const firstDigest = planDigest(project)
    const first = run(applyScript, [
      "--project",
      project,
      "--plan-digest",
      firstDigest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ])
    assert.equal(first.status, 0, first.stderr)
    const receiptPath = join(project, ".peritia", "activation", "receipt.json")
    const backupPath = join(project, ".peritia", "activation", "backup.json")
    const priorReceiptBytes = readFileSync(receiptPath, "utf8")
    const priorBackupBytes = readFileSync(backupPath, "utf8")
    const priorReceipt = JSON.parse(priorReceiptBytes)
    const priorBackup = JSON.parse(priorBackupBytes)
    writeProfile(project, { version: 1, extends: "core", enabled: ["python-luminary"] })
    const secondDigest = planDigest(project)
    let receiptFailureInjected = false
    const second = await runActivationApply(
      {
        project,
        planDigest: secondDigest,
        yes: true,
        createdAt: ROLLBACK_CREATED_AT,
      },
      {
        hooks: {
          beforeWrite({ kind }) {
            if (kind !== "receipt" || receiptFailureInjected) return
            receiptFailureInjected = true
            throw new Error("injected post-mutation receipt failure")
          },
        },
      },
    )
    assert.equal(second.status, "failed")
    assert.equal(second.recovery.outcome, "verified")
    assert.ok(second.diagnostics.some((item) => item.code === "prior-state-restored"))
    assert.equal(existsSync(join(project, ".opencode", "skills", "python-luminary")), false)
    assert.equal(readFileSync(receiptPath, "utf8"), priorReceiptBytes, "prior receipt restored")
    assert.equal(readFileSync(backupPath, "utf8"), priorBackupBytes, "prior backup restored")
    for (const id of coreSkills) {
      assert.equal(isSymlink(join(project, ".opencode", "skills", id)), true, id)
    }
    const failedJournal = parseActivationJournal(
      JSON.parse(readFileSync(join(project, ".peritia", "activation", "journal.json"), "utf8")),
    ).value
    assert.equal(failedJournal?.phase, "failed")
    assert.deepEqual(failedJournal?.previous.receipt, priorReceipt)
    assert.deepEqual(failedJournal?.previous.backup, priorBackup)
    const rollback = run(rollbackScript, [
      "--project",
      project,
      "--created-at",
      ROLLBACK_CREATED_AT,
      "--json",
    ])
    assert.equal(rollback.status, 0, rollback.stderr)
    assert.equal(JSON.parse(rollback.stdout).status, "rolled_back")
    for (const id of coreSkills) {
      assert.equal(isSymlink(join(project, ".opencode", "skills", id)), false, `rolled back ${id}`)
    }

    // Case 2: compensation failure preserves the prior receipt/backup inside
    // the journal explicitly and reports recovery-required.
    const preserved = makeProject(base, "preserved")
    const preservedDigest = planDigest(preserved)
    const firstPreserved = run(applyScript, [
      "--project",
      preserved,
      "--plan-digest",
      preservedDigest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ])
    assert.equal(firstPreserved.status, 0, firstPreserved.stderr)
    const preservedReceiptPath = join(preserved, ".peritia", "activation", "receipt.json")
    const preservedBackupPath = join(preserved, ".peritia", "activation", "backup.json")
    const oldReceipt = JSON.parse(readFileSync(preservedReceiptPath, "utf8"))
    const oldBackup = JSON.parse(readFileSync(preservedBackupPath, "utf8"))
    writeProfile(preserved, { version: 1, extends: "core", enabled: ["python-luminary"] })
    const preservedSecondDigest = planDigest(preserved)
    let preservedReceiptFailureInjected = false
    const failed = await runActivationApply(
      {
        project: preserved,
        planDigest: preservedSecondDigest,
        yes: true,
        createdAt: ROLLBACK_CREATED_AT,
      },
      {
        hooks: {
          beforeWrite({ kind }) {
            if (kind !== "receipt" || preservedReceiptFailureInjected) return
            preservedReceiptFailureInjected = true
            throw new Error("injected receipt failure")
          },
          beforeCompensation({ target }) {
            if (target === ".opencode/skills/python-luminary") {
              throw new Error("injected compensation failure")
            }
          },
        },
      },
    )
    assert.equal(failed.status, "failed")
    assert.equal(failed.recovery.outcome, "recovery-required")
    assert.deepEqual(failed.recovery.affectedTargets, [".opencode/skills/python-luminary"])
    assert.equal(isSymlink(join(preserved, ".opencode", "skills", "python-luminary")), true)
    const failureReceipt = JSON.parse(readFileSync(preservedReceiptPath, "utf8"))
    assert.equal(failureReceipt.status, "failed")
    assert.equal(failureReceipt.recovery.outcome, "recovery-required")
    const preservedJournal = parseActivationJournal(
      JSON.parse(readFileSync(join(preserved, ".peritia", "activation", "journal.json"), "utf8")),
    ).value
    assert.equal(preservedJournal?.phase, "failed")
    assert.deepEqual(preservedJournal?.previous.receipt, oldReceipt)
    assert.deepEqual(preservedJournal?.previous.backup, oldBackup)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("corrupt/malformed/incompatible journal, receipt and backup state fail closed with explicit diagnostics and zero writes", () => {
  const base = tempRoot("peritia activation state refusal ")
  try {
    const project = makeProject(base, "project")
    const activationDir = join(project, ".peritia", "activation")
    mkdirSync(activationDir, { recursive: true })
    const journalPath = join(activationDir, "journal.json")
    const receiptPath = join(activationDir, "receipt.json")
    const digest = planDigest(project)
    const applyArgs = [
      "--project",
      project,
      "--plan-digest",
      digest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ]
    const rollbackArgs = ["--project", project, "--created-at", ROLLBACK_CREATED_AT, "--json"]

    writeFileSync(journalPath, "{ not json")
    let before = snapshotTree(project)
    for (const [script, args] of [
      [applyScript, applyArgs],
      [rollbackScript, rollbackArgs],
    ]) {
      const result = run(script, args)
      assert.equal(result.status, 2, result.stderr)
      assert.equal(result.stdout, "")
      assert.match(result.stderr, /cannot parse activation journal/)
      assert.deepEqual(snapshotTree(project), before)
    }

    writeFileSync(
      journalPath,
      `${JSON.stringify({ kind: "activation-journal", version: "9.9.9", operations: [] }, null, 2)}\n`,
    )
    before = snapshotTree(project)
    const futureJournal = run(applyScript, applyArgs)
    assert.equal(futureJournal.status, 2)
    assert.equal(futureJournal.stdout, "")
    assert.match(futureJournal.stderr, /journal-version-incompatible/)
    assert.deepEqual(snapshotTree(project), before)
    const futureJournalRollback = run(rollbackScript, rollbackArgs)
    assert.equal(futureJournalRollback.status, 2)
    assert.match(futureJournalRollback.stderr, /journal-version-incompatible/)
    assert.deepEqual(snapshotTree(project), before)

    rmSync(journalPath)
    writeFileSync(
      receiptPath,
      `${JSON.stringify({ kind: "activation-receipt", version: "9.9.9" }, null, 2)}\n`,
    )
    before = snapshotTree(project)
    const futureReceipt = run(rollbackScript, rollbackArgs)
    assert.equal(futureReceipt.status, 2)
    assert.equal(futureReceipt.stdout, "")
    assert.match(futureReceipt.stderr, /receipt-version-incompatible/)
    assert.deepEqual(snapshotTree(project), before)

    // Legacy v1 applied receipt/backup remain readable when no journal exists.
    rmSync(receiptPath)
    const legacyProject = makeProject(base, "legacy")
    const legacyDigest = planDigest(legacyProject)
    const applied = run(applyScript, [
      "--project",
      legacyProject,
      "--plan-digest",
      legacyDigest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ])
    assert.equal(applied.status, 0, applied.stderr)
    rmSync(join(legacyProject, ".peritia", "activation", "journal.json"))
    const legacyRollback = run(rollbackScript, [
      "--project",
      legacyProject,
      "--created-at",
      ROLLBACK_CREATED_AT,
      "--json",
    ])
    assert.equal(legacyRollback.status, 0, legacyRollback.stderr)
    assert.equal(JSON.parse(legacyRollback.stdout).status, "rolled_back")
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("journal/backup write ENOSPC and EACCES failures fail closed before any target mutation with observed recovery", async () => {
  const base = tempRoot("peritia activation durable write failure ")
  try {
    for (const [kind, code] of [
      ["journal", "ENOSPC"],
      ["backup", "EACCES"],
    ]) {
      const project = makeProject(base, kind)
      const digest = planDigest(project)
      const failed = await runActivationApply(
        {
          project,
          planDigest: digest,
          yes: true,
          createdAt: FIXED_CREATED_AT,
        },
        {
          hooks: {
            beforeWrite({ kind: writeKind }) {
              if (writeKind === kind) {
                const error = new Error(`${code}: injected ${kind} write failure`)
                error.code = code
                throw error
              }
            },
          },
        },
      )
      assert.equal(failed.status, "failed", kind)
      assert.equal(failed.ok, false, kind)
      assert.equal(failed.recovery.outcome, "verified", kind)
      assert.equal(failed.recovery.targets.length, 3, kind)
      assert.deepEqual(failed.recovery.affectedTargets, [], kind)
      for (const id of coreSkills) {
        assert.equal(existsSync(join(project, ".opencode", "skills", id)), false, `${kind}: ${id}`)
      }
      assert.equal(existsSync(join(project, ".opencode")), false, `${kind}: no host root created`)
      const journalPath = join(project, ".peritia", "activation", "journal.json")
      if (kind === "journal") {
        assert.equal(existsSync(journalPath), false, "journal failure leaves no journal or mutation")
        assert.equal(existsSync(join(project, ".peritia", "activation", "backup.json")), false)
      } else {
        const journal = parseActivationJournal(JSON.parse(readFileSync(journalPath, "utf8"))).value
        assert.equal(journal?.phase, "failed")
        assert.equal(existsSync(join(project, ".peritia", "activation", "backup.json")), false)
      }
      const failureReceipt = parseActivationReceipt(
        JSON.parse(readFileSync(join(project, ".peritia", "activation", "receipt.json"), "utf8")),
      ).value
      assert.equal(failureReceipt?.status, "failed")
      assert.equal(failureReceipt?.recovery?.outcome, "verified")
    }
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("adapter leaves unexpected file/directory/conflicting symlink at a touched target untouched with recovery-required", async () => {
  const base = tempRoot("peritia activation unexpected target ")
  try {
    for (const kind of ["file", "directory", "conflicting-symlink"]) {
      const project = makeProject(base, kind)
      const digest = planDigest(project)
      const findPath = join(project, ".opencode", "skills", "find-blind-spots")
      let injectedSentinel = null
      const failed = await runActivationApply(
        {
          project,
          planDigest: digest,
          yes: true,
          createdAt: FIXED_CREATED_AT,
        },
        {
          hooks: {
            beforeOperation({ index }) {
              if (index !== 1) return
              rmSync(findPath, { force: true })
              if (kind === "file") {
                injectedSentinel = "unmanaged file sentinel\n"
                writeFileSync(findPath, injectedSentinel)
              } else if (kind === "directory") {
                mkdirSync(findPath, { recursive: true })
                writeFileSync(join(findPath, "SKILL.md"), "unmanaged directory sentinel\n")
                injectedSentinel = "unmanaged directory sentinel\n"
              } else {
                injectedSentinel = join(repo, "skills", "python-luminary")
                symlinkSync(injectedSentinel, findPath)
              }
              throw new Error(`injected failure after unexpected ${kind}`)
            },
          },
        },
      )
      assert.equal(failed.status, "failed", kind)
      assert.equal(failed.recovery.outcome, "recovery-required", kind)
      assert.deepEqual(failed.recovery.affectedTargets, [".opencode/skills/find-blind-spots"], kind)
      assert.equal(failed.recovery.targets.length, 3, kind)
      const finding = failed.recovery.targets.find(
        (item) => item.target === ".opencode/skills/find-blind-spots",
      )
      assert.equal(finding.verified, false, kind)
      assert.equal(
        finding.observed.kind,
        kind === "file" ? "file" : kind === "directory" ? "directory" : "symlink",
        kind,
      )
      assert.equal(
        classifyActivationTargetObservation({
          expectedPreimage: { kind: "absent" },
          expectedPostimage: { kind: "symlink", target: join(repo, "skills", "find-blind-spots") },
          observed: finding.observed,
        }).state,
        "unexpected",
        kind,
      )
      assert.ok(new Set(failed.recovery.errors).size === failed.recovery.errors.length, "deduped errors")
      const failureReceipt = JSON.parse(
        readFileSync(join(project, ".peritia", "activation", "receipt.json"), "utf8"),
      )
      assert.equal(failureReceipt.status, "failed", kind)
      assert.equal(failureReceipt.recovery.outcome, "recovery-required", kind)
      if (kind === "file") {
        assert.equal(lstatSync(findPath).isFile(), true)
        assert.equal(readFileSync(findPath, "utf8"), injectedSentinel)
      } else if (kind === "directory") {
        assert.equal(lstatSync(findPath).isDirectory(), true)
        assert.equal(readFileSync(join(findPath, "SKILL.md"), "utf8"), injectedSentinel)
      } else {
        assert.equal(lstatSync(findPath).isSymbolicLink(), true)
        assert.equal(readlinkSync(findPath), injectedSentinel)
      }
      assert.equal(existsSync(join(project, ".opencode", "skills", "implement-from-prompt")), false)
      assert.equal(existsSync(join(project, ".opencode", "skills", "review-code")), false)
    }

    // Rollback counterpart: unexpected entry left untouched, receipt/backup bytes kept.
    const rollbackProject = makeProject(base, "rollback unexpected")
    const rollbackDigest = planDigest(rollbackProject)
    const applied = run(applyScript, [
      "--project",
      rollbackProject,
      "--plan-digest",
      rollbackDigest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ])
    assert.equal(applied.status, 0, applied.stderr)
    const receiptPath = join(rollbackProject, ".peritia", "activation", "receipt.json")
    const backupPath = join(rollbackProject, ".peritia", "activation", "backup.json")
    const receiptBytes = readFileSync(receiptPath, "utf8")
    const backupBytes = readFileSync(backupPath, "utf8")
    const firstTarget = join(rollbackProject, ".opencode", "skills", "find-blind-spots")
    const rollbackFailed = await runActivationRollback(
      { project: rollbackProject, createdAt: ROLLBACK_CREATED_AT },
      {
        hooks: {
          beforeOperation({ index }) {
            if (index !== 1) return
            writeFileSync(firstTarget, "unexpected rollback file\n")
            throw new Error("injected rollback failure after unexpected file")
          },
        },
      },
    )
    assert.equal(rollbackFailed.status, "failed")
    assert.equal(rollbackFailed.recovery.outcome, "recovery-required")
    assert.deepEqual(rollbackFailed.recovery.affectedTargets, [".opencode/skills/find-blind-spots"])
    assert.equal(rollbackFailed.recovery.targets.length, 3)
    assert.equal(lstatSync(firstTarget).isFile(), true)
    assert.equal(readFileSync(firstTarget, "utf8"), "unexpected rollback file\n")
    assert.equal(readFileSync(receiptPath, "utf8"), receiptBytes)
    assert.equal(readFileSync(backupPath, "utf8"), backupBytes)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("failed rollback finalizes the journal so doctor and next apply keep prior applied-state semantics", async () => {
  const base = tempRoot("peritia activation failed rollback journal ")
  try {
    const home = join(base, "home")
    mkdirSync(home, { recursive: true })
    const env = { ...process.env, HOME: home, XDG_CONFIG_HOME: join(home, ".config") }
    const planFor = (project) => {
      const plan = run(profileScript, ["--project", project, "--json"], { env })
      assert.equal(plan.status, 0, plan.stderr)
      return JSON.parse(plan.stdout).digest
    }

    // Verified compensation after a rollback failure: journal finalizes to
    // applied so doctor reports applied (not incomplete) and repeat apply is
    // an idempotent no-op.
    const verifiedProject = makeProject(base, "verified")
    const verifiedDigest = planFor(verifiedProject)
    const firstVerified = run(applyScript, [
      "--project",
      verifiedProject,
      "--plan-digest",
      verifiedDigest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ], { env })
    assert.equal(firstVerified.status, 0, firstVerified.stderr)
    const verifiedRollback = await runActivationRollback(
      { project: verifiedProject, createdAt: ROLLBACK_CREATED_AT },
      {
        hooks: {
          beforeWrite({ kind }) {
            if (kind === "receipt") throw new Error("injected rollback receipt failure")
          },
        },
      },
    )
    assert.equal(verifiedRollback.status, "failed")
    assert.equal(verifiedRollback.recovery.outcome, "verified")
    const verifiedJournal = parseActivationJournal(
      JSON.parse(
        readFileSync(join(verifiedProject, ".peritia", "activation", "journal.json"), "utf8"),
      ),
    ).value
    assert.equal(verifiedJournal?.phase, "applied")
    assert.equal(verifiedRollback.journalDigest, verifiedJournal?.digest)
    const verifiedDoctor = run(doctorScript, ["--project", verifiedProject, "--json"], { env })
    assert.equal(verifiedDoctor.status, 0, verifiedDoctor.stderr)
    const verifiedReport = JSON.parse(verifiedDoctor.stdout)
    assert.equal(verifiedReport.activation.status, "applied")
    assert.equal(verifiedReport.activation.active, false)
    assert.equal(verifiedReport.activation.journal.incomplete, false)
    assert.equal(verifiedReport.activation.journal.recoveryRequired, false)
    assert.deepEqual(verifiedReport.activation.affectedTargets, [])
    const nextVerifiedApply = run(applyScript, [
      "--project",
      verifiedProject,
      "--plan-digest",
      verifiedDigest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ], { env })
    assert.equal(nextVerifiedApply.status, 0, nextVerifiedApply.stderr)
    assert.equal(JSON.parse(nextVerifiedApply.stdout).status, "noop")

    // recovery-required after a rollback failure finalizes to failed so
    // doctor reports recovery-required (not stale rolling-back/incomplete)
    // and apply does not refuse with journal-incomplete; a fresh plan repairs.
    const requiredProject = makeProject(base, "recovery-required")
    const requiredDigest = planFor(requiredProject)
    const firstRequired = run(applyScript, [
      "--project",
      requiredProject,
      "--plan-digest",
      requiredDigest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ], { env })
    assert.equal(firstRequired.status, 0, firstRequired.stderr)
    const backup = JSON.parse(
      readFileSync(join(requiredProject, ".peritia", "activation", "backup.json"), "utf8"),
    )
    const firstTarget = backup.targets[0].target
    const requiredRollback = await runActivationRollback(
      { project: requiredProject, createdAt: ROLLBACK_CREATED_AT },
      {
        hooks: {
          beforeOperation({ index }) {
            if (index === 1) throw new Error("injected rollback failure")
          },
          beforeCompensation({ target }) {
            if (target === firstTarget) {
              throw new Error("injected rollback compensation failure")
            }
          },
        },
      },
    )
    assert.equal(requiredRollback.status, "failed")
    assert.equal(requiredRollback.recovery.outcome, "recovery-required")
    assert.deepEqual(requiredRollback.recovery.affectedTargets, [firstTarget])
    const requiredJournal = parseActivationJournal(
      JSON.parse(
        readFileSync(join(requiredProject, ".peritia", "activation", "journal.json"), "utf8"),
      ),
    ).value
    assert.equal(requiredJournal?.phase, "failed")
    assert.equal(requiredRollback.journalDigest, requiredJournal?.digest)
    const requiredDoctor = run(doctorScript, ["--project", requiredProject, "--json"], { env })
    assert.equal(requiredDoctor.status, 0, requiredDoctor.stderr)
    const requiredReport = JSON.parse(requiredDoctor.stdout)
    assert.equal(requiredReport.activation.status, "recovery-required")
    assert.equal(requiredReport.activation.active, false)
    assert.equal(requiredReport.activation.journal.incomplete, false)
    assert.equal(requiredReport.activation.journal.recoveryRequired, false)
    assert.deepEqual(requiredReport.activation.affectedTargets, [firstTarget])
    assert.equal(requiredReport.activation.receipt.status, "applied")
    const oldApply = run(applyScript, [
      "--project",
      requiredProject,
      "--plan-digest",
      requiredDigest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ], { env })
    assert.equal(oldApply.status, 1, oldApply.stderr)
    const oldOutput = JSON.parse(oldApply.stdout)
    assert.equal(oldOutput.status, "refused")
    assert.equal(
      oldOutput.diagnostics.some((item) => item.code === "journal-incomplete"),
      false,
      "failed rollback journal is not misclassified as an interrupted transaction",
    )
    assert.doesNotMatch(oldOutput.message, /incomplete activation transaction journal/)
    const freshDigest = planFor(requiredProject)
    const repaired = run(applyScript, [
      "--project",
      requiredProject,
      "--plan-digest",
      freshDigest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ], { env })
    assert.equal(repaired.status, 0, repaired.stderr)
    assert.equal(JSON.parse(repaired.stdout).status, "applied")
    const repairedDoctor = run(doctorScript, ["--project", requiredProject, "--json"], { env })
    assert.equal(repairedDoctor.status, 0, repairedDoctor.stderr)
    assert.equal(JSON.parse(repairedDoctor.stdout).activation.status, "applied")
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("doctor after prior-applied-then-failed-apply stays applied without failed-rollback recovery and next apply follows observed state", async () => {
  const base = tempRoot("peritia activation prior failed apply doctor ")
  try {
    const home = join(base, "home")
    mkdirSync(home, { recursive: true })
    const env = { ...process.env, HOME: home, XDG_CONFIG_HOME: join(home, ".config") }
    const planFor = (project) => {
      const plan = run(profileScript, ["--project", project, "--json"], { env })
      assert.equal(plan.status, 0, plan.stderr)
      return JSON.parse(plan.stdout).digest
    }
    const project = makeProject(base, "project")
    const firstDigest = planFor(project)
    const first = run(applyScript, [
      "--project",
      project,
      "--plan-digest",
      firstDigest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ], { env })
    assert.equal(first.status, 0, first.stderr)
    const receiptPath = join(project, ".peritia", "activation", "receipt.json")
    const backupPath = join(project, ".peritia", "activation", "backup.json")
    const priorReceiptBytes = readFileSync(receiptPath, "utf8")
    const priorBackupBytes = readFileSync(backupPath, "utf8")
    writeProfile(project, { version: 1, extends: "core", enabled: ["python-luminary"] })
    const secondDigest = planFor(project)
    let receiptFailureInjected = false
    const second = await runActivationApply(
      {
        project,
        planDigest: secondDigest,
        yes: true,
        createdAt: ROLLBACK_CREATED_AT,
      },
      {
        hooks: {
          beforeWrite({ kind }) {
            if (kind !== "receipt" || receiptFailureInjected) return
            receiptFailureInjected = true
            throw new Error("injected post-mutation receipt failure")
          },
        },
      },
    )
    assert.equal(second.status, "failed")
    assert.equal(second.recovery.outcome, "verified")
    assert.ok(second.diagnostics.some((item) => item.code === "prior-state-restored"))
    assert.equal(readFileSync(receiptPath, "utf8"), priorReceiptBytes)
    assert.equal(readFileSync(backupPath, "utf8"), priorBackupBytes)
    assert.equal(
      existsSync(join(project, ".opencode", "skills", "python-luminary")),
      false,
    )
    const doctor = run(doctorScript, ["--project", project, "--json"], { env })
    assert.equal(doctor.status, 0, doctor.stderr)
    const report = JSON.parse(doctor.stdout)
    assert.equal(report.activation.status, "applied")
    assert.equal(report.activation.active, false)
    assert.equal(report.activation.journal.phase, "failed")
    assert.equal(report.activation.journal.incomplete, false)
    assert.equal(report.activation.journal.recoveryRequired, false)
    assert.equal(report.activation.receipt.status, "applied")
    assert.deepEqual(report.activation.affectedTargets, [])
    assert.equal(
      report.activation.targets.some((item) => item.target === ".opencode/skills/python-luminary"),
      false,
      "failed new-transaction-only target is not reported as an applied-state target",
    )
    assert.equal(
      report.activation.nextSteps.some((step) => /failed rollback/i.test(step)),
      false,
      "no false failed-rollback recovery guidance",
    )
    assert.equal(
      report.activation.targets.length,
      3,
      "only the restored prior applied transaction targets are reported",
    )
    assert.equal(
      report.activation.targets.every((item) => item.state === "applied-postimage" && item.verified),
      true,
    )
    const nextApply = run(applyScript, [
      "--project",
      project,
      "--plan-digest",
      secondDigest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ], { env })
    assert.equal(nextApply.status, 0, nextApply.stderr)
    assert.equal(JSON.parse(nextApply.stdout).status, "applied")
    assert.equal(
      isSymlink(join(project, ".opencode", "skills", "python-luminary")),
      true,
      "next apply follows normal observed state",
    )
    const afterApplyDoctor = run(doctorScript, ["--project", project, "--json"], { env })
    assert.equal(afterApplyDoctor.status, 0, afterApplyDoctor.stderr)
    assert.equal(JSON.parse(afterApplyDoctor.stdout).activation.status, "applied")
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

// --- SPEC-0183 exclusive project lock and race hardening --------------------

test("pure lock owner metadata/version/token/liveness classification is deterministic and fails closed", () => {
  const owner = buildActivationLockOwner({
    pid: 4242,
    ownerToken: "owner-token-1",
    nonce: "nonce-1",
    createdAt: FIXED_CREATED_AT,
    seenAt: FIXED_CREATED_AT,
    host: "host-a",
  })
  assert.equal(owner.kind, ACTIVATION_LOCK_KIND)
  assert.equal(owner.version, ACTIVATION_SCHEMA_VERSION)
  assert.match(owner.digest, /^sha256:[0-9a-f]{64}$/)
  const parsed = parseActivationLockOwner(owner)
  assert.equal(parsed.diagnostics.length, 0)
  assert.deepEqual(parsed.value, owner)
  assert.equal(parseActivationLockOwner({ ...owner, digest: "sha256:bad" }).value, null)
  assert.ok(
    parseActivationLockOwner({ ...owner, digest: "sha256:bad" }).diagnostics.some(
      (item) => item.code === "lock-malformed",
    ),
  )
  const future = parseActivationLockOwner({ ...owner, kind: ACTIVATION_LOCK_KIND, version: "9.9.9" })
  assert.equal(future.value, null)
  assert.ok(future.diagnostics.some((item) => item.code === "lock-version-incompatible"))
  const wrongToken = parseActivationLockOwner({ ...owner, ownerToken: "" })
  assert.equal(wrongToken.value, null)
  assert.ok(wrongToken.diagnostics.some((item) => item.code === "lock-malformed"))

  const free = classifyActivationLockObservation({ entry: "absent" })
  assert.equal(free.state, "free")
  assert.equal(free.action, "acquire")
  assert.equal(free.ok, true)
  assert.equal(free.refusal, false)
  assert.equal(free.mayBreakLiveLock, false)

  const live = classifyActivationLockObservation({
    entry: "directory",
    owner: { state: "present", value: owner },
    liveness: "alive",
    currentHost: "host-a",
  })
  assert.equal(live.state, "live")
  assert.equal(live.action, "refuse")
  assert.equal(live.refusal, true)
  assert.equal(live.mayBreakLiveLock, false)
  assert.ok(live.diagnostics.some((item) => item.code === "lock-busy"))
  assert.ok(live.nextSteps.length > 0)

  const unknownLiveness = classifyActivationLockObservation({
    entry: "directory",
    owner: { state: "present", value: owner },
    liveness: "unknown",
    currentHost: "host-a",
  })
  assert.equal(unknownLiveness.state, "live")
  assert.equal(unknownLiveness.action, "refuse")
  assert.match(unknownLiveness.reason, /unknown/i)

  const permissionError = classifyActivationLockObservation({
    entry: "directory",
    owner: { state: "present", value: owner },
    liveness: "unknown",
    livenessError: "EPERM: pid existence could not be verified",
    currentHost: "host-a",
  })
  assert.equal(permissionError.state, "live")
  assert.equal(permissionError.action, "refuse")

  const otherHost = classifyActivationLockObservation({
    entry: "directory",
    owner: { state: "present", value: owner },
    liveness: "dead",
    currentHost: "host-b",
  })
  assert.equal(otherHost.state, "live")
  assert.equal(otherHost.action, "refuse")
  assert.match(otherHost.reason, /host/)

  const stale = classifyActivationLockObservation({
    entry: "directory",
    owner: { state: "present", value: owner },
    liveness: "dead",
    currentHost: "host-a",
  })
  assert.equal(stale.state, "stale-candidate")
  assert.equal(stale.action, "reclaim")
  assert.equal(stale.ok, false)
  assert.equal(stale.refusal, false)
  assert.equal(stale.ownerToken, owner.ownerToken)

  for (const [observation, expected] of [
    [{ entry: "symlink" }, "unsafe"],
    [{ entry: "file" }, "unsafe"],
    [{ entry: "other" }, "unsafe"],
    [{ entry: "unreadable", error: "EACCES" }, "unreadable"],
    [{ entry: "directory", owner: { state: "absent" } }, "malformed"],
    [{ entry: "directory", owner: { state: "parse-error", error: "bad json" } }, "malformed"],
    [{ entry: "directory", owner: { state: "unreadable", error: "EACCES" } }, "unreadable"],
    [{ entry: "directory", owner: { state: "unsafe", error: "symlink" } }, "unsafe"],
    [
      { entry: "directory", owner: { state: "present", value: { kind: ACTIVATION_LOCK_KIND, version: "2.0.0" } } },
      "incompatible",
    ],
    [{ entry: "directory", owner: { state: "present", value: { kind: ACTIVATION_LOCK_KIND } } }, "malformed"],
  ]) {
    const classified = classifyActivationLockObservation(observation)
    assert.equal(classified.state, expected, JSON.stringify(observation))
    assert.equal(classified.action, "refuse")
    assert.equal(classified.refusal, true)
    assert.equal(classified.mayBreakLiveLock, false)
  }

  const claimObs = {
    expectedOwnerToken: owner.ownerToken,
    claimedOwner: { state: "present", value: owner },
    currentHost: "host-a",
    livenessAfterClaim: "dead",
  }
  const reclaimed = verifyActivationLockClaim(claimObs)
  assert.equal(reclaimed.decision, "reclaimed")
  assert.equal(reclaimed.ok, true)

  const otherOwner = buildActivationLockOwner({
    pid: 4243,
    ownerToken: "owner-token-2",
    nonce: "nonce-2",
    createdAt: FIXED_CREATED_AT,
    seenAt: FIXED_CREATED_AT,
    host: "host-a",
  })
  const tokenDiffers = verifyActivationLockClaim({
    ...claimObs,
    claimedOwner: { state: "present", value: otherOwner },
  })
  assert.equal(tokenDiffers.decision, "restore")
  assert.equal(tokenDiffers.ok, false)
  assert.match(tokenDiffers.reason, /token/)
  const malformedClaim = verifyActivationLockClaim({
    ...claimObs,
    claimedOwner: { state: "parse-error", error: "bad" },
  })
  assert.equal(malformedClaim.decision, "restore")
  assert.equal(malformedClaim.ok, false)
  const liveAfterClaim = verifyActivationLockClaim({ ...claimObs, livenessAfterClaim: "alive" })
  assert.equal(liveAfterClaim.decision, "restore")
  assert.equal(liveAfterClaim.ok, false)
  const unknownAfterClaim = verifyActivationLockClaim({ ...claimObs, livenessAfterClaim: "unknown" })
  assert.equal(unknownAfterClaim.decision, "restore")
  assert.equal(unknownAfterClaim.ok, false)
})

test("pure path-chain/target revalidation and no-clobber create decisions classify match and every race refusal", () => {
  const projectCanonical = "/tmp/peritia-project"
  const ancestors = [
    {
      path: join(projectCanonical, ".opencode"),
      kind: "directory",
      realpath: join(projectCanonical, ".opencode"),
    },
    {
      path: join(projectCanonical, ".opencode", "skills"),
      kind: "directory",
      realpath: join(projectCanonical, ".opencode", "skills"),
    },
  ]
  const target = ".opencode/skills/find-blind-spots"
  const matchChain = classifyActivationPathChain({
    target,
    projectCanonical,
    ancestors,
    expectedAncestors: ancestors,
  })
  assert.equal(matchChain.ok, true)
  assert.equal(matchChain.kind, "match")
  assert.equal(matchChain.refusal, false)

  const symlinkEscape = classifyActivationPathChain({
    target,
    projectCanonical,
    expectedAncestors: ancestors,
    ancestors: [
      ancestors[0],
      { path: ancestors[1].path, kind: "symlink", realpath: null },
    ],
  })
  assert.equal(symlinkEscape.kind, "symlink-ancestor-escape")
  assert.equal(symlinkEscape.ok, false)
  assert.equal(symlinkEscape.recoveryRequired, true)
  assert.deepEqual(symlinkEscape.affectedTargets, [target])
  assert.ok(symlinkEscape.nextSteps.length > 0)

  const outside = classifyActivationPathChain({
    target,
    projectCanonical,
    ancestors: [
      ancestors[0],
      { path: ancestors[1].path, kind: "directory", realpath: "/tmp/outside/skills" },
    ],
  })
  assert.equal(outside.kind, "outside-project")
  assert.equal(outside.ok, false)

  const missing = classifyActivationPathChain({
    target,
    projectCanonical,
    ancestors: [ancestors[0], { path: ancestors[1].path, kind: "missing", realpath: null }],
  })
  assert.equal(missing.kind, "parent-missing")

  const notDirectory = classifyActivationPathChain({
    target,
    projectCanonical,
    ancestors: [ancestors[0], { path: ancestors[1].path, kind: "file", realpath: null }],
  })
  assert.equal(notDirectory.kind, "parent-not-directory")

  const unreadable = classifyActivationPathChain({
    target,
    projectCanonical,
    ancestors: [
      ancestors[0],
      { path: ancestors[1].path, kind: "unreadable", realpath: null, error: "EACCES" },
    ],
  })
  assert.equal(unreadable.kind, "unreadable")

  const swappedRealpath = classifyActivationPathChain({
    target,
    projectCanonical,
    expectedAncestors: ancestors,
    ancestors: [
      ancestors[0],
      {
        path: ancestors[1].path,
        kind: "directory",
        realpath: join(projectCanonical, "other-skills"),
      },
    ],
  })
  assert.equal(swappedRealpath.kind, "parent-swapped")

  const chainClassify = (kind, observed, expected = null) => {
    const chain = classifyActivationPathChain({
      target,
      projectCanonical,
      ancestors,
      expectedAncestors: ancestors,
    })
    return classifyActivationTargetRevalidation({
      target,
      operation: "create-link",
      expectedTarget: { kind: "absent" },
      observedTarget: observed,
      chain,
      exclusiveCreateSupported: true,
    })
  }
  const absentMatch = chainClassify("create", { kind: "absent" })
  assert.equal(absentMatch.ok, true)
  assert.equal(absentMatch.kind, "match")
  const appeared = chainClassify("create", { kind: "symlink", target: "/repo/skills/other" })
  assert.equal(appeared.ok, false)
  assert.equal(appeared.kind, "target-appeared")
  assert.equal(appeared.recoveryRequired, true)
  assert.ok(appeared.errors.length > 0)
  assert.ok(appeared.nextSteps.length > 0)
  const unmanagedFile = chainClassify("create", { kind: "file" })
  assert.equal(unmanagedFile.kind, "unmanaged")
  const unmanagedDir = chainClassify("create", { kind: "directory" })
  assert.equal(unmanagedDir.kind, "unmanaged")
  const unreadableTarget = chainClassify("create", { kind: "unreadable", error: "EACCES" })
  assert.equal(unreadableTarget.kind, "unreadable")

  const goodChain = matchChain
  const replaceExpected = { kind: "symlink", target: "/repo/skills/find-blind-spots" }
  const replaceMatch = classifyActivationTargetRevalidation({
    target,
    operation: "replace-managed",
    expectedTarget: replaceExpected,
    observedTarget: { kind: "symlink", target: "/repo/skills/find-blind-spots" },
    chain: goodChain,
  })
  assert.equal(replaceMatch.ok, true)
  const drift = classifyActivationTargetRevalidation({
    target,
    operation: "replace-managed",
    expectedTarget: replaceExpected,
    observedTarget: { kind: "symlink", target: "/repo/skills/python-luminary" },
    chain: goodChain,
  })
  assert.equal(drift.kind, "drift")
  assert.equal(drift.ok, false)
  const changed = classifyActivationTargetRevalidation({
    target,
    operation: "remove-link",
    expectedTarget: replaceExpected,
    observedTarget: { kind: "absent" },
    chain: goodChain,
  })
  assert.equal(changed.kind, "target-changed")
  const conflicting = classifyActivationTargetRevalidation({
    target,
    operation: "restore-link",
    expectedTarget: replaceExpected,
    observedTarget: { kind: "file" },
    chain: goodChain,
  })
  assert.equal(conflicting.kind, "conflicting-kind")
  const stateMatch = classifyActivationTargetRevalidation({
    target: ".peritia/activation/journal.json",
    operation: "state-write",
    expectedTarget: { kind: "missing" },
    observedTarget: { kind: "absent" },
    chain: goodChain,
  })
  assert.equal(stateMatch.ok, true)
  const stateSwap = classifyActivationTargetRevalidation({
    target: ".peritia/activation/journal.json",
    operation: "state-write",
    expectedTarget: { kind: "missing" },
    observedTarget: { kind: "symlink", target: "/outside" },
    chain: goodChain,
  })
  assert.equal(stateSwap.ok, false)
  assert.equal(stateSwap.kind, "target-appeared")
  const chainFailure = classifyActivationTargetRevalidation({
    target,
    operation: "create-link",
    expectedTarget: { kind: "absent" },
    observedTarget: { kind: "absent" },
    chain: symlinkEscape,
  })
  assert.equal(chainFailure.ok, false)
  assert.equal(chainFailure.kind, "symlink-ancestor-escape")
  assert.deepEqual(chainFailure.affectedTargets, [target])

  const createSemantics = decideActivationCreateSemantics({
    target,
    operation: "create-link",
    observedTarget: { kind: "absent" },
    exclusiveCreateSupported: true,
  })
  assert.equal(createSemantics.method, "symlink-exclusive")
  assert.equal(createSemantics.noClobber, true)
  assert.equal(createSemantics.refusal, false)
  assert.match(createSemantics.residualRisk, /TOCTOU|race/i)
  const unsupportedCreate = decideActivationCreateSemantics({
    target,
    operation: "create-link",
    observedTarget: { kind: "absent" },
    exclusiveCreateSupported: false,
  })
  assert.equal(unsupportedCreate.refusal, true)
  assert.equal(unsupportedCreate.kind, "unsupported-no-clobber")
  assert.equal(unsupportedCreate.supported, false)
  const replaceSemantics = decideActivationCreateSemantics({
    target,
    operation: "replace-managed",
    observedTarget: { kind: "symlink", target: "/repo/skills/old" },
    exclusiveCreateSupported: true,
  })
  assert.equal(replaceSemantics.method, "atomic-rename")
  assert.equal(replaceSemantics.noClobber, false)
  assert.match(replaceSemantics.residualRisk, /rename/i)
})

function waitForFile(path, timeoutMs = 8000) {
  return (async () => {
    const start = Date.now()
    while (Date.now() - start < timeoutMs) {
      if (existsSync(path)) return true
      await delay(10)
    }
    return false
  })()
}

function spawnNodeChild(script, args, env = process.env) {
  return spawn(process.execPath, [script, ...args], {
    cwd: repo,
    env,
    stdio: ["ignore", "ignore", "pipe"],
    shell: false,
  })
}

function waitChild(child) {
  return new Promise((resolveResult) => {
    let stderr = ""
    if (child.stderr) child.stderr.on("data", (chunk) => {
      stderr += String(chunk)
    })
    let settled = false
    const finish = (result) => {
      if (settled) return
      settled = true
      resolveResult(result)
    }
    if (child.exitCode !== null || child.signalCode !== null) {
      finish({ code: child.exitCode, signal: child.signalCode, stderr })
      return
    }
    child.once("exit", (code, signal) => finish({ code, signal, stderr }))
    child.once("error", (error) => finish({ code: null, signal: null, stderr: `${stderr}${error.message}` }))
  })
}

function writeLockHolderScript(base) {
  const script = join(base, "lock-holder.mjs")
  const ioUrl = pathToFileURL(join(repo, "scripts", "lib", "activation-io.mjs")).href
  writeFileSync(
    script,
    `import { existsSync, writeFileSync } from "node:fs"
import { runActivationApply } from ${JSON.stringify(ioUrl)}
const [project, digest, ready, release, mode, createdAt] = process.argv.slice(2)
const wait = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)
const result = await runActivationApply(
  { project, planDigest: digest, yes: true, createdAt },
  {
    hooks: {
      beforeOperation({ index }) {
        if (index !== 0) return
        writeFileSync(ready, "ready")
        if (mode === "kill") {
          while (true) wait(25)
        }
        const start = Date.now()
        while (!existsSync(release)) {
          wait(15)
          if (Date.now() - start > 15000) throw new Error("holder wait timeout")
        }
      },
    },
  },
)
writeFileSync(release + ".result.json", JSON.stringify(result))
process.exit(result.status === "applied" || result.status === "noop" ? 0 : 1)
`,
  )
  return script
}

function writeLockReclaimerScript(base) {
  const script = join(base, "lock-reclaimer.mjs")
  const ioUrl = pathToFileURL(join(repo, "scripts", "lib", "activation-io.mjs")).href
  writeFileSync(
    script,
    `import { existsSync, writeFileSync } from "node:fs"
import { acquireActivationLock, releaseActivationLock } from ${JSON.stringify(ioUrl)}
const [project, ready, release, out] = process.argv.slice(2)
const wait = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)
const result = acquireActivationLock({ project })
if (!result.ok) {
  writeFileSync(out, JSON.stringify({ ok: false, classification: result.classification, diagnostics: result.diagnostics, message: result.message }))
  process.exit(1)
}
writeFileSync(out, JSON.stringify({ ok: true, token: result.lock.token, pid: process.pid }))
writeFileSync(ready, "ready")
const start = Date.now()
while (!existsSync(release)) {
  wait(10)
  if (Date.now() - start > 15000) throw new Error("reclaimer wait timeout")
}
const released = releaseActivationLock(result.lock)
writeFileSync(out + ".released", JSON.stringify(released))
process.exit(0)
`,
  )
  return script
}

function lockOwnerPath(project) {
  return join(project, ACTIVATION_LOCK_PATH, "owner.json")
}

function writeLockFixture(project, owner, { raw = false } = {}) {
  const lockDir = join(project, ACTIVATION_LOCK_PATH)
  mkdirSync(lockDir, { recursive: true })
  writeFileSync(
    lockOwnerPath(project),
    raw ? owner : `${JSON.stringify(owner, null, 2)}\n`,
  )
}

test("real subprocess contention refuses apply/rollback exit 1 with lock-busy and zero changes, then holder completes", async () => {
  const base = tempRoot("peritia activation lock contention ")
  try {
    const home = join(base, "home")
    mkdirSync(home, { recursive: true })
    const env = { ...process.env, HOME: home, XDG_CONFIG_HOME: join(home, ".config") }
    const project = makeProject(base, "project")
    const digest = planDigest(project)
    const holderScript = writeLockHolderScript(base)
    const ready = join(base, "ready")
    const release = join(base, "release")
    const child = spawnNodeChild(
      holderScript,
      [project, digest, ready, release, "hold", FIXED_CREATED_AT],
      env,
    )
    try {
      assert.equal(await waitForFile(ready), true, "holder reached mutation-hold point")
      const owner = JSON.parse(readFileSync(lockOwnerPath(project), "utf8"))
      assert.equal(parseActivationLockOwner(owner).value?.pid, child.pid)
      assert.equal(existsSync(lockOwnerPath(project)), true)
      const beforeSecond = snapshotTree(project)

      const refusedApply = run(
        applyScript,
        [
          "--project",
          project,
          "--plan-digest",
          digest,
          "--yes",
          "--created-at",
          FIXED_CREATED_AT,
          "--json",
        ],
        { env },
      )
      assert.equal(refusedApply.status, 1, refusedApply.stderr)
      assert.equal(refusedApply.stderr, "")
      const applyOutput = JSON.parse(refusedApply.stdout)
      assert.equal(applyOutput.status, "refused")
      assert.ok(applyOutput.diagnostics.some((item) => item.code === "lock-busy"))
      assert.match(applyOutput.message, /lock/i)
      assert.deepEqual(snapshotTree(project), beforeSecond, "second apply must write nothing")

      const refusedRollback = run(
        rollbackScript,
        ["--project", project, "--created-at", ROLLBACK_CREATED_AT, "--json"],
        { env },
      )
      assert.equal(refusedRollback.status, 1, refusedRollback.stderr)
      assert.equal(refusedRollback.stderr, "")
      const rollbackOutput = JSON.parse(refusedRollback.stdout)
      assert.equal(rollbackOutput.status, "refused")
      assert.ok(rollbackOutput.diagnostics.some((item) => item.code === "lock-busy"))
      assert.deepEqual(snapshotTree(project), beforeSecond, "second rollback must write nothing")

      writeFileSync(release, "go")
      const holder = await waitChild(child)
      assert.equal(holder.code, 0, holder.stderr)
      const holderOutput = JSON.parse(readFileSync(`${release}.result.json`, "utf8"))
      assert.equal(holderOutput.status, "applied")
      assert.equal(existsSync(join(project, ACTIVATION_LOCK_PATH)), false)
      for (const id of coreSkills) {
        assert.equal(readlinkSync(join(project, ".opencode", "skills", id)), join(repo, "skills", id))
      }
      const afterApply = snapshotTree(project)
      const rollback = run(
        rollbackScript,
        ["--project", project, "--created-at", ROLLBACK_CREATED_AT, "--json"],
        { env },
      )
      assert.equal(rollback.status, 0, rollback.stderr)
      assert.equal(JSON.parse(rollback.stdout).status, "rolled_back")
      assert.notDeepEqual(snapshotTree(project), afterApply)
      assert.equal(existsSync(join(project, ACTIVATION_LOCK_PATH)), false)
    } finally {
      if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL")
    }
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("killed holder leaves a stale lock reclaimed by the next invocation with normal recovery or refusal", async () => {
  const base = tempRoot("peritia activation stale lock reclaim ")
  try {
    const holderScript = writeLockHolderScript(base)
    for (const next of ["rollback", "apply"]) {
      const project = makeProject(base, `project-${next}`)
      const digest = planDigest(project)
      const ready = join(base, `ready-${next}`)
      const release = join(base, `release-${next}`)
      const child = spawnNodeChild(
        holderScript,
        [project, digest, ready, release, "kill", FIXED_CREATED_AT],
      )
      assert.equal(await waitForFile(ready), true)
      const owner = JSON.parse(readFileSync(lockOwnerPath(project), "utf8"))
      assert.equal(parseActivationLockOwner(owner).value?.pid, child.pid)
      child.kill("SIGKILL")
      const killed = await waitChild(child)
      assert.equal(killed.signal, "SIGKILL", killed.stderr)
      assert.equal(existsSync(lockOwnerPath(project)), true, "dead holder left lock metadata")
      const before = snapshotTree(project)

      if (next === "apply") {
        const refused = run(applyScript, [
          "--project",
          project,
          "--plan-digest",
          digest,
          "--yes",
          "--created-at",
          FIXED_CREATED_AT,
          "--json",
        ])
        assert.equal(refused.status, 1, refused.stderr)
        const output = JSON.parse(refused.stdout)
        assert.equal(output.status, "refused")
        assert.ok(output.diagnostics.some((item) => item.code === "journal-incomplete"))
        assert.match(output.message, /recovery-required/)
        assert.equal(existsSync(join(project, ACTIVATION_LOCK_PATH)), false, "stale lock reclaimed and released")
        assert.deepEqual(
          snapshotTree(project),
          before.filter(([name]) => name !== ACTIVATION_LOCK_PATH && !name.startsWith(`${ACTIVATION_LOCK_PATH}/`)),
          "apply refusal reclaims only the stale lock and changes no target/state",
        )
      } else {
        const recovered = run(rollbackScript, [
          "--project",
          project,
          "--created-at",
          ROLLBACK_CREATED_AT,
          "--json",
        ])
        assert.equal(recovered.status, 0, recovered.stderr)
        const output = JSON.parse(recovered.stdout)
        assert.ok(output.status === "noop" || output.status === "rolled_back", output.status)
        assert.equal(output.recovery.outcome, "verified")
        assert.equal(existsSync(join(project, ACTIVATION_LOCK_PATH)), false)
        const journal = JSON.parse(
          readFileSync(join(project, ".peritia", "activation", "journal.json"), "utf8"),
        )
        assert.equal(parseActivationJournal(journal).value?.phase, "rolled-back")
        for (const id of coreSkills) {
          assert.equal(existsSync(join(project, ".opencode", "skills", id)), false)
        }
      }
    }
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("concurrent stale-lock reclaimers cannot both hold or clobber a new live lock", async () => {
  const base = tempRoot("peritia activation concurrent reclaim ")
  try {
    const project = makeProject(base, "project")
    const activationDir = join(project, ".peritia", "activation")
    mkdirSync(activationDir, { recursive: true })
    const dead = spawnSync(process.execPath, ["-e", "process.stdout.write(String(process.pid))"], {
      encoding: "utf8",
    })
    assert.equal(dead.status, 0, dead.stderr)
    const deadPid = Number.parseInt(dead.stdout, 10)
    assert.ok(Number.isInteger(deadPid) && deadPid > 0)
    const staleOwner = buildActivationLockOwner({
      pid: deadPid,
      ownerToken: "stale-token-1",
      nonce: "stale-nonce",
      createdAt: FIXED_CREATED_AT,
      seenAt: FIXED_CREATED_AT,
      host: null,
    })
    mkdirSync(join(project, ACTIVATION_LOCK_PATH), { recursive: true })
    writeFileSync(lockOwnerPath(project), `${JSON.stringify(staleOwner, null, 2)}\n`)

    const reclaimerScript = writeLockReclaimerScript(base)
    const release = join(base, "release")
    const runs = ["a", "b"].map((name) => ({
      name,
      ready: join(base, `ready-${name}`),
      out: join(base, `out-${name}.json`),
    }))
    const children = runs.map((runInfo) =>
      spawnNodeChild(reclaimerScript, [project, runInfo.ready, release, runInfo.out]),
    )
    try {
      for (let attempt = 0; attempt < 800; attempt += 1) {
        if (runs.every((runInfo) => existsSync(runInfo.out))) break
        await delay(10)
      }
      assert.equal(runs.every((runInfo) => existsSync(runInfo.out)), true, "both reclaimer results recorded")
      const results = runs.map((runInfo) => ({
        ...runInfo,
        output: JSON.parse(readFileSync(runInfo.out, "utf8")),
      }))
      const acquired = results.filter((item) => item.output.ok === true)
      const refused = results.filter((item) => item.output.ok === false)
      assert.equal(acquired.length, 1, JSON.stringify(results.map((item) => item.output)))
      assert.equal(refused.length, 1, JSON.stringify(results.map((item) => item.output)))
      assert.ok(
        refused[0].output.diagnostics.some((item) =>
          ["lock-busy", "lock-reclaim-refused", "lock-live"].includes(item.code),
        ),
        JSON.stringify(refused[0].output.diagnostics),
      )
      const liveOwner = JSON.parse(readFileSync(lockOwnerPath(project), "utf8"))
      const parsedLive = parseActivationLockOwner(liveOwner).value
      assert.equal(parsedLive?.ownerToken, acquired[0].output.token)
      assert.equal(parsedLive?.pid, acquired[0].output.pid)
      const child = children[runs.findIndex((runInfo) => runInfo.name === acquired[0].name)]
      assert.equal(child.exitCode, null, "live reclaimer still holds its lock")
      writeFileSync(release, "go")
      const outcomes = await Promise.all(children.map((c) => waitChild(c)))
      for (const outcome of outcomes) {
        assert.equal(outcome.signal, null)
      }
      assert.equal(existsSync(join(project, ACTIVATION_LOCK_PATH)), false, "live lock released by its owner")
      assert.equal(
        readdirSync(activationDir).some((name) => name.startsWith("lock")),
        false,
        "no lock/claim entries remain",
      )
    } finally {
      writeFileSync(release, "go")
      for (const child of children) {
        if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL")
      }
    }
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("live, malformed, unknown-version, unsafe and permission-denied locks refuse apply exit 1 with zero writes", (t) => {
  const base = tempRoot("peritia activation lock refusal ")
  try {
    const liveOwner = buildActivationLockOwner({
      pid: process.pid,
      ownerToken: "live-token-1",
      nonce: "live-nonce",
      createdAt: FIXED_CREATED_AT,
      seenAt: FIXED_CREATED_AT,
      host: null,
    })
    const cases = [
      ["live", () => liveOwner, "lock-busy"],
      ["malformed-json", () => "{not json", "lock-malformed"],
      ["malformed-missing-owner", () => null, "lock-malformed"],
      [
        "unknown-version",
        () => ({ kind: ACTIVATION_LOCK_KIND, version: "9.9.9" }),
        "lock-incompatible",
      ],
      [
        "malformed-digest",
        () => ({ ...liveOwner, digest: "sha256:bad" }),
        "lock-malformed",
      ],
    ]
    for (const [name, ownerFactory, expectedCode] of cases) {
      const project = makeProject(base, `project-${name}`)
      const digest = planDigest(project)
      if (ownerFactory() === null) {
        mkdirSync(join(project, ACTIVATION_LOCK_PATH), { recursive: true })
      } else {
        const value = ownerFactory()
        writeLockFixture(project, value, { raw: typeof value === "string" })
      }
      const before = snapshotTree(project)
      const result = run(applyScript, [
        "--project",
        project,
        "--plan-digest",
        digest,
        "--yes",
        "--created-at",
        FIXED_CREATED_AT,
        "--json",
      ])
      assert.equal(result.status, 1, `${name}: ${result.stderr}`)
      assert.equal(result.stderr, "", name)
      const output = JSON.parse(result.stdout)
      assert.equal(output.status, "refused", name)
      assert.ok(
        output.diagnostics.some((item) => item.code === expectedCode),
        `${name}: ${JSON.stringify(output.diagnostics)}`,
      )
      assert.deepEqual(snapshotTree(project), before, `${name}: lock refusal must write nothing`)
    }

    const symlinkProject = makeProject(base, "project-symlink-lock")
    const symlinkDigest = planDigest(symlinkProject)
    const outside = join(base, "outside-lock-target")
    mkdirSync(outside, { recursive: true })
    writeFileSync(join(outside, "sentinel.txt"), "outside untouched\n")
    const beforeOutside = snapshotTree(outside)
    mkdirSync(join(symlinkProject, ".peritia", "activation"), { recursive: true })
    symlinkSync(outside, join(symlinkProject, ACTIVATION_LOCK_PATH))
    const beforeSymlink = snapshotTree(symlinkProject)
    const symlinkResult = run(applyScript, [
      "--project",
      symlinkProject,
      "--plan-digest",
      symlinkDigest,
      "--yes",
      "--created-at",
      FIXED_CREATED_AT,
      "--json",
    ])
    assert.equal(symlinkResult.status, 1, symlinkResult.stderr)
    const symlinkOutput = JSON.parse(symlinkResult.stdout)
    assert.equal(symlinkOutput.status, "refused")
    assert.ok(symlinkOutput.diagnostics.some((item) => item.code === "lock-unsafe"))
    assert.deepEqual(snapshotTree(symlinkProject), beforeSymlink)
    assert.deepEqual(snapshotTree(outside), beforeOutside)

    if (typeof process.getuid === "function" && process.getuid() === 0) {
      t.diagnostic("skipped permission-denied lock fixture as root")
    } else {
      const permProject = makeProject(base, "project-permission-lock")
      const permDigest = planDigest(permProject)
      writeLockFixture(permProject, liveOwner)
      const lockDir = join(permProject, ACTIVATION_LOCK_PATH)
      chmodSync(lockDir, 0o000)
      try {
        const beforeTargets = existsSync(join(permProject, ".opencode"))
        const result = run(applyScript, [
          "--project",
          permProject,
          "--plan-digest",
          permDigest,
          "--yes",
          "--created-at",
          FIXED_CREATED_AT,
          "--json",
        ])
        assert.equal(result.status, 1, result.stderr)
        const output = JSON.parse(result.stdout)
        assert.equal(output.status, "refused")
        assert.ok(output.diagnostics.some((item) => item.code === "lock-unreadable"))
        assert.equal(existsSync(join(permProject, ".opencode")), beforeTargets)
      } finally {
        chmodSync(lockDir, 0o755)
      }
    }
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("race injections fail closed: parent swap/escape, target appearance, drift, no-clobber and compensation race", async () => {
  const base = tempRoot("peritia activation race injections ")
  try {
    // (1) Parent swapped to symlink/outside before the first mutation.
    {
      const project = makeProject(base, "parent-swap")
      const digest = planDigest(project)
      const outside = join(base, "outside-skills")
      mkdirSync(outside, { recursive: true })
      writeFileSync(join(outside, "sentinel.txt"), "outside untouched\n")
      const beforeOutside = snapshotTree(outside)
      const result = await runActivationApply(
        { project, planDigest: digest, yes: true, createdAt: FIXED_CREATED_AT },
        {
          hooks: {
            beforeOperation({ index }) {
              if (index !== 0) return
              const skills = join(project, ".opencode", "skills")
              renameSync(skills, join(project, ".opencode", "skills-real"))
              symlinkSync(outside, skills)
            },
          },
        },
      )
      assert.equal(result.status, "failed")
      assert.ok(result.diagnostics.some((item) => item.code === "revalidation-failed"))
      assert.equal(result.recovery.outcome, "recovery-required")
      assert.ok(result.recovery.affectedTargets.length > 0)
      assert.ok(result.recovery.nextSteps.length > 0)
      assert.deepEqual(snapshotTree(outside), beforeOutside, "no outside writes through swapped parent")
      assert.equal(existsSync(lockOwnerPath(project)), false, "lock released after failure")
    }

    // (2) Target appears before create -> unmanaged content preserved, no overwrite.
    {
      const project = makeProject(base, "target-appears")
      const digest = planDigest(project)
      const target = join(project, ".opencode", "skills", "find-blind-spots")
      const result = await runActivationApply(
        { project, planDigest: digest, yes: true, createdAt: FIXED_CREATED_AT },
        {
          hooks: {
            beforeOperation({ index }) {
              if (index !== 0) return
              writeFileSync(target, "unmanaged appeared\n")
            },
          },
        },
      )
      assert.equal(result.status, "failed")
      assert.ok(result.diagnostics.some((item) => item.code === "revalidation-failed"))
      assert.equal(result.recovery.outcome, "recovery-required")
      assert.equal(readFileSync(target, "utf8"), "unmanaged appeared\n")
      assert.equal(isSymlink(target), false)
    }

    // (3) Target appears between exclusive-attempt revalidation and create ->
    // symlinkSync EEXIST no-clobber preserves it.
    {
      const project = makeProject(base, "create-no-clobber")
      const digest = planDigest(project)
      const target = join(project, ".opencode", "skills", "find-blind-spots")
      const result = await runActivationApply(
        { project, planDigest: digest, yes: true, createdAt: FIXED_CREATED_AT },
        {
          hooks: {
            beforeExclusiveCreate({ target: relativeTarget }) {
              if (relativeTarget !== ".opencode/skills/find-blind-spots") return
              writeFileSync(target, "appeared at exclusive create\n")
            },
          },
        },
      )
      assert.equal(result.status, "failed")
      assert.ok(result.diagnostics.some((item) => item.code === "revalidation-failed"))
      assert.equal(result.recovery.outcome, "recovery-required")
      assert.equal(readFileSync(target, "utf8"), "appeared at exclusive create\n")
      assert.equal(isSymlink(target), false)
    }

    // (4) Target drift mid-rollback operation -> refusal to unlink drifted target.
    {
      const project = makeProject(base, "rollback-drift")
      const digest = planDigest(project)
      const applied = run(applyScript, [
        "--project",
        project,
        "--plan-digest",
        digest,
        "--yes",
        "--created-at",
        FIXED_CREATED_AT,
        "--json",
      ])
      assert.equal(applied.status, 0, applied.stderr)
      const target = join(project, ".opencode", "skills", "find-blind-spots")
      const replacement = join(repo, "skills", "python-luminary")
      const result = await runActivationRollback(
        { project, createdAt: ROLLBACK_CREATED_AT },
        {
          hooks: {
            beforeOperation({ operation }) {
              if (operation.target !== ".opencode/skills/find-blind-spots") return
              rmSync(target)
              symlinkSync(replacement, target)
            },
          },
        },
      )
      assert.equal(result.status, "failed")
      assert.ok(result.diagnostics.some((item) => item.code === "revalidation-failed"))
      assert.equal(result.recovery.outcome, "recovery-required")
      assert.equal(isSymlink(target), true)
      assert.equal(readlinkSync(target), replacement, "drifted symlink is not removed/overwritten")
      assert.equal(existsSync(lockOwnerPath(project)), false)
    }

    // (5) Immediate-before-rename drift for replace-managed fails closed and
    // cleans only the temp symlink; injected target is not overwritten.
    {
      const project = makeProject(base, "rename-drift")
      const firstDigest = planDigest(project)
      const first = run(applyScript, [
        "--project",
        project,
        "--plan-digest",
        firstDigest,
        "--yes",
        "--created-at",
        FIXED_CREATED_AT,
        "--json",
      ])
      assert.equal(first.status, 0, first.stderr)
      const findTarget = join(project, ".opencode", "skills", "find-blind-spots")
      rmSync(findTarget)
      const reviewTarget = join(project, ".opencode", "skills", "review-code")
      rmSync(reviewTarget)
      symlinkSync(join(repo, "skills", "python-luminary"), reviewTarget)
      const secondPlan = run(profileScript, ["--project", project, "--json"])
      assert.equal(secondPlan.status, 0, secondPlan.stderr)
      const secondDigest = JSON.parse(secondPlan.stdout).digest
      const injected = join(repo, "skills", "implement-from-prompt")
      const result = await runActivationApply(
        { project, planDigest: secondDigest, yes: true, createdAt: FIXED_CREATED_AT },
        {
          hooks: {
            beforeRename({ target }) {
              if (!target || !target.endsWith("/review-code")) return
              if (isSymlink(reviewTarget)) rmSync(reviewTarget)
              symlinkSync(injected, reviewTarget)
            },
          },
        },
      )
      assert.equal(result.status, "failed")
      assert.ok(result.diagnostics.some((item) => item.code === "revalidation-failed"))
      assert.equal(result.recovery.outcome, "recovery-required")
      assert.equal(isSymlink(reviewTarget), true)
      assert.equal(readlinkSync(reviewTarget), injected, "injected drifted target was not overwritten")
      assert.equal(
        readdirSync(join(project, ".opencode", "skills")).some((name) => name.includes(".tmp-")),
        false,
        "failed rename validation cleans only its own temp symlink",
      )
    }

    // (6) Compensation race: parent swapped during compensation fails closed
    // with no outside writes and recovery-required facts.
    {
      const project = makeProject(base, "compensation-race")
      const digest = planDigest(project)
      const outside = join(base, "outside-compensation")
      mkdirSync(outside, { recursive: true })
      writeFileSync(join(outside, "sentinel.txt"), "outside untouched\n")
      const beforeOutside = snapshotTree(outside)
      let swappedForCompensation = false
      const result = await runActivationApply(
        { project, planDigest: digest, yes: true, createdAt: FIXED_CREATED_AT },
        {
          hooks: {
            beforeOperation({ index }) {
              if (index === 1) throw new Error("injected failure before second operation")
            },
            beforeCompensation() {
              if (swappedForCompensation) return
              swappedForCompensation = true
              const skills = join(project, ".opencode", "skills")
              renameSync(skills, join(project, ".opencode", "skills-compensation-real"))
              symlinkSync(outside, skills)
            },
          },
        },
      )
      assert.equal(result.status, "failed")
      assert.equal(result.recovery.outcome, "recovery-required")
      assert.ok(
        result.diagnostics.some((item) => item.code === "apply-failed") &&
          result.diagnostics.some((item) => item.code === "compensation-failed"),
      )
      assert.deepEqual(snapshotTree(outside), beforeOutside, "compensation never writes through swapped parent")
      assert.equal(existsSync(lockOwnerPath(project)), false)
    }
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("transition guard serializes third acquisition in claim/restore window and restores a new live lock no-clobber", () => {
  const base = tempRoot("peritia activation guard window ")
  try {
    const project = makeProject(base, "guard-window")
    const digest = planDigest(project)
    const activationDir = join(project, ".peritia", "activation")
    mkdirSync(activationDir, { recursive: true })
    const dead = spawnSync(process.execPath, ["-e", "process.stdout.write(String(process.pid))"], {
      encoding: "utf8",
    })
    assert.equal(dead.status, 0, dead.stderr)
    const deadPid = Number.parseInt(dead.stdout, 10)
    const staleOwner = buildActivationLockOwner({
      pid: deadPid,
      ownerToken: "stale-guard-window-token",
      nonce: "stale-guard-window-nonce",
      createdAt: FIXED_CREATED_AT,
      seenAt: FIXED_CREATED_AT,
      host: null,
    })
    writeLockFixture(project, staleOwner)
    const liveOwner = buildActivationLockOwner({
      pid: process.pid,
      ownerToken: "live-window-token",
      nonce: "live-window-nonce",
      createdAt: FIXED_CREATED_AT,
      seenAt: FIXED_CREATED_AT,
      host: null,
    })
    let thirdResult = null
    const result = acquireActivationLock(
      { project },
      {
        hooks: {
          beforeLockClaim({ lockPath }) {
            rmSync(lockPath, { recursive: true, force: true })
            mkdirSync(lockPath, { recursive: true })
            writeFileSync(join(lockPath, "owner.json"), `${JSON.stringify(liveOwner, null, 2)}\n`)
            const beforeThird = snapshotTree(project)
            const third = run(applyScript, [
              "--project",
              project,
              "--plan-digest",
              digest,
              "--yes",
              "--created-at",
              FIXED_CREATED_AT,
              "--json",
            ])
            thirdResult = {
              status: third.status,
              stderr: third.stderr,
              stdout: third.stdout,
              before: beforeThird,
              after: snapshotTree(project),
            }
          },
        },
      },
    )
    assert.equal(result.ok, false)
    assert.ok(result.diagnostics.some((item) => item.code === "lock-reclaim-refused"))
    assert.ok(result.diagnostics.some((item) => /token|occupied|restor/i.test(item.message)))
    assert.equal(thirdResult.status, 1, thirdResult.stderr)
    assert.equal(thirdResult.stderr, "")
    const thirdOutput = JSON.parse(thirdResult.stdout)
    assert.equal(thirdOutput.status, "refused")
    assert.ok(thirdOutput.diagnostics.some((item) => item.code === "lock-busy"))
    assert.deepEqual(
      thirdResult.after,
      thirdResult.before,
      "third acquisition during the guarded claim/restore window writes nothing",
    )
    const restoredOwner = JSON.parse(readFileSync(lockOwnerPath(project), "utf8"))
    assert.equal(parseActivationLockOwner(restoredOwner).value?.ownerToken, "live-window-token")
    assert.equal(parseActivationLockOwner(restoredOwner).value?.pid, process.pid)
    assert.deepEqual(
      readdirSync(activationDir).sort(),
      ["lock"],
      "no claim or transition guard leftovers; live lock preserved",
    )
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("stale transition guard and stale lock are reclaimed deterministically and released cleanly", () => {
  const base = tempRoot("peritia activation stale guard ")
  try {
    const project = makeProject(base, "stale-guard")
    const activationDir = join(project, ".peritia", "activation")
    mkdirSync(activationDir, { recursive: true })
    const dead = spawnSync(process.execPath, ["-e", "process.stdout.write(String(process.pid))"], {
      encoding: "utf8",
    })
    assert.equal(dead.status, 0, dead.stderr)
    const deadPid = Number.parseInt(dead.stdout, 10)
    writeLockFixture(
      project,
      buildActivationLockOwner({
        pid: deadPid,
        ownerToken: "stale-guard-lock-token",
        nonce: "stale-guard-lock-nonce",
        createdAt: FIXED_CREATED_AT,
        seenAt: FIXED_CREATED_AT,
        host: null,
      }),
    )
    const guardPath = join(activationDir, "lock.guard")
    symlinkSync(
      JSON.stringify({
        version: 1,
        pid: deadPid,
        token: "dead-guard-token",
        createdAt: FIXED_CREATED_AT,
        host: null,
      }),
      guardPath,
    )
    const acquired = acquireActivationLock({ project })
    assert.equal(acquired.ok, true, acquired.message)
    assert.equal(existsSync(guardPath), false)
    assert.equal(
      parseActivationLockOwner(JSON.parse(readFileSync(lockOwnerPath(project), "utf8"))).value?.ownerToken,
      acquired.lock.token,
    )
    const released = releaseActivationLock(acquired.lock)
    assert.equal(released.released, true, released.reason)
    assert.equal(existsSync(join(project, ACTIVATION_LOCK_PATH)), false)
    assert.equal(
      readdirSync(activationDir).some((name) => name.startsWith("lock")),
      false,
    )
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("partial lock-create cleanup preserves another invocation owner metadata and lock directory", () => {
  const base = tempRoot("peritia activation partial cleanup ")
  try {
    const project = makeProject(base, "partial-cleanup")
    const activationDir = join(project, ".peritia", "activation")
    const otherOwner = buildActivationLockOwner({
      pid: process.pid,
      ownerToken: "other-owner-token",
      nonce: "other-owner-nonce",
      createdAt: FIXED_CREATED_AT,
      seenAt: FIXED_CREATED_AT,
      host: null,
    })
    let generatedToken = null
    const result = acquireActivationLock(
      { project },
      {
        hooks: {
          afterLockDirectoryCreate({ ownerPath, token }) {
            generatedToken = token
            assert.notEqual(token, otherOwner.ownerToken)
            writeFileSync(ownerPath, `${JSON.stringify(otherOwner, null, 2)}\n`)
          },
        },
      },
    )
    assert.equal(result.ok, false)
    assert.ok(result.diagnostics.some((item) => item.code === "lock-unreadable"))
    assert.ok(typeof generatedToken === "string" && generatedToken.length > 0)
    const preserved = JSON.parse(readFileSync(lockOwnerPath(project), "utf8"))
    assert.equal(parseActivationLockOwner(preserved).value?.ownerToken, "other-owner-token")
    assert.equal(existsSync(join(project, ACTIVATION_LOCK_PATH)), true)
    assert.equal(existsSync(join(activationDir, "lock.guard")), false)
    assert.equal(
      readdirSync(activationDir).some((name) => name.startsWith("lock.claim-") || name === "lock.guard"),
      false,
    )
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("no-clobber restore treats an existing empty lock directory as refusal and preserves the claimed lock", () => {
  const base = tempRoot("peritia activation no clobber restore ")
  try {
    const project = makeProject(base, "restore-empty-dir")
    const activationDir = join(project, ".peritia", "activation")
    mkdirSync(activationDir, { recursive: true })
    const dead = spawnSync(process.execPath, ["-e", "process.stdout.write(String(process.pid))"], {
      encoding: "utf8",
    })
    assert.equal(dead.status, 0, dead.stderr)
    const deadPid = Number.parseInt(dead.stdout, 10)
    writeLockFixture(
      project,
      buildActivationLockOwner({
        pid: deadPid,
        ownerToken: "stale-restore-token",
        nonce: "stale-restore-nonce",
        createdAt: FIXED_CREATED_AT,
        seenAt: FIXED_CREATED_AT,
        host: null,
      }),
    )
    const liveOwner = buildActivationLockOwner({
      pid: process.pid,
      ownerToken: "live-restore-token",
      nonce: "live-restore-nonce",
      createdAt: FIXED_CREATED_AT,
      seenAt: FIXED_CREATED_AT,
      host: null,
    })
    let claimedPath = null
    const result = acquireActivationLock(
      { project },
      {
        hooks: {
          beforeLockClaim({ lockPath }) {
            rmSync(lockPath, { recursive: true, force: true })
            mkdirSync(lockPath, { recursive: true })
            writeFileSync(join(lockPath, "owner.json"), `${JSON.stringify(liveOwner, null, 2)}\n`)
          },
          beforeLockRestore({ lockPath, claimPath }) {
            claimedPath = claimPath
            mkdirSync(lockPath, { mode: 0o700 })
          },
        },
      },
    )
    assert.equal(result.ok, false)
    assert.ok(result.diagnostics.some((item) => item.code === "lock-reclaim-refused"))
    assert.ok(result.diagnostics.some((item) => /occupied|empty|preserv/i.test(item.message)))
    const lockPath = join(project, ACTIVATION_LOCK_PATH)
    assert.equal(lstatSync(lockPath).isDirectory(), true)
    assert.equal(lstatSync(lockPath).isSymbolicLink(), false)
    assert.deepEqual(readdirSync(lockPath), [], "existing empty lock directory was never replaced")
    assert.ok(typeof claimedPath === "string" && claimedPath.length > 0)
    const claimedOwner = JSON.parse(readFileSync(join(claimedPath, "owner.json"), "utf8"))
    assert.equal(parseActivationLockOwner(claimedOwner).value?.ownerToken, "live-restore-token")
    assert.equal(existsSync(join(activationDir, "lock.guard")), false)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("first-touch concurrent state-directory creation race is retried as lock-busy not state-path-unsafe", () => {
  const base = tempRoot("peritia activation first touch race ")
  try {
    const project = makeProject(base, "first-touch-race")
    const activationDir = join(project, ".peritia", "activation")
    assert.equal(existsSync(activationDir), false)
    let createdByHook = false
    const acquired = acquireActivationLock(
      { project },
      {
        hooks: {
          beforeStateDirectoryCreate({ path }) {
            if (path === activationDir && !existsSync(path)) {
              mkdirSync(path)
              createdByHook = true
            }
          },
        },
      },
    )
    assert.equal(createdByHook, true)
    assert.equal(acquired.ok, true, acquired.message)
    assert.ok(!acquired.diagnostics?.some((item) => item.code === "state-path-unsafe"))
    const released = releaseActivationLock(acquired.lock)
    assert.equal(released.released, true, released.reason)
    assert.equal(existsSync(join(project, ACTIVATION_LOCK_PATH)), false)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("two first-touch concurrent acquisitions report one live owner and lock-busy refusal not state-path-unsafe", async () => {
  const base = tempRoot("peritia activation first touch processes ")
  try {
    const project = makeProject(base, "first-touch-processes")
    const activationDir = join(project, ".peritia", "activation")
    assert.equal(existsSync(activationDir), false)
    const script = writeLockReclaimerScript(base)
    const release = join(base, "release")
    const runs = ["a", "b"].map((name) => ({
      name,
      ready: join(base, `ready-${name}`),
      out: join(base, `out-${name}.json`),
    }))
    const children = runs.map((runInfo) =>
      spawnNodeChild(script, [project, runInfo.ready, release, runInfo.out]),
    )
    try {
      for (let attempt = 0; attempt < 800; attempt += 1) {
        if (runs.every((runInfo) => existsSync(runInfo.out))) break
        await delay(10)
      }
      assert.equal(runs.every((runInfo) => existsSync(runInfo.out)), true)
      const results = runs.map((runInfo) => ({
        ...runInfo,
        output: JSON.parse(readFileSync(runInfo.out, "utf8")),
      }))
      const acquired = results.filter((item) => item.output.ok === true)
      const refused = results.filter((item) => item.output.ok === false)
      assert.equal(acquired.length, 1, JSON.stringify(results.map((item) => item.output)))
      assert.equal(refused.length, 1, JSON.stringify(results.map((item) => item.output)))
      assert.ok(refused[0].output.diagnostics.some((item) => item.code === "lock-busy"))
      assert.equal(
        refused[0].output.diagnostics.some((item) => item.code === "state-path-unsafe"),
        false,
      )
      writeFileSync(release, "go")
      const outcomes = await Promise.all(children.map((child) => waitChild(child)))
      for (const outcome of outcomes) assert.equal(outcome.signal, null)
      assert.equal(existsSync(join(project, ACTIVATION_LOCK_PATH)), false)
      if (existsSync(activationDir)) {
        assert.equal(
          readdirSync(activationDir).some((name) => name.startsWith("lock")),
          false,
        )
      }
    } finally {
      writeFileSync(release, "go")
      for (const child of children) {
        if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL")
      }
    }
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("releaseActivationLock revalidates ancestor chain before unlink/rmdir and preserves normal own-token release", () => {
  const base = tempRoot("peritia activation release revalidate ")
  try {
    const normal = makeProject(base, "normal-release")
    const acquiredNormal = acquireActivationLock({ project: normal })
    assert.equal(acquiredNormal.ok, true, acquiredNormal.message)
    const releasedNormal = releaseActivationLock(acquiredNormal.lock)
    assert.equal(releasedNormal.released, true, releasedNormal.reason)
    assert.equal(existsSync(join(normal, ACTIVATION_LOCK_PATH)), false)

    const project = makeProject(base, "release-swap")
    const outside = join(base, "outside-release")
    mkdirSync(outside, { recursive: true })
    writeFileSync(join(outside, "sentinel.txt"), "outside untouched\n")
    const beforeOutside = snapshotTree(outside)
    const acquired = acquireActivationLock({ project })
    assert.equal(acquired.ok, true, acquired.message)
    const activationDir = join(project, ".peritia", "activation")
    const moved = join(project, ".peritia", "activation-moved")
    const result = releaseActivationLock(acquired.lock, {
      hooks: {
        beforeLockRelease({ lockPath }) {
          assert.equal(lockPath, join(project, ACTIVATION_LOCK_PATH))
          renameSync(activationDir, moved)
          symlinkSync(outside, activationDir)
        },
      },
    })
    assert.equal(result.released, false)
    assert.match(result.reason, /revalidat|symlink|chain|refus|outside/i)
    assert.deepEqual(snapshotTree(outside), beforeOutside, "release never writes outside a swapped state path")
    assert.equal(
      existsSync(join(moved, "lock", "owner.json")),
      true,
      "own lock metadata preserved under the moved state directory",
    )
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})
