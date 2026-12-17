# ADR-0005: Specification and implementation contracts are projections of Markdown intent

- **Status:** Accepted
- **Date:** 2026-12-16

## Context

Peritia already has Markdown specs with REASONS Prompt Notes, human-gated
`status: ready`, `spec-check` scope/dependency checks, a portable review packet
and fail-closed review gate, the shared evidence receipt vocabulary and the TDD
signature reader. M3 needs to preserve obligations and modality from spec to
prompt to implementation, prevent invented domain answers and stale scope, and
record honest implementation evidence. Adding a second authored representation,
a policy DSL or mandatory gates would duplicate authority, burden trivial
changes and break the frozen harness and portable skill boundary.

## Decision

- Keep existing Markdown/frontmatter authoritative. Contracts are deterministic
  projections with stable IDs bound to the raw spec digest; do not require a
  sidecar JSON file, new policy DSL or duplicate authoring. Any spec edit
  changes the digest and makes downstream prompts and receipts stale.
- Use two explicit vocabularies: `SpecContract`, `SpecReadinessReport`,
  `Obligation` and `Task profile` for specification intent; bootstrap keeps
  `Requirement` and activity-scoped `ReadinessReport`. `DecisionRecord` records
  accepted human decisions only; candidates and hypotheses stay in open
  questions or working text. `docs/glossary.md` holds accepted terms only.
- Select proportionality through an optional task profile
  (`trivial|bug|feature|refactor|spike|data-migration`); absence means a minimal
  standard core. Do not infer profiles from prose or require empty sections.
- Semantic authority comes from the existing human-owned `status: ready` gate
  and explicit user confirmation. Helpers report readiness and never set status
  or infer authority. Decision and glossary acceptance require caller-supplied
  human authority.
- Keep exact file paths as the scope rule. Keep `ReviewPacket`, `ReviewGate`,
  `review-code`, `pdlc` and the frozen eval harness unchanged; obligation IDs
  map to existing positional ACs and evidence receipts. Prompt frontmatter keeps
  `spec_sha` and adds generated `contract_sha`.
- Keep validators pure/read-only and opt-in. Repo-side helpers, including an
  optional transactional ADR/index helper, are used only when present; portable
  skills retain their documented procedure otherwise. TDD chronology is
  recorded evidence, never a quality claim. Behavioral comparisons remain
  staged until separate paid-budget approval.

## Alternatives considered

- **Authored JSON sidecar or new DSL for obligations/contracts:** rejected —
  duplicates the spec, drifts on edits and forces ceremony on small changes.
- **Reuse `ReadinessReport` and `Requirement` for spec readiness:** rejected —
  overloads two bounded contexts with different inputs and authority.
- **Treat `status: ready` as proof of semantic correctness:** rejected — it is a
  human readiness gate, not a verifier of invented domain facts; the helper
  reports unresolved blockers and never flips status.
- **Change ReviewPacket/pdlc to carry obligations:** rejected in this horizon —
  existing AC positions and embedded evidence receipts suffice; an adapter can
  follow after evidence.
- **Wire every new check into CI/spec-check immediately:** rejected — would
  retroactively fail the existing corpus and widen the frozen harness without
  evidence or a separate policy decision.
- **Treat TDD chronology or a self-asserted receipt as quality proof:** rejected —
  evidence must bind trusted producers and recorded outcomes; chronology alone
  is not correctness.

## Consequences

M3 can add deterministic contract fixtures, staged eval cases and optional
helpers without changing the frozen harness or skill portability. Dogfooding is
advisory on real specs first. Promoting any helper to a mandatory gate, changing
review artifacts or running paid behavioral comparisons requires a later human
decision record.
