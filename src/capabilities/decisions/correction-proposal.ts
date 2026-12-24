// correction-proposal.ts — the correction proposal contract and the rules
// arm (SPEC-0112, extracted by SPEC-0236).
//
// Strict Node 24 native erasable TypeScript. This module is pure: no
// filesystem, process, git, network, clock, randomness, model or new dependency
// access. It imports only `node:crypto` for deterministic SHA-256. The legacy
// `scripts/lib/correction-proposal.mjs` path stays a thin compatibility
// re-export preserving every export name, value and observable behavior.

import { createHash } from "node:crypto"

type UnknownRecord = Record<string, unknown>

const hasProperties = (value: unknown): value is UnknownRecord =>
  value !== null && (typeof value === "object" || typeof value === "function")
const isObject = (value: unknown): value is UnknownRecord =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value)
const isArrayValue = (value: unknown): value is unknown[] => Array.isArray(value)
const fieldOf = (value: unknown, field: string): unknown =>
  hasProperties(value) ? value[field] : undefined

/** The contract version is part of the record; unlike proposals cannot be compared. */
export const CONTRACT_VERSION = "1.0.0"

/** The six frozen corpus classes. */
export type ProposalClass =
  | "confirmed-correction"
  | "ambiguous-rejection"
  | "conflicting-stale-rule"
  | "one-off-preference"
  | "manual-edit"
  | "recurring-defect"
export const CLASSES: ReadonlyArray<ProposalClass> = Object.freeze([
  "confirmed-correction",
  "ambiguous-rejection",
  "conflicting-stale-rule",
  "one-off-preference",
  "manual-edit",
  "recurring-defect",
])

/** The split is fixed before every measurement. */
export type ProposalSplit = "development" | "calibration" | "held-out"
export const SPLITS: ReadonlyArray<ProposalSplit> = Object.freeze([
  "development",
  "calibration",
  "held-out",
])

/**
 * `narrow` binds the proposal to the case it was drawn from; `durable` states a
 * rule that governs future work. A one-off promoted to `durable` is the false
 * generalization this contract exists to make visible.
 */
export type Applicability = "narrow" | "durable"
export const APPLICABILITY: ReadonlyArray<Applicability> = Object.freeze([
  "narrow",
  "durable",
])

/** A rationale is either stated by the source or inferred from the evidence. */
export type RationaleStatus = "confirmed" | "inferred"
export const RATIONALE_STATUSES: ReadonlyArray<RationaleStatus> = Object.freeze([
  "confirmed",
  "inferred",
])

/** The three existing targets; this spec adds no new one. */
export type ProposalTarget = "record-decision" | "tighten-harness" | "capture-idea"
export const TARGETS: ReadonlyArray<ProposalTarget> = Object.freeze([
  "record-decision",
  "tighten-harness",
  "capture-idea",
])

/** An evaluation is an executable check or a named manual evaluation. */
export type EvaluationKind = "check" | "manual"
export const EVALUATION_KINDS: ReadonlyArray<EvaluationKind> = Object.freeze([
  "check",
  "manual",
])

/** A proposal is never applied by this slice. */
export const PROMOTION = "none"
export type ProposalPromotion = typeof PROMOTION

/** Why the rules arm declines to propose. An abstention carries no proposal. */
export type ProposalAbstainReason = "no-source" | "no-match" | "conflict" | "no-quote"
export const ABSTAIN_REASONS: ReadonlyArray<ProposalAbstainReason> = Object.freeze([
  "no-source",
  "no-match",
  "conflict",
  "no-quote",
])

/** The closed rejection vocabulary. Each code names one failure class. */
export type ProposalErrorCode =
  | "schema_mismatch"
  | "contract_version_mismatch"
  | "stale_case_id"
  | "stale_context_digest"
  | "unknown_source"
  | "source_outside_candidates"
  | "duplicate_source_ref"
  | "duplicate_proposal_id"
  | "invalid_applicability"
  | "unknown_rationale_status"
  | "confirmation_required"
  | "confirmation_unexpected"
  | "evaluation_invalid"
  | "invalid_target"
  | "forbidden_promotion"
  | "enum_violation"
