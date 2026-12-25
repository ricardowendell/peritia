// check-gate.test.mjs — model-free node:test suite for the thin SPEC-0246
// check-gate catalog wrapper and the existing check-review-gate script
// --check-harness surface. It spawns the local script and temporary git
// fixtures only; it makes no model, network, paid draw or repository write.

import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  CHECK_GATE_DECISIONS,
  CHECK_GATE_LOCAL_REASONS,
  CHECK_GATE_MODES,
  evaluateCatalogCheckGate,
  evaluateCheckGate,
} from "./check-gate.mjs"
import { resolveCatalogCheckPlan } from "./check-plan.mjs"
import { collectReviewPacket } from "./review-collector.mjs"
import { findingsDigest, packetDigest } from "./review-gate.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(HERE, "../..")
const CLI = join(REPO, "scripts/check-review-gate.mjs")
const BIN = join(REPO, "bin/peritia.mjs")

const CREATED = "2026-12-16T00:00:00.000Z"
const COLLECTOR_PRODUCER = "review-collector@1.0.0"

function compareCodeUnits(left, right) {
  if (left < right) return -1
  if (left > right) return 1
  return 0
}

function makePlan(overrides = {}) {
  return {
    required_check_ids: [],
    applicable_check_ids: [],
    unknown_applicability_ids: [],
    unknown_required_status_ids: [],
    undeclared_check_ids: [],
    closure_complete: true,
    obligations: { provided: false, items: [] },
    criteria: { provided: false, items: [] },
    findings: [],
    ...overrides,
  }
}

