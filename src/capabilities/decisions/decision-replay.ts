// decision-replay.ts — the fake, offline replay adapter for the frozen decision
// contract (SPEC-0111, extracted by SPEC-0236).
//
// Strict Node 24 native erasable TypeScript. This module is pure: no
// filesystem, process, git, network, clock, randomness, model or new dependency
// access. It imports only the typed decision contract owner in one direction
// (`decision-replay.ts` -> `decision-contract.ts`). The legacy
// `scripts/lib/decision-replay.mjs` path stays a thin compatibility re-export
// preserving every export name, value and observable behavior.
//
// The adapter is disabled by default. A caller must opt in with
// `{ enabled: true }`; without it every payload is refused, so importing this
// module cannot make a decision on its own.

import {
  CONTRACT_VERSION,
  validateAnswer,
  type DecisionAnswer,
  type DecisionContractError,
} from "./decision-contract.ts"

/** The adapter is off unless a caller explicitly enables it. */
export const REPLAY_ENABLED = false

/** The largest recorded payload the adapter will read, in bytes of JSON. */
export const DEFAULT_MAX_PAYLOAD_BYTES = 2048

/** One first attempt plus at most one budgeted retry. */
export const MAX_ATTEMPTS = 2

/** Provider-side failure shapes a recorded payload may carry. */
export type TransportReason = "rate_limited" | "timeout" | "unavailable" | "cancelled"
export const TRANSPORT_REASONS: ReadonlyArray<TransportReason> = Object.freeze([
  "rate_limited",
  "timeout",
  "unavailable",
  "cancelled",
])

/** Only a transient failure may spend the retry budget; a cancellation may not. */
const RETRYABLE = new Set<TransportReason>(["rate_limited", "timeout", "unavailable"])

export type ReplayRulesProvenance = Readonly<{
  source: "model"
  arm: "recorded-replay"
  version: string
}>

/** The provenance a replayed provider answer carries in the contract record. */
export const REPLAY_PROVENANCE: ReplayRulesProvenance = Object.freeze({
  source: "model",
  arm: "recorded-replay",
  version: CONTRACT_VERSION,
})

export type ReplayPayload = {
  id?: unknown
  caseId?: unknown
  questionDigest?: unknown
  contextDigest?: unknown
  body?: unknown
  retryBody?: unknown
  [field: string]: unknown
}

export type ReplayBody = {
  selected?: unknown
  abstained?: unknown
  abstainReason?: unknown
  rationale?: unknown
  scores?: unknown
  text?: unknown
  error?: unknown
  timeout?: unknown
  cancelled?: unknown
  unavailable?: unknown
  [field: string]: unknown
}

export type ReplayAnswer = {
  contractVersion: string
  caseId: unknown
  questionDigest: unknown
  contextDigest: unknown
  selected: unknown[]
  abstained: boolean
  abstainReason: unknown
  rationale: unknown
  provenance: ReplayRulesProvenance
  scores?: unknown
  text?: unknown
}

export type ReplayOptions = {
  enabled?: boolean | undefined
  maxPayloadBytes?: number | undefined
  maxAttempts?: number | undefined
}

export type ReplayOutcomeKind = "validated" | "abstained" | "error"

export type ReplayRetry = {
  attempt: number
  reason: TransportReason
}

export type ReplayError = {
  code: string
  field: string | null
  message: string
}

export type ReplayOutcome = {
  payload: unknown
  outcome: ReplayOutcomeKind
  answer: DecisionAnswer | null
  reason: string | null
  error: ReplayError | null
  errors: ReplayError[]
  provider: TransportReason | null
  data: unknown
  attempts: number
  fallbackUsed: boolean
  retry: ReplayRetry | null
}

type UnknownRecord = Record<string, unknown>

const hasProperties = (value: unknown): value is UnknownRecord =>
  value !== null && (typeof value === "object" || typeof value === "function")
const isObject = (value: unknown): value is UnknownRecord =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value)
const isArrayValue = (value: unknown): value is unknown[] => Array.isArray(value)

