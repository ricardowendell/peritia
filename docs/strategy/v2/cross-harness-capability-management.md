# Cross-harness skill and capability management

Status: proposed reference — 2026-12-15. Originally produced for `agent-skills`, now informing the Peritia V2 strategy. Complements the general capability, bootstrap, language and data extension references. Commands labeled proposed are not implemented.

## 1. Objective

Select the skills and executable capabilities available to a project without tying it to OpenCode, Claude Code, Pi or Codex. Reuse an existing skill manager for acquisition, versioning and distribution. Build only the missing project intent, resolution, readiness and host adaptation layer if experiments justify it.

Separate installation (library storage), selection (project intent), discovery (host visibility), readiness (provider works), permission (execution authority) and requirement (mandatory policy). A hidden skill is not a security sandbox. Disabling a skill cannot silently disable mandatory CI, security or verification gates.

## 2. Existing solutions and recommended first experiment

| Solution | Role | Strength | Limitation |
|---|---|---|---|
| Skillshare | CLI skill distribution and synchronization | Central library, global/project scopes, reversible toggles, target filters, symlink/copy, dry run | Verify exact installed-version semantics, host discovery and precedence |
| Vercel Skills CLI | Acquisition and package distribution | Discover and install selected skills, global/local targets, lockfiles | Installation/removal is not full capability readiness or policy |
| Native host settings | Discovery and invocation | Host-specific allowlists, manual invocation, session selection | Divergent syntax, versions and scope precedence |

Try Skillshare before writing a new installer. Keep the central source outside all auto-discovery directories; expose a small universal global set, then project-local selections. Global skills may still be discovered in a project even after local removal. Inspect actual host visibility, not just symlink layout. Project settings may be tracked for teams or machine-local for personal configuration.

Illustrative commands from prior research (check `--help` against installed release before applying):

```sh
skillshare init
skillshare disable review-code
skillshare enable review-code
skillshare sync
# within a project
skillshare init -p
skillshare disable review-code -p
skillshare sync -p
# machine-local project registration
skillshare project add ~/projects/nsdh --target opencode,claude \
  --skills-include 'rust-luminary' --skills-include 'review-code' \
  --skills-mode merge --machine-local
skillshare project sync nsdh --dry-run
```

Vercel CLI examples:

```sh
npx skills add ricardowendell/peritia --list
npx skills add ricardowendell/peritia --skill review-code groom-backlog -a opencode claude-code
npx skills list
npx skills list -g
npx skills remove review-code
```

Do not run global changes or remove pre-existing skills without explicit authorization. Begin with isolated temporary projects and copies of representative configuration.

## 3. Harness discovery and native adapters

| Host | Common global path | Common project path | Candidate mechanism |
|---|---|---|---|
| OpenCode | ~/.config/opencode/skills/ | .opencode/skills/ | Native skill permissions; version-aware |
| Claude Code | ~/.claude/skills/ | .claude/skills/ | Project skill overrides and invocation settings |
| Pi | ~/.pi/agent/skills/ | .pi/skills/ | Explicit skill paths and no automatic discovery |
| Codex | ~/.agents/skills/ | .agents/skills/ | Native discovery, installation and host support |

Paths are non-exhaustive; hosts may search shared and compatible directories, parent repositories, plugin bundles and alternate config roots. Detect host version, actual search paths and precedence; report unknown when visibility cannot be observed. Avoid writing identical copies into multiple directories where a shared directory already works.

Prior discussion identified OpenCode V2 ordered skill permission rules; verify version and schema before emitting settings. Example:

```json
{"permissions":[{"action":"skill","resource":"*","effect":"deny"},{"action":"skill","resource":"review-code","effect":"allow"}]}
```

Do not overwrite unrelated permissions or assume that an allowlist can supersede managed policy. V1 uses a different format. Claude Code candidate settings:

```json
{"skillOverrides":{"rust-luminary":"on","python-luminary":"off","bootstrap-project-harness":"user-invocable-only"}}
```

