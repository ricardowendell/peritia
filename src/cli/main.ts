// main.ts — Commander wiring for the bounded CLI families: the
// `capability list|show|doctor` pilot (SPEC-0195 / ADR-0011) and the mixed
// `evidence run|audit|status|list|show|explain|pending|context|export|
// inspect-bundle` family (SPEC-0209/SPEC-0223 / ADR-0011 / ADR-0015).
//
// Each family uses Commander command/option definitions from its typed registry
// with exitOverride and captured configureOutput, so parsing never calls
// process.exit and never writes directly. The result is a pure outcome: frozen
// help text, a wrapper usage diagnostic, or a forward request for the existing
// legacy script. No filesystem, process, network, model or trust behavior is
// performed here; bin/peritia.mjs remains the thin effect shell.

import { Command, CommanderError } from "commander"
import {
  handleCapabilityCommand,
  parseCapabilityOptions,
  type CapabilityInvocation,
  type CapabilityParsedOptions,
} from "./commands/capabilities.ts"
import {
  handleEvidenceCommand,
  parseEvidenceOptions,
  type EvidenceInvocation,
} from "./commands/evidence.ts"
import {
  commanderErrorToUsageMessage,
  successOutput,
  usageErrorOutput,
  type WrapperOutput,
} from "./errors.ts"
import {
  EVIDENCE_HELP,
  EVIDENCE_MISSING_VERB_MESSAGE,
  EVIDENCE_VERBS,
  evidenceVerb,
  unknownEvidenceVerbMessage,
  type EvidenceVerbDefinition,
} from "./evidence-registry.ts"
import {
  argsRequestHelp,
  CAPABILITY_HELP,
  CAPABILITY_MISSING_VERB_MESSAGE,
  CAPABILITY_SWITCH_OPTIONS,
  CAPABILITY_VALUE_OPTIONS,
  CAPABILITY_VERBS,
  capabilityVerb,
  isHelpFlag,
  unknownCapabilityVerbMessage,
  type CapabilityVerbDefinition,
} from "./registry.ts"

export type CapabilityCliOutcome =
  | {
      readonly kind: "output"
      readonly output: WrapperOutput
    }
  | ({
      readonly kind: "forward"
    } & CapabilityInvocation)

export type EvidenceCliOutcome =
  | {
      readonly kind: "output"
      readonly output: WrapperOutput
    }
  | ({
      readonly kind: "forward"
    } & EvidenceInvocation)

class FrozenHelpCommand extends Command {
  private readonly frozenHelp: string

  constructor(name: string, frozenHelp: string) {
    super(name)
    this.frozenHelp = frozenHelp
    this.helpOption("-h, --help", "show help")
  }

  override helpInformation(): string {
    return this.frozenHelp
  }
}

function configureProgram(program: Command, sink: { stdout: string; stderr: string }): Command {
  return program
    .exitOverride()
    .configureOutput({
      writeOut: (text) => {
        sink.stdout += text
      },
      writeErr: (text) => {
        sink.stderr += text
      },
    })
}

function defineCapabilityVerb(program: Command, verb: CapabilityVerbDefinition): Command {
  const command = new FrozenHelpCommand(verb.name, verb.help)
  if (verb.positional !== null) command.argument(verb.positional)
  for (const option of CAPABILITY_VALUE_OPTIONS) {
    command.option(`${option.flag} <${option.valueName}>`)
  }
  for (const option of CAPABILITY_SWITCH_OPTIONS) {
    command.option(option.flag)
  }
  command.allowUnknownOption(true).allowExcessArguments(true)
  program.addCommand(command)
  return command
}

function defineEvidenceVerb(program: Command, verb: EvidenceVerbDefinition): Command {
  const command = new FrozenHelpCommand(verb.name, verb.help)
  if (verb.positional !== null) command.argument(verb.positional)
  for (const option of verb.options) {
    if (option.kind === "value") command.option(`${option.flag} <${option.valueName}>`)
    else command.option(option.flag)
  }
  command.allowUnknownOption(true).allowExcessArguments(true)
  program.addCommand(command)
  return command
}

type ProgramState = {
  readonly program: Command
  readonly commands: Map<string, Command>
}

function createCapabilityProgram(
  sink: { stdout: string; stderr: string },
): ProgramState {
  const program = configureProgram(new FrozenHelpCommand("capability", CAPABILITY_HELP), sink)
  program.allowUnknownOption(true).allowExcessArguments(true)
  const commands = new Map<string, Command>()
  for (const verb of CAPABILITY_VERBS) {
    const command = defineCapabilityVerb(program, verb)
    // Subcommands copy inherited output/exit settings on add; configure them
    // explicitly as well so parsing is independently effect-free.
    configureProgram(command, sink)
    commands.set(verb.name, command)
  }
  return { program, commands }
}

