// decision-frontier.mjs — narrow persistent DecisionFrontier projection and
// readiness bridge (SPEC-0147 / #40 remaining, ADR-0006).
//
// A frontier is persisted only when a session has consequential unresolved
// decisions or needs resume. Nodes track options, blocking/dependency edges,
// dispositions, human authority and evidence; unresolved blocking nodes project
// into an OpenQuestionSet and can block SpecReadinessReport. No writes, clock,
// network, model or invented answers.

import { createHash } from "node:crypto"
import { canonical } from "./evidence-contract.mjs"

export const SCHEMA_VERSION = "1.0.0"
export const PRODUCER = Object.freeze({ name: "decision-frontier", version: "1.0.0" })
export const DISPOSITIONS = Object.freeze(["open", "resolved", "deferred", "accepted_risk"])

const isObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value)
const nonEmpty = (value) => typeof value === "string" && value.trim().length > 0
const normalize = (value) => String(value ?? "").replace(/\s+/g, " ").trim()
const ID_RE = /^Q-[1-9]\d*$/
const sha256Digest = (value) => `sha256:${createHash("sha256").update(canonical(value), "utf8").digest("hex")}`
const add = (findings, level, code, path, message) => findings.push({ level, code, path, message })
const error = (findings, code, path, message) => add(findings, "error", code, path, message)

/** True only when narrow persistence is justified. */
export function shouldPersistFrontier({ consequentialUnresolved = false, needsResume = false } = {}) {
  return consequentialUnresolved === true || needsResume === true
}

function normalizeOptions(value, findings, path) {
  if (!Array.isArray(value) || value.length === 0 || value.some((item) => !nonEmpty(item))) {
    error(findings, "missing-options", path, "node needs one or more non-empty options")
    return []
  }
  return value.map(normalize)
}

function normalizeNode(node, index, findings) {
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
  if (typeof node.blocking !== "boolean") error(findings, "invalid-blocking", `${path}.blocking`, "blocking must be boolean")
  const disposition = nonEmpty(node.disposition) ? normalize(node.disposition).toLowerCase() : ""
  if (!DISPOSITIONS.includes(disposition)) {
    error(findings, "invalid-disposition", `${path}.disposition`, `disposition must be one of ${DISPOSITIONS.join(", ")}`)
  }
  const dependsOn = []
  if (node.depends_on !== undefined) {
    if (!Array.isArray(node.depends_on) || node.depends_on.some((dep) => !nonEmpty(dep))) {
      error(findings, "invalid-dependency", `${path}.depends_on`, "depends_on must be an array of node ids")
    } else {
      dependsOn.push(...node.depends_on.map(normalize))
    }
  }
  const authority = nonEmpty(node.authority) ? normalize(node.authority).toLowerCase() : null
  const answer = nonEmpty(node.answer) ? normalize(node.answer) : null
  const evidence = Array.isArray(node.evidence)
    ? node.evidence.filter((item) => nonEmpty(item)).map(normalize)
    : []
  if (node.evidence !== undefined && !Array.isArray(node.evidence)) {
    error(findings, "invalid-evidence", `${path}.evidence`, "evidence must be an array of strings")
  }
  const reason = nonEmpty(node.reason) ? normalize(node.reason) : null
  const risk = isObject(node.risk) ? node.risk : null
  const owner = nonEmpty(node.owner) ? normalize(node.owner) : risk && nonEmpty(risk.owner) ? normalize(risk.owner) : null
  const scope = nonEmpty(node.scope) ? normalize(node.scope) : risk && nonEmpty(risk.scope) ? normalize(risk.scope) : null
  const specId = nonEmpty(node.spec_id) ? normalize(node.spec_id) : nonEmpty(node.specId) ? normalize(node.specId) : null
  const normalized = {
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

function findCycle(nodes) {
  const byId = new Map(nodes.map((node) => [node.id, node]))
  const color = new Map()
  const stack = []
  const visit = (id) => {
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
export function validateDecisionFrontier(frontier, { specId = null } = {}) {
  const findings = []
  if (!isObject(frontier)) {
    error(findings, "malformed-frontier", "frontier", "DecisionFrontier must be an object")
    return { ok: false, findings, frontier: null }
  }
  if (frontier.schema_version !== SCHEMA_VERSION) {
    error(findings, "malformed-frontier", "schema_version", `schema_version must be ${SCHEMA_VERSION}`)
  }
  const id = nonEmpty(frontier.id) ? normalize(frontier.id) : ""
  if (!id) error(findings, "malformed-frontier", "id", "frontier needs a non-empty id")
  const persistence = isObject(frontier.persistence) ? frontier.persistence : null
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
  const justification = persistence && nonEmpty(persistence.justification) ? normalize(persistence.justification) : ""
  if (!justification) error(findings, "missing-justification", "persistence.justification", "persistence needs a justification")

  const nodes = []
  if (!Array.isArray(frontier.nodes) || frontier.nodes.length === 0) {
    error(findings, "missing-nodes", "nodes", "frontier needs at least one node")
  } else {
    frontier.nodes.forEach((node, index) => {
      const normalized = normalizeNode(node, index, findings)
      if (normalized) nodes.push(normalized)
    })
  }
  const seen = new Map()
  for (const node of nodes) {
    if (!node.id) continue
    if (seen.has(node.id)) error(findings, "duplicate-node-id", `nodes.${node.id}`, `duplicate node id ${node.id}`)
    seen.set(node.id, (seen.get(node.id) ?? 0) + 1)
  }
  const byId = new Map(nodes.map((node) => [node.id, node]))
  for (const node of nodes) {
    for (const dep of node.depends_on) {
      if (dep === node.id) {
        error(findings, "self-dependency", `nodes.${node.id}.depends_on`, `${node.id} cannot depend on itself`)
      } else if (!byId.has(dep)) {
        error(findings, "unknown-dependency", `nodes.${node.id}.depends_on`, `${node.id} depends on unknown node ${dep}`)
      }
    }
  }
  const cycle = findCycle(nodes)
  if (cycle) error(findings, "dependency-cycle", "nodes", `dependency cycle: ${cycle.join(" -> ")}`)

  for (const node of nodes) {
    const path = `nodes.${node.id}`
    const closed = node.disposition === "resolved" || node.disposition === "deferred" || node.disposition === "accepted_risk"
    let supportMissing = false
    if (closed && node.authority !== "human") {
      error(findings, "missing-human-authority", `${path}.authority`, `${node.id} ${node.disposition} requires human authority`)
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
        error(findings, "missing-risk-scope", `${path}.scope`, `${node.id} accepted risk needs a bounded scope`)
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
      error(findings, "blocker-dropped", path, `${node.id} is a blocking question closed without the required human authority/support`)
    }
  }

  const normalized = {
    schema_version: SCHEMA_VERSION,
    producer: { ...PRODUCER },
    id,
    ...(nonEmpty(frontier.session_id) ? { session_id: normalize(frontier.session_id) } : {}),
    persistence: { consequential_unresolved: consequential, needs_resume: needsResume, justification },
    nodes: [...nodes].sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true })),
  }
  return { ok: !findings.some((item) => item.level === "error"), findings, frontier: normalized }
}

/**
 * Project the unresolved view (OpenQuestionSet) from a valid frontier.
 * Never invents answers or mutates the input.
 */
export function projectUnresolvedQuestions(frontier) {
  const checked = validateDecisionFrontier(frontier)
  if (!checked.ok) return { ok: false, findings: checked.findings, open_questions: null }
  const byId = new Map(checked.frontier.nodes.map((node) => [node.id, node]))
  const sortIds = (ids) => [...ids].sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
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
      deferred: sortIds(checked.frontier.nodes.filter((node) => node.disposition === "deferred").map((node) => node.id)),
      accepted_risks: sortIds(
        checked.frontier.nodes.filter((node) => node.disposition === "accepted_risk").map((node) => node.id),
      ),
    },
  }
}

