# Public contributor experience and onboarding evidence (SPEC-0187 / #115)

Model-free evidence for the `V2.26.0` contributor-experience slice: a reorganised
[`CONTRIBUTING.md`](../../CONTRIBUTING.md) (prerequisites/setup, clean-checkout
path, actual canonical commands, check scope/effects/troubleshooting, three
contributor paths, engineering practice, public PR steps, preserved historical
reference), a short external-vs-internal [`AGENTS.md`](../../AGENTS.md) router,
[`SUPPORT.md`](../../SUPPORT.md), [`CODE_OF_CONDUCT.md`](../../CODE_OF_CONDUCT.md)
and standard GitHub issue/PR templates
([`.github/ISSUE_TEMPLATE/`](../../.github/ISSUE_TEMPLATE/bug_report.md) and
[`.github/PULL_REQUEST_TEMPLATE.md`](../../.github/PULL_REQUEST_TEMPLATE.md)).
No dependency, lockfile, package script, CI workflow, policy layer, agent
permission, CODEOWNERS, external contact/SLA service, release artifact or
architecture/CLI/contract/behavior change was added; `README.md` and
`docs/README.md` were not edited (#113/SPEC-0188 owns the README/docs-map
information architecture).

## Environment and observed scope

- Host observed: macOS arm64; Node `v24.22.3`; npm `11.19.1`; TypeScript
  `7.0.2` from pinned devDependencies; package `agent-skills@1.0.0` (MIT, zero
  runtime dependencies, four exact-pinned devDependencies in
  `package-lock.json`). Base commit `729537d986619b39536796ce07acdbd9301cd4b3`
  on branch `pdlc/SPEC-0187-public-contributor-experience-and-onboarding`.
- Only the 10 declared files are changed: `CONTRIBUTING.md`, `AGENTS.md`,
  `SUPPORT.md`, `CODE_OF_CONDUCT.md`,
  `.github/ISSUE_TEMPLATE/bug_report.md`,
  `.github/ISSUE_TEMPLATE/feature_or_architecture_proposal.md`,
  `.github/ISSUE_TEMPLATE/docs_feedback.md`, `.github/PULL_REQUEST_TEMPLATE.md`,
  `docs/evals/contributor-onboarding.md` and this spec. No CODEOWNERS or new
  `.github` config/workflow file was added.
- All checks below are model-free. No paid/model call, network behavioral draw,
  new dependency, lockfile edit or global/user mutation occurred.

## Command existence and content verification

Every documented `npm run <script>` alias was checked against `package.json`
`scripts` and every documented `node scripts/...`/`node bin/...` target was
checked for existence (or glob match) by an ad-hoc model-free Node assertion
script run from the repository root (temporary script under the OS temp
directory, removed after the run; it did not modify the repository). It also
checked relative links/anchors in the new/modified non-scoped docs with the pure
`validateMarkdownLinks` from `scripts/lib/docs-assurance.mjs`, template
frontmatter/required sections, AGENTS length/router/external-internal rules,
SUPPORT/CODE_OF_CONDUCT no-invented-contact/SLA/external-service text,
CONTRIBUTING required sections/commands/security/design/ADR/review wording and
no forced internal artifacts, no email/mailto addresses and no CODEOWNERS.

Observed result (exit 0):

```text
ok contributor surfaces — 9 documents, 8 link-checked, npm scripts=lint,selftest,typecheck,boundaries,check:catalog,docs:check,release:check, checks=passed
```

Documented command inventory verified against repository sources:

| Documented command / alias | Source of truth |
| --- | --- |
| `npm run lint` | `package.json` script (`validate-skills.mjs --root skills`); catalog `validate-skills` |
| `npm run selftest` | `package.json` script; catalog `eval-check`, `eval-harness-tests`, `lib-tests`, `bootstrap-tests`, `check-sensor-parity` |
| `npm run typecheck` | `package.json` script; catalog `typecheck` |
| `npm run boundaries` | `package.json` script; catalog `boundaries` |
| `npm run check:catalog` | `package.json` script; catalog `check-catalog` |
| `npm run docs:check` | `package.json` script; catalog `docs-check` |
| `npm run release:check` | `package.json` script; catalog `release-check` |
| `node scripts/validate-skills.mjs --root skills` | existing file; catalog argv |
| `node scripts/eval.mjs check --root skills` | existing file; catalog argv |
| `node --test scripts/lib/evals/*.test.mjs`, `node --test scripts/lib/*.test.mjs`, `node --test skills/bootstrap-project-harness/scripts/*.test.mjs` | existing test globs; catalog argv |
| `node scripts/check-sensor-parity.mjs`, `node scripts/check-docs-assurance.mjs`, `node scripts/check-catalog.mjs`, `node scripts/check-consumer-smoke.mjs`, `node scripts/check-evidence.mjs`, `node scripts/check-changed-specs.mjs`, `node scripts/spec-check.mjs`, `node scripts/check-capability-transparency.mjs`, `node scripts/check-eval-run.mjs`, `node scripts/release-archive.mjs`, `node scripts/backlog-comment.mjs` | existing script files; catalog/workflow/evidence sources |
| `node scripts/eval.mjs run|compare|inspect` | existing eval CLI operations; local/paid only |
| `node scripts/check-evidence.mjs` | existing local-only script (CI omits because there is no eval store) |
| `git clone`, `git config core.hooksPath .githooks`, `node --version`, `git rev-parse HEAD`, `npm ci --ignore-scripts --no-audit --no-fund` | Git/npm/Node built-ins or existing hook path `.githooks/pre-commit`; no new scripts |

No nonexistent `npm run` alias is documented in the changed contributor files,
and no package script or dependency was added or changed.

## Repository gates and observed results

