// eval-economics.mjs — pure aggregation over recorded eval run artifacts.
//
// This is a read-only economics audit, not a runner or a cache. It reuses the
// existing pure rules for infrastructure/contamination (runcheck), reuse
// identity (cache) and outcome vocabulary (result), and composes them into
// deterministic distributions and counts. Anything not recorded is `unknown`,
// never zero and never estimated.

import { IDENTITY_INPUTS, armIdentity, canonical, gradingHashFromDraw, isolationContract } from "./evals/cache.mjs"
import { infrastructureOf, repetitionsOf } from "./evals/runcheck.mjs"

export const SCHEMA_VERSION = 1

const TOKEN_FIELDS = ["input", "output", "reasoning", "cacheRead", "cacheWrite"]
const PHASE_FIELDS = ["stagingMs", "inferenceMs", "toolExecutionMs", "gradingMs", "queueMs"]

export function percentile(values, p) {
  const sorted = values.filter((v) => typeof v === "number" && Number.isFinite(v)).sort((a, b) => a - b)
  if (!sorted.length) return null
  const index = Math.max(0, Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1))
  return sorted[index]
}

export function distribution(values) {
  const present = values.filter((v) => typeof v === "number" && Number.isFinite(v))
  if (!present.length) {
    return { known: false, count: 0, median: null, p95: null, min: null, max: null }
  }
  const sorted = [...present].sort((a, b) => a - b)
  return {
    known: true,
    count: present.length,
    median: percentile(sorted, 0.5),
    p95: percentile(sorted, 0.95),
    min: sorted[0],
    max: sorted[sorted.length - 1],
  }
}

function msBetween(start, end) {
  const a = Date.parse(start ?? "")
  const b = Date.parse(end ?? "")
  return Number.isFinite(a) && Number.isFinite(b) && b >= a ? b - a : null
}

function tokenSum(execution) {
  const tokens = execution?.tokens
  if (!tokens || typeof tokens !== "object") return null
  let total = 0
  let known = false
  for (const field of TOKEN_FIELDS) {
    const value = tokens[field]
    if (typeof value === "number" && Number.isFinite(value)) {
      total += value
      known = true
    }
  }
  return known ? total : null
}

function isoContract(draw, manifest) {
  return isolationContract(draw?.isolation ?? manifest?.params?.isolation)
}

export function drawIdentity({ manifest = null, result = null, draw = null } = {}) {
  const model = manifest?.params?.effectiveModel ?? manifest?.model ?? draw?.meta?.model ?? result?.meta?.model ?? null
  return armIdentity({
    model,
    promptHash: draw?.promptHash ?? result?.promptHash ?? null,
    fixtureHash: draw?.fixtureHash ?? result?.fixtureHash ?? null,
    gradingHash: draw?.gradingHash ?? gradingHashFromDraw(draw ?? result),
    skillHash: draw?.skillHash ?? result?.skillHash ?? null,
    isolation: isoContract(draw ?? result, manifest),
  })
}

