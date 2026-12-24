// decision-frontier.ts — pure persistent DecisionFrontier projection and
// readiness bridge (SPEC-0147 / #40 remaining, ADR-0006, extracted by
// SPEC-0234).
//
// Strict Node 24 native erasable TypeScript. This module has no filesystem,
// process, git, network, clock, randomness, model or new dependency access. It
// imports only `node:crypto` for deterministic SHA-256 and the typed
// `canonical` helper from the evidence contract. The legacy
// `scripts/lib/decision-frontier.mjs` path stays a thin compatibility re-export
// preserving every export name, value and observable behavior.

import { createHash } from "node:crypto"
import { canonical } from "../evidence/contract.ts"

export type DecisionFrontierDisposition = "open" | "resolved" | "deferred" | "accepted_risk"

export const SCHEMA_VERSION = "1.0.0"
export const PRODUCER: Readonly<{ name: "decision-frontier"; version: "1.0.0" }> = Object.freeze({
  name: "decision-frontier",
  version: "1.0.0",
})
export const DISPOSITIONS: ReadonlyArray<DecisionFrontierDisposition> = Object.freeze([
  "open",
  "resolved",
  "deferred",
  "accepted_risk",
])

export type DecisionFrontierPersistenceFlags = {
  consequentialUnresolved?: boolean
  needsResume?: boolean
}

export type DecisionFrontierPersistence = {
  consequential_unresolved?: boolean
  needs_resume?: boolean
  justification?: string
}

export type DecisionFrontierPersistenceState = {
  consequential_unresolved: boolean
  needs_resume: boolean
  justification: string
}

export type DecisionFrontierRisk = {
  owner?: string
  scope?: string
}

export type DecisionFrontierNodeInput = {
  id?: string
  question?: string
  options?: string[]
  blocking?: boolean
  depends_on?: string[]
  disposition?: string
  authority?: string
  answer?: string
  evidence?: string[]
  reason?: string
  owner?: string
  scope?: string
  spec_id?: string
  specId?: string
  risk?: DecisionFrontierRisk
}

export type DecisionFrontierInput = {
  schema_version?: string
  id?: string
  session_id?: string
  persistence?: DecisionFrontierPersistence
  nodes?: DecisionFrontierNodeInput[]
}

export type DecisionFrontierNode = {
  id: string
  question: string
  options: string[]
  blocking: boolean
  depends_on: string[]
  disposition: string
  authority: string | null
  answer: string | null
  evidence: string[]
  reason: string | null
  owner: string | null
  scope: string | null
  spec_id: string | null
}

export type DecisionFrontier = {
  schema_version: string
  producer: { name: string; version: string }
  id: string
  session_id?: string
  persistence: DecisionFrontierPersistenceState
  nodes: DecisionFrontierNode[]
}

export type DecisionFrontierFinding = {
  level: "error"
  code: string
  path: string
  message: string
}

export type DecisionFrontierValidationOptions = {
  specId?: string | null
}

export type DecisionFrontierValidationResult =
  | {
      ok: true
      findings: DecisionFrontierFinding[]
      frontier: DecisionFrontier
    }
  | {
      ok: false
      findings: DecisionFrontierFinding[]
      frontier: DecisionFrontier | null
    }

export type OpenQuestionSet = {
  blocking: string[]
  open: string[]
  blocked: string[]
  deferred: string[]
  accepted_risks: string[]
}

export type DecisionFrontierProjectionResult =
  | {
      ok: true
      findings: DecisionFrontierFinding[]
      open_questions: OpenQuestionSet
    }
  | {
      ok: false
      findings: DecisionFrontierFinding[]
      open_questions: null
    }

export type DecisionFrontierReadinessSpec = {
  id?: unknown
  status?: unknown
  digest?: unknown
  path?: unknown
  [key: string]: unknown
}

export type DecisionFrontierReadinessFinding = {
  level?: string
  code?: string
  message?: string
  ref?: unknown
  path?: string
  [key: string]: unknown
}

export type DecisionFrontierReadinessOpenQuestion = {
  id?: unknown
  blocking?: unknown
  depends_on?: unknown[]
  [key: string]: unknown
}

export type DecisionFrontierReadinessAcceptedRisk = {
  id?: unknown
  owner?: unknown
  scope?: unknown
  [key: string]: unknown
}

