// evidence-vertical-journey.test.mjs — model-free end-to-end evidence journey
// (SPEC-0205 / #121 slice D).
//
// Exercises the migrated evidence/assurance public entry points and adapters
// through isolated temp-project/HOME/XDG/TMPDIR/locale fixtures: implementation
// receipt validation, review packet collection/publication, stored packet
// loading, direct-versus-stored gate equivalence with independent enforced
// re-observation, a post-green subject edit invalidating prior evidence,
// resumed-agent bounded context, stale/forged/removed/unknown evidence refusal,
// missing/corrupt/truncated artifact refusal, unauthorized/unmanaged write
// refusal, no trust uplift, non-vacuous drift controls, cleanup and zero
// repository/global mutation.
//
// No model, network, npx, paid draw or runtime dependency is used. Every
// fixture lives under an isolated OS temp directory and is removed in finally.

import { test } from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import {
  existsSync,
  lstatSync,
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
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  applyCleanupPlan,
  applyGitignorePlan,
  applyMigrationPlan,
  defaultReviewRunId,
  getRecord,
  listRuns,
  loadStoredReviewPacket,
  planCleanup,
  planGitignore,
  planLegacyMigration,
  publishReviewPacket,
  putRecord,
} from "./evidence-store-io.mjs"
import {
  collectReviewPacket,
  diffFiles,
  normalizeCheckDescriptors,
  parseSpec,
  resolveCommit,
  reviewPolicyDigest,
  reviewedSubjectDigest,
  workingTreeDigest,
} from "./review-collector.mjs"
import { digestOf, findingsDigest, validatePacket } from "./review-gate.mjs"
import { queryEvidence } from "./evidence-context.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(HERE, "../..")
const PACKET_SCRIPT = join(REPO, "scripts", "review-packet.mjs")
const GATE_SCRIPT = join(REPO, "scripts", "check-review-gate.mjs")
const CONTEXT_SCRIPT = join(REPO, "scripts", "evidence-context.mjs")
const IMPLEMENTATION_RECEIPT_SCRIPT = join(REPO, "scripts", "implementation-receipt.mjs")
const WRAPPER = join(REPO, "bin", "peritia.mjs")
const CREATED = "2026-12-19T00:00:00.000Z"
const TRUSTED = "review-collector@1.0.0"

function makeTempRoot(label = "peritia-evidence-vertical-journey-") {
  return realpathSync(mkdtempSync(join(realpathSync(tmpdir()), label)))
}

function isolatedEnv(home) {
  mkdirSync(home, { recursive: true })
  const env = {
    ...process.env,
    HOME: home,
    XDG_CONFIG_HOME: join(home, ".config"),
    XDG_DATA_HOME: join(home, ".local", "share"),
    XDG_CACHE_HOME: join(home, ".cache"),
    TMPDIR: home,
    NO_COLOR: "1",
    LC_ALL: "C",
    LANG: "C",
    TZ: "UTC",
  }
  // A nested `node --test` child must run normally, not as a recursive test
  // worker skipped by the outer node:test runner context.
  delete env.NODE_TEST_CONTEXT
  return env
}

function git(dir, args, env) {
  const result = spawnSync("git", args, { cwd: dir, env, encoding: "utf8" })
  assert.equal(result.status, 0, `git ${args.join(" ")}: ${result.stderr || result.stdout}`)
  return result.stdout.trim()
}

function sha256Digest(value) {
  return `sha256:${createHash("sha256").update(value).digest("hex")}`
}

function writeJson(path, value) {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`)
}

function snapshotTree(root, { skipGit = false } = {}) {
  if (!existsSync(root)) return []
  const entries = []
  const walk = (current, rel) => {
    for (const name of readdirSync(current).sort()) {
      if (skipGit && name === ".git") continue
      const abs = join(current, name)
      const nextRel = rel ? `${rel}/${name}` : name
      const stat = lstatSync(abs)
      if (stat.isSymbolicLink()) {
        entries.push([nextRel, "symlink"])
      } else if (stat.isDirectory()) {
        entries.push([nextRel, "dir"])
        walk(abs, nextRel)
      } else {
        entries.push([nextRel, "file", readFileSync(abs, "utf8")])
      }
    }
  }
  walk(root, "")
  return entries
}

function runNode(script, args, { cwd, env }) {
  return spawnSync(process.execPath, [script, ...args], { cwd, env, encoding: "utf8" })
}

function realRepoPeritiaSnapshot() {
  const root = join(REPO, ".peritia")
  assert.equal(existsSync(root), true, "repository .peritia fixture exists")
  return snapshotTree(root)
}

function assertRepoUnchanged(before) {
  assert.deepEqual(realRepoPeritiaSnapshot(), before, "real repository .peritia unchanged")
  assert.equal(existsSync(join(REPO, ".peritia", "evidence")), false, "no repository evidence store write")
  assert.equal(existsSync(join(REPO, ".peritia", "reports")), false, "no repository reports write")
  assert.equal(existsSync(join(REPO, ".peritia", "cache")), false, "no repository cache write")
}

function featureModuleSource(value) {
  return `import { shared } from "./shared.mjs"\nexport const feature = shared + ${value - 1}\n`
}

function featureTestSource(value) {
  return `import test from "node:test"
import assert from "node:assert/strict"
import { feature } from "../src/feature.mjs"

test("feature value", () => {
  assert.equal(feature, ${value})
})
`
}

function createFixture({ label, headValue = 2 }) {
  const temp = makeTempRoot(label)
  const home = join(temp, "home")
  const env = isolatedEnv(home)
  const project = join(temp, "journey  project")
  for (const directory of [
    "src",
    "tests",
    "checks",
    "docs/specs",
    "docs/prompts",
    ".peritia",
  ]) {
    mkdirSync(join(project, directory), { recursive: true })
  }
  const specText = `---
id: SPEC-9001
title: Evidence vertical journey fixture
status: ready
profile: feature
files:
  - src/
  - tests/
---

# SPEC-9001: Evidence vertical journey fixture

## User Outcome

A small module exposes a stable integer feature value.

## Scope

- The feature MUST expose an integer feature value.
- The feature MUST NOT read outside the project root.

## Acceptance Criteria

1. The feature exposes the expected value.
2. The change stays inside src/ and tests/.
`
  const promptText = `# Implementation Prompt: SPEC-9001 Evidence vertical journey fixture

## Source Spec

- docs/specs/SPEC-9001-demo.md

## Requirements

- [required] [OB-1] The feature MUST expose an integer feature value (source: SPEC-9001 Scope)

## Structure

- [write] \`src/feature.mjs\` (source: SPEC-9001 files)
- [write] \`tests/feature.test.mjs\` (source: SPEC-9001 files)
- [read] \`src/shared.mjs\` (source: SPEC-9001 existing helper)

## Verification

- [required] [AC-1] Verify the feature exposes the expected value (source: SPEC-9001 AC-1)
- [required] [AC-2] Verify the change stays inside src/ and tests/ (source: SPEC-9001 AC-2)
`
  const specPath = "docs/specs/SPEC-9001-demo.md"
  const promptPath = "docs/prompts/SPEC-9001-demo.prompt.md"
  writeFileSync(join(project, specPath), specText)
  writeFileSync(join(project, promptPath), promptText)
  writeFileSync(join(project, ".peritia", "profile.json"), '{"version":1}\n')
  writeFileSync(join(project, "src", "shared.mjs"), "export const shared = 1\n")
  writeFileSync(join(project, "src", "feature.mjs"), featureModuleSource(1))
  writeFileSync(join(project, "tests", "feature.test.mjs"), featureTestSource(1))
  writeFileSync(join(project, "checks", "lint.mjs"), 'process.stdout.write("lint:ok\\n")\n')
  writeFileSync(
    join(project, "checks", "unit.mjs"),
    `import { feature } from "../src/feature.mjs"
if (!Number.isInteger(feature) || feature < 1) process.exit(1)
process.stdout.write("unit:ok\\n")
`,
  )
  git(project, ["init", "-q", "-b", "main"], env)
  git(project, ["config", "user.email", "test@example.invalid"], env)
  git(project, ["config", "user.name", "Test"], env)
  git(project, ["add", "-A"], env)
  git(project, ["commit", "-q", "-m", "base"], env)
  const base = git(project, ["rev-parse", "HEAD"], env)
  writeFileSync(join(project, "src", "feature.mjs"), featureModuleSource(headValue))
  writeFileSync(join(project, "tests", "feature.test.mjs"), featureTestSource(headValue))
  git(project, ["add", "-A"], env)
  git(project, ["commit", "-q", "-m", "head"], env)
  const head = git(project, ["rev-parse", "HEAD"], env)
  const checks = [
    {
      id: "lint",
      command: process.execPath,
      args: ["checks/lint.mjs"],
      required: true,
      effect_class: "read_only",
    },
    {
      id: "unit",
      command: process.execPath,
      args: ["checks/unit.mjs"],
      required: true,
      effect_class: "read_only",
    },
  ]
  const checksPath = join(temp, "checks.json")
  writeJson(checksPath, checks)
  const commitFeature = (value) => {
    writeFileSync(join(project, "src", "feature.mjs"), featureModuleSource(value))
    writeFileSync(join(project, "tests", "feature.test.mjs"), featureTestSource(value))
    git(project, ["add", "-A"], env)
    git(project, ["commit", "-q", "-m", `feature ${value}`], env)
    return git(project, ["rev-parse", "HEAD"], env)
  }
  return {
    temp,
    home,
    env,
    project,
    checks,
    checksPath,
    specPath,
    promptPath,
    specText,
    promptText,
    base,
    head,
    commitFeature,
    cleanup() {
      rmSync(temp, { recursive: true, force: true })
    },
  }
}

function packetFlags(fixture, { base, head, id = "journey-001", trusted = TRUSTED } = {}) {
  return [
    "--repo",
    fixture.project,
    "--base",
    base ?? fixture.base,
    "--head",
    head ?? fixture.head,
    "--spec",
    fixture.specPath,
    "--checks",
    fixture.checksPath,
    "--trusted-producer",
    trusted,
    "--created-at",
    CREATED,
    "--id",
    id,
    "--json",
  ]
}

