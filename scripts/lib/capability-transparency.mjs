// capability-transparency.mjs — static consumer claims stay truthful and linked.
//
// The capability value sheets in `docs/capabilities.md` are Markdown, not a
// registry or generated schema. This module holds the small pure rules that
// check them against the existing repository authorities: `skills.index.json`,
// `docs/cli.md`, the accepted glossary vocabulary, the README host table and
// the local evidence links. Delivered read-only/plan-only surfaces plus
// explicit project-local activation apply/rollback stay available while
// unqualified apply/rollback/installer/registry/distribution/contextual
// activation remain rejected. Nothing here reads a file, calls a model or writes.
//
// A claim block is the table under each `### Consumer claim` heading inside a
// capability section. Its required fields are fixed; availability and evidence
// maturity are separate labels and must use the accepted vocabulary.

import { posix } from "node:path"

export const REQUIRED_CLAIM_FIELDS = Object.freeze([
  "interfaces",
  "prerequisites",
  "observable outcome",
  "effect and authority",
  "recovery and limitations",
  "availability",
  "evidence maturity",
  "provenance",
])

export const AVAILABILITY_VALUES = Object.freeze(["available", "planned", "not available"])

export const EVIDENCE_MATURITY_VALUES = Object.freeze([
  "current",
  "historical",
  "stale",
  "inconclusive",
  "absent",
])

// Canonical priority hosts, displayed as Claude Code in the README table.
export const HOST_PRIORITY = Object.freeze(["OpenCode", "GitHub Copilot CLI", "Claude"])

// These features are unresolved future work in this slice; none may be labelled
// available. Terms are matched case-insensitively as substrings after masking
// the delivered read-only discovery/doctor/plan phrases below.
export const PLANNED_FEATURE_TERMS = Object.freeze([
  "profile",
  "resolver",
  "doctor",
  "registry",
  "distribution",
  "contextual activation",
  "per-project activation",
  "automatic activation",
  "apply",
  "rollback",
  "installer",
  "cli4",
])

// Phrases describing the delivered read-only/plan-only capability surface,
// the delivered first-run init/doctor helpers and the delivered explicit
// project-local activation apply/rollback slice. They are removed before
// planned-term detection so those shipped surfaces can be labelled available
// truthfully, while unqualified profiles/resolver/doctor/apply/rollback/
// installer/registry/distribution/contextual activation remain rejected.
const DELIVERED_TOKEN = "(?:discovery|doctor|list|show|activation\\s+plan)"
const DELIVERED_READ_ONLY_PATTERNS = Object.freeze([
  /\bcli0(?:\s*(?:–|-)\s*cli4)\s+read-only\s+(?:commands|operations)\b/g,
  new RegExp(`\\bread-only\\s+cli4\\s+(?:capability\\s+)?${DELIVERED_TOKEN}(?:\\s*(?:[\\/,]|and)\\s*${DELIVERED_TOKEN})*`, "g"),
  new RegExp(`\\bcli4\\s+read-only\\s+(?:capability\\s+)?${DELIVERED_TOKEN}(?:\\s*(?:[\\/,]|and)\\s*${DELIVERED_TOKEN})*`, "g"),
  new RegExp(`\\bread-only\\s+(?:capability\\s+)?${DELIVERED_TOKEN}(?:\\s*(?:[\\/,]|and)\\s*${DELIVERED_TOKEN})*`, "g"),
  /\bcapability\s+(?:discovery|doctor|list|show)(?:\s*(?:[\/,]|and)\s*(?:discovery|doctor|list|show))*\b/g,
  /\bplan-only\s+(?:capability\s+)?profile\s+(?:model\/resolver|model|resolver)\b/g,
  /\bplan-only\s+capability\s+resolver\b/g,
  /\bactivation\s+plan\b/g,
  /\b(?:explicit(?:ly)?\s+)?(?:authorized\s+)?(?:project-local\s+)?activation\s+(?:apply|rollback)(?:\s*(?:\/|and)\s*(?:apply|rollback))?\b/g,
  /\binit\s*\/\s*doctor(?:\s+first-run)?\b/g,
  /\bperitia\s+(?:init|doctor)\b/g,
  /\bfirst-run\s+(?:init\s*\/\s*doctor|doctor|init)\b/g,
  /\bprofile-first\b/g,
  /\b(?:explicit\s+)?(?:project\s+)?(?:\.peritia\/)?profile(?:\.json)?\s+(?:writer|write)\b/g,
  /\b(?:read-only\s+)?(?:profile-scoped|project-focused)\s+(?:read-only\s+)?(?:project\s+)?doctor\b/g,
  /\bread-only\s+profile-scoped\s+doctor\b/g,
])

