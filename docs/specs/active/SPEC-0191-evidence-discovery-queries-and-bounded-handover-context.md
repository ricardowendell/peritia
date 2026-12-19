---
id: SPEC-0191
title: Read-only evidence discovery, assurance queries and bounded handover context
status: ready
priority: high
milestone: V2.27.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-217
profile: feature
created_at: 2026-12-19
updated_at: 2026-12-19
source_docs:
  - backlog/tasks/task-217 - evidence-read-only-discovery-assurance-queries-bounded-handover-context-and-skill-integration.md
  - https://github.com/ricardowendell/peritia/issues/118
  - https://github.com/ricardowendell/peritia/issues/117
  - https://github.com/ricardowendell/peritia/issues/112
  - https://github.com/ricardowendell/peritia/issues/114
  - https://github.com/ricardowendell/peritia/issues/116
  - docs/specs/active/SPEC-0190-project-local-evidence-store-adapter-and-first-migration.md
  - docs/analysis/evidence/lifecycle-inventory.md
  - docs/decisions/ADR-0010-project-local-evidence-store.md
  - docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
  - docs/security/threat-model.md
  - contracts/evidence/README.md
  - docs/analysis/evidence/enforcement-boundary.md
  - docs/analysis/evidence/relevance-lineage.md
  - docs/analysis/quality/quality-attribute-baselines.md
  - docs/cli.md
  - bin/peritia.mjs
  - scripts/lib/evidence-store-io.mjs
  - scripts/lib/evidence-contract.mjs
  - scripts/lib/review-gate.mjs
  - scripts/lib/implementation-receipt.mjs
  - scripts/lib/cli.test.mjs
  - skills/implement-from-prompt/references/implementation-receipt.md
  - skills/review-code/SKILL.md
  - skills/review-code/references/evidence-packet.md
depends_on:
  - SPEC-0190-project-local-evidence-store-adapter-and-first-migration
blocks: []
files:
  - src/capabilities/evidence/context.ts
  - scripts/lib/evidence-context.mjs
  - scripts/lib/evidence-context.test.mjs
  - scripts/evidence-context.mjs
  - bin/peritia.mjs
  - scripts/lib/cli.test.mjs
  - docs/analysis/evidence/discovery-and-handover.md
  - docs/guides/evidence-lifecycle.md
  - docs/cli.md
  - contracts/evidence/README.md
  - docs/security/threat-model.md
  - skills/implement-from-prompt/references/implementation-receipt.md
  - skills/review-code/SKILL.md
  - skills/review-code/references/evidence-packet.md
  - README.md
  - docs/evals/evidence-context.md
  - docs/specs/active/SPEC-0191-evidence-discovery-queries-and-bounded-handover-context.md
