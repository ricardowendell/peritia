// bootstrap-operational.mjs — pure operational foundations helpers
// (SPEC-0136 / B6).
//
// Reads observed test-runner signals, maps closed knowledge triggers and
// evaluates explicit accepted rules/invariants/advisory metrics. It never
// executes commands, reads files, writes, installs, calls a skill or claims
// TDD chronology, behavioral completeness or universal quality from a runner
// exit or finite fixture.

export const OPERATIONAL_SCHEMA_VERSION = "1.0.0"
export const OPERATIONAL_PRODUCER = Object.freeze({ name: "bootstrap-operational", version: "1.0.0" })

export const TEST_PROVIDERS = Object.freeze(["node:test", "pytest"])
export const TEST_OUTCOMES = Object.freeze([
  "passed",
  "failed",
  "no_tests",
  "collection_error",
  "timeout",
  "invalid",
  "unknown",
])

const NULL_COUNTS = Object.freeze({
  tests: null,
  passed: null,
  failed: null,
  skipped: null,
  cancelled: null,
  errors: null,
})

function emptyCounts(overrides = {}) {
  return { ...NULL_COUNTS, ...overrides }
}

function lastNumber(text, pattern) {
  const matches = [...text.matchAll(pattern)]
  return matches.length ? Number(matches[matches.length - 1][1]) : null
}

function testRunObservation({ provider, command, exitCode, outcome, counts, detail }) {
  return {
    schema_version: OPERATIONAL_SCHEMA_VERSION,
    producer: { ...OPERATIONAL_PRODUCER },
    provider,
    command,
    exit_code: exitCode,
    outcome,
    passed: outcome === "passed",
    counts: emptyCounts(counts ?? {}),
    detail,
    behavioral_completeness: "unknown",
    tdd_signature: "not_evaluated",
  }
}

