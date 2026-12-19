#!/usr/bin/env node
// check-review-gate.mjs — read-only CLI over SPEC-0126 evaluateReviewGate and
// the SPEC-0173 explicit enforced review boundary.

import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import {
  evaluateEnforcedReviewBoundary,
  evaluateReviewGate,
  isValidReviewTimestamp,
} from "./lib/review-gate.mjs"
import {
  collectReviewPacket,
  diffFiles,
  normalizeCheckDescriptors,
  parseSpec,
  resolveCommit,
  reviewPolicyDigest,
  reviewedSubjectDigest,
  workingTreeDigest,
} from "./lib/review-collector.mjs"
import { createReceiptHandover } from "./lib/evidence-contract.mjs"
import { parseStoredPacketReference } from "../src/capabilities/evidence/store.ts"

const USAGE = `Usage: node scripts/check-review-gate.mjs (--input <fixture.json> | --packet <file> --findings <file> --verdict <file>)
  [--stored-packet <run-id>/<artifact-ref> [--store-project <dir>]]
  [--trusted-producer <name@version>]... [--authorized-exception <file>]...
  [--now <iso>] [--json]
       node scripts/check-review-gate.mjs --enforce --packet <file> --findings <file> --verdict <file>
  --repo <dir> --base <rev> --head <rev> --spec <repo-relative-path> --checks <descriptor-json>
  [--trusted-producer <name@version>]... [--authorized-exception <file>]...
  [--required-check <id>]... [--now <iso>] [--json]
       node scripts/check-review-gate.mjs --enforce --stored-packet <run-id>/<artifact-ref>
  [--store-project <dir>] --findings <file> --verdict <file>
  --repo <dir> --base <rev> --head <rev> --spec <repo-relative-path> --checks <descriptor-json>
  [--trusted-producer <name@version>]... [--authorized-exception <file>]...
  [--required-check <id>]... [--now <iso>] [--json]

Assessment (default) reads a ReviewPacket, ReviewFindings and ReviewVerdict and
prints the pure fail-closed ReviewGateDecision. Exit 0 for any valid assessment
result, 2 for usage, read, JSON or argument errors; --input is assessment-only.

--stored-packet is the explicit opt-in that resolves one exact stored packet
reference (<run-id>/<artifact-ref>) through the shared project-local store
adapter instead of --packet: in assessment mode --store-project <dir> is
required; in --enforce mode it defaults to the --repo project root and must
match when both are supplied. The stored manifest/packet/receipt artifacts are
validated for version, exact/canonical digest, integrity, lineage and path
containment; missing/corrupt/conflicting/unsupported data fails deterministically
with exit 2. There is no implicit lookup, glob, guess or fallback, no write and
no trust uplift: caller-supplied authority, trusted producers, exceptions,
required checks and now keep exactly the same semantics as a direct file.

--enforce freshly observes current facts locally through the protected
caller-controlled adapter/handover using caller-supplied check descriptors,
then computes the enforced ReviewGateDecision. Exit 0 only for allow, 1 for
deny/incomplete/requires_approval, 2 for invalid invocation/read/observation
error. Embedded --input/gateOptions are never enforcement authority. Never
writes repository state, merges, pushes, calls a model or opens a network.
`

