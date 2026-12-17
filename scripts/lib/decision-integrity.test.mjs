import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  nextAdrNumber,
  parseAdrStatus,
  parseGlossary,
  planAdrRecording,
  renderAdr,
  renderIndexRow,
  SCHEMA_VERSION,
  setAdrStatus,
  validateDecisionRecord,
  validateGlossaryDocument,
  validateGlossaryTerm,
} from "./decision-integrity.mjs"
import { recordAdr } from "../adr-transaction.mjs"

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, "..", "..")
const cli = join(repo, "scripts", "adr-transaction.mjs")
const fixture = JSON.parse(readFileSync(new URL("./fixtures/decision-integrity.json", import.meta.url), "utf8"))
const clone = (value) => JSON.parse(JSON.stringify(value))

const acceptedInput = () => ({
  title: "Persist a frontier only when needed",
  status: "accepted",
  context: "Discovery sessions may have consequential unresolved decisions or need resume.",
  decision: "Persist a DecisionFrontier only when a session has consequential unresolved decisions or needs to be resumed.",
  tradeoff: "Short sessions rely on conversation context; follow-up may need to reconstruct context.",
  alternatives: [{ option: "Persist one for every conversation", reason: "not needed for short resolved sessions" }],
  authority: "human",
  approved_by: "project owner",
  source: "docs/analysis/discovery/sessions/peritia-decision-frontier.json turn 2 yes",
})

const baseFiles = () => ({
  "README.md":
    "# Decisions\n\n| ADR | Status | Decision |\n| --- | --- | --- |\n| [ADR-0004](ADR-0004-bootstrap.md) | Accepted | Bootstrap observation boundary |\n| [ADR-0005](ADR-0005-contracts.md) | Accepted | Contracts are projections |\n",
  "ADR-0004-bootstrap.md":
    "# ADR-0004: Bootstrap observation boundary\n\n- **Status:** Accepted\n- **Date:** 2026-12-15\n\n## Context\n\nOld context stays.\n\n## Decision\n\nOld decision stays.\n",
  "ADR-0005-contracts.md":
    "# ADR-0005: Contracts are projections\n\n- **Status:** Accepted\n- **Date:** 2026-12-15\n\n## Context\n\nOther decision.\n",
})

test("the frozen decision and glossary fixtures cover valid and rejected branches", () => {
  assert.equal(fixture.schema_version, "1.0.0")
  assert.equal(SCHEMA_VERSION, "1.0.0")
  assert.equal(fixture.decision_cases.length, 20)
  assert.equal(fixture.glossary_term_cases.length, 9)
  assert.equal(fixture.glossary_document_cases.length, 7)
  for (const item of fixture.decision_cases) {
    const before = clone(item.input)
    const result = validateDecisionRecord(item.input, { date: "2026-12-16" })
    const codes = result.findings.map((finding) => finding.code)
    assert.equal(result.ok, item.expected.ok, `${item.name}: ${codes.join(",")}`)
    for (const code of item.expected.codes) assert.ok(codes.includes(code), `${item.name}: ${code}`)
    assert.deepEqual(item.input, before, `${item.name}: no mutation`)
  }
  for (const item of fixture.glossary_term_cases) {
    const before = clone(item.input)
    const result = validateGlossaryTerm(item.input)
    const codes = result.findings.map((finding) => finding.code)
    assert.equal(result.ok, item.expected.ok, `${item.name}: ${codes.join(",")}`)
    for (const code of item.expected.codes) assert.ok(codes.includes(code), `${item.name}: ${code}`)
    assert.deepEqual(item.input, before, `${item.name}: no mutation`)
  }
  for (const item of fixture.glossary_document_cases) {
    const result = validateGlossaryDocument(item.markdown)
    const codes = result.findings.map((finding) => finding.code)
    assert.equal(result.ok, item.expected.ok, `${item.name}: ${codes.join(",")}`)
    for (const code of item.expected.codes) assert.ok(codes.includes(code), `${item.name}: ${code}`)
  }
})

