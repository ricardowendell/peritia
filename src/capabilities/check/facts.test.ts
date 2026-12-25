// facts.test.ts — model-free node:test suite for the pure SPEC-0244 bounded
// check observation/execution facts helper. It imports only pure TypeScript
// modules and node:test/assert; it touches no filesystem, subprocess, `.mjs`
// module, network, clock, randomness or model.

import { test } from "node:test"
import assert from "node:assert/strict"
import {
  DEFAULT_ACCEPTED_EXIT_CODES,
  DEFAULT_ORACLE,
  ENVIRONMENT_MODES,
  ISOLATED_WORKSPACE_AVAILABILITY,
  ISOLATION_POLICIES,
  NOT_EXECUTED_REASONS,
  ORACLE_KINDS,
  PREDICATE_OUTCOMES,
  S2_REUSE_REJECTION_REASONS,
  UNDECLARED_INPUT_IDENTITY,
  artifactReference,
  createExecutionFact,
  environmentIdentity,
  evaluateExitOracle,
  formatOracleAssertions,
  inputIdentity,
  normalizeOracle,
  receiptCompatibility,
  receiptIdentityInputs,
  toolIdentity,
} from "./facts.ts"
import type {
  EnvironmentIdentity,
  ExecutionFact,
  InputIdentity,
  OracleDeclaration,
  ReceiptIdentityInput,
  ToolIdentity,
} from "./facts.ts"
import { EVIDENCE_BASES, OUTCOMES } from "../evidence/contract.ts"
import { canonicalJsonDigestOf, exactBytesDigestOf } from "../evidence/bundle.ts"

const DIGEST_RE = /^sha256:[a-f0-9]{64}$/

function invoke(fn: (...args: never[]) => unknown, ...args: unknown[]): unknown {
  return Reflect.apply(fn, undefined, args)
}

function declaredInput(entries: Array<{ path: string; digest: string; bytes: number }>): InputIdentity {
  return inputIdentity(entries)
}

const ENVIRONMENT: EnvironmentIdentity = environmentIdentity("allowlist", [
  ["ALPHA", "one"],
  ["BETA", "two"],
])
const TOOL: ToolIdentity = toolIdentity("node", "/usr/bin/node")
const DEPENDENCY: InputIdentity = declaredInput([
  { path: "package.json", digest: `sha256:${"1".repeat(64)}`, bytes: 42 },
])
const INPUTS: InputIdentity = declaredInput([
  { path: "src/a.js", digest: `sha256:${"2".repeat(64)}`, bytes: 12 },
])
const ORACLE: OracleDeclaration = normalizeOracle({
  kind: "exit_codes",
  accepted_exit_codes: [0, 3],
})

test("exported constants are frozen, exact and reuse the unchanged contract outcomes", () => {
  assert.equal(PREDICATE_OUTCOMES, OUTCOMES)
  assert.deepEqual([...PREDICATE_OUTCOMES], ["pass", "fail", "unknown", "error", "not_applicable"])
  assert.deepEqual([...EVIDENCE_BASES], ["execution", "replay", "derived_grading"])
  assert.equal(Object.isFrozen(OUTCOMES), true)
  assert.deepEqual([...ORACLE_KINDS], ["exit_codes"])
  assert.deepEqual([...DEFAULT_ACCEPTED_EXIT_CODES], [0])
  assert.deepEqual([...DEFAULT_ORACLE.accepted_exit_codes], [0])
  assert.equal(DEFAULT_ORACLE.kind, "exit_codes")
  assert.deepEqual([...ISOLATION_POLICIES], ["none", "required"])
  assert.deepEqual([...ENVIRONMENT_MODES], ["inherit", "allowlist"])
  assert.equal(ISOLATED_WORKSPACE_AVAILABILITY, "unavailable")
  assert.deepEqual([...NOT_EXECUTED_REASONS], [
    "approval_required_not_granted",
    "isolation_unavailable",
    "descriptor_input_missing",
    "descriptor_input_unreadable",
    "descriptor_input_unverified",
  ])
  assert.deepEqual([...S2_REUSE_REJECTION_REASONS], [
    "evidence_basis_not_accepted",
    "receipt_identity_mismatch",
    "reuse_blocked_identity_unknown",
  ])
  for (const constant of [
    ORACLE_KINDS,
    DEFAULT_ACCEPTED_EXIT_CODES,
    DEFAULT_ORACLE,
    DEFAULT_ORACLE.accepted_exit_codes,
    ISOLATION_POLICIES,
    ENVIRONMENT_MODES,
    NOT_EXECUTED_REASONS,
    S2_REUSE_REJECTION_REASONS,
    UNDECLARED_INPUT_IDENTITY,
    UNDECLARED_INPUT_IDENTITY.entries,
  ]) {
    assert.equal(Object.isFrozen(constant), true)
  }
  assert.deepEqual(UNDECLARED_INPUT_IDENTITY, { declared: false, entries: [], digest: null })
})

