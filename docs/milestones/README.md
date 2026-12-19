# Release horizons — manifest catalog

**Planning emphasis (non-authorizing):** `V2.27.0` (project-local evidence lifecycle and consumption) is closed: `SPEC-0189` (TASK-215; #117 EV1-A) delivered a truthful model-free `docs/analysis/evidence/lifecycle-inventory.md` producer/consumer inventory with paths/flags/schemas/authority/sensitivity/lifecycle/mutation/compatibility/disposition, reproducible baseline scattered counts/fixture reproduction and explicit external-consumer-unavailable limit; accepted `docs/decisions/ADR-0010-project-local-evidence-store.md` fixing tracked `.peritia/profile.json` config vs ignored operational `.peritia/{evidence,reports,state,cache}` and separate `.peritia/activation`, project knowledge separation, deterministic root/Git tracking/ignore policy nested cwd/explicit/non-Git/linked-worktree/nested-repo-submodule isolation/whitespace/symlink safety/no global fallback, immutable publication/exact-byte-vs-canonical digest/conflict/incomplete/corruption/concurrency expectations, no trust uplift/ADR-0009 preservation, lifecycle/retention/dry-run explicit approval/no auto-GC/non-destructive migration matrix and alternatives (no DB/daemon/CAS/index/network); pure effect-free strict-TS `src/capabilities/evidence/store.ts` layout/classification/root-scope/path validation + `scripts/lib/evidence-store.test.mjs` positive/negative/determinism/purity tests; `docs/evals/evidence-lifecycle.md`; decisions README/architecture links; 8 files; first reviewer round REJECTed 4 inventory/safety-claim corrections (profile-init direct write, eval-runner write split, issue-reference alignment, partial realpath observation fail-closed) fixed in 59f2687 and approved round 2. `SPEC-0190` (TASK-216; #117 EV1-B; depends 0189) delivered the thin shared pure/effect adapter (`scripts/lib/evidence-store-io.mjs` + pure TS extensions) deterministic root observation, put/get/list/resolve, same-directory exclusive temp+file-fsync+atomic-no-clobber+parent-fsync where supported fail-closed, exact-byte vs canonical digest, idempotent identical/conflict refusal, bounded reads/list/truncation, missing/corrupt/incomplete/unsupported/invalid-lineage explicit outcomes, filesystem authoritative no DB/CAS/index/daemon/network/minimal sensitive data; explicit-approval cleanup/migration/gitignore plans protecting pinned/referenced/active/legacy/unmanaged with zero-write refusal/revalidation/non-destructive idempotent migration/rule-preserving gitignore; full temp-fixture matrix; review-collector exact managed operational-state exclusion preventing self-invalidation while relevant tracked/ignored config/policy/dependency/fixture changes still invalidate and #107/enforced fixtures/collector outputs remain green; opt-in ReviewPacket producer `--store-publish [--store-run-id]` publication + ReviewGate consumer `--stored-packet <run-id>/<artifact-ref>` loading through shared adapter with schema/version/integrity/containment validation, same decision/output/exit/authority/fresh-observation semantics as direct file, no implicit lookup/write/fallback/trust uplift, default outputs/legacy/wrappers/standalone unchanged, CLI help/parity/invalid-usage tests/docs cli; one isolated temp-project implementation-to-review journey approved `.peritia/evidence` paths only/direct-vs-stored equivalence/default no writes; inventory migration status; contracts/evidence README D5 actual store/planned export; threat-model R-09 controls/residual same-user/no-sandbox/PKI limits; `docs/evals/evidence-store.md` exact commands/results/limits/layout/journey/measured #116-protocol overhead; 16 files; first reviewer round REJECTed 5 hardening issues (read-time receipt/artifact/manifest validation bypass, non-JSON publication, gitignore rollback/concurrent-edit reporting, missing-store limit validation, manifest policy/subject cross-check) fixed in c35e1f6 and approved round 2. `SPEC-0191` (TASK-217; #118 EV2; depends 0190) delivered pure effect-free strict-TS `src/capabilities/evidence/context.ts` deterministic catalog/status/list/show/explain/pending/context projections/rendering stable IDs/order/filters/conflicts/missing/ineligible/unknown/truncated states, bidirectional explain/ineligibility reasons, pending obligations AC/OB/REASONS-style approved bindings with manual confirmed binding first slice/no invented requirement-authorization-model verdict, bounded context configurable deterministic byte/character cap preserving required unknowns/omissions markers excluding raw logs/sensitive source/arbitrary instructions with artifact Markdown untrusted; read-only composition `scripts/lib/evidence-context.mjs` + thin `scripts/evidence-context.mjs` + additive `peritia evidence status|list|show|explain|pending|context` via own-property dispatch preserving existing `evidence run|audit` and unsupported-verb exit 2; read-only/no-store/no init/writes/implicit check execution; existing validation/contextual assessment/ADR-0009 reuse without new runner/query DSL/schema duplication; explicit/observed subject-policy-required-predicates-trusted-producers-exceptions-authority-now with absent context unknown/ineligible; historical valid never current eligible; query status never enforced allow/gate override; deterministic JSON/Markdown/order/diagnostics exit 0 clean/no findings, 1 findings/missing/corrupt/invalid, 2 usage/read/parse never approval; CLI help/parity/invalid/legacy tests and docs cli; comprehensive negative/positive fixture matrix (stale-after-edit/changed-policy-required-predicate/unrelated-green/forged/removed/lineage/unknown-applicability/unsupported-version/cross-worktree/expired-exception/malicious-instruction-Markdown/oversized-truncated/missing-empty-store-no-writes/missing-authority-unknown/no false verification-enforced allow plus stable IDs/determinism/JSON-Markdown/explain-both-directions/pending manual binding/bounded context/CLI exits) + one interrupted-resumed temp-fixture consumer story and before/after #116-protocol measurements; skill guidance in `skills/implement-from-prompt/references/implementation-receipt.md`, `skills/review-code/SKILL.md` and `references/evidence-packet.md` preserving standalone/manual/no per-skill directory walking-duplicate query model/independent reviewer re-observation-verification-rerun/never trusting worker assertion-missing-truncated context as approval (`skills/implement-from-prompt/SKILL.md` untouched due deferred SPEC-0036); controlled-language arms #06/#07 and `docs/evals/controlled-language.md`/screen assertion refreshed per SPEC-0128/0130 precedent (corpus treeHash `0b9709cf135b…`; historical freeze hash/measurement untouched); docs analysis discovery-and-handover, consumer guide `docs/guides/evidence-lifecycle.md` with verified actual commands/explicit no-store/#119 planned/retention/security/fallback/limits, contracts/evidence README/threat-model untrusted-Markdown/redaction/truncation/same-user no-sandbox-PKI/no trust uplift, README concise guide link; scope corrected and prompt re-stamped for 22 declared files; reviewer rounds rejected 5 findings (prototype-key verb dispatch, limit false store_missing, exception waiving missing observation, missing run/filter findings, exit-table docs mismatch) fixed/amended 7665a3e and approved; final gates docs-assurance 6 docs/2 SVG/4 Mermaid/3 advisory ext/0 errors, catalog 15/4/7, transparency 6 docs, evidence 6/0/0, evidence-context 20/20, CLI 32/32, controlled-language validator 12/0 + arms 17/17 + screen 29/29, full lib 617/617, tsc clean, boundaries 134 modules/404 deps/0, validate-skills 18, eval 137, spec-check holds, hook normal. No DB/vector/graph/daemon/hosted dashboard/distributed sync/MCP/embeddings/LLM verdict/autonomous planning/query DSL/new runner/mandatory runtime/deps/lockfile/package scripts/CI workflow/policy/agents/release workflow/tag/schema-authority-default behavior/trust uplift/silent scattered fallback/auto-GC-deletion/history rewrite/global-real mutation/paid draw; #119 EV3 portable bundles/export/CI publishing queued next horizon; #114 D4/D6-D11, #112/TASK-203/204, remaining #110/#111/#71/#70 and gated remainders stay queued/conditional/budget-gated. Retain canonical vocabulary/manifests; only the `docs/pipeline.md` policy block activates the next horizon.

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
capabilities `pipeline`, `evidence` and `evals`, and is closed; the next
horizon awaits a human policy commit. GitHub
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
