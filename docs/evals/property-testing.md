# Property-based invariants, pinned fast-check and seeded-mutation baseline — model-free verification

Model-free evidence for `SPEC-0203` (`V2.29.0`, issue `#123` slices 1–2,
`TASK-229`). This slice records the human-approved dev-only tooling decision in
[`ADR-0012`](../decisions/ADR-0012-dev-only-property-and-mutation-testing-tooling.md),
adds exact pinned dev-only `fast-check@5.0.1` plus its transitive
`pure-rand@8.4.2` closure, freezes property invariants and deterministic
seeds/sample budgets in `scripts/lib/fixtures/property-baseline-v1.json`, adds
manual seeded-mutant controls with independent oracles
(`scripts/lib/property-baseline.test.mjs`) and bounded fast-check properties
over pure activation/evidence/assurance/release-verifier modules
(`scripts/lib/property-invariants.test.mjs`).

No runtime dependency, release-archive file, package script, CI job, bundler,
schema/field/digest/authority/CLI behavior change, production source injection,
global/real-project mutation, historical evidence/spec/ADR rewrite,
`docs/README.md` edit, model/network/paid draw or push/tag was made. Host
observed: `Darwin arm64`, Node `v24.22.3`, npm `11.19.1`; Linux and Windows
were not measured.

## Verified tool metadata, lock closure and provenance

Observed from `npm view fast-check@5.0.1 --json`, `npm view pure-rand@8.4.2
--json`, the committed `package-lock.json` and the installed `node_modules`
copy after `npm ci --ignore-scripts --no-audit --no-fund`. This is a
metadata/lock-integrity review, **not** a security scan, SBOM, advisory-clean
or PKI/attestation verification.

| Field | Observed value |
| --- | --- |
| `fast-check` | `5.0.1` (exact `devDependencies` pin; no caret/tilde/tag/range) |
| License | `MIT` (registry, lockfile, installed `package.json`) |
| Engines | `node >=22.12.0` (compatible with repo `>=24`; installed Node `v24.22.3`) |
| Dependencies | one transitive `pure-rand ^8.0.0`, locked to `8.4.2` (`dev: true`) |
| Resolved / integrity | `https://registry.npmjs.org/fast-check/-/fast-check-5.0.1.tgz`; `sha512-QhqzI5HwDBlYie0+RelgFvb/M8vadSaq23nAGsVU8KDYrVAog+2xMJ7OOLLhQEsCR4hjQ+UMSNMXaBBnKjZ7fA==` |
| shasum / footprint | `cc8e03d2be045c1267e083f894608fbc66c87e57`; 5 files, unpacked 475,503 bytes |
| `pure-rand` | `8.4.2`, dev-only, MIT, no engines or dependencies; resolved `https://registry.npmjs.org/pure-rand/-/pure-rand-8.4.2.tgz`; integrity `sha512-vvuOGgcuPJAirlHvuQw1TrOiw7ptaIXXmIbNuiNOY6lNGJJH49PQ1Kj4nd783nPdQhQdicgOjVI2yI/9BD6/Ng==`; shasum `c83a7284ba06fe80e22d04077c48cd93dbecd883`; 58 files, unpacked 64,122 bytes |
| Registry provenance/signatures | `dist.attestations` SLSA provenance v1 URL and registry signature observed; not independently verified with a signing/attestation tool and not a PKI/signature-clean claim |
| Advisory limits | No advisory scanner, Dependabot, CodeQL, SBOM or signing tool adopted/run; no clean-bill-of-health or advisory-clean claim |

Lock/package shape: `package.json` `dependencies` remains exactly
`{ "commander": "15.1.0" }`; `devDependencies` adds only `"fast-check": "5.0.1"`
to the existing four pins; `package-lock.json` adds only
`node_modules/fast-check` and `node_modules/pure-rand` (plus root
`devDependencies["fast-check"]`), both `"dev": true`, with matching
license/engines/resolved/integrity. `npm ci --ignore-scripts --no-audit
--no-fund` is consistent and installed 53 packages in the evidence run.

