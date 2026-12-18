---
id: SPEC-0185
title: Model-free quality-attribute baseline protocol and measured baselines
status: implemented
priority: high
milestone: V2.25.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-211
profile: feature
created_at: 2026-12-18
updated_at: 2026-12-18
source_docs:
  - backlog/tasks/task-211 - quality-model-free-quality-attribute-baseline-protocol-and-measured-baselines.md
  - https://github.com/ricardowendell/peritia/issues/116
  - https://github.com/ricardowendell/peritia/issues/110
  - https://github.com/ricardowendell/peritia/issues/71
  - https://github.com/ricardowendell/peritia/issues/112
  - https://github.com/ricardowendell/peritia/issues/109
  - https://github.com/ricardowendell/peritia/issues/65
  - docs/evals/check-catalog.md
  - docs/evals/release-archive.md
  - docs/evals/activation-concurrency.md
  - docs/analysis/quality/quality-attribute-baselines.md
  - package.json
  - SECURITY.md
depends_on:
  - SPEC-0184-portable-release-archive-and-consumer-smoke
blocks: []
files:
  - docs/analysis/quality/quality-attribute-baselines.md
  - docs/evals/quality-baselines.md
  - docs/evals/quality-baselines.json
  - scripts/lib/quality-baselines.test.mjs
  - docs/specs/active/SPEC-0185-quality-attribute-baselines.md
