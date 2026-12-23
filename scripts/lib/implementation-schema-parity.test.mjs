// implementation-schema-parity.test.mjs — model-free schema/runtime parity
// for the SPEC-0230 ImplementationContract and ImplementationReceipt 1.0.0
// JSON Schema contracts.
//
// All checks are static or pure: a test-only JSON Schema reader (no JSON
// Schema dependency) audits the two published schemas and compares them with
// the existing runtime projectors on all 17 frozen contract fixtures, all 56
// frozen receipt fixtures and the focused differential fixture. No model,
// network, paid draw, runtime schema dependency or behavior change is involved.

import test from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFileSync, readdirSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  EXCEPTIONS,
  MODALITIES,
  PRODUCER as CONTRACT_PRODUCER,
  REASONS_SECTIONS,
  SCHEMA_VERSION as CONTRACT_SCHEMA_VERSION,
  projectImplementationContract,
} from "./implementation-contract.mjs"
import {
  CRITERION_STATUSES,
  EXCEPTION_KINDS,
  OBLIGATION_DISPOSITIONS,
  PRODUCER as RECEIPT_PRODUCER,
  SCHEMA_VERSION as RECEIPT_SCHEMA_VERSION,
  projectImplementationReceipt,
} from "./implementation-receipt.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(HERE, "../..")
const PARITY_FIXTURE = join(HERE, "fixtures/implementation-schema-parity.json")
const CONTRACT_SCHEMA_PATH = "contracts/implementation/implementation-contract.schema.json"
const RECEIPT_SCHEMA_PATH = "contracts/implementation/implementation-receipt.schema.json"
const CONTRACT_SCHEMA_ID =
  "https://peritia.dev/contracts/implementation/1.0.0/implementation-contract.schema.json"
const RECEIPT_SCHEMA_ID =
  "https://peritia.dev/contracts/implementation/1.0.0/implementation-receipt.schema.json"
const REVIEW_DIR = join(REPO, "contracts/review")
const REVIEW_FIXTURES = join(REVIEW_DIR, "fixtures")
const PROMPT_CORPUS_COUNT = 90
const PROMPT_CORPUS_DIGEST =
  "232205a4e596483915f442b3b9e0f2d23f7b8317bfe3b47df14f0232c5ec326f"
const PROMPT_ACTIVE_PATH =
  "docs/prompts/SPEC-0230-implementation-contracts-schemas-and-strict-type-parity.prompt.md"
const PROMPT_ACTIVE_HASH =
  "1ce72dc394e50fd65836d61f5157b2b7f71990b8e25ae29a748b913abcd16164"
const EXPECTED_CONTRACT_REQUIRED = [
  "schema_version",
  "producer",
  "spec",
  "prompt",
  "reasons",
  "items",
  "obligations",
  "criteria",
  "read_dependencies",
  "write_targets",
  "exceptions",
  "semantic_equivalence",
  "contract_sha",
]
const EXPECTED_RECEIPT_REQUIRED = [
  "schema_version",
  "producer",
  "id",
  "created_at",
  "spec",
  "prompt",
  "contract",
  "subject",
  "changed_files",
  "read_dependencies",
  "criteria",
  "obligations",
  "exceptions",
  "evidence",
]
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

const clone = (value) => JSON.parse(JSON.stringify(value))
const readJson = (relativePath) => JSON.parse(readFileSync(join(REPO, relativePath), "utf8"))
const sha256Text = (text) => createHash("sha256").update(text).digest("hex")
const sha256File = (relativePath) =>
  createHash("sha256").update(readFileSync(join(REPO, relativePath))).digest("hex")
const sameJson = (left, right) => JSON.stringify(left) === JSON.stringify(right)
const sortedUnique = (values) => [...new Set(values)].sort()
const findingCodes = (result) => sortedUnique(result.findings.map((finding) => finding.code))

// --- minimal test-only JSON Schema reader (no dependency) -----------------

