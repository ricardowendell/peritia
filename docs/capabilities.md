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
legacy text mode is not read-only. Contextual activation/profiles are not
implemented.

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
with unchanged argv/stdout/stderr/exits/signals, wrapper exit 2 on unsupported
usage and no shell/flag rewriting/JSON wrapper; explicit assessment-vs-gate and
paid-vs-model-free boundaries; legacy eval artifacts and evidence records with
their identities. See [`cli.md`](cli.md) for the CLI0–CLI3 contract.

**Deterministic verification.** All model-free gates (`validate-skills`,
`eval check`, model-free CLI/eval/contracts tests, sensor parity,
`check-evidence`) and CLI parity/source-scan tests (19 CLI tests, 575 eval-lib,
319 lib, 90 bootstrap in the V2.12 baseline). Evidence pages record exact
commands/results and limitations; `eval economics` reports observed tokens/time
and marks unknown telemetry `unknown`.

**Result.** A reproducible local command surface for assessments, parity-tested
against legacy scripts; a published per-cell evidence inventory rather than an
aggregate score.

**Limitations and unknowns.** The behavioral eval harness is frozen; paid
commands (`eval run`, `eval compare <skill> <n>`, `inspect --judge`) need
`opencode` and a provider and are local/explicit; recorded cost is per-draw and
not a CLI cost aggregate. CLI0–CLI3 are read-only/evaluation; authority/apply
operations, bootstrap plan/readiness/apply adapters and CLI4 profiles/activation
are deferred (#88/#89). No npm registry package, global install or second
runtime exists; the TypeScript pilot adds development-only tooling, not a
runtime dependency. Evaluation results are case- and version-specific and must
be read with `evals/coverage.md`.

**Evidence.** [`cli.md`](cli.md),
[`evals/cli-foundation.md`](evals/cli-foundation.md),
[`evals/cli-evidence-review.md`](evals/cli-evidence-review.md),
[`evals/cli-evaluation-operations.md`](evals/cli-evaluation-operations.md),
[`evals/cli-spec-bootstrap.md`](evals/cli-spec-bootstrap.md),
[`evals/coverage.md`](evals/coverage.md),
[`architecture.md`](architecture.md),
[`evals/architecture-core.md`](evals/architecture-core.md),
[`specs/active/SPEC-0143-composable-cli-foundation.md`](specs/active/SPEC-0143-composable-cli-foundation.md),
[`specs/active/SPEC-0152-architecture-core-baseline.md`](specs/active/SPEC-0152-architecture-core-baseline.md).
