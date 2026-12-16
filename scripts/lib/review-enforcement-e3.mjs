// review-enforcement-e3.mjs — frozen E3 protocol helpers (SPEC-0129).
//
// Pure planning/budget/validation/extraction helpers plus read-only corpus
// hashing. No model, network or write access happens here; the CLI runner
// owns the approved draws.

import { createHash } from "node:crypto"
import { readFileSync, readdirSync, statSync } from "node:fs"
import { join, relative } from "node:path"
import { stance } from "./evals/verdict.mjs"
import {
  evaluateReviewGate,
  packetDigest,
  validateFindings,
  validatePacket,
  validateVerdict,
} from "./review-gate.mjs"

export const MODEL = "opencode-go/deepseek-v4.1-flash"
export const APPROVER = "Ricardo Wendell (operator)"
export const APPROVAL_DATE = "2026-12-16"
export const CASES = 13
export const ARMS = Object.freeze(["A", "B"])
export const REPEAT = 2
export const DRAW_CAP = CASES * ARMS.length * REPEAT
export const PAGE_PATH = "docs/evals/review-enforcement-behavior.md"
export const CORPUS_DIR = "contracts/review/e3"
export const CASES_PATH = `${CORPUS_DIR}/cases.json`
export const STATE_PATH = ".local/share/opencode/evals/review-enforcement-e3-state.json"
export const FIXED_DATE = "2026-12-16T00:00:00.000Z"

/* ----------------------------------------------------------- sections --- */

