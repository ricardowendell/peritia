# StyleSeed assurance comparison and missing regressions — model-free verification

Model-free evidence for `SPEC-0232` (`V2.33.0`, issue `#121`, `TASK-257`). This
slice adds a pinned read-only reference comparison
(`docs/analysis/evidence/styleseed-assurance-comparison.md`), the single missing
model-free changed-check-method regression
(`scripts/lib/evidence-assurance-comparison.test.mjs`) and this evidence record.
It changes no runtime, CLI, validator, gate, collector, review-ready,
assurance, semantic, contract, store, schema, version, fixture, prompt,
glossary, ADR, policy, authority or dependency/package/lock/CI behavior. No
StyleSeed file was copied, vendored, imported, packaged, archived or executed.

## Pinned upstream inputs (read-only reference, not vendored)

Reference: `https://github.com/bitjaru/styleseed`, commit
`6f890b33f7e0515370dda30f8016634981bc7aff`.

| Upstream path at the pinned commit | Bytes | Lines | SHA-256 |
| --- | ---: | ---: | --- |
| `engine/.claude/skills/styleseed/workflows/ss-score/scripts/evidence-gate.mjs` | 18,413 | 358 | `94d5e8dffc92cf9c3f652cc5c113d21f42090eb9fcd4d1367d2546ed369021ff` |
| `engine/.claude/skills/styleseed/workflows/ss-score/references/gate-run.schema.json` | 1,738 | 33 | `6327078f855176822d6e3f4013ddf6bf23849633c072565e5a3a2f79518d7181` |
| `engine/.claude/skills/styleseed/workflows/ss-score/scripts/evidence-contract.mjs` | 16,257 | 278 | `ec432e45f22bfd83d9d5d6e6d6b07bc4c776b4d6ccfa80f89a9fcc386f0f4b9b` |

These hashes/bytes/lines were observed from the pinned local read-only copy
outside the repository (`wc -c`, `wc -l`, `shasum -a 256`) and match the spec.
The files are not present in the repository, archive or tests.

## Measurement context and honest limits

- **Host/environment (single macOS host):** `Darwin arm64` (`macOS 27.2.1`),
  Apple M4 Max, 14 logical CPUs, Node `v24.22.3`, Git `2.56.1`. Linux/Windows
  behavior and other hosts were not measured.
- **Model-free/offline:** every command below uses local files/tools only. No
  network, model/provider, paid draw, run directory under
  `~/.local/share/opencode/evals/runs/` or upstream execution occurred.
- **Descriptive only:** timings are single observed samples of `node --test` on
  this one host, not a controlled benchmark, statistical measurement,
  performance claim or adoption claim. The StyleSeed gate was **not executed**
  end-to-end; the cost section is static footprint plus single-host descriptive
  Peritia test timing.
- **Read-only comparison:** no runtime behavior, authority, approval/merge
  grant or second kernel is introduced. `docs/analysis/evidence/styleseed-assurance-comparison.md`
  records the property matrix, dispositions and limitations; Peritia has no
  visual/code/temporal scoring pipeline or human acceptance report artifact
  (`not-applicable`/`partial`, not claimed as covered).

## Exact commands and results

Run from the worktree root (all model-free):

