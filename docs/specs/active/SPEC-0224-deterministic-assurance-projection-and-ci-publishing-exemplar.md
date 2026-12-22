---
id: SPEC-0224
title: Deterministic assurance projection and bounded CI publishing exemplar
status: implemented
priority: high
profile: feature
milestone: V2.32.0
task: TASK-250
capabilities:
  - pipeline
  - evidence
  - evals
created_at: 2026-12-22
updated_at: 2026-12-22
source_docs:
  - backlog/tasks/task-250 - evidence-deterministic-assurance-projection-and-CI-publishing-exemplar-EV3.md
  - https://github.com/ricardowendell/peritia/issues/119
  - https://github.com/ricardowendell/peritia/issues/118
  - https://github.com/ricardowendell/peritia/issues/110
  - docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
  - docs/decisions/ADR-0010-project-local-evidence-store.md
  - docs/decisions/ADR-0015-additive-cli-contract-v2-for-evidence-bundle-verbs.md
  - docs/specs/active/SPEC-0189-evidence-lifecycle-inventory-store-adr-and-root-contract.md
  - docs/specs/active/SPEC-0190-project-local-evidence-store-adapter-and-first-migration.md
  - docs/specs/active/SPEC-0191-evidence-discovery-queries-and-bounded-handover-context.md
  - docs/specs/active/SPEC-0209-evidence-cli-family-commander-migration-and-retirement-criteria.md
  - docs/specs/active/SPEC-0223-portable-evidence-bundle-manifest-export-inspect.md
  - contracts/evidence/README.md
  - docs/guides/evidence-lifecycle.md
  - docs/analysis/evidence/discovery-and-handover.md
  - docs/analysis/evidence/lifecycle-inventory.md
  - docs/analysis/evidence/domain-context-map.md
  - docs/security/threat-model.md
  - docs/cli.md
  - docs/architecture.md
  - docs/diagrams/README.md
depends_on: []
blocks: []
files:
  - docs/specs/active/SPEC-0224-deterministic-assurance-projection-and-ci-publishing-exemplar.md
  - src/capabilities/evidence/assurance-projection.ts
  - scripts/lib/evidence-assurance.mjs
  - scripts/evidence-assurance.mjs
  - scripts/lib/evidence-assurance.test.mjs
  - docs/guides/examples/evidence-publishing.yml
  - docs/guides/evidence-lifecycle.md
  - docs/guides/release-archive.md
  - docs/cli.md
  - docs/architecture.md
  - docs/diagrams/README.md
  - contracts/evidence/README.md
  - docs/security/threat-model.md
  - docs/analysis/evidence/discovery-and-handover.md
  - docs/analysis/evidence/lifecycle-inventory.md
  - docs/analysis/evidence/domain-context-map.md
  - docs/evals/evidence-assurance.md
  - scripts/lib/release-archive.mjs
  - scripts/lib/release-archive.test.mjs
  - scripts/lib/evidence-contract-typed.test.mjs
  - scripts/lib/assurance-domain-typed.test.mjs
  - scripts/lib/typescript-migration-rules.test.mjs
tests:
  - node --test scripts/lib/evidence-assurance.test.mjs
  - node --test scripts/lib/release-archive.test.mjs
  - node --test scripts/lib/evidence-contract-typed.test.mjs
  - node --test scripts/lib/assurance-domain-typed.test.mjs
  - node --test scripts/lib/typescript-migration-rules.test.mjs
  - npx tsc --noEmit
  - npm run --silent lint:code
  - npm run --silent boundaries
  - npm run --silent security:deps
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/validate-skills.mjs --root skills
  - npm run --silent selftest
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0224-deterministic-assurance-projection-and-ci-publishing-exemplar.md --base HEAD~1
---

# SPEC-0224: Deterministic assurance projection and bounded CI publishing exemplar

> **V2.32.0 #119 EV3 follow-up slice (after `SPEC-0223`).** Add a deterministic
> Markdown/JSON assurance projection over the existing read-only `#118` query
> composition and a bounded, documented GitHub Actions publishing exemplar plus
> model-free dogfood tests. Keep the projection read-only and assessment-only,
> expose no new `peritia` CLI verb or contract version, and add no trust uplift,
> storage, model call, secret, automatic PR comment or merge authority.

## Purpose

Issue `#119` slice 3 and 4 need a compact, deterministic assurance projection
that developers, reviewers and CI jobs can read without interpreting raw store
files, plus an independently inspectable CI publishing example that separates
required-check/gate failure from summary/artifact publishing failure. The
existing `#118` queries already compute current-fact assessment, pending/all
obligations, required predicates, reasons, suggestions, evidence references and
explicit unknowns; the existing `SPEC-0223` bundle export/inspection pair
already provides portable evidence boundaries. This slice composes those
contracts into a small projection and a documented CI exemplar with model-free
dogfood tests; it does not add a new CLI verb, query model, storage, schema
duplicate, trust uplift or merge authority. `TASK-251` owns the external
consumer and Radar V35 review-ready fixture coverage, and `#119` EV3 stays open
after this slice.

