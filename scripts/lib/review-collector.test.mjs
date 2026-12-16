import { test } from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  collectReviewPacket,
  diffFiles,
  normalizeCheckDescriptors,
  parseSpec,
  reviewPolicyDigest,
  reviewedSubjectDigest,
  resolveCommit,
  workingTreeDigest,
} from "./review-collector.mjs"
import { packetDigest, validatePacket } from "./review-gate.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(HERE, "../..")
const CLI = join(REPO, "scripts/review-packet.mjs")
const CREATED = "2026-12-16T00:00:00.000Z"
const PRODUCER = "review-collector@1.0.0"

function git(dir, args) {
  const result = spawnSync("git", args, { cwd: dir, encoding: "utf8" })
  assert.equal(result.status, 0, `git ${args.join(" ")}: ${result.stderr || result.stdout}`)
  return result.stdout.trim()
}

function makeRepo() {
  const temp = mkdtempSync(join(tmpdir(), "review-collector-"))
  const repo = join(temp, "repo")
  mkdirSync(join(repo, "src"), { recursive: true })
  mkdirSync(join(repo, "docs/specs"), { recursive: true })
  mkdirSync(join(repo, "ignored"), { recursive: true })
  writeFileSync(join(repo, ".gitignore"), "ignored/\n*.log\n")
  writeFileSync(
    join(repo, "docs/specs/SPEC-9001-demo.md"),
    "---\nid: SPEC-9001\nfiles:\n  - src/\n  - docs/specs/\n---\n\n# Demo\n\n## Acceptance Criteria\n\n1. First criterion\n   continued line.\n2. Second criterion\n",
  )
  writeFileSync(join(repo, "src/a.js"), "export const a = 1\n")
  git(repo, ["init", "-q", "-b", "main"])
  git(repo, ["config", "user.email", "test@example.invalid"])
  git(repo, ["config", "user.name", "Test"])
  git(repo, ["add", "."])
  git(repo, ["commit", "-q", "-m", "base"])
  const base = git(repo, ["rev-parse", "HEAD"])
  writeFileSync(join(repo, "src/a.js"), "export const a = 2\n")
  writeFileSync(join(repo, "src/b.js"), "export const b = 3\n")
  git(repo, ["add", "."])
  git(repo, ["commit", "-q", "-m", "head"])
  const head = git(repo, ["rev-parse", "HEAD"])
  return { temp, repo, base, head, specPath: "docs/specs/SPEC-9001-demo.md" }
}

function nodeCheck(id, script, extra = {}) {
  return {
    id,
    command: process.execPath,
    args: ["-e", script],
    required: true,
    ...extra,
  }
}

