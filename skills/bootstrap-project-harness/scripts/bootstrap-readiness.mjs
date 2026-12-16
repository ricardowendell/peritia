// bootstrap-readiness.mjs — pure scoped ProjectProfile, risk overlays and
// fail-closed readiness report (SPEC-0134 / B4).
//
// Consumes a SPEC-0131 RepositoryObservation plus a scoped ProjectProfile and
// returns a RequirementSet/Gap/ReadinessReport. It never writes, executes
// scripts, installs or opens the network. Configured or observed facts are not
// verification or enforcement, and readiness is never execution or merge
// authorization.

export const READINESS_SCHEMA_VERSION = "1.0.0"
export const PROFILE_SCHEMA_VERSION = "1.0.0"
export const PRODUCER = Object.freeze({ name: "bootstrap-readiness", version: "1.0.0" })

export const RISK_KEYS = Object.freeze(["sensitive_data", "destructive_operations", "external_consumers"])
export const RISK_STATES = Object.freeze(["present", "absent", "unknown"])
export const READINESS_ACTIVITIES = Object.freeze([
  "investigate_hypothesis",
  "implement_vertical_slice",
  "release_artifact",
])
export const ARCHETYPES = Object.freeze([
  "research",
  "cli",
  "library",
  "service",
  "web",
  "data",
  "infrastructure",
  "agentic",
  "mixed",
  "unknown",
])
export const PHASES = Object.freeze(["H0", "H1", "H2", "H3", "H4", "unknown"])

export const RISK_OVERLAYS = Object.freeze({
  sensitive_data: {
    capability: "sensitive-data-safeguard",
    requirement_id: "REQ-RISK-SENSITIVE-DATA",
    label: "sensitive-data safeguard",
    reason:
      "sensitive data requires a documented safe-fixture, redaction, restricted-access and secret-check policy at any phase",
    question: "Does this scope handle sensitive or personal data that needs redaction, restricted access or safe fixtures?",
    restriction:
      "treat sensitive data as present until answered: keep data out of fixtures, redact outputs and require secret checks before any data access",
    providers: ["SECURITY.md", "PRIVACY.md", "docs/security.md", "docs/privacy.md", "docs/sensitive-data.md"],
    target: "docs/sensitive-data.md",
    plan_reason: "add documented sensitive-data safeguard policy (safe fixtures, redaction, restricted access) before handling sensitive data",
  },
  destructive_operations: {
    capability: "destructive-operation-safeguard",
    requirement_id: "REQ-RISK-DESTRUCTIVE-OPS",
    label: "destructive-operation safeguard",
    reason:
      "destructive operations require dry-run or preview, scoped authorization, isolated test fixtures and a recovery path at any phase",
    question: "Does this scope perform destructive operations such as deleting, overwriting or moving data that need dry-run and recovery safeguards?",
    restriction:
      "treat destructive operations as present until answered: use dry-run previews, isolated test fixtures and scoped authorization before changing data",
    providers: ["docs/dry-run.md", "docs/operations.md", "docs/recovery.md"],
    target: "docs/dry-run.md",
    plan_reason: "add documented destructive-operation safeguard (dry-run preview, scoped authorization, isolated fixture, recovery path)",
  },
  external_consumers: {
    capability: "external-consumer-safeguard",
    requirement_id: "REQ-RISK-EXTERNAL-CONSUMERS",
    label: "external-consumer safeguard",
    reason:
      "external consumers require compatibility checks, a version policy and public contract tests when releasing",
    question: "Who consumes this artifact externally and which compatibility or version policy applies?",
    restriction:
      "treat external consumers as present until answered: preserve public contracts, record version policy and run compatibility checks before release",
    providers: ["docs/compatibility.md", "docs/versioning.md", "CHANGELOG.md"],
    target: "docs/compatibility.md",
    plan_reason: "add documented external-consumer safeguard (compatibility policy, version policy, public contract checks)",
  },
})

const BASE_REQUIREMENTS = Object.freeze([
  { id: "REQ-MANIFEST", capability: "manifest", reason: "project manifest and interpreter pin" },
  { id: "REQ-TEST", capability: "test", reason: "reproducible experiment or behavioral test" },
  { id: "REQ-VERIFY", capability: "verification-command", reason: "one documented command to reproduce or verify the activity" },
  { id: "REQ-SECRET-SAFETY", capability: "secret-safety", reason: "keep secrets out of the repository with ignore metadata" },
])

