// test-integrity.test.mjs — SPEC-0207 model-free test-discovery integrity.
//
// Proves the previously unwired tracked suites (scripts/check-staleness.test.mjs,
// skills/rust-luminary/scripts/scan.test.mjs) and recursive typed discovery
// (src/**/*.test.ts) are wired once into package selftest, the pre-commit hook,
// the CI validate job and the static catalog; that the catalog test globs match
// real files without overlap; and that a deliberately failing typed test in an
// isolated temporary fixture makes the configured invocation exit nonzero. All
// fixtures live under the OS temp directory and are removed; no repository,
// global state, network or model call is touched.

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
import { CATALOG, HOOK, PACKAGE_SCRIPTS, WORKFLOW } from "./check-catalog.mjs"

const here = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(here, "..", "..")

function read(rel) {
  return readFileSync(join(REPO, rel), "utf8")
}

function walkFiles(root, predicate = () => true) {
  const out = []
  const visit = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === "node_modules" || entry.name === ".git") continue
      const full = join(dir, entry.name)
      if (entry.isDirectory()) visit(full)
      else if (entry.isFile() && predicate(full)) out.push(relative(root, full).split(sep).join("/"))
    }
  }
  visit(root)
  return out.sort()
}

function escapeRegExp(text) {
  return text.replace(/[.+^${}()|[\]\\]/g, "\\$&")
}

// Match a repo-relative glob with segment-scoped `*` and zero-or-more-directory `**`.
function globMatches(pattern, path) {
  const segments = pattern.split("/")
  const parts = path.split("/")
  const seen = new Map()
  const match = (i, j) => {
    if (i === segments.length) return j === parts.length
    const key = `${i}:${j}`
    if (seen.has(key)) return seen.get(key)
    let result = false
    if (segments[i] === "**") {
      result = match(i + 1, j) || (j < parts.length && match(i, j + 1))
    } else if (j < parts.length) {
      const re = new RegExp(`^${escapeRegExp(segments[i]).replaceAll("*", "[^/]*")}$`)
      result = re.test(parts[j]) && match(i + 1, j + 1)
    }
    seen.set(key, result)
    return result
  }
  return match(0, 0)
}

const WIRED = [
  {
    id: "staleness-tests",
    command: "node --test scripts/check-staleness.test.mjs",
    argv: ["node", "--test", "scripts/check-staleness.test.mjs"],
    file: "scripts/check-staleness.test.mjs",
  },
  {
    id: "rust-luminary-tests",
    command: "node --test skills/rust-luminary/scripts/scan.test.mjs",
    argv: ["node", "--test", "skills/rust-luminary/scripts/scan.test.mjs"],
    file: "skills/rust-luminary/scripts/scan.test.mjs",
  },
  {
    id: "typed-tests",
    command: 'node --test "src/**/*.test.ts"',
    argv: ["node", "--test", "src/**/*.test.ts"],
    file: "src/kernel/contracts/markdown.test.ts",
  },
]

test("selftest, hook, CI and catalog each wire the two standalone suites and typed glob once", () => {
  const packageJson = JSON.parse(read("package.json"))
  const selftest = packageJson.scripts.selftest.split(" && ").map((command) => command.trim())
  const legacy = [
    "node --test scripts/lib/evals/*.test.mjs",
    "node --test scripts/lib/*.test.mjs",
    "node --test skills/bootstrap-project-harness/scripts/*.test.mjs",
  ]
  for (const command of [...legacy, ...WIRED.map((item) => item.command)]) {
    assert.equal(
      selftest.filter((item) => item === command).length,
      1,
      `selftest must run exactly one ${command}`,
    )
  }
  assert.equal(new Set(selftest).size, selftest.length, "selftest must not repeat a command")

  const hookCommands = read(".githooks/pre-commit")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith("node --test"))
    .map((line) => line.replace(/\s*>\s*\/dev\/null$/, ""))
  for (const item of WIRED) {
    assert.equal(
      hookCommands.filter((command) => command === item.command).length,
      1,
      `hook must run exactly one ${item.command}`,
    )
  }
  assert.equal(new Set(hookCommands).size, hookCommands.length, "hook must not repeat a test run")

  const workflowLines = read(".github/workflows/skills.yml")
    .split(/\r?\n/)
    .map((line) => line.trim())
  for (const item of WIRED) {
    assert.equal(
      workflowLines.filter((line) => line === `- run: ${item.command}`).length,
      1,
      `CI workflow must run exactly one ${item.command}`,
    )
  }
  const workflowTestCommands = workflowLines
    .filter((line) => line.startsWith("- run: node --test "))
    .map((line) => line.slice("- run: ".length))
  assert.equal(
    new Set(workflowTestCommands).size,
    workflowTestCommands.length,
    "CI workflow must not repeat a test run",
  )

  for (const item of WIRED) {
    const entry = CATALOG.checks.find((check) => check.id === item.id)
    assert.ok(entry, `catalog is missing ${item.id}`)
    assert.deepEqual(entry.argv, item.argv)
    const expectsGlob = item.id === "typed-tests"
    assert.deepEqual(entry.files, expectsGlob ? ["src/**/*.test.ts"] : [item.file])
    assert.deepEqual(entry.testGlobs, expectsGlob ? ["src/**/*.test.ts"] : [item.file])
    assert.equal(entry.modality, "model-free")
    assert.equal(entry.classification, "required")
    for (const profile of ["full", "ci", "hook"]) assert.ok(entry.profiles.includes(profile))
    assert.ok(PACKAGE_SCRIPTS.selftest.some((segment) => segment.entry === item.id))
    assert.ok(HOOK.steps.some((step) => step.entry === item.id))
    assert.ok(WORKFLOW.steps.some((step) => step.entry === item.id))
    assert.equal(existsSync(join(REPO, item.file)), true, `${item.file} must exist`)
    assert.match(read(item.file), /\btest\(/, `${item.file} must contain real tests`)
  }
})

