import { test } from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

import { observe } from "./harness-state.mjs"
import {
  ARCHETYPES,
  PHASES,
  PRODUCER,
  READINESS_ACTIVITIES,
  READINESS_SCHEMA_VERSION,
  RISK_KEYS,
  RISK_OVERLAYS,
  RISK_STATES,
  assessReadiness,
  collectExistingPaths,
  normalizeProfile,
  renderReadinessReport,
} from "./bootstrap-readiness.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const FIXTURE_FILE = join(HERE, "fixtures", "readiness-baseline.json")
const fixtureDoc = JSON.parse(readFileSync(FIXTURE_FILE, "utf8"))
const byId = new Map(fixtureDoc.projects.map((project) => [project.id, project]))

function materialize(project, root = mkdtempSync(join(tmpdir(), "bootstrap-readiness-"))) {
  for (const [rel, content] of Object.entries(project.files)) {
    const path = join(root, rel)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, content)
  }
  return root
}

function observed(project) {
  const dir = materialize(project)
  try {
    return observe(dir)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

function treeDigest(root) {
  const rows = []
  const walk = (dir, prefix = "") => {
    for (const name of readdirSync(dir).sort()) {
      const rel = prefix ? `${prefix}/${name}` : name
      const path = join(dir, name)
      if (statSync(path).isDirectory()) {
        rows.push(`d ${rel}`)
        walk(path, rel)
      } else {
        rows.push(`f ${rel} ${createHash("sha256").update(readFileSync(path)).digest("hex")}`)
      }
    }
  }
  walk(root)
  return rows.join("\n")
}

function assertNoContent(value, where = "report") {
  if (!value || typeof value !== "object") return
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertNoContent(item, `${where}[${index}]`))
    return
  }
  for (const [key, child] of Object.entries(value)) {
    assert.notEqual(key, "content", `${where}.${key} must not carry inline content`)
    assert.notEqual(key, "apply", `${where}.${key} must not carry apply authority`)
    assertNoContent(child, `${where}.${key}`)
  }
}

function profileWith(risks, extra = {}) {
  return {
    schema_version: "1.0.0",
    phase: "H0",
    archetype: "research",
    risks,
    policy: [],
    ...extra,
  }
}

const ALL_ABSENT = { sensitive_data: "absent", destructive_operations: "absent", external_consumers: "absent" }

test("profile defaults and closed validation are fail-closed and do not mutate input", () => {
  assert.equal(READINESS_SCHEMA_VERSION, "1.0.0")
  assert.deepEqual(RISK_KEYS, ["sensitive_data", "destructive_operations", "external_consumers"])
  assert.deepEqual(RISK_STATES, ["present", "absent", "unknown"])
  assert.deepEqual(READINESS_ACTIVITIES, ["investigate_hypothesis", "implement_vertical_slice", "release_artifact"])
  assert.ok(ARCHETYPES.includes("research") && ARCHETYPES.includes("unknown"))
  assert.deepEqual(PHASES, ["H0", "H1", "H2", "H3", "H4", "unknown"])
  assert.deepEqual(PRODUCER, { name: "bootstrap-readiness", version: "1.0.0" })

  const defaults = normalizeProfile(undefined)
  assert.deepEqual(defaults, {
    schema_version: "1.0.0",
    phase: "unknown",
    archetype: "unknown",
    risks: { sensitive_data: "unknown", destructive_operations: "unknown", external_consumers: "unknown" },
    policy: [],
  })
  const partialInput = {
    schema_version: "1.0.0",
    phase: "H4",
    archetype: "agentic",
    risks: { sensitive_data: "present" },
    policy: ["linter", "hooks", "hooks", " ci "],
  }
  const snapshot = JSON.stringify(partialInput)
  const normalized = normalizeProfile(partialInput)
  assert.equal(JSON.stringify(partialInput), snapshot, "normalizeProfile must not mutate the profile")
  assert.deepEqual(normalized, {
    schema_version: "1.0.0",
    phase: "H4",
    archetype: "agentic",
    risks: { sensitive_data: "present", destructive_operations: "unknown", external_consumers: "unknown" },
    policy: ["ci", "hooks", "linter"],
  })

  for (const bad of [null, [], "x", 3]) {
    if (bad === null) continue
    assert.throws(() => normalizeProfile(bad), /profile must be an object/)
  }
  assert.throws(() => normalizeProfile({ schema_version: "2.0.0" }), /unsupported profile schema_version/)
  assert.throws(() => normalizeProfile({ phase: "H9" }), /unknown profile phase/)
  assert.throws(() => normalizeProfile({ archetype: "blockchain" }), /unknown profile archetype/)
  assert.throws(() => normalizeProfile({ risks: { sensitive_data: "maybe" } }), /risk sensitive_data must be one of/)
  assert.throws(() => normalizeProfile({ risks: { unknown_risk: "absent" } }), /unknown risk key/)
  assert.throws(() => normalizeProfile({ risks: [] }), /profile\.risks must be an object/)
  assert.throws(() => normalizeProfile({ policy: "hooks" }), /profile\.policy must be an array/)
  assert.throws(() => normalizeProfile({ policy: [""] }), /profile\.policy must be an array/)
})

