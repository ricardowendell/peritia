// Frozen golden parity vectors for store/query/context projections.
// Model-free: synthetic fixture, existing owners/facades, temp workspaces only.

import { test } from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const store = await import("../../src/capabilities/evidence/store.ts")
const storeIo = await import("./evidence-store-io.mjs")
const evidenceContext = await import("./evidence-context.mjs")

const HERE = dirname(fileURLToPath(import.meta.url))
const TEST_PATH = fileURLToPath(import.meta.url)
const FIXTURE_PATH = join(HERE, "fixtures", "evidence-store-query-parity.json")
const FIXTURE_SHA256 = "b8f3cb3dd402d87ac8b3f4e65431350d7b3837d9df4caaf7c81421884df581d3"
const FIXTURE_BYTES = 79675
const FIXTURE_CASE_COUNT = 16
const FIXTURE_SCHEMA = "peritia/evidence-store-query-parity/1"
const FIXTURE_SCHEMA_VERSION = "1.0.0"
const SECTION_COUNTS = Object.freeze({
  store_vectors: 9,
  publish_vector: 1,
  query_vectors: 6,
})
const DIGEST_PATTERN = /^sha256:[a-f0-9]{64}$/
const OWNERS = Object.freeze({
  classifyStoredRecord: store.classifyStoredRecord,
  classifyDigestEquality: store.classifyDigestEquality,
  decidePublication: store.decidePublication,
  planGitignoreUpdate: store.planGitignoreUpdate,
  buildCleanupPlan: store.buildCleanupPlan,
})

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function sha256Hex(text) {
  return createHash("sha256").update(text, "utf8").digest("hex")
}

function readFixture() {
  const text = readFileSync(FIXTURE_PATH, "utf8")
  return { text, fixture: JSON.parse(text) }
}

function snapshotTree(root) {
  const entries = []
  const walk = (current, rel) => {
    for (const entry of readdirSync(current, { withFileTypes: true }).sort((left, right) =>
      left.name.localeCompare(right.name),
    )) {
      const full = join(current, entry.name)
      const name = rel ? `${rel}/${entry.name}` : entry.name
      if (entry.isDirectory()) {
        entries.push([name, "dir"])
        walk(full, name)
      } else {
        entries.push([name, "file", readFileSync(full, "utf8")])
      }
    }
  }
  walk(root, "")
  return entries
}

function verifyCounts(fixture) {
  assert.equal(fixture.schema, FIXTURE_SCHEMA, "fixture schema tag")
  assert.equal(fixture.schema_version, FIXTURE_SCHEMA_VERSION, "fixture schema version")
  assert.equal(fixture.case_count, FIXTURE_CASE_COUNT, "fixture case count constant")
  assert.equal(fixture.store_vectors.length, SECTION_COUNTS.store_vectors, "store vector count")
  assert.equal(fixture.query_vectors.length, SECTION_COUNTS.query_vectors, "query vector count")
  assert.equal(SECTION_COUNTS.publish_vector, 1, "publish vector constant")
  const total = fixture.store_vectors.length + 1 + fixture.query_vectors.length
  assert.equal(total, fixture.case_count, "section total matches case_count")
}

function verifyStoreVector(vector) {
  const owner = OWNERS[vector.owner]
  assert.equal(typeof owner, "function", `${vector.name}: known owner ${vector.owner}`)
  const input = clone(vector.input)
  const before = clone(input)
  const actual = owner(input)
  assert.deepEqual(actual, vector.expected, `${vector.name}: owner output`)
  assert.deepEqual(input, before, `${vector.name}: input not mutated`)
  const serialized = JSON.stringify(actual)
  assert.equal(serialized.includes("/Users"), false, `${vector.name}: root independent a`)
  assert.equal(serialized.includes("/home"), false, `${vector.name}: root independent b`)
  assert.equal(serialized.includes("/tmp"), false, `${vector.name}: root independent c`)
  assert.equal(serialized.includes(process.cwd()), false, `${vector.name}: root independent`)
}

