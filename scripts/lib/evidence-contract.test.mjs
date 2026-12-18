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
  isValidReceiptTimestamp,
  readReceiptHandover,
  regradeEligibility,
  validateReceipt,
  validateReceiptStructure,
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

const KNOWN_EXECUTION_IDENTITY = Object.freeze({
  model: "model-a@1",
  harness: "checkRun@1.0.0",
  prompt_context: "prompt-context@1",
  fixtures_skills: "fixtures-skills@1",
  isolation: "isolation@1",
  environment: "environment@1",
})

test("regrading is compatible only with unchanged known execution and a sufficient named artifact", () => {
  const valid = fixture("valid-receipt.json")
  const validDigest = `sha256:${createHash("sha256").update(readFileSync(join(FIXTURES, "valid-receipt.json"))).digest("hex")}`
  const regraded = fixture("regraded-same-execution.json")
  const changed = fixture("changed-execution-input.json")
  assert.equal(validateReceipt(regraded, contextFor(valid)).ok, true)
  const knownOriginal = clone(valid)
  knownOriginal.execution_identity = clone(KNOWN_EXECUTION_IDENTITY)
  const knownRegraded = clone(regraded)
  knownRegraded.execution_identity = clone(KNOWN_EXECUTION_IDENTITY)
  const compatible = regradeEligibility({ original: knownOriginal, regraded: knownRegraded, artifactSufficient: true, originalDigest: validDigest })
  assert.equal(compatible.status, "compatible")
  assert.equal(compatible.reason, "grading_identity_changed")
  const insufficient = regradeEligibility({ original: knownOriginal, regraded: knownRegraded, artifactSufficient: false })
  assert.equal(insufficient.status, "unknown")
  assert.equal(insufficient.eligible, false)
  const invalid = regradeEligibility({ original: valid, regraded: changed, artifactSufficient: true })
  assert.equal(invalid.status, "incompatible")
  assert.equal(invalid.reason, "execution_identity_changed")
  const artifactParent = clone(knownRegraded)
  artifactParent.id = "receipt-regraded-artifact-001"
  artifactParent.derived_from = { kind: "artifact", id: "artifact-execution-001", digest: validDigest }
  assert.equal(validateReceipt(artifactParent, contextFor(valid)).ok, true)
  const artifactCompatible = regradeEligibility({
    original: knownOriginal,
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

  // Historical fixtures with explicit unknown execution fields stay readable
  // but explicit unknown identity is never inferred equivalent for reuse.
  const historical = regradeEligibility({ original: valid, regraded, artifactSufficient: true, originalDigest: validDigest })
  assert.equal(historical.status, "incompatible")
  assert.equal(historical.eligible, false)
  assert.equal(historical.reason, "unknown_execution_identity")
  assert.deepEqual(historical.unknown_fields, ["model", "prompt_context", "isolation", "environment"])
  assert.equal(validateReceipt(valid, contextFor(valid)).ok, true)
  assert.equal(validateReceipt(regraded, contextFor(valid)).ok, true)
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
  assert.doesNotMatch(source, /(?:from|require\()\s*["'](?:ajv|json-schema|jsonschema|@hyperjump)/i)
})

// Minimal test-only JSON Schema reader for the structural keywords the
// published contract uses. This proves schema/runtime parity without adding a
// runtime JSON Schema dependency.
function isDateTimeFormat(value) {
  const match = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])T([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d)(?:\.(\d+))?)?(Z|[+-]([01]\d|2[0-3]):([0-5]\d))$/.exec(value)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  return day >= 1 && day <= days[month - 1]
}

function schemaErrors(root, schema, value, path = "$") {
  if (schema === true) return []
  if (schema === false) return [`${path}: schema false`]
  const errors = []
  if (schema.$ref) {
    const target = schema.$ref.replace(/^#\//, "").split("/").reduce((acc, key) => acc?.[key], root)
    if (target === undefined) return [`${path}: unresolved $ref ${schema.$ref}`]
    errors.push(...schemaErrors(root, target, value, path))
  }
  if (schema.type !== undefined) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type]
    const matches = types.some((type) => {
      if (type === "null") return value === null
      if (type === "array") return Array.isArray(value)
      if (type === "object") return Boolean(value) && typeof value === "object" && !Array.isArray(value)
      if (type === "integer") return Number.isInteger(value)
      if (type === "number") return typeof value === "number"
      return typeof value === type
    })
    if (!matches) errors.push(`${path}: expected type ${types.join("|")}`)
  }
  if (Object.prototype.hasOwnProperty.call(schema, "const") && canonical(value) !== canonical(schema.const)) {
    errors.push(`${path}: expected const ${JSON.stringify(schema.const)}`)
  }
  if (Array.isArray(schema.enum) && !schema.enum.some((item) => canonical(item) === canonical(value))) {
    errors.push(`${path}: not in enum`)
  }
  if (typeof value === "string") {
    if (schema.minLength !== undefined && value.length < schema.minLength) errors.push(`${path}: minLength`)
    if (schema.pattern !== undefined && !new RegExp(schema.pattern).test(value)) errors.push(`${path}: pattern`)
    if (schema.format === "date-time" && !isDateTimeFormat(value)) errors.push(`${path}: format date-time`)
  }
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const key of schema.required ?? []) {
      if (!Object.prototype.hasOwnProperty.call(value, key)) errors.push(`${path}.${key}: required`)
    }
    if (schema.properties) {
      for (const [key, property] of Object.entries(schema.properties)) {
        if (Object.prototype.hasOwnProperty.call(value, key)) {
          errors.push(...schemaErrors(root, property, value[key], `${path}.${key}`))
        }
      }
    }
    if (schema.additionalProperties === false) {
      const allowed = new Set(Object.keys(schema.properties ?? {}))
      for (const key of Object.keys(value)) {
        if (!allowed.has(key)) errors.push(`${path}.${key}: additionalProperties`)
      }
    }
  }
  if (Array.isArray(value)) {
    if (schema.items !== undefined) {
      value.forEach((item, index) => errors.push(...schemaErrors(root, schema.items, item, `${path}[${index}]`)))
    }
  }
  if (Array.isArray(schema.oneOf)) {
    const passing = schema.oneOf.filter((branch) => schemaErrors(root, branch, value, path).length === 0)
    if (passing.length !== 1) errors.push(`${path}: oneOf matched ${passing.length}`)
  }
  if (Array.isArray(schema.allOf)) {
    for (const branch of schema.allOf) errors.push(...schemaErrors(root, branch, value, path))
  }
  if (schema.if) {
    if (schemaErrors(root, schema.if, value, path).length === 0) {
      if (schema.then) errors.push(...schemaErrors(root, schema.then, value, path))
    } else if (schema.else) {
      errors.push(...schemaErrors(root, schema.else, value, path))
    }
  }
  return errors
}

