#!/usr/bin/env node
// project-doctor.mjs — thin read-only project-focused doctor adapter
// (SPEC-0172).
//
// Reads the project profile, indexed skill metadata and observed project/global
// native host roots, calls the pure first-run projection in
// src/capabilities/profiles/first-run.ts (which reuses the existing resolver
// and discovery rules), and prints a deterministic profile-scoped text or JSON
// report. Read-only: never writes, applies, installs, removes, runs a shell,
// calls a model/network or mutates global host roots.

import { createHash } from "node:crypto"
import {
  existsSync,
  lstatSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  realpathSync,
  statSync,
} from "node:fs"
import { homedir } from "node:os"
import { basename, dirname, join, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"
import { isSafeRelativeActivationTarget } from "../src/capabilities/profiles/activation.ts"
import { HOST_DEFINITIONS, PROFILE_PATH } from "../src/capabilities/profiles/model.ts"
import { projectDoctor } from "../src/capabilities/profiles/first-run.ts"

const USAGE = `Usage: node scripts/project-doctor.mjs [options]

Read-only, profile-scoped project doctor. Resolves the project Capability
profile (.peritia/profile.json v1) and reports the profile's skills, project
host roots, readiness, shadows/duplicates and recovery. Unrelated global skills
are suppressed. Never writes, applies, installs, removes, runs a shell, calls a
model/network or mutates global host roots.

Options:
  --project <dir>        project root (default cwd)
  --profile <path>       profile JSON (default <project>/${PROFILE_PATH})
  --skills <dir>         skills directory (default <repo>/skills)
  --skills-index <path>  skills.index.json (default <repo>/skills.index.json)
  --json                 deterministic JSON output
  --help, -h             show this help and exit 0

Exit codes:
  0  profile resolved, ready and no blocking findings
  1  findings, conflicts or not ready
  2  usage, read or JSON/profile parse error (missing/malformed profile hints at peritia init)
`

const GLOBAL_ROOT_RELATIVE = {
  opencode: ".config/opencode/skills",
  copilot: ".agents/skills",
  claude: ".claude/skills",
}

class UsageError extends Error {}

function parseArgs(argv) {
  const options = {
    project: null,
    profile: null,
    skills: null,
    skillsIndex: null,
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
    } else if (arg === "--project") {
      options.project = takeValue(i, arg)
      i += 1
    } else if (arg === "--profile") {
      options.profile = takeValue(i, arg)
      i += 1
    } else if (arg === "--skills") {
      options.skills = takeValue(i, arg)
      i += 1
    } else if (arg === "--skills-index") {
      options.skillsIndex = takeValue(i, arg)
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

function isWithin(parent, child) {
  if (child === parent) return true
  const prefix = parent.endsWith(sep) ? parent : `${parent}${sep}`
  return child.startsWith(prefix)
}

function inspectReadOnlyChain(projectRoot, projectCanonical, segments) {
  let current = projectRoot
  for (const segment of segments) {
    current = join(current, segment)
    let stat
    try {
      stat = lstatSync(current)
    } catch (error) {
      if (error?.code === "ENOENT") return { ok: true, exists: false, path: current, error: null }
      return {
        ok: false,
        exists: false,
        path: current,
        error: `cannot inspect ${current}: ${error?.code ?? error?.message ?? error}`,
      }
    }
    if (stat.isSymbolicLink()) {
      return {
        ok: false,
        exists: true,
        path: current,
        error: `${current} is a symlink; refusing to follow it`,
      }
    }
    if (!stat.isDirectory()) {
      return { ok: false, exists: true, path: current, error: `${current} is not a directory` }
    }
    let real
    try {
      real = realpathSync(current)
    } catch (error) {
      return {
        ok: false,
        exists: true,
        path: current,
        error: `cannot resolve ${current}: ${error?.code ?? error?.message ?? error}`,
      }
    }
    if (!isWithin(projectCanonical, real)) {
      return {
        ok: false,
        exists: true,
        path: current,
        error: `${current} resolves outside the project root`,
      }
    }
  }
  return { ok: true, exists: true, path: current, error: null }
}

function readActivationStateFile(projectRoot, projectCanonical, name, label) {
  const abs = join(projectRoot, ".peritia", "activation", name)
  let stat
  try {
    stat = lstatSync(abs)
  } catch (error) {
    if (error?.code === "ENOENT") return { exists: false, value: null, error: null }
    return {
      exists: true,
      value: null,
      error: `cannot read ${label} ${abs}: ${error?.code ?? error?.message ?? error}`,
    }
  }
  if (stat.isSymbolicLink()) {
    return { exists: true, value: null, error: `${label} ${abs} is a symlink; refusing to follow it` }
  }
  if (!stat.isFile()) {
    return { exists: true, value: null, error: `${label} ${abs} is not a regular file` }
  }
  let real
  try {
    real = realpathSync(abs)
  } catch (error) {
    return {
      exists: true,
      value: null,
      error: `cannot resolve ${label} ${abs}: ${error?.code ?? error?.message ?? error}`,
    }
  }
  if (!isWithin(projectCanonical, real)) {
    return { exists: true, value: null, error: `${label} ${abs} resolves outside the project root` }
  }
  let text
  try {
    text = readFileSync(abs, "utf8")
  } catch (error) {
    return {
      exists: true,
      value: null,
      error: `cannot read ${label} ${abs}: ${error?.code ?? error?.message ?? error}`,
    }
  }
  try {
    return { exists: true, value: JSON.parse(text), error: null }
  } catch (error) {
    return {
      exists: true,
      value: null,
      error: `cannot parse ${label} ${abs}: ${error?.message ?? error}`,
    }
  }
}

function observeActivationRecoveryTarget(projectRoot, projectCanonical, relTarget) {
  const definition = HOST_DEFINITIONS.find((item) => relTarget.startsWith(`${item.root}/`))
  if (!definition) {
    return { kind: "unreadable", error: "target is not in a project-local native host root" }
  }
  const chain = inspectReadOnlyChain(projectRoot, projectCanonical, definition.root.split("/"))
  if (!chain.ok) return { kind: "unreadable", error: chain.error }
  if (!chain.exists) return { kind: "absent" }
  const abs = join(projectRoot, relTarget)
  let stat
  try {
    stat = lstatSync(abs)
  } catch (error) {
    if (error?.code === "ENOENT") return { kind: "absent" }
    return { kind: "unreadable", error: `${error?.code ?? error?.message ?? error}` }
  }
  if (stat.isSymbolicLink()) {
    try {
      return { kind: "symlink", target: readlinkSync(abs) }
    } catch (error) {
      return { kind: "unreadable", error: `${error?.code ?? error?.message ?? error}` }
    }
  }
  if (stat.isFile()) return { kind: "file" }
  if (stat.isDirectory()) return { kind: "directory" }
  return { kind: "other" }
}

function readActivationFacts(projectRoot, projectCanonical) {
  const empty = {
    stateDirExists: false,
    stateDirError: null,
    receipt: { exists: false, value: null, error: null },
    backup: { exists: false, value: null, error: null },
    journal: { exists: false, value: null, error: null },
    observed: {},
  }
  const rootChain = inspectReadOnlyChain(projectRoot, projectCanonical, [".peritia"])
  if (!rootChain.ok) return { ...empty, stateDirError: rootChain.error }
  if (!rootChain.exists) return empty
  const activationChain = inspectReadOnlyChain(projectRoot, projectCanonical, [".peritia", "activation"])
  if (!activationChain.ok) return { ...empty, stateDirError: activationChain.error }
  if (!activationChain.exists) return empty
  const receipt = readActivationStateFile(projectRoot, projectCanonical, "receipt.json", "activation receipt")
  const backup = readActivationStateFile(projectRoot, projectCanonical, "backup.json", "activation backup")
  const journal = readActivationStateFile(projectRoot, projectCanonical, "journal.json", "activation journal")
  const candidates = new Set()
  const consider = (target) => {
    if (typeof target === "string" && isSafeRelativeActivationTarget(target)) candidates.add(target)
  }
  if (journal.value && typeof journal.value === "object" && Array.isArray(journal.value.operations)) {
    for (const operation of journal.value.operations) {
      if (operation && typeof operation === "object") consider(operation.target)
    }
  }
  if (backup.value && typeof backup.value === "object" && Array.isArray(backup.value.targets)) {
    for (const entry of backup.value.targets) {
      if (entry && typeof entry === "object") consider(entry.target)
    }
  }
  if (receipt.value && typeof receipt.value === "object") {
    if (Array.isArray(receipt.value.operations)) {
      for (const operation of receipt.value.operations) {
        if (operation && typeof operation === "object") consider(operation.target)
      }
    }
    const postimage = receipt.value.postimage
    if (postimage && typeof postimage === "object" && postimage.targets && typeof postimage.targets === "object") {
      for (const target of Object.keys(postimage.targets)) consider(target)
    }
    const recovery = receipt.value.recovery
    if (recovery && typeof recovery === "object" && Array.isArray(recovery.targets)) {
      for (const target of recovery.targets) {
        if (target && typeof target === "object") consider(target.target)
      }
    }
  }
  const observed = {}
  for (const target of [...candidates].sort((a, b) => a.localeCompare(b))) {
    observed[target] = observeActivationRecoveryTarget(projectRoot, projectCanonical, target)
  }
  return {
    stateDirExists: true,
    stateDirError: null,
    receipt,
    backup,
    journal,
    observed,
  }
}

function formatText(result) {
  const lines = []
  lines.push("project doctor (read-only)")
  if (result.profile === null) {
    lines.push("profile: invalid")
  } else {
    const name = result.profile.name ?? "none"
    lines.push(`profile: ${name} (composed: ${result.profile.composed.join(" -> ") || "none"})`)
  }
  lines.push(`hosts (${result.hosts.length}):`)
  if (result.hosts.length === 0) lines.push("  (none)")
  for (const host of result.hosts) {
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
      } projectRoot=${host.projectRoot ?? "none"} globalRoot=${host.globalRoot ?? "none"} roots=${roots}`,
    )
    for (const line of host.recovery) lines.push(`    recovery: ${line}`)
  }
  lines.push(`skills (${result.skills.length}):`)
  if (result.skills.length === 0) lines.push("  (none)")
  for (const skill of result.skills) {
    const discovery = skill.discoveryReadiness
    lines.push(
      `  ${skill.id}: visibility=${skill.visibility} enabled=${triState(skill.enabled)} required=${triState(
        skill.required,
      )} installed=${triState(skill.installed)} discoverable=${triState(skill.discoverable)} ready=${triState(
        skill.ready,
      )} ownership=${skill.ownership ?? "none"} discovery-readiness=${
        discovery ? `${discovery.status}/ready=${triState(discovery.ready)}/blocking=${triState(discovery.blocking)}` : "none"
      } conflicts=${skill.conflicts.join(",") || "none"} shadows=${skill.shadows.length} hosts=${
        skill.hosts.join(",") || "none"
      } source=${skill.discovery?.source ?? "none"} prerequisites=${
        skill.prerequisites.join(",") || "none"
      } missing=${skill.missingPrerequisites.join(",") || "none"}`,
    )
    for (const occurrence of skill.occurrences) {
      lines.push(
        `    occurrence host=${occurrence.host} scope=${occurrence.scope} path=${occurrence.path} source=${
          occurrence.source ?? "none"
        } kind=${occurrence.kind} ownership=${occurrence.ownership} installed=${triState(
          occurrence.installed,
        )} discoverable=${triState(occurrence.discoverable)} shadowed=${triState(occurrence.shadowed)}${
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
  lines.push(`overlaps (${result.overlaps.length}):`)
  if (result.overlaps.length === 0) lines.push("  (none)")
  for (const overlap of result.overlaps) {
    lines.push(
      `  ${overlap.kind} ${overlap.skillId} host=${overlap.host ?? "none"} path=${overlap.path} precedence=${
        overlap.precedenceHost ?? "none"
      } shadowedBy=${overlap.shadowedBy ?? "none"} (${overlap.reason})`,
    )
  }
  const summary = result.plan
  lines.push(
    `plan: create=${summary.createLink} replace-managed=${summary.replaceManaged} skip=${summary.skip} preserve=${summary.preserve} conflict=${summary.conflict}`,
  )
  lines.push(`required (${result.required.length}):`)
  if (result.required.length === 0) lines.push("  (none)")
  for (const entry of result.required) {
    lines.push(
      `  ${entry.skill} gate=${entry.gate ?? "none"} status=${entry.status} enforced=${
        entry.enforced ? "yes" : "no"
      } visibility=${entry.visibility} reason=${entry.reason}`,
    )
  }
  lines.push(`profile diagnostics (${result.profileDiagnostics.length}):`)
  if (result.profileDiagnostics.length === 0) lines.push("  (none)")
  for (const diagnostic of result.profileDiagnostics) {
    lines.push(`  ${diagnostic.severity} ${diagnostic.code} ${diagnostic.subject ?? "-"}: ${diagnostic.message}`)
  }
  lines.push(`discovery diagnostics (${result.discoveryDiagnostics.length}):`)
  if (result.discoveryDiagnostics.length === 0) lines.push("  (none)")
  for (const diagnostic of result.discoveryDiagnostics) {
    lines.push(`  ${diagnostic.severity} ${diagnostic.code} ${diagnostic.subject ?? "-"}: ${diagnostic.message}`)
    if (diagnostic.recovery) lines.push(`    recovery: ${diagnostic.recovery}`)
  }
  const counts = result.summary
  lines.push(
    `summary: hosts=${counts.hosts} skills=${counts.skills} installed=${counts.installed} discoverable=${
      counts.discoverable
    } ready=${counts.ready} conflicts=${counts.conflicts} duplicates=${counts.duplicates} shadows=${
      counts.shadows
    } collisions=${counts.collisions} errors=${counts.errors} warnings=${counts.warnings} info=${counts.info}`,
  )
  const activation = result.activation
  lines.push(`activation (read-only, no recovery executed) (status=${activation.status}):`)
  lines.push(
    `  summary: ${activation.summary} active=${triState(activation.active)} read-only=true`,
  )
  lines.push(
    `  journal: exists=${triState(activation.journal.exists)} phase=${
      activation.journal.phase ?? "none"
    } incomplete=${triState(activation.journal.incomplete)} recovery-required=${triState(
      activation.journal.recoveryRequired,
    )} digest=${activation.journal.digest ?? "none"} error=${activation.journal.error ?? "none"}`,
  )
  lines.push(
    `  receipt: exists=${triState(activation.receipt.exists)} status=${
      activation.receipt.status ?? "none"
    } digest=${activation.receipt.digest ?? "none"} recovery=${
      activation.receipt.recoveryOutcome ?? "none"
    } verified-recovery=${triState(activation.receipt.verifiedRecovery)} error=${
      activation.receipt.error ?? "none"
    }`,
  )
  lines.push(
    `  backup: exists=${triState(activation.backup.exists)} digest=${
      activation.backup.digest ?? "none"
    } error=${activation.backup.error ?? "none"}`,
  )
  lines.push(`  targets (${activation.targets.length}):`)
  if (activation.targets.length === 0) lines.push("    (none)")
  for (const target of activation.targets) {
    lines.push(
      `    ${target.target}: state=${target.state} verified=${triState(
        target.verified,
      )} observed=${JSON.stringify(target.observed)} error=${target.error ?? "none"}`,
    )
  }
  lines.push(
    `  affected-targets: ${
      activation.affectedTargets.length === 0 ? "(none)" : activation.affectedTargets.join(", ")
    }`,
  )
  lines.push(`  activation-errors (${activation.errors.length}):`)
  if (activation.errors.length === 0) lines.push("    (none)")
  for (const item of activation.errors) lines.push(`    ${item}`)
  lines.push(`  next-steps (${activation.nextSteps.length}):`)
  if (activation.nextSteps.length === 0) lines.push("    (none)")
  for (const step of activation.nextSteps) lines.push(`    ${step}`)
  const readiness = result.readiness
  lines.push(
    `readiness: ready=${triState(readiness.ready)} blocking=${triState(
      readiness.blocking,
    )} profile-resolved=${triState(readiness.profileResolved)} resolver-ready=${triState(
      readiness.resolver.ready,
    )} resolver-blocking=${triState(readiness.resolver.blocking)} discovery-status=${
      readiness.discovery?.status ?? "none"
    } discovery-ready=${triState(readiness.discovery?.ready ?? null)} discovery-blocking=${triState(
      readiness.discovery?.blocking ?? null,
    )}`,
  )
  lines.push(`digest: ${result.digest}`)
  return `${lines.join("\n")}\n`
}

function run(options) {
  const here = dirname(fileURLToPath(import.meta.url))
  const repoRoot = resolve(here, "..")
  const projectRoot = resolve(options.project ?? process.cwd())
  let projectCanonical
  try {
    if (!statSync(projectRoot).isDirectory()) throw new Error("not a directory")
    projectCanonical = realpathSync(projectRoot)
  } catch (error) {
    throw new Error(`cannot read project directory ${projectRoot}: ${error?.code ?? error?.message ?? error}`)
  }

  const profilePath = resolve(options.profile ?? join(projectRoot, PROFILE_PATH))
  const initHint = `run 'peritia init --project ${projectRoot}' to create ${PROFILE_PATH}`
  let profileText
  try {
    profileText = readFileSync(profilePath, "utf8")
  } catch (error) {
    throw new Error(
      `cannot read profile ${profilePath}: ${error?.code ?? error?.message ?? error}; ${initHint}`,
    )
  }
  let profile
  try {
    profile = JSON.parse(profileText)
  } catch (error) {
    throw new Error(
      `cannot parse profile ${profilePath}: ${error?.message ?? error}; ${initHint} (or --force to rewrite it)`,
    )
  }

  const skillsDir = resolve(options.skills ?? join(repoRoot, "skills"))
  const indexPath = resolve(options.skillsIndex ?? join(repoRoot, "skills.index.json"))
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

  const home =
    process.env.HOME && process.env.HOME.trim().length > 0 ? resolve(process.env.HOME) : homedir()
  const hosts = []
  const roots = []
  for (const definition of HOST_DEFINITIONS) {
    const projectObs = observeRoot(
      definition.host,
      "project",
      definition.root,
      join(projectRoot, definition.root),
    )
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

  const activation = readActivationFacts(projectRoot, projectCanonical)
  const result = projectDoctor({
    profile,
    skills,
    capabilities: index.capabilities,
    identity,
    observed,
    hosts,
    roots,
    activation,
  })
  if (result.fatal) {
    const lines = result.profileDiagnostics.map(
      (diagnostic) =>
        `${diagnostic.severity} ${diagnostic.code} ${diagnostic.subject ?? "-"}: ${diagnostic.message}`,
    )
    process.stderr.write(
      `project-doctor: invalid profile ${profilePath}\n${lines
        .map((line) => `  ${line}`)
        .join("\n")}\nRun 'peritia init --force --project ${projectRoot}' to write a valid ${PROFILE_PATH}.\n`,
    )
    return 2
  }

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
      process.stderr.write(`project-doctor: ${error.message}\n\n${USAGE}`)
      return 2
    }
    process.stderr.write(`project-doctor: ${error?.message ?? error}\n`)
    return 2
  }
}

process.exitCode = main(process.argv.slice(2))
