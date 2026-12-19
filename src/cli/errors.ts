// errors.ts — typed wrapper-usage error mapping for the Commander pilot.
//
// Commander is configured with exitOverride/configureOutput so parsing never
// calls process.exit and never writes directly. This module maps Commander
// parse failures to the exact frozen wrapper diagnostic and exit-2 semantics
// (stderr-only "peritia: ..." plus the usage hint, empty stdout). It performs
// no I/O and owns no policy beyond that mapping.

import { CommanderError } from "commander"
import { optionValueMissingMessage } from "./registry.ts"

export const SUCCESS_EXIT_CODE = 0
export const USAGE_EXIT_CODE = 2

export const USAGE_HINT = "Try 'peritia --help' for usage."

export function formatWrapperError(message: string): string {
  return `peritia: ${message}\n${USAGE_HINT}\n`
}

export type WrapperOutput = {
  readonly exitCode: number
  readonly stdout: string
  readonly stderr: string
}

export function usageErrorOutput(message: string): WrapperOutput {
  return {
    exitCode: USAGE_EXIT_CODE,
    stdout: "",
    stderr: formatWrapperError(message),
  }
}

export function successOutput(stdout: string): WrapperOutput {
  return {
    exitCode: SUCCESS_EXIT_CODE,
    stdout,
    stderr: "",
  }
}

function optionFlagFromMessage(message: string): string | null {
  const match = message.match(/option '(--[^'\s]+)/)
  return match?.[1] ?? null
}

/**
 * Translate a Commander parsing error into the frozen wrapper usage message.
 * Returns null when the error is not a wrapper-owned option-syntax failure.
 */
export function commanderErrorToUsageMessage(error: unknown): string | null {
  if (!(error instanceof CommanderError)) return null
  if (error.code === "commander.optionMissingArgument") {
    const flag = optionFlagFromMessage(error.message)
    if (flag !== null) return optionValueMissingMessage(flag)
    return null
  }
  if (error.code === "commander.invalidArgument") {
    const flag = optionFlagFromMessage(error.message)
    if (flag !== null) return optionValueMissingMessage(flag)
    return null
  }
  return null
}
