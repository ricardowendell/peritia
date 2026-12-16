// bootstrap-plan.mjs — pure plan-only bootstrap planner (SPEC-0132 / B2).
//
// Consumes a SPEC-0131 RepositoryObservation and returns a deterministic
// BootstrapChangePlan. It never writes, applies, executes scripts or uses the
// network. Template-backed operations name existing template fragments by path;
// operations without a shipped fragment stay manual and carry no inline content.

import { createHash } from "node:crypto"
import { DEFAULT } from "./harness-state.mjs"

export const PLAN_SCHEMA_VERSION = "1.0.0"
export const PLANNER = Object.freeze({ name: "bootstrap-planner", version: "1.0.0" })
export const ACTIVITIES = Object.freeze(["investigate_hypothesis", "implement_vertical_slice"])

const TEMPLATES = Object.freeze({
  pyproject: "skills/bootstrap-project-harness/templates/python/pyproject.toml.template",
  pythonVersion: "skills/bootstrap-project-harness/templates/python/.python-version.template",
  justfile: "skills/bootstrap-project-harness/templates/python/justfile.template",
  docsCheck: "skills/bootstrap-project-harness/templates/python/docs_check.py",
  gitignore: "skills/bootstrap-project-harness/templates/.gitignore.template",
  readme: "skills/bootstrap-project-harness/templates/README.template",
  agents: "skills/bootstrap-project-harness/templates/AGENTS.md.template",
})

const ACTIVITY_RULES = Object.freeze({
  investigate_hypothesis: {
    requirements: [
      { id: "REQ-MANIFEST", capability: "manifest", mandatory: true, reason: "project manifest with interpreter pin" },
      { id: "REQ-TEST", capability: "test", mandatory: true, reason: "at least one reproducible experiment or behavioral check" },
      { id: "REQ-VERIFY", capability: "verification-command", mandatory: true, reason: "one documented command to reproduce the experiment check" },
      { id: "REQ-SECRET-SAFETY", capability: "secret-safety", mandatory: true, reason: "keep secrets out of the repository with ignore metadata" },
      { id: "REQ-EXPERIMENT-PROVENANCE", capability: "experiment-provenance", mandatory: true, reason: "minimal experiment purpose and provenance notes" },
    ],
    deferred: [
      ["linter", "deferred for investigate_hypothesis; not needed for a reproducible experiment"],
      ["formatter", "deferred for investigate_hypothesis; not needed for a reproducible experiment"],
      ["typecheck", "deferred for investigate_hypothesis; not needed for a reproducible experiment"],
      ["docs-sensor", "deferred for investigate_hypothesis; full documentation harness is not required"],
      ["hooks", "deferred for investigate_hypothesis; local pre-commit sensors are not required"],
      ["ci", "deferred for investigate_hypothesis; shared CI is not required for exploration"],
      ["full-product-docs", "deferred for investigate_hypothesis; no full product suite is invented"],
      ["architecture-docs", "deferred for investigate_hypothesis; architecture rules wait for durable structure"],
    ],
    verification: [
      {
        command: "just test",
        purpose: "reproduce the experiment or behavioral check",
        requirement_refs: ["REQ-TEST", "REQ-VERIFY"],
      },
    ],
    testTarget: "test/test_experiment.py",
  },
  implement_vertical_slice: {
    requirements: [
      { id: "REQ-MANIFEST", capability: "manifest", mandatory: true, reason: "durable Python project manifest with interpreter pin" },
      { id: "REQ-TEST", capability: "test", mandatory: true, reason: "behavioral test for the durable vertical slice" },
      { id: "REQ-VERIFY", capability: "verification-command", mandatory: true, reason: "one documented command to verify the slice" },
      { id: "REQ-SECRET-SAFETY", capability: "secret-safety", mandatory: true, reason: "keep secrets out of the repository with ignore metadata" },
      { id: "REQ-PRODUCT-PURPOSE", capability: "product-purpose", mandatory: true, reason: "minimal product purpose and AGENTS routing" },
      { id: "REQ-LINTER", capability: "linter", mandatory: true, reason: "relevant linter configuration and provider" },
      { id: "REQ-FORMATTER", capability: "formatter", mandatory: true, reason: "relevant formatter configuration and provider" },
      { id: "REQ-TYPECHECK", capability: "typecheck", mandatory: true, reason: "relevant typecheck configuration and provider" },
      { id: "REQ-DOCS-SENSOR", capability: "docs-sensor", mandatory: true, reason: "documentation sensor for the durable verification command" },
    ],
    deferred: [
      ["hooks", "deferred for the first durable slice; wiring pre-commit hooks follows after the core checks"],
      ["ci", "deferred for the first durable slice; shared CI follows after the check command is trusted"],
      ["full-product-docs", "deferred for the first durable slice; only minimal purpose/routing is created"],
      ["architecture-docs", "deferred for the first durable slice; architecture rules wait for real structure"],
    ],
    verification: [
      {
        command: "just test",
        purpose: "run the behavioral test suite",
        requirement_refs: ["REQ-TEST", "REQ-VERIFY"],
      },
      {
        command: "just check",
        purpose: "run lint, format check, typecheck and the docs sensor",
        requirement_refs: ["REQ-LINTER", "REQ-FORMATTER", "REQ-TYPECHECK", "REQ-DOCS-SENSOR", "REQ-VERIFY"],
      },
    ],
    testTarget: "tests/test_smoke.py",
  },
})