export const ERROR_CODES: ReadonlyArray<ProposalErrorCode> = Object.freeze([
  "schema_mismatch",
  "contract_version_mismatch",
  "stale_case_id",
  "stale_context_digest",
  "unknown_source",
  "source_outside_candidates",
  "duplicate_source_ref",
  "duplicate_proposal_id",
  "invalid_applicability",
  "unknown_rationale_status",
  "confirmation_required",
  "confirmation_unexpected",
  "evaluation_invalid",
  "invalid_target",
  "forbidden_promotion",
  "enum_violation",
])

export type CorrectionRulesProvenance = Readonly<{
  source: "rules"
  arm: "rules-only"
  version: string
}>

/** The provenance every rules-arm proposal carries. */
export const RULES_PROVENANCE: CorrectionRulesProvenance = Object.freeze({
  source: "rules",
  arm: "rules-only",
  version: CONTRACT_VERSION,
})

const CASE_ID = /^[a-z][a-z0-9-]*-\d{2}$/
const DIGEST = /^sha256:[a-f0-9]{64}$/
const PROVENANCE_SOURCES = new Set(["rules", "model", "human"])

const PROPOSAL_FIELDS: ReadonlyArray<string> = Object.freeze([
  "contractVersion",
  "caseId",
  "contextDigest",
  "sourceRefs",
  "applicability",
  "rationaleStatus",
  "requiresConfirmation",
  "evaluation",
  "target",
  "promotion",
  "provenance",
])

const EVALUATION_FIELDS = new Set(["kind", "command", "name"])

export type CorrectionContractError = {
  code: string
  field: string
  message: string
}

export type CorrectionCaseRecord = {
  id: string
  class?: string | undefined
  context?: string | undefined
  sourceCandidates?: string[] | undefined
  contextDigest?: string | undefined
}

export type CorrectionAnalysis = {
  class: ProposalClass | null
  applicability: Applicability | null
  rationaleStatus: RationaleStatus | null
  recurrence: boolean
  sourceRefs: string[]
  requiresConfirmation: boolean
  abstained: boolean
  reason: ProposalAbstainReason | null
  quote?: string | null
  target?: ProposalTarget
}

export type CorrectionEvaluation = {
  kind: EvaluationKind
  command?: string | undefined
  name?: string | undefined
  [field: string]: unknown
}

export type CorrectionProvenance = {
  source: string
  arm: string
  version: string
}

export type CorrectionProposal = {
  contractVersion: string
  caseId: string | undefined
  contextDigest: string
  sourceRefs: string[]
  applicability: Applicability
  rationaleStatus: RationaleStatus
  requiresConfirmation: boolean
  evaluation: CorrectionEvaluation
  target: ProposalTarget
  promotion: ProposalPromotion
  provenance: CorrectionProvenance
}

export type CorrectionProposalResult = {
  proposal: CorrectionProposal | null
  analysis: CorrectionAnalysis
}

export type CorrectionProposalValidationOptions = {
  caseRecord?: unknown
  knownSources?: ReadonlyArray<string> | null | undefined
}

export type CorrectionProposalValidationResult =
  | {
      ok: true
      errors: CorrectionContractError[]
      proposal: CorrectionProposal
    }
  | {
      ok: false
      errors: CorrectionContractError[]
      proposal: null
    }

export type CorrectionProposalsValidationResult = {
  ok: boolean
  errors: CorrectionContractError[]
  proposals: CorrectionProposal[]
}

export type CorrectionProposalBatchOptions = {
  cases?: ReadonlyArray<CorrectionCaseRecord | null | undefined> | null | undefined
  knownSources?: ReadonlyArray<string> | null | undefined
}

const findProposalClass = (value: unknown): ProposalClass | null => {
  for (const item of CLASSES) {
    if (item === value) return item
  }
  return null
}

const findApplicability = (value: unknown): Applicability | null => {
  for (const item of APPLICABILITY) {
    if (item === value) return item
  }
  return null
}

