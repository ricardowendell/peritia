import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { buildFirstRunProfile, projectDoctor, sanitizeProjectName } from "../../src/capabilities/profiles/first-run.ts"

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, "..", "..")
const initScript = join(repo, "scripts", "profile-init.mjs")
const doctorScript = join(repo, "scripts", "project-doctor.mjs")
const firstRunSource = join(repo, "src", "capabilities", "profiles", "first-run.ts")

function run(script, args, { cwd = repo, env = process.env } = {}) {
  return spawnSync(process.execPath, [script, ...args], { cwd, encoding: "utf8", env })
}

function tempRoot(prefix) {
  return mkdtempSync(join(tmpdir(), prefix))
}

function snapshotTree(dir) {
  const entries = []
  const walk = (current, rel) => {
    for (const entry of readdirSync(current, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      const path = join(current, entry.name)
      const name = rel ? `${rel}/${entry.name}` : entry.name
      if (entry.isSymbolicLink()) {
        entries.push([name, "symlink", readlinkSync(path)])
      } else if (entry.isDirectory()) {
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

function skill(id, overrides = {}) {
  return { id, path: `skills/${id}`, version: null, digest: null, dependencies: [], ...overrides }
}

const ROOTS = { opencode: ".opencode/skills", copilot: ".github/skills", claude: ".claude/skills" }

function entry(name, overrides = {}) {
  const host = overrides.host ?? "opencode"
  const scope = overrides.scope ?? "project"
  const root = scope === "project" ? ROOTS[host] ?? `.${host}/skills` : `/home/u/${host}/skills`
  return {
    name,
    path: overrides.path ?? `${root}/${name}`,
    kind: "directory",
    target: null,
    dangling: false,
    skillId: name,
    managed: false,
    reason: null,
    ...overrides,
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

// --- pure builder and sanitizer -------------------------------------------

test("first-run builder defaults to OpenCode + core and emits only compact fields", () => {
  const result = buildFirstRunProfile({ projectName: "My Project!", indexedSkills: ["review-code"] })
  assert.deepEqual(result.diagnostics, [])
  assert.equal(result.name, "my-project")
  assert.deepEqual(result.profile, {
    version: 1,
    name: "my-project",
    extends: ["core"],
    hosts: ["opencode"],
  })
  assert.equal("enabled" in result.profile, false)
  assert.equal("capabilities" in result.profile, false)
  assert.deepEqual(result.hosts, ["opencode"])
  assert.equal(result.profileName, "core")

  assert.equal(sanitizeProjectName("  Path/To/Service API  "), "service-api")
  assert.equal(sanitizeProjectName("***"), "project")
  assert.equal(sanitizeProjectName(""), "project")
})

test("first-run builder validates hosts in priority order, built-in profile and extra skills", () => {
  const result = buildFirstRunProfile({
    projectName: "demo",
    hosts: ["claude", "opencode", "copilot", "OPENCODE"],
    profile: "python",
    extraSkills: ["rust-luminary", "audit-docs", "rust-luminary"],
    indexedSkills: ["audit-docs", "rust-luminary", "review-code"],
  })
  assert.deepEqual(result.diagnostics, [])
  assert.deepEqual(result.profile, {
    version: 1,
    name: "demo",
    extends: ["python"],
    hosts: ["opencode", "copilot", "claude"],
    enabled: ["audit-docs", "rust-luminary"],
  })

  const unsupported = buildFirstRunProfile({ projectName: "demo", hosts: ["codex", "pi"] })
  assert.equal(unsupported.profile, null)
  assert.deepEqual(
    unsupported.diagnostics.map((diagnostic) => [diagnostic.code, diagnostic.subject]),
    [
      ["host-unsupported", "codex"],
      ["host-unsupported", "pi"],
    ],
  )
  const unknown = buildFirstRunProfile({ projectName: "demo", hosts: ["mystery"] })
  assert.equal(unknown.profile, null)
  assert.deepEqual(
    unknown.diagnostics.map((diagnostic) => diagnostic.code),
    ["host-unknown"],
  )
  const missing = buildFirstRunProfile({ projectName: "demo", hosts: [] })
  assert.equal(missing.profile, null)
  assert.deepEqual(
    missing.diagnostics.map((diagnostic) => diagnostic.code),
    ["host-missing"],
  )
  const badProfile = buildFirstRunProfile({ projectName: "demo", profile: "research" })
  assert.equal(badProfile.profile, null)
  assert.deepEqual(
    badProfile.diagnostics.map((diagnostic) => [diagnostic.code, diagnostic.subject]),
    [["profile-unknown", "research"]],
  )
  const badSkill = buildFirstRunProfile({
    projectName: "demo",
    extraSkills: ["not-a-skill", "not-a-skill"],
    indexedSkills: ["review-code"],
  })
  assert.equal(badSkill.profile, null)
  assert.deepEqual(
    badSkill.diagnostics.map((diagnostic) => [diagnostic.code, diagnostic.subject]),
    [["skill-unknown", "not-a-skill"]],
  )
})

test("first-run module is pure strict TypeScript with no ambient effects", () => {
  const source = readFileSync(firstRunSource, "utf8")
  assert.doesNotMatch(
    source,
    /from\s+["'](?:node:)?(?:fs|child_process|http|https|net|tls|dgram|os|process|worker_threads|timers|cluster|vm|v8|readline|inspector)(?:\/[^"']*)?["']/,
  )
  assert.doesNotMatch(source, /\bfetch\s*\(/)
  assert.doesNotMatch(source, /\bDate\.now\b|\bnew Date\b|\bMath\.random\b/)
  assert.doesNotMatch(source, /\bprocess\./)
  const imports = [...source.matchAll(/from\s+"([^"]+)"/g)].map((match) => match[1]).sort()
  assert.deepEqual(imports, ["./builtins.ts", "./discovery.ts", "./model.ts", "./resolver.ts", "node:crypto"].sort())
})

// --- pure doctor projection ------------------------------------------------

function doctorFacts() {
  const skills = [
    skill("alpha"),
    skill("beta"),
    skill("gamma"),
    skill("delta"),
    skill("zeta"),
  ]
  return {
    profile: {
      version: 1,
      name: "fixture",
      hosts: ["opencode", "claude"],
      enabled: ["alpha"],
      disabled: ["beta"],
      manual: ["gamma"],
      required: [{ skill: "delta", gate: "verify" }],
    },
    skills,
    capabilities: {},
    identity: {},
    observed: {
      targets: {
        ".opencode/skills/alpha": { kind: "directory", skillId: "alpha", unmanaged: true },
      },
    },
    hosts: [
      { host: "opencode", available: true, version: "1.0.0" },
      { host: "claude", available: true, version: "1.0.0" },
    ],
    roots: [
      root("opencode", "project", [entry("alpha")]),
      root("opencode", "global", [
        entry("alpha", {
          scope: "global",
          kind: "symlink",
          target: "/repo/skills/alpha",
          path: "/home/u/opencode/skills/alpha",
        }),
        entry("zeta", {
          scope: "global",
          kind: "symlink",
          target: "/repo/skills/zeta",
          path: "/home/u/opencode/skills/zeta",
        }),
      ]),
      root("claude", "project", [entry("beta", { host: "claude" })]),
      root("claude", "global", []),
    ],
  }
}

test("project doctor projection is profile-scoped, suppresses unrelated globals and is deterministic", () => {
  const facts = doctorFacts()
  const result = projectDoctor(facts)
  assert.equal(result.fatal, false)
  assert.equal(result.profile?.name, "fixture")
  assert.deepEqual(result.profile?.composed, ["fixture"])
  assert.deepEqual(
    result.hosts.map((host) => host.host),
    ["opencode", "claude"],
  )
  assert.deepEqual(
    result.skills.map((skill) => skill.id),
    ["alpha", "beta", "delta", "gamma"],
  )
  assert.equal(JSON.stringify(result).includes("zeta"), false, "unrelated global skill is suppressed")

  const alpha = result.skills.find((skill) => skill.id === "alpha")
  assert.equal(alpha.visibility, "enabled")
  assert.equal(alpha.required, false)
  assert.equal(alpha.installed, true)
  assert.equal(alpha.ready, true)
  assert.equal(alpha.discoveryReadiness?.status, "ready")
  assert.equal(alpha.shadows.length, 1)
  assert.equal(alpha.shadows[0].kind, "shadow")
  assert.equal(alpha.conflicts.length, 0)
  const beta = result.skills.find((skill) => skill.id === "beta")
  assert.equal(beta.visibility, "disabled")
  assert.equal(beta.installed, true)
  const gamma = result.skills.find((skill) => skill.id === "gamma")
  assert.equal(gamma.visibility, "manual")
  assert.equal(gamma.installed, false)
  assert.equal(gamma.ready, false)
  const delta = result.skills.find((skill) => skill.id === "delta")
  assert.equal(delta.visibility, "none")
  assert.equal(delta.required, true)
  assert.deepEqual(delta.requiredGates, ["verify"])

  assert.equal(result.overlaps.length, 1)
  assert.equal(result.overlaps[0].skillId, "alpha")
  assert.equal(
    result.discoveryDiagnostics.every((diagnostic) => diagnostic.subject === null || diagnostic.subject !== "zeta"),
    true,
  )
  assert.ok(result.discoveryDiagnostics.some((diagnostic) => diagnostic.code === "shadowed-by-precedence"))
  assert.equal(result.readiness.blocking, true)
  assert.equal(result.readiness.ready, false)
  assert.ok(result.digest.startsWith("sha256:"))

  const again = projectDoctor(facts)
  assert.deepEqual(again, result)
  assert.equal(again.digest, result.digest)

  const clean = doctorFacts()
  clean.roots = clean.roots.map((item) => {
    if (item.host === "opencode" && item.scope === "global") {
      return { ...item, entries: item.entries.filter((itemEntry) => itemEntry.name !== "alpha") }
    }
    if (item.host === "opencode" && item.scope === "project") {
      return { ...item, entries: [...item.entries, entry("gamma")] }
    }
    return item
  })
  clean.observed = {
    targets: {
      ...clean.observed.targets,
      ".opencode/skills/gamma": { kind: "directory", skillId: "gamma", unmanaged: true },
    },
  }
  const cleanResult = projectDoctor(clean)
  assert.equal(cleanResult.overlaps.length, 0)
  assert.equal(cleanResult.readiness.ready, true)
  assert.equal(cleanResult.readiness.blocking, false)
  assert.notEqual(cleanResult.digest, result.digest)
})

test("project doctor projection fails closed on malformed profiles", () => {
  const facts = doctorFacts()
  const result = projectDoctor({ ...facts, profile: { version: 2 } })
  assert.equal(result.fatal, true)
  assert.equal(result.profile, null)
  assert.deepEqual(result.hosts, [])
  assert.deepEqual(result.skills, [])
  assert.equal(result.profileDiagnostics.some((diagnostic) => diagnostic.code === "profile-version"), true)
  assert.equal(result.readiness.profileResolved, false)
  assert.equal(result.readiness.blocking, true)
  assert.equal(result.readiness.ready, false)
  assert.equal(result.readiness.discovery, null)
  assert.deepEqual(projectDoctor({ ...facts, profile: { version: 2 } }), result)
})

// --- profile-init adapter --------------------------------------------------

test("profile-init writes compact defaults, refuses existing without force and overwrites only with force", () => {
  const base = tempRoot("peritia init adapter ")
  try {
    const project = join(base, "My Project")
    mkdirSync(project, { recursive: true })
    const before = snapshotTree(project)

    const first = run(initScript, ["--project", project], { cwd: base })
    assert.equal(first.status, 0, first.stderr)
    assert.equal(first.stderr, "")
    assert.match(first.stdout, /profile-init: created /)
    assert.match(first.stdout, /peritia doctor/)
    assert.match(first.stdout, /peritia activation plan/)
    const profilePath = join(project, ".peritia", "profile.json")
    assert.deepEqual(JSON.parse(readFileSync(profilePath, "utf8")), {
      version: 1,
      name: "my-project",
      extends: ["core"],
      hosts: ["opencode"],
    })
    assert.deepEqual(readdirSync(project), [".peritia"])
    assert.deepEqual(readdirSync(join(project, ".peritia")), ["profile.json"])
    assert.deepEqual(snapshotTree(project), [
      [".peritia", "dir"],
      [".peritia/profile.json", "file", readFileSync(profilePath, "utf8")],
    ])
    assert.notDeepEqual(snapshotTree(project), before)

    const afterCreated = snapshotTree(project)
    const refused = run(initScript, ["--project", project], { cwd: base })
    assert.equal(refused.status, 1)
    assert.equal(refused.stdout, "")
    assert.match(refused.stderr, /already exists/)
    assert.match(refused.stderr, /--force/)
    assert.match(refused.stderr, /no files were changed/)
    assert.deepEqual(snapshotTree(project), afterCreated)

    const forced = run(
      initScript,
      [
        "--project",
        project,
        "--host",
        "claude,opencode",
        "--host",
        "copilot",
        "--profile",
        "rust",
        "--skill",
        "rust-luminary",
        "--skill",
        "audit-docs",
        "--skill",
        "rust-luminary",
        "--json",
        "--force",
      ],
      { cwd: base },
    )
    assert.equal(forced.status, 0, forced.stderr)
    assert.equal(forced.stderr, "")
    const output = JSON.parse(forced.stdout)
    assert.equal(output.ok, true)
    assert.equal(output.action, "overwritten")
    assert.equal(output.profilePath, profilePath)
    assert.deepEqual(output.profile, {
      version: 1,
      name: "my-project",
      extends: ["rust"],
      hosts: ["opencode", "copilot", "claude"],
      enabled: ["audit-docs", "rust-luminary"],
    })
    assert.equal(output.next.some((command) => /peritia doctor/.test(command)), true)
    assert.equal(output.next.some((command) => /peritia activation plan/.test(command)), true)
    assert.deepEqual(JSON.parse(readFileSync(profilePath, "utf8")), output.profile)

    const help = run(initScript, ["--help"], { cwd: base })
    assert.equal(help.status, 0)
    assert.equal(help.stderr, "")
    assert.match(help.stdout, /^Usage: node scripts\/profile-init\.mjs/)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("profile-init validation and usage errors exit 2 without writing", () => {
  const base = tempRoot("peritia init errors ")
  try {
    const project = join(base, "project")
    mkdirSync(project, { recursive: true })
    const before = snapshotTree(project)
    const brokenIndex = join(base, "broken index.json")
    writeFileSync(brokenIndex, "{ not json")
    const cases = [
      [["--project", project, "--host", "codex"], /host-unsupported/],
      [["--project", project, "--host", "pi"], /host-unsupported/],
      [["--project", project, "--host", "mystery"], /host-unknown/],
      [["--project", project, "--profile", "research"], /profile-unknown/],
      [["--project", project, "--skill", "not-a-skill"], /skill-unknown/],
      [["--project", project, "--skills", join(base, "missing skills")], /cannot read skills directory/],
      [["--project", project, "--skills-index", brokenIndex], /cannot parse skills index/],
      [["--project"], /requires a value/],
      [["--wat"], /unknown option/],
      [["extra"], /unexpected argument/],
    ]
    for (const [args, pattern] of cases) {
      const result = run(initScript, args, { cwd: base })
      assert.equal(result.status, 2, `${args.join(" ")}: ${result.stderr}`)
      assert.equal(result.stdout, "", args.join(" "))
      assert.match(result.stderr, pattern, args.join(" "))
      assert.deepEqual(snapshotTree(project), before, `${args.join(" ")} must not write`)
    }

    const profileDir = join(project, ".peritia")
    mkdirSync(profileDir, { recursive: true })
    const profilePath = join(profileDir, "profile.json")
    writeFileSync(profilePath, '{"version":1,"sentinel":true}\n')
    const withExisting = snapshotTree(project)
    const forcedBad = run(
      initScript,
      ["--project", project, "--host", "codex", "--force"],
      { cwd: base },
    )
    assert.equal(forcedBad.status, 2)
    assert.equal(forcedBad.stdout, "")
    assert.match(forcedBad.stderr, /host-unsupported/)
    assert.deepEqual(snapshotTree(project), withExisting)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("profile-init reports validation errors before existing-profile refusal", () => {
  const base = tempRoot("peritia init validate first ")
  try {
    const project = join(base, "project")
    mkdirSync(join(project, ".peritia"), { recursive: true })
    const profilePath = join(project, ".peritia", "profile.json")
    writeFileSync(
      profilePath,
      JSON.stringify({ version: 1, name: "keep", extends: ["core"], hosts: ["opencode"] }, null, 2) + "\n",
    )
    const before = snapshotTree(project)
    for (const [extra, pattern] of [
      [["--host", "codex"], /host-unsupported/],
      [["--profile", "research"], /profile-unknown/],
      [["--skill", "not-a-skill"], /skill-unknown/],
    ]) {
      for (const force of [[], ["--force"]]) {
        const result = run(
          initScript,
          ["--project", project, ...extra, ...force],
          { cwd: base },
        )
        assert.equal(result.status, 2, `${extra.join(" ")} ${force.join(" ")}: ${result.stderr}`)
        assert.equal(result.stdout, "")
        assert.match(result.stderr, pattern)
        assert.doesNotMatch(result.stderr, /already exists/)
        assert.deepEqual(snapshotTree(project), before)
      }
    }
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("profile-init refuses symlinked or non-regular profile paths with zero writes", () => {
  const base = tempRoot("peritia init symlink ")
  try {
    const outsideDir = join(base, "outside dir")
    mkdirSync(outsideDir, { recursive: true })
    writeFileSync(join(outsideDir, "existing.txt"), "keep\n")

    const symlinkDirProject = join(base, "project symlink dir")
    mkdirSync(symlinkDirProject, { recursive: true })
    symlinkSync(outsideDir, join(symlinkDirProject, ".peritia"))
    const beforeSymlinkDirProject = snapshotTree(symlinkDirProject)
    const beforeOutsideDir = snapshotTree(outsideDir)
    for (const extra of [[], ["--force"]]) {
      const result = run(
        initScript,
        ["--project", symlinkDirProject, ...extra],
        { cwd: base },
      )
      assert.equal(result.status, 1, `${extra.join(" ")}: ${result.stderr}`)
      assert.equal(result.stdout, "")
      assert.match(result.stderr, /refused:/)
      assert.match(result.stderr, /symlink/)
      assert.match(result.stderr, /no files were changed/)
      assert.deepEqual(snapshotTree(symlinkDirProject), beforeSymlinkDirProject)
      assert.deepEqual(snapshotTree(outsideDir), beforeOutsideDir)
    }
    assert.deepEqual(readdirSync(outsideDir), ["existing.txt"])

    const externalProfile = join(base, "external profile.json")
    writeFileSync(externalProfile, "external sentinel\n")
    const symlinkFileProject = join(base, "project symlink file")
    mkdirSync(join(symlinkFileProject, ".peritia"), { recursive: true })
    symlinkSync(externalProfile, join(symlinkFileProject, ".peritia", "profile.json"))
    const beforeSymlinkFileProject = snapshotTree(symlinkFileProject)
    for (const extra of [[], ["--force"]]) {
      const result = run(
        initScript,
        ["--project", symlinkFileProject, ...extra],
        { cwd: base },
      )
      assert.equal(result.status, 1, `${extra.join(" ")}: ${result.stderr}`)
      assert.equal(result.stdout, "")
      assert.match(result.stderr, /refused:/)
      assert.match(result.stderr, /symlink/)
      assert.match(result.stderr, /no files were changed/)
      assert.deepEqual(snapshotTree(symlinkFileProject), beforeSymlinkFileProject)
      assert.equal(readFileSync(externalProfile, "utf8"), "external sentinel\n")
    }

    const danglingProject = join(base, "project dangling symlink")
    mkdirSync(join(danglingProject, ".peritia"), { recursive: true })
    const missingExternal = join(base, "missing external profile.json")
    symlinkSync(missingExternal, join(danglingProject, ".peritia", "profile.json"))
    const beforeDanglingProject = snapshotTree(danglingProject)
    const dangling = run(initScript, ["--project", danglingProject, "--force"], { cwd: base })
    assert.equal(dangling.status, 1)
    assert.equal(dangling.stdout, "")
    assert.match(dangling.stderr, /symlink/)
    assert.equal(existsSync(missingExternal), false)
    assert.deepEqual(snapshotTree(danglingProject), beforeDanglingProject)

    const fileDirProject = join(base, "project peritia file")
    mkdirSync(fileDirProject, { recursive: true })
    writeFileSync(join(fileDirProject, ".peritia"), "not a directory\n")
    const beforeFileDirProject = snapshotTree(fileDirProject)
    const fileDir = run(initScript, ["--project", fileDirProject], { cwd: base })
    assert.equal(fileDir.status, 1)
    assert.equal(fileDir.stdout, "")
    assert.match(fileDir.stderr, /not a directory/)
    assert.deepEqual(snapshotTree(fileDirProject), beforeFileDirProject)

    const profileDirProject = join(base, "project profile directory")
    mkdirSync(join(profileDirProject, ".peritia", "profile.json"), { recursive: true })
    const beforeProfileDirProject = snapshotTree(profileDirProject)
    const profileDir = run(initScript, ["--project", profileDirProject, "--force"], { cwd: base })
    assert.equal(profileDir.status, 1)
    assert.equal(profileDir.stdout, "")
    assert.match(profileDir.stderr, /not a regular file/)
    assert.deepEqual(snapshotTree(profileDirProject), beforeProfileDirProject)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

// --- project-doctor adapter ------------------------------------------------

test("project-doctor is read-only, profile-scoped and suppresses unrelated global skills", () => {
  const base = tempRoot("peritia doctor adapter ")
  try {
    const home = join(base, "home")
    const project = join(base, "project with spaces")
    mkdirSync(home, { recursive: true })
    mkdirSync(project, { recursive: true })
    writeFileSync(
      join(home, "unrelated-marker"),
      "home fixture\n",
    )
    const unrelatedDir = join(home, ".config", "opencode", "skills", "unrelated-skill")
    mkdirSync(unrelatedDir, { recursive: true })
    writeFileSync(join(unrelatedDir, "SKILL.md"), "---\nname: unrelated-skill\ndescription: Unrelated.\n---\n")
    mkdirSync(join(project, ".peritia"), { recursive: true })
    writeFileSync(
      join(project, ".peritia", "profile.json"),
      JSON.stringify({ version: 1, name: "demo", extends: "core", hosts: ["opencode"] }, null, 2) + "\n",
    )
    const env = { ...process.env, HOME: home }
    const beforeProject = snapshotTree(project)
    const beforeHome = snapshotTree(home)

    const jsonOne = run(doctorScript, ["--project", project, "--json"], { cwd: base, env })
    assert.equal(jsonOne.status, 0, jsonOne.stderr)
    assert.equal(jsonOne.stderr, "")
    const result = JSON.parse(jsonOne.stdout)
    assert.equal(result.fatal, false)
    assert.equal(result.profile.name, "demo")
    assert.ok(result.profile.composed.includes("core"))
    assert.ok(result.profile.composed.includes("demo"))
    assert.deepEqual(
      result.hosts.map((host) => host.host),
      ["opencode"],
    )
    assert.equal(result.hosts[0].projectRoot, ".opencode/skills")
    assert.equal(
      result.hosts[0].roots.some((item) => item.scope === "project" && item.root === ".opencode/skills"),
      true,
    )
    assert.equal(
      result.hosts[0].roots.some((item) => item.scope === "global"),
      true,
    )
    assert.deepEqual(
      result.skills.map((skill) => skill.id),
      ["find-blind-spots", "implement-from-prompt", "review-code"],
    )
    assert.equal(jsonOne.stdout.includes("unrelated-skill"), false)
    assert.equal(result.plan.createLink, 3)
    assert.equal(result.readiness.ready, true)
    assert.equal(result.readiness.blocking, false)
    assert.equal(result.summary.hosts, 1)
    assert.equal(result.summary.skills, 3)

    const jsonTwo = run(doctorScript, ["--project", project, "--json"], { cwd: base, env })
    assert.equal(jsonTwo.stdout, jsonOne.stdout)
    const textOne = run(doctorScript, ["--project", project], { cwd: base, env })
    assert.equal(textOne.status, 0, textOne.stderr)
    assert.match(textOne.stdout, /^project doctor \(read-only\)/)
    assert.match(textOne.stdout, /profile: demo/)
    assert.match(textOne.stdout, /hosts \(1\):/)
    assert.match(textOne.stdout, /skills \(3\):/)
    assert.match(textOne.stdout, /plan: create=3/)
    assert.equal(textOne.stdout.includes("unrelated-skill"), false)
    const textTwo = run(doctorScript, ["--project", project], { cwd: base, env })
    assert.equal(textTwo.stdout, textOne.stdout)
    assert.deepEqual(snapshotTree(project), beforeProject)
    assert.deepEqual(snapshotTree(home), beforeHome)

    // A relevant global occurrence of a profile skill is reported as a shadow;
    // the unrelated global skill stays suppressed.
    const projectSkills = join(project, ".opencode", "skills")
    const globalSkills = join(home, ".config", "opencode", "skills")
    mkdirSync(projectSkills, { recursive: true })
    symlinkSync(join(repo, "skills", "review-code"), join(projectSkills, "review-code"))
    symlinkSync(join(repo, "skills", "review-code"), join(globalSkills, "review-code"))
    const beforeShadowProject = snapshotTree(project)
    const beforeShadowHome = snapshotTree(home)
    const shadowed = run(doctorScript, ["--project", project, "--json"], { cwd: base, env })
    assert.equal(shadowed.status, 1, shadowed.stderr)
    const shadowResult = JSON.parse(shadowed.stdout)
    assert.equal(shadowed.stdout.includes("unrelated-skill"), false)
    assert.equal(shadowResult.overlaps.length, 1)
    assert.equal(shadowResult.overlaps[0].kind, "shadow")
    assert.equal(shadowResult.overlaps[0].skillId, "review-code")
    assert.equal(shadowResult.readiness.blocking, true)
    const review = shadowResult.skills.find((skill) => skill.id === "review-code")
    assert.equal(review.installed, true)
    assert.equal(review.shadows.length, 1)
    assert.equal(review.occurrences.length, 2)
    assert.deepEqual(snapshotTree(project), beforeShadowProject)
    assert.deepEqual(snapshotTree(home), beforeShadowHome)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("project-doctor reports missing, malformed and schema-invalid profiles as exit 2 with an init hint", () => {
  const base = tempRoot("peritia doctor errors ")
  try {
    const home = join(base, "home")
    const project = join(base, "project")
    mkdirSync(home, { recursive: true })
    mkdirSync(project, { recursive: true })
    const env = { ...process.env, HOME: home }
    const before = snapshotTree(project)

    const missing = run(doctorScript, ["--project", project, "--json"], { cwd: base, env })
    assert.equal(missing.status, 2)
    assert.equal(missing.stdout, "")
    assert.match(missing.stderr, /cannot read profile/)
    assert.match(missing.stderr, /peritia init/)
    assert.deepEqual(snapshotTree(project), before)

    mkdirSync(join(project, ".peritia"), { recursive: true })
    const profilePath = join(project, ".peritia", "profile.json")
    writeFileSync(profilePath, "{ not json")
    const malformedSnapshot = snapshotTree(project)
    const malformed = run(doctorScript, ["--project", project, "--json"], { cwd: base, env })
    assert.equal(malformed.status, 2)
    assert.equal(malformed.stdout, "")
    assert.match(malformed.stderr, /cannot parse profile/)
    assert.match(malformed.stderr, /peritia init/)
    assert.deepEqual(snapshotTree(project), malformedSnapshot)

    writeFileSync(profilePath, JSON.stringify({ version: 2 }))
    const invalidSnapshot = snapshotTree(project)
    const invalid = run(doctorScript, ["--project", project], { cwd: base, env })
    assert.equal(invalid.status, 2)
    assert.equal(invalid.stdout, "")
    assert.match(invalid.stderr, /profile-version/)
    assert.match(invalid.stderr, /peritia init/)
    assert.deepEqual(snapshotTree(project), invalidSnapshot)

    const customProfile = join(base, "custom profile.json")
    writeFileSync(
      customProfile,
      JSON.stringify({ version: 1, name: "custom", extends: "core", hosts: ["opencode"] }, null, 2) + "\n",
    )
    const custom = run(
      doctorScript,
      ["--project", project, "--profile", customProfile, "--json"],
      { cwd: base, env },
    )
    assert.equal(custom.status, 0, custom.stderr)
    assert.equal(JSON.parse(custom.stdout).profile.name, "custom")
    assert.equal(existsSync(profilePath), true)
    assert.deepEqual(snapshotTree(project), invalidSnapshot)

    const missingProject = run(
      doctorScript,
      ["--project", join(base, "absent project")],
      { cwd: base, env },
    )
    assert.equal(missingProject.status, 2)
    assert.match(missingProject.stderr, /cannot read project directory/)

    for (const [args, pattern] of [
      [["--wat"], /unknown option/],
      [["--project"], /requires a value/],
      [["extra"], /unexpected argument/],
    ]) {
      const result = run(doctorScript, args, { cwd: base, env })
      assert.equal(result.status, 2, args.join(" "))
      assert.equal(result.stdout, "", args.join(" "))
      assert.match(result.stderr, pattern, args.join(" "))
    }
    const help = run(doctorScript, ["--help"], { cwd: base, env })
    assert.equal(help.status, 0)
    assert.equal(help.stderr, "")
    assert.match(help.stdout, /^Usage: node scripts\/project-doctor\.mjs/)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test("project-doctor reports disabled, manual and required profile entries plus recovery", () => {
  const base = tempRoot("peritia doctor scope ")
  try {
    const home = join(base, "home")
    const project = join(base, "project")
    mkdirSync(home, { recursive: true })
    mkdirSync(join(project, ".peritia"), { recursive: true })
    writeFileSync(
      join(project, ".peritia", "profile.json"),
      JSON.stringify(
        {
          version: 1,
          name: "scoped",
          extends: "core",
          hosts: ["opencode"],
          disabled: ["audit-docs"],
          manual: ["rust-luminary"],
          required: [{ skill: "review-code", gate: "review" }],
        },
        null,
        2,
      ) + "\n",
    )
    const env = { ...process.env, HOME: home }
    const result = run(doctorScript, ["--project", project, "--json"], { cwd: base, env })
    assert.equal(result.status, 1, result.stderr)
    const report = JSON.parse(result.stdout)
    assert.deepEqual(
      report.skills.map((skill) => skill.id),
      ["audit-docs", "find-blind-spots", "implement-from-prompt", "review-code", "rust-luminary"],
    )
    const disabled = report.skills.find((skill) => skill.id === "audit-docs")
    assert.equal(disabled.visibility, "disabled")
    assert.equal(disabled.recovery.some((line) => /not installed/.test(line)), true)
    const manual = report.skills.find((skill) => skill.id === "rust-luminary")
    assert.equal(manual.visibility, "manual")
    assert.equal(manual.ready, false)
    const required = report.skills.find((skill) => skill.id === "review-code")
    assert.equal(required.required, true)
    assert.deepEqual(required.requiredGates, ["review"])
    assert.equal(report.required.length, 1)
    assert.equal(report.required[0].gate, "review")
    assert.equal(report.readiness.ready, false)
    assert.equal(report.readiness.blocking, true)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})
