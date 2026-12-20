# Contributing to Peritia

Peritia (formerly `agent-skills`) is a local-first, public-source engineering
capability library: it ships authored agent skills and the deterministic harness
that checks them. The [README](README.md) is the consumer overview, the
[documentation map](docs/README.md) leads to the canonical guides, and this
file is the contributor entry point. It starts with what an external contributor
needs to build and verify a change without private tooling, then keeps the
detailed maintainer/eval/PDLC reference below so historical guidance and
provenance links remain available.

The package identity is `agent-skills@1.1.0-preview.1` (MIT, see [`LICENSE`](LICENSE)),
with one exact-pinned runtime dependency (`commander@15.1.0`, MIT, confined to
`src/cli/**` per ADR-0011) and the pinned development tooling in
[`package.json`](package.json)/`package-lock.json`. **Status:** the project is
used from a local checkout today. There is no npm package, registry
publication, global installer, binary distribution or claimed published release
artifact; a preview deterministic release-archive builder/verifier and a
tag-triggered **draft** GitHub Release workflow exist, and only a human
publishes a draft (see [`docs/guides/release-archive.md`](docs/guides/release-archive.md),
[`SECURITY.md`](SECURITY.md) and
[`docs/evals/release-archive.md`](docs/evals/release-archive.md)).

## Prerequisites and setup

- **Node 24** (`package.json` `engines.node: ">=24"`; CI pins Node 24 on
  `ubuntu-24.04` in parallel Linux `static`, `tests` and `release` jobs behind
  one required `validate` aggregate status; locally verified on macOS arm64
  with Node `v24.22.3`). Node 24 is required for ESM, native type stripping and
  the pinned tooling; older Node versions fail or lack required features.
- **Git** (clone, base refs for changed-spec checks and pre-commit hooks).
- **One exact-pinned runtime dependency.** `commander@15.1.0` (MIT, Node
  `>=22.12.0`, zero transitive runtime dependencies, lockfile integrity) is the
  only runtime dependency, confined to `src/cli/**` by ADR-0011 and enforced by
  the `cli-library-confinement` boundary rule. Install it and the eight
  exact-pinned development dependencies (`@stryker-mutator/core`, `@swc/core`,
  `@types/node`, `dependency-cruiser`, `fast-check`, `oxlint`,
  `oxlint-tsgolint`, `typescript`) from the committed lockfile:

  ```sh
  npm ci --ignore-scripts --no-audit --no-fund
  ```

  Do not add a dependency, change the lockfile, or install a global tool for a
  contribution; the pinned runtime dependency plus dev tooling is enough for
  every model-free check. Development tooling stays dev-only and is never
  required by the extracted release archive or the runtime-only checkout.
- Optional local hook (not required for CI or a PR):

  ```sh
  git config core.hooksPath .githooks
  ```

  The hook runs the local subset and installs the pinned dependencies only
  when `node_modules/.bin/depcruise` is absent.
- **No paid or model credentials are required** for ordinary contributions or
  the model-free checks below. Behavioural evals are the only part that needs
  `opencode` and a model provider; they cost money, stay local, and are never
  CI or PR gates. If you choose to run one, have `opencode auth` configured (or
  the provider key exported): the child process inherits your environment minus
  `OPENCODE*` and `AI_AGENT`, which the runner strips so it attaches to the
  scratch dir instead of your session.

## Five-minute clean-checkout path

From a clean checkout (network is needed only to clone and install the pinned
dependencies; the remaining commands are model-free and offline):

```sh
git clone https://github.com/ricardowendell/peritia.git
cd peritia
node --version          # expect v24.x
npm ci --ignore-scripts --no-audit --no-fund
npm run lint
npm run selftest
npm run typecheck
npm run lint:code
npm run security:deps
npm run boundaries
npm run check:catalog
npm run docs:check
npm run release:check
```

Every `npm run` command above is an actual script in `package.json`. There are
no other umbrella aliases: use only the scripts declared in `package.json` or
the explicit raw commands in the table below. Do not assume a generic test or
check alias from another project exists here.

Targeted raw commands (useful while iterating; all model-free):

```sh
node scripts/validate-skills.mjs --root skills
node scripts/eval.mjs check --root skills
node --test scripts/lib/evals/*.test.mjs
node --test scripts/lib/*.test.mjs
node --test skills/bootstrap-project-harness/scripts/*.test.mjs
node scripts/check-sensor-parity.mjs
node scripts/check-docs-assurance.mjs
node scripts/check-catalog.mjs
node scripts/check-dependency-baseline.mjs
node scripts/check-consumer-smoke.mjs
node scripts/check-evidence.mjs
node scripts/check-changed-specs.mjs --base main
node scripts/spec-check.mjs --spec docs/specs/active/<slug>.md --base main
```

`node scripts/check-evidence.mjs` is local-only: it checks citations in
`docs/evals/` against your local eval store
(`~/.local/share/opencode/evals/runs/`); CI has no store, so CI omits it and a
missing store is only a warning. `node scripts/check-changed-specs.mjs --base
<ref>` is the PR-only spec-contract check; locally pass an explicit base.

## What the checks cover