function createEvidenceProgram(
  sink: { stdout: string; stderr: string },
): ProgramState {
  const program = configureProgram(new FrozenHelpCommand("evidence", EVIDENCE_HELP), sink)
  program.allowUnknownOption(true).allowExcessArguments(true)
  const commands = new Map<string, Command>()
  for (const verb of EVIDENCE_VERBS) {
    const command = defineEvidenceVerb(program, verb)
    configureProgram(command, sink)
    commands.set(verb.name, command)
  }
  return { program, commands }
}

/**
 * Run the capability pilot over arguments after the `capability` noun.
 * Pure: returns output to print or a forward request; never exits or writes.
 */
export function runCapabilityCli(args: readonly string[]): CapabilityCliOutcome {
  const sink = { stdout: "", stderr: "" }
  const { program, commands } = createCapabilityProgram(sink)

  if (args.length === 0) {
    return { kind: "output", output: usageErrorOutput(CAPABILITY_MISSING_VERB_MESSAGE) }
  }
  const first = args[0]
  if (first !== undefined && isHelpFlag(first)) {
    return { kind: "output", output: successOutput(CAPABILITY_HELP) }
  }
  if (first === undefined) {
    return { kind: "output", output: usageErrorOutput(CAPABILITY_MISSING_VERB_MESSAGE) }
  }
  const verb = capabilityVerb(first)
  if (verb === undefined) {
    return { kind: "output", output: usageErrorOutput(unknownCapabilityVerbMessage(first)) }
  }
  const verbArgs = args.slice(1)
  if (argsRequestHelp(verbArgs)) {
    const command = commands.get(verb.name)
    const helpText = command?.helpInformation() ?? verb.help
    return { kind: "output", output: successOutput(helpText) }
  }

  try {
    program.parse([verb.name, ...verbArgs], { from: "user" })
  } catch (error) {
    if (error instanceof CommanderError) {
      if (verb.requiresSkillSelection) {
        const message = commanderErrorToUsageMessage(error)
        if (message !== null) {
          return { kind: "output", output: usageErrorOutput(message) }
        }
      }
      // list/doctor do no wrapper syntax validation: the legacy script owns
      // option syntax errors, so forward the unchanged argv below.
    } else {
      throw error
    }
  }

  const command = commands.get(verb.name)
  if (command === undefined) {
    return { kind: "output", output: usageErrorOutput(unknownCapabilityVerbMessage(verb.name)) }
  }
  const rawOptions: Record<string, unknown> = command.opts()
  const parsedOptions = parseCapabilityOptions(rawOptions)
  const handled = handleCapabilityCommand({ verb, parsedOptions, originalArgs: verbArgs })
  if (handled.kind === "usage-error") {
    return { kind: "output", output: usageErrorOutput(handled.message) }
  }
  return {
    kind: "forward",
    verb: handled.verb,
    script: handled.script,
    args: handled.args,
    options: handled.options satisfies CapabilityParsedOptions,
  }
}

/**
 * Run the evidence family over arguments after the `evidence` noun.
 * Pure: returns output to print or a forward request; never exits or writes.
 * Parsing is Commander-owned with exitOverride/captured output; the wrapper
 * owns only the frozen verb/help diagnostics and forwards the original argv
 * unchanged (legacy run/audit args unchanged; queries receive verb + args).
 */
export function runEvidenceCli(args: readonly string[]): EvidenceCliOutcome {
  const sink = { stdout: "", stderr: "" }
  const { program, commands } = createEvidenceProgram(sink)

  if (args.length === 0) {
    return { kind: "output", output: usageErrorOutput(EVIDENCE_MISSING_VERB_MESSAGE) }
  }
  const first = args[0]
  if (first !== undefined && isHelpFlag(first)) {
    return { kind: "output", output: successOutput(EVIDENCE_HELP) }
  }
  if (first === undefined) {
    return { kind: "output", output: usageErrorOutput(EVIDENCE_MISSING_VERB_MESSAGE) }
  }
  const verb = evidenceVerb(first)
  if (verb === undefined) {
    return { kind: "output", output: usageErrorOutput(unknownEvidenceVerbMessage(first)) }
  }
  const verbArgs = args.slice(1)
  if (argsRequestHelp(verbArgs)) {
    const command = commands.get(verb.name)
    const helpText = command?.helpInformation() ?? verb.help
    return { kind: "output", output: successOutput(helpText) }
  }

  try {
    program.parse([verb.name, ...verbArgs], { from: "user" })
  } catch (error) {
    if (!(error instanceof CommanderError)) {
      throw error
    }
    // The evidence wrapper owns no option-syntax diagnostics: the legacy
    // script owns option handling, so forward the unchanged argv below.
  }

  const command = commands.get(verb.name)
  if (command === undefined) {
    return { kind: "output", output: usageErrorOutput(unknownEvidenceVerbMessage(verb.name)) }
  }
  const rawOptions: Record<string, unknown> = command.opts()
  const parsedOptions = parseEvidenceOptions(rawOptions)
  const handled = handleEvidenceCommand({ verb, parsedOptions, originalArgs: verbArgs })
  return {
    kind: "forward",
    verb: handled.verb,
    script: handled.script,
    args: handled.args,
    options: handled.options,
  }
}
