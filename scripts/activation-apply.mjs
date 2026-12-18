#!/usr/bin/env node
// activation-apply.mjs — thin CLI for explicit authorized project-local
// activation apply (SPEC-0176).
//
// Parses argv, delegates observation/transaction/formatting to
// `scripts/lib/activation-io.mjs` (which uses the pure model in
// `src/capabilities/profiles/activation.ts`), prints deterministic text or
// JSON and maps outcomes to exit codes. No shell, model, network or global
// mutation.

import {
  ActivationInputError,
  formatApplyText,
  runActivationApply,
} from "./lib/activation-io.mjs"

const USAGE = `Usage: node scripts/activation-apply.mjs [options]

Apply an explicitly authorized Capability profile v1 activation plan to
project-local native host roots only (.opencode/skills, .github/skills,
.claude/skills). Requires the exact plan digest and --yes. Writes an atomic
preimage backup (.peritia/activation/backup.json) before any mutation, creates
or replaces only managed links via temp+rename, writes an atomic apply receipt
(.peritia/activation/receipt.json), and on failure attempts compensation only
on targets matching the produced state and observes actual per-target state:
it reports verified restoration only when every touched target matches its
expected preimage, otherwise recovery-required/partial with expected vs
observed state, affected targets and next steps. Never claims restoration from
attempted writes, never overwrites/removes unexpected/unmanaged entries, never
touches global/personal roots, a shell, a model or the network. Repeat apply
with a matching applied postimage is an idempotent no-op; skip/preserve-only
plans write nothing. No durable crash journal, fsync durability or locking.

Options:
  --project <dir>        project root (default cwd)
  --plan-digest <sha256:...>  exact digest of the plan being applied (required)
  --yes                  explicit approval of the exact plan digest (required)
  --profile <path>       profile JSON (default <project>/.peritia/profile.json)
  --skills <dir>         skills directory (default <repo>/skills)
  --skills-index <path>  skills.index.json (default <repo>/skills.index.json)
  --created-at <iso>     deterministic receipt/backup timestamp (optional)
  --json                 deterministic JSON output
  --help, -h             show this help and exit 0

Exit codes:
  0  applied or idempotent/skip-only no-op
  1  refused (stale/mismatched digest, missing approval, blocking/conflict,
     unsafe path, drift/unreadable source) or apply failure (verified
     restoration or recovery-required; inspect recovery facts on exit 1)
  2  usage, read or parse error, or invalid --created-at
`

class UsageError extends Error {}

function parseArgs(argv) {
  const options = {
    project: null,
    planDigest: null,
    yes: false,
    profile: null,
    skills: null,
    skillsIndex: null,
    createdAt: null,
    json: false,
    help: false,
  }
  const takeValue = (index, flag) => {
    const value = argv[index + 1]
    if (value === undefined || value.startsWith("--")) {
      throw new UsageError(`${flag} requires a value`)
    }
    return value
  }
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === "--help" || arg === "-h") {
      options.help = true
    } else if (arg === "--yes") {
      options.yes = true
    } else if (arg === "--json") {
      options.json = true
    } else if (arg === "--project") {
      options.project = takeValue(i, arg)
      i += 1
    } else if (arg === "--plan-digest") {
      options.planDigest = takeValue(i, arg)
      i += 1
    } else if (arg === "--profile") {
      options.profile = takeValue(i, arg)
      i += 1
    } else if (arg === "--skills") {
      options.skills = takeValue(i, arg)
      i += 1
    } else if (arg === "--skills-index") {
      options.skillsIndex = takeValue(i, arg)
      i += 1
    } else if (arg === "--created-at") {
      options.createdAt = takeValue(i, arg)
      i += 1
    } else if (arg.startsWith("-")) {
      throw new UsageError(`unknown option ${arg}`)
    } else {
      throw new UsageError(`unexpected argument ${arg}`)
    }
  }
  return options
}

async function main(argv) {
  let options
  try {
    options = parseArgs(argv)
  } catch (error) {
    if (error instanceof UsageError) {
      process.stderr.write(`activation-apply: ${error.message}\n\n${USAGE}`)
      return 2
    }
    throw error
  }
  if (options.help) {
    process.stdout.write(USAGE)
    return 0
  }
  try {
    const result = await runActivationApply(options)
    if (options.json) process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
    else process.stdout.write(formatApplyText(result))
    return result.status === "applied" || result.status === "noop" ? 0 : 1
  } catch (error) {
    if (error instanceof ActivationInputError || error instanceof UsageError) {
      process.stderr.write(`activation-apply: ${error.message}\n`)
      return 2
    }
    process.stderr.write(`activation-apply: ${error?.message ?? error}\n`)
    return 2
  }
}

try {
  process.exitCode = await main(process.argv.slice(2))
} catch (error) {
  process.stderr.write(`activation-apply: ${error?.message ?? error}\n`)
  process.exitCode = 2
}
