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
const AUDIT_ECONOMICS_SCRIPT = resolve(REPO, "scripts", "audit-eval-economics.mjs")
const LINT_SCRIPT = resolve(REPO, "scripts", "validate-skills.mjs")
const REVIEW_PACKET_SCRIPT = resolve(REPO, "scripts", "review-packet.mjs")
const REVIEW_GATE_SCRIPT = resolve(REPO, "scripts", "check-review-gate.mjs")
const CHECK_EVAL_RUN_SCRIPT = resolve(REPO, "scripts", "check-eval-run.mjs")
const CHECK_EVIDENCE_SCRIPT = resolve(REPO, "scripts", "check-evidence.mjs")
const EVIDENCE_CONTEXT_SCRIPT = resolve(REPO, "scripts", "evidence-context.mjs")
const SPEC_CHECK_SCRIPT = resolve(REPO, "scripts", "spec-check.mjs")
const SPEC_CONTRACT_SCRIPT = resolve(REPO, "scripts", "spec-contract.mjs")
const DECISION_FRONTIER_SCRIPT = resolve(REPO, "scripts", "decision-frontier.mjs")
const DOMAIN_PROJECTION_SCRIPT = resolve(REPO, "scripts", "domain-projection.mjs")
const IMPLEMENTATION_CONTRACT_SCRIPT = resolve(REPO, "scripts", "implementation-contract.mjs")
const IMPLEMENTATION_RECEIPT_SCRIPT = resolve(REPO, "scripts", "implementation-receipt.mjs")
const BOOTSTRAP_DIR = resolve(REPO, "skills", "bootstrap-project-harness", "scripts")
const HARNESS_STATE_SCRIPT = resolve(BOOTSTRAP_DIR, "harness-state.mjs")
const BOOTSTRAP_RUST_SCRIPT = resolve(BOOTSTRAP_DIR, "bootstrap-rust.mjs")
const CAPABILITY_DISCOVERY_SCRIPT = resolve(REPO, "scripts", "capability-discovery.mjs")
const CAPABILITY_PROFILE_SCRIPT = resolve(REPO, "scripts", "capability-profile.mjs")
const ACTIVATION_APPLY_SCRIPT = resolve(REPO, "scripts", "activation-apply.mjs")
const ACTIVATION_ROLLBACK_SCRIPT = resolve(REPO, "scripts", "activation-rollback.mjs")
const PROFILE_INIT_SCRIPT = resolve(REPO, "scripts", "profile-init.mjs")
const PROJECT_DOCTOR_SCRIPT = resolve(REPO, "scripts", "project-doctor.mjs")
const PACKAGE_FILE = resolve(REPO, "package.json")

const ROOT_HELP = `Usage: peritia <noun> <verb> [options]

Local Peritia CLI (CLI0 + CLI1 + CLI2 + CLI3 + CLI4 read-only, plus bounded
durable activation journal/reconciliation and cooperative project lock). Commands
forward arguments to the existing scripts without a shell and preserve their
stdout, stderr and exit status.

Top-level first-run commands (not noun+verb):
  init [options]        write a compact project profile (scripts/profile-init.mjs)
  doctor [options]      read-only profile-scoped project readiness report (scripts/project-doctor.mjs)

Commands:
  eval list [skill]     list parsed eval cases (no model)
  eval check [skill]    parse, validate and stage every fixture (no model)
  eval run <skill> [n]  explicit paid/model draw through scripts/eval.mjs
  eval compare <skill> <n> | <run-dir-a> <run-dir-b>
                        explicit paid/model arm comparison, or model-free run-dir diff
  eval inspect <run-dir>  stored status/leaks/replay (no model; --judge is explicit model use)
  eval economics [options]  read-only model-free economics audit (audit-eval-economics)
  skill lint --root <path>  lint SKILL.md files and their eval corpus
  review packet [options]    collect a ReviewPacket (evidence only, not a gate)
  review gate [options]      explicit fail-closed ReviewGateDecision (assessment; --enforce current observed facts)
  evidence run <run-dir>...  read-only assessment of eval run directories
  evidence audit [options]   read-only audit of evidence documentation citations
  evidence status [options]  read-only store/run status and current-context unknowns
  evidence list [options]    read-only stored-run listing with filters/limits
  evidence show [options]    read-only detail for one stored run (--run)
  evidence explain [options] read-only bidirectional evidence trace (--run)
  evidence pending [options] read-only pending obligations over explicit bindings
  evidence context [options] read-only bounded handover context
  spec check [options]       read-only spec contract check (spec-check.mjs)
  spec contract [options]    read-only SpecContract/readiness projection
  spec frontier [options]    read-only DecisionFrontier/readiness validation
  spec project [options]     read-only confirmed domain projection
  implementation contract [options]  read-only implementation prompt contract validator
  implementation receipt [options]   read-only implementation receipt validator
  bootstrap state --json [options]   read-only RepositoryObservation (requires --json)
  bootstrap rust [options]           read-only Rust profile or plan-only plan
  capability list [options]          read-only capability inventory (discovery script)
  capability show <id> [options]     read-only capability detail
  capability doctor [options]        read-only capability/host/overlap findings
  activation plan [options]          plan-only activation plan (capability-profile script)
  activation apply [options]         explicit authorized project-local activation apply
  activation rollback [options]      drift-refusing rollback of applied activation

Options:
  --help, -h            show help (this or a command-specific help)
  --version, -v         print the local package version

Paths and roots:
  eval forwards --root <path> to scripts/eval.mjs; omitting it preserves the
  legacy installed-root discovery. skill lint requires --root <path>. Relative
  paths resolve from the caller's current directory, exactly as the legacy
  scripts do; use an absolute path when invoking from outside the repository.
  spec check derives its git root from the caller cwd; CLI4 capability discovery
  and activation plan default --project to the caller cwd and read native
  project roots plus global host roots read-only (activation apply/rollback
  write only exact project-local native roots and .peritia/activation state);
  top-level init and doctor default --project to the caller cwd; bootstrap
  script paths resolve relative to this checkout's entry point. Supported
  runtime: Node 24.

Boundaries: eval run and eval compare <skill> <n> are explicit paid/model
operations whose isolation, resume, cache, early-stop and artifact behavior is
the legacy scripts' behavior; eval inspect status/--replay/--leaks, run-dir
compare and eval economics are model-free. Legacy JSON artifacts record
per-draw execution.cost/tokens; text output/economics show tokens and duration,
not a new cost aggregate. review packet collects evidence only; review gate is
the explicit fail-closed gate decision (default assessment over supplied
artifacts; --enforce freshly observes current facts through a protected local
adapter/handover and exits 0 only for allow, 1 for deny/incomplete/
requires_approval, 2 for invalid/read/observation errors); evidence run/audit and the add-only
evidence status/list/show/explain/pending/context queries are read-only
assessments/data, not gate decisions, approval or permission. CLI3 spec/implementation/decision
and bootstrap operations are read-only assessments/observations, never
authority; bootstrap state requires --json (legacy default text smoke mode is
not exposed). CLI4 capability discovery/doctor and activation plan remain
read-only/plan-only; peritia activation apply requires the exact plan digest
plus --yes and performs only project-local native-root link creation/replacement
after a bounded durable intent journal and preimage backup (temp+fsync+rename and
parent-directory fsync where supported; fail closed before mutation if not),
with an apply receipt, preserving prior rollback ownership and reporting
verified restoration or recovery-required from observed per-target state after
failure. An incomplete journal is refused without mutation/automatic retry.
peritia activation rollback observes journal/backup/actual state, verifies the
applied postimage and reconciles/restores matching targets, refusing ambiguous/
unexpected/unreadable/drift state as recovery-required with no removals; repeat
recovery is an idempotent no-op. activation apply/rollback hold a minimal
cooperative exclusive project-local lock at .peritia/activation/lock/owner.json
(live/unreadable/malformed/unknown-version lock refuses exit 1 with zero writes;
verified stale locks are reclaimed with atomic claim/recheck/restore; only the
invocation's own token is released in finally), and revalidate the full ancestor
path chain/exact target immediately before every mutation/state write and
compensation step (no-clobber create-link symlink semantics; fail-closed race
refusals). peritia doctor reports additive read-only activation status without
writing, recovering or taking the lock; activation plan is read-only and does
not take the lock. Process termination vs power-loss/platform fsync limits are
documented; supported lock/revalidation scope is POSIX macOS/Linux local
project filesystems with no NFS/cross-user/distributed/global lock or sandbox/
PKI claim, and hostile same-user race/TOCTOU limits are documented.
Global/personal root mutation/installer/registry/tarball/npm distribution
remain unavailable. Top-level init writes only the explicit project
.peritia/profile.json; top-level doctor is read-only. The wrapper adds no
trust, approval, merge, shell, model, network or flag-rewriting behavior.

Commands not listed above (installer/registry/tarball/npm distribution and
deferred bootstrap authority/apply operations) are not part of CLI0–CLI4 and
exit 2 without running a child.
`

