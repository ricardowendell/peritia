// preview-release-readiness.test.mjs — model-free preview-release readiness
// verification and extracted-artifact dogfood trial (SPEC-0211).
//
// Verifies release preconditions (package identity/version, matching CHANGELOG
// section and release tag format through the existing release-archive
// validation; no tag command or remote/publication state is used), builds the
// deterministic archive once from this hardened checkout, verifies
// manifest/checksum/required runtime files (including the evidence-query
// closure) and the exact Commander runtime dependency closure, safely extracts
// it into an isolated OS temp workspace, and dogfoods a consumer journey
// through the extracted archive under an isolated HOME/project/temp and
// minimal PATH with failing npm/npx stubs. Includes a non-vacuous negative
// control (tampered archive/checksum and a missing required evidence-query
// runtime file) and cleans its temporary workspace in finally. No network,
// npm install, global tool, model or paid draw is used and no repository,
// global HOME or real project state is written.

import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  readlinkSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, relative, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"
import {
  ARCHIVE_FORMAT,
  ARCHIVE_FORMAT_VERSION,
  ARCHIVE_LIMITS,
  GZIP_SETTINGS,
  MANIFEST_PATH,
  REQUIRED_RUNTIME_FILES,
  RUNTIME_DEPENDENCY,
  RUNTIME_DEPENDENCY_FILES,
  RUNTIME_LIBRARY_FILES,
  RUNTIME_SCRIPT_FILES,
  ArchiveError,
  buildReleaseArchive,
  canonicalRuntimeDependencyMetadata,
  encodeArchive,
  extractReleaseNotes,
  formatChecksumText,
  safeExtractArchive,
  sha256Hex,
  validateReleaseTag,
  verifyArchiveBytes,
  verifyArchiveFile,
} from "./release-archive.mjs"
import { publishReviewPacket } from "./evidence-store-io.mjs"

const here = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(here, "..", "..")
const EXPECTED_PACKAGE = { name: "agent-skills", version: "1.1.0-preview.1" }
const EVIDENCE_QUERY_RUNTIME = [
  "scripts/evidence-context.mjs",
  "scripts/lib/evidence-context.mjs",
  "scripts/lib/evidence-store-io.mjs",
]
const EVIDENCE_QUERY_LIBRARIES = [
  "scripts/lib/evidence-context.mjs",
  "scripts/lib/evidence-store-io.mjs",
]
const EVIDENCE_SRC_MODULES = [
  "src/cli/main.ts",
  "src/cli/registry.ts",
  "src/cli/errors.ts",
  "src/cli/commands/capabilities.ts",
  "src/cli/evidence-registry.ts",
  "src/cli/commands/evidence.ts",
]

function compareText(a, b) {
  return a < b ? -1 : a > b ? 1 : 0
}

function snapshotTree(dir) {
  const entries = []
  const walk = (current, rel) => {
    if (!existsSync(current)) return
    for (const item of readdirSync(current, { withFileTypes: true }).sort((a, b) => compareText(a.name, b.name))) {
      const full = join(current, item.name)
      const name = rel ? `${rel}/${item.name}` : item.name
      const stat = lstatSync(full)
      if (stat.isSymbolicLink()) entries.push([name, "symlink", readlinkSync(full)])
      else if (stat.isDirectory()) {
        entries.push([name, "dir", stat.mode & 0o777])
        walk(full, name)
      } else entries.push([name, "file", stat.mode & 0o777, sha256Hex(readFileSync(full))])
    }
  }
  walk(dir, "")
  return entries
}

function listFiles(dir, base = dir) {
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...listFiles(full, base))
    else out.push(relative(base, full).split(sep).join("/"))
  }
  return out.sort(compareText)
}

function snapshotRepoGuard(repo) {
  return {
    scripts: snapshotTree(join(repo, "scripts")),
    bin: snapshotTree(join(repo, "bin")),
    peritia: snapshotTree(join(repo, ".peritia")),
    packageJson: sha256Hex(readFileSync(join(repo, "package.json"))),
    changelog: sha256Hex(readFileSync(join(repo, "CHANGELOG.md"))),
    skillsIndex: sha256Hex(readFileSync(join(repo, "skills.index.json"))),
  }
}

function withReadinessWorkspace(fn) {
  const workspace = mkdtempSync(join(tmpdir(), "peritia-preview-release-readiness-"))
  try {
    return fn(workspace)
  } finally {
    rmSync(workspace, { recursive: true, force: true })
    assert.equal(existsSync(workspace), false, "temporary workspace must be removed")
  }
}

