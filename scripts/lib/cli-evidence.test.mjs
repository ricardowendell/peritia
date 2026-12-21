import test from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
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
import { fileURLToPath, pathToFileURL } from "node:url"
import { parseArgs } from "node:util"
import {
  EVIDENCE_HELP,
  EVIDENCE_VERBS,
} from "../../src/cli/evidence-registry.ts"
import { runEvidenceCli } from "../../src/cli/main.ts"
import {
  handleEvidenceCommand,
  parseEvidenceOptions,
} from "../../src/cli/commands/evidence.ts"
import { REQUIRED_RUNTIME_FILES, RUNTIME_ALLOWLIST } from "./release-archive.mjs"

// SPEC-0209 model-free evidence-family Commander migration tests.
//
// Compares the typed Commander evidence family under src/cli against the
// frozen cli-contract-v1 fixture and an independent native node:util
// parseArgs/static control, traps process.exit and direct stream writes, checks
// pure handlers/no effects, source/static Commander confinement and archive
// required-file metadata, proves bin no-child help/error and unchanged child
// argv/read-only behavior in an isolated temp workspace, and includes a
// negative control showing the oracle rejects deliberate drift. No model,
// network, npx or repository/global write is used.

const here = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(here, "..", "..")
const CLI = join(REPO, "bin", "peritia.mjs")
// Active oracle is cli-contract-v2 (SPEC-0223 / ADR-0015); historical v1 stays
// byte-identical and hash-pinned.
const FIXTURE_PATH = join(here, "fixtures", "cli-contract-v2.json")
const FIXTURE_SHA256 = "eb7a1fbb4f4ef9da7721e8a8c27c1b27ec1f138d86d5d0f67605af0056318ba6"
const FIXTURE_V1_PATH = join(here, "fixtures", "cli-contract-v1.json")
const FIXTURE_V1_SHA256 = "1d48e35c5c4d68b20e491da9b06853166d89a56426b9a47eb9ab8be300b8f955"

function sha256(data) {
  return createHash("sha256").update(data).digest("hex")
}

function read(rel) {
  return readFileSync(join(REPO, rel), "utf8")
}

function readFixture() {
  const raw = readFileSync(FIXTURE_PATH)
  return { raw, fixture: JSON.parse(raw.toString("utf8")) }
}

function wrapperError(message) {
  return `peritia: ${message}\nTry 'peritia --help' for usage.\n`
}

function evidenceOutput(outcome) {
  if (outcome.kind === "output") {
    return {
      kind: "output",
      exitCode: outcome.output.exitCode,
      stdout: outcome.output.stdout,
      stderr: outcome.output.stderr,
    }
  }
  return {
    kind: "forward",
    verb: outcome.verb,
    script: outcome.script,
    args: [...outcome.args],
    options: { ...outcome.options },
  }
}