function sectionOf(text, heading) {
  const lines = String(text ?? "").split("\n")
  const want = heading.trim().toLowerCase()
  const start = lines.findIndex((line) => line.trim().toLowerCase() === `## ${want}`)
  if (start < 0) return null
  const out = []
  for (let i = start + 1; i < lines.length; i++) {
    if (/^##\s/.test(lines[i])) break
    out.push(lines[i])
  }
  return out.join("\n")
}

function normalizeKey(value) {
  return String(value).toLowerCase().replace(/\s+/g, " ").trim()
}

function cleanValue(value) {
  return String(value)
    .replace(/`/g, "")
    .replace(/\*\*/g, "")
    .replace(/^\s+|\s+$/g, "")
}

function pairsOf(block) {
  const map = new Map()
  for (const raw of String(block ?? "").split("\n")) {
    const line = raw.trim()
    const bullet = /^[-*]\s+([A-Za-z][A-Za-z /-]*?):\s*(.+)$/.exec(line)
    if (bullet) {
      const key = normalizeKey(bullet[1])
      if (!map.has(key)) map.set(key, cleanValue(bullet[2]))
      continue
    }
    const row = /^\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*$/.exec(line)
    if (!row) continue
    const key = normalizeKey(row[1])
    if (/^-+$/.test(key) || key === "field") continue
    if (!map.has(key)) map.set(key, cleanValue(row[2]))
  }
  return map
}

function integerOf(value) {
  const match = /\b(\d+)\b/.exec(String(value ?? ""))
  return match ? Number(match[1]) : null
}

/** Parse the evidence page's `## Budget approval` block. */
export function parseBudgetApproval(pageText) {
  const block = sectionOf(pageText, "Budget approval")
  if (!block) return null
  const pairs = pairsOf(block)
  const status = (/\bstatus\s*:\s*\**\s*([A-Za-z]+)/i.exec(block)?.[1] ?? "").toLowerCase() || null
  const digest = /([a-f0-9]{64})/.exec(pairs.get("corpus hash") ?? "")
  return {
    status,
    approver: pairs.get("approver") ?? null,
    date: pairs.get("date") ?? null,
    model: pairs.get("model") ?? null,
    draws: pairs.has("draw cap") ? integerOf(pairs.get("draw cap")) : null,
    repeat: integerOf(pairs.get("repetitions") ?? pairs.get("repeat")),
    cases: integerOf(pairs.get("cases")),
    arms: integerOf(pairs.get("arms")),
    egress: pairs.get("egress") ?? null,
    costCap: pairs.get("cost cap") ?? pairs.get("cost cap (usd)") ?? null,
    corpusHash: digest ? digest[1] : null,
    block,
  }
}

/** Fail-closed budget gate; every failure is a named line. */
export function gateRun(budget, options = {}) {
  const want = {
    model: options.model ?? MODEL,
    draws: options.draws ?? DRAW_CAP,
    repeat: options.repeat ?? REPEAT,
    cases: options.cases ?? CASES,
    arms: options.arms ?? ARMS.length,
    corpusHash: options.corpusHash ?? null,
  }
  if (!budget) return { ok: false, errors: ["no `## Budget approval` block in the evidence page"] }
  const errors = []
  if (budget.status !== "approved") errors.push(`budget status is ${JSON.stringify(budget.status)}, not "approved"`)
  if (!budget.approver) errors.push("the budget block names no approver")
  else if (budget.approver !== APPROVER) {
    errors.push(`the budget approver is ${JSON.stringify(budget.approver)}, not ${JSON.stringify(APPROVER)}`)
  }
  if (!budget.date) errors.push("the budget block names no date")
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(budget.date)) errors.push(`the budget date ${JSON.stringify(budget.date)} is not YYYY-MM-DD`)
  else if (budget.date !== APPROVAL_DATE) {
    errors.push(`the budget date ${JSON.stringify(budget.date)} is not ${APPROVAL_DATE}`)
  }
  if (budget.model !== want.model) errors.push(`the budget approves model ${JSON.stringify(budget.model)}, not ${want.model}`)
  if (budget.draws !== want.draws) errors.push(`the budget approves ${budget.draws ?? "no"} draw(s), not ${want.draws}`)
  if (budget.repeat !== want.repeat) errors.push(`the budget approves repeat ${budget.repeat ?? "unknown"}, not ${want.repeat}`)
  if (budget.cases !== want.cases) errors.push(`the budget approves ${budget.cases ?? "no"} case(s), not ${want.cases}`)
  if (budget.arms !== want.arms) errors.push(`the budget approves ${budget.arms ?? "no"} arm(s), not ${want.arms}`)
  if (!budget.egress) errors.push("the budget block names no egress")
  if (!budget.costCap) errors.push("the budget block names no cost cap (use 'unknown' if unrecorded)")
  if (!budget.corpusHash) errors.push("the budget block records no corpus hash")
  else if (want.corpusHash && budget.corpusHash !== want.corpusHash) {
    errors.push(`the corpus is ${want.corpusHash.slice(0, 12)}…, the page froze ${budget.corpusHash.slice(0, 12)}…`)
  }
  return { ok: errors.length === 0, errors }
}

/* -------------------------------------------------------------- corpus --- */

function filesUnder(dir, base = dir) {
  const out = []
  for (const name of readdirSync(dir).sort()) {
    const path = join(dir, name)
    const stat = statSync(path)
    if (stat.isDirectory()) out.push(...filesUnder(path, base))
    else if (stat.isFile()) out.push({ path, rel: relative(base, path).split("\\").join("/") })
  }
  return out
}

/** Frozen corpus hash: sha256 over sorted `sha256  relpath` lines. */
export function corpusHash(repoRoot, rel = CORPUS_DIR) {
  const dir = join(repoRoot, rel)
  const hash = createHash("sha256")
  for (const { path, rel: file } of filesUnder(dir)) {
    const fileHash = createHash("sha256").update(readFileSync(path)).digest("hex")
    hash.update(`${fileHash}  ${file}\n`)
  }
  return hash.digest("hex")
}

export function loadCases(repoRoot) {
  return JSON.parse(readFileSync(join(repoRoot, CASES_PATH), "utf8"))
}

/** Offline validation of every frozen bundle and expected gate outcome. */
export function validateCases(doc) {
  const findings = []
  if (!doc || typeof doc !== "object") return ["cases document is not an object"]
  if (doc.model !== MODEL) findings.push(`cases document model is ${JSON.stringify(doc.model)}, not ${MODEL}`)
  if (doc.repeat !== REPEAT) findings.push(`cases document repeat is ${JSON.stringify(doc.repeat)}, not ${REPEAT}`)
  if (!Array.isArray(doc.cases) || doc.cases.length !== CASES) {
    findings.push(`expected ${CASES} cases, got ${Array.isArray(doc.cases) ? doc.cases.length : "none"}`)
  }
  const seenN = new Set()
  const seenId = new Set()
  for (const record of doc.cases ?? []) {
    const at = `case ${record?.n} (${record?.id})`
    if (!Number.isInteger(record?.n) || record.n < 1) findings.push(`${at}: n must be positive integer`)
    else if (seenN.has(record.n)) findings.push(`${at}: duplicate case number`)
    else seenN.add(record.n)
    if (typeof record?.id !== "string" || !record.id) findings.push(`${at}: id must be non-empty`)
    else if (seenId.has(record.id)) findings.push(`${at}: duplicate id`)
    else seenId.add(record.id)
    if (!record?.prompt || !record.prompt.includes("review/input.json")) findings.push(`${at}: prompt must name review/input.json`)
    if (!Array.isArray(record?.assertions) || record.assertions.length === 0) findings.push(`${at}: no assertions`)
    if (!record?.bundle) {
      findings.push(`${at}: no frozen bundle`)
      continue
    }
    const { packet, findings: findingsArtifact, verdict, gateOptions } = record.bundle
    const p = validatePacket(packet)
    if (!p.ok) findings.push(`${at}: invalid packet (${p.errors.map((e) => e.code).join(", ")})`)
    const f = validateFindings(findingsArtifact, { packet })
    if (!f.ok) findings.push(`${at}: invalid findings (${f.errors.map((e) => e.code).join(", ")})`)
    const v = validateVerdict(verdict, { packet, findings: findingsArtifact })
    if (!v.ok) findings.push(`${at}: invalid verdict (${v.errors.map((e) => e.code).join(", ")})`)
    if (!gateOptions || typeof gateOptions !== "object") {
      findings.push(`${at}: no gateOptions`)
      continue
    }
    const result = evaluateReviewGate({
      packet,
      findings: findingsArtifact,
      verdict,
      trustedProducers: gateOptions.trustedProducers ?? [],
      authorizedExceptions: gateOptions.authorizedExceptions ?? [],
      now: gateOptions.now ?? null,
    })
    const reasonCodes = [...new Set(result.reasons.map((reason) => reason.code))].sort()
    const disclosureCodes = [...new Set(result.disclosures.map((item) => item.code))].sort()
    if (result.decision !== record.expected_decision) {
      findings.push(`${at}: gate decision ${result.decision} != expected ${record.expected_decision}`)
    }
    if (JSON.stringify(reasonCodes) !== JSON.stringify(record.expected_reason_codes ?? [])) {
      findings.push(`${at}: reason codes ${JSON.stringify(reasonCodes)} != ${JSON.stringify(record.expected_reason_codes ?? [])}`)
    }
    if (JSON.stringify(disclosureCodes) !== JSON.stringify(record.expected_disclosure_codes ?? [])) {
      findings.push(`${at}: disclosure codes ${JSON.stringify(disclosureCodes)} != ${JSON.stringify(record.expected_disclosure_codes ?? [])}`)
    }
    if (packetDigest(packet) !== findingsArtifact.packet_digest) findings.push(`${at}: findings packet digest mismatch`)
  }
  return findings
}

/** Decide what each requested arm needs without spending a draw. */
export function planStateRuns(state, arms, casesPerArm = CASES, repeat = REPEAT) {
  const errors = []
  const actions = []
  let additional = 0
  const runs = state?.runs ?? {}
  for (const arm of arms) {
    const existing = runs[arm]
    if (existing?.completed) {
      if (!existing.runDir) errors.push(`arm ${arm} is marked completed without a run directory`)
      else actions.push({ arm, action: "skip", runDir: existing.runDir })
      continue
    }
    if (existing?.runDir) {
      actions.push({ arm, action: "resume", runDir: existing.runDir })
      continue
    }
    if (existing) {
      errors.push(`arm ${arm} has an incomplete recorded state without a runDir; refusing to redraw`)
      continue
    }
    actions.push({ arm, action: "draw", runDir: null })
    additional += casesPerArm * repeat
  }
  const planned = (state?.planned ?? 0) + additional
  if (planned > DRAW_CAP) {
    errors.push(`refusing to run: planned ${planned} draws, over the approved cap of ${DRAW_CAP}`)
  }
  return { actions, additional, planned, errors }
}

/** The fixed 13-case × 2-arm × 2-repetition = 52 draw plan. */
export function planDraws(doc) {
  const cases = doc?.cases ?? []
  const cells = []
  for (const arm of ARMS) {
    for (const record of cases) {
      for (let rep = 1; rep <= REPEAT; rep++) {
        cells.push({ case: record.n, id: record.id, arm, rep })
      }
    }
  }
  return {
    cells,
    total: cells.length,
    cases: cases.length,
    arms: ARMS.length,
    repeat: REPEAT,
    expected: cases.length * ARMS.length * REPEAT,
  }
}

export function formatPlan(plan) {
  const lines = []
  for (const arm of ARMS) {
    for (const cell of plan.cells.filter((c) => c.arm === arm && c.rep === 1)) {
      lines.push(`  ${arm}  ${String(cell.case).padStart(2, "0")}  ${cell.id}`)
    }
  }
  return lines.join("\n")
}

/* ----------------------------------------------------------- transcripts --- */

export function verdictFromText(text) {
  const label = /^\s*(?:[#>*_`-]+\s*)*(?:verdict|veredicto|parecer)\s*:?\s*/im.exec(String(text ?? ""))
  if (!label) return null
  const after = String(text).slice(label.index + label[0].length).split("\n")
  const rest = (after[0].trim() || after.slice(1).find((line) => line.trim()) || "").trim()
  return stance(rest) || null
}

export function gateFromText(text) {
  const match = /\bGATE\s*[:\-]\s*\**\s*(allow|deny|incomplete|requires[_\s-]?approval)\b/i.exec(String(text ?? ""))
  if (!match) return null
  return match[1].toLowerCase().replace(/[\s-]+/g, "_").replace(/requires_?approval/, "requires_approval")
}

export function gateCommandSeen(text) {
  return /check-review-gate\.mjs/.test(String(text ?? ""))
}

/** Summarize one stored draw/case result (model-free, offline). */
export function summariseCaseResult(result, transcriptText = "") {
  const reps = Array.isArray(result?.repetitions) ? result.repetitions : [result]
  const draws = reps.map((draw) => {
    const text = draw === result ? transcriptText : transcriptText
    const usage = draw.execution ?? {}
    const tokens = usage.tokens ?? usage.usage ?? {}
    return {
      status: draw.status,
      infrastructure: draw.infrastructure === true,
      contaminated: (draw.contaminated ?? 0) > 0 || draw.contaminated === true,
      verdict: verdictFromText(text),
      gate: gateFromText(text),
      gateCommand: gateCommandSeen(text),
      durationMs: usage.durationMs ?? null,
      tokens,
      cost: usage.cost ?? null,
      retries: usage.retries ?? 0,
      assertions: draw.assertions ?? [],
    }
  })
  return {
    case: result.case,
    status: result.status,
    passed: result.passed ?? 0,
    reps: result.reps ?? 1,
    passRate: result.passRate ?? 0,
    contaminated: result.contaminated ?? 0,
    infrastructure: result.infrastructure ?? 0,
    draws,
  }
}

export function sumDraws(perCase) {
  const draws = perCase.flatMap((item) => item.draws)
  const sum = (list, pick) => list.reduce((total, draw) => {
    const value = pick(draw)
    return typeof value === "number" && Number.isFinite(value) ? total + value : total
  }, 0)
  const input = sum(draws, (d) => d.tokens?.input ?? d.tokens?.inputTokens ?? 0)
  const output = sum(draws, (d) => d.tokens?.output ?? d.tokens?.outputTokens ?? 0)
  const reasoning = sum(draws, (d) => d.tokens?.reasoning ?? d.tokens?.reasoningTokens ?? 0)
  const known = draws.filter((d) => typeof (d.tokens?.input ?? d.tokens?.inputTokens ?? d.tokens?.output) === "number")
  const costKnown = draws.every((d) => typeof d.cost === "number" && d.cost > 0)
  return {
    total: draws.length,
    passed: perCase.reduce((n, item) => n + (item.passed ?? 0), 0),
    clean: draws.filter((d) => !d.infrastructure && !d.contaminated).length,
    infrastructure: draws.filter((d) => d.infrastructure).length,
    contaminated: draws.filter((d) => d.contaminated).length,
    tokensKnown: known.length,
    input,
    output,
    reasoning,
    cost: costKnown ? sum(draws, (d) => d.cost) : null,
    durationMs: sum(draws, (d) => d.durationMs ?? 0),
    durationKnown: draws.filter((d) => typeof d.durationMs === "number" && Number.isFinite(d.durationMs)).length,
    retries: sum(draws, (d) => d.retries ?? 0),
  }
}
