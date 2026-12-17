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
const reviewPacketScript = join(repo, "scripts", "review-packet.mjs")
const reviewGateScript = join(repo, "scripts", "check-review-gate.mjs")
const checkEvalRunScript = join(repo, "scripts", "check-eval-run.mjs")
const checkEvidenceScript = join(repo, "scripts", "check-evidence.mjs")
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
    [["review", "--help"], /Usage: peritia review <verb>/],
    [["review", "packet", "--help"], /Usage: peritia review packet/],
    [["review", "gate", "--help"], /Usage: peritia review gate/],
    [["evidence", "--help"], /Usage: peritia evidence <verb>/],
    [["evidence", "run", "--help"], /Usage: peritia evidence run/],
    [["evidence", "audit", "--help"], /Usage: peritia evidence audit/],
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
    ["review"],
    ["review", "wat"],
    ["review", "run"],
    ["evidence"],
    ["evidence", "wat"],
    ["evidence", "lint"],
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


function git(cwd, args) {
  const result = spawnSync("git", args, { cwd, encoding: "utf8" })
  assert.equal(result.status, 0, `git ${args.join(" ")}: ${result.stderr}`)
  return result.stdout.trim()
}

function makePacketRepo(base) {
  git(base, ["init", "-q"])
  git(base, ["config", "user.email", "cli@example.com"])
  git(base, ["config", "user.name", "CLI Test"])
  mkdirSync(join(base, "docs", "specs"), { recursive: true })
  mkdirSync(join(base, "src"), { recursive: true })
  writeFileSync(
    join(base, "docs", "specs", "SPEC-0001-demo.md"),
    "---\nid: SPEC-0001\ntitle: Demo\nstatus: ready\nfiles:\n  - src/demo.txt\n---\n# SPEC-0001: Demo\n\n## User Outcome\nDemo output exists.\n\n## Scope\n- The demo MUST write demo.txt.\n\n## Acceptance Criteria\n1. demo.txt contains demo.\n",
  )
  git(base, ["add", "-A"])
  git(base, ["commit", "-q", "-m", "base"])
  const baseSha = git(base, ["rev-parse", "HEAD"])
  writeFileSync(join(base, "src", "demo.txt"), "demo\n")
  git(base, ["add", "-A"])
  git(base, ["commit", "-q", "-m", "head"])
  const headSha = git(base, ["rev-parse", "HEAD"])
  writeFileSync(join(base, "checks.json"), "[]\n")
  return { baseSha, headSha }
}

test("CLI1 review gate matches the legacy gate on every real fixture", () => {
  const fixturesDir = join(repo, "contracts", "review", "fixtures")
  const fixtures = readdirSync(fixturesDir).filter((name) => name.endsWith(".json")).sort()
  assert.ok(fixtures.length >= 12)
  const before = Object.fromEntries(fixtures.map((name) => [name, readFileSync(join(fixturesDir, name), "utf8")]))
  for (const name of fixtures) {
    const args = ["--input", join("contracts", "review", "fixtures", name), "--json"]
    const direct = run(reviewGateScript, args)
    const wrapper = runCli(["review", "gate", ...args])
    assertParity(wrapper, direct, `review gate ${name}`)
    assert.equal(wrapper.status, 0, name)
  }
  const healthy = runCli(["review", "gate", "--input", "contracts/review/fixtures/healthy-diff.json", "--json"])
  assert.equal(healthy.status, 0)
  assert.equal(JSON.parse(healthy.stdout).decision, "allow")
  const red = runCli(["review", "gate", "--input", "contracts/review/fixtures/red-required-model-approve.json", "--json"])
  assert.equal(red.status, 0)
  assert.equal(JSON.parse(red.stdout).decision, "deny")
  const text = runCli(["review", "gate", "--input", "contracts/review/fixtures/healthy-diff.json"])
  const textDirect = run(reviewGateScript, ["--input", "contracts/review/fixtures/healthy-diff.json"])
  assertParity(text, textDirect, "review gate text")
  assert.match(text.stdout, /^decision: allow/)
  for (const name of fixtures) {
    assert.equal(readFileSync(join(fixturesDir, name), "utf8"), before[name], `${name} unchanged`)
  }
})

