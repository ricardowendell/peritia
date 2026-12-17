// model.ts — the declarative Capability profile (`.peritia/profile.json`) v1.
//
// Pure and deterministic: this module validates caller-supplied profile data
// into a normalized model and defines the caller-fact/observation shapes the
// resolver consumes. It performs no filesystem, process, git, network, clock,
// randomness or model access, and makes no authority decision.
//
// The profile is a selection/configuration of Engineering capability interfaces
// (glossary: **Capability profile**). It is distinct from bootstrap
// ProjectProfile, Service category, installed state and any authority to run or
// waive mandatory gates.

export const PROFILE_VERSION = 1
export const PROFILE_PATH = ".peritia/profile.json"

export const SUPPORTED_HOSTS = ["opencode", "copilot", "claude"] as const
export type SupportedHost = (typeof SUPPORTED_HOSTS)[number]

// Known hosts that this slice reports honestly as unsupported/unclaimed rather
// than silently accepting or planning.
export const UNSUPPORTED_HOSTS = ["codex", "pi"] as const

export type HostDefinition = {
  host: SupportedHost
  label: string
  root: string
  priority: number
}

// Explicit native project roots only, in priority order:
// OpenCode -> GitHub Copilot CLI -> Claude. No `.agents` cross-host coupling
// and no personal/global roots are planned targets.
export const HOST_DEFINITIONS: readonly HostDefinition[] = [
  { host: "opencode", label: "OpenCode", root: ".opencode/skills", priority: 1 },
  { host: "copilot", label: "GitHub Copilot CLI", root: ".github/skills", priority: 2 },
  { host: "claude", label: "Claude", root: ".claude/skills", priority: 3 },
]

export const DEFAULT_HOSTS: readonly SupportedHost[] = ["opencode"]

export function hostDefinition(host: SupportedHost): HostDefinition {
  const found = HOST_DEFINITIONS.find((definition) => definition.host === host)
  if (!found) throw new Error(`missing host definition for ${host}`)
  return found
}

export function supportedHostsInPriorityOrder(hosts: Iterable<SupportedHost>): HostDefinition[] {
  const wanted = new Set(hosts)
  return HOST_DEFINITIONS.filter((definition) => wanted.has(definition.host)).sort(
    (a, b) => a.priority - b.priority,
  )
}

export type DiagnosticSeverity = "error" | "warning" | "info"

export type Diagnostic = {
  code: string
  severity: DiagnosticSeverity
  message: string
  subject: string | null
}

export function sortDiagnostics(diagnostics: Diagnostic[]): Diagnostic[] {
  const severityRank: Record<DiagnosticSeverity, number> = { error: 0, warning: 1, info: 2 }
  return [...diagnostics].sort((a, b) => {
    const code = a.code.localeCompare(b.code)
    if (code !== 0) return code
    const subject = (a.subject ?? "").localeCompare(b.subject ?? "")
    if (subject !== 0) return subject
    const message = a.message.localeCompare(b.message)
    if (message !== 0) return message
    return severityRank[a.severity] - severityRank[b.severity]
  })
}

export type RequiredEntry = {
  skill: string
  gate: string | null
}

export type ProfileFragment = {
  name: string | null
  extends: string[]
  hosts: string[] | null
  enabled: string[]
  disabled: string[]
  manual: string[]
  required: RequiredEntry[]
  capabilities: string[]
  pins: Record<string, string>
}

export type ProfileDocument = ProfileFragment & {
  version: 1
  profiles: Record<string, ProfileFragment>
}

export type ProfileParseResult = {
  profile: ProfileDocument | null
  diagnostics: Diagnostic[]
}

export function emptyFragment(): ProfileFragment {
  return {
    name: null,
    extends: [],
    hosts: null,
    enabled: [],
    disabled: [],
    manual: [],
    required: [],
    capabilities: [],
    pins: {},
  }
}

const DOCUMENT_FIELDS = new Set([
  "version",
  "name",
  "extends",
  "hosts",
  "enabled",
  "disabled",
  "manual",
  "required",
  "capabilities",
  "pins",
  "profiles",
])

const FRAGMENT_FIELDS = new Set([
  "name",
  "extends",
  "hosts",
  "enabled",
  "disabled",
  "manual",
  "required",
  "capabilities",
  "pins",
])

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0
}