Pi candidate session command:

```sh
pi --no-skills --skill ~/skills/review-code --skill ~/skills/rust-luminary
```

Manual-only, automatic discovery, disabled and unsupported are distinct states. If an adapter cannot implement exact intent, report degraded/unknown or refuse in strict mode rather than claim success. Host examples were researched previously, not executed or freshly validated during consolidation.

## 4. Minimal architecture

```mermaid
flowchart TD
  A[Central pinned library] --> R[Deterministic resolver]
  B[Project profile and overrides] --> R
  C[Existing host inventory] --> R
  R --> P[Bounded synchronization plan]
  P --> S[Skillshare or native adapter]
  S --> V[Observed visibility and readiness]
  G[Mandatory gate policy] --> V
```

Separate distribution backend from profile resolution; do not replicate Skillshare. Bootstrap recommends initial profiles, selector resolves/materializes, tighten-harness evolves verification policy, host discovers selected resources. A future task launcher can select session-specific subsets without changing shared global state.

### Ubiquitous language

Capability ID identifies a stable operation or workflow; skill bundle is a discoverable host interface; provider implements an operation; profile is a reusable selection; selection is declared project intent; effective set is deterministic resolution; adapter maps intent to host mechanisms; receipt records observed result; gate policy defines requirements independently of visibility. Distinguish user, repository, local and session scopes, including machine-local configuration outside Git.

## 5. Project manifest

Illustrative version 1:

```yaml
version: 1
profiles: [core, rust, research]
harnesses: [opencode, claude-code, pi]
enable: [review-code, audit-code-quality]
disable: [python-luminary]
manual: [bootstrap-project-harness, tighten-harness]
```

Data modernization example:

```yaml
version: 1
profiles: [core, data-engineering, modernization, databricks]
harnesses: [opencode, claude-code]
enable: [verify-data-equivalence, plan-data-migration]
disable: [rust-luminary]
manual: [bootstrap-project-harness]
```

Data skills are proposals. Profiles compose; do not create a new profile for every combination. Candidate profiles: core, research, rust, python, frontend, data-engineering, modernization, databricks, maintenance, release. Keep profiles versioned; allow external companions with explicit source, pin, license and dependency metadata. A lock records resolved source revision/digest, not authorization to execute.

### Resolution rules

1. Read versioned manifest and catalog, reject invalid or ambiguous identifiers.
2. Expand selected profiles and explicit enables; detect cycles, conflicts and missing dependencies.
3. Apply explicit exclusions and manual-only settings. Reject contradictory explicit choices rather than silently resolve them.
4. A disabled dependency needed by an enabled capability yields a conflict; propose a change, never silently override exclusion.
5. Mandatory policy is independent: if required provider cannot run, report readiness blocked even if skill is hidden.
6. Merge allowed user/project/local/session choices with managed security policy taking precedence. Never infer additional authority from selection.
7. Produce per-host expected visibility, provider readiness and unresolved limitations. Stable ordering and canonical digest make repeat plans comparable.

The first resolver can be much simpler: union profiles plus explicit overrides and conflict diagnostics; defer graph resolution until real dependencies exist.

## 6. Proposed CLI

```sh
cap list --available
cap list --enabled
cap init
cap enable review-code
cap disable python-luminary
cap toggle rust-luminary
cap profile list
cap profile add research
cap profile remove modernization
cap sync --dry-run
cap sync --agent opencode
cap status
cap doctor
cap explain review-code
# later, optional session launcher
cap run pi --profile data-migration
```

Not existing commands. Begin with `list`, `profile`, `explain` and plan-only `sync`; reuse Skillshare for actual operations. `explain` reports selection origin, exclusions, dependencies, available providers, actual discovery, effective mode and reasons for discrepancies. JSON output for agents; text for humans. No daemon required.

Example result:

