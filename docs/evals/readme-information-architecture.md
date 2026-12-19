# README information architecture and consumer documentation evidence (SPEC-0188 / #113)

Model-free evidence for the `V2.26.0` README redesign and consumer documentation
information architecture. The implementation rewrote [`README.md`](../../README.md)
into a concise accessible landing page, relocated its detailed history/reference
material into existing canonical owners with backlinks and provenance, fixed
stale V2.18/V2.21/CLI4/availability/distribution wording, and verified every
copyable README shell snippet in a disposable project/copy with isolated HOME.
No docs site/framework/static-site generator/theme/dependency/Mermaid renderer/
image generation/runtime/dev dependency/lockfile/package script/CI workflow/
policy change or new duplicate documentation set was added. The 9 declared
files are changed; `docs/README.md` was not edited (its current-state/owner-map
update is V2.26.0 closure bookkeeping).

Environment: macOS arm64 (`Darwin 27.2.0`), Node `v24.22.3` (explicit binary
under isolated HOME), npm `11.19.1`, package `agent-skills@1.0.0`, base commit
`74d8d2c5e4b61f291e4fba5f8438e3b192843b76` on branch
`pdlc/SPEC-0188-readme-and-consumer-documentation-information-architecture`.
All checks were model-free; no paid/model/network behavioral draw, release tag,
push or global/user/real-project mutation occurred.

## Before/after README size and headings

Measured with `node` over `git show 74d8d2c:README.md` (before) and the final
file (after), plus `wc -l -c README.md` for 895 lines / 60,403 bytes before and
187 lines / 21,170 bytes after. Headings are Markdown heading lines outside
fenced code blocks: the before README has 21 such headings (a raw `grep '^#'`
count of 23 also includes two `#` shell-comment lines inside the Try-it code
fence, which are not Markdown headings), and the after README has 17, matching
the lists below.

| Measure | Before | After |
| --- | --- | --- |
| Lines | 895 | 187 (target ~150–220) |
| Bytes | 60,403 | 21,170 |
| Words | 6,978 | 2,374 |
| Markdown links | 84 | 92 |
| External links (advisory, not fetched) | 2 | 3 |
| Fenced blocks | 6 | 5 (4 `sh`, 1 `text`) |
| Markdown headings (outside fences) | 21 | 17 |

Before headings: `# Peritia`, `## Why Peritia?`, `## Try it in 5 minutes`,
`## Use cases`, `## Capabilities`, `### Skills shipped`, `## Evidence`,
`### Model-free evidence`, `### Behavioral evidence`, `### Assertions`,
`## How it works`, `### Local CLI`, `### Development and evaluation harness`,
`## Integration`, `### Package identity and distribution`, `## Limitations`,
`## Roadmap`, `## Documentation`, `## Security`, `## Contributing`,
`## License`.

After headings: `# Peritia`, `## Why Peritia`, `## How it works`,
`## Try it in five minutes`, `### 1. Check out and run model-free checks`,
`### 2. In your project: explicit profile write, then read-only doctor and plan`,
`### 3. Apply only after inspecting the plan, then roll back`,
`### 4. First useful interaction`,
`### 5. Local preview archive (not a published release)`, `## Capabilities`,
`## Evidence and limitations`, `### Limitations`, `### Assertions`,
`## Integration`, `## Package identity and distribution`, `## Documentation`,
`## Contributing, support and license`.

Preserved anchors/backlinks required by other canonical docs:
`README.md#peritia` (H1), `README.md#capabilities` (`## Capabilities`),
`README.md#how-it-works` (D1 registry model reference),
`README.md#integration` (service blueprint/capabilities host table),
`README.md#package-identity-and-distribution` (CONTRIBUTING),
`README.md#limitations` (`### Limitations`; SECURITY and CONTRIBUTING), and
`README.md#assertions` (`### Assertions`; CONTRIBUTING and
`docs/analysis/ui-corpus/README.md`). The assertion kind table remains in
README because `scripts/lib/evals/kinds.test.mjs` parses `### Assertions`
against `scripts/lib/evals/kinds.mjs`; it is not deleted or duplicated.

## Relocation and provenance

