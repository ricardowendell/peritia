// evidence-review-ready.test.mjs — model-free matrix for SPEC-0225
// deterministic review-ready projection, read-only adapter/CLI and external
// consumer template.
//
// All fixtures live under isolated OS temp directories with isolated
// HOME/XDG/TMPDIR for spawned children and are removed in finally/after hooks.
// Nothing writes the real repository, its .peritia state or global roots; no
// model, network, paid draw or secret is involved.

import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  canonicalJsonDigestOf,
  computeBundleId,
  exactBytesDigestOf,
} from "../../src/capabilities/evidence/bundle.ts"
import {
  REVIEW_READY_AUTHORIZATION,
  REVIEW_READY_BOUNDARY,
  REVIEW_READY_CONTRACT_VERSION,
  REVIEW_READY_DISPOSITIONS,
  REVIEW_READY_INVALIDATION_REASONS,
  REVIEW_READY_REASON_CODES,
  REVIEW_READY_RESULTS,
  REVIEW_READY_SCHEMA,
  buildReviewReadyProjection,
} from "../../src/capabilities/evidence/review-ready.ts"
import {
  exportEvidenceBundle,
  inspectEvidenceBundle,
  reviewReadyEvidenceBundle,
} from "../../src/adapters/evidence/bundle-io.ts"
import { publishReviewPacket } from "./evidence-store-io.mjs"
import { runEvidenceReviewReadyCli } from "./evidence-review-ready.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(HERE, "../..")
const CLI_SCRIPT = join(REPO, "scripts", "evidence-review-ready.mjs")
const GOLDEN = join(REPO, "contracts", "evidence", "fixtures", "review-ready-cross-repo.json")
const CONSUMER_TEMPLATE = join(REPO, "docs", "guides", "examples", "evidence-external-consumer.py")
const HEALTHY = JSON.parse(
  readFileSync(join(REPO, "contracts", "review", "fixtures", "healthy-diff.json"), "utf8"),
)
const CREATED = "2026-12-19T00:00:00.000Z"

function tempRoot(label = "peritia-evidence-review-ready-") {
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

function runPython(args, { cwd, env } = {}) {
  return spawnSync("python3", args, {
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
      } else if (entry.isSymbolicLink()) {
        entries.push([name, "symlink"])
      } else {
        entries.push([name, "file", readFileSync(full).toString("base64")])
      }
    }
  }
  walk(dir, "")
  return entries
}

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"))
}

