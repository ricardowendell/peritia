// quality-baselines.test.mjs — deterministic, model-free validation of the
// SPEC-0185 quality-attribute baseline evidence (JSON + Markdown report +
// protocol). Node built-ins only: reads three repository files relative to the
// test file, never spawns a process, never touches the network, never extracts
// archives, never calls a model and never enforces timing thresholds.

import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const here = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(here, "..", "..")
const JSON_PATH = join(REPO, "docs", "evals", "quality-baselines.json")
const REPORT_PATH = join(REPO, "docs", "evals", "quality-baselines.md")
const PROTOCOL_PATH = join(REPO, "docs", "analysis", "quality", "quality-attribute-baselines.md")

const FROZEN_COMMIT = "846ddb3a305ad586c1491034f1df650654c0201e"
const FROZEN_ARCHIVE_SHA256 = "cfb58e26936dfc8c8f257baf73c51a0b2851aaae424aee615d14efdd84850518"
const FROZEN_ARCHIVE_BYTES = 555460

const REQUIRED_AREAS = [
  "activation",
  "archive-package",
  "cli-startup",
  "compatibility",
  "developer-feedback",
  "reliability",
  "resources",
  "verification-collector",
]

const REQUIRED_SCENARIO_IDS = [
  "archive-build-duration",
  "archive-build-size",
  "archive-extract-duration",
  "archive-smoke-duration",
  "archive-verify-duration",
  "activation-apply-latency",
  "activation-concurrent-apply-lock-busy",
  "activation-concurrent-rollback-lock-busy",
  "activation-doctor-latency",
  "activation-plan-latency",
  "activation-recovery-required",
  "activation-recovery-verified",
  "activation-repeat-noop",
  "activation-rollback-latency",
  "activation-state-bytes",
  "cli-cold-activation-plan-archive-medium",
  "cli-cold-activation-plan-archive-small",
  "cli-cold-activation-plan-checkout-medium",
  "cli-cold-activation-plan-checkout-small",
  "cli-cold-capability-list-archive-medium",
  "cli-cold-capability-list-archive-small",
  "cli-cold-capability-list-checkout-medium",
  "cli-cold-capability-list-checkout-small",
  "cli-cold-doctor-archive-medium",
  "cli-cold-doctor-archive-small",
  "cli-cold-doctor-checkout-medium",
  "cli-cold-doctor-checkout-small",
  "cli-cold-help-archive-medium",
  "cli-cold-help-archive-small",
  "cli-cold-help-checkout-medium",
  "cli-cold-help-checkout-small",
  "cli-cold-version-archive-medium",
  "cli-cold-version-archive-small",
  "cli-cold-version-checkout-medium",
  "cli-cold-version-checkout-small",
  "cli-memory-peak",
  "cli-warm-activation-plan-archive-medium",
  "cli-warm-activation-plan-checkout-medium",
  "cli-warm-doctor-archive-small",
  "cli-warm-doctor-checkout-small",
  "compatibility-archive-version-refusal",
  "compatibility-implementation-contract-fixtures",
  "compatibility-legacy-profile-receipt",
  "compatibility-node24-macos",
  "compatibility-platform-linux",
  "compatibility-platform-windows",
  "compatibility-receipt-fixtures",
  "compatibility-spec-contract-fixtures",
  "compatibility-wrapper-parity",
  "dev-archive-size",
  "dev-boundaries",
  "dev-check-catalog",
  "dev-lib-tests",
  "dev-lint",
  "dev-npm-ci-cold",
  "dev-typecheck",
  "reliability-activation-flow",
  "reliability-exact-exits",
  "resource-large-path-tree",
  "resource-large-profile-json",
  "resource-malformed-profile",
  "resource-permission-profile",
  "resource-subprocess-timeout-output-cap",
  "verification-collector-check-evidence",
  "verification-collector-revalidation",
]

const REQUIRED_NON_MEASURED_IDS = [
  "cli-memory-peak",
  "compatibility-platform-linux",
  "compatibility-platform-windows",
  "resource-subprocess-timeout-output-cap",
  "verification-collector-revalidation",
]

const FORBIDDEN_CLAIM_PATTERNS = [
  /PRODUCTION_CERTIFIED/,
  /PRODUCTION_READY_CERTIFIED/,
  /CERTIFIED_PRODUCTION_READY/,
  /UNIVERSALLY_FASTER/,
  /BEHAVIORALLY_SUPERIOR/,
  /DOS_GUARANTEE_PROVEN/,
  /\bcertifies production readiness\b/i,
  /\bproduction[- ]ready certified\b/i,
  /\buniversally faster\b/i,
  /\bbehaviorally superior\b/i,
  /\bdenial-of-service[- ]free\b/i,
  /\bDoS[- ]free\b/i,
]

const PLACEHOLDER_VALUE = /^(?:tbd|todo|fixme|placeholder|changeme|unknown|n\/a|na|-+|0+)$/i

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0
}

function isPlaceholderValue(value) {
  return !isNonEmptyString(value) || PLACEHOLDER_VALUE.test(value.trim())
}

function isSha256Digest(value) {
  return typeof value === "string" && /^sha256:[0-9a-f]{64}$/.test(value) && !/^sha256:0{64}$/.test(value)
}

function isHex40(value) {
  return typeof value === "string" && /^[0-9a-f]{40}$/.test(value) && !/^0{40}$/.test(value)
}

function quantileR7(values, p) {
  const sorted = [...values].sort((a, b) => a - b)
  if (sorted.length === 0) return NaN
  if (sorted.length === 1) return sorted[0]
  const index = (sorted.length - 1) * p
  const low = Math.floor(index)
  const high = Math.ceil(index)
  return sorted[low] + (sorted[high] - sorted[low]) * (index - low)
}

function summarizeSamples(raw) {
  const sorted = [...raw].sort((a, b) => a - b)
  const mean = raw.reduce((a, b) => a + b, 0) / raw.length
  return {
    count: raw.length,
    p50: quantileR7(raw, 0.5),
    p95: quantileR7(raw, 0.95),
    min: sorted[0],
    max: sorted[sorted.length - 1],
    mean,
  }
}

