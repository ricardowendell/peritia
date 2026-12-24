// glossary.ts — pure accepted-glossary Markdown parser and validator
// (SPEC-0146, extracted by SPEC-0235).
//
// Strict Node 24 native erasable TypeScript. Pure and deterministic: no
// filesystem, process, git, network, clock, randomness, model or dependency
// access; this module imports nothing. It is shared by the typed
// DomainProjection owner and the existing compatibility path
// `scripts/lib/decision-integrity.mjs`.

export type GlossaryEntry = {
  term: string
  meaning: string
  avoids: string
  status: string
  provenance: string
  line: number
}

export type GlossaryFinding = {
  level: "error"
  code: string
  path: string
  message: string
}

export type GlossaryDocumentTerm = {
  term: string
  status: string
  line: number
}

export type GlossaryDocumentReport = {
  ok: boolean
  findings: GlossaryFinding[]
  terms: GlossaryDocumentTerm[]
}

type GlossaryBlock = {
  term: string
  body: string[]
  line: number
}

const normalize = (value: unknown): string => String(value ?? "").replace(/\s+/g, " ").trim()
const add = (
  findings: GlossaryFinding[],
  level: "error",
  code: string,
  path: string,
  message: string,
): void => {
  findings.push({ level, code, path, message })
}
const error = (
  findings: GlossaryFinding[],
  code: string,
  path: string,
  message: string,
): void => add(findings, "error", code, path, message)
const GLOSSARY_STATUSES: ReadonlyArray<string> = Object.freeze(["accepted"])

/** Parse the accepted glossary Markdown form: `**Term**: meaning` blocks. */
export function parseGlossary(markdown: unknown): GlossaryEntry[] {
  const lines = String(markdown ?? "").split(/\r?\n/)
  const terms: GlossaryEntry[] = []
  let current: GlossaryBlock | null = null
  const flush = (): void => {
    if (!current) return
    const block = current
    const meaningLines = block.body.filter(
      (line) =>
        line.trim() &&
        !/^_Avoid_:/i.test(line.trim()) &&
        !/^_Status_:/i.test(line.trim()) &&
        !/^_Provenance_:/i.test(line.trim()),
    )
    const avoidsLine = block.body.find((line) => /^_Avoid_:/i.test(line.trim())) ?? ""
    const statusLine = block.body.find((line) => /^_Status_:/i.test(line.trim())) ?? ""
    const provenanceLine = block.body.find((line) => /^_Provenance_:/i.test(line.trim())) ?? ""
    let status = (statusLine.replace(/^_Status_:\s*/i, "").trim() || "accepted").toLowerCase()
    if (status === "proposed" || status === "unconfirmed") status = "candidate"
    terms.push({
      term: block.term,
      meaning: normalize(meaningLines.join(" ")),
      avoids: normalize(avoidsLine.replace(/^_Avoid_:\s*/i, "")),
      status,
      provenance: normalize(provenanceLine.replace(/^_Provenance_:\s*/i, "")),
      line: block.line,
    })
    current = null
  }
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index] ?? ""
    const match = line.match(/^\*\*(.+?)\*\*:\s*(.*)$/)
    if (match) {
      flush()
      current = {
        term: normalize(match[1] ?? ""),
        body: [match[2] ?? ""],
        line: index + 1,
      }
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
export function validateGlossaryDocument(markdown: unknown): GlossaryDocumentReport {
  const findings: GlossaryFinding[] = []
  const parsed = parseGlossary(markdown)
  if (parsed.length === 0) {
    error(findings, "missing-glossary-terms", "glossary", "glossary has no accepted terms")
  }
  const seen = new Map<string, number>()
  const terms: GlossaryDocumentTerm[] = []
  for (const entry of parsed) {
    const path = `terms.${entry.term}`
    if (entry.status === "candidate") {
      error(findings, "candidate-not-accepted", path, `${entry.term} is a candidate term`)
    } else if (entry.status === "hypothesis") {
      error(findings, "hypothesis-not-accepted", path, `${entry.term} is a hypothesis`)
    } else if (!GLOSSARY_STATUSES.includes(entry.status)) {
      error(findings, "unaccepted-glossary-term", path, `${entry.term} has status ${entry.status}`)
    }
    if (!entry.meaning) {
      error(findings, "missing-glossary-meaning", path, `${entry.term} has no meaning`)
    }
    if (entry.provenance && !/^human\b/i.test(entry.provenance)) {
      error(
        findings,
        "missing-glossary-provenance",
        path,
        `${entry.term} provenance must name human confirmation`,
      )
    }
    const key = entry.term.toLowerCase()
    if (seen.has(key)) {
      error(findings, "duplicate-glossary-term", path, `${entry.term} appears more than once`)
    }
    seen.set(key, (seen.get(key) ?? 0) + 1)
    terms.push({ term: entry.term, status: entry.status, line: entry.line })
  }
  return { ok: !findings.some((item) => item.level === "error"), findings, terms }
}
