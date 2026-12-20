# Static-analysis lint tooling evaluation and adoption decision record (SPEC-0210 / #91 / #110 / TASK-235)

Status: **bounded read-only evaluation — recommendation and draft ADR direction only;
no candidate is adopted, configured or integrated.** This record evaluates Biome,
Oxlint (fast and type-aware modes), ESLint with TypeScript lint support and the
owned strict `tsc`/review baseline against pre-declared criteria and a frozen seeded
fixture. This evaluation changed nothing in repository `package.json`, `package-lock.json`, `tsconfig.json`,
`.dependency-cruiser.mjs`, CI, hooks, scripts, policy, source, tests, schema, accepted
ADRs or historical evidence; later approved V2.30.0 slices may change some of those
files, and the frozen evaluation-baseline records remain tied to the base commit.
Candidates were installed only in isolated OS temporary directories outside the
repository and removed after measurement.

- Base commit: `d5a10f6d4f6310da3f941323ca4cf4852c67f267` (`main` after V2.30.0 activation; evaluation baseline)
- Evaluation date: 2026-12-20
- Host: `Ricardos-MacBook-Pro.local`, macOS 27.2.1 (BuildVersion 26B131), Darwin 27.2.0 arm64, Apple M4 Max, 14 logical CPUs, `38654705664` bytes memory
- Runtime: Node `v24.22.3`, npm `11.19.1`, Git `2.56.1`, registry `https://registry.npmjs.org/` (public; no auth tokens)
- Frozen fixture/oracle (pre-declared constraints, criteria, seeded cases, manifest, repo digests): [`static-analysis-fixtures.json`](static-analysis-fixtures.json)
- Exact commands, raw metadata/supply-chain records, corpus findings, timing samples, cleanup and limits: [`docs/evals/static-analysis-evaluation.md`](../../evals/static-analysis-evaluation.md)
- Normative inputs: [`typescript-migration-rules.md`](typescript-migration-rules.md), [`engineering-assessment.md`](engineering-assessment.md), [`docs/evals/architecture-tooling.md`](../../evals/architecture-tooling.md), [`docs/evals/architecture-assessment.md`](../../evals/architecture-assessment.md), ADR-0007/ADR-0012/ADR-0013, [`schema-tooling-spike.md`](schema-tooling-spike.md), [`docs/evals/schema-tooling.md`](../../evals/schema-tooling.md)

## 1. Hard constraints (pre-declared)

The frozen fixture records these hard constraints before candidate measurement
(`hard_constraints` in [`static-analysis-fixtures.json`](static-analysis-fixtures.json)):

- **HC-1** No repository dependency, `package.json`, `package-lock.json`, config, script, CI, hook, policy, source, test or historical evidence change; candidate installs only in isolated OS temporary directories outside the repository and removed after measurement.
- **HC-2** No adoption, configuration or integration of any candidate; recommendation and draft ADR direction only; any adoption is a separate human-approved decision.
- **HC-3** Exact-pinned candidate versions verified from registry metadata at evaluation time; record license, engines, dependencies/closure, resolved integrity/shasum/provenance and installed footprint; install with `--ignore-scripts`; no floating range, tag or guessed version.
- **HC-4** Lint-only evaluation: no auto-fix (`--write`/`--fix`), no formatter rewrite and no repository-wide formatting change; candidate runs leave measured inputs byte-identical.
- **HC-5** Model-free execution with no paid/model draw; network only for isolated registry metadata/install/audit during evaluation; post-install lint runs verified offline; temp installs/workspaces removed; no push/tag.
- **HC-6** Pre-declared seeded cases and criteria fixed before candidate measurement; false positives/negatives and unsupported rules reported honestly; repository state and historical records remain unchanged.

## 2. Pre-declared decision criteria (before results)

These criteria were frozen in the fixture before candidate detection, corpus and
timing measurement; the observed matrix and decision were appended after measurement.
A qualifying candidate must satisfy all of DC-1–DC-9; otherwise the truthful
recommendation is the no-adopt baseline.