export type DecisionFrontierReadinessInput = {
  schema_version: string
  producer: { name: string; version: string }
  contract_digest: string
  spec: DecisionFrontierReadinessSpec
  profile: string
  status: string
  findings: DecisionFrontierReadinessFinding[]
  blocking_questions?: string[]
  open_questions?: DecisionFrontierReadinessOpenQuestion[]
  accepted_risks?: DecisionFrontierReadinessAcceptedRisk[]
  authorization?: false
  [key: string]: unknown
}

export type DecisionFrontierReadinessReport = {
  schema_version: string
  producer: { name: string; version: string }
  contract_digest: string
  spec: DecisionFrontierReadinessSpec
  profile: string
  status: string
  findings: DecisionFrontierReadinessFinding[]
  blocking_questions: string[]
  open_questions: DecisionFrontierReadinessOpenQuestion[]
  accepted_risks: DecisionFrontierReadinessAcceptedRisk[]
  authorization: false
  frontier: {
    id: string
    digest: string
    persistence: DecisionFrontierPersistenceState
  }
  frontier_blockers: string[]
  [key: string]: unknown
}

export type DecisionFrontierRenderFinding = {
  level: string
  code: string
  path: string
  message: string
}

export type DecisionFrontierRenderInput = {
  ok?: boolean
  findings: DecisionFrontierRenderFinding[]
  frontier?: DecisionFrontier | null
  readiness?: DecisionFrontierReadinessReport | null
}

type UnknownRecord = Record<string, unknown>

const isObject = (value: unknown): value is UnknownRecord =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value)
const isArrayValue = (value: unknown): value is unknown[] => Array.isArray(value)
const nonEmpty = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0
const normalize = (value: unknown): string => String(value ?? "").replace(/\s+/g, " ").trim()
const ID_RE = /^Q-[1-9]\d*$/
const isDisposition = (value: string): value is DecisionFrontierDisposition =>
  DISPOSITIONS.some((item) => item === value)
const sha256Digest = (value: unknown): string => {
  const serialized = canonical(value)
  return `sha256:${createHash("sha256").update(serialized ?? "", "utf8").digest("hex")}`
}
const add = (
  findings: DecisionFrontierFinding[],
  level: "error",
  code: string,
  path: string,
  message: string,
): void => {
  findings.push({ level, code, path, message })
}
const error = (
  findings: DecisionFrontierFinding[],
  code: string,
  path: string,
  message: string,
): void => add(findings, "error", code, path, message)

/** True only when narrow persistence is justified. */
export function shouldPersistFrontier({
  consequentialUnresolved = false,
  needsResume = false,
}: DecisionFrontierPersistenceFlags = {}): boolean {
  return consequentialUnresolved === true || needsResume === true
}

function normalizeOptions(
  value: unknown,
  findings: DecisionFrontierFinding[],
  path: string,
): string[] {
  if (!isArrayValue(value) || value.length === 0 || value.some((item) => !nonEmpty(item))) {
    error(findings, "missing-options", path, "node needs one or more non-empty options")
    return []
  }
  return value.map(normalize)
}