const FROZEN_HASHES = {
  "scripts/lib/fixtures/implementation-contracts.json":
    "834a534559e2415757944f4f4a8b20d09601cc5a403619f49db10950a41517c9",
  "scripts/lib/fixtures/implementation-receipts.json":
    "4ab525da0e7e2ecbd6f72409a31c2a3d0da5787f723d6e337332abc0f69eba09",
  "scripts/lib/implementation-contract.test.mjs":
    "2a4c6a4e25ef9c3ddae2980b1ea4770f235350260b990776bedb118102e4a457",
  "scripts/lib/implementation-receipt.test.mjs":
    "eb5852b6e34de22860cb521af4a49e2853020a85ba4abc71b9cfd2edc6974c22",
  "scripts/lib/assurance-domain-typed.test.mjs":
    "64018b2d0565a4e18020101fce0e71ece92811872d0a80949e82b53281c41a04",
  "scripts/lib/review-schema-parity.test.mjs":
    "cb8f839e371143e8c566c0499852cebdf5eb2c954f30bc3fdce3b88a34b75043",
  "scripts/lib/release-archive.test.mjs":
    "785c2336842b7c32fa280d2a8e46c7dc95a77a2407063f18b64f17a286119453",
  "scripts/lib/review-gate.test.mjs":
    "b2f3b1efc45a39a727e6b961008c444975205c704335ec8cc595b7291f000013",
  "scripts/lib/review-collector.test.mjs":
    "d8d0b44f064bda191fd85994c20284fec4ac8b037b1bb26e969a6fd4f6bf688b",
  "scripts/lib/spec-contract-typed.test.mjs":
    "b9b594840f39c9af89dae7a150d7d3369f922d07d5a9ad48287cbeb44362214c",
  "docs/evals/spec-contract-migration-pilot.md":
    "c955a4d06c6e89629577cb181286b0df99ada8b09049fd2e86d7bef6463fa8f4",
  "package.json":
    "7ee94ebd78b1ec038bf97bfd184fc627801bbd927c7e2edc8d8cca354bca2475",
  "package-lock.json":
    "de5fa46417df8c7f8367ec44c6393dd5c365f63b7de8084df937da99c0f9888f",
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

const FROZEN_REVIEW_TEST_HASHES = {
  "scripts/lib/review-gate.test.mjs":
    "b2f3b1efc45a39a727e6b961008c444975205c704335ec8cc595b7291f000013",
  "scripts/lib/review-collector.test.mjs":
    "d8d0b44f064bda191fd85994c20284fec4ac8b037b1bb26e969a6fd4f6bf688b",
  "scripts/lib/assurance-domain-typed.test.mjs":
    "64018b2d0565a4e18020101fce0e71ece92811872d0a80949e82b53281c41a04",
  "scripts/lib/release-archive.test.mjs":
    "785c2336842b7c32fa280d2a8e46c7dc95a77a2407063f18b64f17a286119453",
}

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


const contractSchema = readJson(CONTRACT_SCHEMA_PATH)
const receiptSchema = readJson(RECEIPT_SCHEMA_PATH)

function requireDef(schema, name) {
  const def = schema.$defs[name]
  assert.ok(def, `missing $defs.${name}`)
  return def
}

function propertyKeys(def) {
  return cloneSorted(Object.keys(def.properties ?? {}))
}

function requiredKeys(def) {
  return cloneSorted(def.required ?? [])
}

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

// --- schema metadata, closed objects, enums and boundaries ----------------

test("published implementation schemas declare 1.0.0 ids, exact closed shapes, runtime constants and limits", () => {
  for (const schema of [contractSchema, receiptSchema]) {
    assertSupportedSchema(schema)
    assert.equal(schema.$schema, "https://json-schema.org/draft/2020-12/schema")
    assert.equal(typeof schema.$comment, "string")
    assert.match(schema.$comment, /structural/i)
    assert.match(schema.$comment, /semantic/i)
    assert.match(schema.$comment, /context/i)
    assert.match(schema.$comment, /policy/i)
  }

  assert.equal(contractSchema.$id, CONTRACT_SCHEMA_ID)
  assert.equal(contractSchema.$ref, "#/$defs/ImplementationContract")
  assert.equal(receiptSchema.$id, RECEIPT_SCHEMA_ID)
  assert.equal(receiptSchema.$ref, "#/$defs/ImplementationReceipt")
  assert.match(contractSchema.$comment, /projectImplementationContract/)
  assert.match(contractSchema.$comment, /semantic_equivalence/)
  assert.match(contractSchema.$comment, /no output fields/)
  assert.match(receiptSchema.$comment, /parseReceipt/)
  assert.match(receiptSchema.$comment, /quality_claim/)
  assert.match(receiptSchema.$comment, /Date\.parse/)
  assert.match(receiptSchema.$comment, /String\(\)/)
  assert.match(receiptSchema.$comment, /contracts\/evidence\/evidence\.schema\.json/)
  assert.match(receiptSchema.$comment, /not duplicated/)
  assert.match(receiptSchema.$comment, /checkRepoPath/)
  assert.match(receiptSchema.$comment, /schema-invalid\/runtime-valid|schema-invalid and runtime-valid|schema[- ]stricter/i)

  // Every contract object level is closed; the receipt root is closed while
  // nested receipt objects stay open where parseReceipt ignores unknown keys.
  let contractClosedObjects = 0
  visitSchemaNodes(contractSchema, (node, path) => {
    if (node.type === "object") {
      assert.equal(node.additionalProperties, false, `${path} must be closed`)
      contractClosedObjects += 1
    }
  })
  assert.equal(contractClosedObjects, 11)

  let receiptClosedObjects = 0
  let receiptOpenObjects = 0
  visitSchemaNodes(receiptSchema, (node, path) => {
    if (node.type !== "object") return
    if (path === "$.$defs.ImplementationReceipt") {
      assert.equal(node.additionalProperties, false, "receipt root must be closed")
      receiptClosedObjects += 1
    } else {
      assert.notEqual(node.additionalProperties, false, `${path} nested receipt object must stay open`)
      receiptOpenObjects += 1
    }
  })
  assert.equal(receiptClosedObjects, 1)
  assert.equal(receiptOpenObjects, 11)

  // Contract root and nested required/optional key sets.
  const contractRoot = requireDef(contractSchema, "ImplementationContract")
  assert.deepEqual(requiredKeys(contractRoot), cloneSorted(EXPECTED_CONTRACT_REQUIRED))
  assert.deepEqual(propertyKeys(contractRoot), cloneSorted(EXPECTED_CONTRACT_REQUIRED))
  assert.equal(contractRoot.properties.schema_version.const, CONTRACT_SCHEMA_VERSION)
  assert.equal(CONTRACT_SCHEMA_VERSION, "1.0.0")
  assert.equal(contractRoot.properties.producer.properties.name.const, CONTRACT_PRODUCER.name)
  assert.equal(contractRoot.properties.producer.properties.version.const, CONTRACT_PRODUCER.version)
  assert.equal(contractRoot.properties.semantic_equivalence.const, "unknown")
  assert.match(contractRoot.properties.semantic_equivalence.$comment, /unknown/)

  const contractDefs = contractSchema.$defs
  const expectedContractRequired = {
    Spec: ["digest", "id", "path"],
    Prompt: ["body_digest", "path"],
    Reasons: ["sections"],
    PathItem: ["direction", "line", "origin", "path", "section", "text", "type"],
    ConstraintItem: [
      "classification",
      "criteria",
      "line",
      "modality",
      "obligations",
      "origin",
      "section",
      "text",
      "type",
    ],
    ObligationSource: ["line", "path", "section"],
    Obligation: ["id", "modality", "source"],
    Criterion: ["id", "text_digest"],
    Exception: ["approved_by", "authority", "kind", "reason"],
  }
  for (const [name, expected] of Object.entries(expectedContractRequired)) {
    assert.deepEqual(requiredKeys(contractDefs[name]), expected, `contract ${name} required`)
    assert.deepEqual(propertyKeys(contractDefs[name]), expected, `contract ${name} properties`)
  }
  assert.deepEqual(
    requiredKeys(contractRoot.properties.producer),
    ["name", "version"],
  )
  assert.deepEqual(
    propertyKeys(contractRoot.properties.producer),
    ["name", "version"],
  )

  // Nullable/raw contract fields and enums.
  assert.deepEqual(contractDefs.Spec.properties.id.type, ["string", "null"])
  assert.equal(Object.hasOwn(contractDefs.Spec.properties.id, "minLength"), false)
  assert.equal(Object.hasOwn(contractDefs.Spec.properties.id, "pattern"), false)
  for (const node of [
    contractDefs.Spec.properties.path,
    contractDefs.Prompt.properties.path,
    contractDefs.PathItem.properties.path,
    contractDefs.PathItem.properties.text,
    contractDefs.ConstraintItem.properties.text,
    contractDefs.ObligationSource.properties.path,
    contractDefs.ObligationSource.properties.section,
  ]) {
    assert.equal(node.type, "string")
    assert.equal(Object.hasOwn(node, "minLength"), false)
    assert.equal(Object.hasOwn(node, "pattern"), false)
  }
  for (const node of [
    contractDefs.PathItem.properties.origin,
    contractDefs.ConstraintItem.properties.origin,
  ]) {
    assert.deepEqual(node.type, ["string", "null"])
    assert.equal(Object.hasOwn(node, "minLength"), false)
    assert.equal(Object.hasOwn(node, "pattern"), false)
  }
  assert.equal(Object.hasOwn(contractDefs.PathItem.properties.line, "minimum"), true)
  assert.equal(contractDefs.PathItem.properties.line.minimum, 1)
  assert.equal(contractDefs.ConstraintItem.properties.line.minimum, 1)
  assert.equal(contractDefs.ObligationSource.properties.line.minimum, 1)
  assert.deepEqual(contractDefs.Spec.properties.digest, { $ref: "#/$defs/Digest" })
  assert.deepEqual(contractDefs.Prompt.properties.body_digest, { $ref: "#/$defs/Digest" })
  assert.deepEqual(contractDefs.Criterion.properties.text_digest, { $ref: "#/$defs/Digest" })
  assert.deepEqual(contractRoot.properties.contract_sha, { $ref: "#/$defs/ContractSha" })
  assert.equal(contractDefs.Digest.pattern, "^sha256:[a-f0-9]{64}$")
  assert.equal(contractDefs.ContractSha.pattern, "^[a-f0-9]{64}$")
  assert.deepEqual(cloneSorted(contractDefs.Modality.enum), cloneSorted(MODALITIES))
  assert.deepEqual(cloneSorted(contractDefs.ExceptionKind.enum), cloneSorted(EXCEPTIONS))
  assert.deepEqual(
    cloneSorted(contractDefs.ReasonSection.enum),
    cloneSorted(REASONS_SECTIONS),
  )
  assert.deepEqual(cloneSorted(contractDefs.Classification.enum), ["required", "suggested"])
  assert.equal(contractDefs.PathItem.properties.type.const, "path")
  assert.equal(contractDefs.ConstraintItem.properties.type.const, "constraint")
  assert.deepEqual(contractDefs.PathItem.properties.direction.enum, ["read", "write"])
  assert.deepEqual(contractDefs.Item.anyOf, [
    { $ref: "#/$defs/PathItem" },
    { $ref: "#/$defs/ConstraintItem" },
  ])
  const nullableModalityRefs = contractDefs.NullableModality.anyOf
  assert.ok(nullableModalityRefs.some((branch) => branch.$ref === "#/$defs/Modality"))
  assert.ok(nullableModalityRefs.some((branch) => branch.type === "null"))
  const nullableClassificationRefs = contractDefs.NullableClassification.anyOf
  assert.ok(nullableClassificationRefs.some((branch) => branch.$ref === "#/$defs/Classification"))
  assert.ok(nullableClassificationRefs.some((branch) => branch.type === "null"))
  assert.equal(contractDefs.Exception.properties.authority.const, "human")

  // reasons.sections is arbitrary heading strings and allows empty arrays.
  const reasonsSections = contractDefs.Reasons.properties.sections
  assert.equal(reasonsSections.type, "array")
  assert.equal(Object.hasOwn(reasonsSections, "minItems"), false)
  assert.equal(Object.hasOwn(reasonsSections, "enum"), false)
  assert.equal(reasonsSections.items.type, "string")
  assert.equal(Object.hasOwn(reasonsSections.items, "enum"), false)
  assert.equal(Object.hasOwn(reasonsSections.items, "minLength"), false)
  // Every contract array allows empty arrays.
  for (const node of [
    contractRoot.properties.items,
    contractRoot.properties.obligations,
    contractRoot.properties.criteria,
    contractRoot.properties.read_dependencies,
    contractRoot.properties.write_targets,
    contractRoot.properties.exceptions,
    contractDefs.ConstraintItem.properties.obligations,
    contractDefs.ConstraintItem.properties.criteria,
    reasonsSections,
  ]) {
    assert.equal(node.type, "array")
    assert.equal(Object.hasOwn(node, "minItems"), false)
  }

  // Receipt root, nested open objects and constants.
  const receiptRoot = requireDef(receiptSchema, "ImplementationReceipt")
  assert.equal(receiptRoot.additionalProperties, false)
  assert.deepEqual(requiredKeys(receiptRoot), cloneSorted(EXPECTED_RECEIPT_REQUIRED))
  assert.deepEqual(
    propertyKeys(receiptRoot),
    cloneSorted([...EXPECTED_RECEIPT_REQUIRED, "chronology"]),
  )
  assert.equal(receiptRoot.required.includes("chronology"), false)
  assert.equal(receiptRoot.properties.schema_version.const, RECEIPT_SCHEMA_VERSION)
  assert.equal(RECEIPT_SCHEMA_VERSION, "1.0.0")
  assert.equal(receiptRoot.properties.producer.$ref, "#/$defs/Producer")
  assert.equal(receiptSchema.$defs.Producer.properties.name.const, RECEIPT_PRODUCER.name)
  assert.equal(receiptSchema.$defs.Producer.properties.version.const, RECEIPT_PRODUCER.version)
  assert.equal(Object.hasOwn(receiptRoot.properties, "quality_claim"), false)
  assert.equal(Object.hasOwn(receiptRoot.properties, "semantic_equivalence"), false)

  const receiptDefs = receiptSchema.$defs
  const expectedReceiptRequired = {
    Producer: ["name", "version"],
    Spec: ["digest", "id"],
    Prompt: ["body_digest", "path"],
    Contract: ["digest"],
    Subject: ["base", "tree"],
    ReadDependency: ["digest", "path"],
    Criterion: ["evidence_refs", "id", "status"],
    Obligation: ["disposition", "evidence_refs", "id"],
    Exception: ["approved_by", "authority", "kind", "reason"],
  }
  for (const [name, expected] of Object.entries(expectedReceiptRequired)) {
    assert.deepEqual(requiredKeys(receiptDefs[name]), expected, `receipt ${name} required`)
  }
  assert.deepEqual(propertyKeys(receiptDefs.Obligation), [
    "disposition",
    "evidence_refs",
    "id",
    "reason",
  ])
  assert.deepEqual(propertyKeys(receiptDefs.Exception), [
    "approved_by",
    "authority",
    "covers",
    "kind",
    "reason",
    "scope",
  ])
  assert.equal(requiredKeys(receiptDefs.Chronology).length, 0)
  assert.deepEqual(propertyKeys(receiptDefs.Chronology), [
    "red_before_implementation",
    "test_first",
  ])

  // Receipt digest patterns, normalization edges and enum constants.
  assert.equal(receiptDefs.Digest.pattern, "^sha256:[a-f0-9]{64}$")
  assert.equal(receiptDefs.ContractDigest.pattern, "^\\s*[0-9a-fA-F]{64}\\s*$")
  assert.equal(
    receiptDefs.SubjectDigest.pattern,
    "^\\s*[sS][hH][aA]256:[0-9a-fA-F]{64}\\s*$",
  )
  assert.deepEqual(receiptDefs.Spec.properties.digest, { $ref: "#/$defs/Digest" })
  assert.deepEqual(receiptDefs.Prompt.properties.body_digest, { $ref: "#/$defs/Digest" })
  assert.deepEqual(receiptDefs.ReadDependency.properties.digest, { $ref: "#/$defs/Digest" })
  assert.deepEqual(receiptDefs.Contract.properties.digest, {
    $ref: "#/$defs/ContractDigest",
  })
  assert.deepEqual(receiptDefs.Subject.properties.tree, { $ref: "#/$defs/SubjectDigest" })
  assert.deepEqual(receiptDefs.Subject.properties.base.anyOf, [
    { $ref: "#/$defs/SubjectDigest" },
    { type: "null" },
  ])
  assert.ok(receiptDefs.Subject.required.includes("base"))
  assert.ok(receiptDefs.Subject.required.includes("tree"))
  assert.deepEqual(
    cloneSorted(receiptDefs.Criterion.properties.status.enum),
    cloneSorted(CRITERION_STATUSES),
  )
  assert.deepEqual(
    cloneSorted(receiptDefs.Obligation.properties.disposition.enum),
    cloneSorted(OBLIGATION_DISPOSITIONS),
  )
  assert.deepEqual(
    cloneSorted(receiptDefs.Exception.properties.kind.enum),
    cloneSorted(EXCEPTION_KINDS),
  )
  assert.equal(receiptDefs.Exception.properties.authority.const, "human")

  // String/schema bounds, path and coercion boundaries.
  assert.equal(receiptDefs.NonEmptyString.type, "string")
  assert.equal(receiptDefs.NonEmptyString.minLength, 1)
  assert.equal(receiptDefs.TimestampString.type, "string")
  assert.equal(receiptDefs.TimestampString.minLength, 1)
  assert.equal(Object.hasOwn(receiptDefs.TimestampString, "pattern"), false)
  assert.equal(Object.hasOwn(receiptDefs.TimestampString, "format"), false)
  assert.match(receiptDefs.TimestampString.$comment, /Date\.parse/)
  assert.equal(receiptDefs.PathString.type, "string")
  assert.equal(Object.hasOwn(receiptDefs.PathString, "minLength"), false)
  assert.equal(Object.hasOwn(receiptDefs.PathString, "pattern"), false)
  assert.match(receiptDefs.PathString.$comment, /checkRepoPath/)
  assert.equal(receiptRoot.properties.changed_files.minItems, 1)
  assert.deepEqual(receiptRoot.properties.changed_files.items, { $ref: "#/$defs/PathString" })
  for (const node of [
    receiptRoot.properties.read_dependencies,
    receiptRoot.properties.criteria,
    receiptRoot.properties.obligations,
    receiptRoot.properties.exceptions,
    receiptRoot.properties.evidence,
    receiptDefs.Criterion.properties.evidence_refs,
    receiptDefs.Obligation.properties.evidence_refs,
    receiptDefs.Exception.properties.scope,
    receiptDefs.Exception.properties.covers,
  ]) {
    assert.equal(node.type, "array")
    assert.equal(Object.hasOwn(node, "minItems"), false)
  }
  for (const node of [
    receiptDefs.Criterion.properties.evidence_refs.items,
    receiptDefs.Obligation.properties.evidence_refs.items,
    receiptDefs.Exception.properties.scope.items,
    receiptDefs.Exception.properties.covers.items,
  ]) {
    assert.deepEqual(node, { $ref: "#/$defs/NonEmptyString" })
  }
  assert.deepEqual(receiptRoot.properties.evidence.items, {
    $ref: "#/$defs/EmbeddedEvidenceObject",
  })
  assert.equal(receiptDefs.EmbeddedEvidenceObject.type, "object")
  assert.equal(Object.hasOwn(receiptDefs.EmbeddedEvidenceObject, "properties"), false)
  assert.equal(Object.hasOwn(receiptDefs.EmbeddedEvidenceObject, "required"), false)
  assert.match(receiptDefs.EmbeddedEvidenceObject.$comment, /contracts\/evidence\/evidence\.schema\.json/)
  assert.match(receiptDefs.EmbeddedEvidenceObject.$comment, /validateReceipt/)
  assert.equal(receiptRoot.properties.chronology.anyOf.length, 2)
  assert.deepEqual(receiptRoot.properties.chronology.anyOf[0], { $ref: "#/$defs/Chronology" })
  assert.deepEqual(receiptRoot.properties.chronology.anyOf[1], { type: "null" })
  assert.equal(receiptDefs.Chronology.properties.test_first.type, "boolean")
  assert.equal(
    receiptDefs.Chronology.properties.red_before_implementation.type,
    "boolean",
  )
  assert.equal(Object.hasOwn(receiptDefs.Obligation.properties.reason, "type"), false)
  assert.equal(Object.hasOwn(receiptDefs.Obligation.properties.reason, "enum"), false)
  assert.equal(Object.hasOwn(receiptDefs.Obligation.properties.reason, "pattern"), false)
  assert.match(receiptDefs.Obligation.properties.reason.$comment, /String\(\)/)
  assert.match(receiptRoot.$comment, /quality_claim/)
  assert.match(receiptRoot.$comment, /semantic_equivalence/)
  assert.match(receiptRoot.$comment, /malformed-receipt/)

  for (const schema of [contractSchema, receiptSchema]) {
    const serialized = JSON.stringify(schema)
    assert.equal(
      /"(?:format|oneOf|allOf|if|then|else|not|patternProperties|uniqueItems|propertyNames|\$dynamicRef|\$anchor)"/.test(
        serialized,
      ),
      false,
    )
    for (const match of serialized.matchAll(/"\$ref":"([^"]+)"/g)) {
      assert.ok(match[1].startsWith("#/"), `external $ref ${match[1]}`)
    }
  }
})

