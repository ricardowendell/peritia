# Readiness reconciliation evidence (SPEC-0216)

This is a docs-only, model-free reconciliation, not production certification.
The measured base and code subject is
`349d55f4aa90d4d8a481cd795bd709de8f9a2076`, tree
`86d9c6b11d16b5df6ed80fdb607dd1c0a4d739a4`; measurements below were taken
before editing the documentation. The subject after these documentation-only
edits differs in those docs, not in the measured code or archive inputs.
The independent review and any merge remain human gates.

## Environment and commands

Observed 2026-12-20 20:51 UTC, Darwin 27.2.0 arm64, macOS 27.2.1
(`26B131`), Node `v24.22.3`, npm `11.19.1`. The worktree was clean at
measurement. Dependencies were installed from the local cache with
`npm ci --ignore-scripts --no-audit --no-fund --silent --offline` (exit 0).
The following are observed local results; timings shown are single-run
`duration_ms` reported by Node, not benchmarks. Checks without reported
durations were not individually timed.

| Command | Result |
| --- | --- |
| `git rev-parse HEAD; git rev-parse HEAD^{tree}; git status --short` | commits/tree as above; clean status |
| `node -p 'require("./package.json").version'` | `1.1.0-preview.1` |
| `git ls-files 'src/*.ts' 'src/**/*.ts' \| wc -l` | 50 tracked TypeScript files including tests |
| `git ls-files '*test.mjs' \| wc -l; git ls-files '*test.ts' \| wc -l` | 104 JavaScript and 4 TypeScript test files |
| `wc -l src/capabilities/profiles/activation.ts scripts/lib/activation-io.mjs src/capabilities/evidence/context.ts` | 178, 28 and 62 lines respectively |
| `git ls-files 'src/capabilities/profiles/activation/**/*.ts' 'src/capabilities/profiles/activation/*.ts' \| wc -l` | 10 tracked activation directory TypeScript files |
| `npm run --silent typecheck` | exit 0, no diagnostics |
| `npm run --silent boundaries` | 174 modules, 565 dependencies, 0 violations |
| `npm run --silent lint:code` | 85 findings across 50 files match 85 baseline entries; 0 new, 0 stale |
| `npm run --silent security:deps` | 1 runtime, 296 dev-only, 297 non-root, 1 permitted install-script entry, 0 errors |
| `node scripts/check-docs-assurance.mjs` | 7 documents, 2 SVG, 7 Mermaid, 3 external links advisory, 0 errors/warnings |
| `node scripts/check-catalog.mjs` | 20 checks, 4 profiles, 8 intentional differences, 0 errors/warnings |
| `node scripts/check-capability-transparency.mjs` | 6 documents checked |
| `node scripts/check-evidence.mjs` | 6 documents, 0 errors/warnings, detector `cf2e2e319d975a5b`; local store observed |
| `node scripts/validate-skills.mjs --root skills` | 18 skills, all clear |
| `node scripts/eval.mjs check --root skills` | 137 cases, 135 runnable, 2 manual, 135 fixtures staged; no findings; unverified-target warnings |
| `node --test scripts/lib/evals/*.test.mjs scripts/lib/*.test.mjs skills/bootstrap-project-harness/scripts/*.test.mjs scripts/check-staleness.test.mjs skills/rust-luminary/scripts/scan.test.mjs 'src/**/*.test.ts'` | 1,447 pass, 0 fail, 87,046.100416 ms |
| `node --test scripts/lib/docs-assurance.test.mjs scripts/lib/check-catalog.test.mjs` | 26 pass, 0 fail, 5,099.583792 ms |
| `npm run --silent selftest` | exit 0, includes standalone tests 7/7 and 4/4, typed tests 11/11, sensor parity 2/2 |
| `node scripts/check-consumer-smoke.mjs --json` | exit 0, 17 checks, 0 findings, 696,198 bytes, SHA-256 `f767e522172d6b91cbf5c6a91c5b65ed9e0a9c7035670d9ff921a0b9b18bf7e0`, `isolatedHomeUnchanged: true`, `cleaned: true`, `keptWorkspace: null` |
| `pdlc preflight` | repo ready for dispatch, 101 specs |

The pipeline lint command from [`docs/pipeline.md`](../pipeline.md) passed
with `npm_config_offline=true` to prevent network access. Pipeline selftest
passed: eval harness 575/575 (9,965.909625 ms), lib 760/760
(81,761.477792 ms), bootstrap 90/90 (1,194.297292 ms), sensor 2/2 and
evidence 6 documents/0 errors/0 warnings. The package selftest additionally
includes the two standalone suites and typed tests. These are different
command scopes; do not add their totals to the combined test run.

The current consumer-smoke archive has the same bytes and digest as the
independently recorded [preview candidate evidence](preview-release-readiness.md),
which records 268 manifest entries, 269 tar entries, extracted dogfood and
negative controls on its earlier final candidate tree. The present smoke
reports untagged source metadata (`tag: null`, `commit: null`, `validated:
false`); a future tagged artifact may differ. Its 9-file Commander closure
is an integrity/allowlist observation, not authenticity.

Static inspection of [the workflow](../../.github/workflows/skills.yml) shows
`static`, `tests` and `release` jobs on `ubuntu-24.04`, with a `validate`
aggregate that runs always and requires all three results to be success.
This is configuration, not an observed GitHub Actions run or evidence of a
required status check.

## Stale claims corrected

| Earlier matrix claim | Replacement evidence |
| --- | --- |
| Activation 3,561-line monolith and 3,874-line I/O adapter; decomposition not done | Current barrels 178 and 28 lines; [activation decomposition evidence](activation-domain-decomposition.md); decomposition does not prove cohesion. |
| 15 typed modules, boundaries 139/412, lib suite 648 | 50 tracked TypeScript files including tests; boundaries 174/565/0; lib suite 760/760 locally. |
| Two standalone suites unwired, no typed-test discovery | Package selftest and static workflow tests job wire both standalone suites and `src/**/*.test.ts`; observed 7/7, 4/4 and 11/11. |
| Lint unadopted | Local Oxlint baseline 85 findings in 50 files, 0 new/stale; not a zero-finding claim. |
| 15 checks, 7 differences; docs 6/2/4 | Catalog 20/4/8; docs assurance 7 documents, 2 SVG, 7 Mermaid. |
| No offline dependency baseline | Current checker validates lock/policy metadata; it is not an advisory scanner. See [security evidence](dependency-security-baseline.md). |
| Old 633,092-byte archive/digest and pre-preview release | Current untagged preview smoke 696,198 bytes and full SHA above; 268 entries recorded in candidate evidence. |
| Older single-job CI wording | Static three work jobs plus aggregate described above; live execution unknown. |
| Current timing implied by V2.28 samples | Older measurements are historical; this slice only reports observed suite timing and does not rerun the activation protocol. |

## Limits

Only one macOS host was observed; no live Linux CI, GitHub required-check,
branch-protection, ruleset, account or scanner settings were verified. A macOS
runner was declined by a human; Windows is unsupported. No live tag, draft,
publication, external consumer migration or paid/model draw occurred. No
network lookup was performed. There is no signature, PKI, SBOM,
attestation or advisory-clean claim. Historical performance samples are
descriptive, with no threshold or extrapolation. A green local gate is not
proof of production readiness, semantic quality or external outcome.