const SPEC_HELP = `Usage: peritia spec <verb> [options]

Verbs:
  check [options]     read-only spec contract check (spec-check.mjs)
  contract [options]  read-only SpecContract/readiness projection (spec-contract.mjs)
  frontier [options]  read-only DecisionFrontier/readiness validation (decision-frontier.mjs)
  project [options]   read-only confirmed domain projection (domain-projection.mjs)

Run 'peritia spec <verb> --help' for options. All four are read-only inputs; none
writes, grants authority or changes policy. Other spec verbs exit 2 without a child.
`

const SPEC_CHECK_HELP = `Usage: peritia spec check --spec <path> [--base <ref>] [--json]

Forwarded to scripts/spec-check.mjs unchanged. Checks exact paths, task and
dependency links and spec body requirements; exit 0 no errors, 1 findings, 2
usage/read/git error. Derives the repository root from the caller's cwd (git);
--base reads that repo's diff, so invoke from inside the repository (an
absolute --spec path alone does not supply a git root). Read-only; no model.
`

const SPEC_CONTRACT_HELP = `Usage: peritia spec contract --spec <path> [--json]

Forwarded to scripts/spec-contract.mjs unchanged. Projects the existing spec
Markdown/frontmatter into a read-only SpecContract and proportional readiness
report; blocked/not-ready readiness is exit-0 data, usage/read/malformed spec is
exit 2. Never writes, flips status or authorizes execution.
`

const SPEC_FRONTIER_HELP = `Usage: peritia spec frontier --frontier <path> [--spec <path>] [--spec-id <id>] [--json]

Forwarded to scripts/decision-frontier.mjs unchanged. Validates a narrow
DecisionFrontier, projects its OpenQuestionSet and optionally applies unresolved
blockers to a spec readiness copy; exit 0 valid (readiness is data), 1 findings,
2 usage/read error. Read-only; no model or network.
`

const SPEC_PROJECT_HELP = `Usage: peritia spec project --glossary <path> --consumer <name> [--confirmed-by <who>] [--source <path>] [--json]
       peritia spec project --domain <path> [--consumer <name>] [--json]

Forwarded to scripts/domain-projection.mjs unchanged. Projects only
human-confirmed domain terms/invariants/examples/bounded contexts; Markdown
remains the source. Exit 0 valid, 1 findings, 2 usage/read errors. Read-only; no
model or network.
`

const IMPLEMENTATION_HELP = `Usage: peritia implementation <verb> [options]

Verbs:
  contract [options]  read-only implementation prompt contract validator
  receipt [options]   read-only implementation receipt validator

Run 'peritia implementation <verb> --help' for options. Both validate only and
never write, call a model or grant authority. Other implementation verbs exit 2.
`

const IMPLEMENTATION_CONTRACT_HELP = `Usage: peritia implementation contract --spec <path> --prompt <path> [--root <dir>] [--json] [--stamp]

Forwarded to scripts/implementation-contract.mjs unchanged. Validates an
implementation prompt against its ready spec; --stamp prints the prompt with
generated contract_sha to stdout and never writes. --root supplies the
read-dependency snapshot root (default cwd); exit 0 valid, 1 findings, 2
usage/read error. Read-only; no model or network.
`

const IMPLEMENTATION_RECEIPT_HELP = `Usage: peritia implementation receipt --receipt <path> --context <path> [--json]

Forwarded to scripts/implementation-receipt.mjs unchanged. Validates an
ImplementationReceipt against its observed context; exit 0 valid, 1 findings, 2
usage/read error. Read-only JSON; no writes, model or network.
`

