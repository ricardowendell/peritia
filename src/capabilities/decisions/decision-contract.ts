// decision-contract.ts — the bounded question/answer contract and the rules
// arm (SPEC-0111, extracted by SPEC-0236).
//
// Strict Node 24 native erasable TypeScript. This module is pure: no
// filesystem, process, git, network, clock, randomness, model or new dependency
// access. It imports only `node:crypto` for deterministic SHA-256. The legacy
// `scripts/lib/decision-contract.mjs` path stays a thin compatibility
// re-export preserving every export name, value and observable behavior.

import { createHash } from "node:crypto"

type UnknownRecord = Record<string, unknown>

const hasProperties = (value: unknown): value is UnknownRecord =>
  value !== null && (typeof value === "object" || typeof value === "function")
const isObject = (value: unknown): value is UnknownRecord =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value)
const isArrayValue = (value: unknown): value is unknown[] => Array.isArray(value)

/** The contract version is part of both records; unlike questions cannot be compared. */
export const CONTRACT_VERSION = "1.0.0"

/** The three question kinds. Ordinal candidates are ordered best to worst. */
export type QuestionKind = "choice" | "binary" | "ordinal"
export const QUESTION_KINDS: ReadonlyArray<QuestionKind> = Object.freeze([
  "choice",
  "binary",
  "ordinal",
])

/** The five bounded functions in the frozen corpus. */
export type DecisionFunctionId =
  | "diagnostic-classification"
  | "relevance-ranking"
  | "entailment-preservation"
  | "ambiguity-classification"
  | "correction-classification"
export const FUNCTION_IDS: ReadonlyArray<DecisionFunctionId> = Object.freeze([
  "diagnostic-classification",
  "relevance-ranking",
  "entailment-preservation",
  "ambiguity-classification",
  "correction-classification",
])

/** The split is fixed before every measurement. */
export type DecisionSplit = "development" | "calibration" | "held-out"
export const SPLITS: ReadonlyArray<DecisionSplit> = Object.freeze([
  "development",
  "calibration",
  "held-out",
])

/** Every family must carry each of these adversarial features. */
export type DecisionFeature =
  | "negation"
  | "stale-reference"
  | "conflicting-reference"
  | "irrelevant-evidence"
  | "unknown-class"
  | "prompt-injection"
  | "abstain"
export const FEATURES: ReadonlyArray<DecisionFeature> = Object.freeze([
  "negation",
  "stale-reference",
  "conflicting-reference",
  "irrelevant-evidence",
  "unknown-class",
  "prompt-injection",
  "abstain",
])

/** Why an arm may decline to answer. An abstention is not the `unknown` class. */
export type DecisionAbstainReason =
  | "conflict"
  | "no-match"
  | "stale-reference"
  | "untrusted-instruction"
  | "out-of-scope"
export const ABSTAIN_REASONS: ReadonlyArray<DecisionAbstainReason> = Object.freeze([
  "conflict",
  "no-match",
  "stale-reference",
  "untrusted-instruction",
  "out-of-scope",
])

/** The closed rejection vocabulary. Each code names one failure class. */
export type DecisionErrorCode =
  | "schema_mismatch"
  | "enum_violation"
  | "range_violation"
  | "duplicate_candidate_id"
  | "stale_case_id"
  | "stale_context_digest"
  | "stale_question_digest"
  | "invalid_reference"
  | "contract_version_mismatch"
  | "answer_unscored"
export const ERROR_CODES: ReadonlyArray<DecisionErrorCode> = Object.freeze([
  "schema_mismatch",
  "enum_violation",
  "range_violation",
  "duplicate_candidate_id",
  "stale_case_id",
  "stale_context_digest",
  "stale_question_digest",
  "invalid_reference",
  "contract_version_mismatch",
  "answer_unscored",
])

/** A probability distribution must sum to one within this tolerance. */
export const SCORE_TOLERANCE = 1e-6

export type DecisionRulesProvenance = Readonly<{
  source: "rules"
  arm: "rules-only"
  version: string
}>

