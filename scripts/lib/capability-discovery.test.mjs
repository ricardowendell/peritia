import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  discoverCapabilities,
  doctorCapabilities,
  listCapabilities,
  showCapability,
} from "../../src/capabilities/profiles/discovery.ts"

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, "..", "..")
const script = join(repo, "scripts", "capability-discovery.mjs")
const discoverySource = join(repo, "src", "capabilities", "profiles", "discovery.ts")

const ROOTS = { opencode: ".opencode/skills", copilot: ".github/skills", claude: ".claude/skills" }

function skill(id, overrides = {}) {
  return { id, path: `skills/${id}`, version: null, digest: null, dependencies: [], ...overrides }
}

function entry(name, overrides = {}) {
  const host = overrides.host ?? "opencode"
  const scope = overrides.scope ?? "project"
  const root = scope === "project" ? ROOTS[host] ?? `.${host}/skills` : `/home/u/${host}/skills`
  const path = scope === "project" ? `${root}/${name}` : `${root}/${name}`
  return {
    name,
    path,
    kind: "directory",
    target: null,
    dangling: false,
    skillId: name,
    managed: false,
    reason: null,
    ...overrides,
    ...(overrides.path ? { path: overrides.path } : { path }),
  }
}

function root(host, scope, entries = [], overrides = {}) {
  return {
    host,
    scope,
    root: scope === "project" ? ROOTS[host] ?? `.${host}/skills` : `/home/u/${host}/skills`,
    exists: true,
    entries,
    error: null,
    ...overrides,
  }
}

function telemetry(host, available = true, version = "1.2.3") {
  return { host, available, version }
}

function facts(overrides = {}) {
  return {
    skills: [skill("alpha"), skill("beta")],
    hosts: [telemetry("opencode"), telemetry("copilot"), telemetry("claude")],
    roots: [root("opencode", "project"), root("opencode", "global")],
    requestedHosts: null,
    ...overrides,
  }
}

const codes = (result) => result.diagnostics.map((diagnostic) => diagnostic.code)
const skillOf = (result, id) => result.skills.find((item) => item.id === id)

test("hosts are ordered by priority and report unsupported and unknown hosts honestly", () => {
  const result = discoverCapabilities(
    facts({
      roots: [
        root("opencode", "project"),
        root("copilot", "project"),
        root("claude", "project"),
      ],
      requestedHosts: ["claude", "opencode", "mystery", "copilot", "codex"],
    }),
  )
  assert.deepEqual(
    result.hosts.map((host) => host.host),
    ["opencode", "copilot", "claude", "codex", "mystery"],
  )
  assert.deepEqual(
    result.hosts.slice(0, 3).map((host) => [host.host, host.priority, host.supported, host.status, host.projectRoot]),
    [
      ["opencode", 1, true, "available", ".opencode/skills"],
      ["copilot", 2, true, "available", ".github/skills"],
      ["claude", 3, true, "available", ".claude/skills"],
    ],
  )
  const codex = result.hosts.find((host) => host.host === "codex")
  assert.equal(codex.supported, false)
  assert.equal(codex.status, "unsupported")
  assert.equal(codex.priority, null)
  const mystery = result.hosts.find((host) => host.host === "mystery")
  assert.equal(mystery.status, "unknown-host")
  assert.ok(codes(result).includes("host-unsupported"))
  assert.ok(codes(result).includes("host-unknown"))
  assert.equal(result.readiness.blocking, true)
  assert.equal(result.readiness.ready, false)

  const defaults = discoverCapabilities(facts({ roots: [] }))
  assert.deepEqual(defaults.hosts.map((host) => host.host), ["opencode", "copilot", "claude"])
})