const BOOTSTRAP_HELP = `Usage: peritia bootstrap <verb> [options]

Verbs:
  state --json [options]  read-only RepositoryObservation (requires --json)
  rust [options]          read-only Rust profile or plan-only Rust bootstrap plan

Run 'peritia bootstrap state --help' or 'peritia bootstrap rust --help' for
options. state requires --json; legacy default text state mode can execute
repository smoke commands and is not exposed by the wrapper. rust --plan is
plan-only; no apply/write authority is exposed.
`

const BOOTSTRAP_STATE_HELP = `Usage: peritia bootstrap state --json [--scope <relative-dir>] [dir]

Forwarded to skills/bootstrap-project-harness/scripts/harness-state.mjs with
--json. The wrapper requires --json and rejects its absence with exit 2 on
stderr without starting a child; --json, --scope and optional dir are forwarded
unchanged. Returns the pure read-only RepositoryObservation: exit 0 readable,
64 unreadable/scope error. Legacy default text mode (which can run just smoke or
py_compile) is intentionally not exposed. No writes, model or network.
`

const BOOTSTRAP_RUST_HELP = `Usage: peritia bootstrap rust [--json] [--plan] [--activity <activity>] [dir]

Forwarded to skills/bootstrap-project-harness/scripts/bootstrap-rust.mjs
unchanged. Reads Cargo.toml and existing toolchain/hook/CI files; default prints
the Rust profile summary, --json prints the RustProjectProfile, --plan prints a
plan-only Rust bootstrap plan. Exit 0, 2 usage, 64 unreadable dir. Detection and
planning never write, install, execute cargo or use the network.
`

const CAPABILITY_HELP = `Usage: peritia capability <verb> [options]

Verbs:
  list [options]       read-only inventory of indexed and observed skills
  show <id> [options]  read-only detail for one skill
  doctor [options]     read-only host, overlap, conflict and readiness findings

Run 'peritia capability <verb> --help' for options. All three forward to
scripts/capability-discovery.mjs unchanged: read-only native project/global root
discovery (priority OpenCode -> GitHub Copilot CLI -> Claude) with no writes,
apply, installer, shell, model, network or global mutation. Other capability
verbs exit 2 without a child.
`

const CAPABILITY_LIST_HELP = `Usage: peritia capability list [options]

Forwarded to scripts/capability-discovery.mjs unchanged. Read-only inventory of
indexed skills and observed project/global native roots. Options: --project
<dir>, --host <list>, --skill <id>, --skills <dir>, --skills-index <path>,
--json. Exit 0 no errors, 1 findings/conflicts/unsupported hosts, 2 usage/read/
parse error. Reports paths/source, installed/discoverable, managed/unmanaged
ownership, shadows/duplicates/cross-host overlaps, host availability/version/
unsupported and readiness/recovery; unknown telemetry stays unknown. Never
writes, applies, installs or mutates global roots.
`

const CAPABILITY_SHOW_HELP = `Usage: peritia capability show <id> [options]
       peritia capability show --skill <id> [options]

Forwarded to scripts/capability-discovery.mjs unchanged. Read-only detail for
one skill: occurrences, resolved path/source, ownership, shadows/duplicates,
prerequisites, readiness and recovery. Options: --project <dir>, --host <list>,
--skill <id>, --skills <dir>, --skills-index <path>, --json. A missing skill is
a finding (exit 1); unknown telemetry is never reported as ready. Never writes,
applies, installs or mutates global roots.
`

const CAPABILITY_DOCTOR_HELP = `Usage: peritia capability doctor [options]

Forwarded to scripts/capability-discovery.mjs unchanged. Read-only host, root,
overlap, conflict, prerequisite and readiness findings with actionable recovery
text. Options: --project <dir>, --host <list>, --skill <id>, --skills <dir>,
--skills-index <path>, --json. Exit 0 no errors, 1 findings/conflicts/unsupported
hosts, 2 usage/read/parse error. Never writes, applies, installs, removes,
calls a model/network or mutates global roots.
`

const ACTIVATION_HELP = `Usage: peritia activation <verb> [options]

Verbs:
  plan [options]      deterministic read-only plan for .peritia/profile.json
  apply [options]     explicit authorized project-local apply (plan digest + --yes)
  rollback [options]  drift-refusing rollback/recovery of the latest transaction

Run 'peritia activation <verb> --help' for options. plan is plan-only and
read-only (no lock, no mutation). apply/rollback hold a minimal cooperative
exclusive project-local lock at .peritia/activation/lock/owner.json: a
live/unreadable/malformed/unknown-version/unsafe lock refuses exit 1 with zero
writes; a verified stale lock is reclaimed with atomic claim/recheck/restore
without breaking a live owner or concurrent reclaimer; only the invocation's
own token is released in finally. apply writes a bounded durable intent journal
and preimage backup (temp+fsync+rename + parent-directory fsync where
supported; fail closed before mutation if durability cannot be established),
revalidates the full ancestor path chain/exact target immediately before every
mutation/state write/compensation (no-clobber create-link; fail-closed race
refusals), creates/replaces only managed project-local native-root links and
writes an apply receipt; incomplete journals are refused. On failure it
attempts compensation only on matching produced state, observes every
transaction target and reports verified restoration or recovery-required with
next steps; prior rollback ownership is restored or preserved in the journal.
rollback observes journal/backup/target state, verifies the applied postimage
and reconciles/restores matching targets, refusing ambiguous/unexpected/
unreadable/drift state as recovery-required; repeat recovery is an idempotent
no-op. No command touches unmanaged/conflict/unexpected targets, global/
personal roots, a shell, a model, the network or argv rewriting. Supported
lock/revalidation scope is POSIX macOS/Linux local project filesystems: no
NFS/cross-user/distributed/global lock or sandbox/PKI claim, and hostile
same-user race/TOCTOU limits are documented; power-loss durability is not
claimed beyond implemented fsync/atomic-rename behavior.
Installer/registry/tarball/npm distribution remains unavailable.
Other activation verbs exit 2 without a child.
`

const ACTIVATION_PLAN_HELP = `Usage: peritia activation plan [options]

Forwarded to scripts/capability-profile.mjs unchanged. Resolves
.peritia/profile.json v1 over indexed skill metadata and observed project-local
native roots into a deterministic, read-only plan. Options: --profile <path>,
--project <dir>, --skills <dir>, --skills-index <path>, --host <list>, --json,
--help. Exit 0 no blocking findings, 1 findings/conflicts, 2 usage/read/JSON
parse error. Plan-only: never takes the activation lock, never writes, applies,
installs, removes or mutates global roots; no model/network.
`

