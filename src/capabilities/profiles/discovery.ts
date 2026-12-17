// discovery.ts — pure, deterministic read-only capability discovery rules.
//
// Inputs are caller-supplied observations: indexed skill metadata, per-host
// availability/version telemetry and observed project/global native host root
// entries. This module performs no filesystem, process, git, network, clock,
// randomness or model access; it only hashes caller-supplied data with
// node:crypto for a stable digest. It never writes or applies anything and
// never hides unsupported, unavailable or unknown states behind a pass.

import { createHash } from "node:crypto"
import {
  HOST_DEFINITIONS,
  UNSUPPORTED_HOSTS,
  type HostDefinition,
  type SkillMetadata,
  type SupportedHost,
} from "./model.ts"

export type DiscoveryScope = "project" | "global"
export type DiscoveryOwnership = "managed" | "unmanaged" | "mixed" | "unknown"
export type DiscoveryHostStatus =
  | "available"
  | "unavailable"
  | "unknown"
  | "unsupported"
  | "unknown-host"
export type DiscoveryReadinessStatus =
  | "ready"
  | "not-installed"
  | "missing-prerequisites"
  | "conflict"
  | "unavailable"
  | "unknown"
  | "unindexed"

export type HostTelemetry = {
  host: string
  available: boolean | null
  version: string | null
}

export type ObservedEntry = {
  name: string
  path: string
  kind: "symlink" | "directory" | "file" | "unknown"
  target: string | null
  dangling: boolean
  skillId: string | null
  managed: boolean | null
  reason: string | null
}

export type RootObservation = {
  host: string
  scope: DiscoveryScope
  root: string
  exists: boolean | null
  entries: ObservedEntry[]
  error: string | null
}

export type DiscoveryFacts = {
  skills: SkillMetadata[]
  hosts: HostTelemetry[]
  roots: RootObservation[]
  requestedHosts?: string[] | null
}

export type DiscoveryDiagnostic = {
  code: string
  severity: "error" | "warning" | "info"
  subject: string | null
  message: string
  recovery: string | null
}

export type DiscoveryHostRoot = {
  scope: DiscoveryScope
  root: string
  exists: boolean | null
  error: string | null
}

export type DiscoveryHost = {
  host: string
  label: string
  supported: boolean
  priority: number | null
  status: DiscoveryHostStatus
  available: boolean | null
  version: string | null
  projectRoot: string | null
  globalRoot: string | null
  roots: DiscoveryHostRoot[]
  recovery: string[]
}

export type DiscoveryOccurrence = {
  host: string
  hostLabel: string
  priority: number | null
  scope: DiscoveryScope
  root: string
  path: string
  source: string | null
  kind: "symlink" | "directory" | "file" | "unknown"
  target: string | null
  ownership: DiscoveryOwnership
  installed: boolean
  discoverable: boolean
  shadowed: boolean
  precedenceHost: string | null
  shadowedBy: string | null
}

export type DiscoveryShadow = {
  kind: "duplicate" | "shadow" | "name-collision"
  skillId: string
  host: string | null
  path: string
  precedenceHost: string | null
  shadowedBy: string | null
  reason: string
}

export type DiscoveryReadiness = {
  status: DiscoveryReadinessStatus
  ready: boolean | null
  blocking: boolean
}

export type DiscoverySkill = {
  id: string
  indexed: boolean
  source: string | null
  version: string | null
  digest: string | null
  installed: boolean
  discoverable: boolean
  ownership: DiscoveryOwnership
  hosts: string[]
  occurrences: DiscoveryOccurrence[]
  shadows: DiscoveryShadow[]
  prerequisites: string[]
  missingPrerequisites: string[]
  readiness: DiscoveryReadiness
  recovery: string[]
}

