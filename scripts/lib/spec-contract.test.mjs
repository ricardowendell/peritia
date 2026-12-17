import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  DEFAULT_PROFILE,
  evaluateSpecReadiness,
  PROFILES,
  projectSpecContract,
  READINESS_SCHEMA_VERSION,
  renderSpecContract,
  renderSpecReadiness,
  SPEC_CONTRACT_SCHEMA_VERSION,
} from "./spec-contract.mjs"

const here = dirname(fileURLToPath(import.meta.url))
const cli = resolve(here, "..", "spec-contract.mjs")
const fixture = JSON.parse(readFileSync(new URL("./fixtures/spec-contracts.json", import.meta.url), "utf8"))
const byName = new Map(fixture.cases.map((item) => [item.name, item]))
const caseNamed = (name) => {
  const item = byName.get(name)
  assert.ok(item, `missing fixture ${name}`)
  return item
}
const project = (name) => projectSpecContract(caseNamed(name).text, { path: `fixtures/${name}.md` })
const codes = (report) => report.findings.map((finding) => finding.code)

test("fixture schema is versioned and covers the readiness branches", () => {
  assert.equal(fixture.schema_version, "1.0.0")
  assert.ok(fixture.cases.length >= 9)
})

test("a ready feature projects stable criteria, obligations, modality, provenance and applicability", () => {
  const item = caseNamed("ready-feature")
  const contract = project("ready-feature")
  const report = evaluateSpecReadiness(contract)
  const expected = item.expected
  assert.equal(contract.schema_version, SPEC_CONTRACT_SCHEMA_VERSION)
  assert.equal(report.schema_version, READINESS_SCHEMA_VERSION)
  assert.equal(report.status, expected.status)
  assert.equal(report.authorization, false)
  assert.equal(contract.profile.name, expected.profile)
  assert.equal(contract.profile.declared, true)
  assert.match(contract.spec.digest, /^sha256:[a-f0-9]{64}$/)
  assert.equal(contract.criteria.length, expected.criteria)
  assert.deepEqual(contract.criteria.map((criterion) => criterion.id), ["AC-1", "AC-2", "AC-3"])
  assert.deepEqual(contract.obligations.map((obligation) => obligation.id), ["OB-1", "OB-2", "OB-3", "OB-4", "OB-5"])
  assert.deepEqual(contract.obligations.map((obligation) => obligation.modality), expected.obligations)
  const conditional = contract.obligations[2]
  assert.equal(conditional.id, "OB-3")
  assert.equal(conditional.applicability.condition, expected.condition)
  assert.deepEqual(conditional.verification.criteria, expected.should_criteria)
  assert.deepEqual(contract.obligations[3].verification.criteria, expected.may_criteria)
  assert.equal(conditional.source.section, "Scope")
  assert.equal(conditional.source.path, "fixtures/ready-feature.md")
  assert.equal(conditional.authority.kind, "spec")
  assert.equal(contract.obligations[0].source.line, 15)
  assert.equal(contract.obligations[0].quote, "The summary MUST include the period label.")
  assert.equal(report.accepted_risks[0].owner, expected.risk_owner)
  assert.equal(report.accepted_risks[0].scope, expected.risk_scope)
  assert.deepEqual(report.blocking_questions, expected.blocking_questions)
  assert.deepEqual(report.open_questions.map((question) => question.id), expected.open_questions)
  assert.deepEqual(codes(report), expected.codes)
})

test("wrapped prose is joined and multiple modal clauses keep their own modality and quote", () => {
  const item = caseNamed("wrapped-multi-modality")
  const contract = project("wrapped-multi-modality")
  const report = evaluateSpecReadiness(contract)
  assert.equal(report.status, item.expected.status)
  assert.deepEqual(contract.obligations.map((obligation) => obligation.modality), item.expected.obligations)
  assert.deepEqual(contract.obligations.map((obligation) => obligation.quote), item.expected.quotes)
  assert.notEqual(contract.obligations[0].quote, contract.obligations[1].quote)
})

test("TRIVIAL profile needs only the core and does not force optional ceremony", () => {
  const contract = project("trivial-minimal")
  const report = evaluateSpecReadiness(contract)
  assert.equal(report.status, "ready")
  assert.equal(contract.profile.name, "trivial")
  assert.deepEqual(contract.obligations, [])
  assert.deepEqual(contract.questions, [])
  assert.deepEqual(contract.accepted_risks, [])
  assert.equal(contract.non_goals.present, false)
  assert.equal(report.authorization, false)
})

test("absence of profile is the minimal standard core", () => {
  const text = caseNamed("trivial-minimal").text.replace("profile: trivial\n", "")
  const contract = projectSpecContract(text, { path: "default.md" })
  assert.equal(contract.profile.name, DEFAULT_PROFILE)
  assert.equal(contract.profile.declared, false)
  assert.equal(evaluateSpecReadiness(contract).status, "ready")
})

test("a blocking question blocks readiness and a ready claim is reported", () => {
  const contract = project("blocking-question-ready-claim")
  const report = evaluateSpecReadiness(contract)
  assert.equal(report.status, "blocked")
  assert.deepEqual(report.blocking_questions, ["Q-1"])
  assert.ok(codes(report).includes("blocking-question"))
  assert.ok(codes(report).includes("status-ready-unmet"))
  assert.ok(report.findings.some((finding) => finding.code === "blocking-question" && finding.level === "blocked"))
})