- **DC-1 — dev-only exact pin possible:** can be exact-pinned dev-only (no range/tag, exact version and platform closure) and excluded from runtime/archive without a repository dependency change in this slice.
- **DC-2 — Node 24 TypeScript support:** runs on repository Node 24 (`v24.22.3`) and supports repository strict erasable TypeScript 7.0.2 source/tsconfig without a second TypeScript version, unsupported peer override, build step or different module mode.
- **DC-3 — acceptable license:** candidate and closure have permissive/acceptable licenses (metadata record only; not legal advice or a security/SBOM clean claim).
- **DC-4 — offline/scoped install:** installs only in isolated OS temp dirs with exact pins, `--ignore-scripts`, public registry/no credentials; post-install lint runs offline; temp dirs removed.
- **DC-5 — deterministic lint-only commands:** repeated runs yield identical normalized diagnostics and deterministic exit semantics (clean 0, findings nonzero with declared command); no auto-fix/format rewrite; inputs byte-identical after runs.
- **DC-6 — zero or justified false positives:** seeded clean/negative controls yield zero findings; evaluation-baseline strict-TypeScript `src/**/*.ts` corpus findings are zero or each is justified as a genuine pre-existing escape-hatch violation under the migration rules.
- **DC-7 — no formatting rewrite requirement:** declared lint-only command requires no repository formatting rewrite or formatter policy change; formatter-check behavior is recorded separately.
- **DC-8 — no runtime/archive/CI-weight regression:** no runtime dependency, archive inclusion or production code change; dev footprint and lint invocation cost are recorded and do not create a material runtime/archive/CI-weight regression (CI wiring is out of scope and human-gated).
- **DC-9 — rule coverage/value:** detects every pre-declared seeded escape-hatch category (explicit `any`, non-null assertion, `@ts-ignore`, `@ts-expect-error`, unsafe double cast) with no false negatives; unsupported rules/categories are an explicit gap.

## 3. Frozen fixture and evaluation arms

The fixture freezes seven seeded cases (`explicit-any`, `non-null-assertion`,
`ts-ignore`, `ts-expect-error`, `unsafe-double-cast`, `clean-baseline`, plus
`type-error-control` for the tsc baseline) with exact source content/SHA-256;
repo input digests (`package.json`, `package-lock.json`, `tsconfig.json`,
`.dependency-cruiser.mjs`, `.github/workflows/skills.yml`, `.githooks/pre-commit`,
`docs/pipeline.md`, the migration rules/assessment/tooling evidence inputs); and
the evaluation-baseline 38-file strict-TypeScript `src/**/*.ts` corpus at `d5a10f6`
with per-file SHA-256 (aggregate `a0267718bd87e208b840369c0ccda784531d08e3350906c731b06d5eef97c1cf`,
1,033,451 bytes, 29,916 newline-split lines). These digests are frozen
historical records at the evaluation baseline; later approved slices may
legitimately edit or add files (for example SPEC-0207 adds
`src/kernel/contracts/markdown.test.ts`, and SPEC-0208/0209 change/add evidence and
CLI source), so the model-free test validates record integrity, referenced path
existence and live no-candidate-adoption facts rather than current-tree byte
equality. Full metadata, closure lists, integrity, provenance, rules and commands
are in the fixture and evidence page.

