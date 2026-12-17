// decision-integrity.mjs — pure DecisionRecord, glossary and ADR model
// (SPEC-0146 / #40 remaining).
//
// Accepted decisions require explicit human authority and a recorded trade-off;
// candidates, hypotheses, trivial/reversible choices and unconfirmed glossary
// terms never become accepted artifacts. ADR supersession and index updates are
// planned deterministically and applied atomically by adr-transaction.mjs.
//
// No filesystem, network, clock, model or writes.

export const SCHEMA_VERSION = "1.0.0"
export const PRODUCER = Object.freeze({ name: "decision-integrity", version: "1.0.0" })
export const ACCEPTED_STATUS = "accepted"
export const GLOSSARY_STATUSES = Object.freeze(["accepted"])
export const CANDIDATE_STATUSES = Object.freeze(["candidate", "proposed", "open", "draft", "unconfirmed"])
export const HYPOTHESIS_STATUSES = Object.freeze(["hypothesis"])

const isObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value)
const nonEmpty = (value) => typeof value === "string" && value.trim().length > 0
const normalize = (value) => String(value ?? "").replace(/\s+/g, " ").trim()
const add = (findings, level, code, path, message) => findings.push({ level, code, path, message })
const error = (findings, code, path, message) => add(findings, "error", code, path, message)
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const ADR_ID_RE = /^ADR-\d{4}$/
const ADR_FILE_RE = /^ADR-(\d{4})-[a-z0-9-]+\.md$/

function slugify(value) {
  const slug = String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  return slug || "decision"
}

function normalizeAlternatives(value, findings) {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value)) {
    error(findings, "invalid-alternatives", "alternatives", "alternatives must be an array")
    return []
  }
  const out = []
  for (let index = 0; index < value.length; index++) {
    const entry = value[index]
    if (typeof entry === "string" && nonEmpty(entry)) out.push({ option: normalize(entry), reason: "" })
    else if (isObject(entry) && nonEmpty(entry.option)) {
      out.push({
        option: normalize(entry.option),
        reason: nonEmpty(entry.reason) ? normalize(entry.reason) : "",
      })
    } else {
      error(findings, "invalid-alternatives", `alternatives[${index}]`, "each alternative needs option and optional reason")
    }
  }
  return out
}

/**
 * Validate an accepted DecisionRecord candidate. Pure; returns {ok, findings, record}
 * with a normalized copy (never mutating the input).
 */
export function validateDecisionRecord(record, { date = null } = {}) {
  const findings = []
  if (!isObject(record)) {
    error(findings, "malformed-record", "record", "DecisionRecord must be an object")
    return { ok: false, findings, record: null }
  }
  const status = normalize(record.status).toLowerCase()
  const kind = normalize(record.kind ?? record.type).toLowerCase()
  if (CANDIDATE_STATUSES.includes(status) || CANDIDATE_STATUSES.includes(kind)) {
    error(findings, "candidate-not-decision", "status", "a candidate, proposed or open option is not a DecisionRecord")
  } else if (HYPOTHESIS_STATUSES.includes(status) || HYPOTHESIS_STATUSES.includes(kind)) {
    error(findings, "hypothesis-not-decision", "status", "a hypothesis is not a DecisionRecord")
  } else if (status !== ACCEPTED_STATUS) {
    error(findings, "unaccepted-status", "status", "DecisionRecord status must be accepted")
  }
  const title = nonEmpty(record.title) ? normalize(record.title) : nonEmpty(record.question) ? normalize(record.question) : ""
  if (!title) error(findings, "missing-question", "title", "DecisionRecord needs a title or question")
  const context = nonEmpty(record.context) ? normalize(record.context) : ""
  if (!context) error(findings, "missing-context", "context", "DecisionRecord needs context (the forces that made it a choice)")
  const decision = nonEmpty(record.decision) ? normalize(record.decision) : ""
  if (!decision) error(findings, "missing-decision", "decision", "DecisionRecord needs the chosen decision")
  const tradeoff = nonEmpty(record.tradeoff) ? normalize(record.tradeoff) : ""
  if (!tradeoff) error(findings, "missing-tradeoff", "tradeoff", "DecisionRecord needs what was traded away or the consequences")
  if (record.authority !== "human") {
    error(findings, "missing-human-authority", "authority", "a model, assistant, inference or silence never creates a decision")
  }
  const approvedBy = nonEmpty(record.approved_by) ? normalize(record.approved_by) : ""
  const source = nonEmpty(record.source) ? normalize(record.source) : ""
  if (!approvedBy || !source) {
    error(findings, "missing-provenance", "provenance", "an accepted decision needs approved_by and source provenance")
  }
  if (record.trivial === true || (record.reversible === true && record.consequential !== true)) {
    error(findings, "ceremony-not-needed", "reversible", "a trivial or reversible local choice does not need an ADR")
  }
  const decisionDate = date ?? record.date ?? null
  if (decisionDate !== null && (!nonEmpty(decisionDate) || !DATE_RE.test(String(decisionDate)))) {
    error(findings, "invalid-date", "date", "date must be YYYY-MM-DD")
  }
  if (record.supersedes !== undefined && record.supersedes !== null && !ADR_ID_RE.test(String(record.supersedes))) {
    error(findings, "invalid-supersedes", "supersedes", "supersedes must be ADR-NNNN")
  }
  const alternatives = normalizeAlternatives(record.alternatives, findings)
  const normalized = {
    title,
    slug: nonEmpty(record.slug) ? slugify(record.slug) : slugify(title),
    status: ACCEPTED_STATUS,
    context,
    decision,
    tradeoff,
    alternatives,
    authority: "human",
    approved_by: approvedBy,
    source,
    ...(record.supersedes ? { supersedes: String(record.supersedes) } : {}),
    ...(decisionDate ? { date: String(decisionDate) } : {}),
  }
  return { ok: !findings.some((item) => item.level === "error"), findings, record: normalized }
}

