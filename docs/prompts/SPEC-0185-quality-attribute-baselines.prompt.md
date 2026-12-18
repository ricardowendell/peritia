---
spec: SPEC-0185
spec_sha: f030243771088dfdcf4bd923cb0624257ba2d3d56144068cf2de1d5acb57096d
contract_sha: 0cae4c7466c59bdc778436679c5131d05e1c9378615167616589d6161f33ee12
---

# Implementation Prompt: SPEC-0185 Model-free quality-attribute baseline protocol and measured baselines

## Source Spec

- docs/specs/active/SPEC-0185-quality-attribute-baselines.md

## Requirements

- [required] [OB-1] MUST define one common model-free quality-attribute baseline protocol in `docs/analysis/quality/quality-attribute-baselines.md` over existing commands/CLI/scripts/tests (no new runner/framework/dashboard/global metric) freezing subject/tool/platform/hardware/fixture/commands/warm-cold/repetitions/independent correctness oracle/quantile rules, covering CLI/archive/activation/compatibility/resources/developer-feedback/reliability scenarios, with advisory-only budgets requiring owner/human approval and explicitly not CI-enforced, and honest limits/coordination with #109/#110/#112/#71/#65/#102 (source: SPEC-0185 OB-1).
- [required] [OB-2] MUST execute the protocol on the merged V2.25.0 subject (including SPEC-0184 archive/consumer surface) using model-free existing commands/synthetic temp fixtures/isolated HOME/projects and record actual raw samples + p50/p95/summaries + exact commands/env/results + frozen metadata + fixture digests + correctness/oracle outcomes + measured-vs-unmeasured/unsupported items + limits in `docs/evals/quality-baselines.md` and machine-readable `docs/evals/quality-baselines.json`, covering ALL listed scenarios: cold CLI start/help/list/doctor/profile small-medium fixtures checkout vs extracted archive; archive package size/extract/startup/smoke duration/upgrade-rollback; activation plan/apply/rollback/doctor correctness/latency/state bytes/no-op/failure-recovery/concurrent lock invocation; public compatibility (Node 24/Linux-macOS tested/Windows decision/previous wrappers/JSON/exits/profile/receipt/schema fixtures/archive version refusal/upgrade rollback/no silent rehash); malformed/large input/resource diagnostics without unmeasured DoS claim; developer feedback check/tests/typecheck/catalog/docs/install/package size; reliability correct success/fail/refusal/recovery/no false green/exact exits (source: SPEC-0185 OB-2).
- [required] [OB-3] MUST add `scripts/lib/quality-baselines.test.mjs` (model-free Node builtin-only, no network/model/extraction effects) validating JSON/report schema/frozen metadata/scenario keys/measured flags/commands/sample counts/nonempty raw samples+p50/p95 recomputed against documented quantile rule/correctness fields/nonempty honest limits/matching subject+counts/advisory budgets approvalStatus+owner+scope+notEnforced and rejecting placeholder/tampered/inconsistent/advisory-enforced evidence (source: SPEC-0185 OB-3).
- [required] [OB-4] MUST NOT allow timing thresholds to be enforced by tests/CI (source: SPEC-0185 OB-4).
- [required] [OB-5] MUST NOT add a new benchmark/verification runner/framework/dashboard/store/package script/CI job/workflow, new dependency/devDependency/lockfile/policy change, paid/model/network behavioral draws or claims, production-readiness certification/external outcome/behavioral superiority/no-DoS overclaims, product/CLI/contract/schema/skill/archive format changes, global/user-project mutation/real data, #112/#110/#71 expansion or activation decomposition (source: SPEC-0185 OB-5).
- [suggested] [OB-6] SHOULD reuse existing commands/temp fixtures/evidence conventions, keep raw-sample reproduction and cleanup honest (report failures/outliers/noise/single-host limits), and avoid fabricated/synthetic numbers or silently omitted scenarios (record unmeasured with reason/owner) (source: SPEC-0185 OB-6).
- [required] Cover common baseline protocol, measured baselines/raw samples/machine-readable evidence, deterministic validation test and advisory-budget discipline/honest limits (source: SPEC-0185 Scope F0–F3).

## Entities

- [required] baseline protocol, frozen subject (commit/tree/archive checksum/version/package), tool versions (Node 24/tsc/npm/dependency-cruiser), platform/OS/arch/CPU/memory/hardware, fixture identity/digest/cleanup, warm/cold definition, exact argv/env/isolated HOME/temp root, repetition/sample count, monotonic timing method, independent oracle/correctness result, raw samples, p50/p95/min/max/mean quantile rule, failures/outliers, measured/unmeasured/unsupported status, scenario keys (CLI startup/archive-package/activation/concurrency/recovery/compatibility/resources/developer-feedback/reliability), advisory budget (owner/scope/rationale/approvalStatus/notEnforced), single-host/sample/noise/platform/gzip/interval limits, honest non-readiness statement, JSON schema version, Markdown report table/commands, no runner/dashboard/deps/policy/CI/paid/model/network/claim (source: SPEC-0185 Prompt Notes Entities).

## Approach

- [required] Inspect existing CLI/archive/activation commands and SPEC-0184 results; define protocol/scenario matrix and deterministic JSON shape; run actual model-free measurements on merged V2.25.0 subject with temp fixtures/isolated HOME/cleanup, recording raw samples/correctness; write JSON+report with honest limits/advisory budgets; write validation test first/red for schema/quantile/advisory invariants and see pass on evidence; update spec Results/status implemented; run listed gates/spec-check and commit locally (source: SPEC-0185 Prompt Notes Approach).

## Structure