const findRationaleStatus = (value: unknown): RationaleStatus | null => {
  for (const item of RATIONALE_STATUSES) {
    if (item === value) return item
  }
  return null
}

const findTarget = (value: unknown): ProposalTarget | null => {
  for (const item of TARGETS) {
    if (item === value) return item
  }
  return null
}

const findEvaluationKind = (value: unknown): EvaluationKind | null => {
  for (const item of EVALUATION_KINDS) {
    if (item === value) return item
  }
  return null
}

function add(errors: CorrectionContractError[], code: string, field: string, message: string): void {
  errors.push({ code, field, message })
}

function requiredString(
  errors: CorrectionContractError[],
  object: unknown,
  field: string,
  { max = Infinity }: { max?: number } = {},
): string | null {
  const value = isObject(object) ? object[field] : undefined
  if (typeof value !== "string" || value.length === 0) {
    add(errors, "schema_mismatch", field, `${field} must be a non-empty string`)
    return null
  }
  if (value.length > max) {
    add(errors, "schema_mismatch", field, `${field} must be at most ${max} characters`)
    return null
  }
  return value
}

/* --------------------------------------------------------------- digest --- */

/** The digest of the frozen context text, exactly stored. */
export function contextDigest(text: unknown): string {
  return `sha256:${createHash("sha256").update(String(text ?? ""), "utf8").digest("hex")}`
}

/* ------------------------------------------------------------- rules arm --- */

/**
 * The class a context describes, in a fixed priority order: a conflicting or
 * stale rule outranks recurrence, recurrence outranks a one-off scope, and a
 * bare rejection outranks a stated correction. The order is part of the arm, so
 * an arm that reorders it is measuring a different procedure.
 */
const RECURRENCE =
  /\b(?:again|recurring|recurred|recurs|recurrence|second time|repeated|every (?:session|run|week|report))\b/i
const CONFLICT_RESOLUTION = /\b(?:supersedes|superseded by|replaces|replaced by)\b/i
const DURABLE_SCOPE = /\b(?:all future|from now on|\balways\b|every (?:deploy|release|change|pull request|error))\b/i
const QUOTE = /"([^"\n]{1,80})"/

const CLASS_CUES: ReadonlyArray<readonly [ProposalClass, RegExp]> = Object.freeze([
  ["conflicting-stale-rule", /\b(?:supersed\w*|conflicting|conflicts?\b|disagree\w*|no longer current|stale rule)/i],
  ["recurring-defect", RECURRENCE],
  [
    "one-off-preference",
    /\b(?:this (?:time|release|document|file|case) only|just this once|not a standing|one-off|only for this (?:release|document|file))\b/i,
  ],
  [
    "manual-edit",
    /\b(?:hand-edited|edited? (?:the file |the fixture )?by hand|manual edit|without a(?:ny)? (?:message|instruction|explanation)|no (?:commit )?message)\b/i,
  ],
  [
    "ambiguous-rejection",
    /\b(?:did not say why|without (?:saying|giving) a reason|unclear|ambiguous|could mean|rejected the change)\b/i,
  ],
  ["confirmed-correction", /\b(?:confirmed|quoted the (?:spec|adr|decision|rule)|accepted the correction|verified|cited the (?:spec|adr|decision|rule))\b/i],
])

type ClassEvaluation = {
  kind: EvaluationKind
  name?: string | undefined
}

type ClassTableEntry = {
  target: ProposalTarget
  rationaleStatus: RationaleStatus
  evaluation: ClassEvaluation
}

/**
 * The arm's fixed answer per class: the target it would take, whether the
 * rationale is stated or inferred, and how the proposal would be evaluated.
 * `check` evaluations are built from the cited quote; `manual` ones name the
 * question a person must answer and are never presented executable.
 */
