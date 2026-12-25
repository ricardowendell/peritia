# Peritia roadmap

The plan behind Peritia's releases (formerly `agent-skills`). It is a working document, not a policy: the
pipeline (`docs/pipeline.md`) governs how work runs; this page says what the work
is and in which order. A change of direction is a human decision, and the
releases themselves are the record of what shipped.

Status: **v2 program active** — issue #83 (`Capability M0`–`M11`) is the planning
spine, aligned by [`docs/strategy/v2/reconciliation.md`](strategy/v2/reconciliation.md).
The latest pdlc horizon **V2.34.0** (delivery harness and deterministic check execution; #135–#138; SPEC-0240–SPEC-0246 delivered; #135/#136/#137/#138 closed, horizon closed 2026-12-25, active policy slot kept on the closed horizon until a successor horizon policy commit, follow-up #139 parked; capabilities `pipeline`, `evidence`, `evals`)
was active on 2026-12-24 and closed on 2026-12-25. `V2.33.0` (contract, schema and semantic alignment; SPEC-0226–SPEC-0239 delivered; closed 2026-12-24; #106/#121; capabilities `pipeline`, `evidence`, `evals`)
closed on 2026-12-24. `V2.32.0` (portable evidence bundles and developer-facing assurance publishing; SPEC-0223/TASK-249, SPEC-0224/TASK-250 and SPEC-0225/TASK-251 delivered; closed 2026-12-22; #119; capabilities `pipeline`, `evidence`, `evals`)
closed on 2026-12-22. `V2.31.0` (quality enforcement and preview publication preparation; SPEC-0212–SPEC-0216, SPEC-0218, SPEC-0219, #91/#110/#111/#71/#102/#112) is closed on 2026-12-21. The
V2.31.0 preview release `v1.1.0-preview.1` was published as a prerelease on
2026-12-21 (tag `6c9defb`; archive 703,605 bytes SHA-256 `638068a3…`; see
[publication evidence](evals/preview-release-publication.md)). `V2.30.0` (codebase rehabilitation and engineering quality; SPEC-0207–SPEC-0211, #91/#110/#121/#122/#71/#102)
is closed on 2026-12-20.
`V2.29.0` (typed domain rehabilitation; SPEC-0197–SPEC-0206, #120/#121/#123 + minimal #114) is closed on 2026-12-20.
`V2.28.0` (engineering foundation; SPEC-0192–SPEC-0196, #91/#120/#122/#112) is closed on 2026-12-19.
`V2.27.0` (project-local evidence lifecycle and consumption; SPEC-0189–SPEC-0191, #117 EV1/#118 EV2)
is closed on 2026-12-19. `V2.26.0` (public docs and contributor
experience; SPEC-0186–SPEC-0188, #114 slice A/#115/#113) is closed on
2026-12-18. `V2.25.0` (portable
release readiness; SPEC-0184–SPEC-0185, #71/#110/#111/#116 first slices) is
closed. `V2.24.0` (security baseline and activation crash-safety;
SPEC-0181–SPEC-0183, #111/#109) is closed. `V2.23.0` (activation recovery
integrity and production check catalog/CI; SPEC-0179–SPEC-0180, #109/#110) is
closed. `V2.22.0`
(schema/typing inventory and schema-tooling evaluation; SPEC-0177–SPEC-0178,
#106/#108) is closed. `V2.21.0` (project-local activation
apply/rollback; SPEC-0176, #89/#69) is closed. `V2.20.0` (evidence integrity; SPEC-0173–SPEC-0175, #107;
SPEC-0172 init/doctor/docs, apply/tarball later) is closed. `V2.18.0`
(exploratory engineering; #92–#94,
#95 deferred, model-free with live/paid screens budget-gated) is closed.
`V2.16.0` (capability discovery and contextual
composition; #69/#89/#101, prioritizing hosts OpenCode -> GitHub Copilot CLI ->
Claude, plan-only) is closed. `V2.15.0` (adoption, onboarding and static capability
transparency; #100/#68/#101 static) is closed. `V2.14.0` (developer experience and intent capture;
#97–#99/#65 coordination) is closed. `V2.13.0` (narrow kernel and architecture boundary gate; #90/#91) is
closed; `V2.12.0`
(product clarity and technical foundations; H1,
#90 ARCH1 and product documentation) is closed; `V2.11.0` (evaluation and
read-only spec/bootstrap CLI; CLI2 #87 closed and CLI3 read-only #88, M0/M3) is
closed; `V2.10.0` (evidence and
review CLI; CLI1 #86, M5) is closed; `V2.8.0` verified implementation
contracts was closed (SPEC-0144–SPEC-0145),
`V2.7.0` CLI0 was closed, `V2.6.0` interactive discovery was closed and
`V2.5.0` closed the M3 readiness baseline; the legacy `V0.x` horizons are history: V0.12.0 and V0.13.0 shipped their skills
inside 1.0.0 and keep parked measurement drafts (SPEC-0117, SPEC-0118); the
V0.14.0 specs SPEC-0103/0114 are parked until a future horizon activates them.
1.0.0 itself shipped rust-luminary and experience-review as draft skills and
removed agentworks-harness, leaving 18 first-party skills.

History below is kept as record: 0.9.0 shipped the contract A/B against the
pinned MIT `datacontract-skills` with no behavioural separation, so no local
contract skill is justified and the official skills stay the route (pinned
`dc06664`). The scope model is `companion-skills.json` (scope + signal + pin +
evidence) and `skills.index.json` (first-party by domain). 0.8.0–0.8.3 released
on 2026-11-13; 0.7.x through 0.10.1 released on 2026-11-11..30 (see
`CHANGELOG.md`). The data-product program (#13–#21) stays deliberately deferred:
no release is assigned and #20/#21/#22 wait for a real consumer.

## Service outcomes (proposed prioritization lens)

The [service blueprint](product/service-blueprint.md) connects existing work to
consumer outcomes. Use it when grooming #83, without changing the active horizon
or issue priorities here: first useful result (#68, #69, #89); modular foundations
(#90–91, with the V2.12 architecture baseline and the first V2.13 kernel and
boundary-gate slice delivered and further kernel slices open); intent-to-verified-change
(#40, #42, #52, #88); exploration (#92–95); outcome evidence (#65); and a bounded
data vertical slice (#72–74). These are proposed outcome groupings, not
additional milestones or dispatch permission.

## Consumer-value progression (V2.34.0 closed 2026-12-25, activated 2026-12-24; V2.33.0 closed 2026-12-24, activated 2026-12-23; V2.32.0 delivered/closed 2026-12-22, activated 2026-12-21)

Following the delivered V2.12/V2.13 foundation and the product/service baseline
(PR #96), the agreed consumer-value order is:

1. **Developer experience and intent capture — #97–#99.** Micro-decision-first
   `find-blind-spots`, proposal-only capture/handoff (persistent draft/apply
   stays open under #98/#88), and model-free DX protocol/tasks/transcript checks
   with maintainer dogfooding; a small shared #65-compatible evaluation/
   promotion slice precedes the DX and outcome evaluations. The proposed first
   horizon `V2.14.0` packages `SPEC-0157` → `SPEC-0158` → `SPEC-0159` →
   `SPEC-0160` in that dependency order.
2. **Adoption and onboarding — #100 + #68**, with the static half of #101
   (availability vs evidence maturity, canonical value-sheet/map links, claim
   checks) alongside; contextual profiles/activation remain dependent on the
   #68 trial evidence. `V2.15.0` (closed 2026-12-17) packaged `SPEC-0161`
   (#101 static), `SPEC-0162` (#68 trial, decision: retain manual symlink) and
   `SPEC-0163` (#100 onboarding, depends on `SPEC-0162`), prioritizing OpenCode
   -> GitHub Copilot CLI -> Claude.
3. **Capability discovery and contextual composition — #101 + #69 + #89.**
   #69 resolver follows #68 evidence; #89 targets the selected backend and #69
   resolver, with #70 native adapters conditional/later; no profile is built
   before backend/consumer evidence. `V2.16.0` (closed 2026-12-17) packaged
   `SPEC-0164` (Capability profile model + pure deterministic resolver) then
   `SPEC-0165` (read-only CLI discovery/doctor/activation plan); plan-only, no
   apply in this horizon, priority hosts OpenCode -> GitHub Copilot CLI ->
   Claude.
4. **Verified engineering — #102 + #42 + #52.** The minimal #65-compatible
   protocol slice is reused by #102's first end-to-end journey; #42 starts with
   a bounded architecture-assurance slice using existing audit skills and the
   V2.13 dependency-cruiser gate (full EKC #53/#54 remains deferred); #52
   precedes exploratory disposition/promotion (#94). `V2.17.0` (closed
   2026-12-17) packaged `SPEC-0167` (#42 assurance skills/gate evidence) and
   `SPEC-0168` (#52 gate lifecycle + unapplied proposal) in parallel, then
   `SPEC-0166` (#102 journey protocol + model-free E1 walkthrough, depends on
   `SPEC-0167`); live baseline-vs-Peritia model screens stay budget-gated.
5. **Exploratory engineering — #92–#95.** #92 aligns exploration routing with
   #97 vocabulary; #93/#94/#95 follow their dependencies (#65 protocol, #25,
   #52) and explicit budget/consumer evidence. `V2.18.0` (closed 2026-12-17)
   packaged `SPEC-0169` (#92 routing), then `SPEC-0170` (#93 experiment
   contract/pure verifier) and `SPEC-0171` (#94 disposition/promotion protocol)
   in parallel; #95 live/comparative evaluation remains deferred until #92–#94
   delivery plus an authorized consumer/budget. Model-free only; no new skill,
   runner, duplicate store or paid draw.
6. **Installation and distribution experience (ongoing progression).** `V2.19.0`
   (closed 2026-12-17) packaged `SPEC-0172` first-run UX + docs: top-level
   `peritia init` compact profile writer and project-focused read-only
   `peritia doctor`, safe README/getting-started/CLI/capability claims and
   transparency checks. Later slices remain queued after evidence integrity:
   authorized project-local apply/rollback, GitHub release tarball distribution
   (npm/npx later), host adapters (#70); Node 24+ baseline and existing
   read-only/manual limits preserved.
7. **Evidence integrity — #107 (V2.20.0 closed 2026-12-17).** Packaged
   `SPEC-0173` enforced review boundary/provenance/authority (ADR-0009),
   `SPEC-0175` collector path/read/effect hardening, and `SPEC-0174` (depends
   on 0173) relevant evidence binding + schema/lineage parity; the schema/
   typing inventory for other evidence families is a #106 deliverable.
   Model-free; no PKI/sandbox/new dependency/schema migration/paid draw.
8. **Project-local activation apply/rollback — #89/#69 (V2.21.0 closed 2026-12-18).**
   `SPEC-0176` adds explicit authorized `peritia activation apply` (exact plan
   digest + `--yes`, preimage backup, atomic project-local native symlinks,
   apply receipt, idempotence, auto-restore) and `peritia activation rollback`
   (postimage verification, restore/remove only applied managed targets, drift
   refusal), no global mutation/installer/registry/tarball/npm/runtime
   dependency. #71 tarball and #70 adapters remain queued.
9. **Architecture/schema typing — #106 + #108 (V2.22.0 closed 2026-12-18).** `SPEC-0177`
   inventories all published evidence/contract families, validators/owners,
   types/schemas/gaps and proposed ownership/compatibility policy (#106 first
   slice); `SPEC-0178` (depends 0177) runs the isolated model-free A/B/C schema
   tooling and canonical JSON/JCS evaluation with frozen fixtures, measurements,
   decision matrix and draft ADR recommendation (#108). No dependency adoption/
   normative contract/schema migration/package/CI/policy change; optional
   dependency mini-spikes deferred; #71/#70 and existing remainders stay queued/
   conditional/budget-gated.
10. **Activation recovery integrity and production check catalog/CI — #109 +
    #110 (V2.23.0 closed 2026-12-18).** `SPEC-0179` reproduces the compensation-failure
    defect, adds pure observed recovery classification and truthful
    verified-restoration vs `recovery-required` reporting for failed apply/
    rollback with v1 compatibility and no overwrite of unmanaged entries (#109
    slices A–B); `SPEC-0180` adds one authoritative static model-free check
    catalog/parity validator, mandatory CI typecheck/catalog validation and
    NUL-safe explicit-base changed-spec enforcement with negative/positive
    fixtures (#110 slice 1). No durable journal/locks/recovery CLI, new
    runner/dependency/lockfile, extra CI jobs/security/coverage ratchets,
    policy change or tag; both first slices shipped and were independently
    reviewed. #109 C–E, #110 follow-ups, #111–#116, #117–#119, TASK-202/203/204,
    #71/#70 and remainders stay queued/conditional/budget-gated.
11. **Security baseline and activation crash-safety — #111 + #109 (V2.24.0
    closed 2026-12-18).** `SPEC-0181` documents the threat model/risk register and honest
    SECURITY policy, hardens the workflow with minimal permissions/verified
    immutable action pins/fork-safe no-secret handling and adds a pure
    workflow-security validator with negative fixtures plus the dev-dependency
    supply-chain inventory/policy (#111 first slice). `SPEC-0182` adds a
    bounded durable activation transaction journal/preimage ordering,
    fsync/atomic-rename decision, prior rollback ownership protection,
    existing-CLI apply refusal/rollback reconciliation/repeated recovery,
    v1-compatible version refusal, read-only doctor recovery status, V2.23
    fidelity fixes and runbook/state diagrams (#109 slices C+E). `SPEC-0183`
    adds a cooperative per-project exclusive lock/stale-lock safety, immediate
    path-chain/target revalidation/no-clobber and race hardening with
    real-subprocess tests (#109 slice D). No new dependency/lockfile, GitHub
    admin/security-setting change, new CI job/credential/scanner, DB/daemon/
    network/global lock, sandbox/PKI claim, global mutation, policy/CI change,
    paid draw or tag; all three slices shipped and were independently reviewed
    after fix rounds caught recovery/journal/doctor/concurrency defects.
    Remaining #110/#111/#112, TASK-203/204, #117–#119, #113–#116, #71/#70 and
    gated remainders stay queued.
12. **Portable release readiness — #71 + #110 + #111 + #116 (V2.25.0 closed 2026-12-18).**
    `SPEC-0184` adds a deterministic Node-builtins-only release archive from an
    explicit runtime allowlist, manifest/SHA-256 checksums and normalized safe
    tar-gzip; fail-closed artifact-security/tamper/path/format validation;
    clean-consumer smoke from extracted archive and fresh no-dev-deps checkout
    (isolated HOME/project, public peritia entrypoints, init/doctor/plan/apply/
    rollback, standalone skill copy, copy/symlink, upgrade/rollback/version
    refusal); only `release:check` script addition with mandatory validate-job
    integration and check-catalog parity; and tag-triggered `v*`
    `.github/workflows/release.yml` verifying tag/package/CHANGELOG and
    uploading archive/checksum/CHANGELOG notes to a **draft** GitHub Release
    via `GITHUB_TOKEN`/gh for human publication (#71/#110 consumer smoke/#111
    release-artifact security first slices). `SPEC-0185` (depends 0184) defines
    one model-free quality-attribute baseline protocol over existing commands
    and records measured raw samples/p50/p95 baselines for CLI/archive/
    activation/compatibility/resources/developer-feedback/reliability with a
    deterministic validation test and advisory-only budgets (#116 first slice).
    No npm/registry/global installer/binaries/typed-core replacement/signing-
    PKI/attestation, new deps/lockfile/runner/framework/dashboard, repository
    secrets, auto-tag/version bump/auto-publish, new CI job beyond release
    workflow, docs-pipeline policy change, paid/model/network draw or tag; both
    slices shipped and were independently reviewed after fix rounds caught
    archive allowlist/decompression/mode/boundary/doc and baseline count/drift
    issues. Draft workflow/live publish/admin protection remain unobserved.
    #113/#115/#114, remaining #110/#111/#112, TASK-203/204, #117–#119, remaining
    #71/#70 and gated remainders stay queued.
13. **Public docs and contributor experience — #114 slice A + #115 + #113
    (V2.26.0 closed 2026-12-18; SPEC-0186–SPEC-0188 shipped).** `SPEC-0186` delivered canonical baseline diagrams
    D1 editable accessible product-model SVG, D2 system context, D3 actual
    component architecture and D5 evidence lifecycle Mermaid, registry with
    owner/source/status/current-vs-proposed/model-ADR-test/regeneration/review
    trigger, minimal README/owner links, truthful V2.18/V2.21 service-blueprint
    drift fixes, and pure dependency-free docs-assurance checks (`docs:check`
    required validate-job step/catalog parity 15 checks/4 profiles) for
    links/anchors/registry/SVG/Mermaid/claim fixtures (#114 slice A).
    `SPEC-0187` (depends 0186) reorganized CONTRIBUTING around actual
    commands/clean-checkout/TDD-contract-PR practice/contributor paths, kept
    AGENTS a short router separating external contributors from internal
    governed workflow, and added SUPPORT/CODE_OF_CONDUCT/GitHub issue+PR
    templates with honest solo-maintainer routes/no invented contacts-SLA/no
    secrets/no CODEOWNERS (#115). `SPEC-0188` (depends 0186+0187) implemented a
    concise accessible README landing page with tagline/actual badges/no
    released-version claim/four outcomes/D1 link/verified Try-it snippets/
    compact capability map/honest evidence-limits/Diataxis navigation,
    relocated detailed history/reference to canonical owners
    (`docs/guides/getting-started.md`, `docs/guides/use-cases/README.md`,
    `docs/guides/release-archive.md`, `docs/cli.md`, `docs/capabilities.md`,
    `docs/roadmap.md`) with backlinks/provenance, fixed stale V2.18/V2.21/CLI4/
    availability contradictions, and recorded before/after
    findability/snippet/render evidence in
    [`evals/readme-information-architecture.md`](evals/readme-information-architecture.md)
    (#113). The former README delivered-horizons history ledger is preserved
    here rather than duplicated on the landing page. `docs/README.md` current-
    state/owner-map navigation and stale CLI availability wording were updated
    in V2.26.0 closure bookkeeping. No docs
    site/framework/renderer/dependencies/lockfile, D4/D6–D11,
    architecture/ADR/code/CLI/contract/schema/activation/eval-harness behavior
    change, new policy layer/agents/private-PDLC requirement, invented
    contact/SLA/release-version/production claim, history rewrite, global
    mutation, paid draw or tag; remaining #114/#110/#111/#112, TASK-203/204,
    #117–#119, remaining #71/#70 and gated remainders stay queued.

14. **Project-local evidence lifecycle and consumption — #117 EV1 + #118 EV2
    (V2.27.0 closed 2026-12-19; SPEC-0189–SPEC-0191 shipped, EV3 #119 queued).** `SPEC-0189`
    (TASK-215; #117 EV1-A) delivers the truthful producer/consumer evidence
    inventory, accepted ADR-0010 (`.peritia/profile.json` tracked config vs
    ignored operational `.peritia/{evidence,reports,state,cache}` and separate
    `.peritia/activation`, deterministic root/Git tracking/safety policy,
    immutability/exact-byte-vs-canonical digest/conflict/recovery, no trust
    uplift/ADR-0009 preservation, lifecycle/retention/dry-run explicit approval/
    no auto-GC/non-destructive migration and alternatives), and pure effect-free
    strict-TS `src/capabilities/evidence/store.ts` root/scope/path contract with
    fixtures/tests. `SPEC-0190` (TASK-216; #117 EV1-B; depends 0189) delivers
    the thin shared pure/effect store adapter (put/get/list/resolve, atomic
    no-clobber immutable publication, bounded reads/list, exact/canonical
    digest, conflict/corrupt/missing/incomplete/unsupported handling,
    permissions/ENOSPC/symlink-traversal/unmanaged safety, concurrency/
    interruption recovery, filesystem-authoritative no DB/CAS/index,
    explicit-approval cleanup/migration/gitignore plans protecting pinned/
    referenced/active/legacy/unmanaged with zero-write refusal and idempotent
    rule-preserving gitignore/non-destructive migration), collector managed
    operational-state exclusion preventing self-invalidation while relevant
    inputs still invalidate and #107/enforced fixtures stay green, opt-in
    ReviewPacket producer publication + ReviewGate stored-packet consumption
    through the shared adapter preserving default outputs/exits/authority/fresh
    observation/no trust uplift, one temp-project implementation-to-review
    journey, CLI docs/help/parity tests, D5/threat-model/inventory updates and
    measured #116-protocol overhead. `SPEC-0191` (TASK-217; #118 EV2; depends
    0190) delivers pure strict-TS discovery/assurance-query/bounded-context
    projections/rendering (catalog/status/list/show/explain/pending/context,
    bidirectional explain/ineligibility, pending obligations with manual
    confirmed binding/no invented authorization, bounded context preserving
    unknowns/excluding raw logs-sensitive source-arbitrary instructions/
    untrusted Markdown), additive read-only `peritia evidence status|list|show|
    explain|pending|context` preserving existing run/audit/unsupported-verb
    behavior and no writes/implicit execution/schema duplication, explicit/
    observed subject/policy/authority with historical valid never current
    eligible and query status never enforced allow, deterministic JSON/Markdown/
    exit semantics, negative/positive fixtures proving no false verification/
    enforced allow, implementation/review skill integration preserving
    standalone/manual/independent reviewer re-observation, consumer guide/
    analysis/CLI/D5/threat-model/README link and exact evidence with one
    interrupted-resumed fixture story and #116-protocol before/after
    measurements. No DB/vector/graph/daemon/hosted dashboard/MCP/embeddings/LLM
    verdict/autonomous planning/query DSL/new runner/mandatory runtime/deps/
    lockfile/package scripts/CI/policy/agents/release workflow/tag/schema-
    authority-default behavior change/trust uplift/silent scattered fallback/
    auto-GC-deletion/history rewrite/global-real mutation/paid draw; #119 EV3
    bundles/export stays queued next.

15. **Engineering foundation — #91 + #120 + #122 + #112 (V2.28.0 closed
     2026-12-19; SPEC-0192–SPEC-0196 shipped).** Rules/decisions/characterization/
     assessment only; no bulk migration/refactor. `SPEC-0192` (TASK-218; #91)
     wrote TypeScript migration rules, maintained/legacy/exception inventory and
     verified tsconfig/CI/catalog/dependency-cruiser facts with model-free
     guardrail fixtures (actual config/CI/catalog/depcruise checks, pinned local
     tsc positive/negative fixtures, native Node 24 `.ts`, dependency-cruiser
     positive + 6 negative boundary fixtures) and architecture/CONTRIBUTING
     links (6 files); follow-up `f7dd35b`/`3b4ad83` made the guardrail tolerant
     of additive slices. `SPEC-0193` (TASK-219; #120 slice 1) froze
     activation.ts (3,561 lines/97 exports) + activation-io.mjs (3,874/10)
     export/caller/dependency/v1 wire/digest/authority/state/failure-seam
     characterization, fixture (SHA-256 `c44c5eda…`), 8 isolated temp/read-only/
     fault tests and bounded #116 timing baseline/coverage gaps (5 files; no
     production edit). `SPEC-0194` (TASK-220; #122 slices 1 + decision) froze
     current bin/peritia.mjs contract in deterministic `cli-contract-v1`
     fixture/tests (1,126 lines/43 help; 12 golden cases incl empty-value quirk,
     37 parity cases over 19 scripts with union 22 targets) and recorded
     accepted human-approved ADR-0011: Commander 15.1.0 exact-pinned runtime
     dependency confined to src/cli, self-contained allowlisted archive closure/
     LICENSE/provenance preserving offline zero-install, rejected alternatives/
     rollback/update policy (7 files; no dependency/code change). `SPEC-0195`
     (TASK-221; #122 slices 2–3) delivered strict-TS src/cli Commander pilot for
     capability list/show/doctor, thin bin routing preserving unmodified golden
     contract/other commands, CLI-only Commander dependency-cruiser confinement,
     native-control tests, exact commander@15.1.0 dependency/lock, allowlisted
     9-file archive closure with license/provenance/tamper/negative tests and
     deterministic byte-identical rebuild (633,078 bytes, SHA-256
     `9f83433b…`), 17-check offline extracted-archive + runtime-only checkout
     smoke, check-catalog parity/docs and truthful runtime-dependency docs/
     evidence (26 files). `SPEC-0196` (TASK-222; #112 read-only assessment)
     delivered reproducible baseline graph/inventory (139 modules/412 deps/0
     cycles, 130 production modules, 10 boundary rules, 3 debt modules/4 edges,
     2,451 tracked files, 85 tracked tests + 2 unwired standalone, 514 evals
     files = 17 cases + 493 fixtures + 4 inputs), public surfaces/seams/
     effect-authority boundaries, cohesion/history/coupling/cost evidence,
     explicit defects/risks/tradeoffs/speculation, DR-1..DR-13 register, doc/
     ADR/rules/CONTRIBUTING/AGENTS/glossary/reviewer reconciliation, staged
     unapproved roadmap for #120/#122/#121/#123/#114/#110/#111/#71/#70/#102,
     six measurable quality-attribute scenarios and truthful partial/unknown/
     unsupported readiness matrix (no self-certification/production readiness/
     green-CI claim) with exact evidence and minimal architecture link (5
     files). Reviewer rejection rounds fixed fixture/inventory/claim/base/
     coverage/validator/assessment issues. No bulk rewrite/full CLI migration/
     activation extraction/evidence-domain consolidation/refactor/D4-D8 diagram
     publication/property-mutation program/new runtime dependency beyond
     ADR-0011/scripts/CI/bundler/policy/schema-authority-default behavior/global
     mutation/paid draw/tag; #119 EV3/#120 slices 2–4/#121/#123/#114/#110/#111/
     #71/#70 and gated remainders stay queued.



16. **Typed domain rehabilitation — #120 + #121 + #123 (+ minimal #114) (V2.29.0 closed
    2026-12-20; SPEC-0197–SPEC-0206 shipped).** Decompose activation into pure strict-TS modules
    behind a compatibility barrel, migrate activation effects to typed adapters
    and prove parity with an independent differential/fault/latency oracle
    (#120 slices 2–4); map the evidence/assurance domain context; freeze and
    extract the pure typed evidence contract; migrate assurance/review-gate/
    implementation-receipt pure predicates, collector/store IO adapters and prove
    the real implementation-to-review/resumed-agent journey with direct-versus-
    stored equivalence and cost evidence (#121 slices A–D); introduce deterministic
    property invariants with exact-pinned dev-only `fast-check@5.0.1` and manual
    seeded-mutation controls, extend properties to storage and publish targeted
    survivor/exclusion evidence with optional exact-pinned `@stryker-mutator/core@10.2.0`
    dev-only evaluation/no automatic adoption (#123 slices 1–3); refresh minimal
    canonical D3/D4/D5/D6/D8 diagrams/registry/assurance (#114). No bulk rewrite,
    runtime dependency beyond ADR-0011, schema/format/authority/behavior change,
    mandatory mutation gate, new CI/package scripts, D7/D9/D10/D11 publication,
    global mutation, paid draw or tag; #119 EV3/remaining slices/deferred and
    gated remainders stay queued.

17. **Codebase rehabilitation and engineering quality — #91 + #110 + #121 + #122 + #71/#102 (V2.30.0 closed
    2026-12-20; SPEC-0207–SPEC-0211 shipped).** Wire both previously undiscovered standalone test
    suites and add recursive `src/**/*.test.ts` discovery with failing-typed-test
    evidence and catalog parity (#91/#110); decompose evidence `context.ts` into
    pure strict-TS modules behind a compatibility barrel with a receipt-versus-
    review-gate equivalence record (#121 follow-up); migrate the read-only evidence
    CLI family to typed Commander definitions/handlers preserving frozen
    `cli-contract-v1` and documenting capability-pilot retirement criteria (#122);
    evaluate Biome/Oxlint/ESLint/baseline read-only against frozen measured
    criteria with no adoption (#91/#110); and verify preview-release readiness plus
    extracted-artifact dogfood with a human-gated tag/publish runbook (#71/#102).
    Delivered 55 declared file scopes across five specs with scope amendments
    `1b9254e`/`c9741aa` and baseline fix `1d4f2aa`; independent reviews fixed
    counts/citations/links/archive-measurement/cleanup/guidance. Final gates:
    full lib 742/742, typed 11/11, eval-lab 575/575, bootstrap 90/90, tsc clean,
    boundaries 172 modules/556 deps/0, docs-assurance 7/2/7/0, catalog 18/4/7,
    evidence 6/0/0, skills 18, eval 137, smoke 17 ok, archive 694,052 bytes SHA
    `3028e188…`; activation `d5a10f6` CI `50614538454` green, 14 later commits
    unpushed. No adoption/dependency/bulk rewrite/schema-storage-authority-CLI-
    contract change, version bump, tag or release publication; `store.ts`
    decomposition, remaining CLI families, #119 EV3/#123/#114/#110/#111/#71/#70
    and gated remainders stay queued.
18. **Quality enforcement and preview publication preparation — #91 + #110 + #111 + #71 + #102 + #112 (V2.31.0 closed
    2026-12-21; SPEC-0212–SPEC-0216, SPEC-0218, SPEC-0219).** Enforced the
    approved quality bar and prepared the next preview release: exact-pinned
    dev-only type-aware Oxlint with lint-only rules, reassessed baseline and
    mandatory package/CI/catalog gate (#91/#110); Linux-only parallel CI jobs
    with fail-closed `validate` aggregate and no macOS runner (#110); offline
    dependency/lockfile baseline and bounded advisory snapshot with no
    clean-bill/admin claim (#111); atomic enforced-review authority/eligibility
    repair under the recorded one-time human-review bootstrap (SPEC-0218;
    paused design records SPEC-0217/SPEC-0220); final `1.1.0-preview.1` C/E
    evidence refresh and human-gated runbook (SPEC-0219; archive 703,565 bytes
    SHA `819b6ef0…`, 269 manifest/270 tar; prior measurements historical);
    docs-only readiness reconciliation (SPEC-0216). Final gates: selftest
    1,457 pass, boundaries 175/567/0, docs-assurance 7/2/7/0, catalog 20/4/8,
    evidence 6/0/0, smoke 17 ok. No runtime dependency, archive-contract,
    schema, admin, scanner/SBOM/PKI, tag/draft/publication, live CI on latest
    local commits, external migration/outcome or paid draw is claimed; local
    commits remain unpushed pending explicit authorization.
19. **Portable evidence bundles and developer-facing assurance publishing — #119 (V2.32.0 activated
    2026-12-21, closed 2026-12-22; SPEC-0223/TASK-249, SPEC-0224/TASK-250 and SPEC-0225/TASK-251 delivered).** Define the versioned directory bundle manifest, explicit allowlisted export and read-only inspection reusing the existing project-local store, read-only queries and portable contracts under the additive ADR-0015 `cli-contract-v2` decision, deterministic Markdown/JSON assurance projection over #118 queries with a bounded documented CI publishing exemplar/dogfood, and a deterministic cross-repo review-ready projection with a model-free external-side consumer round-trip on a temp-only copy of pinned `sas-to-dbx-accelerator`; preserve original provenance, digest domains, omissions, unknowns and assessment-vs-enforced labels with no trust uplift, silent rehash, new storage, import authority, authority uplift or merge authority. Live Ordito/`#105` native integration remains explicitly unverified; no namespace migration or paid/model draw is included.
These groupings are proposed prioritization, not dispatch permission; horizons
activate only through the policy block in `docs/pipeline.md`.

## Release horizons (2026-11-27)

The repository now runs with pdlc release horizons. The catalog is
[`milestones/`](milestones/README.md); the policy block in `docs/pipeline.md`
makes one horizon active, and a ready spec for a later horizon is visible in
`plan` but never dispatched. This section is the order for the open issues; the
0.9.x tables below are history, not the current queue.

| Horizon | Issues | Claim |
| --- | --- | --- |
| **V0.10.0** (released) | #27, #26, #28 conditional, #29 | an obligation oracle checks a prose rewrite; controlled language is adopted only on measured cost; a bounded decision contract is frozen before any model |
| **V0.11.0** (absorbed by 0.10.0) | #24 | a correction becomes one cited proposal for an existing target, with no second store |
| **V0.12.0** (shipped in 1.0.0) | #10, #8 | experience-review (SPEC-0038) shipped; visual planning (SPEC-0036) and measurement (SPEC-0117) remain |
| **V0.13.0** (shipped in 1.0.0) | #34 | rust-luminary (SPEC-0116) shipped; measurement (SPEC-0118) remains |
| **V0.14.0** (parked) | `TASK-133`, `TASK-132` | the bootstrap carries only what was decided, and every gate justifies its cost or is narrowed |
| **V0.15.0** | #9, #25 | framing and executable divergence are adopted only if they beat the existing composition |
| **V2.0.0** (shipped) | #37, #65, #36, #29, #56 | evidence vocabulary, portable contract, model-free economics audit, Rust scan fix and bounded language spike; frozen harness untouched |
| **V2.1.0** (shipped) | #38 | portable review packet and fail-closed gate; review-code integration without schema change |
| **V2.2.0** (shipped) | #49 | read-only bootstrap observation and plan-only vertical slice |
| **V2.3.0** (shipped) | #50 | progressive documentation and risk-aware bootstrap readiness |
| **V2.4.0** (shipped) | #51, #35 | M2 completion: bounded apply, operational foundations and Rust profile |
| **V2.5.0** (closed) | #40, #32 | M3 readiness baseline: exact file scope and deterministic spec contract/readiness; later decision/implementation slices deferred |
| **V2.6.0** (closed) | #40, #65 coordination | interactive engineering discovery: adaptive find-blind-spots, progressive domain modeling and model-free scripted/dogfooding protocol (SPEC-0140–SPEC-0142 shipped) |
| **V2.7.0** (closed) | #85 | composable CLI foundation: local dependency-free `peritia` entry point for eval list/check and skill lint with argv forwarding, parity and documented inventory/migration (SPEC-0143 shipped) |
| **V2.8.0** (closed) | #39 | verified implementation contracts: deterministic implementation prompt contract and evidence-bound receipt with REASONS/obligation conservation, exact scope, exceptions and honest closeout (SPEC-0144–SPEC-0145 shipped) |
| **V2.9.0** (closed) | #40 | decision integrity and verified specification formalization: DecisionRecord/glossary provenance, atomic ADR supersession, narrow persistent DecisionFrontier/readiness blockers and confirmed domain projection (SPEC-0146–SPEC-0148 shipped) |
| **V2.10.0** (closed) | #86 | evidence and review CLI: local Peritia CLI dispatch for review packet/gate and evidence run/audit over existing contracts, preserving legacy behavior and distinguishing assessment from explicit gate (SPEC-0149 shipped) |
| **V2.11.0** (closed) | #87, #88 | evaluation and read-only spec/bootstrap CLI: `eval run/compare/inspect/economics` plus eight read-only spec/implementation/decision/domain/bootstrap inspection commands over existing scripts, preserving legacy behavior, explicit paid boundaries and read-only parity (SPEC-0150–SPEC-0151 shipped; #87 closed, #88 read-only slice shipped, authority deferred) |
| **V2.12.0** (closed) | #90, #83 | product clarity and technical foundations (H1): reproducible modular-core inventory/normative architecture/ADR-0007/migration protocol, bounded Node 24 native strict TypeScript tooling probe on `tdd-signature`, and consumer-oriented README/static capability value sheets with documentation drift fixes (SPEC-0152–SPEC-0154 shipped; #90 closed) |
| **V2.13.0** (closed) | #90, #91 | narrow pure kernel and architecture boundary gate: pinned dependency-cruiser invariants with explicit baseline exceptions and lint/CI/hook wiring, then neutral Markdown/frontmatter parser extraction into `src/kernel/contracts` behind a legacy wrapper with parity, purity and import-budget evidence (SPEC-0155–SPEC-0156 shipped; #91 groundwork delivered) |
| **V2.14.0** (closed) | #97, #98, #99, #65 coordination | developer experience and intent capture: micro-decision-first find-blind-spots, proposal-only capture/handoff, minimal shared evaluation/promotion protocol slice and model-free discovery DX evaluation protocol/rubric/dogfooding (SPEC-0157–SPEC-0160 shipped; #97/#99 model-free and #65 slice delivered; #98 persistence/#99 live comparison/#65 remainder open) |
| **V2.15.0** (closed) | #100, #68, #101 (static), #69/#89 coordination | adoption/onboarding and static capability transparency: per-Engineering-capability claim fields with availability vs evidence maturity and a claim check, cross-harness activation trials (manual/Skillshare/Vercel Skills) on OpenCode -> GitHub Copilot CLI -> Claude, and measured existing-repo onboarding with `find-blind-spots` (SPEC-0161–SPEC-0163 shipped; #68 trial chose manual baseline, #100 delivered, #101 static delivered with resolver/CLI stage open under #69/#89) |

| **V2.16.0** (closed) | #69, #89, #101, #68/#100 evidence | capability discovery and contextual composition: declarative Capability profile model and deterministic pure resolver with explicit native priority-host roots and state/gate separation, then read-only CLI capability list/show/doctor and activation plan with truthful static availability claims (SPEC-0164–SPEC-0165 shipped; #101 static/read-only discovery delivered, #69/#89 apply/sync and remaining profile work open) |

| **V2.17.0** (closed) | #42, #52, #102, #65 coordination | verified engineering: bounded architecture/documentation assurance using existing audit skills and dependency-cruiser gate, evolutionary gate lifecycle with an unapplied Peritia proposal, and frozen ambiguous-feature journey protocol plus model-free E1 walkthrough; live model screens budget-gated (SPEC-0166–SPEC-0168 shipped; #42 broader/EKC, #52 applied evolution and #102 live outcome screens remain open) |

| **V2.18.0** (closed) | #92, #93, #94, #95 deferred | exploratory engineering: minimal exploratory activity contracts/adaptive routing, portable experiment contract with pure model-free structural verifier, and explicit exploration disposition/promotion protocol; no new skill/runner/duplicate store/runtime dependency/live paid screen/policy mutation/tag (SPEC-0169–SPEC-0171 shipped; #95 deferred) |

| **V2.19.0** (closed) | #89/#100/#71/#101 coordination | installation experience: explicit `peritia init` and project-focused read-only `peritia doctor`, refreshed README/getting-started/CLI/capability docs and transparency checks; no apply/symlink writes, global mutation, installer, tarball/npm/registry or runtime dependency (SPEC-0172 shipped) |

| **V2.20.0** (closed) | #107; #106 coordination | evidence integrity: explicit enforced review boundary/provenance/authority (ADR-0009), relevant evidence binding + schema/lineage parity, collector path/read/effect hardening; no PKI/sandbox/new dependency/schema migration/frozen-artifact rewrite/paid draw/tag (SPEC-0173–SPEC-0175 shipped) |

| **V2.21.0** (closed) | #89/#69; #106/#108 coordination | project-local activation apply/rollback: exact plan digest + --yes, preimage backup, project-local native symlinks, apply receipt, idempotence, auto-restore, drift-refusing rollback; no global mutation/installer/registry/tarball/npm/#70/runtime dependency/shell/model/paid draw/tag (SPEC-0176 shipped) |

| **V2.22.0** (closed) | #106, #108 | evidence schema/typing inventory and compatibility ownership policy, then isolated model-free schema-tooling A/B/C + canonical JSON/JCS spike with measured decision matrix/draft ADR; no adoption/dependency/contract/schema migration/package/CI/policy/tag (SPEC-0177–SPEC-0178 shipped; no adoption) |
| **V2.23.0** (closed) | #109, #110 | activation failure recovery observes actual post-compensation state and reports verified restoration vs recovery-required without false reversion claims, plus one static model-free check catalog/parity validator with mandatory CI typecheck/catalog and NUL-safe changed-spec enforcement; no journal/locks/recovery CLI/new runner/dependency/lockfile/extra CI jobs/security/coverage ratchets/policy/tag (SPEC-0179–SPEC-0180 shipped; #109/#110 follow-ups remain open) |
| **V2.24.0** (closed) | #111, #109 | security baseline (threat model/SECURITY policy/workflow minimal permissions+immutable pins/no fork secrets/pure validator/supply-chain inventory; #111 first slice) plus activation durable journal/preimage+fsync decision/CLI refusal+rollback reconciliation/doctor recovery status/runbook+diagrams/fidelity fixes (#109 C+E) and cooperative project lock/stale-lock safety/path-target revalidation/no-clobber/race hardening (#109 D); no new deps/DB/daemon/network/global lock/admin change/sandbox/PKI/global mutation/policy/CI/paid draw/tag (SPEC-0181–SPEC-0183 shipped; #111/#109 follow-ups remain open) |
| **V2.25.0** (closed) | #71, #110, #111, #116 | portable release archive/allowlist/import closure/manifest/checksums/artifact-security verification with clean-consumer smoke, mandatory validate-job release check/catalog parity and tag-triggered draft GitHub Release workflow for human publication (#71/#110/#111 first slices), plus model-free quality-attribute baseline protocol/measured raw-sample baselines/validation test/advisory budgets (#116 first slice); no npm/registry/installer/binaries/typed-core replacement/signing-PKI/auto-publish/new deps/runner/framework/policy/CI/paid draw/tag (SPEC-0184–SPEC-0185 shipped; draft workflow/live publish unobserved) |
| **V2.26.0** (closed) | #114, #115, #113 | public docs and contributor experience: baseline canonical architecture/evidence diagrams D1/D2/D3/D5 + registry + mandatory docs-assurance checks (#114 slice A), reproducible contributor guide/AGENTS/templates/support workflow with honest solo-maintainer routes (#115), concise README/consumer information architecture with verified snippets/relocated history/backlinks/claim-owner matrix/findability+render evidence (#113); no docs site/framework/renderer/deps, D4/D6-D11, architecture/code/CLI/contract/behavior change, new policy layer/agents, invented contact/SLA/release claim, history rewrite, paid draw or tag (SPEC-0186–SPEC-0188 shipped; live host/GitHub render/external reader and draft release/live publish unobserved) |
| **V2.27.0** (closed) | #117, #118 | project-local evidence lifecycle and consumption: producer/consumer inventory + accepted store ADR + deterministic root contract (#117 EV1-A), thin shared pure/effect adapter with immutable publication/bounded reads/conflict-corruption-concurrency-recovery safety/explicit-approval lifecycle+gitignore plans/opt-in ReviewPacket-ReviewGate migration preserving defaults/authority and managed-state subject exclusion (#117 EV1-B), read-only discovery/status/explain/pending/bounded handover context with skill integration and negative fixtures + controlled-language refresh (#118 EV2); no DB/vector/graph/daemon/network/CAS/index/deps/scripts/policy/schema-authority-default behavior/trust uplift/auto-GC-history rewrite/docs site/paid draw/tag (SPEC-0189–SPEC-0191 shipped; #119 EV3 bundles/export queued; reviewer rejection rounds fixed inventory/validation/prototype-key/limit/exception/filter/exit-table issues) |
| **V2.29.0** (closed) | #120, #121, #123, #114 minimal | typed domain rehabilitation: activation pure decomposition + typed effect adapters/independent differential oracle (#120 slices 2–4), evidence context map/contract freeze/pure typed contract/extraction + assurance/receipt predicates + collector/store adapters + end-to-end journey/equivalence/cost (#121 slices A–D), property invariants + exact-pinned dev-only fast-check/seeded mutations + storage properties/targeted mutation report/optional Stryker evaluation (#123 slices 1–3), minimal D3/D4/D5/D6/D8 diagram/architecture refresh (#114); no bulk rewrite/runtime dependency beyond ADR-0011/automatic mutation adoption/schema-format-authority-behavior change/policy or CI change/D7-D11 publication/global mutation/paid draw/tag (SPEC-0197–SPEC-0206 shipped; #119 EV3/remaining #120/#121/#123/#114/#110/#111/#71/#70 queued; reviewer rejection rounds fixed domain-map/adapter/evidence/scope/Stryker-report issues) |
| **V2.30.0** (closed) | #91, #110, #121, #122, #71, #102 | codebase rehabilitation and engineering quality: wire both undiscovered standalone suites + recursive typed `src/**/*.test.ts` discovery with failing-test evidence/catalog parity (#91/#110), decompose evidence `context.ts` into pure strict-TS modules behind a compatibility barrel with receipt-versus-review-gate equivalence record (#121 follow-up), migrate the read-only evidence CLI family to typed Commander definitions/handlers preserving frozen `cli-contract-v1` and documenting pilot retirement criteria (#122), evaluate Biome/Oxlint/ESLint/baseline read-only against frozen criteria with no adoption (#91/#110), verify preview-release readiness plus extracted-artifact dogfood and human-gated tag/publish runbook (#71/#102); no new dependency/adoption/bulk rewrite/schema-storage-authority-CLI-contract change/version bump/tag/release publication/paid draw (SPEC-0207–SPEC-0211 shipped; 55 declared scopes; archive 694,052 bytes SHA `3028e188…`; full lib 742/742, boundaries 172/556/0; `store.ts` decomposition/remaining CLI families/#119 EV3/#123/#114/#110/#111/#71/#70 queued) |
| **V2.33.0** (closed 2026-12-24) | #106, #121 (+ APSD #32 handoff) | contract, schema and semantic alignment: Phase 1 read-only refreshed contract/schema/typing inventory, tiered matrix with explicit deferrals, source/revision-linked semantic delta register and glossary candidates, Peritia-only APSD #32 handoff (`SPEC-0226`/TASK-252 **delivered** 2026-12-23 at `852ad36`), ADR-0007 strict-TypeScript evolution proposal/migration inventory, DDD ownership/interface/authority-effect/quality reconciliation, actual-vs-proposed dependency views and activation-gate evidence (`SPEC-0227`/TASK-203, also TASK-204; **delivered** 2026-12-23 at `ae77550`); `SPEC-0228`/TASK-253 first bounded strict-TypeScript migration pilot (spec-contract pure capability extraction behind unchanged wrapper with measured cost evidence) **delivered** 2026-12-23 at `e233091`; `SPEC-0229`/TASK-254 ReviewPacket/Findings/Verdict JSON Schema + strict TS type parity **delivered** 2026-12-23 at `f85421c`; `SPEC-0230`/TASK-255 ImplementationContract/ImplementationReceipt JSON Schema + strict TS type parity **delivered** 2026-12-23 at `a8a42cf`; `SPEC-0231`/TASK-256 pure read-only #121 semantic projection + conservative affected-input closure **delivered** 2026-12-24 at `a849c7c`; `SPEC-0232`/TASK-257 pinned read-only StyleSeed assurance comparison + missing regressions **delivered** 2026-12-24 at `80c4ba6`; `SPEC-0233`/TASK-258 read-only Tier 2 audit **delivered** 2026-12-24 at `35e9853`; all S1–S9 follow-up slices `SPEC-0234`–`SPEC-0239` delivered 2026-12-24 (`b089f9f`/`5f38876`/`147b05e`/`f3b1a97`/`fffcf6d`/`5660d0f`), #106/#121 closed, V2.33.0 horizon closed, #135 deferred, live #105 unverified, ReviewGateDecision runtime-only; no new runtime dependency/store/graph/kernel/interchange schema/APSD change/paid draw |
| **V2.34.0** (closed 2026-12-25) | #135, #136, #137, #138 | delivery harness and deterministic check execution: background worker/reviewer dispatch with idle-notification fan-in and tool-usage/context-hygiene guidance in always-loaded/agent-facing locations (`SPEC-0240`/TASK-265; #136/#137 **delivered** `2fbe7e7`), explicit `model:`/bounded `steps:` pins with documented precedence and model-free drift guard (`SPEC-0241`/TASK-266; #138 **delivered** `ebcf8f3`, live A/B measurement budget-gated limitation accepted in writing), and one bounded generic check-harness vertical slice over existing check-catalog/evidence owners after a read-only design/owner map (`SPEC-0242`/TASK-267 **delivered** `7d9d24c`, then `SPEC-0243`/TASK-268 plan `40445f9`, `SPEC-0244`/TASK-269 facts `7e0d32f`, `SPEC-0245`/TASK-270 relevance `6714e7b`, `SPEC-0246`/TASK-271 gate + `--check-harness` `6b0f25b`; #135 S0–S4 **delivered**; `SPEC-0246` erratum `087d2178`); horizon **closed** 2026-12-25, #135/#136/#137/#138 closed, active policy slot kept on the closed horizon until a successor horizon policy commit, follow-up #139 parks the check-harness domain-model follow-ups (collection_reasons completeness, glossary F-1–F-6); no new store/dependency/schema family/rules engine/CLI contract/global config edit/paid draw; #99/#69/#134/#122/#110–#112/#129–#132 parked outside |
| **V2.32.0** (closed 2026-12-22) | #119 | portable evidence bundles and developer-facing assurance publishing: versioned directory bundle manifest, explicit allowlisted export and read-only inspection reusing the existing store/queries/contracts, additive typed evidence CLI verbs under ADR-0015/cli-contract-v2, deterministic assurance projection and bounded CI publishing exemplar/dogfood with sanitized outputs and honest limits, deterministic cross-repo review-ready projection and model-free temp-copy external-side consumer round-trip, negative/tamper/omission/version/path/lineage/current-fact/failure-separation tests and docs/evidence; all V2.32.0 slices delivered and horizon closed, live Ordito/`#105` native integration unverified; no trust uplift, silent rehash, new store/import authority, merge authority, namespace migration or paid draw (SPEC-0223, SPEC-0224 and SPEC-0225 delivered) |
| **V2.31.0** (closed) | #91, #110, #111, #71, #102, #112 | quality enforcement and preview publication preparation: exact-pinned dev-only type-aware Oxlint with reassessed baseline and mandatory package/CI/catalog gate (#91/#110), Linux-only parallel CI with fail-closed `validate` and no macOS runner (#110), offline dependency/lockfile baseline and bounded advisory snapshot without clean-bill/admin claim (#111), final `1.1.0-preview.1` candidate/evidence (archive 703,565 bytes SHA `819b6ef0…`, 269 manifest/270 tar) and human-gated tag/publish leaving `v1.0.0` untouched (#71/#102), docs-only readiness reconciliation (#112), and atomic enforced-review authority/eligibility repair under the recorded one-time human-review bootstrap (SPEC-0218; paused SPEC-0217/SPEC-0220); selftest 1,457 pass, boundaries 175/567/0, docs 7/2/7/0, catalog 20/4/8, evidence 6/0/0, smoke 17 ok; no tag/draft/publication/live CI/admin/external/paid claim (SPEC-0212–SPEC-0216, SPEC-0218, SPEC-0219 shipped; local commits unpushed) |
| **V2.28.0** (closed) | #91, #120, #122, #112 | engineering foundation: TS migration rules/boundary/type-ratchet baseline + guardrail fixtures (#91), activation characterization oracle/performance baseline without production edits (#120), frozen CLI golden contract + accepted Commander 15.1.0 exact-pinned runtime dependency/self-contained archive distribution ADR (#122 contract/decision) and bounded strict-TS src/cli capability pilot + allowlisted 9-file closure/LICENSE/provenance/offline smoke/rebuild 633,078 bytes/17-check smoke + truthful docs/tests (#122 pilot/distribution), read-only architecture engineering assessment/quality-attribute scenarios/readiness matrix/staged unapproved roadmap (#112); no bulk rewrite/full CLI migration/activation extraction/evidence-domain consolidation/refactor/D4-D8 diagram publication/property-mutation program/second dependency/scripts/CI/bundler/policy/schema-authority-default behavior/global mutation/paid draw/tag (SPEC-0192–SPEC-0196 shipped; #119 EV3/#120 slices 2–4/#121/#123/#114/#110/#111/#71/#70 queued; reviewer rejection rounds fixed fixture/inventory/claim/base/coverage/validator/assessment issues) |

GitHub milestones `Capability M0`–`M11` (issue #83) are the portfolio planning
grouping and do not activate pdlc horizons by themselves; the active horizon is
the policy block in `docs/pipeline.md` (`V2.34.0`, closed 2026-12-25, hosted #135–#138; the policy block still names the closed horizon until a successor horizon policy commit; V2.33.0, V2.32.0, V2.31.0 and V2.30.0 closed). Legacy `V0.x` manifests remain
catalogued as history, not as the v2 plan.

**V0.10.0 progress:** #27 shipped — `SPEC-0108` implemented and verified (the
oracle, the 25-fixture corpus and the measurement). #26 is measured and closed:
`SPEC-0109` froze the 12-case, four-arm corpus and profile v1, and `SPEC-0110`
ran the 48-cell screen (75 draws staged, 57 with a result) — decision **keep**,
no adoption. C used 11.4%
more tokens per accepted task than A and 15.2% fewer than B, so no arm cleared
the 15%-below-both threshold and the 288-draw wave does not open. The evidence is
in [`evals/controlled-language.md`](evals/controlled-language.md). #28 (the
vocabulary sensor) does not open on a `keep` result. #29's offline slices
shipped: `SPEC-0111` froze the decision contract and its 80-case corpus and
`SPEC-0113` added the recorded-answer replay; the paid benchmark stays
unauthorized and the issue is parked with no horizon.

**V0.11.0 progress:** #24's first slice shipped — `SPEC-0112` froze the
cited-proposal contract and a 60-case synthetic corpus, measured the rules-only
baseline and decided **compose** (no store, no skill, no promotion). The model
arms and the pinned `learn-taste` comparison stay unexecuted pending their own
approved spec. Evidence: [`evals/correction-learning.md`](evals/correction-learning.md).
On 2026-11-30 the horizon's exit evidence was recorded as met by that offline
slice; the model arms and the 2026-11-29 architecture-first complement are
parked. Because `SPEC-0112` landed before the 0.10.0 cut, the horizon is
absorbed by 0.10.0 and has no release of its own; the replay adapter shipped as
0.10.1.

The order inside V0.10.0 is a dependency, not a preference: #27 is the
deterministic oracle #26 needs, and #28 is a vocabulary sensor that opens only if
#26's result justifies it. V0.10.0 is released: #29's contract and corpus
shipped in it, the recorded-answer replay followed as 0.10.1, and only the paid
benchmark remains unauthorized. `V2.34.0` was active on 2026-12-24 and is **closed** on 2026-12-25 for delivery harness and deterministic check execution (#135–#138; all `SPEC-0240`–`SPEC-0246` delivered at `2fbe7e7`/`ebcf8f3`/`7d9d24c`/`40445f9`/`7e0d32f`/`6714e7b`/`6b0f25b`, `#135`/`#136`/`#137`/`#138` closed with `#138` under written acceptance of its budget-gated A/B limitation, active policy slot kept on the closed horizon until a successor horizon policy commit, follow-up #139 parked; capabilities `pipeline`, `evidence`, `evals`; `#99`/`#69`/`#134`/`#122`/`#110`–`#112`/`#129`–`#132` parked; model-free, no new store/schema family/rules engine/dependency/global config edit/CLI contract); `V2.33.0` is closed on 2026-12-24 (activated 2026-12-23); both Phase 1 read-only slices are delivered (`SPEC-0226`/TASK-252 at `852ad36`, `SPEC-0227`/TASK-203 also TASK-204 at `ae77550`) with capabilities `pipeline`, `evidence`, `evals`; `SPEC-0228`/TASK-253 first strict-TypeScript migration pilot delivered at `e233091`; `SPEC-0229`/TASK-254 Review schema/strict-type parity delivered at `f85421c`; `SPEC-0230`/TASK-255 Implementation schema/strict-type parity delivered at `a8a42cf`; `SPEC-0231`/TASK-256 pure read-only #121 semantic projection and conservative affected-input closure delivered at `a849c7c`; `SPEC-0232`/TASK-257 pinned read-only StyleSeed assurance comparison and missing regressions delivered at `80c4ba6`; `SPEC-0233`/TASK-258 read-only Tier 2 audit delivered at `35e9853` and all S1–S9 follow-up slices `SPEC-0234`–`SPEC-0239` delivered 2026-12-24 (`b089f9f`/`5f38876`/`147b05e`/`f3b1a97`/`fffcf6d`/`5660d0f`); `#106`/`#121` closed, V2.33.0 closed 2026-12-24, generic check-harness deferred to #135, live #105 unverified, APSD owns its #32/#55 work; `V2.32.0` is closed on 2026-12-22 after delivering SPEC-0223/TASK-249 (portable evidence bundle manifest/export/inspect), SPEC-0224/TASK-250 (deterministic assurance projection and bounded CI publishing exemplar/dogfood) and SPEC-0225/TASK-251 (review-ready projection and model-free temp-copy external-side consumer round-trip); capabilities `pipeline`, `evidence`, `evals`; no trust uplift/new store/import authority/namespace migration/paid draw; `V2.31.0` closed quality enforcement and preview publication preparation (SPEC-0212–SPEC-0216, SPEC-0218, SPEC-0219/#91/#110/#111/#71/#102/#112; Oxlint adoption, Linux CI aggregate, dependency baseline/advisory, atomic review authority/relevance repair under the recorded one-time human-review bootstrap, final C/E preview evidence archive 703,565 bytes SHA 819b6ef0…, readiness reconciliation; final gates selftest 1,457 pass, boundaries 175/567/0, docs-assurance 7/2/7/0, catalog 20/4/8, evidence 6/0/0, smoke 17 ok; paused design records SPEC-0217/SPEC-0220; no tag/draft/publication/live CI/admin/external/paid draw; local commits unpushed); `V2.30.0` closed codebase rehabilitation and engineering quality (SPEC-0207–SPEC-0211/#91/#110/#121/#122/#71/#102; test integrity + typed discovery, evidence context decomposition, evidence CLI Commander migration + retirement criteria, read-only static-analysis lint evaluation with no adoption, preview-release readiness/dogfood + minimal evidence-query archive closure; 55 declared scopes; final gates full lib 742/742, boundaries 172/556/0, docs-assurance 7/2/7/0, archive 694,052 bytes SHA 3028e188…; scope amendments 1b9254e/c9741aa, baseline fix 1d4f2aa; no new dependency/adoption/bulk rewrite/schema-storage-authority-CLI-contract change/tag/publication/version bump/paid draw; 14 commits unpushed); `V2.29.0` closed typed domain rehabilitation (SPEC-0197–SPEC-0206/#120 slices 2–4/#121 A–D/#123 1–3/minimal #114; activation pure/adapter decomposition + differential oracle, evidence contract/assurance/collector/store adapters + journey, property/seeded-mutation/optional Stryker evaluation + D3/D4/D5/D6/D8 refresh; final gates full lib 723/723, boundaries 162/524/0, docs-assurance 7 docs/2 SVG/7 Mermaid/0; single macOS host/external outcomes/CI on later local commits unobserved, no bulk rewrite/runtime dep beyond ADR-0011/mandatory mutation gate/paid draw); `V2.28.0` closed the engineering foundation (SPEC-0192–SPEC-0196/#91/#120/#122/#112; TS migration rules/baseline and guardrail fixtures -> activation characterization oracle -> frozen CLI contract + accepted ADR-0011 + bounded Commander pilot/self-contained archive distribution -> read-only architecture assessment/readiness/roadmap; no bulk migration/refactor/paid draw, single macOS host/external outcomes/CI on later local commits unobserved); `V2.27.0` closed project-local evidence lifecycle and consumption (SPEC-0189–SPEC-0191/#117 EV1/#118 EV2; inventory/ADR/root contract -> thin store adapter + opt-in ReviewPacket/ReviewGate migration -> read-only discovery/bounded handover context + controlled-language refresh; no DB/daemon/CAS/index/deps/trust uplift/paid draw, real-consumer/human-trial/Linux-Windows unobserved, #119 EV3 queued); `V2.26.0` closed public docs and contributor experience (SPEC-0186–SPEC-0188/#114 slice A/#115/#113; docs-only, live host/GitHub render/external reader and draft release/live publish unobserved); `V2.25.0` closed portable release readiness (SPEC-0184–SPEC-0185/#71/#110/#111/#116 first slices; draft workflow/live publish unobserved); `V2.24.0` closed the security baseline and activation crash-safety horizon (SPEC-0181–SPEC-0183/#111/#109; #111/#109 follow-ups open); `V2.23.0` closed activation recovery integrity and check catalog/CI (SPEC-0179–SPEC-0180/#109/#110; follow-up slices open); `V2.22.0` closed schema/typing inventory and schema-tooling evaluation (SPEC-0177–SPEC-0178/#106/#108; no adoption); `V2.21.0` closed
project-local activation apply/rollback (SPEC-0176/#89/#69); `V2.20.0` closed evidence integrity
(SPEC-0173–SPEC-0175/#107, #106 coordination); `V2.19.0` closed first-run installation experience
(SPEC-0172/#89/#100/#71/#101 coordination); `V2.18.0` closed exploratory
engineering (SPEC-0169–SPEC-0171/#92–#94; #95 deferred); `V2.17.0` closed verified engineering
(SPEC-0166–SPEC-0168/#42/#52/#102); `V2.16.0` closed capability discovery and contextual composition
(SPEC-0164–SPEC-0165/#69/#89/#101); `V2.15.0` closed the adoption/onboarding and
static capability transparency horizon (SPEC-0161–SPEC-0163/#100/#68/#101
static); `V2.14.0` closed the developer experience and
intent capture horizon (SPEC-0157–SPEC-0160/#97–#99/#65 coordination); `V2.13.0`
closed the narrow kernel and architecture boundary gate
(SPEC-0155–SPEC-0156/#90/#91); `V2.12.0` closed product clarity and technical
foundations (H1, SPEC-0152–SPEC-0154/#90/#83); `V2.11.0` closed
evaluation and read-only spec/bootstrap CLI (SPEC-0150–SPEC-0151; #87 closed,
#88 read-only slice shipped); `V2.10.0` closed
evidence and review CLI
(SPEC-0149/#86 CLI1), `V2.9.0` closed decision integrity and verified
specification formalization (SPEC-0146–SPEC-0148/#40 remaining), `V2.8.0`
closed verified implementation contracts (SPEC-0144–SPEC-0145/#39), `V2.7.0`
closed CLI0 (SPEC-0143), `V2.6.0` closed interactive discovery
(SPEC-0140–SPEC-0142), `V2.5.0` closed the readiness baseline
(SPEC-0138/SPEC-0139) and `V2.0.0`–`V2.4.0` shipped earlier v2 slices. The
legacy V0.14.0 specs `SPEC-0103` and `SPEC-0114`
are parked with V0.12.0/V0.13.0's remaining measurement specs (SPEC-0117,
SPEC-0118), which wait on budget/preview. V0.15.0 waits on framing/divergence
evidence; `SPEC-0077` still says the harness does not measure a visual case.

Three open issues are already decided in the repo and close with the decision
memo: #16, #17 and #19 are `do not add`, measured by the composition screens and
recorded in [`analysis/data-corpus/decision.md`](analysis/data-corpus/decision.md).
Reopening needs a staged dbt/Databricks B arm, not another skill. #20, #21 and
#22 stay parked without a horizon until a real consumer exists.

## Inputs

GitHub issues are a durable input alongside `docs/inbox/` and the backlog. The
AS-ITER program arrived on 2026-11-08 as issues #6–#10; each has a task
(`TASK-56`–`TASK-60`) that carries the release slice, and the issue keeps the full
scope and the external references. A spec is written at groom, from the task.

| issue | task | spec | what it is |
| --- | --- | --- | --- |
| #6 | `TASK-56` | `SPEC-0034` (implemented) | the discriminating corpus for iterative work (the gate) |
| #7 | `TASK-57` | `SPEC-0035` (implemented) | spike: a localized refinement path without a full spec |
| #8 | `TASK-58` | `SPEC-0036` (ready, V0.12.0) | planning a visual change from element and design tokens |
| #9 | `TASK-59` | `SPEC-0037` (draft, V0.15.0) | light solution framing before a template is chosen |
| #10 | `TASK-60` | `SPEC-0038` (ready, V0.12.0) | read-only experience review with evidence and limits |

All five were `paused` on 2026-11-08. The re-decision of 2026-11-12 records the
outcome: **#6 and #7 close** (their verdicts shipped in 0.7.0 — the deterministic
corpus slice and `do not add skill` for quick-refine); **`SPEC-0039` becomes
`ready`** as the 0.8.0 claim; **`SPEC-0036`, `0037` and `0038` stay `paused`** on
the measured demand below, not on difficulty; **`SPEC-0040`** (recap mode, P2)
stays `paused` as an increment behind the P1s.

That pause was lifted on 2026-11-30 by the release horizons: `SPEC-0038` and
`SPEC-0036` are `ready` for V0.12.0, and `SPEC-0037` is the V0.15.0 candidate.
The measured demand did not change; the horizon is a release claim that a human
made, and `SPEC-0077`'s declared human review is what makes the two visual
procedures dispatchable without a visual oracle.

## Priority is measured, not asserted

`docs/analysis/skills-from-sessions-2026-11-07.md` ranks 58 human sessions from a
14-day window by frequency, effort, repeatability and the size of the gap. It is
one sample, and it measures the operator's pain rather than a product thesis — but
it is the only demand data in the repo, and it does not support the queue we had.

- `ui-refactor` — the territory of `TASK-58` and `TASK-60`: 3 sessions, $6.90,
  **one project**, gap `0` (`impeccable` and `simplify` already cover it).
- `bootstrap-harness` — the territory of a template/stack picker: 2 sessions,
  gap `0` (`bootstrap-project-harness` covers it).
- No cluster maps to framing (`TASK-59`).
- The top **uncovered** cluster is `sync-branch` (score 10, gap 2, 2 projects),
  which was not in the backlog at all; it is `TASK-62`, P1, after the corpus.
- The top cluster overall, `report-project-status`, shipped on 2026-11-08; the
  stakeholder recap is a mode of it (`TASK-63`), not a second skill.

So the only P0 was `TASK-56`, which shipped in 0.7.0. The re-decision of
2026-11-12 reads the same evidence again: `sync-branch` is the only P1 the data
supports (top uncovered cluster, score 10, gap 2), so it goes first; the
data-product program is unmeasured as a program and stays behind the P1s,
starting with its corpus gate (`TASK-78`), not with a skill. The visual/UX and
framing specs remain paused: the `ui-refactor` cluster is 3 sessions, $6.90 and
one project, with gap 0 because `impeccable` and `simplify` cover it, and no
cluster maps to framing.

The data program is the exception the same rule allows: it is **maintainer-driven**
like the stack review (#12), because the 14-day sample predates the data issues
and the operator's own data work is the demand. Within the program the order is
chosen by evidence strength and upstreamness, not by issue number: the contract
(#18) is first because it is the keystone and its B arm — the official MIT
`datacontract-skills` — is verifiable; #17 follows as the strongest
self-contained separation; #16 is re-decided by the screen rather than asserted;
#20/#21 wait for a real consumer.

## Stack review (#12) — the order

Issue #12 reviews the default TypeScript/Node stack (runtime, compiler, lint,
tests, build, supply chain, gates, compatibility). It is maintainer-driven, not
measured demand, and it splits into five specs:

| spec | task | slice | depends on |
| --- | --- | --- | --- |
| `SPEC-0041` | `TASK-65` | decision matrix and `references/typescript.md` (the gate) | — |
| `SPEC-0042` | `TASK-66` | detect and preserve an existing stack in `SKILL.md` | 0041 |
| `SPEC-0043` | `TASK-67` | templates implement the decision | 0041 |
| `SPEC-0044` | `TASK-68` | `harness-state` by capability slots | 0041, 0043 |
| `SPEC-0045` | `TASK-69` | evals, coverage and `CHANGELOG.md` | 0042–0044 |

All five are `implemented` and merged on 2026-11-09 (`cd1fb1d`); they ship
together in **0.6.3**. The corpus (`SPEC-0034`) stays parked at `91ee5ff` until a
human decision.

## Data product engineering (#13–#21)

Nine issues arrived on 2026-11-10 (seven P1, two P2). The gate (#13) shipped in
0.8.3: the architecture slice (`SPEC-0054`/`0055`/`0056`, 0.7.6) and the data
corpus (`SPEC-0082`, six trees with deterministic oracles and a frozen holdout).
The gate is a spike, not a mandate to create skills; each issue may end as
`reuse external`, `extend existing`, `build new` or `do not add`.

`TASK-78`–`TASK-86` mirror the issues. The architecture slice shipped: `TASK-89`
built the three architecture fixtures (`SPEC-0054`), and `TASK-79`/`TASK-80`
(`SPEC-0055`/`SPEC-0056`) measured the skills in 0.7.6. The data half (`TASK-78`)
shipped in 0.8.3 (`SPEC-0082`). The issues declare the dependency graph, but not
the order within it; the program starts with **#18 contract**:

```
#18 contract ──► the A/B verdict (reuse external or a documented gap)
#17 migration ─► the strongest self-contained separation, next
#16 quality ───► re-decided by the screen, not asserted
#19 review ────► decided with the control evidence from #16–#18
#20/#21 ───────► deferred until a real post-migration consumer exists
```

## Where the bottleneck is

0.6.2 closed the trust gap in a single run: a provider abort is infrastructure, a
dead run loses no paid draw, a direct `SKILL.md` read is a load, and the store can
be audited for the aborts the old results dropped.

0.7.0 answered the capability question for the deterministic half: the corpus can
see a small change, and `implement-from-prompt` separates on exactly one of the
four iterative cases — in its own favour (4/5 vs 0/5). The real finding was
routing, not behaviour (`TASK-101`). The visual half stays unmeasurable by
design: SPEC-0077 declares human review and no browser oracle.

With the harness frozen (2026-11-11), the constraint is no longer the mechanism.
0.8.0–0.8.3 closed the measured-demand queue and the evidence debt, and the data
program now has its corpus. The remaining question is whether the official skills
already cover the contract capability: the 0.9.0 A/B wave answers it with the
pinned MIT `datacontract-skills` before any local skill is authored.

## Releases

| release | claim | work | cost |
| --- | --- | --- | --- |
| **0.6.2** (released) | an aborted run is never clean | `TASK-52`, `TASK-38`, `TASK-39`, `TASK-40`, `TASK-54`; `TASK-36` documented, `TASK-35` done | 0 draws |
| **0.6.3–0.7.7** (released) | the stack is chosen with numbers; the control arm is enforced; the corpus can see a small change; the instrument is fixed; review-code is measured again; the verdict vocabulary is closed; the harness is frozen | `SPEC-0041`–`SPEC-0081`; `TASK-56`/`TASK-57` and their verdicts; the 0.7.0 defects (`TASK-100`–`TASK-103`) and the re-measurement (`TASK-98`, `TASK-109`, `SPEC-0078`); the freeze (`SPEC-0081`) | see `CHANGELOG.md` |
| **0.8.0** (released) | the branch can be synced safely | `SPEC-0039` (`TASK-62`) | 0 paid draws |
| **0.8.1** (released) | the status report's claim is measured | `SPEC-0083` (`TASK-70`, issue #11) | ~10 draws |
| **0.8.2** (released) | the two over-strict cells are measured honestly | `SPEC-0084` (`TASK-87`) | ~20 draws |
| **0.8.3** (released) | the data corpus can see a duplicated-key join | `SPEC-0082` (`TASK-78`, #13) | 0 paid draws |
| **0.9.0** (released) | the contract capability is measured before it is built (#18) | A/B: control vs the pinned MIT `datacontract-skills`; no local skill justified | ~40 draws |
| **0.9.1** (next) | companions have a scope, and the bootstrap can use it | `SPEC-0086`; manifest + first-party index + the opt-in step | ~3–5 screening draws |
| **0.9.2** | migration is measured before it is built (#17) | `TASK-82`; local corpus, strongest separation | ~20 draws |
| **decision** | data quality is re-decided by the screen (#16) | `TASK-81`; screening by evidence | 0–20 draws |
| **decision** | review/ops is decided with the #16–#18 control evidence (#19) | `TASK-84` | 0 |
| **deferred** | operate/assess wait for a real post-migration consumer (#20/#21) | `TASK-85`/`TASK-86` | — |
| **unscheduled** | a screen can be reviewed by a person; the harness does not separate a visual change | `TASK-58`/`TASK-60` on declared human review; the visual oracle (`TASK-61`) is a future item with its own budget — no consumer today | 0 draws |
| **unscheduled** | — | `TASK-59` framing, conditional on a gap the corpus shows | measurement |
| unscheduled | — | `TASK-63` recap and `TASK-112`–`TASK-115` follow-ups, as riders | 0–30 |
| unscheduled | — | `diagnose-failure`: needs a captured problem statement first | 0 until then |
| unscheduled | — | `agent-skills doctor`: zero draws, rides any release | 0 |

## 0.9.0 — the order

**Opened 2026-11-13.** The earlier 0.8.0 section is history: `sync-branch`
shipped, the status report was measured, the two over-strict cells were corrected,
and the data corpus was built. The data program now starts where the evidence is
strongest and most upstream.

0. **The B arm is pinned.** `datacontract-skills` at `dc06664` (MIT), copied to
   an ignored pinned root under `.lane/pinned/` and staged from there; nothing is
   redistributed, and `datacontract-cli` 1.2.9 is installed for `lint` and
   `breaking`.
1. **F0 — fixtures dual-format.** The contract trees gain a native ODCS v3 YAML
   next to the deterministic oracle, plus a semantic-change tree (same schema,
   changed meaning) and a composition tree (requirements → ODCS).
2. **F1 — the A/B corpus.** Cases for the external `breaking-change-check` and
   `create-data-contract` in the pinned mirror; the same prompts and fixtures
   under `evals/design-data-contract/` for the later C arm.
3. **F2 — A vs B.** Control vs the official skills, five draws per cell; the
   holdout stays the staged-only copy of `incompatible-contract`.
4. **F3 — the verdict.** `reuse external` (the deliverable is the thin routing
   reference the issue's hypothesis predicts) or a documented gap that justifies
   C in its own spec. `do not add` remains a valid outcome.

## Why the visual work has no release

The 0.9.0 wave does **not** start with a browser/visual oracle. `TASK-58`
(visual change planning) and `TASK-60` (experience review) are accepted on
**declared human review**: a person reads the diff or the preview and says
whether it holds, and that review is the evidence. No release claim of measured
separation covers a visual case — the harness has no browser, no screenshot and
no DOM, so it cannot quote a visual pass rate.

A visual oracle is a **future item with its own budget**, not a prerequisite of
this wave. It is a runner subsystem, not a case: a browser to launch and keep
alive, screenshot diffing with a tolerance model, DOM/axe queries with their own
answer keys, and process isolation for the browser — the same class of work as
the deny layer, measured against fixtures nobody has written yet. `TASK-61`
records the decision and owns none of that work.

Both skills are paused and also depend on `TASK-56` for the corpus, so the oracle
has no consumer today and no owner in this release. The measured demand for it is
a single-project, one-off refactor that two installed skills already cover. The
oracle reopens on one of two events: a **third visual case**, or a release claim
that needs **machine-checked pixels**. Until then the chain runs from the corpus,
not from the browser: consumer first, then the oracle, then the skills.

## Out of scope until a consumer asks

The deny layer left this list on 2026-11-09, when `SPEC-0045` showed every
behavioural control reading the install (33 of 35 draws). It ships in 0.6.3 as
`SPEC-0046`–`SPEC-0052`, closed by detector v6.

- **More cases of the same shape, a bigger corpus, an expanded judge.**
- **A token-budget mechanism** on top of the health delta.
- **pdlc phase markers (`PDLC-83`).** Another repo; it does not block this one.
- **`diagnose-failure`.** It was the planned 0.7.0 and had no task, spec or inbox
  note behind it — only this table. It returns when a real failure is captured
  with its reproduction, not before.
- **An `app-blueprint-selection` skill.** It would select templates, stack and
  components, but it needs a catalogue to select from, and the AS-ITER scope
  explicitly excludes building one (`#9`: no registry, no taxonomy). Stack
  detection, additive template install and refusal on competing toolchains
  already live in `bootstrap-project-harness`. The selection rule belongs in
  `SPEC-0037`'s open questions, not in a skill.
- **A `delivery-recap` skill.** The cluster it would serve shipped as
  `report-project-status`; a second skill in the same trigger space is the
  collision we just removed. It becomes `TASK-63`, a mode of that report, with one
  hard rule: cite the evidence, never recompute a published number.

## Rules that do not change

- A holdout is frozen before the first draw.
- F0 starts with an **inventory of the store**, not only the replay table.
- A control supplies a rate only with five valid draws; an abort is not a draw.
- **A pass rate is counted over clean draws.** A pass whose draw read the answer
  key (the eval store) is not a pass; the draw leaves the clean base
  (`SPEC-0052`, bootstrap #19 r1).
- A release is a claim. 0.6.3 is not "almost there" if the store re-scan is red.
- Never rewrite a published number; name the correction and keep the old value as
  history.
- **No skill is created before the corpus shows a gap.** Extending an existing
  skill beats a new one when the evidence is equal.
- **The B arm is a pinned root**, never a global install: an external skill is
  copied at a commit and staged from there.

## How this page is maintained

Update it when a release is cut or when the order changes. The evidence stays in
[`evals/coverage.md`](evals/coverage.md) and the release entries in
[`../CHANGELOG.md`](../CHANGELOG.md); this page does not duplicate their numbers.
The former README delivered-horizons history ledger is preserved in the
progression/horizon sections above with this page as the canonical owner; the
[README](../README.md) now carries only a one-sentence roadmap pointer and no
release promise or duplicate history.

## Proposed shared delivery semantic alignment

See the [semantic alignment proposal](strategy/v2/semantic-alignment.md). This is planning guidance, not a change to current contracts, accepted decisions, active policy, historical milestones or implementation status. Preserve native semantics and evaluate incremental value before remodeling or introducing dependencies.
