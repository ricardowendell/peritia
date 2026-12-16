import { test } from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

import * as applyModule from "./bootstrap-apply.mjs"
import {
  APPLIER,
  APPLY_SCHEMA_VERSION,
  APPROVAL_SCHEMA_VERSION,
  RECEIPT_SCHEMA_VERSION,
  applyBootstrapPlan,
  prepareApply,
  renderApplyReceipt,
} from "./bootstrap-apply.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const FIXTURE_FILE = join(HERE, "fixtures", "apply-baseline.json")
const fixtureDoc = JSON.parse(readFileSync(FIXTURE_FILE, "utf8"))
const scenarioById = new Map(fixtureDoc.scenarios.map((scenario) => [scenario.id, scenario]))

function materialize(files, root = mkdtempSync(join(tmpdir(), "bootstrap-apply-"))) {
  for (const [rel, content] of Object.entries(files)) {
    const path = join(root, rel)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, content)
  }
  return root
}

function makePlan(scenario, operations = scenario.operations, verification = scenario.verification) {
  return {
    schema_version: "1.0.0",
    producer: { name: "bootstrap-planner", version: "1.0.0" },
    activity: "investigate_hypothesis",
    scope: ".",
    stack: "python",
    input_observation_digest: `sha256:${"0".repeat(64)}`,
    requirements: [],
    operations,
    deferred: [],
    verification,
    knowledge: { schema_version: "1.0.0", existing_paths: [], discovered: [], artifacts: [], stubs_created: [] },
    summary: {
      preserve: operations.filter((operation) => operation.kind === "preserve").length,
      add: operations.filter((operation) => operation.kind === "add").length,
      merge: operations.filter((operation) => operation.kind === "merge").length,
      defer: operations.filter((operation) => operation.kind === "defer").length,
      verify: operations.filter((operation) => operation.kind === "verify").length,
      total: operations.length,
    },
  }
}

function approvalFor(prepared, overrides = {}) {
  return {
    schema_version: APPROVAL_SCHEMA_VERSION,
    authority: "human",
    approved_by: "operator",
    plan_digest: prepared.plan_digest,
    prepared_digest: prepared.prepared_digest,
    scope: prepared.allowed_paths,
    ...overrides,
  }
}

function treeDigest(root) {
  const rows = []
  const walk = (dir, prefix = "") => {
    for (const name of readdirSync(dir).sort()) {
      const rel = prefix ? `${prefix}/${name}` : name
      const path = join(dir, name)
      const stat = statSync(path)
      if (stat.isDirectory()) {
        rows.push(`d ${rel}`)
        walk(path, rel)
      } else {
        rows.push(`f ${rel} ${createHash("sha256").update(readFileSync(path)).digest("hex")}`)
      }
    }
  }
  walk(root)
  return rows.join("\n")
}

function assertNoContent(value, where = "value") {
  if (!value || typeof value !== "object") return
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertNoContent(item, `${where}[${index}]`))
    return
  }
  for (const [key, child] of Object.entries(value)) {
    assert.notEqual(key, "content", `${where}.${key} must not carry inline content`)
    assert.notEqual(key, "apply", `${where}.${key} must not carry apply authority`)
    assertNoContent(child, `${where}.${key}`)
  }
}

