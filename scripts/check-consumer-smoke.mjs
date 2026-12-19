#!/usr/bin/env node
// check-consumer-smoke.mjs — model-free clean-consumer release smoke runner.
//
// Builds or accepts a verified deterministic release archive, extracts it
// safely into a fresh temp directory, and proves the extracted archive and a
// fresh runtime-only checkout copy (no .git, backlog, evals or dev tooling)
// can run the public peritia CLI (including the Commander capability pilot)
// and skills under an isolated HOME, project, temp and minimal PATH with
// deterministic cleanup. The fresh checkout stages exactly the allowlisted
// installed runtime dependency closure (node_modules/commander from the
// already `npm ci`'d checkout; no dev dependencies); smoke itself uses no npm,
// network or global tools. It also exercises standalone skill copy,
// archive copy/symlink consumption, skill symlink consumption, upgrade/rollback
// between two temp extracted versions and unsupported archive format-version
// refusal.
//
// Node built-ins only; direct argv (no shell), no model, network, global or
// real user-project mutation. Temp fixtures are created under the OS temp
// directory (or --base-dir) and cleaned in finally; --keep retains the
// workspace and prints its path for inspection.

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
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { basename, delimiter, dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  ArchiveError,
  RUNTIME_DEPENDENCY,
  RUNTIME_DEPENDENCY_FILES,
  buildReleaseArchive,
  encodeArchive,
  safeExtractArchive,
  verifyArchiveFile,
  writeRuntimeCheckout,
} from "./lib/release-archive.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const DEFAULT_REPO = resolve(HERE, "..")
const FIXED_APPLY_AT = "2026-12-18T00:00:00.000Z"
const FIXED_ROLLBACK_AT = "2026-12-18T00:00:01.000Z"

const USAGE = `Usage: node scripts/check-consumer-smoke.mjs [options]

Build (or accept) a deterministic release archive, verify manifest/checksum
before use, safely extract it into a fresh temp directory, and run model-free
clean-consumer smoke from the extracted archive and a fresh runtime-only
checkout copy without dev tooling or npm/network. The extracted archive and
checkout contain exactly the allowlisted commander runtime dependency closure
(staged from the already npm ci'd checkout for the runtime-only copy; no dev
dependencies are copied). Isolated HOME/project/temp and minimal PATH with
failing npm/npx stubs; public peritia version/help/capability/doctor, init ->
doctor -> activation plan -> apply --plan-digest <digest> --yes -> rollback,
standalone skill copy, archive copy/symlink, skill symlink, upgrade/rollback
between two temp extracted versions and unsupported format-version refusal.
No model, network, shell, global mutation or user-project writes; temp
workspaces are cleaned.

Options:
  --repo <dir>        repository checkout root (default: this checkout)
  --archive <path>    use an existing archive/checksum instead of building
  --checksum <path>   explicit checksum path (default <archive>.sha256)
  --base-dir <dir>    parent directory for the temp workspace
  --keep              keep the temp workspace and report its path
  --json              deterministic JSON output
  --help, -h          show this help and exit 0

Exit codes:
  0  all clean-consumer smoke checks passed
  1  smoke, security, tamper or archive verification failure
  2  usage, unreadable input or temp-write error
`

export class SmokeError extends Error {
  constructor(message, details = {}) {
    super(message)
    this.name = "SmokeError"
    this.details = details
    this.exitCode = Number.isInteger(details.exitCode) ? details.exitCode : 1
  }
}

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
      if (stat.isSymbolicLink()) {
        entries.push([name, "symlink", readlinkSync(full)])
      } else if (stat.isDirectory()) {
        entries.push([name, "dir"])
        walk(full, name)
      } else {
        entries.push([name, "file", stat.mode & 0o777, readFileSync(full).toString("base64")])
      }
    }
  }
  walk(dir, "")
  return entries
}

function makeIsolatedEnv(base) {
  const home = join(base, "home")
  const tmp = join(base, "tmp")
  const bin = join(base, "bin")
  mkdirSync(home, { recursive: true })
  mkdirSync(tmp, { recursive: true })
  mkdirSync(bin, { recursive: true })
  const forbiddenLog = join(base, "forbidden-tools.log")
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
  return { home, tmp, bin, forbiddenLog, env }
}

