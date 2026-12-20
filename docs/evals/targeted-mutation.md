# Storage properties, targeted mutation report and bounded Stryker evaluation — model-free verification

Model-free evidence for `SPEC-0206` (`V2.29.0`, issue `#123` slice 3,
`TASK-232`). This slice extends deterministic bounded fast-check properties to
the migrated evidence storage adapters, adds machine-readable manual
seeded-mutant controls with independent oracles for critical predicates, and
records a bounded evaluation-only Stryker 10.2.0 pilot under accepted
[`ADR-0013`](../decisions/ADR-0013-stryker-dev-only-evaluation-pilot.md). No
runtime dependency, release-archive file, package script, CI job, mandatory
mutation gate, score threshold, schema/field/authority/CLI behavior change,
production source injection, global/real-project mutation, historical
evidence/spec/ADR rewrite, `docs/README.md` edit, model/network/paid draw or
push/tag was made. Host observed: macOS arm64 (`Darwin 27.2.0`), Node
`v24.22.3`, npm `11.19.1`, Git `2.56.1`; Linux and Windows were not measured.

## Storage fast-check properties

[`scripts/lib/property-storage.test.mjs`](../../scripts/lib/property-storage.test.mjs)
drives the real public adapter exports from
[`scripts/lib/evidence-store-io.mjs`](../../scripts/lib/evidence-store-io.mjs)
(which re-export the typed adapters under `src/adapters/evidence/`), the
migrated evidence contract wrapper and the deterministic release store-format
fixtures. Every property uses an isolated OS-temp project/HOME-independent
fixture removed in a `finally` block, fixed seeds, bounded runs, an explicit
independent oracle and non-vacuity counters. Failure messages include
fast-check's seed/path/counterexample plus the wrapper's seed/numRuns/deep
context. The explicit deep opt-in is `PERITIA_PROPERTY_DEEP=1` (unknown values
such as `true` or `0` stay at default); no package script or CI step references
it. Default global fixture budgets are reused from the frozen
[`property-baseline-v1.json`](../../scripts/lib/fixtures/property-baseline-v1.json):
`defaultBudgetMs: 30000`, `deepBudgetMs: 120000`.

| Property | Seed | Default runs | Deep runs | Independent oracle / non-vacuity focus |
| --- | --- | --- | --- | --- |
| `storage-idempotence-conflict` | `20401` | 16 | 80 | Same-ID first create, identical second publication idempotent with unchanged file bytes/digests, different content refused `content-conflict`/`conflict` with original bytes intact; independent canonical serializer/SHA-256 and byte digest; created/idempotent/conflict counters asserted |
| `storage-corruption-truncation-refusal` | `20402` | 16 | 80 | Missing record/run/packet, corrupt raw JSON, truncated stored bytes, `maxBytes` cut-off and modified-but-valid tampered bytes; independent JSON-parse and digest comparison; missing/corrupt/truncated-byte/truncated-read/size-exceeded/tamper counters asserted |
| `storage-bounds-path-containment` | `20403` | 16 | 80 | Invalid paths (traversal/absolute/backslash/`.git`/symlink markers/long segments), directory/target/project symlinks, bounded list limit/truncation/orphans, invalid limits, exact/below `maxBytes`; independent expected totals and snapshots prove no outside write; all nine branch counters asserted |
| `storage-direct-vs-stored-equivalence` | `20404` | 12 | 60 | Published ReviewPacket loaded back equals the direct packet; stored digest equals independent byte/canonical digest; direct and stored gate decisions/reasons/predicates are identical for pass/fail/unknown, trust/untrust, subject/policy/input mismatch and approval combinations; independent decision reference and no trust uplift; packet tamper rejected `digest-mismatch`; all four decisions and tamper counter asserted |
| `storage-unsupported-version-refusal` | `20405` | 16 | 80 | Artifact/receipt/manifest put and read with missing/null/number/empty/future/old/valid version/layout; independent expected ok/corrupt/unsupported-version marker mapping and no-write assertions; ok/corrupt/unsupported/no-write counters asserted |
| `storage-cleanup-approval-protection` | `20406` | 14 | 70 | Real temp project with cache/temporary/operational/profile/source files and generated protection entries across references/pinned/active/legacy; independent candidate/retained computation; dry-run zero writes, `approved:false` refused, stale plan refused, approved deletion exactly candidates, retained/profile/source preserved, repeated stale plan refused when candidates existed; all protection list types and counters asserted |

