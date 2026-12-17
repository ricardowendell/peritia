// resolver.ts — deterministic, pure resolution and planning for a Capability
// profile.
//
// Inputs are caller-supplied facts (profile data, indexed skill metadata,
// observed project root/target state and identity metadata). This module does
// no filesystem, process, git, network, clock, randomness or model access; it
// only hashes caller-supplied data with node:crypto for a stable digest.
//
// Plan-only: it never writes or applies anything. `applyCapabilityPlan` updates
// an in-memory observation purely so callers and tests can prove repeat plans
// are idempotent.

import { createHash } from "node:crypto"
import {
  BUILTIN_PROFILES,
  builtinProfile,
} from "./builtins.ts"
import {
  DEFAULT_HOSTS,
  HOST_DEFINITIONS,
  parseProfile as parseProfileDocument,
  sortDiagnostics,
  UNSUPPORTED_HOSTS,
  type Diagnostic,
  type HostDefinition,
  type ObservedState,
  type ProfileDocument,
  type ProfileFragment,
  type RequiredEntry,
  type SkillIdentity,
  type SkillMetadata,
  type SupportedHost,
  type TargetObservation,
} from "./model.ts"

export type ResolverFacts = {
  profile: unknown
  skills: SkillMetadata[]
  capabilities: Record<string, string[]>
  identity: Record<string, SkillIdentity>
  observed: ObservedState
  hosts: string[] | null
}

export type PlanAction = "create-link" | "replace-managed" | "skip" | "preserve" | "conflict"

export type PlanOperation = {
  action: PlanAction
  host: SupportedHost
  skillId: string
  target: string
  source: string | null
  reason: string
}

export type PlanSummary = {
  createLink: number
  replaceManaged: number
  skip: number
  preserve: number
  conflict: number
}

export type Plan = {
  operations: PlanOperation[]
  summary: PlanSummary
}

export type HostResolution = {
  host: string
  label: string
  supported: boolean
  root: string | null
  priority: number | null
}

export type PinResolution = {
  expected: string | null
  status: "none" | "verified" | "mismatch" | "unknown" | "conflict"
}

export type SkillHostTarget = {
  host: SupportedHost
  root: string
  target: string
  installed: boolean
  discoverable: boolean
  action: PlanAction
  reason: string
}

export type SkillResolution = {
  id: string
  installed: boolean
  enabled: boolean
  discoverable: boolean
  ready: boolean
  required: boolean
  enforced: boolean
  visibility: "enabled" | "disabled" | "manual" | "none"
  requiredGates: string[]
  pin: PinResolution
  dependencies: string[]
  hosts: SkillHostTarget[]
}

export type RequiredReport = {
  skill: string
  gate: string | null
  required: boolean
  enforced: boolean
  visibility: "enabled" | "disabled" | "manual" | "none"
  status: "satisfied" | "planned" | "missing" | "blocked"
  reason: string
}

export type ShadowReport = {
  kind: "duplicate" | "shadow"
  skillId: string
  host: string
  path: string
  precedenceHost: string | null
  shadowedBy: string | null
  reason: string
}

export type Readiness = {
  ready: boolean
  blocking: boolean
  requiredSatisfied: boolean
}

export type CapabilityProfileResolution = {
  version: 1
  profile: { name: string | null; composed: string[] } | null
  hosts: HostResolution[]
  skills: SkillResolution[]
  required: RequiredReport[]
  plan: Plan
  shadows: ShadowReport[]
  diagnostics: Diagnostic[]
  readiness: Readiness
  digest: string
}

function emptyPlan(): Plan {
  return {
    operations: [],
    summary: { createLink: 0, replaceManaged: 0, skip: 0, preserve: 0, conflict: 0 },
  }
}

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

export function canonicalJson(value: unknown): string {
  return canonicalize(value)
}

function digestOf(value: unknown): string {
  return `sha256:${createHash("sha256").update(canonicalize(value)).digest("hex")}`
}

function finishResolution(
  base: Omit<CapabilityProfileResolution, "digest">,
): CapabilityProfileResolution {
  return { ...base, digest: digestOf(base) }
}

type PinConflictDetail = {
  first: string
  second: string
}

