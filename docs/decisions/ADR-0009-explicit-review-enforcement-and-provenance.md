# ADR-0009: Explicit review enforcement and producer provenance boundary

- **Status:** Accepted
- **Date:** 2026-12-17
- **Authority:** human — user confirmed the design in the grilled session on 2026-12-17 (Q1–Q6)
- **Source:** docs/specs/active/SPEC-0173-enforced-review-boundary.md, docs/specs/active/SPEC-0174-relevant-evidence-lineage.md, docs/specs/active/SPEC-0175-collector-evidence-hardening.md, https://github.com/ricardowendell/peritia/issues/107, https://github.com/ricardowendell/peritia/issues/106, docs/decisions/ADR-0003-portable-review-gate.md, docs/glossary.md

## Context

`ADR-0003` introduced a portable pure review gate over supplied
`ReviewPacket`/findings/verdict artifacts and explicitly deferred signed
identity or evidence verification. That remains useful for offline E1/E3
assessment, but #107 identified concrete integrity gaps: `evaluateReviewGate`
binds receipts to the packet's own subject/policy/check claims; `--input`
fixtures can embed trusted producers and authorized exceptions; assessment exits
0 for deny/incomplete; producer allowlisting is self-declared; and expiring
exceptions are not checked without a valid current time. Delivery of an
enforcement mode needs an explicit trust boundary without introducing PKI or
claiming a sandbox.

## Decision

- **Keep the pure assessment gate unchanged** for archived evaluation and
  existing frozen review fixtures/E3 artifacts. Rename nothing and preserve its
  `0`/`2` assessment exit contract.
- **Add an explicit enforced review boundary and CLI mode.** Enforcement obtains
  current subject/spec/policy/required-check facts through fresh local
  observation using a protected caller-controlled adapter/receipt handover and
  caller-supplied check descriptors (reusing collector logic where practical);
  a separate observation JSON file is not an enforcement authority source.
  Packet-embedded receipts remain claims, never observed execution, and fixture
  `--input`/embedded `gateOptions` are assessment-only. Missing observation is
  `incomplete`; stale/mismatched/removed-check/recomputed-packet cases `deny`.
- **Separation of authority and outcomes.** Caller authority (trusted producers,
  authorized exceptions, required checks, valid time) is supplied separately
  from the packet/fixture. Enforced exits are `0` only for `allow`, `1` for
  `deny`/`incomplete`/`requires_approval`, and `2` for invalid invocation/read/
  observation errors. `--now` is always validated when supplied; enforced mode
  requires an independent valid `now` when an exception has an expiry. The
  boundary never merges, pushes, writes approvals or claims authority beyond
  the caller's policy.
- **Explicit producer provenance.** Classify producer trust as `declared`,
  `structurally_validated`, `observed`, `independently_verified` or optionally
  `attested`. Producer allowlists remain compatibility/trust configuration, not
  authentication. Only protected caller-controlled handover supports observed or
  independently-verified claims; no default PKI or signature service is added,
  and shared workspace/process-permission residual risks are documented.
- **Caller/observed context owns relevance.** AC/OB eligibility mappings to
  deterministic predicates/runs or explicit semantic support belong to caller/
  observed context, not self-declared receipt/findings artifacts. Semantic
  support stays labeled judgment and never becomes deterministic proof. Existing
  artifact schema versions remain unchanged in this slice.
- **Keep schema/runtime parity and lineage fail-closed.** EvidenceReceipt runtime
  rejects absent `subject.base` to match the published v1 schema (explicit `base:
  null|digest` stays valid), differential fixtures/golden vectors cover
  timestamps, `derived_from`, unknown fields and duplicate predicates, and
  regrade eligibility requires a resolved immutable parent plus sufficient
  artifact and digest/identity match. Broader typed schemas for other evidence
  families remain a tracked #106 inventory item.
- **Collector descriptors declare effect class.** Add optional `effect_class`
  values `read_only`, `writes_ignored` and `unknown`, defaulting missing to
  explicit `unknown` with disclosure; invalid values are rejected. Descriptors
  remain caller-authorized commands and the class is never a sandbox claim.
- **Glossary terms recorded:** **Enforcement boundary**, **Producer provenance**,
  **Semantic support** and **Effect class** join the accepted vocabulary.

## Alternatives considered

- **Keep only the pure packet-based gate:** simplest, but cannot distinguish
  archived assessment from current authorization and leaves stale/self-authored
  packet approval possible; rejected.
- **Accept an explicit observation JSON file as enforcement authority:** keeps
  the CLI purely file-driven but a caller with equal filesystem/process
  permissions can forge it; rejected in favor of fresh local observation through
  a protected caller-controlled adapter, with residual risks documented.
- **Add PKI/signatures or a remote attestation service:** heavier trust
  infrastructure and operational dependency before a concrete consumer requires
  it; deferred. Protected local handover and explicit provenance levels are the
  bounded first step.
- **Bundle #106's full schema/typing migration into #107:** broadens three
  integrity fixes into a repository-wide contract redesign and risks churn;
  rejected. EvidenceReceipt parity stays in SPEC-0174 and broader schemas/types
  become a concrete #106 inventory deliverable.

## Consequences

- `SPEC-0173`–`SPEC-0175` and the accepted glossary terms encode the boundary;
  `docs/analysis/evidence/enforcement-boundary.md` and related evidence pages
  record threat model, commands and limits.
- `ADR-0003` remains accepted history for the pure assessment artifacts; this
  decision adds current-authorization semantics without claiming cryptography or
  merge authority.
- The schema/typing gap for review, implementation, experiment, profile and
  other evidence families is explicit and owned by #106, not silently implied by
  the single EvidenceReceipt schema.
- No runtime dependency, PKI, sandbox, policy/CI mutation, skill, paid draw or
  release tag is created by this decision.

## Related records

- [`ADR-0002`](ADR-0002-shared-evidence-kernel.md) — shared evidence vocabulary.
- [`ADR-0003`](ADR-0003-portable-review-gate.md) — portable pure review gate.
- [`docs/glossary.md`](../glossary.md) — accepted evidence and review terms.
- [`docs/specs/active/SPEC-0173-enforced-review-boundary.md`](../specs/active/SPEC-0173-enforced-review-boundary.md),
  [`SPEC-0174`](../specs/active/SPEC-0174-relevant-evidence-lineage.md) and
  [`SPEC-0175`](../specs/active/SPEC-0175-collector-evidence-hardening.md).
