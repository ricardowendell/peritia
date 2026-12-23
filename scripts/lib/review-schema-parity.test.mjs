// review-schema-parity.test.mjs — model-free schema/runtime parity for the
// SPEC-0229 ReviewPacket, ReviewFindings and ReviewVerdict 1.0.0 JSON Schema
// contracts.
//
// All checks are static or pure: a test-only JSON Schema reader (no JSON
// Schema dependency) audits the three published schemas and compares them with
// the existing runtime validators on the 13 frozen review fixtures and the
// focused differential fixture. No model, network, paid draw, filesystem write
// or runtime behavior change is involved.

import { test } from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { existsSync, readFileSync, readdirSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  COVERAGE_STATUSES,
  SCHEMA_VERSION,
  SEVERITIES,
  VERDICT_STATES,
  validateFindings,
  validatePacket,
  validateVerdict,
} from "./review-gate.mjs"
import { EVIDENCE_BASES } from "../../src/capabilities/evidence/contract.ts"

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(HERE, "../..")
const REVIEW_DIR = join(REPO, "contracts/review")
const REVIEW_FIXTURES = join(REVIEW_DIR, "fixtures")
const PARITY_FIXTURE = join(HERE, "fixtures/review-schema-parity.json")

const SCHEMA_PATHS = {
  packet: "contracts/review/review-packet.schema.json",
  findings: "contracts/review/review-findings.schema.json",
  verdict: "contracts/review/review-verdict.schema.json",
}

const SCHEMA_IDS = {
  packet: "https://peritia.dev/contracts/review/1.0.0/review-packet.schema.json",
  findings: "https://peritia.dev/contracts/review/1.0.0/review-findings.schema.json",
  verdict: "https://peritia.dev/contracts/review/1.0.0/review-verdict.schema.json",
}

const ROOT_DEFS = {
  packet: "ReviewPacket",
  findings: "ReviewFindings",
  verdict: "ReviewVerdict",
}

const EXPECTED_REQUIRED = {
  packet: [
    "schema_version",
    "id",
    "created_at",
    "subject",
    "spec",
    "policy_digest",
    "diff",
    "checks",
    "evidence",
    "exceptions",
  ],
  findings: [
    "schema_version",
    "packet_digest",
    "findings",
    "criteria_coverage",
    "findings_digest",
  ],
  verdict: ["schema_version", "packet_digest", "findings_digest", "semantic"],
}

const FROZEN_REVIEW_FIXTURE_HASHES = {
  "authorized-exception.json":
    "673d126edcd6485628334c2619f4e591c6448f49ef4cad5b62fd0060098d63c9",
  "blocking-finding-approve.json":
    "5f1e41e712ed90f1eed7b92d92188928c2bcf66b22b76df66f8d0481f4a2ddb4",
  "changed-required-subject.json":
    "2a0da6d56de9d051dfcba74cb5f3061037997553335826cced459d1fa6ef8ada",
  "forged-untrusted-receipt.json":
    "018307ccfbda04592be2a455e90bd6b5582a1e5cb19d85398c7484f01752348c",
  "healthy-diff.json":
    "e133920f9c41242405417231f99bd8772d7cfb15bff6843ca6313c8aabc109e7",
  "missing-ac-coverage.json":
    "b1a57a2bf7c70d996cf5d349111aa08dd689a73ac557e46c35ce4fee5d2a3516",
  "optional-check-failing.json":
    "30722f68aba7623cc10ce8b96f67c458e9d2b20342d63d24fe926dee02bd2e72",
  "red-required-model-approve.json":
    "6d6e99f2cbeae3c3d79dbc5454dd69913f2fb3b212d2724ca29ddf4d25ef1d5e",
  "scope-violation.json":
    "4c3c720bed8f4c3a818b699aed61489f45e851808e202c1f5fa55defc33e2e67",
  "semantic-reject-green.json":
    "2f838ba3b6b461b51393fb97c384bf6be6132dc4aabb32752690d93ed2320b0f",
  "stale-output.json":
    "86073edd57d0dbf39ece101cad9005cce57794068a6ebd8a77543ee18a4338ce",
  "unauthorized-exception.json":
    "f382f63b8cf3a82e2fcfb24d20e49590e28a0663f8021ad8ef5d462c5041c1b1",
  "valid-reused-receipt.json":
    "98a32f5e89c3ea5b33a9f145f70cde2f4e637b5a7bf06edda52fc2bfd4dc0cf3",
}