test("normalizeOracle enforces the closed shape, code range, uniqueness and determinism", () => {
  assert.equal(normalizeOracle(), DEFAULT_ORACLE)
  const normalized = normalizeOracle({ kind: "exit_codes", accepted_exit_codes: [5, 0, 2] })
  assert.deepEqual([...normalized.accepted_exit_codes], [0, 2, 5])
  assert.equal(Object.isFrozen(normalized), true)
  assert.equal(Object.isFrozen(normalized.accepted_exit_codes), true)
  assert.deepEqual(
    normalizeOracle({ kind: "exit_codes", accepted_exit_codes: [0, 2, 5] }),
    normalized,
  )
  const invalidInputs: unknown[] = [
    null,
    "exit_codes",
    [],
    {},
    { kind: "exit_codes" },
    { accepted_exit_codes: [0] },
    { kind: "exit_codes", accepted_exit_codes: [0], extra: true },
    { kind: "exit_codes", accepted_exit_codes: [0], kind_extra: 1 },
    { kind: "signal", accepted_exit_codes: [0] },
    { kind: "exit_codes", accepted_exit_codes: [] },
    { kind: "exit_codes", accepted_exit_codes: "0" },
    { kind: "exit_codes", accepted_exit_codes: [0, 0] },
    { kind: "exit_codes", accepted_exit_codes: [-1] },
    { kind: "exit_codes", accepted_exit_codes: [256] },
    { kind: "exit_codes", accepted_exit_codes: [1.5] },
    { kind: "exit_codes", accepted_exit_codes: ["0"] },
  ]
  for (const invalid of invalidInputs) {
    assert.throws(() => normalizeOracle(invalid), /oracle/, JSON.stringify(invalid))
  }
})

test("formatOracleAssertions formats default and normalized custom exit-code oracles", () => {
  assert.equal(formatOracleAssertions(DEFAULT_ORACLE), "exit==0")
  assert.equal(formatOracleAssertions(normalizeOracle({ kind: "exit_codes", accepted_exit_codes: [0] })), "exit==0")
  assert.equal(formatOracleAssertions(ORACLE), "exit in [0,3]")
  assert.equal(
    formatOracleAssertions(normalizeOracle({ kind: "exit_codes", accepted_exit_codes: [9] })),
    "exit in [9]",
  )
})

test("evaluateExitOracle keeps all five outcomes separate and applies only pass/fail exits", () => {
  for (const outcome of ["error", "unknown", "not_applicable"] as const) {
    const input = { outcome, message: "kept", exit: 7 }
    const evaluated = evaluateExitOracle(input, DEFAULT_ORACLE)
    assert.deepEqual(evaluated, input)
    assert.notEqual(evaluated, input)
    assert.equal(evaluated.outcome, outcome)
  }
  assert.deepEqual(
    evaluateExitOracle({ outcome: "pass", message: "old", exit: 0 }, DEFAULT_ORACLE),
    { outcome: "pass", message: "exit 0", exit: 0 },
  )
  assert.deepEqual(
    evaluateExitOracle({ outcome: "pass", message: "old", exit: 7 }, DEFAULT_ORACLE),
    { outcome: "fail", message: "exit 7", exit: 7 },
  )
  assert.deepEqual(
    evaluateExitOracle({ outcome: "fail", message: "old", exit: 3 }, ORACLE),
    { outcome: "pass", message: "exit 3", exit: 3 },
  )
  assert.deepEqual(
    evaluateExitOracle({ outcome: "fail", message: "old", exit: 5 }, ORACLE),
    { outcome: "fail", message: "exit 5", exit: 5 },
  )
  assert.deepEqual(
    evaluateExitOracle({ outcome: "pass", message: "old", exit: null }, ORACLE),
    { outcome: "error", message: "exit status unavailable", exit: null },
  )
  assert.deepEqual(
    evaluateExitOracle({ outcome: "fail", message: "old", exit: 1.5 }, ORACLE),
    { outcome: "error", message: "exit status unavailable", exit: null },
  )
})

