---
id: SPEC-0185
title: Model-free quality-attribute baseline protocol and measured baselines
status: ready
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

Implementation evidence will be recorded here after the bounded V2.25.0
implementation and review.
