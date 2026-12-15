# Strategy reconciliation — roadmap #83, implementation and V1.0 baseline

Status: proposed reconciliation for review, 2026-12-15. This aligns the six
reference documents in this directory with GitHub roadmap #83, the repository's
current implementation and the `v1.0.0` baseline. It is not policy, not an
approved backlog and not authorization to dispatch any proposal. Grooming a
proposal still requires a spec, a horizon and `capabilities:` accepted by pdlc.
The reference proposals were originally produced for `agent-skills` (now
Peritia) and now inform the Peritia V2 strategy.

## Baseline

- Release: `v1.0.0` at `88f517c`; `package.json` version `1.0.0`.
- Catalog: 18 first-party skills; `skills.index.json` has the same 18 across
  pipeline, verify, observe, maintain, record and an empty reserved `data` scope.
- Evals: 126 cases parsed (124 runnable, 2 manual); Rust corpus is staged and
  unmeasured; experience-review comparison is not run.
- Governance: pdlc release tier A; harness freeze since SPEC-0081 still applies;
  the v2 program is the portfolio in #83 (`M0`–`M11`), and pdlc's active horizon
  is `V2.0.0`, the evidence-foundations horizon that hosts the first v2 spec
  (SPEC-0121). Legacy `V0.10`–`V0.15` manifests stay as history: V0.12.0 and
  V0.13.0 shipped their skills inside 1.0.0 and keep parked measurement drafts
  (SPEC-0117, SPEC-0118); SPEC-0103/0114 stay parked under V0.14.0.
- GitHub: roadmap #83 is open; native `Capability M0`–`Capability M11`
  milestones exist; old `0.12.0`, `0.13.0`, `0.15.0` milestones are closed; #30 is
  closed; #31, #33 and #83 are open without a portfolio milestone.

The proposals were measured against `c1f2d63` / package `0.10.1`. The catalog
table and counts already match V1.0; the V1.0 delta is SPEC-0120's fixture
rebuild, the `related-log`/`groom` path fix, archived SPEC-0120 with its run
record, closed orphan runs, the milestone reorganisation and the version bump.
No capability in the reference tables changed.

## Orientation

- **Roadmap #83** is the canonical planning grouping `M0`–`M11`; its entries are
  research, not approved specs (its completion policy says so).
- **pdlc release horizons** (`docs/milestones/V*.md`, `docs/pipeline.md`) still
  gate dispatch in this repository, but `V2.0.0` is the only active horizon and
  the `V0.x` entries are legacy release history, not strategy. GitHub milestones
  and pdlc horizons are different mechanisms: one tracks priority, the other
  authorizes work.
- **Proposal bodies** are preserved as written; this file records corrections and
  decisions. The capability reference's local work-package IDs were renamed
  `AS-0`–`AS-8` to stop colliding with the portfolio `M0`–`M11`.

## Proposal → roadmap → implementation → baseline

