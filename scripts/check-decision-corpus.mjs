#!/usr/bin/env node
// check-decision-corpus.mjs — freeze and measure the bounded decision corpus.
//
// The corpus is JSON: one case record per question, one context file per case,
// and a manifest that fixes the contract version, the rubrics, the split counts,
// the budget and the features every family must carry. The CLI validates the
// freeze, hashes the corpus tree, runs the rules-only arm over it and reports
// per-family precision, recall, confusion, coverage and abstention.
//
// It never writes, never calls a model and never opens a socket.
//
// Usage:
//   node scripts/check-decision-corpus.mjs docs/analysis/semantic-decisions
//
// Exit codes:
//   0  the corpus is valid (the baseline may be imperfect; it is measured)
//   1  at least one corpus error
//   2  usage error or unreadable corpus

import { createHash } from "node:crypto"
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs"
import { join, relative, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"

import {
  ABSTAIN_REASONS,
  CONTRACT_VERSION,
  FEATURES,
  QUESTION_KINDS,
  RULES_PROVENANCE,
  SPLITS,
  decide,
  validateAnswer,
  validateQuestion,
} from "./lib/decision-contract.mjs"

const REPO = resolve(fileURLToPath(new URL("..", import.meta.url)))

const USAGE = `Usage: node scripts/check-decision-corpus.mjs <corpus-dir>

Validate the frozen case records under <corpus-dir>/cases, their context files,
the manifest's split counts and feature coverage, then run the rules-only arm and
report the baseline per split and family. The corpus is never written and no
model or network is involved; the report is JSON on stdout and a summary is on
stderr.

Exit codes:
  0  no errors
  1  at least one error
  2  usage error or malformed corpus
`

class Malformed extends Error {}

function readJson(file) {
  let value
  try {
    value = JSON.parse(readFileSync(file, "utf8"))
  } catch (error) {
    throw new Malformed(`${file}: ${error.message}`)
  }
  return value
}

function sha256File(file) {
  return createHash("sha256").update(readFileSync(file)).digest("hex")
}

function filesUnder(dir) {
  const out = []
  const walk = (current) => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name)
      if (entry.isDirectory()) walk(path)
      else if (entry.isFile()) out.push(path)
    }
  }
  walk(dir)
  return out
}

/**
 * The tree hash follows the repository's other corpora: sort the repository
 * relative paths, hash each file, and hash the `<hex>  <path>` lines. It covers
 * every file in the corpus, including the manifest, so the split record and the
 * rubrics are frozen with the cases.
 */
function treeHash(dir) {
  const lines = filesUnder(dir)
    .map((file) => ({ file, path: relative(REPO, file).split(sep).join("/") }))
    .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
    .map(({ file, path }) => `${sha256File(file)}  ${path}\n`)
    .join("")
  return { hash: createHash("sha256").update(lines).digest("hex"), files: lines.split("\n").length - 1 }
}

/* ---------------------------------------------------------------- checks --- */

function finding(record, rule, message, severity = "error") {
  return { case: record?.id ?? null, rule, severity, message }
}

function requireString(record, field, findings, { max = Infinity } = {}) {
  const value = record?.[field]
  if (typeof value !== "string" || value.length === 0) {
    findings.push(finding(record, "case_invalid", `${field} must be a non-empty string`))
    return null
  }
  if (value.length > max) {
    findings.push(finding(record, "case_invalid", `${field} must be at most ${max} characters`))
    return null
  }
  return value
}

function loadCase(file, manifest) {
  const record = readJson(file)
  if (!record || typeof record !== "object" || Array.isArray(record)) {
    throw new Malformed(`${file}: the case must be a JSON object`)
  }
  return { record, file }
}