function normalizeNode(
  node: unknown,
  index: number,
  findings: DecisionFrontierFinding[],
): DecisionFrontierNode | null {
  const path = `nodes[${index}]`
  if (!isObject(node)) {
    error(findings, "malformed-node", path, "node must be an object")
    return null
  }
  const id = nonEmpty(node.id) ? normalize(node.id) : ""
  if (!id) error(findings, "missing-node-id", path, "node needs a stable id (e.g. Q-1)")
  else if (!ID_RE.test(id)) error(findings, "invalid-node-id", path, `${id} must look like Q-1`)
  const question = nonEmpty(node.question) ? normalize(node.question) : ""
  if (!question) error(findings, "missing-question", `${path}.question`, "node needs a question")
  const options = normalizeOptions(node.options, findings, `${path}.options`)
  if (typeof node.blocking !== "boolean") {
    error(findings, "invalid-blocking", `${path}.blocking`, "blocking must be boolean")
  }
  const disposition = nonEmpty(node.disposition) ? normalize(node.disposition).toLowerCase() : ""
  if (!isDisposition(disposition)) {
    error(
      findings,
      "invalid-disposition",
      `${path}.disposition`,
      `disposition must be one of ${DISPOSITIONS.join(", ")}`,
    )
  }
  const dependsOn: string[] = []
  const rawDepends = node.depends_on
  if (rawDepends !== undefined) {
    if (!isArrayValue(rawDepends) || rawDepends.some((dep) => !nonEmpty(dep))) {
      error(
        findings,
        "invalid-dependency",
        `${path}.depends_on`,
        "depends_on must be an array of node ids",
      )
    } else {
      dependsOn.push(...rawDepends.map(normalize))
    }
  }
  const authority = nonEmpty(node.authority) ? normalize(node.authority).toLowerCase() : null
  const answer = nonEmpty(node.answer) ? normalize(node.answer) : null
  const rawEvidence = node.evidence
  const evidence = isArrayValue(rawEvidence)
    ? rawEvidence.filter((item) => nonEmpty(item)).map(normalize)
    : []
  if (rawEvidence !== undefined && !isArrayValue(rawEvidence)) {
    error(findings, "invalid-evidence", `${path}.evidence`, "evidence must be an array of strings")
  }
  const reason = nonEmpty(node.reason) ? normalize(node.reason) : null
  const rawRisk = node.risk
  const risk = isObject(rawRisk) ? rawRisk : null
  const owner = nonEmpty(node.owner)
    ? normalize(node.owner)
    : risk && nonEmpty(risk.owner)
      ? normalize(risk.owner)
      : null
  const scope = nonEmpty(node.scope)
    ? normalize(node.scope)
    : risk && nonEmpty(risk.scope)
      ? normalize(risk.scope)
      : null
  const specId = nonEmpty(node.spec_id)
    ? normalize(node.spec_id)
    : nonEmpty(node.specId)
      ? normalize(node.specId)
      : null
  const normalized: DecisionFrontierNode = {
    id,
    question,
    options,
    blocking: node.blocking === true,
    depends_on: [...new Set(dependsOn)],
    disposition,
    authority,
    answer,
    evidence,
    reason,
    owner,
    scope,
    spec_id: specId,
  }
  return normalized
}

function findCycle(nodes: DecisionFrontierNode[]): string[] | null {
  const byId = new Map(nodes.map((node): [string, DecisionFrontierNode] => [node.id, node]))
  const color = new Map<string, "gray" | "black">()
  const stack: string[] = []
  const visit = (id: string): string[] | null => {
    color.set(id, "gray")
    stack.push(id)
    for (const dep of byId.get(id)?.depends_on ?? []) {
      if (!byId.has(dep)) continue
      if (color.get(dep) === "gray") {
        const start = stack.indexOf(dep)
        return [...stack.slice(start), dep]
      }
      if (!color.get(dep)) {
        const cycle = visit(dep)
        if (cycle) return cycle
      }
    }
    stack.pop()
    color.set(id, "black")
    return null
  }
  for (const node of nodes) {
    if (!color.has(node.id)) {
      const cycle = visit(node.id)
      if (cycle) return cycle
    }
  }
  return null
}

/**
 * Validate one DecisionFrontier candidate. Pure; returns a normalized copy.
 */
