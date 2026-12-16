---
id: SPEC-0128
title: review-code consumes the packet and keeps findings separate from verdict
status: implemented
priority: P0
task: TASK-130
milestone: V2.1.0
capabilities:
  - evidence
  - evals
created_at: 2026-12-16
updated_at: 2026-12-16
source_docs:
  - backlog/tasks/task-130 - review-assemble-the-evidence-packet-before-the-semantic-verdict.md
  - https://github.com/ricardowendell/peritia/issues/38
  - docs/strategy/v2/reconciliation.md
  - docs/glossary.md
  - docs/decisions/ADR-0003-portable-review-gate.md
  - docs/specs/active/SPEC-0126-review-packet-gate.md
  - docs/specs/active/SPEC-0127-review-packet-collector.md
  - docs/milestones/V2.1.0.md
related_decisions: []
depends_on:
  - SPEC-0126-review-packet-gate
  - SPEC-0127-review-packet-collector
blocks: []
files:
  - scripts/check-review-gate.mjs
  - scripts/lib/review-integration.test.mjs
  - skills/review-code/SKILL.md
  - skills/review-code/references/evidence-packet.md
  - docs/analysis/controlled-language/arms/06-review-code-3.json
  - docs/analysis/controlled-language/arms/07-review-code-4.json
  - docs/evals/controlled-language.md
  - scripts/lib/controlled-language-screen.test.mjs
  - docs/evals/review-gate-integration.md
  - docs/specs/active/SPEC-0128-review-code-integration.md
tests:
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0128-review-code-integration.md
  - node --test scripts/lib/review-integration.test.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/check-sensor-parity.mjs
---

# SPEC-0128: review-code consumes the packet and keeps findings separate from verdict

> **M1 third slice.** Groomed 2026-12-16 for horizon `V2.1.0` (issue #38,
> portfolio M1), after SPEC-0126 and SPEC-0127 merged. It integrates the packet
> and gate into `review-code`, adds a read-only gate CLI and records E1
> current-vs-enforced replay evidence; no pdlc or frozen eval-harness edit and no
> paid behavioral run.

## Purpose

The portable packet, findings, verdict and gate exist and a collector can
produce packets read-only, but `review-code` still mixes evidence, findings and
verdict in one model reply and has no enforced path that prevents a model
APPROVE over red/stale/scope-violating/untrusted evidence. This slice makes the
existing read-only reviewer consume a fresh packet when available, separates
its interpreted findings and AC dispositions from its semantic verdict, and
preserves the existing Markdown `VERDICT:` contract, refusal conditions and
read-only guardrails. When no packet/runtime is available, the legacy review is
explicitly advisory/incomplete rather than silently claimed as enforced.

## Scope

- **F0 — read-only gate CLI.** Add `scripts/check-review-gate.mjs` (ordinary
  Node ESM, no dependency) that loads a SPEC-0126 packet/findings/verdict and
  optional gate inputs (`trustedProducers`, `authorizedExceptions`, `now`),
  calls `evaluateReviewGate` from `scripts/lib/review-gate.mjs`, prints the
  decision/reasons/disclosures (JSON with `--json`, compact human otherwise)
  and exits 0 for any valid gate result; exit 2 for usage/read/validation
  errors with stderr diagnostics. Accept `--input <file>` containing a frozen
  fixture shape (`{packet, findings, verdict, gateOptions?}`) and/or
  `--packet/--findings/--verdict` files; repeatable `--trusted-producer`,
  `--authorized-exception <file>`, `--now <iso>`. Never writes and never calls a
  model/network; unknown flags/options fail closed.