// Cross-check per-scenario Markdown report values against JSON so report/JSON
// numeric drift (status, repetitions, raw samples, summaries, commands/notes)
// cannot pass validation silently.
function crossCheckReportScenarios({ report, scenarios, tolerance, fail }) {
  if (!isNonEmptyString(report) || !Array.isArray(scenarios)) return
  const lines = report.split(/\r?\n/)
  const knownIds = new Set(scenarios.map((scenario) => scenario.id))
  const tableRows = new Map()
  for (const line of lines) {
    if (!line.startsWith("| `")) continue
    const cells = line.split("|").slice(1, -1).map((cell) => cell.trim())
    if (cells.length !== 12) continue
    const idMatch = cells[0].match(/^`([^`]+)`$/)
    if (!idMatch || !knownIds.has(idMatch[1])) continue
    tableRows.set(idMatch[1], {
      area: cells[1],
      status: cells[2],
      temperature: cells[3],
      repetitions: cells[4],
      p50: cells[5],
      p95: cells[6],
      min: cells[7],
      max: cells[8],
      mean: cells[9],
      units: cells[10],
      oracle: cells[11],
    })
  }
  const detailBlocks = new Map()
  let currentBlock = null
  for (const line of lines) {
    const heading = line.match(/^### `([^`]+)` — /)
    if (heading) {
      currentBlock = { id: heading[1], lines: [] }
      detailBlocks.set(currentBlock.id, currentBlock)
      continue
    }
    if (/^## /.test(line)) {
      currentBlock = null
      continue
    }
    if (currentBlock) currentBlock.lines.push(line)
  }
  const summaryFields = ["p50", "p95", "min", "max", "mean"]

  for (const scenario of scenarios) {
    const id = scenario.id
    if (!isNonEmptyString(id)) continue
    const row = tableRows.get(id)
    if (!row) {
      fail(`report summary table: missing row for scenario ${id}`)
    } else {
      if (row.area !== scenario.area) fail(`report summary table: area drift for ${id}`)
      if (row.status !== scenario.status) fail(`report summary table: status drift for ${id}`)
      if (row.temperature !== scenario.temperature) {
        fail(`report summary table: temperature drift for ${id}`)
      }
      if (!/^\d+$/.test(row.repetitions) || Number(row.repetitions) !== scenario.repetitions) {
        fail(`report summary table: repetitions drift for ${id}`)
      }
      if (row.oracle !== (scenario.status === "measured" ? "pass" : "n/a")) {
        fail(`report summary table: oracle status drift for ${id}`)
      }
      if (scenario.status === "measured") {
        if (row.units !== scenario.units) fail(`report summary table: units drift for ${id}`)
        for (const field of summaryFields) {
          const value = Number(row[field])
          if (
            !Number.isFinite(value) ||
            !scenario.summary ||
            typeof scenario.summary[field] !== "number" ||
            Math.abs(value - scenario.summary[field]) > tolerance + 1e-9
          ) {
            fail(
              `report summary table: ${field} drift for ${id} (report=${row[field]} json=${scenario.summary?.[field]})`,
            )
          }
        }
      } else {
        if (row.units !== "—") fail(`report summary table: units should be em dash for ${id}`)
        for (const field of summaryFields) {
          if (row[field] !== "—") fail(`report summary table: ${field} should be em dash for ${id}`)
        }
      }
    }

    const block = detailBlocks.get(id)
    if (!block) {
      fail(`report detail: missing section for scenario ${id}`)
      continue
    }
    if (scenario.status === "measured") {
      const metaLine = block.lines.find((line) => line.startsWith("- Area: "))
      if (!metaLine) {
        fail(`report detail: missing area/status line for ${id}`)
      } else {
        const match = metaLine.match(
          /^- Area: `([^`]+)`; status: \*\*([^*]+)\*\*; temperature: `([^`]+)`; repetitions: (\d+); sampleCount: (\d+); units: `([^`]+)`$/,
        )
        if (!match) {
          fail(`report detail: malformed area/status line for ${id}`)
        } else {
          const [, area, status, temperature, repetitions, sampleCount, units] = match
          if (area !== scenario.area) fail(`report detail: area drift for ${id}`)
          if (status !== scenario.status) fail(`report detail: status drift for ${id}`)
          if (temperature !== scenario.temperature) fail(`report detail: temperature drift for ${id}`)
          if (Number(repetitions) !== scenario.repetitions) fail(`report detail: repetitions drift for ${id}`)
          if (Number(sampleCount) !== scenario.sampleCount) fail(`report detail: sampleCount drift for ${id}`)
          if (units !== scenario.units) fail(`report detail: units drift for ${id}`)
        }
      }
      const rawLine = block.lines.find((line) => line.startsWith("- Raw samples: "))
      if (!rawLine) {
        fail(`report detail raw samples: missing for ${id}`)
      } else {
        const match = rawLine.match(/^- Raw samples: `(\[[^\]]*\])`$/)
        if (!match) {
          fail(`report detail raw samples: malformed line for ${id}`)
        } else {
          let parsed
          try {
            parsed = JSON.parse(match[1])
          } catch {
            fail(`report detail raw samples: unparseable JSON for ${id}`)
          }
          if (parsed !== undefined) {
            if (!Array.isArray(parsed) || parsed.length !== scenario.rawSamples.length) {
              fail(`report detail raw samples: count drift for ${id}`)
            } else {
              for (let index = 0; index < parsed.length; index += 1) {
                if (
                  typeof parsed[index] !== "number" ||
                  Math.abs(parsed[index] - scenario.rawSamples[index]) > 1e-9
                ) {
                  fail(`report detail raw samples: value drift for ${id} at index ${index}`)
                }
              }
            }
          }
        }
      }
      const summaryLine = block.lines.find((line) => line.startsWith("- Summary: "))
      if (!summaryLine) {
        fail(`report detail summary: missing for ${id}`)
      } else {
        const match = summaryLine.match(
          /^- Summary: p50=([-0-9.eE]+), p95=([-0-9.eE]+), min=([-0-9.eE]+), max=([-0-9.eE]+), mean=([-0-9.eE]+), count=(\d+)$/,
        )
        if (!match) {
          fail(`report detail summary: malformed line for ${id}`)
        } else {
          const values = match.slice(1, 6).map(Number)
          for (let index = 0; index < summaryFields.length; index += 1) {
            const field = summaryFields[index]
            if (
              !Number.isFinite(values[index]) ||
              !scenario.summary ||
              typeof scenario.summary[field] !== "number" ||
              Math.abs(values[index] - scenario.summary[field]) > tolerance + 1e-9
            ) {
              fail(
                `report detail summary: ${field} drift for ${id} (report=${match[index + 1]} json=${scenario.summary?.[field]})`,
              )
            }
          }
          if (!scenario.summary || Number(match[6]) !== scenario.summary.count) {
            fail(`report detail summary: count drift for ${id}`)
          }
        }
      }
      const oracleLine = block.lines.find((line) => line.startsWith("- Correctness oracle: "))
      if (oracleLine && oracleLine.slice("- Correctness oracle: ".length) !== scenario.correctness?.oracle) {
        fail(`report detail: correctness oracle drift for ${id}`)
      }
      const observedLine = block.lines.find((line) => line.startsWith("- Correctness observed: "))
      if (observedLine && observedLine.slice("- Correctness observed: ".length) !== scenario.correctness?.observed) {
        fail(`report detail: correctness observed drift for ${id}`)
      }
      const notesLine = block.lines.find((line) => line.startsWith("- Notes: "))
      if (notesLine && notesLine.slice("- Notes: ".length) !== scenario.notes) {
        fail(`report detail: notes drift for ${id}`)
      }
    } else {
      const metaLine = block.lines.find((line) => line.startsWith("- Area: "))
      if (!metaLine) {
        fail(`report detail: missing area/status line for ${id}`)
      } else {
        const match = metaLine.match(/^- Area: `([^`]+)`; status: \*\*([^*]+)\*\*; owner: (.*)$/)
        if (!match) {
          fail(`report detail: malformed area/status line for ${id}`)
        } else {
          if (match[1] !== scenario.area) fail(`report detail: area drift for ${id}`)
          if (match[2] !== scenario.status) fail(`report detail: status drift for ${id}`)
        }
      }
      const reasonLine = block.lines.find((line) => line.startsWith("- Reason: "))
      if (reasonLine && reasonLine.slice("- Reason: ".length) !== scenario.reason) {
        fail(`report detail: reason drift for ${id}`)
      }
      const notesLine = block.lines.find((line) => line.startsWith("- Notes: "))
      if (notesLine && notesLine.slice("- Notes: ".length) !== scenario.notes) {
        fail(`report detail: notes drift for ${id}`)
      }
    }
  }
}

