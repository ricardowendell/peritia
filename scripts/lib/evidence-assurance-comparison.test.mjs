// evidence-assurance-comparison.test.mjs — model-free regression for the
// changed check method scenario named by #121 / SPEC-0232.
//
// Only this single scenario is added: the other #121 scenarios are already
// proven by named existing tests cited in
// docs/analysis/evidence/styleseed-assurance-comparison.md. The test uses
// existing modules only, temp-only repository state and removes its temporary
// files in finally; it performs no network, model or paid draw.

import { test } from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import {
  collectReviewPacket,
  parseSpec,
  reviewPolicyDigest,
} from "./review-collector.mjs"
import { validatePacket } from "./review-gate.mjs"

const CREATED = "2026-12-16T00:00:00.000Z"
const PRODUCER = "review-collector@1.0.0"

function git(dir, args) {
  const result = spawnSync("git", args, { cwd: dir, encoding: "utf8" })
  assert.equal(result.status, 0, `git ${args.join(" ")}: ${result.stderr || result.stdout}`)
  return result.stdout.trim()
}

function makeRepo() {
  const temp = mkdtempSync(join(tmpdir(), "evidence-assurance-comparison-"))
  const repo = join(temp, "repo")
  mkdirSync(join(repo, "src"), { recursive: true })
  mkdirSync(join(repo, "docs/specs"), { recursive: true })
  mkdirSync(join(repo, "ignored"), { recursive: true })
  writeFileSync(join(repo, ".gitignore"), "ignored/\n*.log\n")
  writeFileSync(
    join(repo, "docs/specs/SPEC-9001-demo.md"),
    "---\nid: SPEC-9001\nfiles:\n  - src/\n  - docs/specs/\n---\n\n# Demo\n\n## Acceptance Criteria\n\n1. First criterion\n2. Second criterion\n",
  )
  writeFileSync(join(repo, "src/a.js"), "export const a = 1\n")
  git(repo, ["init", "-q", "-b", "main"])
  git(repo, ["config", "user.email", "test@example.invalid"])
  git(repo, ["config", "user.name", "Test"])
  git(repo, ["add", "."])
  git(repo, ["commit", "-q", "-m", "base"])
  const base = git(repo, ["rev-parse", "HEAD"])
  writeFileSync(join(repo, "src/a.js"), "export const a = 2\n")
  writeFileSync(join(repo, "src/b.js"), "export const b = 3\n")
  git(repo, ["add", "."])
  git(repo, ["commit", "-q", "-m", "head"])
  const head = git(repo, ["rev-parse", "HEAD"])
  return { temp, repo, base, head, specPath: "docs/specs/SPEC-9001-demo.md" }
}

function nodeCheck(id, script, extra = {}) {
  return {
    id,
    command: process.execPath,
    args: ["-e", script],
    required: true,
    ...extra,
  }
}

test("changing a check method for the same id rejects receipt reuse with policy_mismatch and executes fresh", () => {
  const fixture = makeRepo()
  try {
    const countFile = join(fixture.repo, "ignored/run-count")
    const originalChecks = [
      nodeCheck(
        "lint",
        "require('node:fs').appendFileSync('ignored/run-count', 'orig')",
        { effect_class: "writes_ignored" },
      ),
    ]
    const first = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks: originalChecks,
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-changed-method",
    })
    assert.equal(first.collection.status, "complete")
    assert.deepEqual(first.collection.executed_ids, ["lint"])
    assert.equal(readFileSync(countFile, "utf8"), "orig")
    const oldReceipt = first.packet.evidence.find((entry) => entry.id === "receipt-check-lint")
    assert.ok(oldReceipt)
    const oldPolicyDigest = first.packet.policy_digest
    assert.equal(oldReceipt.policy_digest, oldPolicyDigest)

    const changedChecks = [
      nodeCheck(
        "lint",
        "require('node:fs').appendFileSync('ignored/run-count', 'changed')",
        { effect_class: "writes_ignored" },
      ),
    ]
    const spec = parseSpec(fixture.repo, fixture.specPath)
    const changedPolicyDigest = reviewPolicyDigest(spec.digest, changedChecks)
    assert.notEqual(changedPolicyDigest, oldPolicyDigest)

    const second = collectReviewPacket({
      repoRoot: fixture.repo,
      base: fixture.base,
      head: fixture.head,
      specPath: fixture.specPath,
      checks: changedChecks,
      existingReceipts: [oldReceipt],
      trustedProducers: [PRODUCER],
      createdAt: CREATED,
      id: "review-changed-method",
    })
    assert.equal(second.collection.status, "complete")
    assert.ok(
      second.collection.reasons.some(
        (reason) => reason.code === "policy_mismatch" && reason.receipt === oldReceipt.id,
      ),
      JSON.stringify(second.collection.reasons),
    )
    assert.equal(
      second.collection.reasons.some(
        (reason) => reason.code === "reused_receipt" && reason.receipt === oldReceipt.id,
      ),
      false,
    )
    assert.deepEqual(second.collection.executed_ids, ["lint"])
    assert.equal(readFileSync(countFile, "utf8"), "origchanged")

    assert.equal(second.packet.policy_digest, changedPolicyDigest)
    assert.notEqual(second.packet.policy_digest, oldPolicyDigest)
    const newReceipt = second.packet.evidence.find((entry) => entry.id === "receipt-check-lint")
    assert.ok(newReceipt)
    assert.equal(newReceipt.policy_digest, changedPolicyDigest)
    assert.notDeepEqual(newReceipt, oldReceipt)
    assert.equal(validatePacket(second.packet).ok, true)
  } finally {
    rmSync(fixture.temp, { recursive: true, force: true })
  }
})