test("four discriminating projects are frozen and all observations are readable Python", () => {
  assert.deepEqual(
    fixtureDoc.projects.map((project) => project.id),
    ["empty-research", "empty-durable", "mature-non-default-toolchain", "sensitive-prototype"],
  )
  for (const project of fixtureDoc.projects) {
    const observation = observed(project)
    assert.equal(observation.readable, true)
    assert.equal(observation.schema_version, "1.0.0")
    assert.equal(observation.stack, "python")
    const normalized = normalizeProfile(project.profile)
    assert.deepEqual(normalized, project.profile, `${project.id}: frozen profile is normalized`)
    assert.ok(READINESS_ACTIVITIES.includes(project.activity), `${project.id}: known activity`)
  }
  const mature = observed(byId.get("mature-non-default-toolchain"))
  assert.equal(mature.capabilities.find((item) => item.id === "formatter").providers[0].id, "black")
  assert.equal(mature.capabilities.find((item) => item.id === "test").providers[0].id, "pytest")
  assert.equal(mature.capabilities.find((item) => item.id === "linter").status, "absent")
  assert.equal(mature.capabilities.find((item) => item.id === "typecheck").status, "absent")
})

test("readiness for the four frozen projects matches the deterministic comparison", () => {
  const expected = {
    "empty-research": {
      status: "incomplete",
      summary: { required: 5, present: 0, gaps: 5, blocking_gaps: 5, recommended: 2, optional_gaps: 2, deferred: 6, not_applicable: 3, questions: 0, restrictions: 0, risks: { present: 0, absent: 3, unknown: 0 } },
    },
    "empty-durable": {
      status: "incomplete",
      summary: { required: 9, present: 0, gaps: 9, blocking_gaps: 9, recommended: 2, optional_gaps: 2, deferred: 2, not_applicable: 3, questions: 0, restrictions: 0, risks: { present: 0, absent: 3, unknown: 0 } },
    },
    "mature-non-default-toolchain": {
      status: "incomplete",
      summary: { required: 9, present: 3, gaps: 6, blocking_gaps: 6, recommended: 2, optional_gaps: 2, deferred: 2, not_applicable: 3, questions: 0, restrictions: 0, risks: { present: 0, absent: 3, unknown: 0 } },
    },
    "sensitive-prototype": {
      status: "blocked",
      summary: { required: 7, present: 5, gaps: 2, blocking_gaps: 2, recommended: 2, optional_gaps: 2, deferred: 6, not_applicable: 1, questions: 1, restrictions: 1, risks: { present: 1, absent: 1, unknown: 1 } },
    },
  }
  for (const project of fixtureDoc.projects) {
    const observation = observed(project)
    const report = assessReadiness(observation, project.profile, {
      activity: project.activity,
      existingPaths: Object.keys(project.files),
    })
    assert.equal(report.status, expected[project.id].status, project.id)
    assert.deepEqual(report.summary, expected[project.id].summary, project.id)
    assert.equal(report.authorization.execution, false)
    assert.equal(report.authorization.merge, false)
    assert.equal(report.verification, "unknown")
    assert.equal(report.enforcement, "unknown")
    assertNoContent(report)
  }
  const sensitive = assessReadiness(observed(byId.get("sensitive-prototype")), byId.get("sensitive-prototype").profile, {
    activity: "investigate_hypothesis",
    existingPaths: Object.keys(byId.get("sensitive-prototype").files),
  })
  assert.deepEqual(sensitive.gaps.map((gap) => `${gap.capability}:${gap.status}:${gap.blocking}`), [
    "sensitive-data-safeguard:absent:true",
    "destructive-operation-safeguard:unknown:true",
  ])
  assert.deepEqual(sensitive.questions.map((item) => item.risk), ["destructive_operations"])
  assert.deepEqual(sensitive.restrictions.map((item) => item.risk), ["destructive_operations"])
  assert.deepEqual(sensitive.requirement_set.not_applicable.map((item) => item.risk), ["external_consumers"])
})

