import { test } from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { evaluateGate, validateReceipt } from "./evidence-contract.mjs"
import {
  PRODUCER,
  RUNCHECK_POLICY_DIGEST,
  TRUSTED_PRODUCERS,
  receiptForRunCheck,
} from "./evidence-adapter.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(HERE, "../..")
const CHECK = join(REPO, "scripts/check-eval-run.mjs")

const manifest = {
  run: "2026-12-15T00-00-00--sample",
  label: "sample",
  arm: "with-skill",
  model: "default",
  level: "behavior",
  repoSha: "abc123",
  status: "completed",
  params: { isolation: { enforced: true, mechanism: "seatbelt" } },
  skillHashes: { "sample#1": "s1" },
}
const cleanCase = {
  skill: "sample",
  case: 1,
  status: "passed",
  promptHash: "p1",
  fixtureHash: "f1",
  skillHash: "s1",
  skillGate: { ok: true, loaded: ["sample"], source: "tool" },
  leak: [],
  execution: { exit: 0 },
  assertions: [],
}
const cleanChecked = { findings: [], warnings: [], counts: { cases: 1, reps: 1, findings: 0, skillLeaks: 0, hostReads: 0, isolated: "yes", deniedDraws: 0 } }

function contextFor(receipt) {
  return {
    trustedProducers: TRUSTED_PRODUCERS,
    subject: receipt.subject.tree,
    policyDigest: RUNCHECK_POLICY_DIGEST,
    inputs: receipt.inputs,
  }
}

test("adapter maps a clean checkRun verdict to a valid passing receipt", () => {
  const receipt = receiptForRunCheck({
    checked: cleanChecked,
    manifest,
    cases: [cleanCase],
    createdAt: "2026-12-15T00:00:00.000Z",
  })
  assert.equal(receipt.producer.name, PRODUCER.name)
  assert.equal(receipt.producer.version, PRODUCER.version)
  assert.equal(receipt.execution_identity.model, "unknown")
  assert.equal(receipt.results[0].result, "pass")
  const check = validateReceipt(receipt, contextFor(receipt))
  assert.equal(check.ok, true, JSON.stringify(check.errors))
  const gate = evaluateGate({
    receipts: [receipt],
    requiredPredicates: ["run-provenance"],
    trustedProducers: TRUSTED_PRODUCERS,
    subject: receipt.subject.tree,
    policyDigest: RUNCHECK_POLICY_DIGEST,
    inputs: receipt.inputs,
  })
  assert.equal(gate.decision, "allow")
})

test("adapter maps findings to fail/deny and missing verdict to unknown/incomplete", () => {
  const dirty = receiptForRunCheck({
    checked: { ...cleanChecked, findings: [{ kind: "leak", case: "sample", rep: 1, detail: "leak" }], counts: { ...cleanChecked.counts, findings: 1 } },
    manifest,
    cases: [cleanCase],
    findings: [{ kind: "leak", case: "sample", rep: 1, detail: "leak" }],
    createdAt: "2026-12-15T00:00:00.000Z",
  })
  assert.equal(dirty.results[0].result, "fail")
  const dirtyGate = evaluateGate({
    receipts: [dirty],
    requiredPredicates: ["run-provenance"],
    trustedProducers: TRUSTED_PRODUCERS,
    subject: dirty.subject.tree,
    policyDigest: RUNCHECK_POLICY_DIGEST,
    inputs: dirty.inputs,
  })
  assert.equal(dirtyGate.decision, "deny")

  const unknown = receiptForRunCheck({ checked: null, manifest, cases: [], createdAt: "2026-12-15T00:00:00.000Z" })
  assert.equal(unknown.results[0].result, "unknown")
  assert.equal(unknown.execution_identity.model, "unknown")
  assert.equal(
    evaluateGate({
      receipts: [unknown],
      requiredPredicates: ["run-provenance"],
      trustedProducers: TRUSTED_PRODUCERS,
      subject: unknown.subject.tree,
      policyDigest: RUNCHECK_POLICY_DIGEST,
      inputs: unknown.inputs,
    }).decision,
    "incomplete",
  )
})

test("the real existing consumer check-eval-run validates the receipt without changing output", () => {
  const temp = mkdtempSync(join(tmpdir(), "evidence-consumer-"))
  try {
    const runDir = join(temp, "run-clean")
    mkdirSync(join(runDir, "cases/sample--01"), { recursive: true })
    writeFileSync(join(runDir, "manifest.json"), JSON.stringify(manifest, null, 2))
    writeFileSync(
      join(runDir, "cases/sample--01/result.json"),
      JSON.stringify({ ...cleanCase, repetitions: [cleanCase] }, null, 2),
    )
    const clean = spawnSync(process.execPath, [CHECK, runDir], { encoding: "utf8" })
    assert.equal(clean.status, 0, `${clean.stdout}\n${clean.stderr}`)
    assert.match(clean.stdout, /findings=0/)
    assert.doesNotMatch(clean.stdout, /receipt|contract/, "default output adds no receipt/contract fields")

    const dirtyDir = join(temp, "run-dirty")
    mkdirSync(join(dirtyDir, "cases/sample--01"), { recursive: true })
    writeFileSync(join(dirtyDir, "manifest.json"), JSON.stringify(manifest, null, 2))
    const dirtyCase = { ...cleanCase, leak: [{ path: "/tmp/leaked", kind: "leak" }] }
    writeFileSync(
      join(dirtyDir, "cases/sample--01/result.json"),
      JSON.stringify({ ...dirtyCase, repetitions: [dirtyCase] }, null, 2),
    )
    const dirty = spawnSync(process.execPath, [CHECK, dirtyDir], { encoding: "utf8" })
    assert.equal(dirty.status, 1, `${dirty.stdout}\n${dirty.stderr}`)
    assert.match(dirty.stdout, /leak/)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})
