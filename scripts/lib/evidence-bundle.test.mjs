// evidence-bundle.test.mjs — model-free tests for SPEC-0223 portable evidence
// bundle manifest, explicit allowlisted export and read-only inspection.
//
// All fixtures live under isolated OS temp directories and are removed after
// each test. No model, network, paid draw, repository write or global state is
// used. Tests cover schema/runtime parity, separate-workspace round-trip,
// no-rehash/no-trust-uplift, the full negative/tamper/omission/version/path/
// lineage/current-fact/export-interruption-race/secret-canary matrix, and the
// deterministic CLI JSON/text result contract.

import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import * as nodeFs from "node:fs"
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, relative, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"
import {
  BUNDLE_AUTHORIZATION,
  BUNDLE_MANIFEST_FILE,
  BUNDLE_RESULT_SCHEMA,
  MAX_BUNDLE_ARTIFACT_BYTES,
  MAX_BUNDLE_ENTRIES,
  MAX_BUNDLE_MANIFEST_BYTES,
  MAX_BUNDLE_TOTAL_BYTES,
  buildBundleManifest,
  bundleErrorResult,
  canonicalJsonDigestOf,
  computeBundleId,
  emptyBundleCurrent,
  exactBytesDigestOf,
  findSensitiveContent,
  inspectBundleFacts,
  inspectBundleFactsDetailed,
  renderBundleResult,
  validateBundleManifest,
  verifyBundleId,
} from "../../src/capabilities/evidence/bundle.ts"
import {
  exportEvidenceBundle,
  inspectEvidenceBundle,
} from "../../src/adapters/evidence/bundle-io.ts"
import {
  EVIDENCE_EXPORT_HELP,
  EVIDENCE_INSPECT_BUNDLE_HELP,
  EVIDENCE_VERBS,
} from "../../src/cli/evidence-registry.ts"
import { runEvidenceBundleCli } from "./evidence-bundle.mjs"
import { publishReviewPacket } from "./evidence-store-io.mjs"
import { sanitizeUntrustedText } from "../../src/capabilities/evidence/context.ts"
import { scanForbiddenContent } from "./release-archive.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(HERE, "../..")
const CLI = join(REPO, "bin", "peritia.mjs")
const SCRIPT = join(REPO, "scripts", "evidence-bundle.mjs")
const HEALTHY = JSON.parse(
  readFileSync(join(REPO, "contracts", "review", "fixtures", "healthy-diff.json"), "utf8"),
)
const PARITY = JSON.parse(
  readFileSync(join(REPO, "contracts", "evidence", "fixtures", "bundle-schema-parity.json"), "utf8"),
)
const SCHEMA = JSON.parse(
  readFileSync(join(REPO, "contracts", "evidence", "bundle.schema.json"), "utf8"),
)
const CREATED = "2026-12-19T00:00:00.000Z"

function tempRoot(label = "peritia-evidence-bundle-") {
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

function snapshotTree(dir) {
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

function packetCopy(mutator = null) {
  const packet = JSON.parse(JSON.stringify(HEALTHY.packet))
  if (mutator) mutator(packet)
  return packet
}

function seedProject(t, { runId = "run-1", packet = HEALTHY.packet, collectionStatus = "complete" } = {}) {
  const base = tempRoot("peritia-bundle-project-")
  t.after(() => rmSync(base, { recursive: true, force: true }))
  const project = join(base, "project")
  const other = join(base, "other-workspace")
  mkdirSync(project, { recursive: true })
  mkdirSync(other, { recursive: true })
  const published = publishReviewPacket({
    project,
    packet,
    runId,
    collectionStatus,
  })
  assert.equal(published.ok, true, `publish ${runId}: ${published.detail ?? ""}`)
  const env = isolatedEnv(join(base, "home"))
  return { base, project, other, env, runId, published }
}

function currentFor(packet, overrides = {}) {
  return {
    subject: JSON.parse(JSON.stringify(packet.subject)),
    policy_digest: packet.policy_digest,
    spec: {
      id: packet.spec.id,
      digest: packet.spec.digest,
      scope: [...packet.spec.scope],
    },
    trusted_producers: [packet.evidence[0].producer.name + "@" + packet.evidence[0].producer.version],
    required_checks: packet.checks.filter((check) => check.required).map((check) => check.id),
    authorized_exceptions: [],
    now: CREATED,
    obligations: [{ id: "AC-1", kind: "AC" }],
    bindings: [{ obligation: "AC-1", predicate: "lint", confirmed: true, confirmed_by: "caller" }],
    inputs: JSON.parse(JSON.stringify(packet.evidence[0].inputs)),
    ...overrides,
  }
}

function writeCurrent(dir, current, name = "current.json") {
  const path = join(dir, name)
  writeFileSync(path, JSON.stringify(current, null, 2))
  return path
}

function exportBundle(project, output, runId = "run-1") {
  return exportEvidenceBundle({ project, cwd: project, runId, output })
}

function exportRun(t, options = {}) {
  const seeded = seedProject(t, options)
  const output = join(seeded.other, "bundle")
  const result = exportBundle(seeded.project, output, seeded.runId)
  assert.equal(result.exit_code, 0, JSON.stringify(result.findings))
  return { ...seeded, output, result }
}

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"))
}

function copyBundle(source, target) {
  mkdirSync(target, { recursive: true })
  for (const entry of readdirSync(source, { withFileTypes: true })) {
    const src = join(source, entry.name)
    const dst = join(target, entry.name)
    if (entry.isDirectory()) {
      mkdirSync(dst)
      for (const child of readdirSync(src)) writeFileSync(join(dst, child), readFileSync(join(src, child)))
    } else {
      writeFileSync(dst, readFileSync(src))
    }
  }
  return target
}

function rewriteBundleManifest(bundleDir, mutate) {
  const manifestPath = join(bundleDir, BUNDLE_MANIFEST_FILE)
  const manifest = readJson(manifestPath)
  mutate(manifest)
  manifest.bundle_id = computeBundleId(manifest)
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)
  return manifest
}

function artifactEntryFor(manifest, path) {
  return manifest.artifacts.find((entry) => entry.path === path)
}

function treeContains(dir, needle) {
  let found = false
  const walk = (current) => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      if (found) return
      const full = join(current, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (!entry.isSymbolicLink() && readFileSync(full, "utf8").includes(needle)) found = true
    }
  }
  walk(dir)
  return found
}

function testsNoAbsolutePath(value, base) {
  assert.equal(JSON.stringify(value).includes(base), false, "result must not contain absolute workspace paths")
}

// ---------------------------------------------------------------------------
// Minimal test-only JSON Schema reader for the standard keywords used by the
// published bundle schema (no JSON Schema dependency is added).

function deepEqualJson(left, right) {
  return JSON.stringify(left) === JSON.stringify(right)
}

function schemaTypeMatches(type, value) {
  if (type === "null") return value === null
  if (type === "object") return Boolean(value) && typeof value === "object" && !Array.isArray(value)
  if (type === "array") return Array.isArray(value)
  if (type === "string") return typeof value === "string"
  if (type === "boolean") return typeof value === "boolean"
  if (type === "integer") return typeof value === "number" && Number.isInteger(value)
  if (type === "number") return typeof value === "number" && Number.isFinite(value)
  return false
}

