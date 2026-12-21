# Readiness reconciliation evidence (SPEC-0216)

This is a docs-only, model-free reconciliation, not production certification.
The measured final candidate commit is
`e2619354d884e7d651481b0b7cd1b3e984486756`, tree
`dbdbdf89872da6e1459538994ea8f1750e340cb5`, after SPEC-0218/SPEC-0216 and the
SPEC-0219 `CHANGELOG.md` candidate edit. Measurements below were taken on a
clean worktree at C before editing; the later evidence commit E changes only
documentation paths excluded from the release archive, and an archive rebuild
from clean E reproduced the same untagged bytes/SHA-256. The earlier
SPEC-0216 measurement at `b680207` (703,408 bytes, SHA-256 `e3904862…`) is
historical because the candidate `CHANGELOG.md` changed archive inputs. The
independent review and any merge remain human gates.

## Environment and commands

Observed 2026-12-21 15:15 UTC, Darwin 27.2.0 arm64, macOS 27.2.1
(`26B131`), Node `v24.22.3`, npm `11.19.1`. Dependencies were installed from
the local cache with `npm ci --ignore-scripts --no-audit --no-fund --silent
--offline` (exit 0). These are single-host local observations; timings are
single-run Node `/usr/bin/time` observations, not benchmarks. Checks without a
reported duration were not individually timed.

| Command | Result |
| --- | --- |
| `git rev-parse HEAD; git rev-parse HEAD^{tree}; git status --short` | candidate C/tree above; clean worktree at measurement |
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
| `node --test scripts/lib/docs-assurance.test.mjs` | 15 pass, 0 fail, 489.480625 ms |
| `node --test scripts/lib/check-catalog.test.mjs` | 11 pass, 0 fail, 4,989.200125 ms |
| `node --test scripts/lib/preview-release-readiness.test.mjs` | 4 pass, 0 fail, 3,187.131208 ms |
| `node --test scripts/lib/release-archive.test.mjs` | 16 pass, 0 fail, 15,352.325334 ms |
| `node --test scripts/lib/consumer-smoke.test.mjs` | 5 pass, 0 fail, 8,064.9505 ms |
| `node --test scripts/lib/cli-contract.test.mjs` | 9 pass, 0 fail, 23,999.536125 ms |
| `node --test scripts/lib/dependency-baseline.test.mjs` | 4 pass, 0 fail, 3,538.067333 ms |
| `npm run --silent selftest` | exit 0; totals **1,457 pass, 0 fail** across 575 eval + 770 lib + 90 bootstrap + 7 staleness + 4 rust-luminary + 11 typed tests; suite durations 10,524.779625 / 83,970.932084 / 1,218.354 / 234.166708 / 8,155.259542 / 111.256333 ms; wall time about 110.4 s |
| `node scripts/check-consumer-smoke.mjs --json` | exit 0, 17 checks, 0 findings, **703,565 bytes**, SHA-256 `819b6ef01981b8c9b883d1f1c6b9178f72c02f853fbb83d39fd87f789216096e`, `isolatedHomeUnchanged: true`, `cleaned: true`, `keptWorkspace: null` |
| `node scripts/release-archive.mjs build --out <temp> --json` + tar listing | untagged source `{tag:null,commit:null,validated:false}`; 269 manifest entries and 270 tar entries; 9-file Commander closure; temp output removed |
| `node scripts/release-archive.mjs validate-tag --tag v1.1.0-preview.1 --json` | exit 0, `ok: true`, package `agent-skills@1.1.0-preview.1`, findings `[]` |
| `pdlc preflight` | repo ready for dispatch, 105 specs |

The component policy checks (`validate-skills`, offline `npm ci`, boundaries,
eval check, selftest, sensor parity and evidence check) passed locally with
network unavailable. The full selftest and the targeted archive/readiness tests
use different command scopes; do not add their totals together. The current
untagged smoke archive is measured on final candidate C; the refreshed
[preview-release-readiness page](preview-release-readiness.md) records the
same final-candidate facts, while the prior `55d1491` and `b680207`
observations are historical. Its 9-file Commander closure is an integrity/allowlist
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
| Earlier SPEC-0216 measurement at `b680207` (1,457 tests, 175/567 boundaries, 703,408-byte archive `e3904862…`) | Historical after the SPEC-0219 `CHANGELOG.md` candidate edit; current candidate C has the same 1,457 tests and 175/567/0 boundaries, with final archive 703,565 bytes / `819b6ef0…` and 269 manifest / 270 tar entries. |
| Two standalone suites unwired, no typed-test discovery | Package selftest and static workflow tests job wire both standalone suites and `src/**/*.test.ts`; observed 7/7, 4/4 and 11/11. |
| Lint unadopted | Local Oxlint baseline 85 findings in 50 files, 0 new/stale; not a zero-finding claim. |
| 15 checks, 7 differences; docs 6/2/4 | Catalog 20/4/8; docs assurance 7 documents, 2 SVG, 7 Mermaid. |
| No offline dependency baseline | Current checker validates lock/policy metadata; it is not an advisory scanner. See [security evidence](dependency-security-baseline.md). |
| Old 633,092-byte archive/digest and pre-preview release | Current untagged preview smoke is 703,565 bytes with SHA-256 `819b6ef01981b8c9b883d1f1c6b9178f72c02f853fbb83d39fd87f789216096e`, 269 manifest and 270 tar entries, 40 runtime libraries; source metadata untagged. |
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