function evaluateNodeTest({ command, exitCode, stdout, stderr }) {
  const output = `${stdout}\n${stderr}`
  const tests = lastNumber(output, /ℹ tests (\d+)/g)
  const passed = lastNumber(output, /ℹ pass (\d+)/g)
  const failed = lastNumber(output, /ℹ fail (\d+)/g)
  const skipped = lastNumber(output, /ℹ skipped (\d+)/g)
  const cancelled = lastNumber(output, /ℹ cancelled (\d+)/g)
  const counts = emptyCounts({ tests, passed, failed, skipped, cancelled, errors: null })
  if (tests === null || passed === null || failed === null) {
    return testRunObservation({
      provider: "node:test",
      command,
      exitCode,
      outcome: "unknown",
      counts,
      detail: "node:test summary missing; verdict unknown",
    })
  }
  if (tests === 0) {
    return testRunObservation({
      provider: "node:test",
      command,
      exitCode,
      outcome: "no_tests",
      counts,
      detail: "node:test reported 0 tests; runner success is not a behavioral result",
    })
  }
  if (
    /ERR_MODULE_NOT_FOUND|Cannot find module|\[ERR_UNSUPPORTED_DIR_IMPORT\]|SyntaxError:|SyntaxError \[/.test(output) &&
    (failed > 0 || cancelled > 0 || exitCode !== 0)
  ) {
    return testRunObservation({
      provider: "node:test",
      command,
      exitCode,
      outcome: "collection_error",
      counts,
      detail: "node:test reported an import/module/syntax failure before a behavioral verdict",
    })
  }
  if (failed > 0 || cancelled > 0 || exitCode !== 0) {
    return testRunObservation({
      provider: "node:test",
      command,
      exitCode,
      outcome: "failed",
      counts,
      detail: "node:test reported failing or cancelled tests or a nonzero exit",
    })
  }
  if (passed > 0) {
    return testRunObservation({
      provider: "node:test",
      command,
      exitCode,
      outcome: "passed",
      counts,
      detail: "node:test exited 0 with passing tests; TDD chronology and completeness remain unknown",
    })
  }
  return testRunObservation({
    provider: "node:test",
    command,
    exitCode,
    outcome: "no_tests",
    counts,
    detail: "node:test reported no passing tests",
  })
}

function evaluatePytest({ command, exitCode, stdout, stderr }) {
  const output = `${stdout}\n${stderr}`
  const summaries = [...output.matchAll(/=+ ([^=\n]+?) in [\d.]+s =+/g)]
  const summary = summaries.length ? summaries[summaries.length - 1][1] : null
  const collectedMatch = output.match(/collected (\d+) items?/)
  const collected = collectedMatch ? Number(collectedMatch[1]) : null
  const passed = summary === null ? null : (summary.match(/(\d+) passed/) ? Number(summary.match(/(\d+) passed/)[1]) : 0)
  const failed = summary === null ? null : (summary.match(/(\d+) failed/) ? Number(summary.match(/(\d+) failed/)[1]) : 0)
  const skipped = summary === null ? null : (summary.match(/(\d+) skipped/) ? Number(summary.match(/(\d+) skipped/)[1]) : 0)
  const errors = summary === null ? null : (summary.match(/(\d+) errors?/) ? Number(summary.match(/(\d+) errors?/)[1]) : 0)
  const xfailed = summary === null ? 0 : (summary.match(/(\d+) xfailed/) ? Number(summary.match(/(\d+) xfailed/)[1]) : 0)
  const xpassed = summary === null ? 0 : (summary.match(/(\d+) xpassed/) ? Number(summary.match(/(\d+) xpassed/)[1]) : 0)
  const tests =
    collected ??
    (summary === null ? null : passed + failed + skipped + errors + xfailed + xpassed)
  const counts = emptyCounts({ tests, passed, failed, skipped, cancelled: null, errors })

  if (exitCode === 5 || /no tests ran|collected 0 items/.test(output)) {
    return testRunObservation({
      provider: "pytest",
      command,
      exitCode,
      outcome: "no_tests",
      counts,
      detail: "pytest collected no tests; exit 5/zero tests is not a behavioral result",
    })
  }
  if (
    exitCode === 2 ||
    (/ERROR collecting|ImportError while importing|ModuleNotFoundError|SyntaxError/.test(output) && exitCode !== 0)
  ) {
    return testRunObservation({
      provider: "pytest",
      command,
      exitCode,
      outcome: "collection_error",
      counts,
      detail: "pytest reported a collection/import failure or interruption",
    })
  }
  if (exitCode === 3 || exitCode === 4) {
    return testRunObservation({
      provider: "pytest",
      command,
      exitCode,
      outcome: "invalid",
      counts,
      detail: "pytest reported an internal or usage error",
    })
  }
  if (summary === null) {
    return testRunObservation({
      provider: "pytest",
      command,
      exitCode,
      outcome: "unknown",
      counts,
      detail: "pytest summary missing; verdict unknown",
    })
  }
  if (!/\d+ (?:passed|failed|skipped|errors?|xfailed|xpassed)/.test(summary)) {
    return testRunObservation({
      provider: "pytest",
      command,
      exitCode,
      outcome: "invalid",
      counts,
      detail: "pytest summary is malformed; verdict invalid",
    })
  }
  if (exitCode === 1 || failed > 0 || errors > 0) {
    return testRunObservation({
      provider: "pytest",
      command,
      exitCode,
      outcome: "failed",
      counts,
      detail: "pytest reported failing tests/errors or a nonzero exit",
    })
  }
  if (exitCode === 0 && passed > 0 && failed === 0 && errors === 0) {
    return testRunObservation({
      provider: "pytest",
      command,
      exitCode,
      outcome: "passed",
      counts,
      detail: "pytest exited 0 with passing tests; TDD chronology and completeness remain unknown",
    })
  }
  if (passed === 0 && failed === 0 && errors === 0) {
    return testRunObservation({
      provider: "pytest",
      command,
      exitCode,
      outcome: "no_tests",
      counts,
      detail: "pytest reported no passing tests",
    })
  }
  return testRunObservation({
    provider: "pytest",
    command,
    exitCode,
    outcome: "unknown",
    counts,
    detail: "pytest output did not establish a passing or failing verdict",
  })
}

export function evaluateTestRun(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("evaluateTestRun requires an observed test-run object")
  }
  const { provider, command, exitCode, stdout = "", stderr = "", timeout = false } = input
  if (!TEST_PROVIDERS.includes(provider)) {
    throw new Error(`unknown test runner provider: ${JSON.stringify(provider ?? null)}`)
  }
  if (typeof command !== "string" || !command.trim()) throw new Error("test run command must be a non-empty string")
  if (!Number.isInteger(exitCode)) throw new Error("test run exitCode must be an integer")
  if (typeof stdout !== "string" || typeof stderr !== "string") throw new Error("test run stdout/stderr must be strings")
  if (typeof timeout !== "boolean") throw new Error("test run timeout must be a boolean")
  if (timeout) {
    return testRunObservation({
      provider,
      command,
      exitCode,
      outcome: "timeout",
      counts: {},
      detail: "runner timed out before a verdict",
    })
  }
  return provider === "node:test"
    ? evaluateNodeTest({ command, exitCode, stdout, stderr })
    : evaluatePytest({ command, exitCode, stdout, stderr })
}

