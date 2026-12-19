#!/usr/bin/env node
// review-packet.mjs — read-only review packet collector CLI (SPEC-0127).

import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { collectReviewPacket } from "./lib/review-collector.mjs"
import { validateRunId } from "../src/capabilities/evidence/store.ts"

const USAGE = `Usage: node scripts/review-packet.mjs --repo <dir> --base <rev> --head <rev>
  --spec <repo-relative-path> --checks <descriptor-json>
  [--receipt <file>]... [--trusted-producer <name@version>]...
  [--created-at <iso>] [--id <packet-id>] [--json]
  [--store-publish [--store-run-id <run-id>]]

Read-only collection of a ReviewPacket. Exit 0 complete, 1 incomplete
(subject changed during a check), 2 usage/readable error or invalid spec.

Default collection is stdout-only and writes nothing. --store-publish is the
explicit opt-in that additionally publishes the exact collected packet and
its embedded receipt artifacts under the project-local store
.peritia/evidence/runs/<run-id>/{manifest.json,artifacts/packet.json,receipts/}
derived from --repo, using the shared immutable store adapter. The run id is
deterministic from the packet digest (or explicit --store-run-id). Standard
output/exit codes are unchanged; a deterministic publication line is written
to stderr. Conflicts/unsafe paths/read-only/unsupported input fail closed with
exit 2 and no partial trusted publication.
`

function parseArgs(argv) {
  const options = { receipts: [], trustedProducers: [], json: false, storePublish: false, storeRunId: null }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === "--help" || arg === "-h") return { help: true }
    if (arg === "--json") {
      options.json = true
      continue
    }
    if (arg === "--store-publish") {
      options.storePublish = true
      continue
    }
    const needs = ["--repo", "--base", "--head", "--spec", "--checks", "--receipt", "--trusted-producer", "--created-at", "--id", "--store-run-id"]
    if (!needs.includes(arg)) throw new Error(`unknown argument: ${arg}`)
    const value = argv[++i]
    if (!value || value.startsWith("--")) throw new Error(`${arg} requires a value`)
    if (arg === "--receipt") options.receipts.push(value)
    else if (arg === "--trusted-producer") options.trustedProducers.push(value)
    else {
      const key = arg.slice(2).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase())
      if (options[key] !== undefined && options[key] !== null) throw new Error(`${arg} specified more than once`)
      options[key] = value
    }
  }
  if (!options.repo || !options.base || !options.head || !options.spec || !options.checks) {
    throw new Error("--repo, --base, --head, --spec and --checks are required")
  }
  if (options.storeRunId !== null) {
    if (!options.storePublish) throw new Error("--store-run-id requires --store-publish")
    const validated = validateRunId(options.storeRunId)
    if (!validated.ok) throw new Error(`--store-run-id: ${validated.detail}`)
  }
  return options
}

function readJson(file) {
  return JSON.parse(readFileSync(resolve(file), "utf8"))
}

async function main(argv) {
  const options = parseArgs(argv)
  if (options.help) {
    process.stdout.write(USAGE)
    return 0
  }
  const checks = readJson(options.checks)
  const existingReceipts = options.receipts.map(readJson)
  const trusted = [...new Set(options.trustedProducers)]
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
  let publication = null
  if (options.storePublish) {
    // Loaded lazily so the default stdout-only path keeps its exact behavior
    // and import closure; the store adapter is only touched on explicit opt-in.
    const { defaultReviewRunId, publishReviewPacket } = await import("./lib/evidence-store-io.mjs")
    const runId = options.storeRunId ?? defaultReviewRunId(result.packet)
    publication = publishReviewPacket({
      project: options.repo,
      packet: result.packet,
      runId,
      collectionStatus: result.collection.status,
    })
    if (!publication.ok) {
      throw new Error(`store publication failed: ${publication.reason}: ${publication.detail}`)
    }
  }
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
  if (publication) {
    process.stderr.write(
      `store: ${publication.status} ${publication.runId} @ ${publication.manifestPath}\n`,
    )
  }
  return result.collection.status === "complete" ? 0 : 1
}

try {
  process.exitCode = await main(process.argv.slice(2))
} catch (error) {
  process.stderr.write(`review-packet: ${error.message}\n`)
  process.exitCode = 2
}