export type DiscoverySummary = {
  hosts: number
  supportedHosts: number
  availableHosts: number
  unavailableHosts: number
  unknownHosts: number
  unsupportedHosts: number
  skills: number
  installed: number
  discoverable: number
  unindexed: number
  duplicates: number
  shadows: number
  collisions: number
  conflicts: number
  findings: number
  errors: number
  warnings: number
  info: number
}

export type DiscoveryReadinessSummary = {
  status: "ready" | "blocked" | "unknown"
  ready: boolean | null
  blocking: boolean
}

export type DiscoveryResult = {
  version: 1
  hosts: DiscoveryHost[]
  skills: DiscoverySkill[]
  overlaps: DiscoveryShadow[]
  diagnostics: DiscoveryDiagnostic[]
  summary: DiscoverySummary
  readiness: DiscoveryReadinessSummary
  digest: string
}

export type DiscoveryView = DiscoveryResult & {
  command: "list" | "show" | "doctor"
}

type SkillBuild = {
  id: string
  indexed: boolean
  meta: SkillMetadata | null
  occurrences: DiscoveryOccurrence[]
  shadows: DiscoveryShadow[]
  conflict: boolean
}

const SEVERITY_RANK: Record<DiscoveryDiagnostic["severity"], number> = {
  error: 0,
  warning: 1,
  info: 2,
}

const SCOPE_RANK: Record<DiscoveryScope, number> = { project: 0, global: 1 }