test("question dependency cycles and unknown dependencies block", () => {
  const cycle = evaluateSpecReadiness(project("question-cycle"))
  assert.equal(cycle.status, "blocked")
  assert.ok(codes(cycle).includes("question-cycle"))
  assert.ok(cycle.findings.some((finding) => finding.code === "question-cycle" && /Q-1 -> Q-2 -> Q-1/.test(finding.message)))
  const unknown = evaluateSpecReadiness(project("unknown-question-dependency"))
  assert.equal(unknown.status, "blocked")
  assert.ok(codes(unknown).includes("question-dependency-unknown"))
})

test("an accepted risk without owner or scope blocks", () => {
  const report = evaluateSpecReadiness(project("risk-missing-owner-scope"))
  assert.equal(report.status, "blocked")
  assert.ok(codes(report).includes("risk-missing-owner"))
  assert.ok(codes(report).includes("risk-missing-scope"))
  assert.ok(report.accepted_risks.every((risk) => risk.owner === null || risk.scope === null))
})

test("spike and data-migration profiles add only their applicable dimension", () => {
  const spike = evaluateSpecReadiness(project("spike-without-question"))
  assert.equal(spike.status, "incomplete")
  assert.ok(codes(spike).includes("spike-question-missing"))
  const dataMissing = evaluateSpecReadiness(project("data-migration-without-data"))
  assert.equal(dataMissing.status, "incomplete")
  assert.ok(codes(dataMissing).includes("data-section-missing"))
  const dataReady = evaluateSpecReadiness(project("data-migration-ready"))
  assert.equal(dataReady.status, "ready")
})

test("missing core sections are incomplete and ready claims are unmet", () => {
  const text = `---
id: SPEC-9100
title: Empty
status: ready
---
# SPEC-9100: Empty
`
  const report = evaluateSpecReadiness(projectSpecContract(text, { path: "empty.md" }))
  assert.equal(report.status, "blocked")
  for (const code of ["outcome-missing", "scope-missing", "criteria-missing", "status-ready-unmet"]) {
    assert.ok(codes(report).includes(code), code)
  }
})

test("an invalid profile throws rather than guessing", () => {
  const item = caseNamed("invalid-profile")
  assert.throws(() => projectSpecContract(item.text, { path: "bad.md" }), /invalid profile/)
})

test("projection is deterministic and does not mutate the input", () => {
  const original = caseNamed("ready-feature").text
  const snapshot = original.slice()
  const first = projectSpecContract(original, { path: "a.md" })
  const second = projectSpecContract(original, { path: "a.md" })
  assert.deepEqual(first, second)
  assert.equal(original, snapshot)
  assert.equal(first.producer.name, second.producer.name)
  const reportA = evaluateSpecReadiness(first)
  const reportB = evaluateSpecReadiness(second)
  assert.deepEqual(reportA, reportB)
  assert.equal(reportA.contract_digest, reportB.contract_digest)
  assert.equal(PROFILES.length, 6)
})

test("renderers are deterministic and reject unversioned inputs", () => {
  const contract = project("ready-feature")
  const report = evaluateSpecReadiness(contract)
  assert.equal(renderSpecContract(contract), renderSpecContract(contract))
  assert.equal(renderSpecReadiness(report), renderSpecReadiness(report))
  assert.match(renderSpecContract(contract), /OB-3 \[SHOULD\] when an export is requested/)
  assert.match(renderSpecReadiness(report), /SpecReadiness SPEC-9001: READY/)
  assert.match(renderSpecReadiness(report), /authorization: false/)
  assert.throws(() => renderSpecContract({}), /versioned spec contract/)
  assert.throws(() => renderSpecReadiness({}), /versioned readiness report/)
})

test("the CLI is read-only and prints JSON or text; malformed input exits 2", () => {
  const item = caseNamed("blocking-question-ready-claim")
  const dir = mkdtempSync(join(tmpdir(), "spec-contract-"))
  try {
    const specPath = join(dir, "spec.md")
    writeFileSync(specPath, item.text)
    const before = readFileSync(specPath, "utf8")
    const entriesBefore = readdirSync(dir).sort()
    const json = spawnSync(process.execPath, [cli, "--spec", specPath, "--json"], { encoding: "utf8" })
    assert.equal(json.status, 0, json.stderr)
    const parsed = JSON.parse(json.stdout)
    assert.equal(parsed.contract.spec.id, "SPEC-9002")
    assert.equal(parsed.readiness.status, "blocked")
    const text = spawnSync(process.execPath, [cli, "--spec", specPath], { encoding: "utf8" })
    assert.equal(text.status, 0)
    assert.match(text.stdout, /SpecReadiness SPEC-9002: BLOCKED/)
    const missing = spawnSync(process.execPath, [cli], { encoding: "utf8" })
    assert.equal(missing.status, 2)
    const absent = spawnSync(process.execPath, [cli, "--spec", join(dir, "absent.md")], { encoding: "utf8" })
    assert.equal(absent.status, 2)
    assert.equal(readFileSync(specPath, "utf8"), before)
    assert.deepEqual(readdirSync(dir).sort(), entriesBefore)
    assert.deepEqual(entriesBefore, ["spec.md"])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
