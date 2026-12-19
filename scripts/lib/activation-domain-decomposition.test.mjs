import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, relative, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"
import boundaryConfig from "../../.dependency-cruiser.mjs"
import * as activation from "../../src/capabilities/profiles/activation.ts"

// SPEC-0198 model-free decomposition evidence.
//
// Verifies the pure activation module import graph (allowed pure imports, no
// forbidden effects, no cycles, no empty/pass-through modules), exact barrel
// export parity against the frozen SPEC-0193 export surface, deterministic
// digest/apply/journal/recovery/lock/ownership behavior on fixed fixtures, and
// positive/negative fixtures for the strict capability-purity boundary rule
// using the pinned local dependency-cruiser binary. Every fixture lives under
// the OS temp directory, is removed in `finally`, and cleanup is asserted; no
// network, npx, model call or repository write is used.

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, "..", "..")
const fixture = JSON.parse(
  readFileSync(join(here, "fixtures", "activation-characterization.json"), "utf8"),
)
const barrelPath = "src/capabilities/profiles/activation.ts"
const activationDir = "src/capabilities/profiles/activation"
const pureModules = fixture.baseline.layout.pureModules
const frozenSurface = fixture.baseline.historical.activation
const FIXED = "2026-12-18T00:00:00.000Z"

const FORBIDDEN_EFFECT_IMPORTS =
  /^(?:node:)?(?:fs|fs\/promises|child_process|worker_threads|cluster|dgram|net|tls|http|http2|https|dns|os|process|readline|repl|vm|v8|inspector|async_hooks|diagnostics_channel|perf_hooks|timers|timers\/promises|module|wasi|sqlite|test|assert)(?:\/|$)/
