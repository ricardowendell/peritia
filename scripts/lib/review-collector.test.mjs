import { test } from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import {
  chmodSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readlinkSync,
  realpathSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { basename, delimiter, dirname, join, resolve } from "node:path"
import { performance } from "node:perf_hooks"
import { fileURLToPath, pathToFileURL } from "node:url"
import {
  EFFECT_CLASSES,
  MAX_OUTPUT_BYTES,
  MAX_TIMEOUT_MS,
  collectReviewPacket,
  diffFiles,
  frameEntriesDigest,
  normalizeCheckDescriptors,
  parseSpec,
  reviewPolicyDigest,
  reviewedSubjectDigest,
  resolveCommit,
  scanIgnored,
  scanWorkingTree,
  workingTreeDigest,
} from "./review-collector.mjs"
import { digestOf, packetDigest, validatePacket } from "./review-gate.mjs"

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

function sha256Text(value) {
  return `sha256:${createHash("sha256").update(value).digest("hex")}`
}

function receiptFor(result, id) {
  const receipt = result.packet.evidence.find((entry) => entry.id === `receipt-check-${id}`)
  assert.ok(receipt, `missing receipt-check-${id}`)
  return receipt
}

function reasonCodes(result) {
  return result.collection.reasons.map((reason) => reason.code)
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
    assert.deepEqual(reused.collection.facts, [])
    assert.equal(reused.collection.closure.environment_identity, "unknown")
    assert.equal(reused.collection.closure.tool_identity, "unknown")
    assert.equal(reused.collection.closure.dependency_identity, "unknown")
    assert.equal(reused.collection.closure.ignored_relevant_closure, "unknown")
    assert.equal(first.collection.facts.length, 1)
    assert.equal(first.collection.facts[0].check_id, "lint")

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
    assert.equal(Array.isArray(wrapper.collection.facts), true)
    assert.equal(wrapper.collection.facts.length, 1)
    assert.equal(wrapper.collection.facts[0].check_id, "lint")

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

const codeUnitCompare = (a, b) => (a === b ? 0 : a < b ? -1 : 1)

test("exact Git/NUL paths preserve whitespace/newline/Unicode and order by code units", () => {
  const fixture = makeRepo()
  try {
    const oddNames = [
      " leading.txt",
      "trailing .txt",
      "tab\tname.txt",
      "line\nbreak.txt",
      "unicodé-文件.txt",
      "Z.txt",
      "a.txt",
    ]
    for (const [index, name] of oddNames.entries()) {
      writeFileSync(join(fixture.repo, name), `content-${index}\n`)
    }
    git(fixture.repo, ["add", "-A"])
    git(fixture.repo, ["commit", "-q", "-m", "odd paths"])
    const head2 = git(fixture.repo, ["rev-parse", "HEAD"])
    const files = diffFiles(fixture.repo, fixture.base, head2)
    const expectedOdd = [...oddNames].sort(codeUnitCompare)
    assert.deepEqual(files.filter((file) => oddNames.includes(file)), expectedOdd)
    assert.ok(files.indexOf("Z.txt") < files.indexOf("a.txt"), "code-unit order, not locale order")
    assert.ok(files.includes("line\nbreak.txt"))
    assert.ok(files.includes(" leading.txt"))
    assert.ok(files.includes("unicodé-文件.txt"))

    const script = `import { diffFiles, workingTreeDigest } from ${JSON.stringify(
      pathToFileURL(join(HERE, "review-collector.mjs")).href,
    )}; const [repo, base, head] = process.argv.slice(1); process.stdout.write(JSON.stringify({ files: diffFiles(repo, base, head), digest: workingTreeDigest(repo) }))`
    const locales = ["C", "en_US.UTF-8", "tr_TR.UTF-8"]
    const results = locales.map((locale) =>
      spawnSync(process.execPath, ["--input-type=module", "-e", script, fixture.repo, fixture.base, head2], {
        encoding: "utf8",
        env: { ...process.env, LC_ALL: locale, LANG: locale },
      }),
    )
    for (const result of results) {
      assert.equal(result.status, 0, result.stderr)
      const parsed = JSON.parse(result.stdout)
      assert.deepEqual(parsed.files.filter((file) => oddNames.includes(file)), expectedOdd)
    }
    assert.equal(new Set(results.map((result) => result.stdout)).size, 1, "locale-independent output")
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("digest framing is length-prefixed and exact odd names cannot collide with separators or trimming", () => {
  assert.notEqual(frameEntriesDigest("working-tree", [["a", "bc"]]), frameEntriesDigest("working-tree", [["ab", "c"]]))
  assert.notEqual(
    frameEntriesDigest("working-tree", [["a\nb", "file", "x"]]),
    frameEntriesDigest("working-tree", [["a", "b", "file", "x"]]),
  )
  assert.equal(frameEntriesDigest("working-tree", [["a", "bc"]]), frameEntriesDigest("working-tree", [["a", "bc"]]))
  const first = makeRepo()
  const second = makeRepo()
  try {
    writeFileSync(join(first.repo, "same-content.txt"), "identical\n")
    writeFileSync(join(second.repo, " same-content.txt "), "identical\n")
    assert.notEqual(workingTreeDigest(first.repo), workingTreeDigest(second.repo))
  } finally {
    rmSync(first.temp, { recursive: true, force: true })
    rmSync(second.temp, { recursive: true, force: true })
  }
})

test("read/Git failures distinguish ENOENT, unreadable inputs and git failures; required unreadable inputs fail closed", (t) => {
  if (process.getuid && process.getuid() === 0) {
    t.skip("chmod-based unreadable fixtures are bypassed as root")
    return
  }
  const fixture = makeRepo()
  const unreadableSpec = join(fixture.repo, "docs/specs/unreadable.md")
  const unreadableFile = join(fixture.repo, "src/secret.txt")
  try {
    assert.throws(() => parseSpec(fixture.repo, "docs/specs/missing.md"), /spec file not found/)
    writeFileSync(
      unreadableSpec,
      "---\nid: SPEC-9003\nfiles:\n  - src/\n---\n\n## Acceptance Criteria\n\n1. Unreadable spec criterion\n",
    )
    chmodSync(unreadableSpec, 0o000)
    assert.throws(() => parseSpec(fixture.repo, "docs/specs/unreadable.md"), /spec file unreadable.*EACCES/)
    chmodSync(unreadableSpec, 0o644)

    writeFileSync(unreadableFile, "secret\n")
    git(fixture.repo, ["add", "-A"])
    git(fixture.repo, ["commit", "-q", "-m", "secret"])
    const head = git(fixture.repo, ["rev-parse", "HEAD"])
    chmodSync(unreadableFile, 0o000)
    const scan = scanWorkingTree(fixture.repo)
    assert.ok(scan.problems.unreadable.some((item) => item.path === "src/secret.txt"))
    const result = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head,
      specPath: fixture.specPath,
      checks: [nodeCheck("lint", "process.exit(0)", { effect_class: "read_only" })],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-unreadable",
    })
    assert.equal(result.collection.status, "incomplete")
    assert.ok(
      result.collection.reasons.some(
        (reason) => reason.code === "working_tree_input_unreadable" && reason.files.includes("src/secret.txt"),
      ),
    )
    assert.equal(result.packet.evidence.length, 0)
    assert.ok(result.collection.reasons.some((reason) => reason.code === "checks_skipped_subject_unverifiable"))
    assert.equal(validatePacket(result.packet).ok, true)
    chmodSync(unreadableFile, 0o644)

    unlinkSync(join(fixture.repo, "src/b.js"))
    const missingScan = scanWorkingTree(fixture.repo)
    assert.ok(missingScan.problems.missing.some((item) => item.path === "src/b.js"))
    const missingResult = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head,
      specPath: fixture.specPath,
      checks: [nodeCheck("lint", "process.exit(0)", { effect_class: "read_only" })],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-missing",
    })
    assert.equal(missingResult.collection.status, "complete")
    assert.ok(
      missingResult.collection.reasons.some(
        (reason) => reason.code === "working_tree_input_missing" && reason.files.includes("src/b.js"),
      ),
    )

    assert.throws(() => resolveCommit(join(fixture.temp, "no-repo"), "HEAD"), /repository not found/)
    mkdirSync(join(fixture.temp, "not-a-repo"))
    assert.throws(() => resolveCommit(join(fixture.temp, "not-a-repo"), "HEAD"), /git rev-parse.*failed/)
    assert.throws(
      () => scanIgnored(join(fixture.temp, "not-a-repo")),
      /git ls-files --others --ignored --exclude-standard -z failed/,
    )
  } finally {
    try {
      chmodSync(unreadableSpec, 0o644)
    } catch {}
    try {
      chmodSync(unreadableFile, 0o644)
    } catch {}
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("symlink subject identity records link path and target string, not followed target content", () => {
  const fixture = makeRepo()
  const outsideA = join(fixture.temp, "outside-a.txt")
  const outsideB = join(fixture.temp, "outside-b.txt")
  try {
    writeFileSync(outsideA, "outside-one\n")
    writeFileSync(outsideB, "outside-two\n")
    const link = join(fixture.repo, "src/outside-link")
    symlinkSync(outsideA, link)
    git(fixture.repo, ["add", "src/outside-link"])
    git(fixture.repo, ["commit", "-q", "-m", "symlink"])
    const before = workingTreeDigest(fixture.repo)
    writeFileSync(outsideA, "outside-one-mutated\n")
    assert.equal(workingTreeDigest(fixture.repo), before, "link target content outside repo is not followed")
    unlinkSync(link)
    symlinkSync(outsideB, link)
    assert.notEqual(workingTreeDigest(fixture.repo), before, "changing link target string changes subject")
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("submodules/gitlinks record nested HEAD and fail closed when nested checkout is dirty or uninitialized", () => {
  const fixture = makeRepo()
  try {
    const nested = join(fixture.temp, "nested")
    mkdirSync(nested)
    writeFileSync(join(nested, "lib.txt"), "v1\n")
    git(nested, ["init", "-q", "-b", "main"])
    git(nested, ["config", "user.email", "test@example.invalid"])
    git(nested, ["config", "user.name", "Test"])
    git(nested, ["add", "."])
    git(nested, ["commit", "-q", "-m", "nested base"])
    const nestedSha = git(nested, ["rev-parse", "HEAD"])
    git(fixture.repo, ["-c", "protocol.file.allow=always", "submodule", "add", "-q", nested, "src/sub"])
    git(fixture.repo, ["add", "-A"])
    git(fixture.repo, ["commit", "-q", "-m", "add submodule"])
    const head2 = git(fixture.repo, ["rev-parse", "HEAD"])

    const clean = scanWorkingTree(fixture.repo)
    assert.equal(clean.gitlinks.get("src/sub"), nestedSha)
    assert.equal(
      clean.problems.unverified.filter((item) => item.kind?.startsWith("submodule_")).length,
      0,
    )
    const cleanDigest = clean.digest

    writeFileSync(join(fixture.repo, "src/sub/lib.txt"), "dirty\n")
    const dirty = scanWorkingTree(fixture.repo)
    assert.notEqual(dirty.digest, cleanDigest)
    assert.ok(
      dirty.problems.unverified.some(
        (item) => item.path === "src/sub" && item.kind === "submodule_dirty_unverified",
      ),
    )
    const dirtyResult = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: head2,
      specPath: fixture.specPath,
      checks: [nodeCheck("lint", "process.exit(0)", { effect_class: "read_only" })],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-submodule-dirty",
    })
    assert.equal(dirtyResult.collection.status, "incomplete")
    assert.ok(
      dirtyResult.collection.reasons.some(
        (reason) => reason.code === "submodule_dirty_unverified" && reason.files.includes("src/sub"),
      ),
    )
    assert.equal(dirtyResult.packet.evidence.length, 0)

    const uninitFixture = makeRepo()
    try {
      git(uninitFixture.repo, [
        "update-index",
        "--add",
        "--cacheinfo",
        `160000,${nestedSha},src/uninitialized-sub`,
      ])
      git(uninitFixture.repo, ["commit", "-q", "-m", "uninitialized gitlink"])
      const uninitScan = scanWorkingTree(uninitFixture.repo)
      assert.ok(
        uninitScan.problems.unverified.some(
          (item) => item.path === "src/uninitialized-sub" && item.kind === "submodule_uninitialized",
        ),
      )
      const uninitResult = collectReviewPacket({
        repoRoot: uninitFixture.repo,
        base: uninitFixture.base,
        head: uninitFixture.head,
        specPath: uninitFixture.specPath,
        checks: [],
        trustedProducers: [PRODUCER],
        createdAt: CREATED,
        id: "review-submodule-uninitialized",
      })
      assert.equal(uninitResult.collection.status, "incomplete")
      assert.ok(
        uninitResult.collection.reasons.some(
          (reason) =>
            reason.code === "submodule_uninitialized" && reason.files.includes("src/uninitialized-sub"),
        ),
      )
    } finally {
      rmSync(uninitFixture.temp, { recursive: true, force: true })
    }
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("ignored/generated config closure detects writes and read_only violations fail closed", () => {
  const fixture = makeRepo()
  try {
    const config = join(fixture.repo, "ignored/app.config.json")
    mkdirSync(dirname(config), { recursive: true })
    writeFileSync(config, "{\"mode\":\"initial\"}\n")
    const before = workingTreeDigest(fixture.repo)
    writeFileSync(config, "{\"mode\":\"changed-outside-check\"}\n")
    assert.equal(workingTreeDigest(fixture.repo), before, "ignored generated config is outside subject digest")
    writeFileSync(config, "{\"mode\":\"initial\"}\n")

    const readOnly = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks: [
        nodeCheck(
          "read-only-writes",
          "require('node:fs').writeFileSync('ignored/app.config.json', '{\"mode\":\"mutated\"}\\n')",
          { effect_class: "read_only" },
        ),
      ],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-ignored-readonly",
    })
    assert.equal(readOnly.collection.status, "incomplete")
    assert.ok(
      readOnly.collection.reasons.some(
        (reason) =>
          reason.code === "ignored_artifact_written" &&
          reason.predicate === "read-only-writes" &&
          reason.files.includes("ignored/app.config.json"),
      ),
    )
    assert.ok(
      readOnly.collection.reasons.some(
        (reason) => reason.code === "read_only_effect_violation" && reason.predicate === "read-only-writes",
      ),
    )
    const readonlyReceipt = readOnly.packet.evidence.find((entry) => entry.id === "receipt-check-read-only-writes")
    assert.equal(readonlyReceipt.results[0].result, "error")
    assert.equal(readonlyReceipt.results[0].message, "read_only_effect_violation")
    assert.ok(readOnly.collection.reasons.some((reason) => reason.code === "ignored_input_closure_unknown"))
    assert.ok(readOnly.collection.reasons.some((reason) => reason.code === "environment_identity_observed"))
    assert.ok(readOnly.collection.reasons.some((reason) => reason.code === "dependency_identity_unknown"))
    assert.equal(readOnly.collection.reasons.some((reason) => reason.code === "environment_identity_unknown"), false)
    assert.equal(readOnly.collection.facts.length, 1)
    assert.equal(readOnly.collection.facts[0].check_id, "read-only-writes")
    assert.equal(readOnly.collection.facts[0].outcome, "error")
    assert.equal(readOnly.collection.facts[0].message, "read_only_effect_violation")
    assert.equal(readOnly.collection.facts[0].exit_status, null)

    const writesIgnored = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks: [
        nodeCheck("writes-ignored", "require('node:fs').writeFileSync('ignored/generated.json', '{}\\n')", {
          effect_class: "writes_ignored",
        }),
      ],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-ignored-writes",
    })
    assert.equal(writesIgnored.collection.status, "complete")
    assert.ok(
      writesIgnored.collection.reasons.some(
        (reason) =>
          reason.code === "ignored_artifact_written" &&
          reason.predicate === "writes-ignored" &&
          reason.files.includes("ignored/generated.json"),
      ),
    )
    assert.ok(
      writesIgnored.collection.reasons.some(
        (reason) => reason.code === "effect_class_declared" && reason.effect_class === "writes_ignored",
      ),
    )
    assert.equal(
      writesIgnored.packet.evidence.find((entry) => entry.id === "receipt-check-writes-ignored").results[0].result,
      "pass",
    )

    const defaultUnknown = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks: [
        nodeCheck("default-unknown", "require('node:fs').writeFileSync('ignored/default.json', '{}\\n')"),
      ],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-ignored-unknown",
    })
    assert.equal(defaultUnknown.collection.status, "complete")
    assert.ok(
      defaultUnknown.collection.reasons.some(
        (reason) =>
          reason.code === "effect_class_defaulted" &&
          reason.predicate === "default-unknown" &&
          reason.effect_class === "unknown" &&
          reason.defaulted === true,
      ),
    )
    assert.ok(
      defaultUnknown.collection.reasons.some(
        (reason) => reason.code === "ignored_artifact_written" && reason.files.includes("ignored/default.json"),
      ),
    )
    assert.equal(
      defaultUnknown.packet.evidence.find((entry) => entry.id === "receipt-check-default-unknown").results[0].result,
      "pass",
    )
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("realpath cwd and spec containment reject symlink escapes while allowing in-repo symlinks", () => {
  const fixture = makeRepo()
  try {
    const outside = join(fixture.temp, "outside")
    mkdirSync(outside)
    symlinkSync(outside, join(fixture.repo, "src/escape"))
    const escapeChecks = [nodeCheck("escape", "process.exit(0)", { cwd: "src/escape", effect_class: "read_only" })]
    const normalized = normalizeCheckDescriptors(escapeChecks)
    assert.equal(normalized[0].cwd, "src/escape")
    assert.throws(
      () =>
        collectReviewPacket({
          repoRoot: fixture.repo,
          base: fixture.base,
          head: fixture.head,
          specPath: fixture.specPath,
          checks: escapeChecks,
          trustedProducers: [PRODUCER],
          createdAt: CREATED,
          id: "review-escape",
        }),
      /escapes repository/,
    )

    const inner = join(fixture.repo, "src/inner")
    mkdirSync(inner, { recursive: true })
    symlinkSync(inner, join(fixture.repo, "src/inside-link"))
    const inside = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks: [nodeCheck("inside", "process.exit(0)", { cwd: "src/inside-link", effect_class: "read_only" })],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-inside",
    })
    assert.equal(inside.collection.status, "complete")
    assert.equal(inside.packet.evidence[0].results[0].result, "pass")

    const outsideSpec = join(fixture.temp, "outside-spec.md")
    writeFileSync(
      outsideSpec,
      "---\nid: SPEC-9004\nfiles:\n  - src/\n---\n\n## Acceptance Criteria\n\n1. Outside spec criterion\n",
    )
    symlinkSync(outsideSpec, join(fixture.repo, "docs/specs/escape.md"))
    assert.throws(() => parseSpec(fixture.repo, "docs/specs/escape.md"), /spec path escapes repository/)
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("descriptor validation enforces effect_class, timeout and output bounds; missing effect class is explicit unknown", () => {
  const base = { id: "x", command: "node", args: ["-e", "0"], required: true }
  const defaulted = normalizeCheckDescriptors([base])[0]
  assert.equal(defaulted.effect_class, "unknown")
  assert.equal(defaulted.timeoutMs, 120000)
  assert.equal(defaulted.maxOutputBytes, MAX_OUTPUT_BYTES)
  for (const effectClass of EFFECT_CLASSES) {
    assert.equal(normalizeCheckDescriptors([{ ...base, effect_class: effectClass }])[0].effect_class, effectClass)
  }
  for (const invalid of ["read-write", "sandbox", "", null, 1, true]) {
    assert.throws(() => normalizeCheckDescriptors([{ ...base, effect_class: invalid }]), /effect_class must be one of/)
  }
  for (const invalid of [0, -1, 1.5, MAX_TIMEOUT_MS + 1, "1000"]) {
    assert.throws(() => normalizeCheckDescriptors([{ ...base, timeoutMs: invalid }]), /timeoutMs/)
  }
  for (const invalid of [0, -1, 1.5, MAX_OUTPUT_BYTES + 1, "1024"]) {
    assert.throws(() => normalizeCheckDescriptors([{ ...base, maxOutputBytes: invalid }]), /maxOutputBytes/)
  }
  assert.equal(normalizeCheckDescriptors([{ ...base, maxOutputBytes: 1024 }])[0].maxOutputBytes, 1024)

  const fixture = makeRepo()
  try {
    const result = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks: [
        nodeCheck("implicit", "process.exit(0)"),
        nodeCheck("explicit", "process.exit(0)", { effect_class: "read_only" }),
      ],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-effect-classes",
    })
    assert.equal(result.collection.status, "complete")
    assert.ok(
      result.collection.reasons.some(
        (reason) =>
          reason.code === "effect_class_defaulted" &&
          reason.predicate === "implicit" &&
          reason.effect_class === "unknown",
      ),
    )
    assert.ok(
      result.collection.reasons.some(
        (reason) =>
          reason.code === "effect_class_declared" &&
          reason.predicate === "explicit" &&
          reason.effect_class === "read_only",
      ),
    )
    assert.deepEqual(result.packet.checks, [
      { id: "implicit", required: true },
      { id: "explicit", required: true },
    ])
    for (const descriptor of result.packet.checks) {
      assert.equal("effect_class" in descriptor, false, "v1 ReviewPacket checks schema unchanged")
    }
    const receipt = result.packet.evidence.find((entry) => entry.id === "receipt-check-implicit")
    const effectInput = receipt.inputs.find((input) => input.ref === "effect_class:implicit")
    assert.equal(effectInput.digest, digestOf({ effect_class: "unknown" }))
    assert.ok(receipt.inputs.some((input) => input.ref === "command:implicit"))
    assert.equal(validatePacket(result.packet).ok, true)
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("spawn error, timeout, signal, max-buffer overflow and nonzero exits yield explicit error/fail receipts", () => {
  const fixture = makeRepo()
  try {
    const checks = [
      {
        id: "spawn-error",
        command: "peritia-no-such-command-xyz",
        args: [],
        required: false,
        effect_class: "read_only",
      },
      nodeCheck("timeout", "setTimeout(() => {}, 500)", {
        timeoutMs: 30,
        required: false,
        effect_class: "read_only",
      }),
      nodeCheck("signal", "process.kill(process.pid, 'SIGTERM')", {
        required: false,
        effect_class: "read_only",
      }),
      nodeCheck("overflow", "require('node:fs').writeSync(1, Buffer.alloc(8192, 120))", {
        maxOutputBytes: 1024,
        required: false,
        effect_class: "read_only",
      }),
      nodeCheck("nonzero", "process.exit(7)", { required: false, effect_class: "read_only" }),
    ]
    const result = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks,
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-subprocess-failures",
    })
    assert.equal(result.collection.status, "complete")
    const byMessage = Object.fromEntries(
      result.packet.evidence.flatMap((receipt) =>
        receipt.results.map((outcome) => [outcome.id, { result: outcome.result, message: outcome.message }]),
      ),
    )
    assert.equal(byMessage["spawn-error"].result, "error")
    assert.match(byMessage["spawn-error"].message, /spawn error ENOENT/)
    assert.equal(byMessage.timeout.result, "error")
    assert.match(byMessage.timeout.message, /timeout after 30ms/)
    assert.equal(byMessage.signal.result, "error")
    assert.match(byMessage.signal.message, /signal SIGTERM/)
    assert.equal(byMessage.overflow.result, "error")
    assert.match(byMessage.overflow.message, /max-buffer overflow|output exceeded|ENOBUFS/)
    assert.equal(byMessage.nonzero.result, "fail")
    assert.match(byMessage.nonzero.message, /exit 7/)
    assert.equal(validatePacket(result.packet).ok, true)
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("persistent untracked mutation yields subject_changed_during_check/incomplete and skips later checks", () => {
  const fixture = makeRepo()
  try {
    const result = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks: [
        nodeCheck("mutate-untracked", "require('node:fs').writeFileSync('src/new-during.js', 'drifted\\n')", {
          effect_class: "read_only",
        }),
        nodeCheck("later", "process.exit(0)", { effect_class: "read_only" }),
      ],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-untracked-drift",
    })
    assert.equal(result.collection.status, "incomplete")
    assert.ok(
      result.collection.reasons.some(
        (reason) => reason.code === "subject_changed_during_check" && reason.predicate === "mutate-untracked",
      ),
    )
    const receipt = result.packet.evidence.find((entry) => entry.id === "receipt-check-mutate-untracked")
    assert.equal(receipt.results[0].result, "error")
    assert.equal(receipt.results[0].message, "subject_changed_during_check")
    assert.equal(result.packet.evidence.some((entry) => entry.id === "receipt-check-later"), false)
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("change-and-restore mutations are undetected and the collector makes no sandbox claim", () => {
  const fixture = makeRepo()
  const original = "export const a = 2\n"
  try {
    writeFileSync(join(fixture.repo, "debug.log"), "stable-ignored\n")
    const result = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks: [
        nodeCheck(
          "change-restore",
          "const fs=require('node:fs'); const p='src/a.js'; const b=fs.readFileSync(p,'utf8'); fs.writeFileSync(p,'transient\\n'); fs.writeFileSync(p,b)",
          { effect_class: "read_only" },
        ),
        nodeCheck(
          "ignored-change-restore",
          "const fs=require('node:fs'); const p='debug.log'; const b=fs.readFileSync(p); fs.writeFileSync(p,'temp'); fs.writeFileSync(p,b)",
          { effect_class: "read_only" },
        ),
      ],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-change-restore",
    })
    assert.equal(result.collection.status, "complete")
    assert.equal(readFileSync(join(fixture.repo, "src/a.js"), "utf8"), original)
    const changed = result.packet.evidence.find((entry) => entry.id === "receipt-check-change-restore")
    assert.equal(changed.results[0].result, "pass")
    const ignored = result.packet.evidence.find((entry) => entry.id === "receipt-check-ignored-change-restore")
    assert.equal(ignored.results[0].result, "pass")
    assert.deepEqual(result.collection.facts.map((fact) => fact.check_id), [
      "change-restore",
      "ignored-change-restore",
    ])
    for (const fact of result.collection.facts) {
      assert.equal(fact.outcome, "pass")
      assert.equal(fact.exit_status, 0)
    }
    assert.equal(
      result.collection.reasons.some(
        (reason) => reason.code === "ignored_artifact_written" && reason.predicate === "ignored-change-restore",
      ),
      false,
      "change-and-restore of an ignored path is outside snapshot resolution",
    )
    assert.equal(result.collection.closure.sandbox, "none")
    assert.equal(result.collection.closure.isolated_workspace, "unavailable")
    assert.ok(result.collection.reasons.some((reason) => /not a sandbox/i.test(reason.message ?? "")))
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("working-tree hashing reads full reproducible bytes and measures finite latency", () => {
  const fixture = makeRepo()
  try {
    const large = "a".repeat(64 * 1024)
    writeFileSync(join(fixture.repo, "src/large.txt"), large)
    const first = scanWorkingTree(fixture.repo)
    const second = scanWorkingTree(fixture.repo)
    assert.equal(first.digest, second.digest)
    assert.equal(first.stats.contentBytes, second.stats.contentBytes)
    let expected = 0
    for (const rel of first.paths) {
      const stat = lstatSync(join(fixture.repo, rel))
      if (stat.isFile()) expected += stat.size
      else if (stat.isSymbolicLink()) expected += Buffer.byteLength(readlinkSync(join(fixture.repo, rel)), "utf8")
    }
    assert.equal(first.stats.contentBytes, expected)
    assert.ok(first.stats.contentBytes >= large.length)
    const mutated = "a".repeat(1024) + "b" + "a".repeat(large.length - 1025)
    writeFileSync(join(fixture.repo, "src/large.txt"), mutated)
    const third = scanWorkingTree(fixture.repo)
    assert.notEqual(third.digest, first.digest, "full content, not a sample, determines the digest")
    assert.equal(third.stats.contentBytes, first.stats.contentBytes)
    const timings = []
    for (let run = 0; run < 3; run += 1) {
      const start = performance.now()
      const digest = workingTreeDigest(fixture.repo)
      const elapsed = performance.now() - start
      assert.match(digest, /^sha256:[a-f0-9]{64}$/)
      assert.ok(Number.isFinite(elapsed) && elapsed >= 0)
      timings.push(elapsed)
    }
    assert.equal(timings.length, 3)
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("managed operational state writes do not self-invalidate subject observation", () => {
  const fixture = makeRepo()
  try {
    const checks = [nodeCheck("lint", "process.exit(0)", { effect_class: "read_only" })]
    const beforeDigest = workingTreeDigest(fixture.repo)
    const beforeDiff = diffFiles(fixture.repo, fixture.base, fixture.head)
    const beforeRun = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks,
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-managed-state-001",
    })
    assert.equal(beforeRun.collection.status, "complete")

    const managed = [
      [".peritia/evidence/runs/run-1/manifest.json", '{"layout_version":"1.0.0"}\n'],
      [".peritia/evidence/runs/run-1/artifacts/packet.json", '{"packet":true}\n'],
      [".peritia/evidence/runs/run-1/receipts/receipt-check-lint.json", '{"id":"r"}\n'],
      [".peritia/reports/summary.json", '{"report":1}\n'],
      [".peritia/state/last.json", '{"state":1}\n'],
      [".peritia/cache/entry.bin", "cache"],
    ]
    for (const [rel, content] of managed) {
      const file = join(fixture.repo, rel)
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(file, content)
    }
    assert.equal(workingTreeDigest(fixture.repo), beforeDigest)
    assert.deepEqual(diffFiles(fixture.repo, fixture.base, fixture.head), beforeDiff)
    const scan = scanWorkingTree(fixture.repo)
    for (const [rel] of managed) {
      assert.equal(scan.paths.includes(rel), false, rel)
      assert.equal(scan.entries.some((entry) => entry[0] === rel), false, rel)
    }
    const afterRun = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks,
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-managed-state-001",
    })
    assert.equal(afterRun.collection.status, "complete")
    assert.equal(afterRun.packet.subject.working_tree_digest, beforeRun.packet.subject.working_tree_digest)
    assert.equal(afterRun.packet.subject.reviewed_subject_digest, beforeRun.packet.subject.reviewed_subject_digest)
    assert.deepEqual(afterRun.packet, beforeRun.packet)

    // Ignored store paths are also excluded from the ignored snapshot, while a
    // relevant ignored config file remains snapshotted.
    writeFileSync(join(fixture.repo, ".gitignore"), "ignored/\n*.log\n.peritia/evidence/\n")
    const ignoredFile = join(fixture.repo, "ignored", "config.json")
    mkdirSync(dirname(ignoredFile), { recursive: true })
    writeFileSync(ignoredFile, '{"relevant":1}\n')
    const ignoredBefore = scanIgnored(fixture.repo)
    assert.equal(
      ignoredBefore.paths.some((path) => path.startsWith(".peritia/evidence/")),
      false,
    )
    assert.equal(ignoredBefore.paths.includes("ignored/config.json"), true)
    const digestWithIgnored = workingTreeDigest(fixture.repo)
    writeFileSync(ignoredFile, '{"relevant":2}\n')
    assert.equal(workingTreeDigest(fixture.repo), digestWithIgnored)
    const ignoredAfter = scanIgnored(fixture.repo)
    assert.notEqual(ignoredAfter.digest, ignoredBefore.digest)

    // Relevant tracked/unmanaged/config changes still invalidate.
    writeFileSync(join(fixture.repo, "src/a.js"), "export const a = 9\n")
    assert.notEqual(workingTreeDigest(fixture.repo), digestWithIgnored)
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("managed-state exclusion is exact-prefix and containment safe (no false prefix, traversal or symlink escape)", () => {
  const fixture = makeRepo()
  try {
    const baseDigest = workingTreeDigest(fixture.repo)
    // False prefixes and unmanaged/activation/profile paths remain subject.
    for (const [rel, content] of [
      [".peritia/profile.json", '{"version":1}\n'],
      [".peritia/activation/backup.json", '{"activation":1}\n'],
      [".peritia/evidence-other/entry.json", "{}\n"],
      [".peritia/evidencex/file.txt", "x"],
      [".peritia/reports-old/x.json", "{}\n"],
      [".peritia/statex/y", "y"],
    ]) {
      const file = join(fixture.repo, rel)
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(file, content)
      const nextDigest = workingTreeDigest(fixture.repo)
      assert.notEqual(nextDigest, baseDigest, rel)
      assert.equal(scanWorkingTree(fixture.repo).paths.includes(rel), true, rel)
      unlinkSync(file)
    }
    assert.equal(workingTreeDigest(fixture.repo), baseDigest)

    // A symlink at a managed path or ancestor is never excluded from subject.
    const outside = join(fixture.temp, "outside")
    mkdirSync(join(outside, "evidence"), { recursive: true })
    writeFileSync(join(outside, "evidence", "x.json"), "{}\n")
    mkdirSync(join(fixture.repo, ".peritia"), { recursive: true })
    const linkPath = join(fixture.repo, ".peritia", "evidence")
    symlinkSync(join(outside, "evidence"), linkPath)
    const withSymlinkDigest = workingTreeDigest(fixture.repo)
    assert.notEqual(withSymlinkDigest, baseDigest)
    const symlinkScan = scanWorkingTree(fixture.repo)
    assert.equal(symlinkScan.paths.includes(".peritia/evidence"), true)
    assert.equal(symlinkScan.entries.some((entry) => entry[0] === ".peritia/evidence" && entry[1] === "symlink"), true)
    // Changing the symlink target changes the subject digest.
    unlinkSync(linkPath)
    symlinkSync(outside, linkPath)
    assert.notEqual(workingTreeDigest(fixture.repo), withSymlinkDigest)

    // A symlinked `.peritia` ancestor cannot hide a managed-prefix path.
    unlinkSync(linkPath)
    rmSync(join(fixture.repo, ".peritia"), { recursive: true, force: true })
    const fakePeritia = join(fixture.temp, "fake-peritia")
    mkdirSync(join(fakePeritia, "evidence"), { recursive: true })
    writeFileSync(join(fakePeritia, "evidence", "hidden.json"), "{}\n")
    symlinkSync(fakePeritia, join(fixture.repo, ".peritia"))
    const withAncestorLink = workingTreeDigest(fixture.repo)
    assert.notEqual(withAncestorLink, baseDigest)
    assert.equal(
      scanWorkingTree(fixture.repo).entries.some((entry) => entry[0] === ".peritia" && entry[1] === "symlink"),
      true,
    )
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("S2 descriptor extensions normalize sorted copies, validate closed fields and change policy digest", () => {
  const specDigest = `sha256:${"a".repeat(64)}`
  const base = { id: "x", command: "node", args: ["-e", "0"], required: true }
  const normalized = normalizeCheckDescriptors([
    {
      ...base,
      env_allowlist: ["B_VAR", "A_VAR"],
      oracle: { kind: "exit_codes", accepted_exit_codes: [5, 0, 2] },
      isolation: "required",
      dependency_paths: ["src/b.js", "./src/a.js"],
      input_paths: [],
    },
  ])[0]
  assert.deepEqual(normalized.env_allowlist, ["A_VAR", "B_VAR"])
  assert.deepEqual([...normalized.oracle.accepted_exit_codes], [0, 2, 5])
  assert.equal(Object.isFrozen(normalized.oracle), true)
  assert.equal(normalized.isolation, "required")
  assert.deepEqual(normalized.dependency_paths, ["src/a.js", "src/b.js"])
  assert.deepEqual(normalized.input_paths, [])
  const plain = normalizeCheckDescriptors([base])[0]
  for (const field of ["env_allowlist", "oracle", "isolation", "dependency_paths", "input_paths"]) {
    assert.equal(field in plain, false, `${field} omitted when not supplied`)
  }
  const baseline = reviewPolicyDigest(specDigest, [base])
  for (const patch of [
    { env_allowlist: [] },
    { oracle: { kind: "exit_codes", accepted_exit_codes: [0] } },
    { isolation: "none" },
    { dependency_paths: [] },
    { input_paths: [] },
  ]) {
    assert.notEqual(
      reviewPolicyDigest(specDigest, [{ ...base, ...patch }]),
      baseline,
      `policy digest changes when ${Object.keys(patch)[0]} is supplied`,
    )
  }
  assert.throws(
    () => normalizeCheckDescriptors([{ ...base, env_allowlist: "A" }]),
    /env_allowlist/,
  )
  assert.throws(
    () => normalizeCheckDescriptors([{ ...base, env_allowlist: ["A", "A"] }]),
    /env_allowlist/,
  )
  assert.throws(
    () => normalizeCheckDescriptors([{ ...base, env_allowlist: ["9BAD"] }]),
    /env_allowlist/,
  )
  assert.throws(
    () => normalizeCheckDescriptors([{ ...base, env_allowlist: [""] }]),
    /env_allowlist/,
  )
  assert.throws(
    () =>
      normalizeCheckDescriptors([
        { ...base, oracle: { kind: "exit_codes", accepted_exit_codes: [] } },
      ]),
    /oracle/,
  )
  assert.throws(
    () => normalizeCheckDescriptors([{ ...base, oracle: { kind: "exit_codes" } }]),
    /oracle/,
  )
  for (const invalid of ["sandbox", "", null, true]) {
    assert.throws(
      () => normalizeCheckDescriptors([{ ...base, isolation: invalid }]),
      /isolation/,
    )
  }
  for (const field of ["dependency_paths", "input_paths"]) {
    for (const invalid of [
      "src/a.js",
      ["/abs/path"],
      ["../escape"],
      ["."],
      ["bad\u0000path"],
      [""],
      ["src/a.js", "./src/a.js"],
    ]) {
      assert.throws(
        () => normalizeCheckDescriptors([{ ...base, [field]: invalid }]),
        new RegExp(field),
        `${field} rejects ${JSON.stringify(invalid)}`,
      )
    }
  }
})

test("environment allowlist isolates child env, inherit discloses, and identity hashes values only", () => {
  const fixture = makeRepo()
  const previousAllow = process.env.S2_ALLOW_VALUE
  const previousDeny = process.env.S2_DENY_VALUE
  try {
    process.env.S2_ALLOW_VALUE = "s2-allow-secret-value"
    process.env.S2_DENY_VALUE = "s2-deny-secret-value"
    const allowScript =
      "if (process.env.S2_ALLOW_VALUE !== 's2-allow-secret-value') process.exit(4);" +
      "if (process.env.S2_DENY_VALUE !== undefined) process.exit(5);" +
      "if (Object.keys(process.env).length !== 1) process.exit(6);"
    const inheritScript =
      "if (process.env.S2_ALLOW_VALUE !== 's2-allow-secret-value') process.exit(7);" +
      "if (process.env.S2_DENY_VALUE !== 's2-deny-secret-value') process.exit(8);"
    const result = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks: [
        nodeCheck("allow-check", allowScript, {
          effect_class: "read_only",
          env_allowlist: ["S2_MISSING_VALUE", "S2_ALLOW_VALUE"],
        }),
        nodeCheck("inherit-check", inheritScript, { effect_class: "read_only" }),
      ],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-env",
    })
    assert.equal(result.collection.status, "complete")
    const inheritedReasons = result.collection.reasons.filter(
      (reason) => reason.code === "environment_inherited",
    )
    assert.equal(inheritedReasons.length, 1)
    assert.equal(inheritedReasons[0].predicate, "inherit-check")
    assert.equal(inheritedReasons[0].mode, "inherit")
    assert.equal(result.collection.facts.length, 2)
    const allowFact = result.collection.facts.find((fact) => fact.check_id === "allow-check")
    const inheritFact = result.collection.facts.find((fact) => fact.check_id === "inherit-check")
    assert.equal(allowFact.environment.mode, "allowlist")
    assert.equal(allowFact.environment.count, 1)
    assert.equal(inheritFact.environment.mode, "inherit")
    assert.ok(inheritFact.environment.count >= 2)
    assert.match(allowFact.environment.digest, /^sha256:[a-f0-9]{64}$/)
    assert.notEqual(allowFact.environment.digest, inheritFact.environment.digest)
    for (const fact of [allowFact, inheritFact]) {
      assert.deepEqual(Object.keys(fact.environment).sort(), ["count", "digest", "mode"])
      const receipt = receiptFor(result, fact.check_id)
      assert.equal(receipt.execution_identity.environment, fact.environment.digest)
      assert.equal(receipt.execution_identity.isolation, "none")
      const envInput = receipt.inputs.find((input) => input.ref === `environment:${fact.check_id}`)
      assert.equal(envInput?.digest, fact.environment.digest)
    }
    const serialized = JSON.stringify(result.collection.facts)
    assert.equal(serialized.includes("s2-allow-secret-value"), false)
    assert.equal(serialized.includes("s2-deny-secret-value"), false)
  } finally {
    if (previousAllow === undefined) delete process.env.S2_ALLOW_VALUE
    else process.env.S2_ALLOW_VALUE = previousAllow
    if (previousDeny === undefined) delete process.env.S2_DENY_VALUE
    else process.env.S2_DENY_VALUE = previousDeny
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("runtime approval, isolation refusal and approved execution keep incomplete reasons with no receipt or fact", () => {
  const fixture = makeRepo()
  try {
    const approvalScript = "require('node:fs').appendFileSync('ignored/approval-ran', 'x')"
    const isolationScript = "require('node:fs').appendFileSync('ignored/isolation-ran', 'x')"
    const refused = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks: [
        nodeCheck("approval-needed", approvalScript, {
          approval: true,
          effect_class: "writes_ignored",
        }),
        nodeCheck("isolation-required", isolationScript, {
          isolation: "required",
          effect_class: "writes_ignored",
        }),
        nodeCheck("later", "process.exit(0)", { effect_class: "read_only" }),
      ],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-refusals",
    })
    assert.equal(refused.collection.status, "incomplete")
    assert.deepEqual(refused.collection.executed_ids, ["later"])
    assert.equal(refused.collection.facts.length, 1)
    assert.equal(refused.collection.facts[0].check_id, "later")
    assert.deepEqual(refused.packet.evidence.map((entry) => entry.id), ["receipt-check-later"])
    assert.ok(
      refused.collection.reasons.some(
        (reason) =>
          reason.code === "approval_required_not_granted" &&
          reason.predicate === "approval-needed",
      ),
    )
    assert.ok(
      refused.collection.reasons.some(
        (reason) =>
          reason.code === "isolation_unavailable" &&
          reason.predicate === "isolation-required",
      ),
    )
    assert.equal(existsSync(join(fixture.repo, "ignored/approval-ran")), false)
    assert.equal(existsSync(join(fixture.repo, "ignored/isolation-ran")), false)
    for (const receipt of refused.packet.evidence) {
      for (const outcome of receipt.results) {
        assert.equal(["pass", "fail", "error"].includes(outcome.result), true)
      }
    }

    const approved = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks: [
        nodeCheck("approval-needed", approvalScript, {
          approval: true,
          effect_class: "writes_ignored",
        }),
      ],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-approved",
      approved: true,
    })
    assert.equal(approved.collection.status, "complete")
    assert.deepEqual(approved.collection.executed_ids, ["approval-needed"])
    assert.deepEqual(approved.packet.checks, [
      { id: "approval-needed", required: true, approval: true },
    ])
    assert.equal(receiptFor(approved, "approval-needed").results[0].result, "pass")
    assert.equal(approved.collection.facts.length, 1)
    assert.equal(readFileSync(join(fixture.repo, "ignored/approval-ran"), "utf8"), "x")

    assert.throws(
      () =>
        collectReviewPacket({
          repoRoot: fixture.repo,
          base: fixture.base,
          head: fixture.head,
          specPath: fixture.specPath,
          checks: [],
          trustedProducers: [PRODUCER],
          createdAt: CREATED,
          approved: "yes",
        }),
      /approved must be boolean/,
    )
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("exit-code oracle defaults/custom codes govern pass/fail while spawn failures stay error", () => {
  const fixture = makeRepo()
  try {
    const customOracle = { kind: "exit_codes", accepted_exit_codes: [3, 0] }
    const result = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks: [
        nodeCheck("default-pass", "process.exit(0)", { effect_class: "read_only" }),
        nodeCheck("default-fail", "process.exit(3)", { effect_class: "read_only" }),
        nodeCheck("custom-pass", "process.exit(3)", {
          effect_class: "read_only",
          oracle: customOracle,
        }),
        nodeCheck("custom-fail", "process.exit(5)", {
          effect_class: "read_only",
          oracle: customOracle,
        }),
        {
          id: "spawn-error",
          command: "peritia-missing-oracle-tool-xyz",
          args: [],
          required: false,
          effect_class: "read_only",
          oracle: customOracle,
        },
      ],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-oracles",
    })
    assert.equal(result.collection.status, "complete")
    const outcomes = Object.fromEntries(
      result.packet.evidence.map((receipt) => [
        receipt.results[0].id,
        { result: receipt.results[0].result, message: receipt.results[0].message },
      ]),
    )
    assert.deepEqual(outcomes["default-pass"], { result: "pass", message: "exit 0" })
    assert.deepEqual(outcomes["default-fail"], { result: "fail", message: "exit 3" })
    assert.deepEqual(outcomes["custom-pass"], { result: "pass", message: "exit 3" })
    assert.deepEqual(outcomes["custom-fail"], { result: "fail", message: "exit 5" })
    assert.equal(outcomes["spawn-error"].result, "error")
    assert.match(outcomes["spawn-error"].message, /spawn error ENOENT/)

    const defaultReceipt = receiptFor(result, "default-pass")
    assert.equal(defaultReceipt.grading_identity.oracle_assertions, "exit==0")
    assert.equal(defaultReceipt.grading_identity.scoring_policy, "exit-status")
    const customReceipt = receiptFor(result, "custom-pass")
    assert.equal(customReceipt.grading_identity.oracle_assertions, "exit in [0,3]")
    assert.equal(customReceipt.grading_identity.scoring_policy, "exit-status")
    assert.deepEqual(customReceipt.inputs.map((input) => input.ref), [
      "command:custom-pass",
      "effect_class:custom-pass",
      "stdout:custom-pass",
      "stderr:custom-pass",
      "result:custom-pass",
      "oracle:custom-pass",
      "isolation:custom-pass",
      "tool:custom-pass",
      "environment:custom-pass",
    ])
    assert.equal(
      customReceipt.inputs.find((input) => input.ref === "oracle:custom-pass").digest,
      digestOf({
        domain: "check-oracle",
        oracle: { kind: "exit_codes", accepted_exit_codes: [0, 3] },
      }),
    )
    const facts = new Map(result.collection.facts.map((fact) => [fact.check_id, fact]))
    assert.deepEqual(
      [...facts.get("default-pass").oracle.accepted_exit_codes],
      [0],
    )
    assert.equal(facts.get("default-pass").oracle_assertions, "exit==0")
    assert.deepEqual(
      [...facts.get("custom-pass").oracle.accepted_exit_codes],
      [0, 3],
    )
    assert.equal(facts.get("custom-pass").oracle_assertions, "exit in [0,3]")
    assert.equal(facts.get("spawn-error").outcome, "error")
    assert.equal(facts.get("spawn-error").exit_status, null)
    assert.equal(facts.get("spawn-error").oracle_assertions, "exit in [0,3]")
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("declared dependency/input paths observe bounded identity and feed closure and receipts", () => {
  const fixture = makeRepo()
  try {
    const dependencyFiles = ["docs/specs/SPEC-9001-demo.md", "src/a.js"]
    const inputFile = "src/b.js"
    const result = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks: [
        nodeCheck("observed", "process.exit(0)", {
          effect_class: "read_only",
          dependency_paths: ["src/a.js", "docs/specs/SPEC-9001-demo.md"],
          input_paths: [inputFile],
        }),
      ],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-declared-inputs",
    })
    assert.equal(result.collection.status, "complete")
    const fact = result.collection.facts[0]
    assert.equal(fact.dependency.declared, true)
    assert.deepEqual(
      fact.dependency.entries.map((entry) => entry.path),
      [...dependencyFiles].sort(),
    )
    for (const entry of fact.dependency.entries) {
      const bytes = readFileSync(join(fixture.repo, entry.path))
      assert.equal(entry.digest, sha256Text(bytes))
      assert.equal(entry.bytes, bytes.length)
    }
    assert.deepEqual(fact.inputs.entries.map((entry) => entry.path), [inputFile])
    const inputBytes = readFileSync(join(fixture.repo, inputFile))
    assert.deepEqual(fact.inputs.entries[0], {
      path: inputFile,
      digest: sha256Text(inputBytes),
      bytes: inputBytes.length,
    })
    assert.equal(
      result.collection.closure.dependency_identity,
      `observed:${digestOf({
        domain: "check-closure-dependency",
        entries: [{ check_id: "observed", digest: fact.dependency.digest }],
      })}`,
    )
    assert.equal(
      result.collection.closure.ignored_relevant_closure,
      `observed:${digestOf({
        domain: "check-closure-inputs",
        entries: [{ check_id: "observed", digest: fact.inputs.digest }],
      })}`,
    )
    assert.ok(reasonCodes(result).includes("dependency_identity_observed"))
    assert.ok(reasonCodes(result).includes("relevant_input_closure_observed"))
    assert.equal(reasonCodes(result).includes("dependency_identity_unknown"), false)
    assert.equal(reasonCodes(result).includes("ignored_input_closure_unknown"), false)
    const receipt = receiptFor(result, "observed")
    const refs = receipt.inputs.map((input) => input.ref)
    assert.deepEqual(refs.slice(-2), ["dependency:observed", "inputs:observed"])
    assert.equal(
      receipt.inputs.find((input) => input.ref === "dependency:observed").digest,
      fact.dependency.digest,
    )
    assert.equal(
      receipt.inputs.find((input) => input.ref === "inputs:observed").digest,
      fact.inputs.digest,
    )

    const emptyDeclared = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks: [
        nodeCheck("empty-declared", "process.exit(0)", {
          effect_class: "read_only",
          dependency_paths: [],
          input_paths: [],
        }),
      ],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-empty-declared",
    })
    assert.equal(emptyDeclared.collection.status, "complete")
    const emptyFact = emptyDeclared.collection.facts[0]
    assert.equal(emptyFact.dependency.declared, true)
    assert.deepEqual(emptyFact.dependency.entries, [])
    assert.match(emptyFact.dependency.digest, /^sha256:[a-f0-9]{64}$/)
    assert.equal(emptyFact.inputs.declared, true)
    assert.deepEqual(emptyFact.inputs.entries, [])
    assert.match(emptyFact.inputs.digest, /^sha256:[a-f0-9]{64}$/)
    assert.match(emptyDeclared.collection.closure.dependency_identity, /^observed:/)
    assert.match(emptyDeclared.collection.closure.ignored_relevant_closure, /^observed:/)
    const emptyRefs = receiptFor(emptyDeclared, "empty-declared").inputs.map((input) => input.ref)
    assert.deepEqual(emptyRefs.slice(-2), ["dependency:empty-declared", "inputs:empty-declared"])
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("declared input failures are explicit sorted reasons with no execution, receipt or fact", () => {
  const fixture = makeRepo()
  try {
    const outside = join(fixture.temp, "outside-input.txt")
    writeFileSync(outside, "outside\n")
    symlinkSync(outside, join(fixture.repo, "ignored/link-outside"))
    const failingScript = (name) =>
      `require('node:fs').appendFileSync('ignored/ran-${name}', 'x')`
    const result = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks: [
        nodeCheck("missing-inputs", failingScript("missing"), {
          effect_class: "read_only",
          dependency_paths: ["missing-dep.txt"],
          input_paths: ["missing-input.txt"],
        }),
        nodeCheck("symlink-input", failingScript("symlink"), {
          effect_class: "read_only",
          input_paths: ["ignored/link-outside"],
        }),
        nodeCheck("directory-input", failingScript("directory"), {
          effect_class: "read_only",
          dependency_paths: ["src"],
        }),
        nodeCheck("precondition-input", failingScript("precondition"), {
          effect_class: "read_only",
          approval: true,
          isolation: "required",
          input_paths: ["missing-precondition.txt"],
        }),
        nodeCheck("after-failures", "process.exit(0)", { effect_class: "read_only" }),
      ],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-input-failures",
    })
    assert.equal(result.collection.status, "incomplete")
    assert.deepEqual(result.collection.executed_ids, ["after-failures"])
    assert.deepEqual(result.packet.evidence.map((entry) => entry.id), [
      "receipt-check-after-failures",
    ])
    assert.equal(result.collection.facts.length, 1)
    assert.equal(result.collection.facts[0].check_id, "after-failures")
    const missingReasons = result.collection.reasons.filter(
      (reason) =>
        reason.predicate === "missing-inputs" && reason.code === "descriptor_input_missing",
    )
    assert.deepEqual(
      missingReasons.map((reason) => [reason.kind, reason.path]),
      [
        ["dependency", "missing-dep.txt"],
        ["input", "missing-input.txt"],
      ],
    )
    const symlinkReason = result.collection.reasons.find(
      (reason) =>
        reason.predicate === "symlink-input" &&
        reason.code === "descriptor_input_unverified",
    )
    assert.equal(symlinkReason.code, "descriptor_input_unverified")
    assert.equal(symlinkReason.kind, "input")
    assert.equal(symlinkReason.path, "ignored/link-outside")
    assert.match(symlinkReason.message, /escapes repository/)
    const directoryReason = result.collection.reasons.find(
      (reason) =>
        reason.predicate === "directory-input" &&
        reason.code === "descriptor_input_unverified",
    )
    assert.equal(directoryReason.code, "descriptor_input_unverified")
    assert.equal(directoryReason.kind, "dependency")
    assert.equal(directoryReason.path, "src")
    assert.match(directoryReason.message, /directory/)
    const preconditionReasons = result.collection.reasons.filter(
      (reason) =>
        reason.predicate === "precondition-input" &&
        reason.code.startsWith("descriptor_input_"),
    )
    assert.deepEqual(
      preconditionReasons.map((reason) => [reason.code, reason.path]),
      [["descriptor_input_missing", "missing-precondition.txt"]],
    )
    for (const name of ["missing", "symlink", "directory", "precondition"]) {
      assert.equal(existsSync(join(fixture.repo, `ignored/ran-${name}`)), false)
      assert.equal(
        result.packet.evidence.some((entry) => entry.id === `receipt-check-${name}`),
        false,
      )
      assert.equal(
        result.collection.facts.some((fact) => fact.check_id === name),
        false,
      )
    }
    for (const receipt of result.packet.evidence) {
      for (const outcome of receipt.results) {
        assert.equal(["pass", "fail", "error"].includes(outcome.result), true)
      }
    }
    assert.equal(validatePacket(result.packet).ok, true)
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("unreadable declared input is distinguished from missing and refuses execution", (t) => {
  if (process.getuid && process.getuid() === 0) {
    t.skip("chmod-based unreadable fixtures are bypassed as root")
    return
  }
  const fixture = makeRepo()
  const secret = join(fixture.repo, "ignored/secret-unreadable.txt")
  try {
    writeFileSync(secret, "secret\n")
    chmodSync(secret, 0o000)
    const result = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks: [
        nodeCheck("unreadable-input", "process.exit(0)", {
          effect_class: "read_only",
          dependency_paths: ["ignored/secret-unreadable.txt"],
        }),
      ],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-unreadable-input",
    })
    assert.equal(result.collection.status, "incomplete")
    assert.deepEqual(result.collection.executed_ids, [])
    assert.equal(result.packet.evidence.length, 0)
    assert.deepEqual(result.collection.facts, [])
    const reason = result.collection.reasons.find(
      (entry) => entry.code === "descriptor_input_unreadable",
    )
    assert.ok(reason)
    assert.equal(reason.predicate, "unreadable-input")
    assert.equal(reason.kind, "dependency")
    assert.equal(reason.path, "ignored/secret-unreadable.txt")
    assert.match(reason.message, /EACCES|unreadable/)
    assert.equal(validatePacket(result.packet).ok, true)
  } finally {
    try {
      chmodSync(secret, 0o644)
    } catch {}
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("tool identity observes resolved paths and reports/preserves explicit unknown identity", () => {
  const fixture = makeRepo()
  try {
    const observed = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks: [nodeCheck("observed-tool", "process.exit(0)", { effect_class: "read_only" })],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-tool-observed",
    })
    assert.equal(observed.collection.status, "complete")
    const observedFact = observed.collection.facts[0]
    assert.equal(observedFact.tool.command, process.execPath)
    assert.equal(observedFact.tool.resolved_path, realpathSync(process.execPath))
    assert.match(observed.collection.closure.tool_identity, /^observed:/)
    assert.ok(reasonCodes(observed).includes("tool_identity_observed"))
    assert.equal(reasonCodes(observed).includes("tool_identity_unknown"), false)

    const unresolvedCheck = {
      id: "unresolved-tool",
      command: "peritia-missing-tool-xyz",
      args: [],
      required: false,
      effect_class: "read_only",
    }
    const unresolved = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks: [unresolvedCheck],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-tool-unresolved",
    })
    assert.equal(unresolved.collection.status, "complete")
    const unresolvedFact = unresolved.collection.facts[0]
    assert.equal(unresolvedFact.tool.resolved_path, null)
    assert.equal(unresolvedFact.outcome, "error")
    assert.match(unresolvedFact.message, /spawn error ENOENT/)
    assert.equal(unresolved.collection.closure.tool_identity, "unknown")
    assert.ok(
      unresolved.collection.reasons.some(
        (reason) =>
          reason.code === "tool_identity_unknown" && reason.predicate === "unresolved-tool",
      ),
    )
    const unresolvedReceipt = receiptFor(unresolved, "unresolved-tool")
    const reuseAttempt = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks: [unresolvedCheck],
      existingReceipts: [unresolvedReceipt],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-tool-unresolved",
    })
    assert.equal(reuseAttempt.collection.status, "complete")
    assert.deepEqual(reuseAttempt.collection.executed_ids, ["unresolved-tool"])
    assert.equal(
      reuseAttempt.collection.reasons.some((reason) => reason.code === "reused_receipt"),
      false,
    )
    const blocked = reuseAttempt.collection.reasons.find(
      (reason) =>
        reason.code === "reuse_blocked_identity_unknown" &&
        reason.predicate === "unresolved-tool",
    )
    assert.ok(blocked)
    assert.equal(blocked.receipt, unresolvedReceipt.id)
    assert.equal(blocked.field, "execution_identity")
    assert.equal(blocked.message, "receipt not reused: reuse_blocked_identity_unknown")
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("bare tool resolution searches only the effective PATH (allowlist vs inherit)", () => {
  const fixture = makeRepo()
  const originalPath = process.env.PATH
  try {
    process.env.PATH = `${dirname(process.execPath)}${delimiter}${originalPath ?? ""}`
    const command = basename(process.execPath)
    const result = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks: [
        {
          id: "bare-allow",
          command,
          args: ["-e", "process.exit(0)"],
          required: false,
          effect_class: "read_only",
          env_allowlist: ["PATH"],
        },
        {
          id: "bare-no-path",
          command,
          args: ["-e", "process.exit(0)"],
          required: false,
          effect_class: "read_only",
          env_allowlist: [],
        },
      ],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-bare-tool",
    })
    assert.equal(result.collection.status, "complete")
    const facts = new Map(result.collection.facts.map((fact) => [fact.check_id, fact]))
    assert.equal(facts.get("bare-allow").tool.resolved_path !== null, true)
    assert.equal(facts.get("bare-no-path").tool.resolved_path, null)
    assert.ok(
      result.collection.reasons.some(
        (reason) => reason.code === "tool_identity_unknown" && reason.predicate === "bare-no-path",
      ),
    )
    assert.equal(result.collection.closure.tool_identity, "unknown")
  } finally {
    if (originalPath === undefined) delete process.env.PATH
    else process.env.PATH = originalPath
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("collection.facts is deterministic deep-frozen artifact references and closure identity is observed", () => {
  const fixture = makeRepo()
  try {
    const checks = [
      nodeCheck("z-last", "process.stdout.write('z-out\\n'); process.stderr.write('z-err\\n')", {
        effect_class: "read_only",
      }),
      nodeCheck("a-first", "process.stdout.write('a-out')", { effect_class: "read_only" }),
    ]
    const result = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks,
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-facts",
    })
    assert.equal(result.collection.status, "complete")
    assert.equal(Object.isFrozen(result.collection.facts), true)
    assert.deepEqual(result.collection.facts.map((fact) => fact.check_id), [
      "a-first",
      "z-last",
    ])
    const expectedOutputs = new Map([
      ["a-first", { stdout: "a-out", stderr: "" }],
      ["z-last", { stdout: "z-out\n", stderr: "z-err\n" }],
    ])
    for (const fact of result.collection.facts) {
      for (const value of [
        fact,
        fact.oracle,
        fact.oracle.accepted_exit_codes,
        fact.environment,
        fact.tool,
        fact.dependency,
        fact.dependency.entries,
        fact.inputs,
        fact.stdout,
        fact.stderr,
      ]) {
        assert.equal(Object.isFrozen(value), true)
      }
      const outputs = expectedOutputs.get(fact.check_id)
      assert.deepEqual(fact.stdout, {
        ref: `stdout:${fact.check_id}`,
        digest: sha256Text(outputs.stdout),
        bytes: Buffer.byteLength(outputs.stdout, "utf8"),
      })
      assert.deepEqual(fact.stderr, {
        ref: `stderr:${fact.check_id}`,
        digest: sha256Text(outputs.stderr),
        bytes: Buffer.byteLength(outputs.stderr, "utf8"),
      })
      assert.equal(fact.outcome, "pass")
      assert.equal(fact.message, "exit 0")
      assert.equal(fact.exit_status, 0)
      assert.equal(fact.evidence_basis, "execution")
      assert.equal(fact.isolation, "none")
      assert.equal(fact.scoring_policy, "exit-status")
      const { fact_digest: factDigest, ...withoutDigest } = fact
      assert.equal(factDigest, digestOf({ domain: "check-execution-fact", fact: withoutDigest }))
      const receipt = receiptFor(result, fact.check_id)
      assert.equal(receipt.results[0].result, fact.outcome)
      assert.equal(receipt.results[0].message, fact.message)
      assert.equal(
        receipt.inputs.find((input) => input.ref === `result:${fact.check_id}`).digest,
        digestOf({
          outcome: fact.outcome,
          message: fact.message,
          exit: fact.exit_status,
        }),
      )
      assert.equal(
        receipt.execution_identity.environment,
        fact.environment.digest,
      )
    }
    const envEntries = result.collection.facts.map((fact) => ({
      check_id: fact.check_id,
      digest: fact.environment.digest,
    }))
    assert.equal(
      result.collection.closure.environment_identity,
      `observed:${digestOf({ domain: "check-closure-environment", entries: envEntries })}`,
    )
    const toolEntries = result.collection.facts.map((fact) => ({
      check_id: fact.check_id,
      digest: fact.tool.digest,
    }))
    assert.equal(
      result.collection.closure.tool_identity,
      `observed:${digestOf({ domain: "check-closure-tool", entries: toolEntries })}`,
    )
    assert.equal(result.collection.closure.dependency_identity, "unknown")
    assert.equal(result.collection.closure.ignored_relevant_closure, "unknown")
    assert.equal(result.collection.closure.isolated_workspace, "unavailable")
    assert.equal(result.collection.closure.sandbox, "none")
    const identityCodes = [
      "environment_identity_observed",
      "tool_identity_observed",
      "dependency_identity_unknown",
      "ignored_input_closure_unknown",
    ]
    for (const code of identityCodes) {
      assert.ok(
        result.collection.reasons.some((reason) => reason.code === code),
        `reason ${code}`,
      )
      assert.ok(
        result.collection.disclosures.some((disclosure) => disclosure.code === code),
        `disclosure ${code}`,
      )
    }
    const envReason = result.collection.reasons.find(
      (reason) => reason.code === "environment_identity_observed",
    )
    assert.equal(envReason.environment_identity, result.collection.closure.environment_identity)
    assert.match(envReason.message, /not a sandbox/i)
    const toolReason = result.collection.reasons.find(
      (reason) => reason.code === "tool_identity_observed",
    )
    assert.equal(toolReason.tool_identity, result.collection.closure.tool_identity)
    const depReason = result.collection.reasons.find(
      (reason) => reason.code === "dependency_identity_unknown",
    )
    assert.equal(depReason.dependency_identity, "unknown")
    assert.match(depReason.message, /not a sandbox/i)
    const inputReason = result.collection.reasons.find(
      (reason) => reason.code === "ignored_input_closure_unknown",
    )
    assert.equal(inputReason.ignored_relevant_closure, "unknown")
    assert.equal(
      result.collection.reasons.some((reason) => reason.code === "environment_identity_unknown"),
      false,
    )
    const inherited = result.collection.reasons.filter(
      (reason) => reason.code === "environment_inherited",
    )
    assert.deepEqual(
      inherited.map((reason) => [reason.predicate, reason.mode]),
      [
        ["z-last", "inherit"],
        ["a-first", "inherit"],
      ],
    )
    const serializedFacts = JSON.stringify(result.collection.facts)
    assert.equal(serializedFacts.includes("z-out"), false)
    assert.equal(serializedFacts.includes("a-out"), false)
    assert.equal(serializedFacts.includes("z-err"), false)
    const repeat = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks,
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-facts",
    })
    assert.deepEqual(result, repeat)

    const empty = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks: [],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-empty-facts",
    })
    assert.equal(empty.collection.status, "complete")
    assert.deepEqual(empty.collection.facts, [])
    assert.equal(Object.isFrozen(empty.collection.facts), true)
    assert.equal(empty.collection.closure.environment_identity, "unknown")
    assert.equal(empty.collection.closure.tool_identity, "unknown")
    assert.equal(empty.collection.closure.dependency_identity, "unknown")
    assert.equal(empty.collection.closure.ignored_relevant_closure, "unknown")
    for (const [code, field] of [
      ["environment_identity_unknown", "environment_identity"],
      ["tool_identity_unknown", "tool_identity"],
      ["dependency_identity_unknown", "dependency_identity"],
      ["ignored_input_closure_unknown", "ignored_relevant_closure"],
    ]) {
      const reason = empty.collection.reasons.find((entry) => entry.code === code)
      assert.ok(reason, code)
      assert.equal(reason[field], "unknown")
      assert.match(reason.message, /not a sandbox/i)
    }
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("receipt reuse requires compatible observed identity and accepted basis; legacy/mismatched re-execute fresh", () => {
  const fixture = makeRepo()
  try {
    const countFile = join(fixture.repo, "ignored/run-count")
    const checks = [
      nodeCheck(
        "lint",
        "require('node:fs').appendFileSync('ignored/run-count', 'x')",
        { effect_class: "writes_ignored", accepted_bases: ["execution"] },
      ),
    ]
    const first = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks,
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-compat",
    })
    assert.equal(first.collection.status, "complete")
    assert.equal(readFileSync(countFile, "utf8"), "x")
    assert.equal(first.collection.facts.length, 1)
    const receipt = receiptFor(first, "lint")
    assert.deepEqual(receipt.inputs.map((input) => input.ref), [
      "command:lint",
      "effect_class:lint",
      "stdout:lint",
      "stderr:lint",
      "result:lint",
      "oracle:lint",
      "isolation:lint",
      "tool:lint",
      "environment:lint",
    ])
    assert.equal(receipt.execution_identity.isolation, "none")
    assert.equal(
      receipt.execution_identity.environment,
      first.collection.facts[0].environment.digest,
    )
    assert.equal(receipt.grading_identity.oracle_assertions, "exit==0")
    assert.equal(receipt.grading_identity.scoring_policy, "exit-status")

    const reused = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks,
      existingReceipts: [receipt],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-compat",
    })
    assert.equal(reused.collection.status, "complete")
    assert.equal(readFileSync(countFile, "utf8"), "x")
    assert.ok(
      reused.collection.reasons.some(
        (reason) => reason.code === "reused_receipt" && reason.receipt === receipt.id,
      ),
    )
    assert.deepEqual(reused.collection.executed_ids, [])
    assert.deepEqual(reused.collection.facts, [])
    assert.equal(reused.collection.closure.environment_identity, "unknown")
    assert.equal(reused.collection.closure.tool_identity, "unknown")

    const legacy = JSON.parse(JSON.stringify(receipt))
    legacy.inputs = legacy.inputs.filter((input) =>
      ["command:lint", "effect_class:lint", "stdout:lint", "stderr:lint", "result:lint"].includes(
        input.ref,
      ),
    )
    legacy.execution_identity = {
      ...legacy.execution_identity,
      environment: "unknown",
      isolation: "unknown",
    }
    const legacyResult = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks,
      existingReceipts: [legacy],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-compat",
    })
    assert.equal(legacyResult.collection.status, "complete")
    assert.equal(readFileSync(countFile, "utf8"), "xx")
    assert.deepEqual(legacyResult.collection.executed_ids, ["lint"])
    assert.equal(legacyResult.collection.facts.length, 1)
    assert.equal(
      legacyResult.collection.reasons.some((reason) => reason.code === "reused_receipt"),
      false,
    )
    const legacyReasons = legacyResult.collection.reasons.filter(
      (reason) => reason.receipt === legacy.id,
    )
    assert.ok(
      legacyReasons.some(
        (reason) =>
          reason.code === "reuse_blocked_identity_unknown" &&
          reason.predicate === "lint" &&
          reason.field === "execution_identity",
      ),
    )
    for (const [code, field] of [
      ["receipt_identity_mismatch", "execution_identity.environment"],
      ["receipt_identity_mismatch", "execution_identity.isolation"],
      ["missing_input", "oracle:lint"],
      ["missing_input", "isolation:lint"],
      ["missing_input", "tool:lint"],
      ["missing_input", "environment:lint"],
    ]) {
      assert.ok(
        legacyReasons.some((reason) => reason.code === code && reason.field === field),
        `${code} ${field}`,
      )
    }
    for (const reason of legacyReasons) {
      assert.equal(reason.message, `receipt not reused: ${reason.code}`)
      assert.equal(reason.predicate, "lint")
    }
    assert.equal(validatePacket(legacyResult.packet).ok, true)

    const mismatchedInput = JSON.parse(JSON.stringify(receipt))
    mismatchedInput.inputs = mismatchedInput.inputs.map((input) =>
      input.ref === "environment:lint"
        ? { ref: "environment:lint", digest: `sha256:${"0".repeat(64)}` }
        : input,
    )
    const mismatchedInputResult = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks,
      existingReceipts: [mismatchedInput],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-compat",
    })
    assert.equal(readFileSync(countFile, "utf8"), "xxx")
    const mismatchReason = mismatchedInputResult.collection.reasons.find(
      (reason) => reason.receipt === mismatchedInput.id,
    )
    assert.equal(mismatchReason.code, "mismatched_input")
    assert.equal(mismatchReason.field, "environment:lint")
    assert.equal(mismatchReason.message, "receipt not reused: mismatched_input")

    const mismatchedIdentity = JSON.parse(JSON.stringify(receipt))
    mismatchedIdentity.execution_identity.environment = `sha256:${"1".repeat(64)}`
    const mismatchedIdentityResult = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks,
      existingReceipts: [mismatchedIdentity],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-compat",
    })
    assert.equal(readFileSync(countFile, "utf8"), "xxxx")
    assert.ok(
      mismatchedIdentityResult.collection.reasons.some(
        (reason) =>
          reason.code === "receipt_identity_mismatch" &&
          reason.field === "execution_identity.environment",
      ),
    )

    const rejectedBasis = JSON.parse(JSON.stringify(receipt))
    rejectedBasis.evidence_basis = "replay"
    const basisResult = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks,
      existingReceipts: [rejectedBasis],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-compat",
    })
    assert.equal(readFileSync(countFile, "utf8"), "xxxxx")
    const basisReason = basisResult.collection.reasons.find(
      (reason) => reason.receipt === rejectedBasis.id,
    )
    assert.equal(basisReason.code, "evidence_basis_not_accepted")
    assert.equal(basisReason.field, "evidence_basis")
    assert.equal(basisReason.message, "receipt not reused: evidence_basis_not_accepted")
    assert.equal(validatePacket(basisResult.packet).ok, true)
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("a receipt that fails compatibility for any predicate is excluded whole and all predicates re-execute", () => {
  const fixture = makeRepo()
  try {
    const countFile = join(fixture.repo, "ignored/counter")
    const checks = [
      nodeCheck("a", "require('node:fs').appendFileSync('ignored/counter', 'a')", {
        effect_class: "writes_ignored",
      }),
      nodeCheck("b", "require('node:fs').appendFileSync('ignored/counter', 'b')", {
        effect_class: "writes_ignored",
      }),
    ]
    const first = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks,
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-partial",
    })
    assert.equal(first.collection.status, "complete")
    assert.equal(readFileSync(countFile, "utf8"), "ab")
    const receiptA = receiptFor(first, "a")
    const receiptB = receiptFor(first, "b")
    const combined = {
      ...receiptA,
      id: "receipt-check-combined",
      results: [...receiptA.results, ...receiptB.results],
      inputs: [
        ...receiptA.inputs,
        ...receiptB.inputs.filter((input) => input.ref !== "tool:b"),
      ],
    }
    const second = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks,
      existingReceipts: [combined],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-partial",
    })
    assert.equal(second.collection.status, "complete")
    assert.equal(readFileSync(countFile, "utf8"), "abab")
    assert.deepEqual(second.collection.executed_ids, ["a", "b"])
    assert.equal(second.collection.facts.length, 2)
    assert.equal(
      second.packet.evidence.some((entry) => entry.id === combined.id),
      false,
    )
    assert.equal(
      second.collection.reasons.some((reason) => reason.code === "reused_receipt"),
      false,
    )
    const partialReason = second.collection.reasons.find(
      (reason) => reason.code === "missing_input" && reason.predicate === "b",
    )
    assert.ok(partialReason)
    assert.equal(partialReason.receipt, combined.id)
    assert.equal(partialReason.field, "tool:b")
    assert.equal(validatePacket(second.packet).ok, true)
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})