```sh
node --test scripts/lib/evidence-assurance-comparison.test.mjs
# tests 1, pass 1, fail 0, duration_ms 608.226959 (observed single run;
# earlier isolated run duration_ms 2026.036708; focused-loop sample 10635.824292)

node --test scripts/lib/review-collector.test.mjs
# tests 22, pass 22, fail 0, duration_ms 28072.614084 (observed run)

node --test scripts/lib/review-gate.test.mjs
# tests 18, pass 18, fail 0, duration_ms 249.952042 (observed run)

node --test scripts/lib/evidence-review-ready.test.mjs
# tests 11, pass 11, fail 0, duration_ms 20465.586542 (observed run)

node --test scripts/lib/evidence-assurance.test.mjs
# tests 12, pass 12, fail 0, duration_ms 23422.310417 (observed run)

node --test scripts/lib/evidence-contract.test.mjs
# tests 13, pass 13, fail 0, duration_ms 146.509625 (observed run)

node --test scripts/lib/evidence-vertical-journey.test.mjs
# tests 4, pass 4, fail 0, duration_ms 21973.620959 (observed run)

node --test scripts/lib/assurance-domain-typed.test.mjs
# tests 7, pass 7, fail 0, duration_ms 330.85575 (observed run)

node --test scripts/lib/evidence-semantic-projection.test.mjs
# tests 69, pass 69, fail 0, duration_ms 274.249833 (observed run)

node --test scripts/lib/property-invariants.test.mjs
# tests 12, pass 12, fail 0, duration_ms 1727.379584 (observed run)

node --test scripts/lib/release-archive.test.mjs
# tests 16, pass 16, fail 0, duration_ms 37067.197583 (observed run)

node --test scripts/lib/review-schema-parity.test.mjs
# tests 7, pass 7, fail 0, duration_ms 190.704625 (observed run)

node --test "src/**/*.test.ts"
# tests 20, pass 20, fail 0, duration_ms 253.044708 (observed run)

node --test scripts/lib/*.test.mjs
# tests 913, pass 913, fail 0, duration_ms 203881.578416 (observed run;
# includes the new test)

npm run --silent typecheck
# tsc --noEmit: no errors (observed exit 0)

npm run --silent lint:code
# ok code lint — 85 findings across 60 files match 85 explicit baseline entries; 0 new, 0 stale

npm run --silent boundaries
# ✔ no dependency violations found (188 modules, 600 dependencies cruised)

npm run --silent release:check
# ok consumer smoke — archive agent-skills@1.1.0-preview.1 (1); checks 17; isolated HOME unchanged; workspace cleaned

node scripts/check-docs-assurance.mjs
# ok docs assurance — 7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings

node scripts/check-catalog.mjs
# ok check catalog — 20 checks, 4 profiles, 8 intentional differences; 0 errors, 0 warnings

node scripts/check-evidence.mjs
# 6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store /Users/wendell/.local/share/opencode/evals/runs

node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

npm run --silent selftest
# exit 0; observed stage summaries: evals 575 pass/0 fail, lib 913 pass/0 fail,
# bootstrap 90 pass/0 fail, staleness 7 pass/0 fail, rust-luminary 4 pass/0 fail,
# typed 20 pass/0 fail, sensor parity 2/2 fixtures (clean/mixed)

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0232-styleseed-assurance-comparison-and-missing-regressions.md --base HEAD~1
# ok docs/specs/active/SPEC-0232-styleseed-assurance-comparison-and-missing-regressions.md — contract holds (exit 0; observed after the local commit)
```

## Scenario coverage matrix

