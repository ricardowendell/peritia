#!/usr/bin/env node
// capability-profile.mjs — thin read-only entry point for the pure Capability
// profile resolver (SPEC-0164).
//
// Reads `.peritia/profile.json`, observes project-local native host roots and
// indexed skill metadata, calls the pure resolver in
// src/capabilities/profiles/resolver.ts and prints a deterministic plan.
// Read-only: no writes, apply, installer, shell, model, network, global root
// mutation or dynamic dependency. SPEC-0165 owns any `peritia capability` CLI
// integration; this slice adds no `bin/peritia.mjs` command.

import { createHash } from "node:crypto"
import {
  existsSync,
  lstatSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  statSync,
} from "node:fs"
import { basename, dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { HOST_DEFINITIONS, PROFILE_PATH } from "../src/capabilities/profiles/model.ts"
import { resolveCapabilityProfile } from "../src/capabilities/profiles/resolver.ts"

const USAGE = `Usage: node scripts/capability-profile.mjs [options]

Resolve a Capability profile (.peritia/profile.json v1) into a deterministic,
read-only plan. Never writes, applies, installs, removes, runs a shell, calls a
model or network, or mutates global roots.

Options:
  --profile <path>       profile JSON (default <project>/${PROFILE_PATH})
  --project <dir>        project root for observed native host roots (default cwd)
  --skills <dir>         skills directory (default <repo>/skills)
  --skills-index <path>  skills.index.json (default <repo>/skills.index.json)
  --host <list>          comma-separated host override (opencode,copilot,claude)
  --json                 deterministic JSON output
  --help, -h             show this help and exit 0

Exit codes:
  0  resolved, no blocking findings
  1  findings or conflicts
  2  usage, read or JSON parse error
`

class UsageError extends Error {}

function parseArgs(argv) {
  const options = {
    profile: null,
    project: null,
    skills: null,
    skillsIndex: null,
    hosts: null,
    json: false,
    help: false,
  }
  const takeValue = (index, flag) => {
    const value = argv[index + 1]
    if (value === undefined || value.startsWith("--")) {
      throw new UsageError(`${flag} requires a value`)
    }
    return value
  }
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === "--help" || arg === "-h") {
      options.help = true
    } else if (arg === "--json") {
      options.json = true
    } else if (arg === "--profile") {
      options.profile = takeValue(i, arg)
      i += 1
    } else if (arg === "--project") {
      options.project = takeValue(i, arg)
      i += 1
    } else if (arg === "--skills") {
      options.skills = takeValue(i, arg)
      i += 1
    } else if (arg === "--skills-index") {
      options.skillsIndex = takeValue(i, arg)
      i += 1
    } else if (arg === "--host") {
      const raw = takeValue(i, arg)
      const hosts = raw.split(",").map((host) => host.trim()).filter(Boolean)
      if (hosts.length === 0) throw new UsageError("--host requires at least one host name")
      options.hosts = hosts
      i += 1
    } else if (arg.startsWith("-")) {
      throw new UsageError(`unknown option ${arg}`)
    } else {
      throw new UsageError(`unexpected argument ${arg}`)
    }
  }
  return options
}

function readJsonFile(path, label) {
  let text
  try {
    text = readFileSync(path, "utf8")
  } catch (error) {
    throw new Error(`cannot read ${label} ${path}: ${error?.code ?? error?.message ?? error}`)
  }
  try {
    return JSON.parse(text)
  } catch (error) {
    throw new Error(`cannot parse ${label} ${path}: ${error?.message ?? error}`)
  }
}

function readSkillsIndex(path) {
  const raw = readJsonFile(path, "skills index")
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error(`skills index ${path} must be a JSON object`)
  }
  const scopes = raw.scopes
  if (scopes === undefined) return { capabilities: {}, ids: [] }
  if (scopes === null || typeof scopes !== "object" || Array.isArray(scopes)) {
    throw new Error(`skills index ${path} scopes must be an object`)
  }
  const capabilities = {}
  const ids = new Set()
  for (const name of Object.keys(scopes).sort()) {
    const scope = scopes[name]
    const list =
      scope && typeof scope === "object" && Array.isArray(scope.skills)
        ? scope.skills.filter((item) => typeof item === "string" && item.trim()).map((item) => item.trim())
        : []
    capabilities[name] = [...new Set(list)].sort()
    for (const id of capabilities[name]) ids.add(id)
  }
  return { capabilities, ids: [...ids].sort() }
}

