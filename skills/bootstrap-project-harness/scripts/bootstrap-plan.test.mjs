import { test } from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

import { observe, REQUIRED, OPTIONAL } from "./harness-state.mjs"
import {
  ACTIVITIES,
  ARTIFACT_TRIGGERS,
  KNOWLEDGE_ROLES,
  KNOWLEDGE_SCHEMA_VERSION,
  PLAN_SCHEMA_VERSION,
  PLANNER,
  planBootstrap,
  renderBootstrapPlan,
} from "./bootstrap-plan.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(HERE, "../../..")
const FIXTURE_FILE = join(HERE, "fixtures", "plan-baseline.json")
const fixtureDoc = JSON.parse(readFileSync(FIXTURE_FILE, "utf8"))
const byId = new Map(fixtureDoc.fixtures.map((fixture) => [fixture.id, fixture]))
const READINESS_FIXTURE_FILE = join(HERE, "fixtures", "readiness-baseline.json")
const readinessDoc = JSON.parse(readFileSync(READINESS_FIXTURE_FILE, "utf8"))
const readinessById = new Map(readinessDoc.projects.map((project) => [project.id, project]))

function materialize(fixture, root = mkdtempSync(join(tmpdir(), "bootstrap-plan-"))) {
  for (const [rel, content] of Object.entries(fixture.files)) {
    const path = join(root, rel)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, content)
  }
  return root
}