function assertNoDrift(actual, expected, label) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(
      `evidence oracle drift for ${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
    )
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

function walkSourceFiles(root, relRoot) {
  const out = []
  const visit = (abs, rel) => {
    for (const entry of readdirSync(abs, { withFileTypes: true })) {
      const full = join(abs, entry.name)
      const current = rel ? `${rel}/${entry.name}` : entry.name
      if (entry.isDirectory()) {
        if (["node_modules", ".git", "fixtures", "templates"].includes(entry.name)) continue
        visit(full, current)
      } else if (/\.(?:ts|mjs|js)$/.test(entry.name) && !entry.name.includes(".test.")) {
        out.push(`${relRoot}/${current}`)
      }
    }
  }
  if (existsSync(root)) visit(root, "")
  return out.sort()
}

// Independent static/native control: does not import Commander or the typed
// evidence registry. Uses node:util parseArgs with per-verb option definitions
// and static forwarding metadata copied from the frozen contract fixture.
const NATIVE_VERBS = {
  run: { script: "scripts/check-eval-run.mjs", argvPrefix: [], options: {} },
  audit: {
    script: "scripts/check-evidence.mjs",
    argvPrefix: [],
    options: { store: { type: "string" }, strict: { type: "boolean" }, json: { type: "boolean" } },
  },
  status: {
    script: "scripts/evidence-context.mjs",
    argvPrefix: ["status"],
    options: { project: { type: "string" }, current: { type: "string" }, json: { type: "boolean" } },
  },
  list: {
    script: "scripts/evidence-context.mjs",
    argvPrefix: ["list"],
    options: {
      project: { type: "string" },
      current: { type: "string" },
      run: { type: "string" },
      spec: { type: "string" },
      limit: { type: "string" },
      json: { type: "boolean" },
    },
  },
  show: {
    script: "scripts/evidence-context.mjs",
    argvPrefix: ["show"],
    options: {
      run: { type: "string" },
      project: { type: "string" },
      current: { type: "string" },
      json: { type: "boolean" },
    },
  },
  explain: {
    script: "scripts/evidence-context.mjs",
    argvPrefix: ["explain"],
    options: {
      run: { type: "string" },
      obligation: { type: "string" },
      predicate: { type: "string" },
      current: { type: "string" },
      project: { type: "string" },
      json: { type: "boolean" },
    },
  },
  pending: {
    script: "scripts/evidence-context.mjs",
    argvPrefix: ["pending"],
    options: {
      run: { type: "string" },
      spec: { type: "string" },
      task: { type: "string" },
      obligation: { type: "string" },
      predicate: { type: "string" },
      current: { type: "string" },
      project: { type: "string" },
      json: { type: "boolean" },
    },
  },
  context: {
    script: "scripts/evidence-context.mjs",
    argvPrefix: ["context"],
    options: {
      project: { type: "string" },
      current: { type: "string" },
      run: { type: "string" },
      spec: { type: "string" },
      task: { type: "string" },
      obligation: { type: "string" },
      predicate: { type: "string" },
      "max-bytes": { type: "string" },
      "max-chars": { type: "string" },
      json: { type: "boolean" },
    },
  },
  export: {
    script: "scripts/evidence-bundle.mjs",
    argvPrefix: ["export"],
    options: {
      run: { type: "string" },
      output: { type: "string" },
      project: { type: "string" },
      json: { type: "boolean" },
    },
  },
  "inspect-bundle": {
    script: "scripts/evidence-bundle.mjs",
    argvPrefix: ["inspect-bundle"],
    options: {
      current: { type: "string" },
      json: { type: "boolean" },
    },
  },
}

function nativeOptions(verb, args) {
  const { values } = parseArgs({
    args: [...args],
    options: NATIVE_VERBS[verb].options,
    strict: false,
    allowPositionals: true,
  })
  const options = {}
  for (const key of ["project", "current", "run", "spec", "task", "obligation", "predicate", "limit", "store", "output"]) {
    if (typeof values[key] === "string") options[key] = values[key]
  }
  if (typeof values["max-bytes"] === "string") options.maxBytes = values["max-bytes"]
  if (typeof values["max-chars"] === "string") options.maxChars = values["max-chars"]
  if (values.strict === true) options.strict = true
  if (values.json === true) options.json = true
  return options
}

function nativeEvidenceControl(args, fixture) {
  const helpByKey = new Map(
    fixture.help
      .filter((entry) => entry.key === "evidence" || entry.key.startsWith("evidence "))
      .map((entry) => [entry.key, entry.stdout]),
  )
  const output = (exitCode, stdout = "", stderr = "") => ({
    kind: "output",
    exitCode,
    stdout,
    stderr,
  })
  if (args.length === 0) {
    return output(2, "", wrapperError("evidence needs a verb: run, audit, status, list, show, explain, pending, context, export or inspect-bundle"))
  }
  const [first, ...rest] = args
  if (first === "--help" || first === "-h") {
    return output(0, helpByKey.get("evidence"))
  }
  if (!Object.hasOwn(NATIVE_VERBS, first)) {
    return output(
      2,
      "",
      wrapperError(
        `unknown evidence verb '${first}' (supported: run, audit, status, list, show, explain, pending, context, export, inspect-bundle)`,
      ),
    )
  }
  const verb = NATIVE_VERBS[first]
  if (rest.some((arg) => arg === "--help" || arg === "-h")) {
    return output(0, helpByKey.get(`evidence ${first}`))
  }
  return {
    kind: "forward",
    verb: first,
    script: verb.script,
    args: [...verb.argvPrefix, ...rest],
    options: nativeOptions(first, rest),
  }
}

test("typed evidence registry and pure outcomes match the active cli-contract-v2 fixture with v1 provenance preserved", () => {
  const { raw, fixture } = readFixture()
  assert.equal(sha256(raw), FIXTURE_SHA256, "frozen v2 fixture bytes must remain unmodified")
  assert.equal(fixture.schema, "cli-contract-v2")
  assert.equal(fixture.help.length, 45)
  assert.equal(fixture.errors.length, 88)
  assert.equal(fixture.goldenCases.length, 12)
  assert.equal(fixture.parityCases.length, 39)
  const historicalRaw = readFileSync(FIXTURE_V1_PATH)
  assert.equal(sha256(historicalRaw), FIXTURE_V1_SHA256, "historical v1 fixture bytes must remain unmodified")

  const evidenceGroup = fixture.groups.nouns.evidence
  const evidenceHelp = fixture.help.filter(
    (entry) => entry.key === "evidence" || entry.key.startsWith("evidence "),
  )
  assert.equal(evidenceHelp.length, 11)
  const helpByKey = new Map(evidenceHelp.map((entry) => [entry.key, entry.stdout]))
  assert.equal(EVIDENCE_HELP, helpByKey.get("evidence"))
  assert.deepEqual(EVIDENCE_VERBS.map((verb) => verb.name).sort(), Object.keys(evidenceGroup.verbs).sort())
  for (const verb of EVIDENCE_VERBS) {
    const expected = evidenceGroup.verbs[verb.name]
    assert.ok(expected, `fixture must define evidence ${verb.name}`)
    assert.equal(verb.script, expected.forwardScript)
    assert.deepEqual([...verb.argvPrefix], expected.argvPrefix)
    assert.equal(verb.effect, evidenceGroup.effects[verb.name])
    assert.equal(verb.effect, verb.name === "export" ? "forward-explicit-write" : "forward-read-only")
    assert.equal(verb.help, helpByKey.get(expected.help))
  }

  for (const entry of evidenceHelp) {
    for (const args of [entry.args, ...entry.aliases]) {
      assert.deepEqual(
        evidenceOutput(runEvidenceCli(args.slice(1))),
        { kind: "output", exitCode: 0, stdout: entry.stdout, stderr: "" },
        args.join(" "),
      )
    }
  }
  for (const override of fixture.helpOverrides.filter((entry) => entry.args[0] === "evidence")) {
    const output = evidenceOutput(runEvidenceCli(override.args.slice(1)))
    assert.equal(output.kind, "output", override.id)
    assert.equal(output.exitCode, 0, override.id)
    assert.equal(output.stdout, helpByKey.get(override.helpKey), override.id)
    assert.equal(output.stderr, "", override.id)
  }

  const evidenceErrors = fixture.errors.filter((entry) => entry.args[0] === "evidence")
  assert.equal(evidenceErrors.length, 4)
  for (const entry of evidenceErrors) {
    assert.deepEqual(
      evidenceOutput(runEvidenceCli(entry.args.slice(1))),
      { kind: "output", exitCode: entry.status, stdout: entry.stdout, stderr: entry.stderr },
      entry.id,
    )
  }

  const proto = fixture.prototypeKeys
  const evidenceNoun = proto.nouns.find((noun) => noun.noun === "evidence")
  assert.ok(evidenceNoun)
  for (const key of proto.keys) {
    const templates = [
      ...proto.variants,
      ...proto.extraVariants.filter((template) => template[0] === "evidence"),
    ]
    for (const template of templates) {
      const args = template.map((part) => part.replace("<NOUN>", "evidence").replace("<KEY>", key))
      const expected = proto.format.replace("<MESSAGE>", evidenceNoun.message.replace("<KEY>", key))
      assert.deepEqual(
        evidenceOutput(runEvidenceCli(args.slice(1))),
        { kind: "output", exitCode: proto.status, stdout: proto.stdout, stderr: expected },
        args.join(" "),
      )
    }
  }

  const evidenceParity = fixture.parityCases.filter((entry) => entry.args[0] === "evidence")
  assert.equal(evidenceParity.length, 11)
  for (const entry of evidenceParity) {
    const output = evidenceOutput(runEvidenceCli(entry.args.slice(1)))
    assert.equal(output.kind, "forward", entry.id)
    assert.equal(output.verb, entry.args[1], entry.id)
    assert.equal(output.script, entry.directScript, entry.id)
    assert.deepEqual(output.args, entry.directArgs, entry.id)
  }
  const evidenceGolden = fixture.goldenCases.filter((entry) => entry.args[0] === "evidence")
  assert.equal(evidenceGolden.length, 1)
  for (const entry of evidenceGolden) {
    const output = evidenceOutput(runEvidenceCli(entry.args.slice(1)))
    assert.equal(output.kind, "forward", entry.id)
    assert.equal(output.verb, entry.args[1], entry.id)
    assert.equal(output.script, entry.directScript, entry.id)
    assert.deepEqual(output.args, entry.directArgs, entry.id)
  }
})

test("Commander evidence family matches an independent node:util parseArgs/static control with no direct effects", () => {
  const { fixture } = readFixture()
  const cases = [
    [],
    ["--help"],
    ["-h"],
    ["--help", "extra"],
    ["help"],
    ["--version"],
    ["wat"],
    ["constructor"],
    ["toString"],
    ["__proto__"],
    ["hasOwnProperty"],
    ["lint"],
    ["store"],
    ["--wat"],
    ["--"],
    ["run", "--help"],
    ["run", "-h"],
    ["audit", "--help"],
    ["audit", "-h"],
    ["status", "--help"],
    ["list", "--help"],
    ["show", "--help"],
    ["explain", "--help"],
    ["pending", "--help"],
    ["context", "--help"],
    ["status", "--", "--help"],
    ["run", "dir with spaces"],
    ["run", "--wat", "dir"],
    ["audit", "--store", "store dir", "--strict", "--json"],
    ["status", "--project", "project dir", "--current", "current file.json", "--json"],
    ["list", "--project", "p", "--current", "c.json", "--run", "run-1", "--spec", "SPEC-1", "--limit", "20", "--json"],
    ["show", "--run", "run-1", "--project", "p", "--current", "c.json", "--json"],
    ["explain", "--run", "run-1", "--obligation", "AC-1", "--predicate", "P-1", "--current", "c.json", "--project", "p", "--json"],
    ["pending", "--run", "run-1", "--spec", "S-1", "--task", "TASK-1", "--obligation", "OB-1", "--predicate", "P-1", "--current", "c.json", "--project", "p", "--json"],
    ["context", "--project", "p", "--current", "c.json", "--run", "run-1", "--spec", "S-1", "--task", "TASK-1", "--obligation", "OB-1", "--predicate", "P-1", "--max-bytes", "4096", "--max-chars", "2000", "--json"],
    ["show", "--", "--json"],
    ["status", "--", "--run", "run-1"],
    ["show", "--run", "a", "--run", "b"],
    ["context", "--max-bytes", "100", "--max-bytes", "200"],
    ["status", "--wat", "x"],
    ["audit", "--bogus"],
    ["list", "--project", "p", "--unknown", "--json"],
    ["show", "--run"],
    ["status", "--project"],
    ["audit", "--store"],
    ["list", "--limit"],
    ["show", "--json", "--run"],
    ["show", "--run", "--json"],
    ["context", "--max-bytes"],
    ["context", "--max-bytes", "--json"],
    ["show", "--wat"],
    ["show", "--project", "skills"],
    ["export", "--help"],
    ["export", "-h"],
    ["inspect-bundle", "--help"],
    ["inspect-bundle", "-h"],
    ["export", "--run", "run-1", "--output", "out dir", "--project", "project dir", "--json"],
    ["export", "--run", "run-1", "--output", "out dir"],
    ["inspect-bundle", "bundle dir", "--current", "current file.json", "--json"],
    ["inspect-bundle", "bundle dir"],
    ["export", "--include-sensitive", "--run", "run-1", "--output", "out"],
    ["export", "--wat", "x"],
    ["inspect-bundle", "--wat"],
    ["export", "--run", "a", "--run", "b", "--output", "o"],
    ["inspect-bundle", "bundle dir", "--current", "a", "--current", "b"],
  ]

  const originalExit = process.exit
  const originalOutWrite = process.stdout.write
  const originalErrWrite = process.stderr.write
  const writes = []
  process.exit = () => {
    throw new Error("process.exit must not be called by the evidence family")
  }
  process.stdout.write = (chunk) => {
    writes.push(["stdout", String(chunk)])
    return true
  }
  process.stderr.write = (chunk) => {
    writes.push(["stderr", String(chunk)])
    return true
  }
  try {
    for (const args of cases) {
      const actual = evidenceOutput(runEvidenceCli(args))
      const expected = nativeEvidenceControl(args, fixture)
      assert.deepEqual(actual, expected, JSON.stringify(args))
    }
  } finally {
    process.exit = originalExit
    process.stdout.write = originalOutWrite
    process.stderr.write = originalErrWrite
  }
  assert.deepEqual(writes, [], "evidence parsing must not write directly to process streams")
})

test("evidence handlers translate typed options without effects and Commander stays confined", (t) => {
  const root = mkdtempSync(join(tmpdir(), "peritia evidence pure "))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  writeFileSync(join(root, "sentinel.txt"), "unchanged\n")
  const before = snapshotTree(root)

  const argumentSets = [
    ["status", ["--project", "dir with spaces", "--current", "current file.json", "--json"]],
    ["audit", ["--store", "store dir", "--strict", "--json"]],
    ["list", ["--project", "p", "--run", "run-1", "--unknown", "--json"]],
    ["show", ["--run", "run-1", "--json"]],
    ["explain", ["--run", "run-1", "--obligation", "AC-1"]],
    ["pending", ["--task", "TASK-1"]],
    ["context", ["--max-bytes", "4096", "--max-chars", "2000", "--json"]],
    ["run", ["run dir", "--json"]],
    ["export", ["--run", "run-1", "--output", "out dir", "--json"]],
    ["inspect-bundle", ["bundle dir", "--current", "current file.json", "--json"]],
  ]
  for (const [name, args] of argumentSets) {
    const verb = EVIDENCE_VERBS.find((item) => item.name === name)
    assert.ok(verb)
    const parsedOptions = parseEvidenceOptions({
      project: "p",
      current: "c",
      run: "r",
      spec: "S",
      task: "T",
      obligation: "O",
      predicate: "P",
      limit: "10",
      maxBytes: "4096",
      maxChars: "2000",
      store: "store",
      output: "out dir",
      strict: true,
      json: true,
    })
    const handled = handleEvidenceCommand({ verb, parsedOptions, originalArgs: args })
    assert.equal(handled.kind, "forward")
    assert.equal(handled.script, verb.script)
    assert.deepEqual(handled.args, [...verb.argvPrefix, ...args], "argv must be forwarded unchanged")
    assert.deepEqual(handled.options, parsedOptions)
  }
  assert.deepEqual(
    parseEvidenceOptions({ project: 1, current: true, limit: "2", maxBytes: "3", output: 4, json: "yes" }),
    { limit: "2", maxBytes: "3" },
  )
  assert.deepEqual(snapshotTree(root), before, "pure handler must not write files")

  const cliFiles = [
    "src/cli/main.ts",
    "src/cli/registry.ts",
    "src/cli/errors.ts",
    "src/cli/evidence-registry.ts",
    "src/cli/commands/capabilities.ts",
    "src/cli/commands/evidence.ts",
  ]
  const pureEvidenceFiles = [
    "src/cli/evidence-registry.ts",
    "src/cli/commands/evidence.ts",
  ]
  const allowedImports = new Set(["commander"])
  for (const file of cliFiles) {
    const source = read(file)
    const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")
    assert.doesNotMatch(code, /\bprocess\./, `${file} must not access process`)
    assert.doesNotMatch(code, /\bconsole\./, `${file} must not write to console`)
    assert.doesNotMatch(
      code,
      /\b(?:writeFile|writeFileSync|readFile|readFileSync|appendFile|appendFileSync|mkdirSync|rmSync|renameSync|unlinkSync)\b/,
      `${file} must not perform filesystem effects`,
    )
    assert.doesNotMatch(code, /\bfetch\s*\(/, `${file} must not call the network`)
    assert.doesNotMatch(code, /\b(?:spawn|spawnSync|execFile|execSync)\s*\(/, `${file} must not spawn children`)
    assert.doesNotMatch(code, /\bprocess\.exit\b/, `${file} must not call process.exit`)
    const imports = [
      ...source.matchAll(
        /(?:^|\n)\s*import\s+(?:[^"'`]*?\s+from\s+)?["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g,
      ),
    ].map((match) => match[1] ?? match[2])
    for (const specifier of imports) {
      assert.ok(
        allowedImports.has(specifier) || specifier.startsWith("./") || specifier.startsWith("../"),
        `${file} has an unexpected import ${specifier}`,
      )
      if (specifier === "commander") {
        assert.ok(["src/cli/main.ts", "src/cli/errors.ts"].includes(file), `${file} may use commander`)
      }
    }
  }
  for (const file of pureEvidenceFiles) {
    assert.equal(read(file).includes('from "commander"'), false, `${file} must not import commander`)
  }

  const commanderImporters = []
  for (const rootName of ["src", "scripts", "bin", "skills"]) {
    for (const file of walkSourceFiles(join(REPO, rootName), rootName)) {
      const source = readFileSync(join(REPO, file), "utf8")
      const matches = [
        ...source.matchAll(
          /(?:from|import|require\s*\()\s*["']commander["']|import\(\s*["']commander["']\s*\)/g,
        ),
      ]
      if (matches.length > 0) commanderImporters.push(file)
    }
  }
  assert.deepEqual(
    commanderImporters.sort(),
    ["src/cli/errors.ts", "src/cli/main.ts"],
    "commander imports must stay confined to src/cli/main.ts and errors.ts",
  )

  const binSource = read("bin/peritia.mjs")
  assert.match(binSource, /import\("\.\.\/src\/cli\/main\.ts"\)/)
  assert.match(binSource, /runCapabilityCli\(rest\)/)
  assert.match(binSource, /runEvidenceCli\(rest\)/)
  for (const duplicateMarker of [
    "EVIDENCE_HELP",
    "EVIDENCE_RUN_HELP",
    "EVIDENCE_AUDIT_HELP",
    "EVIDENCE_STATUS_HELP",
    "EVIDENCE_LIST_HELP",
    "EVIDENCE_SHOW_HELP",
    "EVIDENCE_EXPLAIN_HELP",
    "EVIDENCE_PENDING_HELP",
    "EVIDENCE_CONTEXT_HELP",
    "EVIDENCE_EXPORT_HELP",
    "EVIDENCE_INSPECT_BUNDLE_HELP",
    "EVIDENCE_BUNDLE_SCRIPT",
    "CHECK_EVAL_RUN_SCRIPT",
    "CHECK_EVIDENCE_SCRIPT",
    "EVIDENCE_CONTEXT_SCRIPT",
    "Usage: peritia evidence",
    "evidence needs a verb",
    "unknown evidence verb",
    "scripts/check-eval-run.mjs",
    "scripts/check-evidence.mjs",
    "scripts/evidence-context.mjs",
    "scripts/evidence-bundle.mjs",
    "export requires --run",
    "inspect-bundle requires <path>",
    "--include-sensitive",
  ]) {
    assert.equal(
      binSource.includes(duplicateMarker),
      false,
      `bin launcher must not duplicate evidence definition: ${duplicateMarker}`,
    )
  }

  for (const path of [
    "src/cli/evidence-registry.ts",
    "src/cli/commands/evidence.ts",
    "src/cli/main.ts",
    "src/cli/registry.ts",
    "src/cli/errors.ts",
    "scripts/evidence-bundle.mjs",
    "scripts/lib/evidence-bundle.mjs",
    "src/capabilities/evidence/bundle.ts",
    "src/adapters/evidence/bundle-io.ts",
  ]) {
    assert.ok(REQUIRED_RUNTIME_FILES.includes(path), `release archive must require ${path}`)
  }
  const srcAllowlist = RUNTIME_ALLOWLIST.find((entry) => entry.path === "src")
  assert.ok(srcAllowlist)
  assert.match(srcAllowlist.rationale, /capability/)
  assert.match(srcAllowlist.rationale, /evidence/)
})