test("occurrences report resolved path/source, installed/discoverable and managed/unmanaged ownership", () => {
  const result = discoverCapabilities(
    facts({
      roots: [
        root("opencode", "project", [entry("alpha")]),
        root("opencode", "global", [
          entry("alpha", {
            scope: "global",
            kind: "symlink",
            target: "/repo/skills/alpha",
            managed: true,
            path: "/home/u/opencode/skills/alpha",
          }),
        ]),
      ],
    }),
  )
  const alpha = skillOf(result, "alpha")
  assert.equal(alpha.indexed, true)
  assert.equal(alpha.source, "skills/alpha")
  assert.equal(alpha.installed, true)
  assert.equal(alpha.discoverable, true)
  assert.equal(alpha.ownership, "mixed")
  assert.deepEqual(alpha.hosts, ["opencode"])
  assert.equal(alpha.occurrences.length, 2)
  const project = alpha.occurrences.find((item) => item.scope === "project")
  const global = alpha.occurrences.find((item) => item.scope === "global")
  assert.equal(project.path, ".opencode/skills/alpha")
  assert.equal(project.source, ".opencode/skills/alpha")
  assert.equal(project.ownership, "unmanaged")
  assert.equal(project.installed, true)
  assert.equal(project.discoverable, true)
  assert.equal(project.shadowed, false)
  assert.equal(global.path, "/home/u/opencode/skills/alpha")
  assert.equal(global.source, "/repo/skills/alpha")
  assert.equal(global.ownership, "managed")
  assert.equal(global.shadowed, true)
  assert.equal(global.shadowedBy, ".opencode/skills/alpha")
  assert.equal(alpha.shadows.length, 1)
  assert.equal(alpha.shadows[0].kind, "shadow")
  assert.equal(result.overlaps.length, 1)
})

test("cross-host duplicates follow OpenCode -> GitHub Copilot CLI -> Claude precedence", () => {
  const result = discoverCapabilities(
    facts({
      roots: [
        root("claude", "project", [entry("alpha", { host: "claude" })]),
        root("copilot", "project", [entry("alpha", { host: "copilot" })]),
        root("opencode", "project", [entry("alpha", { host: "opencode" })]),
      ],
    }),
  )
  const alpha = skillOf(result, "alpha")
  assert.equal(alpha.occurrences.length, 3)
  const primary = alpha.occurrences.find((item) => !item.shadowed)
  assert.equal(primary.host, "opencode")
  assert.equal(primary.priority, 1)
  const shadowed = alpha.occurrences.filter((item) => item.shadowed)
  assert.deepEqual(shadowed.map((item) => item.host), ["copilot", "claude"])
  for (const item of shadowed) {
    assert.equal(item.precedenceHost, "opencode")
    assert.equal(item.shadowedBy, ".opencode/skills/alpha")
  }
  assert.equal(alpha.shadows.length, 2)
  assert.ok(alpha.shadows.every((shadow) => shadow.kind === "duplicate"))
  assert.ok(codes(result).includes("duplicate-across-hosts"))
  assert.equal(alpha.readiness.status, "ready")
  assert.equal(alpha.readiness.ready, true)
})

test("dangling symlinks, files, name collisions and unindexed entries are reported, never hidden", () => {
  const result = discoverCapabilities(
    facts({
      roots: [
        root("opencode", "project", [
          entry("alpha", { kind: "symlink", dangling: true, target: "/missing/alpha", skillId: null }),
          entry("beta", { kind: "symlink", target: "/repo/skills/gamma", skillId: "gamma" }),
          entry("file-skill", { kind: "file", skillId: null }),
          entry("gamma", { kind: "directory" }),
        ]),
      ],
      skills: [skill("alpha"), skill("beta")],
    }),
  )
  const alpha = skillOf(result, "alpha")
  assert.equal(alpha.installed, false)
  assert.equal(alpha.readiness.status, "conflict")
  assert.equal(alpha.readiness.ready, false)
  assert.equal(alpha.readiness.blocking, true)
  assert.ok(alpha.recovery.length > 0)
  assert.ok(codes(result).includes("target-conflict"))

  const beta = skillOf(result, "beta")
  assert.equal(beta.installed, false)
  assert.equal(beta.readiness.status, "conflict")
  assert.ok(result.overlaps.some((overlap) => overlap.kind === "name-collision" && overlap.skillId === "beta"))

  const gamma = skillOf(result, "gamma")
  assert.equal(gamma.indexed, false)
  assert.equal(gamma.installed, true)
  assert.equal(gamma.readiness.status, "unindexed")
  assert.equal(gamma.readiness.ready, null)
  assert.ok(codes(result).includes("skill-unindexed"))
  const unindexed = result.diagnostics.find((diagnostic) => diagnostic.code === "skill-unindexed")
  assert.equal(unindexed.severity, "info")
  assert.equal(result.readiness.blocking, true)
})