tests:
  - node --test scripts/lib/evidence-context.test.mjs
  - node --test scripts/lib/cli.test.mjs
  - node --test scripts/lib/*.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0191-evidence-discovery-queries-and-bounded-handover-context.md --base HEAD~1
---

# SPEC-0191: Read-only evidence discovery, assurance queries and bounded handover context

> **V2.27.0 #118 EV2 P0; depends SPEC-0190.** Adds strictly read-only,
> deterministic discovery and assurance queries over the project-local
> evidence store through additive `peritia evidence` verbs (`status`, `list`,
> `show`, `explain`, `pending`, `context`), reusing existing validation/
> contextual assessment/ADR-0009 rules without inventing authority, executing
> checks, writing, or turning historical validity into current eligibility.
> Adds pure strict-TS projections/bounded context rendering, skill integration
> with preserved standalone/manual fallback and independent reviewer
> re-observation, negative fixtures, one interrupted/resumed consumer story and
> before/after measurements. No DB/index/network/LLM/verdict/embeddings/
> dependency/mandatory runtime/paid draw.

## Purpose

After SPEC-0190 persists first evidence under the project-local store, a
developer, coding agent or reviewer still needs to discover what is currently
verified, stale, missing, irrelevant, unresolved or pending and resume work
without reading scattered files or prior chat transcripts. Evidence is an
immutable observation; assurance is contextual interpretation, never permanent
status or authorization. This slice builds the read-only projections and
bounded handover context on the same shared public API/CLI for the
implementation and review skills while preserving manual/standalone paths and
independent reviewer verification.

## User Outcome

A developer/agent can run deterministic read-only queries (JSON or compact
Markdown) over a project-local store to list/show evidence records with stable
IDs/filters/lineage, see current-subject/policy/required-check/obligation
coverage with explicit stale/missing/unknown/ineligible/unresolved states, trace
obligation -> binding -> predicate -> observation/execution -> receipt ->
assessment both ways with named ineligibility reasons, and obtain a bounded
task/spec handover context that preserves required unknowns under truncation
without raw logs, sensitive source or arbitrary instructions. Implementation and
review skills can consume the same shared interface where available, degrade to
standalone/manual behavior, and a fresh reviewer still independently re-observes
the subject and verifies/reruns required checks. Negative fixtures prove no
false current verification or enforced allow; one interrupted/resumed story and
measured before/after outputs record honest limits.

## Scope

- **F0 — pure strict-TS projection/context/rendering contract
  (`src/capabilities/evidence/context.ts`).**
  - Effect-free strict TypeScript helpers (no filesystem/process/git/network/
    clock/randomness/model effects): deterministic catalog/status/list/show/
    explain/pending/context projection and rendering from caller-supplied
    normalized inputs; stable IDs/kinds/versions/subject/policy/producer/run/
    spec/check/predicate/lineage references with deterministic ordering and
    deduplication/conflict diagnostics; explicit stale/missing/ineligible/
    unknown/incomplete/unsupported/truncated states; no mutable authoritative
    index; no new evidence/receipt schema duplication; assessment/enforcement
    mapping is explicit data, never permanent status or authorization, and
    historical validity is never mapped to currently eligible without current
    subject/policy/applicability/authority facts.
  - Explain projection trace both directions (obligation -> binding -> predicate
    -> observation/execution -> receipt -> assessment, including why evidence is
    ineligible and reverse traversal) using existing refs; no graph DB or new
    query DSL.
  - Pending obligations projection over existing AC/OB/REASONS-style obligations
    and approved bindings with a first-slice manual confirmed binding input:
    eligible observations, red/missing/stale/unknown/unresolved applicability/
    judgment, scoped exceptions and actionable verification suggestions; absent
    binding -> unresolved; no invented requirement, inferred authorization or
    model verdict.
  - Bounded context projection: task/spec filters, explicit configurable
    byte/character cap (deterministic, no tokenizer/model), stable references,
    current subject/policy, relevant rationale, verified vs pending, recommended
    next steps; preserve required unknowns even under truncation and mark
    truncation/omissions explicitly; never include raw logs, arbitrary
    instructions or sensitive source by default; treat artifact Markdown as
    untrusted data (safe escaping/quotation/no instruction execution).
  - Deterministic text/Markdown/JSON rendering and sorting; explicit limit/
    truncation diagnostics; purity/determinism tests in
    `scripts/lib/evidence-context.test.mjs`.

- **F1 — read-only store composition, CLI verbs and compatibility
  (`scripts/lib/evidence-context.mjs`, `scripts/lib/evidence-context.test.mjs`,
  `scripts/evidence-context.mjs`, `bin/peritia.mjs`,
  `scripts/lib/cli.test.mjs`, `docs/cli.md`).**
  - Compose pure TS projections with the SPEC-0190 read-only store adapter and
    existing validation/contextual assessment modules (`evidence-contract`,
    lineage/enforcement/review-gate/implementation-receipt as applicable) without
    duplicating rules or adding a new schema/runner/generic query DSL. Read-only
    default/stdout structured output/stderr diagnostics; never writes, initializes
    or mutates store/real project; missing store is explicit read-only result;
    never implicitly executes checks or trusts producer identity/structural
    validity; current subject/policy/required predicates/trusted producers/
    exceptions/authority/now must be explicitly supplied or observed read-only by
    existing observation paths, and absent/unknown context stays unknown/ineligible
    (never guessed/inferred).
  - Reuse contextual assessment distinctions: execution status vs predicate
    result vs freshness vs applicability vs integrity vs provenance vs
    authorization; distinguish assessment from enforced gate exits per ADR-0009;
    no derived query status may become an enforced allow/override existing
    enforced review boundary/fresh re-observation.
  - Add additive read-only `peritia evidence` verbs via thin
    `scripts/evidence-context.mjs` + `bin/peritia.mjs` dispatch:
    `status`, `list`, `show`, `explain`, `pending`, `context` (reconcile existing
    `evidence run <run-dir>...` and `evidence audit [options]` behavior exactly;
    prefer fewer commands/options, explicit project/store/scope + filters/JSON/
    bounded-context limits as documented; unsupported/unknown evidence verbs keep
    exit 2 without running a child). Deterministic JSON/Markdown output, stable
    ordering/IDs/diagnostics, documented exit semantics 0 completed/no findings,
    1 explicit findings/missing/corrupt/invalid, 2 usage/read/parse error (never
    an approval/enforced gate allow); read-only no-store mode; existing legacy
    flags/exits preserved. Reconcile/preserve existing `review`/`implementation`
    interfaces rather than bypassing them; no query writes/cache.
  - Update `bin/peritia.mjs` root/evidence help and dispatch (no writes/flag
    rewriting/new model/network behavior); update `scripts/lib/cli.test.mjs`
    tests for new verb help/parity/invalid usage/legacy evidence run/audit
    unchanged; update `docs/cli.md` with verbs/options/boundaries/assessment vs
    gate/exit table.
  - Negative fixtures in `evidence-context.test.mjs` (temp fixtures/isolated
    HOME, model-free cleanup) cover at minimum: stale after relevant edit,
    changed policy/required predicate, unrelated green, forged claim, removed
    artifact, invalid lineage, unknown applicability, unsupported version,
    cross-worktree mismatch, expired exception, malicious/instruction-like
    Markdown artifact, oversized/truncated context preserving required unknowns,
    missing/empty store read-only no writes, explicit missing authority/context
    unknown, and no false current verification/enforced allow; positive stable-ID/
    deterministic JSON-Markdown/explain-both-directions/pending manual-binding/
    bounded-context/CLI exit tests.

- **F2 — read-only skill integration
  (`skills/implement-from-prompt/references/implementation-receipt.md`,
  `skills/review-code/SKILL.md`,
  `skills/review-code/references/evidence-packet.md`, `README.md`).**
  - Update implementation/review skill guidance (in the declared reference/
    skill files; do not edit `skills/implement-from-prompt/SKILL.md` because
    deferred SPEC-0036 claims that path, preserve its existing reference
    link) to consume the shared public read-only `peritia evidence` queries/
    context where the project provides them
    (e.g. implementation checks pending/context before/after work and reports
    unresolved evidence instead of asserting success; review independently
    re-observes context, loads/verifies evidence refs, verifies or reruns
    required checks and never trusts worker assertion/context truncation/missing
    context as approval). Keep standalone/manual paths working without the CLI/
    store; no per-skill directory walking or duplicate query model; missing
    context never permits approval; no model verdict/authority layer.
  - Update `README.md` documentation links concisely to the new consumer guide
    without redesign/claim expansion; validate skills (`validate-skills`,
    `eval check`) and docs checks.

- **F3 — documentation, threat-model reconciliation and evidence
  (`docs/analysis/evidence/discovery-and-handover.md`,
  `docs/guides/evidence-lifecycle.md`, `contracts/evidence/README.md`,
  `docs/security/threat-model.md`, `docs/evals/evidence-context.md`).**
  - `docs/analysis/evidence/discovery-and-handover.md`: read-only query/context
    design and boundaries (catalog projection/no authoritative index; separation
    of evidence storage vs assurance interpretation vs enforced gates/ADR-0009;
    current subject/policy/applicability/authority inputs; explain/pending
    semantics/manual confirmed binding first slice; bounded context/untrusted
    Markdown/redaction/truncation preserving unknowns; skill integration/
    standalone fallback; exit semantics; no new schema/index/runner/DSL/DB/
    vector/graph/daemon/network/LLM verdict/embeddings/autonomous planning).
  - `docs/guides/evidence-lifecycle.md`: concise consumer guide for verified
    actual commands/behaviors — tracked `.peritia` configuration vs ignored
    operational evidence, explicit output/no-store, inspecting/managing evidence,
    pending obligations, bounded handover context, safe migration/retention,
    `#119` portable export/inspection/CI publishing marked planned/not
    available, no secrets/raw logs, fallback/manual behavior and limits. Only
    shipped verified commands; link CLI/contracts/evidence guide from README.
  - Reconcile `contracts/evidence/README.md` and
    `docs/security/threat-model.md` with discovery/handover implementation:
    untrusted artifact Markdown, redaction/default exclusions, bounded context
    truncation preserving unknowns, same-user/no-sandbox/no-PKI limits, no trust
    uplift; keep docs-assurance/transparency green.
  - `docs/evals/evidence-context.md`: exact model-free commands/results/limits,
    negative/positive fixture coverage, one real interrupted/resumed consumer
    story on temp fixture (task interrupted after checks, relevant edit, new
    agent sees pending checks/reasons/links and resumes without prior transcript;
    fresh reviewer independently verifies/runs required checks; include trivial
    change control and standalone skill degradation), before/after measurements
    of time-to-resume, context output bytes/limits, retrieval calls, repeated
    executions, rework, human interventions, unsupported completion/false
    approvals, storage growth using existing #116 protocol where feasible with
    honest raw samples/host/Node/version and no threshold/paid draw/external-
    human claim; state real external consumer/interrupted-resumption outcome
    unverified if only fixture, Linux/Windows/platform limits honest; no
    production/behavioral superiority/certification/release claim.
  - Update spec Results/status implemented, exact test counts/changed files; run
    all declared gates/spec-check.

## Non-Goals

- No database/vector/graph store, daemon, distributed sync, hosted dashboard,
  mandatory MCP/native integration, embeddings, LLM verdict, semantic model,
  autonomous planning, generic query DSL, new runner or new mandatory runtime;
  no runtime/dev dependency/lockfile/package-script/CI workflow/policy/agent/
  release workflow/tag/paid/model/network draw.
- No authoritative mutable index/cache rebuild unless measured need (deliberately
  none required for first slice) and no rewrite/duplicate of existing evidence/
  receipt/packet schema or rules; no new acceptance status not grounded in
  existing contracts; no allowed gate derived from query status.
- No `#119` portable bundle export/inspect, deterministic CI summary, archive/
  round-trip or external consumer publishing (stays planned next horizon); no
  diagram portfolio expansion/D7 creation here; no `#112` architecture/refactor
  work; no `#110`/`#111` CI/security work.
- No mutation of global/real projects or historical specs/runs/evals; no raw
  logs/sensitive source/arbitrary instruction inclusion by default; no secrets/
  credentials or model/network/provider calls; no claim of external human trial,
  real consumer recovery, production readiness, certification, superiority or
  release artifact; no `docs/README.md` edit in this spec (closure/activation
  bookkeeping handles deferred map updates).

## Acceptance Criteria

1. `src/capabilities/evidence/context.ts` is pure effect-free strict TypeScript
   with deterministic catalog/status/list/show/explain/pending/context
   projections/rendering, stable IDs/ordering/limits/truncation, explain both
   directions with ineligibility reasons, manual-binding pending obligations
   without invented requirements/authorization, bounded context preserving
   unknowns while excluding raw logs/sensitive source/arbitrary instructions and
   treating artifact Markdown as untrusted; tests cover determinism/purity/
   truncation/unknowns.
2. `scripts/lib/evidence-context.mjs`, `scripts/evidence-context.mjs`, and
   `bin/peritia.mjs` add read-only additive `peritia evidence status|list|show|
   explain|pending|context` verbs reconciling existing `evidence run|audit` and
   legacy unknown-verb exit 2, composing shared store/validation/assessment
   without duplicate rules; current subject/policy/applicability/provenance/
   authorization are explicit/observed and historical validity never becomes
   current eligibility; read-only no-store/no implicit execution/no writes;
   deterministic JSON/Markdown/exit table; CLI help/parity/legacy tests updated;
   negative/positive fixtures prove stale/changed-policy/required-predicate/
   unrelated-green/forged/removed/lineage/unknown-applicability/unsupported/
   cross-worktree/expired-exception/malicious-Markdown/oversized-truncated/
   missing-empty-store/missing-authority cases with no false verification or
   enforced allow.
3. Implementation/review skill guidance in
   `skills/implement-from-prompt/references/implementation-receipt.md`,
   `skills/review-code/SKILL.md` and
   `skills/review-code/references/evidence-packet.md` consumes shared read-only
   queries/bounded context where available, preserves standalone/manual paths,
   requires reviewer independent re-observation/verification/rerun, never trusts
   worker assertion/truncated/missing context as approval and avoids per-skill
   directory walking/duplicate query model; `skills/implement-from-prompt/
   SKILL.md` remains unchanged (deferred SPEC-0036 file claim); skills/docs
   validation passes.
4. `discovery-and-handover.md`, `evidence-lifecycle.md`, `contracts/evidence/
   README.md`, threat-model update and README link accurately document actual
   read-only queries/context/limits/planned #119 status with docs-assurance/
   transparency/catalog/evidence green; `docs/evals/evidence-context.md` records
   exact commands/results/limits/fixture coverage/interrupted-resumed fixture
   story/before-after measurements under #116 protocol and honest observed-vs-
   unverified/no production/external-human/behavioral claim limits.
5. Only the 17 declared files change; `node --test
   scripts/lib/evidence-context.test.mjs`, `node --test
   scripts/lib/cli.test.mjs`, `node --test scripts/lib/*.test.mjs`, `npx tsc
   --noEmit`, `npm run --silent boundaries`, `node scripts/validate-skills.mjs
   --root skills`, `node scripts/eval.mjs check --root skills`, `node
   scripts/check-docs-assurance.mjs`, `node
   scripts/check-capability-transparency.mjs`, `node scripts/check-catalog.mjs`,
   `node scripts/check-evidence.mjs` and `node scripts/spec-check.mjs --spec
   docs/specs/active/SPEC-0191-evidence-discovery-queries-and-bounded-handover-context.md --base HEAD~1`
   pass.

## Open Questions

None.

## Prompt Notes

- Requirements: The implementation MUST add pure effect-free strict TypeScript
  `src/capabilities/evidence/context.ts` deterministic projections/rendering for
  catalog/status/list/show/explain/pending/context with stable IDs/kinds/
  versions/subject/policy/producer/run/spec/check/predicate/lineage/ordering,
  dedupe/conflict/unsupported/missing/ineligible/unknown/truncated states, no
  mutable authoritative index/schema duplication; explain trace both directions
  including ineligibility reasons; pending obligations over existing AC/OB/
  REASONS-style obligations and approved bindings with manual confirmed binding
  first slice (absent binding unresolved, no invented requirement/authorization/
  model verdict); bounded context with deterministic configurable byte/character
  cap preserving required unknowns/omissions with explicit markers, excluding
  raw logs/sensitive source/arbitrary instructions by default and treating
  artifact Markdown as untrusted data; no filesystem/process/git/network/clock/
  randomness/model effects. It MUST add read-only composition in
  `scripts/lib/evidence-context.mjs`, thin CLI `scripts/evidence-context.mjs`
  and `bin/peritia.mjs` additive `peritia evidence status|list|show|explain|
  pending|context` verbs (existing `evidence run|audit` behavior/exit/args
  preserved; unsupported verbs exit 2 without a child; read-only/no-store/no
  init/no writes/no implicit check execution; missing store explicit; reuse
  existing validation/contextual assessment/ADR-0009 rules without duplication
  or new runner/query DSL; current subject/policy/required predicates/trusted
  producers/authority/exceptions/now explicit/observed and absent context
  remains unknown/ineligible; distinguish execution status/predicate result/
  freshness/applicability/integrity/provenance/authorization; historical valid
  never current eligible; query/computed status never an enforced allow/gate
  override). It MUST provide deterministic JSON/Markdown output/stable ordering/
  diagnostics with documented exit semantics 0 completed/no findings, 1 explicit
  findings/missing/corrupt/invalid, 2 usage/read/parse error, never approval;
  update `bin/peritia.mjs` root/evidence help/dispatch without writes/flag
  rewriting/model/network, `scripts/lib/cli.test.mjs` new help/parity/invalid/
  legacy tests and `docs/cli.md`. It MUST add `scripts/lib/evidence-context.
  test.mjs` model-free temp-fixture/isolated-HOME positive and negative tests
  covering stale after edit, changed policy/required predicate, unrelated green,
  forged claim, removed artifact, invalid lineage, unknown applicability,
  unsupported version, cross-worktree mismatch, expired exception, malicious/
  instruction Markdown, oversized/truncated preserving unknowns, missing/empty
  store read-only no writes, missing authority unknown, stable IDs/determinism/
  JSON-Markdown/explain-both-directions/pending manual binding/bounded context/
  CLI exits, asserting no false current verification/enforced allow. It MUST
  update implementation/review skill guidance in
  `skills/implement-from-prompt/references/implementation-receipt.md`,
  `skills/review-code/SKILL.md` and
  `skills/review-code/references/evidence-packet.md` (do not edit
  `skills/implement-from-prompt/SKILL.md` because deferred SPEC-0036 claims
  it; keep its reference link valid) to consume shared read-only queries/
  context where available while preserving standalone/manual paths, no per-
  skill directory walking/duplicate query model, reviewer independent
  re-observation/verification/rerun, and never trust worker assertion/missing/
  truncated context as approval; validate skills/eval check. It MUST add
  `docs/analysis/evidence/discovery-and-handover.md` and consumer guide
  `docs/guides/evidence-lifecycle.md` with only verified shipped commands/
  explicit no-store/actual vs planned #119 export/CI status/retention/security/
  fallback/limits; reconcile `contracts/evidence/README.md` and
  `docs/security/threat-model.md` untrusted Markdown/redaction/truncation/
  same-user no-sandbox/PKI limits; link guide concisely from `README.md`
  without redesign/claim expansion. It MUST create `docs/evals/evidence-context.
  md` exact model-free commands/results/limits/fixture matrix/one interrupted-
  resumed temp-fixture consumer story with fresh reviewer independent
  verification and trivial-change control/standalone degradation/before-after
  measurements (time-to-resume, output bytes/limits, retrieval calls, repeated
  executions, rework, interventions, unsupported completion, false approvals,
  storage growth) under #116 protocol with raw samples/host/Node/version/no
  threshold/no paid-model/external-human claim and honest unverified Linux/
  Windows/real-consumer limits. It MUST NOT add DB/vector/graph/daemon/network/
  hosted dashboard/mandatory MCP/embeddings/LLM verdict/semantic model/
  autonomous planning/generic query DSL/new runner/mandatory runtime/deps/
  lockfile/package scripts/CI/policy/agents/release workflow/tag/paid draw;
  MUST NOT implement #119 bundles/export/CI summary or diagram portfolio
  expansion/#112/#110/#111; MUST NOT duplicate/change evidence/receipt/packet
  schemas/rules; MUST NOT include raw logs/sensitive source/arbitrary
  instructions or secrets/credentials by default; MUST NOT mutate global/real
  projects/leave temp fixtures or edit `docs/README.md`; MUST NOT claim
  production/certification/superiority/external-human/real-consumer/release
  outcomes. It SHOULD keep pure TS strict/small, reuse existing interfaces/
  helpers, keep legacy outputs/exits and standalone skills working, document
  exact boundaries/limits honestly, commit locally.
- Entities: pure strict-TS context/rendering module catalog/status/list/show/
  explain/pending/context stable IDs/order/filters/conflicts/missing/ineligible/
  unknown/truncated no mutable index/schema duplication; explain bidirectional
  trace with ineligibility reasons; pending obligations AC/OB/REASONS-style
  approved bindings/manual confirmed binding absent unresolved/no invented
  requirement-authorization/model verdict; bounded context configurable byte-
  character cap preserving required unknowns/explicit truncation/excludes raw
  logs-sensitive source-arbitrary instructions/artifact Markdown untrusted;
  read-only composition `scripts/lib/evidence-context.mjs` + thin CLI
  `scripts/evidence-context.mjs` additive `peritia evidence status|list|show|
  explain|pending|context`; existing evidence run/audit compatibility/unknown
  verb exit 2; read-only no-store/no implicit execution/no init/writes; explicit
  project/store/scope/filters/context/authority inputs; missing store explicit;
  existing validation/contextual assessment/ADR-0009 reuse without duplication;
  execution-status/predicate-result/freshness/applicability/integrity/provenance/
  authorization distinct; historical valid never current eligible; unknown
  context/authority unknown/ineligible; assessment vs enforced gate no allow
  override; deterministic JSON/Markdown/order/diagnostics/exit table 0 clean
  1 findings/missing/corrupt/invalid 2 usage/read/parse never approval;
  bin/peritia root/evidence help/dispatch no writes/flag rewriting/model/network;
  CLI tests new help/parity/invalid/legacy unchanged; docs cli; negative
  fixtures stale-after-edit changed-policy-required-predicate unrelated-green
  forged removed-artifact invalid-lineage unknown-applicability unsupported-
  version cross-worktree expired-exception malicious-instruction-Markdown
  oversized-truncated missing-empty-store no-writes missing-authority unknown/
  no false verification-enforced allow; positive stable-ID/determinism/JSON-
  Markdown/explain-both-directions/pending-manual-binding/bounded-context/CLI-
  exits; skill integration in references/implementation-receipt.md plus
  review-code SKILL/evidence-packet reference shared queries/context where
  available standalone/manual preserved no per-skill directory walking
  duplicate query model reviewer independently re-observes verifies-reruns
  never trusts worker assertion-missing-truncated context as approval, do not
  edit implement-from-prompt SKILL.md (SPEC-0036 path claim); validate skills/
  eval; analysis discovery-and-handover +
  consumer guide verified commands/explicit no-store/actual-vs-planned #119/
  retention/security/fallback/limits; contracts evidence README/threat-model
  untrusted-Markdown/redaction/truncation/same-user no-sandbox-PKI/no trust
  uplift; README concise guide link no redesign; evidence-context exact commands/
  results/limits/fixture matrix/interrupted-resumed temp-fixture story/fresh
  reviewer independent verification/trivial-change control/standalone
  degradation/before-after measurements time-to-resume-output-bytes-retrieval-
  calls-repeated-executions-rework-interventions-unsupported-completion-false-
  approvals-storage-growth/#116 protocol/raw-samples-host/Node/version/no
  threshold/no paid-model-external-human claim/observed-vs-unverified limits.
- Approach: Inspect SPEC-0190 store/adapter, evidence contract/review gate/
  receipt lineage/assessment modules, existing CLI dispatch/tests, skill
  references and #116 protocol; design pure projections/context/truncation and
  read-only composition/verbs/exit table with reuse; implement tests
  red-first covering positive/negative/CLI/read-only/truncation; update bin/
  CLI tests/docs; update skill guidance/README/analysis/guide/contracts/threat
  model preserving standalone; run interrupted-resumed fixture story and
  measurements; record evidence exact commands/results/limits; update spec
  Results/status implemented; run all declared gates/spec-check; commit locally.
- Structure: `src/capabilities/evidence/context.ts`,
  `scripts/lib/evidence-context.mjs`,
  `scripts/lib/evidence-context.test.mjs`, `scripts/evidence-context.mjs`,
  `bin/peritia.mjs`, `scripts/lib/cli.test.mjs`,
  `docs/analysis/evidence/discovery-and-handover.md`,
  `docs/guides/evidence-lifecycle.md`, `docs/cli.md`,
  `contracts/evidence/README.md`, `docs/security/threat-model.md`,
  `skills/implement-from-prompt/references/implementation-receipt.md`,
  `skills/review-code/SKILL.md`,
  `skills/review-code/references/evidence-packet.md`, `README.md`,
  `docs/evals/evidence-context.md`, this spec. No changes to store adapter/
  publication/collector/package/workflow/deps/schemas/historical records/docs
  README/diagrams portfolio.
- Operations: Step 1 inspect store/adapter interfaces, validation/contextual
  assessment/lineage/enforcement modules, CLI dispatch/tests, skill references
  and #116 measurement protocol; design pure projections/context/truncation and
  read-only query verbs/flags/exit table/compatibility. Step 2 (red-first) add
  failing pure tests for projections/order/explain/pending/unknowns/truncation/
  untrusted Markdown/determinism, then implement `src/capabilities/evidence/
  context.ts`; add read-only composition/CLI thin script, bin dispatch/help,
  cli tests, negative/positive fixtures including read-only snapshots/no
  writes/no execution/no false verification; update docs/cli. Step 3 integrate
  skill guidance (3 declared files; keep implement-from-prompt SKILL unchanged)
  preserving standalone/independent reviewer, update
  README link/analysis/guide/contracts/threat model; validate skills/eval/
  docs checks. Step 4 run interrupted-resumed temp-fixture consumer story +
  #116-protocol measurements; write `docs/evals/evidence-context.md` exact
  commands/results/limits/observed-vs-unverified; update spec Results/status
  implemented; run declared gates/spec-check `--base HEAD~1`; confirm only 17
  declared files changed; commit locally Conventional Commit; no push/tag.
- Norms: Strict read-only/least authority, truthful actual-vs-planned/
  assessment-vs-enforcement distinction, deterministic output/limits/no
  invented requirements, preserve legacy/standalone/historical behavior,
  untrusted Markdown/redaction/unknowns preserved, honest observed-vs-unverified
  measurements, reuse existing contracts/helpers, clean temp fixtures/isolated
  HOME, Conventional Commit locally, no push.
- Safeguards: Never add DB/vector/graph/daemon/network/hosted dashboard/MCP/
  embeddings/LLM verdict/semantic model/autonomous planning/query DSL/runner/
  mandatory runtime/deps/lockfile/package scripts/CI/policy/agents/release
  workflow/tag/paid draw; never write/init/mutate store or project in read-only
  queries or create authoritative index/cache; never implicitly execute checks/
  infer authority/invent obligations/allow enforced gates from query status;
  never duplicate/change existing evidence/receipt/packet schemas/rules or
  legacy evidence run/audit behavior; never include raw logs/sensitive source/
  arbitrary instructions/secrets/credentials by default or treat artifact
  Markdown as instructions; never implement #119/#114 expansion/#112/#110/#111
  or change store adapter/collector/other scripts; never mutate global/real
  projects/leave temp fixtures; never claim external-human/real-consumer/
  production/certification/superiority/release outcomes; never edit
  docs/README.md or files outside 17 declared.
- Tests: pure/TS tests determinism/purity/filters/order/conflicts/unknowns/
  truncation/explain/pending-unbound-no-invention/untrusted Markdown; read-only
  composition/CLI fixture tests positive/negative matrix (stale/changed policy/
  required predicate/unrelated green/forged/removed/lineage/unknown applicability/
  unsupported version/cross-worktree/expired exception/malicious Markdown/
  oversized truncated/missing-empty store/missing authority/no writes-no
  execution) + stable IDs/JSON-Markdown/explain-both-directions/pending manual
  binding/bounded context/exit semantics/legacy parity/invalid usage; skill
  validate/eval check/docs-assurance/transparency/catalog/evidence checks;
  full lib tests/tsc/boundaries; interrupted-resumed fixture story +
  measurements recorded honestly; spec-check.

## Results

Implementation evidence will be recorded here after the bounded V2.27.0
implementation and review.
