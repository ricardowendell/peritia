#!/usr/bin/env node
// implementation-contract.mjs — read-only CLI for the implementation prompt
// contract (SPEC-0144 / #39). --stamp prints the prompt with generated
// contract_sha; it never writes files.

import { readFileSync, readdirSync } from "node:fs"
import { join, resolve, relative } from "node:path"
import {
  projectImplementationContract,
  renderImplementationContract,
  stampContractSha,
} from "./lib/implementation-contract.mjs"

const USAGE = `Usage: node scripts/implementation-contract.mjs --spec <path> --prompt <path> [--root <dir>] [--json] [--stamp]

Validate an implementation prompt against its ready spec (MARKDOWN/REASONS
authoritative). --stamp prints the prompt with generated contract_sha to stdout
without writing files. --root supplies the read-dependency snapshot root (default
cwd). Exit 0 valid, 1 findings, 2 usage/read errors. No model/network/writes.`

function parseArgs(argv) {
  const opts = { spec: null, prompt: null, root: process.cwd(), json: false, stamp: false }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === "--help" || arg === "-h") return { help: true }
    if (arg === "--json") opts.json = true
    else if (arg === "--stamp") opts.stamp = true
    else if (arg === "--spec" || arg === "--prompt" || arg === "--root") {
      const value = argv[++i]
      if (!value || value.startsWith("--")) throw new Error(`${arg} requires a value`)
      opts[arg.slice(2)] = value
    } else {
      throw new Error(`unknown option ${arg}`)
    }
  }
  if (!opts.spec) throw new Error("--spec <path> is required")
  if (!opts.prompt) throw new Error("--prompt <path> is required")
  return opts
}

function listFiles(root) {
  const base = resolve(root)
  const files = []
  const walk = (dir) => {
    let entries
    try {
      entries = readdirSync(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      if (entry.name === ".git" || entry.name === "node_modules" || entry.name === ".lane") continue
      const path = join(dir, entry.name)
      if (entry.isDirectory()) walk(path)
      else if (entry.isFile() || entry.isSymbolicLink()) files.push(relative(base, path).split("\\").join("/"))
    }
  }
  walk(base)
  return files
}

function main(argv) {
  const opts = parseArgs(argv)
  if (opts.help) {
    process.stdout.write(`${USAGE}\n`)
    return 0
  }
  const specText = readFileSync(resolve(opts.spec), "utf8")
  const promptText = readFileSync(resolve(opts.prompt), "utf8")
  const snapshot = { files: listFiles(opts.root) }
  if (opts.stamp) {
    const result = projectImplementationContract({ specText, specPath: opts.spec, promptText, promptPath: opts.prompt, snapshot })
    const blocking = result.findings.filter(
      (finding) => !["missing-contract-sha", "contract-digest-mismatch"].includes(finding.code),
    )
    if (blocking.length) {
      for (const finding of blocking) process.stderr.write(`${finding.level} ${finding.code} ${finding.path} — ${finding.message}\n`)
      return 1
    }
    process.stdout.write(stampContractSha(promptText, { specText, specPath: opts.spec, promptPath: opts.prompt, snapshot }))
    return 0
  }
  const result = projectImplementationContract({ specText, specPath: opts.spec, promptText, promptPath: opts.prompt, snapshot })
  if (opts.json) process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
  else process.stdout.write(renderImplementationContract(result))
  return result.ok ? 0 : 1
}

try {
  process.exitCode = main(process.argv.slice(2))
} catch (error) {
  process.stderr.write(`implementation-contract: ${error.message}\n`)
  process.exitCode = 2
}