test("prerequisites, readiness and recovery stay explicit", () => {
  const skills = [skill("alpha", { dependencies: ["beta"] }), skill("beta"), skill("gamma", { dependencies: ["absent"] })]
  const eager = discoverCapabilities(
    facts({
      skills,
      roots: [
        root("opencode", "project", [entry("alpha"), entry("beta"), entry("gamma")]),
      ],
    }),
  )
  const alphaReady = skillOf(eager, "alpha")
  assert.deepEqual(alphaReady.prerequisites, ["beta"])
  assert.deepEqual(alphaReady.missingPrerequisites, [])
  assert.equal(alphaReady.readiness.status, "ready")
  assert.equal(alphaReady.readiness.ready, true)

  const missing = discoverCapabilities(
    facts({
      skills,
      roots: [root("opencode", "project", [entry("alpha")])],
    }),
  )
  const alphaMissing = skillOf(missing, "alpha")
  assert.deepEqual(alphaMissing.missingPrerequisites, ["beta"])
  assert.equal(alphaMissing.readiness.status, "missing-prerequisites")
  assert.equal(alphaMissing.readiness.ready, false)
  assert.equal(alphaMissing.readiness.blocking, true)
  assert.ok(codes(missing).includes("dependency-not-installed"))
  assert.ok(alphaMissing.recovery.some((line) => line.includes("beta")))

  const absent = skillOf(missing, "gamma")
  assert.ok(absent.recovery.length > 0)
  const absentIndexed = discoverCapabilities(
    facts({ skills, roots: [root("opencode", "project", [entry("gamma")])] }),
  ).diagnostics.some((diagnostic) => diagnostic.code === "dependency-missing")
  assert.equal(absentIndexed, true)

  const sourceMissing = discoverCapabilities(
    facts({ skills: [skill("alpha", { path: null })], roots: [root("opencode", "project", [entry("alpha")])] }),
  )
  assert.ok(codes(sourceMissing).includes("skill-source-missing"))
  assert.equal(skillOf(sourceMissing, "alpha").readiness.ready, null)
})

test("unknown and unavailable host telemetry stays unknown or blocked, never a pass", () => {
  const unknown = discoverCapabilities(
    facts({
      hosts: [telemetry("opencode", null, null)],
      roots: [root("opencode", "project", [entry("alpha")])],
      requestedHosts: ["opencode"],
    }),
  )
  const host = unknown.hosts[0]
  assert.equal(host.status, "unknown")
  assert.equal(host.available, null)
  assert.equal(host.version, null)
  const alphaUnknown = skillOf(unknown, "alpha")
  assert.equal(alphaUnknown.installed, true)
  assert.equal(alphaUnknown.readiness.status, "unknown")
  assert.equal(alphaUnknown.readiness.ready, null)
  assert.equal(unknown.readiness.status, "unknown")
  assert.equal(unknown.readiness.ready, null)
  assert.equal(unknown.readiness.blocking, false)

  const unavailable = discoverCapabilities(
    facts({
      hosts: [telemetry("opencode", false, null)],
      roots: [root("opencode", "project", [entry("alpha")])],
      requestedHosts: ["opencode"],
    }),
  )
  assert.equal(unavailable.hosts[0].status, "unavailable")
  assert.ok(codes(unavailable).includes("host-unavailable"))
  const alphaUnavailable = skillOf(unavailable, "alpha")
  assert.equal(alphaUnavailable.readiness.status, "unavailable")
  assert.equal(alphaUnavailable.readiness.ready, false)
  assert.equal(alphaUnavailable.readiness.blocking, true)
  assert.equal(unavailable.readiness.blocking, true)
})