// --- frozen fixtures and prompt hashes ------------------------------------

test("frozen contract/receipt/review fixtures, E3 corpus, locked tests and prompt artifacts remain byte-identical", () => {
  for (const [relativePath, expected] of Object.entries(FROZEN_HASHES)) {
    assert.equal(sha256File(relativePath), expected, relativePath)
  }
  const fixtureFiles = readdirSync(REVIEW_FIXTURES)
    .filter((name) => name.endsWith(".json"))
    .map((name) => `contracts/review/fixtures/${name}`)
    .sort()
  assert.deepEqual(
    fixtureFiles,
    Object.keys(FROZEN_REVIEW_FIXTURE_HASHES).map((name) => `contracts/review/fixtures/${name}`).sort(),
  )
  for (const relativePath of fixtureFiles) {
    assert.equal(
      sha256File(relativePath),
      FROZEN_REVIEW_FIXTURE_HASHES[relativePath.split("/").pop()],
      relativePath,
    )
  }
  const e3Files = listFilesRecursively("contracts/review/e3")
  assert.equal(e3Files.length, 22)
  assert.deepEqual(e3Files, Object.keys(FROZEN_E3_HASHES).sort())
  for (const relativePath of e3Files) {
    assert.equal(sha256File(relativePath), FROZEN_E3_HASHES[relativePath], relativePath)
  }
  for (const [relativePath, expected] of Object.entries(FROZEN_REVIEW_TEST_HASHES)) {
    assert.equal(sha256File(relativePath), expected, relativePath)
  }
  assert.equal(sha256File("scripts/lib/implementation-contract-typed.test.mjs").length, 64)
  const promptFiles = listFilesRecursively("docs/prompts")
  assert.equal(promptFiles.length, PROMPT_CORPUS_COUNT)
  const aggregate = promptFiles
    .map((relativePath) => `${relativePath} ${sha256File(relativePath)}\n`)
    .join("")
  assert.equal(sha256Text(aggregate), PROMPT_CORPUS_DIGEST)
  assert.equal(sha256File(PROMPT_ACTIVE_PATH), PROMPT_ACTIVE_HASH)
})

