#!/usr/bin/env node
// capability-discovery.mjs — thin read-only entry point for pure capability
// discovery rules (SPEC-0165).
//
// Reads project and global native host roots plus indexed skill metadata, calls
// the pure rules in src/capabilities/profiles/discovery.ts and prints a
// deterministic text or JSON inventory/doctor view. Read-only: no writes,
// apply, installer, shell, model, network, global mutation or dynamic dependency.

import { existsSync, lstatSync, readdirSync, readFileSync, readlinkSync, statSync } from "node:fs"
import { homedir } from "node:os"
import { basename, dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { HOST_DEFINITIONS } from "../src/capabilities/profiles/model.ts"
import {
  discoverCapabilities,
  doctorCapabilities,
  listCapabilities,
  showCapability,
} from "../src/capabilities/profiles/discovery.ts"

const USAGE = `Usage: node scripts/capability-discovery.mjs <list|show|doctor> [options]

Read-only, model-free capability discovery over project/global native host roots
(priority OpenCode -> GitHub Copilot CLI -> Claude). Reports resolved paths and
sources, installed/discoverable state, managed/unmanaged ownership,
shadows/duplicates/cross-host overlaps, host availability/version/unsupported
status, prerequisites/readiness and recovery text. Never writes, applies,
installs, removes, runs a shell, calls a model or network, or mutates global
roots; apply/installer/registry/distribution remain planned/unavailable.

Commands:
  list                   inventory indexed and observed skills (default)
  show <id>              show one skill (positional id or --skill <id>)
  doctor                 report host, overlap, conflict and readiness findings

Options:
  --project <dir>        project root for observed native host roots (default cwd)
  --host <list>          comma-separated host filter (opencode,copilot,claude)
  --skill <id>           filter list/doctor or select show skill
  --skills <dir>         skills directory (default <repo>/skills)
  --skills-index <path>  skills.index.json (default <repo>/skills.index.json)
  --json                 deterministic JSON output
  --help, -h             show this help and exit 0

Exit codes:
  0  no errors or blocking findings (unknown telemetry stays unknown)
  1  findings, conflicts or unsupported hosts
  2  usage, read or JSON parse error
`

const GLOBAL_ROOT_RELATIVE = {
  opencode: ".config/opencode/skills",
  copilot: ".agents/skills",
  claude: ".claude/skills",
}

const VERBS = new Set(["list", "show", "doctor"])

class UsageError extends Error {}

function parseArgs(argv) {
  const options = {
    verb: null,
    project: null,
    hosts: null,
    skill: null,
    skills: null,
    skillsIndex: null,
    json: false,
    help: false,
  }
  const positionals = []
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
    } else if (arg === "--project") {
      options.project = takeValue(i, arg)
      i += 1
    } else if (arg === "--host") {
      const raw = takeValue(i, arg)
      const hosts = raw.split(",").map((host) => host.trim()).filter(Boolean)
      if (hosts.length === 0) throw new UsageError("--host requires at least one host name")
      options.hosts = hosts
      i += 1
    } else if (arg === "--skill") {
      options.skill = takeValue(i, arg)
      i += 1
    } else if (arg === "--skills") {
      options.skills = takeValue(i, arg)
      i += 1
    } else if (arg === "--skills-index") {
      options.skillsIndex = takeValue(i, arg)
      i += 1
    } else if (arg.startsWith("-")) {
      throw new UsageError(`unknown option ${arg}`)
    } else if (options.verb === null && VERBS.has(arg) && positionals.length === 0) {
      options.verb = arg
    } else {
      positionals.push(arg)
    }
  }
  if (options.verb === null) {
    if (positionals.length > 0) throw new UsageError(`unexpected argument ${positionals[0]}`)
    options.verb = "list"
  }
  if (options.verb === "show") {
    if (positionals.length > 1) throw new UsageError(`unexpected argument ${positionals[1]}`)
    if (positionals.length === 1) {
      if (options.skill !== null && options.skill !== positionals[0]) {
        throw new UsageError("conflicting skill ids supplied positionally and with --skill")
      }
      options.skill = positionals[0]
    }
    if (options.skill === null) throw new UsageError("show requires a skill id")
  } else if (positionals.length > 0) {
    throw new UsageError(`unexpected argument ${positionals[0]}`)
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
        ? scope.skills
            .filter((item) => typeof item === "string" && item.trim())
            .map((item) => item.trim())
        : []
    capabilities[name] = [...new Set(list)].sort()
    for (const id of capabilities[name]) ids.add(id)
  }
  return { capabilities, ids: [...ids].sort() }
}