Observed default run: `tests 10`, `pass 10`, `fail 0`, `duration_ms`
`2965.873417` (one host run; ~2.3–3.0 s across repeated runs). Observed deep
run (`PERITIA_PROPERTY_DEEP=1`): `tests 10`, `pass 10`, `fail 0`,
`duration_ms` `11490.9585`; each property stays under the selected 30 s/120 s
budget (not a performance/CI claim).

### Storage shrinking, replay and counterexample

The control test uses the real adapter with a test-local seeded
`idempotence-conflict` mutant model (a second identical publication is reported
as a conflict) and the real `putRecord`. With fixed seed `20412`, default 12
runs (deep 60), the property fails deterministically; two captures are
byte-identical, the shrunk counterexample is `{"payload":{},"tag":"a"}` at path
`0:0:0:0` after shrinking, and replay with
`{ seed: 20412, path: "0:0:0:0", endOnFailure: true }` reproduces the same
counterexample with `Shrunk 0 time(s)`. The real production adapter on that
counterexample creates then idempotently returns the same record with unchanged
bytes and `wrote: false`; the mutant result is rejected by the control property.
The seed, path and counterexample are asserted in memory and recorded here; no
repository file is written by the test.

## Manual seeded-mutant controls and targeted report

[`scripts/lib/fixtures/mutation-seeds-v1.json`](../../scripts/lib/fixtures/mutation-seeds-v1.json)
(`schema: "mutation-seeds-v1"`, `version: 1`) is the machine-readable seed
fixture: 25 seeds covering every declared critical category, with an evaluator
and independently implemented oracle in
[`scripts/lib/targeted-mutation.test.mjs`](../../scripts/lib/targeted-mutation.test.mjs).
It reuses the frozen SPEC-0203 baseline (`property-baseline-v1.json`, SHA-256
`3fb2dcebad497292fe68277526d6a72ddb59f4853882d8c7b9aca90e4d71cc4b`) by
reference (the 21 baseline mutant IDs are checked present and are not
duplicated as new seeds), and extends to migrated storage/evidence adapter
effects, adapter-side seeded defects and observed pilot survivors. It contains
no timestamps/temp paths/secrets, has no `threshold`/`score` field and declares
exact expected counts: `total: 25`, `detected: 22`, `equivalent: 1`,
`excluded: 2`. The test asserts the actual computed counts equal this summary
and that every detected mutant differs from production and is rejected with
the declared oracle code; equivalent/excluded survivors require an explicit
rationale and observed authority projection check. There is no silent survivor
and no global threshold.