function isolatedWorkspace(t) {
  const base = mkdtempSync(join(tmpdir(), "peritia evidence cli "))
  t.after(() => rmSync(base, { recursive: true, force: true }))
  const home = join(base, "home")
  const tmp = join(base, "tmp")
  mkdirSync(home, { recursive: true })
  mkdirSync(tmp, { recursive: true })
  mkdirSync(join(base, "project with spaces"), { recursive: true })
  const env = {
    ...process.env,
    HOME: home,
    XDG_CONFIG_HOME: join(home, ".config"),
    XDG_DATA_HOME: join(home, ".local", "share"),
    XDG_CACHE_HOME: join(home, ".cache"),
    TMPDIR: tmp,
    LC_ALL: "C",
    LANG: "C",
    TZ: "UTC",
    GIT_CEILING_DIRECTORIES: base,
  }
  for (const key of Object.keys(env)) {
    if (key.startsWith("OPENCODE") || key === "AI_AGENT" || key === "NODE_OPTIONS") delete env[key]
  }
  const sentinelDir = mkdtempSync(join(tmpdir(), "peritia evidence sentinel "))
  t.after(() => rmSync(sentinelDir, { recursive: true, force: true }))
  const log = join(sentinelDir, "spawns.jsonl")
  const preload = join(sentinelDir, "preload.mjs")
  writeFileSync(
    preload,
    `import { appendFileSync } from "node:fs"\nappendFileSync(${JSON.stringify(log)}, JSON.stringify(process.argv.slice(1)) + "\\n")\n`,
  )
  const sentinelEnv = { ...env, NODE_OPTIONS: `--import=${pathToFileURL(preload).href}` }
  const runSentinel = (args) => {
    rmSync(log, { force: true })
    const result = spawnSync(process.execPath, [CLI, ...args], {
      cwd: base,
      encoding: "utf8",
      env: sentinelEnv,
    })
    const spawns = existsSync(log)
      ? readFileSync(log, "utf8")
          .trim()
          .split("\n")
          .filter(Boolean)
          .map((line) => JSON.parse(line))
      : []
    return { result, spawns }
  }
  const runDirect = (script, args) =>
    spawnSync(process.execPath, [join(REPO, script), ...args], {
      cwd: base,
      encoding: "utf8",
      env,
    })
  return { base, env, runSentinel, runDirect }
}

