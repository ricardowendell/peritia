import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  MODES,
  OUTCOMES,
  PRODUCER,
  SCHEMA_VERSION,
  canonical,
  renderExperimentContract,
  sha256Digest,
  validateExperimentContract,
} from "../../src/capabilities/exploration/experiment-contract.ts"

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, "..", "..")
const cli = join(repo, "scripts", "experiment-contract.mjs")
const moduleFile = join(repo, "src", "capabilities", "exploration", "experiment-contract.ts")
const fixture = JSON.parse(readFileSync(new URL("./fixtures/experiment-contract.json", import.meta.url), "utf8"))
const cases = new Map(fixture.cases.map((item) => [item.name, item]))
const clone = (value) => JSON.parse(JSON.stringify(value))
const errorFindings = (result) => result.findings.filter((finding) => finding.severity === "error")
const codesOf = (result) => result.findings.map((finding) => finding.code)

function validate(contract) {
  return validateExperimentContract(contract)
}

test("the frozen fixtures cover every required positive and negative experiment case", () => {
  assert.equal(fixture.schema_version, "1.0.0")
  assert.equal(fixture.cases.length, 13)
  assert.equal(SCHEMA_VERSION, "1.0.0")
  assert.equal(PRODUCER.name, "experiment-contract")
  assert.deepEqual([...OUTCOMES], ["supported", "rejected", "inconclusive", "invalid"])
  assert.deepEqual([...MODES], ["confirmatory", "exploratory", "lightweight"])
  const names = fixture.cases.map((item) => item.name)
  for (const required of [
    "valid-supported",
    "valid-rejected",
    "valid-inconclusive",
    "valid-invalid",
    "valid-lightweight",
    "malformed",
    "stale",
    "changed-oracle",
    "unequal-inputs",
    "post-hoc-threshold",
    "missing-run",
    "aborted-run",
    "fabricated",
  ]) {
    assert.ok(names.includes(required), `missing fixture ${required}`)
  }
})

test("every fixture matches its expected structural outcome and never claims scientific validity", () => {
  for (const item of fixture.cases) {
    const input = clone(item.contract)
    const result = validate(item.contract)
    const codes = codesOf(result)
    assert.equal(result.ok, item.expected.ok, `${item.name}: ok (${codes.join(",")})`)
    assert.equal(result.outcome, item.expected.outcome, `${item.name}: outcome`)
    assert.equal(result.scientific_validity, "not_assessed", item.name)
    assert.match(result.computed.criteria_digest, /^sha256:[a-f0-9]{64}$/, item.name)
    for (const code of item.expected.codes) {
      assert.ok(codes.includes(code), `${item.name}: expected ${code}, got ${codes.join(",")}`)
    }
    if (item.expected.ok) {
      assert.deepEqual(errorFindings(result), [], `${item.name}: blocking findings ${codes.join(",")}`)
    } else {
      assert.ok(errorFindings(result).length > 0, `${item.name}: expected blocking findings`)
    }
    assert.deepEqual(item.contract, input, `${item.name}: validation must not mutate the input`)
  }
})

test("valid supported and rejected fixtures bind computed freeze digests and record unknowns honestly", () => {
  for (const name of ["valid-supported", "valid-rejected"]) {
    const item = cases.get(name)
    const result = validate(item.contract)
    assert.equal(result.ok, true, name)
    assert.deepEqual(result.findings, [], name)
    const { contract } = item
    assert.equal(result.computed.criteria_digest, sha256Digest(contract.criteria), name)
    assert.equal(result.computed.oracle_digest, sha256Digest(contract.oracle), name)
    assert.equal(result.computed.inputs_digest, sha256Digest(contract.inputs), name)
    assert.equal(result.computed.criteria_digest, contract.freeze.criteria_digest, name)
    assert.equal(result.computed.oracle_digest, contract.freeze.oracle_digest, name)
    assert.equal(result.computed.inputs_digest, contract.freeze.inputs_digest, name)
    assert.equal(result.mode, "confirmatory", name)
    assert.deepEqual(result.judgment_required, contract.outcome.judgment_required, name)
    assert.deepEqual(result.unknown, contract.outcome.unknown, name)
    assert.equal(result.summary.runs, 2, name)
    assert.equal(result.summary.completed_runs, 2, name)
  }
})

test("valid inconclusive and invalid fixtures keep unknown and aborted runs out of pass", () => {
  const inconclusive = validate(cases.get("valid-inconclusive").contract)
  assert.equal(inconclusive.ok, true)
  assert.equal(inconclusive.outcome, "inconclusive")
  assert.ok(inconclusive.unknown.includes("candidate p95 latency"))
  assert.ok(errorFindings(inconclusive).length === 0)

  const invalid = validate(cases.get("valid-invalid").contract)
  assert.equal(invalid.ok, true)
  assert.equal(invalid.outcome, "invalid")
  const aborted = invalid.findings.find((finding) => finding.code === "aborted-run")
  assert.ok(aborted, "aborted run is still reported")
  assert.equal(aborted.severity, "info")
  assert.equal(invalid.summary.completed_runs, 1)
})

