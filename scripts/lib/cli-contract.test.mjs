import test from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { spawnSync } from "node:child_process"
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, relative, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

// SPEC-0194 model-free golden CLI contract tests.
//
// The frozen fixture records the observable contract of bin/peritia.mjs at the
// SPEC-0194 baseline: help/version text, wrapper-owned exit-2 diagnostics,
// prototype-key rejection, dispatch/registry metadata and representative
// deterministic command outputs. Every test runs only with isolated OS temp
// workspaces and an isolated HOME/XDG/tmp environment, cleans up via t.after,
// makes no network/npx/model call and writes nothing into the repository or
// real user directories. Outputs are normalized only for the isolated temp
// workspace path, the repository path and package.json version; exit codes,
// stream selection, whitespace and error wording remain exact.

const here = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(here, "..", "..")
const REPO_REAL = realpathSync(REPO)
const CLI = join(REPO, "bin", "peritia.mjs")
// Active oracle is cli-contract-v2 (SPEC-0223 / ADR-0015). The historical
// cli-contract-v1 fixture stays byte-identical and SHA-256-pinned below.
const FIXTURE_PATH = join(here, "fixtures", "cli-contract-v2.json")
const FIXTURE_SHA256 = "eb7a1fbb4f4ef9da7721e8a8c27c1b27ec1f138d86d5d0f67605af0056318ba6"
const FIXTURE_V1_PATH = join(here, "fixtures", "cli-contract-v1.json")
const FIXTURE_V1_SHA256 = "1d48e35c5c4d68b20e491da9b06853166d89a56426b9a47eb9ab8be300b8f955"
const PACKAGE_JSON = JSON.parse(readFileSync(join(REPO, "package.json"), "utf8"))

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex")
}

function readFixture() {
  const raw = readFileSync(FIXTURE_PATH)
  return { raw, fixture: JSON.parse(raw.toString("utf8")) }
}

function readHistoricalFixture() {
  const raw = readFileSync(FIXTURE_V1_PATH)
  return { raw, fixture: JSON.parse(raw.toString("utf8")) }
}

function materialize(text, base) {
  return String(text).replaceAll("<BASE>", base)
}

function normalize(text, base, baseReal) {
  return String(text)
    .split(baseReal).join("<BASE>")
    .split(base).join("<BASE>")
    .split(REPO_REAL).join("<REPO>")
    .split(REPO).join("<REPO>")
}

function makeEnv(base, home) {
  const env = { ...process.env }
  for (const key of Object.keys(env)) {
    if (key.startsWith("OPENCODE") || key === "AI_AGENT" || key === "NODE_OPTIONS") {
      delete env[key]
    }
  }
  return {
    ...env,
    HOME: home,
    XDG_CONFIG_HOME: join(home, ".config"),
    XDG_DATA_HOME: join(home, ".local", "share"),
    XDG_CACHE_HOME: join(home, ".cache"),
    TMPDIR: join(base, "tmp"),
    LC_ALL: "C",
    LANG: "C",
    LC_MESSAGES: "C",
    TZ: "UTC",
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_CEILING_DIRECTORIES: base,
  }
}