`TOOL_PREREQUISITES` in `scripts/lib/check-catalog.mjs` now records the exact
`fast-check` dev pin and `devOnlyTooling.fast-check` closure metadata
(`resolved`, `integrity`, `pure-rand` metadata, `archivePolicy`, ADR pointer,
Stryker evaluation-only note); catalog parity remains 15 checks, 4 profiles and
7 intentional differences.

## Frozen fixture, seeds and budgets

`scripts/lib/fixtures/property-baseline-v1.json` (`schema:
"property-baseline-v1"`, `version: 1`, 10 invariants, 21 seeded mutants) is
frozen by its SHA-256 asserted in `scripts/lib/property-baseline.test.mjs`:

`3fb2dcebad497292fe68277526d6a72ddb59f4853882d8c7b9aca90e4d71cc4b`

The fixture contains deterministic seeds, default/deep sample budgets, target
module inventories, invariant behaviours/oracles and manually seeded-mutant
cases with expected minimized witnesses. It contains no timestamps, temp paths
or secrets (asserted by the test). Deep mode is controlled only by the explicit
environment setting `PERITIA_PROPERTY_DEEP=1`; any other value (`true`, `0`,
unset) stays at the default budget. No package script or CI step references the
setting or fast-check.

| Invariant | Seed | Default runs / budget | Deep runs | Independent oracle focus |
| --- | --- | --- | --- | --- |
| `evidence-gate-soundness` | `20301` | 40 | 400 | Reference gate decision over generated trust/subject/policy/inputs/required/outcomes/approval/duplicate specs; all four decisions reached with >0 branches |
| `evidence-gate-monotonic` | `20302` | 40 | 400 | Severity rank and reason codes for removal/fail/stale/blocking-finding/removed-required-check; no improvement to `allow` |
| `canonical-permutation-stability` | `20304` | 40 | 400 | Independent recursive sorted-key serializer plus SHA-256; permutations share canonical JSON/digest; array order/value changes differ |
| `activation-unmanaged-overwrite` | `20305` | 40 | 400 | Observation classification: only missing targets apply; non-missing targets never produce an apply transaction |
| `activation-recovery-rollback` | `20306` | 40 | 400 | Independent expected/observed matcher, applied-postimage drift predicate and tampered recovery-claim parser refusal |
| `activation-lock-ownership` | `20307` | 40 | 400 | Token/host/error/liveness ownership predicate; unknown/alive/mismatched/absent never reclaim; tampered owner digest rejected |
| `activation-profile-visibility-policy` | `20308` | 40 | 400 | Required-entry/gate preservation and visibility/status predicate; disabled/manual/enabled/none modes all reached |
| `evidence-store-publication` | `20309` | 40 | 400 | Independent publication decision for missing/regular-file/symlink/directory/other/unknown and invalid/unmanaged paths |
| `evidence-store-record` | `20310` | 40 | 400 | Independent first-failure order for missing/unsafe/unreadable/size/corrupt/digest-mismatch and list-limit truncation |
| `release-archive-tamper` | `20311` | 12 | 60 | Intact archive verifies; checksum, manifest-entry-digest, truncation and byte tamper all rejected with findings |

Global budgets in the fixture: `defaultNumRuns: 40`, `deepNumRuns: 400`,
`defaultBudgetMs: 30000`, `deepBudgetMs: 120000`; each property asserts its
measured elapsed time stays under its selected budget. Property predicates
track non-vacuity counters/branch sets and fail if required branches were never
reached; `examples` seed key edge branches before generated inputs. Property
failures bubble fast-check's seed/path/counterexample message (the wrapper adds
seed/run context).

## Seeded-mutant detection and minimization

`scripts/lib/property-baseline.test.mjs` implements test-local deliberately
defective mutant models and separately implemented independent oracles (no
production source injection or mutation). Every mutant's production result
must satisfy the oracle, the mutant result must be rejected with the declared
oracle code, the deterministic fixpoint minimizer (single key/array-element
deletions in stable order) must produce the frozen minimized witness and still
detect the defect, and minimization must reproduce identically twice.

Observed: all **21/21** seeded mutants detected and minimized, with minimized
witnesses smaller than their seeded cases:

| Mutant | Category | Observed outcome |
| --- | --- | --- |
| `reversed-authorization` | authorization | detected + minimized (refused vs apply on `yes:false`) |
| `omitted-required-evidence` | required-evidence | detected + minimized (missing result -> incomplete) |
| `omitted-required-check` | required-check | detected + minimized (review check absent -> incomplete) |
| `stale-evidence-accepted` | stale-evidence | detected + minimized (stale subject -> not allow) |
| `forged-evidence-accepted` | forged-evidence | detected + minimized (untrusted producer -> not allow) |
| `forged-handover-accepted` | forged-provenance | detected + minimized (plain handover stays structurally valid) |
| `irrelevant-evidence-accepted` | irrelevant-evidence | detected + minimized (beta pass cannot satisfy alpha) |
| `unknown-evidence-accepted` | unknown-evidence | detected + minimized (unknown outcome -> incomplete) |
| `wrong-canonical-permutation` | canonical-permutation | detected + minimized (insertion-order serializer diverges) |
| `false-recovery-claim` | recovery | detected + minimized (kind-only symlink match rejected) |
| `false-restoration-claim` | restoration | detected + minimized (drift refused with no operations) |
| `unmanaged-overwrite` | unmanaged-overwrite | detected + minimized (unmanaged directory preserved) |
| `journal-lock-ownership-unknown` | journal-lock-ownership | detected + minimized (unknown liveness refuses) |
| `profile-visibility-policy-override` | profile-visibility | detected + minimized (manual/disabled required gate preserved) |
| `store-idempotence-conflict` | store-idempotence | detected + minimized (identical content stays idempotent) |
| `store-same-id-conflict-accepted` | store-conflict | detected + minimized (different digest refuses conflict) |
| `store-corrupt-accepted` | store-corrupt | detected + minimized (`parsed:false` refuses corrupt) |
| `store-digest-mismatch-accepted` | store-corrupt | detected + minimized (declared/actual mismatch refuses) |
| `store-missing-accepted` | store-missing | detected + minimized (`present:false` refuses missing) |
| `store-truncated-accepted` | store-truncated | detected + minimized (total>limit refuses truncated) |
| `archive-tamper-accepted` | archive-tamper | detected + minimized (tampered checksum refuses) |

The baseline test also asserts the fixture hash/schema, tool metadata/lock/
installed metadata, ADR-0012 index row/ADR content, exact dependency pins,
unchanged package scripts and no CI/package-script references to fast-check,
pure-rand, Stryker or `PERITIA_PROPERTY_DEEP`.

## Shrinking, replay and counterexample handling

`scripts/lib/property-invariants.test.mjs` includes a seeded-mutant control
(seed `20312`, default 20 runs, deep 120 runs) using the real `evaluateGate`
with a wrapper that maps unknown/error/not_applicable outcomes to pass. The
property fails on the seeded mutant; the test captures fast-check's failure
message (seed, path, shrunk counterexample), asserts the failure message is
byte-identical across two runs with the same seed, and asserts the minimized
counterexample equals the frozen `expectedOutcome` (`"unknown"`). Replay with
the captured `{ seed, path, endOnFailure: true }` reproduces the same
counterexample with `Shrunk 0 time(s)`. The real production gate on that
counterexample returns `incomplete` with a named required-predicate reason and
never `allow`; the pass-mapped mutant returns `allow` and is rejected by the
control property. No repository file is written by this recording; the seed,
path and minimized counterexample are asserted in-memory and recorded here.

## Commands and observed results

Single local run on the worktree (model-free; no network at test time, no paid
draw):