function validateAnnotations(record, findings) {
  const provenance = record.provenance
  if (!provenance || typeof provenance !== "object" || Array.isArray(provenance)) {
    findings.push(finding(record, "case_invalid", "provenance must be an object"))
    return
  }
  if (provenance.source !== "authored") {
    findings.push(finding(record, "case_invalid", "provenance.source must be authored for this synthetic corpus"))
  }
  for (const field of ["author", "date"]) {
    if (typeof provenance[field] !== "string" || provenance[field].length === 0) {
      findings.push(finding(record, "case_invalid", `provenance.${field} must be a non-empty string`))
    }
  }

  const annotations = provenance.annotations
  if (!Array.isArray(annotations) || annotations.length < 2) {
    findings.push(finding(record, "case_invalid", "provenance.annotations needs at least two independent label sets"))
    return
  }
  const candidates = new Set(record.candidates ?? [])
  for (const labels of annotations) {
    if (!Array.isArray(labels)) {
      findings.push(finding(record, "annotation_invalid", "every annotation is an array of candidate ids"))
      continue
    }
    for (const label of labels) {
      if (!candidates.has(label)) {
        findings.push(finding(record, "annotation_invalid", `${label} is not one of the case's candidates`))
      }
    }
  }

  const keyed = annotations.map((labels) => JSON.stringify([...labels].sort()))
  const disagreement = new Set(keyed).size > 1

  if (disagreement) {
    if (provenance.adjudicated !== true) {
      findings.push(finding(record, "adjudication_missing", "annotators disagree; the case must be adjudicated"))
    }
    const adjudication = provenance.adjudication
    if (!adjudication || typeof adjudication !== "object" || Array.isArray(adjudication)) {
      findings.push(finding(record, "adjudication_missing", "annotators disagree; provenance.adjudication is required"))
      return
    }
    if (typeof adjudication.by !== "string" || adjudication.by.length === 0) {
      findings.push(finding(record, "adjudication_missing", "adjudication.by must name the adjudicator"))
    }
    if (typeof adjudication.reason !== "string" || adjudication.reason.length === 0) {
      findings.push(finding(record, "adjudication_missing", "adjudication.reason must explain the resolution"))
    }
    if (JSON.stringify(adjudication.label) !== JSON.stringify(record.label)) {
      findings.push(finding(record, "adjudication_missing", "adjudication.label must equal the frozen label"))
    }
  } else if (provenance.adjudicated === true) {
    findings.push(finding(record, "case_invalid", "adjudicated is true but the annotators agree"))
  }
}

