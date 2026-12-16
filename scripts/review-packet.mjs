#!/usr/bin/env node
// review-packet.mjs — read-only review packet collector CLI (SPEC-0127).

import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { collectReviewPacket, PRODUCER } from "./lib/review-collector.mjs"

const USAGE = `Usage: node scripts/review-packet.mjs --repo <dir> --base <rev> --head <rev>
  --spec <repo-relative-path> --checks <descriptor-json>
  [--receipt <file>]... [--trusted-producer <name@version>]...
  [--created-at <iso>] [--id <packet-id>] [--json]

Read-only collection of a ReviewPacket. Exit 0 complete, 1 incomplete
(subject changed during a check), 2 usage/readable error or invalid spec.
`

function parseArgs(argv) {
  const options = { receipts: [], trustedProducers: [], json: false }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === "--help" || arg === "-h") return { help: true }
    if (arg === "--json") {
      options.json = true
      continue
    }
    const needs = ["--repo", "--base", "--head", "--spec", "--checks", "--receipt", "--trusted-producer", "--created-at", "--id"]
    if (!needs.includes(arg)) throw new Error(`unknown argument: ${arg}`)
    const value = argv[++i]
    if (!value || value.startsWith("--")) throw new Error(`${arg} requires a value`)
    if (arg === "--receipt") options.receipts.push(value)
    else if (arg === "--trusted-producer") options.trustedProducers.push(value)
    else {
      const key = arg.slice(2).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase())
      if (options[key] !== undefined) throw new Error(`${arg} specified more than once`)
      options[key] = value
    }
  }
  if (!options.repo || !options.base || !options.head || !options.spec || !options.checks) {
    throw new Error("--repo, --base, --head, --spec and --checks are required")
  }
  return options
}

function readJson(file) {
  return JSON.parse(readFileSync(resolve(file), "utf8"))
}

function main(argv) {
  const options = parseArgs(argv)
  if (options.help) {
    process.stdout.write(USAGE)
    return 0
  }
  const checks = readJson(options.checks)
  const existingReceipts = options.receipts.map(readJson)
  const trusted = [...new Set([`${PRODUCER.name}@${PRODUCER.version}`, ...options.trustedProducers])]
  const createdAt = options.createdAt ?? new Date().toISOString()
  const result = collectReviewPacket({
    repoRoot: options.repo,
    base: options.base,
    head: options.head,
    specPath: options.spec,
    checks,
    existingReceipts,
    trustedProducers: trusted,
    createdAt,
    id: options.id ?? null,
  })
  if (options.json) {
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
  } else {
    const { packet, collection } = result
    process.stdout.write(
      `packet ${packet.id}: ${collection.status}\n` +
        `subject ${packet.subject.reviewed_subject_digest} (base ${packet.subject.base.slice(0, 7)} head ${packet.subject.head.slice(0, 7)})\n` +
        `spec ${packet.spec.id} ${packet.spec.digest}\n` +
        `checks ${packet.checks.length} evidence ${packet.evidence.length} reasons ${collection.reasons.length}\n`,
    )
    for (const reason of collection.reasons) {
      process.stdout.write(`  ${reason.code}${reason.predicate ? ` ${reason.predicate}` : ""}${reason.receipt ? ` ${reason.receipt}` : ""}\n`)
    }
  }
  return result.collection.status === "complete" ? 0 : 1
}

try {
  process.exitCode = main(process.argv.slice(2))
} catch (error) {
  process.stderr.write(`review-packet: ${error.message}\n`)
  process.exitCode = 2
}