| Command | Observed result |
| --- | --- |
| `node --test scripts/lib/property-baseline.test.mjs` | exit 0 — `tests 3`, `pass 3`, `fail 0`, `duration_ms 320.35975` |
| `node --test scripts/lib/property-invariants.test.mjs` | exit 0 — `tests 12`, `pass 12`, `fail 0`, `duration_ms 725.760958` |
| `PERITIA_PROPERTY_DEEP=1 node --test scripts/lib/property-invariants.test.mjs` | exit 0 — `tests 12`, `pass 12`, `fail 0`, `duration_ms 2242.9025` |
| `node --test scripts/lib/release-archive.test.mjs` | exit 0 — `tests 16`, `pass 16`, `fail 0`, `duration_ms 14939.533667` |
| `node --test scripts/lib/check-catalog.test.mjs` | exit 0 — `tests 11`, `pass 11`, `fail 0`, `duration_ms 2950.733959` |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 695`, `pass 695`, `fail 0`, `duration_ms 93228.285667` |
| `npx tsc --noEmit` | exit 0 — `TypeScript: No errors found` |
| `npm run --silent boundaries` | exit 0 — `✔ no dependency violations found (159 modules, 515 dependencies cruised)` |
| `node scripts/check-capability-transparency.mjs` | exit 0 — `ok capability transparency — 6 documents checked` |
| `node scripts/check-catalog.mjs` | exit 0 — `ok check catalog — 15 checks, 4 profiles, 7 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots. All clear.` |
| `node scripts/eval.mjs check --root skills` | exit 0 — `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged. No findings.` (existing fixture warnings only) |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `ok docs assurance — 6 documents, 2 SVG diagrams, 4 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings` |

Timings are single observed runs on the host above, not performance claims or
CI/SLA budgets.

## Runtime/archive exclusion evidence

`scripts/lib/release-archive.test.mjs` (16/16) asserts that:

- the built release archive contains no `fast-check`, `pure-rand`, `typescript`,
  `dependency-cruiser`, `@swc` or `node_modules/.bin` path, and its
  `node_modules/**` entries equal exactly the 9 allowlisted Commander files;
- planted `node_modules/fast-check/**`, `node_modules/pure-rand/**` and
  `node_modules/.bin/tsc` in a runtime fixture are ignored by
  `collectRuntimeFiles`, `buildReleaseArchive` and `writeRuntimeCheckout` (the
  staged checkout has `node_modules/commander` only);
- the runtime import closure (`bin/peritia.mjs` plus `RUNTIME_SCRIPT_FILES`)
  never imports `fast-check` or `pure-rand`;
- `runConsumerSmoke({ repoRoot })` returns `ok: true` with archive and
  fresh-checkout `runtimeDependencyOnly`/`noDevDependencies` true, archive
  dependency closure `topLevel: ["commander"]`, and no fast-check/pure-rand/dev
  tooling in closure files.

The runtime archive builder/verifier (`scripts/lib/release-archive.mjs`) and
consumer-smoke implementation were not changed. `package.json` runtime
dependencies remain exactly `commander@15.1.0`; package scripts remain the
existing seven keys; `.github/workflows/skills.yml` was not changed.

## Honest limits and remaining example-only targets

- **Observed vs unverified:** the results above are one local macOS arm64 run
  with Node `v24.22.3`/npm `11.19.1`. Linux/Windows, a pushed CI run, external
  consumers, registry re-download/hash verification beyond `npm ci` lock
  verification and independent signature/SLSA attestation verification were not
  run. Registry attestation/signature presence is metadata observation only.
- **No formal proof or score:** fast-check samples generated inputs with fixed
  seeds/budgets and independent oracles; it is not exhaustive verification or a
  formal proof. There is no mutation score, coverage percentage, performance
  claim or security-clean claim. `Stryker` is not installed, configured or
  run — it is evaluation-only in `SPEC-0206` with no automatic adoption,
  mandatory gate or runtime/archive inclusion.
- **Example-only or deferred:** storage/property/mutation report work and any
  Stryker evaluation remain scheduled for `SPEC-0206`; implementation-receipt
  projection breadth, context/CLI journeys and real-project/full-corpus
  mutation remain covered by existing example tests or later approved slices.
  The property suite targets pure activation/evidence/assurance modules and the
  deterministic release-archive verifier only; no paid/model/network draw was
  made.
- **Fixture stability:** the fixture SHA-256 above is intentionally frozen by
  the test; changing cases, seeds, budgets or minimized witnesses requires a
  deliberate coordinated update to fixture, test hash and this evidence.