function blockersForSpec(frontier, specId) {
  return frontier.nodes.filter(
    (node) =>
      node.disposition === "open" &&
      node.blocking &&
      (!node.spec_id || (specId !== null && node.spec_id === specId)),
  )
}

/**
 * Apply a frontier's unresolved blocking nodes to an existing
 * SpecReadinessReport copy. Never mutates inputs, never flips spec status.
 */
export function applyFrontierToReadiness(readiness, frontier, { specId = null } = {}) {
  if (!isObject(readiness) || !Array.isArray(readiness.findings) || !isObject(readiness.spec)) {
    throw new Error("applyFrontierToReadiness requires a versioned readiness report")
  }
  const checked = validateDecisionFrontier(frontier, { specId })
  if (!checked.ok) throw new Error("applyFrontierToReadiness requires a valid decision frontier")
  const blockers = blockersForSpec(checked.frontier, specId)
  const blockerIds = blockers.map((node) => node.id).sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
  const digest = sha256Digest(frontier)
  const copy = {
    ...readiness,
    spec: { ...readiness.spec },
    findings: readiness.findings.map((finding) => ({ ...finding })),
    blocking_questions: Array.isArray(readiness.blocking_questions) ? [...readiness.blocking_questions] : [],
    open_questions: Array.isArray(readiness.open_questions) ? readiness.open_questions.map((q) => ({ ...q })) : [],
    accepted_risks: Array.isArray(readiness.accepted_risks) ? readiness.accepted_risks.map((r) => ({ ...r })) : [],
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

export function renderDecisionFrontier(result) {
  const lines = [`DecisionFrontier ${result.frontier?.id ?? "?"} — ${result.ok ? "OK" : "FINDINGS"}`]
  if (result.frontier) {
    const open = projectUnresolvedQuestions(result.frontier).open_questions
    lines.push(
      `nodes: ${result.frontier.nodes.length} | blocking open: ${open?.blocking.join(", ") || "none"} | open: ${open?.open.join(", ") || "none"}`,
    )
  }
  if (result.readiness) {
    lines.push(`readiness: ${result.readiness.status} | frontier blockers: ${(result.readiness.frontier_blockers ?? []).join(", ") || "none"}`)
  }
  for (const finding of result.findings) lines.push(`[${finding.level}] ${finding.code} ${finding.path} — ${finding.message}`)
  if (result.findings.length === 0) lines.push("no findings")
  return `${lines.join("\n")}\n`
}