const ACTIVITY_RULES = Object.freeze({
  investigate_hypothesis: {
    requirements: [
      { id: "REQ-EXPERIMENT-PROVENANCE", capability: "experiment-provenance", reason: "minimal experiment purpose and provenance notes" },
    ],
    recommended: [
      { capability: "hooks", reason: "recommended for shared development; not required for a reproducible experiment" },
      { capability: "ci", reason: "recommended for shared integration; not required for exploration" },
    ],
    deferred: [
      ["linter", "deferred for investigate_hypothesis; not needed for a reproducible experiment"],
      ["formatter", "deferred for investigate_hypothesis; not needed for a reproducible experiment"],
      ["typecheck", "deferred for investigate_hypothesis; not needed for a reproducible experiment"],
      ["docs-sensor", "deferred for investigate_hypothesis; full documentation harness is not required"],
      ["full-product-docs", "deferred for investigate_hypothesis; no full product suite is invented"],
      ["architecture-docs", "deferred for investigate_hypothesis; architecture rules wait for durable structure"],
    ],
  },
  implement_vertical_slice: {
    requirements: [
      { id: "REQ-PRODUCT-PURPOSE", capability: "product-purpose", reason: "minimal product purpose and AGENTS routing" },
      { id: "REQ-LINTER", capability: "linter", reason: "relevant linter configuration and provider" },
      { id: "REQ-FORMATTER", capability: "formatter", reason: "relevant formatter configuration and provider" },
      { id: "REQ-TYPECHECK", capability: "typecheck", reason: "relevant typecheck configuration and provider" },
      { id: "REQ-DOCS-SENSOR", capability: "docs-sensor", reason: "documentation sensor for the durable verification command" },
    ],
    recommended: [
      { capability: "hooks", reason: "recommended once shared development starts; not required for the first durable slice" },
      { capability: "ci", reason: "recommended once integration is shared; not required for the first durable slice" },
    ],
    deferred: [
      ["full-product-docs", "deferred for the first durable slice; only minimal purpose/routing is created"],
      ["architecture-docs", "deferred for the first durable slice; architecture rules wait for real structure"],
    ],
  },
  release_artifact: {
    requirements: [
      { id: "REQ-PRODUCT-PURPOSE", capability: "product-purpose", reason: "minimal product purpose and AGENTS routing" },
      { id: "REQ-LINTER", capability: "linter", reason: "relevant linter configuration and provider" },
      { id: "REQ-FORMATTER", capability: "formatter", reason: "relevant formatter configuration and provider" },
      { id: "REQ-TYPECHECK", capability: "typecheck", reason: "relevant typecheck configuration and provider" },
      { id: "REQ-DOCS-SENSOR", capability: "docs-sensor", reason: "documentation sensor for the durable verification command" },
      { id: "REQ-CI", capability: "ci", reason: "trusted shared CI for release checks" },
    ],
    recommended: [
      { capability: "hooks", reason: "recommended for shared development; not required for release readiness" },
    ],
    deferred: [
      ["full-product-docs", "deferred until a release-facing product knowledge suite is justified"],
      ["architecture-docs", "deferred until durable architecture rules are accepted"],
    ],
  },
})