function canonical(value) {
  if (value === null || value === undefined) return "null"
  if (typeof value !== "object") return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`
  return `{${Object.keys(value)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`)
    .join(",")}}`
}

function digestValue(value) {
  return `sha256:${createHash("sha256").update(canonical(value)).digest("hex")}`
}

test("four frozen project shapes prepare deterministically and apply reviewed additive patches", () => {
  assert.equal(fixtureDoc.schema_version, "1.0.0")
  assert.deepEqual(
    fixtureDoc.scenarios.map((scenario) => scenario.id),
    ["empty-project", "partial-harness", "complete-harness", "competing-tools"],
  )
  for (const scenario of fixtureDoc.scenarios) {
    const dir = materialize(scenario.files)
    try {
      const plan = makePlan(scenario)
      const planSnapshot = JSON.stringify(plan)
      const patchesSnapshot = JSON.stringify(scenario.patches)
      const before = treeDigest(dir)
      const preparedA = prepareApply(dir, plan, scenario.patches)
      const preparedB = prepareApply(dir, plan, scenario.patches)
      assert.deepEqual(preparedA, preparedB, scenario.id)
      assert.equal(JSON.stringify(preparedA), JSON.stringify(preparedB))
      assert.equal(treeDigest(dir), before, `${scenario.id}: prepare is read-only`)
      assert.equal(JSON.stringify(plan), planSnapshot, `${scenario.id}: plan not mutated`)
      assert.equal(JSON.stringify(scenario.patches), patchesSnapshot, `${scenario.id}: patches not mutated`)
      assert.equal(preparedA.schema_version, APPLY_SCHEMA_VERSION)
      assert.deepEqual(preparedA.producer, APPLIER)
      assert.equal(preparedA.source_plan_schema, "1.0.0")
      assert.equal(preparedA.plan_digest, digestValue(plan))
      assert.equal(preparedA.prepared_digest, digestValue(Object.fromEntries(Object.entries(preparedA).filter(([key]) => key !== "prepared_digest"))))
      assert.deepEqual(preparedA.external_effects, [])
      assert.deepEqual(preparedA.allowed_paths, [...new Set(preparedA.operations.map((operation) => operation.target))].sort())
      assert.deepEqual(preparedA.verification, scenario.verification)
      assert.ok(preparedA.prerequisites.some((item) => item.kind === "verification-command" && item.command === scenario.verification[0].command))
      for (const operation of preparedA.operations) {
        assert.match(operation.preimage_digest === null ? "null" : operation.preimage_digest, /^(null|sha256:[a-f0-9]{64})$/)
        assert.match(operation.postimage_digest, /^sha256:[a-f0-9]{64}$/)
        assert.match(operation.patch.digest, /^sha256:[a-f0-9]{64}$/)
      }
      assert.equal("approve" in applyModule, false, "module must not export an approval minting helper")

      const approval = approvalFor(preparedA)
      const receipt = applyBootstrapPlan(dir, preparedA, { approval })
      assert.equal(receipt.schema_version, RECEIPT_SCHEMA_VERSION)
      assert.deepEqual(receipt.producer, APPLIER)
      assert.equal(receipt.external_effects.length, 0)
      assertNoContent(receipt)
      assert.deepEqual(receipt.verification, scenario.verification)
      if (scenario.id === "complete-harness") {
        assert.equal(receipt.status, "noop")
        assert.deepEqual(receipt.changed, [])
        assert.deepEqual(preparedA.operations, [])
        assert.equal(treeDigest(dir), before)
      } else {
        assert.equal(receipt.status, "applied")
        assert.deepEqual(receipt.changed, scenario.expected.changed)
        assert.ok(receipt.operations.every((operation) => operation.status === "applied"))
        for (const preserved of scenario.expected.preserved) {
          if (preserved.endsWith("#prefix")) {
            const file = preserved.slice(0, -"#prefix".length)
            assert.ok(readFileSync(join(dir, file), "utf8").startsWith(scenario.files[file]))
          } else {
            assert.equal(readFileSync(join(dir, preserved), "utf8"), scenario.files[preserved])
          }
        }
        if (scenario.id === "partial-harness") {
          assert.equal(
            readFileSync(join(dir, "pyproject.toml"), "utf8"),
            scenario.files["pyproject.toml"] + scenario.patches[0].append,
          )
          assert.equal(readFileSync(join(dir, ".gitignore"), "utf8"), scenario.patches[1].content)
        }
      }
      const rendered = renderApplyReceipt(receipt)
      assert.equal(rendered, renderApplyReceipt(JSON.parse(JSON.stringify(receipt))))
      assert.match(rendered, new RegExp(`^Apply receipt v${RECEIPT_SCHEMA_VERSION} — ${receipt.status}`))
      assert.match(rendered, /External effects: none/)
      assert.match(rendered, /Rollback: performed=false/)

      const afterFirst = treeDigest(dir)
      const second = applyBootstrapPlan(dir, preparedA, { approval })
      assert.equal(second.status, "noop")
      assert.deepEqual(second.changed, [])
      assert.ok(second.operations.every((operation) => operation.status === "skipped"))
      assert.equal(renderApplyReceipt(second), renderApplyReceipt(second))
      assert.match(renderApplyReceipt(second), new RegExp(`^Apply receipt v${RECEIPT_SCHEMA_VERSION} — noop`))
      assert.equal(treeDigest(dir), afterFirst)

      if (preparedA.operations.length > 0) {
        const rePrepared = prepareApply(dir, plan, scenario.patches)
        assert.ok(rePrepared.operations.every((operation) => operation.already_applied))
        assert.ok(rePrepared.operations.every((operation) => operation.preimage_digest === operation.postimage_digest))
        const reReceipt = applyBootstrapPlan(dir, rePrepared, { approval: approvalFor(rePrepared) })
        assert.equal(reReceipt.status, "noop")
        assert.equal(treeDigest(dir), afterFirst)
      }
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }
})

test("prepare validates patches, targets and snapshots without writing", () => {
  const scenario = scenarioById.get("partial-harness")
  const dir = materialize(scenario.files)
  try {
    const before = treeDigest(dir)
    const plan = makePlan(scenario)
    assert.throws(() => prepareApply(dir, null, scenario.patches), /schema_version 1\.0\.0 BootstrapChangePlan/)
    assert.throws(() => prepareApply(null, plan, scenario.patches), /root must be a directory path/)
    assert.throws(() => prepareApply(dir, plan, "patches"), /patches must be an array/)
    assert.throws(() => prepareApply(dir, plan, [scenario.patches[0]]), /missing reviewed patch.*OP-03/)
    assert.throws(() => prepareApply(dir, plan, [...scenario.patches, { operation_id: "OP-99", target: "x", kind: "add", content: "x" }]), /does not name a planned add\/merge/)
    assert.throws(() => prepareApply(dir, plan, [scenario.patches[0], scenario.patches[1], scenario.patches[0]]), /duplicate patch/)
    assert.throws(() => prepareApply(dir, plan, [scenario.patches[0], { ...scenario.patches[1], kind: "merge" }]), /patch kind does not match/)
    assert.throws(() => prepareApply(dir, plan, [scenario.patches[0], { ...scenario.patches[1], target: "other" }]), /patch target does not match/)
    assert.throws(() => prepareApply(dir, plan, [scenario.patches[0], { ...scenario.patches[1], content: 123 }]), /needs string content/)
    assert.throws(() => prepareApply(dir, plan, [{ ...scenario.patches[0], append: "" }, scenario.patches[1]]), /needs non-empty string append/)
    assert.throws(() => prepareApply(dir, plan, [scenario.patches[0], scenario.patches[1], { operation_id: "OP-01", target: "pyproject.toml", kind: "add", content: "x" }]), /does not name a planned add\/merge/)

    const mergeMissing = makePlan(scenario, [scenario.operations[1]], scenario.verification)
    const missingRoot = mkdtempSync(join(tmpdir(), "bootstrap-apply-missing-"))
    try {
      assert.throws(() => prepareApply(missingRoot, mergeMissing, [scenario.patches[0]]), /merge target does not exist/)
    } finally {
      rmSync(missingRoot, { recursive: true, force: true })
    }

    const existingAdd = makePlan(scenario, [scenario.operations[2]], scenario.verification)
    writeFileSync(join(dir, ".gitignore"), "different\n")
    assert.throws(() => prepareApply(dir, existingAdd, [{ ...scenario.patches[1], content: "new\n" }]), /add target already exists with different content/)
    const sameAdd = prepareApply(dir, existingAdd, [{ ...scenario.patches[1], content: "different\n" }])
    assert.equal(sameAdd.operations[0].already_applied, true)
    unlinkSync(join(dir, ".gitignore"))

    const traversalPlan = makePlan(scenario, [{ ...scenario.operations[2], target: "../escape.md" }], [])
    assert.throws(() => prepareApply(dir, traversalPlan, [{ operation_id: "OP-03", target: "../escape.md", kind: "add", content: "x" }]), /target must stay inside root/)
    const absolutePlan = makePlan(scenario, [{ ...scenario.operations[2], target: "/tmp/escape.md" }], [])
    assert.throws(() => prepareApply(dir, absolutePlan, [{ operation_id: "OP-03", target: "/tmp/escape.md", kind: "add", content: "x" }]), /target must stay inside root/)
    const duplicateTarget = makePlan(
      scenario,
      [scenario.operations[2], { ...scenario.operations[2], id: "OP-04" }],
      [],
    )
    assert.throws(() => prepareApply(dir, duplicateTarget, [scenario.patches[1], { ...scenario.patches[1], operation_id: "OP-04" }]), /duplicate mutating target/)
    assert.equal(treeDigest(dir), before)

    const outside = mkdtempSync(join(tmpdir(), "bootstrap-apply-outside-"))
    try {
      symlinkSync(outside, join(dir, "linked"))
      const symlinkPlan = makePlan(scenario, [{ ...scenario.operations[2], id: "OP-05", target: "linked/file.txt" }], [])
      assert.throws(
        () => prepareApply(dir, symlinkPlan, [{ operation_id: "OP-05", target: "linked/file.txt", kind: "add", content: "x" }]),
        /symlink escape/,
      )
      assert.deepEqual(readdirSync(outside), [])
    } finally {
      rmSync(outside, { recursive: true, force: true })
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
  const source = readFileSync(join(HERE, "bootstrap-apply.mjs"), "utf8")
  assert.doesNotMatch(source, /node:child_process|node:http|node:https|fetch\(|spawnSync|execSync|execFileSync|npm install|uv add/)
})

test("explicit approval is required and mismatched or tampered plans are refused without writes", () => {
  const scenario = scenarioById.get("partial-harness")
  const dir = materialize(scenario.files)
  try {
    const plan = makePlan(scenario)
    const prepared = prepareApply(dir, plan, scenario.patches)
    const before = treeDigest(dir)
    const refused = [
      [undefined, "approval_unauthorized"],
      [{}, "approval_unauthorized"],
      [approvalFor(prepared, { authority: "model" }), "approval_unauthorized"],
      [approvalFor(prepared, { authority: "assistant" }), "approval_unauthorized"],
      [approvalFor(prepared, { authority: "agent" }), "approval_unauthorized"],
      [approvalFor(prepared, { authority: "llm" }), "approval_unauthorized"],
      [approvalFor(prepared, { approved_by: " " }), "approval_unauthorized"],
      [approvalFor(prepared, { schema_version: "2.0.0" }), "approval_mismatch"],
      [approvalFor(prepared, { plan_digest: `sha256:${"1".repeat(64)}` }), "approval_mismatch"],
      [approvalFor(prepared, { prepared_digest: `sha256:${"1".repeat(64)}` }), "approval_mismatch"],
      [approvalFor(prepared, { scope: ["pyproject.toml"] }), "approval_mismatch"],
      [approvalFor(prepared, { scope: [...prepared.allowed_paths, "extra.md"] }), "approval_mismatch"],
      [approvalFor(prepared, { scope: [prepared.allowed_paths[0], prepared.allowed_paths[0]] }), "approval_mismatch"],
      [approvalFor(prepared, { scope: prepared.allowed_paths.join(",") }), "approval_mismatch"],
    ]
    for (const [approval, code] of refused) {
      const receipt = applyBootstrapPlan(dir, prepared, { approval })
      assert.equal(receipt.status, "refused")
      assert.equal(receipt.reason_code, code, JSON.stringify(approval))
      assert.deepEqual(receipt.changed, [])
      assert.equal(receipt.rollback.performed, false)
      assertNoContent(receipt)
      assert.equal(treeDigest(dir), before)
      assert.ok(receipt.operations.every((operation) => operation.status === "not_started"))
    }

    const tampered = JSON.parse(JSON.stringify(prepared))
    tampered.operations[0].patch.append = "\n[tool.evil]\n"
    const tamperedReceipt = applyBootstrapPlan(dir, tampered, { approval: approvalFor(prepared) })
    assert.equal(tamperedReceipt.status, "refused")
    assert.equal(tamperedReceipt.reason_code, "prepared_mismatch")
    assert.deepEqual(tamperedReceipt.changed, [])
    assert.equal(treeDigest(dir), before)
    assert.throws(() => applyBootstrapPlan(dir, { schema_version: "1.0.0" }, {}), /BootstrapApplyPlan/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test("stale preimages, conflicts, symlinks and out-of-scope operations are refused with zero writes", () => {
  const partial = scenarioById.get("partial-harness")
  const dir = materialize(partial.files)
  const outside = mkdtempSync(join(tmpdir(), "bootstrap-apply-outside-"))
  try {
    const plan = makePlan(partial)
    const prepared = prepareApply(dir, plan, partial.patches)
    const approval = approvalFor(prepared)
    writeFileSync(join(dir, "pyproject.toml"), `${partial.files["pyproject.toml"]}\n# concurrent edit\n`)
    const stale = applyBootstrapPlan(dir, prepared, { approval })
    assert.equal(stale.status, "refused")
    assert.equal(stale.reason_code, "stale_preimage")
    assert.deepEqual(stale.changed, [])
    assert.equal(stale.rollback.performed, false)
    assert.ok(stale.operations.every((operation) => operation.status === "not_started"))
    assert.match(readFileSync(join(dir, "pyproject.toml"), "utf8"), /# concurrent edit/)
  } finally {
    rmSync(outside, { recursive: true, force: true })
    rmSync(dir, { recursive: true, force: true })
  }

  const empty = scenarioById.get("empty-project")
  const emptyDir = materialize(empty.files)
  const linkOutside = mkdtempSync(join(tmpdir(), "bootstrap-apply-outside-"))
  try {
    const plan = makePlan(empty)
    const prepared = prepareApply(emptyDir, plan, empty.patches)
    writeFileSync(join(emptyDir, "README.md"), "someone else wrote this\n")
    const conflict = applyBootstrapPlan(emptyDir, prepared, { approval: approvalFor(prepared) })
    assert.equal(conflict.status, "refused")
    assert.equal(conflict.reason_code, "conflict")
    assert.equal(readFileSync(join(emptyDir, "README.md"), "utf8"), "someone else wrote this\n")
  } finally {
    rmSync(emptyDir, { recursive: true, force: true })
  }

  const symlinkDir = materialize(empty.files)
  const outsideFile = join(linkOutside, "outside.md")
  writeFileSync(outsideFile, "preserve outside\n")
  try {
    const plan = makePlan(empty)
    const prepared = prepareApply(symlinkDir, plan, empty.patches)
    symlinkSync(outsideFile, join(symlinkDir, "README.md"))
    const symlink = applyBootstrapPlan(symlinkDir, prepared, { approval: approvalFor(prepared) })
    assert.equal(symlink.status, "refused")
    assert.equal(symlink.reason_code, "symlink_escape")
    assert.equal(readFileSync(outsideFile, "utf8"), "preserve outside\n")
  } finally {
    rmSync(symlinkDir, { recursive: true, force: true })
  }

  const parentDir = materialize(empty.files)
  try {
    const plan = makePlan(empty)
    const prepared = prepareApply(parentDir, plan, empty.patches)
    symlinkSync(linkOutside, join(parentDir, "test"))
    const symlink = applyBootstrapPlan(parentDir, prepared, { approval: approvalFor(prepared) })
    assert.equal(symlink.status, "refused")
    assert.equal(symlink.reason_code, "symlink_escape")
    assert.equal(readFileSync(outsideFile, "utf8"), "preserve outside\n")
  } finally {
    rmSync(parentDir, { recursive: true, force: true })
    rmSync(linkOutside, { recursive: true, force: true })
  }

  const craftDir = materialize(empty.files)
  try {
    const base = {
      schema_version: APPLY_SCHEMA_VERSION,
      producer: { ...APPLIER },
      source_plan_schema: "1.0.0",
      plan_digest: `sha256:${"2".repeat(64)}`,
      activity: "investigate_hypothesis",
      scope: ".",
      allowed_paths: ["inside.txt"],
      operations: [
        {
          operation_id: "OP-01",
          kind: "add",
          target: "outside.txt",
          preimage_digest: null,
          postimage_digest: `sha256:${"3".repeat(64)}`,
          already_applied: false,
          effect: "create",
          patch: { kind: "add", content: "x", digest: `sha256:${"4".repeat(64)}` },
          template: null,
        },
      ],
      external_effects: [],
      verification: [],
      prerequisites: [],
    }
    const craftedOut = { ...base, prepared_digest: digestValue(base) }
    const approval = approvalFor(craftedOut)
    assert.equal(applyBootstrapPlan(craftDir, craftedOut, { approval }).reason_code, "out_of_scope")

    const baseEscape = {
      ...base,
      allowed_paths: ["../escape.txt"],
      operations: [{ ...base.operations[0], target: "../escape.txt" }],
    }
    const craftedEscape = { ...baseEscape, prepared_digest: digestValue(baseEscape) }
    assert.equal(applyBootstrapPlan(craftDir, craftedEscape, { approval: approvalFor(craftedEscape) }).reason_code, "path_escape")
  } finally {
    rmSync(craftDir, { recursive: true, force: true })
  }
})

test("partial failure rolls back created and merged files and preserves unrelated dirty work", () => {
  const scenario = scenarioById.get("partial-harness")
  const dir = materialize(scenario.files)
  try {
    const before = treeDigest(dir)
    const plan = makePlan(scenario)
    const prepared = prepareApply(dir, plan, scenario.patches)
    const receipt = applyBootstrapPlan(dir, prepared, { approval: approvalFor(prepared), failAtOperationId: "OP-03" })
    assert.equal(receipt.status, "rolled_back")
    assert.equal(receipt.reason_code, "partial_failure")
    assert.match(receipt.reason, /simulated failure at OP-03/)
    assert.deepEqual(receipt.changed, [])
    assert.deepEqual(receipt.operations.map((operation) => operation.status), ["rolled_back", "failed"])
    assert.deepEqual(receipt.rollback, {
      performed: true,
      removed: [],
      restored: ["pyproject.toml"],
      directories_removed: [],
    })
    assert.equal(treeDigest(dir), before)
    assert.equal(readFileSync(join(dir, "notes/dirty.txt"), "utf8"), scenario.files["notes/dirty.txt"])
    assert.equal(readFileSync(join(dir, "pyproject.toml"), "utf8"), scenario.files["pyproject.toml"])
    const rendered = renderApplyReceipt(receipt)
    assert.match(rendered, /Apply receipt v1\.0\.0 — rolled_back \(partial_failure\)/)
    assert.match(rendered, /Rollback: performed=true removed=\(none\) restored=pyproject\.toml/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }

  const nestedDir = mkdtempSync(join(tmpdir(), "bootstrap-apply-nested-"))
  try {
    const operations = [
      { id: "OP-01", kind: "add", capability: "test", target: "nested/dir/file.txt", template: null, provider: null, evidence: null, requirement_refs: [], reason: "create nested file" },
      { id: "OP-02", kind: "add", capability: "test", target: "later.txt", template: null, provider: null, evidence: null, requirement_refs: [], reason: "create later file" },
    ]
    const patches = [
      { operation_id: "OP-01", target: "nested/dir/file.txt", kind: "add", content: "one\n" },
      { operation_id: "OP-02", target: "later.txt", kind: "add", content: "two\n" },
    ]
    const plan = makePlan(scenario, operations, [])
    const prepared = prepareApply(nestedDir, plan, patches)
    const before = treeDigest(nestedDir)
    const receipt = applyBootstrapPlan(nestedDir, prepared, { approval: approvalFor(prepared), failAtOperationId: "OP-02" })
    assert.equal(receipt.status, "rolled_back")
    assert.deepEqual(receipt.operations.map((operation) => operation.status), ["rolled_back", "failed"])
    assert.deepEqual(receipt.rollback.removed, ["nested/dir/file.txt"])
    assert.deepEqual(receipt.rollback.restored, [])
    assert.deepEqual(receipt.rollback.directories_removed, ["nested/dir", "nested"])
    assert.equal(treeDigest(nestedDir), before)
  } finally {
    rmSync(nestedDir, { recursive: true, force: true })
  }
})

test("renderer rejects unversioned input and invalid roots fail closed", () => {
  assert.throws(() => renderApplyReceipt({}), /versioned apply receipt/)
  assert.throws(() => prepareApply("/does/not/exist", makePlan(scenarioById.get("empty-project")), []), /root is not readable/)
  const file = join(mkdtempSync(join(tmpdir(), "bootstrap-apply-file-")), "not-dir")
  writeFileSync(file, "x\n")
  try {
    assert.throws(() => prepareApply(file, makePlan(scenarioById.get("empty-project")), []), /root is not a directory/)
  } finally {
    rmSync(dirname(file), { recursive: true, force: true })
  }
})
