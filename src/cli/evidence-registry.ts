// evidence-registry.ts — single typed definition of the read-only evidence
// command family (SPEC-0209 / ADR-0011).
//
// The registry owns the eight verb names, option arity, frozen help text,
// forwarding target/argv prefix and effect class for `peritia evidence run`,
// `audit`, `status`, `list`, `show`, `explain`, `pending` and `context`, plus
// the noun help/missing/unknown-verb diagnostics. It performs no I/O, imports
// no runtime dependency and owns no domain, process, filesystem, network, model
// or trust policy. bin/peritia.mjs routes the noun lazily through src/cli/main.ts.

export const CHECK_EVAL_RUN_SCRIPT = "scripts/check-eval-run.mjs"
export const CHECK_EVIDENCE_SCRIPT = "scripts/check-evidence.mjs"
export const EVIDENCE_CONTEXT_SCRIPT = "scripts/evidence-context.mjs"
export const EVIDENCE_BUNDLE_SCRIPT = "scripts/evidence-bundle.mjs"

export const EVIDENCE_MISSING_VERB_MESSAGE =
  "evidence needs a verb: run, audit, status, list, show, explain, pending, context, export or inspect-bundle"

export type EvidenceValueOption = {
  readonly kind: "value"
  readonly flag: string
  readonly valueName: string
}

export type EvidenceSwitchOption = {
  readonly kind: "switch"
  readonly flag: string
}

export type EvidenceOptionDefinition = EvidenceValueOption | EvidenceSwitchOption

export const EVIDENCE_HELP = `Usage: peritia evidence <verb> [options]

Verbs:
  run <run-dir>...   read-only assessment of eval run directories (not a gate)
  audit [options]    read-only audit of evidence document citations (not a gate)
  status [options]   read-only project-local store/run status and required unknowns
  list [options]     read-only stored-run listing with stable ids/filters/limits
  show [options]     read-only detail for one stored run (--run required)
  explain [options]  read-only bidirectional obligation/binding/predicate/receipt trace (--run required)
  pending [options]  read-only pending obligations over explicit AC/OB/REASONS obligations and approved manual bindings
  context [options]  read-only bounded handover context with deterministic byte/character cap
  export [options]   explicit export of one stored run to a new directory bundle (write)
  inspect-bundle <path> [options]  read-only inspection of a portable evidence bundle

Run 'peritia evidence <verb> --help' for options. The family is mixed: the
existing run/audit commands and the status/list/show/explain/pending/context and
inspect-bundle verbs are read-only; export is the single explicit write that
copies allowlisted evidence into a new directory bundle with no overwrite,
staged atomic publication and no sensitive-inclusion flag. Queries never write,
initialize, execute checks, call a model/network or grant approval; missing
store and absent current subject/policy/required predicates/trusted producers/
exceptions/authority/now stay explicit unknown/ineligible. Results are
assessment data only and never approval or an enforced gate allow. Exit 0
completed/no findings (unknown/stale/pending/omissions are explicit data), 1
explicit findings/missing/corrupt/invalid/refused, 2 usage/read/parse error. The
existing evidence run/audit behavior, args and exits are unchanged. Other
evidence verbs exit 2 without a child.
`

export const EVIDENCE_RUN_HELP = `Usage: peritia evidence run <run-dir>...

Forwarded to scripts/check-eval-run.mjs unchanged. Read-only assessment of one
or more eval run directories for leaked reads, contamination, lost skill gates,
missing provenance, aborted draws or incomplete runs; it is not a gate decision
or permission. Legacy output and exit codes remain (0 no findings, 1 findings,
2 unreadable run dir). No model or network.
`

export const EVIDENCE_AUDIT_HELP = `Usage: peritia evidence audit [options]

Forwarded to scripts/check-evidence.mjs unchanged. Read-only audit of cited run
directories in coverage/matrix docs against the local store; it is an
assessment, not a gate decision or permission. Legacy options: --store <dir>,
--strict, --json. Legacy output and exit codes remain (0 no errors, 1 findings/
strict warning, 2 documents unreadable). No writes, model or network.
`

export const EVIDENCE_STATUS_HELP = `Usage: peritia evidence status [--project <dir>] [--current <file>] [--json]

Read-only status over the project-local evidence store (.peritia/evidence) and
explicit current context; forwards no writes, initialization, check execution,
model or network. Reports store presence/empty, per-run states, counts and
required unknowns. Absent current subject/policy/spec/trusted producers/
required checks/exceptions/now stays unknown/ineligible. Exit 0 query completed
(unknown/stale/pending states are explicit data), 1 explicit findings/missing/
corrupt/invalid, 2 usage/read/parse error. Never approval or an enforced gate
allow.
`

export const EVIDENCE_LIST_HELP = `Usage: peritia evidence list [--project <dir>] [--run <run-id>] [--spec <id>] [--limit <n>] [--json]

Read-only stored-run listing with stable ids and deterministic ordering; reads
the store through the existing read-only adapter and validates stored artifacts
at read time. --limit is bounded (1..5000). Missing/empty store is explicit.
Exit 0 query completed, 1 explicit findings/missing/corrupt/invalid, 2 usage/
read/parse error. Never writes, runs checks, calls a model/network or grants
approval.
`