function createWorkspace(t) {
  const base = mkdtempSync(join(tmpdir(), "peritia cli contract "))
  const baseReal = realpathSync(base)
  t.after(() => rmSync(base, { recursive: true, force: true }))
  const home = join(base, "home")
  mkdirSync(home, { recursive: true })
  mkdirSync(join(base, "tmp"), { recursive: true })
  const env = makeEnv(base, home)

  const skillRoot = join(base, "skills root")
  mkdirSync(join(skillRoot, "demo-skill"), { recursive: true })
  writeFileSync(
    join(skillRoot, "demo-skill", "SKILL.md"),
    "---\nname: demo-skill\ndescription: A compact test skill for the local CLI.\n---\n\n# Demo\n",
  )
  mkdirSync(join(base, "evals", "demo-skill", "fixtures", "1"), { recursive: true })
  writeFileSync(join(base, "evals", "demo-skill", "fixtures", "1", "README.md"), "fixture\n")
  writeFileSync(
    join(base, "evals", "demo-skill", "cases.md"),
    "# Evals\n\n1. **Demo case.**\n   - prompt: Do the demo.\n   - expect: Leaves the fixture alone.\n   - assert: unchanged README.md\n",
  )

  const brokenRoot = join(base, "broken root")
  mkdirSync(join(brokenRoot, "broken-skill"), { recursive: true })
  writeFileSync(join(brokenRoot, "broken-skill", "SKILL.md"), "no frontmatter here\n")

  mkdirSync(join(base, "project with spaces"), { recursive: true })
  mkdirSync(join(base, "empty project"), { recursive: true })
  mkdirSync(join(base, "init project with spaces"), { recursive: true })
  mkdirSync(join(base, "duplicate a"), { recursive: true })
  mkdirSync(join(base, "duplicate b"), { recursive: true })
  mkdirSync(join(base, "empty value project"), { recursive: true })

  const profileProject = join(base, "profile project")
  mkdirSync(join(profileProject, ".peritia"), { recursive: true })
  writeFileSync(
    join(profileProject, ".peritia", "profile.json"),
    `${JSON.stringify({ version: 1, name: "profile-project", extends: "core", hosts: ["opencode"] }, null, 2)}\n`,
  )

  const crate = join(base, "crate")
  mkdirSync(join(crate, "src"), { recursive: true })
  writeFileSync(
    join(crate, "Cargo.toml"),
    '[package]\nname = "probe"\nversion = "0.1.0"\nedition = "2021"\n',
  )
  writeFileSync(join(crate, "src", "main.rs"), "fn main() {}\n")

  const skillsDir = join(base, "skills dir")
  mkdirSync(join(skillsDir, "demo-skill"), { recursive: true })
  writeFileSync(
    join(skillsDir, "demo-skill", "SKILL.md"),
    "---\nname: demo-skill\ndescription: A compact test skill for the local CLI.\n---\n\n# Demo\n",
  )
  writeFileSync(
    join(base, "skills index.json"),
    `${JSON.stringify({ version: 1, scopes: { pipeline: { skills: ["demo-skill"] } } }, null, 2)}\n`,
  )

  copyFileSync(
    join(REPO, "contracts", "review", "fixtures", "healthy-diff.json"),
    join(base, "healthy copy.json"),
  )
  writeFileSync(
    join(base, "SPEC-0001-demo.md"),
    "---\nid: SPEC-0001\ntitle: Demo\nstatus: ready\npriority: low\nmilestone: V2.28.0\ncapabilities:\n  - evidence\ntask: TASK-1\nprofile: feature\nfiles:\n  - src/demo.txt\ntests:\n  - echo ok\n---\n\n# SPEC-0001: Demo\n\n## User Outcome\n\nDemo output exists.\n\n## Scope\n\n- The demo MUST write demo.txt.\n\n## Acceptance Criteria\n\n1. demo.txt contains demo.\n\n## Non-Goals\n\n- Nothing else.\n\n## Open Questions\n\nNone.\n",
  )

  return { base, baseReal, home, env }
}

function runNode(script, args, { cwd, env }) {
  return spawnSync(process.execPath, [script, ...args], { cwd, encoding: "utf8", env })
}

function runCase(workspace, args) {
  return runNode(
    CLI,
    args.map((arg) => materialize(arg, workspace.base)),
    { cwd: workspace.base, env: workspace.env },
  )
}

function runDirect(workspace, script, args) {
  return runNode(
    join(REPO, script),
    args.map((arg) => materialize(arg, workspace.base)),
    { cwd: workspace.base, env: workspace.env },
  )
}

function makeSentinel(t) {
  const dir = mkdtempSync(join(tmpdir(), "peritia cli sentinel "))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const log = join(dir, "spawns.jsonl")
  const preload = join(dir, "preload.mjs")
  writeFileSync(
    preload,
    `import { appendFileSync } from "node:fs"\nappendFileSync(${JSON.stringify(log)}, JSON.stringify(process.argv.slice(1)) + "\\n")\n`,
  )
  const importSpecifier = pathToFileURL(preload).href
  return {
    run(workspace, args, { cwd = workspace.base } = {}) {
      rmSync(log, { force: true })
      const env = { ...workspace.env, NODE_OPTIONS: `--import=${importSpecifier}` }
      const result = spawnSync(process.execPath, [CLI, ...args], { cwd, encoding: "utf8", env })
      const spawns = existsSync(log)
        ? readFileSync(log, "utf8")
            .trim()
            .split("\n")
            .filter(Boolean)
            .map((line) => JSON.parse(line))
        : []
      return { result, spawns }
    },
  }
}