export const KNOWLEDGE_TRIGGERS = Object.freeze({
  "TRIGGER-DOMAIN-LANGUAGE": Object.freeze({
    id: "TRIGGER-DOMAIN-LANGUAGE",
    kind: "domain_language",
    trigger: "operator-confirmed, renamed or multiply spelled domain term",
    owner_hint: "existing ubiquitous-language or glossary document",
    suggested_skills: Object.freeze(["groom-backlog", "record-decision"]),
    mandatory: false,
    reason: "shared domain vocabulary prevents terminology drift; record only confirmed terms",
  }),
  "TRIGGER-ACCEPTED-INVARIANT": Object.freeze({
    id: "TRIGGER-ACCEPTED-INVARIANT",
    kind: "accepted_invariant",
    trigger: "known invariant violation or rule that must hold across valid domain states",
    owner_hint: "existing domain/architecture document and the test that owns the invariant",
    suggested_skills: Object.freeze(["review-code", "record-decision"]),
    mandatory: false,
    reason: "an explicit invariant turns domain failure into a reproducible check without inventing rules",
  }),
  "TRIGGER-CONSEQUENTIAL-ADR": Object.freeze({
    id: "TRIGGER-CONSEQUENTIAL-ADR",
    kind: "consequential_adr",
    trigger: "public-contract, boundary, dependency or reversibility decision with alternatives",
    owner_hint: "existing ADR/decision-record convention",
    suggested_skills: Object.freeze(["record-decision", "groom-backlog"]),
    mandatory: false,
    reason: "consequential decisions need recorded rationale and alternatives; trivial local choices do not",
  }),
  "TRIGGER-ARCHITECTURE-FITNESS": Object.freeze({
    id: "TRIGGER-ARCHITECTURE-FITNESS",
    kind: "architecture_fitness",
    trigger: "explicit accepted dependency or layering rule",
    owner_hint: "accepted architecture constraint with a named owner",
    suggested_skills: Object.freeze(["audit-code-quality", "audit-docs", "record-decision"]),
    mandatory: false,
    reason: "fitness checks execute accepted rules only; advisory size metrics stay non-blocking",
  }),
})

const SIGNAL_TRIGGERS = Object.freeze({
  "term-renamed": "TRIGGER-DOMAIN-LANGUAGE",
  "term-multiple-spellings": "TRIGGER-DOMAIN-LANGUAGE",
  "invariant-crosses-states": "TRIGGER-ACCEPTED-INVARIANT",
  "invariant-violation": "TRIGGER-ACCEPTED-INVARIANT",
  "consequential-decision": "TRIGGER-CONSEQUENTIAL-ADR",
  "explicit-dependency-rule": "TRIGGER-ARCHITECTURE-FITNESS",
  "one-off-identifier": null,
})

const TRIGGER_ORDER = Object.keys(KNOWLEDGE_TRIGGERS)

export function evaluateKnowledgeSignals(signals = []) {
  if (!Array.isArray(signals)) throw new Error("knowledge signals must be an array")
  const matched = new Set()
  for (const signal of signals) {
    if (!signal || typeof signal !== "object" || Array.isArray(signal)) {
      throw new Error("a knowledge signal must be an object with a closed kind")
    }
    if (typeof signal.kind !== "string" || !Object.hasOwn(SIGNAL_TRIGGERS, signal.kind)) {
      throw new Error(`unknown knowledge signal kind: ${JSON.stringify(signal.kind ?? null)}`)
    }
    const triggerId = SIGNAL_TRIGGERS[signal.kind]
    if (triggerId) matched.add(triggerId)
  }
  const triggers = TRIGGER_ORDER.filter((id) => matched.has(id)).map((id) => {
    const trigger = KNOWLEDGE_TRIGGERS[id]
    return {
      id: trigger.id,
      kind: trigger.kind,
      trigger: trigger.trigger,
      owner_hint: trigger.owner_hint,
      suggested_skills: [...trigger.suggested_skills],
      mandatory: false,
      reason: trigger.reason,
    }
  })
  return {
    schema_version: OPERATIONAL_SCHEMA_VERSION,
    producer: { ...OPERATIONAL_PRODUCER },
    triggers,
  }
}