tests:
  - node --test scripts/lib/quality-baselines.test.mjs
  - node --test scripts/lib/*.test.mjs
  - node scripts/check-catalog.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-evidence.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0185-quality-attribute-baselines.md
---

# SPEC-0185: Model-free quality-attribute baseline protocol and measured baselines

> **V2.25.0 #116 P1 first bounded slice; depends SPEC-0184 archive/consumer
> surface.** Defines one common model-free quality-attribute baseline protocol
> over existing commands and records reproducible raw-sample/p50/p95 baselines
> for CLI/archive/activation/compatibility/resource/developer-feedback/
> reliability scenarios, with platform/subject/fixture/tool/hardware metadata and
> honest single-host limits. Proposes advisory budgets only; no new runner/
> dashboard/global metric/framework, no CI gate/policy ratchet, no paid/model/
> behavioral claim or product-behavior change.

## Purpose

#116 requires measurable quality-attribute scenarios instead of declaring
production readiness from test counts. V2.24.0 delivered activation
recovery/concurrency and V2.25.0 SPEC-0184 delivers the portable archive and
clean-consumer surface; this slice establishes the common baseline protocol,
freezes the measured baseline, and records raw samples/quantiles/limits so later
#110/#112/#71/#65 work can compare regressions before imposing any budget. It
must not build a second runner or enforce arbitrary thresholds without human
approval.

## User Outcome

A maintainer or reviewer can reproduce the baseline from documented Node
24/Linux-or-macOS commands using existing CLI/scripts/tests and inspect exact
environment/tool/fixture/commands/repetitions/raw samples/p50/p95 outcomes in
`docs/evals/quality-baselines.md` and machine-readable
`docs/evals/quality-baselines.json`. The protocol clearly separates observed
facts from advisory budget proposals (owner/scope/required human approval/not
CI-enforced), states what is supported/tested vs unverified (platforms, hosts,
Windows decision, single-host samples, no production-certification or
behavioral-superiority claim), and a deterministic model-free test validates
evidence shape/quantile math/advisory labels. No product code, CI/policy,
dependencies, runner/framework or paid/model/network draw changes; only the 5
declared files change.

## Scope

- **F0 — common model-free baseline protocol
  (`docs/analysis/quality/quality-attribute-baselines.md`).**
  - Define one protocol over existing commands/CLI/scripts/tests (no new
    runner/framework/dashboard/global metric/store): frozen subject (git
    commit/tree or archive checksum/version/package `agent-skills@1.0.0`),
    tool versions (Node 24 patch, tsc/npm/dependency-cruiser as used, optional
    Python only if relevant), OS/platform/architecture/hardware/CPU/memory
    facts actually observed, fixture identity/digest/creation/cleanup,
    warm/cold definition, exact argv/env/isolated-HOME/temp root, repetitions/
    sample counts, timing source/method (e.g. monotonic clock wrapper or existing
    commands, stated honestly), independent oracle/correctness assertion per
    scenario, raw-sample retention/summary rules (median/p50/p95/range/sample
    count), failure/outlier reporting (never drop failures silently), and
    unsupported/unmeasured markers.
  - Define scenario matrix and measurement boundaries tied to owning issues:
    1. Cold CLI start/help/list/doctor/profile resolution on small/medium
       representative fixtures: wall time, memory peak if actually measured
       (otherwise explicit unmeasured), exit/output bytes; checkout vs extracted
       archive, same Node/platform; no model.
    2. Archive/package: archive size/entry count, extract time, cold/warm CLI
       from extracted archive, clean-consumer smoke duration (#71/#110),
       install/upgrade/rollback temp flow, no dev deps.
    3. Activation safety: plan/apply/rollback/doctor correctness/latency/state
       bytes, repeat no-op, failure/recovery (`recovery-required`/verified),
       concurrent invocation/lock-busy/stale refusal on synthetic temp projects/
       clean HOME (#109/#116), source checkout relocated/removed case if
       applicable, correctness first.
    4. Verification/collector: existing full vs affected revalidation/tracked-
       input evidence where the current CLI supports it (#52 coordination;
       unmeasured if no direct command, state honestly), bytes/files hashed/
       checks executed/reused if observable, no unsafe speed optimization.
    5. Public compatibility: supported Node 24 baseline/patch observed,
       Linux/macOS current tested platform, Windows explicit documented
       decision/unsupported unless tested; host versions only if actually
       tested; previous artifact/profile/receipt/schema/CLI JSON/exit/golden
       wrapper compatibility using frozen fixtures; clean archive install/
       upgrade/rollback (#71); version incompatibility refusal; no silent
       rehash.
    6. Resource limits: malformed/large JSON/Markdown, subprocess timeout/output
       cap, large path tree, missing dependency/permission errors; observed
       diagnostics/exit/time/depth/size bounds; no DoS claim without measured
       bounds.
    7. Developer feedback: check:fast/full/typecheck/catalog/tests/docs checks,
       test discovery/count/time, cold pinned npm install (measured if run),
       package/archive size; no blanket arbitrary threshold/ratchet.
    8. Reliability: supported scenarios have observed correct success/fail/
       refusal/recovery, no false green, current evidence/subject, exact exit/
       diagnostic contract; separate correctness pass/fail from timing.
  - Budgets/thresholds policy: any proposed budget/target must be explicit
    advisory-only with owner, scope, rationale, measurement prerequisite and
    required human approval; not enforced in CI/config/package scripts; do not
    impose blanket 90% coverage or arbitrary latency percentages without
    baseline/measured justification; explicitly mark existing repo policies
    unchanged.

- **F1 — measured baselines, raw samples and machine-readable evidence
  (`docs/evals/quality-baselines.md`, `docs/evals/quality-baselines.json`).**
  - Execute the protocol on the merged V2.25.0 subject (including SPEC-0184
    release archive/consumer smoke) on the actual host/environment, using
    model-free existing commands and synthetic/temp fixtures with isolated
    HOME/project/temp paths (no real user projects, no global mutation, no
    paid/model/network behavioral evaluation; pinned `npm ci` only if needed
    for existing commands and recorded honestly).
  - Record in JSON structured frozen metadata (subject/commit/archive checksum/
    version, protocol schema version, package/tool versions, platform/OS/arch/
    CPU/memory facts, fixture digests/descriptions, warm/cold definitions,
    measured vs unmeasured flags, scenario keys, exact commands/argv/env shape,
    repetitions/sample counts, raw numeric samples, summaries p50/p95/min/max/
    mean as applicable, correctness/oracle results, advisory budgets array with
    approval status/owner/scope/notEnforced, limitations/notes) and in Markdown
    human-readable methods, exact commands/results tables, quantiles/raw range,
    correctness outcomes, observed vs unmeasured/unsupported items, single-host/
    sample-size/noise/platform/gzip-environment/fixture-scope limits, and
    honest non-readiness statement (no production certification, no external
    outcome claim, no claim of benchmark universality or no-DoS guarantee).
  - Cover all scenarios 1–8 applicable to current subject: include at least
    CLI start/help/list/doctor/profile small fixture, archive size/extract/CLI/
    smoke, activation plan/apply/rollback/doctor/no-op/recovery/concurrent
    lock scenarios with correctness and latency/state bytes, compatibility
    checks (current vs prior wrapper/JSON/exit/profile/receipt/schema fixtures,
    archive upgrade/rollback/format refusal, Node/platform support decision),
    malformed/large input/resource diagnostics, developer feedback check/tests/
    install/archive size, and reliability pass/fail/refusal/recovery matrix. If
    a scenario cannot be measured model-free with current interfaces, record it
    explicitly unmeasured with reason/next owner—never fabricate numbers or
    silently omit.

- **F2 — deterministic evidence validation and advisory-budget discipline
  (`scripts/lib/quality-baselines.test.mjs`, `README`/docs links only via
  evidence).**
  - `scripts/lib/quality-baselines.test.mjs` is a model-free Node builtin test
    (no network/model/deps/extraction side effects) that reads
    `docs/evals/quality-baselines.json` and protocol/report (relative to repo
    root resolved from test file) and asserts: valid JSON/schema version;
    frozen subject metadata (commit/archive/version/tools/platform/hardware/
    fixture/warm-cold definitions/commands) present and non-placeholder;
    required scenario keys present with explicit measured/unmeasured status and
    exact command/repetitions/sample counts; each measured numeric scenario
    has non-empty numeric raw samples and summaries p50/p95 consistent with
    documented quantile definition/range (recomputed by test, tolerance
    explicit); correctness/oracle fields recorded; every advisory budget has
    approvalStatus not-approved/human approval required, owner/scope,
    notEnforced true; no CI/policy enforcement markers or fabricated
    production-certification/paid/model claims; report references same
    commit/scenario counts as JSON; honest limitations/unsupported markers
    non-empty. Test fails if JSON/report drifts/missing/contradictory.
  - No CI gate/policy/ratchet introduced: advisory budgets stay documentation/
    evidence only; test validates evidence consistency, not timing thresholds.

- **F3 — truthful limits and coordination (included in the three docs; no
  product/CI changes).**
  - Document what was verified vs unverified/limited: single host/OS/arch/Node
    build and sample counts, timing noise/outliers, memory unmeasured if
    unavailable via portable Node without extra tools, archive compressed-byte
    variation across Node/zlib/platform (measure on actual host), no Windows
    support claim, no multi-host/CI runner comparison unless actually observed,
    no production certification/regression prevention/ratchet yet, no external
    outcome/behavioral superiority claims (#102), #110 CI integration/#112
    readiness matrix consume these baselines later; keep existing policies/
    configs/flows unchanged.

## Non-Goals

- No new benchmark/verification/check runner, framework, dashboard, database,
  service, global metric store, package script, CI job or workflow; no new
  dependency/devDependency/lockfile change; no Docker/container/VM/profiling
  tool adoption; no paid/model/network behavioral eval or external provider.
- No CI enforcement of budgets/thresholds/coverage ratchets/policy change, no
  changes to `docs/pipeline.md`/workflows/package scripts/eval harness, no
  production-readiness certification or claim from this baseline alone, no
  false precision/noise hiding/outlier deletion/synthetic benchmark numbers.
- No product code behavior/CLI/contract/schema/skill changes, no archive format
  change beyond documenting SPEC-0184 subject measurements, no tag/release
  publication/auto-publish, no global/user project mutation or real data, no
  #112 full architecture assessment/refactor, #110 job redesign, #71 expansion
  or activation decomposition; only the 5 declared files change.

## Acceptance Criteria

1. `docs/analysis/quality/quality-attribute-baselines.md` defines one
   reproducible model-free protocol over existing commands: frozen subject/
   tool/platform/hardware/fixture/commands/warm-cold/repetitions/independent
   correctness oracle/quantile rules, scenario matrix covering CLI/archive/
   activation/compatibility/resources/developer-feedback/reliability, advisory-
   only budget policy requiring human approval/not CI-enforced, and honest
   limits/coordination with #109/#110/#112/#71/#65/#102.
2. `docs/evals/quality-baselines.md` and `.json` record actual measured
   baselines from merged V2.25.0 subject with raw samples/p50/p95/summaries,
   exact commands/env/results, fixture digests, archive/checkout cold/hot CLI
   times/sizes/smoke duration, activation correctness/latency/state bytes/no-op/
   recovery/concurrent invocation, compatibility matrix and archive upgrade/
   rollback/version refusal, malformed/large-input/resource outcomes, developer
   feedback timings/install/package size, reliability success/fail/refusal/
   recovery no-false-green matrix; measured vs unmeasured/unsupported items and
   single-host/sample/noise limits are explicit and no number is fabricated.
3. `scripts/lib/quality-baselines.test.mjs` is model-free Node builtin-only and
   deterministically validates JSON/report shape, frozen metadata, scenario
   presence/measured status/commands/samples, p50/p95 math against documented
   quantile rule, correctness fields, nonempty honest limits, matching
   commit/counts and advisory-budget ownership/approval/notEnforced flags; it
   fails on tampered/placeholder/inconsistent/advisory-enforced fixtures and
   passes on current evidence without network/model/extraction side effects.
4. Budgets are proposed only as advisory, require human owner approval and are
   not wired into CI/config/package/scripts/policy; no new runner/deps/lockfile/
   product/CLI/contract/schema/skill/workflow/policy changes; no paid/model/
   network behavioral claims or production-certification/readiness/Do-S-free
   overclaim.
5. Only the 5 declared files change; `node --test
   scripts/lib/quality-baselines.test.mjs`, full lib tests, `node scripts/
   check-catalog.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`,
   `node scripts/check-evidence.mjs` and `node scripts/spec-check.mjs --spec
   docs/specs/active/SPEC-0185-quality-attribute-baselines.md` pass.

## Open Questions

None.

## Prompt Notes

- Requirements: The implementation MUST define one common model-free
  quality-attribute baseline protocol in
  `docs/analysis/quality/quality-attribute-baselines.md` over existing
  commands/CLI/scripts/tests (no new runner/framework/dashboard/global metric)
  freezing subject/tool/platform/hardware/fixture/commands/warm-cold/
  repetitions/independent correctness oracle/quantile rules, covering CLI/
  archive/activation/compatibility/resources/developer-feedback/reliability
  scenarios, with advisory-only budgets requiring owner/human approval and
  explicitly not CI-enforced, and honest limits/coordination with #109/#110/
  #112/#71/#65/#102. It MUST execute the protocol on the merged V2.25.0 subject
  (including SPEC-0184 archive/consumer surface) using model-free existing
  commands/synthetic temp fixtures/isolated HOME/projects and record actual
  raw samples + p50/p95/summaries + exact commands/env/results + frozen metadata
  + fixture digests + correctness/oracle outcomes + measured-vs-unmeasured/
  unsupported items + limits in `docs/evals/quality-baselines.md` and
  machine-readable `docs/evals/quality-baselines.json`, covering ALL listed
  scenarios: cold CLI start/help/list/doctor/profile small-medium fixtures
  checkout vs extracted archive; archive package size/extract/startup/smoke
  duration/upgrade-rollback; activation plan/apply/rollback/doctor correctness/
  latency/state bytes/no-op/failure-recovery/concurrent lock invocation; public
  compatibility (Node 24/Linux-macOS tested/Windows decision/previous wrappers/
  JSON/exits/profile/receipt/schema fixtures/archive version refusal/upgrade
  rollback/no silent rehash); malformed/large input/resource diagnostics without
  unmeasured DoS claim; developer feedback check/tests/typecheck/catalog/docs/
  install/package size; reliability correct success/fail/refusal/recovery/no
  false green/exact exits. It MUST add `scripts/lib/quality-baselines.test.mjs`
  (model-free Node builtin-only, no network/model/extraction effects) validating
  JSON/report schema/frozen metadata/scenario keys/measured flags/commands/
  sample counts/nonempty raw samples+p50/p95 recomputed against documented
  quantile rule/correctness fields/nonempty honest limits/matching subject+counts/
  advisory budgets approvalStatus+owner+scope+notEnforced and rejecting
  placeholder/tampered/inconsistent/advisory-enforced evidence; timing thresholds
  MUST NOT be enforced by tests/CI. It MUST NOT add a new benchmark/verification
  runner/framework/dashboard/store/package script/CI job/workflow, new
  dependency/devDependency/lockfile/policy change, paid/model/network
  behavioral draws or claims, production-readiness certification/external
  outcome/behavioral superiority/no-DoS overclaims, product/CLI/contract/schema/
  skill/archive format changes, global/user-project mutation/real data,
  #112/#110/#71 expansion or activation decomposition. It SHOULD reuse existing
  commands/temp fixtures/evidence conventions, keep raw-sample reproduction and
  cleanup honest (report failures/outliers/noise/single-host limits), and avoid
  fabricated/synthetic numbers or silently omitted scenarios (record unmeasured
  with reason/owner).
- Entities: baseline protocol, frozen subject (commit/tree/archive checksum/
  version/package), tool versions (Node 24/tsc/npm/dependency-cruiser),
  platform/OS/arch/CPU/memory/hardware, fixture identity/digest/cleanup,
  warm/cold definition, exact argv/env/isolated HOME/temp root, repetition/
  sample count, monotonic timing method, independent oracle/correctness result,
  raw samples, p50/p95/min/max/mean quantile rule, failures/outliers,
  measured/unmeasured/unsupported status, scenario keys (CLI startup/
  archive-package/activation/concurrency/recovery/compatibility/resources/
  developer-feedback/reliability), advisory budget (owner/scope/rationale/
  approvalStatus/notEnforced), single-host/sample/noise/platform/gzip/interval
  limits, honest non-readiness statement, JSON schema version, Markdown report
  table/commands, no runner/dashboard/deps/policy/CI/payed/model/network/claim.
- Approach: Inspect existing CLI/archive/activation commands and SPEC-0184
  results; define protocol/scenario matrix and deterministic JSON shape; run
  actual model-free measurements on merged V2.25.0 subject with temp fixtures/
  isolated HOME/cleanup, recording raw samples/correctness; write JSON+report
  with honest limits/advisory budgets; write validation test first/red for
  schema/quantile/advisory invariants and see pass on evidence; update spec
  Results/status implemented; run listed gates/spec-check and commit locally.
- Structure: `docs/analysis/quality/quality-attribute-baselines.md`,
  `docs/evals/quality-baselines.md`, `docs/evals/quality-baselines.json`,
  `scripts/lib/quality-baselines.test.mjs`, this spec. No changes to product
  code/CLI/contracts/schema/skills/eval harness/workflows/package scripts/
  dependencies/lockfile/docs/pipeline/policy/frozen artifacts or other specs'
  declared files.
- Operations: Step 1 read SPEC-0184 archive/smoke commands and current CLI/
  activation docs; define protocol/scenarios/frozen metadata/quantile rule/
  JSON schema. Step 2 run model-free baseline measurements on actual merged
  subject (archive + checkout, temp fixtures, isolated HOME/projects, concurrent
  subprocess where relevant, compatibility fixtures/resources/developer/
  reliability), capturing raw samples and correctness/exit results; record
  unmeasured/unsupported honestly. Step 3 write JSON/report/protocol with
  exact commands/limits and advisory-only budgets. Step 4 write deterministic
  `scripts/lib/quality-baselines.test.mjs` (red for placeholder/tamper/quantile/
  advisory violations first, green on final evidence), update spec Results/
  status implemented, run listed gates/spec-check `--base HEAD~1`, confirm
  only 5 declared files changed, commit locally Conventional Commit, no push.
- Norms: Model-free deterministic evidence, honest single-host/sample/noise/
  platform limits, no fabricated metrics/outlier hiding/false precision,
  measurement correctness > performance, existing architecture/evidence
  conventions, pure validation test, Conventional Commit locally, no push.
- Safeguards: Never mutate global/personal/user/real projects or credentials;
  temp fixtures isolated/cleaned; no network/model/paid/behavioral draws unless
  explicitly existing model-free local commands (none needed), no new deps/
  runner/dashboard/CI/policy/package/script changes or timing-threshold
  enforcement; never claim production readiness/certification/universal
  performance/no-DoS/external outcome from baselines; preserve existing
  policies and only 5 declared files.
- Tests: JSON parse/schema/frozen metadata non-placeholder; required scenario
  keys/measured-unmeasured status/commands/argv/env/repetitions/sample counts;
  raw numeric samples/summaries p50/p95 recomputation consistent/range;
  correctness/oracle fields; report-JSON subject/scenario/count agreement;
  advisory budgets not-enforced/approval required/owner/scope; tampered/
  placeholder/inconsistent/advisory-enforced negative fixtures fail; protocol/
  report nonempty honest limits/unsupported markers; no timing threshold
  assertions; full lib tests, catalog, tsc, boundaries, check-evidence,
  spec-check.

## Results

Implemented the bounded V2.25.0 model-free quality-attribute baseline slice
with exactly the 5 declared files changed and no product/CLI/contract/schema/
skill/package-script/CI/policy/dependency/lockfile change, no new runner or
dashboard/store, no tag/push and no paid/model/network/behavioral draw.

### Files changed

- `docs/analysis/quality/quality-attribute-baselines.md` — one common
  model-free protocol over existing commands/scripts/tests: frozen subject
  commit `846ddb3a305ad586c1491034f1df650654c0201e` / tree
  `30d209fe82187a8699e8ffe10e8a3cfdea7744ce` / package `agent-skills@1.0.0` /
  explicit archive `peritia-v1.0.0.tar.gz` (555460 bytes, SHA-256
  `cfb58e26936dfc8c8f257baf73c51a0b2851aaae424aee615d14efdd84850518`, 217
  manifest entries / 218 tar entries), observed tool/platform/hardware facts,
  fixture identity/digest/cleanup, warm/cold definitions, monotonic timing
  method, exact argv/env/isolated HOME/TMPDIR, repetitions/sample counts,
  linear-interpolation-R7 quantile rule (tolerance 0.001), independent
  correctness oracles, outlier/failure retention, 8-area scenario matrix,
  advisory-only budgets requiring owner/human approval and not CI-enforced,
  honest limits and coordination with #109/#110/#112/#71/#65/#102.
- `docs/evals/quality-baselines.md` — human-readable report with frozen
  metadata, fixture digests, measured-vs-unmeasured map, per-scenario exact
  commands/env, raw samples, p50/p95/min/max/mean, correctness outcomes, notes,
  unmeasured/unsupported gaps, advisory budgets, honest limits, non-readiness
  statements and coordination.
- `docs/evals/quality-baselines.json` — machine-readable schemaVersion 1.0.0
  evidence: subject/tools/platformHardware/fixtures/protocol/scenarios
  (65 total: 60 measured, 4 unmeasured, 1 unsupported), measuredVsUnmeasured
  map, 5 advisory budgets (pending-human / not-approved, notEnforced true),
  limitations, nonReadinessStatement and coordination.
- `scripts/lib/quality-baselines.test.mjs` — model-free Node builtins-only
  deterministic validator (reads the three evidence files, no network/model/
  extraction/spawn side effects): validates schema/frozen metadata/required
  scenario IDs/commands/sample counts/nonempty raw samples/p50-p95-min-max-mean
  recomputation against linear-interpolation-R7 within 0.001/correctness fields/
  nonempty honest limits/matching subject and counts between JSON and report/
  advisory owner+scope+approval+notEnforced/no enforcement markers; per-scenario
  report summary-table and detail-block cross-check against JSON (area/status/
  temperature/repetitions/raw samples/p50-p95-min-max-mean/units/oracle/
  observed/notes) plus facts-vs-narrative count and facts-vs-observed numeric
  consistency (e.g. `facts.testFiles` vs "39 test files"); negative in-memory
  fixtures reject tampered/placeholder/inconsistent/advisory-enforced
  evidence and report/JSON numeric drift (raw samples, summary, status,
  repetitions, table fields, note counts); never enforces timing thresholds
  (proved by the consistency-only mutation test).
- `docs/specs/active/SPEC-0185-quality-attribute-baselines.md` — status
  implemented and this Results record.

### Measured baseline execution (model-free, single host)

Executed the protocol on the frozen subject worktree at base commit
`846ddb3...` with existing commands and synthetic temp fixtures under a
portable temp root (`os.tmpdir()/peritia-quality-baselines-XXXXXX`) with
per-repetition isolated HOME/XDG/TMPDIR/project copies; all temp workspaces
were removed and no real user/global state was mutated.

- Environment: macOS arm64 (`darwin 27.2.1`, kernel `Darwin 27.2.0`), Apple
  M4 Max 14 logical/14 physical CPUs, 38654705664 bytes memory, Node
  `v24.22.3`, npm/npx `11.19.1`, TypeScript `7.0.2`, dependency-cruiser
  `18.9.1`; Python not used.
- Scenario counts: **65 total — 60 measured, 4 unmeasured, 1 unsupported**.
- CLI startup: cold 7 repetitions / warm 5 over small-project (1 file) and
  medium-project (201 files) fixtures, checkout vs extracted archive,
  `--version`/`--help`/`capability list`/`doctor`/`activation plan`; e.g.
  version p50 ~25–27 ms, help p50 ~25–28 ms, list/doctor/plan p50 ~117–146 ms;
  correctness oracles pass; memory peak explicitly unmeasured
  (`cli-memory-peak`).
- Archive/package: deterministic rebuild 5/5 identical, archive 555460 bytes,
  manifest entries 217 / tar entries 218; build p50 ~149 ms, verified extract
  p50 ~87 ms, verify p50 ~46 ms, clean-consumer smoke p50 ~6295 ms (5/5, 15
  checks including upgrade:switch-to-newer-and-rollback and
  format:unsupported-version-refusal, isolated HOME unchanged, workspace
  cleaned); smoke build p50 values use the untagged smoke archive as noted.
- Activation: plan p50 ~133 ms, apply p50 ~195 ms, rollback p50 ~186 ms,
  doctor p50 ~160 ms (7 reps each), state bytes 8100 bytes
  (backup+journal+receipt, deterministic), repeat no-op p50 ~145 ms, real
  SIGKILL interrupted-journal apply refusal `recovery-required` p50 ~166 ms and
  verified rollback recovery p50 ~157 ms, real subprocess holder lock-busy
  apply/rollback refusals p50 ~106 ms with zero project tree changes and lock
  released; all correctness/refusal/recovery oracles pass.
- Compatibility: Node 24/macOS observed; wrapper/direct parity (activation
  plan, capability list, implementation receipt) pass; frozen
  implementation-receipt valid/stale fixtures exit 0/1 with schema 1.0.0 and
  stale-spec; frozen spec-contract ready-feature exit 0 (SPEC-9001) and
  no-frontmatter exit 2; frozen implementation-contract valid exit 0; legacy
  v1 profile + v1 applied receipt/backup without journal rollback exits 0;
  archive formatVersion 999 refusal exit 1 with unsupported-format-version and
  no silent rehash; Linux explicitly unmeasured, Windows explicitly
  unsupported.
- Resources: malformed profile/2 MiB large profile/permission EACCES all exit
  2 with diagnostic and zero writes (p50 ~145–151 ms); large 100-skill tree
  lint exit 0 (p50 ~95 ms) with non-fatal git probe stderr recorded;
  subprocess timeout/output-cap unmeasured (no public CLI configuration) and no
  denial-of-service claim.
- Developer feedback: catalog p50 ~29 ms, lint p50 ~161 ms, typecheck p50
  ~250 ms, boundaries p50 ~484 ms, full lib tests 3 reps p50 ~51.2 s (528
  tests over 39 top-level `scripts/lib/*.test.mjs` files at subject base; 40
  files / 533 tests after adding this slice's validation test; repetition note
  ~51 s each), cold offline `npm ci` 5 reps p50 ~628 ms (51
  packages, no network, lockfile unchanged), archive size 555460 bytes;
  `verification-collector-check-evidence` p50 ~69 ms (6 documents, 0 errors,
  0 warnings); affected/incremental revalidation explicitly unmeasured.
- Reliability: full apply→no-op→drift-refusal→repaired-rollback→no-op flow p50
  ~829 ms (5/5, other targets untouched on refusal, no false green); exact-exit
  matrix p50 ~705 ms (unknown command 2, missing profile doctor 2, wrong
  digest apply 1, missing required apply 1, valid receipt 0, stale receipt 1,
  spec-check help 0).
- Advisory budgets: 5 proposals with owners/scopes/rationales/prerequisites,
  `approvalStatus` pending-human (4) or not-approved (1), `notEnforced: true`;
  not wired into CI/config/package/scripts/policy and not timing-enforced by
  tests. All raw samples, exact commands/env, fixture digests and correctness
  facts are in `docs/evals/quality-baselines.json`/`.md`.

### Validation test red/green history (honest)

- Red first: before evidence files existed, `node --test
  scripts/lib/quality-baselines.test.mjs` failed 4/4 (3 missing-evidence
  `ENOENT`, plus the quantile unit assertion comparing `3.8499999999999996`
  with strict equality `3.85`; the assertion was corrected to an explicit
  floating tolerance).
- Green after evidence: `node --test scripts/lib/quality-baselines.test.mjs`
  passed `tests 4`, `pass 4`, `fail 0` (negative in-memory fixtures reject
  tampered metadata/summary/samples/scenario/command/advisory/limits/report/
  claims/placeholders/enforcement markers; consistency-only mutation test
  proves timing thresholds are not enforced).
- Post-review correction (commit after `ceaaa69`): reviewer HIGH finding fixed
  `dev-lib-tests` oracle/notes from "528 tests over 42 files" to the observed
  39 top-level `scripts/lib/*.test.mjs` files at base `846ddb3`
  (`facts.testFiles: 39`/`correctness.observed.testFiles: 39` remain the single
  source of truth; verified 39 at base, 40 after adding this slice's test), and
  corrected the stale "~55s each" repetition note to the measured ~51s; swept
  JSON/Markdown and found no other count/file/note mismatch. Reviewer LOW
  finding fixed in the validator/test: per-scenario Markdown summary-table and
  detail blocks (status/temperature/repetitions/raw samples/summary p50/p95/
  min/max/mean/units/oracle/observed/notes) are cross-checked against JSON, and
  `facts.testFiles`/`facts.tests` are checked against narrative oracle/notes
  counts and numeric observed facts; a negative drift regression test asserts
  raw-sample/summary/status/table/note-count mismatch fails. The consistent
  mutation test still proves no timing threshold is enforced. Quality suite is
  now 5 tests; full lib tests are 533.

### Gates run (exact observed results, post-review correction)

| Command | Result |
| --- | --- |
| `node --test scripts/lib/quality-baselines.test.mjs` | exit 0 — `tests 5`, `pass 5`, `fail 0`, `duration_ms 199.207166` |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 533`, `pass 533`, `fail 0`, `duration_ms 51137.028042` (includes new 5-test quality-baselines suite) |
| `node scripts/check-catalog.mjs` | exit 0 — `ok check catalog — 14 checks, 4 profiles, 7 intentional differences; 0 errors, 0 warnings` |
| `npx tsc --noEmit` | exit 0 — `TypeScript: No errors found` |
| `npm run --silent boundaries` | exit 0 — `✔ no dependency violations found (127 modules, 380 dependencies cruised)` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store /Users/wendell/.local/share/opencode/evals/runs` |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0185-quality-attribute-baselines.md --base 846ddb3` and `--base HEAD~1` | see final verification below |

### Honest limits / non-readiness

Single-host macOS arm64 / Node v24.22.3 small-sample (3–7 reps) observations
only; no Linux runtime run, Windows explicitly unsupported, no memory peak, no
gzip cross-platform byte identity, no multi-host/noise/confidence-interval
claim, no denial-of-service guarantee or adversarial proof, no production
certification/readiness, no behavioral-superiority or external-outcome claim,
and no CI/policy/coverage ratchet. Advisory budgets are not CI-enforced and
require human owner approval before any future use.

### Final verification

- `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0185-quality-attribute-baselines.md --base 846ddb3` — exit 0, `ok <worktree>/docs/specs/active/SPEC-0185-quality-attribute-baselines.md — contract holds` (0 errors, 0 warnings).
- `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0185-quality-attribute-baselines.md --base HEAD~1` — exit 0, `ok <worktree>/docs/specs/active/SPEC-0185-quality-attribute-baselines.md — contract holds` (0 errors, 0 warnings).
- `git diff --name-only 846ddb3` — exactly the 5 declared files above; no undeclared file touched; no push/tag/policy/CI/dependency/lockfile/product change.
- `node --test scripts/lib/quality-baselines.test.mjs` rerun after the spec Results update — exit 0, `tests 5`, `pass 5`, `fail 0`.