| Seed ID | Category / target | Expected | Actual | Independent oracle / survivor-or-exclusion rationale |
| --- | --- | --- | --- | --- |
| `cleanup-approval-bypass` | authorization / storage-adapter | detected | detected | Independent cleanup oracle requires `approval-required`, `wrote:false`, empty `deleted` and file retained; mutant that bypasses `approved:false` is rejected `authorization-required` |
| `migrated-gate-omitted-required` | required-evidence / evidence-contract | detected | detected | Missing required predicate must be `incomplete` with `missing_required_predicate`; mutant allow is rejected `required-predicate-missing` |
| `migrated-review-omitted-required-check` | required-check / review-gate | detected | detected | Required `unit-tests` check without a passing result must be `incomplete`; mutant allow is rejected `required-check-missing` |
| `gate-monotonicity-fail` | gate-monotonicity / evidence-contract | detected | detected | Baseline pass allows, changing the required result to fail must `deny` with `required_predicate_failed`; mutant that ignores fail is rejected `gate-monotonicity-violated` |
| `stale-subject-rejected` | stale-evidence / evidence-contract | detected | detected | Subject-mismatched receipt must be `incomplete` with `invalid_evidence`; clearing caller subject is rejected `stale-evidence-rejected` |
| `untrusted-producer-rejected` | forged-evidence / evidence-contract | detected | detected | Producer outside caller trusted set must be `incomplete` with `invalid_evidence`; forcing trust is rejected `untrusted-producer-rejected` |
| `recovery-target-mismatch` | recovery / activation | detected | detected | Independent expected/observed matcher requires `recovery-required` with affected target; kind-only symlink mutant is rejected `recovery-not-verified` |
| `restoration-drift-refused` | restoration / activation | detected | detected | Independent postimage drift check requires `refused` + `rollback-drift` + empty operations; ignoring drift is rejected `rollback-drift-rejected` |
| `unmanaged-overwrite-refused` | unmanaged-overwrite / activation | detected | detected | An observed unmanaged directory must never produce an apply transaction or create-link; missing-target mutant is rejected `unmanaged-overwrite-rejected` |
| `lock-unknown-liveness-refused` | journal-lock-ownership / activation | detected | detected | Independent token/host/liveness predicate refuses unknown liveness; treating unknown as dead is rejected `lock-ownership-not-proven` |
| `profile-visibility-required-preserved` | profile-visibility / activation | detected | detected | Required `gamma`/`delta` gates remain enforced with blocked/missing status and readiness blocking; waiver mutant is rejected `required-policy-overridden` |
| `adapter-identical-idempotent` | store-idempotence / storage-adapter | detected | detected | Independent byte/canonical digests require identical second `putRecord` to be idempotent with unchanged bytes; conflict-classifying mutant rejected `idempotent-required` |
| `adapter-same-id-conflict` | store-conflict / storage-adapter | detected | detected | Independent digest comparison requires `content-conflict`/`conflict` and unchanged bytes; accepting different content is rejected `content-conflict-required` |
| `adapter-corrupt-record-refused` | store-corrupt / storage-adapter | detected | detected | Independent `JSON.parse` failure requires `corrupt`/`corrupt`; returning ok/null is rejected `corrupt-record-rejected` |
| `adapter-missing-record-refused` | store-missing / storage-adapter | detected | detected | Independent file-absence check requires `missing`/`missing`; synthesizing a value is rejected `missing-record-rejected` |
| `adapter-truncated-list-refused` | store-truncated / storage-adapter | detected | detected | count 3 > limit 2 requires `list-limit-exceeded`/`list-limit` and `truncated:true`; reporting ok/untruncated is rejected `truncated-list-rejected` |
| `adapter-truncated-read-refused` | store-truncated / storage-adapter | detected | detected | File bytes larger than `maxBytes` require `size-exceeded`; returning a truncated ok value is rejected `size-exceeded-rejected` |
| `adapter-unsupported-version-refused` | store-version / storage-adapter | detected | detected | schema_version `2.0.0` must be `unsupported-version` with no write; accepting it is rejected `unsupported-version-rejected` |
| `adapter-symlink-escape-refused` | path-containment / storage-adapter | detected | detected | Symlinked artifacts directory must fail `unsafe-path` while the outside directory stays untouched; escape mutant is rejected `unsafe-path-rejected` |
| `stored-packet-tamper-refused` | stored-packet-tamper / storage-adapter | detected | detected | Tampered packet bytes differ from published digest; loader must fail `digest-mismatch`/`corrupt`; accepting tamper is rejected `stored-packet-tamper-rejected` |
| `cleanup-stale-plan-refused` | cleanup-stale-plan / storage-adapter | detected | detected | Plan digest changes after adding a cache file; stale plan must fail `plan-stale` with no deletion; recomputing/deleting is rejected `plan-stale-rejected` |
| `archive-manifest-tamper-refused` | archive-tamper / release | detected | detected | Mutated last manifest entry digest re-encoded with new checksum must fail verification with findings; ok/no-findings mutant rejected `archive-tamper-rejected` |
| `equivalent-gate-results-fallback` | equivalent / evidence-contract | equivalent | equivalent | Repository pilot-range survivor `eligibility.ts:227` (results fallback `[]`); `validateReceipt` rejects non-array results (`malformed_results`) before `evaluateGate` reaches the fallback, so on validated receipts the mutated fallback is unobservable; equivalence probe and equal authority result asserted (no silent survivor) |
| `excluded-diagnostic-detail-text` | excluded / evidence-store | excluded | excluded | Isolated feasibility survivor `store.ts:1190` StringLiteral (not the committed eligibility pilot range); invalid-limit refusal keeps the same authority projection `ok:false`/`reason:invalid-limit`, only free-form `detail` prose differs; explicitly excluded from the critical-predicate oracle as non-authoritative diagnostic text (not claimed equivalent) |
| `excluded-invalid-limit-truncated-flag` | excluded / evidence-store | excluded | excluded | Isolated feasibility survivor `store.ts:1188` BooleanLiteral (not the committed eligibility pilot range); refusal still fails closed with `ok:false`/`reason:invalid-limit`; `truncated` changes only on an already-refused plan and is explicitly excluded as a refusal diagnostic, not claimed equivalent |