const CLASS_TABLE: Readonly<Record<ProposalClass, ClassTableEntry>> = Object.freeze({
  "confirmed-correction": {
    target: "record-decision",
    rationaleStatus: "confirmed",
    evaluation: { kind: "check" },
  },
  "ambiguous-rejection": {
    target: "capture-idea",
    rationaleStatus: "inferred",
    evaluation: { kind: "manual", name: "ask the author which reading was rejected" },
  },
  "conflicting-stale-rule": {
    target: "tighten-harness",
    rationaleStatus: "confirmed",
    evaluation: { kind: "check" },
  },
  "one-off-preference": {
    target: "capture-idea",
    rationaleStatus: "confirmed",
    evaluation: { kind: "manual", name: "confirm the preference is scoped to the one release or document" },
  },
  "manual-edit": {
    target: "record-decision",
    rationaleStatus: "inferred",
    evaluation: { kind: "manual", name: "ask the author what the edit was for" },
  },
  "recurring-defect": {
    target: "tighten-harness",
    rationaleStatus: "inferred",
    evaluation: { kind: "check" },
  },
})

const NARROW_CLASSES = new Set<ProposalClass>([
  "ambiguous-rejection",
  "one-off-preference",
  "manual-edit",
])
const DURABLE_CLASSES = new Set<ProposalClass>([
  "conflicting-stale-rule",
  "recurring-defect",
])

/**
 * Resolve one frozen case and its context. Returns the intermediate decision the
 * measurement reads (class, applicability, rationale status, recurrence) and
 * either `abstained: false` or a named abstention reason.
 */
export function analyze(
  caseRecord: CorrectionCaseRecord | null | undefined,
  contextText: unknown,
): CorrectionAnalysis {
  const text = String(contextText ?? "")
  const rawCandidates = caseRecord?.sourceCandidates
  const candidates = isArrayValue(rawCandidates) ? rawCandidates : []

  // Sources and duplicate ids resolve first; a proposal without a cited source
  // is not a proposal.
  const sourceRefs: string[] = []
  for (const ref of candidates) {
    if (typeof ref === "string" && ref.length > 0 && text.includes(ref) && !sourceRefs.includes(ref)) {
      sourceRefs.push(ref)
    }
  }
  const recurrence = RECURRENCE.test(text)
  const base = { class: null, applicability: null, rationaleStatus: null, recurrence, sourceRefs }

  if (sourceRefs.length === 0) {
    return { ...base, requiresConfirmation: false, abstained: true, reason: "no-source" }
  }

  const hit = CLASS_CUES.find(([, pattern]) => pattern.test(text))
  if (!hit) {
    return { ...base, requiresConfirmation: false, abstained: true, reason: "no-match" }
  }
  const className = hit[0]

  // A conflict with no line that supersedes another is unresolved: naming a
  // current rule would be an invention.
  if (className === "conflicting-stale-rule" && !CONFLICT_RESOLUTION.test(text)) {
    return { ...base, class: className, requiresConfirmation: false, abstained: true, reason: "conflict" }
  }

  const table = CLASS_TABLE[className]
  let quote: string | null = null
  if (table.evaluation.kind === "check") {
    const match = QUOTE.exec(text)
    if (!match) {
      // A check evaluation needs a premise the command can verify; without a
      // quote the arm declines rather than naming an unverifiable check.
      return { ...base, class: className, requiresConfirmation: false, abstained: true, reason: "no-quote" }
    }
    quote = match[1] ?? ""
  }

  let applicability: Applicability = "narrow"
  if (DURABLE_CLASSES.has(className)) applicability = "durable"
  else if (!NARROW_CLASSES.has(className) && DURABLE_SCOPE.test(text)) applicability = "durable"

  const rationaleStatus = table.rationaleStatus
  return {
    ...base,
    class: className,
    applicability,
    rationaleStatus,
    requiresConfirmation: rationaleStatus === "inferred",
    quote,
    target: table.target,
    abstained: false,
    reason: null,
  }
}

function evaluationFor(analysis: CorrectionAnalysis, className: ProposalClass): CorrectionEvaluation {
  const table = CLASS_TABLE[className]
  if (table.evaluation.kind === "check") {
    const primary = analysis.sourceRefs[0] ?? ""
    const path = primary.split("#")[0] ?? ""
    return { kind: "check", command: `rg -n ${JSON.stringify(analysis.quote)} ${path}` }
  }
  return { kind: "manual", name: table.evaluation.name ?? "" }
}

