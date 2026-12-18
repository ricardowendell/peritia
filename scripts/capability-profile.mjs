#!/usr/bin/env node
// capability-profile.mjs — thin read-only entry point for the pure Capability
// profile resolver (SPEC-0164; shared observation model SPEC-0176).
//
// Reads `.peritia/profile.json`, observes project-local native host roots and
// indexed skill metadata (sharing the activation observation/managed-ownership
// model with the apply adapter, read-only), calls the pure resolver in
// src/capabilities/profiles/resolver.ts and prints a deterministic plan.
// Read-only: no writes, apply, installer, shell, model, network, global root
// mutation or dynamic dependency; authorized apply/rollback lives in the
// separate activation scripts.

import { resolveCapabilityProfile } from "../src/capabilities/profiles/resolver.ts"
import { readActivationObservation } from "./lib/activation-io.mjs"

const USAGE = `Usage: node scripts/capability-profile.mjs [options]

Resolve a Capability profile (.peritia/profile.json v1) into a deterministic,
read-only plan. Reads prior .peritia/activation receipt/backup state read-only
to mark matching managed targets, sharing the activation apply observation
model so plan digests match authorized apply/replace flows. Never writes,
applies, installs, removes, runs a shell, calls a model or network, or mutates
global roots.

Options:
  --profile <path>       profile JSON (default <project>/.peritia/profile.json)
  --project <dir>        project root for observed native host roots (default cwd)
  --skills <dir>         skills directory (default <repo>/skills)
  --skills-index <path>  skills.index.json (default <repo>/skills.index.json)
  --host <list>          comma-separated host override (opencode,copilot,claude)
  --json                 deterministic JSON output
  --help, -h             show this help and exit 0

Exit codes:
  0  resolved, no blocking findings
  1  findings or conflicts
  2  usage, read or JSON parse error
`

class UsageError extends Error {}

function parseArgs(argv) {
  const options = {
    profile: null,
    project: null,
    skills: null,
    skillsIndex: null,
    hosts: null,
    json: false,
    help: false,
  }
  const takeValue = (index, flag) => {
    const value = argv[index + 1]
    if (value === undefined || value.startsWith("--")) {
      throw new UsageError(`${flag} requires a value`)
    }
    return value
  }
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === "--help" || arg === "-h") {
      options.help = true
    } else if (arg === "--json") {
      options.json = true
    } else if (arg === "--profile") {
      options.profile = takeValue(i, arg)
      i += 1
    } else if (arg === "--project") {
      options.project = takeValue(i, arg)
      i += 1
    } else if (arg === "--skills") {
      options.skills = takeValue(i, arg)
      i += 1
    } else if (arg === "--skills-index") {
      options.skillsIndex = takeValue(i, arg)
      i += 1
    } else if (arg === "--host") {
      const raw = takeValue(i, arg)
      const hosts = raw.split(",").map((host) => host.trim()).filter(Boolean)
      if (hosts.length === 0) throw new UsageError("--host requires at least one host name")
      options.hosts = hosts
      i += 1
    } else if (arg.startsWith("-")) {
      throw new UsageError(`unknown option ${arg}`)
    } else {
      throw new UsageError(`unexpected argument ${arg}`)
    }
  }
  return options
}

function formatText(result) {
  const lines = []
  lines.push("capability-profile (read-only plan)")
  if (result.profile === null) {
    lines.push("profile: invalid")
  } else {
    const name = result.profile.name ?? "none"
    lines.push(`profile: ${name} (composed: ${result.profile.composed.join(" -> ") || "none"})`)
  }
  if (result.hosts.length === 0) {
    lines.push("hosts: (none)")
  } else {
    lines.push(
      `hosts: ${result.hosts
        .map((host) =>
          host.supported ? `${host.host}(${host.root})` : `${host.host}(unsupported)`,
        )
        .join(", ")}`,
    )
  }
  lines.push(`skills (${result.skills.length}):`)
  if (result.skills.length === 0) lines.push("  (none)")
  for (const skill of result.skills) {
    const gates = skill.requiredGates.length ? ` gates=${skill.requiredGates.join(",")}` : ""
    lines.push(
      `  ${skill.id}: installed=${skill.installed ? "yes" : "no"} enabled=${skill.enabled ? "yes" : "no"} discoverable=${
        skill.discoverable ? "yes" : "no"
      } ready=${skill.ready ? "yes" : "no"} required=${skill.required ? "yes" : "no"} visibility=${
        skill.visibility
      } pin=${skill.pin.status}${gates}`,
    )
  }
  lines.push(`required (${result.required.length}):`)
  if (result.required.length === 0) lines.push("  (none)")
  for (const entry of result.required) {
    lines.push(
      `  ${entry.skill} gate=${entry.gate ?? "none"} status=${entry.status} enforced=${
        entry.enforced ? "yes" : "no"
      } visibility=${entry.visibility} reason=${entry.reason}`,
    )
  }
  const summary = result.plan.summary
  lines.push(
    `plan (create=${summary.createLink} replace-managed=${summary.replaceManaged} skip=${summary.skip} preserve=${summary.preserve} conflict=${summary.conflict}):`,
  )
  if (result.plan.operations.length === 0) lines.push("  (none)")
  for (const operation of result.plan.operations) {
    lines.push(
      `  ${operation.action} ${operation.target} <- ${operation.source ?? "none"} [${operation.host}] (${
        operation.reason
      })`,
    )
  }
  lines.push(`shadows (${result.shadows.length}):`)
  if (result.shadows.length === 0) lines.push("  (none)")
  for (const shadow of result.shadows) {
    lines.push(
      `  ${shadow.kind} ${shadow.skillId} ${shadow.path} precedence=${shadow.precedenceHost ?? "none"} shadowedBy=${
        shadow.shadowedBy ?? "none"
      } (${shadow.reason})`,
    )
  }
  lines.push(`diagnostics (${result.diagnostics.length}):`)
  if (result.diagnostics.length === 0) lines.push("  (none)")
  for (const diagnostic of result.diagnostics) {
    lines.push(`  ${diagnostic.severity} ${diagnostic.code} ${diagnostic.subject ?? "-"}: ${diagnostic.message}`)
  }
  lines.push(
    `readiness: ready=${result.readiness.ready ? "yes" : "no"} blocking=${
      result.readiness.blocking ? "yes" : "no"
    } required-satisfied=${result.readiness.requiredSatisfied ? "yes" : "no"}`,
  )
  lines.push(`digest: ${result.digest}`)
  return `${lines.join("\n")}\n`
}

function run(options) {
  const observation = readActivationObservation(options)
  if (observation.priorState.unsafe) {
    throw new Error(`state path unsafe: ${observation.priorState.unsafe}`)
  }
  const result = resolveCapabilityProfile({
    ...observation.facts,
    hosts: options.hosts,
  })

  if (options.json) process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
  else process.stdout.write(formatText(result))
  return result.readiness.blocking ? 1 : 0
}

function main(argv) {
  try {
    const options = parseArgs(argv)
    if (options.help) {
      process.stdout.write(USAGE)
      return 0
    }
    return run(options)
  } catch (error) {
    if (error instanceof UsageError) {
      process.stderr.write(`capability-profile: ${error.message}\n\n${USAGE}`)
      return 2
    }
    process.stderr.write(`capability-profile: ${error?.message ?? error}\n`)
    return 2
  }
}

process.exitCode = main(process.argv.slice(2))