// --- frozen contract fixture parity ---------------------------------------

test("all 17 frozen contract fixture projections are schema-valid with matching runtime results and codes", () => {
  const fixture = readJson("scripts/lib/fixtures/implementation-contracts.json")
  const parity = readJson("scripts/lib/fixtures/implementation-schema-parity.json")
  assert.equal(fixture.schema_version, "1.0.0")
  assert.equal(fixture.cases.length, 17)
  assert.equal(parity.schema, "implementation-schema-parity")
  assert.equal(parity.schema_version, "1.0.0")
  assert.equal(parity.version, 1)
  assert.deepEqual(parity.contracts, {
    contract: CONTRACT_SCHEMA_PATH,
    receipt: RECEIPT_SCHEMA_PATH,
  })
  assert.equal(parity.frozen_contract_fixtures.length, 17)
  const records = new Map(parity.frozen_contract_fixtures.map((item) => [item.name, item]))
  assert.equal(records.size, 17)
  let runtimeValid = 0
  for (const item of fixture.cases) {
    const record = records.get(item.name)
    assert.ok(record, `missing frozen contract parity record ${item.name}`)
    const result = projectImplementationContract({
      specText: item.specText,
      specPath: "docs/specs/SPEC-9100-demo.md",
      promptText: item.promptText,
      promptPath: "docs/prompts/SPEC-9100-demo.prompt.md",
      snapshot: item.snapshot,
      exceptions: item.exceptions,
    })
    const errors = schemaErrors(contractSchema, result.contract)
    assert.deepEqual(errors, [], `${item.name}: ${errors.join("; ")}`)
    const codes = findingCodes(result)
    assert.equal(record.schema_valid, true, item.name)
    assert.equal(record.runtime_valid, item.expected.ok, item.name)
    assert.equal(record.runtime_valid, result.ok, item.name)
    assert.deepEqual(record.expected_codes, item.expected.codes, item.name)
    assert.deepEqual(record.runtime_codes, codes, item.name)
    for (const code of item.expected.codes) {
      assert.ok(codes.includes(code), `${item.name}: expected code ${code}, got ${codes.join(",")}`)
    }
    if (result.ok) runtimeValid += 1
  }
  assert.equal(runtimeValid, 4)
})

