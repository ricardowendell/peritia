#!/usr/bin/env node
// check-dependency-baseline.mjs — offline fail-closed dependency/lockfile policy.
//
// Model-free and read-only: reads package.json and package-lock.json from the
// repository root and validates exact root runtime/dev pins, lockfileVersion 3
// and root name/version/dependency parity, every non-root lock entry's HTTPS
// registry resolved URL + sha512 integrity + non-empty permissive license, the
// declared runtime allowlist closure (commander@15.1.0 from
// scripts/lib/release-archive.mjs) as non-dev with exact
// version/license/integrity/resolved metadata, every other lock entry as
// dev-only, and an explicit allowlist for hasInstallScript entries. It never
// touches the network, runs a scanner/SBOM/signing tool or writes a file; a
// clean result is a policy invariant check, not a vulnerability clearance.
//
// Usage: node scripts/check-dependency-baseline.mjs [--root <path>] [--json] [--help]
//
// Exit codes:
//   0  dependency and lockfile policy invariants hold
//   1  dependency or lockfile policy violation
//   2  usage, unreadable or unparseable input (fail closed)

import { readFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { RUNTIME_DEPENDENCY } from "./lib/release-archive.mjs"

const USAGE = `Usage: node scripts/check-dependency-baseline.mjs [--root <path>] [--json] [--help]

Validate package.json/package-lock.json against the offline dependency
baseline: exact root runtime/dev pins, lockfileVersion 3, root name/version/
dependency parity, HTTPS registry resolved URLs with sha512 integrity and
permissive licenses, the exact runtime allowlist closure (non-dev) and
dev-only dev closure, and an explicit hasInstallScript allowlist. Read-only;
no network, scanner, SBOM, signing/PKI or write. A clean result is not a
vulnerability scan or clean bill of health.

Exit codes:
  0  dependency and lockfile policy invariants hold
  1  dependency or lockfile policy violation
  2  usage, unreadable or unparseable input (fail closed)
`

export const PERMISSIVE_LICENSES = Object.freeze([
  "0BSD",
  "Apache-2.0",
  "Apache-2.0 AND MIT",
  "BSD-2-Clause",
  "BSD-2-Clause-Patent",
  "BSD-3-Clause",
  "BlueOak-1.0.0",
  "CC-BY-4.0",
  "CC0-1.0",
  "ISC",
  "MIT",
  "Python-2.0",
  "Unlicense",
])

// Explicit allowlist for dependency lifecycle install scripts. The current
// lockfile only has @swc/core (dependency-cruiser's parser) with
// hasInstallScript: true; installs still run with --ignore-scripts.
export const ALLOWED_INSTALL_SCRIPT_PACKAGES = Object.freeze(["node_modules/@swc/core"])

// Exact runtime allowlist derived from the release-archive allowlist: only
// commander@15.1.0 ships as runtime, with its pinned registry metadata and
// zero transitive runtime dependencies.
export const RUNTIME_DEPENDENCY_ALLOWLIST = Object.freeze([
  Object.freeze({
    name: RUNTIME_DEPENDENCY.name,
    version: RUNTIME_DEPENDENCY.version,
    license: RUNTIME_DEPENDENCY.license,
    integrity: RUNTIME_DEPENDENCY.integrity,
    resolved: RUNTIME_DEPENDENCY.resolved,
    registry: RUNTIME_DEPENDENCY.registry,
    dependencies: Object.freeze([]),
  }),
])

const EXACT_PIN_RE = /^\d+\.\d+\.\d+$/
const LOCK_VERSION_RE = /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/
const INTEGRITY_RE = /^sha512-[A-Za-z0-9+/]{16,}={0,2}$/
const REGISTRY_URL = "https://registry.npmjs.org/"

function compareText(a, b) {
  return a < b ? -1 : a > b ? 1 : 0
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0
}

function packageNameFromKey(key) {
  const marker = "node_modules/"
  const at = String(key).lastIndexOf(marker)
  return at >= 0 ? String(key).slice(at + marker.length) : String(key)
}

function isRegistryBase(registry) {
  if (typeof registry !== "string" || registry.length === 0) return false
  let url
  try {
    url = new URL(registry)
  } catch {
    return false
  }
  return (
    url.protocol === "https:" &&
    url.hostname === "registry.npmjs.org" &&
    (url.pathname === "/" || url.pathname === "") &&
    registry.replace(/\/$/, "") === REGISTRY_URL.replace(/\/$/, "")
  )
}

function isRegistryResolved(resolved) {
  if (typeof resolved !== "string" || resolved.length === 0) return false
  let url
  try {
    url = new URL(resolved)
  } catch {
    return false
  }
  return (
    url.protocol === "https:" &&
    url.hostname === "registry.npmjs.org" &&
    resolved.startsWith(REGISTRY_URL) &&
    url.pathname.endsWith(".tgz")
  )
}

function sortedEntries(value) {
  return Object.entries(value).sort(([a], [b]) => compareText(a, b))
}

function sameStringMap(left, right) {
  const a = sortedEntries(left)
  const b = sortedEntries(right)
  return JSON.stringify(a) === JSON.stringify(b)
}

function formatPackageList(keys) {
  const names = [...new Set(keys.map(packageNameFromKey))].sort(compareText)
  if (names.length === 0) return "none"
  return names.join(", ")
}

/**
 * Validate parsed package.json and package-lock.json documents against the
 * declared runtime/install-script allowlists. Pure data-in / findings-out.
 */
export function validateDependencyBaseline({
  packageJson,
  packageLock,
  runtimeAllowlist = RUNTIME_DEPENDENCY_ALLOWLIST,
  installScriptAllowlist = ALLOWED_INSTALL_SCRIPT_PACKAGES,
} = {}) {
  const findings = []
  const add = (rule, subject, message) => {
    findings.push({ rule, level: "error", subject: String(subject), message: String(message) })
  }
  const finish = (summaryExtra = {}) => {
    findings.sort(
      (a, b) =>
        compareText(a.rule, b.rule) ||
        compareText(a.subject, b.subject) ||
        compareText(a.message, b.message),
    )
    const summary = {
      packageName: typeof packageJson?.name === "string" ? packageJson.name : null,
      packageVersion: typeof packageJson?.version === "string" ? packageJson.version : null,
      lockfileVersion: Number.isInteger(packageLock?.lockfileVersion)
        ? packageLock.lockfileVersion
        : null,
      runtimePackages: 0,
      runtimeLockEntries: 0,
      devOnlyLockEntries: 0,
      nonRootLockEntries: 0,
      installScriptEntries: [],
      ...summaryExtra,
      errors: findings.length,
    }
    return { ok: findings.length === 0, findings, summary }
  }

  if (!Array.isArray(runtimeAllowlist) || runtimeAllowlist.length === 0) {
    add(
      "allowlist-missing",
      "runtimeAllowlist",
      "runtime dependency allowlist must declare at least one exact package entry",
    )
    return finish()
  }
  if (!Array.isArray(installScriptAllowlist)) {
    add(
      "allowlist-missing",
      "installScriptAllowlist",
      "install-script allowlist must be an array (possibly empty)",
    )
    return finish()
  }

  const expectedRuntime = new Map()
  for (let index = 0; index < runtimeAllowlist.length; index++) {
    const entry = runtimeAllowlist[index]
    const label = `runtimeAllowlist[${index}]`
    if (!isPlainObject(entry)) {
      add("allowlist-invalid", label, "runtime allowlist entry must be an object")
      continue
    }
    const valid =
      isNonEmptyString(entry.name) &&
      EXACT_PIN_RE.test(String(entry.version ?? "")) &&
      isNonEmptyString(entry.license) &&
      INTEGRITY_RE.test(String(entry.integrity ?? "")) &&
      isRegistryResolved(entry.resolved) &&
      isRegistryBase(entry.registry)
    if (!valid) {
      add(
        "allowlist-invalid",
        label,
        "runtime allowlist entry needs an exact version, license, sha512 integrity and HTTPS registry metadata",
      )
      continue
    }
    if (expectedRuntime.has(entry.name)) {
      add("allowlist-invalid", `runtimeAllowlist.${entry.name}`, `duplicate runtime allowlist entry ${entry.name}`)
      continue
    }
    expectedRuntime.set(entry.name, entry)
  }
  if (expectedRuntime.size === 0) {
    add("allowlist-missing", "runtimeAllowlist", "runtime allowlist has no valid exact package entry")
    return finish()
  }

  if (!isPlainObject(packageJson)) {
    add("package-json-invalid", "package.json", "package.json must be a JSON object")
    return finish()
  }
  const pkgName = packageJson.name
  const pkgVersion = packageJson.version
  if (!isNonEmptyString(pkgName) || !isNonEmptyString(pkgVersion)) {
    add("package-json-invalid", "package.json", "package.json must declare string name and version")
  }

  const dependencies = isPlainObject(packageJson.dependencies) ? packageJson.dependencies : {}
  if (packageJson.dependencies !== undefined && !isPlainObject(packageJson.dependencies)) {
    add("dependency-map-invalid", "dependencies", "package.json dependencies must be an object")
  }
  const devDependencies = isPlainObject(packageJson.devDependencies)
    ? packageJson.devDependencies
    : {}
  if (packageJson.devDependencies !== undefined && !isPlainObject(packageJson.devDependencies)) {
    add("dependency-map-invalid", "devDependencies", "package.json devDependencies must be an object")
  }

  for (const [kind, map] of [
    ["dependencies", dependencies],
    ["devDependencies", devDependencies],
  ]) {
    for (const [name, spec] of sortedEntries(map)) {
      if (typeof spec !== "string" || !EXACT_PIN_RE.test(spec)) {
        add(
          "dependency-pin-not-exact",
          `${kind}.${name}`,
          `${kind}.${name} must be an exact X.Y.Z pin (no range, tag or source), found ${JSON.stringify(spec)}`,
        )
      }
    }
  }

  for (const [name, allowed] of sortedEntries(Object.fromEntries(expectedRuntime))) {
    if (!Object.hasOwn(dependencies, name)) {
      add(
        "runtime-dependency-missing",
        `dependencies.${name}`,
        `package.json must declare the allowlisted runtime dependency ${name}@${allowed.version}`,
      )
    } else if (dependencies[name] !== allowed.version) {
      add(
        "runtime-dependency-mismatch",
        `dependencies.${name}`,
        `runtime dependency ${name} must be pinned to allowlisted ${allowed.version}, found ${JSON.stringify(dependencies[name])}`,
      )
    }
  }
  for (const name of Object.keys(dependencies).sort(compareText)) {
    if (!expectedRuntime.has(name)) {
      add(
        "unexpected-runtime-dependency",
        `dependencies.${name}`,
        `runtime dependency ${name} is not in the declared allowlist (${[...expectedRuntime.keys()].sort(compareText).join(", ")})`,
      )
    }
    if (Object.hasOwn(devDependencies, name)) {
      add(
        "dev-runtime-overlap",
        name,
        `dependency ${name} must not be declared in both dependencies and devDependencies`,
      )
    }
  }

  if (!isPlainObject(packageLock)) {
    add("package-lock-invalid", "package-lock.json", "package-lock.json must be a JSON object")
    return finish()
  }
  if (packageLock.lockfileVersion !== 3) {
    add(
      "lockfile-version-mismatch",
      "lockfileVersion",
      `package-lock.json lockfileVersion must be 3, found ${JSON.stringify(packageLock.lockfileVersion)}`,
    )
  }
  if (!isPlainObject(packageLock.packages)) {
    add("package-lock-invalid", "packages", "package-lock.json must contain a packages object")
    return finish()
  }

  const root = packageLock.packages[""]
  if (!isPlainObject(root)) {
    add("root-entry-missing", 'packages[""]', 'package-lock.json is missing its root packages[""] entry')
  } else {
    const identityMismatch =
      root.name !== pkgName ||
      root.version !== pkgVersion ||
      (packageLock.name !== undefined && packageLock.name !== pkgName) ||
      (packageLock.version !== undefined && packageLock.version !== pkgVersion)
    if (identityMismatch) {
      add(
        "root-identity-mismatch",
        'packages[""]',
        `lock root name/version must match package.json ${pkgName}@${pkgVersion}, found ${root.name}@${root.version} (lock top ${packageLock.name}@${packageLock.version})`,
      )
    }
    const rootDependencies = isPlainObject(root.dependencies) ? root.dependencies : {}
    const rootDevDependencies = isPlainObject(root.devDependencies) ? root.devDependencies : {}
    if (!sameStringMap(rootDependencies, dependencies)) {
      add(
        "root-dependency-mismatch",
        'packages[""].dependencies',
        "lock root dependencies must exactly match package.json dependencies",
      )
    }
    if (!sameStringMap(rootDevDependencies, devDependencies)) {
      add(
        "root-dev-dependency-mismatch",
        'packages[""].devDependencies',
        "lock root devDependencies must exactly match package.json devDependencies",
      )
    }
  }

  for (const name of [...Object.keys(dependencies), ...Object.keys(devDependencies)].sort(compareText)) {
    const key = `node_modules/${name}`
    if (!Object.hasOwn(packageLock.packages, key)) {
      add("missing-lock-entry", key, `package-lock.json is missing the lock entry for declared root dependency ${name}`)
    }
  }

  const lockEntryEntries = Object.entries(packageLock.packages)
    .filter(([key]) => key !== "")
    .sort(([a], [b]) => compareText(a, b))
  const runtimeEntryKeys = new Set([...expectedRuntime.keys()].map((name) => `node_modules/${name}`))
  const installScriptEntries = []
  let runtimeLockEntries = 0
  let devOnlyLockEntries = 0

  for (const [name, allowed] of sortedEntries(Object.fromEntries(expectedRuntime))) {
    const key = `node_modules/${name}`
    const entry = packageLock.packages[key]
    if (!isPlainObject(entry)) {
      add(
        "runtime-package-missing",
        key,
        `lock entry for allowlisted runtime package ${name}@${allowed.version} is missing`,
      )
    }
  }

  for (const [key, raw] of lockEntryEntries) {
    if (!isPlainObject(raw)) {
      add("lock-entry-invalid", key, `lock entry ${key} must be an object`)
      continue
    }
    if (!key.startsWith("node_modules/")) {
      add("unexpected-lock-entry-path", key, `lock entry path must be under node_modules/, found ${key}`)
    }
    if (typeof raw.version !== "string" || !LOCK_VERSION_RE.test(raw.version)) {
      add(
        "lock-version-invalid",
        key,
        `lock entry ${key} must declare an exact version (no file/git source), found ${JSON.stringify(raw.version)}`,
      )
    }
    if (typeof raw.resolved !== "string" || raw.resolved.length === 0) {
      add("missing-resolved-source", key, `lock entry ${key} is missing a resolved registry URL`)
    } else if (!isRegistryResolved(raw.resolved)) {
      add(
        "non-registry-resolved-source",
        key,
        `lock entry ${key} resolved source must be an HTTPS registry.npmjs.org .tgz URL, found ${raw.resolved}`,
      )
    }
    if (!isNonEmptyString(raw.integrity)) {
      add("missing-integrity", key, `lock entry ${key} is missing an integrity hash`)
    } else if (!INTEGRITY_RE.test(raw.integrity)) {
      add(
        "invalid-integrity",
        key,
        `lock entry ${key} integrity must be a sha512- base64 digest, found ${JSON.stringify(raw.integrity)}`,
      )
    }
    if (!isNonEmptyString(raw.license)) {
      add("missing-license", key, `lock entry ${key} is missing a license`)
    } else if (!PERMISSIVE_LICENSES.includes(raw.license)) {
      add(
        "non-permissive-license",
        key,
        `lock entry ${key} license ${JSON.stringify(raw.license)} is not in the declared permissive license set`,
      )
    }
    if (raw.hasInstallScript === true) {
      installScriptEntries.push(key)
      if (!installScriptAllowlist.includes(key)) {
        add(
          "unexpected-install-script",
          key,
          `lock entry ${key} declares hasInstallScript but is not in the explicit install-script allowlist`,
        )
      }
    }

    const isRuntimeKey = runtimeEntryKeys.has(key)
    if (isRuntimeKey) {
      runtimeLockEntries += 1
      const allowed = expectedRuntime.get(packageNameFromKey(key))
      if (raw.dev === true) {
        add("runtime-marked-dev", key, `runtime package ${key} must be marked non-dev (dev must not be true)`)
      }
      if (allowed) {
        if (raw.version !== allowed.version) {
          add(
            "runtime-version-mismatch",
            key,
            `runtime package ${key} version must match archive allowlist ${allowed.version}, found ${JSON.stringify(raw.version)}`,
          )
        }
        if (raw.license !== allowed.license) {
          add(
            "runtime-license-mismatch",
            key,
            `runtime package ${key} license must match archive allowlist ${allowed.license}, found ${JSON.stringify(raw.license)}`,
          )
        }
        if (raw.integrity !== allowed.integrity) {
          add(
            "runtime-integrity-mismatch",
            key,
            `runtime package ${key} integrity must match archive allowlist ${allowed.integrity}, found ${JSON.stringify(raw.integrity)}`,
          )
        }
        if (raw.resolved !== allowed.resolved) {
          add(
            "runtime-resolved-mismatch",
            key,
            `runtime package ${key} resolved URL must match archive allowlist ${allowed.resolved}, found ${JSON.stringify(raw.resolved)}`,
          )
        }
        const declaredRuntimeDeps = ["dependencies", "optionalDependencies", "peerDependencies"].filter(
          (field) => isPlainObject(raw[field]) && Object.keys(raw[field]).length > 0,
        )
        if (declaredRuntimeDeps.length > 0 || (Array.isArray(allowed.dependencies) && allowed.dependencies.length > 0)) {
          add(
            "runtime-closure-mismatch",
            key,
            `runtime package ${key} closure must match the archive allowlist (zero transitive runtime dependencies)`,
          )
        }
      }
    } else {
      if (raw.dev === true) {
        devOnlyLockEntries += 1
      } else {
        add(
          "unexpected-runtime-package",
          key,
          `non-allowlisted lock entry ${key} must be marked dev: true (runtime closure is exactly the allowlist)`,
        )
      }
    }
  }

  for (const key of installScriptAllowlist) {
    const present = lockEntryEntries.some(
      ([entryKey, raw]) => entryKey === key && isPlainObject(raw) && raw.hasInstallScript === true,
    )
    if (!present) {
      add(
        "stale-install-script-allowlist",
        key,
        `install-script allowlist entry ${key} is not present with hasInstallScript: true in the lockfile`,
      )
    }
  }

  return finish({
    runtimePackages: expectedRuntime.size,
    runtimeLockEntries,
    devOnlyLockEntries,
    nonRootLockEntries: lockEntryEntries.length,
    installScriptEntries: [...installScriptEntries].sort(compareText),
  })
}

function parseArgs(argv) {
  const values = { root: null }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === "--help" || arg === "-h" || arg === "--json") continue
    if (arg === "--root") {
      const value = argv[i + 1]
      if (!value || value.startsWith("--")) throw new Error(`${arg} requires a value`)
      values.root = value
      i++
      continue
    }
    if (arg.startsWith("-")) throw new Error(`unknown option ${arg}`)
    throw new Error(`unexpected argument ${arg}`)
  }
  const defaultRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..")
  return {
    help: argv.includes("--help") || argv.includes("-h"),
    json: argv.includes("--json"),
    root: values.root ? resolve(values.root) : defaultRoot,
  }
}

