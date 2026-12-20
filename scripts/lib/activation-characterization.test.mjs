import test from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { spawnSync } from "node:child_process"
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  readlinkSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { hostname, tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

import * as activation from "../../src/capabilities/profiles/activation.ts"
import { resolveCapabilityProfile } from "../../src/capabilities/profiles/resolver.ts"
import * as activationIo from "./activation-io.mjs"

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, "..", "..")
const fixture = JSON.parse(
  readFileSync(join(here, "fixtures", "activation-characterization.json"), "utf8"),
)
const activationPath = "src/capabilities/profiles/activation.ts"
const ioPath = "scripts/lib/activation-io.mjs"
const FIXED = "2026-12-18T00:00:00.000Z"
const ROLLBACK_FIXED = "2026-12-18T00:00:01.000Z"

function sha256(text) {
  return createHash("sha256").update(text).digest("hex")
}
function jsonClone(value) {
  return JSON.parse(JSON.stringify(value))
}
function assertJsonSame(actual, expected, label) {
  const a = jsonClone(actual)
  const e = jsonClone(expected)
  assert.deepEqual(a, e, `${label}: value mismatch`)
  assert.equal(JSON.stringify(a), JSON.stringify(e), `${label}: key order mismatch`)
}
function assertRecordDigest(record, label) {
  assert.match(record.digest, /^sha256:[0-9a-f]{64}$/, `${label}: digest format`)
  const { digest, ...base } = record
  assert.equal(record.digest, activation.activationDigest(base), `${label}: digest domain`)
}
function exportedNames(source, keyword) {
  const re = new RegExp(`^export (?:async )?${keyword} ([A-Za-z0-9_]+)`, "gm")
  return [...source.matchAll(re)].map((match) => match[1]).sort()
}
function importSpecifiers(source) {
  return [...new Set([...source.matchAll(/from\s+["']([^"']+)["']/g)].map((match) => match[1]))].sort()
}
function fileBaseline(rel) {
  const text = readFileSync(join(repo, rel), "utf8")
  return {
    lines: text.split("\n").length - 1,
    bytes: Buffer.byteLength(text),
    sha256: sha256(text),
    text,
  }
}

async function withTemp(prefix, fn) {
  const base = mkdtempSync(join(tmpdir(), prefix))
  try {
    return await fn(base)
  } finally {
    rmSync(base, { recursive: true, force: true })
    assert.equal(existsSync(base), false, "temporary fixture must be cleaned up")
  }
}

