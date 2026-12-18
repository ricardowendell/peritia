import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  SCHEMA_VERSION,
  evaluateEnforcedReviewBoundary,
  evaluateReviewGate,
  findingsDigest,
  isValidReviewTimestamp,
  packetDigest,
  validateFindings,
  validatePacket,
  validateVerdict,
} from "./review-gate.mjs"
import { createReceiptHandover } from "./evidence-contract.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(HERE, "../..")
const FIXTURES = join(REPO, "contracts/review/fixtures")

function fixture(name) {
  return JSON.parse(readFileSync(join(FIXTURES, `${name}.json`), "utf8"))
}
const clone = (value) => JSON.parse(JSON.stringify(value))
const reasonCodes = (result) => [...new Set(result.reasons.map((reason) => reason.code))].sort()
const disclosureCodes = (result) => [...new Set(result.disclosures.map((item) => item.code))].sort()

test("all frozen review fixtures match their expected gate decision, reasons and disclosures", () => {
  const files = readdirSync(FIXTURES).filter((name) => name.endsWith(".json")).sort()
  assert.equal(files.length, 13)
  for (const file of files) {
    const data = JSON.parse(readFileSync(join(FIXTURES, file), "utf8"))
    const result = evaluateReviewGate({
      packet: data.packet,
      findings: data.findings,
      verdict: data.verdict,
      trustedProducers: data.gateOptions.trustedProducers,
      authorizedExceptions: data.gateOptions.authorizedExceptions,
      now: data.gateOptions.now,
    })
    assert.equal(result.decision, data.expected.decision, `${data.id}: decision ${JSON.stringify(result)}`)
    assert.deepEqual(reasonCodes(result), data.expected.reason_codes, `${data.id}: reasons ${JSON.stringify(result.reasons)}`)
    assert.deepEqual(disclosureCodes(result), data.expected.disclosure_codes, `${data.id}: disclosures ${JSON.stringify(result.disclosures)}`)
  }
})

test("packet/findings/verdict validators name malformed and unknown fields", () => {
  const data = fixture("healthy-diff")
  assert.equal(validatePacket(data.packet).ok, true)
  assert.equal(validateFindings(data.findings, { packet: data.packet }).ok, true)
  assert.equal(validateVerdict(data.verdict, { packet: data.packet, findings: data.findings }).ok, true)

  const unknownPacket = clone(data.packet)
  unknownPacket.kind = "unexpected"
  const unknownResult = validatePacket(unknownPacket)
  assert.equal(unknownResult.ok, false)
  assert.ok(unknownResult.errors.some((error) => error.code === "unknown_field"))

  const badCriteria = clone(data.packet)
  badCriteria.spec.criteria[1].id = "AC-4"
  assert.equal(validatePacket(badCriteria).ok, false)

  const duplicateFinding = clone(data.findings)
  const finding = {
    id: "F-1",
    severity: "blocking",
    criterion_refs: ["AC-1"],
    file: "scripts/lib/review-gate.mjs",
    line: 1,
    evidence_refs: ["lint"],
    expected: "a",
    observed: "b",
    action: "c",
  }
  duplicateFinding.findings = [finding, { ...finding }]
  duplicateFinding.findings_digest = findingsDigest(duplicateFinding)
  const checked = validateFindings(duplicateFinding)
  assert.equal(checked.ok, false)
  assert.ok(checked.errors.some((error) => error.code === "duplicate_finding"))

  const badSeverity = clone(data.findings)
  badSeverity.findings = [{ ...finding, severity: "critical" }]
  badSeverity.findings_digest = findingsDigest(badSeverity)
  assert.equal(validateFindings(badSeverity).ok, false)
})

