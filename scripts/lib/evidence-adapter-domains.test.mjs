// evidence-adapter-domains.test.mjs — model-free domain tests for the SPEC-0202
// typed evidence adapters (git-observation, filesystem-io, store-io) and their
// compatibility wrappers.
//
// Every fixture lives under an isolated OS temp directory and is removed in a
// finally block; no test writes the repository, its .peritia state or global
// host state; no network, npx, shell or model call is involved.

import { test } from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import {
  chmodSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs"
import * as nodeFs from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import boundaryConfig from "../../.dependency-cruiser.mjs"
import * as collectorWrapper from "./review-collector.mjs"
import * as storeWrapper from "./evidence-store-io.mjs"
import * as gitAdapter from "../../src/adapters/evidence/git-observation.ts"
import * as fsAdapter from "../../src/adapters/evidence/filesystem-io.ts"
import * as storeAdapter from "../../src/adapters/evidence/store-io.ts"
import { validateReceipt } from "./evidence-contract.mjs"
import {
  MAX_LIST_ENTRIES_LIMIT,
  TEMP_FILE_PREFIX,
} from "../../src/capabilities/evidence/store.ts"

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(HERE, "../..")
const CREATED = "2026-12-19T00:00:00.000Z"

const COLLECTOR_EXPORTS = [
  "COLLECTOR_VERSION",
  "DEFAULT_TIMEOUT_MS",
  "EFFECT_CLASSES",
  "MAX_OUTPUT_BYTES",
  "MAX_TIMEOUT_MS",
  "PRODUCER",
  "collectReviewPacket",
  "diffFiles",
  "frameEntriesDigest",
  "normalizeCheckDescriptors",
  "parseSpec",
  "resolveCommit",
  "reviewPolicyDigest",
  "reviewedSubjectDigest",
  "scanIgnored",
  "scanWorkingTree",
  "workingTreeDigest",
]

const STORE_EXPORTS = [
  "applyCleanupPlan",
  "applyGitignorePlan",
  "applyMigrationPlan",
  "defaultReviewRunId",
  "exactBytesDigest",
  "getRecord",
  "listOrphans",
  "listRecords",
  "listRuns",
  "loadStoredReviewPacket",
  "observeProjectRoot",
  "planCleanup",
  "planGitignore",
  "planLegacyMigration",
  "publishReviewPacket",
  "putRecord",
  "resolveRecord",
  "serializeStoreJson",
]

function read(rel) {
  return readFileSync(join(REPO, rel), "utf8")
}

function makeTemp(label) {
  const root = realpathSync(mkdtempSync(join(realpathSync(tmpdir()), label)))
  return root
}

function writeFile(root, rel, content) {
  const full = join(root, rel)
  mkdirSync(dirname(full), { recursive: true })
  writeFileSync(full, content)
  return full
}

function git(dir, args) {
  const result = spawnSync("git", args, { cwd: dir, encoding: "utf8" })
  assert.equal(result.status, 0, `git ${args.join(" ")}: ${result.stderr || result.stdout}`)
  return result.stdout.trim()
}

function initRepo(dir) {
  git(dir, ["init", "-q", "-b", "main"])
  git(dir, ["config", "user.email", "test@example.invalid"])
  git(dir, ["config", "user.name", "Test"])
}

function errorWithCode(code, message = code) {
  const error = new Error(message)
  error.code = code
  return error
}

function makeSubjectRepo(label) {
  const temp = makeTemp(label)
  const repo = join(temp, "repo")
  mkdirSync(join(repo, "src"), { recursive: true })
  mkdirSync(join(repo, "docs/specs"), { recursive: true })
  writeFile(repo, ".gitignore", "ignored/\n*.log\n")
  writeFile(
    repo,
    "docs/specs/SPEC-9001-demo.md",
    "---\nid: SPEC-9001\nfiles:\n  - src/\n---\n\n# Demo\n\n## Acceptance Criteria\n\n1. First criterion\n   continued.\n2. Second criterion\n",
  )
  writeFile(repo, "src/a.js", "export const a = 1\n")
  initRepo(repo)
  git(repo, ["add", "."])
  git(repo, ["commit", "-q", "-m", "base"])
  const base = git(repo, ["rev-parse", "HEAD"])
  writeFile(repo, "src/a.js", "export const a = 2\n")
  writeFile(repo, "src/b.js", "export const b = 3\n")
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

function snapshotTree(root) {
  const entries = []
  const walk = (current, rel) => {
    for (const name of readdirSync(current).sort()) {
      const abs = join(current, name)
      const nextRel = rel ? `${rel}/${name}` : name
      const stat = lstatSync(abs)
      if (stat.isSymbolicLink()) entries.push([nextRel, "symlink"])
      else if (stat.isDirectory()) {
        entries.push([nextRel, "dir"])
        walk(abs, nextRel)
      } else entries.push([nextRel, "file", readFileSync(abs, "utf8")])
    }
  }
  walk(root, "")
  return entries
}

function findPinnedDependencyCruiser() {
  let dir = REPO
  while (true) {
    const candidate = join(dir, "node_modules", "dependency-cruiser", "bin", "dependency-cruiser.mjs")
    if (existsSync(candidate)) return candidate
    const parent = dirname(dir)
    if (parent === dir) break
    dir = parent
  }
  throw new Error("pinned local dependency-cruiser was not found under node_modules")
}

test("compatibility wrappers are thin exact re-exports and typed domains keep strict boundaries", () => {
  assert.deepEqual(Object.keys(collectorWrapper).sort(), [...COLLECTOR_EXPORTS].sort())
  assert.deepEqual(Object.keys(storeWrapper).sort(), [...STORE_EXPORTS].sort())
  for (const name of COLLECTOR_EXPORTS) {
    assert.equal(collectorWrapper[name], gitAdapter[name], `collector export ${name} must be the adapter binding`)
  }
  for (const name of STORE_EXPORTS) {
    assert.equal(storeWrapper[name], storeAdapter[name], `store export ${name} must be the adapter binding`)
  }
  assert.equal(Object.isFrozen(collectorWrapper.PRODUCER), true)
  assert.equal(Object.isFrozen(collectorWrapper.EFFECT_CLASSES), true)
  assert.equal(collectorWrapper.COLLECTOR_VERSION, "1.0.0")
  assert.equal(collectorWrapper.PRODUCER.name, "review-collector")
  assert.deepEqual([...collectorWrapper.EFFECT_CLASSES], ["read_only", "writes_ignored", "unknown"])
  assert.equal(collectorWrapper.DEFAULT_TIMEOUT_MS, 120000)
  assert.equal(collectorWrapper.MAX_TIMEOUT_MS, 600000)
  assert.equal(collectorWrapper.MAX_OUTPUT_BYTES, 10 * 1024 * 1024)

  const collectorSource = read("scripts/lib/review-collector.mjs")
  const storeSource = read("scripts/lib/evidence-store-io.mjs")
  assert.doesNotMatch(collectorSource, /export\s+(?:function|class|const)\b/)
  assert.doesNotMatch(storeSource, /export\s+(?:function|class|const)\b/)
  assert.match(collectorSource, /from "\.\.\/\.\.\/src\/adapters\/evidence\/git-observation\.ts"/)
  assert.match(storeSource, /from "\.\.\/\.\.\/src\/adapters\/evidence\/store-io\.ts"/)
  assert.doesNotMatch(collectorSource, /node:(?:fs|child_process|crypto|http|https|net|tls|dgram)/)
  assert.doesNotMatch(storeSource, /\bexecSync\b|\bexecFileSync\b|\bfetch\s*\(|node:(?:http|https|dgram|net|tls)/)
  assert.doesNotMatch(storeSource, /\bDate\.now\b|\bnew Date\b|\bMath\.random\b/)

  const gitSource = read("src/adapters/evidence/git-observation.ts")
  const fsSource = read("src/adapters/evidence/filesystem-io.ts")
  const storeAdapterSource = read("src/adapters/evidence/store-io.ts")
  assert.equal((gitSource.match(/spawnSync\(/g) ?? []).length, 1)
  assert.equal((gitSource.match(/from "node:child_process"/g) ?? []).length, 1)
  for (const [name, source] of [
    ["filesystem-io", fsSource],
    ["store-io", storeAdapterSource],
  ]) {
    assert.doesNotMatch(source, /node:child_process|\bspawnSync\(|\bexecSync\b|\bexecFileSync\b/, name)
    assert.doesNotMatch(source, /node:(?:http|https|dgram|net|tls)/, name)
  }
  for (const [name, source] of [
    ["git-observation", gitSource],
    ["filesystem-io", fsSource],
    ["store-io", storeAdapterSource],
  ]) {
    assert.doesNotMatch(source, /@ts-ignore|@ts-expect-error|:\s*any\b|\bas\s+(?:unknown|any|Record)\b/, name)
    assert.doesNotMatch(source, /\bDate\.now\b|\bnew Date\b|\bMath\.random\b|\bfetch\s*\(/, name)
    assert.doesNotMatch(source, /shell\s*:\s*true/, name)
  }
  assert.match(storeAdapterSource, /from "\.\.\/\.\.\/capabilities\/evidence\/store\.ts"/)
  assert.match(fsSource, /from "\.\.\/\.\.\/capabilities\/evidence\/store\.ts"/)
  assert.match(gitSource, /from "\.\/filesystem-io\.ts"/)

  // Query/context rendering stays pure: the compatibility barrel re-exports
  // only relative context modules, and the modules import only each other and
  // never adapters, effects, clocks, randomness or package/node built-ins.
  const contextBarrelSource = read("src/capabilities/evidence/context.ts")
  const contextModuleNames = readdirSync(join(REPO, "src", "capabilities", "evidence", "context"))
    .filter((name) => name.endsWith(".ts"))
    .sort()
  assert.deepEqual(contextModuleNames, [
    "analyze.ts",
    "assess.ts",
    "contract.ts",
    "handover.ts",
    "normalize.ts",
    "primitives.ts",
    "projections.ts",
    "render.ts",
  ])
  const contextSources = [
    ["context.ts", contextBarrelSource],
    ...contextModuleNames.map((name) => [name, read(`src/capabilities/evidence/context/${name}`)]),
  ]
  assert.doesNotMatch(contextBarrelSource, /^import /m)
  for (const [name, source] of contextSources) {
    assert.doesNotMatch(source, /adapters\/evidence/, name)
    assert.doesNotMatch(source, /\b(?:scripts|skills|docs|evals)\//, name)
    assert.doesNotMatch(source, /\bnode:/, name)
    assert.doesNotMatch(source, /\brequire\s*\(|\bimport\s*\(/, name)
    assert.doesNotMatch(source, /\bprocess\.|\bDate\.now\b|\bnew Date\b|\bMath\.random\b|\bfetch\s*\(/, name)
    assert.doesNotMatch(
      source,
      /\b(?:fs|child_process|http|https|net|tls|dgram|os|worker_threads|cluster|timers|vm|crypto)\b/,
      name,
    )
    for (const match of source.matchAll(/\bfrom\s+["']([^"']+)["']/g)) {
      const specifier = match[1]
      if (name === "context.ts") assert.match(specifier, /^\.\/context\/[a-z]+\.ts$/, name)
      else assert.match(specifier, /^\.\/[a-z]+\.ts$/, name)
    }
  }
})

test("filesystem-io bounds reads and symlink targets and classifies containment/symlink/traversal faults", (t) => {
  const root = makeTemp("evidence-fs-domain-")
  try {
    const project = join(root, "project")
    const outside = join(root, "outside.txt")
    mkdirSync(project, { recursive: true })
    const file = writeFile(project, "small.txt", "abc")
    writeFile(project, "bin.dat", "0123456789")
    writeFile(project, "script.sh", "#!/bin/sh\n")
    chmodSync(join(project, "script.sh"), 0o755)
    symlinkSync(file, join(project, "link"))
    mkdirSync(join(project, "dir"))
    const outsideDir = join(root, "outside")
    mkdirSync(outsideDir)
    writeFile(outsideDir, "escape.txt", "outside\n")
    symlinkSync(outsideDir, join(project, "escape-link"))

    assert.deepEqual(fsAdapter.readFileBytesBounded(file), Buffer.from("abc"))
    assert.throws(
      () => fsAdapter.readFileBytesBounded(join(project, "bin.dat"), 4),
      (error) => error instanceof fsAdapter.EvidenceFilesystemError && error.code === "EFBIG",
    )
    assert.throws(
      () => fsAdapter.readFileBytesBounded(file, 0),
      (error) => error instanceof fsAdapter.EvidenceFilesystemError && error.code === "EINVAL",
    )
    assert.equal(fsAdapter.readlinkPath(join(project, "link")), file)
    assert.throws(
      () => fsAdapter.readlinkPath(join(project, "link"), 2),
      (error) => error instanceof fsAdapter.EvidenceFilesystemError && error.code === "EFBIG",
    )

    const fileObserved = fsAdapter.observePathEntry(file)
    assert.equal(fileObserved.kind, "file")
    assert.equal(fileObserved.mode, "file")
    assert.equal(fileObserved.contentBytes, 3)
    assert.match(fileObserved.digest, /^sha256:[0-9a-f]{64}$/)
    const execObserved = fsAdapter.observePathEntry(join(project, "script.sh"))
    assert.equal(execObserved.kind, "file")
    assert.equal(execObserved.mode, "exec")
    const linkObserved = fsAdapter.observePathEntry(join(project, "link"))
    assert.equal(linkObserved.kind, "symlink")
    assert.equal(fsAdapter.observePathEntry(join(project, "dir")).kind, "directory")
    const missingObserved = fsAdapter.observePathEntry(join(project, "missing.txt"))
    assert.equal(missingObserved.kind, "missing")
    assert.equal(missingObserved.code, "ENOENT")

    if (!(process.getuid && process.getuid() === 0)) {
      const secret = writeFile(project, "secret.txt", "secret")
      chmodSync(secret, 0o000)
      try {
        const unreadable = fsAdapter.observePathEntry(secret)
        assert.equal(unreadable.kind, "unreadable")
        assert.equal(unreadable.code, "EACCES")
      } finally {
        chmodSync(secret, 0o644)
      }
    }

    const rootReal = fsAdapter.realRoot(project)
    const contained = fsAdapter.resolveContainedRealPath(rootReal, "small.txt", "spec")
    assert.equal(contained.exists, true)
    assert.equal(contained.real, file)
    const missingNested = fsAdapter.resolveContainedRealPath(rootReal, "missing-child/file", "spec")
    assert.equal(missingNested.exists, false)
    assert.equal(missingNested.abs, join(project, "missing-child/file"))
    assert.throws(
      () => fsAdapter.resolveContainedRealPath(rootReal, "escape-link/escape.txt", "spec"),
      /spec escapes repository/,
    )
    assert.throws(
      () => fsAdapter.resolveContainedRealPath(rootReal, "../outside.txt", "spec"),
      /spec escapes repository/,
    )
    assert.throws(() => fsAdapter.realRoot(join(root, "missing-repo")), /repository not found/)
    assert.equal(fsAdapter.isInside("/tmp/a", "/tmp/a"), true)
    assert.equal(fsAdapter.isInside("/tmp/a", "/tmp/ab"), false)
    assert.equal(fsAdapter.isInsideRoot("/tmp/a", "/tmp/ab"), false)
    assert.equal(fsAdapter.isInsideRoot("/tmp/a", "/tmp/a/b"), true)
    assert.equal(fsAdapter.fsErrorCode({ code: "" }), "error")
    assert.equal(fsAdapter.storeErrorCode({ code: "" }), "")
    assert.equal(fsAdapter.storeErrorCode({}), null)
    assert.equal(fsAdapter.errorMessageText(errorWithCode("EACCES", "denied")), "denied")
    assert.equal(fsAdapter.isMissingError({ code: "ENOTDIR" }), true)
    assert.equal(fsAdapter.hasSymlinkOrUnverifiableComponent(rootReal, "escape-link/escape.txt"), true)
    assert.equal(fsAdapter.hasSymlinkOrUnverifiableComponent(rootReal, "small.txt"), false)
    assert.equal(fsAdapter.isExcludedManagedState(rootReal, ".peritia/evidence/runs/r/m.json"), true)
    assert.equal(fsAdapter.isExcludedManagedState(rootReal, ".peritia/profile.json"), false)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
  assert.equal(existsSync(root), false, "filesystem fixture must be removed")
})

test("bounded subprocess observation and Git commands expose explicit output, timeout, signal and spawn faults", () => {
  const root = makeTemp("evidence-subprocess-domain-")
  try {
    const pass = gitAdapter.runBoundedCheckProcess(
      process.execPath,
      ["-e", "process.stdout.write('ok'); process.stderr.write('err')"],
      { cwd: root, timeoutMs: 5000, maxOutputBytes: 4096 },
    )
    assert.deepEqual(pass, {
      outcome: "pass",
      message: "exit 0",
      stdout: "ok",
      stderr: "err",
      exit: 0,
    })
    const fail = gitAdapter.runBoundedCheckProcess(process.execPath, ["-e", "process.exit(7)"], {
      cwd: root,
      timeoutMs: 5000,
      maxOutputBytes: 4096,
    })
    assert.equal(fail.outcome, "fail")
    assert.equal(fail.exit, 7)
    assert.equal(fail.message, "exit 7")
    const timeout = gitAdapter.runBoundedCheckProcess(
      process.execPath,
      ["-e", "setTimeout(() => {}, 500)"],
      { cwd: root, timeoutMs: 30, maxOutputBytes: 4096 },
    )
    assert.equal(timeout.outcome, "error")
    assert.equal(timeout.exit, null)
    assert.match(timeout.message, /^timeout after 30ms$/)
    const overflow = gitAdapter.runBoundedCheckProcess(
      process.execPath,
      ["-e", "require('node:fs').writeSync(1, Buffer.alloc(8192, 120))"],
      { cwd: root, timeoutMs: 5000, maxOutputBytes: 1024 },
    )
    assert.equal(overflow.outcome, "error")
    assert.match(overflow.message, /max-buffer overflow: output exceeded 1024 bytes \(ENOBUFS\)/)
    const signal = gitAdapter.runBoundedCheckProcess(
      process.execPath,
      ["-e", "process.kill(process.pid, 'SIGTERM')"],
      { cwd: root, timeoutMs: 5000, maxOutputBytes: 4096 },
    )
    assert.equal(signal.outcome, "error")
    assert.equal(signal.message, "signal SIGTERM")
    const spawnError = gitAdapter.runBoundedCheckProcess("peritia-no-such-command-xyz", [], {
      cwd: root,
      timeoutMs: 5000,
      maxOutputBytes: 4096,
    })
    assert.equal(spawnError.outcome, "error")
    assert.equal(spawnError.message, "spawn error ENOENT")

    const literal = "literal;$(echo pwned) `tick`"
    const noShell = gitAdapter.runBoundedCheckProcess(
      process.execPath,
      ["-e", "process.stdout.write(JSON.stringify(process.argv.slice(1)))", literal],
      { cwd: root, timeoutMs: 5000, maxOutputBytes: 4096 },
    )
    assert.equal(noShell.outcome, "pass")
    assert.deepEqual(JSON.parse(noShell.stdout), [literal])

    initRepo(root)
    writeFile(root, "a.txt", "a\n")
    git(root, ["add", "."])
    git(root, ["commit", "-q", "-m", "base"])
    const version = gitAdapter.runGitCommand({ dir: root, args: ["--version"] })
    assert.equal(version.ok, true)
    assert.equal(version.status, 0)
    assert.match(version.stdout, /^git version /)
    const outside = gitAdapter.runGitCommand({
      dir: root,
      args: ["rev-parse", "--is-inside-work-tree"],
    })
    assert.equal(outside.ok, true)
    assert.equal(outside.status, 0)
    assert.equal(outside.stdout.trim(), "true")
    const badRef = gitAdapter.runGitCommand({
      dir: root,
      args: ["rev-parse", "--verify", "missing-ref^{commit}"],
    })
    assert.equal(badRef.ok, true)
    assert.notEqual(badRef.status, 0)
    assert.ok(badRef.stderr.length > 0)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
  assert.equal(existsSync(root), false, "subprocess fixture must be removed")
})

test("collector Git subject observation is bounded, locale-independent and excludes only managed state", () => {
  const fixture = makeSubjectRepo("evidence-git-subject-")
  try {
    const { repo, base, head, specPath } = fixture
    assert.equal(collectorWrapper.resolveCommit(repo, base), base)
    assert.equal(collectorWrapper.resolveCommit(repo, head), head)
    assert.deepEqual(collectorWrapper.diffFiles(repo, base, head), ["src/a.js", "src/b.js"])
    assert.equal(
      collectorWrapper.resolveCommit(repo, "HEAD"),
      collectorWrapper.resolveCommit(repo, "main"),
    )
    assert.equal(
      collectorWrapper.workingTreeDigest(repo),
      gitAdapter.workingTreeDigest(repo),
      "wrapper and adapter must agree on the working-tree digest",
    )

    const oddNames = [" leading.txt", "trailing .txt", "tab\tname.txt", "line\nbreak.txt", "Z.txt", "a.txt"]
    for (const [index, name] of oddNames.entries()) {
      writeFile(repo, name, `content-${index}\n`)
    }
    git(repo, ["add", "-A"])
    git(repo, ["commit", "-q", "-m", "odd paths"])
    const head2 = git(repo, ["rev-parse", "HEAD"])
    const files = collectorWrapper.diffFiles(repo, base, head2)
    const expectedOdd = [...oddNames].sort((a, b) => (a === b ? 0 : a < b ? -1 : 1))
    assert.deepEqual(files.filter((file) => oddNames.includes(file)), expectedOdd)
    assert.ok(files.includes("line\nbreak.txt"))
    assert.ok(files.includes(" leading.txt"))

    const beforeIgnored = collectorWrapper.scanIgnored(repo)
    writeFile(repo, "ignored/config.json", '{"mode":1}\n')
    const beforeDigest = collectorWrapper.workingTreeDigest(repo)
    writeFile(repo, "ignored/config.json", '{"mode":2}\n')
    assert.equal(collectorWrapper.workingTreeDigest(repo), beforeDigest)
    const afterIgnored = collectorWrapper.scanIgnored(repo)
    assert.ok(afterIgnored.paths.includes("ignored/config.json"))
    assert.notEqual(afterIgnored.digest, beforeIgnored.digest)

    // Managed operational state is excluded from the subject and ignored snapshot.
    writeFile(repo, ".peritia/evidence/runs/run-1/manifest.json", '{"layout_version":"1.0.0"}\n')
    writeFile(repo, ".peritia/profile.json", '{"version":1}\n')
    const managedDigest = collectorWrapper.workingTreeDigest(repo)
    assert.notEqual(managedDigest, beforeDigest, "tracked profile change remains subject")
    writeFile(repo, ".peritia/evidence/runs/run-1/artifacts/packet.json", "{}\n")
    assert.equal(collectorWrapper.workingTreeDigest(repo), managedDigest)
    const scan = collectorWrapper.scanWorkingTree(repo)
    assert.equal(
      scan.paths.some((path) => path.startsWith(".peritia/evidence/")),
      false,
    )
    assert.equal(scan.paths.includes(".peritia/profile.json"), true)

    // Symlink identity hashes the target string, not the target file bytes.
    const outsideA = join(fixture.temp, "outside-a.txt")
    const outsideB = join(fixture.temp, "outside-b.txt")
    writeFile(fixture.temp, "outside-a.txt", "one\n")
    writeFile(fixture.temp, "outside-b.txt", "two\n")
    const link = join(repo, "src/outside-link")
    symlinkSync(outsideA, link)
    const symlinkDigest = collectorWrapper.workingTreeDigest(repo)
    writeFile(fixture.temp, "outside-a.txt", "changed\n")
    assert.equal(collectorWrapper.workingTreeDigest(repo), symlinkDigest)
    unlinkSync(link)
    symlinkSync(outsideB, link)
    assert.notEqual(collectorWrapper.workingTreeDigest(repo), symlinkDigest)

    // Spec parsing reads bounded bytes and rejects traversal/escape.
    const spec = collectorWrapper.parseSpec(repo, specPath)
    assert.equal(spec.id, "SPEC-9001")
    assert.deepEqual(spec.scope, ["src/"])
    assert.equal(spec.criteria.length, 2)
    assert.throws(() => collectorWrapper.parseSpec(repo, "../escape.md"), /escapes repository|repository-relative/)
    const outsideSpec = writeFile(fixture.temp, "outside-spec.md", "---\nid: SPEC-9\nfiles:\n  - src/\n---\n")
    symlinkSync(outsideSpec, join(repo, "docs/specs/escape.md"))
    assert.throws(() => collectorWrapper.parseSpec(repo, "docs/specs/escape.md"), /escapes repository/)
    assert.throws(() => collectorWrapper.parseSpec(repo, "docs/specs/missing.md"), /spec file not found/)

    // Git faults are explicit and distinct.
    const nonRepo = join(fixture.temp, "not-a-repo")
    mkdirSync(nonRepo)
    assert.throws(() => collectorWrapper.resolveCommit(nonRepo, "HEAD"), /git rev-parse.*failed/)
    assert.throws(
      () => collectorWrapper.scanIgnored(nonRepo),
      /git ls-files --others --ignored --exclude-standard -z failed/,
    )
    assert.throws(() => collectorWrapper.resolveCommit(join(fixture.temp, "missing"), "HEAD"), /repository not found/)

    // Locale does not change exact path ordering.
    const script = `import { diffFiles } from ${JSON.stringify(
      new URL("./review-collector.mjs", import.meta.url).href,
    )}; process.stdout.write(JSON.stringify(diffFiles(process.argv[1], process.argv[2], process.argv[3])))`
    const outputs = ["C", "en_US.UTF-8", "tr_TR.UTF-8"].map(
      (locale) =>
        spawnSync(process.execPath, ["--input-type=module", "-e", script, repo, base, head2], {
          encoding: "utf8",
          env: { ...process.env, LC_ALL: locale, LANG: locale },
        }),
    )
    for (const output of outputs) assert.equal(output.status, 0, output.stderr)
    assert.equal(new Set(outputs.map((output) => output.stdout)).size, 1)
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
  assert.equal(existsSync(fixture.temp), false, "git subject fixture must be removed")
})

test("collector descriptors, packet parity and direct-stored behavior preserve authority and negative failures", () => {
  const fixture = makeSubjectRepo("evidence-collector-parity-")
  try {
    const { repo, base, head, specPath } = fixture
    const checks = [nodeCheck("lint", "process.stdout.write('ok')", { effect_class: "read_only" })]
    assert.equal(
      collectorWrapper.normalizeCheckDescriptors(checks)[0].timeoutMs,
      collectorWrapper.DEFAULT_TIMEOUT_MS,
    )
    assert.throws(
      () => collectorWrapper.normalizeCheckDescriptors([{ ...checks[0], shell: true }]),
      /unknown field shell/,
    )
    assert.throws(
      () =>
        collectorWrapper.normalizeCheckDescriptors([
          { ...checks[0], id: "escape", cwd: "../outside" },
        ]),
      /escapes repository|relative path/,
    )
    assert.throws(
      () =>
        collectorWrapper.normalizeCheckDescriptors([
          { ...checks[0], effect_class: "read-write" },
        ]),
      /effect_class must be one of/,
    )

    const first = collectorWrapper.collectReviewPacket({
      repoRoot: repo,
      base,
      head,
      specPath,
      checks,
      trustedProducers: ["review-collector@1.0.0"],
      createdAt: CREATED,
      id: "review-domain-parity",
    })
    const second = collectorWrapper.collectReviewPacket({
      repoRoot: repo,
      base,
      head,
      specPath,
      checks,
      trustedProducers: ["review-collector@1.0.0"],
      createdAt: CREATED,
      id: "review-domain-parity",
    })
    assert.deepEqual(first, second)
    assert.equal(first.collection.status, "complete")
    assert.equal(first.packet.evidence.length, 1)
    assert.equal(first.packet.evidence[0].results[0].result, "pass")

    const runId = storeWrapper.defaultReviewRunId(first.packet)
    const published = storeWrapper.publishReviewPacket({
      project: repo,
      packet: first.packet,
      runId,
      collectionStatus: first.collection.status,
    })
    assert.equal(published.ok, true, JSON.stringify(published))
    assert.equal(published.status, "created")
    const loaded = storeWrapper.loadStoredReviewPacket({ project: repo, reference: `${runId}/packet.json` })
    assert.equal(loaded.ok, true, JSON.stringify(loaded))
    assert.deepEqual(loaded.packet, first.packet)

    const receipt = first.packet.evidence[0]
    const trusted = validateReceipt(receipt, {
      trustedProducers: ["review-collector@1.0.0"],
      subject: first.packet.subject.reviewed_subject_digest,
    })
    assert.equal(trusted.ok, true, JSON.stringify(trusted.errors))
    const untrusted = validateReceipt(loaded.packet.evidence[0], {
      trustedProducers: [],
      subject: loaded.packet.subject.reviewed_subject_digest,
    })
    assert.equal(untrusted.ok, false)
    assert.ok(untrusted.errors.some((error) => error.code === "untrusted_producer"))
    assert.equal(
      validateReceipt(loaded.packet.evidence[0], {
        trustedProducers: ["review-collector@1.0.0"],
        subject: loaded.packet.subject.reviewed_subject_digest,
      }).ok,
      true,
    )

    // Stored tampering/missing/version failures fail closed.
    const packetPath = join(repo, `.peritia/evidence/runs/${runId}/artifacts/packet.json`)
    const originalHeader = "  \"schema_version\": \"1.0.0\","
    const packetText = readFileSync(packetPath, "utf8")
    assert.ok(packetText.includes(originalHeader))
    writeFile(
      repo,
      `.peritia/evidence/runs/${runId}/artifacts/packet.json`,
      packetText.replace(originalHeader, "  \"schema_version\": \"2.0.0\","),
    )
    const tamperedVersion = storeWrapper.loadStoredReviewPacket({
      project: repo,
      reference: `${runId}/packet.json`,
    })
    assert.equal(tamperedVersion.ok, false)
    writeFile(repo, `.peritia/evidence/runs/${runId}/artifacts/packet.json`, packetText)
    writeFile(
      repo,
      `.peritia/evidence/runs/${runId}/artifacts/packet.json`,
      packetText.replace("review-domain-parity", "review-domain-other"),
    )
    const tamperedDigest = storeWrapper.loadStoredReviewPacket({
      project: repo,
      reference: `${runId}/packet.json`,
    })
    assert.equal(tamperedDigest.ok, false)
    assert.equal(tamperedDigest.reason, "digest-mismatch")
    writeFile(repo, `.peritia/evidence/runs/${runId}/artifacts/packet.json`, packetText)
    unlinkSync(join(repo, `.peritia/evidence/runs/${runId}/receipts/receipt-check-lint.json`))
    const missingReceipt = storeWrapper.loadStoredReviewPacket({
      project: repo,
      reference: `${runId}/packet.json`,
    })
    assert.equal(missingReceipt.ok, false)
    assert.equal(missingReceipt.reason, "missing")

    // Descriptor cwd symlink escape is refused before spawning.
    const outside = join(fixture.temp, "outside-cwd")
    mkdirSync(outside)
    symlinkSync(outside, join(repo, "src/escape-cwd"))
    assert.throws(
      () =>
        collectorWrapper.collectReviewPacket({
          repoRoot: repo,
          base,
          head,
          specPath,
          checks: [nodeCheck("escape", "process.exit(0)", { cwd: "src/escape-cwd" })],
          trustedProducers: ["review-collector@1.0.0"],
          createdAt: CREATED,
          id: "review-escape",
        }),
      /escapes repository/,
    )
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
  assert.equal(existsSync(fixture.temp), false, "collector fixture must be removed")
})

test("store-io bounds reads/lists and returns explicit corrupt, missing, conflict, unsupported and containment refusals", () => {
  const temp = makeTemp("evidence-store-domain-")
  try {
    const project = join(temp, "project")
    mkdirSync(project, { recursive: true })

    for (const empty of [
      storeWrapper.listRuns({ project }),
      storeWrapper.listRecords({ project, runId: "run-1", kind: "artifact" }),
      storeWrapper.planCleanup({ project }),
    ]) {
      assert.equal(empty.ok, true, JSON.stringify(empty))
      assert.equal(empty.storePresent, false)
    }
    assert.equal(existsSync(join(project, ".peritia")), false, "read-only calls must not initialize")
    const missingProject = storeWrapper.putRecord({
      project: join(temp, "missing-project"),
      kind: "artifact",
      runId: "run-1",
      ref: "a.json",
      value: { a: 1 },
      cwd: project,
    })
    assert.equal(missingProject.ok, false)
    assert.equal(missingProject.marker, "invalid-project")

    const value = { b: 1, a: 2 }
    const created = storeWrapper.putRecord({
      project,
      kind: "artifact",
      runId: "run-1",
      ref: "record.json",
      value,
    })
    assert.equal(created.ok, true, JSON.stringify(created))
    assert.equal(created.status, "created")
    assert.equal(created.exactByteDigest, storeWrapper.exactBytesDigest(Buffer.from(storeWrapper.serializeStoreJson(value), "utf8")))
    assert.notEqual(created.exactByteDigest, created.canonicalJsonDigest)
    const idempotent = storeWrapper.putRecord({
      project,
      kind: "artifact",
      runId: "run-1",
      ref: "record.json",
      value,
    })
    assert.equal(idempotent.status, "idempotent")
    assert.equal(idempotent.wrote, false)
    const conflict = storeWrapper.putRecord({
      project,
      kind: "artifact",
      runId: "run-1",
      ref: "record.json",
      value: { a: 2, b: 9 },
    })
    assert.equal(conflict.ok, false)
    assert.equal(conflict.reason, "content-conflict")
    assert.equal(conflict.marker, "conflict")

    // Same canonical JSON with different exact bytes is still a conflict.
    const compact = join(project, ".peritia/evidence/runs/run-compact/artifacts/a.json")
    mkdirSync(dirname(compact), { recursive: true })
    writeFileSync(compact, JSON.stringify(value))
    const compactConflict = storeWrapper.putRecord({
      project,
      kind: "artifact",
      runId: "run-compact",
      ref: "a.json",
      value,
    })
    assert.equal(compactConflict.reason, "content-conflict")

    for (const [input, reason] of [
      [{ kind: "artifact", runId: "../escape", ref: "x.json" }, "invalid-path"],
      [{ kind: "artifact", runId: "run-1", ref: "/abs.json" }, "invalid-path"],
      [{ kind: "artifact", runId: "run-1", ref: "../escape.json" }, "invalid-path"],
      [{ kind: "artifact", runId: "run-1", ref: ".git/config" }, "invalid-path"],
      [{ kind: "manifest", runId: "run-1", ref: "extra" }, "invalid-input"],
    ]) {
      const result = storeWrapper.putRecord({ project, value: {}, ...input })
      assert.equal(result.ok, false, JSON.stringify(input))
      assert.equal(result.reason, reason, JSON.stringify(input))
    }

    // Non-JSON values reject before any write or temp residue.
    const circular = {}
    circular.self = circular
    for (const [label, invalid, hint] of [
      ["undefined", undefined, "undefined"],
      ["nan", Number.NaN, "finite"],
      ["circular", circular, "circular"],
      ["date", new Date(CREATED), "plain JSON object"],
    ]) {
      const result = storeWrapper.putRecord({
        project,
        kind: "artifact",
        runId: "run-1",
        ref: "invalid.json",
        value: invalid,
      })
      assert.equal(result.ok, false, label)
      assert.equal(result.reason, "invalid-json", label)
      assert.match(result.detail, new RegExp(hint, "i"), label)
    }
    const artifactsDir = join(project, ".peritia/evidence/runs/run-1/artifacts")
    assert.deepEqual(
      readdirSync(artifactsDir).filter((name) => name.startsWith(TEMP_FILE_PREFIX)),
      [],
    )

    // Bounded read/list behavior.
    const oversized = storeWrapper.putRecord({
      project,
      kind: "artifact",
      runId: "run-1",
      ref: "large.json",
      value: { value: "x".repeat(200) },
    })
    assert.equal(oversized.ok, true, JSON.stringify(oversized))
    const boundedRead = storeWrapper.getRecord({
      project,
      kind: "artifact",
      runId: "run-1",
      ref: "large.json",
      maxBytes: 20,
    })
    assert.equal(boundedRead.ok, false)
    assert.equal(boundedRead.reason, "size-exceeded")
    const boundedWrite = storeWrapper.putRecord({
      project,
      kind: "artifact",
      runId: "run-1",
      ref: "too-big.json",
      value: { value: "x".repeat(200) },
      maxBytes: 20,
    })
    assert.equal(boundedWrite.reason, "size-exceeded")
    assert.equal(existsSync(join(artifactsDir, "too-big.json")), false)
    storeWrapper.putRecord({ project, kind: "artifact", runId: "run-1", ref: "b.json", value: { n: 2 } })
    const listLimited = storeWrapper.listRecords({
      project,
      runId: "run-1",
      kind: "artifact",
      limit: 1,
    })
    assert.equal(listLimited.ok, false)
    assert.equal(listLimited.reason, "list-limit-exceeded")
    assert.equal(listLimited.truncated, true)
    for (const limit of [0, -5, 1.5, "2", MAX_LIST_ENTRIES_LIMIT + 1, Number.NaN]) {
      const badLimit = storeWrapper.listRuns({ project, limit })
      assert.equal(badLimit.ok, false, String(limit))
      assert.equal(badLimit.reason, "invalid-limit")
    }

    // Corrupt, truncated, missing, unsupported, incomplete and lineage refusals.
    const recordPath = join(project, created.path)
    const originalRecord = readFileSync(recordPath, "utf8")
    writeFileSync(recordPath, "{ truncated")
    const corrupt = storeWrapper.getRecord({
      project,
      kind: "artifact",
      runId: "run-1",
      ref: "record.json",
    })
    assert.equal(corrupt.ok, false)
    assert.equal(corrupt.reason, "corrupt")
    writeFileSync(recordPath, originalRecord)
    const missing = storeWrapper.getRecord({
      project,
      kind: "artifact",
      runId: "run-1",
      ref: "absent.json",
    })
    assert.equal(missing.ok, false)
    assert.equal(missing.reason, "missing")

    const receiptDir = join(project, ".peritia/evidence/runs/run-bad/receipts")
    mkdirSync(receiptDir, { recursive: true })
    writeFileSync(
      join(receiptDir, "unsupported.json"),
      storeWrapper.serializeStoreJson({ schema_version: "2.0.0", id: "r" }),
    )
    const unsupportedReceipt = storeWrapper.getRecord({
      project,
      kind: "receipt",
      runId: "run-bad",
      ref: "unsupported.json",
    })
    assert.equal(unsupportedReceipt.ok, false)
    assert.equal(unsupportedReceipt.reason, "unsupported-version")
    writeFileSync(
      join(receiptDir, "lineage.json"),
      storeWrapper.serializeStoreJson({
        schema_version: "1.0.0",
        evidence_basis: "derived_grading",
        derived_from: null,
      }),
    )
    const badLineage = storeWrapper.getRecord({
      project,
      kind: "receipt",
      runId: "run-bad",
      ref: "lineage.json",
    })
    assert.equal(badLineage.ok, false)
    assert.equal(badLineage.reason, "invalid-lineage")

    const manifestDir = join(project, ".peritia/evidence/runs/run-bad")
    writeFileSync(
      join(manifestDir, "manifest.json"),
      storeWrapper.serializeStoreJson({
        layout_version: "9.0.0",
        kind: "review-packet",
        run_id: "run-bad",
        status: "completed",
        created_at: CREATED,
      }),
    )
    const unsupportedLayout = storeWrapper.getRecord({
      project,
      kind: "manifest",
      runId: "run-bad",
    })
    assert.equal(unsupportedLayout.ok, false)
    assert.equal(unsupportedLayout.reason, "unsupported-version")

    // Symlink containment: an outside target is never read or written.
    const outside = join(temp, "outside.json")
    writeFileSync(outside, "{\"outside\":true}\n")
    const escapedProject = join(temp, "escaped-project")
    mkdirSync(join(escapedProject, ".peritia/evidence/runs/run-x/artifacts"), { recursive: true })
    const linkPath = join(escapedProject, ".peritia/evidence/runs/run-x/artifacts/link.json")
    symlinkSync(outside, linkPath)
    const symlinkPut = storeWrapper.putRecord({
      project: escapedProject,
      kind: "artifact",
      runId: "run-x",
      ref: "link.json",
      value: { a: 1 },
    })
    assert.equal(symlinkPut.ok, false)
    assert.equal(symlinkPut.reason, "unsafe-path")
    assert.equal(readFileSync(outside, "utf8"), "{\"outside\":true}\n")
    assert.equal(
      storeWrapper.getRecord({
        project: escapedProject,
        kind: "artifact",
        runId: "run-x",
        ref: "link.json",
      }).reason,
      "unsafe-path",
    )
    const storeLinkProject = join(temp, "store-link-project")
    mkdirSync(storeLinkProject, { recursive: true })
    const outsideStore = join(temp, "outside-store")
    mkdirSync(outsideStore)
    symlinkSync(outsideStore, join(storeLinkProject, ".peritia"))
    const rootLink = storeWrapper.putRecord({
      project: storeLinkProject,
      kind: "artifact",
      runId: "run-1",
      ref: "a.json",
      value: { a: 1 },
    })
    assert.equal(rootLink.ok, false)
    assert.equal(rootLink.reason, "unsafe-path")
    assert.equal(existsSync(join(outsideStore, "evidence")), false)

    // Injected fault seams fail closed with no target or temp leftovers.
    const faultDir = artifactsDir
    const faults = [
      [
        "no-space",
        { write: () => { throw errorWithCode("ENOSPC", "no space") } },
      ],
      [
        "read-only-filesystem",
        { open: () => { throw errorWithCode("EROFS", "read only") } },
      ],
      [
        "durability-unsupported",
        { fsync: () => { throw errorWithCode("EINVAL", "fsync unsupported") } },
      ],
      [
        "permission-denied",
        { open: () => { throw errorWithCode("EACCES", "denied") } },
      ],
    ]
    for (const [expectedReason, effects] of faults) {
      const failed = storeWrapper.putRecord({
        project,
        kind: "artifact",
        runId: "run-1",
        ref: `fault-${expectedReason}.json`,
        value: { a: 1 },
        effects,
      })
      assert.equal(failed.ok, false, expectedReason)
      assert.equal(failed.reason, expectedReason, expectedReason)
      assert.equal(existsSync(join(faultDir, `fault-${expectedReason}.json`)), false)
      assert.deepEqual(
        readdirSync(faultDir).filter((name) => name.startsWith(TEMP_FILE_PREFIX)),
        [],
      )
    }

    // Root observation covers nested explicit/non-git and no HOME fallback.
    const nested = join(project, "nested", "child")
    mkdirSync(nested, { recursive: true })
    const explicit = storeWrapper.observeProjectRoot({ explicitProject: project, cwd: nested })
    assert.equal(explicit.ok, true)
    assert.equal(explicit.root, project)
    assert.equal(explicit.source, "explicit-project")
    const nonGit = storeWrapper.observeProjectRoot({ cwd: nested })
    assert.equal(nonGit.ok, true)
    assert.equal(nonGit.root, nested)
    assert.equal(nonGit.isolation, "non-git")
    assert.equal(storeWrapper.observeProjectRoot({}).reason, "project-root-unavailable")
    assert.equal(storeWrapper.observeProjectRoot({ explicitProject: "" }).reason, "root-invalid")
    assert.equal(
      storeWrapper.observeProjectRoot({ cwd: join(temp, "does-not-exist") }).reason,
      "project-root-unavailable",
    )
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
  assert.equal(existsSync(temp), false, "store fixture must be removed")
})

test("store planners, mutation approvals and migration/gitignore safety stay explicit and revalidated", () => {
  const temp = makeTemp("evidence-store-planners-")
  try {
    const project = join(temp, "project")
    mkdirSync(project, { recursive: true })
    const cacheDir = join(project, ".peritia/cache")
    mkdirSync(cacheDir, { recursive: true })
    writeFile(cacheDir, "free.txt", "free")
    writeFile(cacheDir, "referenced.txt", "ref")
    writeFile(cacheDir, "pinned.txt", "pin")
    const outside = join(temp, "outside.txt")
    writeFile(temp, "outside.txt", "outside")
    symlinkSync(outside, join(cacheDir, "symlink.txt"))
    const orphan = writeFile(
      project,
      `.peritia/evidence/runs/r1/${TEMP_FILE_PREFIX}orphan`,
      "orphan",
    )
    writeFile(project, ".peritia/evidence/runs/r1/artifacts/packet.json", "{\"a\":1}\n")

    const plan = storeWrapper.planCleanup({
      project,
      references: [".peritia/cache/referenced.txt"],
      pinned: [".peritia/cache/pinned.txt"],
    })
    assert.equal(plan.ok, true)
    assert.equal(plan.dryRun, true)
    assert.equal(plan.wrote, false)
    assert.deepEqual(plan.candidates, [
      ".peritia/cache/free.txt",
      `.peritia/evidence/runs/r1/${TEMP_FILE_PREFIX}orphan`,
    ])
    assert.equal(plan.retained.includes(".peritia/cache/referenced.txt"), true)
    assert.equal(plan.retained.includes(".peritia/cache/pinned.txt"), true)
    assert.equal(plan.retained.includes(".peritia/cache/symlink.txt"), true)
    assert.equal(existsSync(join(cacheDir, "free.txt")), true)

    const refused = storeWrapper.applyCleanupPlan({ project, plan, approved: false })
    assert.equal(refused.ok, false)
    assert.equal(refused.reason, "approval-required")
    assert.equal(existsSync(join(cacheDir, "free.txt")), true)
    writeFile(cacheDir, "new.txt", "new")
    const stale = storeWrapper.applyCleanupPlan({
      project,
      plan,
      approved: true,
      references: [".peritia/cache/referenced.txt"],
      pinned: [".peritia/cache/pinned.txt"],
    })
    assert.equal(stale.ok, false)
    assert.equal(stale.reason, "plan-stale")
    assert.equal(existsSync(join(cacheDir, "free.txt")), true)
    assert.equal(existsSync(join(cacheDir, "new.txt")), true)
    const fresh = storeWrapper.planCleanup({
      project,
      references: [".peritia/cache/referenced.txt"],
      pinned: [".peritia/cache/pinned.txt"],
    })
    const applied = storeWrapper.applyCleanupPlan({
      project,
      plan: fresh,
      approved: true,
      references: [".peritia/cache/referenced.txt"],
      pinned: [".peritia/cache/pinned.txt"],
    })
    assert.equal(applied.ok, true)
    assert.deepEqual(applied.deleted, [
      ".peritia/cache/free.txt",
      ".peritia/cache/new.txt",
      `.peritia/evidence/runs/r1/${TEMP_FILE_PREFIX}orphan`,
    ])
    assert.equal(existsSync(join(cacheDir, "free.txt")), false)
    assert.equal(existsSync(outside), true)
    assert.equal(readFileSync(outside, "utf8"), "outside")
    assert.equal(existsSync(orphan), false, "approved cleanup removes the orphaned temp file")

    // Gitignore planning/application: approval, staleness and hazards.
    const gitignoreProject = join(temp, "gitignore-project")
    mkdirSync(gitignoreProject, { recursive: true })
    const original = "# comments stay\nignored/\n*.log\n"
    writeFile(gitignoreProject, ".gitignore", original)
    const gitignorePlan = storeWrapper.planGitignore({ project: gitignoreProject })
    assert.equal(gitignorePlan.ok, true)
    assert.equal(gitignorePlan.changed, true)
    assert.equal(gitignorePlan.wrote, false)
    assert.equal(readFileSync(join(gitignoreProject, ".gitignore"), "utf8"), original)
    const gitignoreRefused = storeWrapper.applyGitignorePlan({
      project: gitignoreProject,
      plan: gitignorePlan,
      approved: false,
    })
    assert.equal(gitignoreRefused.reason, "approval-required")
    writeFile(gitignoreProject, ".gitignore", `${original}# later\n`)
    const gitignoreStale = storeWrapper.applyGitignorePlan({
      project: gitignoreProject,
      plan: gitignorePlan,
      approved: true,
    })
    assert.equal(gitignoreStale.reason, "plan-stale")
    writeFile(gitignoreProject, ".gitignore", original)
    const freshGitignore = storeWrapper.planGitignore({ project: gitignoreProject })
    const gitignoreApplied = storeWrapper.applyGitignorePlan({
      project: gitignoreProject,
      plan: freshGitignore,
      approved: true,
    })
    assert.equal(gitignoreApplied.ok, true)
    assert.equal(gitignoreApplied.wrote, true)
    const gitignoreText = readFileSync(join(gitignoreProject, ".gitignore"), "utf8")
    assert.ok(gitignoreText.startsWith(original))
    assert.match(
      gitignoreText,
      /\.peritia\/evidence\/\n\.peritia\/reports\/\n\.peritia\/state\/\n\.peritia\/cache\/\n$/,
    )
    for (const [name, text, reason] of [
      ["conflict", ".peritia/\n", "conflicting-rule"],
      ["negation", "!.peritia/evidence/\n", "conflicting-rule"],
      ["anchored", "/.peritia/evidence/\n", "anchored-rule-hazard"],
    ]) {
      const hazardProject = join(temp, `hazard-${name}`)
      mkdirSync(hazardProject, { recursive: true })
      writeFile(hazardProject, ".gitignore", text)
      const hazard = storeWrapper.planGitignore({ project: hazardProject })
      assert.equal(hazard.ok, false, name)
      assert.equal(hazard.reason, reason, name)
      assert.equal(readFileSync(join(hazardProject, ".gitignore"), "utf8"), text)
    }
    const nestedProject = join(temp, "nested-gitignore")
    writeFile(nestedProject, ".peritia/foo/.gitignore", "x\n")
    assert.equal(storeWrapper.planGitignore({ project: nestedProject }).reason, "conflicting-rule")
    const symlinkProject = join(temp, "symlink-gitignore")
    mkdirSync(symlinkProject, { recursive: true })
    const realIgnore = writeFile(temp, "real-gitignore", original)
    symlinkSync(realIgnore, join(symlinkProject, ".gitignore"))
    assert.equal(storeWrapper.planGitignore({ project: symlinkProject }).reason, "existing-unreadable")
    assert.equal(readFileSync(realIgnore, "utf8"), original)

    // Legacy migration: dry-run, approval, non-destructive copy, skip, conflict, stale, protected.
    const migrationProject = join(temp, "migration-project")
    writeFile(migrationProject, "legacy/evidence.json", "{\"legacy\":true}\n")
    const entries = [{ source: "legacy/evidence.json", kind: "artifact", runId: "run-1", ref: "legacy.json" }]
    const migrationPlan = storeWrapper.planLegacyMigration({ project: migrationProject, entries })
    assert.equal(migrationPlan.ok, true)
    assert.equal(migrationPlan.dryRun, true)
    assert.deepEqual(migrationPlan.copies, [".peritia/evidence/runs/run-1/artifacts/legacy.json"])
    assert.equal(existsSync(join(migrationProject, ".peritia/evidence/runs/run-1/artifacts/legacy.json")), false)
    assert.equal(
      storeWrapper.applyMigrationPlan({ project: migrationProject, plan: migrationPlan, approved: false }).reason,
      "approval-required",
    )
    const migrated = storeWrapper.applyMigrationPlan({
      project: migrationProject,
      plan: migrationPlan,
      approved: true,
    })
    assert.equal(migrated.ok, true)
    assert.equal(migrated.wrote, true)
    assert.equal(
      readFileSync(join(migrationProject, "legacy/evidence.json"), "utf8"),
      "{\"legacy\":true}\n",
    )
    assert.equal(
      readFileSync(
        join(migrationProject, ".peritia/evidence/runs/run-1/artifacts/legacy.json"),
        "utf8",
      ),
      "{\"legacy\":true}\n",
    )
    const repeatPlan = storeWrapper.planLegacyMigration({ project: migrationProject, entries })
    assert.equal(repeatPlan.entries[0].action, "skip-identical")
    assert.equal(
      storeWrapper.applyMigrationPlan({ project: migrationProject, plan: repeatPlan, approved: true }).wrote,
      false,
    )
    writeFile(migrationProject, "legacy/different.json", "{\"legacy\":false}\n")
    const conflictPlan = storeWrapper.planLegacyMigration({
      project: migrationProject,
      entries: [
        { source: "legacy/evidence.json", kind: "artifact", runId: "run-1", ref: "legacy.json" },
        { source: "legacy/different.json", kind: "artifact", runId: "run-1", ref: "legacy.json" },
      ],
    })
    assert.equal(conflictPlan.conflicts.length, 1)
    assert.equal(
      storeWrapper.applyMigrationPlan({ project: migrationProject, plan: conflictPlan, approved: true }).reason,
      "migration-refused",
    )
    writeFile(migrationProject, "legacy/fresh.json", "{\"fresh\":1}\n")
    const stalePlan = storeWrapper.planLegacyMigration({
      project: migrationProject,
      entries: [{ source: "legacy/fresh.json", kind: "artifact", runId: "run-2", ref: "fresh.json" }],
    })
    writeFile(migrationProject, "legacy/fresh.json", "{\"fresh\":2}\n")
    assert.equal(
      storeWrapper.applyMigrationPlan({ project: migrationProject, plan: stalePlan, approved: true }).reason,
      "plan-stale",
    )
    for (const source of [
      "../escape.json",
      "/abs/legacy.json",
      ".peritia/evidence/runs/run-1/artifacts/legacy.json",
      ".peritia/activation/backup.json",
      "legacy/missing.json",
    ]) {
      const refusedPlan = storeWrapper.planLegacyMigration({
        project: migrationProject,
        entries: [{ source, kind: "artifact", runId: "run-3", ref: "x.json" }],
      })
      assert.equal(refusedPlan.entries[0].action, "refuse", source)
      assert.equal(
        storeWrapper.applyMigrationPlan({ project: migrationProject, plan: refusedPlan, approved: true }).reason,
        "migration-refused",
        source,
      )
    }

    // Interrupted/orphan state is reported without automatic deletion.
    const runList = storeWrapper.listRuns({ project })
    assert.equal(runList.ok, true)
    const reportedOrphan = writeFile(
      project,
      `.peritia/evidence/runs/r1/${TEMP_FILE_PREFIX}reported`,
      "orphan",
    )
    const orphanList = storeWrapper.listOrphans({ project })
    assert.equal(orphanList.ok, true)
    assert.ok(
      orphanList.orphans.some((entry) => entry.path.endsWith(`${TEMP_FILE_PREFIX}reported`)),
    )
    assert.equal(existsSync(reportedOrphan), true)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
  assert.equal(existsSync(temp), false, "planner fixture must be removed")
})

test("dependency-cruiser permits bounded child_process only for git-observation and rejects adapter boundary drift", () => {
  const rules = boundaryConfig.forbidden
  const names = rules.map((rule) => rule.name)
  assert.equal(new Set(names).size, names.length, "rule names must be unique")
  for (const rule of rules) assert.equal(rule.severity, "error", `${rule.name} must be strict`)
  for (const required of [
    "kernel-purity",
    "kernel-inward-only",
    "capability-purity",
    "adapter-purity",
    "evidence-git-observation-effects",
    "cli-library-confinement",
    "no-circular",
    "domain-no-eval-lab",
  ]) {
    assert.ok(names.includes(required), `required rule ${required} must exist`)
  }
  const adapterPurity = rules.find((rule) => rule.name === "adapter-purity")
  assert.equal(adapterPurity.from.path, "^src/adapters/")
  assert.equal(adapterPurity.from.pathNot, "^src/adapters/evidence/git-observation\\.ts$")
  assert.deepEqual(adapterPurity.to.pathNot, [
    "^src/adapters/",
    "^src/capabilities/",
    "^src/kernel/",
    "^crypto$",
    "^node:crypto$",
    "^fs$",
    "^node:fs$",
    "^os$",
    "^node:os$",
    "^path$",
    "^node:path$",
    "^url$",
    "^node:url$",
  ])
  const gitRule = rules.find((rule) => rule.name === "evidence-git-observation-effects")
  assert.equal(gitRule.from.path, "^src/adapters/evidence/git-observation\\.ts$")
  assert.ok(gitRule.to.pathNot.includes("^node:child_process$"))
  assert.ok(!gitRule.to.pathNot.includes("^node:http$"))

  const dcBin = findPinnedDependencyCruiser()
  const root = makeTemp("evidence-adapter-boundary-")
  try {
    const baseFiles = {
      ".dependency-cruiser.mjs": read(".dependency-cruiser.mjs"),
      "tsconfig.json": read("tsconfig.json"),
      "package.json": '{"type":"module"}\n',
      "src/kernel/contracts/a.ts": "export const a = 1\n",
      "src/capabilities/evidence/store.ts": "export const s = 1\n",
      "src/adapters/evidence/filesystem-io.ts":
        'import { readFileSync } from "node:fs"\nimport { s } from "../../capabilities/evidence/store.ts"\nexport const f = () => readFileSync(String(s))\n',
      "src/adapters/evidence/git-observation.ts":
        'import { spawnSync } from "node:child_process"\nimport { createHash } from "node:crypto"\nimport { join } from "node:path"\nimport { f } from "./filesystem-io.ts"\nexport const g = () => join(String(spawnSync), createHash("sha256").update(String(f)).digest("hex"))\n',
      "src/adapters/evidence/store-io.ts":
        'import { g } from "./git-observation.ts"\nexport const s = g\n',
      "src/capabilities/profiles/model.ts": "export const m = 1\n",
      "src/capabilities/profiles/activation/model.ts":
        'import { m } from "../model.ts"\nexport const x = m + 1\n',
    }
    const writeCase = (name, overrides = {}) => {
      const dir = join(root, name)
      for (const [rel, text] of Object.entries({ ...baseFiles, ...overrides })) {
        writeFile(dir, rel, text)
      }
      return dir
    }
    const runBoundary = (cwd) =>
      spawnSync(
        process.execPath,
        [dcBin, "--config", ".dependency-cruiser.mjs", "src"],
        { cwd, encoding: "utf8" },
      )

    const positive = runBoundary(writeCase("positive"))
    assert.equal(positive.status, 0, `${positive.stdout}\n${positive.stderr}`)
    assert.match(`${positive.stdout}${positive.stderr}`, /no dependency violations found/)

    const cases = [
      {
        name: "fs-child-process",
        overrides: {
          "src/adapters/evidence/filesystem-io.ts":
            'import { spawnSync } from "node:child_process"\nexport const bad = spawnSync\n',
        },
        rule: "adapter-purity",
        edge: "adapter-purity: src/adapters/evidence/filesystem-io.ts → child_process",
      },
      {
        name: "git-network",
        overrides: {
          "src/adapters/evidence/git-observation.ts":
            'import { request } from "node:http"\nexport const bad = request\n',
        },
        rule: "evidence-git-observation-effects",
        edge: "evidence-git-observation-effects: src/adapters/evidence/git-observation.ts → http",
      },
      {
        name: "git-script",
        overrides: {
          "scripts/lib/domain.mjs": "export const d = 1\n",
          "src/adapters/evidence/git-observation.ts":
            'import { d } from "../../../scripts/lib/domain.mjs"\nexport const bad = d\n',
        },
        rule: "evidence-git-observation-effects",
        edge:
          "evidence-git-observation-effects: src/adapters/evidence/git-observation.ts → scripts/lib/domain.mjs",
      },
      {
        name: "store-script",
        overrides: {
          "scripts/lib/domain.mjs": "export const d = 1\n",
          "src/adapters/evidence/store-io.ts":
            'import { d } from "../../../scripts/lib/domain.mjs"\nexport const bad = d\n',
        },
        rule: "adapter-purity",
        edge: "adapter-purity: src/adapters/evidence/store-io.ts → scripts/lib/domain.mjs",
      },
      {
        name: "capability-adapter",
        overrides: {
          "src/capabilities/evidence/store.ts":
            'import { g } from "../../adapters/evidence/git-observation.ts"\nexport const bad = g\n',
        },
        rule: "capability-purity",
        edge:
          "capability-purity: src/capabilities/evidence/store.ts → src/adapters/evidence/git-observation.ts",
      },
    ]
    for (const entry of cases) {
      const result = runBoundary(writeCase(entry.name, entry.overrides))
      const output = `${result.stdout ?? ""}${result.stderr ?? ""}`
      assert.notEqual(result.status, 0, `${entry.name} must fail: ${output}`)
      assert.ok(output.includes(entry.edge), `${entry.name} must report ${entry.edge}: ${output}`)
      assert.match(output, new RegExp(`\\berror ${entry.rule}:`), entry.name)
      assert.doesNotMatch(output, /→\s+\.{1,2}\//, `${entry.name} must report resolved targets`)
    }
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
  assert.equal(existsSync(root), false, "boundary fixture must be removed")
})

test("adapter tests leave the repository and global fixtures untouched", () => {
  const repoPeritia = join(REPO, ".peritia")
  const before = existsSync(repoPeritia) ? snapshotTree(repoPeritia) : null
  const root = makeTemp("evidence-adapter-readonly-")
  try {
    const project = join(root, "project")
    mkdirSync(project, { recursive: true })
    const observed = storeWrapper.observeProjectRoot({ explicitProject: project })
    assert.equal(observed.ok, true)
    assert.equal(storeWrapper.observeProjectRoot({ explicitProject: project }).root, observed.root)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
  assert.equal(existsSync(root), false)
  const after = existsSync(repoPeritia) ? snapshotTree(repoPeritia) : null
  assert.deepEqual(after, before, "real repository .peritia state must remain unchanged")
})
