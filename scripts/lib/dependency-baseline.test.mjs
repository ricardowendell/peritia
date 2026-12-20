// dependency-baseline.test.mjs — model-free tests for the offline dependency
// and lockfile policy baseline (SPEC-0214).
//
// Positive real-repository pass and deterministic output, isolated temporary
// fixture negatives for every policy rule, malformed JSON/usage exit 2 paths
// and missing-allowlist pure-validator checks. Temporary fixture roots are
// created under the OS temp directory and removed in `finally` (and on a
// failed write); no network, scanner, dependency, lockfile or repository file
// is mutated.

import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  RUNTIME_DEPENDENCY_ALLOWLIST,
  validateDependencyBaseline,
} from "../../scripts/check-dependency-baseline.mjs"

const here = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(here, "..", "..")
const CLI = join(REPO, "scripts", "check-dependency-baseline.mjs")
const BASE_PKG = JSON.parse(readFileSync(join(REPO, "package.json"), "utf8"))
const BASE_LOCK = JSON.parse(readFileSync(join(REPO, "package-lock.json"), "utf8"))

function runCli(args, cwd = REPO) {
  return spawnSync(process.execPath, [CLI, ...args], { cwd, encoding: "utf8" })
}

function clone(value) {
  return structuredClone(value)
}

function writeFixture({ pkg = clone(BASE_PKG), lock = clone(BASE_LOCK), mutate, files = {} } = {}) {
  const root = mkdtempSync(join(tmpdir(), "dependency-baseline-fixture-"))
  try {
    if (mutate) mutate({ pkg, lock })
    const documentFiles = {
      "package.json": `${JSON.stringify(pkg, null, 2)}\n`,
      "package-lock.json": `${JSON.stringify(lock, null, 2)}\n`,
      ...files,
    }
    for (const [rel, text] of Object.entries(documentFiles)) {
      if (text === null || text === undefined) continue
      const full = join(root, rel)
      mkdirSync(dirname(full), { recursive: true })
      writeFileSync(full, text)
    }
    return root
  } catch (error) {
    rmSync(root, { recursive: true, force: true })
    throw error
  }
}

function runFixture(options, args = []) {
  let root = null
  try {
    root = writeFixture(options)
    const first = runCli(["--root", root, ...args])
    const second = runCli(["--root", root, ...args])
    return { root, first, second }
  } finally {
    if (root) rmSync(root, { recursive: true, force: true })
  }
}

test("real repository passes the offline dependency baseline deterministically", () => {
  const first = runCli([])
  const second = runCli([])
  assert.equal(first.status, 0, `${first.stdout}${first.stderr}`)
  assert.equal(first.stderr, "")
  assert.equal(first.stdout, second.stdout)
  assert.match(
    first.stdout,
    /^ok dependency baseline — package agent-skills@1\.1\.0-preview\.1; lockfileVersion 3; 1 runtime package; 296 dev-only; 297 non-root entries; 1 install-script entry \(@swc\/core\); 0 errors\n$/,
  )

  const jsonRun = runCli(["--json"])
  assert.equal(jsonRun.status, 0, jsonRun.stderr)
  const parsed = JSON.parse(jsonRun.stdout)
  assert.equal(parsed.ok, true)
  assert.deepEqual(parsed.findings, [])
  assert.equal(parsed.summary.lockfileVersion, 3)
  assert.equal(parsed.summary.runtimePackages, 1)
  assert.equal(parsed.summary.runtimeLockEntries, 1)
  assert.equal(parsed.summary.devOnlyLockEntries, 296)
  assert.equal(parsed.summary.nonRootLockEntries, 297)
  assert.deepEqual(parsed.summary.installScriptEntries, ["node_modules/@swc/core"])
  assert.equal(parsed.summary.errors, 0)

  const pkg = JSON.parse(readFileSync(join(REPO, "package.json"), "utf8"))
  assert.equal(pkg.scripts["security:deps"], "node scripts/check-dependency-baseline.mjs")
  assert.equal(existsSync(join(REPO, "scripts", "check-dependency-baseline.mjs")), true)
})