type Merged = {
  hosts: string[] | null
  enabled: Set<string>
  disabled: Set<string>
  manual: Set<string>
  required: RequiredEntry[]
  capabilities: Set<string>
  pins: Record<string, string>
  pinConflicts: Map<string, PinConflictDetail>
  composed: string[]
}

function mergeFragment(merged: Merged, fragment: ProfileFragment): void {
  if (fragment.hosts !== null) {
    const next = new Set([...(merged.hosts ?? []), ...fragment.hosts])
    merged.hosts = [...next].sort((a, b) => a.localeCompare(b))
  }
  for (const id of fragment.enabled) merged.enabled.add(id)
  for (const id of fragment.disabled) merged.disabled.add(id)
  for (const id of fragment.manual) merged.manual.add(id)
  merged.required.push(...fragment.required)
  for (const capability of fragment.capabilities) merged.capabilities.add(capability)
  for (const skill of Object.keys(fragment.pins).sort()) {
    const incoming = fragment.pins[skill]
    if (incoming === undefined) continue
    const existing = merged.pins[skill]
    if (existing === undefined) {
      merged.pins[skill] = incoming
    } else if (existing !== incoming && !merged.pinConflicts.has(skill)) {
      merged.pinConflicts.set(skill, { first: existing, second: incoming })
    }
  }
}

function composeProfile(
  document: ProfileDocument,
  diagnostics: Diagnostic[],
): Merged {
  const merged: Merged = {
    hosts: null,
    enabled: new Set(),
    disabled: new Set(),
    manual: new Set(),
    required: [],
    capabilities: new Set(),
    pins: {},
    pinConflicts: new Map(),
    composed: [],
  }

  const local: Record<string, ProfileFragment> = {}
  for (const name of Object.keys(document.profiles).sort()) {
    if (Object.prototype.hasOwnProperty.call(BUILTIN_PROFILES, name)) {
      diagnostics.push({
        code: "profile-redefinition",
        severity: "error",
        message: `profiles.${name} redefines a built-in starting profile`,
        subject: name,
      })
      continue
    }
    const fragment = document.profiles[name]
    if (fragment) local[name] = fragment
  }

  const resolveNamed = (name: string, stack: string[]): void => {
    if (stack.includes(name)) {
      diagnostics.push({
        code: "profile-cycle",
        severity: "error",
        message: `profile inheritance cycle: ${[...stack, name].join(" -> ")}`,
        subject: name,
      })
      return
    }
    const fragment = local[name] ?? builtinProfile(name)
    if (!fragment) {
      diagnostics.push({
        code: "profile-unknown",
        severity: "error",
        message: `extends references unknown profile "${name}"`,
        subject: name,
      })
      return
    }
    for (const parent of fragment.extends) resolveNamed(parent, [...stack, name])
    mergeFragment(merged, fragment)
    const label = fragment.name ?? name
    if (!merged.composed.includes(label)) merged.composed.push(label)
  }

  for (const parent of document.extends) resolveNamed(parent, [])
  mergeFragment(merged, document)
  const label = document.name ?? "<profile>"
  if (!merged.composed.includes(label)) merged.composed.push(label)
  return merged
}

function observationMatches(observation: TargetObservation, skillId: string): boolean {
  if (observation.kind === "symlink") {
    return !observation.dangling && observation.skillId === skillId
  }
  if (observation.kind === "directory") {
    return observation.skillId === skillId
  }
  return false
}

type InternalSkill = {
  id: string
  meta: SkillMetadata | null
  visibility: "enabled" | "disabled" | "manual" | "none"
  enabled: boolean
  disabledRaw: boolean
  manual: boolean
  required: boolean
  gates: string[]
  pinExpected: string | null
  pinStatus: PinResolution["status"]
  dependencies: string[]
  installed: boolean
  discoverable: boolean
  plannedInstall: boolean
  hostTargets: SkillHostTarget[]
}