function normalizeEdgePath(value) {
  if (typeof value !== "string") throw new Error("fitness edge paths must be strings")
  const cleaned = value.trim().replace(/\\/g, "/").replace(/^\.\//, "")
  if (!cleaned || cleaned.split("/").includes("..")) throw new Error(`fitness edge path must stay relative: ${JSON.stringify(value)}`)
  return cleaned
}

export function checkArchitectureFitness({ rule, edges } = {}) {
  if (!rule || typeof rule !== "object" || Array.isArray(rule)) {
    throw new Error("architecture fitness requires an explicit rule object")
  }
  for (const field of ["id", "source", "from_prefix", "forbidden_prefix", "reason"]) {
    if (typeof rule[field] !== "string" || !rule[field].trim()) {
      throw new Error(`fitness rule needs non-empty ${field}`)
    }
  }
  if (!Array.isArray(edges)) throw new Error("architecture fitness edges must be an array")
  const fromPrefix = normalizeEdgePath(rule.from_prefix)
  const forbiddenPrefix = normalizeEdgePath(rule.forbidden_prefix)
  const violations = []
  for (const edge of edges) {
    if (!edge || typeof edge !== "object" || Array.isArray(edge)) throw new Error("a fitness edge must have from and to")
    const from = normalizeEdgePath(edge.from)
    const to = normalizeEdgePath(edge.to)
    if (from.startsWith(fromPrefix) && to.startsWith(forbiddenPrefix)) {
      violations.push({
        from,
        to,
        rule_id: rule.id,
        reason: rule.reason,
        source: rule.source,
      })
    }
  }
  return {
    schema_version: OPERATIONAL_SCHEMA_VERSION,
    producer: { ...OPERATIONAL_PRODUCER },
    rule_id: rule.id,
    source: rule.source,
    checked_edges: edges.length,
    violations,
    satisfied: violations.length === 0,
    blocking: violations.length > 0,
  }
}

export function checkInvariant({ id, description, records, holds } = {}) {
  if (typeof id !== "string" || !id.trim()) throw new Error("invariant needs a non-empty id")
  if (typeof description !== "string" || !description.trim()) throw new Error("invariant needs a non-empty description")
  if (!Array.isArray(records)) throw new Error("invariant records must be an array")
  if (typeof holds !== "function") throw new Error("invariant holds must be a boolean predicate function")
  const violatedIndices = []
  records.forEach((record, index) => {
    const result = holds(record)
    if (result !== true) violatedIndices.push(index)
  })
  const satisfied = violatedIndices.length === 0
  return {
    schema_version: OPERATIONAL_SCHEMA_VERSION,
    producer: { ...OPERATIONAL_PRODUCER },
    invariant_id: id,
    description,
    checked: records.length,
    violated_indices: violatedIndices,
    satisfied,
    blocking: !satisfied,
  }
}

export function evaluateAdvisoryMetrics({ module, lines, advisory_limit, cohesive } = {}) {
  if (typeof module !== "string" || !module.trim()) throw new Error("advisory metric needs a module name")
  if (!Number.isInteger(lines) || lines < 0) throw new Error("advisory metric lines must be a non-negative integer")
  if (!Number.isInteger(advisory_limit) || advisory_limit <= 0) throw new Error("advisory limit must be a positive integer")
  if (typeof cohesive !== "boolean") throw new Error("advisory metric cohesive flag must be a boolean")
  const exceeds = lines > advisory_limit
  return {
    schema_version: OPERATIONAL_SCHEMA_VERSION,
    producer: { ...OPERATIONAL_PRODUCER },
    module,
    lines,
    advisory_limit,
    cohesive,
    status: exceeds ? "advisory" : "ok",
    blocking: false,
    reason: exceeds
      ? cohesive
        ? "healthy cohesive module exceeds advisory size metric; advisory only, never an architectural failure"
        : "module exceeds advisory size metric; advisory only, never an architectural failure"
      : "module is within the advisory size metric",
  }
}