## User Outcome

A maintainer or CI job can run
`node scripts/evidence-assurance.mjs --project <dir> --current <file> [--json]`
to obtain a compact deterministic assurance summary over existing `#118`
read-only query results: current subject/policy/spec states, all visible
obligation and required-predicate states with reasons and next steps, stable
evidence references, preserved required unknowns and explicit
assessment-vs-enforced limits. A documentation guide links a pinned GitHub
Actions exemplar that runs independent checks/gate, records their actual exits,
publishes a job-local evidence run from fresh observation when configured,
renders only sanitized projection output to the job summary, exports/uploads
explicit artifacts with explicit retention, and always distinguishes
required-check/gate failure from projection/export/upload failure. No existing
`peritia evidence` command, frozen CLI contract, store or authority is changed.

## Scope

- The pure projection module MUST be strict TypeScript under
  `src/capabilities/evidence/assurance-projection.ts`, effect-free (no
  filesystem, process, git, network, clock, randomness, model or dependency
  access), deterministic in JSON key/order and Markdown section/order, and MUST
  reuse existing evidence-context result/projection shapes and untrusted-text
  sanitization/redaction helpers rather than duplicating validation,
  eligibility, lineage, assessment or receipt schema logic.
- The projection MUST consume the existing public read-only query results
  without reimplementing their rules: the composition obtains the existing
  `queryEvidence({verb:"pending"})` result for ALL visible obligations
  (including satisfied/pass and pending/non-pass forms), required predicates,
  verified records, exceptions, counts, findings/diagnostics, current summary
  and required unknowns, plus the existing
  `queryEvidence({verb:"context"})` result for `next_steps`, `notes`,
  `rationale`, exclusions, untrusted-data notice and bounded source metadata,
  using the same explicit current facts, filters, project-root resolution and
  error handling. `findings` and `diagnostics` MUST be the deterministic
  deduplicated sorted union of the existing `pending` and `context` result
  findings/diagnostics (by their existing code/level/detail/ref/runId/
  obligationId/predicate identity, preserving existing diagnostic ordering);
  no new findings are invented. The projection MUST expose every existing
  `#118` state it receives without inventing new rules, including `pass`,
  `failed`/red, `missing`, `stale`, `unknown`, `ineligible`, `error`,
  `not_applicable`, `invalid`, `conflict`, `unresolved` and
  `requires_approval`.
- The projection JSON MUST use schema id
  `peritia/evidence-assurance-projection/1` with contract version `1.0.0` and
  include the deterministic mapping: `query_only: true`; explicit
  assessment-only authorization text; `enforce_eligible: false`; an explicit
  assessment-vs-enforced/merge-authority boundary statement; current
  subject/policy/spec/authority/time states and supplied fields; store
  presence/empty state and filters; explicit findings and diagnostics;
  `obligations` as ALL visible obligations from the existing `pending` result
  (id/ref/kind/state/pending/verified/reasons/suggestion/binding/predicate/
  receipt reference/observation/waiver/affected runs and
  `assessment_eligible`/`enforce_eligible: false`), plus an explicit
  `pending_obligations` subset; `required_predicates` from the existing result
  with state/reasons/suggestion/receipt reference and assessment flags;
  verified records; exceptions; counts; `required_unknowns`; `next_steps`;
  notes/rationale/exclusions untrusted-data notice; explicit
  truncation/omission/cap-exceeded metadata owned by this projection; and
  sanitized untrusted text.
- The projection JSON and Markdown MUST NOT contain an aggregate score, pass
  rate, overall "green"/"approved" flag, approval or merge permission; they
  MUST expose red/failed, missing, stale, unknown, ineligible, error, invalid,
  conflict, unresolved, requires-approval and not-applicable states explicitly
  (individual per-record `pass` states are explicit data only, never an
  aggregate decision), MUST preserve `required_unknowns` even under truncation,
  and MUST mark truncation/cap exceedance/omitted refs explicitly instead of
  hiding unknowns.
- The projection Markdown MUST be a compact, stably ordered PR/job-summary
  rendering with explicit current-fact states, obligation/required-predicate
  summaries, reasons, next steps, stable references/links, required unknowns,
  assessment-vs-enforcement notice, exclusions and sanitized untrusted text;
  it MUST escape/quote artifact Markdown as untrusted data and MUST NOT emit raw
  logs, transcripts, source contents, secrets/credentials or absolute local
  paths.