function verifyPublishVector(fixture, project, temp) {
  const vector = fixture.publish_vector
  const input = clone(vector.input)
  const before = clone(input)
  const published = storeIo.publishReviewPacket({
    project,
    packet: input.packet,
    runId: input.runId,
    collectionStatus: input.collectionStatus,
  })
  assert.equal(published.ok, true, "publish ok")
  assert.deepEqual(published, vector.expected.published, "publish output")
  assert.match(published.packet.exactByteDigest, DIGEST_PATTERN)
  assert.match(published.packet.canonicalJsonDigest, DIGEST_PATTERN)
  const idempotent = storeIo.publishReviewPacket({
    project,
    packet: input.packet,
    runId: input.runId,
    collectionStatus: input.collectionStatus,
  })
  assert.equal(idempotent.ok, true, "repeat publish ok")
  assert.equal(idempotent.wrote, false, "repeat publish writes nothing")
  assert.deepEqual(idempotent, vector.expected.idempotent, "repeat publish output")
  const loaded = storeIo.loadStoredReviewPacket({
    project,
    reference: `${input.runId}/packet.json`,
  })
  assert.equal(loaded.ok, true, "load ok")
  assert.deepEqual(loaded, vector.expected.loaded, "load output")
  assert.deepEqual(loaded.packet, input.packet, "roundtrip packet equals input")
  assert.deepEqual(input, before, "publish input not mutated")
  assert.equal(JSON.stringify(loaded).includes(temp), false, "loaded output root independent")
  const currentFile = join(temp, "current.json")
  writeFileSync(currentFile, `${JSON.stringify(fixture.current, null, 2)}\n`)
  return currentFile
}

function verifyQueryVectors(fixture, project, currentFile, temp) {
  const beforeTree = snapshotTree(project)
  const currentBefore = clone(fixture.current)
  for (const vector of fixture.query_vectors) {
    const expected = vector.expected
    const options = {
      verb: vector.verb,
      project,
      currentFile,
      cwd: project,
      json: true,
      ...clone(vector.options),
    }
    const outcome = evidenceContext.queryEvidence(options)
    assert.equal(outcome.ok, true, `${vector.name}: query ok`)
    assert.equal(outcome.exitCode, expected.exit_code, `${vector.name}: exit code`)
    assert.equal(
      outcome.stderr === undefined || outcome.stderr === "",
      true,
      `${vector.name}: no stderr`,
    )
    assert.deepEqual(outcome.result, expected.result, `${vector.name}: result output`)
    assert.equal(outcome.result.kind, vector.verb, `${vector.name}: result kind`)
    assert.equal(outcome.result.contract_version, "1.0.0", `${vector.name}: contract version`)
    assert.equal(outcome.result.query_only, true, `${vector.name}: query_only true`)
    assert.equal(
      typeof outcome.result.authorization === "string" &&
        outcome.result.authorization.includes("assessment data only"),
      true,
      `${vector.name}: assessment authorization`,
    )
    assert.equal(
      sha256Hex(outcome.stdout),
      expected.stdout_sha256,
      `${vector.name}: stdout SHA-256`,
    )
    assert.equal(outcome.stdout.includes(project), false, `${vector.name}: stdout root independent`)
    assert.equal(
      JSON.stringify(outcome.result).includes(project),
      false,
      `${vector.name}: result root independent`,
    )
    assert.equal(outcome.stdout.includes(temp), false, `${vector.name}: stdout temp independent`)
    const repeat = evidenceContext.queryEvidence(options)
    assert.equal(repeat.ok, true, `${vector.name}: repeat query ok`)
    assert.equal(repeat.exitCode, outcome.exitCode, `${vector.name}: repeat exit code`)
    assert.equal(repeat.stdout, outcome.stdout, `${vector.name}: deterministic stdout`)
    assert.deepEqual(repeat.result, outcome.result, `${vector.name}: deterministic result`)
  }
  assert.deepEqual(fixture.current, currentBefore, "query fixture facts not mutated")
  assert.deepEqual(snapshotTree(project), beforeTree, "query workspace read-only")
}