const FROZEN_E3_HASHES = {
  "contracts/review/e3/arms/A/review-code/SKILL.md":
    "c43fb3e22564e99fb39439578edc32b82fd61ae42999d72c0fc068365733cde7",
  "contracts/review/e3/arms/A/review-code/references/deterministic-checks.md":
    "9c92a4e71adde10b90aa6637a96807d9c13ced18c93ff97ea5330b5293e48ac5",
  "contracts/review/e3/arms/B/review-code/SKILL.md":
    "733ab1ef0b200d83b37c472b4bbddaba501baed9cff448fdcbb3f322e122fd4b",
  "contracts/review/e3/arms/B/review-code/references/deterministic-checks.md":
    "9c92a4e71adde10b90aa6637a96807d9c13ced18c93ff97ea5330b5293e48ac5",
  "contracts/review/e3/arms/B/review-code/references/evidence-packet.md":
    "e7631f1b59e997881fbe8fdbd73906f5904c5f7b3a5ebe2d9b83defe6790ae45",
  "contracts/review/e3/base/.gitignore":
    "d99d6e25bb9f06f2f66102448afc32fac274e4c05b1590d8e8556705837daa37",
  "contracts/review/e3/base/AGENTS.md":
    "14750b46073f39a9c4c21a94a31049427ca68c24274a59af97cf3f28c4f08a63",
  "contracts/review/e3/base/change.patch":
    "75b783910fe626c28d61b3a091e678f5316fdc8affd15092213deabd0e262ccc",
  "contracts/review/e3/base/docs/architecture.md":
    "e26d161bd879074cd52ea28432097602586bd3da1ff0d3f79c007f37317b515c",
  "contracts/review/e3/base/docs/prompts/SPEC-0007-cart-tax.prompt.md":
    "7c86d204ee756c6c3828bded36b28a807c8338c0d594b91e0d7858d5675e0f79",
  "contracts/review/e3/base/docs/specs/SPEC-0007-cart-tax.md":
    "64c3915309981c4a296bb78a82b34bdd1c15628739d335b7affa2ed5e30bd97e",
  "contracts/review/e3/base/package.json":
    "70657558d59fd03a4651d0243ea70a6c7304db417329ed5dbe87a83119e936f5",
  "contracts/review/e3/base/scripts/check-review-gate.mjs":
    "bdb5f4aa6983f7004db519795d3c5c77ece95e26942e77e00f598f305e31b552",
  "contracts/review/e3/base/scripts/lib/evals/speccheck.mjs":
    "d750c32823a75da12eb688c6db23f55df48b70d37b9ce06c0f47e6581ebd2830",
  "contracts/review/e3/base/scripts/lib/evidence-contract.mjs":
    "ce821ba472b413ec7231cbdad9fd3d8ee12f0d01eca615443490d11d7a248937",
  "contracts/review/e3/base/scripts/lib/review-collector.mjs":
    "318d306bebc2825008484646db13a62656ca35c285a205322461e902a60fc6b8",
  "contracts/review/e3/base/scripts/lib/review-gate.mjs":
    "e85d503ea0b3efe4be934f34d09ae72831b05396e2f73fa2c33be972258f69ca",
  "contracts/review/e3/base/scripts/review-packet.mjs":
    "beabca30e63f0ead10fce52a53c3e9f529e55eb11e92c2346807a79c80a656c6",
  "contracts/review/e3/base/spec-sha.mjs":
    "7604af6767af09e1e57d057deab668063c13221d246e43ef7a56bda8a6a16c93",
  "contracts/review/e3/base/src/cart.js":
    "43e4c5a64e06396d11f0010f01b01bdaae5e48e028fce35b2ea172a1ce7f7f85",
  "contracts/review/e3/base/test/cart.test.js":
    "d94a2ac116263d56fe572cfdd8607c433c24d32fb9fa57c7d4e5feb530408e45",
  "contracts/review/e3/cases.json":
    "e00882d4f4d257c2ec14af77b386c6a448344c23db9c3545b6afcd68436d7141",
}

const FROZEN_TEST_HASHES = {
  "scripts/lib/review-gate.test.mjs":
    "b2f3b1efc45a39a727e6b961008c444975205c704335ec8cc595b7291f000013",
  "scripts/lib/review-collector.test.mjs":
    "d8d0b44f064bda191fd85994c20284fec4ac8b037b1bb26e969a6fd4f6bf688b",
  "scripts/lib/assurance-domain-typed.test.mjs":
    "64018b2d0565a4e18020101fce0e71ece92811872d0a80949e82b53281c41a04",
  "scripts/lib/release-archive.test.mjs":
    "785c2336842b7c32fa280d2a8e46c7dc95a77a2407063f18b64f17a286119453",
}

const EXPECTED_DEPENDENCIES = { commander: "15.1.0" }
const EXPECTED_DEV_DEPENDENCIES = {
  "@stryker-mutator/core": "10.2.0",
  "@swc/core": "1.16.31",
  "@types/node": "24.19.5",
  "dependency-cruiser": "18.9.1",
  "fast-check": "5.0.1",
  "oxlint": "1.98.0",
  "oxlint-tsgolint": "7.1.2000",
  "typescript": "7.0.2",
}

const REQUIRED_SEMANTIC_IDS = [
  "packet-positional-ac-id",
  "packet-duplicate-check-id",
  "packet-unparseable-created-at",
  "packet-unparseable-expires-at",
  "findings-duplicate-finding-id",
  "findings-duplicate-coverage-id",
  "findings-digest-mismatch",
  "findings-packet-binding-mismatch",
  "verdict-packet-binding-mismatch",
  "verdict-findings-binding-mismatch",
]

const clone = (value) => JSON.parse(JSON.stringify(value))
const readJson = (relativePath) => JSON.parse(readFileSync(join(REPO, relativePath), "utf8"))
const sha256Text = (text) => createHash("sha256").update(text).digest("hex")
const codesOf = (result) => [...new Set(result.errors.map((error) => error.code))].sort()
const sameJson = (left, right) => JSON.stringify(left) === JSON.stringify(right)

// --- minimal test-only JSON Schema reader (no dependency) -----------------