function normalizePathValue(value) {
  if (typeof value !== "string") throw new Error("existingPaths entries must be relative strings")
  const original = value.trim()
  if (!original) throw new Error("existingPaths entries must be relative strings")
  if (/^([/\\]|[A-Za-z]:)/.test(original)) throw new Error(`existing path must stay inside scope: ${JSON.stringify(value)}`)
  const cleaned = original.replace(/\\/g, "/").replace(/^\.\//, "").replace(/\/+$/, "")
  if (!cleaned || cleaned.split("/").includes("..")) {
    throw new Error(`existing path must stay inside scope: ${JSON.stringify(value)}`)
  }
  return cleaned
}

export function collectExistingPaths(observation, existingPaths) {
  const inputs = new Set()
  if (existingPaths !== undefined) {
    if (!Array.isArray(existingPaths)) throw new Error("existingPaths must be an array of relative paths")
    for (const item of existingPaths) inputs.add(normalizePathValue(item))
  }
  for (const capability of observation?.capabilities ?? []) {
    for (const provider of capability.providers ?? []) {
      for (const evidence of provider.evidence ?? []) {
        if (typeof evidence !== "string") continue
        if (evidence.startsWith("path:") || evidence.startsWith("file:")) {
          try {
            inputs.add(normalizePathValue(evidence.slice(evidence.indexOf(":") + 1)))
          } catch {
            // Ignore unrelated malformed evidence tokens; observation shapes are validated by B1.
          }
        }
      }
    }
  }
  return [...inputs].sort()
}

export function normalizeProfile(profile) {
  let input = profile
  if (input === undefined || input === null) input = {}
  if (typeof input !== "object" || Array.isArray(input)) throw new Error("profile must be an object when provided")
  if (input.schema_version !== undefined && input.schema_version !== PROFILE_SCHEMA_VERSION) {
    throw new Error(`unsupported profile schema_version ${JSON.stringify(input.schema_version)}`)
  }
  const phase = input.phase ?? "unknown"
  if (!PHASES.includes(phase)) throw new Error(`unknown profile phase ${JSON.stringify(phase)}`)
  const archetype = input.archetype ?? "unknown"
  if (!ARCHETYPES.includes(archetype)) throw new Error(`unknown profile archetype ${JSON.stringify(archetype)}`)
  const riskInput = input.risks ?? {}
  if (typeof riskInput !== "object" || Array.isArray(riskInput)) throw new Error("profile.risks must be an object")
  for (const key of Object.keys(riskInput)) {
    if (!RISK_KEYS.includes(key)) throw new Error(`unknown risk key ${JSON.stringify(key)}`)
  }
  const risks = {}
  for (const key of RISK_KEYS) {
    const value = Object.hasOwn(riskInput, key) ? riskInput[key] : "unknown"
    if (!RISK_STATES.includes(value)) {
      throw new Error(`risk ${key} must be one of ${RISK_STATES.join(", ")}`)
    }
    risks[key] = value
  }
  const policyInput = input.policy ?? []
  if (!Array.isArray(policyInput) || policyInput.some((item) => typeof item !== "string" || !item.trim())) {
    throw new Error("profile.policy must be an array of non-empty capability strings")
  }
  const policy = [...new Set(policyInput.map((item) => item.trim()))].sort()
  return { schema_version: PROFILE_SCHEMA_VERSION, phase, archetype, risks, policy }
}

function assertObservation(observation) {
  if (!observation || typeof observation !== "object" || observation.schema_version !== "1.0.0") {
    throw new Error("readiness requires a schema_version 1.0.0 RepositoryObservation")
  }
  if (observation.readable !== true) throw new Error("observation is not readable")
  if (observation.stack !== "python") {
    throw new Error(`unsupported stack for the B4 Python-first proof: ${JSON.stringify(observation.stack ?? null)}`)
  }
}

function pathFinding(existing, candidates) {
  const lowered = new Map(existing.map((path) => [path.toLowerCase(), path]))
  for (const candidate of candidates) {
    const found = lowered.get(candidate.toLowerCase())
    if (found) return found
  }
  return null
}

function capabilityStatus(observation, capability) {
  const found = (observation.capabilities ?? []).find((item) => item.id === capability)
  if (!found) return { status: "unknown", provider: null, evidence: [] }
  const status = ["present", "partial", "absent", "conflict"].includes(found.status) ? found.status : "unknown"
  const providers = found.providers ?? []
  const evidence = [...new Set(providers.flatMap((provider) => provider.evidence ?? []))].sort()
  return { status, provider: providers[0]?.id ?? null, evidence }
}

function evaluateCapability(capability, observation, existing) {
  if (capability === "verification-command") {
    const found = pathFinding(existing, ["justfile"])
    return found
      ? { status: "present", provider: "justfile", evidence: [`path:${found}`] }
      : { status: "absent", provider: null, evidence: [] }
  }
  if (capability === "secret-safety") {
    const found = pathFinding(existing, [".gitignore"])
    return found
      ? { status: "present", provider: ".gitignore", evidence: [`path:${found}`] }
      : { status: "absent", provider: null, evidence: [] }
  }
  if (capability === "experiment-provenance") {
    const found = pathFinding(existing, ["README.md"])
    return found
      ? { status: "present", provider: "README.md", evidence: [`path:${found}`] }
      : { status: "absent", provider: null, evidence: [] }
  }
  if (capability === "product-purpose") {
    const readme = pathFinding(existing, ["README.md"])
    const agents = pathFinding(existing, ["AGENTS.md"])
    const evidence = [readme ? `path:${readme}` : null, agents ? `path:${agents}` : null].filter(Boolean)
    if (readme && agents) return { status: "present", provider: "README.md+AGENTS.md", evidence }
    if (readme || agents) return { status: "partial", provider: readme ? "README.md" : "AGENTS.md", evidence }
    return { status: "absent", provider: null, evidence: [] }
  }
  return capabilityStatus(observation, capability)
}

function requirementSlug(capability) {
  return capability.toUpperCase().replace(/[^A-Z0-9]+/g, "-").replace(/^-+|-+$/g, "")
}

function makeRiskRequirement(risk, riskState, existing) {
  const overlay = RISK_OVERLAYS[risk]
  const found = pathFinding(existing, overlay.providers)
  const status = found ? "present" : riskState === "unknown" ? "unknown" : "absent"
  return {
    id: overlay.requirement_id,
    capability: overlay.capability,
    mandatory: true,
    source: `risk:${risk}`,
    status,
    reason: overlay.reason,
    provider: found ? "documented-policy" : null,
    evidence: found ? [`path:${found}`] : [],
    uncertain: riskState === "unknown" || status === "unknown",
  }
}

export function assessReadiness(observation, profile, { activity, existingPaths } = {}) {
  assertObservation(observation)
  if (!READINESS_ACTIVITIES.includes(activity)) {
    throw new Error(`unknown readiness activity ${JSON.stringify(activity ?? null)}; expected ${READINESS_ACTIVITIES.join(", ")}`)
  }
  const normalizedProfile = normalizeProfile(profile)
  const existing = collectExistingPaths(observation, existingPaths)
  const rule = ACTIVITY_RULES[activity]

  const required = []
  for (const spec of BASE_REQUIREMENTS) {
    const evaluated = evaluateCapability(spec.capability, observation, existing)
    required.push({
      id: spec.id,
      capability: spec.capability,
      mandatory: true,
      source: "base",
      status: evaluated.status,
      reason: spec.reason,
      provider: evaluated.provider,
      evidence: evaluated.evidence,
      uncertain: evaluated.status === "unknown",
    })
  }
  for (const spec of rule.requirements) {
    const evaluated = evaluateCapability(spec.capability, observation, existing)
    const source = ["experiment-provenance", "product-purpose", "linter", "formatter", "typecheck", "docs-sensor", "ci"].includes(
      spec.capability,
    )
      ? "activity"
      : "base"
    required.push({
      id: spec.id,
      capability: spec.capability,
      mandatory: true,
      source,
      status: evaluated.status,
      reason: spec.reason,
      provider: evaluated.provider,
      evidence: evaluated.evidence,
      uncertain: evaluated.status === "unknown",
    })
  }
  for (const risk of RISK_KEYS) {
    const state = normalizedProfile.risks[risk]
    if (state === "absent") continue
    required.push(makeRiskRequirement(risk, state, existing))
  }
  const requiredCapabilities = new Set(required.map((item) => item.capability))
  for (const capability of normalizedProfile.policy) {
    if (requiredCapabilities.has(capability)) continue
    const evaluated = evaluateCapability(capability, observation, existing)
    required.push({
      id: `REQ-POLICY-${requirementSlug(capability)}`,
      capability,
      mandatory: true,
      source: "existing-policy",
      status: evaluated.status,
      reason: "existing binding project policy must be preserved",
      provider: evaluated.provider,
      evidence: evaluated.evidence,
      uncertain: evaluated.status === "unknown",
    })
    requiredCapabilities.add(capability)
  }

  const recommended = rule.recommended
    .filter((item) => !requiredCapabilities.has(item.capability))
    .map((item) => {
      const evaluated = evaluateCapability(item.capability, observation, existing)
      return {
        id: `REC-${requirementSlug(item.capability)}`,
        capability: item.capability,
        mandatory: false,
        source: "recommended",
        status: evaluated.status,
        reason: item.reason,
        provider: evaluated.provider,
        evidence: evaluated.evidence,
        blocking: false,
      }
    })
  const deferred = rule.deferred
    .filter(([capability]) => !requiredCapabilities.has(capability))
    .map(([capability, reason]) => ({ capability, reason }))
  const notApplicable = RISK_KEYS.filter((risk) => normalizedProfile.risks[risk] === "absent").map((risk) => ({
    risk,
    state: "absent",
    overlay: RISK_OVERLAYS[risk].capability,
    reason: `${risk} declared absent; risk overlay requirements are not applied`,
  }))

  const gaps = required
    .filter((item) => item.status !== "present")
    .map((item) => ({
      requirement_id: item.id,
      capability: item.capability,
      source: item.source,
      status: item.status,
      reason: item.reason,
      blocking: true,
    }))
  const optionalGaps = recommended
    .filter((item) => item.status !== "present")
    .map((item) => ({
      requirement_id: item.id,
      capability: item.capability,
      status: item.status,
      reason: item.reason,
      blocking: false,
    }))
  const questions = RISK_KEYS.filter((risk) => normalizedProfile.risks[risk] === "unknown").map((risk) => ({
    risk,
    question: RISK_OVERLAYS[risk].question,
  }))
  const restrictions = RISK_KEYS.filter((risk) => normalizedProfile.risks[risk] === "unknown").map((risk) => ({
    risk,
    text: RISK_OVERLAYS[risk].restriction,
  }))

  const missingPresentRisk = required.some(
    (item) =>
      item.source.startsWith("risk:") &&
      normalizedProfile.risks[item.source.slice("risk:".length)] === "present" &&
      item.status !== "present",
  )
  const hasConflict = required.some((item) => item.status === "conflict")
  const hasUnsatisfied = required.some((item) => item.status !== "present")
  let status = "ready"
  if (missingPresentRisk || hasConflict) status = "blocked"
  else if (hasUnsatisfied || questions.length > 0) status = "incomplete"

  const riskCounts = { present: 0, absent: 0, unknown: 0 }
  for (const risk of RISK_KEYS) riskCounts[normalizedProfile.risks[risk]]++
  const summary = {
    required: required.length,
    present: required.filter((item) => item.status === "present").length,
    gaps: gaps.length,
    blocking_gaps: gaps.filter((gap) => gap.blocking).length,
    recommended: recommended.length,
    optional_gaps: optionalGaps.length,
    deferred: deferred.length,
    not_applicable: notApplicable.length,
    questions: questions.length,
    restrictions: restrictions.length,
    risks: riskCounts,
  }

  return {
    schema_version: READINESS_SCHEMA_VERSION,
    producer: { ...PRODUCER },
    activity,
    scope: observation.scope,
    profile: normalizedProfile,
    requirement_set: {
      schema_version: READINESS_SCHEMA_VERSION,
      activity,
      profile: normalizedProfile,
      required,
      recommended,
      deferred,
      not_applicable: notApplicable,
    },
    status,
    gaps,
    optional_gaps: optionalGaps,
    questions,
    restrictions,
    verification: "unknown",
    enforcement: "unknown",
    authorization: { execution: false, merge: false },
    summary,
  }
}

export function renderReadinessReport(report) {
  if (!report || report.schema_version !== READINESS_SCHEMA_VERSION || !report.requirement_set) {
    throw new Error("renderReadinessReport requires a versioned readiness report")
  }
  const profile = report.profile
  const lines = [
    `Readiness report v${report.schema_version} — ${report.activity}: ${report.status}`,
    `Scope: ${report.scope}`,
    `Profile: phase=${profile.phase} archetype=${profile.archetype} risks=${RISK_KEYS.map((key) => `${key}=${profile.risks[key]}`).join(",")} policy=${profile.policy.join(",") || "(none)"}`,
    "Required:",
  ]
  for (const item of report.requirement_set.required) {
    lines.push(
      `- ${item.id} ${item.capability} source=${item.source} status=${item.status}${item.uncertain ? " uncertain" : ""} — ${item.reason}`,
    )
  }
  lines.push("Recommended:")
  for (const item of report.requirement_set.recommended) {
    lines.push(`- ${item.id} ${item.capability} status=${item.status} blocking=false — ${item.reason}`)
  }
  lines.push("Deferred:")
  if (report.requirement_set.deferred.length === 0) lines.push("- none")
  for (const item of report.requirement_set.deferred) lines.push(`- ${item.capability} — ${item.reason}`)
  lines.push("Not applicable:")
  if (report.requirement_set.not_applicable.length === 0) lines.push("- none")
  for (const item of report.requirement_set.not_applicable) lines.push(`- ${item.risk} — ${item.reason}`)
  lines.push("Gaps:")
  if (report.gaps.length === 0) lines.push("- none")
  for (const gap of report.gaps) {
    lines.push(`- ${gap.requirement_id} ${gap.capability} source=${gap.source} status=${gap.status} blocking=true — ${gap.reason}`)
  }
  lines.push("Optional gaps:")
  if (report.optional_gaps.length === 0) lines.push("- none")
  for (const gap of report.optional_gaps) {
    lines.push(`- ${gap.requirement_id} ${gap.capability} status=${gap.status} blocking=false — ${gap.reason}`)
  }
  lines.push("Questions:")
  if (report.questions.length === 0) lines.push("- none")
  for (const item of report.questions) lines.push(`- ${item.risk}: ${item.question}`)
  lines.push("Restrictions:")
  if (report.restrictions.length === 0) lines.push("- none")
  for (const item of report.restrictions) lines.push(`- ${item.risk}: ${item.text}`)
  lines.push(
    `Authorization: execution=${report.authorization.execution} merge=${report.authorization.merge}; verification=${report.verification} enforcement=${report.enforcement}`,
  )
  return `${lines.join("\n")}\n`
}