function validateEvidence({ json, report, protocol }) {
  const errors = []
  const fail = (message) => errors.push(message)

  if (!json || typeof json !== "object" || Array.isArray(json)) {
    fail("json: evidence must be a JSON object")
    return errors
  }
  if (!isNonEmptyString(report)) fail("report: missing or empty Markdown report")
  if (!isNonEmptyString(protocol)) fail("protocol: missing or empty Markdown protocol")

  // --- schema / protocol metadata -----------------------------------------
  if (json.schemaVersion !== "1.0.0") fail(`schemaVersion must be 1.0.0, got ${JSON.stringify(json.schemaVersion)}`)
  if (json.kind !== "quality-attribute-baselines") fail("kind must be quality-attribute-baselines")
  if (typeof json.generatedAt !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(json.generatedAt)) {
    fail("generatedAt must be YYYY-MM-DD")
  }
  if (json.spec !== "SPEC-0185") fail("spec must be SPEC-0185")

  const protocolMeta = json.protocol
  if (!protocolMeta || typeof protocolMeta !== "object" || Array.isArray(protocolMeta)) {
    fail("protocol metadata missing")
  } else {
    if (protocolMeta.schemaVersion !== "1.0.0") fail("protocol.schemaVersion must be 1.0.0")
    if (protocolMeta.path !== "docs/analysis/quality/quality-attribute-baselines.md") {
      fail("protocol.path mismatch")
    }
    if (protocolMeta.quantileRule !== "linear-interpolation-R7") {
      fail("protocol.quantileRule must be linear-interpolation-R7")
    }
    if (
      typeof protocolMeta.quantileTolerance !== "number" ||
      !(protocolMeta.quantileTolerance > 0) ||
      protocolMeta.quantileTolerance > 0.001
    ) {
      fail("protocol.quantileTolerance must be a number in (0, 0.001]")
    }
    for (const field of [
      "quantileRuleDescription",
      "rounding",
      "timingMethod",
      "envShape",
      "oraclePolicy",
      "outlierPolicy",
      "advisoryBudgetPolicy",
      "fixtureCleanup",
    ]) {
      if (isPlaceholderValue(protocolMeta[field])) fail(`protocol.${field} missing or placeholder`)
    }
    const wc = protocolMeta.warmColdDefinitions
    if (!wc || typeof wc !== "object") {
      fail("protocol.warmColdDefinitions missing")
    } else {
      if (isPlaceholderValue(wc.cold)) fail("protocol.warmColdDefinitions.cold missing or placeholder")
      if (isPlaceholderValue(wc.warm)) fail("protocol.warmColdDefinitions.warm missing or placeholder")
    }
  }

  // --- frozen subject metadata --------------------------------------------
  const subject = json.subject
  if (!subject || typeof subject !== "object") {
    fail("subject metadata missing")
  } else {
    if (!isHex40(subject.commit)) fail("subject.commit must be a 40-char non-zero commit hex")
    if (subject.commit !== FROZEN_COMMIT) fail(`subject.commit must equal frozen subject ${FROZEN_COMMIT}`)
    if (!isHex40(subject.tree)) fail("subject.tree must be a 40-char non-zero tree hex")
    if (isPlaceholderValue(subject.branch)) fail("subject.branch missing or placeholder")
    if (subject.package?.name !== "agent-skills" || subject.package?.version !== "1.0.0") {
      fail("subject.package must be agent-skills@1.0.0")
    }
    const archive = subject.archive
    if (!archive || typeof archive !== "object") {
      fail("subject.archive missing")
    } else {
      if (archive.sha256 !== FROZEN_ARCHIVE_SHA256 || !/^[0-9a-f]{64}$/.test(archive.sha256 ?? "")) {
        fail("subject.archive.sha256 must equal frozen archive SHA-256")
      }
      if (archive.bytes !== FROZEN_ARCHIVE_BYTES) fail("subject.archive.bytes must equal frozen archive bytes")
      if (archive.manifestFormatVersion !== 1) fail("subject.archive.manifestFormatVersion must be 1")
      if (archive.manifestEntries !== 217) fail("subject.archive.manifestEntries must be 217")
      if (archive.tarEntries !== 218) fail("subject.archive.tarEntries must be 218")
      if (archive.sourceCommit !== subject.commit) fail("subject.archive.sourceCommit must match subject.commit")
      if (archive.tag !== "v1.0.0") fail("subject.archive.tag must be v1.0.0")
      if (isPlaceholderValue(archive.filename)) fail("subject.archive.filename missing")
    }
  }

  // --- tools / platform / hardware ----------------------------------------
  const tools = json.tools
  if (!tools || typeof tools !== "object") {
    fail("tools missing")
  } else {
    if (typeof tools.node !== "string" || !/^v24\.\d+\.\d+$/.test(tools.node)) {
      fail("tools.node must be an observed Node 24 version")
    }
    for (const field of ["npm", "npx", "tsc", "dependencyCruiser"]) {
      if (isPlaceholderValue(tools[field])) fail(`tools.${field} missing or placeholder`)
    }
  }
  const ph = json.platformHardware
  if (!ph || typeof ph !== "object") {
    fail("platformHardware missing")
  } else {
    for (const field of ["platform", "os", "kernel", "arch", "cpu", "host"]) {
      if (isPlaceholderValue(ph[field])) fail(`platformHardware.${field} missing or placeholder`)
    }
    if (ph.platform !== "darwin") fail("platformHardware.platform must be observed darwin")
    if (ph.arch !== "arm64") fail("platformHardware.arch must be observed arm64")
    if (!Number.isInteger(ph.logicalCpus) || ph.logicalCpus <= 0) fail("platformHardware.logicalCpus invalid")
    if (!Number.isInteger(ph.physicalCpus) || ph.physicalCpus <= 0) fail("platformHardware.physicalCpus invalid")
    if (!Number.isInteger(ph.memoryBytes) || ph.memoryBytes <= 0) fail("platformHardware.memoryBytes invalid")
  }

  // --- fixtures ------------------------------------------------------------
  if (!Array.isArray(json.fixtures) || json.fixtures.length < 8) {
    fail("fixtures: expected an array of fixture metadata entries")
  } else {
    const ids = new Set()
    for (const fixture of json.fixtures) {
      if (isPlaceholderValue(fixture?.id)) {
        fail("fixtures: entry missing id")
        continue
      }
      if (ids.has(fixture.id)) fail(`fixtures: duplicate id ${fixture.id}`)
      ids.add(fixture.id)
      for (const field of ["description", "creation", "cleanup", "scope"]) {
        if (isPlaceholderValue(fixture[field])) fail(`fixtures.${fixture.id}.${field} missing or placeholder`)
      }
      if (
        !isSha256Digest(fixture.digest) &&
        !(typeof fixture.digest === "string" && fixture.digest.startsWith("not-a-fixture-tree"))
      ) {
        fail(`fixtures.${fixture.id}.digest must be a sha256 digest or explicit ephemeral marker`)
      }
      if (!Number.isInteger(fixture.files) || fixture.files < 0) fail(`fixtures.${fixture.id}.files invalid`)
      if (!Number.isInteger(fixture.bytes) || fixture.bytes < 0) fail(`fixtures.${fixture.id}.bytes invalid`)
      if (!/removed|clean|finally/i.test(fixture.cleanup)) {
        fail(`fixtures.${fixture.id}.cleanup must describe removal/cleanup`)
      }
    }
    for (const required of [
      "small-project",
      "medium-project",
      "malformed-profile",
      "large-profile-json",
      "permission-profile",
      "missing-profile",
      "large-skill-tree",
      "isolated-home-temp-root",
    ]) {
      if (!ids.has(required)) fail(`fixtures: missing required fixture ${required}`)
    }
  }

  // --- advisory budgets ----------------------------------------------------
  const budgetIds = new Set()
  if (!Array.isArray(json.advisoryBudgets) || json.advisoryBudgets.length < 4) {
    fail("advisoryBudgets: expected at least four advisory-only budget proposals")
  } else {
    for (const budget of json.advisoryBudgets) {
      if (!budget || typeof budget !== "object" || Array.isArray(budget)) {
        fail("advisoryBudgets: entry must be an object")
        continue
      }
      if (isPlaceholderValue(budget.id)) fail("advisoryBudgets: entry missing id")
      else if (budgetIds.has(budget.id)) fail(`advisoryBudgets: duplicate id ${budget.id}`)
      else budgetIds.add(budget.id)
      if (isPlaceholderValue(budget.owner)) fail(`advisoryBudgets.${budget.id}: owner missing or placeholder`)
      if (isPlaceholderValue(budget.scope)) fail(`advisoryBudgets.${budget.id}: scope missing or placeholder`)
      if (isPlaceholderValue(budget.rationale)) fail(`advisoryBudgets.${budget.id}: rationale missing`)
      if (isPlaceholderValue(budget.measurementPrerequisite)) {
        fail(`advisoryBudgets.${budget.id}: measurementPrerequisite missing`)
      }
      if (!["pending-human", "not-approved"].includes(budget.approvalStatus)) {
        fail(`advisoryBudgets.${budget.id}: approvalStatus must be pending-human or not-approved`)
      }
      if (budget.notEnforced !== true) fail(`advisoryBudgets.${budget.id}: notEnforced must be true`)
      for (const key of ["enforced", "thresholdEnforced", "ciEnforced"]) {
        if (Object.prototype.hasOwnProperty.call(budget, key) && budget[key] !== false) {
          fail(`advisoryBudgets.${budget.id}: forbidden enforcement marker ${key}`)
        }
      }
      if (!Array.isArray(budget.scenarioIds) || budget.scenarioIds.length === 0) {
        fail(`advisoryBudgets.${budget.id}: scenarioIds must be a non-empty array`)
      }
    }
  }

  // --- scenarios -----------------------------------------------------------
  const scenarios = json.scenarios
  const scenarioIds = new Set()
  const topLevelBudgetIds = new Set(budgetIds)
  if (!Array.isArray(scenarios) || scenarios.length === 0) {
    fail("scenarios: expected non-empty array")
  } else {
    const areas = new Set()
    for (const scenario of scenarios) {
      if (!scenario || typeof scenario !== "object") {
        fail("scenarios: entry must be an object")
        continue
      }
      const id = scenario.id
      if (isPlaceholderValue(id)) {
        fail("scenarios: entry missing id")
        continue
      }
      if (scenarioIds.has(id)) fail(`scenarios: duplicate id ${id}`)
      scenarioIds.add(id)
      if (isPlaceholderValue(scenario.title)) fail(`${id}: title missing or placeholder`)
      if (!REQUIRED_AREAS.includes(scenario.area)) fail(`${id}: unknown area ${scenario.area}`)
      else areas.add(scenario.area)
      if (!["measured", "unmeasured", "unsupported"].includes(scenario.status)) {
        fail(`${id}: invalid status ${scenario.status}`)
      }
      if (!["cold", "warm", "not-applicable"].includes(scenario.temperature)) {
        fail(`${id}: invalid temperature ${scenario.temperature}`)
      }
      if (scenario.area === "cli-startup" && scenario.status === "measured") {
        if (!["cold", "warm"].includes(scenario.temperature)) {
          fail(`${id}: measured CLI scenario needs cold/warm temperature`)
        }
      }
      if (scenario.status !== "measured" && scenario.temperature !== "not-applicable") {
        fail(`${id}: non-measured scenario must use temperature not-applicable`)
      }
      if (!Array.isArray(scenario.commands)) fail(`${id}: commands must be an array`)
      else {
        for (const command of scenario.commands) {
          if (!command || typeof command !== "object") {
            fail(`${id}: command must be an object`)
            continue
          }
          if (
            !Array.isArray(command.argv) ||
            command.argv.length === 0 ||
            command.argv.some((arg) => !isNonEmptyString(arg))
          ) {
            fail(`${id}: command.argv must be a non-empty string array`)
          }
          if (isPlaceholderValue(command.cwd)) fail(`${id}: command.cwd missing`)
          const envOk =
            (typeof command.env === "string" && command.env.trim().length > 0) ||
            (command.env &&
              typeof command.env === "object" &&
              !Array.isArray(command.env) &&
              Object.keys(command.env).length > 0)
          if (!envOk) fail(`${id}: command.env missing`)
        }
      }
      if (!Array.isArray(scenario.advisoryBudgets)) {
        fail(`${id}: advisoryBudgets must be an array`)
      } else {
        for (const budgetRef of scenario.advisoryBudgets) {
          if (typeof budgetRef !== "string" || !topLevelBudgetIds.has(budgetRef)) {
            fail(`${id}: advisoryBudgets references unknown budget ${JSON.stringify(budgetRef)}`)
          }
        }
      }
      if (isPlaceholderValue(scenario.notes)) fail(`${id}: notes missing or placeholder`)
      if (!scenario.correctness || typeof scenario.correctness !== "object") {
        fail(`${id}: correctness missing`)
      }
      // Keep observed facts and narrative counts/notes as one source of truth.
      const facts = scenario.facts && typeof scenario.facts === "object" ? scenario.facts : {}
      if (Number.isInteger(facts.testFiles)) {
        for (const [label, text] of [
          ["oracle", scenario.correctness?.oracle],
          ["notes", scenario.notes],
        ]) {
          if (typeof text !== "string") continue
          for (const match of text.matchAll(/\b(\d+)\s+(?:test\s+)?files\b/gi)) {
            if (Number(match[1]) !== facts.testFiles) {
              fail(`${id}: ${label} mentions ${match[1]} files but facts.testFiles=${facts.testFiles}`)
            }
          }
        }
      }
      if (Number.isInteger(facts.tests)) {
        for (const [label, text] of [
          ["oracle", scenario.correctness?.oracle],
          ["notes", scenario.notes],
        ]) {
          if (typeof text !== "string") continue
          for (const match of text.matchAll(/\b(\d+)\s+tests\b/gi)) {
            if (Number(match[1]) !== facts.tests) {
              fail(`${id}: ${label} mentions ${match[1]} tests but facts.tests=${facts.tests}`)
            }
          }
        }
      }
      if (scenario.status === "measured" && typeof scenario.correctness?.observed === "string") {
        try {
          const observedFacts = JSON.parse(scenario.correctness.observed)
          if (observedFacts && typeof observedFacts === "object" && !Array.isArray(observedFacts)) {
            for (const [key, value] of Object.entries(observedFacts)) {
              if (
                typeof value === "number" &&
                Object.prototype.hasOwnProperty.call(facts, key) &&
                facts[key] !== value
              ) {
                fail(`${id}: facts.${key}=${facts[key]} contradicts correctness.observed.${key}=${value}`)
              }
            }
          }
        } catch {
          // observed is a human-readable summary for some scenarios; only JSON
          // observations can be cross-checked structurally.
        }
      }

      if (scenario.status === "measured") {
        if (scenario.reason !== null && scenario.reason !== undefined && !isNonEmptyString(scenario.reason)) {
          fail(`${id}: measured reason must be null or non-empty`)
        }
        if (!Array.isArray(scenario.commands) || scenario.commands.length === 0) {
          fail(`${id}: measured scenario needs at least one exact command`)
        }
        if (!Number.isInteger(scenario.repetitions) || scenario.repetitions < 3) {
          fail(`${id}: measured repetitions must be an integer >= 3`)
        }
        if (scenario.sampleCount !== scenario.repetitions) {
          fail(`${id}: sampleCount must equal repetitions`)
        }
        if (!Array.isArray(scenario.rawSamples) || scenario.rawSamples.length === 0) {
          fail(`${id}: measured scenario needs non-empty rawSamples`)
        } else {
          if (scenario.rawSamples.length !== scenario.repetitions) {
            fail(`${id}: rawSamples length must equal repetitions`)
          }
          if (scenario.rawSamples.some((sample) => typeof sample !== "number" || !Number.isFinite(sample) || sample < 0)) {
            fail(`${id}: rawSamples must be finite non-negative numbers`)
          }
          const summary = scenario.summary
          if (!summary || typeof summary !== "object") {
            fail(`${id}: summary missing`)
          } else {
            const tolerance = protocolMeta?.quantileTolerance ?? 0
            const recomputed = summarizeSamples(scenario.rawSamples)
            for (const field of ["count", "p50", "p95", "min", "max", "mean"]) {
              if (typeof summary[field] !== "number" || !Number.isFinite(summary[field])) {
                fail(`${id}: summary.${field} missing or not numeric`)
              }
            }
            if (summary.count !== recomputed.count) fail(`${id}: summary.count mismatch`)
            for (const field of ["p50", "p95", "min", "max", "mean"]) {
              if (
                typeof summary[field] === "number" &&
                Math.abs(summary[field] - recomputed[field]) > tolerance + 1e-9
              ) {
                fail(
                  `${id}: summary.${field}=${summary[field]} inconsistent with recomputed ${recomputed[field].toFixed(6)} (tolerance ${tolerance})`,
                )
              }
            }
          }
        }
        if (isPlaceholderValue(scenario.units)) fail(`${id}: units missing or placeholder`)
        if (
          !scenario.correctness ||
          scenario.correctness.passed !== true ||
          isPlaceholderValue(scenario.correctness.oracle) ||
          isPlaceholderValue(scenario.correctness.observed)
        ) {
          fail(`${id}: measured correctness needs passed true, oracle and observed`)
        }
      } else {
        if (isPlaceholderValue(scenario.reason)) fail(`${id}: ${scenario.status} scenario needs a reason`)
        if (isPlaceholderValue(scenario.owner)) fail(`${id}: ${scenario.status} scenario needs an owner`)
        if (!Array.isArray(scenario.rawSamples) || scenario.rawSamples.length !== 0) {
          fail(`${id}: non-measured scenario rawSamples must be empty`)
        }
        if (scenario.repetitions !== 0 || scenario.sampleCount !== 0) {
          fail(`${id}: non-measured scenario repetitions/sampleCount must be 0`)
        }
        if (scenario.summary !== null) fail(`${id}: non-measured scenario summary must be null`)
        if (scenario.units !== null) fail(`${id}: non-measured scenario units must be null`)
        if (
          !scenario.correctness ||
          scenario.correctness.passed !== null ||
          isPlaceholderValue(scenario.correctness.oracle) ||
          isPlaceholderValue(scenario.correctness.observed)
        ) {
          fail(`${id}: non-measured correctness needs passed null, oracle and observed`)
        }
      }
    }
    for (const area of REQUIRED_AREAS) {
      if (!areas.has(area)) fail(`scenarios: required area ${area} is not covered`)
    }
    for (const required of REQUIRED_SCENARIO_IDS) {
      if (!scenarioIds.has(required)) fail(`scenarios: missing required scenario ${required}`)
    }
    for (const id of REQUIRED_NON_MEASURED_IDS) {
      const scenario = scenarios.find((entry) => entry.id === id)
      if (!scenario || scenario.status === "measured") {
        fail(`scenarios: ${id} must be explicitly unmeasured or unsupported`)
      }
    }
  }

  // --- counts + measured/unmeasured map -----------------------------------
  const counts = json.counts
  if (!counts || typeof counts !== "object") {
    fail("counts missing")
  } else {
    const actual = {
      total: Array.isArray(scenarios) ? scenarios.length : 0,
      measured: Array.isArray(scenarios) ? scenarios.filter((s) => s.status === "measured").length : 0,
      unmeasured: Array.isArray(scenarios) ? scenarios.filter((s) => s.status === "unmeasured").length : 0,
      unsupported: Array.isArray(scenarios) ? scenarios.filter((s) => s.status === "unsupported").length : 0,
    }
    for (const field of ["total", "measured", "unmeasured", "unsupported"]) {
      if (counts[field] !== actual[field]) {
        fail(`counts.${field}=${counts[field]} does not match scenarios (${actual[field]})`)
      }
    }
    if (counts.total !== counts.measured + counts.unmeasured + counts.unsupported) {
      fail("counts total does not equal measured+unmeasured+unsupported")
    }
  }
  const map = json.measuredVsUnmeasured
  if (!map || typeof map !== "object") {
    fail("measuredVsUnmeasured map missing")
  } else {
    for (const status of ["measured", "unmeasured", "unsupported"]) {
      const expected = Array.isArray(scenarios)
        ? scenarios.filter((s) => s.status === status).map((s) => s.id).sort()
        : []
      const listed = Array.isArray(map[status]) ? [...map[status]].sort() : null
      if (!listed || JSON.stringify(listed) !== JSON.stringify(expected)) {
        fail(`measuredVsUnmeasured.${status} does not match scenario statuses`)
      }
    }
  }

  // --- limitations / non-readiness / coordination -------------------------
  if (!Array.isArray(json.limitations) || json.limitations.length < 6) {
    fail("limitations: expected at least six honest limitation entries")
  } else {
    for (const limit of json.limitations) {
      if (!isNonEmptyString(limit) || PLACEHOLDER_VALUE.test(limit.trim())) {
        fail("limitations: entry missing or placeholder")
      }
    }
    const text = json.limitations.join(" ").toLowerCase()
    for (const keyword of [
      "single host",
      "node",
      "sample",
      "windows",
      "gzip",
      "memory",
      "production",
      "denial-of-service",
      "behavioral",
    ]) {
      if (!text.includes(keyword)) fail(`limitations: missing honest limit about ${keyword}`)
    }
  }
  if (isPlaceholderValue(json.nonReadinessStatement)) {
    fail("nonReadinessStatement missing or placeholder")
  } else {
    const lower = json.nonReadinessStatement.toLowerCase()
    if (!lower.includes("not production readiness") || !lower.includes("no production certification")) {
      fail("nonReadinessStatement must state not production readiness and no production certification")
    }
    if (!lower.includes("no denial-of-service guarantee")) {
      fail("nonReadinessStatement must state no denial-of-service guarantee")
    }
  }
  if (!json.coordination || typeof json.coordination !== "object") {
    fail("coordination map missing")
  } else {
    for (const issue of ["#109", "#110", "#112", "#71", "#65", "#102"]) {
      if (isPlaceholderValue(json.coordination[issue])) {
        fail(`coordination.${issue} missing or placeholder`)
      }
    }
  }

  // --- JSON forbidden enforcement / claim markers -------------------------
  const jsonText = JSON.stringify(json)
  for (const pattern of [
    /"approvalStatus"\s*:\s*"approved"/,
    /"notEnforced"\s*:\s*false/,
    /"enforced"\s*:\s*true/,
    /"thresholdEnforced"\s*:\s*true/,
    /"ciEnforced"\s*:\s*true/,
    /ADVISORY_BUDGET_ENFORCED/,
    /THRESHOLD_ENFORCED/,
  ]) {
    if (pattern.test(jsonText)) fail(`json: forbidden enforcement marker ${pattern}`)
  }
  for (const pattern of FORBIDDEN_CLAIM_PATTERNS) {
    if (pattern.test(jsonText)) fail(`json: forbidden overclaim ${pattern}`)
  }

  // --- Markdown protocol/report checks ------------------------------------
  const requireMarkers = (label, text, markers) => {
    if (!isNonEmptyString(text)) return
    const lower = text.toLowerCase()
    for (const marker of markers) {
      if (!lower.includes(marker.toLowerCase())) {
        fail(`${label}: missing required marker ${JSON.stringify(marker)}`)
      }
    }
  }
  requireMarkers("protocol", protocol, [
    "linear-interpolation-R7",
    "0.001",
    "Frozen subject",
    "Tool versions",
    "Platform and hardware",
    "Fixture identity",
    "Warm and cold",
    "monotonic",
    "independent correctness oracle",
    "Scenario matrix",
    "advisory",
    "human approval",
    "not CI-enforced",
    "#109",
    "#110",
    "#112",
    "#71",
    "#65",
    "#102",
    "Honest limits",
    "no new runner",
    "not production readiness",
    "no production certification",
    "no denial-of-service guarantee",
    "no behavioral superiority",
    "single-host",
  ])
  requireMarkers("report", report, [
    "quality-attribute baselines",
    "#109",
    "#110",
    "#112",
    "#71",
    "#65",
    "#102",
    "Advisory budgets",
    "Honest limits",
    "Non-readiness",
    "not production readiness",
    "no production certification",
    "no denial-of-service guarantee",
    "no behavioral superiority",
    "single-host",
    "not CI-enforced",
    "Raw samples",
    "Fixture digests",
  ])
  if (isNonEmptyString(report)) {
    if (!report.includes(FROZEN_COMMIT)) fail("report: subject commit does not match JSON frozen commit")
    if (!report.includes(FROZEN_ARCHIVE_SHA256)) fail("report: archive SHA-256 does not match JSON subject")
    if (!report.includes(String(FROZEN_ARCHIVE_BYTES))) fail("report: archive bytes do not match JSON subject")
    if (Array.isArray(scenarios)) {
      for (const scenario of scenarios) {
        if (isNonEmptyString(scenario.id) && !report.includes(scenario.id)) {
          fail(`report: scenario id ${scenario.id} missing from report`)
        }
      }
    }
    if (counts && typeof counts === "object") {
      const countLine = `Scenario counts: total=${counts.total} measured=${counts.measured} unmeasured=${counts.unmeasured} unsupported=${counts.unsupported}`
      if (!report.includes(countLine)) fail(`report: missing exact count line ${JSON.stringify(countLine)}`)
    }
    if (Array.isArray(json.advisoryBudgets)) {
      for (const budget of json.advisoryBudgets) {
        if (isNonEmptyString(budget.id) && !report.includes(budget.id)) {
          fail(`report: advisory budget ${budget.id} missing from report`)
        }
        if (isNonEmptyString(budget.owner) && !report.includes(budget.owner)) {
          fail(`report: advisory budget owner ${budget.owner} missing from report`)
        }
      }
    }
    if (Array.isArray(json.fixtures)) {
      for (const fixture of json.fixtures) {
        if (isSha256Digest(fixture.digest) && !report.includes(fixture.digest)) {
          fail(`report: fixture digest ${fixture.id} missing from report`)
        }
      }
    }
    if (json.tools?.node && !report.includes(json.tools.node)) {
      fail("report: tool node version missing from report")
    }
    if (json.platformHardware?.cpu && !report.includes(json.platformHardware.cpu)) {
      fail("report: CPU/hardware fact missing from report")
    }
    crossCheckReportScenarios({
      report,
      scenarios,
      tolerance: protocolMeta?.quantileTolerance ?? 0,
      fail,
    })
  }
  for (const pattern of FORBIDDEN_CLAIM_PATTERNS) {
    if (pattern.test(report ?? "")) fail(`report: forbidden overclaim ${pattern}`)
    if (pattern.test(protocol ?? "")) fail(`protocol: forbidden overclaim ${pattern}`)
  }
  for (const [label, text] of [
    ["report", report ?? ""],
    ["protocol", protocol ?? ""],
  ]) {
    if (/(?<!not )(?<!not-)CI-enforced/i.test(text)) {
      fail(`${label}: advisory budgets must be explicitly not CI-enforced`)
    }
    for (const pattern of [/ADVISORY_BUDGET_ENFORCED/, /THRESHOLD_ENFORCED/]) {
      if (pattern.test(text)) fail(`${label}: forbidden enforcement marker ${pattern}`)
    }
  }

  return errors
}