test("published schema and runtime structural rules agree on differential fixtures", () => {
  const schema = JSON.parse(readFileSync(join(ROOT, "contracts/evidence/evidence.schema.json"), "utf8"))
  const parity = JSON.parse(readFileSync(join(FIXTURES, "schema-parity.json"), "utf8"))
  assert.equal(parity.schema_version, "1.0.0")
  assert.equal(parity.schema_path, "contracts/evidence/evidence.schema.json")
  assert.equal(parity.cases.length, 16)
  assert.equal(parity.regrade_cases.length, 2)
  assert.equal(schema.$defs.EvidenceReceipt.properties.subject.required.includes("base"), true)
  assert.equal(schema.$defs.EvidenceReceipt.properties.results["x-peritia-unique-by"], undefined)
  assert.match(schema.$defs.EvidenceReceipt.properties.results.$comment, /duplicate_predicate/)
  assert.ok(schema.$defs.EvidenceReceipt.properties.created_at.pattern)
  assert.equal(schema.$defs.EvidenceReceipt.properties.created_at.format, "date-time")
  assert.ok(Array.isArray(schema.$defs.EvidenceReceipt.allOf))

  for (const item of parity.cases) {
    const schemaResult = schemaErrors(schema, schema, item.receipt)
    const runtimeResult = validateReceiptStructure(item.receipt)
    const schemaOk = schemaResult.length === 0
    assert.equal(schemaOk, item.expected.schema_valid, `${item.name}: schema ${schemaResult.join("; ")}`)
    assert.equal(runtimeResult.ok, item.expected.runtime_valid, `${item.name}: runtime ${JSON.stringify(runtimeResult.errors)}`)
    if (item.expected.boundary === "semantic") {
      assert.notEqual(schemaOk, runtimeResult.ok, `${item.name}: documented semantic boundary differs from schema validity`)
    } else {
      assert.equal(schemaOk, runtimeResult.ok, `${item.name}: schema/runtime parity`)
    }
    for (const code of item.expected.runtime_codes) {
      assert.ok(codes(runtimeResult).includes(code), `${item.name}: expected ${code}, got ${codes(runtimeResult).join(",")}`)
    }
  }
  const duplicateCase = parity.cases.find((item) => item.name === "duplicate-predicate-id")
  assert.equal(duplicateCase.expected.schema_valid, true, "standard JSON Schema accepts duplicate predicate ids structurally")
  assert.equal(duplicateCase.expected.runtime_valid, false, "runtime rejects duplicate predicate ids semantically")
  assert.equal(duplicateCase.expected.boundary, "semantic")

  for (const item of parity.regrade_cases) {
    const result = regradeEligibility({
      original: item.original,
      regraded: item.regraded,
      artifactSufficient: item.artifact_sufficient,
      originalDigest: item.original_digest,
    })
    assert.equal(result.status, item.expected.status, `${item.name}: status`)
    assert.equal(result.eligible, item.expected.eligible, `${item.name}: eligible`)
    assert.equal(result.reason, item.expected.reason, `${item.name}: reason`)
    if (item.expected.unknown_fields) {
      assert.deepEqual(result.unknown_fields, item.expected.unknown_fields, `${item.name}: unknown_fields`)
    }
  }

  // Every published receipt fixture also agrees structurally.
  for (const name of [
    "valid-receipt.json",
    "malformed-missing-producer.json",
    "stale-subject.json",
    "mismatched-policy.json",
    "forged-untrusted-producer.json",
    "unknown-required-predicate.json",
    "changed-execution-input.json",
    "regraded-same-execution.json",
  ]) {
    const receipt = fixture(name)
    const schemaResult = schemaErrors(schema, schema, receipt)
    const runtimeResult = validateReceiptStructure(receipt)
    assert.equal(schemaResult.length === 0, runtimeResult.ok, `${name}: structural parity`)
  }

  // Canonical ordering/digest golden vectors.
  const hash = (text) => createHash("sha256").update(text).digest("hex")
  for (const vector of parity.golden_vectors) {
    const input = vector.case
      ? parity.cases.find((item) => item.name === vector.case).receipt
      : vector.input
    assert.equal(canonical(input), vector.canonical, `${vector.name}: canonical`)
    assert.equal(hash(canonical(input)), vector.sha256, `${vector.name}: sha256`)
  }
  const orderingVector = parity.golden_vectors.find((vector) => vector.name === "canonical-key-order-invariance")
  assert.deepEqual(
    Object.keys(JSON.parse(orderingVector.canonical)),
    ["a", "list", "z"],
    "canonical ordering sorts keys",
  )
  assert.equal(
    canonical({ list: ["b", "a"], a: { b: 2, c: 3 }, z: 1 }),
    orderingVector.canonical,
    "object key order is invariant",
  )
})