test("digest mismatches and binding errors fail closed", () => {
  const data = fixture("healthy-diff")
  const badFindings = clone(data)
  badFindings.findings.findings_digest = `sha256:${"0".repeat(64)}`
  const findingsResult = evaluateReviewGate({
    packet: badFindings.packet,
    findings: badFindings.findings,
    verdict: badFindings.verdict,
    trustedProducers: data.gateOptions.trustedProducers,
  })
  assert.equal(findingsResult.decision, "deny")
  assert.ok(reasonCodes(findingsResult).includes("invalid_findings"))
  assert.ok(reasonCodes(findingsResult).includes("findings_digest_mismatch"))

  const badVerdict = clone(data)
  badVerdict.verdict.packet_digest = `sha256:${"1".repeat(64)}`
  const verdictResult = evaluateReviewGate({
    packet: badVerdict.packet,
    findings: badVerdict.findings,
    verdict: badVerdict.verdict,
    trustedProducers: data.gateOptions.trustedProducers,
  })
  assert.equal(verdictResult.decision, "deny")
  assert.ok(reasonCodes(verdictResult).includes("invalid_verdict"))
  assert.ok(reasonCodes(verdictResult).includes("verdict_packet_mismatch"))

  const mismatchedFindings = clone(data)
  mismatchedFindings.findings.packet_digest = `sha256:${"2".repeat(64)}`
  mismatchedFindings.findings.findings_digest = findingsDigest(mismatchedFindings.findings)
  mismatchedFindings.verdict.findings_digest = findingsDigest(mismatchedFindings.findings)
  const mismatchResult = evaluateReviewGate({
    packet: mismatchedFindings.packet,
    findings: mismatchedFindings.findings,
    verdict: mismatchedFindings.verdict,
    trustedProducers: data.gateOptions.trustedProducers,
  })
  assert.equal(mismatchResult.decision, "deny")
  assert.ok(reasonCodes(mismatchResult).includes("findings_packet_mismatch"))
})

test("exception expiry is checked only with a supplied time", () => {
  const data = fixture("authorized-exception")
  const claimed = clone(data)
  claimed.packet.exceptions[0].expires_at = "2026-12-15T00:00:00.000Z"
  claimed.gateOptions.authorizedExceptions = [clone(claimed.packet.exceptions[0])]
  claimed.findings.packet_digest = packetDigest(claimed.packet)
  claimed.findings.findings_digest = findingsDigest(claimed.findings)
  claimed.verdict.packet_digest = packetDigest(claimed.packet)
  claimed.verdict.findings_digest = findingsDigest(claimed.findings)

  const unchecked = evaluateReviewGate({
    packet: claimed.packet,
    findings: claimed.findings,
    verdict: claimed.verdict,
    trustedProducers: claimed.gateOptions.trustedProducers,
    authorizedExceptions: claimed.gateOptions.authorizedExceptions,
    now: null,
  })
  assert.equal(unchecked.decision, "requires_approval")
  assert.ok(disclosureCodes(unchecked).includes("exception_expiry_unchecked"))

  const expired = evaluateReviewGate({
    packet: claimed.packet,
    findings: claimed.findings,
    verdict: claimed.verdict,
    trustedProducers: claimed.gateOptions.trustedProducers,
    authorizedExceptions: claimed.gateOptions.authorizedExceptions,
    now: "2026-12-16T00:00:00.000Z",
  })
  assert.equal(expired.decision, "deny")
  assert.ok(reasonCodes(expired).includes("exception_expired"))
})

test("version, digest chain and gate output are deterministic", () => {
  const data = fixture("healthy-diff")
  assert.equal(SCHEMA_VERSION, "1.0.0")
  assert.match(packetDigest(data.packet), /^sha256:[a-f0-9]{64}$/)
  assert.match(findingsDigest(data.findings), /^sha256:[a-f0-9]{64}$/)
  const before = clone(data)
  const first = evaluateReviewGate({
    packet: data.packet,
    findings: data.findings,
    verdict: data.verdict,
    trustedProducers: data.gateOptions.trustedProducers,
    authorizedExceptions: data.gateOptions.authorizedExceptions,
    now: data.gateOptions.now,
  })
  const second = evaluateReviewGate({
    packet: data.packet,
    findings: data.findings,
    verdict: data.verdict,
    trustedProducers: data.gateOptions.trustedProducers,
    authorizedExceptions: data.gateOptions.authorizedExceptions,
    now: data.gateOptions.now,
  })
  assert.deepEqual(first, second)
  assert.deepEqual(data, before)
})

