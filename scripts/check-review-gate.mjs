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
import { readAuthorityJsonFile } from "./lib/authority-json.mjs"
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
  [--required-check <id>]... [--now <iso>] [--semantic-authority <file>] [--json]
       node scripts/check-review-gate.mjs --enforce --stored-packet <run-id>/<artifact-ref>
  [--store-project <dir>] --findings <file> --verdict <file>
  --repo <dir> --base <rev> --head <rev> --spec <repo-relative-path> --checks <descriptor-json>
  [--trusted-producer <name@version>]... [--authorized-exception <file>]...
  [--required-check <id>]... [--now <iso>] [--semantic-authority <file>] [--json]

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

--semantic-authority <file> is enforced-only, accepted at most once and
rejected in assessment mode. The bounded UTF-8 JSON file (<= 1 MiB, depth <=
32, no duplicate decoded keys) contains exactly subject (reviewed_subject_digest,
spec_digest, policy_digest), subjectiveCriteria, semanticJudgments and
evidenceEligibility bound to the freshly observed facts. Deterministic coverage
requires an explicit check:<id>, predicate:<id> or receipt:<id>#<predicate-id>
mapping in evidenceEligibility; bare aliases, whole-receipt and
observation-presence refs are rejected. Semantic support requires an explicit
semantic:<judgment-id> judgment for that criterion and remains caller-judgment
disclosure, never deterministic proof. Missing/malformed/stale authority never
restores permissive coverage; malformed invocation/read/JSON/shape exits 2,
well-formed non-allow authority produces a named decision and exits 1.
Caller authority is an accountable assertion, not authentication, relevance
proof, reviewer independence or merge authority.