test("tri-state risk overlays behave present/absent/unknown for all three keys and never treat unknown as absent", () => {
  const project = byId.get("sensitive-prototype")
  const observation = observed(project)
  const basePaths = Object.keys(project.files)
  for (const risk of RISK_KEYS) {
    const overlay = RISK_OVERLAYS[risk]
    const risks = { ...ALL_ABSENT, [risk]: "present" }
    const missed = assessReadiness(observation, profileWith(risks), { activity: "investigate_hypothesis", existingPaths: basePaths })
    assert.equal(missed.status, "blocked", `${risk}: present without safeguard blocks`)
    const requirement = missed.requirement_set.required.find((item) => item.capability === overlay.capability)
    assert.equal(requirement.source, `risk:${risk}`)
    assert.equal(requirement.status, "absent")
    assert.ok(missed.gaps.some((gap) => gap.requirement_id === overlay.requirement_id && gap.blocking))
    assert.equal(missed.questions.length, 0)

    const withSafeguard = assessReadiness(observation, profileWith(risks), {
      activity: "investigate_hypothesis",
      existingPaths: [...basePaths, overlay.providers[0]],
    })
    assert.equal(withSafeguard.status, "ready", `${risk}: present with observed safeguard can be ready`)
    const satisfied = withSafeguard.requirement_set.required.find((item) => item.capability === overlay.capability)
    assert.equal(satisfied.status, "present")
    assert.deepEqual(satisfied.evidence, [`path:${overlay.providers[0]}`])

    const absent = assessReadiness(observation, profileWith(ALL_ABSENT), { activity: "investigate_hypothesis", existingPaths: basePaths })
    assert.equal(absent.requirement_set.required.some((item) => item.capability === overlay.capability), false)
    assert.ok(absent.requirement_set.not_applicable.some((item) => item.risk === risk && item.state === "absent"))
    assert.equal(absent.status, "ready")
    assert.equal(absent.questions.length, 0)

    const unknownRisks = { ...ALL_ABSENT, [risk]: "unknown" }
    const unknown = assessReadiness(observation, profileWith(unknownRisks), { activity: "investigate_hypothesis", existingPaths: basePaths })
    assert.equal(unknown.status, "incomplete", `${risk}: unknown never ready`)
    const uncertain = unknown.requirement_set.required.find((item) => item.capability === overlay.capability)
    assert.equal(uncertain.status, "unknown")
    assert.equal(uncertain.uncertain, true)
    assert.ok(unknown.gaps.some((gap) => gap.requirement_id === overlay.requirement_id))
    assert.deepEqual(unknown.questions, [{ risk, question: overlay.question }])
    assert.deepEqual(unknown.restrictions, [{ risk, text: overlay.restriction }])

    const unknownWithProvider = assessReadiness(observation, profileWith(unknownRisks), {
      activity: "investigate_hypothesis",
      existingPaths: [...basePaths, overlay.providers[0]],
    })
    assert.equal(unknownWithProvider.status, "incomplete", `${risk}: unknown risk still asks its question even with a safeguard`)
    assert.equal(unknownWithProvider.questions.length, 1)
    assert.equal(unknownWithProvider.summary.gaps, 0)
  }
})

