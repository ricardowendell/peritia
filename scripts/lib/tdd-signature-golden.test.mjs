// tdd-signature-golden.test.mjs — model-free frozen golden parity evidence for
// the SPEC-0153 strict TypeScript tdd-signature owner and its legacy wrapper.
//
// Every expected value in scripts/lib/fixtures/tdd-signature-golden.json was
// captured from the existing strict TypeScript owner at base 28047b1 using
// deterministic synthetic transcripts only. No model, network, host path,
// credential or temporary directory is recorded in the fixture; both the
// wrapper and the typed owner must reproduce every value byte for byte.

import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import * as wrapper from "./tdd-signature.mjs"
import * as typed from "../../src/capabilities/evidence/tdd-signature.ts"

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, "..", "..")
const fixturePath = join(here, "fixtures", "tdd-signature-golden.json")
const fixtureText = readFileSync(fixturePath, "utf8")
const fixture = JSON.parse(fixtureText)
const cliPath = join(repo, "scripts", "check-tdd-signature.mjs")

const FIXTURE_SHA256 = "164050e9e9b076a29ecdd4817ed9e2dc6ede452528c70b7bec26d0f35df89de3"
const CASE_COUNT = 12
const CLASSIFICATION_COUNT = 15
const PARSE_CASE_COUNT = 5
const CASE_NAMES = [
  "empty-transcript",
  "batch-pattern",
  "tdd-red-green",
  "piped-fail-output",
  "exit-marker-red",
  "green-piped-fail-zero",
  "raw-jsonl",
  "truncated-raw-frame",
  "malformed-fenced-lines",
  "classification-and-dedup",
  "pre-existing-red",
  "edit-newstring-fallback",
]
const SIGNATURE_VERSION_VALUE = "016465e7d7743734"
const VERSION_DOMAIN = "tdd-signature-v1:write-content+edit-additions+test-run-exit"
const EXPORT_NAMES = ["SIGNATURE_VERSION", "classifyPath", "parseEvents", "signature"]
const FROZEN_HASHES = {
  "src/capabilities/evidence/tdd-signature.ts":
    "4ca41fdd9ec26ba653137f83e8f2980d7f49b5a9ccec8ef6a10bab4cec956742",
  "scripts/lib/tdd-signature.mjs":
    "60f90878a9532de1f8d0d59c2c26f5f4340c9d4e591c7309d0307f9bc82c8997",
  "scripts/lib/tdd-signature.test.mjs":
    "aacc649b1e6b66505b0887ccc6d06adb7b21cb2f04b74249823f4339e4a4762a",
}

const sha256Hex = (value) => createHash("sha256").update(value).digest("hex")
const sha256File = (relativePath) => sha256Hex(readFileSync(join(repo, relativePath)))
const stripComments = (source) =>
  source
    .split("\n")
    .filter((line) => !/^\s*\/\//.test(line))
    .join("\n")
const caseByName = (name) => fixture.cases.find((entry) => entry.name === name)

function collectStrings(value, out = []) {
  if (typeof value === "string") {
    out.push(value)
  } else if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, out)
  } else if (value !== null && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      out.push(key)
      collectStrings(item, out)
    }
  }
  return out
}