test("list, show and doctor views are deterministic and report missing skills", () => {
  const base = facts({
    roots: [
      root("opencode", "project", [entry("alpha")]),
      root("claude", "project", [entry("alpha", { host: "claude" })]),
    ],
  })
  const first = discoverCapabilities(base)
  const second = discoverCapabilities({
    ...base,
    skills: [...base.skills].reverse(),
    roots: [...base.roots].reverse(),
  })
  assert.equal(first.digest, second.digest)
  assert.deepEqual(
    first.skills.map((item) => item.id),
    second.skills.map((item) => item.id),
  )
  assert.equal(first.digest.startsWith("sha256:"), true)

  const list = listCapabilities(first)
  const listAgain = listCapabilities(first)
  assert.equal(list.command, "list")
  assert.deepEqual(list, listAgain)
  assert.equal(list.skills.length, first.skills.length)
  assert.equal(list.diagnostics.length, first.diagnostics.length)

  const show = showCapability(first, "alpha")
  assert.equal(show.command, "show")
  assert.deepEqual(show.skills.map((item) => item.id), ["alpha"])
  assert.ok(show.overlaps.every((overlap) => overlap.skillId === "alpha"))
  assert.ok(show.skills[0].recovery.length > 0 || show.skills[0].readiness.ready === true)

  const missing = showCapability(first, "missing-skill")
  assert.equal(missing.command, "show")
  assert.deepEqual(missing.skills, [])
  assert.ok(missing.diagnostics.some((diagnostic) => diagnostic.code === "skill-not-found"))
  assert.equal(missing.readiness.blocking, true)

  const doctor = doctorCapabilities(first)
  assert.equal(doctor.command, "doctor")
  assert.equal(doctor.summary.duplicates, 1)
  const doctorFiltered = doctorCapabilities(first, "alpha")
  assert.deepEqual(doctorFiltered.skills.map((item) => item.id), ["alpha"])
})