test("unpinned, non-registry, missing-metadata, install-script, posture, runtime-allowlist and lock-parity violations exit 1", () => {
  const scenarios = [
    {
      name: "unpinned runtime dependency",
      rule: /dependency-pin-not-exact/,
      mutate: ({ pkg }) => {
        pkg.dependencies.commander = "^15.1.0"
      },
    },
    {
      name: "unpinned dev dependency",
      rule: /dependency-pin-not-exact/,
      mutate: ({ pkg }) => {
        pkg.devDependencies["fast-check"] = "~5.0.1"
      },
    },
    {
      name: "non-numeric tag dependency pin",
      rule: /dependency-pin-not-exact/,
      mutate: ({ pkg }) => {
        pkg.devDependencies.oxlint = "latest"
      },
    },
    {
      name: "missing runtime dependency declared in package.json",
      rule: /runtime-dependency-missing/,
      mutate: ({ pkg, lock }) => {
        delete pkg.dependencies.commander
        delete lock.packages[""].dependencies.commander
      },
    },
    {
      name: "unexpected runtime dependency",
      rule: /unexpected-runtime-dependency/,
      mutate: ({ pkg }) => {
        pkg.dependencies.extra = "1.0.0"
      },
    },
    {
      name: "dev and runtime overlap",
      rule: /dev-runtime-overlap/,
      mutate: ({ pkg, lock }) => {
        pkg.devDependencies.commander = "15.1.0"
        lock.packages[""].devDependencies.commander = "15.1.0"
      },
    },
    {
      name: "runtime runtime-dependency version mismatch",
      rule: /runtime-dependency-mismatch/,
      mutate: ({ pkg }) => {
        pkg.dependencies.commander = "15.0.0"
      },
    },
    {
      name: "missing runtime package lock entry",
      rule: /missing-lock-entry|runtime-package-missing/,
      mutate: ({ lock }) => {
        delete lock.packages["node_modules/commander"]
      },
    },
    {
      name: "runtime package marked dev",
      rule: /runtime-marked-dev/,
      mutate: ({ lock }) => {
        lock.packages["node_modules/commander"].dev = true
      },
    },
    {
      name: "runtime version differs from archive allowlist",
      rule: /runtime-version-mismatch/,
      mutate: ({ lock }) => {
        lock.packages["node_modules/commander"].version = "14.0.3"
      },
    },
    {
      name: "runtime license differs from archive allowlist",
      rule: /runtime-license-mismatch/,
      mutate: ({ lock }) => {
        lock.packages["node_modules/commander"].license = "ISC"
      },
    },
    {
      name: "runtime integrity differs from archive allowlist",
      rule: /runtime-integrity-mismatch/,
      mutate: ({ lock }) => {
        lock.packages["node_modules/commander"].integrity = `sha512-${"A".repeat(86)}==`
      },
    },
    {
      name: "runtime resolved URL differs from archive allowlist",
      rule: /runtime-resolved-mismatch/,
      mutate: ({ lock }) => {
        lock.packages["node_modules/commander"].resolved =
          "https://registry.npmjs.org/commander/-/commander-14.0.3.tgz"
      },
    },
    {
      name: "runtime closure declares a transitive dependency",
      rule: /runtime-closure-mismatch/,
      mutate: ({ lock }) => {
        lock.packages["node_modules/commander"].dependencies = { "tiny-dep": "1.0.0" }
      },
    },
    {
      name: "dev closure entry not marked dev",
      rule: /unexpected-runtime-package/,
      mutate: ({ lock }) => {
        delete lock.packages["node_modules/fast-check"].dev
      },
    },
    {
      name: "missing integrity",
      rule: /missing-integrity/,
      mutate: ({ lock }) => {
        delete lock.packages["node_modules/fast-check"].integrity
      },
    },
    {
      name: "invalid integrity algorithm",
      rule: /invalid-integrity/,
      mutate: ({ lock }) => {
        lock.packages["node_modules/fast-check"].integrity = "sha1-abcdefabcdefabcdef"
      },
    },
    {
      name: "missing license",
      rule: /missing-license/,
      mutate: ({ lock }) => {
        delete lock.packages["node_modules/fast-check"].license
      },
    },
    {
      name: "non-permissive license",
      rule: /non-permissive-license/,
      mutate: ({ lock }) => {
        lock.packages["node_modules/fast-check"].license = "GPL-3.0-only"
      },
    },
    {
      name: "file resolved source",
      rule: /non-registry-resolved-source/,
      mutate: ({ lock }) => {
        lock.packages["node_modules/fast-check"].resolved = "file:../fast-check"
      },
    },
    {
      name: "git resolved source",
      rule: /non-registry-resolved-source/,
      mutate: ({ lock }) => {
        lock.packages["node_modules/fast-check"].resolved =
          "git+https://github.com/example/fast-check.git"
      },
    },
    {
      name: "http non-https resolved source",
      rule: /non-registry-resolved-source/,
      mutate: ({ lock }) => {
        lock.packages["node_modules/fast-check"].resolved =
          "http://registry.npmjs.org/fast-check/-/fast-check-5.0.1.tgz"
      },
    },
    {
      name: "missing resolved source",
      rule: /missing-resolved-source/,
      mutate: ({ lock }) => {
        delete lock.packages["node_modules/fast-check"].resolved
      },
    },
    {
      name: "unexpected install script",
      rule: /unexpected-install-script/,
      mutate: ({ lock }) => {
        lock.packages["node_modules/fast-check"].hasInstallScript = true
      },
    },
    {
      name: "stale install-script allowlist entry",
      rule: /stale-install-script-allowlist/,
      mutate: ({ lock }) => {
        delete lock.packages["node_modules/@swc/core"].hasInstallScript
      },
    },
    {
      name: "root lock name mismatch",
      rule: /root-identity-mismatch/,
      mutate: ({ lock }) => {
        lock.packages[""].name = "other-package"
      },
    },
    {
      name: "root lock version mismatch",
      rule: /root-identity-mismatch/,
      mutate: ({ lock }) => {
        lock.packages[""].version = "9.9.9"
      },
    },
    {
      name: "root/lock runtime dependency mismatch",
      rule: /root-dependency-mismatch/,
      mutate: ({ lock }) => {
        lock.packages[""].dependencies.commander = "15.0.0"
      },
    },
    {
      name: "root/lock dev dependency mismatch",
      rule: /root-dev-dependency-mismatch/,
      mutate: ({ lock }) => {
        delete lock.packages[""].devDependencies["fast-check"]
      },
    },
    {
      name: "lockfile version mismatch",
      rule: /lockfile-version-mismatch/,
      mutate: ({ lock }) => {
        lock.lockfileVersion = 2
      },
    },
    {
      name: "missing lock entry for declared dev dependency",
      rule: /missing-lock-entry/,
      mutate: ({ lock }) => {
        delete lock.packages["node_modules/typescript"]
      },
    },
    {
      name: "lock entry version is a file source",
      rule: /lock-version-invalid/,
      mutate: ({ lock }) => {
        lock.packages["node_modules/fast-check"].version = "file:../fast-check"
      },
    },
    {
      name: "lock entry path outside node_modules",
      rule: /unexpected-lock-entry-path/,
      mutate: ({ lock }) => {
        lock.packages["packages/workspace"] = {
          version: "1.0.0",
          resolved: "https://registry.npmjs.org/fast-check/-/fast-check-5.0.1.tgz",
          integrity: `sha512-${"A".repeat(86)}==`,
          license: "MIT",
          dev: true,
        }
      },
    },
  ]

  for (const scenario of scenarios) {
    const { root, first, second } = runFixture({ mutate: scenario.mutate })
    assert.equal(first.status, 1, `${scenario.name}: ${first.stdout}${first.stderr}`)
    assert.equal(first.stderr, "", `${scenario.name} must report policy violations on stdout`)
    assert.equal(first.stdout, second.stdout, `${scenario.name} output must be deterministic`)
    assert.match(first.stdout, scenario.rule, `${scenario.name}: ${first.stdout}`)
    assert.match(first.stdout, /dependency baseline failed — \d+ error/, scenario.name)
    assert.equal(existsSync(root), false, `${scenario.name} temporary fixture root must be removed`)
  }
})