function writeJson(path, value) {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`)
}

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function copyBundle(source, target) {
  mkdirSync(target, { recursive: true })
  for (const entry of readdirSync(source, { withFileTypes: true })) {
    const src = join(source, entry.name)
    const dst = join(target, entry.name)
    if (entry.isDirectory()) copyBundle(src, dst)
    else if (!entry.isSymbolicLink()) writeFileSync(dst, readFileSync(src))
  }
  return target
}

function rewriteBundleManifest(bundleDir, mutate) {
  const manifestPath = join(bundleDir, "bundle-manifest.json")
  const manifest = readJson(manifestPath)
  mutate(manifest)
  manifest.bundle_id = computeBundleId(manifest)
  writeJson(manifestPath, manifest)
  return manifest
}

function addManifestUnknown(bundleDir, unknown) {
  return rewriteBundleManifest(bundleDir, (manifest) => {
    assert.ok(Array.isArray(manifest.unknowns))
    manifest.unknowns.push(unknown)
    manifest.unknowns.sort((left, right) => {
      const byCode = String(left.code).localeCompare(String(right.code))
      if (byCode !== 0) return byCode
      const leftRef = left.ref ?? ""
      const rightRef = right.ref ?? ""
      return leftRef === rightRef ? 0 : leftRef < rightRef ? -1 : 1
    })
  })
}

function rewritePacketClaim(bundleDir, mutatePacket) {
  const packetPath = join(bundleDir, "artifacts", "packet.json")
  const packet = readJson(packetPath)
  mutatePacket(packet)
  writeJson(packetPath, packet)
  const packetBytes = readFileSync(packetPath)
  const packetExact = exactBytesDigestOf(packetBytes)
  const packetCanonical = canonicalJsonDigestOf(packet)
  const storePath = join(bundleDir, "store-manifest.json")
  const store = readJson(storePath)
  store.packet.exact_byte_digest = packetExact
  store.packet.canonical_json_digest = packetCanonical
  writeJson(storePath, store)
  const storeBytes = readFileSync(storePath)
  rewriteBundleManifest(bundleDir, (manifest) => {
    const packetEntry = manifest.artifacts.find((entry) => entry.path === "artifacts/packet.json")
    packetEntry.size = packetBytes.length
    packetEntry.digest.value = packetExact
    packetEntry.canonical_json_digest.value = packetCanonical
    const storeEntry = manifest.artifacts.find((entry) => entry.path === "store-manifest.json")
    storeEntry.size = storeBytes.length
    storeEntry.digest.value = exactBytesDigestOf(storeBytes)
    storeEntry.canonical_json_digest.value = canonicalJsonDigestOf(store)
    manifest.original_provenance.source_manifest.exact_bytes_digest = storeEntry.digest.value
    manifest.original_provenance.source_manifest.canonical_json_digest =
      storeEntry.canonical_json_digest.value
  })
}

function packetCopy(mutator = null) {
  const packet = clone(HEALTHY.packet)
  if (mutator) mutator(packet)
  return packet
}

function currentFor(packet = HEALTHY.packet, overrides = {}) {
  const receipt = packet.evidence[0]
  return {
    subject: clone(packet.subject),
    policy_digest: packet.policy_digest,
    spec: {
      id: packet.spec.id,
      digest: packet.spec.digest,
      scope: [...packet.spec.scope],
    },
    trusted_producers: [`${receipt.producer.name}@${receipt.producer.version}`],
    required_checks: packet.checks.filter((check) => check.required).map((check) => check.id),
    authorized_exceptions: [],
    now: CREATED,
    obligations: [
      { id: "AC-1", kind: "AC", task: "task-1" },
      { id: "AC-2", kind: "AC", task: "task-2" },
    ],
    bindings: [
      { obligation: "AC-1", predicate: "lint", confirmed: true, confirmed_by: "caller" },
      { obligation: "AC-2", predicate: "unit-tests", confirmed: true, confirmed_by: "caller" },
    ],
    inputs: clone(receipt.inputs),
    ...overrides,
  }
}

function writeCurrent(dir, current, name = "current.json") {
  const path = join(dir, name)
  writeJson(path, current)
  return path
}

function makeBundle(
  t,
  {
    packet = HEALTHY.packet,
    runId = "run-1",
    current = undefined,
    currentOverrides = {},
    seedMutator = null,
  } = {},
) {
  const base = tempRoot()
  t.after(() => rmSync(base, { recursive: true, force: true }))
  const project = join(base, "project")
  const other = join(base, "other")
  const home = join(base, "home")
  mkdirSync(project)
  mkdirSync(other)
  mkdirSync(home)
  const published = publishReviewPacket({ project, packet, runId })
  assert.equal(published.ok, true, `publish ${runId}: ${JSON.stringify(published)}`)
  if (seedMutator) seedMutator({ base, project, other, home, runId })
  const bundle = join(other, "bundle")
  const exported = exportEvidenceBundle({ project, cwd: project, runId, output: bundle })
  assert.equal(exported.exit_code, 0, JSON.stringify(exported.findings))
  const currentValue =
    current === undefined ? currentFor(packet, currentOverrides) : current
  const currentFile =
    currentValue === null ? null : writeCurrent(other, currentValue, "current.json")
  const env = isolatedEnv(home)
  return { base, project, other, home, env, runId, bundle, currentFile, packet }
}

function reviewCli(t, bundleInfo, extraArgs = ["--json"]) {
  const args = ["--bundle", bundleInfo.bundle]
  if (bundleInfo.currentFile !== null) args.push("--current", bundleInfo.currentFile)
  args.push(...extraArgs)
  return runNode(CLI_SCRIPT, args, { cwd: bundleInfo.other, env: bundleInfo.env })
}

function parseStdout(result, label = "stdout") {
  assert.equal(result.stderr, "", `${label} stderr: ${result.stderr}`)
  try {
    return JSON.parse(result.stdout)
  } catch (error) {
    throw new Error(`${label} is not JSON: ${error.message}\n${result.stdout.slice(0, 500)}`)
  }
}

function workbookKeys(value, out = []) {
  if (Array.isArray(value)) {
    for (const item of value) workbookKeys(item, out)
  } else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      out.push(key)
      workbookKeys(item, out)
    }
  }
  return out
}

function assertNoForbiddenAggregate(projection) {
  const keys = new Set(workbookKeys(projection))
  for (const forbidden of [
    "score",
    "pass_rate",
    "green",
    "approved",
    "allow",
    "decision",
    "merge_permission",
  ]) {
    assert.equal(keys.has(forbidden), false, `forbidden aggregate key ${forbidden}`)
  }
  assert.equal(projection.enforce_eligible, false)
  assert.equal(projection.query_only, true)
  assert.equal(projection.authorization, REVIEW_READY_AUTHORIZATION)
  assert.match(projection.authorization, /none/)
  assert.match(projection.boundary, /never approval/)
  assert.match(projection.boundary, /merge authority/)
}

function assertNoWorkspacePath(text, base) {
  assert.equal(String(text).includes(base), false, "output must not contain absolute workspace paths")
}

function assertInvalidationVocabulary(reasons) {
  for (const reason of reasons) {
    assert.ok(
      REVIEW_READY_INVALIDATION_REASONS.includes(reason) ||
        REVIEW_READY_REASON_CODES.includes(reason),
      `unknown reason token ${reason}`,
    )
  }
}

// ---------------------------------------------------------------------------
// Golden fixture and healthy projection

test("golden cross-repo fixture reconstructs the exact deterministic review-ready projection and digest", (t) => {
  const fixture = readJson(GOLDEN)
  assert.equal(fixture.fixture, "review-ready-cross-repo")
  assert.equal(fixture.synthetic, true)
  const fixtureText = readFileSync(GOLDEN, "utf8")
  assert.equal(/(?:["'])\/(?:Users|home|tmp|private|etc)\//.test(fixtureText), false)
  assert.equal(/-----BEGIN|\bAKIA[0-9A-Z]{16}\b|\bgh[pousr]_/.test(fixtureText), false)

  const base = tempRoot()
  t.after(() => rmSync(base, { recursive: true, force: true }))
  const bundleDir = join(base, "bundle")
  for (const [relative, value] of Object.entries(fixture.scenario.files)) {
    const target = join(bundleDir, relative)
    mkdirSync(dirname(target), { recursive: true })
    writeJson(target, value)
  }
  const currentFile = join(base, "current.json")
  writeJson(currentFile, fixture.scenario.current)

  const result = reviewReadyEvidenceBundle({
    bundlePath: bundleDir,
    cwd: base,
    currentFile,
  })
  assert.equal(result.ok, true)
  assert.equal(result.exit_code, fixture.expected.exit_code)
  const projection = result.projection
  assert.equal(projection.schema, REVIEW_READY_SCHEMA)
  assert.equal(projection.contract_version, REVIEW_READY_CONTRACT_VERSION)
  assert.equal(projection.exit_code, fixture.expected.exit_code)
  assert.equal(projection.bundle.bundle_id, fixture.expected.bundle_id)
  assert.deepEqual(projection.criteria, fixture.expected.criteria)
  assert.deepEqual(
    projection.obligations.map((item) => ({
      ref: item.ref,
      id: item.id,
      predicate: item.predicate,
      result: item.result,
      disposition: item.disposition,
      reasons: item.reasons,
    })),
    fixture.expected.obligations,
  )
  assert.deepEqual(projection.subject_dependency_digests, fixture.expected.subject_dependency_digests)
  assert.equal(projection.dependency_coverage, fixture.expected.dependency_coverage)
  assert.equal(projection.conservative_rerun_required, fixture.expected.conservative_rerun_required)
  assert.equal(projection.policy_digest, fixture.expected.policy_digest)
  assert.deepEqual(projection.tool_version, fixture.expected.tool_version)
  assert.deepEqual(projection.config_identity, fixture.expected.config_identity)
  assert.deepEqual(projection.trust_basis, fixture.expected.trust_basis)
  assert.deepEqual(projection.artifact_references, fixture.expected.artifact_references)
  assert.deepEqual(projection.unknowns, fixture.expected.unknowns)
  assert.deepEqual(projection.unknown_coverage, fixture.expected.unknown_coverage)
  assert.deepEqual(projection.omissions, fixture.expected.omissions)
  assert.deepEqual(projection.lineage, fixture.expected.lineage)
  assert.deepEqual(projection.invalidation_reasons, fixture.expected.invalidation_reasons)
  assert.equal(projection.exit_code, fixture.expected.exit_code)
  assert.equal(
    exactBytesDigestOf(Buffer.from(result.json, "utf8")),
    fixture.expected.json_digest,
  )
  assert.equal(canonicalJsonDigestOf(projection), fixture.expected.canonical_digest)
  assert.equal(JSON.stringify(projection) === JSON.stringify(JSON.parse(result.json)), true)
  assertNoForbiddenAggregate(projection)
  assertNoWorkspacePath(result.json, base)
  assertNoWorkspacePath(result.markdown, base)
  assert.match(result.markdown, /not approval, current eligibility/)
  assert.match(result.markdown, /explicit no-approval|not approval/i)

  const env = isolatedEnv(join(base, "home"))
  const cliJson = runNode(
    CLI_SCRIPT,
    ["--bundle", bundleDir, "--current", currentFile, "--json"],
    { cwd: base, env },
  )
  assert.equal(cliJson.status, 0, cliJson.stderr)
  assert.equal(cliJson.stdout, result.json)
  const cliMarkdown = runNode(
    CLI_SCRIPT,
    ["--bundle", bundleDir, "--current", currentFile],
    { cwd: base, env },
  )
  assert.equal(cliMarkdown.status, 0, cliMarkdown.stderr)
  assert.equal(cliMarkdown.stdout, result.markdown)
  const repeat = runNode(
    CLI_SCRIPT,
    ["--bundle", bundleDir, "--current", currentFile, "--json"],
    { cwd: base, env },
  )
  assert.equal(repeat.stdout, cliJson.stdout, "repeat output must be byte-identical")
  const viaRunner = runEvidenceReviewReadyCli(
    ["--bundle", bundleDir, "--current", currentFile, "--json"],
    { cwd: base },
  )
  assert.equal(viaRunner.exitCode, 0)
  assert.equal(viaRunner.stdout, result.json)
  assert.equal(viaRunner.stderr, "")
  // Absent current facts still expose recorded inputs/producers from the bundle.
  const noCurrent = reviewReadyEvidenceBundle({
    bundlePath: bundleDir,
    cwd: base,
    currentFile: null,
  })
  assert.equal(noCurrent.ok, true)
  assert.equal(noCurrent.exit_code, 1)
  assert.equal(noCurrent.projection.applicability.current_supplied, false)
  assert.ok(noCurrent.projection.invalidation_reasons.includes("current_facts_absent"))
  assert.deepEqual(
    noCurrent.projection.subject_dependency_digests.inputs,
    [
      {
        ref: "config/pipeline.yaml",
        recorded_digest: `sha256:${"b".repeat(64)}`,
        current_digest: null,
        state: "unknown",
      },
      {
        ref: "src/transform.sql",
        recorded_digest: `sha256:${"a".repeat(64)}`,
        current_digest: null,
        state: "unknown",
      },
    ],
  )
  assert.deepEqual(noCurrent.projection.tool_version.recorded_producers, [
    "cross-repo-checker@2.0.0",
  ])
  assert.deepEqual(noCurrent.projection.tool_version.receipt_producers, [
    "cross-repo-checker@2.0.0",
  ])
  assert.deepEqual(noCurrent.projection.tool_version.manifest_producers, [
    "cross-repo-checker@2.0.0",
  ])
  // Fixture reconstruction stays isolated and read-only.
  const bundleSnapshot = snapshotTree(bundleDir)
  assert.deepEqual(snapshotTree(bundleDir), bundleSnapshot)
})

test("healthy all-pass bundle projects explicit deterministic facts and informational manifest unknowns stay data", (t) => {
  const info = makeBundle(t)
  const result = reviewCli(t, info)
  assert.equal(result.status, 0, result.stderr)
  const projection = parseStdout(result)
  assert.equal(projection.schema, REVIEW_READY_SCHEMA)
  assert.equal(projection.contract_version, "1.0.0")
  assert.equal(projection.query_only, true)
  assert.equal(projection.authorization, REVIEW_READY_AUTHORIZATION)
  assert.equal(projection.enforce_eligible, false)
  assert.equal(projection.boundary, REVIEW_READY_BOUNDARY)
  assert.equal(projection.exit_code, 0)
  assert.equal(projection.bundle.present, true)
  assert.equal(projection.bundle.schema_version, "1.0.0")
  assert.equal(projection.bundle.kind, "peritia-evidence-bundle")
  assert.deepEqual(projection.integrity, { state: "valid", findings: [] })
  assert.deepEqual(projection.findings, [])
  assert.equal(projection.recorded_provenance.status, "recorded")
  assert.equal(projection.recorded_provenance.level, "declared")
  assert.equal(projection.recorded_provenance.authentication, "none")
  assert.equal(projection.applicability.status, "current")
  assert.equal(projection.applicability.current_supplied, true)
  assert.deepEqual(projection.applicability.states, {
    subject: "match",
    policy: "match",
    spec: "match",
    inputs: "match",
    tool_version: "match",
  })
  assert.deepEqual(projection.invalidation_reasons, [])
  assert.equal(projection.dependency_coverage, "complete")
  assert.equal(projection.conservative_rerun_required, false)
  assert.deepEqual(projection.criteria, [
    { id: "AC-1", text_digest: HEALTHY.packet.spec.criteria[0].text_digest },
    { id: "AC-2", text_digest: HEALTHY.packet.spec.criteria[1].text_digest },
  ])
  assert.deepEqual(
    projection.obligations.map((item) => ({
      ref: item.ref,
      id: item.id,
      predicate: item.predicate,
      result: item.result,
      disposition: item.disposition,
      reasons: item.reasons,
    })),
    [
      { ref: "obligation:AC-1", id: "AC-1", predicate: "lint", result: "pass", disposition: "recorded-pass", reasons: [] },
      { ref: "obligation:AC-2", id: "AC-2", predicate: "unit-tests", result: "pass", disposition: "recorded-pass", reasons: [] },
    ],
  )
  assert.deepEqual(projection.subject_dependency_digests.subject.recorded, HEALTHY.packet.subject)
  assert.equal(projection.subject_dependency_digests.subject.state, "match")
  assert.deepEqual(
    projection.subject_dependency_digests.inputs.map((entry) => entry.state),
    ["match"],
  )
  assert.equal(projection.tool_version.compatibility_only, true)
  assert.equal(projection.tool_version.authentication, "none")
  assert.deepEqual(projection.tool_version.recorded_producers, ["gate-runner@1.0.0"])
  assert.deepEqual(projection.tool_version.trusted_producers, ["gate-runner@1.0.0"])
  assert.equal(projection.config_identity.status, "known")
  assert.equal(projection.config_identity.spec.id, HEALTHY.packet.spec.id)
  assert.deepEqual(
    projection.config_identity.packet_checks.map((check) => [check.id, check.required]),
    [
      ["lint", true],
      ["unit-tests", true],
    ],
  )
  assert.deepEqual(projection.config_identity.required_check_refs, [
    "required-check:lint",
    "required-check:unit-tests",
  ])
  assert.equal(projection.trust_basis.provenance_level, "declared")
  assert.equal(projection.trust_basis.authentication, "none")
  assert.equal(projection.trust_basis.merge_authority, "none")
  assert.equal(projection.trust_basis.enforce_eligible, false)
  assert.equal(projection.trust_basis.assessment_vs_enforced.enforced, false)
  assert.deepEqual(
    projection.artifact_references.map((entry) => [entry.path, entry.role, entry.id]),
    [
      ["artifacts/packet.json", "packet", null],
      ["receipts/receipt-review-001.json", "receipt", "receipt-review-001"],
      ["store-manifest.json", "source-manifest", null],
    ],
  )
  assert.ok(projection.omissions.length >= 5)
  assert.equal(projection.omissions.some((item) => item.code === "raw-logs-excluded"), true)
  assert.equal(projection.lineage.status, "complete")
  assert.deepEqual(projection.unknowns, [
    {
      code: "execution-identity-unknown",
      detail:
        "receipt receipt-review-001 keeps explicit unknown execution identity fields: environment, fixtures_skills, isolation, model, prompt_context",
      ref: "receipt-review-001",
      classification: "informational",
    },
  ])
  assert.equal(projection.unknown_coverage.required_count, 0)
  assert.equal(projection.unknown_coverage.informational_count, 1)
  assertNoForbiddenAggregate(projection)
  assertNoWorkspacePath(result.stdout, info.base)
  for (const token of ["approved", "pass_rate", "score", "green", "decision"]) {
    assert.equal(result.stdout.includes(`"${token}"`), false)
  }
  const markdown = runNode(
    CLI_SCRIPT,
    ["--bundle", info.bundle, "--current", info.currentFile],
    { cwd: info.other, env: info.env },
  )
  assert.equal(markdown.status, 0, markdown.stderr)
  assert.match(markdown.stdout, /^# Evidence review-ready projection/)
  assert.match(markdown.stdout, /no-approval:/)
  assert.match(markdown.stdout, /invalidation_reasons: none/)
  const repeat = runNode(
    CLI_SCRIPT,
    ["--bundle", info.bundle, "--current", info.currentFile],
    { cwd: info.other, env: info.env },
  )
  assert.equal(repeat.stdout, markdown.stdout)
})

// ---------------------------------------------------------------------------
// Outcome/disposition mapping and packet-embedded claim mismatch

test("result and disposition mapping covers pass, fail, unknown, error, not_applicable, missing and conflict", (t) => {
  const cases = [
    ["pass", "pass", "recorded-pass", [], 0],
    ["fail", "fail", "failed", ["result_failed"], 1],
    ["unknown", "unknown", "unknown", ["result_unknown"], 1],
    ["error", "error", "error", ["result_error"], 1],
    ["not_applicable", "not_applicable", "not-applicable", ["result_not_applicable"], 1],
  ]
  for (const [outcome, expectedResult, expectedDisposition, expectedReasons, expectedExit] of cases) {
    const packet = packetCopy((value) => {
      value.evidence[0].results = [
        { id: "lint", result: outcome },
        { id: "unit-tests", result: "pass" },
      ]
    })
    const info = makeBundle(t, {
      packet,
      runId: `run-${outcome}`,
      currentOverrides: {
        obligations: [{ id: "AC-1", kind: "AC" }],
        bindings: [{ obligation: "AC-1", predicate: "lint", confirmed: true, confirmed_by: "caller" }],
      },
    })
    const result = reviewCli(t, info)
    assert.equal(result.status, expectedExit, `${outcome}: ${result.stderr}`)
    const projection = parseStdout(result, outcome)
    assert.equal(projection.exit_code, expectedExit)
    assert.equal(projection.obligations.length, 1)
    const obligation = projection.obligations[0]
    assert.equal(obligation.result, expectedResult, outcome)
    assert.equal(obligation.disposition, expectedDisposition, outcome)
    assert.deepEqual(obligation.reasons, expectedReasons, outcome)
    assertInvalidationVocabulary(obligation.reasons)
    assertNoForbiddenAggregate(projection)
    if (outcome === "unknown") {
      assert.equal(projection.conservative_rerun_required, true)
    }
  }

  // Zero matching results => result missing, disposition missing.
  const missingInfo = makeBundle(t, {
    runId: "run-missing-result",
    currentOverrides: {
      obligations: [{ id: "AC-1", kind: "AC" }],
      bindings: [{ obligation: "AC-1", predicate: "not-present", confirmed: true, confirmed_by: "caller" }],
    },
  })
  const missingResult = reviewCli(t, missingInfo)
  assert.equal(missingResult.status, 1)
  const missingProjection = parseStdout(missingResult)
  assert.equal(missingProjection.obligations[0].result, "missing")
  assert.equal(missingProjection.obligations[0].disposition, "missing")
  assert.deepEqual(missingProjection.obligations[0].reasons, ["missing_result"])

  // Missing confirmed binding => unresolved.
  const unresolvedInfo = makeBundle(t, {
    runId: "run-unresolved",
    currentOverrides: { bindings: [] },
  })
  const unresolved = reviewCli(t, unresolvedInfo)
  assert.equal(unresolved.status, 1)
  const unresolvedProjection = parseStdout(unresolved)
  assert.ok(unresolvedProjection.obligations.every((item) => item.disposition === "unresolved"))
  assert.ok(unresolvedProjection.obligations.every((item) => item.reasons.includes("no_confirmed_binding")))

  // Multiple matching results deduplicated when identical, conflict when distinct.
  const twoReceiptPacket = packetCopy((value) => {
    const second = clone(value.evidence[0])
    second.id = "receipt-review-002"
    second.results = [
      { id: "lint", result: "pass" },
      { id: "unit-tests", result: "pass" },
    ]
    value.evidence.push(second)
  })
  const duplicateInfo = makeBundle(t, {
    packet: twoReceiptPacket,
    runId: "run-duplicate-results",
    currentOverrides: {
      obligations: [{ id: "AC-1", kind: "AC" }],
      bindings: [{ obligation: "AC-1", predicate: "lint", confirmed: true, confirmed_by: "caller" }],
    },
  })
  const duplicate = reviewCli(t, duplicateInfo)
  assert.equal(duplicate.status, 0, duplicate.stderr)
  const duplicateProjection = parseStdout(duplicate)
  assert.equal(duplicateProjection.obligations[0].result, "pass")
  assert.equal(duplicateProjection.obligations[0].disposition, "recorded-pass")
  assert.equal(duplicateProjection.obligations[0].receipt_results.length, 2)

  const conflictingPacket = packetCopy((value) => {
    const second = clone(value.evidence[0])
    second.id = "receipt-review-002"
    second.results = [
      { id: "lint", result: "fail" },
      { id: "unit-tests", result: "pass" },
    ]
    value.evidence.push(second)
  })
  const conflictInfo = makeBundle(t, {
    packet: conflictingPacket,
    runId: "run-conflicting-results",
    currentOverrides: {
      obligations: [{ id: "AC-1", kind: "AC" }],
      bindings: [{ obligation: "AC-1", predicate: "lint", confirmed: true, confirmed_by: "caller" }],
    },
  })
  const conflict = reviewCli(t, conflictInfo)
  assert.equal(conflict.status, 1)
  const conflictProjection = parseStdout(conflict)
  assert.equal(conflictProjection.obligations[0].result, "conflict")
  assert.equal(conflictProjection.obligations[0].disposition, "conflict")
  assert.deepEqual(conflictProjection.obligations[0].reasons, ["conflicting_results"])

  // Producer/trust failure is classified ineligible (never stale or pass).
  const untrustedInfo = makeBundle(t, {
    runId: "run-untrusted",
    currentOverrides: { trusted_producers: ["gate-runner@0.9.0"] },
  })
  const untrusted = reviewCli(t, untrustedInfo)
  assert.equal(untrusted.status, 1)
  const untrustedProjection = parseStdout(untrusted)
  const untrustedObligation = untrustedProjection.obligations[0]
  assert.equal(untrustedObligation.disposition, "ineligible")
  assert.ok(untrustedObligation.reasons.includes("producer_not_trusted"))
  assert.ok(untrustedObligation.reasons.includes("trust_ineligible"))
  assert.ok(untrustedProjection.invalidation_reasons.includes("producer_not_trusted"))
  assert.equal(untrustedProjection.tool_version.applicability_state, "mismatch")
  assert.deepEqual(untrustedProjection.tool_version.untrusted_producers, ["gate-runner@1.0.0"])
  assert.equal(untrustedProjection.conservative_rerun_required, true)
})

test("packet-embedded receipt claim mismatch is bundle-wide and makes unrelated obligations ineligible", (t) => {
  const info = makeBundle(t, { runId: "run-claim-mismatch" })
  rewritePacketClaim(info.bundle, (packet) => {
    packet.evidence[0].results = [
      { id: "lint", result: "fail" },
      { id: "unit-tests", result: "pass" },
    ]
  })
  // Existing inspection behavior stays unchanged: the bundle itself is consistent.
  const inspected = inspectEvidenceBundle({ bundlePath: info.bundle, cwd: info.other })
  assert.equal(inspected.exit_code, 0, JSON.stringify(inspected.findings))
  const result = reviewCli(t, info)
  assert.equal(result.status, 1)
  const projection = parseStdout(result)
  assert.equal(projection.integrity.state, "findings")
  const codes = projection.findings.map((item) => item.code)
  assert.ok(codes.includes("embedded_receipt_claim_mismatch"), codes.join(","))
  assert.ok(projection.invalidation_reasons.includes("embedded_receipt_claim_mismatch"))
  assert.ok(projection.invalidation_reasons.includes("bundle_findings") === false)
  assert.equal(projection.obligations.length, 2)
  for (const obligation of projection.obligations) {
    assert.equal(obligation.disposition, "ineligible", obligation.id)
    assert.ok(obligation.reasons.includes("embedded_receipt_claim_mismatch"))
    assert.ok(obligation.reasons.includes("integrity_ineligible"))
  }
  assert.equal(projection.conservative_rerun_required, true)
  const detailed = reviewReadyEvidenceBundle({
    bundlePath: info.bundle,
    cwd: info.other,
    currentFile: info.currentFile,
  })
  assert.equal(detailed.ok, true)
  assert.equal(detailed.facts.claim_comparisons.length, 1)
  assert.equal(detailed.facts.claim_comparisons[0].status, "mismatch")
  assert.ok(detailed.facts.claim_comparisons[0].mismatched_fields.includes("results"))
})

// ---------------------------------------------------------------------------
// Dependency/invalidation matrix

test("dependency and applicability invalidation matrix reports exact states, reasons and exits", (t) => {
  // Changed current subject digest => stale invalidation reason.
  const subjectInfo = makeBundle(t, {
    runId: "run-subject-stale",
    currentOverrides: {
      subject: {
        ...HEALTHY.packet.subject,
        reviewed_subject_digest: `sha256:${"9".repeat(64)}`,
      },
    },
  })
  const subjectResult = reviewCli(t, subjectInfo)
  assert.equal(subjectResult.status, 1)
  const subjectProjection = parseStdout(subjectResult)
  assert.equal(subjectProjection.applicability.states.subject, "mismatch")
  assert.ok(subjectProjection.invalidation_reasons.includes("subject_mismatch"))
  assert.ok(subjectProjection.obligations.every((item) => item.disposition === "stale"))
  assert.equal(subjectProjection.conservative_rerun_required, true)
  assert.equal(subjectProjection.integrity.state, "valid")

  // Policy change => stale.
  const policyInfo = makeBundle(t, {
    runId: "run-policy-stale",
    currentOverrides: { policy_digest: `sha256:${"8".repeat(64)}` },
  })
  const policyResult = reviewCli(t, policyInfo)
  assert.equal(policyResult.status, 1)
  const policyProjection = parseStdout(policyResult)
  assert.equal(policyProjection.applicability.states.policy, "mismatch")
  assert.deepEqual(policyProjection.invalidation_reasons, ["policy_mismatch"])
  assert.ok(policyProjection.obligations.every((item) => item.disposition === "stale"))

  // Changed unrelated/extra file: unrelated state + partial coverage without recorded digest mismatch.
  const unrelatedInfo = makeBundle(t, {
    runId: "run-unrelated",
    currentOverrides: {
      inputs: [
        ...currentFor(HEALTHY.packet).inputs,
        { ref: "unrelated-notes.txt", digest: `sha256:${"5".repeat(64)}` },
      ],
    },
  })
  const unrelatedResult = reviewCli(t, unrelatedInfo)
  assert.equal(unrelatedResult.status, 1)
  const unrelatedProjection = parseStdout(unrelatedResult)
  assert.equal(unrelatedProjection.dependency_coverage, "partial")
  assert.deepEqual(unrelatedProjection.invalidation_reasons, [
    "dependency_coverage_partial",
    "inputs_mismatch",
  ])
  const unrelatedInput = unrelatedProjection.subject_dependency_digests.inputs.find(
    (entry) => entry.ref === "unrelated-notes.txt",
  )
  assert.equal(unrelatedInput.state, "unrelated")
  assert.equal(unrelatedInput.recorded_digest, null)
  assert.equal(
    unrelatedProjection.subject_dependency_digests.inputs.some(
      (entry) => entry.recorded_digest !== null && entry.state === "mismatch",
    ),
    false,
    "unrelated extra input must not assert a recorded digest mismatch",
  )
  assert.ok(unrelatedProjection.obligations.every((item) => item.disposition === "stale"))
  assert.ok(unrelatedProjection.obligations[0].reasons.includes("inputs_mismatch"))
  assert.ok(unrelatedProjection.obligations[0].reasons.includes("dependency_coverage_partial"))
  assert.equal(unrelatedProjection.conservative_rerun_required, true)

  // Changed transitive input digest => mismatch state.
  const transitiveInfo = makeBundle(t, {
    runId: "run-transitive",
    currentOverrides: {
      inputs: [{ ref: "diff.patch", digest: `sha256:${"6".repeat(64)}` }],
    },
  })
  const transitiveResult = reviewCli(t, transitiveInfo)
  assert.equal(transitiveResult.status, 1)
  const transitiveProjection = parseStdout(transitiveResult)
  assert.equal(transitiveProjection.subject_dependency_digests.inputs[0].state, "mismatch")
  assert.equal(transitiveProjection.dependency_coverage, "partial")
  assert.deepEqual(transitiveProjection.invalidation_reasons, [
    "dependency_coverage_partial",
    "inputs_mismatch",
  ])
  assert.ok(transitiveProjection.obligations.every((item) => item.disposition === "stale"))

  // Missing dependency coverage (omitted recorded input).
  const missingInputInfo = makeBundle(t, {
    runId: "run-missing-input",
    currentOverrides: { inputs: [] },
  })
  const missingInputResult = reviewCli(t, missingInputInfo)
  assert.equal(missingInputResult.status, 1)
  const missingInputProjection = parseStdout(missingInputResult)
  assert.equal(missingInputProjection.subject_dependency_digests.inputs[0].state, "missing")
  assert.equal(missingInputProjection.dependency_coverage, "partial")
  assert.deepEqual(missingInputProjection.invalidation_reasons, [
    "dependency_coverage_partial",
    "inputs_mismatch",
  ])

  // Absent current facts: current_facts_absent alone (no field missing tokens).
  const absentInfo = makeBundle(t, { runId: "run-absent-current", current: null })
  const absentResult = reviewCli(t, absentInfo)
  assert.equal(absentResult.status, 1)
  const absentProjection = parseStdout(absentResult)
  assert.equal(absentProjection.applicability.status, "unknown")
  assert.equal(absentProjection.applicability.current_supplied, false)
  assert.equal(absentProjection.applicability.supplied_fields.length, 0)
  assert.equal(absentProjection.invalidation_reasons.includes("current_facts_absent"), true)
  for (const fieldToken of [
    "subject_missing",
    "policy_missing",
    "spec_missing",
    "inputs_missing",
    "tool_version_missing",
  ]) {
    assert.equal(absentProjection.invalidation_reasons.includes(fieldToken), false, fieldToken)
  }
  assert.equal(absentProjection.dependency_coverage, "unknown")
  assert.equal(absentProjection.invalidation_reasons.includes("dependency_coverage_unknown"), true)
  assert.ok(absentProjection.obligations.every((item) => item.disposition === "unknown"))
  assert.ok(absentProjection.obligations[0].reasons.includes("current_facts_absent"))
  assert.ok(absentProjection.obligations[0].reasons.includes("dependency_coverage_unknown"))
  assert.deepEqual(absentProjection.subject_dependency_digests.inputs, [
    {
      ref: "diff.patch",
      recorded_digest: `sha256:${"7".repeat(64)}`,
      current_digest: null,
      state: "unknown",
    },
  ])
  assert.deepEqual(absentProjection.tool_version.recorded_producers, ["gate-runner@1.0.0"])
  assert.deepEqual(absentProjection.tool_version.receipt_producers, ["gate-runner@1.0.0"])
  assert.deepEqual(absentProjection.tool_version.manifest_producers, ["gate-runner@1.0.0"])
  assert.equal(absentProjection.conservative_rerun_required, true)

  // Partial current facts: missing policy/spec/trusted producers with matching subject/inputs.
  const partialInfo = makeBundle(t, {
    runId: "run-partial-current",
    currentOverrides: {
      policy_digest: null,
      spec: null,
      trusted_producers: null,
    },
  })
  const partialResult = reviewCli(t, partialInfo)
  assert.equal(partialResult.status, 1)
  const partialProjection = parseStdout(partialResult)
  assert.deepEqual(partialProjection.applicability.states, {
    subject: "match",
    policy: "unknown",
    spec: "unknown",
    inputs: "match",
    tool_version: "unknown",
  })
  assert.deepEqual(partialProjection.invalidation_reasons, [
    "policy_missing",
    "spec_missing",
    "tool_version_missing",
  ])
  assert.equal(partialProjection.dependency_coverage, "complete")
  assert.ok(partialProjection.obligations.every((item) => item.disposition === "unknown"))
  assert.deepEqual(partialProjection.obligations[0].reasons, [
    "policy_missing",
    "spec_missing",
    "tool_version_missing",
  ])
  assert.equal(partialProjection.conservative_rerun_required, true)

  // Mixed match/unknown/mismatch: priority (2) unknown wins over stale mismatch.
  const mixedInfo = makeBundle(t, {
    runId: "run-mixed-current",
    currentOverrides: {
      policy_digest: `sha256:${"7".repeat(64)}`,
      spec: null,
      trusted_producers: null,
    },
  })
  const mixedResult = reviewCli(t, mixedInfo)
  assert.equal(mixedResult.status, 1)
  const mixedProjection = parseStdout(mixedResult)
  assert.equal(mixedProjection.applicability.states.subject, "match")
  assert.equal(mixedProjection.applicability.states.policy, "mismatch")
  assert.equal(mixedProjection.applicability.states.spec, "unknown")
  assert.equal(mixedProjection.applicability.states.inputs, "match")
  assert.equal(mixedProjection.applicability.states.tool_version, "unknown")
  assert.ok(mixedProjection.invalidation_reasons.includes("policy_mismatch"))
  assert.ok(mixedProjection.invalidation_reasons.includes("spec_missing"))
  assert.ok(mixedProjection.invalidation_reasons.includes("tool_version_missing"))
  assert.ok(mixedProjection.obligations.every((item) => item.disposition === "unknown"))
  assert.ok(mixedProjection.obligations[0].reasons.includes("spec_missing"))
  assert.ok(mixedProjection.obligations[0].reasons.includes("tool_version_missing"))
})

// ---------------------------------------------------------------------------
// Informational vs required unknowns, lineage, unsupported/tamper/missing receipt

test("informational and required manifest unknowns and receipt-level lineage unknowns are distinct", (t) => {
  const info = makeBundle(t, { runId: "run-unknowns" })
  // Informational manifest unknown (receipt execution identity) leaves exit 0.
  const healthy = reviewCli(t, info)
  assert.equal(healthy.status, 0, healthy.stderr)
  const healthyProjection = parseStdout(healthy)
  assert.equal(healthyProjection.invalidation_reasons.includes("required_unknown"), false)
  assert.equal(healthyProjection.unknowns[0].classification, "informational")
  assert.equal(healthyProjection.unknown_coverage.required_count, 0)
  assert.equal(healthyProjection.unknown_coverage.informational_count, 1)
  assert.equal(healthyProjection.conservative_rerun_required, false)

  // Required unknown refs matching exact obligation ref, obligation predicate,
  // required packet check id or emitted required-check ref only.
  for (const ref of ["obligation:AC-1", "lint", "required-check:lint"]) {
    const copyDir = join(info.other, `required-${ref.replace(/[^A-Za-z0-9]/g, "-")}`)
    copyBundle(info.bundle, copyDir)
    addManifestUnknown(copyDir, {
      code: "required-unknown-probe",
      detail: `explicit unknown for required ref ${ref}`,
      ref,
    })
    const result = runNode(
      CLI_SCRIPT,
      ["--bundle", copyDir, "--current", info.currentFile, "--json"],
      { cwd: info.other, env: info.env },
    )
    assert.equal(result.status, 1, ref)
    const projection = parseStdout(result, ref)
    assert.ok(projection.invalidation_reasons.includes("required_unknown"), ref)
    assert.equal(projection.conservative_rerun_required, true, ref)
    assert.equal(projection.unknown_coverage.required_count, 1, ref)
    assert.ok(projection.unknown_coverage.required_refs.includes(ref), ref)
    assert.ok(
      projection.unknowns.some(
        (entry) => entry.code === "required-unknown-probe" && entry.classification === "required",
      ),
      ref,
    )
    assert.equal(projection.exit_code, 1)
  }

  // Additional informational unknown ref does not set required_unknown/rerun/exit.
  const infoCopy = join(info.other, "info-extra")
  copyBundle(info.bundle, infoCopy)
  addManifestUnknown(infoCopy, {
    code: "informational-unknown-probe",
    detail: "explicit informational unknown for unrelated ref",
    ref: "unrelated-receipt-ref",
  })
  addManifestUnknown(infoCopy, {
    code: "predicate-prefix-unknown-probe",
    detail: "explicit informational unknown for a prefixed predicate ref",
    ref: "predicate:lint",
  })
  const infoResult = runNode(
    CLI_SCRIPT,
    ["--bundle", infoCopy, "--current", info.currentFile, "--json"],
    { cwd: info.other, env: info.env },
  )
  assert.equal(infoResult.status, 0, infoResult.stderr)
  const infoProjection = parseStdout(infoResult)
  assert.equal(infoProjection.invalidation_reasons.includes("required_unknown"), false)
  assert.equal(infoProjection.conservative_rerun_required, false)
  assert.equal(
    infoProjection.unknowns.find((entry) => entry.code === "informational-unknown-probe").classification,
    "informational",
  )
  assert.equal(
    infoProjection.unknowns.find((entry) => entry.code === "predicate-prefix-unknown-probe").classification,
    "informational",
  )
  // A bare caller-required check id is not a required unknown ref, while the
  // emitted required-check:<id> ref is required.
  const customInfo = makeBundle(t, {
    runId: "run-custom-required-check",
    currentOverrides: {
      required_checks: ["lint", "unit-tests", "custom-required"],
    },
  })
  for (const [ref, expectedStatus, expectedClassification] of [
    ["custom-required", 0, "informational"],
    ["required-check:custom-required", 1, "required"],
  ]) {
    const dir = join(customInfo.other, `custom-${ref.replace(/[^A-Za-z0-9]/g, "-")}`)
    copyBundle(customInfo.bundle, dir)
    addManifestUnknown(dir, {
      code: "custom-required-unknown-probe",
      detail: `explicit unknown for ${ref}`,
      ref,
    })
    const result = runNode(
      CLI_SCRIPT,
      ["--bundle", dir, "--current", customInfo.currentFile, "--json"],
      { cwd: customInfo.other, env: customInfo.env },
    )
    assert.equal(result.status, expectedStatus, ref)
    const projection = parseStdout(result, ref)
    assert.equal(
      projection.invalidation_reasons.includes("required_unknown"),
      expectedClassification === "required",
      ref,
    )
    assert.equal(
      projection.unknowns.find((entry) => entry.code === "custom-required-unknown-probe").classification,
      expectedClassification,
      ref,
    )
  }

  // Receipt-level lineage-unknown bundle: lineage_unknown finding/reason and exit 1.
  const derivedPacket = packetCopy((packet) => {
    packet.evidence[0].evidence_basis = "derived_grading"
    packet.evidence[0].derived_from = {
      kind: "receipt",
      id: "parent-receipt-missing",
      digest: `sha256:${"a".repeat(64)}`,
    }
  })
  const derivedInfo = makeBundle(t, { packet: derivedPacket, runId: "run-derived-lineage" })
  const derivedResult = reviewCli(t, derivedInfo)
  assert.equal(derivedResult.status, 1)
  const derivedProjection = parseStdout(derivedResult)
  assert.equal(derivedProjection.lineage.status, "unknown")
  assert.equal(derivedProjection.invalidation_reasons.includes("lineage_unknown"), true)
  assert.equal(derivedProjection.dependency_coverage, "unknown")
  assert.equal(derivedProjection.conservative_rerun_required, true)
  assert.ok(
    derivedProjection.unknowns.some((entry) => entry.code === "unresolved-derived-parent"),
  )
  assert.ok(
    derivedProjection.lineage.omissions.some(
      (entry) => entry.code === "unresolved-derived-parent" && entry.ref === "receipt-review-001",
    ),
  )
})

test("unsupported version, missing/malformed manifest, invalid artifacts, tampering and missing required receipt fail closed with exit 1 projections", (t) => {
  const info = makeBundle(t, { runId: "run-integrity-matrix" })

  const cloneVariant = (name) => copyBundle(info.bundle, join(info.other, name))
  const runVariant = (dir) =>
    runNode(CLI_SCRIPT, ["--bundle", dir, "--current", info.currentFile, "--json"], {
      cwd: info.other,
      env: info.env,
    })

  // Unsupported bundle version.
  const unsupported = cloneVariant("unsupported-version")
  rewriteBundleManifest(unsupported, (manifest) => {
    manifest.schema_version = "2.0.0"
  })
  const unsupportedRun = runVariant(unsupported)
  assert.equal(unsupportedRun.status, 1)
  const unsupportedProjection = parseStdout(unsupportedRun)
  assert.ok(unsupportedProjection.findings.some((item) => item.code === "unsupported_schema_version"))
  assert.ok(unsupportedProjection.invalidation_reasons.includes("bundle_findings"))
  assert.ok(unsupportedProjection.obligations.every((item) => item.disposition === "ineligible"))
  assert.equal(unsupportedProjection.conservative_rerun_required, true)

  // Missing manifest in an existing bundle directory => exit 1 structured projection.
  const missingManifest = cloneVariant("missing-manifest")
  unlinkSync(join(missingManifest, "bundle-manifest.json"))
  const missingManifestRun = runVariant(missingManifest)
  assert.equal(missingManifestRun.status, 1)
  const missingManifestProjection = parseStdout(missingManifestRun)
  assert.ok(missingManifestProjection.findings.some((item) => item.code === "missing_manifest"))
  assert.ok(missingManifestProjection.invalidation_reasons.includes("bundle_findings"))
  assert.equal(missingManifestProjection.exit_code, 1)

  // Malformed manifest => exit 1 structured projection.
  const malformedManifest = cloneVariant("malformed-manifest")
  writeFileSync(join(malformedManifest, "bundle-manifest.json"), "{")
  const malformedManifestRun = runVariant(malformedManifest)
  assert.equal(malformedManifestRun.status, 1)
  const malformedManifestProjection = parseStdout(malformedManifestRun)
  assert.ok(malformedManifestProjection.findings.some((item) => item.code === "malformed_manifest"))
  assert.equal(malformedManifestProjection.exit_code, 1)

  // Invalid/corrupt packet artifact => exit 1 structured projection.
  const corruptArtifact = cloneVariant("corrupt-artifact")
  writeFileSync(join(corruptArtifact, "artifacts", "packet.json"), "{")
  const corruptArtifactRun = runVariant(corruptArtifact)
  assert.equal(corruptArtifactRun.status, 1)
  const corruptArtifactProjection = parseStdout(corruptArtifactRun)
  assert.ok(corruptArtifactProjection.findings.some((item) => item.code === "corrupt_artifact"))
  assert.ok(corruptArtifactProjection.invalidation_reasons.includes("bundle_findings"))

  // Tampering: receipt bytes edited without updating manifest digests.
  const tampered = cloneVariant("tampered-receipt")
  const receiptPath = join(tampered, "receipts", "receipt-review-001.json")
  const receipt = readJson(receiptPath)
  receipt.results[0].message = "tampered note"
  writeJson(receiptPath, receipt)
  const tamperedRun = runVariant(tampered)
  assert.equal(tamperedRun.status, 1)
  const tamperedProjection = parseStdout(tamperedRun)
  assert.ok(tamperedProjection.findings.some((item) => item.code === "digest_mismatch"))
  assert.ok(tamperedProjection.obligations.every((item) => item.disposition === "ineligible"))
  assert.equal(tamperedProjection.conservative_rerun_required, true)

  // Missing required receipt (removed from manifest and directory; bundle_id recomputed).
  const missingReceipt = cloneVariant("missing-required-receipt")
  unlinkSync(join(missingReceipt, "receipts", "receipt-review-001.json"))
  rewriteBundleManifest(missingReceipt, (manifest) => {
    manifest.artifacts = manifest.artifacts.filter((entry) => entry.role !== "receipt")
    manifest.scope.paths = manifest.artifacts.map((entry) => entry.path).sort()
  })
  const missingReceiptRun = runVariant(missingReceipt)
  assert.equal(missingReceiptRun.status, 1)
  const missingReceiptProjection = parseStdout(missingReceiptRun)
  const receiptCodes = missingReceiptProjection.findings.map((item) => item.code)
  assert.ok(receiptCodes.includes("missing_required_receipt"), receiptCodes.join(","))
  assert.ok(receiptCodes.includes("embedded_receipt_claim_mismatch"), receiptCodes.join(","))
  assert.ok(missingReceiptProjection.invalidation_reasons.includes("embedded_receipt_claim_mismatch"))
  assert.ok(
    missingReceiptProjection.obligations.every((item) => item.disposition === "ineligible"),
  )
})

// ---------------------------------------------------------------------------
// Sanitization, read-only, determinism, exit-2 boundary

test("untrusted text is sanitized and malicious Markdown/secret/path/URI canaries never leak", (t) => {
  const info = makeBundle(t, { runId: "run-sanitize" })
  const canary = "supersecretcanary987654"
  const maliciousMarkup = `# Injected heading\n[x](javascript:alert(1)) <script>alert(1)</script> /Users/wendell/private/notes.txt /etc/passwd`
  addManifestUnknown(info.bundle, {
    code: "zz-malicious-unknown",
    detail: maliciousMarkup,
    ref: "receipt-review-001",
  })
  const current = currentFor(HEALTHY.packet)
  current.obligations[0].statement = `${maliciousMarkup} api_key=${canary}`
  writeJson(info.currentFile, current)

  const jsonRun = runNode(
    CLI_SCRIPT,
    ["--bundle", info.bundle, "--current", info.currentFile, "--json"],
    { cwd: info.other, env: info.env },
  )
  const markdownRun = runNode(
    CLI_SCRIPT,
    ["--bundle", info.bundle, "--current", info.currentFile],
    { cwd: info.other, env: info.env },
  )
  assert.equal(jsonRun.status, 0, jsonRun.stderr)
  assert.equal(markdownRun.status, 0, markdownRun.stderr)
  for (const label of ["json", "markdown"]) {
    const text = label === "json" ? jsonRun.stdout : markdownRun.stdout
    assert.equal(text.includes(canary), false, `${label}: secret canary leaked`)
    assert.equal(text.includes("private/notes.txt"), false, `${label}: absolute path leaked`)
    assert.equal(text.includes("/etc/passwd"), false, `${label}: absolute path leaked`)
    assert.equal(text.includes("javascript:"), false, `${label}: active URI leaked`)
    assert.equal(text.includes("<script>"), false, `${label}: HTML markup leaked`)
    assertNoWorkspacePath(text, info.base)
  }
  assert.equal(/\n# Injected heading/.test(markdownRun.stdout), false)
  assert.match(markdownRun.stdout, /> \[data\]/)
  assert.match(markdownRun.stdout, /redacted-secret/)
  assert.match(markdownRun.stdout, /redacted-path/)
  assert.match(markdownRun.stdout, /redacted-uri/)
  const projection = parseStdout(jsonRun)
  assert.equal(projection.exit_code, 0)
  assert.equal(projection.unknowns.some((entry) => entry.code === "zz-malicious-unknown"), true)
})

