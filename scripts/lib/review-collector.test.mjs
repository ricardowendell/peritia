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
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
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
    assert.ok(readOnly.collection.reasons.some((reason) => reason.code === "environment_identity_unknown"))
    assert.ok(readOnly.collection.reasons.some((reason) => reason.code === "dependency_identity_unknown"))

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
    assert.equal(
      result.collection.reasons.some(
        (reason) => reason.code === "ignored_artifact_written" && reason.predicate === "ignored-change-restore",
      ),
      false,
      "change-and-restore of an ignored path is outside snapshot resolution",
    )
    assert.equal(result.collection.closure.sandbox, "none")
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