function parseStringList(
  value: unknown,
  field: string,
  add: (code: string, message: string, subject: string | null) => void,
  subjectPrefix: string,
): string[] {
  if (!Array.isArray(value)) {
    add("profile-malformed", `${field} must be an array of strings`, subjectPrefix || field)
    return []
  }
  const out: string[] = []
  for (const item of value) {
    if (!isNonEmptyString(item)) {
      add("profile-malformed", `${field} must contain non-empty strings`, subjectPrefix || field)
      return []
    }
    out.push(item.trim())
  }
  return [...new Set(out)].sort((a, b) => a.localeCompare(b))
}

function parseRequired(
  value: unknown,
  add: (code: string, message: string, subject: string | null) => void,
  subjectPrefix: string,
): RequiredEntry[] {
  if (!Array.isArray(value)) {
    add("profile-malformed", "required must be an array", subjectPrefix || "required")
    return []
  }
  const entries: RequiredEntry[] = []
  for (const item of value) {
    if (isNonEmptyString(item)) {
      entries.push({ skill: item.trim(), gate: null })
      continue
    }
    if (!isRecord(item)) {
      add("profile-malformed", "required entries must be a skill id or {skill, gate}", subjectPrefix || "required")
      return []
    }
    for (const key of Object.keys(item)) {
      if (key !== "skill" && key !== "gate") {
        add("profile-unknown-field", `unknown required entry field "${key}"`, key)
      }
    }
    if (!isNonEmptyString(item.skill)) {
      add("profile-malformed", "required entry needs a non-empty skill string", subjectPrefix || "required")
      return []
    }
    let gate: string | null = null
    if (item.gate !== undefined && item.gate !== null) {
      if (!isNonEmptyString(item.gate)) {
        add("profile-malformed", "required entry gate must be a non-empty string", subjectPrefix || "required")
        return []
      }
      gate = item.gate.trim()
    }
    entries.push({ skill: item.skill.trim(), gate })
  }
  const deduped = new Map<string, RequiredEntry>()
  for (const entry of entries) {
    deduped.set(`${entry.skill}\u0000${entry.gate ?? ""}`, entry)
  }
  return [...deduped.values()].sort((a, b) => {
    const skill = a.skill.localeCompare(b.skill)
    if (skill !== 0) return skill
    return (a.gate ?? "").localeCompare(b.gate ?? "")
  })
}

function parseFragment(
  input: Record<string, unknown>,
  allowedFields: Set<string>,
  add: (code: string, message: string, subject: string | null) => void,
  subjectPrefix: string,
): ProfileFragment {
  for (const key of Object.keys(input).sort()) {
    if (!allowedFields.has(key)) {
      add(
        "profile-unknown-field",
        `unknown profile field "${key}"${subjectPrefix ? ` in profiles.${subjectPrefix}` : ""}`,
        subjectPrefix ? `${subjectPrefix}.${key}` : key,
      )
    }
  }

  let name: string | null = null
  if (input.name !== undefined && input.name !== null) {
    if (!isNonEmptyString(input.name)) {
      add("profile-malformed", "name must be a non-empty string", subjectPrefix || "name")
    } else {
      name = input.name.trim()
    }
  }

  let extendsValues: string[] = []
  if (input.extends !== undefined) {
    if (isNonEmptyString(input.extends)) {
      extendsValues = [input.extends.trim()]
    } else {
      extendsValues = parseStringList(input.extends, "extends", add, subjectPrefix)
    }
  }

  let hosts: string[] | null = null
  if (input.hosts !== undefined) {
    if (!Array.isArray(input.hosts) || input.hosts.length === 0) {
      add("profile-malformed", "hosts must be a non-empty array of host names", subjectPrefix || "hosts")
    } else {
      const parsed = parseStringList(input.hosts, "hosts", add, subjectPrefix)
      hosts = parsed.length > 0 ? parsed : null
    }
  }

  const enabled =
    input.enabled === undefined ? [] : parseStringList(input.enabled, "enabled", add, subjectPrefix)
  const disabled =
    input.disabled === undefined ? [] : parseStringList(input.disabled, "disabled", add, subjectPrefix)
  const manual =
    input.manual === undefined ? [] : parseStringList(input.manual, "manual", add, subjectPrefix)
  const required =
    input.required === undefined ? [] : parseRequired(input.required, add, subjectPrefix)
  const capabilities =
    input.capabilities === undefined
      ? []
      : parseStringList(input.capabilities, "capabilities", add, subjectPrefix)

  const pins: Record<string, string> = {}
  if (input.pins !== undefined) {
    if (!isRecord(input.pins)) {
      add("profile-malformed", "pins must be an object of skill id to string", subjectPrefix || "pins")
    } else {
      for (const key of Object.keys(input.pins).sort()) {
        const value = input.pins[key]
        if (!isNonEmptyString(key) || !isNonEmptyString(value)) {
          add("profile-malformed", "pins must map non-empty skill ids to non-empty strings", key)
          continue
        }
        pins[key.trim()] = value.trim()
      }
    }
  }

  return {
    name,
    extends: extendsValues,
    hosts,
    enabled,
    disabled,
    manual,
    required,
    capabilities,
    pins,
  }
}