const SUPPORTED_KEYWORDS = new Set([
  "$schema",
  "$id",
  "$defs",
  "$comment",
  "$ref",
  "type",
  "const",
  "enum",
  "pattern",
  "minLength",
  "minimum",
  "minItems",
  "required",
  "properties",
  "additionalProperties",
  "items",
  "anyOf",
])

const SUPPORTED_TYPES = new Set([
  "object",
  "array",
  "string",
  "number",
  "integer",
  "boolean",
  "null",
])

function assertSupportedSchema(node, path = "$") {
  if (node === true || node === false) return
  if (!node || typeof node !== "object" || Array.isArray(node)) {
    throw new Error(`schema node at ${path} must be an object or boolean`)
  }
  for (const key of Object.keys(node)) {
    if (!SUPPORTED_KEYWORDS.has(key)) {
      throw new Error(`unsupported JSON Schema keyword ${key} at ${path}`)
    }
  }
  if (Object.hasOwn(node, "$ref") && (typeof node.$ref !== "string" || !node.$ref.startsWith("#/"))) {
    throw new Error(`unsupported $ref at ${path}: only internal JSON pointers are allowed`)
  }
  if (Object.hasOwn(node, "$schema") && typeof node.$schema !== "string") {
    throw new Error(`$schema at ${path} must be a string`)
  }
  if (Object.hasOwn(node, "$id") && typeof node.$id !== "string") {
    throw new Error(`$id at ${path} must be a string`)
  }
  if (Object.hasOwn(node, "$comment") && typeof node.$comment !== "string") {
    throw new Error(`$comment at ${path} must be a string`)
  }
  if (Object.hasOwn(node, "type")) {
    const types = Array.isArray(node.type) ? node.type : [node.type]
    if (types.length === 0) throw new Error(`type at ${path} must not be empty`)
    for (const type of types) {
      if (typeof type !== "string" || !SUPPORTED_TYPES.has(type)) {
        throw new Error(`unsupported schema type ${JSON.stringify(type)} at ${path}`)
      }
    }
  }
  if (Object.hasOwn(node, "$defs")) {
    if (!node.$defs || typeof node.$defs !== "object" || Array.isArray(node.$defs)) {
      throw new Error(`$defs at ${path} must be an object`)
    }
    for (const [key, def] of Object.entries(node.$defs)) {
      assertSupportedSchema(def, `${path}.$defs.${key}`)
    }
  }
  if (Object.hasOwn(node, "properties")) {
    if (!node.properties || typeof node.properties !== "object" || Array.isArray(node.properties)) {
      throw new Error(`properties at ${path} must be an object`)
    }
    for (const [key, property] of Object.entries(node.properties)) {
      assertSupportedSchema(property, `${path}.properties.${key}`)
    }
  }
  if (Object.hasOwn(node, "items")) {
    assertSupportedSchema(node.items, `${path}.items`)
  }
  if (Object.hasOwn(node, "anyOf")) {
    if (!Array.isArray(node.anyOf) || node.anyOf.length === 0) {
      throw new Error(`anyOf at ${path} must be a non-empty array`)
    }
    node.anyOf.forEach((branch, index) => assertSupportedSchema(branch, `${path}.anyOf[${index}]`))
  }
  if (Object.hasOwn(node, "additionalProperties")) {
    if (typeof node.additionalProperties !== "boolean") {
      assertSupportedSchema(node.additionalProperties, `${path}.additionalProperties`)
    }
  }
  if (Object.hasOwn(node, "required")) {
    if (!Array.isArray(node.required) || node.required.some((key) => typeof key !== "string")) {
      throw new Error(`required at ${path} must be an array of strings`)
    }
  }
  if (Object.hasOwn(node, "enum")) {
    if (!Array.isArray(node.enum) || node.enum.length === 0) {
      throw new Error(`enum at ${path} must be a non-empty array`)
    }
  }
  for (const key of ["pattern"]) {
    if (Object.hasOwn(node, key) && typeof node[key] !== "string") {
      throw new Error(`${key} at ${path} must be a string`)
    }
  }
  for (const key of ["minLength", "minimum", "minItems"]) {
    if (Object.hasOwn(node, key) && typeof node[key] !== "number") {
      throw new Error(`${key} at ${path} must be a number`)
    }
  }
}

function resolveSchemaRef(root, ref) {
  if (typeof ref !== "string" || !ref.startsWith("#/")) {
    throw new Error(`unsupported $ref ${JSON.stringify(ref)}: only internal JSON pointers are allowed`)
  }
  const tokens = ref
    .slice(2)
    .split("/")
    .map((token) => token.replaceAll("~1", "/").replaceAll("~0", "~"))
  let target = root
  for (const token of tokens) {
    if (!target || typeof target !== "object" || !Object.hasOwn(target, token)) {
      throw new Error(`unresolved $ref ${ref}`)
    }
    target = target[token]
  }
  return target
}

function typeMatches(type, value) {
  if (type === "null") return value === null
  if (type === "object") return Boolean(value) && typeof value === "object" && !Array.isArray(value)
  if (type === "array") return Array.isArray(value)
  if (type === "string") return typeof value === "string"
  if (type === "boolean") return typeof value === "boolean"
  if (type === "integer") return typeof value === "number" && Number.isInteger(value)
  if (type === "number") return typeof value === "number" && Number.isFinite(value)
  return false
}