function canonicalize(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value) ?? "null"
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalize(item)).join(",")}]`
  }
  const record = value as Record<string, unknown>
  const keys = Object.keys(record).sort()
  return `{${keys
    .map((key) => `${JSON.stringify(key)}:${canonicalize(record[key])}`)
    .join(",")}}`
}

function digestOf(value: unknown): string {
  return `sha256:${createHash("sha256").update(canonicalize(value)).digest("hex")}`
}

function dedupeStrings(values: string[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const value of values) {
    if (!seen.has(value)) {
      seen.add(value)
      out.push(value)
    }
  }
  return out
}

function sortDiagnostics(diagnostics: DiscoveryDiagnostic[]): DiscoveryDiagnostic[] {
  return [...diagnostics].sort((a, b) => {
    const code = a.code.localeCompare(b.code)
    if (code !== 0) return code
    const subject = (a.subject ?? "").localeCompare(b.subject ?? "")
    if (subject !== 0) return subject
    const message = a.message.localeCompare(b.message)
    if (message !== 0) return message
    return SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]
  })
}

function makeDiagnostic(
  code: string,
  severity: DiscoveryDiagnostic["severity"],
  subject: string | null,
  message: string,
  recovery: string | null,
): DiscoveryDiagnostic {
  return { code, severity, subject, message, recovery }
}

function hostPriority(host: string): number {
  const definition = HOST_DEFINITIONS.find((item) => item.host === host)
  return definition ? definition.priority : 99
}

function ownershipOf(entry: ObservedEntry): DiscoveryOwnership {
  if (entry.managed === true) return "managed"
  if (entry.managed === false) return "unmanaged"
  return "unknown"
}

function summarize(
  hosts: DiscoveryHost[],
  skills: DiscoverySkill[],
  overlaps: DiscoveryShadow[],
  diagnostics: DiscoveryDiagnostic[],
): DiscoverySummary {
  const errors = diagnostics.filter((item) => item.severity === "error").length
  const warnings = diagnostics.filter((item) => item.severity === "warning").length
  const info = diagnostics.filter((item) => item.severity === "info").length
  return {
    hosts: hosts.length,
    supportedHosts: hosts.filter((host) => host.supported).length,
    availableHosts: hosts.filter((host) => host.status === "available").length,
    unavailableHosts: hosts.filter((host) => host.status === "unavailable").length,
    unknownHosts: hosts.filter((host) => host.status === "unknown").length,
    unsupportedHosts: hosts.filter(
      (host) => host.status === "unsupported" || host.status === "unknown-host",
    ).length,
    skills: skills.length,
    installed: skills.filter((skill) => skill.installed).length,
    discoverable: skills.filter((skill) => skill.discoverable).length,
    unindexed: skills.filter((skill) => !skill.indexed).length,
    duplicates: overlaps.filter((overlap) => overlap.kind === "duplicate").length,
    shadows: overlaps.filter((overlap) => overlap.kind === "shadow").length,
    collisions: overlaps.filter((overlap) => overlap.kind === "name-collision").length,
    conflicts: skills.filter((skill) => skill.readiness.status === "conflict").length,
    findings: errors + warnings,
    errors,
    warnings,
    info,
  }
}

function readinessOf(
  hosts: DiscoveryHost[],
  skills: DiscoverySkill[],
  diagnostics: DiscoveryDiagnostic[],
): DiscoveryReadinessSummary {
  const blocking =
    diagnostics.some((item) => item.severity === "error" || item.severity === "warning") ||
    skills.some((skill) => skill.readiness.blocking)
  if (blocking) return { status: "blocked", ready: false, blocking: true }
  const unknown =
    hosts.some((host) => host.supported && host.status === "unknown") ||
    skills.some((skill) => skill.readiness.ready === null)
  if (unknown) return { status: "unknown", ready: null, blocking: false }
  return { status: "ready", ready: true, blocking: false }
}

function sortOverlaps(overlaps: DiscoveryShadow[]): DiscoveryShadow[] {
  return [...overlaps].sort((a, b) => {
    const kind = a.kind.localeCompare(b.kind)
    if (kind !== 0) return kind
    const skill = a.skillId.localeCompare(b.skillId)
    if (skill !== 0) return skill
    const host = (a.host ? hostPriority(a.host) : 99) - (b.host ? hostPriority(b.host) : 99)
    if (host !== 0) return host
    return a.path.localeCompare(b.path)
  })
}

function finishResult(
  hosts: DiscoveryHost[],
  skills: DiscoverySkill[],
  overlaps: DiscoveryShadow[],
  diagnostics: DiscoveryDiagnostic[],
): DiscoveryResult {
  const sortedDiagnostics = sortDiagnostics(diagnostics)
  const sortedOverlaps = sortOverlaps(overlaps)
  const summary = summarize(hosts, skills, sortedOverlaps, sortedDiagnostics)
  const readiness = readinessOf(hosts, skills, sortedDiagnostics)
  const base = {
    version: 1 as const,
    hosts,
    skills,
    overlaps: sortedOverlaps,
    diagnostics: sortedDiagnostics,
    summary,
    readiness,
  }
  return { ...base, digest: digestOf(base) }
}

function finishView(
  command: "list" | "show" | "doctor",
  result: DiscoveryResult,
  skills: DiscoverySkill[],
  overlaps: DiscoveryShadow[],
  diagnostics: DiscoveryDiagnostic[],
): DiscoveryView {
  const sortedDiagnostics = sortDiagnostics(diagnostics)
  const sortedOverlaps = sortOverlaps(overlaps)
  const summary = summarize(result.hosts, skills, sortedOverlaps, sortedDiagnostics)
  const readiness = readinessOf(result.hosts, skills, sortedDiagnostics)
  const base = {
    version: 1 as const,
    command,
    hosts: result.hosts,
    skills,
    overlaps: sortedOverlaps,
    diagnostics: sortedDiagnostics,
    summary,
    readiness,
  }
  return { ...base, digest: digestOf(base) }
}

function notFoundDiagnostic(skillId: string): DiscoveryDiagnostic {
  return makeDiagnostic(
    "skill-not-found",
    "error",
    skillId,
    `skill "${skillId}" is not indexed or observed in the supplied roots`,
    "check the skill id or run 'peritia capability list'",
  )
}

function filterBySkill(
  result: DiscoveryResult,
  skillId: string,
): {
  skills: DiscoverySkill[]
  overlaps: DiscoveryShadow[]
  diagnostics: DiscoveryDiagnostic[]
} {
  const selected = result.skills.find((skill) => skill.id === skillId) ?? null
  const hostNames = new Set(result.hosts.map((host) => host.host))
  const diagnostics = result.diagnostics.filter(
    (diagnostic) =>
      diagnostic.subject === null ||
      diagnostic.subject === skillId ||
      (diagnostic.subject !== null && hostNames.has(diagnostic.subject)),
  )
  if (!selected) diagnostics.push(notFoundDiagnostic(skillId))
  return {
    skills: selected ? [selected] : [],
    overlaps: result.overlaps.filter((overlap) => overlap.skillId === skillId),
    diagnostics,
  }
}

export function listCapabilities(result: DiscoveryResult, skillId: string | null = null): DiscoveryView {
  if (skillId === null) {
    return finishView("list", result, result.skills, result.overlaps, result.diagnostics)
  }
  const filtered = filterBySkill(result, skillId)
  return finishView("list", result, filtered.skills, filtered.overlaps, filtered.diagnostics)
}

export function showCapability(result: DiscoveryResult, skillId: string): DiscoveryView {
  const filtered = filterBySkill(result, skillId)
  return finishView("show", result, filtered.skills, filtered.overlaps, filtered.diagnostics)
}

export function doctorCapabilities(result: DiscoveryResult, skillId: string | null = null): DiscoveryView {
  if (skillId === null) {
    return finishView("doctor", result, result.skills, result.overlaps, result.diagnostics)
  }
  const filtered = filterBySkill(result, skillId)
  return finishView("doctor", result, filtered.skills, filtered.overlaps, filtered.diagnostics)
}

export function discoverCapabilities(facts: DiscoveryFacts): DiscoveryResult {
  const diagnostics: DiscoveryDiagnostic[] = []
  const definitions = new Map<string, HostDefinition>(
    HOST_DEFINITIONS.map((definition) => [definition.host, definition]),
  )

  const requestedRaw =
    facts.requestedHosts === undefined || facts.requestedHosts === null
      ? HOST_DEFINITIONS.map((definition) => definition.host)
      : facts.requestedHosts
  const requested: string[] = []
  for (const item of requestedRaw) {
    const name = String(item).trim()
    if (name && !requested.includes(name)) requested.push(name)
  }
  if (requested.length === 0) {
    diagnostics.push(
      makeDiagnostic(
        "host-missing",
        "error",
        null,
        "no host was requested; supported hosts are opencode, copilot and claude",
        "pass --host with one or more of opencode, copilot or claude",
      ),
    )
  }

  const supportedRequested = new Set<SupportedHost>()
  const extraHosts: DiscoveryHost[] = []
  for (const name of [...requested].sort((a, b) => a.localeCompare(b))) {
    const definition = definitions.get(name)
    if (definition) {
      supportedRequested.add(definition.host as SupportedHost)
      continue
    }
    const telemetry = facts.hosts.find((item) => item.host === name) ?? null
    if ((UNSUPPORTED_HOSTS as readonly string[]).includes(name)) {
      diagnostics.push(
        makeDiagnostic(
          "host-unsupported",
          "error",
          name,
          `host "${name}" is known but unsupported/unclaimed in this slice`,
          "use a supported host (opencode, copilot or claude); unsupported hosts are reported, not planned",
        ),
      )
      extraHosts.push({
        host: name,
        label: name,
        supported: false,
        priority: null,
        status: "unsupported",
        available: telemetry?.available ?? null,
        version: telemetry?.version ?? null,
        projectRoot: null,
        globalRoot: null,
        roots: [],
        recovery: ["use a supported priority host: opencode, copilot or claude"],
      })
    } else {
      diagnostics.push(
        makeDiagnostic(
          "host-unknown",
          "error",
          name,
          `unknown host "${name}"; supported hosts are opencode, copilot and claude`,
          "use one of opencode, copilot or claude",
        ),
      )
      extraHosts.push({
        host: name,
        label: name,
        supported: false,
        priority: null,
        status: "unknown-host",
        available: telemetry?.available ?? null,
        version: telemetry?.version ?? null,
        projectRoot: null,
        globalRoot: null,
        roots: [],
        recovery: ["use a supported priority host: opencode, copilot or claude"],
      })
    }
  }

  const supportedDefs = HOST_DEFINITIONS.filter((definition) =>
    supportedRequested.has(definition.host),
  ).sort((a, b) => a.priority - b.priority)
  const supportedHosts: DiscoveryHost[] = []
  const hostMap = new Map<string, DiscoveryHost>()

  for (const definition of supportedDefs) {
    const telemetry = facts.hosts.find((item) => item.host === definition.host) ?? null
    const available = telemetry ? telemetry.available : null
    const version = telemetry ? telemetry.version : null
    const status: DiscoveryHostStatus =
      available === true ? "available" : available === false ? "unavailable" : "unknown"
    const hostRoots = facts.roots
      .filter((item) => item.host === definition.host)
      .sort((a, b) => SCOPE_RANK[a.scope] - SCOPE_RANK[b.scope] || a.root.localeCompare(b.root))
    const projectObservation = hostRoots.find((item) => item.scope === "project") ?? null
    const globalObservation = hostRoots.find((item) => item.scope === "global") ?? null
    const roots: DiscoveryHostRoot[] = hostRoots.map((item) => ({
      scope: item.scope,
      root: item.root,
      exists: item.exists,
      error: item.error,
    }))
    const recovery: string[] = []
    if (status === "unavailable") {
      diagnostics.push(
        makeDiagnostic(
          "host-unavailable",
          "warning",
          definition.host,
          `host "${definition.host}" is reported unavailable; installed skills cannot be verified`,
          "verify the host installation manually; discovery never mutates host state",
        ),
      )
      recovery.push("host reported unavailable; verify the host installation and native roots manually")
    } else if (status === "unknown") {
      diagnostics.push(
        makeDiagnostic(
          "host-availability-unknown",
          "info",
          definition.host,
          `host "${definition.host}" availability is unknown from supplied telemetry`,
          "verify with the host CLI or observe a native root; unknown is never treated as available",
        ),
      )
      recovery.push("host availability/version is unknown from supplied telemetry; verify with the host CLI")
    }
    if (version === null) {
      diagnostics.push(
        makeDiagnostic(
          "host-version-unknown",
          "info",
          definition.host,
          `host "${definition.host}" version is unknown (no model-free host probe)`,
          "verify the host CLI version manually; unknown version is not claimed",
        ),
      )
    }
    for (const observation of hostRoots) {
      if (observation.error !== null) {
        diagnostics.push(
          makeDiagnostic(
            "host-root-unreadable",
            "error",
            definition.host,
            `root ${observation.root} could not be observed: ${observation.error}`,
            "check permissions or supply another --project/--host; unknown root state is not treated as absent",
          ),
        )
        recovery.push(`root ${observation.root} could not be observed; unknown root state is not treated as absent`)
      }
    }
    const host: DiscoveryHost = {
      host: definition.host,
      label: definition.label,
      supported: true,
      priority: definition.priority,
      status,
      available,
      version,
      projectRoot: projectObservation ? projectObservation.root : definition.root,
      globalRoot: globalObservation ? globalObservation.root : null,
      roots,
      recovery: dedupeStrings(recovery),
    }
    supportedHosts.push(host)
    hostMap.set(host.host, host)
  }

  const hosts: DiscoveryHost[] = [...supportedHosts, ...extraHosts]
  const skillMap = new Map<string, SkillMetadata>()
  for (const meta of facts.skills) skillMap.set(meta.id, meta)
  const builds = new Map<string, SkillBuild>()
  for (const meta of facts.skills) {
    if (!builds.has(meta.id)) {
      builds.set(meta.id, {
        id: meta.id,
        indexed: true,
        meta,
        occurrences: [],
        shadows: [],
        conflict: false,
      })
    }
  }
  const overlaps: DiscoveryShadow[] = []

  const sortedRoots = supportedDefs.flatMap((definition) =>
    facts.roots
      .filter((item) => item.host === definition.host)
      .sort((a, b) => SCOPE_RANK[a.scope] - SCOPE_RANK[b.scope] || a.root.localeCompare(b.root)),
  )

  for (const observation of sortedRoots) {
    const definition = definitions.get(observation.host)
    const host = hostMap.get(observation.host)
    if (!definition || !host) continue
    const entries = [...observation.entries].sort(
      (a, b) => a.name.localeCompare(b.name) || a.path.localeCompare(b.path),
    )
    for (const entry of entries) {
      const name = entry.name.trim()
      if (!name) continue
      const indexed = skillMap.has(name)
      let conflict = false
      let conflictCode = "target-conflict"
      let conflictMessage = ""
      let conflictRecovery = "resolve the conflict manually; discovery is read-only and never overwrites entries"
      let valid = false
      let nameCollisionTarget: string | null = null

      if (entry.kind === "file") {
        conflict = true
        conflictMessage = `root entry ${entry.path} is a file, not a skill directory or symlink`
      } else if (entry.kind === "unknown") {
        conflict = true
        conflictMessage = `root entry ${entry.path} state is unknown${entry.reason ? `: ${entry.reason}` : ""}`
        conflictRecovery = "check the entry manually; unknown state is not treated as absent or present"
      } else if (entry.kind === "symlink" && entry.dangling) {
        conflict = true
        conflictMessage = `dangling symlink at ${entry.path}${entry.target ? ` (target ${entry.target})` : ""}`
      } else if (entry.kind === "symlink" && entry.skillId !== null && entry.skillId !== name) {
        conflict = true
        conflictCode = "name-collision"
        nameCollisionTarget = entry.skillId
        conflictMessage = `root entry ${entry.path} is named "${name}" but resolves to skill "${entry.skillId}"`
      } else if (entry.kind === "symlink" && entry.skillId === null) {
        conflict = true
        conflictMessage = `symlink at ${entry.path} does not resolve to a skill directory with SKILL.md`
      } else if (entry.kind === "directory" && entry.skillId !== name) {
        conflict = true
        conflictMessage = `directory ${entry.path} has no observable SKILL.md`
      } else if (entry.kind === "symlink" || entry.kind === "directory") {
        valid = true
      }

      let build = builds.get(name) ?? null
      if (!build && (indexed || valid)) {
        build = { id: name, indexed, meta: skillMap.get(name) ?? null, occurrences: [], shadows: [], conflict: false }
        builds.set(name, build)
      }
      if (!build && !indexed) {
        if (conflict) {
          diagnostics.push(
            makeDiagnostic(conflictCode, "error", name, conflictMessage, conflictRecovery),
          )
        }
        continue
      }
      if (!build) continue

      const ownership = ownershipOf(entry)
      const source = entry.kind === "symlink" ? entry.target ?? entry.path : entry.path
      const occurrence: DiscoveryOccurrence = {
        host: observation.host,
        hostLabel: definition.label,
        priority: definition.priority,
        scope: observation.scope,
        root: observation.root,
        path: entry.path,
        source,
        kind: entry.kind,
        target: entry.target,
        ownership,
        installed: valid,
        discoverable: valid && host.status !== "unavailable",
        shadowed: false,
        precedenceHost: null,
        shadowedBy: null,
      }
      build.occurrences.push(occurrence)
      if (conflict) {
        build.conflict = true
        diagnostics.push(makeDiagnostic(conflictCode, "error", name, conflictMessage, conflictRecovery))
        if (conflictCode === "name-collision" && nameCollisionTarget !== null) {
          overlaps.push({
            kind: "name-collision",
            skillId: name,
            host: observation.host,
            path: entry.path,
            precedenceHost: null,
            shadowedBy: nameCollisionTarget,
            reason: conflictMessage,
          })
        }
      }
    }
  }

  const sortedBuilds = [...builds.values()].sort((a, b) => a.id.localeCompare(b.id))

  for (const build of sortedBuilds) {
    const validOccurrences = build.occurrences
      .filter((occurrence) => occurrence.installed)
      .sort((a, b) => {
        const priority = (a.priority ?? 99) - (b.priority ?? 99)
        if (priority !== 0) return priority
        const scope = SCOPE_RANK[a.scope] - SCOPE_RANK[b.scope]
        if (scope !== 0) return scope
        const host = a.host.localeCompare(b.host)
        if (host !== 0) return host
        return a.path.localeCompare(b.path)
      })
    if (validOccurrences.length >= 2) {
      const primary = validOccurrences[0]
      if (primary) {
        for (const occurrence of validOccurrences.slice(1)) {
          occurrence.shadowed = true
          occurrence.precedenceHost = primary.host
          occurrence.shadowedBy = primary.path
          const kind: DiscoveryShadow["kind"] =
            occurrence.host === primary.host && occurrence.scope !== primary.scope
              ? "shadow"
              : "duplicate"
          const reason =
            kind === "duplicate"
              ? `duplicate across host roots; ${primary.hostLabel} takes precedence over ${occurrence.hostLabel}`
              : `project root takes precedence over global root on ${occurrence.hostLabel}`
          const shadow: DiscoveryShadow = {
            kind,
            skillId: build.id,
            host: occurrence.host,
            path: occurrence.path,
            precedenceHost: primary.host,
            shadowedBy: primary.path,
            reason,
          }
          build.shadows.push(shadow)
          overlaps.push(shadow)
          diagnostics.push(
            makeDiagnostic(
              kind === "duplicate" ? "duplicate-across-hosts" : "shadowed-by-precedence",
              "warning",
              build.id,
              `${occurrence.path}: ${reason}`,
              "resolve the duplicate/shadow manually; no files are changed (apply is not available)",
            ),
          )
        }
      }
    }
  }

  const installedById = new Map<string, boolean>()
  for (const build of sortedBuilds) {
    installedById.set(build.id, build.occurrences.some((occurrence) => occurrence.installed))
  }

  const skills: DiscoverySkill[] = []
  for (const build of sortedBuilds) {
    const meta = build.meta
    const indexed = meta !== null || build.indexed
    const prerequisites = meta
      ? dedupeStrings(
          meta.dependencies
            .map((dependency) => String(dependency))
            .filter((dependency) => dependency.length > 0),
        ).sort((a, b) => a.localeCompare(b))
      : []
    const missingPrerequisites: string[] = []
    for (const dependency of prerequisites) {
      if (!skillMap.has(dependency)) {
        missingPrerequisites.push(dependency)
        diagnostics.push(
          makeDiagnostic(
            "dependency-missing",
            "warning",
            build.id,
            `skill "${build.id}" depends on "${dependency}", which is not in indexed skill metadata`,
            `add indexed metadata for "${dependency}" or remove the dependency`,
          ),
        )
      } else if (!installedById.get(dependency)) {
        missingPrerequisites.push(dependency)
        diagnostics.push(
          makeDiagnostic(
            "dependency-not-installed",
            "warning",
            build.id,
            `skill "${build.id}" prerequisite "${dependency}" is not installed in any observed root`,
            `install prerequisite "${dependency}" manually or inspect 'peritia capability show ${dependency}'`,
          ),
        )
      }
    }
    const uniqueMissing = dedupeStrings(missingPrerequisites).sort((a, b) => a.localeCompare(b))

    const recovery: string[] = []
    if (!indexed) {
      diagnostics.push(
        makeDiagnostic(
          "skill-unindexed",
          "info",
          build.id,
          `observed skill "${build.id}" is not in indexed skill metadata`,
          "verify the entry name against skills.index.json; prerequisites and pins are unknown",
        ),
      )
      recovery.push("skill is not in skills.index.json; indexed metadata, prerequisites and pins are unknown")
    }
    if (indexed && meta && meta.path === null) {
      diagnostics.push(
        makeDiagnostic(
          "skill-source-missing",
          "error",
          build.id,
          `no source path is observed for indexed skill "${build.id}"`,
          "verify the skills directory and skills.index.json; an unknown source is not installable",
        ),
      )
      recovery.push("indexed skill has no observed source directory; verify the skills directory and index")
    }

    const validOccurrences = build.occurrences.filter((occurrence) => occurrence.installed)
    const installed = validOccurrences.length > 0
    const discoverable = validOccurrences.some((occurrence) => occurrence.discoverable)
    const ownershipValues = new Set(
      validOccurrences.map((occurrence) => occurrence.ownership).filter((value) => value !== "unknown"),
    )
    let ownership: DiscoveryOwnership = "unknown"
    if (ownershipValues.has("managed") && ownershipValues.has("unmanaged")) ownership = "mixed"
    else if (ownershipValues.has("managed")) ownership = "managed"
    else if (ownershipValues.has("unmanaged")) ownership = "unmanaged"

    const hostNames = dedupeStrings(validOccurrences.map((occurrence) => occurrence.host)).sort(
      (a, b) => hostPriority(a) - hostPriority(b) || a.localeCompare(b),
    )

    if (!installed) {
      recovery.push(
        "not installed in any observed root; use a manual symlink or copy into a native host root (apply/installer are not available; discovery is read-only)",
      )
    }
    if (build.conflict) {
      recovery.push("resolve the conflict manually; discovery never overwrites or removes entries")
    }
    if (build.shadows.length > 0) {
      recovery.push("resolve duplicate/shadow manually; the higher-precedence occurrence remains primary and no files change")
    }
    for (const dependency of uniqueMissing) {
      recovery.push(`missing prerequisite "${dependency}"; install it manually or inspect 'peritia capability show ${dependency}'`)
    }

    let readiness: DiscoveryReadiness
    const primary = validOccurrences[0] ?? null
    const primaryHost = primary ? hostMap.get(primary.host) ?? null : null
    if (build.conflict) {
      readiness = { status: "conflict", ready: false, blocking: true }
    } else if (!indexed) {
      readiness = { status: "unindexed", ready: null, blocking: false }
    } else if (meta && meta.path === null) {
      readiness = { status: "unknown", ready: null, blocking: true }
    } else if (!installed) {
      readiness = { status: "not-installed", ready: false, blocking: false }
    } else if (uniqueMissing.length > 0) {
      readiness = { status: "missing-prerequisites", ready: false, blocking: true }
    } else if (primaryHost && primaryHost.status === "unknown") {
      readiness = { status: "unknown", ready: null, blocking: false }
      recovery.push("host availability/version is unknown; verify the host CLI manually")
    } else if (primaryHost && primaryHost.status === "unavailable") {
      readiness = { status: "unavailable", ready: false, blocking: true }
    } else if (primaryHost && primaryHost.status === "available") {
      readiness = { status: "ready", ready: true, blocking: false }
    } else {
      readiness = { status: "unknown", ready: null, blocking: false }
    }

    const shadows = sortOverlaps(build.shadows)
    skills.push({
      id: build.id,
      indexed,
      source: meta?.path ?? null,
      version: meta?.version ?? null,
      digest: meta?.digest ?? null,
      installed,
      discoverable,
      ownership,
      hosts: hostNames,
      occurrences: build.occurrences,
      shadows,
      prerequisites,
      missingPrerequisites: uniqueMissing,
      readiness,
      recovery: dedupeStrings(recovery),
    })
  }

  return finishResult(hosts, skills, overlaps, diagnostics)
}