- **F1 — skill packet consumption and findings/verdict separation.** Update
  `skills/review-code/SKILL.md` and add a progressively loaded
  `skills/review-code/references/evidence-packet.md`:
  - When a fresh packet is supplied or collected read-only with
    `scripts/review-packet.mjs`, verify its packet digest and current
    subject/spec/working-tree match before reviewing. A stale, mismatched,
    incomplete-collection or untrusted/missing-required-evidence packet blocks
    approval: report `withheld`/`REJECT` as appropriate and name why; never
    silently refresh/rewrite the packet or edit code.
  - Keep interpreted `ReviewFindings` (severity `blocking|should-fix|nit`,
    criterion/rule, file:line, evidence, expected/observed/action) separate
    from `ReviewVerdict` (semantic `APPROVE|REJECT|withheld`) and from
    `ReviewGateDecision`; every AC gets a disposition/evidence. Semantic
    `REJECT` remains blocking even with green evidence; model `APPROVE` cannot
    override a non-allow gate. Authorized exceptions are caller-supplied and
    yield `requires_approval`, never model-minted approval.
  - Preserve the existing human-facing Markdown output (`VERDICT:`, `SPEC:`,
    `RANGE:`, `GATES:`, `FINDINGS:`, `## Evidence`, `## Not verified`), the
    refusal conditions, no-spec handling, risk profile/proportionality and
    read-only guardrails (`git status` before/after unchanged; never edits,
    commits, merges, pushes or fixes code; never installs/network). Add a
    `GATE:` line reporting the enforced gate decision/reason summary when the
    gate runs; when no fresh packet/runtime exists, keep legacy semantic
    output but mark `GATE: incomplete — advisory review (no fresh packet)` so
    it is not mistaken for enforced evidence. Existing corpus assertions on
    `VERDICT:` words remain valid.
  - No mandatory full scan/new tooling; progressive loading of
    `references/evidence-packet.md` only when packet/gate work applies.
  - Because `review-code/SKILL.md` is a frozen controlled-language surface,
    refresh the two controlled-language corpus records for review-code
    (`06-review-code-3`, `07-review-code-4`) to the new surface hash and append
    the new controlled packet/gate section to their B/C/D arms while preserving
    all existing obligations/literals; `check-controlled-language` must report
    12 cases / 0 findings. Record the current corpus hash in
    `docs/evals/controlled-language.md` while keeping the historical screen
    corpus hash/result visible, and update the hash assertion in
    `scripts/lib/controlled-language-screen.test.mjs`; the paid screen result is
    unchanged and remains tied to its original corpus.
- **F2 — E1 replay/current-vs-enforced evidence.** Add
  `scripts/lib/review-integration.test.mjs` and
  `docs/evals/review-gate-integration.md`:
  - Deterministic replay of the 13 frozen SPEC-0126 fixtures through
    `evaluateReviewGate`, comparing legacy semantic-only behavior (APPROVE
    unless verdict REJECT/withheld) with enforced gate outcome. Report which
    legacy APPROVE cases are blocked (`red-required-model-approve`,
    `stale-output`, `changed-required-subject`, `scope-violation`,
    `forged-untrusted-receipt`, `missing-ac-coverage`,
    `unauthorized-exception`, `blocking-finding-approve`), which remain allowed
    (`healthy-diff`, `optional-check-failing`, `valid-reused-receipt`), which
    require approval (`authorized-exception`) and which both reject
    (`semantic-reject-green`); include exact counts/denominators, zero paid
    draws and no unsupported rate.
  - Tests must spawn the gate CLI on fixtures/JSON, verify exit/report behavior
    and unknown-option failure, verify skill/reference text preserves the
    contract phrases/read-only/no-self-approval boundaries, and assert replay
    results match the report table. No model calls, network or writes to the
    reviewed repo.
- **F3 — correction/adapter boundary.** Keep `review-gate.mjs`,
  `review-collector.mjs`, `evidence-contract.mjs` and `speccheck.mjs`
  unchanged; do not add a pdlc adapter or new eval assertion/command; the pdlc
  adapter decision remains a separate ADR/task after this E1 evidence.

**Blast radius.** One read-only CLI, one test, `review-code` skill + one new
reference, the two frozen controlled-language review-code arm records plus the
controlled-language evidence page hash note and its screen-test hash assertion,
one E1 evidence doc and this spec. No edit to existing contract helpers, eval
harness, pdlc, other skills or `package.json`.

## Non-Goals

- No paid/E3 behavioral evaluation or claim of actual agent use/rates; that is
  budget-gated SPEC-0129.
