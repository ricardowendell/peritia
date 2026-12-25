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
6. **First wave (updated by the V2 refinement below):**
   - Core: SPEC-0121 is the valid #37 contract core (inventory, schema, pure
     validator, fixtures, trust boundary); it still needs one real existing
     producer/consumer bound to it before #38 can consume receipts.
   - Independent, model-free, read-only: #65 evaluation-economics audit over
     the existing runner/stored runs may start alongside #37.
   - Follows #37 contract: #38 offline packet/pure gate; then focused REASONS
     (#40/#39) and adaptive Luminary (#43/#36) ablations.
   - Independent, plan-only/read-only: #49/B0–B2 bootstrap slice; #68/C0
     Skillshare/visibility trial.
   - Legacy V0.14.0 specs SPEC-0103/0114 remain parked; their B3/B7 overlap is
     recorded above, not activated by the v2 horizon.
   - Advisory experiment after #37: #53/K0–K1 EKC extraction.
   - Defer: M7/M8 data, additional M9 profiles, M10/M11 expansion, any Rust/TS
     rewrite or new installer.

## V2 refinement reconciliation (2026-12-15)

The GitHub issue refinements of 2026-12-15 take precedence over conflicting
procedural proposals in the reference documents; accepted guarantees and V1.0
evidence are preserved. This section records the delta against the state at
`d2a86b3` (clean `main`, no worktree or stash) and the repo is already
`ricardowendell/peritia` on both Git remote and GitHub.

1. **Already completed.** Peritia identity transition and V2 positioning;
   V1.0.0 baseline (`88f517c`) and catalog; reconciliation against #83; active
   horizon `V2.0.0`; SPEC-0121 groomed as `ready` (contract, fixtures, trust
   boundary only, not dispatched). No V2 implementation, evaluation audit, or
   uncommitted work exists yet.
2. **Still valid.** SPEC-0121's inventory/schema/pure-validator/fixtures/trust
   boundary and its frozen-harness non-goals; V1.0 skills, corpus, stored runs,
   accepted decisions; `.mjs` + existing helpers; harness freeze; human gates.
3. **Revised assumptions.** (a) #37 "first slice" now includes binding one real
   existing producer and consumer, which SPEC-0121 explicitly deferred to #38;
   this is a material scope extension, so propose it before editing/implementing
   the ready spec. (b) #65 audit is now an independent P0 first-wave item, not
   after #37. (c) REASONS is the engineering-intent shape to evolve, not replace;
   mandatory full scans and literal one-ratchet-per-pass are procedures to
   challenge, not invariants. (d) Skill evolution targets mechanisms/traits and
   ablations, not whole-skill vs no-skill only. (e) Verification moves to cheaper
   E0–E4 levels only where the guarantee holds there; E3/E4 remain required for
   actual agent discovery/use. (f) #37 refines execution identity vs grading
   identity and safe regrading without a second evidence framework.
4. **Reusable components.** `scripts/lib/evals/{cache,schedule,rejudge,isolation,
   result,report,execute,fixture,runcheck,runs}.mjs` and `eval.mjs`
   levels/resume/early stop/cache/resume; `scripts/lib/{decision-contract,
   decision-replay,correction-proposal,tdd-signature,prose}.mjs`;
   `check-eval-run.mjs`, `check-evidence.mjs`, `spec-check.mjs`,
   `check-sensor-parity.mjs`, `check-staleness.mjs`; the stored eval store at
   `~/.local/share/opencode/evals/runs` (561 runs, 531 summaries; repo
   `runs/metrics/` is separate pdlc delivery evidence, not eval economics);
   existing REASONS Prompt Notes in `groom-backlog`; Python/Rust luminaries and
   their scanners/corpus. Reuse, do not rebuild: E0–E1/E2 are largely existing
   mechanisms.
5. **Conflicts or gaps.** Resolved by the 2026-12-15 amend/groom and grilling
   pass: canonical terms are in `docs/glossary.md`, the shared-kernel decision is
   recorded in `docs/decisions/ADR-0002-shared-evidence-kernel.md`, and
   SPEC-0121 uses one flat receipt envelope with execution/grading identity,
   `derived_from` for safe regrading, fail-closed `not_applicable`/duplicates and
   the dedicated producer/consumer binding (`checkRun` → `check-eval-run.mjs`
   through `scripts/lib/evidence-adapter.mjs`) without a second framework. The
   `V2.0.0` manifest hosts #37, #65, #36, #29 and #56; the remaining M0 items are
   groomed as SPEC-0122/TASK-147 (eval store only, no pdlc `runs/metrics`),
   SPEC-0123/TASK-149 (above-root fixture under `evals/rust-luminary/workspaces/`
   so default fixture scan is untouched), SPEC-0124/TASK-148 (contract 1.0.0
   extension with additive manifest-declared checker count bounds) and
   SPEC-0125/TASK-150 (SPEC-0121 JS gate baseline plus strict TypeScript and
   bounded Rust candidates). No conflicts with accepted guarantees; no new trait
   engine, evaluation framework, policy engine, DSL or runtime is authorized.
6. **Revised first vertical slice.** Keep one path: (i) run the model-free #65
   audit read-only as SPEC-0122; (ii) execute SPEC-0121 (#37) as contract +
   identity separation + one real existing producer/consumer with deterministic
   negative fixtures; (iii) #38 consumes that receipt in an offline packet/pure
   gate, with E3 confirmation that the agent actually uses it. Execution/grading
   identity is modeled in the receipt/validator decision, not a second
   framework; grading identity stays separate from immutable execution
   artifacts. REASONS/Luminary trait work stays subsequent bounded work.
7. **#65 audit scope (model-free, read-only, no paid matrix).** Inventory
   existing levels/parallel draws/early stopping/resume/compatible-arm cache/
   replay/regrade/staleness/isolation/contamination/infrastructure
   classification; then measure from recorded runs where possible: staging,
   inference, tool-execution, grading, queue/wall time, tokens, provider
   aborts/retries, contaminated/unusable executions, repeated equivalent runs,
   cache hits/misses and invalidation reasons, and low-discriminating cases.
   Mark unavailable telemetry unknown; separate clean behavioral outcomes from
   infrastructure failures; rank opportunities by observed cost, not assumption;
   preserve historical runs.
8. **Tests and evidence required.** E0 deterministic fixture/validator tests
   (all rejection classes, unknown never passes, determinism, no I/O/network);
   existing `spec-check`, `eval.mjs check`, sensor parity and selftest; for the
   audit, a reproducible report/script over stored runs with exact commands,
   denominators and unknowns; for #38, negative fixtures (red check + approval,
   stale, scope violation, optional, unauthorized exception, forged receipt) and
   an E3 check of actual use. No paid draw without separate budget approval.
9. **Deferred.** REASONS full evolution/stable IDs and structured projection;
   adaptive Luminary lenses and selective sensors (beyond #36 bug fix); trait
   profiles/#69 configuration; broader #52 coherent guarantee sets; #29 live
   model evaluation; #53/#54 EKC, #48 scorecard/retirement; data/M7–M8, extra
   M9 profiles, M10/M11 expansion, #56 language experiment, any rewrite,
   registry or new runtime. Legacy SPEC-0103/0114 stay parked; P0 work does not
   expand M0 to all capabilities.

## M1 verified-review reconciliation (2026-12-16)

M0 (`SPEC-0121`–`SPEC-0125`) is merged; `V2.0.0` stays release history.
`V2.1.0` is the active verified-review horizon for issue #38 with capabilities
`evidence` and `evals`; no new capability name is added.

- **Glossary/domain.** `docs/glossary.md` now carries ReviewPacket,
  ReviewFinding, ReviewVerdict, ReviewGateDecision, AcceptanceCriterion and
  Review exception. `Obligation` stays reserved for #40/#39; M1 criteria are
  positional `AC-1..n` bound to the spec digest and AC text digest.
- **Sequence.** `SPEC-0126` (TASK-151, ready first slice) freezes the offline
  artifacts and pure gate using `scripts/lib/evidence-contract.mjs`; `SPEC-0127`
  adds the read-only collector (subject/working-tree digests, spec/scope/ACs,
  declared check descriptors, embedded command receipts, exact fresh-reuse
  binding, no TTL, subject-drift fail-closed); `SPEC-0128` (TASK-130) integrates
  `review-code` and preserves the Markdown `VERDICT:` contract and read-only
  boundary, with legacy fallback labeled advisory/incomplete; `SPEC-0129` is a
  budget-gated E3 comparison draft. An ADR/task records the pdlc-adapter versus
  in-repo decision after E1 evidence; pdlc is not a dependency.
- **Artifacts.** `ReviewPacket` contains no findings/verdict; it binds explicit
  base/head/working-tree/reviewed-subject digests, spec/scope/AC digests,
  declared checks, embedded canonical EvidenceReceipts and claimed exceptions
  (no signature/identity verification in M1; optional expiry checked only with a
  caller-supplied `now`). `ReviewFindings` binds `packet_digest` and carries
  blocking/should-fix/nit findings with criterion/rule/file/evidence/action plus
  AC dispositions; `ReviewVerdict` binds packet/findings digests with semantic
  APPROVE/REJECT/withheld and is not merge authority. Gate decision precedence:
  deny on invalid/stale/untrusted evidence, required fail, scope violation,
  blocking finding, semantic REJECT or unauthorized/mismatched exception;
  incomplete on missing/unknown/error evidence, missing AC coverage or withheld
  verdict; requires_approval for a matching caller-supplied authorized exception
  or required approval; allow otherwise. All reasons are preserved.
- **Scope/check boundaries.** Scope reuses `speccheck.mjs` `files:` semantics
  (trailing `/` subtree; #32 stays separate). Collector runs only explicit check
  descriptors (no shell interpolation, installs or network) and fails closed on
  reviewed-subject drift while allowing/disclosing ignored temp artifacts.
- **Reuse.** Evidence bases from #37 are accepted when fresh and trusted, always
  labeled (`execution`, `replay`, `derived_grading`, never reported as new
  execution); subject/policy/required-input/execution binding is exact, no TTL;
  semantic REJECT blocks green evidence and model APPROVE never overrides gate.
- **Reuse of code.** One pure `scripts/lib/review-gate.mjs` (M1a); M1b adds a
  separate collector module + `scripts/review-packet.mjs` CLI; reuse
  `speccheck.mjs` and `evidence-contract.mjs`; no policy engine, review state
  machine, eval-harness change or pdlc dependency.
- **M1 closure state (2026-12-16).** `SPEC-0126`, `SPEC-0127` and `SPEC-0128`
  are merged with E0/E1 evidence in `docs/evals/`; `ADR-0003` records the
  portable in-repo review boundary and defers any pdlc adapter. `SPEC-0129`
  (TASK-153) was initially drafted with a pending-budget limitation, then
  approved by the operator for 52 draws on `opencode-go/deepseek-v4.1-flash`
  and merged with E3 results in `docs/evals/review-enforcement-behavior.md`.
  Exact two-repetition screening outcomes: Arm A legacy snapshot had 4/20 false
  approvals (22/26 final verdicts correct), Arm B enforced skill had 0/20 false
  approvals, 26/26 correct verdicts and `GATE:` decisions, and both blocked
  0/6 allow cases; one assertion prose limitation, one shell-`cat` skill-gate
  miss, one internal retry, unknown USD cost and token/duration totals are
  disclosed. No unsupported rate or generalization claim follows from this
  screen. `SPEC-0130` then aligned the `review-code` main skill text/output/
  guardrails with the evidence-packet reference and refreshed the controlled-
  language review-code surface (`4079443f39bd…`, 12 cases/0 findings) without
  altering the historical screen or frozen E3 corpus/report.

## M2 evolutionary-bootstrap reconciliation (2026-12-16)

M1 (`SPEC-0126`–`SPEC-0130`) is merged and `V2.1.0` is history. `V2.2.0` is the
active evolutionary-bootstrap horizon for portfolio M2 / issue #49 with
capabilities `pipeline` and `evals`; `evidence` is added only if a later
readiness slice needs it. No tag/release is cut by this activation.

- **First vertical slice.** `SPEC-0131` (TASK-155) covers B0 baseline
  characterization plus B1 versioned read-only `RepositoryObservation` via
  `observe`/`--json`; `SPEC-0132` (TASK-156) follows after B1 with B2 plan-only
  minimal bootstrap for `investigate_hypothesis` and
  `implement_vertical_slice`, proven on empty Python research versus durable
  fixtures. No paid draws; deterministic fixtures/plans only.
- **Compatibility boundary.** Legacy `harness-state.mjs` `stateOf`, text
  output, exit codes and smoke behavior stay unchanged. The new pure
  observation never executes repository scripts, installs, writes or opens the
  network; configured/observed is not verified or enforced. `ADR-0004` records
  the facade/pure-observation/plan-only boundary and `docs/glossary.md` adds
  Capability, Provider, ProjectActivity, Requirement, Gap, Change plan and
  Readiness while reusing Observation (Slot stays a legacy implementation
  detail).
- **B2 plan-only.** Pure rules choose requirements independently of template
  completeness, preserve existing providers/binding policy, reference existing
  template fragments by path (no inline generated content or apply/write path)
  and return a versioned deterministic `BootstrapChangePlan` JSON plus a small
  renderer. Evidence compares full bootstrap/static minimal/contextual file and
  control sets deterministically, not a behavioral rate.
- **Task/slice folding.** New TASK-155 (B0+B1) and TASK-156 (B2); existing
  TASK-128 remains the later B5 bounded apply/verification slice with its
  original apply-twice/preserve criteria and a dependency note from B2.
- **Deferred.** B3 progressive documentation (regroom parked `SPEC-0103` from
  `V0.14.0`, remove stale `depends_on: SPEC-0036`), B4 risk/readiness and B5
  provisioning wait for later horizons/specs; #35 Rust stays P2; TASK-127 and
  TASK-132/SPEC-0114 remain outside M2.
- **First-slice closure (2026-12-16).** `SPEC-0131`/TASK-155 and
  `SPEC-0132`/TASK-156 are merged with evidence in
  `docs/evals/bootstrap-baseline.md` and `docs/evals/bootstrap-plan.md`:
  frozen 10-case observation corpus + pure `observe`/`--json` (legacy facade
  unchanged, no script/network/write, 49 tests), and deterministic plan-only
  `BootstrapChangePlan`/renderer (research vs durable summaries `1/5/0/8/1`
  vs `1/7/1/4/2`; existing black/pytest preserved; 55 tests). No paid draws,
  no SKILL/template/history/E3 changes, no tag. B3/B4/B5 and #35 remain
  deferred; TASK-128 keeps B5 apply/verify.

## M2 continuation — progressive bootstrap and readiness (2026-12-16)

`V2.2.0` closed the B0–B2 first slice (`SPEC-0131`, `SPEC-0132`) and remains
history. `V2.3.0` is the active continuation horizon for portfolio M2 / issue
#50, authorizing capabilities `pipeline`, `evidence` and `evals` (the `evidence`
capability covers the profile/requirements/gap/readiness contracts and their
fixtures). No tag or release is cut by this activation and no paid budget is
implied.

- **B3 progressive documentation (`SPEC-0133` / TASK-157).** Folds the parked
  `SPEC-0103` loaded-doc boundary (accepted constraints versus recommendations,
  thresholds owned by tool config, loaded documents carry only accepted or
  confirmed statements, no hypothesis written into a loaded file) into the
  broader B3 slice. In incremental mode the skill and planner discover existing
  knowledge paths, preserve existing product/architecture/tracker/ADR/config
  owners and create only triggered minimal `README.md`/`AGENTS.md` from observed
  commands and decisions; there is no mandatory canonical docs tree, no empty
  stub creation, no invented product direction and no forced PDLC. The pure
  planner exposes deterministic knowledge/artifact-trigger facts; if `SKILL.md`
  or templates move, the controlled-language case #10 record and corpus hash
  note are refreshed without altering the historical paid-screen result.
- **B4 risk overlays and readiness (`SPEC-0134` / TASK-158).** Adds a scoped
  `ProjectProfile` with tri-state risk overlays (`sensitive_data`,
  `destructive_operations`, `external_consumers`: `present|absent|unknown`),
  activity-scoped `RequirementSet`, `Gap` and `ReadinessReport`. Missing or
  unknown risk answers default to `unknown` and trigger a focused question or
  conservative restriction; a missing mandatory safeguard for an applicable risk
  blocks/incompletes the activity; optional gaps do not block unrelated work;
  readiness is activity-specific and is not execution or merge authorization.
  Existing providers and binding policy are preserved, and the planner emits
  immediate safeguards for a sensitive high-risk prototype even in exploratory
  research.
- **Comparison and closure.** Frozen four-project corpus: empty Python research,
  empty Python durable application, mature non-default toolchain and sensitive
  high-risk prototype. Deterministic evidence compares current full bootstrap
  (29 Python template targets), static minimal baseline and contextual plans
  with exact counts, deferrals, unknown requirements and limitations; no paid
  draws or behavioral-rate claims. After both specs merge, update the horizon
  closure, run gates and close issue #50; #51 (B5–B6), #35, #40/M3 and other
  portfolios remain open/deferred.
- **Retired spec.** `SPEC-0103` left `docs/specs/active/` as a parked record
  folded into `SPEC-0133`; `TASK-133` is `Won't Do` with the folding note, and
  `SPEC-0036`/`SPEC-0038` keep their historical `blocks` links untouched.
- **Closure state (2026-12-16).** `SPEC-0133` (B3) and `SPEC-0134` (B4) are
  merged with evidence in `docs/evals/bootstrap-docs.md` and
  `docs/evals/bootstrap-readiness.md`: incremental doc discovery/loaded-doc
  boundary (61 bootstrap tests at B3 closure; controlled-language arm #10
  source `44ad1967…`/corpus `b0a603e9…`; historical screen untouched) and
  pure risk-overlay readiness plus the four-project deterministic comparison
  (8 readiness + 3 planner tests, 72 bootstrap tests total; sensitive
  prototype blocked by missing mandatory safeguard with unknown destructive
  question/restriction; mature non-default black/pytest preserved; research/
  durable plans `1/5/0/8/1/15` vs `1/7/1/4/2/15`; no paid draws). No tag was
  cut. Issue #50 closed; B5 (`TASK-128`), B6 / #51, #35 and #40/M3 stay
  deferred for later horizons.

## M2 completion — bounded provisioning and operational foundations (2026-12-16)

`V2.3.0` closed B3/B4 and issue #50. `V2.4.0` is the active horizon that closes
the remaining M2 portfolio issues #51 and #35 with capabilities `pipeline`,
`evidence` and `evals`; no paid budget or tag is implied. M3 (`#40`, `#39`,
`#32`), B7 (#52), EKC (#53–#55), data/M7–M8 and other portfolios wait for later
horizons.

- **Split #51 (`TASK-128`/`TASK-159`).** `SPEC-0135` (TASK-128) is B5 bounded
  provisioning: plan preimage digests, exact path scope, prerequisites/effects,
  explicit caller-supplied approval binding the plan digest/scope/freshness,
  bounded additive file/key apply with atomic write, idempotent repeat, scoped
  rollback and refusal of stale, unauthorized, conflict, symlink/path-traversal
  plans. The existing B2–B4 planner remains write-free/content-free;
  no installs, network or model self-approval. `SPEC-0136` (TASK-159) is B6
  operational foundations: isolated test-runner positive/negative fixtures and
  exit semantics (valid run, failing test, no tests, import/collection error),
  minimal domain-language/invariant/ADR knowledge triggers and one explicit-rule
  architecture fitness-function example reusing existing helpers without
  mandatory external tools or speculative thresholds.
- **Rust profile (#35).** `SPEC-0137` (TASK-160) adds Rust workspace and
  single-crate detection/observation/planner/templates for `fmt --check`,
  `clippy -D warnings`, tests and dependency policy while preserving existing
  Rust toolchain/hook/config/CI choices and all TypeScript/Python behavior;
  deterministic staged Rust fixture/eval case, no installs, no forced nightly,
  no optional sensor required.
- **Closure.** After the three slices merge, close #51 and #35 with evidence,
  update the #83 M2 checkboxes, close the horizon, run preflight/lint/selftest,
  push `main` and review open issues. Existing split issue text in #51 body and
  local TASK-128 notes remain traceable; no historical evidence/ADR is edited.
- **Method.** Reuse pure ESM `.mjs`, existing `tdd-signature`/evidence helpers,
  template/parity fixtures and independent read-only reviewer gates. No new
  runtime dependency, policy DSL, eval-harness change or paid draws.
- **Closure state (2026-12-16).** `SPEC-0135` (B5 bounded approved apply),
  `SPEC-0136` (B6 operational runner/triggers/rules) and `SPEC-0137` (B8 Rust
  profile) are merged with evidence in `docs/evals/bootstrap-apply.md`,
  `docs/evals/bootstrap-operational.md` and `docs/evals/bootstrap-rust.md`:
  apply refusals/idempotence/rollback and four frozen shapes; runner outcomes
  and triggers/fitness/invariant/advisory with real Node fixtures and frozen
  pytest shapes (pytest binary absent); Rust workspace/single-crate detection,
  template command set, collisions/preservation and staged eval case #24
  (127 total cases/125 runnable/2 manual), 90 bootstrap tests, controlled-
  language arm #10 source `87d2b030…`/corpus `ab2b7466…`, 46 controlled-language
  tests and CLI 12/0, preflight/lint/selftest green, no paid draws/tag. Issues
  #51 and #35 closed; M2 complete. M3 `#40 → #39 → #32`, B7 #52, EKC #53–#55,
  data/M7–M8 and other portfolios stay deferred for later horizons.

## M3 — verified specification and implementation contracts (2026-12-16)

`V2.4.0` closed M2 (issues #51 and #35). `V2.5.0` is the active horizon for
portfolio M3 (#40, #39, #32) with capabilities `pipeline`, `evidence` and
`evals`; no paid budget or tag is implied. ADR-0005 records the boundary:
existing Markdown/frontmatter stays authoritative, contracts are deterministic
projections with stable IDs bound to the spec digest, helpers stay standalone
and opt-in, and review-code/pdlc/frozen harness contracts remain unchanged.

- **Task reconciliation.** `TASK-126` belongs to #39's prompt-contract slice
  (`SPEC-0141`); its reuse-default criterion moves with `TASK-164`
  (`SPEC-0142`) and is recorded in the task comment. TASK-124/125 are delivered
  bootstrap prior art; #9 stays deferred to M6. #61/#62 remain closed duplicates;
  the #39 ↔ #32 cycle is split by defining exact-path scope in the contract and
  enforcing it locally in #32.
- **Order and slices.** `SPEC-0138` (#32 / TASK-161) tightens `spec-check` and
  CONTRIBUTING to exact file paths and enumerates active specs that still use
  globs. `SPEC-0139` (#40A / TASK-162) adds SpecContract/SpecReadinessReport and
  updates groom-backlog/find-blind-spots with proportional optional profiles,
  blocking questions and accepted-risk owner/scope. `SPEC-0140` (#40B /
  TASK-163) records accepted decisions, ADR supersession/index atomicity and
  confirmed-only glossary evolution. `SPEC-0141` (#39A / TASK-126) adds the
  implementation contract/prompt split with Required/Suggested origin, REASONS
  conservation, exact scope and `contract_sha`. `SPEC-0142` (#39B / TASK-164)
  binds implementation receipts to trusted evidence, rejects fabrication and
  supports characterization/spike/documentation/refactor exceptions and the
  reuse-default comparison.
- **Domain decisions.** Spec readiness is `SpecReadinessReport` (bootstrap keeps
  `ReadinessReport`/`Requirement`); `Obligation` is REASONS/spec intent;
  `DecisionRecord` covers accepted human decisions only while candidates and
  hypotheses stay in `OpenQuestionSet`/working text; `docs/glossary.md` accepts
  confirmed terms only. Semantic authority is the existing human-owned
  `status: ready` gate plus caller-supplied authority for decisions/glossary;
  helpers never infer or flip status. The optional profile values are
  `trivial|bug|feature|refactor|spike|data-migration` with no prose inference.
- **Dogfooding and limits.** After each relevant slice merges, the new skills
  and read-only helpers are exercised on real M3/next specs, prompts and diffs
  (readiness before ready, prompt contract for S5, retrospective S5 receipt and
  next-slice live pilot; no manufactured ADRs). Validators stay advisory/opt-in,
  no retroactive gate, no historical rewrite, no paid A–E or overhead draws;
  staged eval cases only.
- **Closure.** After all five slices merge, close #32/#40/#39 with evidence,
  update #83, close the horizon, run preflight/lint/selftest, push only with
  explicit approval and review open issues. No tag is cut.

### M3 re-scope — interactive discovery before further contracts (2026-12-16)

After the readiness baseline (`SPEC-0138` exact paths and `SPEC-0139` spec
contract/proportional readiness) merged under `V2.5.0`, a human re-scope keeps
M3 under the existing portfolio/issues but separates conversation quality from
further formalization.

- **`V2.5.0` closed as the readiness baseline.** Its manifest/closure now claims
  only `#32` and `#40A`; unstarted `TASK-163` (#40B decisions/domain),
  `TASK-126` (#39A implementation contract/prompt) and `TASK-164` (#39B receipt)
  remain To Do for later horizons. `#39` moves to a later verified-implementation
  horizon; `#40` stays open for discovery and later formalization. Git history
  preserves the original five-slice activation.
- **`V2.6.0` active — Interactive engineering discovery** with capabilities
  `pipeline`, `design`, `evals`. Three slices: `SPEC-0140`/TASK-165 freezes the
  current `find-blind-spots` baseline, pins upstream `grill-with-docs` metadata
  only if verifiable, defines guarantees/candidate thresholds marked unmeasured,
  and adds the model-free `docs/analysis/discovery/` corpus with a pure
  validator/read-only checker; `SPEC-0141`/TASK-166 evolves the skill (keep id
  and adversarial triggers) with one material question per turn, recommended
  answer/trade-off or open-ended question, repository grounding, proportional
  stop, no silent consent, progressive domain-modeling reference and offer-only
  `record-decision` handoff (no auto ADR/glossary writes; `record-decision`
  and `groom-backlog` unchanged); `SPEC-0142`/TASK-167 records deterministic
  scripted checks, one fresh human-reviewed Peritia dogfooding session (candidate
  topic: persistent `DecisionFrontier`) and limitations/promotion status.
- **Boundaries.** No persistent decision graph/persistence this horizon:
  `DecisionFrontier` is the later full-graph term and `OpenQuestionSet` its
  unresolved readiness view. The skill package stays portable Markdown; the
  symbolic corpus/checker is a Peritia-side opt-in instrument outside skills and
  the frozen single-prompt eval runner. No paid A/B/C runs, runner change,
  external-repo dependency, new public domain skill, mandatory files or tag.
  The planning conversation itself is not dogfooding evidence; a fresh session
  after implementation will be used. `docs/roadmap.md` active-horizon drift was
  corrected during this re-scope.

### V2.6 closure (2026-12-16)

`SPEC-0140` (baseline/protocol/corpus/checker), `SPEC-0141` (adaptive
`find-blind-spots` + progressive domain-modeling reference) and `SPEC-0142`
(post-baseline dogfood scenario + fresh human-reviewed Peritia session) are
merged. Evidence: `docs/evals/discovery-protocol.md`,
`docs/evals/adaptive-discovery.md` and `docs/evals/discovery-evaluation.md`;
13 protocol tests, 268 lib tests, 575 eval-lib tests, corpus+session CLI valid
(13 scenarios), validate-skills clear, eval check 130 clean, sensor parity 2/2.
The fresh session recorded the explicit human decision to persist a
`DecisionFrontier` only for consequential unresolved decisions or resume need;
the skill remains portable Markdown and the instrument opt-in, with efficiency
targets unmeasured and no paid draw, runner/skill change, persistent frontier,
mandatory gate or tag. `V2.6.0` is closed and remains policy-active until the
next human horizon commit; `#32` is delivered/closed, `#40` stays open for later
formalization, and `#39`/deferred tasks wait for later horizons.

## V2.7.0 — Composable CLI foundation (2026-12-16)

`V2.6.0` closed after SPEC-0140–SPEC-0142. `V2.7.0` is the active horizon for
M5 portfolio CLI0 (#85), capabilities `pipeline` and `evals`: a local,
dependency-free Node 24 ESM `peritia` CLI entry point that migrates only
`eval list`, `eval check` and `skill lint` through static dispatch and argv
forwarding without shell. The slice keeps the `.mjs`/Node 24 toolchain from
SPEC-0125/#56 (no Rust rewrite), preserves legacy scripts/flags/outputs/exits,
and adds no registry/global install, new runtime, gate/policy change or paid
model/network behavior. CLI1–CLI4 (#86–#89) remain later independently groomed
slices.

- **Reconciliation.** No local task or spec existed for CLI0; the issue was a
  planning item with empty labels and M5 milestone. `TASK-168`/`SPEC-0143` were
  created for this slice. The inventory covers the current 29 non-test
  top-level `scripts/*.mjs` entry points (including the M3 additions) and
  classifies public capability vs maintainer-only vs experiment; existing
  `eval.mjs`, `validate-skills.mjs`, package scripts, hooks and CI remain
  untouched. Root semantics are explicit: eval forwards `--root <path>` and
  otherwise preserves legacy installed-root discovery; `skill lint` requires
  `--root <path>`; relative paths resolve from the caller cwd as in legacy
  scripts. Help/version are model-free and wrapper-owned; child output/exit/
  signal semantics are inherited/spawned without reinterpretation.
- **Evidence/limits.** `docs/cli.md` documents the inventory, contract,
  migration map and consumer example; `docs/evals/cli-foundation.md` records
  parity tests, startup samples and exact commands/results. No full CLI surface,
  before/after benchmark claim, paid eval, skill edit, registry release or tag
  is implied.

## V2.7 closure (2026-12-16)

`SPEC-0143`/TASK-168 (#85 CLI0) is merged: `docs/cli.md` inventories 29
non-test top-level scripts (9 public, 10 maintainer, 10 experiment) with
callers/flags/IO/exit/side-effects/root/model-network notes, the CLI contract,
root semantics and CLI0→CLI1–CLI4 migration map; `bin/peritia.mjs` static
dispatch forwards `eval list`, `eval check` and `skill lint --root <path>`
without shell, with model-free help/version, preserved stdio/exits/signals and
local package bin/engines mapping; 9 parity/contract tests and evidence
`docs/evals/cli-foundation.md` with honest startup samples pass. Gates: 277 lib,
575 eval-lib, 90 bootstrap tests; validate-skills clear; eval check 130 clean;
sensor parity 2/2; spec-check ok. No legacy script/gate/skill/paid/registry/
policy change or tag. `V2.7.0` is closed and remains policy-active until the
next human horizon commit; CLI1–CLI4 (#86–#89) and deferred M3/M5 work wait for
later horizons.

## V2.8.0 — Verified implementation contracts (2026-12-16)

`V2.7.0` closed after CLI0. `V2.8.0` is active for M3 #39 (P0) with capabilities
`pipeline`, `evidence` and `evals`: `SPEC-0144`/TASK-126 adds a deterministic
implementation contract/prompt validator preserving REASONS, stable IDs/modality,
Required/Suggested origins, spec/contract digests, read/write scope and
authorized exceptions, updating `write-implementation-prompt` and arms 08–09;
`SPEC-0145`/TASK-164 adds an evidence-bound implementation receipt/closeout
rejecting fabricated/stale/unknown claims, supporting red-green,
characterization, docs-only/spike and behavior-preserving refactor paths and
reuse-default comparison, updating `implement-from-prompt` and arms 01–03 (arms 04–05 keep unchanged fixture surfaces).
Dogfood the prompt contract on SPEC-0145 and the receipt on actual diffs/tests;
paid draws are authorized only within the 24-scored-draw screening cap for
staged single-prompt workflow-overhead questions, never as gate/promotion or
for multi-turn/CLI/external dogfooding. Review/pdlc/frozen eval-runner surfaces
remain unchanged; no tag.

## V2.9.0 — Decision integrity and verified specification formalization (2026-12-16)

`V2.8.0` closed after SPEC-0144–SPEC-0145. `V2.9.0` is active for M3 #40
remaining (P0) with capabilities `pipeline`, `evidence` and `evals`:
`SPEC-0146`/TASK-163 adds accepted-only DecisionRecord/glossary validation and
an optional transactional ADR/index supersession helper updating
`record-decision`; `SPEC-0147`/TASK-169 adds a narrow optional persistent
`DecisionFrontier` (only for consequential unresolved decisions or resume
need), confirmed domain projection where a consumer benefits and readiness
integration with `SpecReadinessReport`/`groom-backlog`. Dogfood the fresh
discovery session decision as a real ADR via the helper, validate accepted
glossary terms and prove readiness blocks a real spec with an unresolved
blocker. No invented domain, mandatory ceremony, second ADR writer, paid draws,
review/pdlc/frozen-runner change or tag.

## V2.9 closure (2026-12-17)

`SPEC-0146`/TASK-163, `SPEC-0147`/TASK-169 and `SPEC-0148`/TASK-170 (split
from TASK-169 at grooming) are merged and closed for the deterministic M3
formalization slices. `docs/evals/decision-integrity.md`,
`docs/evals/decision-frontier.md` and `docs/evals/domain-projection.md` record
20/9/7, 25/4/6 and 11/17/5 frozen fixtures, 8+5+5 tests, exact
commands and limitations. Dogfooding recorded the fresh discovery decision as
ADR-0006 with an append-only index row via the new transactional helper and
validated 43 accepted glossary terms (0 findings); the frontier CLI blocked the
real SPEC-0147 spec copy with an unresolved blocker while keeping its file
status untouched; the real accepted glossary projected 43 terms with provenance
and `source_digest 0a9ea3f9…` without modifying Markdown. Gates on main:
preflight ready, validate-skills clear, eval check 135 cases (133 runnable/2
manual/133 fixtures) no findings, 309 lib/575 eval-lib/90 bootstrap/46
controlled-language tests, controlled-language 12/0 with frozen corpus
unchanged (84058851…), sensor parity 2/2, check-evidence 6 docs/0 errors.
No paid draw, controlled-language arm change, review/pdlc/frozen-runner change
or tag. `#40` stays open only for budget-gated behavioral/experiment comparisons
and later integration work; `#39`/TASK-126/TASK-164 remain closed. `V2.9.0` is
closed; the next horizon awaits a human policy commit (CLI1 #86 remains open).

## V2.10.0 — Evidence and review CLI (2026-12-17)

`V2.9.0` closed after SPEC-0146–SPEC-0148. `V2.10.0` is the stretch horizon for
M5 CLI1 (#86) with capabilities `pipeline`, `evidence` and `evals`:
`SPEC-0149`/TASK-171 extends `bin/peritia.mjs` static dispatch with `review
packet`, `review gate`, `evidence run` and `evidence audit` over the existing
verified file/JSON contracts of `review-packet.mjs`, `check-review-gate.mjs`,
`check-eval-run.mjs` and `check-evidence.mjs`, preserving legacy outputs, exits,
signals and trust boundaries and distinguishing read-only assessment from the
explicit fail-closed gate. Docs/tests/evidence and real review-fixture
dogfooding only; no new schema, review engine, policy, legacy flag change,
paid draw or tag.

## V2.10 closure (2026-12-17)

`SPEC-0149`/TASK-171 (#86 CLI1) is merged and closed. `docs/cli.md` records
the four wrapped legacy scripts and verified file/JSON contracts, trust
boundaries, assessment-vs-explicit-gate distinction, consumer examples and the
five post-CLI0 helpers not wrapped. `bin/peritia.mjs` dispatches `review
packet`, `review gate`, `evidence run` and `evidence audit` statically with
preserved legacy stdout/stderr/exit/signal parity, no shell/flag rewriting/JSON
wrapper, no writes/model/network/shell and unchanged four imports.
`docs/evals/cli-evidence-review.md` records exact commands/results, all 13 real
review fixture decisions, malformed/missing/unknown-option exit 2 parity,
spaces/outside-repo paths, temp-git review-packet parity, evidence run/audit
parity, local packet/findings/verdict payload dogfooding and limitations.
Gates on main: preflight ready, validate-skills clear, eval check 135 cases
(133 runnable/2 manual/133 fixtures) no findings, 14 CLI/314 lib/575 eval-lib/90
bootstrap/46 controlled-language tests, controlled-language 12/0 (frozen corpus
unchanged 84058851…), sensor parity 2/2, check-evidence 6 docs/0 errors. No new
schema/review engine/policy, legacy script/fixture/skill/eval change, paid draw
or tag. `#86` closes with this evidence; CLI2–CLI4 (#87–#89) remain open;
`V2.10.0` is closed pending the next human horizon commit. Paid screening
budget (cap 24 scored draws) was not used; no behavioral/efficiency claim.

## V2.11.0 — Evaluation and read-only spec/bootstrap CLI (2026-12-17)

Human policy activation: `V2.11.0` is active for M0/M3 CLI follow-ons #87 and
#88 with capabilities `pipeline`, `evidence` and `evals`. `SPEC-0150`/TASK-172
(CLI2) exposes `eval run/compare/inspect/economics` over `scripts/eval.mjs` and
`scripts/audit-eval-economics.mjs` with preserved legacy behavior, explicit
paid boundaries, no cost aggregation and temp-`PATH` `opencode`-stub tests;
`SPEC-0151`/TASK-173 (CLI3 read-only) exposes `spec check/contract/frontier/
project`, `implementation contract/receipt` and `bootstrap state/rust` over
existing read-only CLIs, documenting `spec check` cwd/git-root semantics and
plan-only `bootstrap rust --plan` while deferring bootstrap plan/readiness/
apply adapters, `adr-transaction --apply` and approval/stale-plan authority
operations (#88 remains open). `SPEC-0151` depends on `SPEC-0150` because both
extend the same CLI wrapper, docs and tests. #65 remains deferred pending a
concrete authorized comparison or reusable protocol consumer. No
implementation, dispatch, paid draw or tag is authorized by this policy
activation; gates on main: `pdlc groom` 36 specs consistent and `pdlc preflight`
ready, and `pdlc plan` orders SPEC-0150 in wave 1 and SPEC-0151 in wave 2
(waiting for SPEC-0150).

## V2.11 closure (2026-12-17)

`SPEC-0150`/TASK-172 (#87 CLI2) and `SPEC-0151`/TASK-173 (#88 CLI3 read-only)
are merged and closed. `docs/cli.md` now records CLI0–CLI3 contracts:
`peritia eval run/compare/inspect/economics`, eight read-only
spec/implementation/decision/domain/bootstrap commands, explicit paid/model
boundaries, recorded cost/unknown limitation, `spec check` cwd/git-root
semantics, `--json`-only `bootstrap state` with legacy text smoke excluded,
plan-only `bootstrap rust --plan`, assessment-vs-authority boundaries and
deferred authority/apply operations. `bin/peritia.mjs` statically dispatches
only the existing scripts with no shell/flag rewriting/JSON wrapper, preserved
stdio/exits/signals including 64, existing four imports and no
write/model/network/shell. Evidence is in
`docs/evals/cli-evaluation-operations.md` (model-free inspect/compare-diff/
economics parity; temp-PATH opencode-stub run/compare/artifacts/resume/cache/
replay; invalid inputs; read-only/source scans) and
`docs/evals/cli-spec-bootstrap.md` (fixture/temp parity across spec/impl/
decision/domain/bootstrap including blocked/unknown/malformed/stale/
unauthorized/lost obligation/fabricated evidence/missing `--json`/exit 64 and
unchanged inputs). Reviewer outcomes: SPEC-0150 APPROVE; SPEC-0151 initial
REJECT on missing fixture branches/invalid docs examples, fixed in `61a182f`
and re-reviewed APPROVE. Gates on main: preflight ready, validate-skills clear
(18 SKILL.md), eval check 135 (133 runnable/2 manual/133 fixtures) no findings,
19 CLI/319 lib/575 eval-lib/90 bootstrap tests, sensor parity 2/2, spec-check
exit 0 with expected warnings. #87 closed; #88 remains open only for the
deferred bootstrap plan/readiness/apply adapters, `adr-transaction --apply`
and approval/stale-plan authority slice. `V2.11.0` is closed pending the next
human horizon commit; paid screening budget unused; no tag, paid draw, schema,
legacy script/fixture change or policy modification beyond this horizon
activation/closure.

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
- First M1 spec: `docs/specs/active/SPEC-0126-review-packet-gate.md`
  (TASK-151, issue #38), authorized by `docs/milestones/V2.1.0.md`.

## V2.8 closure (2026-12-16)

`SPEC-0144`/TASK-126 (#39A) and `SPEC-0145`/TASK-164 (#39B) are merged.
`docs/evals/implementation-contracts.md` and
`docs/evals/implementation-receipts.md` record pinned inputs, exact commands,
fixture outcomes and limitations: 17 contract fixtures/7 tests and 47 receipt
fixtures/7 tests; 291 lib, 575 eval-lib and 46 controlled-language tests;
controlled-language CLI 12 cases/0 findings with refreshed arms #08/#09
(`451451ab…`) and #01–#03 (`84058851…`) while the historical 2026-11-28 screen
(`b7344826…`) is untouched; validate-skills clear; eval check 132 cases
(130 runnable/2 manual/130 fixtures) no findings; sensor parity 2/2; spec-check
ok. Dogfooding exercised the updated prompt skill on SPEC-0145's own prompt
(`contract_sha 3d1322c2…`) and the receipt validator as a self-check on the
slice's real 18 changed files and observed test runs (ok, no findings,
chronology unknown, `quality_claim: "not_claimed"`, not a gate). Review/pdlc/
frozen eval-runner surfaces remain unchanged; no paid draw was needed or run;
no tag. `#39` closes with this evidence; `#40` remaining formalization and
CLI1 (#86) stay open for later horizons.

## V2.12.0 — Product clarity and technical foundations (2026-12-17)

Human policy activation: `V2.12.0` is active for H1 product clarity and
technical foundations (#90 ARCH1, #83) with capabilities `pipeline` and `evals`.
`SPEC-0152`/TASK-174 records the reproducible architecture inventory/baseline
(`docs/evals/architecture-core.md`), normative modular-core rules
(`docs/architecture.md`), `ADR-0007` comparing JS/JSDoc, strict incremental
TypeScript on Node 24 ESM and Rust, the migration protocol and one bounded first
typed vertical-slice candidate, preserving the `.mjs` evaluator decision and
without runtime/dependency/code migration. `SPEC-0153`/TASK-175 depends on
`SPEC-0152` and validates minimal strict Node 24 native TypeScript tooling on a
bounded `scripts/lib/tdd-signature.mjs` →
`src/capabilities/evidence/tdd-signature.ts` pilot behind a legacy wrapper with
pinned development tooling, negative typecheck probe and measured
clean-checkout/installed-skill/rollback evidence, without blanket conversion,
runtime dependency, second runtime/bundler or second evidence engine.
`SPEC-0154`/TASK-176 rewrites `README.md` around consumer outcomes, corrects
concrete documentation drift (`python-luminary` coverage, installation vs
contextual activation, ADR-0001 private package identity, stale CLI claims) and
adds static grounded capability value sheets in `docs/capabilities.md` without
a metadata engine/schema, code, policy or historical evidence rewrite. #91
boundary ratchets, the deferred #88 authority/apply slice, #65 comparison and
#92–#95 exploration remain deferred. No implementation, dispatch, paid draw or
tag is authorized by this activation record beyond the confirmed H1 batch;
gates on main: `pdlc groom` 39 specs consistent and `pdlc preflight` ready, and
`pdlc plan` orders SPEC-0152 and SPEC-0154 in wave 1 and SPEC-0153 in wave 2
(waiting for SPEC-0152).


## V2.12 closure (2026-12-17)

`SPEC-0152`/TASK-174 (#90 ARCH1 baseline) merged at `30bbba3` and
`SPEC-0153`/TASK-175 + `SPEC-0154`/TASK-176 batch merged at `b47c7d6`
(implementation `6b1f071`, fix `2978d2e`, tasks/metrics `dd408ef` and
`a4b13fa`). `docs/evals/architecture-core.md` records the
reproducible inventory/baseline (2,094 tracked files; 96 non-test modules/123
relative edges/0 cycles; 34 non-test top-level scripts; 27 lib + 24 eval-lab
modules; 7 skill-local helpers; gates/startup/dependency baseline and
coupling/duplication notes). `docs/architecture.md` states the normative
modular-monolith/pure-vs-effects/thin-CLI/export/dependency/portability rules
and fitness invariants; `ADR-0007` records JS/JSDoc vs strict incremental
TypeScript vs Rust, migration protocol, stop/rollback and portability
boundary while preserving Node 24 ESM and SPEC-0125; `AGENTS.md` routes to the
architecture doc. `SPEC-0153` adds strict `tsconfig.json` (NodeNext/ESM,
strict, noEmit, verbatimModuleSyntax, noUncheckedIndexedAccess,
exactOptionalPropertyTypes, erasableSyntaxOnly), pinned devDependencies
(`typescript@7.0.2`, `@types/node@24.19.5`), `package-lock.json`,
`"type": "module"`/`typecheck`, and the pure
`src/capabilities/evidence/tdd-signature.ts` behind the thin
`scripts/lib/tdd-signature.mjs` wrapper with old/new parity, clean-copy native
Node 24 execution, positive/negative tsc, installed-skill copy check, Biome
decision not to adopt and `docs/evals/architecture-tooling.md` measurements;
no blanket conversion/runtime dependency/second runtime/policy change.
`SPEC-0154` rewrites `README.md` around consumer outcomes with truthful
delivered/planned status, corrects `python-luminary` coverage wording,
manual install vs contextual activation (#68/#69/#89 not implemented), ADR-0001
package identity and stale CLI claims against `docs/cli.md`, adds static
`docs/capabilities.md` value sheets and updates `docs/README.md`/
`docs/integrations/opencode.md`; no metadata engine/schema, code, policy or
historical evidence rewrite. Reviewers: SPEC-0152 APPROVE (fix commit
`30bbba3`), batch APPROVE (fix `2978d2e`). Gates on main: validate-skills 18
clear; eval check 135 (133 runnable/2 manual/133 fixtures); 575 eval-lib, 319
lib, 90 bootstrap tests; sensor parity 2/2; evidence audit 6 docs/0 errors/0
warnings; spec-check contract holds (expected depends_on-asymmetric warning on
SPEC-0154). #90 is closed with this evidence and #83 updated; the temporary
`SPEC-0036` docs/README.md file-order edge is removed. V2.12.0 is closed; the
next horizon awaits a human policy commit. #91, deferred #88 authority/apply,
#65 comparison, #92–#95 and #72–#74 remain future work. Paid screening budget
(cap 24 scored draws) remains unused; no tag and no push without human
approval.

## V2.13.0 — Narrow kernel and architecture boundary gate (2026-12-17)

Human policy activation after the grilled kernel design: `V2.13.0` was
activated for #90/#91 with capabilities `pipeline` and `evals` and is closed
after delivery of SPEC-0155–SPEC-0156. `ADR-0008` (committed in
`df3fff8`) adopts a narrow pure `src/kernel/` layer, qualifies `ADR-0007`'s
generic-kernel prohibition, records admission/dependency/language/budget rules
and selects a pinned `dependency-cruiser` boundary gate with explicit
per-edge debt exceptions. `SPEC-0155`/TASK-178 adds the gate infrastructure:
pinned devDependency, `.dependency-cruiser.mjs` rules (kernel purity/inward,
no cycles, domain→eval-lab and skill boundaries, 9 existing debt exceptions
with removal notes), `.gitignore` `node_modules/`, `boundaries` script and
approved `lint`/CI/pre-commit wiring with self-contained `npm ci`; selftest
remains dependency-free. `SPEC-0156`/TASK-177 depends on `SPEC-0155` and
extracts `parseFrontmatter`/`section`/`asListForCorpus` into strict pure
`src/kernel/contracts/markdown.ts` behind the `speccheck.mjs` re-export,
switching five domain consumers, removing five exceptions (leaving four debt
edges), and recording parity/purity/tsc/import-budget evidence (≤50 ms median)
without behavior change or other migration. The `lint` policy gate now runs
`validate-skills` followed by `npm ci --ignore-scripts --no-audit --no-fund
--silent && npm run --silent boundaries`. PR #96 remains draft for later
product-docs rework; no paid draws or tag were authorized by the activation.

Delivered and closed: `SPEC-0155` (commit `ca8264d`, task/metrics `004bc30`)
pins `dependency-cruiser@18.9.1` with `@swc/core@1.16.31` as the required TS
parser, declares 14 error rules and 9 explicit per-edge debt exceptions, adds
`node_modules/` to `.gitignore` and wires the approved self-contained
lint/CI/pre-commit gate; `docs/evals/architecture-boundaries.md` records the
clean-copy install/baseline, negative probes (domain->lab, exception-scope,
kernel effect/outward, cycle, skill->repo, reverse repo->skill), latency
(~0.75 s direct median) and rollback/limitations. `SPEC-0156` (commit
`43a30b2`, task/metrics `ea03088`) extracts `parseFrontmatter`/`section`/
`asListForCorpus` into strict pure `src/kernel/contracts/markdown.ts`, keeps
`scripts/lib/evals/speccheck.mjs` as a re-export wrapper, switches five domain
consumers, removes five exceptions (9 -> 4 remaining debt edges), adds 8
parity/purity tests in `scripts/lib/kernel-contracts.test.mjs`, and records
byte-identical old/new outputs (`ed9731ae…`), positive/negative tsc, temporary
kernel-effect boundary probe (exit 2 then baseline 102 modules/304
dependencies/0 violations), clean-copy native Node 24 execution and import
overhead +24.0 ms wrapper / +25.1 ms direct over 48.8 ms pre-change median
(within ≤50 ms budget; CLI within host noise) in
`docs/evals/architecture-kernel.md`. Reviewers APPROVE both specs. Gates on
main: validate-skills 18 clear; eval check 135 (133/2/133); 34 kernel+speccheck
tests, 575 eval-lib, 327 lib, 90 bootstrap tests; sensor parity 2/2; evidence
audit 6 docs/0 errors/0 warnings; typecheck and boundaries green; spec-check
contracts hold. V2.13.0 is closed; #91 groundwork is delivered, further
architecture/kernel candidates (evidence-contract/digest slices and remaining
four debt edges) remain future work. PR #96 remains draft for later docs
rework; paid screening budget remains unused; no tag or push without human
approval.

## V2.14.0 — Developer experience and intent capture (2026-12-17)

Human policy activation after the grilled progression and developer-experience
design: `V2.14.0` is active for #97–#99 and #65 coordination with capabilities
`pipeline`, `design` and `evals`. Terms **Micro-decision** and **Conversation
frontier** are recorded in `docs/glossary.md`; progression labels remain
roadmap/service labels. `SPEC-0157`/TASK-179 makes atomic micro-decisions with
recommendation/trade-off/evidence pointers the default `find-blind-spots`
interaction and adds six transcript examples, staged case 7/fixture 7 and
evidence. `SPEC-0158`/TASK-180 (depends on `SPEC-0157`) adds the ephemeral
Conversation frontier, compact proposal-only handoff and proposal-only
canonical patches; persistent draft/apply stays open under #98/#88. `SPEC-0159`/
TASK-181 adds the minimal canonical evaluation/promotion protocol slice while
broader #65 remains open. `SPEC-0160`/TASK-182 (depends on `SPEC-0157` and
`SPEC-0159`) defines the model-free discovery DX protocol and frozen task/
rubric artifact mapped to the untouched 13-scenario corpus plus held-out
variants, with transcript checks, maintainer dogfooding and rigorous
limitations; live paid/human comparison stays separately budget-gated. The
first horizon packages `SPEC-0157` → `SPEC-0158` → `SPEC-0159` → `SPEC-0160`
in that dependency order. No paid draw or tag is authorized by this activation.

Delivered and closed: `SPEC-0157` (commit `a2b6a5b`; task/metrics `2490897`)
makes micro-decision-first behavior the default `find-blind-spots` contract
(atomic propositions, recommendation/trade-off/evidence pointers, 40–80 word
proxy target, shortcut/consent semantics, low-risk direct path, progressive
domain modeling), adds six transcript examples, staged case 7/fixture 7 and
`docs/evals/micro-decision-discovery.md`; reviewer APPROVE. `SPEC-0159`
(commits `460ae04`/`1d2859b`, merge `6a82889`; task/metrics `2490897`) adds the
canonical minimal `docs/evals/evaluation-protocol.md` (E0–E4 claim boundaries,
screening vs ≥5 clean draws, matched arms/provenance/oracles/isolation/
denied-draw rules, predeclared promotion/stop with per-case/Pareto and human
authority) and links it from the product value/evidence model; reviewer
initial REJECT fixed denied-draw and SPEC-0047 #19 exception wording then
APPROVE; broader #65 remains open. `SPEC-0158` (commit `e91e3e5`; task/metrics
`d742e6b`) documents the ephemeral Conversation frontier, exact Micro-decision
capture/compact natural-stop handoff and proposal-only persistence with #88
not bypassed, adds `references/capture-handoff.md`, staged case 8/fixture 8
and `docs/evals/discovery-capture-handoff.md`; reviewer APPROVE; #98
persistence/apply remains open. `SPEC-0160` (commit `602138b`, merge
`678f36e`; task/metrics `d742e6b`) freezes `dx-protocol.md` and `dx-tasks.md`
(arms A/B/C/D, pinned upstream `1fffdf0c…`, metrics/data sheet, manual
model-free protocol, promotion/stop, 10 tasks/rubric + held-out variants mapped
to the untouched 13 scenarios) and records model-free checks, honest dogfood/
limitations and retain-baseline/no-superiority in `docs/evals/discovery-dx.md`;
reviewer APPROVE; live comparison stays budget-gated. Gates on main:
validate-skills 18 clear; eval check 137 cases (135 runnable/2 manual/135
fixtures); discovery protocol 13 scenarios ok + 13 tests; 327 lib, 575
eval-lib, 90 bootstrap tests; sensor parity 2/2; evidence audit 6 docs/0
errors/0 warnings; boundaries 102 modules/304 dependencies/0; typecheck pass;
spec-check contracts hold. V2.14.0 is closed; no paid draw, schema/runner
rewrite or tag; the next progression awaits a separate human policy commit.

## V2.15.0 — Adoption, onboarding and static capability transparency (2026-12-17)

Human policy activation after grilled adoption/onboarding planning: `V2.15.0`
is active for #100/#68 with the static #101 slice and capabilities `pipeline`
and `evals`, prioritizing hosts OpenCode -> GitHub Copilot CLI -> Claude.
Glossary terms **Host** and **Evidence maturity** are recorded in
`docs/glossary.md`; existing **Engineering capability** and **Service category**
remain canonical (no "offering" term). `SPEC-0161`/TASK-184 extends the
existing static value sheets and service-category map with per-Engineering-
capability interfaces, prerequisites, observable outcome, effect/authority,
recovery limitations, availability and evidence maturity with provenance, plus
a model-free claim/inventory check, tests and a three-need selection
walkthrough including an unsupported capability; no registry/schema/resolver/
CLI change. `SPEC-0162`/TASK-185 freezes and runs an isolated three-fixture
trial comparing manual symlinks, Skillshare and Vercel Skills across priority
hosts for discovery, duplicates/precedence/opt-out/disabled non-leak, dry-run/
backup/rollback and no-global-mutation proof, then chooses reuse before build
or retains manual with #69/#89 inputs; no installer. `SPEC-0163`/TASK-186
(depends on `SPEC-0162`) freezes and records baseline-vs-candidate onboarding
on a synthetic existing repo using `find-blind-spots` with no writes across
priority hosts, separating wall-clock and active human time from model/tool
wait, recording steps/interventions/errors/recovery, <=5-minute hypothesis
misses, preservation, explicit activation authority, rollback/upgrade,
existing-command diagnostics assessment and measured limitations, and updates
the getting-started guide; bounded live sessions only, no paid eval draw,
installer, doctor CLI, registry, new runtime or tag. `SPEC-0161` and
`SPEC-0162` are independent; `SPEC-0163` follows `SPEC-0162`. #69/#89 follow
#68 evidence, #70 stays conditional/later, #98 persistence/apply remains open
under #88 and #99 live comparison remains budget-gated.

Delivered and closed (2026-12-17): `SPEC-0161`/TASK-184 (commit `44fbc2d`)
adds per-Engineering-capability consumer claim tables (interfaces,
prerequisites, outcome, effect/authority, recovery, availability, evidence
maturity+provenance) plus an all-18-skill coverage map, updates the
service-category map and README host priority order OpenCode -> GitHub Copilot
CLI -> Claude, and adds the model-free `check-capability-transparency` CLI/pure
rules, 8 tests and four-need selection evidence (including unsupported language
and planned-only resolver refusal); reviewer APPROVE. `SPEC-0162`/TASK-185
(commit `54f953a`, merge `35cc452`) froze and executed the isolated three-fixture
activation trial comparing manual symlinks, Skillshare v0.38.6 (verified tarball
sha256) and Vercel skills@1.11.0 across OpenCode v2.6.1, GitHub Copilot CLI
1.0.114 and Claude Code 2.1.339 (Pi optional discovery; Codex absent), with
before/after protected-root proof, no global mutation and ephemeral cleanup;
decision retained the manual baseline because Skillshare lacks project-mode
backup/restore and disabled/duplicate non-leak and Vercel Skills lacks dry-run/
backup/rollback/disable and overwrote a tracked project skill; #69/#89 inputs
recorded; reviewer APPROVE. `SPEC-0163`/TASK-186 (commits `bdfbf12`/`aa06ef5`;
depends on `SPEC-0162`) froze protocol and recorded existing-repo
`find-blind-spots` onboarding on a synthetic fixture with 4 live sessions
(OpenCode/Copilot baseline+candidate, exit 0, useful micro-decision, no writes;
2 Copilot pre-session flag rejections retained as recovery) within the
predeclared 6-session/150 s/US$1.50 cap, Claude live unavailable while
model-free discovery/rollback passed, protected roots identical, rollback/
simulated upgrade verified, existing-command checklist assessed as sufficient
with later doctor justified as #69/#89 input, and updated getting-started guide
with copy-paste absolute `$SRC` paths; reviewer initial APPROVE with medium
guide-cwd finding, fix `aa06ef5`, re-review APPROVE. Gates on main:
validate-skills 18 clear; eval check 137 cases; capability transparency 6 docs
ok + 8 tests; 335 lib, 575 eval-lib, 90 bootstrap tests; sensor parity 2/2;
evidence audit 6 docs/0 errors/0 warnings; boundaries 104 modules/309
dependencies/0; typecheck pass; spec-check contracts hold. V2.15.0 is closed;
#68 and #100 delivered, #101 remains open for its resolver/CLI stage under
#69/#89; #98/#99 remainders stay open/budget-gated; no installer, resolver,
CLI doctor, registry, runtime dependency, paid eval draw, global mutation or tag.

## V2.16.0 — Capability discovery and contextual composition (2026-12-17)

Human policy activation after grilled capability-discovery planning: `V2.16.0`
is active for #69/#89/#101 with capabilities `pipeline` and `evals`,
prioritizing hosts OpenCode -> GitHub Copilot CLI -> Claude, plan-only. New
glossary term **Capability profile** is recorded in `docs/glossary.md` as a
declarative selection/configuration of Engineering capability interfaces for a
project, explicitly distinct from bootstrap **ProjectProfile**, **Service
category**, installed state and authority. `SPEC-0164`/TASK-187 defines
`.peritia/profile.json` v1 (JSON, no YAML dependency) with minimal
non-mandatory `core`/`python`/`rust` examples from existing skills only, pure
strict TypeScript model/builtins/resolver under `src/capabilities/profiles`
(deterministic composition, enable/disable/manual/required, version pins with
honest unknown metadata, dependency/conflict/missing/unsupported diagnostics,
distinct installed/enabled/discoverable/ready/required, unmanaged preservation,
required gates independent of visibility, explicit native project roots
OpenCode `.opencode/skills`, Copilot `.github/skills`, Claude
`.claude/skills`, idempotent repeat plans), and a thin read-only
`scripts/capability-profile.mjs` plan entry. `SPEC-0165`/TASK-188 (depends on
`SPEC-0164`) adds pure discovery rules and read-only
`scripts/capability-discovery.mjs` plus thin CLI4 dispatch for
`peritia capability list|show|doctor` and `peritia activation plan`, truthful
static availability/claim-check updates (read-only discovery/doctor/plan
available; apply/installer/registry/distribution planned) and evidence.
Project-local apply, backup/rollback, installer, registry, runtime dependency,
global mutation, paid draws and tag are explicitly out of scope; #70 remains
conditional/later, #98/#99 remainders stay open/budget-gated.

Delivered and closed (2026-12-17): `SPEC-0164`/TASK-187 (commit `33f8cfa`)
adds `.peritia/profile.json` v1 strict model, minimal non-mandatory `core`/
`python`/`rust` built-ins from existing skills, pure strict TypeScript
resolver/planner under `src/capabilities/profiles` with deterministic
composition, enabled/disabled/manual/required, version pins with honest
unknown/mismatch status, dependency/conflict/missing/unsupported diagnostics,
distinct installed/enabled/discoverable/ready/required states, required gates
surviving disable/manual, unmanaged preservation, explicit native project roots
OpenCode `.opencode/skills` -> Copilot `.github/skills` -> Claude
`.claude/skills`, shadow/precedence reporting and repeat-plan idempotence;
thin read-only `scripts/capability-profile.mjs` entry with JSON/text/0-1-2
exits, docs/analysis/profiles README and evidence; reviewer APPROVE after a
doc-order correction. `SPEC-0165`/TASK-188 (commit `7039392`; depends on
`SPEC-0164`) adds pure discovery rules `src/capabilities/profiles/discovery.ts`
and read-only `scripts/capability-discovery.mjs`, thin CLI4 dispatch/help/usage
in `bin/peritia.mjs` for `peritia capability list|show|doctor` and
`peritia activation plan` (forwarding to SPEC-0164, plan-only, CLI0-CLI3 parity,
no shell/model/business rules), truthful static availability updates in
docs/capabilities.md/service blueprint/README and refined transparency claim
rules/tests (read-only discovery/doctor/plan available; apply/installer/registry/
distribution planned), and docs/evals/capability-discovery.md dogfooding/
limitations; reviewer APPROVE. Gates on main: validate-skills 18 clear; eval
check 137 cases; capability transparency 6 docs ok; 370 lib, 575 eval-lib, 90
bootstrap tests; sensor parity 2/2; evidence audit 6 docs/0 errors/0 warnings;
boundaries 110 modules/327 dependencies/0; typecheck pass; spec-check contracts
hold. V2.16.0 is closed; #101 static/read-only discovery delivered, #69/#89
resolver/plan/read-only CLI delivered while apply/backup/rollback/full sync,
remaining #69 profile/trait work and #70 stay open/conditional; #98/#99
remainders stay open/budget-gated; no installer/registry/distribution/runtime
dependency/global mutation/paid draw/tag.

## V2.17.0 — Verified engineering (2026-12-17)

Human policy activation after grilled verified-engineering planning: `V2.17.0`
is active for #42/#52/#102 with capabilities `pipeline` and `evals`.
`SPEC-0167`/TASK-189 updates `audit-code-quality` and `audit-docs` skill
boundaries for read-only ArchitectureFacts/DebtRegister and
DocumentationClaimSet/DriftReport with accepted-constraint provenance/scope/
tool binding, exact actionable edge/rule or stale-claim findings, future-intent
filtering, missing/stale/error unknown handling, facts vs judgment separation
and no overall score; it freezes and executes a model-free pilot on the
accepted dependency-cruiser `kernel-inward-only` invariant with healthy/
violating/irrelevant-change probes plus stale-claim and false-positive future-
doc cases, corrective recheck, detection timing/latency, false positives,
evidence completeness/rework comparison vs review-only baseline and honest
limitations; no new engine/schema/scanner or policy/config/CI change.
`SPEC-0168`/TASK-190 updates `tighten-harness` skill/references with lifecycle
states proposed/observing/advisory/enforced/retired, coherent attributable
guarantee change sets (explicitly superseding literal one-ratchet wording),
baseline comparability, positive/negative fixtures, false-positive/latency/cost
data, risk override, mandatory-control preservation, separate explicit
approval/proof for weakening/retirement, rollback/churn and no automatic policy
mutation; records coupled-boundary vs independent-threshold and stale-baseline/
unauthorized-diff/unrelated-change/bypassed-gate/concealed-failure rejection
examples, safe retirement, and one real measured unapplied Peritia proposal
with exact diff/rollback/lifecycle state; no policy/CI/config mutation.
`SPEC-0166`/TASK-191 (depends on `SPEC-0167`) freezes the full ambiguous-feature
journey (`find-blind-spots` -> `write-implementation-prompt` ->
`implement-from-prompt`/receipt -> `review-code`) on a synthetic existing repo
with quick-change ceremony control, matched baseline vs hybrid Peritia arms,
optional guidance/check-feedback attribution, independent rubric/metrics,
provenance/budget/unknown rules, E0-E4 claim boundaries and evaluation-protocol
reuse; publishes a reproducible model-free E1 walkthrough/evidence and consumer
guide updating use-case status with negative/inconclusive/unknown limits; live
baseline-vs-Peritia model screens remain budget-gated. No new glossary terms are
introduced; no new evaluation runner/schema/engine/runtime dependency, policy/
CI/config mutation, paid draw or tag. `SPEC-0167` and `SPEC-0168` are
independent; `SPEC-0166` depends on `SPEC-0167`. #70 stays conditional/later;
#98/#99 remainders stay open/budget-gated.

Delivered and closed (2026-12-17): `SPEC-0167`/TASK-189 (commit `d41a65e`)
bounded architecture/documentation assurance: audit-code-quality and audit-docs
skill boundaries for read-only ArchitectureFacts/DebtRegister and
DocumentationClaimSet/DriftReport, provenance/scope/tool binding, future-intent
filtering, unknown handling and no score; frozen protocol and executed
model-free pilot on accepted dependency-cruiser `kernel-inward-only`
(healthy 110/327 baseline median 0.44s; violating probe exact edge/rule +
corrective recheck/cleanup; irrelevant probes no finding; stale-claim/future-
intent/true-claim cases; review-only values honestly unknown); no engine/schema/
policy/config/code change; reviewer APPROVE. `SPEC-0168`/TASK-190 (commit
`98a1b89`, merge `bef0c87`) updated tighten-harness lifecycle reference/guardrails
and recorded gate-evolution protocol/examples/rejections plus one measured
unapplied Peritia proposal (wire scripts/check-staleness.test.mjs into selftest/
hook/CI/docs; ~0.59s median, 7 pass; exact diff/rollback/lifecycle state) and
evidence; no policy/CI/config mutation; reviewer APPROVE. `SPEC-0166`/TASK-191
(commits `5307f03`/`ba9f9d5`, merge `6904ccf`; depends on `SPEC-0167`) froze the
full ambiguous-feature journey protocol/rubric/fixture/quick-change control/
matched baseline-hybrid arms/E0-E4 limits/metrics/promotion-stop reusing the
evaluation protocol with live screens budget-gated; executed a reproducible
model-free E0/E1 walkthrough on a synthetic existing repo (blocked->ready
readiness, implementation contract, red->green tests, receipt, review packet/
gate allow+deny, quick-change control 0.11s, cleanup) with byte-exact transient
prompt/test appendix and honest negative/inconclusive/unknown limits; published
use-case guide/status; reviewer APPROVE after appendix fix. Gates on main:
validate-skills 18 clear; eval check 137 cases; capability transparency 6 docs
ok; 370 lib, 575 eval-lib, 90 bootstrap tests; parity 2/2; evidence 6/0/0;
boundaries 110 modules/327 deps/0; typecheck; spec-check. V2.17.0 is closed;
#42 broader assurance/EKC #53/#54, #52 applied gate evolution/consumer evidence
and #102 live model outcome screens remain open/budget-gated; #70 and remaining
#69/#89 apply/sync stay conditional/later; #98/#99 remainders open; no new
engine/scanner/validator/runtime dependency/policy/CI/config mutation/paid draw/
tag.

## V2.18.0 — Exploratory engineering (2026-12-17)

Human policy activation after grilled exploratory-engineering planning:
`V2.18.0` is active for #92/#93/#94 with capabilities `pipeline` and `evals`;
#95 is deferred until #92–#94 are delivered and an authorized consumer/budget
exists. Glossary terms **Exploratory activity** and **Exploration disposition**
are recorded; much existing `ProjectActivity`/`Hypothesis`/`Risk overlay` terms
remain distinct. `SPEC-0169`/TASK-192 defines minimal exploratory activity
contracts/adaptive routing using existing capabilities only (prototype/PoC/
spike/experiment/durable/sensitive cases, independent activity/durability/risk/
evidence rigor, optional L0–L3 depth, no mandatory stages/scaffolding, explicit
unknowns/stop/safety rules, readiness-to-explore vs readiness-to-ship) plus
routing examples/negative fixtures and model-free direct/current/adaptive
comparison evidence; no new skill/code. `SPEC-0170`/TASK-193 (depends on
`SPEC-0169`) adds a portable Markdown brief + smallest versioned structured
experiment contract, a pure strict TypeScript structural verifier and thin
read-only `scripts/experiment-contract.mjs` (0/1/2 exits, no writes/execution/
model/network), fixtures/tests for valid/inconclusive/invalid and malformed/
stale/changed-oracle/unequal-input/post-hoc/missing/aborted/fabricated cases,
and a reproduced local comparison/overhead evidence without scientific-validity
claims or a generic runner/duplicate store. `SPEC-0171`/TASK-194 (depends on
`SPEC-0169`) defines discard/iterate/retain-evidence/promote with scope/owner/
rationale/provenance/authority, reuses #39 receipts/#52 gate lifecycle and the
existing spec workflow, requires explicit promotion authorization/durable
readiness/rewrite path and approved-path-only cleanup, preserves rejected
findings and records model-free fixtures/rejection cases/durable-gate proof
without duplicate lifecycle store or executable engine. No new skill/runner/
runtime dependency/live paid screen/policy/CI/config mutation or tag; #95 live/
comparative evaluation remains budget-gated.

Delivered and closed (2026-12-17): `SPEC-0169`/TASK-192 (commit `edad1e3`)
defines exploratory activity contracts/adaptive routing over existing
capabilities only (six scenarios, independent activity/durability/risk/evidence
rigor, optional L0-L3 depth/no mandatory stages or empty scaffolding, minimal
questions/scope/criteria/budget/disposition, explicit unknowns/stop/safety,
readiness-to-explore vs readiness-to-ship, routing examples/negative fixtures)
and model-free direct/current/adaptive comparison evidence with limitations/no
superiority claim; reviewer APPROVE with a cosmetic wording note. `SPEC-0170`/
TASK-193 (commit `6c871b5`, merge `e92e903`; depends on `SPEC-0169`) adds the
portable Markdown brief/versioned experiment contract, pure strict TypeScript
structural verifier, thin read-only `scripts/experiment-contract.mjs` (0/1/2
exits, no writes/execution/model/network), fixtures/tests for valid supported/
rejected/inconclusive/invalid and malformed/stale/changed-oracle/unequal-input/
post-hoc/missing/aborted/fabricated cases without claiming scientific validity,
and evidence with a reproduced local digest comparison/overhead and honest
limits; reviewer APPROVE (info only). `SPEC-0171`/TASK-194 (commit `24dfbec`;
depends on `SPEC-0169`) adds the discard/iterate/retain-evidence/promote
protocol reusing #39 receipts/#52 gate controls/spec workflow, proportional
promotion-gap inventory, explicit authorization/durable readiness/rewrite path,
rejected-finding preservation, approved-path cleanup, minimal promotion plan/no
duplicate lifecycle store, rejection rules, and model-free fixtures/durable-gate
proof; reviewer APPROVE (info only). Gates on main: validate-skills 18 clear;
eval check 137 cases; capability transparency 6 docs ok; 381 lib, 575 eval-lib,
90 bootstrap tests; parity 2/2; evidence 6/0/0; boundaries 112 modules/331 deps/
0; typecheck; spec-check. V2.18.0 is closed; #95 remains deferred pending an
authorized consumer/budget; #42/#52/#102 remainders, #69/#89 apply/sync, #70,
#98/#99 remain open/conditional/budget-gated; no new skill/runner/duplicate
store/runtime dependency/live paid screen/policy mutation/tag.

## V2.19.0 — First-run installation experience (2026-12-17)

Human policy activation after grilled installation/distribution planning:
`V2.19.0` is active for first-run UX + docs (`SPEC-0172`/TASK-195) with
capabilities `pipeline` and `evals`. Glossary term **Activation** is recorded
as the explicit authorized placement of selected **Capability profile**
interfaces into project-local **Host** discovery roots (visibility only, not
authority/gate waiver/global setup), distinct from installing the CLI/checkout;
existing **Approval**/**Apply receipt** concepts are reused by a later apply/
rollback slice. `SPEC-0172` adds pure strict TypeScript first-run helpers under
`src/capabilities/profiles/first-run.ts`, thin `scripts/profile-init.mjs` and
`scripts/project-doctor.mjs`, top-level static `peritia init`/`peritia doctor`
dispatch in `bin/peritia.mjs`, tests/evidence, and truthful README/
getting-started/CLI/capabilities/service-blueprint/transparency updates.
`init` is non-interactive with defaults OpenCode + `core`, supports `--project`,
`--host` (opencode/copilot/claude), `--profile` (core/python/rust), repeatable
`--skill` extras, `--json` and explicit `--force`, validates inputs, writes only
compact `.peritia/profile.json` v1 (`version`, `name`, `extends`, `hosts`,
non-empty `enabled` extras), refuses an existing profile by default, and never
writes links or global config. `doctor` is read-only and profile-scoped
(selected/disabled/profile skills, project host roots, relevant global
duplicate/shadow checks, readiness/recovery/profile errors, unrelated global
skills suppressed, missing/malformed profile exits 2 with an `init` hint);
`peritia capability list|show|doctor` and `peritia activation plan` remain
unchanged. No apply/symlink writes, global mutation, installer, sync, release
tarball/npm/registry publication, host adapter, new skill/runner/runtime
dependency/paid draw/policy or CI mutation/tag in this horizon; capability-
oriented init (`--capability`) is deferred until explicit Engineering capability
identity mapping exists; authorized project-local apply/rollback, GitHub
release tarball distribution and later npm/npx remain following slices.

Delivered and closed (2026-12-17): `SPEC-0172`/TASK-195 (commits `1ff9148`,
`d03bd6b`) adds pure strict TypeScript first-run helpers in
`src/capabilities/profiles/first-run.ts`, thin `scripts/profile-init.mjs` and
`scripts/project-doctor.mjs` adapters, top-level static `peritia init`/`peritia
doctor` dispatch and wrapper-owned usage validation preserving CLI0–CLI4
parity, tests (first-run 12, CLI 22, transparency 10), truthful README/
getting-started/CLI/capabilities/service-blueprint/transparency updates, and
`docs/evals/first-run.md` evidence. `init` defaults OpenCode + `core`, supports
`--project`/`--host`/`--profile`/`--skill`/`--json`/`--force`, validates inputs
before refusal, writes only compact `.peritia/profile.json` (creating a real
`.peritia`, refusing symlinked/non-directory `.peritia` or symlinked/
non-regular profile paths with zero writes), and never writes links or global
config; `doctor` is read-only and profile-scoped with unrelated global skills
suppressed and missing/malformed profile exit 2 with `init` hint. The first
review REJECTed symlink path safety, validation ordering and value-position
help parity; the fix commit was APPROVEd with an info-only USAGE wording note.
Gates on main: validate-skills 18 clear; eval check 137 cases; capability
transparency 6 docs ok; 396 lib, 575 eval-lib, 90 bootstrap tests; sensor parity
2/2; evidence 6/0/0; boundaries 115 modules/348 deps/0; typecheck; spec-check.
V2.19.0 is closed; next installation slices (authorized project-local apply/
rollback, GitHub release tarball, later npm/npx, #70 adapters) require separate
human activation; #42/#52/#102/#69/#89/#95/#98/#99 remainders stay open/
conditional/budget-gated; no apply/symlink write/global mutation/installer/
tarball/npm/registry/runtime dependency/paid draw/tag.

## V2.20.0 — Evidence integrity at review and collection boundaries (2026-12-17)

Human policy activation after grilled evidence-integrity design (#107, Q1–Q6):
`V2.20.0` is active for `SPEC-0173` (enforced review boundary with protected
local observation/handover, provenance classification, fixture authority
exclusion, caller authority, expiry-time checks and documented assessment vs
enforced exits), `SPEC-0175` (collector exact paths/read failures/closure/
realpath cwd/bounds/explicit optional `effect_class`/mutation tests and hashing
cost), and `SPEC-0174` (depends on SPEC-0173; caller/observed AC/OB eligibility
and semantic support, evidence binding, schema/runtime parity differential
fixtures/golden vectors and immutable-parent lineage) with capabilities
`pipeline`, `evidence` and `evals`. `ADR-0009` records the enforcement/
provenance decision; glossary terms **Enforcement boundary**, **Producer
provenance**, **Semantic support** and **Effect class** are accepted. Existing
artifact schema versions stay unchanged pending #106; the broader evidence
schema/typing inventory is a required #106 deliverable. No PKI/signature
service, sandbox, new runtime dependency/framework/skill, frozen review/E3 or
historical-artifact rewrite, schema version migration, paid/model/network draw,
policy/CI mutation or tag is authorized; queued installation slices remain
separate future activation.

Delivered and closed (2026-12-17): `SPEC-0173`/TASK-196 (commit `76a03de`)
preserves pure assessment for 13 frozen fixtures/E3 and adds provenance classes
(allowlist as compatibility), protected caller-controlled handover, an explicit
enforced review boundary/CLI mode with fresh local observation, fixture
authority exclusion, exits 0/1/2, `--now`/expiry enforcement and threat/evidence
docs (reviewer APPROVE no findings). `SPEC-0175`/TASK-198 (commit `02bd94a`,
merge `d46c8b4`) hardens collector exact paths/ordering/framing, read failure/
closure semantics, realpath containment, timeout/output bounds, optional
`effect_class` defaulting to explicit `unknown`, mutation/non-sandbox tests and
hashing measurements (reviewer APPROVE with two low documentation/naming
findings). `SPEC-0174`/TASK-197 (commit `989a44e`, merge `d4d8ace`) binds
implementation/review evidence to current subject/policy/input/oracle,
caller/observed eligibility and explicit semantic support, resolves review
coverage evidence refs, aligns schema/runtime parity for absent base/timestamps/
derived_from/unknown fields/duplicate-predicate semantic boundary with 14
differential fixtures/15 golden vectors, and requires immutable-parent
digest/identity/artifact lineage for regrades while rejecting unknown-to-
equivalent inference (first review REJECTed prototype-key refs, non-passing
receipt coverage, timestamp calendar parity, unknown-identity regrade and
duplicate-predicate schema honesty; fixed commit APPROVEd no findings). Gates on
main: validate-skills 18 clear; eval check 137 cases; capability transparency 6
docs; 429 lib/575 eval-lib/90 bootstrap tests; sensor parity 2/2; evidence 6/0/0;
boundaries 115 modules/350 deps/0; typecheck; spec-check/preflight; plan empty.
V2.20.0 is closed; #106 schema/typing inventory remains a required deliverable;
queued installation slices (apply/rollback #89/#69 → #71 tarball → #70 adapters)
require separate human activation; #42/#52/#102/#95/#98/#99 remainders stay
open/conditional/budget-gated; no PKI/sandbox/new dependency/schema version
migration/frozen-artifact rewrite/paid draw/tag.

## V2.21.0 — Project-local activation apply and rollback (2026-12-18)

Human policy activation after issue review/queued installation plan: `V2.21.0`
is active for `SPEC-0176`/TASK-199 (#89/#69) with capabilities `pipeline`,
`evidence` and `evals`. Adds explicit authorized `peritia activation apply`
(exact plan-digest plus `--yes`, preimage backup before writes, atomic
project-local native-root symlinks only, unmanaged/conflict preservation,
idempotence and apply receipt, auto-restore on failure) and
`peritia activation rollback` (postimage verification, remove/restore only
applied/replaced managed targets, drift refusal, repeat no-op), with truthful
CLI/profile/capability/transparency docs and model-free evidence. #108 schema
tooling spike was mapped to #83/M5 and feeds #106 separately without blocking;
#107 closed as delivered; #71 release tarball and #70 adapters remain queued
after this horizon. No global/personal root mutation, `.agents` links,
installer/registry/tarball/npm, new runtime dependency/shell/model/network/paid
draw/schema/policy/CI change or tag is authorized.

Delivered and closed (2026-12-18): `SPEC-0176`/TASK-199 (commits `cb82866`,
`118d58e`, merge `f2e0a2d`) adds pure `activation.ts`, shared
`activation-io.mjs`/`capability-profile.mjs` managed-observation model, thin
apply/rollback scripts, wrapper dispatch/help and truthful docs/claims/
transparency/evidence for authorized project-local activation apply/rollback
(plan-digest + `--yes`, preimage backup/receipt `.peritia/activation/`,
project-local native roots only, unmanaged preservation, idempotence,
auto-restore, drift-refusing rollback, exits and limits; no global mutation/
installer/registry/tarball/npm/#70/runtime dependency/shell/model/paid draw/
tag). First review REJECTed idempotent short-circuit and plan/apply observation
mismatch plus three low doc/null/temp-collision findings; fix commit `118d58e`
was APPROVEd with no findings. Gates on main: validate-skills 18 clear; eval
check 137 cases; capability transparency 6 docs; 448 lib/575 eval-lib/90
bootstrap; parity 2/2; evidence 6/0/0; boundaries 119 modules/357 deps/0;
typecheck; spec-check/preflight; plan empty. V2.21.0 is closed; #71 tarball and
#70 adapters are next queued; #106/#108 schema/typing track, #42/#52/#102/#91/
#88/#95/#98/#99/#72–#74 remainders stay open/conditional/budget-gated.

## V2.22.0 — Schema/typing inventory and schema-tooling evaluation spike (2026-12-18)

Human policy activation after V2.21.0 push and issue review: `V2.22.0` is active
for `SPEC-0177` (TASK-200; #106 first slice: read-only inventory of all
published evidence/contract families with paths/versions/validators/owners/
schema/TS status/fixtures/trust/validation-layer boundaries/consumers/
compatibility and proposed ownership/compatibility policy, no code/schema/
migration) then `SPEC-0178` (TASK-201; #108; depends on 0177: frozen
EvidenceReceipt + small ReviewPacket fixtures/golden oracle; isolated A/B/C
schema tooling comparison baseline vs JSON Schema-first/generated TS/Ajv vs
TypeBox/Ajv plus canonical JSON vs RFC 8785 JCS vectors; measured versions/
licenses/footprint/import closure/owned LOC/parity/diagnostics/types/startup/
throughput/memory; decision matrix/no-adopt/risks and draft ADR recommendation;
optional dependency mini-spikes deferred) with capabilities `pipeline`,
`evidence`, `evals`. No dependency adoption, package/lockfile/policy/CI change,
normative contract/schema migration, frozen/historical rewrite, paid/model/
network draw or tag is authorized.


Delivered and closed (2026-12-18): V2.22.0 delivered SPEC-0177/TASK-200 inventory (commits ec528ac/85b16ec, merge 2e7d4b7; reviewer first REJECTed 4 factual errors, fixed/APPROVEd) and SPEC-0178/TASK-201 measured A/B/C/canonical spike (9b11483, merge 673bbcc; reviewer APPROVE with low/info precision notes; no adoption/no-adopt recommendation). New #106 requirements recorded: TASK-203 strict TS target/ADR-0007 evolution/migration inventory, TASK-204 DDD/interfaces/quality scenarios/actual-vs-proposed dependency and activation decomposition gate; TASK-202 remains unadopted pending #109 recovery evidence; #109–#116 mapped under #83 M5. No repo dependency/package/lockfile/contract/validator/fixture/history changes; no runtime dependency/schema migration/adoption/policy/CI/paid draw/tag. V2.22.0 is closed; next horizon awaits human policy commit.

## V2.23.0 — Activation recovery integrity and model-free check catalog (2026-12-18)

Human policy activation after V2.22.0 closure and open-issue review: `V2.23.0`
is active for `SPEC-0179` (TASK-205; #109 delivery slices A–B: reproduce the
confirmed compensation-failure reporting defect; freeze v1 receipts and normal
CLI 0/1/2 semantics; pure effect-free recovery classification; observe actual
post-compensation per-target state; report verified restoration vs
`recovery-required`/partial with original+compensation errors, expected/observed
state, affected targets and next steps; never overwrite unmanaged/unexpected
entries; schema `1.0.0` readers compatible; truthful docs/claims/evidence; no
journal/locks/recovery CLI) and `SPEC-0180` (TASK-206; #110 slice 1 + first CI
wiring: single static data-only deterministic check catalog + parity validator
with exit 0/1/2 and no check execution; mandatory CI typecheck and catalog
validation without `continue-on-error`; NUL-safe explicit-base changed-spec
helper handling spaces/newlines/renames; negative/positive fixtures;
README/CONTRIBUTING/evidence; no new runner/dependency/lockfile/extra CI jobs/
security/coverage ratchets/policy/tag) with capabilities `pipeline`,
`evidence`, `evals`. Bookkeeping before activation: #117–#119 mapped to
Capability M5, #108 closed as delivered spike/no adoption, #69/#89 reconciled
open for remaining scope. Deferred: #109 C–E, #110 follow-ups, #111–#116,
#117–#119, TASK-202/203/204, #71/#70, mini-spikes and existing remainders.

Delivered and closed (2026-12-18): SPEC-0179/TASK-205 commit efcd24a (pure effect-free observed recovery verification/reporting helpers; verified restoration vs `recovery-required` without false reversion; per-operation/compensation errors, expected/observed/next steps; v1 receipt/backup compatibility; normal 0/1/2/drift/CLI plan parity; 16 declared files; 22 activation/25 CLI tests; reviewer APPROVE with low/info test/doc notes) and SPEC-0180/TASK-206 commit 1463680 (13-check/4-profile/7-difference static data-only catalog + exit 0/1/2 parity validator no check execution; package adds only check:catalog; mandatory CI typecheck/catalog validation without continue-on-error; NUL-safe explicit-base changed-spec helper for spaces/newlines/renames; 11 tests; 10 declared files; reviewer APPROVE with low/info parser/workflow notes; actual CI negative-PR evidence pending push). Gates on main: validate-skills 18 clear; eval check 137 cases; 575 eval-lib/465 lib/90 bootstrap tests; sensor parity 2/2; check-evidence 6/0/0; capability transparency 6 docs; tsc clean; boundaries 122 modules/363 dependencies/0; catalog ok; spec-check 0179 ok and 0180 ok with pre-existing depends_on-asymmetric warning only; preflight ready; plan empty. No dependency/lockfile/schema/policy/paid draw/tag. V2.23.0 is closed; #109 C–E, #110 follow-ups, #111–#116, #117–#119, TASK-202/203/204, #71/#70 remain queued/conditional/budget-gated; next horizon awaits a human policy commit.

## V2.24.0 — Security baseline and activation crash-safety (2026-12-18)

Human policy activation after V2.23.0 closure and plan review: `V2.24.0` is active for `SPEC-0181` (TASK-207; #111 first slice: threat model/trust-boundary diagram/risk register and honest SECURITY.md supported versions/verified disclosure route or documented blocker; workflow explicit minimal permissions, verified immutable action SHA pins with readable comments, fork-safe no-secret/no-pull_request_target handling preserving mandatory steps/catalog parity; pure dependency-free workflow-security validator with negative/positive fixtures; four-dev-dependency/lockfile/license/install-script/advisory/update policy and model-free evidence; no deps/admin/scanner automation/sandbox/PKI/tag), `SPEC-0182` (TASK-208; #109 slices C+E; depends SPEC-0181: bounded durable journal `.peritia/activation/journal.json` and preimage/fsync/atomic-rename ordering before mutation, process-vs-power-loss/platform limits, prior rollback ownership, existing-CLI apply refusal on incomplete journal and observed rollback reconciliation/repeated recovery/no false success, v1 compatibility/version refusal/recovery-only-on-failed, additive read-only doctor activation recovery status, V2.23 fidelity fixes, inspect-first runbook/state+sequence diagrams/docs/evidence; no locks/deps/global mutation/tag) and `SPEC-0183` (TASK-209; #109 slice D; depends SPEC-0182: cooperative per-project exclusive lock with atomic create/owner token/release, live/malformed refusal zero writes, safe stale reclaim preserving live owners/concurrent reclaimers, immediate path-chain/target revalidation before mutations/compensation, no-clobber create semantics and rename residual limits, real-subprocess and race-injection tests, runbook/diagrams/docs/evidence/overhead; no DB/daemon/network/global/cross-user lock, sandbox/PKI claim, deps/policy/CI/paid draw/tag) with capabilities `pipeline`, `evidence`, `evals`. Tasks TASK-207–209 created; V2.23.0 review fidelity items folded into SPEC-0182; prompts stamped and implementation contracts validated; activation commit pending implementation. Deferred: #110 follow-ups, remaining #111 supply-chain/scanner slices, #112 read-only architecture/readiness assessment, TASK-203/204, #117–#119, #113–#116, #71/#70, deferred mini-spikes and gated remainders.

Delivered and closed (2026-12-18): V2.24.0 delivered SPEC-0181/TASK-207 commit 5aea02f (threat model/SECURITY.md honest disclosure blocker+maintainer route, workflow minimal permissions + verified immutable pins checkout v7.0.1 3d3c42e5.../setup-node v7.2.0 8fccf151... + persist-credentials false + fork-safe pull_request/no secrets/no pull_request_target preserving mandatory steps/catalog parity, pure dependency-free workflow-security validator + 13 tests, dev-dependency/lockfile/license/install-script/advisory/update policy, 9 files; reviewer APPROVE low/info parser notes; push CI 50334438579 observed pinned actions and mandatory checks) and SPEC-0182/TASK-208 commits 13a0aa6/3e76e7f/0cc648a (bounded durable journal `.peritia/activation/journal.json`/fsync+rename ordering/prior rollback ownership/existing-CLI refusal+reconciliation+repeated recovery/v1+version compatibility/read-only doctor recovery status/V2.23 fidelity fixes/runbook+Mermaid diagrams/evidence incl. SIGKILL+measured overhead, 19 files; reviewer first REJECT high rollback journal not finalized + medium duplicate error/doctor backup-missing/stale docs + low unreachable active status; fix 3e76e7f; second REJECT high doctor prior-applied-then-failed-apply misclassification; fix 0cc648a; round 3 APPROVE no findings) and SPEC-0183/TASK-209 commits efda4f1/48d6b5d (cooperative exclusive project lock `.peritia/activation/lock/owner.json` + transition guard `.peritia/activation/lock.guard`/stale lock+guard reclaim/no-clobber restore/own-token cleanup/first-touch EEXIST retry/release path revalidation/immediate path-chain+target revalidation before mutations+compensation/no-clobber create/race hardening/real-subprocess tests/runbook+diagrams/evidence with measured overhead, 16 files; reviewer first REJECT high concurrent stale-reclaim third-acquirer live-writer race + medium token-blind cleanup + 4 low findings; fix 48d6b5d; round 2 APPROVE with info/low base-citation/residual crash-window notes). Gates on main: validate-skills 18 clear; eval check 137 cases (135 runnable/2 manual); 575 eval-lib/509 lib/90 bootstrap tests; sensor parity 2/2; check-evidence 6 docs/0/0; capability transparency 6 docs; tsc clean; boundaries 123 modules/366 deps/0; catalog 13 checks/4 profiles/7 differences ok; spec-check 0181 ok/0183 ok/0182 pre-existing depends_on-asymmetric warning only; preflight ready; plan empty after closure. R-01 threat-model wording reconciled to shipped durable journal/cooperative lock and residual same-user TOCTOU limits. No dependency/lockfile/schema/global mutation/policy/CI/paid draw/tag. V2.24.0 is closed; remaining #111 supply-chain/scanner/admin slices, #110 follow-ups, #112, TASK-203/204, #117–#119, #113–#116, #71/#70, V2.23 catalog parser notes and gated remainders stay queued/conditional/budget-gated; next horizon awaits a human policy commit.

## V2.25.0 — Portable release readiness (2026-12-18)

Human policy activation after V2.24.0 closure and issue review: `V2.25.0` is active for `SPEC-0184` (TASK-210; #71 first slice; coordinates #110 consumer smoke and #111 release-artifact security: deterministic Node-builtins-only release archive builder/verifier from explicit runtime allowlist/exclusions with normalized safe tar/gzip, in-archive manifest formatVersion/package version/source metadata/ordered modes+sizes+SHA-256 digests/allowlist metadata, external checksum, byte-identical same-environment rebuild, tag `vX.Y.Z`-package version-CHANGELOG validation, fail-closed verify 0/1/2 on tamper/missing/extra/unsupported format/traversal/absolute/unsafe symlink-device/forbidden content without executing archive code/partial trusted output; clean-consumer smoke from safe temp extraction and fresh no-dev-deps checkout with isolated HOME/project covering public peritia version/help/capability/doctor + init-doctor-plan-apply-rollback, standalone skill copy, copy/symlink, upgrade/rollback temp versions, unsupported-format refusal and actual output/exit/state/cleanup/no global mutation; artifact-security negative tests; package adds only `release:check`, legacy scripts/no deps-lockfile, mandatory validate workflow step without continue-on-error, check-catalog parity/tests/docs; tag-triggered `v*` `.github/workflows/release.yml` with top-level read/job contents:write only, pinned immutable SHAs+comments, Node24/fetch-depth0/timeout-concurrency/no secrets-no PR-fork, tag-package-CHANGELOG + archive-security-smoke verification, draft-only upload of archive/checksum/CHANGELOG notes via GITHUB_TOKEN/gh, no auto-publish/auto-tag/version bump, existing-draft rerun safety, static workflow tests and observed-vs-unobserved publication honesty; truthful SECURITY/threat-model/guide/README/CONTRIBUTING/CLI/evidence; no npm/registry/installer/binaries/typed-core replacement/signing-PKI/attestation/secrets/auto-publish/new deps/tag) and `SPEC-0185` (TASK-211; #116 first slice; depends SPEC-0184: one common model-free quality-attribute baseline protocol in docs/analysis/quality/quality-attribute-baselines.md over existing commands/CLI/scripts/tests with no new runner/framework/dashboard/global metric, frozen subject/tool/platform/hardware/fixtures/commands/warm-cold/repetitions/independent oracle/quantile rules and scenario matrix CLI/archive/activation/compatibility/resources/developer-feedback/reliability; measured Markdown+JSON raw samples/p50/p95/results/limits covering extracted archive vs checkout, activation correctness/latency/state bytes/no-op/failure-recovery/concurrent lock, compatibility/upgrade-rollback/version refusal, malformed-large resources, developer feedback, reliability; deterministic model-free scripts/lib/quality-baselines.test.mjs validating schema/metadata/samples/quantile math/correctness/limits/subject-count match/advisory budgets owner-human-approval-notEnforced and rejecting threshold enforcement; advisory-only budgets/no CI enforcement/no new deps/runner/framework/policy/paid-model/production-certification claim; 5 declared files) with capabilities `pipeline`, `evidence`, `evals`. Bookkeeping: #109 ACs/evidence recorded for slices A–E (SPEC-0179/0182/0183), commented and closed completed; tasks TASK-210/211 created; prompts stamped and implementation contracts validated; release publishing mode decision recorded as tag-triggered draft GitHub Release upload with human publish gate (no auto-publish/tag/version bump). Activation commit pending implementation. Deferred: #113 README redesign/#115 contributor onboarding after archive surface, remaining #110 CI job design/matrix/coverage/lint/rulesets, remaining #111 supply-chain/advisory/scanning/admin slices, #112 architecture/readiness assessment, TASK-203/204, #117–#119, #114 diagrams/docs, remaining #71/#70, deferred mini-spikes and gated remainders.

Delivered and closed (2026-12-18): V2.25.0 delivered SPEC-0184/TASK-210 commits a67e14a/736b5b6/136f928 (deterministic Node-builtins-only release archive with explicit public-CLI import-closure allowlist 37 runtime libraries, unreachable dev/experiment helpers excluded, normalized safe tar-gzip, manifest formatVersion/package name/version/source metadata/ordered modes+sizes+SHA-256 digests/allowlist metadata, external SHA-256 checksum, byte-identical rebuild, tag `vX.Y.Z`-package-CHANGELOG validation and release-notes extraction, fail-closed verify 0/1/2 with parse exit2/security exit1, bounded gzip 25,144,576 bytes and early tar count/byte/size limits, canonical modes 0644/0755, sorted tar order, fixed gzip header, tamper/missing/extra/unsupported-format/traversal/absolute/symlink-device/forbidden-content negative tests; clean-consumer smoke from extracted archive + fresh runtime-only checkout copy without node_modules/dev deps, isolated HOME/project, public peritia version/help/capability/doctor + init-doctor-plan-apply-rollback + standalone skill copy/copy+symlink/upgrade-rollback/format refusal; package adds only `release:check`, no deps/lockfile change, mandatory validate-job step without continue-on-error + check-catalog 14 checks/4 profiles/7 differences parity/tests/docs; tag-triggered `v*` `.github/workflows/release.yml` top-level read/job contents:write only/pinned SHAs+comments/Node24-fetch-depth0-timeout-concurrency/no secrets-no PR-fork/tag-package-CHANGELOG+archive-security-smoke verification, draft-only upload archive/checksum/CHANGELOG notes via GITHUB_TOKEN/gh, no auto-publish/auto-tag/version bump/existing-draft rerun safety, static tests only; SECURITY/threat-model/guide/README/CONTRIBUTING/CLI/evidence updated; final archive 217 manifest/218 tar entries 555,456 bytes decompressed 2,207,744 SHA-256 `35d640...` byte-identical; 19 files; first REJECT blocking wildcard dev helpers/high unbounded gzip-tar parse/high mode-order-gzip-header/medium parse exit/medium extract CLI untested/low manifest entry count/low stale catalog doc -> 736b5b6 -> second REJECT medium docs 26,116,096 vs 25,144,576/low manifest total-bytes mismatch -> 136f928 -> round3 APPROVE no findings; 14 release/5 consumer/11 catalog/528 lib tests at merge; no tag/draft upload/live workflow/admin protection/signing-PKI claim) and SPEC-0185/TASK-211 commits ceaaa69/8bf1a58 (one model-free baseline protocol + Markdown/JSON evidence on subject 846ddb3 macOS arm64 Apple M4 Max Node v24.22.3, 65 scenarios 60 measured/4 unmeasured/1 unsupported, frozen archive 555,460 bytes SHA-256 `cfb58e...` 217/218 entries 5/5 rebuild, CLI/archive/activation/no-op/SIGKILL/lock-busy/compatibility/resources/developer-feedback/reliability raw samples+p50/p95, 5 advisory budgets pending-human/not-approved/notEnforced, honest single-host/noise/unmeasured/no-certification/no-paid-model limits; model-free validation test schema/quantile/cross-check+negative drift fixtures, no threshold enforcement; 5 files; first REJECT high test-files 42 vs observed 39/low missing MD-JSON cross-check -> 8bf1a58 -> round2 APPROVE no findings; 5 quality/533 lib tests at merge). Gates on main: validate-skills 18 clear; eval check 137 (135/2); 575 eval-lib/533 lib/90 bootstrap; parity 2/2; evidence 6/0/0; transparency 6 docs; tsc clean; boundaries 127 modules/380 deps/0; catalog 14/4/7 ok; baselines 5/5; spec-check 0184/0185 ok; preflight ready; plan empty after closure. No deps/lockfile/schema/global mutation/policy/CI/secrets/paid draw/tag. V2.25.0 closed; #113/#115/#114, remaining #110/#111/#112, TASK-203/204, #117–#119, remaining #71/#70, mini-spikes and gated remainders stay queued; next horizon awaits a human policy commit.

## V2.26.0 — Public docs and contributor experience (2026-12-18)

Human policy activation after V2.25.0 closure and plan review: `V2.26.0` is active for `SPEC-0186` (TASK-212; #114 slice A: D1 editable safe accessible product-model SVG, D2 C4-style system context and D3 actual component architecture Mermaid, D5 evidence-lifecycle Mermaid, `docs/diagrams/README.md` registry with required owner/source/status/current-vs-proposed/model-ADR-test/regeneration/review-trigger metadata, minimal README/owner links, truthful service-blueprint V2.18/V2.21 drift fixes; pure dependency-free deterministic docs-assurance link/anchor/registry/SVG/Mermaid/claim checks + CLI exit 0/1/2 + tests/fixtures, `docs:check` only package script, required validate-job step without continue-on-error, check-catalog 15 checks/4 profiles parity/tests/docs, model-free evidence/render-review observed-vs-unobserved limits; D4/D6-D11 deferred, no deps/renderer/docs site/architecture code/docs README edit), `SPEC-0187` (TASK-213; #115; depends SPEC-0186: CONTRIBUTING reorganized around Node24/Git/npm ci --ignore-scripts/clean-checkout 5-minute path/actual existing commands no nonexistent aliases/three contributor paths/TDD-characterization-contract-compatibility-authority-effect practice/public PR steps/linked guides/preserved provenance/truthful release status; AGENTS short router separating external contributor no fabricated backlog-spec-run vs internal governed flow and substantial changes design/ADR/review not ritual; SUPPORT/CODE_OF_CONDUCT solo-maintainer real GitHub/security routes/no invented contacts-SLA-multi-maintainer/external service; GitHub issue templates bug/proposal/docs + PR template valid frontmatter/proportional fields/vulnerabilities SECURITY/no secrets-raw sessions/no forced fields/no CODEOWNERS; model-free docs/evals/contributor-onboarding.md exact commands/results/limits; 10 files; no deps/workflow/scripts/policy/README/docs README/history) and `SPEC-0188` (TASK-214; #113; depends SPEC-0186+SPEC-0187: concise accessible README target ~150-220 lines tagline/positioning/actual badges/no released-version claim/four outcomes/D1 link/prereqs/verified Try-it snippets explicit write authorization expected result no literal sha redirection/compact capability map/honest evidence-limits-security-distribution-host-platform summary/Diataxis navigation; relocate detailed history/reference to canonical owners with backlinks/provenance preserved and stale V2.18/V2.21/CLI4/availability contradiction fixes; claim-owner matrix; test every copyable snippet in disposable project/copy isolated HOME/cleanup/no paid-model-global mutation; docs/evals/readme-information-architecture.md exact before-after lines-bytes-sections/findability tasks/honest external-clean-room path coverage/no fabricated participant/observed-vs-unobserved render notes/residual gaps/no production-behavioral claim; 9 files; docs/README map update applied V2.26 closure bookkeeping due deferred SPEC-0036 claim) with capabilities `pipeline`, `evidence`, `evals`. Tasks TASK-212–214 created; specs ready, prompts stamped/implementation contracts validated; activation commit pending implementation. No docs site/framework/renderer/dependencies/lockfile, D4/D6-D11, architecture/ADR/contract/schema/CLI/activation/eval-harness behavior change, new policy layer/agents/private-PDLC requirement, invented contacts/SLA/release-version/published-artifact/production claim, history rewrite, global/user mutation, paid draw or tag is authorized beyond declared docs:check/package/validate-step docs. Deferred: remaining #114 D4/D6-D11, remaining #110/#111/#112, TASK-203/204, #117–#119, remaining #71/#70, deferred mini-spikes and gated remainders.

Delivered and closed (2026-12-18): V2.26.0 delivered SPEC-0186/TASK-212 commits f922012/f1f331a (canonical D1 editable safe accessible product-model SVG viewBox/title/desc/role/aria/neutral palette/five stage nodes + semantic-authority-effects legend/dashed optional risk-proportional path/no scripts-events-javascript-data-remote-href-foreignObject-external assets; D2 C4-style system context + D3 actual component architecture Mermaid in docs/architecture.md with real paths/import direction/legacy exceptions/current-vs-proposed local no-network-no-model boundary/documented hosts/optional maintainer orchestration vs planned consumer orchestration; D5 evidence lifecycle Mermaid in contracts/evidence/README.md separating authority/assessment/enforced gates/current-subject/immutable-parent per ADR-0009/#107 no PKI-sandbox claim; docs/diagrams/README.md registry D1/D2/D3/D5 + retained blueprint required metadata/owner-status matrix/accessible text/no-duplicate rule; minimal README links + truthful V2.18/V2.21 service-blueprint drift fixes; pure dependency-free deterministic scripts/lib/docs-assurance.mjs + thin read-only CLI exit 0/1/2 + 14 tests covering links/anchors/images/GitHub slug/code-fence ignore/external advisory/registry fields-IDs-sources-owner-status-missing-baseline-missing-block/SVG malformed-single-root-top-level-text-viewBox-role-title-desc-script-event-javascript-external-href-foreignObject-remote-asset-data/Mermaid malformed-empty-declaration-only-unrecognized-kind-missing-direction-duplicate-missing-block-unclosed-fence/availability-obsolete-command fixtures/read-only no write-network-model-execution; docs:check only package script + required validate-job step without continue-on-error preserving steps-permissions-pinned-actions + check-catalog 15 checks/4 profiles/7 differences parity/tests/docs with negative drift/missing-step/script/continue-on-error fixtures; docs/evals/diagrams-assurance.md exact commands/results/limits/registry matrix/observed-vs-unobserved render notes; 16 files; first APPROVE two low test-evidence-claim + SVG multiple-root-stray-text -> f1f331a -> round 2 APPROVE no findings) and SPEC-0187/TASK-213 commit d2841d5 (CONTRIBUTING reorganized prerequisites Node24/Git/npm ci --ignore-scripts/zero runtime deps/package identity/truthful checkout-draft status, clean-checkout 5-minute path actual existing canonical commands lint/selftest/typecheck/boundaries/check:catalog/docs:check/release:check/node --test no nonexistent aliases-scripts-deps, check scope-effects-troubleshooting, skill-author/runtime-tooling/docs paths, TDD-characterization-differential-contract-compatibility-authority-effect practice, public PR steps/linked deep guides/preserved provenance; AGENTS short router separating external contributor no fabricated backlog-spec-run from internal governed workflow, substantial architecture-security-contract changes design/ADR/independent review not ritual for typo, no agents/policy layer/merge authority; SUPPORT.md + CODE_OF_CONDUCT.md solo-maintainer real GitHub-security routes no invented contacts-SLA-guaranteed response-multi-maintainer-external service; GitHub bug/proposal/docs issue templates + PR template valid frontmatter/proportional sanitized fields/SECURITY vulnerability routing/no secrets-raw sessions-forced trivial fields/no CODEOWNERS; docs/evals/contributor-onboarding.md model-free command-link-template-AGENTS-SUPPORT-CoC checks and honest clean-checkout exercise in disposable temp copy macOS arm64 Node v24.22.3 51 pinned packages no paid-model-global mutation/fresh clone-Linux-Windows-GitHub template rendering unverified; 10 files; reviewer APPROVE one low AGENTS 52->99 lines still router no added authority) and SPEC-0188/TASK-214 commits 1e0b538/3131c43 (README 895 lines/60,403 B -> 187 lines/21,170 B concise accessible landing page preserving tagline/positioning honest CI-MIT-Node24+ badges no released-version claim four outcomes + concrete example conformance-vs-outcome canonical D1 link/accessible text/caller authority prerequisites verified Try-it-in-five-minutes checkout-preview-archive + explicit init + read-only doctor/plan + exact plan-digest --yes apply/rollback snippets no literal sha redirection expected observable results compact Discover-Engineer-Assure-Explore-Improve map canonical links honest evidence-limits-security-distribution-host summary project-local activation preview-draft status Ordito not shipped Diataxis navigation contributing-support-license links; detailed README reference/history/availability/evidence/integration/development-harness/package-identity content relocated to existing canonical owners docs/guides/getting-started/use-cases/release-archive docs/cli docs/capabilities docs/roadmap with backlinks-anchors-provenance preserved and stale V2.18/V2.21/CLI4/availability-distribution contradictions fixed; every copyable snippet exercised model-free in disposable temp project/copy isolated HOME local file:// clone substitute init/repeat-init refusal doctor/plan wrong-digest-missing-yes-stale-plan refusals zero writes apply 3 symlinks rollback 0 links preview archive 217 entries formatVersion 1 cleanup isolated HOME unchanged; docs/evals/readme-information-architecture.md before-after sizes findability tasks scripted clean-room link-keyword coverage 9/9 human external reader unverified claim-owner matrix observed-vs-unobserved GitHub desktop-mobile-light-dark render notes limits; 9 files docs/README deferred closure bookkeeping; first APPROVE two low heading count 16-vs-17 + residual stale CLI0-CLI4 read-only wording capabilities.md:455 -> 3131c43 -> round 2 APPROVE no findings). Closure bookkeeping updated docs/README.md current-state/owner navigation and stale CLI availability wording (deferred SPEC-0036 claim), README documentation-map pointer, docs/milestones/README.md, docs/roadmap.md and this reconciliation; TASK-212-214 accepted/checked; run metrics recorded. Gates on main: docs-assurance clean 6 documents/2 SVG/4 Mermaid/3 advisory external links not fetched/0 errors; catalog 15/4/7 ok; transparency 6 docs; evidence 6/0/0; lib tests 547/547; tsc clean; boundaries 129 modules/385 deps/0; validate-skills 18 clear; eval check 137 (135/2); selftest 575 eval-lib/547 lib/90 bootstrap + sensor parity 2/2; spec-check 0186-0188 holds. No docs site/framework/renderer/deps/lockfile, D4/D6-D11, architecture/ADR/contract/schema/CLI/activation/eval-harness behavior, new policy layer/agents/private-PDLC requirement, invented contact/SLA/release-version/production claim, history rewrite, global/user mutation, paid draw or tag. Residual limits: static checks do not prove semantic diagram correctness; external links advisory/never fetched; historical specs/runs/evals exempt; GitHub desktop/mobile/light-dark/assistive-tech rendering, live OpenCode/Copilot/Claude hosts, remote GitHub clone, real external human reader, fresh Linux/Windows runs of new checks and live CI negative-PR evidence were not observed; draft release workflow/live publish/admin protection/published artifacts remain unobserved. V2.26.0 closed; remaining #114 D4 after #112/TASK-204 and D6-D11, remaining #110/#111/#112, TASK-203/204, #117-#119, remaining #71/#70, mini-spikes and gated remainders stay queued; next horizon awaits a human policy commit.

## V2.27.0 — Project-local evidence lifecycle and consumption (2026-12-19)

Human policy activation after V2.26.0 closure/push/CI and the 2026-12-18 evidence-lifecycle issue refinements: `V2.27.0` is active for `SPEC-0189` (TASK-215; #117 EV1-A: truthful model-free `docs/analysis/evidence/lifecycle-inventory.md` producer/consumer inventory with paths/flags/schemas/authority/sensitivity/lifecycle/mutation/compatibility/disposition, reproducible baseline scattered counts/fixture reproduction and explicit actual external consumer unavailable; accepted `docs/decisions/ADR-0010-project-local-evidence-store.md` under existing conventions fixing tracked `.peritia/profile.json` config vs ignored operational `.peritia/{evidence,reports,state,cache}` and separate `.peritia/activation`, project knowledge separation, deterministic root/Git tracking/ignore policy nested cwd/explicit/non-Git/linked-worktree/nested-repo-submodule isolation/whitespace/symlink safety/no global fallback, immutable publication/exact-byte-vs-canonical digest/conflict/incomplete/corrupt/concurrency expectations, persistence never uplifting trust/ADR-0009 preservation, lifecycle/retention/dry-run explicit approval/no auto-GC/non-destructive migration matrix and alternatives, no DB/daemon/CAS/index/network; pure effect-free strict-TS `src/capabilities/evidence/store.ts` layout/operational classification/root-scope/path validation + `scripts/lib/evidence-store.test.mjs` positive/negative/determinism/purity fixtures; `docs/evals/evidence-lifecycle.md` exact commands/results/limits/test counts/observed-vs-unverified limits; decisions README/architecture links; 8 files; no store writes/migration/CLI changes/deps/schema changes/history rewrite/docs README edit/paid draw/tag), `SPEC-0190` (TASK-216; #117 EV1-B; depends SPEC-0189: thin shared pure/effect project-local evidence adapter `scripts/lib/evidence-store-io.mjs` + pure TS extensions with deterministic root observation, put/get/list/resolve, same-directory exclusive temp+file-fsync+atomic-no-clobber+parent-fsync where supported fail-closed, exact-byte vs canonical digest, idempotent identical/same-ID-different-content conflict refusal, bounded reads/list/truncation, missing/corrupt/incomplete/unsupported/invalid-lineage explicit outcomes, filesystem authoritative no DB/CAS/index/daemon/network/minimal sensitive data; explicit-approval cleanup/migration/gitignore plans protecting pinned/referenced/active/legacy/unmanaged with zero-write refusal/revalidation/non-destructive idempotent migration/rule-preserving gitignore; full temp-fixture matrix nested/explicit/non-Git/worktree/submodule/whitespace/symlink-traversal/unmanaged/missing-store/EACCES/ENOSPC/read-only/size/duplicates/conflicts/exact-canonical/corrupt-missing-incomplete-unsupported/concurrent-writer/interruption-recovery/dry-run/approval/gitignore/cleanup-migration/purity/cleanup/no real-repo-global mutation; review-collector managed operational-state exclusion preventing self-invalidation while relevant tracked/ignored config/policy/dependency/fixture changes still invalidate and #107/enforced fixtures/collector outputs remain green; opt-in ReviewPacket producer publication and ReviewGate consumer stored-packet loading through shared adapter preserving default outputs/exits/stdout-only/standalone and ADR-0009 authority/fresh-observation semantics, version/integrity/containment validation, no implicit lookup/write/fallback/trust uplift/default packet path; bin/peritia help/no new verbs/no flag rewriting/CLI parity/invalid-usage exit2/tests/docs cli exact flags; one isolated temp-project implementation-to-review journey approved paths/normal outputs only and direct-vs-stored decision-output-exit equivalence; inventory migration status; contracts/evidence README D5 actual store/planned export; threat-model R-09 controls/residual same-user/no-sandbox-PKI limits; `docs/evals/evidence-store.md` exact commands/results/limits/matrix/journey/layout/measured overhead #116 protocol/observed-vs-unverified limits; 16 files; no deps/scripts/workflow/policy/schema-authority-default behavior/history rewrite/docs README/paid draw/tag) and `SPEC-0191` (TASK-217; #118 EV2; depends SPEC-0190: pure effect-free strict-TS `src/capabilities/evidence/context.ts` deterministic catalog/status/list/show/explain/pending/context projections/rendering with stable IDs/order/filters/conflicts/missing/ineligible/unknown/truncated states, bidirectional explain/ineligibility reasons, pending obligations over existing AC/OB/REASONS-style obligations and approved bindings with manual confirmed binding first slice/no invented requirement-authorization-model verdict, bounded context configurable byte/character cap preserving required unknowns/omissions markers excluding raw logs/sensitive source/arbitrary instructions with artifact Markdown untrusted; read-only composition `scripts/lib/evidence-context.mjs` + thin `scripts/evidence-context.mjs` + additive `peritia evidence status|list|show|explain|pending|context` preserving existing run/audit and unsupported-verb exit2; read-only no-store/no init/no writes/no implicit execution/no new runner-query DSL/schema duplication; reuse existing validation/contextual assessment/ADR-0009 rules with explicit/observed current subject/policy/required predicates/trusted producers/exceptions/authority/now and absent context unknown/ineligible; execution status/predicate result/freshness/applicability/integrity/provenance/authorization distinct; historical valid never current eligible; query status never enforced allow/gate override; deterministic JSON/Markdown/order/diagnostics documented exits 0 clean/no findings 1 findings/missing/corrupt/invalid 2 usage/read/parse never approval; CLI help/parity/invalid/legacy tests and docs cli; negative/positive temp-fixture matrix stale-after-edit/changed-policy-required-predicate/unrelated-green/forged/removed/lineage/unknown-applicability/unsupported-version/cross-worktree/expired-exception/malicious-instruction-Markdown/oversized-truncated/missing-empty-store-no-writes/missing-authority-unknown/no false verification-enforced allow plus stable IDs/determinism/JSON-Markdown/explain-both-directions/pending-manual-binding/bounded-context/CLI-exits; implementation/review skill guidance implement-from-prompt + review-code SKILL/references consuming shared queries/context where available preserving standalone/manual/no per-skill directory walking-duplicate query model/reviewer independent re-observation/verification/rerun/never trusting worker assertion-missing-truncated context as approval; analysis discovery-and-handover + consumer guide verified actual commands/explicit no-store/actual-vs-planned #119/retention/security/fallback/limits; contracts/evidence README/threat-model untrusted-Markdown/redaction/truncation/same-user no-sandbox-PKI/no trust uplift; README concise guide link no redesign; `docs/evals/evidence-context.md` exact commands/results/limits/fixture matrix/one interrupted-resumed temp-fixture consumer story/fresh reviewer independent verification/trivial-change control/standalone degradation/before-after measurements under #116 protocol with raw samples/host/Node/version/no thresholds/no paid-model-external-human claim/observed-vs-unverified limits; 17 files; no DB/vector/graph/daemon/hosted dashboard/MCP/embeddings/LLM verdict/autonomous planning/query DSL/new runner/mandatory runtime/deps/scripts/CI/policy/agents/release workflow/tag/schema-authority-default behavior history rewrite/docs site/paid draw) with capabilities `pipeline`, `evidence`, `evals`. Tasks TASK-215–217 created; all three specs ready, prompts stamped and implementation contracts validated; activation commit pending implementation. No DB/vector/graph store/daemon/hosted dashboard/distributed sync/new runtime/dev dependency/lockfile/package-script/CI workflow/policy/agent/release workflow/tag/schema-authority-default behavior change/trust uplift/silent scattered fallback/auto-GC-deletion/history rewrite/global-real project mutation/paid-model-network draw or PKI/encryption/secure-erase/sandbox/power-loss/platform/external-human/production claim is authorized beyond declared scoped effects/adapters. Deferred: #119 EV3 portable bundles/export/CI publishing (next horizon), #114 D4/D6-D11 and D7 creation, #112/TASK-203/204, remaining #110/#111/#71/#70, deferred mini-spikes and gated remainders.

Delivered and closed (2026-12-19): V2.27.0 delivered SPEC-0189/TASK-215 commit 59f2687 (lifecycle inventory + accepted ADR-0010 + pure effect-free strict-TS store/root/scope/path contract; 8 files; reviewer round 1 REJECT 4 inventory/claim/realpath fixes -> 59f2687 -> round 2 APPROVE; 15 docs/562 lib tests, boundaries 130/385/0), SPEC-0190/TASK-216 commits 375ccb7/c35e1f6 (thin pure/effect project-local evidence store adapter with deterministic root observation, put/get/list/resolve, atomic no-clobber temp+fsync+parent-fsync publication, exact-vs-canonical digest, conflict/corrupt/missing/incomplete/unsupported/lineage outcomes, bounded reads/list, filesystem-authoritative no DB/CAS/index/daemon/network, explicit-approval cleanup/migration/gitignore planners/apply protecting pinned/referenced/active/legacy/unmanaged; review-collector managed operational-state exclusion; opt-in ReviewPacket `--store-publish [--store-run-id]` producer + ReviewGate `--stored-packet <run-id>/<artifact-ref> [--store-project]` consumer through shared adapter preserving defaults/outputs/exits/standalone/ADR-0009 authority/fresh-observation/no implicit lookup-write-fallback-trust uplift; isolated temp-project journey approved paths only/direct-vs-stored equivalence/default no writes; CLI help/parity/invalid tests/docs; inventory/D5/threat-model/evidence/measured #116 overhead; 16 files; reviewer REJECT 5 hardening findings (read-time receipt/artifact/manifest validation bypass, non-JSON publication accepted, gitignore post-rename fsync reporting/concurrent overwrite, missing-store list-bound skipped, manifest policy/subject cross-check absent) -> c35e1f6 -> round 2 APPROVE; io19/pure24/collector22/CLI30/full595, boundaries 131/397/0) and SPEC-0191/TASK-217 commit 7665a3e + scope amendment be338e7 + merge 067e1cd (pure effect-free strict-TS discovery/assurance-query/bounded-handover context projections/rendering with stable IDs/order/conflicts/missing/ineligible/unknown/truncated, bidirectional explain/ineligibility, pending obligations AC/OB/REASONS-style approved bindings with manual confirmed binding first slice/no invented requirement-authorization, bounded context deterministic cap preserving required unknowns/excluding raw logs-sensitive source-arbitrary instructions/untrusted Markdown; read-only composition/CLI/bin additive `peritia evidence status|list|show|explain|pending|context` preserving existing run/audit and unsupported-verb exit2, own-property dispatch, read-only/no-store/no init/writes/implicit execution, existing validation/contextual assessment/ADR-0009 rules, explicit/observed subject-policy-required-predicates-trusted-producers-exceptions-authority-now absent unknown/ineligible, historical valid never current eligible, query status never enforced allow/gate override, deterministic JSON/Markdown/order/exit semantics 0 clean/no findings 1 findings/missing/corrupt/invalid 2 usage/read/parse never approval; negative/positive fixture matrix + interrupted-resumed temp-fixture story + #116-protocol measurements; skill guidance references/implementation-receipt.md + review-code SKILL/evidence-packet preserving standalone/manual/independent reviewer, implement-from-prompt SKILL untouched due SPEC-0036; analysis discovery-and-handover, consumer guide docs/guides/evidence-lifecycle.md verified actual commands/no-store/#119 planned/limits, contracts/evidence README/threat-model/README concise link; controlled-language arms #06/#07 + docs/evals/controlled-language.md/screen assertion refreshed per SPEC-0128/0130 precedent with current treeHash 0b9709cf135b… historical freeze hash/measurement preserved; scope corrected 17->22 files + prompt re-stamped; reviewer REJECT 5 findings prototype-key verb dispatch spawning child, limit false store_missing, scoped exception waiving missing observation, missing requested-run/unmatched-filter findings, exit-table mismatch -> 7665a3e -> re-review APPROVE; pdlc verify required amended spec/prompt on main be338e7, branch merge 067e1cd identical tree, re-review/verify/merge; final gates evidence-context20/20 CLI32/32 controlled-language12/0+17/17+29/29 full lib617/617 tsc clean boundaries134/404/0 validate18 eval137 docs-assurance6/2/4/3 advisory ext/0 errors transparency6 catalog15/4/7 evidence6/0/0 contract OK spec-check holds hook normal). Closure bookkeeping updated docs/README.md current-state/map/where-to-start, docs/milestones/README.md, docs/roadmap.md and this reconciliation; TASK-215-217 done/checked; run metrics recorded. No DB/vector/graph/daemon/network/CAS/index/deps/lockfile/scripts/CI/policy/agents/release workflow/tag/schema-authority-default behavior/history rewrite/global-real mutation/paid draw; #119 EV3 portable bundles/export/CI publishing and #114 D4/D6-D11 queued; real external consumer/human trial/Linux/Windows/production/PKI-encryption-secure-erase-sandbox/cross-user/power-loss claims unobserved. V2.27.0 closed; remaining #110/#111/#112/TASK-203-204/#71/#70, #119 EV3, #114 remaining diagrams and gated remainders stay queued; next horizon awaits a human policy commit.

## V2.28.0 — Engineering foundation (2026-12-19)

Human policy activation after V2.27.0 closure/push/CI and planning discussion: `V2.28.0` is active for `SPEC-0192` (TASK-218; #91 first bounded slice: TypeScript migration rules and boundary/type-ratchet baseline — reproducible maintained typed/legacy/wrapper/portable-skill/frozen-exception inventory, verified strict tsconfig flags/include/Node24 native execution + mandatory typecheck/boundary gates, normative new-TS default/coherent-slice/thin-wrapper/parity/no new any-ts-ignore-non-null-as escapes/boundary validation/test-discovery truth/exception taxonomy/future CLI-only confinement/deferred Biome-lint-property-coverage-quota rules, architecture/CONTRIBUTING links and model-free `scripts/lib/typescript-migration-rules.test.mjs` actual-config/CI/catalog/depcruise checks + temp positive/negative tsc + native Node24 `.ts` + boundary fixture/rule-contract evidence; 6 files; no production migration/dependency/policy), `SPEC-0193` (TASK-219; #120 slice 1: activation characterization — actual activation.ts 3561 lines/97 exports + activation-io.mjs 3874 lines/10 exports export/caller/dependency/entry/test/docs map, v1 receipt/backup/journal/state/lock/guard paths/fields/versions/digests/ordering/authority, states/preconditions/failure seams lock/revalidation/fsync-rename/no-clobber/compensation/observed-recovery/permissions/SIGKILL/concurrency, change-coupling/history/responsibility/candidate-seam observations and coverage gaps, frozen `scripts/lib/fixtures/activation-characterization.json` + model-free `activation-characterization.test.mjs` isolated temp/read-only/fault/serialization/fixture tests and bounded #116 raw timing baseline with observed-vs-unverified limits; 5 files; no production/interface/schema/behavior/CLI/test changes), `SPEC-0194` (TASK-220; #122 slices 1 + decision; depends SPEC-0192: frozen current bin/peritia.mjs 1126 lines/43 help inventory + deterministic cli-contract-v1 fixture/model-free golden tests for help/version/usage/options/errors/exit2-empty-no-child/direct-parity/paths/JSON/`--`/passthrough/signal cases + accepted human-approved ADR-0011: Commander 15.1.0 exact pinned runtime dependency confined to src/cli, verified license MIT/engines Node>=22.12/zero runtime deps/integrity/provenance/advisory limits/no scanner clean claim/no guessed version/native-static fallback, self-contained archive distribution via allowlisted exact runtime closure + LICENSE/provenance/integrity preserving offline zero-install/no consumer npm install/dev copy/build bundle unless later ADR, rejected alternatives/rollback/human-gated upgrade/#111/#71 constraints, decisions README index and exact evidence/no package-lock/archive/CLI code change; 7 files), `SPEC-0195` (TASK-221; #122 slices 2-3; depends SPEC-0192+SPEC-0194: exact `commander@15.1.0` runtime dependency/lock after verification; strict TS src/cli main/registry/errors/commands/capabilities single Commander typed definitions for capability list/show/doctor with exitOverride/configured output/no process.exit/no policy-effects in parser callbacks, thin bin routing removing duplicate definitions while all other commands unchanged and frozen CLI contract exact, dependency-cruiser cli-library-confinement Commander-only-src-cli positive/negative, Commander-vs-native util.parseArgs/static control tests + golden regression unmodified + no-child/read-only zero-write/source-confinement/cleanup + cli.test; release archive exact allowlisted Commander closure package.json/index.js/lib/LICENSE/required/provenance/version/license checks rejecting other node_modules/dev deps/tamper/missing-extra/forbidden with deterministic byte-identical rebuild/manifest/checksum/format compatibility/Node-builtins-only builder; consumer smoke extracted archive offline isolated HOME/no global/npm/network pilot+existing and fresh runtime-only checkout after npm ci/no dev deps offline staging exact closure documented limits preserving standalone/activation/rollback/upgrade smoke; check-catalog runtime-dep/archive prerequisites/descriptions/tests/docs parity 15/4/7 static validator; truthful README/CONTRIBUTING/SECURITY/threat-model/release-archive-guide/architecture/CLI/check-catalog docs one pinned MIT dependency/license/provenance/offline/update/advisory/residual limits/no scanner claim; evidence exact commands/results/counts/golden/control/archive/manifest/checksum/license/offline/raw #116 measurements host/platform/Node/npm/no threshold/owned-code delta/typecheck-test cost/observed-vs-unverified; 26 files; no full migration/second dep/scripts/CI/bundler/tag/schema-authority-behavior/history rewrite/docs README/paid draw) and `SPEC-0196` (TASK-222; #112 read-only assessment; depends SPEC-0192–0195: `docs/analysis/architecture/engineering-assessment.md` reproducible baseline subject/host/Node/tools/commands/limits, actual dependency/import/cycle graph/rules/debt, public surfaces/consumers/test seams/effect-authority boundaries/cohesion/change coupling/history/verification cost/startup-archive-suite evidence, measured defects vs risks vs deliberate tradeoffs vs speculation, debt/risk register owner/subject/evidence/priority/next action, doc/ADR/rules/CONTRIBUTING/AGENTS/glossary/reviewer reconciliation, staged bounded roadmap exact candidate paths/contracts/oracles/protective tests/rollback/dependencies/non-goals/stop-refine/no approval for #120 #122 #121 #123 #114 #110/#111/#71/#70/#102; `quality-attributes-and-readiness.md` measurable scenarios for reliability/portability/compatibility/maintainability/security/latency stimulus/environment/response/measure/oracle/evidence/status/owner/gap + compact production-readiness matrix activation/CI/security/docs/diagrams/contributor/release/performance/#102 truthful verified-partial-unknown subject/evidence/next-action and explicit non-self-certification/production not declared/no green-CI proof; `docs/evals/architecture-assessment.md` exact model-free commands/results/limits/read-only/unverified; `docs/architecture.md` related-record/status link only no normative drift; 5 files; no code/refactor/diagrams). Tasks TASK-218–222 created; all five specs ready, prompts stamped and implementation contracts validated; Waves: Wave1 SPEC-0192 + SPEC-0193 parallel (disjoint), Wave2 SPEC-0194, Wave3 SPEC-0195, Wave4 SPEC-0196 assessment. No bulk rewrite/full CLI migration/activation extraction/evidence-domain consolidation/architecture refactor/D4/D8/D6-D11 publication/property-mutation program/schema-authority-default behavior change/new policy layer/agents/CI/package-script/bundler/second runtime/registry publication/tag/paid draw/dependency beyond approved exact Commander pin/archive closure; #119 EV3, #121, #123, #114 D4/D8/D6-D11, remaining #110/#111/#112/TASK-203/204, #71/#70, deferred mini-spikes and gated remainders stay queued/conditional/budget-gated. Activation commit pending implementation and explicit push authorization.

Delivered and closed (2026-12-19): V2.28.0 delivered SPEC-0192/TASK-218 commit 8042e31 (TypeScript migration rules + baseline inventory and model-free guardrail test with actual config/CI/catalog/depcruise checks, pinned local tsc positive/negative fixtures, native Node 24 `.ts` execution, dependency-cruiser positive + 6 negative boundary fixtures, architecture/CONTRIBUTING links and evidence; 6 files; reviewer round 1 REJECT 5 findings false rust test wiring, unresolved skill→repo fixture target, builtins importer wording, decisions count, eval warning summary fixed/approved; post-merge f7dd35b count sync and 3b4ad83 additive-slice tolerance preserving legacy/wrapper/debt/frozen/required-core ratchets), SPEC-0193/TASK-219 commit 47b0097 (activation characterization: activation.ts 3,561 lines/97 exports + activation-io.mjs 3,874 lines/10 exports export/caller/dependency/v1 wire/digest/authority/state/failure-seam map, candidate seams/history observations, frozen fixture SHA-256 c44c5eda…, 8 isolated temp/read-only/fault characterization tests, bounded #116 raw timing baseline/coverage gaps; 5 files; round 1 REJECT 8 findings tokenDiffers reason branch, history coupling, caller direction/missing edge, purity/doctor attribution, authority exceptions, tautological rollback digest, trailing whitespace fixed/approved; no production changes), SPEC-0194/TASK-220 commits 3d35dfa/59be899/b5a0e7f (frozen CLI contract inventory + cli-contract-v1 golden fixture/tests with 12 golden cases incl top-level empty-value quirk, 37 parity cases over 19 scripts with union 22 targets, 43 help texts, 88 wrapper error cases, prototype rejection, no-child/paths/JSON/comma/`--`/exit parity; accepted human-approved ADR-0011 exact-pinned commander@15.1.0 MIT/Node≥22.12/zero runtime deps/integrity/provenance/no scanner claim confined to src/cli + self-contained allowlisted archive closure/LICENSE/provenance preserving offline zero-install, rejected alternatives/rollback/update/#111/#71; decisions README index; evidence/7 files; reviewer REJECT 4 findings stale post-merge red gate/base claims, parity overclaim, empty validator quirk, ADR consequences fixed; low base/comment notes closed), SPEC-0195/TASK-221 commit 785b7c2 (exact commander@15.1.0 dependency/lock, strict TS src/cli main/registry/errors/commands/capabilities single typed Commander definitions capability list|show|doctor exitOverride/configured output/no process.exit/no policy effects, thin bin lazy pilot routing preserving unmodified frozen contract/other commands, cli-library-confinement rule 10 strict errors debt preserved, 6-test cli-pilot Commander-vs-native util.parseArgs/static control + golden/no-child/read-only/confinement, allowlisted 9-file Commander archive closure with license/provenance/integrity/tamper/negative tests and deterministic byte-identical rebuild 633,078 bytes SHA-256 9f83433b…, 17-check offline extracted-archive + fresh runtime-checkout smoke with documented limits, check-catalog 15/4/7 static validator/docs, truthful runtime-dependency README/CONTRIBUTING/SECURITY/threat-model/release-archive/architecture/CLI/check-catalog docs and #116-protocol measurements/limits; 26 files; reviewer APPROVE info-only; full lib 648/648 boundaries 139/412/0), SPEC-0196/TASK-222 commits 2090fef/2384c95/8789d5f (read-only engineering assessment baseline 1430e91: 139 modules/412 deps/0 cycles, 130 production modules, 10 boundary rules, 3 debt modules/4 edges, commander only runtime dep, inventory 2,451 tracked/108 legacy .mjs/2 wrappers/17 skill helpers/85 tests + 2 unwired/514 evals = 17 cases + 493 fixtures + 4 inputs/241 runs/196 specs/12 decisions/22 contract fixtures/9 lib fixtures/46 templates/18 skills; public surfaces/seams/effect-authority/cohesion/history/coupling/cost, explicit defects/risks/tradeoffs/speculation, DR-1..DR-13 register, doc/ADR/rules/CONTRIBUTING/AGENTS/glossary/reviewer reconciliation incl stale dependency-free selftest and local-only check-evidence corrections; quality-attribute scenarios six attributes + truthful partial/unknown/unsupported readiness matrix no self-certification/production readiness/green-CI proof; evidence exact commands/results/limits; minimal architecture link; 5 files; reviewer REJECT 5 findings stale selftest/CI claims, mismatched startup comparison, false typecheck output, evals arithmetic fixed; low sensor/path notes closed). Closure bookkeeping updated docs/README.md (current state, map, stale selftest wording), docs/milestones/README.md, docs/milestones/V2.28.0.md Delivered and closed, docs/roadmap.md and this reconciliation; TASK-218–222 Done/accepted with ACs checked; run metrics recorded. Final local gates on main: full lib 648/648, tsc exit 0 empty output, boundaries 139 modules/412 deps/0, docs-assurance 6 docs/2 SVG/4 Mermaid/3 advisory ext/0 errors, transparency 6 docs, catalog 15 checks/4 profiles/7 intentional differences/0, evidence 6/0/0, validate-skills 18 clear, eval 137 (135/2), spec-check holds, diff check clean; normal pre-commit hook passed; hook normal. No bulk rewrite/full CLI migration/activation extraction/evidence-domain consolidation/refactor/D4-D8 diagram publication/property-mutation program/new runtime dependency beyond ADR-0011/scripts/CI/bundler/policy/schema-authority-default behavior/global mutation/paid draw/tag; CI observed green on activation commit 5b7bead run 50517656962; later local commits unpushed/CI-unobserved; single macOS host/external outcomes/live release unobserved. V2.28.0 closed; remaining #119 EV3, #120 slices 2–4, #121, #123, #114 D4/D8/D6–D11, #110/#111/#71/#70 and gated remainders stay queued/conditional; next horizon awaits a human policy commit.

## V2.29.0 — Typed domain rehabilitation (2026-12-19)

Human policy activation after V2.28.0 closure/push/CI and planning discussion: `V2.29.0` is active for `SPEC-0197` (TASK-223; #121 slice A: read-only evidence/assurance domain context map + ownership/consumer/duplication/gaps/D4 source evidence; 3 files), `SPEC-0198` (TASK-224; #120 slice 2: pure strict-TS activation modules under `src/capabilities/profiles/activation/` behind compatibility `activation.ts` barrel preserving v1 fields/order/versions/digests/authority/refusals/exports/behavior, explicit discriminated states, pure-capability boundary rule/evidence, updated characterization + decomposition tests/evidence; 17 files), `SPEC-0199` (TASK-225; #120 slices 3–4; depends SPEC-0198: strict TS activation adapters under `src/adapters/activation/` behind compatible `activation-io.mjs` exports/async contract preserving revalidation/fsync/lock/no-clobber/compensation/recovery/unknown states, adapter direction rules, updated characterization + independent base-vs-new differential/fault/race/interruption/path/state/raw-digest/JSON/exit/fsystem parity and #116 raw timing/cohesion/change-impact evidence; 15 files), `SPEC-0200` (TASK-226; #121 slice B; depends SPEC-0197: frozen evidence artifacts/canonical digests/error codes/v1 schema/direct-vs-stored/ADR-0009 oracles + pure strict TS `src/capabilities/evidence/{contract,eligibility}.ts` structural/semantic/context separation behind compatible `evidence-contract.mjs` + parity/digest/negative/export tests/evidence; 6 files), `SPEC-0201` (TASK-227; #121 slice C1; depends SPEC-0200: pure typed review-gate/implementation-receipt predicates with explicit unknown/fail/semantic-support/current-observed/declared/verified/waived states, no effects/skill imports/storage-granted authority, compatible wrappers/negative fixtures/monotonicity/equivalence tests/evidence; 7 files), `SPEC-0202` (TASK-228; #121 slice C2; depends SPEC-0201+SPEC-0199: typed bounded Git/filesystem/store IO adapters under `src/adapters/evidence/` behind compatible review-collector/evidence-store-io wrappers preserving storage format/path/Git/authority/direct-stored and pure context rendering separate with fault/containment/parity tests/evidence; 9 files), `SPEC-0203` (TASK-229; #123 slices 1–2; depends SPEC-0198+SPEC-0200+SPEC-0201: accepted human-approved ADR-0012 dev-only fast-check@5.0.1 + pure-rand closure/exclusion + exact package/lock/catalog/docs/archive tests preserving commander-only runtime and 15/4/7 parity, frozen property baseline/manual seeded-mutant controls independent oracles, deterministic bounded fast-check suites over pure activation/evidence/assurance with seeds/replay/shrinking/deep env mode/evidence; 13 files), `SPEC-0204` (TASK-230; #114 minimal; depends SPEC-0202: canonical D3/D4/D5/D6/D8 Mermaid sources/accessible text/registry/required-id docs-assurance checks/tests/evidence, minimal factual architecture refresh; 8 files), `SPEC-0205` (TASK-231; #121 slice D; depends SPEC-0202+SPEC-0204: real isolated implementation-to-review/resumed-agent journey incl post-green edit/stale-forged-removed-unknown refusal/direct-vs-stored equivalence/independent rerun/no trust uplift/cleanup/no repo-global writes + #116 cost evidence/limits; 3 files; no #102/#119 claim), `SPEC-0206` (TASK-232; #123 slice 3; depends SPEC-0202+SPEC-0203+SPEC-0204: storage/evidence properties + mutation seed fixture/manual survivor-exclusion-equivalence report no global threshold + optional exact-pinned Stryker@10.2.0 dev-only evaluation/pilot only if Node24 TS/node:test support/license/engines/integrity/provenance/budget verify (ADR-0013 evaluation-only/no automatic adoption/mandatory gate/runtime inclusion) or honest blocker; 14 optional files). Tasks TASK-223–232 created; all ten specs ready with prompts stamped and implementation contracts validated; Waves: Wave1 SPEC-0197 + SPEC-0198 parallel; Wave2 SPEC-0199 + SPEC-0200 parallel; Wave3 SPEC-0201; Wave4 SPEC-0202 + SPEC-0203 parallel; Wave5 SPEC-0204; Wave6 SPEC-0205 + SPEC-0206 parallel. No bulk rewrite/full CLI migration/evidence consolidation outside declared slices/schema/storage-format/authority/behavior change/new runtime dependency beyond ADR-0011/mandatory mutation gate/new CI or package scripts/bundler/D7-D11 publication/new policy layer/agents/global mutation/paid draw/tag; #119 EV3, remaining #120/#121/#123 extensions, #114 D7/D9/D10/D11, #110/#111/#71/#70 and gated remainders stay queued/conditional. Activation commit pending implementation and push authorization.

Delivered and closed (2026-12-20): V2.29.0 delivered SPEC-0197/TASK-223 commit c2d12ee (evidence/verification/assurance domain context map + ownership/consumer/duplication/gaps/D4 source graph 18 nodes/16 edges + corrected pdlc runs vs eval-lab separation; 3 files; reviewer REJECT 7 findings clock/effect evidence-adapter, activation version field, missing D4 node, runs ownership, imports, citations, docs-assurance wording fixed/approved), SPEC-0198/TASK-224 commit eaaccd8 (10 strict TS pure activation modules behind compatibility barrel preserving 97 exports/45 runtime+52 types/v1 fields/digests/authority/refusals/behavior/historical baseline; capability-purity rule + decomposition tests/evidence; 17 files; REJECT 1 count 9→10 baseline rules/11 total fixed/approved), SPEC-0199/TASK-225 commit 4bb3e75 (6 strict TS activation adapters behind 28-line compatible activation-io facade preserving 10 exports/async/hooks/errors/behavior; adapter-purity rule + updated guardrail/snapshot; independent base-vs-new 7/7 old+7/7 new differential identical 126,838-byte snapshot sha256 742d1feb…, 8-test parity/fault/race/interruption suite, #116 timings/cohesion/limits; 15 files; APPROVE low counts 17 importers/12 rules fixed/confirmed), SPEC-0200/TASK-226 commit 2283e3f (evidence contract frozen artifacts/digests/error codes/v1 schema/direct-stored/ADR-0009 oracles; pure strict TS contract.ts/eligibility.ts structural/semantic/context separation behind compatible evidence-contract.mjs; 12-test typed parity/digest/negative/export suite + unmodified existing/consumer tests; evidence; 6 files; APPROVE no findings), SPEC-0201/TASK-227 commit 56c2fd6 (pure typed review-gate/implementation-receipt explicit unknown/fail/semantic-support/current-observed/declared/verified/waived states/no storage authority/trust uplift; compatible compact wrappers retaining skill/TDD composition outside pure modules; active state unions wired, native ERR_INVALID_ARG_TYPE edge oracle; 7-test monotonicity/state/authority/equivalence suite + unmodified existing tests; evidence; 7 files; APPROVE low/info warning attribution/declaration-only unions/edged error fixed/confirmed), SPEC-0202/TASK-228 commit 267c5aa (3 strict TS bounded evidence adapters under src/adapters/evidence behind compatible 17/18-export facades; least-privilege evidence-git-observation-effects child-process rule; bounded reads/output/timeouts/path containment/fault/corrupt/missing/truncated/conflict/unsupported states, context rendering unchanged; 9-test domain suite + existing; evidence; 9 files; APPROVE info-only), SPEC-0203/TASK-229 commit 3813983 (accepted human-approved ADR-0012 dev-only tooling decision; exact fast-check@5.0.1 + pure-rand@8.4.2 dev-only lock/package/check-catalog/docs/archive-exclusion (runtime still commander@15.1.0, catalog 15/4/7); frozen property-baseline-v1 10 invariants/21 independently detected seeded mutants sha256 3fb2dceb…; 12 deterministic bounded fast-check properties/controls seeds 20301-20312 default ~766ms/deep ~2.24s replay/shrinking/counterexample; evidence/limits; 13 files; APPROVE no findings), SPEC-0204/TASK-230 commits 3d181b2/c0b824e (minimal #114 D3 refresh + D4 context map + D8 actual dependency view architecture.md, D5 contracts/evidence README, D6 activation state machine activation.md, registry rows/accessible provenance, docs-assurance 7 docs required IDs D1,D2,D3,D4,D5,D6,D8/BP tests/evidence; approved scope amendment 3d181b2 adding 9th file scripts/lib/evidence-contract-typed.test.mjs OB-8 updating ONLY frozen contracts/evidence/README.md hash e2b3c625…→4204276e… while preserving all other hashes/oracles/assertions; 9 files; APPROVE no findings), SPEC-0205/TASK-231 commit 0e3e7b6 (4-test real isolated implementation-to-review/resumed-agent journey through public CLIs/adapters direct-vs-stored equivalence/post-green invalidation/stale-forged-removed-corrupt-truncated-unauthorized-containment refusals/no trust uplift/read-only context/cleanup/no repo-global writes/non-vacuous controls + 5-sample/scenario #116 raw timings/limits; 3 files; APPROVE no findings), SPEC-0206/TASK-232 commit 59dba80 (10-test bounded fast-check storage properties over real public adapters seeds 20401-20406+20412 shrink default ~2.8s/deep ~11.3s; 25-seed targeted-mutation fixture/test 22 detected/1 equivalent/2 excluded with rationales no global score; accepted evaluation-only ADR-0013; exact dev-only @stryker-mutator/core@10.2.0 Apache-2.0/Node>=22.0.0, 187 lock entries=161 unique names/166 name@version/28 nested, 240 packages licenses audited, check-catalog/docs/archive-exclusion updates; bounded command-runner pilot eligibility.ts:178:1-353:1 159 mutants/83 killed/76 survived/0 timeout/0 error/~21s wall raw report removed; no automatic adoption/mandatory gate/script/CI/runtime inclusion; 14 files; reviewer REJECT 3 closure-count/check-catalog-boundaries/survivor-provenance findings fixed/approved). Closure bookkeeping updated docs/README.md, docs/milestones/README.md, docs/milestones/V2.29.0.md Delivered and closed, docs/roadmap.md and this reconciliation; TASK-223–232 Done/AC checked; run metrics recorded. Final local gates on merged main: full lib 723/723, tsc exit 0 empty output, boundaries 162 modules/524 deps/0, docs-assurance 7 docs/2 SVG/7 Mermaid/3 advisory ext/0 errors, transparency 6, catalog 15 checks/4 profiles/7 intentional differences/0, evidence 6/0/0, validate-skills 18, eval 137 (135/2), evals tests 575/575, bootstrap 90/90, sensor parity 2/2, consumer smoke 17 checks ok, spec-check/preflight ready/plan empty, diff check clean; normal pre-commit hook passed. No bulk rewrite/full CLI migration/schema/storage/authority/CLI behavior change/new runtime dependency beyond ADR-0011/mandatory mutation gate/new package scripts/CI/bundler/D7-D11 publication/global mutation/paid draw/tag; activation commit 14c1cf4 pushed/CI run 50547347640 green; V2.29 implementation/closure commits unpushed awaiting explicit authorization; single macOS arm64 host/external consumer/#102/#119/live CI/Linux/Windows/SLSA-legal/sandbox/power-loss/visual-render/cross-platform unverified; bounded properties/mutation pilot not proof/coverage/security/performance claim. V2.29.0 closed; remaining #119 EV3, #120/#121/#123 follow-ups, #114 D7/D9/D10/D11, #110/#111/#71/#70 and gated remainders stay queued/conditional; next horizon awaits human policy commit.

## V2.30.0 — Codebase rehabilitation and engineering quality (2026-12-20)

Human policy activation after V2.29.0 closure/push/CI and engineering-quality planning discussion: `V2.30.0` is active for `SPEC-0207` (TASK-233; #91/#110: test integrity and typed test discovery — wire `scripts/check-staleness.test.mjs` and `skills/rust-luminary/scripts/scan.test.mjs` into package selftest/pre-commit/CI/catalog, add recursive `src/**/*.test.ts` discovery with shell-safe quoting/validation, add first typed `src/kernel/contracts/markdown.test.ts` + model-free `scripts/lib/test-integrity.test.mjs` proving discovery and a failing typed test exits nonzero with temp-fixture cleanup, update migration rule guardrail/doc and check-catalog parity/docs; 13 files), `SPEC-0208` (TASK-234; #121 follow-up; depends SPEC-0207: decompose `src/capabilities/evidence/context.ts` into eight pure strict-TS modules under `src/capabilities/evidence/context/` behind a compatibility barrel preserving all exports/behavior/determinism/budgets/rendering/exit mapping, typed decomposition/purity tests + updated existing purity assertions, explicit `evaluateReceipt()` versus review-gate eligibility equivalence/ownership record, D3/D8/registry/inventory sync and evidence; 17 files; `store.ts` remains a later slice), `SPEC-0209` (TASK-236; #122; depends SPEC-0208: migrate the read-only evidence CLI family (`run`/`audit` forwarding plus `status|list|show|explain|pending|context` and evidence noun) to typed Commander definitions/pure handlers under `src/cli/**` with thin launcher, preserve frozen `cli-contract-v1` bytes/behavior exactly including help/errors/golden/parity/prototype/no-child/argv forwarding, independent Commander-versus-native model-free tests + negative control, explicit capability-pilot transitional-wrapping retirement criteria without retiring it, release-archive required-file/rationale and CLI/architecture/registry/guide/evidence sync; 12 files), `SPEC-0210` (TASK-235; #91/#110: read-only isolated evaluation of Biome, Oxlint, ESLint with TypeScript support and owned `tsc`/review baseline against a frozen fixture/pre-declared criteria, exact verified candidate metadata, detection/false-positive/timing/provenance matrix, decision recommendation/draft ADR direction with no adoption, model-free repo-unchanged validation test; 5 files), and `SPEC-0211` (TASK-237; #71/#102; depends SPEC-0209: deterministic model-free `scripts/lib/preview-release-readiness.test.mjs` checking release preconditions, building/verifying/extracting the deterministic archive, dogfooding an extracted-artifact consumer journey (version/help, capability read-only, init/doctor/activation plan, migrated evidence queries, standalone skill lint) under isolated HOME/project/temp with negative control and cleanup, exact evidence/timings/limits, human-gated `docs/guides/preview-release.md` runbook/checklist linked from release guide; 5 files; no tag/push/publication/version bump/CHANGELOG edit). Tasks TASK-233–237 created; all five specs ready with prompts stamped and implementation contracts validated; Waves: Wave1 SPEC-0207 + SPEC-0210 parallel (disjoint declared files), Wave2 SPEC-0208, Wave3 SPEC-0209, Wave4 SPEC-0211. No new dependency/adoption/bulk rewrite/schema-storage-authority-CLI-contract change/new policy or agents/tag/release publication/version bump/paid draw; #119 EV3, `store.ts` decomposition, remaining CLI families, #123/#114/#110/#111/#71/#70 and gated remainders stay queued/conditional. Activation commit pending implementation and explicit push authorization.

Delivered and closed (2026-12-20): V2.30.0 delivered 55 declared file scopes across SPEC-0207–SPEC-0211 in five bounded specs, with scope amendments 1b9254e (SPEC-0208 additive typed-discovery guardrails; 17→19 files) and c9741aa (SPEC-0211 evidence-query archive closure; 5→6 files) and post-merge baseline fix 1d4f2aa (SPEC-0210): SPEC-0207/TASK-233 commit ba52880/merge 304a04d (13 files; wired scripts/check-staleness.test.mjs 7/7 and skills/rust-luminary/scripts/scan.test.mjs 4/4 into package selftest/pre-commit/CI/catalog; recursive src/**/*.test.ts discovery with shell-safe quoting/validation and additive guardrails; src/kernel/contracts/markdown.test.ts 6 tests + test-integrity.test.mjs 4 tests proving discovery/failing typed test exit nonzero; catalog 15→18 checks; reviewer REJECT fixed importer count 19 static/20 dynamic, spliced check-catalog sentence and 96 wired vs 98 tracked .test.mjs with 2 fixtures), SPEC-0210/TASK-235 commit 4497b68/fix 1d4f2aa (5 files; read-only isolated evaluation of Biome 2.6.11/Oxlint 1.98.0 fast + type-aware oxlint-tsgolint 7.1.2000/ESLint 10.17.0 + typescript-eslint 8.76.0/tsc baseline; frozen pre-declared HC-1..6/DC-1..9, seeded cases, 12 repo input digests, 38-file baseline corpus; only oxlint-typeaware passes all criteria 5/5 seeded/84 genuine narrowing findings; recommendation only, no adoption/config/dependency/CI/source change; reviewer REJECT fixed line citation/fixture byte count/broken link; post-merge fix scoped baseline records to evaluation snapshot), SPEC-0208/TASK-234 commits 1b9254e/9806fb6 (19 files; context.ts 3,528 lines decomposed into 8 pure strict-TS modules behind 62-line barrel preserving 23 runtime + 15 type exports/behavior/determinism/rendering/budgets/exit mapping; typed decomposition tests 5/5 + differential 13/13 + updated purity assertions; evaluateReceipt vs review-gate eligibility analyzed and not consolidated; D3/D8/registry/migration inventory synced to 170 modules/553 deps; reviewer low doc-count notes fixed; no behavior/schema/CLI/dependency change), SPEC-0209/TASK-236 commit 0fc4e1d (12 files; full evidence family run/audit/status/list/show/explain/pending/context + noun help/errors migrated to typed Commander registry/handlers under src/cli with thin bin routing; frozen cli-contract-v1 byte-identical SHA-256 1d48e35c… 43 help/88 errors/12 golden/37 parity and cli-contract/cli-pilot/cli tests unmodified; cli-evidence.test.mjs 5/5 native-control/trapped-exit/negative drift/confinement/read-only/archive required files; capability-pilot retirement criteria documented without retiring or changing pilot behavior; 172 modules/556 deps; archive observation 684,426 bytes SHA a06d8b66…; reviewer REJECT fixed stale archive measurement/doc counts/tsc quote), SPEC-0211/TASK-237 commits c9741aa/1dc7fc7 (6 files; minimal evidence-query archive closure scripts/evidence-context.mjs + evidence-context.mjs + evidence-store-io.mjs, runtime scripts 19→20/libraries 37→39 with format/manifest/checksum/rebuild semantics unchanged; preview-release-readiness.test.mjs 4/4 preconditions/build/verify/extract/dogfood extracted artifact in isolated HOME/project/temp with failing npm/npx stubs incl. all six evidence queries and skill lint/negative tamper+missing-runtime controls/cleanup-on-failure; archive 694,052 bytes SHA 3028e18867ba3494c86f6df508c3da10904b62a615bf193c6d9754b98f404882, 268 manifest entries/269 tar/extracted, source 2,605,899 bytes; exact evidence/timings/limits and human-gated preview-release runbook linked from release guide; reviewer REJECT fixed help byte count/path-specific digest/temp leak/dist guidance/pre-existing v1.0.0 tag note; no tag/push/draft/publication/version/CHANGELOG change). Reviewer rounds all resolved; tasks TASK-233–237 Done/AC checked; metrics/run sidecars recorded. Final gates on merged main (all exit 0): npm run selftest with full lib 742/742, eval-lab 575/575, bootstrap 90/90, staleness 7/7, rust-luminary 4/4, typed src/**/*.test.ts 11/11, sensor parity 2/2; eval check 137 (135 runnable/2 manual/135 staged); npx tsc --noEmit empty; boundaries 172 modules/556 dependencies/0 violations; docs-assurance 7 docs/2 SVG/7 Mermaid/3 advisory/0 errors; catalog 18 checks/4 profiles/7 intentional differences; capability transparency 6; check-evidence 6/0/0; validate-skills 18 clear; consumer smoke 17 checks ok; pdlc groom 96 consistent/preflight ready/plan empty; spec-check contract holds for all five; git diff --check clean; normal pre-commit hook passed. Limits: single macOS arm64 host (macOS 27.2.1/Apple M4 Max/Node v24.22.3/npm 11.19.1); no Linux/Windows local run, live CI on later local commits, live tag/draft/publication, external consumer/#102 outcome, paid/model draw, signing/PKI/SBOM or cross-platform byte-identity claim; static-analysis recommendation is not adoption; differential/timing evidence bounded/descriptive. Activation commit d5a10f6 pushed origin/main with CI run 50614538454 success; 14 implementation/closure commits local/unpushed awaiting explicit push authorization. V2.30.0 closed; remaining #119 EV3, store.ts decomposition, remaining CLI families, #123/#114/#110/#111/#71/#70 and gated remainders stay queued/conditional; next horizon awaits human policy commit.

## V2.31.0 — Quality enforcement and preview publication preparation (2026-12-20)

Human policy activation after V2.30.0 closure/push/CI and the locked planning answers: `V2.31.0` is active for `SPEC-0212` (TASK-238; #91/#110: accepted ADR-0014 exact dev-only `oxlint@1.98.0` + `oxlint-tsgolint@7.1.2000`, lint-only `.oxlintrc.json` rules for explicit any/non-null/unsafe assertions/forbidden-or-unjustified TS directives, reassessed current-tree finding triage and explicit exception/remediation baseline, fail-closed no-write baseline runner/test, package `lint:code` + mandatory Linux CI/catalog parity, preserved SPEC-0210 fixture with live approved-adoption assertion, migration/catalog/CONTRIBUTING/evidence docs; 18 files; no formatter/auto-fix/rewrite/runtime/archive change), `SPEC-0213` (TASK-239; #110; depends SPEC-0212: split Linux CI into parallel pinned `ubuntu-24.04`/Node 24 static/tests/release jobs preserving every mandatory command once behind one fail-closed aggregate `validate` status with explicit always/needs results; multi-job catalog parsing/tests + model-free negative CI-platform fixtures; no macOS runner (human declined it), Windows unsupported, no path filter/write/secrets/continue-on-error/admin claim; 9 files), `SPEC-0214` (TASK-240; #111; depends SPEC-0213: offline fail-closed dependency/lockfile baseline checker over package.json/package-lock.json runtime allowlist closure/exact pins/registry integrity/licenses/install-script allowlist/dev posture, package `security:deps` + Linux static CI + catalog parity, positive/negative temp-fixture tests, bounded observed advisory/source-analysis snapshot with time/host/limits or explicit unavailable, SECURITY/threat-model/CONTRIBUTING/catalog/CI evidence; no scanner/SBOM/PKI/dependency/admin change or clean-bill claim; 16 files), `SPEC-0215` (TASK-241; #71/#102; depends SPEC-0214: prepare `1.1.0-preview.1` package/lock root version, matching non-empty CHANGELOG section, updated README/CONTRIBUTING/CLI/release/preview-runbook docs and release/consumer/readiness test expectations, fresh deterministic archive/readiness/extracted-consumer dogfood evidence from final candidate tree, human-gated `v1.1.0-preview.1` runbook leaving pre-existing `v1.0.0` untouched; 13 files; no tag/draft/push/publication/workflow trigger/archive-contract/dependency change or live claim), and `SPEC-0216` (TASK-242; #112; depends SPEC-0215: docs-only reconciliation of `quality-attributes-and-readiness.md` from stale V2.28/`1430e91` snapshot to measured V2.31 candidate facts with fresh evidence page, corrected stale claims and explicit partial/unknown/unsupported limits; 3 files; no self-certification/production-readiness declaration/code/CI/dependency/policy/release/admin change). Tasks TASK-238–242 created; all five specs ready with prompts stamped and implementation contracts validated; sequential waves SPEC-0212→0213→0214→0215→0216 for shared package/CI/catalog/readiness ordering. Parked SPEC-0036 had an unused `CHANGELOG.md` file-scope entry removed to resolve the cross-spec overlap with the release-prep spec. Human confirmed the external #102 consumer is another repository (`sas-to-dbx-accelerator`); V2.31.0 remains planning-only for external migration/outcomes with no paid draw or external consumer claim. No formatter/auto-fix/repo-wide rewrite, runtime dependency/archive-contract change, macOS/Windows runner, admin/security-setting mutation, scanner/SBOM/PKI adoption, tag/publication, production-readiness claim or paid draw. Activation commit pending implementation and explicit push authorization.

Delivered and closed (2026-12-21): V2.31.0 delivered SPEC-0212–SPEC-0216 plus the human-approved bounded review repair (SPEC-0218) and final evidence refresh (SPEC-0219), with paused design records SPEC-0217/SPEC-0220. The verified final state is recorded in `docs/milestones/V2.31.0.md`: SPEC-0212 (`76346e8`, scope amendment `1ad538d`), SPEC-0213 (`dfa99c3`), SPEC-0214 (`92caaec`/`8ac1273`), SPEC-0215 (`678fbc8`), SPEC-0218 (`2c87659`, scope amendments `f6e1fbb`/`4125357`; one-time independently human-reviewed bootstrap exception recorded without enforced-allow claim), SPEC-0216 (`9bf6e8b` + refreshed `125f6f6`, independent enforced review allow), SPEC-0219 (candidate C `e261935`, evidence E `aea1ba4`, independent enforced review allow). Final merged-main gates: selftest 1,457 pass, boundaries 175 modules/567 deps/0, docs-assurance 7/2/7/0, catalog 20/4/8, evidence 6/0/0, consumer smoke 17 ok, `pdlc preflight`/`groom` approved, spec-check holds; final untagged preview archive 703,565 bytes SHA-256 `819b6ef01981b8c9b883d1f1c6b9178f72c02f853fbb83d39fd87f789216096e` with 269 manifest/270 tar entries and identical E rebuild; prior measurements preserved historically. No tag creation/movement/push, GitHub Release draft/upload/publication, live CI on latest local commits, admin protection verification, external consumer migration outcome, paid/model draw, scanner-clean/SBOM/PKI/signing or production-readiness claim. Local commits remain unpushed pending explicit human authorization; next horizon awaits a human policy commit. Remaining #119 EV3, `store.ts` decomposition, remaining CLI families, #123/#114/#110/#111/#71/#70 and gated remainders stay queued/conditional.

## V2.32.0 — Portable evidence bundles and developer-facing assurance publishing (2026-12-21)

Human policy activation after V2.31.0 closure/push/CI and the planning review: `V2.32.0` is active for `SPEC-0223` (TASK-249; #119 EV3 core slice) with capabilities `pipeline`, `evidence` and `evals`: versioned `1.0.0` directory bundle manifest (`contracts/evidence/bundle.schema.json` + schema/runtime parity fixtures), explicit allowlisted `peritia evidence export --run <id> --output <path>` and read-only `peritia evidence inspect-bundle <path>` reusing the existing store/read-only queries/portable contracts under accepted ADR-0015 additive `cli-contract-v2` (v1 fixture bytes preserved as history, existing verbs unchanged, mixed `forward-read-only`/`forward-explicit-write` classification), ADR-0010 staging/atomic/no-clobber/partial-failure export write safety, threat-model leak/redaction and assessment-vs-enforced/unknown/incomplete preservation, exact flags/exits/deterministic JSON (`peritia/evidence-bundle-result/1`)/current-facts semantics, negative/tamper/omission/version/path/lineage/current-fact matrix and docs/architecture/analysis/evidence updates; no trust uplift, silent rehash, new storage/daemon/network/import authority/merge authority, runtime dependency, CI workflow, namespace migration, paid/model draw or historical rewrite. `TASK-250` (deterministic assurance projection and CI publishing exemplar/dogfood) and `TASK-251` (external consumer plus Radar V35 review-ready projection) are To Do follow-up slices; `#119` EV3 remains open until they land. Independent spec review initially REJECTed and then APPROVEd after `ca83e08`; `SPEC-0223` remains to be implemented under the active horizon. Retain canonical vocabulary/manifests; only the `docs/pipeline.md` policy block activates the horizon.

Delivered slice (2026-12-22): `SPEC-0224`/TASK-250 merged on main at `187db4c` (implementation `175420e`, review-fix commits `bf60e96`/`187db4c`; branch fast-forward with main containing prompt `ead679c`; independent reviewer REJECT 7 findings -> `bf60e96` -> REJECT 2 findings -> `187db4c` -> APPROVE; `pdlc verify` passed lint/selftest). Delivered pure strict-TS `src/capabilities/evidence/assurance-projection.ts`, read-only composition `scripts/lib/evidence-assurance.mjs` and thin runtime `scripts/evidence-assurance.mjs` over existing `#118` pending/context query results (`peritia/evidence-assurance-projection/1`, contract 1.0.0; all visible obligation/required-predicate states, merged deduplicated sorted findings, exact exit semantics including present-empty-store `missing_obligations` exit 1, projection-owned `--max-bytes`/required-unknown preservation for JSON/Markdown, sanitized untrusted text, no score/green/approval, no new CLI verb/option/frozen contract), documented bounded GitHub Actions publishing exemplar `docs/guides/examples/evidence-publishing.yml` (pinned SHA actions, read-only permissions, pinned dependency setup, fresh independent required checks + real `review packet`/`review gate --enforce` actual exits, job-local store publish/export/separate-workspace inspect, guarded projection exits under Actions bash `-e` where exit 1 is retained findings data and only exit 2 fails, absolute current path, `if: always()` failure-observation/summary/upload/status steps with persisted outcomes, sanitized summary/projection vs leak-guarded exact-byte bundle, explicit retention and check-vs-publish/export/inspect/upload separation, no actual workflow change), 12-test model-free dogfood/negative suite `scripts/lib/evidence-assurance.test.mjs`, archive runtime closure/mechanical baseline updates, docs/contract/threat-model/architecture/diagrams/analysis closure and `docs/evals/evidence-assurance.md` (#116-style single-host measurements: projection JSON 7744 B/Markdown 4305 B default, 2.30 ms median 7-sample in-process latency, truncation/sanitization/failure-separation observations and honest no-live-CI/no-external/no-paid limits). Final gates on merged main: evidence-assurance 12/12, release-archive 16/16, typed freezes 27/27, tsc, lint:code (85 baseline/0 new/0 stale), boundaries 182/587/0, security:deps, docs-assurance 7/2/7/0, catalog 20/4/8, evidence 6/0/0, validate-skills 18, selftest exit 0, spec-check holds. TASK-250 closed/Done/AC checked; run metrics recorded. `TASK-251` (external consumer bundle round-trip + Radar V35 review-ready cross-repo fixture/invalidation/smoke matrix) remains the final V2.32.0 follow-up; `#119` EV3 stays open; no trust uplift/silent rehash/new store/CLI contract/actual workflow/runtime dependency/paid draw/external consumer or live CI/retention claim.

Delivered slice (2026-12-22): `SPEC-0225`/TASK-251 merged on main at `d5b03ba` (implementation `2f50d6c`, review-fix commit `d5b03ba`; branch fast-forward over prompt `8685e3f`; independent reviewer REJECT 3 findings — absent-current recorded inputs/producers missing, over-broad `required_unknown` refs, stale size figures — -> `d5b03ba` -> APPROVE; `pdlc verify` passed review-independent lint/selftest). Delivered pure strict-TS `src/capabilities/evidence/review-ready.ts` (`peritia/evidence-review-ready/1`, contract 1.0.0; effect-free deterministic JSON/Markdown, exact outcome/disposition mapping/priority, closed invalidation vocabulary, required-vs-informational manifest unknown predicate, bundle-wide `embedded_receipt_claim_mismatch`, dependency digests/coverage/conservative-rerun facts, declared provenance/trust basis/artifact refs/unknowns/omissions/lineage, sanitized untrusted text, no score/green/approval), additive `inspectBundleFactsDetailed` helper in `src/capabilities/evidence/bundle.ts` preserving existing `inspectBundleFacts`/`peritia/evidence-bundle-result/1` output (absent-current recorded inputs/producers populated; existing bundle tests extended), read-only `reviewReadyEvidenceBundle` in `src/adapters/evidence/bundle-io.ts`, read-only `scripts/lib/evidence-review-ready.mjs` + thin `scripts/evidence-review-ready.mjs` with exact `--bundle/--current/--json/--help` and exit 0/1/2 mapping (exit-2 unreadable bundle path/malformed current with no projection vs exit-1 missing/malformed manifest/invalid artifacts in an existing bundle; no new `peritia` CLI verb/contract/frozen fixture), reproducible Python 3 stdlib external-side template `docs/guides/examples/evidence-external-consumer.py` exercised in a fresh throwaway `git archive` copy of `twlabs/sas-to-dbx-accelerator` snapshot `3c3e68df794700385c68cf2f031aa033e9da47b9` via a temp-only `Justfile` `peritia-review` recipe (public bundle-manifest/CLI JSON only; no `.peritia/evidence` store; tracked `.peritia/profile.json` unmodified/never read; outcomes clean `not-approved`, stale `incomplete`, tampered `deny`; temp-copy provenance/versions/checkout-unchanged recorded), frozen synthetic golden cross-repo fixture `contracts/evidence/fixtures/review-ready-cross-repo.json` (23,967 bytes; golden projection 13,189 chars/13,197 UTF-8 bytes JSON, 9,032 chars/9,042 UTF-8 bytes Markdown), 11-test model-free matrix `scripts/lib/evidence-review-ready.test.mjs`, archive allowlist/baseline/contract/CLI/guide/threat-model/architecture/diagrams/analysis closure and `docs/evals/evidence-review-ready.md` (#116-style single-host measurements: healthy bundle 4 files/10,368 bytes, inspect CLI JSON 6,331 B, review-ready JSON 12,761 chars/12,769 UTF-8 bytes, Markdown 8,715/8,725 bytes, context JSON 3,736 B, export 77.857 ms median, inspect 0.641 ms, review-ready 1.256 ms, context 1.636 ms; honest no-live-Ordito/#105, no-committed-external-change, no-live-CI, no-paid limits). Final gates on merged main: evidence-review-ready 11/11, evidence-bundle 16/16, release-archive 16/16, typed/migration 27/27, tsc, lint:code (85 baseline/0 new/0 stale), boundaries 185/594/0, security:deps, docs-assurance 7/2/7/0, catalog 20/4/8, evidence 6/0/0, validate-skills 18, selftest exit 0, spec-check holds. TASK-251 closed/Done/AC checked; run metrics recorded; `#119` EV3 implementation slices `SPEC-0223`/`SPEC-0224`/`SPEC-0225` are delivered on main and closure bookkeeping updated `docs/README.md`, milestones, roadmap and this reconciliation. Live Ordito/`#105` native integration, a committed external-repo consumer change, live CI/retention and paid/model draws remain unverified/not run; no trust uplift, silent rehash, new storage/CLI contract/actual workflow/runtime dependency or namespace migration was introduced.

Horizon closed (2026-12-22): human-authorized policy closure set `status: closed` on `docs/milestones/V2.32.0.md` and updated the `docs/pipeline.md` Release horizons wording while keeping the active slot on the closed `V2.32.0` manifest, so no scope is executable until a successor horizon is activated by a separate human policy commit. Catalog/map/roadmap/README/reconciliation records were updated to closed; merged-main push `f33985a` CI `skills` run `51166396175` succeeded before closure; live Ordito/`#105` native integration, committed external-repo consumer change, live CI/retention and paid/model draws remain unverified/not run. V2.32.0 is closed; next horizon awaits a human policy commit.

## V2.33.0 — Contract, schema and semantic alignment (activation 2026-12-23)

Human policy activation after V2.32.0 closure and the reviewed #106/#121/APSD #32 planning rounds: `V2.33.0` is active for Phase 1 read-only slices `SPEC-0226` (TASK-252; refreshed native contract/schema/TypeScript inventory, tiered schema/strict-type matrix with explicit deferrals, source/revision-linked semantic delta register and glossary candidates preserving accepted terms, Peritia-only APSD #32 handoff) and `SPEC-0227` (TASK-203; ADR-0007 strict-TypeScript evolution proposal/migration inventory, DDD ownership/interface/authority-effect/quality reconciliation and activation-gate evidence; also delivers TASK-204), with capabilities `pipeline`, `evidence`, `evals`. TASK-202 was verified delivered by SPEC-0198/SPEC-0199 and closed Done. Follow-up Review/Implementation schema/strict-type slices, pure #121 semantic projection/conservative affected-input closure and separate StyleSeed comparison/missing regressions require separate grooming and applicable human gates; PR #133/APSD PR #55 are non-normative planning guidance only, APSD owns PR #55 and issue #32 fixture work, and Peritia makes no APSD repository change, interchange schema/fields, conformance claim, trust uplift, new runtime dependency/store/graph/CLI or paid draw. No code/schema/dependency/authority change is made by this activation; only the `docs/pipeline.md` policy block activates V2.33.0.

Delivered slice (2026-12-23): `SPEC-0226`/TASK-252 merged on main at `852ad36` (implementation `96d42a9`, review-fix `852ad36`; branch fast-forward over prompt `bdccb06`; independent reviewer REJECTed 9 factual/count findings -> `852ad36` -> APPROVE with all findings resolved; `pdlc verify` passed review-independent lint/selftest). Delivered exactly three docs/evidence files: `docs/analysis/architecture/contract-semantic-refresh.md` (pinned at `bdccb06`; refreshed native contract/schema/TypeScript inventory covering V2.22 A1–A13 + V2.22–V2.32 additions and adjacent/out-of-scope families; tiered unadopted schema/strict-type target matrix with every family assigned and explicit deferrals; source/revision-linked semantic delta register with nine classifications, #121 role mappings, explicit Evidence eligibility vs receipt eligibility distinction, fact wording rejected/unresolved under Observation, glossary preserved; Peritia-only APSD #32 handoff with fixture-state coverage, regeneration references, result/trust differences, lossy/unsupported risks and sanitization limits; no APSD repository change, cross-project manifest, interchange schema/fields or conformance claim), `docs/evals/contract-semantic-refresh.md` (exact commands/results/counts/host/tool versions/limits) and spec Results/status. Final gates on merged main: docs-assurance 7/2/7/0, check-evidence 6/0/0, spec-contract 6 criteria/24 obligations no findings, spec-check holds, selftest exit 0 (137 eval cases/135 runnable/2 manual; 575 eval-lab, 811 lib, 90 bootstrap, 7 staleness, 4 rust, 11 typed; sensor parity 2/2), git diff clean. TASK-252 Done/AC checked; run metrics recorded. `SPEC-0227`/TASK-203 remains the final V2.33.0 Phase 1 ready slice; follow-up Review/Implementation schema/strict-type, pure #121 semantic projection/closure and StyleSeed slices remain separate grooming/human gates; APSD owns PR #55 and #32 work. No code/schema/dependency/policy/authority/frozen-artifact/glossary/ADR change or paid/model draw.

Delivered slice (2026-12-23): `SPEC-0227`/TASK-203 (also delivering TASK-204) merged on main at `ae77550` (implementation `9ca0c00`, citation-fix `ae77550`; branch fast-forward over prompt `2fa9098`; independent reviewer APPROVE after three minor citation/scope/line-count corrections; `pdlc verify` passed review-independent lint/selftest). Delivered exactly four docs/evidence files: `docs/analysis/architecture/typescript-target-proposal.md` (pinned-revision TS/legacy `.mjs`/test/entry-point/consumer/wrapper inventory, dependency/cycle/boundary facts, target scope/exceptions, wrapper retirement, rollout/rollback, CI tsc/#91 coordination, #108 no-adopt dependence; ADR-0007 proposal pending human gate), `docs/analysis/architecture/ddd-ownership-interfaces-reconciliation.md` (actual-vs-proposed owners/public interfaces/pre-postconditions/authority-effect boundaries/quality-attribute scenarios/readiness gaps and dependency views with citations; glossary/architecture/diagrams unchanged), `docs/evals/architecture-governance-refresh.md` (exact read-only commands/results/counts/versions/limits and SPEC-0198/SPEC-0199 activation-gate verification for TASK-202: 10 pure modules/97-export barrel, 6 typed adapters, characterization/parity/purity/boundary evidence; residual limits recorded) and spec Results/status. Final gates on merged main: docs-assurance 7/2/7/0, check-evidence 6/0/0, spec-contract 6 criteria/19 obligations no findings, spec-check holds, selftest exit 0 (137 cases/135 runnable/2 manual; 575 eval-lab, 811 lib, 90 bootstrap, 7 staleness, 4 rust, 11 typed; parity 2/2), typecheck clean, boundaries 185/594/0, catalog 20/4/8, lint 85/54 baseline 0 new/stale, security:deps clean. TASK-203/TASK-204/TASK-202 Done; run metrics recorded. Phase 1 read-only slices of V2.33.0 are both delivered; no ready specs remain queued while ADR-0007 evolution adoption, schema/type policy, check-harness retain/defer, later migration and separately groomed schema/strict-type, #121 semantic projection/closure and StyleSeed slices remain pending human gates; APSD owns PR #55 and #32 work. No code/schema/dependency/policy/authority/ADR-status/glossary/diagram/historical change or paid/model draw.

Groomed slice (2026-12-23): `SPEC-0228`/TASK-253 is the first bounded strict-TypeScript migration pilot after ADR-0016 — extract pure `scripts/lib/spec-contract.mjs` into strict Node 24 erasable `src/capabilities/spec/contract.ts` behind the unchanged 11-export compatibility wrapper, with captured pre-extraction full-output/digest oracles, edge/error/drift/purity tests, measured pre/post typecheck/import/focused-test cost baseline and same-change D3/D8 architecture/diagram sync; no schema/behavior/CLI/dependency/authority/policy/history change. Spec ready with spec-contract 5 AC/9 obligations, no findings; independent spec review APPROVE after scope/gate/oracle/cost fixes; pdlc groom consistent. No implementation started; ADR-0016/0017 accepted and pushed at `162cddf` (CI run `51377885963` success); PR #133 merged as non-normative guidance at `526e3cc`; #106/#121 baseline comments posted.

Delivered slice (2026-12-23): `SPEC-0228`/TASK-253 merged on main at `e233091` (implementation `87932e8`, parity-fix `e233091`; branch fast-forward over prompt `006cb95`; independent reviewer REJECTed malformed-input behavior/error changes -> `e233091` -> APPROVE with zero differences across 36 embedded + 49 additional differential malformed/edge inputs; `pdlc verify` passed review-independent lint/selftest). Delivered exactly seven declared files: pure strict Node 24 native erasable TS `src/capabilities/spec/contract.ts` (777 lines, 11 exports; only node:crypto, typed evidence `canonical` and kernel markdown parser; effect-free/no cycles/no escape hatches), thin 21-line compatibility wrapper `scripts/lib/spec-contract.mjs` preserving exports/identities/behavior/outputs/digests/native malformed-input TypeErrors/evaluation order, independent 11-test `scripts/lib/spec-contract-typed.test.mjs` with pre-extraction full-output/digest oracles for 11 frozen cases + edge/error inputs + 36 captured malformed differential cases + drift negative control + purity/CLI/consumer/frozen-hash checks, `docs/evals/spec-contract-migration-pilot.md` with pinned baseline/hashes/commands/results, old/new parity matrix, single-host n=5 raw pre/post typecheck/import/focused-test cost samples and honest limits (no speedup claim), and D3/D8 `docs/architecture.md`/`docs/diagrams/README.md` sync (186 modules/595 deps, 0 violations/cycles). Final gates: focused spec-contract 14/14 + typed 11/11 + implementation-contract 7/7 + decision-frontier 5/5 + release-archive 16/16 + cli 33/33; full lib 822/822; selftest exit 0 (575 eval-lab + 822 lib + 90 bootstrap + 7 staleness + 4 rust + 11 typed; parity 2/2); typecheck clean; lint:code 85 baseline/55 files, 0 new/stale; boundaries 186/595/0; release:check exit 0; docs-assurance 7/2/7/0, catalog 20/4/8, check-evidence 6/0/0, validate-skills 18; spec-check holds; git diff clean. TASK-253 Done/AC checked; run metrics recorded. Wrapper remains in place; wrapper retirement/further migration and separately groomed Review/Implementation schema/strict-type, #121 semantic projection/closure and StyleSeed slices remain human-gated; APSD owns #32/#55 work. No schema/behavior/CLI/dependency/package/CI/policy/authority/history/README/skill change or paid/model draw.

Groomed slice (2026-12-23): `SPEC-0229`/TASK-254 is the F3 Review schema/strict-type slice after ADR-0017: publish versioned JSON Schema 2020-12 for ReviewPacket/ReviewFindings/ReviewVerdict under contracts/review, export matching strict TS artifact types from src/capabilities/evidence/review-gate.ts (type-only, no runtime/export/import/behavior change), add focused parity fixture under excluded scripts/lib/fixtures/review-schema-parity.json plus fail-closed test-only schema reader/parity tests against all 13 frozen review fixtures and structural/semantic boundaries, strict typed contract test, README/evidence; ReviewGateDecision remains runtime-contract-only, #108 no-adopt, E3/frozen fixtures untouched. Spec ready 5 AC/12 obligations, 0 findings; independent spec review APPROVE after timestamp/fixture-location/lint/constraint/assertion fixes; pdlc groom 114 specs consistent. No implementation started; main/CI synced at 50b52c0 (CI run 51414189072 success); #119 closed and hygiene comments posted on #106/#121/#114/#112/#91.

Delivered slice (2026-12-23): `SPEC-0229`/TASK-254 merged on main at `f85421c` (implementation `8b4a0fb`, README minItems completion `6e3d5d3`, evidence hash refresh `f85421c`; branch fast-forward over prompt `7f09781`; independent reviewer APPROVE -> README minor omission fixed -> stale evidence README hash caught/fixed -> final APPROVE no findings; `pdlc verify` passed review-independent lint/selftest). Delivered exactly ten declared files: versioned JSON Schema 2020-12 `contracts/review/review-{packet,findings,verdict}.schema.json` with exact 1.0.0 ids/version, closed objects, required/optional/enum/digest/pattern/minItems rules, structural criterion_refs-or-rule_ref anyOf, timestamp string/null runtime-owned parseability, no duplicated evidence receipt schema; type-only strict TS artifact exports in `src/capabilities/evidence/review-gate.ts` preserving runtime exports/imports/behavior; 50-case differential parity fixture at excluded `scripts/lib/fixtures/review-schema-parity.json` and fail-closed test-only schema reader/parity suite proving all 13 frozen review fixtures x3 (39 artifacts), structural/semantic boundaries, mutation negative, frozen fixture/E3/test hashes, package map/no schema import; `src/capabilities/evidence/review-contracts.test.ts`; contracts README with schema/layer/limits/ReviewGateDecision deferral; evidence `docs/evals/review-schema-parity.md`. Final gates: parity 7/7, typed contract 2/2, focused suites 56/56, full lib 829/829, selftest exit 0 (575 eval-lab + 829 lib + 90 bootstrap + 7 staleness + 4 rust + 13 typed + parity 2/2), typecheck, lint:code 85 baseline/56 files 0 new/stale, boundaries 186/595/0, release:check, docs-assurance 7/2/7/0, catalog 20/4/8, check-evidence 6/0/0, validate-skills 18, spec-check holds. TASK-254 Done/AC checked; run metrics recorded. ReviewGateDecision remains runtime-contract-only; E3/frozen fixtures/runtime/CLI/dependencies/package/lock/policy/authority/history unchanged; no paid/model/network draw.

Groomed slice (2026-12-23): `SPEC-0230`/`TASK-255` is the F4 Implementation schema/strict-type slice after ADR-0017/ADR-0016 — publish versioned JSON Schema 2020-12 `ImplementationContract`/`ImplementationReceipt` under contracts/implementation (closed contract objects; closed receipt root with runtime-matching open nested receipt objects; array bounds, digest normalization and explicit coercion/path/timestamp/evidence boundaries), extract the pure implementation-contract validator into strict TS behind the unchanged 9-export compatibility wrapper with exported artifact types, export type-only receipt artifact types from the existing TS owner, add captured pre-extraction differential parity tests over 17 frozen contract cases and malformed/edge inputs plus an excluded parity fixture/test-only fail-closed reader covering all 17/56 frozen fixtures and structural/semantic/normalization boundaries, typed contract test, README/evidence and D3/D8 architecture/diagram sync; only the sanctioned wrapper-hash entry in `spec-contract-typed.test.mjs` updates among existing locked tests; prompt/stage Markdown stays authoritative, projection envelopes and ReviewGateDecision remain runtime-owned, no behavior/CLI/dependency/schema-tooling/fixture/E3/prompt-rewrite/authority change. Spec ready with 5 AC/27 obligations, 0 findings; independent spec review REJECT then APPROVE after fixing locked-test scope (15 declared files), REASONS_SECTIONS/MODALITIES enum sites, receipt empty-array bounds, subject digest normalization/`String()` coercion limits, path-validation layers, output-only label exclusion, typed-test owner semantics, frozen receipt fixture classification (including `unauthorized-exception`) and milestone exit-evidence follow-up; pdlc groom consistent. No implementation started; main ahead of origin, nothing pushed.

Delivered slice (2026-12-23): `SPEC-0230`/TASK-255 merged on main at `a8a42cf` (implementation `89b4843`, cleanup `a8a42cf`; branch fast-forward over prompt `5b762c3`; governing dispatch base `5b762c3`; independent reviewer APPROVE with four low-severity findings — Results 61-case arithmetic wording, vestigial `mutatedWrapper` self-assertion, vacuous self-hash length assertion, ambiguous oracle wrapper-digest metadata — fixed in `a8a42cf` with evidence test-hash refresh -> final APPROVE no findings; `pdlc verify` passed review-independent lint/selftest). Delivered exactly fifteen declared files: handwritten JSON Schema 2020-12 `contracts/implementation/implementation-{contract,receipt}.schema.json` with exact `https://peritia.dev/contracts/implementation/1.0.0/` ids, root `$ref`s, `schema_version` const, closed contract objects and closed receipt root with runtime-matching open nested receipt objects, exact required/optional fields, MODALITIES/REASONS_SECTIONS/EXCEPTIONS/CRITERION_STATUSES/OBLIGATION_DISPOSITIONS enums only where applied, raw/trimmed digest patterns, `changed_files` `minItems: 1` only, all other arrays empty-allowed, structural path/constraint item discrimination, raw contract path/free-text/origin fields, nullable `spec.id`, raw path/`created_at` runtime-owned boundaries, unconstrained obligation `reason`, open-object `evidence` without duplicated receipt schema, documented `String()` coercion limits, no prompt/stage/projection-envelope/`CanonicalImplementationReceipt`/`ReviewGateDecision` schema; `contracts/implementation/README.md`; strict TS `src/capabilities/evidence/implementation-contract.ts` pure typed owner importing only `node:crypto`/canonical/`projectSpecContract`/kernel markdown, exporting type-only `ImplementationContract` types behind the unchanged thin nine-export compatibility wrapper preserving identities/behavior/findings/throws/digests/render/stamp and CLI, with only the sanctioned `spec-contract-typed.test.mjs` `FROZEN_HASHES` wrapper-digest entry updated (`2bceb1ec…` → `889ed010…`, test hash `d71ffd11…` → `b9b59484…`, historical pilot evidence untouched); type-only `ImplementationReceipt` + nested types in `implementation-receipt.ts` with no runtime/import/behavior change; `implementation-contract-typed.test.mjs` captured pre-extraction oracle over all 17 frozen contract cases (full contracts/findings/digests/render/stamp) + 18 malformed/edge inputs + 5 native throws, wrapper/typed identity/exports/imports/purity/tokens/drift/frozen-hash/no-dependency checks (6 pass); excluded `scripts/lib/fixtures/implementation-schema-parity.json` 61 cases (27 contract, 34 receipt including 2 `String()` coercion limits) + `implementation-schema-parity.test.mjs` fail-closed test-only reader proving 17/17 frozen contract projections schema-valid with matching runtime results/codes, 56 frozen receipts = 8 schema-valid/runtime-valid + 44 schema-valid/runtime-invalid + 4 both-invalid (incl. `unauthorized-exception`, non-object and missing root fields; boundaries 12 structural, 42 semantic, 2 path: `path-escape`/`directory-or-glob-scope`), empty-array positives, digest normalization edges, targeted contract/receipt negatives, semantic boundaries exact codes, mutation non-vacuity, reader fail-closed, schema ids/enums/required constants, frozen fixture/E3/review-fixture/locked-test hashes unchanged apart from sanctioned edit, package dependency map unchanged/no validator import and prompt/stage untouched (8 pass); typed `implementation-contracts.test.ts` `satisfies` projection/render/receipt validation + exact key-set/enum assertions (2 pass); `docs/evals/implementation-schema-parity.md` exact pinned inputs/versions/commands/results/hashes/parity matrix/release effect/limits; `docs/architecture.md`/`docs/diagrams/README.md` D3/D8 sync measured at 187 modules/596 dependencies/0 violations, existing debt edge preserved and proposals remaining proposed. Final gates: parity 8/8, differential 6/6, typed contract 2/2, focused suites 94 pass (contract 7, receipt 9, assurance-domain-typed 7, spec-contract-typed 11, cli 33, vertical journey 4, release archive 16, review parity 7), typed `src/**/*.test.ts` 15/15, full lib 843/843, selftest exit 0 (575 eval-lab + 843 lib + 90 bootstrap + 7 staleness + 4 rust + 15 typed + sensor 2/2), typecheck exit 0, lint:code 85 baseline/58 files 0 new/stale, boundaries 187/596/0, release:check 17 checks, docs-assurance 7/2/7/3 0/0, catalog 20/4/8, check-evidence 6/0/0, validate-skills 18, spec-check `--base 5b762c3` holds, git diff clean. TASK-255 Done/AC checked; run metrics recorded. ReviewGateDecision remains runtime-contract-only; frozen contract/receipt/review fixtures, E3, prompt artifacts, runtime/CLI/validator behavior, package/lock/CI/policy/authority unchanged; no paid/model/network draw. Remaining schema/strict-type, #121 semantic projection/closure and StyleSeed slices require separate grooming/human gates; APSD owns #32/#55 work.

Groomed slice (2026-12-23): `SPEC-0231`/`TASK-256` is the pure read-only `#121` semantic projection and conservative affected-input closure slice under ADR-0008/0009 — add `src/capabilities/evidence/semantic-projection.ts` over existing `DetailedBundleFacts` (`peritia/evidence-semantic-projection/1`, contract 1.0.0) with exact Contract constants/closed vocabularies/42 reason codes/stable IDs, seven role-source entries (six #121 distinctions plus explicit AcceptanceCriterion mapping; unresolved/decomposed working labels not promoted; glossary/fact unchanged; no fact alias), canonical entity mappings, explicit unknown/not-applicable/failed/missing/stale/conflict/error/ineligible/unresolved states with no aggregate score, decomposed receipt eligibility (bundle-level applicability, invalid receipts excluded from valid predicate results, gate not_projected/evidence eligibility not_supplied/authorization none), semantic-support disclosure-only non-promotion, conservative affected-input closure over fixed subject/policy/spec/tool, observed input refs and caller declarations (binding/kind/digest/duplicate/invalid rules, scope/status precedence incl required-unknown reclassification and default/informational omissions non-blocking, preserved/not_preserved/unknown not Evidence eligibility, independently stricter conservative_rerun_required), conflict scopes/unrecoverable collapse limits, local bounded sanitizer/fixed key order stable JSON; add excluded portable fixture, model-free and typed tests for healthy/unknown-partial scope/stale/unrelated/untrusted/lineage/invalidated-relabel-tamper/outcome states/semantic-only/mixed/none/unknown support/conflicts/empty-malformed facts/determinism/no-mutation/new #123 regressions, docs/evidence and D3/D5/D8 measured sync, updating only the sanctioned contracts/evidence README hash entry in `scripts/lib/evidence-contract-typed.test.mjs` (ten declared files); no CLI/verb/wrapper/schema family/store/graph/runtime dependency/behavior/authority/APSD/paid draw. Spec ready 5 AC/40 obligations, 0 findings; independent spec review APPROVE after three fix rounds (frozen README-hash scope/test declaration, exact role/state/ID/reason/closure contract tables, dependency-kind/declaration/options/conflict limits, default omissions/informational unknowns, tool mapping, obligation/criterion/support/observation derivations, task references/D3-D5-D8); pdlc groom consistent. No implementation started; main/CI synced at 75fa2d3, nothing pushed.

Delivered slice (2026-12-24): `SPEC-0231`/`TASK-256` merged on main at `a849c7c` (implementation `5e99869`, evidence/amended-scope finalization `3d315bf`, review fixes `a849c7c`; branch fast-forward over amended scope base `b921de1`; governing dispatch base `78a1366`; independent reviewer REJECT round fixed in `a849c7c` — totalized receipt/predicate-result tie comparators, duplicate-receipt permutation regression, architecture row `188/600` with SPEC-0231, order-preserving `supplied_fields` copy, unrecognized-result test — then final APPROVE no findings; `pdlc review` APPROVE and `pdlc verify` passed review-independent lint/selftest). Delivered exactly eleven declared files (amended scope): pure effect-free strict-TS `src/capabilities/evidence/semantic-projection.ts` (`82,902` bytes, SHA-256 `f395c0b2…`) over existing `DetailedBundleFacts` exporting `SEMANTIC_PROJECTION_SCHEMA = peritia/evidence-semantic-projection/1`, contract `1.0.0`, exact authorization/boundary strings, seven `SEMANTIC_ROLE_SOURCES` entries (six `#121` distinctions plus explicit accepted `AcceptanceCriterion` mapping; unresolved/decomposed labels not promoted; no `fact` alias and no glossary edit), closed vocabularies and 42 sorted `SEMANTIC_REASON_CODES`, typed options/types and `buildSemanticProjection(facts, options?)` with fixed top-level key order, deterministic stable JSON, caller `Obligation` definitions kept separate from packet `AcceptanceCriterion` entries (fallback entries never promoted), decomposed receipt eligibility (structural validity, caller trusted-producers compatibility allowlist, copied bundle-level applicability, derived-grading evidence basis/lineage, `gate_assessment: "not_projected"`, `evidence_eligibility: "not_supplied"`, `consumer_authorization: "none"`, `enforce_eligible: false`; invalid receipts' results retained only with `accepted: false` and never emitted as predicate results), distinct explicit states with no score/single pass boolean, disclosure-only support annotations (`semantic`/`mixed`/`none`/`unknown`; semantic passing results carry `semantic_only: true`/`semantic_support_only` and never alter closure or `conservative_rerun_required`), conservative affected-input closure over fixed `subject:reviewed`/`policy:reviewed`/`spec:reviewed`/tool nodes, observed input refs and caller declarations with exact stable IDs/binding/digest/fixed-id/invalid/duplicate rules, exact scope/status precedence (unknown/partial/complete), `unaffected_preservation` preserved/not_preserved/unknown (explicitly not Evidence eligibility) and independently stricter `conservative_rerun_required`, conflict detection over supplied arrays/declarations with documented `bundle.ts` collapse limits, local bounded sanitizer (400 chars, path/active-URI redaction, dangerous-key omission) on existing `sanitizeUntrustedText`/`stableJson`, fail-closed malformed untyped JS options/facts; excluded 57-case portable fixture `contracts/evidence/fixtures/semantic-projection.json` (SHA-256 `30bf228d…`; healthy JSON `247fb329…`, `23,572` chars/`23,576` bytes, projection object `c550b917…`) and `scripts/lib/evidence-semantic-projection.test.mjs` (69 pass: constants/role sources/IDs/golden/determinism/sanitization/malformed/supplied-fields/unrecognized-result and new monotonic-blocking/unrelated-green/invalidated-relabel/unknown-scope conservative regressions); typed `src/capabilities/evidence/semantic-projection.test.ts` (5 pass, `satisfies`/type-level, no casts/forbidden tokens); `contracts/evidence/README.md` exact Contract tables; `docs/evals/evidence-semantic-projection.md` exact commands/results/versions/hashes/matrix/release effect/limits; `docs/architecture.md` and `docs/diagrams/README.md` D3/D5/D8 sync to measured 188 modules/600 dependencies/0 violations (existing `review-ready.ts` list omission corrected, debt edges unchanged, proposals remain proposed); only the sanctioned README-hash entry in `scripts/lib/evidence-contract-typed.test.mjs` and the single contracts fixtures-count assertion `24 -> 25` in `scripts/lib/typescript-migration-rules.test.mjs` changed among existing locked tests. Final gates: semantic-projection 69/69, typed 5/5, evidence-contract-typed 12/12, typescript-migration-rules 8/8, focused evidence/property/release/review-parity suites green (`property-invariants` 12/12 unchanged), `src/**/*.test.ts` 20/20, full lib 912/912, selftest exit 0 (sensor parity 2/2), typecheck exit 0, lint:code 85 baseline/60 files 0 new/0 stale, boundaries 188/600/0, release:check 17 checks, docs-assurance 7/2/7/3 0/0, catalog 20/4/8, check-evidence 6/0/0, validate-skills 18, spec-check `--base b921de1` holds, release archive 289 entries/810,225 bytes (new module entry `f395c0b2…`). TASK-256 Done/AC checked; run metrics recorded. Runtime/CLI/validator/bundle/review-ready/evidence-contract behavior, native/schema/store/graph/dependency/package/lock/CI/policy/authority, frozen fixtures/E3/review fixtures/prompts/glossary/ADR and history unchanged; no paid/model/network draw. Remaining schema/strict-type (`ReviewGateDecision` etc.) and StyleSeed slices require separate grooming/human gates; APSD owns #32/#55 work.

Groomed slice (2026-12-24): `SPEC-0232`/`TASK-257` is the `#121` Design skills research follow-up — read-only comparison of pinned StyleSeed commit `6f890b33f7e0515370dda30f8016634981bc7aff` (`evidence-gate.mjs` 18,413 bytes/358 lines/SHA-256 `94d5e8df…`, `gate-run.schema.json` 1,738 bytes/33 lines/`6327078f…`, imported `evidence-contract.mjs` 16,257 bytes/278 lines/`ec432e45…`) against existing Peritia collector/review-gate/review-ready/assurance/contract/eligibility/semantic-projection slice, as reference only (no second kernel/vendoring/import/adoption/adoption claim). Comparison analysis and evidence must accurately state what pinned files enforce (scoped source inventory with regular-file/symlink/hardlink/case-collision checks and caps; opaque manifest-supplied methodHash/validationHash/bundleHash/bundleBytes checked for equality/staleness with no policy field and no observable preimage/tool/config/context semantics; reportSha256/reportBytes attachment integrity; per-gate required scenario completeness; historical integrity vs present eligibility; human acceptance evidenceHash bound to exact evidence and non-transferable), explicitly state the pinned files have no dependency-closure model/unknown-dependency fallback (conservative unknown closure is Peritia-only with StyleSeed `partial`/`not-applicable`), map each to Peritia owners/symbols/tests with explicit disposition/limitations, and include a coverage table for all six `#121` regression scenarios plus unknown closure using `covered-by-existing` (exact existing test citation) or `regression-added` (new test citation). Only changed-check-method is missing: add exactly one model-free regression in `scripts/lib/evidence-assurance-comparison.test.mjs` proving a changed normalized check descriptor invalidates old receipt reuse via `policy_mismatch` and executes fresh with new policy digest/receipt; existing tampered attached report/relevant vs unrelated dirty edit/transitive input/empty-skipped required scenario/superseded acceptance/unknown closure tests are cited, not duplicated. Evidence records exact commands/results/pinned hashes, static footprint plus single-host descriptive cost/timing observations (upstream not executed; no benchmark claim) and limits; four declared implementation files, no runtime/behavior/CLI/schema/store/graph/dependency/package/lock/CI/policy/authority/glossary/ADR/fixture/prompt/history/paid/model/network change. Spec ready 5 AC/28 obligations, 0 findings; independent spec review REJECT (upstream dependency-closure attribution, opaque hash semantics, duplicate doc obligations/single-regression/coverage labels, backlog metadata outside declared files) then APPROVE after fixes; pdlc groom consistent. No implementation started; main/CI synced at `aa1f1de` (CI 51576982222 success), nothing pushed.

Delivered slice (2026-12-24): `SPEC-0232`/`TASK-257` merged on main at `80c4ba6` (implementation `80c4ba6`, branch fast-forward over prompt `507ec29`; governing base `507ec29`; independent reviewer REJECT on two low factual findings — 157 vs 156 observed focused-suite runtime tests, 101 raw grep `test(` occurrences vs 99 top-level declarations with two template-literal generated test strings, and human-acceptance serialization described as canonical JSON instead of pinned exact `JSON.stringify(bound)` plus trailing newline fixed key order — fixed in amended `80c4ba6`; final re-review APPROVE no findings; `pdlc review` APPROVE and `pdlc verify` passed review-independent lint/selftest). Delivered exactly four declared implementation files: `docs/analysis/evidence/styleseed-assurance-comparison.md` (pinned upstream `bitjaru/styleseed` commit `6f890b33f7e0515370dda30f8016634981bc7aff`; observed evidence-gate.mjs 18,413 B/358 lines/SHA-256 `94d5e8df…`, gate-run.schema.json 1,738 B/33/`6327078f…`, imported evidence-contract.mjs 16,257 B/278/`ec432e45…`; accurate property matrix covering scoped source inventory over sourceRoots with symlink/hardlink/case-collision/caps, opaque manifest-supplied methodHash/validationHash/bundleHash/bundleBytes equality/staleness with no policy field or observable preimage/tool/config/context semantics, report/digest/bytes attachment and functional output agreement, per-gate required scenario completeness, historical integrity vs present eligibility and non-transferable human acceptance `evidenceHash` binding, explicit statement that pinned StyleSeed gate/schema have no dependency-closure or unknown-dependency fallback with conservative unknown closure Peritia-only and StyleSeed `partial`/`not-applicable`, Peritia owners/symbols/test citations, 7-row #121 coverage table labeling six rows `covered-by-existing` and changed-check-method `regression-added`, static footprint plus single-host descriptive cost comparison, retain/remodel/defer rationale, no-second-kernel/adoption/authority statement and honest limits/not-applicable rows for visual/code/temporal scoring and human acceptance artifacts); `scripts/lib/evidence-assurance-comparison.test.mjs` (exactly one deterministic model-free regression for changed normalized check method: old receipt reuse rejected with `policy_mismatch`, no `reused_receipt`, fresh execution via temp counter `orig` -> `origchanged`/executed lint, new packet policy digest/receipt distinct from old, temp repo cleaned in finally, existing modules only, no mocks/network); `docs/evals/styleseed-assurance-comparison.md` (pinned inputs/hashes, exact commands/results/counts, 156 focused runtime tests across 8 suites, 99 top-level declarations vs 101 raw grep, timings/static footprint, coverage matrix and limits/no-runtime/no-paid-draw statements); spec Results/status implemented. Pinned snapshot: no upstream file copied/vendored/imported/packaged/executed; no runtime/behavior/CLI/schema/store/graph/dependency/package/lock/CI/policy/authority/glossary/ADR/fixture/prompt/history change and no paid/model/network draw. Gates: new regression 1/1; focused suites 156/156 (review-collector 22, review-gate 18, evidence-review-ready 11, evidence-assurance 12, evidence-contract 13, evidence-vertical-journey 4, assurance-domain-typed 7, evidence-semantic-projection 69); property-invariants 12, release-archive 16, review-schema-parity 7; `src/**/*.test.ts` 20; full lib 913/913; selftest exit 0 (575 eval-lab, 913 lib, 90 bootstrap, 7 staleness, 4 rust, 20 typed, sensor parity 2/2); typecheck exit 0; lint:code 85 baseline/60 files 0 new/0 stale; boundaries 188 modules/600 deps/0; release:check 17 checks; docs-assurance 7/2/7/3 0/0; catalog 20/4/8; check-evidence 6/0/0; validate-skills 18; spec-check `--base 507ec29` holds; git diff clean. TASK-257 Done/AC checked; run metrics recorded. `#121` follow-up slice delivered; `#121` and `#106` closure remains a human decision (remaining schema/strict-type/ReviewGateDecision and check-harness/umbrella items); APSD owns #32/#55 work.

Groomed slice (2026-12-24): `SPEC-0233`/`TASK-258` is the `#106` read-only Tier 2 strict-TypeScript contract and parity audit after ADR-0016/0017 — pin current main baseline and audit every ADR-0017 Tier 2 family (`F5` ExperimentContract, `F6` CapabilityProfile/resolver/discovery/first-run, `F7` activation backup/receipt/journal/lock, `F8` SpecContract/readiness, `F10` DecisionFrontier, `F11` DomainProjection, `F12` DecisionContract/CorrectionProposal/read-only replay, `F17` Evidence store/query/context, `F18` Assurance/review-ready projections, `F19` Validation-layer/canonical identity, `F20d` tdd-signature) plus the separate ADR-0017 F3 runtime-only exception `ReviewGateDecision` (not a Tier 2 family; missing schema not a gap), against actual owners/language form, schema/version, documented strict-TS/runtime contract/exported types, parity/golden/negative tests/counts, fixtures/immutability, authority/history boundary and closed disposition `satisfied`/`gap` (unverified = gap with reason) with verified citations; produce prioritized gap register and bounded slice queue with scope/dependencies/declared-file outlines confirming or adjusting default `DecisionFrontier` -> `DomainProjection` -> `DecisionContract`/replay and checking shared legacy helpers (`decision-integrity.mjs`, canonical/digest, evidence-contract wrappers) and all non-legacy Tier 2 families including F8; reaffirm no new formal JSON Schema without concrete consumer/ReviewGateDecision runtime-only/no generated types/build/dependency/behavior/layer separation/v1 schemas and frozen fixtures byte-identical no silent rehash/no live GitHub state fetch; docs/evidence only across three declared files, no #106/horizon closure decision, no paid/model/network draw. Spec ready 5 AC/20 obligations, 0 findings; independent spec review REJECT (live GitHub input contradiction, wrong task ADR-0016 path, missing F8 slice-determination check, ReviewGateDecision/F3 classification, open disposition set, omitted layer/fixture/no-rehash constraints) then APPROVE after fixes; pdlc groom consistent. No implementation started; main/CI synced at `9a623b2` (unpushed local commits).

Delivered slice (2026-12-24): `SPEC-0233`/`TASK-258` merged on main at `35e9853` (implementation/amended review-fix `35e9853`, branch fast-forward over prompt `dd40e12`; governing base `dd40e12`; independent reviewer REJECT on two factual findings — stale sentence claiming tsc/dependency-cruiser not installed when typecheck/boundaries ran against pinned local versions (188 modules/600 deps/0), and F20d gap overstating missing golden vector rather than missing dedicated documented runtime-contract page/evidence — fixed in amended `35e9853`; re-review APPROVE no findings; `pdlc review` APPROVE and `pdlc verify` passed review-independent lint/selftest). Delivered exactly three declared files: `docs/analysis/architecture/tier-2-contract-parity-audit.md` (pinned baseline `dd40e12`; audited all 11 ADR-0017 Tier 2 families plus separate F3 runtime-only `ReviewGateDecision` exception with actual owners/language form, schema/version, documented contract/exported types, parity/golden/negative test names/counts, fixture hashes/immutability, authority/layer boundaries, closed disposition and exact verified citations; stale historical matrix corrections; prioritized P1–P9 gap register and S1–S9 bounded slice queue confirming default `DecisionFrontier` -> `DomainProjection` -> `DecisionContract`/`CorrectionProposal`/replay with F10 canonical typed import evidence, F11 decision-integrity glossary-helper extraction requirement, F12 internal replay/contract coupling/digest parity; non-legacy S4–S9 for F8 exported types/docs, F19 cross-family canonical/digest parity vectors/layer evidence, F6/F17/F18 frozen golden vectors and F20d dedicated runtime-contract/evidence page + optional golden vectors; reaffirmed ADR-0017 Tier 2/no-new-formal-schema-without-consumer/ReviewGateDecision runtime-only/#108 no-adopt/layer separation/v1+fixtures byte-identical no silent rehash/no generated types/build/dependency/kernel/store/graph/CLI), `docs/evals/tier-2-contract-parity-audit.md` (pinned inputs/commands/results/counts, fixture SHA-256 table, focused family suites all pass, gates, historical corrections, limits), spec Results/status implemented. Audit outcome: satisfied F5 ExperimentContract, F7 activation state and F3 runtime-only ReviewGateDecision; gap F6 CapabilityProfile/resolver/discovery/first-run (frozen golden vectors), F8 SpecContract (exported TS types + docs), F10 DecisionFrontier, F11 DomainProjection, F12 DecisionContract/CorrectionProposal/replay, F17 Evidence store/query/context (golden vectors), F18 Assurance/review-ready (assurance golden fixture), F19 Validation-layer/canonical identity (cross-family vectors/layer evidence), F20d tdd-signature (dedicated runtime contract/evidence; golden optional). Gates: docs-assurance 7/2/7/3 0/0, catalog 20/4/8, check-evidence 6/0/0, spec-contract 5 AC/20 obligations READY no findings, spec-check `--base dd40e12` holds, selftest exit 0 (575 eval-lab, 913 lib, 90 bootstrap, 7 staleness, 4 rust, 20 typed, sensor parity 2/2), typecheck exit 0, boundaries 188 modules/600 deps/0; targeted family suites all pass. TASK-258 Done/AC checked; run metrics recorded. Audit only: no code/test/schema/fixture/architecture/policy/authority/behavior change, no #106/horizon closure decision, no live GitHub fetch or paid/model/network draw. Follow-up S1–S9 slices to be groomed/delivered for #106 closure.

Delivered follow-up slices and closure (2026-12-24): after SPEC-0233's S1–S9 gap register, all six bounded follow-up specs were groomed, independently spec-reviewed, implemented, independently reviewed, verified and merged, and the `#106` acceptance audit closed both `#106` and the `V2.33.0` horizon. Delivered: `SPEC-0234`/TASK-259 F10 DecisionFrontier strict-TS migration (`b089f9f`; 11 declared files incl sanctioned wrapper-hash chain entries; 189 modules/601 deps/0; 923 lib/selftest green; scope amendment a17914c); `SPEC-0235`/TASK-260 F11 DomainProjection + pure glossary helper migration (`5f38876`; 10 files; decision-integrity delegation preserving F9; 191 modules/604 deps/0; evidence baseline hash fixed to d8dc; 933 lib/selftest green); `SPEC-0236`/TASK-261 F12 DecisionContract/CorrectionProposal/read-only replay migration (`147b05e`; 14 files; frozen corpora 202/9 files and 57 tests/checkers unchanged; captured oracle 80/12/60/60/8/4 checkers/311 edge/throw cases identical; 194 modules/607 deps/0; 958 lib/selftest green; follow-up main fix `343d415` normalized repo root in checker parity oracles and updated evidence/test hashes so pinned values are root-independent across worktrees/checkouts); `SPEC-0237`/TASK-262 F8 SpecContract 10 type-only exports + typed test + refreshed spec-contracts docs and F20d dedicated tdd-signature runtime-contract page + frozen golden fixture (21,643 B SHA-256 164050e9…; 12/15/5 cases) + parity/self-scan tests/evidence (`f3b1a97`; 8 files; 966 lib/selftest green); `SPEC-0238`/TASK-263 F19 cross-family canonical/digest parity fixture (16 cases SHA-256 b46e7e9f…) + model-free parity/drift/self-scan test + four-layer ownership/framing analysis (explicit no per-family domain tag; ADR-0008 admission/non-extraction boundary) + evidence (`fffcf6d`; 5 files; 973 lib/selftest green); `SPEC-0239`/TASK-264 F6/F17/F18 frozen golden parity fixtures/tests/evidence (F6 9 cases/99249 B/5409d290…, F17 16/79675/b8f3cb3d…, F18 4/120524/6424cb03…; existing source/tests/fixtures/review-ready golden unchanged) (`5660d0f`; 10 files; 988 lib/selftest green). Final integrated main gates observed before closure: selftest exit 0 (evals 575, lib 988, bootstrap 90, staleness 7, rust 4, typed 33, sensor parity 2/2), typecheck exit 0, lint:code 85 baseline/70 files 0 new/stale, boundaries 194 modules/607 deps/0 violations, release:check 17 checks, docs-assurance 7/2/7/3 0/0, catalog 20/4/8, check-evidence 6/0/0, validate-skills 18. `#121` closed earlier with delivered evidence and Conditional OpenCode acceleration transferred to `#70`; `#106` closure acceptance audit recorded: delivered Phase 1/ADR/DDD/schema/type/semantic/StyleSeed/Tier 2 audit+all S1–S9 gaps, `ReviewGateDecision` stays runtime-contract-only, generic check-harness vertical slice explicitly deferred to new issue `#135` (not delivered/not claimed), model-free isolated/external temp-copy consumer evidence accepted with live `#105` native integration unverified, no new formal schema/schema-tooling/dependency/kernel/store/graph/CLI/policy/authority/paid/model/network change. V2.33.0 manifest marked closed on 2026-12-24 with active policy slot kept on the closed horizon until a separately human-approved successor horizon. TASK-259–264 Done with AC checked/comments; run metrics and audit records committed; nothing pushed, push awaits explicit authorization.

## V2.34.0 — Delivery harness and deterministic check execution (activation 2026-12-24)

Human policy activation after V2.33.0 closure and the reviewed #135–#138 planning rounds: `V2.34.0` is active for `SPEC-0240`/TASK-265 (#136/#137: background-dispatch + idle-notification pattern and tool-usage/context-hygiene guidance in `AGENTS.md`, worker/reviewer profiles, minimal `implement-from-prompt` pointer and `docs/evals/harness-guidance.md`, with the `SPEC-0241`+`SPEC-0242` concurrent wave as dogfood and read-only sessions-DB before/after metrics), `SPEC-0241`/TASK-266 (#138: explicit `model:` and bounded `steps:` pins on worker/reviewer/spec-reviewer profiles, compact precedence note in `AGENTS.md`, model-free drift guard `scripts/lib/agent-profiles.test.mjs`, `docs/evals/agent-profiles.md`; live A/B latency AC recorded as a budget-gated limitation), `SPEC-0242`/TASK-267 (#135 read-only design/owner map over `scripts/lib/check-catalog.mjs` and existing glossary/evidence owners with `Obligation` confined to spec-contract terms, no schema/glossary edit) and `SPEC-0243+`/TASK-268+ (#135 bounded implementation slice(s) groomed from its confirmed queue; no new `peritia` CLI verb/contract version without a proven consumer), with capabilities `pipeline`, `evidence`, `evals`. Parked outside: #99 (budget-gated), #69 (consumer-gated), #134, #122/#110/#111/#112, #129–#132. The horizon stays model-free and adds no runtime dependency/store/graph/rules engine/schema family/global `~/.config/opencode` edit/authority change or paid draw; `#135`/`#136`/`#137` close with delivered evidence and `#138` closes only if its A/B is measured or the limitation accepted in writing. Only the `docs/pipeline.md` policy block activates V2.34.0.

Delivered slices and status (2026-12-25): `SPEC-0240`/TASK-265 (#136/#137 **delivered** `2fbe7e7`, closure `baddc0b`, audit `509036a`) added background-dispatch/idle-notification and tool-usage/context-hygiene guidance in `AGENTS.md`, `.opencode/agents/worker.md`, `.opencode/agents/reviewer.md`, a minimal `skills/implement-from-prompt/SKILL.md` pointer and `docs/evals/harness-guidance.md`; `#136`/`#137` closed with the `SPEC-0241`+`SPEC-0242` concurrent wave dogfood and read-only sessions-DB metrics. `SPEC-0241`/TASK-266 (#138 **delivered** `ebcf8f3`, closure `1f17ed4`, audit `c8085cb`) pinned `model:`/`steps:` on the worker (`opencode-go/deepseek-v4.1-flash` 220) and reviewer/spec-reviewer (`agentworks/deepseek-v4-1-flash` 120) profiles, added the `AGENTS.md` precedence note, `scripts/lib/agent-profiles.test.mjs` drift guard and `docs/evals/agent-profiles.md`; the live A/B is a budget-gated limitation and `#138` remains open awaiting written acceptance. `SPEC-0242`/TASK-267 (#135 S0 **delivered** `7d9d24c`, closure `1f17ed4`, audit `c8085cb`) produced the read-only owner map and bounded implementation queue. `SPEC-0243`/TASK-268 (#135 S1 **delivered** `40445f9`, closure `40983e7`, audit `f817988`) added pure `src/capabilities/check/plan.ts` (`plan.test.ts` 25/25), thin `scripts/lib/check-plan.mjs` wrapper (`check-plan.test.mjs` 7/7) and `libModules` 39→40 pin (boundaries 196/610/0). `SPEC-0244`/TASK-269 (#135 S2 **delivered** `7e0d32f`, closure `def3668`, audit `1d4c575`) added pure `src/capabilities/check/facts.ts` (`facts.test.ts` 14/14) plus bounded environment/approval/isolation/identity/oracle/receipt-reuse/fact storage in the existing `src/adapters/evidence/git-observation.ts` collector adapter with extended collector/evidence/assurance/review suite coverage (boundaries 197/615/0). `SPEC-0245`/TASK-270 (#135 S3 **delivered** `6714e7b`, closure `b36f863`, audit `205d5ec`) added pure `src/capabilities/check/relevance.ts` and `relevance.test.ts` 27/27 with labeled semantic support disclosed and never promoted to deterministic proof (boundaries 198/621/0). `SPEC-0246`/TASK-271 (#135 S4 **delivered** `6b0f25b`, closure `3ba0cce`, audit `ac9b879`) added pure `src/capabilities/check/gate.ts` (`gate.test.ts` 23/23) delegating `evaluateGate`/`evaluateReviewGate`/`evaluateEnforcedReviewBoundary`, thin `scripts/lib/check-gate.mjs` wrapper (`check-gate.test.mjs` 5/5), optional `--check-harness` on the existing `scripts/check-review-gate.mjs` (no new CLI verb, no `bin/peritia.mjs`/`src/cli` change) and `libModules` 40→41 pin (boundaries 200/629/0). All declared gates green in the worktrees (typecheck, boundaries, lint:code 85 baseline/0 new/0 stale with no baseline edit, catalog 20/4/8, docs-assurance 7/2/7, evidence 6/0/0, spec-contract/spec-check, selftest exit 0); independent reviewer APPROVE, `pdlc review`/`verify`/`merge` passed for every slice. `#135` closed with S0–S4 delivered evidence; `#138` remains open pending written acceptance of the budget-gated A/B limitation (or a separately budgeted A/B); `V2.34.0` stays active in `docs/pipeline.md` until a human closure gate; one reviewer non-blocking note is recorded for future grooming — the S4 enforcement script path clears informational `collection_reasons` on a complete fresh observation before the gate's strict pre-check (disclosed in SPEC-0246 Results) and the Contract wording should be reconciled. No runtime dependency/schema family/rules engine/store/graph/global config/authority/CLI contract or paid/model draw change; nothing was pushed at delivery time.

Closure (2026-12-25): `#138` closed under written acceptance of its budget-gated A/B limitation (config/precedence/drift guard delivered at `ebcf8f3`; no latency/cost/quality-regression claim; no paid/model draw). `V2.34.0` is **closed** on 2026-12-25 with all `SPEC-0240`–`SPEC-0246` delivered and `#135`/`#136`/`#137`/`#138` closed; the `docs/pipeline.md` active policy slot is left on the closed horizon (no successor horizon activated; pause until a trigger fires or a scope is chosen). `SPEC-0246` carries a post-delivery erratum (`087d2178`) recording that `scripts/check-review-gate.mjs` clears informational `collection_reasons` on a complete fresh observation before the gate's strict pre-check, without behavior change (original Contract text preserved). Issue #139 parks the check-harness domain-model follow-ups: gate completeness vs informational `collection_reasons` (the existing enforced review boundary treats only `status !== "complete"` as incomplete) and the `SPEC-0242` glossary findings F-1–F-6; no glossary or ADR edit was made. No new runtime dependency/schema family/rules engine/store/graph/global config/authority/CLI contract or paid/model draw; the closure commits were authorized for push after the closure gate.