- The projection composition MUST be
  `scripts/lib/evidence-assurance.mjs` plus thin
  `scripts/evidence-assurance.mjs` with the exact contract
  `node scripts/evidence-assurance.mjs [--project <dir>] [--current <file>] [--run <id>] [--spec <id>] [--task <id>] [--obligation <id>] [--predicate <id>] [--max-bytes <n>] [--json] [--help]`;
  it MUST reuse the existing read-only `queryEvidence` composition with the
  same project-root resolution, explicit-current file validation and filters,
  MUST NOT observe git/collector/checks implicitly, MUST be strictly read-only
  (never initialize/create `.peritia`, write files/caches, execute checks, call
  a model/network or traverse storage layout directly), and MUST NOT add a new
  `peritia` CLI verb, option, alias, help entry or frozen fixture/digest change
  under `ADR-0015`.
- `--max-bytes <n>` MUST bound the **assurance projection's own** JSON or
  Markdown output (default `8192`, positive integer within the existing context
  cap), not rely on the underlying context query to pre-truncate below that
  bound: the composition requests the existing context query with an explicit
  source cap large enough not to pre-truncate below the requested projection
  cap (at least the existing maximum context cap or a bounded equivalent stated
  in code/tests), and the pure projection module owns deterministic truncation,
  omission order/refs, required-unknown preservation and `cap_exceeded` flags
  for both JSON and Markdown. Near/over-cap oversized inputs MUST be tested for
  both renderings including the envelope-only/required-unknowns case.
- The projection script MUST reject unknown/duplicate options, missing values,
  invalid limits and positional arguments with exit `2` and stderr diagnostics,
  print help with exit `0`, and use exact exit semantics: `2` on any usage/read/
  parse error from either reused query (no partial projection); otherwise
  `1` when the merged findings list is non-empty (including the existing
  `pending`-query `missing_obligations` finding for a present empty store with
  no obligations/required checks, while still emitting the projection with
  explicit unknowns), and `0` when the merged findings list is empty (explicit
  unknown/stale/pending/omitted states are data); no exit is approval,
  eligibility or an enforced gate allow.
- The CI exemplar MUST live at
  `docs/guides/examples/evidence-publishing.yml` and be documented from
  `docs/guides/evidence-lifecycle.md`; it MUST use a fresh independent checkout,
  minimal top-level `permissions: contents: read`, immutable full-SHA pinned
  actions (including checkout with `fetch-depth: 0` and
  `persist-credentials: false`, Node 24 setup and artifact upload), no
  `pull_request_target`, no `secrets.` references, no write permissions, no
  automatic PR comments, no model calls and no additional network/egress/
  telemetry calls beyond the pinned actions and authorized project checks, and
  no private PDLC dependency. The static test MUST check these exact forbidden/
  required properties rather than a vague "network-free" claim.
- The CI exemplar MUST define concrete observable steps with step ids and
  outcomes: (a) a fresh-checkout `required_checks` step that runs the project's
  authorized required checks and the existing enforced review gate where the
  project configures a spec/packet (using the actual authoritative check/gate
  command exits; no `continue-on-error` and no trust in worker receipts or
  projected summaries); (b) an `evidence_publish` step wired with
  `if: always()` that produces a job-local evidence run from fresh observation
  through the existing explicit `review packet --store-publish` path using
  caller-supplied checks descriptors observed in this job (never repository-
  committed or worker receipts as authority), then exports an allowlisted
  exact-byte bundle with `peritia evidence export`, inspects it with
  `peritia evidence inspect-bundle --current` from a separate workspace/
  directory, and renders sanitized projection summary/JSON via
  `scripts/evidence-assurance.mjs` with explicit current facts; if fresh
  observation/export cannot produce a bundle, the example MUST explicitly
  report `bundle: not-produced` rather than fabricating one; (c) a summary
  step explicitly wired with `if: always()` that writes only sanitized Markdown
  projection output and explicit outcome diagnostics to `$GITHUB_STEP_SUMMARY`;
  (d) a SHA-pinned `actions/upload-artifact` step with `if: always()`, explicit
  `retention-days`, and only explicit sanitized summary/projection and
  leak-guarded exact-byte bundle paths (never whole-workspace, environment
  dumps or raw logs); and (e) a final deterministic `publish_status` step
  explicitly wired with `if: always()` that inspects step outcomes persisted in
  job-local outcome files or step outputs (inspectable even after earlier step
  failures, not only in-memory success paths) and exits nonzero with distinct
  diagnostics for required-check/gate failure versus projection/export/
  inspection/upload failure; steps (b)–(e) MUST run on failure paths so the
  distinct diagnostics and job-summary outcomes cannot be skipped.