// --- frozen receipt fixture parity ----------------------------------------

test("all 56 frozen receipt fixture cases match recorded schema/runtime classifications, codes and boundaries", () => {
  const fixture = readJson("scripts/lib/fixtures/implementation-receipts.json")
  const parity = readJson("scripts/lib/fixtures/implementation-schema-parity.json")
  assert.equal(fixture.schema_version, "1.0.0")
  assert.equal(fixture.cases.length, 56)
  assert.equal(parity.frozen_receipt_fixtures.length, 56)
  const records = new Map(parity.frozen_receipt_fixtures.map((item) => [item.name, item]))
  assert.equal(records.size, 56)
  const classifications = {}
  const boundaries = {}
  const semanticNames = new Set()
  for (const item of fixture.cases) {
    const record = records.get(item.name)
    assert.ok(record, `missing frozen receipt parity record ${item.name}`)
    const payload = clone(item.input)
    const errors = schemaErrors(receiptSchema, payload.receipt)
    const schemaOk = errors.length === 0
    const result = projectImplementationReceipt(clone(item.input))
    const runtimeOk = result.ok
    const codes = findingCodes(result)
    assert.equal(record.schema_valid, schemaOk, `${item.name}: ${errors.slice(0, 3).join("; ")}`)
    assert.equal(record.runtime_valid, runtimeOk, item.name)
    assert.equal(item.expected.ok, runtimeOk, item.name)
    assert.deepEqual(record.expected_codes, item.expected.codes, item.name)
    assert.deepEqual(record.runtime_codes, codes, item.name)
    for (const code of item.expected.codes) {
      assert.ok(codes.includes(code), `${item.name}: expected code ${code}, got ${codes.join(",")}`)
    }
    const classification = schemaOk
      ? runtimeOk
        ? "schema-valid/runtime-valid"
        : "schema-valid/runtime-invalid"
      : runtimeOk
        ? "schema-invalid/runtime-valid"
        : "both-invalid"
    assert.equal(record.classification, classification, item.name)
    assert.ok(
      ["schema-valid/runtime-valid", "schema-valid/runtime-invalid", "both-invalid"].includes(
        classification,
      ),
      `${item.name}: ${classification}`,
    )
    const boundary =
      classification === "schema-valid/runtime-invalid"
        ? ["path-escape", "directory-or-glob-scope"].includes(item.name)
          ? "path"
          : "semantic"
        : "structural"
    assert.equal(record.boundary, boundary, item.name)
    if (classification === "schema-valid/runtime-invalid") {
      assert.ok(codes.length > 0, `${item.name}: runtime codes must be recorded`)
    }
    if (boundary === "semantic") semanticNames.add(item.name)
    classifications[classification] = (classifications[classification] ?? 0) + 1
    boundaries[boundary] = (boundaries[boundary] ?? 0) + 1
  }
  assert.deepEqual(classifications, {
    "schema-valid/runtime-valid": 8,
    "schema-valid/runtime-invalid": 44,
    "both-invalid": 4,
  })
  assert.deepEqual(boundaries, { structural: 12, semantic: 42, path: 2 })
  for (const name of [
    "malformed-receipt-not-object",
    "missing-contract",
    "missing-subject",
    "unauthorized-exception",
  ]) {
    const record = records.get(name)
    assert.equal(record.classification, "both-invalid", name)
    assert.equal(record.schema_valid, false, name)
    assert.equal(record.runtime_valid, false, name)
    assert.equal(record.boundary, "structural", name)
  }
  for (const name of ["path-escape", "directory-or-glob-scope"]) {
    const record = records.get(name)
    assert.equal(record.classification, "schema-valid/runtime-invalid", name)
    assert.equal(record.schema_valid, true, name)
    assert.equal(record.runtime_valid, false, name)
    assert.equal(record.boundary, "path", name)
    assert.ok(record.runtime_codes.includes(name), `${name}: runtime code`)
  }
  for (const name of [
    "documentation-only-scope",
    "stale-spec",
    "stale-prompt",
    "contract-mismatch",
    "stale-subject",
    "out-of-scope-change",
    "mismatched-changes",
    "missing-read-dependency",
    "stale-read-dependency",
    "unverified-read-dependency",
    "missing-test-evidence",
    "no-tests",
    "collection-error",
    "test-timeout",
    "invalid-run",
    "unknown-test-outcome",
    "self-asserted-success",
    "unresolved-evidence",
    "mismatched-chronology",
    "unverified-chronology",
    "unauthorized-waiver",
    "characterization-test-missing",
    "criterion-failed",
    "obligation-violated",
    "obligation-unknown",
    "missing-obligation-disposition",
    "unknown-obligation",
    "untrusted-evidence",
    "invalid-evidence",
    "stale-evidence",
    "gate-denied",
    "gate-incomplete",
    "requires-approval",
    "unrelated-green-run",
    "missing-eligibility",
    "invalid-eligibility-shape",
    "unresolved-eligibility-ref",
    "unbound-run",
    "stale-run-binding",
    "oracle-mismatch-run",
  ]) {
    assert.ok(semanticNames.has(name), `semantic boundary coverage missing ${name}`)
  }
})

