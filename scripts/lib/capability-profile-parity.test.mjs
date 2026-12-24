// Frozen golden parity vectors for profile/resolver/discovery/first-run.
// Model-free: synthetic fixture, existing strict-TS owners, no wrapper.

import { test } from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const model = await import("../../src/capabilities/profiles/model.ts")
const resolver = await import("../../src/capabilities/profiles/resolver.ts")
const discovery = await import("../../src/capabilities/profiles/discovery.ts")
const firstRun = await import("../../src/capabilities/profiles/first-run.ts")

const HERE = dirname(fileURLToPath(import.meta.url))
const TEST_PATH = fileURLToPath(import.meta.url)
const FIXTURE_PATH = join(HERE, "fixtures", "capability-profile-parity.json")
const FIXTURE_SHA256 = "5409d290350355f903ea0785218490e0b0e68bb31a951220fab0f601bce0cc31"
const FIXTURE_BYTES = 99249
const FIXTURE_CASE_COUNT = 9
const FIXTURE_SCHEMA = "peritia/capability-profile-parity/1"
const FIXTURE_SCHEMA_VERSION = "1.0.0"
const SECTION_COUNTS = Object.freeze({
  profile_vectors: 3,
  resolver_vectors: 1,
  discovery_vectors: 1,
  first_run_vectors: 3,
  doctor_vectors: 1,
})
const DIGEST_PATTERN = /^sha256:[a-f0-9]{64}$/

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

function verifyCounts(fixture) {
  assert.equal(fixture.schema, FIXTURE_SCHEMA, "fixture schema tag")
  assert.equal(fixture.schema_version, FIXTURE_SCHEMA_VERSION, "fixture schema version")
  assert.equal(fixture.case_count, FIXTURE_CASE_COUNT, "fixture case count constant")
  assert.deepEqual(
    {
      profile_vectors: fixture.profile_vectors.length,
      resolver_vectors: fixture.resolver_vectors.length,
      discovery_vectors: fixture.discovery_vectors.length,
      first_run_vectors: fixture.first_run_vectors.length,
      doctor_vectors: fixture.doctor_vectors.length,
    },
    SECTION_COUNTS,
    "fixture section counts",
  )
  const total =
    fixture.profile_vectors.length +
    fixture.resolver_vectors.length +
    fixture.discovery_vectors.length +
    fixture.first_run_vectors.length +
    fixture.doctor_vectors.length
  assert.equal(total, fixture.case_count, "section total matches case_count")
}

function verifyProfileVector(vector) {
  const before = clone(vector.input)
  const actual = model.parseProfile(vector.input)
  assert.deepEqual(actual, vector.expected, `${vector.name}: parseProfile output`)
  assert.deepEqual(vector.input, before, `${vector.name}: input not mutated`)
  assert.equal(JSON.stringify(actual).includes(process.cwd()), false, `${vector.name}: root independent`)
}

function verifyResolverVector(vector) {
  const input = vector.input
  const before = clone(input)
  const result = resolver.resolveCapabilityProfile(input)
  assert.deepEqual(result, vector.expected.resolution, `${vector.name}: resolution output`)
  assert.match(result.digest, DIGEST_PATTERN, `${vector.name}: digest shape`)
  assert.equal(result.readiness.blocking, true, `${vector.name}: blocked readiness`)
  assert.equal(result.readiness.ready, false, `${vector.name}: not ready`)
  assert.equal(
    result.required.some((report) => report.status === "blocked"),
    true,
    `${vector.name}: blocked required gate pinned`,
  )
  assert.equal(
    result.skills.some((skill) => skill.pin.status === "verified"),
    true,
    `${vector.name}: verified pin pinned`,
  )
  assert.equal(
    result.skills.some((skill) => skill.installed && skill.discoverable),
    true,
    `${vector.name}: observed installed state pinned`,
  )
  assert.deepEqual(input, before, `${vector.name}: facts not mutated`)
  const observedAfterFirst = resolver.applyCapabilityPlan(input.observed, result.plan)
  assert.deepEqual(
    observedAfterFirst,
    vector.expected.observed_after_first,
    `${vector.name}: applyCapabilityPlan output`,
  )
  const repeatInput = { ...clone(input), observed: clone(observedAfterFirst) }
  const repeat = resolver.resolveCapabilityProfile(repeatInput)
  assert.match(repeat.digest, DIGEST_PATTERN, `${vector.name}: repeat digest shape`)
  assert.equal(repeat.digest, vector.expected.repeat_digest, `${vector.name}: repeat digest`)
  assert.deepEqual(
    repeat.plan.summary,
    vector.expected.repeat_plan_summary,
    `${vector.name}: repeat plan summary`,
  )
  const observedAfterRepeat = resolver.applyCapabilityPlan(observedAfterFirst, repeat.plan)
  assert.deepEqual(
    observedAfterRepeat,
    vector.expected.observed_after_repeat,
    `${vector.name}: repeat observed output`,
  )
  assert.deepEqual(observedAfterRepeat, observedAfterFirst, `${vector.name}: plan idempotence`)
  assert.equal(JSON.stringify(result).includes(process.cwd()), false, `${vector.name}: root independent`)
  assert.deepEqual(input, before, `${vector.name}: facts remain unchanged after repeat`)
}

