import { test } from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

import { CODES, REQUIRED, stateOf, observe, OBSERVATION_SCHEMA_VERSION, OBSERVER } from "./harness-state.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const SCRIPT = join(HERE, "harness-state.mjs")
const FIXTURE_FILE = join(HERE, "fixtures", "observation-baseline.json")
const fixtureDoc = JSON.parse(readFileSync(FIXTURE_FILE, "utf8"))
const byId = new Map(fixtureDoc.cases.map((entry) => [entry.id, entry]))
const hasJust = spawnSync("just", ["--version"], { stdio: "ignore" }).status === 0

function resolveFiles(entry, seen = new Set()) {
  if (seen.has(entry.id)) throw new Error(`fixture cycle at ${entry.id}`)
  seen.add(entry.id)
  const base = entry.extends ? resolveFiles(byId.get(entry.extends), seen) : {}
  const files = { ...base, ...(entry.files ?? {}) }
  for (const rel of entry.remove ?? []) delete files[rel]
  return files
}

function materialize(entry, root = mkdtempSync(join(tmpdir(), "bootstrap-observe-"))) {
  for (const [rel, content] of Object.entries(resolveFiles(entry))) {
    const path = join(root, rel)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, content)
  }
  return root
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

function runCli(args, options = {}) {
  return spawnSync(process.execPath, [SCRIPT, ...args], {
    encoding: "utf8",
    ...options,
  })
}

test("the frozen baseline corpus has all ten required deterministic scenarios", () => {
  const ids = fixtureDoc.cases.map((entry) => entry.id)
  for (const id of [
    "empty",
    "project-no-harness",
    "ts-complete",
    "python-complete",
    "ts-partial",
    "competing-tools",
    "conflicting-choices",
    "ambiguous-stack",
    "existing-docs",
    "python-runtime-unavailable",
  ]) {
    assert.ok(ids.includes(id), `missing fixture ${id}`)
  }
  assert.equal(new Set(ids).size, ids.length)
  assert.equal(fixtureDoc.schema_version, "1.0.0")
})