| Former README detail | Canonical owner now | Preserved backlink/provenance |
| --- | --- | --- |
| Use-case table and 18-skill trigger map | [`docs/guides/use-cases/README.md`](../guides/use-cases/README.md) | Intro states it holds the detailed journey/status and skill-trigger map relocated from the former README and links back to `README#capabilities`; README links one guide per Discover/Engineer/Assure/Explore/Improve row. |
| Detailed installation/activation, manual per-skill symlink fallback, rollback/uninstall/upgrade, host integration, optional helpers/companions and first-interaction workflow | [`docs/guides/getting-started.md`](../guides/getting-started.md) | Intro states detailed first-run/host/fallback/first-interaction notes relocated from the former README; README links `#activate-explicitly-authorized-apply-or-manual-fallback`, `#rollback-uninstall-and-upgrade` and `#choose-a-first-interaction`. |
| Package identity (`agent-skills@1.0.0`, `private: true`, ADR-0001, dev-only tooling timeline, no registry/installer/published artifact) | [`docs/guides/release-archive.md`](../guides/release-archive.md#package-identity-and-distribution) new `## Package identity and distribution` section | Section states relocation from README and links back; README keeps the summary and links the section. |
| Detailed CLI surface/authority/paid-vs-read-only summary | [`docs/cli.md`](../cli.md) | Added provenance note that the former README CLI summary lives in the canonical contract; README links `docs/cli.md` as reference. |
| Long capability/availability/evidence table text | [`docs/capabilities.md`](../capabilities.md) | Intro notes README is the compact route and this page is the canonical owner for detailed claims relocated/deduplicated from README; existing `README#integration` host link retained. |
| Detailed delivered-horizons history/roadmap ledger | [`docs/roadmap.md`](../roadmap.md) | "How this page is maintained" records that the former README delivered-horizons ledger lives here with README keeping a one-sentence non-release-promise pointer; V2.26.0 status updated to implemented slices with closure bookkeeping pending. |
| Model-free/behavioral evidence inventory and development harness detail | Existing canonical owners [`docs/evals/coverage.md`](coverage.md), [`docs/evals/evaluation-protocol.md`](evaluation-protocol.md), [`docs/evals/check-catalog.md`](check-catalog.md) and [`CONTRIBUTING.md`](../../CONTRIBUTING.md) | README now summarizes honestly and links these owners; no history or published evidence page was rewritten. |

## Contradiction and availability fixes

- **V2.18 Explore:** `docs/guides/use-cases/README.md` previously said
  "Exploratory engineering | Dedicated contracts planned". It now records the
  delivered V2.18.0 model-free exploratory activity routing, portable
  `ExperimentContract` structural verifier/fixtures and disposition/promotion
  protocol with `current` deterministic evidence and `inconclusive` composition
  outcome, while `#95` comparative/live evaluation remains deferred and
  budget-gated, with no measured live outcome.
- **V2.21/CLI4 wording:** `docs/cli.md` retitled the CLI4 heading from
  "CLI4 read-only capability commands" to "CLI4 capability discovery, activation
  plan and apply/rollback commands", clarified the status as the CLI4 capability
  slice (V2.16) plus the explicit authorized project-local activation
  apply/rollback slice (V2.21), and separated read-only/plan-only commands from
  the explicit project-local write slice in the shape and read-only/model-free
  paragraphs.
- **Availability and CLI4 in capabilities:** `docs/capabilities.md` now says
  `CLI0–CLI3 read-only commands and CLI4 read-only capability discovery/doctor
  and activation plan` plus explicit project-local activation apply/rollback,
  rather than the former blanket wording that treated the whole CLI4 range as
  read-only in the intro, Local CLI
  coverage row, Local CLI consumer claim Availability and limitations text.
- **Distribution/V2.25:** README, `docs/guides/release-archive.md` and
  `docs/capabilities.md` consistently describe a local checkout plus deterministic
  preview archive builder/verifier and tag-triggered **draft** GitHub Release
  workflow with a human publication gate; no published artifact, npm/registry
  package, published tarball, global installer or automatic publication is
  claimed. The package identity section records the V2.12/V2.13 dev-only tooling
  and V2.25 archive status truthfully.
- **V2.26.0 roadmap status:** `docs/roadmap.md` records SPEC-0186–SPEC-0188 as
  implemented on 2026-12-18 with closure bookkeeping/merge pending, not as a
  closed horizon or release. `docs/README.md` is unchanged (deferred SPEC-0036
  claim); README and roadmap mark its current-state update as closure
  bookkeeping. `docs/product/service-blueprint.md` was already corrected by
  SPEC-0186 for V2.18/V2.21 drift and was not edited.

## Claim-owner matrix

| Claim area | Canonical owner | Checked by |
| --- | --- | --- |
| Product conceptual model / diagram accessibility | [`docs/diagrams/README.md`](../diagrams/README.md) D1 and [`product-model.svg`](../diagrams/product-model.svg) | `node scripts/check-docs-assurance.mjs` (registry, SVG, anchors) |
| Capability problem/outcome/judgment/constraints/verification/result | [`docs/capabilities.md`](../capabilities.md) value sheets | `node scripts/check-capability-transparency.mjs`, catalog/tests |
| Availability and evidence-maturity vocabulary | [`docs/capabilities.md`](../capabilities.md), [`docs/glossary.md`](../glossary.md) | `node scripts/check-capability-transparency.mjs` |
| CLI commands, flags, exits, effects, authority and compatibility | [`docs/cli.md`](../cli.md) | transparency command parser/relative links, docs tests |
| Host support priority and project-local activation boundary | [`README.md`](../../README.md#integration) host table, [`docs/guides/getting-started.md`](../guides/getting-started.md), [`docs/integrations/opencode.md`](../integrations/opencode.md) | transparency `checkHostOrder`, docs assurance |
| Distribution, package identity, preview archive and draft release | [`docs/guides/release-archive.md`](../guides/release-archive.md#package-identity-and-distribution), [`SECURITY.md`](../../SECURITY.md#supported-versions), [`ADR-0001`](../decisions/ADR-0001-peritia-identity.md) | docs assurance links, release archive tests/evidence |
| Release/horizon history and status | [`docs/roadmap.md`](../roadmap.md), [`docs/milestones/README.md`](../milestones/README.md), [`CHANGELOG.md`](../../CHANGELOG.md) | repo docs/tests |
| Security reporting, threat model and limits | [`SECURITY.md`](../../SECURITY.md), [`docs/security/threat-model.md`](../security/threat-model.md), [`docs/evals/security-baseline.md`](security-baseline.md) | docs assurance, security tests |
| Evidence inventory and claim limits | [`docs/evals/coverage.md`](coverage.md), [`docs/evals/evaluation-protocol.md`](evaluation-protocol.md), [`docs/decisions/README.md`](../decisions/README.md) | `node scripts/check-evidence.mjs`, full lib tests |
| Evaluation harness commands and assertion kinds | [`CONTRIBUTING.md`](../../CONTRIBUTING.md), [`README.md`](../../README.md#assertions), [`scripts/lib/evals/assertions.mjs`](../../scripts/lib/evals/assertions.mjs), [`docs/evals/check-catalog.md`](check-catalog.md) | `kinds.test.mjs`, lib tests, catalog check |
| Check catalog and CI parity | [`scripts/lib/check-catalog.mjs`](../../scripts/lib/check-catalog.mjs), [`docs/evals/check-catalog.md`](check-catalog.md), [`docs/pipeline.md`](../pipeline.md) | `node scripts/check-catalog.mjs` |
| Architecture rules / ADRs | [`docs/architecture.md`](../architecture.md), [`docs/decisions/README.md`](../decisions/README.md) | `npm run --silent boundaries`, `npx tsc --noEmit` |
| Documentation map/owner structure | [`docs/README.md`](../README.md) | Linked from README; current-state update deferred to V2.26.0 closure bookkeeping (not edited here) |

## Findability measurements and tasks

Method: model-free Node search for the first matching line in
`git show HEAD:README.md` vs the final README; task keywords are illustrative
structured queries, not human timing. Before/after line numbers:

| Task | Query terms | Before first line | After first line | Canonical destination |
| --- | --- | --- | --- | --- |
| Prerequisites | `Node 24+` / `Prerequisites` | 57 | 9 (Node 24+ badge linking getting-started `#priority-hosts`) | `docs/guides/getting-started.md` |
| Install / clone | `git clone` | 83 | 47 | getting-started; README section 1 |
| First useful result | `First useful interaction` / `find-blind-spots skill` | none explicit (first result advice spread in prose) | 80 | README section 4 + getting-started `#choose-a-first-interaction` |
| Rollback / recovery | `rollback` | 69 | 75 (command snippet; manual fallback/recovery links at 78–79) | getting-started `#rollback-uninstall-and-upgrade`, activation runbook |
| CLI reference | `docs/cli.md` | 499 | 178 | `docs/cli.md` |
| Capabilities | `docs/capabilities.md` / `## Capabilities` | 46 | 109 | `docs/capabilities.md` |
| Evidence / limits | `coverage.md` / `Evidence and limitations` / `## Limitations` | 309 | 11 (top jump link; section at 123, limitations at 127) | `docs/evals/coverage.md`, README `### Limitations` |
| Security | `SECURITY.md` | 817 | 134 | `SECURITY.md`, threat model |
| Contributing | `CONTRIBUTING.md` | 391 | 138 (assertions note; section at 183) | `CONTRIBUTING.md`, SUPPORT/CODE_OF_CONDUCT |

**Clean-room scripted path coverage (no private PDLC):** an ad-hoc model-free
Node check started from README relative links and verified for all 9 tasks that
(a) README links the canonical target, (b) the target exists, (c) it contains
the expected task keyword/heading, and (d) the path is not under
`docs/specs/active`, `backlog/`, `runs/` or `.lane/`. Observed result:
`clean-room scripted path coverage: 9/9`. This is link/keyword coverage only.
**No real external/clean-room human reader or participant was engaged;
human external validation is unverified/unobserved and no outcome is
fabricated.** An ad-hoc link check across all changed docs plus this evidence
file reported 0 broken links/anchors after this file was added; 3 external
badge/link targets are advisory (not fetched).

## Snippet verification (disposable copy, isolated HOME)

Every README shell block (4 `sh` blocks; the fifth fence is a `text` host
prompt) was exercised against a temp snapshot of the final working tree with a
local `git init`/commit inside that temp copy only and a local
`file://` clone substitute for the network `git clone` URL. Node was the
explicit `v24.22.3` binary; HOME/XDG/TMPDIR were isolated temp directories;
the temp copy, clone, project and archive temp dir were removed in a `finally`/
trap. Isolated HOME was snapshotted before/after: `isolated-home-unchanged=yes`.
The remote GitHub `git clone` over the network was **not** run; the local clone
exercises the same checkout contents and commands.

| README block | Observed model-free result |
| --- | --- |
| 1. Checkout checks | `node --version` -> `v24.22.3`; `peritia --version` -> `peritia 1.0.0`; `skill lint --root "$SRC/skills"` -> `Scanned 18 SKILL.md across 1 roots.` / `All clear.` exit 0; `eval check --root "$SRC/skills"` -> stdout `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged.` / `No findings.` exit 0, with 101 pre-existing unverified-target warning lines on stderr. |
| 2. Init / doctor / plan | `init --project .` exit 0, created only `.peritia/profile.json` (`version 1`, `extends ["core"]`, `hosts ["opencode"]`); repeating `init` without `--force` exited 1 (`profile-init: refused: ... already exists; pass --force to overwrite (no files were changed)`); `doctor --project .` exit 0; `activation plan --project .` exit 0, plan `create=3 ... conflict=0`, digest `sha256:fc93a1be…` in the disposable run. |
| 3. Authorized apply / rollback | Digest extracted from `activation plan --json`; `apply --plan-digest "$DIGEST" --yes` exit 0 status `applied`, created `.opencode/skills/{find-blind-spots,implement-from-prompt,review-code}` symlinks and `.peritia/activation/{backup,journal,receipt}.json`; `rollback --project .` exit 0 status `rolled_back` and `links-after-rollback=0`. Wrong digest (`sha256:000…`), missing `--yes` and a stale plan after creating an unmanaged `.opencode/skills/review-code/unmanaged.txt` target each exited 1 with `status: refused` / `message: refused: approval or plan validation failed; no files were changed`; project state listing was unchanged (`refusal-zero-writes=yes`). |
| 4. First useful interaction | `text` fence only (no executable shell). The prompt asks `find-blind-spots` to inspect the repo and ask one material micro-decision without writing. Live OpenCode/Copilot/Claude host discovery and behavior were **not exercised** in this model-free run; recorded onboarding evidence has its own stated limits. |
| 5. Preview archive | In the temp snapshot: `release-archive.mjs build --root "$SRC" --tag v1.0.0 --source-commit "$(git rev-parse HEAD)" --out "$TMP/peritia-v1.0.0.tar.gz"` exit 0 (`package: agent-skills@1.0.0`, `entries: 217`, deterministic SHA-256 line); `verify --archive ... --tag v1.0.0` exit 0 (`formatVersion: 1`, `entries: 217`); the snippet's explicit `rm`+`rmdir` cleanup removed `$TMP` (`archive-tmp-removed=yes`). No published artifact is claimed. |

Static safety checks: `grep -c '<sha256' README.md` = 0 (no literal placeholder
redirection; digest is extracted from the plan JSON into `DIGEST`), `rm -rf`
count = 0, and all 5 fences are balanced (`node scripts/check-docs-assurance.mjs`
and docs tests also check fence closure). No credentials/secrets/network calls
occurred; no file outside the temp dirs was mutated.

## Repository gates and observed results

All commands ran on the current worktree (after `npm ci --ignore-scripts
--no-audit --no-fund`, 51 pinned dev packages; lockfile unchanged):

| Command | Observed result |
| --- | --- |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `ok docs assurance — 6 documents, 2 SVG diagrams, 4 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-catalog.mjs` | exit 0 — `ok check catalog — 15 checks, 4 profiles, 7 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-capability-transparency.mjs` | exit 0 — `ok capability transparency — 6 documents checked` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b` |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 547`, `pass 547`, `fail 0` |
| `npx tsc --noEmit` | exit 0 — `TypeScript: No errors found` |
| `npm run --silent boundaries` | exit 0 — `no dependency violations found (129 modules, 385 dependencies cruised)` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots.` / `All clear.` |
| `npm run --silent selftest` | exit 0 — full selftest (eval check, eval harness tests, lib tests, bootstrap tests, sensor parity) |
| Ad-hoc changed-doc link/anchor validation (`validateMarkdownLinks` over README, five guides, CLI, capabilities, roadmap and this page) | exit 0 — 0 errors (before this page existed: 1 expected `docs/roadmap.md` link to this page, then 0) |
| Clean-room scripted path coverage | 9/9 tasks passed; no human external reader participant |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0188-readme-and-consumer-documentation-information-architecture.md --base 74d8d2c` | exit 0 — `contract holds` (declared files match the cumulative diff; the initial implementation commit with `--base HEAD~1` also exited 0) |
| `git diff --name-only 74d8d2c` | exactly the 9 declared files (README, five owner/guide docs + capabilities + roadmap, this evidence page, SPEC-0188) |

Existing negative fixtures were unchanged: `scripts/lib/*.test.mjs` (including
docs-assurance, capability-transparency, check-catalog and eval kinds tests)
passed 547/547; `scripts/lib/evals/*.test.mjs` and bootstrap tests passed in
selftest.

## Render review notes (observed vs unobserved)

- **Observed (model-free structure only):** Markdown heading hierarchy, fences
  (balanced, language tags), relative links and anchors, host table columns and
  priority order, badge URLs as external advisory references, SVG D1 source and
  alt text / accessible-text link, and table row structure were checked
  structurally. The README uses standard GitHub-friendly Markdown headings,
  bullets, tables, fenced code blocks, an SVG image link and one `<a id>`-free
  limitation anchor via a real `### Limitations` heading.
- **Unobserved:** actual GitHub desktop/mobile/light/dark rendering, GitHub
  Markdown preview/sanitizer behavior for the SVG image and badges, badge image
  loading (external network not fetched), mobile table wrapping/scroll, dark
  mode contrast, and dynamic GitHub anchor generation/TOC. No browser, GitHub
  renderer, screenshot or visual automation was executed, and no automated
  visual pass or pixel/accessibility conformance claim is made. These render
  dimensions remain unverified.

## Residual limitations

- The clean-room path, findability measurements and render notes are model-free
  scripted/structural checks; no independent human external reader, GitHub
  desktop/mobile/light/dark render or live host (OpenCode/Copilot/Claude)
  session was run for this slice.
- External links (GitHub workflow/badges) are advisory and were not fetched;
  no network call was made for the archive or clone check (local `file://`
  clone substitute only).
- No behavioral/paid evaluation, production certification, coverage claim,
  superiority claim, sandbox/PKI claim or release promise is made. Distribution
  remains a local checkout plus deterministic preview archive/draft-release
  human gate; no published artifact/npm/registry/tarball/global installer
  exists.
- `docs/README.md` still carries its older current-state wording until V2.26.0
  closure bookkeeping applies the SPEC-0036 deferred update; it was intentionally
  not edited here. `docs/product/service-blueprint.md` drift was already fixed
  by SPEC-0186 and is not re-edited.
- Historical specs, runs, evals, decisions and frozen artifacts were not
  rewritten; no docs site/framework/renderer/dependency/lockfile/package
  script/CI workflow/policy change was introduced, and no push/tag was made.