const AMBIENT_TOKENS =
  /\bDate\.now\b|\bnew Date\b|\bMath\.random\b|\bprocess\.|\brandomUUID\b|\brandomBytes\b|\bfetch\s*\(/

function read(rel) {
  return readFileSync(join(repo, rel), "utf8")
}

function jsonClone(value) {
  return JSON.parse(JSON.stringify(value))
}

function moduleSpecifiers(source) {
  const specifiers = new Set()
  for (const match of source.matchAll(/from\s+["']([^"']+)["']/g)) specifiers.add(match[1])
  for (const match of source.matchAll(/^\s*import\s+["']([^"']+)["']/gm)) specifiers.add(match[1])
  for (const match of source.matchAll(/\bimport\s*\(\s*["']([^"']+)["']/g)) specifiers.add(match[1])
  return [...specifiers].sort()
}

function resolveSpecifier(fromRel, specifier) {
  if (!specifier.startsWith(".")) return null
  return relative(repo, resolve(repo, dirname(fromRel), specifier)).split(sep).join("/")
}

function walkTs(rel) {
  const out = []
  const visit = (dirRel) => {
    for (const entry of readdirSync(join(repo, dirRel), { withFileTypes: true })) {
      const child = `${dirRel}/${entry.name}`
      if (entry.isDirectory()) visit(child)
      else if (entry.isFile() && entry.name.endsWith(".ts")) out.push(child)
    }
  }
  visit(rel)
  return out.sort()
}

function parseModuleDeclarations(source) {
  const values = new Set()
  const types = new Set()
  for (const match of source.matchAll(/^export\s+const\s+([A-Za-z0-9_]+)/gm)) values.add(match[1])
  for (const match of source.matchAll(/^export\s+function\s+([A-Za-z0-9_]+)/gm)) values.add(match[1])
  for (const match of source.matchAll(/^export\s+type\s+([A-Za-z0-9_]+)/gm)) types.add(match[1])
  return { values, types }
}

function parseBarrelReexports(source, barrelRel) {
  const values = []
  const types = []
  const targets = new Set()
  for (const match of source.matchAll(
    /export\s+(type\s+)?\{([^}]*)\}\s+from\s+["']([^"']+)["']/g,
  )) {
    const resolved = resolveSpecifier(barrelRel, match[3])
    assert.ok(resolved, `barrel re-export ${match[3]} must be a relative module`)
    targets.add(resolved)
    const target = match[1] ? types : values
    for (const raw of match[2].split(",")) {
      const name = raw.trim()
      if (name) target.push({ name, resolved })
    }
  }
  return { values, types, targets }
}

test("pure activation modules form an effect-free acyclic graph with no pass-through modules", () => {
  assert.equal(pureModules.length, 10)
  assert.deepEqual(walkTs(activationDir), [...pureModules].sort())

  const allFiles = [barrelPath, ...pureModules]
  const graph = new Map()

  for (const rel of allFiles) {
    const source = read(rel)
    assert.doesNotMatch(source, AMBIENT_TOKENS, `${rel}: no ambient clock/random/process/fetch access`)
    assert.doesNotMatch(source, /\brequire\s*\(/, `${rel}: no CommonJS require`)
    const specifiers = moduleSpecifiers(source)
    const edges = []
    for (const specifier of specifiers) {
      assert.doesNotMatch(
        specifier,
        FORBIDDEN_EFFECT_IMPORTS,
        `${rel}: forbidden effect/ambient import ${specifier}`,
      )
      if (specifier.startsWith("node:")) {
        assert.equal(specifier, "node:crypto", `${rel}: only deterministic node:crypto is allowed`)
        continue
      }
      const resolved = resolveSpecifier(rel, specifier)
      assert.ok(resolved, `${rel}: import ${specifier} must be repository-relative`)
      assert.equal(existsSync(join(repo, resolved)), true, `${rel}: import ${specifier} must resolve`)
      assert.equal(
        resolved.startsWith(`${activationDir}/`) ||
          resolved === "src/capabilities/profiles/model.ts" ||
          resolved === "src/capabilities/profiles/resolver.ts",
        true,
        `${rel}: import ${specifier} resolved outside the pure activation/profiles boundary`,
      )
      edges.push(resolved)
    }
    graph.set(rel, edges)
    if (pureModules.includes(rel)) {
      const parsed = parseModuleDeclarations(source)
      assert.equal(parsed.values.size + parsed.types.size > 0, true, `${rel}: must define exports`)
      assert.doesNotMatch(
        source,
        /^\s*export\s+(?:type\s+)?\{[^}]*\}\s+from\s+/m,
        `${rel}: pure module must own behavior, not just re-export`,
      )
    }
  }

  // Every pure module is imported/re-exported by the compatibility barrel.
  const barrelTargets = new Set(graph.get(barrelPath))
  for (const rel of pureModules) assert.ok(barrelTargets.has(rel), `${rel}: must be re-exported by barrel`)

  // DFS cycle detection across the activation module graph.
  const state = new Map()
  const visit = (node, trail) => {
    if (state.get(node) === "done") return
    if (state.get(node) === "visiting") {
      assert.fail(`activation module import cycle: ${[...trail, node].join(" -> ")}`)
    }
    state.set(node, "visiting")
    for (const next of graph.get(node) ?? []) {
      if (graph.has(next)) visit(next, [...trail, node])
    }
    state.set(node, "done")
  }
  for (const rel of allFiles) visit(rel, [])

  // The barrel only re-exports; it owns no behavior.
  const barrelSource = read(barrelPath)
  assert.doesNotMatch(barrelSource, /^export\s+(?:type\s+)?(?:const|function|class)\s/m)
})

test("compatibility barrel re-exports exactly the frozen export surface from declared modules", () => {
  const barrelSource = read(barrelPath)
  const reexports = parseBarrelReexports(barrelSource, barrelPath)
  const declarations = new Map(pureModules.map((rel) => [rel, parseModuleDeclarations(read(rel))]))

  const seenValues = new Set()
  for (const entry of reexports.values) {
    assert.equal(seenValues.has(entry.name), false, `duplicate barrel value export ${entry.name}`)
    seenValues.add(entry.name)
    const declared = declarations.get(entry.resolved)
    assert.ok(declared, `${entry.name} must be re-exported from a declared pure module`)
    assert.equal(declared.values.has(entry.name), true, `${entry.name} must be declared by ${entry.resolved}`)
  }
  const seenTypes = new Set()
  for (const entry of reexports.types) {
    assert.equal(seenTypes.has(entry.name), false, `duplicate barrel type export ${entry.name}`)
    seenTypes.add(entry.name)
    const declared = declarations.get(entry.resolved)
    assert.ok(declared, `${entry.name} must be re-exported from a declared pure module`)
    assert.equal(declared.types.has(entry.name), true, `${entry.name} must be declared by ${entry.resolved}`)
  }

  const frozenValues = [...frozenSurface.constants, ...frozenSurface.functions].sort()
  assert.deepEqual([...seenValues].sort(), frozenValues)
  assert.deepEqual([...seenTypes].sort(), [...frozenSurface.types].sort())
  assert.equal(frozenValues.length, 45)
  assert.equal(seenTypes.size, 52)
  assert.deepEqual(Object.keys(activation).sort(), frozenValues)
  assert.deepEqual(Object.keys(activation).sort(), fixture.baseline.runtimeExports[barrelPath])
  for (const [name, expected] of Object.entries(fixture.baseline.wireContract.constants)) {
    assert.equal(activation[name], expected, `wire constant ${name}`)
  }
})

test("pure activation digest, apply, recovery, lock and ownership behavior stays deterministic", () => {
  for (const item of fixture.snapshots.digest) {
    assert.equal(activation.activationDigest(item.input), item.expected, item.name)
    assert.equal(
      activation.activationDigest(jsonClone(item.input)),
      activation.activationDigest(jsonClone(item.input)),
    )
  }

  const create = fixture.snapshots.pureApply.create
  const first = activation.evaluateActivationApply(jsonClone(create.input))
  const second = activation.evaluateActivationApply(jsonClone(create.input))
  assert.deepEqual(first, second, "apply decision must be deterministic")
  assert.deepEqual(jsonClone(first), create.expected)
  assert.equal(first.decision, "apply")
  const backupBase = { ...first.transaction.backup }
  delete backupBase.digest
  assert.equal(first.transaction.backup.digest, activation.activationDigest(backupBase))
  const receiptBase = { ...first.transaction.receipt }
  delete receiptBase.digest
  assert.equal(first.transaction.receipt.digest, activation.activationDigest(receiptBase))

  for (const key of ["verified", "recoveryRequired"]) {
    const item = fixture.snapshots.recovery[key]
    const recovered = activation.classifyActivationRecovery(jsonClone(item.input))
    assert.deepEqual(jsonClone(recovered), item.expected, `recovery ${key}`)
    assert.deepEqual(
      activation.classifyActivationRecovery(jsonClone(item.input)),
      recovered,
      `recovery ${key} deterministic`,
    )
  }

  for (const item of fixture.snapshots.lock.classificationCases) {
    const classification = activation.classifyActivationLockObservation(jsonClone(item.input))
    assert.equal(classification.state, item.expected.state, item.name)
    assert.equal(classification.action, item.expected.action, item.name)
    assert.equal(classification.refusal, item.expected.refusal, item.name)
    assert.equal(classification.mayBreakLiveLock, false, item.name)
    assert.deepEqual(
      activation.classifyActivationLockObservation(jsonClone(item.input)),
      classification,
      `${item.name} deterministic`,
    )
  }

  const wire = fixture.snapshots.pureApply.wire
  assert.deepEqual(
    activation.managedTargetsFromPrior(wire.receipt, wire.backup),
    fixture.snapshots.ownership.managedTargetsFromPrior.applied,
  )
  assert.deepEqual(
    activation.rollbackTargetsFromState(wire.receipt, wire.backup),
    fixture.snapshots.ownership.rollbackTargetsFromState.receiptAndBackup,
  )

  const prepared = activation.buildActivationJournal({
    createdAt: FIXED,
    receipt: jsonClone(wire.receipt),
    backup: jsonClone(wire.backup),
    phase: "prepared",
    previous: { receipt: null, backup: null },
  })
  assert.deepEqual(jsonClone(prepared), fixture.snapshots.journal.prepared)
  assert.equal(prepared.phase, "prepared")
  assert.equal(
    activation.withActivationJournalPhase(prepared, "applied").digest,
    fixture.snapshots.journal.phaseDigests.applied,
  )
})

function findPinnedDependencyCruiser() {
  let dir = repo
  while (true) {
    const candidate = join(dir, "node_modules", "dependency-cruiser", "bin", "dependency-cruiser.mjs")
    if (existsSync(candidate)) return candidate
    const parent = dirname(dir)
    if (parent === dir) break
    dir = parent
  }
  throw new Error(
    `pinned local dependency-cruiser was not found under node_modules from ${repo}; run npm ci --ignore-scripts --no-audit --no-fund`,
  )
}

function writeFixture(root, files) {
  for (const [rel, text] of Object.entries(files)) {
    const full = join(root, rel)
    mkdirSync(dirname(full), { recursive: true })
    writeFileSync(full, text)
  }
}

function boundaryFixtureFiles(overrides = {}) {
  return {
    ".dependency-cruiser.mjs": read(".dependency-cruiser.mjs"),
    "tsconfig.json": read("tsconfig.json"),
    "package.json": '{"type":"module"}\n',
    "src/kernel/contracts/markdown.ts": "export const parse = 1\n",
    "src/capabilities/profiles/model.ts":
      'import { parse } from "../../kernel/contracts/markdown.ts"\nexport const model = parse\n',
    "src/capabilities/profiles/resolver.ts":
      'import { model } from "./model.ts"\nexport const resolved = model\n',
    "src/capabilities/profiles/activation/model.ts":
      'import { createHash } from "node:crypto"\nimport { resolved } from "../resolver.ts"\nexport const digest = createHash(resolved)\n',
    "scripts/lib/domain.mjs": "export const domain = 1\n",
    "bin/peritia.mjs": "export const cli = true\n",
    "skills/example/scripts/helper.mjs": "export const helper = 1\n",
    ...overrides,
  }
}

function runBoundary(dcBin, cwd) {
  return spawnSync(
    process.execPath,
    [dcBin, "--config", ".dependency-cruiser.mjs", "src", "scripts", "bin", "skills"],
    { cwd, encoding: "utf8" },
  )
}

function combined(result) {
  return `${result.stdout ?? ""}${result.stderr ?? ""}`
}

test("capability-purity boundary rule is strict and rejects effect/adapter/script/CLI/skill imports", () => {
  const rules = boundaryConfig.forbidden
  const names = rules.map((rule) => rule.name)
  assert.equal(new Set(names).size, names.length, "boundary rule names must be unique")
  for (const rule of rules) assert.equal(rule.severity, "error", `${rule.name} must be a strict error`)
  for (const required of [
    "kernel-purity",
    "kernel-inward-only",
    "capability-purity",
    "cli-library-confinement",
    "no-circular",
    "domain-no-eval-lab",
    "debt-eval-economics-lab",
    "debt-review-enforcement-e3-verdict",
    "skill-scripts-self-contained",
    "repo-runtime-no-skills",
    "debt-implementation-receipt-bootstrap-operational",
  ]) {
    assert.ok(names.includes(required), `required boundary rule ${required} must remain present`)
  }
  const purity = rules.find((rule) => rule.name === "capability-purity")
  assert.equal(purity.from.path, "^src/capabilities/")
  assert.deepEqual(purity.to.pathNot, [
    "^src/capabilities/",
    "^src/kernel/",
    "^crypto$",
    "^node:crypto$",
  ])
  assert.equal(boundaryConfig.options.parser, "swc")
  assert.deepEqual(boundaryConfig.options.tsConfig, { fileName: "tsconfig.json" })

  const dcBin = findPinnedDependencyCruiser()
  const root = mkdtempSync(join(tmpdir(), "activation-domain-decomposition-boundary-"))
  try {
    const writeCase = (name, overrides = {}) => {
      const dir = join(root, name)
      writeFixture(dir, boundaryFixtureFiles(overrides))
      return dir
    }

    const positive = runBoundary(dcBin, writeCase("positive"))
    assert.equal(positive.status, 0, combined(positive))
    assert.match(combined(positive), /no dependency violations found/)

    const cases = [
      {
        name: "effect-fs",
        overrides: {
          "src/capabilities/profiles/activation/unsafe-effect.ts":
            'import { readFileSync } from "node:fs"\nexport const bad = readFileSync\n',
        },
        edge: "capability-purity: src/capabilities/profiles/activation/unsafe-effect.ts → fs",
      },
      {
        name: "adapter-import",
        overrides: {
          "src/adapters/activation/effect.ts": "export const effect = 1\n",
          "src/capabilities/profiles/activation/unsafe-adapter.ts":
            'import { effect } from "../../../adapters/activation/effect.ts"\nexport const bad = effect\n',
        },
        edge:
          "capability-purity: src/capabilities/profiles/activation/unsafe-adapter.ts → src/adapters/activation/effect.ts",
      },
      {
        name: "script-import",
        overrides: {
          "src/capabilities/profiles/activation/unsafe-script.ts":
            'import { domain } from "../../../../scripts/lib/domain.mjs"\nexport const bad = domain\n',
        },
        edge:
          "capability-purity: src/capabilities/profiles/activation/unsafe-script.ts → scripts/lib/domain.mjs",
      },
      {
        name: "cli-import",
        overrides: {
          "src/cli/errors.ts": "export const error = 1\n",
          "src/capabilities/profiles/activation/unsafe-cli.ts":
            'import { error } from "../../../cli/errors.ts"\nexport const bad = error\n',
        },
        edge:
          "capability-purity: src/capabilities/profiles/activation/unsafe-cli.ts → src/cli/errors.ts",
      },
      {
        name: "skill-import",
        overrides: {
          "src/capabilities/profiles/activation/unsafe-skill.ts":
            'import { helper } from "../../../../skills/example/scripts/helper.mjs"\nexport const bad = helper\n',
        },
        edge:
          "capability-purity: src/capabilities/profiles/activation/unsafe-skill.ts → skills/example/scripts/helper.mjs",
        rules: ["capability-purity", "repo-runtime-no-skills"],
      },
    ]

    for (const entry of cases) {
      const dir = writeCase(entry.name, entry.overrides)
      const result = runBoundary(dcBin, dir)
      const output = combined(result)
      assert.notEqual(result.status, 0, `${entry.name} fixture must fail the boundary gate`)
      assert.ok(output.includes(entry.edge), `${entry.name} must report ${entry.edge}: ${output}`)
      assert.doesNotMatch(
        output,
        /→\s+\.{1,2}\//,
        `${entry.name} must report resolved targets, not relative paths: ${output}`,
      )
      for (const rule of entry.rules ?? ["capability-purity"]) {
        assert.match(output, new RegExp(`\\berror ${rule}:`), `${entry.name} must report ${rule}: ${output}`)
      }
    }
  } finally {
    rmSync(root, { recursive: true, force: true })
    assert.equal(existsSync(root), false, "temporary boundary fixture must be cleaned up")
  }
})