/**
 * Validate one glossary term proposal. Accepted terms need meaning, status
 * accepted, human confirmation and provenance; candidates/hypotheses fail.
 */
export function validateGlossaryTerm(entry) {
  const findings = []
  if (!isObject(entry)) {
    error(findings, "malformed-glossary-term", "term", "glossary term must be an object")
    return { ok: false, findings, term: null }
  }
  const term = nonEmpty(entry.term) ? normalize(entry.term) : ""
  if (!term) error(findings, "missing-glossary-term", "term", "glossary term needs a term name")
  const status = nonEmpty(entry.status) ? normalize(entry.status).toLowerCase() : ""
  if (status === "candidate" || status === "proposed" || status === "unconfirmed") {
    error(findings, "candidate-not-accepted", "status", "a candidate term never enters the accepted glossary")
  } else if (status === "hypothesis") {
    error(findings, "hypothesis-not-accepted", "status", "a hypothesis never enters the accepted glossary")
  } else if (status !== "accepted") {
    error(findings, "unaccepted-glossary-term", "status", "glossary term status must be accepted")
  }
  const meaning = nonEmpty(entry.meaning) ? normalize(entry.meaning) : ""
  if (!meaning) error(findings, "missing-glossary-meaning", "meaning", "glossary term needs a confirmed meaning")
  const provenance = isObject(entry.provenance) ? entry.provenance : null
  const confirmedBy = provenance && nonEmpty(provenance.confirmed_by) ? normalize(provenance.confirmed_by) : ""
  const source = provenance && nonEmpty(provenance.source) ? normalize(provenance.source) : ""
  if (!provenance || provenance.authority !== "human" || !confirmedBy || !source) {
    error(findings, "missing-glossary-provenance", "provenance", "accepted glossary term needs human confirmation and provenance")
  }
  if (!term) return { ok: false, findings, term: null }
  const normalized = {
    term,
    meaning,
    status: ACCEPTED_STATUS,
    provenance: { authority: "human", confirmed_by: confirmedBy, source },
    ...(entry.avoids !== undefined ? { avoids: normalize(entry.avoids) } : {}),
  }
  return { ok: !findings.some((item) => item.level === "error"), findings, term: normalized }
}

/** Parse the accepted glossary Markdown form: `**Term**: meaning` blocks. */
export function parseGlossary(markdown) {
  const lines = String(markdown ?? "").split(/\r?\n/)
  const terms = []
  let current = null
  const flush = () => {
    if (!current) return
    const meaningLines = current.body.filter(
      (line) => line.trim() && !/^_Avoid_:/i.test(line.trim()) && !/^_Status_:/i.test(line.trim()) && !/^_Provenance_:/i.test(line.trim()),
    )
    const avoidsLine = current.body.find((line) => /^_Avoid_:/i.test(line.trim())) ?? ""
    const statusLine = current.body.find((line) => /^_Status_:/i.test(line.trim())) ?? ""
    const provenanceLine = current.body.find((line) => /^_Provenance_:/i.test(line.trim())) ?? ""
    let status = (statusLine.replace(/^_Status_:\s*/i, "").trim() || "accepted").toLowerCase()
    if (status === "proposed" || status === "unconfirmed") status = "candidate"
    terms.push({
      term: current.term,
      meaning: normalize(meaningLines.join(" ")),
      avoids: normalize(avoidsLine.replace(/^_Avoid_:\s*/i, "")),
      status,
      provenance: normalize(provenanceLine.replace(/^_Provenance_:\s*/i, "")),
      line: current.line,
    })
    current = null
  }
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index]
    const match = line.match(/^\*\*(.+?)\*\*:\s*(.*)$/)
    if (match) {
      flush()
      current = { term: normalize(match[1]), body: [match[2]], line: index + 1 }
      continue
    }
    if (/^#{1,6}\s/.test(line.trim())) {
      flush()
      continue
    }
    if (current) {
      if (!line.trim()) flush()
      else current.body.push(line)
    }
  }
  flush()
  return terms
}