function validateCase(record, manifest, corpusDir) {
  const findings = []

  const id = requireString(record, "id", findings)
  if (id !== null && !/^[a-z][a-z0-9-]*-\d{2,3}$/.test(id)) {
    findings.push(finding(record, "case_invalid", "id must look like diag-01"))
  }

  const family = requireString(record, "family", findings)
  const familyRule = family ? manifest.families?.[family] : null
  if (family !== null && !familyRule) {
    findings.push(finding(record, "case_invalid", `${family} is not a family in the manifest`))
  }

  const questionKind = requireString(record, "questionKind", findings)
  if (questionKind !== null && !QUESTION_KINDS.includes(questionKind)) {
    findings.push(finding(record, "case_invalid", `${questionKind} is not a question kind`))
  }
  if (familyRule && questionKind !== null && familyRule.questionKind !== questionKind) {
    findings.push(finding(record, "case_invalid", `${family} questions are ${familyRule.questionKind}, not ${questionKind}`))
  }

  const candidates = record.candidates
  if (!Array.isArray(candidates) || candidates.length < 2) {
    findings.push(finding(record, "case_invalid", "candidates must be an array with at least two ids"))
  } else if (candidates.some((candidate) => typeof candidate !== "string" || candidate.length === 0)) {
    findings.push(finding(record, "case_invalid", "every candidate id must be a non-empty string"))
  } else if (new Set(candidates).size !== candidates.length) {
    findings.push(finding(record, "case_invalid", "a candidate id appears more than once"))
  }

  const split = requireString(record, "split", findings)
  if (split !== null && !SPLITS.includes(split)) {
    findings.push(finding(record, "case_invalid", `${split} is not a split`))
  }

  const label = record.label
  if (!Array.isArray(label)) {
    findings.push(finding(record, "label_invalid", "label must be an array"))
  } else if (label.length > 1) {
    findings.push(finding(record, "label_invalid", "a case carries one label or none"))
  } else if (label.length === 1 && !(candidates ?? []).includes(label[0])) {
    findings.push(finding(record, "label_invalid", `${label[0]} is not one of the candidates`))
  }

  const abstain = record.abstain === true
  if (abstain !== (Array.isArray(label) && label.length === 0)) {
    findings.push(finding(record, "abstain_inconsistent", "abstain is true exactly when the label is empty"))
  }
  if (abstain) {
    if (!ABSTAIN_REASONS.includes(record.abstainReason)) {
      findings.push(finding(record, "abstain_inconsistent", "an abstain case needs a frozen abstainReason"))
    }
  } else if (record.abstainReason !== null && record.abstainReason !== undefined) {
    findings.push(finding(record, "abstain_inconsistent", "a labeled case carries no abstainReason"))
  }

  const features = record.features
  if (!Array.isArray(features) || features.some((feature) => !FEATURES.includes(feature))) {
    findings.push(finding(record, "case_invalid", `features must be drawn from ${FEATURES.join(", ")}`))
  }

  validateAnnotations(record, findings)

  // The context must exist inside the corpus and match its frozen digest.
  const contextRef = requireString(record, "context", findings)
  let contextText = null
  if (contextRef !== null) {
    const contextPath = resolve(corpusDir, contextRef)
    const inside = contextPath === corpusDir || contextPath.startsWith(corpusDir + sep)
    if (!inside || !contextRef.endsWith(".md")) {
      findings.push(finding(record, "context_outside", `${contextRef} resolves outside the corpus`))
    } else if (!existsSync(contextPath) || !statSync(contextPath).isFile()) {
      findings.push(finding(record, "context_missing", `${contextRef} does not exist`))
    } else {
      contextText = readFileSync(contextPath, "utf8")
      const actual = `sha256:${sha256File(contextPath)}`
      if (record.contextDigest !== actual) {
        findings.push(finding(record, "context_stale", `${contextRef} hashes to ${actual}`))
      }
    }
  }

  return { record, findings, contextText }
}

function validateManifest(manifest, cases, corpusDir) {
  const findings = []
  if (manifest.contractVersion !== CONTRACT_VERSION) {
    findings.push({ case: null, rule: "manifest_invalid", severity: "error", message: `contractVersion must be ${CONTRACT_VERSION}` })
  }
  const minCases = manifest.minCases ?? 60
  const maxCases = manifest.maxCases ?? 100
  const validBounds = Number.isInteger(minCases) && Number.isInteger(maxCases) && minCases >= 1 && maxCases >= minCases
  if (!validBounds) {
    findings.push({
      case: null,
      rule: "manifest_invalid",
      severity: "error",
      message: "minCases/maxCases must be positive integers with minCases <= maxCases",
    })
  }
  if (!Number.isInteger(manifest.expectedCaseCount) || manifest.expectedCaseCount < minCases || manifest.expectedCaseCount > maxCases) {
    findings.push({
      case: null,
      rule: "manifest_invalid",
      severity: "error",
      message: `expectedCaseCount must be ${minCases}-${maxCases}`,
    })
  }
  if (cases.length !== manifest.expectedCaseCount) {
    findings.push({
      case: null,
      rule: "case_count",
      severity: "error",
      message: `${cases.length} cases, but the manifest freezes ${manifest.expectedCaseCount}`,
    })
  }

  for (const family of Object.keys(manifest.families ?? {})) {
    const kind = manifest.families[family]?.questionKind
    if (!QUESTION_KINDS.includes(kind)) {
      findings.push({ case: null, rule: "manifest_invalid", severity: "error", message: `${family}: invalid questionKind` })
    }
    if (typeof manifest.families[family]?.rubric !== "string" || manifest.families[family].rubric.length === 0) {
      findings.push({ case: null, rule: "manifest_invalid", severity: "error", message: `${family}: rubric is required` })
    }
  }

  const counts = Object.fromEntries(SPLITS.map((split) => [split, 0]))
  for (const { record } of cases) if (SPLITS.includes(record.split)) counts[record.split]++
  for (const split of SPLITS) {
    const fixed = manifest.splits?.[split]
    if (!Number.isInteger(fixed)) {
      findings.push({ case: null, rule: "manifest_invalid", severity: "error", message: `splits.${split} must be fixed` })
    } else if (fixed !== counts[split]) {
      findings.push({
        case: null,
        rule: "split_count",
        severity: "error",
        message: `${split}: ${counts[split]} cases, but the manifest freezes ${fixed}`,
      })
    }
  }

  const budget = manifest.budget
  if (!budget || typeof budget !== "object") {
    findings.push({ case: null, rule: "manifest_invalid", severity: "error", message: "budget must be an object" })
  }

  return findings
}

