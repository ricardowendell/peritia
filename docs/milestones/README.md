# Release horizons — manifest catalog

**Planning emphasis (non-authorizing):** `V2.34.0` (Delivery harness and deterministic check execution, #135–#138; capabilities `pipeline`, `evidence`, `evals`) was active on 2026-12-24 and is **closed** on 2026-12-25 with `SPEC-0240` (TASK-265; #136/#137 background dispatch + tool hygiene guidance and dogfood; delivered), `SPEC-0241` (TASK-266; #138 explicit model/steps pins + precedence + drift guard; delivered, live A/B budget-gated limitation accepted in writing), `SPEC-0242` (TASK-267; #135 S0 read-only design/owner map; delivered) and `SPEC-0243`–`SPEC-0246` (TASK-268–TASK-271; #135 S1–S4 pure plan, bounded facts, relevance and gate/`--check-harness` surface; delivered, plus `SPEC-0246` erratum `087d2178`); `#135`/`#136`/`#137`/`#138` are closed, the active policy slot is left on the closed horizon until a successor horizon policy commit, and issue #139 parks the check-harness domain-model follow-ups (gate completeness vs informational `collection_reasons`, `SPEC-0242` F-1–F-6 glossary gate candidates); #99/#69/#134/#122/#110–#112/#129–#132 stay parked, no new store/schema family/rules engine/dependency/global config edit/CLI contract or paid/model draw. `V2.33.0` (Contract, schema and semantic alignment, #106/#121; capabilities `pipeline`, `evidence`, `evals`) is closed on 2026-12-24 (activated 2026-12-23); both Phase 1 read-only slices are **delivered**: `SPEC-0226` (TASK-252: refreshed contract/schema/typing inventory, tiered matrix, semantic delta/glossary candidates and Peritia-only APSD #32 handoff; merged 2026-12-23 at `852ad36`) and `SPEC-0227` (TASK-203, also TASK-204: ADR-0007 evolution proposal/migration inventory, DDD/interface/quality reconciliation and activation-gate evidence; merged 2026-12-23 at `ae77550`); `SPEC-0228` (TASK-253, first bounded strict-TypeScript migration pilot after ADR-0016: pure `src/capabilities/spec/contract.ts` behind the unchanged 11-export wrapper with measured cost baseline; merged 2026-12-23 at `e233091`) is delivered; `SPEC-0229` (TASK-254, ReviewPacket/Findings/Verdict versioned JSON Schema + strict type-only TS types + differential parity; merged 2026-12-23 at `f85421c`) is delivered; `SPEC-0230` (TASK-255, ImplementationContract/ImplementationReceipt versioned JSON Schema + strict TS types + contract owner extraction and differential/schema parity; merged 2026-12-23 at `a8a42cf`) is delivered; `SPEC-0231` (TASK-256, pure read-only semantic projection and conservative affected-input closure under #121; 57-case fixture, 69 model-free + 5 typed tests, 188 modules/600 deps/0; merged 2026-12-24 at `a849c7c`) is delivered; `SPEC-0232` (TASK-257, pinned read-only StyleSeed evidence-gate comparison, coverage matrix and single missing check-method-change regression under #121; 7-row coverage table, 1 regression, merged 2026-12-24 at `80c4ba6`) is delivered; `SPEC-0233` (TASK-258, read-only Tier 2 strict-TypeScript contract and parity audit under #106; 3 satisfied/8 gap, S1–S9 bounded queue; merged 2026-12-24 at `35e9853`) is delivered; all S1–S9 follow-up slices (`SPEC-0234`/TASK-259 DecisionFrontier, `SPEC-0235`/TASK-260 DomainProjection+glossary, `SPEC-0236`/TASK-261 DecisionContract/CorrectionProposal/replay, `SPEC-0237`/TASK-262 SpecContract types+tdd-signature, `SPEC-0238`/TASK-263 canonical/digest parity, `SPEC-0239`/TASK-264 profile/store/assurance golden vectors) are delivered and V2.33.0 is **closed** on 2026-12-24; #106/#121 are closed, generic check-harness is deferred to #135, live #105 remains unverified and APSD owns its PR #55 and issue #32 work. `V2.32.0` (Portable evidence bundles and developer-facing assurance publishing, #119; capabilities `pipeline`, `evidence`, `evals`) is closed on 2026-12-22: delivered `SPEC-0223`/TASK-249, `SPEC-0224`/TASK-250 and `SPEC-0225`/TASK-251; `V2.31.0` (Quality enforcement and preview publication preparation, #91/#110/#111/#71/#102/#112; capabilities `pipeline`, `release`, `evidence`, `evals`) is closed on 2026-12-21: delivered SPEC-0212–SPEC-0216, SPEC-0218 and SPEC-0219 — exact dev-only Oxlint adoption with explicit baseline and mandatory package/CI/catalog gate (`SPEC-0212`), Linux-only parallel CI with fail-closed `validate` aggregate and no macOS runner (`SPEC-0213`), offline dependency/lockfile baseline and bounded advisory snapshot without clean-bill/admin claim (`SPEC-0214`), `1.1.0-preview.1` candidate preparation and final C/E evidence refresh (`SPEC-0215`/`SPEC-0219`; archive 703,565 bytes SHA-256 `819b6ef0…`, 269 manifest/270 tar), docs-only readiness reconciliation (`SPEC-0216`), and atomic enforced-review authority/eligibility repair under the recorded one-time human-review bootstrap (`SPEC-0218`; paused design records `SPEC-0217`/`SPEC-0220`). Final merged-main gates: selftest 1,457 pass, boundaries 175/567/0, docs-assurance 7/2/7/0, catalog 20/4/8, evidence 6/0/0, consumer smoke 17 ok; closure evidence was pre-publication; the subsequent published preview record (`v1.1.0-preview.1` at `6c9defb`, main CI 50853182343 and release workflow 50853208742 success, prerelease published 2026-12-21, archive 703,605 bytes SHA-256 `638068a3…`) is in `docs/evals/preview-release-publication.md`. No admin, external consumer outcome or paid draw is claimed; #119 EV3 is active via SPEC-0223 with TASK-250/TASK-251 follow-ups and gated remainders stay queued/conditional. `V2.30.0` (Codebase rehabilitation and engineering quality, #91/#110/#121/#122/#71/#102) is closed: `SPEC-0207` (TASK-233) wired both previously undiscovered standalone test suites into selftest/hook/CI/catalog and added recursive `src/**/*.test.ts` discovery with non-vacuous guardrails, first typed `markdown.test.ts`, failing-typed-test evidence and truthful migration/catalog docs (13 files; `ba52880`/`304a04d`); `SPEC-0210` (TASK-235) read-only evaluated Biome/Oxlint/ESLint/baseline against pre-declared criteria/frozen fixture with no adoption or repo config/CI change (5 files; `4497b68`, post-merge baseline scope fix `1d4f2aa`); `SPEC-0208` (TASK-234; scope amendment `1b9254e`) decomposed `context.ts` into 8 pure strict-TS modules behind a compatibility barrel preserving 23 runtime + 15 type exports/behavior/determinism/rendering/exit mapping, added typed decomposition tests/purity assertions, explicitly declined unproven `evaluateReceipt()`/review-gate consolidation, synced D3/D8/registry/inventory and evidence (19 files; `9806fb6`); `SPEC-0209` (TASK-236) migrated the full evidence CLI family to typed Commander registry/handlers under `src/cli/**`, preserving frozen `cli-contract-v1` bytes exactly, added independent native-control/confinement/read-only/archive tests, documented capability-pilot transitional-wrapping retirement criteria without retiring it, and synced archive required files/CLI/architecture/registry/guide/evidence (12 files; `0fc4e1d`); `SPEC-0211` (TASK-237; scope amendment `c9741aa`; depends `SPEC-0209`) added minimal evidence-query runtime closure to the archive allowlist, deterministic model-free preview-release readiness/dogfood/negative-control tests (4 tests), exact evidence/timings and human-gated `docs/guides/preview-release.md` runbook linked from the release guide (6 files; `1dc7fc7`); 55 declared file scopes across five specs; reviewer REJECT rounds fixed counts/citations/links/archive measurements/cleanup/guidance. Final gates on merged main: full lib 742/742, typed 11/11, eval-lab 575/575, bootstrap 90/90, tsc clean, boundaries 172 modules/556 deps/0, docs-assurance 7 docs/2 SVG/7 Mermaid/0 errors, catalog 18 checks/4 profiles/7 differences, evidence 6/0/0, skills 18, eval 137, smoke 17 ok, archive 694,052 bytes SHA-256 `3028e188…`, preflight ready/plan empty. No new dependency/adoption/bulk rewrite/schema-storage-authority-CLI-contract behavior change/tag/draft/publication/version bump/paid draw; #119 EV3/`store.ts` decomposition/remaining CLI families/#123/#114/#110/#111/#71/#70 and gated remainders stay queued/conditional. Activation commit `d5a10f6` pushed/CI `50614538454` green; 14 implementation/closure commits unpushed awaiting explicit authorization. Retain canonical vocabulary/manifests; only the `docs/pipeline.md` policy block activates the next horizon.

One manifest per release horizon. This directory is the `milestones.directory`
declared in the frontmatter of [`docs/pipeline.md`](../pipeline.md), and this
README is documentation: the resolver ignores `README.md`, so only `<id>.md`
files are manifests.

This repository configures `docs/milestones` explicitly instead of using pdlc's
default (`docs/backlog/milestones`): `docs/backlog/` is the consuming project's
product backlog and does not exist here (see [`docs/README.md`](../README.md)).
The parser validates the configured path like any other repo-relative
directory, so this is a supported layout, not a workaround. Anyone following
pdlc's own guide should read the path from the policy block, not from the
default.

The policy block activates one horizon. A ready spec for a later horizon stays
visible in `plan` as `horizon_deferred` and is never dispatched;
`plan` reports the horizon, while `dispatch`, `resume` and `verify` refuse every
non-current code before any side effect. `groom` stays the candidate-consistency
gate and does not own horizons. Advancing the horizon is a **human policy
commit**; a tag alone advances nothing.

## Catalog

| Manifest | GitHub milestone | Issues | Capabilities | Outcome |
| --- | --- | --- | --- | --- |
| [`V0.10.0.md`](V0.10.0.md) | `0.10.0` | #27, #26, #28 (conditional), #29 | `prose`, `evals`, `release` | A rewrite is checked by an obligation oracle; controlled language is adopted only on measured cost |
| [`V0.11.0.md`](V0.11.0.md) | `0.11.0` | #24 | `learning`, `evals`, `release` | A correction becomes one cited proposal for an existing target (absorbed by `0.10.0`) |
| [`V0.12.0.md`](V0.12.0.md) | `0.12.0` | #10, #8, #30 | `design`, `evals`, `release` | A visual change is planned and an experience reviewed from reproducible evidence, with declared human review |
| [`V0.13.0.md`](V0.13.0.md) | `0.13.0` | #34 | `languages`, `evals`, `release` | A language skill judges its language from evidence, and the catalog classifies it |
| [`V0.14.0.md`](V0.14.0.md) | — (tasks, no issues) | `TASK-133`, `TASK-132` | `pipeline`, `evals`, `release` | The bootstrap carries only what was decided, and every gate and required step justifies its cost or is narrowed (parked legacy horizon) |
| [`V0.15.0.md`](V0.15.0.md) | `0.15.0` | #9, #25 | `design`, `evals`, `release` | Framing and executable divergence are adopted only if they beat the existing composition |
| [`V2.0.0.md`](V2.0.0.md) | `Capability M0` (planning) | #37, #65, #36, #29, #56 | `evidence`, `evals`, `languages` | The first v2 evidence contract, model-free evaluation audit, Rust scan copy-root fix, offline decision extension and bounded language spike land without changing the frozen harness |
| [`V2.1.0.md`](V2.1.0.md) | `Capability M1` (planning) | #38 | `evidence`, `evals` | A portable review packet and fail-closed review gate cannot be overridden by a model verdict, and review-code consumes the packet while preserving read-only review and the existing verdict contract |
| [`V2.2.0.md`](V2.2.0.md) | `Capability M2` (planning) | #49 | `pipeline`, `evals` | A read-only bootstrap observation and plan-only vertical slice distinguish exploration from durable implementation on the same empty stack without writes, preserving legacy collector contracts and existing providers |
| [`V2.3.0.md`](V2.3.0.md) | `Capability M2` (planning) | #50 | `pipeline`, `evidence`, `evals` | Progressive documentation discovers existing knowledge paths without mandatory stubs and tri-state risk overlays make bootstrap readiness activity-scoped and fail-closed, proven on four discriminating projects |
| [`V2.4.0.md`](V2.4.0.md) | `Capability M2` (planning) | #51, #35 | `pipeline`, `evidence`, `evals` | M2 completes with authorized bounded provisioning, operational test-runner/domain triggers and an optional Rust harness profile, refusing stale/unauthorized writes and preserving existing providers |
| [`V2.5.0.md`](V2.5.0.md) | `Capability M3` (planning) | #40, #32 | `pipeline`, `evidence`, `evals` | M3 readiness baseline delivers exact file paths and a deterministic spec contract/proportional readiness report without mandatory ceremony or new gates; decision/implementation slices deferred |
| [`V2.6.0.md`](V2.6.0.md) | `Capability M3` (planning) | #40, #65 coordination | `pipeline`, `design`, `evals` | Interactive engineering discovery evolves find-blind-spots with adaptive recommended questioning, progressive domain-modeling guidance and a model-free scripted/dogfooding protocol without new skills, persistence or paid draws |
| [`V2.7.0.md`](V2.7.0.md) | `Capability M5` (planning) | #85 | `pipeline`, `evals` | A local dependency-free Peritia CLI exposes eval list/check and skill lint through static dispatch/argv forwarding, preserving legacy scripts, exits, gates and package scripts without registry or runtime changes |
| [`V2.8.0.md`](V2.8.0.md) | `Capability M3` (planning) | #39 | `pipeline`, `evidence`, `evals` | M3 verifies implementation intent through a deterministic prompt contract and evidence-bound receipt, preserving REASONS, obligations, exact scope, exceptions and honest closeout without review/gate/runtime changes |
| [`V2.9.0.md`](V2.9.0.md) | `Capability M3` (planning) | #40 | `pipeline`, `evidence`, `evals` | M3 formalizes accepted decisions, atomic ADR supersession, accepted-only glossary provenance, narrow persistent DecisionFrontier/confirmed domain projection and readiness integration without invented domain, ceremony or paid draws |
| [`V2.10.0.md`](V2.10.0.md) | `Capability M5` (planning) | #86 | `pipeline`, `evidence`, `evals` | The local Peritia CLI exposes evidence/review packet/gate/audit operations over verified existing contracts with preserved legacy behavior, explicit assessment-vs-gate distinction, tests/dogfooding and no new schema, policy or paid draws |
| [`V2.11.0.md`](V2.11.0.md) | `Capability M0`, `M3` (planning) | #87, #88 | `pipeline`, `evidence`, `evals` | The local Peritia CLI exposes eval run/compare/inspect/economics and read-only spec/implementation/decision/domain/bootstrap inspection operations over existing scripts with preserved legacy behavior, explicit paid boundaries, read-only parity and no new schema, authority, policy or paid draws (SPEC-0150–SPEC-0151 shipped; #87 closed, #88 read-only slice shipped) |
| [`V2.12.0.md`](V2.12.0.md) | `Capability M5` (planning) | #90, #83 | `pipeline`, `evals` | Peritia records a reproducible modular-core inventory, normative architecture, ADR-0007 and migration protocol, proves strict Node 24 native TypeScript on one bounded tdd-signature pilot behind a legacy wrapper, and aligns the README and static capability value sheets with delivered V2 outcomes and evidence without blanket migration, runtime/package-identity change, new policy, paid draws or a tag (SPEC-0152–SPEC-0154 shipped; #90 closed) |
| [`V2.13.0.md`](V2.13.0.md) | `Capability M5` (planning) | #90, #91 | `pipeline`, `evals` | Peritia enforces architecture boundaries through a pinned dependency-cruiser gate and extracts neutral Markdown/frontmatter parsing into the narrow pure kernel behind a legacy wrapper with parity, purity and budget evidence, without runtime dependencies, a broad migration, paid draws or a tag (SPEC-0155–SPEC-0156 shipped; #91 groundwork delivered) |
| [`V2.14.0.md`](V2.14.0.md) | `Capability M3` (planning) | #97, #98, #99, #65 coordination | `pipeline`, `design`, `evals` | Peritia improves discovery developer experience with micro-decision-first find-blind-spots, proposal-only capture/handoff, a minimal shared evaluation/promotion protocol slice and model-free DX evaluation protocol/rubric/dogfooding, without persistent draft/apply, new runtime/schema/runner, paid draws or a tag (SPEC-0157–SPEC-0160 shipped; #97/#99 model-free and #65 slice delivered; #98 persistence/#99 live comparison/#65 remainder open) |
| [`V2.15.0.md`](V2.15.0.md) | `Capability M5`, `M0` (planning) | #100, #68, #101 (static), #69/#89 coordination | `pipeline`, `evals` | Peritia makes capability availability/evidence maturity explicit and checkable, trials manual/Skillshare/Vercel Skills cross-harness activation before build, and measures existing-repo onboarding with `find-blind-spots` across OpenCode -> GitHub Copilot CLI -> Claude, without a new installer/resolver/CLI/runtime dependency, paid eval draws or a tag (SPEC-0161–SPEC-0163 shipped; #68 trial chose manual baseline; #100 delivered; #101 static delivered, resolver/CLI stage remains open under #69/#89; #98/#99 remainders open) |
| [`V2.16.0.md`](V2.16.0.md) | `Capability M5` (planning) | #69, #89, #101, #68/#100 evidence | `pipeline`, `evals` | Peritia defines a declarative Capability profile model and deterministic pure resolver with explicit native priority-host project roots and distinct installed/enabled/discoverable/ready/required states, then exposes read-only capability discovery/doctor and activation plan through thin CLI4 commands with truthful static availability claims, without apply/installer/registry/runtime dependency, global mutation, paid draws or a tag (SPEC-0164–SPEC-0165 shipped; #101 static/read-only discovery delivered, #69/#89 apply/sync and remaining profile work open) |
| [`V2.17.0.md`](V2.17.0.md) | `Capability M0`, `M6`, `M9`, `M11` (planning) | #42, #52, #102, #65 coordination | `pipeline`, `evals` | Peritia bounds architecture/documentation assurance using existing audits and the dependency-cruiser gate, defines evolutionary gate lifecycle with an unapplied Peritia proposal, and publishes a frozen ambiguous-feature journey protocol plus model-free E1 walkthrough; live model screens budget-gated, no new engine/schema/runner/runtime dependency, policy/CI mutation, paid draw or tag (SPEC-0166–SPEC-0168 shipped; #42/#52/#102 remainders open) |
| [`V2.18.0.md`](V2.18.0.md) | `Capability M6` (planning) | #92, #93, #94, #95 deferred | `pipeline`, `evals` | Peritia makes exploratory engineering first-class through minimal activity contracts/adaptive routing, a portable experiment contract with pure model-free structural verifier, and explicit disposition/promotion protocol; no new skill/runner/duplicate store/runtime dependency/live paid screen/policy mutation/tag (SPEC-0169–SPEC-0171 shipped; #95 deferred) |
| [`V2.19.0.md`](V2.19.0.md) | `Capability M5` (planning) | #89/#100/#71/#101 coordination | `pipeline`, `evals` | Peritia improves first-run installation UX with explicit non-interactive `peritia init`, project-focused read-only `peritia doctor`, refreshed README/getting-started/CLI/capability docs and transparency checks; no apply/symlink writes, global mutation, installer, tarball/npm/registry or runtime dependency (SPEC-0172 shipped) |
| [`V2.20.0.md`](V2.20.0.md) | `Capability M0`, `M1`, `M5` (planning) | #107; #106 coordination | `pipeline`, `evidence`, `evals` | Peritia closes evidence-integrity gaps with an explicit enforced review boundary/provenance/authority (ADR-0009), relevant evidence binding plus schema/lineage parity, and hardened collector paths/read errors/effects; no PKI/sandbox/new dependency/schema migration/frozen-artifact rewrite/paid draw/tag (SPEC-0173–SPEC-0175 shipped) |
| [`V2.21.0.md`](V2.21.0.md) | `Capability M5`, `M3` (planning) | #89/#69 apply/rollback; #106/#108 coordination | `pipeline`, `evidence`, `evals` | Peritia adds explicit authorized project-local activation apply/rollback with preimage backups, receipts, idempotence, unmanaged preservation and drift refusal; no global mutation, installer/registry/tarball/npm/#70, runtime dependency/shell/model/network/paid draw/tag (SPEC-0176 shipped) |
| [`V2.22.0.md`](V2.22.0.md) | `Capability M5`, `M0`, `M3` (planning) | #106, #108 | `pipeline`, `evidence`, `evals` | Peritia inventories evidence schema/TypeScript typing ownership and compatibility policy, then evaluates schema tooling/canonicalization candidates on frozen evidence/review fixtures with measured decision matrix and draft ADR; no adoption/dependency/contract/schema migration/tag (SPEC-0177–SPEC-0178 shipped) |
| [`V2.23.0.md`](V2.23.0.md) | `Capability M5`, `M0` (planning) | #109, #110 | `pipeline`, `evidence`, `evals` | Peritia reports observed verified restoration vs recovery-required for failed activation apply/rollback and establishes one static model-free check catalog with mandatory CI typecheck/catalog validation and NUL-safe changed-spec enforcement; no journal/locks/recovery CLI, new runner/dependency/lockfile/CI jobs/security/coverage ratchets/policy/tag (SPEC-0179–SPEC-0180 shipped) |
| [`V2.24.0.md`](V2.24.0.md) | `Capability M5`, `M0` (planning) | #111, #109 | `pipeline`, `evidence`, `evals` | Peritia establishes a threat model/SECURITY policy/workflow hardening and supply-chain baseline (#111 first slice), a durable activation journal/recovery protocol with doctor status/runbook/diagrams and V2.23 fidelity fixes, plus a cooperative project lock/stale-lock safety/path-target revalidation/race hardening (#109 C+E+D); no deps/DB/daemon/network/global lock/admin change/sandbox/PKI/global mutation/policy/CI/tag (SPEC-0181–SPEC-0183 shipped) |
| [`V2.25.0.md`](V2.25.0.md) | `Capability M5`, `M0` (planning) | #71, #110, #111, #116 | `pipeline`, `evidence`, `evals` | Peritia delivers a deterministic portable release archive/allowlist/import closure/manifest/checksums/artifact-security verification with clean-consumer smoke, mandatory validate-job release check/catalog parity and a tag-triggered draft GitHub Release workflow for human publication (#71/#110/#111 first slices), plus a model-free quality-attribute baseline protocol/measured raw-sample baselines/validation test with advisory budgets (#116 first slice); no npm/registry/installer/binaries/typed-core replacement/signing-PKI/auto-publish/new deps/runner/policy/CI/paid draw/tag (SPEC-0184–SPEC-0185 shipped; draft workflow/live publish unobserved) |
| [`V2.26.0.md`](V2.26.0.md) | `Capability M5`, `M0` (planning) | #113, #114, #115 | `pipeline`, `evidence`, `evals` | Peritia delivers baseline canonical architecture/evidence diagrams (D1 accessible SVG, D2/D3 Mermaid, D5 evidence lifecycle), diagram registry and mandatory model-free docs-assurance checks (#114 slice A), a reproducible public contributor guide/templates/support workflow with honest solo-maintainer routes and no invented contacts/SLA (#115), and a concise README/consumer information architecture with verified snippets, relocated detail/backlinks/provenance and honest render/findability limits (#113); no docs site/framework/renderer/deps, D4/D6-D11, architecture/code/CLI/contract/behavior changes, new policy layer, history rewrite, release-version promise, paid draw or tag (SPEC-0186–SPEC-0188 shipped; live host/GitHub render/external reader unobserved) |
| [`V2.27.0.md`](V2.27.0.md) | `Capability M5`, `M0` (planning) | #117, #118 | `pipeline`, `evidence`, `evals` | Peritia makes managed operational evidence discoverable and resumable under one project-local namespace: truthful producer/consumer inventory + accepted ADR + deterministic root/store contract (#117 EV1-A), thin shared pure/effect adapter with immutable publication/bounded reads/conflict-corruption-concurrency-recovery safety/explicit-approval lifecycle+gitignore plans and opt-in ReviewPacket/ReviewGate migration preserving defaults/authority (#117 EV1-B), read-only discovery/status/explain/pending/bounded handover context with skill integration and negative fixtures (#118 EV2); no DB/vector/graph/daemon/network/CAS/index/deps/scripts/policy/schema-authority-default behavior/trust uplift/auto-GC-history rewrite/docs site/paid draw/tag (SPEC-0189–SPEC-0191 shipped; live real-consumer/human-trial/Linux-Windows and #119 EV3 bundles/export unobserved/queued) |
| [`V2.28.0.md`](V2.28.0.md) | `Capability M5`, `M0`, `M3` (planning) | #91, #112, #120, #122 | `pipeline`, `evidence`, `evals` | Peritia establishes an engineering foundation before broad migrations: written TypeScript migration/boundary/type-ratchet rules plus model-free CRT/CI/depcruise guardrail fixtures (#91), independent activation-domain characterization oracle/performance baseline with no production edits (#120), frozen CLI golden contract and human-approved Commander exact-pinned runtime dependency/self-contained archive distribution ADR then bounded capability-pilot TS CLI + allowlisted archive closure/license/provenance/offline smoke (#122), and read-only architecture engineering assessment/quality-attribute scenarios/production-readiness matrix/staged roadmap (#112); no bulk rewrite/full migration/extraction/refactor/diagram publication/second dependency/scripts/CI/policy/schema-authority behavior/paid draw/tag (SPEC-0192–SPEC-0196 shipped; #119 EV3/#121/#123/#114 D4-D11/#110/#111/#71/#70 queued; reviewer rejection rounds fixed fixture/inventory/claim/base/coverage/validator/assessment issues) |
| [`V2.29.0.md`](V2.29.0.md) | `Capability M5`, `M0`, `M3` (planning) | #120, #121, #123 (+ minimal #114) | `pipeline`, `evidence`, `evals` | Peritia performs bounded typed-domain rehabilitation: pure activation decomposition + typed effect adapters/independent differential oracle (#120 slices 2–4), evidence/assurance contract freeze/typed pure extraction/receipt/collector/store adapters/end-to-end journey (#121 slices A–D), deterministic property invariants + exact-pinned dev-only fast-check/seeded mutation controls + storage properties/targeted survivor-exclusion report and optional Stryker evaluation (#123 slices 1–3), and minimal D3/D4/D5/D6/D8 diagram/architecture refresh (#114); no bulk rewrite/runtime dependency beyond ADR-0011/automatic mutation tool adoption/schema-authority-behavior change/policy or CI change/global mutation/paid draw/tag (SPEC-0197–SPEC-0206 shipped; #119 EV3/remaining #120/#121/#123 extensions/#114 D7-D11/#110/#111/#71/#70 queued; reviewer rejection rounds fixed domain-map/adapter/evidence/scope/Stryker-report issues) |
| [`V2.30.0.md`](V2.30.0.md) | `Capability M5`, `M0`, `M3` (planning) | #91, #110, #121, #122, #71, #102 | `pipeline`, `evidence`, `evals` | Peritia hardens codebase rehabilitation and engineering quality: wired both undiscovered standalone test suites and recursive typed `src/**/*.test.ts` discovery with failing-typed-test evidence/catalog parity (#91/#110), decomposed evidence `context.ts` into 8 pure strict-TS modules behind a compatibility barrel with receipt-vs-review-gate equivalence record (#121 follow-up), migrated the read-only evidence CLI family to typed Commander definitions/handlers preserving frozen `cli-contract-v1` and documenting pilot retirement criteria (#122), read-only evaluated Biome/Oxlint/ESLint/baseline against frozen criteria with no adoption (#91/#110), and verified preview-release readiness plus extracted-artifact dogfood with an evidence-query archive closure fix and human-gated tag/publish runbook (#71/#102); no new dependency/adoption/bulk rewrite/schema-storage-authority-CLI-contract behavior change/tag/draft/publication/version bump/paid draw (SPEC-0207–SPEC-0211 shipped; 55 declared scopes; reviewers fixed counts/links/measurements/cleanup; archive 694,052 bytes SHA `3028e188…`; full lib 742/742 boundaries 172/556/0; #119 EV3/`store.ts` decomposition/remaining CLI families/#123/#114/#110/#111/#71/#70 and gated remainders queued) |
| [`V2.31.0.md`](V2.31.0.md) | `Capability M5`, `M0`, `M3` (planning) | #91, #110, #111, #71, #102, #112 | `pipeline`, `release`, `evidence`, `evals` | Peritia enforced the approved quality bar and prepared the next preview release: accepted ADR-0014 exact dev-only type-aware Oxlint with lint-only rules, reassessed baseline and mandatory package/CI/catalog gate (#91/#110), Linux-only parallel CI behind fail-closed `validate` with no macOS runner (#110), offline dependency/lockfile baseline plus bounded advisory snapshot without clean-bill/admin claim (#111), `1.1.0-preview.1` candidate with final C/E archive/readiness evidence (`703,565` bytes SHA `819b6ef0…`, 269 manifest/270 tar; historical prior values labeled) and human-gated tag/publish leaving `v1.0.0` untouched (#71/#102), docs-only readiness reconciliation (#112), and atomic enforced-review authority/eligibility repair under the recorded one-time human-review bootstrap (SPEC-0218; paused SPEC-0217/SPEC-0220). Final gates: selftest 1,457 pass, boundaries 175/567/0, docs-assurance 7/2/7/0, catalog 20/4/8, evidence 6/0/0, smoke 17 ok; no tag/draft/publication/live CI/admin/external outcome/paid draw claimed (delivered and closed 2026-12-21; local commits unpushed) |
| [`V2.32.0.md`](V2.32.0.md) | `Capability M5` (planning) | #119 | `pipeline`, `evidence`, `evals` | Peritia makes project-local evidence portable, independently inspectable and developer-facing: a versioned directory bundle manifest plus explicit allowlisted export and read-only inspection reusing the existing store, queries and portable contracts (`SPEC-0223`/TASK-249 delivered), deterministic assurance projection and bounded CI publishing exemplar/dogfood (`SPEC-0224`/TASK-250 delivered), and deterministic cross-repo review-ready projection with a model-free external-side consumer round-trip on a temp-only copy of pinned `sas-to-dbx-accelerator` (`SPEC-0225`/TASK-251 delivered); all V2.32.0 slices delivered and horizon closed 2026-12-22, live Ordito/`#105` native integration unverified; no trust uplift, silent rehash, new store/import authority or merge authority |
| [`V2.33.0.md`](V2.33.0.md) | `Capability M5` (planning) | #106, #121 (+ APSD #32 handoff) | `pipeline`, `evidence`, `evals` | Peritia establishes the truthful contract/schema/semantic-alignment foundation: Phase 1 read-only refreshed inventory, tiered schema/strict-type matrix, semantic delta/glossary candidates and Peritia-only APSD #32 handoff (`SPEC-0226`/TASK-252 **delivered** 2026-12-23 at `852ad36`) and ADR-0007 evolution proposal/migration inventory, DDD/interface/quality reconciliation and activation-gate evidence (`SPEC-0227`/TASK-203, also TASK-204; **delivered** 2026-12-23 at `ae77550`); `SPEC-0228`/TASK-253 first bounded strict-TypeScript migration pilot **delivered** 2026-12-23 at `e233091`; `SPEC-0229`/TASK-254 ReviewPacket/Findings/Verdict schema + strict TS parity **delivered** 2026-12-23 at `f85421c`; `SPEC-0230`/TASK-255 ImplementationContract/Receipt schema + strict TS parity **delivered** 2026-12-23 at `a8a42cf`; `SPEC-0231`/TASK-256 pure read-only #121 semantic projection + conservative affected-input closure **delivered** 2026-12-24 at `a849c7c`; `SPEC-0232`/TASK-257 pinned read-only StyleSeed assurance comparison + missing regressions **delivered** 2026-12-24 at `80c4ba6`; remaining human-gated slices cover ReviewGateDecision/further schema work; no new runtime dependency/store/graph/interchange schema/APSD repository change/paid draw |
| [`V2.34.0.md`](V2.34.0.md) | `Capability M5` (planning) | #135, #136, #137, #138 | `pipeline`, `evidence`, `evals` | Peritia improves its delivery harness and lands one bounded deterministic check-execution slice: background worker/reviewer dispatch + idle-notification fan-in and tool-usage/context-hygiene guidance (`SPEC-0240`/TASK-265; #136/#137 **delivered**, `2fbe7e7`), explicit `model:`/bounded `steps:` pins with documented precedence and model-free drift guard (`SPEC-0241`/TASK-266; #138 **delivered** `ebcf8f3` and closed under written acceptance of the live A/B budget-gated limitation), and one bounded generic check-harness vertical slice over existing check-catalog/evidence owners after a read-only design/owner map (`SPEC-0242`/TASK-267 **delivered** `7d9d24c`, then `SPEC-0243`/TASK-268 plan `40445f9`, `SPEC-0244`/TASK-269 facts `7e0d32f`, `SPEC-0245`/TASK-270 relevance `6714e7b`, `SPEC-0246`/TASK-271 gate + `--check-harness` `6b0f25b`; #135 S0–S4 **delivered**; `SPEC-0246` erratum `087d2178`); horizon **closed** 2026-12-25, #135/#136/#137/#138 closed, active slot left on the closed horizon, follow-up #139 parked; no new store/dependency/schema family/rules engine/CLI contract/global config edit/paid draw |


Parked with no horizon: #20, #21 and #22. Each waits on a real consumer, and a
manifest is a release claim; a horizon is written when the trigger fires. The
triggers are recorded on the issues and in [`docs/roadmap.md`](../roadmap.md).

`0.11.0` was absorbed: `SPEC-0112` landed before the `0.10.0` cut, so the
learning claim shipped there and the horizon has no release of its own. The
recorded-answer replay followed as `0.10.1`. `V0.12.0` and `V0.13.0` shipped
their skills inside 1.0.0 (SPEC-0038/0116) and keep only parked measurement
drafts (SPEC-0117/0118); `V0.14.0` (SPEC-0103/0114) is parked as legacy work.
`V2.0.0` was the v2 evidence-foundations horizon (SPEC-0121–SPEC-0125 shipped
and merged); `V2.1.0` was the verified-review horizon hosting SPEC-0126–SPEC-0130
(#38, now closed); `V2.2.0` was the evolutionary-bootstrap first slice (#49:
B0–B2, SPEC-0131/SPEC-0132 shipped and merged); `V2.3.0` hosted B3 progressive
documentation and B4 risk/readiness (#50, SPEC-0133/SPEC-0134 shipped and
merged); `V2.4.0` completed M2 with B5 bounded provisioning, B6 operational
foundations and the optional Rust harness profile (#51, #35;
SPEC-0135–SPEC-0137 shipped and merged); `V2.5.0` was the M3 readiness baseline
(#40, #32; SPEC-0138/SPEC-0139 shipped and merged); `V2.6.0` was interactive
engineering discovery hosting SPEC-0140–SPEC-0142 (#40, #65 coordination;
shipped and merged and closed); `V2.7.0` was the composable CLI foundation
hosting SPEC-0143 (#85) and is closed; `V2.8.0` was verified implementation
contracts hosting SPEC-0144–SPEC-0145 (#39) and is closed; `V2.9.0` was
decision integrity and verified specification formalization hosting
SPEC-0146–SPEC-0148 (#40 remaining) and is closed; `V2.10.0` was the
evidence and review CLI (CLI1, #86) and is closed; `V2.11.0` was the CLI2 and
read-only CLI3 horizon (SPEC-0150–SPEC-0151; #87 closed, #88 read-only slice
shipped and authority remaining) with capabilities `pipeline`, `evidence` and
`evals`, and is closed; `V2.12.0` was the H1 product-clarity and
technical-foundations horizon (SPEC-0152–SPEC-0154, #90/#83) with
capabilities `pipeline` and `evals`, and is closed; `V2.13.0` was the
narrow-kernel and architecture-boundary-gate horizon (SPEC-0155–SPEC-0156,
#90/#91) with capabilities `pipeline` and `evals`, and is closed; `V2.14.0` was the
developer-experience and intent-capture horizon (SPEC-0157–SPEC-0160,
#97–#99/#65 coordination) with capabilities `pipeline`, `design` and `evals`,
and is closed; `V2.15.0` was the adoption, onboarding and static capability-transparency
horizon (SPEC-0161–SPEC-0163, #100/#68/#101 static, priority hosts OpenCode ->
GitHub Copilot CLI -> Claude) with capabilities `pipeline` and `evals`, and is
closed; `V2.19.0` was the first-run installation-experience horizon
(SPEC-0172, init/doctor docs; apply/tarball later) with capabilities `pipeline`
and `evals`, and is closed; `V2.20.0` was the evidence-integrity horizon (SPEC-0173–SPEC-0175, #107;
#106 schema/typing inventory coordination) with capabilities `pipeline`,
`evidence` and `evals`, and is closed; `V2.21.0` was the project-local activation apply/rollback horizon
(SPEC-0176, #89/#69) with capabilities `pipeline`, `evidence` and `evals`, and is
closed; `V2.22.0` was the schema/typing inventory and schema-tooling evaluation
horizon (SPEC-0177–SPEC-0178, #106/#108) with capabilities `pipeline`,
`evidence` and `evals`, and is closed; `V2.23.0` was the activation recovery integrity and production
check catalog/CI horizon (SPEC-0179–SPEC-0180, #109/#110) with capabilities
`pipeline`, `evidence` and `evals`, and is closed; `V2.24.0` was the security
baseline and activation crash-safety horizon (SPEC-0181–SPEC-0183, #111/#109)
with capabilities `pipeline`, `evidence` and `evals`, and is closed; `V2.25.0` was the portable
release readiness horizon (SPEC-0184–SPEC-0185, #71/#110/#111/#116 first
slices) with capabilities `pipeline`, `evidence` and `evals`, and is closed;
`V2.26.0` was the public docs and contributor experience horizon
(SPEC-0186–SPEC-0188, #114 slice A/#115/#113) with capabilities `pipeline`,
`evidence` and `evals`, and is closed; `V2.27.0` was the project-local evidence
lifecycle and consumption horizon (SPEC-0189–SPEC-0191, #117 EV1/#118 EV2) with
capabilities `pipeline`, `evidence` and `evals`, and is closed; `V2.28.0` was the
engineering foundation horizon (SPEC-0192–SPEC-0196, #91/#120/#122/#112)
with capabilities `pipeline`, `evidence` and `evals`, and is closed; `V2.29.0` was the
typed domain rehabilitation horizon (SPEC-0197–SPEC-0206, #120/#121/#123 +
minimal #114) with capabilities `pipeline`, `evidence` and `evals`, and is
closed; `V2.30.0` was the codebase rehabilitation and engineering quality
horizon (SPEC-0207–SPEC-0211, #91/#110/#121/#122/#71/#102) with capabilities
`pipeline`, `evidence` and `evals`, and is closed; `V2.31.0` was the
quality enforcement and preview publication preparation horizon
(SPEC-0212–SPEC-0216, SPEC-0218, SPEC-0219; #91/#110/#111/#71/#102/#112) with
capabilities `pipeline`, `release`, `evidence` and `evals`, and is closed;
`V2.34.0` was active on 2026-12-24 with capabilities `pipeline`, `evidence` and `evals`, and is **closed** on 2026-12-25; all its slices `SPEC-0240`–`SPEC-0246` are delivered (`2fbe7e7`/`ebcf8f3`/`7d9d24c`/`40445f9`/`7e0d32f`/`6714e7b`/`6b0f25b`), `#135`/`#136`/`#137`/`#138` are closed (`#138` under written acceptance of its budget-gated A/B limitation), the active policy slot stays on the closed horizon until a successor horizon policy commit, and issue #139 parks the check-harness domain-model follow-ups; `V2.33.0` is closed on 2026-12-24 (activated 2026-12-23); both Phase 1 read-only slices are delivered
(`SPEC-0226`/TASK-252 at `852ad36` and `SPEC-0227`/TASK-203 also TASK-204 at
`ae77550`), with `SPEC-0228`/TASK-253 first strict-TypeScript migration pilot
delivered at `e233091` and `SPEC-0229`/TASK-254 Review schema parity delivered
at `f85421c`, with `SPEC-0230`/TASK-255 Implementation schema parity delivered
at `a8a42cf` and `SPEC-0231`/TASK-256 semantic projection/closure delivered at
`a849c7c`, with `SPEC-0232`/TASK-257 StyleSeed assurance comparison delivered at
`80c4ba6`, with `SPEC-0233`/TASK-258 Tier 2 contract/parity audit delivered at `35e9853` and all follow-up slices `SPEC-0234`–`SPEC-0239` delivered (`b089f9f`/`5f38876`/`147b05e`/`f3b1a97`/`fffcf6d`/`5660d0f`); V2.33.0 is closed on 2026-12-24 with capabilities
`pipeline`, `evidence` and `evals`; `V2.32.0` is closed on 2026-12-22; it
delivered `SPEC-0223` (portable evidence bundle manifest/export/inspect,
TASK-249), `SPEC-0224` (deterministic assurance projection and bounded CI
publishing exemplar, TASK-250) and `SPEC-0225` (review-ready projection and
external-side consumer round-trip, TASK-251) with capabilities `pipeline`,
`evidence` and `evals`. GitHub
`Capability M0`–`M11` milestones are the
portfolio planning layer from issue #83, not pdlc horizons; see
[`docs/strategy/v2/reconciliation.md`](../strategy/v2/reconciliation.md).

`0.12.0` also carries `#30` as release housekeeping (`SPEC-0115`, capability
`release`). The retirement of `agentworks-harness` is a catalog subtraction, so
the manifest's outcome and its exit evidence stay as they are and
`V0.12.0.md` is not edited.

Two specs left the active queue on 2026-11-30: `SPEC-0095` is retired
(`TASK-116` is `Won't Do`) and `SPEC-0040` is parked as a draft (`TASK-63` stays
a candidate). Both live in `docs/specs/` as records, not as queue items.

## Capability vocabulary

A manifest authorizes only the capabilities its issues need; a spec declares the
subset it uses and is refused (`horizon_capability_denied`) outside it.

| Capability | What it covers |
| --- | --- |
| `prose` | agent-facing prose: controlled language, semantic preservation, prose sensors |
| `learning` | evidence-backed learning from corrections, rejections and repeated nudges |
| `design` | visual change planning, experience review, framing and executable divergence |
| `evals` | corpus content, fixtures, measurements and published evidence (the harness mechanism stays frozen) |
| `evidence` | portable evidence vocabulary, receipts and readiness/gate contracts with fixtures and validators outside the frozen eval mechanism |
| `release` | version cuts, `CHANGELOG.md`, tags and release-blocking fixes |
| `pipeline` | the harness and the bootstrap: loaded documents, templates, gates and the cost of the process |
| `languages` | a skill that judges how code in one language is shaped: idioms, types, boundaries, errors and verification for that language |
| `data` | reserved for a data-product horizon once a real consumer appears (#20, #21) |
| `protocol` | reserved for generated-UI contract work once a real consumer appears (#22) |

`data` and `protocol` are not authorized by any manifest yet, so a spec that
declares them is refused until its horizon exists.

## Activation

Activation is a human policy commit, not an agent step: `docs/pipeline.md` is the
execution policy, and a change there needs its existing human gate and an
independent review. The order is:

1. The catalog lands with the block still absent, and in-flight runs finish or
   are deliberately cancelled. A pending spec without `milestone:` is refused as
   `horizon_missing` the moment the block appears.
2. A human adds the block to the **frontmatter** of `docs/pipeline.md`, before the
   closing `---`; the policy parser ignores the body:

   ```yaml
   pdlc_version: ">=1.9.0" # milestones shipped in pdlc 1.9.0
   milestones:
     version: 1
     directory: docs/milestones
     active: V0.10.0
     require_explicit_ready: true
   ```

3. Groomed specs then declare `milestone: V0.10.0` and, when they need it,
   `capabilities: [prose, evals]`. `plan` lists a future horizon without
   scheduling it; `dispatch`, `resume` and `verify` refuse every non-current
   code; `dispatch --quick` refuses with `horizon_missing` because a quick
   statement has no spec to bind.
4. Moving to the next horizon is another human policy commit that changes
   `active` (and, when the manifest changes, its pinned SHA-256). The active
   identity enters `policy_hash`, so advancing after a `verify` revokes that
   verification and preserves branch, worktree and evidence for a fresh
   authorized cycle. Advance between waves, not mid-wave.

`require_explicit_ready: true` additionally refuses a spec with no `status` as
`readiness_status_missing`. It changes `plan`, `dispatch` and `resume` for every
candidate, so choose it deliberately; every spec in this queue already carries a
`status`.

## Rollback

To stop using horizons, remove the `milestones:` block (or restore the previous
`active` value) in a reviewed commit. The active identity enters `policy_hash`,
so removing or changing it revokes any branch verified under the old
authorization — the intended effect, with the branch, worktree and evidence kept.

Rollback never rewrites history:

- merged specs and recorded run/verification evidence keep the `policy_hash`
  that was in force when they ran;
- historical (implemented) specs are not retrofitted with a `milestone:` and do
  not need one to be re-read;
- the manifests stay on disk as documentation; a future activation can point at
  the same catalog.

## Non-goals

This catalog is not a GitHub sync, not a scheduler and not an automatic release
trigger. GitHub milestones are a manual mirror for tracking; the policy block is
the gate. The catalog does not migrate the historical spec corpus and does not
change the milestone parser or its validation rules.