export function validateDecisionFrontier(
  frontier: unknown,
  { specId = null }: DecisionFrontierValidationOptions = {},
): DecisionFrontierValidationResult {
  const findings: DecisionFrontierFinding[] = []
  if (!isObject(frontier)) {
    error(findings, "malformed-frontier", "frontier", "DecisionFrontier must be an object")
    return { ok: false, findings, frontier: null }
  }
  if (frontier.schema_version !== SCHEMA_VERSION) {
    error(findings, "malformed-frontier", "schema_version", `schema_version must be ${SCHEMA_VERSION}`)
  }
  const id = nonEmpty(frontier.id) ? normalize(frontier.id) : ""
  if (!id) error(findings, "malformed-frontier", "id", "frontier needs a non-empty id")
  const rawPersistence = frontier.persistence
  const persistence = isObject(rawPersistence) ? rawPersistence : null
  const consequential = persistence?.consequential_unresolved === true
  const needsResume = persistence?.needs_resume === true
  if (!persistence || !shouldPersistFrontier({ consequentialUnresolved: consequential, needsResume })) {
    error(
      findings,
      "persistence-not-warranted",
      "persistence",
      "a DecisionFrontier is persisted only for consequential unresolved decisions or resume need",
    )
  }
  const justification =
    persistence && nonEmpty(persistence.justification) ? normalize(persistence.justification) : ""
  if (!justification) {
    error(findings, "missing-justification", "persistence.justification", "persistence needs a justification")
  }

  const nodes: DecisionFrontierNode[] = []
  const rawNodes = frontier.nodes
  if (!isArrayValue(rawNodes) || rawNodes.length === 0) {
    error(findings, "missing-nodes", "nodes", "frontier needs at least one node")
  } else {
    rawNodes.forEach((node, index) => {
      const normalized = normalizeNode(node, index, findings)
      if (normalized) nodes.push(normalized)
    })
  }
  const seen = new Map<string, number>()
  for (const node of nodes) {
    if (!node.id) continue
    if (seen.has(node.id)) {
      error(findings, "duplicate-node-id", `nodes.${node.id}`, `duplicate node id ${node.id}`)
    }
    seen.set(node.id, (seen.get(node.id) ?? 0) + 1)
  }
  const byId = new Map(nodes.map((node): [string, DecisionFrontierNode] => [node.id, node]))
  for (const node of nodes) {
    for (const dep of node.depends_on) {
      if (dep === node.id) {
        error(findings, "self-dependency", `nodes.${node.id}.depends_on`, `${node.id} cannot depend on itself`)
      } else if (!byId.has(dep)) {
        error(
          findings,
          "unknown-dependency",
          `nodes.${node.id}.depends_on`,
          `${node.id} depends on unknown node ${dep}`,
        )
      }
    }
  }
  const cycle = findCycle(nodes)
  if (cycle) error(findings, "dependency-cycle", "nodes", `dependency cycle: ${cycle.join(" -> ")}`)

  for (const node of nodes) {
    const path = `nodes.${node.id}`
    const closed =
      node.disposition === "resolved" ||
      node.disposition === "deferred" ||
      node.disposition === "accepted_risk"
    let supportMissing = false
    if (closed && node.authority !== "human") {
      error(
        findings,
        "missing-human-authority",
        `${path}.authority`,
        `${node.id} ${node.disposition} requires human authority`,
      )
      supportMissing = true
    }
    if (node.disposition === "resolved") {
      if (!node.answer) {
        error(findings, "missing-answer", `${path}.answer`, `${node.id} resolved needs the human answer`)
        supportMissing = true
      }
      if (node.evidence.length === 0) {
        error(findings, "missing-evidence", `${path}.evidence`, `${node.id} resolved needs evidence`)
        supportMissing = true
      }
    } else if (node.disposition === "deferred") {
      if (!node.reason) {
        error(findings, "missing-reason", `${path}.reason`, `${node.id} deferred needs a reason`)
        supportMissing = true
      }
    } else if (node.disposition === "accepted_risk") {
      if (!node.owner) {
        error(findings, "missing-risk-owner", `${path}.owner`, `${node.id} accepted risk needs a human owner`)
        supportMissing = true
      }
      if (!node.scope) {
        error(
          findings,
          "missing-risk-scope",
          `${path}.scope`,
          `${node.id} accepted risk needs a bounded scope`,
        )
        supportMissing = true
      }
    }
    if (
      (node.disposition === "resolved" || node.disposition === "accepted_risk") &&
      node.depends_on.some((dep) => byId.get(dep)?.disposition === "open")
    ) {
      error(findings, "unresolved-dependency", path, `${node.id} cannot be closed while a dependency is open`)
    }
    if (node.blocking && closed && (supportMissing || node.authority !== "human")) {
      error(
        findings,
        "blocker-dropped",
        path,
        `${node.id} is a blocking question closed without the required human authority/support`,
      )
    }
  }

  const normalized: DecisionFrontier = {
    schema_version: SCHEMA_VERSION,
    producer: { ...PRODUCER },
    id,
    ...(nonEmpty(frontier.session_id) ? { session_id: normalize(frontier.session_id) } : {}),
    persistence: { consequential_unresolved: consequential, needs_resume: needsResume, justification },
    nodes: [...nodes].sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true })),
  }
  const ok = !findings.some((item) => item.level === "error")
  if (!ok) return { ok: false, findings, frontier: normalized }
  return { ok: true, findings, frontier: normalized }
}

/**
 * Project the unresolved view (OpenQuestionSet) from a valid frontier.
 * Never invents answers or mutates the input.
 */
