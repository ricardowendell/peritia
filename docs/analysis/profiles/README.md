# Capability profile model and pure resolver (SPEC-0164)

Status: implemented for V2.16.0 (`SPEC-0164`). This slice defines the declarative
**Capability profile** (glossary term distinct from bootstrap **ProjectProfile**,
**Service category**, installed state and any authority) and a deterministic,
pure resolution/planning model. The resolver itself remains plan-only: no
installer, apply authority, registry, schema engine, trait engine, runtime
dependency or global mutation lives here. Authorized project-local activation
apply/rollback (explicit plan digest + `--yes`, preimage backup, apply receipt,
drift-refusing rollback) is a separate thin effect adapter over this plan,
documented in [`activation.md`](activation.md) (`SPEC-0176`). Read-only
discovery/doctor and the CLI surface were added by `SPEC-0165`.

## Profile format (`.peritia/profile.json`, v1)

JSON only (no YAML parser or dependency). Project-local path:
`.peritia/profile.json`. Unknown fields and wrong types are rejected with
blocking diagnostics; a malformed profile fails closed with no plan.

This repository dogfoods a minimal root `.peritia/profile.json` that extends
`core` and targets the priority hosts OpenCode, GitHub Copilot CLI and Claude;
it is plan-only and no links were applied.

```json
{
  "version": 1,
  "name": "my-project",
  "extends": ["python"],
  "hosts": ["opencode"],
  "enabled": ["find-blind-spots"],
  "disabled": [],
  "manual": [],
  "required": ["implement-from-prompt", { "skill": "review-code", "gate": "review" }],
  "capabilities": ["pipeline"],
  "pins": { "find-blind-spots": "1.0.0" },
  "profiles": {
    "team": { "extends": "core", "enabled": ["find-blind-spots"] }
  }
}
```

| Field | Type | Meaning |
| --- | --- | --- |
| `version` | `1` (required) | Schema version; any other value is a `profile-version` error. |
| `name` | string | Optional document label; appears in `profile.name`. |
| `extends` | string or string[] | Named starting profiles: built-in `core`/`python`/`rust` or local `profiles` names. Unknown names and cycles are blocking diagnostics. |
| `hosts` | string[] | Target hosts; default `["opencode"]`. Supported: `opencode`, `copilot`, `claude`. Known unsupported `codex`/`pi` report `host-unsupported`; anything else `host-unknown`. |
| `enabled` | string[] | Skills selected for visibility and planned installation. |
| `disabled` | string[] | Skills hidden from visibility and not planned. |
| `manual` | string[] | User-managed skills: visibility is manual and the planner never plans a managed operation for them. |
| `required` | (string or `{skill, gate?}`)[] | Mandatory gate/obligation metadata. Required entries are reported and enforced independently of visibility, disable or manual state. |
| `capabilities` | string[] | Capability-group selection expanded through caller-supplied indexed groups; unknown groups report `capability-unknown`. No new registry is created. |
| `pins` | object of string | Optional version/digest pins compared against caller-supplied identity metadata. |
| `profiles` | object of fragments | Local named starting profiles (same fields except `version`/`profiles`); redefining a built-in is `profile-redefinition`. |

Composition is deterministic: list fields (`extends`, `enabled`, `disabled`,
`manual`, `capabilities`, `hosts`) are normalized by trimming, deduplicating and
sorting alphabetically during parsing, so parents are resolved depth-first in
that normalized alphabetical `extends` order, then the root document. All
selection lists union; hosts union and resolve in priority order. Incompatible
pins for the same skill across layers report `pin-conflict`.

### Built-in examples

`src/capabilities/profiles/builtins.ts` exposes minimal, non-mandatory starting
profiles built only from existing indexed skills (`skills.index.json`):

| Profile | Extends | Enabled skills | Required / pins |
| --- | --- | --- | --- |
| `core` | — | `find-blind-spots`, `implement-from-prompt`, `review-code` | none / none |
| `python` | `core` | `python-luminary` | none / none |
| `rust` | `core` | `rust-luminary` | none / none |