test("CLI1 review gate preserves malformed, missing and unknown-option failures and handles paths with spaces", () => {
  const base = tempRoot("peritia gate spaces ")
  try {
    const broken = join(base, "broken.json")
    writeFileSync(broken, "{ not json")
    for (const args of [["--input", broken], ["--input", join(base, "missing.json")], ["--wat", "x"]]) {
      const direct = run(reviewGateScript, args)
      const wrapper = runCli(["review", "gate", ...args])
      assertParity(wrapper, direct, `review gate failure ${args[0]}`)
      assert.equal(wrapper.status, 2)
    }
    const fixtureDir = join(base, "fixture dir")
    mkdirSync(fixtureDir, { recursive: true })
    const fixturePath = join(fixtureDir, "healthy copy.json")
    writeFileSync(fixturePath, readFileSync(join(repo, "contracts", "review", "fixtures", "healthy-diff.json"), "utf8"))
    const direct = run(reviewGateScript, ["--input", fixturePath, "--json"], { cwd: base })
    const wrapper = runCli(["review", "gate", "--input", fixturePath, "--json"], { cwd: base })
    assertParity(wrapper, direct, "review gate outside repo with spaces")
    assert.equal(wrapper.status, 0)
    assert.equal(JSON.parse(wrapper.stdout).decision, "allow")
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("CLI1 review packet matches the legacy collector on a temp git repo without changing it", () => {
  const base = tempRoot("peritia packet spaces ")
  try {
    const { baseSha, headSha } = makePacketRepo(base)
    const args = [
      "--repo", base,
      "--base", baseSha,
      "--head", headSha,
      "--spec", "docs/specs/SPEC-0001-demo.md",
      "--checks", join(base, "checks.json"),
      "--created-at", "2026-12-17T00:00:00.000Z",
      "--id", "cli-packet-1",
      "--json",
    ]
    const statusBefore = git(base, ["status", "--porcelain"])
    const direct = run(reviewPacketScript, args, { cwd: base })
    const wrapper = runCli(["review", "packet", ...args], { cwd: base })
    assertParity(wrapper, direct, "review packet temp repo")
    assert.equal(wrapper.status, 0, wrapper.stderr)
    const packet = JSON.parse(wrapper.stdout)
    assert.equal(packet.packet.id, "cli-packet-1")
    assert.equal(packet.collection.status, "complete")
    assert.equal(git(base, ["status", "--porcelain"]), statusBefore)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("CLI1 evidence run/audit match legacy read-only assessments and exit codes", () => {
  const base = tempRoot("peritia evidence spaces ")
  try {
    const makeRun = (name, manifest, result) => {
      const dir = join(base, name)
      mkdirSync(join(dir, "cases", "c1"), { recursive: true })
      writeFileSync(join(dir, "manifest.json"), JSON.stringify(manifest))
      writeFileSync(join(dir, "cases", "c1", "result.json"), JSON.stringify(result))
      return dir
    }
    const goodRun = makeRun(
      "good run",
      {
        status: "completed",
        arm: "baseline",
        startedAt: "2026-12-01T00:00:00.000Z",
        params: { repeat: 1, isolate: true, isolation: { isolated: true, enforced: true, mechanism: "seatbelt" } },
        isolation: { isolated: true, enforced: true, mechanism: "seatbelt" },
      },
      {
        case: 1,
        rep: 1,
        status: "passed",
        leak: [],
        isolation: { isolated: true, enforced: true, mechanism: "seatbelt" },
        skillGate: { loaded: true, source: "skill" },
        execution: { model: "fixture" },
        score: 1,
      },
    )
    const badRun = makeRun(
      "aborted run",
      { status: "aborted", arm: "baseline", startedAt: "2026-12-01T00:00:00.000Z", params: { repeat: 1 } },
      { case: 1, rep: 1, status: "passed", leak: [] },
    )
    for (const [label, args, expectedStatus] of [
      ["readable", [goodRun], 0],
      ["found", [badRun], 1],
      ["missing", [join(base, "no such run")], 2],
    ]) {
      const direct = run(checkEvalRunScript, args)
      const wrapper = runCli(["evidence", "run", ...args])
      assertParity(wrapper, direct, `evidence run ${label}`)
      assert.equal(wrapper.status, expectedStatus, `evidence run ${label}`)
    }
    const store = join(base, "empty store")
    mkdirSync(store, { recursive: true })
    const auditArgs = ["--store", store, "--json"]
    const auditDirect = run(checkEvidenceScript, auditArgs)
    const auditWrapper = runCli(["evidence", "audit", ...auditArgs])
    assertParity(auditWrapper, auditDirect, "evidence audit")
    assert.ok(auditWrapper.status === 0 || auditWrapper.status === 1)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("CLI1 dogfoods a real local packet/findings/verdict payload through review gate", () => {
  const base = tempRoot("peritia gate payload ")
  try {
    const fixture = JSON.parse(
      readFileSync(join(repo, "contracts", "review", "fixtures", "healthy-diff.json"), "utf8"),
    )
    const packetPath = join(base, "packet.json")
    const findingsPath = join(base, "findings.json")
    const verdictPath = join(base, "verdict.json")
    writeFileSync(packetPath, JSON.stringify(fixture.packet, null, 2))
    writeFileSync(findingsPath, JSON.stringify(fixture.findings, null, 2))
    writeFileSync(verdictPath, JSON.stringify(fixture.verdict, null, 2))
    const args = ["--packet", packetPath, "--findings", findingsPath, "--verdict", verdictPath, "--json"]
    for (const producer of fixture.gateOptions?.trustedProducers ?? []) args.push("--trusted-producer", producer)
    const direct = run(reviewGateScript, args, { cwd: base })
    const wrapper = runCli(["review", "gate", ...args], { cwd: base })
    assertParity(wrapper, direct, "review gate local payload")
    assert.equal(wrapper.status, 0, wrapper.stderr)
    assert.equal(JSON.parse(wrapper.stdout).decision, "allow")
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})
