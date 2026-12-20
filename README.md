# Peritia

**Knowledge into capability. Capability into evidence.**

Peritia (formerly `agent-skills`) is a portable, composable, neuro-symbolic local capability library for AI agents: Agent Skills, deterministic tools, symbolic contracts and empirical evidence. It is not an agent host, an orchestrator or a mandatory full product-development process.

[![skills workflow](https://github.com/ricardowendell/peritia/actions/workflows/skills.yml/badge.svg)](https://github.com/ricardowendell/peritia/actions/workflows/skills.yml)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node 24+](https://img.shields.io/badge/node-%3E%3D24-339933.svg)](docs/guides/getting-started.md#priority-hosts)

Jump to [Try it in five minutes](#try-it-in-five-minutes), [How it works](#how-it-works), [Capabilities](#capabilities), [Evidence and limitations](#evidence-and-limitations) or [Documentation](#documentation). Package metadata reports `agent-skills@1.1.0-preview.1` (`private: true`) and keeps the `agent-skills` name for compatibility ([ADR-0001](docs/decisions/ADR-0001-peritia-identity.md)); no published npm/registry package or release artifact exists — see [package identity and distribution](#package-identity-and-distribution).

## Why Peritia

Agents write code quickly but can build the wrong thing, lose decisions across sessions, or claim a change works without evidence. Peritia gives them focused engineering capabilities with explicit boundaries:

- **Build the right thing.** Discovery challenges assumptions through grounded questions before coding.
- **Preserve intent.** Capture, specs, prompts, ADRs and glossary provenance keep decisions, requirements and rationale from discovery through review.
- **Build it correctly.** Deterministic contracts and checks verify scope, invariants, evidence citations and review-gate rules; missing, stale or semantic facts stay unknown or incomplete, never a silent pass.
- **Experiment and learn.** Prototypes and exploratory work use proportionate ceremony, an explicit experiment contract and a recorded disposition.

Example: for "save drafts automatically and restore them after refresh", `find-blind-spots` inspects the repository and asks one material question (ownership, conflict or expiration) before proposing changes; the decision then travels through a spec prompt and implementation receipt, and a review gate can refuse stale or untrusted evidence.

Deterministic conformance is not an outcome guarantee: fixtures prove a contract on recorded cases, not that every task gets a better result. Ceremony is proportional (a clear one-line fix needs no full spec/ADR trail) while applicable checks, security and caller authority are never skipped. Peritia does not replace your host, orchestration system or development process.

## How it works

![D1: Peritia product model — human intent and authority through symbolic contracts, applicable checks and evidence to a caller decision and feedback](docs/diagrams/product-model.svg)

Canonical **D1 product model** ([editable SVG](docs/diagrams/product-model.svg); [diagram registry and accessible text](docs/diagrams/README.md#d1-accessible-text-equivalent)):

1. **Human intent and authority** — goal, scope, trusted authority and approvals start here; tools receive no authority.
2. **Agent knowledge and symbolic contracts** — skills and judgment plus specs, ADRs, glossary and review/evidence contracts carrying obligations, scope and provenance (without claiming semantic equivalence).
3. **Applicable checks and observations** — deterministic checks, sensors and observed execution; read-only by default. Missing, stale or unknown facts resolve to unknown or incomplete, never a silent pass.
4. **Evidence** — observations, predicate results, receipts, freshness and lineage; structural validity never grants trust or authority.
5. **Decision and feedback** — the caller decides and approves; findings feed back to intent, knowledge and checks.

A dashed optional path lets low-risk work skip optional ceremony; applicable obligations, checks, security and caller authority are never skipped. Effects are read-only by default; writes, paid/model calls and network happen only on explicit caller action. Deeper rules are in [architecture](docs/architecture.md).

## Try it in five minutes

Prerequisites: Node 24+ (`node --version`) and git. An agent host that loads `SKILL.md` is needed for the interaction step (priority OpenCode -> GitHub Copilot CLI -> Claude Code; Codex documented). No global install is required; there is no npm package or published release.

### 1. Check out and run model-free checks

```sh
git clone https://github.com/ricardowendell/peritia.git ~/src/peritia
SRC="${SRC:-$HOME/src/peritia}"
node --version                                  # Node 24+ required
node "$SRC/bin/peritia.mjs" --version           # peritia 1.1.0-preview.1 (package metadata)
node "$SRC/bin/peritia.mjs" skill lint --root "$SRC/skills"
node "$SRC/bin/peritia.mjs" eval check --root "$SRC/skills"
```

Expected: `skill lint` prints `Scanned 18 SKILL.md across 1 roots.` and `All clear.`; `eval check` prints `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged.` and `No findings.` (pre-existing unverified-target warnings go to stderr). These commands are read-only and model-free.

### 2. In your project: explicit profile write, then read-only doctor and plan

```sh
SRC="${SRC:-$HOME/src/peritia}"
node "$SRC/bin/peritia.mjs" init --project .             # explicit write: .peritia/profile.json only
node "$SRC/bin/peritia.mjs" doctor --project .           # read-only: profile readiness and activation status
node "$SRC/bin/peritia.mjs" activation plan --project .  # plan-only: prints targets and digest
```

`init` defaults to OpenCode and the `core` profile (3 skills); it writes only `<project>/.peritia/profile.json`, refuses an existing profile without `--force` and never creates symlinks or edits global config. `doctor`, `activation plan` and read-only `capability list|show|doctor` never write. Inspect the plan's exact targets and digest before continuing.

### 3. Apply only after inspecting the plan, then roll back

```sh
SRC="${SRC:-$HOME/src/peritia}"
DIGEST=$(node "$SRC/bin/peritia.mjs" activation plan --project . --json \
  | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).digest))')
node "$SRC/bin/peritia.mjs" activation apply --project . --plan-digest "$DIGEST" --yes
node "$SRC/bin/peritia.mjs" activation rollback --project .
```

`--plan-digest` takes the exact digest printed by the plan, and `--yes` explicitly authorizes the write. Apply writes only managed links inside exact project-local native roots (`.opencode/skills`, `.github/skills`, `.claude/skills`) plus `.peritia/activation/{journal,backup,receipt}.json`; wrong/stale digests, missing `--yes`, conflicts and drift are refused with exit 1 and zero writes. Rollback restores/removes only applied managed targets and refuses drift. For per-skill manual fallback, recovery and upgrade, see [activate explicitly](docs/guides/getting-started.md#activate-explicitly-authorized-apply-or-manual-fallback), [rollback, uninstall and upgrade](docs/guides/getting-started.md#rollback-uninstall-and-upgrade), the [activation recovery runbook](docs/analysis/profiles/activation-recovery.md) and [recovery evidence](docs/evals/activation-recovery.md).

### 4. First useful interaction

In an agent session that discovers the skills, ask for one repository-grounded micro-decision without writes:

```text
Use the find-blind-spots skill. Change request: "<your ambiguous request>".
Inspect this repository first. Ask me one material micro-decision before
proposing or making any change. Do not write or modify any files.
```

Expected: the host loads the skill, inspects existing files, asks one material question with a recommendation and trade-off, and writes nothing (`git status --short` stays clean). Live host behavior was not exercised by this documentation check; recorded onboarding sessions and their limits are in [onboarding adoption evidence](docs/evals/onboarding-adoption.md). On-demand skills, `/bootstrap` and the proportional `/capture` -> `/process-inbox` -> `/groom` -> `/prompt` -> `/implement` -> `/review-code` loop are in [getting started](docs/guides/getting-started.md#choose-a-first-interaction).

### 5. Local preview archive (not a published release)

There is no npm/registry package, published tarball or global installer. The
deterministic preview archive builder/verifier and safe extractor are local
maintainer tooling (Node built-ins only); one exact-pinned runtime dependency
(`commander@15.1.0`, MIT, confined to `src/cli`) is installed by `npm ci` and
included in the archive as an allowlisted runtime closure with its license and
pinned provenance. Full commands are in the [release archive guide](docs/guides/release-archive.md#commands-all-model-free).

```sh
SRC="${SRC:-$HOME/src/peritia}"
cd "$SRC" && npm ci --ignore-scripts --no-audit --no-fund
TMP=$(mktemp -d)
node "$SRC/scripts/release-archive.mjs" build --root "$SRC" --tag v1.1.0-preview.1 \
  --source-commit "$(git -C "$SRC" rev-parse HEAD)" \
  --out "$TMP/peritia-v1.1.0-preview.1.tar.gz"
node "$SRC/scripts/release-archive.mjs" verify --root "$SRC" \
  --archive "$TMP/peritia-v1.1.0-preview.1.tar.gz" --tag v1.1.0-preview.1
rm "$TMP/peritia-v1.1.0-preview.1.tar.gz" "$TMP/peritia-v1.1.0-preview.1.tar.gz.sha256" && rmdir "$TMP"
```

Expected: build reports the archive entry count and SHA-256; verify exits 0 with `formatVersion: 1`. A tag-triggered `v*` workflow uploads only a **draft** GitHub Release for human publication; nothing is published automatically.

## Capabilities

Each value sheet in [docs/capabilities.md](docs/capabilities.md) is the canonical claim: problem, when to use, judgment, symbolic constraints, deterministic verification, result, limitations, availability, evidence maturity and links. Availability and evidence maturity are separate axes. The full skill list is [skills.index.json](skills.index.json); the coverage map in [docs/capabilities.md](docs/capabilities.md#capability-and-skill-coverage-map) lists every indexed skill once.

| Service focus | Problem -> outcome | Canonical capability | One guide |
| --- | --- | --- | --- |
| Discover | Ambiguous request or plan -> grounded questions, confirmed decisions, readiness | [Engineering Discovery](docs/capabilities.md#engineering-discovery) | [Adaptive discovery](docs/guides/use-cases/adaptive-discovery.md) |
| Engineer | Decisions lost between sessions or judgment above the compiler -> obligations carried into implementation and review | [Intent Preservation](docs/capabilities.md#intent-preservation-verified-specification-and-implementation), [Engineering Expertise](docs/capabilities.md#engineering-expertise-luminaries) | [Verified change](docs/guides/use-cases/verified-change.md) |
| Assure | Unverified change, doc drift or debt -> evidence-backed review, audits and gates | [Continuous Engineering Assurance](docs/capabilities.md#continuous-engineering-assurance-verified-review-and-audits) | [Use-case guide](docs/guides/use-cases/README.md#assure) |
| Explore | Need to learn under proportionate ceremony -> model-free experiment contract, disposition and promotion | [Engineering Discovery](docs/capabilities.md#engineering-discovery) and [Intent Preservation](docs/capabilities.md#intent-preservation-verified-specification-and-implementation) composition | [Use-case guide](docs/guides/use-cases/README.md#explore) |
| Improve | Recurring friction or a drifting harness -> plan-only bootstrap, gate tightening, surveys and status | [Bootstrap and harness](docs/capabilities.md#bootstrap-and-harness-supporting-capability), [Local CLI and evaluation](docs/capabilities.md#local-cli-and-evaluation-supporting-capability) | [Use-case guide](docs/guides/use-cases/README.md#improve) |

Common starting points: name a skill on demand such as `find-blind-spots`, `review-code`, `audit-docs`, `record-decision` or `experience-review`; run `/bootstrap` for a new harness; or use the proportional `/capture` -> `/process-inbox` -> `/groom` -> `/prompt` -> `/implement` -> `/review-code` loop. Profiles (`core`, `python`, `rust`) and host support are separate from capability availability; see [getting started](docs/guides/getting-started.md) and the [use-case guide](docs/guides/use-cases/README.md).

## Evidence and limitations

Peritia separates **conformance** (does a deterministic contract do what it claims?), **behavior** (does a capability change an agent's behavior?) and **outcome** (does the engineering result improve?). Conformance is checked by model-free tests, fixtures and CLIs; behavioral evals are local, explicit and paid/model-dependent, never CI; outcome evidence is narrow and scoped to recorded cases. There is no blanket superiority, coverage or production certification claim. Current inventory: 18 indexed skills, 137 eval cases (135 runnable, 2 manual) and 17 case-bearing skills; the authoritative per-cell inventory and limits are in [evaluation coverage](docs/evals/coverage.md), the [evaluation protocol](docs/evals/evaluation-protocol.md) and the [check catalog](docs/evals/check-catalog.md).

### Limitations

- **Recorded cases only.** One to four draws are screening; five or more clean draws per arm are evidence. Cells vary by model, skill version, oracle and date, and the coverage page keeps stale, unresolved, retired and regression results (including a recorded `python-luminary` regression). Paid behavioral runs stay local and explicit.
- **Deterministic limits.** Helpers are advisory in many workflows: they report findings/readiness and never set spec status, grant merge approval or replace a reviewer. The review gate is fail-closed over caller-supplied trust and exceptions; trust is not a signature scheme, sandbox or PKI.
- **Project-local effects.** Model-free commands are read-only unless named as writes. `peritia init` writes only `.peritia/profile.json`; `activation apply`/`rollback` write only exact project-local native-root managed links and `.peritia/activation` journal/backup/receipt state after exact plan digest + `--yes`; global/personal roots, unmanaged entries and unrelated projects are never mutated. Cooperative lock/revalidation covers POSIX macOS/Linux local project filesystems; no NFS/cross-user/distributed/global lock, sandbox/PKI or power-loss guarantee on unsupported platforms is claimed, and same-user TOCTOU limits are documented.
- **Distribution and hosts.** This is a local checkout source (Node 24+, POSIX-like hosts). The deterministic preview archive builder/verifier and tag-triggered **draft** GitHub Release workflow have a human publication gate; no published release artifact, npm/registry package, published tarball, global installer, marketplace release, native host adapter (#70), sync or contextual automatic activation (#68/#69) exists; those remain `planned`/`not available`. Host support is documented in [Integration](#integration) and is separate from capability availability; Ordito is not shipped, integrated or required.
- **Draft capabilities.** `python-luminary` has partial recorded evidence (including a regression); `rust-luminary`'s rewritten corpus is declared and not measured; `experience-review` relies on declared human review with no eval case or measured visual pass rate. New harness mechanisms are frozen unless a measurement defect is proven; historical records stay in place.
- **Security.** Report vulnerabilities privately per [SECURITY.md](SECURITY.md), never in public issues or PRs; the [threat model](docs/security/threat-model.md) and [release archive evidence](docs/evals/release-archive.md) record limits.

### Assertions

Every filesystem assertion kind takes a glob (`*` inside a segment, `**` across segments), and a pattern matching nothing fails. The closed list lives in `scripts/lib/evals/assertions.mjs` and is expected here by [`CONTRIBUTING.md`](CONTRIBUTING.md).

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

Case format, fixture rules, the eval CLI, repetitions, stopping rules, replay and measurement workflow are in [`CONTRIBUTING.md`](CONTRIBUTING.md). Historical specs, run records and published evidence remain under [`docs/specs/`](docs/specs/), [`runs/`](runs/) and [`docs/evals/`](docs/evals/).

## Integration

Peritia is independent of any host or orchestration system. Host priority is **OpenCode -> GitHub Copilot CLI -> Claude Code** (Codex is a further documented host). Host support is claimed separately from capability availability and is documented/untested in this static slice; recorded onboarding sessions and limits are in [onboarding evidence](docs/evals/onboarding-adoption.md). Host setup, manual per-skill symlinks, commands/subagent and optional helpers are in [getting started](docs/guides/getting-started.md) and [OpenCode integration](docs/integrations/opencode.md).

| Host | Priority | Skills directory | Support status |
| --- | --- | --- | --- |
| OpenCode | 1 | `~/.config/opencode/skills/` | Documented; untested |
| GitHub Copilot CLI | 2 | `~/.agents/skills/` (native) | Documented; untested |
| Claude Code | 3 | `~/.claude/skills/` | Documented; untested |
| Codex | — | `~/.codex/skills/` | Documented; untested |

Skills work when a host loads `SKILL.md`; no repository layout change is required. Explicit project-local activation (`peritia init` profile, read-only `doctor`/`activation plan`, explicit authorized `activation apply`/`rollback`) writes only managed links in project-local roots; a manual per-skill symlink is the explicit fallback. Sync, installer, registry distribution, npm/tarball packaging, native adapters (#70) and contextual automatic activation (#68/#69) remain `planned`/not available.

## Package identity and distribution

`package.json` reports `agent-skills@1.1.0-preview.1` (`private: true`), keeping the `agent-skills` name for compatibility ([ADR-0001](docs/decisions/ADR-0001-peritia-identity.md)), with `bin.peritia` -> `bin/peritia.mjs` and Node `>=24`; it declares one exact-pinned runtime dependency, `commander@15.1.0` (MIT, zero transitive runtime dependencies, lockfile integrity, confined to `src/cli/**` by [ADR-0011](docs/decisions/ADR-0011-commander-cli-runtime-dependency.md) for the bounded read-only `capability list|show|doctor` CLI pilot), and pinned dev tooling that remains development-only. The preview release archive remains self-contained and offline after extraction with no npm install: it includes only the allowlisted `node_modules/commander` runtime closure (`package.json`, `index.js`, `lib/*.js`, `LICENSE`) with pinned license/integrity/provenance metadata, and the clean-consumer smoke stages the same runtime-only closure from an `npm ci` checkout without dev dependencies. The repository is the only source: no published release artifact, npm/registry package, published tarball, global installer or automated publication exists. Local preview archive build/verify/extract and the draft GitHub Release workflow with a human publication gate are documented in the [release archive guide](docs/guides/release-archive.md#package-identity-and-distribution); package identity detail and distribution status live there and in the [roadmap](docs/roadmap.md).

## Documentation

Start at the [documentation map](docs/README.md) and the [diagram registry](docs/diagrams/README.md).

- **Tutorials / getting started:** [Getting started](docs/guides/getting-started.md), [use cases](docs/guides/use-cases/README.md), [adaptive discovery](docs/guides/use-cases/adaptive-discovery.md), [verified change](docs/guides/use-cases/verified-change.md).
- **How-to guides:** [release archive and consumer smoke](docs/guides/release-archive.md), [use-case walkthroughs](docs/guides/use-cases/README.md), [OpenCode integration](docs/integrations/opencode.md).
- **Reference:** [CLI contract](docs/cli.md) (commands, flags, exits), [capability value sheets](docs/capabilities.md), [glossary](docs/glossary.md), [evidence contract](contracts/evidence/README.md), [evidence lifecycle guide](docs/guides/evidence-lifecycle.md), [check catalog](docs/evals/check-catalog.md), [package identity](docs/guides/release-archive.md#package-identity-and-distribution).
- **Explanation:** [architecture rules](docs/architecture.md), [evaluation coverage](docs/evals/coverage.md), [evaluation protocol](docs/evals/evaluation-protocol.md), [product vision](docs/product/vision.md), [principles](docs/product/principles.md), [service blueprint](docs/product/service-blueprint.md), [decisions](docs/decisions/README.md).
- **Contributing and support:** [CONTRIBUTING.md](CONTRIBUTING.md), [SUPPORT.md](SUPPORT.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), [SECURITY.md](SECURITY.md).
- **Release notes and roadmap:** [roadmap](docs/roadmap.md), [horizon catalog](docs/milestones/README.md), [CHANGELOG.md](CHANGELOG.md).

## Contributing, support and license

Start with [CONTRIBUTING.md](CONTRIBUTING.md) for the clean-checkout path, actual model-free commands, contributor paths and PR expectations; the public contributor path needs no paid/model credentials or private backlog artifacts. Use [SUPPORT.md](SUPPORT.md) for best-effort help and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) for collaboration expectations; report vulnerabilities privately per [SECURITY.md](SECURITY.md). The [roadmap](docs/roadmap.md) lists delivery order (horizons are plans, not release promises).

MIT — see [LICENSE](LICENSE).
