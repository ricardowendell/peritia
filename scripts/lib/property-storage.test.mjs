// property-storage.test.mjs — deterministic bounded fast-check properties
// over the migrated evidence store/evidence adapters and wrappers (SPEC-0206).
//
// Model-free: every property uses a fixed seed and bounded sample budget,
// isolated OS-temp project fixtures removed in finally blocks, independent
// oracles and non-vacuity counters. `PERITIA_PROPERTY_DEEP=1` opts into the
// deeper sample budget; no package script, CI job, network, model or paid draw
// is added and no repository/global state is written. Failures record the
// fast-check seed/path/counterexample; the control test proves shrinking and
// replay against the real adapter with a seeded mutant.

import test from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  readlinkSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { performance } from "node:perf_hooks"
import * as fc from "fast-check"
import {
  applyCleanupPlan,
  getRecord,
  listRecords,
  listRuns,
  loadStoredReviewPacket,
  planCleanup,
  publishReviewPacket,
  putRecord,
} from "./evidence-store-io.mjs"
import { evaluateGate } from "./evidence-contract.mjs"
import { validatePacket } from "./review-gate.mjs"
import { canonical } from "../../src/capabilities/evidence/contract.ts"

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(HERE, "../..")
const BASELINE = JSON.parse(
  readFileSync(join(HERE, "fixtures", "property-baseline-v1.json"), "utf8"),
)
const DEEP_ENV = BASELINE.determinism.deepEnvVar
const DEEP_VALUE = BASELINE.determinism.deepEnvValue
const DEFAULT_BUDGET_MS = BASELINE.determinism.defaultBudgetMs
const DEEP_BUDGET_MS = BASELINE.determinism.deepBudgetMs
const FIXED_RUN_ID = "run-1"
const ARTIFACT_DIR = `.peritia/evidence/runs/${FIXED_RUN_ID}/artifacts`
const RECEIPT_DIR = `.peritia/evidence/runs/${FIXED_RUN_ID}/receipts`
const HEX = (char) => char.repeat(64)
const ZERO_DIGEST = `sha256:${HEX("0")}`
const VALID_RECEIPT = JSON.parse(
  readFileSync(join(REPO, "contracts/evidence/fixtures/valid-receipt.json"), "utf8"),
)
const HEALTHY = JSON.parse(
  readFileSync(join(REPO, "contracts/review/fixtures/healthy-diff.json"), "utf8"),
)
const STORAGE_INVARIANTS = {
  "storage-idempotence-conflict": { seed: 20401, defaultRuns: 16, deepRuns: 80 },
  "storage-corruption-truncation-refusal": { seed: 20402, defaultRuns: 16, deepRuns: 80 },
  "storage-bounds-path-containment": { seed: 20403, defaultRuns: 16, deepRuns: 80 },
  "storage-direct-vs-stored-equivalence": { seed: 20404, defaultRuns: 12, deepRuns: 60 },
  "storage-unsupported-version-refusal": { seed: 20405, defaultRuns: 16, deepRuns: 80 },
  "storage-cleanup-approval-protection": { seed: 20406, defaultRuns: 14, deepRuns: 70 },
}
const SHRINK_CONTROL = {
  seed: 20412,
  defaultRuns: 12,
  deepRuns: 60,
  expectedCounterexample: { payload: {}, tag: "a" },
}

const sha256Hex = (value) => createHash("sha256").update(value).digest("hex")
const exactDigestOf = (bytes) => `sha256:${sha256Hex(bytes)}`
const clone = (value) => JSON.parse(JSON.stringify(value))
const isRecord = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value)

