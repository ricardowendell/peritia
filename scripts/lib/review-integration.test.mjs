import { test } from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { collectReviewPacket } from "./review-collector.mjs"
import { evaluateReviewGate, findingsDigest, packetDigest } from "./review-gate.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(HERE, "../..")
const CLI = join(REPO, "scripts/check-review-gate.mjs")
const BIN = join(REPO, "bin/peritia.mjs")
const FIXTURES = join(REPO, "contracts/review/fixtures")
const SKILL = join(REPO, "skills/review-code/SKILL.md")
const REFERENCE = join(REPO, "skills/review-code/references/evidence-packet.md")
const NOTICE = join(REPO, "docs/evals/review-gate-integration.md")

function fixtureFiles() {
  return readdirSync(FIXTURES)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => ({ name: name.slice(0, -5), file: join(FIXTURES, name), data: JSON.parse(readFileSync(join(FIXTURES, name), "utf8")) }))
}
const codesOf = (items) => [...new Set(items.map((item) => item.code))].sort()
const reasonCodes = (result) => codesOf(result.reasons)
const disclosureCodes = (result) => codesOf(result.disclosures)

test("gate CLI evaluates every frozen fixture and matches the pure gate", () => {
  const fixtures = fixtureFiles()
  assert.equal(fixtures.length, 13)
  for (const { name, file, data } of fixtures) {
    const run = spawnSync(process.execPath, [CLI, "--input", file, "--json"], { encoding: "utf8" })
    assert.equal(run.status, 0, `${name}: ${run.stderr}`)
    const result = JSON.parse(run.stdout)
    assert.equal(result.decision, data.expected.decision, `${name}: decision`)
    assert.deepEqual(reasonCodes(result), data.expected.reason_codes, `${name}: reasons`)
    assert.deepEqual(disclosureCodes(result), data.expected.disclosure_codes, `${name}: disclosures`)
    const direct = evaluateReviewGate({
      packet: data.packet,
      findings: data.findings,
      verdict: data.verdict,
      trustedProducers: data.gateOptions.trustedProducers,
      authorizedExceptions: data.gateOptions.authorizedExceptions,
      now: data.gateOptions.now,
    })
    assert.deepEqual(result, direct, `${name}: CLI equals pure gate`)
  }
})

test("gate CLI supports separate files, human output and fail-closed usage errors", () => {
  const healthy = JSON.parse(readFileSync(join(FIXTURES, "healthy-diff.json"), "utf8"))
  const temp = mkdtempSync(join(tmpdir(), "review-gate-cli-"))
  try {
    const packetFile = join(temp, "packet.json")
    const findingsFile = join(temp, "findings.json")
    const verdictFile = join(temp, "verdict.json")
    writeFileSync(packetFile, JSON.stringify(healthy.packet))
    writeFileSync(findingsFile, JSON.stringify(healthy.findings))
    writeFileSync(verdictFile, JSON.stringify(healthy.verdict))
    const jsonRun = spawnSync(
      process.execPath,
      [CLI, "--packet", packetFile, "--findings", findingsFile, "--verdict", verdictFile, "--trusted-producer", "gate-runner@1.0.0", "--json"],
      { encoding: "utf8" },
    )
    assert.equal(jsonRun.status, 0, jsonRun.stderr)
    assert.equal(JSON.parse(jsonRun.stdout).decision, "allow")

    const human = spawnSync(
      process.execPath,
      [CLI, "--packet", packetFile, "--findings", findingsFile, "--verdict", verdictFile, "--trusted-producer", "gate-runner@1.0.0"],
      { encoding: "utf8" },
    )
    assert.equal(human.status, 0, human.stderr)
    assert.match(human.stdout, /decision: allow/)
    assert.match(human.stdout, /reasons: none/)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }

  const unknown = spawnSync(process.execPath, [CLI, "--bogus"], { encoding: "utf8" })
  assert.equal(unknown.status, 2)
  assert.match(unknown.stderr, /unknown argument/)

  const missing = spawnSync(process.execPath, [CLI, "--input", "/no/such/fixture.json"], { encoding: "utf8" })
  assert.equal(missing.status, 2)

  const partial = spawnSync(process.execPath, [CLI, "--packet", "a.json"], { encoding: "utf8" })
  assert.equal(partial.status, 2)
  assert.match(partial.stderr, /provide --input/)

  const mixed = spawnSync(process.execPath, [CLI, "--input", "a.json", "--packet", "b.json"], { encoding: "utf8" })
  assert.equal(mixed.status, 2)
})