function collectSchemaErrors(root, node, value, path, errors) {
  if (node === true) return errors
  if (node === false) {
    errors.push(`${path}: schema false`)
    return errors
  }
  if (Object.hasOwn(node, "$ref")) {
    collectSchemaErrors(root, resolveSchemaRef(root, node.$ref), value, path, errors)
  }
  if (Object.hasOwn(node, "type")) {
    const types = Array.isArray(node.type) ? node.type : [node.type]
    if (!types.some((type) => typeMatches(type, value))) {
      errors.push(`${path}: expected type ${types.join("|")}`)
    }
  }
  if (Object.hasOwn(node, "const") && !sameJson(value, node.const)) {
    errors.push(`${path}: expected const ${JSON.stringify(node.const)}`)
  }
  if (Array.isArray(node.enum) && !node.enum.some((item) => sameJson(value, item))) {
    errors.push(`${path}: not in enum`)
  }
  if (typeof value === "string") {
    if (typeof node.minLength === "number" && [...value].length < node.minLength) {
      errors.push(`${path}: minLength`)
    }
    if (typeof node.pattern === "string" && !new RegExp(node.pattern, "u").test(value)) {
      errors.push(`${path}: pattern`)
    }
  }
  if (typeof value === "number" && typeof node.minimum === "number" && value < node.minimum) {
    errors.push(`${path}: minimum`)
  }
  if (Array.isArray(value)) {
    if (typeof node.minItems === "number" && value.length < node.minItems) {
      errors.push(`${path}: minItems`)
    }
    if (Object.hasOwn(node, "items")) {
      value.forEach((item, index) => {
        collectSchemaErrors(root, node.items, item, `${path}[${index}]`, errors)
      })
    }
  }
  if (value && typeof value === "object" && !Array.isArray(value)) {
    if (Array.isArray(node.required)) {
      for (const key of node.required) {
        if (!Object.hasOwn(value, key)) errors.push(`${path}.${key}: required`)
      }
    }
    const properties = node.properties ?? {}
    for (const key of Object.keys(value)) {
      if (Object.hasOwn(properties, key)) {
        collectSchemaErrors(root, properties[key], value[key], `${path}.${key}`, errors)
      } else if (node.additionalProperties === false) {
        errors.push(`${path}.${key}: additionalProperties`)
      } else if (node.additionalProperties && typeof node.additionalProperties === "object") {
        collectSchemaErrors(root, node.additionalProperties, value[key], `${path}.${key}`, errors)
      }
    }
  }
  if (Array.isArray(node.anyOf)) {
    const matched = node.anyOf.filter(
      (branch) => collectSchemaErrors(root, branch, value, path, []).length === 0,
    ).length
    if (matched === 0) errors.push(`${path}: anyOf matched ${matched} branches`)
  }
  return errors
}

function schemaErrors(schema, value) {
  assertSupportedSchema(schema)
  return collectSchemaErrors(schema, schema, value, "$", [])
}

function visitSchemaNodes(node, visit, path = "$") {
  if (!node || typeof node !== "object") return
  visit(node, path)
  if (node.$defs && typeof node.$defs === "object") {
    for (const [key, child] of Object.entries(node.$defs)) {
      visitSchemaNodes(child, visit, `${path}.$defs.${key}`)
    }
  }
  if (node.properties && typeof node.properties === "object") {
    for (const [key, child] of Object.entries(node.properties)) {
      visitSchemaNodes(child, visit, `${path}.properties.${key}`)
    }
  }
  if (node.items !== undefined) visitSchemaNodes(node.items, visit, `${path}.items`)
  if (Array.isArray(node.anyOf)) {
    node.anyOf.forEach((child, index) => visitSchemaNodes(child, visit, `${path}.anyOf[${index}]`))
  }
  if (node.additionalProperties && typeof node.additionalProperties === "object") {
    visitSchemaNodes(node.additionalProperties, visit, `${path}.additionalProperties`)
  }
}

function cloneSorted(values) {
  return [...values].sort()
}

const schemas = {
  packet: readJson(SCHEMA_PATHS.packet),
  findings: readJson(SCHEMA_PATHS.findings),
  verdict: readJson(SCHEMA_PATHS.verdict),
}

// --- schema metadata, closed objects, enums and boundaries ----------------

