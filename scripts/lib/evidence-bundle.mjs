// evidence-bundle.mjs — composition for portable evidence bundle export and
// read-only inspection (SPEC-0223 / ADR-0015).
//
// Composition only: argument parsing/validation for the thin CLI plus reuse of
// the bounded effect adapter (src/adapters/evidence/bundle-io.ts) and pure
// contract/rendering (src/capabilities/evidence/bundle.ts). It adds no store,
// schema, dependency, authority or trust. Export is an explicit caller write;
// inspection is strictly read-only. Deterministic JSON uses the documented
// `peritia/evidence-bundle-result/1` contract and text uses stable ordered
// sections/counts.

import {
  BUNDLE_RESULT_SCHEMA,
  bundleErrorResult,
  emptyBundleCurrent,
  renderBundleResult,
} from "../../src/capabilities/evidence/bundle.ts"
import {
  exportEvidenceBundle,
  inspectEvidenceBundle,
} from "../../src/adapters/evidence/bundle-io.ts"

const USAGE = `Usage: node scripts/evidence-bundle.mjs <verb> [options]

Portable evidence directory bundles over the project-local evidence store.
Export is an explicit write that copies only store-manifest-referenced evidence
and necessary artifacts into a new directory with staged atomic no-clobber
publication; inspection is strictly read-only, never extracts/executes/writes,
and never grants eligibility, approval or authority.

Verbs:
  export --run <id> --output <path> [--project <dir>] [--json]
      Explicit export of one stored run to a new directory bundle (refuses any
      existing output path; no overwrite; versioned 1.0.0 manifest). No
      sensitive-inclusion flag exists; raw logs/transcripts/source/secrets are
      excluded by default.
  inspect-bundle <path> [--current <file>] [--json]
      Read-only inspection of a portable evidence bundle: validates version
      1.0.0, schema, containment, duplicates/conflicts, bounded size/count,
      digests and lineage, preserves provenance/omissions/unknowns and compares
      only explicitly supplied current facts.

Options:
  --run <id>           stored run id (export required)
  --output <path>      new output directory, resolved from cwd (export required)
  --project <dir>      explicit project root (export; defaults to read-only cwd)
  --current <file>     explicit current facts JSON (inspect-bundle only)
  --json               deterministic JSON result (schema peritia/evidence-bundle-result/1)
  --help, -h           show help

Exit codes:
  export: 0 exported; 1 refused/finding (missing/corrupt/incomplete/unsupported
          source, existing output/conflict/unsafe path, partial/recovery-required);
          2 usage/parse error.
  inspect-bundle: 0 valid/no findings (explicit omissions/unknowns are data);
          1 findings (missing/tampered/corrupt/duplicate/conflict/unsupported
          version/path/size/lineage/current mismatch); 2 usage/read/parse error.
`

export const EVIDENCE_BUNDLE_USAGE = USAGE

export const EVIDENCE_EXPORT_USAGE = `Usage: peritia evidence export --run <id> --output <path> [--project <dir>] [--json]

Explicit export of one stored run from the project-local evidence store to a
new directory bundle. --run and --output are required; --project defaults to the
same read-only project-root resolution as the evidence queries (no global
fallback); --output resolves from cwd and any existing path is refused. Export
copies only allowlisted store-manifest-referenced packet/receipt artifacts and
the source store manifest byte-for-byte with a versioned 1.0.0 bundle manifest,
staged in a same-parent temporary directory with per-file fsync and atomic
no-clobber publication (parent-directory fsync where supported; fail closed
when durability cannot be established; partial bundles are never claimed
complete and recovery-required/cleanup diagnostics are reported). No inclusion
flag exists: raw logs, transcripts, source contents, credentials and secrets are
excluded by default and best-effort leak/redaction checks refuse credential-like
content (not a DLP guarantee). Preserves original provenance, digests, labels
and explicit omissions/unknowns; never mutates the source store or paths outside
the authorized output. JSON schema peritia/evidence-bundle-result/1. Exit 0
exported, 1 refused/finding/partial/recovery-required, 2 usage/parse error.
`

export const EVIDENCE_INSPECT_BUNDLE_USAGE = `Usage: peritia evidence inspect-bundle <path> [--current <file>] [--json]

Read-only inspection of a portable evidence bundle directory. <path> is
required; optional --current <file> supplies explicit current facts in the
existing evidence-context input shape (no implicit git/collector/check
observation; absent current facts leave applicability/staleness unknown).
Validates manifest schema/version 1.0.0, path containment, duplicate/conflicting
entries, bounded size/count, exact-byte and canonical-json digests, receipt and
packet validity and lineage. Reports original provenance, omissions, unknowns
and explicit unknown/omitted/stale/mismatched/unsupported/tampered findings;
never extracts, executes, writes, calls a model/network or follows untrusted
paths/symlinks. Integrity, recorded provenance/applicability and authorization
status are distinct; a valid or copied bundle is never trusted, current-eligible
or approved. JSON schema peritia/evidence-bundle-result/1. Exit 0 valid/no
findings (explicit omissions/unknowns are data), 1 findings, 2 usage/read/parse
error.
`

const EXPORT_VALUE_OPTIONS = new Map([
  ["--run", "run"],
  ["--output", "output"],
  ["--project", "project"],
])