export function resolveCapabilityProfile(facts: ResolverFacts): CapabilityProfileResolution {
  const diagnostics: Diagnostic[] = []

  // Parse the profile. A malformed/unknown profile fails closed: no plan.
  const parsed = parseProfileDocument(facts.profile)
  if (!parsed.profile) {
    const sorted = sortDiagnostics(parsed.diagnostics)
    return finishResolution({
      version: 1,
      profile: null,
      hosts: [],
      skills: [],
      required: [],
      plan: emptyPlan(),
      shadows: [],
      diagnostics: sorted,
      readiness: { ready: false, blocking: true, requiredSatisfied: false },
    })
  }
  const document = parsed.profile

  const merged = composeProfile(document, diagnostics)
  const blockingIds = new Set<string>()
  const blocking = (id: string, code: string, message: string): void => {
    blockingIds.add(id)
    diagnostics.push({ code, severity: "error", message, subject: id })
  }
  const warning = (id: string, code: string, message: string): void => {
    diagnostics.push({ code, severity: "warning", message, subject: id })
  }

  for (const [skill, conflict] of [...merged.pinConflicts.entries()].sort((a, b) =>
    a[0].localeCompare(b[0]),
  )) {
    blocking(
      skill,
      "pin-conflict",
      `incompatible version pins for "${skill}": "${conflict.first}" and "${conflict.second}"`,
    )
  }

  // Capability selection expands caller-supplied indexed groups; no registry.
  for (const capability of [...merged.capabilities].sort()) {
    const skills = Object.prototype.hasOwnProperty.call(facts.capabilities, capability)
      ? facts.capabilities[capability]
      : undefined
    if (!skills || !Array.isArray(skills)) {
      diagnostics.push({
        code: "capability-unknown",
        severity: "error",
        message: `capability "${capability}" is not in the supplied indexed capability groups`,
        subject: capability,
      })
      continue
    }
    for (const id of skills) {
      if (typeof id === "string" && id.trim()) merged.enabled.add(id.trim())
    }
  }

  // Hosts: override or profile hosts or the single priority default.
  const requestedHosts = facts.hosts !== null ? facts.hosts : (merged.hosts ?? [...DEFAULT_HOSTS])
  const supportedRequested = new Set<SupportedHost>()
  const unsupportedRequested = new Map<string, HostResolution>()
  if (requestedHosts.length === 0) {
    diagnostics.push({
      code: "host-missing",
      severity: "error",
      message: "no host was requested; supported hosts are opencode, copilot, claude",
      subject: null,
    })
  }
  for (const raw of requestedHosts) {
    const name = String(raw).trim()
    if (!name) continue
    const supported = HOST_DEFINITIONS.find((definition) => definition.host === name)
    if (supported) {
      supportedRequested.add(supported.host)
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
    unsupportedRequested.set(name, {
      host: name,
      label: name,
      supported: false,
      root: null,
      priority: null,
    })
  }
  const supportedDefs: HostDefinition[] = HOST_DEFINITIONS.filter((definition) =>
    supportedRequested.has(definition.host),
  ).sort((a, b) => a.priority - b.priority)
  const hostResolutions: HostResolution[] = [
    ...supportedDefs.map((definition) => ({
      host: definition.host,
      label: definition.label,
      supported: true,
      root: definition.root,
      priority: definition.priority,
    })),
    ...[...unsupportedRequested.keys()]
      .sort((a, b) => a.localeCompare(b))
      .map((name) => unsupportedRequested.get(name))
      .filter((entry): entry is HostResolution => entry !== undefined),
  ]

  const skillMap = new Map<string, SkillMetadata>()
  for (const meta of facts.skills) skillMap.set(meta.id, meta)

  // Normalize required entries and collect per-skill gate lists.
  const requiredDedup = new Map<string, RequiredEntry>()
  for (const entry of merged.required) {
    requiredDedup.set(`${entry.skill}\u0000${entry.gate ?? ""}`, entry)
  }
  const requiredEntries = [...requiredDedup.values()].sort((a, b) => {
    const skill = a.skill.localeCompare(b.skill)
    if (skill !== 0) return skill
    return (a.gate ?? "").localeCompare(b.gate ?? "")
  })
  const gatesBySkill = new Map<string, string[]>()
  for (const entry of requiredEntries) {
    const current = gatesBySkill.get(entry.skill) ?? []
    if (entry.gate !== null) current.push(entry.gate)
    gatesBySkill.set(entry.skill, current)
  }
  for (const [skill, gates] of gatesBySkill) {
    gatesBySkill.set(skill, [...new Set(gates)].sort((a, b) => a.localeCompare(b)))
  }

  const referenced = new Set<string>([
    ...merged.enabled,
    ...merged.disabled,
    ...merged.manual,
    ...requiredEntries.map((entry) => entry.skill),
    ...Object.keys(merged.pins),
  ])
  const sortedIds = [...referenced].sort((a, b) => a.localeCompare(b))

  const operations: PlanOperation[] = []
  const shadows: ShadowReport[] = []
  const internals: InternalSkill[] = []

  for (const id of sortedIds) {
    const meta = skillMap.get(id) ?? null
    const isEnabled = merged.enabled.has(id)
    const isDisabled = merged.disabled.has(id)
    const isManual = merged.manual.has(id)
    const isRequired = gatesBySkill.has(id)
    const gates = gatesBySkill.get(id) ?? []
    const selectionConflict = isEnabled && isDisabled

    let visibility: InternalSkill["visibility"] = "none"
    if (isDisabled) visibility = "disabled"
    else if (isManual) visibility = "manual"
    else if (isEnabled) visibility = "enabled"
    const enabled = visibility === "enabled"

    if (selectionConflict) {
      blocking(id, "conflict-enabled-disabled", `skill "${id}" is both enabled and disabled`)
    }
    if (isRequired && isDisabled) {
      blocking(
        id,
        "required-disabled",
        `required skill "${id}" is disabled; the requirement remains enforced and is not waived`,
      )
    }
    if (isRequired && isManual) {
      warning(
        id,
        "required-manual",
        `required skill "${id}" is manual; the requirement stays enforced and is evaluated from observed state`,
      )
    }
    if (!meta) {
      blocking(id, "skill-unknown", `skill "${id}" is not in the indexed skill metadata`)
    }

    const dependencies = meta
      ? [...new Set(meta.dependencies.map((dep) => String(dep)).filter((dep) => dep.length > 0))].sort(
          (a, b) => a.localeCompare(b),
        )
      : []
    if (meta) {
      for (const dep of dependencies) {
        if (!skillMap.has(dep)) {
          blocking(id, "dependency-missing", `skill "${id}" depends on missing skill "${dep}"`)
        }
      }
      if (meta.path === null) {
        blocking(id, "skill-source-missing", `no source path is observed for indexed skill "${id}"`)
      }
    }

    const pinExpected = merged.pins[id] ?? null
    let pinStatus: PinResolution["status"] = pinExpected === null ? "none" : "unknown"
    if (pinExpected !== null) {
      if (merged.pinConflicts.has(id)) {
        pinStatus = "conflict"
      } else if (!meta) {
        pinStatus = "unknown"
      } else {
        const identity = facts.identity[id] ?? { version: meta.version, digest: meta.digest }
        const comparable = [identity.version, identity.digest].filter(
          (value): value is string => typeof value === "string" && value.length > 0,
        )
        if (comparable.length === 0) {
          pinStatus = "unknown"
          blocking(
            id,
            "version-unknown",
            `no comparable version or digest metadata was supplied for pinned skill "${id}"`,
          )
        } else if (comparable.includes(pinExpected)) {
          pinStatus = "verified"
        } else {
          pinStatus = "mismatch"
          blocking(
            id,
            "version-mismatch",
            `pin "${pinExpected}" for skill "${id}" does not match supplied identity metadata`,
          )
        }
      }
    }

    const hostTargets: SkillHostTarget[] = []
    let plannedInstall = false

    if (meta) {
      for (const definition of supportedDefs) {
        const target = `${definition.root}/${id}`
        const observation: TargetObservation = facts.observed.targets[target] ?? { kind: "missing" }
        const matched = observationMatches(observation, id)
        let hostInstalled = matched
        let hostDiscoverable = matched
        let action: PlanAction = "skip"
        let reason = "no operation planned"

        if (observation.kind === "unknown") {
          action = "conflict"
          reason = `target state unknown (${observation.reason}); never assume presence or absence`
          blocking(id, "target-unknown", `target ${target} state is unknown: ${observation.reason}`)
          hostInstalled = false
          hostDiscoverable = false
        } else if (selectionConflict) {
          action = "conflict"
          reason = "conflicting selection: enabled and disabled"
        } else if (visibility === "disabled") {
          action = "skip"
          reason = isRequired
            ? "disabled by profile; required gate remains enforced but not planned"
            : "disabled by profile; not planned"
          if (matched) {
            warning(
              id,
              "disabled-still-discoverable",
              `disabled skill "${id}" is still present at ${target}; existing install may remain discoverable by ${definition.label}`,
            )
          }
        } else if (isManual) {
          action = "skip"
          reason = "manual: user-managed skill; no operation planned"
        } else if (isEnabled || isRequired) {
          if (observation.kind === "missing") {
            if (meta.path === null) {
              action = "conflict"
              reason = "skill source path unknown; cannot plan a link"
              hostDiscoverable = false
            } else {
              action = "create-link"
              reason = "target missing; link planned"
              plannedInstall = true
              hostInstalled = false
              hostDiscoverable = true
            }
          } else if (observation.kind === "symlink") {
            const sameSkill = observation.skillId === id
            if (sameSkill && !observation.dangling) {
              action = "skip"
              reason = observation.managed
                ? "managed symlink already present"
                : "unmanaged symlink already points to source; preserved"
              hostInstalled = true
              hostDiscoverable = true
            } else if (sameSkill && observation.dangling) {
              if (observation.managed) {
                action = "replace-managed"
                reason = "managed symlink is dangling; replacement planned"
                plannedInstall = true
                hostInstalled = false
                hostDiscoverable = true
              } else {
                action = "conflict"
                reason = "unmanaged dangling symlink preserved"
                blocking(id, "target-conflict", `${target} holds an unmanaged dangling symlink; preserved`)
                hostInstalled = false
                hostDiscoverable = false
              }
            } else if (observation.managed) {
              action = "replace-managed"
              reason = "managed symlink points elsewhere; replacement planned"
              plannedInstall = true
              hostInstalled = false
              hostDiscoverable = true
            } else {
              action = "conflict"
              reason = `unmanaged symlink preserved${observation.skillId ? ` (points to ${observation.skillId})` : ""}`
              blocking(id, "target-conflict", `${target} holds an unmanaged symlink; preserved`)
              hostInstalled = false
              hostDiscoverable = false
            }
          } else if (observation.kind === "directory") {
            if (observation.skillId === id) {
              action = "preserve"
              reason = "existing skill directory preserved (unmanaged)"
              hostInstalled = true
              hostDiscoverable = true
            } else {
              action = "conflict"
              reason = "existing unmanaged directory occupies target; preserved"
              blocking(id, "target-conflict", `${target} is occupied by an unmanaged directory; preserved`)
              hostInstalled = false
              hostDiscoverable = false
            }
          } else if (observation.kind === "file") {
            action = "conflict"
            reason = "unmanaged file occupies target; preserved"
            blocking(id, "target-conflict", `${target} is occupied by an unmanaged file; preserved`)
            hostInstalled = false
            hostDiscoverable = false
          }
        } else {
          action = "skip"
          reason = "not selected in profile"
        }

        if (action === "conflict" && observation.kind !== "unknown" && !selectionConflict) {
          shadows.push({
            kind: "shadow",
            skillId: id,
            host: definition.host,
            path: target,
            precedenceHost: null,
            shadowedBy: null,
            reason: reason,
          })
        }

        hostTargets.push({
          host: definition.host,
          root: definition.root,
          target,
          installed: hostInstalled,
          discoverable: hostDiscoverable,
          action,
          reason,
        })
        operations.push({
          action,
          host: definition.host,
          skillId: id,
          target,
          source: meta.path,
          reason,
        })
      }
    }

    internals.push({
      id,
      meta,
      visibility,
      enabled,
      disabledRaw: isDisabled,
      manual: isManual,
      required: isRequired,
      gates,
      pinExpected,
      pinStatus,
      dependencies,
      installed: hostTargets.some((target) => target.installed),
      discoverable: hostTargets.some((target) => target.discoverable),
      plannedInstall,
      hostTargets,
    })
  }

  const internalMap = new Map(internals.map((item) => [item.id, item]))
  const readyMemo = new Map<string, boolean>()
  const dependencyDiag = new Set<string>()
  const cycleDiag = new Set<string>()

  const observedInstalled = (id: string): boolean => {
    for (const definition of supportedDefs) {
      const target = `${definition.root}/${id}`
      const observation = facts.observed.targets[target] ?? { kind: "missing" }
      if (observationMatches(observation, id)) return true
    }
    return false
  }

  const visibilityFor = (item: InternalSkill): "active" | null => {
    if (item.visibility === "disabled") {
      return item.required ? "active" : null
    }
    if (item.visibility === "none") {
      return item.required ? "active" : null
    }
    return "active"
  }

  const computeReady = (id: string, stack: string[]): boolean => {
    const memo = readyMemo.get(id)
    if (memo !== undefined) return memo
    const item = internalMap.get(id)
    if (!item) return false
    if (stack.includes(id)) {
      if (!cycleDiag.has(id)) {
        cycleDiag.add(id)
        blocking(id, "dependency-cycle", `dependency cycle reaches skill "${id}"`)
      }
      return false
    }

    let ready = false
    if (item.meta && supportedDefs.length > 0 && !blockingIds.has(id)) {
      let dependenciesOk = true
      for (const dep of item.dependencies) {
        if (!skillMap.has(dep)) {
          dependenciesOk = false
          break
        }
        const depItem = internalMap.get(dep)
        let depReady = false
        if (depItem) {
          depReady = computeReady(dep, [...stack, id])
        } else {
          depReady = observedInstalled(dep)
        }
        if (!depReady) {
          dependenciesOk = false
          const key = `${id}->${dep}`
          if (!dependencyDiag.has(key)) {
            dependencyDiag.add(key)
            blocking(id, "dependency-not-ready", `skill "${id}" dependency "${dep}" is not selected or ready`)
          }
          break
        }
      }

      if (dependenciesOk && !blockingIds.has(id)) {
        if (visibilityFor(item) === null) {
          ready = false
        } else if (item.visibility === "disabled" && item.required) {
          ready = false
        } else if (item.visibility === "manual") {
          ready = item.installed
        } else {
          ready = item.installed || item.plannedInstall
        }
      }
    }
    readyMemo.set(id, ready)
    return ready
  }

  const computeReadyFor = (id: string, stack: string[]): boolean => {
    const item = internalMap.get(id)
    if (!item) return false
    if (item.visibility === "disabled" && item.required) return false
    if (item.visibility === "disabled") return false
    return computeReady(id, stack)
  }

  const requiredReports: RequiredReport[] = requiredEntries.map((entry) => {
    const item = internalMap.get(entry.skill)
    let status: RequiredReport["status"] = "missing"
    let reason = "no install operation planned"
    if (!item || !item.meta) {
      status = "blocked"
      reason = "unknown skill"
    } else if (item.visibility === "disabled") {
      status = "blocked"
      reason = "disabled by profile; requirement remains enforced"
    } else if (blockingIds.has(entry.skill)) {
      status = "blocked"
      reason = "skill has blocking findings"
    } else if (item.installed) {
      status = "satisfied"
      reason = "installed at a selected host target"
    } else if (item.manual) {
      status = "missing"
      reason = "manual skill not installed"
    } else if (item.plannedInstall) {
      status = "planned"
      reason = "install operation planned"
    }
    return {
      skill: entry.skill,
      gate: entry.gate,
      required: true,
      enforced: true,
      visibility: item?.visibility ?? "none",
      status,
      reason,
    }
  })

  const skillResolutions: SkillResolution[] = internals.map((item) => ({
    id: item.id,
    installed: item.installed,
    enabled: item.enabled,
    discoverable: item.discoverable,
    ready: computeReadyFor(item.id, []),
    required: item.required,
    enforced: item.required,
    visibility: item.visibility,
    requiredGates: item.gates,
    pin: { expected: item.pinExpected, status: item.pinStatus },
    dependencies: item.dependencies,
    hosts: item.hostTargets,
  }))

  // Cross-host duplicate precedence across all native project roots observed.
  for (const item of internals) {
    if (!item.meta) continue
    const hits: { definition: HostDefinition; path: string }[] = []
    for (const definition of HOST_DEFINITIONS) {
      const path = `${definition.root}/${item.id}`
      const observation = facts.observed.targets[path] ?? { kind: "missing" }
      if (observationMatches(observation, item.id)) {
        hits.push({ definition, path })
      }
    }
    if (hits.length < 2) continue
    hits.sort((a, b) => a.definition.priority - b.definition.priority)
    const primary = hits[0]
    if (!primary) continue
    for (const hit of hits.slice(1)) {
      shadows.push({
        kind: "duplicate",
        skillId: item.id,
        host: hit.definition.host,
        path: hit.path,
        precedenceHost: primary.definition.host,
        shadowedBy: primary.path,
        reason: `duplicate across host roots; ${primary.definition.label} takes precedence over ${hit.definition.label}`,
      })
    }
  }

  const priorityOf = new Map<string, number>(
    HOST_DEFINITIONS.map((definition) => [definition.host, definition.priority]),
  )
  operations.sort((a, b) => {
    const host = (priorityOf.get(a.host) ?? 99) - (priorityOf.get(b.host) ?? 99)
    if (host !== 0) return host
    const skill = a.skillId.localeCompare(b.skillId)
    if (skill !== 0) return skill
    return a.target.localeCompare(b.target)
  })
  shadows.sort((a, b) => {
    const kind = a.kind.localeCompare(b.kind)
    if (kind !== 0) return kind
    const skill = a.skillId.localeCompare(b.skillId)
    if (skill !== 0) return skill
    const host = (priorityOf.get(a.host) ?? 99) - (priorityOf.get(b.host) ?? 99)
    if (host !== 0) return host
    return a.path.localeCompare(b.path)
  })

  const summary: PlanSummary = {
    createLink: 0,
    replaceManaged: 0,
    skip: 0,
    preserve: 0,
    conflict: 0,
  }
  for (const operation of operations) {
    if (operation.action === "create-link") summary.createLink += 1
    else if (operation.action === "replace-managed") summary.replaceManaged += 1
    else if (operation.action === "skip") summary.skip += 1
    else if (operation.action === "preserve") summary.preserve += 1
    else summary.conflict += 1
  }
  const plan: Plan = { operations, summary }

  const sortedDiagnostics = sortDiagnostics(diagnostics)
  const hasError = sortedDiagnostics.some((diagnostic) => diagnostic.severity === "error")
  const isBlocking = hasError || summary.conflict > 0
  const requiredSatisfied = requiredReports.every((report) => report.status === "satisfied")
  const activeSkills = skillResolutions.filter(
    (skill) => skill.visibility !== "disabled" && (skill.visibility !== "none" || skill.required),
  )
  const activeReady = activeSkills.every((skill) => skill.ready)
  const requiredUsable = requiredReports.every(
    (report) => report.status === "satisfied" || report.status === "planned",
  )
  const ready = !isBlocking && supportedDefs.length > 0 && activeReady && requiredUsable

  return finishResolution({
    version: 1,
    profile: { name: document.name, composed: merged.composed },
    hosts: hostResolutions,
    skills: skillResolutions,
    required: requiredReports,
    plan,
    shadows,
    diagnostics: sortedDiagnostics,
    readiness: {
      ready,
      blocking: isBlocking,
      requiredSatisfied,
    },
  })
}

// Pure in-memory application of a plan to an observation: used to demonstrate
// repeat-plan idempotence without touching the filesystem.
export function applyCapabilityPlan(observed: ObservedState, plan: Plan): ObservedState {
  const targets: Record<string, TargetObservation> = { ...observed.targets }
  for (const operation of plan.operations) {
    if (operation.action === "create-link" || operation.action === "replace-managed") {
      targets[operation.target] = {
        kind: "symlink",
        target: operation.source,
        skillId: operation.skillId,
        managed: true,
        dangling: false,
      }
    }
  }
  return { targets }
}
