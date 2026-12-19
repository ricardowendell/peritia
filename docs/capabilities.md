# Capability value sheets

**Composition boundary:** capabilities work independently and optionally compose with external worker/reviewer tooling. Peritia produces evidence and evaluates its contracts; the consuming runtime owns transition authorization. Optional domain knowledge, sensors or semantic judgment are capability-specific and evidence-driven, not a mandatory service.

Static documentation, authored by `SPEC-0154` (V2.12.0) from existing specs,
ADRs and evidence pages. It is not generated from a metadata schema or new
engine; there is no machine-readable capability registry yet. Every claim below
points to a spec, ADR, skill or evidence page in this repository. No new
benchmark or aggregate-superiority claim is made; where evidence is partial,
stale or absent it is named as such.

For the short overview, see the [README](../README.md#capabilities); for the
case-by-case inventory and run identifiers, see
[`evals/coverage.md`](evals/coverage.md).

Every capability section below keeps its explanatory prose and ends with a
compact **Consumer claim** table covering interfaces, prerequisites, observable
outcome, effect and authority, recovery and limitations, availability, evidence
maturity and provenance. Availability (`available` for delivered skills,
CLI0–CLI3 read-only commands, read-only CLI4 capability discovery/doctor and
activation plan, plan-only capability profile resolver, first-run `peritia
init`/`peritia doctor` (explicit project profile writer and read-only
profile-scoped doctor) and explicit project-local activation apply/rollback
(including cooperative exclusive project lock, stale-lock safety and
path/target race revalidation for apply/rollback; `plan`/read-only `doctor`
remain lock-free/read-only; POSIX macOS/Linux local project-filesystem scope
with documented same-user/residual limits); `planned`/`not available` for
unresolved future work such as sync, installer, registry, distribution or
contextual activation) is kept separate from **Evidence maturity** (`current`,
`historical`, `stale`, `inconclusive` or `absent`). Host support is documented
separately in the [README integration table](../README.md#integration)
(priority OpenCode -> GitHub Copilot CLI -> Claude Code) and is
documented/untested in this static slice; no host trial evidence is claimed.
The compact capability/use-case route lives in the [README](../README.md#capabilities);
this page is the canonical owner for detailed capability, availability,
evidence and limitation claims relocated/deduplicated from the README. This is
a compact claim surface over existing authorities, not a registry, schema,
profile model or generated catalogue. The claim check is
[`scripts/check-capability-transparency.mjs`](../scripts/check-capability-transparency.mjs)
and its model-free evidence is
[`evals/capability-transparency.md`](evals/capability-transparency.md).

## Capability and skill coverage map

This presentation map covers every skill in
[`skills.index.json`](../skills.index.json) once; service categories in the
[service blueprint](product/service-blueprint.md#service-category-map) are
separate presentation groupings, not profiles. Availability and evidence
maturity are distinct axes, and the per-capability claim fields remain the
consumer authority.

| Engineering capability | Skills (from `skills.index.json`) | Availability | Evidence maturity |
| --- | --- | --- | --- |
| Engineering Discovery | `find-blind-spots` | `available` for the delivered skill and read-only CLI operations, read-only capability discovery/doctor/activation plan, plan-only capability profile resolver, and first-run peritia init and peritia doctor (explicit profile writer and read-only profile-scoped doctor), and explicit project-local activation apply/rollback; `planned`/`not available`: sync, installer, registry, distribution, contextual activation. | `current` for the deterministic protocol and dogfooding baseline; `inconclusive` for behavioral or outcome benefit (no paid benchmark). |
| Intent Preservation (verified specification and implementation) | `capture-idea`, `process-inbox`, `groom-backlog`, `write-implementation-prompt`, `implement-from-prompt`, `record-decision` | `available` for delivered skills, contracts and read-only CLI operations, read-only capability discovery/doctor/activation plan, plan-only capability profile resolver, and first-run peritia init and peritia doctor (explicit profile writer and read-only profile-scoped doctor), and explicit project-local activation apply/rollback; `planned`/`not available`: sync, installer, registry, distribution, contextual activation. | `current` for deterministic contracts, fixtures and checks; `inconclusive` for general behavior or outcome beyond recorded cases. |
| Continuous Engineering Assurance (verified review and audits) | `review-code`, `audit-docs`, `audit-code-quality`, `experience-review`, `tighten-harness` | `available` for delivered skills, review evidence and read-only assessments, read-only capability discovery/doctor/activation plan, plan-only capability profile resolver, and first-run peritia init and peritia doctor (explicit profile writer and read-only profile-scoped doctor), and explicit project-local activation apply/rollback; `planned`/`not available`: sync, installer, registry, distribution, contextual activation. | `current` for deterministic contracts, review-gate fixtures and audits; `inconclusive` for general behavior or outcome. |
| Engineering Expertise (Luminaries) | `python-luminary`, `rust-luminary` | `available` for the two delivered skills and bundled scans, read-only capability discovery/doctor/activation plan, plan-only capability profile resolver, and first-run peritia init and peritia doctor (explicit profile writer and read-only profile-scoped doctor), and explicit project-local activation apply/rollback; `planned`/`not available`: sync, installer, registry, distribution, contextual activation. | `inconclusive` for Python behavior (partial cases including a recorded regression); `absent` for the rewritten Rust corpus (declared, not measured). |
| Bootstrap and harness (supporting capability) | `bootstrap-project-harness`, `sync-branch`, `survey-inflight-work`, `report-project-status` | `available` for delivered skills, read-only inspection and plan-only operations, read-only capability discovery/doctor/activation plan, plan-only capability profile resolver, and first-run peritia init and peritia doctor (explicit profile writer and read-only profile-scoped doctor), and explicit project-local activation apply/rollback; `planned`/`not available`: sync, installer, registry, distribution, contextual activation. | `current` for deterministic observation, plan, apply and operational tests; `inconclusive` for several behavioral cells; `absent` for a paid Rust-profile run (declared, not measured). |
| Local CLI and evaluation (supporting capability) | none (CLI and harness surface) | `available` for delivered CLI0–CLI3 read-only commands and CLI4 read-only capability discovery/doctor and activation plan, model-free harness operations, plan-only capability profile resolver, first-run peritia init and peritia doctor (explicit profile writer and read-only profile-scoped doctor), and explicit project-local activation apply/rollback; `planned`/`not available`: sync, installer, registry, distribution, contextual activation. | `current` for model-free CLI conformance, parity tests and economics audit; `inconclusive` for general behavior or outcome beyond per-case recorded evidence. |

## Engineering Discovery

**Problem solved.** Building the wrong thing because an assumption, ambiguity
or unresolved design decision was never examined.

**When to use.** A rough idea, an ambiguous requirement, a consequential plan
or design choice, or a spec that is about to be dispatched while a material
branch is still open. Not needed for a trivial, well-understood edit.

**Neural judgment.** `find-blind-spots` asks one material question at a time,
grounds the interview in the repository instead of asking what can be read, and
updates the model progressively. It distinguishes a preference from an imposed
constraint, a hypothesis from evidence and a candidate from an accepted
decision; it does not invent product direction or domain answers.

**Symbolic component.** Question and blocker classes, the frozen discovery
scenario/transcript protocol, the narrow persisted `DecisionFrontier` and its
readiness bridge, accepted glossary/domain projection, and the spec contract's
questions/blockers. Decisions are recorded by `record-decision` as ADRs and
accepted terms in the glossary; OpenQuestionSet is a readiness view, not a
second store (`ADR-0006`).

**Deterministic verification.** `scripts/check-discovery-protocol.mjs`,
`scripts/lib/discovery-protocol.mjs` tests (13 tests), `scripts/spec-contract.mjs`,
`scripts/decision-frontier.mjs`, `scripts/domain-projection.mjs` and
`spec-check` validate the protocol, blockers, readiness and confirmed domain
provenance. These helpers report findings/readiness and never invent answers or
set status.

**Result.** A closed decision tree or an explicit list of unresolved blockers
and accepted risks; a spec that is ready for grooming/implementation only when
its blocking questions are resolved.

**Limitations and unknowns.** The evidence is model-free protocol/dogfooding
evidence (`evals/discovery-protocol.md`, `evals/adaptive-discovery.md`,
`evals/discovery-evaluation.md`); the coverage row records 6 cases (2 triggers)
with dogfooding case 4 loaded 3/3 and no paid A/B separation claim. The session
corpus and dogfooding are small, and no paid behavioral benchmark has been run
in V2.6.0/V2.12.0.

**Evidence.** [`evals/discovery-protocol.md`](evals/discovery-protocol.md),
[`evals/adaptive-discovery.md`](evals/adaptive-discovery.md),
[`evals/discovery-evaluation.md`](evals/discovery-evaluation.md),
[`specs/active/SPEC-0140-discovery-baseline-protocol.md`](specs/active/SPEC-0140-discovery-baseline-protocol.md),
[`specs/active/SPEC-0141-adaptive-discovery-domain-modeling.md`](specs/active/SPEC-0141-adaptive-discovery-domain-modeling.md),
[`specs/active/SPEC-0142-discovery-evaluation-dogfooding.md`](specs/active/SPEC-0142-discovery-evaluation-dogfooding.md),
[`skills/find-blind-spots/SKILL.md`](../skills/find-blind-spots/SKILL.md),
[`evals/coverage.md`](evals/coverage.md).

### Consumer claim

| Field | Claim |
| --- | --- |
| Interfaces | Skills: `find-blind-spots`; CLI operations: `peritia spec check`, `peritia spec contract`, `peritia spec frontier`, `peritia spec project`. |
| Prerequisites | A Host that loads `SKILL.md`; Node 24 for CLI operations and repository helpers; repository files for grounding; a Host can run without Node when only the skill is used. `peritia spec frontier` needs an existing frontier JSON and `peritia spec project` a confirmed glossary or domain source. |
| Observable outcome | A closed decision tree or explicit unresolved blockers and accepted risks, a decision frontier or readiness projection and a spec readiness report naming unresolved questions. |
| Effect and authority | Interview and read-only assessments; advisory findings and readiness data only, never answer invention, spec status changes, merge approval or consent authority. |
| Recovery and limitations | Missing Node or helpers report an explicit inability or advisory fallback; human answers cannot be invented; behavioral and outcome benefit is not benchmarked; sync, installer, registry, distribution and contextual activation are planned and not available; read-only capability discovery/doctor, activation plan and explicit project-local activation apply/rollback are available. |
| Availability | `available` for the delivered skill and read-only CLI operations, read-only capability discovery/doctor/activation plan, plan-only capability profile resolver, and first-run peritia init and peritia doctor (explicit profile writer and read-only profile-scoped doctor), and explicit project-local activation apply/rollback; `planned`/`not available`: sync, installer, registry, distribution, contextual activation. |
| Evidence maturity | `current` for the deterministic protocol and dogfooding baseline; `inconclusive` for behavioral or outcome benefit (no paid benchmark). |
| Provenance | [discovery protocol](evals/discovery-protocol.md), [adaptive discovery](evals/adaptive-discovery.md), [discovery evaluation](evals/discovery-evaluation.md), [coverage](evals/coverage.md). |

## Intent Preservation (verified specification and implementation)

**Problem solved.** Decisions, requirements, rationale and scope get lost or
quietly changed between capture, planning, implementation and review, and a
closeout claims more than its evidence supports.

**When to use.** Any change where a decision or acceptance criterion matters
beyond a single edit: capturing raw intent, classifying product notes, grooming
a backlog item, preparing an implementation prompt, implementing from it,
recording an architecture decision or confirming domain terms. Small edits can
skip the ceremony by design.

**Neural judgment.** `capture-idea` preserves the user's wording;
`process-inbox` classifies without inventing product direction; `groom-backlog`
turns intent into a small, testable spec and blocks unresolved questions;
`write-implementation-prompt` turns a `ready` spec into an executable prompt;
`implement-from-prompt` respects exact write/read scope and stops on ambiguity;
`record-decision` records context, decision, alternatives and consequences.

**Symbolic component.** Markdown specs with REASONS Prompt Notes and stable
obligation/criterion projections (`SPEC-0139`, `SPEC-0144`); `spec_sha` and
generated `contract_sha` binding prompts to specs (`ADR-0005`); the
ImplementationReceipt contract binding scope, obligations, exceptions, trusted
evidence and optional TDD chronology (`SPEC-0145`); ADR/glossary provenance and
atomic supersession (`SPEC-0146`); DecisionFrontier readiness and domain
projection (`SPEC-0147`, `SPEC-0148`).

**Deterministic verification.** `scripts/spec-check.mjs`, `scripts/spec-contract.mjs`,
`scripts/implementation-contract.mjs` (including read-only `--stamp`),
`scripts/implementation-receipt.mjs`, `scripts/adr-transaction.mjs` (dry-run by
default; `--apply` is deferred authority), `scripts/decision-frontier.mjs` and
`scripts/domain-projection.mjs`. Validators report structural conservation and
`semantic_equivalence: unknown`; they never grant approval, set spec status or
turn unknown evidence into pass.

**Result.** A `ready`/`implemented` spec with traceable acceptance criteria, a
prompt whose obligations and scope match its spec, an honest closeout receipt
and an accepted ADR/glossary record when a decision is made.

**Limitations and unknowns.** Prompt/receipt contracts are optional and
advisory; human review remains authoritative. The receipt treats TDD chronology
as evidence only, never a quality claim, and requires caller-supplied trusted
producers. `adr-transaction --apply` writes only behind explicit authority and
is not exposed through the CLI (#88 deferred). Behavioral evidence for
`capture-idea` #1 (5/5 vs 1/5), `implement-from-prompt` and
`write-implementation-prompt` cases is recorded in `evals/coverage.md`; some
cells are non-discriminators, stale or unresolved and no general superiority is
claimed. The frozen contracts have fixtures/tests (`evals/implementation-contracts.md`,
`evals/implementation-receipts.md`, `evals/spec-contracts.md`,
`evals/decision-integrity.md`, `evals/decision-frontier.md`,
`evals/domain-projection.md`), not a general semantic proof.

**Evidence.** [`evals/implementation-contracts.md`](evals/implementation-contracts.md),
[`evals/implementation-receipts.md`](evals/implementation-receipts.md),
[`evals/spec-contracts.md`](evals/spec-contracts.md),
[`evals/spec-scope.md`](evals/spec-scope.md),
[`evals/decision-integrity.md`](evals/decision-integrity.md),
[`evals/decision-frontier.md`](evals/decision-frontier.md),
[`evals/domain-projection.md`](evals/domain-projection.md),
[`specs/active/SPEC-0144-implementation-contract-prompt.md`](specs/active/SPEC-0144-implementation-contract-prompt.md),
[`specs/active/SPEC-0145-implementation-receipt.md`](specs/active/SPEC-0145-implementation-receipt.md),
[`specs/active/SPEC-0146-decision-integrity-glossary-adr.md`](specs/active/SPEC-0146-decision-integrity-glossary-adr.md),
[`specs/active/SPEC-0147-decision-frontier-readiness.md`](specs/active/SPEC-0147-decision-frontier-readiness.md),
[`specs/active/SPEC-0148-domain-projection.md`](specs/active/SPEC-0148-domain-projection.md),
[`decisions/ADR-0005-spec-contracts-are-provenance-bound-projections.md`](decisions/ADR-0005-spec-contracts-are-provenance-bound-projections.md),
[`evals/coverage.md`](evals/coverage.md).

### Consumer claim

| Field | Claim |
| --- | --- |
| Interfaces | Skills: `capture-idea`, `process-inbox`, `groom-backlog`, `write-implementation-prompt`, `implement-from-prompt`, `record-decision`; CLI operations: `peritia spec check`, `peritia spec contract`, `peritia spec frontier`, `peritia spec project`, `peritia implementation contract`, `peritia implementation receipt`. |
| Prerequisites | A Host that loads `SKILL.md`; Node 24 for CLI operations and repository helpers; repository specs, inbox notes, prompts, ADR or glossary files as applicable; helper files are optional and degrade when absent. |
| Observable outcome | Captured raw notes, classified docs, a ready spec with acceptance criteria, a scoped implementation prompt with digests, an implementation closeout receipt and accepted ADR or glossary records. |
| Effect and authority | Proposal and local-write skills with explicit scope; CLI helpers are read-only assessments/validations; no automatic approval, spec status flip, merge authority or invented rationale. |
| Recovery and limitations | Missing optional helpers or contracts fall back to advisory behavior and report gaps; ambiguity stops before editing; prompt and receipt helpers are advisory; some behavioral cells are stale or unresolved; sync, installer, registry, distribution and contextual activation are planned and not available; read-only capability discovery/doctor, activation plan and explicit project-local activation apply/rollback are available. |
| Availability | `available` for delivered skills, contracts and read-only CLI operations, read-only capability discovery/doctor/activation plan, plan-only capability profile resolver, and first-run peritia init and peritia doctor (explicit profile writer and read-only profile-scoped doctor), and explicit project-local activation apply/rollback; `planned`/`not available`: sync, installer, registry, distribution, contextual activation. |
| Evidence maturity | `current` for deterministic contracts, fixtures and checks; `inconclusive` for general behavior or outcome beyond recorded cases, with stale or unresolved individual cells recorded in coverage. |
| Provenance | [implementation contracts](evals/implementation-contracts.md), [implementation receipts](evals/implementation-receipts.md), [spec contracts](evals/spec-contracts.md), [decision integrity](evals/decision-integrity.md), [decision frontier](evals/decision-frontier.md), [domain projection](evals/domain-projection.md), [coverage](evals/coverage.md). |

## Continuous Engineering Assurance (verified review and audits)

**Problem solved.** Approvals without evidence, changes that drift from their
spec/docs, hidden coupling or debt, and gates that can be weakened without
evidence.

**When to use.** Before integrating a non-trivial change, when auditing a
product's documentation or codebase, when a built interface needs a read-only
UX/accessibility review, or when tightening one harness limit.

**Neural judgment.** `review-code` walks every acceptance criterion and judges
the diff; `audit-docs` finds contradictions and drift without editing;
`audit-code-quality` produces a ranked debt register without a score;
`experience-review` labels findings by certainty and declares partial coverage
when no preview is reachable; `tighten-harness` proposes one ratchet backed by
evidence and changes config only.

**Symbolic component.** Portable `ReviewPacket` → `ReviewFindings` →
`ReviewVerdict` → `ReviewGateDecision` contracts with digest binding, exact
`files:` scope, positional ACs, caller-supplied trusted producers/authorized
exceptions and fail-closed rules (`SPEC-0126`–`SPEC-0129`). The gate is
assessment over explicit inputs, never a signature scheme or merge authority.

**Deterministic verification.** `scripts/review-packet.mjs`,
`scripts/check-review-gate.mjs` (13 frozen fixtures),
`scripts/check-eval-run.mjs`, `scripts/check-evidence.mjs` and the CLI wrapper
commands; `scripts/check-controlled-language.mjs`, `spec-check`,
`validate-skills`, sensor parity and the local model-free gates. The review
integration replay verifies legacy semantic-only vs enforced outcomes on the
same fixtures (5 tests).

**Result.** A verdict with file:line evidence and criteria coverage; a
`ReviewGateDecision` (`allow|deny|incomplete|requires_approval`) that denies or
marks incomplete when evidence is stale, missing, untrusted or scope-drifted;
audit findings with exact evidence and proposed scoped edits.

**Limitations and unknowns.** `review-code` behavioral cells in
`evals/coverage.md` include separators, non-discriminators, regressions and
stale cases depending on model/oracle/version; they are not an aggregate score.
The gate does not verify producer identity cryptographically and only enforces
caller-supplied trust; findings remain advisory evidence for a human merge
decision. `experience-review` has no eval case and no measured visual pass rate
(declared human review; `SPEC-0077`); its review is partial coverage by rule and
never an approval. `audit-code-quality` / `audit-docs` / `tighten-harness`
measurements are case-specific in `evals/coverage.md`, not universal claims.

**Evidence.** [`evals/review-packet-collector.md`](evals/review-packet-collector.md),
[`evals/review-gate-integration.md`](evals/review-gate-integration.md),
[`evals/review-enforcement-behavior.md`](evals/review-enforcement-behavior.md),
[`evals/cli-evidence-review.md`](evals/cli-evidence-review.md),
[`evals/coverage.md`](evals/coverage.md),
[`specs/active/SPEC-0126-review-packet-gate.md`](specs/active/SPEC-0126-review-packet-gate.md),
[`specs/active/SPEC-0128-review-code-integration.md`](specs/active/SPEC-0128-review-code-integration.md),
[`decisions/ADR-0003-portable-review-gate.md`](decisions/ADR-0003-portable-review-gate.md),
[`skills/review-code/SKILL.md`](../skills/review-code/SKILL.md),
[`skills/audit-docs/SKILL.md`](../skills/audit-docs/SKILL.md),
[`skills/audit-code-quality/SKILL.md`](../skills/audit-code-quality/SKILL.md),
[`skills/experience-review/SKILL.md`](../skills/experience-review/SKILL.md),
[`skills/tighten-harness/SKILL.md`](../skills/tighten-harness/SKILL.md).

### Consumer claim

| Field | Claim |
| --- | --- |
| Interfaces | Skills: `review-code`, `audit-docs`, `audit-code-quality`, `experience-review`, `tighten-harness`; CLI operations: `peritia review packet`, `peritia review gate`, `peritia evidence run`, `peritia evidence audit`. |
| Prerequisites | A Host that loads `SKILL.md`; Node 24 for CLI operations and repository helpers; a repository diff, spec, docs tree, DOM or browser evidence, review fixtures or local eval store for the chosen operation; optional DOM, axe or browser tooling for `experience-review`. |
| Observable outcome | A verdict with file:line evidence and criterion coverage, a fail-closed `ReviewGateDecision` over explicit inputs, audit findings with scoped edits, certainty-labelled UX findings or one evidence-backed harness ratchet proposal. |
| Effect and authority | Read-only review, audit and assessment skills except bounded config-only harness proposals; CLI operations are read-only assessments and one explicit fail-closed gate over caller-supplied trust; never merge, sign or authorize an exception. |
| Recovery and limitations | Missing preview, DOM/axe evidence, fixtures or helpers yields explicit partial coverage or an honest unable-to-assess report; stale, missing or untrusted evidence yields incomplete or deny; trust is not a signature scheme; sync, installer, registry, distribution and contextual activation are planned and not available; read-only capability discovery/doctor, activation plan and explicit project-local activation apply/rollback are available. |
| Availability | `available` for delivered skills, review evidence and read-only assessments, read-only capability discovery/doctor/activation plan, plan-only capability profile resolver, and first-run peritia init and peritia doctor (explicit profile writer and read-only profile-scoped doctor), and explicit project-local activation apply/rollback; `planned`/`not available`: sync, installer, registry, distribution, contextual activation. |
| Evidence maturity | `current` for deterministic contracts, review-gate fixtures and audits; `inconclusive` for general behavior or outcome, with per-case separators, regressions and stale cells recorded in coverage. |
| Provenance | [review packet collector](evals/review-packet-collector.md), [review gate integration](evals/review-gate-integration.md), [review enforcement behavior](evals/review-enforcement-behavior.md), [CLI evidence review](evals/cli-evidence-review.md), [coverage](evals/coverage.md). |

## Engineering Expertise (Luminaries)

**Problem solved.** Generic code review misses language-level design
decisions: unstable hashing, misplaced effects and hidden layers in Python;
ownership-as-design, error/API policy, unsafe invariants and dependency edges
in Rust.

**When to use.** Reviewing, auditing, refactoring or implementing Python or
Rust where language-specific judgment and a read-only deterministic scan help;
complements spec/review skills rather than replacing their gates.

**Neural judgment.** `python-luminary` triages codebase shape and architecture
before recommending refactors; `rust-luminary` judges above the compiler —
ownership decisions, error types, crate boundaries, unsafe invariants and
public surface — and reports `file:line` findings.

**Symbolic component.** Skill references/decision rules, closed finding classes
and explicit scan output (`skills/*/scripts/`), plus the project's own
spec/review/ADR contracts for implementation changes. The Python skill is
scoped to codebase analysis after earlier micro-fix rounds did not separate;
the Rust skill has a read-only scan with `harness-missing`/`toolchain-missing`
reporting instead of guessing.

**Deterministic verification.** Bundled read-only scans:
`skills/rust-luminary/scripts/scan.mjs` (copies to temp, runs cargo
check/clippy/fmt/tests and boundary checks without installing or writing the
target) and the Python bundled scan using `ruff`/`ty` when available. Scan tests
and structural fixture checks are in the skill/test corpus; `eval.mjs check`
validates all cases and fixtures.

**Result.** Prioritized findings with `file:line` and a scoped improvement path;
or an explicit inability/toolchain-missing report when a scanner cannot run.

**Limitations and unknowns.** Both skills are drafts. `python-luminary` has 7
authored cases (2 triggers, 5 fixture trees) and partial recorded evidence:
case #10 was a separator at evidence level (skill 5/5 vs control 0/5 on three
trees), while case #9 was a recorded regression (1/3 vs 3/3) and earlier
micro-fix cases were retired as non-discriminating; no general advantage over
an agent without the skill is claimed. `rust-luminary` has 9 cases staged but
the rewritten corpus is declared, not measured (no paid draw/run directory);
case #6 was measured as a 5/5 vs 5/5 non-discriminator and retired with cases
4–5, while the scan was run over every fixture tree. Neither skill claims to
replace compiler/typing/security gates or to judge code it cannot inspect.

**Evidence.** [`evals/coverage.md`](evals/coverage.md),
[`specs/SPEC-0116-rust-luminary.md`](specs/SPEC-0116-rust-luminary.md),
[`specs/SPEC-0120-flat-fixture-reads-as-accident.md`](specs/SPEC-0120-flat-fixture-reads-as-accident.md),
[`skills/python-luminary/SKILL.md`](../skills/python-luminary/SKILL.md),
[`skills/rust-luminary/SKILL.md`](../skills/rust-luminary/SKILL.md).

### Consumer claim

| Field | Claim |
| --- | --- |
| Interfaces | Skills: `python-luminary`, `rust-luminary`; CLI operations: none (the read-only scans are bundled in the skills). |
| Prerequisites | A Host that loads `SKILL.md`; Python source or a Python project with `ruff` or `ty` available for deterministic scan depth; a Rust crate or workspace with a Rust toolchain for `cargo check`, clippy, fmt and tests; scans copy to temp and degrade when a toolchain is missing. |
| Observable outcome | Prioritized language-specific findings with file:line and a scoped improvement path, or an explicit toolchain-missing or harness-missing report. |
| Effect and authority | Read-only analysis, judgment and scans; never edits, fixes, installs tools, replaces compiler, typing, security or CI gates. |
| Recovery and limitations | Missing `ruff`, `ty` or Rust toolchain yields an explicit missing-tool report instead of guesses; Python is scoped to codebase analysis with partial evidence; the rewritten Rust corpus is declared and not measured; no luminary covers other languages such as Java, Kotlin or Go, so fall back to `review-code` or `audit-code-quality`; sync, installer, registry, distribution and contextual activation are planned and not available; read-only capability discovery/doctor, activation plan and explicit project-local activation apply/rollback are available. |
| Availability | `available` for the two delivered skills and bundled scans, read-only capability discovery/doctor/activation plan, plan-only capability profile resolver, and first-run peritia init and peritia doctor (explicit profile writer and read-only profile-scoped doctor), and explicit project-local activation apply/rollback; `planned`/`not available`: sync, installer, registry, distribution, contextual activation. |
| Evidence maturity | `inconclusive` for Python behavior (partial cases including a recorded regression); `absent` for the rewritten Rust corpus (declared, not measured). |
| Provenance | [coverage](evals/coverage.md), [rust luminary spec](specs/SPEC-0116-rust-luminary.md), [flat fixture accident spec](specs/SPEC-0120-flat-fixture-reads-as-accident.md). |

## Bootstrap and harness (supporting capability)

**Problem solved.** Starting or retrofitting a project harness (docs tree,
`AGENTS.md`, hooks, lint limits, CI, product-doc skeleton) without overwriting
existing choices or inventing product direction.

**When to use.** A new project, an existing repo with no/partial harness, or
adding conventions; existing material routes to `/process-inbox`.

**Neural judgment.** `bootstrap-project-harness` detects the stack and existing
tool owners first, asks only gaps the repository cannot answer (bounded
interview), and reports collisions instead of replacing tools.

**Symbolic component.** `RepositoryObservation` (pure read-only `--json`
contract), stack/profile slots, tri-state risk overlays/activity-scoped
`ReadinessReport`, plan-only bootstrap plan, digest/approval-bound
`BootstrapApplyPlan` and receipt, operational test-runner/knowledge/invariant
helpers (`SPEC-0131`–`SPEC-0137`) and the optional Rust profile. `harness-state`
default text mode can run smoke checks; only `--json` is exposed as read-only
CLI3.

**Deterministic verification.** Bootstrap tests (90 across the skill), fixture
corpora for observation/readiness/plan/apply/operational/Rust, template parity
tests, and `skills/bootstrap-project-harness/scripts/bootstrap-rust.mjs --plan` / `skills/bootstrap-project-harness/scripts/harness-state.mjs --json`
read-only CLIs. `applyBootstrapPlan` requires explicit caller approval matching
the prepared plan, scope and fresh preimages; it never installs or uses the
network/model.

**Result.** A right-sized harness preserving existing stack choices, or a
read-only observation/readiness/plan report when writes are not authorized.

**Limitations and unknowns.** The bootstrap horizon has unresolved cells
recorded in `evals/coverage.md`; apply requires explicit authority and the pure
plan/readiness/apply adapters are not exposed through the CLI (#88 deferred);
the Rust profile is declared and not measured by a paid run; `harness-state`
legacy text mode is not read-only. Contextual automatic activation, apply and
installer paths are not implemented; capability profiles are declarative
plan-only inputs and explicit first-run `peritia init` writes only the project
profile.

**Evidence.** [`evals/bootstrap-baseline.md`](evals/bootstrap-baseline.md),
[`evals/bootstrap-plan.md`](evals/bootstrap-plan.md),
[`evals/bootstrap-readiness.md`](evals/bootstrap-readiness.md),
[`evals/bootstrap-apply.md`](evals/bootstrap-apply.md),
[`evals/bootstrap-operational.md`](evals/bootstrap-operational.md),
[`evals/bootstrap-rust.md`](evals/bootstrap-rust.md),
[`evals/cli-spec-bootstrap.md`](evals/cli-spec-bootstrap.md),
[`specs/active/SPEC-0131-bootstrap-baseline-inventory.md`](specs/active/SPEC-0131-bootstrap-baseline-inventory.md),
[`specs/active/SPEC-0135-bootstrap-bounded-apply.md`](specs/active/SPEC-0135-bootstrap-bounded-apply.md),
[`decisions/ADR-0004-bootstrap-observation-plan-boundary.md`](decisions/ADR-0004-bootstrap-observation-plan-boundary.md),
[`skills/bootstrap-project-harness/SKILL.md`](../skills/bootstrap-project-harness/SKILL.md).

### Consumer claim

| Field | Claim |
| --- | --- |
| Interfaces | Skills: `bootstrap-project-harness`, `sync-branch`, `survey-inflight-work`, `report-project-status`; CLI operations: `peritia bootstrap state`, `peritia bootstrap rust`. |
| Prerequisites | A Host that loads `SKILL.md`; Node 24 for CLI operations, repository helpers and bootstrap tests; a target repository with git and an optional remote for branch or in-flight surveys; Python 3 only when the bootstrap Python sensor fixture is exercised. |
| Observable outcome | A right-sized harness plan or observation/readiness report, a safe branch synchronization report or stop-on-conflict delta, a survey of branches/worktrees/PRs and a one-page project status with at most three next steps. |
| Effect and authority | Observation, readiness, plan-only and read-only survey/report outputs; bounded apply requires explicit caller approval matching the prepared plan, scope and fresh preimages; never force-pushes, resets --hard, installs tools or grants merge authority. |
| Recovery and limitations | Missing tools, remotes, PR access or optional helpers produce explicit unknown or advisory boundaries; Rust profile and paid measurements are declared and not measured; bootstrap apply adapters and `adr-transaction --apply` are not available through the CLI today; sync, installer, registry, distribution and contextual activation are planned and not available; read-only capability discovery/doctor, activation plan and explicit project-local activation apply/rollback are available. |
| Availability | `available` for delivered skills, read-only inspection and plan-only operations, read-only capability discovery/doctor/activation plan, plan-only capability profile resolver, and first-run peritia init and peritia doctor (explicit profile writer and read-only profile-scoped doctor), and explicit project-local activation apply/rollback; `planned`/`not available`: sync, installer, registry, distribution, contextual activation. |
| Evidence maturity | `current` for deterministic observation, plan, apply and operational tests; `inconclusive` for several behavioral cells; `absent` for a paid Rust-profile run (declared, not measured). |
| Provenance | [bootstrap baseline](evals/bootstrap-baseline.md), [bootstrap plan](evals/bootstrap-plan.md), [bootstrap readiness](evals/bootstrap-readiness.md), [bootstrap apply](evals/bootstrap-apply.md), [bootstrap operational](evals/bootstrap-operational.md), [bootstrap Rust](evals/bootstrap-rust.md), [coverage](evals/coverage.md). |

## Local CLI and evaluation (supporting capability)

**Problem solved.** Reaching Peritia's deterministic checks and evidence from
one local, dependency-free entry point, and measuring whether a capability
changes agent behavior without turning paid runs into CI or hiding negative
results.

**When to use.** Maintainers and agents running model-free catalog discovery,
validation, review evidence, economics audits, spec/implementation checks or
bootstrap inspection from a checkout; maintainers running explicit local
behavioral runs.

**Neural judgment.** The CLI makes no semantic decisions and calls no model in
model-free commands; the evaluation harness stages skills/cases, runs agents
only on explicit paid commands and lets humans interpret `expect:` lines and
audit reports. Semantic review stays in the relevant capability.

**Symbolic component.** Static noun+verb dispatch/help over existing scripts
with unchanged argv/stdout/stderr/exits/signals plus top-level first-run
`peritia init` (compact `.peritia/profile.json` v1 writer) and read-only
profile-scoped `peritia doctor`, wrapper exit 2 on unsupported usage and no
shell/flag rewriting/JSON wrapper; explicit assessment-vs-gate and
paid-vs-model-free boundaries; capability discovery/doctor and plan-only
activation planning as read-only CLI4 operations (no lock); explicit
project-local activation apply/rollback with exact plan-digest + `--yes`
approval, cooperative exclusive project lock at
`.peritia/activation/lock/owner.json` (live/unreadable/malformed/unknown-
version lock refusal exit 1 zero writes; verified stale-lock reclaim via
atomic claim/recheck/restore; own-token finally release), immediate
ancestor-path/target revalidation before mutations/state writes/compensation
(no-clobber exclusive create-link; fail-closed parent swap/symlink escape/
target appearance/drift/conflict race refusals), bounded durable intent
journal + preimage backup before mutation (temp+file fsync+atomic rename+
parent-directory fsync where supported, fail closed before mutation otherwise),
schema `1.0.0` receipt, observed failure recovery reporting over every
transaction target (verified restoration only when every touched target is
verified, otherwise `recovery-required` with expected/observed state, affected
targets, deduplicated errors and next steps), prior rollback ownership
preservation, observed reconciliation of interrupted transactions via the
existing rollback command (idempotent repeated recovery) and drift refusal,
plus additive read-only activation recovery/target status in existing `peritia
doctor` without writing, recovering or taking the lock; process-termination vs
power-loss/platform limits and POSIX macOS/Linux cooperative lock/revalidation
scope with documented same-user TOCTOU residual limits are documented; legacy
eval artifacts and evidence records with their identities. See [`cli.md`](cli.md)
for the CLI0–CLI4, first-run and activation contract and
[`evals/activation-concurrency.md`](evals/activation-concurrency.md) for
model-free concurrency evidence.

**Deterministic verification.** All model-free gates (`validate-skills`,
`eval check`, model-free CLI/eval/contracts tests, sensor parity,
`check-evidence`) and CLI parity/source-scan tests (CLI0–CLI3 read-only
commands, CLI4 read-only capability discovery/doctor and activation plan,
first-run init/doctor and activation apply/rollback; expanded CLI and
repository lib suites). Evidence pages record exact
commands/results and limitations; `eval economics`
reports observed tokens/time and marks unknown telemetry `unknown`.

**Result.** A reproducible local command surface for assessments, read-only/
plan-only capability discovery/doctor/activation planning, first-run explicit
project profile writing/read-only project doctor (including additive read-only
activation status) and explicit authorized project-local activation
apply/rollback with cooperative exclusive project lock/stale-lock safety/race
revalidation, bounded durable journal + preimage backup before mutation,
apply receipt, observed recovery/reconciliation (verified restoration vs
`recovery-required`), prior ownership preservation, drift refusal and
documented process-vs-power-loss plus POSIX/same-user residual limits, no new
recovery command, parity-tested against legacy scripts; a
published per-cell evidence inventory rather than an aggregate score.

**Limitations and unknowns.** The behavioral eval harness is frozen; paid
commands (`eval run`, `eval compare <skill> <n>`, `inspect --judge`) need
`opencode` and a provider and are local/explicit; recorded cost is per-draw and
not a CLI cost aggregate. CLI0–CLI3 read-only commands, CLI4 capability
discovery/doctor and activation plan, and `doctor` never write;
`init` writes only the explicit project profile, and activation apply/rollback
write only exact project-local native-root managed links and
`.peritia/activation/{journal,backup,receipt}.json` after explicit plan-digest +
`--yes` approval (never unmanaged/conflict/preserved/unexpected targets or
global/personal roots; latest transaction backup/receipt/journal is the
rollback/recovery target; failures observe every transaction target's actual
state and report verified recovery or `recovery-required` with next steps;
durability uses implemented file+parent fsync/atomic rename but does not claim
power-loss safety on unsupported filesystems/platforms; cooperative exclusive
project lock (`plan`/read-only doctor lock-free) with live/unknown/malformed/
permission refusal and safe stale reclaim plus immediate path/target race
revalidation covers POSIX macOS/Linux local project filesystems only, with
documented same-user TOCTOU limits, and no new recovery CLI; doctor status
read-only). Sync, installer, registry
distribution, npm/tarball packaging, native host adapters, contextual automatic
activation, deferred bootstrap authority/apply operations and bootstrap
plan/readiness/apply adapters remain unavailable (#68/#69/#70/#71/#88/#89).
No npm registry package, global install or second runtime exists; the
TypeScript pilot adds development-only tooling, not a runtime dependency.
Evaluation results are case- and version-specific and must be read with
`evals/coverage.md`.

**Evidence.** [`cli.md`](cli.md),
[`evals/cli-foundation.md`](evals/cli-foundation.md),
[`evals/cli-evidence-review.md`](evals/cli-evidence-review.md),
[`evals/cli-evaluation-operations.md`](evals/cli-evaluation-operations.md),
[`evals/cli-spec-bootstrap.md`](evals/cli-spec-bootstrap.md),
[`evals/capability-discovery.md`](evals/capability-discovery.md),
[`evals/capability-profiles.md`](evals/capability-profiles.md),
[`evals/first-run.md`](evals/first-run.md),
[`evals/activation-apply.md`](evals/activation-apply.md),
[`evals/coverage.md`](evals/coverage.md),
[`architecture.md`](architecture.md),
[`evals/architecture-core.md`](evals/architecture-core.md),
[`specs/active/SPEC-0143-composable-cli-foundation.md`](specs/active/SPEC-0143-composable-cli-foundation.md),
[`specs/active/SPEC-0152-architecture-core-baseline.md`](specs/active/SPEC-0152-architecture-core-baseline.md),
[`specs/active/SPEC-0172-first-run-experience.md`](specs/active/SPEC-0172-first-run-experience.md).

### Consumer claim

| Field | Claim |
| --- | --- |
| Interfaces | Skills: none; CLI operations: `peritia init`, `peritia doctor`, `peritia eval list`, `peritia eval check`, `peritia eval run`, `peritia eval compare`, `peritia eval inspect`, `peritia eval economics`, `peritia skill lint`, `peritia review packet`, `peritia review gate`, `peritia evidence run`, `peritia evidence audit`, `peritia spec check`, `peritia spec contract`, `peritia spec frontier`, `peritia spec project`, `peritia implementation contract`, `peritia implementation receipt`, `peritia bootstrap state`, `peritia bootstrap rust`, `peritia capability list`, `peritia capability show`, `peritia capability doctor`, `peritia activation plan`, `peritia activation apply`, `peritia activation rollback`. |
| Prerequisites | Node 24 ESM; a local checkout or absolute script path; an existing project directory for first-run `peritia init`/`peritia doctor` and activation apply/rollback; a model provider and explicit budget approval only for the paid `peritia eval run` and `peritia eval compare <skill> <n>` operations; a local eval store for evidence audits and economics reports; a readable `.peritia/profile.json` for `peritia activation plan`/`apply`/`rollback`, indexed skills and project-local native host roots, and an applied receipt/backup for rollback. |
| Observable outcome | Reproducible model-free listings, staging checks, lint reports, review/evidence assessments, spec/implementation/decision projections, bootstrap inspection, read-only capability inventory/doctor findings with resolved paths/source, overlaps, host status and recovery, a compact project `.peritia/profile.json` from `init` and a profile-scoped read-only doctor report of profile skills/hosts/roots/readiness/shadows/conflicts/recovery, a deterministic plan-only activation plan, explicit project-local activation apply/rollback outcomes with `createdAt`-deterministic journal/backup/receipt digests, observed recovery/reconciliation and drift-refusing restore/remove results, additive read-only doctor activation status, plus an explicit paid/model run or comparison when requested. |
| Effect and authority | Local dependency-free adapter over existing scripts; model-free commands are read-only assessments, `review gate` is an explicit fail-closed gate over caller-supplied trust, first-run `init` writes only the explicit project `.peritia/profile.json` (refusing existing without `--force`; no symlinks or global mutation) and `doctor` is read-only, capability discovery/doctor and activation plan are read-only/plan-only (no activation lock), explicit activation apply/rollback require exact plan-digest + `--yes` (apply) and hold cooperative exclusive project lock `.peritia/activation/lock/owner.json` (live/unknown/malformed/incompatible/unreadable refusal exit 1 zero writes; verified stale reclaim via atomic claim/recheck/restore; own-token finally release), revalidate ancestor path chain/exact target immediately before mutation/state write/compensation (no-clobber create-link; fail-closed parent swap/escape/target appearance/drift races), write bounded durable intent journal + preimage backup before mutation (same-directory temp + file fsync + atomic rename + parent-directory fsync where supported, fail closed before mutation otherwise), receipt state and managed project-local native-root symlinks (failure compensation touches only matching produced state, observes every transaction target and reports verified restoration or recovery-required with deduplicated errors while preserving prior rollback ownership; never unmanaged/conflict/unexpected/global mutation or recursive deletion), activation rollback verifies postimage, reconciles/restores matching interrupted-transaction targets or reports recovery-required with zero mutations on unexpected/unreadable state (refusing drift; failure reports verified prior-state recovery or recovery-required, never unverified reversion; repeated recovery idempotent), doctor reports read-only activation status without writing/recovering/taking the lock, and paid runs write local run artifacts; the wrapper adds no model, network, shell, trust, approval or merge authority. Process-termination ordering relies on implemented fsync/rename semantics; power-loss durability is not claimed on unsupported filesystems/platforms; supported lock/revalidation scope is POSIX macOS/Linux local project filesystems with no NFS/cross-user/distributed/global lock or sandbox/PKI claim and documented same-user TOCTOU residual limits. |
| Recovery and limitations | Missing checkout paths, unsupported nouns or verbs or invalid wrapper options exit 2 with stderr; a missing or malformed profile exits 2 with a `peritia init` hint; `init` refuses an existing profile without `--force` with zero writes; `doctor` suppresses unrelated global skills while reporting relevant profile shadows/conflicts and recovery plus additive read-only activation status (never writes/recovers/takes the lock/follows unsafe symlinks; broken/malformed state is an explicit finding); a missing eval store is an audit warning/finding, not a fake pass; unknown capability telemetry stays unknown and unsupported hosts are reported, not planned; activation apply/rollback refuse live/unknown/malformed/incompatible/unreadable locks and drift/missing/malformed/version-incompatible/unsafe state with exit 1 zero writes/removals (verified stale locks reclaimed safely), use a bounded durable journal + preimage backup before mutation with file+parent fsync/atomic rename where supported (fail closed before mutation; process termination vs power-loss/platform limits documented), revalidate path-chain/target before every mutation/state write/compensation with no-clobber create-link and fail-closed parent-swap/symlink-escape/target-appearance/drift/compensation-race refusals (no outside/unmanaged overwrite or recursive delete), preserve prior rollback ownership, observe every transaction target including the failed-mutation target and report per-target expected/observed state, affected targets, deduplicated errors and manual next steps (recovery fields only on failed receipts); interrupted journals are refused by apply and reconciled safely by rollback with idempotent repeated recovery and untouched unexpected/unreadable targets; journal/backup/receipt are the latest transaction only; cooperative lock/revalidation is POSIX macOS/Linux local project-filesystem scope with no NFS/cross-user/distributed/global lock or sandbox/PKI claim and documented same-user hostile race/TOCTOU limits; no automatic retries or new recovery CLI are provided; sync, installer, registry, distribution, npm/tarball packaging and contextual activation are planned and not available; explicit project-local activation apply/rollback is available; deferred bootstrap authority/apply operations remain unavailable. |
| Availability | `available` for delivered CLI0–CLI3 read-only commands and CLI4 read-only capability discovery/doctor and activation plan, model-free harness operations, plan-only capability profile resolver, first-run peritia init and peritia doctor (explicit profile writer and read-only profile-scoped doctor), and explicit project-local activation apply/rollback; `planned`/`not available`: sync, installer, registry, distribution, contextual activation. |
| Evidence maturity | `current` for model-free CLI conformance, parity tests, first-run init/doctor tests, activation apply/rollback protocol/integration tests, observed failure-recovery classification/fault-injection tests, capability discovery fixtures and economics audit; `inconclusive` for general behavior or outcome beyond per-case recorded evidence. |
| Provenance | [CLI contract](cli.md), [CLI foundation](evals/cli-foundation.md), [CLI evaluation operations](evals/cli-evaluation-operations.md), [CLI spec bootstrap](evals/cli-spec-bootstrap.md), [capability discovery](evals/capability-discovery.md), [capability profiles](evals/capability-profiles.md), [first-run](evals/first-run.md), [activation apply/rollback](evals/activation-apply.md), [activation recovery](evals/activation-recovery.md), [capability transparency](evals/capability-transparency.md), [coverage](evals/coverage.md). |