test("environmentIdentity is order-independent, hashes values and never exposes them", () => {
  const first = environmentIdentity("allowlist", [
    ["BETA", "two"],
    ["ALPHA", "one"],
  ])
  const second = environmentIdentity("allowlist", [
    ["ALPHA", "one"],
    ["BETA", "two"],
  ])
  assert.deepEqual(first, second)
  assert.equal(first.mode, "allowlist")
  assert.equal(first.count, 2)
  assert.match(first.digest, DIGEST_RE)
  assert.deepEqual(Object.keys(first).sort(), ["count", "digest", "mode"])
  assert.equal(JSON.stringify(first).includes("one"), false)
  assert.equal(JSON.stringify(first).includes("two"), false)
  assert.equal(Object.isFrozen(first), true)
  assert.equal(
    first.digest,
    canonicalJsonDigestOf({
      domain: "check-environment",
      mode: "allowlist",
      variables: [
        ["ALPHA", "one"],
        ["BETA", "two"],
      ],
    }),
  )
  const inherited = environmentIdentity("inherit", [
    ["ALPHA", "one"],
    ["BETA", "two"],
  ])
  assert.notEqual(inherited.digest, first.digest)
  assert.notEqual(
    first.digest,
    environmentIdentity("allowlist", [
      ["ALPHA", "changed"],
      ["BETA", "two"],
    ]).digest,
  )
  assert.equal(environmentIdentity("allowlist", []).count, 0)
  assert.throws(() => invoke(environmentIdentity, "bogus", []), /environment/)
  assert.throws(() => invoke(environmentIdentity, "inherit", [["A", 1]]), /environment/)
  assert.throws(() => invoke(environmentIdentity, "inherit", [["", "x"]]), /environment/)
  assert.throws(
    () => invoke(environmentIdentity, "inherit", [["A", "x"], ["A", "y"]]),
    /environment/,
  )
})

test("toolIdentity records observed path or explicit unresolved null identity", () => {
  const resolved = toolIdentity("node", "/usr/bin/node")
  assert.deepEqual(resolved, {
    command: "node",
    resolved_path: "/usr/bin/node",
    digest: canonicalJsonDigestOf({
      domain: "check-tool",
      command: "node",
      resolved_path: "/usr/bin/node",
    }),
  })
  assert.match(resolved.digest, DIGEST_RE)
  assert.equal(Object.isFrozen(resolved), true)
  const unresolved = toolIdentity("node", null)
  assert.equal(unresolved.resolved_path, null)
  assert.match(unresolved.digest, DIGEST_RE)
  assert.notEqual(unresolved.digest, resolved.digest)
  assert.deepEqual(toolIdentity("node", null), unresolved)
  assert.throws(() => invoke(toolIdentity, "", null), /tool/)
  assert.throws(() => invoke(toolIdentity, "node", ""), /tool/)
})