| Arm id | Exact evaluator packages (verified registry metadata) | License / engines | Mode and declared rule intent |
| --- | --- | --- | --- |
| `baseline-tsc-review` | existing repo `typescript@7.0.2` (Apache-2.0) + manual review convention | no new install | `tsc --noEmit` strict typecheck; escape-hatch rules review-only |
| `biome` | `@biomejs/biome@2.6.11` + `@biomejs/cli-darwin-arm64@2.6.11` | MIT OR Apache-2.0; node >=14.21.3 | `biome lint` only; `noExplicitAny`, `noNonNullAssertion`, `noTsIgnore`; unsafe cast via nursery `noUnsafeTypeAssertion` (no `@ts-expect-error` rule) |
| `oxlint-fast` | `oxlint@1.98.0` + `@oxlint/binding-darwin-arm64@1.98.0` | MIT; node ^20.19.0 \|\| >=22.12.0 | `oxlint -A all -D` four TypeScript rules without type-aware engine |
| `oxlint-typeaware` | `oxlint@1.98.0` + binding + `oxlint-tsgolint@7.1.2000` + `@oxlint-tsgolint/darwin-arm64@7.1.2000` (plus temp `@types/node@24.19.5`, same as repo dev pin) | MIT; Node 24 supported | `oxlint --type-aware -A all -D` four rules including `typescript/no-unsafe-type-assertion` |
| `eslint-typescript` | `eslint@10.17.0` + `typescript-eslint@8.76.0` (+ parser/plugin 8.76.0) + temp `typescript@6.0.3` + temp `@types/node@24.19.5` | MIT (typescript 6.0.3 Apache-2.0); node ranges support Node 24, but typescript-eslint peer is `>=4.8.4 <6.1.0` | flat config, non-type-aware: `no-explicit-any`, `no-non-null-assertion`, `ban-ts-comment` |
| `eslint-typescript-typeaware` | same ESLint 10.17.0 / typescript-eslint 8.76.0 / temp typescript 6.0.3 / `@types/node` | same | adds type-aware `@typescript-eslint/no-unsafe-type-assertion` with `projectService: true` |

Exact primary-package integrity verified at evaluation time (fixture records the full
closure, platform packages, shasums, tarballs, signatures/provenance observations
and installed footprint): `@biomejs/biome@2.6.11`
`sha512-wq+B0OXvf8+cCQZmkkxA86PGQnzoDnfi5H3fKGMxVSR01eM9ujMHddkTbxGjt1uiUey/H7R6+7NJo7Z6HMY3uA==`;
`oxlint@1.98.0`
`sha512-k/3NgYWuZy5u6bTZ0vM5Wp3lFF31iu5fiUZ5VCLE6YtwOigHNg9+KNZpVTVpV5uhwloUAcwrbB5D+xpYmJ+aiQ==`;
`oxlint-tsgolint@7.1.2000`
`sha512-68l34ESlIXFn0JtCinOxbQbGQLBUW26FNXMzyNFjNdpRdHcKGuWF9hbalDC5qaZyc9X1O4Uo3pIQj76GUJIHaA==`;
`eslint@10.17.0`
`sha512-R1P81bAAOJ6qFbOHejCVcrTNSYJkXGLeCbl5Uv6nCUmJwZ5VhCMp/69aFerVxFLe2hfD14vudMFsI9JeLmoMgQ==`;
`typescript-eslint@8.76.0`
`sha512-PWauS8t9tmFysH7JwtWPnRc7Pw2B+b8v6YvqCJJFu4q6Sl5j42yIU3eCopRdEuH+H6O19G9esYBn0A1Xlcbq0g==`.

## 4. Measured results (summary; raw outputs in evidence page)

Isolated temp provisioning was exact-pinned with `--ignore-scripts --no-audit
--no-fund --save-exact`; all lock closures had 0 missing license/integrity entries,
0 install-script entries, 0 `npm audit` findings (advisory metadata only, not a
clean bill of health), and ran under a macOS network-deny sandbox after install.
All runs were lint-only, no `--write`/`--fix`, and all seeded/corpus copies
remained byte-identical (Biome JSON `changed: 0`).