## Bounded Stryker evaluation-only pilot

The candidate `@stryker-mutator/core@10.2.0` was evaluated only after checking
metadata/license/engines/integrity/provenance, Node 24 native TypeScript and
`node:test` support, closure impact and a bounded time budget (isolated temp
feasibility first, without modifying the repository). Observed metadata and
limits are recorded in
[`ADR-0013`](../decisions/ADR-0013-stryker-dev-only-evaluation-pilot.md) and
`TOOL_PREREQUISITES.devOnlyTooling["@stryker-mutator/core"]`:

- **License/engines/integrity/provenance:** Apache-2.0; `node >=22.0.0`;
  resolved `https://registry.npmjs.org/@stryker-mutator/core/-/core-10.2.0.tgz`;
  integrity `sha512-FvvSY6v7E8fDAJVpKy1AToK/gDP7NHV1hihkNoBhpbg9+mXfx/dgMz7jXo9CUQCk2Kc5cm4CKR4MpXCGJPvMXA==`;
  registry `dist.attestations` SLSA provenance v1 and signatures observed, not
  independently verified with a signing tool. Not a legal/advisory/SBOM/PKI
  claim.
- **Closure/impact:** 27 direct dependencies; adds 187 dev-only lock entries
  = 161 unique package names and 166 unique `name@version` pairs, including
  28 nested lock entries (nested `@babel/generator`, `@babel/parser`,
  `@babel/traverse`, `@types/jsesc`, `chalk`, `path-key`, `commander`), all
  `dev: true`, no missing license/integrity; observed licenses (sum 187)
  MIT 158, Apache-2.0 14, ISC 9, BSD-3-Clause 3, BlueOak-1.0.0 1, 0BSD 1,
  CC-BY-4.0 1 (`caniuse-lite`); nested dev-only `commander@14.0.3`; root
  runtime `commander@15.1.0` unchanged; `npm ci --ignore-scripts --no-audit
  --no-fund` output added 240 packages total (212 top-level + 28 nested) and
  `node_modules` was observed at ~110 MB. Stryker and its closure are
  excluded from the release archive/runtime checkout/clean-consumer smoke by
  `release-archive.test.mjs`.
- **Node 24 native TS / node:test support:** Node `v24.22.3` native type
  stripping executed Stryker-instrumented `.ts` source. Core 10.2.0 has no
  dedicated `node:test` runner plugin; it supports the repository's
  `node:test` command only through the built-in generic `command` runner
  (`coverageAnalysis: "off"`), which reports one synthetic test result per run
  and has no per-test coverage/filtering. Instrumentation also injects a
  `process.env` runtime guard, so a mutated `.ts` file's own static-purity
  assertion fails when its whole test file runs; this was handled by choosing
  an unmodified test file that validates the mutated module
  (`evidence-contract.test.mjs`) rather than weakening/editing any test.