--check-harness <file> reads a bounded JSON request object whose keys are a
subset of plan, plan_request, facts, relevance, evidence and review, and is
mutually exclusive with --input, --packet, --stored-packet, --findings and
--verdict. In assessment mode it evaluates the pure check gate and exits 0 for
any computed decision; in --enforce mode it evaluates the enforced check gate
after fresh local observation and exits 0 only for allow, 1 otherwise, 2 for
errors. Neither mode adds merge authority, approval uplift or proof.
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
    semanticAuthority: null,
    checkHarness: null,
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
    "--semantic-authority",
    "--check-harness",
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
            : arg === "--semantic-authority"
              ? "semanticAuthority"
              : arg === "--check-harness"
                ? "checkHarness"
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
    ["--semantic-authority", options.semanticAuthority],
  ]
    .filter(([, value]) => value !== null)
    .map(([flag]) => flag)
  if (!options.enforce && enforceOnly.length > 0) {
    throw new Error(`${enforceOnly[0]} requires --enforce`)
  }
  if (options.now !== null && !isValidReviewTimestamp(options.now)) {
    throw new Error("--now must be a valid ISO timestamp")
  }
  if (
    options.checkHarness !== null &&
    (options.input !== null ||
      options.packet !== null ||
      options.storedPacket !== null ||
      options.findings !== null ||
      options.verdict !== null)
  ) {
    throw new Error(
      "use either --check-harness or --input/--packet/--stored-packet/--findings/--verdict",
    )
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
    if (options.checkHarness === null) {
      if (!((options.packet || options.storedPacket) && options.findings && options.verdict)) {
        throw new Error("--enforce requires --packet or --stored-packet, --findings and --verdict")
      }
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
  if (options.checkHarness === null && !hasInput && !((options.packet || options.storedPacket) && options.findings && options.verdict)) {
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

const AUTHORITY_SHA256 = /^sha256:[a-f0-9]{64}$/
const AUTHORITY_CONTROL_CHARACTER = /[\u0000-\u001F\u007F-\u009F]/u
const AUTHORITY_REFERENCE_COMPONENT = /[\s:#\u0000-\u001F\u007F-\u009F]/u

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

function isIdentifierComponent(value) {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    !AUTHORITY_REFERENCE_COMPONENT.test(value) &&
    !AUTHORITY_CONTROL_CHARACTER.test(value)
  )
}

function isNonBlankString(value) {
  return typeof value === "string" && /\S/u.test(value)
}

function isDeterministicCoverageReference(value) {
  if (typeof value !== "string" || value.length === 0 || AUTHORITY_CONTROL_CHARACTER.test(value)) {
    return false
  }
  if (value.startsWith("check:")) return isIdentifierComponent(value.slice("check:".length))
  if (value.startsWith("predicate:")) return isIdentifierComponent(value.slice("predicate:".length))
  if (value.startsWith("receipt:")) {
    const parts = value.slice("receipt:".length).split("#")
    return (
      parts.length === 2 &&
      isIdentifierComponent(parts[0]) &&
      isIdentifierComponent(parts[1])
    )
  }
  return false
}

function requireExactKeys(object, expected, label) {
  for (const key of Object.keys(object)) {
    if (!expected.includes(key)) throw new Error(`${label} has unknown field ${key}`)
  }
  for (const key of expected) {
    if (!Object.prototype.hasOwnProperty.call(object, key)) {
      throw new Error(`${label} is missing field ${key}`)
    }
  }
}

function validateSemanticAuthorityShape(value) {
  if (!isPlainObject(value)) throw new Error("semantic authority must be a JSON object")
  requireExactKeys(
    value,
    ["subject", "subjectiveCriteria", "semanticJudgments", "evidenceEligibility"],
    "semantic authority",
  )

  const subject = value.subject
  if (!isPlainObject(subject)) throw new Error("semantic authority subject must be an object")
  requireExactKeys(
    subject,
    ["reviewed_subject_digest", "spec_digest", "policy_digest"],
    "semantic authority subject",
  )
  for (const field of ["reviewed_subject_digest", "spec_digest", "policy_digest"]) {
    if (typeof subject[field] !== "string" || !AUTHORITY_SHA256.test(subject[field])) {
      throw new Error(
        `semantic authority subject.${field} must be sha256:<64 lowercase hexadecimal characters>`,
      )
    }
  }

  if (!Array.isArray(value.subjectiveCriteria)) {
    throw new Error("semantic authority subjectiveCriteria must be an array")
  }
  const subjective = new Set()
  for (const [index, entry] of value.subjectiveCriteria.entries()) {
    if (!isIdentifierComponent(entry)) {
      throw new Error(
        `semantic authority subjectiveCriteria[${index}] must be a nonempty identifier without whitespace, ':' or '#'`,
      )
    }
    if (subjective.has(entry)) {
      throw new Error(`semantic authority has duplicate subjective criterion ${entry}`)
    }
    subjective.add(entry)
  }

  if (!Array.isArray(value.semanticJudgments)) {
    throw new Error("semantic authority semanticJudgments must be an array")
  }
  const judgmentIds = new Set()
  for (const [index, entry] of value.semanticJudgments.entries()) {
    if (!isPlainObject(entry)) {
      throw new Error(`semantic authority semanticJudgments[${index}] must be an object`)
    }
    requireExactKeys(entry, ["id", "criterion", "statement"], `semantic authority semanticJudgments[${index}]`)
    if (!isIdentifierComponent(entry.id)) {
      throw new Error(
        `semantic authority semanticJudgments[${index}].id must be a nonempty identifier without whitespace, ':' or '#'`,
      )
    }
    if (!isIdentifierComponent(entry.criterion)) {
      throw new Error(
        `semantic authority semanticJudgments[${index}].criterion must be a nonempty identifier without whitespace, ':' or '#'`,
      )
    }
    if (!isNonBlankString(entry.statement)) {
      throw new Error(`semantic authority semanticJudgments[${index}].statement must be nonblank`)
    }
    if (judgmentIds.has(entry.id)) {
      throw new Error(`semantic authority has duplicate judgment identifier ${entry.id}`)
    }
    judgmentIds.add(entry.id)
  }

  if (!Array.isArray(value.evidenceEligibility)) {
    throw new Error("semantic authority evidenceEligibility must be an array")
  }
  const eligibilityPairs = new Set()
  for (const [index, entry] of value.evidenceEligibility.entries()) {
    if (!isPlainObject(entry)) {
      throw new Error(`semantic authority evidenceEligibility[${index}] must be an object`)
    }
    requireExactKeys(
      entry,
      ["criterion", "reference"],
      `semantic authority evidenceEligibility[${index}]`,
    )
    if (!isIdentifierComponent(entry.criterion)) {
      throw new Error(
        `semantic authority evidenceEligibility[${index}].criterion must be a nonempty identifier without whitespace, ':' or '#'`,
      )
    }
    if (!isDeterministicCoverageReference(entry.reference)) {
      throw new Error(
        `semantic authority evidenceEligibility[${index}].reference must be an explicit deterministic check:<id>, predicate:<id> or receipt:<id>#<predicate-id> reference`,
      )
    }
    const pairKey = JSON.stringify([entry.criterion, entry.reference])
    if (eligibilityPairs.has(pairKey)) {
      throw new Error(
        `semantic authority has duplicate evidence eligibility pair for ${entry.criterion} ${entry.reference}`,
      )
    }
    eligibilityPairs.add(pairKey)
  }
  return value
}

function readSemanticAuthority(file) {
  try {
    const value = readAuthorityJsonFile(resolve(file))
    return validateSemanticAuthorityShape(value)
  } catch (error) {
    throw new Error(`--semantic-authority: ${error.message}`)
  }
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

const HARNESS_KEYS = ["plan", "plan_request", "facts", "relevance", "evidence", "review"]

function readHarnessRequest(file) {
  let value
  try {
    value = JSON.parse(readFileSync(resolve(file), "utf8"))
  } catch (error) {
    throw new Error(`--check-harness: ${error.message}`)
  }
  if (!isPlainObject(value)) {
    throw new Error("--check-harness: request must be a JSON object")
  }
  const unknown = Object.keys(value)
    .filter((key) => !HARNESS_KEYS.includes(key))
    .sort()
  if (unknown.length > 0) {
    throw new Error(`--check-harness: unknown field ${unknown[0]}`)
  }
  return value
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
  for (const disclosure of result.disclosures) {
    if (disclosure.code !== "semantic_support") continue
    process.stdout.write(
      `semantic support: ${String(disclosure.criterion)} (${String(disclosure.judgment)}) — ${String(disclosure.label)}\n`,
    )
  }
}

async function main(argv) {
  const options = parseArgs(argv)
  if (options.help) {
    process.stdout.write(USAGE)
    return 0
  }
  if (options.checkHarness !== null) {
    const harness = readHarnessRequest(options.checkHarness)
    const authorized = readExceptions(options.authorizedExceptions)
    // Loaded lazily only for the explicit --check-harness opt-in so default
    // assessment/enforcement import closure and behavior stay unchanged.
    const { evaluateCatalogCheckGate } = await import("./lib/check-gate.mjs")
    if (options.enforce) {
      const semanticAuthority =
        options.semanticAuthority !== null
          ? readSemanticAuthority(options.semanticAuthority)
          : null
      let observations
      try {
        observations = observeCurrentFacts(options)
      } catch (error) {
        throw new Error(`observation failed: ${error.message}`)
      }
      // A complete fresh observation carries informational collection reasons
      // (closure/environment disclosures) that are not incomplete reasons; the
      // gate's strict caller-observation pre-check treats any non-empty
      // collection_reasons as incomplete, so clear them only for a complete
      // observation. Incomplete observations keep their reasons unchanged.
      const gateObservations =
        observations !== null &&
        typeof observations === "object" &&
        !Array.isArray(observations) &&
        observations.status === "complete" &&
        Array.isArray(observations.collection_reasons)
          ? { ...observations, collection_reasons: [] }
          : observations
      const result = evaluateCatalogCheckGate({
        ...harness,
        mode: "enforcement",
        observations: gateObservations,
        authority: {
          trusted_producers: [...new Set(options.trustedProducers)],
          authorized_exceptions: authorized,
          required_checks: options.requiredChecks,
          now: options.now,
          semantic_authority: semanticAuthority,
        },
      })
      printResult(result, options.json, true)
      return result.decision === "allow" ? 0 : 1
    }
    const result = evaluateCatalogCheckGate({
      ...harness,
      mode: "assessment",
      authority: {
        trusted_producers: [...new Set(options.trustedProducers)],
        authorized_exceptions: authorized,
        now: options.now,
      },
    })
    printResult(result, options.json, false)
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
    const semanticAuthority =
      options.semanticAuthority !== null
        ? readSemanticAuthority(options.semanticAuthority)
        : null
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
        ...(semanticAuthority ?? {}),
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