// Top-level first-run commands documented beside the noun+verb table.
const TOP_LEVEL_CLI_COMMANDS = new Set(["init", "doctor"])

// Relative Markdown links in these changed documents must resolve.
export const TRANSPARENCY_LINK_DOCS = Object.freeze([
  "README.md",
  "docs/capabilities.md",
  "docs/product/service-blueprint.md",
  "docs/glossary.md",
  "docs/evals/capability-transparency.md",
  "docs/specs/active/SPEC-0161-capability-transparency.md",
])

const finding = (rule, file, line, message, level = "error") => ({
  level,
  rule,
  file,
  line,
  message,
})

const normalizeFieldName = (value) =>
  String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase()

const normalizeToken = (value) =>
  String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase()

const splitRow = (line) => {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "")
  return trimmed.split("|").map((cell) => cell.trim())
}

const isSeparatorRow = (cells) => cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell))

const plainText = (value) =>
  String(value ?? "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/`/g, "")
    .replace(/\*\*|__/g, "")
    .trim()

const normalizeHostName = (value) => {
  const name = plainText(value).replace(/\s+/g, " ").trim().toLowerCase()
  if (name === "opencode") return "OpenCode"
  if (name === "github copilot cli") return "GitHub Copilot CLI"
  if (name === "claude" || name === "claude code") return "Claude"
  return plainText(value)
}

export function parseBacktickTokens(text) {
  const tokens = []
  for (const match of String(text ?? "").matchAll(/`([^`]+)`/g)) {
    tokens.push(match[1].trim())
  }
  return tokens
}

export function parseSkillsIndex(input) {
  const data = typeof input === "string" ? JSON.parse(input) : input
  const skills = []
  for (const scope of Object.values(data?.scopes ?? {})) {
    for (const skill of scope?.skills ?? []) skills.push(String(skill))
  }
  return skills
}

/** All commands documented in `docs/cli.md`, normalised to "noun verb". */
export function parseCliCommands(cliMarkdown) {
  const commands = new Set()
  for (const match of String(cliMarkdown ?? "").matchAll(/`([^`]+)`/g)) {
    const token = match[1].trim()
    if (!/^peritia\s/.test(token)) continue
    const words = token.split(/\s+/)
    const first = words[1]?.toLowerCase()
    if (first && TOP_LEVEL_CLI_COMMANDS.has(first)) {
      commands.add(first)
      continue
    }
    if (words[1] && words[2] && /^[a-z][a-z0-9-]*$/i.test(words[1]) && /^[a-z][a-z0-9-]*$/i.test(words[2])) {
      commands.add(`${words[1].toLowerCase()} ${words[2].toLowerCase()}`)
    }
  }
  return commands
}

export function extractMarkdownLinks(text) {
  const links = []
  const lines = String(text ?? "").split(/\r?\n/)
  lines.forEach((line, index) => {
    for (const match of line.matchAll(/!?\[[^\]]*\]\(([^)]+)\)/g)) {
      const raw = match[1].trim()
      const target = raw.replace(/^<|>$/g, "").split(/\s+(?=["'])/)[0].trim()
      links.push({ target, line: index + 1 })
    }
  })
  return links
}

const isExternalTarget = (target) =>
  /^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("#") || target.startsWith("//")

export function resolveRelativeLink(docPath, target) {
  const clean = target.split("#")[0].split("?")[0].trim()
  if (!clean) return null
  const base = posix.dirname(docPath.replaceAll("\\", "/"))
  return posix.normalize(posix.join(base, clean))
}

export function extractRelativeLinks(text, docPath) {
  const links = []
  for (const link of extractMarkdownLinks(text)) {
    if (isExternalTarget(link.target)) continue
    const resolved = resolveRelativeLink(docPath, link.target)
    if (!resolved) continue
    links.push({ ...link, resolved })
  }
  return links
}

/** Check relative Markdown links with a caller-supplied path-existence callback. */
export function checkRelativeLinks({ documents = [], exists } = {}) {
  const findings = []
  if (typeof exists !== "function") throw new TypeError("checkRelativeLinks requires an exists callback")
  for (const document of documents) {
    const file = document.path
    for (const link of extractRelativeLinks(document.text, file)) {
      if (!exists(link.resolved)) {
        findings.push(
          finding(
            "broken-link",
            file,
            link.line,
            `relative link "${link.target}" resolves to missing path ${link.resolved}`,
          ),
        )
      }
    }
  }
  return findings
}

function markdownSections(markdown) {
  const lines = String(markdown ?? "").split(/\r?\n/)
  const headings = []
  lines.forEach((line, index) => {
    const match = line.match(/^##\s+(.+?)\s*$/)
    if (match) headings.push({ heading: match[1].trim(), line: index + 1, index })
  })
  return headings.map((heading, position) => {
    const next = headings[position + 1]
    const end = next ? next.index : lines.length
    return {
      heading: heading.heading,
      line: heading.line,
      bodyLines: lines.slice(heading.index + 1, end),
    }
  })
}

function parseClaimFields(section) {
  const lines = section.bodyLines
  const marker = lines.findIndex((line) => /^###\s+Consumer claim\s*$/i.test(line.trim()))
  if (marker < 0) return { hasHeading: false, fields: {}, fieldLines: {} }
  let tableStart = -1
  for (let i = marker + 1; i < lines.length; i++) {
    if (/^#{1,6}\s/.test(lines[i].trim())) break
    if (/^\s*\|/.test(lines[i])) {
      tableStart = i
      break
    }
  }
  if (tableStart < 0) return { hasHeading: true, hasTable: false, fields: {}, fieldLines: {} }
  const fields = {}
  const fieldLines = {}
  let headerSeen = false
  for (let i = tableStart; i < lines.length; i++) {
    const line = lines[i]
    if (!/^\s*\|/.test(line)) break
    const cells = splitRow(line)
    if (isSeparatorRow(cells)) continue
    if (!headerSeen) {
      headerSeen = true
      continue
    }
    if (cells.length < 2) continue
    const key = normalizeFieldName(cells[0])
    if (!key) continue
    fields[key] = cells.slice(1).join(" | ").trim()
    fieldLines[key] = section.line + 1 + i
  }
  return { hasHeading: true, hasTable: true, fields, fieldLines }
}

function parseTables(markdown, lineOffset = 0) {
  const lines = String(markdown ?? "").split(/\r?\n/)
  const tables = []
  for (let i = 0; i < lines.length; i++) {
    if (!/^\s*\|/.test(lines[i])) continue
    const startLine = i + 1 + lineOffset
    const rawRows = []
    let j = i
    for (; j < lines.length; j++) {
      if (!/^\s*\|/.test(lines[j])) break
      rawRows.push({ cells: splitRow(lines[j]), line: j + 1 + lineOffset })
    }
    if (rawRows.length === 0) continue
    const header = rawRows[0].cells
    const rows = rawRows.slice(1).filter((row) => !isSeparatorRow(row.cells))
    tables.push({ header, rows, line: startLine })
    i = j - 1
  }
  return tables
}

function hasPlannedTerm(clause) {
  let lower = clause.toLowerCase()
  for (const pattern of DELIVERED_READ_ONLY_PATTERNS) {
    lower = lower.replace(pattern, " ")
  }
  return PLANNED_FEATURE_TERMS.some((term) => lower.includes(term))
}

function hasPositiveAvailability(clause) {
  const lower = String(clause ?? "").toLowerCase()
  const stripped = lower
    .replace(/\bnot\s+available\b/g, " ")
    .replace(/\bunavailable\b/g, " ")
    .replace(/\bno\b[^.;]*?\bavailable\b/g, " ")
  return /\bavailable\b/.test(stripped)
}

const splitClauses = (text) =>
  String(text ?? "")
    .split(/[.;|\n]+/)
    .map((clause) => clause.trim())
    .filter(Boolean)

function validateAvailabilityCell(cell, file, line) {
  const findings = []
  const tokens = parseBacktickTokens(cell).map(normalizeToken)
  if (tokens.length === 0) {
    findings.push(finding("availability-missing", file, line, "availability needs at least one backticked value"))
    return findings
  }
  const invalid = tokens.filter((token) => !AVAILABILITY_VALUES.includes(token))
  if (invalid.length > 0) {
    findings.push(
      finding(
        "availability-invalid",
        file,
        line,
        `unsupported availability value(s): ${invalid.map((token) => `\`${token}\``).join(", ")}; allowed: ${AVAILABILITY_VALUES.join(", ")}`,
      ),
    )
  }
  for (const clause of splitClauses(cell)) {
    if (hasPlannedTerm(clause) && hasPositiveAvailability(clause)) {
      findings.push(
        finding(
          "planned-marked-available",
          file,
          line,
          `planned feature is labelled available: "${clause}"`,
        ),
      )
    }
  }
  return findings
}

function validateMaturityCell(cell, file, line) {
  const findings = []
  const tokens = parseBacktickTokens(cell).map(normalizeToken)
  if (tokens.length === 0) {
    findings.push(
      finding("evidence-maturity-missing", file, line, "evidence maturity needs at least one backticked value"),
    )
    return findings
  }
  const invalid = tokens.filter((token) => !EVIDENCE_MATURITY_VALUES.includes(token))
  if (invalid.length > 0) {
    findings.push(
      finding(
        "evidence-maturity-invalid",
        file,
        line,
        `unsupported evidence maturity value(s): ${invalid.map((token) => `\`${token}\``).join(", ")}; allowed: ${EVIDENCE_MATURITY_VALUES.join(", ")}`,
      ),
    )
  }
  return findings
}

function validateProvenanceCell(cell, file, line) {
  const links = extractMarkdownLinks(cell).filter((link) => link.target && !isExternalTarget(link.target))
  if (links.length === 0) {
    return [finding("provenance-missing-link", file, line, "provenance needs at least one local evidence link")]
  }
  return []
}

function validateCliReferences(text, commands, file, line) {
  const findings = []
  for (const token of parseBacktickTokens(text)) {
    if (!/^peritia\b/i.test(token)) continue
    const words = token.split(/\s+/)
    const first = words[1]?.toLowerCase()
    if (first && TOP_LEVEL_CLI_COMMANDS.has(first)) {
      if (!commands.has(first)) {
        findings.push(
          finding("unknown-cli-command", file, line, `peritia command \`${token}\` is not documented in docs/cli.md`),
        )
      }
      continue
    }
    if (!words[1] || !words[2] || !/^[a-z][a-z0-9-]*$/i.test(words[1]) || !/^[a-z][a-z0-9-]*$/i.test(words[2])) {
      findings.push(finding("unknown-cli-command", file, line, `unrecognised peritia command reference: \`${token}\``))
      continue
    }
    const key = `${words[1].toLowerCase()} ${words[2].toLowerCase()}`
    if (!commands.has(key)) {
      findings.push(
        finding("unknown-cli-command", file, line, `peritia command \`${token}\` is not documented in docs/cli.md`),
      )
    }
  }
  return findings
}

function validateInterfacesCell(cell, skillsSet, commands, file, line) {
  const findings = []
  const skillsClause = cell.match(/(?:^|;)\s*Skills\s*:\s*([^;]*)/i)
  let skillTokens = []
  let explicitNone = false
  if (skillsClause) {
    explicitNone = /\bnone\b/i.test(skillsClause[1])
    skillTokens = parseBacktickTokens(skillsClause[1])
  }
  const cliRefs = parseBacktickTokens(cell).filter((token) => /^peritia\b/i.test(token))
  if (skillTokens.length === 0 && cliRefs.length === 0 && !explicitNone) {
    findings.push(
      finding(
        "interfaces-empty",
        file,
        line,
        "interfaces must name a skill from skills.index.json, a documented peritia command, or explicit none",
      ),
    )
  }
  return findings
}

function checkCoverageMap({
  capabilitiesMarkdown,
  sections,
  skills,
  skillsSet,
  commands,
  file,
}) {
  const findings = []
  const mapSection = sections.find((section) => /^capability and skill coverage map$/i.test(section.heading))
  if (!mapSection) {
    findings.push(
      finding(
        "coverage-map-missing",
        file,
        1,
        "docs/capabilities.md needs a '## Capability and skill coverage map' section",
      ),
    )
    return findings
  }
  const table = parseTables(mapSection.bodyLines.join("\n"), mapSection.line)[0]
  if (!table) {
    findings.push(finding("coverage-map-table-missing", file, mapSection.line, "coverage map has no table"))
    return findings
  }
  const header = table.header.map(normalizeFieldName)
  const capabilityIndex = header.findIndex((cell) => /engineering capability/.test(cell))
  const skillsIndex = header.findIndex((cell) => /^skills\b/.test(cell))
  const availabilityIndex = header.indexOf("availability")
  const maturityIndex = header.indexOf("evidence maturity")
  if (capabilityIndex < 0 || skillsIndex < 0 || availabilityIndex < 0 || maturityIndex < 0) {
    findings.push(
      finding(
        "coverage-map-header",
        file,
        table.line,
        "coverage map needs Engineering capability, Skills, Availability and Evidence maturity columns",
      ),
    )
    return findings
  }
  const covered = new Set()
  const mappedCapabilities = new Set()
  const baseLine = mapSection.line + 1
  for (const row of table.rows) {
    const cells = row.cells
    const capability = plainText(cells[capabilityIndex] ?? "")
    if (capability) mappedCapabilities.add(capability)
    const skillCell = cells[skillsIndex] ?? ""
    for (const token of parseBacktickTokens(skillCell)) {
      const skill = token.trim()
      if (!skillsSet.has(skill)) {
        findings.push(
          finding(
            "coverage-unknown-skill",
            file,
            row.line,
            `coverage map names \`${skill}\`, which is not in skills.index.json`,
          ),
        )
      } else {
        covered.add(skill)
      }
    }
    findings.push(...validateCliReferences(skillCell, commands, file, row.line))
    findings.push(...validateAvailabilityCell(cells[availabilityIndex] ?? "", file, row.line))
    findings.push(...validateMaturityCell(cells[maturityIndex] ?? "", file, row.line))
  }
  for (const skill of skills) {
    if (!covered.has(skill)) {
      findings.push(
        finding("skill-omitted", file, baseLine, `indexed skill \`${skill}\` is omitted from the coverage map`),
      )
    }
  }
  const capabilityHeadings = sections
    .filter((section) => !/^capability and skill coverage map$/i.test(section.heading))
    .map((section) => section.heading)
  for (const heading of capabilityHeadings) {
    if (!mappedCapabilities.has(heading)) {
      findings.push(
        finding(
          "coverage-capability-missing",
          file,
          mapSection.line,
          `capability section "${heading}" is missing from the coverage map`,
        ),
      )
    }
  }
  for (const mapped of mappedCapabilities) {
    if (!capabilityHeadings.includes(mapped)) {
      findings.push(
        finding(
          "coverage-capability-unknown",
          file,
          mapSection.line,
          `coverage map names unknown capability "${mapped}"`,
        ),
      )
    }
  }
  return findings
}

export function checkHostOrder(readmeMarkdown, file = "README.md") {
  const findings = []
  const tables = parseTables(readmeMarkdown)
  const table = tables.find((candidate) => {
    const header = candidate.header.map(normalizeFieldName)
    return header.some((cell) => cell === "host" || cell === "agent") &&
      header.some((cell) => cell === "skills directory")
  })
  if (!table) {
    return [finding("host-table-missing", file, 1, "README integration host table was not found")]
  }
  const header = table.header.map(normalizeFieldName)
  const hostIndex = header.findIndex((cell) => cell === "host" || cell === "agent")
  const priorityIndex = header.indexOf("priority")
  const rows = table.rows.map((row) => ({
    line: row.line,
    host: normalizeHostName(row.cells[hostIndex] ?? ""),
    priority: priorityIndex >= 0 ? plainText(row.cells[priorityIndex] ?? "") : null,
  }))
  const orderedPriorityHosts = rows
    .map((row) => row.host)
    .filter((host) => HOST_PRIORITY.includes(host))
  if (orderedPriorityHosts.length !== HOST_PRIORITY.length) {
    for (const host of HOST_PRIORITY) {
      if (!orderedPriorityHosts.includes(host)) {
        findings.push(finding("host-missing", file, table.line, `README host table omits priority host ${host}`))
      }
    }
  }
  const expected = HOST_PRIORITY.filter((host) => orderedPriorityHosts.includes(host))
  if (orderedPriorityHosts.join("|") !== expected.join("|")) {
    findings.push(
      finding(
        "host-order",
        file,
        table.line,
        `README host priority order is ${orderedPriorityHosts.join(" -> ") || "empty"}; expected ${HOST_PRIORITY.join(" -> ")}`,
      ),
    )
  }
  if (priorityIndex >= 0) {
    for (const row of rows) {
      const expectedPriority = HOST_PRIORITY.indexOf(row.host)
      if (expectedPriority < 0) continue
      const actual = String(row.priority ?? "").trim()
      if (actual !== String(expectedPriority + 1)) {
        findings.push(
          finding(
            "host-priority-mismatch",
            file,
            row.line,
            `host ${row.host} has priority "${actual}", expected "${expectedPriority + 1}"`,
          ),
        )
      }
    }
  }
  return findings
}

function checkPlannedLabels(documents) {
  const findings = []
  for (const { path, text } of documents) {
    const lines = String(text ?? "").split(/\r?\n/)
    lines.forEach((line, index) => {
      for (const clause of splitClauses(line)) {
        if (hasPlannedTerm(clause) && hasPositiveAvailability(clause)) {
          findings.push(
            finding(
              "planned-marked-available",
              path,
              index + 1,
              `planned feature is labelled available: "${clause}"`,
            ),
          )
        }
      }
    })
  }
  return findings
}

/**
 * Pure claim/inventory checks for the static transparency slice.
 * Callers supply the document texts; the CLI reads them from disk.
 */
export function checkTransparency({
  skillsIndex,
  capabilitiesMarkdown = "",
  cliMarkdown = "",
  glossaryMarkdown = "",
  readmeMarkdown = "",
  serviceBlueprintMarkdown = "",
} = {}) {
  const findings = []
  const file = "docs/capabilities.md"
  let skills = []
  try {
    skills = parseSkillsIndex(skillsIndex)
  } catch (error) {
    findings.push(finding("skills-index-invalid", "skills.index.json", 1, `cannot parse skills.index.json: ${error.message}`))
  }
  const skillsSet = new Set(skills)
  const duplicateSkills = skills.filter((skill, index) => skills.indexOf(skill) !== index)
  for (const duplicate of [...new Set(duplicateSkills)]) {
    findings.push(
      finding("skill-duplicate-indexed", "skills.index.json", 1, `skill \`${duplicate}\` appears more than once`),
    )
  }
  const commands = parseCliCommands(cliMarkdown)
  const sections = markdownSections(capabilitiesMarkdown)
  const capabilitySections = sections.filter(
    (section) => !/^capability and skill coverage map$/i.test(section.heading),
  )
  if (capabilitySections.length === 0) {
    findings.push(finding("capabilities-missing", file, 1, "no capability sections found in docs/capabilities.md"))
  }
  findings.push(
    ...checkCoverageMap({
      capabilitiesMarkdown,
      sections,
      skills,
      skillsSet,
      commands,
      file,
    }),
  )
  for (const section of capabilitySections) {
    const parsed = parseClaimFields(section)
    if (!parsed.hasHeading) {
      findings.push(
        finding(
          "claim-block-missing",
          file,
          section.line,
          `capability section "${section.heading}" has no ### Consumer claim block`,
        ),
      )
      continue
    }
    if (parsed.hasTable === false) {
      findings.push(
        finding(
          "claim-table-missing",
          file,
          section.line,
          `capability section "${section.heading}" has no claim table`,
        ),
      )
      continue
    }
    const fields = parsed.fields
    for (const required of REQUIRED_CLAIM_FIELDS) {
      const value = fields[required]
      if (value === undefined) {
        findings.push(
          finding(
            "claim-field-missing",
            file,
            section.line,
            `capability section "${section.heading}" is missing claim field "${required}"`,
          ),
        )
      } else if (!String(value).trim()) {
        findings.push(
          finding(
            "claim-field-empty",
            file,
            parsed.fieldLines[required] ?? section.line,
            `capability section "${section.heading}" has an empty claim field "${required}"`,
          ),
        )
      }
    }
    const fieldLine = (name) => parsed.fieldLines[name] ?? section.line
    if (fields["interfaces"] !== undefined) {
      findings.push(
        ...validateInterfacesCell(
          fields["interfaces"],
          skillsSet,
          commands,
          file,
          fieldLine("interfaces"),
        ),
      )
    }
    if (fields["availability"] !== undefined) {
      findings.push(
        ...validateAvailabilityCell(fields["availability"], file, fieldLine("availability")),
      )
    }
    if (fields["evidence maturity"] !== undefined) {
      findings.push(
        ...validateMaturityCell(fields["evidence maturity"], file, fieldLine("evidence maturity")),
      )
    }
    if (fields["provenance"] !== undefined) {
      findings.push(...validateProvenanceCell(fields["provenance"], file, fieldLine("provenance")))
    }
    const claimText = Object.values(fields).join("\n")
    const reportedSkillTokens = new Set()
    for (const token of parseBacktickTokens(claimText)) {
      if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)+$/.test(token)) continue
      if (skillsSet.has(token) || reportedSkillTokens.has(token)) continue
      reportedSkillTokens.add(token)
      findings.push(
        finding(
          "unknown-skill",
          file,
          section.line,
          `skill \`${token}\` referenced in capability claims is not listed in skills.index.json`,
        ),
      )
    }
    findings.push(...validateCliReferences(claimText, commands, file, fieldLine("interfaces")))
  }
  for (const term of ["**Host**", "**Evidence maturity**"]) {
    if (!String(glossaryMarkdown).includes(term)) {
      findings.push(finding("glossary-missing-term", "docs/glossary.md", 1, `glossary is missing ${term}`))
    }
  }
  for (const value of EVIDENCE_MATURITY_VALUES) {
    if (!new RegExp(`\\b${value}\\b`, "i").test(String(glossaryMarkdown))) {
      findings.push(
        finding(
          "glossary-vocabulary-missing",
          "docs/glossary.md",
          1,
          `glossary does not record evidence maturity value "${value}"`,
        ),
      )
    }
  }
  findings.push(...checkHostOrder(readmeMarkdown, "README.md"))
  findings.push(
    ...checkPlannedLabels([
      { path: "docs/capabilities.md", text: capabilitiesMarkdown },
      { path: "README.md", text: readmeMarkdown },
      { path: "docs/product/service-blueprint.md", text: serviceBlueprintMarkdown },
    ]),
  )
  return findings
}