const payloadIdOf = (payload: unknown): unknown => {
  if (!hasProperties(payload)) return null
  return payload.id ?? null
}

function byteLength(value: unknown): number {
  return Buffer.byteLength(typeof value === "string" ? value : JSON.stringify(value), "utf8")
}

type ReplayErrorOptions = {
  code: string
  message: string
  field?: string | null | undefined
  errors?: ReplayError[] | null | undefined
  provider?: TransportReason | null | undefined
  attempts?: number | undefined
  fallbackUsed?: boolean | undefined
  retry?: ReplayRetry | null | undefined
  data?: unknown
}

function errorOutcome(payload: unknown, options: ReplayErrorOptions): ReplayOutcome {
  const {
    code,
    message,
    field = null,
    errors = null,
    provider = null,
    attempts = 1,
    fallbackUsed = false,
    retry = null,
    data = null,
  } = options
  return {
    payload: payloadIdOf(payload),
    outcome: "error",
    answer: null,
    reason: null,
    error: { code, field, message },
    errors: errors ?? [{ code, field, message }],
    provider,
    data,
    attempts,
    fallbackUsed,
    retry,
  }
}

/**
 * Name the provider failure a body records, if one exists. This is a
 * classification of the recorded envelope, not a decision: the same body is
 * never retried more than once and no branch ever selects a candidate.
 */
export function transportReason(body: unknown): TransportReason | null {
  if (!isObject(body)) return null
  const error = body.error
  const status =
    isObject(error) && typeof error.status === "number" && Number.isInteger(error.status)
      ? error.status
      : null
  const text = String(JSON.stringify(error ?? "")).toLowerCase()

  if (status === 429 || /rate[_-]?limit|too many requests|quota/.test(text)) return "rate_limited"
  if (body.cancelled === true || status === 499 || /cancell?ed/.test(text)) return "cancelled"
  if (body.timeout === true || status === 408 || status === 504 || /timed? ?out|timeout/.test(text)) {
    return "timeout"
  }
  if (
    body.unavailable === true ||
    (status !== null && status >= 500) ||
    /unavailable|overloaded|service unavailable/.test(text)
  ) {
    return "unavailable"
  }
  return null
}

/**
 * Build the contract's answer record from the recorded body. The adapter stamps
 * the contract version and its provenance; every other field is the provider's
 * claim, copied data so the frozen validator can accept or reject it. Free text
 * is copied to `text` and never parsed into a selection or a rationale.
 */
export function answerFrom(payload: ReplayPayload, body: ReplayBody): ReplayAnswer {
  const answer: ReplayAnswer = {
    contractVersion: CONTRACT_VERSION,
    caseId: payload.caseId,
    questionDigest: payload.questionDigest,
    contextDigest: payload.contextDigest,
    selected: isArrayValue(body.selected) ? body.selected : [],
    abstained: body.abstained === true,
    abstainReason: body.abstainReason === undefined ? null : body.abstainReason,
    rationale: body.rationale === undefined ? null : body.rationale,
    provenance: { ...REPLAY_PROVENANCE },
  }
  if (Object.prototype.hasOwnProperty.call(body, "scores")) answer.scores = body.scores
  if (Object.prototype.hasOwnProperty.call(body, "text")) answer.text = body.text
  return answer
}

type ReplayOutcomeOptions = {
  attempts: number
  fallbackUsed: boolean
  retry: ReplayRetry | null
  provider: TransportReason | null
}

function validate(
  payload: ReplayPayload,
  question: unknown,
  body: ReplayBody,
  { attempts, fallbackUsed, retry, provider }: ReplayOutcomeOptions,
): ReplayOutcome {
  const data = Object.prototype.hasOwnProperty.call(body, "text") ? { text: body.text } : null
  const result = validateAnswer(question, answerFrom(payload, body))
  if (result.ok) {
    return {
      payload: payloadIdOf(payload),
      outcome: result.answer.abstained ? "abstained" : "validated",
      answer: result.answer,
      reason: result.answer.abstained ? result.answer.abstainReason : null,
      error: null,
      errors: [],
      provider,
      data,
      attempts,
      fallbackUsed,
      retry,
    }
  }
  const first: DecisionContractError | ReplayError = result.errors[0] ?? {
    code: "schema_mismatch",
    field: "answer",
    message: "the validator returned no error detail",
  }
  return errorOutcome(payload, {
    code: first.code,
    field: first.field ?? null,
    message: first.message,
    errors: result.errors,
    provider,
    data,
    attempts,
    fallbackUsed,
    retry,
  })
}