export function projectUnresolvedQuestions(frontier: unknown): DecisionFrontierProjectionResult {
  const checked = validateDecisionFrontier(frontier)
  if (!checked.ok) {
    return { ok: false, findings: checked.findings, open_questions: null }
  }
  const byId = new Map(checked.frontier.nodes.map((node): [string, DecisionFrontierNode] => [node.id, node]))
  const sortIds = (ids: string[]): string[] =>
    [...ids].sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
  const openNodes = checked.frontier.nodes.filter((node) => node.disposition === "open")
  const blocking = sortIds(openNodes.filter((node) => node.blocking).map((node) => node.id))
  const blocked = sortIds(
    openNodes
      .filter((node) => node.depends_on.some((dep) => byId.get(dep)?.disposition === "open"))
      .map((node) => node.id),
  )
  return {
    ok: true,
    findings: [],
    open_questions: {
      blocking,
      open: sortIds(openNodes.map((node) => node.id)),
      blocked,
      deferred: sortIds(
        checked.frontier.nodes
          .filter((node) => node.disposition === "deferred")
          .map((node) => node.id),
      ),
      accepted_risks: sortIds(
        checked.frontier.nodes
          .filter((node) => node.disposition === "accepted_risk")
          .map((node) => node.id),
      ),
    },
  }
}

function blockersForSpec(frontier: DecisionFrontier, specId: string | null): DecisionFrontierNode[] {
  return frontier.nodes.filter(
    (node) =>
      node.disposition === "open" &&
      node.blocking &&
      (!node.spec_id || (specId !== null && node.spec_id === specId)),
  )
}

function isReadinessInput(value: unknown): value is DecisionFrontierReadinessInput {
  return isObject(value) && isArrayValue(value.findings) && isObject(value.spec)
}

/**
 * Apply a frontier's unresolved blocking nodes to an existing
 * SpecReadinessReport copy. Never mutates inputs, never flips spec status.
 */
export function applyFrontierToReadiness(
  readiness: unknown,
  frontier: unknown,
  { specId = null }: DecisionFrontierValidationOptions = {},
): DecisionFrontierReadinessReport {
  if (!isReadinessInput(readiness)) {
    throw new Error("applyFrontierToReadiness requires a versioned readiness report")
  }
  const checked = validateDecisionFrontier(frontier, { specId })
  if (!checked.ok) throw new Error("applyFrontierToReadiness requires a valid decision frontier")
  const blockers = blockersForSpec(checked.frontier, specId)
  const blockerIds = blockers
    .map((node) => node.id)
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
  const digest = sha256Digest(frontier)
  const rawBlocking = readiness.blocking_questions
  const rawOpen = readiness.open_questions
  const rawRisks = readiness.accepted_risks
  const copy: DecisionFrontierReadinessReport = {
    ...readiness,
    spec: { ...readiness.spec },
    findings: readiness.findings.map((finding) => ({ ...finding })),
    blocking_questions: isArrayValue(rawBlocking) ? [...rawBlocking] : [],
    open_questions: isArrayValue(rawOpen) ? rawOpen.map((question) => ({ ...question })) : [],
    accepted_risks: isArrayValue(rawRisks) ? rawRisks.map((risk) => ({ ...risk })) : [],
    authorization: false,
    frontier: {
      id: checked.frontier.id,
      digest,
      persistence: checked.frontier.persistence,
    },
    frontier_blockers: blockerIds,
  }
  for (const node of blockers) {
    copy.findings.push({
      level: "blocked",
      code: "unresolved-frontier-blocker",
      message: `${node.id} is an unresolved blocking frontier question: ${node.question}`,
      ref: node.id,
    })
    if (!copy.blocking_questions.includes(node.id)) copy.blocking_questions.push(node.id)
  }
  if (blockerIds.length > 0) copy.status = "blocked"
  return copy
}

export function renderDecisionFrontier(result: DecisionFrontierRenderInput): string {
  const lines = [`DecisionFrontier ${result.frontier?.id ?? "?"} — ${result.ok ? "OK" : "FINDINGS"}`]
  if (result.frontier) {
    const open = projectUnresolvedQuestions(result.frontier).open_questions
    lines.push(
      `nodes: ${result.frontier.nodes.length} | blocking open: ${open?.blocking.join(", ") || "none"} | open: ${open?.open.join(", ") || "none"}`,
    )
  }
  if (result.readiness) {
    lines.push(
      `readiness: ${result.readiness.status} | frontier blockers: ${(result.readiness.frontier_blockers ?? []).join(", ") || "none"}`,
    )
  }
  for (const finding of result.findings) {
    lines.push(`[${finding.level}] ${finding.code} ${finding.path} — ${finding.message}`)
  }
  if (result.findings.length === 0) lines.push("no findings")
  return `${lines.join("\n")}\n`
}
