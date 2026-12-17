// spec-contract.mjs — deterministic projection of spec Markdown and readiness.
//
// The spec Markdown/frontmatter is authoritative (ADR-0005). This module never
// writes, changes status or authorizes execution. It projects stable AC/OB IDs
// bound to the raw spec digest, records blocking questions and accepted risks,
// and reports proportional readiness. No sidecar JSON or new DSL is required.

import { createHash } from "node:crypto"
import { canonical } from "./evidence-contract.mjs"
import { asListForCorpus, parseFrontmatter } from "../../src/kernel/contracts/markdown.ts"

export const SPEC_CONTRACT_SCHEMA_VERSION = "1.0.0"
export const READINESS_SCHEMA_VERSION = "1.0.0"
export const CONTRACT_PRODUCER = Object.freeze({ name: "spec-contract", version: "1.0.0" })
export const READINESS_PRODUCER = Object.freeze({ name: "spec-readiness", version: "1.0.0" })
export const PROFILES = Object.freeze(["trivial", "bug", "feature", "refactor", "spike", "data-migration"])
export const DEFAULT_PROFILE = "standard"
export const MODALITIES = Object.freeze(["MUST NOT", "MUST", "SHOULD NOT", "SHOULD", "MAY"])

const VALID_PROFILES = new Set([DEFAULT_PROFILE, ...PROFILES])
const OBLIGATION_EXCLUDED = new Set(["acceptance criteria", "open questions", "results", "accepted risks"])
const MODALITY_RE = /\b(MUST NOT|MUST|SHOULD NOT|SHOULD|MAY)\b/
const NONE_RE = /^(?:none|none\.|n\/a|no questions?\.?)$/i

const normalize = (value) => String(value ?? "").replace(/\s+/g, " ").trim()
const sha256Digest = (text) => `sha256:${createHash("sha256").update(String(text ?? ""), "utf8").digest("hex")}`
const digestOf = (value) => sha256Digest(canonical(value))

function bodyLines(text) {
  const lines = String(text ?? "").split(/\r?\n/)
  let start = 0
  if (lines[0]?.trim() === "---") {
    for (let i = 1; i < lines.length; i++) {
      if (lines[i].trim() === "---") {
        start = i + 1
        break
      }
    }
  }
  return { lines, start }
}

