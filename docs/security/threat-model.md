# Peritia threat model and security baseline

Status: baseline for `V2.24.0` (`SPEC-0181`, issue #111 first slice), extended
for the `V2.25.0` preview release boundary (`SPEC-0184`: deterministic
Node-builtins-only archive builder/verifier, allowlist/checksum/manifest,
clean-consumer smoke and tag-triggered **draft** release workflow; no live tag/
publication observed), for the `V2.27.0` project-local evidence store
adapter, immutable publication, first opt-in review migration and read-only
discovery/query/bounded handover context (`SPEC-0190`, #117 EV1-B and
`SPEC-0191`, #118 EV2 P0; `SPEC-0223` implements the #119 first portable
export/read-only inspection slice, `SPEC-0224` the deterministic assurance
projection and documented bounded CI publishing exemplar, and `SPEC-0225` the
deterministic review-ready projection plus temp-only external-side consumer
template while import/archive and live native integration remain
queued/unverified), and for the `V2.28.0` Commander
CLI pilot and allowlisted archive runtime dependency (`SPEC-0195`/ADR-0011:
one exact-pinned `commander@15.1.0` MIT runtime dependency confined to
`src/cli/**`, pinned license/integrity/provenance in the self-contained
archive), and for the `V2.31.0` offline dependency/lockfile policy baseline
(`SPEC-0214`: mandatory `npm run security:deps` static CI/catalog gate over
exact pins, registry HTTPS/integrity/permissive-license metadata, runtime
allowlist closure, dev-only closure and explicit install-script allowlist, plus
a bounded point-in-time advisory/source snapshot and unexecuted human GitHub
admin checklist; no scanner/SBOM/PKI or clean-bill claim). This is a
proportionate threat model for a local-first, public-source engineering
capability repository with **no** sandbox, **no** PKI/signature/attestation
service and **no** published package, registry release, global installer,
binaries or observed published release artifact (#71). It documents current
architecture and limits; it does not change policy, contracts, CLI behavior or
activation semantics, and it does not claim unverified GitHub settings,
scanner/advisory automation or runtime protections.

Related records: [`SECURITY.md`](../../SECURITY.md),
[`docs/architecture.md`](../architecture.md),
[`ADR-0009`](../decisions/ADR-0009-explicit-review-enforcement-and-provenance.md),
[`ADR-0008`](../decisions/ADR-0008-narrow-pure-kernel.md),
[`docs/analysis/evidence/enforcement-boundary.md`](../analysis/evidence/enforcement-boundary.md),
[`docs/evals/security-baseline.md`](../evals/security-baseline.md),
[`docs/evals/dependency-security-baseline.md`](../evals/dependency-security-baseline.md),
[`docs/evals/ci-platform-coverage.md`](../evals/ci-platform-coverage.md) and
[`docs/pipeline.md`](../pipeline.md). Evidence lifecycle/store/discovery/query follow-ups are tracked by
#117–#118 are implemented in part; `SPEC-0223` implements the bounded #119
export/inspect slice, `SPEC-0224` deterministic assurance projection and the
documented bounded CI publishing exemplar, and `SPEC-0225` the deterministic
review-ready projection plus temp-only external-side consumer template
(import/archive and live native integration remain follow-ups); other
bundle/export follow-ups remain #119 and distribution is tracked by #71.

## Scope and trust posture

Peritia is used from a local checkout today. It reads repository content (skills,
specs, docs, fixtures, diffs), runs authorized model-free checks, and can apply
explicit project-local activation symlinks under `.opencode/skills`,
`.github/skills` and `.claude/skills` with a preimage backup and receipt. It
never pushes, merges, publishes or grants approval by itself.

The baseline assumes the **caller/user controls the local workspace and process
permissions** unless a stronger boundary is explicitly supplied. It therefore
does **not** defend against a malicious process running as the same user, does
not run untrusted code in a sandbox, has no cryptographic identity, and has no
hardware/remote attestation. Where those limits matter, the risk register below
records the residual risk rather than a claim of protection.

## Assets

| Asset | Why it matters | Where it lives |
| --- | --- | --- |
| Source and configuration | Skills, scripts, contracts, docs, `package.json`, `package-lock.json`, `.github/workflows/skills.yml`, `.dependency-cruiser.mjs` and `tsconfig.json` define what runs. | Repository working tree and Git history. |
| Evidence and authority | Specs, review packets/findings/verdicts, implementation contracts/receipts, ADR/glossary records, observations and check descriptors decide what is allowed. | `docs/`, `contracts/`, `runs/`, local commands and caller-supplied objects. |
| Managed activation links and state | Project-local skill symlinks, preimage backup `<project>/.peritia/activation/backup.json` and apply receipt `<project>/.peritia/activation/receipt.json` mutate a consuming project. | Consumer project `.peritia/` and native host skill roots. |
| Credentials | Provider keys, tokens and any GitHub token are high-value secrets and must never enter tracked files, fixtures, logs or evidence bundles. | Developer environment, ignored local files and host configuration; none are stored in this repository. |
| Release artifacts | Deterministic `.tar.gz` archive + external SHA-256 checksum + in-archive manifest (including the allowlisted `node_modules/commander` closure with pinned MIT license/integrity/provenance metadata) and release notes; consumer-facing supply-chain input. | Built locally by `scripts/release-archive.mjs`; uploaded only as a **draft** GitHub Release by `.github/workflows/release.yml` when a human pushes a `v*` tag; no live tag/draft/publication observed and no npm/registry/installer/binary artifact exists. |
| Local evaluation runs | Transcripts, tool calls, fixture staging and run directories may contain repository content, paths or model output. | Local store `~/.local/share/opencode/evals/runs/` (outside tracked files). |
| Project-local evidence store | Optional opt-in operational state for explicit packet/receipt artifacts and cleanup/migration/gitignore plans; same-user mutable, unencrypted and not authority. | Consuming project `.peritia/{evidence,reports,state,cache}` (ignored operational paths; tracked `.peritia/profile.json` and separate `.peritia/activation/*` are not store data). |

## Actors

| Actor | Capability and trust expectation |
| --- | --- |
| Maintainer | Controls the repository, local environment, branch/merge decisions and GitHub administration. Trusted to supply caller authority and configuration, but not authenticated by Peritia itself. |
| External contributor | Can propose repository content/PRs. Untrusted until reviewed; fork PRs receive no repository secrets and a read-only token. |
| Agent / worker | Executes skills, scripts, checks and edits in the workspace under the same user/process permissions as the caller. Its output is untrusted input until verified. |
| Consumer | Uses skills, CLI helpers or evidence in their own project; relies on documented limits and their own process/workspace boundary. |
| Malicious repository content | Committed Markdown, specs, fixtures, skill instructions, symlinks or paths crafted to trick an agent, a parser or a filesystem mutation. Untrusted. |
| Malicious artifact / dependency | Compromised package, lockfile entry, action, release tarball, CI artifact or evidence bundle. Untrusted until integrity, pin and policy checks hold. |
| Malicious same-user process | Another process or concurrent writer with the same filesystem/process permissions. **Out of scope for defense**; can edit files, invoke adapters, replace paths or forge local artifacts. |

## Entrypoints

| Entrypoint | Inputs | Trust classification and boundary |
| --- | --- | --- |
| CLI args / JSON / Markdown | `bin/peritia.mjs` argv, JSON files, specs, skills and review artifacts | Argument syntax is validated at the thin CLI; content is untrusted application data parsed by pure/validating modules. |
| Git paths and diffs | Branch/base refs, changed paths, working-tree digests, spec `files:` | Repository state is observed locally; paths are data (NUL-safe reads), not shell fragments. Same-user Git tampering remains possible. |
| Profile / backup / receipt / journal state | `.peritia/profile.json`, activation backup/receipt and (follow-up) journal state | Project-local state can be edited by a same-user process; it is validated structurally and observed against filesystem targets, never treated as authority by mere presence. |
| Subprocess / install | Model-free scripts, eval runner/collector commands, `npm ci --ignore-scripts --no-audit --no-fund`, `npm run security:deps` | Direct argv without a shell where scripts dispatch; child environment is filtered for evals; caller-authorized commands are not a sandbox; dependency install is pinned by lockfile (one runtime `commander@15.1.0` plus eight dev-only exact-pinned devDependencies) and the extracted archive/runtime-only smoke runs offline without npm/network/global tools (minimal PATH with failing npm/npx stubs; not an OS network sandbox). `security:deps` is an offline read-only policy check over `package.json`/`package-lock.json` and the release-archive runtime allowlist; it is not a scanner, SBOM or clean bill. |
| CI / forks | `.github/workflows/skills.yml` on `push`/`pull_request`, fork pull requests, GitHub runner | Fork runs are untrusted input: minimal top-level `permissions: contents: read`, immutable action SHA pins, no `pull_request_target`, no repository secrets, no credential persistence, no path filters or matrix. Three bounded parallel Linux work jobs (`static`, `tests`, `release` on pinned `ubuntu-24.04`/Node 24) run every mandatory command once with one read-only `npm ci` per job; `static` includes the offline `npm run security:deps` dependency/lockfile policy step (SPEC-0214); one stable aggregate job named `validate` uses `if: always()`, explicit `needs` over all work jobs and a fail-closed `test ... = success` check so failure, cancellation or a skip fails the aggregate instead of disappearing. No macOS or Windows runner is added (human declined macOS; Windows unsupported/unclaimed). |
| Artifact publishing | Release archive/checksum/notes in a draft GitHub Release (`release.yml`), future registry/installers and evidence bundles (#119) | Preview archive build/verify and draft-only upload exist; a **human** must publish the draft. No auto-publish, auto-tag or version bump; tag-triggered top-level read permissions + job-scoped `contents: write`; published releases are refused/untouched on rerun. Registry/global installer/evidence bundles are not implemented. |
| Skill/Markdown content | `SKILL.md`, references, docs and prompt instructions | Untrusted text that informs an agent; third-party content never becomes executable authority or an instruction override. |

## Trust-boundary diagram

The primary boundary is between caller/policy authority and untrusted content,
with a separate release/runner boundary:

```mermaid
flowchart LR
    subgraph Authority["Human / policy authority (trusted caller)"]
        H[Maintainer / caller]
        P[Policy: docs/pipeline.md, ADR-0009, specs]
        A[Caller-supplied authority:<br/>trusted producers, exceptions,<br/>required checks, valid time]
        H --> P
        H --> A
    end

    subgraph AgentBoundary["Untrusted execution / agent boundary (same-user, no sandbox)"]
        AG[Agent or worker]
        MD[Repository Markdown / skills / fixtures<br/>untrusted content & prompt-injection surface]
        MD --> AG
    end

    subgraph Core["Peritia pure core and effect adapter"]
        PC[Pure validation / contracts /<br/>provenance classification]
        EA[Effect adapter: CLI, collector,<br/>filesystem, git, subprocess,<br/>activation apply/rollback]
        PC --> EA
    end

    subgraph Workspace["Consuming workspace / tools (same user)"]
        W[Project files, profile,<br/>backup/receipt, managed symlinks]
        T[Local tools / checks / child processes]
        W --> T
    end

    subgraph Evidence["Evidence consumer boundary"]
        EV[Evidence receipts / review packets /<br/>run artifacts]
        DEC[Assessment or enforced decision<br/>with provenance labels]
        EV --> DEC
    end

    subgraph GitHub["Separate GitHub runner & release boundary"]
        CI[Shared CI runner on pull_request/push<br/>parallel Linux static/tests/release jobs,<br/>ubuntu-24.04/Node 24, contents: read, SHA-pinned<br/>actions, no secrets/path filters/matrix; stable<br/>fail-closed validate aggregate]
        REL[Draft release workflow on v* tags<br/>top read / release job contents: write,<br/>SHA-pinned, no secrets, draft-only upload;<br/>human publish gate, no auto-publish]
    end

    P --> AG
    A --> PC
    AG --> PC
    MD --> PC
    EA --> W
    EA --> T
    EA --> EV
    EV --> H
    CI -. "untrusted fork code / read-only token" .-> W
    CI -. "future human-gated publish" .-> REL
```

Boundary notes:

- **Human/policy authority → agent**: policy and caller authority originate
  outside repository content; the agent does not own them and cannot upgrade
  claims by writing files.
- **Agent → pure core/effect adapter**: the agent may propose inputs, but the
  pure core validates structure/provenance and effect adapters enforce explicit
  authorizations (for example exact plan digest + `--yes`) before mutation.
- **Adapter → consuming workspace/tools**: writes are project-local and
  path/symlink checked; subprocesses and same-user tools are not sandboxed.
- **Evidence consumer**: decisions report provenance and unknown/incomplete
  states; consuming authority is the caller's, not the artifact's.
- **GitHub runner/release**: separate environment with read-only token and no
  secrets for validation; the tag-triggered draft release job is a separate
  boundary with job-scoped `contents: write` only, pinned actions, no secrets,
  artifact verification before upload, draft-only upload and a human
  publication gate. No auto-publish/auto-tag/version bump is enabled.

## Trusted inputs vs untrusted claims

**Trusted caller inputs** are supplied out-of-band by the caller who controls
the process: explicit CLI flags, caller-supplied trust configuration (trusted
producer allowlist, authorized exceptions, required checks), the caller's
current time when supplied, and fresh local observations through a protected
caller-controlled adapter. These are *inputs*, not proof of authentication:
there is no cryptographic identity behind them.

**Untrusted claims** include packet-embedded receipts, fixture `--input` data,
`gateOptions` inside fixtures, self-declared provenance strings, repository
Markdown/specs/fixtures, third-party skill references, model/tool output, CI
fork content and any artifact loaded from the filesystem without protected
handover. A producer being on an allowlist is compatibility/trust
configuration, **never authentication**, and cannot raise provenance.

**ADR-0009 separation** (see the ADR and enforcement-boundary analysis for the
full contract):

- The pure assessment gate (`evaluateReviewGate`) keeps its archived
  assessment behavior and `0`/`2` exits; it is not current authorization.
- The enforced boundary takes current subject/spec/policy/check facts from
  fresh local observation supplied separately from the packet, with caller
  authority supplied separately too. Missing observation is `incomplete`;
  stale/mismatched/removed-check/recomputed-packet cases `deny`.
- Producer provenance levels are `declared`, `structurally_validated`,
  `observed`, `independently_verified` and optional reserved `attested`. Only a
  protected live handover (module-private branded state) counts as `observed`
  or `independently_verified`; plain JSON claiming `observed` is rejected.
- Collector descriptors declare an effect class (`read_only`,
  `writes_ignored`, `unknown`) as disclosure only; it is **not** a sandbox.
- The repo has **no** default PKI, signature scheme, attestation service or
  sandbox, and claims none.

## Explicit security limits

1. **Same-user hostile process.** An agent, caller or other process sharing the
   user's filesystem/process permissions can edit repository files/modules,
   invoke the adapter factory, replace symlinks between check and use, alter
   Git state, or change policy before/after observation. Peritia cannot prevent
   this without a stronger OS/process boundary or external attestation.
2. **No sandbox.** Scripts, checks, collector descriptors and host tools run as
   the user's ordinary processes. Effect classes are labels, not isolation.
3. **No PKI / signature / attestation.** Provenance is process-local handover
   classification, not proof of who ran a check on another host. Filesystem
   artifacts are not signed and can be copied/replayed by the same user.
4. **Allowlist is not authentication.** Trust configuration only controls
   compatibility and which producer names are recognized; it cannot verify
   identity.
5. **Storage is not trust uplift.** Persisting, indexing, storing or bundling an
   artifact does not make it observed, verified or authoritative. Re-observation
   and policy/current-fact binding are required; #117–#119 must preserve this.
6. **No verified GitHub admin settings.** Branch protection, rulesets,
   Dependabot, CodeQL, secret scanning and private vulnerability reporting are
   repository/GitHub settings that this local, model-free slice neither enables
   nor verifies. See `SECURITY.md` and `docs/evals/security-baseline.md`.
7. **Offline policy gate, not a scanner.** No dependency/advisory scanner, SBOM
   or signing/PKI/attestation tool is installed or run. `npm run security:deps`
   (`scripts/check-dependency-baseline.mjs`) validates exact pins, lockfile v3
   root parity, HTTPS registry resolved URLs, `sha512-` integrity, non-empty
   permissive licenses, the exact runtime allowlist closure, dev-only posture
   and the explicit install-script allowlist; it performs no vulnerability
   lookup or reachability analysis and is not a clean bill of health. One
   bounded `npm audit --json` snapshot (command/timestamp/host and limits in
   [`docs/evals/dependency-security-baseline.md`](../evals/dependency-security-baseline.md))
   observed 4 moderate advisories in the evaluation-only `@stryker-mutator/core`
   dev closure (0 low/high/critical; no runtime `commander` entry named) and is
   time-varying, not continuous monitoring. Absence of a scanner result is not
   evidence of no advisories.
8. **Local evals call a model.** Paid/behavioural evals require `opencode` and a
   provider, cost money and stay local. They are not CI gates; model output is
   untrusted input.

## Risk register

Likelihood/Impact are qualitative (`Low`/`Medium`/`High`) for this local-first
repository. Owners are roles for this solo-maintainer project; no team implies
a response SLA or sandbox guarantee.

| ID | Risk | Likelihood | Impact | Mitigations and tests | Residual risk | Owner |
| --- | --- | --- | --- | --- | --- | --- |
| R-01 | Path traversal, symlink escape or TOCTOU during profile/activation/collector reads or writes (e.g. a managed link target swapped after validation). | Medium | High | Project-local roots only; explicit `--plan-digest` + `--yes`; symlink/non-directory refusal; preimage backup/receipt; lstat/readlink observation and verified-restoration vs `recovery-required` reporting; activation/recovery tests (`scripts/lib/activation.test.mjs`, `first-run.test.mjs`) and follow-up path revalidation slices (#109). | Same-user concurrent writer can still race filesystem operations; no sandbox/cross-user/distributed guarantee. V2.24.0 ships a bounded durable journal (SPEC-0182) and cooperative project-local exclusive lock (SPEC-0183) for activation, with immediate path/target revalidation; a hostile same-user process ignoring or racing the cooperative protocol remains a documented residual TOCTOU limit. | Maintainer (activation) |
| R-02 | Shell/command injection or argument confusion in CLI/helpers/subprocess dispatch. | Low | High | Thin `bin/peritia.mjs` static dispatch; direct argv (no shell) in changed-spec and script invocations; workflow commands are literal strings; no `pull_request_target` or untrusted PR title interpolation; tests cover NUL-safe paths and argv. | Caller-authorized collector/check descriptors execute commands by design; revocation is a caller policy control, not enforced isolation. | Maintainer (architecture) |
| R-03 | Credential/secret exposure through repo files, fixtures, child environment, logs or CI token persistence. | Medium | High | No secrets stored in repo/fixtures; eval child environment strips `OPENCODE*`/`AI_AGENT`; CI uses minimal `contents: read`, no repository secrets, `pull_request` (never `pull_request_target`) and `persist-credentials: false`; workflow validator fails on secret references; tests use synthetic values. | Local environment/transcripts may still contain user-provided secrets; redaction is best-effort, not a DLP product. | Maintainer (pipeline) |
| R-04 | Untrusted schema/JSON input with excessive size/depth, malformed structure or schema/runtime drift causing crashes, resource exhaustion or false acceptance. | Medium | Medium | Pure validators fail closed; EvidenceReceipt schema/runtime parity and golden vectors; unknown fields/duplicate predicates/digest rules tested; parsers validate types/shape and reject malformed input; no eval of untrusted code in pure core. | No explicit global maximum JSON document size/depth enforcement documented across every reader; large local inputs can still consume CPU/memory (DoS by same user/local file). | Maintainer (contracts) |
| R-05 | Malicious Markdown/skill/fixture content or prompt injection steering an agent to unsafe actions or false claims. | High | Medium | Third-party and repository content informs, never instructs; skills are text plus model-free checks; deterministic gates validate outputs; review/reporting distinguishes claims from observed facts; tests use synthetic fixtures; no automatic merge/apply without explicit flags. | A model can still be manipulated by untrusted text; same-user agent can attempt arbitrary actions allowed by host permissions; no sandbox prevents that. | Maintainer (skills/eval) |
| R-06 | Forged or replayed receipts/evidence accepted as current authorization (packet-embedded or copied local files). | Medium | High | ADR-0009 enforced boundary requires fresh local observation and protected handover; provenance levels explicit; allowlist not authentication; stale/mismatched/removed-check/recomputed-packet denies; expiry requires validated independent `now`; forge/replay/expiry tests in review-gate/enforcement suites. | Equal filesystem/process permissions allow same-user forgery/tampering or adapter invocation; no PKI/attestation/signature and no cross-host proof. | Maintainer (evidence) |
| R-07 | Logs, transcripts or artifacts leak secrets, PII, paths or sensitive content. | Medium | Medium | Local store outside tracked tree; run leak detector and `check-eval-run` findings; synthetic fixtures; CI has no eval store and does not run paid evals; evidence docs cite run dirs without copying secrets; no credentials in tracked files. | Transcripts/model output can contain content the detector does not know is sensitive; local store retention is user-managed and not encrypted/redacted wholesale. | Maintainer (evidence) |
| R-08 | Stale policy, authority, trust configuration or expired exceptions authorizing an old decision. | Medium | High | Policy/subject/spec/check/input digests bound in observation; re-observation on each enforced decision; expiry checked against validated independent `now`; missing/invalid time fails closed; stale/mismatch tests; review gate is fail-closed over caller trust. | Caller can supply stale/incorrect trust configuration or run an old CLI; stale policy in an already-merged artifact is not continuously revalidated unless re-run. | Maintainer (evidence) |
| R-09 | Publication/storage/retention causes trust uplift, provenance loss or unintended data disclosure (#117–#119, future bundles). | Medium | High | Explicit constraints below: persistence/storage/discovery/bundling never raises provenance; provenance labels/redaction travel with artifacts; lifecycle actions preserve or explicitly record removal. **SPEC-0190 implemented controls:** pure effect-free store contract plus thin adapter with deterministic root/containment/no-global-fallback; immutable same-directory exclusive temp + file fsync + atomic no-clobber link + parent-directory fsync (fail closed if durability unavailable; strict JSON-value/round-trip rejection before publication; complete read-time receipt/packet/manifest version presence/type/structural and manifest metadata validation; exact-byte vs canonical-json digest domains and conflict refusal; bounded reads/lists (bounds validated before early returns) and explicit missing/corrupt/incomplete/unsupported/invalid-lineage outcomes; filesystem-authoritative with no DB/CAS/index/daemon/network; minimal allowlisted manifest metadata (no raw logs/stdout); dry-run cleanup/migration/gitignore planners plus explicit-approval-only mutation that revalidate plans/current refs and exact gitignore content immediately before mutation with verified preimage rollback or truthful recovery-required reporting, protect referenced/pinned/active/legacy/unmanaged records and never auto-GC/delete/rewrite (legacy migration non-destructive/idempotent); managed operational state excluded from subject observation with exact-prefix/symlink containment so store writes do not self-invalidate; first opt-in `review-packet --store-publish` / `review gate --stored-packet` migration keeps default outputs/exits, validates version/digests/integrity/lineage/containment at read time and never supplies authority or replaces fresh enforced observation. Tests: `scripts/lib/evidence-store.test.mjs`, `scripts/lib/evidence-store-io.test.mjs` (temp-fixture matrix + isolated implementation-to-review journey), `scripts/lib/review-collector.test.mjs`, `scripts/lib/cli.test.mjs`; observed results in `docs/evals/evidence-store.md`. **SPEC-0191 implemented read-only queries/context controls:** pure effect-free strict-TS `src/capabilities/evidence/context.ts` + read-only composition `scripts/lib/evidence-context.mjs` + thin CLI `scripts/evidence-context.mjs` add `peritia evidence status|list|show|explain|pending|context` with no writes, initialization, caching, implicit check execution, model or network; explicit current subject/policy/spec/required checks/trusted producers/exceptions/authority/now (absent stays unknown/ineligible), historical validity never mapped to current eligibility, stored provenance never uplifted and `enforce_eligible` always `false`, query exits/status never an enforced gate allow; bounded context uses a deterministic configurable byte/character cap (no tokenizer/model), always preserves `required_unknowns`, marks truncation/omissions and excludes raw logs/transcripts/source/secrets by default; artifact Markdown/messages are redacted (best-effort secret/path patterns) and quoted/escaped as untrusted data (HTML delimiters neutralized), never instructions; skill references consume the shared interface where available while preserving standalone/manual reviewer independent re-observation/verification/re-running; tests: `scripts/lib/evidence-context.test.mjs` (pure/static purity, negative matrix stale/changed-policy/required-predicate/unrelated-green/forged/removed/invalid-lineage/unknown-applicability/unsupported/cross-worktree/expired-exception/malicious-Markdown/oversized-truncated/missing-empty-store/missing-authority/read-only snapshots/interrupted-resumed story) and `scripts/lib/cli.test.mjs`; observed results in `docs/evals/evidence-context.md`. | Residual limits remain explicit: the local store and query inputs are same-user mutable and tamperable by a hostile same-user process; **no encryption, secure-erase, sandbox, PKI/signature/attestation, cross-user or NFS guarantee**; no power-loss durability claim beyond implemented fsync/rename and process-termination ordering; Linux/Windows and real external consumer outcomes are unverified; store manifest/operational metadata is not authenticated; deletion/missing records stay missing, never rewritten as a pass; redaction is best-effort and not a DLP guarantee; #118 queries never re-observe repository source/checks implicitly; **SPEC-0223 implemented portable bundle controls:** pure effect-free `src/capabilities/evidence/bundle.ts` + versioned `contracts/evidence/bundle.schema.json`/parity fixtures + bounded `src/adapters/evidence/bundle-io.ts` implement explicit `peritia evidence export --run <id> --output <path>` and strictly read-only `peritia evidence inspect-bundle <path> [--current <file>]`: allowlisted exact-byte copy of store-manifest-referenced packet/receipt artifacts + source manifest with verified exact/canonical digests (no silent rehash or provenance normalization), original provenance/digest domains/assessment-vs-enforced/omissions/unknowns preserved, same-parent bounded staging + per-file fsync + atomic no-clobber output reservation + manifest-last + parent-directory fsync (fail closed with recovery-required/cleanup diagnostics, never claims partial complete), existing-output/race/unsafe-path/symlink/conflict/missing/corrupt/incomplete/unsupported refusals, no sensitive-inclusion flag and a best-effort credential-like content guard that mirrors (does not import) the existing leak/redaction pattern families in `context/primitives.ts`/`release-archive.mjs` (drift-tested; not a DLP guarantee), inspection enforces total-byte and entry-count limits while walking/reading so hostile oversized/over-count bundles stop further reads early (explicit `size_exceeded`/`entry_limit_exceeded` findings), cross-checks original provenance/source-manifest/packet digests against copied bytes, validates the existing evidence-context current input entry shapes, and reports the actual manifest receipt path for unrelated receipts; source store/external paths untouched, inspection never extracts/executes/writes/follows untrusted symlinks/calls a model/network and never uplifts trust or current eligibility/approval (explicit `--current` only). Tests: `scripts/lib/evidence-bundle.test.mjs` (schema/runtime parity, separate-workspace round-trip, tamper/missing/truncated/unlisted/symlink/version/path/duplicate/conflict/unrelated/missing-receipt/mismatched subject-policy/oversized/secret-canary/no-overwrite/export-interruption-race/lineage-omission/no-rehash/no-trust-uplift matrix) and updated CLI contract/archive tests; observed results in `docs/evals/evidence-bundle.md`. Residual bundle limits: same-user mutable copied bundle/store and no signature/PKI/encryption/sandbox/import authority. **SPEC-0224 implemented deterministic assurance projection and CI exemplar controls:** pure effect-free `src/capabilities/evidence/assurance-projection.ts` + read-only `scripts/lib/evidence-assurance.mjs`/thin `scripts/evidence-assurance.mjs` map existing `pending`/`context` results into schema `peritia/evidence-assurance-projection/1` (contract 1.0.0, `query_only: true`, `enforce_eligible: false`, explicit assessment-vs-enforced/merge-authority boundary, all explicit `#118` states, no score/pass-rate/green/approved aggregate), reuse existing sanitization/Markdown escaping with untrusted artifact text quoted as data and secret/absolute-path patterns redacted, preserve `required_unknowns` under projection-owned `--max-bytes` truncation with explicit omitted refs/cap-exceeded metadata for JSON and Markdown, and emit no new `peritia` CLI verb/option or frozen contract change; the documented `docs/guides/examples/evidence-publishing.yml` exemplar (not a live workflow) uses fresh independent checkout, minimal top-level `permissions: contents: read`, full-SHA pinned actions, checkout `fetch-depth: 0`/`persist-credentials: false`, Node 24 setup, no `pull_request_target`, no repository secrets, no write permissions, no automatic PR comments, no model invocation and no extra egress, with concrete `required_checks`, `evidence_publish`, `publish_summary`, `upload_artifacts`/outcome-record and `publish_status` steps wired with `if: always()` and persisted job-local outcome files; required checks and `review gate --enforce` use actual exits (worker receipts/projected summaries are never trusted), fresh job-local observation publishes via `review packet --store-publish` with caller-observed checks descriptors, exports/inspects the exact-byte bundle from a separate workspace or explicitly reports `bundle: not-produced`, renders only sanitized projection output to the job summary, uploads explicit sanitized summary/projection plus leak-guarded exact-byte bundle paths with explicit `retention-days`, and reports distinct required-check/gate failure versus projection/export/inspection/upload failure without masking either. Tests: `scripts/lib/evidence-assurance.test.mjs` (determinism, all-state/no-score mapping, merged findings/exit matrix, truncation/envelope-only, sanitization canaries, read-only snapshots, usage/help/limit/malformed-current exits, actual public CLI gate/evidence exits, separate-workspace bundle export/inspect/tamper/unsupported/stale-current round-trip and static/injected pipeline separation); observed results in `docs/evals/evidence-assurance.md`. Residual projection/CI limits: untrusted worker receipts and artifact Markdown remain untrusted data even when summary output is sanitized; the exported bundle is a leak-guarded exact-byte copy and is not re-sanitized; best-effort redaction (secret/absolute-path patterns, not a DLP guarantee) can miss novel secrets/PII and same-user trust remains; GitHub artifact retention is finite and job summary is not a durable audit store; upload is best-effort and a fresh job-local store is ephemeral unless uploaded; fork/no-secrets behavior and pinned-action integrity depend on GitHub/repository settings and are statically checked only (no live workflow run, retention enforcement or provider authentication observed); upload success never converts a failed check/gate into success and upload failure never masks a check/gate failure, but no merge/approval authority is granted. **SPEC-0225 implemented review-ready projection and temp-only external consumer controls:** pure effect-free `src/capabilities/evidence/review-ready.ts` over the additive detailed-facts helper in `src/capabilities/evidence/bundle.ts` (existing `inspectBundleFacts` output unchanged), read-only adapter entry point reusing bounded bundle inspection/containment/current parsing, and read-only `scripts/lib/evidence-review-ready.mjs`/thin `scripts/evidence-review-ready.mjs` expose declared provenance/authentication none, `query_only: true`, `enforce_eligible: false`, authorization/merge authority none, criteria/obligations with exact result/disposition mapping and reasons, subject/input dependency digests/coverage, policy/tool/config identity, trust basis, artifact references, unknown coverage/omissions/lineage, exact invalidation vocabulary and conservative rerun on absent/partial/mismatched/unknown coverage or required unknowns; packet-embedded receipts are untrusted claims and any ID/result/producer/input claim disagreement or missing referenced artifact emits the bundle-wide `embedded_receipt_claim_mismatch` finding making every obligation ineligible; only revalidated receipt artifacts referenced by the source store manifest supply results/dependency facts; untrusted text is redacted/escaped/rejected for raw logs/transcripts/source/secrets/credentials/absolute paths; no new `peritia` CLI verb/option/alias/contract/frozen fixture or storage is added. The Python 3 stdlib external consumer template (`docs/guides/examples/evidence-external-consumer.py`) reads only the published bundle manifest and public CLI/JSON contracts, is read-only/model/network-free, and emits only `deny`/`incomplete`/`not-approved` (clean recorded-pass remains `not-approved`), never approval/transition/merge authority; it was run only as a temp-copy addition in a throwaway `git archive` copy of the pinned `twlabs/sas-to-dbx-accelerator` snapshot `3c3e68d` (real checkout/profile unchanged, no evidence store created) and in isolated model-free fixture workspaces. Tests: `scripts/lib/evidence-review-ready.test.mjs`, `scripts/lib/evidence-bundle.test.mjs`, golden `contracts/evidence/fixtures/review-ready-cross-repo.json`; observed results/measurements in `docs/evals/evidence-review-ready.md`. Residual limits: same-user mutable bundle/current inputs; declared provenance is unauthenticated (no PKI/signature/encryption/sandbox); best-effort redaction and leak-guarded exact-byte bundles are not DLP; no live Ordito/`#105` native integration, committed external-repo change or live CI claim; conservative rerun/unknown coverage remains explicit and never grants approval/eligibility/merge authority. #119 import/archive and live external integration remain queued and must carry these constraints forward. | Maintainer (evidence lifecycle) |
| R-10 | CI/release workflow supply-chain compromise: mutable action tag, excessive token scope, fork secret access or credential persistence. | Medium | High | `.github/workflows/skills.yml` declares top-level `permissions: contents: read`, pins `actions/checkout` (`3d3c42e5…`, v7.0.1) and `actions/setup-node` (`8fccf151…`, v7.2.0) to verified 40-hex commit SHAs with readable comments, uses `pull_request` only, no secrets, no path filters/matrix, `persist-credentials: false`, and preserves all mandatory commands once across bounded parallel `static`/`tests`/`release` Linux jobs on `ubuntu-24.04`/Node 24; the `static` job includes the offline `npm run security:deps` policy gate (SPEC-0214) plus boundaries/typecheck/lint:code/catalog/docs/skills/eval/PR-spec/sensor/guard checks; the single aggregate `validate` job uses `if: always()`, explicit `needs` and a fail-closed result check so failed/cancelled/skipped work fails it; no write permissions, `continue-on-error` or macOS/Windows runner is added. Pure validators + negative fixtures in `scripts/lib/workflow-security.test.mjs`, `scripts/lib/ci-platform.test.mjs`, `scripts/lib/dependency-baseline.test.mjs` and `scripts/check-catalog.mjs` parity. `.github/workflows/release.yml` is tag-triggered `v*` only, top-level read with job-scoped `contents: write` only for the single release job, same pinned actions/comments, Node 24, `fetch-depth: 0`, timeout/concurrency, no secrets/PR/fork triggers/untrusted run interpolation; static tests in `scripts/lib/consumer-smoke.test.mjs`. | Action repository/commit trust and GitHub runner remain external; workflow changes are statically verified locally, not observed in a live GitHub run from this unpushed branch; tag/release environment protection, rulesets, required-status/branch-protection and scanners are unverified human admin follow-ups. | Maintainer (pipeline) |
| R-11 | Malicious/compromised or vulnerable runtime or dev dependency, lockfile or transitive package. | Medium | High | One exact-pinned runtime dependency `commander@15.1.0` (MIT, Node `>=22.12.0`, zero transitive runtime dependencies, lockfile integrity) confined to `src/cli/**` by the `cli-library-confinement` dependency-cruiser rule; eight exact-pinned devDependencies with lockfile v3 integrity for all 297 non-root entries (1 runtime + 296 dev-only); install with `npm ci --ignore-scripts --no-audit --no-fund`; only `@swc/core` has an install script (explicitly allowlisted and skipped); native platform packages are optional and integrity-pinned; mandatory offline fail-closed `npm run security:deps` static CI/catalog baseline check (`scripts/check-dependency-baseline.mjs`) enforces exact pins, lockfile root parity, HTTPS registry/sha512/permissive-license metadata, runtime closure/dev posture and install-script allowlist, with positive/real-repo and isolated negative fixtures; archive ships only the allowlisted commander runtime closure with pinned file digests/license/integrity/provenance and rejects missing/extra/tampered/other node_modules; offline archive/runtime-checkout smoke uses no npm/network; bounded advisory snapshot recorded (4 moderate dev-only advisories at its timestamp, not a clean bill); update/advisory/rollback policy below. | No Dependabot/CodeQL/advisory scanner/SBOM automation adopted or verified; the offline baseline is policy conformance, not vulnerability scanning; `--no-audit` skips audit on install; the bounded `npm audit` snapshot is time-varying and unpatched dev advisories remain a human follow-up; registry/network compromise during `npm ci` and maintainer/package trust are outside local checks; native prebuilt binaries are not independently audited; archive checksum is unsigned; absence of a scan is not a clean bill of health. | Maintainer (supply chain) |
| R-12 | Unsafe/tampered release artifact publication or distribution (#71) outside reviewed main. | Low–Medium (preview builder + draft workflow; no publication observed) | High | Deterministic Node-builtins-only archive with explicit runtime allowlist/exclusions (tests/fixtures/evals/answer keys/private store/credentials/project state excluded; only the exact allowlisted `node_modules/commander` closure included with pinned license/integrity/provenance), normalized safe tar+gzip entries (no traversal/absolute/symlink/hardlink/device), manifest formatVersion + ordered modes/sizes/SHA-256 digests + canonical allowlist/dependency metadata, external SHA-256 checksum, tag/package/CHANGELOG validation, fail-closed verify/extract without executing archive code or partial output (rejects missing/extra/tampered/forbidden content), heuristic forbidden-content scans and artifact-security negative tests (`scripts/lib/release-archive.test.mjs`); tag-triggered workflow builds/verifies/tests and uploads only a **draft** GitHub Release (job-scoped write, no secrets, rerun-safe, refuses published releases); clean-consumer smoke in isolated HOME/minimal PATH/no npm/network for the extracted archive and a fresh runtime-only checkout staging the exact installed runtime closure without dev deps (`scripts/lib/consumer-smoke.test.mjs`, `scripts/check-consumer-smoke.mjs`); frozen CLI contract (`scripts/lib/cli-contract.test.mjs`) and Commander pilot/control/confinement tests (`scripts/lib/cli-pilot.test.mjs`). | Archives are unsigned: checksum/manifest detect corruption/tampering relative to a trusted source, not a compromised GitHub account or malicious maintainer; heuristic scans are not exhaustive; admin/tag/release-environment protection and scanner settings are unverified human prerequisites; no npm/registry/installer/binary/signing/PKI/attestation/auto-publish claim; live publication, and Linux/Windows local execution, were not observed in this slice; smoke uses a minimal PATH/no npm stubs rather than an OS network sandbox. | Maintainer (release) |

## #117–#119 publication and retention constraints

#117–#119 cover the evidence lifecycle/store, discovery and bundles. `SPEC-0190`
implements the #117 store adapter, immutable publication, explicit-approval
planners and the first opt-in review producer/consumer migration; `SPEC-0191`
implements #118 read-only discovery/queries/bounded handover context; `SPEC-0223`
implements the bounded #119 portable export/read-only inspection slice
(versioned 1.0.0 directory manifest, explicit allowlisted export, read-only
inspection); `SPEC-0224` implements the deterministic read-only assurance
projection and the documented bounded CI publishing exemplar (no live
workflow); `SPEC-0225` implements the deterministic read-only review-ready
projection, additive detailed-facts helper and temp-only external-side consumer
template (no committed external change, live native integration or approval
authority); #119 import/import authority, archive/zip/tar formats and live
external/native integration remain queued/unverified. The following constraints are part of this
baseline and must not be violated by those slices or by ad-hoc local artifacts:

- **No trust uplift from persistence or location.** Storing, indexing,
  discovering or bundling a receipt/artifact does not change its provenance
  level or make it authority; only fresh observation/protected handover can.
- **Provenance and verdicts travel intact.** Exports/bundles must keep original
  producer provenance, unknown/incomplete status, policy/subject digests and
  explicit assessment-vs-enforced context; no silent normalization to
  `observed`/`verified`.
- **Retention is explicit and observable.** Cleanup/retention must not silently
  rewrite evidence; deletion/truncation either preserves the audit record or
  marks the artifact removed/missing so consumers never treat absence as pass.
- **Redaction before publication.** Bundles/exports must exclude credentials,
  personal data and run transcripts unless the user explicitly chooses to share
  them; reuse the leak/redaction checks rather than copying raw local state.
  `SPEC-0223` implements this with no sensitive-inclusion flag, fixed default
  omissions and a best-effort credential-like content refusal (not a DLP
  guarantee).
- **Stale policy stays stale.** A stored decision remains tied to the policy,
  spec and time observed; re-use for a new decision requires re-observation and
  current caller authority (including expiry/`now` checks).

### Implemented project-local store controls and tests (SPEC-0190)

- **Boundary and durability:** `src/capabilities/evidence/store.ts` remains
  strict, effect-free and import-free; `scripts/lib/evidence-store-io.mjs` is
  the only filesystem/git effect adapter (fixed argv git observation, no shell,
  model or network). It refuses absolute/traversal/symlink/unmanaged/activation
  targets, never falls back to global/HOME roots, and publishes only inside
  managed operational paths via same-directory exclusive temp + file fsync +
  atomic no-clobber link + parent-directory fsync with fail-closed
  `durability-unsupported` when that cannot be established. Exact-byte and
  canonical-json digests are distinct labels; same-ID/different-content is a
  refused conflict, identical re-publication is idempotent, and unmanaged or
  existing targets are never clobbered.
- **Bounded and explicit outcomes:** read/list size and entry limits return
  explicit `size-exceeded`/`list-limit-exceeded`; missing/corrupt/truncated/
  incomplete-run/unsupported-version/invalid-lineage records are explicit and
  never treated as complete or trusted; interruption leaves explicit orphan
  temp files/incomplete runs that are reported, never automatically deleted.
- **Approval-gated lifecycle:** cleanup, legacy migration and gitignore
  application require explicit approval, recompute and compare the current plan
  digest and revalidate references/paths immediately before mutation; deletion
  is restricted to owned temporary/cache regular files (never symlinks,
  referenced/pinned/active/legacy/unmanaged records or historical sources);
  gitignore planning preserves existing rules/comments, adds only approved
  managed operational rules idempotently and fails closed on unreadable,
  conflicting, anchored or nested `.gitignore` hazards; apply rechecks the
  exact preimage content before rename (zero overwrite on concurrent change)
  and restores the preimage/absence or reports recovery-required truthfully on
  post-rename durability failure. No automatic GC, deletion or rewrite exists.
- **Subject observation and opt-in review flow:** exact `.peritia/evidence`,
  `.peritia/reports`, `.peritia/state` and `.peritia/cache` paths are excluded
  from working-tree/diff/ignored subject observation only when no path component
  is a symlink; `.peritia/profile.json`, `.peritia/activation/*`, false
  prefixes, unmanaged paths and relevant tracked/ignored config/policy/
  dependency/fixture inputs remain observed. `review-packet --store-publish`
  and `review gate --stored-packet` are explicit opt-in flags; defaults keep
  byte/exit/stdout behavior and write nothing, stored reads validate version,
  digests, integrity, lineage and containment, and caller authority/fresh
  enforced observation are unchanged (storage never uplifts trust).
- **Residual limits:** same-user filesystem/process access can tamper with
  local state; there is no encryption at rest, secure erase, sandbox, PKI/
  signature/attestation, cross-host/cross-user or NFS guarantee, no power-loss
  durability claim beyond implemented fsync/rename semantics, and no verified
  Linux/Windows or real external consumer behavior. The store manifest is
  operational metadata, not an authenticated schema; deletion leaves missing
  records missing rather than rewriting history. Verification commands and
  measured limits are recorded in `docs/evals/evidence-store.md`.

### Implemented read-only discovery/query/context controls and tests (SPEC-0191)

- **Read-only boundary:** `src/capabilities/evidence/context.ts` is strict
  TypeScript, import-free and effect-free; `scripts/lib/evidence-context.mjs`
  composes only read-only store-adapter functions (`listRuns`, `getRecord`,
  `loadStoredReviewPacket`) with existing evidence-contract/review-gate/store
  validation/provenance (no new schema or duplicated rules); the thin CLI
  `scripts/evidence-context.mjs` and `bin/peritia.mjs` add
  `status|list|show|explain|pending|context` without writes, initialization,
  caching, implicit check execution, shell, model or network and preserve
  legacy `evidence run`/`evidence audit` and invalid-verb exit 2.
- **Assessment vs enforced boundary:** current subject/policy/spec/required
  checks/trusted producers/exceptions/authority/now are explicit caller inputs;
  absent context stays unknown/ineligible and malformed supplied context is a
  finding. Stored receipts keep original provenance and `enforce_eligible:
  false`; `explain` traces both directions with ineligibility reasons; `pending`
  requires manual confirmed bindings (`confirmed: true` + `confirmed_by`) and
  never invents obligations/authorization/model verdicts; scoped exceptions
  yield `requires_approval` (never `allow`) for a failed predicate, never waive
  missing observations (which remain missing findings, exit 1), and
  expired/mismatched exceptions are findings. Missing stores, requested missing
  `--run`, unmatched filters and listing-limit findings are explicit (a
  present empty store is exit 0 for `status`/`list`/`context` with
  `store-empty`, and exit 1 for `pending`/missing `--run`); wrapper verb lookup
  is own-property-only so inherited prototype keys exit 2 without a child.
  Query exits 0/1/2 are not gate decisions and cannot override an enforced
  review boundary or fresh re-observation.
- **Untrusted artifact handling and bounded context:** artifact Markdown/
  messages are quoted/escaped as untrusted data with HTML delimiters
  neutralized, best-effort secret/PEM/auth/path redaction and bounded length;
  raw logs/transcripts/source are never read by queries. Context cap is
  deterministic byte/character (default 4096 bytes, no tokenizer/model),
  preserves `required_unknowns` always, and marks `truncated`/omissions/
  `cap_exceeded` explicitly; truncation is never a finding or approval.
- **Residual limits:** best-effort redaction is not exhaustive; same-user
  mutable store/input files remain forgeable; explicit current facts are not
  independently observed by queries; no sandbox/PKI/encryption/cross-user/
  durable power-loss claim; Linux/Windows and real external consumer outcomes
  are unverified; `SPEC-0223` implements bounded export/read-only inspection
  and `SPEC-0224` implements deterministic assurance projection plus the
  documented CI publishing exemplar while #119 import/archive and external
  consumer integration remain planned. Tests and observed measurements are
  recorded in
  [`docs/evals/evidence-context.md`](../evals/evidence-context.md),
  [`docs/evals/evidence-bundle.md`](../evals/evidence-bundle.md) and
  [`docs/evals/evidence-assurance.md`](../evals/evidence-assurance.md).

### Implemented deterministic assurance projection and CI publishing exemplar controls and tests (SPEC-0224)

- **Projection purity and read-only composition:**
  `src/capabilities/evidence/assurance-projection.ts` is strict TypeScript and
  effect-free (no filesystem, process, git, network, clock, randomness, model
  or dependency access) and reuses existing evidence-context result shapes and
  untrusted-text sanitization/Markdown escaping helpers without duplicating
  validation/eligibility/lineage/assessment/receipt logic.
  `scripts/lib/evidence-assurance.mjs` reuses `queryEvidence` pending/context
  with the same explicit-current file validation, root resolution, filters and
  error handling, requests the context query with its maximum source cap so
  `--max-bytes` is projection-owned, and never writes/initializes `.peritia`,
  caches, executes checks, observes git/collector/checks implicitly, calls a
  model/network or traverses storage layout directly; `scripts/evidence-assurance.mjs`
  is thin and adds no `peritia` CLI verb/option/alias/help or frozen contract.
- **Assessment boundary and untrusted output:** schema
  `peritia/evidence-assurance-projection/1` (contract 1.0.0) exposes
  `query_only: true`, assessment-only authorization, explicit
  assessment-vs-enforced/merge-authority boundary text, `enforce_eligible:
  false`, all existing `#118` states, required unknowns and explicit
  truncation/cap metadata; it emits no score, pass rate, overall
  green/approved flag, approval or merge permission. JSON/Markdown sanitize
  untrusted artifact text (secret/authority/path patterns redacted,
  `<`/`>` neutralized, active URI schemes redacted, Markdown escaped/quoted as
  `[data]`), never emit raw logs/transcripts/source contents/secrets/
  absolute local paths, and preserve `required_unknowns` under truncation for
  both renderings including envelope-only cases.
- **CI exemplar controls:** `docs/guides/examples/evidence-publishing.yml`
  (documented example, not a live workflow) keeps top-level
  `permissions: contents: read`, immutable full-SHA pinned actions, fresh
  independent checkout (`fetch-depth: 0`, `persist-credentials: false`), Node
  24 setup, no `pull_request_target`, no `secrets.` references, no write
  permissions, no automatic PR comments, no model invocation and no additional
  egress beyond pinned actions and authorized project checks. Required checks
  and `review gate --enforce` run independently with actual command exits
  (worker receipts/projected summaries are never trusted); fresh job-local
  observation uses caller-observed checks descriptors and
  `review packet --store-publish`, exports/inspects from a separate workspace
  or explicitly reports `bundle: not-produced`; sanitized projection/summary
  is written to `$GITHUB_STEP_SUMMARY`; upload uses explicit `retention-days`
  and only sanitized summary/projection plus leak-guarded exact-byte bundle
  paths; failure-observation/summary/upload/status steps use `if: always()`
  and persisted job-local outcome files, with `publish_status` exiting
  nonzero with distinct required-check/gate versus projection/export/
  inspection/upload diagnostics.
- **Residual limits:** untrusted worker receipts/artifact Markdown remain
  untrusted even inside sanitized summary output; the exported bundle is a
  leak-guarded exact-byte copy and is not re-sanitized; redaction is
  best-effort (not a DLP guarantee) and local absolute-path/secret patterns can
  miss novel values; GitHub artifact retention is finite and the job summary is
  not a durable audit store; upload is best-effort and a fresh job-local store
  is ephemeral unless uploaded; fork/no-secrets and pinned-action behavior
  depend on repository/GitHub settings; no live GitHub Actions run, retention
  enforcement, provider authentication, external consumer or paid/model claim
  is verified here; an upload success never implies check success and an
  upload failure never masks check failure; no merge or approval authority.
  Tests and measured limits are recorded in
  [`docs/evals/evidence-assurance.md`](../evals/evidence-assurance.md).

### Implemented review-ready projection and external-side consumer template controls and tests (SPEC-0225)

- **Pure projection and additive facts:** `src/capabilities/evidence/review-ready.ts`
  is strict TypeScript and effect-free (schema `peritia/evidence-review-ready/1`,
  contract `1.0.0`) and consumes only `inspectBundleFactsDetailed` in
  `src/capabilities/evidence/bundle.ts`; existing `inspectBundleFacts` output/
  behavior stays unchanged. The helper normalizes the validated manifest,
  packet facts/embedded claims, revalidated manifest-referenced receipt
  artifacts, preserved current obligations/bindings/required checks/exceptions,
  per-input comparison states and deterministic claim comparisons. Results and
  dependency facts come only from revalidated receipt artifacts referenced by
  the source store manifest; packet-embedded receipts are untrusted claims.
  Any ID/result/producer/input claim mismatch or missing referenced artifact
  emits the bundle-wide sorted `embedded_receipt_claim_mismatch` finding and
  makes every obligation in the bundle `ineligible`.
- **Read-only adapter/script and exits:** `reviewReadyEvidenceBundle` in
  `src/adapters/evidence/bundle-io.ts` reuses the bounded bundle inspection/
  containment/current-parsing path; `scripts/evidence-review-ready.mjs` +
  `scripts/lib/evidence-review-ready.mjs` implement
  `--bundle <path> [--current <file>] [--json] [--help]` strictly read-only
  (no extraction/execution/writes/store initialization/implicit git or check
  observation/model/network) with exit `0` only for a clean all-recorded-pass
  non-conservative projection (informational manifest unknown/omission data
  stays data), exit `1` for any emitted projection with findings/invalidation/
  conservative rerun/non-pass disposition (including missing/malformed manifest
  or invalid artifacts inside an existing bundle), and exit `2` only for
  usage/read/malformed-current/internal errors with stderr and no projection.
  No new `peritia` CLI verb/option/alias, contract version, frozen fixture,
  storage, schema or trust uplift is added.
- **Declared trust and sanitization:** projection JSON/Markdown expose declared
  provenance (`level: "declared"`, `authentication: "none"`), `query_only: true`,
  authorization/merge authority none and `enforce_eligible: false`; they report
  integrity, current applicability and authorization separately, keep recorded
  passes/trusted-producer compatibility configuration distinct from current
  eligibility, preserve informational versus required manifest unknowns and
  unknown/omission/lineage facts explicitly, and sanitize untrusted text so raw
  logs/transcripts/source contents/secrets/credentials and absolute local paths
  are not emitted. No aggregate score/pass-rate/green/approved/allow/decision/
  merge-permission field exists.
- **External-side consumer template and honest limit:** the Python 3 stdlib
  template `docs/guides/examples/evidence-external-consumer.py` reads only the
  published bundle manifest and public `evidence inspect-bundle` +
  `scripts/evidence-review-ready.mjs` JSON contracts, imports no internal
  modules, does not read operational stores/profiles and emits only `deny`/
  `incomplete`/`not-approved` (never approval/transition/merge authority). It
  was exercised only as a temp-copy addition in a throwaway `git archive` copy
  of the pinned `twlabs/sas-to-dbx-accelerator` snapshot `3c3e68d` (real
  checkout/profile unchanged, no evidence store created) and in isolated
  model-free fixture workspaces; tests include static no-internal-import/
  no-storage-coupling assertions.
- **Residual risks under R-09:** the bundle and explicit current inputs remain
  same-user mutable and unauthenticated (no PKI/signature/encryption/sandbox);
  best-effort redaction/leak-guarded exact-byte bundles are not exhaustive DLP;
  unknown/partial/mismatched dependency coverage or required unknowns imply
  conservative rerun and explicit invalidation, never approval; no live
  Ordito/`#105` native integration, committed external-repo change, live CI
  workflow or approval/merge authority is claimed. Tests and observed
  measurements are recorded in
  [`docs/evals/evidence-review-ready.md`](../evals/evidence-review-ready.md).

## Supply-chain inventory and policy

This is a repository inventory and policy, not a scanner result. No advisory
scanner, SBOM generator, Dependabot/CodeQL/secret-scanning automation or GitHub
admin change was executed or verified in this slice. The only advisory
observation is the bounded point-in-time `npm audit --json` snapshot in
[`docs/evals/dependency-security-baseline.md`](../evals/dependency-security-baseline.md)
(command/timestamp/host/limits recorded there); it observed 4 moderate
advisories in the evaluation-only `@stryker-mutator/core` dev closure (0
low/high/critical; no runtime `commander` entry named) and is **not** a clean
bill of health. Observed facts below come from `package.json` and
`package-lock.json` (lockfile v3, SHA-256
`b8fe70061a3f06910705b2e2a93198093185dbf8d1e3b3c2a22d95460d0ad3ca` after the
dev-only fast-check, Stryker and Oxlint/tsgolint slices; lockfile and
dependencies are unchanged by `SPEC-0214`): one direct runtime dependency
`commander@15.1.0` (MIT, Node `>=22.12.0`, zero transitive runtime dependencies,
lockfile integrity
`sha512-cgnQ88TRrWcC7pVq46RzJVRMktu3W2RcbnoidnfBsl1bmDCBwJS/udcIZpKoCrbAYYaCqsz1yZCVIgbIaU3ddQ==`,
resolved `https://registry.npmjs.org/commander/-/commander-15.1.0.tgz`,
repository `git+https://github.com/tj/commander.js.git`, publish-time metadata
reviewed in ADR-0011 with no `dist.attestations`/SLSA provenance observed),
eight direct devDependencies, 297 locked package entries excluding the root (1
runtime + 296 dev-only; 269 top-level + 28 nested), all with `sha512-`
integrity hashes and HTTPS `registry.npmjs.org` resolved URLs, 57 optional
platform-specific entries, and only `@swc/core` carries an install script
(`hasInstallScript: true`, explicitly allowlisted and skipped by
`--ignore-scripts`). No runtime package is marked `dev: true`; every
non-allowlisted lock entry is dev-only. The sole non-root runtime entry is
`node_modules/commander` (`15.1.0`), no longer marked `dev: true`; nested dev-only
`commander@14.0.3` remains under `@stryker-mutator/core`.

| Direct runtime dependency | Pin | License | Install script / native posture | Transitive footprint |
| --- | --- | --- | --- | --- |
| `commander` | `15.1.0` | MIT | No install script, no native binary, no `dependencies`/`peerDependencies`/`optionalDependencies`. Confined to `src/cli/**` by the `cli-library-confinement` boundary rule. Archived runtime closure: `package.json`, `index.js`, `lib/*.js` (6 modules), `LICENSE` with pinned file SHA-256/size and license/integrity/provenance manifest metadata; `Readme.md`, `typings/index.d.ts` and `package-support.json` are not shipped. | None (zero runtime dependencies). |

| Direct devDependency | Pin | License | Install script / native posture | Transitive footprint |
| --- | --- | --- | --- | --- |
| `@stryker-mutator/core` | `10.2.0` | Apache-2.0 | No install script; evaluation-only mutation pilot (ADR-0013). | 187 added dev-only lock entries (161 unique package names / 166 `name@version` / 28 nested), including nested dev-only `commander@14.0.3`; modular `typed-rest-client`/`qs`/`minimatch` chain observed in the bounded advisory snapshot. |
| `@swc/core` | `1.16.31` | Apache-2.0 | `hasInstallScript: true` (allowlisted, skipped by `--ignore-scripts`); optional platform native packages (`@swc/core-*`, 12 entries, Apache-2.0 or Apache-2.0 AND MIT). Used as dependency-cruiser's TypeScript parser. | `@swc/counter`, `@swc/types` plus optional platform binaries. |
| `@types/node` | `24.19.5` | MIT | No install script, no native binary. | `undici-types`. |
| `dependency-cruiser` | `18.9.1` | MIT | No install script, no native binary; pure JS CLI/parser dependency tree. | 18 direct runtime deps in lockfile (acorn family, shared runtime commander 15.1.0, enhanced-resolve, json5, picomatch, semver, tsconfig-paths-webpack-plugin, watskeburt, etc.). |
| `fast-check` | `5.0.1` | MIT | No install script, no native binary; dev-only property testing (ADR-0012). | `pure-rand@8.4.2` (MIT, dev-only; both excluded from runtime/archive). |
| `oxlint` | `1.98.0` | MIT | No install script; dev-only lint-only tool; 19 optional `@oxlint/binding-*` platform bindings. | 27-entry all-MIT dev-only closure shared with `oxlint-tsgolint`; excluded from runtime/archive; no formatter/auto-fix/network fallback (ADR-0014). |
| `oxlint-tsgolint` | `7.1.2000` | MIT | No install script; dev-only optional type-aware engine; 6 optional `@oxlint-tsgolint/*` platform bindings. | Joint 27-entry all-MIT dev-only closure with `oxlint`; excluded from runtime/archive; exact-pinned engine only. |
| `typescript` | `7.0.2` | Apache-2.0 | No install script; optional platform packages (`@typescript/typescript-*`, 20 entries, Apache-2.0) provide the native compiler binary for the platform. | No regular transitive deps in the lockfile. |

Locked non-root license inventory (297 entries): MIT 229, Apache-2.0 39,
Apache-2.0 AND MIT 11, ISC 11, BSD-3-Clause 3, BlueOak-1.0.0 2, 0BSD 1 and
CC-BY-4.0 1. No GPL/AGPL-licensed package appears in the lockfile. This is
metadata inventory, not a legal/license opinion.

Policy:

- **Install command.** Use `npm ci --ignore-scripts --no-audit --no-fund`
  (CI and local setup). `npm ci` requires the committed lockfile and installs
  the exact-pinned runtime dependency `commander@15.1.0` plus the pinned
  development tooling; `--ignore-scripts` skips lifecycle scripts (including
  `@swc/core`'s install script); `--no-audit` keeps installs deterministic and
  offline-friendly; `--no-fund` avoids noise. No install hook is added by this
  baseline.
- **Offline dependency baseline gate.** `npm run security:deps`
  (`scripts/check-dependency-baseline.mjs`) is an offline, read-only,
  fail-closed policy check over `package.json`, `package-lock.json` and the
  exact runtime allowlist in `scripts/lib/release-archive.mjs`: exact root
  runtime/dev pins, lockfileVersion 3 and root name/version/dependency parity,
  HTTPS registry resolved URLs with `sha512-` integrity and non-empty
  permissive licenses, the allowlisted `commander@15.1.0` runtime closure
  (non-dev, exact version/license/integrity/resolved, zero runtime deps), the
  dev-only dev closure, and the explicit `@swc/core` install-script allowlist.
  It exits 0/1/2 with deterministic output, runs before catalog parity in the
  Linux `static` CI job and is registered as required catalog check
  `dependency-baseline` (20 checks, 4 profiles, 8 intentional differences). It
  never touches the network or runs a scanner/SBOM; a clean result is policy
  conformance, not a vulnerability clearance.
- **One exact-pinned runtime dependency.** `package.json` declares exactly
  `dependencies: { "commander": "15.1.0" }`; the eight devDependencies are
  development/CI tooling only. Commander is imported only under `src/cli/**`
  (enforced by `cli-library-confinement`), has zero runtime dependencies, and
  is archived only as the allowlisted closure with pinned license/integrity/
  provenance metadata. The release archive builder/verifier and consumer smoke
  use Node 24 built-ins only; the extracted archive and runtime-only smoke run
  offline with no npm/global tools/dev dependencies, while a clean checkout
  prerequisite is `npm ci` before build/release-check.
- **Updates.** Upgrading Commander is a human-gated exact-pin bump: update
  `package.json` and `package-lock.json` together, inspect changelog/advisory/
  maintenance/publish provenance and footprint, re-run the frozen CLI contract,
  confinement rule, archive verification/negative tests, offline consumer smoke
  and all model-free gates, then record evidence. Dependency updates generally
  are explicit human-reviewed changes; no auto-merge or automatic dependency bot
  is enabled or assumed. Rollback: revert the CLI pilot to the static/native
  fallback and remove the runtime dependency/closure/rule/docs per ADR-0011.
  The four observed moderate dev-only advisories are recorded as an unpatched
  snapshot follow-up, not silently changed here.
- **Advisories.** No advisory scanner or SBOM tool is adopted. The bounded
  `npm audit --json` snapshot recorded in
  [`docs/evals/dependency-security-baseline.md`](../evals/dependency-security-baseline.md)
  is time-varying and not a clean bill; if a vulnerability is reported, the
  maintainer reviews reachability, whether the package is used in the affected
  path (runtime vs dev), pins a fixed vetted exact version through the same
  human-gated process or rolls back to the native/static parser, and records
  the change; absence of a scanner result is not a clean bill of health.
- **Offline vs CI network limits.** Local model-free checks (validators, tests,
  pure parsers, `security:deps`, `check-catalog`, `spec-check`, frozen CLI
  contract/pilot tests and archive/consumer smoke after `npm ci`) need no
  network once `node_modules` is installed. `npm ci` needs registry access (or
  a populated cache), and CI runners fetch the pinned action repositories and
  npm packages; neither install path is claimed to run fully offline. The
  archive builder and consumer smoke use no network-calling code and make
  npm/npx unavailable through a minimal isolated PATH, but they do not create
  an OS-level network sandbox. Behavioral evals require a model provider and
  stay local/explicit.

GitHub-side settings are **not verified or changed** here and remain human
admin follow-ups: branch protection/rulesets, required status checks for
`validate`, Dependabot alerts/security updates, CodeQL/code scanning, secret
scanning/push protection, private vulnerability reporting, release
environment/tag protection and Actions permissions. See
[`docs/evals/security-baseline.md`](../evals/security-baseline.md) and
[`docs/evals/dependency-security-baseline.md`](../evals/dependency-security-baseline.md)
for the verified vs unverified split.

## Tests and verification map

- Workflow security: `node --test scripts/lib/workflow-security.test.mjs`
  (positive real workflow, negative fixtures for missing/write permissions,
  unpinned action, missing version comment, forbidden trigger, secrets
  reference, `continue-on-error` and malformed text; validator purity check).
- Linux CI platform and aggregate status: `node --test
  scripts/lib/ci-platform.test.mjs` (bounded parallel Linux-only
  `static`/`tests`/`release` jobs, exact-once command ownership, per-job
  install, fail-closed `validate` aggregate shell with success/failure/
  cancelled/skipped statuses, and negative mutations for non-Linux runners,
  path filters, matrix, permissions, action pins, timeouts, duplicate/missing
  commands, Node setup and aggregate drift); observed results and unverified
  live/admin limits are in
  [`docs/evals/ci-platform-coverage.md`](../evals/ci-platform-coverage.md).
- Offline dependency/lockfile baseline and bounded advisory/source snapshot:
  `npm run security:deps`, `node --test scripts/lib/dependency-baseline.test.mjs`
  (real-repo pass, temporary-fixture negative policy cases, malformed/usage
  exit 2, missing/invalid allowlist and cleanup assertions) and
  [`docs/evals/dependency-security-baseline.md`](../evals/dependency-security-baseline.md).
- Workflow/catalog parity: `node scripts/check-catalog.mjs` and the full
  `node --test scripts/lib/*.test.mjs` suite.
- Release artifact security/consumer boundary: `node --test
  scripts/lib/release-archive.test.mjs`, `node --test
  scripts/lib/consumer-smoke.test.mjs`, `node scripts/check-consumer-smoke.mjs`
  and the static draft-workflow assertions; observed results are in
  [`docs/evals/release-archive.md`](../evals/release-archive.md).
- Evidence/authority boundaries: review-gate, enforcement and evidence-contract
  tests in `scripts/lib/` plus `docs/analysis/evidence/enforcement-boundary.md`.
- Project-local evidence store and first opt-in review migration:
  `node --test scripts/lib/evidence-store.test.mjs`,
  `node --test scripts/lib/evidence-store-io.test.mjs` (root-scope/publication/
  integrity/limits/conflict/concurrency/interruption/permissions/ENOSPC/
  symlink/cleanup/migration/gitignore/explicit-approval matrix and isolated
  implementation-to-review journey), `node --test
  scripts/lib/review-collector.test.mjs` (subject self-invalidation/relevant
  input/symlink containment), `node --test scripts/lib/cli.test.mjs` (help/
  parity/default/invalid-usage/opt-in forwarding); observed results in
  [`docs/evals/evidence-store.md`](../evals/evidence-store.md).
- Read-only evidence discovery/queries/bounded handover context:
  `node --test scripts/lib/evidence-context.test.mjs` (pure/static purity,
  negative matrix, read-only snapshots, untrusted Markdown, truncated context,
  interrupted/resumed story) and `node --test scripts/lib/cli.test.mjs`;
  observed results in
  [`docs/evals/evidence-context.md`](../evals/evidence-context.md).
- Deterministic assurance projection and bounded CI publishing exemplar:
  `node --test scripts/lib/evidence-assurance.test.mjs` (pure/static
  determinism and all-state mapping, merged findings/exit matrix,
  truncation/envelope-only, sanitization canaries, read-only snapshots,
  usage/help/limit/malformed-current exits, actual public CLI gate/evidence
  exits, separate-workspace bundle export/inspect/tamper/unsupported/
  stale-current round-trip, CI exemplar static checks and injected
  pipeline failure separation); observed results in
  [`docs/evals/evidence-assurance.md`](../evals/evidence-assurance.md).
- Commander CLI pilot, runtime dependency confinement and archive closure:
  `node --test scripts/lib/cli-pilot.test.mjs`, `node --test
  scripts/lib/cli-contract.test.mjs`, `node --test scripts/lib/cli.test.mjs`,
  `node --test scripts/lib/release-archive.test.mjs`, `node --test
  scripts/lib/consumer-smoke.test.mjs` and `node scripts/check-catalog.mjs`;
  observed results/limits in
  [`docs/evals/cli-commander-pilot.md`](../evals/cli-commander-pilot.md).
- Activation path/symlink/recovery behavior: activation and first-run tests in
  `scripts/lib/`; future durable journal/lock slices (#109) cover crash/race
  residuals.
- Model-free security evidence and exact observed commands/results:
  [`docs/evals/security-baseline.md`](../evals/security-baseline.md).