- **Bounded config:** [`stryker.config.json`](../../stryker.config.json) mutates
  only `src/capabilities/evidence/eligibility.ts:178:1-353:1` (the
  `evaluateGate` range), runs `node --test scripts/lib/evidence-contract.test.mjs`,
  `testRunner: "command"`, `coverageAnalysis: "off"`, `concurrency: 1`,
  `timeoutMS: 5000`, `timeoutFactor: 1.5`, `tempDirName: ".stryker-tmp"`,
  `thresholds.break: null`, and ignores documentation/eval/backlog trees when
  copying the sandbox. No package script or CI job invokes Stryker.

Observed pilot runs (model-free, one host):

| Run | Command / scope | Observed result |
| --- | --- | --- |
| Isolated temp feasibility (before repo change) | temp copy of `store.ts:1174:1-1214:1` + `evidence-store.test.mjs` with `--test-name-pattern` excluding its source-purity test | exit 0; 58 mutants: 38 killed, 20 survived, 0 timeout, 0 error; ~7 s wall; this observed the `store.ts:1188`/`1190` survivors cited by the excluded seeds |
| Isolated temp feasibility (before repo change) | temp copy of `eligibility.ts:90:1-240:1` + unmodified `evidence-contract.test.mjs` | exit 0; 157 mutants: 100 killed, 57 survived, 0 timeout, 0 error; ~17 s wall; established native TS/`node:test` command-runner support |
| Repository bounded pilot (committed config) | `./node_modules/.bin/stryker run` from worktree root | exit 0; 159 mutants: 83 killed, 76 survived, 0 timeout, 0 error; ~19 s Stryker internal / ~21 s wall; report written temporarily and removed, not committed |

The raw counts are observations from one bounded file range, not a project-wide
mutation result. Stryker's table also prints a computed score; it is
deliberately not adopted, transcribed as a quality claim, or used as a
threshold/gate. The 76 survivors in the committed pilot include branch/logic
and string mutations across `evaluateGate`. The fixture has three
survivor-origin seeds in total: `eligibility.ts:227` (dead results fallback,
equivalent) comes from the committed repository pilot range; `store.ts:1188`
and `store.ts:1190` (refusal `truncated` flag and diagnostic detail text,
explicitly excluded) come from the isolated `store.ts:1174-1214` feasibility
run, not the committed eligibility pilot range. Another observed committed
pilot survivor, `eligibility.ts:239` (duplicate-count update), is not a fixture
seed. No global threshold or automatic adoption is introduced; any future
adoption of Stryker, a mutation-score gate or a dedicated runner remains a
separate human-approved decision.

## Stop and refine criteria

- **Manual seeded mutants:** a seed run stops when every chosen seed is either
  detected by its independent oracle with the declared code or explicitly
  justified as equivalent/excluded with a rationale and an authority-projection
  check; there is no silent survivor and no numeric global threshold. Refine
  when a new critical predicate/adapter effect is added, when an oracle misses
  a deliberately seeded defect, or when a new Stryker survivor falls inside a
  critical predicate rather than non-authoritative diagnostics.
- **Stryker pilot:** stop/block immediately if Node 24 native TS or
  `node:test` cannot run unmodified tests, if license/engines/integrity/
  provenance or closure compatibility fails, if the initial test run fails or
  needs test weakening, or if the bounded run exceeds its timeout budget; in
  that case remove the pin/config and record the blocker. The committed pilot
  stopped after one bounded function range within ~21 s; do not widen `mutate`
  or add concurrency/thresholds without a separate approved need. Adoption,
  CI wiring, score ratchets or mandatory gates are out of scope and
  human-gated.

## Commands and observed results

Run from the worktree root (model-free; no network at test time, no paid/model
draw):