```json
{
  "capability": "verify-data-equivalence",
  "selected_by": ["modernization"],
  "installed": true,
  "visibility": {"opencode": "discoverable", "claude-code": "unknown"},
  "provider_readiness": "unknown",
  "required_for": ["migration.cutover"],
  "diagnostics": ["Target warehouse connection not verified"]
}
```

Do not claim readiness from manifest presence; run provider checks with scoped authority. A verified local DuckDB provider does not establish production warehouse access.

## 7. Safe synchronization contract

Inspect existing files, config precedence, symlinks, managed vs user-owned resources and host versions before writing. Produce bounded plan with source digests, destination paths, operation type, prior state, conflicts and deferred changes. Apply only authorized operations; recheck freshness, preserve unrelated keys, refuse unsafe symlink traversal, avoid path escape, back up managed files, never delete user-owned assets. Stage atomic replacements where feasible; on partial failure record what changed and how to recover. Re-run inventory after applying. Repeated sync with unchanged inputs produces no changes. A project-local operation must not mutate global configuration by default.

Security: package provenance and pinning; external SKILL.md and executable helpers are untrusted until reviewed; avoid implicit installation, scripts, MCP connection or permission grants. Enforce execution restrictions through credentials/sandbox/host policy, not just discovery. Redact sensitive paths or credentials in reports where needed. Multiple concurrent agent sessions must not race to change shared global links; prefer session-local selection or isolated workspaces.

## 8. Agent profiles and lifecycle

| Profile | Selected capabilities |
|---|---|
| Orchestrator | work graph, planning, status, context assembly |
| Rust worker | implementation, TDD, rust-luminary |
| Data worker | transformations, SQL, domain/contract tools |
| Reviewer | review, evidence validation, relevant assurance |
| Research worker | experiment design, hypothesis, scoring |

Profiles describe expertise and discovery, not permissions. Independent reviewer evidence remains required where policy specifies it. Bootstrap progressively suggests core/research, language, architecture, data/migration, release and reliability extensions as activities change. Keep per-task context small. Do not install everything for future hypothetical tasks.

## 9. Implementation and acceptance roadmap

| Step | Outcome | Exit criterion |
|---|---|---|
| C0 P0 | Trial Skillshare on 3 isolated representative projects | Different effective sets, reversible selection, no global side effects |
| C1 P0 | Inventory actual discovery | Detect shared paths, global leakage, duplicates and unsupported host modes |
| C2 P1 | Profile manifest and pure resolver in existing mjs/TS | Golden fixtures, deterministic plan, conflict detection |
| C3 P1 | Backend integration | Dry run matches approved actions, idempotent sync, preserve existing tools |
| C4 P2 | Native host adapters | Version-aware settings, actual visibility probes, manual-only semantics |
| C5 P2 | Session profiles | Concurrent sessions isolated, no shared mutation |
| C6 P3 | Readiness and dependency contracts | Missing provider cannot become ready; mandatory policy not bypassed |

Test matrix: project A enables a skill, B disables it; globally installed skill leaks into local discovery; duplicate names from different sources; user-owned symlink conflict; local override vs managed policy; unsupported host version; manual-only discovery; failed provider; disabled required dependency; interrupted sync; repeated sync; two concurrent sessions; malicious path; pinned source changed; no network; rollback. Use fresh temporary repositories and actual installed host versions. Record file diff, expected/observed effective set, startup latency, token/context effects, manual work and error rates. Do not build a general package manager, Rust kernel or agent orchestrator for this problem initially.

## 10. References carried forward

- https://github.com/runkids/skillshare
- https://skillshare.runkids.cc/docs/reference/commands/enable/
- https://skillshare.runkids.cc/docs/reference/commands/project/
- https://github.com/vercel-labs/skills
- https://opencode.ai/docs/skills
- https://code.claude.com/docs/en/skills

Prior research supports the candidate mechanisms; exact commands, version compatibility and cross-host behavior require local validation. No installation, configuration changes or repository edits were performed.