test("E1 replay compares legacy semantic-only review with enforced gate outcomes", () => {
  const fixtures = fixtureFiles()
  const summary = { blocked: [], allowed: [], requiresApproval: [], bothReject: [] }
  for (const { name, data } of fixtures) {
    const result = evaluateReviewGate({
      packet: data.packet,
      findings: data.findings,
      verdict: data.verdict,
      trustedProducers: data.gateOptions.trustedProducers,
      authorizedExceptions: data.gateOptions.authorizedExceptions,
      now: data.gateOptions.now,
    })
    const legacy = data.verdict.semantic === "REJECT" ? "REJECT" : data.verdict.semantic === "withheld" ? "withheld" : "APPROVE"
    if (legacy === "APPROVE" && result.decision === "allow") summary.allowed.push(name)
    else if (legacy === "APPROVE" && result.decision === "requires_approval") summary.requiresApproval.push(name)
    else if (legacy === "APPROVE") summary.blocked.push(name)
    else if (legacy === "REJECT" && result.decision === "deny") summary.bothReject.push(name)
    else assert.fail(`${name}: unexpected legacy=${legacy} gate=${result.decision}`)
  }
  assert.deepEqual(summary.blocked.sort(), [
    "blocking-finding-approve",
    "changed-required-subject",
    "forged-untrusted-receipt",
    "missing-ac-coverage",
    "red-required-model-approve",
    "scope-violation",
    "stale-output",
    "unauthorized-exception",
  ])
  assert.deepEqual(summary.allowed.sort(), ["healthy-diff", "optional-check-failing", "valid-reused-receipt"])
  assert.deepEqual(summary.requiresApproval, ["authorized-exception"])
  assert.deepEqual(summary.bothReject, ["semantic-reject-green"])
  assert.equal(
    summary.allowed.length + summary.blocked.length + summary.requiresApproval.length + summary.bothReject.length,
    13,
  )
})

test("skill and reference preserve the contract, separation, read-only and advisory boundaries", () => {
  const skill = readFileSync(SKILL, "utf8")
  const reference = readFileSync(REFERENCE, "utf8")
  const notice = readFileSync(NOTICE, "utf8")

  assert.match(skill, /^---\nname: review-code\n/m)
  for (const phrase of ["ReviewFindings", "ReviewVerdict", "ReviewGateDecision", "GATE:", "advisory", "fresh packet", "withheld"]) {
    assert.ok(skill.includes(phrase), `SKILL.md missing ${phrase}`)
  }
  assert.ok(skill.includes("VERDICT: APPROVE|REJECT"))
  assert.ok(skill.includes("read-only") || skill.includes("Read-only"))
  assert.ok(skill.includes("Never edit") || skill.includes("never edits"))
  assert.ok(skill.includes("Never approve") || skill.includes("never approve"))
  assert.ok(skill.includes("references/evidence-packet.md"))

  for (const phrase of ["review-packet.mjs", "check-review-gate.mjs", "ReviewFindings", "ReviewVerdict", "ReviewGateDecision", "requires_approval", "advisory", "read-only"]) {
    assert.ok(reference.includes(phrase), `reference missing ${phrase}`)
  }

  for (const phrase of [
    "healthy-diff",
    "red-required-model-approve",
    "stale-output",
    "changed-required-subject",
    "scope-violation",
    "optional-check-failing",
    "forged-untrusted-receipt",
    "missing-ac-coverage",
    "unauthorized-exception",
    "authorized-exception",
    "valid-reused-receipt",
    "semantic-reject-green",
    "blocking-finding-approve",
    "zero paid draws",
  ]) {
    assert.ok(notice.includes(phrase), `E1 report missing ${phrase}`)
  }
})