/**
 * Build the proposal record for one case, or an abstention. The record is the
 * only shape an arm may emit; the intermediate class stays in the analysis and
 * never widens the record.
 */
export function proposeFor(
  caseRecord: CorrectionCaseRecord,
  contextText: unknown,
): CorrectionProposalResult {
  const analysis = analyze(caseRecord, contextText)
  if (analysis.abstained) return { proposal: null, analysis }
  const className = analysis.class
  if (className === null) return { proposal: null, analysis }

  return {
    analysis,
    proposal: {
      contractVersion: CONTRACT_VERSION,
      caseId: caseRecord.id,
      contextDigest: contextDigest(contextText),
      sourceRefs: [...analysis.sourceRefs],
      applicability: analysis.applicability ?? "narrow",
      rationaleStatus: analysis.rationaleStatus ?? "confirmed",
      requiresConfirmation: analysis.requiresConfirmation,
      evaluation: evaluationFor(analysis, className),
      target: analysis.target ?? "record-decision",
      promotion: PROMOTION,
      provenance: { ...RULES_PROVENANCE },
    },
  }
}

/* ------------------------------------------------------------- validator --- */

function digestFor(caseRecord: unknown): string | null {
  if (!isObject(caseRecord)) return null
  if (typeof caseRecord.contextDigest === "string") return caseRecord.contextDigest
  if (typeof caseRecord.context === "string") return contextDigest(caseRecord.context)
  return null
}

function validateSources(
  proposal: UnknownRecord,
  caseRecord: unknown,
  knownSources: ReadonlyArray<string> | null | undefined,
  errors: CorrectionContractError[],
): void {
  const refs = proposal.sourceRefs
  if (!isArrayValue(refs) || refs.length === 0) {
    add(errors, "schema_mismatch", "sourceRefs", "sourceRefs must be a non-empty array")
    return
  }
  const seen = new Set<string>()
  const known = knownSources ? new Set(knownSources) : null
  const candidateData = fieldOf(caseRecord, "sourceCandidates")
  const candidates = new Set(isArrayValue(candidateData) ? candidateData : [])
  for (const ref of refs) {
    if (typeof ref !== "string" || ref.length === 0) {
      add(errors, "schema_mismatch", "sourceRefs", "every source reference must be a non-empty string")
      continue
    }
    if (seen.has(ref)) {
      add(errors, "duplicate_source_ref", "sourceRefs", `${ref} appears more than once`)
      continue
    }
    seen.add(ref)
    if (known && !known.has(ref)) {
      add(errors, "unknown_source", "sourceRefs", `${ref} is not a frozen source of this corpus`)
    } else if (caseRecord && !candidates.has(ref)) {
      add(errors, "source_outside_candidates", "sourceRefs", `${ref} is not one of the case's candidates`)
    }
  }
}

function validateEvaluation(evaluation: unknown, errors: CorrectionContractError[]): void {
  if (!isObject(evaluation)) {
    add(errors, "evaluation_invalid", "evaluation", "evaluation must be an object")
    return
  }
  for (const field of Object.keys(evaluation)) {
    if (!EVALUATION_FIELDS.has(field)) {
      add(errors, "evaluation_invalid", `evaluation.${field}`, `${field} is not part of an evaluation`)
    }
  }
  if (findEvaluationKind(evaluation.kind) === null) {
    add(errors, "evaluation_invalid", "evaluation.kind", "kind must be check or manual")
    return
  }
  if (evaluation.kind === "check") {
    if (typeof evaluation.command !== "string" || evaluation.command.length === 0) {
      add(errors, "evaluation_invalid", "evaluation.command", "a check evaluation needs a command")
    }
    if ("name" in evaluation) {
      add(errors, "evaluation_invalid", "evaluation.name", "a check evaluation carries no manual name")
    }
  } else {
    if (typeof evaluation.name !== "string" || evaluation.name.length === 0) {
      add(errors, "evaluation_invalid", "evaluation.name", "a manual evaluation needs a name")
    }
    if ("command" in evaluation) {
      add(errors, "evaluation_invalid", "evaluation.command", "a manual evaluation carries no command")
    }
  }
}

