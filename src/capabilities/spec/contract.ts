// contract.ts — deterministic projection of spec Markdown and readiness.
//
// The spec Markdown/frontmatter is authoritative (ADR-0005). This module never
// writes, changes status or authorizes execution. It projects stable AC/OB IDs
// bound to the raw spec digest, records blocking questions and accepted risks,
// and reports proportional readiness. No sidecar JSON or new DSL is required.
//
// Pure strict Node 24 native erasable TypeScript (SPEC-0228 / ADR-0016): this
// module imports only the kernel markdown parser, the pure typed `canonical`
// helper and `node:crypto` for deterministic SHA-256. It performs no
// filesystem, process, git, network, wall-clock, randomness or model access.
// The legacy `scripts/lib/spec-contract.mjs` path stays a thin compatibility
// re-export preserving all eleven exports and their runtime behavior.

import { createHash } from "node:crypto"
import { canonical } from "../evidence/contract.ts"
import { asListForCorpus, parseFrontmatter } from "../../kernel/contracts/markdown.ts"

export const SPEC_CONTRACT_SCHEMA_VERSION = "1.0.0"
export const READINESS_SCHEMA_VERSION = "1.0.0"
export const CONTRACT_PRODUCER = Object.freeze({ name: "spec-contract", version: "1.0.0" })
export const READINESS_PRODUCER = Object.freeze({ name: "spec-readiness", version: "1.0.0" })
export const PROFILES = Object.freeze(["trivial", "bug", "feature", "refactor", "spike", "data-migration"])
export const DEFAULT_PROFILE = "standard"
export const MODALITIES: ReadonlyArray<Modality> = Object.freeze([
  "MUST NOT",
  "MUST",
  "SHOULD NOT",
  "SHOULD",
  "MAY",
])

type Modality = "MUST NOT" | "MUST" | "SHOULD NOT" | "SHOULD" | "MAY"

const VALID_PROFILES = new Set<string>([DEFAULT_PROFILE, ...PROFILES])
const OBLIGATION_EXCLUDED = new Set<string>(["acceptance criteria", "open questions", "results", "accepted risks"])
const MODALITY_RE = /\b(MUST NOT|MUST|SHOULD NOT|SHOULD|MAY)\b/
const NONE_RE = /^(?:none|none\.|n\/a|no questions?\.?)$/i

const normalize = (value: unknown): string => String(value ?? "").replace(/\s+/g, " ").trim()
const sha256Digest = (text: unknown): string =>
  `sha256:${createHash("sha256").update(String(text ?? ""), "utf8").digest("hex")}`
const digestOf = (value: unknown): string => sha256Digest(canonical(value))

type RecordLike = Record<string, unknown>

function isRecord(value: unknown): value is RecordLike {
  return typeof value === "object" && value !== null
}

function readOptional(value: unknown, key: string): unknown {
  return isRecord(value) ? value[key] : undefined
}

function readRequired(value: unknown, key: string): unknown {
  if (value === null || value === undefined) {
    throw new TypeError(`Cannot read properties of ${String(value)} (reading '${key}')`)
  }
  return isRecord(value) ? value[key] : undefined
}

function listValues(value: unknown): unknown[] {
  if (value === null || value === undefined) return []
  if (Array.isArray(value)) return value
  if (typeof value === "string") return [...value]
  throw new TypeError("value is not iterable")
}

type SourceLine = { text: string; number: number; fence: boolean }

type Section = { name: string; level: number; line: number; lines: SourceLine[] }

type ListItem = { text: string; line: number }

type Criterion = {
  id: string
  text: string
  text_digest: string
  source: { line: number }
}

type Obligation = {
  id: string
  modality: Modality
  quote: string
  text_digest: string
  source: { path: string; section: string; line: number }
  authority: { kind: "spec"; status: string }
  applicability: { condition: string | null; profile: string }
  verification: { criteria: string[] }
}

type Question = {
  id: string
  text: string
  blocking: boolean
  depends_on: string[]
  source: { line: number }
}

