import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  EXCEPTIONS,
  projectImplementationContract,
  PRODUCER,
  renderImplementationContract,
  SCHEMA_VERSION,
  stampContractSha,
  validateImplementationPrompt,
} from "./implementation-contract.mjs"

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, "..", "..")
const cli = join(repo, "scripts", "implementation-contract.mjs")
const fixture = JSON.parse(readFileSync(new URL("./fixtures/implementation-contracts.json", import.meta.url), "utf8"))
const cases = new Map(fixture.cases.map((item) => [item.name, item]))
const clone = (value) => JSON.parse(JSON.stringify(value))

function validate(item, overrides = {}) {
  return projectImplementationContract({
    specText: item.specText,
    specPath: "docs/specs/SPEC-9100-demo.md",
    promptText: item.promptText,
    promptPath: "docs/prompts/SPEC-9100-demo.prompt.md",
    snapshot: item.snapshot,
    exceptions: item.exceptions,
    ...overrides,
  })
}

test("the frozen contract fixtures cover valid, invalid and exception branches", () => {
  assert.equal(fixture.schema_version, "1.0.0")
  assert.equal(fixture.cases.length, 15)
  assert.equal(SCHEMA_VERSION, "1.0.0")
  assert.equal(PRODUCER.name, "implementation-contract")
  assert.deepEqual([...EXCEPTIONS], ["documentation_only", "spike", "legacy_characterization", "behavioral_refactor"])
  for (const item of fixture.cases) {
    const result = validate(item)
    const codes = result.findings.map((finding) => finding.code)
    const ok = !result.findings.some((finding) => finding.level === "error")
    assert.equal(ok, item.expected.ok, `${item.name}: ok (${codes.join(",")})`)
    for (const code of item.expected.codes) assert.ok(codes.includes(code), `${item.name}: expected ${code}, got ${codes.join(",")}`)
    assert.equal(result.contract.semantic_equivalence, "unknown", item.name)
  }
})

test("a valid contract binds spec/prompt/contract digests, REASONS items and exact scope", () => {
  const item = cases.get("valid")
  const input = clone(item)
  const result = validate(item)
  assert.equal(result.ok, true)
  assert.deepEqual(result.findings, [])
  const { contract } = result
  assert.equal(contract.spec.id, "SPEC-9100")
  assert.match(contract.spec.digest, /^sha256:[a-f0-9]{64}$/)
  assert.match(contract.contract_sha, /^[a-f0-9]{64}$/)
  assert.match(contract.prompt.body_digest, /^sha256:[a-f0-9]{64}$/)
  assert.deepEqual(contract.read_dependencies, ["src/shared.mjs"])
  assert.deepEqual(contract.write_targets, ["src/feature.mjs", "tests/feature.test.mjs"])
  assert.deepEqual(contract.obligations.map((obligation) => [obligation.id, obligation.modality]), [
    ["OB-1", "MUST"],
    ["OB-2", "MUST NOT"],
    ["OB-3", "SHOULD"],
  ])
  assert.deepEqual(contract.criteria.map((criterion) => criterion.id), ["AC-1", "AC-2", "AC-3"])
  assert.equal(contract.items.find((entry) => entry.type === "constraint" && entry.obligations.includes("OB-3")).classification, "suggested")
  assert.equal(contract.items.find((entry) => entry.type === "constraint" && entry.obligations.includes("OB-1")).classification, "required")
  assert.equal(validateImplementationPrompt, projectImplementationContract)
  assert.deepEqual(item, input, "validation must not mutate inputs")
})

test("valid paraphrase and authorized alternative pass, while semantic equivalence stays unknown", () => {
  for (const name of ["valid-paraphrase", "authorized-alternative"]) {
    const result = validate(cases.get(name))
    assert.equal(result.ok, true, name)
    assert.equal(result.contract.semantic_equivalence, "unknown", name)
  }
})

test("documentation-only exception waives missing AC verification only with human authority", () => {
  const ok = validate(cases.get("docs-only-exception"))
  assert.equal(ok.ok, true)
  assert.ok(ok.findings.some((finding) => finding.code === "exception-applied" && finding.level === "info"))
  assert.deepEqual(ok.contract.exceptions.map((item) => item.kind), ["documentation_only"])
  const unauthorized = validate(cases.get("unauthorized-exception"))
  assert.equal(unauthorized.ok, false)
  assert.ok(unauthorized.findings.some((finding) => finding.code === "unauthorized-exception"))
})

