import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  SCHEMA_VERSION,
  evaluateReviewGate,
  findingsDigest,
  packetDigest,
  validateFindings,
  validatePacket,
  validateVerdict,
} from "./review-gate.mjs"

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