| `#121` scenario | Label | Exact test citation(s) |
| --- | --- | --- |
| Tampered attached report | `covered-by-existing` | `scripts/lib/evidence-review-ready.test.mjs` — "unsupported version, missing/malformed manifest, invalid artifacts, tampering and missing required receipt fail closed with exit 1 projections"; `scripts/lib/evidence-assurance.test.mjs` — "actual public CLI review gate and evidence exits plus separate-workspace bundle export/inspect round-trip"; `scripts/lib/evidence-vertical-journey.test.mjs` — "stale, forged, removed, unknown, missing, corrupt and truncated evidence are refused without writes" |
| Relevant versus unrelated dirty edit | `covered-by-existing` | `scripts/lib/review-collector.test.mjs` — "working-tree digest covers tracked changes/untracked content and excludes ignored files"; `scripts/lib/evidence-review-ready.test.mjs` — "dependency and applicability invalidation matrix reports exact states, reasons and exits" |
| Transitive input | `covered-by-existing` | `scripts/lib/evidence-review-ready.test.mjs` — "dependency and applicability invalidation matrix reports exact states, reasons and exits" |
| Changed check method | `regression-added` | `scripts/lib/evidence-assurance-comparison.test.mjs` — "changing a check method for the same id rejects receipt reuse with policy_mismatch and executes fresh" (missing before this spec; only new test added) |
| Empty/skipped required scenario | `covered-by-existing` | `scripts/lib/review-gate.test.mjs` — "enforced boundary yields incomplete for missing observations, handover, inputs and check definitions"; "enforced boundary rejects self-authored/unprotected receipts and never counts embedded receipts as observed"; `scripts/lib/review-collector.test.mjs` — "read/Git failures distinguish ENOENT, unreadable inputs and git failures; required unreadable inputs fail closed" |
| Superseded acceptance | `covered-by-existing` | `scripts/lib/assurance-domain-typed.test.mjs` — "semantic support, exception and provenance states stay distinct and never grant authority"; `scripts/lib/evidence-vertical-journey.test.mjs` — "isolated implementation-to-review and resumed-agent journey is direct-versus-stored equivalent with post-green invalidation" |
| Unknown dependency closure conservative | `covered-by-existing` (Peritia-only; StyleSeed side `partial`/`not-applicable`) | `scripts/lib/evidence-review-ready.test.mjs` — "dependency and applicability invalidation matrix reports exact states, reasons and exits"; "informational and required manifest unknowns and receipt-level lineage unknowns are distinct"; `scripts/lib/evidence-semantic-projection.test.mjs` — "regression: unknown scope is always conservative and never preserved or complete" |

## Static footprint and local cost observations

Static footprint (`wc -c`, `wc -l`, export/function/static-test counts measured
from the files):

| Surface | Files | Bytes | Lines | Symbols / tests |
| --- | ---: | ---: | ---: | --- |
| Pinned StyleSeed reference (not vendored) | 3 | 36,408 | 669 | `evidence-gate.mjs`: 18,413 B / 358 L / 19 functions / 1 export; `evidence-contract.mjs`: 16,257 B / 278 L / 17 functions / 12 exports; `gate-run.schema.json`: 1,738 B / 33 L / no functions |
| Peritia owner modules compared | 6 | 306,304 | 8,309 | `src/capabilities/evidence/{review-gate,review-ready,contract,eligibility,semantic-projection}.ts` + `src/adapters/evidence/git-observation.ts`: 177 functions / 195 exported declarations |
| Focused existing assurance test files | 8 | 430,881 | 10,502 | 99 top-level `test(` declarations (raw grep count 101 includes two template-literal generated-test strings in `evidence-vertical-journey.test.mjs`); 156 observed runtime tests across the 8 listed focused suites (generated fixture cases included) |
| New comparison regression test | 1 | 5,517 | 145 | 1 static/runtime test |

Measured Peritia local timing for the 9 focused suites (single-host, one
observed sample each, model-free): comparison test `608.226959` ms (observed
range across isolated runs `608.226959`–`10635.824292` ms; descriptive only),
review-collector `28072.614084` ms, review-gate `249.952042` ms,
evidence-review-ready `20465.586542` ms, evidence-assurance `23422.310417` ms,
evidence-contract `146.509625` ms, evidence-vertical-journey `21973.620959` ms,
assurance-domain-typed `330.85575` ms, evidence-semantic-projection
`274.249833` ms; full `scripts/lib/*.test.mjs` `203881.578416` ms for
`913` passing tests. StyleSeed was **not executed end-to-end**, so there is no
upstream timing or performance comparison; this is static footprint plus
single-host descriptive timing, not a controlled benchmark, performance or
adoption claim.

## No-runtime / no-behavior / no-paid-draw statement

No runtime/CLI/validator/gate/collector/review-ready/assurance/semantic/
contract/store behavior, schema, version, frozen fixture/E3/review fixture,
prompt, glossary, ADR, history, policy, authority, dependency, package,
lockfile, CI or archive content changed. Only the four declared implementation
files changed. No upstream code/schema/fixture was copied, vendored, imported
or executed; no second kernel or dependency was added; no network, model,
provider call or paid draw was used by tests, gates or this evidence record.
