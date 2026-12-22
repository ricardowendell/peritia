# Evidence lifecycle inventory — producers, consumers, paths and migration matrix

Status: model-free factual inventory for `SPEC-0189` (`V2.27.0`, issue #117
EV1-A, TASK-215), supporting
[`ADR-0010`](../../decisions/ADR-0010-project-local-evidence-store.md). It
records what exists today in the repository; it does not migrate, write, clean
up, change CLI output or claim external consumer observations. The companion
pure contract is `src/capabilities/evidence/store.ts`; the verification record
is [`docs/evals/evidence-lifecycle.md`](../../evals/evidence-lifecycle.md).

## Scope, method and explicit limits

- **Observed from the current checkout** at base commit `746a8b9` (`V2.27.0`
  activation), by reading the tracked scripts, contracts, fixtures, skills,
  docs and `.gitignore`, plus the repository snapshot count and one existing
  command reproduction below.
- **No actual external consumer artifact inventory is available.** This
  workspace contains no external consumer repository artifacts, production
  bundles, remote runs or consumer outcome reports; this document does not
  fabricate external consumer counts, outcomes or readiness. The only counts
  below are a reproducible local repository-snapshot count and a locally
  observed fixture command.
- **SPEC-0189 slice status:** no store, migration or cleanup implementation
  existed in the `SPEC-0189` contract-only slice; `.peritia/evidence`,
  `.peritia/reports`, `.peritia/state` and `.peritia/cache` were contract
  targets under ADR-0010 and `.peritia` contained only the tracked
  `.peritia/profile.json`. **SPEC-0190 update (2026-12-19):** the thin adapter,
  immutable publication, bounded reads/list/resolve, explicit-approval
  cleanup/migration/gitignore planners, managed-state subject exclusion and the
  first opt-in `ReviewPacket` producer -> `ReviewGate` consumer migration are
  implemented; see the [SPEC-0190 selected migration section](#spec-0190-selected-migration-and-implementation-status)
  below. Discovery/query/context (`#118`) is implemented by `SPEC-0191`; the
  bounded portable export/read-only inspection slice (`#119` first slice) is
  implemented by `SPEC-0223` (1.0.0 directory manifest, explicit allowlisted
  export, read-only inspection), deterministic assurance projection plus the
  documented bounded CI publishing exemplar are implemented by `SPEC-0224`,
  and the deterministic review-ready projection plus temp-only external-side
  consumer template are implemented by `SPEC-0225`. `#119` import/archive/live
  external-native integration follow-ups remain queued;
  eval-lab/historical/activation/bootstrap migrations and automatic GC remain
  unimplemented/unapproved.
- **Related records and follow-ups:** `#118` (read-only discovery/query/bounded
  context; implemented by `SPEC-0191`), `#119` (portable bundles/export;
  bounded export/read-only inspect implemented by `SPEC-0223`, deterministic
  assurance projection/CI exemplar implemented by `SPEC-0224`, review-ready
  projection/temp-only external consumer template implemented by `SPEC-0225`,
  import/archive/live external-native integration queued), `#116` (measurement protocol),
  `#112` (architecture/readiness) and `#106` (broader schema/typing inventory)
  are linked dependencies/context; `ADR-0009` and the threat-model R-09
  constraints remain the authority boundary for this inventory.
- **Current Git state at `746a8b9`:** `.peritia/profile.json` is tracked;
  `.gitignore` has no `.peritia` rule (`git check-ignore` reports nothing for
  `.peritia/profile.json`, `.peritia/{evidence,reports,state,cache}` or
  `.peritia/activation/backup.json`). Adding ignore rules requires the explicit
  approval described in ADR-0010 and is not applied here.
- **Platform limit:** commands were run locally on macOS arm64 with Node
  `v24.22.3`; Linux/Windows behavior, PowerShell paths, cross-user isolation,
  PKI/attestation, encryption/secure-erase and sandbox guarantees are unverified
  and not claimed.

## Producer and consumer inventory

Every row names the current producer/consumer, exact paths or stdout behavior,
explicit flags, schema/version, authority/trust basis, sensitivity/redaction
handling, lifecycle class, mutations/effects and compatibility/disposition.
Where a source family has several related scripts they are listed together with
the relevant command flags.

| Producer / consumer | Current paths, output or stdout behavior; explicit flags | Schema / version | Source of authority / trust | Sensitivity / redaction | Lifecycle class | Mutation / effects | Compatibility and disposition |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Eval runner and local run store (`scripts/eval.mjs`, `scripts/lib/evals/runs.mjs`, `snapshot`, `report`, `schedule`, `cache`, `isolation`, `leak`) | Writes `~/.local/share/opencode/evals/runs/<run-id>/manifest.json`, `summary.json`, `cases/<skill>--NN/{result.json,transcript.md,transcript.rN.md,draws/rN.json}` and `~/.local/share/opencode/evals/last-run.json`; prints summaries to stdout/stderr. Commands `list`, `check`, `run`, `compare`, `inspect`; flags include `--root`, `--model`, `--agent`, `--case`, `--skill`, `--tag`, `--level`, `--timeout`, `--stall-seconds`, `--judge`, `--judge-threshold`, `--json`, `--verbose`, `--resume`, `--repeat`, `--min-pass`, `--stop`, `--concurrency`, `--arm`, `--against`, `--refresh`, `--dir`, `--replay`, `--leaks`, `--all`, `--changed`, `--host-root` (allowed per command). | Manifest/draw/result JSON is unversioned runner output (`run`, `status`, `startedAt`, `finishedAt`, `counts`, `skillHashes`, `skillFileHashes`, `governs`, `stagedSkills`, `params`; draw carries `detectorVersion`, `isolation`, `leak`). Leak detector current version `cf2e2e319d975a5b`. | Runner records its own facts and model/command output; untrusted claims until checked. Model/command invocation requires explicit caller action; no implicit gate authority. | Transcripts can contain repo content, paths, model output and command output; store is local outside tracked files, user-managed, unencrypted and not wholesale redacted. Leak detector is best-effort; synthetic fixtures contain no secrets. | Operational local store; temporary scratch/staging cleaned per run; mutable during a run (resume rewrites manifest/draws); user-managed retention, no auto-GC. | Writes local run files: `manifest.json`, `summary.json`, `cases/<skill>--NN/result.json` and per-draw JSON via same-directory temp+rename (`writeAtomic` in `runs.mjs`); transcripts are written/patched directly with `writeFileSync`/`appendFileSync` and `last-run.json` is written directly with `writeFileSync` (no temp+rename); creates staging/scratch temp trees; may call a model/provider only on explicit `run`/`compare`/judge; never writes tracked repository by default. | Legacy summary and flag behavior stays; preserved as the eval lab (not migrated into `.peritia/evidence` in this slice). Disposition: **unchanged / out of scope (read-only reference for `#117`)**. |
| Run check and evidence adapter (`scripts/check-eval-run.mjs`, `scripts/lib/evals/runcheck.mjs`, `scripts/lib/evidence-adapter.mjs`, `scripts/lib/evals/evidence.mjs`) | Reads `<run-dir>/manifest.json` and `cases/*/result.json`; prints findings/warnings and `cases=... reps=... findings=... skillLeaks=... hostReads=... isolated=... deniedDraws=...` to stdout; exits 0 clean, 1 findings, 2 unreadable run dir. Flags `<run-dir>...`, `--help`/`-h`. Builds an in-memory receipt through `receiptForRunCheck` (no receipt file written). | EvidenceReceipt schema `1.0.0` (shared `contracts/evidence/evidence.schema.json`); producer `runcheck@1.0.0`; policy digest `RUNCHECK_POLICY_DIGEST`; predicate `run-provenance`. | Caller-supplied run directories plus fixed `TRUSTED_PRODUCERS=["runcheck@1.0.0"]` for the validator/gate path; structural validation never establishes trust. | Reads local run paths, findings/messages and digests; does not persist raw transcripts in the receipt; no credentials in fixtures. | Referenced/read-only operational check. | Read-only filesystem reads; no writes, model or network. | Default stdout/exit semantics unchanged; adapter remains reference for future migrations; `#106` owns broader schema work. Disposition: **read-only reference, unchanged**. |
| Evidence contract and frozen fixtures (`contracts/evidence/evidence.schema.json`, `contracts/evidence/fixtures/*.json`, `contracts/evidence/README.md`, `scripts/lib/evidence-contract.mjs`) | Pure validation/gate/regrade/digest helpers; no CLI and no file output. 9 fixture JSON files include `valid-receipt.json`, malformed/forged/stale/mismatched/unknown/regraded/schema-parity vectors. | JSON Schema 2020-12 `$id …/1.0.0/evidence.schema.json`; runtime `SCHEMA_VERSION "1.0.0"`; canonical golden vectors and 16 differential parity cases + 17 golden vectors + 2 regrade cases documented in `schema-parity.json`; provenance levels `declared`, `structurally_validated`, `observed`, `independently_verified`, optional reserved `attested`. | Caller-supplied trust/subject/policy/input context and protected handover only; schema/structural validity is never authentication or authority; allowlists are compatibility configuration. | Public fixture digests and synthetic values; no secrets; callers must keep credentials out of receipts. | Pinned/referenced historical fixture set (frozen; no silent rewrite). | Pure computation only; no filesystem/network/clock/randomness/model effects. | Schema/runtime parity stays `1.0.0`; historical fixtures remain readable and unmodified; broader schema migration deferred to `#106`. Disposition: **read-only reference, pinned/unchanged**. |
| Implementation receipt validation (`scripts/lib/implementation-receipt.mjs`, `scripts/implementation-receipt.mjs`, `scripts/lib/fixtures/implementation-receipts.json`) | Pure validator `projectImplementationReceipt` / alias `validateImplementationReceipt`; CLI `--receipt <path> --context <path> [--json]`; prints deterministic text or JSON; exits 0 valid, 1 findings, 2 usage/read errors. Reuses `evidence-contract.mjs`, `bootstrap-operational.mjs` `evaluateTestRun`, `tdd-signature.mjs`, Markdown frontmatter parser. | Implementation receipt schema `1.0.0`, producer `implementation-receipt@1.0.0`; embedded EvidenceReceipt `1.0.0`; fixture corpus `scripts/lib/fixtures/implementation-receipts.json` (56 cases after binding/eligibility additions). | Caller-supplied context (subject, policy digest, input closure, oracle, observed runs, eligibility) and trusted evidence; optional/advisory helper, never a gate or approval. | Digests, exact changed paths, read dependencies, observed test output summaries, optional transcript chronology text; no writes. | Referenced/read-only advisory validation; historical fixture corpus pinned. | Pure validation plus read-only CLI file reads; no writes, model or network. | Schema fixture examples and existing behavior preserved; known reverse skill import debt remains as recorded in architecture. Disposition: **read-only reference, unchanged**. |
| Review collector / `ReviewPacket` producer (`scripts/lib/review-collector.mjs`, `scripts/review-packet.mjs`) | `review-packet.mjs` reads Git/spec/check descriptors and emits `{packet, collection, ...}` JSON (`--json`) or deterministic summary text to stdout; exits 0 complete, 1 incomplete, 2 usage/read/spec error. Flags `--repo <dir>`, `--base <rev>`, `--head <rev>`, `--spec <repo-relative-path>`, `--checks <descriptor-json>`, repeatable `--receipt <file>` / `--trusted-producer <name@version>`, `--created-at <iso>`, `--id <packet-id>`, `--json`, `--help`/`-h`; **SPEC-0190 additive opt-in** `--store-publish` (optional `--store-run-id <run-id>`) publishes `.peritia/evidence/runs/<run-id>/{manifest.json,artifacts/packet.json,receipts/}` derived from `--repo` through the shared adapter (`--store-publish` absent keeps exact stdout/stderr/0-1-2 behavior and writes nothing). | ReviewPacket v1 `schema_version "1.0.0"` (embedded EvidenceReceipt `1.0.0`); collector `COLLECTOR_VERSION "1.0.0"`; framing domain `review-collector:v2`; evidence basis `execution`/`replay`/`derived_grading`; 13 frozen review fixtures and frozen E3 corpus preserved. | Caller-authorized check descriptors, existing receipts and trusted-producer list; descriptor commands are caller-authorized, not a sandbox; `effect_class` (`read_only`/`writes_ignored`/`unknown`) is disclosure only. | Reads repository tracked/untracked/ignored paths and metadata, exact paths/modes/digests, spec text, command stdout/stderr digests; before/after snapshots detect persistent changes but not change-and-restore; secrets must stay out of descriptors/fixtures. | Operational/referenced; read-only over repository subject state (caller commands may have declared effects; ignored writes disclosed). | No repository writes by the collector itself; spawns caller-authorized descriptor commands with `shell:false`, bounds timeout/output; records reasons/disclosures for subject changes. | Frozen packet/gate/E3 behavior unchanged; default stdout/exit unchanged. **SPEC-0190 status: migrated (explicit opt-in)** — `--store-publish` publishes the exact collected packet + embedded receipt artifacts into `.peritia/evidence/runs/<run-id>/{manifest.json,artifacts/packet.json,receipts/<receipt-id>.json}` through the shared immutable adapter, deterministic/no-clobber/idempotent/conflict-refusing; no implicit write, fallback or trust uplift; managed operational state is excluded from subject observation. Default invocation remains unchanged. |
| Review gate assessment and enforced review boundary (`scripts/lib/review-gate.mjs`, `scripts/check-review-gate.mjs`) | Assessment reads `--input <fixture.json>` or `--packet <file> --findings <file> --verdict <file>` plus `--trusted-producer`, `--authorized-exception`, `--now`, `--json`; enforced adds `--enforce --repo <dir> --base <rev> --head <rev> --spec <path> --checks <descriptor-json>` and repeatable `--required-check`. Prints decision/reasons/disclosures to stdout; assessment exits 0 for any computed decision, 2 for invalid invocation/read/JSON; enforced exits 0 only `allow`, 1 for `deny`/`incomplete`/`requires_approval`, 2 for invalid/read/observation error. | ReviewPacket/ReviewFindings/ReviewVerdict/ReviewGateDecision `schema_version "1.0.0"`; canonical SHA-256 digests; provenance levels from EvidenceReceipt; ADR-0009 boundary. | Caller authority supplied separately (trusted producers, authorized exceptions, required checks, valid time); enforced mode requires fresh observed current facts and protected caller-controlled receipt handover; plain observation/fixture JSON is never authority; no PKI/signature/attestation. | Paths, digests, findings/verdict rationale and command descriptors; never raw secrets; read-only observation; packet claims disclosed separately from observed handover. | Assessment read-only/referenced; enforced boundary operational decision over current facts; frozen fixtures pinned. | No writes, merge/push/approval write, model or network; enforced mode invokes existing collector descriptor execution to obtain fresh observed receipts. | Existing assessment/E3 behavior and exits unchanged; fixture `--input` assessment-only. **SPEC-0190 status: migrated (explicit opt-in)** — `--stored-packet` resolves one exact reference through the shared adapter, validates manifest/packet/receipt version/digests/integrity/lineage/containment, returns deterministic errors for missing/corrupt/conflicting/unsupported data, and preserves identical decisions/outputs/exits/caller authority and fresh observation; no implicit lookup/write/trust uplift. Default `--packet`/`--input` paths unchanged. |
| Portable experiment contract (`src/capabilities/exploration/experiment-contract.ts`, `scripts/experiment-contract.mjs`, `docs/analysis/exploration/experiment-contract.md`) | Pure validator `validateExperimentContract` and renderer; CLI `<contract.json> [--json]` or `--contract <contract.json> [--run <run.json>]... [--json]`; prints deterministic JSON/text including computed freeze digests; exits 0 valid, 1 structural findings, 2 usage/read/parse errors. | `contract_version "1.0.0"`, producer `experiment-contract@1.0.0`; output reports `schema_version "1.0.0"`, `scientific_validity: "not_assessed"`. | Caller-supplied JSON only; E0 structural checks; unknown/judgment-required items stay explicit, never scientific or authority claims. | User-supplied commands, observations, digests and rationale; caller owns redaction; no raw secret handling by tool. | Referenced/read-only; caller owns any brief/contract file. | Pure validation and read-only CLI reads; no command execution, writes, model or network. | Versioned strict contract; historical fixtures unchanged. Disposition: **unchanged / out of scope** (portable experiment contract is not moved into the evidence store). |
| Bootstrap harness observation, planning, readiness and bounded apply (`skills/bootstrap-project-harness/scripts/{harness-state, bootstrap-plan, bootstrap-readiness, bootstrap-apply, bootstrap-rust}.mjs`) | Deterministic observation/plan/readiness JSON/text printed to stdout or returned to caller; apply accepts reviewed `BootstrapChangePlan` + caller approval and writes only reviewed additive/append-only patches under the target project root; apply receipt rendered by `renderApplyReceipt`. No implicit `.peritia` state files. | `OBSERVATION_SCHEMA_VERSION "1.0.0"`, plan/knowledge `1.0.0`, readiness/profile `1.0.0`, Rust `1.0.0`, apply/approval/receipt `1.0.0`; producer `bootstrap-applier@1.0.0`. | Caller/operator authority: approval requires `schema_version "1.0.0"`, authority `human`/`operator`, approver, exact plan/prepared digests and scope; observation/plan/readiness are read-only; no model self-approval. | Reads project files, docs, paths and stack facts; apply writes reviewed project files only after approval; preimages/rollback observed and reported. | Operational project-authored setup; temporary prepared plans; no managed `.peritia` namespace. | Observation/plan/readiness read-only; apply writes only in-root additive/append/rollback through same-directory exclusive temp (`wx`) + rename (`atomic temp+rename`, no fsync claim) with symlink/traversal refusal; no global mutation. | Frozen `apply-baseline.json` and existing skill behavior preserved; no `.peritia` state introduced. Disposition: **unchanged / out of scope** (bootstrap apply remains project-file provisioning, never folded into the evidence store or activation state). |
| Capability profile config, first-run init and doctor (`scripts/profile-init.mjs`, `scripts/project-doctor.mjs`, `scripts/capability-profile.mjs`, `src/capabilities/profiles/{model,resolver,builtins,first-run,discovery}.ts`) | Tracked profile file `<project>/.peritia/profile.json`; `profile-init.mjs` flags `--project`, `--host`, `--profile`, `--skill`, `--json`, `--force`, `--skills`, `--skills-index`; `project-doctor.mjs` / `capability-profile.mjs` flags `--project`, `--profile`, `--skills`, `--skills-index`, `--json` (resolver also `--host`); text/JSON stdout; exits 0/1/2. | Profile format `version: 1` (JSON object `name`, `extends`, `hosts`, optional enabled/disabled/manual/required/capabilities/pins/profiles). | Caller configuration; init is explicit write; doctor/profile resolver read-only; no authority from profile presence beyond caller policy. | Project paths, host names, skill ids; no secrets; no transcript/model content. | Tracked configuration (`.peritia/profile.json`); referenced/operational config. | `profile-init` writes only `.peritia/profile.json` with a direct `openSync(O_WRONLY | O_CREAT | O_TRUNC | O_NOFOLLOW)` + `writeSync` (no temp+rename or fsync), creating `.peritia` with `mkdirSync` when absent; refuses existing without `--force`, symlink/non-directory `.peritia`/profile; others read-only. | Existing profile v1 format and CLI behavior unchanged. Disposition: **unchanged / out of scope** — remains tracked configuration as fixed by ADR-0010. |
| Activation apply and rollback (`scripts/activation-apply.mjs`, `scripts/activation-rollback.mjs`, `scripts/lib/activation-io.mjs`, `src/capabilities/profiles/activation.ts`) | Operational state under `<project>/.peritia/activation/`: `backup.json`, `receipt.json`, `journal.json`, `lock/owner.json`, transient `lock.guard`; native project roots `.opencode/skills/<id>`, `.github/skills/<id>`, `.claude/skills/<id>`. Apply flags `--project`, `--plan-digest`, `--yes`, `--profile`, `--skills`, `--skills-index`, `--created-at`, `--json`; rollback uses `--project`, `--profile`, `--skills`, `--skills-index`, `--created-at`, `--json`; text/JSON stdout; exits 0 applied/no-op or rolled back/idempotent, 1 refused/failed/recovery-required, 2 usage/read/parse. | Activation backup/receipt/journal/lock `schema_version "1.0.0"`; kinds `activation-backup`, `activation-receipt`, `activation-journal`, `activation-lock`; canonical SHA-256 digests. | Explicit caller approval (`--plan-digest` exact + `--yes`), managed ownership, current filesystem observation; never inferred from model; cooperative same-user lock/POSIX scope documented. | Symlink targets, project/host/skill paths, preimages, digests, lock pid/timestamps; same-user only; no secrets. | Operational/durable; lock/temporary guard; activation state is a separate existing context, not an evidence store area. | Mutates only authorized project-local native symlinks and `.peritia/activation/{backup,receipt,journal}.json` plus lock via atomic temp+rename/fsync, journaled compensation/rollback; no global mutation, no recursive delete. | Existing separate activation behavior and state paths preserved; ADR-0010 does not move or merge `.peritia/activation`. Disposition: **unchanged / out of scope** (separate activation context; classified separately by the store contract). |
| Citation, docs assurance, catalog and capability-transparency checks (`scripts/check-evidence.mjs`, `scripts/lib/evals/evidence.mjs`, `scripts/check-docs-assurance.mjs`, `scripts/lib/docs-assurance.mjs`, `scripts/check-capability-transparency.mjs`, `scripts/check-catalog.mjs`, `scripts/check-sensor-parity.mjs`) | `check-evidence.mjs` scans `docs/evals/coverage.md`, `docs/evals/discriminating-cases.md` and `docs/evals/*-matrix.md` for run-directory citations; flags `--store <runs-dir>` (default `~/.local/share/opencode/evals/runs`), `--strict`, `--json`; prints findings/summary, exits 0/1/2. Docs assurance/catalog/transparency/sensor-parity read canonical docs, registry, package/workflows and skills; flags `--root`, `--json`, `--help`. | Detector version `cf2e2e319d975a5b` for citation isolation; document/diagram registry schemas and catalog parity are existing docs/tool contracts (no EvidenceReceipt schema version). | Read-only comparison of published claims to local files/store; no authority from citation or docs; findings are advisory/errors per command. | Docs paths, local store paths, run directory names, detector/isolation claims; read-only; no secrets. | Referenced/read-only operational checks over published evidence. | Read-only filesystem reads; no writes, model or network. | Existing output formats/exits and exemption rules unchanged. Disposition: **unchanged / read-only reference** (eval-local store remains where it is; no store migration). |
| Threat model and security baseline constraints (`docs/security/threat-model.md`, `docs/evals/security-baseline.md`) | Normative constraints only; no artifact producer or output path. R-09 and the `#117–#119 publication and retention constraints` require no trust uplift from storage, provenance/verdict preservation, explicit observable retention, redaction before publication and stale policy remaining stale. | No evidence schema; risk register rows R-01–R-12 and constraints. | Policy/threat-model constraint, not runtime authority; #117–#119 cannot weaken ADR-0009 or ADR-0008. | Requires credentials/PII/transcripts excluded unless explicitly shared; same-user/no-sandbox/no-PKI limits recorded. | Normative constraint (applies across lifecycle classes). | No mutation; constrains future store/migration/export effects. | ADR-0010 carries these constraints forward. Disposition: **unchanged / normative constraint**. |

## Current project-local state and store contract target

Observed at base `746a8b9`:

- `.peritia/profile.json` is tracked configuration and contains the dogfood
  profile (`version: 1`); it is not a receipt, run artifact or lifecycle store.
- No `.peritia/evidence`, `.peritia/reports`, `.peritia/state` or
  `.peritia/cache` directory exists currently; ADR-0010 prohibits creating
  empty speculative directories.
- `.peritia/activation/*` is existing operational activation state and stays a
  separate context.
- The candidate store layout fixed by ADR-0010 is
  `.peritia/evidence/runs/<run-id>/manifest.json`,
  `.peritia/evidence/runs/<run-id>/receipts/`,
  `.peritia/evidence/runs/<run-id>/artifacts/` (with optional `objects/` only
  if measured deduplication need justifies it), plus `.peritia/reports/`,
  `.peritia/state/` and `.peritia/cache/`. `src/capabilities/evidence/store.ts`
  projects the layout, classification, root resolution and bounded path
  validation; it performs no writes and adds no duplicate receipt schema.

## Baseline scattered-artifact count (reproducible over repository snapshot)

Command, run from the repository root at base `746a8b9` (read-only; reads the
committed tree, not the working tree):

```sh
git -c core.quotepath=false ls-tree -r --name-only 746a8b9 | node -e '
const fs = require("node:fs")
const files = fs.readFileSync(0, "utf8").split("\n").filter(Boolean).sort()
const groups = [
  ["contracts/evidence", /^contracts\/evidence\//],
  ["contracts/review", /^contracts\/review\//],
  ["scripts/lib/fixtures", /^scripts\/lib\/fixtures\//],
  ["runs", /^runs\//],
  ["evals", /^evals\//],
  ["docs/evals", /^docs\/evals\//],
  ["docs/analysis/evidence", /^docs\/analysis\/evidence\//],
  ["docs/decisions", /^docs\/decisions\//],
  ["docs/specs/active", /^docs\/specs\/active\//],
]
for (const [name, re] of groups) console.log(`${name}\t${files.filter((file) => re.test(file)).length}`)
console.log(`declared-evidence-like-total\t${files.filter((file) => groups.some(([, re]) => re.test(file))).length}`)
console.log(`json\t${files.filter((f) => f.endsWith(".json")).length}`)
console.log(`md\t${files.filter((f) => f.endsWith(".md")).length}`)
console.log(`all-tracked\t${files.length}`)
'
```

Observed result on 2026-12-19 (Node `v24.22.3`, macOS arm64):

```text
contracts/evidence	11
contracts/review	36
scripts/lib/fixtures	7
runs	234
evals	514
docs/evals	177
docs/analysis/evidence	3
docs/decisions	10
docs/specs/active	77
declared-evidence-like-total	1069
json	582
md	1256
all-tracked	2395
```

Limits of this count: it counts tracked path families over a fixed commit
snapshot; it does not count untracked local eval-store runs, actual external
consumer artifacts, file sizes, or semantics. `docs/analysis/evidence` is 3 at
the base snapshot because this new inventory is not yet in `746a8b9`; after
this slice lands the snapshot count will include one more file only if a later
commit is counted. The baseline is reproducible by the exact command above.

### Fixture reproduction with an existing command

One representative frozen fixture was reproduced with the existing read-only
review-gate CLI (no writes, no model):

```sh
node scripts/check-review-gate.mjs --input contracts/review/fixtures/healthy-diff.json
```

Observed output:

```text
decision: allow
reasons: none
disclosures: evidence_basis
```

Exit code: `0`. This confirms only that the existing fixture still parses and
assesses identically; it is not an external consumer observation or a new
behavioral result.

## Migration matrix (exact paths; SPEC-0190 implements only the selected review migration)

| Current source path / artifact | Target or preserved path | Action in `SPEC-0190` or later | Authority / trust requirement |
| --- | --- | --- | --- |
| `.peritia/profile.json` | `.peritia/profile.json` (tracked config) | Preserve in place; never migrate into ignored operational state or store. | Caller configuration; init retains explicit write policy. |
| `.peritia/activation/{backup,receipt,journal}.json`, `.peritia/activation/lock/owner.json`, `.peritia/activation/lock.guard` | Same `.peritia/activation/*` paths (separate activation context) | Preserve in place; do not fold into `.peritia/evidence`; existing apply/rollback behavior unchanged. | Explicit activation approval and managed ownership; same-user cooperative lock limits. |
| `~/.local/share/opencode/evals/runs/<run-id>/{manifest.json,summary.json,cases/...}` and `last-run.json` | Same local eval store paths | Out of scope for project-local store migration; `check-evidence`/`check-eval-run` remain read-only consumers. | Runner self-recorded facts; untrusted until checked; local user retention. |
| `contracts/evidence/fixtures/*.json`, `contracts/evidence/evidence.schema.json` | Same pinned paths | Keep frozen; no rewrite/rehash; reuse schema/validator only. | Structural contract with caller trust; schema version `1.0.0` pending `#106`. |
| `contracts/review/fixtures/*.json`, `contracts/review/e3/` | Same frozen paths | Keep frozen; no copy/migration into store. | Caller authority/provenance and ADR-0009 assessment vs enforcement boundary. |
| `scripts/lib/fixtures/implementation-receipts.json`, `scripts/lib/fixtures/*.json` | Same pinned fixture paths | Keep frozen; no implicit copy into store. | Advisory caller-context validation; no authority. |
| Caller-supplied `ReviewPacket` stdout/file and embedded evidence receipts (current `review-packet.mjs` output) | `.peritia/evidence/runs/<run-id>/manifest.json`, `.peritia/evidence/runs/<run-id>/artifacts/packet.json`, `.peritia/evidence/runs/<run-id>/receipts/<receipt-id>.json` | **Implemented (SPEC-0190, explicit opt-in):** `review-packet.mjs --store-publish [--store-run-id <run-id>]` publishes the exact collected packet + embedded receipt artifacts through the shared immutable adapter; default stdout/file behavior and exits unchanged; no implicit write/fallback. | Filesystem authoritative; immutable no-clobber publication; exact-byte vs canonical-json digests; persistence never uplifts trust or substitutes for fresh observation/ADR-0009. |
| Stored packet reference loaded by `check-review-gate.mjs` | `.peritia/evidence/runs/<run-id>/{manifest.json,artifacts/packet.json,receipts/}` validated and resolved through the shared adapter | **Implemented (SPEC-0190, explicit opt-in):** assessment `--stored-packet <run-id>/<artifact-ref> --store-project <dir>`; enforced `--stored-packet ... [--store-project <dir>]` defaults to `--repo`; stored-vs-direct decisions/outputs/exits/authority verified by tests/journey. | Caller-supplied trust/exceptions/checks/time; manifest/packet/receipt version/digest/integrity/lineage/containment validated at read time; current observation still required in enforced mode; no trust uplift. |
| `docs/specs/`, `docs/decisions/`, `docs/evals/`, `docs/analysis/`, project `REASONS`/domain models/curated conclusions | Same project docs paths | Never move into `.peritia`; authored knowledge remains project-owned. | Human/project-authored authority; not store-managed evidence. |
| Bootstrap apply target project files (`applyBootstrapPlan`) | Same project paths | Preserve bounded add/append/rollback in project root; no `.peritia` state. | Explicit caller approval of prepared plan; rollback/preimage observation. |
| Experiment contract/brief JSON and any caller files | Same caller-owned paths | Out of scope; structural verification only, no implicit storage. | Caller-supplied data; E0 structural only. |
| `.peritia/reports/`, `.peritia/state/`, `.peritia/cache/`, optional `.peritia/evidence/.../objects/` | Same operational paths under ADR-0010 | Adapter/store exists in SPEC-0190 for `.peritia/evidence` review publication and explicit-approval cleanup/migration/gitignore planners; `reports/`, `state/`, `cache/` and `objects/` remain generic managed targets with no mandatory init, no empty speculative directories and no dedup object store/index. | Explicit approval for mutations; no auto-GC/delete/rewrite; redaction/minimal sensitive data allowlist; filesystem authoritative. |

## SPEC-0190 selected migration and implementation status

Status update 2026-12-19: `SPEC-0190` implements the ADR-0010 effect layer and
the first real opt-in producer/consumer migration without adding a CLI verb,
dependency, package script, database, daemon, index, CAS or network path.

- **Pure contract extension + thin effect adapter:** `src/capabilities/evidence/store.ts`
  adds effect-free layout/operational/subject classification, digest-domain and
  immutable publication decisions, bounded read/list classification, record
  lineage/manifest validation, lifecycle/cleanup, migration and gitignore plan
  decisions. `scripts/lib/evidence-store-io.mjs` observes roots deterministically
  (nested cwd/explicit/non-Git/linked-worktree/nested-repo/submodule/whitespace/
  realpath containment, no global fallback), publishes immutably with
  same-directory exclusive temp + file fsync + atomic no-clobber link +
  parent-directory fsync (fail closed when durability is unavailable), keeps
  exact-byte and canonical-json digests distinct, rejects non-JSON values
  before writing, validates receipt/packet/manifest version presence/type/
  structure and manifest metadata on read, refuses same-ID/different-
  content conflicts, bounds reads/lists (invalid bounds fail before early
  returns), exposes missing/corrupt/incomplete/unsupported/invalid-lineage
  outcomes, and keeps filesystem authoritative.
- **Explicit-approval lifecycle:** dry-run cleanup/migration/gitignore planners
  classify temporary/cache/operational/referenced/pinned/published/unmanaged
  and protect referenced/pinned/active/legacy/unmanaged records; application
  APIs require explicit approval, revalidate the current plan immediately before
  mutation, scope deletion to owned paths and never auto-GC, delete historical
  sources or rewrite existing `.gitignore` rules/comments. Gitignore planning
  fails closed on unreadable/conflicting/anchored-rule/nested hazards and is
  idempotent.
- **Subject observation:** `scripts/lib/review-collector.mjs` excludes exact
  managed operational paths `.peritia/{evidence,reports,state,cache}` from
  working-tree/diff/ignored subject observation with exact-prefix and symlink-
  containment safety, so store publication does not self-invalidate; tracked/
  relevant ignored config/policy/dependency/fixture changes still invalidate and
  `.peritia/profile.json` and `.peritia/activation/*` behavior is preserved.
- **Selected producer/consumer:** `scripts/review-packet.mjs --store-publish
  [--store-run-id <run-id>]` writes only
  `.peritia/evidence/runs/<run-id>/{manifest.json,artifacts/packet.json,receipts/<receipt-id>.json}`
  through the shared adapter (deterministic/no-clobber/idempotent/conflict
  refusing; default invocation byte/exit compatible and writes nothing);
  `scripts/check-review-gate.mjs --stored-packet <run-id>/<artifact-ref>
  [--store-project <dir>]` loads one exact stored packet in assessment or
  enforced mode with schema/version/digest/integrity/lineage/containment
  validation, deterministic errors and identical decision/output/exit/caller
  authority/fresh-observation semantics to the direct file.
- **Verification:** temp-fixture matrix, pure tests, subject self-invalidation,
  CLI parity/help/usage and one isolated temp-project implementation-to-review
  journey are recorded in `docs/evals/evidence-store.md`; exact commands and
  raw #116-protocol samples live there.
- **Still out of scope / later:** `#118` read-only discovery/query/context
  (implemented by `SPEC-0191`), `#119` portable import/archive/live CI
  publishing/external consumer follow-ups (the bounded export/read-only
  inspection slice is implemented by `SPEC-0223`; deterministic assurance
  projection and the documented bounded CI publishing exemplar are implemented
  by `SPEC-0224`), eval-lab/historical/`runs/`/activation/
  bootstrap migrations, automatic GC/cleanup, any new CLI verb beyond the
  documented additive evidence verbs, schema/authority change, trust
  uplift/PKI/encryption/secure-erase/sandbox/durability claim, and real
  external consumer outcome measurements.

## Open limits carried into the ADR

- Actual external consumer artifact inventories and outcomes are unavailable;
  no consumer counts are reported.
- The `SPEC-0189` slice delivered only the ADR, inventory, pure contract and
  tests. `SPEC-0190` now adds the adapter, immutable publication, explicit
  planners and the selected review opt-in migration; `SPEC-0191` implements
  discovery/query/context (`#118`), `SPEC-0223` implements the bounded
  portable export/read-only inspection slice (`#119` first slice),
  `SPEC-0224` implements deterministic assurance projection and the documented
  bounded CI publishing exemplar, and `SPEC-0225` implements the deterministic
  review-ready projection plus temp-only external-side consumer template;
  import/archive/live native integration and any other
  producer/consumer migration remain
  unimplemented/unapproved.
- Historical eval-lab runs, frozen review/evidence fixtures, specs, ADRs and
  activation state are untouched and remain provenance.
- Platform/security limits (Linux/Windows, trust/PKI, sandbox, same-user
  adversarial processes, durable power-loss guarantees, production readiness)
  are unverified and not claimed; the local store is same-user mutable and
  unencrypted with no secure-erase claim.