function verifyRuntimeDependencyClosure(entryDir, context = {}) {
  const nodeModules = join(entryDir, "node_modules")
  if (!existsSync(nodeModules)) {
    throw new SmokeError(`runtime dependency closure is missing node_modules: ${entryDir}`, context)
  }
  const topLevel = readdirSync(nodeModules).sort(compareText)
  if (JSON.stringify(topLevel) !== JSON.stringify(["commander"])) {
    throw new SmokeError(`node_modules must contain only the allowlisted commander closure: ${entryDir}`, {
      ...context,
      found: topLevel,
    })
  }
  const packageFile = join(nodeModules, "commander", "package.json")
  if (!existsSync(packageFile)) {
    throw new SmokeError(`commander package.json is missing: ${entryDir}`, context)
  }
  const pkg = JSON.parse(readFileSync(packageFile, "utf8"))
  if (
    pkg.name !== RUNTIME_DEPENDENCY.name ||
    pkg.version !== RUNTIME_DEPENDENCY.version ||
    pkg.license !== RUNTIME_DEPENDENCY.license
  ) {
    throw new SmokeError(`unexpected commander metadata in ${entryDir}`, {
      ...context,
      found: { name: pkg.name, version: pkg.version, license: pkg.license },
    })
  }
  const expected = new Set(RUNTIME_DEPENDENCY_FILES)
  for (const rel of expected) {
    if (!existsSync(join(entryDir, rel))) {
      throw new SmokeError(`allowlisted runtime dependency file is missing: ${rel}`, context)
    }
  }
  const found = []
  const walk = (current, rel) => {
    for (const item of readdirSync(current, { withFileTypes: true })) {
      const full = join(current, item.name)
      const path = rel ? `${rel}/${item.name}` : item.name
      if (item.isDirectory()) walk(full, path)
      else found.push(path)
    }
  }
  walk(nodeModules, "node_modules")
  for (const path of found) {
    if (!expected.has(path)) {
      throw new SmokeError(`unexpected file in runtime node_modules closure: ${path}`, context)
    }
  }
  return { topLevel, files: found.sort(compareText) }
}

export function runCommand(script, args, { cwd, env, timeout = 120000 } = {}) {
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd,
    env,
    encoding: "utf8",
    shell: false,
    timeout,
    maxBuffer: 16 * 1024 * 1024,
  })
  return {
    status: typeof result.status === "number" ? result.status : 1,
    signal: result.signal ?? null,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
    error: result.error ?? null,
  }
}

function assertStatus(result, label, expected = 0, context = {}) {
  if (result.error) {
    throw new SmokeError(`consumer smoke step "${label}" could not run: ${result.error.message}`, {
      label,
      status: result.status,
      expected,
      stdout: result.stdout,
      stderr: result.stderr,
      ...context,
    })
  }
  if (result.status !== expected) {
    throw new SmokeError(
      `consumer smoke step "${label}" exited ${result.status} (expected ${expected})`,
      {
        label,
        status: result.status,
        expected,
        stdout: result.stdout,
        stderr: result.stderr,
        ...context,
      },
    )
  }
  return result
}

function parseJson(result, label, context = {}) {
  try {
    return JSON.parse(result.stdout)
  } catch (error) {
    throw new SmokeError(`consumer smoke step "${label}" did not emit parseable JSON: ${error?.message ?? error}`, {
      label,
      status: result.status,
      stdout: result.stdout,
      stderr: result.stderr,
      ...context,
    })
  }
}