| Measure (observed) | baseline `tsc`/review | Biome 2.6.11 | Oxlint fast 1.98.0 | Oxlint type-aware (+tsgolint 7.1.2000) | ESLint + typescript-eslint (non-TA) | ESLint + typescript-eslint (type-aware) |
| --- | --- | --- | --- | --- | --- | --- |
| Seeded violations detected (5 categories) | 0/5 automated (review convention 5/5 manual) | 4/5 (misses `@ts-expect-error`) | 4/5 (misses unsafe double cast) | **5/5** | 4/5 (misses unsafe double cast) | **5/5** |
| Seeded true positives / false negatives / false positives | n/a / n/a / 0 | 4 / 1 / 0 | 4 / 1 / 0 | 5 / 0 / 0 | 4 / 1 / 0 | 5 / 0 / 0 |
| Clean/negative controls findings | 0 (clean 0; type-error-control exit 1 TS2322) | 0 | 0 | 0 | 0 | 0 |
| Evaluation-baseline `src/**/*.ts` corpus findings (38 files at `d5a10f6`) | 0 (`tsc` exit 0) | 122 in 12 files, all `noUnsafeTypeAssertion` | 0 (exit 0) | 84 in 12 files, all `no-unsafe-type-assertion` | 0 (exit 0) | 84 in 12 files, all `no-unsafe-type-assertion` |
| Exit semantics (clean / violation / corpus) | tsc 0 / 0 for escapes, 1 type error / 0 | 0 / 1 with `--error-on-warnings` (0 default warning-only) / 1 | 0 / 1 / 0 | 0 / 1 / 1 | 0 / 1 / 0 | 0 / 1 / 1 |
| Repeat deterministic normalized diagnostics | tsc deterministic | yes | yes | yes | yes | yes |
| Offline sandbox exit / diagnostics match online | n/a (local) | yes | yes | yes | yes | yes |
| Dev installed footprint / lock entries | existing repo tooling | 77,952,930 bytes / 11 | 15,926,994 bytes / 20 | 41,033,688 bytes / 29 | 44,302,375 bytes / 97 | 44,302,375 bytes / 97 |
| Timing median seeded / corpus (7 samples, ms) | corpus 131.949 | 44.686 / 60.368 | 42.535 / 46.213 | 91.171 / 107.855 | 220.064 / 693.978 | 418.709 / 939.120 |

**Seeded cases (exact counts):** Biome flagged `explicit-any` 1, `non-null-assertion`
1, `ts-ignore` 1, `unsafe-double-cast` 2 (`noUnsafeTypeAssertion` twice, one per
`as` token), `ts-expect-error` 0, clean 0, type-error-control 0. Oxlint fast flagged
1/1/1/0/0/0/0 (missed unsafe cast); Oxlint type-aware 1/1/1/1/1/0/0; ESLint
non-type-aware 1/1/1/1/0/0/0; ESLint type-aware 1/1/1/1/1/0/0. The owned `tsc`
baseline exited 0 on every seeded escape case and clean baseline, and exited 1 with
TS2322 only on `type-error-control`; it does not reject escape hatches automatically.
`@ts-expect-error` used to suppress a real type error passes tsc; undescribed
`@ts-expect-error` is flagged by Oxlint/ESLint `ban-ts-comment` and missed by Biome.

**Corpus false-positive / findings analysis:**

- All seeded clean/negative controls produced **0** findings for every candidate.
- Oxlint fast and non-type-aware ESLint produced **0** findings on the
  evaluation-baseline 38-file strict corpus for their declared rules (`no-explicit-any`,
  `no-non-null-assertion`, `ban-ts-comment`).
- Oxlint type-aware and type-aware ESLint produced the **same 84 findings** on the
  same line set across 12 files, all `no-unsafe-type-assertion` (e.g.
  `src/capabilities/evidence/context.ts:371` `raw as unknown as Record<string, unknown>`,
  `context.ts:472`, `tdd-signature.ts` assertions, activation contracts). These are
  pre-existing narrowing type assertions/escape hatches in the corpus—genuine
  convention violations under `typescript-migration-rules.md` §3 rather than false
  positives of the rule. They require triage/cleanup or an explicit approved baseline
  policy before enforcement; no clean-corpus or zero-finding claim is made.