test("inputIdentity sorts entries, computes a deterministic digest and distinguishes undeclared", () => {
  const entries = [
    { path: "src/z.js", digest: `sha256:${"a".repeat(64)}`, bytes: 2 },
    { path: "src/a.js", digest: `sha256:${"b".repeat(64)}`, bytes: 1 },
  ]
  const observed = inputIdentity(entries)
  const reordered = inputIdentity([...entries].reverse())
  assert.deepEqual(observed, reordered)
  assert.equal(observed.declared, true)
  assert.deepEqual(observed.entries.map((entry) => entry.path), ["src/a.js", "src/z.js"])
  assert.match(observed.digest ?? "", DIGEST_RE)
  assert.equal(Object.isFrozen(observed), true)
  assert.equal(Object.isFrozen(observed.entries), true)
  assert.equal(Object.isFrozen(observed.entries[0]), true)
  assert.equal(
    observed.digest,
    canonicalJsonDigestOf({ domain: "check-inputs", entries: observed.entries }),
  )
  const empty = inputIdentity([])
  assert.equal(empty.declared, true)
  assert.deepEqual(empty.entries, [])
  assert.match(empty.digest ?? "", DIGEST_RE)
  assert.notEqual(empty.digest, UNDECLARED_INPUT_IDENTITY.digest)
  assert.equal(UNDECLARED_INPUT_IDENTITY.declared, false)
  assert.throws(
    () => invoke(inputIdentity, [{ path: "/abs", digest: `sha256:${"a".repeat(64)}`, bytes: 0 }]),
    /input/,
  )
  assert.throws(
    () => invoke(inputIdentity, [{ path: "..", digest: `sha256:${"a".repeat(64)}`, bytes: 0 }]),
    /input/,
  )
  assert.throws(
    () => invoke(inputIdentity, [{ path: "a.js", digest: "sha256:nope", bytes: 0 }]),
    /input/,
  )
  assert.throws(
    () => invoke(inputIdentity, [{ path: "a.js", digest: `sha256:${"a".repeat(64)}`, bytes: -1 }]),
    /input/,
  )
  assert.throws(
    () =>
      invoke(inputIdentity, [
        { path: "a.js", digest: `sha256:${"a".repeat(64)}`, bytes: 0 },
        { path: "a.js", digest: `sha256:${"b".repeat(64)}`, bytes: 0 },
      ]),
    /input/,
  )
})

test("artifactReference binds exact UTF-8 bytes and digest without storing content", () => {
  const content = "héllo\n"
  const ref = artifactReference("stdout:lint", content)
  assert.deepEqual(ref, {
    ref: "stdout:lint",
    digest: exactBytesDigestOf(content),
    bytes: Buffer.byteLength(content, "utf8"),
  })
  assert.equal(ref.bytes, 7)
  assert.equal(Object.isFrozen(ref), true)
  assert.equal(JSON.stringify(ref).includes(content), false)
  assert.equal(artifactReference("empty", "").bytes, 0)
  assert.match(artifactReference("empty", "").digest, DIGEST_RE)
  assert.throws(() => invoke(artifactReference, "", "x"), /artifact/)
})

test("receiptIdentityInputs emits frozen ordered refs and includes declared inputs only", () => {
  const refs = receiptIdentityInputs({
    check_id: "lint",
    oracle: ORACLE,
    environment: ENVIRONMENT,
    tool: TOOL,
    dependency: DEPENDENCY,
    inputs: INPUTS,
  })
  assert.deepEqual(refs.map((entry) => entry.ref), [
    "oracle:lint",
    "isolation:lint",
    "tool:lint",
    "environment:lint",
    "dependency:lint",
    "inputs:lint",
  ])
  assert.equal(
    refs[0]?.digest,
    canonicalJsonDigestOf({ domain: "check-oracle", oracle: ORACLE }),
  )
  assert.equal(
    refs[1]?.digest,
    canonicalJsonDigestOf({ domain: "check-isolation", isolation: "none" }),
  )
  assert.equal(refs[2]?.digest, TOOL.digest)
  assert.equal(refs[3]?.digest, ENVIRONMENT.digest)
  assert.equal(refs[4]?.digest, DEPENDENCY.digest)
  assert.equal(refs[5]?.digest, INPUTS.digest)
  assert.equal(Object.isFrozen(refs), true)
  assert.equal(Object.isFrozen(refs[0]), true)

  const undeclared = receiptIdentityInputs({
    check_id: "lint",
    oracle: DEFAULT_ORACLE,
    environment: ENVIRONMENT,
    tool: TOOL,
    dependency: UNDECLARED_INPUT_IDENTITY,
    inputs: UNDECLARED_INPUT_IDENTITY,
  })
  assert.deepEqual(undeclared.map((entry) => entry.ref), [
    "oracle:lint",
    "isolation:lint",
    "tool:lint",
    "environment:lint",
  ])
  const emptyDeclared = receiptIdentityInputs({
    check_id: "lint",
    oracle: DEFAULT_ORACLE,
    environment: ENVIRONMENT,
    tool: TOOL,
    dependency: inputIdentity([]),
    inputs: inputIdentity([]),
  })
  assert.deepEqual(emptyDeclared.map((entry) => entry.ref), [
    "oracle:lint",
    "isolation:lint",
    "tool:lint",
    "environment:lint",
    "dependency:lint",
    "inputs:lint",
  ])
  assert.throws(
    () =>
      invoke(receiptIdentityInputs, {
        check_id: "",
        oracle: DEFAULT_ORACLE,
        environment: ENVIRONMENT,
        tool: TOOL,
        dependency: DEPENDENCY,
        inputs: INPUTS,
      }),
    /receipt identity/,
  )
})