test("structural validation is separate from trust and contextual checks", () => {
  const valid = fixture("valid-receipt.json")
  const structural = validateReceiptStructure(valid)
  assert.equal(structural.ok, true)
  assert.deepEqual(structural.errors, [])
  const untrusted = validateReceipt(valid, { trustedProducers: [] })
  assert.equal(untrusted.ok, false)
  assert.ok(codes(untrusted).includes("untrusted_producer"))

  const absentBase = clone(valid)
  delete absentBase.subject.base
  const absent = validateReceipt(absentBase, contextFor(valid))
  assert.equal(absent.ok, false)
  assert.ok(codes(absent).includes("missing_subject_base"))
  assert.equal(validateReceiptStructure(absentBase).ok, false)

  const nullBase = clone(valid)
  nullBase.subject.base = null
  assert.equal(validateReceiptStructure(nullBase).ok, true)
  assert.equal(validateReceipt(nullBase, contextFor(valid)).ok, true)

  assert.equal(isValidReceiptTimestamp("2026-12-15T00:00:00Z"), true)
  assert.equal(isValidReceiptTimestamp("2026-12-15T00:00:00.000+02:00"), true)
  assert.equal(isValidReceiptTimestamp("2026-12-15"), false)
  assert.equal(isValidReceiptTimestamp("not-a-timestamp"), false)
  assert.equal(isValidReceiptTimestamp("2026-13-15T00:00:00Z"), false)
  assert.equal(isValidReceiptTimestamp("2026-02-30T00:00:00Z"), false)
  assert.equal(isValidReceiptTimestamp("2024-02-29T00:00:00Z"), true)
  assert.equal(isValidReceiptTimestamp("2026-02-29T00:00:00Z"), false)
})