function verifyFixture(fixture) {
  verifyCounts(fixture)
  for (const vector of fixture.store_vectors) verifyStoreVector(vector)
  const temp = mkdtempSync(join(tmpdir(), "evidence-store-query-parity-"))
  try {
    const project = join(temp, "project")
    mkdirSync(project, { recursive: true })
    const currentFile = verifyPublishVector(fixture, project, temp)
    verifyQueryVectors(fixture, project, currentFile, temp)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")
}

test("frozen fixture pins schema tag, case counts, SHA-256, byte length and synthetic content", () => {
  const { text, fixture } = readFixture()
  assert.equal(sha256Hex(text), FIXTURE_SHA256, "fixture SHA-256")
  assert.equal(Buffer.byteLength(text), FIXTURE_BYTES, "fixture byte length")
  assert.equal(fixture.schema, FIXTURE_SCHEMA)
  assert.equal(fixture.schema_version, FIXTURE_SCHEMA_VERSION)
  verifyCounts(fixture)
  for (const forbidden of ["/Users", "/home", "/tmp", "/private", "/etc", "http://", "https://"]) {
    assert.equal(text.includes(forbidden), false, `fixture omits forbidden content ${forbidden}`)
  }
  for (const pattern of [
    new RegExp("\\b" + "sk" + "-[A-Za-z0-9_-]{8,}"),
    new RegExp("\\b" + "gh" + "[pousr]_[A-Za-z0-9]{16,}"),
    new RegExp("\\b" + "AK" + "IA[0-9A-Z]{16}\\b"),
    new RegExp("BEGIN " + "[A-Z ]+PRIVATE KEY"),
  ]) {
    assert.doesNotMatch(text, pattern, `fixture omits secret pattern ${pattern}`)
  }
  assert.equal(text.includes(process.cwd()), false, "fixture text stays root independent")
})

test("every store, publish and query vector matches current owners", () => {
  const { fixture } = readFixture()
  verifyFixture(fixture)
})

test("owner parity is repeatable in fresh temp workspaces", () => {
  const { text, fixture } = readFixture()
  verifyFixture(fixture)
  verifyFixture(fixture)
  assert.equal(readFileSync(FIXTURE_PATH, "utf8"), text)
})

test("temp-only drift mutations fail parity and leave repository fixture untouched", () => {
  const { text, fixture } = readFixture()
  const dir = mkdtempSync(join(tmpdir(), "evidence-store-query-parity-drift-"))
  try {
    const mutations = [
      {
        label: "store expected output",
        mutate(next) {
          next.store_vectors[0].expected.detail = "drift"
        },
      },
      {
        label: "publish loaded digest",
        mutate(next) {
          next.publish_vector.expected.loaded.exactByteDigest = `sha256:${"0".repeat(64)}`
        },
      },
      {
        label: "query expected result",
        mutate(next) {
          next.query_vectors[0].expected.result.query_only = false
        },
      },
      {
        label: "case count",
        mutate(next) {
          next.case_count = FIXTURE_CASE_COUNT - 1
        },
      },
      {
        label: "schema version",
        mutate(next) {
          next.schema_version = "9.9.9"
        },
      },
    ]
    for (const [index, mutation] of mutations.entries()) {
      const mutated = clone(fixture)
      mutation.mutate(mutated)
      const mutatedText = `${JSON.stringify(mutated, null, 2)}\n`
      const tempFile = join(dir, `mutated-${index}.json`)
      writeFileSync(tempFile, mutatedText)
      const loaded = JSON.parse(readFileSync(tempFile, "utf8"))
      assert.notEqual(sha256Hex(mutatedText), FIXTURE_SHA256, `${mutation.label}: hash drifts`)
      assert.throws(() => verifyFixture(loaded), `${mutation.label}: parity comparison fails`)
    }
    assert.equal(readFileSync(FIXTURE_PATH, "utf8"), text, "repository fixture untouched")
    assert.equal(sha256Hex(readFileSync(FIXTURE_PATH, "utf8")), FIXTURE_SHA256)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test("new test source omits forbidden tokens and effect imports", () => {
  const source = readFileSync(TEST_PATH, "utf8")
  const code = stripComments(source)
  const forbiddenTokens = [
    new RegExp("\\b" + "a" + "ny\\b"),
    new RegExp("\\b" + "a" + "s\\s+[A-Za-z_][A-Za-z0-9_]*\\b"),
    new RegExp("[A-Za-z0-9_" + "\\)" + "\\]]" + "!" + "(?!=)"),
    new RegExp("@" + "ts-" + "ignore"),
    new RegExp("@" + "ts-" + "expect-" + "error"),
    new RegExp("@" + "ts-" + "nocheck"),
  ]
  for (const pattern of forbiddenTokens) {
    assert.doesNotMatch(source, pattern, `forbidden token ${pattern} in test source`)
    assert.doesNotMatch(code, pattern, `forbidden token ${pattern} in test code`)
  }
  const specifiers = [
    ...code.matchAll(/from\s+"([^"]+)"/g),
    ...code.matchAll(/import\s*\(\s*"([^"]+)"\s*\)/g),
  ].map((match) => match[1])
  const allowedBuiltins = new Set([
    "node:test",
    "node:assert/strict",
    "node:crypto",
    "node:fs",
    "node:os",
    "node:path",
    "node:url",
  ])
  for (const specifier of specifiers) {
    if (specifier.startsWith(".")) continue
    assert.ok(allowedBuiltins.has(specifier), `allowed builtin import ${specifier}`)
  }
  assert.doesNotMatch(code, /\bnode:(?:http|https|net|tls|child_process|worker_threads)\b/)
  assert.doesNotMatch(code, /\bfetch\s*\(/)
  assert.doesNotMatch(code, /\bopenai\b|\banthropic\b|\bollama\b/i)
})