test("createExecutionFact is deep-frozen, deterministic and preserves exact artifact refs", () => {
  const fact = createExecutionFact({
    check_id: "lint",
    outcome: "pass",
    message: "exit 0",
    exit_status: 0,
    environment: ENVIRONMENT,
    tool: TOOL,
    dependency: DEPENDENCY,
    inputs: INPUTS,
    stdout: "ok\n",
    stderr: "",
  })
  assert.deepEqual(Object.keys(fact), [
    "check_id",
    "outcome",
    "message",
    "exit_status",
    "oracle",
    "oracle_assertions",
    "scoring_policy",
    "evidence_basis",
    "isolation",
    "environment",
    "tool",
    "dependency",
    "inputs",
    "stdout",
    "stderr",
    "fact_digest",
  ])
  assert.deepEqual(fact.oracle, DEFAULT_ORACLE)
  assert.equal(fact.oracle_assertions, "exit==0")
  assert.equal(fact.scoring_policy, "exit-status")
  assert.equal(fact.evidence_basis, "execution")
  assert.equal(fact.isolation, "none")
  assert.deepEqual(fact.stdout, {
    ref: "stdout:lint",
    digest: exactBytesDigestOf("ok\n"),
    bytes: 3,
  })
  assert.deepEqual(fact.stderr, {
    ref: "stderr:lint",
    digest: exactBytesDigestOf(""),
    bytes: 0,
  })
  const { fact_digest: factDigest, ...withoutDigest } = fact
  assert.match(factDigest, DIGEST_RE)
  assert.equal(
    factDigest,
    canonicalJsonDigestOf({ domain: "check-execution-fact", fact: withoutDigest }),
  )
  for (const value of [
    fact,
    fact.oracle,
    fact.oracle.accepted_exit_codes,
    fact.environment,
    fact.tool,
    fact.dependency,
    fact.dependency.entries,
    fact.inputs,
    fact.inputs.entries,
    fact.stdout,
    fact.stderr,
  ]) {
    assert.equal(Object.isFrozen(value), true)
  }
  const repeat = createExecutionFact({
    check_id: "lint",
    outcome: "pass",
    message: "exit 0",
    exit_status: 0,
    environment: environmentIdentity("allowlist", [
      ["BETA", "two"],
      ["ALPHA", "one"],
    ]),
    tool: TOOL,
    dependency: DEPENDENCY,
    inputs: INPUTS,
    stdout: "ok\n",
    stderr: "",
  })
  assert.deepEqual(fact, repeat)
  const custom = createExecutionFact({
    check_id: "lint",
    outcome: "pass",
    message: "exit 3",
    exit_status: 3,
    oracle: ORACLE,
    environment: ENVIRONMENT,
    tool: TOOL,
    dependency: DEPENDENCY,
    inputs: INPUTS,
    stdout: "ok\n",
    stderr: "",
  })
  assert.equal(custom.oracle_assertions, "exit in [0,3]")
  assert.deepEqual([...custom.oracle.accepted_exit_codes], [0,3])
  assert.notEqual(custom.fact_digest, fact.fact_digest)
})