export function runPeritiaSmoke({
  entryDir,
  label = "entry",
  baseDir = null,
  requireVersion = null,
  full = true,
} = {}) {
  if (!entryDir) throw new SmokeError("runPeritiaSmoke requires entryDir", { exitCode: 2 })
  const entry = resolve(entryDir)
  const entryScript = join(entry, "bin", "peritia.mjs")
  if (!existsSync(entryScript)) {
    throw new SmokeError(`consumer smoke entry is missing bin/peritia.mjs: ${entry}`, {
      label,
      exitCode: 2,
    })
  }
  const parent = baseDir ?? tmpdir()
  mkdirSync(parent, { recursive: true })
  const workspace = mkdtempSync(join(parent, `peritia-smoke-${label.replace(/[^A-Za-z0-9._-]/g, "-")}-`))
  const { home, env } = makeIsolatedEnv(workspace)
  const project = join(workspace, "project")
  mkdirSync(project, { recursive: true })
  writeFileSync(join(home, "sentinel.txt"), "isolated-home-sentinel\n")
  const beforeHome = snapshotTree(home)
  const checks = []
  const context = { entry, label, workspace }
  const run = (step, args, options = {}) => {
    const result = runCommand(entryScript, args, { cwd: options.cwd ?? workspace, env })
    assertStatus(result, step, options.expected ?? 0, context)
    return result
  }
  try {
    const packageJson = JSON.parse(readFileSync(join(entry, "package.json"), "utf8"))
    const expectedVersion = requireVersion ?? packageJson.version
    if (typeof expectedVersion !== "string" || !expectedVersion) {
      throw new SmokeError(`consumer smoke entry has no package version: ${entry}`, { ...context, exitCode: 2 })
    }

    const version = run("version", ["--version"])
    if (version.stdout !== `peritia ${expectedVersion}\n`) {
      throw new SmokeError(
        `consumer smoke step "version" returned unexpected output: ${JSON.stringify(version.stdout)}`,
        { ...context, status: version.status, stdout: version.stdout, stderr: version.stderr },
      )
    }
    if (version.stderr !== "") {
      throw new SmokeError(`consumer smoke step "version" wrote to stderr`, {
        ...context,
        status: version.status,
        stdout: version.stdout,
        stderr: version.stderr,
      })
    }
    checks.push("version")

    const help = run("help", ["--help"])
    if (!/Usage: peritia <noun> <verb>/.test(help.stdout)) {
      throw new SmokeError('consumer smoke step "help" did not print the peritia usage line', {
        ...context,
        stdout: help.stdout,
        stderr: help.stderr,
      })
    }
    checks.push("help")

    const capabilityList = parseJson(
      run("capability-list", ["capability", "list", "--project", project, "--json"]),
      "capability-list",
      context,
    )
    if (capabilityList.command !== "list" || !Array.isArray(capabilityList.hosts) || capabilityList.hosts.length !== 3) {
      throw new SmokeError('consumer smoke step "capability-list" returned an unexpected report', {
        ...context,
        stdout: JSON.stringify(capabilityList),
      })
    }
    checks.push("capability-list")

    const capabilityDoctor = parseJson(
      run("capability-doctor", ["capability", "doctor", "--project", project, "--json"]),
      "capability-doctor",
      context,
    )
    if (capabilityDoctor.command !== "doctor") {
      throw new SmokeError('consumer smoke step "capability-doctor" returned an unexpected report', {
        ...context,
        stdout: JSON.stringify(capabilityDoctor),
      })
    }
    checks.push("capability-doctor")

    const capabilityShow = parseJson(
      run("capability-show", ["capability", "show", "review-code", "--project", project, "--json"]),
      "capability-show",
      context,
    )
    if (
      capabilityShow.command !== "show" ||
      !Array.isArray(capabilityShow.skills) ||
      !capabilityShow.skills.some((skill) => skill.id === "review-code")
    ) {
      throw new SmokeError('consumer smoke step "capability-show" did not resolve review-code', {
        ...context,
        stdout: JSON.stringify(capabilityShow),
      })
    }
    checks.push("capability-show")

    const init = parseJson(run("init", ["init", "--project", project, "--json"]), "init", context)
    if (init.ok !== true || init.action !== "created") {
      throw new SmokeError('consumer smoke step "init" did not create the profile', {
        ...context,
        stdout: JSON.stringify(init),
      })
    }
    const profilePath = join(project, ".peritia", "profile.json")
    if (!existsSync(profilePath)) {
      throw new SmokeError(`profile was not written at ${profilePath}`, context)
    }
    const profileText = readFileSync(profilePath, "utf8")
    const profile = JSON.parse(profileText)
    if (profile.version !== 1 || !Array.isArray(profile.extends) || !profile.extends.includes("core")) {
      throw new SmokeError('consumer smoke step "init" wrote an unexpected profile', {
        ...context,
        stdout: profileText,
      })
    }
    checks.push("init")

    const doctor = parseJson(run("doctor", ["doctor", "--project", project, "--json"]), "doctor", context)
    if (doctor.fatal !== false || !doctor.profile || typeof doctor.profile.name !== "string") {
      throw new SmokeError('consumer smoke step "doctor" returned an unexpected report', {
        ...context,
        stdout: JSON.stringify(doctor),
      })
    }
    checks.push("doctor")

    const plan = parseJson(
      run("activation-plan", ["activation", "plan", "--project", project, "--json"]),
      "activation-plan",
      context,
    )
    if (typeof plan.digest !== "string" || !/^sha256:[0-9a-f]{64}$/.test(plan.digest)) {
      throw new SmokeError('consumer smoke step "activation-plan" did not return a sha256 plan digest', {
        ...context,
        stdout: JSON.stringify(plan),
      })
    }
    if (!Array.isArray(plan.plan?.operations) || plan.plan.operations.length === 0) {
      throw new SmokeError('consumer smoke step "activation-plan" returned no operations', {
        ...context,
        stdout: JSON.stringify(plan),
      })
    }
    checks.push("plan")

    if (full) {
      const apply = parseJson(
        run("activation-apply", [
          "activation",
          "apply",
          "--project",
          project,
          "--plan-digest",
          plan.digest,
          "--yes",
          "--created-at",
          FIXED_APPLY_AT,
          "--json",
        ]),
        "activation-apply",
        context,
      )
      if (apply.status !== "applied") {
        throw new SmokeError(`consumer smoke step "activation-apply" status was ${JSON.stringify(apply.status)}`, {
          ...context,
          stdout: JSON.stringify(apply),
        })
      }
      const targets = plan.plan.operations
        .filter((operation) => operation.action === "create-link")
        .map((operation) => operation.target)
      if (targets.length === 0) {
        throw new SmokeError('consumer smoke step "activation-apply" had no create-link targets', context)
      }
      for (const target of targets) {
        const fullTarget = join(project, target)
        if (!lstatSync(fullTarget).isSymbolicLink()) {
          throw new SmokeError(`activation target is not a symlink: ${target}`, context)
        }
        if (!existsSync(join(fullTarget, "SKILL.md"))) {
          throw new SmokeError(`activation target does not resolve to a skill: ${target}`, context)
        }
      }
      for (const state of ["journal.json", "backup.json", "receipt.json"]) {
        const statePath = join(project, ".peritia", "activation", state)
        if (!existsSync(statePath)) throw new SmokeError(`activation state file missing: ${statePath}`, context)
      }
      const appliedReceipt = JSON.parse(readFileSync(join(project, ".peritia", "activation", "receipt.json"), "utf8"))
      if (appliedReceipt.status !== "applied") {
        throw new SmokeError(`apply receipt status was ${JSON.stringify(appliedReceipt.status)}`, context)
      }
      if (readFileSync(profilePath, "utf8") !== profileText) {
        throw new SmokeError("activation apply modified the project profile", context)
      }
      checks.push("apply")

      const appliedDoctor = parseJson(
        run("doctor-applied", ["doctor", "--project", project, "--json"]),
        "doctor-applied",
        context,
      )
      if (appliedDoctor.activation?.status !== "applied") {
        throw new SmokeError(
          `doctor after apply reported activation status ${JSON.stringify(appliedDoctor.activation?.status)}`,
          { ...context, stdout: JSON.stringify(appliedDoctor) },
        )
      }
      checks.push("doctor-applied")

      const rollback = parseJson(
        run("activation-rollback", [
          "activation",
          "rollback",
          "--project",
          project,
          "--created-at",
          FIXED_ROLLBACK_AT,
          "--json",
        ]),
        "activation-rollback",
        context,
      )
      if (rollback.status !== "rolled_back") {
        throw new SmokeError(
          `consumer smoke step "activation-rollback" status was ${JSON.stringify(rollback.status)}`,
          { ...context, stdout: JSON.stringify(rollback) },
        )
      }
      for (const target of targets) {
        if (existsSync(join(project, target)) || lstatSync(join(project, target), { throwIfNoEntry: false })) {
          throw new SmokeError(`activation rollback left target behind: ${target}`, context)
        }
      }
      const rolledReceipt = JSON.parse(readFileSync(join(project, ".peritia", "activation", "receipt.json"), "utf8"))
      if (rolledReceipt.status !== "rolled_back") {
        throw new SmokeError(`rollback receipt status was ${JSON.stringify(rolledReceipt.status)}`, context)
      }
      if (readFileSync(profilePath, "utf8") !== profileText) {
        throw new SmokeError("activation rollback modified the project profile", context)
      }
      checks.push("rollback")

      const afterRollbackDoctor = parseJson(
        run("doctor-rolled-back", ["doctor", "--project", project, "--json"]),
        "doctor-rolled-back",
        context,
      )
      if (afterRollbackDoctor.fatal !== false) {
        throw new SmokeError("doctor after rollback reported a fatal error", {
          ...context,
          stdout: JSON.stringify(afterRollbackDoctor),
        })
      }
      checks.push("doctor-rolled-back")
    }

    const afterHome = snapshotTree(home)
    if (JSON.stringify(afterHome) !== JSON.stringify(beforeHome)) {
      throw new SmokeError(`isolated HOME was mutated by consumer smoke for ${label}`, {
        ...context,
        beforeHome,
        afterHome,
      })
    }
    if (existsSync(join(workspace, "forbidden-tools.log"))) {
      throw new SmokeError(`consumer smoke invoked a forbidden global tool for ${label}`, {
        ...context,
        log: readFileSync(join(workspace, "forbidden-tools.log"), "utf8"),
      })
    }
    checks.push("isolated-home-unchanged")
    checks.push("no-npm-or-global-tools")
    return {
      ok: true,
      label,
      entry,
      checks,
      packageVersion: expectedVersion,
      homeUnchanged: true,
      workspace,
    }
  } finally {
    rmSync(workspace, { recursive: true, force: true })
  }
}