All commands ran from the working tree with the pinned dev tooling installed by
`npm ci --ignore-scripts --no-audit --no-fund` (51 packages); exit codes and
summaries below are the observed outputs.

| Command | Observed result |
| --- | --- |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `ok docs assurance — 6 documents, 2 SVG diagrams, 4 Mermaid blocks, 2 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-docs-assurance.mjs --json` | exit 0 — `ok: true`; summary `documents: 6, svgDiagrams: 2, mermaidBlocks: 4, externalLinks: 2, errors: 0, warnings: 0`; `findings: 0`; scope lists the six `SCOPED_DOCS` and exempt `docs/specs/**`, `runs/**`, `docs/evals/**` |
| `node scripts/check-catalog.mjs` | exit 0 — `ok check catalog — 15 checks, 4 profiles, 7 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-capability-transparency.mjs` | exit 0 — `ok capability transparency — 6 documents checked` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store /Users/wendell/.local/share/opencode/evals/runs` |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 547, pass 547, fail 0` |
| `npx tsc --noEmit` | exit 0 — no type errors |
| `npm run --silent boundaries` | exit 0 — `no dependency violations found (129 modules, 385 dependencies cruised)` |
| `npm run --silent lint` | exit 0 — `Scanned 18 SKILL.md across 1 roots.` / `All clear.` |
| `npm run --silent selftest` | exit 0 — eval check `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged.` / `No findings.`; evals tests `tests 575, pass 575, fail 0`; lib tests `tests 547, pass 547, fail 0`; bootstrap tests `tests 90, pass 90, fail 0`; sensor parity `2/2 fixtures in parity` |
| `npm run --silent check:catalog` | exit 0 — same 15 checks/4 profiles/7 differences output |
| `npm run --silent docs:check` | exit 0 — same 6-document/2-SVG/4-Mermaid clean output |
| `npm run --silent release:check` | exit 0 — `ok consumer smoke — archive agent-skills@1.0.0 (1); checks 15; isolated HOME unchanged; workspace cleaned` |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0187-public-contributor-experience-and-onboarding.md --base HEAD~1` | exit 0 — `ok .../SPEC-0187-public-contributor-experience-and-onboarding.md — contract holds` (run after the local implementation commit) |
| `git diff --name-only HEAD~1` | exactly the 10 declared files (no undeclared path) |

The docs-assurance scope check is deliberately limited to the six canonical
documents in `SCOPED_DOCS`; the new SUPPORT/CODE_OF_CONDUCT/templates and
`AGENTS.md` are outside that scope and were therefore also checked by the
ad-hoc link/content assertions above. External links are advisory and were not
fetched; historical specs, run records and `docs/evals/` are provenance-exempt.

## Clean-checkout dev path exercise

The documented path was exercised in the **current checkout** (which began with
no `node_modules`, so `npm ci` installed the pinned dev tooling fresh) and in a
**disposable temp copy** of the working tree (temp dir under the OS temp
directory, `node_modules`/`.git` excluded from the copy, local `git init` and
commit inside the temp copy only to emulate checkout metadata; removed after
the run). The temp copy ran every documented command in order:

```sh
node --version
npm ci --ignore-scripts --no-audit --no-fund
npm run --silent lint
npm run --silent selftest
npm run --silent typecheck
npm run --silent boundaries
npm run --silent check:catalog
npm run --silent docs:check
npm run --silent release:check
```

Observed: `v24.22.3`; `npm ci` added 51 packages in 479 ms (466 ms in the
current checkout); every command exited 0 with the summaries above; total
elapsed in the disposable copy including the full `selftest` was 80 seconds
(well under the five-minute guide, one sample on this host, not a benchmark);
the temp copy was removed (`temp_removed=yes`). The current checkout's
`git status` showed only the 10 declared contributor/spec files, with no
lockfile or package change; global state was not mutated.

Honest observation from a first disposable-copy attempt: when the copy was
stripped of `.git` entirely, every command above still passed except
`npm run selftest`, where the repository test `the active spec queue uses exact
files entries` failed (`scripts/lib/evals/speccheck.test.mjs` invokes
`scripts/spec-check.mjs`, which requires a git repository root and exits 2
outside one). A real `git clone` checkout includes `.git`; adding local git
metadata to the disposable copy made the full path pass. This is a git-root
requirement of the spec-queue check, not a defect in the documented commands.

## Limitations and unobserved items

- **Host/target unobserved:** only macOS arm64 with Node `v24.22.3` was
  observed. A fresh network `git clone`, Linux (`ubuntu-24.04` CI), Windows,
  other Node 24 patch releases, GitHub-hosted runners/Actions and live host
  applications (OpenCode/GitHub Copilot CLI/Claude Code) were not exercised or
  claimed verified.
- **GitHub rendering unobserved:** the new issue/PR templates and Markdown
  files were checked structurally (frontmatter keys/sections/content and local
  links); GitHub's template picker/rendering, labels actually existing in the
  repository and any private reporting form enablement are unverified GitHub
  settings.
- **Advisory external links:** docs-assurance never fetches external links and
  the GitHub issue URL was not tested over the network.
- **No behavioural/paid evidence:** no model provider was called, no paid eval
  was run and no behavioural/outcome claim is made; this slice changes
  contributor documentation/templates only.
- **No release claim:** the preview release archive/draft workflow remains
  unobserved live; no npm package, registry release, global installer,
  published artifact, signing/PKI or SLA is claimed.
- **Out of scope by design:** `README.md`/`docs/README.md` redesign (#113 /
  SPEC-0188), dependencies/lockfile/package scripts/CI workflows/policy/agents/
  CODEOWNERS, architecture/code/CLI/contracts/eval harness, history rewrite,
  global mutation, tags and pushes were not touched.
