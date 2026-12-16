#!/usr/bin/env node
// check-review-gate.mjs — read-only CLI over SPEC-0126 evaluateReviewGate.

import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { evaluateReviewGate } from "./lib/review-gate.mjs"

const USAGE = `Usage: node scripts/check-review-gate.mjs (--input <fixture.json> | --packet <file> --findings <file> --verdict <file>)
  [--trusted-producer <name@version>]... [--authorized-exception <file>]...
  [--now <iso>] [--json]

Reads a ReviewPacket, ReviewFindings and ReviewVerdict and prints the pure
fail-closed ReviewGateDecision. Exit 0 for any valid gate result, 2 for usage,
read, JSON or argument errors. Never writes, calls a model or opens a network.
`

function parseArgs(argv) {
  const options = {
    trustedProducers: [],
    authorizedExceptions: [],
    json: false,
    input: null,
    packet: null,
    findings: null,
    verdict: null,
    now: null,
  }
  const single = new Set(["--input", "--packet", "--findings", "--verdict", "--now"])
  const known = new Set(["--trusted-producer", "--authorized-exception", ...single])
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === "--help" || arg === "-h") return { help: true }
    if (arg === "--json") {
      options.json = true
      continue
    }
    if (!arg.startsWith("--")) throw new Error(`unexpected argument: ${arg}`)
    if (!known.has(arg)) throw new Error(`unknown argument: ${arg}`)
    const value = argv[++i]
    if (!value || value.startsWith("--")) throw new Error(`${arg} requires a value`)
    if (arg === "--trusted-producer") options.trustedProducers.push(value)
    else if (arg === "--authorized-exception") options.authorizedExceptions.push(value)
    else {
      const key = arg.slice(2)
      if (options[key] !== null) throw new Error(`${arg} specified more than once`)
      options[key] = value
    }
  }
  const hasInput = options.input !== null
  const hasParts = options.packet !== null || options.findings !== null || options.verdict !== null
  if (hasInput && hasParts) throw new Error("use either --input or --packet/--findings/--verdict")
  if (!hasInput && !(options.packet && options.findings && options.verdict)) {
    throw new Error("provide --input or all of --packet, --findings and --verdict")
  }
  return options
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

function main(argv) {
  const options = parseArgs(argv)
  if (options.help) {
    process.stdout.write(USAGE)
    return 0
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
    packet = readJson(options.packet)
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
  const now = options.now !== null ? options.now : gateOptions.now ?? null
  const result = evaluateReviewGate({
    packet,
    findings,
    verdict,
    trustedProducers: trusted,
    authorizedExceptions: authorized,
    now,
  })
  if (options.json) {
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
  } else {
    const reasonCodes = [...new Set(result.reasons.map((reason) => reason.code))].sort()
    const disclosureCodes = [...new Set(result.disclosures.map((item) => item.code))].sort()
    process.stdout.write(`decision: ${result.decision}\n`)
    process.stdout.write(`reasons: ${reasonCodes.length ? reasonCodes.join(", ") : "none"}\n`)
    process.stdout.write(`disclosures: ${disclosureCodes.length ? disclosureCodes.join(", ") : "none"}\n`)
  }
  return 0
}

try {
  process.exitCode = main(process.argv.slice(2))
} catch (error) {
  process.stderr.write(`check-review-gate: ${error.message}\n`)
  process.exitCode = 2
}