No `research`, `data` or `modernization` profile requirements and no trait
engine are defined here.

## Hosts and explicit native project roots

Plan targets are project-local native roots only, in precedence order
OpenCode → GitHub Copilot CLI → Claude:

| Priority | Host | Label | Project root |
| --- | --- | --- | --- |
| 1 | `opencode` | OpenCode | `.opencode/skills` |
| 2 | `copilot` | GitHub Copilot CLI | `.github/skills` |
| 3 | `claude` | Claude | `.claude/skills` |

No `.agents` cross-host symlink coupling, no personal/global roots and no
host-native config mutation are planned by the resolver or written by
activation apply/rollback; only managed links in these exact project-local
native roots are created/replaced/restored/removed after explicit approval
with preimage backup and apply receipt. Codex and Pi are reported as
unsupported/unclaimed rather than silently accepted. Lower-priority host copies
of the same skill are reported in `shadows` as `duplicate` with
`precedenceHost` and `shadowedBy`; observed unmanaged occupants that block a
planned path are reported as `shadow` plus a `target-conflict` diagnostic.

## States and visibility

Five state axes stay distinct:

- `installed`: observed target/root state — a skill directory or non-dangling
  symlink pointing to the skill in at least one selected host root.
- `enabled`: selected for visibility (`visibility: "enabled"`). Manual skills
  have `visibility: "manual"` and `enabled: false`.
- `discoverable`: expected host discovery from the observed/planned target roots
  (per-host detail in `skills[].hosts`); a planned link or existing matching
  target is discoverable, a conflict is not.
- `ready`: required prerequisites are satisfied without blocking conflict —
  indexed skill, source present, dependencies ready, pins verified, supported
  host and no blocking diagnostic, plus an installed or planned install (a
  manual skill is ready only when observed installed).
- `required` (and `enforced`): declared mandatory gate/obligation metadata.
  Required entries appear in `required` with status `satisfied`, `planned`,
  `missing` or `blocked` even when the skill is disabled or manual.

Disabling or marking a skill `manual` changes visibility and planning only. It
never drops or waives a required entry:
`disabled` plus `required` reports `required-disabled` as blocking and keeps the
requirement enforced; `manual` plus `required` reports `required-manual` as a
non-blocking warning and evaluates the requirement from observed state. A
disabled skill already present in a host root is reported with
`disabled-still-discoverable` because the host can still discover it.

## Version pins

Pins compare against caller-supplied existing identity metadata: `version`
and/or `digest` (for example the repository package version and/or a deterministic
skill content digest computed by the entry point over the skill directory).
No per-skill versions are invented.

- Match against either supplied value → `verified`.
- No comparable metadata → `version-unknown` and pin status `unknown`; never a pass.
- Non-matching value → `version-mismatch` and pin status `mismatch`.
- Conflicting pins across layers → `pin-conflict` and pin status `conflict`.

## Conflicts, dependencies and diagnostics

Diagnostics are deterministic and sorted by code, subject and message. Blocking
codes include `profile-version`, `profile-malformed`, `profile-unknown-field`,
`profile-unknown`, `profile-cycle`, `profile-redefinition`, `host-unsupported`,
`host-unknown`, `host-missing`, `capability-unknown`, `skill-unknown`,
`skill-source-missing`, `conflict-enabled-disabled`, `required-disabled`,
`pin-conflict`, `version-unknown`, `version-mismatch`, `dependency-missing`,
`dependency-not-ready`, `dependency-cycle`, `target-conflict` and
`target-unknown`. Warnings (`required-manual`, `disabled-still-discoverable`) do
not make the plan blocking but are always reported.

Skill dependencies come from caller-supplied skill metadata (existing indexed
skills currently declare none). A dependency must exist in the index and be
either selected and ready, or already observed installed; otherwise the skill is
not ready.