function freshFacts(fixture, { base, head } = {}) {
  const spec = parseSpec(fixture.project, fixture.specPath)
  const checks = normalizeCheckDescriptors(fixture.checks)
  const policyDigest = reviewPolicyDigest(spec.digest, checks)
  const baseSha = resolveCommit(fixture.project, base ?? fixture.base)
  const headSha = resolveCommit(fixture.project, head ?? fixture.head)
  const files = diffFiles(fixture.project, baseSha, headSha)
  const workingTree = workingTreeDigest(fixture.project)
  const reviewed = reviewedSubjectDigest({
    base: baseSha,
    head: headSha,
    workingTree,
    files,
  })
  return {
    spec,
    policyDigest,
    base: baseSha,
    head: headSha,
    files,
    workingTree,
    reviewed,
  }
}

function defaultObligations() {
  return [
    { id: "AC-1", kind: "AC", task: "journey-task" },
    { id: "AC-2", kind: "AC", task: "journey-task" },
  ]
}

function defaultBindings() {
  return [
    { obligation: "AC-1", predicate: "lint", confirmed: true, confirmed_by: "caller" },
    { obligation: "AC-2", predicate: "unit", confirmed: true, confirmed_by: "caller" },
  ]
}

function currentFromFacts(facts, overrides = {}) {
  return {
    subject: {
      base: facts.base,
      head: facts.head,
      working_tree_digest: facts.workingTree,
      reviewed_subject_digest: facts.reviewed,
    },
    policy_digest: facts.policyDigest,
    spec: {
      id: facts.spec.id,
      digest: facts.spec.digest,
      scope: [...facts.spec.scope],
    },
    trusted_producers: [TRUSTED],
    required_checks: ["lint", "unit"],
    authorized_exceptions: [],
    now: CREATED,
    obligations: defaultObligations(),
    bindings: defaultBindings(),
    ...overrides,
  }
}

function currentFromPacket(packet, overrides = {}) {
  return {
    subject: {
      base: packet.subject.base,
      head: packet.subject.head,
      working_tree_digest: packet.subject.working_tree_digest,
      reviewed_subject_digest: packet.subject.reviewed_subject_digest,
    },
    policy_digest: packet.policy_digest,
    spec: {
      id: packet.spec.id,
      digest: packet.spec.digest,
      scope: [...packet.spec.scope],
    },
    trusted_producers: [TRUSTED],
    required_checks: packet.checks.filter((check) => check.required).map((check) => check.id),
    authorized_exceptions: [],
    now: CREATED,
    obligations: defaultObligations(),
    bindings: defaultBindings(),
    ...overrides,
  }
}

function findingsFor(packet, { mutateFindings = null, packetOverride = null } = {}) {
  const target = packetOverride ?? packet
  const packetDigestValue = digestOf(target)
  const findings = {
    schema_version: "1.0.0",
    packet_digest: packetDigestValue,
    findings: [],
    criteria_coverage: target.spec.criteria.map((criterion, index) => ({
      id: criterion.id,
      status: "satisfied",
      evidence_refs: [index === 0 ? "check:lint" : "check:unit"],
    })),
  }
  if (mutateFindings) mutateFindings(findings)
  findings.findings_digest = findingsDigest(findings)
  const verdict = {
    schema_version: "1.0.0",
    packet_digest: packetDigestValue,
    findings_digest: findings.findings_digest,
    semantic: "APPROVE",
    rationale: "model-free journey fixture",
  }
  return { findings, verdict }
}

function reviewAuthorityFor(packet) {
  return {
    subject: {
      reviewed_subject_digest: packet.subject.reviewed_subject_digest,
      spec_digest: packet.spec.digest,
      policy_digest: packet.policy_digest,
    },
    subjectiveCriteria: [],
    semanticJudgments: [],
    evidenceEligibility: packet.spec.criteria.map((criterion, index) => ({
      criterion: criterion.id,
      reference: index === 0 ? "check:lint" : "check:unit",
    })),
  }
}

function writeReviewAuthority(temp, packet, name = "semantic-authority.json") {
  const path = join(temp, name)
  writeJson(path, reviewAuthorityFor(packet))
  return path
}

function writeFindings(temp, packet, prefix, options = {}) {
  const { findings, verdict } = findingsFor(packet, options)
  const findingsPath = join(temp, `${prefix}-findings.json`)
  const verdictPath = join(temp, `${prefix}-verdict.json`)
  writeJson(findingsPath, findings)
  writeJson(verdictPath, verdict)
  return { findings, verdict, findingsPath, verdictPath }
}

function implementationBundle(fixture, { packet, base, head, id = "receipt-9001" }) {
  const specDigest = sha256Digest(fixture.specText)
  const promptDigest = sha256Digest(fixture.promptText)
  const contractSha = createHash("sha256").update(`${specDigest}:${promptDigest}`).digest("hex")
  const baseDigest = sha256Digest(`base:${base ?? fixture.base}`)
  const subject = { base: baseDigest, tree: packet.subject.reviewed_subject_digest }
  const readDigest = sha256Digest(readFileSync(join(fixture.project, "src", "shared.mjs")))
  const testRun = spawnSync(process.execPath, ["--test", "tests/feature.test.mjs"], {
    cwd: fixture.project,
    env: fixture.env,
    encoding: "utf8",
  })
  assert.equal(testRun.status, 0, `independent node --test oracle: ${testRun.stderr || testRun.stdout}`)
  const oracle = {
    provider: "node:test",
    command: "node --test tests/feature.test.mjs",
  }
  const inputs = [{ ref: "src/shared.mjs", digest: readDigest }]
  const contract = {
    spec: {
      id: "SPEC-9001",
      path: fixture.specPath,
      digest: specDigest,
    },
    prompt: {
      path: fixture.promptPath,
      body_digest: promptDigest,
    },
    contract_sha: contractSha,
    criteria: [{ id: "AC-1" }, { id: "AC-2" }],
    obligations: [{ id: "OB-1", modality: "MUST" }],
    write_targets: ["src/feature.mjs", "tests/feature.test.mjs"],
    read_dependencies: ["src/shared.mjs"],
  }
  const receipt = {
    schema_version: "1.0.0",
    producer: { name: "implementation-receipt", version: "1.0.0" },
    id,
    created_at: "2026-12-19T00:00:00Z",
    spec: { id: "SPEC-9001", digest: specDigest },
    prompt: { path: fixture.promptPath, body_digest: promptDigest },
    contract: { digest: contractSha },
    subject,
    changed_files: [...packet.diff.files].sort(),
    read_dependencies: [{ path: "src/shared.mjs", digest: readDigest }],
    criteria: [
      { id: "AC-1", status: "pass", evidence_refs: ["run:green"] },
      { id: "AC-2", status: "pass", evidence_refs: ["run:green"] },
    ],
    obligations: [{ id: "OB-1", disposition: "satisfied", evidence_refs: ["run:green"] }],
    exceptions: [],
    evidence: [],
  }
  const context = {
    specText: fixture.specText,
    promptText: fixture.promptText,
    contract,
    subject,
    changedFiles: [...packet.diff.files].sort(),
    readSnapshot: { "src/shared.mjs": readDigest },
    runs: [
      {
        id: "green",
        provider: oracle.provider,
        command: oracle.command,
        exitCode: testRun.status,
        stdout: testRun.stdout,
        stderr: testRun.stderr,
        subject,
        policy_digest: packet.policy_digest,
        inputs,
        oracle,
      },
    ],
    trustedProducers: [],
    policyDigest: packet.policy_digest,
    inputs,
    oracle,
    eligibility: {
      criteria: {
        "AC-1": { deterministic: ["run:green"] },
        "AC-2": { deterministic: ["run:green"] },
      },
      obligations: {
        "OB-1": { deterministic: ["run:green"] },
      },
    },
  }
  return { receipt, context }
}

function runImplementationReceipt(fixture, receiptPath, contextPath, { viaWrapper = false } = {}) {
  const args = ["--receipt", receiptPath, "--context", contextPath, "--json"]
  if (viaWrapper) {
    return runNode(WRAPPER, ["implementation", "receipt", ...args], {
      cwd: fixture.project,
      env: fixture.env,
    })
  }
  return runNode(IMPLEMENTATION_RECEIPT_SCRIPT, args, {
    cwd: fixture.project,
    env: fixture.env,
  })
}

function gateSnapshot(stdout) {
  const parsed = JSON.parse(stdout)
  const codes = (items) => [...new Set(items.map((item) => item.code))].sort()
  const reasonDetails = parsed.reasons
    .map((reason) => ({
      code: reason.code,
      predicate: reason.predicate ?? null,
      field: reason.field ?? null,
      check: reason.check ?? null,
      receipt: reason.receipt ?? null,
    }))
    .sort((left, right) => JSON.stringify(left).localeCompare(JSON.stringify(right)))
  const disclosures = parsed.disclosures
    .map((disclosure) => ({
      code: disclosure.code,
      receipt: disclosure.receipt ?? null,
      predicate: disclosure.predicate ?? null,
      level: disclosure.level ?? null,
      basis: disclosure.basis ?? null,
    }))
    .sort((left, right) => JSON.stringify(left).localeCompare(JSON.stringify(right)))
  return {
    decision: parsed.decision,
    reason_codes: codes(parsed.reasons),
    reasons: reasonDetails,
    disclosure_codes: codes(parsed.disclosures),
    disclosures,
  }
}

function assertGateEquivalent(label, direct, stored, expectedDecision = null) {
  assert.equal(stored.status, direct.status, `${label}: exit status (${direct.stderr} | ${stored.stderr})`)
  assert.equal(stored.stdout, direct.stdout, `${label}: stdout bytes`)
  assert.equal(stored.stderr, direct.stderr, `${label}: stderr bytes`)
  const directSnapshot = gateSnapshot(direct.stdout)
  const storedSnapshot = gateSnapshot(stored.stdout)
  assert.deepEqual(storedSnapshot, directSnapshot, `${label}: normalized snapshot`)
  if (expectedDecision !== null) {
    assert.equal(directSnapshot.decision, expectedDecision, `${label}: decision`)
  }
  return directSnapshot
}