const ACTIVATION_APPLY_HELP = `Usage: peritia activation apply [options]

Forwarded to scripts/activation-apply.mjs unchanged. Requires the exact
--plan-digest <sha256:...> plus --yes; refuses stale/mismatched/blocking/
conflict/unsafe/drifted plans with no writes. Holds a minimal cooperative
exclusive project-local lock at .peritia/activation/lock/owner.json (versioned
owner metadata token/pid/timestamps; atomic exclusive directory creation; released
only for its own token in finally). A live, unreadable, malformed, unknown-
version or unsafe lock refuses with exit 1 and zero writes; a verified stale
lock (dead owner pid, same host, matching token) is reclaimed with atomic
rename claim/recheck/restore so a concurrent live lock or reclaimer is never
silently removed; unknown liveness/permission errors fail closed as held and
there is no automatic retry. plan/read-only doctor do not take the lock.
Writes project-local state only: bounded durable intent journal
.peritia/activation/journal.json (kind/schema version/phase/operation
expectations/digest) and preimage backup .peritia/activation/backup.json before
any mutation using same-directory temp, file fsync, atomic rename and
parent-directory fsync where supported; fails closed before mutation if
durable preimage/journal cannot be established. Revalidates the full ancestor
path chain (lstat/realpath containment inside exact project root, no symlink
ancestor escape) and exact target state immediately before every mutation/
state write/backup/journal/receipt write and each compensation step; create-
link uses exclusive no-clobber symlink creation (EEXIST refuses), while
replace uses atomic temp+rename after final revalidation (rename/unlink remain
unconditional, documented same-user TOCTOU residual). Parent swaps, symlink
escapes, appeared/changed/drifted targets, unmanaged/conflicting entries or
unsupported semantics fail closed without outside/unmanaged overwrite or
recursive deletion, reporting expected/observed facts and recovery-required
next steps. Creates/replaces symlinks inside exact native project roots
(.opencode/skills, .github/skills, .claude/skills), and writes apply receipt
.peritia/activation/receipt.json (schema 1.0.0). On failure it attempts
compensation only on targets matching produced state and observes every
transaction target, reporting verified restoration only when every touched
target matches its expected preimage, otherwise recovery-required/partial with
expected vs observed state, affected targets, deduplicated errors and next
steps. Applying over an existing applied receipt/backup preserves prior
rollback ownership (verified failure restores prior receipt/backup; recovery-
required preserves prior data in the journal). Incomplete/interrupted journal
is refused with no new mutation or automatic retry (run rollback). Repeat
apply with matching applied postimage and skip/preserve-only plans are no-ops.
Options: --project <dir>, --plan-digest <digest>, --yes, --profile <path>,
--skills <dir>, --skills-index <path>, --created-at <iso>, --json, --help.
Exit 0 applied/no-op, 1 refused (lock-busy/lock-malformed/lock-incompatible/
lock-unsafe/lock-unreadable, stale/conflict/revalidation race/incomplete-
journal) or failure (verified restoration or recovery-required; inspect
recovery facts), 2 usage/read/parse/invalid timestamp. Never claims restoration
from attempted writes, overwrites/removes unexpected/unmanaged entries, mutates
global roots, runs a shell or calls a model/network. Process termination/atomic
ordering relies on implemented fsync/rename semantics; power-loss durability is
not claimed on unsupported platforms/filesystems. Supported lock/revalidation
scope is POSIX macOS/Linux local project filesystems: no NFS/cross-user/
distributed/global lock or sandbox/PKI claim; a hostile same-user process
ignoring the cooperative lock or racing the final rename/unlink instant is a
documented residual limit.
`

const ACTIVATION_ROLLBACK_HELP = `Usage: peritia activation rollback [options]

Forwarded to scripts/activation-rollback.mjs unchanged. Holds a minimal
cooperative exclusive project-local lock at .peritia/activation/lock/owner.json
(versioned owner metadata token/pid/timestamps; atomic exclusive directory creation;
released only for its own token in finally). A live, unreadable, malformed,
unknown-version or unsafe lock refuses with exit 1 and zero removals/writes; a
verified stale lock (dead owner pid, same host, matching token) is reclaimed
with atomic rename claim/recheck/restore so a concurrent live lock or reclaimer
is never silently removed; unknown liveness/permission errors fail closed as
held and there is no automatic retry. Read-only doctor and plan-only activation
plan do not take the lock. Reads .peritia/activation/receipt.json, backup.json
and journal.json, verifies every touched target still matches the applied
postimage, removes only links created by that apply and restores only replaced
managed preimages, updates the receipt to rolled_back and finalizes the
journal; repeat rollback is an idempotent no-op. Immediately before every
unlink/mutation/rename/state write and each compensation step it revalidates
the full ancestor path chain (lstat/realpath containment inside exact project
root, no symlink ancestor escape) and exact target/state; replace/restore
revalidates managed state before atomic temp+rename, while rename/unlink remain
unconditional (documented hostile same-user TOCTOU residual). Parent swaps,
symlink escapes, drifted/appeared/conflicting/unreadable targets fail closed
without outside/unmanaged overwrite or recursive deletion, reporting expected/
observed facts and recovery-required next steps. Interrupted transactions
(incomplete prepared/mutating/rolling-back or inconsistent applied journal) are
observed target-by-target from journal+backup+actual state: matching preimage/
applied-postimage targets are reconciled/restored safely (prior applied
rollback ownership is continued), already restored state is a verified no-op,
and ambiguous/unexpected/unreadable state is reported as recovery-required
with expected/observed state, affected targets, errors and next steps without
touching it. Drift/missing/non-applied/unsafe state is refused with zero
removals. On failure it attempts compensation only on targets matching the
attempted rollback state and observes every transaction target against the
applied postimage, reporting verified prior-state recovery only when every
touched target matches, otherwise recovery-required/partial (never claims
reversion from attempted writes). Options: --project <dir>, --profile <path>,
--skills <dir>, --skills-index <path>, --created-at <iso>, --json, --help.
Exit 0 rolled_back/no-op, 1 missing/non-applied/incomplete-journal/drift/
lock-busy/lock-malformed/lock-incompatible/lock-unsafe/lock-unreadable/
revalidation race/failure (verified recovery or recovery-required), 2
usage/read/parse/malformed/version-incompatible/invalid timestamp. Never
removes unmanaged/unknown/unexpected targets, follows symlinked state/host
roots outside the project, mutates global roots, runs a shell or calls a
model/network. Supported lock/revalidation scope is POSIX macOS/Linux local
project filesystems: no NFS/cross-user/distributed/global lock or sandbox/PKI
claim; hostile same-user race limits are documented.
`