function makeIsolatedEnv(workspace) {
  const root = join(workspace, "env")
  const home = join(root, "home")
  const tmp = join(root, "tmp")
  const bin = join(root, "bin")
  for (const dir of [home, tmp, bin]) mkdirSync(dir, { recursive: true })
  const forbiddenLog = join(root, "forbidden-tools.log")
  for (const tool of ["npm", "npx"]) {
    writeFileSync(
      join(bin, tool),
      `#!/bin/sh\necho "${tool} $*" >> "${forbiddenLog}"\nexit 99\n`,
      { mode: 0o755 },
    )
  }
  const env = {
    ...process.env,
    HOME: home,
    XDG_CONFIG_HOME: join(home, ".config"),
    XDG_DATA_HOME: join(home, ".local", "share"),
    XDG_CACHE_HOME: join(home, ".cache"),
    TMPDIR: tmp,
    TMP: tmp,
    TEMP: tmp,
    PATH: bin,
    NO_COLOR: "1",
  }
  for (const key of Object.keys(env)) {
    if (/^(?:OPENCODE|AI_AGENT|GITHUB_TOKEN|GH_TOKEN)/i.test(key)) delete env[key]
  }
  delete env.NODE_OPTIONS
  delete env.NODE_PATH
  return { root, home, tmp, bin, forbiddenLog, env }
}

function runExtractedCli(cliPath, args, { cwd, env, label }) {
  const result = spawnSync(process.execPath, [cliPath, ...args], {
    cwd,
    env,
    encoding: "utf8",
    shell: false,
    timeout: 120000,
    maxBuffer: 16 * 1024 * 1024,
  })
  assert.ifError(result.error)
  assert.equal(result.signal, null, `${label} ended with signal ${result.signal}`)
  assert.equal(
    result.status,
    0,
    `${label} exited ${result.status}\nstdout: ${result.stdout}\nstderr: ${result.stderr}`,
  )
  assert.equal(result.stderr, "", `${label} wrote to stderr: ${result.stderr}`)
  return result
}

