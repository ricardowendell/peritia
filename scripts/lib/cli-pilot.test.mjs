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
  readlinkSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, relative, resolve, sep } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { parseArgs } from "node:util"
import boundaryConfig from "../../.dependency-cruiser.mjs"
import {
  CAPABILITY_DISCOVERY_SCRIPT,
  CAPABILITY_VERBS,
} from "../../src/cli/registry.ts"
import { runCapabilityCli } from "../../src/cli/main.ts"
import {
  handleCapabilityCommand,
  parseCapabilityOptions,
} from "../../src/cli/commands/capabilities.ts"
import { RUNTIME_DEPENDENCY } from "./release-archive.mjs"

// SPEC-0195 model-free Commander pilot tests.
//
// Compares the typed Commander pilot under src/cli against an independent
// native node:util parseArgs/static control over the active cli-contract-v2
// capability cases (historical v1 stays byte-identical), proves no process.exit/direct output/child spawn on
// wrapper-owned invalid usage, checks source/static Commander confinement and
// the dependency-cruiser rule with positive/negative temp fixtures, and keeps
// every fixture under the OS temp directory with cleanup. No model, network,
// npx or repository/global write is used.

const here = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(here, "..", "..")
const CLI = join(REPO, "bin", "peritia.mjs")
// Active oracle is cli-contract-v2 (SPEC-0223 / ADR-0015); the historical v1
// fixture remains byte-identical and SHA-256-pinned.
const FIXTURE_PATH = join(here, "fixtures", "cli-contract-v2.json")
const FIXTURE_SHA256 = "eb7a1fbb4f4ef9da7721e8a8c27c1b27ec1f138d86d5d0f67605af0056318ba6"
const FIXTURE_V1_PATH = join(here, "fixtures", "cli-contract-v1.json")
const FIXTURE_V1_SHA256 = "1d48e35c5c4d68b20e491da9b06853166d89a56426b9a47eb9ab8be300b8f955"
const DC_BIN = join(REPO, "node_modules", "dependency-cruiser", "bin", "dependency-cruiser.mjs")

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

function pilotOutput(outcome) {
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
    options: outcome.options,
  }
}

function nativeOptions(args) {
  const { values } = parseArgs({
    args: [...args],
    options: {
      project: { type: "string" },
      host: { type: "string" },
      skill: { type: "string" },
      skills: { type: "string" },
      "skills-index": { type: "string" },
      json: { type: "boolean" },
    },
    strict: false,
    allowPositionals: true,
  })
  const options = {}
  if (typeof values.skill === "string") options.skill = values.skill
  if (typeof values.project === "string") options.project = values.project
  if (typeof values.host === "string") options.host = values.host
  if (typeof values.skills === "string") options.skills = values.skills
  if (typeof values["skills-index"] === "string") options.skillsIndex = values["skills-index"]
  if (values.json === true) options.json = true
  return options
}

function nativeShowValidation(args) {
  const valueFlags = new Set(["--project", "--host", "--skills", "--skills-index"])
  let hasSkill = false
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i]
    if (arg === "--skill") {
      const value = args[i + 1]
      if (value === undefined || value.startsWith("--")) return "--skill requires a skill id"
      hasSkill = true
      i += 1
      continue
    }
    if (valueFlags.has(arg)) {
      const value = args[i + 1]
      if (value === undefined || value.startsWith("--")) return `${arg} requires a value`
      i += 1
      continue
    }
    if (arg === "--json" || arg.startsWith("-")) continue
    hasSkill = true
  }
  return hasSkill ? null : "capability show requires a skill id"
}