- No pdlc review/verify state-machine change or mandatory pdlc dependency; no
  new policy engine/review framework/DSL.
- No new packet/evidence schema, signature identity trust model or automatic
  exception minting; no TTL.
- No change to existing `VERDICT:` tokens, refusal conditions, read-only
  reviewer boundary, frozen eval harness or historical evidence.

## Flow

1. Add the read-only gate CLI over `evaluateReviewGate` and test fixture/input
   handling.
2. Update `review-code` skill workflow and add progressive
   `references/evidence-packet.md` for packet freshness, findings/verdict
   separation, gate output and advisory fallback.
3. Write deterministic current-vs-enforced replay tests and the E1 report with
   exact fixture table and limitations.
4. Run named tests/gates; verify only declared files changed.

## Acceptance Criteria

1. `scripts/check-review-gate.mjs` evaluates packet/findings/verdict through
   the existing pure gate, supports `--input`/separate files/trusted producers/
   authorized exceptions/`now`/`--json`, exits 0 for valid results and 2 for
   usage/read errors, and performs no writes/network/model calls.
2. `skills/review-code/SKILL.md` + `references/evidence-packet.md` require
   fresh packet verification, separate `ReviewFindings`/`ReviewVerdict`/
   `ReviewGateDecision`, with semantic REJECT blocking and model APPROVE unable
   to override non-allow gates; preserve the existing Markdown verdict
   contract, refusal conditions, proportionality and read-only guardrails;
   explicitly label no-packet legacy review `advisory`/`GATE: incomplete`.
3. The 13-fixture E1 replay compares legacy semantic-only behavior with enforced
   gate outcomes deterministically; report records exact table, blocked false
   approvals, allowed healthy/reused/optional cases, requires-approval
   exception and semantic-reject preservation, with zero paid draws and stated
   limitations.
4. `node --test scripts/lib/review-integration.test.mjs`, `spec-check`,
   `validate-skills`, `check-controlled-language`,
   `eval.mjs check --root skills` and sensor parity pass; only files in this
   spec's scope change (existing contract helpers, skill guardrails, eval
   harness, pdlc and package unchanged beyond the declared skill integration).

## Open Questions

- None blocking; E3 behavioral comparison and pdlc adapter decision are
  explicitly separate later slices/decisions.

## Prompt Notes

- Requirements: packet-driven review, separate findings/verdict/gate, fail
  closed, preserve Markdown/read-only/refusal contract, E1 replay evidence.
- Entities: ReviewPacket, ReviewFinding, ReviewVerdict, ReviewGateDecision,
  Review exception, advisory fallback.
- Approach: gate CLI → skill/reference update → E1 replay tests/report → gates.
- Structure: `scripts/check-review-gate.mjs`,
  `scripts/lib/review-integration.test.mjs`,
  `skills/review-code/SKILL.md`,
  `skills/review-code/references/evidence-packet.md`,
  `docs/evals/review-gate-integration.md`.
- Norms: stdlib-only Node ESM; deterministic offline tests; English; no invented
  rates/claims; preserve existing skill frontmatter/name and guardrails.
- Safeguards: never edit scoped files, never self-approve over gate, never mint
  exceptions, never write repo/model/network in CLI/tests, no eval/pdlc changes.
- Tests: `node --test scripts/lib/review-integration.test.mjs`, `spec-check`,
  `validate-skills --root skills`, `eval.mjs check --root skills`,
  `check-sensor-parity.mjs`.

## Results

Implemented and merged 2026-12-16. Added read-only
`scripts/check-review-gate.mjs`, updated `skills/review-code/SKILL.md` with
progressive `skills/review-code/references/evidence-packet.md`, refreshed the
two controlled-language review-code arm records and evidence-page hash note
(historical paid result unchanged), and recorded deterministic E1 replay of all
13 frozen fixtures in `docs/evals/review-gate-integration.md` (8 unsafe legacy
approvals blocked, 3 valid allowed, 1 requires approval, 1 semantic reject
preserved; zero paid draws). Five integration tests, spec-check,
validate-skills, eval check, controlled-language, sensor parity and all local
gates passed; an independent reviewer approved before merge.