function observeEntry(baseAbs, name, displayPath) {
  const abs = join(baseAbs, name)
  try {
    const stat = lstatSync(abs)
    if (stat.isSymbolicLink()) {
      let link = null
      try {
        link = readlinkSync(abs)
      } catch {
        link = null
      }
      const target = link !== null ? resolve(dirname(abs), link) : null
      const exists = target !== null && existsSync(target)
      let isSkillDirectory = false
      if (exists && target !== null) {
        try {
          isSkillDirectory = statSync(target).isDirectory() && existsSync(join(target, "SKILL.md"))
        } catch {
          isSkillDirectory = false
        }
      }
      return {
        name,
        path: displayPath,
        kind: "symlink",
        target,
        dangling: !exists,
        skillId: isSkillDirectory && target !== null ? basename(target) : null,
        managed: false,
        reason: null,
      }
    }
    if (stat.isDirectory()) {
      return {
        name,
        path: displayPath,
        kind: "directory",
        target: null,
        dangling: false,
        skillId: existsSync(join(abs, "SKILL.md")) ? name : null,
        managed: false,
        reason: null,
      }
    }
    if (stat.isFile()) {
      return {
        name,
        path: displayPath,
        kind: "file",
        target: null,
        dangling: false,
        skillId: null,
        managed: false,
        reason: null,
      }
    }
    return {
      name,
      path: displayPath,
      kind: "unknown",
      target: null,
      dangling: false,
      skillId: null,
      managed: null,
      reason: "unsupported filesystem entry type",
    }
  } catch (error) {
    if (error?.code === "ENOENT") {
      return {
        name,
        path: displayPath,
        kind: "unknown",
        target: null,
        dangling: false,
        skillId: null,
        managed: null,
        reason: "ENOENT",
      }
    }
    return {
      name,
      path: displayPath,
      kind: "unknown",
      target: null,
      dangling: false,
      skillId: null,
      managed: null,
      reason: String(error?.code ?? "unreadable entry"),
    }
  }
}

function observeRoot(host, scope, rootDisplay, absRoot) {
  let stat
  try {
    stat = lstatSync(absRoot)
  } catch (error) {
    if (error?.code === "ENOENT") {
      return { host, scope, root: rootDisplay, exists: false, entries: [], error: null }
    }
    return {
      host,
      scope,
      root: rootDisplay,
      exists: null,
      entries: [],
      error: String(error?.code ?? error?.message ?? error),
    }
  }
  if (!stat.isDirectory()) {
    return {
      host,
      scope,
      root: rootDisplay,
      exists: null,
      entries: [],
      error: "not a directory",
    }
  }
  try {
    const names = readdirSync(absRoot).sort((a, b) => a.localeCompare(b))
    const entries = names.map((name) => {
      const displayPath = scope === "project" ? `${rootDisplay}/${name}` : join(absRoot, name)
      return observeEntry(absRoot, name, displayPath)
    })
    return { host, scope, root: rootDisplay, exists: true, entries, error: null }
  } catch (error) {
    return {
      host,
      scope,
      root: rootDisplay,
      exists: null,
      entries: [],
      error: String(error?.code ?? error?.message ?? error),
    }
  }
}

function triState(value) {
  if (value === null) return "unknown"
  return value ? "yes" : "no"
}

function formatText(view) {
  const lines = []
  lines.push(`capability discovery (read-only) [${view.command}]`)
  lines.push(`hosts (${view.hosts.length}):`)
  if (view.hosts.length === 0) lines.push("  (none)")
  for (const host of view.hosts) {
    const roots =
      host.roots
        .map(
          (root) =>
            `${root.scope}=${root.root}(${root.exists === null ? "unknown" : root.exists ? "present" : "missing"}${
              root.error ? `,error=${root.error}` : ""
            })`,
        )
        .join(", ") || "none"
    lines.push(
      `  ${host.host}: label="${host.label}" supported=${triState(host.supported)} priority=${
        host.priority ?? "none"
      } status=${host.status} available=${triState(host.available)} version=${
        host.version ?? "unknown"
      } roots=${roots}`,
    )
    for (const line of host.recovery) lines.push(`    recovery: ${line}`)
  }
  lines.push(`skills (${view.skills.length}):`)
  if (view.skills.length === 0) lines.push("  (none)")
  for (const skill of view.skills) {
    lines.push(
      `  ${skill.id}: indexed=${triState(skill.indexed)} installed=${triState(skill.installed)} discoverable=${triState(
        skill.discoverable,
      )} ownership=${skill.ownership} readiness=${skill.readiness.status} ready=${triState(
        skill.readiness.ready,
      )} blocking=${triState(skill.readiness.blocking)} hosts=${skill.hosts.join(",") || "none"} source=${
        skill.source ?? "none"
      } prerequisites=${skill.prerequisites.join(",") || "none"} missing=${
        skill.missingPrerequisites.join(",") || "none"
      }`,
    )
    for (const occurrence of skill.occurrences) {
      lines.push(
        `    occurrence host=${occurrence.host} scope=${occurrence.scope} path=${occurrence.path} source=${
          occurrence.source ?? "none"
        } kind=${occurrence.kind} ownership=${occurrence.ownership} installed=${triState(
          occurrence.installed,
        )} discoverable=${triState(occurrence.discoverable)} shadowed=${triState(
          occurrence.shadowed,
        )}${
          occurrence.shadowed
            ? ` precedence=${occurrence.precedenceHost ?? "none"} shadowedBy=${occurrence.shadowedBy ?? "none"}`
            : ""
        }`,
      )
    }
    for (const shadow of skill.shadows) {
      lines.push(
        `    shadow ${shadow.kind} host=${shadow.host ?? "none"} path=${shadow.path} precedence=${
          shadow.precedenceHost ?? "none"
        } shadowedBy=${shadow.shadowedBy ?? "none"} (${shadow.reason})`,
      )
    }
    for (const line of skill.recovery) lines.push(`    recovery: ${line}`)
  }
  lines.push(`overlaps (${view.overlaps.length}):`)
  if (view.overlaps.length === 0) lines.push("  (none)")
  for (const overlap of view.overlaps) {
    lines.push(
      `  ${overlap.kind} ${overlap.skillId} host=${overlap.host ?? "none"} path=${overlap.path} precedence=${
        overlap.precedenceHost ?? "none"
      } shadowedBy=${overlap.shadowedBy ?? "none"} (${overlap.reason})`,
    )
  }
  lines.push(`diagnostics (${view.diagnostics.length}):`)
  if (view.diagnostics.length === 0) lines.push("  (none)")
  for (const diagnostic of view.diagnostics) {
    lines.push(
      `  ${diagnostic.severity} ${diagnostic.code} ${diagnostic.subject ?? "-"}: ${diagnostic.message}`,
    )
    if (diagnostic.recovery) lines.push(`    recovery: ${diagnostic.recovery}`)
  }
  const summary = view.summary
  lines.push(
    `summary: hosts=${summary.hosts} available=${summary.availableHosts} unavailable=${summary.unavailableHosts} unknown=${summary.unknownHosts} unsupported=${summary.unsupportedHosts} skills=${summary.skills} installed=${summary.installed} discoverable=${summary.discoverable} unindexed=${summary.unindexed} duplicates=${summary.duplicates} shadows=${summary.shadows} collisions=${summary.collisions} conflicts=${summary.conflicts} errors=${summary.errors} warnings=${summary.warnings} info=${summary.info}`,
  )
  lines.push(
    `readiness: status=${view.readiness.status} ready=${triState(view.readiness.ready)} blocking=${triState(
      view.readiness.blocking,
    )}`,
  )
  lines.push(`digest: ${view.digest}`)
  return `${lines.join("\n")}\n`
}