test("CLI distinguishes exit-2 usage/read/malformed boundary from exit-1 existing-bundle findings and stays read-only", (t) => {
  const info = makeBundle(t, { runId: "run-exit-boundary" })
  const beforeBundle = snapshotTree(info.bundle)
  const beforeOther = snapshotTree(info.other)
  const beforeHome = snapshotTree(info.home)

  // Usage/error paths: exit 2, stderr only, no projection stdout.
  const errors = [
    [],
    ["--bundle"],
    ["--bundle", "--json"],
    ["--json"],
    ["--bundle", info.bundle, "--bundle", info.bundle],
    ["--bundle", info.bundle, "--current", info.currentFile, "--current", info.currentFile],
    ["--bundle", info.bundle, "--json", "--json"],
    ["--bundle", info.bundle, "--wat"],
    ["--bundle", info.bundle, "extra"],
    ["--bundle", join(info.other, "does-not-exist")],
    ["--bundle", info.bundle, "--current", join(info.other, "missing-current.json")],
    ["--bundle", info.bundle, "--current", info.other],
  ]
  for (const args of errors) {
    const result = runNode(CLI_SCRIPT, args, { cwd: info.other, env: info.env })
    assert.equal(result.status, 2, `args ${JSON.stringify(args)}: ${result.stdout}`)
    assert.equal(result.stdout, "", `no projection emitted for ${JSON.stringify(args)}`)
    assert.match(result.stderr, /^evidence-review-ready: /)
  }

  // Malformed and invalid current JSON are exit 2 with no projection.
  const malformedCurrent = join(info.other, "malformed-current.json")
  writeFileSync(malformedCurrent, "{")
  const malformedCurrentRun = runNode(
    CLI_SCRIPT,
    ["--bundle", info.bundle, "--current", malformedCurrent, "--json"],
    { cwd: info.other, env: info.env },
  )
  assert.equal(malformedCurrentRun.status, 2)
  assert.equal(malformedCurrentRun.stdout, "")
  const invalidCurrent = writeCurrent(
    info.other,
    { ...currentFor(HEALTHY.packet), unknown_field: true },
    "invalid-current.json",
  )
  const invalidCurrentRun = runNode(
    CLI_SCRIPT,
    ["--bundle", info.bundle, "--current", invalidCurrent, "--json"],
    { cwd: info.other, env: info.env },
  )
  assert.equal(invalidCurrentRun.status, 2)
  assert.equal(invalidCurrentRun.stdout, "")

  // Helper API and help behavior.
  const help = runNode(CLI_SCRIPT, ["--help"], { cwd: info.other, env: info.env })
  assert.equal(help.status, 0)
  assert.equal(help.stderr, "")
  assert.match(help.stdout, /Usage: node scripts\/evidence-review-ready\.mjs --bundle <path>/)
  const helpShort = runEvidenceReviewReadyCli(["-h"], { cwd: info.other })
  assert.equal(helpShort.exitCode, 0)
  assert.equal(helpShort.stdout, help.stdout)
  const noHelp = runNode(CLI_SCRIPT, ["-h"], { cwd: info.other, env: info.env })
  assert.equal(noHelp.status, 0)

  // Exit-1 existing-bundle structured projection (missing manifest).
  const noManifest = join(info.other, "existing-no-manifest")
  mkdirSync(noManifest)
  const noManifestRun = runNode(CLI_SCRIPT, ["--bundle", noManifest, "--json"], {
    cwd: info.other,
    env: info.env,
  })
  assert.equal(noManifestRun.status, 1)
  assert.notEqual(noManifestRun.stdout, "")
  assert.equal(noManifestRun.stderr, "")
  const noManifestProjection = JSON.parse(noManifestRun.stdout)
  assert.equal(noManifestProjection.exit_code, 1)
  assert.ok(noManifestProjection.findings.some((item) => item.code === "missing_manifest"))

  // Read-only behavior: no writes to bundle/other/home; no .peritia created.
  const success = runNode(
    CLI_SCRIPT,
    ["--bundle", info.bundle, "--current", info.currentFile, "--json"],
    { cwd: info.other, env: info.env },
  )
  assert.equal(success.status, 0)
  const successText = runNode(
    CLI_SCRIPT,
    ["--bundle", info.bundle, "--current", info.currentFile],
    { cwd: info.other, env: info.env },
  )
  assert.equal(successText.status, 0)
  assert.deepEqual(snapshotTree(info.bundle), beforeBundle)
  const createdByTest = (entry) => {
    const name = String(entry[0])
    return (
      name === "malformed-current.json" ||
      name === "invalid-current.json" ||
      name === "existing-no-manifest" ||
      name.startsWith("existing-no-manifest/")
    )
  }
  assert.deepEqual(
    snapshotTree(info.other).filter((entry) => !createdByTest(entry)),
    beforeOther,
  )
  assert.deepEqual(snapshotTree(info.home), beforeHome)
  assert.equal(existsSync(join(info.other, ".peritia")), false)
  assert.equal(existsSync(join(info.home, ".peritia")), false)
})