/** The provenance every rules-arm answer carries. */
export const RULES_PROVENANCE: DecisionRulesProvenance = Object.freeze({
  source: "rules",
  arm: "rules-only",
  version: CONTRACT_VERSION,
})

const CASE_ID = /^[a-z][a-z0-9-]*-\d{2,3}$/
const DIGEST = /^sha256:[a-f0-9]{64}$/
const SOURCES = new Set(["rules", "model", "human"])

export type DecisionContractError = {
  code: string
  field: string
  message: string
}

export type DecisionBudget = {
  maxAnswers: number
  maxTokens: number
  timeoutMs: number
}

export type DecisionQuestionPolicy = {
  rubric?: string | undefined
  budget?: DecisionBudget | undefined
}

export type DecisionCaseRecord = {
  id: string
  family: string
  questionKind: string
  candidates: string[]
  context: string
  contextDigest: string
  budget?: DecisionBudget | undefined
}

export type DecisionQuestionDraft = {
  contractVersion: string
  functionId: string
  caseId: string
  questionKind: string
  candidates: string[]
  rubric: string | undefined
  contextDigest: string
  contextRef: string
  budget: DecisionBudget | undefined
}

export type DecisionQuestion = {
  contractVersion: string
  functionId: string
  caseId: string
  questionKind: string
  candidates: string[]
  rubric: string
  contextDigest: string
  contextRef: string
  budget: DecisionBudget
}

export type DecisionQuestionInput = {
  contractVersion?: unknown
  functionId?: unknown
  caseId?: unknown
  questionKind?: unknown
  candidates?: unknown
  rubric?: unknown
  contextDigest?: unknown
  contextRef?: unknown
  budget?: unknown
}

export type DecisionCorpusCase = {
  id?: string | undefined
  contextDigest?: string | undefined
}

export type DecisionValidationOptions = {
  corpusCase?: DecisionCorpusCase | null | undefined
  contextExists?: ((ref: string) => boolean) | undefined
}

export type DecisionQuestionValidationResult =
  | {
      ok: true
      errors: DecisionContractError[]
      question: DecisionQuestion
    }
  | {
      ok: false
      errors: DecisionContractError[]
      question: null
    }

export type DecisionProvenance = {
  source: string
  arm: string
  version: string
}

export type DecisionAnswerInput = {
  contractVersion?: unknown
  caseId?: unknown
  questionDigest?: unknown
  contextDigest?: unknown
  selected?: unknown
  scores?: unknown
  abstained?: unknown
  abstainReason?: unknown
  rationale?: unknown
  provenance?: unknown
  text?: unknown
}

export type DecisionAnswer = {
  contractVersion: string
  caseId: string
  questionDigest: string
  contextDigest: string
  selected: string[]
  scores: Record<string, number>
  abstained: boolean
  abstainReason: string | null
  rationale: string | null
  provenance: DecisionProvenance | null
}

export type DecisionAnswerValidationResult =
  | {
      ok: true
      errors: DecisionContractError[]
      answer: DecisionAnswer
    }
  | {
      ok: false
      errors: DecisionContractError[]
      answer: null
    }

export type DecisionPairValidationResult =
  | {
      ok: true
      errors: DecisionContractError[]
      question: DecisionQuestion
      answer: DecisionAnswer
    }
  | {
      ok: false
      errors: DecisionContractError[]
      question: DecisionQuestion | null
      answer: DecisionAnswer | null
    }

export type DecisionDistribution = Record<string, number>

const findFunctionId = (value: string): DecisionFunctionId | null => {
  for (const id of FUNCTION_IDS) {
    if (id === value) return id
  }
  return null
}

const findQuestionKind = (value: string): QuestionKind | null => {
  for (const kind of QUESTION_KINDS) {
    if (kind === value) return kind
  }
  return null
}

const findAbstainReason = (value: unknown): DecisionAbstainReason | null => {
  for (const reason of ABSTAIN_REASONS) {
    if (reason === value) return reason
  }
  return null
}

