#!/usr/bin/env node
// Strict TypeScript candidate for the SPEC-0125 readiness-evaluator spike.
// Runs through Node's native type stripping (Node >=24); no compile step or
// dependency is installed by this experiment.

import { readFileSync } from "node:fs"
import { resolve } from "node:path"

type Json = null | string | number | boolean | Json[] | { [key: string]: Json }
type Decision = "allow" | "deny" | "incomplete" | "requires_approval"
interface Result {
  decision: Decision
  ready: boolean
  reason_codes: string[]
}
interface Receipt {
  schema_version?: unknown
  id?: unknown
  created_at?: unknown
  producer?: unknown
  subject?: unknown
  inputs?: unknown
  policy_digest?: unknown
  execution_identity?: unknown
  grading_identity?: unknown
  evidence_basis?: unknown
  derived_from?: unknown
  results?: unknown
}
interface Requirement {
  id: string
  optional: boolean
  approval: boolean
}
interface Fixture {
  receipt?: Receipt
  context?: Record<string, unknown>
  requiredPredicates?: unknown[]
  approvalRequired?: boolean
  approved?: boolean
}

const OUTCOMES = new Set(["pass", "fail", "unknown", "error", "not_applicable"])
const BASES = new Set(["execution", "replay", "derived_grading"])
const EXEC_KEYS = ["model", "harness", "prompt_context", "fixtures_skills", "isolation", "environment"]
const GRADING_KEYS = ["oracle_assertions", "rubric", "judge", "scoring_policy"]
const RECEIPT_KEYS = [
  "schema_version", "id", "created_at", "producer", "subject", "inputs", "policy_digest",
  "execution_identity", "grading_identity", "evidence_basis", "derived_from", "results",
]
const DIGEST = /^sha256:[a-f0-9]{64}$/

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}
function nonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.length > 0
}
function add(codes: Set<string>, code: string): void {
  codes.add(code)
}
function validIdentity(errors: Set<string>, identity: unknown, keys: string[], field: string): void {
  if (!isObject(identity)) {
    add(errors, `invalid_${field}`)
    return
  }
  for (const key of Object.keys(identity)) if (!keys.includes(key)) add(errors, "unknown_field")
  for (const key of keys) if (!nonEmpty(identity[key])) add(errors, `invalid_${field}`)
}

function validate(receipt: Receipt | undefined, context: Record<string, unknown>): Set<string> {
  const errors = new Set<string>()
  if (!isObject(receipt)) {
    errors.add("malformed_receipt")
    return errors
  }
  for (const key of Object.keys(receipt)) if (!RECEIPT_KEYS.includes(key)) add(errors, "unknown_field")
  if (receipt.schema_version !== "1.0.0") add(errors, "unsupported_schema_version")
  if (!nonEmpty(receipt.id)) add(errors, "malformed_id")
  if (!nonEmpty(receipt.created_at) || Number.isNaN(Date.parse(String(receipt.created_at)))) add(errors, "malformed_created_at")
  if (!isObject(receipt.producer)) add(errors, "missing_producer")
  else {
    for (const key of Object.keys(receipt.producer)) if (!["name", "version"].includes(key)) add(errors, "unknown_field")
    if (!nonEmpty(receipt.producer.name) || !nonEmpty(receipt.producer.version)) add(errors, "missing_producer")
  }
  if (!isObject(receipt.subject)) add(errors, "malformed_subject")
  else {
    for (const key of Object.keys(receipt.subject)) if (!["repo", "base", "tree"].includes(key)) add(errors, "unknown_field")
    if (!nonEmpty(receipt.subject.repo)) add(errors, "malformed_subject")
    if (!DIGEST.test(String(receipt.subject.tree ?? ""))) add(errors, "malformed_subject")
    if (!(receipt.subject.base === null || receipt.subject.base === undefined || DIGEST.test(String(receipt.subject.base)))) {
      add(errors, "malformed_subject")
    }
  }
  if (!Array.isArray(receipt.inputs)) add(errors, "malformed_inputs")
  else {
    for (const input of receipt.inputs) {
      if (!isObject(input)) {
        add(errors, "malformed_inputs")
        continue
      }
      for (const key of Object.keys(input)) if (!["ref", "digest"].includes(key)) add(errors, "unknown_field")
      if (!nonEmpty(input.ref) || !DIGEST.test(String(input.digest ?? ""))) add(errors, "malformed_inputs")
    }
  }
  if (!DIGEST.test(String(receipt.policy_digest ?? ""))) add(errors, "malformed_policy_digest")
  validIdentity(errors, receipt.execution_identity, EXEC_KEYS, "execution_identity")
  validIdentity(errors, receipt.grading_identity, GRADING_KEYS, "grading_identity")
  if (!BASES.has(String(receipt.evidence_basis ?? ""))) add(errors, "invalid_evidence_basis")
  if (receipt.evidence_basis === "derived_grading") {
    if (!isObject(receipt.derived_from)) add(errors, "invalid_derived_from")
    else {
      const parent = receipt.derived_from
      for (const key of Object.keys(parent)) if (!["kind", "id", "digest"].includes(key)) add(errors, "unknown_field")
      if (!["receipt", "artifact"].includes(String(parent.kind))) add(errors, "invalid_derived_from")
      if (!nonEmpty(parent.id) || !DIGEST.test(String(parent.digest ?? ""))) add(errors, "invalid_derived_from")
    }
  } else if (receipt.derived_from !== undefined && receipt.derived_from !== null) add(errors, "invalid_derived_from")
  if (!Array.isArray(receipt.results)) add(errors, "malformed_results")
  else {
    const seen = new Set<string>()
    for (const result of receipt.results) {
      if (!isObject(result)) {
        add(errors, "malformed_results")
        continue
      }
      for (const key of Object.keys(result)) if (!["id", "result", "message"].includes(key)) add(errors, "unknown_field")
      if (!nonEmpty(result.id)) add(errors, "malformed_results")
      else if (seen.has(result.id)) add(errors, "duplicate_predicate")
      else seen.add(result.id)
      if (!OUTCOMES.has(String(result.result ?? ""))) add(errors, "invalid_result")
      if (result.message !== undefined && typeof result.message !== "string") add(errors, "malformed_results")
    }
  }
  if (errors.size > 0) return errors

  const producer = receipt.producer as { name: string; version: string }
  const trusted = new Set(Array.isArray(context.trustedProducers) ? context.trustedProducers.map(String) : [])
  if (!trusted.has(`${producer.name}@${producer.version}`)) add(errors, "untrusted_producer")
  const subject = receipt.subject as { tree: string; base?: string | null }
  if (context.subject !== undefined && context.subject !== null) {
    const expectedTree = typeof context.subject === "string" ? context.subject : (context.subject as { tree?: string }).tree
    if (expectedTree && subject.tree !== expectedTree) add(errors, "stale_subject")
    const expectedBase = typeof context.subject === "object" ? (context.subject as { base?: string | null }).base : undefined
    if (expectedBase !== undefined && subject.base !== expectedBase) add(errors, "stale_subject")
  }
  if (context.policyDigest !== undefined && context.policyDigest !== null && receipt.policy_digest !== context.policyDigest) {
    add(errors, "policy_mismatch")
  }
  if (context.inputs !== undefined && context.inputs !== null) {
    const expectedInputs: { ref: string; digest: string }[] = Array.isArray(context.inputs)
      ? (context.inputs as { ref: string; digest: string }[])
      : Object.entries(context.inputs as Record<string, string>).map(([ref, digest]) => ({ ref, digest }))
    const inputs = receipt.inputs as { ref: string; digest: string }[]
    for (const expected of expectedInputs) {
      const actual = inputs.find((input) => input.ref === expected.ref)
      if (!actual) add(errors, "missing_input")
      else if (actual.digest !== expected.digest) add(errors, "mismatched_input")
    }
  }
  return errors
}

