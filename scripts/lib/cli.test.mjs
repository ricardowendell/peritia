import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, "..", "..")
const cli = join(repo, "bin", "peritia.mjs")
const evalScript = join(repo, "scripts", "eval.mjs")
const lintScript = join(repo, "scripts", "validate-skills.mjs")
const packageJson = JSON.parse(readFileSync(join(repo, "package.json"), "utf8"))

function run(script, args, { cwd = repo } = {}) {
  return spawnSync(process.execPath, [script, ...args], { cwd, encoding: "utf8" })
}

function runCli(args, options) {
  return run(cli, args, options)
}

function assertParity(actual, expected, label) {
  assert.equal(actual.status, expected.status, `${label}: status`)
  assert.equal(actual.stdout, expected.stdout, `${label}: stdout`)
  assert.equal(actual.stderr, expected.stderr, `${label}: stderr`)
}

function tempRoot(prefix) {
  return mkdtempSync(join(tmpdir(), prefix))
}

function makeSkillRoot(base, skillName, text) {
  const root = join(base, "skills root")
  const skill = join(root, skillName)
  mkdirSync(skill, { recursive: true })
  writeFileSync(join(skill, "SKILL.md"), text)
  return root
}

function snapshotTree(dir) {
  const entries = []
  const walk = (current, rel) => {
    for (const entry of readdirSync(current, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const path = join(current, entry.name)
      const name = rel ? `${rel}/${entry.name}` : entry.name
      if (entry.isDirectory()) {
        entries.push([name, "dir"])
        walk(path, name)
      } else {
        entries.push([name, "file", readFileSync(path, "utf8")])
      }
    }
  }
  walk(dir, "")
  return entries
}

test("the package exposes a local peritia bin and Node 24 engine without changing scripts", () => {
  assert.equal(packageJson.bin?.peritia, "./bin/peritia.mjs")
  assert.equal(packageJson.engines?.node, ">=24")
  assert.equal(packageJson.name, "agent-skills")
  assert.equal(packageJson.private, true)
  assert.equal(packageJson.dependencies, undefined)
  assert.match(packageJson.scripts.lint, /validate-skills\.mjs --root skills/)
  assert.match(packageJson.scripts.selftest, /eval\.mjs check --root skills/)
  const mode = statSync(cli).mode
  assert.ok((mode & 0o111) !== 0, "bin/peritia.mjs should be executable")
})

test("help and version are stable, model-free, stdout-only and exit 0", () => {
  const pkg = packageJson.version
  const cases = [
    [["--help"], /Usage: peritia <noun> <verb>/],
    [["-h"], /Usage: peritia <noun> <verb>/],
    [["help"], /Usage: peritia <noun> <verb>/],
    [["eval", "--help"], /Usage: peritia eval <verb>/],
    [["eval", "list", "--help"], /Usage: peritia eval list/],
    [["eval", "check", "--help"], /Usage: peritia eval check/],
    [["skill", "--help"], /Usage: peritia skill <verb>/],
    [["skill", "lint", "--help"], /Usage: peritia skill lint --root <path>/],
  ]
  for (const [args, pattern] of cases) {
    const result = runCli(args)
    assert.equal(result.status, 0, `${args.join(" ")}: ${result.stderr}`)
    assert.equal(result.stderr, "", args.join(" "))
    assert.match(result.stdout, pattern)
  }
  for (const flag of ["--version", "-v"]) {
    const result = runCli([flag])
    assert.equal(result.status, 0)
    assert.equal(result.stderr, "")
    assert.equal(result.stdout, `peritia ${pkg}\n`)
  }
})

test("invalid wrapper usage fails on stderr with exit 2 and never starts a child", () => {
  const cases = [
    [],
    ["--wat"],
    ["unknown"],
    ["eval"],
    ["eval", "run", "--root", "skills"],
    ["eval", "compare", "--root", "skills"],
    ["eval", "inspect"],
    ["eval", "wat"],
    ["skill"],
    ["skill", "watch"],
    ["skill", "lint"],
    ["skill", "lint", "--root"],
    ["skill", "lint", "--root", "--json"],
    ["skill", "lint", "--root", "skills", "--json"],
    ["skill", "lint", "--root", "skills", "--root", "skills"],
    ["skill", "lint", "--wat", "skills"],
    ["skill", "lint", "skills"],
  ]
  for (const args of cases) {
    const result = runCli(args)
    assert.equal(result.status, 2, args.join(" "))
    assert.equal(result.stdout, "", args.join(" "))
    assert.match(result.stderr, /^peritia: /, args.join(" "))
  }
})

test("eval list and check match the legacy script process output and exit", () => {
  for (const args of [
    ["list", "--root", "skills", "--json"],
    ["check", "--root", "skills"],
  ]) {
    const direct = run(evalScript, args)
    const wrapper = runCli(["eval", ...args])
    assertParity(wrapper, direct, `eval ${args[0]}`)
    assert.equal(wrapper.status, 0)
  }
})

test("legacy eval failures and invalid flags preserve exact stderr and exit", () => {
  for (const args of [
    ["list", "--root", "skills", "--bogus"],
    ["list", "not-a-skill", "--root", "skills"],
    ["check", "not-a-skill", "--root", "skills"],
  ]) {
    const direct = run(evalScript, args)
    const wrapper = runCli(["eval", ...args])
    assertParity(wrapper, direct, `eval ${args.join(" ")}`)
    assert.equal(wrapper.status, direct.status)
    assert.equal(wrapper.status, 2)
  }
})

test("skill lint parity for valid, broken and behavior-preserving exit codes", () => {
  const direct = run(lintScript, ["--root", "skills"])
  const wrapper = runCli(["skill", "lint", "--root", "skills"])
  assertParity(wrapper, direct, "skill lint repo")
  assert.equal(wrapper.status, 0)

  const base = tempRoot("peritia cli spaces ")
  try {
    const goodRoot = makeSkillRoot(
      base,
      "good-skill",
      "---\nname: good-skill\ndescription: A compact test skill for the local CLI.\n---\n\n# Good\n",
    )
    const goodDirect = run(lintScript, ["--root", goodRoot], { cwd: base })
    const goodWrapper = runCli(["skill", "lint", "--root", goodRoot], { cwd: base })
    assertParity(goodWrapper, goodDirect, "skill lint good path with spaces")
    assert.equal(goodWrapper.status, 0)

    const badRoot = join(base, "bad root")
    mkdirSync(join(badRoot, "broken-skill"), { recursive: true })
    writeFileSync(join(badRoot, "broken-skill", "SKILL.md"), "no frontmatter here\n")
    const badDirect = run(lintScript, ["--root", badRoot], { cwd: base })
    const badWrapper = runCli(["skill", "lint", "--root", badRoot], { cwd: base })
    assertParity(badWrapper, badDirect, "skill lint broken path with spaces")
    assert.equal(badWrapper.status, 1)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("commands work from outside the repository with an absolute root", () => {
  const base = tempRoot("peritia outside ")
  try {
    const rootAbs = join(repo, "skills")
    const evalArgs = ["list", "--root", rootAbs, "--json"]
    const direct = run(evalScript, evalArgs, { cwd: base })
    const wrapper = runCli(["eval", ...evalArgs], { cwd: base })
    assertParity(wrapper, direct, "outside eval list")
    assert.equal(wrapper.status, 0)

    const lintArgs = ["--root", rootAbs]
    const lintDirect = run(lintScript, lintArgs, { cwd: base })
    const lintWrapper = runCli(["skill", "lint", ...lintArgs], { cwd: base })
    assertParity(lintWrapper, lintDirect, "outside skill lint")
    assert.equal(lintWrapper.status, 0)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("the wrapper is read-only and contains no model, network, shell or write behavior", () => {
  const source = readFileSync(cli, "utf8")
  assert.doesNotMatch(source, /node:(?:http|https|net|dgram|tls)/)
  assert.doesNotMatch(source, /\bfetch\s*\(/)
  assert.doesNotMatch(source, /shell\s*:\s*true/)
  assert.doesNotMatch(source, /--model|opencode/)
  assert.doesNotMatch(
    source,
    /\b(?:writeFile|writeFileSync|appendFile|appendFileSync|mkdir|mkdirSync|rmSync|renameSync|unlinkSync|createWriteStream)\b/,
  )
  const imports = [...source.matchAll(/^import .* from "([^"]+)"/gm)].map((match) => match[1]).sort()
  assert.deepEqual(imports, ["node:child_process", "node:fs", "node:path", "node:url"])
})

test("eval list/check and skill lint leave their target tree unchanged", () => {
  const base = tempRoot("peritia read only ")
  try {
    const root = makeSkillRoot(
      base,
      "demo-skill",
      "---\nname: demo-skill\ndescription: A compact test skill for the local CLI.\n---\n\n# Demo\n",
    )
    const casesDir = join(base, "evals", "demo-skill")
    mkdirSync(join(casesDir, "fixtures", "1"), { recursive: true })
    writeFileSync(join(casesDir, "fixtures", "1", "README.md"), "fixture\n")
    writeFileSync(
      join(casesDir, "cases.md"),
      "# Evals\n\n1. **Demo case.**\n   - prompt: Do the demo.\n   - expect: Leaves the fixture alone.\n   - assert: unchanged README.md\n",
    )
    const before = snapshotTree(base)
    for (const args of [
      ["eval", "list", "--root", root, "--json"],
      ["eval", "check", "--root", root],
      ["skill", "lint", "--root", root],
    ]) {
      const result = runCli(args, { cwd: base })
      assert.equal(result.status, 0, `${args.join(" ")}: ${result.stderr}`)
    }
    assert.deepEqual(snapshotTree(base), before)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})