const INIT_HELP = `Usage: peritia init [options]

Forwarded to scripts/profile-init.mjs unchanged. Writes a compact
.peritia/profile.json v1 for the project (defaults: OpenCode host and built-in
core profile). Options: --project <dir>, --host <list> (comma-separated or
repeatable: opencode, copilot, claude), --profile <core|python|rust>,
--skill <id> (repeatable extras validated against the skills index), --json,
--force, --skills <dir>, --skills-index <path>. The wrapper validates option
syntax only (unknown option or missing value exits 2 without a child).
Exit 0 created/overwritten, 1 refused existing profile without --force, 2
usage/read/validation error. Writes only the project profile; never creates
symlinks, applies/installs, calls a model/network or mutates global config.
`

const DOCTOR_HELP = `Usage: peritia doctor [options]

Forwarded to scripts/project-doctor.mjs unchanged. Read-only, profile-scoped
project doctor over the project .peritia/profile.json v1: reports profile
skills, project host roots, readiness, shadows/duplicates and recovery while
suppressing unrelated global skills, plus additive read-only activation
status (inactive/applied/rolled_back/failed/verified-recovery/recovery-required/
incomplete journal/broken plus an active boolean) with targets, affected
targets, errors and next steps in text and JSON. Options: --project <dir>, --profile <path>, --skills
<dir>, --skills-index <path>, --json. The wrapper validates option syntax only
(unknown option or missing value exits 2 without a child). Exit 0 profile
resolved/ready/no blocking findings, 1 findings/conflicts/not ready, 2
usage/read/parse error (missing/malformed profile hints at peritia init).
Never writes, recovers, takes the activation lock, follows unsafe symlinks,
applies, installs, removes, calls a model/network or mutates global host roots;
activation summary is not readiness authority.
`

const EVAL_HELP = `Usage: peritia eval <verb> [options]

Verbs:
  list [skill]     list parsed eval cases (model-free)
  check [skill]    parse, validate and stage every fixture (model-free)
  run <skill> [n]  explicit paid/model draw through scripts/eval.mjs
  compare <skill> <n> | <run-dir-a> <run-dir-b>
                   explicit paid/model arm comparison, or model-free run-dir diff
  inspect <run-dir>  stored status/leaks/replay; --judge is explicit model use
  economics [options]  read-only model-free economics audit

Run 'peritia eval <verb> --help' for options. Only these six eval verbs are
part of CLI2; other verbs exit 2 without running a child.
`

const EVAL_RUN_HELP = `Usage: peritia eval run <skill> [n] [options]

Forwarded to scripts/eval.mjs run. This is an explicit paid/model operation:
the wrapper adds no model, auth, budget or cost behavior. Legacy options include
--root <path>, --model <model>, --agent <name>, --case <n>, --tag <list>,
--level <smoke|behavior|full>, --timeout <s>, --stall-seconds <s>, --judge
[model], --judge-threshold <ratio>, --json, --verbose, --resume <run-dir>,
--repeat <n>, --min-pass <ratio>, --stop <passes>/<fails>,
--concurrency <n>, --arm <with|without>. --level smoke stages only and never
calls a model. Run artifacts and cost/token fields remain the legacy shape.
`

const EVAL_COMPARE_HELP = `Usage: peritia eval compare <skill> <n> [options]
       peritia eval compare <run-dir-a> <run-dir-b> [--json]

Forwarded to scripts/eval.mjs compare. <skill> <n> is an explicit paid/model
arm comparison with legacy flags (--root, --model, --agent, --case, --tag,
--level, --timeout, --stall-seconds, --judge, --judge-threshold, --json,
--verbose, --repeat, --min-pass, --stop, --concurrency, --against <ref>,
--refresh). Two run directories are the model-free regression diff and accept
only --json. Legacy exits/artifacts/cost fields are preserved; the wrapper
adds no model or cost aggregate.
`

const EVAL_INSPECT_HELP = `Usage: peritia eval inspect <run-dir>... [options]

Forwarded to scripts/eval.mjs inspect. Stored status, --replay and --leaks are
model-free; --judge <model|default> is explicit model use. Legacy options:
--root <path>, --skill <id>, --case <n>, --json, --verbose, --judge <model>,
--judge-threshold <ratio>, --dir <path>, --replay, --leaks, --all, --changed,
--host-root <path>. Legacy outputs and exits (0/1/2) remain; no writes.
`

const EVAL_ECONOMICS_HELP = `Usage: peritia eval economics [options]

Forwarded to scripts/audit-eval-economics.mjs. Read-only, model-free audit over
stored eval runs. Legacy options: --store <dir>, --json, --help. Default store
is ~/.local/share/opencode/evals/runs; a missing store is an audit finding with
exit 0. Recorded tokens/timing are aggregated; phases/cache telemetry remains
unknown; no cost aggregation or writes are added.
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

Explicit opt-in project-local store publication: --store-publish (optional
--store-run-id <run-id>) additionally publishes the exact collected packet and
its embedded receipt artifacts under .peritia/evidence/runs/<run-id>/
{manifest.json,artifacts/packet.json,receipts/} derived from --repo through the
shared immutable evidence store adapter. Without --store-publish nothing is
written and stdout/stderr/exits are byte-for-byte unchanged. Publication is
deterministic, no-clobber/conflict-refusing, and fails closed (exit 2, no
partial trusted publication) on conflicts, unsafe paths, read-only filesystems
or unsupported durability; the run id defaults to the packet digest. A
deterministic publication line goes to stderr; the packet output is unchanged.
`