function readJsonFile(file, label) {
  let text
  try {
    text = readFileSync(file, "utf8")
  } catch (error) {
    throw new Error(`cannot read ${label}: ${error.message}`)
  }
  try {
    return JSON.parse(text)
  } catch (error) {
    throw new Error(`cannot parse ${label}: ${error.message}`)
  }
}

function formatCleanSummary(summary) {
  const installCount = summary.installScriptEntries.length
  const installText =
    installCount === 0
      ? "0 install-script entries"
      : `${installCount} install-script entr${installCount === 1 ? "y" : "ies"} (${formatPackageList(summary.installScriptEntries)})`
  return `ok dependency baseline — package ${summary.packageName}@${summary.packageVersion}; lockfileVersion ${summary.lockfileVersion}; ${summary.runtimePackages} runtime package${summary.runtimePackages === 1 ? "" : "s"}; ${summary.devOnlyLockEntries} dev-only; ${summary.nonRootLockEntries} non-root entries; ${installText}; 0 errors\n`
}

function main(argv) {
  const args = parseArgs(argv)
  if (args.help) {
    process.stdout.write(USAGE)
    return 0
  }
  const packageJson = readJsonFile(join(args.root, "package.json"), "package.json")
  const packageLock = readJsonFile(join(args.root, "package-lock.json"), "package-lock.json")
  if (!isPlainObject(packageJson)) throw new Error("package.json must be a JSON object")
  if (!isPlainObject(packageLock)) throw new Error("package-lock.json must be a JSON object")
  const result = validateDependencyBaseline({ packageJson, packageLock })
  if (args.json) {
    process.stdout.write(`${JSON.stringify({ ok: result.ok, summary: result.summary, findings: result.findings }, null, 2)}\n`)
  } else if (result.ok) {
    process.stdout.write(formatCleanSummary(result.summary))
  } else {
    for (const finding of result.findings) {
      process.stdout.write(`error ${finding.rule} ${finding.subject} — ${finding.message}\n`)
    }
    process.stdout.write(
      `dependency baseline failed — ${result.findings.length} error${result.findings.length === 1 ? "" : "s"}\n`,
    )
  }
  return result.ok ? 0 : 1
}

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : null
if (invokedPath && invokedPath === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main(process.argv.slice(2))
  } catch (error) {
    process.stderr.write(`check-dependency-baseline: ${error?.message ?? error}\n`)
    process.exitCode = 2
  }
}