test("every fixture preserves legacy stateOf behavior and matches the frozen observation", () => {
  for (const entry of fixtureDoc.cases) {
    const dir = materialize(entry)
    try {
      const legacy = stateOf(dir)
      for (const [key, value] of Object.entries(entry.expect.legacy)) {
        if (key === "smoke") {
          assert.equal(legacy.smoke.kind, value.kind, `${entry.id}: legacy.smoke.kind`)
          assert.equal(legacy.smoke.ok, value.ok, `${entry.id}: legacy.smoke.ok`)
        } else {
          assert.deepEqual(legacy[key], value, `${entry.id}: legacy.${key}`)
        }
      }
      const observation = observe(dir)
      assert.equal(observation.schema_version, OBSERVATION_SCHEMA_VERSION)
      assert.deepEqual(observation.producer, OBSERVER)
      assert.deepEqual(observation, entry.expect.observation, `${entry.id}: observation`)
      for (const capability of observation.capabilities) {
        assert.equal(capability.verification, "unknown")
        assert.equal(capability.enforcement, "unknown")
      }
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }
})

test("the observation separates observed/configured facts, ambiguity, conflicts, unsupported and unknowns", () => {
  const get = (id) => fixtureDoc.cases.find((entry) => entry.id === id).expect.observation
  const ts = get("ts-complete")
  assert.equal(ts.stack, "ts")
  assert.deepEqual(ts.profile, { runtime: "node", packageManager: "npm", workspaces: null })
  assert.deepEqual(ts.capabilities.find((c) => c.id === "linter").providers, [
    { id: "oxlint", observed: true, configured: true, evidence: ["dependency:oxlint", "file:.oxlintrc.json", "script:package.json#scripts"] },
  ])
  assert.equal(ts.capabilities.find((c) => c.id === "core").status, "present")
  assert.deepEqual(ts.unknowns, [])
  assert.deepEqual(ts.unsupported, [])

  const partial = get("ts-partial")
  const linter = partial.capabilities.find((c) => c.id === "linter")
  assert.equal(linter.status, "partial")
  assert.equal(linter.providers[0].observed, true)
  assert.equal(linter.providers[0].configured, false)

  const competing = get("competing-tools")
  assert.deepEqual(competing.unsupported.map((item) => item.id), ["tslint", "yarn"])
  assert.deepEqual(competing.unsupported.find((item) => item.id === "yarn").evidence, [
    "file:yarn.lock",
    "package.json#packageManager",
  ])
  assert.deepEqual(competing.conflicts, [])

  const conflicting = get("conflicting-choices")
  assert.deepEqual(conflicting.conflicts, ["package manager: npm, pnpm"])
  assert.equal(conflicting.capabilities.find((c) => c.id === "hooks").status, "present")

  const ambiguous = get("ambiguous-stack")
  assert.equal(ambiguous.stack, null)
  assert.deepEqual(ambiguous.ambiguity, {
    kind: "stack",
    markers: ["package.json", "pyproject.toml"],
    detail: "two stacks: package.json, pyproject.toml",
  })
  assert.deepEqual(ambiguous.capabilities, [])
  assert.deepEqual(ambiguous.unknowns.map((item) => item.code), ["ambiguous_stack"])

  const empty = get("empty")
  assert.equal(empty.stack, null)
  assert.deepEqual(empty.ambiguity, { kind: "stack", markers: [], detail: "no stack markers" })
  assert.deepEqual(empty.unknowns.map((item) => item.code), ["no_stack_markers"])

  const python = get("python-complete")
  assert.equal(python.stack, "python")
  assert.equal(python.profile, null)
  assert.equal(python.capabilities.find((c) => c.id === "linter").status, "absent")
  assert.deepEqual(python, get("python-runtime-unavailable"))
})

test("--json is deterministic across runs and temp roots, and legacy CLI output/exit stays compatible", () => {
  const entry = byId.get("ts-partial")
  const dirA = materialize(entry)
  const dirB = materialize(entry)
  try {
    const first = runCli(["--json", dirA])
    const second = runCli(["--json", dirA])
    const third = runCli(["--json", dirB])
    assert.equal(first.status, 0, first.stderr)
    assert.equal(first.stdout, second.stdout)
    assert.equal(first.stdout, third.stdout)
    assert.deepEqual(JSON.parse(first.stdout), observe(dirA))

    const legacy = runCli([dirA])
    assert.equal(legacy.status, 1)
    assert.match(legacy.stdout, /missing: \.oxlintrc\.json/)
    assert.match(legacy.stdout, /slots: core=template manifest=package\.json linter=oxlint /)
    assert.match(legacy.stdout, /\nstate: partial\n$/)

    const empty = materialize(byId.get("empty"))
    try {
      const emptyLegacy = runCli([empty])
      assert.equal(emptyLegacy.status, 2)
      assert.equal(emptyLegacy.stdout, "state: empty\n")
      assert.equal(CODES.empty, 2)
      assert.ok(REQUIRED.ts.length > 0)
    } finally {
      rmSync(empty, { recursive: true, force: true })
    }
  } finally {
    rmSync(dirA, { recursive: true, force: true })
    rmSync(dirB, { recursive: true, force: true })
  }
})

test("--scope inspects a safe relative component and rejects escapes/unknown flags/missing paths", () => {
  const root = mkdtempSync(join(tmpdir(), "bootstrap-scope-"))
  try {
    mkdirSync(join(root, "sub"), { recursive: true })
    writeFileSync(join(root, "pyproject.toml"), '[project]\nname = "root"\n')
    writeFileSync(join(root, "sub/package.json"), "{}")
    const rootObs = JSON.parse(runCli(["--json", root]).stdout)
    assert.equal(rootObs.stack, "python")
    assert.equal(rootObs.scope, ".")

    const scoped = runCli(["--json", "--scope", "sub", root])
    assert.equal(scoped.status, 0, scoped.stderr)
    const subObs = JSON.parse(scoped.stdout)
    assert.equal(subObs.scope, "sub")
    assert.equal(subObs.stack, "ts")
    assert.equal(subObs.profile.packageManager, "npm")

    for (const bad of [
      ["--json", "--scope", "../outside", root],
      ["--json", "--scope", "/tmp", root],
      ["--json", "--bogus", root],
      ["--json", "-x", root],
      ["--json", "--scope"],
      ["--json", root, "extra"],
    ]) {
      const result = runCli(bad)
      assert.equal(result.status, 2, `${bad.join(" ")}: ${result.stdout}${result.stderr}`)
    }

    const missingScope = runCli(["--json", "--scope", "missing", root])
    assert.equal(missingScope.status, 64)
    const missing = JSON.parse(missingScope.stdout)
    assert.equal(missing.readable, false)
    assert.equal(missing.scope, "missing")
    assert.deepEqual(missing.unknowns, [{ code: "unreadable_scope", detail: "cannot read missing" }])

    const missingRoot = runCli(["--json", join(root, "does-not-exist")])
    assert.equal(missingRoot.status, 64)
    const missingRootObs = JSON.parse(missingRoot.stdout)
    assert.equal(missingRootObs.readable, false)
    assert.equal(missingRootObs.ambiguity.kind, "scope")

    const locked = join(root, "locked")
    mkdirSync(locked, { recursive: true })
    writeFileSync(join(locked, "child.txt"), "secret\n")
    try {
      chmodSync(locked, 0o000)
      const denied = runCli(["--json", locked])
      assert.equal(denied.status, 64)
      const deniedObs = JSON.parse(denied.stdout)
      assert.equal(deniedObs.readable, false)
      assert.deepEqual(deniedObs.unknowns, [{ code: "unreadable_scope", detail: "cannot read ." }])
    } finally {
      chmodSync(locked, 0o755)
    }
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test("observation never executes repo scripts or mutates the tree; legacy smoke still does", () => {
  const files = resolveFiles(byId.get("ts-complete"))
  const marker = "executed-by-smoke"
  files.justfile = `smoke:\n    touch ${marker}\n`
  const dir = materialize(byId.get("ts-complete"))
  for (const [rel, content] of Object.entries(files)) {
    const path = join(dir, rel)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, content)
  }
  try {
    const before = treeDigest(dir)
    const observation = observe(dir)
    const cli = runCli(["--json", dir])
    assert.equal(cli.status, 0, cli.stderr)
    assert.deepEqual(JSON.parse(cli.stdout), observation)
    assert.equal(existsSync(join(dir, marker)), false)
    assert.equal(treeDigest(dir), before)
    assert.equal(observation.stack, "ts")

    if (hasJust) {
      const legacy = stateOf(dir)
      assert.equal(legacy.state, "complete")
      assert.equal(legacy.smoke.kind, "just")
      assert.equal(legacy.smoke.ok, true)
      assert.equal(existsSync(join(dir, marker)), true)

      rmSync(join(dir, marker))
      const after = treeDigest(dir)
      observe(dir)
      assert.equal(treeDigest(dir), after)
      assert.equal(existsSync(join(dir, marker)), false)
    }

    const source = readFileSync(SCRIPT, "utf8")
    assert.doesNotMatch(source, /node:https?|fetch\(|node:net/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test("python runtime unavailable keeps the legacy complete state while observation stays pure", () => {
  const dir = materialize(byId.get("python-runtime-unavailable"))
  try {
    const result = runCli([dir], { env: { ...process.env, PATH: "" } })
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /smoke: builtin \(python3 absent, syntax check skipped\)/)
    assert.match(result.stdout, /\nstate: complete\n$/)
    const observation = JSON.parse(runCli(["--json", dir], { env: { ...process.env, PATH: "" } }).stdout)
    assert.deepEqual(observation, byId.get("python-complete").expect.observation)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
