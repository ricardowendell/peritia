import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  CRITERION_STATUSES,
  EXCEPTION_KINDS,
  OBLIGATION_DISPOSITIONS,
  PRODUCER,
  projectImplementationReceipt,
  renderImplementationReceipt,
  SCHEMA_VERSION,
  TEST_WAIVER_KINDS,
  validateImplementationReceipt,
} from "./implementation-receipt.mjs"

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, "..", "..")
const cli = join(repo, "scripts", "implementation-receipt.mjs")
const fixture = JSON.parse(readFileSync(new URL("./fixtures/implementation-receipts.json", import.meta.url), "utf8"))
const cases = new Map(fixture.cases.map((item) => [item.name, item]))
const clone = (value) => JSON.parse(JSON.stringify(value))

function validate(item) {
  return projectImplementationReceipt(clone(item.input))
}

test("the frozen receipt fixtures cover valid, exception and invalid branches", () => {
  assert.equal(fixture.schema_version, "1.0.0")
  assert.equal(fixture.cases.length, 56)
  assert.equal(SCHEMA_VERSION, "1.0.0")
  assert.equal(PRODUCER.name, "implementation-receipt")
  assert.deepEqual([...EXCEPTION_KINDS], [
    "documentation_only",
    "spike",
    "legacy_characterization",
    "behavioral_refactor",
  ])
  assert.deepEqual([...TEST_WAIVER_KINDS], ["documentation_only", "spike"])
  assert.deepEqual([...CRITERION_STATUSES], ["pass", "fail", "unknown", "waived"])
  assert.deepEqual([...OBLIGATION_DISPOSITIONS], ["satisfied", "violated", "unknown", "waived"])
  for (const item of fixture.cases) {
    const result = validate(item)
    const codes = result.findings.map((finding) => finding.code)
    const ok = !result.findings.some((finding) => finding.level === "error")
    assert.equal(ok, item.expected.ok, `${item.name}: ok (${codes.join(",")})`)
    for (const code of item.expected.codes) {
      assert.ok(codes.includes(code), `${item.name}: expected ${code}, got ${codes.join(",")}`)
    }
    if (result.receipt) {
      assert.equal(result.receipt.quality_claim, "not_claimed", item.name)
      assert.equal(result.receipt.semantic_equivalence, "unknown", item.name)
    }
  }
})

test("a valid receipt binds digests, scope, snapshot, dispositions and chronology as evidence", () => {
  const item = cases.get("valid-red-green")
  const input = clone(item.input)
  const result = validate(item)
  assert.equal(result.ok, true)
  assert.deepEqual(result.findings, [])
  const { receipt } = result
  assert.equal(receipt.spec.id, "SPEC-9200")
  assert.match(receipt.spec.digest, /^sha256:[a-f0-9]{64}$/)
  assert.match(receipt.prompt.body_digest, /^sha256:[a-f0-9]{64}$/)
  assert.match(receipt.contract.digest, /^[a-f0-9]{64}$/)
  assert.deepEqual(receipt.changed_files, ["src/feature.mjs", "tests/feature.test.mjs"])
  assert.deepEqual(receipt.read_dependencies, [{ path: "src/shared.mjs", digest: item.input.receipt.read_dependencies[0].digest }])
  assert.deepEqual(receipt.evidence_summary.runs, [
    { id: "green", outcome: "passed", passed: true },
    { id: "red", outcome: "failed", passed: false },
  ])
  assert.equal(receipt.chronology.test_first, true)
  assert.equal(receipt.chronology.red_before_implementation, true)
  assert.equal(receipt.chronology.source, "observed")
  assert.equal(receipt.quality_claim, "not_claimed")
  assert.equal(validateImplementationReceipt, projectImplementationReceipt)
  assert.deepEqual(item.input, input, "validation must not mutate the receipt or context")
  assert.equal(validate(item).receipt.contract.digest, result.receipt.contract.digest)
})

test("exception paths pass only with their required evidence and authorized disclosure", () => {
  for (const name of ["valid-legacy-characterization", "valid-docs-only", "valid-spike", "valid-behavioral-refactor"]) {
    const result = validate(cases.get(name))
    assert.equal(result.ok, true, `${name}: ${result.findings.map((f) => f.code).join(",")}`)
    if (name === "valid-docs-only" || name === "valid-spike") {
      assert.ok(result.findings.some((finding) => finding.code === "waived-by-exception" && finding.level === "info"))
    }
  }
  const refactor = validate(cases.get("valid-behavioral-refactor")).receipt
  assert.equal(refactor.chronology.test_first, false)
  assert.equal(refactor.chronology.red_before_implementation, false, "chronology is evidence only, not a gate")
  assert.equal(refactor.quality_claim, "not_claimed")
  const docsOnly = validate(cases.get("documentation-only-scope"))
  assert.equal(docsOnly.ok, false)
  assert.ok(docsOnly.findings.some((finding) => finding.code === "documentation-only-scope"))
})