// `runs` is an array of `{ manifest, cases }`, where `cases` is an array of
// parsed `cases/<name>/result.json` records. No filesystem, network or clock.
export function analyzeEvaluationEconomics({ runs = [], snapshot = null } = {}) {
  const runDurations = []
  const drawDurations = []
  const tokensByField = Object.fromEntries(TOKEN_FIELDS.map((field) => [field, 0]))
  const tokensSeen = Object.fromEntries(TOKEN_FIELDS.map((field) => [field, 0]))
  const outcome = {
    draws: 0,
    clean: 0,
    passed: 0,
    failed: 0,
    infrastructure: 0,
    contaminated: 0,
    aborted: 0,
    retried: 0,
    attempts: 0,
    stoppedEarly: 0,
    tokensKnown: 0,
    tokensUnknown: 0,
    tokensTotal: 0,
    tokenFieldsKnown: tokensSeen,
  }
  const levels = {}
  const models = {}
  const arms = {}
  const identityGroups = new Map()
  const caseMap = new Map()
  const runStatuses = {}
  let runsWithCases = 0
  let caseResults = 0
  let completedRuns = 0

  for (const run of runs) {
    const manifest = run?.manifest ?? {}
    const level = manifest.level ?? "unknown"
    const model = manifest.params?.effectiveModel ?? manifest.model ?? "unknown"
    const arm = manifest.arm ?? "unknown"
    levels[level] = (levels[level] ?? 0) + 1
    models[model] = (models[model] ?? 0) + 1
    arms[arm] = (arms[arm] ?? 0) + 1
    const status = manifest.status ?? "unknown"
    runStatuses[status] = (runStatuses[status] ?? 0) + 1
    if (status === "completed") completedRuns++
    const wall = msBetween(manifest.startedAt, manifest.finishedAt)
    if (wall !== null) runDurations.push(wall)
    const cases = Array.isArray(run?.cases) ? run.cases : []
    if (cases.length) runsWithCases++

    for (const result of cases) {
      if (!result || typeof result !== "object") continue
      caseResults++
      const skill = result.skill ?? manifest.label ?? "unknown"
      const caseId = `${skill}#${result.case}`
      if (!caseMap.has(caseId)) caseMap.set(caseId, { skill, case: result.case, arms: {} })
      const draws = repetitionsOf(result)
      if (result.stoppedEarly || draws.some((d) => d?.stoppedEarly)) outcome.stoppedEarly++
      for (const draw of draws) {
        outcome.draws++
        const infrastructure = Boolean(infrastructureOf(draw)) || draw?.infrastructure === true
        const contaminated = draw?.contaminated === true || (typeof draw?.contaminated === "number" && draw.contaminated > 0)
        const statusDraw = draw?.status ?? "unknown"
        const exec = draw?.execution ?? {}
        const duration = typeof exec.durationMs === "number" && Number.isFinite(exec.durationMs) ? exec.durationMs : null
        if (duration !== null) drawDurations.push(duration)
        const tokens = tokenSum(exec)
        if (tokens === null) outcome.tokensUnknown++
        else {
          outcome.tokensKnown++
          outcome.tokensTotal += tokens
        }
        if (exec.tokens && typeof exec.tokens === "object") {
          for (const field of TOKEN_FIELDS) {
            if (typeof exec.tokens[field] === "number" && Number.isFinite(exec.tokens[field])) {
              tokensByField[field] += exec.tokens[field]
              tokensSeen[field]++
            }
          }
        }
        const failedExecution = Boolean(exec.error) || exec.exit === "timeout" || exec.exit === "stalled"
        if (failedExecution) outcome.aborted++
        const attempts = Number.isInteger(exec.attempts) ? exec.attempts : 1
        outcome.attempts += attempts
        if (attempts > 1 || (Number.isInteger(exec.retries) && exec.retries > 0)) outcome.retried++
        if (infrastructure) outcome.infrastructure++
        if (contaminated) outcome.contaminated++
        const clean = !infrastructure && !contaminated
        if (clean) {
          outcome.clean++
          if (statusDraw === "passed") outcome.passed++
          else if (statusDraw === "failed") outcome.failed++
        }
        const armBucket = (caseMap.get(caseId).arms[arm] ??= { draws: 0, clean: 0, passed: 0, failed: 0, infrastructure: 0, contaminated: 0 })
        armBucket.draws++
        if (clean) armBucket.clean++
        if (statusDraw === "passed" && clean) armBucket.passed++
        if (statusDraw === "failed" && clean) armBucket.failed++
        if (infrastructure) armBucket.infrastructure++
        if (contaminated) armBucket.contaminated++

        const identity = drawIdentity({ manifest, result, draw })
        const key = canonical(identity)
        if (!identityGroups.has(key)) identityGroups.set(key, { identity, draws: 0, runs: new Set() })
        const group = identityGroups.get(key)
        group.draws++
        group.runs.add(manifest.run ?? manifest.dir ?? "unknown")
      }
    }
  }

  const repeatedGroups = [...identityGroups.values()]
    .filter((group) => group.draws > 1)
    .map((group) => ({
      identity: group.identity,
      draws: group.draws,
      runs: [...group.runs].sort(),
      extraDraws: group.draws - 1,
    }))
    .sort((a, b) => b.draws - a.draws || canonical(a.identity).localeCompare(canonical(b.identity)))

  const lowDiscriminating = []
  let bothArmsCases = 0
  for (const [caseId, entry] of [...caseMap.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const armNames = Object.keys(entry.arms).sort()
    const withArm = entry.arms["with-skill"]
    const controlArm = entry.arms["without-skill"]
    if (withArm && controlArm && withArm.clean > 0 && controlArm.clean > 0) {
      bothArmsCases++
      const same =
        (withArm.passed === withArm.clean && controlArm.passed === controlArm.clean) ||
        (withArm.failed === withArm.clean && controlArm.failed === controlArm.clean)
      if (same) {
        lowDiscriminating.push({
          case: caseId,
          withSkill: { clean: withArm.clean, passed: withArm.passed, failed: withArm.failed },
          control: { clean: controlArm.clean, passed: controlArm.passed, failed: controlArm.failed },
        })
      }
    }
  }

  const unknown = []
  if (outcome.tokensUnknown > 0) unknown.push("tokens-unavailable-for-some-draws")
  unknown.push("staging-inference-tool-grading-queue-times-not-recorded")
  unknown.push("cache-hits-misses-and-invalidation-causes-not-recorded")
  const tokenFieldsUnknown = TOKEN_FIELDS.filter((field) => !tokensSeen[field])
  if (tokenFieldsUnknown.length) unknown.push(`token-fields-unavailable:${tokenFieldsUnknown.join(",")}`)

  return {
    schema_version: SCHEMA_VERSION,
    snapshot,
    inventory: {
      runs: runs.length,
      completedRuns,
      runsWithCases,
      caseResults,
      runStatuses,
      levels,
      models,
      arms,
    },
    outcomes: outcome,
    costs: {
      runWallMs: distribution(runDurations),
      drawDurationMs: distribution(drawDurations),
      tokens: {
        total: outcome.tokensKnown > 0 ? outcome.tokensTotal : null,
        drawsKnown: outcome.tokensKnown,
        drawsUnknown: outcome.tokensUnknown,
        byField: tokensByField,
      },
      phases: Object.fromEntries(PHASE_FIELDS.map((field) => [field, null])),
    },
    identity: {
      inputs: IDENTITY_INPUTS,
      uniqueGroups: identityGroups.size,
      repeatedGroups: repeatedGroups.length,
      repeatedExtraDraws: repeatedGroups.reduce((sum, group) => sum + group.extraDraws, 0),
      repeated: repeatedGroups.slice(0, 20),
    },
    comparison: {
      casesWithCleanBothArms: bothArmsCases,
      lowDiscriminating,
    },
    cache: {
      hits: null,
      misses: null,
      invalidations: null,
      invalidationCauses: null,
      reason: "stored run artifacts do not record cache lookup outcomes",
    },
    unknown,
  }
}