function snapshotTree(dir) {
  const entries = []
  const walk = (current, rel) => {
    for (const entry of readdirSync(current, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      const full = join(current, entry.name)
      const name = rel ? `${rel}/${entry.name}` : entry.name
      if (entry.isDirectory()) {
        entries.push([name, "dir"])
        walk(full, name)
      } else {
        entries.push([name, "file", readFileSync(full, "utf8")])
      }
    }
  }
  walk(dir, "")
  return entries
}

function getPath(value, path) {
  let current = value
  for (const part of path.split(".")) {
    if (current === null || current === undefined) return undefined
    current = current[part]
  }
  return current
}

function assertJsonChecks(stdout, checks, label) {
  if (!checks || checks.length === 0) return
  const parsed = JSON.parse(stdout)
  for (const check of checks) {
    assert.deepEqual(getPath(parsed, check.path), check.value, `${label}: JSON path ${check.path}`)
  }
}

function collectHelpKeysFromGroups(fixture) {
  const keys = ["root"]
  for (const [name, entry] of Object.entries(fixture.groups.topLevel)) keys.push(entry.help ?? name)
  for (const noun of Object.values(fixture.groups.nouns)) {
    keys.push(noun.help)
    for (const verb of Object.values(noun.verbs)) keys.push(verb.help)
  }
  return keys.sort()
}

function assertNoVolatileStrings(value, path, forbidden) {
  if (typeof value === "string") {
    for (const item of forbidden) {
      assert.equal(value.includes(item), false, `${path} must not contain volatile value ${item}`)
    }
    assert.doesNotMatch(value, /\b20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/, `${path} must not contain an ISO timestamp`)
    return
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertNoVolatileStrings(item, `${path}[${index}]`, forbidden))
    return
  }
  if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      assertNoVolatileStrings(item, `${path}.${key}`, forbidden)
    }
  }
}

test("active cli-contract-v2 fixture is hash-pinned, complete, path/timestamp-free and v1 provenance stays byte-identical", () => {
  const { raw, fixture } = readFixture()
  assert.equal(sha256(raw), FIXTURE_SHA256, "frozen v2 fixture bytes must match the pinned sha256")
  assert.equal(fixture.schema, "cli-contract-v2")
  assert.equal(fixture.provenance.spec, "SPEC-0223")
  assert.equal(fixture.provenance.source, "bin/peritia.mjs")
  assert.equal(fixture.help.length, 45)
  assert.equal(fixture.provenance.helpTexts, fixture.help.length)
  const historical = readHistoricalFixture()
  assert.equal(sha256(historical.raw), FIXTURE_V1_SHA256, "historical v1 fixture bytes must stay unmodified")
  assert.equal(historical.fixture.schema, "cli-contract-v1")
  assert.equal(historical.fixture.help.length, 43)
  assert.equal(fixture.provenance.supersedes, "cli-contract-v1")
  assert.equal(fixture.provenance.previousFixture, "scripts/lib/fixtures/cli-contract-v1.json")
  assert.equal(fixture.provenance.previousFixtureSha256, FIXTURE_V1_SHA256)

  const helpKeys = fixture.help.map((entry) => entry.key)
  assert.equal(new Set(helpKeys).size, helpKeys.length, "help keys must be unique")
  assert.deepEqual([...helpKeys].sort(), collectHelpKeysFromGroups(fixture))
  for (const entry of fixture.help) {
    assert.equal(entry.status, 0)
    assert.equal(entry.stderr, "")
    assert.ok(entry.args.includes("--help"), `${entry.key} help must use --help`)
    assert.ok(entry.aliases.length >= 1, `${entry.key} must record a help alias`)
    assert.match(entry.stdout, /^Usage: peritia /)
    assert.equal(entry.stdout.endsWith("\n"), true)
  }

  for (const collection of [fixture.errors, fixture.goldenCases, fixture.parityCases]) {
    const ids = collection.map((entry) => entry.id)
    assert.equal(new Set(ids).size, ids.length, "case ids must be unique")
  }
  assert.equal(fixture.errors.length, 88)
  assert.equal(fixture.goldenCases.length, 12)
  assert.equal(fixture.parityCases.length, 39)

  const scriptTargets = new Set()
  for (const top of Object.values(fixture.groups.topLevel)) scriptTargets.add(top.forwardScript)
  for (const noun of Object.values(fixture.groups.nouns)) {
    for (const verb of Object.values(noun.verbs)) scriptTargets.add(verb.forwardScript)
  }
  for (const entry of [...fixture.goldenCases, ...fixture.parityCases]) {
    if (entry.directScript) scriptTargets.add(entry.directScript)
  }
  for (const script of scriptTargets) {
    assert.equal(existsSync(join(REPO, script)), true, `fixture target script must exist: ${script}`)
  }

  const forbidden = [
    tmpdir(),
    REPO,
    REPO_REAL,
    "/var/folders/",
    "/private/var/",
    "/Users/",
    "/tmp/",
    "\\Users\\",
  ].filter(Boolean)
  assertNoVolatileStrings(fixture, "fixture", forbidden)
  assert.ok(fixture.boundaries.paidOrModelCommands.some((item) => item.startsWith("eval run")))
  assert.ok(fixture.boundaries.unverified.some((item) => item.id === "signal-forwarding"))
  for (const entry of [...fixture.goldenCases, ...fixture.parityCases]) {
    assert.equal(entry.args.includes("--model"), false, `${entry.id} must not invoke a model option`)
    assert.equal(entry.args.includes("--judge"), false, `${entry.id} must not invoke judge mode`)
  }
})