function loadEvidence() {
  const json = JSON.parse(readFileSync(JSON_PATH, "utf8"))
  const report = readFileSync(REPORT_PATH, "utf8")
  const protocol = readFileSync(PROTOCOL_PATH, "utf8")
  return { json, report, protocol }
}

test("current quality-attribute baseline evidence passes structural, quantile, metadata and advisory validation", () => {
  const evidence = loadEvidence()
  const errors = validateEvidence(evidence)
  assert.deepEqual(errors, [])
  assert.equal(evidence.json.schemaVersion, "1.0.0")
  assert.equal(evidence.json.subject.commit, FROZEN_COMMIT)
  assert.ok(evidence.json.scenarios.length >= REQUIRED_SCENARIO_IDS.length)
})

test("validation rejects tampered, placeholder, inconsistent and advisory-enforced fixtures in memory", () => {
  const base = loadEvidence()
  assert.deepEqual(validateEvidence(structuredClone(base)), [])

  const cases = [
    [
      "missing schema version",
      (m) => {
        delete m.json.schemaVersion
      },
      /schemaVersion/,
    ],
    [
      "tampered subject commit",
      (m) => {
        m.json.subject.commit = "a".repeat(40)
      },
      /subject\.commit/,
    ],
    [
      "placeholder subject commit",
      (m) => {
        m.json.subject.commit = "0".repeat(40)
        m.report = m.report.replaceAll(FROZEN_COMMIT, "0".repeat(40))
      },
      /subject\.commit/,
    ],
    [
      "tampered archive sha",
      (m) => {
        m.json.subject.archive.sha256 = "0".repeat(64)
      },
      /subject\.archive\.sha256/,
    ],
    [
      "missing required scenario",
      (m) => {
        m.json.scenarios = m.json.scenarios.filter((s) => s.id !== "archive-smoke-duration")
      },
      /missing required scenario archive-smoke-duration/,
    ],
    [
      "empty raw samples",
      (m) => {
        const s = m.json.scenarios.find((entry) => entry.status === "measured")
        s.rawSamples = []
      },
      /rawSamples/,
    ],
    [
      "tampered p50 summary",
      (m) => {
        const s = m.json.scenarios.find((entry) => entry.status === "measured")
        s.summary.p50 += 1
      },
      /summary\.p50.*inconsistent/,
    ],
    [
      "sample count mismatch",
      (m) => {
        const s = m.json.scenarios.find((entry) => entry.status === "measured")
        s.sampleCount = s.repetitions + 1
      },
      /sampleCount/,
    ],
    [
      "missing correctness",
      (m) => {
        const s = m.json.scenarios.find((entry) => entry.status === "measured")
        delete s.correctness
      },
      /correctness/,
    ],
    [
      "missing command",
      (m) => {
        const s = m.json.scenarios.find((entry) => entry.status === "measured")
        s.commands = []
      },
      /at least one exact command/,
    ],
    [
      "advisory budget notEnforced false",
      (m) => {
        m.json.advisoryBudgets[0].notEnforced = false
      },
      /notEnforced must be true|forbidden/,
    ],
    [
      "advisory budget approved",
      (m) => {
        m.json.advisoryBudgets[0].approvalStatus = "approved"
      },
      /approvalStatus/,
    ],
    [
      "advisory budget missing owner",
      (m) => {
        m.json.advisoryBudgets[0].owner = ""
      },
      /owner/,
    ],
    [
      "empty honest limits",
      (m) => {
        m.json.limitations = []
      },
      /limitations/,
    ],
    [
      "report commit drift",
      (m) => {
        m.report = m.report.replaceAll(FROZEN_COMMIT, "a".repeat(40))
      },
      /report: subject commit/,
    ],
    [
      "report missing scenario",
      (m) => {
        m.report = m.report.replaceAll("archive-smoke-duration", "removed-scenario")
      },
      /report: scenario id archive-smoke-duration missing/,
    ],
    [
      "report count drift",
      (m) => {
        m.report = m.report.replace(/Scenario counts: total=\d+ measured=\d+ unmeasured=\d+ unsupported=\d+/, "Scenario counts: total=1 measured=0 unmeasured=0 unsupported=0")
      },
      /missing exact count line/,
    ],
    [
      "production certification claim",
      (m) => {
        m.report += "\nPRODUCTION_CERTIFIED\n"
      },
      /forbidden overclaim/,
    ],
    [
      "DoS-free overclaim",
      (m) => {
        m.json.nonReadinessStatement += " This baseline is DoS-free."
      },
      /forbidden overclaim/,
    ],
    [
      "protocol placeholder",
      (m) => {
        m.protocol = "# TODO\n"
      },
      /protocol: missing required marker/,
    ],
    [
      "enforced marker in report",
      (m) => {
        m.report += "\nADVISORY_BUDGET_ENFORCED\n"
      },
      /forbidden enforcement marker/,
    ],
  ]

  for (const [label, mutate, expected] of cases) {
    const mutated = structuredClone(base)
    mutate(mutated)
    const errors = validateEvidence(mutated)
    assert.ok(errors.length > 0, `${label}: expected validation errors`)
    assert.ok(
      errors.some((message) => expected.test(message)),
      `${label}: expected an error matching ${expected}, got: ${errors.join(" | ")}`,
    )
  }
})