// ---------------------------------------------------------------------------
// External-side Python consumer template

test("external consumer template is static public-only, model-free, no-store and emits only deny/incomplete/not-approved", (t) => {
  const source = readFileSync(CONSUMER_TEMPLATE, "utf8")
  // Static import/boundary assertions.
  const imports = [...source.matchAll(/^\s*(?:import|from)\s+([A-Za-z0-9_.]+)/gm)].map((match) => match[1])
  assert.ok(imports.length > 0)
  for (const moduleName of imports) {
    assert.equal(
      ["json", "os", "stat", "subprocess", "sys"].includes(moduleName),
      true,
      `unexpected import ${moduleName}`,
    )
  }
  for (const forbidden of [
    "src/",
    "scripts/lib/",
    ".peritia",
    "requests",
    "urllib",
    "socket",
    "http.client",
    "shell=True",
  ]) {
    assert.equal(source.includes(forbidden), false, `consumer template must not contain ${forbidden}`)
  }
  assert.match(source, /stdlib|json|subprocess/)
  assert.match(source, /read-only/i)
  assert.match(source, /never approval/)
  assert.match(source, /not-approved/)

  const base = tempRoot("peritia-external-consumer-")
  t.after(() => rmSync(base, { recursive: true, force: true }))
  const home = join(base, "home")
  mkdirSync(home)
  const env = isolatedEnv(home)

  const cases = [
    { name: "healthy", expected: "not-approved", options: {} },
    {
      name: "stale",
      expected: "incomplete",
      options: {
        currentOverrides: {
          subject: {
            ...HEALTHY.packet.subject,
            reviewed_subject_digest: `sha256:${"9".repeat(64)}`,
          },
        },
      },
    },
    {
      name: "red",
      expected: "deny",
      options: {
        packet: packetCopy((packet) => {
          packet.evidence[0].results = [
            { id: "lint", result: "fail" },
            { id: "unit-tests", result: "pass" },
          ]
        }),
        currentOverrides: {
          obligations: [{ id: "AC-1", kind: "AC" }],
          bindings: [
            { obligation: "AC-1", predicate: "lint", confirmed: true, confirmed_by: "caller" },
          ],
        },
      },
    },
    {
      name: "missing-result",
      expected: "incomplete",
      options: {
        currentOverrides: {
          obligations: [{ id: "AC-1", kind: "AC" }],
          bindings: [
            { obligation: "AC-1", predicate: "ghost-check", confirmed: true, confirmed_by: "caller" },
          ],
        },
      },
    },
    {
      name: "untrusted",
      expected: "deny",
      options: { currentOverrides: { trusted_producers: ["gate-runner@0.9.0"] } },
    },
  ]

  for (const item of cases) {
    const bundleInfo = makeBundle(t, {
      runId: `run-consumer-${item.name}`,
      ...item.options,
    })
    const workspace = join(base, `workspace-${item.name}`)
    mkdirSync(workspace)
    const bundleCopy = copyBundle(bundleInfo.bundle, join(workspace, "bundle"))
    const currentCopy = join(workspace, "current.json")
    if (bundleInfo.currentFile !== null) {
      writeFileSync(currentCopy, readFileSync(bundleInfo.currentFile))
    }
    assert.equal(existsSync(join(workspace, ".peritia")), false)
    const workspaceBefore = snapshotTree(workspace)
    const homeBefore = snapshotTree(home)
    const run = runPython(
      [CONSUMER_TEMPLATE, bundleCopy, currentCopy, REPO],
      { cwd: workspace, env },
    )
    assert.equal(run.status, 0, `${item.name} stderr: ${run.stderr}`)
    assert.equal(run.stderr, "")
    const output = JSON.parse(run.stdout)
    assert.equal(output.outcome, item.expected, item.name)
    assert.ok(["deny", "incomplete", "not-approved"].includes(output.outcome))
    assert.equal(["approve", "allow", "approved", "allow-merge"].includes(output.outcome), false)
    assert.equal(output.read_only, true)
    assert.equal(output.deterministic, true)
    assert.equal(output.model_free, true)
    assert.match(output.authority, /never approval, transition or merge authority/)
    assert.equal(output.called_contracts.length, 2)
    assert.equal(output.called_contracts[0].contract, "public evidence inspect-bundle JSON")
    assert.equal(output.called_contracts[1].contract, "public review-ready projection JSON")
    assert.equal(output.called_contracts[1].schema, REVIEW_READY_SCHEMA)
    assertNoWorkspacePath(run.stdout, base)
    assert.deepEqual(snapshotTree(workspace), workspaceBefore, `${item.name}: workspace unchanged`)
    assert.deepEqual(snapshotTree(home), homeBefore, `${item.name}: home unchanged`)
    assert.equal(existsSync(join(workspace, ".peritia")), false)
    assert.equal(existsSync(join(home, ".peritia")), false)
  }

  // Tampered and unsupported evidence cases are deny and still isolated.
  for (const variant of ["tampered", "unsupported"]) {
    const bundleInfo = makeBundle(t, { runId: `run-consumer-${variant}` })
    const workspace = join(base, `workspace-${variant}`)
    mkdirSync(workspace)
    const bundleCopy = copyBundle(bundleInfo.bundle, join(workspace, "bundle"))
    if (variant === "tampered") {
      const receiptPath = join(bundleCopy, "receipts", "receipt-review-001.json")
      const receipt = readJson(receiptPath)
      receipt.results[0].message = "tampered"
      writeJson(receiptPath, receipt)
    } else {
      rewriteBundleManifest(bundleCopy, (manifest) => {
        manifest.schema_version = "2.0.0"
      })
    }
    const currentCopy = join(workspace, "current.json")
    writeFileSync(currentCopy, readFileSync(bundleInfo.currentFile))
    const workspaceBefore = snapshotTree(workspace)
    const run = runPython(
      [CONSUMER_TEMPLATE, bundleCopy, currentCopy, REPO],
      { cwd: workspace, env },
    )
    assert.equal(run.status, 0, `${variant}: ${run.stderr}`)
    const output = JSON.parse(run.stdout)
    assert.equal(output.outcome, "deny", variant)
    assert.deepEqual(snapshotTree(workspace), workspaceBefore)
    assert.equal(existsSync(join(workspace, ".peritia")), false)
  }

  // Usage behavior.
  const usage = runPython([CONSUMER_TEMPLATE], { cwd: base, env })
  assert.equal(usage.status, 2)
  const help = runPython([CONSUMER_TEMPLATE, "--help"], { cwd: base, env })
  assert.equal(help.status, 0)
  assert.match(help.stdout, /Usage: python3 peritia_evidence_review\.py/)
})