function parseSections(lines, start) {
  const sections = []
  let current = null
  let fenced = false
  for (let i = start; i < lines.length; i++) {
    const raw = lines[i]
    const number = i + 1
    const trimmed = raw.trim()
    if (/^(```|~~~)/.test(trimmed)) {
      fenced = !fenced
      if (current) current.lines.push({ text: raw, number, fence: true })
      continue
    }
    if (!fenced) {
      const heading = raw.match(/^(#{2,6})\s+(.+?)\s*#*\s*$/)
      if (heading) {
        current = { name: heading[2].trim(), level: heading[1].length, line: number, lines: [] }
        sections.push(current)
        continue
      }
    }
    if (current) current.lines.push({ text: raw, number, fence: fenced })
  }
  return sections
}

function findSection(sections, name) {
  const wanted = name.toLowerCase()
  return sections.find((section) => section.name.toLowerCase() === wanted) ?? null
}

function sectionText(section) {
  if (!section) return ""
  return section.lines.filter((line) => !line.fence).map((line) => line.text).join("\n").trim()
}

function parseListItems(section) {
  if (!section) return []
  const items = []
  let current = null
  const flush = () => {
    if (current && normalize(current.text)) items.push({ text: normalize(current.text), line: current.line })
    current = null
  }
  for (const line of section.lines) {
    if (line.fence) continue
    const match = line.text.match(/^\s*(?:[-*+]|\d+\.)\s+(.*)$/)
    if (match) {
      flush()
      current = { text: match[1], line: line.number }
    } else if (current && line.text.trim() !== "") {
      current.text += ` ${line.text.trim()}`
    }
  }
  flush()
  if (items.length) return items
  const text = normalize(sectionText(section))
  if (!text || NONE_RE.test(text)) return []
  return [{ text, line: section.line + 1 }]
}

function parseCriteria(section) {
  const criteria = []
  let current = null
  let currentLine = null
  const flush = () => {
    if (current === null) return
    const text = normalize(current)
    if (text) {
      criteria.push({
        id: `AC-${criteria.length + 1}`,
        text,
        text_digest: sha256Digest(text),
        source: { line: currentLine },
      })
    }
    current = null
    currentLine = null
  }
  for (const line of section?.lines ?? []) {
    if (line.fence) continue
    const numbered = line.text.match(/^\s*\d+\.\s+(.*)$/)
    const bullet = line.text.match(/^\s*[-*]\s+(?:\[[ xX]\]\s+)?(.*)$/)
    if (numbered || bullet) {
      flush()
      current = numbered ? numbered[1] : bullet[1]
      currentLine = line.number
    } else if (current !== null && line.text.trim() !== "") {
      current += ` ${line.text.trim()}`
    }
  }
  flush()
  return criteria
}

function logicalBlocks(section) {
  const blocks = []
  let current = null
  const flush = () => {
    if (current && normalize(current.text)) blocks.push({ text: normalize(current.text), line: current.line })
    current = null
  }
  for (const line of section.lines) {
    if (line.fence) {
      flush()
      continue
    }
    const raw = line.text
    const trimmed = raw.trim()
    if (!trimmed || trimmed.startsWith("|") || trimmed.startsWith(">")) {
      flush()
      continue
    }
    const listItem = raw.match(/^\s*(?:[-*+]|\d+\.)\s+(.*)$/)
    if (listItem) {
      flush()
      current = { text: listItem[1], line: line.number }
    } else if (current) {
      current.text += ` ${trimmed}`
    } else {
      current = { text: trimmed, line: line.number }
    }
  }
  flush()
  return blocks
}

function maskNonNormative(text) {
  return String(text)
    .replace(/`[^`]*`/g, (match) => " ".repeat(match.length))
    .replace(/\[[^\]]*\]/g, (match) => " ".repeat(match.length))
    .replace(/\([^()]*\)/g, (match) => " ".repeat(match.length))
}

function modalityOf(text) {
  const match = maskNonNormative(text).match(MODALITY_RE)
  return match ? match[1] : null
}

function hasNormativeContent(clause) {
  const withoutModality = maskNonNormative(clause).replace(
    /\b(MUST NOT|MUST|SHOULD NOT|SHOULD|MAY)\b/g,
    " ",
  )
  return /[A-Za-z0-9]/.test(withoutModality)
}

function clauseTokens(sentence) {
  const tokens = []
  let current = ""
  let inCode = false
  let depth = 0
  for (let i = 0; i < sentence.length; i++) {
    const ch = sentence[i]
    if (ch === "`") {
      inCode = !inCode
      current += ch
      continue
    }
    if (!inCode) {
      if (ch === "(" || ch === "[") depth++
      else if (ch === ")" || ch === "]") depth = Math.max(0, depth - 1)
    }
    if (!inCode && depth === 0) {
      const match = sentence.slice(i).match(/^(\s+(?:and|but|or)\s+|;\s*|,\s+)/i)
      if (match && current.trim()) {
        tokens.push(current, match[1])
        current = ""
        i += match[1].length - 1
        continue
      }
    }
    current += ch
  }
  tokens.push(current)
  return tokens
}

function splitModalClauses(sentence) {
  const tokens = clauseTokens(sentence)
  const clauses = []
  let current = ""
  for (let i = 0; i < tokens.length; i += 2) {
    const fragment = tokens[i] ?? ""
    const separator = i > 0 ? tokens[i - 1] : ""
    if (modalityOf(fragment) && modalityOf(current) && separator) {
      if (normalize(current)) clauses.push(normalize(current))
      current = fragment
    } else {
      current = current ? `${current}${separator || " "}${fragment}` : fragment
    }
  }
  if (normalize(current)) clauses.push(normalize(current))
  return clauses.filter((clause) => modalityOf(clause) && hasNormativeContent(clause))
}

function parseObligations(sections, { path, status, profile }) {
  const obligations = []
  for (const section of sections) {
    if (OBLIGATION_EXCLUDED.has(section.name.toLowerCase())) continue
    for (const block of logicalBlocks(section)) {
      const content = block.text.replace(/^(?:[-*+]|\d+\.)\s+(?:\[[ xX]\]\s+)?/, "")
      for (const rawSentence of content.split(/(?<=[.!?])\s+/)) {
        const sentence = normalize(rawSentence)
        if (!sentence) continue
        for (const quote of splitModalClauses(sentence)) {
          const modality = modalityOf(quote)
          if (!modality) continue
          const condition = quote.match(/^When ([^,]+), /)
          obligations.push({
            id: `OB-${obligations.length + 1}`,
            modality,
            quote,
            text_digest: sha256Digest(quote),
            source: { path, section: section.name, line: block.line },
            authority: { kind: "spec", status: status ?? "unknown" },
            applicability: { condition: condition ? condition[1].trim() : null, profile },
            verification: {
              criteria: [...new Set(quote.match(/\bAC-\d+\b/g) ?? [])],
            },
          })
        }
      }
    }
  }
  return obligations
}

function parseQuestions(section) {
  const questions = []
  for (const item of parseListItems(section)) {
    let text = normalize(item.text)
    let blocking = true
    const marker = text.match(/^\[(blocking|non-blocking)\]\s*/i)
    if (marker) {
      blocking = marker[1].toLowerCase() === "blocking"
      text = normalize(text.slice(marker[0].length))
    }
    let depends = []
    const dependsMatch = text.match(/\(depends on ([^)]+)\)/i)
    if (dependsMatch) {
      depends = dependsMatch[1]
        .split(/[,\s]+/)
        .filter((token) => /^Q-\d+$/i.test(token))
        .map((token) => token.toUpperCase())
      text = normalize(text.replace(dependsMatch[0], ""))
    }
    questions.push({
      id: `Q-${questions.length + 1}`,
      text,
      blocking,
      depends_on: depends,
      source: { line: item.line },
    })
  }
  return questions
}

function parseAcceptedRisks(section) {
  const risks = []
  for (const item of parseListItems(section)) {
    const text = normalize(item.text)
    const ownerMatch = text.match(/\bowner\s*:\s*([^;]+)/i)
    const scopeMatch = text.match(/\bscope\s*:\s*([^;]+)/i)
    const cleanLabel = (value) => normalize(value).replace(/[\s.;]+$/g, "")
    const owner = ownerMatch ? cleanLabel(ownerMatch[1]) : null
    const scope = scopeMatch ? cleanLabel(scopeMatch[1]) : null
    const statement = normalize(
      text
        .replace(/\bowner\s*:\s*[^;]+/gi, "")
        .replace(/\bscope\s*:\s*[^;]+/gi, "")
        .replace(/[;\s]+$/g, ""),
    )
    risks.push({
      id: `R-${risks.length + 1}`,
      statement,
      owner: owner || null,
      scope: scope || null,
      source: { line: item.line },
    })
  }
  return risks
}

function findQuestionCycle(questions) {
  const byId = new Map(questions.map((question) => [question.id, question]))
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
  for (const question of questions) {
    if (!color.has(question.id)) {
      const cycle = visit(question.id)
      if (cycle) return cycle
    }
  }
  return null
}

/**
 * Project existing spec Markdown/frontmatter into a SpecContract.
 * Deterministic and pure; the input string and frontmatter are not mutated.
 */
export function projectSpecContract(text, { path = "spec" } = {}) {
  const parsed = parseFrontmatter(text)
  if (parsed.error) throw new Error(`spec contract: ${parsed.error}`)
  const data = parsed.data
  const profileName = data.profile === undefined || data.profile === null || data.profile === "" ? DEFAULT_PROFILE : data.profile
  if (typeof profileName !== "string" || !VALID_PROFILES.has(profileName)) {
    throw new Error(
      `spec contract: invalid profile ${JSON.stringify(profileName)}; use ${[...VALID_PROFILES].join(", ")}`,
    )
  }
  const { lines, start } = bodyLines(text)
  const sections = parseSections(lines, start)
  const outcomeSection = findSection(sections, "User Outcome")
  const purposeSection = findSection(sections, "Purpose")
  const outcomeText = sectionText(outcomeSection) || sectionText(purposeSection)
  const outcomeName = sectionText(outcomeSection) ? "User Outcome" : sectionText(purposeSection) ? "Purpose" : null
  const scopeText = sectionText(findSection(sections, "Scope"))
  const nonGoalsText = sectionText(findSection(sections, "Non-Goals"))
  const dataText = sectionText(findSection(sections, "Data"))
  const spec = {
    id: typeof data.id === "string" ? data.id : null,
    title: typeof data.title === "string" ? data.title : null,
    status: typeof data.status === "string" ? data.status : null,
    path,
    digest: sha256Digest(text),
  }
  return {
    schema_version: SPEC_CONTRACT_SCHEMA_VERSION,
    producer: { ...CONTRACT_PRODUCER },
    spec,
    profile: { name: profileName, declared: data.profile !== undefined && data.profile !== null && data.profile !== "" },
    outcome: { present: Boolean(outcomeText), section: outcomeName, text: outcomeText },
    scope: { present: Boolean(scopeText), text: scopeText },
    non_goals: { present: Boolean(nonGoalsText), text: nonGoalsText },
    data: { present: Boolean(dataText), text: dataText },
    criteria: parseCriteria(findSection(sections, "Acceptance Criteria")),
    obligations: parseObligations(sections, { path, status: spec.status, profile: profileName }),
    questions: parseQuestions(findSection(sections, "Open Questions")),
    accepted_risks: parseAcceptedRisks(findSection(sections, "Accepted Risks")),
    dependencies: {
      depends_on: asListForCorpus(data.depends_on),
      blocks: asListForCorpus(data.blocks),
    },
    source_docs: asListForCorpus(data.source_docs),
    related_decisions: asListForCorpus(data.related_decisions),
  }
}

function assertContract(contract) {
  if (!contract || typeof contract !== "object" || contract.schema_version !== SPEC_CONTRACT_SCHEMA_VERSION) {
    throw new Error("spec readiness requires a versioned spec contract")
  }
}

/**
 * Evaluate proportional spec readiness. Never writes or changes status.
 */
export function evaluateSpecReadiness(contract) {
  assertContract(contract)
  const findings = []
  const add = (level, code, message, ref = null) => {
    findings.push({ level, code, message, ...(ref ? { ref } : {}) })
  }

  if (!normalize(contract.spec?.id)) add("incomplete", "spec-id-missing", "spec id is missing")
  if (!contract.outcome?.present || !normalize(contract.outcome.text)) {
    add("incomplete", "outcome-missing", "User Outcome or Purpose is missing or empty")
  }
  if (!contract.scope?.present || !normalize(contract.scope.text)) {
    add("incomplete", "scope-missing", "Scope is missing or empty")
  }
  if (!Array.isArray(contract.criteria) || contract.criteria.length === 0) {
    add("incomplete", "criteria-missing", "Acceptance Criteria has no verifiable item")
  } else {
    for (const criterion of contract.criteria) {
      if (!normalize(criterion.text)) {
        add("incomplete", "criterion-empty", `${criterion.id ?? "AC"} has no text`, criterion.id ?? null)
      }
    }
  }

  const questions = Array.isArray(contract.questions) ? contract.questions : []
  const byId = new Map(questions.map((question) => [question.id, question]))
  for (const question of questions) {
    if (question.blocking) {
      add("blocked", "blocking-question", `${question.id} is an unresolved blocking question`, question.id)
    } else {
      add("info", "non-blocking-question", `${question.id} is open and non-blocking`, question.id)
    }
    for (const dep of question.depends_on ?? []) {
      if (!byId.has(dep)) {
        add("blocked", "question-dependency-unknown", `${question.id} depends on unknown question ${dep}`, question.id)
      }
    }
  }
  const cycle = findQuestionCycle(questions)
  if (cycle) add("blocked", "question-cycle", `question dependency cycle: ${cycle.join(" -> ")}`)

  for (const risk of contract.accepted_risks ?? []) {
    if (!normalize(risk.owner)) add("blocked", "risk-missing-owner", `${risk.id} has no accepted-risk owner`, risk.id)
    if (!normalize(risk.scope)) add("blocked", "risk-missing-scope", `${risk.id} has no accepted-risk scope`, risk.id)
  }

  const profile = contract.profile?.name ?? DEFAULT_PROFILE
  if (profile === "spike" && questions.length === 0) {
    add("incomplete", "spike-question-missing", "spike profile needs at least one recorded question")
  }
  if (profile === "data-migration" && (!contract.data?.present || !normalize(contract.data.text))) {
    add("incomplete", "data-section-missing", "data-migration profile needs a non-empty Data section")
  }

  const hasBlockingFinding = () => findings.some((f) => f.level === "blocked" || f.level === "incomplete")
  if (contract.spec?.status === "ready" && hasBlockingFinding()) {
    add("blocked", "status-ready-unmet", "spec claims status: ready but readiness is not ready")
  }

  const status = findings.some((f) => f.level === "blocked")
    ? "blocked"
    : findings.some((f) => f.level === "incomplete")
      ? "incomplete"
      : "ready"

  return {
    schema_version: READINESS_SCHEMA_VERSION,
    producer: { ...READINESS_PRODUCER },
    contract_digest: digestOf(contract),
    spec: {
      id: contract.spec?.id ?? null,
      status: contract.spec?.status ?? null,
      digest: contract.spec?.digest ?? null,
      path: contract.spec?.path ?? null,
    },
    profile,
    status,
    findings,
    blocking_questions: questions.filter((question) => question.blocking).map((question) => question.id),
    open_questions: questions.map((question) => ({
      id: question.id,
      blocking: question.blocking,
      depends_on: [...(question.depends_on ?? [])],
    })),
    accepted_risks: (contract.accepted_risks ?? []).map((risk) => ({
      id: risk.id,
      owner: risk.owner,
      scope: risk.scope,
    })),
    authorization: false,
  }
}

function assertReadiness(report) {
  if (!report || typeof report !== "object" || report.schema_version !== READINESS_SCHEMA_VERSION) {
    throw new Error("renderSpecReadiness requires a versioned readiness report")
  }
}

export function renderSpecContract(contract) {
  assertContract(contract)
  const lines = [
    `SpecContract ${contract.spec.id ?? "(no id)"} — ${contract.spec.title ?? ""}`.trim(),
    `status: ${contract.spec.status ?? "unknown"} | profile: ${contract.profile.name} | digest: ${contract.spec.digest}`,
    `criteria: ${contract.criteria.length} | obligations: ${contract.obligations.length} | questions: ${contract.questions.length} | accepted risks: ${contract.accepted_risks.length}`,
  ]
  for (const criterion of contract.criteria) lines.push(`${criterion.id}: ${criterion.text}`)
  for (const obligation of contract.obligations) {
    const condition = obligation.applicability.condition ? ` when ${obligation.applicability.condition}` : ""
    lines.push(`${obligation.id} [${obligation.modality}]${condition}: ${obligation.quote}`)
  }
  for (const question of contract.questions) {
    const marker = question.blocking ? "blocking" : "non-blocking"
    const deps = question.depends_on.length ? ` depends on ${question.depends_on.join(", ")}` : ""
    lines.push(`${question.id} [${marker}]${deps}: ${question.text}`)
  }
  for (const risk of contract.accepted_risks) {
    lines.push(`${risk.id} accepted risk: owner ${risk.owner ?? "(missing)"} scope ${risk.scope ?? "(missing)"}`)
  }
  return `${lines.join("\n")}\n`
}

export function renderSpecReadiness(report) {
  assertReadiness(report)
  const lines = [
    `SpecReadiness ${report.spec.id ?? "(no id)"}: ${report.status.toUpperCase()}`,
    `profile: ${report.profile} | digest: ${report.spec.digest ?? "unknown"} | authorization: false`,
  ]
  for (const finding of report.findings) {
    const ref = finding.ref ? ` (${finding.ref})` : ""
    lines.push(`[${finding.level}] ${finding.code}${ref} — ${finding.message}`)
  }
  if (report.findings.length === 0) lines.push("no findings")
  return `${lines.join("\n")}\n`
}