const REVIEW_GATE_HELP = `Usage: peritia review gate [options]
       peritia review gate --stored-packet <run-id>/<artifact-ref> --store-project <dir>
         --findings <file> --verdict <file>
         [--trusted-producer <name@version>]... [--authorized-exception <file>]...
         [--now <iso>] [--json]
       peritia review gate --enforce --packet <file> --findings <file> --verdict <file>
         --repo <dir> --base <rev> --head <rev> --spec <repo-relative-path>
         --checks <descriptor-json> [--trusted-producer <name@version>]...
         [--authorized-exception <file>]... [--required-check <id>]...
         [--now <iso>] [--json]
       peritia review gate --enforce --stored-packet <run-id>/<artifact-ref>
         [--store-project <dir>] --findings <file> --verdict <file>
         --repo <dir> --base <rev> --head <rev> --spec <repo-relative-path>
         --checks <descriptor-json> [--trusted-producer <name@version>]...
         [--authorized-exception <file>]... [--required-check <id>]...
         [--now <iso>] [--json]

Forwarded to scripts/check-review-gate.mjs unchanged.

Assessment (default) computes the pure fail-closed ReviewGateDecision (allow,
deny, incomplete, requires_approval) from --input <fixture.json> (assessment-
only) or --packet/--findings/--verdict. Assessment exits 0 for any valid gate
result and 2 for usage/read/JSON/argument errors; --input fixture gateOptions
remain assessment-only and never supply enforcement authority.

Explicit opt-in stored packet: --stored-packet <run-id>/<artifact-ref> replaces
--packet with one exact stored reference resolved through the shared
project-local evidence store adapter (no implicit lookup, glob, guess or
fallback). Assessment requires --store-project <dir>; --enforce uses --repo as
the project root when --store-project is omitted and refuses a mismatch when
both are supplied. The stored manifest/packet/receipt artifacts are validated
for schema/layout version, exact-byte and canonical-json digests, integrity,
embedded-receipt lineage and path containment; missing/corrupt/conflicting/
unsupported data exits 2 deterministically. Decisions, outputs, exits and
caller authority/trusted-producer/exception/required-check/--now/findings/
verdict semantics are identical to the equivalent direct file; storage never
uplifts trust or replaces fresh observation. The gate never writes.

--enforce adds the explicit enforced review boundary: it freshly observes
current subject/spec/policy/required-check/input facts locally through the
protected caller-controlled adapter/handover using caller-supplied --checks
descriptors, treats packet receipts as claims, and takes trusted producers,
authorized exceptions, required checks and --now independently from the caller.
Enforced exits: 0 only for allow, 1 for deny/incomplete/requires_approval, 2
for invalid invocation/read/observation error. --now is validated whenever
supplied and an expiring exception requires a valid independent --now (missing
or invalid time never silently allows/approves). Exceptions are scoped and
externally authorized; no producer self-waiver. The command is read-only for
repository state, never merges, pushes, writes approvals or calls a model/
network; the wrapper adds no trust, approval or merge authority.
`

const EVIDENCE_HELP = `Usage: peritia evidence <verb> [options]

Verbs:
  run <run-dir>...   read-only assessment of eval run directories (not a gate)
  audit [options]    read-only audit of evidence document citations (not a gate)
  status [options]   read-only project-local store/run status and required unknowns
  list [options]     read-only stored-run listing with stable ids/filters/limits
  show [options]     read-only detail for one stored run (--run required)
  explain [options]  read-only bidirectional obligation/binding/predicate/receipt trace (--run required)
  pending [options]  read-only pending obligations over explicit AC/OB/REASONS obligations and approved manual bindings
  context [options]  read-only bounded handover context with deterministic byte/character cap

Run 'peritia evidence <verb> --help' for options. The new status/list/show/
explain/pending/context verbs are strictly read-only queries over the
project-local evidence store: no writes, initialization, implicit check
execution, model or network; missing store is explicit, and absent current
subject/policy/required predicates/trusted producers/exceptions/authority/now
stays unknown/ineligible. Results are assessment data only and never approval or
an enforced gate allow. Exit 0 query completed/no findings (unknown/stale/
pending states are explicit data), 1 explicit findings/missing/corrupt/invalid,
2 usage/read/parse error. The existing evidence run/audit behavior, args and
exits are unchanged. Other evidence verbs exit 2 without a child.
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

const EVIDENCE_STATUS_HELP = `Usage: peritia evidence status [--project <dir>] [--current <file>] [--json]

Read-only status over the project-local evidence store (.peritia/evidence) and
explicit current context; forwards no writes, initialization, check execution,
model or network. Reports store presence/empty, per-run states, counts and
required unknowns. Absent current subject/policy/spec/trusted producers/
required checks/exceptions/now stays unknown/ineligible. Exit 0 query completed
(unknown/stale/pending states are explicit data), 1 explicit findings/missing/
corrupt/invalid, 2 usage/read/parse error. Never approval or an enforced gate
allow.
`

const EVIDENCE_LIST_HELP = `Usage: peritia evidence list [--project <dir>] [--run <run-id>] [--spec <id>] [--limit <n>] [--json]

Read-only stored-run listing with stable ids and deterministic ordering; reads
the store through the existing read-only adapter and validates stored artifacts
at read time. --limit is bounded (1..5000). Missing/empty store is explicit.
Exit 0 query completed, 1 explicit findings/missing/corrupt/invalid, 2 usage/
read/parse error. Never writes, runs checks, calls a model/network or grants
approval.
`

const EVIDENCE_SHOW_HELP = `Usage: peritia evidence show --run <run-id> [--project <dir>] [--current <file>] [--json]

Read-only detail for one stored run: manifest/packet metadata, receipts,
provenance/eligibility, predicates, lineage, packet-embedded claims and current
context unknowns. Artifact Markdown/messages are treated as untrusted data and
are redacted/escaped; no raw logs or source are read. Exit 0 query completed,
1 explicit findings/missing/corrupt/invalid, 2 usage/read/parse error. Never
approval or an enforced gate allow.
`

const EVIDENCE_EXPLAIN_HELP = `Usage: peritia evidence explain --run <run-id> [--obligation <id>] [--predicate <id>] [--current <file>] [--project <dir>] [--json]

Read-only bidirectional trace: forward obligation -> binding -> predicate ->
observation/execution -> receipt -> assessment, and reverse predicate ->
observation/receipt -> obligation/required-check -> assessment, with explicit
ineligibility reasons. No graph DB or query DSL. Missing binding stays
unresolved and current authority stays caller-supplied; exit 0 completed,
1 findings/missing/corrupt/invalid, 2 usage/read/parse error. Never approval.
`

const EVIDENCE_PENDING_HELP = `Usage: peritia evidence pending [--run <run-id>] [--spec <id>] [--task <id>] [--obligation <id>] [--predicate <id>] [--current <file>] [--project <dir>] [--json]