function snapshotTree(dir) {
  const entries = []
  const walk = (current, prefix) => {
    for (const entry of readdirSync(current, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name
      const full = join(current, entry.name)
      if (entry.isDirectory()) {
        entries.push({ rel, type: "dir" })
        walk(full, rel)
      } else {
        entries.push({ rel, type: "file", text: readFileSync(full, "utf8") })
      }
    }
  }
  walk(dir, "")
  return entries
}

test("golden fixture is pinned, root-independent and free of secrets or absolute paths", () => {
  assert.equal(sha256Hex(Buffer.from(fixtureText, "utf8")), FIXTURE_SHA256)
  assert.equal(fixture.fixture, "tdd-signature-golden")
  assert.equal(fixture.fixture_version, 1)
  assert.equal(fixture.owner, "src/capabilities/evidence/tdd-signature.ts")
  assert.equal(fixture.wrapper, "scripts/lib/tdd-signature.mjs")
  assert.equal(fixture.signature_version, SIGNATURE_VERSION_VALUE)
  assert.equal(fixture.cases.length, CASE_COUNT)
  assert.equal(fixture.classification.length, CLASSIFICATION_COUNT)
  assert.equal(fixture.parse_cases.length, PARSE_CASE_COUNT)
  assert.deepEqual(fixture.cases.map((entry) => entry.name), CASE_NAMES)
  assert.equal(new Set(fixture.cases.map((entry) => entry.name)).size, CASE_COUNT)
  for (const entry of fixture.classification) {
    assert.ok(["other", "test", "source"].includes(entry.expected), entry.name)
  }

  const strings = collectStrings(fixture)
  const absolutePath = /^(?:\/|[A-Za-z]:[\\/]|\\\\)/
  const secretLike = new RegExp(
    ["api[_-]?key", "passw", "secret", "bearer", "ghp_", "sk-", "AKIA", "BEGIN [A-Z ]*PRIVATE KEY"].join("|"),
    "i",
  )
  for (const text of strings) {
    assert.equal(absolutePath.test(text), false, `absolute path-like value: ${text}`)
    assert.equal(text.includes(repo), false, `repository path leaked into fixture: ${text}`)
    assert.equal(secretLike.test(text), false, `secret-like value in fixture: ${text}`)
  }
  assert.equal(fixtureText.includes(repo), false)
  assert.equal(fixtureText.includes(process.cwd()), false)
})

test("observed SIGNATURE_VERSION derivation and wrapper contract match unchanged owner files", () => {
  const derived = sha256Hex(VERSION_DOMAIN).slice(0, 16)
  assert.equal(derived, SIGNATURE_VERSION_VALUE)
  assert.equal(wrapper.SIGNATURE_VERSION, SIGNATURE_VERSION_VALUE)
  assert.equal(typed.SIGNATURE_VERSION, SIGNATURE_VERSION_VALUE)
  assert.equal(fixture.signature_version, derived)
  assert.equal(
    fixture.signature_version_derivation,
    'sha256("' + VERSION_DOMAIN + '").slice(0, 16)',
  )
  assert.deepEqual(Object.keys(wrapper).sort(), [...EXPORT_NAMES].sort())
  assert.deepEqual(Object.keys(typed).sort(), [...EXPORT_NAMES].sort())
  for (const name of EXPORT_NAMES) {
    assert.equal(wrapper[name], typed[name], `${name} identity`)
  }

  for (const [relativePath, expected] of Object.entries(FROZEN_HASHES)) {
    assert.equal(sha256File(relativePath), expected, relativePath)
  }

  const wrapperSource = readFileSync(join(repo, "scripts/lib/tdd-signature.mjs"), "utf8")
  assert.equal(wrapperSource.split("\n").length - 1, 9)
  const code = stripComments(wrapperSource).trim()
  assert.match(
    code,
    /^export \{\n[\s\S]*\n\} from "\.\.\/\.\.\/src\/capabilities\/evidence\/tdd-signature\.ts"$/,
  )
  assert.doesNotMatch(code, /\b(?:import|function|class|const|let|var|async|await|new)\b/)
  assert.doesNotMatch(code, /[=`]|=>/)
  const reexported = [...code.matchAll(/^\s*([A-Za-z0-9_]+),?$/gm)].map((match) => match[1])
  assert.deepEqual(reexported, EXPORT_NAMES)
})

test("wrapper and typed owner reproduce every golden classification path", () => {
  const fixtureBefore = structuredClone(fixture)
  for (const entry of fixture.classification) {
    assert.equal(wrapper.classifyPath(entry.path), entry.expected, `wrapper ${entry.name}`)
    assert.equal(typed.classifyPath(entry.path), entry.expected, `typed ${entry.name}`)
    assert.equal(typed.classifyPath(entry.path), wrapper.classifyPath(entry.path), entry.name)
  }
  assert.deepEqual(fixture, fixtureBefore)
})

test("wrapper and typed owner reproduce every golden parseEvents case without mutation", () => {
  const fixtureBefore = structuredClone(fixture)
  for (const entry of fixture.parse_cases) {
    const input = entry.input
    const before = input
    const wrapperEvents = wrapper.parseEvents(input)
    const typedEvents = typed.parseEvents(input)
    assert.deepEqual(wrapperEvents, entry.expected_events, `wrapper ${entry.name}`)
    assert.deepEqual(typedEvents, entry.expected_events, `typed ${entry.name}`)
    assert.equal(JSON.stringify(wrapperEvents), JSON.stringify(entry.expected_events), entry.name)
    assert.equal(JSON.stringify(typedEvents), JSON.stringify(entry.expected_events), entry.name)
    assert.deepEqual(wrapper.parseEvents(input), wrapperEvents, `repeat ${entry.name}`)
    assert.equal(input, before, `input mutation ${entry.name}`)
  }
  assert.deepEqual(fixture, fixtureBefore)
})

test("wrapper and typed owner reproduce every golden signature with exact key order and no mutation", () => {
  const fixtureBefore = structuredClone(fixture)
  for (const entry of fixture.cases) {
    const before = entry.transcript
    const wrapperActual = wrapper.signature(entry.transcript)
    const typedActual = typed.signature(entry.transcript)
    assert.deepEqual(wrapperActual, entry.expected, `wrapper ${entry.name}`)
    assert.deepEqual(typedActual, entry.expected, `typed ${entry.name}`)
    assert.equal(JSON.stringify(wrapperActual), JSON.stringify(entry.expected), `wrapper order ${entry.name}`)
    assert.equal(JSON.stringify(typedActual), JSON.stringify(entry.expected), `typed order ${entry.name}`)
    assert.equal(JSON.stringify(wrapperActual), JSON.stringify(typedActual), `parity ${entry.name}`)
    assert.deepEqual(wrapper.signature(entry.transcript), wrapperActual, `wrapper repeat ${entry.name}`)
    assert.deepEqual(typed.signature(entry.transcript), typedActual, `typed repeat ${entry.name}`)
    assert.equal(entry.transcript, before, `transcript mutation ${entry.name}`)
  }
  assert.deepEqual(fixture, fixtureBefore)
})

test("golden cases pin ordering, truncation, malformed and classification edge behavior", () => {
  const empty = caseByName("empty-transcript").expected
  assert.deepEqual(Object.keys(empty), [
    "version",
    "events",
    "mutations",
    "testFirst",
    "redBeforeImplementation",
    "testFiles",
    "sourceFiles",
    "firstTestWrite",
    "firstSourceWrite",
    "added",
    "testRuns",
  ])
  assert.equal(empty.events, 0)
  assert.equal(empty.firstTestWrite, null)
  assert.equal(empty.firstSourceWrite, null)

  const piped = caseByName("piped-fail-output").expected
  assert.equal(piped.redBeforeImplementation, true)
  assert.deepEqual(piped.testRuns, [
    {
      index: 1,
      command: "node --test 2>&1 | tail -30",
      exit: 0,
      failed: true,
    },
  ])
  const exitMarker = caseByName("exit-marker-red").expected
  assert.equal(exitMarker.redBeforeImplementation, true)
  assert.equal(exitMarker.testRuns[0]?.failed, true)
  assert.equal(exitMarker.testRuns[0]?.exit, 0)
  assert.equal(caseByName("green-piped-fail-zero").expected.redBeforeImplementation, false)

  const truncated = caseByName("truncated-raw-frame").expected
  assert.equal(truncated.events, 1)
  assert.equal(truncated.mutations, 1)
  assert.deepEqual(truncated.testFiles, ["test/truncated.test.js"])
  assert.deepEqual(truncated.sourceFiles, [])
  assert.equal(truncated.testFirst, true)
  const malformed = caseByName("malformed-fenced-lines").expected
  assert.equal(malformed.events, 1)
  assert.equal(malformed.mutations, 1)
  assert.deepEqual(malformed.sourceFiles, ["src/malformed.js"])
  assert.deepEqual(malformed.added, { test: 0, source: 2 })

  const edges = caseByName("classification-and-dedup").expected
  assert.equal(edges.events, 9)
  assert.equal(edges.mutations, 9)
  assert.deepEqual(edges.testFiles, [
    "tests/alpha.test.js",
    "src/__tests__/beta.js",
    "spec/gamma.rb",
  ])
  assert.deepEqual(edges.sourceFiles, ["src/alpha.py", "lib/patched.PY", "src\\windows\\tool.ts"])
  assert.deepEqual(edges.added, { test: 10, source: 6 })
  assert.equal(edges.testFirst, true)
  assert.equal(edges.redBeforeImplementation, false)
  const fallback = caseByName("edit-newstring-fallback").expected
  assert.deepEqual(fallback.added, { test: 2, source: 0 })
  assert.deepEqual(fallback.testFiles, ["test/fallback.test.js"])
  const preexisting = caseByName("pre-existing-red").expected
  assert.equal(preexisting.testFirst, false)
  assert.equal(preexisting.redBeforeImplementation, false)
})

test("read-only CLI reports the golden reading without writing to the run directory", () => {
  const caseDir = mkdtempSync(join(tmpdir(), "tdd-signature-golden-"))
  try {
    const runDir = join(caseDir, "run")
    const transcriptDir = join(runDir, "cases", "case-a")
    mkdirSync(transcriptDir, { recursive: true })
    const transcript = caseByName("tdd-red-green").transcript
    writeFileSync(join(transcriptDir, "transcript.md"), transcript)
    const before = snapshotTree(runDir)
    const env = { ...process.env, LC_ALL: "C", TZ: "UTC" }

    const jsonRun = spawnSync(process.execPath, [cliPath, runDir, "--json"], {
      cwd: repo,
      encoding: "utf8",
      env,
    })
    assert.equal(jsonRun.status, 0, jsonRun.stderr)
    assert.equal(jsonRun.stderr, "")
    const parsed = JSON.parse(jsonRun.stdout)
    assert.equal(parsed.report.length, 1)
    assert.equal(parsed.report[0].dir, runDir)
    assert.equal(parsed.report[0].draws.length, 1)
    assert.equal(parsed.report[0].draws[0].case, "case-a")
    assert.equal(parsed.report[0].draws[0].rep, 1)
    assert.deepEqual(parsed.report[0].draws[0].reading, caseByName("tdd-red-green").expected)

    const textRun = spawnSync(process.execPath, [cliPath, runDir], {
      cwd: repo,
      encoding: "utf8",
      env,
    })
    assert.equal(textRun.status, 0, textRun.stderr)
    assert.equal(textRun.stdout.split("\n")[0]?.startsWith("run "), true)
    assert.equal(
      textRun.stdout.includes(
        "  case-a r1: test-first=yes red-before=yes added test=3 source=3 tests=test/slug.test.js sources=src/slug.js\n",
      ),
      true,
    )
    assert.equal(
      textRun.stdout.includes(
        "  1 draw(s): test-first 1/1, red-before-implementation 1/1, added test=3 source=3\n",
      ),
      true,
    )

    const missing = spawnSync(process.execPath, [cliPath, join(caseDir, "absent")], {
      cwd: repo,
      encoding: "utf8",
      env,
    })
    assert.equal(missing.status, 2)
    assert.equal(missing.stdout, "")
    assert.match(missing.stderr, /^not a readable run dir: .* — no cases\/\n$/)
    const help = spawnSync(process.execPath, [cliPath, "--help"], {
      cwd: repo,
      encoding: "utf8",
      env,
    })
    assert.equal(help.status, 0)
    assert.match(help.stdout, /^Usage: node scripts\/check-tdd-signature\.mjs /)
    assert.deepEqual(snapshotTree(runDir), before)
  } finally {
    rmSync(caseDir, { recursive: true, force: true })
  }
})

test("golden test source stays free of forbidden escape tokens", () => {
  const selfPath = join(here, "tdd-signature-golden.test.mjs")
  const source = readFileSync(selfPath, "utf8")
  const code = stripComments(source)
    .split("\n")
    .filter((line) => !/^\s*import \* as /.test(line))
    .join("\n")
  const forbidden = [
    new RegExp("\\b" + "a" + "ny\\b"),
    new RegExp("\\b" + "a" + "s\\s+[A-Za-z_$][A-Za-z0-9_$]*\\b"),
    new RegExp("[A-Za-z0-9_" + "\\)" + "\\]]" + "!" + "(?!=)"),
    new RegExp("@" + "ts-" + "ignore"),
    new RegExp("@" + "ts-" + "nocheck"),
    new RegExp("@" + "ts-" + "expect-" + "error"),
  ]
  for (const pattern of forbidden) {
    assert.doesNotMatch(code, pattern, `forbidden token ${pattern}`)
  }
})