function parseJsonOutput(result, label) {
  try {
    return JSON.parse(result.stdout)
  } catch (error) {
    assert.fail(`${label} did not emit parseable JSON: ${error.message}\nstdout: ${result.stdout}`)
  }
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

test("release preconditions validate package identity, CHANGELOG section and tag format without creating a tag", () => {
  const packageJson = JSON.parse(readFileSync(join(REPO, "package.json"), "utf8"))
  const changelogText = readFileSync(join(REPO, "CHANGELOG.md"), "utf8")
  assert.equal(packageJson.name, EXPECTED_PACKAGE.name)
  assert.equal(packageJson.version, EXPECTED_PACKAGE.version)
  assert.equal(packageJson.private, true)
  assert.deepEqual(packageJson.bin, { peritia: "./bin/peritia.mjs" })
  assert.equal(packageJson.engines.node, ">=24")
  assert.deepEqual(packageJson.dependencies, { commander: "15.1.0" })

  const tag = `v${packageJson.version}`
  const validation = validateReleaseTag({
    tag,
    packageName: packageJson.name,
    packageVersion: packageJson.version,
    changelogText,
  })
  assert.equal(validation.ok, true, JSON.stringify(validation.findings))
  assert.deepEqual(validation.findings, [])
  assert.equal(validation.version, packageJson.version)

  const notes = extractReleaseNotes(changelogText, packageJson.version)
  assert.equal(notes.ok, true, JSON.stringify(notes.findings))
  assert.match(notes.notes, new RegExp(`^## \\[${escapeRegExp(packageJson.version)}\\]`))
  assert.match(notes.notes, /Preview release candidate for `V2\.31\.0`/)
  assert.doesNotMatch(notes.notes, /## \[1\.0\.0\]/)
  assert.equal(notes.notes, extractReleaseNotes(changelogText, packageJson.version).notes)

  // Existing release-archive validation only; no git tag or remote state is
  // consulted or asserted.
  const cliValidate = spawnSync(
    process.execPath,
    [join(REPO, "scripts", "release-archive.mjs"), "validate-tag", "--tag", tag, "--json"],
    { cwd: REPO, encoding: "utf8", shell: false, timeout: 120000 },
  )
  assert.ifError(cliValidate.error)
  assert.equal(cliValidate.status, 0, cliValidate.stderr)
  assert.equal(cliValidate.stderr, "")
  const cliJson = JSON.parse(cliValidate.stdout)
  assert.equal(cliJson.ok, true)
  assert.equal(cliJson.tag, tag)
  assert.deepEqual(cliJson.package, EXPECTED_PACKAGE)
  assert.deepEqual(cliJson.findings, [])

  // Non-vacuous precondition negatives: malformed tag, mismatch/missing
  // CHANGELOG section and CLI refusal.
  const badFormat = validateReleaseTag({
    tag: packageJson.version,
    packageName: packageJson.name,
    packageVersion: packageJson.version,
    changelogText,
  })
  assert.equal(badFormat.ok, false)
  assert.ok(badFormat.findings.some((finding) => finding.rule === "tag-format-invalid"))
  const mismatch = validateReleaseTag({
    tag: "v9.9.9",
    packageName: packageJson.name,
    packageVersion: packageJson.version,
    changelogText,
  })
  assert.equal(mismatch.ok, false)
  assert.ok(mismatch.findings.some((finding) => finding.rule === "tag-version-mismatch"))
  assert.ok(mismatch.findings.some((finding) => finding.rule === "changelog-missing"))
  const missingNotes = extractReleaseNotes(changelogText, "9.9.9")
  assert.equal(missingNotes.ok, false)
  assert.ok(missingNotes.findings.some((finding) => finding.rule === "changelog-missing"))

  const badCli = spawnSync(
    process.execPath,
    [join(REPO, "scripts", "release-archive.mjs"), "validate-tag", "--tag", "v9.9.9", "--json"],
    { cwd: REPO, encoding: "utf8", shell: false, timeout: 120000 },
  )
  assert.ifError(badCli.error)
  assert.equal(badCli.status, 1, badCli.stderr)
  const badJson = JSON.parse(badCli.stdout)
  assert.equal(badJson.ok, false)
  assert.ok(badJson.findings.some((finding) => finding.rule === "tag-version-mismatch"))
})

test("evidence-query runtime closure is explicitly allowlisted without admitting unrelated helpers", () => {
  assert.ok(RUNTIME_SCRIPT_FILES.includes("scripts/evidence-context.mjs"))
  for (const lib of EVIDENCE_QUERY_LIBRARIES) assert.ok(RUNTIME_LIBRARY_FILES.includes(lib), lib)
  for (const file of EVIDENCE_QUERY_RUNTIME) assert.ok(REQUIRED_RUNTIME_FILES.includes(file), file)
  for (const file of EVIDENCE_SRC_MODULES) assert.ok(REQUIRED_RUNTIME_FILES.includes(file), file)
  for (const excluded of [
    "scripts/lib/release-archive.mjs",
    "scripts/lib/check-catalog.mjs",
    "scripts/lib/workflow-security.mjs",
    "scripts/lib/review-enforcement-e3.mjs",
    "scripts/lib/compress.mjs",
    "scripts/lib/related.mjs",
    "scripts/lib/backlog-comment.mjs",
    "scripts/lib/classify.mjs",
  ]) {
    assert.equal(RUNTIME_SCRIPT_FILES.includes(excluded), false, excluded)
    assert.equal(RUNTIME_LIBRARY_FILES.includes(excluded), false, excluded)
    assert.equal(REQUIRED_RUNTIME_FILES.includes(excluded), false, excluded)
  }
})

test("temporary readiness workspace helper removes the directory on success and thrown failure", () => {
  let successPath = null
  const value = withReadinessWorkspace((workspace) => {
    successPath = workspace
    assert.equal(existsSync(workspace), true)
    return "ok"
  })
  assert.equal(value, "ok")
  assert.equal(existsSync(successPath), false)

  let failurePath = null
  assert.throws(
    () =>
      withReadinessWorkspace((workspace) => {
        failurePath = workspace
        assert.equal(existsSync(workspace), true)
        throw new Error("simulated dogfood failure")
      }),
    /simulated dogfood failure/,
  )
  assert.equal(existsSync(failurePath), false)
})

test("hardened checkout builds, verifies and extracts the preview archive and dogfoods the consumer journey in isolation with a negative control", () => {
  const repoBefore = snapshotRepoGuard(REPO)
  withReadinessWorkspace((workspace) => {
    // Single deterministic build from the hardened checkout.
    const built = buildReleaseArchive({ root: REPO })
    const manifest = built.manifest
    assert.equal(built.filename, "peritia-1.1.0-preview.1.tar.gz")
    assert.equal(built.checksum, sha256Hex(built.archiveBytes))
    assert.equal(built.checksumText, formatChecksumText(built.checksum, built.filename))
    assert.equal(manifest.formatVersion, ARCHIVE_FORMAT_VERSION)
    assert.equal(manifest.format, ARCHIVE_FORMAT)
    assert.deepEqual(manifest.package, EXPECTED_PACKAGE)
    assert.deepEqual(manifest.source, { tag: null, commit: null, validated: false })
    assert.deepEqual(manifest.dependencies, canonicalRuntimeDependencyMetadata())
    assert.equal(manifest.dependencies.name, "commander")
    assert.equal(manifest.dependencies.version, "15.1.0")
    assert.equal(manifest.dependencies.license, "MIT")
    assert.equal(manifest.dependencies.integrity, RUNTIME_DEPENDENCY.integrity)
    assert.equal(manifest.dependencies.files.length, 9)
    assert.deepEqual(manifest.archive.gzip, GZIP_SETTINGS)
    assert.deepEqual(manifest.archive.limits, ARCHIVE_LIMITS)
    assert.equal(manifest.archive.manifestPath, MANIFEST_PATH)

    const entries = manifest.entries
    const paths = entries.map((entry) => entry.path)
    assert.equal(new Set(paths).size, paths.length)
    assert.deepEqual(paths, [...paths].sort(compareText))
    assert.equal(paths.includes(MANIFEST_PATH), false)
    assert.deepEqual(
      paths.filter((path) => path.startsWith("node_modules/")).sort(compareText),
      [...RUNTIME_DEPENDENCY_FILES].sort(compareText),
    )
    assert.equal(RUNTIME_DEPENDENCY_FILES.length, 9)
    for (const required of REQUIRED_RUNTIME_FILES) {
      assert.ok(paths.includes(required), `missing required runtime file ${required}`)
    }
    for (const file of [...EVIDENCE_QUERY_RUNTIME, ...EVIDENCE_SRC_MODULES]) {
      assert.ok(paths.includes(file), `missing evidence-query runtime file ${file}`)
    }
    assert.deepEqual(
      paths.filter((path) => /^scripts\/(?:evidence-context\.mjs|lib\/evidence-(?:context|store-io)\.mjs)$/.test(path)).sort(compareText),
      [...EVIDENCE_QUERY_RUNTIME].sort(compareText),
    )
    for (const entry of entries) {
      const data = readFileSync(join(REPO, entry.path))
      assert.equal(entry.size, data.length, entry.path)
      assert.equal(entry.sha256, sha256Hex(data), entry.path)
      assert.ok(entry.mode === 0o644 || entry.mode === 0o755, entry.path)
    }
    for (const excluded of [
      "package-lock.json",
      "tsconfig.json",
      ".dependency-cruiser.mjs",
      ".gitignore",
      "docs/README.md",
      "scripts/lib/release-archive.mjs",
      "scripts/lib/release-archive.test.mjs",
      "scripts/lib/preview-release-readiness.test.mjs",
      "node_modules/typescript/package.json",
      "node_modules/fast-check/package.json",
      "node_modules/commander/Readme.md",
      "node_modules/commander/typings/index.d.ts",
    ]) {
      assert.equal(paths.includes(excluded), false, `excluded path leaked: ${excluded}`)
    }
    assert.equal(paths.some((path) => /\.test\.(?:mjs|js|ts)$/.test(path)), false)
    assert.equal(paths.some((path) => path.includes("/fixtures/")), false)

    const distDir = join(workspace, "dist")
    mkdirSync(distDir, { recursive: true })
    const archivePath = join(distDir, built.filename)
    const checksumPath = `${archivePath}.sha256`
    writeFileSync(archivePath, built.archiveBytes)
    writeFileSync(checksumPath, built.checksumText)

    const verifiedBytes = verifyArchiveBytes(built.archiveBytes, {
      checksumText: built.checksumText,
      requireChecksum: true,
      expectedFilename: built.filename,
    })
    assert.equal(verifiedBytes.ok, true, JSON.stringify(verifiedBytes.findings))
    assert.deepEqual(verifiedBytes.findings, [])
    assert.equal(verifiedBytes.sha256, built.checksum)
    const verifiedFile = verifyArchiveFile(archivePath, {
      checksumPath,
      requireChecksum: true,
      expectedFilename: built.filename,
    })
    assert.equal(verifiedFile.ok, true, JSON.stringify(verifiedFile.findings))
    assert.deepEqual(verifiedFile.manifest.package, EXPECTED_PACKAGE)

    const extracted = join(workspace, "extracted")
    const extraction = safeExtractArchive({ archivePath, checksumPath, dest: extracted })
    assert.equal(extraction.ok, true)
    assert.equal(extraction.sha256, built.checksum)
    assert.equal(extraction.manifest.formatVersion, ARCHIVE_FORMAT_VERSION)
    assert.equal(resolve(extraction.dest), resolve(extracted))
    assert.equal(listFiles(extracted).length, entries.length + 1)
    for (const required of REQUIRED_RUNTIME_FILES) {
      assert.ok(existsSync(join(extracted, required)), `extracted archive missing ${required}`)
    }
    for (const file of [...EVIDENCE_QUERY_RUNTIME, ...EVIDENCE_SRC_MODULES]) {
      assert.ok(existsSync(join(extracted, file)), `extracted archive missing ${file}`)
    }
    assert.deepEqual(readdirSync(join(extracted, "node_modules")).sort(compareText), ["commander"])
    assert.deepEqual(
      listFiles(join(extracted, "node_modules")).map((path) => `node_modules/${path}`),
      [...RUNTIME_DEPENDENCY_FILES].sort(compareText),
    )
    assert.equal(listFiles(join(extracted, "node_modules")).length, 9)
    for (const absent of [
      ".git",
      "backlog",
      "evals",
      "docs",
      "package-lock.json",
      "tsconfig.json",
      ".github",
      ".opencode",
      ".peritia",
      ".dependency-cruiser.mjs",
      "stryker.config.json",
      "node_modules/typescript",
      "node_modules/fast-check",
      "node_modules/.bin",
      "node_modules/commander/Readme.md",
      "node_modules/commander/typings",
    ]) {
      assert.equal(existsSync(join(extracted, absent)), false, `extracted archive contains ${absent}`)
    }
    assert.equal(existsSync(join(extracted, MANIFEST_PATH)), true)

    // Dogfood consumer journey through the extracted preview archive.
    const isolated = makeIsolatedEnv(workspace)
    writeFileSync(join(isolated.home, "sentinel.txt"), "isolated-home-sentinel\n")
    const project = join(workspace, "project")
    const fixturesDir = join(workspace, "fixtures")
    const standaloneRoot = join(workspace, "standalone-skills")
    mkdirSync(project, { recursive: true })
    mkdirSync(fixturesDir, { recursive: true })
    mkdirSync(standaloneRoot, { recursive: true })
    cpSync(join(extracted, "skills", "review-code"), join(standaloneRoot, "review-code"), {
      recursive: true,
    })
    assert.equal(existsSync(join(standaloneRoot, "review-code", "SKILL.md")), true)

    const cli = join(extracted, "bin", "peritia.mjs")
    const dogfoodRun = (label, args) =>
      runExtractedCli(cli, args, { cwd: project, env: isolated.env, label })

    const extractedBefore = snapshotTree(extracted)
    const homeBefore = snapshotTree(isolated.home)
    const distBefore = snapshotTree(distDir)
    const standaloneBefore = snapshotTree(standaloneRoot)
    const workspaceEntriesBefore = readdirSync(workspace).sort(compareText)
    const emptyProjectBefore = snapshotTree(project)

    // Version/help and read-only capability commands leave the project untouched.
    const version = dogfoodRun("version", ["--version"])
    assert.equal(version.stdout, `peritia ${EXPECTED_PACKAGE.version}\n`)
    const help = dogfoodRun("help", ["--help"])
    assert.match(help.stdout, /^Usage: peritia <noun> <verb> \[options\]/)
    assert.ok(help.stdout.length > 1000)

    const capabilityList = parseJsonOutput(
      dogfoodRun("capability-list", ["capability", "list", "--project", project, "--json"]),
      "capability-list",
    )
    assert.equal(capabilityList.command, "list")
    assert.ok(Array.isArray(capabilityList.hosts) && capabilityList.hosts.length === 3)
    const capabilityShow = parseJsonOutput(
      dogfoodRun("capability-show", ["capability", "show", "review-code", "--project", project, "--json"]),
      "capability-show",
    )
    assert.equal(capabilityShow.command, "show")
    assert.ok(
      Array.isArray(capabilityShow.skills) &&
        capabilityShow.skills.some((skill) => skill.id === "review-code"),
    )
    const capabilityDoctor = parseJsonOutput(
      dogfoodRun("capability-doctor", ["capability", "doctor", "--project", project, "--json"]),
      "capability-doctor",
    )
    assert.equal(capabilityDoctor.command, "doctor")
    assert.ok(Array.isArray(capabilityDoctor.hosts) && capabilityDoctor.hosts.length === 3)
    assert.deepEqual(snapshotTree(project), emptyProjectBefore, "read-only commands modified project")

    // init -> doctor -> activation plan.
    const init = parseJsonOutput(
      dogfoodRun("init", ["init", "--project", project, "--json"]),
      "init",
    )
    assert.equal(init.ok, true)
    assert.equal(init.action, "created")
    assert.equal(resolve(init.profilePath), resolve(join(project, ".peritia", "profile.json")))
    assert.equal(existsSync(join(project, ".peritia", "profile.json")), true)
    const profile = JSON.parse(readFileSync(join(project, ".peritia", "profile.json"), "utf8"))
    assert.equal(profile.version, 1)
    assert.ok(Array.isArray(profile.extends) && profile.extends.includes("core"))
    assert.deepEqual(readdirSync(project).sort(compareText), [".peritia"])
    assert.deepEqual(readdirSync(join(project, ".peritia")).sort(compareText), ["profile.json"])

    // Staged read-only evidence-store fixture in the isolated project; the CLI
    // queries below must leave it unchanged.
    const healthy = JSON.parse(
      readFileSync(join(REPO, "contracts", "review", "fixtures", "healthy-diff.json"), "utf8"),
    )
    const packet = JSON.parse(JSON.stringify(healthy.packet))
    const seeded = publishReviewPacket({ project, packet, runId: "preview-run-1" })
    assert.equal(seeded.ok, true, seeded.detail ?? JSON.stringify(seeded))
    assert.equal(seeded.status, "created")
    assert.equal(
      existsSync(join(project, ".peritia", "evidence", "runs", "preview-run-1", "manifest.json")),
      true,
    )
    const current = {
      subject: JSON.parse(JSON.stringify(packet.subject)),
      policy_digest: packet.policy_digest,
      spec: {
        id: packet.spec.id,
        digest: packet.spec.digest,
        scope: [...packet.spec.scope],
      },
      trusted_producers: [
        `${packet.evidence[0].producer.name}@${packet.evidence[0].producer.version}`,
      ],
      required_checks: packet.checks.filter((check) => check.required).map((check) => check.id),
      authorized_exceptions: [],
      now: "2026-12-19T00:00:00.000Z",
      obligations: [
        { id: "AC-1", kind: "AC", task: "task-1" },
        { id: "OB-1", kind: "OB", task: "task-1" },
      ],
      bindings: [
        { obligation: "AC-1", predicate: "lint", confirmed: true, confirmed_by: "caller" },
        { obligation: "OB-1", predicate: "unit-tests", confirmed: true, confirmed_by: "caller" },
      ],
    }
    const currentPath = join(fixturesDir, "current.json")
    writeFileSync(currentPath, JSON.stringify(current, null, 2))
    const projectBeforeQueries = snapshotTree(project)

    const doctor = parseJsonOutput(
      dogfoodRun("doctor", ["doctor", "--project", project, "--json"]),
      "doctor",
    )
    assert.equal(doctor.fatal, false)
    assert.equal(typeof doctor.profile.name, "string")
    assert.ok(Array.isArray(doctor.profile.composed) && doctor.profile.composed.includes("core"))
    const activationPlan = parseJsonOutput(
      dogfoodRun("activation-plan", ["activation", "plan", "--project", project, "--json"]),
      "activation-plan",
    )
    assert.match(activationPlan.digest, /^sha256:[0-9a-f]{64}$/)
    assert.ok(
      Array.isArray(activationPlan.plan?.operations) && activationPlan.plan.operations.length > 0,
    )

    const assertEvidenceEnvelope = (report, kind, label) => {
      assert.equal(report.kind, kind, `${label} kind`)
      assert.equal(report.query_only, true, `${label} query_only`)
      assert.match(report.authorization, /never approval/, `${label} authorization`)
      assert.deepEqual(report.findings, [], `${label} findings`)
    }

    const status = parseJsonOutput(
      dogfoodRun("evidence-status", [
        "evidence",
        "status",
        "--project",
        project,
        "--current",
        currentPath,
        "--json",
      ]),
      "evidence-status",
    )
    assertEvidenceEnvelope(status, "status", "evidence-status")
    assert.equal(status.store.present, true)
    assert.equal(status.store.empty, false)
    assert.equal(status.runs.length, 1)
    assert.equal(status.runs[0].run_id, "preview-run-1")
    assert.equal(status.runs[0].state, "complete")

    const list = parseJsonOutput(
      dogfoodRun("evidence-list", [
        "evidence",
        "list",
        "--project",
        project,
        "--current",
        currentPath,
        "--limit",
        "10",
        "--json",
      ]),
      "evidence-list",
    )
    assertEvidenceEnvelope(list, "list", "evidence-list")
    assert.equal(list.limit, 10)
    assert.equal(list.total, 1)
    assert.equal(list.truncated, false)
    assert.deepEqual(
      list.runs.map((run) => run.run_id),
      ["preview-run-1"],
    )

    const show = parseJsonOutput(
      dogfoodRun("evidence-show", [
        "evidence",
        "show",
        "--run",
        "preview-run-1",
        "--project",
        project,
        "--current",
        currentPath,
        "--json",
      ]),
      "evidence-show",
    )
    assertEvidenceEnvelope(show, "show", "evidence-show")
    assert.equal(show.run.run_id, "preview-run-1")
    assert.equal(show.run.receipts.length, 1)
    assert.equal(show.run.receipts[0].provenance.enforce_eligible, false)

    const explain = parseJsonOutput(
      dogfoodRun("evidence-explain", [
        "evidence",
        "explain",
        "--run",
        "preview-run-1",
        "--project",
        project,
        "--current",
        currentPath,
        "--obligation",
        "AC-1",
        "--json",
      ]),
      "evidence-explain",
    )
    assertEvidenceEnvelope(explain, "explain", "evidence-explain")
    assert.equal(explain.forward.length, 1)
    assert.equal(explain.forward[0].binding.ref, "binding:AC-1->lint")
    assert.equal(explain.forward[0].assessment.authorization, "none")
    assert.equal(explain.reverse.length, 2)

    const pending = parseJsonOutput(
      dogfoodRun("evidence-pending", [
        "evidence",
        "pending",
        "--run",
        "preview-run-1",
        "--project",
        project,
        "--current",
        currentPath,
        "--task",
        "task-1",
        "--json",
      ]),
      "evidence-pending",
    )
    assertEvidenceEnvelope(pending, "pending", "evidence-pending")
    assert.equal(pending.obligations.length, 2)
    for (const obligation of pending.obligations) {
      assert.equal(obligation.state, "pass")
      assert.equal(obligation.pending, false)
      assert.equal(obligation.verified, true)
      assert.equal(obligation.enforce_eligible, false)
    }
    assert.equal(pending.verified.length, 2)
    assert.deepEqual(pending.pending, [])
    assert.equal(pending.required_predicates.length, 2)
    for (const predicate of pending.required_predicates) assert.equal(predicate.state, "pass")
    assert.equal(pending.counts.obligations, 2)
    assert.equal(pending.counts.satisfied, 2)
    assert.equal(pending.counts.pending, 0)

    const context = parseJsonOutput(
      dogfoodRun("evidence-context", [
        "evidence",
        "context",
        "--run",
        "preview-run-1",
        "--project",
        project,
        "--current",
        currentPath,
        "--max-bytes",
        "6000",
        "--json",
      ]),
      "evidence-context",
    )
    assertEvidenceEnvelope(context, "context", "evidence-context")
    assert.equal(context.budget.max_bytes, 6000)
    assert.equal(context.budget.cap_exceeded, false)
    assert.equal(context.budget.required_unknowns_preserved, true)
    assert.ok(Array.isArray(context.required_unknowns))
    const contextResult = dogfoodRun("evidence-context-size", [
      "evidence",
      "context",
      "--run",
      "preview-run-1",
      "--project",
      project,
      "--current",
      currentPath,
      "--max-bytes",
      "6000",
      "--json",
    ])
    assert.ok(Buffer.byteLength(contextResult.stdout, "utf8") <= 6000)

    const standaloneLint = dogfoodRun("skill-lint", [
      "skill",
      "lint",
      "--root",
      standaloneRoot,
    ])
    assert.match(standaloneLint.stdout, /^Scanned 1 SKILL\.md across 1 roots\./)
    assert.match(standaloneLint.stdout, /All clear\./)

    // Isolation: the extracted archive, isolated HOME, project store (after
    // init/fixture setup), dist files, standalone copy, repo and top-level
    // workspace entries are unchanged; no forbidden global tool was invoked.
    assert.deepEqual(
      snapshotTree(project),
      projectBeforeQueries,
      "read-only dogfood commands modified the isolated project",
    )
    assert.deepEqual(snapshotTree(extracted), extractedBefore, "extracted archive was modified")
    assert.deepEqual(snapshotTree(isolated.home), homeBefore, "isolated HOME was modified")
    assert.deepEqual(snapshotTree(distDir), distBefore, "archive/checksum output was modified")
    assert.deepEqual(snapshotTree(standaloneRoot), standaloneBefore, "standalone skill copy was modified")
    assert.deepEqual(readdirSync(workspace).sort(compareText), workspaceEntriesBefore)
    assert.equal(existsSync(isolated.forbiddenLog), false, "npm/npx or a global tool was invoked")
    assert.deepEqual(snapshotRepoGuard(REPO), repoBefore, "repository state changed during dogfood")

    // Non-vacuous negative control: the same archive verifies/extracts
    // positively above; tampered bytes, a wrong checksum and a missing
    // required evidence-query runtime file are rejected.
    const negativeDir = join(workspace, "negative")
    mkdirSync(negativeDir, { recursive: true })
    const tamperedBytes = Buffer.from(built.archiveBytes)
    tamperedBytes[tamperedBytes.length - 1] ^= 0xff
    const tamperedVerify = verifyArchiveBytes(tamperedBytes, {
      checksumText: built.checksumText,
      requireChecksum: true,
      expectedFilename: built.filename,
    })
    assert.equal(tamperedVerify.ok, false)
    assert.equal(tamperedVerify.exitCode, 1)
    assert.ok(
      tamperedVerify.findings.some((finding) => finding.rule === "checksum-mismatch"),
      JSON.stringify(tamperedVerify.findings),
    )
    const tamperedPath = join(negativeDir, built.filename)
    writeFileSync(tamperedPath, tamperedBytes)
    writeFileSync(`${tamperedPath}.sha256`, built.checksumText)
    const tamperedDest = join(negativeDir, "tampered-extracted")
    assert.throws(
      () =>
        safeExtractArchive({
          archivePath: tamperedPath,
          checksumPath: `${tamperedPath}.sha256`,
          dest: tamperedDest,
        }),
      (error) =>
        error instanceof ArchiveError &&
        error.exitCode === 1 &&
        error.findings.some((finding) => finding.rule === "checksum-mismatch"),
    )
    assert.equal(existsSync(tamperedDest), false)

    const wrongChecksum = formatChecksumText("0".repeat(64), built.filename)
    const wrongChecksumResult = verifyArchiveBytes(built.archiveBytes, {
      checksumText: wrongChecksum,
      requireChecksum: true,
    })
    assert.equal(wrongChecksumResult.ok, false)
    assert.equal(wrongChecksumResult.exitCode, 1)
    assert.ok(
      wrongChecksumResult.findings.some((finding) => finding.rule === "checksum-mismatch"),
      JSON.stringify(wrongChecksumResult.findings),
    )

    const missingFile = "scripts/evidence-context.mjs"
    const prunedManifest = structuredClone(manifest)
    prunedManifest.entries = prunedManifest.entries.filter((entry) => entry.path !== missingFile)
    const prunedFiles = built.files.filter((file) => file.path !== missingFile)
    const prunedArchive = encodeArchive({
      manifest: prunedManifest,
      files: prunedFiles,
      archiveName: built.filename,
    })
    const prunedResult = verifyArchiveBytes(prunedArchive.archiveBytes, {
      checksumText: prunedArchive.checksumText,
      requireChecksum: true,
    })
    assert.equal(prunedResult.ok, false)
    assert.equal(prunedResult.exitCode, 1)
    assert.ok(
      prunedResult.findings.some(
        (finding) =>
          finding.rule === "missing-required-runtime-file" &&
          finding.message.includes(missingFile),
      ),
      JSON.stringify(prunedResult.findings),
    )
  })
})