| Command | What it checks | What it does not check | Effects |
| --- | --- | --- | --- |
| `npm run lint` (`node scripts/validate-skills.mjs --root skills`) | Every `SKILL.md` frontmatter, id shape, description budget, YAML quoting, consent clauses, broken symlinks and cross-tree drift. | Runtime behavior, eval quality or model output. | Read-only. |
| `npm run selftest` | `eval.mjs check` (parses/validates cases and stages fixtures), `scripts/lib/evals/*.test.mjs`, `scripts/lib/*.test.mjs` (including the dependency-baseline test/CLI), bootstrap skill script tests and JS/Python docs-check sensor parity. | Typecheck, boundaries, docs assurance, catalog parity, the standalone `security:deps` command, release smoke or local evidence citations. | Stages temporary fixtures under the OS temp directory; tests clean up their temp dirs. No model/network call. |
| `npm run typecheck` (`tsc --noEmit`) | Strict TypeScript checking over `src/**/*.ts` with the configured Node 24 NodeNext/erasable flags; no emit/build step. | Runtime behavior, legacy `.mjs` semantics or escape-hatch conventions (explicit `any`, `as`, non-null, `@ts-ignore`/`@ts-expect-error`), which are lint-enforced by `lint:code`. | Read-only. |
| `npm run lint:code` (`node scripts/check-code-lint.mjs`) | Type-aware lint-only Oxlint (`oxlint@1.98.0` + `oxlint-tsgolint@7.1.2000`, dev-only per ADR-0014) over `src/**/*.ts` with `.oxlintrc.json`: explicit `any`, non-null assertions, unsafe type assertions and `@ts-ignore`/undescribed `@ts-expect-error`; compares source-fingerprinted diagnostics to the explicit checked-in baseline (85 current findings across 16 files; historical 84/12 at `d5a10f6`) and fails closed on new, changed, stale or malformed entries, config/tool errors or missing local tool. | Formatting, auto-fix, typechecking (use `typecheck`), semantic/security analysis, runtime behavior or removal of the baselined pre-existing debt; never calls npx/network and writes nothing. Missing baselined entries still need review judgment. | Read-only; no `--fix`/`--write` or formatter. |
| `npm run security:deps` (`node scripts/check-dependency-baseline.mjs`) | Offline fail-closed dependency/lockfile policy over `package.json`, `package-lock.json` and the release-archive runtime allowlist: exact root runtime/dev pins, lockfileVersion 3 and root name/version/dependency parity, HTTPS `registry.npmjs.org` resolved URLs with `sha512-` integrity and non-empty permissive licenses, exact `commander@15.1.0` runtime closure (non-dev, matching archive metadata), dev-only dev closure, and the explicit `@swc/core` install-script allowlist. | Vulnerability/advisory scanning, SBOM generation, reachability/data-flow or legal-license analysis, dependency updates or a clean bill of health. | Read-only; no network, scanner or model call. |
| `npm run boundaries` | Dependency-cruiser rules from `.dependency-cruiser.mjs`: module layout, kernel purity/inward, dependency direction, cycles, eval-lab/skill boundaries, CLI-only Commander confinement and explicit per-edge debt exceptions (ADR-0007/ADR-0008/ADR-0011). | Semantic correctness, runtime value flow or conventions without a rule. | Read-only. |
| `npm run check:catalog` | Static check catalog integrity and parity with package scripts, the multi-job Linux CI workflow (job ownership, exact-once commands, fail-closed `validate` aggregate), pre-commit hook and pipeline gates. | It never executes any check or proves a check passes. | Read-only. |
| `npm run docs:check` (`node scripts/check-docs-assurance.mjs`) | Internal relative links, anchors and images in the six scoped canonical documents, diagram registry metadata, SVG accessibility/security, Mermaid structure and obsolete commands. External links are advisory only and are not fetched. | Historical specs/runs/evals (provenance exempt), external link health or semantic truth of prose. | Read-only. |
| `npm run release:check` (`node scripts/check-consumer-smoke.mjs`) | Deterministic allowlisted release archive build/verify (including the exact `commander@15.1.0` MIT runtime closure with pinned license/integrity/provenance), safe extraction and clean-consumer smoke under isolated HOME/project/temp and minimal PATH with no npm/global tools: extracted archive and a fresh runtime-only checkout staging the exact installed runtime closure from `npm ci` (no dev dependencies). | A live tag, GitHub workflow run, human publication or npm/registry install; an OS-level network sandbox. | Temp-write under an isolated workspace, cleaned in `finally`; no network/model call or global mutation. |
| `node --test scripts/lib/*.test.mjs` (and the evals/bootstrap globs) | Repository library, eval-harness and bootstrap-script tests, including negative/positive fixtures and the model-free Linux CI-platform workflow mutations (`scripts/lib/ci-platform.test.mjs`). | Paid behavioural evals. | Temporary fixture repos/dirs, cleaned by tests. |
| `node scripts/check-evidence.mjs` | Every run-directory citation in `docs/evals/coverage.md`, `discriminating-cases.md` and `*-matrix.md` against the local store. | CI (no eval store) or uncited prose. | Local evidence read; missing store is a warning. |
| `node scripts/check-changed-specs.mjs --base <ref>` | Changed specs under `docs/specs*` against an explicit valid base via `spec-check.mjs` (PR-only in CI; local pre-merge gate). | A push to `main` (no per-spec base) or external PRs without a local spec. | Read-only. |

The single authority for deterministic checks, profiles (`fast`, `full`, `ci`,
`hook`), effect classes and intentional differences is
[`scripts/lib/check-catalog.mjs`](scripts/lib/check-catalog.mjs), validated by
`npm run check:catalog` and documented in
[`docs/evals/check-catalog.md`](docs/evals/check-catalog.md). Behavioural/paid
evals (`eval.mjs run`, `eval.mjs compare`, `inspect --judge`) are deliberately
outside that catalog and CI.

## Troubleshooting

- **Missing pinned tooling** (`tsc`/`depcruise`/`commander` not found, `npm run
  typecheck` or `npm run boundaries` fails): run
  `npm ci --ignore-scripts --no-audit --no-fund` again from the repository
  root. Do not install global substitutes or edit `package.json`/
  `package-lock.json`.
- **Node version floor:** check `node --version`. Node 24 or newer is required;
  run the commands with Node 24 rather than a system default if several
  versions are installed.
- **Offline / temp directories:** after `npm ci`, all canonical checks are
  offline. `release:check` and the extracted archive use no npm/network/global
  tools and stage only the allowlisted runtime dependency closure for the
  runtime-only checkout (`npm ci` has already installed it; dev dependencies are
  not copied). Tests create temporary directories under the OS temp directory
  (`TMPDIR`); make sure it is writable and not set to a path you cannot clean.
  `release:check` uses an isolated temp workspace and cleans it in `finally`.
- **`check-evidence` warning/error:** a missing local eval store is only a
  warning in a fresh checkout; errors mean a cited run directory is missing,
  incomplete or inconsistent. Do not point it at a fabricated store; cite only
  observed run directories.
- **`docs:check` failures:** fix the internal link/anchor, registry row, SVG or
  Mermaid structure in the owning canonical file; external links are advisory
  and are never fetched. Historical specs, runs and `docs/evals/` are exempt
  from the docs-assurance scope.
- **PR-only spec check:** `check-changed-specs` needs an explicit valid base
  (`--base main` locally, or the pull-request base SHA in CI). It runs only on
  pull requests in CI; a push to `main` has no per-spec base and skips it. Pass
  `--base <ref>` yourself when checking locally.
- **Heavy or local-only steps:** `npm run selftest` is the full model-free
  test set and may take a while; `check-evidence` and paid behavioural evals are
  local-only/optional. Record which commands you actually ran and what you did
  not run; never claim a check you did not observe.

## Contributor paths

Pick the smallest bounded slice that solves the issue. Each path is valid for an
external pull request without creating internal backlog, spec or run artifacts.

### Skill author