test("the module is pure: no filesystem, network, clock, randomness or model access", () => {
  const source = readFileSync(join(HERE, "review-gate.mjs"), "utf8")
  assert.doesNotMatch(source, /from "node:fs"|from "node:http"|from "node:https"|from "node:net"|from "node:child_process"/)
  assert.doesNotMatch(source, /readFile|writeFile|appendFile|createWriteStream|rmSync|unlinkSync/)
  assert.doesNotMatch(source, /Date\.now|new Date\(|Math\.random|fetch\(|openai|chat\/completions/)
})

function rebind(data) {
  const digest = packetDigest(data.packet)
  data.findings.packet_digest = digest
  data.findings.findings_digest = findingsDigest(data.findings)
  data.verdict.packet_digest = digest
  data.verdict.findings_digest = data.findings.findings_digest
  return data
}

function observationsFor(packet, { provenance = "observed", receipts = null, inputs = null, ...overrides } = {}) {
  const observedReceipts = receipts ?? packet.evidence
  const handover = createReceiptHandover({
    adapter: "review-gate-test",
    provenance,
    receipts: observedReceipts,
  })
  const closure = inputs ?? [
    ...new Map(
      observedReceipts.flatMap((receipt) => (receipt.inputs ?? []).map((input) => [input.ref, { ...input }])),
    ).values(),
  ]
  return {
    subject: clone(packet.subject),
    spec: clone(packet.spec),
    policy_digest: packet.policy_digest,
    diff: clone(packet.diff),
    checks: clone(packet.checks),
    inputs: closure,
    receiptHandover: handover,
    status: "complete",
    ...overrides,
  }
}

function authorityFor(data, overrides = {}) {
  return {
    trustedProducers: clone(data.gateOptions?.trustedProducers ?? []),
    authorizedExceptions: clone(data.gateOptions?.authorizedExceptions ?? []),
    requiredChecks: [],
    now: data.gateOptions?.now ?? null,
    ...overrides,
  }
}

function enforced(data, observations, authority) {
  return evaluateEnforcedReviewBoundary({
    packet: data.packet,
    findings: data.findings,
    verdict: data.verdict,
    observations,
    authority,
  })
}

test("enforced boundary allows fresh observed healthy packet without changing assessment", () => {
  const data = fixture("healthy-diff")
  const observations = observationsFor(data.packet)
  const result = enforced(data, observations, authorityFor(data))
  assert.equal(result.decision, "allow", JSON.stringify(result.reasons))
  assert.equal(reasonCodes(result).length, 0)
  assert.ok(disclosureCodes(result).includes("receipt_provenance"))
  assert.ok(disclosureCodes(result).includes("packet_receipt_provenance"))
  assert.equal(
    evaluateReviewGate({
      packet: data.packet,
      findings: data.findings,
      verdict: data.verdict,
      trustedProducers: data.gateOptions.trustedProducers,
      authorizedExceptions: data.gateOptions.authorizedExceptions,
      now: data.gateOptions.now,
    }).decision,
    "allow",
  )
})

test("enforced boundary yields incomplete for missing observations, handover, inputs and check definitions", () => {
  const data = fixture("healthy-diff")
  const missingAll = evaluateEnforcedReviewBoundary({
    packet: data.packet,
    findings: data.findings,
    verdict: data.verdict,
  })
  assert.equal(missingAll.decision, "incomplete")
  assert.ok(reasonCodes(missingAll).includes("missing_observation"))

  const noHandover = observationsFor(data.packet)
  delete noHandover.receiptHandover
  const handoverResult = enforced(data, noHandover, authorityFor(data))
  assert.equal(handoverResult.decision, "incomplete")
  assert.ok(reasonCodes(handoverResult).includes("missing_receipt_handover"))

  const noInputs = observationsFor(data.packet)
  delete noInputs.inputs
  const inputsResult = enforced(data, noInputs, authorityFor(data))
  assert.equal(inputsResult.decision, "incomplete")
  assert.ok(reasonCodes(inputsResult).includes("missing_input_closure"))

  const noChecks = observationsFor(data.packet)
  delete noChecks.checks
  const checksResult = enforced(data, noChecks, authorityFor(data))
  assert.equal(checksResult.decision, "incomplete")
  assert.ok(reasonCodes(checksResult).includes("missing_check_definition"))

  const missingRequiredDefinition = enforced(
    data,
    observationsFor(data.packet),
    authorityFor(data, { requiredChecks: ["lint", "not-observed"] }),
  )
  assert.equal(missingRequiredDefinition.decision, "incomplete")
  assert.ok(reasonCodes(missingRequiredDefinition).includes("missing_check_definition"))
})

test("enforced boundary denies stale subject/spec/policy/diff and edited packets with recomputed hashes", () => {
  const data = fixture("healthy-diff")

  const staleSubjectObs = observationsFor(data.packet)
  staleSubjectObs.subject.reviewed_subject_digest = `sha256:${"9".repeat(64)}`
  const staleSubject = enforced(data, staleSubjectObs, authorityFor(data, { trustedProducers: [] }))
  assert.equal(staleSubject.decision, "deny")
  assert.ok(reasonCodes(staleSubject).includes("stale_subject"))

  const staleSpecObs = observationsFor(data.packet)
  staleSpecObs.spec.digest = `sha256:${"0".repeat(64)}`
  const staleSpec = enforced(data, staleSpecObs, authorityFor(data, { trustedProducers: [] }))
  assert.equal(staleSpec.decision, "deny")
  assert.ok(reasonCodes(staleSpec).includes("stale_spec"))

  const stalePolicyObs = observationsFor(data.packet)
  stalePolicyObs.policy_digest = `sha256:${"0".repeat(64)}`
  const stalePolicy = enforced(data, stalePolicyObs, authorityFor(data, { trustedProducers: [] }))
  assert.equal(stalePolicy.decision, "deny")
  assert.ok(reasonCodes(stalePolicy).includes("stale_policy"))

  const staleDiffObs = observationsFor(data.packet)
  staleDiffObs.diff.files = ["src/outside-scope.js"]
  const staleDiff = enforced(data, staleDiffObs, authorityFor(data, { trustedProducers: [] }))
  assert.equal(staleDiff.decision, "deny")
  assert.ok(reasonCodes(staleDiff).includes("stale_diff"))

  const removed = clone(data)
  removed.packet.checks = removed.packet.checks.filter((check) => check.id !== "lint")
  rebind(removed)
  const removedResult = enforced(removed, observationsFor(data.packet), authorityFor(data))
  assert.equal(removedResult.decision, "deny")
  assert.ok(reasonCodes(removedResult).includes("removed_required_check"))

  const downgraded = clone(data)
  downgraded.packet.checks[0].required = false
  rebind(downgraded)
  const downgradedResult = enforced(downgraded, observationsFor(data.packet), authorityFor(data))
  assert.equal(downgradedResult.decision, "deny")
  assert.ok(reasonCodes(downgradedResult).includes("removed_required_check"))

  const editedEvidence = clone(fixture("authorized-exception"))
  editedEvidence.packet.evidence[0].results[0].result = "pass"
  rebind(editedEvidence)
  const editedResult = enforced(editedEvidence, observationsFor(fixture("authorized-exception").packet), authorityFor(editedEvidence))
  assert.equal(editedResult.decision, "deny")
  assert.ok(reasonCodes(editedResult).includes("packet_evidence_mismatch"))

  const historicalObs = observationsFor(data.packet)
  historicalObs.subject.reviewed_subject_digest = `sha256:${"a".repeat(64)}`
  historicalObs.subject.head = "d".repeat(40)
  const historical = enforced(data, historicalObs, authorityFor(data, { trustedProducers: [] }))
  assert.equal(historical.decision, "deny")
  assert.ok(reasonCodes(historical).includes("stale_subject"))
})

test("enforced boundary rejects self-authored/unprotected receipts and never counts embedded receipts as observed", () => {
  const data = fixture("healthy-diff")
  const forgedObs = observationsFor(data.packet)
  forgedObs.receiptHandover = {
    kind: "protected_receipt_handover",
    adapter: "fixture",
    provenance: "observed",
    receipts: clone(data.packet.evidence),
  }
  const forged = enforced(data, forgedObs, authorityFor(data))
  assert.equal(forged.decision, "deny")
  assert.ok(reasonCodes(forged).includes("invalid_receipt_provenance"))

  const emptyHandover = observationsFor(data.packet, { receipts: [] })
  const emptyResult = enforced(data, emptyHandover, authorityFor(data))
  assert.notEqual(emptyResult.decision, "allow")
  assert.equal(emptyResult.decision, "incomplete")
  assert.ok(reasonCodes(emptyResult).includes("missing_required_predicate"))

  const failingObserved = observationsFor(data.packet, {
    receipts: [{ ...clone(data.packet.evidence[0]), results: [{ id: "lint", result: "fail" }, { id: "unit-tests", result: "pass" }] }],
  })
  const failing = enforced(data, failingObserved, authorityFor(data))
  assert.equal(failing.decision, "deny")
  assert.ok(reasonCodes(failing).includes("packet_evidence_mismatch"))
  assert.ok(reasonCodes(failing).includes("required_predicate_failed"))

  const notApplicableData = clone(data)
  notApplicableData.packet.evidence[0].results = [
    { id: "lint", result: "not_applicable" },
    { id: "unit-tests", result: "pass" },
  ]
  rebind(notApplicableData)
  const notApplicableObserved = observationsFor(data.packet, {
    receipts: clone(notApplicableData.packet.evidence),
  })
  const notApplicable = enforced(notApplicableData, notApplicableObserved, authorityFor(notApplicableData))
  assert.equal(notApplicable.decision, "incomplete")
  assert.ok(reasonCodes(notApplicable).includes("not_applicable_required_predicate"))
})

test("enforced boundary requires external exception authority and valid independent now when an exception expires", () => {
  const base = fixture("authorized-exception")
  const authorizedResult = enforced(base, observationsFor(base.packet), authorityFor(base))
  assert.equal(authorizedResult.decision, "requires_approval")
  const unauthorizedResult = enforced(
    base,
    observationsFor(base.packet),
    authorityFor(base, { authorizedExceptions: [] }),
  )
  assert.equal(unauthorizedResult.decision, "deny")
  assert.ok(reasonCodes(unauthorizedResult).includes("unauthorized_exception"))

  const expiring = clone(base)
  expiring.packet.exceptions[0].expires_at = "2026-12-15T00:00:00.000Z"
  expiring.gateOptions.authorizedExceptions[0].expires_at = "2026-12-15T00:00:00.000Z"
  rebind(expiring)
  const observations = observationsFor(expiring.packet)

  const missingTime = enforced(expiring, observations, authorityFor(expiring, { now: null }))
  assert.equal(missingTime.decision, "incomplete")
  assert.ok(reasonCodes(missingTime).includes("exception_time_missing"))
  assert.ok(disclosureCodes(missingTime).includes("exception_expiry_unchecked"))

  const invalidTime = enforced(expiring, observations, authorityFor(expiring, { now: "not-a-timestamp" }))
  assert.equal(invalidTime.decision, "incomplete")
  assert.ok(reasonCodes(invalidTime).includes("invalid_time"))

  const expired = enforced(expiring, observations, authorityFor(expiring, { now: "2026-12-16T00:00:00.000Z" }))
  assert.equal(expired.decision, "deny")
  assert.ok(reasonCodes(expired).includes("exception_expired"))

  const validFuture = enforced(expiring, observations, authorityFor(expiring, { now: "2026-12-14T00:00:00.000Z" }))
  assert.equal(validFuture.decision, "requires_approval")

  assert.equal(isValidReviewTimestamp("2026-12-16T00:00:00.000Z"), true)
  assert.equal(isValidReviewTimestamp("2026-12-16"), false)
  assert.equal(isValidReviewTimestamp("not-a-timestamp"), false)
})

test("enforced coverage resolves evidence_refs to observed checks, predicates, receipts and observations", () => {
  const data = fixture("healthy-diff")
  const healthy = enforced(data, observationsFor(data.packet), authorityFor(data))
  assert.equal(healthy.decision, "allow", JSON.stringify(healthy.reasons))
  assert.ok(
    healthy.disclosures.some(
      (item) => item.code === "coverage_support" && item.criterion === "AC-1" && item.support === "deterministic",
    ),
  )

  const refs = [
    "check:lint",
    "receipt:receipt-review-001#unit-tests",
    "predicate:lint",
    "receipt:receipt-review-001",
    "observation:diff",
  ]
  const alternate = clone(data)
  alternate.findings.criteria_coverage[0].evidence_refs = refs.slice(0, 1)
  alternate.findings.criteria_coverage[1].evidence_refs = refs.slice(1)
  rebind(alternate)
  const resolved = enforced(alternate, observationsFor(alternate.packet), authorityFor(alternate))
  assert.equal(resolved.decision, "allow", JSON.stringify(resolved.reasons))

  const unresolved = clone(data)
  unresolved.findings.criteria_coverage[0].evidence_refs = ["not-observed-check"]
  rebind(unresolved)
  const unresolvedResult = enforced(unresolved, observationsFor(unresolved.packet), authorityFor(unresolved))
  assert.equal(unresolvedResult.decision, "incomplete", JSON.stringify(unresolvedResult.reasons))
  assert.ok(reasonCodes(unresolvedResult).includes("unresolved_coverage_evidence"))
  assert.ok(disclosureCodes(unresolvedResult).includes("coverage_support_unknown"))

  const emptyRefs = clone(data)
  emptyRefs.findings.criteria_coverage[0].evidence_refs = []
  rebind(emptyRefs)
  const emptyResult = enforced(emptyRefs, observationsFor(emptyRefs.packet), authorityFor(emptyRefs))
  assert.equal(emptyResult.decision, "incomplete")
  assert.ok(reasonCodes(emptyResult).includes("missing_coverage_evidence"))

  // Legacy advisory coverage entries without evidence_refs are preserved as a
  // disclosure limit instead of claiming resolved evidence.
  const legacy = clone(data)
  delete legacy.findings.criteria_coverage[0].evidence_refs
  rebind(legacy)
  const legacyResult = enforced(legacy, observationsFor(legacy.packet), authorityFor(legacy))
  assert.equal(legacyResult.decision, "allow")
  assert.ok(disclosureCodes(legacyResult).includes("coverage_evidence_unresolved"))

  // Invalid deterministic support: the observed predicate failed.
  const failingObs = observationsFor(data.packet, {
    receipts: [{ ...clone(data.packet.evidence[0]), results: [{ id: "lint", result: "fail" }, { id: "unit-tests", result: "pass" }] }],
  })
  const invalid = enforced(data, failingObs, authorityFor(data))
  assert.equal(invalid.decision, "deny", JSON.stringify(invalid.reasons))
  assert.ok(reasonCodes(invalid).includes("invalid_coverage_evidence"))
})

test("enforced coverage rejects prototype-key observations and empty or non-passing whole-receipt refs", () => {
  const data = fixture("healthy-diff")
  for (const ref of ["observation:constructor", "observation:toString", "observation:__proto__", "observation:hasOwnProperty"]) {
    const probe = clone(data)
    probe.findings.criteria_coverage[0].evidence_refs = [ref]
    rebind(probe)
    const result = enforced(probe, observationsFor(probe.packet), authorityFor(probe))
    assert.notEqual(result.decision, "allow", `${ref}: must not be allowed`)
    assert.ok(reasonCodes(result).includes("unresolved_coverage_evidence"), `${ref}: named unresolved reason`)
    assert.equal(
      result.disclosures.some(
        (item) => item.code === "coverage_support" && item.criterion === "AC-1" && item.support === "deterministic",
      ),
      false,
      `${ref}: must not be reported as deterministic support`,
    )
  }

  const whole = clone(data)
  whole.findings.criteria_coverage[0].evidence_refs = ["receipt:receipt-review-001"]
  rebind(whole)
  const emptyObs = observationsFor(whole.packet, {
    receipts: [{ ...clone(whole.packet.evidence[0]), results: [] }],
  })
  const emptyResult = enforced(whole, emptyObs, authorityFor(whole))
  assert.notEqual(emptyResult.decision, "allow")
  assert.ok(reasonCodes(emptyResult).includes("invalid_coverage_evidence"))

  for (const [name, results] of [
    ["all-fail", [{ id: "lint", result: "fail" }, { id: "unit-tests", result: "fail" }]],
    ["all-unknown", [{ id: "lint", result: "unknown" }, { id: "unit-tests", result: "unknown" }]],
    ["mixed-pass-fail", [{ id: "lint", result: "pass" }, { id: "unit-tests", result: "fail" }]],
  ]) {
    const observed = observationsFor(whole.packet, {
      receipts: [{ ...clone(whole.packet.evidence[0]), results }],
    })
    const result = enforced(whole, observed, authorityFor(whole))
    assert.notEqual(result.decision, "allow", `${name}: whole receipt ref must not allow`)
    assert.ok(reasonCodes(result).includes("invalid_coverage_evidence"), `${name}: named invalid reason`)
  }
})

test("enforced coverage permits explicit semantic judgment for subjective ACs and rejects invalid criterion/finding relations", () => {
  const data = fixture("healthy-diff")
  const semantic = clone(data)
  semantic.findings.criteria_coverage[1].evidence_refs = ["semantic:judgment-ac2"]
  rebind(semantic)
  const authority = authorityFor(semantic, {
    subjectiveCriteria: ["AC-2"],
    semanticJudgments: [
      {
        id: "judgment-ac2",
        criterion: "AC-2",
        statement: "Observed diff satisfies the subjective AC-2; explicit judgment, not deterministic proof",
      },
    ],
  })
  const accepted = enforced(semantic, observationsFor(semantic.packet), authority)
  assert.equal(accepted.decision, "allow", JSON.stringify(accepted.reasons))
  assert.ok(
    accepted.disclosures.some(
      (item) =>
        item.code === "coverage_support" &&
        item.criterion === "AC-2" &&
        item.support === "semantic" &&
        Array.isArray(item.judgments),
    ),
  )
  assert.ok(accepted.disclosures.some((item) => item.code === "semantic_support" && item.criterion === "AC-2"))

  const notSubjective = enforced(
    semantic,
    observationsFor(semantic.packet),
    authorityFor(semantic, {
      semanticJudgments: [
        {
          id: "judgment-ac2",
          criterion: "AC-2",
          statement: "Explicit judgment without declaring AC-2 subjective",
        },
      ],
    }),
  )
  assert.equal(notSubjective.decision, "deny")
  assert.ok(reasonCodes(notSubjective).includes("semantic_support_not_subjective"))

  const missingJudgment = enforced(
    semantic,
    observationsFor(semantic.packet),
    authorityFor(semantic, { subjectiveCriteria: ["AC-2"], semanticJudgments: [] }),
  )
  assert.equal(missingJudgment.decision, "deny")
  assert.ok(reasonCodes(missingJudgment).includes("unresolved_semantic_judgment"))

  const wrongCriterion = enforced(
    semantic,
    observationsFor(semantic.packet),
    authorityFor(semantic, {
      subjectiveCriteria: ["AC-2"],
      semanticJudgments: [{ id: "judgment-ac2", criterion: "AC-1", statement: "wrong criterion" }],
    }),
  )
  assert.equal(wrongCriterion.decision, "deny")
  assert.ok(reasonCodes(wrongCriterion).includes("unresolved_semantic_judgment"))

  const malformedJudgment = enforced(
    semantic,
    observationsFor(semantic.packet),
    authorityFor(semantic, {
      subjectiveCriteria: ["AC-2"],
      semanticJudgments: [{ id: "judgment-ac2", criterion: "AC-2" }],
    }),
  )
  assert.equal(malformedJudgment.decision, "deny")
  assert.ok(reasonCodes(malformedJudgment).includes("invalid_semantic_judgment"))

  const unknownSubjective = enforced(
    data,
    observationsFor(data.packet),
    authorityFor(data, { subjectiveCriteria: ["AC-9"] }),
  )
  assert.equal(unknownSubjective.decision, "deny")
  assert.ok(reasonCodes(unknownSubjective).includes("invalid_criterion_authority"))

  const mismatchedFinding = clone(data)
  mismatchedFinding.findings.findings = [
    {
      id: "F-1",
      severity: "should-fix",
      criterion_refs: ["AC-2"],
      file: "scripts/lib/review-gate.mjs",
      line: 1,
      evidence_refs: ["lint"],
      expected: "a",
      observed: "b",
      action: "c",
    },
  ]
  mismatchedFinding.findings.criteria_coverage[0].finding_ids = ["F-1"]
  rebind(mismatchedFinding)
  const mismatchResult = enforced(mismatchedFinding, observationsFor(mismatchedFinding.packet), authorityFor(mismatchedFinding))
  assert.equal(mismatchResult.decision, "deny")
  assert.ok(reasonCodes(mismatchResult).includes("coverage_finding_mismatch"))

  const contradiction = clone(data)
  contradiction.findings.findings = [
    {
      id: "F-2",
      severity: "blocking",
      criterion_refs: ["AC-1"],
      file: "scripts/lib/review-gate.mjs",
      line: 1,
      evidence_refs: ["lint"],
      expected: "a",
      observed: "b",
      action: "c",
    },
  ]
  rebind(contradiction)
  const contradictionResult = enforced(contradiction, observationsFor(contradiction.packet), authorityFor(contradiction))
  assert.equal(contradictionResult.decision, "deny")
  assert.ok(reasonCodes(contradictionResult).includes("coverage_contradicts_finding"))
})

test("enforced boundary ignores packet/fixture authority fields and uses caller policy and required checks", () => {
  const data = fixture("healthy-diff")
  const packetWithAuthority = clone(data)
  packetWithAuthority.packet.gateOptions = { trustedProducers: ["gate-runner@1.0.0"], authorizedExceptions: [] }
  const rejectedPacket = enforced(packetWithAuthority, observationsFor(data.packet), authorityFor(data))
  assert.equal(rejectedPacket.decision, "deny")
  assert.ok(reasonCodes(rejectedPacket).includes("invalid_packet"))

  const authorityRequired = enforced(
    data,
    observationsFor(data.packet),
    authorityFor(data, { requiredChecks: ["lint"] }),
  )
  assert.equal(authorityRequired.decision, "allow")

  const disabledObs = observationsFor(data.packet)
  disabledObs.checks = disabledObs.checks.map((check) =>
    check.id === "lint" ? { ...check, required: false } : check,
  )
  const disabled = enforced(data, disabledObs, authorityFor(data))
  assert.equal(disabled.decision, "deny")
  assert.ok(reasonCodes(disabled).includes("check_definition_mismatch"))

  const noTrust = enforced(data, observationsFor(data.packet), authorityFor(data, { trustedProducers: [] }))
  assert.equal(noTrust.decision, "deny")
  assert.ok(reasonCodes(noTrust).includes("untrusted_producer"))
})