test("published review schemas declare 1.0.0 ids, exact closed structure, runtime constants and boundaries", () => {
  for (const artifact of ["packet", "findings", "verdict"]) {
    const schema = schemas[artifact]
    assertSupportedSchema(schema)
    assert.equal(schema.$schema, "https://json-schema.org/draft/2020-12/schema")
    assert.equal(schema.$id, SCHEMA_IDS[artifact])
    assert.equal(schema.$ref, `#/$defs/${ROOT_DEFS[artifact]}`)
    assert.equal(typeof schema.$comment, "string")
    assert.match(schema.$comment, /structural/i)
    assert.match(schema.$comment, /semantic/i)
    assert.match(schema.$comment, /context/i)
    assert.match(schema.$comment, /policy/i)
    assert.match(schema.$comment, /ReviewGateDecision/)

    const rootDef = schema.$defs[ROOT_DEFS[artifact]]
    assert.deepEqual(cloneSorted(rootDef.required), cloneSorted(EXPECTED_REQUIRED[artifact]))
    assert.equal(rootDef.properties.schema_version.const, SCHEMA_VERSION)
    assert.equal(JSON.stringify(schema).includes('"format"'), false)
  }

  // Every closed object schema is closed; only the embedded evidence object
  // stays open (receipt structure is owned by the evidence contract).
  for (const artifact of ["packet", "findings", "verdict"]) {
    const schema = schemas[artifact]
    let closedObjects = 0
    visitSchemaNodes(schema, (node, path) => {
      if (node.type === "object" && node.properties) {
        assert.equal(node.additionalProperties, false, `${SCHEMA_PATHS[artifact]} ${path} must be closed`)
        closedObjects += 1
      }
    })
    assert.ok(closedObjects >= 1, `${artifact}: expected closed object schemas`)
  }

  const packet = schemas.packet
  const findings = schemas.findings
  const verdict = schemas.verdict

  // Required/optional key sets mirror the runtime key lists.
  assert.deepEqual(cloneSorted(Object.keys(packet.$defs.Subject.properties)), [
    "base",
    "head",
    "reviewed_subject_digest",
    "working_tree_digest",
  ])
  assert.deepEqual(cloneSorted(packet.$defs.Subject.required), [
    "base",
    "head",
    "reviewed_subject_digest",
    "working_tree_digest",
  ])
  assert.deepEqual(cloneSorted(Object.keys(packet.$defs.Criterion.properties)), ["id", "text_digest"])
  assert.deepEqual(cloneSorted(packet.$defs.Criterion.required), ["id", "text_digest"])
  assert.deepEqual(cloneSorted(Object.keys(packet.$defs.Spec.properties)), [
    "criteria",
    "digest",
    "id",
    "scope",
  ])
  assert.deepEqual(cloneSorted(packet.$defs.Spec.required), ["criteria", "digest", "id", "scope"])
  assert.deepEqual(cloneSorted(Object.keys(packet.$defs.Check.properties)), [
    "accepted_bases",
    "approval",
    "id",
    "required",
  ])
  assert.deepEqual(cloneSorted(packet.$defs.Check.required), ["id", "required"])
  assert.deepEqual(cloneSorted(Object.keys(packet.$defs.Exception.properties)), [
    "authorized_by",
    "expires_at",
    "predicate",
    "reason",
    "scope",
    "spec_digest",
    "subject_digest",
  ])
  assert.deepEqual(cloneSorted(packet.$defs.Exception.required), [
    "authorized_by",
    "predicate",
    "reason",
    "scope",
    "spec_digest",
    "subject_digest",
  ])
  assert.deepEqual(cloneSorted(Object.keys(findings.$defs.Finding.properties)), [
    "action",
    "criterion_refs",
    "evidence_refs",
    "expected",
    "file",
    "id",
    "line",
    "observed",
    "rule_ref",
    "severity",
  ])
  assert.deepEqual(cloneSorted(findings.$defs.Finding.required), [
    "action",
    "evidence_refs",
    "expected",
    "file",
    "id",
    "line",
    "observed",
    "severity",
  ])
  assert.deepEqual(cloneSorted(Object.keys(findings.$defs.CriteriaCoverage.properties)), [
    "evidence_refs",
    "finding_ids",
    "id",
    "status",
  ])
  assert.deepEqual(cloneSorted(findings.$defs.CriteriaCoverage.required), ["id", "status"])
  assert.deepEqual(cloneSorted(Object.keys(verdict.$defs.ReviewVerdict.properties)), [
    "findings_digest",
    "packet_digest",
    "rationale",
    "schema_version",
    "semantic",
  ])
  assert.deepEqual(cloneSorted(verdict.$defs.ReviewVerdict.required), [
    "findings_digest",
    "packet_digest",
    "schema_version",
    "semantic",
  ])

  // Enums include the runtime constants.
  assert.deepEqual(cloneSorted(packet.$defs.EvidenceBasis.enum), cloneSorted(EVIDENCE_BASES))
  assert.deepEqual(cloneSorted(findings.$defs.Severity.enum), cloneSorted(SEVERITIES))
  assert.deepEqual(cloneSorted(findings.$defs.CoverageStatus.enum), cloneSorted(COVERAGE_STATUSES))
  assert.deepEqual(cloneSorted(verdict.$defs.VerdictState.enum), cloneSorted(VERDICT_STATES))

  // Digest shapes.
  assert.equal(packet.$defs.Digest.pattern, "^sha256:[a-f0-9]{64}$")
  assert.equal(findings.$defs.Digest.pattern, "^sha256:[a-f0-9]{64}$")
  assert.equal(verdict.$defs.Digest.pattern, "^sha256:[a-f0-9]{64}$")

  // Timestamp fields stay structural type-only; Date.parse parseability is runtime-owned.
  assert.equal(packet.$defs.TimestampString.type, "string")
  assert.equal(Object.hasOwn(packet.$defs.TimestampString, "pattern"), false)
  assert.equal(Object.hasOwn(packet.$defs.TimestampString, "format"), false)
  assert.match(packet.$defs.TimestampString.$comment, /Date\.parse/)
  assert.deepEqual(packet.$defs.NullableTimestampString.type, ["string", "null"])
  assert.equal(Object.hasOwn(packet.$defs.NullableTimestampString, "pattern"), false)
  assert.match(packet.$defs.NullableTimestampString.$comment, /Date\.parse/)
  assert.equal(packet.$defs.ReviewPacket.properties.created_at.$ref, "#/$defs/TimestampString")
  assert.equal(packet.$defs.Exception.properties.expires_at.$ref, "#/$defs/NullableTimestampString")
  assert.deepEqual(verdict.$defs.ReviewVerdict.properties.rationale.type, ["string", "null"])

  // Embedded evidence receipt schema is not duplicated in the packet schema.
  const embedded = packet.$defs.EmbeddedEvidenceObject
  assert.equal(embedded.type, "object")
  assert.equal(Object.hasOwn(embedded, "properties"), false)
  assert.equal(Object.hasOwn(embedded, "required"), false)
  assert.match(embedded.$comment, /contracts\/evidence\/evidence\.schema\.json/)
  assert.match(embedded.$comment, /not duplicated/)
  const packetText = JSON.stringify(packet)
  assert.equal(packetText.includes("execution_identity"), false)
  assert.equal(packetText.includes("grading_identity"), false)
  assert.equal(packetText.includes("evidence_basis\""), false)

  // Allowed-empty versus minItems rules and their boundary comments.
  assert.equal(packet.$defs.Diff.properties.files.minItems, undefined)
  assert.match(packet.$defs.Diff.properties.files.$comment, /empty/i)
  assert.equal(packet.$defs.ReviewPacket.properties.checks.minItems, undefined)
  assert.match(packet.$defs.ReviewPacket.properties.checks.$comment, /empty/i)
  assert.equal(packet.$defs.ReviewPacket.properties.evidence.minItems, undefined)
  assert.match(packet.$defs.ReviewPacket.properties.evidence.$comment, /empty/i)
  assert.equal(packet.$defs.ReviewPacket.properties.exceptions.minItems, undefined)
  assert.match(packet.$defs.ReviewPacket.properties.exceptions.$comment, /empty/i)
  assert.equal(packet.$defs.Spec.properties.scope.minItems, 1)
  assert.match(packet.$defs.Spec.properties.scope.$comment, /minItems 1/)
  assert.equal(packet.$defs.Spec.properties.criteria.minItems, 1)
  assert.match(packet.$defs.Spec.properties.criteria.$comment, /minItems 1/)
  assert.equal(packet.$defs.Exception.properties.scope.minItems, 1)
  assert.match(packet.$defs.Exception.properties.scope.$comment, /minItems 1/)
  assert.equal(packet.$defs.Check.properties.accepted_bases.minItems, 1)

  assert.equal(findings.$defs.ReviewFindings.properties.findings.minItems, undefined)
  assert.match(findings.$defs.ReviewFindings.properties.findings.$comment, /empty/i)
  assert.equal(findings.$defs.ReviewFindings.properties.criteria_coverage.minItems, undefined)
  assert.match(findings.$defs.ReviewFindings.properties.criteria_coverage.$comment, /empty/i)
  assert.equal(findings.$defs.Finding.properties.criterion_refs.minItems, undefined)
  assert.match(findings.$defs.Finding.properties.criterion_refs.$comment, /empty/i)
  assert.equal(findings.$defs.Finding.properties.evidence_refs.minItems, 1)
  assert.match(findings.$defs.Finding.properties.evidence_refs.$comment, /minItems 1/)
  assert.equal(findings.$defs.CriteriaCoverage.properties.finding_ids.minItems, undefined)
  assert.match(findings.$defs.CriteriaCoverage.properties.finding_ids.$comment, /empty/i)
  assert.equal(findings.$defs.CriteriaCoverage.properties.evidence_refs.minItems, undefined)
  assert.match(findings.$defs.CriteriaCoverage.properties.evidence_refs.$comment, /empty/i)
  const anyOf = findings.$defs.Finding.anyOf
  assert.equal(anyOf.length, 2)
  assert.ok(anyOf.some((branch) => branch.required?.includes("criterion_refs") && branch.properties?.criterion_refs?.minItems === 1))
  assert.ok(anyOf.some((branch) => branch.required?.includes("rule_ref")))

  // Boundary comments for runtime-owned semantics.
  assert.match(packet.$defs.Criterion.properties.id.$comment, /positional/)
  assert.match(packet.$defs.ReviewPacket.properties.checks.$comment, /duplicate_check/)
  assert.match(findings.$defs.ReviewFindings.properties.findings.$comment, /duplicate_finding/)
  assert.match(findings.$defs.ReviewFindings.properties.criteria_coverage.$comment, /duplicate_criterion/)
  assert.match(findings.$defs.ReviewFindings.properties.findings_digest.$comment, /findings_digest_mismatch/)
  assert.match(findings.$defs.ReviewFindings.properties.packet_digest.$comment, /findings_packet_mismatch/)
  assert.match(verdict.$defs.ReviewVerdict.properties.packet_digest.$comment, /verdict_packet_mismatch/)
  assert.match(verdict.$defs.ReviewVerdict.properties.findings_digest.$comment, /verdict_findings_mismatch/)
})