function skillDigest(dir) {
  const hash = createHash("sha256")
  const files = []
  const walk = (current, rel) => {
    for (const entry of readdirSync(current, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      const abs = join(current, entry.name)
      const relPath = rel ? `${rel}/${entry.name}` : entry.name
      if (entry.isDirectory()) walk(abs, relPath)
      else if (entry.isFile()) files.push([relPath, abs])
    }
  }
  walk(dir, "")
  for (const [relPath, abs] of files) {
    hash.update(relPath)
    hash.update("\0")
    hash.update(readFileSync(abs))
    hash.update("\0")
  }
  return `sha256:${hash.digest("hex")}`
}

function readPackageVersion(repoRoot) {
  try {
    const pkg = JSON.parse(readFileSync(join(repoRoot, "package.json"), "utf8"))
    return typeof pkg?.version === "string" && pkg.version.length > 0 ? pkg.version : null
  } catch {
    return null
  }
}

function observeTarget(projectRoot, relTarget, expectedSkillId) {
  const abs = join(projectRoot, relTarget)
  try {
    const stat = lstatSync(abs)
    if (stat.isSymbolicLink()) {
      let link = null
      try {
        link = readlinkSync(abs)
      } catch {
        link = null
      }
      let resolvedPath = null
      let exists = false
      let isSkillDirectory = false
      if (link !== null) {
        resolvedPath = resolve(dirname(abs), link)
        exists = existsSync(resolvedPath)
        if (exists) {
          try {
            isSkillDirectory = statSync(resolvedPath).isDirectory() && existsSync(join(resolvedPath, "SKILL.md"))
          } catch {
            isSkillDirectory = false
          }
        }
      }
      return {
        kind: "symlink",
        target: link,
        skillId: isSkillDirectory && resolvedPath ? basename(resolvedPath) : null,
        managed: false,
        dangling: !exists,
      }
    }
    if (stat.isDirectory()) {
      return {
        kind: "directory",
        skillId: existsSync(join(abs, "SKILL.md")) ? expectedSkillId : null,
        unmanaged: true,
      }
    }
    if (stat.isFile()) {
      return { kind: "file", unmanaged: true }
    }
    return { kind: "unknown", reason: "unsupported filesystem entry type" }
  } catch (error) {
    if (error?.code === "ENOENT") return { kind: "missing" }
    return { kind: "unknown", reason: String(error?.code ?? "unreadable target") }
  }
}

function formatText(result) {
  const lines = []
  lines.push("capability-profile (read-only plan)")
  if (result.profile === null) {
    lines.push("profile: invalid")
  } else {
    const name = result.profile.name ?? "none"
    lines.push(`profile: ${name} (composed: ${result.profile.composed.join(" -> ") || "none"})`)
  }
  if (result.hosts.length === 0) {
    lines.push("hosts: (none)")
  } else {
    lines.push(
      `hosts: ${result.hosts
        .map((host) =>
          host.supported ? `${host.host}(${host.root})` : `${host.host}(unsupported)`,
        )
        .join(", ")}`,
    )
  }
  lines.push(`skills (${result.skills.length}):`)
  if (result.skills.length === 0) lines.push("  (none)")
  for (const skill of result.skills) {
    const gates = skill.requiredGates.length ? ` gates=${skill.requiredGates.join(",")}` : ""
    lines.push(
      `  ${skill.id}: installed=${skill.installed ? "yes" : "no"} enabled=${skill.enabled ? "yes" : "no"} discoverable=${
        skill.discoverable ? "yes" : "no"
      } ready=${skill.ready ? "yes" : "no"} required=${skill.required ? "yes" : "no"} visibility=${
        skill.visibility
      } pin=${skill.pin.status}${gates}`,
    )
  }
  lines.push(`required (${result.required.length}):`)
  if (result.required.length === 0) lines.push("  (none)")
  for (const entry of result.required) {
    lines.push(
      `  ${entry.skill} gate=${entry.gate ?? "none"} status=${entry.status} enforced=${
        entry.enforced ? "yes" : "no"
      } visibility=${entry.visibility} reason=${entry.reason}`,
    )
  }
  const summary = result.plan.summary
  lines.push(
    `plan (create=${summary.createLink} replace-managed=${summary.replaceManaged} skip=${summary.skip} preserve=${summary.preserve} conflict=${summary.conflict}):`,
  )
  if (result.plan.operations.length === 0) lines.push("  (none)")
  for (const operation of result.plan.operations) {
    lines.push(
      `  ${operation.action} ${operation.target} <- ${operation.source ?? "none"} [${operation.host}] (${
        operation.reason
      })`,
    )
  }
  lines.push(`shadows (${result.shadows.length}):`)
  if (result.shadows.length === 0) lines.push("  (none)")
  for (const shadow of result.shadows) {
    lines.push(
      `  ${shadow.kind} ${shadow.skillId} ${shadow.path} precedence=${shadow.precedenceHost ?? "none"} shadowedBy=${
        shadow.shadowedBy ?? "none"
      } (${shadow.reason})`,
    )
  }
  lines.push(`diagnostics (${result.diagnostics.length}):`)
  if (result.diagnostics.length === 0) lines.push("  (none)")
  for (const diagnostic of result.diagnostics) {
    lines.push(`  ${diagnostic.severity} ${diagnostic.code} ${diagnostic.subject ?? "-"}: ${diagnostic.message}`)
  }
  lines.push(
    `readiness: ready=${result.readiness.ready ? "yes" : "no"} blocking=${
      result.readiness.blocking ? "yes" : "no"
    } required-satisfied=${result.readiness.requiredSatisfied ? "yes" : "no"}`,
  )
  lines.push(`digest: ${result.digest}`)
  return `${lines.join("\n")}\n`
}

function run(options) {
  const here = dirname(fileURLToPath(import.meta.url))
  const repoRoot = resolve(here, "..")
  const projectRoot = resolve(options.project ?? process.cwd())
  const profilePath = resolve(options.profile ?? join(projectRoot, PROFILE_PATH))
  const skillsDir = resolve(options.skills ?? join(repoRoot, "skills"))
  const indexPath = resolve(options.skillsIndex ?? join(repoRoot, "skills.index.json"))

  const profile = readJsonFile(profilePath, "profile")
  const index = readSkillsIndex(indexPath)
  if (!existsSync(skillsDir) || !statSync(skillsDir).isDirectory()) {
    throw new Error(`cannot read skills directory ${skillsDir}`)
  }
  const packageVersion = readPackageVersion(repoRoot)

  const skills = index.ids.map((id) => {
    const dir = join(skillsDir, id)
    const present = existsSync(join(dir, "SKILL.md"))
    return {
      id,
      path: present ? dir : null,
      version: null,
      digest: present ? skillDigest(dir) : null,
      dependencies: [],
    }
  })
  const identity = {}
  for (const meta of skills) {
    identity[meta.id] = { version: packageVersion, digest: meta.digest }
  }

  const observed = { targets: {} }
  for (const meta of skills) {
    for (const definition of HOST_DEFINITIONS) {
      const relTarget = `${definition.root}/${meta.id}`
      observed.targets[relTarget] = observeTarget(projectRoot, relTarget, meta.id)
    }
  }

  const result = resolveCapabilityProfile({
    profile,
    skills,
    capabilities: index.capabilities,
    identity,
    observed,
    hosts: options.hosts,
  })

  if (options.json) process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
  else process.stdout.write(formatText(result))
  return result.readiness.blocking ? 1 : 0
}

function main(argv) {
  try {
    const options = parseArgs(argv)
    if (options.help) {
      process.stdout.write(USAGE)
      return 0
    }
    return run(options)
  } catch (error) {
    if (error instanceof UsageError) {
      process.stderr.write(`capability-profile: ${error.message}\n\n${USAGE}`)
      return 2
    }
    process.stderr.write(`capability-profile: ${error?.message ?? error}\n`)
    return 2
  }
}

process.exitCode = main(process.argv.slice(2))
