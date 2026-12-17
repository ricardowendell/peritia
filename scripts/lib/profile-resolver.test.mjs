import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  HOST_DEFINITIONS,
  PROFILE_PATH,
  PROFILE_VERSION,
  SUPPORTED_HOSTS,
  UNSUPPORTED_HOSTS,
  parseProfile,
} from "../../src/capabilities/profiles/model.ts"
import { BUILTIN_PROFILES, BUILTIN_PROFILE_NAMES, builtinProfile } from "../../src/capabilities/profiles/builtins.ts"
import { applyCapabilityPlan, resolveCapabilityProfile } from "../../src/capabilities/profiles/resolver.ts"

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, "..", "..")
const cli = join(repo, "scripts", "capability-profile.mjs")

function skill(id, overrides = {}) {
  return { id, path: `skills/${id}`, version: null, digest: null, dependencies: [], ...overrides }
}

function baseFacts(overrides = {}) {
  return {
    profile: { version: 1 },
    skills: [skill("alpha"), skill("beta"), skill("gamma")],
    capabilities: {},
    identity: {},
    observed: { targets: {} },
    hosts: null,
    ...overrides,
  }
}

const codes = (result) => result.diagnostics.map((d) => d.code)
const hasCode = (result, code) => codes(result).includes(code)
const skillOf = (result, id) => result.skills.find((s) => s.id === id)
const opsOf = (result, id) => result.plan.operations.filter((op) => op.skillId === id)

function realIndex() {
  return JSON.parse(readFileSync(join(repo, "skills.index.json"), "utf8"))
}

function realSkills() {
  const index = realIndex()
  const ids = [...new Set(Object.values(index.scopes).flatMap((scope) => scope.skills))].sort()
  return ids.map((id) => skill(id, { path: join(repo, "skills", id) }))
}