| Command | Observed result |
| --- | --- |
| `node --test scripts/lib/property-storage.test.mjs` | exit 0 — `tests 10`, `pass 10`, `fail 0`, `duration_ms 2965.873417` |
| `PERITIA_PROPERTY_DEEP=1 node --test scripts/lib/property-storage.test.mjs` | exit 0 — `tests 10`, `pass 10`, `fail 0`, `duration_ms 11490.9585` |
| `node --test scripts/lib/targeted-mutation.test.mjs` | exit 0 — `tests 4`, `pass 4`, `fail 0`, `duration_ms 704.276458` |
| `node --test scripts/lib/evidence-store-io.test.mjs` | exit 0 — `tests 19`, `pass 19`, `fail 0`, `duration_ms 6187.111666` |
| `node --test scripts/lib/evidence-adapter.test.mjs` | exit 0 — `tests 3`, `pass 3`, `fail 0`, `duration_ms 228.350958` |
| `node --test scripts/lib/release-archive.test.mjs` | exit 0 — `tests 16`, `pass 16`, `fail 0`, `duration_ms 16400.602834` |
| `node --test scripts/lib/check-catalog.test.mjs` | exit 0 — `tests 11`, `pass 11`, `fail 0`, `duration_ms 3090.791` |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 719`, `pass 719`, `fail 0`, `duration_ms 85567.792917` (observed full library run over the merged V2.29 base; includes 10 property-storage + 4 targeted-mutation tests) |
| `npx tsc --noEmit` | exit 0 — `TypeScript: No errors found` |
| `npm run --silent boundaries` | exit 0 — `✔ no dependency violations found (162 modules, 524 dependencies cruised)` |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `ok docs assurance — 7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-capability-transparency.mjs` | exit 0 — `ok capability transparency — 6 documents checked` |
| `node scripts/check-catalog.mjs` | exit 0 — `ok check catalog — 15 checks, 4 profiles, 7 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots. All clear.` |
| `node scripts/eval.mjs check --root skills` | exit 0 — `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged. No findings.` (existing fixture warnings only) |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0206-evals-storage-properties-targeted-mutation-report-and-optional-stryker-evaluation.md --base HEAD~1` | exit 0 — see spec Results for exact warnings/errors |

Timings are single observed runs on the host above, not performance claims or
CI/SLA budgets.

## Honest limits

- **Observed vs unverified:** results are one local macOS arm64 run with Node
  `v24.22.3`/npm `11.19.1`; Linux/Windows behavior, a pushed CI run, external
  consumers, registry re-download/hash verification beyond `npm ci` lock
  verification, independent signature/SLSA verification and legal review of
  the Apache-2.0/CC-BY-4.0 dev-only closure were not run. Registry
  attestation/signature/license presence is metadata observation only.
- **No score/coverage/security claim:** fast-check samples inputs with fixed
  seeds/budgets and independent oracles; it is not exhaustive verification or a
  formal proof. The manual seeded-mutant fixture has no global threshold, and
  the Stryker pilot is one bounded range with raw counts only — no global
  mutation score, coverage percentage, security-clean claim or quality verdict
  is adopted or implied.
- **Stryker support is coarse:** there is no native per-test `node:test`
  runner in core 10.2.0; the command runner reports one synthetic test result
  with no per-test coverage/filtering, and instrumentation conflicts with
  source-static-purity assertions when the mutated file's purity test is in
  the same test command. The pilot targets one unmodified test file and one
  source range; many survivors are branch/logic or diagnostic/excluded
  survivors and were not individually triaged as equivalent or killed.
- **Scope limits:** storage properties target migrated evidence store/evidence
  adapters, the migrated evidence contract wrapper and the deterministic
  release verifier only; real-project/full-corpus mutation, other adapters
  (activation effects, collector Git observation beyond existing tests), new
  schema/storage/format/authority/CLI behavior and package scripts/CI changes
  remain out of scope. `docs/README.md`, historical evidence/specs/ADRs and
  policy files were not edited.