// --- focused differential cases -------------------------------------------

test("focused contract and receipt parity cases match recorded classifications and boundaries", () => {
  const parity = readJson("scripts/lib/fixtures/implementation-schema-parity.json")
  assert.deepEqual(parity.summary, {
    frozen_contract_cases: 17,
    frozen_receipt_cases: 56,
    focused_cases: 61,
    receipt_classifications: {
      "schema-valid/runtime-valid": 8,
      "schema-valid/runtime-invalid": 44,
      "both-invalid": 4,
    },
    receipt_boundaries: { structural: 12, semantic: 42, path: 2 },
    focused_classifications: {
      "schema-valid": 3,
      "schema-invalid": 24,
      "both-invalid": 19,
      "schema-valid/runtime-invalid": 9,
      "schema-valid/runtime-valid": 4,
      "schema-invalid/runtime-valid": 2,
    },
  })
  const receiptFixture = readJson("scripts/lib/fixtures/implementation-receipts.json")
  const frozenReceipts = new Map(receiptFixture.cases.map((item) => [item.name, item]))
  const baseContext = clone(frozenReceipts.get("valid-red-green").input.context)
  const byId = new Map()
  const counts = {}
  const boundaryCounts = {}
  let contractCases = 0
  let receiptCases = 0
  let coercionCases = 0
  for (const item of parity.cases) {
    assert.equal(typeof item.id, "string")
    assert.equal(byId.has(item.id), false, `duplicate focused parity case ${item.id}`)
    byId.set(item.id, item)
    counts[item.classification] = (counts[item.classification] ?? 0) + 1
    boundaryCounts[item.boundary] = (boundaryCounts[item.boundary] ?? 0) + 1
    if (item.artifact === "contract") {
      assert.equal(item.boundary, "structural", item.id)
      const errors = schemaErrors(contractSchema, item.payload)
      const schemaOk = errors.length === 0
      assert.equal(schemaOk, item.schema_valid, `${item.id}: ${errors.slice(0, 3).join("; ")}`)
      assert.equal(item.classification, schemaOk ? "schema-valid" : "schema-invalid", item.id)
      assert.equal(Object.hasOwn(item, "runtime_valid"), false, item.id)
      contractCases += 1
      continue
    }
    assert.equal(item.artifact, "receipt", item.id)
    const receipt = item.input.receipt
    const context =
      item.input.context ??
      (item.input.context_case
        ? clone(frozenReceipts.get(item.input.context_case).input.context)
        : clone(baseContext))
    assert.ok(context, `${item.id}: missing context`)
    const errors = schemaErrors(receiptSchema, receipt)
    const schemaOk = errors.length === 0
    const result = projectImplementationReceipt(clone({ receipt, context }))
    const runtimeOk = result.ok
    const codes = findingCodes(result)
    assert.equal(schemaOk, item.schema_valid, `${item.id}: ${errors.slice(0, 3).join("; ")}`)
    assert.equal(runtimeOk, item.runtime_valid, `${item.id}: runtime`)
    assert.deepEqual(codes, item.runtime_codes, item.id)
    const classification = schemaOk
      ? runtimeOk
        ? "schema-valid/runtime-valid"
        : "schema-valid/runtime-invalid"
      : runtimeOk
        ? "schema-invalid/runtime-valid"
        : "both-invalid"
    assert.equal(item.classification, classification, item.id)
    if (!schemaOk && runtimeOk) {
      assert.equal(item.boundary, "coercion-limit", item.id)
      coercionCases += 1
    }
    if (schemaOk && !runtimeOk) {
      assert.ok(["semantic", "path"].includes(item.boundary), item.id)
      assert.ok(codes.length > 0, item.id)
    }
    if (!schemaOk && !runtimeOk) {
      assert.ok(["structural", "normalization"].includes(item.boundary), item.id)
    }
    if (schemaOk && runtimeOk) {
      assert.ok(["structural", "normalization"].includes(item.boundary), item.id)
    }
    receiptCases += 1
  }
  assert.equal(parity.cases.length, 61)
  assert.equal(contractCases, 27)
  assert.equal(receiptCases, 34)
  assert.equal(coercionCases, 2)
  assert.deepEqual(counts, {
    "schema-valid": 3,
    "schema-invalid": 24,
    "both-invalid": 19,
    "schema-valid/runtime-invalid": 9,
    "schema-valid/runtime-valid": 4,
    "schema-invalid/runtime-valid": 2,
  })
  assert.ok(boundaryCounts.structural > 0)
  assert.ok(boundaryCounts.semantic > 0)
  assert.ok(boundaryCounts.path > 0)
  assert.ok(boundaryCounts.normalization > 0)
  assert.ok(boundaryCounts["coercion-limit"] > 0)

  const requiredIds = [
    "contract-null-spec-id-and-empty-raw-strings",
    "contract-empty-arrays",
    "contract-raw-path-and-origin-boundaries",
    "contract-unknown-root-field",
    "contract-missing-required-field",
    "contract-wrong-schema-version",
    "contract-wrong-producer-name",
    "contract-wrong-producer-version",
    "contract-invalid-spec-digest-pattern",
    "contract-invalid-prompt-digest-pattern",
    "contract-invalid-criterion-digest-pattern",
    "contract-invalid-contract-sha-pattern",
    "contract-invalid-obligation-modality",
    "contract-invalid-exception-kind",
    "contract-invalid-exception-authority",
    "contract-invalid-item-section-not-reasons",
    "contract-invalid-item-path-missing-direction",
    "contract-invalid-item-constraint-classification",
    "contract-invalid-item-mixed-discrimination",
    "contract-invalid-item-unknown-key",
    "contract-invalid-item-line-zero",
    "contract-invalid-spec-id-type",
    "contract-invalid-obligation-source-line-zero",
    "contract-invalid-semantic-equivalence",
    "contract-invalid-reasons-sections-not-array",
    "contract-invalid-obligation-unknown-source-field",
    "contract-invalid-items-not-array",
    "receipt-non-object",
    "receipt-unknown-root-field",
    "receipt-missing-required-root-field",
    "receipt-wrong-schema-version",
    "receipt-wrong-producer-name",
    "receipt-wrong-producer-version",
    "receipt-missing-spec-id",
    "receipt-missing-subject-base",
    "receipt-empty-changed-files",
    "receipt-invalid-exception-kind",
    "receipt-invalid-exception-authority",
    "receipt-invalid-criteria-status-enum",
    "receipt-invalid-obligation-disposition-enum",
    "receipt-invalid-chronology-boolean",
    "receipt-non-object-evidence-entry",
    "receipt-invalid-spec-digest-uppercase",
    "receipt-invalid-subject-tree-bare-hex",
    "receipt-invalid-subject-base-bare-hex",
    "receipt-invalid-sha256-prefixed-contract-digest",
    "receipt-unparseable-created-at",
    "receipt-whitespace-id",
    "receipt-duplicate-normalized-changed-files",
    "receipt-contract-binding-mismatch",
    "receipt-subject-binding-mismatch",
    "receipt-read-dependency-binding-mismatch",
    "receipt-out-of-scope-change",
    "receipt-evidence-invalid-structure",
    "receipt-empty-changed-file-path",
    "receipt-normalized-uppercase-subject-and-contract",
    "receipt-normalized-whitespace-subject-and-contract",
    "receipt-empty-arrays-minimal-valid",
    "receipt-empty-refs-scope-covers-valid",
    "receipt-coercion-contract-digest-array",
    "receipt-coercion-changed-file-number",
  ]
  assert.equal(requiredIds.length, parity.cases.length)
  for (const id of requiredIds) assert.ok(byId.has(id), `missing focused case ${id}`)

  const emptyArrays = byId.get("receipt-empty-arrays-minimal-valid")
  assert.equal(emptyArrays.schema_valid, true)
  assert.equal(emptyArrays.runtime_valid, true)
  for (const key of ["read_dependencies", "criteria", "obligations", "exceptions", "evidence"]) {
    assert.deepEqual(emptyArrays.input.receipt[key], [], `empty array ${key}`)
  }
  const emptyRefs = byId.get("receipt-empty-refs-scope-covers-valid")
  assert.equal(emptyRefs.schema_valid, true)
  assert.equal(emptyRefs.runtime_valid, true)
  assert.deepEqual(emptyRefs.input.receipt.criteria[0].evidence_refs, [])
  assert.deepEqual(emptyRefs.input.receipt.obligations[0].evidence_refs, [])
  assert.deepEqual(emptyRefs.input.receipt.exceptions[0].scope, [])
  assert.deepEqual(emptyRefs.input.receipt.exceptions[1].scope, [])
  assert.deepEqual(emptyRefs.input.receipt.exceptions[1].covers, [])
  assert.deepEqual(emptyRefs.input.receipt.read_dependencies, [])
  assert.deepEqual(emptyRefs.input.receipt.evidence, [])

  for (const id of [
    "receipt-normalized-uppercase-subject-and-contract",
    "receipt-normalized-whitespace-subject-and-contract",
  ]) {
    const item = byId.get(id)
    assert.equal(item.schema_valid, true, id)
    assert.equal(item.runtime_valid, true, id)
    assert.equal(item.boundary, "normalization", id)
  }
  for (const id of [
    "receipt-invalid-subject-tree-bare-hex",
    "receipt-invalid-subject-base-bare-hex",
    "receipt-invalid-sha256-prefixed-contract-digest",
  ]) {
    const item = byId.get(id)
    assert.equal(item.schema_valid, false, id)
    assert.equal(item.runtime_valid, false, id)
    assert.equal(item.boundary, "normalization", id)
  }
  for (const id of [
    "receipt-coercion-contract-digest-array",
    "receipt-coercion-changed-file-number",
  ]) {
    const item = byId.get(id)
    assert.equal(item.schema_valid, false, id)
    assert.equal(item.runtime_valid, true, id)
    assert.equal(item.boundary, "coercion-limit", id)
    assert.ok(schemaErrors(receiptSchema, item.input.receipt).length > 0, id)
  }
})

