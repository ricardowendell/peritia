import { test } from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  ALLOWLIST_COMPATIBILITY_NOTE,
  PROTECTED_HANDOVER_PROVENANCE,
  PROVENANCE_LEVELS,
  SCHEMA_VERSION,
  OUTCOMES,
  canonical,
  classifyProducerProvenance,
  classifyReceiptProvenance,
  createReceiptHandover,
  evaluateGate,
  isProtectedReceiptHandover,
  readReceiptHandover,
  regradeEligibility,
  validateReceipt,
} from "./evidence-contract.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(HERE, "../..")
const FIXTURES = join(ROOT, "contracts/evidence/fixtures")
const TRUSTED = ["runcheck@1.0.0"]

function fixture(name) {
  return JSON.parse(readFileSync(join(FIXTURES, name), "utf8"))
}
function clone(value) {
  return JSON.parse(JSON.stringify(value))
}
function contextFor(valid) {
  return {
    trustedProducers: TRUSTED,
    subject: valid.subject.tree,
    policyDigest: valid.policy_digest,
    inputs: valid.inputs,
  }
}
const codes = (result) => result.errors.map((error) => error.code)

test("the valid receipt fixture passes validation and gate", () => {
  const valid = fixture("valid-receipt.json")
  assert.equal(SCHEMA_VERSION, "1.0.0")
  assert.deepEqual(OUTCOMES, ["pass", "fail", "unknown", "error", "not_applicable"])
  const check = validateReceipt(valid, contextFor(valid))
  assert.equal(check.ok, true, JSON.stringify(check.errors))
  const gate = evaluateGate({
    receipts: [valid],
    requiredPredicates: ["run-provenance"],
    trustedProducers: TRUSTED,
    subject: valid.subject.tree,
    policyDigest: valid.policy_digest,
    inputs: valid.inputs,
  })
  assert.equal(gate.decision, "allow")
  assert.equal(gate.predicates["run-provenance"], "pass")
})

test("schema validity alone does not establish trust", () => {
  const valid = fixture("valid-receipt.json")
  const untrusted = validateReceipt(valid, { ...contextFor(valid), trustedProducers: [] })
  assert.equal(untrusted.ok, false)
  assert.ok(codes(untrusted).includes("untrusted_producer"))
  const forged = fixture("forged-untrusted-producer.json")
  const forgedCheck = validateReceipt(forged, contextFor(valid))
  assert.equal(forgedCheck.ok, false)
  assert.ok(codes(forgedCheck).includes("untrusted_producer"))
  const forgedGate = evaluateGate({
    receipts: [forged],
    requiredPredicates: ["run-provenance"],
    trustedProducers: TRUSTED,
    subject: valid.subject.tree,
    policyDigest: valid.policy_digest,
    inputs: valid.inputs,
  })
  assert.notEqual(forgedGate.decision, "allow")
})

test("each malformed/stale/mismatched fixture is rejected by its named reason", () => {
  const valid = fixture("valid-receipt.json")
  const malformed = validateReceipt(fixture("malformed-missing-producer.json"), contextFor(valid))
  assert.equal(malformed.ok, false)
  assert.ok(codes(malformed).includes("missing_producer"))
  const stale = validateReceipt(fixture("stale-subject.json"), contextFor(valid))
  assert.equal(stale.ok, false)
  assert.ok(codes(stale).includes("stale_subject"))
  const mismatched = validateReceipt(fixture("mismatched-policy.json"), contextFor(valid))
  assert.equal(mismatched.ok, false)
  assert.ok(codes(mismatched).includes("policy_mismatch"))
  const changed = fixture("changed-execution-input.json")
  const changedCheck = validateReceipt(changed, contextFor(valid))
  assert.equal(changedCheck.ok, true, JSON.stringify(changedCheck.errors))
  assert.notEqual(changed.subject.tree, "unknown")
})

test("unknown required predicates and self-exempted not_applicable never pass", () => {
  const valid = fixture("valid-receipt.json")
  const unknown = fixture("unknown-required-predicate.json")
  const unknownCheck = validateReceipt(unknown, contextFor(valid))
  assert.equal(unknownCheck.ok, true)
  const gate = evaluateGate({
    receipts: [unknown],
    requiredPredicates: ["run-provenance"],
    trustedProducers: TRUSTED,
    subject: valid.subject.tree,
    policyDigest: valid.policy_digest,
    inputs: valid.inputs,
  })
  assert.equal(gate.decision, "incomplete")
  assert.ok(gate.reasons.some((reason) => reason.code === "unknown_required_predicate"))

  const selfExempt = clone(valid)
  selfExempt.id = "receipt-na"
  selfExempt.results = [{ id: "run-provenance", result: "not_applicable" }]
  assert.equal(validateReceipt(selfExempt, contextFor(valid)).ok, true)
  const denied = evaluateGate({
    receipts: [selfExempt],
    requiredPredicates: ["run-provenance"],
    trustedProducers: TRUSTED,
    subject: valid.subject.tree,
    policyDigest: valid.policy_digest,
    inputs: valid.inputs,
  })
  assert.equal(denied.decision, "incomplete")
  assert.ok(denied.reasons.some((reason) => reason.code === "not_applicable_required_predicate"))
  const allowedOptional = evaluateGate({
    receipts: [selfExempt],
    requiredPredicates: [{ id: "run-provenance", optional: true }],
    trustedProducers: TRUSTED,
    subject: valid.subject.tree,
    policyDigest: valid.policy_digest,
    inputs: valid.inputs,
  })
  assert.equal(allowedOptional.decision, "allow")
})