/** Validate an accepted glossary document: accepted-only, meaningful, unique. */
export function validateGlossaryDocument(markdown) {
  const findings = []
  const parsed = parseGlossary(markdown)
  if (parsed.length === 0) error(findings, "missing-glossary-terms", "glossary", "glossary has no accepted terms")
  const seen = new Map()
  const terms = []
  for (const entry of parsed) {
    const path = `terms.${entry.term}`
    if (entry.status === "candidate") error(findings, "candidate-not-accepted", path, `${entry.term} is a candidate term`)
    else if (entry.status === "hypothesis") error(findings, "hypothesis-not-accepted", path, `${entry.term} is a hypothesis`)
    else if (!GLOSSARY_STATUSES.includes(entry.status)) error(findings, "unaccepted-glossary-term", path, `${entry.term} has status ${entry.status}`)
    if (!entry.meaning) error(findings, "missing-glossary-meaning", path, `${entry.term} has no meaning`)
    if (entry.provenance && !/^human\b/i.test(entry.provenance)) {
      error(findings, "missing-glossary-provenance", path, `${entry.term} provenance must name human confirmation`)
    }
    const key = entry.term.toLowerCase()
    if (seen.has(key)) error(findings, "duplicate-glossary-term", path, `${entry.term} appears more than once`)
    seen.set(key, (seen.get(key) ?? 0) + 1)
    terms.push({ term: entry.term, status: entry.status, line: entry.line })
  }
  return { ok: !findings.some((item) => item.level === "error"), findings, terms }
}

/** Next ADR number from existing filenames (`ADR-NNNN-*.md`), or 1. */
export function nextAdrNumber(files) {
  const names = Array.isArray(files) ? files : Object.keys(isObject(files) ? files : {})
  let max = 0
  for (const name of names) {
    const match = String(name).match(ADR_FILE_RE)
    if (match) max = Math.max(max, Number(match[1]))
  }
  return max + 1
}

/** Read the status line of an ADR Markdown document. */
export function parseAdrStatus(markdown) {
  const text = String(markdown ?? "")
  const match = text.match(/^\s*[-*]\s*\*\*Status:?\*\*\s*(?:—|:|-)?\s*(.+?)\s*$/m)
  if (!match) return { status: "unknown", raw: null, superseded_by: null }
  const raw = normalize(match[1])
  const lower = raw.toLowerCase()
  const superseded = lower.match(/^superseded by (adr-\d{4})$/i)
  if (superseded) return { status: "superseded", raw, superseded_by: superseded[1].toUpperCase() }
  if (lower === "accepted") return { status: "accepted", raw, superseded_by: null }
  return { status: lower || "unknown", raw, superseded_by: null }
}

/** Replace only the status line value, preserving the document every other byte. */
export function setAdrStatus(markdown, newStatus) {
  const text = String(markdown ?? "")
  const pattern = /^(\s*[-*]\s*\*\*Status:?\*\*\s*(?:—|:|-)?\s*)(.+?)\s*$/m
  if (!pattern.test(text)) throw new Error("ADR has no status line")
  return text.replace(pattern, `$1${newStatus}`)
}

function oneLine(value) {
  return normalize(value).replace(/\|/g, "\\|")
}

export function renderAdr({ number, input, date }) {
  const id = `ADR-${String(number).padStart(4, "0")}`
  const parts = [
    `# ${id}: ${input.title}`,
    "",
    `- **Status:** Accepted`,
    `- **Date:** ${date ?? input.date}`,
    `- **Authority:** human — ${input.approved_by}`,
    `- **Source:** ${input.source}`,
    "",
    "## Context",
    "",
    input.context,
    "",
    "## Decision",
    "",
    input.decision,
  ]
  if (input.alternatives.length > 0) {
    parts.push("", "## Alternatives considered", "")
    for (const alternative of input.alternatives) {
      parts.push(alternative.reason ? `- **${alternative.option}:** ${alternative.reason}` : `- **${alternative.option}**`)
    }
  }
  parts.push("", "## Consequences", "", input.tradeoff, "")
  return parts.join("\n")
}