/**
 * Replay one recorded payload through the frozen validator.
 *
 * Returns one named outcome — `validated`, `abstained` (with a frozen reason) or
 * `error` (with a SPEC-0111 code) — plus the attempt count, the fallback flag and
 * the retry record when the budget was spent. `attempts` is never greater than
 * `MAX_ATTEMPTS`, and a non-transient failure is never retried.
 */
export function replay(
  payload: unknown,
  question: unknown,
  options: ReplayOptions = {},
): ReplayOutcome {
  if (options.enabled !== true && !REPLAY_ENABLED) {
    return errorOutcome(payload, {
      code: "schema_mismatch",
      field: "enabled",
      message: "the replay adapter is disabled by default; pass { enabled: true }",
      attempts: 0,
    })
  }

  const rawMaxPayloadBytes = options.maxPayloadBytes
  const maxPayloadBytes =
    typeof rawMaxPayloadBytes === "number" && Number.isInteger(rawMaxPayloadBytes)
      ? rawMaxPayloadBytes
      : DEFAULT_MAX_PAYLOAD_BYTES
  const rawMaxAttempts = options.maxAttempts
  const budgetedAttempts =
    typeof rawMaxAttempts === "number" && Number.isInteger(rawMaxAttempts)
      ? Math.min(rawMaxAttempts, MAX_ATTEMPTS)
      : MAX_ATTEMPTS

  // A malformed recording arrives raw text or a marker with no body.
  if (typeof payload === "string") {
    return errorOutcome({ id: null }, {
      code: "schema_mismatch",
      field: "payload",
      message: "the payload is not valid JSON",
    })
  }
  if (!isObject(payload)) {
    return errorOutcome(null, {
      code: "schema_mismatch",
      field: "payload",
      message: "the payload must be a JSON object",
    })
  }
  const initialBody = payload.body
  if (!isObject(initialBody)) {
    return errorOutcome(payload, {
      code: "schema_mismatch",
      field: "body",
      message: "the payload has no answer body",
    })
  }

  const size = byteLength(payload)
  if (size > maxPayloadBytes) {
    return errorOutcome(payload, {
      code: "range_violation",
      field: "payload",
      message: `the payload is ${size} bytes, over the ${maxPayloadBytes}-byte limit`,
    })
  }

  const firstFailure = transportReason(initialBody)
  let attempts = 1
  let retry: ReplayRetry | null = null
  let body: ReplayBody = initialBody
  let provider: TransportReason | null = firstFailure

  if (firstFailure) {
    if (!RETRYABLE.has(firstFailure) || budgetedAttempts < 2) {
      return errorOutcome(payload, {
        code: "schema_mismatch",
        field: "body.error",
        message: `the provider reported ${firstFailure}`,
        provider: firstFailure,
        attempts,
      })
    }
    // Spend the single budgeted retry. A recorded retry body, when present, is
    // the second attempt; otherwise the same recording is replayed once.
    attempts = 2
    retry = { attempt: 2, reason: firstFailure }
    provider = firstFailure
    body = isObject(payload.retryBody) ? payload.retryBody : initialBody
    const secondFailure = transportReason(body)
    if (secondFailure) {
      return errorOutcome(payload, {
        code: "schema_mismatch",
        field: "body.error",
        message: `the provider reported ${secondFailure} after one retry`,
        provider: secondFailure,
        attempts,
        fallbackUsed: true,
        retry,
      })
    }
    provider = null
  }

  return validate(payload, question, body, {
    attempts,
    fallbackUsed: attempts === 2,
    retry,
    provider: provider ?? null,
  })
}