function assertOnlyApprovedStoreAdditions(before, after, runId, { receiptCount = 2 } = {}) {
  const beforeMap = new Map(before.map((entry) => [entry[0], entry[2] ?? null]))
  const added = after.filter((entry) => !beforeMap.has(entry[0]))
  const addedFiles = added.filter((entry) => entry[1] === "file").map((entry) => entry[0]).sort()
  const expectedFiles = [
    `.peritia/evidence/runs/${runId}/artifacts/packet.json`,
    `.peritia/evidence/runs/${runId}/manifest.json`,
    ...(receiptCount === 2
      ? [
          `.peritia/evidence/runs/${runId}/receipts/receipt-check-lint.json`,
          `.peritia/evidence/runs/${runId}/receipts/receipt-check-unit.json`,
        ]
      : [`.peritia/evidence/runs/${runId}/receipts/receipt-check-lint.json`]),
  ].sort()
  assert.deepEqual(addedFiles, expectedFiles, "only approved evidence store files added")
  for (const entry of added) {
    assert.equal(
      entry[0] === ".peritia" ||
        entry[0] === ".peritia/evidence" ||
        entry[0] === ".peritia/evidence/runs" ||
        entry[0] === `.peritia/evidence/runs/${runId}` ||
        entry[0].startsWith(`.peritia/evidence/runs/${runId}/`),
      true,
      `unexpected path added: ${entry[0]}`,
    )
  }
  for (const entry of before) {
    const current = after.find((candidate) => candidate[0] === entry[0])
    assert.deepEqual(current, entry, `pre-existing path changed: ${entry[0]}`)
  }
}

function evidenceQuery(fixture, verb, args, { viaWrapper = false } = {}) {
  const runArgs = [verb, ...args]
  if (viaWrapper) {
    return runNode(WRAPPER, ["evidence", ...runArgs], {
      cwd: fixture.project,
      env: fixture.env,
    })
  }
  return runNode(CONTEXT_SCRIPT, runArgs, {
    cwd: fixture.project,
    env: fixture.env,
  })
}

function parseJsonOutput(result, label) {
  assert.equal(result.stderr, "", `${label}: stderr empty`)
  try {
    return JSON.parse(result.stdout)
  } catch (error) {
    assert.fail(`${label}: invalid JSON (${error.message}): ${result.stdout.slice(0, 200)}`)
  }
}

function assertNoEnforcedAllow(text, label) {
  assert.doesNotMatch(text, /"enforce_eligible":true/, `${label}: no enforced eligibility`)
  assert.doesNotMatch(text, /"decision":"allow"/, `${label}: no gate allow claim`)
}