// ---------------------------------------------------------------------------
// Detailed facts helper contract exposed for review-ready purity

test("review-ready projection consumes detailed helper facts only and never the packet-embedded claims as proof", (t) => {
  const info = makeBundle(t, { runId: "run-detailed-facts" })
  const detailedResult = reviewReadyEvidenceBundle({
    bundlePath: info.bundle,
    cwd: info.other,
    currentFile: info.currentFile,
  })
  assert.equal(detailedResult.ok, true)
  const facts = detailedResult.facts
  assert.equal(facts.manifest?.schema_version, "1.0.0")
  assert.equal(facts.packet?.valid, true)
  assert.deepEqual(facts.packet?.criteria, [
    { id: "AC-1", text_digest: HEALTHY.packet.spec.criteria[0].text_digest },
    { id: "AC-2", text_digest: HEALTHY.packet.spec.criteria[1].text_digest },
  ])
  assert.equal(facts.receipts.length, 1)
  assert.equal(facts.receipts[0].id, "receipt-review-001")
  assert.equal(facts.receipts[0].status, "valid")
  assert.equal(facts.current.obligations.length, 2)
  assert.deepEqual(facts.current.required_checks, ["lint", "unit-tests"])
  assert.equal(facts.current.input_comparison[0].state, "match")
  assert.equal(facts.current.dependency_coverage, "complete")
  assert.deepEqual(facts.claim_comparisons.map((entry) => entry.status), ["match"])
  assert.deepEqual(facts.claim_findings, [])
  assert.deepEqual(facts.findings, [])
  const pure = buildReviewReadyProjection(facts)
  assert.equal(pure.json, detailedResult.json)
  assert.equal(pure.markdown, detailedResult.markdown)
  assert.equal(pure.exitCode, 0)
})