test("readiness precedence is blocked > incomplete > ready, with optional gaps non-blocking", () => {
  const project = byId.get("sensitive-prototype")
  const observation = observed(project)
  const existingPaths = Object.keys(project.files)

  const ready = assessReadiness(observation, profileWith(ALL_ABSENT), { activity: "investigate_hypothesis", existingPaths })
  assert.equal(ready.status, "ready")
  assert.equal(ready.summary.optional_gaps, 2)
  assert.equal(ready.optional_gaps.every((gap) => gap.blocking === false), true)
  assert.equal(ready.gaps.length, 0)
  assert.equal(ready.requirement_set.recommended.every((item) => item.blocking === false), true)
  assert.equal(ready.requirement_set.required.every((item) => item.mandatory === true), true)
  assert.equal(ready.requirement_set.deferred.length, 6)
  assert.equal(ready.requirement_set.not_applicable.length, 3)

  // Unknown risk with all required evidence present stays incomplete, never ready.
  const unknown = assessReadiness(observation, profileWith({ ...ALL_ABSENT, sensitive_data: "unknown" }), {
    activity: "investigate_hypothesis",
    existingPaths,
  })
  assert.equal(unknown.status, "incomplete")
  assert.equal(unknown.summary.gaps, 1)
  assert.equal(unknown.questions.length, 1)

  // A present risk with missing safeguard is blocked even alongside an unknown risk.
  const blocked = assessReadiness(
    observation,
    profileWith({ ...ALL_ABSENT, sensitive_data: "present", destructive_operations: "unknown" }),
    { activity: "investigate_hypothesis", existingPaths },
  )
  assert.equal(blocked.status, "blocked")
  assert.equal(blocked.gaps.some((gap) => gap.capability === "sensitive-data-safeguard" && gap.status === "absent"), true)
  assert.equal(blocked.questions.length, 1)

  // A required conflict is blocked even if everything else is present.
  const conflicted = {
    ...observation,
    capabilities: observation.capabilities.map((item) => (item.id === "test" ? { ...item, status: "conflict" } : item)),
  }
  const conflictReport = assessReadiness(conflicted, profileWith(ALL_ABSENT), {
    activity: "investigate_hypothesis",
    existingPaths,
  })
  assert.equal(conflictReport.status, "blocked")
  assert.ok(conflictReport.gaps.some((gap) => gap.capability === "test" && gap.status === "conflict"))

  // Partial evidence is a gap and never ready.
  const partial = {
    ...observation,
    capabilities: observation.capabilities.map((item) => (item.id === "test" ? { ...item, status: "partial" } : item)),
  }
  const partialReport = assessReadiness(partial, profileWith(ALL_ABSENT), {
    activity: "investigate_hypothesis",
    existingPaths,
  })
  assert.equal(partialReport.status, "incomplete")
  assert.ok(partialReport.gaps.some((gap) => gap.capability === "test" && gap.status === "partial"))
})

test("same project is ready to implement and not ready to release; phase/archetype stay independent", () => {
  const project = byId.get("sensitive-prototype")
  const observation = observed(project)
  const existingPaths = Object.keys(project.files)
  const profile = profileWith(ALL_ABSENT)
  const implement = assessReadiness(observation, profile, { activity: "implement_vertical_slice", existingPaths })
  const release = assessReadiness(observation, profile, { activity: "release_artifact", existingPaths })
  assert.equal(implement.status, "ready")
  assert.equal(release.status, "incomplete")
  assert.ok(release.gaps.some((gap) => gap.capability === "ci" && gap.status === "absent"))
  assert.equal(release.requirement_set.required.some((item) => item.id === "REQ-CI"), true)

  const early = assessReadiness(observation, profileWith({ ...ALL_ABSENT, sensitive_data: "present" }, { phase: "H0", archetype: "research" }), {
    activity: "implement_vertical_slice",
    existingPaths,
  })
  const late = assessReadiness(observation, profileWith({ ...ALL_ABSENT, sensitive_data: "present" }, { phase: "H4", archetype: "agentic" }), {
    activity: "release_artifact",
    existingPaths,
  })
  assert.equal(early.status, "blocked", "a risk overlay applies at H0")
  assert.equal(late.status, "blocked", "a risk overlay applies at H4 regardless of archetype")
  assert.equal(early.profile.phase, "H0")
  assert.equal(late.profile.archetype, "agentic")
})

