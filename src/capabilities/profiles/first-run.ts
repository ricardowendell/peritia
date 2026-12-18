// first-run.ts — pure, deterministic first-run profile construction and
// profile-scoped project doctor projection.
//
// This module is strict TypeScript and effect-free: it performs no filesystem,
// process, git, network, clock, randomness or model access and never writes or
// applies anything. It hashes caller-supplied data with node:crypto only for a
// stable digest. It reuses the existing model/builtins/resolver/discovery
// semantics without changing them: the profile it builds parses as a compact
// Capability profile v1, and the doctor projection calls the existing pure
// resolver and discovery rules over supplied observations, then filters to the
// profile's own skill ids and host roots so unrelated global skills are
// suppressed.

import { createHash } from "node:crypto"
import {
  summarizeActivationState,
  type ActivationDoctorInput,
  type ActivationDoctorStatus,
} from "./activation.ts"
import { BUILTIN_PROFILE_NAMES, builtinProfile } from "./builtins.ts"
import {
  DEFAULT_HOSTS,
  HOST_DEFINITIONS,
  PROFILE_VERSION,
  sortDiagnostics,
  UNSUPPORTED_HOSTS,
  type Diagnostic,
  type ObservedState,
  type SkillIdentity,
  type SkillMetadata,
  type SupportedHost,
} from "./model.ts"
import {
  canonicalJson,
  resolveCapabilityProfile,
  type PlanSummary,
  type PinResolution,
  type Readiness,
  type RequiredReport,
  type SkillResolution,
} from "./resolver.ts"
import {
  discoverCapabilities,
  type DiscoveryDiagnostic,
  type DiscoveryHostRoot,
  type DiscoveryHostStatus,
  type DiscoveryOccurrence,
  type DiscoveryOwnership,
  type DiscoveryReadiness,
  type DiscoveryReadinessSummary,
  type DiscoveryShadow,
  type DiscoverySkill,
  type HostTelemetry,
  type RootObservation,
} from "./discovery.ts"

export const DEFAULT_FIRST_RUN_PROFILE = "core"
export const DEFAULT_FIRST_RUN_HOST: SupportedHost = "opencode"

// --- init: compact .peritia/profile.json v1 builder -----------------------

export type FirstRunProfile = {
  version: 1
  name: string
  extends: string[]
  hosts: string[]
  enabled?: string[]
}

export type FirstRunInitInput = {
  projectName: string
  hosts?: readonly string[] | null
  profile?: string | null
  extraSkills?: readonly string[] | null
  indexedSkills?: readonly string[] | null
}

export type FirstRunInitResult = {
  profile: FirstRunProfile | null
  diagnostics: Diagnostic[]
  name: string
  hosts: SupportedHost[]
  profileName: string | null
  enabled: string[]
}

export function sanitizeProjectName(value: string): string {
  const raw = String(value ?? "")
    .trim()
    .replace(/[\\/]+$/, "")
  const segments = raw.split(/[\\/]+/).filter((segment) => segment.length > 0)
  const base = segments.length > 0 ? (segments[segments.length - 1] ?? "") : ""
  const cleaned = base
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "-")
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-._]+|[-._]+$/g, "")
    .toLowerCase()
  return cleaned.length > 0 ? cleaned : "project"
}

function isSupportedHost(name: string): boolean {
  return HOST_DEFINITIONS.some((definition) => definition.host === name)
}

function parseInitHosts(inputHosts: readonly string[] | null | undefined): {
  hosts: SupportedHost[]
  diagnostics: Diagnostic[]
} {
  const diagnostics: Diagnostic[] = []
  if (inputHosts === undefined || inputHosts === null) {
    return { hosts: [...DEFAULT_HOSTS], diagnostics }
  }
  const normalized: string[] = []
  for (const raw of inputHosts) {
    const name = String(raw).trim().toLowerCase()
    if (name && !normalized.includes(name)) normalized.push(name)
  }
  if (normalized.length === 0) {
    diagnostics.push({
      code: "host-missing",
      severity: "error",
      message: "no host was selected; supported hosts are opencode, copilot, claude",
      subject: null,
    })
    return { hosts: [], diagnostics }
  }
  const selected = new Set<SupportedHost>()
  for (const name of normalized) {
    if (isSupportedHost(name)) {
      selected.add(name as SupportedHost)
      continue
    }
    if ((UNSUPPORTED_HOSTS as readonly string[]).includes(name)) {
      diagnostics.push({
        code: "host-unsupported",
        severity: "error",
        message: `host "${name}" is known but unsupported/unclaimed in this slice`,
        subject: name,
      })
    } else {
      diagnostics.push({
        code: "host-unknown",
        severity: "error",
        message: `unknown host "${name}"; supported hosts are opencode, copilot, claude`,
        subject: name,
      })
    }
  }
  const ordered = HOST_DEFINITIONS.filter((definition) => selected.has(definition.host))
    .sort((a, b) => a.priority - b.priority)
    .map((definition) => definition.host)
  return { hosts: ordered, diagnostics }
}

