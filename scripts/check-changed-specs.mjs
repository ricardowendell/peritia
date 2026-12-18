#!/usr/bin/env node
// check-changed-specs.mjs — run spec-check over changed specs without a shell.
//
// Requires an explicit valid --base commit. Paths come from NUL-delimited
// `git diff -z --name-only --diff-filter=ACMR <base>...HEAD -- docs/specs
// docs/specs/active` and are passed directly as argv to scripts/spec-check.mjs,
// so spaces, newlines and renamed paths survive intact. A valid base with no
// changed specs exits 0 with an explicit message; a failing spec exits 1; usage,
// invalid base or git/read errors exit 2. It duplicates no spec-check logic.

import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const USAGE = `Usage: node scripts/check-changed-specs.mjs --base <ref>

Run scripts/spec-check.mjs --spec <path> --base <ref> for every spec path
changed between <ref> and HEAD (docs/specs and docs/specs/active, additions,
copies, modifications and renames). Paths are read with git diff -z and passed
as direct argv; no shell interpolation is used.

Exit codes:
  0  valid base and no changed specs, or every changed spec passes
  1  at least one changed spec failed spec-check
  2  usage error, invalid base, or git/repository read failure
`

function fail(message) {
  process.stderr.write(`check-changed-specs: ${message}\n`)
  return 2
}

function parseBase(argv) {
  if (argv.length === 1 && (argv[0] === "--help" || argv[0] === "-h")) return { help: true }
  let base = null
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === "--base") {
      const value = argv[i + 1]
      if (!value || value.startsWith("-") || !value.trim()) {
        throw new Error("--base requires a non-empty commit/ref value")
      }
      if (base !== null) throw new Error("--base may be specified only once")
      base = value
      i++
      continue
    }
    if (arg.startsWith("--base=")) {
      const value = arg.slice("--base=".length)
      if (!value || value.startsWith("-") || !value.trim()) {
        throw new Error("--base requires a non-empty commit/ref value")
      }
      if (base !== null) throw new Error("--base may be specified only once")
      base = value
      continue
    }
    if (arg === "--help" || arg === "-h") {
      throw new Error("--help cannot be combined with other arguments")
    }
    throw new Error(arg.startsWith("-") ? `unknown option ${arg}` : `unexpected argument ${arg}`)
  }
  if (base === null) throw new Error("--base <ref> is required")
  return { help: false, base }
}

function git(args, cwd) {
  return spawnSync("git", args, { cwd, encoding: "utf8" })
}

function main(argv) {
  let parsed
  try {
    parsed = parseBase(argv)
  } catch (e) {
    return fail(e.message)
  }
  if (parsed.help) {
    process.stdout.write(USAGE)
    return 0
  }
  const base = parsed.base

  const rootResult = git(["rev-parse", "--show-toplevel"], process.cwd())
  if (rootResult.status !== 0) {
    return fail(`not inside a git repository: ${(rootResult.stderr || "").trim()}`)
  }
  const root = rootResult.stdout.trim()
  if (!root) return fail("git did not report a repository root")

  const verify = git(["rev-parse", "--verify", "--quiet", `${base}^{commit}`], root)
  if (verify.status !== 0) {
    return fail(`invalid base commit: ${base}`)
  }

  const diff = git(
    [
      "-c",
      "core.quotepath=false",
      "diff",
      "-z",
      "--name-only",
      "--diff-filter=ACMR",
      `${base}...HEAD`,
      "--",
      "docs/specs",
      "docs/specs/active",
    ],
    root,
  )
  if (diff.status !== 0) {
    const detail = String(diff.stderr || diff.stdout || "git diff failed").trim().split("\n")[0]
    return fail(`cannot read git diff against ${base}: ${detail}`)
  }
  const paths = [...new Set(diff.stdout.split("\0").filter((path) => path && path.endsWith(".md")))].sort()
  if (paths.length === 0) {
    process.stdout.write(`check-changed-specs: no changed specs against ${base}\n`)
    return 0
  }

  const specCheck = fileURLToPath(new URL("./spec-check.mjs", import.meta.url))
  const failed = []
  for (const path of paths) {
    const result = spawnSync(process.execPath, [specCheck, "--spec", path, "--base", base], {
      cwd: root,
      stdio: "inherit",
    })
    if (result.error) {
      process.stderr.write(`check-changed-specs: could not run spec-check for ${path}: ${result.error.message}\n`)
      failed.push(path)
    } else if (result.status !== 0) {
      failed.push(path)
    }
  }
  if (failed.length) {
    process.stderr.write(`check-changed-specs: ${failed.length} changed spec(s) failed against ${base}\n`)
    return 1
  }
  process.stdout.write(`check-changed-specs: ${paths.length} changed spec(s) ok against ${base}\n`)
  return 0
}

process.exitCode = main(process.argv.slice(2))