function copyTree(source, dest) {
  cpSync(source, dest, { recursive: true, dereference: false })
}

function walkRejectSymlinks(dir) {
  for (const item of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, item.name)
    const stat = lstatSync(full)
    if (stat.isSymbolicLink()) throw new SmokeError(`standalone skill copy contains a symlink: ${full}`)
    if (stat.isDirectory()) walkRejectSymlinks(full)
  }
}

function verifyIncompatibleFormatRefusal({ built, workspace, env }) {
  const incompatibleManifest = structuredClone(built.manifest)
  incompatibleManifest.formatVersion = 999
  const encoded = encodeArchive({
    manifest: incompatibleManifest,
    files: built.files,
    archiveName: "incompatible.tar.gz",
  })
  const archivePath = join(workspace, "incompatible.tar.gz")
  const checksumPath = `${archivePath}.sha256`
  writeFileSync(archivePath, encoded.archiveBytes)
  writeFileSync(checksumPath, encoded.checksumText)
  const verification = verifyArchiveFile(archivePath, { checksumPath, requireChecksum: true })
  if (
    verification.ok ||
    !verification.findings.some((finding) => finding.rule === "unsupported-format-version")
  ) {
    throw new SmokeError("unsupported archive formatVersion was not refused", {
      findings: verification.findings,
    })
  }
  const dest = join(workspace, "incompatible-extracted")
  let refused = false
  try {
    safeExtractArchive({ archivePath, checksumPath, dest })
  } catch (error) {
    if (!(error instanceof ArchiveError)) throw error
    refused = true
  }
  if (!refused || existsSync(dest)) {
    throw new SmokeError("unsupported archive formatVersion produced partial extraction output")
  }
  return { refused, findings: verification.findings }
}