function validateSchemaValue(schemaRoot, node, value) {
  if (node === null || typeof node !== "object") return true
  if (typeof node.$ref === "string") {
    const parts = node.$ref.replace(/^#\//, "").split("/")
    let target = schemaRoot
    for (const part of parts) target = target?.[part]
    return validateSchemaValue(schemaRoot, target, value)
  }
  if (Array.isArray(node.allOf)) {
    if (!node.allOf.every((item) => validateSchemaValue(schemaRoot, item, value))) return false
  }
  if (Array.isArray(node.oneOf)) {
    const matches = node.oneOf.filter((item) => validateSchemaValue(schemaRoot, item, value)).length
    if (matches !== 1) return false
  }
  if (Object.hasOwn(node, "if")) {
    if (validateSchemaValue(schemaRoot, node.if, value)) {
      if (node.then && !validateSchemaValue(schemaRoot, node.then, value)) return false
    } else if (node.else && !validateSchemaValue(schemaRoot, node.else, value)) return false
  }
  if (Object.hasOwn(node, "const") && !deepEqualJson(value, node.const)) return false
  if (Array.isArray(node.enum) && !node.enum.some((item) => deepEqualJson(value, item))) return false
  if (node.type !== undefined) {
    const types = Array.isArray(node.type) ? node.type : [node.type]
    if (!types.some((type) => schemaTypeMatches(type, value))) return false
  }
  if (typeof value === "string") {
    if (typeof node.minLength === "number" && [...value].length < node.minLength) return false
    if (typeof node.pattern === "string" && !new RegExp(node.pattern, "u").test(value)) return false
  }
  if (typeof value === "number") {
    if (typeof node.minimum === "number" && value < node.minimum) return false
  }
  if (Array.isArray(value)) {
    if (typeof node.minItems === "number" && value.length < node.minItems) return false
    if (typeof node.maxItems === "number" && value.length > node.maxItems) return false
    if (node.items === false) {
      if (value.length > 0) return false
    } else if (node.items && typeof node.items === "object") {
      if (!value.every((item) => validateSchemaValue(schemaRoot, node.items, item))) return false
    }
  }
  if (value && typeof value === "object" && !Array.isArray(value)) {
    if (Array.isArray(node.required)) {
      for (const key of node.required) {
        if (!Object.hasOwn(value, key)) return false
      }
    }
    const properties = node.properties ?? {}
    for (const [key, item] of Object.entries(value)) {
      if (Object.hasOwn(properties, key)) {
        if (!validateSchemaValue(schemaRoot, properties[key], item)) return false
      } else if (node.additionalProperties === false) {
        return false
      }
    }
  }
  return true
}

function schemaValid(value) {
  return validateSchemaValue(SCHEMA, SCHEMA, value)
}

// ---------------------------------------------------------------------------
// Schema/runtime parity and pure contract

test("bundle schema/runtime parity fixture matches the published 1.0.0 schema and pure validator", () => {
  assert.equal(PARITY.schema, "evidence-bundle-schema-parity")
  assert.equal(PARITY.schema_version, "1.0.0")
  assert.equal(PARITY.contract, "contracts/evidence/bundle.schema.json")
  assert.equal(SCHEMA.$id, "https://peritia.dev/contracts/evidence/1.0.0/bundle.schema.json")
  assert.equal(SCHEMA.$defs.Digest.properties.algorithm.const, "sha256")
  assert.equal(SCHEMA.$defs.EvidenceBundleManifest.properties.schema_version.const, "1.0.0")
  assert.ok(PARITY.cases.length >= 28)
  const ids = new Set()
  for (const item of PARITY.cases) {
    assert.equal(ids.has(item.id), false, `duplicate parity case ${item.id}`)
    ids.add(item.id)
    assert.equal(schemaValid(item.manifest), item.schema_valid, `${item.id} schema validity`)
    const runtime = validateBundleManifest(item.manifest)
    assert.equal(runtime.ok, item.runtime_valid, `${item.id} runtime validity`)
    const codes = [...new Set(runtime.errors.map((error) => error.code))].sort()
    assert.deepEqual(codes, item.runtime_codes, `${item.id} runtime codes`)
    if (item.boundary === "semantic") {
      assert.equal(item.schema_valid, true, `${item.id} semantic boundary must be schema-valid`)
      assert.equal(item.runtime_valid, false, `${item.id} semantic boundary must be runtime-invalid`)
    }
    if (runtime.ok) {
      assert.ok(runtime.manifest)
    }
  }
  const valid = PARITY.cases.find((item) => item.id === "valid").manifest
  const before = JSON.stringify(valid)
  assert.equal(validateBundleManifest(valid).ok, true)
  assert.equal(JSON.stringify(valid), before, "validation must not mutate the input")
  const idCheck = verifyBundleId(valid)
  assert.equal(idCheck.ok, false, "fixture valid case uses a dummy bundle_id")
  assert.equal(computeBundleId(valid), idCheck.expected)
})

test("pure manifest validation rejects silent rehash/trust-uplift inputs and preserves audit labels", () => {
  const manifest = readJson(join(REPO, "contracts", "evidence", "fixtures", "bundle-schema-parity.json"))
  const base = structuredClone(manifest.cases.find((item) => item.id === "valid").manifest)

  const uplift = structuredClone(base)
  uplift.assessment_vs_enforced = { mode: "enforced", enforced: true, authorization: "approved" }
  assert.equal(validateBundleManifest(uplift).ok, false)
  assert.ok(validateBundleManifest(uplift).errors.some((error) => error.code === "invalid_assessment_context"))

  const approved = structuredClone(base)
  approved.authorization = "approved"
  assert.equal(validateBundleManifest(approved).ok, false)

  // A newer version is never silently downgraded or accepted.
  for (const version of ["1.0.1", "1.1.0", "2.0.0", "0.9.0"]) {
    const newer = structuredClone(base)
    newer.schema_version = version
    const result = validateBundleManifest(newer)
    assert.equal(result.ok, false, version)
    assert.ok(result.errors.some((error) => error.code === "unsupported_schema_version"))
  }

  // No element of the pure contract mutates inputs or rewrites digests.
  const packet = packetCopy()
  const bytes = Buffer.from(JSON.stringify(packet, null, 2) + "\n", "utf8")
  const digest = exactBytesDigestOf(bytes)
  const storeManifest = {
    layout_version: "1.0.0",
    kind: "review-packet",
    run_id: "run-1",
    status: "completed",
    created_at: CREATED,
    policy_digest: packet.policy_digest,
    subject_reviewed_digest: packet.subject.reviewed_subject_digest,
    packet: {
      ref: "packet.json",
      exact_byte_digest: digest,
      canonical_json_digest: canonicalJsonDigestOf(packet),
    },
    receipts: [],
  }
  const built = buildBundleManifest({
    storeManifest,
    storeManifestExactDigest: exactBytesDigestOf(Buffer.from("{}\n")),
    storeManifestCanonicalDigest: canonicalJsonDigestOf({}),
    packet,
    receiptValues: packet.evidence,
    artifacts: [
      {
        role: "source-manifest",
        id: null,
        path: "store-manifest.json",
        sourceRef: ".peritia/evidence/runs/run-1/manifest.json",
        bytes: Buffer.from("{}\n"),
        canonicalJsonDigest: canonicalJsonDigestOf({}),
      },
      {
        role: "packet",
        id: null,
        path: "artifacts/packet.json",
        sourceRef: "artifacts/packet.json",
        bytes,
        canonicalJsonDigest: canonicalJsonDigestOf(packet),
      },
    ],
  })
  assert.equal(built.manifest.authorization, BUNDLE_AUTHORIZATION)
  assert.equal(built.manifest.assessment_vs_enforced.enforced, false)
  assert.equal(built.manifest.assessment_vs_enforced.mode, "assessment")
  assert.ok(built.manifest.unknowns.some((item) => item.code === "execution-identity-unknown"))
  assert.ok(built.manifest.omissions.some((item) => item.code === "secrets-credentials-excluded"))
  assert.ok(built.manifest.omissions.some((item) => item.code === "raw-logs-excluded"))
  assert.ok(built.manifest.omissions.some((item) => item.code === "transcripts-excluded"))
  assert.ok(built.manifest.omissions.some((item) => item.code === "source-contents-excluded"))
  assert.equal(verifyBundleId(built.manifest).ok, true)

  // Sensitive-content detector reuses best-effort secret families.
  assert.ok(findSensitiveContent("api_key=supersecretcanary12345").includes("credential assignment"))
  assert.ok(findSensitiveContent('"api_key": "supersecretcanary12345"').length > 0)
  assert.ok(findSensitiveContent("ghp_abcdefghijklmnopqrstuvwxyz0123").length > 0)
  assert.deepEqual(findSensitiveContent("no sensitive content here"), [])

  // Deterministic rendering and error result contract.
  const errorResult = bundleErrorResult("inspect-bundle", "usage_error", "bad usage")
  assert.equal(errorResult.schema, BUNDLE_RESULT_SCHEMA)
  assert.equal(errorResult.exit_code, 2)
  assert.equal(errorResult.query_only, true)
  const json = renderBundleResult(errorResult, "json")
  assert.deepEqual(JSON.parse(json), JSON.parse(json))
  assert.equal(json.endsWith("\n"), true)
  assert.match(renderBundleResult(errorResult, "text"), /findings: 0/)
  const current = emptyBundleCurrent()
  assert.equal(current.supplied, false)
  const emptyFacts = inspectBundleFacts({
    manifestValue: null,
    manifestPresent: false,
    manifestParseError: null,
    manifestBytes: null,
    files: [],
    extraPaths: [],
    current,
  })
  assert.equal(emptyFacts.exit_code, 1)
  assert.ok(emptyFacts.findings.some((item) => item.code === "missing_manifest"))
})

// ---------------------------------------------------------------------------
// Separate-workspace round-trip, current facts, CLI contract

test("export then separate-workspace inspect round-trips exact bytes/provenance with deterministic outputs", (t) => {
  const seeded = seedProject(t)
  const { project, other, env, runId, base } = seeded
  const storeBefore = snapshotTree(join(project, ".peritia"))
  const bundlePath = join(other, "bundle")

  const exported = runNode(
    CLI,
    ["evidence", "export", "--run", runId, "--output", "bundle", "--project", project, "--json"],
    { cwd: other, env },
  )
  assert.equal(exported.status, 0, exported.stderr)
  assert.equal(exported.stderr, "")
  const exportJson = JSON.parse(exported.stdout)
  assert.equal(exportJson.schema, "peritia/evidence-bundle-result/1")
  assert.equal(exportJson.verb, "export")
  assert.equal(exportJson.outcome, "exported")
  assert.equal(exportJson.exit_code, 0)
  assert.equal(exportJson.query_only, false)
  assert.equal(exportJson.enforce_eligible, false)
  assert.equal(exportJson.authorization, BUNDLE_AUTHORIZATION)
  assert.equal(exportJson.assessment_vs_enforced.enforced, false)
  assert.equal(exportJson.run_id, runId)
  assert.equal(exportJson.bundle.manifest_path, BUNDLE_MANIFEST_FILE)
  assert.equal(exportJson.bundle.entry_count, 3)
  assert.ok(exportJson.bundle.byte_size > 0)
  assert.deepEqual(
    exportJson.bundle.entries.map((entry) => entry.path),
    ["artifacts/packet.json", "receipts/receipt-review-001.json", "store-manifest.json"],
  )
  assert.equal(exportJson.recovery_required, false)
  assert.equal(exportJson.cleanup.state, "clean")
  assert.deepEqual(exportJson.findings, [])
  testsNoAbsolutePath(exportJson, base)
  assert.deepEqual(snapshotTree(join(project, ".peritia")), storeBefore, "export must not mutate source store")

  // Exact bytes preserved from the source store.
  const storeRun = join(project, ".peritia", "evidence", "runs", runId)
  assert.deepEqual(
    readFileSync(join(bundlePath, "artifacts", "packet.json")),
    readFileSync(join(storeRun, "artifacts", "packet.json")),
  )
  assert.deepEqual(
    readFileSync(join(bundlePath, "receipts", "receipt-review-001.json")),
    readFileSync(join(storeRun, "receipts", "receipt-review-001.json")),
  )
  assert.deepEqual(
    readFileSync(join(bundlePath, "store-manifest.json")),
    readFileSync(join(storeRun, "manifest.json")),
  )
  const manifest = readJson(join(bundlePath, BUNDLE_MANIFEST_FILE))
  assert.equal(manifest.schema_version, "1.0.0")
  assert.equal(manifest.kind, "peritia-evidence-bundle")
  assert.deepEqual(manifest.supported_versions, ["1.0.0"])
  assert.equal(manifest.assessment_vs_enforced.enforced, false)
  assert.equal(manifest.authorization, BUNDLE_AUTHORIZATION)
  assert.equal(manifest.original_provenance.run_id, runId)
  assert.deepEqual(manifest.original_provenance.original_producers, [
    { name: "gate-runner", version: "1.0.0" },
  ])
  assert.equal(verifyBundleId(manifest).ok, true)
  assert.ok(manifest.unknowns.some((item) => item.code === "execution-identity-unknown"))
  for (const code of [
    "raw-logs-excluded",
    "transcripts-excluded",
    "source-contents-excluded",
    "secrets-credentials-excluded",
    "unlisted-store-files-excluded",
  ]) {
    assert.ok(manifest.omissions.some((item) => item.code === code), code)
  }

  // Inspect from a separate workspace: strictly read-only, deterministic.
  const bundleSnapshot = snapshotTree(bundlePath)
  const otherSnapshot = snapshotTree(other)
  const inspected = runNode(CLI, ["evidence", "inspect-bundle", "bundle", "--json"], {
    cwd: other,
    env,
  })
  assert.equal(inspected.status, 0, inspected.stderr)
  assert.equal(inspected.stderr, "")
  const inspectJson = JSON.parse(inspected.stdout)
  assert.equal(inspectJson.schema, "peritia/evidence-bundle-result/1")
  assert.equal(inspectJson.verb, "inspect-bundle")
  assert.equal(inspectJson.outcome, "valid")
  assert.equal(inspectJson.exit_code, 0)
  assert.equal(inspectJson.query_only, true)
  assert.equal(inspectJson.enforce_eligible, false)
  assert.equal(inspectJson.authorization, BUNDLE_AUTHORIZATION)
  assert.equal(inspectJson.integrity, "valid")
  assert.equal(inspectJson.recorded_provenance.status, "recorded")
  assert.equal(inspectJson.recorded_provenance.level, "declared")
  assert.equal(inspectJson.recorded_provenance.authorization, BUNDLE_AUTHORIZATION)
  assert.equal(inspectJson.applicability.status, "unknown")
  assert.equal(inspectJson.applicability.current_supplied, false)
  assert.equal(inspectJson.applicability.states.subject, "unknown")
  assert.equal(inspectJson.authorization_status, BUNDLE_AUTHORIZATION)
  assert.deepEqual(inspectJson.findings, [])
  assert.ok(inspectJson.bundle.omissions.length >= 5)
  assert.ok(inspectJson.bundle.unknowns.some((item) => item.code === "execution-identity-unknown"))
  assert.equal(inspectJson.artifacts.length, 3)
  testsNoAbsolutePath(inspectJson, base)
  assert.ok(!inspected.stdout.includes("approved"))
  assert.doesNotMatch(inspected.stdout, /"enforce_eligible":\s*true/)
  assert.deepEqual(snapshotTree(bundlePath), bundleSnapshot, "inspect must not write bundle bytes")
  assert.deepEqual(snapshotTree(other), otherSnapshot, "inspect must not write its workspace")

  const repeat = runNode(CLI, ["evidence", "inspect-bundle", "bundle", "--json"], { cwd: other, env })
  assert.equal(repeat.status, 0)
  assert.equal(repeat.stdout, inspected.stdout, "inspect JSON must be deterministic")

  const text = runNode(CLI, ["evidence", "inspect-bundle", "bundle"], { cwd: other, env })
  assert.equal(text.status, 0, text.stderr)
  assert.match(text.stdout, /^peritia evidence inspect-bundle\n/)
  assert.match(text.stdout, /integrity: valid/)
  assert.match(text.stdout, /recorded_provenance_level: declared/)
  assert.match(text.stdout, /applicability: unknown/)
  assert.match(text.stdout, /authorization_status: none/)
  assert.match(text.stdout, /omissions: 5/)
  assert.match(text.stdout, /unknowns: 1/)
  assert.match(text.stdout, /artifacts: 3/)
  assert.match(text.stdout, /findings: 0/)
  assert.doesNotMatch(text.stdout, /approved|enforce_eligible: true/)
  const textRepeat = runNode(CLI, ["evidence", "inspect-bundle", "bundle"], { cwd: other, env })
  assert.equal(textRepeat.stdout, text.stdout)

  // Direct script parity and wrapper help export.
  const directInspect = runNode(SCRIPT, ["inspect-bundle", "bundle", "--json"], { cwd: other, env })
  assert.equal(directInspect.status, inspected.status)
  assert.equal(directInspect.stdout, inspected.stdout)
  assert.equal(directInspect.stderr, inspected.stderr)
  const directExport = runNode(
    SCRIPT,
    ["export", "--run", runId, "--output", "bundle-direct", "--project", project, "--json"],
    { cwd: other, env },
  )
  assert.equal(directExport.status, 0, directExport.stderr)
  assert.equal(directExport.stdout, exported.stdout, "export result must be deterministic")
  assert.equal(existsSync(join(other, "bundle-direct", BUNDLE_MANIFEST_FILE)), true)

  const helpExport = runEvidenceBundleCli(["export", "--help"])
  assert.equal(helpExport.exitCode, 0)
  assert.equal(helpExport.stdout, EVIDENCE_EXPORT_HELP)
  const helpInspect = runEvidenceBundleCli(["inspect-bundle", "--help"])
  assert.equal(helpInspect.exitCode, 0)
  assert.equal(helpInspect.stdout, EVIDENCE_INSPECT_BUNDLE_HELP)
  const wrapperHelp = runNode(CLI, ["evidence", "inspect-bundle", "--help"], { cwd: other, env })
  assert.equal(wrapperHelp.status, 0)
  assert.equal(wrapperHelp.stdout, EVIDENCE_INSPECT_BUNDLE_HELP)
  const wrapperHelpExport = runNode(CLI, ["evidence", "export", "--help"], { cwd: other, env })
  assert.equal(wrapperHelpExport.status, 0)
  assert.equal(wrapperHelpExport.stdout, EVIDENCE_EXPORT_HELP)
  const rootHelp = runNode(CLI, ["--help"], { cwd: other, env })
  assert.match(rootHelp.stdout, /evidence export \[options\]/)
  assert.match(rootHelp.stdout, /evidence inspect-bundle <path> \[options\]/)
  const unknown = runNode(CLI, ["evidence", "wat"], { cwd: other, env })
  assert.equal(unknown.status, 2)
  assert.match(unknown.stderr, /export, inspect-bundle/)
  const missing = runNode(CLI, ["evidence"], { cwd: other, env })
  assert.equal(missing.status, 2)
  assert.match(missing.stderr, /export or inspect-bundle/)
})

test("inspect --current compares only explicit current facts and never uplifts trust", (t) => {
  const { other, project, env, output } = exportRun(t)
  const current = currentFor(HEALTHY.packet)
  const matching = writeCurrent(other, current)
  const ok = runNode(
    CLI,
    ["evidence", "inspect-bundle", output, "--current", matching, "--json"],
    { cwd: other, env },
  )
  assert.equal(ok.status, 0, ok.stderr)
  const okJson = JSON.parse(ok.stdout)
  assert.equal(okJson.applicability.status, "current")
  assert.equal(okJson.applicability.current_supplied, true)
  assert.equal(okJson.applicability.states.subject, "match")
  assert.equal(okJson.applicability.states.policy, "match")
  assert.equal(okJson.applicability.states.spec, "match")
  assert.equal(okJson.applicability.states.inputs, "match")
  assert.equal(okJson.applicability.states.tool_version, "match")
  assert.equal(okJson.findings.length, 0)
  assert.equal(okJson.enforce_eligible, false)
  assert.equal(okJson.recorded_provenance.level, "declared")
  assert.equal(okJson.authorization_status, BUNDLE_AUTHORIZATION)

  // Mismatched subject/policy/spec/inputs are explicit findings (exit 1).
  const mismatched = writeCurrent(
    other,
    currentFor(HEALTHY.packet, {
      subject: {
        ...HEALTHY.packet.subject,
        reviewed_subject_digest: `sha256:${"9".repeat(64)}`,
      },
      policy_digest: `sha256:${"8".repeat(64)}`,
      spec: { ...currentFor(HEALTHY.packet).spec, digest: `sha256:${"7".repeat(64)}` },
      inputs: [
        { ref: "diff.patch", digest: `sha256:${"6".repeat(64)}` },
        { ref: "unrelated.txt", digest: `sha256:${"5".repeat(64)}` },
      ],
    }),
    "mismatched.json",
  )
  const bad = runNode(
    CLI,
    ["evidence", "inspect-bundle", output, "--current", mismatched, "--json"],
    { cwd: other, env },
  )
  assert.equal(bad.status, 1, bad.stderr)
  const badJson = JSON.parse(bad.stdout)
  const codes = badJson.findings.map((item) => item.code)
  for (const code of [
    "current_subject_mismatch",
    "current_policy_mismatch",
    "current_spec_mismatch",
    "current_input_mismatch",
    "current_input_unrelated",
  ]) {
    assert.ok(codes.includes(code), code)
  }
  assert.equal(badJson.applicability.status, "stale")
  assert.equal(badJson.integrity, "valid", "current mismatch is applicability, not artifact integrity")
  assert.equal(badJson.enforce_eligible, false)

  // Tool-version change: not in trusted_producers is a finding; matching never authenticates.
  const oldTool = writeCurrent(
    other,
    currentFor(HEALTHY.packet, { trusted_producers: ["gate-runner@0.9.0"] }),
    "old-tool.json",
  )
  const oldResult = runNode(
    CLI,
    ["evidence", "inspect-bundle", output, "--current", oldTool, "--json"],
    { cwd: other, env },
  )
  assert.equal(oldResult.status, 1)
  const oldJson = JSON.parse(oldResult.stdout)
  assert.ok(oldJson.findings.some((item) => item.code === "producer_not_trusted"))
  assert.equal(oldJson.applicability.states.tool_version, "mismatch")
  assert.equal(oldJson.enforce_eligible, false)
  assert.equal(oldJson.recorded_provenance.level, "declared")

  // Missing required input is explicit.
  const missingInput = writeCurrent(
    other,
    currentFor(HEALTHY.packet, { inputs: [] }),
    "missing-input.json",
  )
  const missingResult = runNode(
    CLI,
    ["evidence", "inspect-bundle", output, "--current", missingInput, "--json"],
    { cwd: other, env },
  )
  assert.equal(missingResult.status, 1)
  assert.ok(
    JSON.parse(missingResult.stdout).findings.some((item) => item.code === "current_input_missing"),
  )

  // Invalid entry shapes for optional current fields are rejected (exit 2),
  // matching the existing evidence-context input-shape expectations.
  for (const [name, override] of [
    ["invalid-required-checks", { required_checks: ["lint", 7] }],
    ["invalid-exceptions", { authorized_exceptions: [{ predicate: 1 }] }],
    ["invalid-exceptions-unknown", { authorized_exceptions: [{ unknown_field: true }] }],
    ["invalid-obligations", { obligations: [{ kind: "AC" }] }],
    ["invalid-bindings", { bindings: [{ obligation: "AC-1" }] }],
    ["invalid-binding-confirmed", { bindings: [{ obligation: "AC-1", predicate: "lint", confirmed: "yes" }] }],
  ]) {
    const path = writeCurrent(other, currentFor(HEALTHY.packet, override), `${name}.json`)
    const invalidResult = runNode(
      CLI,
      ["evidence", "inspect-bundle", output, "--current", path, "--json"],
      { cwd: other, env },
    )
    assert.equal(invalidResult.status, 2, name)
    assert.equal(JSON.parse(invalidResult.stdout).error.code, "invalid_current", name)
  }

  // Malformed current JSON is a usage/parse error (exit 2), JSON error shape.
  const malformed = join(other, "malformed.json")
  writeFileSync(malformed, "{")
  const malformedResult = runNode(
    CLI,
    ["evidence", "inspect-bundle", output, "--current", malformed, "--json"],
    { cwd: other, env },
  )
  assert.equal(malformedResult.status, 2)
  const malformedJson = JSON.parse(malformedResult.stdout)
  assert.equal(malformedJson.schema, BUNDLE_RESULT_SCHEMA)
  assert.equal(malformedJson.outcome, "error")
  assert.equal(malformedJson.exit_code, 2)
  assert.equal(malformedJson.error.code, "invalid_current")
  const malformedText = runNode(
    CLI,
    ["evidence", "inspect-bundle", output, "--current", malformed],
    { cwd: other, env },
  )
  assert.equal(malformedText.status, 2)
  assert.match(malformedText.stderr, /^evidence-bundle: /)
  // Read-only inspection leaves source/bundle unchanged.
  assert.equal(existsSync(join(project, ".peritia", "evidence", "runs", "run-1", "manifest.json")), true)
})

// ---------------------------------------------------------------------------
// Export refusals, no-overwrite, sensitive canary, interruption/race

test("export refuses existing outputs, unsafe paths, missing/corrupt/incomplete/unsupported sources and secret canaries", (t) => {
  const seeded = seedProject(t)
  const { project, other, env, runId } = seeded
  const storeBefore = snapshotTree(join(project, ".peritia"))

  // Existing directory and file are refused without modifying them.
  const existingDir = join(other, "existing-dir")
  mkdirSync(existingDir)
  writeFileSync(join(existingDir, "sentinel.txt"), "keep\n")
  const dirBefore = snapshotTree(existingDir)
  let result = exportBundle(project, existingDir, runId)
  assert.equal(result.exit_code, 1)
  assert.ok(result.findings.some((item) => item.code === "output_exists"))
  assert.deepEqual(snapshotTree(existingDir), dirBefore)

  const existingFile = join(other, "existing-file")
  writeFileSync(existingFile, "keep\n")
  result = exportBundle(project, existingFile, runId)
  assert.equal(result.exit_code, 1)
  assert.ok(result.findings.some((item) => item.code === "output_exists"))
  assert.equal(readFileSync(existingFile, "utf8"), "keep\n")

  // Output inside the source store is refused and never mutates it.
  const insideStore = join(project, ".peritia", "evidence", "exported-bundle")
  result = exportBundle(project, insideStore, runId)
  assert.equal(result.exit_code, 1)
  assert.ok(result.findings.some((item) => item.code === "unsafe_output_path"))
  assert.equal(existsSync(insideStore), false)
  assert.deepEqual(snapshotTree(join(project, ".peritia")), storeBefore)

  // Missing parent and symlink parent are refused.
  result = exportBundle(project, join(other, "missing-parent", "bundle"), runId)
  assert.equal(result.exit_code, 1)
  assert.ok(result.findings.some((item) => item.code === "output_parent_missing"))
  const realDir = join(other, "real-parent")
  mkdirSync(realDir)
  const linkParent = join(other, "link-parent")
  symlinkSync(realDir, linkParent)
  result = exportBundle(project, join(linkParent, "bundle"), runId)
  assert.equal(result.exit_code, 1)
  assert.ok(result.findings.some((item) => item.code === "unsafe_output_path"))

  // Missing run and missing store are explicit refusals.
  result = exportBundle(project, join(other, "missing-run-out"), "missing-run")
  assert.equal(result.exit_code, 1)
  assert.ok(result.findings.some((item) => item.code === "source_missing"))
  const emptyProject = join(seeded.base, "empty-project")
  mkdirSync(emptyProject)
  result = exportBundle(emptyProject, join(other, "empty-store-out"), runId)
  assert.equal(result.exit_code, 1)
  assert.ok(result.findings.some((item) => item.code === "source_missing"))
  assert.equal(existsSync(join(emptyProject, ".peritia")), false)

  // No sensitive-inclusion flag exists; unknown options exit 2 with no output.
  const noFlag = runNode(
    CLI,
    [
      "evidence",
      "export",
      "--run",
      runId,
      "--output",
      "nope",
      "--project",
      project,
      "--include-sensitive",
    ],
    { cwd: other, env },
  )
  assert.equal(noFlag.status, 2)
  assert.match(noFlag.stderr, /--include-sensitive/)
  assert.equal(existsSync(join(other, "nope")), false)
  for (const flag of ["--include-logs", "--include-transcripts", "--include-source", "--include-secrets"]) {
    const reject = runEvidenceBundleCli(
      ["export", "--run", runId, "--output", "nope", "--project", project, flag],
      { cwd: other },
    )
    assert.equal(reject.exitCode, 2, flag)
    assert.equal(reject.stdout, "")
  }
  // Missing required flags are usage errors (exit 2), JSON error shape if --json.
  const missingOutput = runEvidenceBundleCli(
    ["export", "--run", runId, "--project", project, "--json"],
    { cwd: other },
  )
  assert.equal(missingOutput.exitCode, 2)
  const missingJson = JSON.parse(missingOutput.stdout)
  assert.equal(missingJson.schema, BUNDLE_RESULT_SCHEMA)
  assert.equal(missingJson.outcome, "error")
  assert.equal(missingJson.exit_code, 2)
  const missingRun = runNode(CLI, ["evidence", "export", "--output", "x"], { cwd: other, env })
  assert.equal(missingRun.status, 2)
  assert.match(missingRun.stderr, /evidence-bundle: /)
  const badRunId = runNode(
    CLI,
    ["evidence", "export", "--run", "bad/id", "--output", "x", "--project", project],
    { cwd: other, env },
  )
  assert.equal(badRunId.status, 2)

  // Incomplete source run is refused.
  const incomplete = seedProject(t, { runId: "run-incomplete", collectionStatus: "incomplete" })
  result = exportBundle(incomplete.project, join(other, "incomplete-out"), "run-incomplete")
  assert.equal(result.exit_code, 1)
  assert.ok(result.findings.some((item) => item.code === "incomplete_source"))
  assert.equal(existsSync(join(other, "incomplete-out")), false)

  // Corrupt source manifest is refused.
  const corrupt = seedProject(t, { runId: "run-corrupt" })
  writeFileSync(
    join(corrupt.project, ".peritia", "evidence", "runs", "run-corrupt", "manifest.json"),
    "{",
  )
  result = exportBundle(corrupt.project, join(other, "corrupt-out"), "run-corrupt")
  assert.equal(result.exit_code, 1)
  assert.ok(result.findings.some((item) => item.code === "corrupt_source"))

  // Unsupported source layout version is refused without downgrade.
  const unsupported = seedProject(t, { runId: "run-unsupported" })
  const unsupportedManifestPath = join(
    unsupported.project,
    ".peritia",
    "evidence",
    "runs",
    "run-unsupported",
    "manifest.json",
  )
  const unsupportedManifest = readJson(unsupportedManifestPath)
  unsupportedManifest.layout_version = "2.0.0"
  writeFileSync(unsupportedManifestPath, `${JSON.stringify(unsupportedManifest, null, 2)}\n`)
  result = exportBundle(unsupported.project, join(other, "unsupported-out"), "run-unsupported")
  assert.equal(result.exit_code, 1)
  assert.ok(result.findings.some((item) => item.code === "unsupported_version"))

  // Tampered source artifact bytes are refused, never silently rehashed.
  const tampered = seedProject(t, { runId: "run-tampered" })
  const packetPath = join(
    tampered.project,
    ".peritia",
    "evidence",
    "runs",
    "run-tampered",
    "artifacts",
    "packet.json",
  )
  const originalPacketBytes = readFileSync(packetPath)
  writeFileSync(packetPath, Buffer.concat([originalPacketBytes, Buffer.from(" ")]))
  result = exportBundle(tampered.project, join(other, "tampered-out"), "run-tampered")
  assert.equal(result.exit_code, 1)
  assert.ok(result.findings.some((item) => item.code === "digest_mismatch"))
  assert.equal(existsSync(join(other, "tampered-out")), false)

  // Secret canary in a stored receipt is refused by the best-effort guard.
  const canary = "supersecretcanary123456"
  const secretPacket = packetCopy((packet) => {
    packet.evidence[0].results[0].message = `api_key=${canary}`
  })
  const secretSeeded = seedProject(t, { runId: "run-secret", packet: secretPacket })
  const secretOut = join(other, "secret-out")
  result = exportBundle(secretSeeded.project, secretOut, "run-secret")
  assert.equal(result.exit_code, 1)
  assert.ok(result.findings.some((item) => item.code === "sensitive_content"))
  assert.equal(existsSync(secretOut), false)
  assert.equal(treeContains(other, canary), false)
  assert.equal(treeContains(join(secretSeeded.project, ".peritia"), canary), true)
})

test("export staging/fsync/publication failures fail closed, clean up and never claim a partial bundle complete", (t) => {
  const seeded = seedProject(t)
  const { project, other, runId } = seeded
  const stagingEntries = () =>
    readdirSync(other).filter((name) => name.startsWith(".peritia-bundle-tmp-"))

  // Failure while staging the second file: no output, staging cleaned.
  const outWriteFail = join(other, "out-write-fail")
  let writes = 0
  let result = exportEvidenceBundle({
    project,
    cwd: project,
    runId,
    output: outWriteFail,
    effects: {
      write(fd, buffer, offset, length, position) {
        writes += 1
        if (writes === 2) throw new Error("simulated write interruption")
        return myFsWrite(fd, buffer, offset, length, position)
      },
    },
  })
  assert.equal(result.exit_code, 1)
  assert.equal(result.outcome, "refused")
  assert.ok(result.findings.some((item) => item.code === "io_error"))
  assert.equal(result.recovery_required, false)
  assert.equal(result.cleanup.state, "restored")
  assert.equal(result.cleanup.staging_removed, true)
  assert.equal(result.cleanup.output_removed, false)
  assert.equal(existsSync(outWriteFail), false)
  assert.deepEqual(stagingEntries(), [])

  // Failure while fsyncing staged bytes: fail closed, never publish.
  const outFsyncFail = join(other, "out-fsync-fail")
  let fsyncCalls = 0
  result = exportEvidenceBundle({
    project,
    cwd: project,
    runId,
    output: outFsyncFail,
    effects: {
      fsync(fd) {
        fsyncCalls += 1
        if (fsyncCalls === 3) throw new Error("simulated fsync unsupported")
        return myFsync(fd)
      },
    },
  })
  assert.equal(result.exit_code, 1)
  assert.ok(result.findings.some((item) => item.code === "durability_failed"))
  assert.equal(result.recovery_required, false)
  assert.equal(result.cleanup.state, "restored")
  assert.equal(existsSync(outFsyncFail), false)
  assert.deepEqual(stagingEntries(), [])

  // Interruption during publication moves: remove created output files and staging.
  const outMoveFail = join(other, "out-move-fail")
  let renames = 0
  result = exportEvidenceBundle({
    project,
    cwd: project,
    runId,
    output: outMoveFail,
    effects: {
      rename(oldPath, newPath) {
        renames += 1
        if (renames === 2) throw new Error("simulated publish interruption")
        return myRename(oldPath, newPath)
      },
    },
  })
  assert.equal(result.exit_code, 1)
  assert.ok(result.findings.some((item) => item.code === "io_error"))
  assert.equal(result.recovery_required, false)
  assert.equal(result.cleanup.state, "restored")
  assert.equal(result.cleanup.output_removed, true)
  assert.equal(existsSync(outMoveFail), false)
  assert.deepEqual(stagingEntries(), [])

  // Cleanup failure reports recovery-required; partial output lacks the manifest.
  const outRecovery = join(other, "out-recovery")
  let renamesRecovery = 0
  result = exportEvidenceBundle({
    project,
    cwd: project,
    runId,
    output: outRecovery,
    effects: {
      rename(oldPath, newPath) {
        renamesRecovery += 1
        if (renamesRecovery === 2) throw new Error("simulated publish interruption")
        return myRename(oldPath, newPath)
      },
      unlink(path) {
        if (path.startsWith(outRecovery)) throw new Error("simulated cleanup failure")
        return myUnlink(path)
      },
    },
  })
  assert.equal(result.exit_code, 1)
  assert.equal(result.recovery_required, true)
  assert.equal(result.cleanup.state, "recovery-required")
  assert.equal(result.cleanup.output_removed, false)
  assert.equal(existsSync(outRecovery), true)
  assert.equal(existsSync(join(outRecovery, BUNDLE_MANIFEST_FILE)), false)
  const partialInspect = inspectEvidenceBundle({ bundlePath: outRecovery, cwd: other })
  assert.equal(partialInspect.exit_code, 1)
  assert.ok(partialInspect.findings.some((item) => item.code === "missing_manifest"))
  // Cleanup for the next test step.
  rmSync(outRecovery, { recursive: true, force: true })
  rmSync(other, { recursive: true, force: true })
  mkdirSync(other, { recursive: false })

  // Concurrent/racing output creation: EEXIST refuses without touching the winner.
  const outRace = join(other, "out-race")
  const sentinelPath = join(outRace, "winner.txt")
  result = exportEvidenceBundle({
    project,
    cwd: project,
    runId,
    output: outRace,
    effects: {
      mkdir(path, mode) {
        if (path === outRace) {
          mkdirSync(path, { recursive: false })
          writeFileSync(sentinelPath, "racing winner\n")
          const error = new Error("EEXIST: racing creator")
          error.code = "EEXIST"
          throw error
        }
        return myMkdir(path, mode)
      },
    },
  })
  assert.equal(result.exit_code, 1)
  assert.ok(result.findings.some((item) => item.code === "output_exists"))
  assert.equal(result.recovery_required, false)
  assert.equal(result.cleanup.staging_removed, true)
  assert.equal(readFileSync(sentinelPath, "utf8"), "racing winner\n")
  assert.deepEqual(stagingEntries(), [])
  // No staging leftovers anywhere in the workspace.
  assert.equal(snapshotTree(other).some((entry) => String(entry[0]).startsWith(".peritia-bundle-tmp-")), false)
})

test("export interruption failure never leaves a complete manifest and source store stays unchanged", (t) => {
  const seeded = seedProject(t)
  const { project, other, runId } = seeded
  const storeBefore = snapshotTree(join(project, ".peritia"))
  let writes = 0
  const out = join(other, "interrupted")
  const result = exportEvidenceBundle({
    project,
    cwd: project,
    runId,
    output: out,
    effects: {
      write(fd, buffer, offset, length, position) {
        writes += 1
        if (writes === 1) throw new Error("interrupted before first file complete")
        return myFsWrite(fd, buffer, offset, length, position)
      },
    },
  })
  assert.equal(result.exit_code, 1)
  assert.equal(result.recovery_required, false)
  assert.equal(existsSync(out), false)
  assert.deepEqual(snapshotTree(join(project, ".peritia")), storeBefore)
})

// ---------------------------------------------------------------------------
// Inspect negative matrix

test("inspect reports tampered/missing/truncated/unlisted/symlink/version/path/duplicate/conflict conditions", (t) => {
  const { other, env, output } = exportRun(t)
  assert.equal(inspectEvidenceBundle({ bundlePath: output, cwd: other }).exit_code, 0)

  const cloneBundle = (name) => {
    const target = join(other, name)
    mkdirSync(target, { recursive: true })
    for (const entry of readdirSync(output, { withFileTypes: true })) {
      const src = join(output, entry.name)
      const dst = join(target, entry.name)
      if (entry.isDirectory()) {
        mkdirSync(dst)
        for (const child of readdirSync(src)) {
          writeFileSync(join(dst, child), readFileSync(join(src, child)))
        }
      } else {
        writeFileSync(dst, readFileSync(src))
      }
    }
    return target
  }

  // Tampered bytes: digest mismatch; inspect never rehashes or repairs.
  const tampered = cloneBundle("tampered")
  const receiptPath = join(tampered, "receipts", "receipt-review-001.json")
  const receiptText = readFileSync(receiptPath, "utf8")
  writeFileSync(receiptPath, receiptText.replace('"pass"', '"pass" '))
  const manifestBefore = readFileSync(join(tampered, BUNDLE_MANIFEST_FILE))
  const tamperedResult = inspectEvidenceBundle({ bundlePath: tampered, cwd: other })
  assert.equal(tamperedResult.exit_code, 1)
  assert.ok(tamperedResult.findings.some((item) => item.code === "digest_mismatch"))
  assert.deepEqual(readFileSync(join(tampered, BUNDLE_MANIFEST_FILE)), manifestBefore)
  const tamperedAgain = inspectEvidenceBundle({ bundlePath: tampered, cwd: other })
  assert.deepEqual(tamperedAgain.findings, tamperedResult.findings, "no silent repair between runs")

  // Truncated artifact: size + digest mismatch.
  const truncated = cloneBundle("truncated")
  const truncatedPath = join(truncated, "artifacts", "packet.json")
  const packetBytes = readFileSync(truncatedPath)
  writeFileSync(truncatedPath, packetBytes.subarray(0, 10))
  const truncatedResult = inspectEvidenceBundle({ bundlePath: truncated, cwd: other })
  assert.equal(truncatedResult.exit_code, 1)
  assert.ok(truncatedResult.findings.some((item) => item.code === "size_mismatch"))
  assert.ok(truncatedResult.findings.some((item) => item.code === "digest_mismatch"))

  // Missing artifact.
  const missing = cloneBundle("missing-artifact")
  unlinkSync(join(missing, "receipts", "receipt-review-001.json"))
  const missingResult = inspectEvidenceBundle({ bundlePath: missing, cwd: other })
  assert.equal(missingResult.exit_code, 1)
  assert.ok(missingResult.findings.some((item) => item.code === "missing_artifact"))

  // Corrupt JSON artifact (valid size/digest updated to isolate parse error).
  const corrupt = cloneBundle("corrupt-json")
  const corruptPath = join(corrupt, "artifacts", "packet.json")
  writeFileSync(corruptPath, "{ not json ")
  const corruptManifest = rewriteBundleManifest(corrupt, (manifest) => {
    const entry = artifactEntryFor(manifest, "artifacts/packet.json")
    entry.size = 11
    entry.digest.value = exactBytesDigestOf("{ not json ")
    entry.canonical_json_digest.value = canonicalJsonDigestOf({})
  })
  assert.ok(corruptManifest.bundle_id)
  const corruptResult = inspectEvidenceBundle({ bundlePath: corrupt, cwd: other })
  assert.equal(corruptResult.exit_code, 1)
  assert.ok(corruptResult.findings.some((item) => item.code === "corrupt_artifact"))

  // Extra unlisted file.
  const extra = cloneBundle("extra-file")
  writeFileSync(join(extra, "unlisted.txt"), "hello\n")
  const extraResult = inspectEvidenceBundle({ bundlePath: extra, cwd: other })
  assert.equal(extraResult.exit_code, 1)
  assert.ok(extraResult.findings.some((item) => item.code === "unlisted_file" && item.path === "unlisted.txt"))

  // Symlink inside the bundle is a finding and is never followed.
  const symlinkBundle = cloneBundle("symlink-bundle")
  const targetFile = join(other, "outside-secret-ish.txt")
  writeFileSync(targetFile, "external data\n")
  unlinkSync(join(symlinkBundle, "artifacts", "packet.json"))
  symlinkSync(targetFile, join(symlinkBundle, "artifacts", "packet.json"))
  const symlinkResult = inspectEvidenceBundle({ bundlePath: symlinkBundle, cwd: other })
  assert.equal(symlinkResult.exit_code, 1)
  assert.ok(symlinkResult.findings.some((item) => item.code === "unsafe_path"))
  assert.equal(symlinkResult.findings.some((item) => item.code === "missing_artifact"), false)
  assert.equal(JSON.stringify(symlinkResult).includes("external data"), false)

  // Bundle path itself is a symlink: refused without following.
  const bundleLink = join(other, "bundle-link")
  symlinkSync(output, bundleLink)
  const bundleLinkResult = inspectEvidenceBundle({ bundlePath: bundleLink, cwd: other })
  assert.equal(bundleLinkResult.exit_code, 1)
  assert.ok(bundleLinkResult.findings.some((item) => item.code === "unsafe_path"))

  // Absent manifest = partial/truncated bundle.
  const noManifest = cloneBundle("no-manifest")
  unlinkSync(join(noManifest, BUNDLE_MANIFEST_FILE))
  const noManifestResult = inspectEvidenceBundle({ bundlePath: noManifest, cwd: other })
  assert.equal(noManifestResult.exit_code, 1)
  assert.ok(noManifestResult.findings.some((item) => item.code === "missing_manifest"))

  // Malformed manifest JSON.
  const malformed = cloneBundle("malformed-manifest")
  writeFileSync(join(malformed, BUNDLE_MANIFEST_FILE), "{")
  const malformedResult = inspectEvidenceBundle({ bundlePath: malformed, cwd: other })
  assert.equal(malformedResult.exit_code, 1)
  assert.ok(malformedResult.findings.some((item) => item.code === "malformed_manifest"))

  // Absent/unknown/newer manifest versions fail closed.
  for (const [name, mutate, code] of [
    ["absent-version", (m) => delete m.schema_version, "missing_schema_version"],
    ["unknown-version", (m) => (m.schema_version = "2.0.0"), "unsupported_schema_version"],
    ["newer-version", (m) => (m.schema_version = "1.1.0"), "unsupported_schema_version"],
    ["unsupported-supported", (m) => (m.supported_versions = ["2.0.0"]), "unsupported_schema_version"],
  ]) {
    const dir = cloneBundle(name)
    const manifest = readJson(join(dir, BUNDLE_MANIFEST_FILE))
    mutate(manifest)
    writeFileSync(join(dir, BUNDLE_MANIFEST_FILE), `${JSON.stringify(manifest, null, 2)}\n`)
    const versionResult = inspectEvidenceBundle({ bundlePath: dir, cwd: other })
    assert.equal(versionResult.exit_code, 1, name)
    assert.ok(versionResult.findings.some((item) => item.code === code), `${name}: ${code}`)
  }

  // Unsafe paths/symlink markers/traversal in manifest fail closed.
  for (const [name, mutate, code] of [
    [
      "traversal",
      (m) => {
        const entry = artifactEntryFor(m, "artifacts/packet.json")
        entry.path = "../escape.json"
        m.scope.paths = m.artifacts.map((item) => item.path).sort()
      },
      "path_traversal",
    ],
    [
      "absolute",
      (m) => {
        const entry = artifactEntryFor(m, "artifacts/packet.json")
        entry.path = "/abs/packet.json"
        m.scope.paths = m.artifacts.map((item) => item.path).sort()
      },
      "absolute_path",
    ],
    [
      "symlink-marker",
      (m) => {
        const entry = artifactEntryFor(m, "artifacts/packet.json")
        entry.path = "symlink:packet.json"
        m.scope.paths = m.artifacts.map((item) => item.path).sort()
      },
      "symlink_marker",
    ],
  ]) {
    const dir = cloneBundle(name)
    rewriteBundleManifest(dir, mutate)
    const pathResult = inspectEvidenceBundle({ bundlePath: dir, cwd: other })
    assert.equal(pathResult.exit_code, 1, name)
    assert.ok(pathResult.findings.some((item) => item.code === code), `${name}: ${code}`)
  }

  // Duplicate/conflicting entries.
  const duplicate = cloneBundle("duplicate-entry")
  rewriteBundleManifest(duplicate, (manifest) => {
    manifest.artifacts.push(JSON.parse(JSON.stringify(manifest.artifacts[1])))
    manifest.artifacts.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
    manifest.scope.paths = [...new Set(manifest.artifacts.map((item) => item.path))].sort()
  })
  const duplicateResult = inspectEvidenceBundle({ bundlePath: duplicate, cwd: other })
  assert.equal(duplicateResult.exit_code, 1)
  assert.ok(duplicateResult.findings.some((item) => item.code === "duplicate_artifact_path"))
  assert.ok(duplicateResult.findings.some((item) => item.code === "duplicate_receipt_id"))

  const conflicting = cloneBundle("conflicting-entry")
  const extraReceiptPath = join(conflicting, "receipts", "receipt-conflict.json")
  const conflictReceipt = readJson(join(conflicting, "receipts", "receipt-review-001.json"))
  conflictReceipt.id = "receipt-review-001"
  writeFileSync(extraReceiptPath, `${JSON.stringify(conflictReceipt, null, 2)}\n`)
  rewriteBundleManifest(conflicting, (manifest) => {
    const copy = JSON.parse(JSON.stringify(manifest.artifacts[1]))
    copy.path = "receipts/receipt-conflict.json"
    copy.digest.value = exactBytesDigestOf(readFileSync(extraReceiptPath))
    copy.canonical_json_digest.value = canonicalJsonDigestOf(conflictReceipt)
    manifest.artifacts.push(copy)
    manifest.artifacts.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
    manifest.scope.paths = manifest.artifacts.map((item) => item.path).sort()
  })
  const conflictResult = inspectEvidenceBundle({ bundlePath: conflicting, cwd: other })
  assert.equal(conflictResult.exit_code, 1)
  assert.ok(conflictResult.findings.some((item) => item.code === "conflicting_receipt_id"))
})

test("inspect reports unrelated/missing receipts, mismatched subject/policy, omissions and oversized bundles", (t) => {
  const { other, env, output } = exportRun(t)
  const cloneBundle = (name) => {
    const target = join(other, name)
    mkdirSync(target, { recursive: true })
    for (const entry of readdirSync(output, { withFileTypes: true })) {
      const src = join(output, entry.name)
      const dst = join(target, entry.name)
      if (entry.isDirectory()) {
        mkdirSync(dst)
        for (const child of readdirSync(src)) writeFileSync(join(dst, child), readFileSync(join(src, child)))
      } else writeFileSync(dst, readFileSync(src))
    }
    return target
  }

  // Unrelated extra receipt in manifest + artifact with a non-synthetic path.
  const unrelated = cloneBundle("unrelated-receipt")
  const extraReceipt = readJson(join(unrelated, "receipts", "receipt-review-001.json"))
  extraReceipt.id = "receipt-unrelated"
  const extraPath = join(unrelated, "receipts", "renamed-unrelated-store.json")
  writeFileSync(extraPath, `${JSON.stringify(extraReceipt, null, 2)}\n`)
  rewriteBundleManifest(unrelated, (manifest) => {
    const copy = JSON.parse(JSON.stringify(manifest.artifacts[1]))
    copy.path = "receipts/renamed-unrelated-store.json"
    copy.id = "receipt-unrelated"
    copy.provenance.source_ref = "receipts/renamed-unrelated-store.json"
    copy.size = readFileSync(extraPath).length
    copy.digest.value = exactBytesDigestOf(readFileSync(extraPath))
    copy.canonical_json_digest.value = canonicalJsonDigestOf(extraReceipt)
    manifest.artifacts.push(copy)
    manifest.artifacts.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
    manifest.scope.paths = manifest.artifacts.map((item) => item.path).sort()
  })
  const unrelatedResult = inspectEvidenceBundle({ bundlePath: unrelated, cwd: other })
  assert.equal(unrelatedResult.exit_code, 1)
  assert.ok(
    unrelatedResult.findings.some(
      (item) =>
        item.code === "unrelated_receipt" &&
        item.path === "receipts/renamed-unrelated-store.json",
    ),
  )
  assert.equal(unrelatedResult.findings.some((item) => item.path === "receipts/receipt-unrelated.json"), false)

  // Missing required receipt (source store manifest lists it, bundle manifest omits it).
  const missingReceipt = cloneBundle("missing-required-receipt")
  rewriteBundleManifest(missingReceipt, (manifest) => {
    const removed = manifest.artifacts.find((item) => item.role === "receipt")
    manifest.artifacts = manifest.artifacts.filter((item) => item !== removed)
    manifest.scope.paths = manifest.artifacts.map((item) => item.path).sort()
  })
  const missingReceiptResult = inspectEvidenceBundle({ bundlePath: missingReceipt, cwd: other })
  assert.equal(missingReceiptResult.exit_code, 1)
  assert.ok(missingReceiptResult.findings.some((item) => item.code === "missing_required_receipt"))

  // Omitted required artifact (packet removed from manifest, file remains unlisted).
  const missingPacket = cloneBundle("missing-required-artifact")
  rewriteBundleManifest(missingPacket, (manifest) => {
    manifest.artifacts = manifest.artifacts.filter((item) => item.role !== "packet")
    manifest.scope.paths = manifest.artifacts.map((item) => item.path).sort()
  })
  const missingPacketResult = inspectEvidenceBundle({ bundlePath: missingPacket, cwd: other })
  assert.equal(missingPacketResult.exit_code, 1)
  assert.ok(
    missingPacketResult.findings.some((item) => item.code === "missing_required_artifact") ||
      missingPacketResult.findings.some((item) => item.code === "unlisted_file"),
  )

  // Mismatched subject/policy.
  const mismatched = cloneBundle("mismatched-subject-policy")
  rewriteBundleManifest(mismatched, (manifest) => {
    manifest.policy_digest = `sha256:${"8".repeat(64)}`
    manifest.subject.reviewed_subject_digest = `sha256:${"9".repeat(64)}`
  })
  const mismatchedResult = inspectEvidenceBundle({ bundlePath: mismatched, cwd: other })
  assert.equal(mismatchedResult.exit_code, 1)
  assert.ok(mismatchedResult.findings.some((item) => item.code === "mismatched_policy"))
  assert.ok(mismatchedResult.findings.some((item) => item.code === "mismatched_subject"))

  // Oversized artifact / entry limits.
  const oversized = cloneBundle("oversized")
  writeFileSync(join(oversized, "huge.bin"), Buffer.alloc(MAX_BUNDLE_ARTIFACT_BYTES + 1, 0x61))
  const oversizedResult = inspectEvidenceBundle({ bundlePath: oversized, cwd: other })
  assert.equal(oversizedResult.exit_code, 1)
  assert.ok(oversizedResult.findings.some((item) => item.code === "size_exceeded"))
  const entryLimited = cloneBundle("entry-limited")
  mkdirSync(join(entryLimited, "many"))
  for (let index = 0; index < 520; index += 1) {
    writeFileSync(join(entryLimited, "many", `f${String(index).padStart(4, "0")}.txt`), "x")
  }
  const entryResult = inspectEvidenceBundle({ bundlePath: entryLimited, cwd: other })
  assert.equal(entryResult.exit_code, 1)
  assert.ok(entryResult.findings.some((item) => item.code === "entry_limit_exceeded"))

  // Secret canary in a re-digested artifact is reported by the best-effort guard.
  const secretBundle = cloneBundle("secret-bundle")
  const secretReceipt = readJson(join(secretBundle, "receipts", "receipt-review-001.json"))
  const canary = "supersecretcanary987654"
  secretReceipt.results[0].message = `api_key=${canary}`
  const secretPath = join(secretBundle, "receipts", "receipt-review-001.json")
  writeFileSync(secretPath, `${JSON.stringify(secretReceipt, null, 2)}\n`)
  rewriteBundleManifest(secretBundle, (manifest) => {
    const entry = artifactEntryFor(manifest, "receipts/receipt-review-001.json")
    entry.size = readFileSync(secretPath).length
    entry.digest.value = exactBytesDigestOf(readFileSync(secretPath))
    entry.canonical_json_digest.value = canonicalJsonDigestOf(secretReceipt)
  })
  const secretResult = inspectEvidenceBundle({ bundlePath: secretBundle, cwd: other })
  assert.equal(secretResult.exit_code, 1)
  assert.ok(secretResult.findings.some((item) => item.code === "sensitive_content"))

  // Deterministic JSON/text output and no absolute paths on findings.
  const jsonRun = runNode(CLI, ["evidence", "inspect-bundle", unrelated, "--json"], { cwd: other, env })
  assert.equal(jsonRun.status, 1)
  const parsed = JSON.parse(jsonRun.stdout)
  assert.equal(parsed.schema, BUNDLE_RESULT_SCHEMA)
  assert.equal(parsed.outcome, "findings")
  assert.equal(parsed.exit_code, 1)
  assert.ok(parsed.findings.every((item) => item.path === null || !item.path.startsWith("/")))
  testsNoAbsolutePath(parsed, other)
  const textRun = runNode(CLI, ["evidence", "inspect-bundle", unrelated], { cwd: other, env })
  assert.equal(textRun.status, 1)
  assert.match(textRun.stdout, /findings: \d+/)
  assert.equal(textRun.stdout.includes(other), false)
})

// ---------------------------------------------------------------------------
// Lineage omissions / conservative unknown coverage

test("lineage omissions and unknown/incomplete labels stay explicit and conservative", (t) => {
  const derivedPacket = packetCopy((packet) => {
    packet.evidence[0].evidence_basis = "derived_grading"
    packet.evidence[0].derived_from = {
      kind: "receipt",
      id: "parent-receipt-999",
      digest: `sha256:${"a".repeat(64)}`,
    }
  })
  const seeded = seedProject(t, { runId: "run-derived", packet: derivedPacket })
  const { project, other, runId } = seeded
  const output = join(other, "derived-bundle")
  const result = exportBundle(project, output, runId)
  assert.equal(result.exit_code, 0, JSON.stringify(result.findings))
  const manifest = readJson(join(output, BUNDLE_MANIFEST_FILE))
  assert.equal(manifest.lineage.status, "unknown")
  assert.ok(manifest.lineage.parents.some((parent) => parent.id === "parent-receipt-999" && parent.resolved === false))
  assert.ok(
    manifest.lineage.omissions.some(
      (item) =>
        item.code === "unresolved-derived-parent" &&
        item.ref === "receipt-review-001" &&
        item.detail.includes("parent-receipt-999"),
    ),
  )
  assert.ok(manifest.unknowns.some((item) => item.code === "unresolved-derived-parent"))
  const inspected = inspectEvidenceBundle({ bundlePath: output, cwd: other })
  assert.equal(inspected.exit_code, 0, JSON.stringify(inspected.findings))
  assert.equal(inspected.bundle.lineage?.status, "unknown")
  assert.ok(inspected.bundle.omissions.length >= 5)
  assert.ok(inspected.bundle.unknowns.some((item) => item.code === "unresolved-derived-parent"))
  assert.equal(inspected.recorded_provenance.level, "declared")
  assert.equal(inspected.enforce_eligible, false)

  // Removing the explicit lineage omission fails closed.
  const tampered = join(other, "derived-tampered")
  mkdirSync(tampered, { recursive: true })
  for (const entry of readdirSync(output, { withFileTypes: true })) {
    const src = join(output, entry.name)
    const dst = join(tampered, entry.name)
    if (entry.isDirectory()) {
      mkdirSync(dst)
      for (const child of readdirSync(src)) writeFileSync(join(dst, child), readFileSync(join(src, child)))
    } else writeFileSync(dst, readFileSync(src))
  }
  rewriteBundleManifest(tampered, (manifest) => {
    manifest.lineage.omissions = []
    manifest.lineage.status = "complete"
  })
  const tamperedResult = inspectEvidenceBundle({ bundlePath: tampered, cwd: other })
  assert.equal(tamperedResult.exit_code, 1)
  assert.ok(
    tamperedResult.findings.some((item) => item.code === "missing_lineage_omission") ||
      tamperedResult.findings.some((item) => item.code === "missing_lineage_record"),
  )
})

test("evidence CLI family classifies export as explicit write and keeps existing verbs read-only", () => {
  const effects = Object.fromEntries(EVIDENCE_VERBS.map((verb) => [verb.name, verb.effect]))
  assert.equal(effects.export, "forward-explicit-write")
  assert.equal(effects["inspect-bundle"], "forward-read-only")
  for (const name of [
    "run",
    "audit",
    "status",
    "list",
    "show",
    "explain",
    "pending",
    "context",
    "inspect-bundle",
  ]) {
    assert.equal(effects[name], "forward-read-only", name)
  }
  const exportVerb = EVIDENCE_VERBS.find((verb) => verb.name === "export")
  assert.equal(exportVerb.script, "scripts/evidence-bundle.mjs")
  assert.deepEqual([...exportVerb.argvPrefix], ["export"])
  assert.equal(exportVerb.options.some((option) => option.flag.includes("include")), false)
  const inspectVerb = EVIDENCE_VERBS.find((verb) => verb.name === "inspect-bundle")
  assert.equal(inspectVerb.script, "scripts/evidence-bundle.mjs")
  assert.deepEqual([...inspectVerb.argvPrefix], ["inspect-bundle"])
  assert.equal(inspectVerb.positional, "<path>")
})

// Helpers bound to the real fs for injected effect wrappers.
const myFsWrite = (fd, buffer, offset, length, position) =>
  nodeFs.writeSync(fd, buffer, offset, length, position)
const myFsync = (fd) => nodeFs.fsyncSync(fd)
const myRename = (oldPath, newPath) => nodeFs.renameSync(oldPath, newPath)
const myUnlink = (path) => nodeFs.unlinkSync(path)
const myMkdir = (path, mode) =>
  nodeFs.mkdirSync(path, mode === undefined ? undefined : { mode })


test("sensitive-content guard mirrors existing redaction/leak families without importing them", () => {
  const bundleSource = readFileSync(join(REPO, "src", "capabilities", "evidence", "bundle.ts"), "utf8")
  assert.doesNotMatch(bundleSource, /from "\.\.\/context\/primitives\.ts"/)
  assert.doesNotMatch(bundleSource, /from ".*release-archive\.mjs"/)
  assert.doesNotMatch(bundleSource, /import\s*\([^)]*release-archive/)
  assert.match(bundleSource, /MIRRORS \(does not import\)/)

  // Families overlapping the existing release-archive credential heuristics.
  const releaseSamples = [
    "-----BEGIN PRIVATE KEY-----MIIB",
    "AKIA0123456789ABCDEF",
    `ghp_${"a".repeat(24)}`,
    `sk-${"a".repeat(24)}`,
    `xoxb-${"a".repeat(12)}`,
    'password = "abcdefghijklmnop"',
  ]
  for (const sample of releaseSamples) {
    assert.equal(scanForbiddenContent("sample.json", Buffer.from(sample)).length > 0, true, sample)
    assert.equal(findSensitiveContent(sample).length > 0, true, `${sample} bundle detector`)
  }
  // Families overlapping the existing context untrusted-text redaction patterns.
  const primitiveSamples = [
    "-----BEGIN RSA PRIVATE KEY-----\nMIIB\n-----END RSA PRIVATE KEY-----",
    `ghp_${"b".repeat(24)}`,
    `sk-${"c".repeat(24)}`,
    "Bearer abcdefghij",
    "api_key=supersecret123",
    'password: "abcdefghijklmnop"',
  ]
  for (const sample of primitiveSamples) {
    const sanitized = sanitizeUntrustedText(sample)
    assert.notEqual(sanitized, sample, `${sample} must be redacted by primitives`)
    assert.equal(findSensitiveContent(sample).length > 0, true, `${sample} bundle detector`)
  }
})

test("inspect enforces total-size and entry-count limits while walking untrusted bundles", (t) => {
  const { other, output } = exportRun(t)

  // 24 MiB of unlisted files: reads must stop once the total-size limit is
  // crossed, not read every artifact up to its per-artifact maximum.
  const bulkSize = copyBundle(output, join(other, "bulk-size"))
  mkdirSync(join(bulkSize, "bulk"))
  for (let index = 0; index < 24; index += 1) {
    writeFileSync(join(bulkSize, "bulk", `a${String(index).padStart(2, "0")}.bin`), Buffer.alloc(1024 * 1024, 0x61))
  }
  let bytesRead = 0
  let bulkOpens = 0
  const sizeResult = inspectEvidenceBundle({
    bundlePath: bulkSize,
    cwd: other,
    effects: {
      open(path, flags, mode) {
        if (String(path).includes(`${bulkSize}/bulk/`)) bulkOpens += 1
        return mode === undefined ? nodeFs.openSync(path, flags) : nodeFs.openSync(path, flags, mode)
      },
      read(fd, buffer, offset, length, position) {
        const read = nodeFs.readSync(fd, buffer, offset, length, position)
        bytesRead += read
        return read
      },
    },
  })
  assert.equal(sizeResult.exit_code, 1)
  assert.ok(sizeResult.findings.some((item) => item.code === "size_exceeded"))
  assert.equal(sizeResult.findings.some((item) => item.code === "unreadable_artifact"), false)
  assert.ok(bytesRead > 0)
  assert.ok(
    bytesRead <= MAX_BUNDLE_TOTAL_BYTES + MAX_BUNDLE_MANIFEST_BYTES + 4096,
    `bytesRead ${bytesRead} must stay bounded by the total-size limit`,
  )
  assert.ok(bytesRead < 24 * 1024 * 1024, "reads must stop before reading every bulk file")
  assert.ok(bulkOpens < 24, `bug: opened ${bulkOpens} bulk files after total-size limit`)

  // 600 unlisted tiny files: stop reading/enumerating once the entry-count
  // limit is exceeded and keep the explicit finding.
  const bulkCount = copyBundle(output, join(other, "bulk-count"))
  mkdirSync(join(bulkCount, "many"))
  for (let index = 0; index < 600; index += 1) {
    writeFileSync(join(bulkCount, "many", `f${String(index).padStart(4, "0")}.txt`), "x")
  }
  let manyOpens = 0
  let manyBytesRead = 0
  const countResult = inspectEvidenceBundle({
    bundlePath: bulkCount,
    cwd: other,
    effects: {
      open(path, flags, mode) {
        if (String(path).includes(`${bulkCount}/many/`)) manyOpens += 1
        return mode === undefined ? nodeFs.openSync(path, flags) : nodeFs.openSync(path, flags, mode)
      },
      read(fd, buffer, offset, length, position) {
        const read = nodeFs.readSync(fd, buffer, offset, length, position)
        manyBytesRead += read
        return read
      },
    },
  })
  assert.equal(countResult.exit_code, 1)
  assert.ok(countResult.findings.some((item) => item.code === "entry_limit_exceeded"))
  assert.ok(manyOpens <= MAX_BUNDLE_ENTRIES, `opened ${manyOpens} files beyond the entry limit`)
  assert.ok(manyOpens < 600, "entry limit must stop before opening every file")
  assert.ok(manyBytesRead < 1024 * 1024, `bytesRead ${manyBytesRead} must stay bounded`)
})

test("inspect cross-checks original provenance and source-manifest packet digests with recomputed bundle_id", (t) => {
  const { other, output } = exportRun(t)

  const provenanceTampered = copyBundle(output, join(other, "provenance-tampered"))
  rewriteBundleManifest(provenanceTampered, (manifest) => {
    manifest.original_provenance.source_manifest.exact_bytes_digest = `sha256:${"b".repeat(64)}`
    manifest.original_provenance.source_manifest.canonical_json_digest = `sha256:${"c".repeat(64)}`
  })
  const tamperedManifest = readJson(join(provenanceTampered, BUNDLE_MANIFEST_FILE))
  assert.equal(verifyBundleId(tamperedManifest).ok, true, "test must recompute bundle_id")
  const provenanceResult = inspectEvidenceBundle({ bundlePath: provenanceTampered, cwd: other })
  assert.equal(provenanceResult.exit_code, 1)
  const provenanceCodes = provenanceResult.findings.filter(
    (item) => item.code === "manifest_lineage_mismatch",
  )
  assert.ok(provenanceCodes.length >= 2)
  assert.ok(provenanceCodes.every((item) => item.path === "store-manifest.json"))

  const packetCanonicalTampered = copyBundle(output, join(other, "packet-canonical-tampered"))
  const storeManifestPath = join(packetCanonicalTampered, "store-manifest.json")
  const storeManifestValue = readJson(storeManifestPath)
  storeManifestValue.packet.canonical_json_digest = `sha256:${"d".repeat(64)}`
  writeFileSync(storeManifestPath, `${JSON.stringify(storeManifestValue, null, 2)}\n`)
  rewriteBundleManifest(packetCanonicalTampered, (manifest) => {
    const sourceEntry = artifactEntryFor(manifest, "store-manifest.json")
    sourceEntry.size = readFileSync(storeManifestPath).length
    sourceEntry.digest.value = exactBytesDigestOf(readFileSync(storeManifestPath))
    sourceEntry.canonical_json_digest.value = canonicalJsonDigestOf(storeManifestValue)
    manifest.original_provenance.source_manifest.exact_bytes_digest = sourceEntry.digest.value
    manifest.original_provenance.source_manifest.canonical_json_digest =
      sourceEntry.canonical_json_digest.value
  })
  const packetCanonicalResult = inspectEvidenceBundle({
    bundlePath: packetCanonicalTampered,
    cwd: other,
  })
  assert.equal(packetCanonicalResult.exit_code, 1)
  assert.ok(
    packetCanonicalResult.findings.some(
      (item) =>
        item.code === "manifest_lineage_mismatch" &&
        item.path === "artifacts/packet.json" &&
        item.message.includes("canonical-json"),
    ),
  )
})

test("export total-byte accounting includes the bundle manifest so a near-limit bundle is refused", (t) => {
  const base = tempRoot("peritia-bundle-near-limit-")
  t.after(() => rmSync(base, { recursive: true, force: true }))
  const project = join(base, "project")
  const other = join(base, "other")
  mkdirSync(project)
  mkdirSync(other)
  const packet = packetCopy((value) => {
    const baseReceipt = value.evidence[0]
    value.evidence = Array.from({ length: 10 }, (_, index) => ({
      ...JSON.parse(JSON.stringify(baseReceipt)),
      id: `receipt-${String(index).padStart(2, "0")}`,
    }))
  })
  const published = publishReviewPacket({ project, packet, runId: "run-near-limit" })
  assert.equal(published.ok, true, published.detail ?? "")
  const runDir = join(project, ".peritia", "evidence", "runs", "run-near-limit")
  const manifestPath = join(runDir, "manifest.json")
  const manifest = readJson(manifestPath)
  const packetBytes = readFileSync(join(runDir, "artifacts", "packet.json"))
  const receiptPaths = manifest.receipts.map((entry) => join(runDir, "receipts", entry.ref))
  const receiptBases = receiptPaths.map((path) => readFileSync(path))
  const manifestBaseSize = readFileSync(manifestPath).length
  const targetSourceTotal = MAX_BUNDLE_TOTAL_BYTES - 100
  const perReceipt = Math.floor((targetSourceTotal - manifestBaseSize - packetBytes.length) / receiptPaths.length)
  assert.ok(perReceipt > 1024 * 1024 && perReceipt < 2 * 1024 * 1024, `perReceipt ${perReceipt}`)
  for (let index = 0; index < receiptPaths.length; index += 1) {
    const baseBytes = receiptBases[index]
    assert.ok(baseBytes.length <= perReceipt)
    const padded = Buffer.concat([baseBytes, Buffer.alloc(perReceipt - baseBytes.length, 0x20)])
    writeFileSync(receiptPaths[index], padded)
    const parsed = JSON.parse(padded.toString("utf8"))
    assert.equal(canonicalJsonDigestOf(parsed), manifest.receipts[index].canonical_json_digest)
    manifest.receipts[index].exact_byte_digest = exactBytesDigestOf(padded)
  }
  const manifestText = `${JSON.stringify(manifest, null, 2)}\n`
  writeFileSync(manifestPath, manifestText)
  const actualSourceTotal = manifestText.length + packetBytes.length + perReceipt * receiptPaths.length
  assert.ok(actualSourceTotal <= MAX_BUNDLE_TOTAL_BYTES)
  assert.ok(MAX_BUNDLE_TOTAL_BYTES - actualSourceTotal < 1000)
  const out = join(other, "near-limit")
  const result = exportBundle(project, out, "run-near-limit")
  assert.equal(result.exit_code, 1)
  assert.ok(
    result.findings.some(
      (item) => item.code === "size_exceeded" && item.message.includes("including bundle manifest"),
    ),
  )
  assert.equal(existsSync(out), false)
})

test("detailed-facts helper exposes the enumerated manifest/packet/receipt/current/claim contract and preserves inspection output", (t) => {
  const { other, env, output } = exportRun(t)
  const files = []
  const extraPaths = []
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      const full = join(dir, entry.name)
      const rel = relative(output, full).split(sep).join("/")
      if (entry.isDirectory()) walk(full)
      else if (entry.isFile()) {
        const bytes = readFileSync(full)
        files.push({ path: rel, kind: "file", size: bytes.length, bytes, read_error: null })
        if (rel !== BUNDLE_MANIFEST_FILE) extraPaths.push(rel)
      }
    }
  }
  walk(output)
  const packet = HEALTHY.packet
  const current = {
    ...emptyBundleCurrent(),
    supplied: true,
    suppliedFields: [
      "bindings",
      "inputs",
      "obligations",
      "policy_digest",
      "required_checks",
      "spec",
      "subject",
      "trusted_producers",
    ],
    subject: {
      base: packet.subject.base,
      head: packet.subject.head,
      workingTreeDigest: packet.subject.working_tree_digest,
      reviewedSubjectDigest: packet.subject.reviewed_subject_digest,
    },
    policyDigest: packet.policy_digest,
    spec: {
      id: packet.spec.id,
      digest: packet.spec.digest,
      scope: [...packet.spec.scope],
    },
    trustedProducers: ["gate-runner@1.0.0"],
    requiredChecks: ["lint", "unit-tests"],
    authorizedExceptions: [],
    obligations: [
      { id: "AC-1", kind: "AC", statement: null, task: "task-1", spec: null },
      { id: "AC-2", kind: "AC", statement: null, task: "task-2", spec: null },
    ],
    bindings: [
      { obligation: "AC-1", predicate: "lint", confirmed: true, confirmedBy: "caller", scope: null },
      { obligation: "AC-2", predicate: "unit-tests", confirmed: true, confirmedBy: "caller", scope: null },
    ],
    inputs: [{ ref: "diff.patch", digest: `sha256:${"7".repeat(64)}` }],
    now: CREATED,
  }
  const manifestBytes = readFileSync(join(output, BUNDLE_MANIFEST_FILE))
  const input = {
    manifestValue: JSON.parse(manifestBytes.toString("utf8")),
    manifestPresent: true,
    manifestParseError: null,
    manifestBytes,
    files,
    extraPaths,
    current,
  }
  const inspection = inspectBundleFacts(input)
  const detailed = inspectBundleFactsDetailed(input)
  // Existing inspection output/behavior is unchanged (recursively equal and
  // exact deterministic JSON digest frozen from the pre-existing contract).
  assert.deepEqual(detailed.inspection, inspection)
  assert.equal(inspection.exit_code, 0)
  assert.equal(inspection.outcome, "valid")
  assert.deepEqual(inspection.findings, [])
  assert.equal(
    exactBytesDigestOf(renderBundleResult(inspection, "json")),
    "sha256:1e4834ecee490b1cc398792fc6b8807f5531af34ec50217bae7aa1f6197e6653",
  )

  // (a) validated normalized manifest summary.
  assert.ok(detailed.manifest)
  assert.equal(detailed.manifest.schema_version, "1.0.0")
  assert.equal(detailed.manifest.kind, "peritia-evidence-bundle")
  assert.equal(detailed.manifest.producer.name, "peritia-evidence-bundle")
  assert.deepEqual(detailed.manifest.supported_versions, ["1.0.0"])
  assert.equal(detailed.manifest.digest_algorithm, "sha256")
  assert.deepEqual(detailed.manifest.digest_domains, ["exact-bytes", "canonical-json"])
  assert.equal(detailed.manifest.original_provenance.run_id, "run-1")
  assert.equal(detailed.manifest.scope.selection, "store-manifest-references-only")
  assert.equal(detailed.manifest.lineage.status, "complete")
  assert.ok(detailed.manifest.omissions.length >= 5)
  assert.ok(detailed.manifest.unknowns.some((item) => item.code === "execution-identity-unknown"))
  assert.equal(detailed.manifest.artifacts.length, 3)
  assert.equal(detailed.manifest.artifacts.every((item) => item.provenance.run_id === "run-1"), true)

  // (b) validated packet facts.
  assert.ok(detailed.packet)
  assert.equal(detailed.packet.valid, true)
  assert.equal(detailed.packet.id, HEALTHY.packet.id)
  assert.equal(detailed.packet.spec.id, HEALTHY.packet.spec.id)
  assert.deepEqual(
    detailed.packet.criteria.map((item) => item.id),
    ["AC-1", "AC-2"],
  )
  assert.deepEqual(
    detailed.packet.checks.map((item) => [item.id, item.required]),
    [
      ["lint", true],
      ["unit-tests", true],
    ],
  )
  assert.equal(detailed.packet.receipt_claims.length, 1)
  assert.equal(detailed.packet.receipt_claims[0].id, "receipt-review-001")
  assert.deepEqual(detailed.packet.receipt_claims[0].results, [
    { id: "lint", result: "pass" },
    { id: "unit-tests", result: "pass" },
  ])
  assert.deepEqual(detailed.packet.receipt_claims[0].producer, {
    name: "gate-runner",
    version: "1.0.0",
  })
  assert.deepEqual(detailed.packet.receipt_claims[0].inputs, [
    { ref: "diff.patch", digest: `sha256:${"7".repeat(64)}` },
  ])

  // (c) revalidated receipt artifacts referenced by the source store manifest.
  assert.equal(detailed.receipts.length, 1)
  const receipt = detailed.receipts[0]
  assert.equal(receipt.id, "receipt-review-001")
  assert.equal(receipt.bundle_path, "receipts/receipt-review-001.json")
  assert.equal(receipt.status, "valid")
  assert.deepEqual(receipt.validation_errors, [])
  assert.equal(receipt.schema_version, "1.0.0")
  assert.deepEqual(receipt.producer, { name: "gate-runner", version: "1.0.0" })
  assert.deepEqual(receipt.results, [
    { id: "lint", result: "pass" },
    { id: "unit-tests", result: "pass" },
  ])
  assert.deepEqual(receipt.inputs, [{ ref: "diff.patch", digest: `sha256:${"7".repeat(64)}` }])
  assert.equal(receipt.provenance.run_id, "run-1")

  // (d) normalized current facts with preserved obligations/bindings and states.
  assert.equal(detailed.current.supplied, true)
  assert.equal(detailed.current.obligations.length, 2)
  assert.equal(detailed.current.obligations[0].task, "task-1")
  assert.equal(detailed.current.bindings.length, 2)
  assert.equal(detailed.current.bindings[0].confirmedBy, "caller")
  assert.deepEqual(detailed.current.required_checks, ["lint", "unit-tests"])
  assert.deepEqual(detailed.current.authorized_exceptions, [])
  assert.deepEqual(detailed.current.applicability.states, {
    subject: "match",
    policy: "match",
    spec: "match",
    inputs: "match",
    tool_version: "match",
  })
  assert.deepEqual(detailed.current.input_comparison, [
    {
      ref: "diff.patch",
      recorded_digest: `sha256:${"7".repeat(64)}`,
      current_digest: `sha256:${"7".repeat(64)}`,
      state: "match",
    },
  ])
  assert.equal(detailed.current.dependency_coverage, "complete")

  // (e) sorted existing findings and (f) deterministic claim comparisons.
  assert.deepEqual(detailed.findings, [])
  assert.deepEqual(detailed.claim_findings, [])
  assert.deepEqual(detailed.claim_comparisons, [
    {
      receipt_id: "receipt-review-001",
      claim_index: 0,
      artifact_path: "receipts/receipt-review-001.json",
      artifact_status: "valid",
      status: "match",
      mismatched_fields: [],
    },
  ])

  // The detailed helper composes with the read-only adapter unchanged when
  // no current facts are supplied (inspection remains the existing result).
  const withoutCurrent = inspectEvidenceBundle({ bundlePath: output, cwd: other })
  assert.equal(withoutCurrent.exit_code, 0)
  assert.equal(withoutCurrent.applicability.current_supplied, false)
  assert.equal(existsSync(join(output, BUNDLE_MANIFEST_FILE)), true)
  const cliAgain = runNode(CLI, ["evidence", "inspect-bundle", output, "--json"], {
    cwd: other,
    env,
  })
  assert.equal(cliAgain.status, 0)
})