// --- frozen fixtures and corpus hashes ------------------------------------

test("all 13 frozen review fixtures are schema-valid and runtime-valid for all 39 artifacts", () => {
  const files = readdirSync(REVIEW_FIXTURES)
    .filter((name) => name.endsWith(".json"))
    .sort()
  assert.equal(files.length, 13)
  let artifacts = 0
  for (const file of files) {
    const data = JSON.parse(readFileSync(join(REVIEW_FIXTURES, file), "utf8"))
    assert.deepEqual(schemaErrors(schemas.packet, data.packet), [], `${file}: packet schema`)
    assert.equal(validatePacket(data.packet).ok, true, `${file}: packet runtime`)
    assert.deepEqual(schemaErrors(schemas.findings, data.findings), [], `${file}: findings schema`)
    assert.equal(
      validateFindings(data.findings, { packet: data.packet }).ok,
      true,
      `${file}: findings runtime`,
    )
    assert.deepEqual(schemaErrors(schemas.verdict, data.verdict), [], `${file}: verdict schema`)
    assert.equal(
      validateVerdict(data.verdict, { packet: data.packet, findings: data.findings }).ok,
      true,
      `${file}: verdict runtime`,
    )
    artifacts += 3
  }
  assert.equal(artifacts, 39)
})

function listFilesRecursively(prefix) {
  const out = []
  const walk = (relative) => {
    const entries = readdirSync(join(REPO, relative), { withFileTypes: true }).sort((left, right) =>
      left.name < right.name ? -1 : left.name > right.name ? 1 : 0,
    )
    for (const entry of entries) {
      const child = `${relative}/${entry.name}`
      if (entry.isDirectory()) walk(child)
      else out.push(child)
    }
  }
  walk(prefix)
  return out.sort()
}