type AcceptedRisk = {
  id: string
  statement: string
  owner: string | null
  scope: string | null
  source: { line: number }
}

type SpecContract = {
  schema_version: string
  producer: { name: string; version: string }
  spec: {
    id: string | null
    title: string | null
    status: string | null
    path: string
    digest: string
  }
  profile: { name: string; declared: boolean }
  outcome: { present: boolean; section: string | null; text: string }
  scope: { present: boolean; text: string }
  non_goals: { present: boolean; text: string }
  data: { present: boolean; text: string }
  criteria: Criterion[]
  obligations: Obligation[]
  questions: Question[]
  accepted_risks: AcceptedRisk[]
  dependencies: { depends_on: string[]; blocks: string[] }
  source_docs: string[]
  related_decisions: string[]
}

type FindingLevel = "blocked" | "incomplete" | "info"

type Finding = {
  level: FindingLevel
  code: string
  message: string
  ref?: unknown
}

type ReadinessStatus = "ready" | "incomplete" | "blocked"

type SpecReadinessReport = {
  schema_version: string
  producer: { name: string; version: string }
  contract_digest: string
  spec: { id: unknown; status: unknown; digest: unknown; path: unknown }
  profile: unknown
  status: ReadinessStatus
  findings: Finding[]
  blocking_questions: unknown[]
  open_questions: { id: unknown; blocking: unknown; depends_on: unknown[] }[]
  accepted_risks: { id: unknown; owner: unknown; scope: unknown }[]
  authorization: false
}

function bodyLines(text: unknown): { lines: string[]; start: number } {
  const lines = String(text ?? "").split(/\r?\n/)
  let start = 0
  const first = lines[0]
  if (first !== undefined && first.trim() === "---") {
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i]
      if (line !== undefined && line.trim() === "---") {
        start = i + 1
        break
      }
    }
  }
  return { lines, start }
}