function parseArgs(argv) {
  const options = {
    enforce: false,
    trustedProducers: [],
    authorizedExceptions: [],
    requiredChecks: [],
    json: false,
    input: null,
    packet: null,
    storedPacket: null,
    storeProject: null,
    findings: null,
    verdict: null,
    now: null,
    repo: null,
    base: null,
    head: null,
    spec: null,
    checks: null,
  }
  const single = new Set([
    "--input",
    "--packet",
    "--stored-packet",
    "--store-project",
    "--findings",
    "--verdict",
    "--now",
    "--repo",
    "--base",
    "--head",
    "--spec",
    "--checks",
  ])
  const known = new Set([
    "--enforce",
    "--trusted-producer",
    "--authorized-exception",
    "--required-check",
    ...single,
  ])
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === "--help" || arg === "-h") return { help: true }
    if (arg === "--json") {
      options.json = true
      continue
    }
    if (arg === "--enforce") {
      options.enforce = true
      continue
    }
    if (!arg.startsWith("--")) throw new Error(`unexpected argument: ${arg}`)
    if (!known.has(arg)) throw new Error(`unknown argument: ${arg}`)
    const value = argv[++i]
    if (!value || value.startsWith("--")) throw new Error(`${arg} requires a value`)
    if (arg === "--trusted-producer") options.trustedProducers.push(value)
    else if (arg === "--authorized-exception") options.authorizedExceptions.push(value)
    else if (arg === "--required-check") options.requiredChecks.push(value)
    else {
      const key =
        arg === "--stored-packet"
          ? "storedPacket"
          : arg === "--store-project"
            ? "storeProject"
            : arg.slice(2)
      if (options[key] !== null) throw new Error(`${arg} specified more than once`)
      options[key] = value
    }
  }
  const enforceOnly = [
    ["--repo", options.repo],
    ["--base", options.base],
    ["--head", options.head],
    ["--spec", options.spec],
    ["--checks", options.checks],
    ["--required-check", options.requiredChecks.length > 0 ? options.requiredChecks[0] : null],
  ]
    .filter(([, value]) => value !== null)
    .map(([flag]) => flag)
  if (!options.enforce && enforceOnly.length > 0) {
    throw new Error(`${enforceOnly[0]} requires --enforce`)
  }
  if (options.now !== null && !isValidReviewTimestamp(options.now)) {
    throw new Error("--now must be a valid ISO timestamp")
  }
  if (options.storedPacket !== null && options.packet !== null) {
    throw new Error("use either --packet or --stored-packet")
  }
  if (options.storeProject !== null && options.storedPacket === null) {
    throw new Error("--store-project requires --stored-packet")
  }
  if (options.storedPacket !== null) {
    const parsed = parseStoredPacketReference(options.storedPacket)
    if (!parsed.ok) throw new Error(`--stored-packet: ${parsed.detail}`)
  }
  if (options.storedPacket !== null && !options.enforce && options.storeProject === null) {
    throw new Error("--stored-packet in assessment mode requires --store-project <dir>")
  }
  if (options.enforce) {
    if (options.input !== null) {
      throw new Error("--input is assessment-only and cannot be used with --enforce")
    }
    if (!((options.packet || options.storedPacket) && options.findings && options.verdict)) {
      throw new Error("--enforce requires --packet or --stored-packet, --findings and --verdict")
    }
    if (!(options.repo && options.base && options.head && options.spec && options.checks)) {
      throw new Error("--enforce requires --repo, --base, --head, --spec and --checks")
    }
    return options
  }
  const hasInput = options.input !== null
  const hasParts =
    options.packet !== null ||
    options.storedPacket !== null ||
    options.findings !== null ||
    options.verdict !== null
  if (hasInput && hasParts) throw new Error("use either --input or --packet/--stored-packet/--findings/--verdict")
  if (!hasInput && !((options.packet || options.storedPacket) && options.findings && options.verdict)) {
    throw new Error("provide --input or all of --packet/--stored-packet, --findings and --verdict")
  }
  return options
}

async function loadStoredPacket(options, repoRoot = null) {
  const project = options.storeProject ?? repoRoot
  if (!project) throw new Error("--stored-packet requires --store-project")
  // Loaded lazily only for the explicit stored-packet opt-in so default file
  // reads keep their behavior and import closure.
  const { loadStoredReviewPacket, observeProjectRoot } = await import("./lib/evidence-store-io.mjs")
  if (repoRoot && options.storeProject) {
    const storeObserved = observeProjectRoot({ explicitProject: options.storeProject })
    const repoObserved = observeProjectRoot({ explicitProject: repoRoot })
    if (!storeObserved.ok) {
      throw new Error(`stored packet store project: ${storeObserved.reason}: ${storeObserved.detail}`)
    }
    if (!repoObserved.ok) {
      throw new Error(`stored packet repo project: ${repoObserved.reason}: ${repoObserved.detail}`)
    }
    if (storeObserved.root !== repoObserved.root) {
      throw new Error("--store-project does not match the --repo project root")
    }
  }
  const loaded = loadStoredReviewPacket({ project, reference: options.storedPacket })
  if (!loaded.ok) {
    throw new Error(`stored packet ${loaded.reason}: ${loaded.detail}`)
  }
  return loaded.packet
}

function readJson(file) {
  return JSON.parse(readFileSync(resolve(file), "utf8"))
}

function readExceptions(files) {
  const out = []
  for (const file of files) {
    const value = readJson(file)
    if (Array.isArray(value)) out.push(...value)
    else out.push(value)
  }
  return out
}

