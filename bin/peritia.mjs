#!/usr/bin/env node
// peritia.mjs — local composable Peritia CLI (CLI0 / SPEC-0143).
//
// Static dispatch only: forward argv to the existing legacy scripts without a
// shell and without changing their behavior. No model, network, dependency or
// registry release; help/version are model-free.

import { spawn } from "node:child_process"
import { readFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(HERE, "..")
const EVAL_SCRIPT = resolve(REPO, "scripts", "eval.mjs")
const LINT_SCRIPT = resolve(REPO, "scripts", "validate-skills.mjs")
const PACKAGE_FILE = resolve(REPO, "package.json")

const ROOT_HELP = `Usage: peritia <noun> <verb> [options]

Local Peritia CLI (CLI0). Commands forward arguments to the existing scripts
without a shell and preserve their stdout, stderr and exit status.

Commands:
  eval list [skill]     list parsed eval cases (no model)
  eval check [skill]    parse, validate and stage every fixture (no model)
  skill lint --root <path>  lint SKILL.md files and their eval corpus

Options:
  --help, -h            show help (this or a command-specific help)
  --version, -v         print the local package version

Paths and roots:
  eval forwards --root <path> to scripts/eval.mjs; omitting it preserves the
  legacy installed-root discovery. skill lint requires --root <path>. Relative
  paths resolve from the caller's current directory, exactly as the legacy
  scripts do; use an absolute path when invoking from outside the repository.
  Supported runtime: Node 24 (same as CI).

Commands not listed above (eval run/compare/inspect, evidence/review, bootstrap,
profiles or activation) are not part of CLI0 and exit 2 without running a child.
`

const EVAL_HELP = `Usage: peritia eval <verb> [options]

Verbs:
  list [skill]     list parsed eval cases (model-free)
  check [skill]    parse, validate and dry-stage fixtures (model-free)

Run 'peritia eval list --help' or 'peritia eval check --help' for options.
Other eval verbs are not part of CLI0 and exit 2.
`

const EVAL_LIST_HELP = `Usage: peritia eval list [skill] [options]

Forwarded to scripts/eval.mjs list. Lists cases and never calls a model.
Options: --root <path>, --case <n>, --tag <list>, --level <smoke|behavior|full>,
--json.
Root semantics: --root <path> selects a skill root; omitting it preserves the
legacy installed-root discovery. Relative paths resolve from the caller's cwd.
`

const EVAL_CHECK_HELP = `Usage: peritia eval check [skill] [options]

Forwarded to scripts/eval.mjs check. Parses, validates and dry-stages fixtures;
never calls a model. Options: --root <path>, --case <n>, --tag <list>, --json.
Root semantics: --root <path> selects a skill root; omitting it preserves the
legacy installed-root discovery. Relative paths resolve from the caller's cwd.
`

const SKILL_HELP = `Usage: peritia skill <verb> [options]

Verbs:
  lint --root <path>    lint SKILL.md files and their eval corpus (model-free)

Run 'peritia skill lint --help' for details. Other skill verbs are not part of
CLI0 and exit 2.
`

const LINT_HELP = `Usage: peritia skill lint --root <path>

Forwarded to scripts/validate-skills.mjs --root <path>. Lints skill frontmatter,
descriptions, drift and eval corpus structure; reads only, never calls a model.
--root <path> is required. Relative paths resolve from the caller's cwd.
`

function fail(message) {
  process.stderr.write(`peritia: ${message}\nTry 'peritia --help' for usage.\n`)
  return 2
}

function print(text) {
  process.stdout.write(text.endsWith("\n") ? text : `${text}\n`)
  return 0
}

function packageVersion() {
  try {
    const pkg = JSON.parse(readFileSync(PACKAGE_FILE, "utf8"))
    return typeof pkg.version === "string" && pkg.version ? pkg.version : null
  } catch {
    return null
  }
}

function forward(script, args) {
  return new Promise((resolveResult) => {
    const child = spawn(process.execPath, [script, ...args], {
      stdio: "inherit",
      shell: false,
    })
    let settled = false
    const finish = (code, signal) => {
      if (settled) return
      settled = true
      if (signal) {
        // Preserve signal semantics: re-raise the same signal on the wrapper.
        process.exitCode = 1
        try {
          process.kill(process.pid, signal)
        } catch {}
        resolveResult(null)
        return
      }
      resolveResult(code ?? 1)
    }
    child.on("error", (error) => {
      if (settled) return
      settled = true
      process.stderr.write(`peritia: failed to start ${script}: ${error.message}\n`)
      resolveResult(1)
    })
    child.on("exit", (code, signal) => finish(code, signal))
  })
}

async function main(argv) {
  if (argv.length === 0) return fail("missing command")
  const [noun, ...rest] = argv
  if (noun === "--help" || noun === "-h" || noun === "help") return print(ROOT_HELP)
  if (noun === "--version" || noun === "-v") {
    const version = packageVersion()
    if (!version) return fail("cannot read local package version")
    return print(`peritia ${version}`)
  }

  if (noun === "eval") {
    if (rest.length === 0) return fail("eval needs a verb: list or check")
    if (rest[0] === "--help" || rest[0] === "-h") return print(EVAL_HELP)
    const verb = rest[0]
    const args = rest.slice(1)
    if (verb !== "list" && verb !== "check") {
      return fail(`unknown eval verb '${verb}' (CLI0 supports list and check only)`)
    }
    if (args.includes("--help") || args.includes("-h")) {
      return print(verb === "list" ? EVAL_LIST_HELP : EVAL_CHECK_HELP)
    }
    const exit = await forward(EVAL_SCRIPT, [verb, ...args])
    if (exit !== null) process.exitCode = exit
    return
  }

  if (noun === "skill") {
    if (rest.length === 0) return fail("skill needs a verb: lint")
    if (rest[0] === "--help" || rest[0] === "-h") return print(SKILL_HELP)
    const verb = rest[0]
    const args = rest.slice(1)
    if (verb !== "lint") return fail(`unknown skill verb '${verb}' (CLI0 supports lint only)`)
    if (args.includes("--help") || args.includes("-h")) return print(LINT_HELP)
    if (args.length === 0) return fail("skill lint requires --root <path>")
    if (args[0] !== "--root") {
      const option = args.find((arg) => arg.startsWith("-"))
      return fail(option ? `unknown option '${option}' for skill lint` : "skill lint requires --root <path>")
    }
    if (args.length < 2 || !args[1] || args[1].startsWith("--")) {
      return fail("--root requires a path")
    }
    if (args.length > 2) {
      const extra = args.slice(2).find((arg) => arg.startsWith("-")) ?? args[2]
      return fail(`unexpected argument '${extra}' for skill lint`)
    }
    const exit = await forward(LINT_SCRIPT, ["--root", args[1]])
    if (exit !== null) process.exitCode = exit
    return
  }

  if (noun.startsWith("-")) return fail(`unknown option '${noun}'`)
  return fail(`unknown command '${noun}'`)
}

try {
  const code = await main(process.argv.slice(2))
  if (typeof code === "number") process.exitCode = code
} catch (error) {
  process.stderr.write(`peritia: ${error.message}\n`)
  process.exitCode = 1
}