- Biome's `noUnsafeTypeAssertion` reported **122** findings in 12 files (122
  assertion tokens): 38 more than the narrowing-only type-aware rule, including
  6 annotation-like assertions (e.g. `null as PredicateResolution | null`,
  `[] as string[]`) and 32 other non-narrowing assertions such as
  `resultBase as ObligationView`. Under a blanket no-`as` convention these are
  policy violations, but as an "unsafe cast" rule they are a noisy/false-positive
  source; the rule is also nursery/experimental and not in the default recommended
  set.

**Behavioral checks:** all candidate commands were run without auto-fix; no
formatting rewrite occurred; a separate read-only `biome check` on the 9-file
seeded fixture directory reported 9 `format` diagnostics (while `biome lint`
reported none and `changed: 0`), confirming that adoption would have to use the
lint-only command rather than `biome check`. ESLint 10 ignores files outside its
config base path, so identical temp copies were linted under the config directory
(hashes matched repository files). Biome warnings exit 0 unless
`--error-on-warnings` is passed; `noUnsafeTypeAssertion` (nursery) exits 1 on its
own. All other candidates return 0 clean / 1 on configured-error violations.
Two repeat runs produced identical normalized diagnostics hashes for all five
candidate arms. Post-install runs under `sandbox-exec ... (deny network*)` and
isolated `HOME`/`XDG`/`TMPDIR` matched online diagnostics/exits.

**Timing methodology and limits:** 7 fresh-process samples per scenario, isolated
environment, `performance.now()` around `spawnSync`, single host; raw arrays and
medians are in the fixture/evidence. Values include Node/process startup and are
noisy (first samples show cold outliers); no p95, statistical significance,
cross-platform or threshold claim is made. Timing is descriptive decision evidence
only. `tsc` corpus median was 131.949 ms; candidate corpus medians range from
46.213 ms (Oxlint fast) to 939.120 ms (type-aware ESLint). Oxlint type-aware corpus
median 107.855 ms is about 0.82× the observed baseline tsc time on this sample.

## 5. Capabilities candidates lack or defer, false-positive sources and stop/refine criteria

- **Owned baseline:** `tsc` enforces strict compiler errors/erasable syntax only; it
  catches real type errors but does not automatically enforce `any`, non-null,
  `@ts-ignore`/`@ts-expect-error` or `as` prohibitions. Those remain manual review
  conventions; no automated rule coverage or machine false-positive rate exists.
  Review catches all five categories by policy only.
- **Biome 2.6.11:** no `@ts-expect-error` rule was found; unsafe type assertion
  coverage exists only as the nursery `noUnsafeTypeAssertion` rule (not default
  recommended), which flags every non-const assertion and produces annotation/widening
  noise (122 corpus findings vs 84 narrowing findings). Its `check` command includes
  formatter diagnostics (9 format diagnostics on the 9-file seeded fixture), which is
  a formatting-policy/churn requirement if `check` is used; `biome lint` avoids
  formatting and writes nothing. No type-aware semantic rules were needed for the
  declared set; no auto-fix is used/deferred. Does not qualify (`@ts-expect-error`
  gap, nursery rule/noisy DC-6, DC-9 gap).
- **Oxlint 1.98.0 fast/default:** declared TypeScript rules are not in the default
  correctness set (must use explicit `-A all -D`); type-aware rules including
  `typescript/no-unsafe-type-assertion` are unavailable without the optional native
  `oxlint-tsgolint` package (`Failed to find type-aware linter executable` when
  absent). Fast mode misses unsafe double cast (DC-9 gap); it is cheap and clean on
  the corpus but does not qualify without type-aware mode.
- **Oxlint 1.98.0 type-aware:** requires exact-pinned optional
  `oxlint-tsgolint@7.1.2000` plus platform binary (`@oxlint-tsgolint/darwin-arm64`;
  two MIT packages/native closure, 41,033,688 installed bytes / 29 lock entries) and
  a TypeScript project/tsconfig (repository `@types/node@24.19.5` already exists in
  devDependencies; temp copy used same version). It reads repository strict
  tsconfig on Node 24 without a second TypeScript version. Type-aware analysis is
  limited to configured TS projects; no formatter, auto-fix, semantic security,
  coverage or mutation claim. Its 84 corpus findings need triage before a mandatory
  gate; no false positives were observed on controls. Qualifies under DC-1–DC-9;
  no adoption here.
