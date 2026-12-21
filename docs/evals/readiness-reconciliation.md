# Readiness reconciliation evidence (SPEC-0216)

This is a docs-only, model-free reconciliation, not production certification.
The measured integration base is
`eb41bcd2e5a3a63f8c5375552c8866e3f1536656` (main with SPEC-0218 merged); the
measured worktree subject before these documentation edits was
`b680207570d7f6aea44f0f40d4ab4fcc03712c0f`, tree
`7bdeeea9e4df5bc7adf2df3ff4c9d185c4a221cf`. That worktree merged current main
with the prior reconciliation docs; measurements below were taken on a clean
worktree before editing. The subsequent documentation-only edits change only
these declared docs, not code, tests, dependencies, workflows or archive inputs.
The independent review and any merge remain human gates.

## Environment and commands

Observed 2026-12-21 14:41 UTC, Darwin 27.2.0 arm64, macOS 27.2.1
(`26B131`), Node `v24.22.3`, npm `11.19.1`. Dependencies were installed from
the local cache with `npm ci --ignore-scripts --no-audit --no-fund --silent
--offline` (exit 0). These are single-host local observations; timings are
single-run Node `/usr/bin/time` observations, not benchmarks. Checks without a
reported duration were not individually timed.

| Command | Result |
| --- | --- |
| `git rev-parse HEAD; git rev-parse HEAD^{tree}; git status --short` | base/subject identity above; clean worktree at measurement |
| `node -p 'require("./package.json").version'` | `1.1.0-preview.1` |
| `git ls-files 'src/*.ts' 'src/**/*.ts' \| wc -l` | 50 tracked TypeScript files including tests |
| `git ls-files '*test.mjs' \| wc -l; git ls-files '*test.ts' \| wc -l` | 105 JavaScript and 4 TypeScript test files |
| `wc -l src/capabilities/profiles/activation.ts scripts/lib/activation-io.mjs src/capabilities/evidence/context.ts` | 178, 28 and 62 lines respectively |
| `git ls-files 'src/capabilities/profiles/activation/**/*.ts' 'src/capabilities/profiles/activation/*.ts' \| wc -l` | 10 tracked activation directory TypeScript files |
| `npm run --silent typecheck` | exit 0, no diagnostics |
| `npm run --silent boundaries` | 175 modules, 567 dependencies, 0 violations |
| `npm run --silent lint:code` | 85 findings across 50 files match 85 baseline entries; 0 new, 0 stale |
| `npm run --silent security:deps` | 1 runtime, 296 dev-only, 297 non-root, 1 permitted install-script entry, 0 errors |
| `node scripts/check-docs-assurance.mjs` | 7 documents, 2 SVG, 7 Mermaid, 3 external links advisory, 0 errors/warnings |
| `node scripts/check-catalog.mjs` | 20 checks, 4 profiles, 8 intentional differences, 0 errors/warnings |
| `node scripts/check-capability-transparency.mjs` | 6 documents checked |
| `node scripts/check-evidence.mjs` | 6 documents, 0 errors/warnings, detector `cf2e2e319d975a5b`; local store observed |
| `node scripts/validate-skills.mjs --root skills` | 18 skills, all clear |
| `node scripts/eval.mjs check --root skills` | 137 cases, 135 runnable, 2 manual, 135 fixtures staged; no findings; unverified-target warnings |
| `node --test scripts/lib/docs-assurance.test.mjs scripts/lib/check-catalog.test.mjs` | 26 pass, 0 fail, 5,067.098791 ms |
| `npm run --silent selftest` | exit 0; totals **1,457 pass, 0 fail** across 575 eval + 770 lib + 90 bootstrap + 7 staleness + 4 rust-luminary + 11 typed tests; observed suite durations 11,668.717791 / 90,414.665958 / 1,289.19225 / 248.98675 / 9,260.353708 / 109.303292 ms; wall time about 120.2 s |
| `node --test scripts/lib/preview-release-readiness.test.mjs scripts/lib/release-archive.test.mjs` | 20 pass, 0 fail, 16,176.249875 ms |
| `node scripts/check-consumer-smoke.mjs --json` | exit 0, 17 checks, 0 findings, **703,408 bytes**, SHA-256 `e3904862048d1f1859bfb658f79018097d41de1ae3293d359a0cc822626b62e2`, `isolatedHomeUnchanged: true`, `cleaned: true`, `keptWorkspace: null` |
| `node scripts/release-archive.mjs build --out <temp> --json` + tar listing | untagged source `{tag:null,commit:null,validated:false}`; 269 manifest entries and 270 tar entries; 9-file Commander closure; temp output removed |
| `pdlc preflight` | repo ready for dispatch, 105 specs |