test("report and JSON per-scenario status, repetitions, raw samples and summaries agree; numeric drift fails", () => {
  const base = loadEvidence()
  assert.deepEqual(validateEvidence(structuredClone(base)), [])
  const scenarioId = "dev-lib-tests"
  const scenario = base.json.scenarios.find((entry) => entry.id === scenarioId)
  assert.ok(scenario, "precondition: dev-lib-tests scenario present")

  const replaceDetailLine = (report, id, prefix, transform) => {
    const lines = report.split("\n")
    let inBlock = false
    let changed = false
    for (let index = 0; index < lines.length; index += 1) {
      if (lines[index].startsWith(`### \`${id}\` — `)) {
        inBlock = true
        continue
      }
      if (inBlock && (lines[index].startsWith("### ") || lines[index].startsWith("## "))) break
      if (inBlock && lines[index].startsWith(prefix)) {
        lines[index] = transform(lines[index])
        changed = true
        break
      }
    }
    assert.equal(changed, true, `precondition: ${prefix} line for ${id}`)
    return lines.join("\n")
  }
  const mutateTableField = (report, id, field, transform) => {
    const cellIndex = { area: 2, status: 3, temperature: 4, repetitions: 5, p50: 6, p95: 7, min: 8, max: 9, mean: 10, units: 11, oracle: 12 }
    const lines = report.split("\n")
    let changed = false
    for (let index = 0; index < lines.length; index += 1) {
      if (!lines[index].startsWith(`| \`${id}\` | `)) continue
      const parts = lines[index].split("|")
      assert.equal(parts.length, 14, `precondition: table row columns for ${id}`)
      parts[cellIndex[field]] = ` ${transform(parts[cellIndex[field]].trim())} `
      lines[index] = parts.join("|")
      changed = true
      break
    }
    assert.equal(changed, true, `precondition: table row for ${id}`)
    return lines.join("\n")
  }

  const driftCases = [
    [
      "detail raw sample drift",
      (report) =>
        replaceDetailLine(report, scenarioId, "- Raw samples: ", (line) => {
          const match = line.match(/`(\[[^\]]*\])`$/)
          assert.ok(match, "precondition: raw samples line")
          const samples = JSON.parse(match[1])
          samples[0] += 1
          return `- Raw samples: \`${JSON.stringify(samples)}\``
        }),
      /report detail raw samples: value drift/,
    ],
    [
      "detail summary drift",
      (report) =>
        replaceDetailLine(report, scenarioId, "- Summary: ", (line) =>
          line.replace(/p50=([-0-9.eE]+)/, (_, value) => `p50=${String(Number(value) + 1)}`),
        ),
      /report detail summary: p50 drift/,
    ],
    [
      "detail status drift",
      (report) =>
        replaceDetailLine(report, scenarioId, "- Area: ", (line) =>
          line.replace("status: **measured**", "status: **unmeasured**"),
        ),
      /report detail: status drift/,
    ],
    [
      "summary table p50 drift",
      (report) => mutateTableField(report, scenarioId, "p50", (value) => String(Number(value) + 1)),
      /report summary table: p50 drift/,
    ],
    [
      "summary table repetitions drift",
      (report) => mutateTableField(report, scenarioId, "repetitions", (value) => String(Number(value) + 1)),
      /report summary table: repetitions drift/,
    ],
  ]
  for (const [label, mutateReport, expected] of driftCases) {
    const mutated = structuredClone(base)
    mutated.report = mutateReport(mutated.report)
    const errors = validateEvidence(mutated)
    assert.ok(errors.length > 0, `${label}: expected validation errors`)
    assert.ok(
      errors.some((message) => expected.test(message)),
      `${label}: expected ${expected}, got: ${errors.join(" | ")}`,
    )
  }

  const noteDrift = structuredClone(base)
  const noteScenario = noteDrift.json.scenarios.find((entry) => entry.id === scenarioId)
  noteScenario.notes = noteScenario.notes.replace("over 39 test files", "over 42 test files")
  const noteErrors = validateEvidence(noteDrift)
  assert.ok(
    noteErrors.some((message) => /facts\.testFiles=39/.test(message)),
    `narrative count drift must fail against facts.testFiles: ${noteErrors.join(" | ")}`,
  )
})

