// evidence-assurance.mjs — read-only composition for the deterministic
// assurance projection over existing evidence-context query results
// (SPEC-0224 / #119 EV3 follow-up).
//
// Reuses the existing read-only `queryEvidence` pending/context composition
// with identical explicit-current/root/filter handling; asks the context query
// for its maximum source cap so projection-owned `--max-bytes` truncation is
// never pre-empted below the requested projection bound. Strictly read-only:
// never initializes/writes `.peritia`, caches, executes checks, observes git,
// calls a model/network or exposes a new `peritia` CLI verb/option.

import {
  ASSURANCE_AUTHORIZATION,
  ASSURANCE_PROJECTION_CONTRACT_VERSION,
  ASSURANCE_PROJECTION_SCHEMA,
  DEFAULT_ASSURANCE_MAX_BYTES,
  MAX_CONTEXT_CAP,
  buildAssuranceProjection,
} from "../../src/capabilities/evidence/assurance-projection.ts"
import { queryEvidence } from "./evidence-context.mjs"

export const EVIDENCE_ASSURANCE_USAGE = `Usage: node scripts/evidence-assurance.mjs [--project <dir>] [--current <file>] [--run <id>] [--spec <id>] [--task <id>] [--obligation <id>] [--predicate <id>] [--max-bytes <n>] [--json] [--help]

Deterministic read-only assurance projection over the existing evidence
pending/context queries. Never initializes or writes .peritia, executes checks,
observes git/collector facts implicitly, calls a model/network or adds a
peritia CLI verb; results are query-only assessment data, never approval, an
enforced gate allow, eligibility or merge authority.

Options:
  --project <dir>      explicit project root (default cwd through read-only root observation)
  --current <file>     explicit current subject/policy/spec/authority/time JSON
  --run <id>           run id filter
  --spec <id>          packet spec id filter
  --task <id>          obligation task filter
  --obligation <id>    obligation id filter
  --predicate <id>     predicate id filter
  --max-bytes <n>      bound on the projection's own JSON or Markdown output
                       (positive integer up to ${MAX_CONTEXT_CAP}; default ${DEFAULT_ASSURANCE_MAX_BYTES})
  --json               deterministic JSON output (default deterministic Markdown)
  --help, -h           show help

Schema: ${ASSURANCE_PROJECTION_SCHEMA} (contract ${ASSURANCE_PROJECTION_CONTRACT_VERSION}).
Authorization: ${ASSURANCE_AUTHORIZATION}.

Exit codes: 0 projection completed with an empty merged findings list
(explicit unknown/stale/pending/omitted states are data); 1 merged findings are
non-empty (including missing_obligations for a present empty store with no
obligations/required checks) while still emitting the projection; 2 usage/read/
parse error (no partial projection). No exit is approval, eligibility or an
enforced gate allow.
`

const VALUE_OPTIONS = new Set([
  "--project",
  "--current",
  "--run",
  "--spec",
  "--task",
  "--obligation",
  "--predicate",
  "--max-bytes",
])

function fail(message) {
  return {
    exitCode: 2,
    stdout: "",
    stderr: `evidence-assurance: ${message}\n`,
  }
}

function queryFailure(outcome) {
  const raw =
    outcome && typeof outcome.stderr === "string" && outcome.stderr.trim().length > 0
      ? outcome.stderr.trim()
      : "evidence query failed"
  const message = raw.replace(/^evidence-context:\s*/, "")
  return fail(message)
}

function parseMaxBytes(raw, maxBytesAllowed) {
  if (!/^\d+$/.test(raw)) {
    return { ok: false, error: `--max-bytes must be an integer between 1 and ${maxBytesAllowed}` }
  }
  const value = Number(raw)
  if (!Number.isSafeInteger(value) || value < 1 || value > maxBytesAllowed) {
    return { ok: false, error: `--max-bytes must be an integer between 1 and ${maxBytesAllowed}` }
  }
  return { ok: true, value }
}

export function runEvidenceAssuranceCli(argv, { cwd = process.cwd() } = {}) {
  if (!Array.isArray(argv)) return fail("invalid argument list")
  if (argv.includes("--help") || argv.includes("-h")) {
    return { exitCode: 0, stdout: EVIDENCE_ASSURANCE_USAGE, stderr: "" }
  }
  const options = {
    project: null,
    currentFile: null,
    run: null,
    spec: null,
    task: null,
    obligation: null,
    predicate: null,
    maxBytes: DEFAULT_ASSURANCE_MAX_BYTES,
    json: false,
  }
  const seen = new Set()
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (arg === "--json") {
      if (seen.has(arg)) return fail(`duplicate option '${arg}'`)
      seen.add(arg)
      options.json = true
      continue
    }
    if (arg.startsWith("-")) {
      if (!VALUE_OPTIONS.has(arg)) return fail(`unknown option '${arg}'`)
      if (seen.has(arg)) return fail(`duplicate option '${arg}'`)
      seen.add(arg)
      const raw = argv[index + 1]
      if (raw === undefined || raw.startsWith("--")) return fail(`${arg} requires a value`)
      index += 1
      if (arg === "--max-bytes") {
        const parsed = parseMaxBytes(raw, MAX_CONTEXT_CAP)
        if (!parsed.ok) return fail(parsed.error)
        options.maxBytes = parsed.value
      } else if (arg === "--project") options.project = raw
      else if (arg === "--current") options.currentFile = raw
      else if (arg === "--run") options.run = raw
      else if (arg === "--spec") options.spec = raw
      else if (arg === "--task") options.task = raw
      else if (arg === "--obligation") options.obligation = raw
      else if (arg === "--predicate") options.predicate = raw
      continue
    }
    return fail(`unexpected argument '${arg}'`)
  }

  const common = {
    project: options.project,
    currentFile: options.currentFile,
    run: options.run,
    spec: options.spec,
    task: options.task,
    obligation: options.obligation,
    predicate: options.predicate,
    cwd,
    json: true,
  }
  const pendingOutcome = queryEvidence({ ...common, verb: "pending" })
  if (!pendingOutcome.ok) return queryFailure(pendingOutcome)
  const contextOutcome = queryEvidence({
    ...common,
    verb: "context",
    maxBytes: MAX_CONTEXT_CAP,
  })
  if (!contextOutcome.ok) return queryFailure(contextOutcome)

  try {
    const built = buildAssuranceProjection(
      { pending: pendingOutcome.result, context: contextOutcome.result },
      { maxBytes: options.maxBytes },
    )
    return {
      exitCode: built.exitCode,
      stdout: options.json ? built.json : built.markdown,
      stderr: "",
    }
  } catch (error) {
    return fail(error && typeof error.message === "string" ? error.message : "unexpected error")
  }
}