test("isolated implementation-to-review and resumed-agent journey is direct-versus-stored equivalent with post-green invalidation", () => {
  const repoBefore = realRepoPeritiaSnapshot()
  const fixture = createFixture({ label: "peritia-vertical-journey-green-", headValue: 2 })
  try {
    const { temp, project, env } = fixture
    const projectBefore = snapshotTree(project, { skipGit: true })
    const basePacketFlags = packetFlags(fixture, { id: "journey-001" })

    // 1. Default collection writes nothing and matches the wrapper.
    const defaultPacket = runNode(PACKET_SCRIPT, basePacketFlags, { cwd: project, env })
    assert.equal(defaultPacket.status, 0, defaultPacket.stderr)
    assert.equal(defaultPacket.stderr, "")
    assert.equal(existsSync(join(project, ".peritia", "evidence")), false)
    assert.deepEqual(snapshotTree(project, { skipGit: true }), projectBefore)

    const wrapperDefault = runNode(WRAPPER, ["review", "packet", ...basePacketFlags], {
      cwd: project,
      env,
    })
    assert.equal(wrapperDefault.status, 0, wrapperDefault.stderr)
    assert.equal(wrapperDefault.stdout, defaultPacket.stdout, "wrapper/direct collect stdout parity")
    assert.equal(wrapperDefault.stderr, defaultPacket.stderr, "wrapper/direct collect stderr parity")

    const defaultEnvelope = JSON.parse(defaultPacket.stdout)
    const packet = defaultEnvelope.packet
    assert.equal(validatePacket(packet).ok, true)
    assert.equal(defaultEnvelope.collection.status, "complete")
    assert.deepEqual(
      packet.evidence.map((receipt) => receipt.results[0].result),
      ["pass", "pass"],
    )
    assert.equal(packet.checks.some((check) => check.id === "lint" && check.required), true)
    assert.equal(packet.checks.some((check) => check.id === "unit" && check.required), true)

    // Fresh read-only re-observation agrees with the collected packet subject/spec.
    const greenFacts = freshFacts(fixture)
    assert.equal(greenFacts.spec.id, packet.spec.id)
    assert.equal(greenFacts.spec.digest, packet.spec.digest)
    assert.deepEqual(greenFacts.files, packet.diff.files)
    assert.equal(greenFacts.policyDigest, packet.policy_digest)
    assert.equal(greenFacts.base, packet.subject.base)
    assert.equal(greenFacts.head, packet.subject.head)
    assert.equal(greenFacts.workingTree, packet.subject.working_tree_digest)
    assert.equal(greenFacts.reviewed, packet.subject.reviewed_subject_digest)

    // 2. Implementation receipt validation through the public CLI and wrapper.
    const greenImplementation = implementationBundle(fixture, { packet, base: fixture.base, head: fixture.head })
    const greenReceiptPath = join(temp, "implementation-green-receipt.json")
    const greenContextPath = join(temp, "implementation-green-context.json")
    writeJson(greenReceiptPath, greenImplementation.receipt)
    writeJson(greenContextPath, greenImplementation.context)
    const receiptBefore = { receipt: readFileSync(greenReceiptPath, "utf8"), context: readFileSync(greenContextPath, "utf8") }
    const receiptDirect = runImplementationReceipt(fixture, greenReceiptPath, greenContextPath)
    assert.equal(receiptDirect.status, 0, `${receiptDirect.stdout}\n${receiptDirect.stderr}`)
    const receiptWrapper = runImplementationReceipt(fixture, greenReceiptPath, greenContextPath, { viaWrapper: true })
    assert.equal(receiptWrapper.status, 0, `${receiptWrapper.stdout}\n${receiptWrapper.stderr}`)
    assert.equal(receiptWrapper.stdout, receiptDirect.stdout, "wrapper/direct implementation receipt parity")
    assert.equal(receiptWrapper.stderr, receiptDirect.stderr)
    const receiptResult = JSON.parse(receiptDirect.stdout)
    assert.equal(receiptResult.ok, true)
    assert.deepEqual(receiptResult.findings, [])
    assert.equal(receiptResult.receipt.quality_claim, "not_claimed")
    assert.equal(receiptResult.receipt.semantic_equivalence, "unknown")
    assert.equal(readFileSync(greenReceiptPath, "utf8"), receiptBefore.receipt)
    assert.equal(readFileSync(greenContextPath, "utf8"), receiptBefore.context)

    // 3. Publication writes only approved store paths and repeats idempotently.
    const publish = runNode(PACKET_SCRIPT, [...basePacketFlags, "--store-publish"], {
      cwd: project,
      env,
    })
    assert.equal(publish.status, 0, publish.stderr)
    assert.equal(publish.stdout, defaultPacket.stdout, "publication leaves stdout unchanged")
    const createdMatch = /^store: created (review-[a-f0-9]+) @ \.peritia\/evidence\/runs\/\1\/manifest\.json$/m.exec(
      publish.stderr,
    )
    assert.ok(createdMatch, `store created line: ${publish.stderr}`)
    const run1 = createdMatch[1]
    assert.equal(run1, defaultReviewRunId(packet))
    const afterPublish = snapshotTree(project, { skipGit: true })
    assertOnlyApprovedStoreAdditions(projectBefore, afterPublish, run1, { receiptCount: 2 })

    const repeatPublish = runNode(PACKET_SCRIPT, [...basePacketFlags, "--store-publish"], {
      cwd: project,
      env,
    })
    assert.equal(repeatPublish.status, 0, repeatPublish.stderr)
    assert.equal(repeatPublish.stdout, defaultPacket.stdout)
    assert.match(repeatPublish.stderr, new RegExp(`^store: idempotent ${run1} @ \\.peritia/evidence/runs/${run1}/manifest\\.json\\n?$`))
    assert.deepEqual(snapshotTree(project, { skipGit: true }), afterPublish, "repeat publish is idempotent")

    const loaded1 = loadStoredReviewPacket({ project, reference: `${run1}/packet.json` })
    assert.equal(loaded1.ok, true, JSON.stringify(loaded1))
    assert.deepEqual(loaded1.packet, packet)
    assert.equal(loaded1.receipts.length, 2)
    const listed1 = listRuns({ project })
    assert.equal(listed1.ok, true)
    assert.deepEqual(listed1.entries.map((entry) => entry.runId), [run1])
    assert.equal(listed1.entries[0].status, "complete")
    const manifest1 = JSON.parse(
      readFileSync(join(project, ".peritia/evidence/runs", run1, "manifest.json"), "utf8"),
    )
    assert.equal(manifest1.layout_version, "1.0.0")
    assert.equal(manifest1.kind, "review-packet")
    assert.equal(manifest1.run_id, run1)

    // 4. Review gate assessment and enforced rerun: direct packet file equals stored packet.
    const greenBundle = writeFindings(temp, packet, "green")
    const packetPath1 = join(project, `.peritia/evidence/runs/${run1}/artifacts/packet.json`)
    const gateTreeBefore = snapshotTree(project, { skipGit: true })
    const assessmentCommon = [
      "--findings",
      greenBundle.findingsPath,
      "--verdict",
      greenBundle.verdictPath,
      "--trusted-producer",
      TRUSTED,
      "--json",
    ]
    const assessmentDirect = runNode(
      GATE_SCRIPT,
      ["--packet", packetPath1, ...assessmentCommon],
      { cwd: project, env },
    )
    const assessmentStoredWrapper = runNode(
      WRAPPER,
      [
        "review",
        "gate",
        "--stored-packet",
        `${run1}/packet.json`,
        "--store-project",
        project,
        ...assessmentCommon,
      ],
      { cwd: project, env },
    )
    const assessmentSnapshot = assertGateEquivalent(
      "green assessment direct-vs-stored",
      assessmentDirect,
      assessmentStoredWrapper,
      "allow",
    )
    assert.deepEqual(assessmentSnapshot.reason_codes, [])

    // No trust uplift: without trusted producers direct and stored both deny.
    const untrustedCommon = [
      "--findings",
      greenBundle.findingsPath,
      "--verdict",
      greenBundle.verdictPath,
      "--json",
    ]
    const untrustedDirect = runNode(
      GATE_SCRIPT,
      ["--packet", packetPath1, ...untrustedCommon],
      { cwd: project, env },
    )
    const untrustedStored = runNode(
      GATE_SCRIPT,
      ["--stored-packet", `${run1}/packet.json`, "--store-project", project, ...untrustedCommon],
      { cwd: project, env },
    )
    const untrustedSnapshot = assertGateEquivalent(
      "untrusted assessment direct-vs-stored",
      untrustedDirect,
      untrustedStored,
      "deny",
    )
    assert.ok(untrustedSnapshot.reason_codes.includes("untrusted_producer"))

    const authorityPath = writeReviewAuthority(temp, packet)
    const enforceDirect = runNode(
      GATE_SCRIPT,
      [
        "--enforce",
        "--packet",
        packetPath1,
        "--findings",
        greenBundle.findingsPath,
        "--verdict",
        greenBundle.verdictPath,
        "--repo",
        project,
        "--base",
        fixture.base,
        "--head",
        fixture.head,
        "--spec",
        fixture.specPath,
        "--checks",
        fixture.checksPath,
        "--trusted-producer",
        TRUSTED,
        "--required-check",
        "lint",
        "--required-check",
        "unit",
        "--semantic-authority",
        authorityPath,
        "--json",
      ],
      { cwd: project, env },
    )
    assert.equal(enforceDirect.status, 0, `${enforceDirect.stdout}\n${enforceDirect.stderr}`)
    const enforceStored = runNode(
      WRAPPER,
      [
        "review",
        "gate",
        "--enforce",
        "--stored-packet",
        `${run1}/packet.json`,
        "--findings",
        greenBundle.findingsPath,
        "--verdict",
        greenBundle.verdictPath,
        "--repo",
        project,
        "--base",
        fixture.base,
        "--head",
        fixture.head,
        "--spec",
        fixture.specPath,
        "--checks",
        fixture.checksPath,
        "--trusted-producer",
        TRUSTED,
        "--required-check",
        "lint",
        "--required-check",
        "unit",
        "--semantic-authority",
        authorityPath,
        "--json",
      ],
      { cwd: project, env },
    )
    const enforceSnapshot = assertGateEquivalent(
      "green enforced direct-vs-stored",
      enforceDirect,
      enforceStored,
      "allow",
    )
    assert.deepEqual(enforceSnapshot.reason_codes, [])
    assert.deepEqual(snapshotTree(project, { skipGit: true }), gateTreeBefore, "gate is read-only")
    assert.equal(existsSync(join(project, ".peritia", "reports")), false)
    assert.equal(existsSync(join(project, ".peritia", "cache")), false)

    // 5. Read-only query/context re-observation over the stored run.
    const current1Path = join(temp, "current-run1.json")
    writeJson(current1Path, currentFromPacket(packet))
    const storeBeforeQueries = snapshotTree(join(project, ".peritia"))
    const queryExpectations = [
      ["status", ["--project", project, "--current", current1Path, "--json"], 0],
      ["list", ["--project", project, "--current", current1Path, "--json"], 0],
      ["show", ["--project", project, "--run", run1, "--current", current1Path, "--json"], 0],
      ["explain", ["--project", project, "--run", run1, "--current", current1Path, "--json"], 0],
      ["pending", ["--project", project, "--run", run1, "--current", current1Path, "--json"], 0],
      [
        "context",
        ["--project", project, "--run", run1, "--current", current1Path, "--max-bytes", "8000", "--json"],
        0,
      ],
    ]
    for (const [verb, args, expectedStatus] of queryExpectations) {
      const result = evidenceQuery(fixture, verb, args)
      assert.equal(result.status, expectedStatus, `${verb}: ${result.stderr}`)
      const parsed = parseJsonOutput(result, verb)
      assert.equal(parsed.kind, verb)
      assert.equal(parsed.query_only, true)
      assert.match(parsed.authorization, /never approval/)
      assertNoEnforcedAllow(result.stdout, verb)
      if (verb === "status" || verb === "list") {
        assert.equal(parsed.store.present, true)
      }
      if (verb === "show") {
        assert.equal(parsed.run.run_id, run1)
        assert.equal(parsed.run.receipts.length >= 1, true)
        assert.equal(parsed.run.receipts.every((receipt) => receipt.provenance.enforce_eligible === false), true)
      }
      if (verb === "explain") {
        assert.equal(parsed.forward.length >= 2, true)
        assert.ok(parsed.reverse.some((entry) => entry.predicate === "lint"))
        assert.equal(parsed.forward.every((entry) => entry.assessment.authorization === "none"), true)
      }
      if (verb === "pending") {
        assert.equal(parsed.obligations.length, 2)
        assert.equal(parsed.obligations.every((item) => item.state === "pass"), true)
        assert.equal(parsed.obligations.every((item) => item.verified === true), true)
        assert.equal(parsed.obligations.every((item) => item.enforce_eligible === false), true)
        assert.equal(parsed.verified.length >= 2, true)
        assert.equal(parsed.verified.every((item) => item.assessment_eligible === true), true)
      }
      if (verb === "context") {
        assert.equal(parsed.budget.required_unknowns_preserved, true)
        assert.equal(parsed.verified.length >= 2, true)
        assert.equal(parsed.pending.length, 0)
      }
    }
    for (const verb of ["pending", "context"]) {
      const args =
        verb === "context"
          ? ["--project", project, "--run", run1, "--current", current1Path, "--max-bytes", "8000", "--json"]
          : ["--project", project, "--run", run1, "--current", current1Path, "--json"]
      const directRepeat = evidenceQuery(fixture, verb, args)
      const wrapperRepeat = evidenceQuery(fixture, verb, args, { viaWrapper: true })
      assert.equal(directRepeat.stdout, wrapperRepeat.stdout, `${verb}: wrapper/direct parity`)
      assert.equal(directRepeat.status, wrapperRepeat.status)
      assert.equal(directRepeat.stderr, wrapperRepeat.stderr)
    }
    assert.deepEqual(
      snapshotTree(join(project, ".peritia")),
      storeBeforeQueries,
      "read-only queries never write or mutate the store",
    )

    // 6. Post-green edit: still-green checks but a new subject invalidates prior evidence.
    const head2 = fixture.commitFeature(3)
    const postTest = spawnSync(process.execPath, ["--test", "tests/feature.test.mjs"], {
      cwd: project,
      env,
      encoding: "utf8",
    })
    assert.equal(postTest.status, 0, `${postTest.stdout}\n${postTest.stderr}`)
    const postFacts = freshFacts(fixture, { base: fixture.base, head: head2 })
    assert.notEqual(postFacts.head, packet.subject.head)
    assert.notEqual(postFacts.reviewed, packet.subject.reviewed_subject_digest)

    // A resumed agent with no transcript first discovers the stored run and
    // reads bounded context without pretending to know current facts.
    const resumedList = evidenceQuery(fixture, "list", [
      "--project",
      project,
      "--run",
      run1,
      "--json",
    ])
    assert.equal(resumedList.status, 0, resumedList.stderr)
    const resumedListJson = parseJsonOutput(resumedList, "resumed list")
    assert.equal(resumedListJson.store.present, true)
    assert.equal(resumedListJson.runs.some((run) => run.run_id === run1), true)
    assertNoEnforcedAllow(resumedList.stdout, "resumed list")

    const resumedNoCurrent = evidenceQuery(fixture, "context", [
      "--project",
      project,
      "--run",
      run1,
      "--max-bytes",
      "8000",
      "--json",
    ])
    assert.equal(resumedNoCurrent.status, 0, resumedNoCurrent.stderr)
    const resumedNoCurrentJson = parseJsonOutput(resumedNoCurrent, "resumed context without current")
    assert.equal(resumedNoCurrentJson.verified.length, 0)
    assert.equal(
      resumedNoCurrentJson.required_unknowns.some((item) => item.code === "missing-current-subject"),
      true,
    )
    assert.equal(resumedNoCurrentJson.budget.required_unknowns_preserved, true)
    assertNoEnforcedAllow(resumedNoCurrent.stdout, "resumed context without current")

    const staleCurrentPath = join(temp, "current-post-edit.json")
    writeJson(staleCurrentPath, currentFromFacts(postFacts))

    const stalePending = evidenceQuery(fixture, "pending", [
      "--project",
      project,
      "--run",
      run1,
      "--current",
      staleCurrentPath,
      "--json",
    ])
    assert.equal(stalePending.status, 0, stalePending.stderr)
    const stalePendingJson = parseJsonOutput(stalePending, "stale pending")
    assert.equal(stalePendingJson.obligations.every((item) => item.state === "stale"), true)
    assert.equal(stalePendingJson.verified.length, 0)
    assertNoEnforcedAllow(stalePending.stdout, "stale pending")

    const staleContext = evidenceQuery(fixture, "context", [
      "--project",
      project,
      "--run",
      run1,
      "--current",
      staleCurrentPath,
      "--max-bytes",
      "8000",
      "--json",
    ])
    assert.equal(staleContext.status, 0, staleContext.stderr)
    const staleContextJson = parseJsonOutput(staleContext, "stale context")
    assert.equal(staleContextJson.pending.every((item) => item.state === "stale"), true)
    assert.equal(staleContextJson.verified.length, 0)
    assert.equal(staleContextJson.budget.required_unknowns_preserved, true)
    assert.equal(staleContextJson.pending.every((item) => typeof item.suggestion === "string"), true)
    assertNoEnforcedAllow(staleContext.stdout, "stale context")

    // Enforced gate with the old stored packet still freshly observes head2 and denies.
    const staleEnforceDirect = runNode(
      GATE_SCRIPT,
      [
        "--enforce",
        "--packet",
        packetPath1,
        "--findings",
        greenBundle.findingsPath,
        "--verdict",
        greenBundle.verdictPath,
        "--repo",
        project,
        "--base",
        fixture.base,
        "--head",
        head2,
        "--spec",
        fixture.specPath,
        "--checks",
        fixture.checksPath,
        "--trusted-producer",
        TRUSTED,
        "--required-check",
        "lint",
        "--required-check",
        "unit",
        "--semantic-authority",
        authorityPath,
        "--json",
      ],
      { cwd: project, env },
    )
    const staleEnforceStored = runNode(
      GATE_SCRIPT,
      [
        "--enforce",
        "--stored-packet",
        `${run1}/packet.json`,
        "--findings",
        greenBundle.findingsPath,
        "--verdict",
        greenBundle.verdictPath,
        "--repo",
        project,
        "--base",
        fixture.base,
        "--head",
        head2,
        "--spec",
        fixture.specPath,
        "--checks",
        fixture.checksPath,
        "--trusted-producer",
        TRUSTED,
        "--required-check",
        "lint",
        "--required-check",
        "unit",
        "--semantic-authority",
        authorityPath,
        "--json",
      ],
      { cwd: project, env },
    )
    assert.equal(staleEnforceDirect.status, 1, `${staleEnforceDirect.stdout}\n${staleEnforceDirect.stderr}`)
    const staleEnforceSnapshot = assertGateEquivalent(
      "post-green stale enforced direct-vs-stored",
      staleEnforceDirect,
      staleEnforceStored,
      "deny",
    )
    assert.ok(staleEnforceSnapshot.reason_codes.includes("stale_subject"))

    // 7. Resumed agent: reads bounded context only, re-observes and publishes fresh evidence.
    const run1TreeBeforeRun2 = snapshotTree(join(project, ".peritia/evidence/runs", run1))
    const projectBeforeRun2 = snapshotTree(project, { skipGit: true })
    const wrapperFresh = runNode(
      WRAPPER,
      ["review", "packet", ...packetFlags(fixture, { id: "journey-002", head: head2 }), "--store-publish"],
      { cwd: project, env },
    )
    assert.equal(wrapperFresh.status, 0, wrapperFresh.stderr)
    const freshCreated = /^store: created (review-[a-f0-9]+) @ /m.exec(wrapperFresh.stderr)
    assert.ok(freshCreated, wrapperFresh.stderr)
    const run2 = freshCreated[1]
    assert.notEqual(run2, run1)
    const packet2 = JSON.parse(wrapperFresh.stdout).packet
    const postFacts2 = freshFacts(fixture, { base: fixture.base, head: head2 })
    assert.equal(packet2.subject.reviewed_subject_digest, postFacts2.reviewed)
    assert.equal(packet2.subject.head, head2)
    assert.equal(packet2.subject.base, fixture.base)

    // Only approved run2 paths are added; old run bytes remain immutable.
    assertOnlyApprovedStoreAdditions(
      projectBeforeRun2,
      snapshotTree(project, { skipGit: true }),
      run2,
      { receiptCount: 2 },
    )
    const run1TreeAfterRun2 = snapshotTree(join(project, ".peritia/evidence/runs", run1))
    assert.deepEqual(run1TreeAfterRun2, run1TreeBeforeRun2, "run1 remains immutable")

    const current2Path = join(temp, "current-run2.json")
    writeJson(current2Path, currentFromFacts(postFacts2))
    const freshPending = evidenceQuery(fixture, "pending", [
      "--project",
      project,
      "--run",
      run2,
      "--current",
      current2Path,
      "--json",
    ])
    assert.equal(freshPending.status, 0, freshPending.stderr)
    const freshPendingJson = parseJsonOutput(freshPending, "fresh pending")
    assert.equal(freshPendingJson.obligations.every((item) => item.state === "pass"), true)
    assert.equal(freshPendingJson.verified.length >= 2, true)
    assertNoEnforcedAllow(freshPending.stdout, "fresh pending")

    const freshContext = evidenceQuery(fixture, "context", [
      "--project",
      project,
      "--run",
      run2,
      "--current",
      current2Path,
      "--max-bytes",
      "8000",
      "--json",
    ])
    assert.equal(freshContext.status, 0, freshContext.stderr)
    const freshContextJson = parseJsonOutput(freshContext, "fresh context")
    assert.equal(freshContextJson.verified.length >= 2, true)
    assert.equal(freshContextJson.pending.length, 0)
    assert.equal(freshContextJson.budget.required_unknowns_preserved, true)
    assert.equal(freshContextJson.query_only, true)
    assert.match(freshContextJson.authorization, /never approval/)
    assertNoEnforcedAllow(freshContext.stdout, "fresh context")

    const freshBundle = writeFindings(temp, packet2, "fresh")
    const packetPath2 = join(project, `.peritia/evidence/runs/${run2}/artifacts/packet.json`)
    const freshAssessmentDirect = runNode(
      GATE_SCRIPT,
      ["--packet", packetPath2, "--findings", freshBundle.findingsPath, "--verdict", freshBundle.verdictPath, "--trusted-producer", TRUSTED, "--json"],
      { cwd: project, env },
    )
    const freshAssessmentStored = runNode(
      GATE_SCRIPT,
      [
        "--stored-packet",
        `${run2}/packet.json`,
        "--store-project",
        project,
        "--findings",
        freshBundle.findingsPath,
        "--verdict",
        freshBundle.verdictPath,
        "--trusted-producer",
        TRUSTED,
        "--json",
      ],
      { cwd: project, env },
    )
    assertGateEquivalent("fresh assessment direct-vs-stored", freshAssessmentDirect, freshAssessmentStored, "allow")

    const freshAuthorityPath = writeReviewAuthority(temp, packet2, "semantic-authority-run2.json")
    const freshEnforceDirect = runNode(
      GATE_SCRIPT,
      [
        "--enforce",
        "--packet",
        packetPath2,
        "--findings",
        freshBundle.findingsPath,
        "--verdict",
        freshBundle.verdictPath,
        "--repo",
        project,
        "--base",
        fixture.base,
        "--head",
        head2,
        "--spec",
        fixture.specPath,
        "--checks",
        fixture.checksPath,
        "--trusted-producer",
        TRUSTED,
        "--required-check",
        "lint",
        "--required-check",
        "unit",
        "--semantic-authority",
        freshAuthorityPath,
        "--json",
      ],
      { cwd: project, env },
    )
    const freshEnforceStored = runNode(
      GATE_SCRIPT,
      [
        "--enforce",
        "--stored-packet",
        `${run2}/packet.json`,
        "--store-project",
        project,
        "--findings",
        freshBundle.findingsPath,
        "--verdict",
        freshBundle.verdictPath,
        "--repo",
        project,
        "--base",
        fixture.base,
        "--head",
        head2,
        "--spec",
        fixture.specPath,
        "--checks",
        fixture.checksPath,
        "--trusted-producer",
        TRUSTED,
        "--required-check",
        "lint",
        "--required-check",
        "unit",
        "--semantic-authority",
        freshAuthorityPath,
        "--json",
      ],
      { cwd: project, env },
    )
    assertGateEquivalent("fresh enforced direct-vs-stored", freshEnforceDirect, freshEnforceStored, "allow")

    // Implementation receipt: old receipt becomes stale against fresh context; fresh one validates.
    const freshImplementation = implementationBundle(fixture, { packet: packet2, base: fixture.base, head: head2, id: "receipt-9002" })
    const freshReceiptPath = join(temp, "implementation-fresh-receipt.json")
    const freshContextPath2 = join(temp, "implementation-fresh-context.json")
    writeJson(freshReceiptPath, freshImplementation.receipt)
    writeJson(freshContextPath2, freshImplementation.context)
    const freshReceiptRun = runImplementationReceipt(fixture, freshReceiptPath, freshContextPath2)
    assert.equal(freshReceiptRun.status, 0, freshReceiptRun.stderr)
    const freshReceiptResult = JSON.parse(freshReceiptRun.stdout)
    assert.equal(freshReceiptResult.ok, true)
    assert.equal(freshReceiptResult.receipt.quality_claim, "not_claimed")

    const staleReceiptContextPath = join(temp, "implementation-stale-context.json")
    writeJson(staleReceiptContextPath, freshImplementation.context)
    const staleReceiptRun = runImplementationReceipt(fixture, greenReceiptPath, staleReceiptContextPath)
    assert.equal(staleReceiptRun.status, 1, staleReceiptRun.stderr)
    const staleReceiptResult = JSON.parse(staleReceiptRun.stdout)
    assert.equal(staleReceiptResult.ok, false)
    assert.ok(staleReceiptResult.findings.some((finding) => finding.code === "stale-subject"))

    const finalRuns = listRuns({ project })
    assert.equal(finalRuns.ok, true)
    assert.deepEqual(finalRuns.entries.map((entry) => entry.runId).sort(), [run1, run2].sort())
    assert.deepEqual(
      snapshotTree(join(project, ".peritia/evidence/runs", run1)),
      run1TreeAfterRun2,
      "superseded run1 remains unchanged after run2 publication",
    )
    assert.equal(existsSync(join(project, ".local")), false)
    assert.equal(existsSync(join(fixture.home, ".peritia")), false)
    assert.deepEqual(snapshotTree(fixture.home), [], "isolated HOME/XDG/TMPDIR stays untouched")
    assertRepoUnchanged(repoBefore)
  } finally {
    fixture.cleanup()
  }
  assert.equal(existsSync(fixture.temp), false, "temp journey project removed")
})