export function runConsumerSmoke({
  repoRoot = DEFAULT_REPO,
  archivePath = null,
  checksumPath = null,
  baseDir = null,
  keep = false,
} = {}) {
  const repo = resolve(repoRoot)
  if (!existsSync(repo)) throw new SmokeError(`repository root does not exist: ${repo}`, { exitCode: 2 })
  const parent = baseDir ? resolve(baseDir) : tmpdir()
  mkdirSync(parent, { recursive: true })
  const workspace = mkdtempSync(join(parent, "peritia-consumer-smoke-"))
  const checks = []
  const findings = []
  let completed = false
  try {
    const built = archivePath ? null : buildReleaseArchive({ root: repo })
    const archiveFile = archivePath ? resolve(archivePath) : join(workspace, built.filename)
    const checksumFile = checksumPath ? resolve(checksumPath) : `${archiveFile}.sha256`
    if (built) {
      writeFileSync(archiveFile, built.archiveBytes)
      writeFileSync(checksumFile, built.checksumText)
    }
    const verification = verifyArchiveFile(archiveFile, { checksumPath: checksumFile, requireChecksum: true })
    if (!verification.ok) {
      const rules = verification.findings.map((finding) => finding.rule).join(", ")
      throw new SmokeError(`archive verification failed: ${rules}`, {
        findings: verification.findings,
        exitCode: verification.exitCode === 2 ? 2 : 1,
      })
    }
    const manifest = verification.manifest
    checks.push("archive-verified")

    const extracted = join(workspace, "extracted")
    const extractedResult = safeExtractArchive({
      archivePath: archiveFile,
      checksumPath: checksumFile,
      dest: extracted,
    })
    const extractedClosure = verifyRuntimeDependencyClosure(extracted, {
      label: "extracted-archive",
    })
    if (!existsSync(join(extracted, "node_modules", "commander", "LICENSE"))) {
      throw new SmokeError("extracted archive is missing the commander LICENSE")
    }
    if (existsSync(join(extracted, ".git"))) {
      throw new SmokeError("extracted archive unexpectedly contains .git")
    }
    checks.push("archive-extracted-safely")
    checks.push("archive:allowlisted-runtime-dependency-closure")

    const archiveSmoke = runPeritiaSmoke({
      entryDir: extracted,
      label: "archive",
      baseDir: workspace,
      requireVersion: manifest.package.version,
      full: true,
    })
    checks.push(
      "archive:peritia-version-and-help",
      "archive:capability-read-only",
      "archive:init-doctor-plan-apply-rollback",
    )

    // Fresh runtime-only checkout copy: no .git/backlog/evals/dev tooling; it
    // stages exactly the allowlisted installed runtime dependency closure from
    // this already `npm ci`'d checkout (no dev dependencies, no network/npm at
    // smoke time).
    const checkout = join(workspace, "fresh-checkout")
    writeRuntimeCheckout(repo, checkout)
    const checkoutClosure = verifyRuntimeDependencyClosure(checkout, {
      label: "fresh-checkout",
    })
    const checkoutMode = {
      noDevDependencies:
        !existsSync(join(checkout, "node_modules", "typescript")) &&
        !existsSync(join(checkout, "node_modules", "dependency-cruiser")) &&
        !existsSync(join(checkout, "node_modules", ".bin")),
      runtimeDependencyOnly: checkoutClosure.topLevel.length === 1 && checkoutClosure.topLevel[0] === "commander",
      hasGit: existsSync(join(checkout, ".git")),
      hasBacklog: existsSync(join(checkout, "backlog")),
      hasEvals: existsSync(join(checkout, "evals")),
    }
    if (!checkoutMode.noDevDependencies || !checkoutMode.runtimeDependencyOnly || checkoutMode.hasGit || checkoutMode.hasBacklog || checkoutMode.hasEvals) {
      throw new SmokeError("fresh runtime-only checkout copy contains forbidden dev paths or missing runtime closure", { details: checkoutMode })
    }
    checks.push("fresh-checkout:staged-runtime-dependency-closure")
    const checkoutSmoke = runPeritiaSmoke({
      entryDir: checkout,
      label: "fresh-checkout",
      baseDir: workspace,
      requireVersion: manifest.package.version,
      full: true,
    })
    checks.push(
      "fresh-checkout:peritia-version-and-help",
      "fresh-checkout:capability-read-only",
      "fresh-checkout:init-doctor-plan-apply-rollback",
    )

    // Standalone skill copy: one skill directory copied by itself, no symlinks.
    const standaloneRoot = join(workspace, "standalone-skills")
    const standaloneSkill = join(standaloneRoot, "review-code")
    mkdirSync(standaloneRoot, { recursive: true })
    copyTree(join(extracted, "skills", "review-code"), standaloneSkill)
    walkRejectSymlinks(standaloneSkill)
    if (!existsSync(join(standaloneSkill, "SKILL.md"))) {
      throw new SmokeError("standalone skill copy is missing SKILL.md")
    }
    const standaloneEnv = makeIsolatedEnv(join(workspace, "standalone-env"))
    const standaloneLint = runCommand(
      join(extracted, "bin", "peritia.mjs"),
      ["skill", "lint", "--root", standaloneRoot],
      { cwd: workspace, env: standaloneEnv.env },
    )
    assertStatus(standaloneLint, "standalone-skill-lint", 0)
    if (!/Scanned 1 SKILL\.md/.test(standaloneLint.stdout)) {
      throw new SmokeError('standalone skill copy did not lint its SKILL.md', {
        stdout: standaloneLint.stdout,
        stderr: standaloneLint.stderr,
      })
    }
    mkdirSync(join(workspace, "standalone-project"), { recursive: true })
    const standaloneShow = runCommand(
      join(extracted, "bin", "peritia.mjs"),
      [
        "capability",
        "show",
        "review-code",
        "--project",
        join(workspace, "standalone-project"),
        "--skills",
        standaloneRoot,
        "--skills-index",
        join(extracted, "skills.index.json"),
        "--json",
      ],
      { cwd: workspace, env: standaloneEnv.env },
    )
    assertStatus(standaloneShow, "standalone-skill-show", 0)
    parseJson(standaloneShow, "standalone-skill-show")
    checks.push("archive:standalone-skill-copy")

    // Archive consumed via copy and symlink.
    const copyDir = join(workspace, "archive-copy")
    copyTree(extracted, copyDir)
    runPeritiaSmoke({
      entryDir: copyDir,
      label: "archive-copy",
      baseDir: workspace,
      requireVersion: manifest.package.version,
      full: false,
    })
    checks.push("archive:copy-consumption")

    const symlinkDir = join(workspace, "archive-symlink")
    symlinkSync(extracted, symlinkDir, "dir")
    runPeritiaSmoke({
      entryDir: symlinkDir,
      label: "archive-symlink",
      baseDir: workspace,
      requireVersion: manifest.package.version,
      full: false,
    })
    checks.push("archive:symlink-consumption")

    // Skill-level symlink consumption under a project-local host root.
    const skillSymlinkProject = join(workspace, "skill-symlink-project")
    mkdirSync(join(skillSymlinkProject, ".opencode", "skills"), { recursive: true })
    symlinkSync(
      join(extracted, "skills", "review-code"),
      join(skillSymlinkProject, ".opencode", "skills", "review-code"),
      "dir",
    )
    const skillSymlinkEnv = makeIsolatedEnv(join(workspace, "skill-symlink-env"))
    const skillSymlinkShow = runCommand(
      join(extracted, "bin", "peritia.mjs"),
      [
        "capability",
        "show",
        "review-code",
        "--project",
        skillSymlinkProject,
        "--skills",
        join(extracted, "skills"),
        "--skills-index",
        join(extracted, "skills.index.json"),
        "--json",
      ],
      { cwd: workspace, env: skillSymlinkEnv.env },
    )
    assertStatus(skillSymlinkShow, "skill-symlink-show", 0)
    const skillSymlinkReport = parseJson(skillSymlinkShow, "skill-symlink-show")
    const shown = Array.isArray(skillSymlinkReport.skills)
      ? skillSymlinkReport.skills.find((skill) => skill.id === "review-code")
      : null
    if (!shown || !existsSync(join(skillSymlinkProject, ".opencode", "skills", "review-code", "SKILL.md"))) {
      throw new SmokeError("skill symlink consumption did not resolve through the project host root", {
        stdout: skillSymlinkShow.stdout,
      })
    }
    checks.push("archive:skill-symlink-consumption")

    // Upgrade/rollback between two temp extracted versions.
    const v2Source = join(workspace, "v2-source")
    copyTree(checkout, v2Source)
    const v2PackagePath = join(v2Source, "package.json")
    const v2Package = JSON.parse(readFileSync(v2PackagePath, "utf8"))
    const v1VersionText = manifest.package.version
    const bumpPatch = (version) => {
      const match = String(version).match(/^(\d+)\.(\d+)\.(\d+)(.*)$/)
      return match ? `${match[1]}.${match[2]}.${Number(match[3]) + 1}${match[4]}` : `${version}.1`
    }
    const v2VersionText = bumpPatch(v1VersionText)
    v2Package.version = v2VersionText
    writeFileSync(v2PackagePath, `${JSON.stringify(v2Package, null, 2)}\n`)
    const v2Archive = join(workspace, "peritia-v2.tar.gz")
    const v2Built = buildReleaseArchive({ root: v2Source, archiveName: basename(v2Archive) })
    const v2Checksum = `${v2Archive}.sha256`
    writeFileSync(v2Archive, v2Built.archiveBytes)
    writeFileSync(v2Checksum, v2Built.checksumText)
    if (!verifyArchiveFile(v2Archive, { checksumPath: v2Checksum, requireChecksum: true }).ok) {
      throw new SmokeError("v2 temp archive failed verification")
    }
    const v1Dir = join(workspace, "versions", "v1")
    const v2Dir = join(workspace, "versions", "v2")
    mkdirSync(dirname(v1Dir), { recursive: true })
    copyTree(extracted, v1Dir)
    safeExtractArchive({ archivePath: v2Archive, checksumPath: v2Checksum, dest: v2Dir })
    const active = join(workspace, "active-version")
    symlinkSync(v1Dir, active, "dir")
    const upgradeEnv = makeIsolatedEnv(join(workspace, "upgrade-env"))
    writeFileSync(join(upgradeEnv.home, "sentinel.txt"), "upgrade-home-sentinel\n")
    const upgradeHomeBefore = snapshotTree(upgradeEnv.home)
    const upgradeProject = join(workspace, "upgrade-project")
    mkdirSync(upgradeProject, { recursive: true })
    const sentinelPath = join(upgradeProject, "project-sentinel.txt")
    writeFileSync(sentinelPath, "preserve this project file\n")
    const activeScript = join(active, "bin", "peritia.mjs")
    const upgradeRun = (step, args, expected = 0) => {
      const result = runCommand(activeScript, args, { cwd: workspace, env: upgradeEnv.env })
      assertStatus(result, step, expected)
      return result
    }
    const v1Version = upgradeRun("upgrade-v1-version", ["--version"])
    if (v1Version.stdout !== `peritia ${v1VersionText}\n`) {
      throw new SmokeError(`v1 version was ${JSON.stringify(v1Version.stdout)}`)
    }
    const upgradeInit = parseJson(
      upgradeRun("upgrade-v1-init", ["init", "--project", upgradeProject, "--json"]),
      "upgrade-v1-init",
    )
    if (upgradeInit.ok !== true) throw new SmokeError("upgrade v1 init failed")
    parseJson(upgradeRun("upgrade-v1-doctor", ["doctor", "--project", upgradeProject, "--json"]), "upgrade-v1-doctor")
    const upgradePlan = parseJson(
      upgradeRun("upgrade-v1-plan", ["activation", "plan", "--project", upgradeProject, "--json"]),
      "upgrade-v1-plan",
    )
    const upgradeApply = parseJson(
      upgradeRun("upgrade-v1-apply", [
        "activation",
        "apply",
        "--project",
        upgradeProject,
        "--plan-digest",
        upgradePlan.digest,
        "--yes",
        "--created-at",
        FIXED_APPLY_AT,
        "--json",
      ]),
      "upgrade-v1-apply",
    )
    if (upgradeApply.status !== "applied") throw new SmokeError("upgrade v1 apply failed")
    const profileBeforeUpgrade = readFileSync(join(upgradeProject, ".peritia", "profile.json"), "utf8")

    unlinkSync(active)
    symlinkSync(v2Dir, active, "dir")
    const v2Version = upgradeRun("upgrade-v2-version", ["--version"])
    if (v2Version.stdout !== `peritia ${v2VersionText}\n`) {
      throw new SmokeError(`v2 version was ${JSON.stringify(v2Version.stdout)}`)
    }
    parseJson(upgradeRun("upgrade-v2-doctor", ["doctor", "--project", upgradeProject, "--json"]), "upgrade-v2-doctor")
    if (readFileSync(sentinelPath, "utf8") !== "preserve this project file\n") {
      throw new SmokeError("upgrade did not preserve the project sentinel file")
    }
    if (readFileSync(join(upgradeProject, ".peritia", "profile.json"), "utf8") !== profileBeforeUpgrade) {
      throw new SmokeError("upgrade did not preserve the project profile")
    }

    unlinkSync(active)
    symlinkSync(v1Dir, active, "dir")
    const backVersion = upgradeRun("rollback-v1-version", ["--version"])
    if (backVersion.stdout !== `peritia ${v1VersionText}\n`) {
      throw new SmokeError(`rolled back version was ${JSON.stringify(backVersion.stdout)}`)
    }
    const upgradeRollback = parseJson(
      upgradeRun("upgrade-rollback", [
        "activation",
        "rollback",
        "--project",
        upgradeProject,
        "--created-at",
        FIXED_ROLLBACK_AT,
        "--json",
      ]),
      "upgrade-rollback",
    )
    if (upgradeRollback.status !== "rolled_back") throw new SmokeError("upgrade rollback failed")
    if (readFileSync(sentinelPath, "utf8") !== "preserve this project file\n") {
      throw new SmokeError("rollback did not preserve the project sentinel file")
    }
    if (readFileSync(join(upgradeProject, ".peritia", "profile.json"), "utf8") !== profileBeforeUpgrade) {
      throw new SmokeError("rollback did not preserve the project profile")
    }
    const upgradeHomeAfter = snapshotTree(upgradeEnv.home)
    if (JSON.stringify(upgradeHomeAfter) !== JSON.stringify(upgradeHomeBefore)) {
      throw new SmokeError("upgrade/rollback mutated the isolated HOME")
    }
    checks.push("upgrade:switch-to-newer-and-rollback")

    const incompatible = verifyIncompatibleFormatRefusal({ built: built ?? { manifest, files: [] }, workspace, env: makeIsolatedEnv(join(workspace, "format-env")).env })
    if (!incompatible.refused) throw new SmokeError("incompatible archive format was not refused")
    checks.push("format:unsupported-version-refusal")

    const forbiddenLogs = []
    const findForbiddenLogs = (dir) => {
      for (const item of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, item.name)
        if (item.isDirectory()) findForbiddenLogs(full)
        else if (item.name === "forbidden-tools.log") forbiddenLogs.push(full)
      }
    }
    findForbiddenLogs(workspace)
    if (forbiddenLogs.length > 0) {
      throw new SmokeError("consumer smoke invoked npm/npx or another forbidden global tool", {
        forbiddenLogs: forbiddenLogs.map((file) => readFileSync(file, "utf8")),
      })
    }

    if (!archiveSmoke.homeUnchanged || !checkoutSmoke.homeUnchanged) {
      throw new SmokeError("consumer smoke did not preserve an isolated HOME")
    }
    checks.push("security:isolated-home-unchanged")

    if (archiveSmoke.checks.length === 0 || checkoutSmoke.checks.length === 0) {
      throw new SmokeError("consumer smoke reported no executed steps")
    }
    completed = true
    const result = {
      ok: true,
      checks,
      findings,
      archive: {
        formatVersion: manifest.formatVersion,
        package: manifest.package,
        source: manifest.source,
        sha256: verification.sha256,
        bytes: built ? built.archiveBytes.length : null,
        dependency: manifest.dependencies,
      },
      modes: {
        archive: {
          runtimeDependencyOnly: true,
          noDevDependencies: true,
          dependencyClosure: extractedClosure,
          checks: archiveSmoke.checks,
        },
        "fresh-checkout": { ...checkoutMode, checks: checkoutSmoke.checks },
      },
      isolatedHomeUnchanged: true,
      extractedSha256: extractedResult.sha256,
      cleaned: !keep,
      keptWorkspace: keep ? workspace : null,
    }
    if (keep) return result
    return result
  } finally {
    if (!keep || !completed) rmSync(workspace, { recursive: true, force: true })
  }
}

