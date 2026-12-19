# Getting started

Use Peritia with the tools and workflow you already have. Begin with one skill,
not a new project structure: no bootstrap, scaffold, migration or global config
change is mandatory. **Activation** (explicit, authorized placement into
project-local host roots) is available through `peritia activation plan` then
explicit authorized `peritia activation apply --plan-digest <digest> --yes` with
a bounded durable intent journal and preimage backup before mutation, apply
receipt, idempotence and observed failure recovery (verified restoration or
`recovery-required`), plus drift-refusing/reconciling
`peritia activation rollback` and additive read-only activation status in
`peritia doctor`; an explicit per-skill manual symlink you can inspect and
remove remains a fallback. The measured onboarding
journey and its limitations are in
[onboarding adoption evidence](../evals/onboarding-adoption.md); the frozen
method is [`../analysis/onboarding/protocol.md`](../analysis/onboarding/protocol.md).

The detailed first-run, host-integration, manual fallback/recovery/rollback and
first-interaction material relocated from the former README lives in this
guide; the [README](../../README.md) is the concise overview and the
[CLI contract](../cli.md) owns verbs, flags, exits and compatibility. The
[release archive guide](release-archive.md) owns package identity/distribution
and preview archive detail; the [use-case guide](use-cases/README.md) owns the
journey/status and skill-trigger map.

Clone the checkout and name it below:

```sh
git clone https://github.com/ricardowendell/peritia.git ~/src/peritia
SRC="${SRC:-$HOME/src/peritia}"
```

Every shell block below sets `SRC` (and `DEST` where needed) with a default, so
it can be pasted into a fresh shell from an existing repository; set `SRC` to
your checkout path if it differs.

## Priority hosts

The measured journey covers hosts in this order: **OpenCode → GitHub Copilot
CLI → Claude Code**. Node 24+ is required for the deterministic CLI checks.

| Priority | Host | User skill root | Version check |
| --- | --- | --- | --- |
| 1 | OpenCode | `~/.config/opencode/skills/` (or `$XDG_CONFIG_HOME/opencode/skills/` when `XDG_CONFIG_HOME` is set) | `opencode --version` |
| 2 | GitHub Copilot CLI | `~/.agents/skills/` (personal roots also include `~/.copilot/skills/`) | `copilot --version` |
| 3 | Claude Code | `~/.claude/skills/` | `claude --version` |