const INSPECT_VALUE_OPTIONS = new Map([["--current", "current"]])

function failure(error) {
  return error && typeof error.message === "string" ? error.message : "unexpected error"
}

function parseArgv(verb, args) {
  const options = {
    run: null,
    output: null,
    project: null,
    current: null,
    json: false,
  }
  const positionals = []
  const seen = new Set()
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index]
    if (arg === "--json") {
      if (verb !== "export" && verb !== "inspect-bundle") {
        return { ok: false, error: `unknown option '${arg}' for evidence-bundle` }
      }
      if (seen.has(arg)) return { ok: false, error: `duplicate option '${arg}'` }
      seen.add(arg)
      options.json = true
      continue
    }
    if (arg.startsWith("-")) {
      const valueName =
        verb === "export" ? EXPORT_VALUE_OPTIONS.get(arg) : verb === "inspect-bundle" ? INSPECT_VALUE_OPTIONS.get(arg) : undefined
      if (valueName === undefined) {
        return { ok: false, error: `unknown option '${arg}' for evidence ${verb}` }
      }
      if (seen.has(arg)) return { ok: false, error: `duplicate option '${arg}'` }
      seen.add(arg)
      const raw = args[index + 1]
      if (raw === undefined || raw.startsWith("--")) {
        return { ok: false, error: `${arg} requires a value` }
      }
      index += 1
      if (valueName === "run") options.run = raw
      else if (valueName === "output") options.output = raw
      else if (valueName === "project") options.project = raw
      else if (valueName === "current") options.current = raw
      continue
    }
    if (verb !== "inspect-bundle") {
      return { ok: false, error: `unexpected argument '${arg}' for evidence ${verb}` }
    }
    positionals.push(arg)
  }
  if (positionals.length > 1) {
    return { ok: false, error: `unexpected argument '${positionals[1]}' for evidence inspect-bundle` }
  }
  if (verb === "export") {
    if (options.run === null) return { ok: false, error: "export requires --run <id>" }
    if (options.output === null) return { ok: false, error: "export requires --output <path>" }
  } else {
    if (positionals.length === 0) return { ok: false, error: "inspect-bundle requires <path>" }
  }
  return { ok: true, options, positionals }
}

function errorOutcome(verb, json, code, message) {
  if (json) {
    const result = bundleErrorResult(verb, code, message)
    return {
      exitCode: 2,
      stdout: renderBundleResult(result, "json"),
      stderr: "",
    }
  }
  return {
    exitCode: 2,
    stdout: "",
    stderr: `evidence-bundle: ${message}\n`,
  }
}

export function runEvidenceBundleCli(argv, { cwd = process.cwd() } = {}) {
  if (!Array.isArray(argv) || argv.length === 0) {
    return errorOutcome("export", false, "missing_verb", "missing verb (expected export or inspect-bundle)")
  }
  const first = argv[0]
  if (first === "--help" || first === "-h") {
    return { exitCode: 0, stdout: USAGE, stderr: "" }
  }
  if (first !== "export" && first !== "inspect-bundle") {
    const json = argv.includes("--json")
    return errorOutcome(
      "export",
      json,
      "unknown_verb",
      `unknown verb '${first}' (expected export or inspect-bundle)`,
    )
  }
  const verb = first
  const args = argv.slice(1)
  if (args.includes("--help") || args.includes("-h")) {
    return {
      exitCode: 0,
      stdout: verb === "export" ? EVIDENCE_EXPORT_USAGE : EVIDENCE_INSPECT_BUNDLE_USAGE,
      stderr: "",
    }
  }
  const parsed = parseArgv(verb, args)
  if (!parsed.ok) {
    const wantsJson = args.includes("--json")
    return errorOutcome(verb, wantsJson, "usage_error", parsed.error)
  }
  try {
    if (verb === "export") {
      const result = exportEvidenceBundle({
        project: parsed.options.project,
        cwd,
        runId: parsed.options.run,
        output: parsed.options.output,
      })
      if (result.exit_code === 2) {
        return errorOutcome(
          "export",
          parsed.options.json,
          result.error?.code ?? "error",
          result.error?.message ?? "usage error",
        )
      }
      return {
        exitCode: result.exit_code,
        stdout: renderBundleResult(result, parsed.options.json ? "json" : "text"),
        stderr: "",
      }
    }
    const result = inspectEvidenceBundle({
      bundlePath: parsed.positionals[0],
      cwd,
      currentFile: parsed.options.current,
    })
    if (result.exit_code === 2) {
      return errorOutcome(
        "inspect-bundle",
        parsed.options.json,
        result.error?.code ?? "error",
        result.error?.message ?? "usage/read/parse error",
      )
    }
    return {
      exitCode: result.exit_code,
      stdout: renderBundleResult(result, parsed.options.json ? "json" : "text"),
      stderr: "",
    }
  } catch (error) {
    return errorOutcome(verb, parsed.options.json, "unexpected_error", failure(error))
  }
}

export {
  exportEvidenceBundle,
  inspectEvidenceBundle,
  renderBundleResult,
  BUNDLE_RESULT_SCHEMA,
  emptyBundleCurrent,
}
