// registry.ts — single typed definition of the Commander pilot command family.
//
// Only the representative read-only `capability list|show|doctor` family is
// defined here (SPEC-0195 / ADR-0011). The definitions own the verb names,
// option arity, frozen help/usage text, forwarding target and effect class;
// bin/peritia.mjs and the other command families keep their existing static
// dispatch. No filesystem, process, network, model or authority policy lives in
// this module.

export const CAPABILITY_DISCOVERY_SCRIPT = "scripts/capability-discovery.mjs"

export const HELP_FLAGS = ["--help", "-h"] as const

export const CAPABILITY_MISSING_VERB_MESSAGE = "capability needs a verb: list, show or doctor"

export type CapabilityValueOption = {
  readonly flag: string
  readonly valueName: string
}

export type CapabilitySwitchOption = {
  readonly flag: string
}

export const CAPABILITY_VALUE_OPTIONS: readonly CapabilityValueOption[] = [
  { flag: "--project", valueName: "dir" },
  { flag: "--host", valueName: "list" },
  { flag: "--skill", valueName: "id" },
  { flag: "--skills", valueName: "dir" },
  { flag: "--skills-index", valueName: "path" },
]

export const CAPABILITY_SWITCH_OPTIONS: readonly CapabilitySwitchOption[] = [
  { flag: "--json" },
]

const HELP_FLAG_SET = new Set<string>(HELP_FLAGS)

export const CAPABILITY_HELP = `Usage: peritia capability <verb> [options]

Verbs:
  list [options]       read-only inventory of indexed and observed skills
  show <id> [options]  read-only detail for one skill
  doctor [options]     read-only host, overlap, conflict and readiness findings

Run 'peritia capability <verb> --help' for options. All three forward to
scripts/capability-discovery.mjs unchanged: read-only native project/global root
discovery (priority OpenCode -> GitHub Copilot CLI -> Claude) with no writes,
apply, installer, shell, model, network or global mutation. Other capability
verbs exit 2 without a child.
`

export const CAPABILITY_LIST_HELP = `Usage: peritia capability list [options]

Forwarded to scripts/capability-discovery.mjs unchanged. Read-only inventory of
indexed skills and observed project/global native roots. Options: --project
<dir>, --host <list>, --skill <id>, --skills <dir>, --skills-index <path>,
--json. Exit 0 no errors, 1 findings/conflicts/unsupported hosts, 2 usage/read/
parse error. Reports paths/source, installed/discoverable, managed/unmanaged
ownership, shadows/duplicates/cross-host overlaps, host availability/version/
unsupported and readiness/recovery; unknown telemetry stays unknown. Never
writes, applies, installs or mutates global roots.
`

export const CAPABILITY_SHOW_HELP = `Usage: peritia capability show <id> [options]
       peritia capability show --skill <id> [options]

Forwarded to scripts/capability-discovery.mjs unchanged. Read-only detail for
one skill: occurrences, resolved path/source, ownership, shadows/duplicates,
prerequisites, readiness and recovery. Options: --project <dir>, --host <list>,
--skill <id>, --skills <dir>, --skills-index <path>, --json. A missing skill is
a finding (exit 1); unknown telemetry is never reported as ready. Never writes,
applies, installs or mutates global roots.
`

export const CAPABILITY_DOCTOR_HELP = `Usage: peritia capability doctor [options]

Forwarded to scripts/capability-discovery.mjs unchanged. Read-only host, root,
overlap, conflict, prerequisite and readiness findings with actionable recovery
text. Options: --project <dir>, --host <list>, --skill <id>, --skills <dir>,
--skills-index <path>, --json. Exit 0 no errors, 1 findings/conflicts/unsupported
hosts, 2 usage/read/parse error. Never writes, applies, installs, removes,
calls a model/network or mutates global roots.
`

export type CapabilityVerbName = "list" | "show" | "doctor"

export type CapabilityVerbDefinition = {
  readonly name: CapabilityVerbName
  readonly description: string
  readonly positional: string | null
  readonly help: string
  readonly requiresSkillSelection: boolean
  readonly script: string
  readonly effect: "forward-read-only"
}

export const CAPABILITY_VERBS: readonly CapabilityVerbDefinition[] = [
  {
    name: "list",
    description: "read-only inventory of indexed and observed skills",
    positional: null,
    help: CAPABILITY_LIST_HELP,
    requiresSkillSelection: false,
    script: CAPABILITY_DISCOVERY_SCRIPT,
    effect: "forward-read-only",
  },
  {
    name: "show",
    description: "read-only detail for one skill",
    positional: "[id]",
    help: CAPABILITY_SHOW_HELP,
    requiresSkillSelection: true,
    script: CAPABILITY_DISCOVERY_SCRIPT,
    effect: "forward-read-only",
  },
  {
    name: "doctor",
    description: "read-only host, overlap, conflict and readiness findings",
    positional: null,
    help: CAPABILITY_DOCTOR_HELP,
    requiresSkillSelection: false,
    script: CAPABILITY_DISCOVERY_SCRIPT,
    effect: "forward-read-only",
  },
]

const VERBS_BY_NAME = new Map<string, CapabilityVerbDefinition>(
  CAPABILITY_VERBS.map((verb) => [verb.name, verb]),
)

export function capabilityVerb(name: string): CapabilityVerbDefinition | undefined {
  return VERBS_BY_NAME.get(name)
}

export function isHelpFlag(value: string): boolean {
  return HELP_FLAG_SET.has(value)
}

export function argsRequestHelp(args: readonly string[]): boolean {
  return args.some((arg) => isHelpFlag(arg))
}

export function unknownCapabilityVerbMessage(verb: string): string {
  return `unknown capability verb '${verb}' (CLI4 read-only supports list, show and doctor only)`
}

export function optionValueMissingMessage(flag: string): string {
  return flag === "--skill" ? "--skill requires a skill id" : `${flag} requires a value`
}