/**
 * Build a compact Capability profile v1 document from caller inputs.
 *
 * Defaults to OpenCode and the built-in `core` profile. Supported hosts are
 * emitted in priority order (OpenCode -> GitHub Copilot CLI -> Claude); known
 * unsupported hosts (`codex`, `pi`) and unknown hosts/profile names/skill ids
 * report explicit error diagnostics and yield `profile: null`. The document
 * contains only `version`, `name`, `extends`, `hosts` and non-empty `enabled`
 * extras: no `capabilities` field and no globals are emitted.
 */
export function buildFirstRunProfile(input: FirstRunInitInput): FirstRunInitResult {
  const diagnostics: Diagnostic[] = []
  const name = sanitizeProjectName(input.projectName)
  const parsedHosts = parseInitHosts(input.hosts)
  diagnostics.push(...parsedHosts.diagnostics)

  const rawProfile =
    input.profile === undefined || input.profile === null
      ? DEFAULT_FIRST_RUN_PROFILE
      : String(input.profile).trim().toLowerCase()
  let profileName: string | null = null
  if (!rawProfile) {
    diagnostics.push({
      code: "profile-unknown",
      severity: "error",
      message: `built-in profile name is required; built-in profiles are ${BUILTIN_PROFILE_NAMES.join(", ")}`,
      subject: null,
    })
  } else if (!builtinProfile(rawProfile)) {
    diagnostics.push({
      code: "profile-unknown",
      severity: "error",
      message: `unknown built-in profile "${rawProfile}"; built-in profiles are ${BUILTIN_PROFILE_NAMES.join(", ")}`,
      subject: rawProfile,
    })
  } else {
    profileName = rawProfile
  }

  const extraRaw = Array.isArray(input.extraSkills)
    ? input.extraSkills
    : input.extraSkills === undefined || input.extraSkills === null
      ? []
      : [input.extraSkills]
  const enabled = [
    ...new Set(
      extraRaw
        .map((value) => String(value).trim())
        .filter((value) => value.length > 0),
    ),
  ].sort((a, b) => a.localeCompare(b))
  const indexed = new Set(
    (input.indexedSkills ?? []).map((value) => String(value).trim()).filter((value) => value.length > 0),
  )
  for (const id of enabled) {
    if (!indexed.has(id)) {
      diagnostics.push({
        code: "skill-unknown",
        severity: "error",
        message: `skill "${id}" is not in the supplied skills index`,
        subject: id,
      })
    }
  }

  const sortedDiagnostics = sortDiagnostics(diagnostics)
  let profile: FirstRunProfile | null = null
  if (sortedDiagnostics.length === 0 && profileName !== null) {
    profile =
      enabled.length > 0
        ? {
            version: PROFILE_VERSION,
            name,
            extends: [profileName],
            hosts: parsedHosts.hosts,
            enabled,
          }
        : {
            version: PROFILE_VERSION,
            name,
            extends: [profileName],
            hosts: parsedHosts.hosts,
          }
  }

  return {
    profile,
    diagnostics: sortedDiagnostics,
    name,
    hosts: parsedHosts.hosts,
    profileName,
    enabled,
  }
}

// --- doctor: read-only profile-scoped project projection ------------------

export type ProjectDoctorFacts = {
  profile: unknown
  skills: SkillMetadata[]
  capabilities?: Record<string, string[]>
  identity?: Record<string, SkillIdentity>
  observed: ObservedState
  hosts?: HostTelemetry[]
  roots?: RootObservation[]
  activation?: ActivationDoctorInput
}