test("ADR helpers read status, number and preserve body when superseding", () => {
  const files = baseFiles()
  assert.equal(nextAdrNumber(files), 6)
  assert.equal(parseAdrStatus(files["ADR-0004-bootstrap.md"]).status, "accepted")
  const updated = setAdrStatus(files["ADR-0004-bootstrap.md"], "superseded by ADR-0006")
  assert.match(updated, /- \*\*Status:\*\* superseded by ADR-0006/)
  assert.deepEqual(parseAdrStatus(updated), {
    status: "superseded",
    raw: "superseded by ADR-0006",
    superseded_by: "ADR-0006",
  })
  assert.equal(
    updated.split("\n").filter((line) => !/\*\*Status/.test(line)).join("\n"),
    files["ADR-0004-bootstrap.md"].split("\n").filter((line) => !/\*\*Status/.test(line)).join("\n"),
  )
  assert.match(renderIndexRow({ existingIndex: files["README.md"], number: 6, fileName: "ADR-0006-x.md", input: acceptedInput() }), /^\| \[ADR-0006\]\(ADR-0006-x\.md\) \| Accepted \|/)
  assert.match(renderAdr({ number: 6, input: validateDecisionRecord(acceptedInput(), { date: "2026-12-16" }).record, date: "2026-12-16" }), /# ADR-0006: Persist a frontier only when needed/)
})

test("planAdrRecording plans new ADR, explicit supersession and append-only index", () => {
  const files = baseFiles()
  const before = clone(files)
  const created = planAdrRecording({ files, input: acceptedInput(), date: "2026-12-16" })
  assert.equal(created.ok, true, created.findings.map((f) => f.code).join(","))
  assert.equal(created.plan.id, "ADR-0006")
  assert.equal(created.plan.fileName, "ADR-0006-persist-a-frontier-only-when-needed.md")
  assert.deepEqual(created.plan.writes.map((w) => [w.kind, w.path]), [
    ["create", created.plan.fileName],
    ["append-index", "README.md"],
  ])
  const newAdr = created.plan.writes[0].content
  assert.match(newAdr, /- \*\*Status:\*\* Accepted/)
  assert.match(newAdr, /- \*\*Authority:\*\* human — project owner/)
  assert.match(newAdr, /- \*\*Source:\*\* docs\/analysis\/discovery/)
  assert.match(newAdr, /## Alternatives considered/)
  const index = created.plan.writes[1].content
  assert.ok(index.startsWith(files["README.md"]), "existing index rows/order preserved")
  assert.match(index, /\| \[ADR-0006\]\(ADR-0006-persist-a-frontier-only-when-needed\.md\) \| Accepted \|/)
  assert.deepEqual(files, before, "planning must not mutate files")

  const superseded = planAdrRecording({
    files,
    input: { ...acceptedInput(), supersedes: "ADR-0004" },
    date: "2026-12-16",
  })
  assert.equal(superseded.ok, true, superseded.findings.map((f) => f.code).join(","))
  assert.deepEqual(superseded.plan.writes.map((w) => w.kind), ["create", "update-status", "append-index"])
  const old = superseded.plan.writes[1]
  assert.equal(old.path, "ADR-0004-bootstrap.md")
  assert.match(old.content, /- \*\*Status:\*\* superseded by ADR-0006/)
  assert.ok(old.content.includes("Old context stays."))
  assert.ok(old.content.includes("Old decision stays."))
  assert.ok(superseded.plan.writes[2].content.includes(files["README.md"]))
})

test("planAdrRecording rejects invalid, missing, duplicate, already-superseded and malformed cases", () => {
  const files = baseFiles()
  const cases = [
    ["invalid decision", { ...acceptedInput(), status: "candidate" }, {}, "candidate-not-decision"],
    ["missing supersedes", acceptedInput(), { supersedes: "ADR-0009" }, "missing-supersedes-target"],
    ["invalid supersedes", acceptedInput(), { supersedes: "ADR-1" }, "invalid-supersedes"],
  ]
  for (const [name, input, extra, code] of cases) {
    const result = planAdrRecording({ files, input: { ...input, ...extra }, date: "2026-12-16" })
    assert.equal(result.ok, false, name)
    assert.ok(result.findings.some((f) => f.code === code), `${name}: ${result.findings.map((f) => f.code).join(",")}`)
  }
  const duplicateFiles = { ...files, "ADR-0004-other.md": files["ADR-0004-bootstrap.md"] }
  assert.ok(
    planAdrRecording({ files: duplicateFiles, input: { ...acceptedInput(), supersedes: "ADR-0004" }, date: "2026-12-16" }).findings.some(
      (f) => f.code === "duplicate-supersedes-target",
    ),
  )
  const already = {
    ...files,
    "ADR-0004-bootstrap.md": setAdrStatus(files["ADR-0004-bootstrap.md"], "superseded by ADR-0005"),
  }
  assert.ok(
    planAdrRecording({ files: already, input: { ...acceptedInput(), supersedes: "ADR-0004" }, date: "2026-12-16" }).findings.some(
      (f) => f.code === "already-superseded",
    ),
  )
  assert.ok(
    planAdrRecording({ files: { ...files, "README.md": "# Decisions\n" }, input: acceptedInput(), date: "2026-12-16" }).findings.some(
      (f) => f.code === "unappendable-index",
    ),
  )
  const noIndex = { ...files }
  delete noIndex["README.md"]
  assert.ok(planAdrRecording({ files: noIndex, input: acceptedInput(), date: "2026-12-16" }).findings.some((f) => f.code === "missing-index"))
  assert.ok(planAdrRecording({ files, input: acceptedInput(), date: "16/12/2026" }).findings.some((f) => f.code === "invalid-date"))
})

function tempDecisions() {
  const dir = mkdtempSync(join(tmpdir(), "adr-transaction-"))
  for (const [name, content] of Object.entries(baseFiles())) writeFileSync(join(dir, name), content)
  return dir
}

test("recordAdr dry-run is read-only and apply writes new ADR then status then index", () => {
  const dir = tempDecisions()
  try {
    const before = Object.fromEntries(readdirSync(dir).map((name) => [name, readFileSync(join(dir, name), "utf8")]))
    const dry = recordAdr({ decisionsDir: dir, input: acceptedInput(), date: "2026-12-16" })
    assert.equal(dry.ok, true)
    assert.equal(dry.applied, false)
    assert.deepEqual(
      Object.fromEntries(readdirSync(dir).map((name) => [name, readFileSync(join(dir, name), "utf8")])),
      before,
    )
    const applied = recordAdr({
      decisionsDir: dir,
      input: { ...acceptedInput(), supersedes: "ADR-0004" },
      date: "2026-12-16",
      apply: true,
    })
    assert.equal(applied.ok, true, applied.findings.map((f) => f.code).join(","))
    assert.equal(applied.applied, true)
    assert.equal(applied.rolled_back, false)
    const createdFile = join(dir, applied.plan.fileName)
    assert.match(readFileSync(createdFile, "utf8"), /# ADR-0006: Persist a frontier only when needed/)
    const old = readFileSync(join(dir, "ADR-0004-bootstrap.md"), "utf8")
    assert.match(old, /- \*\*Status:\*\* superseded by ADR-0006/)
    assert.ok(old.includes("Old context stays."))
    const index = readFileSync(join(dir, "README.md"), "utf8")
    assert.ok(index.startsWith(before["README.md"]))
    assert.match(index, /ADR-0006/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test("recordAdr rolls back all earlier writes when a later write fails", () => {
  for (const failOn of ["ADR-0004-bootstrap.md", "README.md"]) {
    const dir = tempDecisions()
    try {
      const before = Object.fromEntries(readdirSync(dir).map((name) => [name, readFileSync(join(dir, name), "utf8")]))
      const fs = {
        writeFileSync(path, content, encoding) {
          if (String(path).endsWith(failOn)) throw new Error(`forced failure on ${failOn}`)
          writeFileSync(path, content, encoding)
        },
      }
      const result = recordAdr({
        decisionsDir: dir,
        input: { ...acceptedInput(), supersedes: "ADR-0004" },
        date: "2026-12-16",
        apply: true,
        fs,
      })
      assert.equal(result.ok, false)
      assert.equal(result.applied, false)
      assert.equal(result.rolled_back, true)
      assert.ok(result.findings.some((f) => f.code === "apply-failed"))
      const after = Object.fromEntries(readdirSync(dir).map((name) => [name, readFileSync(join(dir, name), "utf8")]))
      assert.deepEqual(after, before, `rollback restored state after failing ${failOn}`)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }
  const dir = tempDecisions()
  try {
    const fs = {
      writeFileSync(path, content, encoding) {
        if (String(path).endsWith("README.md")) throw new Error("forced index failure")
        writeFileSync(path, content, encoding)
      },
      unlinkSync() {
        throw new Error("forced unlink failure")
      },
    }
    const result = recordAdr({
      decisionsDir: dir,
      input: { ...acceptedInput(), supersedes: "ADR-0004" },
      date: "2026-12-16",
      apply: true,
      fs,
    })
    assert.equal(result.ok, false)
    assert.equal(result.rolled_back, false)
    assert.ok(result.findings.some((f) => f.code === "apply-failed"))
    assert.ok(result.findings.some((f) => f.code === "rollback-failed"))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test("the ADR CLI is dry-run by default with 0/1/2 exits and no model/network", () => {
  const dir = tempDecisions()
  const scratch = mkdtempSync(join(tmpdir(), "adr-cli-"))
  try {
    const inputPath = join(scratch, "decision.json")
    writeFileSync(inputPath, JSON.stringify(acceptedInput(), null, 2))
    const before = readdirSync(dir).sort()
    const dry = spawnSync(process.execPath, [cli, "--decisions-dir", dir, "--input", inputPath, "--date", "2026-12-16", "--json"], {
      cwd: scratch,
      encoding: "utf8",
    })
    assert.equal(dry.status, 0, dry.stderr)
    assert.equal(JSON.parse(dry.stdout).applied, false)
    assert.deepEqual(readdirSync(dir).sort(), before)
    const help = spawnSync(process.execPath, [cli, "--help"], { cwd: scratch, encoding: "utf8" })
    assert.equal(help.status, 0)
    assert.match(help.stdout, /Usage:/)

    const applied = spawnSync(
      process.execPath,
      [cli, "--decisions-dir", dir, "--input", inputPath, "--date", "2026-12-16", "--apply"],
      { cwd: scratch, encoding: "utf8" },
    )
    assert.equal(applied.status, 0, applied.stderr)
    assert.match(applied.stdout, /APPLIED/)
    assert.ok(readdirSync(dir).some((name) => name.startsWith("ADR-0006-")))

    const badInput = join(scratch, "bad.json")
    writeFileSync(badInput, JSON.stringify({ ...acceptedInput(), status: "candidate" }))
    const badDir = tempDecisions()
    try {
      const bad = spawnSync(process.execPath, [cli, "--decisions-dir", badDir, "--input", badInput, "--date", "2026-12-16"], {
        cwd: scratch,
        encoding: "utf8",
      })
      assert.equal(bad.status, 1)
      assert.match(bad.stdout, /candidate-not-decision/)
    } finally {
      rmSync(badDir, { recursive: true, force: true })
    }
    const broken = join(scratch, "broken.json")
    writeFileSync(broken, "{ not json")
    const malformed = spawnSync(process.execPath, [cli, "--decisions-dir", dir, "--input", broken], { cwd: scratch, encoding: "utf8" })
    assert.equal(malformed.status, 2)
    const missing = spawnSync(process.execPath, [cli], { cwd: scratch, encoding: "utf8" })
    assert.equal(missing.status, 2)

    const source = readFileSync(cli, "utf8")
    assert.doesNotMatch(source, /node:http|node:https|\bfetch\s*\(|--model/)
    const libSource = readFileSync(new URL("./decision-integrity.mjs", import.meta.url), "utf8")
    assert.doesNotMatch(libSource, /node:fs|writeFile|node:http|node:https|\bfetch\s*\(|Date\.now/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
    rmSync(scratch, { recursive: true, force: true })
  }
})

test("the accepted repository glossary and ADRs satisfy the structural validators", () => {
  const glossary = readFileSync(join(repo, "docs", "glossary.md"), "utf8")
  const parsed = parseGlossary(glossary)
  assert.equal(parsed.length, 53)
  const report = validateGlossaryDocument(glossary)
  assert.equal(report.ok, true, report.findings.map((f) => `${f.code} ${f.path}`).join("\n"))
  assert.equal(report.findings.length, 0)
  const adr = readFileSync(join(repo, "docs", "decisions", "ADR-0005-spec-contracts-are-provenance-bound-projections.md"), "utf8")
  assert.equal(parseAdrStatus(adr).status, "accepted")
  const dogfood = readFileSync(join(repo, "docs", "decisions", "ADR-0006-decision-frontier-persistence.md"), "utf8")
  assert.equal(parseAdrStatus(dogfood).status, "accepted")
  assert.match(dogfood, /DecisionFrontier only when a session contains consequential unresolved decisions/)
  const index = readFileSync(join(repo, "docs", "decisions", "README.md"), "utf8")
  assert.match(index, /\[ADR-0006\]\(ADR-0006-decision-frontier-persistence\.md\) \| Accepted \|/)
  assert.match(index, /\[ADR-0001\]\(ADR-0001-peritia-identity\.md\) \| Accepted \|/)
})
