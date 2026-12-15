// evidence-adapter.mjs — thin bridge from the existing deterministic run
// verdict producer (`checkRun` / check-eval-run) into an EvidenceReceipt.
//
// The adapter declares its own producer name/version mapping instead of
// inferring it from git or package metadata. Missing inputs become explicit
// `"unknown"` identity values; nothing is guessed.

import { createHash } from "node:crypto"
import { canonical } from "./evidence-contract.mjs"

export const PRODUCER = Object.freeze({ name: "runcheck", version: "1.0.0" })
export const TRUSTED_PRODUCERS = Object.freeze([`${PRODUCER.name}@${PRODUCER.version}`])
export const SCHEMA_VERSION = "1.0.0"

export function digestOf(value) {
  return `sha256:${createHash("sha256").update(canonical(value)).digest("hex")}`
}

export const RUNCHECK_POLICY_DIGEST = digestOf({
  producer: `${PRODUCER.name}@${PRODUCER.version}`,
  predicate: "run-provenance",
  oracle: "check-eval-run@1.0.0",
})

function caseRef(result, manifest) {
  const skill = result?.skill ?? manifest?.label ?? "case"
  const number = Number.isInteger(result?.case) ? String(result.case).padStart(2, "0") : "unknown"
  return `cases/${skill}--${number}/result.json`
}

function modelIdentity(manifest) {
  const effective = manifest?.params?.effectiveModel
  const model = manifest?.model
  if (effective) return String(effective)
  if (model && model !== "default") return String(model)
  return "unknown"
}

export function receiptForRunCheck({
  checked = null,
  manifest = null,
  cases = [],
  findings = null,
  createdAt = new Date().toISOString(),
  receiptId = null,
} = {}) {
  const observedFindings = findings ?? checked?.findings ?? null
  const counts = checked?.counts ?? null
  let outcome = "unknown"
  let message = "run verdict unavailable"
  if (Array.isArray(observedFindings) && counts) {
    outcome = observedFindings.length === 0 && (counts.findings ?? 0) === 0 ? "pass" : "fail"
    message =
      outcome === "pass"
        ? "no run provenance findings"
        : `run provenance findings: ${observedFindings.length}`
  }
  const inputs = [
    { ref: "manifest.json", digest: digestOf(manifest ?? {}) },
    ...cases.map((result) => ({ ref: caseRef(result, manifest), digest: digestOf(result) })),
  ]
  const subjectDigest = digestOf({ manifest: manifest ?? {}, cases })
  const promptHashes = cases.map((result) => result?.promptHash).filter(Boolean)
  const fixtureHashes = cases.map((result) => result?.fixtureHash).filter(Boolean)
  const skillHashes = manifest?.skillHashes ?? null
  const isolation = manifest?.params?.isolation ?? null
  const repoSha = manifest?.repoSha ?? null
  const repo = manifest?.label ?? "eval-run"

  return {
    schema_version: SCHEMA_VERSION,
    id: receiptId ?? `receipt-${manifest?.run ?? "run"}`,
    created_at: createdAt,
    producer: { ...PRODUCER },
    subject: { repo, base: null, tree: subjectDigest },
    inputs,
    policy_digest: RUNCHECK_POLICY_DIGEST,
    execution_identity: {
      model: modelIdentity(manifest),
      harness: `check-eval-run@${PRODUCER.version}`,
      prompt_context: promptHashes.length ? digestOf(promptHashes) : "unknown",
      fixtures_skills:
        fixtureHashes.length || skillHashes ? digestOf({ fixtureHashes, skillHashes }) : "unknown",
      isolation: isolation ? digestOf(isolation) : "unknown",
      environment: repoSha ? `repoSha:${repoSha}` : "unknown",
    },
    grading_identity: {
      oracle_assertions: "check-eval-run@1.0.0",
      rubric: "run provenance (leak, skillGate, infrastructure)",
      judge: "unknown",
      scoring_policy: "check-eval-run@1.0.0",
    },
    evidence_basis: "execution",
    derived_from: null,
    results: [{ id: "run-provenance", result: outcome, message }],
  }
}