function parseCliArgs(argv) {
  const options = {
    repo: null,
    archive: null,
    checksum: null,
    baseDir: null,
    keep: false,
    json: false,
    help: false,
  }
  const takeValue = (index, flag) => {
    const value = argv[index + 1]
    if (value === undefined || value.startsWith("--")) throw new SmokeError(`${flag} requires a value`, { exitCode: 2 })
    return value
  }
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === "--help" || arg === "-h") options.help = true
    else if (arg === "--json") options.json = true
    else if (arg === "--keep") options.keep = true
    else if (arg === "--repo") {
      options.repo = takeValue(i, arg)
      i += 1
    } else if (arg === "--archive") {
      options.archive = takeValue(i, arg)
      i += 1
    } else if (arg === "--checksum") {
      options.checksum = takeValue(i, arg)
      i += 1
    } else if (arg === "--base-dir") {
      options.baseDir = takeValue(i, arg)
      i += 1
    } else if (arg.startsWith("-")) {
      throw new SmokeError(`unknown option ${arg}`, { exitCode: 2 })
    } else {
      throw new SmokeError(`unexpected argument ${arg}`, { exitCode: 2 })
    }
  }
  return options
}

function main(argv) {
  const options = parseCliArgs(argv)
  if (options.help) {
    process.stdout.write(USAGE)
    return 0
  }
  const result = runConsumerSmoke({
    repoRoot: options.repo ?? DEFAULT_REPO,
    archivePath: options.archive,
    checksumPath: options.checksum,
    baseDir: options.baseDir,
    keep: options.keep,
  })
  if (options.json) {
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
  } else {
    process.stdout.write(
      `ok consumer smoke — archive ${result.archive.package.name}@${result.archive.package.version} (${result.archive.formatVersion}); checks ${result.checks.length}; isolated HOME unchanged; workspace ${result.cleaned ? "cleaned" : `kept at ${result.keptWorkspace}`}\n`,
    )
  }
  return 0
}

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : null
if (invokedPath && invokedPath === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main(process.argv.slice(2))
  } catch (error) {
    if (error instanceof SmokeError) {
      process.stderr.write(`check-consumer-smoke: ${error.message}\n`)
      if (error.details?.findings?.length) {
        process.stderr.write(
          `${error.details.findings.map((finding) => `error ${finding.rule} — ${finding.message}`).join("\n")}\n`,
        )
      }
      process.exitCode = error.exitCode
    } else if (error instanceof ArchiveError) {
      process.stderr.write(`check-consumer-smoke: ${error.message}\n`)
      process.exitCode = error.exitCode
    } else {
      process.stderr.write(`check-consumer-smoke: ${error?.message ?? error}\n`)
      process.exitCode = 2
    }
  }
}