test("stale, forged, removed, unknown, missing, corrupt and truncated evidence are refused without writes", () => {
  const repoBefore = realRepoPeritiaSnapshot()
  const fixture = createFixture({ label: "peritia-vertical-journey-negative-", headValue: 2 })
  try {
    const { temp, project, env } = fixture
    const publish = runNode(
      PACKET_SCRIPT,
      [...packetFlags(fixture, { id: "negative-001" }), "--store-publish"],
      { cwd: project, env },
    )
    assert.equal(publish.status, 0, publish.stderr)
    const runId = /^store: created (review-[a-f0-9]+) @ /m.exec(publish.stderr)[1]
    const packet = JSON.parse(publish.stdout).packet
    const runDir = join(project, ".peritia/evidence/runs", runId)
    const packetPath = join(runDir, "artifacts/packet.json")
    const manifestPath = join(runDir, "manifest.json")
    const lintReceiptPath = join(runDir, "receipts/receipt-check-lint.json")
    const unitReceiptPath = join(runDir, "receipts/receipt-check-unit.json")
    const original = {
      packet: readFileSync(packetPath, "utf8"),
      manifest: readFileSync(manifestPath, "utf8"),
      lintReceipt: readFileSync(lintReceiptPath, "utf8"),
      unitReceipt: readFileSync(unitReceiptPath, "utf8"),
    }
    const restore = () => {
      writeFileSync(packetPath, original.packet)
      writeFileSync(manifestPath, original.manifest)
      writeFileSync(lintReceiptPath, original.lintReceipt)
      writeFileSync(unitReceiptPath, original.unitReceipt)
    }
    const bundle = writeFindings(temp, packet, "negative")
    const negativeAuthorityPath = writeReviewAuthority(
      temp,
      packet,
      "semantic-authority-negative.json",
    )
    const storedGate = (extraArgs = []) =>
      runNode(
        GATE_SCRIPT,
        [
          "--stored-packet",
          `${runId}/packet.json`,
          "--store-project",
          project,
          "--findings",
          bundle.findingsPath,
          "--verdict",
          bundle.verdictPath,
          "--trusted-producer",
          TRUSTED,
          "--json",
          ...extraArgs,
        ],
        { cwd: project, env },
      )
    const showRun = (run = runId) =>
      runNode(
        CONTEXT_SCRIPT,
        ["show", "--project", project, "--run", run, "--json"],
        { cwd: project, env },
      )
    const assertRefusedQuery = (result, label) => {
      assert.equal(result.status, 1, `${label}: exit 1 (${result.stderr})`)
      const parsed = parseJsonOutput(result, label)
      assert.ok(parsed.findings.length > 0, `${label}: explicit finding`)
      assertNoEnforcedAllow(result.stdout, label)
    }

    // Interrupted publication: incomplete collection is explicit and never verified.
    const incomplete = publishReviewPacket({
      project,
      packet,
      runId: "interrupted-run-001",
      collectionStatus: "incomplete",
    })
    assert.equal(incomplete.ok, true, JSON.stringify(incomplete))
    const incompleteLoad = loadStoredReviewPacket({
      project,
      reference: "interrupted-run-001/packet.json",
    })
    assert.equal(incompleteLoad.ok, false)
    assert.equal(incompleteLoad.reason, "incomplete-run")
    const interruptedQuery = runNode(
      CONTEXT_SCRIPT,
      ["show", "--project", project, "--run", "interrupted-run-001", "--json"],
      { cwd: project, env },
    )
    assertRefusedQuery(interruptedQuery, "interrupted run query")
    const initialStoreTree = snapshotTree(join(project, ".peritia"))

    // Baseline stored assessment allows with caller-supplied trust.
    const baseline = storedGate()
    assert.equal(baseline.status, 0, baseline.stderr)
    assert.equal(gateSnapshot(baseline.stdout).decision, "allow")

    // Missing run and removed artifact.
    const missingRunGate = runNode(
      GATE_SCRIPT,
      [
        "--stored-packet",
        "run-missing/packet.json",
        "--store-project",
        project,
        "--findings",
        bundle.findingsPath,
        "--verdict",
        bundle.verdictPath,
        "--trusted-producer",
        TRUSTED,
        "--json",
      ],
      { cwd: project, env },
    )
    assert.equal(missingRunGate.status, 2)
    assert.equal(missingRunGate.stdout, "")
    assert.match(missingRunGate.stderr, /^check-review-gate: stored packet missing:/)
    assertRefusedQuery(showRun("run-missing"), "missing run query")

    unlinkSync(lintReceiptPath)
    const removedTree = snapshotTree(runDir)
    const removedGate = storedGate()
    assert.equal(removedGate.status, 2)
    assert.equal(removedGate.stdout, "")
    assert.match(removedGate.stderr, /^check-review-gate: stored packet missing:/)
    assertRefusedQuery(showRun(), "removed receipt query")
    assert.deepEqual(snapshotTree(runDir), removedTree, "removed-artifact refusal writes nothing")
    restore()

    unlinkSync(manifestPath)
    const removedManifestGate = storedGate()
    assert.equal(removedManifestGate.status, 2)
    assert.equal(removedManifestGate.stdout, "")
    assert.match(removedManifestGate.stderr, /^check-review-gate: stored packet missing:/)
    assertRefusedQuery(showRun(), "removed manifest query")
    restore()

    // Corrupt and truncated stored artifacts.
    writeFileSync(packetPath, "{ not valid json")
    const corruptTree = snapshotTree(runDir)
    const corruptGate = storedGate()
    assert.equal(corruptGate.status, 2)
    assert.equal(corruptGate.stdout, "")
    assert.match(corruptGate.stderr, /^check-review-gate: stored packet corrupt:/)
    assertRefusedQuery(showRun(), "corrupt packet query")
    assert.deepEqual(snapshotTree(runDir), corruptTree, "corrupt-packet refusal writes nothing")
    restore()

    const truncatedPacket = original.packet.slice(0, Math.floor(original.packet.length / 2))
    writeFileSync(packetPath, truncatedPacket)
    const truncatedGate = storedGate()
    assert.equal(truncatedGate.status, 2)
    assert.equal(truncatedGate.stdout, "")
    assert.match(truncatedGate.stderr, /^check-review-gate: stored packet corrupt:/)
    assertRefusedQuery(showRun(), "truncated packet query")
    restore()

    writeFileSync(unitReceiptPath, "{ truncated receipt")
    const truncatedReceiptGate = storedGate()
    assert.equal(truncatedReceiptGate.status, 2)
    assert.equal(truncatedReceiptGate.stdout, "")
    assert.match(truncatedReceiptGate.stderr, /^check-review-gate: stored packet (corrupt|digest-mismatch):/)
    assertRefusedQuery(showRun(), "truncated receipt query")
    restore()

    writeFileSync(manifestPath, "{ broken manifest")
    const corruptManifestGate = storedGate()
    assert.equal(corruptManifestGate.status, 2)
    assert.equal(corruptManifestGate.stdout, "")
    assert.match(corruptManifestGate.stderr, /^check-review-gate: stored packet corrupt:/)
    assertRefusedQuery(showRun(), "corrupt manifest query")
    restore()

    // Forged stored receipt bytes are refused as digest mismatch.
    const forgedReceipt = JSON.parse(original.lintReceipt)
    forgedReceipt.results[0].result = "fail"
    writeFileSync(lintReceiptPath, `${JSON.stringify(forgedReceipt, null, 2)}\n`)
    const forgedStoredGate = storedGate()
    assert.equal(forgedStoredGate.status, 2)
    assert.equal(forgedStoredGate.stdout, "")
    assert.match(forgedStoredGate.stderr, /^check-review-gate: stored packet digest-mismatch:/)
    assertRefusedQuery(showRun(), "forged stored receipt query")
    restore()

    // Forged claim: receipt producer not in caller trust set is denied even if valid.
    const forgedPacket = JSON.parse(original.packet)
    forgedPacket.evidence[0].producer = { name: "forger", version: "9.9.9" }
    const forgedBundle = writeFindings(temp, packet, "forged-claim", { packetOverride: forgedPacket })
    const forgedPacketPath = join(temp, "forged-packet.json")
    writeJson(forgedPacketPath, forgedPacket)
    const forgedDirect = runNode(
      GATE_SCRIPT,
      [
        "--packet",
        forgedPacketPath,
        "--findings",
        forgedBundle.findingsPath,
        "--verdict",
        forgedBundle.verdictPath,
        "--trusted-producer",
        TRUSTED,
        "--json",
      ],
      { cwd: project, env },
    )
    assert.equal(forgedDirect.status, 0, forgedDirect.stderr)
    const forgedSnapshot = gateSnapshot(forgedDirect.stdout)
    assert.equal(forgedSnapshot.decision, "deny")
    assert.ok(forgedSnapshot.reason_codes.includes("untrusted_producer"))

    // Unknown evidence: missing current required check definition and unknown predicate result.
    const unknownCurrentPath = join(temp, "current-unknown.json")
    writeJson(unknownCurrentPath, {
      subject: {
        base: packet.subject.base,
        head: packet.subject.head,
        working_tree_digest: packet.subject.working_tree_digest,
        reviewed_subject_digest: packet.subject.reviewed_subject_digest,
      },
      policy_digest: packet.policy_digest,
      spec: { id: packet.spec.id, digest: packet.spec.digest, scope: [...packet.spec.scope] },
      trusted_producers: [TRUSTED],
      required_checks: ["lint", "unit", "typecheck"],
      authorized_exceptions: [],
      now: CREATED,
      obligations: [
        { id: "AC-1", kind: "AC", task: "journey-task" },
        { id: "AC-2", kind: "AC", task: "journey-task" },
        { id: "AC-3", kind: "AC", task: "journey-task" },
      ],
      bindings: [
        { obligation: "AC-1", predicate: "lint", confirmed: true, confirmed_by: "caller" },
        { obligation: "AC-2", predicate: "unit", confirmed: true, confirmed_by: "caller" },
        { obligation: "AC-3", predicate: "typecheck", confirmed: true, confirmed_by: "caller" },
      ],
    })
    const unknownPending = runNode(
      CONTEXT_SCRIPT,
      [
        "pending",
        "--project",
        project,
        "--run",
        runId,
        "--current",
        unknownCurrentPath,
        "--json",
      ],
      { cwd: project, env },
    )
    assert.equal(unknownPending.status, 1, unknownPending.stderr)
    const unknownPendingJson = parseJsonOutput(unknownPending, "unknown pending")
    assert.ok(
      unknownPendingJson.findings.some((item) => item.code === "missing_required_check_definition"),
    )
    assert.equal(
      unknownPendingJson.obligations.find((item) => item.obligation.id === "AC-3").state,
      "missing",
    )
    assert.equal(unknownPendingJson.verified.some((item) => item.predicate === "typecheck"), false)
    assertNoEnforcedAllow(unknownPending.stdout, "unknown pending")

    const unknownResultPacket = JSON.parse(original.packet)
    unknownResultPacket.evidence[0].results[0].result = "unknown"
    const unknownBundle = writeFindings(temp, packet, "unknown-result", { packetOverride: unknownResultPacket })
    const unknownPacketPath = join(temp, "unknown-result-packet.json")
    writeJson(unknownPacketPath, unknownResultPacket)
    const unknownAssessment = runNode(
      GATE_SCRIPT,
      [
        "--packet",
        unknownPacketPath,
        "--findings",
        unknownBundle.findingsPath,
        "--verdict",
        unknownBundle.verdictPath,
        "--trusted-producer",
        TRUSTED,
        "--json",
      ],
      { cwd: project, env },
    )
    assert.equal(unknownAssessment.status, 0, unknownAssessment.stderr)
    const unknownAssessmentSnapshot = gateSnapshot(unknownAssessment.stdout)
    assert.equal(unknownAssessmentSnapshot.decision, "incomplete")
    assert.ok(unknownAssessmentSnapshot.reason_codes.includes("unknown_required_predicate"))

    const unknownEnforcedDirect = runNode(
      GATE_SCRIPT,
      [
        "--enforce",
        "--packet",
        packetPath,
        "--findings",
        bundle.findingsPath,
        "--verdict",
        bundle.verdictPath,
        "--repo",
        project,
        "--base",
        fixture.base,
        "--head",
        fixture.head,
        "--spec",
        fixture.specPath,
        "--checks",
        fixture.checksPath,
        "--trusted-producer",
        TRUSTED,
        "--required-check",
        "lint",
        "--required-check",
        "unit",
        "--required-check",
        "typecheck",
        "--semantic-authority",
        negativeAuthorityPath,
        "--json",
      ],
      { cwd: project, env },
    )
    const unknownEnforcedStored = runNode(
      GATE_SCRIPT,
      [
        "--enforce",
        "--stored-packet",
        `${runId}/packet.json`,
        "--store-project",
        project,
        "--findings",
        bundle.findingsPath,
        "--verdict",
        bundle.verdictPath,
        "--repo",
        project,
        "--base",
        fixture.base,
        "--head",
        fixture.head,
        "--spec",
        fixture.specPath,
        "--checks",
        fixture.checksPath,
        "--trusted-producer",
        TRUSTED,
        "--required-check",
        "lint",
        "--required-check",
        "unit",
        "--required-check",
        "typecheck",
        "--semantic-authority",
        negativeAuthorityPath,
        "--json",
      ],
      { cwd: project, env },
    )
    assert.equal(unknownEnforcedDirect.status, 1, unknownEnforcedDirect.stderr)
    const unknownEnforcedSnapshot = assertGateEquivalent(
      "unknown required check enforced direct-vs-stored",
      unknownEnforcedDirect,
      unknownEnforcedStored,
      "incomplete",
    )
    assert.ok(unknownEnforcedSnapshot.reason_codes.includes("missing_check_definition"))

    // Stale: a relevant working-tree edit invalidates the stored packet subject.
    const featureFile = join(project, "src", "feature.mjs")
    const originalFeature = readFileSync(featureFile, "utf8")
    writeFileSync(featureFile, `${originalFeature}// post-green edit\n`)
    try {
      const dirtyFacts = freshFacts(fixture)
      const staleCurrentPath = join(temp, "current-dirty.json")
      writeJson(staleCurrentPath, currentFromFacts(dirtyFacts))
      const stalePending = runNode(
        CONTEXT_SCRIPT,
        ["pending", "--project", project, "--run", runId, "--current", staleCurrentPath, "--json"],
        { cwd: project, env },
      )
      assert.equal(stalePending.status, 0, stalePending.stderr)
      const stalePendingJson = parseJsonOutput(stalePending, "negative stale pending")
      assert.equal(stalePendingJson.obligations.every((item) => item.state === "stale"), true)
      assert.equal(stalePendingJson.verified.length, 0)

      const staleEnforce = runNode(
        GATE_SCRIPT,
        [
          "--enforce",
          "--stored-packet",
          `${runId}/packet.json`,
          "--store-project",
          project,
          "--findings",
          bundle.findingsPath,
          "--verdict",
          bundle.verdictPath,
          "--repo",
          project,
          "--base",
          fixture.base,
          "--head",
          fixture.head,
          "--spec",
          fixture.specPath,
          "--checks",
          fixture.checksPath,
          "--trusted-producer",
          TRUSTED,
          "--required-check",
          "lint",
          "--required-check",
          "unit",
          "--semantic-authority",
          negativeAuthorityPath,
          "--json",
        ],
        { cwd: project, env },
      )
      assert.equal(staleEnforce.status, 1, staleEnforce.stderr)
      const staleSnapshot = gateSnapshot(staleEnforce.stdout)
      assert.equal(staleSnapshot.decision, "deny")
      assert.ok(staleSnapshot.reason_codes.includes("stale_subject"))
    } finally {
      writeFileSync(featureFile, originalFeature)
    }

    // No query or refusal mutated the repository/global state.
    assert.deepEqual(
      snapshotTree(join(project, ".peritia")),
      initialStoreTree,
      "negative refusals and queries leave the store unchanged",
    )
    assert.equal(existsSync(join(fixture.home, ".peritia")), false)
    assert.deepEqual(snapshotTree(fixture.home), [], "isolated HOME/XDG/TMPDIR stays untouched")
    assertRepoUnchanged(repoBefore)
  } finally {
    fixture.cleanup()
  }
  assert.equal(existsSync(fixture.temp), false, "temp negative project removed")
})