function verifyDiscoveryVector(vector) {
  const before = clone(vector.input)
  const result = discovery.discoverCapabilities(vector.input)
  assert.deepEqual(result, vector.expected.result, `${vector.name}: discovery output`)
  assert.match(result.digest, DIGEST_PATTERN, `${vector.name}: digest shape`)
  assert.deepEqual(
    discovery.listCapabilities(result, null),
    vector.expected.list,
    `${vector.name}: list view`,
  )
  assert.deepEqual(
    discovery.showCapability(result, "alpha"),
    vector.expected.show,
    `${vector.name}: show view`,
  )
  assert.deepEqual(
    discovery.doctorCapabilities(result, null),
    vector.expected.doctor,
    `${vector.name}: doctor view`,
  )
  assert.deepEqual(vector.input, before, `${vector.name}: facts not mutated`)
  assert.equal(JSON.stringify(result).includes(process.cwd()), false, `${vector.name}: root independent`)
}

function verifyFirstRunVector(vector) {
  const before = clone(vector.input)
  const actual = firstRun.buildFirstRunProfile(vector.input)
  assert.deepEqual(actual, vector.expected, `${vector.name}: first-run output`)
  assert.deepEqual(vector.input, before, `${vector.name}: input not mutated`)
  assert.equal(JSON.stringify(actual).includes(process.cwd()), false, `${vector.name}: root independent`)
}

function verifyDoctorVector(vector) {
  const before = clone(vector.input)
  const actual = firstRun.projectDoctor(vector.input)
  assert.deepEqual(actual, vector.expected, `${vector.name}: doctor output`)
  assert.match(actual.digest, DIGEST_PATTERN, `${vector.name}: digest shape`)
  assert.equal(actual.fatal, false, `${vector.name}: doctor resolves profile`)
  assert.deepEqual(actual.skills.map((skill) => skill.id), ["alpha", "beta", "delta", "gamma"])
  assert.equal(actual.skills.some((skill) => skill.id === "zeta"), false, "unrelated skill filtered")
  assert.deepEqual(vector.input, before, `${vector.name}: facts not mutated`)
  assert.equal(JSON.stringify(actual).includes(process.cwd()), false, `${vector.name}: root independent`)
}

function verifyFixture(fixture) {
  verifyCounts(fixture)
  for (const vector of fixture.profile_vectors) verifyProfileVector(vector)
  for (const vector of fixture.resolver_vectors) verifyResolverVector(vector)
  for (const vector of fixture.discovery_vectors) verifyDiscoveryVector(vector)
  for (const vector of fixture.first_run_vectors) verifyFirstRunVector(vector)
  for (const vector of fixture.doctor_vectors) verifyDoctorVector(vector)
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

test("every fixture vector matches the current strict-TS owners", () => {
  const { fixture } = readFixture()
  verifyFixture(fixture)
})

test("owner parity is repeatable without writes", () => {
  const { text, fixture } = readFixture()
  verifyFixture(fixture)
  verifyFixture(fixture)
  assert.equal(readFileSync(FIXTURE_PATH, "utf8"), text)
})

test("temp-only drift mutations fail parity and leave repository fixture untouched", () => {
  const { text, fixture } = readFixture()
  const dir = mkdtempSync(join(tmpdir(), "capability-profile-parity-"))
  try {
    const mutations = [
      {
        label: "profile expected output",
        mutate(next) {
          next.profile_vectors[0].expected.diagnostics.push({
            code: "drift-marker",
            severity: "error",
            message: "drift",
            subject: null,
          })
        },
      },
      {
        label: "resolver expected digest",
        mutate(next) {
          next.resolver_vectors[0].expected.resolution.digest = `sha256:${"0".repeat(64)}`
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