function materialize(base) {
  const config = fixture.snapshots.cli.fixture
  const project = join(base, "project")
  const skills = join(base, "skills")
  const home = join(base, "home")
  const temp = join(base, "tmp")
  for (const [rel, content] of Object.entries(config.projectFiles)) {
    const target = join(project, rel)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, content)
  }
  for (const [rel, content] of Object.entries(config.skillFiles)) {
    const target = join(skills, rel)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, content)
  }
  writeFileSync(join(base, "skills.index.json"), config.skillsIndex)
  mkdirSync(home, { recursive: true })
  mkdirSync(temp, { recursive: true })
  return {
    base,
    project,
    skills,
    home,
    temp,
    index: join(base, "skills.index.json"),
  }
}
function envFor(fx) {
  const env = { ...process.env }
  for (const key of [
    "OPENCODE_CONFIG_CONTENT",
    "OPENCODE_CONFIG",
    "OPENCODE",
    "NODE_OPTIONS",
    "NODE_PATH",
    "AI_AGENT",
    "GITHUB_TOKEN",
    "GH_TOKEN",
  ]) {
    delete env[key]
  }
  env.HOME = fx.home
  env.XDG_CONFIG_HOME = join(fx.home, ".config")
  env.XDG_DATA_HOME = join(fx.home, ".local", "share")
  env.XDG_CACHE_HOME = join(fx.home, ".cache")
  env.TMPDIR = fx.temp
  env.TMP = fx.temp
  env.TEMP = fx.temp
  env.NO_COLOR = "1"
  return env
}
function runScript(fx, script, args) {
  return spawnSync(process.execPath, [join(repo, script), ...args], {
    cwd: repo,
    encoding: "utf8",
    env: envFor(fx),
  })
}
function pathVariants(base) {
  const variants = new Set([base, resolve(base)])
  try {
    variants.add(realpathSync(base))
  } catch {}
  return [...variants].sort((a, b) => b.length - a.length)
}
function normalizeString(value, base) {
  let out = value
  for (const variant of pathVariants(base)) {
    if (variant.length > 0) out = out.split(variant).join("<temp>")
  }
  return out
    .replace(/sha256:[0-9a-f]{64}/g, "<sha256>")
    .replace(/\bpid\s+\d+\b/g, "pid <pid>")
}
function normalizeValue(value, base) {
  if (typeof value === "string") return normalizeString(value, base)
  if (Array.isArray(value)) return value.map((item) => normalizeValue(item, base))
  if (value && typeof value === "object") {
    const out = {}
    for (const key of Object.keys(value)) {
      out[normalizeString(key, base)] = normalizeValue(value[key], base)
    }
    return out
  }
  return value
}
function normalizedJson(value, base) {
  return normalizeValue(jsonClone(value), base)
}
function hashTree(root) {
  const entries = []
  const walk = (current, rel) => {
    for (const entry of readdirSync(current, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      const abs = join(current, entry.name)
      const name = rel ? `${rel}/${entry.name}` : entry.name
      if (entry.isSymbolicLink()) {
        entries.push([name, "symlink", readlinkSync(abs)])
      } else if (entry.isDirectory()) {
        entries.push([name, "dir"])
        walk(abs, name)
      } else if (entry.isFile()) {
        entries.push([name, "file", sha256(readFileSync(abs))])
      } else {
        entries.push([name, "other"])
      }
    }
  }
  walk(root, "")
  return entries
}
function fixtureShape(root, base) {
  const entries = []
  const walk = (current, rel) => {
    for (const entry of readdirSync(current, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      const abs = join(current, entry.name)
      const name = rel ? `${rel}/${entry.name}` : entry.name
      if (entry.isSymbolicLink()) {
        entries.push([name, "symlink", normalizeString(readlinkSync(abs), base)])
      } else if (entry.isDirectory()) {
        entries.push([name, "dir"])
        walk(abs, name)
      } else if (entry.isFile()) {
        if (name.startsWith(".peritia/activation/") && name.endsWith(".json")) {
          entries.push([name, "state-file"])
        } else {
          entries.push([name, "file", readFileSync(abs, "utf8")])
        }
      } else {
        entries.push([name, "other"])
      }
    }
  }
  walk(root, "")
  return entries
}
function readNormalizedArtifacts(project, base) {
  const dir = join(project, ".peritia", "activation")
  const out = {}
  for (const name of ["backup", "receipt", "journal"]) {
    const file = join(dir, `${name}.json`)
    if (!existsSync(file)) continue
    const raw = readFileSync(file, "utf8")
    const value = JSON.parse(raw)
    assertRecordDigest(value, `artifact ${name}`)
    if (value.postimage) {
      assert.equal(value.postimageDigest, activation.activationDigest(value.postimage), `${name} postimageDigest`)
    }
    if (value.rollback) {
      assert.equal(
        value.rollback.postimageDigest,
        activation.activationDigest(value.rollback.postimage),
        `${name} rollback postimageDigest`,
      )
      assert.equal("digest" in value.rollback, false, `${name} rollback has no own digest field`)
      assert.match(value.rollback.createdAt, /^\d{4}-\d{2}-\d{2}T/, `${name} rollback createdAt`)
    }
    out[name] = normalizedJson(value, base)
  }
  return out
}

// --- frozen export surface and baseline source inspection -----------------

function reexportedNames(source) {
  const values = []
  const types = []
  for (const match of source.matchAll(
    /export\s+(type\s+)?\{([^}]*)\}\s+from\s+["']([^"']+)["']/g,
  )) {
    const target = match[1] ? types : values
    for (const entry of match[2].split(",")) {
      const name = entry.trim()
      if (name) target.push(name)
    }
  }
  return { values: values.sort(), types: types.sort() }
}

function activationModuleFiles(dirRel) {
  const out = []
  const walk = (rel) => {
    for (const entry of readdirSync(join(repo, rel), { withFileTypes: true })) {
      const child = `${rel}/${entry.name}`
      if (entry.isDirectory()) walk(child)
      else if (entry.isFile() && entry.name.endsWith(".ts")) out.push(child)
    }
  }
  walk(dirRel)
  return out.sort()
}

test("activation modules match the frozen export surfaces, imports and file baseline", async () => {
  const historical = fixture.baseline.historical
  assert.equal(historical.subjectCommit, "5b7beadef958d6267e056c68e77e7d7172ba083b")
  assert.equal(historical.activation.lines, 3561)
  assert.equal(historical.activation.bytes, 128035)
  assert.equal(
    historical.activation.sha256,
    "6e84c8b9f2c9daa91cfca08f942d2d0bb34125ab0ef86ccbd43602cf3e61b080",
  )

  const historicalIo = historical.ioAdapter
  assert.ok(historicalIo, "historical ioAdapter baseline must be preserved")
  assert.equal(historicalIo.lines, 3874)
  assert.equal(historicalIo.bytes, 132460)
  assert.equal(
    historicalIo.sha256,
    "2fd814eeaf8d8be18d7a4721565ec1136d5d609a1bce77e97bb3dcf82bf3116b",
  )
  assert.equal(historicalIo.exportCount, 10)
  assert.deepEqual(historicalIo.classes, [
    "ActivationInputError",
    "ActivationRevalidationError",
  ])
  assert.equal(historicalIo.functions.length, 8)

  const layout = fixture.baseline.layout
  assert.equal(layout.barrel, activationPath)
  assert.equal(layout.ioAdapter, ioPath)
  assert.equal(layout.adapterDir, "src/adapters/activation")
  const activationFiles = activationModuleFiles("src/capabilities/profiles/activation")
  assert.equal(activationFiles.length, 10)
  assert.deepEqual(activationFiles, [...layout.pureModules].sort())
  const adapterFiles = activationModuleFiles(layout.adapterDir)
  assert.equal(adapterFiles.length, 6)
  assert.deepEqual(adapterFiles, [...layout.adapterModules].sort())

  const activationBaseline = fileBaseline(activationPath)
  const bootstrapBaseline = fileBaseline(ioPath)
  const expectedBarrel = fixture.baseline.modules[activationPath]
  const expectedIo = fixture.baseline.modules[ioPath]

  assert.equal(activationBaseline.lines, expectedBarrel.lines)
  assert.equal(activationBaseline.bytes, expectedBarrel.bytes)
  assert.equal(activationBaseline.sha256, expectedBarrel.sha256)
  assert.deepEqual(importSpecifiers(activationBaseline.text), expectedBarrel.imports)

  for (const rel of layout.pureModules) {
    const expected = fixture.baseline.modules[rel]
    assert.ok(expected, `fixture baseline must declare ${rel}`)
    const actual = fileBaseline(rel)
    assert.equal(actual.lines, expected.lines, `${rel}: lines`)
    assert.equal(actual.bytes, expected.bytes, `${rel}: bytes`)
    assert.equal(actual.sha256, expected.sha256, `${rel}: sha256`)
    assert.deepEqual(importSpecifiers(actual.text), expected.imports, `${rel}: imports`)
  }

  for (const rel of layout.adapterModules) {
    const expected = fixture.baseline.modules[rel]
    assert.ok(expected, `fixture baseline must declare adapter ${rel}`)
    const actual = fileBaseline(rel)
    assert.equal(actual.lines, expected.lines, `${rel}: lines`)
    assert.equal(actual.bytes, expected.bytes, `${rel}: bytes`)
    assert.equal(actual.sha256, expected.sha256, `${rel}: sha256`)
    assert.deepEqual(importSpecifiers(actual.text), expected.imports, `${rel}: imports`)
    assert.doesNotMatch(
      actual.text,
      /from\s+["'](?:\.\.\/){3,}(?:scripts|bin|skills|src\/cli)\//,
      `${rel}: adapter must not import scripts, bin, skills or CLI`,
    )
  }

  assert.equal(bootstrapBaseline.lines, expectedIo.lines)
  assert.equal(bootstrapBaseline.bytes, expectedIo.bytes)
  assert.equal(bootstrapBaseline.sha256, expectedIo.sha256)
  assert.deepEqual(importSpecifiers(bootstrapBaseline.text), expectedIo.imports)
  assert.doesNotMatch(
    bootstrapBaseline.text,
    /^export\s+(?:async\s+)?(?:class|function|const)\s/m,
    "compatibility facade must re-export behavior, not own it",
  )

  const frozenSurface = historical.activation
  const constants = frozenSurface.constants
  const functions = frozenSurface.functions
  const types = frozenSurface.types
  assert.equal(constants.length + functions.length + types.length, 97)
  assert.equal(constants.length, 12)
  assert.equal(functions.length, 33)
  assert.equal(types.length, 52)

  const barrelSurface = reexportedNames(activationBaseline.text)
  assert.deepEqual(barrelSurface.values, [...constants, ...functions].sort())
  assert.deepEqual(barrelSurface.types, types)
  assert.equal(barrelSurface.values.length + barrelSurface.types.length, 97)

  const facadeSurface = reexportedNames(bootstrapBaseline.text)
  const ioClasses = expectedIo.classes
  const ioFunctions = expectedIo.functions
  assert.deepEqual(facadeSurface.values, [...ioClasses, ...ioFunctions].sort())
  assert.deepEqual(facadeSurface.types, [])
  assert.equal(facadeSurface.values.length, 10)
  assert.equal(ioClasses.length + ioFunctions.length, 10)
  assert.deepEqual(ioClasses, historicalIo.classes)
  assert.deepEqual(ioFunctions, historicalIo.functions)

  assert.deepEqual(Object.keys(activation).sort(), fixture.baseline.runtimeExports[activationPath])
  assert.deepEqual(
    Object.keys(activation).sort(),
    [...constants, ...functions].sort(),
  )
  assert.deepEqual(Object.keys(activationIo).sort(), fixture.baseline.runtimeExports[ioPath])
  assert.deepEqual(
    Object.keys(activationIo).sort(),
    [...ioClasses, ...ioFunctions].sort(),
  )

  for (const [name, expected] of Object.entries(fixture.baseline.wireContract.constants)) {
    assert.equal(activation[name], expected, `runtime constant ${name}`)
  }
  assert.equal(activation.ACTIVATION_SCHEMA_VERSION, "1.0.0")
  assert.equal(activation.ACTIVATION_JOURNAL_VERSION, activation.ACTIVATION_SCHEMA_VERSION)
  assert.equal(activation.ACTIVATION_LOCK_VERSION, activation.ACTIVATION_SCHEMA_VERSION)
  assert.equal(activation.ACTIVATION_LOCK_OWNER_FILE, "owner.json")
  assert.ok(new activationIo.ActivationInputError("fixture") instanceof Error)
  assert.equal(typeof activationIo.ActivationRevalidationError, "function")
})

// --- pure digest, path, preimage and apply decisions -----------------------

test("pure activation digest, path, preimage and apply decisions match frozen snapshots", () => {
  for (const item of fixture.snapshots.digest) {
    assert.equal(activation.activationDigest(item.input), item.expected, item.name)
    assert.equal(activation.activationDigest(item.input), activation.activationDigest(item.input))
  }

  const safetyFns = {
    isSafeSkillId: activation.isSafeSkillId,
    isSafeNativeTarget: activation.isSafeNativeTarget,
    isSafeRelativeActivationTarget: activation.isSafeRelativeActivationTarget,
    isSafeActivationSource: activation.isSafeActivationSource,
  }
  for (const item of fixture.snapshots.pathSafety) {
    assert.equal(safetyFns[item.fn](...item.args), item.expected, `${item.fn}(${item.args.join(",")})`)
  }

  const preimage = fixture.snapshots.preimage
  for (const item of preimage.fromObservation) {
    assertJsonSame(activation.preimageFromObservation(item.observation), item.expected, item.name)
    assert.equal(activation.preimagesEqual(item.expected, item.expected), true)
  }
  for (const item of preimage.recoveryExpected) {
    assertJsonSame(
      activation.recoveryExpectedFromPreimage(item.preimage),
      item.expected,
      "recoveryExpectedFromPreimage",
    )
  }
  assert.equal(preimage.matches.missingVsMissing, true)
  assert.equal(preimage.matches.missingVsFile, false)
  assert.equal(preimage.matches.postimageMatches, true)
  assert.equal(preimage.matches.postimageDrift, false)

  const pure = fixture.snapshots.pureApply
  assert.equal(resolveCapabilityProfile(pure.create.input.facts).digest, pure.resolutionDigest)
  for (const key of [
    "create",
    "replaceManaged",
    "unprovenReplace",
    "idempotentRepeat",
    "skipOnlyPreserve",
    "staleDigestRefusal",
  ]) {
    const result = activation.evaluateActivationApply(jsonClone(pure[key].input))
    assertJsonSame(result, pure[key].expected, `pureApply.${key}`)
    assertJsonSame(
      activation.evaluateActivationApply(jsonClone(pure[key].input)),
      result,
      `pureApply.${key} deterministic`,
    )
  }

  const wire = pure.wire
  assertJsonSame(wire.backup, pure.create.expected.transaction.backup, "create backup")
  assertJsonSame(wire.receipt, pure.create.expected.transaction.receipt, "create receipt")
  assertRecordDigest(wire.backup, "backup")
  assertRecordDigest(wire.receipt, "receipt")
  assert.equal(wire.receipt.backupDigest, wire.backup.digest)
  assert.equal(wire.receipt.postimageDigest, activation.activationDigest(wire.receipt.postimage))
  assert.equal(activation.parseActivationBackup(wire.backup).value?.digest, wire.backup.digest)
  assert.equal(activation.parseActivationReceipt(wire.receipt).value?.digest, wire.receipt.digest)
  assert.deepEqual(Object.keys(wire.backup), fixture.baseline.wireContract.keyOrders.backup)
  assert.deepEqual(
    Object.keys(wire.backup.targets[0]),
    fixture.baseline.wireContract.keyOrders.backupTarget,
  )
  assert.deepEqual(Object.keys(wire.receipt), fixture.baseline.wireContract.keyOrders.receipt)
  assert.deepEqual(
    Object.keys(wire.receipt.operations[0]),
    fixture.baseline.wireContract.keyOrders.receiptOperation,
  )
})

// --- journal, reconciliation, recovery and doctor summaries ----------------

test("journal, reconciliation, recovery and doctor snapshots match frozen behavior", () => {
  const wire = fixture.snapshots.pureApply.wire
  const prepared = activation.buildActivationJournal({
    createdAt: FIXED,
    receipt: jsonClone(wire.receipt),
    backup: jsonClone(wire.backup),
    phase: "prepared",
    previous: { receipt: null, backup: null },
  })
  assertJsonSame(prepared, fixture.snapshots.journal.prepared, "prepared journal")
  assertRecordDigest(prepared, "journal")
  assert.equal(prepared.postimageDigest, activation.activationDigest(prepared.postimage))
  assert.deepEqual(Object.keys(prepared), fixture.baseline.wireContract.keyOrders.journal)
  assert.deepEqual(
    Object.keys(prepared.operations[0]),
    fixture.baseline.wireContract.keyOrders.journalOperation,
  )
  assert.deepEqual(
    Object.keys(prepared.previous),
    fixture.baseline.wireContract.keyOrders.journalPrevious,
  )

  for (const [phase, expectedDigest] of Object.entries(fixture.snapshots.journal.phaseDigests)) {
    const next = activation.withActivationJournalPhase(prepared, phase)
    assert.equal(next.phase, phase)
    assert.equal(next.digest, expectedDigest, `phase digest ${phase}`)
    assertRecordDigest(next, `journal phase ${phase}`)
    assert.equal(activation.parseActivationJournal(next).value?.digest, expectedDigest)
  }

  const parse = fixture.snapshots.journal.parse
  assertJsonSame(activation.parseActivationJournal(prepared).value, parse.valid.value, "parse valid journal")
  for (const key of ["futureVersion", "duplicateTarget", "tamperedDigest"]) {
    const result = activation.parseActivationJournal(jsonClone(parse[key].input))
    assert.equal(result.value, null, key)
    assert.deepEqual(result.diagnostics.map((item) => item.code), parse[key].diagnosticCodes, key)
  }

  const receipt = wire.receipt
  const backup = wire.backup
  const journalByPhase = Object.fromEntries(
    ["prepared", "mutating", "applied", "failed", "rolling-back", "rolled-back"].map((phase) => [
      phase,
      activation.withActivationJournalPhase(prepared, phase),
    ]),
  )
  const assessmentInputs = {
    "prepared-no-receipt": [journalByPhase.prepared, null, backup],
    "mutating-matching-receipt": [journalByPhase.mutating, receipt, backup],
    "applied-matching": [journalByPhase.applied, receipt, backup],
    "applied-no-receipt": [journalByPhase.applied, null, backup],
    "rolling-back-applied-receipt": [journalByPhase["rolling-back"], receipt, backup],
    failed: [journalByPhase.failed, receipt, backup],
    "rolled-back": [journalByPhase["rolled-back"], receipt, backup],
  }
  for (const [name, args] of Object.entries(assessmentInputs)) {
    assertJsonSame(
      activation.assessActivationJournal(...args),
      fixture.snapshots.journal.assessments[name],
      `assessment ${name}`,
    )
  }

  const reconcileProjection = (record) => ({
    decision: record.decision,
    outcome: record.outcome,
    verified: record.verified,
    safeToRestore: record.safeToRestore,
    expectedState: record.expectedState,
    preimageTargets: record.preimageTargets,
    postimageTargets: record.postimageTargets,
    unexpectedTargets: record.unexpectedTargets,
    unreadableTargets: record.unreadableTargets,
    affectedTargets: record.affectedTargets,
    errors: record.errors,
    targets: record.targets.map((item) => ({
      target: item.target,
      state: item.state,
      verified: item.verified,
      error: item.error,
    })),
    nextStepsCount: record.nextSteps.length,
    message: record.message,
  })
  for (const [name, observations] of Object.entries(fixture.snapshots.journal.reconciliationInputs)) {
    const actual = reconcileProjection(
      activation.reconcileActivationJournal({ journal: prepared, observations }),
    )
    assertJsonSame(actual, fixture.snapshots.journal.reconciliations[name], `reconcile ${name}`)
  }

  const recovery = fixture.snapshots.recovery
  for (const key of ["verified", "recoveryRequired"]) {
    assertJsonSame(
      activation.classifyActivationRecovery(jsonClone(recovery[key].input)),
      recovery[key].expected,
      `recovery ${key}`,
    )
  }
  const rebuiltVerified = activation.buildFailedActivationReceipt({
    planDigest: receipt.planDigest,
    approval: receipt.approval,
    createdAt: FIXED,
    backupDigest: backup.digest,
    error: "original failure",
    recovery: recovery.verified.expected,
  })
  const rebuiltRequired = activation.buildFailedActivationReceipt({
    planDigest: receipt.planDigest,
    approval: receipt.approval,
    createdAt: FIXED,
    backupDigest: backup.digest,
    error: "original failure",
    recovery: recovery.recoveryRequired.expected,
  })
  assertJsonSame(rebuiltVerified, recovery.failedReceiptVerified, "failed receipt verified")
  assertJsonSame(rebuiltRequired, recovery.failedReceiptRequired, "failed receipt required")
  assertRecordDigest(rebuiltVerified, "failed receipt verified")
  assertRecordDigest(rebuiltRequired, "failed receipt required")
  assert.deepEqual(
    Object.keys(rebuiltVerified),
    fixture.baseline.wireContract.keyOrders.failedReceipt,
  )
  assert.deepEqual(
    Object.keys(recovery.verified.expected),
    fixture.baseline.wireContract.keyOrders.recoveryRecord,
  )
  assert.equal(recovery.receiptParse.verifiedRoundTrip, true)
  assert.equal(recovery.receiptParse.tamperedRecoveryRejected, true)
  assert.equal(
    activation.parseActivationReceipt(rebuiltVerified).value?.digest,
    rebuiltVerified.digest,
  )
  assert.equal(
    activation.parseActivationReceipt({
      ...rebuiltVerified,
      recovery: { ...rebuiltVerified.recovery, message: "tampered" },
    }).value,
    null,
  )
  assert.deepEqual(
    activation.parseActivationReceipt({ ...receipt, version: "2.0.0" }).diagnostics.map(
      (item) => item.code,
    ),
    recovery.receiptParse.futureVersionCodes,
  )
  for (const item of recovery.targetObservation) {
    assertJsonSame(
      activation.classifyActivationTargetObservation(jsonClone(item.input)),
      item.expected,
      `target observation ${item.name}`,
    )
  }

  const doctor = recovery.doctor
  const empty = {
    stateDirExists: false,
    stateDirError: null,
    receipt: { exists: false, value: null, error: null },
    backup: { exists: false, value: null, error: null },
    journal: { exists: false, value: null, error: null },
    observed: {},
  }
  assertJsonSame(activation.summarizeActivationState(empty), doctor.inactive, "doctor inactive")
  assertJsonSame(
    activation.summarizeActivationState({
      stateDirExists: true,
      stateDirError: null,
      receipt: { exists: true, value: receipt, error: null },
      backup: { exists: true, value: backup, error: null },
      journal: { exists: true, value: journalByPhase.applied, error: null },
      observed: {
        ".opencode/skills/alpha": { kind: "symlink", target: "/repo/skills/alpha" },
      },
    }),
    doctor.applied,
    "doctor applied",
  )
  assertJsonSame(
    activation.summarizeActivationState({
      stateDirExists: true,
      stateDirError: null,
      receipt: { exists: false, value: null, error: null },
      backup: { exists: true, value: backup, error: null },
      journal: { exists: true, value: journalByPhase.prepared, error: null },
      observed: {
        ".opencode/skills/alpha": { kind: "symlink", target: "/repo/skills/alpha" },
      },
    }),
    doctor.incomplete,
    "doctor incomplete",
  )
  assertJsonSame(
    activation.summarizeActivationState({
      stateDirExists: true,
      stateDirError: null,
      receipt: { exists: true, value: jsonClone(recovery.failedReceiptVerified), error: null },
      backup: { exists: false, value: null, error: null },
      journal: { exists: true, value: journalByPhase.failed, error: null },
      observed: { ".opencode/skills/alpha": { kind: "absent" } },
    }),
    doctor.verifiedRecovery,
    "doctor verified recovery",
  )
  assertJsonSame(
    activation.summarizeActivationState({
      stateDirExists: true,
      stateDirError: null,
      receipt: { exists: true, value: jsonClone(recovery.failedReceiptRequired), error: null },
      backup: { exists: true, value: backup, error: null },
      journal: { exists: true, value: journalByPhase.failed, error: null },
      observed: { ".opencode/skills/alpha": { kind: "file" } },
    }),
    doctor.recoveryRequired,
    "doctor recovery required",
  )
  assertJsonSame(
    activation.summarizeActivationState({
      ...empty,
      stateDirExists: true,
      journal: {
        exists: true,
        value: { kind: "activation-journal", version: "9.9.9" },
        error: null,
      },
    }),
    doctor.broken,
    "doctor broken",
  )
  assert.equal(doctor.applied.readOnly, true)
})

// --- lock, claim, path chain and target revalidation -----------------------

test("lock, claim, path-chain and target revalidation contracts match frozen snapshots", () => {
  const lock = fixture.snapshots.lock
  const owner = activation.buildActivationLockOwner(jsonClone(lock.ownerInput))
  assertJsonSame(owner, lock.owner, "lock owner")
  assertRecordDigest(owner, "lock owner")
  assert.deepEqual(Object.keys(owner), fixture.baseline.wireContract.keyOrders.lockOwner)
  assert.equal(activation.parseActivationLockOwner(owner).value?.digest, owner.digest)
  assert.equal(activation.parseActivationLockOwner(owner).diagnostics.length, 0)
  for (const [label, input, codes] of [
    ["future", { ...owner, version: "2.0.0" }, lock.ownerParse.futureVersionCodes],
    ["badPid", { ...owner, pid: 0 }, lock.ownerParse.badPidCodes],
    ["badToken", { ...owner, ownerToken: "bad token!" }, lock.ownerParse.badTokenCodes],
    ["tampered", { ...owner, digest: "sha256:" + "0".repeat(64) }, lock.ownerParse.tamperedDigestCodes],
  ]) {
    const parsed = activation.parseActivationLockOwner(input)
    assert.equal(parsed.value, null, label)
    assert.deepEqual(parsed.diagnostics.map((item) => item.code), codes, label)
  }

  for (const item of lock.classificationCases) {
    const classification = activation.classifyActivationLockObservation(jsonClone(item.input))
    assertJsonSame(
      {
        state: classification.state,
        action: classification.action,
        ok: classification.ok,
        refusal: classification.refusal,
        ownerToken: classification.ownerToken,
        mayBreakLiveLock: classification.mayBreakLiveLock,
        reason: classification.reason,
        diagnosticCodes: classification.diagnostics.map((d) => d.code),
        nextStepsCount: classification.nextSteps.length,
        observed: classification.observed,
      },
      item.expected,
      `lock classification ${item.name}`,
    )
    assert.equal(classification.mayBreakLiveLock, false)
  }
  for (const item of lock.claimCases) {
    const decision = activation.verifyActivationLockClaim(jsonClone(item.input))
    assertJsonSame(
      {
        decision: decision.decision,
        ok: decision.ok,
        expectedOwnerToken: decision.expectedOwnerToken,
        observedOwnerToken: decision.observedOwnerToken,
        reason: decision.reason,
        diagnosticCodes: decision.diagnostics.map((entry) => entry.code),
        nextStepsCount: decision.nextSteps.length,
      },
      item.expected,
      `lock claim ${item.name}`,
    )
    if (item.name === "tokenDiffers") {
      assert.equal(decision.decision, "restore")
      assert.equal(decision.observedOwnerToken, "other-token")
      assert.match(
        decision.reason,
        /^moved lock token other-token differs from observed stale token char-owner-token-1;/,
      )
      assert.doesNotMatch(decision.reason, /malformed|incompatible/i)
    }
  }

  const chainProjection = (record) => ({
    kind: record.kind,
    ok: record.ok,
    reason: record.reason,
    offendingPath: record.offendingPath,
    refusal: record.refusal,
    recoveryRequired: record.recoveryRequired,
    affectedTargets: record.affectedTargets,
    expectedProjectCanonical: record.expectedProjectCanonical,
    observedProjectCanonical: record.observedProjectCanonical,
    nextStepsCount: record.nextSteps.length,
  })
  for (const item of fixture.snapshots.revalidation.pathChainCases) {
    assertJsonSame(
      chainProjection(activation.classifyActivationPathChain(jsonClone(item.input))),
      item.expected,
      `path chain ${item.name}`,
    )
  }

  const semanticsProjection = (record) => ({
    operation: record.operation,
    method: record.method,
    noClobber: record.noClobber,
    supported: record.supported,
    refusal: record.refusal,
    kind: record.kind,
    reason: record.reason,
    residualRisk: record.residualRisk,
    affectedTargets: record.affectedTargets,
    nextStepsCount: record.nextSteps.length,
  })
  for (const item of fixture.snapshots.revalidation.createSemanticsCases) {
    assertJsonSame(
      semanticsProjection(activation.decideActivationCreateSemantics(jsonClone(item.input))),
      item.expected,
      `create semantics ${item.name}`,
    )
  }

  const revalidationProjection = (record) => ({
    outcome: record.outcome,
    ok: record.ok,
    kind: record.kind,
    target: record.target,
    operation: record.operation,
    expected: record.expected,
    observed: record.observed,
    refusal: record.refusal,
    recoveryRequired: record.recoveryRequired,
    affectedTargets: record.affectedTargets,
    errors: record.errors,
    message: record.message,
  })
  for (const item of fixture.snapshots.revalidation.targetRevalidationCases) {
    assertJsonSame(
      revalidationProjection(
        activation.classifyActivationTargetRevalidation(jsonClone(item.input)),
      ),
      item.expected,
      `target revalidation ${item.name}`,
    )
  }
})

// --- ownership and rollback planning ---------------------------------------

test("managed ownership and rollback planning match frozen snapshots", () => {
  const wire = fixture.snapshots.pureApply.wire
  const ownership = fixture.snapshots.ownership
  assert.deepEqual(
    activation.managedTargetsFromPrior(wire.receipt, wire.backup),
    ownership.managedTargetsFromPrior.applied,
  )
  assert.deepEqual(
    activation.managedTargetsFromPrior(null, wire.backup),
    ownership.managedTargetsFromPrior.backupOnly,
  )
  assert.deepEqual(
    activation.managedTargetsFromPrior(
      fixture.snapshots.ownership.rollbackPlans.apply.updatedReceipt,
      wire.backup,
    ),
    ownership.managedTargetsFromPrior.rolledBack,
  )
  assert.deepEqual(
    activation.managedTargetsFromPrior(
      fixture.snapshots.recovery.failedReceiptVerified,
      wire.backup,
    ),
    ownership.managedTargetsFromPrior.failed,
  )
  assert.deepEqual(
    activation.managedTargetsFromPrior({ kind: "activation-receipt" }, wire.backup),
    ownership.managedTargetsFromPrior.malformed,
  )
  assert.deepEqual(
    activation.rollbackTargetsFromState(wire.receipt, wire.backup),
    ownership.rollbackTargetsFromState.receiptAndBackup,
  )
  assert.deepEqual(
    activation.rollbackTargetsFromState(null, wire.backup),
    ownership.rollbackTargetsFromState.backupOnly,
  )
  assert.deepEqual(activation.rollbackTargetsFromState(null, null), ownership.rollbackTargetsFromState.none)

  const observedPostimage = {
    targets: {
      ".opencode/skills/alpha": {
        kind: "symlink",
        target: "/repo/skills/alpha",
        skillId: "alpha",
        managed: true,
        dangling: false,
      },
    },
  }
  const observedMissing = { targets: { ".opencode/skills/alpha": { kind: "missing" } } }
  const applyDecision = activation.planActivationRollback({
    receipt: jsonClone(wire.receipt),
    backup: jsonClone(wire.backup),
    observed: observedPostimage,
    createdAt: ROLLBACK_FIXED,
  })
  assertJsonSame(
    {
      decision: applyDecision.decision,
      planDigest: applyDecision.planDigest,
      diagnostics: applyDecision.diagnostics,
      operations: applyDecision.operations,
      restoredPostimage: applyDecision.restoredPostimage,
      updatedReceipt: applyDecision.updatedReceipt,
      existingReceipt: applyDecision.existingReceipt,
      backup: applyDecision.backup,
      idempotent: applyDecision.idempotent,
    },
    ownership.rollbackPlans.apply,
    "rollback plan apply",
  )
  assertRecordDigest(applyDecision.updatedReceipt, "rolled_back receipt")
  assert.equal(applyDecision.updatedReceipt.status, "rolled_back")
  assert.equal(
    applyDecision.updatedReceipt.rollback.postimageDigest,
    activation.activationDigest(applyDecision.updatedReceipt.rollback.postimage),
  )
  assert.deepEqual(
    Object.keys(applyDecision.updatedReceipt.rollback),
    fixture.baseline.wireContract.keyOrders.rollbackRecord,
  )
  assert.deepEqual(
    Object.keys(applyDecision.updatedReceipt.rollback.operations[0]),
    fixture.baseline.wireContract.keyOrders.rollbackOperation,
  )

  const noopDecision = activation.planActivationRollback({
    receipt: jsonClone(applyDecision.updatedReceipt),
    backup: jsonClone(wire.backup),
    observed: observedMissing,
    createdAt: ROLLBACK_FIXED,
  })
  const driftDecision = activation.planActivationRollback({
    receipt: jsonClone(wire.receipt),
    backup: jsonClone(wire.backup),
    observed: {
      targets: {
        ".opencode/skills/alpha": { kind: "symlink", target: "/repo/skills/drifted" },
      },
    },
    createdAt: ROLLBACK_FIXED,
  })
  const missingReceipt = activation.planActivationRollback({
    receipt: null,
    backup: null,
    observed: { targets: {} },
    createdAt: ROLLBACK_FIXED,
  })
  const failedReceipt = activation.planActivationRollback({
    receipt: jsonClone(fixture.snapshots.recovery.failedReceiptVerified),
    backup: jsonClone(wire.backup),
    observed: observedMissing,
    createdAt: ROLLBACK_FIXED,
  })
  const missingBackup = activation.planActivationRollback({
    receipt: jsonClone(wire.receipt),
    backup: null,
    observed: observedPostimage,
    createdAt: ROLLBACK_FIXED,
  })
  const projection = (decision) => ({
    decision: decision.decision,
    planDigest: decision.planDigest,
    diagnostics: decision.diagnostics,
    operations: decision.operations,
    restoredPostimage: decision.restoredPostimage,
    updatedReceipt: decision.updatedReceipt,
    existingReceipt: decision.existingReceipt,
    backup: decision.backup,
    idempotent: decision.idempotent,
  })
  assertJsonSame(projection(noopDecision), ownership.rollbackPlans.noop, "rollback noop")
  assertJsonSame(projection(driftDecision), ownership.rollbackPlans.drift, "rollback drift")
  assertJsonSame(projection(missingReceipt), ownership.rollbackPlans.missingReceipt, "rollback missing receipt")
  assertJsonSame(projection(failedReceipt), ownership.rollbackPlans.failedReceipt, "rollback failed receipt")
  assertJsonSame(projection(missingBackup), ownership.rollbackPlans.missingBackup, "rollback missing backup")
})

// --- adapter timestamp validation ------------------------------------------

test("adapter timestamp validation accepts fixed ISO timestamps and rejects invalid values", () => {
  assert.equal(activationIo.resolveCreatedAt(FIXED), FIXED)
  assert.equal(activationIo.resolveCreatedAt(ROLLBACK_FIXED), ROLLBACK_FIXED)
  assert.equal(activationIo.resolveCreatedAt("2026-12-18T00:00:00+02:00"), "2026-12-18T00:00:00+02:00")
  for (const invalid of ["", "not-an-iso-timestamp", "2026-12-18", "2026-12-18T00:00:00"]) {
    assert.throws(
      () => activationIo.resolveCreatedAt(invalid),
      (error) =>
        error instanceof activationIo.ActivationInputError
        && /invalid --created-at timestamp/.test(error.message),
      `invalid timestamp ${invalid}`,
    )
  }
  const omitted = activationIo.resolveCreatedAt(undefined)
  assert.match(omitted, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)
})

// --- isolated CLI/artifact/filesystem/read-only characterization -----------

test("isolated temp CLI plan/apply/doctor/rollback match frozen snapshots and stay read-only", async () => {
  await withTemp("activation-char-cli-", async (base) => {
    const fx = materialize(base)
    const steps = fixture.snapshots.cli.steps
    const readOnly = fixture.snapshots.cli.readOnlyChecks

    const beforePlan = hashTree(fx.project)
    const planRun = runScript(fx, "scripts/capability-profile.mjs", [
      "--project", fx.project, "--skills", fx.skills, "--skills-index", fx.index, "--json",
    ])
    assert.equal(planRun.status, steps.plan.exit)
    assert.equal(planRun.stderr, steps.plan.stderr)
    const planResult = JSON.parse(planRun.stdout)
    assert.match(planResult.digest, /^sha256:[0-9a-f]{64}$/)
    assertJsonSame(normalizedJson(planResult, base), steps.plan.normalized, "CLI plan")
    const afterPlan = hashTree(fx.project)
    assert.deepEqual(afterPlan, beforePlan, "plan must not write")
    assert.equal(existsSync(join(fx.project, ".peritia", "activation")), false)

    const doctorFreshRun = runScript(fx, "scripts/project-doctor.mjs", [
      "--project", fx.project, "--skills", fx.skills, "--skills-index", fx.index, "--json",
    ])
    assert.equal(doctorFreshRun.status, 0)
    assert.equal(doctorFreshRun.stderr, "")
    const doctorFresh = JSON.parse(doctorFreshRun.stdout)
    assert.equal(doctorFresh.activation.status, "inactive")
    assert.equal(doctorFresh.activation.readOnly, true)
    const afterDoctorFresh = hashTree(fx.project)
    assert.deepEqual(afterDoctorFresh, beforePlan, "fresh doctor must not write")

    const applyArgs = [
      "--project", fx.project, "--skills", fx.skills, "--skills-index", fx.index,
      "--plan-digest", planResult.digest, "--yes", "--created-at", FIXED, "--json",
    ]
    const applyRun = runScript(fx, "scripts/activation-apply.mjs", applyArgs)
    assert.equal(applyRun.status, steps.apply.exit)
    assert.equal(applyRun.stderr, steps.apply.stderr)
    const applyResult = JSON.parse(applyRun.stdout)
    assert.equal(applyResult.status, "applied")
    assert.equal(applyResult.planDigest, planResult.digest)
    assert.match(applyResult.backupDigest, /^sha256:[0-9a-f]{64}$/)
    assertJsonSame(normalizedJson(applyResult, base), steps.apply.normalized, "CLI apply")
    const applyArtifacts = readNormalizedArtifacts(fx.project, base)
    assertJsonSame(applyArtifacts, steps.apply.artifacts, "CLI apply artifacts")
    const applyShape = fixtureShape(fx.project, base)
    assertJsonSame(applyShape, steps.apply.filesystem, "CLI apply filesystem")
    assert.equal(
      existsSync(join(fx.project, ".opencode", "skills", "find-blind-spots")) &&
        lstatSync(join(fx.project, ".opencode", "skills", "find-blind-spots")).isSymbolicLink(),
      true,
    )
    const appliedTree = hashTree(fx.project)

    const repeatRun = runScript(fx, "scripts/activation-apply.mjs", applyArgs)
    assert.equal(repeatRun.status, steps.repeatApply.exit)
    assert.equal(repeatRun.stderr, steps.repeatApply.stderr)
    const repeatResult = JSON.parse(repeatRun.stdout)
    assert.equal(repeatResult.status, "noop")
    assertJsonSame(normalizedJson(repeatResult, base), steps.repeatApply.normalized, "CLI repeat apply")
    const repeatArtifacts = readNormalizedArtifacts(fx.project, base)
    assertJsonSame(repeatArtifacts, steps.repeatApply.artifacts, "CLI repeat apply artifacts")
    const repeatShape = fixtureShape(fx.project, base)
    assertJsonSame(
      repeatShape,
      steps.repeatApply.filesystem,
      "CLI repeat apply filesystem",
    )
    const repeatTree = hashTree(fx.project)
    assert.deepEqual(repeatTree, appliedTree, "repeat apply must not write")

    const doctorRun = runScript(fx, "scripts/project-doctor.mjs", [
      "--project", fx.project, "--skills", fx.skills, "--skills-index", fx.index, "--json",
    ])
    assert.equal(doctorRun.status, steps.doctorApplied.exit)
    assert.equal(doctorRun.stderr, steps.doctorApplied.stderr)
    const doctorResult = JSON.parse(doctorRun.stdout)
    assertJsonSame(
      normalizedJson(doctorResult.activation, base),
      steps.doctorApplied.activation,
      "CLI doctor applied activation",
    )
    assertJsonSame(
      normalizedJson(doctorResult.summary, base),
      steps.doctorApplied.summary,
      "CLI doctor applied summary",
    )
    assertJsonSame(
      normalizedJson(doctorResult.readiness, base),
      steps.doctorApplied.readiness,
      "CLI doctor applied readiness",
    )
    const afterDoctorApplied = hashTree(fx.project)
    assert.deepEqual(afterDoctorApplied, appliedTree, "doctor must not write")

    const rollbackArgs = [
      "--project", fx.project, "--skills", fx.skills, "--skills-index", fx.index,
      "--created-at", ROLLBACK_FIXED, "--json",
    ]
    const rollbackRun = runScript(fx, "scripts/activation-rollback.mjs", rollbackArgs)
    assert.equal(rollbackRun.status, steps.rollback.exit)
    assert.equal(rollbackRun.stderr, steps.rollback.stderr)
    const rollbackResult = JSON.parse(rollbackRun.stdout)
    assert.equal(rollbackResult.status, "rolled_back")
    assertJsonSame(normalizedJson(rollbackResult, base), steps.rollback.normalized, "CLI rollback")
    const rollbackArtifacts = readNormalizedArtifacts(fx.project, base)
    assertJsonSame(rollbackArtifacts, steps.rollback.artifacts, "CLI rollback artifacts")
    const rollbackShape = fixtureShape(fx.project, base)
    assertJsonSame(rollbackShape, steps.rollback.filesystem, "CLI rollback filesystem")
    assert.equal(rollbackArtifacts.receipt.status, "rolled_back")
    assert.equal(rollbackArtifacts.journal.phase, "rolled-back")
    assert.equal(existsSync(join(fx.project, ".opencode", "skills", "find-blind-spots")), false)
    assert.equal(existsSync(join(fx.project, ".peritia", "activation", "backup.json")), true)
    const rolledBackTree = hashTree(fx.project)

    const repeatRollbackRun = runScript(fx, "scripts/activation-rollback.mjs", rollbackArgs)
    assert.equal(repeatRollbackRun.status, steps.repeatRollback.exit)
    assert.equal(repeatRollbackRun.stderr, steps.repeatRollback.stderr)
    const repeatRollbackResult = JSON.parse(repeatRollbackRun.stdout)
    assert.equal(repeatRollbackResult.status, "noop")
    assertJsonSame(
      normalizedJson(repeatRollbackResult, base),
      steps.repeatRollback.normalized,
      "CLI repeat rollback",
    )
    const repeatRollbackArtifacts = readNormalizedArtifacts(fx.project, base)
    assertJsonSame(
      repeatRollbackArtifacts,
      steps.repeatRollback.artifacts,
      "CLI repeat rollback artifacts",
    )
    const repeatRollbackShape = fixtureShape(fx.project, base)
    assertJsonSame(
      repeatRollbackShape,
      steps.repeatRollback.filesystem,
      "CLI repeat rollback filesystem",
    )
    const afterRepeatRollback = hashTree(fx.project)
    assert.deepEqual(afterRepeatRollback, rolledBackTree, "repeat rollback must not write")

    // Refused apply/rollback leave fresh fixtures byte-identical.
    const refused = materialize(join(base, "refused"))
    const refusedBefore = hashTree(refused.project)
    const refusedApplyRun = runScript(refused, "scripts/activation-apply.mjs", [
      "--project", refused.project, "--skills", refused.skills, "--skills-index", refused.index,
      "--plan-digest", "sha256:" + "0".repeat(64), "--yes", "--created-at", FIXED, "--json",
    ])
    assert.equal(refusedApplyRun.status, steps.refusedApply.exit)
    assert.equal(refusedApplyRun.stderr, steps.refusedApply.stderr)
    const refusedApply = JSON.parse(refusedApplyRun.stdout)
    assert.equal(refusedApply.status, "refused")
    assertJsonSame(
      normalizedJson(refusedApply, refused.base),
      steps.refusedApply.normalized,
      "CLI refused apply",
    )
    assert.deepEqual(hashTree(refused.project), refusedBefore, "refused apply must not write")
    assert.equal(existsSync(join(refused.project, ".peritia", "activation")), false)
    const refusedAfterApply = hashTree(refused.project)

    const refusedRollbackRun = runScript(refused, "scripts/activation-rollback.mjs", [
      "--project", refused.project, "--skills", refused.skills, "--skills-index", refused.index,
      "--created-at", ROLLBACK_FIXED, "--json",
    ])
    assert.equal(refusedRollbackRun.status, steps.refusedRollback.exit)
    assert.equal(refusedRollbackRun.stderr, steps.refusedRollback.stderr)
    const refusedRollback = JSON.parse(refusedRollbackRun.stdout)
    assert.equal(refusedRollback.status, "refused")
    assertJsonSame(
      normalizedJson(refusedRollback, refused.base),
      steps.refusedRollback.normalized,
      "CLI refused rollback",
    )
    const refusedAfterRollback = hashTree(refused.project)
    assert.deepEqual(refusedAfterRollback, refusedAfterApply, "refused rollback must not write")

    // Plan and doctor must not take or alter a held lock fixture.
    const lockFx = materialize(join(base, "lock"))
    const lockDir = join(lockFx.project, ".peritia", "activation", "lock")
    mkdirSync(lockDir, { recursive: true })
    const ownerText = `${JSON.stringify(
      activation.buildActivationLockOwner({
        pid: process.pid,
        ownerToken: "characterization-live-lock",
        nonce: "characterization-live-nonce",
        createdAt: FIXED,
        seenAt: FIXED,
        host: hostname(),
      }),
      null,
      2,
    )}\n`
    writeFileSync(join(lockDir, "owner.json"), ownerText)
    const lockBefore = hashTree(lockFx.project)
    const lockPlanRun = runScript(lockFx, "scripts/capability-profile.mjs", [
      "--project", lockFx.project, "--skills", lockFx.skills,
      "--skills-index", lockFx.index, "--json",
    ])
    assert.equal(lockPlanRun.status, 0)
    assert.equal(lockPlanRun.stderr, "")
    const lockAfterPlan = hashTree(lockFx.project)
    assert.deepEqual(lockAfterPlan, lockBefore, "plan must not touch held lock")
    const lockDoctorRun = runScript(lockFx, "scripts/project-doctor.mjs", [
      "--project", lockFx.project, "--skills", lockFx.skills,
      "--skills-index", lockFx.index, "--json",
    ])
    assert.equal(lockDoctorRun.status, 0)
    assert.equal(lockDoctorRun.stderr, "")
    const lockAfterDoctor = hashTree(lockFx.project)
    assert.deepEqual(lockAfterDoctor, lockBefore, "doctor must not touch held lock")
    assert.equal(readFileSync(join(lockDir, "owner.json"), "utf8"), ownerText)

    const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b)
    const actualReadOnly = {
      planFreshUnchanged: eq(beforePlan, afterPlan),
      doctorFreshUnchanged: eq(afterPlan, afterDoctorFresh),
      doctorAppliedUnchanged: eq(appliedTree, afterDoctorApplied),
      repeatApplyUnchanged:
        eq(appliedTree, repeatTree) && eq(applyArtifacts, repeatArtifacts) && eq(applyShape, repeatShape),
      rollbackChangedTargetsAndState: !eq(applyArtifacts, rollbackArtifacts) && !eq(applyShape, rollbackShape),
      repeatRollbackUnchanged:
        eq(rolledBackTree, afterRepeatRollback)
        && eq(rollbackArtifacts, repeatRollbackArtifacts)
        && eq(rollbackShape, repeatRollbackShape),
      refusedApplyUnchanged: eq(refusedBefore, refusedAfterApply),
      refusedRollbackUnchanged: eq(refusedAfterApply, refusedAfterRollback),
      planWithLockUnchanged: eq(lockBefore, lockAfterPlan),
      doctorWithLockUnchanged: eq(lockBefore, lockAfterDoctor),
    }
    assertJsonSame(actualReadOnly, readOnly, "read-only checks")
  })
})

// --- public-hook fault, durability and lock characterization ----------------

test("public hook durability, compensation and live-lock refusals match frozen snapshots", async () => {
  await withTemp("activation-char-fault-", async (faultRoot) => {
    const snapshots = fixture.snapshots.fault
    const makeProject = (name) => materialize(join(faultRoot, name))
    const optionsFor = (fx) => {
      const observation = activationIo.readActivationObservation({
        project: fx.project,
        profile: join(fx.project, ".peritia", "profile.json"),
        skills: fx.skills,
        skillsIndex: fx.index,
      })
      const resolution = resolveCapabilityProfile(observation.facts)
      return {
        project: fx.project,
        profile: join(fx.project, ".peritia", "profile.json"),
        skills: fx.skills,
        skillsIndex: fx.index,
        planDigest: resolution.digest,
        yes: true,
        createdAt: FIXED,
      }
    }

    // 1. real acquired lock refuses a concurrent apply with zero changes
    const lockFx = makeProject("lock-busy")
    const acquired = activationIo.acquireActivationLock({ project: lockFx.project })
    assert.equal(acquired.ok, true)
    const lockBefore = hashTree(lockFx.project)
    const lockBusy = await activationIo.runActivationApply(optionsFor(lockFx))
    assert.equal(lockBusy.status, "refused")
    assert.equal(lockBusy.ok, false)
    assert.equal(lockBusy.diagnostics.some((item) => item.code === "lock-busy"), true)
    assertJsonSame(
      normalizedJson(lockBusy, faultRoot),
      snapshots.lockBusy.normalized,
      "lock-busy refusal",
    )
    assert.deepEqual(hashTree(lockFx.project), lockBefore, "lock-busy refusal must not write")
    assert.equal(snapshots.lockBusy.unchanged, true)
    const released = activationIo.releaseActivationLock(acquired.lock)
    assert.equal(released.released, true)

    // 2. ENOSPC on the first journal write fails closed before mutation
    const enospcFx = makeProject("enospc")
    const enospc = await activationIo.runActivationApply(optionsFor(enospcFx), {
      hooks: {
        beforeWrite: ({ kind, path }) => {
          if (kind === "journal" && path === activation.ACTIVATION_JOURNAL_PATH) {
            const error = new Error("injected ENOSPC while writing journal")
            error.code = "ENOSPC"
            throw error
          }
        },
      },
    })
    assert.equal(enospc.status, "failed")
    assert.equal(enospc.recovery?.outcome, "verified")
    assert.deepEqual(enospc.recovery?.affectedTargets, [])
    assertJsonSame(
      normalizedJson(enospc, faultRoot),
      snapshots.enospcBeforeMutation.normalized,
      "ENOSPC refusal",
    )
    assertJsonSame(
      readNormalizedArtifacts(enospcFx.project, faultRoot),
      snapshots.enospcBeforeMutation.artifacts,
      "ENOSPC artifacts",
    )
    assertJsonSame(
      fixtureShape(enospcFx.project, faultRoot),
      snapshots.enospcBeforeMutation.filesystem,
      "ENOSPC filesystem",
    )
    assert.equal(existsSync(join(enospcFx.project, ".opencode")), false)
    assert.equal(existsSync(join(enospcFx.project, ".peritia", "activation", "backup.json")), false)
    assert.equal(existsSync(join(enospcFx.project, ".peritia", "activation", "journal.json")), false)

    // 3. interruption after operation 1 compensates and observes verified recovery
    const midFx = makeProject("mid-fault")
    const mid = await activationIo.runActivationApply(optionsFor(midFx), {
      hooks: {
        afterOperation: ({ index }) => {
          if (index === 1) throw new Error("injected interruption after operation 1")
        },
      },
    })
    assert.equal(mid.status, "failed")
    assert.equal(mid.recovery?.outcome, "verified")
    assert.deepEqual(mid.recovery?.affectedTargets, [])
    assertJsonSame(
      normalizedJson(mid, faultRoot),
      snapshots.midApplyAfterOperation1.normalized,
      "mid-apply interruption result",
    )
    const midArtifacts = readNormalizedArtifacts(midFx.project, faultRoot)
    assertJsonSame(midArtifacts, snapshots.midApplyAfterOperation1.artifacts, "mid-apply artifacts")
    assert.equal(midArtifacts.receipt.status, "failed")
    assert.equal(midArtifacts.receipt.recovery.outcome, "verified")
    assert.equal(midArtifacts.journal.phase, "failed")
    assertJsonSame(
      fixtureShape(midFx.project, faultRoot),
      snapshots.midApplyAfterOperation1.filesystem,
      "mid-apply filesystem",
    )
    const midShape = fixtureShape(midFx.project, faultRoot)
    assert.equal(midShape.some(([name, kind]) => kind === "symlink" && name.startsWith(".opencode/skills/")), false)
  })
})