// --- non-vacuous mutation control and fail-closed reader ------------------

test("deliberate schema mutations fail schema and runtime so the reader is non-vacuous", () => {
  const contractFixture = readJson("scripts/lib/fixtures/implementation-contracts.json")
  const validContractItem = contractFixture.cases.find((item) => item.name === "valid")
  const projected = projectImplementationContract({
    specText: validContractItem.specText,
    specPath: "docs/specs/SPEC-9100-demo.md",
    promptText: validContractItem.promptText,
    promptPath: "docs/prompts/SPEC-9100-demo.prompt.md",
    snapshot: validContractItem.snapshot,
    exceptions: validContractItem.exceptions,
  })
  assert.deepEqual(schemaErrors(contractSchema, projected.contract), [])
  const mutatedContract = clone(projected.contract)
  delete mutatedContract.contract_sha
  assert.ok(schemaErrors(contractSchema, mutatedContract).length > 0)
  const weakenedContractSchema = clone(contractSchema)
  weakenedContractSchema.$defs.ImplementationContract.required =
    weakenedContractSchema.$defs.ImplementationContract.required.filter(
      (key) => key !== "contract_sha",
    )
  assert.deepEqual(schemaErrors(weakenedContractSchema, mutatedContract), [])

  const receiptFixture = readJson("scripts/lib/fixtures/implementation-receipts.json")
  const validReceiptItem = receiptFixture.cases.find((item) => item.name === "valid-red-green")
  const input = clone(validReceiptItem.input)
  assert.deepEqual(schemaErrors(receiptSchema, input.receipt), [])
  assert.equal(projectImplementationReceipt(clone(input)).ok, true)
  const mutatedReceipt = clone(input.receipt)
  delete mutatedReceipt.id
  assert.ok(schemaErrors(receiptSchema, mutatedReceipt).length > 0)
  const runtimeResult = projectImplementationReceipt(clone({ ...input, receipt: mutatedReceipt }))
  assert.equal(runtimeResult.ok, false)
  assert.ok(findingCodes(runtimeResult).includes("malformed-receipt"))
  const weakenedReceiptSchema = clone(receiptSchema)
  weakenedReceiptSchema.$defs.ImplementationReceipt.required =
    weakenedReceiptSchema.$defs.ImplementationReceipt.required.filter((key) => key !== "id")
  assert.deepEqual(schemaErrors(weakenedReceiptSchema, mutatedReceipt), [])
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
  assert.throws(
    () => schemaErrors({ type: "object", patternProperties: {} }, {}),
    /unsupported JSON Schema keyword patternProperties/,
  )
})

