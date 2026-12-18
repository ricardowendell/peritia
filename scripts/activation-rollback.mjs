#!/usr/bin/env node
// activation-rollback.mjs — thin CLI for drift-refusing project-local
// activation rollback (SPEC-0176).
//
// Reads the project apply receipt/backup/journal, verifies every applied
// managed target still matches its postimage, removes only links created by
// that apply and restores only replaced managed preimages, then updates the
// receipt to rolled_back and finalizes the durable journal. Incomplete or
// interrupted transaction journals are observed target-by-target and reconciled
// safely only for targets matching preimage/applied postimage; ambiguous,
// unexpected or unreadable state is refused as recovery-required with zero
// removals. Missing/drifted/unsafe targets are refused with zero removals; a
// repeat rollback/recovery is an idempotent no-op. No shell, model, network or
// global mutation.

import {
  ActivationInputError,
  formatRollbackText,
  runActivationRollback,
} from "./lib/activation-io.mjs"

const USAGE = `Usage: node scripts/activation-rollback.mjs [options]

Roll back the latest applied project-local activation transaction recorded in
.peritia/activation/receipt.json, backup.json and journal.json. Verifies every
touched target still matches the applied postimage before changing anything,
removes only applied created symlinks, restores only replaced managed
preimages, updates the receipt to rolled_back and finalizes the journal.
Interrupted transactions (incomplete journal after process termination during
apply or rollback) are observed from journal+backup+actual target state:
matching targets are reconciled/restored safely, already-restored state is a
verified no-op, and ambiguous/unexpected/unreadable targets are reported as
explicit recovery-required with expected vs observed state, affected targets,
errors and next steps without touching them. Prior applied rollback ownership
restored by a failed new apply is rolled back/continued. Drift/missing/
incomplete-required/unsafe state is refused with zero removals. On failure,
compensation targets observed state and reports verified prior-state recovery
or recovery-required (never claims reversion from attempted writes). Never
follows symlinked state or host roots outside the project, never removes
unmanaged/unknown/unexpected entries, never touches global/personal roots, a
shell, a model or the network. A repeat rollback/recovery is an idempotent
no-op. Durability uses the journal's file+directory fsync/atomic rename where
supported (process termination vs power-loss limits documented); no locking or
concurrency serialization exists yet.

Options:
  --project <dir>        project root (default cwd)
  --profile <path>       profile JSON (default <project>/.peritia/profile.json)
  --skills <dir>         skills directory (default <repo>/skills)
  --skills-index <path>  skills.index.json (default <repo>/skills.index.json)
  --created-at <iso>     deterministic rollback receipt timestamp (optional)
  --json                 deterministic JSON output
  --help, -h             show this help and exit 0

Exit codes:
  0  rolled back or idempotent no-op
  1  refused (missing receipt/backup, non-applied receipt, drift, unsafe path,
     failed preimage, incomplete journal/recovery-required) or rollback
     failure (verified recovery or recovery-required; inspect recovery facts
     on exit 1)
  2  usage, read or parse error, malformed receipt/backup, or invalid --created-at
`

class UsageError extends Error {}

function parseArgs(argv) {
  const options = {
    project: null,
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
    } else if (arg === "--json") {
      options.json = true
    } else if (arg === "--project") {
      options.project = takeValue(i, arg)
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
      process.stderr.write(`activation-rollback: ${error.message}\n\n${USAGE}`)
      return 2
    }
    throw error
  }
  if (options.help) {
    process.stdout.write(USAGE)
    return 0
  }
  try {
    const result = await runActivationRollback(options)
    if (options.json) process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
    else process.stdout.write(formatRollbackText(result))
    return result.status === "rolled_back" || result.status === "noop" ? 0 : 1
  } catch (error) {
    if (error instanceof ActivationInputError || error instanceof UsageError) {
      process.stderr.write(`activation-rollback: ${error.message}\n`)
      return 2
    }
    process.stderr.write(`activation-rollback: ${error?.message ?? error}\n`)
    return 2
  }
}

try {
  process.exitCode = await main(process.argv.slice(2))
} catch (error) {
  process.stderr.write(`activation-rollback: ${error?.message ?? error}\n`)
  process.exitCode = 2
}