- [write] `docs/analysis/quality/quality-attribute-baselines.md` (source: SPEC-0185 files)
- [write] `docs/evals/quality-baselines.md` (source: SPEC-0185 files)
- [write] `docs/evals/quality-baselines.json` (source: SPEC-0185 files)
- [write] `scripts/lib/quality-baselines.test.mjs` (source: SPEC-0185 files)
- [write] `docs/specs/active/SPEC-0185-quality-attribute-baselines.md` (source: SPEC-0185 files)
- [read] `docs/evals/check-catalog.md` (source: SPEC-0185 source docs)
- [read] `docs/evals/activation-concurrency.md` (source: SPEC-0185 source docs)
- [read] `package.json` (source: SPEC-0185 source docs)
- [read] `SECURITY.md` (source: SPEC-0185 source docs)
- [read] `backlog/tasks/task-211 - quality-model-free-quality-attribute-baseline-protocol-and-measured-baselines.md` (source: SPEC-0185 source docs)

## Operations

- [required] Step 1: read SPEC-0184 archive/smoke commands and current CLI/activation docs; define protocol/scenario matrix/frozen metadata/quantile rule/JSON schema; inspect existing commands available for model-free measurements. (source: SPEC-0185 Scope F0, AC-1)
- [required] Step 2 (measure): run actual model-free baseline measurements on merged subject (archive + checkout, temp fixtures, isolated HOME/projects, concurrent subprocess where relevant, compatibility fixtures/resources/developer feedback/reliability), capturing raw samples and correctness/exit results; record unmeasured/unsupported honestly; never fabricate or silently drop failures/outliers. (source: SPEC-0185 Scope F1, AC-2)
- [required] Step 3 (evidence/docs): write `docs/analysis/quality/quality-attribute-baselines.md`, `docs/evals/quality-baselines.md`, `docs/evals/quality-baselines.json` with exact commands/results/frozen metadata/limits/advisory-only budgets and honest non-readiness statements; keep only declared 5 files. (source: SPEC-0185 Scope F0–F3, AC-1, AC-2, AC-4)
- [required] Step 4 (validation test/gates/commit): write deterministic `scripts/lib/quality-baselines.test.mjs` (red for placeholder/tamper/quantile/advisory violations first, green on final evidence; test never enforces timing thresholds); update this spec Results/status implemented; run `node --test scripts/lib/quality-baselines.test.mjs`, full `node --test scripts/lib/*.test.mjs`, `node scripts/check-catalog.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`, `node scripts/check-evidence.mjs` and `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0185-quality-attribute-baselines.md --base HEAD~1`; confirm only 5 declared files changed; commit locally Conventional Commit, no push. (source: SPEC-0185 Scope F2, AC-3, AC-5)

## Norms

- [required] Model-free deterministic evidence, honest single-host/sample/noise/platform limits, no fabricated metrics/outlier hiding/false precision, measurement correctness > performance, existing architecture/evidence conventions, pure validation test, Conventional Commit locally, no push (source: SPEC-0185 Prompt Notes Norms).

## Safeguards

- [required] Never mutate global/personal/user/real projects or credentials; temp fixtures isolated/cleaned; no network/model/paid/behavioral draws, no new deps/runner/dashboard/CI/policy/package/script changes or timing-threshold enforcement; never claim production readiness/certification/universal performance/no-DoS/external outcome from baselines; preserve existing policies and only 5 declared files (source: SPEC-0185 Non-Goals/Safeguards).

## Verification

- [required] [AC-1] Verify protocol defines reproducible model-free over existing commands with frozen subject/tool/platform/hardware/fixture/commands/warm-cold/repetitions/oracle/quantile rules, scenario matrix covering CLI/archive/activation/compatibility/resources/developer-feedback/reliability, advisory-only budgets requiring human approval/not CI-enforced, honest limits/coordination; inspect protocol/report. (source: SPEC-0185 AC-1)
- [required] [AC-2] Verify Markdown+JSON record actual measured baselines from merged subject with raw samples/p50/p95/summaries, exact commands/env/results, fixture digests, archive/checkout CLI/size/smoke, activation correctness/latency/state bytes/no-op/recovery/concurrent, compatibility matrix/upgrade/rollback/version refusal, malformed/large-input resources, developer feedback timings/install/package size, reliability success/fail/refusal/recovery no false green; measured/unmeasured/unsupported/limits explicit and numbers not fabricated; inspect evidence. (source: SPEC-0185 AC-2)
- [required] [AC-3] Verify `scripts/lib/quality-baselines.test.mjs` is model-free Node builtin-only and deterministic, validates schema/frozen metadata/scenarios/samples/p50-p95 math/correctness/limits/subject-count match/advisory budget flags, fails on tampered/placeholder/inconsistent/advisory-enforced fixtures and passes current evidence without timing-threshold enforcement or network/model/extraction side effects; run `node --test scripts/lib/quality-baselines.test.mjs`. (source: SPEC-0185 AC-3)
- [required] [AC-4] Verify budgets are advisory-only with owner/human approval/notEnforced and not wired into CI/config/package/scripts/policy; no new runner/deps/lockfile/product/CLI/contract/schema/skill/workflow/policy changes or paid/model/network claims/production certification/no-DoS overclaim; inspect diff/docs. (source: SPEC-0185 AC-4)
- [required] [AC-5] Verify only 5 declared files changed and gates green; run `node --test scripts/lib/*.test.mjs`, `node scripts/check-catalog.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`, `node scripts/check-evidence.mjs`, and `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0185-quality-attribute-baselines.md --base HEAD~1`. (source: SPEC-0185 AC-5)

Done when every acceptance criterion passes, every listed gate is green with only the 5 declared files changed, and this spec's Results and status are updated.
