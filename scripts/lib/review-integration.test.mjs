import { test } from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { evaluateReviewGate } from "./review-gate.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(HERE, "../..")
const CLI = join(REPO, "scripts/check-review-gate.mjs")
const FIXTURES = join(REPO, "contracts/review/fixtures")
const SKILL = join(REPO, "skills/review-code/SKILL.md")
const REFERENCE = join(REPO, "skills/review-code/references/evidence-packet.md")
const NOTICE = join(REPO, "docs/evals/review-gate-integration.md")

function fixtureFiles() {
  return readdirSync(FIXTURES)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => ({ name: name.slice(0, -5), file: join(FIXTURES, name), data: JSON.parse(readFileSync(join(FIXTURES, name), "utf8")) }))
}
const codesOf = (items) => [...new Set(items.map((item) => item.code))].sort()
const reasonCodes = (result) => codesOf(result.reasons)
const disclosureCodes = (result) => codesOf(result.disclosures)

test("gate CLI evaluates every frozen fixture and matches the pure gate", () => {
  const fixtures = fixtureFiles()
  assert.equal(fixtures.length, 13)
  for (const { name, file, data } of fixtures) {
    const run = spawnSync(process.execPath, [CLI, "--input", file, "--json"], { encoding: "utf8" })
    assert.equal(run.status, 0, `${name}: ${run.stderr}`)
    const result = JSON.parse(run.stdout)
    assert.equal(result.decision, data.expected.decision, `${name}: decision`)
    assert.deepEqual(reasonCodes(result), data.expected.reason_codes, `${name}: reasons`)
    assert.deepEqual(disclosureCodes(result), data.expected.disclosure_codes, `${name}: disclosures`)
    const direct = evaluateReviewGate({
      packet: data.packet,
      findings: data.findings,
      verdict: data.verdict,
      trustedProducers: data.gateOptions.trustedProducers,
      authorizedExceptions: data.gateOptions.authorizedExceptions,
      now: data.gateOptions.now,
    })
    assert.deepEqual(result, direct, `${name}: CLI equals pure gate`)
  }
})

test("gate CLI supports separate files, human output and fail-closed usage errors", () => {
  const healthy = JSON.parse(readFileSync(join(FIXTURES, "healthy-diff.json"), "utf8"))
  const temp = mkdtempSync(join(tmpdir(), "review-gate-cli-"))
  try {
    const packetFile = join(temp, "packet.json")
    const findingsFile = join(temp, "findings.json")
    const verdictFile = join(temp, "verdict.json")
    writeFileSync(packetFile, JSON.stringify(healthy.packet))
    writeFileSync(findingsFile, JSON.stringify(healthy.findings))
    writeFileSync(verdictFile, JSON.stringify(healthy.verdict))
    const jsonRun = spawnSync(
      process.execPath,
      [CLI, "--packet", packetFile, "--findings", findingsFile, "--verdict", verdictFile, "--trusted-producer", "gate-runner@1.0.0", "--json"],
      { encoding: "utf8" },
    )
    assert.equal(jsonRun.status, 0, jsonRun.stderr)
    assert.equal(JSON.parse(jsonRun.stdout).decision, "allow")

    const human = spawnSync(
      process.execPath,
      [CLI, "--packet", packetFile, "--findings", findingsFile, "--verdict", verdictFile, "--trusted-producer", "gate-runner@1.0.0"],
      { encoding: "utf8" },
    )
    assert.equal(human.status, 0, human.stderr)
    assert.match(human.stdout, /decision: allow/)
    assert.match(human.stdout, /reasons: none/)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }

  const unknown = spawnSync(process.execPath, [CLI, "--bogus"], { encoding: "utf8" })
  assert.equal(unknown.status, 2)
  assert.match(unknown.stderr, /unknown argument/)

  const missing = spawnSync(process.execPath, [CLI, "--input", "/no/such/fixture.json"], { encoding: "utf8" })
  assert.equal(missing.status, 2)

  const partial = spawnSync(process.execPath, [CLI, "--packet", "a.json"], { encoding: "utf8" })
  assert.equal(partial.status, 2)
  assert.match(partial.stderr, /provide --input/)

  const mixed = spawnSync(process.execPath, [CLI, "--input", "a.json", "--packet", "b.json"], { encoding: "utf8" })
  assert.equal(mixed.status, 2)
})