test("cli-contract-v2 differs from historical v1 only by documented additive evidence help/registry/error/new cases and never rewrites v1", () => {
  const v2 = readFixture().fixture
  const v1 = readHistoricalFixture().fixture
  assert.equal(sha256(readHistoricalFixture().raw), FIXTURE_V1_SHA256)

  // Help: exactly the two additive verb help entries; only root and evidence text changed.
  const v1HelpByKey = new Map(v1.help.map((entry) => [entry.key, entry]))
  const v2HelpByKey = new Map(v2.help.map((entry) => [entry.key, entry]))
  const addedHelpKeys = v2.help
    .map((entry) => entry.key)
    .filter((key) => !v1HelpByKey.has(key))
    .sort()
  assert.deepEqual(addedHelpKeys, ["evidence export", "evidence inspect-bundle"])
  const documentedChangedHelp = new Set(["root", "evidence"])
  for (const entry of v1.help) {
    const next = v2HelpByKey.get(entry.key)
    assert.ok(next, `v1 help key ${entry.key} must remain in v2`)
    assert.deepEqual(next.args, entry.args)
    assert.deepEqual(next.aliases, entry.aliases)
    assert.equal(next.status, entry.status)
    assert.equal(next.stderr, entry.stderr)
    if (!documentedChangedHelp.has(entry.key)) {
      assert.deepEqual(next, entry, `v1 help entry ${entry.key} must be unchanged`)
    }
  }
  for (const key of addedHelpKeys) {
    const entry = v2HelpByKey.get(key)
    assert.equal(entry.status, 0)
    assert.equal(entry.stderr, "")
    assert.match(entry.stdout, /^Usage: peritia evidence /)
    const verb = key.split(" ")[1]
    assert.deepEqual(entry.args, ["evidence", verb, "--help"])
    assert.deepEqual(entry.aliases, [["evidence", verb, "-h"]])
  }

  // Errors: same count/ids; only evidence missing/unknown diagnostics changed (additive verb list).
  assert.equal(v2.errors.length, v1.errors.length)
  const changedErrorIds = []
  for (let index = 0; index < v1.errors.length; index += 1) {
    const before = v1.errors[index]
    const after = v2.errors[index]
    assert.equal(after.id, before.id)
    assert.deepEqual(after.args, before.args)
    assert.equal(after.status, before.status)
    assert.equal(after.stdout, before.stdout)
    assert.equal(after.noChild, before.noChild)
    if (JSON.stringify(after) !== JSON.stringify(before)) {
      changedErrorIds.push(before.id)
      assert.equal(before.args[0], "evidence")
      if (before.id === "evidence-missing-verb") {
        assert.match(after.stderr, /export or inspect-bundle/)
        assert.equal(
          before.stderr.replace("pending or context", "pending, context, export or inspect-bundle"),
          after.stderr,
        )
      } else {
        assert.match(after.stderr, /export, inspect-bundle/)
        assert.equal(
          before.stderr.replace("pending, context)", "pending, context, export, inspect-bundle)"),
          after.stderr,
        )
      }
    }
  }
  assert.deepEqual(changedErrorIds.sort(), [
    "evidence-missing-verb",
    "evidence-unknown-verb",
    "evidence-unsupported-verb-lint",
    "evidence-unsupported-verb-store",
  ])
  assert.match(v2.errors.find((entry) => entry.id === "evidence-missing-verb").stderr, /export or inspect-bundle/)
  assert.match(v2.errors.find((entry) => entry.id === "evidence-unknown-verb").stderr, /export, inspect-bundle/)

  // Golden and parity cases: existing cases unchanged; new parity cases appended only.
  assert.deepEqual(v2.goldenCases, v1.goldenCases)
  assert.deepEqual(v2.parityCases.slice(0, v1.parityCases.length), v1.parityCases)
  const addedParity = v2.parityCases.slice(v1.parityCases.length)
  assert.deepEqual(addedParity.map((entry) => entry.id).sort(), [
    "evidence-export-missing-source-json",
    "evidence-inspect-bundle-missing-path-json",
  ])
  for (const entry of addedParity) {
    assert.equal(entry.directScript, "scripts/evidence-bundle.mjs")
    assert.equal(entry.directArgs[0], entry.args[1])
    assert.equal(entry.args[0], "evidence")
    assert.equal(entry.args.includes("--model"), false)
    assert.equal(entry.args.includes("--judge"), false)
  }
  assert.deepEqual(v2.helpOverrides, v1.helpOverrides)
  assert.deepEqual(v2.version, v1.version)

  // Groups: top-level and other nouns unchanged; evidence gains exactly two verbs + effects.
  assert.deepEqual(v2.groups.topLevel, v1.groups.topLevel)
  for (const noun of Object.keys(v1.groups.nouns)) {
    if (noun !== "evidence") {
      assert.deepEqual(v2.groups.nouns[noun], v1.groups.nouns[noun], `noun ${noun} must be unchanged`)
    }
  }
  const v1Evidence = v1.groups.nouns.evidence
  const v2Evidence = v2.groups.nouns.evidence
  for (const [name, verb] of Object.entries(v1Evidence.verbs)) {
    assert.deepEqual(v2Evidence.verbs[name], verb, `existing evidence verb ${name} must be unchanged`)
  }
  assert.deepEqual(
    Object.keys(v2Evidence.verbs).filter((name) => !Object.hasOwn(v1Evidence.verbs, name)).sort(),
    ["export", "inspect-bundle"],
  )
  assert.deepEqual(v2Evidence.verbs.export, {
    forwardScript: "scripts/evidence-bundle.mjs",
    argvPrefix: ["export"],
    help: "evidence export",
  })
  assert.deepEqual(v2Evidence.verbs["inspect-bundle"], {
    forwardScript: "scripts/evidence-bundle.mjs",
    argvPrefix: ["inspect-bundle"],
    help: "evidence inspect-bundle",
  })
  assert.equal(v2Evidence.effects.export, "forward-explicit-write")
  assert.equal(v2Evidence.effects["inspect-bundle"], "forward-read-only")
  for (const name of Object.keys(v1Evidence.verbs)) {
    assert.equal(v2Evidence.effects[name], "forward-read-only", name)
  }
  assert.equal(v1Evidence.effects, undefined, "v1 historical fixture must stay unmodified")

  // Prototype-key diagnostics change only for the additive evidence verb list.
  const v1EvidenceNoun = v1.prototypeKeys.nouns.find((noun) => noun.noun === "evidence")
  const v2EvidenceNoun = v2.prototypeKeys.nouns.find((noun) => noun.noun === "evidence")
  assert.equal(v1EvidenceNoun.message.replace("context)", "context, export, inspect-bundle)"), v2EvidenceNoun.message)
  assert.deepEqual(
    v2.prototypeKeys.nouns.filter((noun) => noun.noun !== "evidence"),
    v1.prototypeKeys.nouns.filter((noun) => noun.noun !== "evidence"),
  )
  assert.deepEqual(
    { ...v1.prototypeKeys, nouns: undefined, format: undefined },
    { ...v2.prototypeKeys, nouns: undefined, format: undefined },
  )
})

