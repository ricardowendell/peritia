// commands/evidence.ts — pure handler translating validated evidence options
// into the existing legacy invocation (SPEC-0209 / ADR-0011).
//
// The evidence family owns no wrapper option-syntax diagnostics: only the
// frozen help/error markers and verb argv forwarding are wrapper-owned. This
// handler is a thin, effect-free translation layer that returns the forward
// request with the original argv unchanged (prefixed with the verb for
// status/list/show/explain/pending/context/export/inspect-bundle). It never
// imports commander or performs shell, filesystem, process, network, model,
// trust or domain policy; effect classification lives in the registry.

import type { EvidenceVerbDefinition } from "../evidence-registry.ts"

export type EvidenceParsedOptions = {
  readonly project?: string
  readonly current?: string
  readonly run?: string
  readonly spec?: string
  readonly task?: string
  readonly obligation?: string
  readonly predicate?: string
  readonly limit?: string
  readonly maxBytes?: string
  readonly maxChars?: string
  readonly store?: string
  readonly output?: string
  readonly strict?: boolean
  readonly json?: boolean
}

export type EvidenceInvocation = {
  readonly verb: string
  readonly script: string
  readonly args: readonly string[]
  readonly options: EvidenceParsedOptions
}

export type EvidenceHandlerResult = {
  readonly kind: "forward"
} & EvidenceInvocation

/** Bound parsed option values to the typed shape without trust or coercion. */
export function parseEvidenceOptions(source: Record<string, unknown>): EvidenceParsedOptions {
  const options: {
    project?: string
    current?: string
    run?: string
    spec?: string
    task?: string
    obligation?: string
    predicate?: string
    limit?: string
    maxBytes?: string
    maxChars?: string
    store?: string
    output?: string
    strict?: boolean
    json?: boolean
  } = {}
  if (typeof source.project === "string") options.project = source.project
  if (typeof source.current === "string") options.current = source.current
  if (typeof source.run === "string") options.run = source.run
  if (typeof source.spec === "string") options.spec = source.spec
  if (typeof source.task === "string") options.task = source.task
  if (typeof source.obligation === "string") options.obligation = source.obligation
  if (typeof source.predicate === "string") options.predicate = source.predicate
  if (typeof source.limit === "string") options.limit = source.limit
  if (typeof source.maxBytes === "string") options.maxBytes = source.maxBytes
  if (typeof source.maxChars === "string") options.maxChars = source.maxChars
  if (typeof source.store === "string") options.store = source.store
  if (typeof source.output === "string") options.output = source.output
  if (source.strict === true) options.strict = true
  if (source.json === true) options.json = true
  return options
}

export function handleEvidenceCommand({
  verb,
  parsedOptions,
  originalArgs,
}: {
  readonly verb: EvidenceVerbDefinition
  readonly parsedOptions: EvidenceParsedOptions
  readonly originalArgs: readonly string[]
}): EvidenceHandlerResult {
  return {
    kind: "forward",
    verb: verb.name,
    script: verb.script,
    args: [...verb.argvPrefix, ...originalArgs],
    options: parsedOptions,
  }
}
