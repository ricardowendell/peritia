# Peritia

**Better engineering outcomes with AI agents.**

Peritia equips coding agents with engineering expertise, preserves your intent
from discovery to implementation, and verifies that changes respect your
project's architecture and constraints. It is a portable, composable,
neuro-symbolic engineering capability library built from Agent Skills, deterministic
tools, symbolic contracts and empirical evidence.

> **Migration note:** Peritia was previously known as `agent-skills`. The V1.0
> baseline (`v1.0.0`) remains the historical record; the repository now also
> contains the delivered V2 capabilities described below. Package metadata keeps
> the `agent-skills` name, version `1.0.0` and `private: true` for compatibility
> (see [`ADR-0001`](docs/decisions/ADR-0001-peritia-identity.md)); no package has
> been published to a registry.

**Knowledge into capability. Capability into evidence.**

[![skills](https://github.com/ricardowendell/peritia/actions/workflows/skills.yml/badge.svg)](https://github.com/ricardowendell/peritia/actions/workflows/skills.yml)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

## Why Peritia?

Agents write code quickly, but they often build the wrong thing, lose decisions
between sessions, or claim a change works without evidence. Peritia gives an
agent focused engineering capabilities with explicit boundaries:

- **Build the right thing.** Discover ambiguity and challenge assumptions before
  coding.
- **Preserve intent.** Keep decisions, requirements and rationale intact across
  planning, implementation and review.
- **Build it correctly.** Verify architecture, invariants and implementation
  evidence with deterministic checks when they can decide, and clear limits when
  they cannot.
- **Experiment faster.** Explore a spike or prototype without imposing
  production-level ceremony on every step.

Portable. Composable. Risk-proportionate. Empirically evaluated.

Peritia does not replace your agent harness, orchestration system or
development process. Its skills work when named in a request, and its guarantees
are proportional to the risk of the change: a one-line fix does not need a full
spec/ADR trail. The complete picture of what each capability does, what it
verifies and where its evidence stops is in
[`docs/capabilities.md`](docs/capabilities.md).

At a glance, the concise canonical product model is
[D1: Peritia product model](docs/diagrams/product-model.svg) with accessible
text in the [diagram registry](docs/diagrams/README.md): human intent and
authority -> agent knowledge and symbolic contracts -> applicable checks and
observations -> evidence -> a caller decision and feedback, with ceremony
proportional to risk and never skipping applicable checks or authority.

## Try it in 5 minutes

Peritia is used from a local checkout today (Node 24+): the repository is the
source; there is no npm/registry package, global installer, binary distribution
or published release artifact claimed yet. A deterministic preview release
archive builder/verifier, allowlist/manifest/checksum checks and clean-consumer
smoke are available locally, and a tag-triggered `v*` workflow uploads only a
**draft** GitHub Release for human publication (see the
[release archive guide](docs/guides/release-archive.md);
npm/registry packaging and automated publication remain planned).
`peritia init` writes an explicit project profile, read-only `peritia doctor`
reports that profile's readiness plus additive read-only activation recovery/
target status, and `peritia activation plan` prints a plan-only activation
plan; explicit authorized `peritia activation apply` (exact plan digest +
`--yes`) and `peritia activation rollback` perform guarded project-local
native-root symlink activation with a bounded durable intent journal
(`.peritia/activation/journal.json`) and preimage backup before mutation,
apply receipt, observed reconciliation/recovery (verified restoration vs
`recovery-required`) and drift refusal, plus a cooperative exclusive project
lock (`.peritia/activation/lock/owner.json`) and immediate path-chain/target
revalidation before mutations/compensation. Read-only capability discovery/doctor
and the plan-only profile resolver are also available. The preview release
archive/consumer smoke and draft-release workflow are documented in the
[release archive guide](docs/guides/release-archive.md); npm/registry package
distribution, global installer, native host adapters (#70), sync and
contextual automatic activation (#68/#89) remain `planned`/not available today.

```sh
git clone https://github.com/ricardowendell/peritia.git ~/src/peritia
SRC=~/src/peritia

# From your project directory:
node "$SRC/bin/peritia.mjs" init --project .
node "$SRC/bin/peritia.mjs" doctor --project .
node "$SRC/bin/peritia.mjs" activation plan --project .
# Take the exact digest from activation plan --json, then apply explicitly:
node "$SRC/bin/peritia.mjs" activation apply --project . --plan-digest <sha256:...> --yes
node "$SRC/bin/peritia.mjs" activation rollback --project .
```

`peritia init` defaults to the OpenCode host and built-in `core` profile; flags
`--host` (repeatable/comma-separated), `--profile` (`core`, `python`, `rust`),
`--skill` (repeatable extra indexed skills), `--json` and `--force` override.
It writes only `<project>/.peritia/profile.json`, creates a real `.peritia`
directory when needed, refuses an existing profile without `--force`, and
refuses symlinked/non-directory `.peritia` or symlinked profile paths even with
`--force`; it never creates symlinks, applies/installs or mutates global config.
`peritia doctor` is
read-only and profile-scoped: it reports the profile's skills, host roots,
readiness, shadows/duplicates and recovery while suppressing unrelated global
skills, plus an additive read-only activation status section (status values
inactive/applied/rolled_back/failed/verified-recovery/recovery-required/
incomplete-journal/broken plus an `active` boolean, with targets, affected
targets, errors and next steps) that never writes or recovers, and exits 2 with
a `peritia init` hint for a missing/malformed
profile. `peritia activation plan` remains plan-only and does not apply
anything. `peritia activation apply` requires the exact plan digest plus
`--yes`, refuses stale/mismatched/blocking/conflict/unsafe/drifted plans with
zero writes, writes a bounded durable intent journal
`<project>/.peritia/activation/journal.json` (kind/schema version/phase/
operations with expected preimage/postimage/digest) and preimage backup
`<project>/.peritia/activation/backup.json` before any mutation using
same-directory temp + file fsync + atomic rename + parent-directory fsync where
supported (failing closed before mutation if durability cannot be
established), holds a cooperative exclusive project lock
`<project>/.peritia/activation/lock/owner.json` (versioned owner
metadata/token; live/unreadable/malformed/unknown-version lock refuses exit 1
with zero writes; a verified stale lock is reclaimed with atomic claim/recheck/
restore and only the invocation's own token is released in a finally path;
`plan`/read-only `doctor` do not take the lock), revalidates the full ancestor
path chain/exact target immediately before every mutation/state write and
compensation step (no-clobber exclusive create-link; fail-closed parent swap/
symlink escape/target appearance/drift/conflict races), creates or replaces
only managed links inside exact project-local native roots
(`.opencode/skills`, `.github/skills`, `.claude/skills`), writes the schema
`1.0.0` apply receipt
`<project>/.peritia/activation/receipt.json`, treats repeat apply and
skip/preserve-only plans as idempotent no-ops. On failure it attempts
compensation only on targets matching the produced state, observes every
transaction target (including the failed-mutation target) via lstat/readlink
and reports either verified restoration (every touched target matches its
expected preimage) or `recovery-required` with expected vs observed state,
affected targets, deduplicated original/compensation errors and manual next
steps; a failure-receipt write error is reported as a diagnostic without
masking the observed outcome. Applying over an existing applied receipt/backup
restores the prior receipt/backup on verified failure or preserves them in the
journal on `recovery-required`. An incomplete/interrupted journal is detected
and refused by apply (exit 1, no new mutation/automatic retry).
`peritia activation rollback` verifies every touched target still matches the
applied postimage, removes/restores only applied managed targets, keeps the
backup for audit, is a repeat no-op and refuses drift with no removals; it also
observes journal/backup/target state to reconcile interrupted transactions
safely, reporting explicit `recovery-required` for unexpected/unreadable state
and making repeated recovery idempotent; on failure it observes per-target
state and never claims unverified reversion. Unmanaged/conflict/preserved/
unexpected targets and global/personal roots are never touched. Process
termination/atomic ordering relies on implemented fsync/rename semantics;
power-loss durability is not claimed on unsupported platforms/filesystems. The
cooperative lock/revalidation is a POSIX macOS/Linux local project-filesystem
serialization/race-hardening measure, not a sandbox, PKI, cross-user, NFS/
network or distributed lock: a hostile same-user process that ignores the
cooperative protocol or races the final rename/unlink instant remains a
documented residual TOCTOU limit. Failure receipts/backups
remain schema `1.0.0` (optional recovery fields are additive and only accepted
on failed receipts); the full protocol is in
[`docs/analysis/profiles/activation.md`](docs/analysis/profiles/activation.md),
the inspect-first runbook and diagrams are in
[`docs/analysis/profiles/activation-recovery.md`](docs/analysis/profiles/activation-recovery.md),
the model-free evidence is in
[`docs/evals/activation-recovery-protocol.md`](docs/evals/activation-recovery-protocol.md)
and [`docs/evals/activation-concurrency.md`](docs/evals/activation-concurrency.md),
and the wiring details are in
[`docs/integrations/opencode.md`](docs/integrations/opencode.md).

Manual per-skill symlinks remain the explicit fallback when you choose manual
control or a host outside the supported project-local roots. Inspect the
destination first and never loop over all
skills or overwrite an existing directory or unrelated link:

```sh
SRC=~/src/peritia
DEST="$PWD/.opencode/skills/find-blind-spots"
if [ -e "$DEST" ] || [ -L "$DEST" ]; then
  echo "Exists; inspect before replacing: $DEST -> $(readlink "$DEST" 2>/dev/null || echo 'not a symlink')"
else
  mkdir -p "$(dirname "$DEST")"
  ln -s "$SRC/skills/find-blind-spots" "$DEST"
fi
```

Roll back only the link you created after checking its target:

```sh
SRC=~/src/peritia
DEST="$PWD/.opencode/skills/find-blind-spots"
if [ -L "$DEST" ] && [ "$(readlink "$DEST")" = "$SRC/skills/find-blind-spots" ]; then
  rm "$DEST"
fi
```

Other agent hosts use the same explicit per-skill symlink pattern with their
own skills directory (see [Integration](#integration)). Commands and the
optional `spec-reviewer` subagent are optional; skills work when named in a
request.

Then open an agent session in your project:

- **Just need one result?** Name the skill on demand — ask for a code review
  (`review-code`), challenge your plan (`find-blind-spots`), audit docs
  (`audit-docs`), or record a decision (`record-decision`). No repository
  layout change is required.
- **Starting a project?** Run `/bootstrap` to set up a right-sized technical
  harness and docs skeleton. It detects an existing stack and preserves what is
  there; on existing material it stops and points you to `/process-inbox`.
- **Have a change to deliver?** Run the proportional loop:
  `/capture "users lose drafts when the tab closes"` → `/process-inbox` →
  `/groom` (writes a `ready` spec) → `/prompt` → `/implement` →
  `/review-code` → optional `/docs-check`.

From a local checkout, model-free repository checks and the local CLI work
without a model:

```sh
node bin/peritia.mjs --help
node bin/peritia.mjs eval list --root skills --json
node bin/peritia.mjs eval check --root skills
node bin/peritia.mjs skill lint --root skills
```

The CLI is local to a checkout (`bin/peritia.mjs`; the `package.json` binary
entry is `peritia`) and is not published to npm. The behavior first useful
result should fit in a short session; this is a design goal, not a measured
guarantee.

## Use cases

| You want to... | Capabilities and skills | Start with |
| --- | --- | --- |
| Clarify an ambiguous idea or design | **Engineering Discovery** — adaptive, repository-grounded questioning and progressive domain modeling | `find-blind-spots` |
| Preserve what you decided across sessions | **Intent Preservation** — capture, classify, groom into a small spec, build an implementation prompt, implement with evidence, record decisions and domain terms | `capture-idea`, `process-inbox`, `groom-backlog`, `write-implementation-prompt`, `implement-from-prompt`, `record-decision` |
| Check a change against its intent | **Continuous Engineering Assurance** — read-only review and fail-closed review gate, doc drift and code-quality audits, harness tightening | `review-code`, `audit-docs`, `audit-code-quality`, `tighten-harness` |
| Set up or keep a project harness coherent | Bootstrap and maintenance skills that detect and preserve an existing stack | `bootstrap-project-harness`, `tighten-harness`, `sync-branch` |
| Find out what is in flight or where things stand | Read-only surveys of branches, worktrees, PRs, issues, backlog, specs and CI | `survey-inflight-work`, `report-project-status` |
| Get language-specific judgment | **Engineering Expertise** — read-only scans plus contextual judgment for Python and Rust | `python-luminary`, `rust-luminary` |
| Review a built interface with honest limits | Certainty-labelled read-only UX review with partial coverage when no preview is reachable | `experience-review` |

The skills are an interface to capabilities, not the architecture boundary of
the project. Skills remain usable on demand; the contracts, CLI and evidence
described below are optional helpers that a project or agent can adopt as it
needs stronger guarantees.

## Capabilities

Peritia's communication unit is an engineering capability. Each value sheet in
[`docs/capabilities.md`](docs/capabilities.md) records the problem solved, when
to use it, the agent's semantic judgment, the symbolic constraints, the
deterministic verification, the observable result, limitations and links to the
specs/evidence. Each capability also carries a **Consumer claim** table and the
coverage map lists every indexed skill once. Availability and **Evidence
maturity** are separate axes: availability never implies measured evidence.

| Capability | What it covers | Availability | Evidence maturity |
| --- | --- | --- | --- |
| Engineering Discovery | Adaptive blind-spot interview, progressive domain modeling and a model-free protocol/dogfooding baseline | `available` delivered skill and read-only CLI operations, read-only capability discovery/doctor/activation plan, plan-only capability profile resolver, first-run peritia init and peritia doctor (explicit profile writer and read-only profile-scoped doctor), and explicit project-local activation apply/rollback; `planned`/`not available`: sync, installer, registry, distribution, contextual activation. | `current` deterministic protocol/dogfooding baseline; `inconclusive` behavioral or outcome benefit (no paid benchmark). |
| Intent Preservation | Capture → process → groom → prompt → implementation contract/receipt; decision records, glossary provenance, DecisionFrontier and domain projection | `available` delivered skills, contracts and read-only CLI operations, read-only capability discovery/doctor/activation plan, plan-only capability profile resolver, first-run peritia init and peritia doctor (explicit profile writer and read-only profile-scoped doctor), and explicit project-local activation apply/rollback; `planned`/`not available`: sync, installer, registry, distribution, contextual activation. | `current` deterministic contracts and fixtures; `inconclusive` general behavior or outcome beyond recorded cases. |
| Continuous Engineering Assurance | ReviewPacket/ReviewGate, verified `review-code`, doc-drift and code-quality audits, CLI read-only assessments, local model-free gates | `available` delivered skills, evidence and read-only assessments, read-only capability discovery/doctor/activation plan, plan-only capability profile resolver, first-run peritia init and peritia doctor (explicit profile writer and read-only profile-scoped doctor), and explicit project-local activation apply/rollback; `planned`/`not available`: sync, installer, registry, distribution, contextual activation. | `current` deterministic contracts, review-gate fixtures and audits; `inconclusive` general behavior or outcome (no general superiority claim). |
| Engineering Expertise | `python-luminary` and `rust-luminary` scan plus judgment above the compiler/interpreter | `available` the two delivered skills and bundled scans, read-only capability discovery/doctor/activation plan, plan-only capability profile resolver, first-run peritia init and peritia doctor (explicit profile writer and read-only profile-scoped doctor), and explicit project-local activation apply/rollback; `planned`/`not available`: sync, installer, registry, distribution, contextual activation. | `inconclusive` Python partial cases including a regression; `absent` rewritten Rust corpus (declared, not measured). |
| Bootstrap & harness | Stack detection, progressive docs, risk overlays, plan-only/bootstrap readiness, bounded approved apply, operational foundations and Rust profile | `available` delivered skills, read-only inspection and plan-only operations, read-only capability discovery/doctor/activation plan, plan-only capability profile resolver, first-run peritia init and peritia doctor (explicit profile writer and read-only profile-scoped doctor), and explicit project-local activation apply/rollback; `planned`/`not available`: sync, installer, registry, distribution, contextual activation. | `current` deterministic tests; `inconclusive` several behavioral cells; `absent` paid Rust-profile run (declared, not measured). |
| Local CLI & evaluation | Dependency-free `peritia` CLI over existing model-free scripts; local eval runner and coverage inventory | `available` delivered CLI0–CLI4 read-only commands, model-free harness operations, read-only capability discovery/doctor/activation plan, plan-only capability profile resolver, first-run peritia init and peritia doctor (explicit profile writer and read-only profile-scoped doctor), and explicit project-local activation apply/rollback; `planned`/`not available`: sync, installer, registry, distribution, contextual activation. | `current` model-free CLI conformance, parity tests and economics audit; `inconclusive` general behavior or outcome beyond per-case evidence. |

### Skills shipped

All 18 first-party skills are Markdown (`SKILL.md` plus optional references and
deterministic scripts), grouped by scope in
[`skills.index.json`](skills.index.json). Hosts route by each `SKILL.md`
description; the table is a map, not a routing rule.

| Skill | What it does | Call it with |
| --- | --- | --- |
| `bootstrap-project-harness` | Stack detection, docs tree, `AGENTS.md`, hooks, lint limits and CI, additive and preserving existing choices | `/bootstrap` |
| `capture-idea` | Saves a raw idea in `docs/inbox`, preserving your wording | `/capture` |
| `process-inbox` | Classifies raw notes into product docs, decisions and backlog without inventing direction | `/process-inbox` |
| `groom-backlog` | Turns a backlog item into a small spec with acceptance criteria | `/groom` |
| `write-implementation-prompt` | Turns a `ready` spec into a scoped implementation prompt with `spec_sha`/`contract_sha` | `/prompt` |
| `implement-from-prompt` | Builds it, tests it, checks the contract/receipt helpers when present, and records honest closeout | `/implement` |
| `python-luminary` | Python implementation/refactoring/review with a bundled scan and `file:line` findings (draft; partial case evidence) | name the skill |
| `rust-luminary` | Rust judgment above the compiler with a read-only scan (draft; declared, not measured for the rewritten corpus) | name the skill |
| `review-code` | Reviews a diff/PR against its spec and returns APPROVE or REJECT with evidence | `/review-code` |
| `experience-review` | Read-only UX/accessibility review from DOM/axe/browser evidence; four certainty labels and partial coverage when no preview is reachable | `/experience-review` |
| `find-blind-spots` | Adaptive, repository-grounded interview that resolves material design branches one at a time | `/blind-spots` |
| `audit-docs` | Read-only drift and contradiction audit of a product's docs | `/docs-check` |
| `record-decision` | Records an ADR with context, decision, alternatives and consequences | `/record-decision` |
| `tighten-harness` | Proposes one small gate ratchet backed by evidence; config changes only | `/tighten-harness` |
| `survey-inflight-work` | Surveys branches, worktrees and PRs; reports overlap, blockers and landing order | `/inflight` |
| `sync-branch` | Brings a branch up to date safely: fetch, ff/rebase/merge, stop on conflict, gates | `/sync-branch` |
| `report-project-status` | One-page status from issues, backlog, specs and CI with at most three next steps | `/status` |
| `audit-code-quality` | Read-only coupling/duplication/debt audit with a ranked register, no score | `/quality-check` |

The detailed value sheets for the core capabilities are in
[`docs/capabilities.md`](docs/capabilities.md). For the proposed consumer-facing
baseline, see the [product vision](docs/product/vision.md),
[principles](docs/product/principles.md),
[service blueprint](docs/product/service-blueprint.md) and
[focused guides](docs/guides/getting-started.md); they are an explicit proposed
design baseline, not release claims or policy.

## Evidence

Peritia separates three questions and does not turn one into another:

- **Conformance (E1)** — does a deterministic contract do what it claims?
  Covered by `node:test` suites, fixtures and model-free CLIs.
- **Behavior (E2)** — does a capability change an agent's behavior? Measured by
  the local evaluation harness with control arms and published per-cell runs in
  [`docs/evals/coverage.md`](docs/evals/coverage.md).
- **Outcome (E3)** — does the engineering result get better? Only a few bounded
  questions have direct evidence; most capability claims remain scoped to the
  recorded cases rather than general results.

### Model-free evidence

Run these checks from a checkout without a model or network:

```sh
npm ci --ignore-scripts --no-audit --no-fund      # pinned dev tooling (no runtime deps)
node scripts/validate-skills.mjs --root skills    # skill frontmatter, budget, drift
npm run boundaries                                # dependency-cruiser architecture rules
npm run typecheck                                 # TypeScript strict typecheck
node scripts/eval.mjs check --root skills         # parse/validate/stage all eval cases
node --test scripts/lib/evals/*.test.mjs          # eval harness unit tests
node --test scripts/lib/*.test.mjs                # repository/capability tests
node --test skills/bootstrap-project-harness/scripts/*.test.mjs  # bootstrap tests
node scripts/check-sensor-parity.mjs              # JS/Python docs sensor parity
node scripts/check-capability-transparency.mjs    # capability claims, host order and local links
node scripts/check-evidence.mjs                   # cited evidence docs exist and match the store
node scripts/check-catalog.mjs                    # catalog integrity and parity (npm run check:catalog)
node scripts/check-docs-assurance.mjs             # canonical docs links, diagram registry and SVG/Mermaid (npm run docs:check)
node scripts/release-archive.mjs validate-tag --tag v1.0.0 # preview tag/package/CHANGELOG check
node scripts/check-consumer-smoke.mjs             # release archive + clean-consumer smoke (npm run release:check)
node scripts/check-changed-specs.mjs --base <ref> # NUL-safe spec-check per changed spec
```

The single authority for these deterministic checks is
[`scripts/lib/check-catalog.mjs`](scripts/lib/check-catalog.mjs), validated by
`node scripts/check-catalog.mjs` (`npm run check:catalog`). It records each
check's argv without a shell, profiles (`fast`, `full`, `ci`, `hook`),
required/advisory class, prerequisites, effect class, timeout, exit/output
semantics, skip rules, owner and intentional differences, and rejects drift
across `package.json`, `.github/workflows/skills.yml`, `.githooks/pre-commit`
and `docs/pipeline.md`. Intentional differences are documented in the catalog:
`check-evidence` is local-only (full/hook, never CI, which has no eval store);
`spec-check` and `check-changed-specs` are PR-only in CI and run locally with an
explicit `--base`; the pre-commit hook is a subset without typecheck, catalog
validation, docs assurance or changed-spec enforcement; legacy `lint`/`selftest`/`typecheck`/
`boundaries` scripts remain unchanged and only `check:catalog`, `release:check`
and `docs:check` are added. CI mandates `npm run typecheck`, catalog validation,
the model-free `node scripts/check-docs-assurance.mjs` docs-assurance check
(`npm run docs:check`), and the model-free `node scripts/check-consumer-smoke.mjs`
release/consumer smoke without `continue-on-error`, and the PR-only changed-spec
step delegates to `node scripts/check-changed-specs.mjs --base "$BASE_SHA"`. The tag-triggered
`.github/workflows/release.yml` builds/verifies the deterministic archive and
uploads only a **draft** GitHub Release for human publication (no auto-publish/
auto-tag/version bump, no repository secrets or PR/fork triggers); see
[`docs/guides/release-archive.md`](docs/guides/release-archive.md). Paid/behavioural
evals stay local-only and are never catalog checks or CI gates.

Current inventory: **18 skills**, **137 eval cases** (135 runnable, 2 manual;
135 staged fixtures), and **17 case-bearing skills** in the coverage table.
The behavioral harness is deliberately frozen: new assertions are not added
without evidence, and paid/model runs stay local and explicit.

### Behavioral evidence

Behavioral cells are published only with their run directories and clean-draw
counts; one to four draws are screening, five or more clean draws per arm are
evidence. The full inventory is [`docs/evals/coverage.md`](docs/evals/coverage.md).
Examples of recorded cells, quoted with their scope (not aggregate scores):

| Case | With capability | Control | What it says |
| --- | --- | --- | --- |
| `python-luminary` #10 | 5/5 | 0/5 | Separator on the recorded codebase-analysis runs; earlier retained micro-fix cases did not separate |
| `bootstrap-project-harness` #15 | 4/5 | 0/5 | Separator after the corrected oracle; other bootstrap cells are unresolved or history as recorded |
| `capture-idea` #1 | 5/5 | 1/5 | Separator on preserving an unprocessed inbox note |
| `python-luminary` #9 | 1/3 | 3/3 | Recorded regression; not hidden by the #10 result |
| `rust-luminary` #6 (retired) | 5/5 | 5/5 | Non-discriminator; case retired |

No table above is a general performance claim: cells vary by model, skill
version, oracle and date, and the coverage page records stale, unresolved and
withdrawn measurements. Paid evaluations require explicit budget approval and
are never run by CI or by the model-free commands.

### Assertions

Every filesystem assertion kind takes a glob (`*` inside a segment, `**` across
segments), and a pattern matching nothing fails. The closed list lives in
`scripts/lib/evals/assertions.mjs` and is expected here by
[`CONTRIBUTING.md`](CONTRIBUTING.md).

| kind | passes when |
| --- | --- |
| `file` / `dir` | at least one file / directory matches |
| `nofile` / `nodir` | nothing matches |
| `filematch` | a matching file's content matches the regex |
| `unchanged` / `changed` | every match is identical / different from staging |
| `reply` / `noreply` | the assistant's own text matches / does not match |
| `verdict` | the reply's verdict line names the expected stance |
| `ran` / `ranpass` | a shell command matching the regex executed / exited 0 |
| `tool` / `notool` | the named tool was used / was not |
| `skill` / `notskill` | the id was loaded / was not (other skills may load) |
| `noskill` | no skill was loaded at all |

Case format, fixture rules, the eval CLI, repetitions, stopping rules, replay
and measurement workflow are documented in
[`CONTRIBUTING.md`](CONTRIBUTING.md). Evaluation artifacts live under the
legacy local store `~/.local/share/opencode/evals/`; the repository's
`docs/evals/` holds the published evidence pages.

## How it works

Peritia makes the neuro-symbolic split explicit in each capability:

1. **Semantic judgment** — the agent interprets the situation: ambiguity in a
   requirement, a design trade-off, a defect in a diff, an ownership problem in
   Rust, a domain term that needs confirmation.
2. **Symbolic contracts** — Markdown specs and prompts, ADRs, glossary/domain
   projections, review packets/findings/verdicts and evidence receipts carry
   obligations, scope, provenance and constraints. Deterministic projections
   (`spec-contract`, `implementation-contract`, `implementation-receipt`,
   `decision-frontier`, `domain-projection`) check structural conservation;
   they report `semantic_equivalence: unknown` by design.
3. **Deterministic verification** — model-free scripts and gates decide what
   can be decided: spec scope/task checks, TDD signature reading, eval corpus
   validation, fixture/staging checks, docs-sensor parity, review gate rules
   and citation/evidence checks. When evidence is stale, missing or untrusted,
   the result is unknown or incomplete, never a silent pass.

A capability can refuse. A skill that cannot refuse is just a prompt. The
project's own architecture rules (modular monolith, narrow pure kernel, pure
domain vs explicit effects, thin CLI, dependency direction, portability) are
recorded in [`docs/architecture.md`](docs/architecture.md) with the accepted
migration and kernel decisions in
[`ADR-0007`](docs/decisions/ADR-0007-modular-node-typescript-core.md) and
[`ADR-0008`](docs/decisions/ADR-0008-narrow-pure-kernel.md).

### Local CLI

`bin/peritia.mjs` is a dependency-free Node 24 ESM adapter that statically
dispatches to existing scripts without a shell, flag rewriting or JSON wrapper.
Delivered surfaces (CLI0–CLI4 read-only/plan-only plus first-run `init`/`doctor`):

- `peritia init` — explicit project profile writer for compact
  `.peritia/profile.json` (defaults OpenCode + `core`; validates flags, refuses
  existing without `--force`; writes only the project profile, never
  symlinks/global config).
- `peritia doctor` — read-only, profile-scoped project doctor reporting the
  profile's skills, host roots, readiness, shadows/duplicates and recovery while
  suppressing unrelated global skills.
- `peritia eval list|check|run|compare|inspect|economics` — model-free listing,
  staging, inspection, run-dir regression diff and economics audit; `run` and
  `compare <skill> <n>` are explicit paid/model operations.
- `peritia skill lint --root <path>`
- `peritia review packet|gate` and `peritia evidence run|audit` — assessment
  versus explicit fail-closed gate.
- `peritia spec check|contract|frontier|project`,
  `peritia implementation contract|receipt`,
  `peritia bootstrap state --json` and `peritia bootstrap rust` — read-only
  inspection/assessment; no authority or writes.
- `peritia capability list|show|doctor` and `peritia activation plan` — read-only
  capability discovery/doctor over project/global native host roots (priority
  OpenCode -> GitHub Copilot CLI -> Claude) and plan-only activation planning;
  no writes, install, installer, registry, distribution, global mutation or
  model/network calls.
- `peritia activation apply|rollback` — explicit authorized project-local writes:
  apply requires the exact plan digest plus `--yes`, writes bounded durable
  `.peritia/activation/journal.json` + preimage backup before mutation
  (same-directory temp + file fsync + atomic rename + parent-directory fsync
  where supported; fail closed before mutation otherwise), apply/rollback
  receipts and only managed links in exact project-local native roots; failure
  paths observe every transaction target and report verified recovery or
  `recovery-required` with deduplicated errors and next steps, preserving prior
  rollback ownership; rollback verifies postimage, restores/removes only applied
  managed targets, reconciles interrupted journals safely (refusing drift/
  unexpected/unreadable state with zero removals) and reports observed recovery
  on failure; repeat recovery is idempotent. Apply/rollback hold a cooperative
  exclusive project lock `.peritia/activation/lock/owner.json` (live/unreadable/
  malformed/unknown-version lock refuses exit 1 with zero writes; verified stale
  locks are reclaimed via atomic claim/recheck/restore; own token released in
  finally; plan/read-only doctor never take it) and revalidate ancestor path
  chain/target immediately before every mutation/state write/compensation
  (no-clobber create-link; fail-closed race refusals). No new recovery CLI;
  process-termination ordering relies on implemented fsync/rename semantics and
  power-loss durability is not claimed on unsupported filesystems/platforms.
  Supported lock/revalidation scope is POSIX macOS/Linux local project
  filesystems with no NFS/cross-user/distributed/global lock or sandbox/PKI
  claim and documented same-user TOCTOU residual limits. No global mutation,
  shell, model or network.

The wrapper adds no trust, approval, merge authority, cost aggregate or model
call. `bootstrap state` requires `--json` (legacy text smoke mode is
intentionally not exposed). Deferred surfaces include sync, installer, registry,
distribution, npm/tarball packaging, native adapters (#70), contextual automatic
activation (#68/#69), bootstrap plan/readiness/apply adapters and
`adr-transaction --apply` authority operations (#88 remains open). The complete
contract, root/path semantics, paid boundaries and migration map are in
[`docs/cli.md`](docs/cli.md).

### Development and evaluation harness

The repository keeps its own model-free gates and local eval harness; the
harness implementation, commands and assertion behavior are documented in
[`CONTRIBUTING.md`](CONTRIBUTING.md), evidence pages are under
[`docs/evals/`](docs/evals/) and machine-checked decisions are in
[`docs/decisions/`](docs/decisions/README.md). Historical V1/V2 specs and run
records remain under [`docs/specs/`](docs/specs/) and [`runs/`](runs/).

## Integration

Peritia is independent of any host or orchestration system. Agents that load
`SKILL.md` files can use the skills directly; the optional CLI and repository
helpers are Node 24 ESM scripts.

Host priority is **OpenCode -> GitHub Copilot CLI -> Claude Code**, with Codex
as a further documented host. Host support is claimed separately from capability
availability: in this static slice every host is documented/untested and no live
host trial evidence is claimed. Explicit project-local activation
apply/rollback, read-only capability discovery/doctor and activation plan are
available; sync, installer, registry, distribution, npm/tarball packaging,
native adapters and contextual automatic activation are `planned`/not available
in #68/#69/#70/#71.

| Host | Priority | Skills directory | Commands | Subagent | Support status |
| --- | --- | --- | --- | --- | --- |
| OpenCode | 1 | `~/.config/opencode/skills/` | `~/.config/opencode/commands/` | `~/.config/opencode/agents/` | Documented; untested |
| GitHub Copilot CLI | 2 | `~/.agents/skills/` (native) | call by name | custom agents, selected manually | Documented; untested |
| Claude Code | 3 | `~/.claude/skills/` | `~/.claude/commands/` | `~/.claude/agents/` | Documented; untested |
| Codex | — | `~/.codex/skills/` | call by name | — | Documented; untested |

- **Skills installation and activation:** run `peritia init`, read-only
  `peritia doctor`, `peritia activation plan`, explicit `peritia activation
  apply --plan-digest <digest> --yes` and `peritia activation rollback` for the
  project profile and project-local native host roots (`.opencode/skills`,
  `.github/skills`, `.claude/skills`). Apply writes a preimage backup, creates/
  replaces only managed project-local symlinks, writes an apply receipt and
  refuses unmanaged/conflict/unsafe/stale plans; rollback verifies the postimage
  and restores/removes only applied managed targets, refusing drift with no
  removals. Manual per-skill symlinks/copies remain the explicit fallback with
  destination inspection and rollback, and `git pull` updates symlinked
  installs. The host table above lists user-level roots for manual host setups;
  nothing loops over all skills, overwrites unmanaged entries or rewrites global
  config. Sync, installer, registry distribution, npm/tarball packaging (#71),
  native host adapters (#70) and contextual automatic activation (#68/#69)
  remain future work, `planned`/not available today.
- **This repository's OpenCode setup:** `.opencode/opencode.json` declares
  `"skills": ["./skills"]` so OpenCode running in this checkout sees the 18
  skills without a global copy. This is repo-local configuration, not the
  consumer activation feature.
- **Commands and subagent:** link or copy `commands/` and
  `agents/spec-reviewer.md` (or the Claude variants under `claude/`). See
  [`docs/integrations/opencode.md`](docs/integrations/opencode.md) for symlink
  details and verification.
- **Optional helpers:** skills can use repository-side helpers when a consuming
  project ships them (`scripts/spec-check.mjs`, `scripts/adr-transaction.mjs`,
  `scripts/implementation-contract.mjs`, `scripts/implementation-receipt.mjs`,
  `scripts/decision-frontier.mjs`, `scripts/domain-projection.mjs`,
  `scripts/review-packet.mjs`); their absence is a documented degradation, not
  a broken skill. Portable skill helpers never import repository paths.
- **Companion skills:** third-party skills are not redistributed. Measured
  companions are pinned in [`companion-skills.json`](companion-skills.json) with
  scope, signals, license and evidence (for example
  [`datacontract-skills`](docs/integrations/datacontract.md)); `/bootstrap`
  suggests a companion only on matching signals and asks before any install.
  Unmeasured upstream projects mentioned by templates (`graphify`,
  `impeccable`, `agent-browser`, `orchestration`, `find-skills`) are linked
  from their upstream sources, not installed automatically.

### Package identity and distribution

`package.json` currently says `"name": "agent-skills"`, `"version": "1.0.0"`,
`"private": true`, with `"bin": { "peritia": "./bin/peritia.mjs" }` and
`"engines": { "node": ">=24" }`. This is the deliberate compatibility state
recorded in [`ADR-0001`](docs/decisions/ADR-0001-peritia-identity.md):
renaming published package/command surfaces is deferred until external-consumer
evidence justifies a breaking change. The repo is the only source; there is no
registry package, global installer, marketplace distribution or claimed
published release artifact. V2.25.0 adds a deterministic Node-builtins-only
preview release archive builder/verifier and a tag-triggered **draft** GitHub
Release workflow with a human publication gate
([guide](docs/guides/release-archive.md), [evidence](docs/evals/release-archive.md)).
V2.12.0 added
pinned development-only tooling (`typescript`, `@types/node`) for the bounded
TypeScript core pilot and V2.13.0 added the pinned boundary-gate dev tooling
(`dependency-cruiser`, with `@swc/core` as its TypeScript parser); runtime
dependencies remain zero.

## Limitations

- **No blanket superiority claim.** Peritia's evidence is a set of recorded
  cases, not proof that any skill or capability improves every task. Read
  [`docs/evals/coverage.md`](docs/evals/coverage.md) for the cell, model,
  version and oracle behind a number; screening results are not evidence.
- **Draft capabilities.** `python-luminary` has partial case evidence (including
  a recorded regression at #9 and retired non-discriminating cases);
  `rust-luminary`'s rewritten corpus is declared and not measured, with an old
  case 6 non-discriminator kept as history. `experience-review` is accepted on
  declared human review and has no eval case or measured visual pass rate.
- **Proportional guarantees.** The deterministic helpers are advisory in many
  workflows: they report findings/readiness and never set spec status, grant
  approval or replace a reviewer. The review gate is fail-closed over
  caller-supplied trust and exceptions; trust is not a signature scheme.
- **Not implemented yet.** Sync, global installer, npm/registry/package
  distribution and automated publication (the preview archive builder and
  draft-release workflow exist with a human publish gate), native host adapters
  (#70), contextual automatic activation (#68/#69), the deferred bootstrap
  authority/apply CLI slice and
  bootstrap plan/readiness/apply adapters (#88), further
  architecture/kernel slices (#91 beyond the delivered dependency-cruiser
  boundary gate and parser extraction), exploratory-activity contracts
  (#92–#95), the data-engineering vertical (#72–#74), and paid capability
  comparisons (#65) remain future work. Explicit project-local activation
  apply/rollback, read-only capability discovery/doctor, activation plan, the
  plan-only profile resolver and first-run `peritia init`/`peritia doctor` are
  available through the local CLI and top-level commands.
- **Environment and cost boundaries.** Behavioral evals need `opencode` and a
  model provider and cost money; they are local, explicit and not run by CI.
  `bootstrap state` through the CLI requires `--json` because legacy text mode
  can run smoke commands; paid runs write under the legacy local store and the
  economics audit marks unavailable phases/cache telemetry `unknown` without
  inventing cost aggregation.
- **Frozen harness.** New harness mechanisms are frozen unless a measurement
  defect is proven; skills, corpora and contracts evolve on evidence. Do not
  expect a new assertion kind, CLI flag or policy engine for every request.
- **Historical records are immutable.** Superseded measurements and decisions
  stay in place with their original identifiers; corrections name the change
  rather than rewriting history.

## Roadmap

The working plan is [`docs/roadmap.md`](docs/roadmap.md) with horizon manifests
in [`docs/milestones/`](docs/milestones/README.md); issue #83 is the planning
spine. Current state:

- **Delivered through V2.11.0:** shared evidence vocabulary and economics audit,
  bounded language comparison (kept `.mjs`), portable review packet/gate,
  bootstrap observation/plan/readiness/bounded apply/operational/Rust profile,
  spec contracts and readiness, adaptive discovery, CLI0–CLI3 (including
  read-only spec/implementation/decision/domain/bootstrap inspection),
  implementation contract/receipt, decision integrity/ADRs/glossary,
  DecisionFrontier/domain projection and published evidence pages.
- **Delivered in V2.12.0 (H1 horizon, closed 2026-12-17):** reproducible
  architecture inventory and normative rules (`docs/architecture.md`),
  `ADR-0007` (Node 24 ESM with incremental strict TypeScript for new shared
  domain logic), the bounded `tdd-signature` TypeScript pilot, and this
  consumer-oriented documentation plus static
  [`docs/capabilities.md`](docs/capabilities.md). No blanket migration or
  runtime dependency was added.
- **Delivered in V2.13.0 (horizon closed 2026-12-17):** pinned
  `dependency-cruiser` boundary gate wired into lint/CI/pre-commit and the first
  narrow pure-kernel slice (`src/kernel/contracts/markdown.ts` behind the legacy
  `speccheck.mjs` re-export, removing five boundary exceptions), with
  parity/purity/import-budget evidence
  ([`docs/evals/architecture-boundaries.md`](docs/evals/architecture-boundaries.md),
  [`docs/evals/architecture-kernel.md`](docs/evals/architecture-kernel.md)).
- **Delivered in V2.14.0 (horizon closed 2026-12-17):** developer experience
  and intent capture — micro-decision-first discovery (#97), proposal-only
  capture/handoff with persistence/apply still open under #98/#88, minimal
  shared evaluation/promotion protocol slice (#65 coordination), and model-free
  discovery DX evaluation/dogfooding (#99; live comparison budget-gated)
  (SPEC-0157–SPEC-0160 shipped).
- **Delivered in V2.15.0 (horizon closed 2026-12-17):** adoption, onboarding
  and static capability transparency — per-Engineering-capability claim tables
  with availability vs evidence maturity and a model-free claim/inventory check
  (#101 static), three-fixture activation trial comparing manual symlinks,
  Skillshare and Vercel Skills across priority hosts (decision: retain manual
  baseline; #68), and measured existing-repo `find-blind-spots` onboarding with
  updated getting-started guide across OpenCode -> GitHub Copilot CLI -> Claude
  with bounded live sessions and honest limitations (#100; SPEC-0161–SPEC-0163
  shipped).
- **Delivered in V2.16.0 (horizon closed 2026-12-17):** capability discovery
  and contextual composition — `.peritia/profile.json` v1 model, minimal
  `core`/`python`/`rust` examples and pure deterministic resolver/planner with
  native priority-host project roots, distinct installed/enabled/discoverable/
  ready/required states and plan-only idempotence (#69), plus thin read-only
  CLI4 `peritia capability list|show|doctor` and `peritia activation plan`
  with truthful static availability claims (#89; #101 read-only discovery).
  Apply/sync, installer, registry and distribution remain planned; #70 remains
  conditional/later.
- **Delivered in V2.17.0 (horizon closed 2026-12-17):** verified engineering —
  bounded architecture/documentation assurance slice using existing audit
  skills and dependency-cruiser `kernel-inward-only` binding (#42), evolutionary
  gate lifecycle with a measured unapplied Peritia proposal (#52), and frozen
  ambiguous-feature journey protocol plus reproducible model-free E1
  walkthrough/consumer guide (#102; live baseline-vs-Peritia screens remain
  budget-gated). Broader #42 EKC, #52 applied gate evolution and #102 live
  outcome screens remain open.
- **Delivered in V2.18.0 (horizon closed 2026-12-17):** exploratory engineering
  — exploratory activity contracts and adaptive routing over existing
  capabilities (#92), portable experiment contract with pure model-free
  structural verifier/fixtures and local comparison/overhead evidence (#93),
  and exploration disposition/promotion protocol with model-free fixtures and
  rejection/durable-gate proof (#94; SPEC-0169–SPEC-0171 shipped). `#95`
  comparative/live evaluation remains deferred pending an authorized consumer/
  budget; no new skill/runner/duplicate store/paid draw.
- **Delivered in V2.19.0 (horizon closed 2026-12-17):** first-run installation
  experience — explicit non-interactive `peritia init` (compact
  `.peritia/profile.json` writer with OpenCode+core defaults, validation,
  refusal/force and symlink-safe project-only writes), project-focused read-only
  `peritia doctor` (profile-scoped skills/hosts/shadows/readiness/recovery with
  unrelated global skills suppressed), plus refreshed README/getting-started/
  CLI/capability docs and transparency checks; evidence is in
  [`docs/evals/first-run.md`](docs/evals/first-run.md) (SPEC-0172 shipped).
  Apply/rollback, installer, release tarball/npm/registry publication and
  distribution remain later slices.
- **Delivered in V2.20.0 (horizon closed 2026-12-17):** evidence integrity —
  explicit enforced review boundary with protected local observation/handover,
  producer provenance classification, caller authority, expiry/time rules and
  documented assessment vs enforced exits (ADR-0009; #107 I1/I2/I5), caller/
  observed evidence relevance and semantic support with evidence schema/runtime
  parity and immutable-parent lineage (#107 I3/I6), and hardened review
  collector paths/read failures/fingerprints/effect boundaries (#107 I4;
  SPEC-0173–SPEC-0175 shipped). `#106` schema/typing inventory remains open; no
  PKI/sandbox/new dependency/schema version migration/frozen-artifact rewrite/
  paid draw.
- **Delivered in V2.22.0 (horizon closed 2026-12-18):** architecture/schema
  typing baseline and tooling spike — read-only inventory of every published
  evidence/contract family, validators/owners, schema/TS status, gaps and
  proposed compatibility/ownership policy incl. activation decomposition
  candidate (#106 first slice), plus measured A/B/C schema-tooling and canonical
  JSON/JCS comparison on frozen fixtures with decision matrix and no-adopt
  recommendation/draft ADR direction (#108); no dependency
  adoption/contract/schema migration/package/policy change (SPEC-0177–SPEC-0178
  shipped).
- **Delivered in V2.23.0 (horizon closed 2026-12-18):** activation recovery
  integrity and production check catalog/CI — observed post-compensation
  verification and truthful verified-restoration vs `recovery-required`
  reporting for failed apply/rollback without false reversion claims, preserving
  v1 receipts/backups and normal CLI 0/1/2/drift/plan parity (#109 slices A–B;
  SPEC-0179), plus one static data-only model-free check catalog/parity
  validator with mandatory CI typecheck/catalog validation and NUL-safe
  explicit-base changed-spec enforcement (#110 slice 1; SPEC-0180). At V2.23.0
  that slice had no durable journal/locks/new recovery CLI, new runner/
  dependency/lockfile/extra CI jobs/security/coverage ratchets or policy
  change; the bounded durable journal and read-only recovery status arrived in
  the V2.24.0 horizon below.
- **Delivered in V2.24.0 (horizon closed 2026-12-18):** security baseline and
  activation crash-safety — threat model/risk register and honest SECURITY
  policy, minimal-permission SHA-pinned fork-safe workflow hardening with pure
  workflow-security validator and dev-dependency supply-chain policy (#111
  first slice; SPEC-0181); bounded durable activation journal/preimage+fsync
  ordering, prior rollback ownership, existing-CLI refusal/reconciliation/
  repeated recovery, v1/version compatibility, read-only doctor recovery
  status, runbook/state diagrams and V2.23 fidelity fixes (#109 slices C+E;
  SPEC-0182); cooperative per-project exclusive lock/transition guard/
  stale-lock safety, immediate path-chain/target revalidation/no-clobber and
  race hardening with real-subprocess tests (#109 slice D; SPEC-0183). No new
  dependency/lockfile, GitHub admin/security settings, new CI jobs/scanners,
  DB/daemon/network/global lock, sandbox/PKI claim, global mutation, policy/CI
  change, paid draw or tag.
- **Delivered in V2.25.0 (horizon closed 2026-12-18):** portable release
  readiness — deterministic Node-builtins-only release archive with explicit
  runtime allowlist/public-CLI import closure, normalized safe tar+gzip,
  manifest/SHA-256 checksums, byte-identical rebuild, tag/package/CHANGELOG
  validation, fail-closed artifact-security/tamper/path/mode/order/gzip-limit
  verification (SPEC-0184; #71/#110 consumer smoke/#111 release-artifact
  security first slices), clean-consumer smoke from extracted archive and fresh
  no-dev-deps checkout, mandatory validate-job `release:check` with catalog
  parity (14 checks/4 profiles/7 differences at that horizon; 15 with SPEC-0186),
  and tag-triggered `v*` draft
  GitHub Release workflow uploading archive/checksum/CHANGELOG notes for human
  publication (no auto-publish/tag/version bump, npm/registry/installer/
  binaries/typed-core replacement, secrets, signing/PKI or new dependency);
  plus model-free quality-attribute baseline protocol and measured raw-sample
  baselines report/JSON (65 scenarios: 60 measured/4 unmeasured/1 unsupported,
  5 advisory budgets pending human approval/notEnforced) validated by a
  deterministic cross-check test (SPEC-0185; #116 first slice; no runner/
  dashboard/CI threshold/paid-model/production-certification claim). Reviewer
  cycles caught archive allowlist/decompression/mode/boundary/doc and baseline
  count/drift issues before approval; draft workflow/live publication/GitHub
  admin protections remain unobserved.
- **Active horizon V2.26.0 (public docs and contributor experience):**
  `SPEC-0186` adds canonical baseline diagrams D1/D2/D3/D5 with registry,
  minimal README/owner links and truthful service-blueprint drift fixes plus
  pure dependency-free docs-assurance checks (`docs:check` mandatory
  validate-job step/catalog parity, 15 checks/4 profiles/7 differences) for
  links/anchors/registry/SVG/Mermaid/claim fixtures (#114 slice A); `SPEC-0187`
  (depends 0186) reorganizes
  CONTRIBUTING around actual commands/clean-checkout/TDD-contract-PR practice
  and contributor paths, keeps AGENTS a short external-vs-internal router, and
  adds SUPPORT/CODE_OF_CONDUCT/GitHub issue+PR templates with honest
  solo-maintainer routes/no invented contacts-SLA/no secrets (#115);
  `SPEC-0188` (depends 0186+0187) delivers a concise accessible README landing
  page with verified Try-it snippets/D1 link/capability map/honest evidence-
  limits/navigation, relocates detailed history to canonical owners with
  backlinks/provenance, fixes stale contradictions and records before/after
  findability/render/snippet evidence (#113). No docs site/framework/renderer/
  deps, D4/D6-D11, architecture/CLI/contract/behavior change, new policy
  layer/agents, invented contact/SLA/release claim, history rewrite, global
  mutation, paid draw or tag.
- **Next progression (pending horizon activation):** remaining #114 D4 context
  map after #112/TASK-204 and D6–D11 diagram/assurance slices; remaining #110
  CI multi-job/matrix/coverage/lint/rulesets follow-ups; remaining #111
  supply-chain/advisory/scanning/security-regression/admin slices; #112
  read-only architecture/readiness assessment; TASK-203 strict TypeScript
  target/ADR-0007 evolution/migration inventory; TASK-204 DDD/interfaces/
  quality scenarios/activation decomposition gate (TASK-202 unadopted);
  #117–#119 evidence lifecycle/store/discovery/bundles; remaining #71 published-
  release/live workflow observation/admin protection/typed-core decision and
  #70 adapters; deferred optional tool mini-spikes, #42 EKC, #52 applied
  gates, #102 live outcomes, #91 architecture/kernel, #88 authority/apply and
  #72–#74 data vertical. A new horizon requires a separate human policy
  commit.

Release horizons are recorded in [`docs/roadmap.md`](docs/roadmap.md) and
[`docs/strategy/v2/reconciliation.md`](docs/strategy/v2/reconciliation.md).
This is a working repository, not a promise that every open issue ships.

## Documentation

- [Documentation map](docs/README.md)
- [Getting started](docs/guides/getting-started.md) and [use cases](docs/guides/use-cases/README.md)
- [Product vision](docs/product/vision.md), [principles](docs/product/principles.md), [service blueprint](docs/product/service-blueprint.md) and the [diagram registry](docs/diagrams/README.md) with the canonical [D1 product model](docs/diagrams/product-model.svg)
- [Capability value sheets](docs/capabilities.md), [architecture](docs/architecture.md), [glossary](docs/glossary.md) and [CLI contract](docs/cli.md)
- [Decisions](docs/decisions/README.md), [roadmap](docs/roadmap.md) and [V2 reconciliation](docs/strategy/v2/reconciliation.md)
- [Security policy](SECURITY.md), [threat model](docs/security/threat-model.md) and [security baseline evidence](docs/evals/security-baseline.md)

## Security

Security reporting is separate from feature and bug support. Do not put
vulnerability details, credentials, real user data or private paths in public
issues or fixtures; see [SECURITY.md](SECURITY.md) for supported versions (no
npm package, registry release, global installer or published artifact is
claimed; a preview deterministic archive builder and draft-release workflow
exist with checksum/manifest verification and a human publication gate — #71)
and the verified or documented reporting route. The
[release archive guide](docs/guides/release-archive.md) and
[release archive evidence](docs/evals/release-archive.md) document archive
content/verification/limits. The
[threat model and risk register](docs/security/threat-model.md)
records assets, actors, entrypoints, the trust-boundary diagram, ADR-0009
authority/provenance separation, explicit same-user/no-sandbox/no-PKI limits,
the four-devDependency supply-chain policy and the #117–#119
publication/retention constraints.

CI hardening and tests are part of this baseline: `.github/workflows/skills.yml`
uses top-level `permissions: contents: read`, commit-SHA-pinned
`actions/checkout`/`actions/setup-node` with readable version comments,
`pull_request` (not `pull_request_target`), no repository secrets and no
credential-persisting checkout, while preserving every mandatory validate
step. The pure validator and negative/positive fixtures live in
[`scripts/lib/workflow-security.mjs`](scripts/lib/workflow-security.mjs) and
[`scripts/lib/workflow-security.test.mjs`](scripts/lib/workflow-security.test.mjs);
model-free commands, observed results, verified vs human admin follow-ups and
residual risks are recorded in
[`docs/evals/security-baseline.md`](docs/evals/security-baseline.md).

## Contributing

Start with [`CONTRIBUTING.md`](CONTRIBUTING.md): it covers layout, adding a
skill or eval case, the eval CLI, measuring, and the model-free gate list. Run
the checks locally before opening a change:

```sh
npm ci --ignore-scripts --no-audit --no-fund
node scripts/validate-skills.mjs --root skills
npm run boundaries
node scripts/eval.mjs check --root skills
node --test scripts/lib/evals/*.test.mjs
node --test scripts/lib/*.test.mjs
node --test skills/bootstrap-project-harness/scripts/*.test.mjs
node scripts/check-sensor-parity.mjs
node scripts/check-evidence.mjs
node scripts/check-catalog.mjs
node scripts/check-consumer-smoke.mjs
node scripts/check-changed-specs.mjs --base <ref>
node scripts/spec-check.mjs --spec docs/specs/active/<spec>.md
```

With the pinned development tooling installed (`npm ci`), `npm run boundaries`
enforces the architecture boundary rules (`.dependency-cruiser.mjs`, ADR-0008)
and `npm run typecheck` checks the typed core; CI also mandates `npm run
typecheck`, `node scripts/check-catalog.mjs` and the model-free
`node scripts/check-consumer-smoke.mjs` release/consumer smoke without
`continue-on-error`, and the PR-only changed-spec step delegates to
`node scripts/check-changed-specs.mjs --base "$BASE_SHA"`.
`npm run release:check` aliases the consumer smoke; the release archive and
draft workflow are documented in
[`docs/guides/release-archive.md`](docs/guides/release-archive.md). `node scripts/check-catalog.mjs` (`npm run check:catalog`)
is the parity validator for the single static catalog in
`scripts/lib/check-catalog.mjs` (argv, profiles `fast`/`full`/`ci`/`hook`,
required/advisory, prerequisites, effects, timeouts, exit semantics, skip rules,
owner and intentional differences); `check-evidence` stays local-only
(full/hook), `spec-check` stays PR-only in CI, the hook is a documented subset,
and paid/behavioural evals remain local-only. The repository keeps its own policy in
[`docs/pipeline.md`](docs/pipeline.md); historical specs and evidence remain
under [`docs/specs/`](docs/specs/) and [`docs/evals/`](docs/evals/). Material
decisions live in [`docs/decisions/`](docs/decisions/README.md), and the
architecture rules for the codebase are in
[`docs/architecture.md`](docs/architecture.md).

## License

MIT — see [LICENSE](LICENSE).