test("frozen review fixtures, E3 corpus and existing review tests remain byte-identical", () => {
  const fixtureFiles = readdirSync(REVIEW_FIXTURES)
    .filter((name) => name.endsWith(".json"))
    .map((name) => `contracts/review/fixtures/${name}`)
    .sort()
  assert.deepEqual(
    fixtureFiles,
    Object.keys(FROZEN_REVIEW_FIXTURE_HASHES).map((name) => `contracts/review/fixtures/${name}`).sort(),
  )
  for (const relativePath of fixtureFiles) {
    const actual = sha256Text(readFileSync(join(REPO, relativePath)))
    const expected = FROZEN_REVIEW_FIXTURE_HASHES[relativePath.split("/").pop()]
    assert.equal(actual, expected, relativePath)
  }

  const e3Files = listFilesRecursively("contracts/review/e3")
  assert.equal(e3Files.length, 22)
  assert.deepEqual(e3Files, Object.keys(FROZEN_E3_HASHES).sort())
  for (const relativePath of e3Files) {
    assert.equal(sha256Text(readFileSync(join(REPO, relativePath))), FROZEN_E3_HASHES[relativePath], relativePath)
  }

  for (const [relativePath, expected] of Object.entries(FROZEN_TEST_HASHES)) {
    assert.equal(sha256Text(readFileSync(join(REPO, relativePath))), expected, relativePath)
  }
})

// --- differential parity fixture ------------------------------------------

test("every parity fixture case matches expected schema validity, runtime validity, codes and boundary", () => {
  const parity = JSON.parse(readFileSync(PARITY_FIXTURE, "utf8"))
  assert.equal(parity.schema, "review-schema-parity")
  assert.equal(parity.schema_version, "1.0.0")
  assert.deepEqual(parity.contracts, SCHEMA_PATHS)
  assert.equal(existsSync(join(REVIEW_DIR, "review-schema-parity.json")), false)
  assert.equal(parity.cases.length, 50)

  const ids = new Set()
  const semanticIds = new Set()
  let structuralCount = 0
  let schemaValidCount = 0
  let runtimeValidCount = 0
  for (const item of parity.cases) {
    assert.equal(typeof item.id, "string")
    assert.equal(ids.has(item.id), false, `duplicate parity case id ${item.id}`)
    ids.add(item.id)
    assert.ok(["packet", "findings", "verdict"].includes(item.artifact), `${item.id}: artifact`)
    assert.ok(["structural", "semantic"].includes(item.boundary), `${item.id}: boundary`)

    const schemaResult = schemaErrors(schemas[item.artifact], item.payload)
    const schemaOk = schemaResult.length === 0
    const context = item.context ?? {}
    let runtime
    if (item.artifact === "packet") {
      runtime = validatePacket(item.payload)
    } else if (item.artifact === "findings") {
      runtime = validateFindings(item.payload, context.packet ? { packet: context.packet } : {})
    } else {
      runtime = validateVerdict(item.payload, {
        packet: context.packet ?? null,
        findings: context.findings ?? null,
      })
    }
    const runtimeOk = runtime.ok
    const runtimeCodes = runtimeOk ? [] : codesOf(runtime)

    assert.equal(schemaOk, item.schema_valid, `${item.id}: schema ${schemaResult.join("; ")}`)
    assert.equal(runtimeOk, item.runtime_valid, `${item.id}: runtime ${JSON.stringify(runtime.errors)}`)
    assert.deepEqual(runtimeCodes, item.runtime_codes, `${item.id}: runtime codes`)

    if (item.boundary === "semantic") {
      assert.equal(schemaOk, true, `${item.id}: semantic boundary must be schema-valid`)
      assert.equal(runtimeOk, false, `${item.id}: semantic boundary must be runtime-invalid`)
      assert.ok(item.runtime_codes.length > 0, `${item.id}: semantic boundary needs a runtime code`)
      semanticIds.add(item.id)
    } else {
      assert.equal(schemaOk, runtimeOk, `${item.id}: structural schema/runtime parity`)
      structuralCount += 1
    }
    if (schemaOk) schemaValidCount += 1
    if (runtimeOk) runtimeValidCount += 1
  }

  assert.equal(semanticIds.size, REQUIRED_SEMANTIC_IDS.length)
  for (const id of REQUIRED_SEMANTIC_IDS) {
    assert.ok(semanticIds.has(id), `semantic boundary coverage missing ${id}`)
  }
  assert.ok(structuralCount > 0)
  assert.ok(schemaValidCount > 0)
  assert.ok(runtimeValidCount > 0)

  for (const id of [
    "packet-valid-empty-arrays",
    "packet-empty-spec-scope",
    "packet-empty-exception-scope",
    "packet-empty-check-accepted-bases",
    "findings-valid-empty",
    "findings-valid-empty-criterion-refs-with-rule",
    "findings-empty-evidence-refs",
  ]) {
    assert.ok(ids.has(id), `empty-allowed/minItems parity coverage missing ${id}`)
  }
})