test("help, help aliases, --help overrides and version match the frozen golden text without spawning a child", (t) => {
  const { fixture } = readFixture()
  const workspace = createWorkspace(t)
  const sentinel = makeSentinel(t)
  const before = snapshotTree(workspace.base)

  for (const entry of fixture.help) {
    for (const args of [entry.args, ...entry.aliases]) {
      const { result, spawns } = sentinel.run(workspace, args)
      assert.equal(result.status, entry.status, `${args.join(" ")} status`)
      assert.equal(result.stdout, entry.stdout, `${args.join(" ")} stdout`)
      assert.equal(result.stderr, entry.stderr, `${args.join(" ")} stderr`)
      assert.equal(spawns.length, 1, `${args.join(" ")} must not spawn a child`)
      assert.deepEqual(spawns[0], [CLI, ...args], `${args.join(" ")} spawn sentinel`)
    }
  }

  const helpByKey = new Map(fixture.help.map((entry) => [entry.key, entry]))
  for (const override of fixture.helpOverrides) {
    const expected = helpByKey.get(override.helpKey)
    assert.ok(expected, `${override.id} references a recorded help key`)
    const { result, spawns } = sentinel.run(workspace, override.args)
    assert.equal(result.status, 0, `${override.id} status`)
    assert.equal(result.stdout, expected.stdout, `${override.id} stdout`)
    assert.equal(result.stderr, "", `${override.id} stderr`)
    assert.equal(spawns.length, 1, `${override.id} must not spawn a child`)
    assert.deepEqual(spawns[0], [CLI, ...override.args], `${override.id} spawn sentinel`)
  }

  const versionStdout = fixture.version.stdoutTemplate.replace("<VERSION>", PACKAGE_JSON.version)
  for (const args of [...fixture.version.flags, ["--version", "extra"]]) {
    const { result, spawns } = sentinel.run(workspace, args)
    assert.equal(result.status, fixture.version.status, `${args.join(" ")} status`)
    assert.equal(result.stdout, versionStdout, `${args.join(" ")} stdout`)
    assert.equal(result.stderr, fixture.version.stderr, `${args.join(" ")} stderr`)
    assert.equal(spawns.length, 1, `${args.join(" ")} must not spawn a child`)
    assert.deepEqual(spawns[0], [CLI, ...args], `${args.join(" ")} spawn sentinel`)
  }

  assert.deepEqual(snapshotTree(workspace.base), before, "help/version must not write any file")
})