test("malformed JSON, unreadable input and usage errors exit 2 and clean up fixtures", () => {
  const malformedCases = [
    {
      name: "malformed package.json",
      files: {
        "package.json": "{ not json",
        "package-lock.json": `${JSON.stringify(BASE_LOCK)}\n`,
      },
      pattern: /check-dependency-baseline: cannot parse package\.json/,
    },
    {
      name: "malformed package-lock.json",
      files: {
        "package.json": `${JSON.stringify(BASE_PKG)}\n`,
        "package-lock.json": "[ not json",
      },
      pattern: /check-dependency-baseline: cannot parse package-lock\.json/,
    },
    {
      name: "non-object package.json",
      files: {
        "package.json": "[]\n",
        "package-lock.json": `${JSON.stringify(BASE_LOCK)}\n`,
      },
      pattern: /check-dependency-baseline: package\.json must be a JSON object/,
    },
    {
      name: "non-object package-lock.json",
      files: {
        "package.json": `${JSON.stringify(BASE_PKG)}\n`,
        "package-lock.json": "[]\n",
      },
      pattern: /check-dependency-baseline: package-lock\.json must be a JSON object/,
    },
    {
      name: "missing package-lock.json",
      files: {
        "package.json": `${JSON.stringify(BASE_PKG)}\n`,
        "package-lock.json": null,
      },
      pattern: /check-dependency-baseline: cannot read package-lock\.json/,
    },
    {
      name: "empty checkout root",
      files: {
        "package.json": null,
        "package-lock.json": null,
      },
      pattern: /check-dependency-baseline: cannot read package\.json/,
    },
  ]

  for (const scenario of malformedCases) {
    const { root, first, second } = runFixture({ files: scenario.files })
    assert.equal(first.status, 2, `${scenario.name}: ${first.stdout}${first.stderr}`)
    assert.match(first.stderr, scenario.pattern, scenario.name)
    assert.equal(first.stdout, "")
    assert.equal(first.stdout, second.stdout, scenario.name)
    assert.equal(first.stderr, second.stderr, `${scenario.name} stderr must be deterministic`)
    assert.equal(existsSync(root), false, `${scenario.name} temporary fixture root must be removed`)
  }

  const unknownOption = runCli(["--bad-flag"])
  assert.equal(unknownOption.status, 2)
  assert.match(unknownOption.stderr, /check-dependency-baseline: unknown option --bad-flag/)

  const missingOptionValue = runCli(["--root"])
  assert.equal(missingOptionValue.status, 2)
  assert.match(missingOptionValue.stderr, /check-dependency-baseline: --root requires a value/)

  const unexpectedArgument = runCli(["extra"])
  assert.equal(unexpectedArgument.status, 2)
  assert.match(unexpectedArgument.stderr, /check-dependency-baseline: unexpected argument extra/)

  const help = runCli(["--help"])
  assert.equal(help.status, 0)
  assert.match(help.stdout, /Usage: node scripts\/check-dependency-baseline\.mjs/)

  const missingRoot = mkdtempSync(join(tmpdir(), "dependency-baseline-missing-"))
  const missingRootTarget = join(missingRoot, "absent")
  rmSync(missingRoot, { recursive: true, force: true })
  const missingResult = runCli(["--root", missingRootTarget])
  assert.equal(missingResult.status, 2)
  assert.match(missingResult.stderr, /check-dependency-baseline: cannot read package\.json/)
  assert.equal(existsSync(missingRoot), false)
})

