// commands/capabilities.ts — pure handler translating validated capability
// options into the existing legacy capability-discovery invocation.
//
// The handler is a thin, effect-free validation/translation layer: it rejects
// only the wrapper-owned `capability show` skill-selection/option-syntax
// failures (preserving the frozen contract exactly), then returns the forward
// request with the original argv unchanged. It never imports or performs
// shell, filesystem, process, network, model, trust or domain policy.

import {
  CAPABILITY_SWITCH_OPTIONS,
  CAPABILITY_VALUE_OPTIONS,
  optionValueMissingMessage,
  type CapabilityVerbDefinition,
} from "../registry.ts"

export type CapabilityParsedOptions = {
  readonly project?: string
  readonly host?: string
  readonly skill?: string
  readonly skills?: string
  readonly skillsIndex?: string
  readonly json?: boolean
}

export type CapabilityInvocation = {
  readonly verb: string
  readonly script: string
  readonly args: readonly string[]
  readonly options: CapabilityParsedOptions
}

export type CapabilityHandlerResult =
  | ({
      readonly kind: "forward"
    } & CapabilityInvocation)
  | {
      readonly kind: "usage-error"
      readonly message: string
    }

const VALUE_OPTION_FLAGS = new Set<string>(
  CAPABILITY_VALUE_OPTIONS.map((option) => option.flag),
)
const SWITCH_OPTION_FLAGS = new Set<string>(
  CAPABILITY_SWITCH_OPTIONS.map((option) => option.flag),
)

/**
 * Validate the exact wrapper-owned syntax for `capability show`: help flags
 * are handled before this check; `--skill` and the shared value options require
 * a following value not starting with `--`; a positional skill id or `--skill`
 * is required; unknown option-like tokens stay forwarded to the legacy script.
 */
export function validateCapabilityShowSyntax(args: readonly string[]): string | null {
  let hasSkill = false
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i]
    if (arg === undefined) continue
    if (arg === "--skill") {
      const value = args[i + 1]
      if (value === undefined || value.startsWith("--")) {
        return optionValueMissingMessage("--skill")
      }
      hasSkill = true
      i += 1
      continue
    }
    if (VALUE_OPTION_FLAGS.has(arg)) {
      const value = args[i + 1]
      if (value === undefined || value.startsWith("--")) {
        return optionValueMissingMessage(arg)
      }
      i += 1
      continue
    }
    if (SWITCH_OPTION_FLAGS.has(arg)) continue
    if (arg.startsWith("-")) continue
    hasSkill = true
  }
  return hasSkill ? null : "capability show requires a skill id"
}

/** Bound parsed option values to the typed shape without trust or coercion. */
export function parseCapabilityOptions(source: Record<string, unknown>): CapabilityParsedOptions {
  const options: {
    project?: string
    host?: string
    skill?: string
    skills?: string
    skillsIndex?: string
    json?: boolean
  } = {}
  if (typeof source.skill === "string") options.skill = source.skill
  if (typeof source.project === "string") options.project = source.project
  if (typeof source.host === "string") options.host = source.host
  if (typeof source.skills === "string") options.skills = source.skills
  if (typeof source.skillsIndex === "string") options.skillsIndex = source.skillsIndex
  if (source.json === true) options.json = true
  return options
}

export function handleCapabilityCommand({
  verb,
  parsedOptions,
  originalArgs,
}: {
  readonly verb: CapabilityVerbDefinition
  readonly parsedOptions: CapabilityParsedOptions
  readonly originalArgs: readonly string[]
}): CapabilityHandlerResult {
  // `--skill=<id>` is not one of the wrapper's exact option tokens, so the
  // typed `parsedOptions.skill` alone cannot decide the wrapper-owned
  // skill-selection check; keep the frozen token semantics via validation.
  if (verb.requiresSkillSelection) {
    const error = validateCapabilityShowSyntax(originalArgs)
    if (error !== null) return { kind: "usage-error", message: error }
  }
  return {
    kind: "forward",
    verb: verb.name,
    script: verb.script,
    args: [verb.name, ...originalArgs],
    options: parsedOptions,
  }
}