export type ProjectDoctorHost = {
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

export type ProjectDoctorSkill = {
  id: string
  visibility: SkillResolution["visibility"]
  enabled: boolean
  required: boolean
  requiredGates: string[]
  ready: boolean
  installed: boolean
  discoverable: boolean
  ownership: DiscoveryOwnership | null
  indexed: boolean | null
  pin: PinResolution
  hosts: string[]
  occurrences: DiscoveryOccurrence[]
  shadows: DiscoveryShadow[]
  conflicts: string[]
  discoveryReadiness: DiscoveryReadiness | null
  prerequisites: string[]
  missingPrerequisites: string[]
  recovery: string[]
  resolution: SkillResolution
  discovery: DiscoverySkill | null
}

export type ProjectDoctorSummary = {
  hosts: number
  skills: number
  installed: number
  discoverable: number
  ready: number
  conflicts: number
  duplicates: number
  shadows: number
  collisions: number
  errors: number
  warnings: number
  info: number
}

export type ProjectDoctorReadiness = {
  ready: boolean
  blocking: boolean
  profileResolved: boolean
  resolver: Readiness
  discovery: DiscoveryReadinessSummary | null
}

export type ProjectDoctorResult = {
  version: 1
  fatal: boolean
  profile: { name: string | null; composed: string[] } | null
  hosts: ProjectDoctorHost[]
  skills: ProjectDoctorSkill[]
  overlaps: DiscoveryShadow[]
  plan: PlanSummary
  required: RequiredReport[]
  profileDiagnostics: Diagnostic[]
  discoveryDiagnostics: DiscoveryDiagnostic[]
  readiness: ProjectDoctorReadiness
  summary: ProjectDoctorSummary
  activation: ActivationDoctorStatus
  digest: string
}

function emptyActivationInput(): ActivationDoctorInput {
  return {
    stateDirExists: false,
    stateDirError: null,
    receipt: { exists: false, value: null, error: null },
    backup: { exists: false, value: null, error: null },
    journal: { exists: false, value: null, error: null },
    observed: {},
  }
}

function canonicalize(value: unknown): string {
  return canonicalJson(value)
}

function digestOf(value: unknown): string {
  return `sha256:${createHash("sha256").update(canonicalize(value)).digest("hex")}`
}

function summarizeDoctor(
  hosts: ProjectDoctorHost[],
  skills: ProjectDoctorSkill[],
  overlaps: DiscoveryShadow[],
  profileDiagnostics: Diagnostic[],
  discoveryDiagnostics: DiscoveryDiagnostic[],
): ProjectDoctorSummary {
  const all = [...profileDiagnostics, ...discoveryDiagnostics]
  return {
    hosts: hosts.length,
    skills: skills.length,
    installed: skills.filter((skill) => skill.installed).length,
    discoverable: skills.filter((skill) => skill.discoverable).length,
    ready: skills.filter((skill) => skill.ready).length,
    conflicts: skills.filter((skill) => skill.conflicts.length > 0).length,
    duplicates: overlaps.filter((overlap) => overlap.kind === "duplicate").length,
    shadows: overlaps.filter((overlap) => overlap.kind === "shadow").length,
    collisions: overlaps.filter((overlap) => overlap.kind === "name-collision").length,
    errors: all.filter((diagnostic) => diagnostic.severity === "error").length,
    warnings: all.filter((diagnostic) => diagnostic.severity === "warning").length,
    info: all.filter((diagnostic) => diagnostic.severity === "info").length,
  }
}

function finishDoctor(base: Omit<ProjectDoctorResult, "digest">): ProjectDoctorResult {
  return { ...base, digest: digestOf(base) }
}

function mergeHosts(
  resolutionHosts: {
    host: string
    label: string
    supported: boolean
    root: string | null
    priority: number | null
  }[],
  discoveryHosts: {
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
  }[],
): ProjectDoctorHost[] {
  const discoveryByHost = new Map(discoveryHosts.map((host) => [host.host, host]))
  return resolutionHosts.map((host) => {
    const discovered = discoveryByHost.get(host.host)
    if (discovered) {
      return {
        host: discovered.host,
        label: discovered.label,
        supported: discovered.supported,
        priority: discovered.priority,
        status: discovered.status,
        available: discovered.available,
        version: discovered.version,
        projectRoot: discovered.projectRoot,
        globalRoot: discovered.globalRoot,
        roots: discovered.roots,
        recovery: discovered.recovery,
      }
    }
    if (host.supported) {
      return {
        host: host.host,
        label: host.label,
        supported: true,
        priority: host.priority,
        status: "unknown",
        available: null,
        version: null,
        projectRoot: host.root,
        globalRoot: null,
        roots: [],
        recovery: [],
      }
    }
    const unsupported = (UNSUPPORTED_HOSTS as readonly string[]).includes(host.host)
    return {
      host: host.host,
      label: host.label,
      supported: false,
      priority: null,
      status: unsupported ? "unsupported" : "unknown-host",
      available: null,
      version: null,
      projectRoot: null,
      globalRoot: null,
      roots: [],
      recovery: ["use a supported priority host: opencode, copilot or claude"],
    }
  })
}

/**
 * Project profile resolution and read-only discovery facts into a deterministic
 * profile-scoped doctor report.
 *
 * Only skill ids referenced by the resolved profile (enabled, disabled, manual
 * and required entries, plus pins) are included, together with roots for the
 * profile's supported hosts and global duplicate/shadow/leak checks for those
 * names. Unrelated global skills are removed before discovery runs, so they do
 * not appear in skills, overlaps, diagnostics or summaries. A malformed profile
 * fails closed with `fatal: true`, profile diagnostics and no skills/hosts.
 */
export function projectDoctor(facts: ProjectDoctorFacts): ProjectDoctorResult {
  const activation = summarizeActivationState(facts.activation ?? emptyActivationInput())
  const resolution = resolveCapabilityProfile({
    profile: facts.profile,
    skills: facts.skills,
    capabilities: facts.capabilities ?? {},
    identity: facts.identity ?? {},
    observed: facts.observed,
    hosts: null,
  })

  if (resolution.profile === null) {
    const summary = summarizeDoctor([], [], [], resolution.diagnostics, [])
    return finishDoctor({
      version: 1,
      fatal: true,
      profile: null,
      hosts: [],
      skills: [],
      overlaps: [],
      plan: resolution.plan.summary,
      required: [],
      profileDiagnostics: resolution.diagnostics,
      discoveryDiagnostics: [],
      readiness: {
        ready: false,
        blocking: true,
        profileResolved: false,
        resolver: resolution.readiness,
        discovery: null,
      },
      summary,
      activation,
    })
  }

  const profileIds = new Set(resolution.skills.map((skill) => skill.id))
  const supportedHosts = resolution.hosts.filter((host) => host.supported).map((host) => host.host)
  const filteredSkills = facts.skills.filter((meta) => profileIds.has(meta.id))
  const filteredRoots = (facts.roots ?? []).map((root) => ({
    ...root,
    entries: root.entries.filter((entry) => profileIds.has(String(entry.name).trim())),
  }))
  const discovery = discoverCapabilities({
    skills: filteredSkills,
    hosts: facts.hosts ?? [],
    roots: filteredRoots,
    requestedHosts: supportedHosts,
  })

  const hosts = mergeHosts(resolution.hosts, discovery.hosts)
  const discoverySkillMap = new Map(discovery.skills.map((skill) => [skill.id, skill]))
  const skills: ProjectDoctorSkill[] = resolution.skills.map((resolved) => {
    const discovered = discoverySkillMap.get(resolved.id) ?? null
    const conflictCodes = new Set<string>()
    for (const diagnostic of resolution.diagnostics) {
      if (diagnostic.subject === resolved.id && (diagnostic.severity === "error" || diagnostic.code.includes("conflict"))) {
        conflictCodes.add(diagnostic.code)
      }
    }
    for (const diagnostic of discovery.diagnostics) {
      if (diagnostic.subject === resolved.id && (diagnostic.severity === "error" || diagnostic.code.includes("conflict"))) {
        conflictCodes.add(diagnostic.code)
      }
    }
    return {
      id: resolved.id,
      visibility: resolved.visibility,
      enabled: resolved.enabled,
      required: resolved.required,
      requiredGates: [...resolved.requiredGates],
      ready: resolved.ready,
      installed: discovered ? discovered.installed : resolved.installed,
      discoverable: discovered ? discovered.discoverable : resolved.discoverable,
      ownership: discovered ? discovered.ownership : null,
      indexed: discovered ? discovered.indexed : null,
      pin: resolved.pin,
      hosts: discovered ? [...discovered.hosts] : [],
      occurrences: discovered ? [...discovered.occurrences] : [],
      shadows: discovered ? [...discovered.shadows] : [],
      conflicts: [...conflictCodes].sort((a, b) => a.localeCompare(b)),
      discoveryReadiness: discovered ? discovered.readiness : null,
      prerequisites: discovered ? [...discovered.prerequisites] : [],
      missingPrerequisites: discovered ? [...discovered.missingPrerequisites] : [],
      recovery: discovered ? [...discovered.recovery] : [],
      resolution: resolved,
      discovery: discovered,
    }
  })

  const overlaps = discovery.overlaps
  const profileFindings = resolution.diagnostics.filter(
    (diagnostic) => diagnostic.severity === "error" || diagnostic.severity === "warning",
  )
  const discoveryFindings = discovery.diagnostics.filter(
    (diagnostic) => diagnostic.severity === "error" || diagnostic.severity === "warning",
  )
  const hasFindings =
    profileFindings.length > 0 || discoveryFindings.length > 0 || discovery.readiness.blocking
  const ready = !hasFindings && resolution.readiness.ready && !resolution.readiness.blocking
  const summary = summarizeDoctor(
    hosts,
    skills,
    overlaps,
    resolution.diagnostics,
    discovery.diagnostics,
  )

  return finishDoctor({
    version: 1,
    fatal: false,
    profile: resolution.profile,
    hosts,
    skills,
    overlaps,
    plan: resolution.plan.summary,
    required: resolution.required,
    profileDiagnostics: resolution.diagnostics,
    discoveryDiagnostics: discovery.diagnostics,
    readiness: {
      ready,
      blocking: !ready,
      profileResolved: true,
      resolver: resolution.readiness,
      discovery: discovery.readiness,
    },
    summary,
    activation,
  })
}