test("duplicate/conflicting predicates, fail and approval statuses are explicit", () => {
  const valid = fixture("valid-receipt.json")
  const duplicateInside = clone(valid)
  duplicateInside.results = [
    { id: "run-provenance", result: "pass" },
    { id: "run-provenance", result: "pass" },
  ]
  const check = validateReceipt(duplicateInside, contextFor(valid))
  assert.equal(check.ok, false)
  assert.ok(codes(check).includes("duplicate_predicate"))

  const duplicateAcross = evaluateGate({
    receipts: [valid, valid],
    requiredPredicates: ["run-provenance"],
    trustedProducers: TRUSTED,
    subject: valid.subject.tree,
    policyDigest: valid.policy_digest,
    inputs: valid.inputs,
  })
  assert.equal(duplicateAcross.decision, "incomplete")
  assert.ok(duplicateAcross.reasons.some((reason) => reason.code === "duplicate_predicate"))

  const failed = clone(valid)
  failed.results = [{ id: "run-provenance", result: "fail" }]
  const failedGate = evaluateGate({
    receipts: [failed],
    requiredPredicates: ["run-provenance"],
    trustedProducers: TRUSTED,
    subject: valid.subject.tree,
    policyDigest: valid.policy_digest,
    inputs: valid.inputs,
  })
  assert.equal(failedGate.decision, "deny")

  const needsApproval = evaluateGate({
    receipts: [valid],
    requiredPredicates: ["run-provenance"],
    trustedProducers: TRUSTED,
    subject: valid.subject.tree,
    policyDigest: valid.policy_digest,
    inputs: valid.inputs,
    approvalRequired: true,
  })
  assert.equal(needsApproval.decision, "requires_approval")
  const approved = evaluateGate({
    receipts: [valid],
    requiredPredicates: ["run-provenance"],
    trustedProducers: TRUSTED,
    subject: valid.subject.tree,
    policyDigest: valid.policy_digest,
    inputs: valid.inputs,
    approvalRequired: true,
    approved: true,
  })
  assert.equal(approved.decision, "allow")
})

test("wrong or stale inputs are reported by name", () => {
  const valid = fixture("valid-receipt.json")
  const check = validateReceipt(valid, {
    ...contextFor(valid),
    inputs: [
      valid.inputs[0],
      { ref: valid.inputs[1].ref, digest: `sha256:${"0".repeat(64)}` },
      { ref: "missing/artifact.json", digest: `sha256:${"1".repeat(64)}` },
    ],
  })
  assert.equal(check.ok, false)
  assert.ok(check.errors.some((error) => error.code === "mismatched_input" && error.field === valid.inputs[1].ref))
  assert.ok(check.errors.some((error) => error.code === "missing_input" && error.field === "missing/artifact.json"))
})

test("regrading is compatible only with unchanged execution and a sufficient named artifact", () => {
  const valid = fixture("valid-receipt.json")
  const validDigest = `sha256:${createHash("sha256").update(readFileSync(join(FIXTURES, "valid-receipt.json"))).digest("hex")}`
  const regraded = fixture("regraded-same-execution.json")
  const changed = fixture("changed-execution-input.json")
  assert.equal(validateReceipt(regraded, contextFor(valid)).ok, true)
  const compatible = regradeEligibility({ original: valid, regraded, artifactSufficient: true, originalDigest: validDigest })
  assert.equal(compatible.status, "compatible")
  assert.equal(compatible.reason, "grading_identity_changed")
  const insufficient = regradeEligibility({ original: valid, regraded, artifactSufficient: false })
  assert.equal(insufficient.status, "unknown")
  assert.equal(insufficient.eligible, false)
  const invalid = regradeEligibility({ original: valid, regraded: changed, artifactSufficient: true })
  assert.equal(invalid.status, "incompatible")
  assert.equal(invalid.reason, "execution_identity_changed")
  const artifactParent = clone(regraded)
  artifactParent.id = "receipt-regraded-artifact-001"
  artifactParent.derived_from = { kind: "artifact", id: "artifact-execution-001", digest: validDigest }
  assert.equal(validateReceipt(artifactParent, contextFor(valid)).ok, true)
  const artifactCompatible = regradeEligibility({
    original: valid,
    regraded: artifactParent,
    artifactSufficient: true,
    originalDigest: validDigest,
  })
  assert.equal(artifactCompatible.status, "compatible")
  assert.equal(artifactCompatible.reason, "grading_identity_changed")
  const detached = clone(regraded)
  detached.derived_from = null
  assert.equal(validateReceipt(detached, contextFor(valid)).ok, false)
  assert.ok(codes(validateReceipt(detached, contextFor(valid))).includes("invalid_derived_from"))
})