function canonical(value) {
  if (value === null || value === undefined) return "null"
  if (typeof value !== "object") return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`
  return `{${Object.keys(value)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`)
    .join(",")}}`
}

function digestOf(value) {
  return `sha256:${createHash("sha256").update(canonical(value)).digest("hex")}`
}

function observedEvidence(observation, path) {
  for (const capability of observation.capabilities ?? []) {
    for (const provider of capability.providers ?? []) {
      for (const evidence of provider.evidence ?? []) {
        if (evidence === `path:${path}` || evidence === `file:${path}`) {
          return { capability: capability.id, provider: provider.id, evidence }
        }
      }
    }
  }
  return null
}

function capabilityOf(observation, id) {
  return (observation.capabilities ?? []).find((capability) => capability.id === id) ?? null
}

function requirementStatus(observation, capability) {
  if (capability === "verification-command") return observedEvidence(observation, "justfile") ? "present" : "absent"
  if (capability === "secret-safety") return observedEvidence(observation, ".gitignore") ? "present" : "absent"
  if (capability === "experiment-provenance") return observedEvidence(observation, "README.md") ? "present" : "absent"
  if (capability === "product-purpose") {
    const readme = observedEvidence(observation, "README.md")
    const agents = observedEvidence(observation, "AGENTS.md")
    if (readme && agents) return "present"
    if (readme || agents) return "partial"
    return "absent"
  }
  return capabilityOf(observation, capability)?.status ?? "absent"
}

function providerTarget(capability, provider) {
  const evidence = provider.evidence?.[0] ?? ""
  if (evidence.startsWith("file:")) return evidence.slice(5)
  if (evidence.startsWith("path:")) return evidence.slice(5)
  if (evidence.startsWith("config:") || evidence.startsWith("dependency:")) return "pyproject.toml"
  if (evidence.startsWith("script:")) return evidence.startsWith("script:package.json") ? "package.json" : "justfile"
  return capability
}

function preservesNonDefaultToolchain(observation) {
  if ((observation.unsupported ?? []).length > 0) return true
  for (const capability of observation.capabilities ?? []) {
    if (!["present", "partial"].includes(capability.status)) continue
    const expected = DEFAULT[observation.stack]?.[capability.id]
    if (!expected) continue
    if ((capability.providers ?? []).some((provider) => provider.observed && provider.id !== expected)) return true
  }
  return false
}

export function planBootstrap(observation, { activity } = {}) {
  if (!observation || typeof observation !== "object" || observation.schema_version !== "1.0.0") {
    throw new Error("planBootstrap requires a schema_version 1.0.0 RepositoryObservation")
  }
  if (observation.readable !== true) throw new Error("observation is not readable")
  if (observation.stack !== "python") {
    throw new Error(`unsupported stack for the B2 Python-first proof: ${JSON.stringify(observation.stack ?? null)}`)
  }
  const rule = ACTIVITY_RULES[activity]
  if (!rule) throw new Error(`unknown activity ${JSON.stringify(activity ?? null)}; expected ${ACTIVITIES.join(" or ")}`)

  const requirements = rule.requirements.map((requirement) => ({
    ...requirement,
    status: requirementStatus(observation, requirement.capability),
    operation_refs: [],
  }))
  const requirementByCapability = new Map(requirements.map((requirement) => [requirement.capability, requirement]))
  const requirementById = new Map(requirements.map((requirement) => [requirement.id, requirement]))
  const operations = []
  let sequence = 0

  function refsForCapabilities(capabilities) {
    return [...new Set(capabilities.map((capability) => requirementByCapability.get(capability)?.id).filter(Boolean))]
  }

  function emit(kind, options) {
    const id = `OP-${String(++sequence).padStart(2, "0")}`
    const requirementRefs = [
      ...new Set(
        options.requirement_refs ?? refsForCapabilities(options.capabilities ?? (options.capability ? [options.capability] : [])),
      ),
    ]
    const record = {
      id,
      kind,
      capability: options.capability ?? null,
      target: options.target ?? null,
      template: options.template ?? null,
      provider: options.provider ?? null,
      evidence: options.evidence ?? null,
      requirement_refs: requirementRefs,
      reason: options.reason,
    }
    operations.push(record)
    for (const ref of requirementRefs) requirementById.get(ref)?.operation_refs.push(id)
    return record
  }

  function addRefsToOperation(operation, capabilityList) {
    const refs = refsForCapabilities(capabilityList)
    for (const ref of refs) {
      if (!operation.requirement_refs.includes(ref)) operation.requirement_refs.push(ref)
      requirementById.get(ref)?.operation_refs.push(operation.id)
    }
    operation.requirement_refs.sort()
  }

  function preserveCapability(capabilityId, reason) {
    const capability = capabilityOf(observation, capabilityId)
    const providers = (capability?.providers ?? []).filter((provider) => provider.observed)
    for (const provider of providers) {
      emit("preserve", {
        capability: capabilityId,
        target: providerTarget(capabilityId, provider),
        provider: provider.id,
        evidence: provider.evidence,
        reason,
      })
    }
    if (providers.length === 0) {
      const found = observedEvidence(observation, capabilityId)
      emit("preserve", {
        capability: capabilityId,
        target: found ? capabilityId : capabilityId,
        provider: found?.provider ?? null,
        evidence: found ? [found.evidence] : null,
        reason,
      })
    }
  }

  const toolchainPreserved = preservesNonDefaultToolchain(observation)
  const missingMergeCapabilities = []

  // Manifest requirement: preserve existing files, add missing pin/template.
  const manifestCapability = capabilityOf(observation, "manifest")
  const manifestStatus = requirementStatus(observation, "manifest")
  if (manifestStatus === "conflict") {
    emit("defer", {
      capability: "manifest",
      reason: "conflicting manifest providers must be resolved before planning; existing files stay untouched",
    })
  } else if (manifestStatus === "present") {
    preserveCapability("manifest", "preserve existing project manifest and interpreter pin")
  } else {
    const provider = (manifestCapability?.providers ?? []).find((candidate) => candidate.observed)
    if (provider) {
      emit("preserve", {
        capability: "manifest",
        target: providerTarget("manifest", provider),
        provider: provider.id,
        evidence: provider.evidence,
        reason: "preserve existing project manifest; do not replace project metadata",
      })
      emit("add", {
        capability: "manifest",
        target: ".python-version",
        template: TEMPLATES.pythonVersion,
        reason: "add missing interpreter pin from the Python template",
      })
    } else {
      emit("add", {
        capability: "manifest",
        target: "pyproject.toml",
        template: TEMPLATES.pyproject,
        reason: "add Python project manifest from the template",
      })
      emit("add", {
        capability: "manifest",
        target: ".python-version",
        template: TEMPLATES.pythonVersion,
        reason: "add Python interpreter pin from the template",
      })
    }
  }

  // Required Python tool capabilities and test/docs requirements.
  for (const requirement of requirements) {
    const capability = requirement.capability
    if (!["linter", "formatter", "typecheck", "test", "docs-sensor"].includes(capability)) continue
    if (requirement.status === "conflict") {
      emit("defer", {
        capability,
        reason: `conflicting ${capability} providers must be resolved before planning; existing files stay untouched`,
      })
      continue
    }
    if (requirement.status === "present") {
      preserveCapability(capability, `preserve existing ${capability} provider and configuration`)
      continue
    }
    if (toolchainPreserved && ["linter", "formatter", "typecheck", "test"].includes(capability)) {
      emit("defer", {
        capability,
        reason: `existing or non-default toolchain preserved; do not add a conflicting default ${capability} provider without a project decision`,
      })
      continue
    }
    if (capability === "test") {
      emit("add", {
        capability: "test",
        target: rule.testTarget,
        template: null,
        reason: "author a first reproducible experiment or behavioral test (a manual plan item; no inline content)",
      })
    } else if (capability === "docs-sensor") {
      emit("add", {
        capability: "docs-sensor",
        target: "docs_check.py",
        template: TEMPLATES.docsCheck,
        reason: "add the Python documentation sensor from the template",
      })
    } else {
      missingMergeCapabilities.push(capability)
    }
  }

  if (missingMergeCapabilities.length > 0) {
    const existing = operations.find(
      (operation) =>
        ["add", "merge"].includes(operation.kind) &&
        operation.target === "pyproject.toml" &&
        operation.template === TEMPLATES.pyproject,
    )
    if (existing) {
      addRefsToOperation(existing, missingMergeCapabilities)
    } else {
      emit("merge", {
        capability: null,
        target: "pyproject.toml",
        template: TEMPLATES.pyproject,
        requirement_refs: refsForCapabilities(missingMergeCapabilities),
        reason: `merge required Python tool configuration (${[...missingMergeCapabilities].sort().join(", ")}) from the template`,
      })
    }
  }

  // Path-backed requirements.
  const pathRequirements = [
    ["verification-command", "justfile", TEMPLATES.justfile, "documented verification command"],
    ["secret-safety", ".gitignore", TEMPLATES.gitignore, "repository ignore/secret safety metadata"],
    ["experiment-provenance", "README.md", TEMPLATES.readme, "minimal experiment provenance notes"],
  ]
  for (const [capability, target, template, label] of pathRequirements) {
    if (!requirementByCapability.has(capability)) continue
    const found = observedEvidence(observation, target)
    if (found) {
      emit("preserve", {
        capability,
        target,
        provider: found.provider,
        evidence: [found.evidence],
        reason: `preserve existing ${label}`,
      })
    } else {
      emit("add", {
        capability,
        target,
        template,
        reason: `add ${label} from the template`,
      })
    }
  }

  if (requirementByCapability.has("product-purpose")) {
    for (const [target, template, label] of [
      ["README.md", TEMPLATES.readme, "minimal product purpose"],
      ["AGENTS.md", TEMPLATES.agents, "AGENTS routing"],
    ]) {
      const found = observedEvidence(observation, target)
      if (found) {
        emit("preserve", {
          capability: "product-purpose",
          target,
          provider: found.provider,
          evidence: [found.evidence],
          reason: `preserve existing ${label}`,
        })
      } else {
        emit("add", {
          capability: "product-purpose",
          target,
          template,
          reason: `add ${label} from the template`,
        })
      }
    }
  }

  for (const [capability, reason] of rule.deferred) {
    emit("defer", { capability, reason })
  }

  for (const verification of rule.verification) {
    const handled = (requirementId) => {
      const requirement = requirementById.get(requirementId)
      if (!requirement) return false
      return operations.some(
        (operation) =>
          ["preserve", "add", "merge"].includes(operation.kind) &&
          requirement.operation_refs.includes(operation.id),
      )
    }
    if (!verification.requirement_refs.every(handled)) continue
    emit("verify", {
      capability: "verification-command",
      target: verification.command,
      requirement_refs: verification.requirement_refs,
      reason: verification.purpose,
    })
  }

  const deferred = operations
    .filter((operation) => operation.kind === "defer")
    .map((operation) => ({ operation_id: operation.id, capability: operation.capability, reason: operation.reason }))
  const verification = operations
    .filter((operation) => operation.kind === "verify")
    .map((operation) => ({
      operation_id: operation.id,
      command: operation.target,
      requirement_refs: operation.requirement_refs,
      purpose: operation.reason,
    }))
  const summary = { preserve: 0, add: 0, merge: 0, defer: 0, verify: 0, total: operations.length }
  for (const operation of operations) summary[operation.kind]++

  return {
    schema_version: PLAN_SCHEMA_VERSION,
    producer: { ...PLANNER },
    activity,
    scope: observation.scope,
    stack: observation.stack,
    input_observation_digest: digestOf(observation),
    requirements,
    operations,
    deferred,
    verification,
    summary,
  }
}

export function renderBootstrapPlan(plan) {
  if (!plan || plan.schema_version !== PLAN_SCHEMA_VERSION) throw new Error("renderBootstrapPlan requires a versioned plan")
  const lines = [
    `Bootstrap plan v${plan.schema_version} — ${plan.activity}`,
    `Scope: ${plan.scope} (${plan.stack})`,
    `Observation: ${plan.input_observation_digest}`,
    `Operations (${plan.operations.length}):`,
  ]
  for (const operation of plan.operations) {
    const target = operation.target ?? "(none)"
    const template = operation.template ? ` template=${operation.template}` : ""
    const provider = operation.provider ? ` provider=${operation.provider}` : ""
    const refs = operation.requirement_refs.length ? ` refs=${operation.requirement_refs.join(",")}` : ""
    lines.push(`- ${operation.id} ${operation.kind} ${target}${template}${provider}${refs} — ${operation.reason}`)
  }
  lines.push("Deferred:")
  if (plan.deferred.length === 0) lines.push("- none")
  for (const item of plan.deferred) lines.push(`- ${item.capability} (${item.operation_id}) — ${item.reason}`)
  lines.push("Verification:")
  for (const item of plan.verification) {
    lines.push(`- ${item.command} refs=${item.requirement_refs.join(",")} — ${item.purpose}`)
  }
  return `${lines.join("\n")}\n`
}