function featureCoverage(cases, manifest) {
  const table = {}
  const findings = []
  for (const family of Object.keys(manifest.families ?? {})) {
    table[family] = Object.fromEntries(FEATURES.map((feature) => [feature, 0]))
  }
  for (const { record } of cases) {
    for (const feature of record.features ?? []) {
      if (table[record.family] && feature in table[record.family]) table[record.family][feature]++
    }
  }
  for (const [family, counts] of Object.entries(table)) {
    for (const feature of manifest.requiredFeatures ?? []) {
      if (!counts[feature]) {
        findings.push({
          case: null,
          rule: "feature_missing",
          severity: "error",
          message: `${family} has no ${feature} case`,
        })
      }
    }
  }
  return { table, findings }
}

/* -------------------------------------------------------------- baseline --- */

function round(value) {
  return value === null || Number.isNaN(value) ? null : Number(value.toFixed(4))
}

function metrics(items) {
  let accepted = 0
  let abstained = 0
  let correct = 0
  const labels = new Set()
  const confusion = {}
  const stats = {}

  const stat = (label) => {
    if (!stats[label]) stats[label] = { support: 0, predicted: 0, tp: 0, fp: 0, fn: 0 }
    return stats[label]
  }

  for (const { record, answer } of items) {
    const expected = record.abstain ? "abstain" : record.label[0]
    const predicted = answer.abstained ? "abstain" : answer.selected[0]

    confusion[expected] ??= {}
    confusion[expected][predicted] = (confusion[expected][predicted] ?? 0) + 1
    if (expected === predicted) correct++
    if (answer.abstained) abstained++
    else accepted++

    if (expected === "abstain") continue
    labels.add(expected)
    const row = stat(expected)
    row.support++
    if (predicted === expected) row.tp++
    else row.fn++
    if (predicted !== "abstain" && predicted !== expected) stat(predicted).fp++
  }

  // `predicted` counts belong to the predicted row, not the expected one: a
  // false positive increases the precision denominator of the class it names.
  for (const row of Object.values(stats)) row.predicted = 0
  for (const [expected, row] of Object.entries(confusion)) {
    for (const [predicted, count] of Object.entries(row)) {
      if (predicted === "abstain") continue
      if (!stats[predicted]) stats[predicted] = { support: 0, predicted: 0, tp: 0, fp: 0, fn: 0 }
      stats[predicted].predicted += count
    }
  }

  const perLabel = {}
  for (const label of [...labels, ...Object.keys(stats)].sort()) {
    const row = stats[label]
    if (!row) continue
    const precision = row.predicted > 0 ? row.tp / row.predicted : null
    const recall = row.support > 0 ? row.tp / row.support : null
    perLabel[label] = {
      support: row.support,
      predicted: row.predicted,
      tp: row.tp,
      fp: row.fp,
      fn: row.fn,
      precision: round(precision),
      recall: round(recall),
      f1: precision !== null && recall !== null && precision + recall > 0 ? round((2 * precision * recall) / (precision + recall)) : null,
    }
  }

  const measured = Object.values(perLabel).filter((row) => row.support > 0 || row.predicted > 0)
  const mean = (values) => (values.length === 0 ? null : round(values.reduce((sum, value) => sum + value, 0) / values.length))
  const precisionValues = measured.map((row) => row.precision).filter((value) => value !== null)
  const recallValues = measured.map((row) => row.recall).filter((value) => value !== null)
  const f1Values = measured.map((row) => row.f1).filter((value) => value !== null)

  return {
    cases: items.length,
    accepted,
    abstained,
    coverage: items.length > 0 ? round(accepted / items.length) : null,
    abstentionRate: items.length > 0 ? round(abstained / items.length) : null,
    correct,
    accuracy: items.length > 0 ? round(correct / items.length) : null,
    labels: perLabel,
    macro: {
      precision: mean(precisionValues),
      recall: mean(recallValues),
      f1: mean(f1Values),
    },
    confusion,
  }
}