function parseSections(lines: string[], start: number): Section[] {
  const sections: Section[] = []
  let current: Section | null = null
  let fenced = false
  for (let i = start; i < lines.length; i++) {
    const raw = lines[i]
    if (raw === undefined) continue
    const number = i + 1
    const trimmed = raw.trim()
    if (/^(```|~~~)/.test(trimmed)) {
      fenced = !fenced
      if (current) current.lines.push({ text: raw, number, fence: true })
      continue
    }
    if (!fenced) {
      const heading = raw.match(/^(#{2,6})\s+(.+?)\s*#*\s*$/)
      const hashes = heading?.[1]
      const title = heading?.[2]
      if (hashes !== undefined && title !== undefined) {
        current = { name: title.trim(), level: hashes.length, line: number, lines: [] }
        sections.push(current)
        continue
      }
    }
    if (current) current.lines.push({ text: raw, number, fence: fenced })
  }
  return sections
}

function findSection(sections: Section[], name: string): Section | null {
  const wanted = name.toLowerCase()
  return sections.find((section) => section.name.toLowerCase() === wanted) ?? null
}

function sectionText(section: Section | null | undefined): string {
  if (!section) return ""
  return section.lines
    .filter((line) => !line.fence)
    .map((line) => line.text)
    .join("\n")
    .trim()
}

function parseListItems(section: Section | null | undefined): ListItem[] {
  if (!section) return []
  const items: ListItem[] = []
  let current: ListItem | null = null
  const flush = (): void => {
    if (current && normalize(current.text)) items.push({ text: normalize(current.text), line: current.line })
    current = null
  }
  for (const line of section.lines) {
    if (line.fence) continue
    const match = line.text.match(/^\s*(?:[-*+]|\d+\.)\s+(.*)$/)
    const itemText = match?.[1]
    if (itemText !== undefined) {
      flush()
      current = { text: itemText, line: line.number }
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

function parseCriteria(section: Section | null | undefined): Criterion[] {
  const criteria: Criterion[] = []
  let current: string | null = null
  let currentLine: number | null = null
  const flush = (): void => {
    if (current === null) return
    const text = normalize(current)
    const line = currentLine
    if (text && line !== null) {
      criteria.push({
        id: `AC-${criteria.length + 1}`,
        text,
        text_digest: sha256Digest(text),
        source: { line },
      })
    }
    current = null
    currentLine = null
  }
  const lines = section?.lines ?? []
  for (const line of lines) {
    if (line.fence) continue
    const numbered = line.text.match(/^\s*\d+\.\s+(.*)$/)
    const bullet = line.text.match(/^\s*[-*]\s+(?:\[[ xX]\]\s+)?(.*)$/)
    const numberedText = numbered?.[1]
    const bulletText = bullet?.[1]
    if (numberedText !== undefined || bulletText !== undefined) {
      flush()
      current = numberedText ?? bulletText ?? ""
      currentLine = line.number
    } else if (current !== null && line.text.trim() !== "") {
      current += ` ${line.text.trim()}`
    }
  }
  flush()
  return criteria
}

function logicalBlocks(section: Section): { text: string; line: number }[] {
  const blocks: { text: string; line: number }[] = []
  let current: { text: string; line: number } | null = null
  const flush = (): void => {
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
    const listText = listItem?.[1]
    if (listText !== undefined) {
      flush()
      current = { text: listText, line: line.number }
    } else if (current) {
      current.text += ` ${trimmed}`
    } else {
      current = { text: trimmed, line: line.number }
    }
  }
  flush()
  return blocks
}

function maskNonNormative(text: unknown): string {
  return String(text)
    .replace(/`[^`]*`/g, (match) => " ".repeat(match.length))
    .replace(/\[[^\]]*\]/g, (match) => " ".repeat(match.length))
    .replace(/\([^()]*\)/g, (match) => " ".repeat(match.length))
}

function modalityOf(text: unknown): Modality | null {
  const match = maskNonNormative(text).match(MODALITY_RE)
  const value = match?.[1]
  if (value === undefined) return null
  return MODALITIES.find((item) => item === value) ?? null
}

function hasNormativeContent(clause: unknown): boolean {
  const withoutModality = maskNonNormative(clause).replace(
    /\b(MUST NOT|MUST|SHOULD NOT|SHOULD|MAY)\b/g,
    " ",
  )
  return /[A-Za-z0-9]/.test(withoutModality)
}

function clauseTokens(sentence: string): string[] {
  const tokens: string[] = []
  let current = ""
  let inCode = false
  let depth = 0
  for (let i = 0; i < sentence.length; i++) {
    const ch = sentence[i]
    if (ch === undefined) continue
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
      const separator = match?.[1]
      if (separator !== undefined && current.trim()) {
        tokens.push(current, separator)
        current = ""
        i += separator.length - 1
        continue
      }
    }
    current += ch
  }
  tokens.push(current)
  return tokens
}

function splitModalClauses(sentence: string): string[] {
  const tokens = clauseTokens(sentence)
  const clauses: string[] = []
  let current = ""
  for (let i = 0; i < tokens.length; i += 2) {
    const fragment = tokens[i] ?? ""
    const previous = i > 0 ? tokens[i - 1] : ""
    const separator = previous ?? ""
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

function parseObligations(
  sections: Section[],
  { path, status, profile }: { path: string; status: string | null; profile: string },
): Obligation[] {
  const obligations: Obligation[] = []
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
          const conditionText = condition?.[1]
          obligations.push({
            id: `OB-${obligations.length + 1}`,
            modality,
            quote,
            text_digest: sha256Digest(quote),
            source: { path, section: section.name, line: block.line },
            authority: { kind: "spec", status: status ?? "unknown" },
            applicability: { condition: conditionText !== undefined ? conditionText.trim() : null, profile },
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

function parseQuestions(section: Section | null | undefined): Question[] {
  const questions: Question[] = []
  for (const item of parseListItems(section)) {
    let text = normalize(item.text)
    let blocking = true
    const marker = text.match(/^\[(blocking|non-blocking)\]\s*/i)
    const markerKind = marker?.[1]
    if (marker && markerKind !== undefined) {
      blocking = markerKind.toLowerCase() === "blocking"
      text = normalize(text.slice(marker[0].length))
    }
    let depends: string[] = []
    const dependsMatch = text.match(/\(depends on ([^)]+)\)/i)
    const dependsBody = dependsMatch?.[1]
    if (dependsMatch && dependsBody !== undefined) {
      depends = dependsBody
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

function parseAcceptedRisks(section: Section | null | undefined): AcceptedRisk[] {
  const risks: AcceptedRisk[] = []
  for (const item of parseListItems(section)) {
    const text = normalize(item.text)
    const ownerMatch = text.match(/\bowner\s*:\s*([^;]+)/i)
    const scopeMatch = text.match(/\bscope\s*:\s*([^;]+)/i)
    const cleanLabel = (value: unknown): string => normalize(value).replace(/[\s.;]+$/g, "")
    const ownerValue = ownerMatch?.[1]
    const scopeValue = scopeMatch?.[1]
    const owner = ownerValue !== undefined ? cleanLabel(ownerValue) : null
    const scope = scopeValue !== undefined ? cleanLabel(scopeValue) : null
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

function findQuestionCycle(questions: unknown[]): unknown[] | null {
  const byId = new Map<unknown, unknown>()
  for (const question of questions) byId.set(readRequired(question, "id"), question)
  const color = new Map<unknown, "gray" | "black">()
  const stack: unknown[] = []
  const visit = (id: unknown): unknown[] | null => {
    color.set(id, "gray")
    stack.push(id)
    for (const dep of listValues(readRequired(byId.get(id), "depends_on"))) {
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
    const id = readRequired(question, "id")
    if (!color.has(id)) {
      const cycle = visit(id)
      if (cycle) return cycle
    }
  }
  return null
}

/**
 * Project existing spec Markdown/frontmatter into a SpecContract.
 * Deterministic and pure; the input string and frontmatter are not mutated.
 */
export function projectSpecContract(
  text: unknown,
  { path = "spec" }: { path?: string } = {},
): SpecContract {
  const parsed = parseFrontmatter(text)
  if (parsed.error) throw new Error(`spec contract: ${parsed.error}`)
  const data = parsed.data
  const rawProfile: unknown = data.profile
  const profileName: unknown =
    rawProfile === undefined || rawProfile === null || rawProfile === ""
      ? DEFAULT_PROFILE
      : rawProfile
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
  const outcomeName = sectionText(outcomeSection)
    ? "User Outcome"
    : sectionText(purposeSection)
      ? "Purpose"
      : null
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
    profile: {
      name: profileName,
      declared: rawProfile !== undefined && rawProfile !== null && rawProfile !== "",
    },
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

function requireVersionedContract(contract: unknown): RecordLike {
  if (!isRecord(contract) || contract.schema_version !== SPEC_CONTRACT_SCHEMA_VERSION) {
    throw new Error("spec readiness requires a versioned spec contract")
  }
  return contract
}

/**
 * Evaluate proportional spec readiness. Never writes or changes status.
 */
export function evaluateSpecReadiness(contract: unknown): SpecReadinessReport {
  const view = requireVersionedContract(contract)
  const findings: Finding[] = []
  const add = (level: FindingLevel, code: string, message: string, ref: unknown = null): void => {
    findings.push({ level, code, message, ...(ref ? { ref } : {}) })
  }

  const specView = readOptional(view, "spec")
  if (!normalize(readOptional(specView, "id"))) add("incomplete", "spec-id-missing", "spec id is missing")
  const outcomeView = readOptional(view, "outcome")
  if (!readOptional(outcomeView, "present") || !normalize(readOptional(outcomeView, "text"))) {
    add("incomplete", "outcome-missing", "User Outcome or Purpose is missing or empty")
  }
  const scopeView = readOptional(view, "scope")
  if (!readOptional(scopeView, "present") || !normalize(readOptional(scopeView, "text"))) {
    add("incomplete", "scope-missing", "Scope is missing or empty")
  }
  const criteriaValue = readOptional(view, "criteria")
  if (!Array.isArray(criteriaValue) || criteriaValue.length === 0) {
    add("incomplete", "criteria-missing", "Acceptance Criteria has no verifiable item")
  } else {
    for (const criterion of criteriaValue) {
      if (!normalize(readRequired(criterion, "text"))) {
        const criterionId = readRequired(criterion, "id")
        add("incomplete", "criterion-empty", `${criterionId ?? "AC"} has no text`, criterionId ?? null)
      }
    }
  }

  const questionsValue = readOptional(view, "questions")
  const questions: unknown[] = Array.isArray(questionsValue) ? questionsValue : []
  const byId = new Map<unknown, unknown>()
  for (const question of questions) byId.set(readRequired(question, "id"), question)
  for (const question of questions) {
    const questionId = readRequired(question, "id")
    if (readRequired(question, "blocking")) {
      add("blocked", "blocking-question", `${questionId} is an unresolved blocking question`, questionId)
    } else {
      add("info", "non-blocking-question", `${questionId} is open and non-blocking`, questionId)
    }
    for (const dep of listValues(readRequired(question, "depends_on"))) {
      if (!byId.has(dep)) {
        add("blocked", "question-dependency-unknown", `${questionId} depends on unknown question ${dep}`, questionId)
      }
    }
  }
  const cycle = findQuestionCycle(questions)
  if (cycle) add("blocked", "question-cycle", `question dependency cycle: ${cycle.join(" -> ")}`)

  const risksRaw = readOptional(view, "accepted_risks")
  const risks = listValues(risksRaw)
  for (const risk of risks) {
    const riskId = readRequired(risk, "id")
    if (!normalize(readRequired(risk, "owner"))) {
      add("blocked", "risk-missing-owner", `${riskId} has no accepted-risk owner`, riskId)
    }
    if (!normalize(readRequired(risk, "scope"))) {
      add("blocked", "risk-missing-scope", `${riskId} has no accepted-risk scope`, riskId)
    }
  }

  const profile = readOptional(readOptional(view, "profile"), "name") ?? DEFAULT_PROFILE
  if (profile === "spike" && questions.length === 0) {
    add("incomplete", "spike-question-missing", "spike profile needs at least one recorded question")
  }
  const dataView = readOptional(view, "data")
  if (
    profile === "data-migration" &&
    (!readOptional(dataView, "present") || !normalize(readOptional(dataView, "text")))
  ) {
    add("incomplete", "data-section-missing", "data-migration profile needs a non-empty Data section")
  }

  const hasBlockingFinding = (): boolean =>
    findings.some((finding) => finding.level === "blocked" || finding.level === "incomplete")
  if (readOptional(specView, "status") === "ready" && hasBlockingFinding()) {
    add("blocked", "status-ready-unmet", "spec claims status: ready but readiness is not ready")
  }

  const status: ReadinessStatus = findings.some((finding) => finding.level === "blocked")
    ? "blocked"
    : findings.some((finding) => finding.level === "incomplete")
      ? "incomplete"
      : "ready"

  return {
    schema_version: READINESS_SCHEMA_VERSION,
    producer: { ...READINESS_PRODUCER },
    contract_digest: digestOf(contract),
    spec: {
      id: readOptional(specView, "id") ?? null,
      status: readOptional(specView, "status") ?? null,
      digest: readOptional(specView, "digest") ?? null,
      path: readOptional(specView, "path") ?? null,
    },
    profile,
    status,
    findings,
    blocking_questions: questions
      .filter((question) => readRequired(question, "blocking"))
      .map((question) => readRequired(question, "id")),
    open_questions: questions.map((question) => ({
      id: readRequired(question, "id"),
      blocking: readRequired(question, "blocking"),
      depends_on: [...listValues(readRequired(question, "depends_on"))],
    })),
    accepted_risks: risks.map((risk) => ({
      id: readRequired(risk, "id"),
      owner: readRequired(risk, "owner"),
      scope: readRequired(risk, "scope"),
    })),
    authorization: false,
  }
}

function requireVersionedReadiness(report: unknown): RecordLike {
  if (!isRecord(report) || report.schema_version !== READINESS_SCHEMA_VERSION) {
    throw new Error("renderSpecReadiness requires a versioned readiness report")
  }
  return report
}

export function renderSpecContract(contract: unknown): string {
  const view = requireVersionedContract(contract)
  const spec = readRequired(view, "spec")
  const specId = readRequired(spec, "id")
  const specTitle = readRequired(spec, "title")
  const specStatus = readRequired(spec, "status")
  const specDigest = readRequired(spec, "digest")
  const profile = readRequired(view, "profile")
  const profileName = readRequired(profile, "name")
  const criteria = readRequired(view, "criteria")
  const obligations = readRequired(view, "obligations")
  const questions = readRequired(view, "questions")
  const risks = readRequired(view, "accepted_risks")
  if (
    !Array.isArray(criteria) ||
    !Array.isArray(obligations) ||
    !Array.isArray(questions) ||
    !Array.isArray(risks)
  ) {
    throw new TypeError("spec contract sections must be arrays")
  }
  const lines = [
    `SpecContract ${specId ?? "(no id)"} — ${specTitle ?? ""}`.trim(),
    `status: ${specStatus ?? "unknown"} | profile: ${profileName} | digest: ${specDigest}`,
    `criteria: ${criteria.length} | obligations: ${obligations.length} | questions: ${questions.length} | accepted risks: ${risks.length}`,
  ]
  for (const criterion of criteria) {
    lines.push(`${readRequired(criterion, "id")}: ${readRequired(criterion, "text")}`)
  }
  for (const obligation of obligations) {
    const applicability = readRequired(obligation, "applicability")
    const conditionValue = readRequired(applicability, "condition")
    const condition = conditionValue ? ` when ${conditionValue}` : ""
    lines.push(
      `${readRequired(obligation, "id")} [${readRequired(obligation, "modality")}]${condition}: ${readRequired(obligation, "quote")}`,
    )
  }
  for (const question of questions) {
    const marker = readRequired(question, "blocking") ? "blocking" : "non-blocking"
    const dependsOn = readRequired(question, "depends_on")
    if (!Array.isArray(dependsOn)) throw new TypeError("question depends_on must be an array")
    const deps = dependsOn.length ? ` depends on ${dependsOn.join(", ")}` : ""
    lines.push(`${readRequired(question, "id")} [${marker}]${deps}: ${readRequired(question, "text")}`)
  }
  for (const risk of risks) {
    lines.push(
      `${readRequired(risk, "id")} accepted risk: owner ${readRequired(risk, "owner") ?? "(missing)"} scope ${readRequired(risk, "scope") ?? "(missing)"}`,
    )
  }
  return `${lines.join("\n")}\n`
}

export function renderSpecReadiness(report: unknown): string {
  const view = requireVersionedReadiness(report)
  const spec = readRequired(view, "spec")
  const specId = readRequired(spec, "id")
  const statusValue = readRequired(view, "status")
  if (typeof statusValue !== "string") throw new TypeError("readiness status must be a string")
  const profile = readRequired(view, "profile")
  const specDigest = readRequired(spec, "digest")
  const findings = readRequired(view, "findings")
  if (!Array.isArray(findings)) throw new TypeError("readiness findings must be an array")
  const lines = [
    `SpecReadiness ${specId ?? "(no id)"}: ${statusValue.toUpperCase()}`,
    `profile: ${profile} | digest: ${specDigest ?? "unknown"} | authorization: false`,
  ]
  for (const finding of findings) {
    const refValue = readRequired(finding, "ref")
    const ref = refValue ? ` (${refValue})` : ""
    lines.push(
      `[${readRequired(finding, "level")}] ${readRequired(finding, "code")}${ref} — ${readRequired(finding, "message")}`,
    )
  }
  if (findings.length === 0) lines.push("no findings")
  return `${lines.join("\n")}\n`
}
