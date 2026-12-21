import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { existsSync, chmodSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { buildActivationLockOwner } from "../../src/capabilities/profiles/activation.ts"
import { digestOf, findingsDigest } from "./review-gate.mjs"
import { publishReviewPacket } from "./evidence-store-io.mjs"

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, "..", "..")
const cli = join(repo, "bin", "peritia.mjs")
const evalScript = join(repo, "scripts", "eval.mjs")
const auditEconomicsScript = join(repo, "scripts", "audit-eval-economics.mjs")
const lintScript = join(repo, "scripts", "validate-skills.mjs")
const reviewPacketScript = join(repo, "scripts", "review-packet.mjs")
const reviewGateScript = join(repo, "scripts", "check-review-gate.mjs")
const checkEvalRunScript = join(repo, "scripts", "check-eval-run.mjs")
const checkEvidenceScript = join(repo, "scripts", "check-evidence.mjs")
const evidenceContextScript = join(repo, "scripts", "evidence-context.mjs")
const specCheckScript = join(repo, "scripts", "spec-check.mjs")
const specContractScript = join(repo, "scripts", "spec-contract.mjs")
const decisionFrontierScript = join(repo, "scripts", "decision-frontier.mjs")
const domainProjectionScript = join(repo, "scripts", "domain-projection.mjs")
const implementationContractScript = join(repo, "scripts", "implementation-contract.mjs")
const implementationReceiptScript = join(repo, "scripts", "implementation-receipt.mjs")
const harnessStateScript = join(repo, "skills", "bootstrap-project-harness", "scripts", "harness-state.mjs")
const bootstrapRustScript = join(repo, "skills", "bootstrap-project-harness", "scripts", "bootstrap-rust.mjs")
const capabilityDiscoveryScript = join(repo, "scripts", "capability-discovery.mjs")
const capabilityProfileScript = join(repo, "scripts", "capability-profile.mjs")
const activationApplyScript = join(repo, "scripts", "activation-apply.mjs")
const activationRollbackScript = join(repo, "scripts", "activation-rollback.mjs")
const profileInitScript = join(repo, "scripts", "profile-init.mjs")
const projectDoctorScript = join(repo, "scripts", "project-doctor.mjs")
const packageJson = JSON.parse(readFileSync(join(repo, "package.json"), "utf8"))

function run(script, args, { cwd = repo, env = process.env } = {}) {
  return spawnSync(process.execPath, [script, ...args], { cwd, encoding: "utf8", env })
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
  assert.deepEqual(packageJson.dependencies, { commander: "15.1.0" })
  assert.equal(packageJson.dependencies.commander, "15.1.0")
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
    [["eval", "run", "--help"], /Usage: peritia eval run/],
    [["eval", "compare", "--help"], /Usage: peritia eval compare/],
    [["eval", "inspect", "--help"], /Usage: peritia eval inspect/],
    [["eval", "economics", "--help"], /Usage: peritia eval economics/],
    [["skill", "--help"], /Usage: peritia skill <verb>/],
    [["skill", "lint", "--help"], /Usage: peritia skill lint --root <path>/],
    [["review", "--help"], /Usage: peritia review <verb>/],
    [["review", "packet", "--help"], /Usage: peritia review packet/],
    [["review", "gate", "--help"], /Usage: peritia review gate/],
    [["evidence", "--help"], /Usage: peritia evidence <verb>/],
    [["evidence", "run", "--help"], /Usage: peritia evidence run/],
    [["evidence", "audit", "--help"], /Usage: peritia evidence audit/],
    [["spec", "--help"], /Usage: peritia spec <verb>/],
    [["spec", "check", "--help"], /Usage: peritia spec check/],
    [["spec", "contract", "--help"], /Usage: peritia spec contract/],
    [["spec", "frontier", "--help"], /Usage: peritia spec frontier/],
    [["spec", "project", "--help"], /Usage: peritia spec project/],
    [["implementation", "--help"], /Usage: peritia implementation <verb>/],
    [["implementation", "contract", "--help"], /Usage: peritia implementation contract/],
    [["implementation", "receipt", "--help"], /Usage: peritia implementation receipt/],
    [["bootstrap", "--help"], /Usage: peritia bootstrap <verb>/],
    [["bootstrap", "state", "--help"], /Usage: peritia bootstrap state/],
    [["bootstrap", "rust", "--help"], /Usage: peritia bootstrap rust/],
    [["capability", "--help"], /Usage: peritia capability <verb>/],
    [["capability", "list", "--help"], /Usage: peritia capability list/],
    [["capability", "show", "--help"], /Usage: peritia capability show/],
    [["capability", "doctor", "--help"], /Usage: peritia capability doctor/],
    [["activation", "--help"], /Usage: peritia activation <verb>/],
    [["activation", "plan", "--help"], /Usage: peritia activation plan/],
    [["activation", "apply", "--help"], /Usage: peritia activation apply/],
    [["activation", "rollback", "--help"], /Usage: peritia activation rollback/],
    [["init", "--help"], /Usage: peritia init/],
    [["doctor", "--help"], /Usage: peritia doctor/],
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
    ["spec"],
    ["spec", "wat"],
    ["implementation"],
    ["implementation", "wat"],
    ["bootstrap"],
    ["bootstrap", "wat"],
    ["bootstrap", "state"],
    ["bootstrap", "state", "skills"],
    ["bootstrap", "state", "--scope", "skills"],
    ["capability"],
    ["capability", "apply"],
    ["capability", "show"],
    ["capability", "show", "--json"],
    ["capability", "show", "--project", "skills"],
    ["activation"],
    ["activation", "wat"],
    ["activation", "apply", "--wat"],
    ["activation", "apply", "--plan-digest"],
    ["activation", "apply", "--plan-digest", "--help"],
    ["activation", "apply", "extra"],
    ["activation", "apply", "--help", "--wat"],
    ["activation", "rollback", "--wat"],
    ["activation", "rollback", "--yes"],
    ["activation", "rollback", "--project"],
    ["activation", "rollback", "--created-at", "--json"],
    ["activation", "rollback", "extra"],
    ["activation", "rollback", "--help", "--wat"],
    ["init", "--wat"],
    ["init", "--project"],
    ["init", "--host"],
    ["init", "--profile", "--json"],
    ["init", "--skill"],
    ["init", "--skill", "--help"],
    ["init", "--help", "--wat"],
    ["init", "extra"],
    ["doctor", "--wat"],
    ["doctor", "--project"],
    ["doctor", "--project", "--help"],
    ["doctor", "-h", "--project"],
    ["doctor", "--profile", "--json"],
    ["doctor", "--host", "opencode"],
    ["doctor", "extra"],
  ]
  for (const args of cases) {
    const result = runCli(args)
    assert.equal(result.status, 2, args.join(" "))
    assert.equal(result.stdout, "", args.join(" "))
    assert.match(result.stderr, /^peritia: /, args.join(" "))
  }
})