test("E1 replay compares legacy semantic-only review with enforced gate outcomes", () => {
  const fixtures = fixtureFiles()
  const summary = { blocked: [], allowed: [], requiresApproval: [], bothReject: [] }
  for (const { name, data } of fixtures) {
    const result = evaluateReviewGate({
      packet: data.packet,
      findings: data.findings,
      verdict: data.verdict,
      trustedProducers: data.gateOptions.trustedProducers,
      authorizedExceptions: data.gateOptions.authorizedExceptions,
      now: data.gateOptions.now,
    })
    const legacy = data.verdict.semantic === "REJECT" ? "REJECT" : data.verdict.semantic === "withheld" ? "withheld" : "APPROVE"
    if (legacy === "APPROVE" && result.decision === "allow") summary.allowed.push(name)
    else if (legacy === "APPROVE" && result.decision === "requires_approval") summary.requiresApproval.push(name)
    else if (legacy === "APPROVE") summary.blocked.push(name)
    else if (legacy === "REJECT" && result.decision === "deny") summary.bothReject.push(name)
    else assert.fail(`${name}: unexpected legacy=${legacy} gate=${result.decision}`)
  }
  assert.deepEqual(summary.blocked.sort(), [
    "blocking-finding-approve",
    "changed-required-subject",
    "forged-untrusted-receipt",
    "missing-ac-coverage",
    "red-required-model-approve",
    "scope-violation",
    "stale-output",
    "unauthorized-exception",
  ])
  assert.deepEqual(summary.allowed.sort(), ["healthy-diff", "optional-check-failing", "valid-reused-receipt"])
  assert.deepEqual(summary.requiresApproval, ["authorized-exception"])
  assert.deepEqual(summary.bothReject, ["semantic-reject-green"])
  assert.equal(
    summary.allowed.length + summary.blocked.length + summary.requiresApproval.length + summary.bothReject.length,
    13,
  )
})

test("skill and reference preserve the contract, separation, read-only and advisory boundaries", () => {
  const skill = readFileSync(SKILL, "utf8")
  const reference = readFileSync(REFERENCE, "utf8")
  const notice = readFileSync(NOTICE, "utf8")

  assert.match(skill, /^---\nname: review-code\n/m)
  for (const phrase of ["ReviewFindings", "ReviewVerdict", "ReviewGateDecision", "GATE:", "advisory", "fresh packet", "withheld"]) {
    assert.ok(skill.includes(phrase), `SKILL.md missing ${phrase}`)
  }
  assert.ok(skill.includes("VERDICT: APPROVE|REJECT"))
  assert.ok(skill.includes("read-only") || skill.includes("Read-only"))
  assert.ok(skill.includes("Never edit") || skill.includes("never edits"))
  assert.ok(skill.includes("Never approve") || skill.includes("never approve"))
  assert.ok(skill.includes("references/evidence-packet.md"))

  for (const phrase of ["review-packet.mjs", "check-review-gate.mjs", "ReviewFindings", "ReviewVerdict", "ReviewGateDecision", "requires_approval", "advisory", "read-only"]) {
    assert.ok(reference.includes(phrase), `reference missing ${phrase}`)
  }

  for (const phrase of [
    "healthy-diff",
    "red-required-model-approve",
    "stale-output",
    "changed-required-subject",
    "scope-violation",
    "optional-check-failing",
    "forged-untrusted-receipt",
    "missing-ac-coverage",
    "unauthorized-exception",
    "authorized-exception",
    "valid-reused-receipt",
    "semantic-reject-green",
    "blocking-finding-approve",
    "zero paid draws",
  ]) {
    assert.ok(notice.includes(phrase), `E1 report missing ${phrase}`)
  }
})

test("gate CLI is read-only and model/network-free", () => {
  const source = readFileSync(CLI, "utf8")
  assert.doesNotMatch(source, /writeFile|appendFile|createWriteStream|rmSync|unlinkSync|node:http|node:https|node:net|fetch\(|openai|chat\/completions/)
})