function writeJson(path, value) {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`)
  return path
}

function runJson(args) {
  return spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8", cwd: REPO })
}

function gitAt(dir, args) {
  const result = spawnSync("git", args, { cwd: dir, encoding: "utf8" })
  assert.equal(result.status, 0, `git ${args.join(" ")}: ${result.stderr || result.stdout}`)
  return result.stdout.trim()
}

function makeEnforcedRepo() {
  const temp = mkdtempSync(join(tmpdir(), "check-gate-"))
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

function checkDescriptor(id, { required = true, exitCode = 0 } = {}) {
  return {
    id,
    command: process.execPath,
    args: ["-e", `process.exit(${exitCode})`],
    required,
  }
}

function buildPacketBundle(fixture, checks, { semantic = false } = {}) {
  const collected = collectReviewPacket({
    repoRoot: fixture.repo,
    base: fixture.base,
    head: fixture.head,
    specPath: fixture.specPath,
    checks,
    trustedProducers: [],
    createdAt: CREATED,
    id: "check-gate-test",
  })
  const packet = collected.packet
  const digest = packetDigest(packet)
  const coverageReference = `check:${checks[0].id}`
  const findings = {
    schema_version: "1.0.0",
    packet_digest: digest,
    findings: [],
    criteria_coverage: packet.spec.criteria.map((criterion, index) => {
      if (semantic && index === 1) {
        return {
          id: criterion.id,
          status: "satisfied",
          evidence_refs: ["semantic:judgment-ac2"],
        }
      }
      return {
        id: criterion.id,
        status: "satisfied",
        evidence_refs: [coverageReference],
      }
    }),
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
    subjectiveCriteria: semantic ? ["AC-2"] : [],
    semanticJudgments: semantic
      ? [
          {
            id: "judgment-ac2",
            criterion: "AC-2",
            statement: "Caller semantic judgment for AC-2; judgment is not deterministic proof.",
          },
        ]
      : [],
    evidenceEligibility: packet.spec.criteria
      .map((criterion, index) =>
        semantic && index === 1
          ? null
          : { criterion: criterion.id, reference: coverageReference },
      )
      .filter((entry) => entry !== null),
  }
  return { packet, findings, verdict, authority }
}

test("wrapper re-exports frozen constants and evaluateCheckGate", () => {
  assert.deepEqual([...CHECK_GATE_MODES], ["assessment", "enforcement"])
  assert.deepEqual([...CHECK_GATE_DECISIONS], ["deny", "incomplete", "requires_approval", "allow"])
  assert.deepEqual(
    [...CHECK_GATE_LOCAL_REASONS],
    [
      "approval_required",
      "conflicting_facts",
      "conflicting_predicate_result",
      "enforcement_without_review",
      "incomplete_observations",
      "invalid_authority",
      "invalid_evidence_request",
      "invalid_fact",
      "invalid_facts",
      "invalid_mode",
      "invalid_plan",
      "invalid_relevance",
      "invalid_review_request",
      "malformed_request",
      "missing_observations",
      "missing_relevance",
      "obligation_ineligible",
      "obligation_unknown",
      "obligation_unsupported",
      "observations_require_enforcement",
      "plan_finding_error",
      "relevance_finding_error",
      "required_check_error",
      "required_check_failed",
      "required_check_missing_fact",
      "required_check_not_applicable",
      "required_check_unknown",
      "required_checks_require_enforcement",
      "semantic_authority_requires_enforcement",
      "semantic_support_requires_approval",
      "undeclared_check",
      "unknown_applicability",
      "unknown_closure",
      "unknown_required_status",
    ].sort(compareCodeUnits),
  )
  for (const constant of [CHECK_GATE_MODES, CHECK_GATE_DECISIONS, CHECK_GATE_LOCAL_REASONS]) {
    assert.equal(Object.isFrozen(constant), true)
  }
  assert.equal(typeof evaluateCheckGate, "function")
  assert.equal(typeof evaluateCatalogCheckGate, "function")
})

test("wrapper binds canonical catalog plans only for own plan_request values", () => {
  const allowPlan = makePlan()
  const unchanged = evaluateCatalogCheckGate({ plan: allowPlan })
  assert.equal(unchanged.decision, "allow")

  const requestWithPlan = { plan: allowPlan }
  const before = JSON.stringify(requestWithPlan)
  assert.equal(evaluateCatalogCheckGate(requestWithPlan).decision, "allow")
  assert.equal(JSON.stringify(requestWithPlan), before)

  for (const absent of [undefined, null]) {
    const request = { plan: allowPlan, plan_request: absent }
    assert.equal(evaluateCatalogCheckGate(request).decision, "allow")
    assert.equal("plan_request" in request, true)
  }
  const noPlan = evaluateCatalogCheckGate({ plan_request: null })
  assert.equal(noPlan.decision, "incomplete")
  assert.deepEqual(
    noPlan.reasons.map((reason) => reason.code),
    ["invalid_plan"],
  )

  const catalogRequest = { activity: { profile: "ci" }, check_ids: [] }
  const resolved = evaluateCatalogCheckGate({
    plan: allowPlan,
    plan_request: catalogRequest,
    authority: { approved: true },
  })
  const expected = evaluateCheckGate({
    plan: resolveCatalogCheckPlan(catalogRequest),
    authority: { approved: true },
  })
  assert.deepEqual(resolved, expected)
  assert.notEqual(resolved.decision, "allow")

  for (const nonPlain of ["x", 5, true, []]) {
    const result = evaluateCatalogCheckGate({ plan: allowPlan, plan_request: nonPlain })
    assert.equal(result.decision, "incomplete")
    assert.deepEqual(
      result.reasons.map((reason) => reason.code),
      ["invalid_plan"],
    )
  }

  assert.equal(evaluateCatalogCheckGate(undefined).reasons[0].code, "invalid_plan")
  for (const nonObject of [null, "x", [], 5]) {
    assert.equal(evaluateCatalogCheckGate(nonObject).reasons[0].code, "malformed_request")
  }
})

test("assessment --check-harness outputs JSON/text and exit codes; pinned semantic-support text", () => {
  const temp = mkdtempSync(join(tmpdir(), "check-gate-assess-"))
  try {
    const allowHarness = writeJson(join(temp, "allow.json"), { plan: makePlan() })
    const allow = runJson(["--check-harness", allowHarness, "--json"])
    assert.equal(allow.status, 0, allow.stderr)
    assert.deepEqual(JSON.parse(allow.stdout), {
      decision: "allow",
      reasons: [],
      disclosures: [],
    })

    const denyHarness = writeJson(join(temp, "deny.json"), {
      plan: makePlan({
        required_check_ids: ["a"],
        applicable_check_ids: ["a"],
      }),
      facts: [{ check_id: "a", outcome: "fail", fact_digest: `sha256:${"a".repeat(64)}` }],
    })
    const deny = runJson(["--check-harness", denyHarness, "--json"])
    assert.equal(deny.status, 0, deny.stderr)
    const denyResult = JSON.parse(deny.stdout)
    assert.equal(denyResult.decision, "deny")
    assert.deepEqual(denyResult.reasons, [
      { code: "required_check_failed", check_id: "a" },
    ])

    const semanticHarness = writeJson(join(temp, "semantic.json"), {
      plan: makePlan(),
      relevance: {
        summary: {
          deterministic_supported_obligation_ids: [],
          semantic_supported_obligation_ids: ["OB-1"],
          mixed_supported_obligation_ids: [],
          unsupported_obligation_ids: [],
          ineligible_obligation_ids: [],
          unknown_obligation_ids: [],
          conflicting_predicate_ids: [],
        },
        findings: [],
      },
    })
    const semanticText = runJson(["--check-harness", semanticHarness])
    assert.equal(semanticText.status, 0, semanticText.stderr)
    assert.equal(
      semanticText.stdout,
      "decision: requires_approval\nreasons: semantic_support_requires_approval\ndisclosures: obligation_semantic_support\n",
    )
    assert.doesNotMatch(semanticText.stdout, /semantic support:/)
    assert.doesNotMatch(semanticText.stdout, /undefined/)
    const semanticJson = runJson(["--check-harness", semanticHarness, "--json"])
    assert.equal(semanticJson.status, 0, semanticJson.stderr)
    assert.deepEqual(JSON.parse(semanticJson.stdout), {
      decision: "requires_approval",
      reasons: [{ code: "semantic_support_requires_approval", obligation_id: "OB-1" }],
      disclosures: [
        {
          code: "obligation_semantic_support",
          obligation_id: "OB-1",
          label: "semantic support, not deterministic proof",
        },
      ],
    })

    const missingFile = runJson(["--check-harness", join(temp, "missing.json")])
    assert.equal(missingFile.status, 2)
    assert.match(missingFile.stderr, /^check-review-gate: --check-harness: /)

    const invalidJson = join(temp, "invalid.json")
    writeFileSync(invalidJson, "{")
    const parseError = runJson(["--check-harness", invalidJson])
    assert.equal(parseError.status, 2)
    assert.match(parseError.stderr, /^check-review-gate: --check-harness: /)

    const nonObject = writeJson(join(temp, "array.json"), [])
    const nonObjectRun = runJson(["--check-harness", nonObject])
    assert.equal(nonObjectRun.status, 2)
    assert.match(
      nonObjectRun.stderr,
      /^check-review-gate: --check-harness: request must be a JSON object/,
    )

    for (const field of ["mode", "observations", "authority", "unknown"]) {
      const file = writeJson(join(temp, `bad-${field}.json`), {
        plan: makePlan(),
        [field]: true,
      })
      const run = runJson(["--check-harness", file])
      assert.equal(run.status, 2, field)
      assert.equal(
        run.stderr,
        `check-review-gate: --check-harness: unknown field ${field}\n`,
        field,
      )
    }
    const multipleUnknown = writeJson(join(temp, "bad-multiple.json"), {
      zeta: 1,
      mode: "assessment",
    })
    const multipleRun = runJson(["--check-harness", multipleUnknown])
    assert.equal(multipleRun.status, 2)
    assert.match(multipleRun.stderr, /unknown field mode/)

    for (const args of [
      ["--check-harness", allowHarness, "--input", allowHarness],
      ["--check-harness", allowHarness, "--packet", allowHarness],
      ["--check-harness", allowHarness, "--stored-packet", "run/artifact"],
      ["--check-harness", allowHarness, "--findings", allowHarness],
      ["--check-harness", allowHarness, "--verdict", allowHarness],
    ]) {
      const run = runJson(args)
      assert.equal(run.status, 2, args.join(" "))
      assert.equal(
        run.stderr,
        "check-review-gate: use either --check-harness or --input/--packet/--stored-packet/--findings/--verdict\n",
      )
    }

    const missingValue = runJson(["--check-harness"])
    assert.equal(missingValue.status, 2)
    assert.match(missingValue.stderr, /--check-harness requires a value/)
    const duplicate = runJson(["--check-harness", allowHarness, "--check-harness", allowHarness])
    assert.equal(duplicate.status, 2)
    assert.match(duplicate.stderr, /--check-harness specified more than once/)
    const enforceOnly = runJson(["--check-harness", allowHarness, "--repo", "repo"])
    assert.equal(enforceOnly.status, 2)
    assert.match(enforceOnly.stderr, /--repo requires --enforce/)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})

test("USAGE documents --check-harness while keeping existing pinned phrases", () => {
  const help = runJson(["--help"])
  assert.equal(help.status, 0)
  for (const phrase of [
    "Assessment (default) reads a ReviewPacket, ReviewFindings and ReviewVerdict",
    "Exit 0 for any valid assessment",
    "--stored-packet is the explicit opt-in",
    "--enforce freshly observes current facts",
    "--semantic-authority <file> is enforced-only",
    "Caller authority is an accountable assertion",
    "--check-harness <file>",
  ]) {
    assert.ok(help.stdout.includes(phrase), `USAGE missing ${phrase}`)
  }
  const wrapperHelp = spawnSync(process.execPath, [BIN, "review", "gate", "--help"], {
    encoding: "utf8",
    cwd: REPO,
  })
  assert.equal(wrapperHelp.status, 0, wrapperHelp.stderr)
  assert.doesNotMatch(wrapperHelp.stdout, /--check-harness/)
})

test("enforcement --check-harness freshly observes, allows only allow, and keeps review semantic text", () => {
  const fixture = makeEnforcedRepo()
  try {
    const checks = [checkDescriptor("lint")]
    const checksFile = writeJson(join(fixture.temp, "checks.json"), checks)
    const bundle = buildPacketBundle(fixture, checks, { semantic: true })
    const authorityFile = writeJson(join(fixture.temp, "authority.json"), bundle.authority)
    const reviewHarness = writeJson(join(fixture.temp, "review-harness.json"), {
      plan: makePlan(),
      review: {
        packet: bundle.packet,
        findings: bundle.findings,
        verdict: bundle.verdict,
      },
    })
    const baseArgs = [
      "--enforce",
      "--check-harness",
      reviewHarness,
      "--repo",
      fixture.repo,
      "--base",
      fixture.base,
      "--head",
      fixture.head,
      "--spec",
      fixture.specPath,
      "--checks",
      checksFile,
      "--trusted-producer",
      COLLECTOR_PRODUCER,
    ]
    const allow = runJson([...baseArgs, "--semantic-authority", authorityFile, "--json"])
    assert.equal(allow.status, 0, `${allow.stdout}\n${allow.stderr}`)
    const allowResult = JSON.parse(allow.stdout)
    assert.equal(allowResult.decision, "allow", JSON.stringify(allowResult.reasons))
    assert.ok(
      allowResult.disclosures.some(
        (item) => item.code === "semantic_support" && item.criterion === "AC-2",
      ),
    )

    const human = runJson([...baseArgs, "--semantic-authority", authorityFile])
    assert.equal(human.status, 0, human.stderr)
    assert.match(human.stdout, /^mode: enforced\ndecision: allow\n/m)
    assert.match(
      human.stdout,
      /semantic support: AC-2 \(judgment-ac2\) — semantic judgment, not deterministic proof/,
    )

    const missingAuthority = runJson([...baseArgs, "--json"])
    assert.equal(missingAuthority.status, 1, `${missingAuthority.stdout}\n${missingAuthority.stderr}`)
    const missingResult = JSON.parse(missingAuthority.stdout)
    assert.notEqual(missingResult.decision, "allow")
    assert.ok(missingResult.reasons.some((reason) => reason.code === "missing_authority"))

    const noReviewHarness = writeJson(join(fixture.temp, "no-review.json"), {
      plan: makePlan(),
    })
    const noReview = runJson([
      "--enforce",
      "--check-harness",
      noReviewHarness,
      "--repo",
      fixture.repo,
      "--base",
      fixture.base,
      "--head",
      fixture.head,
      "--spec",
      fixture.specPath,
      "--checks",
      checksFile,
      "--json",
    ])
    assert.equal(noReview.status, 1, `${noReview.stdout}\n${noReview.stderr}`)
    const noReviewResult = JSON.parse(noReview.stdout)
    assert.equal(noReviewResult.decision, "incomplete")
    assert.ok(noReviewResult.reasons.some((reason) => reason.code === "enforcement_without_review"))

    const missingArgs = runJson(["--enforce", "--check-harness", noReviewHarness, "--json"])
    assert.equal(missingArgs.status, 2)
    assert.match(missingArgs.stderr, /--enforce requires --repo, --base, --head, --spec and --checks/)

    const badSpec = runJson(
      baseArgs.map((arg) => (arg === fixture.specPath ? "docs/specs/missing.md" : arg)),
    )
    assert.equal(badSpec.status, 2)
    assert.match(badSpec.stderr, /^check-review-gate: observation failed:/)
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})
