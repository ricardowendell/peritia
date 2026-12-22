// evidence-review-ready.mjs — read-only composition for the deterministic
// review-ready projection over an existing exported evidence bundle plus
// explicit current facts (SPEC-0225 / #119 EV3 final follow-up slice).
//
// Reuses the bounded bundle adapter in src/adapters/evidence/bundle-io.ts
// (existing inspection/containment/current parsing path) and the pure
// strict-TS projection in src/capabilities/evidence/review-ready.ts. Strictly
// read-only: never extracts, executes, writes, initializes a store, follows
// untrusted paths/symlinks, observes git/checks implicitly, calls a model or
// network, or exposes a new `peritia` CLI verb/option/contract.

import {
  REVIEW_READY_CONTRACT_VERSION,
  REVIEW_READY_SCHEMA,
} from "../../src/capabilities/evidence/review-ready.ts"
import { reviewReadyEvidenceBundle } from "../../src/adapters/evidence/bundle-io.ts"

export const EVIDENCE_REVIEW_READY_USAGE = `Usage: node scripts/evidence-review-ready.mjs --bundle <path> [--current <file>] [--json] [--help]

Read-only deterministic review-ready projection over an existing exported
evidence bundle and explicit current facts. Never extracts, executes, writes,
initializes a store, reads .peritia/evidence, follows untrusted paths/symlinks,
observes git/checks implicitly, calls a model/network or grants approval,
current eligibility, an enforced gate allow or merge authority. Output is
assessment data only (authorization none; enforce_eligible false).

Options:
  --bundle <path>      existing exported bundle directory, resolved from cwd (required)
  --current <file>     explicit current-facts JSON in the existing evidence-context input shape
  --json               deterministic JSON output (schema ${REVIEW_READY_SCHEMA})
  --help, -h           show help

Schema: ${REVIEW_READY_SCHEMA} (contract ${REVIEW_READY_CONTRACT_VERSION}).

Exit codes:
  0  projection emitted with zero findings, zero invalidation reasons,
     conservative_rerun_required false and every obligation recorded-pass (or
     no obligations); informational manifest unknown/omission metadata that
     leaves required obligations recorded-pass and rerun false stays data
  1  projection emitted with any sorted finding (including
     embedded_receipt_claim_mismatch and unsupported-version/integrity
     findings), any invalidation reason, conservative_rerun_required true or
     any obligation disposition other than recorded-pass (including missing or
     malformed bundle-manifest.json or invalid artifacts inside an existing
     bundle directory)
  2  usage error (unknown/duplicate option, missing value, positional
     argument), unreadable/missing bundle path, unreadable/malformed/invalid
     --current input or an internal read failure that prevents emitting a
     structured projection; stderr only, no projection emitted
`

function failure(message) {
  return {
    exitCode: 2,
    stdout: "",
    stderr: `evidence-review-ready: ${message}\n`,
  }
}

export function runEvidenceReviewReadyCli(argv, { cwd = process.cwd() } = {}) {
  if (!Array.isArray(argv)) return failure("invalid argument list")
  if (argv.includes("--help") || argv.includes("-h")) {
    return { exitCode: 0, stdout: EVIDENCE_REVIEW_READY_USAGE, stderr: "" }
  }
  const options = {
    bundle: null,
    current: null,
    json: false,
  }
  const seen = new Set()
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (arg === "--json") {
      if (seen.has(arg)) return failure(`duplicate option '${arg}'`)
      seen.add(arg)
      options.json = true
      continue
    }
    if (arg === "--bundle" || arg === "--current") {
      if (seen.has(arg)) return failure(`duplicate option '${arg}'`)
      seen.add(arg)
      const raw = argv[index + 1]
      if (raw === undefined || raw.startsWith("--")) return failure(`${arg} requires a value`)
      index += 1
      if (arg === "--bundle") options.bundle = raw
      else options.current = raw
      continue
    }
    if (arg.startsWith("-")) return failure(`unknown option '${arg}'`)
    return failure(`unexpected argument '${arg}'`)
  }
  if (options.bundle === null) return failure("--bundle <path> is required")
  try {
    const result = reviewReadyEvidenceBundle({
      bundlePath: options.bundle,
      cwd,
      currentFile: options.current,
    })
    if (!result.ok) return failure(result.error.message)
    return {
      exitCode: result.exit_code,
      stdout: options.json ? result.json : result.markdown,
      stderr: "",
    }
  } catch (error) {
    return failure(error && typeof error.message === "string" ? error.message : "unexpected error")
  }
}