// Fresh read-only local observation through the protected caller-controlled
// adapter/handover. Reuses the exported collector helpers and never accepts a
// separate observation JSON file as enforcement authority.
function observeCurrentFacts(options) {
  const root = resolve(options.repo)
  const descriptors = readJson(options.checks)
  const normalized = normalizeCheckDescriptors(descriptors)
  const observationTime = new Date().toISOString()
  const collected = collectReviewPacket({
    repoRoot: root,
    base: options.base,
    head: options.head,
    specPath: options.spec,
    checks: descriptors,
    existingReceipts: [],
    trustedProducers: [],
    createdAt: observationTime,
    id: "enforced-observation",
  })
  const baseSha = resolveCommit(root, options.base)
  const headSha = resolveCommit(root, options.head)
  const spec = parseSpec(root, options.spec)
  const policyDigest = reviewPolicyDigest(spec.digest, normalized)
  const files = diffFiles(root, baseSha, headSha)
  const workingTree = workingTreeDigest(root)
  const reviewedSubject = reviewedSubjectDigest({ base: baseSha, head: headSha, workingTree, files })
  const checks = normalized.map((descriptor) => {
    const check = { id: descriptor.id, required: descriptor.required }
    if (descriptor.approval !== undefined) check.approval = descriptor.approval
    if (descriptor.accepted_bases !== undefined) check.accepted_bases = [...descriptor.accepted_bases]
    return check
  })
  const receipts = collected.packet.evidence
  const inputMap = new Map()
  for (const receipt of receipts) {
    for (const input of receipt.inputs ?? []) {
      if (!input || typeof input.ref !== "string" || inputMap.has(input.ref)) continue
      inputMap.set(input.ref, input.digest)
    }
  }
  const inputs = [...inputMap.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([ref, digest]) => ({ ref, digest }))
  const receiptHandover = createReceiptHandover({
    adapter: "check-review-gate@local-observation",
    provenance: "observed",
    receipts,
  })
  return {
    subject: {
      base: baseSha,
      head: headSha,
      working_tree_digest: workingTree,
      reviewed_subject_digest: reviewedSubject,
    },
    spec,
    policy_digest: policyDigest,
    diff: { files },
    checks,
    inputs,
    receiptHandover,
    status: collected.collection.status,
    collection_reasons: collected.collection.reasons,
  }
}

function printResult(result, json, enforced) {
  if (json) {
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
    return
  }
  if (enforced) process.stdout.write("mode: enforced\n")
  const reasonCodes = [...new Set(result.reasons.map((reason) => reason.code))].sort()
  const disclosureCodes = [...new Set(result.disclosures.map((item) => item.code))].sort()
  process.stdout.write(`decision: ${result.decision}\n`)
  process.stdout.write(`reasons: ${reasonCodes.length ? reasonCodes.join(", ") : "none"}\n`)
  process.stdout.write(`disclosures: ${disclosureCodes.length ? disclosureCodes.join(", ") : "none"}\n`)
}

async function main(argv) {
  const options = parseArgs(argv)
  if (options.help) {
    process.stdout.write(USAGE)
    return 0
  }
  if (options.enforce) {
    const packet =
      options.storedPacket !== null
        ? await loadStoredPacket(options, resolve(options.repo))
        : readJson(options.packet)
    const findings = readJson(options.findings)
    const verdict = readJson(options.verdict)
    const authorized = readExceptions(options.authorizedExceptions)
    let observations
    try {
      observations = observeCurrentFacts(options)
    } catch (error) {
      throw new Error(`observation failed: ${error.message}`)
    }
    const result = evaluateEnforcedReviewBoundary({
      packet,
      findings,
      verdict,
      observations,
      authority: {
        trustedProducers: [...new Set(options.trustedProducers)],
        authorizedExceptions: authorized,
        requiredChecks: options.requiredChecks,
        now: options.now,
      },
    })
    printResult(result, options.json, true)
    return result.decision === "allow" ? 0 : 1
  }
  let packet
  let findings
  let verdict
  let gateOptions = {}
  if (options.input !== null) {
    const fixture = readJson(options.input)
    if (!fixture || typeof fixture !== "object" || Array.isArray(fixture)) {
      throw new Error("--input must contain a JSON object")
    }
    packet = fixture.packet
    findings = fixture.findings
    verdict = fixture.verdict
    gateOptions = fixture.gateOptions ?? {}
  } else {
    packet =
      options.storedPacket !== null ? await loadStoredPacket(options, null) : readJson(options.packet)
    findings = readJson(options.findings)
    verdict = readJson(options.verdict)
  }
  const trusted = [
    ...new Set([
      ...(Array.isArray(gateOptions.trustedProducers) ? gateOptions.trustedProducers : []),
      ...options.trustedProducers,
    ]),
  ]
  const authorized = [
    ...(Array.isArray(gateOptions.authorizedExceptions) ? gateOptions.authorizedExceptions : []),
    ...readExceptions(options.authorizedExceptions),
  ]
  const fixtureNow = gateOptions.now ?? null
  if (fixtureNow !== null && !isValidReviewTimestamp(fixtureNow)) {
    throw new Error("gateOptions.now must be a valid ISO timestamp")
  }
  const now = options.now !== null ? options.now : fixtureNow
  const result = evaluateReviewGate({
    packet,
    findings,
    verdict,
    trustedProducers: trusted,
    authorizedExceptions: authorized,
    now,
  })
  printResult(result, options.json, false)
  return 0
}

try {
  process.exitCode = await main(process.argv.slice(2))
} catch (error) {
  process.stderr.write(`check-review-gate: ${error.message}\n`)
  process.exitCode = 2
}