function nativeControl(args, fixture) {
  const helpByKey = new Map(
    fixture.help
      .filter((entry) => entry.key === "capability" || entry.key.startsWith("capability "))
      .map((entry) => [entry.key, entry.stdout]),
  )
  const output = (exitCode, stdout = "", stderr = "") => ({
    kind: "output",
    exitCode,
    stdout,
    stderr,
  })
  if (args.length === 0) {
    return output(2, "", wrapperError("capability needs a verb: list, show or doctor"))
  }
  const [first, ...rest] = args
  if (first === "--help" || first === "-h") {
    return output(0, helpByKey.get("capability"))
  }
  if (!["list", "show", "doctor"].includes(first)) {
    return output(
      2,
      "",
      wrapperError(`unknown capability verb '${first}' (CLI4 read-only supports list, show and doctor only)`),
    )
  }
  if (rest.some((arg) => arg === "--help" || arg === "-h")) {
    return output(0, helpByKey.get(`capability ${first}`))
  }
  if (first === "show") {
    const error = nativeShowValidation(rest)
    if (error !== null) return output(2, "", wrapperError(error))
  }
  return {
    kind: "forward",
    verb: first,
    script: CAPABILITY_DISCOVERY_SCRIPT,
    args: [first, ...rest],
    options: nativeOptions(rest),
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
      if (entry.isSymbolicLink()) entries.push([name, "symlink", readlinkSync(full)])
      else if (entry.isDirectory()) {
        entries.push([name, "dir"])
        walk(full, name)
      } else entries.push([name, "file", readFileSync(full, "utf8")])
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

test("Commander pilot dependency, lockfile and installed closure match the accepted ADR-0011 metadata", () => {
  const pkg = JSON.parse(read("package.json"))
  const lock = JSON.parse(read("package-lock.json"))
  assert.deepEqual(pkg.dependencies, { commander: "15.1.0" })
  assert.deepEqual(lock.packages[""].dependencies, { commander: "15.1.0" })
  const locked = lock.packages["node_modules/commander"]
  assert.equal(locked.version, "15.1.0")
  assert.equal(locked.license, "MIT")
  assert.equal(locked.engines.node, ">=22.12.0")
  assert.equal(locked.resolved, RUNTIME_DEPENDENCY.resolved)
  assert.equal(locked.integrity, RUNTIME_DEPENDENCY.integrity)
  assert.equal(Object.hasOwn(locked, "dev"), false, "runtime commander must not stay dev-only in the lockfile")
  assert.equal(pkg.scripts.build, undefined)

  const installedDir = join(REPO, "node_modules", "commander")
  const installed = JSON.parse(readFileSync(join(installedDir, "package.json"), "utf8"))
  assert.equal(installed.name, "commander")
  assert.equal(installed.version, "15.1.0")
  assert.equal(installed.license, "MIT")
  assert.equal(installed.engines.node, ">=22.12.0")
  assert.equal(installed.dependencies, undefined)
  assert.equal(installed.peerDependencies, undefined)
  assert.equal(installed.optionalDependencies, undefined)
  assert.equal(installed.repository.url, RUNTIME_DEPENDENCY.repository)
  for (const file of RUNTIME_DEPENDENCY.files) {
    const data = readFileSync(join(REPO, file.path))
    assert.equal(data.length, file.size, `${file.path} size`)
    assert.equal(sha256(data), file.sha256, `${file.path} sha256`)
  }
  assert.match(readFileSync(join(installedDir, "LICENSE"), "utf8"), /MIT License/)

  assert.deepEqual(
    CAPABILITY_VERBS.map((verb) => verb.name),
    ["list", "show", "doctor"],
  )
  for (const verb of CAPABILITY_VERBS) {
    assert.equal(verb.script, "scripts/capability-discovery.mjs")
    assert.equal(verb.effect, "forward-read-only")
  }
})

test("Commander pilot preserves the cli-contract-v2 capability help, error and forwarding oracle and historical v1 bytes", () => {
  const { raw, fixture } = readFixture()
  assert.equal(sha256(raw), FIXTURE_SHA256, "frozen v2 fixture bytes must remain unmodified")
  assert.equal(fixture.schema, "cli-contract-v2")
  assert.equal(fixture.help.length, 45)
  assert.equal(fixture.errors.length, 88)
  assert.equal(fixture.goldenCases.length, 12)
  assert.equal(fixture.parityCases.length, 39)
  assert.equal(
    sha256(readFileSync(FIXTURE_V1_PATH)),
    FIXTURE_V1_SHA256,
    "historical cli-contract-v1 fixture bytes must remain unmodified",
  )

  const capabilityHelp = fixture.help.filter(
    (entry) => entry.key === "capability" || entry.key.startsWith("capability "),
  )
  assert.equal(capabilityHelp.length, 4)
  for (const entry of capabilityHelp) {
    for (const args of [entry.args, ...entry.aliases]) {
      assert.equal(args[0], "capability")
      const output = pilotOutput(runCapabilityCli(args.slice(1)))
      assert.equal(output.kind, "output", args.join(" "))
      assert.equal(output.exitCode, 0, args.join(" "))
      assert.equal(output.stdout, entry.stdout, args.join(" "))
      assert.equal(output.stderr, "", args.join(" "))
    }
  }
  const helpByKey = new Map(fixture.help.map((entry) => [entry.key, entry]))
  for (const override of fixture.helpOverrides.filter((entry) => entry.args[0] === "capability")) {
    const output = pilotOutput(runCapabilityCli(override.args.slice(1)))
    assert.equal(output.kind, "output", override.id)
    assert.equal(output.exitCode, 0, override.id)
    assert.equal(output.stdout, helpByKey.get(override.helpKey).stdout, override.id)
    assert.equal(output.stderr, "", override.id)
  }

  const capabilityErrors = fixture.errors.filter((entry) => entry.args[0] === "capability")
  assert.ok(capabilityErrors.length >= 10)
  for (const entry of capabilityErrors) {
    const output = pilotOutput(runCapabilityCli(entry.args.slice(1)))
    assert.equal(output.kind, "output", entry.id)
    assert.equal(output.exitCode, entry.status, entry.id)
    assert.equal(output.stdout, "", entry.id)
    assert.equal(output.stderr, entry.stderr, entry.id)
  }

  const proto = fixture.prototypeKeys
  const capabilityNoun = proto.nouns.find((noun) => noun.noun === "capability")
  assert.ok(capabilityNoun)
  const protoCaseArgs = []
  for (const key of proto.keys) {
    for (const template of proto.variants) {
      protoCaseArgs.push({
        key,
        args: template.map((part) => part.replace("<NOUN>", "capability").replace("<KEY>", key)),
      })
    }
    for (const template of proto.extraVariants) {
      if (template[0] !== "capability") continue
      protoCaseArgs.push({ key, args: template.map((part) => part.replace("<KEY>", key)) })
    }
  }
  for (const item of protoCaseArgs) {
    const expected = proto.format.replace(
      "<MESSAGE>",
      capabilityNoun.message.replace("<KEY>", item.key),
    )
    const output = pilotOutput(runCapabilityCli(item.args.slice(1)))
    assert.equal(output.kind, "output", item.args.join(" "))
    assert.equal(output.exitCode, proto.status, item.args.join(" "))
    assert.equal(output.stdout, proto.stdout, item.args.join(" "))
    assert.equal(output.stderr, expected, item.args.join(" "))
  }

  const capabilityParity = fixture.parityCases.filter((entry) => entry.args[0] === "capability")
  assert.equal(capabilityParity.length, 4)
  for (const entry of capabilityParity) {
    const outcome = pilotOutput(runCapabilityCli(entry.args.slice(1)))
    assert.equal(outcome.kind, "forward", entry.id)
    assert.equal(outcome.script, entry.directScript, entry.id)
    assert.deepEqual(outcome.args, entry.directArgs, entry.id)
  }
})

test("Commander pilot matches an independent node:util parseArgs/static control across representative argv", () => {
  const { fixture } = readFixture()
  const cases = [
    ["--help"],
    ["-h"],
    ["list", "--help"],
    ["show", "-h"],
    ["doctor", "--help", "extra"],
    ["show", "--", "--help"],
    ["show", "--project", "--help"],
    ["list", "--project", "/tmp/project with spaces", "--host", "opencode,claude", "--skills", "/tmp/skills dir", "--skills-index", "/tmp/skills index.json", "--json"],
    ["list", "--project", "", "--json"],
    ["list", "--project", "a", "--project", "b"],
    ["list", "--", "--json"],
    ["list", "--wat"],
    ["list", "--project"],
    ["doctor", "--host", "opencode,claude", "--json"],
    ["doctor", "--project"],
    ["show", "demo-skill", "--project", "/tmp/project with spaces", "--json"],
    ["show", "--skill", "demo", "--project", "x"],
    ["show", "--skill", "demo", "--project", "x", "--", "--extra"],
    ["show", "--skill", "demo", "--skill", "other"],
    ["show", "--wat", "x"],
    ["show", "--skill=demo"],
    ["show", "--project", "skills"],
    ["show", "--json"],
    ["show", "--wat"],
    ["show", "--"],
    ["show", "--skill"],
    ["show", "--skill", "--json"],
    ["show", "--project", "--json"],
    ["show", "--skills-index", "--json"],
    ["show", "demo", "--project"],
    ["wat"],
    ["--version"],
    [],
    ["constructor"],
    ["__proto__"],
    ["--wat"],
  ]

  const originalExit = process.exit
  const originalOutWrite = process.stdout.write
  const originalErrWrite = process.stderr.write
  const writes = []
  process.exit = () => {
    throw new Error("process.exit must not be called by the Commander pilot")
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
      const actual = pilotOutput(runCapabilityCli(args))
      const expected = nativeControl(args, fixture)
      assert.deepEqual(actual, expected, JSON.stringify(args))
    }
  } finally {
    process.exit = originalExit
    process.stdout.write = originalOutWrite
    process.stderr.write = originalErrWrite
  }
  assert.deepEqual(writes, [], "pilot parsing must not write directly to process streams")
})

test("pilot handlers translate validated typed options without shell, flag rewriting, effects or policy", (t) => {
  const root = mkdtempSync(join(tmpdir(), "peritia cli pilot pure "))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  writeFileSync(join(root, "sentinel.txt"), "unchanged\n")
  const before = snapshotTree(root)

  const showVerb = CAPABILITY_VERBS.find((verb) => verb.name === "show")
  assert.ok(showVerb)
  const argumentSets = [
    ["demo-skill", "--project", "path with spaces", "--host", "opencode,claude", "--json"],
    ["--skill", "demo", "--skills", "skills dir", "--skills-index", "skills index.json"],
    ["demo-skill", "--project", "a", "--project", "b"],
    ["--skill", "demo", "--", "--extra"],
  ]
  for (const args of argumentSets) {
    const parsedOptions = parseCapabilityOptions({
      project: "path with spaces",
      host: "opencode,claude",
      skillsIndex: "skills index.json",
      json: true,
    })
    const handled = handleCapabilityCommand({
      verb: showVerb,
      parsedOptions,
      originalArgs: args,
    })
    assert.equal(handled.kind, "forward")
    assert.equal(handled.script, CAPABILITY_DISCOVERY_SCRIPT)
    assert.deepEqual(handled.args, ["show", ...args], "argv must be forwarded unchanged")
    assert.deepEqual(handled.options, parsedOptions)
  }
  const missing = handleCapabilityCommand({
    verb: showVerb,
    parsedOptions: {},
    originalArgs: ["--json"],
  })
  assert.deepEqual(missing, { kind: "usage-error", message: "capability show requires a skill id" })
  const inlineSkill = handleCapabilityCommand({
    verb: showVerb,
    parsedOptions: { skill: "literal" },
    originalArgs: ["--project", "a", "--project", "b", "--skill=literal"],
  })
  assert.deepEqual(inlineSkill, { kind: "usage-error", message: "capability show requires a skill id" })
  assert.deepEqual(snapshotTree(root), before, "pure handler must not write files")

  const cliFiles = [
    "src/cli/main.ts",
    "src/cli/registry.ts",
    "src/cli/errors.ts",
    "src/cli/commands/capabilities.ts",
  ]
  const allowedImports = new Set(["commander"])
  for (const file of cliFiles) {
    const source = read(file)
    const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")
    assert.doesNotMatch(code, /\bprocess\./, `${file} must not access process`)
    assert.doesNotMatch(code, /\bconsole\./, `${file} must not write to console`)
    assert.doesNotMatch(code, /\b(?:writeFile|writeFileSync|readFile|readFileSync|appendFile|appendFileSync|mkdirSync|rmSync|renameSync|unlinkSync)\b/, `${file} must not perform filesystem effects`)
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
    "commander imports must stay confined to src/cli",
  )

  const binSource = read("bin/peritia.mjs")
  assert.match(binSource, /import\("\.\.\/src\/cli\/main\.ts"\)/)
  assert.match(binSource, /runCapabilityCli\(rest\)/)
  for (const duplicateMarker of [
    "CAPABILITY_HELP",
    "CAPABILITY_LIST_HELP",
    "CAPABILITY_SHOW_HELP",
    "CAPABILITY_DOCTOR_HELP",
    "capability needs a verb",
    "unknown capability verb",
    "--skill requires a skill id",
  ]) {
    assert.equal(
      binSource.includes(duplicateMarker),
      false,
      `bin launcher must not duplicate capability definition: ${duplicateMarker}`,
    )
  }
})

test("dependency-cruiser cli-library-confinement rule allows src/cli and rejects other runtime importers", (t) => {
  const rule = boundaryConfig.forbidden.find((entry) => entry.name === "cli-library-confinement")
  assert.ok(rule, "cli-library-confinement rule must exist")
  assert.equal(rule.severity, "error")
  assert.equal(rule.from.pathNot, "^src/cli/")
  assert.equal(rule.to.path, "^node_modules/commander(/|$)")
  assert.ok(existsSync(DC_BIN), "pinned dependency-cruiser binary must be installed")

  const root = mkdtempSync(join(tmpdir(), "peritia cli confinement "))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const writeCase = (name, extraFiles) => {
    const dir = join(root, name)
    const files = {
      ".dependency-cruiser.mjs": read(".dependency-cruiser.mjs"),
      "tsconfig.json": read("tsconfig.json"),
      "package.json": '{"type":"module"}\n',
      "node_modules/commander/package.json":
        '{"name":"commander","version":"15.1.0","type":"module","main":"./index.js","exports":{".":"./index.js"}}\n',
      "node_modules/commander/index.js": "export class Command {}\n",
      "src/cli/use.ts": 'import { Command } from "commander"\nexport const use = Command\n',
      "src/kernel/contracts/a.ts": "export const a = 1\n",
      "scripts/lib/domain.mjs": "export const d = 1\n",
      "bin/peritia.mjs": "export const cli = true\n",
      "skills/example/scripts/helper.mjs": "export const helper = 1\n",
      ...extraFiles,
    }
    for (const [rel, text] of Object.entries(files)) {
      const full = join(dir, rel)
      mkdirSync(dirname(full), { recursive: true })
      writeFileSync(full, text)
    }
    return dir
  }
  const runBoundary = (cwd) =>
    spawnSync(process.execPath, [DC_BIN, "--config", ".dependency-cruiser.mjs", "src", "scripts", "bin", "skills"], {
      cwd,
      encoding: "utf8",
    })

  const positive = runBoundary(writeCase("positive", {}))
  assert.equal(positive.status, 0, positive.stdout + positive.stderr)
  assert.match(positive.stdout + positive.stderr, /no dependency violations found/)

  const negative = writeCase("negative", {
    "scripts/lib/bad.mjs": 'import { Command } from "commander"\nexport const bad = Command\n',
    "bin/bad.mjs": 'import { Command } from "commander"\nexport const bad = Command\n',
    "src/capabilities/bad.ts": 'import { Command } from "commander"\nexport const bad = Command\n',
  })
  const rejected = runBoundary(negative)
  assert.notEqual(rejected.status, 0, rejected.stdout + rejected.stderr)
  const output = rejected.stdout + rejected.stderr
  assert.match(output, /error cli-library-confinement:/)
  assert.match(output, /scripts\/lib\/bad\.mjs/)
  assert.match(output, /bin\/bad\.mjs/)
  assert.match(output, /src\/capabilities\/bad\.ts/)
  const source = read(".dependency-cruiser.mjs")
  const excluded = boundaryConfig.options.exclude.path
  assert.ok(excluded.includes("node_modules"), "exclusion still covers node_modules")
  assert.match(source, /cli-library-confinement/)
})

test("bin launcher routes the capability pilot with no child on errors/help and unchanged child argv on valid read-only calls", (t) => {
  const base = mkdtempSync(join(tmpdir(), "peritia cli pilot bin "))
  const sentinelDir = mkdtempSync(join(tmpdir(), "peritia cli pilot sentinel "))
  t.after(() => {
    rmSync(base, { recursive: true, force: true })
    rmSync(sentinelDir, { recursive: true, force: true })
  })
  const home = join(base, "home")
  const tmp = join(base, "tmp")
  mkdirSync(home, { recursive: true })
  mkdirSync(tmp, { recursive: true })
  const skillRoot = join(base, "skills dir")
  mkdirSync(join(skillRoot, "demo-skill"), { recursive: true })
  writeFileSync(
    join(skillRoot, "demo-skill", "SKILL.md"),
    "---\nname: demo-skill\ndescription: A compact test skill for the local CLI.\n---\n\n# Demo\n",
  )
  const skillsIndex = join(base, "skills index.json")
  writeFileSync(
    skillsIndex,
    `${JSON.stringify({ version: 1, scopes: { pipeline: { skills: ["demo-skill"] } } }, null, 2)}\n`,
  )
  const project = join(base, "project with spaces")
  mkdirSync(project, { recursive: true })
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
  const before = snapshotTree(base)

  const helpCases = [
    ["capability", "--help"],
    ["capability", "list", "--help"],
    ["capability", "show", "--", "--help"],
  ]
  for (const args of helpCases) {
    const { result, spawns } = runSentinel(args)
    assert.equal(spawns.length, 1, `${args.join(" ")} must not spawn a child`)
    assert.deepEqual(spawns[0], [CLI, ...args])
    assert.equal(result.status, 0, `${args.join(" ")}: ${result.stderr}`)
    assert.equal(result.stderr, "", `${args.join(" ")} stderr`)
  }
  const errorCases = [
    ["capability"],
    ["capability", "wat"],
    ["capability", "show"],
    ["capability", "show", "--skill"],
    ["capability", "show", "--skill", "--json"],
    ["capability", "show", "--project"],
  ]
  for (const args of errorCases) {
    const { result, spawns } = runSentinel(args)
    assert.equal(result.status, 2, args.join(" "))
    assert.equal(result.stdout, "", args.join(" "))
    assert.match(result.stderr, /^peritia: /, args.join(" "))
    assert.equal(spawns.length, 1, args.join(" "))
    assert.deepEqual(spawns[0], [CLI, ...args])
  }

  const discoveryScript = join(REPO, "scripts", "capability-discovery.mjs")
  const validCases = [
    ["capability", "list", "--project", project, "--host", "opencode,claude", "--skills", skillRoot, "--skills-index", skillsIndex, "--json"],
    ["capability", "show", "demo-skill", "--project", project, "--skills", skillRoot, "--skills-index", skillsIndex, "--json"],
    ["capability", "doctor", "--project", project, "--skills", skillRoot, "--skills-index", skillsIndex, "--json"],
    ["capability", "list", "--project", "", "--json"],
  ]
  for (const args of validCases) {
    const { result, spawns } = runSentinel(args)
    const directArgs = [args[1], ...args.slice(2)]
    const direct = spawnSync(process.execPath, [discoveryScript, ...directArgs], {
      cwd: base,
      encoding: "utf8",
      env,
    })
    assert.equal(result.status, direct.status, `${args.join(" ")} status`)
    assert.equal(result.stdout, direct.stdout, `${args.join(" ")} stdout`)
    assert.equal(result.stderr, direct.stderr, `${args.join(" ")} stderr`)
    assert.equal(spawns.length, 2, `${args.join(" ")} spawns wrapper and one child`)
    assert.deepEqual(spawns[0], [CLI, ...args])
    assert.deepEqual(spawns[1], [discoveryScript, ...directArgs], "child argv must be unchanged")
  }
  assert.equal(existsSync(join(project, ".peritia")), false, "read-only capability commands must not write project state")
  assert.deepEqual(snapshotTree(base), before, "pilot bin calls must not mutate the isolated workspace")

  const relativeCheck = relative(tmpdir(), base)
  assert.equal(relativeCheck.startsWith(".."), false, "temp fixture must stay under OS tmp")
  assert.ok(!base.endsWith(sep))
})