test("unauthorized and unmanaged writes are refused and persistence never uplifts trust", () => {
  const repoBefore = realRepoPeritiaSnapshot()
  const fixture = createFixture({ label: "peritia-vertical-journey-safety-", headValue: 2 })
  try {
    const { temp, project, env } = fixture
    const outside = join(temp, "outside")
    mkdirSync(outside, { recursive: true })
    writeFileSync(join(outside, "victim.txt"), "outside-original\n")

    // Unauthorized cleanup/gitignore/migration applications write nothing.
    mkdirSync(join(project, ".peritia", "cache"), { recursive: true })
    writeFileSync(join(project, ".peritia", "cache", "unapproved.txt"), "keep\n")
    const cleanupPlan = planCleanup({ project })
    assert.equal(cleanupPlan.ok, true)
    const cleanupBefore = snapshotTree(project, { skipGit: true })
    const cleanupRefused = applyCleanupPlan({ project, plan: cleanupPlan, approved: false })
    assert.equal(cleanupRefused.ok, false)
    assert.equal(cleanupRefused.reason, "approval-required")
    assert.deepEqual(snapshotTree(project, { skipGit: true }), cleanupBefore)

    const gitignorePlan = planGitignore({ project })
    assert.equal(gitignorePlan.ok, true)
    assert.equal(gitignorePlan.changed, true)
    const gitignoreRefused = applyGitignorePlan({ project, plan: gitignorePlan, approved: false })
    assert.equal(gitignoreRefused.ok, false)
    assert.equal(gitignoreRefused.reason, "approval-required")
    assert.equal(existsSync(join(project, ".gitignore")), false)

    writeFileSync(join(project, "legacy-evidence.json"), '{"legacy":true}\n')
    const migrationEntries = [
      { source: "legacy-evidence.json", kind: "artifact", runId: "run-legacy", ref: "legacy.json" },
    ]
    const migrationPlan = planLegacyMigration({ project, entries: migrationEntries })
    assert.equal(migrationPlan.ok, true)
    const migrationRefused = applyMigrationPlan({ project, plan: migrationPlan, approved: false })
    assert.equal(migrationRefused.ok, false)
    assert.equal(migrationRefused.reason, "approval-required")
    assert.equal(
      existsSync(join(project, ".peritia/evidence/runs/run-legacy/artifacts/legacy.json")),
      false,
    )

    // Unsafe/unmanaged store writes are refused without touching outside/occupied targets.
    const linkPath = join(project, ".peritia/evidence/runs/run-x/artifacts/link.json")
    mkdirSync(dirname(linkPath), { recursive: true })
    symlinkSync(join(outside, "victim.txt"), linkPath)
    const symlinkPut = putRecord({
      project,
      kind: "artifact",
      runId: "run-x",
      ref: "link.json",
      value: { exploited: true },
    })
    assert.equal(symlinkPut.ok, false)
    assert.equal(symlinkPut.reason, "unsafe-path")
    assert.equal(readFileSync(join(outside, "victim.txt"), "utf8"), "outside-original\n")

    const symlinkProject = join(temp, "store-symlink-project")
    mkdirSync(symlinkProject, { recursive: true })
    symlinkSync(outside, join(symlinkProject, ".peritia"))
    const symlinkRootPut = putRecord({
      project: symlinkProject,
      kind: "artifact",
      runId: "run-1",
      ref: "a.json",
      value: { a: 1 },
    })
    assert.equal(symlinkRootPut.ok, false)
    assert.equal(symlinkRootPut.reason, "unsafe-path")
    assert.equal(existsSync(join(outside, "evidence")), false)

    for (const [input, reason] of [
      [{ runId: "../escape", ref: "x.json" }, "invalid-path"],
      [{ runId: "run-1", ref: "../escape.json" }, "invalid-path"],
      [{ runId: "run-1", ref: "/absolute.json" }, "invalid-path"],
      [{ runId: "run-1", ref: ".git/config" }, "invalid-path"],
    ]) {
      const result = putRecord({
        project,
        kind: "artifact",
        value: { a: 1 },
        ...input,
      })
      assert.equal(result.ok, false, JSON.stringify(input))
      assert.equal(result.reason, reason, JSON.stringify(input))
    }

    const occupiedPath = join(project, ".peritia/evidence/runs/run-1/artifacts/occupied.json")
    mkdirSync(dirname(occupiedPath), { recursive: true })
    writeFileSync(occupiedPath, '{"unmanaged":true}\n')
    const conflict = putRecord({
      project,
      kind: "artifact",
      runId: "run-1",
      ref: "occupied.json",
      value: { a: 1 },
    })
    assert.equal(conflict.ok, false)
    assert.equal(conflict.reason, "content-conflict")
    assert.equal(readFileSync(occupiedPath, "utf8"), '{"unmanaged":true}\n')

    // Approved cleanup deletes only temporary/cache candidates, never evidence.
    const cleanupPlan2 = planCleanup({ project })
    assert.equal(cleanupPlan2.ok, true)
    assert.equal(
      cleanupPlan2.candidates.includes(".peritia/cache/unapproved.txt"),
      true,
    )
    const cleanupApproved = applyCleanupPlan({ project, plan: cleanupPlan2, approved: true })
    assert.equal(cleanupApproved.ok, true)
    assert.equal(existsSync(join(project, ".peritia", "cache", "unapproved.txt")), false)
    assert.equal(existsSync(join(project, "legacy-evidence.json")), true)
    assert.equal(symlinkPut.ok, false)

    // Storage does not uplift trust: valid stored packet still denies without caller trust.
    const packet = collectReviewPacket({
      repoRoot: project,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks: fixture.checks,
      trustedProducers: [TRUSTED],
      createdAt: CREATED,
      id: "safety-001",
    }).packet
    const published = publishReviewPacket({
      project,
      packet,
      runId: defaultReviewRunId(packet),
      collectionStatus: "complete",
    })
    assert.equal(published.ok, true, JSON.stringify(published))
    const runId = published.runId
    const loaded = loadStoredReviewPacket({ project, reference: `${runId}/packet.json` })
    assert.equal(loaded.ok, true)
    assert.deepEqual(loaded.packet, packet)
    const bundle = writeFindings(temp, packet, "safety")
    const packetPath = join(project, `.peritia/evidence/runs/${runId}/artifacts/packet.json`)
    const direct = runNode(
      GATE_SCRIPT,
      [
        "--packet",
        packetPath,
        "--findings",
        bundle.findingsPath,
        "--verdict",
        bundle.verdictPath,
        "--json",
      ],
      { cwd: project, env },
    )
    const stored = runNode(
      GATE_SCRIPT,
      [
        "--stored-packet",
        `${runId}/packet.json`,
        "--store-project",
        project,
        "--findings",
        bundle.findingsPath,
        "--verdict",
        bundle.verdictPath,
        "--json",
      ],
      { cwd: project, env },
    )
    const snapshot = assertGateEquivalent("safety untrusted direct-vs-stored", direct, stored, "deny")
    assert.ok(snapshot.reason_codes.includes("untrusted_producer"))

    const untrustedCurrentPath = join(temp, "current-untrusted.json")
    writeJson(
      untrustedCurrentPath,
      currentFromPacket(packet, { trusted_producers: ["other-producer@1.0.0"] }),
    )
    const untrustedPending = evidenceQuery(fixture, "pending", [
      "--project",
      project,
      "--run",
      runId,
      "--current",
      untrustedCurrentPath,
      "--json",
    ])
    assert.equal(untrustedPending.status, 0, untrustedPending.stderr)
    const untrustedPendingJson = parseJsonOutput(untrustedPending, "untrusted pending")
    assert.equal(untrustedPendingJson.obligations.every((item) => item.state === "ineligible"), true)
    assert.equal(untrustedPendingJson.verified.length, 0)
    assert.ok(
      untrustedPendingJson.obligations.every((item) => item.reasons.includes("untrusted-producer")),
    )
    assertNoEnforcedAllow(untrustedPending.stdout, "untrusted pending")

    // Reading a record through the adapter is read-only and preserves containment.
    const got = getRecord({ project, kind: "manifest", runId })
    assert.equal(got.ok, true)
    assert.equal(got.path, `.peritia/evidence/runs/${runId}/manifest.json`)
    assert.equal(existsSync(join(fixture.home, ".peritia")), false)
    assert.deepEqual(snapshotTree(fixture.home), [], "isolated HOME/XDG/TMPDIR stays untouched")
    assertRepoUnchanged(repoBefore)
  } finally {
    fixture.cleanup()
  }
  assert.equal(existsSync(fixture.temp), false, "temp safety project removed")
})

