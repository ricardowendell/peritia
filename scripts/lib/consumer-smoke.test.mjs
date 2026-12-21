import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  SmokeError,
  runConsumerSmoke,
  runPeritiaSmoke,
} from "../check-consumer-smoke.mjs"
import { buildReleaseArchive, formatChecksumText, sha256Hex } from "./release-archive.mjs"

const here = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(here, "..", "..")
const SMOKE_CLI = join(REPO, "scripts", "check-consumer-smoke.mjs")
const RELEASE_WORKFLOW = join(REPO, ".github", "workflows", "release.yml")

function tempRoot(prefix = "consumer-smoke-test-") {
  return mkdtempSync(join(tmpdir(), prefix))
}

function runSmokeCli(args, options = {}) {
  return spawnSync(process.execPath, [SMOKE_CLI, ...args], {
    cwd: options.cwd ?? REPO,
    encoding: "utf8",
    env: options.env ?? process.env,
  })
}

test("clean consumer smoke passes from extracted archive and fresh runtime-only checkout with isolated HOME", () => {
  const result = runConsumerSmoke({ repoRoot: REPO })
  assert.equal(result.ok, true, JSON.stringify(result.findings ?? []))
  assert.deepEqual(result.findings, [])
  assert.equal(result.modes.archive.runtimeDependencyOnly, true)
  assert.equal(result.modes.archive.noDevDependencies, true)
  assert.deepEqual(result.modes.archive.dependencyClosure.topLevel, ["commander"])
  assert.equal(result.modes.archive.dependencyClosure.files.length, 9)
  assert.ok(
    result.modes.archive.dependencyClosure.files.includes("node_modules/commander/LICENSE"),
  )
  assert.equal(result.modes["fresh-checkout"].runtimeDependencyOnly, true)
  assert.equal(result.modes["fresh-checkout"].noDevDependencies, true)
  assert.equal(result.modes["fresh-checkout"].hasGit, false)
  assert.equal(result.modes["fresh-checkout"].hasBacklog, false)
  assert.equal(result.modes["fresh-checkout"].hasEvals, false)
  assert.equal(result.isolatedHomeUnchanged, true)
  assert.equal(result.cleaned, true)
  assert.equal(result.keptWorkspace, null)
  assert.equal(result.archive.formatVersion, 1)
  assert.equal(result.archive.package.name, "agent-skills")
  assert.equal(result.archive.package.version, "1.1.0-preview.1")
  assert.equal(result.archive.dependency.name, "commander")
  assert.equal(result.archive.dependency.version, "15.1.0")
  assert.equal(result.archive.dependency.license, "MIT")
  assert.match(result.archive.dependency.integrity, /^sha512-[A-Za-z0-9+/=]+$/)
  assert.ok(result.archive.sha256.match(/^[0-9a-f]{64}$/))
  assert.ok(result.archive.bytes > 1000)
  for (const label of ["capability-list", "capability-show", "capability-doctor", "no-npm-or-global-tools"]) {
    assert.ok(result.modes.archive.checks.includes(label), `archive smoke missing ${label}`)
    assert.ok(result.modes["fresh-checkout"].checks.includes(label), `fresh-checkout smoke missing ${label}`)
  }

  for (const label of [
    "archive:allowlisted-runtime-dependency-closure",
    "archive:peritia-version-and-help",
    "archive:capability-read-only",
    "archive:init-doctor-plan-apply-rollback",
    "fresh-checkout:staged-runtime-dependency-closure",
    "fresh-checkout:peritia-version-and-help",
    "fresh-checkout:capability-read-only",
    "fresh-checkout:init-doctor-plan-apply-rollback",
    "archive:standalone-skill-copy",
    "archive:copy-consumption",
    "archive:symlink-consumption",
    "archive:skill-symlink-consumption",
    "upgrade:switch-to-newer-and-rollback",
    "format:unsupported-version-refusal",
    "security:isolated-home-unchanged",
  ]) {
    assert.ok(result.checks.includes(label), `missing smoke check ${label}`)
  }
});