test("wrapper-owned invalid invocations exit 2 with exact stderr, empty stdout and no child spawn", (t) => {
  const { fixture } = readFixture()
  const workspace = createWorkspace(t)
  const sentinel = makeSentinel(t)
  const before = snapshotTree(workspace.base)

  for (const entry of fixture.errors) {
    assert.equal(entry.noChild, true)
    const { result, spawns } = sentinel.run(workspace, entry.args)
    assert.equal(result.status, entry.status, `${entry.id} status`)
    assert.equal(result.stdout, entry.stdout, `${entry.id} stdout must be empty`)
    assert.equal(result.stderr, normalize(result.stderr, workspace.base, workspace.baseReal), entry.stderr, `${entry.id} stderr`)
    assert.equal(spawns.length, 1, `${entry.id} must not spawn a child`)
    assert.deepEqual(spawns[0], [CLI, ...entry.args], `${entry.id} spawn sentinel`)
  }

  assert.deepEqual(snapshotTree(workspace.base), before, "wrapper-owned errors must not write any file")
})

test("prototype-key verbs are rejected as unknown verbs with exit 2 and no child across all dispatch tables", (t) => {
  const { fixture } = readFixture()
  const workspace = createWorkspace(t)
  const sentinel = makeSentinel(t)
  const before = snapshotTree(workspace.base)
  const proto = fixture.prototypeKeys

  const cases = []
  for (const noun of proto.nouns) {
    for (const key of proto.keys) {
      for (const template of proto.variants) {
        cases.push({ noun, key, args: template.map((part) => part.replace("<NOUN>", noun.noun).replace("<KEY>", key)) })
      }
    }
  }
  const nounsByNoun = new Map(proto.nouns.map((noun) => [noun.noun, noun]))
  for (const key of proto.keys) {
    for (const template of proto.extraVariants) {
      const args = template.map((part) => part.replace("<KEY>", key))
      cases.push({ noun: nounsByNoun.get(args[0]), key, args })
    }
  }

  for (const item of cases) {
    const message = item.noun.message.replace("<KEY>", item.key)
    const expectedStderr = proto.format.replace("<MESSAGE>", message)
    const { result, spawns } = sentinel.run(workspace, item.args)
    assert.equal(result.status, proto.status, `${item.args.join(" ")} status`)
    assert.equal(result.stdout, proto.stdout, `${item.args.join(" ")} stdout`)
    assert.equal(result.stderr, expectedStderr, `${item.args.join(" ")} stderr`)
    assert.equal(spawns.length, 1, `${item.args.join(" ")} must not spawn a child`)
    assert.deepEqual(spawns[0], [CLI, ...item.args], `${item.args.join(" ")} spawn sentinel`)
  }

  assert.deepEqual(snapshotTree(workspace.base), before, "prototype-key rejection must not write any file")
})

