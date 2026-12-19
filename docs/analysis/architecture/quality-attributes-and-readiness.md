# Quality attributes and production-readiness matrix (SPEC-0196)

Status: **read-only quality-attribute assessment** for `V2.28.0` (`SPEC-0196`,
issue #112), grounded in the current repository at subject commit
`1430e919de23618245bca05261876fa261c52c21`. This page does not declare
production readiness, does not self-certify any checkbox and is not a
certification, security clean scan, behavioural superiority claim or
performance guarantee. Model-free tests and green local gates prove only what
their explicit fixtures assert; they do not prove semantic quality, security,
external consumer value or production fitness. Commands, raw measurements and
limits are in [`docs/evals/architecture-assessment.md`](../../evals/architecture-assessment.md);
architecture findings and the staged roadmap are in
[`engineering-assessment.md`](engineering-assessment.md).

Status vocabulary used below:

- **verified** — current model-free evidence on the observed scope satisfies
  the stated measure; limits are named.
- **partial** — some facets are measured/implemented, others are explicitly
  missing or only historical/static.
- **unknown** — not measured or observed in this slice; no number invented.
- **unsupported** — an explicit non-support decision (not a measured pass or
  failure).

## Quality-attribute scenarios

### Reliability

| ID | Stimulus | Environment | Expected response | Measure / oracle | Evidence / current result | Status | Owner | Gap / action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| REL-1 | Apply an approved plan, repeat apply, inject drift and roll back/repeat rollback | macOS arm64, Node `v24.22.3`, isolated temp project/HOME/TMPDIR | Applied/noop/refused-rollback-drift/rolled_back/noop with exact exits and no false green | Frozen characterization snapshots + exit/status oracle; `activation-characterization.test.mjs` 8/8; `activation.test.mjs` 48/48; `cli.test.mjs` 32/32; `quality-baselines` reliability-flow 5/5 oracle | All observed tests pass; `reliability-activation-flow` measured statuses `applied`/`noop`/`refused`/`rolled_back`/`noop` | verified | activation (#109/#120) | Keep characterization oracle on every slice; no power-loss/Linux/Windows/hostile-race proof |
| REL-2 | Kill a child after backup, between mutations, before receipt or during rollback; then apply/rollback | Same host; existing `activation.test.mjs` subprocess cases | Incomplete journal refuses apply; rollback reconciles verified/idempotent or reports recovery-required with zero unsafe mutations | Existing real `SIGKILL` tests plus characterization fault cases (`beforeWrite`/`afterOperation`/lock-busy) | Full lib suite includes the 48 activation tests and passes; characterization fault cases pass (8/8) | verified | activation (#109) | No OS crash/power-loss simulation; unsupported parent-fsync error path not forced on this host |
| REL-3 | Cooperative lock held, malformed/unknown version, stale reclaim and concurrent same-user writers | macOS arm64 temp state/lock fixtures and child subprocesses | Refuse busy/malformed/unsafe lock with zero writes; reclaim only verified stale owner; serialize transition guard | Lock classification/claim snapshots; activation.test lock/race cases; `cli.test` lock refusal parity | Classifications and live lock refusals pass in full suite/characterization | verified | activation (#109) | No NFS/distributed/cross-host lock or cross-user guarantee |
| REL-4 | Power loss at arbitrary fsync/rename instant or hostile same-user process racing final revalidation | Any host/filesystem | State remains either prior or reported recovery-required; no silent overwrite | No crash/power-loss model or `openat`/`RENAME_NOREPLACE`; residual TOCTOU documented in threat model/characterization | Not measured; documentation records the residual race and unsupported `fsync` reporting rather than a guarantee | unknown | activation + security | Keep as explicit residual risk; do not claim durability; measure only if a future approved slice designs a testable boundary |

### Portability

| ID | Stimulus | Environment | Expected response | Measure / oracle | Evidence / current result | Status | Owner | Gap / action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PORT-1 | Invoke a skill from its own copied/symlinked directory without the checkout | macOS arm64 temp archive/checkout smoke, isolated HOME/minimal PATH with failing npm/npx stubs | Standalone skill procedure works; skill scripts import only skill-local files/builtins | `skill-scripts-self-contained` boundary rule; `consumer-smoke` checks 17/17; `validate-skills` 18 clear | Rule clean (0 violations), smoke checks pass including standalone copy/symlink; live OpenCode/Copilot/Claude hosts not exercised | partial | skill owners + architecture | Host install/wiring on real hosts remains unobserved; keep no repository imports |
| PORT-2 | Execute strict TypeScript modules natively on Node 24 without build/emit | macOS arm64, Node `v24.22.3`, pinned `tsc 7.0.2` | Native import/execution works; `tsc --noEmit` exits 0 with no diagnostics; erasable syntax/NodeNext config enforced | `npx tsc --noEmit`; `typescript-migration-rules` guardrail native execution fixture; `src/**/*.ts` 15 modules | `tsc --noEmit` exit 0 with empty stdout/stderr (no diagnostics; catalog describes expected clean output as "No errors found on a clean tree"); full lib tests pass; boundary graph resolves `.ts` imports | verified | typescript-core | Linux/Windows native execution unobserved; no build step exists by design |
| PORT-3 | Run the suite/CLI/activation/archive on a Linux host or live CI runner | `ubuntu-24.04`/Node 24 statically configured in `.github/workflows/skills.yml`; no local Linux host | Same observable contracts/exit/oracles as observed macOS | Would require a real Linux/CI run protocol; static workflow is not runtime evidence | No Linux local/CI result observed in this slice; workflow is static only | unknown | CI/quality (#110) | Human-gated CI run/evidence before any Linux claim |
| PORT-4 | Run activation/evidence/CLI on Windows | Windows (not tested) | N/A | Explicit unsupported/unclaimed decision in quality-baseline protocol | No Windows tests or support claim; POSIX filesystem/fsync/lock assumptions | unsupported | architecture/quality (#112) | Requires a separate design/support decision before any change |

### Compatibility

| ID | Stimulus | Environment | Expected response | Measure / oracle | Evidence / current result | Status | Owner | Gap / action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| COMP-1 | Exercise root/noun/verb help, version, errors, options, argv passthrough, read-only commands and direct-script parity | macOS arm64 temp workspaces, isolated HOME/XDG/TMPDIR, Node 24 | Exact frozen stdout/stderr/exit/no-child/direct parity; no UX drift | `scripts/lib/fixtures/cli-contract-v1.json` SHA-256 `1d48e35c…`; 43 help/88 errors/12 golden/37 parity; `cli-contract.test.mjs` 9 + `cli-pilot.test.mjs` 6 + `cli.test.mjs` 32 | All pass; pilot `capability` compared against native `parseArgs`/static control; signal forwarding and spawn-error/version-failure/uncaught branches remain unverified | verified | CLI (#122) | Signal/error branches and live legacy external commands unverified; future family slices must keep fixture unchanged |
| COMP-2 | Validate frozen evidence, review, decision, implementation, spec and profile/activation fixtures | macOS arm64 Node 24, frozen fixtures | Same outcomes/digests/refusals; schema version/field order preserved; no trust uplift | Frozen fixtures under `contracts/` and `scripts/lib/fixtures/`; `evidence-contract`, `review-gate`, `decision-*`, `implementation-*`, `spec-contract`, `profile-resolver`, `activation-characterization`, `first-run` tests | Full lib suite 648/648 pass; frozen hashes unchanged; schema 1.0.0/field contracts asserted | verified | evidence/review/spec owners | Some schema/typing gaps owned by #106; stored evidence tests cover synthetic fixtures, not real consumer data |
| COMP-3 | Build, verify, extract and smoke the release archive; refuse unsupported format; upgrade/rollback preview versions | macOS arm64, Node 24 builtins only, isolated HOME/minimal PATH | Deterministic same-host rebuild, valid manifest/checksum, safe extraction, offline consumer smoke, format-999 refusal | `release-archive.test.mjs` 15/15; `consumer-smoke.test.mjs` 5/5; fresh `verify` 0 findings; fresh smoke 17/17 with `isolatedHomeUnchanged:true`/`cleaned:true` | Fresh build 633,092 bytes, 232 manifest entries, SHA-256 `8a0bff…`; repeat build byte-identical; extracted archive smoke passes with 9-file Commander closure | verified | release (#71/#122) | Same-host byte identity only; cross-platform gzip/Node differences unverified; unsigned; no live tag/draft/publication or external consumer |
| COMP-4 | Consume skills through documented live hosts/integrations (OpenCode, Copilot CLI, Claude Code) | Real host applications/installs | Host discovers/loads skill from documented roots and preserves standalone fallback | No live host run in this slice; only file/symlink smoke and docs | Host adapter/live install behavior unobserved; documented file/symlink claims not tested against real host binaries | unknown | integrations/product (#70/#100) | Needs an approved live-host procedure and observed evidence; no adapter claim today |

### Maintainability

| ID | Stimulus | Environment | Expected response | Measure / oracle | Evidence / current result | Status | Owner | Gap / action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MAIN-1 | Introduce forbidden imports/cycles/Commander leakage or type errors | macOS arm64, pinned depcruise/tsc | Gate fails closed on violations; clean graph stays 0 violations/0 cycles | `npm run --silent boundaries`; `npx tsc --noEmit`; `typescript-migration-rules` + `cli-pilot` positive/negative fixture tests | Boundaries 139 modules/412 dependencies/0 violations; 10 strict error rules; 4 explicit debt edges; tsc clean; guardrail/pilot fixtures pass | verified | architecture/typescript-core | Import-graph enforcement does not check runtime value purity/style/escape conventions; those remain review-only |
| MAIN-2 | Run the declared model-free test set and verify test discovery truth | macOS arm64 Node `v24.22.3`, local pinned deps | All wired tests pass; unwired tests are identified, not claimed | Full lib suite 648 tests; eval-harness 575; bootstrap 90; sensor parity 2/2; tracked `*.test.mjs` inventory | All wired suites pass; 2 tracked standalone tests (`check-staleness.test.mjs`, `rust-luminary/scripts/scan.test.mjs`) are outside every configured gate; zero `.test.ts` discovered; no coverage floor | partial | pipeline/quality (#110/#123) | Wire or remove standalone tests in an approved change; no typed-test auto-discovery claim; coverage/mutation remains deferred |
| MAIN-3 | Check canonical docs links/anchors/diagrams against code/architecture changes | Docs-assurance scope (6 docs), Node 24 | 0 errors/0 warnings on checked canonical docs; reviewer can see drift gaps | `node scripts/check-docs-assurance.mjs`; manual reconciliation/grep against `docs/architecture.md`, ADR-0007/0008/0009/0010/0011, migration rules, CONTRIBUTING/AGENTS | Docs assurance 6 documents/2 SVG/4 Mermaid/0 errors; stale current-state wording found in migration rules (lines 208,240–242,360–365) and `CONTRIBUTING.md:236-237`; D3 typed list/ADR-0009 link gaps | partial | docs/architecture | Fix stale wording and links in bounded docs slices (DR-1/DR-3); historical evidence stays provenance-exempt |
| MAIN-4 | Change a load-bearing activation/evidence/CLI module | macOS arm64 repo | Change has characterized parity oracle and bounded rollback | Characterization fixture/test; frozen CLI/contract fixtures; suite cost; change-coupling history | Characterization/test and contract oracle exist; activation/evidence modules remain very large and coupled; decomposition/consolidation not done; full lib suite ~78.2 s | partial | architecture/owners (#120/#121/#122) | Follow bounded slices in assessment; do not claim decomposition or semantic cohesion measured |
| MAIN-5 | Add a runtime dependency or import it outside `src/cli` | macOS arm64 repo/archive | Rule rejects unauthorized imports; archive allowlist rejects missing/extra/tampered files | `cli-library-confinement`; archive allowlist/negative tests; dependency metadata check | Only `src/cli/main.ts` and `errors.ts` import Commander; closure 9 files pinned; archive/consumer tests pass; no advisory scanner/SBOM | verified | architecture/security | Dependency metadata is not a security scan; pin changes remain human-gated |

### Security

| ID | Stimulus | Environment | Expected response | Measure / oracle | Evidence / current result | Status | Owner | Gap / action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SEC-1 | Supply untrusted packet/findings/fixture with trusted-producer or exception claims; run read-only assessments | macOS arm64 temp fixtures | Assessment reports findings/gates from caller authority; no trust uplift from storage/schema; read-only leaves trees unchanged | `review-gate`/`review-collector`/`review-enforcement-e3`/`review-integration` tests; CLI golden/parity read-only snapshots; `activation-characterization` before/after snapshots | Tests pass; ADR-0009 boundary and threat model document residual same-user limits; no PKI/sandbox claim | verified | security/review (#107) | Same-user filesystem/process access remains out of scope; no cryptographic identity/attestation |
| SEC-2 | Race symlinks/path chains, malformed/unsafe ancestors, no-clobber create/replace during activation | macOS arm64 temp projects/skills; fault hooks; child subprocesses | Refuse unsafe/contained-violating paths; zero writes on refusal; revalidate before mutation; observed recovery on failure | Characterization path/revalidation/ENOSPC/interruption snapshots; `activation.test` race/revalidation/compensation cases | Tests pass; residual final-instant TOCTOU between revalidation and rename/unlink documented | verified | activation/security (#109) | Hostile same-user race out of scope; no Linux/Windows/NFS proof; no kernel-level file identity |
| SEC-3 | Verify dependency pin, license, integrity, provenance metadata and archive closure | Offline lock/installed cache, Node builtins archive | Exact pin MIT/zero transitive; allowlisted 9-file closure; tamper/missing/extra rejected; no clean bill claimed | `cli-commander-pilot` metadata table; `release-archive.test.mjs` negatives; lockfile SHA-256; no advisory scanner run | Pin/integrity/license/closure verified; archive integrity checks pass; no advisory scanner/SBOM/Dependabot/CodeQL/attestation; unsigned; `npm ci` depends on registry/cache | partial | security/maintainer (#111/#71) | Human-gated supply-chain review remains; do not claim absence of vulnerabilities |
| SEC-4 | Run static workflow security checks on CI/release definitions | Repository workflow files; local test runner | Least privilege, SHA-pinned actions, no `pull_request_target`/secrets on fork, draft-only release, no auto-publish | `scripts/lib/workflow-security.mjs`/`workflow-security.test.mjs` in full suite; workflow inspection | Static tests pass; live GitHub settings (branch protection/rulesets/secrets/admin) and a live CI/release run are unobserved | partial | CI/security/admin owner (#110/#111) | Human must verify admin settings and observed workflow run; no local claim of live protection |
| SEC-5 | Verify artifact authenticity/signature/provenance attestation | Release archive/checksum | Signature/PKI attestation verifies origin | No signing/PKI/attestation tool exists; checksum+manifest are integrity only | Explicitly unsupported/unsigned per ADR-0011/threat model; no provenance attestation claim | unsupported | release/security (#71) | Separate future decision if authenticity is required; do not present integrity as authenticity |

### Latency

| ID | Stimulus | Environment | Expected response | Measure / oracle | Evidence / current result | Status | Owner | Gap / action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| LAT-1 | Run root help/version, capability help and invalid capability command cold | macOS arm64 M4 Max, Node `v24.22.3`, isolated HOME/XDG/TMPDIR per sample, direct argv/no shell, 7 samples | Measure monotonic wall time; correct exit/help behavior; no threshold asserted | p50/p95/min/max recorded, linear-interpolation-R7; oracle: exit 0/0/0/2 and expected output | Fresh p50: root help 28.172 ms (min 26.848/max 45.013); version 25.699 ms (24.567/53.283); capability help 61.854 ms (59.907/88.581); invalid capability 63.447 ms (61.372/109.828, exit 2). Aligned prior `SPEC-0195` rows: static root help 25.377 ms; pilot capability help 59.661 ms; pilot invalid capability 60.019 ms; no prior `--version` row (n/a). Pre-change base `6cc2440` rows (25.974/28.3 ms) are pre-pilot code and not code-equivalent comparisons | verified | CLI/performance (#110/#116) | Single-host descriptive sample only; no SLO, CI ratchet or multi-host/OS comparison |
| LAT-2 | Run the full model-free verification set | macOS arm64, Node `v24.22.3`, observed local runs | Report suite counts/duration without threshold | Sum of observed `duration_ms`; all tests pass | Lib 648 tests 77,098–78,216 ms; eval-harness 575 tests 8,606–8,612 ms; bootstrap 90 tests 1,171–1,237 ms; ~87–88 s total test time; `SPEC-0195` measured warm typecheck p50 92.365 ms, boundaries p50 365.375 ms, CLI-contract p50 17,392 ms | verified | pipeline/quality (#110) | No CI runner timing baseline, parallelization measurement or speed-up claim; suite count changes alter duration |
| LAT-3 | Measure activation plan/apply/rollback/recovery/lock latency and state bytes on the current subject | macOS arm64 temp fixtures (`quality-baselines` protocol) | Record current-subject samples and state size; correctness primary | Existing protocol + oracle would need a re-run on `1430e91` | Only prior subject `846ddb3` baseline exists (65 scenarios: 60 measured/4 unmeasured/1 unsupported; advisory budgets notEnforced); no fresh current-subject activation timing in this slice | partial | activation/quality (#109/#116) | Re-run protocol under a human-approved future baseline; no threshold; memory remains unmeasured |
| LAT-4 | Measure Linux/Windows startup/activation/archive latency | Linux (unconfigured locally) / Windows (unsupported) | N/A | Separate host protocol required; macOS samples not extrapolated | Linux unobserved; Windows explicitly unsupported | unknown | CI/quality (#110/#112) | Reproduce protocol on target platform/CI before any platform claim |

## Production-readiness matrix

**Non-self-certification statement.** This matrix is not a checklist and no
cell is self-certified. A green model-free gate or a statically configured CI
workflow is not proof of semantic quality, security cleanliness, production
fitness or external outcomes. No live CI run, live GitHub release/admin
setting, Linux/Windows run, advisory scan or external consumer trial was
observed for this assessment. **Production readiness is not declared**; every
row keeps its gap and next action.

| Area | Status | Current subject / evidence | Known gaps / limits | Next action (owner) |
| --- | --- | --- | --- | --- |
| Activation | partial | `1430e91`; `activation.ts` 3,561 lines/97 exports + `activation-io.mjs` 3,874 lines/10 exports; characterization 8/8 + activation 48/48 + CLI/first-run/archive tests pass; v1 wire/digest/authority; lock/journal/fsync/revalidation/compensation; 60 measured prior scenarios | Monolithic change coupling; no power-loss/hostile-race/Linux/Windows proof; decomposition not done; no current-subject timing baseline | #120 slices 2–4 under approved spec with characterization oracle (activation/architecture) |
| CI / quality gates | partial | Catalog 15 checks/4 profiles/7 intentional differences, 0/0; local typecheck exit 0 with empty output, boundaries 139/412/0, lib 648/648, eval 575/575, bootstrap 90/90, sensor 2/2, docs-assurance 6/2/4/0, evidence 6/0/0, validate-skills 18 clear, eval check 137 (135/2), archive/smoke 15+5 tests; CI workflow statically configured | No live CI run observed; 2 standalone tests unwired; `.test.ts` not discovered; no coverage floor/mutation/Biome; local `check-evidence` is full/hook-only and needs local store (missing store warns locally; not run in CI); package `selftest` includes release-archive tests requiring installed Commander closure and Python sensor parity; pipeline `selftest` only adds local `check-evidence` relative to package `selftest`, so stale "dependency-free selftest" wording in ADR-0008/CONTRIBUTING/migration rules/catalog hook description needs reconciliation; typecheck/boundaries/docs-assurance/catalog are not in package `selftest` | Human-gated #110 CI/feedback wiring and observed run evidence; wire/remove standalone tests; docs sync for stale gate/dependency wording (pipeline/quality/docs) |
| Security / supply chain | partial | One exact-pinned `commander@15.1.0` MIT/zero transitive/integrity verified; `cli-library-confinement` rule + fixtures; 9-file archive closure/negative tests; static workflow-security tests pass; threat model/ADR-0009 residual risks documented | No advisory scanner, SBOM, CodeQL/Dependabot/secret-scanning or attestation; unsigned archive; `npm ci` registry/cache trust; same-user TOCTOU and admin settings unverified; no live CI/release | Human-gated #111/#71 supply-chain/admin review; exact-pin update policy; no scanner clean claim (security/maintainer) |
| Docs / diagrams | partial | `docs-assurance` 6 docs/2 SVG/4 Mermaid/3 advisory external/0 errors; D1/D2/D3/D5 registry; `docs/architecture.md` normative rules; assessment/evidence docs added here | D4/D8/D6–D11 deferred to #114; stale migration-rule/CONTRIBUTING current wording and D3/ADR-0009 link gaps found; `docs/README.md` closure bookkeeping deferred; docs-assurance scope is limited to 6 canonical docs; live render/GitHub view unobserved | Bounded docs sync slices (DR-1/DR-3) + #114 approved diagram portfolio (docs/architecture) |
| Contributor / onboarding | partial | `CONTRIBUTING.md` clean-checkout path, one runtime dependency, actual commands, contributor paths; `AGENTS.md` router with external/internal split; issue/PR templates; support/security routes; historical onboarding evidence | Fresh clone/network/external reader/live host onboarding not observed here; `CONTRIBUTING.md:236-237` stale confinement wording; no external contributor trial | Update docs wording in bounded slice; human clean-checkout test with observed commands (docs/maintainer) |
| Release / distribution | partial | Deterministic archive build/verify/extract; fresh 633,092 bytes/232 manifest entries/repeat identical/verify 0 findings; smoke 17/17 checks (`archive` + `fresh-checkout`, upgrade/rollback, format-999 refusal, isolated HOME unchanged/cleaned); draft-only release workflow statically tested | No live tag/draft/publication/registry/npm/installer or external consumer run; unsigned (integrity not authenticity); cross-platform gzip/Node identity unverified; admin protection unobserved | Human-gated #71 release publication decision + observed live smoke/admin verification (release owner) |
| Performance / measurement | partial | Prior `quality-baselines` 65 scenarios (60 measured/4 unmeasured/1 unsupported, frozen subject `846ddb3`, 5 advisory non-enforced budgets); fresh single-host startup p50 25.7–63.4 ms and suite ~88 s; fresh archive correctness | No current-subject full re-baseline; memory peak unmeasured; Linux unmeasured; Windows unsupported; no thresholds/CI ratchet; one host/small samples | Human-approved #116 re-baseline on target subject/hosts; keep budgets advisory (quality/performance) |
| #102 external outcomes | unknown | No paid/model/network/behavioural draw in this slice; visible coverage matrices/records are historical provenance; claim boundaries in evaluation protocol | No external consumer/user trial, outcome evaluation, behavioural superiority or production-value evidence; harness freeze keeps new eval mechanisms out | Separate approved and budget-gated #102 plan with recorded run dirs and claim review (product/maintainer) |

## Recommended staged order and decision gates

Nothing in this section is approved or activated. A human horizon decision in
`docs/pipeline.md` and a `ready` spec with exact `files:` are required before
any slice starts; no new policy/agent/merge authority is implied.

1. **#120 activation decomposition slices 2–4** (activation/architecture;
   depends SPEC-0193 and an approved future spec). Highest-value bounded slice
   because the characterization oracle already exists and the change coupling
   is highest. Stop/rollback on any snapshot/export/behavior/boundary delta;
   keep legacy wrapper authoritative.
2. **#122 remaining read-only CLI families** (CLI/architecture; depends
   ADR-0011/SPEC-0194/0195 and an approved spec). Preserve the frozen
   `cli-contract-v1` oracle, native control, archive/consumer smoke and
   Commander confinement; stop/rollback on any contract, UX or closure drift.
3. **#121 evidence/verification/assurance consolidation** (evidence/architecture;
   depends ADR-0002/0009/0010 and existing EV1/EV2 contracts). Remove overlap/debt
   edges only through parity-proven vertical slices; stop on any schema,
   authority, trust or output change.
4. **#123 property-based/targeted mutation tests** (quality; after stable
   invariants from 1–3; new tooling requires a separate human decision). Start
   with deterministic bounded properties for critical invariants; stop if
   flaky/slow or if it merely duplicates characterization.
5. **#114 D4/D8/D6–D11 diagrams** (docs/architecture; after assessment/design
   decisions). Docs-only portfolio; no renderer/dependency; stop if it claims
   unshipped boundaries or duplicates canonical sources.
6. **#110/#111/#71/#70 CI/security/release/admin** (human/admin owners). Live
   CI, release, admin protection, supply-chain review and host adapters are
   human-gated; local static tests are not live evidence. Stop if a change
   needs admin/secrets/network outside delegated authority.
7. **#102 budget-gated external outcomes** (product/maintainer). Separate
   budget-gated evaluation only; no model/network/paid draw now and no
   readiness/superiority extrapolation.

Decision gates for the next horizon: human approval of scope/horizon; exact
`files:` and protective tests/oracles in a `ready` spec; observed model-free
gates plus independent review; explicit rollback plan before any production
slice; observed live evidence before any Linux/Windows/CI/release/host claim;
separate budget before any #102 draw. A red gate or unverified platform is
reported, never waived.

## Related records

- [`engineering-assessment.md`](engineering-assessment.md) — measured
  inventory, classification, debt register and staged roadmap.
- [`docs/evals/architecture-assessment.md`](../../evals/architecture-assessment.md)
  — exact commands/results/limits and read-only scope.
- [`docs/evals/quality-baselines.md`](../../evals/quality-baselines.md) and
  [`docs/analysis/quality/quality-attribute-baselines.md`](../quality/quality-attribute-baselines.md)
  — #116 protocol and non-readiness baseline.
- [`docs/evals/activation-characterization.md`](../../evals/activation-characterization.md),
  [`docs/evals/cli-contract-inventory.md`](../../evals/cli-contract-inventory.md),
  [`docs/evals/cli-commander-pilot.md`](../../evals/cli-commander-pilot.md) —
  reliability/compatibility evidence.
- [`docs/security/threat-model.md`](../../security/threat-model.md),
  [`SECURITY.md`](../../../SECURITY.md), [`docs/architecture.md`](../../architecture.md),
  [`docs/evals/coverage.md`](../../evals/coverage.md) —
  security, architecture and claim-limit context.