test("lightweight observation is allowed without mandatory freezing or an oracle", () => {
  const result = validate(cases.get("valid-lightweight").contract)
  assert.equal(result.ok, true)
  assert.equal(result.mode, "lightweight")
  assert.equal(result.outcome, "inconclusive")
  assert.equal(result.computed.oracle_digest, null)
  assert.ok(!codesOf(result).includes("missing-freeze"))
  assert.ok(!codesOf(result).includes("stale-freeze"))
})

test("negative fixtures flag malformed, stale, changed oracle, unequal inputs, post-hoc, missing, aborted and fabricated evidence", () => {
  const expected = {
    malformed: "malformed-contract",
    stale: "stale-freeze",
    "changed-oracle": "oracle-changed",
    "unequal-inputs": "unequal-inputs",
    "post-hoc-threshold": "post-hoc-threshold",
    "missing-run": "missing-run",
    "aborted-run": "aborted-run",
    fabricated: "fabricated-evidence",
  }
  for (const [name, code] of Object.entries(expected)) {
    const result = validate(cases.get(name).contract)
    assert.equal(result.ok, false, name)
    assert.ok(errorFindings(result).some((finding) => finding.code === code), `${name}: ${code} (${codesOf(result).join(",")})`)
  }
})

test("additional structural mutations are detected without overclaiming", () => {
  const base = clone(cases.get("valid-supported").contract)

  const unfalsifiable = clone(base)
  unfalsifiable.hypothesis.falsifiable = false
  assert.ok(codesOf(validate(unfalsifiable)).includes("hypothesis-not-falsifiable"))

  const noBaseline = clone(base)
  noBaseline.arms = noBaseline.arms.filter((arm) => arm.role !== "baseline")
  assert.ok(codesOf(validate(noBaseline)).includes("missing-baseline"))
  assert.ok(codesOf(validate(noBaseline)).includes("unknown-arm"))

  const duplicateArm = clone(base)
  duplicateArm.arms[1].id = "baseline"
  assert.ok(codesOf(validate(duplicateArm)).includes("duplicate-id"))

  const unequalControls = clone(base)
  unequalControls.arms[1].controls = ["same-host"]
  assert.ok(codesOf(validate(unequalControls)).includes("unequal-controls"))

  const declared = clone(base)
  declared.arms[1].inputs = ["corpus-v2"]
  declared.declared_differences = [
    { field: "inputs", arms: ["baseline", "candidate"], reason: "candidate needs the v2 fixture by design" },
  ]
  const declaredResult = validate(declared)
  assert.equal(declaredResult.ok, true, codesOf(declaredResult).join(","))
  assert.ok(codesOf(declaredResult).includes("declared-difference"))

  const postHocOracle = clone(base)
  postHocOracle.oracle.predeclared = false
  assert.ok(codesOf(validate(postHocOracle)).includes("post-hoc-oracle"))

  const unknownPass = clone(base)
  unknownPass.runs[1].observations[0].value = null
  const unknownResult = validate(unknownPass)
  assert.equal(unknownResult.ok, false)
  assert.ok(codesOf(unknownResult).includes("unknown-not-pass"))

  const promote = clone(base)
  promote.disposition = { decision: "promote", rationale: "ship it", authority: null }
  assert.ok(codesOf(validate(promote)).includes("missing-authority"))

  const invalidNoReason = clone(base)
  invalidNoReason.outcome.classification = "invalid"
  delete invalidNoReason.outcome.invalid_reason
  assert.ok(codesOf(validate(invalidNoReason)).includes("missing-invalid-reason"))

  const unknownField = clone(base)
  unknownField.extra = true
  assert.ok(codesOf(validate(unknownField)).includes("unknown-field"))

  const nonObject = validate("not a contract")
  assert.equal(nonObject.ok, false)
  assert.equal(nonObject.scientific_validity, "not_assessed")
  assert.ok(codesOf(nonObject).includes("malformed-contract"))
})

test("canonical digests are deterministic over caller data and independent of key order", () => {
  assert.equal(canonical({ b: 1, a: [true, null, "x"] }), '{"a":[true,null,"x"],"b":1}')
  assert.equal(sha256Digest({ b: 1, a: 2 }), sha256Digest({ a: 2, b: 1 }))
  assert.match(sha256Digest({ a: 2 }), /^sha256:[a-f0-9]{64}$/)
})

test("the renderer is deterministic, prints computed digests and rejects unversioned input", () => {
  const result = validate(cases.get("valid-supported").contract)
  const text = renderExperimentContract(result)
  assert.equal(text, renderExperimentContract(result))
  assert.match(text, /scientific_validity: not_assessed/)
  assert.match(text, /outcome: supported/)
  assert.match(text, /criteria_digest: sha256:[a-f0-9]{64}/)
  assert.match(text, /oracle_digest: sha256:[a-f0-9]{64}/)
  assert.match(text, /inputs_digest: sha256:[a-f0-9]{64}/)
  assert.throws(() => renderExperimentContract({}), /versioned experiment contract result/)
})