test("bin routes evidence help/errors with no child and forwards unchanged argv read-only", (t) => {
  const { fixture } = readFixture()
  const workspace = isolatedWorkspace(t)
  const { base, runSentinel, runDirect } = workspace
  const before = snapshotTree(base)

  const helpByKey = new Map(
    fixture.help
      .filter((entry) => entry.key === "evidence" || entry.key.startsWith("evidence "))
      .map((entry) => [entry.key, entry.stdout]),
  )
  for (const entry of fixture.help.filter(
    (item) => item.key === "evidence" || item.key.startsWith("evidence "),
  )) {
    for (const args of [entry.args, ...entry.aliases]) {
      const { result, spawns } = runSentinel(args)
      assert.equal(spawns.length, 1, `${args.join(" ")} must not spawn a child`)
      assert.deepEqual(spawns[0], [CLI, ...args])
      assert.equal(result.status, 0, `${args.join(" ")}: ${result.stderr}`)
      assert.equal(result.stdout, entry.stdout, `${args.join(" ")} stdout`)
      assert.equal(result.stderr, "", `${args.join(" ")} stderr`)
    }
  }

  const errorCases = [
    ...fixture.errors
      .filter((entry) => entry.args[0] === "evidence")
      .map((entry) => ({ args: entry.args, stderr: entry.stderr })),
    {
      args: ["evidence", "constructor"],
      stderr: wrapperError(
        "unknown evidence verb 'constructor' (supported: run, audit, status, list, show, explain, pending, context, export, inspect-bundle)",
      ),
    },
    {
      args: ["evidence", "__proto__", "--help"],
      stderr: wrapperError(
        "unknown evidence verb '__proto__' (supported: run, audit, status, list, show, explain, pending, context, export, inspect-bundle)",
      ),
    },
  ]
  for (const item of errorCases) {
    const { result, spawns } = runSentinel(item.args)
    assert.equal(result.status, 2, item.args.join(" "))
    assert.equal(result.stdout, "", item.args.join(" "))
    assert.equal(result.stderr, item.stderr, item.args.join(" "))
    assert.equal(spawns.length, 1, item.args.join(" "))
    assert.deepEqual(spawns[0], [CLI, ...item.args])
  }

  const forwardCases = [
    ...fixture.parityCases
      .filter((entry) => entry.args[0] === "evidence")
      .map((entry) => ({
        args: entry.args.map((arg) => arg.replaceAll("<BASE>", base)),
        directScript: entry.directScript,
        directArgs: entry.directArgs.map((arg) => arg.replaceAll("<BASE>", base)),
      })),
    ...fixture.goldenCases
      .filter((entry) => entry.args[0] === "evidence")
      .map((entry) => ({
        args: entry.args.map((arg) => arg.replaceAll("<BASE>", base)),
        directScript: entry.directScript,
        directArgs: entry.directArgs.map((arg) => arg.replaceAll("<BASE>", base)),
      })),
  ]
  for (const item of forwardCases) {
    const { result, spawns } = runSentinel(item.args)
    const direct = runDirect(item.directScript, item.directArgs)
    assert.equal(result.status, direct.status, `${item.args.join(" ")} status`)
    assert.equal(result.stdout, direct.stdout, `${item.args.join(" ")} stdout`)
    assert.equal(result.stderr, direct.stderr, `${item.args.join(" ")} stderr`)
    assert.equal(spawns.length, 2, `${item.args.join(" ")} must spawn wrapper and one child`)
    assert.deepEqual(spawns[0], [CLI, ...item.args])
    assert.deepEqual(
      spawns[1],
      [join(REPO, item.directScript), ...item.directArgs],
      "child argv must be unchanged",
    )
  }

  assert.equal(existsSync(join(base, "project with spaces", ".peritia")), false)
  assert.deepEqual(snapshotTree(base), before, "evidence calls must not mutate the isolated workspace")
  assert.equal(relative(tmpdir(), base).startsWith(".."), false, "temp fixture must stay under OS tmp")
  assert.ok(!base.endsWith(sep))
  assert.ok(helpByKey.size === 11)
})