export const EVIDENCE_SHOW_HELP = `Usage: peritia evidence show --run <run-id> [--project <dir>] [--current <file>] [--json]

Read-only detail for one stored run: manifest/packet metadata, receipts,
provenance/eligibility, predicates, lineage, packet-embedded claims and current
context unknowns. Artifact Markdown/messages are treated as untrusted data and
are redacted/escaped; no raw logs or source are read. Exit 0 query completed,
1 explicit findings/missing/corrupt/invalid, 2 usage/read/parse error. Never
approval or an enforced gate allow.
`

export const EVIDENCE_EXPLAIN_HELP = `Usage: peritia evidence explain --run <run-id> [--obligation <id>] [--predicate <id>] [--current <file>] [--project <dir>] [--json]

Read-only bidirectional trace: forward obligation -> binding -> predicate ->
observation/execution -> receipt -> assessment, and reverse predicate ->
observation/receipt -> obligation/required-check -> assessment, with explicit
ineligibility reasons. No graph DB or query DSL. Missing binding stays
unresolved and current authority stays caller-supplied; exit 0 completed,
1 findings/missing/corrupt/invalid, 2 usage/read/parse error. Never approval.
`

export const EVIDENCE_PENDING_HELP = `Usage: peritia evidence pending [--run <run-id>] [--spec <id>] [--task <id>] [--obligation <id>] [--predicate <id>] [--current <file>] [--project <dir>] [--json]

Read-only pending obligations projection over explicit AC/OB/REASONS-style
obligations and first-slice manually confirmed bindings (confirmed: true plus
confirmed_by). Absent binding is unresolved; no requirement, authorization or
model verdict is invented. Reports eligible/red/missing/stale/unknown/
unresolved/ineligible states, scoped exceptions and actionable suggestions.
Exit 0 completed (states are explicit data), 1 explicit findings/missing/
corrupt/invalid/expired-or-mismatched-exception, 2 usage/read/parse error.
Never approval or an enforced gate allow.
`

export const EVIDENCE_CONTEXT_HELP = `Usage: peritia evidence context [--project <dir>] [--current <file>] [--run <run-id>] [--spec <id>] [--task <id>] [--obligation <id>] [--predicate <id>] [--max-bytes <n>] [--max-chars <n>] [--json]

Read-only bounded handover context: deterministic configurable byte/character
cap (default 4096 bytes), stable references, current subject/policy/facts,
required unknowns preserved under truncation, verified vs pending, next steps,
explicit truncation/omission markers and exclusions of raw logs/source/
transcripts/arbitrary instructions by default. Artifact Markdown is escaped and
quoted as untrusted data. Exit 0 completed (truncation/unknown/stale/pending are
explicit data), 1 findings/missing/corrupt/invalid, 2 usage/read/parse error.
Never approval or an enforced gate allow.
`

export const EVIDENCE_EXPORT_HELP = `Usage: peritia evidence export --run <id> --output <path> [--project <dir>] [--json]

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

export const EVIDENCE_INSPECT_BUNDLE_HELP = `Usage: peritia evidence inspect-bundle <path> [--current <file>] [--json]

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

export type EvidenceVerbName =
  | "run"
  | "audit"
  | "status"
  | "list"
  | "show"
  | "explain"
  | "pending"
  | "context"
  | "export"
  | "inspect-bundle"

export type EvidenceVerbDefinition = {
  readonly name: EvidenceVerbName
  readonly description: string
  readonly positional: string | null
  readonly help: string
  readonly options: readonly EvidenceOptionDefinition[]
  readonly script: string
  readonly argvPrefix: readonly string[]
  readonly effect: "forward-read-only" | "forward-explicit-write"
}

const JSON_SWITCH: EvidenceSwitchOption = { kind: "switch", flag: "--json" }
const STRICT_SWITCH: EvidenceSwitchOption = { kind: "switch", flag: "--strict" }

function valueOption(flag: string, valueName: string): EvidenceValueOption {
  return { kind: "value", flag, valueName }
}

const PROJECT_OPTION = valueOption("--project", "dir")
const CURRENT_OPTION = valueOption("--current", "file")
const RUN_OPTION = valueOption("--run", "run-id")
const SPEC_OPTION = valueOption("--spec", "id")
const TASK_OPTION = valueOption("--task", "id")
const OBLIGATION_OPTION = valueOption("--obligation", "id")
const PREDICATE_OPTION = valueOption("--predicate", "id")
const LIMIT_OPTION = valueOption("--limit", "n")
const MAX_BYTES_OPTION = valueOption("--max-bytes", "n")
const MAX_CHARS_OPTION = valueOption("--max-chars", "n")
const STORE_OPTION = valueOption("--store", "dir")
const OUTPUT_OPTION = valueOption("--output", "path")