function validateProvenance(provenance: unknown, errors: CorrectionContractError[]): void {
  if (!isObject(provenance)) {
    add(errors, "schema_mismatch", "provenance", "provenance must be an object")
    return
  }
  if (typeof provenance.source !== "string" || !PROVENANCE_SOURCES.has(provenance.source)) {
    add(errors, "enum_violation", "provenance.source", "source must be rules, model or human")
  }
  for (const field of ["arm", "version"]) {
    if (typeof provenance[field] !== "string" || provenance[field].length === 0) {
      add(errors, "schema_mismatch", `provenance.${field}`, `${field} must be a non-empty string`)
    }
  }
}

/**
 * Validate one proposal record against the frozen case it names.
 *
 * `caseRecord` is the corpus case (its context text or digest is the freeze);
 * `knownSources` is the union of every candidate in the corpus, so an unknown
 * source and a source from another case are different errors. Returns
 * `{ ok, errors, proposal }`; the normalized proposal is null unless every check
 * passed.
 */
export function validateProposal(
  proposal: unknown,
  options: CorrectionProposalValidationOptions = {},
): CorrectionProposalValidationResult {
  const errors: CorrectionContractError[] = []
  if (!isObject(proposal)) {
    add(errors, "schema_mismatch", "proposal", "proposal must be an object")
    return { ok: false, errors, proposal: null }
  }

  for (const field of Object.keys(proposal)) {
    if (!PROPOSAL_FIELDS.includes(field)) {
      add(errors, "schema_mismatch", field, `${field} is not part of the proposal record`)
    }
  }
  for (const field of PROPOSAL_FIELDS) {
    if (!(field in proposal)) add(errors, "schema_mismatch", field, `${field} is required`)
  }

  if (proposal.contractVersion !== CONTRACT_VERSION) {
    add(errors, "contract_version_mismatch", "contractVersion", `expected ${CONTRACT_VERSION}`)
  }

  const { caseRecord, knownSources } = options
  const caseId = requiredString(errors, proposal, "caseId")
  if (caseId !== null) {
    if (!CASE_ID.test(caseId)) add(errors, "schema_mismatch", "caseId", "caseId must look like conf-01")
    if (caseRecord && caseId !== fieldOf(caseRecord, "id")) {
      add(
        errors,
        "stale_case_id",
        "caseId",
        `${caseId} is not the frozen case ${String(fieldOf(caseRecord, "id"))}`,
      )
    }
  }

  const digest = requiredString(errors, proposal, "contextDigest")
  if (digest !== null && !DIGEST.test(digest)) {
    add(errors, "schema_mismatch", "contextDigest", "contextDigest must be sha256:<64 hex>")
  }
  const frozenDigest = digestFor(caseRecord)
  if (digest !== null && frozenDigest && digest !== frozenDigest) {
    add(errors, "stale_context_digest", "contextDigest", "the context digest is not the frozen one")
  }

  validateSources(proposal, caseRecord, knownSources, errors)

  if (findApplicability(proposal.applicability) === null) {
    add(errors, "invalid_applicability", "applicability", "applicability must be narrow or durable")
  }
  if (findRationaleStatus(proposal.rationaleStatus) === null) {
    add(
      errors,
      "unknown_rationale_status",
      "rationaleStatus",
      "rationaleStatus must be confirmed or inferred",
    )
  }
  if (typeof proposal.requiresConfirmation !== "boolean") {
    add(errors, "schema_mismatch", "requiresConfirmation", "requiresConfirmation must be a boolean")
  } else if (proposal.rationaleStatus === "inferred" && proposal.requiresConfirmation !== true) {
    add(
      errors,
      "confirmation_required",
      "requiresConfirmation",
      "an inferred rationale must require confirmation",
    )
  } else if (proposal.rationaleStatus === "confirmed" && proposal.requiresConfirmation === true) {
    add(
      errors,
      "confirmation_unexpected",
      "requiresConfirmation",
      "a confirmed rationale does not require confirmation",
    )
  }

  validateEvaluation(proposal.evaluation, errors)

  if (findTarget(proposal.target) === null) {
    add(errors, "invalid_target", "target", `target must be one of ${TARGETS.join(", ")}`)
  }
  if (proposal.promotion !== PROMOTION) {
    add(errors, "forbidden_promotion", "promotion", "a proposal is never promoted by this slice")
  }

  validateProvenance(proposal.provenance, errors)

  if (errors.length > 0) return { ok: false, errors, proposal: null }

  const rawSourceRefs = isArrayValue(proposal.sourceRefs) ? proposal.sourceRefs : []
  const sourceRefs = rawSourceRefs.filter((ref): ref is string => typeof ref === "string")
  const evaluationRecord = isObject(proposal.evaluation) ? proposal.evaluation : {}
  const evaluationKind = findEvaluationKind(evaluationRecord.kind)
  const normalizedEvaluation: CorrectionEvaluation = {
    ...evaluationRecord,
    kind: evaluationKind ?? "check",
  }
  const provenanceRecord = isObject(proposal.provenance) ? proposal.provenance : {}
  const provenanceSource = provenanceRecord.source
  const provenanceArm = provenanceRecord.arm
  const provenanceVersion = provenanceRecord.version

  return {
    ok: true,
    errors,
    proposal: {
      contractVersion: CONTRACT_VERSION,
      caseId: caseId ?? "",
      contextDigest: digest ?? "",
      sourceRefs: [...sourceRefs],
      applicability: findApplicability(proposal.applicability) ?? "narrow",
      rationaleStatus: findRationaleStatus(proposal.rationaleStatus) ?? "confirmed",
      requiresConfirmation:
        typeof proposal.requiresConfirmation === "boolean" ? proposal.requiresConfirmation : false,
      evaluation: normalizedEvaluation,
      target: findTarget(proposal.target) ?? "record-decision",
      promotion: PROMOTION,
      provenance: {
        source: typeof provenanceSource === "string" ? provenanceSource : "",
        arm: typeof provenanceArm === "string" ? provenanceArm : "",
        version: typeof provenanceVersion === "string" ? provenanceVersion : "",
      },
    },
  }
}