test("trusted evidence receipts flow through validateReceipt/evaluateGate", () => {
  const ok = validate(cases.get("valid-trusted-evidence"))
  assert.equal(ok.ok, true, ok.findings.map((f) => f.code).join(","))
  assert.deepEqual(ok.receipt.evidence_summary.predicates, [{ id: "tests-pass", result: "pass" }])
  assert.deepEqual(ok.receipt.evidence_summary.runs, [{ id: "red", outcome: "failed", passed: false }])
  for (const name of ["untrusted-evidence", "invalid-evidence", "stale-evidence", "gate-denied", "gate-incomplete", "requires-approval"]) {
    const result = validate(cases.get(name))
    assert.equal(result.ok, false, name)
  }
})

test("unrelated passing runs and missing/stale/ineligible evidence bindings cannot satisfy AC/OB claims", () => {
  const casesByCode = {
    "unrelated-green-run": "ineligible-evidence-ref",
    "missing-eligibility": "missing-eligibility",
    "invalid-eligibility-shape": "invalid-eligibility",
    "unresolved-eligibility-ref": "unresolved-eligibility-ref",
    "unbound-run": "unverified-run-binding",
    "stale-run-binding": "stale-run-binding",
    "oracle-mismatch-run": "oracle-mismatch",
  }
  for (const [name, code] of Object.entries(casesByCode)) {
    const result = validate(cases.get(name))
    assert.equal(result.ok, false, name)
    assert.ok(
      result.findings.some((finding) => finding.code === code && finding.level === "error"),
      `${name}: expected error ${code}, got ${result.findings.map((f) => f.code).join(",")}`,
    )
  }

  const base = cases.get("valid-red-green")
  const stalePolicy = clone(base.input)
  stalePolicy.context.policyDigest = `sha256:${"9".repeat(64)}`
  const stalePolicyResult = projectImplementationReceipt(stalePolicy)
  assert.equal(stalePolicyResult.ok, false)
  assert.ok(stalePolicyResult.findings.some((finding) => finding.code === "stale-run-binding"))

  const staleInput = clone(base.input)
  staleInput.context.runs[1].inputs = [{ ref: "src/shared.mjs", digest: `sha256:${"9".repeat(64)}` }]
  const staleInputResult = projectImplementationReceipt(staleInput)
  assert.equal(staleInputResult.ok, false)
  assert.ok(staleInputResult.findings.some((finding) => finding.code === "stale-run-binding"))

  const missingOracle = clone(base.input)
  delete missingOracle.context.oracle
  delete missingOracle.context.runs[0].oracle
  delete missingOracle.context.runs[1].oracle
  const missingOracleResult = projectImplementationReceipt(missingOracle)
  assert.equal(missingOracleResult.ok, false)
  assert.ok(missingOracleResult.findings.some((finding) => finding.code === "missing-binding-context"))

  const evidenceBase = cases.get("valid-trusted-evidence")
  const oracleMismatch = clone(evidenceBase.input)
  oracleMismatch.context.oracle.harness = "other-harness"
  const oracleMismatchResult = projectImplementationReceipt(oracleMismatch)
  assert.equal(oracleMismatchResult.ok, false)
  assert.ok(oracleMismatchResult.findings.some((finding) => finding.code === "oracle-mismatch"))

  const evidenceInput = clone(evidenceBase.input)
  evidenceInput.receipt.evidence[0].inputs.push({
    ref: "unobserved/extra.txt",
    digest: `sha256:${"8".repeat(64)}`,
  })
  const evidenceInputResult = projectImplementationReceipt(evidenceInput)
  assert.equal(evidenceInputResult.ok, false)
  assert.ok(evidenceInputResult.findings.some((finding) => finding.code === "unverified-evidence-input"))
})

test("explicit semantic eligibility is accepted with honest labels and never promoted to deterministic proof", () => {
  const mixed = validate(cases.get("valid-semantic-judgment"))
  assert.equal(mixed.ok, true, mixed.findings.map((f) => f.code).join(","))
  assert.ok(mixed.findings.some((finding) => finding.code === "semantic-support" && finding.level === "info"))
  assert.equal(mixed.receipt.support_summary.criteria["AC-1"], "deterministic")
  assert.equal(mixed.receipt.support_summary.criteria["AC-2"], "semantic")
  assert.equal(mixed.receipt.quality_claim, "not_claimed")
  assert.equal(mixed.receipt.semantic_equivalence, "unknown")

  const semanticOnly = validate(cases.get("valid-semantic-only"))
  assert.equal(semanticOnly.ok, true, semanticOnly.findings.map((f) => f.code).join(","))
  assert.ok(semanticOnly.findings.some((finding) => finding.code === "semantic-support-only" && finding.level === "info"))
  assert.equal(semanticOnly.receipt.support_summary.criteria["AC-1"], "semantic")
  assert.equal(semanticOnly.receipt.support_summary.obligations["OB-1"], "semantic")
  assert.equal(semanticOnly.receipt.quality_claim, "not_claimed")
})