test("the evidence oracle rejects deliberate fixture and control drift (negative control)", () => {
  const { fixture } = readFixture()
  const helpArgs = ["status", "--help"]
  const helpEntry = fixture.help.find((entry) => entry.key === "evidence status")
  assert.ok(helpEntry)
  const actualHelp = evidenceOutput(runEvidenceCli(helpArgs))
  const expectedHelp = nativeEvidenceControl(helpArgs, fixture)
  assertNoDrift(actualHelp, expectedHelp, helpArgs.join(" "))
  const driftedHelp = { ...actualHelp, stdout: actualHelp.stdout.replace("peritia evidence status", "peritia evidence statuz") }
  assert.notEqual(driftedHelp.stdout, actualHelp.stdout)
  assert.throws(
    () => assertNoDrift(driftedHelp, expectedHelp, helpArgs.join(" ")),
    /evidence oracle drift/,
  )
  assert.equal(driftedHelp.stdout.length, helpEntry.stdout.length)

  const forwardArgs = ["status", "--project", "proj", "--json"]
  const actualForward = evidenceOutput(runEvidenceCli(forwardArgs))
  const expectedForward = nativeEvidenceControl(forwardArgs, fixture)
  assertNoDrift(actualForward, expectedForward, forwardArgs.join(" "))
  const driftedForward = { ...actualForward, args: [...actualForward.args, "drifted"] }
  assert.throws(
    () => assertNoDrift(driftedForward, expectedForward, forwardArgs.join(" ")),
    /evidence oracle drift/,
  )

  const errorArgs = ["evidence", "constructor", "--json"]
  const actualError = evidenceOutput(runEvidenceCli(errorArgs.slice(1)))
  const expectedError = nativeEvidenceControl(errorArgs.slice(1), fixture)
  assertNoDrift(actualError, expectedError, errorArgs.join(" "))
  const driftedError = { ...actualError, stderr: actualError.stderr.replace("unknown", "known") }
  assert.throws(
    () => assertNoDrift(driftedError, expectedError, errorArgs.join(" ")),
    /evidence oracle drift/,
  )
})
