# Peritia CLI

Status: **mixed evidence family + portable bundle slice** — `V2.32.0`
`SPEC-0223`/`ADR-0015` adds the additive `evidence export` (explicit write) and
`evidence inspect-bundle` (read-only) verbs with the active frozen
`cli-contract-v2` contract, byte-identical historical `cli-contract-v1.json`
provenance and a versioned 1.0.0 portable directory bundle manifest; `SPEC-0224`
adds a separate read-only deterministic assurance projection runtime script
(`scripts/evidence-assurance.mjs`, documented below) with no new `peritia`
verb/option or contract-version change; `SPEC-0225` adds a separate read-only
deterministic review-ready projection runtime script
(`scripts/evidence-review-ready.mjs`, documented below) and a temp-only
external-side Python consumer template, also with no new `peritia` CLI
verb/option/alias or contract-version change; plus the
**CLI4 capability slice** — read-only capability discovery/doctor and
plan-only activation planning (`V2.16.0`, issues #89/#101) plus
the `V2.21.0` explicit authorized **project-local activation apply/rollback**
slice (`SPEC-0176`, failure reporting observed/recovery-required qualified by
`SPEC-0179`, bounded durable journal/reconciliation and read-only doctor
activation status added by `SPEC-0182`, cooperative exclusive project lock,
stale-lock safety and race-hardened path/target revalidation added by
`SPEC-0183`), plus the `V2.27.0` additive read-only evidence discovery/query
and bounded handover context verbs (`SPEC-0191`, issue #118), after
CLI3 (`V2.11.0`, issue #88), CLI2 (`V2.11.0`, issue #87), CLI1 (`V2.10.0`, issue
#86) and CLI0 (`V2.7.0`, issue #85), plus the `V2.19.0` **first-run** top-level
commands `peritia init` and `peritia doctor` (`SPEC-0172`), plus the `V2.20.0`
explicit enforced review boundary behind `peritia review gate --enforce`
(`SPEC-0173`). One local,
thin entry point forwarding existing evaluation/model-free and
explicit paid/model operations, evidence/review operations, read-only
spec/implementation/decision/helper and bootstrap inspection operations,
read-only capability discovery/doctor and plan-only activation planning,
first-run project profile writing/project doctor, and explicit authorized
project-local activation apply/rollback to the existing scripts. The bounded
read-only `capability list|show|doctor` family (`SPEC-0195`) and the mixed
`evidence` family (read-only `SPEC-0209` verbs plus additive explicit-write
`export` and read-only `inspect-bundle` per `SPEC-0223`/ADR-0015) are parsed
through the typed Commander registry in `src/cli/**` (ADR-0011) and
`bin/peritia.mjs` is their thin launcher plus static dispatch for every other
command; remaining CLI families keep static dispatch. The active frozen CLI
contract oracle is `cli-contract-v2` (v1 fixture bytes stay byte-identical). The
legacy `scripts/*.mjs` entry points remain authoritative; global installer,
sync, npm/registry packaging, automated publication and other authority
operations remain deferred/unavailable (the preview deterministic release
archive builder/verifier and tag-triggered **draft** GitHub Release workflow
are separate maintainer tools with a human publish gate, documented in
[`guides/release-archive.md`](guides/release-archive.md)).

The concise [README](../README.md) links here for the detailed CLI
flags/exits/authority contract and compatibility note; the former README
command/effect summary lives in this canonical contract instead of the landing
page.

## Runtime and entry point

- Node 24 ESM (same as CI; `package.json` `engines.node: ">=24"`; tested on
  v24.22.3). One exact-pinned runtime dependency, `commander@15.1.0` (MIT,
  Node `>=22.12.0`, zero transitive runtime dependencies, lockfile integrity),
  is imported only under `src/cli/**` for the two bounded Commander-owned
  families (`capability list|show|doctor` and the mixed read-only/explicit-write
  `evidence` family) (ADR-0011/ADR-0015, enforced by the
  `cli-library-confinement` boundary rule); there is
  no other runtime
  dependency and no npm/registry release, global install or claimed published
  artifact. The preview release archive includes only the allowlisted Commander
  runtime closure (`package.json`, `index.js`, `lib/*.js`, `LICENSE`) with
  pinned license/provenance metadata and runs offline without npm install; its
  builder/verifier and draft workflow are documented in
  [`guides/release-archive.md`](guides/release-archive.md) and are not
  `peritia` CLI verbs. Pinned development tooling remains development-only.
- Entry point: `bin/peritia.mjs`, exposed in the local package as
  `bin.peritia`. In a checkout run it with `./bin/peritia.mjs` or
  `node bin/peritia.mjs`.
- Help and version are model-free:
  - `peritia --help`, `-h`, `help`
  - `peritia --version`, `-v` (reads local `package.json` version)
  - `peritia eval --help`, `peritia eval list --help`, `peritia eval check --help`, `peritia eval run --help`, `peritia eval compare --help`, `peritia eval inspect --help`, `peritia eval economics --help`
  - `peritia skill --help`, `peritia skill lint --help`
  - `peritia review --help`, `peritia review packet --help`, `peritia review gate --help`
  - `peritia evidence --help`, `peritia evidence run --help`, `peritia evidence audit --help`,
    `peritia evidence status --help`, `peritia evidence list --help`, `peritia evidence show --help`,
    `peritia evidence explain --help`, `peritia evidence pending --help`, `peritia evidence context --help`,
    `peritia evidence export --help`, `peritia evidence inspect-bundle --help`
  - `peritia spec --help`, `peritia spec check --help`, `peritia spec contract --help`, `peritia spec frontier --help`, `peritia spec project --help`
  - `peritia implementation --help`, `peritia implementation contract --help`, `peritia implementation receipt --help`
  - `peritia bootstrap --help`, `peritia bootstrap state --help`, `peritia bootstrap rust --help`
  - `peritia capability --help`, `peritia capability list --help`, `peritia capability show --help`, `peritia capability doctor --help`
  - `peritia activation --help`, `peritia activation plan --help`, `peritia activation apply --help`, `peritia activation rollback --help`
  - `peritia init --help` (`-h`), `peritia doctor --help` (`-h`)

## CLI contract

- **Shape:** noun + verb (`peritia <noun> <verb> ...`), dispatched by a small
  static table, except the top-level first-run commands `peritia init` and
  `peritia doctor` documented separately below. Only the CLI0–CLI4
  capability commands (read-only/plan-only plus the explicit authorized
  project-local activation apply/rollback write slice) and those two first-run
  commands are dispatched;
  unsupported nouns and verbs fail with wrapper exit 2 on stderr without
  starting a child. Unknown options are forwarded to the legacy script, which
  validates them and preserves its exit 2/stderr (except `skill lint`, whose
  `--root` validation stays wrapper-owned, `bootstrap state`, whose `--json`
  requirement stays wrapper-owned, CLI4 `capability`/`activation plan`, whose
  missing/unknown verbs, missing `show` skill id and missing option values for
  `show` are wrapper-owned, `activation apply`/`rollback`, whose option
  syntax/help/unknown options/missing values/unexpected arguments are
  wrapper-owned without a child, and top-level `init`/`doctor`, whose unknown
  options/unexpected arguments/missing option values are wrapper-owned and exit
  2 without a child).
- **Forwarding:** argv arrays are passed to `process.execPath` with the existing
  scripts (`eval.mjs`, `audit-eval-economics.mjs`, `validate-skills.mjs`,
  `review-packet.mjs`, `check-review-gate.mjs`, `check-eval-run.mjs`,
  `check-evidence.mjs`, `spec-check.mjs`, `spec-contract.mjs`,
  `decision-frontier.mjs`, `domain-projection.mjs`,
  `implementation-contract.mjs`, `implementation-receipt.mjs`,
  `capability-discovery.mjs`, `capability-profile.mjs`,
  `activation-apply.mjs`, `activation-rollback.mjs`, `profile-init.mjs`,
  `project-doctor.mjs`, and the
  bootstrap skill's `harness-state.mjs`/`bootstrap-rust.mjs`); no shell, no
  string interpolation, no flag rewriting, no JSON wrapper. Child stdout/stderr
  are inherited unchanged; child exit codes are preserved; a child signal is
  re-raised on the wrapper. For the Commander-owned `capability` pilot and
  `evidence` family the typed definitions in `src/cli/**` validate/translate
  argv and return the unchanged forward request (`capability` and evidence
  queries use `[verb, ...args]`; `evidence run|audit` forward args unchanged).
  Remaining CLI families keep static dispatch and do not use Commander.
- **Output:** help/version and successful child output go to stdout; wrapper
  diagnostics go to stderr. No banner, ANSI, prompt or extra JSON wrapper; no
  fake JSON on operations without a verified machine contract.
- **Root/path semantics:** relative paths resolve from the caller's current
  directory exactly as in the legacy scripts. `eval` forwards `--root <path>`
  unchanged; omitting it preserves `eval.mjs`'s legacy installed-root discovery.
  `skill lint` requires exactly `--root <path>` and forwards it to
  `validate-skills.mjs`. Use absolute paths when invoking from outside the
  repository. Legacy `eval run`/`eval compare` write run artifacts under the
  legacy store (`~/.local/share/opencode/evals` by default); the wrapper adds no
  writes of its own. `spec check` derives its git repository root from the
  caller's cwd: `--base` reads that repo's diff, and invoking it from outside a
  git repository preserves the legacy error even with an absolute `--spec`
  path. Bootstrap script paths resolve relative to this checkout's entry point.
  CLI4 `capability` and `activation plan` default `--project` to the caller's
  cwd and observe native project roots (`.opencode/skills`, `.github/skills`,
  `.claude/skills`) plus global host roots (`~/.config/opencode/skills`,
  `~/.agents/skills`, `~/.claude/skills`) read-only; use an absolute path or
  `--project <dir>` from outside a project. Top-level `init` and `doctor`
  default `--project` to the caller's cwd; `init` writes only
  `<project>/.peritia/profile.json` and `doctor` is read-only. `activation
  apply`/`rollback` default `--project` to the caller's cwd and write only
  exact project-local native root links and
  `.peritia/activation/{journal,backup,receipt}.json` plus the cooperative
  lock directory `.peritia/activation/lock/owner.json`; they refuse symlinked
  state/host roots escaping the project, unmanaged targets and global/personal
  roots. Host availability
  is inferred only from observed root presence and version is reported unknown
  (no process probe); unsupported `codex`/`pi` and unknown hosts are reported,
  never planned.
- **Read-only/model-free vs explicit paid/model:** `eval list`, `eval check`,
  `eval inspect` status/`--replay`/`--leaks`, `eval compare <run-dir-a>
  <run-dir-b>`, `eval economics`, `skill lint`, `review gate`, `evidence run`,
  `evidence audit`, all CLI3 spec/implementation/decision/domain/bootstrap
  commands, all CLI4 capability discovery/doctor and activation plan commands,
  top-level `init`/`doctor` and explicit project-local activation apply/rollback
  never call a model or network; CLI4 capability discovery/doctor and
  activation plan are read-only, `init` performs only the
  explicit project profile write, `doctor` is read-only, and activation
  apply/rollback perform only the approved bounded project-local link/state
  transaction. `eval run` and `eval compare <skill> <n>` are **explicit paid/model
  operations** whose model/auth, isolation, resume, cache, early-stopping,
  execution/grading identity and artifact behavior is inherited unchanged from
  `eval.mjs`; `eval run --level smoke` is staging-only and calls no model;
  `eval inspect --judge` is an explicit model operation only when requested.
  The wrapper itself performs no model, network, shell or filesystem writes.
  `review packet` follows the legacy collector: it reads git/spec/receipt files
  and runs caller-supplied check descriptors; the wrapper adds no trust.
- **CLI3 assessment vs authority:** `spec check`, `spec contract`, `spec
  frontier`, `spec project`, `implementation contract`, `implementation
  receipt`, `bootstrap state --json` and `bootstrap rust` are read-only
  assessments/observations. They never grant merge/execution approval, change
  policy or write. `implementation contract --stamp` prints to stdout and never
  writes; `bootstrap rust --plan` is plan-only. `bootstrap state` requires
  `--json` at the wrapper: missing `--json` fails with wrapper exit 2 without
  starting a child, while `--json`, `--scope <relative-dir>` and optional `dir`
  preserve the legacy exit 0 readable / 64 unreadable behavior. Legacy
  `harness-state` default text mode can execute repository smoke commands
  (`just smoke`, `node --check`, `python3 -m py_compile`) and is intentionally
  not exposed through the wrapper.
- **Cost and unknown boundary:** legacy JSON run/compare artifacts record
  per-draw `execution.cost` and token data, while the legacy text scorecard
  displays clean tokens median and duration rather than a cost aggregate; `eval
  economics` aggregates recorded tokens/timing and reports phases and cache
  lookup telemetry as `unknown`. CLI2 adds no cost aggregation, pricing,
  estimation or unknown-to-zero conversion.
- **Verified contracts, no invented protocol:** CLI2 forwards the existing
  `eval.mjs` run/compare/inspect flags and arguments and the existing
  `audit-eval-economics.mjs` `--store`/`--json` arguments with inherited stdio;
  no new eval flags, stdin protocol, JSON wrapper or schema is added. `--json`
  is forwarded only where the legacy script supports it.

### Top-level first-run commands (`V2.19.0`, `SPEC-0172`)

These are top-level commands, not part of the noun + verb table. The wrapper
forwards argv unchanged after validating option syntax; help exits 0 stdout-only
and unknown options/unexpected arguments/missing option values exit 2 without a
child.

| Command | Forwards to | Boundary and notes |
| --- | --- | --- |
| `peritia init [options]` | `scripts/profile-init.mjs [...]` | **explicit project profile writer**. Defaults to OpenCode + built-in `core`; writes only `<project>/.peritia/profile.json` (creating a real `.peritia` directory when needed), refuses an existing profile without `--force`, refuses a symlinked/non-directory `.peritia` path or symlinked/non-regular profile path even with `--force` (zero writes), and validates hosts (`opencode`, `copilot`, `claude` in priority order; `codex`/`pi`/unknown rejected), built-in profile (`core`, `python`, `rust`) and extra `--skill` ids against the skills index before any refusal/write. Flags: `--project <dir>`, `--host <list>` (comma-separated or repeatable), `--profile <name>`, `--skill <id>` (repeatable), `--json`, `--force`, `--skills <dir>`, `--skills-index <path>`, `--help`/`-h`. Exit 0 created/overwritten, 1 refused existing/unsafe path (zero writes), 2 usage/read/validation error (zero writes). Never creates symlinks, applies/installs, calls a model/network or mutates global config; next-command hints name `peritia doctor` and `peritia activation plan`. |
| `peritia doctor [options]` | `scripts/project-doctor.mjs [...]` | **read-only profile-scoped project doctor**. Resolves the project `.peritia/profile.json` v1 and reports only that profile's skills (enabled/disabled/manual/required entries), project host roots, readiness, shadows/duplicates/conflicts and recovery while suppressing unrelated global skills; global duplicate/shadow checks still cover profile skill names. Also reports additive read-only activation status (`activation` JSON object + text section) with status values inactive/applied/rolled_back/failed/verified-recovery/recovery-required/incomplete-journal/broken plus an `active` boolean, journal/receipt/backup digests, per-target classified state, affected targets, errors and next steps; never writes, recovers or follows unsafe symlinks, and malformed/version-incompatible state is an explicit broken finding rather than a crash. Flags: `--project <dir>`, `--profile <path>`, `--skills <dir>`, `--skills-index <path>`, `--json`, `--help`/`-h`. Missing/malformed/unreadable or schema-invalid profiles exit 2 with a concise `peritia init` setup hint; exit 0 resolved/ready/no blocking findings, 1 findings/conflicts/not ready, 2 usage/read/parse error. Never writes, applies, installs, removes, runs a shell, calls a model/network or mutates global roots; activation summary is not readiness authority. |

**First-run boundaries.** `peritia init` writes only the compact project profile
(`version`, `name`, `extends`, `hosts` and non-empty `enabled` extras; no
`capabilities` field or globals). `peritia doctor` is strictly read-only.
Explicit authorized project-local activation apply/rollback is available through
`peritia activation apply`/`rollback` (`SPEC-0176`, exact plan digest + `--yes`,
durable bounded intent journal + preimage backup before mutation, apply
receipt, drift-refusing rollback; `SPEC-0179` observes post-compensation state
and reports verified restoration or `recovery-required` with affected targets/
next steps; `SPEC-0182` adds file+parent fsync/atomic-rename ordering where
supported, observed reconciliation of interrupted transactions, prior rollback
ownership preservation, and additive read-only activation status in existing
`peritia doctor`; `SPEC-0183` adds a cooperative exclusive project lock at
`.peritia/activation/lock/owner.json` for apply/rollback (live/unreadable/
malformed/unknown-version lock refuses exit 1 with zero writes; verified stale
locks are reclaimed with atomic claim/recheck/restore and only the
invocation's own token is released in finally; `plan`/read-only `doctor` do not
take the lock), immediate full ancestor-path/target revalidation before every
mutation/state write/compensation, no-clobber exclusive create-link and
fail-closed race refusals; process termination vs power-loss/platform limits
are documented; supported lock/revalidation scope is POSIX macOS/Linux local
project filesystems with no NFS/cross-user/distributed/global lock or
sandbox/PKI claim and documented same-user hostile race/TOCTOU limits; no new
recovery command; see
[`activation.md`](analysis/profiles/activation.md),
[`activation-recovery.md`](analysis/profiles/activation-recovery.md) and
[`evals/activation-concurrency.md`](evals/activation-concurrency.md)). Sync,
global installer, npm/registry distribution, automated publication and
contextual automatic activation remain planned/unavailable; read-only
capability discovery/doctor and plan-only `peritia activation plan` remain
available for inspection. The preview deterministic release archive
builder/verifier and draft GitHub Release workflow are separate maintainer
tooling with a human publish gate; see
[`guides/release-archive.md`](guides/release-archive.md).

### CLI0 commands

| Command | Forwards to | Notes |
| --- | --- | --- |
| `peritia eval list [skill]` | `scripts/eval.mjs list [...]` | accepts existing flags `--root <path>`, `--case <n>`, `--tag <list>`, `--level <level>`, `--json`; legacy validation/exit codes preserved |
| `peritia eval check [skill]` | `scripts/eval.mjs check [...]` | accepts existing flags `--root <path>`, `--case <n>`, `--tag <list>`, `--json`; parses/validates/dry-stages fixtures, no model |
| `peritia skill lint --root <path>` | `scripts/validate-skills.mjs --root <path>` | requires `--root`; rejects unknown/duplicate options at the wrapper (exit 2); paths with spaces stay one argv element |

### CLI1 commands

| Command | Forwards to | Boundary and notes |
| --- | --- | --- |
| `peritia review packet [options]` | `scripts/review-packet.mjs [...]` | evidence collection only, not a gate or merge approval; forwards `--repo`, `--base`, `--head`, `--spec`, `--checks`, `--receipt`, `--trusted-producer`, `--created-at`, `--id`, `--json`; caller-supplied check descriptors are handled by the legacy collector and the wrapper adds no trust. Explicit opt-in project-local publication: `--store-publish` (optional `--store-run-id <run-id>`) additionally publishes the exact collected packet and embedded receipt artifacts under `.peritia/evidence/runs/<run-id>/{manifest.json,artifacts/packet.json,receipts/}` derived from `--repo` through the shared immutable store adapter; absent the flag stdout/stderr/exits are unchanged and nothing is written; publication is deterministic/no-clobber and fails closed exit 2 on conflict/unsafe/read-only/unsupported input (a deterministic `store: created|idempotent ...` line goes to stderr) |
| `peritia review gate [options]` | `scripts/check-review-gate.mjs [...]` | **assessment or explicit enforced review boundary**. Assessment (default) computes the pure `ReviewGateDecision` (`allow`, `deny`, `incomplete`, `requires_approval`) from `--input <fixture>` (assessment-only) or `--packet/--findings/--verdict`, `--trusted-producer`, `--authorized-exception`, `--now`, `--json`; exit 0 for any valid assessment result, 2 for usage/read/JSON/argument errors; embedded fixture `gateOptions` are assessment-only. Explicit opt-in stored packet: `--stored-packet <run-id>/<artifact-ref>` replaces `--packet` with one exact stored reference resolved through the shared adapter (assessment requires `--store-project <dir>`; `--enforce` defaults to the `--repo` project root and refuses a mismatch when both are supplied; no implicit lookup/glob/guess/fallback); manifest/packet/receipt version, digest, integrity, lineage and containment are validated and missing/corrupt/conflicting/unsupported data exits 2 deterministically with identical decision/output/exit/authority semantics to the equivalent file and no writes/trust uplift. `--enforce` adds `--repo <dir> --base <rev> --head <rev> --spec <repo-relative-path> --checks <descriptor-json>` plus optional `--required-check <id>`; it freshly observes current subject/spec/policy/check/input facts locally through the protected caller-controlled adapter/handover (reusing collector helpers; no separate observation JSON authority file), treats packet receipts as claims, takes trusted producers/exceptions/required checks/`--now` only from the caller, and exits 0 only for `allow`, 1 for `deny`/`incomplete`/`requires_approval`, 2 for invalid invocation/read/observation error. `--now` is validated whenever supplied; an expiring exception requires a valid independent `--now` in enforced mode. The enforced-only `--semantic-authority <file>` (at most once; rejected in assessment mode) is a separately supplied caller JSON authority file bounded to <= 1 MiB UTF-8, JSON depth <= 32 and duplicate-key-safe parsing; it must contain exactly `subject` (`reviewed_subject_digest`, `spec_digest`, `policy_digest`), `subjectiveCriteria`, `semanticJudgments` (exact nonempty `id`, `criterion` and nonblank `statement`) and `evidenceEligibility` (exact `criterion` and deterministic `reference`). Deterministic coverage requires explicit exact-case `check:<id>`, `predicate:<id>` or `receipt:<id>#<predicate-id>` references authorized for the exact criterion in `evidenceEligibility` and freshly observed as passing; bare aliases, whole-receipt `receipt:<id>`, observation-presence refs, extra delimiters, control characters and duplicate observed identities fail closed. Semantic support (`semantic:<judgment-id>`) requires an explicit caller judgment for that criterion, and semantic-only satisfied coverage requires the criterion in `subjectiveCriteria`; semantic support is disclosed as caller judgment, never deterministic proof. Missing/malformed/stale/mismatched binding or eligibility never restores permissive coverage, and omitted/empty `evidence_refs` cannot satisfy coverage in enforcement (offline assessment and historical read behavior are unchanged). Malformed invocation/read/JSON/shape exits 2; well-formed unknown criteria/identities or other enforcement failures yield a named non-allow decision and exit 1. Caller eligibility and judgments are accountable assertions, not relevance proof, identity authentication, reviewer independence or merge authority. A decision is policy data, never semantic approval, write or merge authorization |
| `peritia evidence run <run-dir>...` | `scripts/check-eval-run.mjs [...]` | **read-only assessment** of eval run directories (leaks, contamination, lost gate, provenance, aborted/incomplete runs); not a gate or permission; exits 0/1/2 preserved |
| `peritia evidence audit [options]` | `scripts/check-evidence.mjs [...]` | **read-only assessment** of evidence citations in coverage/matrix docs and the local store; `--store`, `--strict`, `--json`; not a gate or permission; exits 0/1/2 preserved |
| `peritia evidence status [options]` | `scripts/evidence-context.mjs status [...]` | **read-only query** over `.peritia/evidence` + explicit current context; `--project <dir>`, `--current <file>`, `--json`; missing/empty store explicit, no writes/init/check execution/model/network; current subject/policy/spec/required checks/trusted producers/exceptions/time absent -> unknown/ineligible; exits 0/1/2 (see exit table below) |
| `peritia evidence list [options]` | `scripts/evidence-context.mjs list [...]` | **read-only stored-run listing**; `--project`, `--current`, `--run <id>`, `--spec <id>`, `--limit <n>` (1..5000), `--json`; stable ids/ordering, bounded list limit, read-time artifact validation; no writes/model/network |
| `peritia evidence show [options]` | `scripts/evidence-context.mjs show [...]` | **read-only run detail** (`--run <id>` required); `--project`, `--current`, `--json`; manifest/packet/receipts/predicates/lineage/provenance/eligibility/claims, untrusted artifact Markdown redacted/escaped; no writes/model/network |
| `peritia evidence explain [options]` | `scripts/evidence-context.mjs explain [...]` | **read-only bidirectional trace** (`--run <id>` required); `--obligation <id>`, `--predicate <id>`, `--current`, `--project`, `--json`; obligation -> binding -> predicate -> observation/execution -> receipt -> assessment plus reverse traversal and ineligibility reasons; no graph DB/query DSL |
| `peritia evidence pending [options]` | `scripts/evidence-context.mjs pending [...]` | **read-only pending obligations**; `--project`, `--current`, `--run`, `--spec`, `--task`, `--obligation`, `--predicate`, `--json`; explicit AC/OB/REASONS-style obligations and first-slice manual confirmed bindings (`confirmed: true` + `confirmed_by`), absent binding unresolved; scoped exceptions/next steps; no invented requirement/authorization/model verdict |
| `peritia evidence context [options]` | `scripts/evidence-context.mjs context [...]` | **read-only bounded handover context**; `--project`, `--current`, `--run`, `--spec`, `--task`, `--obligation`, `--predicate`, `--max-bytes <n>` (default 4096), `--max-chars <n>`, `--json`; deterministic cap, required unknowns always preserved, explicit truncation/omissions, verified vs pending, rationale/next steps; raw logs/transcripts/source/secrets excluded by default; artifact Markdown treated as untrusted data |
| `peritia evidence export --run <id> --output <path> [--project <dir>] [--json]` | `scripts/evidence-bundle.mjs export [...]` | **explicit write** (the only write in the evidence family; `forward-explicit-write`): exports one stored run to a new directory bundle with versioned `1.0.0` manifest. `--run`/`--output` required; `--project` uses the existing read-only project-root resolution (no global fallback); `--output` resolves from cwd and any existing path is refused. Allowlisted exact-byte copy of store-manifest-referenced packet/receipt artifacts + source store manifest (never rehash/normalize provenance); same-parent staged publication, per-file fsync, atomic no-clobber output reservation, manifest-last and parent-directory fsync where supported; fail closed with `recovery-required`/cleanup diagnostics on durability/cleanup failure; no inclusion flag, raw logs/transcripts/source/secrets/credentials excluded by default with best-effort leak/redaction refusal (not a DLP guarantee); never mutates the source store or paths outside output; JSON schema `peritia/evidence-bundle-result/1`; exits 0 exported, 1 refused/finding/partial/recovery-required, 2 usage/parse error |
| `peritia evidence inspect-bundle <path> [--current <file>] [--json]` | `scripts/evidence-bundle.mjs inspect-bundle [...]` | **strictly read-only** (`forward-read-only`): validates bundle manifest schema/version `1.0.0`, path containment, duplicate/conflicting entries, bounded size/count, exact-byte and canonical-json digests, packet/receipt/source-manifest validity and lineage; optional `--current <file>` uses the existing evidence-context input shape for explicit current facts (no implicit git/collector/check observation; absent stays `unknown`); never extracts, executes, writes, calls a model/network or follows untrusted paths/symlinks; reports integrity, recorded provenance/applicability and authorization separately and never uplifts trust/approval/current eligibility; JSON schema `peritia/evidence-bundle-result/1` or ordered text; exits 0 valid/no findings (explicit omissions/unknowns are data), 1 findings, 2 usage/read/parse error |

`SPEC-0224` does **not** add a `peritia evidence` verb, option, alias or frozen
contract change. It adds a separate read-only runtime script documented in
[Read-only assurance projection runtime script](#read-only-assurance-projection-runtime-script-v2320-spec-0224) below.

#### Read-only evidence queries (V2.27.0, `SPEC-0191`)

`peritia evidence status|list|show|explain|pending|context` are additive
read-only queries over the project-local store and explicitly supplied current
facts; existing `evidence run`/`evidence audit` behavior, args and exits are
unchanged, and unsupported evidence verbs exit 2 without a child. They never
write, initialize `.peritia`, cache, execute checks, call a model/network or
change policy. They reuse existing store/evidence-contract/review-gate
validation and ADR-0009 assessment vs enforced boundary separation; stored
receipts keep original provenance and `enforce_eligible: false` (never an
enforced gate allow). Current subject/policy/spec/required checks/trusted
producers/exceptions/authority/now come only from explicit `--current <json>`
(no implicit git/collector/check observation); absent/malformed context stays
unknown/ineligible. Historical validity never becomes current eligibility.
`pending` uses explicit AC/OB/REASONS obligations and first-slice manual
confirmed bindings; absent binding is unresolved and no requirement,
authorization or model verdict is invented. `context` enforces a
deterministic byte/character cap (no tokenizer/model), always preserves
`required_unknowns`, marks truncation/omissions, keeps `verified` vs `pending`
and excludes raw logs/transcripts/source/secrets by default; artifact Markdown
is redacted/quoted as untrusted data. See
[`analysis/evidence/discovery-and-handover.md`](analysis/evidence/discovery-and-handover.md)
and the [evidence lifecycle consumer guide](guides/evidence-lifecycle.md).

Exit semantics (documented and tested; never an approval/gate allow):

| Exit | Meaning |
| --- | --- |
| `0` | Query completed with no structural/availability findings; explicit `unknown`/`stale`/`pending`/`unresolved`/`ineligible`/`requires_approval` states, present-empty-store `status`/`list`/`context` results (explicit `store-empty` unknown, no finding), bounded-context cap truncation and `assessment_eligible` data are data only |
| `1` | Explicit findings: missing store (`store_missing`), requested run/object not present (`run_missing`, including on a present empty store), pending with no obligations (`missing_obligations`), corrupt/unsupported/invalid-lineage/invalid-packet/invalid-receipt, duplicate/conflict, red/missing required predicate (a valid scoped exception for a failed predicate yields `requires_approval` data without waiving missing observations), expired/mismatched/invalid exception, invalid supplied current context, missing required check definition, unmatched filter (`filter_no_match`) or store listing limit/size finding (`list_limit_exceeded`) |
| `2` | Usage/read/parse error: unknown verb/option, missing value/run, invalid limit/cap, unreadable/invalid current JSON, invalid `now`, unreadable project/root/IO error |

A present empty store is exit `0` with explicit `store-empty` for
`status`/`list`/`context`, exit `1` for `pending` (`missing_obligations`) or any
explicit missing `--run` (`run_missing`); listing-limit truncation preserves
store presence (`list_limit_exceeded`, never false `store_missing`/`store-empty`).
A valid scoped exception never waives a missing observation, which stays
`missing` with a `missing_predicate_evidence` finding and exit `1`.

#### Portable evidence bundles (V2.32.0, `SPEC-0223`, ADR-0015)

The two additive evidence verbs are parsed by the same typed Commander family
and forwarded unchanged to `scripts/evidence-bundle.mjs`:

```sh
node bin/peritia.mjs evidence export --run <run-id> --output <new-dir> --project . --json
node bin/peritia.mjs evidence inspect-bundle <new-dir> [--current current.json] --json
```

- **Manifest contract:** `contracts/evidence/bundle.schema.json` fixes the
  minimal versioned `1.0.0` directory manifest (`bundle-manifest.json`) with
  subject/policy/spec identity, producer, digest algorithm and distinct
  `exact-bytes`/`canonical-json` domains, original provenance, allowlisted
  bundle-relative artifacts (digest/size/reference), selected scope, lineage,
  explicit omissions/unknowns and assessment-vs-enforced labels; it does not
  duplicate the `evidence.schema.json` receipt schema. Absent/malformed/unknown/
  newer versions fail closed; no legacy bundle format and no silent rehash or
  trust uplift exist.
- **Result contract:** both verbs emit deterministic JSON schema id
  `peritia/evidence-bundle-result/1` (stable key order, sorted findings/entries,
  explicit codes/messages and bundle-relative paths, no untrusted absolute
  paths) or stable ordered text sections/counts (`outcome`, `exit`, `schema`,
  `authorization`, `enforce_eligible: false`, bundle/integrity/applicability/
  artifacts/omissions/unknowns/findings counts). `--json` selects JSON; exit
  mappings are exact (export `0` exported / `1` refused/finding/partial/
  recovery-required / `2` usage/parse error; inspect `0` valid/no findings /
  `1` findings / `2` usage/read/parse error). Neither verb grants eligibility,
  approval, enforced-allow or merge authority.

#### Read-only assurance projection runtime script (V2.32.0, `SPEC-0224`)

`SPEC-0224` adds a deterministic read-only assurance projection over the
existing `#118` `pending`/`context` query results. It is a documented runtime
script, **not** a `peritia` CLI verb/option/alias: `peritia evidence --help`
and the frozen `cli-contract-v1`/`cli-contract-v2` fixtures are unchanged.

```sh
node scripts/evidence-assurance.mjs [--project <dir>] [--current <file>] \
  [--run <id>] [--spec <id>] [--task <id>] [--obligation <id>] \
  [--predicate <id>] [--max-bytes <n>] [--json] [--help]
```

- **Read-only composition:** `scripts/evidence-assurance.mjs` is the thin CLI;
  `scripts/lib/evidence-assurance.mjs` reuses `queryEvidence` for `pending` and
  `context` with the same explicit-current validation, project-root resolution,
  filters and error handling; `src/capabilities/evidence/assurance-projection.ts`
  is pure effect-free strict TypeScript. The context query is requested with
  its maximum source cap so the projection owns `--max-bytes` truncation. No
  writes, `.peritia` initialization, cache, check execution, implicit
  git/collector observation, model/network or storage-layout traversal occurs.
- **Contract:** JSON schema id `peritia/evidence-assurance-projection/1`,
  contract `1.0.0`, `query_only: true`, assessment-only authorization,
  explicit assessment-vs-enforced/merge-authority boundary, `enforce_eligible:
  false`, current states/facts, store/filters, merged deduplicated/sorted
  pending+context findings and diagnostics, all visible obligations (with
  `pending_obligations` subset), required predicates, verified records,
  exceptions, counts, required unknowns, next steps, notes/rationale/exclusions,
  untrusted-data notice and projection-owned truncation/cap metadata. All
  existing `#118` states are explicit; there is no aggregate score, pass rate,
  overall green/approved flag or approval/merge permission. Markdown is stably
  ordered, quotes/escapes untrusted artifact text and omits raw logs,
  transcripts, source contents, secrets/credentials and absolute local paths.
  `--max-bytes <n>` bounds the projection's own JSON or Markdown output
  (default `8192`, positive integer up to the existing context cap); required
  unknowns are preserved under truncation and omitted refs/cap-exceeded states
  are explicit.
- **Exits:** `0` merged findings empty (explicit unknown/stale/pending/omitted
  states are data); `1` merged findings non-empty including
  `missing_obligations` for a present empty store with no obligations/required
  checks (projection still emitted); `2` usage/read/parse error (no partial
  projection). None is approval, eligibility or an enforced gate allow. The
  bounded CI publishing exemplar is
  [`guides/examples/evidence-publishing.yml`](guides/examples/evidence-publishing.yml)
  and is documented from
  [`guides/evidence-lifecycle.md`](guides/evidence-lifecycle.md).
- **Write safety and limits:** export stages in a same-parent temporary
  directory, fsyncs files and directories where supported, reserves the output
  directory atomically with no-clobber `mkdir` and writes the manifest last so
  a partial bundle is never complete; existing outputs, racing creations,
  unsafe/symlink paths, conflicts, incomplete/corrupt/unsupported sources and
  secret-like content are refused. Redaction/leak checks are best-effort, not
  a DLP guarantee, and no sensitive-inclusion flag exists. Import, archive/zip/
  tar formats, signing/PKI/encryption and live external consumer/Ordito
  integration remain queued (`#119` follow-ups); the source store and bundle
  remain same-user mutable with no PKI/signature/sandbox claim.

#### Review-ready projection runtime script (V2.32.0, `SPEC-0225`)

`SPEC-0225` adds a deterministic read-only review-ready projection over an
existing exported bundle plus explicit current facts. It is a documented
runtime script, **not** a `peritia` CLI verb/option/alias: the frozen CLI
contracts, `peritia evidence --help`, and the existing bundle/assurance
behavior are unchanged.

```sh
node scripts/evidence-review-ready.mjs --bundle <path> [--current <file>] [--json] [--help]
```

- **Read-only composition:** `scripts/evidence-review-ready.mjs` is the thin
  CLI; `scripts/lib/evidence-review-ready.mjs` resolves `--bundle`/`--current`
  from cwd, rejects unknown/duplicate options, missing values and positional
  arguments, and calls the read-only adapter entry point
  `reviewReadyEvidenceBundle` in `src/adapters/evidence/bundle-io.ts`, reusing
  the existing bounded bundle inspection/containment/current parsing. The pure
  strict-TS effect-free `src/capabilities/evidence/review-ready.ts` consumes
  only the additive pure detailed-facts helper `inspectBundleFactsDetailed` in
  `src/capabilities/evidence/bundle.ts`; existing `inspectBundleFacts` /
  `peritia/evidence-bundle-result/1` output stays unchanged. No writes, store
  initialization, extraction/execution, implicit git/collector/check
  observation, model/network or `.peritia/evidence` read occurs.
- **Contract:** JSON schema `peritia/evidence-review-ready/1` (contract
  `1.0.0`) and compact stable Markdown expose `query_only: true`, assessment-
  only `authorization: none`, `enforce_eligible: false`, explicit
  assessment-vs-enforced/merge-authority boundary, bundle identity/producer/
  supported versions/original provenance/digest domains/scope, integrity state
  and sorted findings, recorded provenance (`level: "declared"`,
  `authentication: "none"`), current applicability/states, sorted deduplicated
  `invalidation_reasons`, policy/tool/config identity, sorted criteria,
  obligations with chosen confirmed binding/predicate/matching receipt results
  and exact result/disposition mapping (`pass`/`fail`/`unknown`/`error`/
  `not_applicable`/`missing`/`conflict` → `recorded-pass`/`failed`/`unknown`/
  `error`/`not-applicable`/`missing`/`conflict`, priority integrity/trust
  `ineligible`, applicability `unknown`/`stale`, binding `unresolved`), reasons/
  evidence-artifact refs, subject/input dependency digests/coverage,
  `conservative_rerun_required`, declared `trust_basis`, sorted artifact
  references, unknown coverage/omissions/lineage and sanitized untrusted text.
  Packet-embedded receipts are untrusted claims; only revalidated receipt
  artifacts referenced by the source store manifest supply results/dependency
  facts. Drift emits a bundle-wide sorted `embedded_receipt_claim_mismatch`
  finding that makes every obligation `ineligible`. There is no aggregate
  score/pass-rate/green/approved/allow/decision/merge-permission field, raw
  log/transcript/source content, secret or absolute local path.
- **Exits:** `0` only for an emitted projection with zero findings, zero
  invalidation reasons, `conservative_rerun_required: false` and every
  obligation `recorded-pass` (or none); informational manifest unknown/omission
  metadata stays data. `1` for an emitted projection with any finding
  (including `embedded_receipt_claim_mismatch`, unsupported versions and
  missing/malformed manifest or invalid artifacts inside an existing bundle
  directory), any invalidation reason, conservative rerun or any non-pass
  obligation disposition. `2` only for usage errors, unreadable/missing bundle
  path, unreadable/malformed/invalid `--current` or an internal read failure,
  with stderr and no projection.
- **External-side template and limits:** the Python 3 stdlib template
  [`guides/examples/evidence-external-consumer.py`](guides/examples/evidence-external-consumer.py)
  reads only the published `bundle-manifest.json` plus the public
  `evidence inspect-bundle` and `scripts/evidence-review-ready.mjs` JSON
  contracts, imports no internal modules and emits only `deny`/`incomplete`/
  `not-approved` (never approval/transition/merge authority). It was exercised
  only in a throwaway `git archive` copy of the pinned external snapshot and in
  isolated fixture workspaces; observed results/limits are in
  [`evals/evidence-review-ready.md`](evals/evidence-review-ready.md). The local
  store, bundle and current inputs remain same-user mutable; no PKI/encryption/
  sandbox/DLP guarantee is claimed.

### CLI2 commands

| Command | Forwards to | Boundary and notes |
| --- | --- | --- |
| `peritia eval run <skill> [n] [options]` | `scripts/eval.mjs run [...]` | **explicit paid/model draw**; forwards legacy flags `--root`, `--model`, `--agent`, `--case`, `--tag`, `--level`, `--timeout`, `--stall-seconds`, `--judge`, `--judge-threshold`, `--json`, `--verbose`, `--resume`, `--repeat`, `--min-pass`, `--stop`, `--concurrency`, `--arm`; legacy isolation/resume/cache/early-stop/artifacts/exits unchanged; `--level smoke` stages only and calls no model; wrapper adds no model/auth/budget/cost logic |
| `peritia eval compare <skill> <n> [options]` | `scripts/eval.mjs compare [...]` | **explicit paid/model arm comparison**; forwards legacy flags `--root`, `--model`, `--agent`, `--case`, `--tag`, `--level`, `--timeout`, `--stall-seconds`, `--judge`, `--judge-threshold`, `--json`, `--verbose`, `--repeat`, `--min-pass`, `--stop`, `--concurrency`, `--against`, `--refresh`; legacy reuse/cache/outputs/exits unchanged; the single-case arm form exits 0 as legacy |
| `peritia eval compare <run-dir-a> <run-dir-b> [--json]` | `scripts/eval.mjs compare [...]` | **model-free regression diff** between two stored run directories; only `--json` is accepted with this form; exits 0/1/2 preserved; read-only |
| `peritia eval inspect <run-dir>... [options]` | `scripts/eval.mjs inspect [...]` | stored status/`--replay`/`--leaks` are model-free read-only; `--judge <model|default>` is explicit model use; forwards `--root`, `--skill`, `--case`, `--json`, `--verbose`, `--judge`, `--judge-threshold`, `--dir`, `--replay`, `--leaks`, `--all`, `--changed`, `--host-root`; exits 0/1/2 preserved |
| `peritia eval economics [options]` | `scripts/audit-eval-economics.mjs [...]` | **model-free, read-only economics audit** over stored eval runs; `--store <dir>`, `--json`; default store `~/.local/share/opencode/evals/runs`; missing store is an audit finding with exit 0; recorded tokens/timing reported, phases/cache telemetry unknown; no cost aggregate or writes |

### CLI3 read-only commands

| Command | Forwards to | Boundary and notes |
| --- | --- | --- |
| `peritia spec check [options]` | `scripts/spec-check.mjs [...]` | read-only spec contract check; forwards `--spec`, `--base`, `--json`; exit 0/1/2 preserved; git root comes from caller cwd (invoke inside repo), `--base` reads that repo's diff |
| `peritia spec contract [options]` | `scripts/spec-contract.mjs [...]` | read-only `SpecContract`/`SpecReadinessReport` projection; `--spec`, `--json`; blocked/not-ready is exit-0 data, malformed/read/usage error exit 2; never writes or flips status |
| `peritia spec frontier [options]` | `scripts/decision-frontier.mjs [...]` | read-only `DecisionFrontier` validation/projection/readiness bridge; `--frontier`, `--spec`, `--spec-id`, `--json`; exit 0/1/2 preserved; no writes/model/network |
| `peritia spec project [options]` | `scripts/domain-projection.mjs [...]` | read-only confirmed domain projection; `--glossary` or `--domain`, `--consumer`, optional `--confirmed-by`/`--source`, `--json`; exit 0/1/2 preserved; Markdown remains source |
| `peritia implementation contract [options]` | `scripts/implementation-contract.mjs [...]` | read-only implementation prompt contract validation; `--spec`, `--prompt`, `--root`, `--json`, `--stamp`; `--stamp` prints stdout and never writes; exit 0/1/2 preserved |
| `peritia implementation receipt [options]` | `scripts/implementation-receipt.mjs [...]` | read-only implementation receipt validation; `--receipt`, `--context`, `--json`; exit 0/1/2 preserved; no writes/model/network |
| `peritia bootstrap state --json [options]` | `skills/bootstrap-project-harness/scripts/harness-state.mjs [...]` | **read-only `RepositoryObservation` only**; wrapper requires `--json` (missing exits 2 without a child); forwards `--json`, `--scope <relative-dir>`, optional `dir`; exit 0 readable / 64 unreadable preserved; legacy default text smoke mode (which can execute `just smoke`/`py_compile`) is not exposed |
| `peritia bootstrap rust [options]` | `skills/bootstrap-project-harness/scripts/bootstrap-rust.mjs [...]` | read-only Rust profile detection or plan-only Rust bootstrap plan; `--json`, `--plan`, `--activity <activity>`, optional `dir`; exit 0/2/64 preserved; never writes/installs/executes cargo; `--plan` is not apply authority |

**Deferred authority/apply operations.** Bootstrap `apply`, adapters for the
pure-module `bootstrap-plan`/`bootstrap-readiness`/`bootstrap-operational`
libraries (no existing CLI entry point), `adr-transaction --apply` and any
approval/stale-plan authority operation are not exposed by CLI3 and exit 2 as
unsupported wrapper verbs or remain direct legacy library surfaces. #88 remains
open for a later authority slice only when an existing authority contract/CLI
is exposed.

**Cost/unknown limitation.** Paid `eval run`/`eval compare` inherit the legacy
runner's recorded `execution.cost`/tokens in JSON artifacts and text scorecard
(tokens median and duration, not cost). `eval economics` reports observed tokens
and timing and marks unavailable phases/cache telemetry `unknown`. CLI2 does not
add a cost report or change legacy artifacts.

**Assessment vs explicit gate.** `review packet` only collects evidence;
`evidence run` and `evidence audit` report read-only findings/assessments and
never authorize anything; `evidence status/list/show/explain/pending/context`
are read-only query/context projections over stored artifacts plus explicit
current facts and likewise never authorize, execute checks or become an
enforced gate allow (their documented 0/1/2 exits are query outcomes, not
`ReviewGateDecision` values). `review gate` assessment computes the fail-closed
decision over supplied artifacts using caller-supplied trust/exceptions and is
useful for frozen fixtures/E3 replay; it is not current authorization. The
separate `review gate --enforce` mode freshly observes current facts locally
through the protected caller-controlled adapter/handover using caller-supplied
check descriptors and takes trusted producers, authorized exceptions, required
checks and time independently from the packet/fixture; it is documented in
`docs/analysis/evidence/enforcement-boundary.md` with provenance levels,
missing observations, expiring exceptions and enforced exits. `--enforce`
accepts the separate `--semantic-authority <file>` caller authority file for
strict bound subject digests, explicit `subjectiveCriteria`, exact
`semanticJudgments` and deterministic `evidenceEligibility` criterion/reference
mappings (explicit `check:`/`predicate:`/`receipt:<id>#<predicate-id>` forms
only; whole-receipt and observation-presence refs rejected); missing, malformed
or stale authority never restores permissive coverage, and semantic support is
judgment rather than proof. `--input` and embedded `gateOptions` remain assessment-only and are
rejected as enforcement authority; the frozen wrapper `review gate --help`
output does not advertise the direct-CLI `--semantic-authority` option. CLI3 spec/implementation/decision/domain/
bootstrap outputs are read-only assessments/observations (readiness is data,
`--plan` is plan-only, `--stamp` prints only) and never grant authority. None
of the commands grants merge authority, changes policy or invents trust.

### CLI4 capability discovery, activation plan and apply/rollback commands

`capability list|show|doctor` and `activation plan` are read-only/plan-only;
`activation apply` and `activation rollback` are the explicit authorized
project-local write operations in this slice.

| Command | Forwards to | Boundary and notes |
| --- | --- | --- |
| `peritia capability list [options]` | `scripts/capability-discovery.mjs list [...]` | **read-only inventory** of indexed skills and observed project/global native roots; options `--project <dir>`, `--host <list>`, `--skill <id>`, `--skills <dir>`, `--skills-index <path>`, `--json`; deterministic text/JSON with paths/source, installed/discoverable, managed/unmanaged ownership, shadows/duplicates/cross-host overlaps, host availability/version/unsupported (priority OpenCode -> GitHub Copilot CLI -> Claude) and readiness/recovery; exits 0 no errors, 1 findings/conflicts/unsupported, 2 usage/read/parse error |
| `peritia capability show <id> [options]` | `scripts/capability-discovery.mjs show <id> [...]` | **read-only detail** for one skill (positional id or `--skill <id>`); same flags/output shape; a missing skill is a finding (exit 1); wrapper-owned missing id exits 2 without a child |
| `peritia capability doctor [options]` | `scripts/capability-discovery.mjs doctor [...]` | **read-only doctor** findings for hosts, roots, overlaps, conflicts, prerequisites, readiness and actionable recovery; same flags/exit codes; unknown telemetry stays unknown, never a pass |
| `peritia activation plan [options]` | `scripts/capability-profile.mjs [...]` | **plan-only** resolution of `.peritia/profile.json` v1 over indexed skill metadata and observed project-local native roots; shares the activation observation/managed-ownership model (reads prior receipt/backup read-only) so its digest matches authorized fresh/replace/repeat apply flows; never takes the activation lock; flags `--profile <path>`, `--project <dir>`, `--skills <dir>`, `--skills-index <path>`, `--host <list>`, `--json`; deterministic plan with no writes/apply/install/remove/global mutation; exits 0 no blocking findings, 1 findings/conflicts, 2 usage/read/JSON parse error |
| `peritia activation apply [options]` | `scripts/activation-apply.mjs [...]` | **explicit authorized project-local activation apply**; requires exact `--plan-digest <sha256:...>` plus `--yes`, refuses stale/mismatched/blocking/conflict/unsafe/drifted plans and incomplete/interrupted journals (exit 1, zero writes, no automatic retry) with zero writes; holds the cooperative exclusive project lock `.peritia/activation/lock/owner.json` (versioned owner metadata/token; live/unreadable/malformed/unknown-version lock refuses exit 1 with zero writes; verified stale locks reclaimed with atomic claim/recheck/restore; only own token released in finally), revalidates ancestor path chain/exact target immediately before every mutation/state write/compensation with no-clobber create-link and fail-closed race refusals; flags `--project <dir>`, `--plan-digest <digest>`, `--yes`, `--profile <path>`, `--skills <dir>`, `--skills-index <path>`, `--created-at <iso>`, `--json`; writes only bounded durable `.peritia/activation/journal.json` (kind/schema version/phase/ordered operation expectations/digest) then `.peritia/activation/backup.json` before mutation using same-directory exclusive temp + file fsync + atomic rename + parent-directory fsync where supported (fails closed before mutation if durability cannot be established), exact native project-root symlinks (`.opencode/skills`, `.github/skills`, `.claude/skills`), and `.peritia/activation/receipt.json` schema `1.0.0`; repeats/skip-only plans are no-ops; on failure attempts compensation only on matching produced state, observes every transaction target via lstat/readlink and reports verified restoration only when every touched target matches its expected preimage, otherwise `recovery-required` with expected/observed state, affected targets, deduplicated original/compensation errors and next steps; prior applied receipt/backup restored on verified failure or preserved in journal `previous` on recovery-required; failure-receipt write errors are diagnostics without masking the outcome; exits 0 applied/no-op, 1 refused/failed (including lock-busy/lock-malformed/lock-incompatible/lock-unsafe/lock-unreadable, revalidation race, incomplete journal, `recovery-required` or verified restoration), 2 usage/read/parse/version-incompatible/invalid timestamp; wrapper validates option syntax/help/usage exit 2 without a child |
| `peritia activation rollback [options]` | `scripts/activation-rollback.mjs [...]` | **drift-refusing project-local rollback/recovery** of the latest transaction; holds the same cooperative exclusive project lock for the invocation with live/unreadable/malformed/unknown-version refusal, safe stale reclaim and own-token finally release; flags `--project <dir>`, `--profile <path>`, `--skills <dir>`, `--skills-index <path>`, `--created-at <iso>`, `--json`; reads receipt/backup/journal, observes every transaction target, revalidates ancestor chain/target immediately before every unlink/mutation/rename/state write/compensation, verifies matching preimage/applied postimage, reconciles/restores only matching targets for interrupted transactions (including rolling-back recovery), restores/continues prior rollback ownership, marks receipt `rolled_back` and finalizes journal, repeats as verified idempotent no-op, and refuses missing/non-applied/malformed/version-incompatible/incomplete-required/drift/unexpected/unreadable state with zero removals; on failure attempts compensation only on matching attempted-rollback state, observes every transaction target against the applied postimage and reports verified prior-state recovery or `recovery-required` with expected/observed state, affected targets, deduplicated errors and next steps, never claiming unverified reversion and keeping the applied receipt/backup; exits 0 rolled_back/noop, 1 lock-busy/lock-malformed/lock-incompatible/lock-unsafe/lock-unreadable, missing/non-applied/incomplete-journal/drift/revalidation race/failure (verified recovery or recovery-required), 2 usage/read/parse/malformed/version-incompatible/invalid timestamp; wrapper validates option syntax/help/usage exit 2 without a child |

**Commander capability pilot (`SPEC-0195`, ADR-0011).**
`peritia capability list|show|doctor` is parsed by a single typed Commander
definition in `src/cli/` (`registry.ts`, `commands/capabilities.ts`,
`errors.ts`, `main.ts`) with `exitOverride`/captured `configureOutput` and no
`process.exit`, filesystem or policy effects; `bin/peritia.mjs` lazily imports
it only for this family and remains a thin launcher. Help/usage/version text,
wrapper exit-2 errors with empty stdout, no-child behavior, JSON/comma/path/`--`
handling, duplicate/option syntax errors and child stdout/stderr/exit
passthrough are preserved exactly against the active frozen `cli-contract-v2`
fixture/tests (superseding v1 under ADR-0015; `cli-contract-v1.json` remains
byte-identical historical provenance); the handler forwards the original verb argv unchanged to
`scripts/capability-discovery.mjs` and adds no verbs/options/aliases/UX or
trust. Commander is imported only under `src/cli/**` and enforced by the
`cli-library-confinement` dependency-cruiser rule. Remaining command families
retain static dispatch.

**Commander evidence family (`SPEC-0209`/`SPEC-0223`, ADR-0011, ADR-0015).**
`peritia evidence run|audit|status|list|show|explain|pending|context|export|
inspect-bundle` and the top-level `evidence` noun help/errors are defined in
typed strict-TypeScript registry metadata under `src/cli/`
(`evidence-registry.ts`, `commands/evidence.ts`, wired in `main.ts`) and parsed
with `exitOverride`/captured `configureOutput` (no `process.exit`, direct
stream writes, filesystem, process, network, model or trust policy in the pure
registry/handler). `bin/peritia.mjs` lazily imports `src/cli/main.ts` only for
this family and contains no evidence help/verb definitions or static evidence
dispatch. Classification is mixed: existing verbs and `inspect-bundle` are
`forward-read-only`; `export` is the explicit additive
`forward-explicit-write` verb. The active frozen `cli-contract-v2` observable
contract (SPEC-0223/ADR-0015) preserves every v1 case apart from the documented
additive root/evidence help, registry/error surface and new verb parity cases:
45 help texts, 88 wrapper errors, 12 golden cases, 39 parity cases,
prototype-key rejection, no-child wrapper failures, stdout/stderr/exit/signal
behavior and argv forwarding (`evidence run`/`audit` to
`scripts/check-eval-run.mjs`/`scripts/check-evidence.mjs` with args unchanged;
`status|list|show|explain|pending|context` to `scripts/evidence-context.mjs`
with `verb` + args; `export|inspect-bundle` to `scripts/evidence-bundle.mjs`
with `verb` + args). `scripts/lib/fixtures/cli-contract-v1.json` remains
byte-identical and SHA-256-pinned historical provenance, with migration and
negative tests proving additive-only differences. The wrapper owns no evidence
option-syntax diagnostics; model-free evidence is recorded in
[`evals/cli-evidence-migration.md`](evals/cli-evidence-migration.md) and
[`evals/evidence-bundle.md`](evals/evidence-bundle.md). Existing evidence
command behavior/defaults are unchanged.

**Capability pilot transitional wrapping and retirement criteria (`SPEC-0209`; not retired).**
The capability pilot still uses its bounded transitional wrapping unchanged:
`allowUnknownOption(true)`/`allowExcessArguments(true)` on the family and verb
commands, the fallback-forward `catch (CommanderError)` path that forwards
unvalidated syntax to `scripts/capability-discovery.mjs` for `list`/`doctor`,
the frozen-help `FrozenHelpCommand` subclass, and wrapper-owned
`validateCapabilityShowSyntax`/missing-value diagnostics (`--skill requires a
skill id`, `<flag> requires a value`, `capability show requires a skill id`).
None is retired or behaviorally changed in this slice. Retiring a part requires
all of:
1. a formally versioned successor CLI contract (for example a human-approved
   `cli-contract-v2` with its own frozen fixture/digest and migration tests)
   accepted before any observable change, or explicit human approval for the
   exact frozen-help/error text change;
2. every remaining CLI family migrated to typed Commander definitions/handlers
   with parity evidence, or a documented decision that this family is the
   final static-dispatch exception;
3. Commander-native syntax equivalence proven model-free (Commander itself
   reproduces the frozen unknown-option, missing-value, excess-argument and
   help-anywhere precedence outcomes byte-for-byte for every fixture case) so
   removing `allowUnknownOption(true)`/`allowExcessArguments(true)`, the
   fallback-forward catch or `validateCapabilityShowSyntax` cannot drift
   output/exit/stderr; and
4. the frozen `cli-contract-v1` fixture preserved or explicitly superseded by
   the approved versioned contract, with new positive/negative/control tests
   proving the retired wrapping is no longer needed (`cli-contract-v2` now
   exists as the active successor under ADR-0015, but the capability wrapping is
   not retired here).

**CLI4 authority boundary.** Capability discovery/list/show/doctor and activation
plan are strictly read-only/plan-only: they never write files, apply or sync
plans, install or remove skills, mutate project or global host roots, run a
shell, or call a model/network. `activation apply`/`rollback` are the explicit
bounded project-local write slice: only exact native project-root symlinks and
`.peritia/activation/{journal,backup,receipt}.json` are written after exact
plan-digest + `--yes` approval with bounded durable intent journal + preimage
backup (temp+file fsync+atomic rename+parent-directory fsync where supported,
fail closed before mutation); failures observe every transaction target and
report verified recovery or `recovery-required` (schema `1.0.0` plus optional
additive recovery fields only on failed receipts), and interrupted journals are
detected/reconciled via existing commands with idempotent repeated recovery.
Process termination/ordered visibility relies on implemented fsync/rename
semantics; power-loss durability is not claimed on unsupported platforms/
filesystems. `SPEC-0183` adds cooperative exclusive project locking for
apply/rollback (`plan`/read-only `doctor` never take it), safe stale-lock
reclaim (unknown liveness/malformed/unknown-version/permission locks fail
closed), immediate path-chain/target revalidation with no-clobber create-link
and fail-closed race refusals; this is POSIX macOS/Linux local project-
filesystem cooperative hardening, not a sandbox/PKI/NFS/cross-user/distributed
lock, and hostile same-user race/TOCTOU limits are documented; no new recovery
command exists. Unmanaged/conflict/preserved/unexpected targets and
global/personal roots are never mutated and nothing is deleted recursively;
`peritia doctor` reports additive read-only activation recovery/target status
without writing/recovering/taking the lock/following unsafe symlinks.
Global installer, npm/registry distribution, automated publication and
contextual automatic activation remain **not available** through CLI4; the
preview release archive builder/verifier and draft workflow are separate
maintainer tooling documented in
[`guides/release-archive.md`](guides/release-archive.md). Capability
list/show/doctor reports unsupported hosts (`codex`, `pi`), unknown hosts,
dangling symlinks, files/name collisions, duplicates/shadows/cross-host
overlaps and missing prerequisites honestly; unknown host availability/version
or unreadable roots stay unknown or diagnostics, never a silent pass. The
wrapper contains no business rules, flag rewriting or JSON envelope for
forwarded child output; activation plan reuses the existing SPEC-0164
deterministic resolver unchanged and activation apply/rollback wrap the pure
`src/capabilities/profiles/activation.ts` model and thin
`scripts/lib/activation-io.mjs` adapter.

### Consumer example

From a local checkout, maintainer/agent running catalog discovery and
validation without a model or install:

```sh
node bin/peritia.mjs eval list --root skills --json
node bin/peritia.mjs eval check --root skills
node bin/peritia.mjs skill lint --root skills
```

From another directory with an absolute root:

```sh
node /path/to/peritia/bin/peritia.mjs eval check --root /path/to/peritia/skills
node /path/to/peritia/bin/peritia.mjs skill lint --root /path/to/peritia/skills
```

CLI1 evidence/review operations over verified local fixtures and docs:

```sh
node bin/peritia.mjs review gate --input contracts/review/fixtures/healthy-diff.json --json
node bin/peritia.mjs evidence audit --json
```

`review gate` on the healthy fixture prints `"decision": "allow"`; on
`red-required-model-approve.json` it prints `"decision": "deny"`. Both outputs
are the unchanged legacy `ReviewGateDecision` JSON.

`review gate --enforce` (model-free, read-only; exits 0 only allow, 1
deny/incomplete/requires_approval, 2 invalid/read/observation error):

```sh
node bin/peritia.mjs review gate --enforce --repo <dir> --base <rev> --head <rev> \
  --spec <repo-relative-path> --checks <descriptor-json> \
  --packet <packet.json> --findings <findings.json> --verdict <verdict.json> \
  --trusted-producer review-collector@1.0.0 \
  [--authorized-exception <authorized.json>] [--required-check <id>] \
  [--semantic-authority <authority.json>] [--now <iso>] --json
```

`--semantic-authority <authority.json>` is caller-supplied and separate from
the packet/findings/verdict: it binds `subject` (`reviewed_subject_digest`,
`spec_digest`, `policy_digest`), declares `subjectiveCriteria`, and carries
explicit `semanticJudgments` and deterministic `evidenceEligibility` entries.
The caller is accountable for the mappings and judgments; they do not prove
relevance, authenticate identity, show reviewer independence or authorize a
merge, and the independent reviewer evaluates their sufficiency. Malformed
authority input exits 2; well-formed but stale, unknown or unauthorized
authority produces a named non-allow decision and exits 1.

Explicit opt-in project-local evidence store publication/consumption
(`SPEC-0190`; additive flags, no new verbs, default behavior unchanged):

```sh
# default: stdout-only collection, no writes
node bin/peritia.mjs review packet --repo <dir> --base <rev> --head <rev> \
  --spec <repo-relative-path> --checks <descriptor-json> --created-at <iso> --json

# explicit opt-in publication of the exact packet + embedded receipt artifacts
node bin/peritia.mjs review packet --repo <dir> --base <rev> --head <rev> \
  --spec <repo-relative-path> --checks <descriptor-json> --created-at <iso> \
  --id <packet-id> --json --store-publish [--store-run-id <run-id>]

# explicit opt-in assessment / enforced load of one stored packet reference
node bin/peritia.mjs review gate --stored-packet <run-id>/packet.json \
  --store-project <dir> --findings <findings.json> --verdict <verdict.json> \
  [--trusted-producer <name@version>]... [--now <iso>] --json
node bin/peritia.mjs review gate --enforce --stored-packet <run-id>/packet.json \
  [--store-project <dir>] --findings <findings.json> --verdict <verdict.json> \
  --repo <dir> --base <rev> --head <rev> --spec <repo-relative-path> \
  --checks <descriptor-json> [--trusted-producer <name@version>]... \
  [--required-check <id>] [--now <iso>] --json
```

Publication writes only `.peritia/evidence/runs/<run-id>/{manifest.json,artifacts/packet.json,receipts/<id>.json}`
(manifest last; same-directory exclusive temp + file fsync + atomic no-clobber
link + parent-directory fsync where supported, fail closed if durability is
unavailable), derives the run id deterministically from the packet digest when
`--store-run-id` is omitted, is idempotent for identical content and refuses
same-run/different-content conflicts without clobbering. The store manifest is
store operational metadata (layout version `1.0.0`); it is not an EvidenceReceipt
or ReviewPacket schema change. The stored packet loader validates manifest
schema/version, packet schema version, exact-byte and canonical-json digests of
the packet and every embedded receipt artifact, lineage and path containment;
missing/corrupt/conflicting/unsupported data exits 2 deterministically. Storage
never raises provenance, supplies caller authority, or replaces fresh enforced
observation; the gate remains read-only. Managed operational paths
(`.peritia/evidence`, `reports`, `state`, `cache`) are excluded from subject
observation so publication does not self-invalidate, while tracked/ignored
policy/config/dependency/fixture changes still invalidate as before.

Read-only evidence discovery, pending obligations and bounded handover context
(no model/network/writes; explicit current context JSON contains subject,
policy/spec digests, trusted producers, required checks, exceptions, now,
obligations and first-slice manual confirmed bindings):

```sh
node bin/peritia.mjs evidence status --project . --json
node bin/peritia.mjs evidence list --project . --run <run-id> --spec SPEC-0000 --json
node bin/peritia.mjs evidence show --project . --run <run-id> --current current.json --json
node bin/peritia.mjs evidence explain --project . --run <run-id> --obligation AC-1 --current current.json --json
node bin/peritia.mjs evidence pending --project . --run <run-id> --current current.json --json
node bin/peritia.mjs evidence context --project . --run <run-id> --current current.json --max-bytes 4096 --json
node bin/peritia.mjs evidence export --run <run-id> --output ./bundle --project . --json
node bin/peritia.mjs evidence inspect-bundle ./bundle --current current.json --json
```

The portable bundle verbs are described above: `export` is the single explicit
write (new output only, allowlisted exact bytes, staged atomic no-clobber
publication, no sensitive-inclusion flag) and `inspect-bundle` is strictly
read-only with explicit `--current` comparison only. The six query verbs are read-only assessment data, never approval or an enforced gate
allow; missing stores are explicit findings (`store_missing`, exit 1), a
present empty store is explicit (`store-empty`) with `status`/`list`/`context`
exit 0 and `pending`/missing-`--run` findings exit 1, queries never initialize
the store or execute checks, and absent current context stays
unknown/ineligible. `pending`
reports pending/stale/unknown/ineligible/unresolved/red/missing states with
reasons and suggestions; `context` preserves required unknowns under its
deterministic cap and treats artifact Markdown as quoted/redacted untrusted
data. Exit `0` query completed (explicit states are data), `1` explicit
findings/missing/corrupt/invalid, `2` usage/read/parse error.

CLI2 model-free evaluation operations (no model or network):

```sh
node bin/peritia.mjs eval economics --json
node bin/peritia.mjs eval inspect ~/.local/share/opencode/evals/runs/<run-dir> --leaks
node bin/peritia.mjs eval compare /path/to/run-a /path/to/run-b --json
```

CLI2 paid operations are explicit and inherit the legacy runner (shown for
clarity; running them can call a paid model and write run artifacts):

```sh
node bin/peritia.mjs eval run review-code 7 --root skills
node bin/peritia.mjs eval compare review-code 7 --root skills
```

CLI3 read-only spec/implementation/bootstrap operations (no model or writes):

```sh
node bin/peritia.mjs spec check --spec docs/specs/active/SPEC-0151-cli-spec-bootstrap-operations.md
node bin/peritia.mjs spec contract --spec docs/specs/active/SPEC-0151-cli-spec-bootstrap-operations.md --json
node bin/peritia.mjs spec frontier --frontier <frontier.json> --json
node bin/peritia.mjs spec project --glossary docs/glossary.md --consumer groom-backlog --confirmed-by "Peritia project glossary" --source docs/glossary.md --json
node bin/peritia.mjs implementation contract --spec <spec.md> --prompt <prompt.md> --root . --json
node bin/peritia.mjs implementation receipt --receipt <receipt.json> --context <context.json> --json
node bin/peritia.mjs bootstrap state --json --scope . .
node bin/peritia.mjs bootstrap rust --json <crate-dir>
node bin/peritia.mjs bootstrap rust --plan <crate-dir>
```

CLI4 read-only capability discovery/doctor and plan-only activation commands (no
model or writes):

```sh
node bin/peritia.mjs capability list --project . --json
node bin/peritia.mjs capability show review-code --project . --json
node bin/peritia.mjs capability doctor --project .
node bin/peritia.mjs activation plan --project <dir> --json
```

Explicit authorized project-local activation apply/rollback (model-free, writes
only exact project-local native-root managed links and `.peritia/activation`
state, holding cooperative lock `.peritia/activation/lock/owner.json` for
apply/rollback only; requires the exact plan digest + `--yes`; fixed
`--created-at` makes outputs deterministic):

```sh
DIGEST=$(node bin/peritia.mjs activation plan --project . --json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).digest))')
node bin/peritia.mjs activation apply --project . --plan-digest "$DIGEST" --yes --created-at 2026-12-18T00:00:00.000Z --json
node bin/peritia.mjs activation rollback --project . --created-at 2026-12-18T00:00:01.000Z --json
```

Apply writes `.peritia/activation/backup.json` before any symlink change and
`.peritia/activation/receipt.json` after mutations; a repeat apply is an
idempotent no-op, skip/preserve-only plans write nothing, drift/missing/malformed
state is refused without removals, and `rollback` targets the latest applied
transaction. Global/personal roots, unmanaged/conflict targets, global
installer, npm/registry distribution and automated publication remain
untouched/unavailable; see
[`guides/release-archive.md`](guides/release-archive.md) for the preview
archive/checksum/manifest verification and draft human-publish workflow.

First-run top-level commands (run from an existing project directory with Node
24+; `init` writes only `.peritia/profile.json` and `doctor` is read-only):

```sh
node /path/to/peritia/bin/peritia.mjs init --project .
node /path/to/peritia/bin/peritia.mjs init --project . --host opencode,claude --profile python --skill rust-luminary --json
node /path/to/peritia/bin/peritia.mjs doctor --project .
node /path/to/peritia/bin/peritia.mjs doctor --project . --json
```

If `.peritia/profile.json` already exists, `init` exits 1 without writing;
pass `--force` to overwrite only that profile file. A missing or malformed
profile makes `doctor` exit 2 with a setup hint naming `peritia init`.

`spec check` must run from inside the repository's git cwd; `spec frontier`
requires an existing narrow `DecisionFrontier` JSON file; `bootstrap state`
accepts only the pure `--json` observation interface (missing `--json` exits 2
without a child); `bootstrap rust` examples require a Rust crate directory with
`Cargo.toml`; `activation plan` requires an existing readable
`.peritia/profile.json` (missing/malformed profile exits 2), and capability
discovery reads project/global roots read-only without creating them.

## Legacy entry-point inventory (29 non-test top-level scripts at CLI0)

Recorded before adding the CLI0 wrapper; all rows remain unchanged. After CLI0,
five model-free public helpers were added by V2.8/V2.9: CLI3 wraps four of them
through the commands above (`implementation-contract.mjs`,
`implementation-receipt.mjs`, `decision-frontier.mjs`,
`domain-projection.mjs`); `adr-transaction.mjs` remains **not** wrapped (its
`--apply` writes ADR/index transactionally and is deferred authority). V2.16.0
added two more read-only/plan-only helpers: `capability-profile.mjs` (SPEC-0164)
and `capability-discovery.mjs` (SPEC-0165), both wrapped by CLI4 through
`peritia activation plan` and `peritia capability list|show|doctor`; neither
writes, applies or mutates host roots. V2.19.0 (SPEC-0172) adds two top-level
first-run entry points: `profile-init.mjs` (explicit `.peritia/profile.json`
writer, no links/global mutation) and `project-doctor.mjs` (read-only
profile-scoped doctor), wrapped as `peritia init` and `peritia doctor`.
V2.21.0 (SPEC-0176) adds two thin project-local activation effect entry points:
`activation-apply.mjs` and `activation-rollback.mjs` (with shared adapter
`scripts/lib/activation-io.mjs` and pure model
`src/capabilities/profiles/activation.ts`), wrapped as
`peritia activation apply` and `peritia activation rollback`; they write only
approved managed project-local links and `.peritia/activation` journal/backup/
receipt state (bounded durable intent journal before mutation; read-only doctor
status), never global roots or unmanaged entries.
V2.27.0 (`SPEC-0191`) adds the thin read-only
`evidence-context.mjs` query entry point (wrapped as
`peritia evidence status|list|show|explain|pending|context`) plus its read-only
composition library `scripts/lib/evidence-context.mjs` and pure projection
module `src/capabilities/evidence/context.ts`; it writes nothing and executes no
checks. V2.32.0 (`SPEC-0223`) adds `scripts/evidence-bundle.mjs` (wrapped as
`peritia evidence export|inspect-bundle`) plus composition
`scripts/lib/evidence-bundle.mjs`, pure `src/capabilities/evidence/bundle.ts`
and bounded effect adapter `src/adapters/evidence/bundle-io.ts`; `export` writes
only a new explicitly authorized output directory bundle and `inspect-bundle`
is strictly read-only. `V2.32.0` (`SPEC-0224`) adds the separate read-only
`scripts/evidence-assurance.mjs` thin script (composition
`scripts/lib/evidence-assurance.mjs`, pure
`src/capabilities/evidence/assurance-projection.ts`) as a documented runtime
script only, with no `peritia` CLI verb/option or frozen contract change.
`V2.32.0` (`SPEC-0225`) also adds the separate read-only
`scripts/evidence-review-ready.mjs` thin script (composition
`scripts/lib/evidence-review-ready.mjs`, pure
`src/capabilities/evidence/review-ready.ts`, additive detailed-facts helper in
`src/capabilities/evidence/bundle.ts`) as a documented runtime script only,
with no `peritia` CLI verb/option or frozen contract change; the
reproducible external-side consumer template lives at
`docs/guides/examples/evidence-external-consumer.py` (Python 3 stdlib; not a
committed external-repo change or live native integration).
`check-staleness.test.mjs` is the one
top-level `*.test.mjs` and is a node:test file, not an entry point.
Classes: **public** = reusable capability/checker for maintainers or agents;
**maintainer** = repository publication/CI/inventory/analysis helper;
**experiment** = local research/measurement tool, not a promoted capability.

| Script | Class | Main callers | Flags / I/O / exits | Side effects, root, model/network |
| --- | --- | --- | --- | --- |
| `audit-eval-economics.mjs` | maintainer | docs/economics evidence | `--store <dir>`, `--json`, `--help`; report stdout; exit 0 (missing store unknown) or 2 | reads stored eval runs only; default `~/.local/share/opencode/evals/runs`; no model/network |
| `backlog-comment.mjs` | maintainer | agents, backlog workflow docs | `<TASK-ID> <text>`, `--dir <path>`, `--at <iso>`, `--dry-run`, `--help`; stdout; exit 0/1/2 | writes task comment file unless `--dry-run`; default `backlog/tasks` relative cwd; no model/network |
| `check-controlled-language.mjs` | maintainer | controlled-language tests/docs | `<corpus-dir>`, `--help`; JSON stdout + summary stderr; exit 0/1/2 | read-only corpus/surfaces; relative path cwd; no model/network |
| `check-correction-corpus.mjs` | maintainer | correction-learning evidence | `<corpus-dir>`, `--help`; JSON stdout + summary stderr; exit 0/1/2 | read-only; cwd path; no model/network |
| `check-decision-corpus.mjs` | maintainer | semantic-decisions evidence | `<corpus-dir>`, `--help`; JSON stdout + summary stderr; exit 0/1/2 | read-only; cwd path; no model/network |
| `check-decision-replay.mjs` | maintainer | semantic-decisions replay evidence | `<replay-dir>`, `--help`; report stdout; exit 0/1/2 | read-only; cwd path; no model/network |
| `check-discovery-protocol.mjs` | public | discovery protocol tests/docs/agents | `--corpus <path>`, repeated `--transcript <path>`, `--json`, `--help`; text/JSON stdout; exit 0/1/2 | read-only; cwd paths, default corpus `docs/analysis/discovery/scenarios.json`; no model/network |
| `check-eval-run.mjs` | public | publication/evidence workflows, docs | `<run-dir>...`, `--help`; report stdout; exit 0/1/2 | read-only eval store; cwd paths; no model/network |
| `check-evidence.mjs` | maintainer | selftest, docs publication checks | `--store <dir>`, `--strict`, `--json`, `--help`; findings stdout; exit 0/1/2 | reads coverage/matrix docs + store; default repo docs cwd + store home; no model/network |
| `check-prose.mjs` | maintainer | prose corpus/evidence | `<corpus-dir>`, `--help`; JSON stdout + summary stderr; exit 0/1/2 | read-only; cwd path; no model/network |
| `check-review-gate.mjs` | public | review-gate integration/tests/docs | Assessment: `--input` (assessment-only) or `--packet/--findings/--verdict`, `--trusted-producer`, `--authorized-exception`, `--now`, `--json`, `--help`; exit 0/2. Enforced: `--enforce --repo --base --head --spec --checks --packet/--findings/--verdict`, `--trusted-producer`, `--authorized-exception`, `--required-check`, `--semantic-authority` (strict bounded caller authority: bound subject, subjectiveCriteria, semanticJudgments, deterministic evidenceEligibility; explicit refs only), `--now`, `--json`; exit 0 allow / 1 deny-incomplete-requires_approval / 2 invalid-read-observation-shape error; JSON/text stdout; semantic support disclosed as judgment, not proof | read-only files and fresh local git/spec/check observation (caller descriptors run as existing collector behavior); authority is a caller assertion, not proof/authentication/reviewer-independence/merge authority; cwd paths; no model/network/writes |
| `check-sensor-parity.mjs` | maintainer | selftest, CI, bootstrap docs | no flags; summary stdout; exit 0/1 | reads fixtures and spawns JS/Python doc sensors; repo-relative paths; no model/network |
| `check-staleness.mjs` | maintainer | coverage/staleness audit | `--check`, `--store <dir>`, `--coverage <file>`, `--skills <dir>`, `--json`, `--help`; report stdout; exit 0/1/2 | read-only store/coverage/skills; defaults cwd + home; no model/network |
| `check-tdd-signature.mjs` | public | eval-run evidence reader | `<run-dir>...`, `--json`, `--help`; report stdout; exit 0/2 | read-only transcripts/run dirs; cwd paths; no model/network |
| `classify-eval.mjs` | experiment | local classification research | `--methods`, `--labels`, `--model`, `--base-url`, `--json`, `--help`; report stdout; exit 0/1/2 | reads local labels/notes; local HTTP model endpoint only (not paid runner); no repo writes |
| `compress-eval.mjs` | experiment | log-compression research | `--model`, `--base-url`, `--limit`, `--json`, `--help`; report stdout; exit 0/1/2 | temp fixtures; local HTTP model endpoint; temp cleanup |
| `compress.mjs` | experiment | log-compression research | `--model`, `--base-url`, `--limit`, `--max-digest`, `--context`, `--heuristic`, `--dry-run`, `--json`, `--help`; selection stdout; exit 0/1/2 | reads file/stdin; local HTTP model only unless `--heuristic`/`--dry-run`; no writes |
| `deviant-eval.mjs` | experiment | log-compression edge-case research | no flags; table stdout, progress stderr; exit 0, 1 on other error, 2 when model endpoint unavailable | fresh fixtures in memory/temp; local HTTP model; no durable writes |
| `eval.mjs` | public | package scripts, hooks, CI, docs, skills, agents | `list/check/run/compare/inspect` + many flags (`--root`, `--model`, `--json`, etc); text/JSON stdout; exit 0/1/2 | `list`/`check` read-only (check dry-stages); `run`/`compare` use models/opencode and write runs under `~/.local/share/opencode/evals`; root `--root` or installed roots; model/network only for paid ops |
| `related-eval.mjs` | experiment | related-work index research | `[model...]`, `--base-url`, `--limit`, `--top`, `--root`, `--json`, `--help`; report stdout; exit 0/1/2 | builds cache/index; local HTTP embedder; cwd/root paths |
| `related-log.mjs` | experiment | grooming related-work log | `--item`, `--opened`, `--outcome`, `--hits`, `--note`, `--path`, `--report`, `--json`, `--help`; report stdout; exit 0/1/2 | appends log (default `docs/evals/related-outcomes.jsonl`); spawns `related.mjs` unless `--hits`; local embedder via related |
| `related.mjs` | experiment | related-work advisory tool | `<query...>`, `--status`, `--rebuild`, `--root`, `--sources`, `--top`, `--model`, `--base-url`, `--strict`, `--refresh`, `--no-lexical`, `--json`, `--help`; ranking stdout; exit 0/1/2 | writes index/cache; local HTTP embedder; cwd/root paths |
| `review-packet.mjs` | public | review-code integration/tests/docs | `--repo`, `--base`, `--head`, `--spec`, `--checks`, `--receipt`, `--trusted-producer`, `--created-at`, `--id`, `--json`, `--help`; JSON/text stdout; exit 0/1/2 | read-only source/git; runs caller-supplied check descriptors; cwd-relative repo paths; no model/network |
| `run-controlled-language-screen.mjs` | experiment | controlled-language screen evidence | `--dry-run`/`--run`, `--page <path>`, `--out <path>`, `--concurrency <n>`, `--fresh`, `--json`, `--help`; plan/result stdout (JSON with `--json`), diagnostics stderr; exit 0 dry-run/complete, 1 incomplete/aborted/error, 2 usage/gate refusal/wrong cwd/dirty tree/unreadable state | `--dry-run` model-free/read-only; `--run` budget-gated paid eval/model, temp worktrees/state and writes `--out` doc; requires matching budget block |
| `run-review-enforcement-e3.mjs` | experiment | review E3 evidence | `--dry-run`/`--run`, `--arm A|B|both`, `--page <path>`, `--concurrency <n>`, `--json`, `--help`; plan/result stdout (JSON with `--json`), diagnostics stderr; exit 0 dry-run/complete, 1 eval/checkout-change/error, 2 usage/gate refusal/missing page/unreadable state | `--dry-run` model-free/read-only; `--run` budget-gated paid eval/model and temp state/runs; requires matching budget block |
| `spec-check.mjs` | public | CI, pdlc pre-merge, docs, agents | `--spec <path>`, `--base <ref>`, `--json`, `--help`; text/JSON stdout; exit 0/1/2 | read-only spec/corpus + git diff; cwd path/repo root; no model/network |
| `spec-contract.mjs` | public | readiness helper/docs/tests | `--spec <path>`, `--json`, `--help`; text/JSON stdout; exit 0/2 (readiness is data) | read-only projection; cwd path; no model/network |
| `stability-eval.mjs` | experiment | stability research | `--runs`, `--target`, `--model`, `--base-url`, `--json`, `--help`; report stdout; exit 0/1/2 | temp files; local HTTP model endpoint; no repo writes |
| `validate-skills.mjs` | public | package lint, hooks, CI, docs, agents | `[--root <path>] [--max-desc <n>]`; report stdout; exit 0/1 | read-only roots; without `--root` scans user skill roots; `--root` enables git-tracked filter; no model/network |

No duplicate tool or new evidence schema is added by CLI0–CLI4; the wrapper owns
only dispatch, help/version, root validation for `skill lint`, the `--json`
requirement for `bootstrap state`, CLI4 verb/skill-id usage errors and child
lifecycle. CLI2/CLI3 add no new top-level script
(`audit-eval-economics.mjs`, the two bootstrap scripts and the four wrapped
helpers are existing entry points); CLI4 wraps the two V2.16.0 read-only/
plan-only capability helpers described above.

## Migration map

| Slice | Issue | Status | Command surface | Existing scripts |
| --- | --- | --- | --- | --- |
| CLI0 | #85 | shipped in `V2.7.0` | `peritia eval list`, `peritia eval check`, `peritia skill lint --root <path>` | `eval.mjs` list/check, `validate-skills.mjs` |
| CLI1 | #86 | shipped in `V2.10.0` | `peritia review packet`, `peritia review gate`, `peritia evidence run`, `peritia evidence audit` with verified file/JSON contracts | `review-packet`, `check-review-gate`, `check-eval-run`, `check-evidence` |
| CLI2 | #87 | shipped in `V2.11.0` | `peritia eval run`, `peritia eval compare`, `peritia eval inspect`, `peritia eval economics` with explicit paid/model boundaries and verified legacy flags/contracts | `eval.mjs` run/compare/inspect, `audit-eval-economics.mjs` |
| CLI3 | #88 | read-only slice shipped in `V2.11.0` (this slice; authority/apply deferred, #88 open) | `peritia spec check/contract/frontier/project`, `peritia implementation contract/receipt`, `peritia bootstrap state --json` and `bootstrap rust` read-only/plan-only | `spec-check`, `spec-contract`, `decision-frontier`, `domain-projection`, `implementation-contract`, `implementation-receipt`, `harness-state`, `bootstrap-rust` |
| CLI4 | #89 | read-only slice delivered in the `V2.16.0` horizon; `capability list|show|doctor` now uses the bounded typed Commander pilot (`SPEC-0195`/ADR-0011) | `peritia capability list/show/doctor` (read-only discovery/doctor) and `peritia activation plan` (plan-only) | `capability-discovery.mjs` (new read-only entry point), `capability-profile.mjs` (SPEC-0164) |
| First-run | SPEC-0172 | delivered in `V2.19.0` (explicit project profile writer + read-only project doctor) | `peritia init` and `peritia doctor` | `profile-init.mjs`, `project-doctor.mjs` |
| Activation apply/rollback | #89/#69 (SPEC-0176, SPEC-0179 recovery integrity, SPEC-0182 durable journal/recovery status, SPEC-0183 exclusive lock/race hardening) | delivered in `V2.21.0` with `V2.23.0` observed recovery reporting and `V2.24.0` bounded durable intent journal/reconciliation + read-only doctor status + cooperative exclusive project lock/stale-lock safety/path-target revalidation (explicit authorized project-local apply/rollback with journal+preimage backup before mutation, fsync/atomic-rename ordering where supported, schema 1.0.0 receipt, verified restoration vs `recovery-required` with next steps, drift refusal, prior ownership preservation and idempotent recovery; lock-busy/malformed/unknown/permission refusal exit 1 zero writes, safe stale reclaim and no-clobber/fail-closed races; POSIX macOS/Linux cooperative scope with documented same-user residual limits; process-termination vs power-loss limits documented; no new recovery CLI; global installer/npm/registry/automated publication/#70 remain planned or separate preview release tooling) | `peritia activation apply`, `peritia activation rollback` and read-only `peritia doctor` activation status | `activation-apply.mjs`, `activation-rollback.mjs`, `project-doctor.mjs` (+ `scripts/lib/activation-io.mjs`, pure `src/capabilities/profiles/activation.ts`, `first-run.ts`) |

Legacy scripts remain the implementation and callers during and after
CLI0–CLI4 and the first-run/activation slices; later slices must add
parity/authority tests and cannot silently change legacy flags, outputs or exit
codes. These slices do not ship sync, global installer, npm/registry
distribution, automated publication, contextual automatic activation or global
root mutation; activation apply/rollback never mutate unmanaged entries or
global/personal roots. The preview release archive builder/verifier and draft
GitHub Release workflow are separate maintainer tooling, not `peritia` CLI
verbs; see [`guides/release-archive.md`](guides/release-archive.md).

## Preview release archive and consumer smoke (maintainer tooling)

The deterministic release archive/verifier and clean-consumer smoke are
model-free Node-builtins-only scripts, not `peritia` subcommands and not an
installer:

```sh
node scripts/release-archive.mjs validate-tag --tag v1.1.0-preview.1
node scripts/release-archive.mjs build --tag v1.1.0-preview.1 --source-commit "$(git rev-parse HEAD)" --out dist/peritia-v1.1.0-preview.1.tar.gz --notes dist/RELEASE-NOTES.md --json
node scripts/release-archive.mjs verify --archive dist/peritia-v1.1.0-preview.1.tar.gz --tag v1.1.0-preview.1 --json
node scripts/release-archive.mjs extract --archive dist/peritia-v1.1.0-preview.1.tar.gz --dest /tmp/peritia-v1.1.0-preview.1
node scripts/release-archive.mjs notes --tag v1.1.0-preview.1
node scripts/check-consumer-smoke.mjs
npm run release:check
```

`verify`/`extract` exit 0 valid, 1 verification/security/tamper/tag/version/
CHANGELOG/unsupported-format/dependency-provenance mismatch, 2 usage/read/parse
error; verification does not execute archive code and extraction verifies
before writing to a fresh destination. `check-consumer-smoke` builds/accepts the
archive (after `npm ci --ignore-scripts --no-audit --no-fund` installed the
pinned runtime `commander@15.1.0` closure and dev tooling), safely extracts it,
verifies the extracted archive contains exactly the allowlisted
`node_modules/commander` closure, and runs isolated-HOME/minimal-PATH public CLI
`capability list|show|doctor`, `init`/`doctor`/`activation plan`/`apply`/
`rollback`, standalone skill copy, copy/symlink and upgrade/rollback checks with
no npm/global tools/network in smoke and without dev dependencies; the fresh
runtime-only checkout stages the exact installed runtime closure.
`.github/workflows/release.yml` is triggered
by `v*` tags, has top-level read and job-scoped `contents: write` only for the
release job, pinned actions, no secrets/PR/fork triggers, and uploads only a
**draft** GitHub Release for human publication (never auto-publishes/auto-tags/
bumps versions). No npm/registry/installer/binary/signing-PKI/attestation or
published-artifact claim is made; see
[`guides/release-archive.md`](guides/release-archive.md),
[`evals/release-archive.md`](evals/release-archive.md) and
[`../SECURITY.md`](../SECURITY.md).