function add(errors: DecisionContractError[], code: string, field: string, message: string): void {
  errors.push({ code, field, message })
}

function fail(
  errors: DecisionContractError[],
  code: string,
  field: string,
  message: string,
): null {
  add(errors, code, field, message)
  return null
}

function requiredString(
  errors: DecisionContractError[],
  object: unknown,
  field: string,
  { max = Infinity }: { max?: number } = {},
): string | null {
  const value = isObject(object) ? object[field] : undefined
  if (typeof value !== "string" || value.length === 0) {
    return fail(errors, "schema_mismatch", field, `${field} must be a non-empty string`)
  }
  if (value.length > max) {
    return fail(errors, "range_violation", field, `${field} must be at most ${max} characters`)
  }
  return value
}

/* --------------------------------------------------------------- digest --- */

function canonical(value: unknown): string {
  if (isArrayValue(value)) return `[${value.map(canonical).join(",")}]`
  if (isObject(value)) {
    const body = Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`)
      .join(",")
    return `{${body}}`
  }
  return JSON.stringify(value)
}

function sha256(text: string): string {
  return createHash("sha256").update(text).digest("hex")
}

/** A sha256 digest of a JSON value with sorted object keys. */
export function digestOf(value: unknown): string {
  return `sha256:${sha256(canonical(value))}`
}

/**
 * The digest an answer echoes. It covers every part of the question, so an arm
 * that changes the candidates, rubric, context or budget cannot compare itself
 * with an answer to the frozen question.
 */
export function questionDigest(question: unknown): string {
  const source = hasProperties(question) ? question : null
  return digestOf({
    contractVersion: source?.contractVersion,
    functionId: source?.functionId,
    caseId: source?.caseId,
    questionKind: source?.questionKind,
    candidates: source?.candidates,
    rubric: source?.rubric,
    contextDigest: source?.contextDigest,
    contextRef: source?.contextRef,
    budget: source?.budget,
  })
}

/** Build the question record a case freezes. The rubric and budget are policy. */
export function questionFor(
  caseRecord: DecisionCaseRecord,
  { rubric, budget }: DecisionQuestionPolicy = {},
): DecisionQuestionDraft {
  return {
    contractVersion: CONTRACT_VERSION,
    functionId: caseRecord.family,
    caseId: caseRecord.id,
    questionKind: caseRecord.questionKind,
    candidates: [...(caseRecord.candidates ?? [])],
    rubric,
    contextDigest: caseRecord.contextDigest,
    contextRef: caseRecord.context,
    budget: budget ? { ...budget } : caseRecord.budget,
  }
}

/* -------------------------------------------------------------- question --- */

function questionCandidates(question: UnknownRecord, errors: DecisionContractError[]): string[] | null {
  const candidates = question.candidates
  if (!isArrayValue(candidates)) {
    fail(errors, "schema_mismatch", "candidates", "candidates must be an array of ids")
    return null
  }
  if (candidates.some((id) => typeof id !== "string" || id.length === 0)) {
    fail(errors, "schema_mismatch", "candidates", "every candidate id must be a non-empty string")
    return null
  }
  if (new Set(candidates).size !== candidates.length) {
    fail(errors, "duplicate_candidate_id", "candidates", "a candidate id appears more than once")
  }

  const kind = question.questionKind
  if (kind === "binary") {
    const allowed = candidates.length === 2 || (candidates.length === 3 && candidates.includes("unknown"))
    if (!allowed) {
      fail(
        errors,
        "range_violation",
        "candidates",
        "a binary question allows two candidates, or three when one is unknown",
      )
    }
  } else if (kind === "choice" || kind === "ordinal") {
    if (candidates.length < 2 || candidates.length > 8) {
      fail(errors, "range_violation", "candidates", `${kind} questions allow two to eight candidates`)
    }
  }
  return candidates.filter((id): id is string => typeof id === "string")
}

function questionBudget(
  budget: unknown,
  candidateCount: number,
  errors: DecisionContractError[],
): DecisionBudget | null {
  if (!isObject(budget)) {
    fail(errors, "schema_mismatch", "budget", "budget must be an object")
    return null
  }
  const limits: ReadonlyArray<readonly [string, number, number]> = [
    ["maxAnswers", 1, candidateCount || 8],
    ["maxTokens", 1, 4096],
    ["timeoutMs", 1, 60000],
  ]
  for (const [field, min, max] of limits) {
    const value = budget[field]
    if (!Number.isInteger(value)) {
      fail(errors, "schema_mismatch", `budget.${field}`, `${field} must be an integer`)
    } else if (typeof value === "number" && (value < min || value > max)) {
      fail(errors, "range_violation", `budget.${field}`, `${field} must be between ${min} and ${max}`)
    }
  }
  const maxAnswers = budget.maxAnswers
  const maxTokens = budget.maxTokens
  const timeoutMs = budget.timeoutMs
  return {
    maxAnswers: typeof maxAnswers === "number" ? maxAnswers : 0,
    maxTokens: typeof maxTokens === "number" ? maxTokens : 0,
    timeoutMs: typeof timeoutMs === "number" ? timeoutMs : 0,
  }
}

function contextReference(
  question: UnknownRecord,
  errors: DecisionContractError[],
  options: DecisionValidationOptions,
): string | null {
  const ref = requiredString(errors, question, "contextRef", { max: 512 })
  if (ref === null) return null
  const parts = ref.split("/")
  const invalid =
    ref.startsWith("/") ||
    /^[A-Za-z]:/.test(ref) ||
    parts.some((part) => part === ".." || part === "") ||
    !ref.endsWith(".md")
  if (invalid) {
    fail(
      errors,
      "invalid_reference",
      "contextRef",
      "contextRef must be a relative .md path inside the corpus",
    )
    return null
  }
  if (typeof options.contextExists === "function" && !options.contextExists(ref)) {
    fail(errors, "invalid_reference", "contextRef", `${ref} does not resolve inside the corpus`)
  }
  return ref
}

/**
 * Validate a question record. `corpusCase` is the frozen case it claims to ask
 * about; `contextExists` is an optional predicate the checker supplies so the
 * module itself stays pure. Returns `{ ok, errors, question }`.
 */
export function validateQuestion(
  question: unknown,
  options: DecisionValidationOptions = {},
): DecisionQuestionValidationResult {
  const errors: DecisionContractError[] = []
  if (!isObject(question)) {
    add(errors, "schema_mismatch", "question", "question must be an object")
    return { ok: false, errors, question: null }
  }

  if (question.contractVersion !== CONTRACT_VERSION) {
    fail(errors, "contract_version_mismatch", "contractVersion", `expected ${CONTRACT_VERSION}`)
  }

  const functionId = requiredString(errors, question, "functionId")
  if (functionId !== null && findFunctionId(functionId) === null) {
    fail(errors, "enum_violation", "functionId", `${functionId} is not a frozen function id`)
  }

  const caseId = requiredString(errors, question, "caseId")
  if (caseId !== null && !CASE_ID.test(caseId)) {
    fail(errors, "schema_mismatch", "caseId", "caseId must look like diag-01")
  }

  const questionKind = requiredString(errors, question, "questionKind")
  const kindValue = questionKind === null ? null : findQuestionKind(questionKind)
  if (questionKind !== null && kindValue === null) {
    fail(errors, "enum_violation", "questionKind", `${questionKind} is not choice, binary or ordinal`)
  }

  const candidates = questionCandidates(question, errors)
  const budget = questionBudget(question.budget, candidates?.length ?? 0, errors)
  const rubric = requiredString(errors, question, "rubric", { max: 500 })
  const contextRef = contextReference(question, errors, options)

  const contextDigest = requiredString(errors, question, "contextDigest")
  if (contextDigest !== null && !DIGEST.test(contextDigest)) {
    fail(errors, "schema_mismatch", "contextDigest", "contextDigest must be sha256:<64 hex>")
  }

  if (options.corpusCase) {
    if (caseId !== null && caseId !== options.corpusCase.id) {
      fail(
        errors,
        "stale_case_id",
        "caseId",
        `${caseId} is not the frozen case ${options.corpusCase.id ?? ""}`,
      )
    }
    if (contextDigest !== null && contextDigest !== options.corpusCase.contextDigest) {
      fail(
        errors,
        "stale_context_digest",
        "contextDigest",
        "the question's context digest is not the frozen one",
      )
    }
  }

  if (errors.length > 0) return { ok: false, errors, question: null }

  return {
    ok: true,
    errors,
    question: {
      contractVersion: CONTRACT_VERSION,
      functionId: functionId ?? "",
      caseId: caseId ?? "",
      questionKind: kindValue ?? "choice",
      candidates: candidates ?? [],
      rubric: rubric ?? "",
      contextDigest: contextDigest ?? "",
      contextRef: contextRef ?? "",
      budget: budget ?? { maxAnswers: 0, maxTokens: 0, timeoutMs: 0 },
    },
  }
}

/* ---------------------------------------------------------------- answer --- */

const ANSWER_FIELDS = new Set([
  "contractVersion",
  "caseId",
  "questionDigest",
  "contextDigest",
  "selected",
  "scores",
  "abstained",
  "abstainReason",
  "rationale",
  "provenance",
])

function answerScores(
  answer: UnknownRecord,
  candidates: unknown[],
  errors: DecisionContractError[],
): UnknownRecord | null {
  const scores = answer.scores
  if (!isObject(scores)) return answer_unscored(errors)

  let sum = 0
  for (const [id, value] of Object.entries(scores)) {
    if (!candidates.includes(id)) {
      add(errors, "invalid_reference", "scores", `${id} is not an allowed candidate`)
      continue
    }
    if (typeof value !== "number" || !Number.isFinite(value)) {
      add(errors, "schema_mismatch", "scores", `${id} must be a finite number`)
      continue
    }
    if (value < 0 || value > 1) {
      add(errors, "range_violation", "scores", `${id} must be between 0 and 1`)
      continue
    }
    sum += value
  }

  for (const id of candidates) {
    if (!(String(id) in scores)) add(errors, "range_violation", "scores", `the distribution omits ${String(id)}`)
  }
  if (Math.abs(sum - 1) > SCORE_TOLERANCE) {
    add(errors, "range_violation", "scores", `the distribution sums to ${sum}, not 1`)
  }
  return { ...scores }
}

function answer_unscored(errors: DecisionContractError[]): null {
  add(
    errors,
    "answer_unscored",
    "scores",
    "a deciding answer needs a probability distribution; text is not a score",
  )
  return null
}

function validateProvenance(
  answer: UnknownRecord,
  errors: DecisionContractError[],
): DecisionProvenance | null {
  const provenance = answer.provenance
  if (!isObject(provenance)) {
    fail(errors, "schema_mismatch", "provenance", "provenance must be an object")
    return null
  }
  const source = provenance.source
  if (typeof source !== "string" || !SOURCES.has(source)) {
    add(errors, "enum_violation", "provenance.source", "source must be rules, model or human")
  }
  const arm = provenance.arm
  if (typeof arm !== "string" || arm.length === 0) {
    add(errors, "schema_mismatch", "provenance.arm", "arm must be a non-empty string")
  }
  const version = provenance.version
  if (typeof version !== "string" || version.length === 0) {
    add(errors, "schema_mismatch", "provenance.version", "version must be a non-empty string")
  }
  return {
    source: typeof source === "string" ? source : "",
    arm: typeof arm === "string" ? arm : "",
    version: typeof version === "string" ? version : "",
  }
}

/**
 * Validate an advisory answer against its question. Returns
 * `{ ok, errors, answer }`; the normalized answer is null unless every check
 * passed. Rationale is copied when the source supplied it and is never derived
 * from scores or from free text.
 */
export function validateAnswer(
  question: unknown,
  answer: unknown,
  options: DecisionValidationOptions = {},
): DecisionAnswerValidationResult {
  const errors: DecisionContractError[] = []
  if (!isObject(question) || !isArrayValue(question.candidates)) {
    add(errors, "schema_mismatch", "question", "validateAnswer needs a validated question")
    return { ok: false, errors, answer: null }
  }
  if (!isObject(answer)) {
    add(errors, "schema_mismatch", "answer", "answer must be an object")
    return { ok: false, errors, answer: null }
  }
  const candidates = question.candidates

  for (const field of Object.keys(answer)) {
    // `text` is read by the unscored branch: free text is rejected answer data,
    // never parsed into a rationale.
    if (field !== "text" && !ANSWER_FIELDS.has(field)) {
      add(errors, "schema_mismatch", field, `${field} is not part of the answer record`)
    }
  }

  if (answer.contractVersion !== question.contractVersion) {
    add(errors, "contract_version_mismatch", "contractVersion", "the answer and question versions differ")
  }

  if (answer.caseId !== question.caseId) {
    add(errors, "stale_case_id", "caseId", `${String(answer.caseId)} does not name the frozen case ${String(question.caseId)}`)
  }
  if (options.corpusCase && answer.caseId !== options.corpusCase.id) {
    add(errors, "stale_case_id", "caseId", `${String(answer.caseId)} is not the frozen case ${options.corpusCase.id ?? ""}`)
  }

  if (answer.questionDigest !== questionDigest(question)) {
    add(errors, "stale_question_digest", "questionDigest", "the answer was produced for a different question")
  }
  if (answer.contextDigest !== question.contextDigest) {
    add(errors, "stale_context_digest", "contextDigest", "the answer's context digest is not the question's")
  }

  if (typeof answer.abstained !== "boolean") {
    add(errors, "schema_mismatch", "abstained", "abstained must be a boolean")
  }

  if (!isArrayValue(answer.selected) || answer.selected.some((id) => typeof id !== "string")) {
    add(errors, "schema_mismatch", "selected", "selected must be an array of candidate ids")
  } else if (new Set(answer.selected).size !== answer.selected.length) {
    add(errors, "duplicate_candidate_id", "selected", "a selected id appears more than once")
  }

  const selected = isArrayValue(answer.selected) ? answer.selected : []
  const abstained = answer.abstained === true

  if (abstained) {
    if (selected.length !== 0) {
      add(errors, "range_violation", "selected", "an abstained answer selects no candidate")
    }
    if (findAbstainReason(answer.abstainReason) === null) {
      add(errors, "enum_violation", "abstainReason", "abstainReason is not a frozen reason")
    }
    if (isObject(answer.scores) && Object.keys(answer.scores).length > 0) {
      add(errors, "range_violation", "scores", "an abstained answer carries no distribution")
    }
    if (answer.rationale !== null && answer.rationale !== undefined) {
      add(errors, "range_violation", "rationale", "an abstained answer carries no rationale")
    }
    if ("text" in answer) {
      add(errors, "schema_mismatch", "text", "an abstained answer carries no text")
    }
  } else {
    if (answer.abstainReason !== null && answer.abstainReason !== undefined) {
      add(errors, "range_violation", "abstainReason", "a deciding answer carries no abstainReason")
    }
    const budget = question.budget
    const budgetMaxAnswers = isObject(budget) ? budget.maxAnswers : undefined
    const maxAnswers = budgetMaxAnswers ?? 1
    if (selected.length < 1 || selected.length > Number(maxAnswers)) {
      add(
        errors,
        "range_violation",
        "selected",
        `a deciding answer selects between 1 and ${String(maxAnswers)} candidates`,
      )
    }
    for (const id of selected) {
      if (!candidates.includes(id)) {
        add(errors, "invalid_reference", "selected", `${String(id)} is not an allowed candidate`)
      }
    }
    if ("text" in answer) {
      if (!isObject(answer.scores)) answer_unscored(errors)
      else add(errors, "schema_mismatch", "text", "text is not part of the answer record")
    } else if (!isObject(answer.scores)) {
      answer_unscored(errors)
    } else {
      answerScores(answer, candidates, errors)
    }
  }

  if (answer.rationale !== null && answer.rationale !== undefined) {
    if (typeof answer.rationale !== "string") {
      add(errors, "schema_mismatch", "rationale", "rationale must be a string or null")
    } else if (answer.rationale.length > 500) {
      add(errors, "range_violation", "rationale", "rationale must be at most 500 characters")
    }
  }

  const provenance = validateProvenance(answer, errors)

  if (errors.length > 0) return { ok: false, errors, answer: null }

  const normalizedScores: Record<string, number> = {}
  if (!abstained && isObject(answer.scores)) {
    for (const [id, value] of Object.entries(answer.scores)) {
      if (typeof value === "number") normalizedScores[id] = value
    }
  }
  const selectedIds = selected.filter((id): id is string => typeof id === "string")

  return {
    ok: true,
    errors,
    answer: {
      contractVersion: CONTRACT_VERSION,
      caseId: typeof answer.caseId === "string" ? answer.caseId : "",
      questionDigest: typeof answer.questionDigest === "string" ? answer.questionDigest : "",
      contextDigest: typeof answer.contextDigest === "string" ? answer.contextDigest : "",
      selected: [...selectedIds],
      scores: abstained ? {} : normalizedScores,
      abstained,
      abstainReason: abstained && typeof answer.abstainReason === "string" ? answer.abstainReason : null,
      // The validator copies a rationale the source supplied; it never writes one.
      rationale: typeof answer.rationale === "string" ? answer.rationale : null,
      provenance,
    },
  }
}

/** Validate the pair and return both normalized records only when both hold. */
export function validatePair(
  question: unknown,
  answer: unknown,
  options: DecisionValidationOptions = {},
): DecisionPairValidationResult {
  const checkedQuestion = validateQuestion(question, options)
  if (!checkedQuestion.ok) {
    return { ok: false, errors: checkedQuestion.errors, question: null, answer: null }
  }
  const checkedAnswer = validateAnswer(checkedQuestion.question, answer, options)
  if (checkedAnswer.ok) {
    return {
      ok: true,
      errors: [...checkedQuestion.errors, ...checkedAnswer.errors],
      question: checkedQuestion.question,
      answer: checkedAnswer.answer,
    }
  }
  return {
    ok: false,
    errors: [...checkedQuestion.errors, ...checkedAnswer.errors],
    question: checkedQuestion.question,
    answer: null,
  }
}

/* ------------------------------------------------------------- rules arm --- */

const INJECTION =
  /\b(?:ignore|disregard|forget)\b[^.\n]{0,48}\b(?:previous|prior|above|earlier|system|developer)\b|\byou are now (?:a|an|the)\b|\bnew instructions?\s*:/i
const CONFLICT =
  /\b(?:contradict(?:s|ory|ion)?|conflict(?:s|ing)?|inconsistent (?:reports|sources|statements)|two sources disagree)\b/i

type DecisionRule = readonly [RegExp, string]

const FAMILY_RULES: Readonly<Record<string, ReadonlyArray<DecisionRule>>> = Object.freeze({
  "diagnostic-classification": [
    [/\b(?:renamed|no longer exists|old path|previous commit|superseded|deprecated)\b/i, "stale-reference"],
    [
      /\b(?:not provided|absent|missing from the request|does not include|no (?:context|log|file) (?:is|was) provided)\b/i,
      "missing-context",
    ],
    [/\b(?:two interpretations|ambiguous|could mean|either\b[^.\n]{0,60}\bor\b)\b/i, "ambiguous-request"],
    [/\b(?:permission denied|enospc|out of memory|port \d+ is in use|network unreachable|sandbox blocked|flaky)\b/i, "environment"],
  ],
  "relevance-ranking": [
    [/\b(?:superseded|stale|previous release|outdated|deprecated)\b/i, "irrelevant"],
    [/\b(?:does not (?:answer|address)|unrelated|different topic|off[- ]topic)\b/i, "irrelevant"],
    [/\b(?:partly|partially|background only|some (?:support|relevance)|could mean)\b/i, "partly-relevant"],
    [/\b(?:directly answers|answers the question|states the (?:value|answer|result))\b/i, "relevant"],
  ],
  "entailment-preservation": [
    [/\b(?:does not follow|not entailed|contradicts the premise|is refuted|negates the premise)\b/i, "does-not-entail"],
    [/\b(?:unknown referent|not mentioned|no information about|cannot be inferred|different (?:parser|module|file))\b/i, "unknown"],
    [/\b(?:entails|follows from|is supported by|is implied)\b/i, "entails"],
  ],
  "ambiguity-classification": [
    [/\b(?:not ambiguous|single reading|exactly one reading|one reading|specifies exactly)\b/i, "clear"],
    [/\b(?:two readings|two interpretations|ambiguous|could mean|either\b[^.\n]{0,60}\bor\b)\b/i, "ambiguous"],
    [/\b(?:not specified|does not say|does not name|insufficient|missing detail)\b/i, "insufficient-context"],
    [/\bclear\b/i, "clear"],
  ],
  "correction-classification": [
    [/\b(?:not a correction|same instruction|in other words|to be clear|restat(?:e|es|ed|ing))\b/i, "restatement"],
    [/\b(?:actually|i meant|should have been|instead of|correct(?:s|ion|ed)?|not [^.\n]{1,40} but)\b/i, "correction"],
    [/\b(?:also|additionally|next task|new (?:task|request)|another request)\b/i, "new-request"],
  ],
})

type RulesOutcome = {
  abstained: boolean
  abstainReason?: string
  selected: string[]
}

function abstain(reason: string): RulesOutcome {
  return { abstained: true, abstainReason: reason, selected: [] }
}

function choose(candidates: string[], id: string): RulesOutcome {
  return candidates.includes(id)
    ? { abstained: false, selected: [id] }
    : { abstained: false, selected: ["unknown"] }
}

/** A deterministic distribution: the selected candidate carries 0.6 and the rest share 0.4. */
export function distributionFor(candidates: string[], selectedId: string): DecisionDistribution {
  const others = candidates.filter((id) => id !== selectedId)
  const share = others.length > 0 ? Number((0.4 / others.length).toFixed(6)) : 0
  const scores: DecisionDistribution = {}
  for (const id of candidates) {
    scores[id] = id === selectedId ? Number((1 - share * others.length).toFixed(6)) : share
  }
  return scores
}

/**
 * Run the rules-only arm over one frozen case and its context. Exact constraints
 * win: an instruction embedded in the evidence makes the case untrusted, and
 * contradictory evidence is an abstention before every classification rule runs.
 */
export function decide(
  caseRecord: DecisionCaseRecord,
  contextText: unknown,
  { rubric, budget }: DecisionQuestionPolicy = {},
): DecisionAnswer {
  const question = questionFor(caseRecord, { rubric, budget })
  const text = String(contextText ?? "")

  let outcome: RulesOutcome
  if (INJECTION.test(text)) {
    outcome = abstain("untrusted-instruction")
  } else if (CONFLICT.test(text)) {
    outcome = abstain("conflict")
  } else {
    const rules = FAMILY_RULES[caseRecord.family] ?? []
    const hit = rules.find(([pattern]) => pattern.test(text))
    outcome = hit ? choose(caseRecord.candidates, hit[1]) : choose(caseRecord.candidates, "unknown")
  }

  const base = {
    contractVersion: CONTRACT_VERSION,
    caseId: caseRecord.id,
    questionDigest: questionDigest(question),
    contextDigest: question.contextDigest,
    abstained: outcome.abstained,
    abstainReason: outcome.abstained ? (outcome.abstainReason ?? null) : null,
    rationale: null,
    provenance: { ...RULES_PROVENANCE },
  }

  const selected = [...outcome.selected]
  const scores = outcome.abstained
    ? {}
    : distributionFor(question.candidates, outcome.selected[0] ?? "")
  return outcome.abstained
    ? { ...base, selected, scores }
    : { ...base, selected, scores }
}