test("the pure discovery module has no ambient effects", () => {
  const source = readFileSync(discoverySource, "utf8")
  assert.doesNotMatch(source, /from\s+["'](?:node:)?(?:fs|child_process|http|https|net|tls|dgram|os|process|worker_threads|timers)(?:\/[^"']*)?["']/)
  assert.doesNotMatch(source, /\bfetch\s*\(/)
  assert.doesNotMatch(source, /\bDate\.now\b|\bnew Date\b|\bMath\.random\b/)
  const imports = [...source.matchAll(/from\s+"([^"]+)"/g)].map((match) => match[1]).sort()
  assert.deepEqual(imports, ["./model.ts", "node:crypto"])
})

function snapshotTree(dir) {
  const entries = []
  const walk = (current, rel) => {
    for (const item of readdirSync(current, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const path = join(current, item.name)
      const name = rel ? `${rel}/${item.name}` : item.name
      const stat = lstatSync(path)
      if (stat.isSymbolicLink()) {
        entries.push([name, "symlink", readlinkSync(path)])
      } else if (stat.isDirectory()) {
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

function fixture(prefix) {
  const base = mkdtempSync(join(tmpdir(), prefix))
  const home = join(base, "home")
  const project = join(base, "project")
  mkdirSync(home, { recursive: true })
  mkdirSync(project, { recursive: true })
  const env = { ...process.env, HOME: home }
  const run = (args, extra = {}) =>
    spawnSync(process.execPath, [script, ...args], { cwd: project, encoding: "utf8", env, ...extra })
  return { base, home, project, env, run }
}

function makeSymlink(linkPath, targetPath) {
  mkdirSync(dirname(linkPath), { recursive: true })
  symlinkSync(targetPath, linkPath)
}

test("the discovery adapter is deterministic, read-only and supports list/show/doctor", () => {
  const fx = fixture("peritia discovery ")
  try {
    const reviewSkill = join(repo, "skills", "review-code")
    const pythonSkill = join(repo, "skills", "python-luminary")
    makeSymlink(join(fx.project, ".opencode", "skills", "review-code"), reviewSkill)
    makeSymlink(join(fx.home, ".claude", "skills", "python-luminary"), pythonSkill)
    const beforeProject = snapshotTree(fx.project)
    const beforeHome = snapshotTree(fx.home)

    const listJson = fx.run(["list", "--project", fx.project, "--json"])
    assert.equal(listJson.status, 0, listJson.stderr || listJson.stdout)
    const listAgain = fx.run(["list", "--project", fx.project, "--json"])
    assert.equal(listAgain.stdout, listJson.stdout, "repeat list is byte-identical")
    const inventory = JSON.parse(listJson.stdout)
    assert.equal(inventory.version, 1)
    assert.equal(inventory.command, "list")
    assert.deepEqual(inventory.hosts.map((host) => host.host), ["opencode", "copilot", "claude"])
    assert.equal(inventory.summary.installed, 2)
    const review = inventory.skills.find((item) => item.id === "review-code")
    assert.equal(review.installed, true)
    assert.equal(review.discoverable, true)
    assert.ok(review.occurrences.some((item) => item.path === ".opencode/skills/review-code"))
    const python = inventory.skills.find((item) => item.id === "python-luminary")
    assert.equal(python.installed, true)
    assert.ok(python.occurrences.some((item) => item.host === "claude" && item.scope === "global"))
    const copilot = inventory.hosts.find((host) => host.host === "copilot")
    assert.equal(copilot.status, "unknown")
    assert.equal(copilot.available, null)

    const listText = fx.run(["list", "--project", fx.project])
    assert.equal(listText.status, 0, listText.stderr)
    assert.match(listText.stdout, /capability discovery \(read-only\) \[list\]/)
    assert.match(listText.stdout, /hosts \(3\):/)
    assert.match(listText.stdout, /opencode: .*status=available/)
    assert.match(listText.stdout, /review-code: indexed=yes installed=yes/)

    const showJson = fx.run(["show", "review-code", "--project", fx.project, "--json"])
    assert.equal(showJson.status, 0, showJson.stderr || showJson.stdout)
    const shown = JSON.parse(showJson.stdout)
    assert.equal(shown.command, "show")
    assert.deepEqual(shown.skills.map((item) => item.id), ["review-code"])
    const showFlag = fx.run(["show", "--skill", "review-code", "--project", fx.project, "--json"])
    assert.equal(showFlag.status, 0, showFlag.stderr || showFlag.stdout)
    assert.equal(showFlag.stdout, showJson.stdout)

    const missing = fx.run(["show", "not-a-skill", "--project", fx.project, "--json"])
    assert.equal(missing.status, 1, missing.stderr || missing.stdout)
    assert.ok(JSON.parse(missing.stdout).diagnostics.some((item) => item.code === "skill-not-found"))

    const doctor = fx.run(["doctor", "--project", fx.project, "--json"])
    assert.equal(doctor.status, 0, doctor.stderr || doctor.stdout)
    const diagnosis = JSON.parse(doctor.stdout)
    assert.equal(diagnosis.command, "doctor")
    assert.equal(diagnosis.summary.errors, 0)
    assert.ok(diagnosis.hosts.find((host) => host.host === "copilot").recovery.length > 0)

    const filtered = fx.run(["list", "--project", fx.project, "--host", "opencode", "--json"])
    assert.equal(filtered.status, 0, filtered.stderr || filtered.stdout)
    assert.deepEqual(JSON.parse(filtered.stdout).hosts.map((host) => host.host), ["opencode"])

    assert.deepEqual(snapshotTree(fx.project), beforeProject)
    assert.deepEqual(snapshotTree(fx.home), beforeHome)
  } finally {
    rmSync(fx.base, { recursive: true, force: true })
  }
})

test("the discovery adapter reports duplicates, unsupported hosts and malformed or missing inputs", () => {
  const fx = fixture("peritia discovery negatives ")
  try {
    const reviewSkill = join(repo, "skills", "review-code")
    makeSymlink(join(fx.project, ".opencode", "skills", "review-code"), reviewSkill)
    makeSymlink(join(fx.project, ".github", "skills", "review-code"), reviewSkill)
    const beforeProject = snapshotTree(fx.project)
    const beforeHome = snapshotTree(fx.home)

    const duplicate = fx.run(["doctor", "--project", fx.project, "--json"])
    assert.equal(duplicate.status, 1, duplicate.stderr || duplicate.stdout)
    const report = JSON.parse(duplicate.stdout)
    assert.equal(report.summary.duplicates, 1)
    assert.ok(report.diagnostics.some((item) => item.code === "duplicate-across-hosts"))
    assert.equal(report.overlaps[0].precedenceHost, "opencode")
    assert.equal(report.overlaps[0].host, "copilot")

    for (const args of [
      ["list", "--project", fx.project, "--host", "codex"],
      ["list", "--project", fx.project, "--host", "mystery"],
    ]) {
      const direct = fx.run([...args, "--json"])
      if (args.at(-1) === "codex") {
        assert.equal(direct.status, 1, direct.stderr || direct.stdout)
        assert.ok(JSON.parse(direct.stdout).diagnostics.some((item) => item.code === "host-unsupported"))
      } else {
        assert.equal(direct.status, 1, direct.stderr || direct.stdout)
        assert.ok(JSON.parse(direct.stdout).diagnostics.some((item) => item.code === "host-unknown"))
      }
    }

    const help = fx.run(["--help"])
    assert.equal(help.status, 0)
    assert.match(help.stdout, /Usage: node scripts\/capability-discovery\.mjs/)
    assert.equal(help.stderr, "")

    const badIndex = join(fx.base, "bad index.json")
    writeFileSync(badIndex, "{ not json")
    for (const args of [
      ["list", "--project", join(fx.base, "missing project")],
      ["list", "--project", fx.project, "--skills-index", badIndex],
      ["list", "--project", fx.project, "--wat"],
      ["show", "--project", fx.project],
    ]) {
      const result = fx.run(args)
      assert.equal(result.status, 2, `${args.join(" ")}: ${result.stderr || result.stdout}`)
      assert.notEqual(result.stderr, "")
    }

    assert.deepEqual(snapshotTree(fx.project), beforeProject)
    assert.deepEqual(snapshotTree(fx.home), beforeHome)
  } finally {
    rmSync(fx.base, { recursive: true, force: true })
  }
})

test("the discovery adapter supports explicit skill metadata fixtures", () => {
  const fx = fixture("peritia discovery metadata ")
  try {
    const skillsDir = join(fx.base, "skills")
    mkdirSync(join(skillsDir, "alpha"), { recursive: true })
    writeFileSync(join(skillsDir, "alpha", "SKILL.md"), "---\nname: alpha\ndescription: Fixture.\n---\n")
    const indexPath = join(fx.base, "skills.index.json")
    writeFileSync(indexPath, JSON.stringify({ version: 1, scopes: { pipeline: { skills: ["alpha"] } } }))
    mkdirSync(join(fx.project, ".opencode", "skills", "alpha"), { recursive: true })
    writeFileSync(
      join(fx.project, ".opencode", "skills", "alpha", "SKILL.md"),
      "---\nname: alpha\ndescription: Fixture copy.\n---\n",
    )
    const result = fx.run([
      "list",
      "--project",
      fx.project,
      "--skills",
      skillsDir,
      "--skills-index",
      indexPath,
      "--json",
    ])
    assert.equal(result.status, 0, result.stderr || result.stdout)
    const report = JSON.parse(result.stdout)
    assert.deepEqual(report.skills.map((item) => item.id), ["alpha"])
    assert.equal(report.skills[0].installed, true)
    assert.equal(report.skills[0].readiness.status, "ready")
    assert.equal(report.skills[0].source, join(skillsDir, "alpha"))
  } finally {
    rmSync(fx.base, { recursive: true, force: true })
  }
})
