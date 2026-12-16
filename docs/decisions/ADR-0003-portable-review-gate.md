# ADR-0003: Portable review artifacts and a model-independent review gate

- **Status:** Accepted
- **Date:** 2026-12-16

## Context

`review-code` and pdlc `review`/`verify` already separate a review verdict from
merge authority, but review evidence, interpretive findings and the semantic
verdict were mixed in one agent turn and the repository had no portable
fail-closed gate that could reject a model approval over missing, red, stale,
untrusted, scope-violating or uncovered evidence. M0 delivered the shared
evidence receipt vocabulary and pure gate; `review-code` and historical eval
cases depend on the existing Markdown `VERDICT:` contract and read-only
guardrails. Changing pdlc's external state machine or introducing a new policy
engine would duplicate authority before the contract was proven.

## Decision

Use one portable in-repo review boundary, built on the M0 evidence contract:

- `ReviewPacket` binds one reviewed subject, spec digest, positional
  `AC-1..n` criteria, declared `files:` scope, declared checks, embedded
  canonical `EvidenceReceipt`s and claimed exceptions; it contains no findings
  or verdict.
- `ReviewFindings` carries interpreted findings (`blocking`, `should-fix`,
  `nit`) and AC dispositions bound to the packet digest; `ReviewVerdict` binds
  packet and findings digests and carries only the semantic reviewer decision
  (`APPROVE`, `REJECT`, `withheld`). It is not merge authorization.
- The pure `ReviewGateDecision` is independent of the semantic verdict:
  semantic `REJECT` blocks green evidence, model `APPROVE` never overrides
  non-allow evidence, and all contributing reasons are preserved. A valid
  authorized exception yields `requires_approval`, never automatic `allow`.
- Scope reuses `speccheck.mjs` semantics; evidence reuse uses exact
  subject/policy/input binding with no TTL; all #37 evidence bases are accepted
  when fresh/trusted and labeled, never presented as new execution.
- Keep the portable contract in ordinary `.mjs` modules; do not duplicate pdlc
  review/verify state or require pdlc/NSDH. Decide any pdlc adapter separately
  after E1 evidence.
- Preserve the existing Markdown `VERDICT:` contract and read-only reviewer in
  the skill integration; fallback without packet/runtime is labeled
  advisory/incomplete.

## Alternatives considered

- **Enforce review only through pdlc:** rejected for this slice — external
  harness dependency, pdlc state-machine change, no portable consumer contract.
- **Use the semantic verdict as authorization:** rejected — a model approval
  could override red/stale/untrusted evidence and blocking findings.
- **Add SHA/identity verification for exceptions:** rejected in M1 —
  speculative cryptography; caller-supplied authorization with explicit
  `requires_approval` and a documented trust limit is sufficient now.
- **New review framework/policy engine or universal DSL:** rejected — one pure
  module reusing the evidence contract and existing spec parser is enough.

## Consequences

The M1 sequence is SPEC-0126 (offline artifacts/fixtures), SPEC-0127 (read-only
collector), SPEC-0128 (`review-code` integration/E1), and budget-gated
SPEC-0129 (E3 comparison). Glossary terms live in `docs/glossary.md`. Future
stable obligation IDs from #40/#39 can extend the positional criteria without
breaking the packet/verdict digest chain. Policy retirement, signed identity
verification and pdlc enforcement remain separate decisions.
