import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  ACTIVATION_BACKUP_PATH,
  ACTIVATION_RECEIPT_PATH,
  ACTIVATION_SCHEMA_VERSION,
  activationDigest,
  buildFailedActivationReceipt,
  classifyActivationRecovery,
  evaluateActivationApply,
  isSafeNativeTarget,
  isSafeRelativeActivationTarget,
  parseActivationBackup,
  parseActivationReceipt,
  planActivationRollback,
  recoveryExpectedFromPreimage,
} from "../../src/capabilities/profiles/activation.ts"
import { resolveCapabilityProfile } from "../../src/capabilities/profiles/resolver.ts"
import { runActivationApply, runActivationRollback } from "./activation-io.mjs"

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, "..", "..")
const applyScript = join(repo, "scripts", "activation-apply.mjs")
const rollbackScript = join(repo, "scripts", "activation-rollback.mjs")
const profileScript = join(repo, "scripts", "capability-profile.mjs")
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
      ["backup.json", "backup.json.tmp", "receipt.json"],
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
    assert.equal(events[0], "write:backup")
    assert.equal(events[events.length - 1], "write:receipt")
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
    assert.equal(failed.recovery.targets.length, 1)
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
    assert.ok(failed.recovery.errors.some((item) => /injected compensation failure/.test(item)))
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
    assert.equal(failed.recovery.targets.length, 1)
    const targetState = failed.recovery.targets[0]
    assert.equal(targetState.target, firstEntry.target)
    assert.equal(targetState.verified, false)
    assert.deepEqual(targetState.expected, { kind: "symlink", target: firstEntry.source })
    assert.deepEqual(targetState.observed, { kind: "absent" })
    assert.match(targetState.error, /injected rollback compensation failure/)
    assert.ok(failed.recovery.errors.some((item) => /injected rollback failure/.test(item)))
    assert.ok(
      failed.recovery.errors.some((item) => /injected rollback compensation failure/.test(item)),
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