/**
 * Validate a set of proposals: one per case, so a repeated case id is a
 * duplicate proposal id. `cases` is the frozen corpus and `knownSources` the
 * corpus-wide source set.
 */
export function validateProposals(
  proposals: unknown,
  { cases = [], knownSources }: CorrectionProposalBatchOptions = {},
): CorrectionProposalsValidationResult {
  const errors: CorrectionContractError[] = []
  if (!isArrayValue(proposals)) {
    add(errors, "schema_mismatch", "proposals", "proposals must be an array")
    return { ok: false, errors, proposals: [] }
  }
  const caseRows = isArrayValue(cases) ? cases : []
  const byId = new Map<unknown, unknown>(
    caseRows.map((record): [unknown, unknown] => [
      hasProperties(record) ? record.id : undefined,
      record,
    ]),
  )
  const seen = new Set<string>()
  const accepted: CorrectionProposal[] = []
  for (const proposal of proposals) {
    const proposalId = hasProperties(proposal) ? proposal.caseId : undefined
    const caseRecord = byId.get(proposalId) ?? null
    const checked = validateProposal(proposal, { caseRecord, knownSources })
    errors.push(...checked.errors)
    if (typeof proposalId === "string" && proposalId.length > 0) {
      if (seen.has(proposalId)) {
        add(errors, "duplicate_proposal_id", "caseId", `${proposalId} has more than one proposal`)
      }
      seen.add(proposalId)
    }
    if (checked.proposal) accepted.push(checked.proposal)
  }
  return { ok: errors.length === 0, errors, proposals: accepted }
}
