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
.claude/skills). Requires the exact plan digest and --yes. Holds a minimal
cooperative exclusive project-local lock at .peritia/activation/lock/owner.json
(versioned owner metadata token/pid/timestamps, atomic exclusive mkdir create,
released only for this invocation's own token in a finally path) across
observation, durable journal/reconciliation, mutations and compensation. A
live, unreadable, malformed, unknown-version or unsafe held lock refuses with
exit 1 and zero writes; a verified stale lock (owner liveness/dead pid, same
host, matching token) is reclaimed with atomic rename claim/recheck/restore so
a concurrent new live lock or reclaimer is never silently removed; unknown
liveness/permission errors fail closed as held and no automatic retry is
attempted. Plan-only activation plan and read-only peritia doctor do not take
the lock or mutate state. Before any mutation writes a bounded durable intent
journal (.peritia/activation/journal.json: kind/schema version/phase/ordered
operation expectations/digest) and the preimage backup
(.peritia/activation/backup.json) using same-directory temp, file fsync, atomic
rename and parent-directory fsync where supported; if that durability cannot be
established it fails closed before mutation. Immediately before every mutation,
unlink, rename, state/backup/journal/receipt write and each compensation step
it revalidates the full ancestor path chain (lstat/realpath containment inside
the exact project root, no symlink ancestor escape) and exact target state;
create-link uses exclusive no-clobber symlink creation (EEXIST refuses rather
than overwriting); replace/rollback restore revalidate the verified managed
state immediately before atomic temp+rename (rename/unlink remain unconditional
so a hostile same-user process racing the final instant is a documented
residual TOCTOU limit). Any parent swap, symlink escape, target appearance/
change/drift, unmanaged/conflicting entry, unreadable state or unsupported
no-clobber semantics fails closed without outside/unmanaged overwrite or
recursive deletion, reporting expected/observed facts and recovery-required
next steps. Writes an apply receipt (.peritia/activation/receipt.json, schema
1.0.0), and on failure attempts compensation only on targets matching the
produced state and observes actual state of every transaction target: verified
restoration is reported only when every touched target matches its expected
preimage, otherwise recovery-required with expected/observed state, affected
targets, deduplicated errors and next steps. When applying over an existing
applied receipt/backup, a verified failure restores the prior receipt/backup
(prior rollback ownership preserved); a recovery-required failure preserves the
prior data in the journal. An incomplete/interrupted journal is detected and
refused (exit 1) with no new mutation and no automatic retry; run the existing
rollback command to reconcile. Never claims restoration from attempted writes,
never overwrites/removes unexpected/unmanaged entries, never touches
global/personal roots, a shell, a model or the network. Repeat apply with a
matching applied postimage is an idempotent no-op; skip/preserve-only plans
write nothing. Durability covers ordered visibility/process termination on
filesystems that honor file+directory fsync and atomic rename; power-loss
durability is not claimed on unsupported filesystems/platforms. Supported
lock/revalidation scope is POSIX macOS/Linux local project filesystems: no
NFS/network/distributed, cross-user, global/personal-root lock or sandbox/PKI
claim, and a malicious same-user process that ignores the cooperative lock or
races outside it is not defended against.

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
  1  refused (lock-busy/lock-malformed/lock-incompatible/lock-unsafe/
     lock-unreadable, stale/mismatched digest, missing approval,
     blocking/conflict, unsafe path, drift/unreadable source, revalidation/
     race refusal, incomplete journal/recovery required) or apply failure
     (verified restoration or recovery-required; inspect recovery facts on
      exit 1)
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