test("frozen golden outputs match current wrapper and direct legacy script parity", (t) => {
  const { fixture } = readFixture()
  const workspace = createWorkspace(t)

  for (const entry of fixture.goldenCases) {
    const args = entry.args.map((arg) => materialize(arg, workspace.base))
    const cwd = entry.cwd ? materialize(entry.cwd, workspace.base) : workspace.base
    const result = runNode(CLI, args, { cwd, env: workspace.env })
    assert.equal(result.status, entry.status, `${entry.id} status`)
    const normalizedStdout = normalize(result.stdout, workspace.base, workspace.baseReal)
    const normalizedStderr = normalize(result.stderr, workspace.base, workspace.baseReal)
    assert.equal(normalizedStdout, entry.stdout, `${entry.id} stdout drift`)
    assert.equal(normalizedStderr, entry.stderr, `${entry.id} stderr drift`)

    if (entry.directScript) {
      const direct = runNode(
        join(REPO, entry.directScript),
        entry.directArgs.map((arg) => materialize(arg, workspace.base)),
        { cwd, env: workspace.env },
      )
      assert.equal(result.status, direct.status, `${entry.id} direct status parity`)
      assert.equal(result.stdout, direct.stdout, `${entry.id} direct stdout parity`)
      assert.equal(result.stderr, direct.stderr, `${entry.id} direct stderr parity`)
    }
    assertJsonChecks(normalizedStdout, entry.jsonChecks, entry.id)

    for (const file of entry.createdFiles ?? []) {
      assert.equal(existsSync(materialize(file, workspace.base)), true, `${entry.id} must create ${file}`)
    }
    for (const file of entry.absentFiles ?? []) {
      assert.equal(existsSync(materialize(file, workspace.base)), false, `${entry.id} must not create ${file}`)
    }
  }

  // The three mutating init cases may create only the explicit project profile.
  assert.deepEqual(readdirSync(join(workspace.base, "init project with spaces")), [".peritia"])
  assert.deepEqual(readdirSync(join(workspace.base, "init project with spaces", ".peritia")), ["profile.json"])
  assert.deepEqual(readdirSync(join(workspace.base, "duplicate a")), [])
  assert.deepEqual(readdirSync(join(workspace.base, "duplicate b")), [".peritia"])
  assert.deepEqual(readdirSync(join(workspace.base, "duplicate b", ".peritia")), ["profile.json"])
  assert.deepEqual(readdirSync(join(workspace.base, "empty value project")), [".peritia"])
  assert.deepEqual(readdirSync(join(workspace.base, "empty value project", ".peritia")), ["profile.json"])
})