Read-only pending obligations projection over explicit AC/OB/REASONS-style
obligations and first-slice manually confirmed bindings (confirmed: true plus
confirmed_by). Absent binding is unresolved; no requirement, authorization or
model verdict is invented. Reports eligible/red/missing/stale/unknown/
unresolved/ineligible states, scoped exceptions and actionable suggestions.
Exit 0 completed (states are explicit data), 1 explicit findings/missing/
corrupt/invalid/expired-or-mismatched-exception, 2 usage/read/parse error.
Never approval or an enforced gate allow.
`

const EVIDENCE_CONTEXT_HELP = `Usage: peritia evidence context [--project <dir>] [--current <file>] [--run <run-id>] [--spec <id>] [--task <id>] [--obligation <id>] [--predicate <id>] [--max-bytes <n>] [--max-chars <n>] [--json]

Read-only bounded handover context: deterministic configurable byte/character
cap (default 4096 bytes), stable references, current subject/policy/facts,
required unknowns preserved under truncation, verified vs pending, next steps,
explicit truncation/omission markers and exclusions of raw logs/source/
transcripts/arbitrary instructions by default. Artifact Markdown is escaped and
quoted as untrusted data. Exit 0 completed (truncation/unknown/stale/pending are
explicit data), 1 findings/missing/corrupt/invalid, 2 usage/read/parse error.
Never approval or an enforced gate allow.
`

function hasOwn(object, key) {
  return Object.prototype.hasOwnProperty.call(object, key)
}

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

const INIT_VALUE_OPTIONS = new Set(["--project", "--host", "--profile", "--skill", "--skills", "--skills-index"])
const INIT_SWITCH_OPTIONS = new Set(["--json", "--force"])
const DOCTOR_VALUE_OPTIONS = new Set(["--project", "--profile", "--skills", "--skills-index"])
const DOCTOR_SWITCH_OPTIONS = new Set(["--json"])
const ACTIVATION_APPLY_VALUE_OPTIONS = new Set([
  "--project",
  "--plan-digest",
  "--profile",
  "--skills",
  "--skills-index",
  "--created-at",
])
const ACTIVATION_APPLY_SWITCH_OPTIONS = new Set(["--yes", "--json"])
const ACTIVATION_ROLLBACK_VALUE_OPTIONS = new Set([
  "--project",
  "--profile",
  "--skills",
  "--skills-index",
  "--created-at",
])
const ACTIVATION_ROLLBACK_SWITCH_OPTIONS = new Set(["--json"])

function validateTopLevelArgs(command, args, valueOptions, switchOptions) {
  let help = false
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i]
    if (arg === "--help" || arg === "-h") {
      help = true
      continue
    }
    if (switchOptions.has(arg)) continue
    if (valueOptions.has(arg)) {
      const value = args[i + 1]
      if (value === undefined || value.startsWith("--")) {
        return { error: `${arg} requires a value`, help: false }
      }
      i += 1
      continue
    }
    if (arg.startsWith("-")) return { error: `unknown option '${arg}' for ${command}`, help: false }
    return { error: `unexpected argument '${arg}' for ${command}`, help: false }
  }
  return { error: null, help }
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

  if (noun === "init") {
    const parsed = validateTopLevelArgs("init", rest, INIT_VALUE_OPTIONS, INIT_SWITCH_OPTIONS)
    if (parsed.error) return fail(parsed.error)
    if (parsed.help) return print(INIT_HELP)
    const exit = await forward(PROFILE_INIT_SCRIPT, rest)
    if (exit !== null) process.exitCode = exit
    return
  }

  if (noun === "doctor") {
    const parsed = validateTopLevelArgs("doctor", rest, DOCTOR_VALUE_OPTIONS, DOCTOR_SWITCH_OPTIONS)
    if (parsed.error) return fail(parsed.error)
    if (parsed.help) return print(DOCTOR_HELP)
    const exit = await forward(PROJECT_DOCTOR_SCRIPT, rest)
    if (exit !== null) process.exitCode = exit
    return
  }

  if (noun === "eval") {
    if (rest.length === 0) return fail("eval needs a verb: list, check, run, compare, inspect or economics")
    if (rest[0] === "--help" || rest[0] === "-h") return print(EVAL_HELP)
    const verb = rest[0]
    const args = rest.slice(1)
    const help = {
      list: EVAL_LIST_HELP,
      check: EVAL_CHECK_HELP,
      run: EVAL_RUN_HELP,
      compare: EVAL_COMPARE_HELP,
      inspect: EVAL_INSPECT_HELP,
      economics: EVAL_ECONOMICS_HELP,
    }
    if (!hasOwn(help, verb)) {
      return fail(`unknown eval verb '${verb}' (CLI2 supports list, check, run, compare, inspect and economics only)`)
    }
    if (args.includes("--help") || args.includes("-h")) return print(help[verb])
    if (verb === "economics") {
      const exit = await forward(AUDIT_ECONOMICS_SCRIPT, args)
      if (exit !== null) process.exitCode = exit
      return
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
    if (rest.length === 0) return fail("evidence needs a verb: run, audit, status, list, show, explain, pending or context")
    if (rest[0] === "--help" || rest[0] === "-h") return print(EVIDENCE_HELP)
    const verb = rest[0]
    const args = rest.slice(1)
    const legacy = {
      run: [CHECK_EVAL_RUN_SCRIPT, EVIDENCE_RUN_HELP],
      audit: [CHECK_EVIDENCE_SCRIPT, EVIDENCE_AUDIT_HELP],
    }
    const queries = {
      status: EVIDENCE_STATUS_HELP,
      list: EVIDENCE_LIST_HELP,
      show: EVIDENCE_SHOW_HELP,
      explain: EVIDENCE_EXPLAIN_HELP,
      pending: EVIDENCE_PENDING_HELP,
      context: EVIDENCE_CONTEXT_HELP,
    }
    const isLegacy = hasOwn(legacy, verb)
    if (!isLegacy && !hasOwn(queries, verb)) {
      return fail(`unknown evidence verb '${verb}' (supported: run, audit, status, list, show, explain, pending, context)`)
    }
    if (args.includes("--help") || args.includes("-h")) {
      return print(isLegacy ? legacy[verb][1] : queries[verb])
    }
    const exit = await forward(isLegacy ? legacy[verb][0] : EVIDENCE_CONTEXT_SCRIPT, isLegacy ? args : [verb, ...args])
    if (exit !== null) process.exitCode = exit
    return
  }

  if (noun === "spec") {
    if (rest.length === 0) return fail("spec needs a verb: check, contract, frontier or project")
    if (rest[0] === "--help" || rest[0] === "-h") return print(SPEC_HELP)
    const verb = rest[0]
    const args = rest.slice(1)
    const table = {
      check: [SPEC_CHECK_SCRIPT, SPEC_CHECK_HELP],
      contract: [SPEC_CONTRACT_SCRIPT, SPEC_CONTRACT_HELP],
      frontier: [DECISION_FRONTIER_SCRIPT, SPEC_FRONTIER_HELP],
      project: [DOMAIN_PROJECTION_SCRIPT, SPEC_PROJECT_HELP],
    }
    if (!hasOwn(table, verb)) return fail(`unknown spec verb '${verb}' (CLI3 supports check, contract, frontier and project only)`)
    if (args.includes("--help") || args.includes("-h")) return print(table[verb][1])
    const exit = await forward(table[verb][0], args)
    if (exit !== null) process.exitCode = exit
    return
  }

  if (noun === "implementation") {
    if (rest.length === 0) return fail("implementation needs a verb: contract or receipt")
    if (rest[0] === "--help" || rest[0] === "-h") return print(IMPLEMENTATION_HELP)
    const verb = rest[0]
    const args = rest.slice(1)
    const table = {
      contract: [IMPLEMENTATION_CONTRACT_SCRIPT, IMPLEMENTATION_CONTRACT_HELP],
      receipt: [IMPLEMENTATION_RECEIPT_SCRIPT, IMPLEMENTATION_RECEIPT_HELP],
    }
    if (!hasOwn(table, verb)) return fail(`unknown implementation verb '${verb}' (CLI3 supports contract and receipt only)`)
    if (args.includes("--help") || args.includes("-h")) return print(table[verb][1])
    const exit = await forward(table[verb][0], args)
    if (exit !== null) process.exitCode = exit
    return
  }

  if (noun === "bootstrap") {
    if (rest.length === 0) return fail("bootstrap needs a verb: state or rust")
    if (rest[0] === "--help" || rest[0] === "-h") return print(BOOTSTRAP_HELP)
    const verb = rest[0]
    const args = rest.slice(1)
    if (verb === "state") {
      if (args.includes("--help") || args.includes("-h")) return print(BOOTSTRAP_STATE_HELP)
      if (!args.includes("--json")) return fail("bootstrap state requires --json")
      const exit = await forward(HARNESS_STATE_SCRIPT, args)
      if (exit !== null) process.exitCode = exit
      return
    }
    if (verb === "rust") {
      if (args.includes("--help") || args.includes("-h")) return print(BOOTSTRAP_RUST_HELP)
      const exit = await forward(BOOTSTRAP_RUST_SCRIPT, args)
      if (exit !== null) process.exitCode = exit
      return
    }
    return fail(`unknown bootstrap verb '${verb}' (CLI3 supports state and rust only)`)
  }

  if (noun === "capability") {
    if (rest.length === 0) return fail("capability needs a verb: list, show or doctor")
    if (rest[0] === "--help" || rest[0] === "-h") return print(CAPABILITY_HELP)
    const verb = rest[0]
    const args = rest.slice(1)
    const table = {
      list: [CAPABILITY_DISCOVERY_SCRIPT, CAPABILITY_LIST_HELP],
      show: [CAPABILITY_DISCOVERY_SCRIPT, CAPABILITY_SHOW_HELP],
      doctor: [CAPABILITY_DISCOVERY_SCRIPT, CAPABILITY_DOCTOR_HELP],
    }
    if (!hasOwn(table, verb)) {
      return fail(`unknown capability verb '${verb}' (CLI4 read-only supports list, show and doctor only)`)
    }
    if (args.includes("--help") || args.includes("-h")) return print(table[verb][1])
    if (verb === "show") {
      let hasSkill = false
      for (let i = 0; i < args.length; i += 1) {
        const arg = args[i]
        if (arg === "--skill") {
          const value = args[i + 1]
          if (value === undefined || value.startsWith("--")) return fail("--skill requires a skill id")
          hasSkill = true
          i += 1
          continue
        }
        if (arg === "--project" || arg === "--host" || arg === "--skills" || arg === "--skills-index") {
          const value = args[i + 1]
          if (value === undefined || value.startsWith("--")) return fail(`${arg} requires a value`)
          i += 1
          continue
        }
        if (arg === "--json" || arg.startsWith("-")) continue
        hasSkill = true
      }
      if (!hasSkill) return fail("capability show requires a skill id")
    }
    const exit = await forward(table[verb][0], [verb, ...args])
    if (exit !== null) process.exitCode = exit
    return
  }

  if (noun === "activation") {
    if (rest.length === 0) return fail("activation needs a verb: plan, apply or rollback")
    if (rest[0] === "--help" || rest[0] === "-h") return print(ACTIVATION_HELP)
    const verb = rest[0]
    const args = rest.slice(1)
    if (verb === "plan") {
      if (args.includes("--help") || args.includes("-h")) return print(ACTIVATION_PLAN_HELP)
      const exit = await forward(CAPABILITY_PROFILE_SCRIPT, args)
      if (exit !== null) process.exitCode = exit
      return
    }
    if (verb === "apply" || verb === "rollback") {
      const parsed = validateTopLevelArgs(
        `activation ${verb}`,
        args,
        verb === "apply" ? ACTIVATION_APPLY_VALUE_OPTIONS : ACTIVATION_ROLLBACK_VALUE_OPTIONS,
        verb === "apply" ? ACTIVATION_APPLY_SWITCH_OPTIONS : ACTIVATION_ROLLBACK_SWITCH_OPTIONS,
      )
      if (parsed.error) return fail(parsed.error)
      if (parsed.help) return print(verb === "apply" ? ACTIVATION_APPLY_HELP : ACTIVATION_ROLLBACK_HELP)
      const exit = await forward(
        verb === "apply" ? ACTIVATION_APPLY_SCRIPT : ACTIVATION_ROLLBACK_SCRIPT,
        args,
      )
      if (exit !== null) process.exitCode = exit
      return
    }
    return fail(`unknown activation verb '${verb}' (CLI4 supports plan, apply and rollback only)`)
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