Other documented hosts are kept distinct and were not measured in this
onboarding slice: Codex uses `~/.codex/skills/`; see the [README](../../README.md#integration)
and the [OpenCode integration map](../integrations/opencode.md) for host
integration details. First-run `peritia init` (explicit project profile writer)
and read-only, profile-scoped `peritia doctor` are available locally; so are
read-only capability discovery/doctor, plan-only `peritia activation plan`,
explicit authorized project-local `peritia activation apply`/`rollback` (exact
plan digest + `--yes`, cooperative exclusive project lock
`.peritia/activation/lock/owner.json`, durable journal + preimage backup,
apply receipt, observed recovery/reconciliation, drift refusal, immediate
path-chain/target revalidation/no-clobber race hardening) and the plan-only
profile resolver. There is still no installer, sync, registry distribution,
npm/tarball packaging, native host adapters or contextual automatic activation
(planned/not available); activation never mutates global/personal roots or
unmanaged/unexpected entries. Lock/revalidation is POSIX macOS/Linux local
project-filesystem cooperative hardening, not a sandbox/PKI/NFS/cross-user/
distributed lock, and same-user hostile race/TOCTOU limits are documented.

## Host integration details

- **This repository's OpenCode setup:** `.opencode/opencode.json` declares
  `"skills": ["./skills"]` so OpenCode running in this checkout sees the 18
  skills without a global copy. This is repo-local configuration, not the
  consumer activation feature.
- **Commands and subagent:** link or copy `commands/` and
  `agents/spec-reviewer.md` (or the Claude variants under `claude/`). See
  [`../integrations/opencode.md`](../integrations/opencode.md) for symlink
  details and verification.
- **Optional helpers:** skills can use repository-side helpers when a consuming
  project ships them (`scripts/spec-check.mjs`, `scripts/adr-transaction.mjs`,
  `scripts/implementation-contract.mjs`, `scripts/implementation-receipt.mjs`,
  `scripts/decision-frontier.mjs`, `scripts/domain-projection.mjs`,
  `scripts/review-packet.mjs`); their absence is a documented degradation, not
  a broken skill. Portable skill helpers never import repository paths.
- **Companion skills:** third-party skills are not redistributed. Measured
  companions are pinned in [`../../companion-skills.json`](../../companion-skills.json)
  with scope, signals, license and evidence (for example
  [`datacontract-skills`](../integrations/datacontract.md)); `/bootstrap`
  suggests a companion only on matching signals and asks before any install.
  Unmeasured upstream projects mentioned by templates (`graphify`,
  `impeccable`, `agent-browser`, `orchestration`, `find-skills`) are linked
  from their upstream sources, not installed automatically.

## Pre-activation checklist (existing commands only)

Before linking, confirm the canonical checkout is ready and the skill is
available:

```sh
SRC="${SRC:-$HOME/src/peritia}"
node "$SRC/bin/peritia.mjs" skill lint --root "$SRC/skills"
node "$SRC/bin/peritia.mjs" eval list --root "$SRC/skills" --json | grep -q '"skill": "find-blind-spots"'
test -d "$SRC/skills/find-blind-spots" && test -f "$SRC/skills/find-blind-spots/SKILL.md"
command -v opencode && opencode --version   # or copilot / claude for that host
```

These commands use the absolute checkout entry point and absolute `--root`, so
they work from an existing repository directory. Run them from `$SRC` or any
directory; the lint/eval targets are explicit.

`skill lint` validates every `SKILL.md` in the checkout (18 at the measured
commit). `eval list --json` lists skills with eval cases (`find-blind-spots` has
8); it does **not** list a skill directory that has no eval cases, so keep the
direct source `test` too. Warnings on stderr about bootstrap fixture targets are
non-fatal. If Node is missing, these commands fail clearly; treat verification as
unavailable and do not claim it passed.

## Profile-first first run

From an existing project directory with Node 24+, run the absolute checkout
entry point:

```sh
SRC="${SRC:-$HOME/src/peritia}"
node "$SRC/bin/peritia.mjs" init --project .
node "$SRC/bin/peritia.mjs" doctor --project .
node "$SRC/bin/peritia.mjs" activation plan --project .
```

`init` defaults to the OpenCode host and built-in `core` profile, writes only
`<project>/.peritia/profile.json` (creating `.peritia` when needed), validates
`--host`/`--profile`/`--skill` flags against the existing model and skills index,
and refuses an existing profile without `--force`. It never creates symlinks,
applies/installs or mutates global config. `doctor` is read-only and
profile-scoped: it reports the profile's skills, project host roots, readiness,
shadows/duplicates and recovery while suppressing unrelated global skills, plus
an additive read-only activation status section (journal/receipt/backup,
targets, affected targets, errors and next steps) that never writes or
recovers, and exits 2 with a `peritia init` hint for a missing or malformed
profile. `activation plan` is plan-only; the profile lives in the repository
itself, so it can be committed or removed like any other project file.

## Activate explicitly (authorized apply or manual fallback)

After `activation plan --json`, pass its exact `digest` with `--yes` to apply
project-local managed links. Use a fixed `--created-at` for reproducible
backups/receipts:

```sh
SRC="${SRC:-$HOME/src/peritia}"
DIGEST=$(node "$SRC/bin/peritia.mjs" activation plan --project . --json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).digest))')
node "$SRC/bin/peritia.mjs" activation apply --project . --plan-digest "$DIGEST" --yes --created-at 2026-12-18T00:00:00.000Z --json
node "$SRC/bin/peritia.mjs" activation rollback --project . --created-at 2026-12-18T00:00:01.000Z --json
```

Apply writes only the bounded durable intent journal
`.peritia/activation/journal.json` and preimage backup
`.peritia/activation/backup.json` before any mutation (same-directory temp +
file fsync + atomic rename + parent-directory fsync where supported; fails
closed before mutation if durability cannot be established), holds a
cooperative exclusive lock `.peritia/activation/lock/owner.json` for the
invocation (live/unreadable/malformed/unknown-version lock refuses exit 1 with
zero writes; verified stale lock reclaimed with atomic claim/recheck/restore;
released only for its own token in finally; `plan`/read-only `doctor` do not
take it), revalidates ancestor path chain/exact target immediately before every
mutation/state write/compensation (exclusive no-clobber create-link; fail-closed
parent swap/symlink escape/target appearance/drift/conflict races), writes
managed symlinks inside exact project-local native roots (`.opencode/skills`,
`.github/skills`, `.claude/skills`) and the apply receipt
`.peritia/activation/receipt.json` (schema `1.0.0`); it never writes or edits
`.peritia/profile.json`. It refuses stale/mismatched/blocking/conflict/drifted
plans, lock-busy/held/malformed/unknown/permission locks and incomplete/
interrupted journals (exit 1, no new mutation or automatic retry) with zero
writes, preserves unmanaged/conflict/preserved/unexpected targets and treats
repeat apply and skip/preserve-only plans as no-op. On apply failure it
attempts compensation only on targets still matching the produced state,
observes every transaction target's actual state and reports verified
restoration (only when every touched target matches its expected preimage) or
`recovery-required` with expected vs observed state, affected targets,
deduplicated errors and manual next steps; prior rollback ownership is restored
or preserved in the journal; a failure-receipt write error does not mask the
observed outcome.
Rollback acquires the same cooperative lock, verifies the applied postimage,
revalidates chain/target before each unlink/restore/state write, removes only
links created by that apply, restores only replaced managed preimages and
refuses drift with no removals; it also observes journal/backup/target state to
safely reconcile an interrupted transaction (or reports `recovery-required`
with zero mutations for unexpected/unreadable state) and a repeat
rollback/recovery is an idempotent no-op. On rollback failure it observes every
transaction target against the applied postimage and reports verified
prior-state recovery or `recovery-required`, never claiming unverified
reversion. Process termination/atomic ordering relies on implemented
fsync/rename semantics; power-loss durability is not claimed on unsupported
platforms/filesystems. Cooperative lock/revalidation is POSIX macOS/Linux local
project-filesystem scope with no NFS/cross-user/distributed/global lock or
sandbox/PKI claim and documented same-user race/TOCTOU limits; no new recovery
command exists in this slice. The inspect-first manual runbook and diagrams are
in [`../analysis/profiles/activation-recovery.md`](../analysis/profiles/activation-recovery.md)
and model-free concurrency evidence is in
[`../evals/activation-concurrency.md`](../evals/activation-concurrency.md).

Manual fallback is still explicit per-skill only: choose one skill and choose
the destination for your host. Pick one line (the comments are not commands):

```sh
SRC="${SRC:-$HOME/src/peritia}"
DEST="${DEST:-$HOME/.config/opencode/skills/find-blind-spots}"   # OpenCode (with XDG_CONFIG_HOME: $XDG_CONFIG_HOME/opencode/skills/find-blind-spots)
# Or choose one host destination explicitly:
# DEST="$HOME/.agents/skills/find-blind-spots"                 # GitHub Copilot CLI
# DEST="$HOME/.claude/skills/find-blind-spots"                 # Claude Code
```

Inspect the destination before creating anything. A guard is important because
`ln -s` into an existing directory creates a link *inside* that directory
instead of failing:

```sh
SRC="${SRC:-$HOME/src/peritia}"
DEST="${DEST:-$HOME/.config/opencode/skills/find-blind-spots}"
if [ -e "$DEST" ] || [ -L "$DEST" ]; then
  echo "Exists: $DEST -> $(readlink "$DEST" 2>/dev/null || echo 'not a symlink')"
  echo "Inspect it and stop; do not overwrite an existing directory or unrelated link."
else
  mkdir -p "$(dirname "$DEST")"
  ln -s "$SRC/skills/find-blind-spots" "$DEST"
fi
```

Then verify the link and target:

```sh
SRC="${SRC:-$HOME/src/peritia}"
DEST="${DEST:-$HOME/.config/opencode/skills/find-blind-spots}"
test -L "$DEST" && test "$(readlink "$DEST")" = "$SRC/skills/find-blind-spots" && test -f "$DEST/SKILL.md"
```

Every manual activation is authorized explicitly by this command and the
chosen `DEST`; nothing scans or links all skills and no global config is
rewritten. A manual per-skill symlink stays stable per project or host root and
follows the checkout on `git pull`; remove it with the checked rollback below
instead of overwriting unrelated entries.

## Verify discovery

- **OpenCode:** reload/restart the host if needed. The local API lists registered
  skills at `GET /api/skill` on `opencode serve` (Basic auth with the server
  password printed at startup; first call may warm up), or simply ask it to name
  and use `find-blind-spots`. The API reports the registered list, not per-agent
  model-step permission filtering.
- **GitHub Copilot CLI:** `copilot skill list --json` (model-free; add
  `COPILOT_OFFLINE=true` to avoid network). The activated entry should show name
  `find-blind-spots`, source `personal-agents`, path under
  `~/.agents/skills/find-blind-spots`.
- **Claude Code:** there is no model-free skill-list subcommand in Claude Code
  2.1.339. Its startup debug output reports loaded skill counts/roots (for
  example `Loaded 1 unique skills (... user: 1 ...)`) and does not list names;
  otherwise name the skill explicitly and observe. Use a blocked API probe if
  you want to inspect counts without a model call.

If the skill is not discovered, check `readlink "$DEST"`, the host root above,
and `XDG_CONFIG_HOME` for OpenCode; reload the host. Do not overwrite an
existing directory or link. Missing tools or an unsupported host cannot be
probed by the CLI; record them as unavailable rather than claiming success.

## Choose a first interaction

Skills work when named in a request; no repository layout change is required.

- **Just need one result?** Name a skill on demand: ask for a code review
  (`review-code`), challenge your plan (`find-blind-spots`), audit docs
  (`audit-docs`), audit code quality (`audit-code-quality`), review a built
  interface (`experience-review`) or record a decision (`record-decision`).
- **Starting a project?** Run `/bootstrap` (`bootstrap-project-harness`) to
  set up a right-sized technical harness and docs skeleton. It detects an
  existing stack and preserves what is there; on existing material it stops
  and points you to `/process-inbox`.
- **Have a change to deliver?** Use the proportional loop:
  `/capture "users lose drafts when the tab closes"` -> `/process-inbox` ->
  `/groom` (writes a `ready` spec) -> `/prompt` -> `/implement` ->
  `/review-code` -> optional `/docs-check`. Language-specific judgment is
  available through `python-luminary` and `rust-luminary`; harness upkeep and
  situational read-only views include `/tighten-harness`, `/sync-branch`,
  `/inflight`, `/status` and `/quality-check`.

## First useful interaction

Ask for one repository-grounded micro-decision without writes:

```text
Use the find-blind-spots skill. Change request: "<your ambiguous request>".
Inspect this repository first. Ask me one material micro-decision before
proposing or making any change. Do not write or modify any files.
```

A useful first outcome is: the host discovers and uses `find-blind-spots`,
inspects the existing files, asks one material question with a concise
recommendation and trade-off, and writes nothing. No document, scaffold or
migration is required for a clear reversible edit; see
[adaptive discovery](use-cases/adaptive-discovery.md). Check preservation:

```sh
git status --short   # must stay clean; no product writes
```

## Rollback, uninstall and upgrade

For a transaction applied with `peritia activation apply`, use
`peritia activation rollback --project .` (drift is refused with no removals;
unmanaged entries are untouched). For the manual symlink fallback, uninstall
only the symlink you created, after checking its target:

```sh
SRC="${SRC:-$HOME/src/peritia}"
DEST="${DEST:-$HOME/.config/opencode/skills/find-blind-spots}"
if [ -L "$DEST" ] && [ "$(readlink "$DEST")" = "$SRC/skills/find-blind-spots" ]; then
  rm "$DEST"
else
  echo "Not the Peritia symlink; inspect before removing anything: $DEST"
fi
```

Reload the host if needed and confirm the skill is no longer discovered (or
that the startup count returns to its previous value). Leave other entries in
the host root untouched; remove a root directory only if you created it and it
is empty.

Upgrade the checkout in place; the symlink updates with it:

```sh
SRC="${SRC:-$HOME/src/peritia}"
DEST="${DEST:-$HOME/.config/opencode/skills/find-blind-spots}"
git -C "$SRC" pull --ff-only
node "$SRC/bin/peritia.mjs" skill lint --root "$SRC/skills"
readlink "$DEST"   # still points to $SRC/skills/find-blind-spots
```

Re-run the checklist and discovery check above after upgrading. If you copied a
skill instead of symlinking it, re-copy only after diffing; copied installs do
not update automatically. The measured evidence includes a simulated local
upgrade commit showing the symlink resolving to updated content while discovery
stays intact, and rollback removing it; a live network `git pull` was not run.

## Deterministic CLI

Node 24+ is required. From any directory (using the absolute checkout entry
point and explicit root), run:

```sh
SRC="${SRC:-$HOME/src/peritia}"
node "$SRC/bin/peritia.mjs" --help
node "$SRC/bin/peritia.mjs" eval list --root "$SRC/skills"
node "$SRC/bin/peritia.mjs" skill lint --root "$SRC/skills"
```

These are model-free (Node 24+ is required). Read the [CLI reference](../cli.md)
for path semantics, effects, supported commands and explicit paid model
operations. The local preview release archive builder/verifier, consumer smoke
and draft GitHub Release workflow are separate maintainer tooling (not `peritia`
verbs) documented in [release archive guide](release-archive.md). First-run
`peritia init`, read-only project-focused `peritia doctor`,
read-only capability discovery/doctor, plan-only `peritia activation plan`,
explicit authorized project-local `peritia activation apply`/`rollback`, and the
plan-only profile resolver are available locally. Sync, installer, registry
distribution, npm/tarball packaging, native host adapters and contextual
automatic activation remain planned/not available. Activation apply writes only
managed project-local links and `.peritia/activation` journal/backup/receipt
state after `--plan-digest` + `--yes` (bounded durable journal + preimage backup
before mutation with file+parent fsync/atomic rename where supported; fail
closed before mutation if durability cannot be established); it never mutates
unmanaged/unexpected entries or global/personal roots; failures report observed
verified recovery or `recovery-required`. Apply/rollback hold a cooperative
exclusive project lock `.peritia/activation/lock/owner.json` (live/unreadable/
malformed/unknown-version lock refuses exit 1 with zero writes; verified stale
locks reclaimed via atomic claim/recheck/restore; own token released in
finally; `plan`/read-only `doctor` never take it) and revalidate ancestor
path-chain/target immediately before every mutation/state write/compensation
(no-clobber create-link; fail-closed parent-swap/symlink-escape/target-appears/
drift/compensation-race refusals). Process-termination ordering relies on
implemented fsync/rename semantics, power-loss durability is not claimed on
unsupported platforms/filesystems; lock/revalidation scope is POSIX macOS/Linux
local project filesystems with no NFS/cross-user/distributed/global lock or
sandbox/PKI claim and documented same-user TOCTOU residual limits; no new
recovery command exists (recovery uses existing rollback/doctor).
The profile is project-local and separate from any manual symlink; `peritia
doctor` covers the profile's skills, host roots and relevant global
duplicate/shadow checks (unrelated global skills are suppressed) while
unsupported hosts are reported honestly. The manual priority-host checklist
above remains the explicit fallback for activating one chosen skill.

## Measured evidence and limitations

The bounded, non-interactive scripted-operator sessions and per-host
timings/steps/errors/recovery/preservation/rollback/diagnostics are recorded in
[`../evals/onboarding-adoption.md`](../evals/onboarding-adoption.md). The
activation trial that retained manual symlinks (Skillshare and Vercel Skills
failed must-haves) is [`../evals/activation-trials.md`](../evals/activation-trials.md).
These are onboarding sessions, not paid eval draws; no aggregate speed or
model-behavior superiority claim is made. Claude live sessions were unavailable
in the measured environment (no authentication); its activation, discovery and
rollback were verified model-free. Report your own host versions, timings and
any unavailable step honestly. First-run `peritia init`/`peritia doctor`
evidence, commands and limitations (including no live host sessions, no
tarball/npm install and manual fallback rollback) are recorded in
[`../evals/first-run.md`](../evals/first-run.md). Authorized project-local
activation apply/rollback evidence, exact model-free commands/results and limits
(backup before mutation, schema `1.0.0` receipt, repeat no-op, drift-refusing
rollback, path escape refusal and global non-mutation) are recorded in
[`../evals/activation-apply.md`](../evals/activation-apply.md). The
`SPEC-0179` observed failure-recovery evidence (fault-injection reproduction of
the pre-fix compensation-reporting defect, pure verified vs `recovery-required`
classification, per-target observed state, receipt-write failure handling,
legacy v1 compatibility and explicit limits) is in
[`../evals/activation-recovery.md`](../evals/activation-recovery.md). The
`SPEC-0182` durable journal/recovery protocol evidence (model-free real child
process termination after backup/between mutations/before receipt and during
rollback, observed reconciliation, prior rollback ownership preservation,
doctor read-only activation status, measured overhead and honest fsync/platform
limits) is in
[`../evals/activation-recovery-protocol.md`](../evals/activation-recovery-protocol.md);
the safe inspect-first manual runbook and diagrams are in
[`../analysis/profiles/activation-recovery.md`](../analysis/profiles/activation-recovery.md).