## Plan operations, preservation and idempotence

Plan actions are `create-link`, `replace-managed`, `skip`, `preserve` and
`conflict`, ordered by host priority then skill id then target path. Every
operation reports host, skill, target path, source path and reason.

- Missing target → `create-link` (planned only; nothing is written).
- Unmanaged directory with the same skill → `preserve`; installed/discoverable/ready.
- Unmanaged file, mismatched directory or unmanaged symlink → `conflict` plus
  `target-conflict`; never overwritten.
- Unmanaged symlink already pointing to the source → `skip` (preserved).
- Only a target explicitly observed as `managed` may be `replace-managed` when
  dangling or pointing elsewhere.
- Unknown target state → `conflict` plus `target-unknown`; never assumes
  presence or absence.

`applyCapabilityPlan` is a pure in-memory helper used by tests to prove repeat
planning against the planned state introduces no new `create-link` or
`replace-managed` operations and yields a stable digest. It writes nothing; the
entry point never calls it. Operationally, repeat-plan idempotence means a
second plan over the resulting state contains only `skip`/`preserve` entries
and the same `skip`+`preserve` plan is byte-stable across calls.

## Read-only entry point

```sh
node scripts/capability-profile.mjs --project <dir> [--profile <path>] \
  [--skills <dir>] [--skills-index <path>] [--host <list>] [--json]
```

Defaults: profile `<project>/.peritia/profile.json`, project cwd, skills
`<repo>/skills`, index `<repo>/skills.index.json`, host from the profile (default
`opencode`). Output is deterministic JSON or text. Exit codes: `0` resolved
without blocking findings, `1` findings/conflicts, `2` usage/read/JSON parse
error. The entry point only reads files and lists directories; it performs no
writes, apply, shell, model or network call and mutates no global root. It adds
no `bin/peritia` command (`SPEC-0165` owns CLI integration).

## Honest limitations

- The resolver and `capability-profile.mjs` entry point are plan-only:
  `create-link` and `replace-managed` are proposals. Authorized project-local
  **Activation** apply/rollback is available separately through
  `scripts/activation-apply.mjs` / `scripts/activation-rollback.mjs` and
  `peritia activation apply|rollback` with exact plan digest + `--yes`,
  preimage backup (`.peritia/activation/backup.json`), apply receipt
  (`.peritia/activation/receipt.json`), auto-restore on failure and
  drift-refusing rollback; see [`activation.md`](activation.md). Both the
  read-only entry point and apply share one observation/managed-ownership model
  (prior receipt/backup read-only) so `activation plan --json` digests match
  authorized fresh/replace/repeat apply flows. No installer, registry,
  tarball/npm distribution, contextual automatic activation or global root
  mutation is available.
- No host-native adapter or live host invocation; readiness/discovery are
  computed from observed project-root filesystem state, not host APIs.
- Package version is repository-wide identity metadata, not a per-skill
  version; skill content digest is computed by the entry point over the skill
  directory files. Callers may supply either or both.
- Capability selection expands caller-supplied indexed groups (the entry point
  uses `skills.index.json` scopes); it does not parse `docs/capabilities.md` or
  create a second capability registry.
- Parent/global/personal host roots are not observed or suppressed; pre-existing
  or user-global same-name skills may still be discovered by a host.
- Unmanaged symlinks are never marked managed by the read-only entry point, so
  only caller-supplied `managed: true` targets can be planned for
  `replace-managed`. The activation apply adapter derives managed ownership
  only from a matching applied receipt/backup target.
- No trait engine, no `research`/`data`/`modernization` requirements and no
  behavioural/paid evaluation are part of this slice.

Evidence, commands and test results:
[`../../evals/capability-profiles.md`](../../evals/capability-profiles.md).
Apply/rollback protocol and evidence: [`activation.md`](activation.md),
[`../../evals/activation-apply.md`](../../evals/activation-apply.md).
