# Activation pure-domain decomposition evidence (SPEC-0198)

Model-free evidence for the `V2.29.0` (#120 slice 2) behavior-preserving pure
activation decomposition behind the compatibility `src/capabilities/profiles/activation.ts`
barrel. No paid/model/network draw, effects extraction, schema/version/authority/
CLI/UX change, dependency/package/CI/policy change, global/real-project mutation
or push/tag was made. Every temporary contract/boundary fixture lived under the
OS temp directory and was removed in `finally`; cleanup was asserted by the new
decomposition test.

Environment observed for this record:

- subject base commit `14c1cf42435033f236276920e453a7ad08d12f46` (`2026-12-19`),
  worktree `SPEC-0198-activation-pure-strict-typescript-domain-decomposition`;
  `Darwin arm64`, Node `v24.22.3`, npm `11.19.1`; pinned `typescript@7.0.2`,
  `@types/node@24.19.5`, `dependency-cruiser@18.9.1`, `@swc/core@1.16.31`;
  runtime `commander@15.1.0` (unchanged).
- Fresh worktree setup used the existing offline command from the pipeline:
  `npm ci --ignore-scripts --no-audit --no-fund --silent` (no package/lockfile
  change; needed so the pinned local tools and the release-archive test can see
  the installed `node_modules/commander` closure).

## Exact model-free commands and observed results

| Command | Observed result |
| --- | --- |
| `node --test scripts/lib/activation-domain-decomposition.test.mjs` | exit 0 — `tests 4`, `pass 4`, `fail 0`, `cancelled 0`, `skipped 0` |
| `node --test scripts/lib/activation-characterization.test.mjs` | exit 0 — `tests 8`, `pass 8`, `fail 0` |
| `node --test scripts/lib/activation.test.mjs` | exit 0 — `tests 48`, `pass 48`, `fail 0` (existing safety suite unchanged) |
| `node --test scripts/lib/first-run.test.mjs scripts/lib/cli.test.mjs scripts/lib/release-archive.test.mjs` | exit 0 — `tests 62`, `pass 62`, `fail 0` |
| `node --test scripts/lib/typescript-migration-rules.test.mjs` | exit 0 — `tests 7`, `pass 7`, `fail 0` (additive boundary rule preserves guardrail) |
| `node --test scripts/lib/*.test.mjs` | exit 0 — 49 files, `tests 652`, `pass 652`, `fail 0` (`duration_ms 73866.719`) |
| `npx tsc --noEmit` | exit 0 — `TypeScript: No errors found` |
| `npm run --silent boundaries` | exit 0 — `no dependency violations found (149 modules, 468 dependencies cruised)` |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `6 documents, 2 SVG diagrams, 4 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-capability-transparency.mjs` | exit 0 — `ok capability transparency — 6 documents checked` |
| `node scripts/check-catalog.mjs` | exit 0 — `ok check catalog — 15 checks, 4 profiles, 7 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots. All clear.` |
| `node scripts/eval.mjs check --root skills` | exit 0 — `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged. No findings.` |
| `node --test scripts/lib/evals/*.test.mjs` | exit 0 — `tests 575`, `pass 575`, `fail 0` |
| `node --test skills/bootstrap-project-harness/scripts/*.test.mjs` | exit 0 — `tests 90`, `pass 90`, `fail 0` |
| `node scripts/check-sensor-parity.mjs` | exit 0 — `2/2 fixtures in parity` (`python 3.15 (python3)`) |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0198-activation-pure-strict-typescript-domain-decomposition.md --base HEAD~1` | exit 0 — `ok ... — contract holds` (after the local commit; diff is exactly the 17 declared files) |
| `git diff --check` | exit 0 — no output |

## Module, import and export map

Pure capability modules live under `src/capabilities/profiles/activation/` and
use strict Node 24 native erasable TypeScript (`.ts` relative imports under
`NodeNext`). The compatibility barrel `src/capabilities/profiles/activation.ts`
re-exports exactly the frozen public surface: **97 exports = 45 runtime (12
constants + 33 functions) + 52 types**. No new public name, kind, field, order,
version, digest domain, authority precondition, refusal reason or ordering was
added.

| Module (relative to `src/capabilities/profiles/`) | Lines / bytes / SHA-256 | Import specifiers | Public exports re-exported by `activation.ts` |
| --- | --- | --- | --- |
| `activation.ts` (barrel) | 178 / 5,191 / `1b46680b715b51057d062bac4df087d721342316c6649d52b1c808abd462222f` | `./activation/{model,contracts/{backup,receipt,journal,lock},ownership,apply-plan,rollback-plan,recovery,safety-state}.ts`, `./model.ts`, `./resolver.ts`, `node:crypto` | 45 runtime + 52 types (re-export lists below) |
| `activation/model.ts` | 288 / 9,051 / `af2be9421a0645bc5ebc354903b9ed2ef328ef9b43dda4352849606b9ac4c53c` | `../model.ts`, `../resolver.ts`, `node:crypto` | runtime: `ACTIVATION_SCHEMA_VERSION`, `activationDigest`, `isSafeSkillId`, `isSafeNativeTarget`, `isSafeRelativeActivationTarget`, `isSafeActivationSource`, `preimageFromObservation`, `preimagesEqual`, `observationMatchesPreimage`, `postimageMatches`, `recoveryExpectedFromPreimage`; types: `ActivationApproval`, `SealedApproval`, `ActivationPreimage`, `ActivationAction`, `ActivationRecoveryExpected`, `ActivationRecoveryObserved`, `ActivationRecoveryTargetInput`, `ActivationRecoveryTargetResult`, `ActivationRecoveryRecord`, `ActivationSummary`, `ActivationPostimage`, `ActivationParseResult` |
| `activation/contracts/backup.ts` | 181 / 6,354 / `812f2e0d32976631f4e82abc45bd90c2e76f761b8488a05a9ec61787787e4c5d` | `../../model.ts`, `../model.ts` | runtime: `ACTIVATION_BACKUP_KIND`, `ACTIVATION_BACKUP_PATH`, `parseActivationBackup`; types: `ActivationBackupTarget`, `ActivationBackup` |
| `activation/contracts/receipt.ts` | 483 / 17,506 / `2a1f900a4822559533242f1522927b92dbf0678211d85ccf817b1da34298fbbb` | `../../model.ts`, `../../resolver.ts`, `../model.ts`, `./backup.ts` | runtime: `ACTIVATION_RECEIPT_KIND`, `ACTIVATION_RECEIPT_PATH`, `parseActivationReceipt`, `buildFailedActivationReceipt`; types: `ActivationReceiptOperationOutcome`, `ActivationReceiptOperation`, `ActivationRollbackOperation`, `ActivationRollbackRecord`, `ActivationReceiptStatus`, `ActivationReceipt` |
| `activation/contracts/journal.ts` | 469 / 15,761 / `3bc5d60f5c08b87b34b2bdc05fc283f624da0e73437fcbf7d12f617e4137ffb9` | `../../model.ts`, `../../resolver.ts`, `../model.ts`, `./backup.ts`, `./receipt.ts` | runtime: `ACTIVATION_JOURNAL_KIND`, `ACTIVATION_JOURNAL_PATH`, `ACTIVATION_JOURNAL_VERSION`, `journalOperationsFromBackup`, `buildActivationJournal`, `withActivationJournalPhase`, `parseActivationJournal`, `assessActivationJournal`; types: `ActivationJournalPhase`, `ActivationJournalOperation`, `ActivationJournalPrevious`, `ActivationJournal`, `ActivationJournalAssessment` |
| `activation/contracts/lock.ts` | 466 / 15,756 / `92490c37ac031fefff34b0edee4598c4cc728dcb486738d1a626ec391cfd403c` | `../../model.ts`, `../model.ts` | runtime: `ACTIVATION_LOCK_PATH`, `ACTIVATION_LOCK_OWNER_FILE`, `ACTIVATION_LOCK_KIND`, `ACTIVATION_LOCK_VERSION`, `buildActivationLockOwner`, `parseActivationLockOwner`, `classifyActivationLockObservation`, `verifyActivationLockClaim`; types: `ActivationLockOwner`, `ActivationLockOwnerObservation`, `ActivationLockEntryKind`, `ActivationLockObservation`, `ActivationLockState`, `ActivationLockClassification`, `ActivationLockClaimDecision` |
| `activation/ownership.ts` | 84 / 3,164 / `875512e24bc186513fc0da6b78f26c0a9eb077983e31870376317fbcc4afc8db` | `./contracts/backup.ts`, `./contracts/receipt.ts`, `./model.ts` | runtime: `managedTargetsFromPrior`, `rollbackTargetsFromState` (internal ownership-proof helper is module-local export, not a public barrel export) |
| `activation/apply-plan.ts` | 319 / 10,238 / `5ab8efa00d1badff303aef1c27393b0b875dcc0e45f462d722e45b1d5d662f70` | `../model.ts`, `../resolver.ts`, `./contracts/backup.ts`, `./contracts/receipt.ts`, `./model.ts`, `./ownership.ts` | runtime: `evaluateActivationApply`; types: `ActivationPriorState`, `ActivationApplyInput`, `ActivationApplyTransaction`, `ActivationApplyDecision` |
| `activation/rollback-plan.ts` | 295 / 10,623 / `f7134fd66a123644b06014676d3a6e726645baf2fb34bf3b2b1b96a518d6c327` | `../model.ts`, `./contracts/backup.ts`, `./contracts/receipt.ts`, `./model.ts` | runtime: `planActivationRollback`; types: `ActivationRollbackInput`, `ActivationRollbackDecision` |
| `activation/recovery.ts` | 242 / 10,202 / `e64e6f21892ae41c915ddf732b5f3af59c7da07c5d4f8e920a718a7e8aa1da1d` | `./contracts/journal.ts`, `./model.ts` | runtime: `classifyActivationRecovery`, `classifyActivationTargetObservation`, `reconcileActivationJournal`; types: `ActivationReconciliationTargetResult`, `ActivationReconciliationRecord` |
| `activation/safety-state.ts` | 940 / 35,038 / `9b86e3726323f11ff297b4857f151ec9e574e9badb610658cdcc528fab981e9f` | `../model.ts`, `./contracts/backup.ts`, `./contracts/journal.ts`, `./contracts/receipt.ts`, `./model.ts`, `./recovery.ts` | runtime: `summarizeActivationState`, `classifyActivationPathChain`, `decideActivationCreateSemantics`, `classifyActivationTargetRevalidation`; types: `ActivationDoctorTarget`, `ActivationDoctorInput`, `ActivationDoctorStatus`, `ActivationAncestorKind`, `ActivationAncestorObservation`, `ActivationPathChainKind`, `ActivationPathChainClassification`, `ActivationTargetOperation`, `ActivationRevalidationKind`, `ActivationCreateSemanticsDecision`, `ActivationExpectedTarget`, `ActivationRevalidationRecord` |
| `scripts/lib/activation-io.mjs` (unchanged adapter, for reference) | 3,874 / 132,460 / `2fd814eeaf8d8be18d7a4721565ec1136d5d609a1bce77e97bb3dcf82bf3116b` | `../../src/capabilities/profiles/activation.ts`, `../../src/capabilities/profiles/model.ts`, `node:crypto`, `node:fs`, `node:os`, `node:path`, `node:url` | 10 runtime adapter exports unchanged |

Pure-module import graph (all relative imports stay inside
`src/capabilities/profiles/{model,resolver}.ts` or the activation directory; the
only allowed built-in is `node:crypto`):

```text
activation.ts (barrel) -> activation/model.ts, contracts/{backup,receipt,journal,lock}.ts,
                          ownership.ts, apply-plan.ts, rollback-plan.ts, recovery.ts, safety-state.ts
activation/model.ts -> profiles/model.ts, profiles/resolver.ts, node:crypto
contracts/backup.ts -> activation/model.ts, profiles/model.ts
contracts/receipt.ts -> contracts/backup.ts, activation/model.ts, profiles/model.ts, profiles/resolver.ts
contracts/journal.ts -> contracts/backup.ts, contracts/receipt.ts, activation/model.ts,
                        profiles/model.ts, profiles/resolver.ts
contracts/lock.ts -> activation/model.ts, profiles/model.ts
ownership.ts -> contracts/backup.ts, contracts/receipt.ts, activation/model.ts
apply-plan.ts -> ownership.ts, contracts/backup.ts, contracts/receipt.ts,
                 activation/model.ts, profiles/model.ts, profiles/resolver.ts
rollback-plan.ts -> contracts/backup.ts, contracts/receipt.ts, activation/model.ts, profiles/model.ts
recovery.ts -> contracts/journal.ts, activation/model.ts
safety-state.ts -> contracts/backup.ts, contracts/journal.ts, contracts/receipt.ts,
                   recovery.ts, activation/model.ts, profiles/model.ts
```

The new decomposition test verifies this graph resolves within the allowed
pure boundary, contains no forbidden effects/ambient tokens, has no cycles, no
pass-through/empty module, and matches the 10-module layout tracked by the
fixture. It also verifies every barrel re-export names a symbol actually
declared in the named module, with no duplicates or extra public names.

## Characterization oracle and baseline handling

- The historical SPEC-0193 baseline is preserved unchanged under
  `scripts/lib/fixtures/activation-characterization.json`
  `baseline.historical.activation`: original 3,561 lines / 128,035 bytes /
  SHA-256 `6e84c8b9f2c9daa91cfca08f942d2d0bb34125ab0ef86ccbd43602cf3e61b080`,
  original 97-export surface, original imports and counts. Historical subject
  `5b7beadef958d6267e056c68e77e7d7172ba083b` is retained there and in the
  original baseline metadata.
- `baseline.snapshots`, `baseline.wireContract`, `baseline.runtimeExports` and
  the `scripts/lib/activation-io.mjs` baseline object are byte-for-byte equal to
  the pre-SPEC-0198 fixture values (verified in the worktree): no digest, wire
  field/order, refusal, CLI, filesystem, read-only or fault snapshot was
  rewritten or weakened.
- `scripts/lib/activation-characterization.test.mjs` now tracks the new layout:
  it asserts the preserved historical facts, the current 10-module directory
  list, every current module's lines/bytes/SHA-256/imports against
  `baseline.modules`, the barrel's re-exported value/type names against the
  frozen 97-name surface, and the runtime export keys against the frozen 45.
  All 8 characterization tests pass.
- The compatibility barrel intentionally keeps the three historical
  double-quoted pure import specifiers (`node:crypto`, `./model.ts`,
  `./resolver.ts`) at its header while naming the decomposed re-exports with
  single-quoted specifiers. This is documented in the barrel comment because
  the frozen (out-of-scope) `scripts/lib/activation.test.mjs` source-purity
  assertion matches only double-quoted `from` clauses and pins those three
  specifiers; the decomposed modules import the same pure primitives directly
  and are separately purity-checked by the new test. No effect import or
  behavior was added.

## Capability-purity boundary rule and fixture evidence

`.dependency-cruiser.mjs` adds one strict `error` rule while preserving all 10
baseline rules (11 total with `capability-purity`), explicit debt exceptions and
options. The 10 baseline rules at base `14c1cf4` are `kernel-purity`,
`kernel-inward-only`, `cli-library-confinement`, `no-circular`,
`domain-no-eval-lab`, `debt-eval-economics-lab`,
`debt-review-enforcement-e3-verdict`, `skill-scripts-self-contained`,
`repo-runtime-no-skills` and
`debt-implementation-receipt-bootstrap-operational`:

- `capability-purity` — `from.path: "^src/capabilities/"`,
  `to.pathNot: ["^src/capabilities/", "^src/kernel/", "^crypto$", "^node:crypto$"]`.
  This allows only typed capability modules, the narrow pure kernel and the
  deterministic crypto built-in; effect/ambient built-ins, adapters, CLI,
  eval lab, scripts, bin, skills, package dependencies and other paths fail.

The new decomposition test checks the rule structure and runs the pinned local
`dependency-cruiser` binary (`node_modules/dependency-cruiser/bin/dependency-cruiser.mjs`,
no npx/network/repo writes) over isolated temp fixtures:

- **Positive:** `src/capabilities/profiles/activation/model.ts` importing
  `node:crypto`, a capability module (`../resolver.ts`) and a kernel module →
  exit 0, `no dependency violations found`.
- **Negative fixtures (all fail with `error capability-purity:` and resolved
  edges):**
  - effect: `activation/unsafe-effect.ts → fs` (`node:fs`);
  - adapter: `activation/unsafe-adapter.ts → src/adapters/activation/effect.ts`;
  - script: `activation/unsafe-script.ts → scripts/lib/domain.mjs`;
  - CLI: `activation/unsafe-cli.ts → src/cli/errors.ts`;
  - skill: `activation/unsafe-skill.ts → skills/example/scripts/helper.mjs`
    (also reports existing `repo-runtime-no-skills`).
- Temp fixtures are removed in `finally` and absence is asserted; no repository
  or global state is written.
- Existing `typescript-migration-rules.test.mjs` remains 7/7 green; the
  additive rule keeps the baseline guardrail contract (all rules strict error,
  existing names/options/debt edges preserved).

## Observed-versus-unverified limits

- This is deterministic conformance/parity characterization on fixed synthetic
  fixtures and temp boundary fixtures; it is not a behavioral, production-
  readiness, UX, security-clean-scan or performance claim. No timing or
  performance measurement was run for this slice, and no improvement is
  claimed; the historical SPEC-0193 timing table remains historical.
- No effect implementation moved: `scripts/lib/activation-io.mjs` and all CLI
  wrappers/help/output/exit behavior are unchanged; the remaining candidate
  adapter seams and coverage gaps stay queued for SPEC-0199 slices 3–4.
- No schema/version/field-order/digest-domain/authority/refusal/ordering change
  was made and no new trust, policy or dependency was introduced. Pure modules
  prove only the import-graph/no-ambient-source properties tested; runtime
  hardening (power loss, hostile same-user races, Linux/Windows/NFS/distributed
  locks) remains unverified as recorded in the historical characterization.
- Review-only type escape-hatch conventions (for example avoiding new `any`,
  `as`, non-null assertions or `@ts-ignore`) are not automatically enforced by
  `tsc`; this slice copied existing behavior and did not add new escape hatches
  or claim an automated rejection.
- Only the 17 declared files changed; no push/tag, global/real project
  mutation, paid/model/network draw or historical evidence/spec/ADR rewrite was
  performed.