// --- dependency and import immutability -----------------------------------

test("no schema dependency is added: package map and schema/owner imports are unchanged", () => {
  const pkg = readJson("package.json")
  assert.deepEqual(pkg.dependencies, EXPECTED_DEPENDENCIES)
  assert.deepEqual(pkg.devDependencies, EXPECTED_DEV_DEPENDENCIES)
  const testSource = readFileSync(join(HERE, "implementation-schema-parity.test.mjs"), "utf8")
  assert.doesNotMatch(
    testSource,
    /(?:from|require\()\s*["'][^"']*(?:ajv|json-schema|jsonschema|@hyperjump)[^"']*["']/i,
  )
  const ownerSource = readFileSync(
    join(REPO, "src/capabilities/evidence/implementation-contract.ts"),
    "utf8",
  )
  const ownerImports = [
    ...new Set([...ownerSource.matchAll(/\bfrom\s+["']([^"']+)["']/g)].map((match) => match[1])),
  ].sort()
  assert.deepEqual(ownerImports, [
    "../../kernel/contracts/markdown.ts",
    "../spec/contract.ts",
    "./contract.ts",
    "node:crypto",
  ])
  for (const schema of [contractSchema, receiptSchema]) {
    const serialized = JSON.stringify(schema)
    assert.equal(/"(?:format|oneOf|allOf|if|then|else|not|patternProperties|uniqueItems|propertyNames|\$dynamicRef|\$anchor)"/.test(serialized), false)
    for (const match of serialized.matchAll(/"\$ref":"([^"]+)"/g)) {
      assert.ok(match[1].startsWith("#/"), `external $ref ${match[1]}`)
    }
  }
})