test("gate CLI is read-only and model/network-free", () => {
  const source = readFileSync(CLI, "utf8")
  assert.doesNotMatch(source, /writeFile|appendFile|createWriteStream|rmSync|unlinkSync|node:http|node:https|node:net|fetch\(|openai|chat\/completions/)
})

const CREATED = "2026-12-16T00:00:00.000Z"
const COLLECTOR_PRODUCER = "review-collector@1.0.0"

function gitAt(dir, args) {
  const result = spawnSync("git", args, { cwd: dir, encoding: "utf8" })
  assert.equal(result.status, 0, `git ${args.join(" ")}: ${result.stderr || result.stdout}`)
  return result.stdout.trim()
}

function makeEnforcedRepo() {
  const temp = mkdtempSync(join(tmpdir(), "review-enforce-"))
  const repo = join(temp, "repo")
  mkdirSync(join(repo, "src"), { recursive: true })
  mkdirSync(join(repo, "docs/specs"), { recursive: true })
  writeFileSync(
    join(repo, "docs/specs/SPEC-9001-demo.md"),
    "---\nid: SPEC-9001\nfiles:\n  - src/\n  - docs/specs/\n---\n\n# Demo\n\n## Acceptance Criteria\n\n1. First criterion\n2. Second criterion\n",
  )
  writeFileSync(join(repo, "src/a.js"), "export const a = 1\n")
  gitAt(repo, ["init", "-q", "-b", "main"])
  gitAt(repo, ["config", "user.email", "test@example.invalid"])
  gitAt(repo, ["config", "user.name", "Test"])
  gitAt(repo, ["add", "."])
  gitAt(repo, ["commit", "-q", "-m", "base"])
  const base = gitAt(repo, ["rev-parse", "HEAD"])
  writeFileSync(join(repo, "src/a.js"), "export const a = 2\n")
  gitAt(repo, ["add", "."])
  gitAt(repo, ["commit", "-q", "-m", "head"])
  const head = gitAt(repo, ["rev-parse", "HEAD"])
  return { temp, repo, base, head, specPath: "docs/specs/SPEC-9001-demo.md" }
}

function checkDescriptor(id, { required = true, approval, exitCode = 0, command, args } = {}) {
  const descriptor = {
    id,
    command: command ?? process.execPath,
    args: args ?? ["-e", `process.exit(${exitCode})`],
    required,
  }
  if (approval !== undefined) descriptor.approval = approval
  return descriptor
}

function writeJsonFile(path, value) {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`)
  return path
}

let bundleSequence = 0

function buildPacketBundle(fixture, checks, { mutatePacket } = {}) {
  const collected = collectReviewPacket({
    repoRoot: fixture.repo,
    base: fixture.base,
    head: fixture.head,
    specPath: fixture.specPath,
    checks,
    trustedProducers: [],
    createdAt: CREATED,
    id: "enforced-cli-test",
  })
  const packet = collected.packet
  if (mutatePacket) mutatePacket(packet)
  const digest = packetDigest(packet)
  const coverageReference = `check:${checks[0].id}`
  const findings = {
    schema_version: "1.0.0",
    packet_digest: digest,
    findings: [],
    criteria_coverage: packet.spec.criteria.map((criterion) => ({
      id: criterion.id,
      status: "satisfied",
      evidence_refs: [coverageReference],
    })),
  }
  findings.findings_digest = findingsDigest(findings)
  const verdict = {
    schema_version: "1.0.0",
    packet_digest: digest,
    findings_digest: findings.findings_digest,
    semantic: "APPROVE",
    rationale: "test",
  }
  const authority = {
    subject: {
      reviewed_subject_digest: packet.subject.reviewed_subject_digest,
      spec_digest: packet.spec.digest,
      policy_digest: packet.policy_digest,
    },
    subjectiveCriteria: [],
    semanticJudgments: [],
    evidenceEligibility: packet.spec.criteria.map((criterion) => ({
      criterion: criterion.id,
      reference: coverageReference,
    })),
  }
  bundleSequence += 1
  const prefix = `bundle-${bundleSequence}`
  return {
    packet,
    findings,
    verdict,
    authority,
    packetFile: writeJsonFile(join(fixture.temp, `${prefix}-packet.json`), packet),
    findingsFile: writeJsonFile(join(fixture.temp, `${prefix}-findings.json`), findings),
    verdictFile: writeJsonFile(join(fixture.temp, `${prefix}-verdict.json`), verdict),
    authorityFile: writeJsonFile(join(fixture.temp, `${prefix}-authority.json`), authority),
  }
}

function checksFileFor(fixture, descriptors, name = "checks.json") {
  return writeJsonFile(join(fixture.temp, name), descriptors)
}

function enforcedArgs(fixture, bundle, checksFile, extra = [], { includeAuthority = true } = {}) {
  const hasAuthorityOverride = extra.includes("--semantic-authority")
  return [
    "--enforce",
    "--packet", bundle.packetFile,
    "--findings", bundle.findingsFile,
    "--verdict", bundle.verdictFile,
    "--repo", fixture.repo,
    "--base", fixture.base,
    "--head", fixture.head,
    "--spec", fixture.specPath,
    "--checks", checksFile,
    "--trusted-producer", COLLECTOR_PRODUCER,
    ...(includeAuthority && !hasAuthorityOverride ? ["--semantic-authority", bundle.authorityFile] : []),
    "--json",
    ...extra,
  ]
}

function runGate(args, cwd = REPO) {
  return spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8", cwd })
}

function runGateWrapper(args, cwd = REPO) {
  return spawnSync(process.execPath, [BIN, "review", "gate", ...args], { encoding: "utf8", cwd })
}

test("enforced gate CLI freshly observes facts, exits 0 only for allow, and matches the wrapper", () => {
  const fixture = makeEnforcedRepo()
  try {
    const checks = [checkDescriptor("lint")]
    const checksFile = checksFileFor(fixture, checks, "checks-allow.json")
    const bundle = buildPacketBundle(fixture, checks)
    const statusBefore = gitAt(fixture.repo, ["status", "--porcelain"])
    const args = enforcedArgs(fixture, bundle, checksFile)
    const direct = runGate(args)
    assert.equal(direct.status, 0, `${direct.stdout}\n${direct.stderr}`)
    const result = JSON.parse(direct.stdout)
    assert.equal(result.decision, "allow", JSON.stringify(result.reasons))
    assert.deepEqual(reasonCodes(result), [])
    assert.equal(gitAt(fixture.repo, ["status", "--porcelain"]), statusBefore)

    const wrapper = runGateWrapper(args)
    assert.equal(wrapper.status, direct.status)
    assert.equal(wrapper.stdout, direct.stdout)
    assert.equal(wrapper.stderr, direct.stderr)

    const human = runGateWrapper(args.filter((arg) => arg !== "--json"))
    assert.equal(human.status, 0, human.stderr)
    assert.match(human.stdout, /^mode: enforced\ndecision: allow/)
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("enforced gate CLI exits 1 for deny/incomplete/requires_approval and 2 for invalid invocation/read/observation errors", () => {
  const fixture = makeEnforcedRepo()
  try {
    const passing = [checkDescriptor("lint")]
    const passBundle = buildPacketBundle(fixture, passing)
    const failChecks = [checkDescriptor("lint", { exitCode: 3 })]
    const failFile = checksFileFor(fixture, failChecks, "checks-fail.json")
    const denied = runGate(enforcedArgs(fixture, passBundle, failFile))
    assert.equal(denied.status, 1, `${denied.stdout}\n${denied.stderr}`)
    const deniedResult = JSON.parse(denied.stdout)
    assert.equal(deniedResult.decision, "deny")
    assert.ok(reasonCodes(deniedResult).includes("required_predicate_failed"))
    assert.ok(reasonCodes(deniedResult).includes("packet_evidence_mismatch"))

    const errorChecks = [checkDescriptor("lint", { command: "/definitely/not/a/command", args: [] })]
    const errorFile = checksFileFor(fixture, errorChecks, "checks-error.json")
    const errorBundle = buildPacketBundle(fixture, errorChecks)
    const incomplete = runGate(enforcedArgs(fixture, errorBundle, errorFile))
    assert.equal(incomplete.status, 1, `${incomplete.stdout}\n${incomplete.stderr}`)
    const incompleteResult = JSON.parse(incomplete.stdout)
    assert.equal(incompleteResult.decision, "incomplete")
    assert.ok(reasonCodes(incompleteResult).includes("error_required_predicate"))

    const approvalChecks = [checkDescriptor("lint", { approval: true })]
    const approvalFile = checksFileFor(fixture, approvalChecks, "checks-approval.json")
    const approvalBundle = buildPacketBundle(fixture, approvalChecks)
    const approval = runGate(enforcedArgs(fixture, approvalBundle, approvalFile))
    assert.equal(approval.status, 1, `${approval.stdout}\n${approval.stderr}`)
    const approvalResult = JSON.parse(approval.stdout)
    assert.equal(approvalResult.decision, "incomplete")
    assert.ok(reasonCodes(approvalResult).includes("observation_incomplete"))
    assert.ok(
      approvalResult.reasons.some(
        (reason) =>
          reason.code === "observation_incomplete_reason" &&
          reason.observation_code === "approval_required_not_granted",
      ),
    )

    const badNow = runGate(enforcedArgs(fixture, passBundle, checksFileFor(fixture, passing, "checks-pass2.json"), ["--now", "not-a-timestamp"]))
    assert.equal(badNow.status, 2)
    const fixtureInput = runGate(["--enforce", "--input", join(FIXTURES, "healthy-diff.json")])
    assert.equal(fixtureInput.status, 2)
    assert.match(fixtureInput.stderr, /assessment-only/)
    const missingRepo = runGate(["--enforce", "--packet", passBundle.packetFile])
    assert.equal(missingRepo.status, 2)
    const missingPacket = runGate(enforcedArgs(fixture, { ...passBundle, packetFile: join(fixture.temp, "missing.json") }, checksFileFor(fixture, passing, "checks-pass3.json")))
    assert.equal(missingPacket.status, 2)
    const badSpec = runGate(
      enforcedArgs(fixture, passBundle, checksFileFor(fixture, passing, "checks-pass4.json")).map((arg, index, list) =>
        arg === fixture.specPath ? "docs/specs/not-there.md" : arg,
      ),
    )
    assert.equal(badSpec.status, 2)
    assert.match(badSpec.stderr, /observation failed/)

    const assessmentBadNow = runGate(["--input", join(FIXTURES, "healthy-diff.json"), "--now", "not-a-timestamp"])
    assert.equal(assessmentBadNow.status, 2)
    const assessmentOk = runGate(["--input", join(FIXTURES, "healthy-diff.json"), "--json"])
    assert.equal(assessmentOk.status, 0)
    assert.equal(JSON.parse(assessmentOk.stdout).decision, "allow")
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

function makeExceptionBundle(fixture, { expiresAt = null, authorizedFile = "authorized.json", fixtureFile = "fixture.json" } = {}) {
  const checks = [checkDescriptor("lint", { exitCode: 3 })]
  const checksFile = checksFileFor(fixture, checks, "checks-exception.json")
  let exceptionClaim = null
  const bundle = buildPacketBundle(fixture, checks, {
    mutatePacket(packet) {
      exceptionClaim = {
        predicate: "lint",
        subject_digest: packet.subject.reviewed_subject_digest,
        spec_digest: packet.spec.digest,
        scope: ["src/a.js"],
        reason: "pre-existing lint issue",
        authorized_by: "maintainer:test",
      }
      if (expiresAt !== null) exceptionClaim.expires_at = expiresAt
      packet.exceptions = [exceptionClaim]
    },
  })
  const authorizedPath = writeJsonFile(join(fixture.temp, authorizedFile), [exceptionClaim])
  const fixturePath = writeJsonFile(join(fixture.temp, fixtureFile), {
    packet: bundle.packet,
    findings: bundle.findings,
    verdict: bundle.verdict,
    gateOptions: { trustedProducers: [COLLECTOR_PRODUCER], authorizedExceptions: [exceptionClaim], now: null },
  })
  return { bundle, checksFile, authorizedPath, fixturePath, exceptionClaim }
}

test("enforced gate CLI takes exception authority externally, rejects fixture --input/gateOptions, and requires valid --now for expiry", () => {
  const fixture = makeEnforcedRepo()
  try {
    const plain = makeExceptionBundle(fixture)
    const authorized = runGate(enforcedArgs(fixture, plain.bundle, plain.checksFile, ["--authorized-exception", plain.authorizedPath]))
    assert.equal(authorized.status, 1, `${authorized.stdout}\n${authorized.stderr}`)
    assert.equal(JSON.parse(authorized.stdout).decision, "requires_approval")
    const unauthorized = runGate(enforcedArgs(fixture, plain.bundle, plain.checksFile))
    assert.equal(unauthorized.status, 1)
    const unauthorizedResult = JSON.parse(unauthorized.stdout)
    assert.equal(unauthorizedResult.decision, "deny")
    assert.ok(reasonCodes(unauthorizedResult).includes("unauthorized_exception"))

    const assessmentFixture = runGate(["--input", plain.fixturePath, "--json"])
    assert.equal(assessmentFixture.status, 0, assessmentFixture.stderr)
    assert.equal(JSON.parse(assessmentFixture.stdout).decision, "requires_approval")
    const enforcedFixture = runGate([
      "--enforce",
      "--input", plain.fixturePath,
      "--packet", plain.bundle.packetFile,
      "--findings", plain.bundle.findingsFile,
      "--verdict", plain.bundle.verdictFile,
      "--repo", fixture.repo,
      "--base", fixture.base,
      "--head", fixture.head,
      "--spec", fixture.specPath,
      "--checks", plain.checksFile,
      "--json",
    ])
    assert.equal(enforcedFixture.status, 2)
    assert.match(enforcedFixture.stderr, /assessment-only/)

    const expiring = makeExceptionBundle(fixture, {
      expiresAt: "2026-12-15T00:00:00.000Z",
      authorizedFile: "authorized-expiring.json",
      fixtureFile: "fixture-expiring.json",
    })
    const missingTime = runGate(
      enforcedArgs(fixture, expiring.bundle, expiring.checksFile, ["--authorized-exception", expiring.authorizedPath]),
    )
    assert.equal(missingTime.status, 1, `${missingTime.stdout}\n${missingTime.stderr}`)
    const missingTimeResult = JSON.parse(missingTime.stdout)
    assert.equal(missingTimeResult.decision, "incomplete")
    assert.ok(reasonCodes(missingTimeResult).includes("exception_time_missing"))

    const expired = runGate(
      enforcedArgs(fixture, expiring.bundle, expiring.checksFile, [
        "--authorized-exception", expiring.authorizedPath,
        "--now", "2026-12-16T00:00:00.000Z",
      ]),
    )
    assert.equal(expired.status, 1)
    const expiredResult = JSON.parse(expired.stdout)
    assert.equal(expiredResult.decision, "deny")
    assert.ok(reasonCodes(expiredResult).includes("exception_expired"))

    const future = runGate(
      enforcedArgs(fixture, expiring.bundle, expiring.checksFile, [
        "--authorized-exception", expiring.authorizedPath,
        "--now", "2026-12-14T00:00:00.000Z",
      ]),
    )
    assert.equal(future.status, 1)
    assert.equal(JSON.parse(future.stdout).decision, "requires_approval")
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

test("enforced gate CLI rejects frozen fixture packets as current authorization", () => {
  const fixture = makeEnforcedRepo()
  try {
    const checks = [checkDescriptor("lint")]
    const checksFile = checksFileFor(fixture, checks, "checks-fixture.json")
    const healthy = JSON.parse(readFileSync(join(FIXTURES, "healthy-diff.json"), "utf8"))
    const packetFile = writeJsonFile(join(fixture.temp, "fixture-packet.json"), healthy.packet)
    const findingsFile = writeJsonFile(join(fixture.temp, "fixture-findings.json"), healthy.findings)
    const verdictFile = writeJsonFile(join(fixture.temp, "fixture-verdict.json"), healthy.verdict)
    const args = [
      "--enforce",
      "--packet", packetFile,
      "--findings", findingsFile,
      "--verdict", verdictFile,
      "--repo", fixture.repo,
      "--base", fixture.base,
      "--head", fixture.head,
      "--spec", fixture.specPath,
      "--checks", checksFile,
      "--trusted-producer", "gate-runner@1.0.0",
      "--json",
    ]
    const denied = runGate(args)
    assert.equal(denied.status, 1, `${denied.stdout}\n${denied.stderr}`)
    const result = JSON.parse(denied.stdout)
    assert.equal(result.decision, "deny")
    assert.ok(reasonCodes(result).includes("stale_subject"))
    assert.ok(reasonCodes(result).includes("stale_spec"))
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})

function assertCliParity(wrapper, direct, label) {
  assert.equal(wrapper.status, direct.status, `${label}: status (${wrapper.stderr} | ${direct.stderr})`)
  assert.equal(wrapper.stdout, direct.stdout, `${label}: stdout`)
  assert.equal(wrapper.stderr, direct.stderr, `${label}: stderr`)
}

test("enforced CLI and wrapper deliver semantic authority, disclose judgment-not-proof text and reject malformed/unauthorized authority", () => {
  const fixture = makeEnforcedRepo()
  try {
    const directHelp = spawnSync(process.execPath, [CLI, "--help"], { encoding: "utf8" })
    assert.equal(directHelp.status, 0, directHelp.stderr)
    assert.match(directHelp.stdout, /--semantic-authority <file>/)
    const wrapperHelp = runGateWrapper(["--help"])
    assert.equal(wrapperHelp.status, 0, wrapperHelp.stderr)
    assert.doesNotMatch(wrapperHelp.stdout, /--semantic-authority/)

    const checks = [checkDescriptor("lint")]
    const checksFile = checksFileFor(fixture, checks, "checks-authority.json")
    const bundle = buildPacketBundle(fixture, checks)

    const semanticFindings = JSON.parse(JSON.stringify(bundle.findings))
    semanticFindings.criteria_coverage[1] = {
      id: "AC-2",
      status: "satisfied",
      evidence_refs: ["semantic:judgment-ac2"],
    }
    semanticFindings.findings_digest = findingsDigest(semanticFindings)
    const semanticVerdict = {
      ...bundle.verdict,
      findings_digest: semanticFindings.findings_digest,
    }
    const semanticFindingsFile = writeJsonFile(join(fixture.temp, "semantic-findings.json"), semanticFindings)
    const semanticVerdictFile = writeJsonFile(join(fixture.temp, "semantic-verdict.json"), semanticVerdict)
    const semanticAuthority = {
      ...bundle.authority,
      subjectiveCriteria: ["AC-2"],
      semanticJudgments: [
        {
          id: "judgment-ac2",
          criterion: "AC-2",
          statement: "Caller semantic judgment for AC-2; judgment is not deterministic proof.",
        },
      ],
      evidenceEligibility: [{ criterion: "AC-1", reference: "check:lint" }],
    }
    const semanticAuthorityFile = writeJsonFile(join(fixture.temp, "semantic-authority.json"), semanticAuthority)
    const semanticBundle = {
      ...bundle,
      findingsFile: semanticFindingsFile,
      verdictFile: semanticVerdictFile,
      authorityFile: semanticAuthorityFile,
    }
    const semanticArgs = enforcedArgs(fixture, semanticBundle, checksFile)
    const semanticDirect = runGate(semanticArgs)
    assert.equal(semanticDirect.status, 0, `${semanticDirect.stdout}\n${semanticDirect.stderr}`)
    const semanticResult = JSON.parse(semanticDirect.stdout)
    assert.equal(semanticResult.decision, "allow", JSON.stringify(semanticResult.reasons))
    const semanticDisclosure = semanticResult.disclosures.find(
      (item) => item.code === "semantic_support" && item.criterion === "AC-2",
    )
    assert.equal(semanticDisclosure.label, "semantic judgment, not deterministic proof")
    const semanticWrapper = runGateWrapper(semanticArgs)
    assertCliParity(semanticWrapper, semanticDirect, "semantic authority direct/wrapper")
    const semanticHuman = runGateWrapper(semanticArgs.filter((arg) => arg !== "--json"))
    assert.equal(semanticHuman.status, 0, semanticHuman.stderr)
    assert.match(semanticHuman.stdout, /^mode: enforced\ndecision: allow/m)
    assert.match(semanticHuman.stdout, /semantic support: AC-2 \(judgment-ac2\) — semantic judgment, not deterministic proof/)

    const missingAuthorityArgs = enforcedArgs(fixture, bundle, checksFile, [], { includeAuthority: false })
    const missingDirect = runGate(missingAuthorityArgs)
    assert.equal(missingDirect.status, 1, `${missingDirect.stdout}\n${missingDirect.stderr}`)
    const missingResult = JSON.parse(missingDirect.stdout)
    assert.notEqual(missingResult.decision, "allow")
    assert.ok(reasonCodes(missingResult).includes("missing_authority"))
    assertCliParity(runGateWrapper(missingAuthorityArgs), missingDirect, "missing authority parity")

    const duplicateOption = enforcedArgs(fixture, bundle, checksFile, [
      "--semantic-authority", semanticAuthorityFile,
      "--semantic-authority", semanticAuthorityFile,
    ])
    assert.equal(runGate(duplicateOption).status, 2)
    const assessmentOption = runGate([
      "--input", join(FIXTURES, "healthy-diff.json"),
      "--semantic-authority", semanticAuthorityFile,
    ])
    assert.equal(assessmentOption.status, 2)
    assert.match(assessmentOption.stderr, /requires --enforce/)
    const missingFile = enforcedArgs(fixture, bundle, checksFile, [
      "--semantic-authority", join(fixture.temp, "not-there.json"),
    ])
    assert.equal(runGate(missingFile).status, 2)

    const writeRawAuthority = (name, content) => {
      const path = join(fixture.temp, name)
      writeFileSync(path, content)
      return path
    }
    const duplicateKeyFile = writeRawAuthority(
      "duplicate-key.json",
      `{"subject":${JSON.stringify(bundle.authority.subject)},"subject":${JSON.stringify(bundle.authority.subject)},"subjectiveCriteria":[],"semanticJudgments":[],"evidenceEligibility":[]}`,
    )
    const malformedJsonFile = writeRawAuthority("malformed.json", "{not-json")
    const invalidUtf8File = join(fixture.temp, "invalid-utf8.json")
    writeFileSync(invalidUtf8File, Buffer.from([0x7b, 0x22, 0x61, 0x22, 0x3a, 0x22, 0xff, 0x22, 0x7d]))
    const overLimitFile = writeRawAuthority(
      "over-limit.json",
      `{"pad":"${"a".repeat(1024 * 1024)}"}`,
    )
    const depth33File = writeRawAuthority(
      "depth33.json",
      `${'{"a":'.repeat(33)}1${"}".repeat(33)}`,
    )
    const shapeFailures = [
      ["extra-key.json", { ...bundle.authority, extra: true }],
      ["missing-statement.json", { ...bundle.authority, semanticJudgments: [{ id: "j", criterion: "AC-2" }] }],
      [
        "legacy-judgment.json",
        {
          ...bundle.authority,
          semanticJudgments: [{ id: "j", criterion: "AC-2", statement: "ok", reason: "legacy" }],
        },
      ],
      [
        "duplicate-judgment.json",
        {
          ...bundle.authority,
          semanticJudgments: [
            { id: "j", criterion: "AC-2", statement: "one" },
            { id: "j", criterion: "AC-2", statement: "two" },
          ],
        },
      ],
      [
        "duplicate-subjective.json",
        { ...bundle.authority, subjectiveCriteria: ["AC-1", "AC-1"] },
      ],
      [
        "duplicate-eligibility.json",
        {
          ...bundle.authority,
          evidenceEligibility: [
            { criterion: "AC-1", reference: "check:lint" },
            { criterion: "AC-1", reference: "check:lint" },
          ],
        },
      ],
      [
        "bare-alias-eligibility.json",
        { ...bundle.authority, evidenceEligibility: [{ criterion: "AC-1", reference: "lint" }] },
      ],
      [
        "semantic-eligibility.json",
        {
          ...bundle.authority,
          evidenceEligibility: [{ criterion: "AC-1", reference: "semantic:judgment-ac2" }],
        },
      ],
    ]
    const malformedFiles = [
      duplicateKeyFile,
      malformedJsonFile,
      invalidUtf8File,
      overLimitFile,
      depth33File,
      ...shapeFailures.map(([name, value]) =>
        writeJsonFile(join(fixture.temp, name), value),
      ),
    ]
    for (const file of malformedFiles) {
      const result = runGate(enforcedArgs(fixture, bundle, checksFile, ["--semantic-authority", file]))
      assert.equal(result.status, 2, `${file}: ${result.stdout}\n${result.stderr}`)
    }
    assertCliParity(
      runGateWrapper(enforcedArgs(fixture, bundle, checksFile, ["--semantic-authority", duplicateKeyFile])),
      runGate(enforcedArgs(fixture, bundle, checksFile, ["--semantic-authority", duplicateKeyFile])),
      "malformed authority wrapper parity",
    )

    const staleAuthorityFile = writeJsonFile(join(fixture.temp, "stale-authority.json"), {
      ...bundle.authority,
      subject: {
        ...bundle.authority.subject,
        spec_digest: `sha256:${"0".repeat(64)}`,
      },
    })
    const staleResult = runGate(
      enforcedArgs(fixture, bundle, checksFile, ["--semantic-authority", staleAuthorityFile]),
    )
    assert.equal(staleResult.status, 1, `${staleResult.stdout}\n${staleResult.stderr}`)
    const staleParsed = JSON.parse(staleResult.stdout)
    assert.equal(staleParsed.decision, "deny")
    assert.ok(reasonCodes(staleParsed).includes("stale_authority_binding"))

    const unknownCriterionFile = writeJsonFile(join(fixture.temp, "unknown-criterion.json"), {
      ...bundle.authority,
      evidenceEligibility: [{ criterion: "AC-9", reference: "check:lint" }],
    })
    const unknownCriterion = runGate(
      enforcedArgs(fixture, bundle, checksFile, ["--semantic-authority", unknownCriterionFile]),
    )
    assert.equal(unknownCriterion.status, 1, `${unknownCriterion.stdout}\n${unknownCriterion.stderr}`)
    const unknownCriterionParsed = JSON.parse(unknownCriterion.stdout)
    assert.notEqual(unknownCriterionParsed.decision, "allow")
    assert.ok(reasonCodes(unknownCriterionParsed).includes("invalid_evidence_eligibility"))

    const unknownIdentityFile = writeJsonFile(join(fixture.temp, "unknown-identity.json"), {
      ...bundle.authority,
      evidenceEligibility: [
        { criterion: "AC-1", reference: "check:lint" },
        { criterion: "AC-2", reference: "check:not-observed" },
      ],
    })
    const unknownIdentity = runGate(
      enforcedArgs(fixture, bundle, checksFile, ["--semantic-authority", unknownIdentityFile]),
    )
    assert.equal(unknownIdentity.status, 1, `${unknownIdentity.stdout}\n${unknownIdentity.stderr}`)
    const unknownIdentityParsed = JSON.parse(unknownIdentity.stdout)
    assert.notEqual(unknownIdentityParsed.decision, "allow")
    assert.ok(reasonCodes(unknownIdentityParsed).includes("unresolved_evidence_eligibility"))

    const wrongCriterionFile = writeJsonFile(join(fixture.temp, "wrong-criterion.json"), {
      ...bundle.authority,
      evidenceEligibility: [{ criterion: "AC-2", reference: "check:lint" }],
    })
    const wrongCriterion = runGate(
      enforcedArgs(fixture, bundle, checksFile, ["--semantic-authority", wrongCriterionFile]),
    )
    assert.equal(wrongCriterion.status, 1, `${wrongCriterion.stdout}\n${wrongCriterion.stderr}`)
    const wrongCriterionParsed = JSON.parse(wrongCriterion.stdout)
    assert.equal(wrongCriterionParsed.decision, "deny")
    assert.ok(reasonCodes(wrongCriterionParsed).includes("unauthorized_coverage_evidence"))

    const bareFindings = JSON.parse(JSON.stringify(bundle.findings))
    for (const entry of bareFindings.criteria_coverage) entry.evidence_refs = ["lint"]
    bareFindings.findings_digest = findingsDigest(bareFindings)
    const bareVerdict = { ...bundle.verdict, findings_digest: bareFindings.findings_digest }
    const bareBundle = {
      ...bundle,
      findingsFile: writeJsonFile(join(fixture.temp, "bare-findings.json"), bareFindings),
      verdictFile: writeJsonFile(join(fixture.temp, "bare-verdict.json"), bareVerdict),
    }
    const bareArgs = enforcedArgs(fixture, bareBundle, checksFile)
    const bareDirect = runGate(bareArgs)
    assert.equal(bareDirect.status, 1, `${bareDirect.stdout}\n${bareDirect.stderr}`)
    const bareParsed = JSON.parse(bareDirect.stdout)
    assert.notEqual(bareParsed.decision, "allow")
    assert.ok(reasonCodes(bareParsed).includes("invalid_coverage_evidence_reference"))
    assertCliParity(runGateWrapper(bareArgs), bareDirect, "bare alias wrapper parity")

    const embedded = buildPacketBundle(fixture, checks, {
      mutatePacket(packet) {
        packet.gateOptions = {
          trustedProducers: [COLLECTOR_PRODUCER],
          evidenceEligibility: bundle.authority.evidenceEligibility,
        }
      },
    })
    const embeddedResult = runGate(enforcedArgs(fixture, embedded, checksFile))
    assert.equal(embeddedResult.status, 1, `${embeddedResult.stdout}\n${embeddedResult.stderr}`)
    const embeddedParsed = JSON.parse(embeddedResult.stdout)
    assert.equal(embeddedParsed.decision, "deny")
    assert.ok(reasonCodes(embeddedParsed).includes("invalid_packet"))
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})