export function renderIndexRow({ existingIndex, number, fileName, input }) {
  const id = `ADR-${String(number).padStart(4, "0")}`
  const linked = /\]\(ADR-\d{4}-[^)]+\)/.test(String(existingIndex ?? ""))
  if (linked) return `| [${id}](${fileName}) | Accepted | ${oneLine(input.decision)} |`
  return `| ${id} | ${oneLine(input.title)} | accepted |`
}

/**
 * Plan one ADR recording transaction over a map of decisions-directory files.
 * Pure: returns {ok, findings, plan} and never writes.
 */
export function planAdrRecording({ files, input, date = null } = {}) {
  const findings = []
  const map = isObject(files) ? files : null
  if (!map) error(findings, "malformed-files", "files", "files must map decisions-directory filenames to text")
  const validated = validateDecisionRecord(input, { date })
  findings.push(...validated.findings)
  if (!nonEmpty(date) && !nonEmpty(input?.date)) {
    error(findings, "missing-date", "date", "ADR recording needs a YYYY-MM-DD date")
  }
  const index = map && typeof map["README.md"] === "string" ? map["README.md"] : null
  if (!index) error(findings, "missing-index", "README.md", "decisions index README.md is required")
  else if (!/^\|\s*ADR\s*\|/m.test(index)) error(findings, "unappendable-index", "README.md", "decisions index has no ADR table header")
  if (!map || !validated.record) return { ok: false, findings, plan: null }

  const number = nextAdrNumber(Object.keys(map))
  const id = `ADR-${String(number).padStart(4, "0")}`
  const slug = validated.record.slug
  const fileName = `${id}-${slug}.md`
  if (map[fileName] !== undefined) error(findings, "adr-file-exists", fileName, `${fileName} already exists`)

  let supersedesWrite = null
  if (validated.record.supersedes) {
    const target = validated.record.supersedes
    const matches = Object.keys(map).filter((name) => name.startsWith(`${target}-`) && name.endsWith(".md"))
    if (matches.length === 0) error(findings, "missing-supersedes-target", target, `${target} does not exist`)
    else if (matches.length > 1) error(findings, "duplicate-supersedes-target", target, `${target} matches more than one ADR file`)
    else {
      const targetFile = matches[0]
      const status = parseAdrStatus(map[targetFile])
      if (status.status === "superseded") {
        error(findings, "already-superseded", targetFile, `${target} is already superseded by ${status.superseded_by}`)
      } else if (status.status !== "accepted") {
        error(findings, "invalid-supersedes-target", targetFile, `${target} status must be accepted`)
      } else {
        let updated
        try {
          updated = setAdrStatus(map[targetFile], `superseded by ${id}`)
        } catch (cause) {
          error(findings, "invalid-supersedes-target", targetFile, cause.message)
        }
        if (updated !== undefined) {
          const before = map[targetFile].split(/\r?\n/).filter((line) => !/\*\*Status/.test(line)).join("\n")
          const after = updated.split(/\r?\n/).filter((line) => !/\*\*Status/.test(line)).join("\n")
          if (before !== after) error(findings, "supersedes-body-changed", targetFile, "supersession must only change the status line")
          else supersedesWrite = { path: targetFile, content: updated, kind: "update-status", supersedes: target }
        }
      }
    }
  }
  const decisionDate = date ?? validated.record.date
  const newContent = renderAdr({ number, input: validated.record, date: decisionDate })
  let nextIndex = null
  if (index) {
    const row = renderIndexRow({ existingIndex: index, number, fileName, input: validated.record })
    nextIndex = `${index}${index.endsWith("\n") ? "" : "\n"}${row}\n`
    if (!nextIndex.startsWith(index)) error(findings, "unappendable-index", "README.md", "index update must preserve existing rows")
  }
  if (findings.some((item) => item.level === "error")) return { ok: false, findings, plan: null }
  const writes = [{ path: fileName, content: newContent, kind: "create" }]
  if (supersedesWrite) writes.push(supersedesWrite)
  writes.push({ path: "README.md", content: nextIndex, kind: "append-index" })
  return {
    ok: true,
    findings,
    plan: {
      number,
      id,
      slug,
      fileName,
      title: validated.record.title,
      date: decisionDate,
      supersedes: validated.record.supersedes ?? null,
      writes,
    },
  }
}