function observed(fixture) {
  const dir = materialize(fixture)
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

function assertNoContent(value, where = "plan") {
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

test("plan fixtures cover empty Python and existing non-default providers", () => {
  assert.deepEqual(fixtureDoc.fixtures.map((fixture) => fixture.id), [
    "python-empty",
    "python-existing-tools",
    "python-research-existing-docs",
    "python-existing-docs",
  ])
  const empty = observed(byId.get("python-empty"))
  assert.equal(empty.stack, "python")
  assert.equal(empty.capabilities.find((capability) => capability.id === "manifest").status, "partial")
  const existing = observed(byId.get("python-existing-tools"))
  assert.equal(existing.capabilities.find((capability) => capability.id === "formatter").providers[0].id, "black")
  assert.equal(existing.capabilities.find((capability) => capability.id === "test").providers[0].id, "pytest")
})

test("same empty Python stack yields materially different research and durable plans", () => {
  const observation = observed(byId.get("python-empty"))
  const research = planBootstrap(observation, { activity: "investigate_hypothesis" })
  const durable = planBootstrap(observation, { activity: "implement_vertical_slice" })
  assert.equal(research.schema_version, PLAN_SCHEMA_VERSION)
  assert.deepEqual(research.producer, PLANNER)
  assert.equal(research.scope, ".")
  assert.equal(research.stack, "python")
  assert.equal(research.input_observation_digest, durable.input_observation_digest)
  assert.match(research.input_observation_digest, /^sha256:[a-f0-9]{64}$/)

  assert.deepEqual(research.summary, { preserve: 1, add: 5, merge: 0, defer: 8, verify: 1, total: 15 })
  assert.deepEqual(durable.summary, { preserve: 1, add: 7, merge: 1, defer: 4, verify: 2, total: 15 })
  assert.deepEqual(
    research.requirements.map((requirement) => requirement.capability),
    ["manifest", "test", "verification-command", "secret-safety", "experiment-provenance"],
  )
  assert.deepEqual(
    durable.requirements.map((requirement) => requirement.capability),
    ["manifest", "test", "verification-command", "secret-safety", "product-purpose", "linter", "formatter", "typecheck", "docs-sensor"],
  )
  const researchDeferred = research.deferred.map((item) => item.capability)
  const durableDeferred = durable.deferred.map((item) => item.capability)
  for (const capability of ["linter", "formatter", "typecheck", "docs-sensor"]) {
    assert.ok(researchDeferred.includes(capability), `research should defer ${capability}`)
    assert.ok(!durableDeferred.includes(capability), `durable should not defer ${capability}`)
  }
  for (const capability of ["hooks", "ci", "full-product-docs", "architecture-docs"]) {
    assert.ok(researchDeferred.includes(capability), `research should defer ${capability}`)
    assert.ok(durableDeferred.includes(capability), `durable should defer ${capability}`)
  }

  const researchOps = Object.fromEntries(research.operations.map((operation) => [operation.id, operation]))
  const durableOps = Object.fromEntries(durable.operations.map((operation) => [operation.id, operation]))
  assert.ok(research.operations.some((operation) => operation.kind === "add" && operation.target === ".python-version" && operation.template === "skills/bootstrap-project-harness/templates/python/.python-version.template"))
  assert.ok(research.operations.some((operation) => operation.kind === "add" && operation.target === "test/test_experiment.py" && operation.template === null))
  assert.ok(research.operations.some((operation) => operation.kind === "add" && operation.target === "README.md" && operation.capability === "experiment-provenance"))
  assert.ok(!research.operations.some((operation) => operation.target === "AGENTS.md"))
  assert.ok(!research.operations.some((operation) => operation.kind === "merge"))

  const merge = durable.operations.find((operation) => operation.kind === "merge" && operation.target === "pyproject.toml")
  assert.ok(merge)
  assert.equal(merge.template, "skills/bootstrap-project-harness/templates/python/pyproject.toml.template")
  assert.deepEqual(merge.requirement_refs, ["REQ-LINTER", "REQ-FORMATTER", "REQ-TYPECHECK"])
  assert.ok(durable.operations.some((operation) => operation.kind === "add" && operation.capability === "docs-sensor" && operation.target === "docs_check.py" && operation.template === "skills/bootstrap-project-harness/templates/python/docs_check.py"))
  assert.ok(durable.operations.some((operation) => operation.kind === "add" && operation.capability === "product-purpose" && operation.target === "AGENTS.md" && operation.template === "skills/bootstrap-project-harness/templates/AGENTS.md.template"))
  assert.ok(durable.operations.some((operation) => operation.kind === "add" && operation.target === "tests/test_smoke.py" && operation.template === null))

  assert.deepEqual(research.verification.map((item) => item.command), ["just test"])
  assert.deepEqual(durable.verification.map((item) => item.command), ["just test", "just check"])

  for (const plan of [research, durable]) {
    assertNoContent(plan)
    assert.deepEqual(plan.summary, {
      preserve: plan.operations.filter((operation) => operation.kind === "preserve").length,
      add: plan.operations.filter((operation) => operation.kind === "add").length,
      merge: plan.operations.filter((operation) => operation.kind === "merge").length,
      defer: plan.operations.filter((operation) => operation.kind === "defer").length,
      verify: plan.operations.filter((operation) => operation.kind === "verify").length,
      total: plan.operations.length,
    })
    const ids = plan.operations.map((operation) => operation.id)
    assert.deepEqual(ids, ids.slice().sort())
    for (const [index, operation] of plan.operations.entries()) {
      assert.equal(operation.id, `OP-${String(index + 1).padStart(2, "0")}`)
      if (operation.template !== null) {
        assert.ok(existsSync(join(REPO, operation.template)), `template must exist: ${operation.template}`)
      }
      for (const ref of operation.requirement_refs) {
        assert.ok(plan.requirements.some((requirement) => requirement.id === ref), `unknown requirement ref ${ref}`)
      }
    }
    for (const requirement of plan.requirements) {
      for (const ref of requirement.operation_refs) assert.ok(operationExists(plan, ref), `unknown operation ${ref}`)
    }
    assert.deepEqual(
      plan.deferred,
      plan.operations
        .filter((operation) => operation.kind === "defer")
        .map((operation) => ({ operation_id: operation.id, capability: operation.capability, reason: operation.reason })),
    )
  }
  assert.equal(ACTIVITIES.length, 2)
  assert.ok(researchOps["OP-02"])
  assert.ok(durableOps["OP-05"])
})

function operationExists(plan, id) {
  return plan.operations.some((operation) => operation.id === id)
}

test("existing black and pytest providers are preserved without adding conflicting defaults", () => {
  const observation = observed(byId.get("python-existing-tools"))
  const durable = planBootstrap(observation, { activity: "implement_vertical_slice" })
  assert.deepEqual(durable.summary, { preserve: 3, add: 5, merge: 0, defer: 6, verify: 1, total: 15 })
  const preserves = durable.operations.filter((operation) => operation.kind === "preserve")
  assert.deepEqual(preserves.map((operation) => `${operation.capability}:${operation.provider}`), [
    "manifest:pyproject",
    "test:pytest",
    "formatter:black",
  ])
  assert.ok(preserves.every((operation) => operation.target === "pyproject.toml"))
  const deferred = durable.deferred.map((item) => item.capability)
  assert.ok(deferred.includes("linter"))
  assert.ok(deferred.includes("typecheck"))
  assert.ok(!durable.operations.some((operation) => ["add", "merge"].includes(operation.kind) && operation.target === "pyproject.toml"))
  assert.ok(!durable.operations.some((operation) => operation.template === "skills/bootstrap-project-harness/templates/python/pyproject.toml.template"))
  assert.deepEqual(durable.verification.map((item) => item.command), ["just test"])
})

test("plans and rendering are deterministic and pure: repeat/temp-root identical, no writes", () => {
  const fixture = byId.get("python-empty")
  const firstDir = materialize(fixture)
  const secondDir = materialize(fixture)
  try {
    const observationA = observe(firstDir)
    const observationB = observe(secondDir)
    const beforeA = treeDigest(firstDir)
    const beforeB = treeDigest(secondDir)
    for (const activity of ACTIVITIES) {
      const planA = planBootstrap(observationA, { activity })
      const planB = planBootstrap(observationB, { activity })
      const again = planBootstrap(observationA, { activity })
      assert.deepEqual(planA, planB)
      assert.deepEqual(planA, again)
      assert.equal(JSON.stringify(planA), JSON.stringify(again))
      assert.equal(renderBootstrapPlan(planA), renderBootstrapPlan(planB))
      assert.equal(renderBootstrapPlan(planA), renderBootstrapPlan(again))
      const rendered = renderBootstrapPlan(planA)
      assert.match(rendered, new RegExp(`^Bootstrap plan v${PLAN_SCHEMA_VERSION} — ${activity}\\n`))
      assert.match(rendered, /Scope: \. \(python\)/)
      assert.match(rendered, /Operations \(/)
      assert.match(rendered, /Deferred:/)
      assert.match(rendered, /Verification:/)
    }
    assert.equal(treeDigest(firstDir), beforeA)
    assert.equal(treeDigest(secondDir), beforeB)

    const source = readFileSync(join(HERE, "bootstrap-plan.mjs"), "utf8")
    assert.doesNotMatch(source, /writeFile|appendFile|rmSync|spawnSync|node:child_process|node:fs|node:http|node:https|fetch\(/)
  } finally {
    rmSync(firstDir, { recursive: true, force: true })
    rmSync(secondDir, { recursive: true, force: true })
  }
})

test("invalid activity, observation and stack fail closed; renderer rejects unversioned input", () => {
  const observation = observed(byId.get("python-empty"))
  assert.throws(() => planBootstrap(observation), /unknown activity/)
  assert.throws(() => planBootstrap(observation, { activity: "deploy" }), /unknown activity/)
  assert.throws(() => planBootstrap(null, { activity: "investigate_hypothesis" }), /schema_version 1\.0\.0/)
  assert.throws(() => planBootstrap({ ...observation, readable: false }, { activity: "investigate_hypothesis" }), /not readable/)
  assert.throws(() => planBootstrap({ ...observation, stack: "ts" }, { activity: "investigate_hypothesis" }), /unsupported stack/)
  assert.throws(() => planBootstrap({ ...observation, stack: null }, { activity: "investigate_hypothesis" }), /unsupported stack/)
  assert.throws(() => renderBootstrapPlan({}), /versioned plan/)
})

test("deterministic baseline comparison: full template set vs static minimal vs contextual plans", () => {
  const fullSet = new Set([...REQUIRED.python, ...OPTIONAL.python])
  const staticMinimal = {
    files: ["pyproject.toml", ".python-version", ".gitignore", "justfile", "tests/test_smoke.py"],
    capabilities: ["manifest", "test", "verification-command", "secret-safety"],
    adaptiveToIntent: false,
  }
  const observation = observed(byId.get("python-empty"))
  const research = planBootstrap(observation, { activity: "investigate_hypothesis" })
  const durable = planBootstrap(observation, { activity: "implement_vertical_slice" })
  const targets = (plan) => new Set(
    plan.operations.filter((operation) => ["preserve", "add", "merge"].includes(operation.kind)).map((operation) => operation.target),
  )
  assert.equal(fullSet.size, 29)
  assert.ok(fullSet.has("lefthook.yml"))
  assert.ok(fullSet.has("docs/product/vision.md"))
  assert.equal(staticMinimal.files.length, 5)
  assert.equal(staticMinimal.capabilities.length, 4)
  assert.equal(staticMinimal.adaptiveToIntent, false)
  assert.equal(targets(research).size, 6)
  assert.equal(targets(durable).size, 8)
  assert.equal(research.summary.defer, 8)
  assert.equal(durable.summary.defer, 4)
  assert.ok(targets(research).has("README.md"))
  assert.ok(!targets(research).has("AGENTS.md"))
  assert.ok(targets(durable).has("AGENTS.md"))
  assert.ok(targets(durable).has("docs_check.py"))
})


test("knowledge discovery preserves canonical and noncanonical owners and creates no docs tree or stubs", () => {
  const fixture = byId.get("python-existing-docs")
  const dir = materialize(fixture)
  try {
    const observation = observe(dir)
    const before = treeDigest(dir)
    const durable = planBootstrap(observation, {
      activity: "implement_vertical_slice",
      existingPaths: Object.keys(fixture.files),
    })
    assert.equal(treeDigest(dir), before)
    assert.equal(durable.knowledge.schema_version, KNOWLEDGE_SCHEMA_VERSION)
    assert.deepEqual(durable.knowledge.stubs_created, [])
    assert.deepEqual(
      durable.knowledge.artifacts.map((artifact) => artifact.role),
      KNOWLEDGE_ROLES,
    )
    const artifact = Object.fromEntries(durable.knowledge.artifacts.map((item) => [item.role, item]))
    for (const role of KNOWLEDGE_ROLES) {
      const trigger = ARTIFACT_TRIGGERS[role]
      assert.equal(artifact[role].trigger, trigger.trigger)
      assert.equal(typeof artifact[role].reason, "string")
      assert.ok(artifact[role].reason.length > 0)
      assert.equal(artifact[role].activity_required, trigger.required_for.includes("implement_vertical_slice"))
    }
    assert.deepEqual(artifact.readme, {
      ...artifact.readme,
      state: "preserve",
      path: "README.md",
      owner_path: "README.md",
      template: null,
    })
    assert.equal(artifact.agents.state, "preserve")
    assert.equal(artifact.agents.owner_path, "AGENTS.md")
    assert.equal(artifact.architecture.state, "preserve")
    assert.equal(artifact.architecture.owner_path, "ARCHITECTURE.md")
    assert.equal(artifact.decisions.state, "preserve")
    assert.equal(artifact.decisions.owner_path, "docs/adr")
    assert.equal(artifact.product.owner_path, "docs/product")
    assert.equal(artifact.backlog.owner_path, "docs/backlog")
    assert.equal(artifact.inbox.owner_path, "docs/inbox")
    assert.equal(artifact.specs.owner_path, "docs/specs")
    assert.equal(artifact.prompts.owner_path, "docs/prompts")
    assert.equal(artifact.experience.owner_path, "docs/experience")
    assert.equal(artifact.system.owner_path, "docs/system")
    assert.equal(artifact.config.state, "not_needed")
    assert.equal(artifact.config.owner_path, null)
    assert.ok(durable.knowledge.discovered.some((item) => item.role === "architecture" && item.path === "ARCHITECTURE.md"))
    assert.ok(durable.knowledge.discovered.some((item) => item.role === "decisions" && item.path === "docs/adr"))

    // Existing knowledge satisfies the doc requirements; no add/merge targets any doc path.
    assert.equal(durable.operations.filter((operation) => ["add", "merge"].includes(operation.kind)).length, 0)
    assert.ok(durable.operations.filter((operation) => operation.kind === "preserve").length > 0)
    for (const artifactItem of durable.knowledge.artifacts) {
      if (artifactItem.owner_path === null) continue
      assert.equal(artifactItem.state, "preserve")
    }
    assertNoContent(durable)
    const rendered = renderBootstrapPlan(durable)
    assert.match(rendered, /Knowledge:/)
    assert.match(rendered, /- preserve architecture ARCHITECTURE\.md —/)
    assert.match(rendered, /Stubs created: 0/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test("research and durable triggers differ on existing README and noncanonical decisions without inventing docs", () => {
  const fixture = byId.get("python-research-existing-docs")
  const observation = observed(fixture)
  const existingPaths = Object.keys(fixture.files)
  const research = planBootstrap(observation, { activity: "investigate_hypothesis", existingPaths })
  const durable = planBootstrap(observation, { activity: "implement_vertical_slice", existingPaths })
  const artifact = (plan) => Object.fromEntries(plan.knowledge.artifacts.map((item) => [item.role, item]))

  const researchKnowledge = artifact(research)
  assert.equal(researchKnowledge.readme.state, "preserve")
  assert.equal(researchKnowledge.readme.activity_required, true)
  assert.equal(researchKnowledge.agents.state, "not_needed")
  assert.equal(researchKnowledge.decisions.state, "preserve")
  assert.equal(researchKnowledge.decisions.owner_path, "docs/adr")
  for (const role of ["architecture", "product", "backlog", "inbox", "specs", "prompts", "experience", "system", "config"]) {
    assert.equal(researchKnowledge[role].state, "not_needed")
    assert.equal(researchKnowledge[role].owner_path, null)
  }
  assert.ok(!research.operations.some((operation) => ["add", "merge"].includes(operation.kind) && ["README.md", "AGENTS.md"].includes(operation.target)))
  assert.ok(!research.operations.some((operation) => /^docs\//.test(operation.target ?? "")))

  const durableKnowledge = artifact(durable)
  assert.equal(durableKnowledge.readme.state, "preserve")
  assert.equal(durableKnowledge.agents.state, "add")
  assert.equal(durableKnowledge.agents.path, "AGENTS.md")
  assert.equal(durableKnowledge.agents.template, "skills/bootstrap-project-harness/templates/AGENTS.md.template")
  assert.ok(durable.knowledge.artifacts.every((item) => item.template === null || existsSync(join(REPO, item.template))))
  assert.ok(durable.operations.some((operation) => operation.kind === "add" && operation.target === "AGENTS.md"))
  assert.ok(!durable.operations.some((operation) => operation.target === "docs/architecture.md" || operation.target === "docs/product/vision.md"))
})

test("observation-derived paths and explicit existingPaths merge deterministically; invalid paths fail closed", () => {
  const fixture = byId.get("python-existing-docs")
  const observation = observed(fixture)
  const fromObservation = planBootstrap(observation, { activity: "implement_vertical_slice" })
  const readme = fromObservation.knowledge.artifacts.find((item) => item.role === "readme")
  const agents = fromObservation.knowledge.artifacts.find((item) => item.role === "agents")
  assert.equal(readme.state, "preserve")
  assert.equal(agents.state, "preserve")
  assert.ok(fromObservation.knowledge.existing_paths.includes("README.md"))

  const explicitA = planBootstrap(observation, { activity: "implement_vertical_slice", existingPaths: ["docs/adr/0001-a.md", "./ARCHITECTURE.md"] })
  const explicitB = planBootstrap(observation, { activity: "implement_vertical_slice", existingPaths: ["./ARCHITECTURE.md", "docs/adr/0001-a.md"] })
  assert.deepEqual(explicitA, explicitB)
  assert.ok(explicitA.knowledge.discovered.some((item) => item.role === "architecture" && item.path === "ARCHITECTURE.md"))
  assert.ok(explicitA.knowledge.discovered.some((item) => item.role === "decisions" && item.path === "docs/adr"))

  for (const [input, expected] of [["docs/decisions/", "docs/decisions"], ["docs/adr/", "docs/adr"]]) {
    const directoryOwner = planBootstrap(observation, { activity: "implement_vertical_slice", existingPaths: [input] })
    const decisions = directoryOwner.knowledge.artifacts.find((item) => item.role === "decisions")
    assert.equal(decisions.state, "preserve")
    assert.equal(decisions.owner_path, expected)
    assert.equal(decisions.path, expected)
    assert.ok(directoryOwner.knowledge.discovered.some((item) => item.role === "decisions" && item.path === expected))
  }

  for (const bad of ["/tmp/x.md", "../escape.md", "docs/../../escape.md"]) {
    assert.throws(() => planBootstrap(observation, { activity: "implement_vertical_slice", existingPaths: [bad] }), /stay inside scope/)
  }
  assert.throws(() => planBootstrap(observation, { activity: "implement_vertical_slice", existingPaths: "README.md" }), /array of relative paths/)
  assert.throws(() => planBootstrap(observation, { activity: "implement_vertical_slice", existingPaths: [""] }), /relative strings/)
})


test("planner profile defaults to unknown risks with questions/restrictions and keeps B2/B3 summaries", () => {
  const observation = observed(byId.get("python-empty"))
  const research = planBootstrap(observation, { activity: "investigate_hypothesis" })
  assert.deepEqual(research.profile, {
    schema_version: "1.0.0",
    phase: "unknown",
    archetype: "unknown",
    risks: { sensitive_data: "unknown", destructive_operations: "unknown", external_consumers: "unknown" },
    policy: [],
  })
  assert.deepEqual(research.questions.map((item) => item.risk), ["sensitive_data", "destructive_operations", "external_consumers"])
  assert.deepEqual(research.restrictions.map((item) => item.risk), ["sensitive_data", "destructive_operations", "external_consumers"])
  assert.deepEqual(research.summary, { preserve: 1, add: 5, merge: 0, defer: 8, verify: 1, total: 15 })
  assert.equal(research.requirements.some((requirement) => requirement.capability.endsWith("-safeguard")), false)
  const rendered = renderBootstrapPlan(research)
  assert.match(rendered, /Profile: phase=unknown archetype=unknown risks=sensitive_data=unknown,destructive_operations=unknown,external_consumers=unknown policy=\(none\)/)
  assert.match(rendered, /Questions:\n- sensitive_data:/)
  assert.match(rendered, /Restrictions:\n- sensitive_data:/)

  const explicitAbsent = planBootstrap(observation, {
    activity: "investigate_hypothesis",
    profile: { phase: "H0", archetype: "research", risks: { sensitive_data: "absent", destructive_operations: "absent", external_consumers: "absent" } },
  })
  assert.equal(explicitAbsent.questions.length, 0)
  assert.equal(explicitAbsent.restrictions.length, 0)
  assert.deepEqual(explicitAbsent.summary, research.summary)
  assert.deepEqual(explicitAbsent.operations, research.operations)
})

test("present risk adds immediate safeguard operations for exploratory and durable plans and preserves existing providers", () => {
  const project = readinessById.get("sensitive-prototype")
  const observation = observed(project)
  const existingPaths = Object.keys(project.files)
  const research = planBootstrap(observation, { activity: "investigate_hypothesis", existingPaths, profile: project.profile })
  assert.deepEqual(research.summary, { preserve: 5, add: 1, merge: 0, defer: 8, verify: 1, total: 15 })
  const requirement = research.requirements.find((item) => item.id === "REQ-RISK-SENSITIVE-DATA")
  assert.ok(requirement)
  assert.equal(requirement.capability, "sensitive-data-safeguard")
  assert.equal(requirement.status, "absent")
  const add = research.operations.find((operation) => operation.capability === "sensitive-data-safeguard")
  assert.equal(add.kind, "add")
  assert.equal(add.target, "docs/sensitive-data.md")
  assert.equal(add.template, null)
  assert.equal(add.provider, null)
  assert.deepEqual(add.requirement_refs, ["REQ-RISK-SENSITIVE-DATA"])
  assert.deepEqual(requirement.operation_refs, [add.id])
  assert.ok(research.operations.indexOf(add) < research.operations.findIndex((operation) => operation.kind === "defer"))
  assert.deepEqual(research.questions.map((item) => item.risk), ["destructive_operations"])
  assert.deepEqual(research.restrictions.map((item) => item.risk), ["destructive_operations"])
  assert.equal(research.operations.some((operation) => operation.target === "docs/dry-run.md"), false)
  assert.equal(research.operations.some((operation) => operation.target === "docs/compatibility.md"), false)
  assertNoContent(research)
  assert.match(renderBootstrapPlan(research), /Profile: phase=H0 archetype=research risks=sensitive_data=present,destructive_operations=unknown,external_consumers=absent/)
  assert.match(renderBootstrapPlan(research), /Questions:\n- destructive_operations:/)

  const durable = planBootstrap(observation, { activity: "implement_vertical_slice", existingPaths, profile: project.profile })
  const durableSafeguard = durable.operations.find((operation) => operation.capability === "sensitive-data-safeguard")
  assert.ok(durableSafeguard)
  assert.equal(durableSafeguard.kind, "add")
  assert.equal(durableSafeguard.target, "docs/sensitive-data.md")

  const withProvider = planBootstrap(observation, {
    activity: "investigate_hypothesis",
    existingPaths: [...existingPaths, "SECURITY.md"],
    profile: project.profile,
  })
  const preserve = withProvider.operations.find((operation) => operation.capability === "sensitive-data-safeguard")
  assert.equal(preserve.kind, "preserve")
  assert.equal(preserve.target, "SECURITY.md")
  assert.equal(preserve.provider, "documented-policy")
  assert.deepEqual(preserve.evidence, ["path:SECURITY.md"])
  assert.equal(withProvider.requirements.find((item) => item.id === "REQ-RISK-SENSITIVE-DATA").status, "present")
  assert.equal(withProvider.operations.some((operation) => operation.target === "docs/sensitive-data.md"), false)
})

test("planner preserves profile policy and stays deterministic/pure with present risks", () => {
  const empty = observed(byId.get("python-empty"))
  const present = planBootstrap(empty, {
    activity: "investigate_hypothesis",
    profile: {
      phase: "H0",
      archetype: "research",
      risks: { sensitive_data: "present", destructive_operations: "absent", external_consumers: "absent" },
      policy: ["hooks", "test"],
    },
  })
  assert.deepEqual(present.profile.policy, ["hooks", "test"])
  assert.deepEqual(present.summary, { preserve: 1, add: 6, merge: 0, defer: 8, verify: 1, total: 16 })
  assert.ok(present.operations.some((operation) => operation.kind === "add" && operation.capability === "sensitive-data-safeguard" && operation.target === "docs/sensitive-data.md"))
  assertNoContent(present)

  const project = readinessById.get("sensitive-prototype")
  const firstDir = materialize(project)
  const secondDir = materialize(project)
  try {
    const beforeA = treeDigest(firstDir)
    const beforeB = treeDigest(secondDir)
    const planA = planBootstrap(observe(firstDir), {
      activity: "investigate_hypothesis",
      existingPaths: Object.keys(project.files),
      profile: project.profile,
    })
    const planB = planBootstrap(observe(secondDir), {
      activity: "investigate_hypothesis",
      existingPaths: Object.keys(project.files),
      profile: project.profile,
    })
    const again = planBootstrap(observe(firstDir), {
      activity: "investigate_hypothesis",
      existingPaths: Object.keys(project.files),
      profile: project.profile,
    })
    assert.deepEqual(planA, planB)
    assert.deepEqual(planA, again)
    assert.equal(JSON.stringify(planA), JSON.stringify(again))
    assert.equal(renderBootstrapPlan(planA), renderBootstrapPlan(planB))
    assert.equal(renderBootstrapPlan(planA), renderBootstrapPlan(again))
    assert.equal(treeDigest(firstDir), beforeA)
    assert.equal(treeDigest(secondDir), beforeB)
  } finally {
    rmSync(firstDir, { recursive: true, force: true })
    rmSync(secondDir, { recursive: true, force: true })
  }
})