test("pure validator treats a missing or invalid allowlist as a fail-closed policy violation", () => {
  const valid = validateDependencyBaseline({ packageJson: clone(BASE_PKG), packageLock: clone(BASE_LOCK) })
  assert.equal(valid.ok, true)
  assert.deepEqual(valid.findings, [])
  assert.equal(valid.summary.errors, 0)

  const missingRuntime = validateDependencyBaseline({
    packageJson: clone(BASE_PKG),
    packageLock: clone(BASE_LOCK),
    runtimeAllowlist: [],
  })
  assert.equal(missingRuntime.ok, false)
  assert.ok(missingRuntime.findings.some((finding) => finding.rule === "allowlist-missing"))

  const missingRuntimeNull = validateDependencyBaseline({
    packageJson: clone(BASE_PKG),
    packageLock: clone(BASE_LOCK),
    runtimeAllowlist: null,
  })
  assert.equal(missingRuntimeNull.ok, false)
  assert.ok(missingRuntimeNull.findings.some((finding) => finding.rule === "allowlist-missing"))

  const missingInstallScriptAllowlist = validateDependencyBaseline({
    packageJson: clone(BASE_PKG),
    packageLock: clone(BASE_LOCK),
    installScriptAllowlist: null,
  })
  assert.equal(missingInstallScriptAllowlist.ok, false)
  assert.ok(missingInstallScriptAllowlist.findings.some((finding) => finding.rule === "allowlist-missing"))

  const invalidEntry = validateDependencyBaseline({
    packageJson: clone(BASE_PKG),
    packageLock: clone(BASE_LOCK),
    runtimeAllowlist: [{ ...RUNTIME_DEPENDENCY_ALLOWLIST[0], integrity: "" }],
  })
  assert.equal(invalidEntry.ok, false)
  assert.ok(invalidEntry.findings.some((finding) => finding.rule === "allowlist-invalid"))
})