test("forwarded dispatch parity, passthrough options, JSON shapes, -- handling and exit codes match with isolated temp fixtures only", (t) => {
  const { fixture } = readFixture()
  const workspace = createWorkspace(t)
  const before = snapshotTree(workspace.base)
  const statuses = new Set()

  for (const entry of fixture.parityCases) {
    const args = entry.args.map((arg) => materialize(arg, workspace.base))
    const cwd = entry.cwd ? materialize(entry.cwd, workspace.base) : workspace.base
    const result = runNode(CLI, args, { cwd, env: workspace.env })
    statuses.add(result.status)
    assert.equal(result.status, entry.status, `${entry.id} status`)
    const normalizedStdout = normalize(result.stdout, workspace.base, workspace.baseReal)
    const normalizedStderr = normalize(result.stderr, workspace.base, workspace.baseReal)
    if (Object.hasOwn(entry, "stdout")) {
      assert.equal(normalizedStdout, entry.stdout, `${entry.id} stdout drift`)
    }
    if (Object.hasOwn(entry, "stderr")) {
      assert.equal(normalizedStderr, entry.stderr, `${entry.id} stderr drift`)
    }
    assertJsonChecks(normalizedStdout, entry.jsonChecks, entry.id)

    const directArgs = entry.directArgs.map((arg) => materialize(arg, workspace.base))
    const direct = runNode(join(REPO, entry.directScript), directArgs, {
      cwd: workspace.base,
      env: workspace.env,
    })
    assert.equal(result.status, direct.status, `${entry.id} direct status parity`)
    assert.equal(result.stdout, direct.stdout, `${entry.id} direct stdout parity`)
    assert.equal(result.stderr, direct.stderr, `${entry.id} direct stderr parity`)
  }

  assert.deepEqual([...statuses].sort((a, b) => a - b), [0, 1, 2, 64], "golden coverage must exercise 0/1/2/64 exits")
  assert.deepEqual(
    [...fixture.boundaries.exitCodesExercised].sort((a, b) => a - b),
    [0, 1, 2, 64],
  )
  assert.deepEqual(snapshotTree(workspace.base), before, "parity/refused/read-only cases must not write workspace files")
})

test("top-level init valid invocation matches the direct script on equivalent isolated projects", (t) => {
  const workspaceWrapper = createWorkspace(t)
  const workspaceDirect = createWorkspace(t)
  const args = ["--project", "<BASE>/init project with spaces", "--host", "opencode,claude", "--json"]
  const wrapper = runCase(workspaceWrapper, ["init", ...args])
  const direct = runDirect(workspaceDirect, "scripts/profile-init.mjs", args)
  assert.equal(wrapper.status, 0, wrapper.stderr)
  assert.equal(direct.status, 0, direct.stderr)
  assert.equal(wrapper.status, direct.status)
  assert.equal(wrapper.stderr, direct.stderr)
  const wrapperProfile = join(workspaceWrapper.base, "init project with spaces", ".peritia", "profile.json")
  const directProfile = join(workspaceDirect.base, "init project with spaces", ".peritia", "profile.json")
  assert.equal(existsSync(wrapperProfile), true)
  assert.equal(existsSync(directProfile), true)
  assert.deepEqual(JSON.parse(readFileSync(wrapperProfile, "utf8")), JSON.parse(readFileSync(directProfile, "utf8")))
  assert.equal(
    normalize(wrapper.stdout, workspaceWrapper.base, workspaceWrapper.baseReal),
    normalize(direct.stdout, workspaceDirect.base, workspaceDirect.baseReal),
  )
})

test("isolated temp workspace helper stays under OS tmp, not the repo, and can be cleaned up", (t) => {
  const workspace = createWorkspace(t)
  assert.equal(relative(tmpdir(), workspace.base).startsWith(".."), false)
  assert.equal(workspace.base.startsWith(REPO), false)
  assert.equal(existsSync(workspace.base), true)
  rmSync(workspace.base, { recursive: true, force: true })
  assert.equal(existsSync(workspace.base), false)
})

test("contract comparator and fixture hash fail on synthetic drift", () => {
  const { raw, fixture } = readFixture()
  const expected = fixture.help.find((entry) => entry.key === "root")
  const result = spawnSync(process.execPath, [CLI, ...expected.args], { encoding: "utf8" })
  assert.equal(result.status, 0)
  const compareText = (actual, frozen) => {
    assert.equal(actual, frozen, "frozen contract output drifted")
  }
  compareText(result.stdout, expected.stdout)

  const mutated = `${result.stdout.slice(0, -2)}!\n`
  assert.equal(mutated.length, result.stdout.length)
  assert.throws(() => compareText(mutated, expected.stdout), /frozen contract output drifted/)
  assert.equal(sha256(raw), FIXTURE_SHA256)
  assert.equal(sha256(readHistoricalFixture().raw), FIXTURE_V1_SHA256)
  assert.throws(() => {
    assert.equal(
      sha256(Buffer.concat([raw, Buffer.from("\n")])),
      FIXTURE_SHA256,
      "must match the pinned sha256",
    )
  }, /must match the pinned sha256/)
})