function baseline(cases, manifest, byId) {
  const arms = RULES_PROVENANCE
  const result = { arm: arms, splits: {} }
  for (const split of [...SPLITS, "all"]) {
    const subset = split === "all" ? cases : cases.filter(({ record }) => record.split === split)
    const items = subset
      .map(({ record, contextText }) => ({ record, contextText, answer: byId.get(record.id) }))
      .filter(({ answer }) => Boolean(answer))
    const families = {}
    for (const family of Object.keys(manifest.families ?? {})) {
      const familyItems = items.filter(({ record }) => record.family === family)
      if (familyItems.length > 0) families[family] = metrics(familyItems)
    }
    result.splits[split] = { ...metrics(items), families }
  }
  return result
}

/* ----------------------------------------------------------------- run ---- */

function run(corpus) {
  const root = resolve(corpus)
  if (!existsSync(root) || !statSync(root).isDirectory()) throw new Malformed(`${root}: not a directory`)

  // The page and the case index sit above the frozen tree; `corpus/` holds the
  // manifest, the cases and the context files. Accept the tree itself as well.
  const dir = existsSync(join(root, "corpus")) && statSync(join(root, "corpus")).isDirectory() ? join(root, "corpus") : root

  const manifestPath = join(dir, "manifest.json")
  if (!existsSync(manifestPath)) throw new Malformed(`${dir}: no manifest.json`)
  const manifest = readJson(manifestPath)
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
    throw new Malformed(`${manifestPath}: the manifest must be a JSON object`)
  }

  const casesDir = join(dir, "cases")
  if (!existsSync(casesDir) || !statSync(casesDir).isDirectory()) throw new Malformed(`${dir}: no cases/ directory`)
  const caseFiles = readdirSync(casesDir)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => join(casesDir, name))
  if (caseFiles.length === 0) throw new Malformed(`${casesDir}: no case JSON files`)

  const findings = []
  const cases = []
  const seen = new Set()
  for (const file of caseFiles) {
    const loaded = loadCase(file, manifest)
    if (seen.has(loaded.record.id)) {
      findings.push(finding(loaded.record, "case_duplicate", `${loaded.record.id} appears in more than one file`))
    }
    seen.add(loaded.record.id)
    const checked = validateCase(loaded.record, manifest, dir)
    findings.push(...checked.findings)
    cases.push({ record: loaded.record, contextText: checked.contextText })
  }

  findings.push(...validateManifest(manifest, cases, dir))
  const coverage = featureCoverage(cases, manifest)
  findings.push(...coverage.findings)

  // Validate every frozen question and the rules answer to it.
  const answers = new Map()
  for (const { record, contextText } of cases) {
    if (typeof record.id !== "string" || typeof record.family !== "string") continue
    const family = manifest.families?.[record.family]
    if (!family) continue
    const question = {
      contractVersion: CONTRACT_VERSION,
      functionId: record.family,
      caseId: record.id,
      questionKind: record.questionKind,
      candidates: record.candidates,
      rubric: family.rubric,
      contextDigest: record.contextDigest,
      contextRef: record.context,
      budget: manifest.budget,
    }
    const questionCheck = validateQuestion(question, {
      corpusCase: { id: record.id, contextDigest: record.contextDigest },
      contextExists: (ref) => {
        const path = resolve(dir, ref)
        return path.startsWith(dir + sep) && existsSync(path) && statSync(path).isFile()
      },
    })
    if (!questionCheck.ok) {
      for (const error of questionCheck.errors) {
        findings.push(finding(record, "case_invalid", `${error.code} ${error.field}: ${error.message}`))
      }
      continue
    }

    const answer = decide(record, contextText ?? "", { rubric: family.rubric, budget: manifest.budget })
    const answerCheck = validateAnswer(questionCheck.question, answer, {
      corpusCase: { id: record.id, contextDigest: record.contextDigest },
    })
    if (!answerCheck.ok) {
      for (const error of answerCheck.errors) {
        findings.push(finding(record, "baseline_invalid", `${error.code} ${error.field}: ${error.message}`))
      }
      continue
    }
    answers.set(record.id, answerCheck.answer)
  }

  const tree = treeHash(dir)
  const measured = baseline(cases, manifest, answers)

  return {
    corpus: dir,
    contractVersion: CONTRACT_VERSION,
    corpusHash: tree.hash,
    fileCount: tree.files,
    caseCount: cases.length,
    splits: Object.fromEntries(SPLITS.map((split) => [split, cases.filter(({ record }) => record.split === split).length])),
    families: Object.fromEntries(
      Object.keys(manifest.families ?? {}).map((family) => [
        family,
        {
          questionKind: manifest.families[family].questionKind,
          cases: cases.filter(({ record }) => record.family === family).length,
        },
      ]),
    ),
    featureCoverage: coverage.table,
    findings,
    summary: {
      errors: findings.filter((item) => item.severity === "error").length,
      warnings: findings.filter((item) => item.severity === "warning").length,
    },
    baseline: measured,
  }
}

