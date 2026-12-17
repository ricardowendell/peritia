#!/usr/bin/env node
// implementation-receipt.mjs — read-only CLI for the implementation receipt
// validator (SPEC-0145 / #39B). Reads JSON only; never writes, calls a model or
// touches the network.

import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import {
  projectImplementationReceipt,
  renderImplementationReceipt,
} from "./lib/implementation-receipt.mjs"

const USAGE = `Usage: node scripts/implementation-receipt.mjs --receipt <path> --context <path> [--json]

Validate an ImplementationReceipt against its observed context (SPEC-0144
contract, spec/prompt text, changed files, read snapshot, runs, evidence and
optional transcript). Exit 0 valid, 1 findings, 2 usage/read errors. Read-only:
no writes, model or network.`

function parseArgs(argv) {
  const opts = { receipt: null, context: null, json: false }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === "--help" || arg === "-h") return { help: true }
    if (arg === "--json") opts.json = true
    else if (arg === "--receipt" || arg === "--context") {
      const value = argv[++i]
      if (!value || value.startsWith("--")) throw new Error(`${arg} requires a value`)
      opts[arg.slice(2)] = value
    } else {
      throw new Error(`unknown option ${arg}`)
    }
  }
  if (!opts.receipt) throw new Error("--receipt <path> is required")
  if (!opts.context) throw new Error("--context <path> is required")
  return opts
}

function readJson(file) {
  const text = readFileSync(resolve(file), "utf8")
  try {
    return JSON.parse(text)
  } catch (cause) {
    throw new Error(`${file}: ${cause.message}`)
  }
}

function main(argv) {
  const opts = parseArgs(argv)
  if (opts.help) {
    process.stdout.write(`${USAGE}\n`)
    return 0
  }
  const receipt = readJson(opts.receipt)
  const context = readJson(opts.context)
  const result = projectImplementationReceipt({ receipt, context })
  if (opts.json) process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
  else process.stdout.write(renderImplementationReceipt(result))
  return result.ok ? 0 : 1
}

try {
  process.exitCode = main(process.argv.slice(2))
} catch (cause) {
  process.stderr.write(`implementation-receipt: ${cause.message}\n`)
  process.exitCode = 2
}