- **ESLint 10.17.0 + typescript-eslint 8.76.0:** `typescript-eslint` peer range
  `typescript >=4.8.4 <6.1.0` excludes repository `typescript@7.0.2`; evaluation
  needed a second temp TypeScript (`typescript@6.0.3`) and still could not run with
  the repo pin, failing DC-2. Non-type-aware config misses unsafe double cast
  (`@typescript-eslint/no-unsafe-type-assertion` requires type information); type-aware
  mode needs `projectService`/tsconfig and has the heaviest startup (corpus median
  939.120 ms, 97 lock entries / 44.3 MB). Flat config base-path restriction means
  inputs must be inside the config root (we used byte-identical copies); no
  formatter/auto-fix used. It does not qualify at these versions (DC-2; non-TA also
  DC-9).
- **Deferred/not claimed:** no custom AST scanners, semantic/SOLID analyzer,
  coverage floor, mutation/property integration, security/SBOM/advisory-clean
  claim, formatting policy, autofix/pre-commit/CI gate, or model/paid draw. Existing
  deferred Biome/lint/format/property/coverage decisions in
  `typescript-migration-rules.md` remain history; this record does not edit them.
- **Stop/refine criteria (frozen in fixture):** stop adoption if optional
  `oxlint-tsgolint` fails license/integrity/provenance/offline review or needs an
  unsupported runtime; stop if type-aware mode cannot run on Node 24/tsconfig without
  a second TypeScript/build; retain no-adopt if corpus findings are not genuine
  violations or cannot be bounded; re-evaluate if Oxlint folds type-aware rules into
  default, Biome adds `@ts-expect-error`/stable narrow rule, or typescript-eslint
  adds TypeScript 7 peer support; never bypass a failed criterion with a bespoke
  scanner/formatter/autofix or mandatory gate.

## 6. Applying the pre-declared criteria

| Criterion | baseline tsc/review | Biome | Oxlint fast | Oxlint type-aware | ESLint non-TA | ESLint type-aware |
| --- | --- | --- | --- | --- | --- | --- |
| DC-1 dev-only exact pin | pass | pass | pass | pass | pass | pass |
| DC-2 Node 24 / TS 7 support | pass | pass | pass | pass | **fail** (peer excludes TS 7.0.2; temp TS 6.0.3) | **fail** (same peer gap) |
| DC-3 acceptable license | pass | pass | pass | pass | pass | pass |
| DC-4 offline/scoped install | pass | pass | pass | pass | pass | pass |
| DC-5 deterministic lint-only | pass | pass | pass | pass | pass | pass |
| DC-6 zero/justified false positives | pass | **fail** (nursery broad rule; 38 extra incl. 6 annotation-like noisy findings) | pass | pass (84 justified pre-existing narrowing assertions; 0 controls) | pass | pass (same 84) |
| DC-7 no formatting rewrite | pass | pass (lint-only only; `check` has 9 format diagnostics) | pass | pass | pass | pass |
| DC-8 no runtime/archive/CI-weight regression | pass | pass (78 MB dev / 60 ms; no runtime/archive) | pass (15.9 MB / 46 ms) | pass (41.0 MB / 108 ms; no runtime/archive) | pass (44.3 MB/97 entries / 694 ms + second TS; recorded) | pass (44.3 MB/97 entries / 939 ms + second TS; recorded) |
| DC-9 rule coverage 5/5 | **fail** (0/5 automated) | **fail** (4/5; no `@ts-expect-error`) | **fail** (4/5; unsafe cast needs type-aware) | pass (5/5) | **fail** (4/5) | pass (5/5) |