test("regrade lineage requires resolved immutable parent, artifact sufficiency, identity and context match", () => {
  const valid = fixture("valid-receipt.json")
  const regraded = fixture("regraded-same-execution.json")
  const validDigest = `sha256:${createHash("sha256").update(readFileSync(join(FIXTURES, "valid-receipt.json"))).digest("hex")}`
  const beforeOriginal = canonical(valid)
  const beforeRegraded = canonical(regraded)
  const knownOriginal = clone(valid)
  knownOriginal.execution_identity = clone(KNOWN_EXECUTION_IDENTITY)
  const knownRegraded = clone(regraded)
  knownRegraded.execution_identity = clone(KNOWN_EXECUTION_IDENTITY)
  const compatible = regradeEligibility({
    original: knownOriginal,
    regraded: knownRegraded,
    artifactSufficient: true,
    originalDigest: validDigest,
  })
  assert.equal(compatible.status, "compatible")
  assert.equal(compatible.eligible, true)
  assert.equal(compatible.semantic_equivalence, "unknown")
  assert.equal(compatible.execution_identity_equivalence, "declared_equal")
  assert.equal(canonical(valid), beforeOriginal, "original is not mutated or rehashed")
  assert.equal(canonical(regraded), beforeRegraded, "regraded is not mutated or rehashed")

  const historicalUnknown = regradeEligibility({
    original: valid,
    regraded,
    artifactSufficient: true,
    originalDigest: validDigest,
  })
  assert.equal(historicalUnknown.status, "incompatible")
  assert.equal(historicalUnknown.eligible, false)
  assert.equal(historicalUnknown.reason, "unknown_execution_identity")
  assert.deepEqual(historicalUnknown.unknown_fields, ["model", "prompt_context", "isolation", "environment"])

  const noParentDigest = regradeEligibility({ original: valid, regraded, artifactSufficient: true })
  assert.equal(noParentDigest.eligible, false)
  assert.equal(noParentDigest.status, "unknown")
  assert.equal(noParentDigest.reason, "unresolved_parent_digest")

  const wrongDigest = regradeEligibility({
    original: valid,
    regraded,
    artifactSufficient: true,
    originalDigest: `sha256:${"0".repeat(64)}`,
  })
  assert.equal(wrongDigest.eligible, false)
  assert.equal(wrongDigest.reason, "derived_from_digest_mismatch")

  const wrongParentId = clone(regraded)
  wrongParentId.derived_from.id = "receipt-other-001"
  const wrongParent = regradeEligibility({
    original: valid,
    regraded: wrongParentId,
    artifactSufficient: true,
    originalDigest: validDigest,
  })
  assert.equal(wrongParent.eligible, false)
  assert.equal(wrongParent.reason, "derived_from_mismatch")

  const missingParent = clone(regraded)
  delete missingParent.derived_from
  const missing = regradeEligibility({
    original: valid,
    regraded: missingParent,
    artifactSufficient: true,
    originalDigest: validDigest,
  })
  assert.equal(missing.eligible, false)
  assert.equal(missing.reason, "missing_derived_from")

  const changedSubject = clone(regraded)
  changedSubject.subject.tree = `sha256:${"9".repeat(64)}`
  assert.equal(
    regradeEligibility({ original: valid, regraded: changedSubject, artifactSufficient: true, originalDigest: validDigest }).reason,
    "parent_subject_changed",
  )
  const changedPolicy = clone(regraded)
  changedPolicy.policy_digest = `sha256:${"9".repeat(64)}`
  assert.equal(
    regradeEligibility({ original: valid, regraded: changedPolicy, artifactSufficient: true, originalDigest: validDigest }).reason,
    "parent_policy_changed",
  )
  const changedInputs = clone(regraded)
  changedInputs.inputs = [{ ref: "other", digest: `sha256:${"9".repeat(64)}` }]
  assert.equal(
    regradeEligibility({ original: valid, regraded: changedInputs, artifactSufficient: true, originalDigest: validDigest }).reason,
    "parent_inputs_changed",
  )

  // Unknown identity values never become inferred equivalence with a concrete value.
  const concreteModel = clone(regraded)
  concreteModel.execution_identity.model = "concrete-model@2"
  const unknownToConcrete = regradeEligibility({
    original: valid,
    regraded: concreteModel,
    artifactSufficient: true,
    originalDigest: validDigest,
  })
  assert.equal(unknownToConcrete.eligible, false)
  assert.equal(unknownToConcrete.reason, "execution_identity_changed")

  // Empty/incomplete identities are not inferred equivalent.
  const emptyIdentities = clone(valid)
  emptyIdentities.execution_identity = {}
  const incompleteRegraded = clone(regraded)
  incompleteRegraded.execution_identity = {}
  const empty = regradeEligibility({
    original: emptyIdentities,
    regraded: incompleteRegraded,
    artifactSufficient: true,
    originalDigest: validDigest,
  })
  assert.equal(empty.eligible, false)
})