test("chronology is optional evidence and never a pass condition", () => {
  const item = cases.get("valid-red-green")
  const receipt = clone(item.input.receipt)
  const context = clone(item.input.context)
  delete receipt.chronology
  delete context.transcript
  const result = projectImplementationReceipt({ receipt, context })
  assert.equal(result.ok, true)
  assert.equal(result.receipt.chronology.source, "unknown")
  assert.equal(result.receipt.chronology.test_first, "unknown")
  assert.equal(result.receipt.chronology.red_before_implementation, "unknown")
  assert.equal(result.receipt.quality_claim, "not_claimed")
  const claimed = projectImplementationReceipt({ receipt: { ...receipt, chronology: { test_first: true } }, context })
  assert.equal(claimed.ok, false)
  assert.ok(claimed.findings.some((finding) => finding.code === "unverified-chronology"))
})

test("the renderer is deterministic and rejects unversioned input", () => {
  const result = validate(cases.get("valid-red-green"))
  assert.equal(renderImplementationReceipt(result), renderImplementationReceipt(result))
  assert.match(renderImplementationReceipt(result), /quality_claim: not_claimed/)
  assert.match(renderImplementationReceipt(result), /chronology: .*evidence only/)
  assert.throws(() => renderImplementationReceipt({}), /versioned receipt/)
})

test("the CLI validates read-only with 0/1/2 exits and no write/network/model path", () => {
  const base = mkdtempSync(join(tmpdir(), "implementation-receipt-"))
  try {
    const writeInput = (name, value) => {
      const file = join(base, name)
      writeFileSync(file, JSON.stringify(value, null, 2))
      return file
    }
    const okItem = cases.get("valid-red-green")
    const receiptPath = writeInput("receipt.json", okItem.input.receipt)
    const contextPath = writeInput("context.json", okItem.input.context)
    const before = readFileSync(receiptPath, "utf8")
    const okRun = spawnSync(process.execPath, [cli, "--receipt", receiptPath, "--context", contextPath, "--json"], {
      cwd: base,
      encoding: "utf8",
    })
    assert.equal(okRun.status, 0, okRun.stderr)
    assert.equal(JSON.parse(okRun.stdout).ok, true)
    assert.equal(readFileSync(receiptPath, "utf8"), before)

    const badItem = cases.get("self-asserted-success")
    const badReceipt = writeInput("bad-receipt.json", badItem.input.receipt)
    const badContext = writeInput("bad-context.json", badItem.input.context)
    const badRun = spawnSync(process.execPath, [cli, "--receipt", badReceipt, "--context", badContext], {
      cwd: base,
      encoding: "utf8",
    })
    assert.equal(badRun.status, 1)
    assert.match(badRun.stdout, /self-asserted-success/)

    const nonObjectReceipt = writeInput("non-object-receipt.json", [])
    for (const mode of [[], ["--json"]]) {
      const nonObjectRun = spawnSync(
        process.execPath,
        [cli, "--receipt", nonObjectReceipt, "--context", contextPath, ...mode],
        { cwd: base, encoding: "utf8" },
      )
      assert.equal(nonObjectRun.status, 1, nonObjectRun.stderr)
      assert.match(nonObjectRun.stdout, /malformed-receipt/)
    }

    const broken = join(base, "broken.json")
    writeFileSync(broken, "{ not json")
    const brokenRun = spawnSync(process.execPath, [cli, "--receipt", broken, "--context", contextPath], {
      cwd: base,
      encoding: "utf8",
    })
    assert.equal(brokenRun.status, 2)
    const missing = spawnSync(process.execPath, [cli], { cwd: base, encoding: "utf8" })
    assert.equal(missing.status, 2)
    const help = spawnSync(process.execPath, [cli, "--help"], { cwd: base, encoding: "utf8" })
    assert.equal(help.status, 0)
    assert.match(help.stdout, /Usage:/)

    const source = readFileSync(cli, "utf8")
    assert.doesNotMatch(source, /writeFile|appendFile|node:http|node:https|\bfetch\s*\(|--model|shell\s*:\s*true/)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})