**Recommendation: `oxlint-typeaware` is the only qualifying candidate** under the
pre-declared criteria (exact-pinned `oxlint@1.98.0` + `oxlint-tsgolint@7.1.2000`,
dev-only, MIT, Node 24/TS 7 source support without a second TypeScript, 5/5 seeded
detection, zero clean-control findings, 84 justified pre-existing narrowing
assertions on the corpus, deterministic lint-only offline operation, no writes,
zero runtime/archive impact, 41,033,688 installed bytes, 107.855 ms corpus median).
**No adoption occurs in this slice; the no-adopt baseline remains the fallback** if
the human gate declines or a stop/refine criterion triggers. Biome and both ESLint
arms do not qualify (gaps/peer incompatibility above); fast Oxlint does not qualify
without type-aware coverage.

**Adoption preconditions (human-approved, separate spec/ADR):** (1) create an
approved adoption spec + accepted ADR before any `package.json`/lockfile/config/CI
change; (2) exact-pin dev-only `oxlint@1.98.0` and
`oxlint-tsgolint@7.1.2000` (with platform bindings as locked), `--ignore-scripts`,
lockfile integrity/provenance review, archive/runtime exclusion and no runtime
dependency; (3) define lint-only rule config/commands for the declared escape-hatch
set with no formatter, no `--fix`/`--write`, no auto-fix and no repository-wide
formatting rewrite; (4) triage the 84 pre-existing `no-unsafe-type-assertion`
findings or approve an explicit baseline/waiver policy before making any check
mandatory/CI-gating (do not wire a red gate); (5) re-verify offline operation, exit
semantics, footprint and metadata on the adoption host; no security/coverage/
mutation/semantic claim is inherited from this evaluation.

## 7. Draft ADR direction (not written or accepted)

Draft direction for a future human-approved ADR: extend the ADR-0007/ADR-0008/
ADR-0012 dev-only exact-pin discipline with a static-analysis lint policy that
permits one exact-pinned dev-only Oxlint type-aware arm (`oxlint@1.98.0` +
`oxlint-tsgolint@7.1.2000`) for the declared strict-TypeScript escape-hatch rules,
lint-only with no formatter/auto-fix and excluded from runtime/archive; record that
Biome 2.6.11 failed coverage/noise criteria (no `@ts-expect-error`, nursery
assertion rule, formatter in `check`) and ESLint 10.17.0 + typescript-eslint 8.76.0
failed TypeScript 7.0.2 peer compatibility and is heavier; require a separate
human-approved adoption spec with triage of existing 84 findings and a human CI
wiring decision, otherwise retain the no-adopt baseline. No existing ADR, spec,
policy or historical evidence is edited here.

## 8. Limits and residual unknowns

- Single host/platform: macOS 27.2.1 arm64 / Apple M4 Max / Node `v24.22.3`; no
  Linux or Windows local run; Windows is unsupported/unclaimed by the repo. Live
  GitHub Actions/CI timing was not run. Registry availability and metadata were
  observed on 2026-12-20; attestations/signatures were observed as registry
  metadata only, not verified with a signing/PKI/SBOM tool; `npm audit` totals 0 is
  not a security-clean claim. Temp installs/workspaces were removed.
- Type-aware ESLint used temp `typescript@6.0.3` because of its peer range; behavior
  under a hypothetical future TS 7-compatible release was not measured. Oxlint
  type-aware used temp `@types/node@24.19.5` (same as repo pin) for the tsconfig
  copy; repository `node_modules` already provides it on adoption.
- Timing is 7 fresh-process samples per scenario on one loaded host; cold outliers
  and host noise are visible; no p95/threshold or portable benchmark claim, and no
  memory peak measurement. Corpus findings are pre-existing convention violations,
  not a measured false-positive rate on production traffic; the Corpus has 0
  runtime/production behavior tests beyond the model-free suite.
- No paid/model draw, no behavioural eval, no tag/push, no adoption/config/CI/
  dependency/source/history edit. Future adoption remains a human decision; open
  question from the spec (later human-approved spec/ADR for exact-pinned dev-only
  lint-only adoption after triage) is answered only as a recommendation here.