test("createExecutionFact preserves all five outcomes separately and validates inputs", () => {
  for (const outcome of PREDICATE_OUTCOMES) {
    const fact: ExecutionFact = createExecutionFact({
      check_id: "predicate",
      outcome,
      message: `outcome ${outcome}`,
      exit_status: outcome === "error" ? null : 1,
      oracle: ORACLE,
      environment: ENVIRONMENT,
      tool: TOOL,
      dependency: UNDECLARED_INPUT_IDENTITY,
      inputs: UNDECLARED_INPUT_IDENTITY,
      stdout: "",
      stderr: "err\n",
    })
    assert.equal(fact.outcome, outcome)
    assert.equal(fact.message, `outcome ${outcome}`)
    assert.equal(fact.exit_status, outcome === "error" ? null : 1)
  }
  const base = {
    check_id: "lint",
    outcome: "pass",
    message: "exit 0",
    exit_status: 0,
    environment: ENVIRONMENT,
    tool: TOOL,
    dependency: DEPENDENCY,
    inputs: INPUTS,
    stdout: "",
    stderr: "",
  }
  const invalidCases: unknown[] = [
    { ...base, check_id: "" },
    { ...base, outcome: "skipped" },
    { ...base, message: 1 },
    { ...base, exit_status: 1.5 },
    { ...base, environment: { ...ENVIRONMENT, digest: "bad" } },
    { ...base, tool: { ...TOOL, digest: "bad" } },
    { ...base, dependency: { ...DEPENDENCY, digest: "bad" } },
    { ...base, inputs: { ...INPUTS, declared: false } },
    { ...base, stdout: 1 },
    { ...base, stderr: null },
  ]
  for (const invalid of invalidCases) {
    assert.throws(() => invoke(createExecutionFact, invalid), /execution fact/)
  }
})

function compatibleReceipt(
  baseInputs: readonly ReceiptIdentityInput[],
  identityInputs: readonly ReceiptIdentityInput[],
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    evidence_basis: "execution",
    execution_identity: {
      environment: ENVIRONMENT.digest,
      isolation: "none",
    },
    grading_identity: {
      oracle_assertions: formatOracleAssertions(ORACLE),
      scoring_policy: "exit-status",
    },
    inputs: [...baseInputs, ...identityInputs].map((entry) => ({ ref: entry.ref, digest: entry.digest })),
    ...overrides,
  }
}

const BASE_INPUTS: ReceiptIdentityInput[] = [
  { ref: "command:lint", digest: `sha256:${"c".repeat(64)}` },
  { ref: "effect_class:lint", digest: `sha256:${"e".repeat(64)}` },
]

const IDENTITY_INPUTS = receiptIdentityInputs({
  check_id: "lint",
  oracle: ORACLE,
  environment: ENVIRONMENT,
  tool: TOOL,
  dependency: DEPENDENCY,
  inputs: INPUTS,
})

function expectedContext(overrides: Partial<{
  oracle: OracleDeclaration
  environment: EnvironmentIdentity
  tool: ToolIdentity
  dependency: InputIdentity
  inputs: InputIdentity
}> = {}) {
  return {
    oracle: overrides.oracle ?? ORACLE,
    environment: overrides.environment ?? ENVIRONMENT,
    tool: overrides.tool ?? TOOL,
    dependency: overrides.dependency ?? DEPENDENCY,
    inputs: overrides.inputs ?? INPUTS,
    base_inputs: BASE_INPUTS,
  }
}

test("receiptCompatibility accepts a complete compatible receipt and sorts deterministic reasons", () => {
  const result = receiptCompatibility({
    receipt: compatibleReceipt(BASE_INPUTS, IDENTITY_INPUTS),
    descriptor: { id: "lint", accepted_bases: ["execution"] },
    expected: expectedContext(),
  })
  assert.deepEqual(result, { compatible: true, reasons: [] })
  assert.equal(Object.isFrozen(result), true)
  assert.equal(Object.isFrozen(result.reasons), true)
  const repeat = receiptCompatibility({
    receipt: compatibleReceipt(BASE_INPUTS, IDENTITY_INPUTS),
    descriptor: { id: "lint", accepted_bases: ["execution"] },
    expected: expectedContext(),
  })
  assert.deepEqual(result, repeat)
  const noAcceptedBases = receiptCompatibility({
    receipt: compatibleReceipt(BASE_INPUTS, IDENTITY_INPUTS),
    descriptor: { id: "lint" },
    expected: expectedContext(),
  })
  assert.equal(noAcceptedBases.compatible, true)
})