test("collector builds a deterministic valid packet with resolved subject/spec/AC identity", () => {
  const fixture = makeRepo()
  try {
    const base = resolveCommit(fixture.repo, fixture.base)
    const head = resolveCommit(fixture.repo, fixture.head)
    const spec = parseSpec(fixture.repo, fixture.specPath)
    assert.equal(spec.id, "SPEC-9001")
    assert.match(spec.digest, /^sha256:[a-f0-9]{64}$/)
    assert.deepEqual(spec.scope, ["docs/specs/", "src/"])
    assert.deepEqual(spec.criteria.map((criterion) => criterion.id), ["AC-1", "AC-2"])
    for (const criterion of spec.criteria) assert.match(criterion.text_digest, /^sha256:[a-f0-9]{64}$/)

    const files = diffFiles(fixture.repo, base, head)
    assert.deepEqual(files, ["src/a.js", "src/b.js"])
    const working = workingTreeDigest(fixture.repo)
    const reviewed = reviewedSubjectDigest({ base, head, workingTree: working, files })
    assert.equal(reviewed, reviewedSubjectDigest({ base, head, workingTree: working, files }))

    const checks = [nodeCheck("lint", "process.exit(0)")]
    const first = collectReviewPacket({
      repoRoot: fixture.repo,
      base,
      head,
      specPath: fixture.specPath,
      checks,
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-demo-001",
    })
    const second = collectReviewPacket({
      repoRoot: fixture.repo,
      base,
      head,
      specPath: fixture.specPath,
      checks,
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-demo-001",
    })
    assert.deepEqual(first, second)
    assert.equal(first.collection.status, "complete")
    assert.equal(validatePacket(first.packet).ok, true)
    assert.equal(first.packet.subject.base, base)
    assert.equal(first.packet.subject.head, head)
    assert.equal(first.packet.subject.working_tree_digest, working)
    assert.equal(first.packet.subject.reviewed_subject_digest, reviewed)
    assert.equal(first.packet.spec.digest, spec.digest)
    assert.equal(first.packet.policy_digest, reviewPolicyDigest(spec.digest, checks))
    assert.deepEqual(first.packet.diff.files, ["src/a.js", "src/b.js"])
    assert.equal(first.packet.evidence.length, 1)
    assert.equal(first.packet.evidence[0].results[0].result, "pass")
    assert.equal(first.packet.evidence[0].subject.tree, reviewed)
    assert.deepEqual(first.trusted_producers, [PRODUCER])
    assert.equal(packetDigest(first.packet), packetDigest(second.packet))

    writeFileSync(
      join(fixture.repo, "docs/specs/SPEC-9002-scalar.md"),
      "---\nid: SPEC-9002\nfiles: src/\n---\n\n## Acceptance Criteria\n\n- [ ] Scalar scope criterion\n",
    )
    const scalarSpec = parseSpec(fixture.repo, "docs/specs/SPEC-9002-scalar.md")
    assert.deepEqual(scalarSpec.scope, ["src/"])
    assert.equal(scalarSpec.criteria.length, 1)
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("working-tree digest covers tracked changes/untracked content and excludes ignored files", () => {
  const fixture = makeRepo()
  try {
    const before = workingTreeDigest(fixture.repo)
    writeFileSync(join(fixture.repo, "src/new-untracked.js"), "export const c = 4\n")
    const withUntracked = workingTreeDigest(fixture.repo)
    assert.notEqual(withUntracked, before)
    writeFileSync(join(fixture.repo, "ignored/tmp.txt"), "ignored artifact\n")
    writeFileSync(join(fixture.repo, "debug.log"), "ignored log\n")
    assert.equal(workingTreeDigest(fixture.repo), withUntracked)
    writeFileSync(join(fixture.repo, "src/a.js"), "export const a = 99\n")
    assert.notEqual(workingTreeDigest(fixture.repo), withUntracked)
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("descriptor validation rejects unknown fields, escapes, duplicates and invalid timeouts/bases", () => {
  assert.equal(normalizeCheckDescriptors([{ id: "ok", command: "node", args: ["-e", "0"], required: true }])[0].timeoutMs, 120000)
  assert.throws(() => normalizeCheckDescriptors({ checks: [{ id: "x", command: "node", args: [], required: true, shell: true }] }), /unknown field shell/)
  assert.throws(() => normalizeCheckDescriptors([{ id: "x", command: "node", args: [], required: true, cwd: "../outside" }]), /escapes repository|relative path/)
  assert.throws(() => normalizeCheckDescriptors([{ id: "x", command: "node", args: [], required: true, cwd: "/tmp" }]), /relative path/)
  assert.throws(() => normalizeCheckDescriptors([{ id: "x", command: "node", args: [], required: true, timeoutMs: 0 }]), /timeoutMs/)
  assert.throws(() => normalizeCheckDescriptors([{ id: "x", command: "node", args: [], required: true }, { id: "x", command: "node", args: [], required: true }]), /duplicate check id/)
  assert.throws(() => normalizeCheckDescriptors([{ id: "x", command: "node", args: [], required: true, accepted_bases: ["forged"] }]), /accepted_bases/)
})

test("command failures/timeouts and output digests are explicit; args pass without shell", () => {
  const fixture = makeRepo()
  try {
    const literal = "literal;$(echo pwned) `tick` spaces"
    const checks = [
      nodeCheck("pass", "process.exit(0)"),
      nodeCheck("fail", "process.exit(3)"),
      nodeCheck("slow", "setTimeout(() => {}, 500)", { timeoutMs: 50, required: false }),
      {
        id: "no-shell",
        command: process.execPath,
        args: ["-e", "process.stdout.write(JSON.stringify(process.argv.slice(1)))", literal],
        required: false,
      },
      nodeCheck("stdout-a", "process.stdout.write('alpha')", { required: false }),
      nodeCheck("stdout-b", "process.stdout.write('beta')", { required: false }),
    ]
    const result = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks,
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-outcomes",
    })
    assert.equal(result.collection.status, "complete")
    const byPredicate = Object.fromEntries(
      result.packet.evidence.flatMap((receipt) =>
        receipt.results.map((outcome) => [outcome.id, outcome.result]),
      ),
    )
    assert.deepEqual(byPredicate, {
      pass: "pass",
      fail: "fail",
      slow: "error",
      "no-shell": "pass",
      "stdout-a": "pass",
      "stdout-b": "pass",
    })
    assert.equal(validatePacket(result.packet).ok, true)
    const noShell = result.packet.evidence.find((receipt) => receipt.id === "receipt-check-no-shell")
    const stdoutInput = noShell.inputs.find((input) => input.ref === "stdout:no-shell")
    const expectedStdout = `sha256:${createHash("sha256").update(JSON.stringify([literal])).digest("hex")}`
    assert.equal(stdoutInput.digest, expectedStdout)
    const stdoutA = result.packet.evidence.find((receipt) => receipt.id === "receipt-check-stdout-a")
    const stdoutB = result.packet.evidence.find((receipt) => receipt.id === "receipt-check-stdout-b")
    assert.notEqual(
      stdoutA.inputs.find((input) => input.ref === "stdout:stdout-a").digest,
      stdoutB.inputs.find((input) => input.ref === "stdout:stdout-b").digest,
    )
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("fresh trusted receipts are reused without re-execution; stale/untrusted are named and re-run", () => {
  const fixture = makeRepo()
  try {
    const countFile = join(fixture.repo, "ignored/run-count")
    const checks = [
      nodeCheck("lint", "require('node:fs').appendFileSync('ignored/run-count', 'x')"),
    ]
    const first = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks,
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-reuse",
    })
    assert.equal(first.collection.status, "complete")
    assert.equal(readFileSync(countFile, "utf8"), "x")
    const receipt = first.packet.evidence.find((entry) => entry.id === "receipt-check-lint")
    assert.ok(receipt)
    assert.ok(first.collection.reasons.some((reason) => reason.code === "ignored_artifact_written"))

    const reused = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks,
      existingReceipts: [receipt],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-reuse",
    })
    assert.equal(reused.collection.status, "complete")
    assert.equal(readFileSync(countFile, "utf8"), "x")
    assert.ok(reused.collection.reasons.some((reason) => reason.code === "reused_receipt" && reason.receipt === receipt.id))
    assert.ok(reused.packet.evidence.some((entry) => entry.id === receipt.id))

    writeFileSync(join(fixture.repo, "src/changed-during-reuse.js"), "export const changed = true\n")
    const stale = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks,
      existingReceipts: [receipt],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-reuse",
    })
    assert.equal(stale.collection.status, "complete")
    assert.ok(stale.collection.reasons.some((reason) => reason.code === "stale_subject" && reason.receipt === receipt.id))
    assert.ok(
      stale.collection.reasons.some(
        (reason) =>
          reason.code === "ignored_artifact_written" &&
          reason.predicate === "lint" &&
          reason.files.includes("ignored/run-count"),
      ),
    )
    assert.equal(readFileSync(countFile, "utf8"), "xx")

    const untrusted = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks,
      existingReceipts: [receipt],
      trustedProducers: ["other@1.0.0"],
      createdAt: CREATED,
      id: "review-reuse",
    })
    assert.ok(untrusted.collection.reasons.some((reason) => reason.code === "untrusted_producer" && reason.receipt === receipt.id))
    assert.equal(readFileSync(countFile, "utf8"), "xxx")
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("subject drift during a check yields incomplete and never a pass", () => {
  const fixture = makeRepo()
  try {
    const checks = [
      nodeCheck("mutate", "require('node:fs').writeFileSync('src/a.js', 'drifted\\n')"),
      nodeCheck("later", "process.exit(0)"),
    ]
    const beforeTracked = readFileSync(join(fixture.repo, "src/a.js"), "utf8")
    const result = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks,
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-drift",
    })
    assert.equal(result.collection.status, "incomplete")
    assert.ok(result.collection.reasons.some((reason) => reason.code === "subject_changed_during_check" && reason.predicate === "mutate"))
    const driftReceipt = result.packet.evidence.find((receipt) => receipt.id === "receipt-check-mutate")
    assert.equal(driftReceipt.results[0].result, "error")
    assert.equal(driftReceipt.results[0].message, "subject_changed_during_check")
    assert.equal(result.packet.evidence.some((receipt) => receipt.id === "receipt-check-later"), false)
    assert.notEqual(readFileSync(join(fixture.repo, "src/a.js"), "utf8"), beforeTracked)
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("repository tracked/untracked state is unchanged by a read-only check", () => {
  const fixture = makeRepo()
  try {
    const statusBefore = git(fixture.repo, ["status", "--porcelain"])
    const result = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks: [nodeCheck("read-only", "process.stdout.write('ok')")],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
    })
    assert.equal(result.collection.status, "complete")
    assert.equal(git(fixture.repo, ["status", "--porcelain"]), statusBefore)
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("CLI emits the wrapper with exit codes and validates as a SPEC-0126 packet", () => {
  const fixture = makeRepo()
  try {
    const checksFile = join(fixture.temp, "checks.json")
    writeFileSync(
      checksFile,
      JSON.stringify([nodeCheck("lint", "process.stdout.write('ok')")], null, 2),
    )
    const args = [
      CLI,
      "--repo", fixture.repo,
      "--base", fixture.base,
      "--head", fixture.head,
      "--spec", fixture.specPath,
      "--checks", checksFile,
      "--trusted-producer", PRODUCER,
      "--created-at", CREATED,
      "--id", "review-cli-001",
      "--json",
    ]
    const ok = spawnSync(process.execPath, args, { encoding: "utf8" })
    assert.equal(ok.status, 0, `${ok.stdout}\n${ok.stderr}`)
    const wrapper = JSON.parse(ok.stdout)
    assert.equal(wrapper.collection.status, "complete")
    assert.equal(wrapper.packet.id, "review-cli-001")
    assert.equal(validatePacket(wrapper.packet).ok, true)
    assert.deepEqual(wrapper.trusted_producers, [PRODUCER])

    const noTrustArgs = args.filter((arg, index) => arg !== "--trusted-producer" && args[index - 1] !== "--trusted-producer")
    const noTrust = spawnSync(process.execPath, noTrustArgs, { encoding: "utf8" })
    assert.equal(noTrust.status, 0, `${noTrust.stdout}\n${noTrust.stderr}`)
    assert.deepEqual(JSON.parse(noTrust.stdout).trusted_producers, [])

    const missing = spawnSync(process.execPath, [CLI, "--repo", fixture.repo], { encoding: "utf8" })
    assert.equal(missing.status, 2)
    assert.match(missing.stderr, /required/)

    const badSpec = spawnSync(
      process.execPath,
      [CLI, "--repo", fixture.repo, "--base", fixture.base, "--head", fixture.head, "--spec", "nope.md", "--checks", checksFile, "--json"],
      { encoding: "utf8" },
    )
    assert.equal(badSpec.status, 2)
    assert.match(badSpec.stderr, /spec file not found/)

    const driftChecks = join(fixture.temp, "drift.json")
    writeFileSync(driftChecks, JSON.stringify([nodeCheck("mutate", "require('node:fs').writeFileSync('src/a.js', 'x\\n')")]))
    const incomplete = spawnSync(
      process.execPath,
      [CLI, "--repo", fixture.repo, "--base", fixture.base, "--head", fixture.head, "--spec", fixture.specPath, "--checks", driftChecks, "--created-at", CREATED, "--json"],
      { encoding: "utf8" },
    )
    assert.equal(incomplete.status, 1, `${incomplete.stdout}\n${incomplete.stderr}`)
    assert.equal(JSON.parse(incomplete.stdout).collection.status, "incomplete")
    assert.ok(existsSync(checksFile))
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})
