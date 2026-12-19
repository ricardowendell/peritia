// evidence-store-io.test.mjs — temp-fixture tests for the thin project-local
// evidence store effect adapter, producer/consumer opt-in wiring and one
// implementation-to-review journey (SPEC-0190).
//
// Model-free. Every fixture lives under an isolated OS temp directory with an
// isolated HOME for spawned children and is removed in a finally block. No
// test writes the real repository, its .peritia state or global host state.

import { test } from "node:test"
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
  realpathSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs"
import * as nodeFs from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import {
  MAX_LIST_ENTRIES_LIMIT,
  TEMP_FILE_PREFIX,
  validateDigestValue,
} from "../../src/capabilities/evidence/store.ts"
import {
  applyCleanupPlan,
  applyGitignorePlan,
  applyMigrationPlan,
  defaultReviewRunId,
  exactBytesDigest,
  getRecord,
  listOrphans,
  listRecords,
  listRuns,
  loadStoredReviewPacket,
  observeProjectRoot,
  planCleanup,
  planGitignore,
  planLegacyMigration,
  publishReviewPacket,
  putRecord,
  resolveRecord,
  serializeStoreJson,
} from "./evidence-store-io.mjs"
import { collectReviewPacket } from "./review-collector.mjs"
import { digestOf, findingsDigest, validatePacket } from "./review-gate.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(HERE, "../..")
const STORE_IO_SOURCE = join(REPO, "scripts", "lib", "evidence-store-io.mjs")
const STORE_IO_URL = pathToFileURL(STORE_IO_SOURCE).href
const PACKET_SCRIPT = join(REPO, "scripts", "review-packet.mjs")
const GATE_SCRIPT = join(REPO, "scripts", "check-review-gate.mjs")
const CREATED = "2026-12-19T00:00:00.000Z"

function makeTempRoot(label = "peritia-store-io-") {
  return realpathSync(mkdtempSync(join(realpathSync(tmpdir()), label)))
}

function isolatedEnv(home) {
  mkdirSync(home, { recursive: true })
  return {
    ...process.env,
    HOME: home,
    XDG_CONFIG_HOME: join(home, ".config"),
    XDG_DATA_HOME: join(home, ".local", "share"),
    XDG_CACHE_HOME: join(home, ".cache"),
    TMPDIR: home,
    NO_COLOR: "1",
  }
}

function git(dir, args) {
  const result = spawnSync("git", args, { cwd: dir, encoding: "utf8" })
  assert.equal(result.status, 0, `git ${args.join(" ")}: ${result.stderr || result.stdout}`)
  return result.stdout.trim()
}

function initGit(dir, branch = "main") {
  git(dir, ["init", "-q", "-b", branch])
  git(dir, ["config", "user.email", "test@example.invalid"])
  git(dir, ["config", "user.name", "Test"])
}

function writeProjectFile(root, rel, content) {
  const file = join(root, rel)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, content)
  return file
}

function makePacketRepo(root, { gitRepo = true } = {}) {
  mkdirSync(join(root, "src"), { recursive: true })
  mkdirSync(join(root, "docs", "specs"), { recursive: true })
  mkdirSync(join(root, ".peritia"), { recursive: true })
  writeFileSync(join(root, ".peritia", "profile.json"), '{"version":1}\n')
  writeProjectFile(
    root,
    "docs/specs/SPEC-9001-demo.md",
    "---\nid: SPEC-9001\nfiles:\n  - src/\n---\n\n# Demo\n\n## Acceptance Criteria\n\n1. First criterion\n   continued.\n2. Second criterion\n",
  )
  writeProjectFile(root, "src/a.js", "export const a = 1\n")
  let base = null
  let head = null
  if (gitRepo) {
    initGit(root)
    git(root, ["add", "-A"])
    git(root, ["commit", "-q", "-m", "base"])
    base = git(root, ["rev-parse", "HEAD"])
    writeProjectFile(root, "src/a.js", "export const a = 2\n")
    git(root, ["add", "-A"])
    git(root, ["commit", "-q", "-m", "head"])
    head = git(root, ["rev-parse", "HEAD"])
  }
  const checks = [
    {
      id: "lint",
      command: process.execPath,
      args: ["-e", "process.exit(0)"],
      required: true,
      effect_class: "read_only",
    },
  ]
  return { root, base, head, specPath: "docs/specs/SPEC-9001-demo.md", checks }
}

function collectFixturePacket(fixture) {
  return collectReviewPacket({
    repoRoot: fixture.root,
    base: fixture.base,
    head: fixture.head,
    specPath: fixture.specPath,
    checks: fixture.checks,
    trustedProducers: ["review-collector@1.0.0"],
    createdAt: CREATED,
    id: "review-store-test-001",
  })
}

function snapshotTree(root, { skipGit = false } = {}) {
  const entries = []
  const walk = (current, rel) => {
    for (const name of readdirSync(current).sort()) {
      if (skipGit && name === ".git") continue
      const abs = join(current, name)
      const nextRel = rel ? `${rel}/${name}` : name
      const stat = lstatSync(abs)
      if (stat.isSymbolicLink()) {
        entries.push([nextRel, "symlink"])
      } else if (stat.isDirectory()) {
        entries.push([nextRel, "dir"])
        walk(abs, nextRel)
      } else {
        entries.push([nextRel, "file", readFileSync(abs, "utf8")])
      }
    }
  }
  walk(root, "")
  return entries
}

function errorWithCode(code, message = code) {
  const error = new Error(message)
  error.code = code
  return error
}