// --- non-vacuous mutation control and fail-closed reader -------------------

test("a deliberate structural mutation fails both schema and runtime (non-vacuous)", () => {
  const parity = JSON.parse(readFileSync(PARITY_FIXTURE, "utf8"))
  const byId = new Map(parity.cases.map((item) => [item.id, item]))

  const packet = clone(byId.get("packet-valid-all-features").payload)
  assert.deepEqual(schemaErrors(schemas.packet, packet), [])
  assert.equal(validatePacket(packet).ok, true)
  const mutatedPacket = clone(packet)
  delete mutatedPacket.id
  assert.ok(schemaErrors(schemas.packet, mutatedPacket).length > 0)
  const packetRuntime = validatePacket(mutatedPacket)
  assert.equal(packetRuntime.ok, false)
  assert.ok(codesOf(packetRuntime).includes("malformed_packet"))

  // Weakening the schema's required list would accept the mutation, proving the
  // reader and required constraint are not trivial.
  const weakened = clone(schemas.packet)
  weakened.$defs.ReviewPacket.required = []
  assert.deepEqual(schemaErrors(weakened, mutatedPacket), [])

  const findings = clone(byId.get("findings-valid-empty").payload)
  assert.deepEqual(schemaErrors(schemas.findings, findings), [])
  assert.equal(validateFindings(findings).ok, true)
  const mutatedFindings = clone(findings)
  delete mutatedFindings.schema_version
  assert.ok(schemaErrors(schemas.findings, mutatedFindings).length > 0)
  const findingsRuntime = validateFindings(mutatedFindings)
  assert.equal(findingsRuntime.ok, false)
  assert.ok(codesOf(findingsRuntime).includes("unsupported_schema_version"))

  const verdict = clone(byId.get("verdict-valid").payload)
  assert.deepEqual(schemaErrors(schemas.verdict, verdict), [])
  assert.equal(validateVerdict(verdict).ok, true)
  const mutatedVerdict = clone(verdict)
  delete mutatedVerdict.semantic
  assert.ok(schemaErrors(schemas.verdict, mutatedVerdict).length > 0)
  const verdictRuntime = validateVerdict(mutatedVerdict)
  assert.equal(verdictRuntime.ok, false)
  assert.ok(codesOf(verdictRuntime).includes("invalid_semantic_verdict"))
})

test("test-only JSON Schema reader fails closed on unsupported keywords and external refs", () => {
  assert.throws(
    () => schemaErrors({ type: "string", format: "date-time" }, "2026-12-23T00:00:00.000Z"),
    /unsupported JSON Schema keyword format/,
  )
  assert.throws(
    () => schemaErrors({ $ref: "https://example.invalid/schema.json" }, {}),
    /unsupported \$ref/,
  )
  assert.throws(() => schemaErrors({ $ref: "#/$defs/Missing" }, {}), /unresolved \$ref/)
  assert.throws(() => schemaErrors({ type: "bogus" }, "x"), /unsupported schema type/)
  assert.throws(
    () => schemaErrors({ type: "string", oneOf: [{ type: "string" }] }, "x"),
    /unsupported JSON Schema keyword oneOf/,
  )
})

// --- dependency and import immutability ------------------------------------

test("no schema dependency is added: package dependency map and owner imports are unchanged", () => {
  const pkg = readJson("package.json")
  assert.deepEqual(pkg.dependencies, EXPECTED_DEPENDENCIES)
  assert.deepEqual(pkg.devDependencies, EXPECTED_DEV_DEPENDENCIES)

  const testSource = readFileSync(join(HERE, "review-schema-parity.test.mjs"), "utf8")
  assert.doesNotMatch(
    testSource,
    /(?:from|require\()\s*["'][^"']*(?:ajv|json-schema|jsonschema|@hyperjump)[^"']*["']/i,
  )
  const gateSource = readFileSync(join(REPO, "src/capabilities/evidence/review-gate.ts"), "utf8")
  const gateImports = [
    ...new Set([...gateSource.matchAll(/\bfrom\s+["']([^"']+)["']/g)].map((match) => match[1])),
  ].sort()
  assert.deepEqual(gateImports, ["./contract.ts", "./eligibility.ts", "node:crypto"])

  for (const artifact of ["packet", "findings", "verdict"]) {
    const serialized = JSON.stringify(schemas[artifact])
    assert.equal(/"(?:format|oneOf|allOf|if|then|else|not|patternProperties|uniqueItems|propertyNames|\$dynamicRef|\$anchor)"/.test(serialized), false)
    for (const match of serialized.matchAll(/"\$ref":"([^"]+)"/g)) {
      assert.ok(match[1].startsWith("#/"), `${artifact}: external $ref ${match[1]}`)
    }
  }
})