The component policy checks (`validate-skills`, offline `npm ci`, boundaries,
eval check, selftest, sensor parity and evidence check) passed locally with
network unavailable. The full selftest and the targeted archive/readiness tests
use different command scopes; do not add their totals together. The current
untagged smoke archive is measured on this subject; the earlier
[preview-release-readiness page](preview-release-readiness.md) records the
prior `55d1491` candidate and is historical until SPEC-0219 refreshes final
release evidence. Its 9-file Commander closure is an integrity/allowlist
observation, not authenticity.

Static inspection of [the workflow](../../.github/workflows/skills.yml) shows
`static`, `tests` and `release` jobs on `ubuntu-24.04`, with a `validate`
aggregate that runs always and requires all three results to be success.
This is configuration, not an observed GitHub Actions run or evidence of a
required status check.

## Stale claims corrected

| Earlier matrix claim | Replacement evidence |
| --- | --- |
| Activation 3,561-line monolith and 3,874-line I/O adapter; decomposition not done | Current barrels 178 and 28 lines; [activation decomposition evidence](activation-domain-decomposition.md); decomposition does not prove cohesion. |
| 15 typed modules, boundaries 139/412, lib suite 648 | 50 tracked TypeScript files including tests; boundaries 175/567/0; lib suite 770/770 locally. |
| Earlier interim reconciliation at `349d55f` (1,447 tests, 174/565 boundaries, 760 lib tests) | Current measured subject has 1,457 selftest cases, boundaries 175/567/0, lib suite 770/770 and 105 JavaScript + 4 TypeScript test files. |
| Two standalone suites unwired, no typed-test discovery | Package selftest and static workflow tests job wire both standalone suites and `src/**/*.test.ts`; observed 7/7, 4/4 and 11/11. |
| Lint unadopted | Local Oxlint baseline 85 findings in 50 files, 0 new/stale; not a zero-finding claim. |
| 15 checks, 7 differences; docs 6/2/4 | Catalog 20/4/8; docs assurance 7 documents, 2 SVG, 7 Mermaid. |
| No offline dependency baseline | Current checker validates lock/policy metadata; it is not an advisory scanner. See [security evidence](dependency-security-baseline.md). |
| Old 633,092-byte archive/digest and pre-preview release | Current untagged preview smoke is 703,408 bytes with SHA-256 `e3904862048d1f1859bfb658f79018097d41de1ae3293d359a0cc822626b62e2`, 269 manifest and 270 tar entries; source metadata untagged. |
| Older single-job CI wording | Static three work jobs plus aggregate described above; live execution unknown. |
| Current timing implied by V2.28 samples | Older measurements are historical; this slice reports the observed single-host selftest suite durations and wall time and does not rerun the activation protocol. |

## Limits

Only one macOS host was observed; no live Linux CI, GitHub required-check,
branch-protection, ruleset, account or scanner settings were verified. A macOS
runner was declined by a human; Windows is unsupported. No live tag, draft,
publication, external consumer migration or paid/model draw occurred. No
network lookup was performed. There is no signature, PKI, SBOM,
attestation or advisory-clean claim. Historical performance samples are
descriptive, with no threshold or extrapolation. A green local gate is not
proof of production readiness, semantic quality or external outcome.