test("root observation covers nested cwd, explicit, non-Git, worktree, nested repo, submodule, whitespace and no global fallback", () => {
  const temp = makeTempRoot()
  try {
    const repo = join(temp, "project with  spaces ")
    const nested = join(repo, "src", "nested")
    mkdirSync(nested, { recursive: true })
    initGit(repo)
    writeProjectFile(repo, "src/a.txt", "a\n")
    git(repo, ["add", "-A"])
    git(repo, ["commit", "-q", "-m", "base"])

    const nestedResult = observeProjectRoot({ cwd: nested })
    assert.equal(nestedResult.ok, true, JSON.stringify(nestedResult))
    assert.equal(nestedResult.root, repo)
    assert.equal(nestedResult.source, "git-top-level")
    assert.equal(nestedResult.isolation, "git-project")

    const explicitNonGit = join(temp, "explicit  non git ")
    mkdirSync(explicitNonGit, { recursive: true })
    const explicitResult = observeProjectRoot({
      explicitProject: explicitNonGit,
      cwd: repo,
    })
    assert.equal(explicitResult.ok, true)
    assert.equal(explicitResult.root, explicitNonGit)
    assert.equal(explicitResult.source, "explicit-project")
    assert.equal(explicitResult.root.endsWith(" "), true)
    assert.equal(explicitResult.root.includes("  "), true)

    const nonGit = join(temp, "plain non-git")
    mkdirSync(join(nonGit, "inner"), { recursive: true })
    const nonGitResult = observeProjectRoot({ cwd: join(nonGit, "inner") })
    assert.equal(nonGitResult.ok, true)
    assert.equal(nonGitResult.root, realpathSync(join(nonGit, "inner")))
    assert.equal(nonGitResult.isolation, "non-git")

    const worktree = join(temp, "worktree with space")
    git(repo, ["worktree", "add", "-q", "-b", "feature-branch", worktree])
    mkdirSync(join(worktree, "src", "nested"), { recursive: true })
    const worktreeResult = observeProjectRoot({ cwd: join(worktree, "src", "nested") })
    assert.equal(worktreeResult.ok, true, JSON.stringify(worktreeResult))
    assert.equal(worktreeResult.root, worktree)
    assert.equal(worktreeResult.isolation, "linked-worktree")

    const outer = join(temp, "outer")
    const inner = join(outer, "vendor", "nested")
    mkdirSync(inner, { recursive: true })
    initGit(outer)
    writeProjectFile(outer, "README.md", "outer\n")
    git(outer, ["add", "-A"])
    git(outer, ["commit", "-q", "-m", "outer"])
    initGit(inner)
    writeProjectFile(inner, "inner.txt", "inner\n")
    git(inner, ["add", "-A"])
    git(inner, ["commit", "-q", "-m", "inner"])
    const nestedRepoResult = observeProjectRoot({ cwd: inner })
    assert.equal(nestedRepoResult.ok, true, JSON.stringify(nestedRepoResult))
    assert.equal(nestedRepoResult.root, inner)
    assert.equal(nestedRepoResult.isolation, "nested-repository")

    const subOuter = join(temp, "sub-outer")
    const subSource = join(temp, "sub-source")
    mkdirSync(subOuter, { recursive: true })
    mkdirSync(subSource, { recursive: true })
    initGit(subSource)
    writeProjectFile(subSource, "dep.txt", "dep\n")
    git(subSource, ["add", "-A"])
    git(subSource, ["commit", "-q", "-m", "dep"])
    initGit(subOuter)
    writeProjectFile(subOuter, "README.md", "outer\n")
    git(subOuter, ["add", "-A"])
    git(subOuter, ["commit", "-q", "-m", "outer"])
    git(subOuter, ["-c", "protocol.file.allow=always", "submodule", "add", "-q", subSource, "modules/dep"])
    const submoduleDir = join(subOuter, "modules", "dep")
    const submoduleResult = observeProjectRoot({ cwd: submoduleDir })
    assert.equal(submoduleResult.ok, true, JSON.stringify(submoduleResult))
    assert.equal(submoduleResult.root, realpathSync(submoduleDir))
    assert.equal(submoduleResult.isolation, "submodule")

    const missing = observeProjectRoot({ cwd: join(temp, "does-not-exist") })
    assert.equal(missing.ok, false)
    assert.equal(missing.reason, "project-root-unavailable")
    assert.equal(observeProjectRoot({}).reason, "project-root-unavailable")
    assert.equal(observeProjectRoot({ explicitProject: "" }).reason, "root-invalid")
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})

test("missing store is read-only with no implicit init and gitignore planning writes nothing", () => {
  const temp = makeTempRoot()
  try {
    const home = join(temp, "home")
    const project = join(temp, "project")
    mkdirSync(project, { recursive: true })
    writeFileSync(join(project, "README.md"), "project\n")
    const env = isolatedEnv(home)

    const runs = listRuns({ project })
    assert.equal(runs.ok, true)
    assert.equal(runs.storePresent, false)
    assert.deepEqual(runs.entries, [])
    const records = listRecords({ project, runId: "run-1", kind: "artifact" })
    assert.equal(records.ok, true)
    assert.equal(records.storePresent, false)
    const missing = getRecord({ project, kind: "artifact", runId: "run-1", ref: "packet.json" })
    assert.equal(missing.ok, false)
    assert.equal(missing.reason, "missing")
    const cleanup = planCleanup({ project })
    assert.equal(cleanup.ok, true)
    assert.equal(cleanup.dryRun, true)
    assert.equal(cleanup.storePresent, false)
    assert.deepEqual(cleanup.candidates, [])
    assert.equal(existsSync(join(project, ".peritia")), false)

    const plan = planGitignore({ project })
    assert.equal(plan.ok, true)
    assert.equal(plan.dryRun, true)
    assert.equal(plan.changed, true)
    assert.equal(existsSync(join(project, ".gitignore")), false)
    const refused = applyGitignorePlan({ project, plan, approved: false })
    assert.equal(refused.ok, false)
    assert.equal(refused.reason, "approval-required")
    assert.equal(existsSync(join(project, ".gitignore")), false)
    const applied = applyGitignorePlan({ project, plan, approved: true })
    assert.equal(applied.ok, true)
    assert.equal(applied.wrote, true)
    assert.equal(readFileSync(join(project, ".gitignore"), "utf8"), plan.text)
    const again = planGitignore({ project })
    assert.equal(again.ok, true)
    assert.equal(again.changed, false)
    const noop = applyGitignorePlan({ project, plan: again, approved: true })
    assert.equal(noop.ok, true)
    assert.equal(noop.wrote, false)
    assert.equal(existsSync(join(project, ".peritia")), false)

    // No process-global fallback: a missing explicit project refuses.
    const missingProject = putRecord({
      project: join(temp, "missing-project"),
      kind: "artifact",
      runId: "run-1",
      ref: "a.json",
      value: { a: 1 },
      cwd: project,
    })
    assert.equal(missingProject.ok, false)
    assert.equal(missingProject.marker, "invalid-project")
    assert.equal(existsSync(join(env.HOME, ".peritia")), false)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})

test("put/get/list/resolve keep digests distinct, idempotent identical content and refuse conflict/unmanaged/unsafe paths", () => {
  const temp = makeTempRoot()
  try {
    const project = join(temp, "project")
    mkdirSync(project, { recursive: true })
    const value = { b: 1, a: 2 }
    const first = putRecord({
      project,
      kind: "artifact",
      runId: "run-1",
      ref: "record.json",
      value,
    })
    assert.equal(first.ok, true, JSON.stringify(first))
    assert.equal(first.status, "created")
    assert.equal(first.wrote, true)
    const exact = exactBytesDigest(Buffer.from(serializeStoreJson(value), "utf8"))
    assert.equal(first.exactByteDigest, exact)
    assert.equal(first.canonicalJsonDigest, digestOf(value))
    assert.notEqual(first.exactByteDigest, first.canonicalJsonDigest)
    assert.equal(validateDigestValue(first.exactByteDigest).ok, true)

    const got = getRecord({ project, kind: "artifact", runId: "run-1", ref: "record.json" })
    assert.equal(got.ok, true)
    assert.deepEqual(got.value, value)
    assert.equal(got.exactByteDigest, first.exactByteDigest)
    assert.equal(got.canonicalJsonDigest, first.canonicalJsonDigest)
    const resolvedString = resolveRecord({ project, reference: "run-1/record.json" })
    assert.equal(resolvedString.ok, true)
    assert.deepEqual(resolvedString.value, value)
    const resolvedStructured = resolveRecord({
      project,
      reference: { kind: "artifact", runId: "run-1", ref: "record.json" },
    })
    assert.equal(resolvedStructured.ok, true)

    const second = putRecord({
      project,
      kind: "artifact",
      runId: "run-1",
      ref: "record.json",
      value,
    })
    assert.equal(second.ok, true)
    assert.equal(second.status, "idempotent")
    assert.equal(second.wrote, false)
    const conflict = putRecord({
      project,
      kind: "artifact",
      runId: "run-1",
      ref: "record.json",
      value: { a: 2, b: 9 },
    })
    assert.equal(conflict.ok, false)
    assert.equal(conflict.reason, "content-conflict")
    assert.equal(conflict.marker, "conflict")
    const after = getRecord({ project, kind: "artifact", runId: "run-1", ref: "record.json" })
    assert.deepEqual(after.value, value)

    // Same canonical JSON with different exact bytes is a conflict, not equal.
    const compactTarget = join(project, ".peritia/evidence/runs/run-2/artifacts/compact.json")
    mkdirSync(dirname(compactTarget), { recursive: true })
    writeFileSync(compactTarget, JSON.stringify(value))
    const formattedConflict = putRecord({
      project,
      kind: "artifact",
      runId: "run-2",
      ref: "compact.json",
      value,
    })
    assert.equal(formattedConflict.ok, false)
    assert.equal(formattedConflict.reason, "content-conflict")

    const listed = listRecords({ project, runId: "run-1", kind: "artifact" })
    assert.equal(listed.ok, true)
    assert.deepEqual(listed.entries.map((entry) => entry.name), ["record.json"])

    for (const [input, reason] of [
      [{ kind: "artifact", runId: "../escape", ref: "x.json" }, "invalid-path"],
      [{ kind: "artifact", runId: "run-1", ref: "/abs.json" }, "invalid-path"],
      [{ kind: "artifact", runId: "run-1", ref: "../escape.json" }, "invalid-path"],
      [{ kind: "artifact", runId: "run-1", ref: ".git/config" }, "invalid-path"],
      [{ kind: "manifest", runId: "run-1", ref: "extra" }, "invalid-input"],
      [{ kind: "index", runId: "run-1", ref: "x" }, "invalid-input"],
    ]) {
      const result = putRecord({ project, value: {}, ...input })
      assert.equal(result.ok, false, JSON.stringify(input))
      assert.equal(result.reason, reason, JSON.stringify(input))
    }

    // A directory/other/unmanaged target is never clobbered.
    const directoryTarget = join(project, ".peritia/evidence/runs/run-3/artifacts/dir.json")
    mkdirSync(directoryTarget, { recursive: true })
    const dirConflict = putRecord({
      project,
      kind: "artifact",
      runId: "run-3",
      ref: "dir.json",
      value: { a: 1 },
    })
    assert.equal(dirConflict.ok, false)
    assert.equal(dirConflict.reason, "directory-target")
    assert.equal(lstatSync(directoryTarget).isDirectory(), true)

    // Symlinked store directory escapes outside project and is refused.
    const outside = join(temp, "outside")
    mkdirSync(outside, { recursive: true })
    const escapedProject = join(temp, "escaped-project")
    mkdirSync(join(escapedProject, ".peritia", "evidence", "runs", "run-x", "artifacts"), { recursive: true })
    const outsideLink = join(escapedProject, ".peritia", "evidence", "runs", "run-x", "artifacts", "link.json")
    symlinkSync(join(outside, "victim.json"), outsideLink)
    const symlinkPut = putRecord({
      project: escapedProject,
      kind: "artifact",
      runId: "run-x",
      ref: "link.json",
      value: { a: 1 },
    })
    assert.equal(symlinkPut.ok, false)
    assert.equal(symlinkPut.reason, "unsafe-path")
    assert.equal(existsSync(join(outside, "victim.json")), false)
    const symlinkGet = getRecord({
      project: escapedProject,
      kind: "artifact",
      runId: "run-x",
      ref: "link.json",
    })
    assert.equal(symlinkGet.ok, false)
    assert.equal(symlinkGet.reason, "unsafe-path")

    const storeSymlinkProject = join(temp, "store-symlink-project")
    mkdirSync(storeSymlinkProject, { recursive: true })
    mkdirSync(join(outside, "store"), { recursive: true })
    symlinkSync(join(outside, "store"), join(storeSymlinkProject, ".peritia"))
    const storeSymlink = putRecord({
      project: storeSymlinkProject,
      kind: "artifact",
      runId: "run-1",
      ref: "a.json",
      value: { a: 1 },
    })
    assert.equal(storeSymlink.ok, false)
    assert.equal(storeSymlink.reason, "unsafe-path")
    assert.equal(existsSync(join(outside, "store", "evidence")), false)

    // Invalid lineage is refused on put and read.
    const badLineage = putRecord({
      project,
      kind: "receipt",
      runId: "run-1",
      ref: "bad.json",
      value: {
        schema_version: "1.0.0",
        evidence_basis: "derived_grading",
        derived_from: null,
      },
    })
    assert.equal(badLineage.ok, false)
    assert.equal(badLineage.reason, "invalid-lineage")
    const manualReceipt = join(project, ".peritia/evidence/runs/run-1/receipts/manual-bad.json")
    mkdirSync(dirname(manualReceipt), { recursive: true })
    writeFileSync(
      manualReceipt,
      serializeStoreJson({
        schema_version: "1.0.0",
        evidence_basis: "derived_grading",
        derived_from: null,
      }),
    )
    const readBadLineage = getRecord({
      project,
      kind: "receipt",
      runId: "run-1",
      ref: "manual-bad.json",
    })
    assert.equal(readBadLineage.ok, false)
    assert.equal(readBadLineage.reason, "invalid-lineage")
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})

test("bounded reads/list and oversized records return explicit size/truncation errors", () => {
  const temp = makeTempRoot()
  try {
    const project = join(temp, "project")
    mkdirSync(project, { recursive: true })
    const ok = putRecord({
      project,
      kind: "artifact",
      runId: "run-1",
      ref: "a.json",
      value: { value: "x".repeat(40) },
    })
    assert.equal(ok.ok, true)
    const small = getRecord({
      project,
      kind: "artifact",
      runId: "run-1",
      ref: "a.json",
      maxBytes: 8,
    })
    assert.equal(small.ok, false)
    assert.equal(small.reason, "size-exceeded")
    assert.equal(small.marker, "size-exceeded")
    const writeTooLarge = putRecord({
      project,
      kind: "artifact",
      runId: "run-1",
      ref: "big.json",
      value: { value: "x".repeat(200) },
      maxBytes: 20,
    })
    assert.equal(writeTooLarge.ok, false)
    assert.equal(writeTooLarge.reason, "size-exceeded")
    const bigPath = join(project, ".peritia/evidence/runs/run-1/artifacts/big.json")
    assert.equal(existsSync(bigPath), false)
    // Manually oversized artifact is refused before content allocation.
    mkdirSync(dirname(bigPath), { recursive: true })
    writeFileSync(bigPath, "{\"blob\":\"" + "y".repeat(500) + "\"}")
    const readBig = getRecord({ project, kind: "artifact", runId: "run-1", ref: "big.json", maxBytes: 50 })
    assert.equal(readBig.ok, false)
    assert.equal(readBig.reason, "size-exceeded")

    putRecord({ project, kind: "artifact", runId: "run-1", ref: "b.json", value: { n: 2 } })
    const limited = listRecords({ project, runId: "run-1", kind: "artifact", limit: 1 })
    assert.equal(limited.ok, false)
    assert.equal(limited.reason, "list-limit-exceeded")
    assert.equal(limited.truncated, true)
    assert.equal(limited.limit, 1)
    const all = listRecords({ project, runId: "run-1", kind: "artifact", limit: 10 })
    assert.equal(all.ok, true)
    assert.deepEqual(all.entries.map((entry) => entry.name), ["a.json", "b.json", "big.json"])

    putRecord({
      project,
      kind: "manifest",
      runId: "run-1",
      value: {
        layout_version: "1.0.0",
        kind: "review-packet",
        run_id: "run-1",
        status: "completed",
        collection_status: "complete",
        created_at: CREATED,
        policy_digest: ok.canonicalJsonDigest,
        subject_reviewed_digest: ok.canonicalJsonDigest,
        packet: {
          ref: "a.json",
          exact_byte_digest: ok.exactByteDigest,
          canonical_json_digest: ok.canonicalJsonDigest,
        },
        receipts: [],
      },
    })
    const runsLimited = listRuns({ project, limit: 1 })
    assert.equal(runsLimited.ok, true)
    // The single visited name is run-1, so limit 1 fits; adding run-2 exceeds.
    putRecord({ project, kind: "artifact", runId: "run-2", ref: "x.json", value: { n: 1 } })
    const runsOver = listRuns({ project, limit: 1 })
    assert.equal(runsOver.ok, false)
    assert.equal(runsOver.reason, "list-limit-exceeded")
    assert.equal(runsOver.truncated, true)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})

test("missing, corrupt, truncated, incomplete, unsupported and invalid records are explicit outcomes", () => {
  const temp = makeTempRoot()
  try {
    const project = join(temp, "project")
    mkdirSync(project, { recursive: true })
    const put = putRecord({ project, kind: "artifact", runId: "run-1", ref: "a.json", value: { a: 1 } })
    assert.equal(put.ok, true)

    const artifactPath = join(project, put.path)
    writeFileSync(artifactPath, "{ truncated")
    const corrupt = getRecord({ project, kind: "artifact", runId: "run-1", ref: "a.json" })
    assert.equal(corrupt.ok, false)
    assert.equal(corrupt.reason, "corrupt")

    const manifestPath = join(project, ".peritia/evidence/runs/run-1/manifest.json")
    writeFileSync(manifestPath, "{")
    const corruptManifest = getRecord({ project, kind: "manifest", runId: "run-1" })
    assert.equal(corruptManifest.ok, false)
    assert.equal(corruptManifest.reason, "corrupt")

    const baseManifest = {
      layout_version: "1.0.0",
      kind: "review-packet",
      run_id: "run-1",
      status: "completed",
      collection_status: "complete",
      created_at: CREATED,
      policy_digest: put.canonicalJsonDigest,
      subject_reviewed_digest: put.canonicalJsonDigest,
      packet: {
        ref: "a.json",
        exact_byte_digest: put.exactByteDigest,
        canonical_json_digest: put.canonicalJsonDigest,
      },
      receipts: [],
    }
    writeFileSync(manifestPath, serializeStoreJson({ ...baseManifest, layout_version: "2.0.0" }))
    const unsupported = getRecord({ project, kind: "manifest", runId: "run-1" })
    assert.equal(unsupported.ok, false)
    assert.equal(unsupported.reason, "unsupported-version")
    assert.equal(unsupported.marker, "unsupported-layout-version")

    writeFileSync(
      manifestPath,
      serializeStoreJson({ ...baseManifest, status: "running", collection_status: "incomplete" }),
    )
    const incomplete = getRecord({ project, kind: "manifest", runId: "run-1" })
    assert.equal(incomplete.ok, false)
    assert.equal(incomplete.reason, "incomplete-run")
    assert.equal(incomplete.marker, "incomplete")

    writeFileSync(manifestPath, serializeStoreJson({ ...baseManifest, run_id: "other-run" }))
    const lineage = getRecord({ project, kind: "manifest", runId: "run-1" })
    assert.equal(lineage.ok, false)
    assert.equal(lineage.reason, "invalid-lineage")

    unlinkSync(manifestPath)
    const runEntry = listRuns({ project })
    assert.equal(runEntry.ok, true)
    assert.equal(runEntry.entries[0].status, "incomplete-run")
    const missingManifest = getRecord({ project, kind: "manifest", runId: "run-1" })
    assert.equal(missingManifest.ok, false)
    assert.equal(missingManifest.reason, "missing")

    // Unsupported receipt schema version is explicit.
    const receiptPath = join(project, ".peritia/evidence/runs/run-1/receipts/r.json")
    mkdirSync(dirname(receiptPath), { recursive: true })
    writeFileSync(receiptPath, serializeStoreJson({ schema_version: "2.0.0", id: "r" }))
    const unsupportedReceipt = getRecord({
      project,
      kind: "receipt",
      runId: "run-1",
      ref: "r.json",
    })
    assert.equal(unsupportedReceipt.ok, false)
    assert.equal(unsupportedReceipt.reason, "unsupported-version")
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})

test("permissions, ENOSPC, read-only, partial writes and durability failures fail closed", () => {
  const temp = makeTempRoot()
  try {
    const project = join(temp, "project")
    mkdirSync(project, { recursive: true })
    // Precreate store parents with a normal record so later injected failures
    // exercise publication rather than directory creation.
    const seed = putRecord({ project, kind: "artifact", runId: "run-1", ref: "seed.json", value: { seed: true } })
    assert.equal(seed.ok, true)
    const artifactsDir = join(project, ".peritia/evidence/runs/run-1/artifacts")

    const noSpace = putRecord({
      project,
      kind: "artifact",
      runId: "run-1",
      ref: "enospc.json",
      value: { a: 1 },
      effects: {
        write: () => {
          throw errorWithCode("ENOSPC", "no space left on device")
        },
      },
    })
    assert.equal(noSpace.ok, false)
    assert.equal(noSpace.reason, "no-space")
    assert.equal(existsSync(join(artifactsDir, "enospc.json")), false)
    assert.deepEqual(readdirSync(artifactsDir).filter((name) => name.startsWith(TEMP_FILE_PREFIX)), [])

    const readOnly = putRecord({
      project,
      kind: "artifact",
      runId: "run-1",
      ref: "rofs.json",
      value: { a: 1 },
      effects: {
        open: () => {
          throw errorWithCode("EROFS", "read-only file system")
        },
      },
    })
    assert.equal(readOnly.ok, false)
    assert.equal(readOnly.reason, "read-only-filesystem")
    assert.equal(existsSync(join(artifactsDir, "rofs.json")), false)

    const fileFsyncUnsupported = putRecord({
      project,
      kind: "artifact",
      runId: "run-1",
      ref: "fsync.json",
      value: { a: 1 },
      effects: {
        fsync: () => {
          throw errorWithCode("EINVAL", "fsync unsupported")
        },
      },
    })
    assert.equal(fileFsyncUnsupported.ok, false)
    assert.equal(fileFsyncUnsupported.reason, "durability-unsupported")
    assert.equal(existsSync(join(artifactsDir, "fsync.json")), false)
    assert.deepEqual(readdirSync(artifactsDir).filter((name) => name.startsWith(TEMP_FILE_PREFIX)), [])

    // Parent-directory fsync failure after link must remove the published target.
    const fdPaths = new Map()
    const parentOnlyEffects = {
      open: (path, flags, mode) => {
        const fd = nodeFs.openSync(path, flags, mode)
        fdPaths.set(fd, path)
        return fd
      },
      close: (fd) => {
        fdPaths.delete(fd)
        nodeFs.closeSync(fd)
      },
      fsync: (fd) => {
        const path = fdPaths.get(fd)
        if (path === artifactsDir || path === join(project, ".peritia/evidence/runs/run-1")) {
          throw errorWithCode("EINVAL", "directory fsync unsupported")
        }
        nodeFs.fsyncSync(fd)
      },
    }
    const parentFsyncFails = putRecord({
      project,
      kind: "artifact",
      runId: "run-1",
      ref: "parent-fsync.json",
      value: { a: 1 },
      effects: parentOnlyEffects,
    })
    assert.equal(parentFsyncFails.ok, false)
    assert.equal(parentFsyncFails.reason, "durability-unsupported")
    assert.equal(parentFsyncFails.wrote, false)
    assert.equal(parentFsyncFails.changed, false)
    assert.equal(parentFsyncFails.rollback, "restored")
    assert.equal(existsSync(join(artifactsDir, "parent-fsync.json")), false)
    assert.deepEqual(readdirSync(artifactsDir).filter((name) => name.startsWith(TEMP_FILE_PREFIX)), [])

    // A failed rollback after parent-fsync failure is reported truthfully.
    const rollbackPath = join(artifactsDir, "rollback-remain.json")
    const rollbackEffects = {
      ...parentOnlyEffects,
      unlink: (path) => {
        if (path === rollbackPath) throw errorWithCode("EACCES", "cannot remove target")
        nodeFs.unlinkSync(path)
      },
    }
    const rollbackFailed = putRecord({
      project,
      kind: "artifact",
      runId: "run-1",
      ref: "rollback-remain.json",
      value: { a: 1 },
      effects: rollbackEffects,
    })
    assert.equal(rollbackFailed.ok, false)
    assert.equal(rollbackFailed.reason, "durability-unsupported")
    assert.equal(rollbackFailed.wrote, true)
    assert.equal(rollbackFailed.changed, true)
    assert.equal(rollbackFailed.rollback, "failed")
    assert.equal(rollbackFailed.recoveryRequired, true)
    assert.equal(rollbackFailed.state, "recovery-required")
    assert.equal(existsSync(rollbackPath), true)
    assert.deepEqual(
      getRecord({ project, kind: "artifact", runId: "run-1", ref: "rollback-remain.json" }).value,
      { a: 1 },
    )

    // Partial writes are looped to completion.
    let writeCalls = 0
    const partialWrite = putRecord({
      project,
      kind: "artifact",
      runId: "run-1",
      ref: "partial.json",
      value: { a: "content" },
      effects: {
        write: (fd, buffer, offset, length, position) => {
          writeCalls += 1
          return nodeFs.writeSync(fd, buffer, offset, Math.min(2, length), position)
        },
      },
    })
    assert.equal(partialWrite.ok, true, JSON.stringify(partialWrite))
    assert.ok(writeCalls > 1)
    const partialRead = getRecord({ project, kind: "artifact", runId: "run-1", ref: "partial.json" })
    assert.deepEqual(partialRead.value, { a: "content" })

    // Real permission refusal on a read-only directory (skipped only if root).
    const roProject = join(temp, "readonly-project")
    mkdirSync(join(roProject, ".peritia/evidence/runs/run-1/artifacts"), { recursive: true })
    chmodSync(join(roProject, ".peritia/evidence/runs/run-1/artifacts"), 0o555)
    try {
      const denied = putRecord({
        project: roProject,
        kind: "artifact",
        runId: "run-1",
        ref: "denied.json",
        value: { a: 1 },
      })
      if (process.getuid && process.getuid() !== 0) {
        assert.equal(denied.ok, false)
        assert.equal(denied.reason, "permission-denied")
      }
    } finally {
      chmodSync(join(roProject, ".peritia/evidence/runs/run-1/artifacts"), 0o755)
    }
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})

test("concurrent writer processes never clobber immutable publication", async () => {
  const temp = makeTempRoot()
  try {
    const project = join(temp, "project")
    mkdirSync(project, { recursive: true })
    const home = join(temp, "home")
    const env = isolatedEnv(home)
    const worker = join(temp, "worker.mjs")
    writeFileSync(
      worker,
      `import { putRecord } from ${JSON.stringify(STORE_IO_URL)}
const [project, runId, ref, raw] = process.argv.slice(2)
const result = putRecord({ project, kind: "artifact", runId, ref, value: { value: raw } })
process.stdout.write(JSON.stringify({ ok: result.ok, status: result.status ?? null, reason: result.reason ?? null }))
`,
    )
    const runWorker = (ref, value) =>
      new Promise((resolveResult, reject) => {
        const child = spawn(process.execPath, [worker, project, "run-1", ref, value], {
          env,
          stdio: ["ignore", "pipe", "pipe"],
        })
        let stdout = ""
        let stderr = ""
        child.stdout.on("data", (data) => {
          stdout += data
        })
        child.stderr.on("data", (data) => {
          stderr += data
        })
        child.on("error", reject)
        child.on("close", (code) => {
          if (code !== 0) reject(new Error(`worker exit ${code}: ${stderr}`))
          else resolveResult(JSON.parse(stdout))
        })
      })

    const same = await Promise.all(
      Array.from({ length: 5 }, () => runWorker("same.json", "same-content")),
    )
    assert.equal(same.every((result) => result.ok), true, JSON.stringify(same))
    assert.equal(same.filter((result) => result.status === "created").length, 1)
    assert.equal(same.filter((result) => result.status === "idempotent").length, 4)
    const sameRead = getRecord({ project, kind: "artifact", runId: "run-1", ref: "same.json" })
    assert.deepEqual(sameRead.value, { value: "same-content" })

    const values = ["one", "two", "three", "four", "five"]
    const mixed = await Promise.all(values.map((value) => runWorker("race.json", value)))
    assert.equal(mixed.filter((result) => result.ok && result.status === "created").length, 1, JSON.stringify(mixed))
    assert.equal(
      mixed.filter((result) => !result.ok && result.reason === "content-conflict").length,
      4,
      JSON.stringify(mixed),
    )
    const raceRead = getRecord({ project, kind: "artifact", runId: "run-1", ref: "race.json" })
    assert.equal(raceRead.ok, true)
    assert.equal(values.includes(raceRead.value.value), true)
    const artifactsDir = join(project, ".peritia/evidence/runs/run-1/artifacts")
    assert.deepEqual(readdirSync(artifactsDir).filter((name) => name.startsWith(TEMP_FILE_PREFIX)), [])
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})

test("interruption leaves explicit orphan temps/incomplete runs without automatic deletion", () => {
  const temp = makeTempRoot()
  try {
    const project = join(temp, "project")
    mkdirSync(project, { recursive: true })
    const seed = putRecord({ project, kind: "artifact", runId: "run-1", ref: "seed.json", value: { a: 1 } })
    assert.equal(seed.ok, true)
    const artifactsDir = join(project, ".peritia/evidence/runs/run-1/artifacts")
    const orphan = join(artifactsDir, `${TEMP_FILE_PREFIX}dead-orphan`)
    writeFileSync(orphan, "partial")
    // Partial run without manifest.
    const partialReceipt = join(project, ".peritia/evidence/runs/partial-run/receipts/r.json")
    mkdirSync(dirname(partialReceipt), { recursive: true })
    writeFileSync(partialReceipt, serializeStoreJson({ id: "r" }))

    const records = listRecords({ project, runId: "run-1", kind: "artifact" })
    assert.equal(records.ok, true)
    assert.deepEqual(records.orphans.map((entry) => entry.name), [`${TEMP_FILE_PREFIX}dead-orphan`])
    const orphans = listOrphans({ project })
    assert.equal(orphans.ok, true)
    assert.deepEqual(orphans.orphans.map((entry) => entry.path), [
      `.peritia/evidence/runs/run-1/artifacts/${TEMP_FILE_PREFIX}dead-orphan`,
    ])
    // New publication ignores the orphan and does not delete it.
    const afterOrphan = putRecord({ project, kind: "artifact", runId: "run-1", ref: "next.json", value: { a: 2 } })
    assert.equal(afterOrphan.ok, true)
    assert.equal(existsSync(orphan), true)
    const runs = listRuns({ project })
    assert.equal(runs.ok, true)
    const partial = runs.entries.find((entry) => entry.runId === "partial-run")
    assert.equal(partial.status, "incomplete-run")
    const loaderMissing = loadStoredReviewPacket({ project, reference: "partial-run/packet.json" })
    assert.equal(loaderMissing.ok, false)
    assert.equal(loaderMissing.reason, "missing")

    // Cleanup dry-run lists the orphan; approval is required to delete only it.
    const plan = planCleanup({ project })
    assert.equal(plan.ok, true)
    assert.equal(plan.candidates.includes(`.peritia/evidence/runs/run-1/artifacts/${TEMP_FILE_PREFIX}dead-orphan`), true)
    assert.equal(existsSync(orphan), true)
    const refused = applyCleanupPlan({ project, plan, approved: false })
    assert.equal(refused.ok, false)
    assert.equal(refused.reason, "approval-required")
    assert.equal(existsSync(orphan), true)
    const applied = applyCleanupPlan({ project, plan, approved: true })
    assert.equal(applied.ok, true)
    assert.equal(existsSync(orphan), false)
    assert.equal(existsSync(partialReceipt), true, "non-temporary evidence is retained")
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})

test("cleanup protects referenced, pinned, active, legacy and unmanaged entries and revalidates stale plans", () => {
  const temp = makeTempRoot()
  try {
    const project = join(temp, "project")
    mkdirSync(project, { recursive: true })
    const cacheDir = join(project, ".peritia/cache")
    mkdirSync(cacheDir, { recursive: true })
    writeFileSync(join(cacheDir, "free.txt"), "free")
    writeFileSync(join(cacheDir, "referenced.txt"), "ref")
    writeFileSync(join(cacheDir, "pinned.txt"), "pin")
    writeFileSync(join(cacheDir, "active.txt"), "act")
    writeFileSync(join(cacheDir, "legacy.txt"), "leg")
    const outside = join(temp, "outside.txt")
    writeFileSync(outside, "outside")
    symlinkSync(outside, join(cacheDir, "symlink.txt"))
    writeProjectFile(project, ".peritia/evidence/runs/r1/artifacts/packet.json", "{\"a\":1}\n")
    writeProjectFile(project, ".peritia/reports/summary.json", "{\"r\":1}\n")
    writeProjectFile(project, ".peritia/state/last.json", "{\"s\":1}\n")
    writeProjectFile(project, ".peritia/cache/temp-file", "temp")
    const tempEvidence = writeProjectFile(
      project,
      `.peritia/evidence/runs/r1/${TEMP_FILE_PREFIX}orphan`,
      "orphan",
    )
    const protectedLists = {
      references: [".peritia/cache/referenced.txt"],
      pinned: [".peritia/cache/pinned.txt"],
      active: [".peritia/cache/active.txt"],
      legacy: [".peritia/cache/legacy.txt"],
    }
    const plan = planCleanup({ project, ...protectedLists })
    assert.equal(plan.ok, true)
    assert.deepEqual(plan.candidates, [
      ".peritia/cache/free.txt",
      ".peritia/cache/temp-file",
      `.peritia/evidence/runs/r1/${TEMP_FILE_PREFIX}orphan`,
    ])
    for (const retained of [
      ".peritia/cache/referenced.txt",
      ".peritia/cache/pinned.txt",
      ".peritia/cache/active.txt",
      ".peritia/cache/legacy.txt",
      ".peritia/cache/symlink.txt",
      ".peritia/evidence/runs/r1/artifacts/packet.json",
      ".peritia/reports/summary.json",
      ".peritia/state/last.json",
    ]) {
      assert.equal(plan.retained.includes(retained), true, retained)
    }
    assert.equal(existsSync(tempEvidence), true)

    // A new candidate makes the old plan stale; zero deletions happen.
    writeFileSync(join(cacheDir, "new.txt"), "new")
    const stale = applyCleanupPlan({ project, plan, approved: true, ...protectedLists })
    assert.equal(stale.ok, false)
    assert.equal(stale.reason, "plan-stale")
    assert.equal(existsSync(join(cacheDir, "free.txt")), true)
    assert.equal(existsSync(join(cacheDir, "new.txt")), true)

    // Invalid references fail closed instead of deleting.
    const invalidRef = planCleanup({ project, references: ["../escape"] })
    assert.equal(invalidRef.ok, false)
    assert.equal(invalidRef.reason, "invalid-input")

    const fresh = planCleanup({ project, ...protectedLists })
    assert.equal(fresh.ok, true)
    const applied = applyCleanupPlan({ project, plan: fresh, approved: true, ...protectedLists })
    assert.equal(applied.ok, true)
    assert.equal(applied.wrote, true)
    assert.deepEqual(applied.deleted, [
      ".peritia/cache/free.txt",
      ".peritia/cache/new.txt",
      ".peritia/cache/temp-file",
      `.peritia/evidence/runs/r1/${TEMP_FILE_PREFIX}orphan`,
    ])
    assert.equal(existsSync(join(cacheDir, "free.txt")), false)
    assert.equal(existsSync(join(cacheDir, "new.txt")), false)
    assert.equal(existsSync(tempEvidence), false)
    for (const kept of ["referenced.txt", "pinned.txt", "active.txt", "legacy.txt", "symlink.txt"]) {
      assert.equal(lstatSync(join(cacheDir, kept)) !== null, true, kept)
    }
    assert.equal(readFileSync(outside, "utf8"), "outside")
    assert.equal(existsSync(join(project, ".peritia/evidence/runs/r1/artifacts/packet.json")), true)
    assert.equal(existsSync(join(project, ".peritia/reports/summary.json")), true)
    assert.equal(existsSync(join(project, ".peritia/state/last.json")), true)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})

test("legacy migration is explicit, non-destructive, idempotent and refuses conflicts/protected sources", () => {
  const temp = makeTempRoot()
  try {
    const project = join(temp, "project")
    mkdirSync(project, { recursive: true })
    writeProjectFile(project, "legacy/evidence.json", "{\"legacy\":true}\n")
    writeProjectFile(project, "legacy/other.json", "{\"other\":1}\n")
    const entries = [
      { source: "legacy/evidence.json", kind: "artifact", runId: "run-1", ref: "legacy.json" },
    ]
    const plan = planLegacyMigration({ project, entries })
    assert.equal(plan.ok, true)
    assert.equal(plan.dryRun, true)
    assert.equal(plan.copies.length, 1)
    assert.equal(plan.entries[0].action, "copy")
    const targetPath = join(project, ".peritia/evidence/runs/run-1/artifacts/legacy.json")
    assert.equal(existsSync(targetPath), false)

    const refused = applyMigrationPlan({ project, plan, approved: false })
    assert.equal(refused.ok, false)
    assert.equal(refused.reason, "approval-required")
    assert.equal(existsSync(targetPath), false)

    const applied = applyMigrationPlan({ project, plan, approved: true })
    assert.equal(applied.ok, true)
    assert.equal(applied.wrote, true)
    assert.equal(readFileSync(targetPath, "utf8"), "{\"legacy\":true}\n")
    assert.equal(readFileSync(join(project, "legacy/evidence.json"), "utf8"), "{\"legacy\":true}\n")

    const repeatPlan = planLegacyMigration({ project, entries })
    assert.equal(repeatPlan.ok, true)
    assert.equal(repeatPlan.entries[0].action, "skip-identical")
    assert.equal(repeatPlan.copies.length, 0)
    const repeatApply = applyMigrationPlan({ project, plan: repeatPlan, approved: true })
    assert.equal(repeatApply.ok, true)
    assert.equal(repeatApply.wrote, false)
    assert.deepEqual(repeatApply.skipped, [".peritia/evidence/runs/run-1/artifacts/legacy.json"])
    assert.equal(readFileSync(join(project, "legacy/evidence.json"), "utf8"), "{\"legacy\":true}\n")

    // Conflict refuses before writing anything and leaves target/source intact.
    writeProjectFile(project, "legacy/different.json", "{\"legacy\":false}\n")
    const conflictPlan = planLegacyMigration({
      project,
      entries: [
        { source: "legacy/evidence.json", kind: "artifact", runId: "run-1", ref: "legacy.json" },
        { source: "legacy/different.json", kind: "artifact", runId: "run-1", ref: "legacy.json" },
      ],
    })
    assert.equal(conflictPlan.ok, true)
    assert.equal(conflictPlan.conflicts.length, 1)
    const conflictApply = applyMigrationPlan({ project, plan: conflictPlan, approved: true })
    assert.equal(conflictApply.ok, false)
    assert.equal(conflictApply.reason, "migration-refused")
    assert.equal(readFileSync(targetPath, "utf8"), "{\"legacy\":true}\n")
    assert.equal(readFileSync(join(project, "legacy/different.json"), "utf8"), "{\"legacy\":false}\n")

    // Stale plan refuses if source changes after planning.
    writeProjectFile(project, "legacy/fresh.json", "{\"fresh\":1}\n")
    const staleEntries = [
      { source: "legacy/fresh.json", kind: "artifact", runId: "run-2", ref: "fresh.json" },
    ]
    const stalePlan = planLegacyMigration({ project, entries: staleEntries })
    writeProjectFile(project, "legacy/fresh.json", "{\"fresh\":2}\n")
    const staleApply = applyMigrationPlan({ project, plan: stalePlan, approved: true })
    assert.equal(staleApply.ok, false)
    assert.equal(staleApply.reason, "plan-stale")
    assert.equal(existsSync(join(project, ".peritia/evidence/runs/run-2/artifacts/fresh.json")), false)

    // Protected or unsafe sources are refused in planning.
    for (const source of [
      "../escape.json",
      "/abs/legacy.json",
      ".peritia/evidence/runs/run-1/artifacts/legacy.json",
      ".peritia/activation/backup.json",
      "legacy/missing.json",
    ]) {
      const badPlan = planLegacyMigration({
        project,
        entries: [{ source, kind: "artifact", runId: "run-3", ref: "x.json" }],
      })
      assert.equal(badPlan.ok, true, source)
      assert.equal(badPlan.entries[0].action, "refuse", source)
      const badApply = applyMigrationPlan({ project, plan: badPlan, approved: true })
      assert.equal(badApply.ok, false, source)
      assert.equal(badApply.reason, "migration-refused", source)
    }
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})

test("gitignore planning and application preserve rules/comments and fail closed on hazards", () => {
  const temp = makeTempRoot()
  try {
    const project = join(temp, "project")
    mkdirSync(project, { recursive: true })
    const original = "# comments stay\nignored/\n*.log\n"
    writeFileSync(join(project, ".gitignore"), original)
    const plan = planGitignore({ project })
    assert.equal(plan.ok, true)
    assert.equal(plan.changed, true)
    assert.equal(readFileSync(join(project, ".gitignore"), "utf8"), original)
    const refused = applyGitignorePlan({ project, plan, approved: false })
    assert.equal(refused.ok, false)
    assert.equal(refused.reason, "approval-required")
    assert.equal(readFileSync(join(project, ".gitignore"), "utf8"), original)
    const applied = applyGitignorePlan({ project, plan, approved: true })
    assert.equal(applied.ok, true)
    assert.equal(applied.wrote, true)
    const updated = readFileSync(join(project, ".gitignore"), "utf8")
    assert.equal(updated.startsWith(original), true)
    assert.match(updated, /\.peritia\/evidence\/\n\.peritia\/reports\/\n\.peritia\/state\/\n\.peritia\/cache\/\n$/)
    const second = planGitignore({ project })
    assert.equal(second.ok, true)
    assert.equal(second.changed, false)

    // Stale plan is refused with zero writes.
    writeFileSync(join(project, ".gitignore"), `${updated}# later comment\n`)
    const stale = applyGitignorePlan({ project, plan, approved: true })
    assert.equal(stale.ok, false)
    assert.equal(stale.reason, "plan-stale")
    assert.equal(readFileSync(join(project, ".gitignore"), "utf8"), `${updated}# later comment\n`)

    for (const [name, text, reason] of [
      ["conflict", ".peritia/\n", "conflicting-rule"],
      ["negation", "!.peritia/evidence/\n", "conflicting-rule"],
      ["anchored", "/.peritia/evidence/\n", "anchored-rule-hazard"],
    ]) {
      const fixture = join(temp, name)
      mkdirSync(fixture, { recursive: true })
      writeFileSync(join(fixture, ".gitignore"), text)
      const hazard = planGitignore({ project: fixture })
      assert.equal(hazard.ok, false, name)
      assert.equal(hazard.reason, reason, name)
      assert.equal(readFileSync(join(fixture, ".gitignore"), "utf8"), text, name)
      const hazardApply = applyGitignorePlan({ project: fixture, plan: { planDigest: "sha256:" + "0".repeat(64) }, approved: true })
      assert.equal(hazardApply.ok, false, name)
      assert.equal(readFileSync(join(fixture, ".gitignore"), "utf8"), text, name)
    }

    const nested = join(temp, "nested")
    mkdirSync(join(nested, ".peritia/foo"), { recursive: true })
    writeFileSync(join(nested, ".peritia/foo/.gitignore"), "x\n")
    const nestedPlan = planGitignore({ project: nested })
    assert.equal(nestedPlan.ok, false)
    assert.equal(nestedPlan.reason, "conflicting-rule")

    const symlinked = join(temp, "symlinked")
    mkdirSync(symlinked, { recursive: true })
    writeFileSync(join(temp, "real-gitignore"), original)
    symlinkSync(join(temp, "real-gitignore"), join(symlinked, ".gitignore"))
    const symlinkPlan = planGitignore({ project: symlinked })
    assert.equal(symlinkPlan.ok, false)
    assert.equal(symlinkPlan.reason, "existing-unreadable")
    assert.equal(readFileSync(join(temp, "real-gitignore"), "utf8"), original)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})

test("review packet publication/load validates manifests, digests, versions and lineage", () => {
  const temp = makeTempRoot()
  try {
    const fixture = makePacketRepo(join(temp, "project"))
    const collected = collectFixturePacket(fixture)
    const runId = defaultReviewRunId(collected.packet)
    const published = publishReviewPacket({
      project: fixture.root,
      packet: collected.packet,
      runId,
      collectionStatus: collected.collection.status,
    })
    assert.equal(published.ok, true, JSON.stringify(published))
    assert.equal(published.status, "created")
    assert.equal(published.manifestPath, `.peritia/evidence/runs/${runId}/manifest.json`)
    const manifestPath = join(fixture.root, published.manifestPath)
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"))
    assert.deepEqual(Object.keys(manifest).sort(), [
      "collection_status",
      "created_at",
      "kind",
      "layout_version",
      "packet",
      "policy_digest",
      "receipts",
      "run_id",
      "status",
      "subject_reviewed_digest",
    ])
    assert.equal(manifest.status, "completed")
    assert.equal(manifest.receipts.length, 1)
    assert.equal(manifest.receipts[0].id, "receipt-check-lint")
    assert.equal(existsSync(join(fixture.root, ".peritia/evidence/runs", runId, "artifacts/packet.json")), true)
    assert.equal(existsSync(join(fixture.root, ".peritia/evidence/runs", runId, "receipts/receipt-check-lint.json")), true)

    const loaded = loadStoredReviewPacket({
      project: fixture.root,
      reference: `${runId}/packet.json`,
    })
    assert.equal(loaded.ok, true, JSON.stringify(loaded))
    assert.deepEqual(loaded.packet, collected.packet)
    assert.equal(loaded.receipts.length, 1)

    const again = publishReviewPacket({
      project: fixture.root,
      packet: collected.packet,
      runId,
      collectionStatus: collected.collection.status,
    })
    assert.equal(again.ok, true)
    assert.equal(again.status, "idempotent")
    assert.equal(again.wrote, false)

    // Same ID with different packet content is refused without touching files.
    const originalManifest = readFileSync(manifestPath, "utf8")
    const otherPacket = structuredClone(collected.packet)
    otherPacket.id = "review-store-test-002"
    const conflict = publishReviewPacket({
      project: fixture.root,
      packet: otherPacket,
      runId,
      collectionStatus: "complete",
    })
    assert.equal(conflict.ok, false)
    assert.equal(conflict.reason, "content-conflict")
    assert.equal(readFileSync(manifestPath, "utf8"), originalManifest)

    // Tampered packet exact bytes -> digest mismatch.
    const packetPath = join(fixture.root, ".peritia/evidence/runs", runId, "artifacts/packet.json")
    const originalPacket = readFileSync(packetPath, "utf8")
    writeFileSync(packetPath, originalPacket.replace('"review-store-test-001"', '"review-store-test-003"'))
    const tampered = loadStoredReviewPacket({
      project: fixture.root,
      reference: `${runId}/packet.json`,
    })
    assert.equal(tampered.ok, false)
    assert.equal(tampered.reason, "digest-mismatch")
    assert.equal(tampered.marker, "corrupt")
    writeFileSync(packetPath, originalPacket)

    // Tampered receipt artifact -> digest mismatch.
    const receiptPath = join(
      fixture.root,
      ".peritia/evidence/runs",
      runId,
      "receipts/receipt-check-lint.json",
    )
    const originalReceipt = readFileSync(receiptPath, "utf8")
    writeFileSync(receiptPath, originalReceipt.replace('"pass"', '"fail"'))
    const tamperedReceipt = loadStoredReviewPacket({
      project: fixture.root,
      reference: `${runId}/packet.json`,
    })
    assert.equal(tamperedReceipt.ok, false)
    assert.equal(tamperedReceipt.reason, "digest-mismatch")
    writeFileSync(receiptPath, originalReceipt)

    // Missing receipt referenced by manifest -> explicit missing.
    unlinkSync(receiptPath)
    const missingReceipt = loadStoredReviewPacket({
      project: fixture.root,
      reference: `${runId}/packet.json`,
    })
    assert.equal(missingReceipt.ok, false)
    assert.equal(missingReceipt.reason, "missing")
    writeFileSync(receiptPath, originalReceipt)

    // Lineage: requested artifact must be the manifest packet; manifest receipt
    // list must match embedded receipts.
    const notPacketRef = loadStoredReviewPacket({
      project: fixture.root,
      reference: `${runId}/list.json`,
    })
    assert.equal(notPacketRef.ok, false)
    assert.equal(notPacketRef.reason, "invalid-lineage")
    writeFileSync(
      manifestPath,
      serializeStoreJson({ ...manifest, packet: { ...manifest.packet, ref: "other.json" } }),
    )
    const lineageRef = loadStoredReviewPacket({
      project: fixture.root,
      reference: `${runId}/packet.json`,
    })
    assert.equal(lineageRef.ok, false)
    assert.equal(lineageRef.reason, "invalid-lineage")

    // Unsupported layout version and corrupt manifest.
    writeFileSync(manifestPath, serializeStoreJson({ ...manifest, layout_version: "9.0.0" }))
    const unsupported = loadStoredReviewPacket({
      project: fixture.root,
      reference: `${runId}/packet.json`,
    })
    assert.equal(unsupported.ok, false)
    assert.equal(unsupported.reason, "unsupported-version")
    writeFileSync(manifestPath, "{ broken")
    const corrupt = loadStoredReviewPacket({
      project: fixture.root,
      reference: `${runId}/packet.json`,
    })
    assert.equal(corrupt.ok, false)
    assert.equal(corrupt.reason, "corrupt")
    writeFileSync(manifestPath, originalManifest)

    // Incomplete run manifest is explicit and never trusted as complete.
    const incompleteRun = "run-incomplete"
    const incomplete = publishReviewPacket({
      project: fixture.root,
      packet: collected.packet,
      runId: incompleteRun,
      collectionStatus: "incomplete",
    })
    assert.equal(incomplete.ok, true, JSON.stringify(incomplete))
    const loadedIncomplete = loadStoredReviewPacket({
      project: fixture.root,
      reference: `${incompleteRun}/packet.json`,
    })
    assert.equal(loadedIncomplete.ok, false)
    assert.equal(loadedIncomplete.reason, "incomplete-run")
    assert.equal(loadedIncomplete.marker, "incomplete")

    // Invalid stored packet reference never globs or guesses.
    const invalidRef = loadStoredReviewPacket({ project: fixture.root, reference: "../escape" })
    assert.equal(invalidRef.ok, false)
    assert.equal(invalidRef.reason, "invalid-reference")
    const missingRun = loadStoredReviewPacket({
      project: fixture.root,
      reference: "run-unknown/packet.json",
    })
    assert.equal(missingRun.ok, false)
    assert.equal(missingRun.reason, "missing")
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})

test("implementation-to-review journey publishes only approved paths and matches direct-file gate decisions", () => {
  const temp = makeTempRoot("peritia-store-journey-")
  try {
    const home = join(temp, "home")
    const env = isolatedEnv(home)
    const project = join(temp, "journey project ")
    const fixture = makePacketRepo(project)
    const checksPath = join(temp, "checks.json")
    writeFileSync(checksPath, JSON.stringify(fixture.checks))
    const before = snapshotTree(project, { skipGit: true })

    const defaultArgs = [
      PACKET_SCRIPT,
      "--repo",
      project,
      "--base",
      fixture.base,
      "--head",
      fixture.head,
      "--spec",
      fixture.specPath,
      "--checks",
      checksPath,
      "--trusted-producer",
      "review-collector@1.0.0",
      "--created-at",
      CREATED,
      "--id",
      "review-journey-001",
      "--json",
    ]
    const defaultRun = spawnSync(process.execPath, defaultArgs, {
      cwd: project,
      env,
      encoding: "utf8",
    })
    assert.equal(defaultRun.status, 0, defaultRun.stderr)
    assert.equal(existsSync(join(project, ".peritia/evidence")), false)
    assert.deepEqual(snapshotTree(project, { skipGit: true }), before)

    const publishRun = spawnSync(process.execPath, [...defaultArgs, "--store-publish"], {
      cwd: project,
      env,
      encoding: "utf8",
    })
    assert.equal(publishRun.status, 0, publishRun.stderr)
    assert.equal(publishRun.stdout, defaultRun.stdout)
    assert.match(publishRun.stderr, /^store: created review-[a-f0-9]{16} @ \.peritia\/evidence\/runs\//)
    const runId = /store: created (review-[a-f0-9]+) @/.exec(publishRun.stderr)[1]
    const envelope = JSON.parse(publishRun.stdout)
    assert.equal(validatePacket(envelope.packet).ok, true)
    assert.equal(runId, defaultReviewRunId(envelope.packet))

    // Only approved .peritia/evidence paths changed (plus caller checks.json is
    // unchanged; nothing outside .peritia/evidence was introduced).
    const afterPublish = snapshotTree(project, { skipGit: true })
    const beforeMap = new Map(before.map((entry) => [entry[0], entry[2] ?? null]))
    const added = afterPublish.filter((entry) => !beforeMap.has(entry[0]))
    const addedFiles = added.filter((entry) => entry[1] === "file").map((entry) => entry[0])
    assert.deepEqual(addedFiles.sort(), [
      `.peritia/evidence/runs/${runId}/artifacts/packet.json`,
      `.peritia/evidence/runs/${runId}/manifest.json`,
      `.peritia/evidence/runs/${runId}/receipts/receipt-check-lint.json`,
    ].sort())
    for (const entry of added) {
      assert.equal(
        entry[0] === ".peritia" ||
          entry[0] === ".peritia/evidence" ||
          entry[0] === ".peritia/evidence/runs" ||
          entry[0].startsWith(`.peritia/evidence/runs/${runId}`),
        true,
        `unexpected path ${entry[0]}`,
      )
    }
    for (const entry of before) {
      const current = afterPublish.find((candidate) => candidate[0] === entry[0])
      assert.deepEqual(current, entry, `caller file changed: ${entry[0]}`)
    }
    // Deterministic repeat publication is idempotent and changes no content.
    const repeatPublish = spawnSync(process.execPath, [...defaultArgs, "--store-publish"], {
      cwd: project,
      env,
      encoding: "utf8",
    })
    assert.equal(repeatPublish.status, 0, repeatPublish.stderr)
    assert.equal(repeatPublish.stdout, defaultRun.stdout)
    assert.match(repeatPublish.stderr, /^store: idempotent /)
    assert.deepEqual(snapshotTree(project, { skipGit: true }), afterPublish)

    // Findings/verdict for the collected packet.
    const packet = envelope.packet
    const packetDigestValue = digestOf(packet)
    const findings = {
      schema_version: "1.0.0",
      packet_digest: packetDigestValue,
      findings: [],
      criteria_coverage: [
        { id: "AC-1", status: "satisfied", evidence_refs: ["lint"] },
        { id: "AC-2", status: "satisfied", evidence_refs: ["lint"] },
      ],
    }
    findings.findings_digest = findingsDigest(findings)
    const verdict = {
      schema_version: "1.0.0",
      packet_digest: packetDigestValue,
      findings_digest: findings.findings_digest,
      semantic: "APPROVE",
      rationale: "model-free fixture",
    }
    const findingsPath = join(temp, "findings.json")
    const verdictPath = join(temp, "verdict.json")
    writeFileSync(findingsPath, JSON.stringify(findings))
    writeFileSync(verdictPath, JSON.stringify(verdict))
    const packetPath = join(project, `.peritia/evidence/runs/${runId}/artifacts/packet.json`)

    const gateTreeBefore = snapshotTree(project, { skipGit: true })
    const assessmentCommon = [
      "--findings",
      findingsPath,
      "--verdict",
      verdictPath,
      "--trusted-producer",
      "review-collector@1.0.0",
      "--json",
    ]
    const directGate = spawnSync(
      process.execPath,
      [GATE_SCRIPT, "--packet", packetPath, ...assessmentCommon],
      { cwd: project, env, encoding: "utf8" },
    )
    const storedGate = spawnSync(
      process.execPath,
      [GATE_SCRIPT, "--stored-packet", `${runId}/packet.json`, "--store-project", project, ...assessmentCommon],
      { cwd: project, env, encoding: "utf8" },
    )
    assert.equal(directGate.status, 0, directGate.stderr)
    assert.equal(storedGate.status, 0, storedGate.stderr)
    assert.equal(storedGate.stdout, directGate.stdout)
    assert.equal(storedGate.stderr, directGate.stderr)
    assert.equal(JSON.parse(directGate.stdout).decision, "allow")

    // Authority unchanged: without trusted producers both direct and stored
    // assessment deny identically; storage supplies no trust.
    const untrustedCommon = ["--findings", findingsPath, "--verdict", verdictPath, "--json"]
    const directUntrusted = spawnSync(
      process.execPath,
      [GATE_SCRIPT, "--packet", packetPath, ...untrustedCommon],
      { cwd: project, env, encoding: "utf8" },
    )
    const storedUntrusted = spawnSync(
      process.execPath,
      [GATE_SCRIPT, "--stored-packet", `${runId}/packet.json`, "--store-project", project, ...untrustedCommon],
      { cwd: project, env, encoding: "utf8" },
    )
    assert.equal(directUntrusted.status, 0)
    assert.equal(storedUntrusted.status, 0)
    assert.equal(storedUntrusted.stdout, directUntrusted.stdout)
    assert.equal(JSON.parse(storedUntrusted.stdout).decision, "deny")

    // Enforced mode stored packet matches direct file output/exit while still
    // freshly observing current facts.
    const enforceCommon = [
      "--enforce",
      "--repo",
      project,
      "--base",
      fixture.base,
      "--head",
      fixture.head,
      "--spec",
      fixture.specPath,
      "--checks",
      checksPath,
      "--trusted-producer",
      "review-collector@1.0.0",
      "--required-check",
      "lint",
      "--json",
    ]
    const enforceDirect = spawnSync(
      process.execPath,
      [GATE_SCRIPT, "--packet", packetPath, "--findings", findingsPath, "--verdict", verdictPath, ...enforceCommon],
      { cwd: project, env, encoding: "utf8" },
    )
    const enforceStored = spawnSync(
      process.execPath,
      [GATE_SCRIPT, "--stored-packet", `${runId}/packet.json`, "--findings", findingsPath, "--verdict", verdictPath, ...enforceCommon],
      { cwd: project, env, encoding: "utf8" },
    )
    assert.equal(enforceDirect.status, enforceStored.status, `${enforceDirect.stderr} ${enforceStored.stderr}`)
    assert.equal(enforceStored.stdout, enforceDirect.stdout)
    assert.equal(enforceStored.stderr, enforceDirect.stderr)
    assert.equal([0, 1].includes(enforceStored.status), true)
    assert.deepEqual(snapshotTree(project, { skipGit: true }), gateTreeBefore)
    assert.equal(existsSync(join(project, ".peritia/reports")), false)
    assert.equal(existsSync(join(project, ".peritia/cache")), false)

    // Missing/corrupt stored packet fails deterministically with exit 2 and no writes.
    const wrongArtifact = spawnSync(
      process.execPath,
      [GATE_SCRIPT, "--stored-packet", `${runId}/other.json`, "--store-project", project, ...assessmentCommon],
      { cwd: project, env, encoding: "utf8" },
    )
    assert.equal(wrongArtifact.status, 2)
    assert.match(wrongArtifact.stderr, /^check-review-gate: stored packet invalid-lineage:/)
    assert.equal(wrongArtifact.stdout, "")
    const missingStored = spawnSync(
      process.execPath,
      [GATE_SCRIPT, "--stored-packet", "run-missing/packet.json", "--store-project", project, ...assessmentCommon],
      { cwd: project, env, encoding: "utf8" },
    )
    assert.equal(missingStored.status, 2)
    assert.match(missingStored.stderr, /^check-review-gate: stored packet missing:/)
    assert.equal(missingStored.stdout, "")
    const badRef = spawnSync(
      process.execPath,
      [GATE_SCRIPT, "--stored-packet", "../escape", "--store-project", project, ...assessmentCommon],
      { cwd: project, env, encoding: "utf8" },
    )
    assert.equal(badRef.status, 2)
    assert.equal(badRef.stdout, "")
    assert.deepEqual(snapshotTree(project, { skipGit: true }), gateTreeBefore)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})

test("adapter purity, determinism and no real repository mutation", () => {
  const source = readFileSync(STORE_IO_SOURCE, "utf8")
  assert.doesNotMatch(source, /\bexecSync\b/)
  assert.doesNotMatch(source, /\bexecFileSync\b/)
  assert.doesNotMatch(source, /shell\s*:\s*true/)
  assert.doesNotMatch(source, /\bfetch\s*\(/)
  assert.doesNotMatch(source, /node:(?:http|https|dgram|net|tls)/)
  assert.doesNotMatch(source, /\b(?:sqlite|indexedDB|WebSocket)\b/i)
  assert.match(source, /from "\.\.\/\.\.\/src\/capabilities\/evidence\/store\.ts"/)
  // Only fixed git observation commands are spawned; no arbitrary command or model.
  const gitSpawns = source.match(/spawnSync\(/g) ?? []
  assert.equal(gitSpawns.length, 1)
  assert.doesNotMatch(source, /\bDate\.now\b|\bnew Date\b|\bMath\.random\b/)

  const temp = makeTempRoot()
  try {
    const project = join(temp, "project")
    mkdirSync(project, { recursive: true })
    const observed = observeProjectRoot({ explicitProject: project })
    assert.deepEqual(observeProjectRoot({ explicitProject: project }), observed)
    writeProjectFile(project, ".peritia/cache/a.txt", "a")
    const first = planCleanup({ project })
    const second = planCleanup({ project })
    assert.equal(first.ok, true)
    assert.equal(first.planDigest, second.planDigest)
    assert.equal(existsSync(join(REPO, ".peritia", "evidence")), false)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})

test("read-time receipt/packet/manifest version and structural validation is complete", () => {
  const temp = makeTempRoot()
  try {
    const project = join(temp, "project")
    mkdirSync(project, { recursive: true })
    const receiptsDir = join(project, ".peritia/evidence/runs/run-receipts/receipts")
    mkdirSync(receiptsDir, { recursive: true })
    const cases = [
      ["missing-version.json", { id: "r1" }, "corrupt"],
      ["numeric-version.json", { schema_version: 2, id: "r1" }, "corrupt"],
      ["unsupported-version.json", { schema_version: "2.0.0", id: "r1" }, "unsupported-version"],
      ["malformed.json", { schema_version: "1.0.0", id: "r1" }, "corrupt"],
      [
        "bad-lineage.json",
        { schema_version: "1.0.0", evidence_basis: "derived_grading", derived_from: null },
        "invalid-lineage",
      ],
    ]
    for (const [name, value] of cases) {
      writeFileSync(join(receiptsDir, name), serializeStoreJson(value))
    }
    for (const [name, , expectedReason] of cases) {
      const result = getRecord({
        project,
        kind: "receipt",
        runId: "run-receipts",
        ref: name,
      })
      assert.equal(result.ok, false, name)
      assert.equal(result.reason, expectedReason, `${name}: ${JSON.stringify(result)}`)
    }
    // A real structurally valid receipt reads successfully.
    const validReceipt = JSON.parse(
      readFileSync(join(REPO, "contracts", "evidence", "fixtures", "valid-receipt.json"), "utf8"),
    )
    writeFileSync(join(receiptsDir, "valid.json"), serializeStoreJson(validReceipt))
    const validRead = getRecord({
      project,
      kind: "receipt",
      runId: "run-receipts",
      ref: "valid.json",
    })
    assert.equal(validRead.ok, true, JSON.stringify(validRead))
    assert.equal(validRead.canonicalJsonDigest, digestOf(validReceipt))

    // putRecord refuses invalid/missing-version receipts with zero writes.
    for (const [name, value, expectedReason] of [
      ["put-missing.json", { id: "r1" }, "corrupt"],
      ["put-numeric.json", { schema_version: 2, id: "r1" }, "corrupt"],
      ["put-unsupported.json", { schema_version: "2.0.0", id: "r1" }, "unsupported-version"],
      ["put-malformed.json", { schema_version: "1.0.0", id: "r1" }, "corrupt"],
      [
        "put-lineage.json",
        { schema_version: "1.0.0", evidence_basis: "derived_grading", derived_from: null },
        "invalid-lineage",
      ],
    ]) {
      const result = putRecord({
        project,
        kind: "receipt",
        runId: "run-receipts-put",
        ref: name,
        value,
      })
      assert.equal(result.ok, false, name)
      assert.equal(result.reason, expectedReason, name)
      assert.equal(
        existsSync(join(project, ".peritia/evidence/runs/run-receipts-put/receipts", name)),
        false,
        name,
      )
    }

    // Versioned artifacts (e.g. packets) validate presence/type/version when a
    // schema_version field exists; unversioned generic artifacts remain readable.
    const artifactOut = putRecord({
      project,
      kind: "artifact",
      runId: "run-artifact",
      ref: "bad-type.json",
      value: { schema_version: 7, id: "x" },
    })
    assert.equal(artifactOut.ok, false)
    assert.equal(artifactOut.reason, "corrupt")
    const artifactVersion = putRecord({
      project,
      kind: "artifact",
      runId: "run-artifact",
      ref: "bad-version.json",
      value: { schema_version: "2.0.0", id: "x" },
    })
    assert.equal(artifactVersion.ok, false)
    assert.equal(artifactVersion.reason, "unsupported-version")
    const artifactOk = putRecord({
      project,
      kind: "artifact",
      runId: "run-artifact",
      ref: "ok.json",
      value: { schema_version: "1.0.0", id: "x" },
    })
    assert.equal(artifactOk.ok, true, JSON.stringify(artifactOk))
    assert.equal(
      getRecord({ project, kind: "artifact", runId: "run-artifact", ref: "ok.json" }).ok,
      true,
    )
    const artifactNumericFile = join(
      project,
      ".peritia/evidence/runs/run-artifact/artifacts/manual-numeric.json",
    )
    writeFileSync(artifactNumericFile, serializeStoreJson({ schema_version: 7, id: "x" }))
    const artifactNumericRead = getRecord({
      project,
      kind: "artifact",
      runId: "run-artifact",
      ref: "manual-numeric.json",
    })
    assert.equal(artifactNumericRead.ok, false)
    assert.equal(artifactNumericRead.reason, "corrupt")

    // Manifest layout_version presence/type/version validation.
    const manifestDir = join(project, ".peritia/evidence/runs/run-manifest")
    mkdirSync(manifestDir, { recursive: true })
    for (const [name, value, expectedReason] of [
      ["missing", {}, "corrupt"],
      ["numeric", { layout_version: 2 }, "corrupt"],
      ["unsupported", { layout_version: "9.0.0" }, "unsupported-version"],
    ]) {
      writeFileSync(join(manifestDir, "manifest.json"), serializeStoreJson(value))
      const result = getRecord({ project, kind: "manifest", runId: "run-manifest" })
      assert.equal(result.ok, false, name)
      assert.equal(result.reason, expectedReason, `${name}: ${JSON.stringify(result)}`)
    }
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})

test("non-JSON values are rejected before publication with zero writes and canonical digest consistency", () => {
  const temp = makeTempRoot()
  try {
    const project = join(temp, "project")
    mkdirSync(project, { recursive: true })
    const seed = putRecord({
      project,
      kind: "artifact",
      runId: "run-ser",
      ref: "seed.json",
      value: { seed: true },
    })
    assert.equal(seed.ok, true)
    const artifactsDir = join(project, ".peritia/evidence/runs/run-ser/artifacts")
    const circular = {}
    circular.self = circular
    const getterObject = {}
    Object.defineProperty(getterObject, "a", {
      enumerable: true,
      get() {
        return 1
      },
    })
    const arrayExtra = []
    arrayExtra.extra = 1
    const sparse = new Array(2)
    const invalidValues = [
      ["undefined root", undefined, "undefined"],
      ["function root", () => 1, "function"],
      ["symbol root", Symbol("x"), "symbol"],
      ["bigint root", 1n, "bigint"],
      ["NaN root", Number.NaN, "finite"],
      ["Infinity root", Number.POSITIVE_INFINITY, "finite"],
      ["-Infinity root", Number.NEGATIVE_INFINITY, "finite"],
      ["circular", circular, "circular"],
      ["undefined property", { a: 1, b: undefined }, "undefined"],
      ["function property", { a: () => 1 }, "function"],
      ["symbol property", { a: Symbol("s") }, "symbol"],
      ["undefined array element", [1, undefined], "undefined"],
      ["sparse array", sparse, "sparse"],
      ["array extra property", arrayExtra, "non-index"],
      ["date object", new Date("2026-12-19T00:00:00.000Z"), "plain JSON object"],
      ["map object", new Map([["a", 1]]), "plain JSON object"],
      ["getter property", getterObject, "plain data property"],
    ]
    for (const [label, value, detailHint] of invalidValues) {
      const result = putRecord({
        project,
        kind: "artifact",
        runId: "run-ser",
        ref: "invalid.json",
        value,
      })
      assert.equal(result.ok, false, label)
      assert.equal(result.reason, "invalid-json", label)
      assert.match(result.detail, new RegExp(detailHint, "i"), `${label}: ${result.detail}`)
      assert.equal(existsSync(join(artifactsDir, "invalid.json")), false, label)
      assert.deepEqual(
        readdirSync(artifactsDir).filter((name) => name.startsWith(TEMP_FILE_PREFIX)),
        [],
        label,
      )
    }
    assert.deepEqual(
      getRecord({ project, kind: "artifact", runId: "run-ser", ref: "seed.json" }).value,
      { seed: true },
    )
    assert.throws(() => serializeStoreJson(undefined), /undefined|JSON/)
    assert.throws(() => serializeStoreJson({ a: undefined }), /undefined|JSON/)

    const validValues = [
      null,
      true,
      false,
      0,
      1.5,
      -3,
      "",
      "text",
      [],
      {},
      { a: [1, 2, { b: false }], nested: { z: "y" } },
      { "": "empty key", "snow": "value", "quote": "a\"b\\c\n" },
    ]
    for (let index = 0; index < validValues.length; index += 1) {
      const ref = `valid-${index}.json`
      const put = putRecord({
        project,
        kind: "artifact",
        runId: "run-ser",
        ref,
        value: validValues[index],
      })
      assert.equal(put.ok, true, JSON.stringify(put))
      const got = getRecord({ project, kind: "artifact", runId: "run-ser", ref })
      assert.equal(got.ok, true, JSON.stringify(got))
      const expected = JSON.parse(JSON.stringify(validValues[index]))
      assert.deepEqual(got.value, expected)
      assert.equal(put.canonicalJsonDigest, digestOf(expected))
      assert.equal(got.canonicalJsonDigest, put.canonicalJsonDigest)
      assert.equal(
        put.exactByteDigest,
        exactBytesDigest(readFileSync(join(project, put.path))),
      )
    }
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})

test("stored packet loader cross-checks manifest metadata and rejects malformed packet/receipt lineage", () => {
  const temp = makeTempRoot()
  try {
    const fixture = makePacketRepo(join(temp, "project"))
    const collected = collectFixturePacket(fixture)
    const runId = "run-loader-audit"
    const published = publishReviewPacket({
      project: fixture.root,
      packet: collected.packet,
      runId,
      collectionStatus: "complete",
    })
    assert.equal(published.ok, true, JSON.stringify(published))
    const manifestPath = join(fixture.root, ".peritia/evidence/runs", runId, "manifest.json")
    const packetPath = join(fixture.root, ".peritia/evidence/runs", runId, "artifacts/packet.json")
    const originalManifest = readFileSync(manifestPath, "utf8")
    const originalPacketText = readFileSync(packetPath, "utf8")
    const originalManifestValue = JSON.parse(originalManifest)
    const originalPacket = JSON.parse(originalPacketText)

    const checkRejected = (expectedReason) => {
      const result = loadStoredReviewPacket({
        project: fixture.root,
        reference: `${runId}/packet.json`,
      })
      assert.equal(result.ok, false)
      assert.equal(result.reason, expectedReason, JSON.stringify(result))
    }
    const rewriteManifest = (overrides) => {
      writeFileSync(manifestPath, serializeStoreJson({ ...originalManifestValue, ...overrides }))
    }
    const rewritePacket = (mutate) => {
      const packet = structuredClone(originalPacket)
      mutate(packet)
      const text = serializeStoreJson(packet)
      const bytes = Buffer.from(text, "utf8")
      writeFileSync(packetPath, bytes)
      writeFileSync(
        manifestPath,
        serializeStoreJson({
          ...originalManifestValue,
          packet: {
            ref: "packet.json",
            exact_byte_digest: exactBytesDigest(bytes),
            canonical_json_digest: digestOf(packet),
          },
        }),
      )
    }
    const restore = () => {
      writeFileSync(manifestPath, originalManifest)
      writeFileSync(packetPath, originalPacketText)
    }

    // Manifest metadata must match the stored packet (policy/subject/time).
    rewriteManifest({ policy_digest: `sha256:${"0".repeat(64)}` })
    checkRejected("invalid-lineage")
    rewriteManifest({ subject_reviewed_digest: `sha256:${"0".repeat(64)}` })
    checkRejected("invalid-lineage")
    rewriteManifest({ created_at: "2026-12-20T00:00:00.000Z" })
    checkRejected("invalid-lineage")
    restore()

    // Malformed packet version/type/schema.
    rewritePacket((packet) => {
      delete packet.schema_version
    })
    checkRejected("corrupt")
    restore()
    rewritePacket((packet) => {
      packet.schema_version = 1
    })
    checkRejected("corrupt")
    restore()
    rewritePacket((packet) => {
      packet.schema_version = "2.0.0"
    })
    checkRejected("unsupported-version")
    restore()
    rewritePacket((packet) => {
      packet.id = ""
    })
    checkRejected("corrupt")
    restore()

    // Embedded receipt structural validation at read time (validatePacket alone
    // only requires evidence entries to be objects).
    rewritePacket((packet) => {
      packet.evidence = [{ id: "receipt-check-lint" }]
    })
    checkRejected("corrupt")
    restore()
    rewritePacket((packet) => {
      packet.evidence[0].schema_version = 2
    })
    checkRejected("corrupt")
    restore()
    rewritePacket((packet) => {
      packet.evidence[0].evidence_basis = "derived_grading"
      packet.evidence[0].derived_from = null
    })
    checkRejected("invalid-lineage")
    restore()

    // Stored receipt corruption (invalid JSON / tampered body) fails explicitly.
    const receiptPath = join(
      fixture.root,
      ".peritia/evidence/runs",
      runId,
      "receipts/receipt-check-lint.json",
    )
    const originalReceipt = readFileSync(receiptPath, "utf8")
    writeFileSync(receiptPath, "{ truncated")
    checkRejected("corrupt")
    writeFileSync(receiptPath, originalReceipt)
    assert.equal(
      loadStoredReviewPacket({
        project: fixture.root,
        reference: `${runId}/packet.json`,
      }).ok,
      true,
    )
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})

test("gitignore application revalidates content before replace and reports post-rename durability rollback truthfully", () => {
  const temp = makeTempRoot()
  try {
    const makeTrackingEffects = (projectRoot, overrides = {}) => {
      const fds = new Map()
      const rootReal = realpathSync(projectRoot)
      const effects = {
        open: (path, flags, mode) => {
          const fd = nodeFs.openSync(path, flags, mode)
          fds.set(fd, path)
          return fd
        },
        close: (fd) => {
          fds.delete(fd)
          nodeFs.closeSync(fd)
        },
        fsync: (fd) => {
          const path = fds.get(fd)
          if (overrides.onFsync) {
            const handled = overrides.onFsync({ path, rootReal, fd })
            if (handled === true) return
          }
          if (path === rootReal) throw errorWithCode("EINVAL", "directory fsync unsupported")
          nodeFs.fsyncSync(fd)
        },
        rename: (from, to) => {
          if (overrides.onRename && overrides.onRename({ from, to }) === true) return
          nodeFs.renameSync(from, to)
        },
      }
      return { effects, fds }
    }

    // Parent-directory fsync failure after rename restores the exact preimage.
    const project = join(temp, "rollback project")
    mkdirSync(project, { recursive: true })
    const original = "# keep\nignored/\n"
    writeFileSync(join(project, ".gitignore"), original)
    const plan = planGitignore({ project })
    assert.equal(plan.ok, true)
    const { effects } = makeTrackingEffects(project)
    const failed = applyGitignorePlan({ project, plan, approved: true, effects })
    assert.equal(failed.ok, false)
    assert.equal(failed.reason, "durability-unsupported")
    assert.equal(failed.wrote, false)
    assert.equal(failed.changed, false)
    assert.equal(failed.rollback, "restored")
    assert.equal(failed.recoveryRequired, false)
    assert.equal(readFileSync(join(project, ".gitignore"), "utf8"), original)
    assert.deepEqual(
      readdirSync(project).filter((name) => name.startsWith(TEMP_FILE_PREFIX)),
      [],
    )

    // Absent .gitignore is also restored by removing the created file.
    const absentProject = join(temp, "absent project")
    mkdirSync(absentProject, { recursive: true })
    const absentPlan = planGitignore({ project: absentProject })
    assert.equal(absentPlan.ok, true)
    const absentEffects = makeTrackingEffects(absentProject)
    const absentFailed = applyGitignorePlan({
      project: absentProject,
      plan: absentPlan,
      approved: true,
      effects: absentEffects.effects,
    })
    assert.equal(absentFailed.ok, false)
    assert.equal(absentFailed.reason, "durability-unsupported")
    assert.equal(absentFailed.wrote, false)
    assert.equal(absentFailed.changed, false)
    assert.equal(absentFailed.rollback, "restored")
    assert.equal(existsSync(join(absentProject, ".gitignore")), false)
    assert.deepEqual(
      readdirSync(absentProject).filter((name) => name.startsWith(TEMP_FILE_PREFIX)),
      [],
    )

    // Rollback failure is reported truthfully: failed ok, wrote/changed true,
    // recovery-required, and the new content really remains.
    const failProject = join(temp, "rollback failure project")
    mkdirSync(failProject, { recursive: true })
    writeFileSync(join(failProject, ".gitignore"), original)
    const failPlan = planGitignore({ project: failProject })
    let renameCalls = 0
    const failEffects = makeTrackingEffects(failProject, {
      onRename: () => {
        renameCalls += 1
        if (renameCalls === 2) throw errorWithCode("EIO", "rollback rename failed")
        return false
      },
    })
    const inconsistent = applyGitignorePlan({
      project: failProject,
      plan: failPlan,
      approved: true,
      effects: failEffects.effects,
    })
    assert.equal(inconsistent.ok, false)
    assert.equal(inconsistent.reason, "durability-unsupported")
    assert.equal(inconsistent.wrote, true)
    assert.equal(inconsistent.changed, true)
    assert.equal(inconsistent.rollback, "failed")
    assert.equal(inconsistent.recoveryRequired, true)
    assert.equal(inconsistent.state, "recovery-required")
    assert.equal(readFileSync(join(failProject, ".gitignore"), "utf8"), failPlan.text)
    assert.deepEqual(
      readdirSync(failProject).filter((name) => name.startsWith(TEMP_FILE_PREFIX)),
      [],
    )

    // Concurrent edit during temp write/fsync is detected immediately before
    // rename: zero overwrite, plan-stale.
    const concurrent = join(temp, "concurrent project")
    mkdirSync(concurrent, { recursive: true })
    writeFileSync(join(concurrent, ".gitignore"), original)
    const concurrentPlan = planGitignore({ project: concurrent })
    let injected = false
    const concurrentEffects = makeTrackingEffects(concurrent, {
      onFsync: ({ path, rootReal }) => {
        if (!injected && path !== rootReal) {
          injected = true
          writeFileSync(join(concurrent, ".gitignore"), "concurrent edit\n")
        }
        return false
      },
    })
    const stale = applyGitignorePlan({
      project: concurrent,
      plan: concurrentPlan,
      approved: true,
      effects: concurrentEffects.effects,
    })
    assert.equal(stale.ok, false)
    assert.equal(stale.reason, "plan-stale")
    assert.equal(stale.wrote, false)
    assert.equal(stale.changed, false)
    assert.equal(readFileSync(join(concurrent, ".gitignore"), "utf8"), "concurrent edit\n")
    assert.deepEqual(
      readdirSync(concurrent).filter((name) => name.startsWith(TEMP_FILE_PREFIX)),
      [],
    )

    // Concurrent creation when the plan expected absence also fails closed.
    const concurrentCreate = join(temp, "concurrent create project")
    mkdirSync(concurrentCreate, { recursive: true })
    const createPlan = planGitignore({ project: concurrentCreate })
    let created = false
    const createEffects = makeTrackingEffects(concurrentCreate, {
      onFsync: ({ path, rootReal }) => {
        if (!created && path !== rootReal) {
          created = true
          writeFileSync(join(concurrentCreate, ".gitignore"), "created concurrently\n")
        }
        return false
      },
    })
    const createStale = applyGitignorePlan({
      project: concurrentCreate,
      plan: createPlan,
      approved: true,
      effects: createEffects.effects,
    })
    assert.equal(createStale.ok, false)
    assert.equal(createStale.reason, "plan-stale")
    assert.equal(readFileSync(join(concurrentCreate, ".gitignore"), "utf8"), "created concurrently\n")
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})

test("list bounds are validated before missing-store early returns", () => {
  const temp = makeTempRoot()
  try {
    const project = join(temp, "missing store")
    mkdirSync(project, { recursive: true })
    for (const limit of [0, -5, 1.5, "2", MAX_LIST_ENTRIES_LIMIT + 1, Number.NaN]) {
      const runs = listRuns({ project, limit })
      assert.equal(runs.ok, false, `listRuns limit ${String(limit)}`)
      assert.equal(runs.reason, "invalid-limit", `listRuns limit ${String(limit)}`)
      assert.equal(runs.marker, "invalid-input", `listRuns limit ${String(limit)}`)
      const records = listRecords({ project, runId: "run-1", kind: "artifact", limit })
      assert.equal(records.ok, false, `listRecords limit ${String(limit)}`)
      assert.equal(records.reason, "invalid-limit", `listRecords limit ${String(limit)}`)
      assert.equal(records.marker, "invalid-input", `listRecords limit ${String(limit)}`)
    }
    const badMax = listRuns({ project, maxBytes: 0 })
    assert.equal(badMax.ok, false)
    assert.equal(badMax.reason, "invalid-input")
    assert.equal(existsSync(join(project, ".peritia")), false)
    // Valid limits still return the read-only empty missing-store result.
    const okRuns = listRuns({ project, limit: 3 })
    assert.equal(okRuns.ok, true)
    assert.equal(okRuns.storePresent, false)
    assert.equal(okRuns.limit, 3)
    const okRecords = listRecords({ project, runId: "run-1", kind: "receipt", limit: 2 })
    assert.equal(okRecords.ok, true)
    assert.equal(okRecords.storePresent, false)
    assert.equal(okRecords.limit, 2)
    assert.equal(existsSync(join(project, ".peritia")), false)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})