test("consumer smoke CLI validates usage, accepts an archive, and fails closed on tampered input", () => {
  const help = runSmokeCli(["--help"])
  assert.equal(help.status, 0)
  assert.match(help.stdout, /Usage: node scripts\/check-consumer-smoke\.mjs/)

  const usage = runSmokeCli(["--wat"])
  assert.equal(usage.status, 2)
  assert.match(usage.stderr, /check-consumer-smoke:/)

  const missing = runSmokeCli(["--archive", join(tempRoot(), "missing.tar.gz")])
  assert.equal(missing.status, 2)
  assert.match(missing.stderr, /check-consumer-smoke:/)

  const root = tempRoot()
  try {
    const built = buildReleaseArchive({ root: REPO })
    const archivePath = join(root, built.filename)
    const checksumPath = `${archivePath}.sha256`
    writeFileSync(archivePath, built.archiveBytes)
    writeFileSync(checksumPath, built.checksumText)
    const tampered = Buffer.from(built.archiveBytes)
    tampered[tampered.length - 1] ^= 0xff
    writeFileSync(archivePath, tampered)
    const bad = runSmokeCli(["--archive", archivePath, "--checksum", checksumPath])
    assert.equal(bad.status, 1, bad.stdout + bad.stderr)
    assert.match(bad.stdout + bad.stderr, /checksum-mismatch|release-archive|consumer smoke/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test("smoke CLI failure propagates a nonzero exit with the failing command named", () => {
  const root = tempRoot("consumer-smoke-failure-")
  try {
    const entry = join(root, "entry")
    mkdirSync(join(entry, "bin"), { recursive: true })
    writeFileSync(join(entry, "package.json"), JSON.stringify({ name: "agent-skills", version: "1.0.0" }))
    writeFileSync(
      join(entry, "bin", "peritia.mjs"),
      '#!/usr/bin/env node\nconsole.error("boom from stub")\nprocess.exit(7)\n',
    )
    assert.throws(
      () => runPeritiaSmoke({ entryDir: entry, label: "stub", baseDir: root, requireVersion: "1.0.0" }),
      (error) =>
        error instanceof SmokeError &&
        error.message.includes("version") &&
        error.details?.status === 7 &&
        error.details?.stderr.includes("boom from stub"),
    )
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test("consumer smoke cleans its workspace even when failure happens and keeps isolated HOME untouched", () => {
  const baseDir = tempRoot("consumer-smoke-cleanup-")
  try {
    const root = join(baseDir, "broken")
    mkdirSync(root, { recursive: true })
    const bad = join(root, "broken.tar.gz")
    writeFileSync(bad, "not a gzip archive\n")
    writeFileSync(`${bad}.sha256`, formatChecksumText(sha256Hex(Buffer.from("not a gzip archive\n")), "broken.tar.gz"))
    assert.throws(() => runConsumerSmoke({ repoRoot: REPO, archivePath: bad, checksumPath: `${bad}.sha256`, baseDir }))
    assert.deepEqual(readdirSync(baseDir).sort(), ["broken"])
  } finally {
    rmSync(baseDir, { recursive: true, force: true })
  }
})

function mutateRelease(from, to) {
  const text = readFileSync(RELEASE_WORKFLOW, "utf8")
  assert.ok(text.includes(from), `release workflow missing fixture precondition: ${JSON.stringify(from)}`)
  return text.replace(from, to)
}

const RELEASE_INSTALL = "npm ci --ignore-scripts --no-audit --no-fund"
const RELEASE_INSTALL_STEP = `      - name: Install pinned runtime dependency closure
        run: ${RELEASE_INSTALL}`

function validateReleaseInstall(text) {
  const findings = []
  const stepCount = text.split(RELEASE_INSTALL_STEP).length - 1
  if (stepCount !== 1) {
    findings.push(`expected exactly one pinned dependency install step, found ${stepCount}`)
  }
  const runCount = (
    text.match(/^\s*run: npm ci --ignore-scripts --no-audit --no-fund$/gm) ?? []
  ).length
  if (runCount !== 1) {
    findings.push(`expected exactly one ${RELEASE_INSTALL} command, found ${runCount}`)
  }
  const setup = text.indexOf("actions/setup-node@")
  const install = text.indexOf(RELEASE_INSTALL_STEP)
  const validateTag = text.indexOf(
    "      - name: Verify release tag matches package version and CHANGELOG",
  )
  const build = text.indexOf("      - name: Build deterministic release archive and checksum")
  if (!(setup >= 0 && setup < install && install < validateTag && install < build)) {
    findings.push(
      "pinned dependency install must run after setup-node and before tag validation and archive build",
    )
  }
  return findings
}

test("draft release workflow is tag-triggered v*, least-privilege, pinned, secret-free and human-published", () => {
  const text = readFileSync(RELEASE_WORKFLOW, "utf8")
  assert.match(text, /^name: release$/m)
  assert.match(text, /^on:\n  push:\n    tags:\n      - "v\*"$/m)
  assert.doesNotMatch(text, /pull_request_target|pull_request:|workflow_run:|schedule:/)
  assert.doesNotMatch(text, /\bsecrets\s*[.[]/)
  assert.doesNotMatch(text, /^\s*(?:-\s+)?continue-on-error:\s*(?:true|yes|on|1)\s*$/im)

  // Top-level read-only, job-scoped contents: write only for the release job.
  assert.match(text, /^permissions:\n  contents: read\n/m)
  assert.equal((text.match(/^\s+contents: write$/gm) ?? []).length, 1)
  assert.match(text, /^jobs:\n  release:\n/m)
  const jobSection = text.slice(text.indexOf("jobs:"))
  assert.match(jobSection, /^    permissions:\n      contents: write$/m)

  // Verified immutable pins with readable version comments, Node 24, full history, timeout/concurrency.
  for (const snippet of [
    "actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1",
    "actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0",
    "fetch-depth: 0",
    "persist-credentials: false",
    "node-version: 24",
    "timeout-minutes:",
    "concurrency:",
    "runs-on: ubuntu-24.04",
  ]) {
    assert.ok(text.includes(snippet), `release workflow missing ${snippet}`)
  }
  for (const match of text.matchAll(/^\s*(?:-\s+)?uses:\s*(\S+)(?:\s*#\s*(.*))?$/gm)) {
    const value = match[1]
    assert.match(value, /@[0-9a-f]{40}$/, `unpinned action ${value}`)
    assert.match(match[2] ?? "", /\bv?\d+\.\d+(?:\.\d+)?\b/, `missing version comment on ${value}`)
  }

  // Tag/package/CHANGELOG verification, deterministic build, security verify and consumer smoke.
  for (const snippet of [
    "validate-tag",
    "release-archive.mjs",
    "build",
    "--source-commit",
    "--tag",
    "verify",
    "check-consumer-smoke.mjs",
    "node --test scripts/lib/release-archive.test.mjs",
  ]) {
    assert.ok(text.includes(snippet), `release workflow missing ${snippet}`)
  }

  // The pinned runtime dependency closure must be installed before archive
  // build; the clean runner has no node_modules until npm ci runs.
  assert.deepEqual(validateReleaseInstall(text), [])
  const missingInstall = mutateRelease(`${RELEASE_INSTALL_STEP}\n`, "")
  assert.ok(
    validateReleaseInstall(missingInstall).some((finding) => /exactly one/.test(finding)),
    "missing dependency install must fail",
  )
  const duplicateInstall = mutateRelease(
    RELEASE_INSTALL_STEP,
    `${RELEASE_INSTALL_STEP}\n${RELEASE_INSTALL_STEP}`,
  )
  assert.ok(
    validateReleaseInstall(duplicateInstall).some((finding) => /exactly one/.test(finding)),
    "duplicate dependency install must fail",
  )
  const installAfterBuild = missingInstall.replace(
    "      - name: Upload archive",
    `${RELEASE_INSTALL_STEP}\n      - name: Upload archive`,
  )
  assert.ok(
    validateReleaseInstall(installAfterBuild).some((finding) => /after setup-node/.test(finding)),
    "dependency install after archive build must fail",
  )

  // Draft-only upload with GITHUB_TOKEN/gh, rerun-safe, never auto-publish/tag/bump.
  assert.match(text, /GH_TOKEN:\s*\$\{\{\s*github\.token\s*\}\}|GITHUB_TOKEN:\s*\$\{\{\s*github\.token\s*\}\}/)
  assert.match(text, /gh release create "\$tag" --draft/)
  assert.match(text, /gh release upload "\$tag"/)
  assert.match(text, /--clobber/)
  assert.match(text, /isDraft/)
  assert.match(text, /already published|refusing/)
  assert.doesNotMatch(text, /--draft[= ]false|--draft=false/)
  assert.doesNotMatch(text, /\bgh release edit\b[^\n]*--draft/)
  assert.doesNotMatch(text, /\bgit tag\b|\bnpm version\b|\bgh release create\b[^\n]*--publish/)
  assert.doesNotMatch(text, /\bpull request\b|\bfork\b/i)

  // No untrusted expression interpolation inside run scripts.
  for (const match of text.matchAll(/^\s*run:\s*[|>][^\n]*\n((?:\s+[^\n]*\n)*)/gm)) {
    assert.doesNotMatch(match[1], /\$\{\{\s*github\.event|\$\{\{\s*inputs\./)
  }
  assert.match(text, /RELEASE_TAG:\s*\$\{\{\s*github\.ref_name\s*\}\}/)
  assert.match(text, /SOURCE_COMMIT:\s*\$\{\{\s*github\.sha\s*\}\}/)

  // Negative mutations keep the intended protections observable.
  const tieredWriteOnlyInJob = mutateRelease(
    "    permissions:\n      contents: write",
    "    permissions:\n      contents: read",
  )
  assert.equal(/^\s*contents: write$/m.test(tieredWriteOnlyInJob), false)
  const unpinnedAction = mutateRelease(
    "actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1",
    "actions/checkout@v7",
  )
  assert.doesNotMatch(unpinnedAction, /actions\/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1/)
  const publishMutation = mutateRelease("--draft", "--publish")
  assert.match(publishMutation, /--publish/)
})