test("prototype-key verbs are rejected with exit 2 and no child across wrapper dispatch", () => {
  const keys = ["constructor", "toString", "__proto__", "hasOwnProperty", "valueOf", "prototype"]
  for (const key of keys) {
    for (const args of [
      ["evidence", key],
      ["evidence", key, "--help"],
      ["evidence", key, "--json"],
    ]) {
      const result = runCli(args)
      assert.equal(result.status, 2, `${args.join(" ")}: ${result.stderr}`)
      assert.equal(result.stdout, "", `${args.join(" ")} stdout`)
      assert.match(result.stderr, /^peritia: unknown evidence verb/, `${args.join(" ")} stderr`)
      assert.doesNotMatch(
        result.stderr,
        /Cannot find module|TypeError|at Module|at Object|evidence-context:/,
        `${args.join(" ")} must not start a child`,
      )
    }
  }
  for (const args of [
    ["eval", "constructor"],
    ["spec", "constructor"],
    ["implementation", "constructor"],
    ["capability", "constructor"],
  ]) {
    const result = runCli(args)
    assert.equal(result.status, 2, `${args.join(" ")}: ${result.stderr}`)
    assert.equal(result.stdout, "", `${args.join(" ")} stdout`)
    assert.match(result.stderr, /^peritia: /, `${args.join(" ")} stderr`)
    assert.doesNotMatch(result.stderr, /Cannot find module|TypeError|at Module|at Object/, args.join(" "))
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

test("CLI1 review packet surfaces effect_class descriptors without changing v1 checks schema", () => {
  const base = tempRoot("peritia packet effect ")
  try {
    const { baseSha, headSha } = makePacketRepo(base)
    const checksPath = join(base, "effect-checks.json")
    writeFileSync(
      checksPath,
      JSON.stringify(
        [
          {
            id: "explicit",
            command: process.execPath,
            args: ["-e", "process.exit(0)"],
            required: true,
            effect_class: "read_only",
          },
          { id: "defaulted", command: process.execPath, args: ["-e", "process.exit(0)"], required: true },
        ],
        null,
        2,
      ),
    )
    const args = [
      "--repo", base,
      "--base", baseSha,
      "--head", headSha,
      "--spec", "docs/specs/SPEC-0001-demo.md",
      "--checks", checksPath,
      "--trusted-producer", "review-collector@1.0.0",
      "--created-at", "2026-12-17T00:00:00.000Z",
      "--id", "cli-packet-effect",
      "--json",
    ]
    const direct = run(reviewPacketScript, args, { cwd: base })
    const wrapper = runCli(["review", "packet", ...args], { cwd: base })
    assertParity(wrapper, direct, "review packet effect classes")
    assert.equal(wrapper.status, 0, wrapper.stderr)
    const envelope = JSON.parse(wrapper.stdout)
    assert.equal(envelope.collection.status, "complete")
    assert.ok(
      envelope.collection.reasons.some(
        (reason) =>
          reason.code === "effect_class_declared" &&
          reason.predicate === "explicit" &&
          reason.effect_class === "read_only",
      ),
    )
    assert.ok(
      envelope.collection.reasons.some(
        (reason) =>
          reason.code === "effect_class_defaulted" &&
          reason.predicate === "defaulted" &&
          reason.effect_class === "unknown",
      ),
    )
    assert.deepEqual(envelope.packet.checks, [
      { id: "explicit", required: true },
      { id: "defaulted", required: true },
    ])

    const invalidPath = join(base, "invalid-checks.json")
    writeFileSync(
      invalidPath,
      JSON.stringify([
        { id: "bad", command: process.execPath, args: ["-e", "0"], required: true, effect_class: "sandbox" },
      ]),
    )
    const invalidArgs = args.map((arg) => (arg === checksPath ? invalidPath : arg))
    const directInvalid = run(reviewPacketScript, invalidArgs, { cwd: base })
    const wrapperInvalid = runCli(["review", "packet", ...invalidArgs], { cwd: base })
    assertParity(wrapperInvalid, directInvalid, "review packet invalid effect class")
    assert.equal(wrapperInvalid.status, 2)
    assert.match(wrapperInvalid.stderr, /effect_class must be one of/)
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

function seedEvalRun(dir, { status = "passed" } = {}) {
  const caseDir = join(dir, "cases", "demo--01")
  mkdirSync(caseDir, { recursive: true })
  const passed = status === "passed"
  writeFileSync(
    join(dir, "manifest.json"),
    JSON.stringify({
      run: "seed",
      dir,
      label: "demo",
      arm: "with-skill",
      model: "default",
      level: "behavior",
      repoSha: "abc",
      params: { repeat: 1, isolate: true, isolation: { enforced: true, mechanism: "seatbelt" } },
      startedAt: "2026-01-01T00:00:00.000Z",
      finishedAt: "2026-01-01T00:00:10.000Z",
      status: "completed",
      counts: { passed: passed ? 1 : 0, failed: passed ? 0 : 1, unscored: 0 },
    }),
  )
  const draw = {
    rep: 1,
    status,
    reason: passed ? "" : "file hello.txt",
    assertions: [{ kind: "reply", arg: "hello", pass: passed }],
    skillGate: { ok: true, reason: "loaded", loaded: ["demo"] },
    execution: { exit: 0, durationMs: 100, tokens: { input: 1, output: 1 }, cost: 0.01 },
    fixtureHash: "fixture",
    promptHash: "prompt",
    skillHash: "skill",
    leak: [],
    contaminated: false,
  }
  writeFileSync(
    join(caseDir, "result.json"),
    JSON.stringify({
      skill: "demo",
      case: 1,
      status,
      reps: 1,
      passed: passed ? 1 : 0,
      reason: draw.reason,
      repetitions: [draw],
    }),
  )
  writeFileSync(
    join(caseDir, "transcript.md"),
    "# Eval: demo case 1\n\n**Scratch:** /tmp/scratch\n**Exit:** 0\n**Status:** passed\n\n## Transcript\n\n```\n{\"type\":\"text\",\"part\":{\"text\":\"hello\"}}\n```\n",
  )
  return dir
}

function makeEvalCorpus(base) {
  const root = join(base, "skill root")
  mkdirSync(join(root, "skills", "demo"), { recursive: true })
  writeFileSync(
    join(root, "skills", "demo", "SKILL.md"),
    "---\nname: demo\ndescription: Demo skill for CLI2 tests.\n---\n\n# Demo\n",
  )
  mkdirSync(join(root, "evals", "demo", "fixtures", "1"), { recursive: true })
  writeFileSync(join(root, "evals", "demo", "fixtures", "1", "hello.txt"), "hello\n")
  writeFileSync(
    join(root, "evals", "demo", "cases.md"),
    "# Evals\n\n1. **Say hello.**\n\n   - prompt: Say hello.\n   - why: demo.\n   - expect: Says hello.\n   - assert: reply hello\n",
  )
  return root
}

function writeOpencodeStub(binDir, logFile) {
  mkdirSync(binDir, { recursive: true })
  const stub = join(binDir, "opencode")
  writeFileSync(
    stub,
    `#!/usr/bin/env node
import { appendFileSync, existsSync } from "node:fs";
import { join } from "node:path";
const args = process.argv.slice(2);
appendFileSync(${JSON.stringify(logFile)}, args.join(" ") + "\\n");
if (args[0] === "auth" && args[1] === "list") {
  console.log("stub auth");
  process.exit(0);
}
if (args[0] === "models") {
  console.log("demo/model");
  process.exit(0);
}
if (existsSync(join(process.cwd(), ".opencode", "skills", "demo", "SKILL.md"))) {
  console.log(JSON.stringify({
    type: "tool_use",
    part: {
      tool: "skill",
      state: {
        status: "completed",
        input: { id: "demo" },
        metadata: { metadata: { directory: join(process.cwd(), ".opencode", "skills", "demo") } },
      },
    },
  }));
}
console.log(JSON.stringify({ type: "text", part: { text: "hello" } }));
console.log(JSON.stringify({
  type: "step_finish",
  part: { cost: 0.25, tokens: { input: 10, output: 5, reasoning: 0, cache: { read: 1, write: 0 } } },
}));
`,
    { mode: 0o755 },
  )
  return stub
}

test("CLI2 model-free inspect, compare diff and economics match legacy and leave targets unchanged", () => {
  const base = tempRoot("peritia cli2 model free ")
  try {
    const home = join(base, "home")
    mkdirSync(home, { recursive: true })
    const env = { ...process.env, HOME: home }
    const runDir = seedEvalRun(join(base, "run with spaces", "seed run"))
    const beforeRun = snapshotTree(runDir)
    for (const args of [
      ["inspect", runDir],
      ["inspect", runDir, "--json"],
      ["inspect", runDir, "--leaks"],
    ]) {
      const direct = run(evalScript, args, { cwd: base, env })
      const wrapper = runCli(["eval", ...args], { cwd: base, env })
      assertParity(wrapper, direct, `eval ${args.slice(0, 2).join(" ")}`)
      assert.equal(wrapper.status, direct.status)
      assert.equal(wrapper.status, 0)
    }
    assert.deepEqual(snapshotTree(runDir), beforeRun)

    const replayDir = join(base, "replay run")
    const replayCase = join(replayDir, "cases", "implement-from-prompt--02")
    mkdirSync(replayCase, { recursive: true })
    writeFileSync(
      join(replayCase, "transcript.md"),
      "# Eval: implement-from-prompt case 2\n\n**Scratch:** /tmp/x\n**Exit:** 0\n**Status:** passed\n\n## Transcript\n\n```\n{}\n```\n",
    )
    for (const args of [
      ["inspect", replayDir, "--replay", "--verbose"],
      ["inspect", replayDir, "--replay", "--changed"],
    ]) {
      const direct = run(evalScript, args, { cwd: base, env })
      const wrapper = runCli(["eval", ...args], { cwd: base, env })
      assertParity(wrapper, direct, `eval inspect replay`)
      assert.equal(wrapper.status, direct.status)
    }

    const baseline = seedEvalRun(join(base, "baseline run"), { status: "passed" })
    const current = seedEvalRun(join(base, "current run"), { status: "failed" })
    const beforeCompare = [snapshotTree(baseline), snapshotTree(current)]
    for (const extra of [["--json"], []]) {
      const args = ["compare", baseline, current, ...extra]
      const direct = run(evalScript, args, { cwd: base, env })
      const wrapper = runCli(["eval", ...args], { cwd: base, env })
      assertParity(wrapper, direct, `eval compare run dirs ${extra.join(" ")}`)
      assert.equal(wrapper.status, 1)
    }
    assert.deepEqual(snapshotTree(baseline), beforeCompare[0])
    assert.deepEqual(snapshotTree(current), beforeCompare[1])

    const store = join(base, "store with spaces")
    seedEvalRun(join(store, "2026-01-01T00-00-00--demo"))
    const beforeStore = snapshotTree(store)
    for (const storePath of [store, join(base, "missing store")]) {
      for (const extra of [["--json"], []]) {
        const args = ["--store", storePath, ...extra]
        const direct = run(auditEconomicsScript, args, { cwd: base, env })
        const wrapper = runCli(["eval", "economics", ...args], { cwd: base, env })
        assertParity(wrapper, direct, `eval economics ${storePath} ${extra.join(" ")}`)
        assert.equal(wrapper.status, 0)
      }
    }
    assert.deepEqual(snapshotTree(store), beforeStore)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("CLI2 preserves legacy invalid-input failures without starting a model", () => {
  const base = tempRoot("peritia cli2 invalid ")
  try {
    const home = join(base, "home")
    mkdirSync(home, { recursive: true })
    const bin = join(base, "bin")
    const spawnLog = join(base, "spawns.log")
    writeOpencodeStub(bin, spawnLog)
    const env = { ...process.env, HOME: home, PATH: `${bin}:${process.env.PATH}` }
    const cases = [
      [evalScript, ["run", "--root", "skills", "--case", "abc"], ["run", "--root", "skills", "--case", "abc"]],
      [evalScript, ["run", "--root", "skills", "--unknown"], ["run", "--root", "skills", "--unknown"]],
      [evalScript, ["compare", "skills", "abc"], ["compare", "skills", "abc"]],
      [evalScript, ["inspect", "--leaks", "--judge", "default"], ["inspect", "--leaks", "--judge", "default"]],
      [evalScript, ["inspect", "--wat", "x"], ["inspect", "--wat", "x"]],
      [auditEconomicsScript, ["--store"], ["economics", "--store"]],
    ]
    for (const [script, args, wrapperArgs] of cases) {
      const direct = run(script, args, { env })
      const wrapper = runCli(["eval", ...wrapperArgs], { env })
      assertParity(wrapper, direct, `eval invalid ${wrapperArgs[0]}`)
      assert.equal(wrapper.status, 2)
    }
    assert.equal(existsSync(spawnLog), false)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("CLI2 paid-code paths work through a temp PATH opencode stub with run artifacts, resume and replay", () => {
  const base = tempRoot("peritia cli2 stub ")
  const homeWrapper = join(base, "home wrapper")
  const homeDirect = join(base, "home direct")
  const homeCompare = join(base, "home compare")
  const homeCompareDirect = join(base, "home compare direct")
  for (const dir of [homeWrapper, homeDirect, homeCompare, homeCompareDirect]) mkdirSync(dir, { recursive: true })
  const bin = join(base, "bin")
  const spawnLog = join(base, "spawns.log")
  writeOpencodeStub(bin, spawnLog)
  const root = makeEvalCorpus(base)
  const env = (home) => ({ ...process.env, HOME: home, PATH: `${bin}:${process.env.PATH}` })
  const drawSpawns = () =>
    readFileSync(spawnLog, "utf8").trim().split("\n").filter((line) => line.startsWith("run ")).length
  try {
    const runArgs = [
      "run", "demo", "1", "--arm", "without", "--root", root, "--level", "behavior",
      "--model", "demo/model", "--concurrency", "1", "--json",
    ]
    const direct = run(evalScript, runArgs, { env: env(homeDirect) })
    const wrapper = runCli(["eval", ...runArgs], { env: env(homeWrapper) })
    assert.equal(wrapper.status, 0, wrapper.stderr)
    assert.equal(direct.status, 0, direct.stderr)
    const directRecord = JSON.parse(direct.stdout)
    const wrapperRecord = JSON.parse(wrapper.stdout)
    assert.equal(wrapperRecord.counts.passed, 1)
    assert.equal(directRecord.counts.passed, 1)
    const shape = (record) =>
      record.results.map((r) => ({
        skill: r.skill,
        case: r.case,
        status: r.status,
        arm: r.arm,
        cost: r.execution?.cost,
        tokens: r.execution?.tokens,
      }))
    assert.deepEqual(shape(wrapperRecord), shape(directRecord))
    assert.equal(shape(wrapperRecord)[0].cost, 0.25)
    assert.equal(shape(wrapperRecord)[0].tokens.input, 10)

    const runsRoot = join(homeWrapper, ".local", "share", "opencode", "evals", "runs")
    const runDirs = readdirSync(runsRoot)
    assert.equal(runDirs.length, 1)
    const runDir = join(runsRoot, runDirs[0])
    const manifest = JSON.parse(readFileSync(join(runDir, "manifest.json"), "utf8"))
    assert.equal(manifest.arm, "without-skill")
    const artifact = JSON.parse(readFileSync(join(runDir, "cases", "demo--01", "result.json"), "utf8"))
    assert.equal(artifact.status, "passed")
    assert.equal(artifact.execution.cost, 0.25)
    assert.equal(artifact.execution.tokens.input, 10)
    assert.equal(existsSync(join(runDir, "cases", "demo--01", "transcript.md")), true)

    const replayArgs = ["inspect", runDir, "--replay", "--root", root]
    const replayDirect = run(evalScript, replayArgs, { env: env(homeWrapper) })
    const replayWrapper = runCli(["eval", ...replayArgs], { env: env(homeWrapper) })
    assertParity(replayWrapper, replayDirect, "eval paid-run replay")
    assert.equal(replayWrapper.status, replayDirect.status)

    const spawnsBeforeResume = drawSpawns()
    const resumeWrapper = runCli(
      ["eval", ...runArgs, "--resume", runDir],
      { env: env(homeWrapper) },
    )
    assert.equal(resumeWrapper.status, 0, resumeWrapper.stderr)
    assert.match(resumeWrapper.stderr, /resume: reusing 1 draw\(s\), 0 re-run/)
    const spawnsAfterResume = drawSpawns()
    assert.equal(spawnsAfterResume, spawnsBeforeResume)

    const compareArgs = [
      "compare", "demo", "1", "--root", root, "--level", "behavior",
      "--model", "demo/model", "--concurrency", "1", "--json",
    ]
    const compareDirect = run(evalScript, compareArgs, { env: env(homeCompareDirect) })
    const compareWrapper = runCli(["eval", ...compareArgs], { env: env(homeCompare) })
    assert.equal(compareWrapper.status, 0, compareWrapper.stderr)
    assert.equal(compareDirect.status, 0, compareDirect.stderr)
    const compareDirectRecord = JSON.parse(compareDirect.stdout)
    const compareWrapperRecord = JSON.parse(compareWrapper.stdout)
    const armShape = (record) =>
      record.arms.map((arm) => ({
        arm: arm.arm,
        passed: arm.summary.counts.passed,
        status: arm.summary.results[0]?.status,
      }))
    assert.equal(compareWrapperRecord.arms.length, compareDirectRecord.arms.length)
    assert.deepEqual(armShape(compareWrapperRecord), armShape(compareDirectRecord))
    const spawnsBeforeReuse = drawSpawns()
    const compareAgain = runCli(["eval", ...compareArgs], { env: env(homeCompare) })
    assert.equal(compareAgain.status, 0, compareAgain.stderr)
    const compareAgainRecord = JSON.parse(compareAgain.stdout)
    const spawnsAfterReuse = drawSpawns()
    assert.equal(spawnsAfterReuse, spawnsBeforeReuse)
    assert.equal(compareAgainRecord.arms.every((arm) => arm.reused === true), true)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

function materializeSnapshotFiles(root, files = []) {
  for (const entry of files) {
    const rel = typeof entry === "string" ? entry : entry.path
    if (!rel) continue
    const path = join(root, rel)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, "")
  }
}

test("CLI3 read-only spec and implementation operations match legacy fixtures and leave inputs unchanged", () => {
  const base = tempRoot("peritia cli3 spec ")
  try {
    const fixtureDir = join(repo, "scripts", "lib", "fixtures")
    const specFixtures = JSON.parse(readFileSync(join(fixtureDir, "spec-contracts.json"), "utf8"))
    const specByName = new Map(specFixtures.cases.map((item) => [item.name, item]))
    const specPaths = {}
    for (const [label, name] of [
      ["ready", "ready-feature"],
      ["blocked", "blocking-question-ready-claim"],
      ["unknown", "unknown-question-dependency"],
    ]) {
      const item = specByName.get(name)
      const file = join(base, `spec ${label}.md`)
      writeFileSync(file, item.text)
      specPaths[label] = file
      const before = readFileSync(file, "utf8")
      for (const extra of [["--json"], []]) {
        const args = ["--spec", file, ...extra]
        const direct = run(specContractScript, args, { cwd: base })
        const wrapper = runCli(["spec", "contract", ...args], { cwd: base })
        assertParity(wrapper, direct, `spec contract ${label} ${extra.join(" ")}`)
        assert.equal(wrapper.status, 0)
      }
      assert.equal(readFileSync(file, "utf8"), before)
    }
    const blocked = runCli(["spec", "contract", "--spec", specPaths.blocked, "--json"], { cwd: base })
    assert.equal(JSON.parse(blocked.stdout).readiness.status, "blocked")
    const unknown = runCli(["spec", "contract", "--spec", specPaths.unknown, "--json"], { cwd: base })
    assert.equal(JSON.parse(unknown.stdout).readiness.status, "blocked")
    assert.ok(
      JSON.parse(unknown.stdout).readiness.findings.some((finding) => finding.code === "question-dependency-unknown"),
    )
    const missingContract = run(specContractScript, ["--spec", join(base, "missing.md")], { cwd: base })
    const wrapperContract = runCli(["spec", "contract", "--spec", join(base, "missing.md")], { cwd: base })
    assertParity(wrapperContract, missingContract, "spec contract missing")
    assert.equal(wrapperContract.status, 2)
    const malformedContract = join(base, "malformed contract.md")
    writeFileSync(malformedContract, "# no frontmatter here\n")
    const malformedDirect = run(specContractScript, ["--spec", malformedContract], { cwd: base })
    const malformedWrapper = runCli(["spec", "contract", "--spec", malformedContract], { cwd: base })
    assertParity(malformedWrapper, malformedDirect, "spec contract malformed")
    assert.equal(malformedWrapper.status, 2)

    const cleanSpec = join(base, "spec clean.md")
    const badSpec = join(base, "spec bad.md")
    writeFileSync(
      cleanSpec,
      "---\nid: SPEC-9000\ntitle: Demo clean\nstatus: draft\ntask: TASK-173\nfiles:\n  - docs/cli.md\n---\n# SPEC-9000: Demo clean\n",
    )
    writeFileSync(
      badSpec,
      "---\nid: SPEC-9001\ntitle: Broken\nstatus: draft\ntask: TASK-173\nfiles:\n  - src/\n---\n# SPEC-9001: Broken\n",
    )
    const beforeClean = readFileSync(cleanSpec, "utf8")
    const beforeBad = readFileSync(badSpec, "utf8")
    for (const [file, expected] of [[cleanSpec, 0], [badSpec, 1]]) {
      for (const extra of [["--json"], []]) {
        const args = ["--spec", file, ...extra]
        const direct = run(specCheckScript, args, { cwd: repo })
        const wrapper = runCli(["spec", "check", ...args], { cwd: repo })
        assertParity(wrapper, direct, `spec check ${file.includes("bad") ? "bad" : "clean"} ${extra.join(" ")}`)
        assert.equal(wrapper.status, expected)
      }
    }
    for (const [cwd, args] of [
      [repo, []],
      [repo, ["--spec", join(base, "absent.md")]],
      [base, ["--spec", cleanSpec]],
    ]) {
      const direct = run(specCheckScript, args, { cwd })
      const wrapper = runCli(["spec", "check", ...args], { cwd })
      assertParity(wrapper, direct, "spec check error/cwd")
      assert.equal(wrapper.status, 2)
    }
    assert.equal(readFileSync(cleanSpec, "utf8"), beforeClean)
    assert.equal(readFileSync(badSpec, "utf8"), beforeBad)

    const frontierFixtures = JSON.parse(readFileSync(join(fixtureDir, "decision-frontiers.json"), "utf8"))
    const validFrontier = frontierFixtures.validation_cases.find((item) => item.name === "valid-open")
    const invalidFrontier = frontierFixtures.validation_cases.find((item) => item.name === "persistence-not-warranted")
    const frontierPath = join(base, "frontier.json")
    const invalidFrontierPath = join(base, "invalid frontier.json")
    writeFileSync(frontierPath, JSON.stringify(validFrontier.frontier, null, 2))
    writeFileSync(invalidFrontierPath, JSON.stringify(invalidFrontier.frontier, null, 2))
    for (const [file, expected, extra] of [
      [frontierPath, 0, ["--json"]],
      [invalidFrontierPath, 1, ["--json"]],
    ]) {
      const args = ["--frontier", file, ...extra]
      const direct = run(decisionFrontierScript, args, { cwd: base })
      const wrapper = runCli(["spec", "frontier", ...args], { cwd: base })
      assertParity(wrapper, direct, "spec frontier")
      assert.equal(wrapper.status, expected)
    }
    const blockingCase = frontierFixtures.readiness_cases.find((item) => item.name === "blocks-matching-spec")
    const blockingFrontierPath = join(base, "blocking frontier.json")
    const blockingSpec = join(base, "spec blocking.md")
    writeFileSync(blockingFrontierPath, JSON.stringify(blockingCase.frontier, null, 2))
    writeFileSync(
      blockingSpec,
      "---\nid: SPEC-9100\ntitle: Demo\nstatus: ready\nprofile: feature\nfiles:\n  - src/demo.mjs\n---\n# SPEC-9100: Demo\n\n## User Outcome\nDemo works.\n\n## Scope\n- The demo MUST stay small.\n\n## Acceptance Criteria\n1. Demo is small.\n",
    )
    for (const extra of [["--json"], []]) {
      const args = ["--frontier", blockingFrontierPath, "--spec", blockingSpec, ...extra]
      const direct = run(decisionFrontierScript, args, { cwd: base })
      const wrapper = runCli(["spec", "frontier", ...args], { cwd: base })
      assertParity(wrapper, direct, `spec frontier readiness ${extra.join(" ")}`)
      assert.equal(wrapper.status, 0)
      if (extra.includes("--json")) {
        const report = JSON.parse(wrapper.stdout)
        assert.equal(report.readiness.status, "blocked")
        assert.deepEqual(report.readiness.frontier_blockers, ["Q-1"])
      } else {
        assert.match(wrapper.stdout, /readiness: blocked/)
      }
    }

    const domainFixtures = JSON.parse(readFileSync(join(fixtureDir, "domain-projections.json"), "utf8"))
    const validDomain = domainFixtures.domain_cases.find((item) => item.name === "valid-full")
    const invalidDomain = domainFixtures.domain_cases.find((item) => item.name === "candidate-item")
    const domainPath = join(base, "domain.md")
    const invalidDomainPath = join(base, "candidate domain.md")
    writeFileSync(domainPath, validDomain.markdown)
    writeFileSync(invalidDomainPath, invalidDomain.markdown)
    for (const [scriptArgs, wrapperArgs, expected] of [
      [
        ["--domain", domainPath, "--consumer", "groom-backlog", "--json"],
        ["spec", "project", "--domain", domainPath, "--consumer", "groom-backlog", "--json"],
        0,
      ],
      [["--domain", invalidDomainPath, "--json"], ["spec", "project", "--domain", invalidDomainPath, "--json"], 1],
      [
        [
          "--glossary", join(repo, "docs", "glossary.md"),
          "--consumer", "groom-backlog",
          "--confirmed-by", "Peritia project glossary",
          "--source", "docs/glossary.md",
          "--json",
        ],
        [
          "spec", "project",
          "--glossary", join(repo, "docs", "glossary.md"),
          "--consumer", "groom-backlog",
          "--confirmed-by", "Peritia project glossary",
          "--source", "docs/glossary.md",
          "--json",
        ],
        0,
      ],
    ]) {
      const direct = run(domainProjectionScript, scriptArgs, { cwd: base })
      const wrapper = runCli(wrapperArgs, { cwd: base })
      assertParity(wrapper, direct, "spec project")
      assert.equal(wrapper.status, expected)
      if (expected === 0) assert.ok(JSON.parse(wrapper.stdout).projection.terms.length > 0)
    }

    const contractFixtures = JSON.parse(readFileSync(join(fixtureDir, "implementation-contracts.json"), "utf8"))
    const contractByName = new Map(contractFixtures.cases.map((item) => [item.name, item]))
    for (const name of ["valid", "stale-spec", "missing-read-dependency", "unauthorized-exception", "lost-must-not"]) {
      const item = contractByName.get(name)
      const root = join(base, `contract read root ${name}`)
      mkdirSync(root, { recursive: true })
      materializeSnapshotFiles(root, item.snapshot?.files ?? [])
      const specFile = join(base, `contract spec ${name}.md`)
      const promptFile = join(base, `contract prompt ${name}.md`)
      writeFileSync(specFile, item.specText)
      writeFileSync(promptFile, item.promptText)
      const beforeSpec = readFileSync(specFile, "utf8")
      const beforePrompt = readFileSync(promptFile, "utf8")
      const beforeRoot = snapshotTree(root)
      for (const extra of [["--json"], []]) {
        const args = ["--spec", specFile, "--prompt", promptFile, "--root", root, ...extra]
        const direct = run(implementationContractScript, args, { cwd: base })
        const wrapper = runCli(["implementation", "contract", ...args], { cwd: base })
        assertParity(wrapper, direct, `implementation contract ${name}`)
        assert.equal(wrapper.status, item.expected.ok ? 0 : 1)
      }
      assert.equal(readFileSync(specFile, "utf8"), beforeSpec)
      assert.equal(readFileSync(promptFile, "utf8"), beforePrompt)
      assert.deepEqual(snapshotTree(root), beforeRoot)
    }
    const validContract = contractByName.get("valid")
    const stampRoot = join(base, "contract stamp root")
    mkdirSync(stampRoot, { recursive: true })
    materializeSnapshotFiles(stampRoot, validContract.snapshot?.files ?? [])
    const unstamped = validContract.promptText
      .split("\n")
      .filter((line) => !line.startsWith("contract_sha:"))
      .join("\n")
    const stampPrompt = join(base, "stamp prompt.md")
    const stampSpec = join(base, "stamp spec.md")
    writeFileSync(stampPrompt, unstamped)
    writeFileSync(stampSpec, validContract.specText)
    const beforeStamp = readFileSync(stampPrompt, "utf8")
    const stampArgs = ["--spec", stampSpec, "--prompt", stampPrompt, "--root", stampRoot, "--stamp"]
    const stampDirect = run(implementationContractScript, stampArgs, { cwd: base })
    const stampWrapper = runCli(["implementation", "contract", ...stampArgs], { cwd: base })
    assertParity(stampWrapper, stampDirect, "implementation contract stamp")
    assert.equal(stampWrapper.status, 0)
    assert.match(stampWrapper.stdout, /contract_sha:/)
    assert.equal(readFileSync(stampPrompt, "utf8"), beforeStamp)

    const receiptFixtures = JSON.parse(readFileSync(join(fixtureDir, "implementation-receipts.json"), "utf8"))
    const receiptByName = new Map(receiptFixtures.cases.map((item) => [item.name, item]))
    for (const [name, expected] of [
      ["valid-red-green", 0],
      ["self-asserted-success", 1],
      ["missing-test-evidence", 1],
      ["invalid-evidence", 1],
      ["unverified-read-dependency", 1],
    ]) {
      const item = receiptByName.get(name)
      const dir = join(base, `receipt ${name}`)
      mkdirSync(dir, { recursive: true })
      const receiptPath = join(dir, "receipt.json")
      const contextPath = join(dir, "context.json")
      writeFileSync(receiptPath, JSON.stringify(item.input.receipt, null, 2))
      writeFileSync(contextPath, JSON.stringify(item.input.context, null, 2))
      const before = snapshotTree(dir)
      for (const extra of [["--json"], []]) {
        const args = ["--receipt", receiptPath, "--context", contextPath, ...extra]
        const direct = run(implementationReceiptScript, args, { cwd: base })
        const wrapper = runCli(["implementation", "receipt", ...args], { cwd: base })
        assertParity(wrapper, direct, `implementation receipt ${name}`)
        assert.equal(wrapper.status, expected)
      }
      assert.deepEqual(snapshotTree(dir), before)
    }
    const brokenReceipt = join(base, "broken receipt.json")
    writeFileSync(brokenReceipt, "{ not json")
    const brokenArgs = ["--receipt", brokenReceipt, "--context", brokenReceipt]
    const brokenDirect = run(implementationReceiptScript, brokenArgs, { cwd: base })
    const brokenWrapper = runCli(["implementation", "receipt", ...brokenArgs], { cwd: base })
    assertParity(brokenWrapper, brokenDirect, "implementation receipt broken json")
    assert.equal(brokenWrapper.status, 2)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

function cli4SnapshotTree(dir) {
  const entries = []
  const walk = (current, rel) => {
    for (const item of readdirSync(current, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const path = join(current, item.name)
      const name = rel ? `${rel}/${item.name}` : item.name
      if (item.isSymbolicLink()) {
        entries.push([name, "symlink", readlinkSync(path)])
      } else if (item.isDirectory()) {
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

test("CLI4 capability list/show/doctor and activation plan match their scripts and stay read-only", () => {
  const base = tempRoot("peritia cli4 ")
  const home = join(base, "home")
  const project = join(base, "project")
  mkdirSync(home, { recursive: true })
  mkdirSync(project, { recursive: true })
  const env = { ...process.env, HOME: home }
  try {
    const linkDir = join(project, ".opencode", "skills")
    mkdirSync(linkDir, { recursive: true })
    symlinkSync(join(repo, "skills", "review-code"), join(linkDir, "review-code"))
    mkdirSync(join(project, ".peritia"), { recursive: true })
    writeFileSync(
      join(project, ".peritia", "profile.json"),
      JSON.stringify({ version: 1, extends: "python", hosts: ["opencode", "claude"] }, null, 2) + "\n",
    )
    const beforeProject = cli4SnapshotTree(project)
    const beforeHome = cli4SnapshotTree(home)

    for (const [directArgs, wrapperArgs, expected] of [
      [["list", "--project", project, "--json"], ["capability", "list", "--project", project, "--json"], 0],
      [["list", "--project", project], ["capability", "list", "--project", project], 0],
      [["show", "review-code", "--project", project, "--json"], ["capability", "show", "review-code", "--project", project, "--json"], 0],
      [["doctor", "--project", project, "--json"], ["capability", "doctor", "--project", project, "--json"], 0],
      [["list", "--project", project, "--host", "codex", "--json"], ["capability", "list", "--project", project, "--host", "codex", "--json"], 1],
    ]) {
      const direct = run(capabilityDiscoveryScript, directArgs, { cwd: base, env })
      const wrapper = runCli(wrapperArgs, { cwd: base, env })
      assertParity(wrapper, direct, `capability ${wrapperArgs[1]}`)
      assert.equal(wrapper.status, expected, `${wrapperArgs.join(" ")}: ${wrapper.stderr}`)
    }
    const listed = runCli(["capability", "list", "--project", project, "--json"], { cwd: base, env })
    assert.deepEqual(
      JSON.parse(listed.stdout).hosts.map((host) => host.host),
      ["opencode", "copilot", "claude"],
    )
    const shown = runCli(["capability", "show", "review-code", "--project", project, "--json"], { cwd: base, env })
    assert.equal(JSON.parse(shown.stdout).command, "show")
    assert.deepEqual(JSON.parse(shown.stdout).skills.map((item) => item.id), ["review-code"])

    for (const [directArgs, wrapperArgs, expected] of [
      [["--project", project, "--json"], ["activation", "plan", "--project", project, "--json"], 0],
      [["--project", project], ["activation", "plan", "--project", project], 0],
    ]) {
      const direct = run(capabilityProfileScript, directArgs, { cwd: base, env })
      const wrapper = runCli(wrapperArgs, { cwd: base, env })
      assertParity(wrapper, direct, `activation ${wrapperArgs[1]}`)
      assert.equal(wrapper.status, expected, `${wrapperArgs.join(" ")}: ${wrapper.stderr}`)
    }
    const planned = runCli(["activation", "plan", "--project", project, "--json"], { cwd: base, env })
    const planReport = JSON.parse(planned.stdout)
    assert.equal(planReport.profile.name, null)
    assert.ok(planReport.plan.operations.length > 0)
    assert.ok(planReport.plan.operations.some((operation) => operation.action === "create-link"))
    assert.equal(
      planReport.plan.operations.every(
        (operation) => operation.action === "create-link" || operation.action === "skip",
      ),
      true,
    )

    const malformed = join(base, "malformed profile.json")
    writeFileSync(malformed, "{ not json")
    const malformedDirect = run(capabilityProfileScript, ["--project", project, "--profile", malformed], {
      cwd: base,
      env,
    })
    const malformedWrapper = runCli(
      ["activation", "plan", "--project", project, "--profile", malformed],
      { cwd: base, env },
    )
    assertParity(malformedWrapper, malformedDirect, "activation plan malformed profile")
    assert.equal(malformedWrapper.status, 2)

    assert.deepEqual(cli4SnapshotTree(project), beforeProject)
    assert.deepEqual(cli4SnapshotTree(home), beforeHome)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("activation apply/rollback wrapper dispatch matches legacy scripts with deterministic fixed timestamps and no global mutation", () => {
  const base = tempRoot("peritia cli activation ")
  try {
    const home = join(base, "home")
    mkdirSync(join(home, ".config", "opencode", "skills", "unrelated-skill"), { recursive: true })
    writeFileSync(join(home, ".config", "opencode", "skills", "unrelated-skill", "SKILL.md"), "sentinel\n")
    const env = { ...process.env, HOME: home, XDG_CONFIG_HOME: join(home, ".config") }
    const project = join(base, "project with spaces")
    mkdirSync(join(project, ".peritia"), { recursive: true })
    writeFileSync(
      join(project, ".peritia", "profile.json"),
      `${JSON.stringify({ version: 1, extends: "core" }, null, 2)}\n`,
    )
    const plan = run(capabilityProfileScript, ["--project", project, "--json"], { cwd: base, env })
    assert.equal(plan.status, 0, plan.stderr)
    const digest = JSON.parse(plan.stdout).digest
    const beforeHome = cli4SnapshotTree(home)
    const createdAt = "2026-12-18T00:00:00.000Z"
    const rollbackAt = "2026-12-18T00:00:01.000Z"
    const applyArgs = [
      "--project", project, "--plan-digest", digest, "--yes",
      "--created-at", createdAt, "--json",
    ]
    const rollbackArgs = ["--project", project, "--created-at", rollbackAt, "--json"]

    const directApply = run(activationApplyScript, applyArgs, { cwd: base, env })
    assert.equal(directApply.status, 0, directApply.stderr)
    assert.equal(JSON.parse(directApply.stdout).status, "applied")
    const directRollback = run(activationRollbackScript, rollbackArgs, { cwd: base, env })
    assert.equal(directRollback.status, 0, directRollback.stderr)
    assert.equal(JSON.parse(directRollback.stdout).status, "rolled_back")

    const wrapperApply = runCli(["activation", "apply", ...applyArgs], { cwd: base, env })
    assertParity(wrapperApply, directApply, "activation apply")
    assert.equal(wrapperApply.status, 0)
    const wrapperRollback = runCli(["activation", "rollback", ...rollbackArgs], { cwd: base, env })
    assertParity(wrapperRollback, directRollback, "activation rollback")
    assert.equal(wrapperRollback.status, 0)

    const repeatWrapper = runCli(["activation", "rollback", ...rollbackArgs], { cwd: base, env })
    assert.equal(repeatWrapper.status, 0, repeatWrapper.stderr)
    assert.equal(JSON.parse(repeatWrapper.stdout).status, "noop")
    const repeatDirect = run(activationRollbackScript, rollbackArgs, { cwd: base, env })
    assertParity(repeatWrapper, repeatDirect, "activation rollback noop")

    const refusedWrapper = runCli(
      ["activation", "apply", "--project", project, "--yes", "--json"],
      { cwd: base, env },
    )
    const refusedDirect = run(
      activationApplyScript,
      ["--project", project, "--yes", "--json"],
      { cwd: base, env },
    )
    assertParity(refusedWrapper, refusedDirect, "activation apply refusal")
    assert.equal(refusedWrapper.status, 1)
    assert.equal(JSON.parse(refusedWrapper.stdout).status, "refused")

    for (const [args, pattern] of [
      [["activation", "apply", "--help"], /Usage: peritia activation apply/],
      [["activation", "rollback", "--help"], /Usage: peritia activation rollback/],
    ]) {
      const help = runCli(args, { cwd: base, env })
      assert.equal(help.status, 0, help.stderr)
      assert.equal(help.stderr, "")
      assert.match(help.stdout, pattern)
    }
    for (const args of [
      ["activation", "apply", "--plan-digest", "--help"],
      ["activation", "rollback", "--created-at", "--json"],
      ["activation", "rollback", "--yes"],
      ["activation", "apply", "--wat"],
    ]) {
      const usage = runCli(args, { cwd: base, env })
      assert.equal(usage.status, 2, args.join(" "))
      assert.equal(usage.stdout, "", args.join(" "))
      assert.match(usage.stderr, /^peritia: /, args.join(" "))
    }
    assert.deepEqual(cli4SnapshotTree(home), beforeHome, "global HOME root is untouched")
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("activation apply/rollback help reports observed recovery truthfully and failed apply maps to exit 1 with wrapper parity", (t) => {
  if (typeof process.getuid === "function" && process.getuid() === 0) {
    t.skip("root bypasses directory permissions")
    return
  }
  const base = tempRoot("peritia cli activation recovery ")
  try {
    const home = join(base, "home")
    mkdirSync(home, { recursive: true })
    const env = { ...process.env, HOME: home, XDG_CONFIG_HOME: join(home, ".config") }
    const project = join(base, "project")
    mkdirSync(join(project, ".peritia"), { recursive: true })
    writeFileSync(
      join(project, ".peritia", "profile.json"),
      `${JSON.stringify({ version: 1, extends: "core" }, null, 2)}\n`,
    )
    const plan = run(capabilityProfileScript, ["--project", project, "--json"], { cwd: base, env })
    assert.equal(plan.status, 0, plan.stderr)
    const digest = JSON.parse(plan.stdout).digest

    for (const args of [
      ["activation", "apply", "--help"],
      ["activation", "rollback", "--help"],
    ]) {
      const wrapperHelp = runCli(args, { cwd: base, env })
      assert.equal(wrapperHelp.status, 0, wrapperHelp.stderr)
      assert.equal(wrapperHelp.stderr, "")
      assert.match(wrapperHelp.stdout, /recovery-required/)
      assert.doesNotMatch(wrapperHelp.stdout, /auto-restores|auto-restored/)
      const directHelp = run(
        args[1] === "apply" ? activationApplyScript : activationRollbackScript,
        ["--help"],
        { cwd: base, env },
      )
      assert.equal(directHelp.status, 0, directHelp.stderr)
      assert.match(directHelp.stdout, /recovery-required/)
      assert.doesNotMatch(directHelp.stdout, /auto-restores|auto-restored/)
    }

    const stateDir = join(project, ".peritia", "activation")
    const opencodeDir = join(project, ".opencode")
    mkdirSync(stateDir, { recursive: true })
    mkdirSync(opencodeDir, { recursive: true })
    chmodSync(opencodeDir, 0o555)
    try {
      const args = [
        "--project",
        project,
        "--plan-digest",
        digest,
        "--yes",
        "--created-at",
        "2026-12-18T00:00:00.000Z",
        "--json",
      ]
      const direct = run(activationApplyScript, args, { cwd: base, env })
      for (const name of ["backup.json", "receipt.json", "journal.json"]) {
        rmSync(join(stateDir, name), { force: true })
      }
      const wrapper = runCli(["activation", "apply", ...args], { cwd: base, env })
      assert.equal(wrapper.status, direct.status, "activation apply failed parity: status")
      assert.equal(wrapper.stderr, direct.stderr, "activation apply failed parity: stderr")
      assert.equal(
        wrapper.stdout.replace(/\.tmp-\d+-\d+/g, ".tmp-PID"),
        direct.stdout.replace(/\.tmp-\d+-\d+/g, ".tmp-PID"),
        "activation apply failed parity: normalized stdout",
      )
      assert.equal(wrapper.status, 1, wrapper.stderr)
      assert.equal(wrapper.stderr, "")
      const output = JSON.parse(wrapper.stdout)
      assert.equal(output.status, "failed")
      assert.equal(output.ok, false)
      assert.ok(output.diagnostics.some((item) => item.code === "apply-failed"))
      assert.equal(output.recovery.outcome, "verified")
      assert.doesNotMatch(output.message, /auto-restored|reverted/i)
      assert.equal(existsSync(join(project, ".opencode", "skills")), false)
      assert.equal(existsSync(join(stateDir, "backup.json")), true)
      const failureReceipt = JSON.parse(readFileSync(join(stateDir, "receipt.json"), "utf8"))
      assert.equal(failureReceipt.status, "failed")
      assert.equal(existsSync(join(stateDir, "lock")), false, "lock released after failed apply")
    } finally {
      chmodSync(opencodeDir, 0o755)
    }
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("activation apply/rollback help documents durable journal/fsync limits truthfully and post-mutation compensation failure exits 1", () => {
  const base = tempRoot("peritia cli activation durable ")
  try {
    const home = join(base, "home")
    mkdirSync(home, { recursive: true })
    const env = { ...process.env, HOME: home, XDG_CONFIG_HOME: join(home, ".config") }
    const project = join(base, "project")
    mkdirSync(join(project, ".peritia"), { recursive: true })
    writeFileSync(
      join(project, ".peritia", "profile.json"),
      `${JSON.stringify({ version: 1, extends: "core" }, null, 2)}\n`,
    )
    const plan = run(capabilityProfileScript, ["--project", project, "--json"], { cwd: base, env })
    assert.equal(plan.status, 0, plan.stderr)
    const digest = JSON.parse(plan.stdout).digest

    for (const args of [
      ["activation", "apply", "--help"],
      ["activation", "rollback", "--help"],
    ]) {
      const wrapperHelp = runCli(args, { cwd: base, env })
      assert.equal(wrapperHelp.status, 0, wrapperHelp.stderr)
      assert.equal(wrapperHelp.stderr, "")
      assert.match(wrapperHelp.stdout, /recovery-required/)
      assert.match(wrapperHelp.stdout, /journal\.json|durable|fsync/)
      assert.match(wrapperHelp.stdout, /lock|concurrency/i)
      assert.doesNotMatch(wrapperHelp.stdout, /auto-restores|auto-restored/)
      const directHelp = run(
        args[1] === "apply" ? activationApplyScript : activationRollbackScript,
        ["--help"],
        { cwd: base, env },
      )
      assert.equal(directHelp.status, 0, directHelp.stderr)
      assert.match(directHelp.stdout, /recovery-required/)
      assert.match(directHelp.stdout, /journal\.json|durable|fsync/)
      assert.match(directHelp.stdout, /lock|concurrency/i)
      assert.doesNotMatch(directHelp.stdout, /auto-restores|auto-restored/)
    }

    const ioUrl = new URL("./activation-io.mjs", import.meta.url).href
    const childCode = `
import { runActivationApply } from ${JSON.stringify(ioUrl)}
const result = await runActivationApply(
  {
    project: process.env.PERITIA_TEST_PROJECT,
    planDigest: process.env.PERITIA_TEST_DIGEST,
    yes: true,
    createdAt: "2026-12-18T00:00:00.000Z",
  },
  {
    hooks: {
      beforeOperation({ index }) {
        if (index === 1) throw new Error("injected post-mutation failure")
      },
      beforeCompensation({ target }) {
        if (target === ".opencode/skills/find-blind-spots") {
          throw new Error("injected post-mutation compensation failure")
        }
      },
    },
  },
)
process.stdout.write(JSON.stringify(result))
process.exitCode = result.status === "applied" || result.status === "noop" ? 0 : 1
`
    const child = spawnSync(process.execPath, ["--input-type=module", "-e", childCode], {
      encoding: "utf8",
      env: { ...env, PERITIA_TEST_PROJECT: project, PERITIA_TEST_DIGEST: digest },
    })
    assert.equal(child.status, 1, child.stderr)
    const output = JSON.parse(child.stdout)
    assert.equal(output.status, "failed")
    assert.equal(output.ok, false)
    assert.equal(output.recovery.outcome, "recovery-required")
    assert.deepEqual(output.recovery.affectedTargets, [".opencode/skills/find-blind-spots"])
    assert.ok(output.recovery.targets.length === 3)
    assert.ok(output.diagnostics.some((item) => item.code === "apply-failed"))
    assert.ok(output.diagnostics.some((item) => item.code === "compensation-failed"))
    const receipt = JSON.parse(
      readFileSync(join(project, ".peritia", "activation", "receipt.json"), "utf8"),
    )
    assert.equal(receipt.status, "failed")
    assert.equal(receipt.recovery.outcome, "recovery-required")

    // Existing CLI/wrapper surfaces the failed state as exit 1 without
    // executing automatic retry or recovery.
    const before = cli4SnapshotTree(project)
    const directRollback = run(
      activationRollbackScript,
      ["--project", project, "--created-at", "2026-12-18T00:00:01.000Z", "--json"],
      { cwd: base, env },
    )
    const wrapperRollback = runCli(
      ["activation", "rollback", "--project", project, "--created-at", "2026-12-18T00:00:01.000Z", "--json"],
      { cwd: base, env },
    )
    assertParity(wrapperRollback, directRollback, "activation rollback after compensation failure")
    assert.equal(wrapperRollback.status, 1, wrapperRollback.stderr)
    assert.equal(wrapperRollback.stderr, "")
    const rollbackOutput = JSON.parse(wrapperRollback.stdout)
    assert.equal(rollbackOutput.status, "refused")
    assert.ok(rollbackOutput.diagnostics.some((item) => item.code === "receipt-not-applied"))
    assert.deepEqual(cli4SnapshotTree(project), before)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("top-level init and doctor dispatch with wrapper-owned help/usage, parity and read-only doctor", () => {
  const base = tempRoot("peritia cli first-run ")
  const home = join(base, "home")
  const project = join(base, "project")
  mkdirSync(home, { recursive: true })
  mkdirSync(project, { recursive: true })
  const env = { ...process.env, HOME: home }
  try {
    const initArgs = [
      "--project", project, "--host", "opencode,claude", "--profile", "python",
      "--skill", "rust-luminary", "--json",
    ]
    const direct = run(profileInitScript, initArgs, { cwd: base, env })
    assert.equal(direct.status, 0, direct.stderr)
    const createdProfile = readFileSync(join(project, ".peritia", "profile.json"), "utf8")
    rmSync(join(project, ".peritia"), { recursive: true, force: true })
    const wrapper = runCli(["init", ...initArgs], { cwd: base, env })
    assertParity(wrapper, direct, "init")
    assert.equal(readFileSync(join(project, ".peritia", "profile.json"), "utf8"), createdProfile)

    const refusedDirect = run(profileInitScript, ["--project", project, "--json"], { cwd: base, env })
    const refusedWrapper = runCli(["init", "--project", project, "--json"], { cwd: base, env })
    assertParity(refusedWrapper, refusedDirect, "init refusal")
    assert.equal(refusedWrapper.status, 1)
    assert.equal(refusedWrapper.stdout, "")
    assert.match(refusedWrapper.stderr, /already exists/)
    const beforeRefused = snapshotTree(project)
    const refusedAgain = runCli(["init", "--project", project], { cwd: base, env })
    assert.equal(refusedAgain.status, 1)
    assert.deepEqual(snapshotTree(project), beforeRefused)

    const forcedDirect = run(profileInitScript, ["--project", project, "--force", "--json"], { cwd: base, env })
    assert.equal(forcedDirect.status, 0, forcedDirect.stderr)
    assert.equal(JSON.parse(forcedDirect.stdout).action, "overwritten")
    const forcedWrapper = runCli(["init", "--project", project, "--force", "--json"], { cwd: base, env })
    assert.equal(forcedWrapper.status, 0, forcedWrapper.stderr)
    assert.equal(JSON.parse(forcedWrapper.stdout).action, "overwritten")

    const beforeInvalid = snapshotTree(project)
    for (const args of [
      ["init", "--project", project, "--wat"],
      ["init", "--project"],
      ["doctor", "--host", "opencode", "--project", project],
    ]) {
      const result = runCli(args, { cwd: base, env })
      assert.equal(result.status, 2, args.join(" "))
      assert.equal(result.stdout, "", args.join(" "))
      assert.match(result.stderr, /^peritia: /, args.join(" "))
      assert.deepEqual(snapshotTree(project), beforeInvalid)
    }

    const beforeProject = snapshotTree(project)
    const beforeHome = snapshotTree(home)
    for (const extra of [["--json"], []]) {
      const args = ["--project", project, ...extra]
      const directDoctor = run(projectDoctorScript, args, { cwd: base, env })
      const wrapperDoctor = runCli(["doctor", ...args], { cwd: base, env })
      assertParity(wrapperDoctor, directDoctor, `doctor ${extra.join(" ")}`)
      assert.ok(wrapperDoctor.status === 0 || wrapperDoctor.status === 1, wrapperDoctor.stderr)
    }
    assert.deepEqual(snapshotTree(project), beforeProject)
    assert.deepEqual(snapshotTree(home), beforeHome)

    const emptyProject = join(base, "empty project")
    mkdirSync(emptyProject, { recursive: true })
    const missing = runCli(["doctor", "--project", emptyProject], { cwd: base, env })
    assert.equal(missing.status, 2)
    assert.equal(missing.stdout, "")
    assert.match(missing.stderr, /peritia init/)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("top-level help is standalone only and value-position tokens keep direct parity", () => {
  const base = tempRoot("peritia cli help values ")
  try {
    const project = join(base, "project")
    mkdirSync(project, { recursive: true })
    const before = snapshotTree(project)
    const helpArgs = ["init", "--project", project, "--help"]
    const directHelp = run(profileInitScript, ["--project", project, "--help"], { cwd: base })
    const wrapperHelp = runCli(helpArgs, { cwd: base })
    assert.equal(directHelp.status, 0, directHelp.stderr)
    assert.equal(directHelp.stderr, "")
    assert.match(directHelp.stdout, /^Usage: node scripts\/profile-init\.mjs/)
    assert.equal(wrapperHelp.status, 0, wrapperHelp.stderr)
    assert.equal(wrapperHelp.stderr, "")
    assert.match(wrapperHelp.stdout, /^Usage: peritia init/)
    assert.deepEqual(snapshotTree(project), before)

    for (const [directScript, directArgs, wrapperArgs] of [
      [profileInitScript, ["--skill", "--help"], ["init", "--skill", "--help"]],
      [profileInitScript, ["--profile", "--help"], ["init", "--profile", "--help"]],
      [projectDoctorScript, ["--project", "--help"], ["doctor", "--project", "--help"]],
      [projectDoctorScript, ["--profile", "-h"], ["doctor", "--profile", "-h"]],
      [projectDoctorScript, ["-h", "--project"], ["doctor", "-h", "--project"]],
    ]) {
      const direct = run(directScript, directArgs, { cwd: base })
      const wrapper = runCli(wrapperArgs, { cwd: base })
      assert.equal(direct.status, 2, `direct ${directArgs.join(" ")}: ${direct.stderr}`)
      assert.equal(wrapper.status, 2, `wrapper ${wrapperArgs.join(" ")}: ${wrapper.stderr}`)
      assert.equal(direct.stdout, "", directArgs.join(" "))
      assert.equal(wrapper.stdout, "", wrapperArgs.join(" "))
      assert.doesNotMatch(wrapper.stdout, /^Usage: peritia (?:init|doctor)/)
    }

    const valueDirect = run(projectDoctorScript, ["--project", "-h"], { cwd: base })
    const valueWrapper = runCli(["doctor", "--project", "-h"], { cwd: base })
    assertParity(valueWrapper, valueDirect, "doctor --project -h")
    assert.equal(valueWrapper.status, 2)
    assert.equal(valueWrapper.stdout, "")
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("CLI3 bootstrap state --json and bootstrap rust match legacy read-only observations", () => {
  const base = tempRoot("peritia cli3 bootstrap ")
  try {
    const root = join(base, "bootstrap root")
    mkdirSync(join(root, "sub"), { recursive: true })
    writeFileSync(join(root, "pyproject.toml"), "[project]\nname = \"root\"\n")
    writeFileSync(join(root, "sub", "package.json"), "{}")
    const beforeRoot = snapshotTree(root)
    for (const [args, expected] of [
      [["--json", root], 0],
      [["--json", "--scope", "sub", root], 0],
      [["--json", "--scope", "missing", root], 64],
      [["--json", join(root, "missing-dir")], 64],
    ]) {
      const direct = run(harnessStateScript, args, { cwd: base })
      const wrapper = runCli(["bootstrap", "state", ...args], { cwd: base })
      assertParity(wrapper, direct, `bootstrap state ${args.slice(1).join(" ")}`)
      assert.equal(wrapper.status, expected)
    }
    for (const args of [[], [root], ["--scope", "sub", root]]) {
      const result = runCli(["bootstrap", "state", ...args], { cwd: base })
      assert.equal(result.status, 2)
      assert.equal(result.stdout, "")
      assert.match(result.stderr, /bootstrap state requires --json/)
    }
    const badStateFlag = ["--json", "--bogus", root]
    const badStateDirect = run(harnessStateScript, badStateFlag, { cwd: base })
    const badStateWrapper = runCli(["bootstrap", "state", ...badStateFlag], { cwd: base })
    assertParity(badStateWrapper, badStateDirect, "bootstrap state bad flag")
    assert.equal(badStateWrapper.status, 2)
    assert.deepEqual(snapshotTree(root), beforeRoot)

    const crate = join(base, "rust crate")
    mkdirSync(join(crate, "src"), { recursive: true })
    writeFileSync(
      join(crate, "Cargo.toml"),
      "[package]\nname = \"demo\"\nversion = \"0.1.0\"\nedition = \"2021\"\n",
    )
    writeFileSync(join(crate, "src", "lib.rs"), "pub fn demo() {}\n")
    const beforeCrate = snapshotTree(crate)
    for (const args of [
      [crate],
      ["--json", crate],
      ["--plan", crate],
      ["--plan", "--activity", "investigate_hypothesis", crate],
    ]) {
      const direct = run(bootstrapRustScript, args, { cwd: base })
      const wrapper = runCli(["bootstrap", "rust", ...args], { cwd: base })
      assertParity(wrapper, direct, `bootstrap rust ${args.join(" ")}`)
      assert.equal(wrapper.status, 0)
    }
    assert.deepEqual(snapshotTree(crate), beforeCrate)
    const empty = join(base, "empty rust")
    mkdirSync(empty, { recursive: true })
    for (const [args, expected] of [
      [[join(base, "missing rust")], 64],
      [[empty], 2],
      [["--bogus", crate], 2],
    ]) {
      const direct = run(bootstrapRustScript, args, { cwd: base })
      const wrapper = runCli(["bootstrap", "rust", ...args], { cwd: base })
      assertParity(wrapper, direct, "bootstrap rust error")
      assert.equal(wrapper.status, expected)
    }
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("activation exclusive lock refusals have wrapper parity and plan/doctor stay lock-free and read-only", () => {
  const base = tempRoot("peritia cli activation lock ")
  try {
    const home = join(base, "home")
    mkdirSync(home, { recursive: true })
    const env = { ...process.env, HOME: home, XDG_CONFIG_HOME: join(home, ".config") }
    const makeProject = (name) => {
      const project = join(base, name)
      mkdirSync(join(project, ".peritia"), { recursive: true })
      writeFileSync(
        join(project, ".peritia", "profile.json"),
        `${JSON.stringify({ version: 1, extends: "core" }, null, 2)}\n`,
      )
      return project
    }
    const planFor = (project) => {
      const plan = run(capabilityProfileScript, ["--project", project, "--json"], { cwd: base, env })
      assert.equal(plan.status, 0, plan.stderr)
      return JSON.parse(plan.stdout).digest
    }
    const writeOwner = (project, value, { raw = false } = {}) => {
      const lockDir = join(project, ".peritia", "activation", "lock")
      mkdirSync(lockDir, { recursive: true })
      writeFileSync(
        join(lockDir, "owner.json"),
        raw ? value : `${JSON.stringify(value, null, 2)}\n`,
      )
    }

    for (const [verb, script] of [
      ["apply", activationApplyScript],
      ["rollback", activationRollbackScript],
    ]) {
      const directHelp = run(script, ["--help"], { cwd: base, env })
      const wrapperHelp = runCli(["activation", verb, "--help"], { cwd: base, env })
      assert.equal(directHelp.status, 0, directHelp.stderr)
      assert.equal(wrapperHelp.status, 0, wrapperHelp.stderr)
      for (const [label, helpOutput] of [["direct", directHelp.stdout], ["wrapper", wrapperHelp.stdout]]) {
        for (const pattern of [/lock-busy|lock/i, /stale/i, /revalidat|race/i, /POSIX|macOS|Linux/, /same-user/i, /recovery-required/]) {
          assert.match(helpOutput, pattern, `${verb} ${label} help truthfully documents ${pattern}`)
        }
        assert.doesNotMatch(helpOutput, /auto-restores|auto-restored|no lock|no locking/)
      }
    }

    const liveProject = makeProject("live-lock")
    const liveDigest = planFor(liveProject)
    writeOwner(
      liveProject,
      buildActivationLockOwner({
        pid: process.pid,
        ownerToken: "cli-live-token-1",
        nonce: "cli-live-nonce",
        createdAt: "2026-12-18T00:00:00.000Z",
        seenAt: "2026-12-18T00:00:00.000Z",
        host: null,
      }),
    )
    const beforeLive = cli4SnapshotTree(liveProject)
    for (const [verb, script, args] of [
      [
        "apply",
        activationApplyScript,
        [
          "--project",
          liveProject,
          "--plan-digest",
          liveDigest,
          "--yes",
          "--created-at",
          "2026-12-18T00:00:00.000Z",
          "--json",
        ],
      ],
      [
        "rollback",
        activationRollbackScript,
        [
          "--project",
          liveProject,
          "--created-at",
          "2026-12-18T00:00:01.000Z",
          "--json",
        ],
      ],
    ]) {
      const direct = run(script, args, { cwd: base, env })
      const wrapper = runCli(["activation", verb, ...args], { cwd: base, env })
      assertParity(wrapper, direct, `activation ${verb} lock-busy`)
      assert.equal(wrapper.status, 1, wrapper.stderr)
      assert.equal(wrapper.stderr, "")
      const output = JSON.parse(wrapper.stdout)
      assert.equal(output.status, "refused")
      assert.ok(output.diagnostics.some((item) => item.code === "lock-busy"))
      assert.match(output.message, /lock/i)
      assert.deepEqual(cli4SnapshotTree(liveProject), beforeLive, `${verb} lock-busy writes nothing`)
    }

    const planDirect = run(capabilityProfileScript, ["--project", liveProject, "--json"], { cwd: base, env })
    const planWrapper = runCli(["activation", "plan", "--project", liveProject, "--json"], { cwd: base, env })
    assertParity(planWrapper, planDirect, "activation plan with live lock")
    assert.equal(planWrapper.status, 0, planWrapper.stderr)
    const doctorDirect = run(projectDoctorScript, ["--project", liveProject, "--json"], { cwd: base, env })
    const doctorWrapper = runCli(["doctor", "--project", liveProject, "--json"], { cwd: base, env })
    assertParity(doctorWrapper, doctorDirect, "doctor with live lock")
    assert.equal(doctorWrapper.status, doctorDirect.status, doctorWrapper.stderr)
    assert.deepEqual(
      cli4SnapshotTree(liveProject),
      beforeLive,
      "plan and read-only doctor do not take the lock or mutate state",
    )

    for (const [name, ownerValue, expectedCode, raw] of [
      ["malformed-lock", "{not json\n", "lock-malformed", true],
      ["unknown-version", { kind: "activation-lock", version: "9.9.9" }, "lock-incompatible", false],
    ]) {
      const project = makeProject(name)
      const digest = planFor(project)
      writeOwner(project, ownerValue, { raw })
      const before = cli4SnapshotTree(project)
      const args = [
        "--project",
        project,
        "--plan-digest",
        digest,
        "--yes",
        "--created-at",
        "2026-12-18T00:00:00.000Z",
        "--json",
      ]
      const direct = run(activationApplyScript, args, { cwd: base, env })
      const wrapper = runCli(["activation", "apply", ...args], { cwd: base, env })
      assertParity(wrapper, direct, `activation apply ${name}`)
      assert.equal(wrapper.status, 1, wrapper.stderr)
      const output = JSON.parse(wrapper.stdout)
      assert.equal(output.status, "refused")
      assert.ok(output.diagnostics.some((item) => item.code === expectedCode))
      assert.deepEqual(cli4SnapshotTree(project), before, `${name} writes nothing`)
    }

    if (typeof process.getuid === "function" && process.getuid() !== 0) {
      const permProject = makeProject("permission-lock")
      const permDigest = planFor(permProject)
      const stateDir = join(permProject, ".peritia", "activation")
      mkdirSync(stateDir, { recursive: true })
      chmodSync(stateDir, 0o555)
      try {
        const before = cli4SnapshotTree(permProject)
        const args = [
          "--project",
          permProject,
          "--plan-digest",
          permDigest,
          "--yes",
          "--created-at",
          "2026-12-18T00:00:00.000Z",
          "--json",
        ]
        const direct = run(activationApplyScript, args, { cwd: base, env })
        const wrapper = runCli(["activation", "apply", ...args], { cwd: base, env })
        assertParity(wrapper, direct, "activation apply permission-denied lock")
        assert.equal(wrapper.status, 1, wrapper.stderr)
        assert.equal(wrapper.stderr, "")
        const output = JSON.parse(wrapper.stdout)
        assert.equal(output.status, "refused")
        assert.ok(output.diagnostics.some((item) => item.code === "lock-unreadable"))
        assert.deepEqual(cli4SnapshotTree(permProject), before, "permission lock refusal writes nothing")
      } finally {
        chmodSync(stateDir, 0o755)
      }
    }
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("review packet/gate help documents explicit opt-in store flags without adding verbs", () => {
  const cases = [
    [["review", "packet", "--help"], /--store-publish[\s\S]*--store-run-id/],
    [["review", "gate", "--help"], /--stored-packet[\s\S]*--store-project/],
  ]
  for (const [args, pattern] of cases) {
    const result = runCli(args)
    assert.equal(result.status, 0, args.join(" "))
    assert.equal(result.stderr, "")
    assert.match(result.stdout, pattern)
    assert.doesNotMatch(result.stdout, /Usage: peritia evidence/)
  }
  const packetDirect = run(reviewPacketScript, ["--help"])
  const gateDirect = run(reviewGateScript, ["--help"])
  assert.equal(packetDirect.status, 0)
  assert.equal(gateDirect.status, 0)
  assert.match(packetDirect.stdout, /--store-publish/)
  assert.match(gateDirect.stdout, /--stored-packet/)
  assert.equal(runCli(["evidence", "store"]).status, 2, "no new evidence verb is added")
})

test("review packet opt-in store publication forwards flags with parity, default unchanged and conflict refusal", () => {
  const base = tempRoot("peritia packet store ")
  const side = tempRoot("peritia packet store side ")
  try {
    const { baseSha, headSha } = makePacketRepo(base)
    rmSync(join(base, "checks.json"), { force: true })
    const home = join(side, "home")
    mkdirSync(home, { recursive: true })
    const env = { ...process.env, HOME: home }
    const checksPath = join(side, "checks.json")
    writeFileSync(
      checksPath,
      JSON.stringify([
        {
          id: "lint",
          command: process.execPath,
          args: ["-e", "process.exit(0)"],
          required: true,
          effect_class: "read_only",
        },
      ]),
    )
    const common = [
      "--repo", base,
      "--base", baseSha,
      "--head", headSha,
      "--spec", "docs/specs/SPEC-0001-demo.md",
      "--checks", checksPath,
      "--trusted-producer", "review-collector@1.0.0",
      "--created-at", "2026-12-19T00:00:00.000Z",
      "--id", "cli-store-packet",
      "--json",
    ]
    const beforeTree = snapshotTree(base)
    const directDefault = run(reviewPacketScript, common, { cwd: base, env })
    const wrapperDefault = runCli(["review", "packet", ...common], { cwd: base, env })
    assertParity(wrapperDefault, directDefault, "review packet default store-absent")
    assert.equal(directDefault.status, 0, directDefault.stderr)
    assert.equal(directDefault.stderr, "")
    assert.equal(existsSync(join(base, ".peritia", "evidence")), false)
    assert.deepEqual(snapshotTree(base), beforeTree)

    const publishArgs = [...common, "--store-publish", "--store-run-id", "cli-store-run"]
    const directPublish = run(reviewPacketScript, publishArgs, { cwd: base, env })
    rmSync(join(base, ".peritia"), { recursive: true, force: true })
    const wrapperPublish = runCli(["review", "packet", ...publishArgs], { cwd: base, env })
    assertParity(wrapperPublish, directPublish, "review packet store publish")
    assert.equal(directPublish.status, 0, directPublish.stderr)
    assert.equal(directPublish.stdout, directDefault.stdout)
    assert.equal(
      directPublish.stderr,
      "store: created cli-store-run @ .peritia/evidence/runs/cli-store-run/manifest.json\n",
    )
    assert.equal(
      existsSync(join(base, ".peritia", "evidence", "runs", "cli-store-run", "manifest.json")),
      true,
    )
    assert.equal(
      existsSync(join(base, ".peritia", "evidence", "runs", "cli-store-run", "artifacts", "packet.json")),
      true,
    )
    assert.equal(
      existsSync(
        join(base, ".peritia", "evidence", "runs", "cli-store-run", "receipts", "receipt-check-lint.json"),
      ),
      true,
    )
    const afterPublish = snapshotTree(base)
    const beforeNames = new Set(beforeTree.map((entry) => entry[0]))
    for (const entry of afterPublish) {
      if (beforeNames.has(entry[0])) continue
      assert.equal(
        entry[0] === ".peritia" ||
          entry[0] === ".peritia/evidence" ||
          entry[0] === ".peritia/evidence/runs" ||
          entry[0].startsWith(".peritia/evidence/runs/cli-store-run"),
        true,
        `unexpected file after publication: ${entry[0]}`,
      )
    }

    const repeat = runCli(["review", "packet", ...publishArgs], { cwd: base, env })
    const repeatDirect = run(reviewPacketScript, publishArgs, { cwd: base, env })
    assertParity(repeat, repeatDirect, "review packet store idempotent")
    assert.equal(repeat.status, 0)
    assert.equal(
      repeat.stderr,
      "store: idempotent cli-store-run @ .peritia/evidence/runs/cli-store-run/manifest.json\n",
    )
    assert.deepEqual(snapshotTree(base), afterPublish)

    const manifestBefore = readFileSync(
      join(base, ".peritia", "evidence", "runs", "cli-store-run", "manifest.json"),
      "utf8",
    )
    const conflictArgs = common.map((arg) => (arg === "cli-store-packet" ? "cli-store-packet-conflict" : arg))
    conflictArgs.push("--store-publish", "--store-run-id", "cli-store-run")
    const directConflict = run(reviewPacketScript, conflictArgs, { cwd: base, env })
    const wrapperConflict = runCli(["review", "packet", ...conflictArgs], { cwd: base, env })
    assertParity(wrapperConflict, directConflict, "review packet store conflict")
    assert.equal(wrapperConflict.status, 2)
    assert.equal(wrapperConflict.stdout, "")
    assert.match(wrapperConflict.stderr, /store publication failed: content-conflict:/)
    assert.equal(
      readFileSync(join(base, ".peritia", "evidence", "runs", "cli-store-run", "manifest.json"), "utf8"),
      manifestBefore,
    )

    for (const badArgs of [
      [...common, "--store-run-id", "orphan-run"],
      [...common, "--store-publish", "--store-run-id", "../escape"],
      [...common, "--store-publish", "--store-run-id", "a", "--store-run-id", "b"],
      [...common, "--store-publish", "--bogus-flag"],
    ]) {
      const directBad = run(reviewPacketScript, badArgs, { cwd: base, env })
      const wrapperBad = runCli(["review", "packet", ...badArgs], { cwd: base, env })
      assertParity(wrapperBad, directBad, `review packet invalid store usage ${badArgs.slice(-2).join(" ")}`)
      assert.equal(wrapperBad.status, 2)
      assert.equal(wrapperBad.stdout, "")
    }
    assert.equal(
      existsSync(join(base, ".peritia", "evidence", "runs", "orphan-run")),
      false,
    )
  } finally {
    rmSync(base, { recursive: true, force: true })
    rmSync(side, { recursive: true, force: true })
  }
})

test("review gate opt-in stored packet resolves through shared adapter with direct-file and wrapper parity", () => {
  const base = tempRoot("peritia gate store ")
  const side = tempRoot("peritia gate store side ")
  try {
    const { baseSha, headSha } = makePacketRepo(base)
    rmSync(join(base, "checks.json"), { force: true })
    const home = join(side, "home")
    mkdirSync(home, { recursive: true })
    const env = { ...process.env, HOME: home }
    const checksPath = join(side, "checks.json")
    writeFileSync(
      checksPath,
      JSON.stringify([
        {
          id: "lint",
          command: process.execPath,
          args: ["-e", "process.exit(0)"],
          required: true,
          effect_class: "read_only",
        },
      ]),
    )
    const packetArgs = [
      "--repo", base,
      "--base", baseSha,
      "--head", headSha,
      "--spec", "docs/specs/SPEC-0001-demo.md",
      "--checks", checksPath,
      "--trusted-producer", "review-collector@1.0.0",
      "--created-at", "2026-12-19T00:00:00.000Z",
      "--id", "cli-gate-store-packet",
      "--json",
      "--store-publish",
      "--store-run-id", "cli-gate-run",
    ]
    const produced = runCli(["review", "packet", ...packetArgs], { cwd: base, env })
    assert.equal(produced.status, 0, produced.stderr)
    const packet = JSON.parse(produced.stdout).packet
    const packetPath = join(base, ".peritia", "evidence", "runs", "cli-gate-run", "artifacts", "packet.json")
    const packetDigestValue = digestOf(packet)
    const findings = {
      schema_version: "1.0.0",
      packet_digest: packetDigestValue,
      findings: [],
      criteria_coverage: [{ id: "AC-1", status: "satisfied", evidence_refs: ["lint"] }],
    }
    findings.findings_digest = findingsDigest(findings)
    const verdict = {
      schema_version: "1.0.0",
      packet_digest: packetDigestValue,
      findings_digest: findings.findings_digest,
      semantic: "APPROVE",
      rationale: "cli fixture",
    }
    const findingsPath = join(side, "findings.json")
    const verdictPath = join(side, "verdict.json")
    writeFileSync(findingsPath, JSON.stringify(findings))
    writeFileSync(verdictPath, JSON.stringify(verdict))
    const enforcedFindings = {
      ...findings,
      criteria_coverage: [
        { id: "AC-1", status: "satisfied", evidence_refs: ["check:lint"] },
      ],
    }
    enforcedFindings.findings_digest = findingsDigest(enforcedFindings)
    const enforcedVerdict = {
      ...verdict,
      findings_digest: enforcedFindings.findings_digest,
    }
    const enforcedFindingsPath = join(side, "enforced-findings.json")
    const enforcedVerdictPath = join(side, "enforced-verdict.json")
    const authorityPath = join(side, "semantic-authority.json")
    writeFileSync(enforcedFindingsPath, JSON.stringify(enforcedFindings))
    writeFileSync(enforcedVerdictPath, JSON.stringify(enforcedVerdict))
    writeFileSync(
      authorityPath,
      JSON.stringify({
        subject: {
          reviewed_subject_digest: packet.subject.reviewed_subject_digest,
          spec_digest: packet.spec.digest,
          policy_digest: packet.policy_digest,
        },
        subjectiveCriteria: [],
        semanticJudgments: [],
        evidenceEligibility: [{ criterion: "AC-1", reference: "check:lint" }],
      }),
    )
    const treeBeforeGate = snapshotTree(base)

    const directPacket = run(
      reviewGateScript,
      ["--packet", packetPath, "--findings", findingsPath, "--verdict", verdictPath, "--trusted-producer", "review-collector@1.0.0", "--json"],
      { cwd: base, env },
    )
    const storedDirect = run(
      reviewGateScript,
      ["--stored-packet", "cli-gate-run/packet.json", "--store-project", base, "--findings", findingsPath, "--verdict", verdictPath, "--trusted-producer", "review-collector@1.0.0", "--json"],
      { cwd: base, env },
    )
    const storedWrapper = runCli(
      ["review", "gate", "--stored-packet", "cli-gate-run/packet.json", "--store-project", base, "--findings", findingsPath, "--verdict", verdictPath, "--trusted-producer", "review-collector@1.0.0", "--json"],
      { cwd: base, env },
    )
    assert.equal(directPacket.status, 0, directPacket.stderr)
    assert.equal(JSON.parse(directPacket.stdout).decision, "allow")
    assert.equal(storedDirect.status, 0, storedDirect.stderr)
    assert.equal(storedDirect.stdout, directPacket.stdout)
    assert.equal(storedDirect.stderr, directPacket.stderr)
    assertParity(storedWrapper, storedDirect, "review gate stored packet wrapper parity")

    // Untrusted authority is not uplifted by stored persistence.
    const directUntrusted = run(
      reviewGateScript,
      ["--packet", packetPath, "--findings", findingsPath, "--verdict", verdictPath, "--json"],
      { cwd: base, env },
    )
    const storedUntrusted = runCli(
      ["review", "gate", "--stored-packet", "cli-gate-run/packet.json", "--store-project", base, "--findings", findingsPath, "--verdict", verdictPath, "--json"],
      { cwd: base, env },
    )
    assert.equal(directUntrusted.status, 0)
    assert.equal(storedUntrusted.status, 0)
    assert.equal(storedUntrusted.stdout, directUntrusted.stdout)
    assert.equal(JSON.parse(storedUntrusted.stdout).decision, "deny")

    const enforceCommon = [
      "--enforce",
      "--repo", base,
      "--base", baseSha,
      "--head", headSha,
      "--spec", "docs/specs/SPEC-0001-demo.md",
      "--checks", checksPath,
      "--findings", enforcedFindingsPath,
      "--verdict", enforcedVerdictPath,
      "--trusted-producer", "review-collector@1.0.0",
      "--required-check", "lint",
      "--semantic-authority", authorityPath,
      "--json",
    ]
    const enforceDirect = run(
      reviewGateScript,
      ["--packet", packetPath, ...enforceCommon],
      { cwd: base, env },
    )
    const enforceStored = run(
      reviewGateScript,
      ["--stored-packet", "cli-gate-run/packet.json", ...enforceCommon],
      { cwd: base, env },
    )
    const enforceWrapper = runCli(
      ["review", "gate", "--stored-packet", "cli-gate-run/packet.json", ...enforceCommon],
      { cwd: base, env },
    )
    assert.equal(enforceDirect.status, enforceStored.status, `${enforceDirect.stderr} ${enforceStored.stderr}`)
    assert.equal(enforceStored.stdout, enforceDirect.stdout)
    assert.equal(enforceStored.stderr, enforceDirect.stderr)
    assertParity(enforceWrapper, enforceStored, "review gate enforce stored wrapper parity")
    assert.equal(enforceStored.status, 0, enforceStored.stderr)
    assert.equal(JSON.parse(enforceStored.stdout).decision, "allow")

    const invalidCases = [
      ["--packet", packetPath, "--stored-packet", "cli-gate-run/packet.json", "--findings", findingsPath, "--verdict", verdictPath],
      ["--stored-packet", "cli-gate-run/packet.json", "--findings", findingsPath, "--verdict", verdictPath],
      ["--stored-packet", "cli-gate-run/packet.json", "--store-project", base, "--findings", findingsPath],
      ["--store-project", base, "--packet", packetPath, "--findings", findingsPath, "--verdict", verdictPath],
      ["--stored-packet", "cli-gate-run/../escape", "--store-project", base, "--findings", findingsPath, "--verdict", verdictPath],
      ["--stored-packet", "missing-run/packet.json", "--store-project", base, "--findings", findingsPath, "--verdict", verdictPath],
      ["--stored-packet", "cli-gate-run/packet.json", "--store-project", side, "--findings", findingsPath, "--verdict", verdictPath],
    ]
    for (const args of invalidCases) {
      const directBad = run(reviewGateScript, args, { cwd: base, env })
      const wrapperBad = runCli(["review", "gate", ...args], { cwd: base, env })
      assertParity(wrapperBad, directBad, `review gate invalid stored usage ${args[0]}`)
      assert.equal(wrapperBad.status, 2, `${args.join(" ")}: ${wrapperBad.stderr}`)
      assert.equal(wrapperBad.stdout, "")
    }
    assert.deepEqual(snapshotTree(base), treeBeforeGate, "gate never writes repository state")
  } finally {
    rmSync(base, { recursive: true, force: true })
    rmSync(side, { recursive: true, force: true })
  }
})

test("evidence status/list/show/explain/pending/context forward read-only queries with parity, help and invalid usage", () => {
  const base = tempRoot("peritia evidence context ")
  const side = tempRoot("peritia evidence context side ")
  try {
    const fixture = JSON.parse(
      readFileSync(join(repo, "contracts", "review", "fixtures", "healthy-diff.json"), "utf8"),
    )
    const packet = JSON.parse(JSON.stringify(fixture.packet))
    const published = publishReviewPacket({ project: base, packet, runId: "cli-evidence-run" })
    assert.equal(published.ok, true, published.detail ?? "")
    const currentPath = join(side, "current.json")
    writeFileSync(
      currentPath,
      JSON.stringify(
        {
          subject: packet.subject,
          policy_digest: packet.policy_digest,
          spec: { id: packet.spec.id, digest: packet.spec.digest, scope: packet.spec.scope },
          trusted_producers: ["gate-runner@1.0.0"],
          required_checks: ["lint"],
          authorized_exceptions: [],
          now: "2026-12-19T00:00:00.000Z",
          obligations: [{ id: "AC-1", kind: "AC" }],
          bindings: [{ obligation: "AC-1", predicate: "lint", confirmed: true, confirmed_by: "caller" }],
        },
        null,
        2,
      ),
    )
    const before = snapshotTree(join(base, ".peritia"))
    const helpCases = [
      [["evidence", "--help"], /status \[options\][\s\S]*context \[options\][\s\S]*never approval/],
      [["evidence", "status", "--help"], /Usage: peritia evidence status/],
      [["evidence", "list", "--help"], /Usage: peritia evidence list/],
      [["evidence", "show", "--help"], /Usage: peritia evidence show/],
      [["evidence", "explain", "--help"], /Usage: peritia evidence explain/],
      [["evidence", "pending", "--help"], /Usage: peritia evidence pending/],
      [["evidence", "context", "--help"], /Usage: peritia evidence context/],
      [["evidence", "run", "--help"], /Usage: peritia evidence run/],
      [["evidence", "audit", "--help"], /Usage: peritia evidence audit/],
      [["evidence", "export", "--help"], /Usage: peritia evidence export --run <id> --output <path>/],
      [["evidence", "inspect-bundle", "--help"], /Usage: peritia evidence inspect-bundle <path>/],
    ]
    for (const [args, pattern] of helpCases) {
      const result = runCli(args)
      assert.equal(result.status, 0, `${args.join(" ")}: ${result.stderr}`)
      assert.equal(result.stderr, "")
      assert.match(result.stdout, pattern)
    }
    for (const verb of ["status", "list", "show", "explain", "pending", "context"]) {
      const args = ["--project", base, "--current", currentPath, "--json"]
      if (verb === "show" || verb === "explain") args.push("--run", "cli-evidence-run")
      if (verb === "context") args.push("--max-bytes", "7000")
      const direct = run(evidenceContextScript, [verb, ...args])
      const wrapper = runCli(["evidence", verb, ...args])
      assertParity(wrapper, direct, `evidence ${verb}`)
      assert.equal(wrapper.status, 0, `evidence ${verb}: ${wrapper.stderr}`)
      const parsed = JSON.parse(wrapper.stdout)
      assert.equal(parsed.kind, verb)
      assert.equal(parsed.query_only, true)
      assert.doesNotMatch(wrapper.stdout, /"enforce_eligible":true/)
      const markdownArgs = args.filter((arg) => arg !== "--json")
      const markdownDirect = run(evidenceContextScript, [verb, ...markdownArgs])
      const markdownWrapper = runCli(["evidence", verb, ...markdownArgs])
      assertParity(markdownWrapper, markdownDirect, `evidence ${verb} markdown`)
      assert.equal(markdownWrapper.status, 0, `evidence ${verb} markdown: ${markdownWrapper.stderr}`)
    }
    for (const badArgs of [
      ["status", "--bogus"],
      ["status", "--project"],
      ["show"],
      ["show", "--run", "bad/id"],
      ["context", "--max-bytes", "0"],
      ["context", "--max-bytes", "999999999"],
      ["list", "--limit", "0"],
      ["status", "--project", base, "--current", join(side, "missing.json")],
    ]) {
      const direct = run(evidenceContextScript, badArgs)
      const wrapper = runCli(["evidence", ...badArgs])
      assertParity(wrapper, direct, `evidence invalid ${badArgs.join(" ")}`)
      assert.equal(wrapper.status, 2, badArgs.join(" "))
      assert.equal(wrapper.stdout, "", badArgs.join(" "))
      assert.match(wrapper.stderr, /evidence-context:/, badArgs.join(" "))
    }
    assert.equal(runCli(["evidence", "wat"]).status, 2)
    assert.equal(runCli(["evidence", "lint"]).status, 2)
    assert.deepEqual(snapshotTree(join(base, ".peritia")), before, "read-only evidence queries leave store unchanged")
    assert.equal(existsSync(join(base, "src")), false)
  } finally {
    rmSync(base, { recursive: true, force: true })
    rmSync(side, { recursive: true, force: true })
  }
})


test("evidence export and inspect-bundle preserve explicit-write/read-only contract parity and leave source unchanged", () => {
  const base = tempRoot("peritia evidence bundle ")
  const side = tempRoot("peritia evidence bundle side ")
  try {
    const fixture = JSON.parse(
      readFileSync(join(repo, "contracts", "review", "fixtures", "healthy-diff.json"), "utf8"),
    )
    const packet = JSON.parse(JSON.stringify(fixture.packet))
    const published = publishReviewPacket({ project: base, packet, runId: "cli-bundle-run" })
    assert.equal(published.ok, true, published.detail ?? "")
    const storeBefore = snapshotTree(join(base, ".peritia"))
    const bundleScript = join(repo, "scripts", "evidence-bundle.mjs")
    const output = "bundle"
    const exportArgs = ["--run", "cli-bundle-run", "--output", output, "--project", base, "--json"]
    const exportWrapper = runCli(["evidence", "export", ...exportArgs], { cwd: side })
    const directExportArgs = ["--run", "cli-bundle-run", "--output", "bundle-direct", "--project", base, "--json"]
    const exportDirect = run(bundleScript, ["export", ...directExportArgs], { cwd: side })
    assert.equal(exportWrapper.status, exportDirect.status, "evidence export direct parity status")
    assert.equal(exportWrapper.stdout, exportDirect.stdout, "evidence export direct parity stdout")
    assert.equal(exportWrapper.stderr, exportDirect.stderr, "evidence export direct parity stderr")
    assert.equal(exportWrapper.status, 0, exportWrapper.stderr)
    const exported = JSON.parse(exportWrapper.stdout)
    assert.equal(exported.schema, "peritia/evidence-bundle-result/1")
    assert.equal(exported.verb, "export")
    assert.equal(exported.outcome, "exported")
    assert.equal(exported.exit_code, 0)
    assert.equal(exported.enforce_eligible, false)
    assert.equal(exported.authorization, "none — assessment data only; never approval or an enforced gate allow")
    assert.equal(exported.bundle.manifest_path, "bundle-manifest.json")
    assert.equal(exported.bundle.entry_count, 3)
    assert.deepEqual(exported.findings, [])
    assert.deepEqual(snapshotTree(join(base, ".peritia")), storeBefore, "export must not mutate source store")

    const inspectArgs = [output, "--json"]
    const inspectWrapper = runCli(["evidence", "inspect-bundle", ...inspectArgs], { cwd: side })
    const inspectDirect = run(bundleScript, ["inspect-bundle", ...inspectArgs], { cwd: side })
    assertParity(inspectWrapper, inspectDirect, "evidence inspect-bundle direct parity")
    assert.equal(inspectWrapper.status, 0, inspectWrapper.stderr)
    const inspected = JSON.parse(inspectWrapper.stdout)
    assert.equal(inspected.schema, "peritia/evidence-bundle-result/1")
    assert.equal(inspected.verb, "inspect-bundle")
    assert.equal(inspected.outcome, "valid")
    assert.equal(inspected.exit_code, 0)
    assert.equal(inspected.query_only, true)
    assert.equal(inspected.enforce_eligible, false)
    assert.equal(inspected.integrity, "valid")
    assert.equal(inspected.applicability.status, "unknown")
    assert.deepEqual(inspected.findings, [])

    // Existing output is refused without overwrite; source/store untouched.
    const existing = runCli(
      ["evidence", "export", "--run", "cli-bundle-run", "--output", output, "--project", base, "--json"],
      { cwd: side },
    )
    assert.equal(existing.status, 1, existing.stderr)
    assert.equal(JSON.parse(existing.stdout).findings[0].code, "output_exists")
    // No sensitive-inclusion flag exists: usage error exit 2.
    const include = runCli(
      ["evidence", "export", "--run", "cli-bundle-run", "--output", "other", "--include-sensitive"],
      { cwd: side },
    )
    assert.equal(include.status, 2, include.stderr)
    assert.match(include.stderr, /--include-sensitive/)
    assertEqualNoNewStore(base, storeBefore)
  } finally {
    rmSync(base, { recursive: true, force: true })
    rmSync(side, { recursive: true, force: true })
  }
})

function assertEqualNoNewStore(base, before) {
  assert.deepEqual(snapshotTree(join(base, ".peritia")), before)
}