function independentCanonical(value) {
  if (value === null || value === undefined) return "null"
  if (typeof value !== "object") return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(independentCanonical).join(",")}]`
  return `{${Object.keys(value)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${independentCanonical(value[key])}`)
    .join(",")}}`
}

const canonicalDigestOf = (value) => `sha256:${sha256Hex(independentCanonical(value))}`

function resolveRunBudget(env = process.env) {
  const deep = env[DEEP_ENV] === DEEP_VALUE
  return {
    deep,
    defaultBudgetMs: DEFAULT_BUDGET_MS,
    budgetMs: deep ? DEEP_BUDGET_MS : DEFAULT_BUDGET_MS,
  }
}

async function runStorageInvariant(id, arbitrary, predicate, examples, checkSeen) {
  const entry = STORAGE_INVARIANTS[id]
  assert.ok(entry, `storage invariant missing: ${id}`)
  const { deep, budgetMs } = resolveRunBudget()
  const numRuns = deep ? entry.deepRuns : entry.defaultRuns
  const started = performance.now()
  try {
    await fc.assert(fc.property(arbitrary, predicate), {
      seed: entry.seed,
      numRuns,
      examples: (examples ?? []).map((value) => [value]),
    })
  } catch (error) {
    assert.fail(
      `property ${id} failed (seed=${entry.seed}, numRuns=${numRuns}, deep=${deep}): ${error?.message ?? error}`,
    )
  }
  const elapsed = performance.now() - started
  assert.ok(
    elapsed < budgetMs,
    `${id}: elapsed ${elapsed.toFixed(1)}ms exceeds ${deep ? "deep" : "default"} budget ${budgetMs}ms`,
  )
  if (checkSeen) checkSeen()
  return { id, seed: entry.seed, numRuns, deep, elapsed }
}

// Every fixture root is an isolated real path under the OS temp directory and
// is removed in a finally block. Tracking the roots lets the final test prove
// cleanup and that the real repository gained no `.peritia` state.
const activeRoots = new Set()
const initialRepoPeritia = existsSync(join(REPO, ".peritia"))

function makeTempBase(label = "peritia-storage-prop-") {
  const base = realpathSync(mkdtempSync(join(realpathSync(tmpdir()), label)))
  activeRoots.add(base)
  return base
}

function cleanupBase(base) {
  rmSync(base, { recursive: true, force: true })
  activeRoots.delete(base)
}

function withTempProject(fn, { label = "peritia-storage-project-" } = {}) {
  const base = makeTempBase(label)
  const project = join(base, "project")
  const outside = join(base, "outside")
  mkdirSync(project, { recursive: true })
  mkdirSync(outside, { recursive: true })
  try {
    return fn({ base, project, outside })
  } finally {
    cleanupBase(base)
  }
}

function snapshotTree(root, rel = "", out = new Map()) {
  if (!existsSync(root)) return out
  for (const name of readdirSync(root).sort()) {
    const abs = join(root, name)
    const next = rel ? `${rel}/${name}` : name
    const stat = lstatSync(abs)
    if (stat.isSymbolicLink()) {
      out.set(next, `symlink:${readlinkSync(abs)}`)
    } else if (stat.isDirectory()) {
      out.set(next, "dir")
      snapshotTree(abs, next, out)
    } else {
      out.set(next, `file:${sha256Hex(readFileSync(abs))}`)
    }
  }
  return out
}

function writeProjectFile(root, relative, content) {
  const full = join(root, relative)
  mkdirSync(dirname(full), { recursive: true })
  writeFileSync(full, content)
  return full
}

function resolveError(result, reason, marker) {
  assert.equal(result.ok, false, JSON.stringify(result))
  assert.equal(result.reason, reason, JSON.stringify(result))
  if (marker !== undefined) assert.equal(result.marker, marker, JSON.stringify(result))
}

// --- generators ------------------------------------------------------------

const jsonScalarArb = fc.oneof(
  fc.integer({ min: -2, max: 2 }),
  fc.boolean(),
  fc.constant(null),
  fc.string({ maxLength: 3 }),
)

const jsonValueArb = fc.letrec((tie) => ({
  array: fc.array(tie("value"), { maxLength: 2 }),
  object: fc.dictionary(fc.string({ minLength: 1, maxLength: 2 }), tie("value"), { maxKeys: 2 }),
  value: fc.oneof(jsonScalarArb, tie("array"), tie("object")),
})).value

const artifactValueArb = fc.record({
  payload: fc.oneof(jsonValueArb, fc.string({ maxLength: 4 })),
  tag: fc.constantFrom("a", "b", "c"),
})

// --- property: same-ID idempotence and different-content conflict -----------

test("property storage-idempotence-conflict — identical same-ID idempotent, different content conflict", async () => {
  const seen = { created: 0, idempotent: 0, conflict: 0 }
  const examples = [
    { payload: null, tag: "a" },
    { payload: "x", tag: "b" },
    { payload: [1, 2], tag: "c" },
    { payload: { nested: true }, tag: "a" },
  ]
  await runStorageInvariant(
    "storage-idempotence-conflict",
    artifactValueArb,
    (rawValue) => {
      const value = JSON.parse(JSON.stringify(rawValue))
      withTempProject(({ project, outside }) => {
        const first = putRecord({
          project,
          kind: "artifact",
          runId: FIXED_RUN_ID,
          ref: "record.json",
          value,
        })
        assert.equal(first.ok, true, JSON.stringify(first))
        assert.equal(first.status, "created")
        assert.equal(first.wrote, true)
        assert.equal(first.path, `${ARTIFACT_DIR}/record.json`)
        const artifactPath = join(project, ARTIFACT_DIR, "record.json")
        const bytes = readFileSync(artifactPath)
        const parsed = JSON.parse(bytes.toString("utf8"))
        assert.deepEqual(parsed, value)
        assert.equal(first.exactByteDigest, exactDigestOf(bytes))
        assert.equal(first.canonicalJsonDigest, canonicalDigestOf(value))
        assert.equal(first.canonicalJsonDigest, canonicalDigestOf(parsed))
        assert.equal(canonical(value), independentCanonical(value))

        const second = putRecord({
          project,
          kind: "artifact",
          runId: FIXED_RUN_ID,
          ref: "record.json",
          value,
        })
        assert.equal(second.ok, true, JSON.stringify(second))
        assert.equal(second.status, "idempotent")
        assert.equal(second.wrote, false)
        assert.equal(second.exactByteDigest, first.exactByteDigest)
        assert.equal(second.canonicalJsonDigest, first.canonicalJsonDigest)
        assert.deepEqual(readFileSync(artifactPath), bytes)

        const conflicting = { ...value, conflict: "different-content" }
        const conflict = putRecord({
          project,
          kind: "artifact",
          runId: FIXED_RUN_ID,
          ref: "record.json",
          value: conflicting,
        })
        resolveError(conflict, "content-conflict", "conflict")
        assert.deepEqual(readFileSync(artifactPath), bytes)
        assert.deepEqual(readdirSync(join(project, ARTIFACT_DIR)).sort(), ["record.json"])
        assert.deepEqual(snapshotTree(outside).size, 0)

        seen.created += 1
        seen.idempotent += 1
        seen.conflict += 1
        return true
      })
      return true
    },
    examples,
    () => {
      assert.ok(seen.created > 0 && seen.idempotent > 0 && seen.conflict > 0)
    },
  )
})

// --- property: corrupt, missing, truncated and tampered data never trusted --

test("property storage-corruption-truncation-refusal — corrupt/missing/truncated/tamper never trusted", async () => {
  const seen = {
    missing: 0,
    corrupt: 0,
    truncatedRead: 0,
    truncatedBytes: 0,
    tamper: 0,
    sizeExceeded: 0,
  }
  const refusalCaseArb = fc.oneof(
    fc.record({ branch: fc.constant("missing"), label: fc.constantFrom("record", "run", "packet") }),
    fc.record({
      branch: fc.constant("corrupt"),
      bytes: fc.constantFrom("", "{", "{ not json", "{\"a\":", "\"text\" extra"),
    }),
    fc.record({
      branch: fc.constant("truncated-file"),
      payload: fc.string({ minLength: 1, maxLength: 12 }),
    }),
    fc.record({
      branch: fc.constant("size-exceeded"),
      payload: fc.string({ minLength: 1, maxLength: 20 }),
    }),
    fc.record({
      branch: fc.constant("tamper"),
      original: fc.record({ payload: fc.string({ maxLength: 4 }), tag: fc.constant("a") }),
      tampered: fc.record({ payload: fc.string({ minLength: 1, maxLength: 4 }), note: fc.constant("changed") }),
    }),
  )
  const examples = [
    { branch: "missing", label: "record" },
    { branch: "missing", label: "run" },
    { branch: "missing", label: "packet" },
    { branch: "corrupt", bytes: "{ not json" },
    { branch: "truncated-file", payload: "abc" },
    { branch: "size-exceeded", payload: "payload" },
    {
      branch: "tamper",
      original: { payload: "a", tag: "a" },
      tampered: { payload: "b", note: "changed" },
    },
  ]
  await runStorageInvariant(
    "storage-corruption-truncation-refusal",
    refusalCaseArb,
    (input) => {
      withTempProject(({ project, outside }) => {
        if (input.branch === "missing") {
          if (input.label === "record") {
            const result = getRecord({
              project,
              kind: "artifact",
              runId: FIXED_RUN_ID,
              ref: "missing.json",
            })
            resolveError(result, "missing", "missing")
          } else if (input.label === "run") {
            const listed = listRecords({ project, runId: FIXED_RUN_ID, kind: "artifact" })
            assert.equal(listed.ok, true, JSON.stringify(listed))
            assert.equal(listed.storePresent, false)
            assert.deepEqual(listed.entries, [])
            assert.equal(listed.total, 0)
            const runs = listRuns({ project })
            assert.equal(runs.ok, true, JSON.stringify(runs))
            assert.equal(runs.storePresent, false)
            assert.deepEqual(runs.entries, [])
          } else {
            const loaded = loadStoredReviewPacket({
              project,
              reference: `${FIXED_RUN_ID}/packet.json`,
            })
            resolveError(loaded, "missing", "missing")
          }
          assert.equal(snapshotTree(project).size, 0)
          seen.missing += 1
        } else if (input.branch === "corrupt") {
          writeProjectFile(project, `${ARTIFACT_DIR}/bad.json`, input.bytes)
          const result = getRecord({
            project,
            kind: "artifact",
            runId: FIXED_RUN_ID,
            ref: "bad.json",
          })
          resolveError(result, "corrupt", "corrupt")
          seen.corrupt += 1
        } else if (input.branch === "truncated-file") {
          const put = putRecord({
            project,
            kind: "artifact",
            runId: FIXED_RUN_ID,
            ref: "short.json",
            value: { payload: input.payload, tag: "a" },
          })
          assert.equal(put.ok, true, JSON.stringify(put))
          const file = join(project, ARTIFACT_DIR, "short.json")
          const bytes = readFileSync(file)
          assert.ok(bytes.length > 2)
          const truncated = Buffer.from(bytes.subarray(0, Math.floor(bytes.length / 2)))
          writeFileSync(file, truncated)
          const result = getRecord({
            project,
            kind: "artifact",
            runId: FIXED_RUN_ID,
            ref: "short.json",
          })
          resolveError(result, "corrupt", "corrupt")
          seen.truncatedBytes += 1
        } else if (input.branch === "size-exceeded") {
          const put = putRecord({
            project,
            kind: "artifact",
            runId: FIXED_RUN_ID,
            ref: "large.json",
            value: { payload: input.payload, tag: "a" },
          })
          assert.equal(put.ok, true, JSON.stringify(put))
          assert.ok(put.byteLength > 1)
          const truncated = getRecord({
            project,
            kind: "artifact",
            runId: FIXED_RUN_ID,
            ref: "large.json",
            maxBytes: put.byteLength - 1,
          })
          resolveError(truncated, "size-exceeded", "size-exceeded")
          const exact = getRecord({
            project,
            kind: "artifact",
            runId: FIXED_RUN_ID,
            ref: "large.json",
            maxBytes: put.byteLength,
          })
          assert.equal(exact.ok, true, JSON.stringify(exact))
          assert.equal(exact.byteLength, put.byteLength)
          seen.truncatedRead += 1
          seen.sizeExceeded += 1
        } else {
          const original = JSON.parse(JSON.stringify(input.original))
          const tampered = JSON.parse(JSON.stringify(input.tampered))
          const put = putRecord({
            project,
            kind: "artifact",
            runId: FIXED_RUN_ID,
            ref: "tampered.json",
            value: original,
          })
          assert.equal(put.ok, true, JSON.stringify(put))
          const file = join(project, ARTIFACT_DIR, "tampered.json")
          writeFileSync(file, JSON.stringify(tampered, null, 2) + "\n")
          const result = getRecord({
            project,
            kind: "artifact",
            runId: FIXED_RUN_ID,
            ref: "tampered.json",
          })
          assert.equal(result.ok, true, JSON.stringify(result))
          assert.deepEqual(result.value, tampered)
          assert.notEqual(result.exactByteDigest, put.exactByteDigest)
          assert.notEqual(result.canonicalJsonDigest, put.canonicalJsonDigest)
          assert.equal(result.exactByteDigest, exactDigestOf(readFileSync(file)))
          assert.equal(result.canonicalJsonDigest, canonicalDigestOf(tampered))
          seen.tamper += 1
        }
        assert.equal(snapshotTree(outside).size, 0)
        return true
      })
      return true
    },
    examples,
    () => {
      assert.ok(seen.missing > 0 && seen.corrupt > 0 && seen.truncatedBytes > 0)
      assert.ok(seen.truncatedRead > 0 && seen.sizeExceeded > 0 && seen.tamper > 0)
    },
  )
})

// --- property: bounded read/list, path/containment and symlink safety -------

test("property storage-bounds-path-containment — bounded read/list and path/symlink safety", async () => {
  const seen = {
    invalidPath: 0,
    symlinkDir: 0,
    symlinkTarget: 0,
    projectSymlink: 0,
    listOk: 0,
    listExceeded: 0,
    invalidLimit: 0,
    sizeExact: 0,
    sizeExceeded: 0,
  }
  const pathCaseArb = fc.record({
    branch: fc.constant("invalid-path"),
    ref: fc.constantFrom(
      "../escape.json",
      "../../escape.json",
      "a/../../escape.json",
      "/abs/escape.json",
      "windows\\escape.json",
      ".git/config",
      "link:evil.json",
      "a//b.json",
      "./a.json",
      "a/./b.json",
      `${"x".repeat(256)}.json`,
      `${"y".repeat(4100)}.json`,
    ),
  })
  const symlinkCaseArb = fc.record({
    branch: fc.constant("symlink"),
    mode: fc.constantFrom("dir-symlink", "target-symlink", "project-symlink"),
  })
  const listCaseArb = fc.record({
    branch: fc.constant("list"),
    count: fc.integer({ min: 0, max: 4 }),
    limit: fc.integer({ min: 1, max: 5 }),
    orphan: fc.boolean(),
  })
  const limitCaseArb = fc.record({
    branch: fc.constant("invalid-limit"),
    limit: fc.constantFrom(0, -1, 1.5, "2", 5001, null),
  })
  const readCaseArb = fc.record({
    branch: fc.constant("read-size"),
    payload: fc.string({ minLength: 1, maxLength: 12 }),
  })
  const combinedArb = fc.oneof(pathCaseArb, symlinkCaseArb, listCaseArb, limitCaseArb, readCaseArb)
  const examples = [
    { branch: "invalid-path", ref: "../escape.json" },
    { branch: "invalid-path", ref: `${"y".repeat(4100)}.json` },
    { branch: "symlink", mode: "dir-symlink" },
    { branch: "symlink", mode: "target-symlink" },
    { branch: "symlink", mode: "project-symlink" },
    { branch: "list", count: 0, limit: 1, orphan: false },
    { branch: "list", count: 3, limit: 2, orphan: true },
    { branch: "list", count: 2, limit: 2, orphan: false },
    { branch: "invalid-limit", limit: 0 },
    { branch: "invalid-limit", limit: 5001 },
    { branch: "read-size", payload: "abc" },
  ]
  await runStorageInvariant(
    "storage-bounds-path-containment",
    combinedArb,
    (input) => {
      if (input.branch === "invalid-path") {
        withTempProject(({ base, project }) => {
          const before = snapshotTree(project)
          const put = putRecord({
            project,
            kind: "artifact",
            runId: FIXED_RUN_ID,
            ref: input.ref,
            value: { payload: "should-not-write" },
          })
          resolveError(put, "invalid-path", "unsafe-path")
          const got = getRecord({
            project,
            kind: "artifact",
            runId: FIXED_RUN_ID,
            ref: input.ref,
          })
          resolveError(got, "invalid-path", "unsafe-path")
          assert.deepEqual(snapshotTree(project), before)
          assert.equal(existsSync(join(base, "escape.json")), false)
          seen.invalidPath += 1
          return true
        })
      } else if (input.branch === "symlink") {
        withTempProject(({ base, project, outside }) => {
          if (input.mode === "dir-symlink") {
            mkdirSync(join(project, ".peritia", "evidence", "runs", FIXED_RUN_ID), {
              recursive: true,
            })
            symlinkSync(outside, join(project, ARTIFACT_DIR), "dir")
            const result = putRecord({
              project,
              kind: "artifact",
              runId: FIXED_RUN_ID,
              ref: "x.json",
              value: { payload: 1 },
            })
            resolveError(result, "unsafe-path", "unsafe-path")
            assert.equal(existsSync(join(outside, "x.json")), false)
            assert.deepEqual(snapshotTree(outside).size, 0)
            seen.symlinkDir += 1
          } else if (input.mode === "target-symlink") {
            mkdirSync(join(project, ARTIFACT_DIR), { recursive: true })
            const outsideTarget = writeProjectFile(outside, "target.json", '{"outside":true}\n')
            symlinkSync(outsideTarget, join(project, ARTIFACT_DIR, "x.json"))
            const result = putRecord({
              project,
              kind: "artifact",
              runId: FIXED_RUN_ID,
              ref: "x.json",
              value: { payload: 1 },
            })
            resolveError(result, "unsafe-path", "unsafe-path")
            assert.equal(readFileSync(outsideTarget, "utf8"), '{"outside":true}\n')
            seen.symlinkTarget += 1
          } else {
            const realProject = join(base, "real-project")
            mkdirSync(realProject)
            const link = join(base, "project-link")
            symlinkSync(realProject, link, "dir")
            const result = putRecord({
              project: link,
              kind: "artifact",
              runId: FIXED_RUN_ID,
              ref: "ok.json",
              value: { payload: 1 },
            })
            assert.equal(result.ok, true, JSON.stringify(result))
            assert.equal(result.status, "created")
            assert.equal(existsSync(join(realProject, ARTIFACT_DIR, "ok.json")), true)
            assert.equal(existsSync(join(outside, "ok.json")), false)
            seen.projectSymlink += 1
          }
          return true
        })
      } else if (input.branch === "list") {
        withTempProject(({ project }) => {
          mkdirSync(join(project, ARTIFACT_DIR), { recursive: true })
          for (let index = 0; index < input.count; index += 1) {
            const put = putRecord({
              project,
              kind: "artifact",
              runId: FIXED_RUN_ID,
              ref: `a${index}.json`,
              value: { payload: index },
            })
            assert.equal(put.ok, true, JSON.stringify(put))
          }
          if (input.orphan) {
            writeProjectFile(project, `${ARTIFACT_DIR}/.peritia-tmp-orphan`, "{}\n")
          }
          const before = snapshotTree(project)
          const listed = listRecords({
            project,
            runId: FIXED_RUN_ID,
            kind: "artifact",
            limit: input.limit,
          })
          const total = input.count + (input.orphan ? 1 : 0)
          if (total > input.limit) {
            resolveError(listed, "list-limit-exceeded", "list-limit")
            assert.equal(listed.truncated, true)
            assert.equal(listed.total, total)
            assert.equal(listed.limit, input.limit)
            seen.listExceeded += 1
          } else {
            assert.equal(listed.ok, true, JSON.stringify(listed))
            assert.equal(listed.truncated, false)
            assert.equal(listed.total, total)
            assert.equal(listed.limit, input.limit)
            assert.equal(listed.entries.length, input.count)
            assert.equal(listed.orphans.length, input.orphan ? 1 : 0)
            assert.deepEqual(
              listed.entries.map((entry) => entry.name),
              Array.from({ length: input.count }, (_, index) => `a${index}.json`).sort(),
            )
            if (input.orphan) {
              assert.equal(listed.orphans[0].name, ".peritia-tmp-orphan")
            }
            seen.listOk += 1
          }
          assert.deepEqual(snapshotTree(project), before)
          return true
        })
      } else if (input.branch === "invalid-limit") {
        withTempProject(({ project }) => {
          mkdirSync(join(project, ARTIFACT_DIR), { recursive: true })
          const before = snapshotTree(project)
          const listed = listRecords({
            project,
            runId: FIXED_RUN_ID,
            kind: "artifact",
            limit: input.limit,
          })
          resolveError(listed, "invalid-limit", "invalid-input")
          assert.deepEqual(snapshotTree(project), before)
          seen.invalidLimit += 1
          return true
        })
      } else {
        withTempProject(({ project }) => {
          const put = putRecord({
            project,
            kind: "artifact",
            runId: FIXED_RUN_ID,
            ref: "size.json",
            value: { payload: input.payload, tag: "a" },
          })
          assert.equal(put.ok, true, JSON.stringify(put))
          assert.ok(put.byteLength > 1)
          const exact = getRecord({
            project,
            kind: "artifact",
            runId: FIXED_RUN_ID,
            ref: "size.json",
            maxBytes: put.byteLength,
          })
          assert.equal(exact.ok, true, JSON.stringify(exact))
          const exceeded = getRecord({
            project,
            kind: "artifact",
            runId: FIXED_RUN_ID,
            ref: "size.json",
            maxBytes: put.byteLength - 1,
          })
          resolveError(exceeded, "size-exceeded", "size-exceeded")
          seen.sizeExact += 1
          seen.sizeExceeded += 1
          return true
        })
      }
      return true
    },
    examples,
    () => {
      assert.ok(seen.invalidPath > 0 && seen.symlinkDir > 0 && seen.symlinkTarget > 0)
      assert.ok(seen.projectSymlink > 0 && seen.listOk > 0 && seen.listExceeded > 0)
      assert.ok(seen.invalidLimit > 0 && seen.sizeExact > 0 && seen.sizeExceeded > 0)
    },
  )
})

// --- property: direct-vs-stored equivalence and no authority uplift ---------

function packetWithOutcome(outcome) {
  const packet = clone(HEALTHY.packet)
  for (const receipt of packet.evidence) {
    for (const result of receipt.results) result.result = outcome
  }
  assert.equal(validatePacket(packet).ok, true)
  return packet
}

function expectedDirectDecision(spec) {
  if (!spec.trusted || spec.subjectMismatch || spec.policyMismatch || spec.inputsMismatch) {
    return "incomplete"
  }
  if (spec.required === "missing-check") return "incomplete"
  if (spec.outcome === "fail") return "deny"
  if (spec.outcome === "unknown") return "incomplete"
  if (spec.approvalRequired && !spec.approved) return "requires_approval"
  return "allow"
}

test("property storage-direct-vs-stored-equivalence — identical decisions and no trust uplift", async () => {
  const seen = {
    decisions: new Set(),
    trusted: 0,
    untrusted: 0,
    mismatchedBinding: 0,
    tamperRejected: 0,
  }
  const directCaseArb = fc.record({
    outcome: fc.constantFrom("pass", "fail", "unknown"),
    required: fc.constantFrom("lint", "unit-tests", "missing-check"),
    trusted: fc.boolean(),
    subjectMismatch: fc.boolean(),
    policyMismatch: fc.boolean(),
    inputsMismatch: fc.boolean(),
    approvalRequired: fc.boolean(),
    approved: fc.boolean(),
  })
  const examples = [
    {
      outcome: "pass",
      required: "lint",
      trusted: true,
      subjectMismatch: false,
      policyMismatch: false,
      inputsMismatch: false,
      approvalRequired: false,
      approved: false,
    },
    {
      outcome: "pass",
      required: "unit-tests",
      trusted: false,
      subjectMismatch: false,
      policyMismatch: false,
      inputsMismatch: false,
      approvalRequired: false,
      approved: false,
    },
    {
      outcome: "fail",
      required: "lint",
      trusted: true,
      subjectMismatch: false,
      policyMismatch: false,
      inputsMismatch: false,
      approvalRequired: false,
      approved: false,
    },
    {
      outcome: "unknown",
      required: "lint",
      trusted: true,
      subjectMismatch: false,
      policyMismatch: false,
      inputsMismatch: false,
      approvalRequired: false,
      approved: false,
    },
    {
      outcome: "pass",
      required: "lint",
      trusted: true,
      subjectMismatch: false,
      policyMismatch: false,
      inputsMismatch: false,
      approvalRequired: true,
      approved: false,
    },
    {
      outcome: "pass",
      required: "lint",
      trusted: true,
      subjectMismatch: true,
      policyMismatch: false,
      inputsMismatch: false,
      approvalRequired: false,
      approved: false,
    },
    {
      outcome: "pass",
      required: "lint",
      trusted: true,
      subjectMismatch: false,
      policyMismatch: false,
      inputsMismatch: true,
      approvalRequired: false,
      approved: false,
    },
  ]
  await runStorageInvariant(
    "storage-direct-vs-stored-equivalence",
    directCaseArb,
    (spec) => {
      withTempProject(({ project }) => {
        const packet = packetWithOutcome(spec.outcome)
        const published = publishReviewPacket({
          project,
          packet,
          runId: FIXED_RUN_ID,
          collectionStatus: "complete",
        })
        assert.equal(published.ok, true, JSON.stringify(published))
        assert.equal(published.status, "created")
        const stored = loadStoredReviewPacket({
          project,
          reference: `${FIXED_RUN_ID}/packet.json`,
        })
        assert.equal(stored.ok, true, JSON.stringify(stored))
        assert.deepEqual(stored.packet, packet)
        assert.equal(stored.manifest.layout_version, "1.0.0")
        assert.equal(stored.runId, FIXED_RUN_ID)
        assert.equal(stored.receipts.length, packet.evidence.length)

        const packetFile = join(project, ARTIFACT_DIR, "packet.json")
        assert.equal(stored.exactByteDigest, exactDigestOf(readFileSync(packetFile)))
        assert.equal(stored.canonicalJsonDigest, canonicalDigestOf(packet))

        const directReceipt = packet.evidence[0]
        const storedReceipt = stored.packet.evidence[0]
        const baseContext = {
          requiredPredicates: [spec.required],
          trustedProducers: spec.trusted
            ? [`${directReceipt.producer.name}@${directReceipt.producer.version}`]
            : [],
          subject: spec.subjectMismatch ? ZERO_DIGEST : directReceipt.subject.tree,
          policyDigest: spec.policyMismatch ? ZERO_DIGEST : directReceipt.policy_digest,
          inputs: spec.inputsMismatch
            ? [{ ref: directReceipt.inputs[0].ref, digest: ZERO_DIGEST }]
            : directReceipt.inputs,
          approvalRequired: spec.approvalRequired,
          approved: spec.approved,
        }
        const direct = evaluateGate({ ...baseContext, receipts: [directReceipt] })
        const fromStore = evaluateGate({ ...baseContext, receipts: [storedReceipt] })
        assert.deepEqual(fromStore, direct)
        const expected = expectedDirectDecision(spec)
        assert.equal(direct.decision, expected, JSON.stringify(spec))
        if (!spec.trusted) {
          assert.notEqual(direct.decision, "allow")
          seen.untrusted += 1
        } else {
          seen.trusted += 1
        }
        if (spec.subjectMismatch || spec.policyMismatch || spec.inputsMismatch) {
          seen.mismatchedBinding += 1
        }
        seen.decisions.add(direct.decision)

        // Tampering the stored packet cannot be trusted and never grants authority.
        const tamperedBytes = readFileSync(packetFile, "utf8") + " "
        writeFileSync(packetFile, tamperedBytes)
        const tampered = loadStoredReviewPacket({
          project,
          reference: `${FIXED_RUN_ID}/packet.json`,
        })
        resolveError(tampered, "digest-mismatch", "corrupt")
        seen.tamperRejected += 1
        return true
      })
      return true
    },
    examples,
    () => {
      assert.ok(seen.trusted > 0 && seen.untrusted > 0 && seen.mismatchedBinding > 0)
      assert.ok(seen.tamperRejected > 0)
      for (const decision of ["allow", "deny", "incomplete", "requires_approval"]) {
        assert.equal(seen.decisions.has(decision), true, `decision not reached: ${decision}`)
      }
    },
  )
})

// --- property: invalid/unsupported versions and layouts refused -------------

const VERSION_CASES = [
  { label: "missing", present: false, value: undefined },
  { label: "null", present: true, value: null },
  { label: "number", present: true, value: 1 },
  { label: "empty", present: true, value: "" },
  { label: "future", present: true, value: "2.0.0" },
  { label: "old", present: true, value: "0.9.0" },
  { label: "valid", present: true, value: "1.0.0" },
]
const versionCaseByLabel = new Map(VERSION_CASES.map((entry) => [entry.label, entry]))
const VERSION_TARGETS = [
  "artifact-put",
  "artifact-read",
  "receipt-put",
  "manifest-put",
  "manifest-read",
]

function expectedVersionOutcome(target, label) {
  if (target === "manifest-put" || target === "manifest-read") {
    if (label === "missing" || label === "null" || label === "number") {
      return { ok: false, reason: "corrupt", marker: "corrupt" }
    }
    if (label === "valid") {
      return target === "manifest-read" ? { ok: true } : { ok: true }
    }
    return { ok: false, reason: "unsupported-version", marker: "unsupported-layout-version" }
  }
  if (target === "receipt-put") {
    if (label === "missing" || label === "null" || label === "number") {
      return { ok: false, reason: "corrupt", marker: "corrupt" }
    }
    if (label === "valid") return { ok: true }
    return { ok: false, reason: "unsupported-version", marker: "unsupported-version" }
  }
  if (label === "missing" || label === "valid") return { ok: true }
  if (label === "null" || label === "number") {
    return { ok: false, reason: "corrupt", marker: "corrupt" }
  }
  return { ok: false, reason: "unsupported-version", marker: "unsupported-version" }
}

test("property storage-unsupported-version-refusal — invalid/unsupported versions and layouts refused", async () => {
  const seen = { ok: 0, corrupt: 0, unsupported: 0, noWrite: 0 }
  const versionArb = fc.record({
    target: fc.constantFrom(...VERSION_TARGETS),
    label: fc.constantFrom(...VERSION_CASES.map((entry) => entry.label)),
  })
  const examples = [
    { target: "artifact-put", label: "future" },
    { target: "artifact-put", label: "missing" },
    { target: "artifact-put", label: "number" },
    { target: "artifact-read", label: "old" },
    { target: "artifact-read", label: "valid" },
    { target: "receipt-put", label: "future" },
    { target: "receipt-put", label: "missing" },
    { target: "receipt-put", label: "valid" },
    { target: "manifest-put", label: "future" },
    { target: "manifest-put", label: "missing" },
    { target: "manifest-put", label: "valid" },
    { target: "manifest-read", label: "future" },
    { target: "manifest-read", label: "missing" },
    { target: "manifest-read", label: "valid" },
  ]
  const validManifest = () => ({
    layout_version: "1.0.0",
    kind: "review-packet",
    run_id: FIXED_RUN_ID,
    status: "completed",
    collection_status: "complete",
    created_at: "2026-12-19T00:00:00.000Z",
    policy_digest: `sha256:${HEX("a")}`,
    subject_reviewed_digest: `sha256:${HEX("b")}`,
    packet: {
      ref: "packet.json",
      exact_byte_digest: `sha256:${HEX("c")}`,
      canonical_json_digest: `sha256:${HEX("d")}`,
    },
    receipts: [],
  })
  await runStorageInvariant(
    "storage-unsupported-version-refusal",
    versionArb,
    (input) => {
      const version = versionCaseByLabel.get(input.label)
      const expected = expectedVersionOutcome(input.target, input.label)
      withTempProject(({ project }) => {
        if (input.target === "artifact-put") {
          const value = { payload: 1 }
          if (version.present) value.schema_version = version.value
          const put = putRecord({
            project,
            kind: "artifact",
            runId: FIXED_RUN_ID,
            ref: "versioned.json",
            value,
          })
          assert.equal(put.ok, expected.ok, JSON.stringify({ input, put }))
          if (!expected.ok) {
            assert.equal(put.reason, expected.reason)
            assert.equal(put.marker, expected.marker)
            assert.equal(existsSync(join(project, ARTIFACT_DIR, "versioned.json")), false)
            seen.noWrite += 1
          }
        } else if (input.target === "artifact-read") {
          const value = { payload: 1 }
          if (version.present) value.schema_version = version.value
          writeProjectFile(project, `${ARTIFACT_DIR}/versioned.json`, JSON.stringify(value))
          const got = getRecord({
            project,
            kind: "artifact",
            runId: FIXED_RUN_ID,
            ref: "versioned.json",
          })
          assert.equal(got.ok, expected.ok, JSON.stringify({ input, got }))
          if (!expected.ok) {
            assert.equal(got.reason, expected.reason)
            assert.equal(got.marker, expected.marker)
          }
        } else if (input.target === "receipt-put") {
          let value = { id: "receipt-1", payload: 1 }
          if (input.label === "valid") {
            value = clone(VALID_RECEIPT)
          } else if (version.present) {
            value.schema_version = version.value
          }
          const put = putRecord({
            project,
            kind: "receipt",
            runId: FIXED_RUN_ID,
            ref: "receipt.json",
            value,
          })
          assert.equal(put.ok, expected.ok, JSON.stringify({ input, put }))
          if (!expected.ok) {
            assert.equal(put.reason, expected.reason)
            assert.equal(put.marker, expected.marker)
            assert.equal(existsSync(join(project, RECEIPT_DIR, "receipt.json")), false)
            seen.noWrite += 1
          }
        } else if (input.target === "manifest-put") {
          let value
          if (input.label === "valid") {
            value = validManifest()
          } else {
            value = {}
            if (version.present) value.layout_version = version.value
          }
          const put = putRecord({
            project,
            kind: "manifest",
            runId: FIXED_RUN_ID,
            value,
          })
          assert.equal(put.ok, expected.ok, JSON.stringify({ input, put }))
          if (!expected.ok) {
            assert.equal(put.reason, expected.reason)
            assert.equal(put.marker, expected.marker)
            assert.equal(
              existsSync(join(project, `.peritia/evidence/runs/${FIXED_RUN_ID}/manifest.json`)),
              false,
            )
            seen.noWrite += 1
          }
        } else {
          let value
          if (input.label === "valid") {
            value = validManifest()
          } else {
            value = {}
            if (version.present) value.layout_version = version.value
          }
          writeProjectFile(
            project,
            `.peritia/evidence/runs/${FIXED_RUN_ID}/manifest.json`,
            JSON.stringify(value),
          )
          const got = getRecord({
            project,
            kind: "manifest",
            runId: FIXED_RUN_ID,
          })
          assert.equal(got.ok, expected.ok, JSON.stringify({ input, got }))
          if (!expected.ok) {
            assert.equal(got.reason, expected.reason)
            assert.equal(got.marker, expected.marker)
          }
        }
        if (expected.ok) seen.ok += 1
        else if (expected.reason === "corrupt") seen.corrupt += 1
        else seen.unsupported += 1
        return true
      })
      return true
    },
    examples,
    () => {
      assert.ok(seen.ok > 0 && seen.corrupt > 0 && seen.unsupported > 0 && seen.noWrite > 0)
    },
  )
})

// --- property: cleanup planning/approval/protection and isolation -----------

const CLEANUP_POOL = [
  ".peritia/cache",
  ".peritia/cache/c0.json",
  ".peritia/cache/.peritia-tmp-a",
  `${ARTIFACT_DIR}/.peritia-tmp-b`,
  `.peritia/evidence/runs/${FIXED_RUN_ID}`,
  `${ARTIFACT_DIR}/keep.json`,
]
const CLEANUP_FILES = [
  { path: ".peritia/cache/c0.json", lifecycle: "cache" },
  { path: ".peritia/cache/c1.json", lifecycle: "cache" },
  { path: ".peritia/cache/.peritia-tmp-a", lifecycle: "temporary" },
  { path: `${ARTIFACT_DIR}/.peritia-tmp-b`, lifecycle: "temporary" },
  { path: `${ARTIFACT_DIR}/keep.json`, lifecycle: "operational" },
]

function isProtectedPath(path, entries) {
  return entries.some((entry) => path === entry || path.startsWith(`${entry}/`))
}

function expectedCleanup(entries) {
  const candidates = []
  const retained = []
  for (const file of CLEANUP_FILES) {
    const deletable =
      (file.lifecycle === "cache" || file.lifecycle === "temporary") &&
      !isProtectedPath(file.path, entries)
    if (deletable) candidates.push(file.path)
    else retained.push(file.path)
  }
  candidates.sort()
  retained.sort()
  return { candidates, retained }
}

test("property storage-cleanup-approval-protection — dry-run, approval, stale plan and protection", async () => {
  const seen = {
    listTypes: new Set(),
    deleted: 0,
    approvalRefused: 0,
    staleRefused: 0,
    protectedRetained: 0,
    plans: 0,
  }
  const cleanupArb = fc.record({
    listType: fc.constantFrom("references", "pinned", "active", "legacy"),
    protection: fc.uniqueArray(fc.constantFrom(...CLEANUP_POOL), { maxLength: 4 }),
  })
  const examples = [
    { listType: "references", protection: [] },
    { listType: "pinned", protection: [".peritia/cache/c0.json"] },
    { listType: "active", protection: [".peritia/cache"] },
    { listType: "legacy", protection: [`.peritia/evidence/runs/${FIXED_RUN_ID}`] },
    { listType: "references", protection: [`${ARTIFACT_DIR}/keep.json`] },
  ]
  await runStorageInvariant(
    "storage-cleanup-approval-protection",
    cleanupArb,
    (spec) => {
      withTempProject(({ project, outside }) => {
        for (const file of CLEANUP_FILES) {
          writeProjectFile(project, file.path, `${JSON.stringify({ path: file.path })}\n`)
        }
        writeProjectFile(project, ".peritia/profile.json", '{"version":1}\n')
        writeProjectFile(project, "src/keep.txt", "keep\n")
        const before = snapshotTree(project)
        const protectionArg = { [spec.listType]: spec.protection }
        const expected = expectedCleanup(spec.protection)

        const plan = planCleanup({ project, ...protectionArg })
        assert.equal(plan.ok, true, JSON.stringify(plan))
        assert.equal(plan.dryRun, true)
        assert.equal(plan.wrote, false)
        assert.equal(plan.scanned, CLEANUP_FILES.length)
        assert.deepEqual(plan.candidates, expected.candidates)
        assert.deepEqual(plan.retained, expected.retained)
        assert.match(plan.planDigest, /^sha256:[0-9a-f]{64}$/)
        assert.deepEqual(snapshotTree(project), before)
        assert.deepEqual(snapshotTree(outside).size, 0)

        const unapproved = applyCleanupPlan({ project, plan, ...protectionArg, approved: false })
        resolveError(unapproved, "approval-required", "approval-required")
        assert.equal(unapproved.wrote, false)
        assert.deepEqual(unapproved.deleted, [])
        assert.deepEqual(snapshotTree(project), before)
        seen.approvalRefused += 1

        const stale = applyCleanupPlan({
          project,
          plan: { planDigest: `sha256:${HEX("f")}` },
          ...protectionArg,
          approved: true,
        })
        resolveError(stale, "plan-stale", "plan-stale")
        assert.equal(stale.wrote, false)
        assert.deepEqual(stale.deleted, [])
        assert.deepEqual(snapshotTree(project), before)
        seen.staleRefused += 1

        const applied = applyCleanupPlan({ project, plan, ...protectionArg, approved: true })
        assert.equal(applied.ok, true, JSON.stringify(applied))
        assert.deepEqual(applied.deleted, expected.candidates)
        assert.equal(applied.wrote, expected.candidates.length > 0)
        assert.deepEqual(applied.retained, expected.retained)
        for (const candidate of expected.candidates) {
          assert.equal(existsSync(join(project, candidate)), false, candidate)
        }
        for (const kept of expected.retained) {
          assert.equal(existsSync(join(project, kept)), true, kept)
        }
        assert.equal(existsSync(join(project, ".peritia/profile.json")), true)
        assert.equal(existsSync(join(project, "src/keep.txt")), true)
        assert.deepEqual(snapshotTree(outside).size, 0)
        if (expected.candidates.length > 0) {
          seen.deleted += expected.candidates.length
          const repeated = applyCleanupPlan({ project, plan, ...protectionArg, approved: true })
          resolveError(repeated, "plan-stale", "plan-stale")
        } else {
          const repeated = applyCleanupPlan({ project, plan, ...protectionArg, approved: true })
          assert.equal(repeated.ok, true, JSON.stringify(repeated))
          assert.equal(repeated.wrote, false)
        }
        for (const file of CLEANUP_FILES) {
          if (
            (file.lifecycle === "cache" || file.lifecycle === "temporary") &&
            expected.retained.includes(file.path)
          ) {
            seen.protectedRetained += 1
          }
        }
        seen.listTypes.add(spec.listType)
        seen.plans += 1
        return true
      })
      return true
    },
    examples,
    () => {
      assert.ok(seen.deleted > 0 && seen.protectedRetained > 0)
      assert.ok(seen.approvalRefused > 0 && seen.staleRefused > 0 && seen.plans > 0)
      assert.deepEqual([...seen.listTypes].sort(), ["active", "legacy", "pinned", "references"])
    },
  )
})

// --- stored packet tamper and version refusals ------------------------------

test("stored review packet tamper, unsupported layout/version and receipt lineage are refused", () => {
  withTempProject(({ project, outside }) => {
    const packet = clone(HEALTHY.packet)
    const published = publishReviewPacket({
      project,
      packet,
      runId: FIXED_RUN_ID,
      collectionStatus: "complete",
    })
    assert.equal(published.ok, true, JSON.stringify(published))
    const packetFile = join(project, ARTIFACT_DIR, "packet.json")
    const manifestFile = join(project, `.peritia/evidence/runs/${FIXED_RUN_ID}/manifest.json`)
    const receiptFile = join(project, RECEIPT_DIR, `${packet.evidence[0].id}.json`)
    const goodPacket = readFileSync(packetFile)
    const goodManifest = readFileSync(manifestFile)
    const goodReceipt = readFileSync(receiptFile)

    const tamperPacket = clone(packet)
    tamperPacket.id = `${packet.id}-tampered`
    writeFileSync(packetFile, JSON.stringify(tamperPacket, null, 2) + "\n")
    resolveError(
      loadStoredReviewPacket({ project, reference: `${FIXED_RUN_ID}/packet.json` }),
      "digest-mismatch",
      "corrupt",
    )

    const unsupportedPacket = clone(packet)
    unsupportedPacket.schema_version = "2.0.0"
    writeFileSync(packetFile, JSON.stringify(unsupportedPacket, null, 2) + "\n")
    resolveError(
      loadStoredReviewPacket({ project, reference: `${FIXED_RUN_ID}/packet.json` }),
      "unsupported-version",
      "unsupported-version",
    )

    writeFileSync(packetFile, goodPacket)
    const tamperReceipt = clone(packet.evidence[0])
    tamperReceipt.id = `${tamperReceipt.id}-tampered`
    writeFileSync(receiptFile, JSON.stringify(tamperReceipt, null, 2) + "\n")
    resolveError(
      loadStoredReviewPacket({ project, reference: `${FIXED_RUN_ID}/packet.json` }),
      "digest-mismatch",
      "corrupt",
    )
    writeFileSync(receiptFile, goodReceipt)

    const unsupportedManifest = JSON.parse(goodManifest.toString("utf8"))
    unsupportedManifest.layout_version = "2.0.0"
    writeFileSync(manifestFile, JSON.stringify(unsupportedManifest, null, 2) + "\n")
    resolveError(
      loadStoredReviewPacket({ project, reference: `${FIXED_RUN_ID}/packet.json` }),
      "unsupported-version",
      "unsupported-layout-version",
    )

    const wrongPolicy = JSON.parse(goodManifest.toString("utf8"))
    wrongPolicy.policy_digest = ZERO_DIGEST
    assert.notEqual(wrongPolicy.policy_digest, packet.policy_digest)
    writeFileSync(manifestFile, JSON.stringify(wrongPolicy, null, 2) + "\n")
    resolveError(
      loadStoredReviewPacket({ project, reference: `${FIXED_RUN_ID}/packet.json` }),
      "invalid-lineage",
      "invalid-lineage",
    )

    writeFileSync(manifestFile, goodManifest)
    writeFileSync(packetFile, goodPacket)
    const loaded = loadStoredReviewPacket({
      project,
      reference: `${FIXED_RUN_ID}/packet.json`,
    })
    assert.equal(loaded.ok, true, JSON.stringify(loaded))
    assert.deepEqual(loaded.packet, packet)
    assert.deepEqual(snapshotTree(outside).size, 0)
  })
})

// --- seed/run budgets, deep controls and fixture isolation ------------------

test("storage property seeds, budgets, deep-mode control and no script/CI wiring are explicit", () => {
  assert.equal(fc.__version, BASELINE.tooling.version)
  assert.deepEqual(resolveRunBudget({}), {
    deep: false,
    defaultBudgetMs: DEFAULT_BUDGET_MS,
    budgetMs: DEFAULT_BUDGET_MS,
  })
  assert.equal(resolveRunBudget({ [DEEP_ENV]: DEEP_VALUE }).deep, true)
  assert.equal(resolveRunBudget({ [DEEP_ENV]: "true" }).deep, false)
  assert.equal(resolveRunBudget({ [DEEP_ENV]: "0" }).deep, false)
  const pkg = JSON.parse(readFileSync(join(REPO, "package.json"), "utf8"))
  for (const command of Object.values(pkg.scripts)) {
    assert.doesNotMatch(command, /PERITIA_PROPERTY_DEEP|fast-check|Stryker/i)
  }
  const workflow = readFileSync(join(REPO, ".github/workflows/skills.yml"), "utf8")
  assert.doesNotMatch(workflow, /PERITIA_PROPERTY_DEEP|fast-check|Stryker/i)
  for (const entry of Object.values(STORAGE_INVARIANTS)) {
    assert.ok(entry.defaultRuns > 0)
    assert.ok(entry.defaultRuns < entry.deepRuns)
    assert.ok(entry.seed > 0)
  }
  assert.equal(SHRINK_CONTROL.defaultRuns < SHRINK_CONTROL.deepRuns, true)
})

test("fast-check control shrinking records a reproducible minimal storage counterexample", async () => {
  const property = fc.property(artifactValueArb, (value) => {
    withTempProject(({ project }) => {
      const first = putRecord({
        project,
        kind: "artifact",
        runId: FIXED_RUN_ID,
        ref: "control.json",
        value,
      })
      assert.equal(first.ok, true, JSON.stringify(first))
      const second = putRecord({
        project,
        kind: "artifact",
        runId: FIXED_RUN_ID,
        ref: "control.json",
        value,
      })
      const mutant =
        second.ok && second.status === "idempotent"
          ? { ...second, ok: false, status: "conflict", reason: "content-conflict", marker: "conflict" }
          : second
      assert.equal(second.status, "idempotent")
      assert.equal(mutant.status, "idempotent", "seeded idempotence-conflict mutant must be rejected")
      return true
    })
    return true
  })
  const capture = async (options) => {
    try {
      await fc.assert(property, options)
      assert.fail("seeded storage mutant property unexpectedly passed")
    } catch (error) {
      return error.message
    }
  }
  const firstMessage = await capture({ seed: SHRINK_CONTROL.seed, numRuns: SHRINK_CONTROL.defaultRuns })
  const secondMessage = await capture({ seed: SHRINK_CONTROL.seed, numRuns: SHRINK_CONTROL.defaultRuns })
  assert.equal(firstMessage, secondMessage, "seeded failure must reproduce byte-identically")
  const seedMatch = firstMessage.match(/seed:\s*(\d+),\s*path:\s*"([^"]+)"/)
  assert.ok(seedMatch, firstMessage)
  const counterexampleMatch = firstMessage.match(/Counterexample:\s*(\[[^\n]*\])/)
  assert.ok(counterexampleMatch, firstMessage)
  const counterexample = JSON.parse(counterexampleMatch[1])[0]
  assert.equal(Number(seedMatch[1]), SHRINK_CONTROL.seed)
  assert.deepEqual(counterexample, SHRINK_CONTROL.expectedCounterexample)
  assert.match(firstMessage, /Shrunk \d+ time\(s\)/)

  const replayed = await capture({
    seed: SHRINK_CONTROL.seed,
    path: seedMatch[2],
    endOnFailure: true,
  })
  const replayMatch = replayed.match(/Counterexample:\s*(\[[^\n]*\])/)
  assert.ok(replayMatch, replayed)
  assert.deepEqual(JSON.parse(replayMatch[1])[0], counterexample)
  assert.match(replayed, /Shrunk 0 time\(s\)/)

  withTempProject(({ project }) => {
    const first = putRecord({
      project,
      kind: "artifact",
      runId: FIXED_RUN_ID,
      ref: "control.json",
      value: counterexample,
    })
    assert.equal(first.ok, true, JSON.stringify(first))
    const second = putRecord({
      project,
      kind: "artifact",
      runId: FIXED_RUN_ID,
      ref: "control.json",
      value: counterexample,
    })
    assert.equal(second.ok, true, JSON.stringify(second))
    assert.equal(second.status, "idempotent")
    assert.equal(second.wrote, false)
    const mutant = { ...second, ok: false, status: "conflict", reason: "content-conflict" }
    assert.notEqual(mutant.status, "idempotent")
    assert.deepEqual(readFileSync(join(project, ARTIFACT_DIR, "control.json")).toString("utf8"), JSON.stringify(counterexample, null, 2) + "\n")
  })
})

test("storage property fixtures are isolated, cleaned up and leave repository/global state untouched", () => {
  assert.equal(activeRoots.size, 0, [...activeRoots].join(", "))
  assert.equal(existsSync(join(REPO, ".peritia")), initialRepoPeritia)
  assert.equal(existsSync(join(REPO, ".stryker-tmp")), false)
})