| Proposal area | #83 issues / portfolio | Existing implementation | V1.0 state | Disposition |
|---|---|---|---|---|
| Shared evidence kernel and promotion protocol (capability §5, §6, §11; languages L0–L1) | #37, #65, #56 / M0 | `scripts/check-evidence.mjs`, `spec-check.mjs`, `eval.mjs` isolation/replay, policy/spec hashes, `runs/metrics` sidecars, `scripts/lib/decision-contract.mjs`, `decision-replay.mjs`, `correction-proposal.mjs`, `tdd-signature.mjs`, `prose.mjs` | Partial primitives exist; no common envelope; harness freeze in force | **Experiment / ADR first:** inventory existing helpers and write the evidence-semantics ADR (#37); no greenfield kernel; keep new code outside the frozen eval/pdlc surface unless a human gate reopens the freeze |
| Independent evidence packet and fail-closed review gate | #38 / M1 | `review-code` skill, pdlc `review`/`verify`/acceptance, `check-evidence.mjs`; 126-case eval harness | Review workflow exists; gate enforcement lives in pdlc; no portable packet | **Fold + experiment:** build offline packet/pure-gate fixtures; decide pdlc as one adapter vs in-repo contract; do not duplicate pdlc state machine |
| Specification, implementation contract and scope receipts | #40, #39, #32 / M3 | groom/write-prompt/implement skills, `spec-check.mjs` (`files:`), SPEC-0103/0105/0111/0112 contracts, TDD signature | Skills exist; exact-path file check (#32) still open; no typed contract sidecar | **Adopt incrementally:** #32 is a small concrete harness fix; reuse decision/replay contracts; no mandatory vertical ceremony |
| Evolutionary bootstrap, progressive docs, risk overlays, provisioning | #49, #50, #51, #35 / M2 | `bootstrap-project-harness` (540-line SKILL.md, 19 steps), `harness-state.mjs`, template/reference/sensor parity tests; SPEC-0103 ready (V0.14.0); SPEC-0114 draft | Existing bootstrap is template-completeness; SPEC-0103 already scopes “loaded docs carry only what was decided” (B3) | **Fold into existing work:** run B0/B1/B2 plan-only slice as #49; fold B3 into SPEC-0103; sequence B5 after; Rust profile #35 stays P2 |
| Harness evolution, gate cost/ratchets, controlled improvement | #52, #48, #24 / M11 | `tighten-harness`; SPEC-0112 correction contract; SPEC-0114 harness cost review (draft); `related-log`, classification/compression experiments | Correction contract shipped as offline compose decision; model arms parked; no gate-cost review | **Fold:** SPEC-0114 first (read-only B7/#52); reuse correction/proposal contracts; no self-modifying policy or automatic gate retirement |
| Executable Knowledge Coverage (K0–K6) | #53, #54, #55 / M4 | `audit-docs`, `audit-code-quality`, `groom-backlog`, `write-implementation-prompt`, `review-code`, controlled-language/prose specs 0108–0111, `check-prose`/`check-staleness` | No obligation→predicate traceability; advisory extraction only proposed | **Experiment only:** K0 baseline + K1 deterministic candidate sensor as an offline, read-only slice; no automatic enforcement, no Markdown deletion, no new harness gate without evidence |
| Polyglot implementation and portable protocol (L0–L6) | #37, #56, #71 / M0, M5 | Node ESM `.mjs` scripts/tests; Python in `python-luminary`/bootstrap sensors; Rust `rust-luminary` scan/references/corpus | No TS toolchain or Rust kernel in repo; package has no dependencies | **Preserve:** keep `.mjs`; L0/L1 schema/inventory first; strict TS only for a grown Node component; Python for data/AST; Rust only as a pure readiness-kernel comparison against JS; no new runtime installed by default |
| Cross-harness selection, profiles, adapters (C0–C6) | #68, #69, #70 / M5 | `skills.index.json` scopes, `companion-skills.json` signal pins, README compatibility/install matrix, local skill shims | Catalog/index exists; no project selection manifest, resolver or adapter | **Trial first:** C0 Skillshare + C1 real-discovery inventory on isolated projects; project profiles separate from `skills.index.json`; no new installer, no permission implication |
| Data engineering, equivalence, modernization (D0–D10) | #72–#82, #20, #21 / M7, M8 | Reserved empty `data` scope; pinned `datacontract` companions (`SPEC-0085`); data corpus and composition decisions (`SPEC-0082`, `SPEC-0092`, `SPEC-0093`, `SPEC-0096`); #20/#21/#22 parked | Deliberate companion-first decision; no local data skills; no consumer trigger | **Defer:** optional extension only; preserve companion-first and no core pivot; D0–D2 local DuckDB experiment only after a real consumer; no new data top-level skills proactively |
| Existing skill depth briefs (review, prompts, luminaries, docs, quality, status, sync, etc.) | #41–#46, #34, #10, #8, #9, #25 / M6, M9 | SPEC-0116/0119/0120 (rust-luminary), SPEC-0038 (experience-review), SPEC-0036 ready (visual planning), SPEC-0037 draft (framing); SPEC-0117/0118 drafts (measurements); #34/#10/#8 open | Rust and experience skills shipped as draft/unmeasured; visual planning and framing not started; measurements need budget/preview | **Narrow open issues to remaining claims:** #34 → SPEC-0118 measurement; #10 → SPEC-0117 measurement/preview; #8 → SPEC-0036 dispatch when horizon allows; #9 → SPEC-0037 groom; #25 has no active spec. Remaining briefs wait for evidence |
| Release/operations, product outcomes, incident/retirement, AI eval | #47, #48, #44, #80, #20 / M10, M6, M11 | Release tier A; status/survey/tighten skills; SPEC-0114 cost review; no experiment/outcome runtime | No release-plan/incident/product-outcome artifacts | **Defer:** adopt only when a real consumer or artifact requires them; no new lifecycle ceremony for its own sake |