test("validator checks consistency, not timing thresholds", () => {
  const base = loadEvidence()
  const mutated = structuredClone(base)
  const scenario = mutated.json.scenarios.find((entry) => entry.status === "measured")
  const id = scenario.id
  scenario.rawSamples = scenario.rawSamples.map((sample, index) => sample * 1000000 + index + 123)
  const recomputed = summarizeSamples(scenario.rawSamples)
  scenario.summary = {
    count: recomputed.count,
    p50: Math.round(recomputed.p50 * 1000) / 1000,
    p95: Math.round(recomputed.p95 * 1000) / 1000,
    min: Math.round(recomputed.min * 1000) / 1000,
    max: Math.round(recomputed.max * 1000) / 1000,
    mean: Math.round(recomputed.mean * 1000) / 1000,
  }
  // Keep the Markdown report numerically consistent with the mutated JSON so
  // the only change under test is the sample magnitude (no threshold check).
  mutated.report = mutated.report
    .split("\n")
    .map((line) => {
      if (line.startsWith(`| \`${id}\` | `)) {
        const parts = line.split("|")
        parts[5] = ` ${scenario.repetitions} `
        parts[6] = ` ${scenario.summary.p50} `
        parts[7] = ` ${scenario.summary.p95} `
        parts[8] = ` ${scenario.summary.min} `
        parts[9] = ` ${scenario.summary.max} `
        parts[10] = ` ${scenario.summary.mean} `
        return parts.join("|")
      }
      return line
    })
    .join("\n")
  {
    const lines = mutated.report.split("\n")
    let inBlock = false
    for (let index = 0; index < lines.length; index += 1) {
      if (lines[index].startsWith(`### \`${id}\` — `)) {
        inBlock = true
        continue
      }
      if (inBlock && (lines[index].startsWith("### ") || lines[index].startsWith("## "))) break
      if (!inBlock) continue
      if (lines[index].startsWith("- Raw samples: ")) {
        lines[index] = `- Raw samples: \`${JSON.stringify(scenario.rawSamples)}\``
      } else if (lines[index].startsWith("- Summary: ")) {
        lines[index] = `- Summary: p50=${scenario.summary.p50}, p95=${scenario.summary.p95}, min=${scenario.summary.min}, max=${scenario.summary.max}, mean=${scenario.summary.mean}, count=${scenario.summary.count}`
      }
    }
    mutated.report = lines.join("\n")
  }
  assert.deepEqual(validateEvidence(mutated), [])
})

test("quantile rule is linear interpolation R-7 as documented", () => {
  assert.equal(quantileR7([10], 0.5), 10)
  assert.equal(quantileR7([1, 2, 3, 4], 0.5), 2.5)
  assert.ok(Math.abs(quantileR7([1, 2, 3, 4], 0.95) - 3.85) < 1e-9)
  assert.equal(quantileR7([10, 20, 30, 40, 50], 0.95), 48)
  assert.equal(quantileR7([5, 1, 3], 0.5), 3)
  assert.ok(Number.isNaN(quantileR7([], 0.5)))
})