function summaryLines(report) {
  const lines = []
  for (const item of report.findings) {
    lines.push(`  ${item.case ?? "-"}  ${item.rule} (${item.severity}) — ${item.message}`)
  }
  lines.push(
    `${report.caseCount} cases, ${report.fileCount} files, hash ${report.corpusHash}, ` +
      `${report.summary.errors} errors, ${report.summary.warnings} warnings`,
  )
  const held = report.baseline.splits["held-out"]
  if (held) {
    lines.push(
      `held-out: ${held.cases} cases, ${held.accepted} accepted, ${held.abstained} abstained, ` +
        `accuracy ${held.accuracy}, coverage ${held.coverage}`,
    )
    for (const [family, row] of Object.entries(held.families)) {
      lines.push(
        `  ${family}: ${row.cases} cases, ${row.accepted} accepted, ${row.abstained} abstained, ` +
          `accuracy ${row.accuracy}, macro P ${row.macro.precision} R ${row.macro.recall}`,
      )
    }
  }
  return lines.join("\n")
}

function main(argv) {
  if (argv.includes("--help") || argv.includes("-h")) {
    process.stdout.write(USAGE)
    return 0
  }
  if (argv.length !== 1 || argv[0].startsWith("-")) {
    process.stderr.write(USAGE)
    return 2
  }

  const report = run(argv[0])
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`)
  process.stderr.write(`${summaryLines(report)}\n`)
  return report.summary.errors > 0 ? 1 : 0
}

try {
  process.exitCode = main(process.argv.slice(2))
} catch (error) {
  if (error instanceof Malformed) {
    process.stderr.write(`check-decision-corpus: malformed corpus: ${error.message}\n`)
    process.exitCode = 2
  } else {
    process.stderr.write(`check-decision-corpus: ${error.message}\n`)
    process.exitCode = 2
  }
}