test("existing binding policy is mandatory and providers are preserved in evidence", () => {
  const project = byId.get("sensitive-prototype")
  const observation = observed(project)
  const existingPaths = Object.keys(project.files)
  const report = assessReadiness(observation, profileWith(ALL_ABSENT, { policy: ["hooks", "linter"] }), {
    activity: "investigate_hypothesis",
    existingPaths,
  })
  assert.equal(report.status, "incomplete", "binding policy hooks is mandatory even though hooks is normally deferred/recommended")
  const policyRequirement = report.requirement_set.required.find((item) => item.id === "REQ-POLICY-HOOKS")
  assert.ok(policyRequirement)
  assert.equal(policyRequirement.source, "existing-policy")
  assert.equal(policyRequirement.status, "absent")
  const linterPolicy = report.requirement_set.required.find((item) => item.id === "REQ-POLICY-LINTER")
  assert.ok(linterPolicy)
  assert.equal(linterPolicy.source, "existing-policy")
  assert.equal(linterPolicy.status, "present")
  assert.equal(report.requirement_set.deferred.some((item) => item.capability === "linter"), false)
  assert.equal(report.optional_gaps.some((gap) => gap.capability === "hooks"), false)
  assert.ok(report.gaps.some((gap) => gap.capability === "hooks" && gap.source === "existing-policy"))

  const withHook = assessReadiness(observation, profileWith(ALL_ABSENT, { policy: ["hooks"] }), {
    activity: "investigate_hypothesis",
    existingPaths: [...existingPaths, "lefthook.yml"],
  })
  // hooks is not an observation capability in this fixture unless lefthook.yml is observed;
  // passing existingPaths alone does not fabricate observation status, so the policy remains unresolved.
  assert.equal(withHook.status, "incomplete")

  const mvProvider = {
    ...observation,
    capabilities: observation.capabilities.map((item) =>
      item.id === "formatter"
        ? { ...item, status: "present", providers: [{ id: "black", observed: true, configured: true, evidence: ["config:black"] }] }
        : item,
    ),
  }
  const preserved = assessReadiness(mvProvider, profileWith(ALL_ABSENT), {
    activity: "implement_vertical_slice",
    existingPaths: ["pyproject.toml", ".python-version", ".gitignore", "justfile", "README.md", "AGENTS.md", "docs_check.py"],
  })
  const formatter = preserved.requirement_set.required.find((item) => item.capability === "formatter")
  assert.equal(formatter.status, "present")
  assert.equal(formatter.provider, "black")
})

test("report rendering is deterministic and the module is pure, with invalid inputs failing closed", () => {
  const project = byId.get("sensitive-prototype")
  const dir = materialize(project)
  try {
    const observation = observe(dir)
    const before = treeDigest(dir)
    const profile = project.profile
    const reportA = assessReadiness(observation, profile, { activity: project.activity, existingPaths: Object.keys(project.files) })
    const reportB = assessReadiness(observation, profile, { activity: project.activity, existingPaths: Object.keys(project.files) })
    const again = assessReadiness(observation, profile, { activity: project.activity, existingPaths: Object.keys(project.files) })
    assert.deepEqual(reportA, reportB)
    assert.equal(JSON.stringify(reportA), JSON.stringify(again))
    assert.equal(renderReadinessReport(reportA), renderReadinessReport(reportB))
    assert.equal(renderReadinessReport(reportA), renderReadinessReport(again))
    const rendered = renderReadinessReport(reportA)
    assert.match(rendered, new RegExp(`^Readiness report v${READINESS_SCHEMA_VERSION} — ${project.activity}: blocked\\n`))
    assert.match(rendered, /Profile: phase=H0 archetype=research risks=sensitive_data=present,destructive_operations=unknown,external_consumers=absent/)
    assert.match(rendered, /Authorization: execution=false merge=false; verification=unknown enforcement=unknown/)
    assert.equal(treeDigest(dir), before)
    assert.deepEqual(collectExistingPaths(observation, undefined), collectExistingPaths(observation, []))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }

  const observation = observed(byId.get("sensitive-prototype"))
  const existingPaths = Object.keys(byId.get("sensitive-prototype").files)
  assert.throws(() => assessReadiness(null, undefined, { activity: "investigate_hypothesis" }), /schema_version 1\.0\.0/)
  assert.throws(() => assessReadiness({ ...observation, readable: false }, undefined, { activity: "investigate_hypothesis" }), /not readable/)
  assert.throws(() => assessReadiness({ ...observation, stack: "ts" }, undefined, { activity: "investigate_hypothesis" }), /unsupported stack/)
  assert.throws(() => assessReadiness(observation, undefined, { activity: "deploy" }), /unknown readiness activity/)
  assert.throws(() => assessReadiness(observation, { risks: { sensitive_data: "maybe" } }, { activity: "investigate_hypothesis" }), /risk sensitive_data must be one of/)
  for (const bad of ["/tmp/x.md", "../escape.md", "docs/../../escape.md"]) {
    assert.throws(
      () => assessReadiness(observation, undefined, { activity: "investigate_hypothesis", existingPaths: [bad] }),
      /stay inside scope/,
    )
  }
  assert.throws(() => assessReadiness(observation, undefined, { activity: "investigate_hypothesis", existingPaths: "x" }), /array of relative paths/)
  assert.throws(() => renderReadinessReport({}), /versioned readiness report/)
  const source = readFileSync(join(HERE, "bootstrap-readiness.mjs"), "utf8")
  assert.doesNotMatch(source, /writeFile|appendFile|rmSync|spawnSync|node:child_process|node:fs|node:http|node:https|fetch\(/)
})