test("receiptCompatibility rejects non-object, basis, unknown identity and identity mismatches", () => {
  for (const receipt of [null, [], "not-object", 1]) {
    const result = receiptCompatibility({
      receipt,
      descriptor: { id: "lint", accepted_bases: ["execution"] },
      expected: expectedContext(),
    })
    assert.equal(result.compatible, false)
    assert.equal(result.reasons[0]?.code, "receipt_identity_mismatch")
    assert.equal(Object.isFrozen(result.reasons[0]), true)
  }
  const rejectedBasis = receiptCompatibility({
    receipt: compatibleReceipt(BASE_INPUTS, IDENTITY_INPUTS, { evidence_basis: "replay" }),
    descriptor: { id: "lint", accepted_bases: ["execution"] },
    expected: expectedContext(),
  })
  assert.equal(rejectedBasis.compatible, false)
  assert.deepEqual(rejectedBasis.reasons, [
    { code: "evidence_basis_not_accepted", field: "evidence_basis" },
  ])

  const unknownTool = toolIdentity("node", null)
  const unknownToolInputs = receiptIdentityInputs({
    check_id: "lint",
    oracle: ORACLE,
    environment: ENVIRONMENT,
    tool: unknownTool,
    dependency: DEPENDENCY,
    inputs: INPUTS,
  })
  const unknownToolResult = receiptCompatibility({
    receipt: compatibleReceipt(BASE_INPUTS, unknownToolInputs),
    descriptor: { id: "lint", accepted_bases: ["execution"] },
    expected: expectedContext({ tool: unknownTool }),
  })
  assert.equal(unknownToolResult.compatible, false)
  assert.deepEqual(unknownToolResult.reasons, [
    { code: "reuse_blocked_identity_unknown", field: "execution_identity" },
  ])

  const legacyReceipt = {
    evidence_basis: "execution",
    execution_identity: { environment: "unknown", isolation: "unknown" },
    grading_identity: { oracle_assertions: "exit==0", scoring_policy: "exit-status" },
    inputs: BASE_INPUTS.map((entry) => ({ ref: entry.ref, digest: entry.digest })),
  }
  const legacy = receiptCompatibility({
    receipt: legacyReceipt,
    descriptor: { id: "lint", accepted_bases: ["execution"] },
    expected: expectedContext(),
  })
  assert.equal(legacy.compatible, false)
  assert.deepEqual(
    legacy.reasons.map((reason) => [reason.code, reason.field]),
    [
      ["missing_input", "dependency:lint"],
      ["missing_input", "environment:lint"],
      ["missing_input", "inputs:lint"],
      ["missing_input", "isolation:lint"],
      ["missing_input", "oracle:lint"],
      ["missing_input", "tool:lint"],
      ["receipt_identity_mismatch", "execution_identity.environment"],
      ["receipt_identity_mismatch", "execution_identity.isolation"],
      ["receipt_identity_mismatch", "grading_identity.oracle_assertions"],
      ["reuse_blocked_identity_unknown", "execution_identity"],
    ],
  )

  const mismatchedIdentity = receiptCompatibility({
    receipt: compatibleReceipt(BASE_INPUTS, IDENTITY_INPUTS, {
      execution_identity: { environment: `sha256:${"f".repeat(64)}`, isolation: "required" },
      grading_identity: { oracle_assertions: "exit==0", scoring_policy: "duration" },
    }),
    descriptor: { id: "lint", accepted_bases: ["execution"] },
    expected: expectedContext(),
  })
  assert.deepEqual(mismatchedIdentity.reasons, [
    { code: "receipt_identity_mismatch", field: "execution_identity.environment" },
    { code: "receipt_identity_mismatch", field: "execution_identity.isolation" },
    { code: "receipt_identity_mismatch", field: "grading_identity.oracle_assertions" },
    { code: "receipt_identity_mismatch", field: "grading_identity.scoring_policy" },
  ])
  const unknownIsolation = receiptCompatibility({
    receipt: compatibleReceipt(BASE_INPUTS, IDENTITY_INPUTS, {
      execution_identity: { environment: ENVIRONMENT.digest, isolation: "unknown" },
    }),
    descriptor: { id: "lint", accepted_bases: ["execution"] },
    expected: expectedContext(),
  })
  assert.deepEqual(unknownIsolation.reasons, [
    { code: "receipt_identity_mismatch", field: "execution_identity.isolation" },
    { code: "reuse_blocked_identity_unknown", field: "execution_identity" },
  ])
})