test("producer provenance levels are explicit and allowlist is compatibility metadata, not provenance", () => {
  const valid = fixture("valid-receipt.json")
  assert.deepEqual(PROVENANCE_LEVELS, [
    "declared",
    "structurally_validated",
    "observed",
    "independently_verified",
    "attested",
  ])
  assert.deepEqual(PROTECTED_HANDOVER_PROVENANCE, ["observed", "independently_verified"])
  assert.match(ALLOWLIST_COMPATIBILITY_NOTE, /compatibility/)
  assert.match(ALLOWLIST_COMPATIBILITY_NOTE, /not authentication or provenance/)

  const embedded = classifyReceiptProvenance(valid, { handover: null, trustedProducers: TRUSTED })
  assert.equal(embedded.level, "structurally_validated")
  assert.equal(embedded.structural, true)
  assert.equal(embedded.allowlisted, true)
  assert.equal(embedded.enforce_eligible, false)
  assert.equal(classifyProducerProvenance(valid, { handover: null }), "structurally_validated")

  const malformed = fixture("malformed-missing-producer.json")
  const declared = classifyReceiptProvenance(malformed, { handover: null, trustedProducers: TRUSTED })
  assert.equal(declared.level, "declared")
  assert.equal(declared.structural, false)
  assert.equal(declared.enforce_eligible, false)
  assert.equal(classifyProducerProvenance(malformed), "declared")
})

test("protected caller-controlled receipt handover is required for observed provenance", () => {
  const valid = fixture("valid-receipt.json")
  const observed = createReceiptHandover({ adapter: "test-adapter", provenance: "observed", receipts: [valid] })
  assert.equal(isProtectedReceiptHandover(observed), true)
  const info = readReceiptHandover(observed)
  assert.equal(info.adapter, "test-adapter")
  assert.equal(info.provenance, "observed")
  assert.deepEqual(info.receipts, [valid])
  assert.notEqual(info.receipts[0], valid)
  assert.equal(classifyProducerProvenance(valid, { handover: observed }), "observed")
  const classified = classifyReceiptProvenance(valid, { handover: observed, trustedProducers: [] })
  assert.equal(classified.level, "observed")
  assert.equal(classified.structural, true)
  assert.equal(classified.allowlisted, false)
  assert.equal(classified.enforce_eligible, true)

  const verified = createReceiptHandover({
    adapter: "independent-adapter",
    provenance: "independently_verified",
    receipts: [valid],
  })
  const verifiedClass = classifyReceiptProvenance(valid, { handover: verified })
  assert.equal(verifiedClass.level, "independently_verified")
  assert.equal(verifiedClass.enforce_eligible, true)

  const forged = { kind: "protected_receipt_handover", adapter: "fake", provenance: "observed" }
  assert.equal(isProtectedReceiptHandover(forged), false)
  assert.equal(readReceiptHandover(forged), null)
  const forgedClass = classifyReceiptProvenance(valid, { handover: forged, trustedProducers: TRUSTED })
  assert.equal(forgedClass.level, "structurally_validated")
  assert.equal(forgedClass.enforce_eligible, false)
  assert.notEqual(forgedClass.level, "observed")

  assert.throws(() => createReceiptHandover({ provenance: "observed", receipts: [valid] }), /adapter/)
  assert.throws(() => createReceiptHandover({ adapter: "x", provenance: "declared", receipts: [valid] }), /provenance/)
  assert.throws(() => createReceiptHandover({ adapter: "x", provenance: "attested", receipts: [valid] }), /attested/)
  assert.throws(() => createReceiptHandover({ adapter: "x", provenance: "observed", receipts: "nope" }), /array/)
})

test("validation/gate are deterministic and the module is pure", () => {
  const valid = fixture("valid-receipt.json")
  const before = canonical(valid)
  const first = validateReceipt(valid, contextFor(valid))
  const second = validateReceipt(valid, contextFor(valid))
  assert.deepEqual(first, second)
  const gateA = evaluateGate({ receipts: [valid], requiredPredicates: ["run-provenance"], trustedProducers: TRUSTED, subject: valid.subject.tree, policyDigest: valid.policy_digest, inputs: valid.inputs })
  const gateB = evaluateGate({ receipts: [valid], requiredPredicates: ["run-provenance"], trustedProducers: TRUSTED, subject: valid.subject.tree, policyDigest: valid.policy_digest, inputs: valid.inputs })
  assert.deepEqual(gateA, gateB)
  assert.equal(canonical(valid), before)
  const source = readFileSync(join(HERE, "evidence-contract.mjs"), "utf8")
  assert.doesNotMatch(source, /writeFile|appendFile|createWriteStream|rmSync|unlinkSync|node:fs|node:http|node:https|node:net|fetch\(/)
})