export function parseProfile(input: unknown): ProfileParseResult {
  const diagnostics: Diagnostic[] = []
  let fatal = false
  const add = (code: string, message: string, subject: string | null): void => {
    fatal = true
    diagnostics.push({ code, severity: "error", message, subject })
  }

  if (!isRecord(input)) {
    add("profile-malformed", "profile must be a JSON object", null)
    return { profile: null, diagnostics }
  }

  if (input.version !== PROFILE_VERSION) {
    diagnostics.push({
      code: "profile-version",
      severity: "error",
      message: `profile version must be ${PROFILE_VERSION}`,
      subject: "version",
    })
    // Version is a hard gate: collect no plan from an unknown schema.
    return { profile: null, diagnostics: sortDiagnostics(diagnostics) }
  }

  for (const key of Object.keys(input).sort()) {
    if (!DOCUMENT_FIELDS.has(key)) {
      diagnostics.push({
        code: "profile-unknown-field",
        severity: "error",
        message: `unknown profile field "${key}"`,
        subject: key,
      })
    }
  }
  if (diagnostics.length > 0) {
    return { profile: null, diagnostics: sortDiagnostics(diagnostics) }
  }

  const fragmentInput: Record<string, unknown> = {}
  for (const key of FRAGMENT_FIELDS) {
    if (input[key] !== undefined) fragmentInput[key] = input[key]
  }
  const fragment = parseFragment(fragmentInput, FRAGMENT_FIELDS, add, "")

  let profiles: Record<string, ProfileFragment> = {}
  if (input.profiles !== undefined) {
    if (!isRecord(input.profiles)) {
      add("profile-malformed", "profiles must be an object of named fragments", "profiles")
    } else {
      const parsed: Record<string, ProfileFragment> = {}
      for (const name of Object.keys(input.profiles).sort()) {
        if (!isNonEmptyString(name)) {
          add("profile-malformed", "profile names must be non-empty", "profiles")
          continue
        }
        const value = input.profiles[name]
        if (!isRecord(value)) {
          add("profile-malformed", `profiles.${name} must be an object`, name)
          continue
        }
        parsed[name] = parseFragment(value, FRAGMENT_FIELDS, add, name)
      }
      profiles = parsed
    }
  }

  if (fatal || diagnostics.length > 0) {
    return { profile: null, diagnostics: sortDiagnostics(diagnostics) }
  }

  return {
    profile: {
      ...fragment,
      version: PROFILE_VERSION,
      profiles,
    },
    diagnostics: [],
  }
}

// --- caller-supplied resolver facts ---------------------------------------

export type SkillMetadata = {
  id: string
  // Source directory (or repo-relative skill path) the entry point observed.
  // null means the skill is indexed but no source directory was observed.
  path: string | null
  version: string | null
  digest: string | null
  dependencies: string[]
}

export type SkillIdentity = {
  version: string | null
  digest: string | null
}

export type TargetObservation =
  | { kind: "missing" }
  | {
      kind: "symlink"
      target: string | null
      skillId: string | null
      managed: boolean
      dangling: boolean
    }
  | { kind: "directory"; skillId: string | null; unmanaged: boolean }
  | { kind: "file"; unmanaged: boolean }
  | { kind: "unknown"; reason: string }

export type ObservedState = {
  targets: Record<string, TargetObservation>
}