test("catalog test globs match real repository files with no duplicate discovery", () => {
  const testGlobs = CATALOG.checks.flatMap((entry) =>
    (entry.testGlobs ?? []).map((glob) => ({ id: entry.id, glob })),
  )
  assert.equal(new Set(testGlobs.map((item) => `${item.id}:${item.glob}`)).size, testGlobs.length)

  const roots = [...new Set(testGlobs.map((item) => item.glob.split("/")[0]))]
  const files = roots.flatMap((root) =>
    walkFiles(join(REPO, root)).map((file) => `${root}/${file}`),
  )
  const owners = new Map()
  for (const { id, glob } of testGlobs) {
    for (const file of files) {
      if (!globMatches(glob, file)) continue
      assert.equal(
        owners.get(file),
        undefined,
        `${file} is discovered by both ${owners.get(file)} and ${id}`,
      )
      owners.set(file, id)
    }
  }
  assert.equal(owners.get("scripts/check-staleness.test.mjs"), "staleness-tests")
  assert.equal(owners.get("skills/rust-luminary/scripts/scan.test.mjs"), "rust-luminary-tests")
  assert.equal(owners.get("src/kernel/contracts/markdown.test.ts"), "typed-tests")
  assert.equal(owners.has("scripts/check-staleness.test.mjs"), true)
  assert.equal(globMatches("src/**/*.test.ts", "src/kernel/contracts/markdown.test.ts"), true)
  assert.equal(globMatches("scripts/lib/*.test.mjs", "scripts/check-staleness.test.mjs"), false)
})

function cleanTestEnv() {
  const env = { ...process.env }
  delete env.NODE_TEST_CONTEXT
  delete env.NODE_TEST_ENTRY
  return env
}

test("configured typed invocation executes the real markdown.test.ts under Node 24", () => {
  const typedFiles = walkFiles(join(REPO, "src"), (file) => file.endsWith(".test.ts")).map(
    (file) => `src/${file}`,
  )
  const expectedTypedTests = [
    "src/capabilities/evidence/context-decomposition.test.ts",
    "src/kernel/contracts/markdown.test.ts",
  ]
  for (const expected of expectedTypedTests) {
    assert.ok(typedFiles.includes(expected), `typed discovery must include ${expected}`)
  }
  const result = spawnSync(process.execPath, ["--test", "src/**/*.test.ts"], {
    cwd: REPO,
    encoding: "utf8",
    env: cleanTestEnv(),
  })
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`
  assert.equal(result.status, 0, output)
  assert.match(output, /typed markdown contract: empty and EOF fences keep the body boundary exact/)
  assert.equal((output.match(/typed markdown contract:/g) ?? []).length, 6)
  let discoveredTests = 0
  for (const file of typedFiles) {
    const single = spawnSync(process.execPath, ["--test", file], {
      cwd: REPO,
      encoding: "utf8",
      env: cleanTestEnv(),
    })
    const singleOutput = `${single.stdout ?? ""}${single.stderr ?? ""}`
    assert.equal(single.status, 0, singleOutput)
    const count = singleOutput.match(/ℹ tests (\d+)\b/)
    assert.ok(count, singleOutput)
    discoveredTests += Number(count[1])
  }
  assert.match(output, new RegExp(`ℹ tests ${discoveredTests}\\b`))
  assert.match(output, new RegExp(`ℹ pass ${discoveredTests}\\b`))
  assert.match(output, /ℹ fail 0\b/)
})

test("temporary typed fixtures prove recursive discovery and a failing typed test exits nonzero", () => {
  const root = mkdtempSync(join(tmpdir(), "test-integrity-typed-"))
  const write = (rel, text) => {
    const full = join(root, rel)
    mkdirSync(dirname(full), { recursive: true })
    writeFileSync(full, text)
  }
  try {
    write(
      "src/deep/nested/pass.test.ts",
      [
        'import test from "node:test"',
        'import assert from "node:assert/strict"',
        'test("nested typed pass", () => { assert.equal(1 + 1, 2) })',
        "",
      ].join("\n"),
    )
    const passing = spawnSync(process.execPath, ["--test", "src/**/*.test.ts"], {
      cwd: root,
      encoding: "utf8",
      env: cleanTestEnv(),
    })
    const passingOutput = `${passing.stdout ?? ""}${passing.stderr ?? ""}`
    assert.equal(passing.status, 0, passingOutput)
    assert.match(passingOutput, /nested typed pass/)
    assert.match(passingOutput, /ℹ tests 1\b/)
    assert.match(passingOutput, /ℹ pass 1\b/)

    write(
      "src/deep/fail.test.ts",
      [
        'import test from "node:test"',
        'import assert from "node:assert/strict"',
        'test("deliberately failing typed test", () => { assert.equal(1, 2) })',
        "",
      ].join("\n"),
    )
    const failing = spawnSync(process.execPath, ["--test", "src/**/*.test.ts"], {
      cwd: root,
      encoding: "utf8",
      env: cleanTestEnv(),
    })
    const failingOutput = `${failing.stdout ?? ""}${failing.stderr ?? ""}`
    assert.equal(failing.status, 1, failingOutput)
    assert.match(failingOutput, /deliberately failing typed test/)
    assert.match(failingOutput, /ℹ tests 2\b/)
    assert.match(failingOutput, /ℹ pass 1\b/)
    assert.match(failingOutput, /ℹ fail 1\b/)
  } finally {
    rmSync(root, { recursive: true, force: true })
    assert.equal(existsSync(root), false, "temporary typed fixture root must be cleaned up")
  }
})