export const EVIDENCE_VERBS: readonly EvidenceVerbDefinition[] = [
  {
    name: "run",
    description: "read-only assessment of eval run directories",
    positional: "[run-dir...]",
    help: EVIDENCE_RUN_HELP,
    options: [],
    script: CHECK_EVAL_RUN_SCRIPT,
    argvPrefix: [],
    effect: "forward-read-only",
  },
  {
    name: "audit",
    description: "read-only audit of evidence document citations",
    positional: null,
    help: EVIDENCE_AUDIT_HELP,
    options: [STORE_OPTION, STRICT_SWITCH, JSON_SWITCH],
    script: CHECK_EVIDENCE_SCRIPT,
    argvPrefix: [],
    effect: "forward-read-only",
  },
  {
    name: "status",
    description: "read-only project-local store/run status and required unknowns",
    positional: null,
    help: EVIDENCE_STATUS_HELP,
    options: [PROJECT_OPTION, CURRENT_OPTION, JSON_SWITCH],
    script: EVIDENCE_CONTEXT_SCRIPT,
    argvPrefix: ["status"],
    effect: "forward-read-only",
  },
  {
    name: "list",
    description: "read-only stored-run listing with stable ids/filters/limits",
    positional: null,
    help: EVIDENCE_LIST_HELP,
    options: [PROJECT_OPTION, CURRENT_OPTION, RUN_OPTION, SPEC_OPTION, LIMIT_OPTION, JSON_SWITCH],
    script: EVIDENCE_CONTEXT_SCRIPT,
    argvPrefix: ["list"],
    effect: "forward-read-only",
  },
  {
    name: "show",
    description: "read-only detail for one stored run",
    positional: null,
    help: EVIDENCE_SHOW_HELP,
    options: [RUN_OPTION, PROJECT_OPTION, CURRENT_OPTION, JSON_SWITCH],
    script: EVIDENCE_CONTEXT_SCRIPT,
    argvPrefix: ["show"],
    effect: "forward-read-only",
  },
  {
    name: "explain",
    description: "read-only bidirectional obligation/binding/predicate/receipt trace",
    positional: null,
    help: EVIDENCE_EXPLAIN_HELP,
    options: [
      RUN_OPTION,
      OBLIGATION_OPTION,
      PREDICATE_OPTION,
      CURRENT_OPTION,
      PROJECT_OPTION,
      JSON_SWITCH,
    ],
    script: EVIDENCE_CONTEXT_SCRIPT,
    argvPrefix: ["explain"],
    effect: "forward-read-only",
  },
  {
    name: "pending",
    description: "read-only pending obligations over explicit obligations and approved manual bindings",
    positional: null,
    help: EVIDENCE_PENDING_HELP,
    options: [
      RUN_OPTION,
      SPEC_OPTION,
      TASK_OPTION,
      OBLIGATION_OPTION,
      PREDICATE_OPTION,
      CURRENT_OPTION,
      PROJECT_OPTION,
      JSON_SWITCH,
    ],
    script: EVIDENCE_CONTEXT_SCRIPT,
    argvPrefix: ["pending"],
    effect: "forward-read-only",
  },
  {
    name: "context",
    description: "read-only bounded handover context with deterministic byte/character cap",
    positional: null,
    help: EVIDENCE_CONTEXT_HELP,
    options: [
      PROJECT_OPTION,
      CURRENT_OPTION,
      RUN_OPTION,
      SPEC_OPTION,
      TASK_OPTION,
      OBLIGATION_OPTION,
      PREDICATE_OPTION,
      MAX_BYTES_OPTION,
      MAX_CHARS_OPTION,
      JSON_SWITCH,
    ],
    script: EVIDENCE_CONTEXT_SCRIPT,
    argvPrefix: ["context"],
    effect: "forward-read-only",
  },
  {
    name: "export",
    description: "explicit export of one stored run to a new directory bundle",
    positional: null,
    help: EVIDENCE_EXPORT_HELP,
    options: [RUN_OPTION, OUTPUT_OPTION, PROJECT_OPTION, JSON_SWITCH],
    script: EVIDENCE_BUNDLE_SCRIPT,
    argvPrefix: ["export"],
    effect: "forward-explicit-write",
  },
  {
    name: "inspect-bundle",
    description: "read-only inspection of a portable evidence bundle",
    positional: "<path>",
    help: EVIDENCE_INSPECT_BUNDLE_HELP,
    options: [CURRENT_OPTION, JSON_SWITCH],
    script: EVIDENCE_BUNDLE_SCRIPT,
    argvPrefix: ["inspect-bundle"],
    effect: "forward-read-only",
  },
]

const VERBS_BY_NAME = new Map<string, EvidenceVerbDefinition>(
  EVIDENCE_VERBS.map((verb) => [verb.name, verb]),
)

export function evidenceVerb(name: string): EvidenceVerbDefinition | undefined {
  return VERBS_BY_NAME.get(name)
}

export function unknownEvidenceVerbMessage(verb: string): string {
  return `unknown evidence verb '${verb}' (supported: run, audit, status, list, show, explain, pending, context, export, inspect-bundle)`
}
