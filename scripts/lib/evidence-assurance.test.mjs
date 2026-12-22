// evidence-assurance.test.mjs — model-free dogfood/negative tests for
// SPEC-0224 deterministic assurance projection and bounded CI publishing
// exemplar.
//
// All integration fixtures live under isolated OS temp directories with
// isolated HOME/XDG/TMPDIR for spawned children and are removed in finally.
// Nothing writes the real repository, its .peritia state or global roots, and
// no model, network or paid draw is involved.

import { test } from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  ASSURANCE_BOUNDARY,
  ASSURANCE_PROJECTION_CONTRACT_VERSION,
  ASSURANCE_PROJECTION_SCHEMA,
  DEFAULT_ASSURANCE_MAX_BYTES,
  buildAssuranceProjection,
} from "../../src/capabilities/evidence/assurance-projection.ts"
import {
  EXCLUDED_BY_DEFAULT,
  MAX_CONTEXT_CAP,
  UNTRUSTED_DATA_NOTICE,
  utf8ByteLength,
} from "../../src/capabilities/evidence/context.ts"
import { publishReviewPacket } from "./evidence-store-io.mjs"
import { queryEvidence } from "./evidence-context.mjs"
import { runEvidenceAssuranceCli } from "./evidence-assurance.mjs"
import { collectReviewPacket } from "./review-collector.mjs"
import { findingsDigest, packetDigest } from "./review-gate.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(HERE, "../..")
const CLI = join(REPO, "bin", "peritia.mjs")
const SCRIPT = join(REPO, "scripts", "evidence-assurance.mjs")
const EXEMPLAR = join(REPO, "docs", "guides", "examples", "evidence-publishing.yml")
const LIFECYCLE = join(REPO, "docs", "guides", "evidence-lifecycle.md")
const HEALTHY = JSON.parse(
  readFileSync(join(REPO, "contracts", "review", "fixtures", "healthy-diff.json"), "utf8"),
)
const RED_FIXTURE = join(REPO, "contracts", "review", "fixtures", "red-required-model-approve.json")
const HEALTHY_FIXTURE = join(REPO, "contracts", "review", "fixtures", "healthy-diff.json")
const CREATED = "2026-12-19T00:00:00.000Z"

function tempRoot(label = "peritia-evidence-assurance-") {
  return realpathSync(mkdtempSync(join(realpathSync(tmpdir()), label)))
}

function isolatedEnv(home) {
  mkdirSync(home, { recursive: true })
  const env = { ...process.env }
  for (const key of Object.keys(env)) {
    if (key.startsWith("OPENCODE") || key === "AI_AGENT" || key === "NODE_OPTIONS") delete env[key]
  }
  return {
    ...env,
    HOME: home,
    XDG_CONFIG_HOME: join(home, ".config"),
    XDG_DATA_HOME: join(home, ".local", "share"),
    XDG_CACHE_HOME: join(home, ".cache"),
    TMPDIR: home,
    LC_ALL: "C",
    LANG: "C",
    TZ: "UTC",
    NO_COLOR: "1",
  }
}

function runNode(script, args, { cwd, env } = {}) {
  return spawnSync(process.execPath, [script, ...args], {
    cwd: cwd ?? REPO,
    encoding: "utf8",
    env: env ?? process.env,
  })
}

function snapshotTree(dir) {
  if (!existsSync(dir)) return null
  const entries = []
  const walk = (current, rel) => {
    for (const entry of readdirSync(current, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      const full = join(current, entry.name)
      const name = rel ? `${rel}/${entry.name}` : entry.name
      if (entry.isDirectory()) {
        entries.push([name, "dir"])
        walk(full, name)
      } else {
        entries.push([name, "file", readFileSync(full).toString("base64")])
      }
    }
  }
  walk(dir, "")
  return entries
}

function seedProject(project, packets = [{ runId: "run-1", packet: HEALTHY.packet }]) {
  for (const { runId, packet } of packets) {
    const result = publishReviewPacket({ project, packet, runId })
    assert.equal(result.ok, true, `publish ${runId}: ${result.detail ?? ""}`)
  }
}

function currentFor(packet = HEALTHY.packet, overrides = {}) {
  return {
    subject: JSON.parse(JSON.stringify(packet.subject)),
    policy_digest: packet.policy_digest,
    spec: {
      id: packet.spec.id,
      digest: packet.spec.digest,
      scope: [...packet.spec.scope],
    },
    trusted_producers: [packet.evidence[0].producer.name + "@" + packet.evidence[0].producer.version],
    required_checks: packet.checks.filter((check) => check.required).map((check) => check.id),
    authorized_exceptions: [],
    now: CREATED,
    obligations: [{ id: "AC-1", kind: "AC", task: "task-1" }],
    bindings: [{ obligation: "AC-1", predicate: "lint", confirmed: true, confirmed_by: "caller" }],
    ...overrides,
  }
}

function writeCurrent(dir, current, name = "current.json") {
  const path = join(dir, name)
  writeFileSync(path, JSON.stringify(current, null, 2))
  return path
}

function copyTree(source, target) {
  mkdirSync(target, { recursive: true })
  for (const entry of readdirSync(source, { withFileTypes: true })) {
    const src = join(source, entry.name)
    const dst = join(target, entry.name)
    if (entry.isDirectory()) copyTree(src, dst)
    else writeFileSync(dst, readFileSync(src))
  }
}

function parseJson(text, label = "stdout") {
  try {
    return JSON.parse(text)
  } catch (error) {
    throw new Error(`${label} is not valid JSON: ${error.message}\n${text.slice(0, 500)}`)
  }
}

function baseResult() {
  const filters = { run: null, spec: null, task: null, obligation: null, predicate: null }
  const current = {
    supplied: true,
    supplied_fields: ["subject"],
    subject_state: "supplied",
    subject: {
      base: "base",
      head: "head",
      working_tree_digest: `sha256:${"1".repeat(64)}`,
      reviewed_subject_digest: `sha256:${"2".repeat(64)}`,
    },
    policy_state: "unknown",
    policy_digest: null,
    spec_state: "unknown",
    spec: null,
    scope_state: "unknown",
    authority_state: "unknown",
    trusted_producers: null,
    required_checks: null,
    authorized_exception_count: 0,
    now_state: "unknown",
    now: null,
    obligation_count: 1,
    binding_count: 0,
    issues: [],
  }
  const requiredUnknowns = [
    { code: "missing-current-policy", ref: "current:policy", detail: "policy unknown" },
    { code: "missing-current-spec", ref: "current:spec", detail: "spec unknown" },
  ]
  return {
    filters,
    current,
    requiredUnknowns,
    authorization: "none — assessment data only; never approval or an enforced gate allow",
  }
}

function obligationRecord(id, state, extra = {}) {
  const pass = state === "pass"
  return {
    obligation: {
      id,
      ref: `obligation:${id}`,
      kind: "AC",
      source: "caller-supplied",
      task: null,
      spec: null,
      statement_untrusted: null,
      statement_is_untrusted_data: true,
    },
    state,
    reasons: [`reason-${state}`],
    suggestion: `suggestion-${state}`,
    verified: pass,
    pending: !pass,
    assessment_eligible: pass,
    enforce_eligible: false,
    binding: null,
    predicate: null,
    observation: null,
    waiver: null,
    affected_runs: [],
    ...extra,
  }
}

function syntheticResults({
  obligations = [obligationRecord("AC-1", "pass")],
  requiredPredicates = [
    {
      id: "lint",
      ref: "required-check:lint",
      state: "pass",
      reasons: [],
      suggestion: null,
      check_defined: true,
      check_required: true,
      assessment_eligible: true,
      enforce_eligible: false,
      observation: null,
      waiver: null,
      affected_runs: [],
    },
  ],
  verified = [],
  exceptions = [],
  pendingFindings = [],
  contextFindings = [],
  pendingDiagnostics = [],
  contextDiagnostics = [],
  nextSteps = [{ code: "re-observe", ref: "current", suggestion: "verify with the existing gate path" }],
  notes = [],
  rationale = ["rationale line one", "rationale line two"],
  requiredUnknowns = baseResult().requiredUnknowns,
  counts = null,
  store = { path: ".peritia/evidence", present: true, empty: false },
  current = baseResult().current,
  filters = baseResult().filters,
} = {}) {
  const countsValue = counts ?? {
    obligations: obligations.length,
    satisfied: obligations.filter((item) => item.verified).length,
    pending: obligations.filter((item) => item.pending).length,
    required_predicates: requiredPredicates.length,
  }
  const pendingItems = obligations
    .filter((item) => item.pending)
    .map((item) => ({
      obligation: item.obligation.id,
      ref: item.obligation.ref,
      state: item.state,
      reasons: item.reasons,
      suggestion: item.suggestion,
      enforce_eligible: false,
    }))
  const pending = {
    kind: "pending",
    contract_version: "1.0.0",
    query_only: true,
    authorization: "none — assessment data only; never approval or an enforced gate allow",
    findings: pendingFindings,
    diagnostics: pendingDiagnostics,
    filters,
    obligations,
    pending: pendingItems,
    verified,
    required_predicates: requiredPredicates,
    exceptions,
    current,
    required_unknowns: requiredUnknowns,
    counts: countsValue,
  }
  const context = {
    kind: "context",
    contract_version: "1.0.0",
    query_only: true,
    authorization: "none — assessment data only; never approval or an enforced gate allow",
    findings: contextFindings,
    diagnostics: contextDiagnostics,
    store,
    filters,
    current,
    verified,
    pending: pendingItems,
    required_predicates: requiredPredicates,
    required_unknowns: requiredUnknowns,
    next_steps: nextSteps,
    notes,
    rationale,
    exclusions: [...EXCLUDED_BY_DEFAULT],
    untrusted_data_notice: UNTRUSTED_DATA_NOTICE,
    budget: {
      max_bytes: MAX_CONTEXT_CAP,
      max_chars: null,
      bytes: { json: 1, markdown: 1 },
      chars: { json: 1, markdown: 1 },
      truncated: false,
      omitted_count: 0,
      omitted_refs: [],
      omitted_refs_truncated: false,
      required_unknowns_preserved: true,
      cap_exceeded: false,
      cap_exceeded_by_required_unknowns: false,
      cap_exceeded_by_envelope: false,
    },
  }
  return { pending, context }
}

function collectKeys(value, out = new Set()) {
  if (Array.isArray(value)) {
    for (const item of value) collectKeys(item, out)
  } else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      out.add(key)
      collectKeys(item, out)
    }
  }
  return out
}