test("receiptCompatibility detects missing, mismatched and duplicate input refs", () => {
  const identity = receiptIdentityInputs({
    check_id: "lint",
    oracle: ORACLE,
    environment: ENVIRONMENT,
    tool: TOOL,
    dependency: DEPENDENCY,
    inputs: INPUTS,
  })
  const fullInputs = [...BASE_INPUTS, ...identity].map((entry) => ({
    ref: entry.ref,
    digest: entry.digest,
  }))
  const missing = receiptCompatibility({
    receipt: {
      evidence_basis: "execution",
      execution_identity: { environment: ENVIRONMENT.digest, isolation: "none" },
      grading_identity: {
        oracle_assertions: formatOracleAssertions(ORACLE),
        scoring_policy: "exit-status",
      },
      inputs: fullInputs.filter((entry) => entry.ref !== "tool:lint"),
    },
    descriptor: { id: "lint", accepted_bases: ["execution"] },
    expected: expectedContext(),
  })
  assert.deepEqual(missing.reasons, [{ code: "missing_input", field: "tool:lint" }])

  const mismatched = receiptCompatibility({
    receipt: {
      evidence_basis: "execution",
      execution_identity: { environment: ENVIRONMENT.digest, isolation: "none" },
      grading_identity: {
        oracle_assertions: formatOracleAssertions(ORACLE),
        scoring_policy: "exit-status",
      },
      inputs: fullInputs.map((entry) =>
        entry.ref === "command:lint" ? { ref: entry.ref, digest: `sha256:${"0".repeat(64)}` } : entry,
      ),
    },
    descriptor: { id: "lint", accepted_bases: ["execution"] },
    expected: expectedContext(),
  })
  assert.deepEqual(mismatched.reasons, [{ code: "mismatched_input", field: "command:lint" }])

  const duplicateSatisfied = receiptCompatibility({
    receipt: {
      evidence_basis: "execution",
      execution_identity: { environment: ENVIRONMENT.digest, isolation: "none" },
      grading_identity: {
        oracle_assertions: formatOracleAssertions(ORACLE),
        scoring_policy: "exit-status",
      },
      inputs: [
        ...fullInputs,
        { ref: "tool:lint", digest: `sha256:${"9".repeat(64)}` },
      ],
    },
    descriptor: { id: "lint", accepted_bases: ["execution"] },
    expected: expectedContext(),
  })
  assert.equal(duplicateSatisfied.compatible, true, "any matching duplicate satisfies")

  const duplicateMismatched = receiptCompatibility({
    receipt: {
      evidence_basis: "execution",
      execution_identity: { environment: ENVIRONMENT.digest, isolation: "none" },
      grading_identity: {
        oracle_assertions: formatOracleAssertions(ORACLE),
        scoring_policy: "exit-status",
      },
      inputs: fullInputs.map((entry) =>
        entry.ref === "tool:lint" ? { ref: entry.ref, digest: `sha256:${"9".repeat(64)}` } : entry,
      ),
    },
    descriptor: { id: "lint", accepted_bases: ["execution"] },
    expected: expectedContext(),
  })
  assert.deepEqual(duplicateMismatched.reasons, [{ code: "mismatched_input", field: "tool:lint" }])
})