- A skill lives in `skills/<id>/`: a lowercase kebab-case directory whose name
  is the id, with `SKILL.md` YAML frontmatter (`name`, trigger-shaped
  `description` under 500 characters, optional `stack-agnostic: true`) and
  optional `references/` material loaded on demand (never the eval corpus and
  never inside the skill's eval answer key).
- Eval cases live outside the skill in `evals/<id>/cases.md`, with fixtures
  under `evals/<id>/fixtures/<n>/` (or `git.json` for history). Keep prompts as
  the whole input, keep `expect` human-checked, choose an assertion that can
  fail, and never stage or distribute third-party skills.
- Progressive disclosure: put only trigger/selection guidance in `SKILL.md`;
  move detailed procedures or large references into `references/` so an agent
  loads them only when needed. If a skill bundles `scripts/`, it is skill
  content: no implicit dependency install, and exit status separates findings
  from checks it could not run.
- Smallest slice and tests: one skill directory and its cases/fixtures; run
  `npm run lint` and `node scripts/eval.mjs check --root skills` (or
  `npm run selftest` for the full model-free set). Do not run paid behavioural
  evals unless requested; if you do, follow the measurement rules below and
  record the run directory.

See [`### Adding a skill`](#adding-a-skill), [`### Adding a case`](#adding-a-case)
and the [eval CLI reference](#the-eval-cli) below for the detailed rules and
current assertion list link.

### Runtime and tooling contributor

- Code layout follows [`docs/architecture.md`](docs/architecture.md) and
  accepted decisions [`ADR-0007`](docs/decisions/ADR-0007-modular-node-typescript-core.md)
  and [`ADR-0008`](docs/decisions/ADR-0008-narrow-pure-kernel.md): one Node 24
  ESM package; capability/domain modules in `src/` and `scripts/lib/`; thin
  entry points/wrappers in `bin/peritia.mjs` and `scripts/*.mjs`; explicit
  effect adapters; the narrow pure kernel in `src/kernel/`; the isolated
  evaluation lab in `scripts/lib/evals/`; portable skills under `skills/`.
- Domain and kernel functions are pure and deterministic: they receive facts
  and return decisions without filesystem, process, git, network, clock,
  randomness or model access. Effects belong in explicit adapters/entry points,
  never imported by pure modules. Dependency direction is entry points ->
  capabilities/domain -> kernel; the eval lab may depend on kernel, never the
  reverse; skill helpers never import repository-only paths.
- Keep authority caller-supplied: validators/projections report readiness,
  findings or gate decisions; they never infer approval, flip statuses or turn
  `unknown` into a pass. New shared code needs a real consumer; do not add a
  generic framework, policy engine or dependency without an accepted decision.
- Smallest slice and tests: one focused module/function plus its tests (use
  bounded migrations behind a legacy wrapper with parity evidence). Run
  `npm run typecheck`, `npm run boundaries`, and the relevant
  `node --test scripts/lib/*.test.mjs` or a narrower test file; run
  `npm run check:catalog` if a check or script surface is involved.
- **TypeScript migration and typing:** follow the rules, inventory and
  exception taxonomy in
  [`docs/analysis/architecture/typescript-migration-rules.md`](docs/analysis/architecture/typescript-migration-rules.md)
  (model-free evidence:
  [`docs/evals/typescript-migration-rules.md`](docs/evals/typescript-migration-rules.md)).
  New shared domain logic, shared effect adapters with real reuse and CLI
  command definitions use strict Node 24 native erasable TypeScript under
  `src/capabilities/<capability>/` (`src/adapters/`/`src/cli/` only when
  justified), with no build step, bundler or second runtime. Migrate existing
  `.mjs` one coherent slice at a time behind a thin legacy wrapper with
  old/new export/output/exit/digest parity; never mix a behavior change with
  the typing/location move. Do not add unchecked `any`, blanket
  `@ts-ignore`/`@ts-expect-error`, non-null assertion or `as` escape hatches in
  typed production code; validate untrusted input at explicit boundaries with
  discriminated/unknown states. Those escape-hatch conventions are enforced by
  the adopted dev-only lint-only type-aware Oxlint gate (`npm run lint:code`,
  `ADR-0014`/`SPEC-0212`) through `.oxlintrc.json` and the explicit
  fingerprinted baseline (85 current findings across 16 files; historical 84/12
  at `d5a10f6`): new/changed findings fail, the baseline is debt not an
  exemption from review, and no formatter/auto-fix/`--fix`/`--write` is used.
  Preserve the kernel/eval-lab/cycle/portable-
  skill boundaries and explicit per-edge debt list; future CLI-only library
  imports stay confined to `src/cli/` and review-checked until a rule covers
  them. `tsconfig.json` includes `src/**/*.ts`; `.ts` tests are not
  auto-discovered (add only with an approved script/CI/catalog change), and
  fixtures may stay `.mjs`. Biome, ESLint and formatter/format adoption,
  property/mutation framework (#123), coverage/line quota or any further
  dependency/script/CI change are not authorized by these rules beyond the
  recorded ADR-0014 pins and `lint:code` gate.

### Docs contributor

- Canonical owners hold the facts: [`README.md`](README.md) (consumer overview),
  [`docs/README.md`](docs/README.md) (documentation map),
  [`docs/architecture.md`](docs/architecture.md),
  [`docs/capabilities.md`](docs/capabilities.md),
  [`docs/glossary.md`](docs/glossary.md),
  [`docs/guides/`](docs/guides/getting-started.md),
  [`docs/cli.md`](docs/cli.md), [`docs/security/threat-model.md`](docs/security/threat-model.md),
  [`contracts/evidence/README.md`](contracts/evidence/README.md) and the
  [`diagram registry`](docs/diagrams/README.md). Link to the canonical owner
  instead of duplicating tables or claims.
- Release and distribution docs must state the checkout/draft-archive status
  truthfully (see [`docs/guides/release-archive.md`](docs/guides/release-archive.md)
  and [`SECURITY.md`](SECURITY.md)); do not add npm/registry/global-installer
  or published-artifact claims.
- Diagrams: register canonical sources in [`docs/diagrams/README.md`](docs/diagrams/README.md)
  with owner/status/model/regeneration/review/accessible-text metadata; SVGs
  need a `viewBox`, `role="img"`, non-empty `<title>`/`<desc>` and no scripts,
  event handlers, external references or data URIs; inline Mermaid blocks use
  the registered `%% diagram-id: <ID>` marker and a direction/body.
- Smallest slice and tests: update the owning file and its relative links and
  claims; run `npm run docs:check` and
  `node scripts/check-capability-transparency.mjs` when capability/claim text
  changes, and `node scripts/check-evidence.mjs` only when evidence citations
  change. Do not rewrite historical specs, run records or published evidence.
  The `docs/README.md` map/owner structure stays authoritative; its broader
  information-architecture update is owned by #113/SPEC-0188 after this slice.

## Engineering practice

- **TDD / red-green for behavior changes.** Add or adjust a failing test first,
  observe it fail for the intended reason, make the smallest change, then
  observe it pass. Do not claim TDD from a test written after the fix or omit
  the red/green evidence; never weaken or delete an assertion merely to get
  green.
- **Characterization / differential tests before refactor.** For a
  behavior-preserving change, capture current behavior/parity with fixtures or
  a differential test first, then prove old and new behavior agree (use a
  bounded migration behind a legacy wrapper where practical). Historical
  evidence is provenance and is not rewritten.
- **Contracts, versioning and compatibility.** Public contracts, manifests and
  CLI/script behavior are versioned and change only with compatibility/parity
  tests and explicit docs; a material architecture, security or contract change
  needs design discussion/ADR proposal and independent review, not ritual for a
  typo. Keep caller authority and read/write effects explicit.
- **Authority, effects and security claims.** Read-only operations do no
  writes and make no model/network calls; paid/model operations are explicit and
  isolated. There is no sandbox, no signature/PKI/attestation and no defense
  against a same-user hostile process; effect classes are labels, not
  isolation. Report vulnerabilities privately per [`SECURITY.md`](SECURITY.md)
  (never in a public issue or pull request with details), never include real
  credentials, tokens, personal data, raw sessions or private paths in
  fixtures/tests/logs/evidence, and keep security claims truthful (see
  [`docs/security/threat-model.md`](docs/security/threat-model.md) and
  [`docs/evals/security-baseline.md`](docs/evals/security-baseline.md)).
- **Evidence honesty.** One non-deterministic verdict is one draw; 1–3/4 draws
  are screening, five or more clean draws per arm are evidence and may be
  published in `docs/evals/`. A clean measurement must name its run directory
  and pass `node scripts/check-eval-run.mjs <dir>` with
  `findings=0 warnings=0`; current/stale/historical evidence fences stay
  explicit. No new measurement without a run directory, no fabricated run
  record, and paid behavioural evals are never CI gates.

### Security

Vulnerability reports use the route documented in [`SECURITY.md`](SECURITY.md)
(not public issues with exploit details); ordinary feature/bug support stays in
normal GitHub issues and templates. Before reporting a known limitation, check
the [threat model and risk register](docs/security/threat-model.md) — it records
the explicit same-user hostile-process, no-sandbox and no-PKI limits and the
#117–#119 publication/retention constraints.

When contributing:

- Never put real credentials, tokens, personal data, raw sessions or private
  paths in fixtures, tests, logs, issues, pull requests or evidence; use
  synthetic values only.
- Workflow changes must keep the bounded Linux-only parallel jobs (`static`,
  `tests`, `release`) on pinned `ubuntu-24.04` with Node 24 setup, explicit
  top-level `permissions: contents: read` (no write scopes), immutable 40-hex
  commit-SHA-pinned actions with readable version comments,
  `pull_request`/`push` triggers (never `pull_request_target`, no path
  filters), no repository secrets, no matrix and no macOS/Windows runner (the
  human declined a macOS runner; Windows remains unsupported/unclaimed),
  `persist-credentials: false`, and every existing mandatory validate command
  exactly once across the work jobs (with one `npm ci --ignore-scripts
  --no-audit --no-fund` setup per work job) without `continue-on-error`
  (including the offline `npm run security:deps` dependency baseline in the
  static job, the model-free `node scripts/check-consumer-smoke.mjs` release
  check and `npm run lint:code`). The single stable required aggregate status
  stays named `validate` with `if: always()`, explicit `needs` over every work
  job and a fail-closed check that every needed result is exactly `success`.
  Run `node --test scripts/lib/workflow-security.test.mjs
  scripts/lib/ci-platform.test.mjs` (included in `scripts/lib/*.test.mjs`) and
  `npm run check:catalog`; evidence, the no-macOS-runner decision and
  unverified live/admin/branch-protection limits are in
  [`docs/evals/ci-platform-coverage.md`](docs/evals/ci-platform-coverage.md).
- Release workflow changes (`.github/workflows/release.yml`) must stay
  `v*`-tag-triggered only, top-level read-only with job-scoped
  `contents: write` only for the single release job, SHA-pinned actions with
  version comments, no repository secrets or PR/fork triggers, verify
  tag/package/CHANGELOG + archive/manifest/checksum/security/consumer smoke,
  and upload only a **draft** GitHub Release for human publication (never
  auto-publish, auto-tag or bump versions). The archive allowlist/exclusions
  and binding commands are in
  [`docs/guides/release-archive.md`](docs/guides/release-archive.md); run
  `node --test scripts/lib/release-archive.test.mjs scripts/lib/consumer-smoke.test.mjs`
  and `node scripts/check-consumer-smoke.mjs`.
- Dependencies stay exact-pinned and lockfile-pinned: the sole runtime
  dependency is `commander@15.1.0` (MIT, confined to `src/cli/**`, ADR-0011)
  plus the eight pinned devDependencies (including dev-only property/mutation
  and lint tooling); do not add a dependency, lockfile change or
  scanner/GitHub-admin automation without a human decision. Install with
  `npm ci --ignore-scripts --no-audit --no-fund`. Run `npm run security:deps`
  (`scripts/check-dependency-baseline.mjs`) to verify the offline dependency/
  lockfile policy: exact pins, lockfile v3 root parity, HTTPS registry
  resolved URLs with `sha512-` integrity and permissive licenses, the exact
  `commander@15.1.0` runtime closure (non-dev), dev-only dev closure and the
  explicit `@swc/core` install-script allowlist; it is mandatory in the Linux
  `static` CI job and catalog. Upgrading Commander is a human-gated exact-pin
  bump/rollback per ADR-0011. No advisory scanner, SBOM, signing/PKI,
  Dependabot, CodeQL, secret scanning or ruleset setting is claimed by a
  repository change; the bounded `npm audit --json` snapshot (currently
  observing 4 moderate dev-only advisories in the evaluation-only
  `@stryker-mutator/core` closure at its recorded timestamp) is time-varying
  and not a clean bill of health; those remain human GitHub admin/security
  follow-ups.
- Model-free security commands, observed results, verified vs human admin items
  and residual risks are in
  [`docs/evals/security-baseline.md`](docs/evals/security-baseline.md) and
  [`docs/evals/dependency-security-baseline.md`](docs/evals/dependency-security-baseline.md).

## Opening a public pull request

1. **Fork and branch.** Fork the repository and work on a branch in your fork
   (or work on a branch if you have access). You do not need to create internal
   backlog tasks, specs or run records, and you must not fabricate them. Internal
   records and the pdlc workflow are maintainer machinery, not a requirement for
   external contributions.
2. **Discuss substantial changes first.** For a substantial architecture,
   security or public-contract change, open a design discussion/issue using the
   proposal template and propose an ADR under [`docs/decisions/`](docs/decisions/README.md);
   expect independent review before/with the change. Small typo/docs fixes do
   not need that ritual.
3. **Keep the slice bounded.** Make the smallest coherent change, add or update
   tests (red/green for behavior, characterization/differential before a
   refactor), and update the owning docs/claims/links.
4. **Run the relevant model-free checks.** At minimum run the commands that
   cover your change (for example `npm run lint`, targeted `node --test …`, and
   `npm run docs:check` for docs; `npm run typecheck` and `npm run boundaries`
   for code). Record the exact commands you actually ran and the current commit
   (`git rev-parse HEAD`), plus any commands you could not run. Do not claim a
   check you did not observe.
5. **Open the pull request.** Use
   [`.github/PULL_REQUEST_TEMPLATE.md`](.github/PULL_REQUEST_TEMPLATE.md) and
   explain the problem/scope, behavior and design/why, contracts/versioning/
   compatibility/authority-effect/security impact, tests actually run and
   results, TDD red/green or characterization/differential/fixture evidence
   where applicable, known limitations/unverified items, and docs/claims/links
   updated. Screenshots are optional and only useful for visual/doc changes.
   Trivial changes do not need to fill irrelevant sections.
6. **Review and merge.** Expect independent review and a human merge decision
   from the maintainer; no implementation or merge entitlement is implied. The
   public fork/model-free path needs no paid or model credentials. Keep secrets,
   raw sessions and credentials out of commits, issues and PRs; report
   vulnerabilities privately per [`SECURITY.md`](SECURITY.md), never in a public
   issue/PR with details.

Issue templates are in
[`.github/ISSUE_TEMPLATE/`](.github/ISSUE_TEMPLATE/bug_report.md); support
routes, maintenance expectations and the code of conduct are in
[`SUPPORT.md`](SUPPORT.md) and [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).

## Where to read more

- Consumer overview and try-it path: [`README.md`](README.md) (especially the
  [package identity and distribution](README.md#package-identity-and-distribution)
  status and [limitations](README.md#limitations)).
- Focused onboarding: [`docs/guides/getting-started.md`](docs/guides/getting-started.md)
  and the [use-case guides](docs/guides/use-cases/README.md).
- Release preview and troubleshooting:
  [`docs/guides/release-archive.md`](docs/guides/release-archive.md) and
  [`docs/evals/release-archive.md`](docs/evals/release-archive.md).
- Canonical product/code knowledge:
  [`docs/architecture.md`](docs/architecture.md),
  [`docs/capabilities.md`](docs/capabilities.md),
  [`docs/glossary.md`](docs/glossary.md),
  [`docs/cli.md`](docs/cli.md),
  [`docs/product/vision.md`](docs/product/vision.md) and
  [`docs/product/service-blueprint.md`](docs/product/service-blueprint.md).
- Roadmap and horizons: [`docs/roadmap.md`](docs/roadmap.md) and
  [`docs/milestones/README.md`](docs/milestones/README.md).
- Decisions: [`docs/decisions/README.md`](docs/decisions/README.md).
- Diagrams and accessible sources: [`docs/diagrams/README.md`](docs/diagrams/README.md).
- Evaluation and evidence: [`docs/evals/coverage.md`](docs/evals/coverage.md),
  [`docs/evals/evaluation-protocol.md`](docs/evals/evaluation-protocol.md) and
  [`docs/evals/check-catalog.md`](docs/evals/check-catalog.md).
- Internal process policy and agent routing: [`docs/pipeline.md`](docs/pipeline.md)
  and [`AGENTS.md`](AGENTS.md).
- Documentation map/owner structure: [`docs/README.md`](docs/README.md) (its
  map/owner update is handled by #113/SPEC-0188 after this slice).
- Security: [`SECURITY.md`](SECURITY.md),
  [`docs/security/threat-model.md`](docs/security/threat-model.md) and
  [`docs/evals/dependency-security-baseline.md`](docs/evals/dependency-security-baseline.md).

## Internal governed workflow (maintainers and internal workers)

The internal pdlc working agreement in [`AGENTS.md`](AGENTS.md) and
[`docs/pipeline.md`](docs/pipeline.md) remains valid for the maintainer and
dispatched workers; it is not required for external contributors:

- Work runs as `pdlc plan` → `pdlc prompt` → `pdlc dispatch` → worker → reviewer
  → `pdlc review` → `pdlc verify` → `pdlc merge` → `pdlc audit`. One spec per
  worker; the worker stays in its worktree; the reviewer is read-only and
  returns APPROVE or REJECT with `file:line`; merges and policy changes are
  human gates. The worker never pushes.
- The internal queue is `docs/specs/active/`: only a spec with `status: ready`
  and `task:`, `files:`, `milestone:` and `capabilities:` enters the plan, and
  only the active horizon in `docs/pipeline.md` is dispatched. Implemented specs
  move to `docs/specs/` as the durable record.
- Internal backlog editing uses the repo helper (`node scripts/backlog-comment.mjs
  TASK-N "text"`), not the CLI's lossy `--comment` path (see
  [`### Editing the backlog`](#editing-the-backlog)).
- Behavioural evals are local-only, cost money and are not a CI gate; the
  evidence is the run directory cited in `docs/evals/`.
- The internal cycle does not add agents, a new policy layer or merge authority.

## Layout

| Path | What it is |
| --- | --- |
| `skills/<id>/SKILL.md` | the skill; `<id>` is the skill id |
| `skills/<id>/references/` | material the skill loads on demand; never the eval corpus |
| `evals/<id>/cases.md` | the cases for `<id>`, outside the skill and never staged |
| `evals/<id>/fixtures/<n>/` | the fixture trees and `git.json` manifests |
| `scripts/` | `eval.mjs` (the one eval CLI), the skill validator, the checkers and the sensor-parity check |
| `commands/`, `agents/` | OpenCode command stubs and the `spec-reviewer` subagent |
| `claude/` | Claude Code versions of the same stubs and subagent |
| `docs/` | this repo's own record; see [`docs/README.md`](docs/README.md) |
| `backlog/` | the working queue used to build this repo (`task-N`); `archive/tasks/` holds the Done ones |

## Adding a skill

1. `mkdir skills/<id>` with a lowercase kebab-case id. The directory name *is*
   the id.
2. Add `SKILL.md` with YAML frontmatter:

   ```yaml
   ---
   name: <id>
   description: "What it does. Use when <trigger>."
   stack-agnostic: true   # only if it must not assume a stack
   ---
   ```

3. Keep `description` under 500 characters and trigger-shaped: it is the only
   text the agent sees when choosing a skill, on every step.
4. Quote any value containing `": "` — an unquoted one is an error in the repo
   gate (CI and the hook), because strict YAML loaders reject it.
5. If the skill waits for approval, say what silence means next to the gate
   ("silence is not consent"). The validator warns without it.
6. A `stack-agnostic: true` skill must not name only one stack. Mentioning both
   Node and Python is fine; naming only one is the smell the validator catches.
7. Do not add third-party skills. See [Third-party skills](#third-party-skills).
8. Run the validator; the bar is `All clear`, not "no errors". Warnings are how
   drift, stack hardcoding and missing consent clauses surface.
9. A script bundled inside the skill (`skills/<id>/scripts/`) is **skill
   content**, not harness mechanism: it sits outside the `docs/pipeline.md`
   freeze and it is measured with the skill. Two rules still bind it — it never
   installs a dependency implicitly, and its exit status separates findings from
   the checks it could not run. The freeze covers the eval mechanism, the pdlc
   stages and the store schema, not what a skill carries.

## Adding a case

Every skill keeps its cases in `evals/<id>/cases.md`, beside the skill roots —
never inside the skill, so a staged copy cannot carry its own answer key. One
case is:

```md
1. **Short title.**
   - prompt: the only text sent to the agent
   - tags: trigger
   - why: the scenario for a human reader; never sent
   - expect: a line a human checks
   - assert: verdict APPROVE
   - gate: off
```

Rules:

- `prompt` is the whole input. Never put the expected answer in it.
- `why` documents the scenario and is never sent. It is where a measurement
  that supports the case belongs.
- `expect` stays human-checked. `assert` is the machine half; the kind list is
  in the [README](README.md#assertions). Do not copy it here.
- Numbers are unique per skill and never reused. `--check` rejects duplicates.
- `status: manual` keeps a case in the file as design intent without running it.
- `gate: off` is required by trigger cases, which ask whether a skill was
  chosen at all. A trigger case keeps the tool call as its signal: the `skill`
  assertion does not accept a direct read of the staged `SKILL.md`. A
  behavioural case (gate on) accepts either the `skill` tool or a direct read of
  that staged file, and `skillGate.source` records which one (`tool` or `read`).
  A read outside the scratch dir — the installed copy or a stale one — is never
  a load.
- `stage: <skill-id>` stages a second skill in the scratch when the case asserts
  on a sibling (`- assert: skill process-inbox` while reviewing `capture-idea`).
  `--check` rejects an unknown id and one that names the skill under review. The
  control arm ignores it.
- `needs: gates` marks an expensive case that `--level behavior` may skip.
  Nothing uses it today.
- Tags in use: `trigger`, `matrix`, `regression`, `harness-state`.

A case ships its fixture as `evals/<id>/fixtures/<n>/`, copied into the scratch
repo. When the case needs history, ship `evals/<id>/fixtures/<n>/git.json` instead:

```json
{ "base": "../base", "remove": ["docs/specs"], "branch": "feature",
  "message": "add the feature", "patch": "change.patch" }
```

The tree is committed as `main`, `remove` is pruned, `change.patch` is applied
on `branch`, and that branch is left checked out.

Pick the assertion that matches what the skill may do, and make sure it can
fail. A case that passes without the skill measures nothing: `review-code` #2
left the matrix for exactly that reason.

## The eval CLI

There is one entry point, `scripts/eval.mjs`, with five operations:

| Command | What it does | Model |
| --- | --- | --- |
| `list [skill]` | print cases for a skill, `--case` or `--tag` | no |
| `check [skill]` | parse, validate, resolve every fixture and dry-stage | no |
| `run <skill> [n]` | one arm, one skill (`--arm with` or `--arm without`), `--repeat` (default **1**) | yes |
| `compare <skill> <n>` | none / baseline / candidate arms; `--against <ref>` | yes |
| `inspect <run-dir>` | stored status, failing assertions, `--replay`, `--leaks`, `--judge` | no |

The defaults are the ladder. `run` starts at **one** draw; `compare` at **three**
per arm. One to three draws are **screening** — a direction, not a claim (four is
still screening). Five or more (`--repeat 5`) is **evidence** and may be published
in `docs/evals/`. The scorecard always prints the numerator and the denominator
per arm, and `--stop` reports the draws that actually ran, never the ceiling.
`--json` emits the same run/manifest record the artefacts use; `--verbose`
expands failures.

`compare` prints `reused <dir>` or `ran <dir>` per arm. An arm is reused only when
model+provider, prompt hash, fixture hash, assertion/grading hash, the arm's skill
hash and the isolation contract all match the stored run; `--refresh` forces a
rerun, and `--against <ref>` pins the baseline by commit (the skill tree is read
from that ref, never from a directory).

**Flag mapping (old → new).** Anything not in this table is gone, not accepted
and ignored:

| Old | New |
| --- | --- |
| `--list` / `--check` / `--run` | `list` / `check` / `run` |
| `--skill <id>` | positional `<skill>` |
| `--no-skill` | `--arm without` |
| `--full` | `--level full` |
| `--case <n>` | `--case <n>` or the positional `<n>` |
| `replay-evals.mjs --leaks <dir…>` | `inspect --leaks <dir…>` (or `--all`) |
| `replay-evals.mjs --leaks --all` | `inspect --leaks --all` |
| `replay-evals.mjs --run <id>` | `inspect <run-dir>` (a directory, not a prefix) |
| `replay-evals.mjs --judge <model>` | `inspect --judge <model> <run-dir…>` |
| `--baseline <file>` / `--save-baseline` | dropped: `compare` is the comparison, by arm or by run directory |
| `--quiet` (replay) | dropped: `inspect --replay` prints only moved verdicts by default; `--verbose` prints every verdict |
| `--skill <id>` (replay) | kept: `inspect --leaks --all --skill <id>`, and the same filter on `--replay`/`--judge` |
| `--shared` / `--i-know` / `--no-isolate` | dropped: a run is always standalone and isolated; the isolation contract is a reuse input |

Kept with their meanings: `--root`, `--model`, `--agent`, `--case`, `--tag`,
`--level`, `--timeout`, `--stall-seconds`, `--judge`, `--judge-threshold`,
`--json`, `--resume`, `--repeat`, `--stop`, `--min-pass`, `--concurrency`.
`--judge` takes an optional model on `run`/`compare` (bare means the model under
test, and the self-judged warning is printed), but `inspect --judge` requires one
(`--judge default` is the explicit form).

Exit codes are deliberate: **2** is a usage error, **1** is a finding (`check`),
a failed/unscored draw (`run`), a regressed or missing cell (the run-dir
`compare`), or a moved verdict (`inspect --replay --changed`). The single-case
arm `compare` exits **0**: it prints a decision, it is not a gate. The old
`run-evals.mjs` used 1 for usage and `replay-evals.mjs` used 2; one CLI has one
code per class.

## Measuring

```sh
# one draw, one answer: does the harness work on this case?
node scripts/eval.mjs run review-code 7
# a screening comparison: three draws per arm, control included
node scripts/eval.mjs compare review-code 7
# the same, with the skill at `main` as the baseline arm
node scripts/eval.mjs compare review-code 7 --against main
# the control arm on its own
node scripts/eval.mjs run review-code 7 --arm without
# opt-in judge over the expect: lines
node scripts/eval.mjs run review-code 7 --judge
# inspect what a stored run actually recorded, offline
node scripts/eval.mjs inspect ~/.local/share/opencode/evals/runs/<timestamp>--<label>
```

- One verdict from a non-deterministic agent is one draw. `compare` defaults to
  three per arm; promote to `--repeat 5` only when the result is going to be
  published.
- Artefacts land in
  `~/.local/share/opencode/evals/runs/<timestamp>--<label>/`. A new measurement
  must name the run directory it came from; a clean measurement must also pass
  the checker below. The coverage table marks older `why:` notes that predate
  that rule as `no run dir`.
- Before citing a run directory **as a clean measurement or a pass rate**, run
  the model-free checker over it:

  ```sh
  node scripts/check-eval-run.mjs ~/.local/share/opencode/evals/runs/<timestamp>--<label>
  ```

  It reads `manifest.json` and `cases/*/result.json` and exits non-zero on a
  leaked read, a contaminated draw, a lost skill gate, missing provenance, an
  aborted draw (timeout, stall, or a provider limit), or an
  unfinished run (`manifest.status` is not `completed`, or a case directory has
  no `result.json`). A clean claim requires `findings=0 warnings=0` in the
  summary. A directory that fails may still be cited as the record of the
  failure itself, with the finding named (the contaminated control draws are
  cited that way); it cannot supply a clean pass rate.

  Unknown provenance is not clean: a repetition without `skillGate` fails as
  `provenance unknown`, and a repetition without `leak` in a run that otherwise
  records it fails as `leak field missing`. The one exception is a whole run that
  started before SPEC-0017 landed, where no draw has `leak` at all: the checker
  prints `warn leak-missing` for each draw and exits 0. Such a run is citable
  only as history, with its `warnings=N` stated; it is never a
  `findings=0 warnings=0` claim. `leak` is mandatory from SPEC-0017 onwards, so
  a run that carries it anywhere must carry it everywhere.
- A stopped run is complete evidence, not an unfinished one. `stoppedEarly:
  true` says the stop rule fired between waves, and `reps`/`passed` are the
  draws actually run. Publish those (e.g. "8/8, stopped early"), never the
  requested `--repeat`; use `--stop <n>/0` when a rate claim needs the full
  count. The default is `5/3` for `--repeat` above 5, evaluated between waves, so
  a clean `--concurrency 4` cell can stop at 8 rather than at 5.
- A run that died before its final write leaves
  `cases/<case>/draws/r<i>.json` and no `result.json`. It is incomplete evidence,
  not clean. Resume only the missing draws with `--resume <run-dir>` and the same
  `<skill>`/`--case`/`--repeat`/`--arm`. A persisted draw is skipped only when it
  is a result the harness kept: `passed` and `failed` (already scored and paid
  for), an `unscored` draw without infrastructure (an authoring defect such as
  "no assertions", which repeating does not fix), a `staged` draw (a smoke slot
  carries no behaviour, so re-staging buys nothing), and a `contaminated` draw
  (it was paid and it produced a behaviour; re-running it is a decision for a
  named flag, not a resume default). A discarded draw is re-run: `unscored` with
  `infrastructure: true` (a stall, a timeout or a provider abort) is not evidence,
  so `--resume` repeats it and prints
  `resume: re-running N infrastructure draw(s) (#<case> r<i>, <reason>)` — or
  `resume: reusing N draw(s), 0 re-run` when it reused every slot — so a resumed
  wave is never silently a different wave. If the arm, level, repeat or
  label does not match the manifest, the resume is a usage error and nothing is
  staged.
- Draws share one lane pool; `--concurrency` (default 4) is the number of draws
  in flight, even within one case. Six and eight produced no rate limits — 6
  lanes ran 10/11, 8 lanes 11/11 — but there was no gain from 6 to 8, so the
  default stays 4; raise it for a specific run, not in the default.
- Reuse a control from an earlier wave only when `fixtureHash`, `promptHash` and
  `detectorVersion` all match the new run. Any difference — one fixture byte, a
  prompt edit, a change to the leak detector — re-runs the control. Cite the
  three fields together with the reused run directory.
- Before building a matrix, run the load canary by hand:

  ```sh
  node scripts/eval.mjs run <id> 1 --repeat 12 --stop 12/0
  ```

  It answers "does the skill load at all?" before a multi-case matrix spends
  money. It stays manual because behavioural runs call a model and the policy
  keeps them out of CI. `--stop 12/0` belongs to the rule: the default `5/3`
  stop fires at the fifth clean pass (eight draws at `--concurrency 4`), so a
  12-draw canary has to disable it. The canary is a precondition, not a rate — a
  single miss is a finding about the skill, and twelve draws are what make that
  miss visible. `check-eval-run` prints
  `warn stopped-early … reps=N of requested 12` for a case that stopped short, so
  an eight-draw canary is never read as 12/12.
- `compare` has two forms. `compare <skill> <n>` is the arm comparison: the
  `none` arm is the control, the `candidate` arm the working tree, and
  `--against <ref>` adds the skill as it was at that commit; reuse is explicit
  (`reused <dir>`), so a stale arm cannot hide inside a fresh-looking table.
  `compare <run-dir-a> <run-dir-b>` is the whole-run regression diff: it reads
  both run directories, prints every regression, fix, new and missing cell, and
  exits 1 when any cell regresses or disappears. The arm form reports a
  decision; the run-dir form is the gate.
- Publish a measured set in `docs/evals/review-code-matrix.md` (or a new doc
  beside it); publish a single case's measurement in its `why:` line. Update
  [`docs/evals/coverage.md`](docs/evals/coverage.md) either way.
- Keep a failed control as a finding. The mutation pilot in
  `docs/evals/experiments/` records two `invalid` results on purpose.
  Archived experiments under `docs/evals/experiments/` keep the commands they ran
  (`run-evals.mjs`/`replay-evals.mjs` included): they are history, not live
  instructions, and are not rewritten.

## Editing the backlog

`backlog task edit --comment "…"` **silently truncates a comment at the first
line that is just `---`**, and drops everything after it, including the next
comment. The CLI is a precompiled binary (Backlog.md 1.55.3), so there is nothing
in-repo to patch. Reproduced on 2026-11-07, on a task whose comments held a
horizontal rule or a fenced block containing `---`:

```sh
# COMMENTS block had: created: … / --- / Primeiro / --- / Segundo
backlog task edit TASK-N --comment "NOVO"   # exit 0, prints "Updated task"
# result: "Segundo" is gone, "NOVO" is there
```

Rule: **do not use `--comment`.** Append with the repo's own tool, which never
parses the block:

```sh
node scripts/backlog-comment.mjs TASK-55 "the note"
node scripts/backlog-comment.mjs TASK-55 "the note" --at 2026-11-07T12:00:00Z  # reproducible stamp
```

It inserts the record before `<!-- COMMENTS:END -->` and leaves every existing
byte alone, so a body containing `---` or a fenced block survives. `--status` and
`--check-ac` do not touch the block and stay on the CLI. If you do use the CLI,
check `git diff -- backlog/tasks/` for removed lines: it reports success either
way. One caveat: `backlog task view` applies the same separator rule when it
*reads*, so a body with a `---` shows up in pieces there — the file is intact,
the display is not. TASK-55 tracks the upstream issue.

`pdlc` marks a task from an id it may take from the spec's **slug**
(`taskIdFromSlug`) rather than from the `task:` frontmatter, so a spec whose
declared task does not match its slug prints
`backlog: não foi possível marcar SPEC-00NN como "…" — seguindo.` from
dispatch and verify. At pdlc `v1.6.0` that slug-derived path is
`dispatch.mjs:224-227` (dispatch) and `verify.mjs:826-828` (verify); `merge` is
the one **marking** site that resolves the declared `task:` first and falls back
to the slug (`merge.mjs:681`, `resolveTaskId` — the same resolver also feeds the
task/sister graph at `dispatch.mjs:133` and `merge.mjs:188`/`858`). The run is
not blocked — it is a note and the exit stays 0 — but the task keeps its
previous status. Only dispatch needs a hand: `backlog task edit <TASK-ID>
--status "In Progress"`. Merge needs none — it marks the declared task itself,
and deliberately keeps it open while sister specs on the same task are unmerged
(`pendingSisters`, `merge.mjs:683`), so marking it by hand would skip that rule.
`verify`'s `In Review` is rejected here (`Invalid status: In Review. Valid
statuses are: To Do, In Progress, Done`, exit 1) because `backlog/config.yml`
declares only those three, so verify's marking cannot be fixed by hand in this
repo — it needs both an id that exists (the upstream fix: resolve the declared
`task:` before the slug in every stage, the way `merge` already does) and the
status declared in `backlog/config.yml`.

## Spec file scope

A spec's `files:` entries are exact repo-relative file paths. Directories and
glob patterns are not expanded by pdlc or `spec-check`: enumerate every file
that will change. `spec-check` rejects a trailing-slash directory
(`files-entry-is-a-directory`) and a glob entry (`files-entry-is-a-glob`) with
the offending entry named, so the failure lands at groom time instead of at the
end of the cycle.

## Checking a publication

Two model-free checks catch the mechanical review findings: a spec whose
contract disagrees with its diff, and a document citing evidence that does not
say what the sentence claims. The single static check catalog adds parity and
changed-spec enforcement alongside them:

```sh
# the spec's task:, files: vs the branch diff, dependency links, body rules.
# `main` is the canonical local base; `origin/main` goes stale by policy (this
# repo does not push) and produces a flood of phantom diff entries.
node scripts/spec-check.mjs --spec docs/specs/active/<slug>.md --base main
# every changed spec under docs/specs and docs/specs/active, NUL-safe paths:
node scripts/check-changed-specs.mjs --base main
# every run-directory citation in coverage.md and the matrix files, against the
# local store
node scripts/check-evidence.mjs
# catalog integrity and parity with package.json, CI, hook and pipeline gates:
node scripts/check-catalog.mjs
node scripts/check-catalog.mjs --json
# preview release tag/package/CHANGELOG validation and clean-consumer smoke:
node scripts/release-archive.mjs validate-tag --tag v1.1.0-preview.1
node scripts/check-consumer-smoke.mjs
```

`spec-check` exits 1 on an error and prints one line per finding; warnings (a
declared file the diff did not touch, an asymmetric dependency) print without
failing, so an unrelated publication does not block the build. A touched file
the spec did not declare is always an error. `check-changed-specs` requires an
explicit valid `--base`, reads changed spec paths with `git diff -z
--name-only --diff-filter=ACMR <base>...HEAD -- docs/specs docs/specs/active`,
and invokes `spec-check.mjs --spec <path> --base <base>` per exact path via argv
(no shell interpolation), so spaces, newlines and renames survive. It exits 0
with an explicit message when a valid base has no changed specs, 1 when any
changed spec fails, and 2 on usage/invalid-base/git errors; it duplicates no
spec-check logic. `check-catalog` (`npm run check:catalog`) is the parity
validator for the single static catalog in `scripts/lib/check-catalog.mjs`,
which records every deterministic check with argv, profiles (`fast`, `full`,
`ci`, `hook`), required/advisory class, prerequisites, effect class, timeout,
exit/output semantics, skip rules, owner and intentional differences; invalid
integrity/parity exits 1, usage/read/parse errors exit 2, and it never executes
a check. `check-evidence` reads only `docs/evals/coverage.md`,
`docs/evals/discriminating-cases.md` and the `docs/evals/*-matrix.md` files, and
exits 1 on a missing directory, a completed run with no cases, an unfinished
run cited as complete, or `isolated=yes` on a run whose recorded detector is
not current or whose manifest records an unenforced boundary. A citation must
name the run directory exactly; an elided name is prose, not evidence. A
missing eval store is the only warning, and `--strict` makes it fatal. The
local `docs/pipeline.md` `selftest` and the pre-commit hook run `check-evidence`;
CI cannot, because it has no eval store (it is local-only in the catalog).

## What CI enforces

`.github/workflows/skills.yml` declares top-level `permissions: contents: read`
(no write scopes), pins `actions/checkout` and `actions/setup-node` to verified
immutable 40-hex commit SHAs with readable version comments, uses `pull_request`
(never `pull_request_target`) with no repository secrets, no path filters,
`persist-credentials: false` and Node 24 on pinned `ubuntu-24.04`. It runs three
bounded parallel Linux work jobs and one stable required aggregate job:

- **`static`** — install (`npm ci --ignore-scripts --no-audit --no-fund`),
  `npm run boundaries`, `npm run typecheck`, `npm run lint:code`,
  `npm run security:deps`, `node scripts/check-catalog.mjs`,
  `node scripts/check-docs-assurance.mjs`,
  `node scripts/validate-skills.mjs --root skills`,
  `node scripts/eval.mjs check --root skills`, the PR-only
  `node scripts/check-changed-specs.mjs --base "$BASE_SHA"`,
  `node scripts/check-sensor-parity.mjs` and the inline third-party-skills
  guard (`test -f LICENSE` plus `git ls-files skills`).
- **`tests`** — install, `node --version`,
  `node --test --experimental-test-coverage scripts/lib/evals/*.test.mjs`,
  `node --test scripts/lib/*.test.mjs`,
  `node --test skills/bootstrap-project-harness/scripts/*.test.mjs`,
  `node --test scripts/check-staleness.test.mjs`,
  `node --test skills/rust-luminary/scripts/scan.test.mjs` and
  `node --test "src/**/*.test.ts"`.
- **`release`** — install and
  `node scripts/check-consumer-smoke.mjs` (`npm run release:check`).
- **`validate`** — the single stable aggregate status named `validate`, with
  `if: always()`, explicit `needs: [static, tests, release]`, no untrusted
  event/input interpolation and a fail-closed shell check that each needed
  result is exactly `success`; failure, cancellation or a skipped work job
  therefore fails the aggregate instead of disappearing.

Every mandatory command runs exactly once across the work jobs; because
parallel jobs do not share a workspace, each work job installs the pinned
lockfile once with `npm ci --ignore-scripts --no-audit --no-fund`. No
`continue-on-error`, path filter, matrix, macOS/Windows runner or write
permission is present, and the workflow validator plus
`scripts/lib/ci-platform.test.mjs` reject those mutations statically. The
catalog validator exits 1 on workflow/job ownership, duplicated/missing command,
aggregate, path-filter, runner, permission, action-pin or install drift as well
as package/hook/pipeline drift, missing check/script/empty glob, duplicate ID,
unknown profile or a required check downgraded to advisory, and never executes
checks.

`check-changed-specs.mjs --base "$BASE_SHA"` remains the PR-only spec-contract
step (branch point base; a push to `main` has no per-spec base and the local
pre-merge run is the gate). It requires a valid explicit base, uses NUL-safe
`git diff -z` and direct argv, and exits nonzero for a failing changed spec or
missing/empty/invalid base (0 with an explicit message when a valid base has no
changed specs). The consumer smoke builds/verifies the deterministic
allowlisted release archive (including the exact `commander@15.1.0` runtime
closure and license/provenance) and exercises the extracted archive and a fresh
runtime-only checkout under isolated HOME/project/temp and minimal PATH with no
npm/network; the separate tag-triggered `.github/workflows/release.yml` uploads
only a **draft** GitHub Release for a human to publish (no auto-publish/tag/
version bump/secrets; see [`docs/guides/release-archive.md`](docs/guides/release-archive.md)).

The shared catalog in `scripts/lib/check-catalog.mjs` is the single authority
for the deterministic checks and their profiles (`fast`, `full`, `ci`, `hook`),
documenting intentional differences: `check-evidence` is local-only (full/hook;
CI has no eval store), `spec-check` is PR-only in CI, the pre-commit hook runs a
subset without typecheck, catalog validation, lint:code, dependency-baseline,
release smoke or changed-spec enforcement, and legacy
`lint`/`selftest`/`typecheck`/`boundaries` aliases are preserved (only
`check:catalog`, `release:check`, `docs:check`, `lint:code` and `security:deps`
were added to `package.json`). It is 20 checks, 4 profiles and 8 intentional
differences. `.githooks/pre-commit` mirrors the local subset with
`set -e` and installs the pinned dependencies only when
`node_modules/.bin/depcruise` is absent; `docs/pipeline.md`'s `lint` also runs
the boundary check with a self-contained `npm ci`, while its `selftest` stays
dependency-free and includes `check-evidence`. Behavioural/paid evals stay
local: they need a model provider, cost money, are excluded from the catalog
and are never CI gates.

The Linux multi-job split and the fail-closed aggregate are verified statically
by `scripts/check-catalog.mjs`, `scripts/lib/workflow-security.test.mjs` and
`scripts/lib/ci-platform.test.mjs`; no live GitHub Actions run, branch
protection, ruleset, required-status setting or other GitHub admin change was
observed or verified by this slice. Exact evidence, mutation outcomes and
residual limits are recorded in
[`docs/evals/ci-platform-coverage.md`](docs/evals/ci-platform-coverage.md).

## Third-party skills

`agent-browser`, `impeccable`, `graphify`, `find-skills` and `orchestration` are
installed locally for use, not redistributed. They are gitignored, and CI fails
if any of them becomes a tracked file. Install them from upstream (see the
README).

## Commits

Conventional Commits: `feat|fix|chore|docs|refactor|test|perf(scope): summary`,
imperative subject ≤ 72 characters. The body explains why, not what.

Manual commits on `main` during a wave carry a trailer naming why they are not
part of the fan-in — `Pdlc-Bookkeeping: <reason>` (task close, run record, docs
fix). `pdlc collect` lists the rest as commits outside the fan-in. Since pdlc
1.4 the merge writes `status: implemented` itself, so there is no separate
status commit to make.

A spec whose declared `files:` must change before `verify` is amended on `main`
and the `main` branch is merged into the worktree first. That leaves the branch
already containing `main`, so the fan-in is a **fast-forward**: there is no
merge commit and therefore no `Pdlc-Land` trailer. `pdlc collect` then lists the
worker's own commits under "Commits na main fora do fan-in", which is a false
positive from the fast-forward, not a commit that bypassed the gate (verified on
SPEC-0045 at pdlc 1.4.0). Check ancestry before treating one of those as
bookkeeping.

## Before you open a PR (maintainer checklist)

External contributors should use the public steps above and the
[PR template](.github/PULL_REQUEST_TEMPLATE.md); this checklist preserves the
internal maintainer gate expectations:

- [ ] `All clear` from the validator.
- [ ] `--list --check` is clean.
- [ ] Unit tests pass and `check-sensor-parity` is clean.
- [ ] `node scripts/check-catalog.mjs` is clean, `npm run typecheck` passes,
      `npm run security:deps` passes the offline dependency/lockfile policy and
      `npm run lint:code` matches the explicit ADR-0014 lint-only baseline
      (no new/changed/stale findings).
- [ ] TypeScript changes follow the migration rules and exception taxonomy in
      `docs/analysis/architecture/typescript-migration-rules.md` (strict
      native TypeScript default, thin-wrapper/parity migration, no new
      unchecked `any`/`as`/non-null/`@ts-ignore` escapes; `lint:code` enforces
      the declared rules while the checked-in baseline keeps pre-existing debt
      explicit).
- [ ] A new case has a prompt, a unique number, and at least one assertion that
      can fail.
- [ ] No new measurement without a run directory (historical notes are marked
      `no run dir` in the coverage table).
- [ ] `node scripts/spec-check.mjs --spec <spec> --base main` is clean, and
      changed specs pass `node scripts/check-changed-specs.mjs --base main`.
- [ ] `node scripts/check-evidence.mjs` has no errors.
- [ ] A run directory cited as a clean measurement passes
      `node scripts/check-eval-run.mjs <dir>` with `findings=0 warnings=0`.
- [ ] `docs/evals/coverage.md` is updated.
- [ ] No third-party skill is tracked.