test("stampContractSha inserts and replaces contract_sha without changing the contract digest", () => {
  const item = cases.get("missing-contract-sha")
  const stamped = stampContractSha(item.promptText, {
    specText: item.specText,
    snapshot: item.snapshot,
    exceptions: item.exceptions,
  })
  assert.match(stamped, /^contract_sha: [a-f0-9]{64}$/m)
  const result = validate({ ...item, promptText: stamped })
  assert.equal(result.ok, true)
  assert.equal(result.contract.contract_sha, /^contract_sha: ([a-f0-9]{64})$/m.exec(stamped)[1])
  const restamped = stampContractSha(stamped, {
    specText: item.specText,
    snapshot: item.snapshot,
    exceptions: item.exceptions,
  })
  assert.equal(restamped, stamped)
  const changed = stampContractSha(
    stamped.replace("MUST preserve the existing output", "MUST preserve every existing output"),
    { specText: item.specText, snapshot: item.snapshot, exceptions: item.exceptions },
  )
  assert.notEqual(changed, stamped)
  assert.throws(() => stampContractSha("no frontmatter", { specText: item.specText }), /frontmatter/)
})

test("the renderer is deterministic and rejects unversioned input", () => {
  const result = validate(cases.get("valid"))
  assert.equal(renderImplementationContract(result), renderImplementationContract(result))
  assert.match(renderImplementationContract(result), /semantic_equivalence: unknown/)
  assert.throws(() => renderImplementationContract({}), /versioned contract/)
})

test("the CLI validates and stamps read-only with 0/1/2 exits", () => {
  const item = cases.get("valid")
  const base = mkdtempSync(join(tmpdir(), "implementation-contract-"))
  try {
    mkdirSync(join(base, "src"), { recursive: true })
    writeFileSync(join(base, "src/shared.mjs"), "export const shared = true\n")
    const specPath = join(base, "spec.md")
    const promptPath = join(base, "prompt.md")
    writeFileSync(specPath, item.specText)
    writeFileSync(promptPath, item.promptText)
    const before = readFileSync(promptPath, "utf8")
    const okRun = spawnSync(process.execPath, [cli, "--spec", specPath, "--prompt", promptPath, "--root", base, "--json"], {
      cwd: base,
      encoding: "utf8",
    })
    assert.equal(okRun.status, 0, okRun.stderr)
    assert.equal(JSON.parse(okRun.stdout).ok, true)

    const invalid = item.promptText.split("\n").filter((line) => !line.includes("[OB-2]")).join("\n")
    const invalidPath = join(base, "invalid.md")
    writeFileSync(invalidPath, invalid)
    const badRun = spawnSync(process.execPath, [cli, "--spec", specPath, "--prompt", invalidPath, "--root", base], {
      cwd: base,
      encoding: "utf8",
    })
    assert.equal(badRun.status, 1)
    assert.match(badRun.stdout, /missing-obligation/)

    const unstamped = item.promptText.split("\n").filter((line) => !line.startsWith("contract_sha:")).join("\n")
    const unstampedPath = join(base, "unstamped.md")
    writeFileSync(unstampedPath, unstamped)
    const stampRun = spawnSync(process.execPath, [cli, "--spec", specPath, "--prompt", unstampedPath, "--root", base, "--stamp"], {
      cwd: base,
      encoding: "utf8",
    })
    assert.equal(stampRun.status, 0, stampRun.stderr)
    assert.match(stampRun.stdout, /^contract_sha: [a-f0-9]{64}$/m)
    assert.equal(readFileSync(unstampedPath, "utf8"), unstamped)
    assert.equal(readFileSync(promptPath, "utf8"), before)

    const missing = spawnSync(process.execPath, [cli], { cwd: base, encoding: "utf8" })
    assert.equal(missing.status, 2)
    const source = readFileSync(cli, "utf8")
    assert.doesNotMatch(source, /writeFile|node:http|node:https|\bfetch\s*\(|--model|shell\s*:\s*true/)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})