export function evaluateFixture(fixture: Fixture): Result {
  const context = fixture.context ?? {}
  const errors = validate(fixture.receipt, context)
  if (errors.size > 0) return { decision: "incomplete", ready: false, reason_codes: [...errors].sort() }

  const requirements: Requirement[] = []
  const reasons = new Set<string>()
  for (const entry of fixture.requiredPredicates ?? []) {
    if (typeof entry === "string") requirements.push({ id: entry, optional: false, approval: false })
    else if (isObject(entry) && nonEmpty(entry.id)) {
      requirements.push({
        id: entry.id,
        optional: entry.optional === true || entry.applies === false,
        approval: entry.approval === true,
      })
    } else reasons.add("invalid_requirement")
  }

  const predicateMap = new Map<string, string>()
  const duplicates = new Set<string>()
  const receipt = fixture.receipt as Receipt
  const results = receipt.results as { id: string; result: string }[]
  for (const result of results) {
    if (predicateMap.has(result.id)) {
      duplicates.add(result.id)
    } else predicateMap.set(result.id, result.result)
  }
  let failed = false
  let incomplete = reasons.size > 0
  let approvalNeeded = fixture.approvalRequired === true
  for (const requirement of requirements) {
    if (requirement.optional) continue
    if (duplicates.has(requirement.id)) {
      reasons.add("duplicate_predicate")
      incomplete = true
      continue
    }
    const observed = predicateMap.get(requirement.id)
    if (observed === undefined) {
      reasons.add("missing_required_predicate")
      incomplete = true
      continue
    }
    if (observed === "pass") {
      if (requirement.approval) approvalNeeded = true
    } else if (observed === "fail") {
      reasons.add("required_predicate_failed")
      failed = true
    } else if (observed === "unknown") {
      reasons.add("unknown_required_predicate")
      incomplete = true
    } else if (observed === "error") {
      reasons.add("error_required_predicate")
      incomplete = true
    } else if (observed === "not_applicable") {
      reasons.add("not_applicable_required_predicate")
      incomplete = true
    } else {
      reasons.add("invalid_result")
      incomplete = true
    }
  }
  for (const duplicate of duplicates) {
    reasons.add("duplicate_predicate")
    incomplete = true
    void duplicate
  }
  let decision: Decision
  if (failed) decision = "deny"
  else if (incomplete) decision = "incomplete"
  else if (approvalNeeded && fixture.approved !== true) decision = "requires_approval"
  else decision = "allow"
  return { decision, ready: decision === "allow", reason_codes: [...reasons].sort() }
}

function main(): void {
  const file = process.argv[2]
  if (!file) {
    process.stderr.write("Usage: node candidate.ts <fixture.json>\n")
    process.exit(2)
  }
  const fixture = JSON.parse(readFileSync(resolve(file), "utf8")) as Fixture
  const result: Result = evaluateFixture(fixture)
  const payload: Json = result
  process.stdout.write(`${JSON.stringify(payload)}\n`)
}

main()