- Export bundle files are **leak-guarded exact-byte copies** per `SPEC-0223`/
  `ADR-0010` and are NOT re-sanitized or silently rewritten by this slice; only
  the projection/summary JSON/Markdown is sanitized/escaped/redacted output.
  Untrusted content inside a copied bundle remains untrusted and the example
  MUST state that distinction, the best-effort redaction limit (not DLP), and
  that a successful upload never converts a failed required check, gate or
  evidence finding into success and an upload failure never masks or replaces
  a required-check/gate failure.
- The CI exemplar documentation MUST state explicit retention and
  audit-availability limits (finite GitHub artifact retention, job summary is
  not a durable audit store, best-effort upload, fresh job-local store is
  ephemeral unless uploaded, same-user/trust and redaction limits, no merge
  authority).
- The slice MUST NOT add or change any actual `.github/workflows` file,
  registry/package script, runtime dependency, storage/daemon/DB/CAS/index/cache,
  evidence/receipt/bundle schema duplicate, import/archive/signing/PKI/
  encryption/sandbox/DLP guarantee, trust uplift, current eligibility/approval
  or merge authority, JUnit/SARIF emission (not justified by a consumer here),
  external consumer integration, `TASK-251` Radar V35 fixture coverage,
  `.peritia`/`.pdlc` namespace migration, policy/horizon change, paid/model
  draw, external-repo mutation, global state or historical record rewrite.
- The model-free dogfood/negative test suite
  `scripts/lib/evidence-assurance.test.mjs` MUST use isolated temp workspaces
  and cover: deterministic JSON/Markdown and repeat byte identity; stable
  ordering; exact mapping of all visible obligations/required predicates from
  existing pending/context results; merged findings dedup/order and the
  present-empty-store/no-obligations `missing_obligations` exit-1 behavior plus
  a no-findings exit-0 case; all explicit states including `pass`,
  `failed`/red, `missing`, `stale`, `unknown`, `ineligible`, `error`,
  `not_applicable`, `invalid`, `conflict`, `unresolved` and
  `requires_approval`; no score/green/approval hiding; required-unknown
  preservation under truncation/oversized input for JSON and Markdown
  (including envelope-only); untrusted Markdown/secret-canary/absolute-path
  sanitization; missing/empty store read-only behavior; malformed current/
  usage/help/duplicate/missing-value/invalid-limit exits; actual public CLI
  `review gate`/evidence exits on isolated temp fixtures; separate-workspace
  bundle export/inspect round-trip and tamper/unsupported/stale-current
  failures; read-only before/after snapshots; no repo/global mutation; CI
  exemplar static checks (permissions, SHA pins, no secrets/PR comments/model
  calls/additional egress, explicit retention, forbidden properties, concrete
  step ids/outcomes, `if: always()` wiring on failure-observation steps and
  persisted outcome files/step outputs inspected by `publish_status`);
  and simulated projection/export/inspection/artifact-upload failures versus
  required-check/gate failures in the equivalent isolated pipeline.