function tempProject(profile, name = "profile") {
  const dir = mkdtempSync(join(tmpdir(), "peritia-profile-"))
  mkdirSync(join(dir, ".peritia"), { recursive: true })
  writeFileSync(join(dir, ".peritia", "profile.json"), JSON.stringify(profile, null, 2) + "\n")
  return dir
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

function runCli(args, { cwd = repo } = {}) {
  return spawnSync(process.execPath, [cli, ...args], { cwd, encoding: "utf8" })
}

// --- model and builtins ----------------------------------------------------

test("model constants name the profile path, version, hosts and native roots", () => {
  assert.equal(PROFILE_VERSION, 1)
  assert.equal(PROFILE_PATH, ".peritia/profile.json")
  assert.deepEqual([...SUPPORTED_HOSTS], ["opencode", "copilot", "claude"])
  assert.deepEqual([...UNSUPPORTED_HOSTS], ["codex", "pi"])
  assert.deepEqual(
    HOST_DEFINITIONS.map((h) => [h.host, h.root, h.priority]),
    [
      ["opencode", ".opencode/skills", 1],
      ["copilot", ".github/skills", 2],
      ["claude", ".claude/skills", 3],
    ],
  )
})

test("parseProfile accepts a minimal v1 profile and normalizes lists", () => {
  const { profile, diagnostics } = parseProfile({
    version: 1,
    extends: "core",
    hosts: ["opencode"],
    enabled: ["beta", "alpha", "alpha"],
    disabled: ["gamma"],
    required: [{ skill: "gamma", gate: "verify" }, "beta"],
    pins: { alpha: "sha256:abc" },
  })
  assert.deepEqual(diagnostics, [])
  assert.equal(profile.version, 1)
  assert.deepEqual(profile.extends, ["core"])
  assert.deepEqual(profile.enabled, ["alpha", "beta"])
  assert.deepEqual(profile.disabled, ["gamma"])
  assert.deepEqual(profile.required, [
    { skill: "beta", gate: null },
    { skill: "gamma", gate: "verify" },
  ])
  assert.deepEqual(profile.pins, { alpha: "sha256:abc" })
})

test("parseProfile rejects wrong version, unknown fields and malformed shapes", () => {
  for (const bad of [
    { profile: { version: 2 }, code: "profile-version" },
    { profile: {}, code: "profile-version" },
    { profile: { version: 1, mystery: true }, code: "profile-unknown-field" },
    { profile: { version: 1, enabled: "alpha" }, code: "profile-malformed" },
    { profile: { version: 1, hosts: [] }, code: "profile-malformed" },
    { profile: { version: 1, required: [{ skill: "alpha", bad: 1 }] }, code: "profile-unknown-field" },
    { profile: { version: 1, pins: { alpha: 3 } }, code: "profile-malformed" },
    { profile: { version: 1, profiles: { team: { version: 1 } } }, code: "profile-unknown-field" },
  ]) {
    const { profile, diagnostics } = parseProfile(bad.profile)
    assert.equal(profile, null, JSON.stringify(bad.profile))
    assert.ok(diagnostics.some((d) => d.code === bad.code), `expected ${bad.code} for ${JSON.stringify(bad.profile)}`)
    assert.ok(diagnostics.every((d) => d.severity === "error"))
  }
})

test("builtin core/python/rust are minimal, non-mandatory and use existing indexed skills", () => {
  assert.deepEqual(BUILTIN_PROFILE_NAMES, ["core", "python", "rust"])
  assert.deepEqual(Object.keys(BUILTIN_PROFILES).sort(), ["core", "python", "rust"])
  const index = realIndex()
  const indexed = new Set(Object.values(index.scopes).flatMap((scope) => scope.skills))
  for (const name of BUILTIN_PROFILE_NAMES) {
    const builtin = builtinProfile(name)
    assert.ok(builtin, `${name} exists`)
    assert.deepEqual(builtin.required, [], `${name} is non-mandatory`)
    assert.deepEqual(builtin.pins, {}, `${name} has no invented pins`)
    assert.equal(builtin.hosts, null, `${name} does not force hosts`)
    for (const id of builtin.enabled) {
      assert.ok(indexed.has(id), `${name} uses indexed skill ${id}`)
      assert.ok(existsSync(join(repo, "skills", id, "SKILL.md")), `${name} skill ${id} exists`)
    }
  }
  assert.ok(builtinProfile("python").extends.includes("core"))
  assert.ok(builtinProfile("python").enabled.includes("python-luminary"))
  assert.ok(builtinProfile("rust").extends.includes("core"))
  assert.ok(builtinProfile("rust").enabled.includes("rust-luminary"))
  for (const forbidden of ["research", "data", "modernization"]) {
    assert.equal(builtinProfile(forbidden), null)
  }
  assert.equal(PROFILE_PATH.endsWith("profile.json"), true)
})

// --- resolution, composition and diagnostics -------------------------------

test("python builtin resolves deterministically against real indexed skills and a repeat plan is idempotent", () => {
  const profile = { version: 1, extends: "python" }
  const first = resolveCapabilityProfile(baseFacts({ profile, skills: realSkills() }))
  assert.equal(first.readiness.blocking, false)
  assert.equal(first.readiness.ready, true)
  assert.deepEqual(first.diagnostics, [])
  assert.ok(first.profile.composed.includes("core"))
  assert.ok(first.profile.composed.includes("python"))
  const enabledIds = first.skills.filter((s) => s.enabled).map((s) => s.id)
  assert.deepEqual(enabledIds, ["find-blind-spots", "implement-from-prompt", "python-luminary", "review-code"])
  for (const item of first.skills) {
    assert.equal(item.installed, false)
    assert.equal(item.discoverable, true)
    assert.equal(item.ready, true)
    assert.equal(item.required, false)
  }
  assert.equal(first.plan.summary.createLink, 4)
  assert.equal(first.plan.summary.replaceManaged, 0)
  assert.deepEqual(
    first.plan.operations.map((op) => op.target),
    [
      ".opencode/skills/find-blind-spots",
      ".opencode/skills/implement-from-prompt",
      ".opencode/skills/python-luminary",
      ".opencode/skills/review-code",
    ].sort((a, b) => a.localeCompare(b)),
  )
  assert.ok(first.plan.operations.every((op) => op.action === "create-link" && op.host === "opencode"))

  const second = resolveCapabilityProfile(baseFacts({ profile, skills: realSkills() }))
  assert.equal(first.digest, second.digest, "same facts yield the same digest")

  const observed2 = applyCapabilityPlan(baseFacts().observed, first.plan)
  const repeat = resolveCapabilityProfile(baseFacts({ profile, skills: realSkills(), observed: observed2 }))
  assert.equal(repeat.diagnostics.length, 0)
  assert.equal(repeat.plan.summary.createLink, 0, "no new create operations after planned state")
  assert.equal(repeat.plan.summary.replaceManaged, 0)
  assert.ok(repeat.plan.operations.every((op) => op.action === "skip"))
  assert.ok(repeat.skills.every((s) => s.installed && s.discoverable && s.ready))

  const observed3 = applyCapabilityPlan(observed2, repeat.plan)
  const repeatAgain = resolveCapabilityProfile(baseFacts({ profile, skills: realSkills(), observed: observed3 }))
  assert.equal(repeat.digest, repeatAgain.digest, "repeat planning over the planned state is stable")
})

test("extends composes builtins and local named profiles, with unknown/cycle diagnostics", () => {
  const facts = baseFacts({
    profile: {
      version: 1,
      extends: ["team", "rust"],
      profiles: { team: { extends: "core", enabled: ["gamma"] } },
    },
    skills: [...realSkills(), skill("alpha"), skill("beta"), skill("gamma")],
  })
  const result = resolveCapabilityProfile(facts)
  assert.deepEqual(result.diagnostics, [])
  assert.deepEqual(result.skills.map((s) => s.id), [
    "find-blind-spots",
    "gamma",
    "implement-from-prompt",
    "review-code",
    "rust-luminary",
  ])
  assert.equal(skillOf(result, "gamma").enabled, true)
  assert.equal(skillOf(result, "rust-luminary").enabled, true)
  assert.ok(result.profile.composed.indexOf("core") < result.profile.composed.indexOf("team"))

  const unknown = resolveCapabilityProfile(baseFacts({ profile: { version: 1, extends: "nope" } }))
  assert.ok(hasCode(unknown, "profile-unknown"))
  assert.equal(unknown.readiness.blocking, true)

  const cycle = resolveCapabilityProfile(
    baseFacts({
      profile: {
        version: 1,
        extends: "a",
        profiles: { a: { extends: "b" }, b: { extends: "a" } },
      },
    }),
  )
  assert.ok(hasCode(cycle, "profile-cycle"))
  assert.equal(cycle.readiness.blocking, true)
})

test("malformed profile parse diagnostics fail closed without a plan", () => {
  const result = resolveCapabilityProfile(baseFacts({ profile: { version: 1, unknown: true } }))
  assert.ok(hasCode(result, "profile-unknown-field"))
  assert.equal(result.readiness.blocking, true)
  assert.equal(result.readiness.ready, false)
  assert.equal(result.plan.operations.length, 0)
  assert.deepEqual(result.skills, [])
})

test("host selection uses native project roots in priority order with no global or .agents targets", () => {
  const profile = { version: 1, enabled: ["alpha"], hosts: ["claude", "copilot", "opencode"] }
  const result = resolveCapabilityProfile(baseFacts({ profile }))
  assert.deepEqual(result.hosts.map((h) => h.host), ["opencode", "copilot", "claude"])
  assert.deepEqual(result.hosts.map((h) => h.root), [".opencode/skills", ".github/skills", ".claude/skills"])
  assert.equal(result.plan.summary.createLink, 3)
  assert.deepEqual(
    opsOf(result, "alpha").map((op) => `${op.host}:${op.target}`),
    [
      "opencode:.opencode/skills/alpha",
      "copilot:.github/skills/alpha",
      "claude:.claude/skills/alpha",
    ],
  )
  for (const op of result.plan.operations) {
    assert.ok(!op.target.startsWith("/"), "project-relative target")
    assert.ok(!op.target.includes(".agents"), "no cross-host .agents coupling")
    assert.ok(!op.target.includes("home"), "no global root target")
  }
  const defaultHosts = resolveCapabilityProfile(baseFacts({ profile: { version: 1, enabled: ["alpha"] } }))
  assert.deepEqual(defaultHosts.hosts.map((h) => h.host), ["opencode"])
})

test("unsupported and unknown hosts report explicit diagnostics and never plan", () => {
  const result = resolveCapabilityProfile(baseFacts({ profile: { version: 1, enabled: ["alpha"], hosts: ["codex", "pi", "mystery"] } }))
  assert.equal(result.diagnostics.filter((d) => d.code === "host-unsupported").length, 2)
  assert.equal(result.diagnostics.filter((d) => d.code === "host-unknown").length, 1)
  assert.ok(result.diagnostics.some((d) => d.subject === "codex"))
  assert.ok(result.diagnostics.some((d) => d.subject === "pi"))
  assert.equal(result.readiness.blocking, true)
  assert.equal(result.readiness.ready, false)
  assert.equal(result.plan.operations.length, 0)
  assert.ok(result.hosts.every((h) => h.supported === false))
})

test("capability selection expands existing indexed groups and reports unknown capabilities", () => {
  const facts = baseFacts({
    profile: { version: 1, capabilities: ["Engineering Expertise"] },
    capabilities: { "Engineering Expertise": ["python-luminary"], pipeline: ["alpha"] },
    skills: [...baseFacts().skills, skill("python-luminary")],
  })
  const result = resolveCapabilityProfile(facts)
  assert.deepEqual(result.diagnostics, [])
  assert.equal(skillOf(result, "python-luminary").enabled, true)
  assert.equal(skillOf(result, "python-luminary").discoverable, true)

  const unknown = resolveCapabilityProfile(baseFacts({ profile: { version: 1, capabilities: ["ghost"] } }))
  assert.ok(hasCode(unknown, "capability-unknown"))
})

test("selection conflicts and unknown skills are blocking diagnostics", () => {
  const conflict = resolveCapabilityProfile(
    baseFacts({ profile: { version: 1, enabled: ["alpha"], disabled: ["alpha"] } }),
  )
  assert.ok(hasCode(conflict, "conflict-enabled-disabled"))
  const alpha = skillOf(conflict, "alpha")
  assert.equal(alpha.enabled, false)
  assert.equal(alpha.visibility, "disabled")
  assert.equal(alpha.ready, false)
  assert.equal(conflict.readiness.blocking, true)
  assert.ok(opsOf(conflict, "alpha").every((op) => op.action !== "create-link"))

  const unknown = resolveCapabilityProfile(baseFacts({ profile: { version: 1, enabled: ["ghost"] } }))
  assert.ok(hasCode(unknown, "skill-unknown"))
  assert.equal(skillOf(unknown, "ghost").ready, false)
  assert.equal(unknown.readiness.blocking, true)
})

test("enabled, disabled, manual, installed and discoverable states stay distinct", () => {
  const fresh = resolveCapabilityProfile(
    baseFacts({ profile: { version: 1, enabled: ["alpha"], disabled: ["beta"], manual: ["gamma"] } }),
  )
  const alpha = skillOf(fresh, "alpha")
  const beta = skillOf(fresh, "beta")
  const gamma = skillOf(fresh, "gamma")
  assert.deepEqual(
    [alpha.enabled, alpha.installed, alpha.discoverable, alpha.ready],
    [true, false, true, true],
  )
  assert.equal(beta.enabled, false)
  assert.equal(beta.visibility, "disabled")
  assert.equal(beta.discoverable, false)
  assert.equal(beta.ready, false)
  assert.ok(opsOf(fresh, "beta").every((op) => op.action === "skip"))
  assert.equal(gamma.visibility, "manual")
  assert.equal(gamma.ready, false, "manual skill not installed is not ready")
  assert.ok(opsOf(fresh, "gamma").every((op) => op.action === "skip"))

  const installedManual = resolveCapabilityProfile(
    baseFacts({
      profile: { version: 1, manual: ["gamma"] },
      observed: {
        targets: {
          ".opencode/skills/gamma": { kind: "directory", skillId: "gamma", unmanaged: true },
        },
      },
    }),
  )
  const installed = skillOf(installedManual, "gamma")
  assert.equal(installed.installed, true)
  assert.equal(installed.discoverable, true)
  assert.equal(installed.ready, true)
  assert.equal(installedManual.plan.summary.createLink, 0)
})

test("required gates survive visibility disable and manual without being dropped or waived", () => {
  const profile = {
    version: 1,
    enabled: ["alpha"],
    disabled: ["beta"],
    manual: ["gamma"],
    required: ["beta", { skill: "gamma", gate: "verify" }],
  }
  const result = resolveCapabilityProfile(baseFacts({ profile }))
  assert.ok(hasCode(result, "required-disabled"))
  assert.equal(result.required.length, 2)
  const betaReq = result.required.find((r) => r.skill === "beta")
  const gammaReq = result.required.find((r) => r.skill === "gamma")
  assert.equal(betaReq.enforced, true)
  assert.equal(betaReq.required, true)
  assert.equal(betaReq.visibility, "disabled")
  assert.equal(betaReq.status, "blocked")
  assert.equal(betaReq.gate, null)
  assert.equal(gammaReq.enforced, true)
  assert.equal(gammaReq.gate, "verify")
  assert.equal(gammaReq.visibility, "manual")
  assert.equal(gammaReq.status, "missing")
  assert.ok(hasCode(result, "required-manual"))
  assert.equal(skillOf(result, "beta").required, true)
  assert.equal(skillOf(result, "beta").enforced, true)
  assert.deepEqual(skillOf(result, "gamma").requiredGates, ["verify"])
  assert.equal(skillOf(result, "beta").ready, false)
  assert.equal(skillOf(result, "gamma").ready, false)
  assert.ok(opsOf(result, "beta").every((op) => op.action !== "create-link"))
  assert.ok(opsOf(result, "gamma").every((op) => op.action !== "create-link"))
  assert.equal(result.readiness.blocking, true)
  assert.equal(result.readiness.requiredSatisfied, false)

  const planned = resolveCapabilityProfile(baseFacts({ profile: { version: 1, required: ["alpha"] } }))
  assert.equal(skillOf(planned, "alpha").required, true)
  assert.equal(skillOf(planned, "alpha").enforced, true)
  assert.equal(skillOf(planned, "alpha").discoverable, true)
  assert.equal(planned.required[0].status, "planned")
  assert.equal(planned.readiness.blocking, false)
  assert.equal(planned.readiness.ready, true)
  assert.equal(planned.readiness.requiredSatisfied, false)

  const manualInstalled = resolveCapabilityProfile(
    baseFacts({
      profile: { version: 1, manual: ["gamma"], required: [{ skill: "gamma", gate: "verify" }] },
      observed: {
        targets: {
          ".opencode/skills/gamma": { kind: "directory", skillId: "gamma", unmanaged: true },
        },
      },
    }),
  )
  assert.equal(manualInstalled.required[0].status, "satisfied")
  assert.equal(manualInstalled.required[0].enforced, true)
  assert.equal(manualInstalled.readiness.requiredSatisfied, true)
  assert.equal(manualInstalled.readiness.blocking, false)
})

test("version pins verify against caller metadata and stay honest about unknown or mismatched values", () => {
  const profile = { version: 1, enabled: ["alpha"], pins: { alpha: "1.2.3" } }
  const verified = resolveCapabilityProfile(
    baseFacts({ profile, identity: { alpha: { version: "1.2.3", digest: null } } }),
  )
  assert.equal(skillOf(verified, "alpha").pin.status, "verified")
  assert.equal(skillOf(verified, "alpha").ready, true)
  assert.deepEqual(verified.diagnostics, [])

  const digest = resolveCapabilityProfile(
    baseFacts({
      profile: { version: 1, enabled: ["alpha"], pins: { alpha: "sha256:deadbeef" } },
      identity: { alpha: { version: "1.2.3", digest: "sha256:deadbeef" } },
    }),
  )
  assert.equal(skillOf(digest, "alpha").pin.status, "verified")

  const mismatch = resolveCapabilityProfile(
    baseFacts({ profile: { version: 1, enabled: ["alpha"], pins: { alpha: "9.9.9" } }, identity: { alpha: { version: "1.2.3", digest: null } } }),
  )
  assert.ok(hasCode(mismatch, "version-mismatch"))
  assert.equal(skillOf(mismatch, "alpha").pin.status, "mismatch")
  assert.equal(skillOf(mismatch, "alpha").ready, false)
  assert.equal(mismatch.readiness.blocking, true)

  const unknown = resolveCapabilityProfile(baseFacts({ profile: { version: 1, enabled: ["alpha"], pins: { alpha: "1.2.3" } } }))
  assert.ok(hasCode(unknown, "version-unknown"))
  assert.equal(skillOf(unknown, "alpha").pin.status, "unknown")
  assert.equal(skillOf(unknown, "alpha").ready, false, "unknown metadata never passes")
  assert.equal(unknown.readiness.blocking, true)

  const conflict = resolveCapabilityProfile(
    baseFacts({
      profile: {
        version: 1,
        extends: ["one", "two"],
        profiles: {
          one: { pins: { alpha: "1.0.0" }, enabled: ["alpha"] },
          two: { pins: { alpha: "2.0.0" }, enabled: ["alpha"] },
        },
      },
      identity: { alpha: { version: "1.0.0", digest: null } },
    }),
  )
  assert.ok(hasCode(conflict, "pin-conflict"))
  assert.equal(skillOf(conflict, "alpha").pin.status, "conflict")
  assert.equal(skillOf(conflict, "alpha").ready, false)
})

test("dependencies report missing, unselected and cyclic prerequisites honestly", () => {
  const missing = resolveCapabilityProfile(
    baseFacts({
      profile: { version: 1, enabled: ["alpha"] },
      skills: [skill("alpha", { dependencies: ["ghost"] })],
    }),
  )
  assert.ok(hasCode(missing, "dependency-missing"))
  assert.equal(skillOf(missing, "alpha").ready, false)

  const notSelected = resolveCapabilityProfile(
    baseFacts({
      profile: { version: 1, enabled: ["alpha"] },
      skills: [skill("alpha", { dependencies: ["beta"] }), skill("beta")],
    }),
  )
  assert.ok(hasCode(notSelected, "dependency-not-ready"))
  assert.equal(skillOf(notSelected, "alpha").ready, false)

  const satisfied = resolveCapabilityProfile(
    baseFacts({
      profile: { version: 1, enabled: ["alpha", "beta"] },
      skills: [skill("alpha", { dependencies: ["beta"] }), skill("beta")],
    }),
  )
  assert.deepEqual(satisfied.diagnostics, [])
  assert.equal(skillOf(satisfied, "alpha").ready, true)

  const cycle = resolveCapabilityProfile(
    baseFacts({
      profile: { version: 1, enabled: ["alpha", "beta"] },
      skills: [
        skill("alpha", { dependencies: ["beta"] }),
        skill("beta", { dependencies: ["alpha"] }),
      ],
    }),
  )
  assert.ok(hasCode(cycle, "dependency-cycle"))
  assert.equal(skillOf(cycle, "alpha").ready, false)
})

// --- plan operations, preservation, precedence and idempotence -------------

test("existing unmanaged targets are preserved or reported as conflicts, never overwritten", () => {
  const sameDir = resolveCapabilityProfile(
    baseFacts({
      profile: { version: 1, enabled: ["alpha"] },
      observed: {
        targets: {
          ".opencode/skills/alpha": { kind: "directory", skillId: "alpha", unmanaged: true },
        },
      },
    }),
  )
  assert.deepEqual(sameDir.diagnostics, [])
  assert.equal(opsOf(sameDir, "alpha")[0].action, "preserve")
  assert.equal(skillOf(sameDir, "alpha").installed, true)
  assert.equal(skillOf(sameDir, "alpha").ready, true)

  const file = resolveCapabilityProfile(
    baseFacts({
      profile: { version: 1, enabled: ["alpha"] },
      observed: { targets: { ".opencode/skills/alpha": { kind: "file", unmanaged: true } } },
    }),
  )
  assert.ok(hasCode(file, "target-conflict"))
  assert.equal(opsOf(file, "alpha")[0].action, "conflict")
  assert.equal(skillOf(file, "alpha").installed, false)
  assert.equal(skillOf(file, "alpha").ready, false)
  assert.equal(file.readiness.blocking, true)

  const wrongSymlink = resolveCapabilityProfile(
    baseFacts({
      profile: { version: 1, enabled: ["alpha"] },
      observed: {
        targets: {
          ".opencode/skills/alpha": { kind: "symlink", target: "../beta", skillId: "beta", managed: false, dangling: false },
        },
      },
    }),
  )
  assert.ok(hasCode(wrongSymlink, "target-conflict"))
  assert.equal(opsOf(wrongSymlink, "alpha")[0].action, "conflict")
  assert.equal(skillOf(wrongSymlink, "alpha").installed, false)

  const correctUnmanaged = resolveCapabilityProfile(
    baseFacts({
      profile: { version: 1, enabled: ["alpha"] },
      observed: {
        targets: {
          ".opencode/skills/alpha": { kind: "symlink", target: "../../skills/alpha", skillId: "alpha", managed: false, dangling: false },
        },
      },
    }),
  )
  assert.deepEqual(correctUnmanaged.diagnostics, [])
  assert.equal(opsOf(correctUnmanaged, "alpha")[0].action, "skip")
  assert.equal(skillOf(correctUnmanaged, "alpha").installed, true)
  assert.equal(skillOf(correctUnmanaged, "alpha").ready, true)

  const unknownTarget = resolveCapabilityProfile(
    baseFacts({
      profile: { version: 1, enabled: ["alpha"] },
      observed: { targets: { ".opencode/skills/alpha": { kind: "unknown", reason: "permission denied" } } },
    }),
  )
  assert.ok(hasCode(unknownTarget, "target-unknown"))
  assert.equal(skillOf(unknownTarget, "alpha").ready, false)
  assert.equal(opsOf(unknownTarget, "alpha")[0].action, "conflict")
  assert.equal(unknownTarget.readiness.blocking, true)
})

test("only managed targets can be replaced and replacement becomes idempotent", () => {
  const profile = { version: 1, enabled: ["alpha"] }
  const observed = {
    targets: {
      ".opencode/skills/alpha": { kind: "symlink", target: "../old", skillId: "beta", managed: true, dangling: false },
    },
  }
  const first = resolveCapabilityProfile(baseFacts({ profile, observed }))
  assert.deepEqual(first.diagnostics, [])
  assert.equal(opsOf(first, "alpha")[0].action, "replace-managed")
  assert.equal(first.plan.summary.replaceManaged, 1)
  assert.equal(skillOf(first, "alpha").ready, true)

  const nextObserved = applyCapabilityPlan(observed, first.plan)
  const second = resolveCapabilityProfile(baseFacts({ profile, observed: nextObserved }))
  assert.equal(second.plan.summary.replaceManaged, 0)
  assert.equal(second.plan.summary.createLink, 0)
  assert.equal(opsOf(second, "alpha")[0].action, "skip")
  assert.equal(skillOf(second, "alpha").installed, true)
})

test("shadows and precedence report cross-host duplicates and disabled copies honestly", () => {
  const profile = { version: 1, enabled: ["alpha"], hosts: ["opencode", "claude"] }
  const observed = {
    targets: {
      ".opencode/skills/alpha": { kind: "symlink", target: "../../skills/alpha", skillId: "alpha", managed: false, dangling: false },
      ".claude/skills/alpha": { kind: "symlink", target: "../../skills/alpha", skillId: "alpha", managed: false, dangling: false },
    },
  }
  const result = resolveCapabilityProfile(baseFacts({ profile, observed }))
  assert.deepEqual(result.diagnostics, [])
  assert.equal(result.shadows.length, 1)
  assert.equal(result.shadows[0].kind, "duplicate")
  assert.equal(result.shadows[0].host, "claude")
  assert.equal(result.shadows[0].precedenceHost, "opencode")
  assert.equal(result.shadows[0].shadowedBy, ".opencode/skills/alpha")
  assert.equal(result.shadows[0].path, ".claude/skills/alpha")
  assert.equal(result.plan.summary.createLink, 0)

  const disabledPresent = resolveCapabilityProfile(
    baseFacts({
      profile: { version: 1, disabled: ["alpha"] },
      observed: {
        targets: {
          ".opencode/skills/alpha": { kind: "symlink", target: "../../skills/alpha", skillId: "alpha", managed: false, dangling: false },
        },
      },
    }),
  )
  assert.ok(hasCode(disabledPresent, "disabled-still-discoverable"))
  assert.equal(skillOf(disabledPresent, "alpha").installed, true)
  assert.equal(skillOf(disabledPresent, "alpha").discoverable, true)
  assert.equal(skillOf(disabledPresent, "alpha").enabled, false)
  assert.ok(opsOf(disabledPresent, "alpha").every((op) => op.action === "skip"))
})

test("operation ordering, diagnostics and digest are deterministic across calls", () => {
  const profile = { version: 1, enabled: ["gamma", "alpha"], hosts: ["claude", "opencode"] }
  const a = resolveCapabilityProfile(baseFacts({ profile }))
  const b = resolveCapabilityProfile(baseFacts({ profile }))
  assert.deepEqual(a, b)
  assert.equal(a.digest, b.digest)
  assert.match(a.digest, /^sha256:[0-9a-f]{64}$/)
  assert.deepEqual(
    a.plan.operations.map((op) => `${op.host}:${op.skillId}`),
    ["opencode:alpha", "opencode:gamma", "claude:alpha", "claude:gamma"],
  )
  assert.deepEqual(
    a.diagnostics.map((d) => `${d.severity}:${d.code}:${d.subject ?? ""}`),
    [...a.diagnostics].map((d) => `${d.severity}:${d.code}:${d.subject ?? ""}`).sort(),
  )
})

// --- thin read-only entry point --------------------------------------------

test("capability-profile CLI prints deterministic JSON/text and exits 0/1/2 without writes", () => {
  const project = tempProject({ version: 1, extends: "python" })
  try {
    const before = snapshotTree(project)
    const json = runCli(["--project", project, "--json"])
    assert.equal(json.status, 0, json.stderr)
    const parsed = JSON.parse(json.stdout)
    assert.equal(parsed.version, 1)
    assert.ok(parsed.skills.some((s) => s.id === "python-luminary" && s.enabled && s.discoverable))
    assert.equal(parsed.readiness.blocking, false)
    assert.equal(parsed.plan.summary.createLink, 4)
    assert.deepEqual(snapshotTree(project), before, "read-only: project tree unchanged")
    assert.equal(existsSync(join(project, ".opencode")), false)

    const textA = runCli(["--project", project])
    const textB = runCli(["--project", project])
    assert.equal(textA.status, 0, textA.stderr)
    assert.equal(textA.stdout, textB.stdout, "text output is deterministic")
    assert.match(textA.stdout, /capability-profile \(read-only plan\)/)
    assert.match(textA.stdout, /create-link \.opencode\/skills\/python-luminary/)
    assert.match(textA.stdout, /digest: sha256:[0-9a-f]{64}/)

    const override = runCli(["--project", project, "--host", "opencode,claude", "--json"])
    assert.equal(override.status, 0, override.stderr)
    assert.deepEqual(JSON.parse(override.stdout).hosts.map((h) => h.host), ["opencode", "claude"])

    const unsupported = runCli(["--project", project, "--host", "codex", "--json"])
    assert.equal(unsupported.status, 1)
    assert.ok(JSON.parse(unsupported.stdout).diagnostics.some((d) => d.code === "host-unsupported"))

    const unknown = tempProject({ version: 1, enabled: ["ghost"] })
    try {
      const findings = runCli(["--project", unknown, "--json"])
      assert.equal(findings.status, 1)
      assert.ok(JSON.parse(findings.stdout).diagnostics.some((d) => d.code === "skill-unknown"))
      const text = runCli(["--project", unknown])
      assert.equal(text.status, 1)
      assert.match(text.stdout, /skill-unknown/)
    } finally {
      rmSync(unknown, { recursive: true, force: true })
    }

    const help = runCli(["--help"])
    assert.equal(help.status, 0)
    assert.match(help.stdout, /Usage: node scripts\/capability-profile\.mjs/)

    const badFlag = runCli(["--bogus"])
    assert.equal(badFlag.status, 2)
    const missingValue = runCli(["--profile"])
    assert.equal(missingValue.status, 2)
    const missingProfile = runCli(["--project", join(project, "missing")])
    assert.equal(missingProfile.status, 2)

    const malformed = mkdtempSync(join(tmpdir(), "peritia-profile-bad-"))
    try {
      writeFileSync(join(malformed, "bad.json"), "{", "utf8")
      const badJson = runCli(["--profile", join(malformed, "bad.json"), "--project", malformed])
      assert.equal(badJson.status, 2)
      assert.match(badJson.stderr, /capability-profile:/)
    } finally {
      rmSync(malformed, { recursive: true, force: true })
    }
  } finally {
    rmSync(project, { recursive: true, force: true })
  }
})

test("capability-profile CLI preserves observed unmanaged files and reports conflicts", () => {
  const project = tempProject({ version: 1, extends: "core" })
  try {
    mkdirSync(join(project, ".opencode", "skills", "find-blind-spots"), { recursive: true })
    writeFileSync(join(project, ".opencode", "skills", "find-blind-spots", "SKILL.md"), "user-owned content\n")
    writeFileSync(join(project, ".opencode", "skills", "review-code"), "user file\n")
    const before = snapshotTree(project)

    const result = runCli(["--project", project, "--json"])
    assert.equal(result.status, 1, "the occupied file is a blocking conflict")
    const parsed = JSON.parse(result.stdout)
    const preserved = parsed.skills.find((s) => s.id === "find-blind-spots")
    assert.equal(preserved.installed, true)
    assert.equal(preserved.discoverable, true)
    assert.ok(
      parsed.plan.operations.some((op) => op.skillId === "find-blind-spots" && op.action === "preserve"),
    )
    const conflict = parsed.plan.operations.find((op) => op.skillId === "review-code")
    assert.equal(conflict.action, "conflict")
    assert.ok(parsed.diagnostics.some((d) => d.code === "target-conflict"))
    assert.deepEqual(snapshotTree(project), before, "unmanaged files and directory are byte-identical")
  } finally {
    rmSync(project, { recursive: true, force: true })
  }
})

test("capability-profile CLI computes skill metadata from explicit skills/index arguments", () => {
  const base = mkdtempSync(join(tmpdir(), "peritia-profile-src-"))
  try {
    const project = join(base, "project")
    const skillsDir = join(base, "skills")
    mkdirSync(join(project, ".peritia"), { recursive: true })
    mkdirSync(join(skillsDir, "foo-skill"), { recursive: true })
    writeFileSync(join(skillsDir, "foo-skill", "SKILL.md"), "---\nname: foo-skill\ndescription: x\n---\n")
    writeFileSync(
      join(base, "skills.index.json"),
      JSON.stringify({ version: 1, scopes: { pipeline: { skills: ["foo-skill"] } } }),
    )
    writeFileSync(
      join(project, ".peritia", "profile.json"),
      JSON.stringify({ version: 1, enabled: ["foo-skill"], hosts: ["opencode"] }),
    )
    const before = snapshotTree(project)
    const args = [
      "--project", project,
      "--skills", skillsDir,
      "--skills-index", join(base, "skills.index.json"),
      "--json",
    ]
    const result = runCli(args)
    assert.equal(result.status, 0, result.stderr)
    const parsed = JSON.parse(result.stdout)
    const foo = parsed.skills.find((s) => s.id === "foo-skill")
    assert.equal(foo.enabled, true)
    assert.equal(foo.installed, false)
    assert.ok(parsed.plan.operations.some((op) => op.action === "create-link" && op.target === ".opencode/skills/foo-skill"))
    assert.deepEqual(snapshotTree(project), before)
    assert.equal(existsSync(join(project, ".opencode")), false)

    writeFileSync(
      join(project, ".peritia", "profile.json"),
      JSON.stringify({
        version: 1,
        enabled: ["foo-skill"],
        pins: { "foo-skill": "sha256:not-the-digest" },
        hosts: ["opencode"],
      }),
    )
    const mismatch = runCli(args)
    assert.equal(mismatch.status, 1)
    assert.ok(JSON.parse(mismatch.stdout).diagnostics.some((d) => d.code === "version-mismatch"))
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})