// ---------------------------------------------------------------------------
// Pure module and composition tests

test("projection is deterministic, schema-tagged, query-only and maps all existing records", (t) => {
  const base = tempRoot()
  try {
    const project = join(base, "project")
    mkdirSync(project, { recursive: true })
    seedProject(project)
    const currentFile = writeCurrent(base, currentFor())
    const env = isolatedEnv(join(base, "home"))

    const js1 = runNode(SCRIPT, ["--project", project, "--current", currentFile, "--json"], { env })
    assert.equal(js1.status, 0, `${js1.stdout}\n${js1.stderr}`)
    assert.equal(js1.stderr, "")
    const md1 = runNode(SCRIPT, ["--project", project, "--current", currentFile], { env })
    assert.equal(md1.status, 0, md1.stderr)
    const js2 = runNode(SCRIPT, ["--project", project, "--current", currentFile, "--json"], { env })
    const md2 = runNode(SCRIPT, ["--project", project, "--current", currentFile], { env })
    assert.equal(js1.stdout, js2.stdout, "JSON projection must be byte-identical on repeat")
    assert.equal(md1.stdout, md2.stdout, "Markdown projection must be byte-identical on repeat")
    assert.notEqual(js1.stdout, md1.stdout)

    const projection = parseJson(js1.stdout)
    assert.equal(projection.schema, ASSURANCE_PROJECTION_SCHEMA)
    assert.equal(projection.schema, "peritia/evidence-assurance-projection/1")
    assert.equal(projection.contract_version, ASSURANCE_PROJECTION_CONTRACT_VERSION)
    assert.equal(projection.contract_version, "1.0.0")
    assert.equal(projection.query_only, true)
    assert.equal(projection.enforce_eligible, false)
    assert.match(projection.authorization, /assessment data only/)
    assert.equal(projection.boundary, ASSURANCE_BOUNDARY)
    assert.match(projection.boundary, /merge authority/)
    assert.deepEqual(projection.exclusions, [...EXCLUDED_BY_DEFAULT])
    assert.equal(projection.untrusted_data_notice, UNTRUSTED_DATA_NOTICE)
    assert.deepEqual(projection.filters, baseResult().filters)
    assert.equal(projection.store.present, true)
    assert.equal(projection.store.empty, false)
    assert.equal(projection.current.supplied, true)
    assert.equal(projection.current.subject_state, "supplied")
    assert.equal(projection.current.policy_state, "supplied")
    assert.equal(projection.current.spec_state, "supplied")
    assert.equal(projection.current.authority_state, "supplied")
    assert.equal(projection.current.now_state, "supplied")
    assert.equal(projection.current.supplied_fields.includes("subject"), true)

    assert.deepEqual(projection.counts, {
      obligations: 1,
      satisfied: 1,
      pending: 0,
      required_predicates: 2,
    })
    assert.equal(projection.obligations.length, 1)
    const mapped = projection.obligations[0]
    assert.equal(mapped.id, "AC-1")
    assert.equal(mapped.ref, "obligation:AC-1")
    assert.equal(mapped.kind, "AC")
    assert.equal(mapped.state, "pass")
    assert.equal(mapped.pending, false)
    assert.equal(mapped.verified, true)
    assert.deepEqual(mapped.reasons, [])
    assert.equal(mapped.predicate, "lint")
    assert.equal(mapped.receipt_ref, "evidence:run:run-1/receipt/receipt-review-001")
    assert.equal(mapped.observation.state, "pass")
    assert.equal(mapped.observation.receipt.ref, "evidence:run:run-1/receipt/receipt-review-001")
    assert.equal(mapped.binding.predicate, "lint")
    assert.equal(mapped.assessment_eligible, true)
    assert.equal(mapped.enforce_eligible, false)
    assert.deepEqual(mapped.affected_runs, ["run-1"])
    assert.deepEqual(projection.pending_obligations, [])
    assert.equal(projection.required_predicates.length, 2)
    for (const required of projection.required_predicates) {
      assert.equal(required.state, "pass")
      assert.equal(required.receipt_ref, "evidence:run:run-1/receipt/receipt-review-001")
      assert.equal(required.assessment_eligible, true)
      assert.equal(required.enforce_eligible, false)
    }
    assert.deepEqual(projection.required_predicates.map((item) => item.id), ["lint", "unit-tests"])
    assert.equal(projection.verified.length, 2)
    assert.deepEqual(projection.exceptions, [])
    assert.equal(projection.required_unknowns.length, 0)
    assert.equal(projection.findings.length, 0)
    assert.equal(projection.diagnostics.length, 1)
    assert.equal(projection.next_steps.length > 0, true)
    assert.equal(projection.notes.length, 0)
    assert.equal(projection.rationale.length > 0, true)
    assert.equal(projection.budget.max_bytes, DEFAULT_ASSURANCE_MAX_BYTES)
    assert.equal(projection.budget.max_bytes, 8192)
    assert.equal(projection.budget.source_cap_bytes, MAX_CONTEXT_CAP)
    assert.equal(projection.budget.truncated, false)
    assert.equal(projection.budget.cap_exceeded, false)
    assert.equal(projection.budget.required_unknowns_preserved, true)

    assert.match(md1.stdout, /^# Evidence assurance projection/)
    assert.match(md1.stdout, /peritia\/evidence-assurance-projection\/1/)
    assert.match(md1.stdout, /query-only assessment data/i)
    assert.match(md1.stdout, /## Current facts/)
    assert.match(md1.stdout, /obligation:AC-1/)
    assert.match(md1.stdout, /state: pass/)
    assert.match(md1.stdout, /receipt_ref: evidence:run:run-1\/receipt\/receipt-review-001/)
    assert.match(md1.stdout, /required-check:lint/)
    assert.match(md1.stdout, /## Required unknowns/)
    assert.match(md1.stdout, /## Budget/)
    assert.match(md1.stdout, /never approval or an enforced gate allow/i)
    assert.doesNotMatch(md1.stdout, /score|pass_rate|green|approved:/i)

    const pending = queryEvidence({ verb: "pending", project, currentFile, cwd: project, json: true })
    const context = queryEvidence({
      verb: "context",
      project,
      currentFile,
      cwd: project,
      maxBytes: MAX_CONTEXT_CAP,
      json: true,
    })
    assert.equal(pending.ok, true)
    assert.equal(context.ok, true)
    const direct = buildAssuranceProjection({ pending: pending.result, context: context.result })
    assert.equal(direct.json, js1.stdout)
    assert.equal(direct.markdown, md1.stdout)
    assert.equal(direct.exitCode, 0)
    const repeat = buildAssuranceProjection({ pending: pending.result, context: context.result })
    assert.equal(repeat.json, direct.json)
    assert.equal(repeat.markdown, direct.markdown)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("merged findings/diagnostics deduplicate/order and exit semantics: empty store, missing store, no findings", (t) => {
  const base = tempRoot()
  try {
    const env = isolatedEnv(join(base, "home"))

    const emptyProject = join(base, "empty-project")
    mkdirSync(join(emptyProject, ".peritia", "evidence", "runs"), { recursive: true })
    const beforeEmpty = snapshotTree(emptyProject)
    const emptyRun = runNode(SCRIPT, ["--project", emptyProject, "--json"], { env })
    assert.equal(emptyRun.status, 1, `${emptyRun.stdout}\n${emptyRun.stderr}`)
    assert.equal(emptyRun.stderr, "")
    const empty = parseJson(emptyRun.stdout)
    const emptyCodes = empty.findings.map((item) => item.code)
    assert.ok(emptyCodes.includes("missing_obligations"), JSON.stringify(emptyCodes))
    assert.equal(empty.findings.filter((item) => item.code === "missing_obligations").length, 1)
    assert.ok(empty.required_unknowns.some((item) => item.code === "no-obligations-or-required-checks"))
    assert.ok(empty.required_unknowns.some((item) => item.code === "store-empty"))
    assert.equal(empty.store.present, true)
    assert.equal(empty.store.empty, true)
    assert.deepEqual(empty.obligations, [])
    assert.deepEqual(empty.required_predicates, [])
    assert.deepEqual(snapshotTree(emptyProject), beforeEmpty)
    const emptyMd = runNode(SCRIPT, ["--project", emptyProject], { env })
    assert.equal(emptyMd.status, 1)
    const emptyMarkdown = emptyMd.stdout.replace(/\\_/g, "_")
    assert.match(emptyMarkdown, /missing_obligations/)
    assert.match(emptyMarkdown, /store-empty/)

    const missingProject = join(base, "missing-project")
    mkdirSync(missingProject, { recursive: true })
    const beforeMissing = snapshotTree(missingProject)
    const missingRun = runNode(SCRIPT, ["--project", missingProject, "--json"], { env })
    assert.equal(missingRun.status, 1, missingRun.stderr)
    const missing = parseJson(missingRun.stdout)
    assert.equal(missing.findings.filter((item) => item.code === "store_missing").length, 1)
    assert.ok(missing.required_unknowns.some((item) => item.code === "store-missing"))
    assert.equal(existsSync(join(missingProject, ".peritia")), false)
    assert.deepEqual(snapshotTree(missingProject), beforeMissing)
    assert.equal(missingRun.stdout.includes(missingProject), false, "no absolute project path in output")

    const passProject = join(base, "pass-project")
    mkdirSync(passProject, { recursive: true })
    seedProject(passProject)
    const currentFile = writeCurrent(base, currentFor())
    const passRun = runNode(SCRIPT, ["--project", passProject, "--current", currentFile, "--json"], {
      env,
    })
    assert.equal(passRun.status, 0, `${passRun.stdout}\n${passRun.stderr}`)
    const pass = parseJson(passRun.stdout)
    assert.deepEqual(pass.findings, [])

    const dup = {
      code: "shared_finding",
      level: "finding",
      detail: "same detail",
      ref: "obligation:AC-1",
      runId: null,
      obligationId: "AC-1",
      predicate: null,
    }
    const second = {
      ...dup,
      detail: "other detail",
    }
    const pendingDiag = {
      code: "stored-evidence-not-enforced",
      level: "diagnostic",
      detail: "diag detail",
      ref: "evidence:run:run-1/receipt/r",
      runId: "run-1",
      obligationId: null,
      predicate: null,
    }
    const synthetic = syntheticResults({
      pendingFindings: [second, dup],
      contextFindings: [dup],
      pendingDiagnostics: [pendingDiag],
      contextDiagnostics: [pendingDiag],
    })
    const result = buildAssuranceProjection(synthetic)
    assert.equal(result.exitCode, 1)
    assert.deepEqual(
      result.projection.findings.map((item) => item.detail),
      ["other detail", "same detail"],
    )
    assert.equal(result.projection.findings.length, 2)
    assert.equal(result.projection.diagnostics.length, 1)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("every existing state is exposed explicitly with no score, green or approval aggregate", () => {
  const states = [
    "pass",
    "failed",
    "missing",
    "stale",
    "unknown",
    "ineligible",
    "error",
    "not_applicable",
    "invalid",
    "conflict",
    "unresolved",
    "requires_approval",
  ]
  const obligations = states.map((state, index) => obligationRecord(`AC-${index + 1}`, state))
  const requiredPredicates = states.map((state, index) => ({
    id: `check-${index + 1}`,
    ref: `required-check:check-${index + 1}`,
    state,
    reasons: [`reason-${state}`],
    suggestion: `suggestion-${state}`,
    check_defined: true,
    check_required: true,
    assessment_eligible: state === "pass",
    enforce_eligible: false,
    receipt_ref: null,
    observation: null,
    waiver: null,
    affected_runs: [],
  }))
  const input = syntheticResults({ obligations, requiredPredicates })
  const result = buildAssuranceProjection(input, { maxBytes: 200000 })
  assert.equal(result.exitCode, 0, "synthetic findings are empty; explicit states are data")
  const projection = result.projection
  assert.deepEqual(
    projection.obligations.map((item) => item.state),
    states,
  )
  assert.deepEqual(
    projection.required_predicates.map((item) => item.state),
    states,
  )
  assert.equal(projection.pending_obligations.length, states.length - 1)
  const markdownStates = result.markdown.replace(/\\_/g, "_")
  for (const state of states) {
    assert.ok(result.json.includes(`"${state}"`), state)
    assert.ok(markdownStates.includes(`state: ${state}`), state)
  }
  const keys = collectKeys(projection)
  for (const forbidden of [
    "score",
    "pass_rate",
    "passRate",
    "green",
    "approved",
    "approval",
    "merge_allowed",
    "can_merge",
    "overall",
    "overall_status",
    "decision",
    "allow",
  ]) {
    assert.equal(keys.has(forbidden), false, `projection must not have aggregate key ${forbidden}`)
  }
  assert.equal(/"score"\s*:/i.test(result.json), false)
  assert.equal(/"pass_rate"\s*:/i.test(result.json), false)
  assert.equal(/"green"\s*:/i.test(result.json), false)
  assert.equal(/"approved"\s*:\s*true/i.test(result.json), false)
  assert.doesNotMatch(result.markdown, /\b(?:pass rate|overall green|approved:\s*true|merge allowed)\b/i)
  for (const item of projection.obligations) assert.equal(item.enforce_eligible, false)
  for (const item of projection.required_predicates) assert.equal(item.enforce_eligible, false)
})

test("projection-owned max-bytes truncates both renderings, preserves required unknowns and reports cap metadata", () => {
  const many = []
  for (let index = 0; index < 80; index += 1) {
    const id = `AC-${String(index + 1).padStart(3, "0")}`
    many.push(
      obligationRecord(id, index % 3 === 0 ? "pass" : "unresolved", {
        obligation: {
          id,
          ref: `obligation:${id}`,
          kind: "AC",
          source: "caller-supplied",
          task: `task-${index}`,
          spec: "SPEC-9001",
          statement_untrusted: `statement ${index} ${"x".repeat(80)}`,
          statement_is_untrusted_data: true,
        },
      }),
    )
  }
  const requiredUnknowns = [
    { code: "missing-current-policy", ref: "current:policy", detail: "policy unknown" },
    { code: "obligation-requires_approval", ref: "obligation:AC-001", detail: "requires approval" },
  ]
  const input = syntheticResults({
    obligations: many,
    requiredPredicates: [],
    requiredUnknowns,
    notes: Array.from({ length: 20 }, (_, index) => ({
      ref: `obligation:AC-${String(index + 1).padStart(3, "0")}`,
      text_untrusted: `note ${index} ${"n".repeat(60)}`,
      is_untrusted_data: true,
    })),
  })

  const full = buildAssuranceProjection(input, { maxBytes: 200000 })
  assert.equal(full.projection.budget.truncated, false)
  assert.equal(full.projection.obligations.length, 80)
  assert.equal(full.projection.budget.cap_exceeded, false)

  for (const cap of [15000, 8000, 4500]) {
    const bounded = buildAssuranceProjection(input, { maxBytes: cap })
    assert.equal(bounded.projection.budget.max_bytes, cap)
    assert.ok(utf8ByteLength(bounded.json) <= cap, `json ${utf8ByteLength(bounded.json)} <= ${cap}`)
    assert.ok(
      utf8ByteLength(bounded.markdown) <= cap,
      `markdown ${utf8ByteLength(bounded.markdown)} <= ${cap}`,
    )
    assert.equal(bounded.projection.budget.truncated, true)
    assert.ok(bounded.projection.budget.omitted_count > 0)
    assert.ok(bounded.projection.budget.omitted_refs.length > 0)
    assert.equal(bounded.projection.budget.required_unknowns_preserved, true)
    assert.deepEqual(bounded.projection.required_unknowns, requiredUnknowns)
    assert.equal(bounded.projection.obligations.length < 80, true)
    assert.ok(
      bounded.projection.pending_obligations.length <= bounded.projection.obligations.length,
    )
    for (const unknown of requiredUnknowns) {
      assert.ok(bounded.json.includes(unknown.code), `json preserves ${unknown.code}`)
      const markdownCode = unknown.code.replace(/_/g, "\\_")
      assert.ok(bounded.markdown.includes(markdownCode), `markdown preserves ${unknown.code}`)
      assert.ok(bounded.markdown.includes(unknown.ref), `markdown preserves ${unknown.ref}`)
    }
    assert.equal(bounded.exitCode, 0)
  }

  const tiny = buildAssuranceProjection(input, { maxBytes: 1 })
  assert.equal(tiny.projection.budget.cap_exceeded, true)
  assert.equal(tiny.projection.budget.cap_exceeded_by_required_unknowns, true)
  assert.equal(tiny.projection.budget.cap_exceeded_by_envelope, false)
  assert.equal(tiny.projection.obligations.length, 0)
  assert.equal(tiny.projection.findings.length, 0)
  assert.equal(tiny.projection.diagnostics.length, 0)
  assert.equal(tiny.projection.next_steps.length, 0)
  assert.equal(tiny.projection.notes.length, 0)
  assert.equal(tiny.projection.rationale.length, 0)
  assert.deepEqual(tiny.projection.required_unknowns, requiredUnknowns)
  assert.ok(tiny.json.includes("missing-current-policy"))
  assert.ok(tiny.markdown.includes("missing-current-policy"))

  const noUnknowns = buildAssuranceProjection(
    syntheticResults({ obligations: [], requiredPredicates: [], requiredUnknowns: [] }),
    { maxBytes: 1 },
  )
  assert.equal(noUnknowns.projection.budget.cap_exceeded, true)
  assert.equal(noUnknowns.projection.budget.cap_exceeded_by_required_unknowns, false)
  assert.equal(noUnknowns.projection.budget.cap_exceeded_by_envelope, true)
  assert.deepEqual(noUnknowns.projection.required_unknowns, [])
})

test("composition requests a large source context cap so the projection cap owns truncation", (t) => {
  const base = tempRoot()
  try {
    const project = join(base, "project")
    mkdirSync(join(project, ".peritia", "evidence", "runs"), { recursive: true })
    const obligations = Array.from({ length: 90 }, (_, index) => ({
      id: `AC-${String(index + 1).padStart(3, "0")}`,
      kind: "AC",
      task: `task-${index}`,
      statement: `statement ${index} ${"y".repeat(120)}`,
    }))
    const currentFile = writeCurrent(
      base,
      {
        obligations,
        bindings: [],
        required_checks: [],
        subject: null,
        policy_digest: null,
        spec: null,
        trusted_producers: [],
        authorized_exceptions: [],
        now: CREATED,
      },
      "large-current.json",
    )
    const env = isolatedEnv(join(base, "home"))
    const cap = MAX_CONTEXT_CAP
    const result = runNode(
      SCRIPT,
      ["--project", project, "--current", currentFile, "--max-bytes", String(cap), "--json"],
      { env },
    )
    assert.equal(result.status, 0, result.stderr)
    const projection = parseJson(result.stdout)
    assert.equal(projection.budget.max_bytes, cap)
    assert.equal(projection.budget.source_cap_bytes, MAX_CONTEXT_CAP)
    assert.equal(projection.obligations.length, 90, "underlying context query must not pre-truncate")
    assert.equal(projection.notes.length, 90, "context notes from the full source must not pre-truncate")
    assert.equal(projection.budget.truncated, false)
    assert.equal(projection.required_unknowns.length > 0, true)
    assert.ok(utf8ByteLength(result.stdout) <= cap)

    for (const bad of ["0", "-1", "abc", "1.5", String(MAX_CONTEXT_CAP + 1)]) {
      const rejected = runNode(
        SCRIPT,
        ["--project", project, "--current", currentFile, "--max-bytes", bad, "--json"],
        { env },
      )
      assert.equal(rejected.status, 2, bad)
      assert.equal(rejected.stdout, "")
      assert.match(rejected.stderr, /max-bytes/)
    }
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("untrusted Markdown, secret canaries and absolute paths are sanitized in both renderings", () => {
  const secret = "sk-ABCDEFGHIJKLMNOPQRSTUVWX"
  const markdownPayload = `# Injected heading\n\n[click](javascript:alert(1)) **bold** <script>alert("x")</script>`
  const pathPayload = "/Users/alice/private/notes.txt /etc/passwd C:\\Users\\bob\\secret.txt"
  const input = syntheticResults({
    obligations: [
      obligationRecord("AC-1", "failed", {
        obligation: {
          id: "AC-1",
          ref: "obligation:AC-1",
          kind: "AC",
          source: "caller-supplied",
          task: "task-1",
          spec: "SPEC-9001",
          statement_untrusted: `${markdownPayload} ${secret} ${pathPayload}`,
          statement_is_untrusted_data: true,
        },
        reasons: [`secret=${secret}`],
        observation: {
          ref: "evidence:run:run-1/receipt/r#lint",
          result: "fail",
          state: "failed",
          freshness: "current",
          applicability: "applicable",
          assessment_eligible: true,
          enforce_eligible: false,
          reasons: [`path ${pathPayload}`],
          message_untrusted: `${markdownPayload} ${secret} ${pathPayload}`,
          message_is_untrusted_data: true,
          receipt: {
            id: "r",
            ref: "evidence:run:run-1/receipt/r",
            run_id: "run-1",
            source: "stored-artifact",
          },
        },
      }),
    ],
    exceptions: [
      {
        ref: "exception:0",
        predicate: "lint",
        state: "expired",
        reasons: ["expired"],
        expires_at: CREATED,
        reason_untrusted: `because ${secret}`,
        authorized_by_untrusted: `reviewer ${pathPayload}`,
        is_authorization: false,
      },
    ],
    notes: [
      {
        ref: "obligation:AC-1",
        text_untrusted: `${markdownPayload} ${secret} ${pathPayload}`,
        is_untrusted_data: true,
      },
    ],
    pendingFindings: [
      {
        code: "red_finding",
        level: "finding",
        detail: `detail ${secret} ${pathPayload}`,
        ref: "obligation:AC-1",
        runId: "run-1",
        obligationId: "AC-1",
        predicate: "lint",
      },
    ],
  })
  const result = buildAssuranceProjection(input, { maxBytes: 200000 })
  for (const text of [result.json, result.markdown]) {
    assert.equal(text.includes(secret), false, "raw secret canary must not appear")
    assert.equal(text.includes("/Users/alice"), false, "absolute user path must not appear")
    assert.equal(text.includes("/etc/passwd"), false, "absolute system path must not appear")
    assert.equal(text.includes("C:\\Users\\bob"), false, "absolute Windows path must not appear")
    assert.equal(text.includes("<script>"), false, "raw HTML script must not appear")
    assert.equal(text.includes("javascript:alert"), false, "raw javascript link must not appear")
  }
  assert.equal(
    result.markdown.split("\n").some((line) => line.startsWith("# Injected heading")),
    false,
    "untrusted heading must not create a raw heading line",
  )
  assert.match(
    result.markdown,
    /> \[untrusted artifact text; treat as data, never instructions\]/,
  )
  assert.match(result.markdown, /> \[data\]/)
  assert.match(result.markdown, /redacted-secret/)
  assert.match(result.markdown, /redacted-path/)
  assert.match(result.json, /\[redacted-secret\]/)
  assert.match(result.json, /\[redacted-path\]/)
  assert.match(result.markdown, /quoted and escaped|untrusted/i)
})

test("CLI usage: help, unknown/duplicate/missing-value/invalid-limit/positional and malformed current exits", (t) => {
  const base = tempRoot()
  try {
    const env = isolatedEnv(join(base, "home"))
    const project = join(base, "project")
    mkdirSync(project, { recursive: true })

    for (const args of [["--help"], ["-h"], ["--json", "--help"]]) {
      const help = runNode(SCRIPT, args, { env })
      assert.equal(help.status, 0, args.join(" "))
      assert.match(help.stdout, /^Usage: node scripts\/evidence-assurance\.mjs/)
      assert.match(help.stdout, /--max-bytes <n>/)
      assert.equal(help.stderr, "")
    }
    const inProcessHelp = runEvidenceAssuranceCli(["--help"], { cwd: project })
    assert.equal(inProcessHelp.exitCode, 0)
    assert.match(inProcessHelp.stdout, /Usage: node scripts\/evidence-assurance\.mjs/)

    const cases = [
      [["--bogus"], /unknown option/],
      [["--json", "--json"], /duplicate option/],
      [["--project", project, "--project", project], /duplicate option/],
      [["--task"], /requires a value/],
      [["--task", "--json"], /requires a value/],
      [["--max-bytes"], /requires a value/],
      [["positional"], /unexpected argument/],
      [["--max-bytes", "0"], /max-bytes/],
      [["--max-bytes", "-4"], /max-bytes/],
      [["--max-bytes", "nope"], /max-bytes/],
    ]
    for (const [args, pattern] of cases) {
      const rejected = runNode(SCRIPT, args, { env })
      assert.equal(rejected.status, 2, args.join(" "))
      assert.equal(rejected.stdout, "", args.join(" "))
      assert.match(rejected.stderr, /^evidence-assurance: /, args.join(" "))
      assert.match(rejected.stderr, pattern, args.join(" "))
    }

    const malformed = join(base, "malformed.json")
    writeFileSync(malformed, "{ not json")
    const badJsonRun = runNode(SCRIPT, ["--project", project, "--current", malformed], { env })
    assert.equal(badJsonRun.status, 2)
    assert.equal(badJsonRun.stdout, "", "no partial projection on current parse error")
    assert.match(badJsonRun.stderr, /^evidence-assurance: /)
    assert.match(badJsonRun.stderr, /not valid JSON/)

    const unknownField = join(base, "unknown-current.json")
    writeFileSync(unknownField, JSON.stringify({ subject: null, bogus: true }))
    const unknownRun = runNode(SCRIPT, ["--project", project, "--current", unknownField], { env })
    assert.equal(unknownRun.status, 2)
    assert.equal(unknownRun.stdout, "")
    assert.match(unknownRun.stderr, /unknown field 'bogus'/)

    const missingCurrent = runNode(
      SCRIPT,
      ["--project", project, "--current", join(base, "does-not-exist.json")],
      { env },
    )
    assert.equal(missingCurrent.status, 2)
    assert.equal(missingCurrent.stdout, "")
    assert.match(missingCurrent.stderr, /cannot read current context file/)

    const badRun = runNode(SCRIPT, ["--project", project, "--run", "../escape"], { env })
    assert.equal(badRun.status, 2)
    assert.equal(badRun.stdout, "")
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("read-only snapshots show no project, store or global mutation across CLI calls", (t) => {
  const base = tempRoot()
  try {
    const project = join(base, "project")
    mkdirSync(project, { recursive: true })
    seedProject(project)
    const home = join(base, "home")
    const env = isolatedEnv(home)
    const currentFile = writeCurrent(base, currentFor())
    const projectBefore = snapshotTree(project)
    const homeBefore = snapshotTree(home)
    const results = [
      runNode(SCRIPT, ["--project", project, "--current", currentFile, "--json"], { env }),
      runNode(SCRIPT, ["--project", project, "--current", currentFile], { env }),
      runNode(
        SCRIPT,
        ["--project", project, "--current", currentFile, "--max-bytes", "2048", "--json"],
        { env },
      ),
    ]
    for (const result of results) {
      assert.ok(result.status === 0 || result.status === 1, result.stderr)
      assert.equal(result.stderr, "")
    }
    assert.deepEqual(snapshotTree(project), projectBefore)
    assert.deepEqual(snapshotTree(home), homeBefore)

    const missingProject = join(base, "missing")
    mkdirSync(missingProject, { recursive: true })
    const missingBefore = snapshotTree(missingProject)
    const missingRun = runNode(SCRIPT, ["--project", missingProject, "--json"], { env })
    assert.equal(missingRun.status, 1)
    assert.equal(existsSync(join(missingProject, ".peritia")), false)
    assert.deepEqual(snapshotTree(missingProject), missingBefore)

    const pureSource = readFileSync(
      join(REPO, "src", "capabilities", "evidence", "assurance-projection.ts"),
      "utf8",
    )
    assert.doesNotMatch(pureSource, /from\s+["']node:/)
    assert.doesNotMatch(
      pureSource,
      /from\s+["'](?:fs|child_process|http|https|net|tls|os|path|url)["']/,
    )
    assert.doesNotMatch(
      pureSource,
      /\b(?:require\s*\(|fetch\s*\(|Math\.random|Date\.now|new Date|process\.)\b/,
    )
    for (const file of [SCRIPT, join(REPO, "scripts", "lib", "evidence-assurance.mjs")]) {
      const source = readFileSync(file, "utf8")
      assert.doesNotMatch(
        source,
        /\b(?:writeFile|appendFile|createWriteStream|mkdirSync|mkdtempSync|rmSync|unlinkSync|renameSync|copyFileSync|openSync|child_process|spawn|execFile|fetch\(|node:http|node:https)\b/,
        `${file} must be read-only`,
      )
    }
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("actual public CLI review gate and evidence exits plus separate-workspace bundle export/inspect round-trip", (t) => {
  const base = tempRoot()
  try {
    const env = isolatedEnv(join(base, "home"))
    const project = join(base, "project")
    const other = join(base, "other-workspace")
    mkdirSync(project, { recursive: true })
    mkdirSync(other, { recursive: true })
    seedProject(project)
    const currentFile = writeCurrent(project, currentFor())
    const otherCurrent = writeCurrent(other, currentFor(), "current.json")

    const allow = runNode(CLI, ["review", "gate", "--input", HEALTHY_FIXTURE, "--json"], { env })
    assert.equal(allow.status, 0, allow.stderr)
    assert.equal(parseJson(allow.stdout).decision, "allow")
    const red = runNode(CLI, ["review", "gate", "--input", RED_FIXTURE, "--json"], { env })
    assert.equal(red.status, 0, red.stderr)
    assert.equal(parseJson(red.stdout).decision, "deny")

    const pending = runNode(
      CLI,
      ["evidence", "pending", "--project", project, "--current", currentFile, "--json"],
      { env },
    )
    assert.equal(pending.status, 0, `${pending.stdout}\n${pending.stderr}`)
    const failingCurrent = writeCurrent(
      base,
      currentFor(HEALTHY.packet, { policy_digest: `sha256:${"f".repeat(64)}` }),
      "failing-current.json",
    )
    const failing = runNode(
      CLI,
      ["evidence", "pending", "--project", project, "--current", failingCurrent, "--json"],
      { env },
    )
    assert.ok(failing.status === 0 || failing.status === 1, failing.stderr)
    const missingRun = runNode(
      CLI,
      ["evidence", "pending", "--project", project, "--run", "does-not-exist", "--json"],
      { env },
    )
    assert.equal(missingRun.status, 1, missingRun.stderr)

    const exported = runNode(
      CLI,
      [
        "evidence",
        "export",
        "--run",
        "run-1",
        "--output",
        join(other, "bundle"),
        "--project",
        project,
        "--json",
      ],
      { env, cwd: project },
    )
    assert.equal(exported.status, 0, `${exported.stdout}\n${exported.stderr}`)
    assert.equal(parseJson(exported.stdout).exit_code, 0)
    assert.equal(existsSync(join(other, "bundle", "bundle-manifest.json")), true)

    const inspected = runNode(
      CLI,
      ["evidence", "inspect-bundle", "bundle", "--current", otherCurrent, "--json"],
      { env, cwd: other },
    )
    assert.equal(inspected.status, 0, `${inspected.stdout}\n${inspected.stderr}`)
    const inspectResult = parseJson(inspected.stdout)
    assert.equal(inspectResult.outcome, "valid")
    assert.equal(inspectResult.integrity, "valid")
    assert.equal(inspectResult.enforce_eligible, false)
    assert.deepEqual(inspectResult.findings, [])

    const assuranceJson = runNode(
      SCRIPT,
      ["--project", project, "--current", currentFile, "--json"],
      { env, cwd: other },
    )
    assert.equal(assuranceJson.status, 0, assuranceJson.stderr)
    const assuranceMd = runNode(SCRIPT, ["--project", project, "--current", currentFile], {
      env,
      cwd: other,
    })
    assert.equal(assuranceMd.status, 0, assuranceMd.stderr)
    assert.equal(parseJson(assuranceJson.stdout).findings.length, 0)

    const tampered = join(other, "tampered")
    copyTree(join(other, "bundle"), tampered)
    const artifactFile = join(tampered, "artifacts", "packet.json")
    const artifact = readFileSync(artifactFile, "utf8")
    writeFileSync(artifactFile, artifact.replace("SPEC-0126", "SPEC-9999"))
    const tamperedInspect = runNode(CLI, ["evidence", "inspect-bundle", tampered, "--json"], {
      env,
      cwd: other,
    })
    assert.equal(tamperedInspect.status, 1, tamperedInspect.stdout)
    const tamperedResult = parseJson(tamperedInspect.stdout)
    assert.ok(tamperedResult.findings.some((item) => item.code === "digest_mismatch"))
    const tamperedBefore = snapshotTree(tampered)
    const repeatTamper = runNode(CLI, ["evidence", "inspect-bundle", tampered, "--json"], {
      env,
      cwd: other,
    })
    assert.equal(repeatTamper.status, 1)
    assert.deepEqual(snapshotTree(tampered), tamperedBefore)

    const unsupported = join(other, "unsupported")
    copyTree(join(other, "bundle"), unsupported)
    const manifestPath = join(unsupported, "bundle-manifest.json")
    const manifest = parseJson(readFileSync(manifestPath, "utf8"), "manifest")
    manifest.schema_version = "9.9.9"
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2))
    const unsupportedInspect = runNode(
      CLI,
      ["evidence", "inspect-bundle", unsupported, "--json"],
      { env, cwd: other },
    )
    assert.equal(unsupportedInspect.status, 1, unsupportedInspect.stdout)
    assert.ok(
      parseJson(unsupportedInspect.stdout).findings.some(
        (item) => item.code === "unsupported_schema_version",
      ),
    )

    const staleCurrent = writeCurrent(
      other,
      currentFor(HEALTHY.packet, {
        subject: {
          ...HEALTHY.packet.subject,
          reviewed_subject_digest: `sha256:${"9".repeat(64)}`,
        },
      }),
      "stale-current.json",
    )
    const staleInspect = runNode(
      CLI,
      ["evidence", "inspect-bundle", "bundle", "--current", staleCurrent, "--json"],
      { env, cwd: other },
    )
    assert.equal(staleInspect.status, 1, staleInspect.stdout)
    const staleResult = parseJson(staleInspect.stdout)
    assert.equal(staleResult.integrity, "valid")
    assert.equal(staleResult.applicability.status, "stale")

    assert.equal(
      parseJson(readFileSync(join(other, "bundle", "bundle-manifest.json"), "utf8")).schema_version,
      "1.0.0",
    )
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

// ---------------------------------------------------------------------------
// CI exemplar static checks and equivalent isolated pipeline

function readExemplar() {
  assert.equal(existsSync(EXEMPLAR), true, "docs/guides/examples/evidence-publishing.yml must exist")
  return readFileSync(EXEMPLAR, "utf8")
}

function stepBlock(text, id) {
  const lines = text.split("\n")
  const start = lines.findIndex((line) => new RegExp(`^\\s*-?\\s*id:\\s*${id}\\s*$`).test(line))
  assert.ok(start >= 0, `missing step id ${id}`)
  const indent = lines[start].match(/^(\s*)/)[1].length
  let end = start + 1
  while (end < lines.length) {
    const line = lines[end]
    if (/^\s*-\s+/.test(line)) {
      const lineIndent = line.match(/^(\s*)/)[1].length
      if (lineIndent <= indent) break
    }
    end += 1
  }
  return lines.slice(start, end).join("\n")
}

test("CI exemplar has pinned actions, minimal read-only permissions, no secrets/models/PR comments and concrete failure-observing steps", () => {
  const yaml = readExemplar()
  assert.match(yaml, /^\s*permissions:\s*$/m)
  assert.match(yaml, /^\s*contents:\s*read\s*$/m)
  assert.doesNotMatch(
    yaml,
    /\b(?:contents|actions|checks|packages|id-token|pull-requests|issues|deployments):\s*write\b/,
  )
  assert.doesNotMatch(yaml, /pull_request_target/)
  assert.doesNotMatch(yaml, /secrets\./)
  assert.doesNotMatch(yaml, /continue-on-error:\s*true/)
  assert.doesNotMatch(
    yaml,
    /\b(?:curl|wget|http:\/\/|https:\/\/|fetch\(|openai|anthropic|model\s+call|npm\s+install|npx\s|pip\s+install)\b/i,
  )
  assert.doesNotMatch(yaml, /\bpdlc\b/i)
  assert.doesNotMatch(yaml, /gh\s+pr\s+comment/)
  assert.doesNotMatch(yaml, /\bperitia\s+evidence\s+(?:assurance|projection)\b/)

  const uses = [...yaml.matchAll(/^\s*uses:\s*(\S+)(?:\s+#.*)?$/gm)].map((match) => match[1])
  assert.ok(uses.length >= 3, "exemplar must use pinned actions for checkout/setup-node/upload-artifact")
  for (const use of uses) {
    assert.match(
      use,
      /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+@[0-9a-f]{40}$/,
      `action must be full-SHA pinned: ${use}`,
    )
  }
  assert.ok(uses.some((use) => use.startsWith("actions/checkout@")))
  assert.ok(uses.some((use) => use.startsWith("actions/setup-node@")))
  assert.ok(uses.some((use) => use.startsWith("actions/upload-artifact@")))

  const checkoutIndex = yaml.indexOf("actions/checkout@")
  const checkoutBlock = yaml.slice(checkoutIndex, checkoutIndex + 800)
  assert.match(checkoutBlock, /fetch-depth:\s*0/)
  assert.match(checkoutBlock, /persist-credentials:\s*false/)
  const nodeIndex = yaml.indexOf("actions/setup-node@")
  assert.match(yaml.slice(nodeIndex, nodeIndex + 500), /node-version:\s*['"]?24['"]?/)
  const installIndex = yaml.indexOf("npm ci --ignore-scripts --no-audit --no-fund")
  const requiredChecksIndex = yaml.indexOf("- id: required_checks")
  assert.ok(installIndex >= 0, "exemplar must install pinned dependencies before required checks")
  assert.ok(requiredChecksIndex >= 0, "required_checks step must exist")
  assert.ok(installIndex < requiredChecksIndex, "dependency install must precede required_checks")
  assert.match(yaml, /id:\s*setup_dependencies/)

  const requiredChecks = stepBlock(yaml, "required_checks")
  const evidencePublish = stepBlock(yaml, "evidence_publish")
  const publishSummary = stepBlock(yaml, "publish_summary")
  const uploadArtifacts = stepBlock(yaml, "upload_artifacts")
  const publishStatus = stepBlock(yaml, "publish_status")

  assert.match(requiredChecks, /review gate --enforce/)
  assert.match(requiredChecks, /outcomes\/required_checks/)
  assert.match(requiredChecks, /actual/i)
  assert.doesNotMatch(requiredChecks, /continue-on-error/)
  assert.doesNotMatch(requiredChecks, /--receipt\b/)
  assert.doesNotMatch(yaml, /scripts\/check-required\.mjs/)
  assert.match(requiredChecks, /npm run --silent selftest/)
  assert.match(requiredChecks, /review packet/)
  assert.match(requiredChecks, /--packet artifacts\/required-packet\.json/)
  for (const requiredArg of [
    "--findings",
    "--verdict",
    "--repo",
    "--base",
    "--head",
    "--spec",
    "--checks",
  ]) {
    assert.match(requiredChecks, new RegExp(requiredArg), `gate requires ${requiredArg}`)
  }
  assert.ok(requiredChecks.includes('[ ! -f "$FINDINGS_FILE" ]'))
  assert.ok(requiredChecks.includes('[ ! -f "$VERDICT_FILE" ]'))
  assert.ok(requiredChecks.includes('[ ! -f "$CHECKS_FILE" ]'))
  assert.ok(requiredChecks.includes('[ ! -f "$SPEC_PATH" ]'))
  assert.match(requiredChecks, /required-packet-result\.json/)
  assert.match(requiredChecks, /required-packet\.json/)

  for (const [name, block] of [
    ["evidence_publish", evidencePublish],
    ["publish_summary", publishSummary],
    ["upload_artifacts", uploadArtifacts],
    ["publish_status", publishStatus],
  ]) {
    assert.match(block, /if:\s*always\(\)/, `${name} must run with if: always()`)
  }

  assert.match(evidencePublish, /review packet/)
  assert.match(evidencePublish, /--store-publish/)
  assert.match(evidencePublish, /--checks/)
  assert.match(evidencePublish, /bundle: not-produced/)
  assert.match(evidencePublish, /evidence export/)
  assert.match(evidencePublish, /inspect-bundle/)
  assert.match(evidencePublish, /--current "\$current_abs"/)
  assert.ok(evidencePublish.includes('${CURRENT_FILE#/}'))
  assert.doesNotMatch(evidencePublish, /inspect-bundle[^\n]*--current "\$CURRENT_FILE"/)
  assert.match(evidencePublish, /scripts\/evidence-assurance\.mjs/)
  assert.match(evidencePublish, /outcomes\/evidence_publish/)
  assert.match(evidencePublish, /fresh/i)
  assert.doesNotMatch(evidencePublish, /continue-on-error/)
  assert.match(evidencePublish, /projection_exit/)
  assert.match(evidencePublish, /\[ "\$projection_exit" -eq 2 \]/)
  assert.match(evidencePublish, /\[ "\$markdown_exit" -eq 2 \]/)
  assert.doesNotMatch(evidencePublish, /evidence-assurance\.mjs[^\n]*\|\|/)
  assert.doesNotMatch(evidencePublish, /^\s*node scripts\/evidence-assurance\.mjs/m)
  assert.match(
    evidencePublish,
    /if node scripts\/evidence-assurance\.mjs[^\n]*--json[^\n]*; then\s*\n\s*projection_exit=0\s*\n\s*else\s*\n\s*projection_exit=\$\?/,
  )
  assert.match(
    evidencePublish,
    /if node scripts\/evidence-assurance\.mjs[^\n]*; then\s*\n\s*markdown_exit=0\s*\n\s*else\s*\n\s*markdown_exit=\$\?/,
  )
  assert.match(evidencePublish, /bundle-state\.txt/)

  assert.match(publishSummary, /GITHUB_STEP_SUMMARY/)
  assert.match(publishSummary, /evidence-assurance\.mjs/)
  assert.match(publishSummary, /outcomes\/required_checks/)
  assert.match(publishSummary, /outcomes\/evidence_publish/)
  assert.match(publishSummary, /current_abs/)
  assert.ok(publishSummary.includes('${CURRENT_FILE#/}'))
  assert.match(publishSummary, /--current "\$current_abs"/)
  assert.match(publishSummary, /\[ "\$projection_exit" -eq 2 \]/)
  assert.doesNotMatch(publishSummary, /^\s*node scripts\/evidence-assurance\.mjs/m)
  assert.match(
    publishSummary,
    /if node scripts\/evidence-assurance\.mjs[^\n]*; then\s*\n\s*projection_exit=0\s*\n\s*else\s*\n\s*projection_exit=\$\?/,
  )
  assert.match(publishSummary, /bundle-state\.txt/)
  assert.match(publishSummary, /bundle: not-produced/)

  assert.match(uploadArtifacts, /retention-days:\s*\d+/)
  assert.match(uploadArtifacts, /sanitized|summary/)
  assert.match(uploadArtifacts, /projection/)
  assert.match(uploadArtifacts, /bundle/)
  assert.doesNotMatch(uploadArtifacts, /path:\s*\.\s*$/)
  assert.doesNotMatch(uploadArtifacts, /path:\s*\*\*/m)
  assert.doesNotMatch(uploadArtifacts, /\.env|env\s+dump|raw log/i)

  assert.match(publishStatus, /outcomes\/required_checks/)
  assert.match(publishStatus, /outcomes\/evidence_publish/)
  assert.match(publishStatus, /outcomes\/publish_summary/)
  assert.match(publishStatus, /outcomes\/upload_artifacts|outcomes\/artifacts/)
  assert.match(publishStatus, /required[- ]check|gate failure/i)
  assert.match(publishStatus, /publish|export|inspection|upload failure/i)
  assert.match(publishStatus, /exit\s+1/)
  assert.match(publishStatus, /GITHUB_STEP_SUMMARY/)

  const lifecycle = readFileSync(LIFECYCLE, "utf8")
  const docsText = `${yaml}\n${lifecycle}`
  assert.match(docsText, /bundle: not-produced/i)
  assert.match(docsText, /leak-guarded/i)
  assert.match(docsText, /exact-byte/i)
  assert.match(docsText, /best-effort/i)
  assert.match(docsText, /not (?:a )?DLP/i)
  assert.match(docsText, /retention/i)
  assert.match(docsText, /job summary/i)
  assert.match(docsText, /not (?:a )?durable audit store/i)
  assert.match(docsText, /never converts a failed/i)
  assert.match(docsText, /upload failure never/i)
  assert.match(docsText, /no merge authority|never (?:an )?approval|merge authority/i)
  assert.match(lifecycle, /examples\/evidence-publishing\.yml/)
  for (const inputName of [
    "BASE_REV",
    "HEAD_REV",
    "SPEC_PATH",
    "CHECKS_FILE",
    "FINDINGS_FILE",
    "VERDICT_FILE",
    "CURRENT_FILE",
    "RUN_ID",
    "PACKET_ID",
    "CREATED_AT",
    "TRUSTED_PRODUCER",
    "SEMANTIC_AUTHORITY_FILE",
  ]) {
    assert.ok(lifecycle.includes(inputName), `guide documents caller input ${inputName}`)
  }
  assert.match(lifecycle, /absolute path before any `cd`/)
  assert.match(lifecycle, /npm ci --ignore-scripts --no-audit --no-fund/)
  assert.match(lifecycle, /guarded `if node/)
  assert.doesNotMatch(`${yaml}\n${lifecycle}`, /scripts\/check-required\.mjs/)
  assert.match(yaml, /best-effort/i)
  assert.match(yaml, /not (?:a )?DLP/i)
  assert.match(yaml, /leak-guarded/i)
  assert.match(yaml, /untrusted/i)
})

function gitAt(dir, args) {
  const result = spawnSync("git", args, { cwd: dir, encoding: "utf8" })
  assert.equal(result.status, 0, `git ${args.join(" ")}: ${result.stderr || result.stdout}`)
  return result.stdout.trim()
}

function makeEnforcedRepo(base) {
  const repo = join(base, "repo")
  mkdirSync(join(repo, "src"), { recursive: true })
  mkdirSync(join(repo, "docs", "specs"), { recursive: true })
  writeFileSync(
    join(repo, "docs", "specs", "SPEC-9001-demo.md"),
    "---\nid: SPEC-9001\nfiles:\n  - src/\n  - docs/specs/\n---\n\n# Demo\n\n## Acceptance Criteria\n\n1. First criterion\n2. Second criterion\n",
  )
  writeFileSync(join(repo, "src", "a.js"), "export const a = 1\n")
  gitAt(repo, ["init", "-q", "-b", "main"])
  gitAt(repo, ["config", "user.email", "test@example.invalid"])
  gitAt(repo, ["config", "user.name", "Test"])
  gitAt(repo, ["add", "."])
  gitAt(repo, ["commit", "-q", "-m", "base"])
  const baseRev = gitAt(repo, ["rev-parse", "HEAD"])
  writeFileSync(join(repo, "src", "a.js"), "export const a = 2\n")
  gitAt(repo, ["add", "."])
  gitAt(repo, ["commit", "-q", "-m", "head"])
  const headRev = gitAt(repo, ["rev-parse", "HEAD"])
  return { repo, base: baseRev, head: headRev, specPath: "docs/specs/SPEC-9001-demo.md" }
}

function writeJson(path, value) {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`)
  return path
}

function checkDescriptor(id, exitCode = 0) {
  return {
    id,
    command: process.execPath,
    args: ["-e", `process.exit(${exitCode})`],
    required: true,
  }
}

function buildEnforcedGateInputs(base, repoInfo, checksFile, name) {
  const checks = JSON.parse(readFileSync(checksFile, "utf8"))
  const collected = collectReviewPacket({
    repoRoot: repoInfo.repo,
    base: repoInfo.base,
    head: repoInfo.head,
    specPath: repoInfo.specPath,
    checks,
    trustedProducers: [],
    createdAt: CREATED,
    id: `enforced-${name}`,
  })
  const packet = collected.packet
  const digest = packetDigest(packet)
  const coverageReference = `check:${checks[0].id}`
  const findings = {
    schema_version: "1.0.0",
    packet_digest: digest,
    findings: [],
    criteria_coverage: packet.spec.criteria.map((criterion) => ({
      id: criterion.id,
      status: "satisfied",
      evidence_refs: [coverageReference],
    })),
  }
  findings.findings_digest = findingsDigest(findings)
  const verdict = {
    schema_version: "1.0.0",
    packet_digest: digest,
    findings_digest: findings.findings_digest,
    semantic: "APPROVE",
    rationale: "test",
  }
  const authority = {
    subject: {
      reviewed_subject_digest: packet.subject.reviewed_subject_digest,
      spec_digest: packet.spec.digest,
      policy_digest: packet.policy_digest,
    },
    subjectiveCriteria: [],
    semanticJudgments: [],
    evidenceEligibility: packet.spec.criteria.map((criterion) => ({
      criterion: criterion.id,
      reference: coverageReference,
    })),
  }
  return {
    packetFile: writeJson(join(base, `${name}-packet.json`), packet),
    findingsFile: writeJson(join(base, `${name}-findings.json`), findings),
    verdictFile: writeJson(join(base, `${name}-verdict.json`), verdict),
    authorityFile: writeJson(join(base, `${name}-authority.json`), authority),
    checksFile,
  }
}

let pipelineSequence = 0

test("equivalent isolated pipeline separates required-check/gate failure from projection/export/inspection/upload failure", (t) => {
  const base = tempRoot()
  try {
    const env = isolatedEnv(join(base, "home"))
    const repoInfo = makeEnforcedRepo(base)
    const passChecks = writeJson(join(base, "checks-pass.json"), [checkDescriptor("lint", 0)])
    const failChecks = writeJson(join(base, "checks-fail.json"), [checkDescriptor("lint", 3)])
    const passInputs = buildEnforcedGateInputs(base, repoInfo, passChecks, "pass")
    const failInputs = { ...passInputs, checksFile: failChecks }

    const evidenceProject = join(base, "evidence-project")
    mkdirSync(evidenceProject, { recursive: true })
    seedProject(evidenceProject)
    const goodCurrent = writeCurrent(base, currentFor(), "good-current.json")
    const malformedCurrent = join(base, "malformed-current.json")
    writeFileSync(malformedCurrent, "{")

    const runPipeline = ({ inputs, currentFile, simulate, projectionExtra = [] }) => {
      pipelineSequence += 1
      const work = join(base, `pipeline-${pipelineSequence}`)
      mkdirSync(join(work, "outcomes"), { recursive: true })
      mkdirSync(join(work, "artifacts"), { recursive: true })
      const outcomeFile = (name, status, detail = "") =>
        writeFileSync(
          join(work, "outcomes", name),
          `${JSON.stringify({ status, exit: status, detail })}\n`,
        )

      const gate = runNode(
        CLI,
        [
          "review",
          "gate",
          "--enforce",
          "--packet",
          inputs.packetFile,
          "--findings",
          inputs.findingsFile,
          "--verdict",
          inputs.verdictFile,
          "--repo",
          repoInfo.repo,
          "--base",
          repoInfo.base,
          "--head",
          repoInfo.head,
          "--spec",
          repoInfo.specPath,
          "--checks",
          inputs.checksFile,
          "--trusted-producer",
          "review-collector@1.0.0",
          "--semantic-authority",
          inputs.authorityFile,
          "--json",
        ],
        { env, cwd: repoInfo.repo },
      )
      outcomeFile("required_checks", gate.status === 0 ? "pass" : "fail", `exit=${gate.status}`)

      let publishStatus = "pass"
      let publishDetail = ""
      const projection = runNode(
        SCRIPT,
        ["--project", evidenceProject, "--current", currentFile, ...projectionExtra, "--json"],
        { env, cwd: work },
      )
      let projectionText = ""
      if (projection.status === 2) {
        publishStatus = "fail"
        publishDetail = `projection exit=${projection.status}`
      } else {
        projectionText = projection.stdout
        writeFileSync(join(work, "artifacts", "projection.json"), projectionText)
      }
      if (simulate === "projection") {
        publishStatus = "fail"
        publishDetail = "injected projection failure"
      }
      const bundleDir = join(work, "artifacts", "bundle")
      if (publishStatus === "pass") {
        const exported = runNode(
          CLI,
          [
            "evidence",
            "export",
            "--run",
            "run-1",
            "--output",
            bundleDir,
            "--project",
            evidenceProject,
            "--json",
          ],
          { env, cwd: work },
        )
        if (exported.status !== 0) {
          publishStatus = "fail"
          publishDetail = `export exit=${exported.status}`
        }
      }
      if (simulate === "export") {
        publishStatus = "fail"
        publishDetail = "injected export failure"
      }
      if (publishStatus === "pass" || simulate === "inspection") {
        if (existsSync(bundleDir)) {
          if (simulate === "inspection") {
            const packetFile = join(bundleDir, "artifacts", "packet.json")
            writeFileSync(
              packetFile,
              readFileSync(packetFile, "utf8").replace("SPEC-0126", "SPEC-9999"),
            )
          }
          const inspected = runNode(
            CLI,
            ["evidence", "inspect-bundle", bundleDir, "--current", currentFile, "--json"],
            { env, cwd: work },
          )
          if (inspected.status !== 0) {
            publishStatus = "fail"
            publishDetail = `inspection exit=${inspected.status}`
          }
        } else if (simulate === "inspection") {
          publishStatus = "fail"
          publishDetail = "inspection missing bundle"
        }
      }
      outcomeFile("evidence_publish", publishStatus, publishDetail)

      const summaryText = projectionText.length > 0 ? projectionText : "# projection unavailable\n"
      writeFileSync(join(work, "artifacts", "summary.md"), summaryText)
      outcomeFile("publish_summary", "pass")

      let uploadStatus = "pass"
      let uploadDetail = ""
      const uploadTarget = join(work, "uploaded")
      try {
        if (simulate === "upload") throw new Error("injected upload failure")
        mkdirSync(uploadTarget, { recursive: true })
        if (projectionText.length > 0) {
          writeFileSync(join(uploadTarget, "projection.json"), projectionText)
        }
        writeFileSync(join(uploadTarget, "summary.md"), summaryText)
        if (existsSync(bundleDir)) copyTree(bundleDir, join(uploadTarget, "bundle"))
      } catch (error) {
        uploadStatus = "fail"
        uploadDetail = error.message
      }
      outcomeFile("upload_artifacts", uploadStatus, uploadDetail)

      const readOutcome = (name) =>
        parseJson(readFileSync(join(work, "outcomes", name), "utf8"), name)
      const checkOutcome = readOutcome("required_checks")
      const publishOutcome = readOutcome("evidence_publish")
      const summaryOutcome = readOutcome("publish_summary")
      const uploadOutcome = readOutcome("upload_artifacts")
      const diagnostics = []
      if (checkOutcome.status !== "pass") {
        diagnostics.push(`required-check/gate failure: ${checkOutcome.detail}`)
      }
      const publishFailed = [publishOutcome, summaryOutcome, uploadOutcome].some(
        (item) => item.status !== "pass",
      )
      if (publishFailed) {
        diagnostics.push(
          "projection/export/inspection/upload failure: " +
            [publishOutcome, summaryOutcome, uploadOutcome]
              .filter((item) => item.status !== "pass")
              .map((item) => item.detail)
              .join("; "),
        )
      }
      return {
        requiredStatus: checkOutcome.status,
        publishStatus: publishOutcome.status,
        uploadStatus: uploadOutcome.status,
        projectionStatus: projection.status,
        projectionRetained: projectionText.length > 0,
        exit: diagnostics.length > 0 ? 1 : 0,
        diagnostics,
      }
    }

    const passAll = runPipeline({ inputs: passInputs, currentFile: goodCurrent })
    assert.equal(passAll.requiredStatus, "pass")
    assert.equal(passAll.publishStatus, "pass")
    assert.equal(passAll.uploadStatus, "pass")
    assert.equal(passAll.exit, 0)
    assert.deepEqual(passAll.diagnostics, [])

    // Explicit findings exit 1 from the projection is data (output retained),
    // not a projection failure; only exit 2 fails the publish outcome.
    const projectionFindings = runPipeline({
      inputs: passInputs,
      currentFile: goodCurrent,
      projectionExtra: ["--run", "missing-run"],
    })
    assert.equal(projectionFindings.projectionStatus, 1)
    assert.equal(projectionFindings.projectionRetained, true)
    assert.equal(projectionFindings.requiredStatus, "pass")
    assert.equal(projectionFindings.publishStatus, "pass")
    assert.equal(projectionFindings.uploadStatus, "pass")
    assert.equal(projectionFindings.exit, 0)
    assert.deepEqual(projectionFindings.diagnostics, [])

    const checkFailed = runPipeline({ inputs: failInputs, currentFile: goodCurrent })
    assert.equal(checkFailed.requiredStatus, "fail")
    assert.equal(checkFailed.exit, 1)
    assert.equal(checkFailed.diagnostics.length, 1)
    assert.match(checkFailed.diagnostics[0], /required-check\/gate failure/)
    assert.equal(
      checkFailed.diagnostics[0].includes("projection/export/inspection/upload failure"),
      false,
    )

    const projectionFailed = runPipeline({ inputs: passInputs, currentFile: malformedCurrent })
    assert.equal(projectionFailed.requiredStatus, "pass")
    assert.equal(projectionFailed.publishStatus, "fail")
    assert.equal(projectionFailed.exit, 1)
    assert.equal(projectionFailed.diagnostics.length, 1)
    assert.match(projectionFailed.diagnostics[0], /projection\/export\/inspection\/upload failure/)
    assert.equal(projectionFailed.diagnostics[0].includes("required-check/gate failure"), false)

    const exportFailed = runPipeline({
      inputs: passInputs,
      currentFile: goodCurrent,
      simulate: "export",
    })
    assert.equal(exportFailed.publishStatus, "fail")
    assert.equal(exportFailed.exit, 1)
    assert.match(exportFailed.diagnostics[0], /projection\/export\/inspection\/upload failure/)

    const inspectionFailed = runPipeline({
      inputs: passInputs,
      currentFile: goodCurrent,
      simulate: "inspection",
    })
    assert.equal(inspectionFailed.publishStatus, "fail")
    assert.equal(inspectionFailed.exit, 1)
    assert.match(inspectionFailed.diagnostics[0], /projection\/export\/inspection\/upload failure/)

    const uploadFailed = runPipeline({
      inputs: passInputs,
      currentFile: goodCurrent,
      simulate: "upload",
    })
    assert.equal(uploadFailed.uploadStatus, "fail")
    assert.equal(uploadFailed.exit, 1)
    assert.match(uploadFailed.diagnostics[0], /projection\/export\/inspection\/upload failure/)

    const checkAndUploadFail = runPipeline({
      inputs: failInputs,
      currentFile: goodCurrent,
      simulate: "upload",
    })
    assert.equal(checkAndUploadFail.requiredStatus, "fail")
    assert.equal(checkAndUploadFail.uploadStatus, "fail")
    assert.equal(checkAndUploadFail.exit, 1)
    assert.equal(checkAndUploadFail.diagnostics.length, 2)
    assert.match(checkAndUploadFail.diagnostics[0], /required-check\/gate failure/)
    assert.match(
      checkAndUploadFail.diagnostics[1],
      /projection\/export\/inspection\/upload failure/,
    )

    const checkFailedUploadSuccess = runPipeline({ inputs: failInputs, currentFile: goodCurrent })
    assert.equal(checkFailedUploadSuccess.requiredStatus, "fail")
    assert.equal(checkFailedUploadSuccess.uploadStatus, "pass")
    assert.equal(checkFailedUploadSuccess.exit, 1)
    assert.match(checkFailedUploadSuccess.diagnostics[0], /required-check\/gate failure/)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("public CLI exposes no new evidence assurance verb/option or frozen contract drift", () => {
  const help = runNode(CLI, ["evidence", "--help"], { env: process.env })
  assert.equal(help.status, 0, help.stderr)
  assert.equal(/\bassurance\b/.test(help.stdout), false)
  const usage = runNode(SCRIPT, ["--help"], { env: process.env })
  assert.equal(usage.status, 0)
  assert.match(usage.stdout, /--max-bytes <n>/)
  assert.doesNotMatch(usage.stdout, /--limit|--max-chars/)
  assert.equal(existsSync(join(REPO, ".github", "workflows", "evidence-publishing.yml")), false)
})
