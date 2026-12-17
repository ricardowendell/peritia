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
const REVIEW_PACKET_SCRIPT = resolve(REPO, "scripts", "review-packet.mjs")
const REVIEW_GATE_SCRIPT = resolve(REPO, "scripts", "check-review-gate.mjs")
const CHECK_EVAL_RUN_SCRIPT = resolve(REPO, "scripts", "check-eval-run.mjs")
const CHECK_EVIDENCE_SCRIPT = resolve(REPO, "scripts", "check-evidence.mjs")
const PACKAGE_FILE = resolve(REPO, "package.json")

const ROOT_HELP = `Usage: peritia <noun> <verb> [options]

Local Peritia CLI (CLI0 + CLI1). Commands forward arguments to the existing
scripts without a shell and preserve their stdout, stderr and exit status.

Commands:
  eval list [skill]     list parsed eval cases (no model)
  eval check [skill]    parse, validate and stage every fixture (no model)
  skill lint --root <path>  lint SKILL.md files and their eval corpus
  review packet [options]    collect a ReviewPacket (evidence only, not a gate)
  review gate [options]      explicit fail-closed ReviewGateDecision
  evidence run <run-dir>...  read-only assessment of eval run directories
  evidence audit [options]   read-only audit of evidence documentation citations

Options:
  --help, -h            show help (this or a command-specific help)
  --version, -v         print the local package version

Paths and roots:
  eval forwards --root <path> to scripts/eval.mjs; omitting it preserves the
  legacy installed-root discovery. skill lint requires --root <path>. Relative
  paths resolve from the caller's current directory, exactly as the legacy
  scripts do; use an absolute path when invoking from outside the repository.
  Supported runtime: Node 24 (same as CI).

Boundaries: review packet collects evidence only; review gate is the explicit
fail-closed gate decision; evidence run/audit are read-only assessments, not
gate decisions or permission. The wrapper adds no trust, approval or merge
authority and never rewrites legacy flags or JSON.

Commands not listed above (eval run/compare/inspect, bootstrap, profiles or
activation) are not part of CLI0/CLI1 and exit 2 without running a child.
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

const REVIEW_HELP = `Usage: peritia review <verb> [options]

Verbs:
  packet [options]   collect a ReviewPacket from a git range and spec (evidence only, not a gate)
  gate [options]     compute the explicit fail-closed ReviewGateDecision

Run 'peritia review packet --help' or 'peritia review gate --help' for details.
Other review verbs are not part of CLI1 and exit 2.
`

const REVIEW_PACKET_HELP = `Usage: peritia review packet [options]

Forwarded to scripts/review-packet.mjs unchanged. Collects a ReviewPacket from a
git range, spec and caller-supplied check descriptors; it is evidence collection,
not a gate decision or merge approval. Legacy options: --repo <dir>, --base <rev>,
--head <rev>, --spec <repo-relative-path>, --checks <descriptor-json>,
--receipt <file>, --trusted-producer <name@version>, --created-at <iso>,
--id <packet-id>, --json. Relative paths resolve from the caller's cwd. The
wrapper adds no trust and no filesystem/model/network behavior; check descriptors
are handled by the legacy collector exactly as before. Legacy exit codes remain.
`

const REVIEW_GATE_HELP = `Usage: peritia review gate [options]

Forwarded to scripts/check-review-gate.mjs unchanged. Computes the explicit
fail-closed ReviewGateDecision (allow, deny, incomplete, requires_approval) from
a verified fixture input or packet/findings/verdict files. Legacy options:
--input <fixture.json> or --packet <file> --findings <file> --verdict <file>,
--trusted-producer <name@version>, --authorized-exception <file>, --now <iso>,
--json. Trust comes only from caller-supplied options; the wrapper grants no
trust, approval or merge authority. Legacy exit codes remain (0 valid gate
result, 2 usage/read/JSON error); read-only, no model or network.
`

const EVIDENCE_HELP = `Usage: peritia evidence <verb> [options]

Verbs:
  run <run-dir>...   read-only assessment of eval run directories (not a gate)
  audit [options]    read-only audit of evidence document citations (not a gate)

Run 'peritia evidence run --help' or 'peritia evidence audit --help' for details.
Other evidence verbs are not part of CLI1 and exit 2.
`

const EVIDENCE_RUN_HELP = `Usage: peritia evidence run <run-dir>...

Forwarded to scripts/check-eval-run.mjs unchanged. Read-only assessment of one
or more eval run directories for leaked reads, contamination, lost skill gates,
missing provenance, aborted draws or incomplete runs; it is not a gate decision
or permission. Legacy output and exit codes remain (0 no findings, 1 findings,
2 unreadable run dir). No model or network.
`

const EVIDENCE_AUDIT_HELP = `Usage: peritia evidence audit [options]

Forwarded to scripts/check-evidence.mjs unchanged. Read-only audit of cited run
directories in coverage/matrix docs against the local store; it is an
assessment, not a gate decision or permission. Legacy options: --store <dir>,
--strict, --json. Legacy output and exit codes remain (0 no errors, 1 findings/
strict warning, 2 documents unreadable). No writes, model or network.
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

  if (noun === "review") {
    if (rest.length === 0) return fail("review needs a verb: packet or gate")
    if (rest[0] === "--help" || rest[0] === "-h") return print(REVIEW_HELP)
    const verb = rest[0]
    const args = rest.slice(1)
    if (verb !== "packet" && verb !== "gate") {
      return fail(`unknown review verb '${verb}' (CLI1 supports packet and gate only)`)
    }
    if (args.includes("--help") || args.includes("-h")) {
      return print(verb === "packet" ? REVIEW_PACKET_HELP : REVIEW_GATE_HELP)
    }
    const exit = await forward(verb === "packet" ? REVIEW_PACKET_SCRIPT : REVIEW_GATE_SCRIPT, args)
    if (exit !== null) process.exitCode = exit
    return
  }

  if (noun === "evidence") {
    if (rest.length === 0) return fail("evidence needs a verb: run or audit")
    if (rest[0] === "--help" || rest[0] === "-h") return print(EVIDENCE_HELP)
    const verb = rest[0]
    const args = rest.slice(1)
    if (verb !== "run" && verb !== "audit") {
      return fail(`unknown evidence verb '${verb}' (CLI1 supports run and audit only)`)
    }
    if (args.includes("--help") || args.includes("-h")) {
      return print(verb === "run" ? EVIDENCE_RUN_HELP : EVIDENCE_AUDIT_HELP)
    }
    const exit = await forward(verb === "run" ? CHECK_EVAL_RUN_SCRIPT : CHECK_EVIDENCE_SCRIPT, args)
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