function run(options) {
  const here = dirname(fileURLToPath(import.meta.url))
  const repoRoot = resolve(here, "..")
  const projectRoot = resolve(options.project ?? process.cwd())
  try {
    if (!statSync(projectRoot).isDirectory()) {
      throw new Error("not a directory")
    }
  } catch (error) {
    throw new Error(`cannot read project directory ${projectRoot}: ${error?.code ?? error?.message ?? error}`)
  }
  const skillsDir = resolve(options.skills ?? join(repoRoot, "skills"))
  const indexPath = resolve(options.skillsIndex ?? join(repoRoot, "skills.index.json"))
  const index = readSkillsIndex(indexPath)
  if (!existsSync(skillsDir) || !statSync(skillsDir).isDirectory()) {
    throw new Error(`cannot read skills directory ${skillsDir}`)
  }
  const skills = index.ids.map((id) => {
    const dir = join(skillsDir, id)
    const present = existsSync(join(dir, "SKILL.md"))
    return {
      id,
      path: present ? dir : null,
      version: null,
      digest: null,
      dependencies: [],
    }
  })

  const requestedSupported =
    options.hosts === null
      ? HOST_DEFINITIONS
      : HOST_DEFINITIONS.filter((definition) => options.hosts.includes(definition.host))
  const home =
    process.env.HOME && process.env.HOME.trim().length > 0 ? resolve(process.env.HOME) : homedir()

  const hosts = []
  const roots = []
  for (const definition of requestedSupported) {
    const projectAbs = join(projectRoot, definition.root)
    const projectObs = observeRoot(definition.host, "project", definition.root, projectAbs)
    const globalRelative = GLOBAL_ROOT_RELATIVE[definition.host]
    const globalAbs = join(home, globalRelative)
    const globalObs = observeRoot(definition.host, "global", globalAbs, globalAbs)
    roots.push(projectObs, globalObs)
    const available = projectObs.exists === true || globalObs.exists === true ? true : null
    hosts.push({
      host: definition.host,
      available,
      version: null,
    })
  }

  const result = discoverCapabilities({
    skills,
    hosts,
    roots,
    requestedHosts: options.hosts,
  })
  let view
  if (options.verb === "show") {
    view = showCapability(result, options.skill)
  } else if (options.verb === "doctor") {
    view = doctorCapabilities(result, options.skill)
  } else {
    view = listCapabilities(result, options.skill)
  }

  if (options.json) process.stdout.write(`${JSON.stringify(view, null, 2)}\n`)
  else process.stdout.write(formatText(view))
  return view.readiness.blocking ? 1 : 0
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
      process.stderr.write(`capability-discovery: ${error.message}\n\n${USAGE}`)
      return 2
    }
    process.stderr.write(`capability-discovery: ${error?.message ?? error}\n`)
    return 2
  }
}

process.exitCode = main(process.argv.slice(2))