test("the pure module has no ambient effects or model/network imports", () => {
  const source = readFileSync(moduleFile, "utf8")
  assert.doesNotMatch(source, /node:fs|node:http|node:https|node:net|node:dgram|child_process|node:worker_threads|node:os/)
  assert.doesNotMatch(source, /\bfetch\s*\(|process\.|Date\.now|new Date\s*\(|Math\.random|\bopenai\b|--model/)
  const imports = [...source.matchAll(/(?:import|export)\s+(?:[^"']*?\s+from\s+)?["']([^"']+)["']/g)].map((match) => match[1])
  assert.deepEqual(imports, ["node:crypto"])
  assert.doesNotMatch(source, /\bimport\s*\(/)
})

test("the CLI is read-only, deterministic and exits 0/1/2 for valid, findings and usage errors", () => {
  const supported = cases.get("valid-supported").contract
  const stale = cases.get("stale").contract
  const base = mkdtempSync(join(tmpdir(), "experiment-contract-"))
  try {
    const supportedPath = join(base, "supported.json")
    const stalePath = join(base, "stale.json")
    const brokenPath = join(base, "broken.json")
    writeFileSync(supportedPath, JSON.stringify(supported, null, 2) + "\n")
    writeFileSync(stalePath, JSON.stringify(stale, null, 2) + "\n")
    writeFileSync(brokenPath, "{ not json\n")
    const before = readdirSync(base).sort()

    const jsonRun = spawnSync(process.execPath, [cli, supportedPath, "--json"], { cwd: base, encoding: "utf8" })
    assert.equal(jsonRun.status, 0, jsonRun.stderr)
    const jsonAgain = spawnSync(process.execPath, [cli, "--contract", supportedPath, "--json"], { cwd: base, encoding: "utf8" })
    assert.equal(jsonAgain.status, 0, jsonAgain.stderr)
    assert.equal(jsonRun.stdout, jsonAgain.stdout)
    const parsed = JSON.parse(jsonRun.stdout)
    assert.equal(parsed.ok, true)
    assert.equal(parsed.scientific_validity, "not_assessed")
    assert.equal(parsed.outcome, "supported")
    assert.match(parsed.computed.criteria_digest, /^sha256:[a-f0-9]{64}$/)

    const textRun = spawnSync(process.execPath, [cli, supportedPath], { cwd: base, encoding: "utf8" })
    assert.equal(textRun.status, 0, textRun.stderr)
    assert.match(textRun.stdout, /scientific_validity: not_assessed/)
    assert.match(textRun.stdout, /outcome: supported/)
    assert.match(textRun.stdout, /criteria_digest: sha256:[a-f0-9]{64}/)

    const findingRun = spawnSync(process.execPath, [cli, stalePath, "--json"], { cwd: base, encoding: "utf8" })
    assert.equal(findingRun.status, 1)
    assert.ok(JSON.parse(findingRun.stdout).findings.some((finding) => finding.code === "stale-freeze"))

    const textFindingRun = spawnSync(process.execPath, [cli, stalePath], { cwd: base, encoding: "utf8" })
    assert.equal(textFindingRun.status, 1)
    assert.match(textFindingRun.stdout, /stale-freeze/)

    const helpRun = spawnSync(process.execPath, [cli, "--help"], { cwd: base, encoding: "utf8" })
    assert.equal(helpRun.status, 0)
    assert.match(helpRun.stdout, /Usage:/)

    const noArgs = spawnSync(process.execPath, [cli], { cwd: base, encoding: "utf8" })
    assert.equal(noArgs.status, 2)

    const unknownOption = spawnSync(process.execPath, [cli, supportedPath, "--nope"], { cwd: base, encoding: "utf8" })
    assert.equal(unknownOption.status, 2)

    const missing = spawnSync(process.execPath, [cli, join(base, "nope.json")], { cwd: base, encoding: "utf8" })
    assert.equal(missing.status, 2)

    const broken = spawnSync(process.execPath, [cli, brokenPath], { cwd: base, encoding: "utf8" })
    assert.equal(broken.status, 2)

    const runPath = join(base, "extra-run.json")
    writeFileSync(runPath, JSON.stringify({ id: "run-extra", arm: "missing-arm", status: "completed" }))
    const runInput = spawnSync(process.execPath, [cli, supportedPath, "--run", runPath, "--json"], { cwd: base, encoding: "utf8" })
    assert.equal(runInput.status, 1)
    assert.ok(JSON.parse(runInput.stdout).findings.some((finding) => finding.code === "unknown-arm"))

    assert.deepEqual(readdirSync(base).sort(), [...before, "extra-run.json"].sort())
    assert.equal(readFileSync(supportedPath, "utf8"), JSON.stringify(supported, null, 2) + "\n")

    const source = readFileSync(cli, "utf8")
    assert.doesNotMatch(
      source,
      /writeFile|appendFile|createWriteStream|renameSync|rmSync|unlink|mkdir|node:http|node:https|child_process|\bfetch\s*\(|--model|shell\s*:\s*true|spawnSync|execSync/,
    )
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})