- The slice MUST update `contracts/evidence/README.md`, `docs/cli.md`,
  `docs/guides/evidence-lifecycle.md`, `docs/guides/release-archive.md`,
  `docs/security/threat-model.md` (concrete projection/CI controls and residual
  risks under R-09: untrusted worker receipts, job summary/upload retention,
  fork/no-secrets, sanitized summary vs exact-byte bundle, local path/
  redaction limits and upload-versus-check failure separation), `docs/architecture.md`
  and `docs/diagrams/README.md` actual-vs-proposed `#119` status wording,
  `docs/analysis/evidence/discovery-and-handover.md`,
  `docs/analysis/evidence/lifecycle-inventory.md` and
  `docs/analysis/evidence/domain-context-map.md` current `#119` status lines
  only (preserving historical evidence), and release archive allowlists/
  required-file rationale for the new runtime script/module/typed file, and MUST
  create `docs/evals/evidence-assurance.md` with exact model-free commands/
  results, projection/artifact output sizes, measured inference-free latency,
  positive/injected-failure observations, CI exemplar static dogfood results,
  `#116`-style measurement context (host/platform/Node/tool versions,
  repetitions or explicit single-run/descriptive limits) and honest
  observed-vs-unobserved limits including the explicit residual trust boundary
  (no live GitHub Actions run, retention enforcement, external consumer or
  paid/model claim); all declared tests and docs/spec/evidence/catalog/
  boundary gates MUST pass with only the declared files changed. Separate
  closure bookkeeping (not this slice's files) MUST update the stale
  `docs/README.md` `#119` map/current-state wording and record milestone status.

## Non-Goals

- No new `peritia` CLI verb/option/alias or `cli-contract-v3`/ADR change; the
  projection is a documented runtime script over existing `#118` query
  composition and keeps `cli-contract-v1`/`cli-contract-v2` fixtures
  byte-identical.
- No new storage, daemon, DB/CAS/index/cache, duplicate evidence/receipt/bundle
  schema, query DSL or runner; no trust uplift, current eligibility, approval or
  merge authority; no re-sanitization or rewriting of exact-byte exported
  bundle artifacts.
- No JUnit/SARIF formats, hosted dashboard, GitHub Actions write permissions,
  automatic PR comments, live CI workflow change, secrets, model calls or
  additional network/egress/telemetry beyond pinned actions and authorized
  project checks.
- No external consumer, Radar V35 review-ready cross-repo fixture work, import/
  archive format, signing/PKI/encryption/sandbox/DLP guarantee or paid/model
  draw (`TASK-251` and later slices).
- No `.peritia`/`.pdlc` namespace migration, policy/horizon change, external
  repo/global-state mutation or history rewrite.

## Flow

1. A caller supplies explicit current facts and invokes
   `node scripts/evidence-assurance.mjs` with the existing read-only query
   options.
2. The composition reuses the existing read-only `pending` and `context` query
   results from the same explicit current facts/filters, then the pure
   projection module renders compact deterministic JSON or Markdown with all
   visible obligations/required predicates and their explicit states, reasons,
   next steps, references, required unknowns, sanitization, projection-owned
   truncation metadata and assessment-vs-enforced boundaries; it emits no
   score/green/approval signal.
3. The documentation links the pinned GitHub Actions exemplar: a fresh
   checkout runs authorized required checks and the existing enforced gate
   independently, records their actual exits, publishes a job-local evidence
   run from fresh observation when configured via explicit
   `review packet --store-publish`, exports/inspects the leak-guarded exact-byte
   bundle with `peritia evidence export`/`inspect-bundle --current`, renders
   sanitized projection summary/JSON with explicit current facts, writes only
   sanitized Markdown/outcome diagnostics to the job summary, uploads only
   explicit sanitized summary/projection and bundle artifacts with explicit
   retention, and ends with a distinct outcome check that reports check/gate
   failure and publish/export/inspection/upload failure separately without
   masking either.
4. Model-free dogfood tests exercise the positive and failing paths (including
   actual public CLI gate/evidence exits, separate-workspace bundle round-trip
   and simulated upload failure) in isolated temp projects and statically
   validate the exemplar; the evidence page records exact commands,
   measurements, #116-style context and residual trust limits.

## Data

Projection JSON (`peritia/evidence-assurance-projection/1`, contract `1.0.0`)
contains only deterministic read-only assessment data derived from existing
`pending` and `context` query results: current facts/filters, findings/
diagnostics, all visible obligations and required-predicate records with
states/reasons/suggestions/references, verified records, exceptions, counts,
required unknowns, next steps, notes/rationale/exclusions, projection-owned
truncation/cap metadata and untrusted-data notice. No new store or schema file
is introduced and no raw artifact bytes are copied into the projection; the
projection is not persisted by the script (callers may redirect stdout in CI).
CI summary/projection artifacts contain only sanitized projection output; the
exported bundle (when produced) is an allowlisted exact-byte copy whose
untrusted artifact content remains untrusted and is only leak-guarded
(best-effort, not DLP); GitHub retention and summary durability remain bounded
by the hosting service and are documented as non-audit-store limits.

## Acceptance Criteria

1. A pure strict-TypeScript deterministic projection module and read-only
   composition script expose the exact documented JSON/Markdown contract and
   exit semantics, reuse existing `pending` and `context` query results with an
   exact field mapping for all visible obligations/all existing states and
   merged/deduplicated sorted findings, preserve explicit states and required
   unknowns under projection-owned truncation for both JSON and Markdown,
   expose no score/green/approval signal and add no `peritia` CLI verb/option or
   frozen contract change.
2. `scripts/evidence-assurance.mjs` behaves read-only in isolated projects
   (no store init/writes/cache/check/model/network/implicit observation),
   validates options/limits/current JSON deterministically and produces stable
   JSON/Markdown output with sanitized untrusted text and no raw logs/source/
   secrets/absolute paths; `--max-bytes` bounds the projection independently of
   the underlying query budget with explicit cap metadata.
3. The documented GitHub Actions exemplar uses pinned immutable actions,
   minimal read-only permissions, a fresh independent checkout, no secrets/PR
   comments/model calls/additional egress/private PDLC dependency, explicit
   retention and sanitized summary/projection plus leak-guarded exact-byte
   bundle paths, independently runs required checks and the existing gate
   without trusting worker receipts, produces a fresh job-local run/bundle via
   explicit store publication/export/inspection when configured (or explicitly
   reports `bundle: not-produced`), wires failure-observation/summary/status
   steps with `if: always()` and persists outcomes in job-local files/step
   outputs inspectable after failures, and distinguishes required-check/gate
   failure from projection/export/inspection/upload failure while never masking
   either.
4. Model-free dogfood/negative tests cover the deterministic positive path,
   exact all-obligation/all-state mapping, separate-workspace bundle export/
   inspect round-trip, stale/red/missing/unknown/ineligible/error/invalid/
   conflict/not-applicable/unresolved/requires-approval states, tampered/
   unsupported bundle/current failures, malicious Markdown/secret canary
   redaction, JSON/Markdown truncation including envelope-only, usage/help/
   duplicate/limit errors, read-only snapshots, cleanup, actual public CLI
   gate/evidence exits and injected publish/export/inspect/upload versus
   required-check/gate failure separation; the exemplar passes static security/
   forbidden-property/failure-separation checks.
5. Documentation, contract/CLI/guide/architecture/diagram/threat-model/
   analysis status updates, release archive runtime closure/rationale and the
   new `docs/evals/evidence-assurance.md` evidence page record exact model-free
   commands/results/sizes/latency, #116-style context/repetitions or explicit
   single-run limits, observed-vs-unobserved limits and the explicit residual
   trust boundary (untrusted bundle artifacts, best-effort redaction, finite
   retention, no live CI/external/paid claim); closure bookkeeping updates
   `docs/README.md` and milestone status separately; all declared tests and
   docs/spec/evidence/catalog/boundary gates pass with only the declared files
   changed and no history rewrite.
6. `#119` EV3 remains open for the external consumer and Radar V35 review-ready
   fixture coverage (`TASK-251`); no trust uplift, new storage, authority,
   runtime dependency, actual workflow change, model call, secret or additional
   network/egress/telemetry beyond pinned actions and authorized project checks
   is introduced.

## Open Questions

None

## Prompt Notes

- Requirements: pure deterministic Markdown/JSON assurance projection over
  existing `#118` pending/context query results; exact field mapping/all-state
  coverage; projection-owned `--max-bytes` truncation/required-unknown
  preservation; explicit current facts only; no score/green/approval hiding;
  sanitization; bounded documented GitHub Actions exemplar with pinned actions/
  minimal permissions/retention/fresh observation/actual gate exits/failure
  separation; sanitized summary/projection versus leak-guarded exact-byte
  bundle; positive and injected-failure dogfood tests; docs/evidence/archive
  updates; no new CLI verb/contract version, storage or authority.
- Entities: assurance projection, current fact states, all obligation/required-
  predicate states and reasons, next steps, stable evidence references,
  required unknowns, projection truncation/omissions, untrusted text,
  required-check/gate outcome versus publish/export/inspection/upload outcome,
  sanitized summary versus exact-byte bundle, retention limit.
- Approach: add pure `assurance-projection.ts` over existing `pending` +
  `context` query results; add read-only composition/thin script reusing
  `queryEvidence` with the same current-file/root/filter behavior and a source
  cap high enough not to pre-truncate below the projection cap; keep `peritia`
  CLI and frozen `cli-contract-v1/v2` untouched because `ADR-0015` authorizes
  only the `SPEC-0223` verbs; put the exemplar as a documented example YAML
  under `docs/guides/examples/` (not a live workflow) with concrete check/gate/
  evidence/export/inspect/summary/upload/status steps and exercise the
  equivalent pipeline in isolated dogfood tests; update runtime archive
  allowlist for the new runtime script/typed module and record mechanical
  baseline test counts.
- Structure: `src/capabilities/evidence/assurance-projection.ts`;
  `scripts/lib/evidence-assurance.mjs`; `scripts/evidence-assurance.mjs`;
  `scripts/lib/evidence-assurance.test.mjs`;
  `docs/guides/examples/evidence-publishing.yml`; guide/CLI/architecture/
  diagrams/contracts/threat-model/analysis/evidence docs; release archive
  allowlist/tests; mechanical baseline tests (closure bookkeeping handles
  `docs/README.md`/milestone wording separately).
- Operations: implement pure projection/schema/rendering and tests first; add
  read-only composition/script with exact flags/exits and projection-owned cap;
  add CI exemplar and static/dogfood tests including all-state mapping, actual
  public CLI gate/evidence exits, separate-workspace export/inspect round-trip
  and injected upload failure; update archive closure/docs/status lines; run
  all declared gates and record exact model-free evidence/costs/latency/
  #116-style context/limits.
- Norms: match existing strict-TS pure/adapter/CLI patterns and exact docs
  wording; preserve historical evidence/specs/fixtures; no new runtime
  dependency; deterministic `LC_ALL=C`/ordered output; truthful observed-vs-
  unobserved wording; declare exact #116 host/platform/Node/version context and
  repetition or single-run limits.
- Safeguards: never trust artifact Markdown or worker receipts; treat all
  persisted Markdown/messages as untrusted data; sanitized summary/projection is
  best-effort redaction (not DLP) and exported bundle is leak-guarded exact-byte
  copy not re-sanitized; never expose secrets, raw logs, transcripts, source
  contents or absolute paths in summary/projection; never let upload failure
  hide check failure or upload success imply check success; wire summary/final
  status with `if: always()` and persisted outcome files/step outputs so failure
  paths are observed; no merge authority/approval/eligibility uplift; no model
  calls/secrets/additional egress beyond pinned actions and authorized project
  checks.
- Dependencies and coordination: implemented `SPEC-0189`/`SPEC-0190`/
  `SPEC-0191`/`SPEC-0209`/`SPEC-0223` are the behavioral prerequisites; `#121`
  semantics and `#122` CLI distribution remain coordination boundaries only;
  `TASK-251` owns the external consumer and Radar V35 review-ready slice.
- Tests: projection JSON/Markdown determinism/sanitization/all-state mapping/
  required-unknown cap/exit semantics/read-only snapshots; script flags/help/
  errors/no writes/no CLI contract drift/projection-owned cap; exemplar static
  permission/pin/no-secrets/no-PR-comment/no-additional-egress/retention/
  concrete steps/failure-separation checks; isolated dogfood with actual CLI
  gate/evidence exits, export/inspect round-trip, stale/tampered/unsupported/
  malicious/secret fixtures, simulated upload/publish failure versus required-
  check/gate failure; archive/boundary/type/lint/security/docs/evidence/spec
  gates.

## Results

Review remediation (fix commits): `required_checks` validates caller files,
installs pinned lockfile dependencies in an explicit setup step before running
a real repository required-check command, and passes a fresh job-observed
`--packet` with all enforced-gate arguments (documented caller inputs);
`evidence_publish` and `publish_summary` capture projection exits with guarded
`if node ...; then rc=0; else rc=$?; fi` invocations so Actions `bash -e`
cannot abort before preserving output/outcomes, treat only projection exit `2`
as failure, and resolve `CURRENT_FILE` absolutely before `cd`; the uploaded
summary preserves the explicit bundle state; projection compact observations
and Markdown expose the mapped receipt reference; the equivalent pipeline test
covers retained projection exit `1`.

Implemented the complete declared SPEC-0224 slice within the declared files
(no new `peritia` CLI verb/option/alias/help entry, no contract-version or
frozen fixture/digest change, no storage/schema dependency/trust uplift/merge
authority, no actual `.github/workflows` change and no model/paid draw):

- Pure projection/composition/script: strict-TS effect-free
  `src/capabilities/evidence/assurance-projection.ts` (schema
  `peritia/evidence-assurance-projection/1`, contract `1.0.0`, deterministic
  JSON key/section order, reused evidence-context shapes and sanitization/
  Markdown escaping helpers, merged deduplicated/sorted pending+context
  findings/diagnostics, all visible obligations plus `pending_obligations`,
  required predicates, verified/exceptions/counts/unknowns, explicit all-state
  mapping with no score/pass-rate/green/approved aggregate, projection-owned
  `--max-bytes` truncation with required-unknown preservation and explicit
  omitted/cap metadata), read-only `scripts/lib/evidence-assurance.mjs`
  (reuses `queryEvidence` pending/context with the same explicit-current/root/
  filter/error behavior and requests the context maximum source cap so the
  projection owns truncation) and thin `scripts/evidence-assurance.mjs` with
  exact flags/help/exits (0 empty merged findings, 1 non-empty including
  present-empty-store `missing_obligations` with emitted projection, 2 usage/
  read/parse error with no partial projection).
- CI exemplar and tests: `docs/guides/examples/evidence-publishing.yml`
  (fresh independent checkout, top-level `permissions: contents: read`,
  full-SHA pinned checkout/setup-node/upload-artifact, Node 24,
  `fetch-depth: 0`, `persist-credentials: false`, no `pull_request_target`/
  secrets/write permissions/PR comments/model calls/extra egress/private pdlc
  dependency; concrete `required_checks`, `evidence_publish`,
  `publish_summary`, `upload_artifacts`/`upload_outcome_record` and
  `publish_status` steps with `if: always()`, persisted job-local outcome
  files, pinned-lockfile dependency setup before required checks, caller-input
  validation and documented configuration, fresh job-observed required-check
  packet passed via `--packet`, fresh job-local
  `review packet --store-publish`/`evidence export`/`inspect-bundle --current`
  with absolute resolved current facts or explicit `bundle: not-produced`,
  sanitized projection summary preserving explicit bundle state, guarded
  nonzero projection exit capture for Actions `bash -e`, projection exit
  `2`-only failure handling (exit `1` findings retained), explicit
  `retention-days`, explicit sanitized/bundle upload paths and distinct
  required-check/gate versus projection/export/inspection/upload failure
  diagnostics); model-free dogfood/negative suite
  `scripts/lib/evidence-assurance.test.mjs` covering determinism, exact mapping
  (including compact observation receipt reference), merged findings/exit
  semantics, all explicit states/no aggregate hiding, projection-owned
  truncation/envelope-only for JSON+Markdown, untrusted Markdown/secret/
  absolute-path sanitization, read-only snapshots, usage/help/limit/
  malformed-current exits, actual public CLI gate/evidence exits,
  separate-workspace bundle export/inspect round-trip and tamper/unsupported/
  stale failures, CI exemplar static properties (setup install ordering, packet
  input, required gate arguments, caller-file validation, absolute current
  resolution, guarded projection invocation, exit-2-only projection failure,
  preserved bundle state) and injected pipeline failure separation plus
  retained projection exit `1` findings.
- Archive/docs closure: release archive runtime script/library/required-file
  allowlist and rationale plus mechanical baseline test counts/hashes updated
  for the new script/module/typed file; updated
  `contracts/evidence/README.md`, `docs/cli.md`,
  `docs/guides/evidence-lifecycle.md`, `docs/guides/release-archive.md`,
  `docs/security/threat-model.md` (R-09 and explicit projection/CI controls and
  residual risks), `docs/architecture.md`, `docs/diagrams/README.md`,
  `docs/analysis/evidence/discovery-and-handover.md`,
  `docs/analysis/evidence/lifecycle-inventory.md`,
  `docs/analysis/evidence/domain-context-map.md` current `#119` status lines
  (historical evidence preserved), and created
  `docs/evals/evidence-assurance.md` with exact model-free commands/results,
  output sizes, measured inference-free latency, positive/injected-failure
  observations, exemplar static dogfood results, #116-style context/limits and
  observed-vs-unobserved residual trust boundary; `docs/README.md` and
  milestone status remain separate closure bookkeeping.

Verification (exact observed commands/results on this commit tree, macOS arm64
Darwin 27.2.0, Apple M4 Max 14 logical CPUs, 36864 MiB memory, Node v24.22.3,
Git 2.56.1, TypeScript 7.0.2, isolated temp fixtures, model-free/$0):

- `node --test scripts/lib/evidence-assurance.test.mjs` -> exit 0, 12 tests,
  12 pass, 0 fail.
- `node --test scripts/lib/release-archive.test.mjs` -> exit 0, 16 tests, 16
  pass, 0 fail.
- `node --test scripts/lib/evidence-contract-typed.test.mjs
  scripts/lib/assurance-domain-typed.test.mjs
  scripts/lib/typescript-migration-rules.test.mjs` -> exit 0, 27 tests, 27
  pass, 0 fail (mechanical frozen-hash/count baseline updates for changed
  docs and new typed/script files only).
- `npx tsc --noEmit` -> exit 0 (TypeScript: No errors found).
- `npm run --silent lint:code` -> exit 0 (85 baseline findings, 0 new, 0 stale).
- `npm run --silent boundaries` -> exit 0 (182 modules, 587 dependencies, 0
  violations).
- `npm run --silent security:deps` -> exit 0 (1 runtime package, 296 dev-only,
  1 install-script entry; 0 errors).
- `node scripts/check-docs-assurance.mjs` -> exit 0 (7 documents, 2 SVG
  diagrams, 7 Mermaid blocks, 0 errors/warnings).
- `node scripts/check-catalog.mjs` -> exit 0 (20 checks, 4 profiles, 8
  intentional differences, 0 errors/warnings).
- `node scripts/check-evidence.mjs` -> exit 0 (6 documents, 0 errors/warnings).
- `node scripts/validate-skills.mjs --root skills` -> exit 0 (18 SKILL.md, all
  clear).
- `npm run --silent selftest` -> exit 0 (observed 799 lib tests, 90 bootstrap
  tests, 7 rust-luminary tests, 4 staleness tests and 11 typed tests all
  pass/0 fail, sensor parity 2/2 fixtures; the one unrelated activation lock
  concurrency flake observed on an earlier run passed on isolated rerun and the
  final full selftest run).
- `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0224-deterministic-assurance-projection-and-ci-publishing-exemplar.md --base HEAD~1`
  -> exit 0 (`contract holds`; run on the committed declared-file diff).

Limits: no live GitHub Actions run, retention enforcement, provider
authentication, external consumer (`TASK-251`)/Radar V35 coverage, Linux/
Windows behavior, signing/PKI/encryption/sandbox/DLP guarantee, trust uplift,
approval/eligibility or merge authority is claimed; exported bundle files
remain leak-guarded exact-byte copies with untrusted content and best-effort
redaction is not DLP; `#119` EV3 remains open.