## Conflicts and recorded decisions

1. **Harness freeze vs new mechanisms.** `docs/pipeline.md` freezes new eval
   commands/flags/matchers/stages/isolation layers/store schema since SPEC-0081.
   First slices (#37, #38, #53/K1, #56) must stay in fixtures/scripts/skill
   content outside that surface until a human gate records evidence to reopen
   the freeze. `pdlc` itself is an external harness; changing it is a separate
   decision, not a repo edit.
2. **Tracking systems.** GitHub `M0`–`M11` is the v2 planning spine; pdlc `V*`
   horizons are dispatch authorization. `V2.0.0` is active and hosts the first
   v2 evidence spec; legacy `V0.14.0` (SPEC-0103/0114) is parked with the other
   deferred V0.x work, and `V0.12.0`/`V0.13.0` keep only parked measurement
   drafts (SPEC-0117, SPEC-0118). Old GitHub version milestones are closed.
3. **No mandatory PDLC.** Proposals are right that consumers must not need pdlc,
   AgentWorks or NSDH. This repository still uses pdlc for its own work; new
   artifact contracts must not require pdlc-specific fields to be useful.
4. **Milestone labels.** Capability-reference work packages are `AS-0`–`AS-8`
   (local), distinct from portfolio `M0`–`M11`. Bootstrap `B0`–`B8`, EKC
   `K0`–`K6`, cross-harness `C0`–`C6` and data `D0`–`D10` match #83. The
   language reference defines `L0`–`L5`; #56 covers `L0`–`L3` and #71 covers
   `L4`–`L6` — step 5 (packaging/platform decision/verification) is the only
   defined L4–L5 deliverable, so any L6 distribution follow-through must be
   written when groomed rather than assumed.
5. **Data scope.** Companion-first remains the measured decision; do not promote
   local data skills or revive parked #20/#21/#22 without a consumer trigger.
6. **First wave (consistent with #83):**
   - Core: SPEC-0121 grooms #37 (evidence inventory + contract schema/validator
     + trust-boundary note) as the first v2 spec; #38 offline packet/pure gate
     follows against that contract.
   - Independent, plan-only/read-only: #49/B0–B2 bootstrap slice; #68/C0
     Skillshare/visibility trial.
   - Legacy V0.14.0 specs SPEC-0103/0114 remain parked; their B3/B7 overlap is
     recorded above, not activated by the v2 horizon.
   - Advisory experiment after #37: #53/K0–K1 EKC extraction.
   - Defer: M7/M8 data, additional M9 profiles, M10/M11 expansion, any Rust/TS
     rewrite or new installer.

## Provenance

- Strategy references: `agent-skills-reference-index.md` and the six documents
  linked from it (extracted 2026-12-15; links corrected to lowercase).
- Roadmap: https://github.com/ricardowendell/peritia/issues/83 (updated
  2026-12-15 with native milestones and source anchors).
- V1.0 baseline: tag `v1.0.0` (`88f517c`), CHANGELOG `[1.0.0]`, `skills.index.json`,
  `package.json`, `docs/pipeline.md`.
- Existing specs/status: `docs/specs/`, `docs/specs/active/`,
  `docs/milestones/README.md`.
- First v2 spec: `docs/specs/active/SPEC-0121-shared-evidence-contract.md`
  (TASK-146, issue #37), authorized by `docs/milestones/V2.0.0.md`.