test("journey is non-vacuous: independent test oracle fails on drift and controls do not invent passes", () => {
  const repoBefore = realRepoPeritiaSnapshot()
  const temp = makeTempRoot("peritia-vertical-journey-control-")
  const fixture = createFixture({ label: "peritia-vertical-journey-control-fixture-", headValue: 2 })
  try {
    // Independent node:test oracle: passes on the green implementation and fails on drift.
    const oracleDir = join(temp, "oracle")
    mkdirSync(join(oracleDir, "src"), { recursive: true })
    mkdirSync(join(oracleDir, "tests"), { recursive: true })
    writeFileSync(join(oracleDir, "src", "feature.mjs"), "export const feature = 2\n")
    const oracleTest = `import test from "node:test"
import assert from "node:assert/strict"
import { feature } from "../src/feature.mjs"

test("feature value", () => {
  assert.equal(feature, 2)
})
`
    writeFileSync(join(oracleDir, "tests", "feature.test.mjs"), oracleTest)
    const oracleEnv = isolatedEnv(join(temp, "home"))
    const greenOracle = spawnSync(process.execPath, ["--test", "tests/feature.test.mjs"], {
      cwd: oracleDir,
      env: oracleEnv,
      encoding: "utf8",
    })
    assert.equal(greenOracle.status, 0, greenOracle.stdout + greenOracle.stderr)
    assert.match(greenOracle.stdout, /ℹ pass 1/)
    writeFileSync(join(oracleDir, "src", "feature.mjs"), "export const feature = 99\n")
    const driftedOracle = spawnSync(process.execPath, ["--test", "tests/feature.test.mjs"], {
      cwd: oracleDir,
      env: oracleEnv,
      encoding: "utf8",
    })
    assert.equal(driftedOracle.status, 1, "independent oracle detects implementation drift")
    assert.match(driftedOracle.stdout, /ℹ fail 1/)
    assert.notEqual(driftedOracle.status, greenOracle.status)
    assert.notEqual(driftedOracle.stdout, greenOracle.stdout)

    // Trivial/no-change control: no obligations/bindings never invents a pass.
    const collected = collectReviewPacket({
      repoRoot: fixture.project,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks: fixture.checks,
      trustedProducers: [TRUSTED],
      createdAt: CREATED,
      id: "control-001",
    })
    assert.equal(collected.collection.status, "complete")
    const packet = collected.packet
    const published = publishReviewPacket({
      project: fixture.project,
      packet,
      runId: defaultReviewRunId(packet),
      collectionStatus: "complete",
    })
    assert.equal(published.ok, true)
    const trivialCurrentPath = join(temp, "current-trivial.json")
    writeJson(trivialCurrentPath, currentFromPacket(packet, { obligations: [], bindings: [] }))
    const trivial = queryEvidence({
      verb: "pending",
      project: fixture.project,
      run: published.runId,
      currentFile: trivialCurrentPath,
      json: true,
    })
    assert.equal(trivial.exitCode, 0)
    const trivialJson = JSON.parse(trivial.stdout)
    assert.equal(trivialJson.obligations.length, 2)
    assert.equal(trivialJson.obligations.every((item) => item.state === "unresolved"), true)
    assert.equal(
      trivialJson.obligations.every((item) => item.reasons.includes("missing-approved-manual-binding")),
      true,
    )
    assert.equal(trivialJson.obligations.some((item) => item.state === "pass"), false)
    assert.equal(trivialJson.verified.every((item) => item.assessment_eligible === true), true)
    assertNoEnforcedAllow(trivial.stdout, "trivial control")

    // Drift control: the equivalence normalizer must preserve decision/reason drift.
    const bundle = writeFindings(temp, packet, "control")
    const packetPath = join(fixture.project, `.peritia/evidence/runs/${published.runId}/artifacts/packet.json`)
    const allowRun = runNode(
      GATE_SCRIPT,
      [
        "--packet",
        packetPath,
        "--findings",
        bundle.findingsPath,
        "--verdict",
        bundle.verdictPath,
        "--trusted-producer",
        TRUSTED,
        "--json",
      ],
      { cwd: fixture.project, env: fixture.env },
    )
    const denyRun = runNode(
      GATE_SCRIPT,
      [
        "--packet",
        packetPath,
        "--findings",
        bundle.findingsPath,
        "--verdict",
        bundle.verdictPath,
        "--json",
      ],
      { cwd: fixture.project, env: fixture.env },
    )
    const allowSnapshot = gateSnapshot(allowRun.stdout)
    const denySnapshot = gateSnapshot(denyRun.stdout)
    assert.equal(allowSnapshot.decision, "allow")
    assert.equal(denySnapshot.decision, "deny")
    assert.notDeepEqual(allowSnapshot, denySnapshot, "normalization preserves decision drift")
    assert.throws(
      () => assertGateEquivalent("drift-control", allowRun, denyRun),
      /exit status|normalized snapshot|decision/,
    )
    assertRepoUnchanged(repoBefore)
  } finally {
    fixture.cleanup()
    rmSync(temp, { recursive: true, force: true })
  }
  assert.equal(existsSync(temp), false, "control temp removed")
  assert.equal(existsSync(fixture.temp), false, "control fixture removed")
})
