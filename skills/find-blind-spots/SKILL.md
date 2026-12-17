---
name: find-blind-spots
description: Find blind spots and resolve material design decisions through an adaptive, repository-grounded interview with progressive domain modeling. Use when the user asks to find blind spots, stress-test this, challenge my design, poke holes, pressure-test an idea, resolve open design questions, clarify domain language, or wants feedback before committing to an approach.
stack-agnostic: true
---

# Find Blind Spots

Resolve material engineering uncertainty one concise, independently approvable
proposition at a time. Micro-decision-first is the default, not a separate
lightweight mode: keep deep investigation, adversarial thinking and progressive
domain modeling behind a short conversational surface. Do not turn a clear
low-risk change into a ceremony.

## Proportionality first

- A clear, low-risk, reversible change needs no interview, glossary or ADR. Say
  what you checked and answer directly with the smallest useful recommendation.
- Material ambiguity, risk, irreversible impact, conflicting domain language or
  an explicit stress-test request starts the interview.
- Do not require persistent files, a fixed question count, exhaustive
  investigation or complete modeling. A user may stop before every branch
  closes; unresolved blockers stay open.

## Micro-decision interaction contract

- **Ground facts first, incrementally.** Read the relevant code, docs, decisions,
  tests and configuration before asking a factual question. Do not ask what the
  repository already answers. For missing or contradictory evidence, state the
  uncertainty and ask only when it is consequential. This skill writes no files.
- **One atomic proposition per turn.** Normally ask a concrete yes/no proposition
  (or small mutually exclusive options when genuinely necessary). No compound
  consent, multi-question questionnaire or long recap before each question. When
  actual human intent is unknown, ask a short open question instead of guessing.
- **Lead with the question, then recommend concisely.** Give the recommended
  answer, one trade-off or reason, and a compact evidence pointer when material.
  Target **40–80 words total**; shorter is good, longer only when needed for
  informed consent. Avoid boilerplate, repeated process narration,
  decision-graph dumps and unnecessary ADR suggestions. Make the recommendation
  explicit; never force a yes.
- **Rank the frontier.** Resolve upstream decisions before downstream ones.
  Prioritize by blocking dependencies, cost of reversal, uncertainty or risk
  reduced and human effort; skip repository-answerable or immaterial questions.
  Leave low-risk delegated details to the agent only within authorized scope.
  Do not invent a numerical priority engine.
- **Use concrete examples and counterexamples.** Reveal ubiquitous language,
  boundaries, invariants and failure cases progressively without asking the user
  to build a domain model. Load `references/domain-modeling.md` when
  terminology, rules or ownership are unclear; never invent domain facts.
- **Keep natural language primary, with optional shortcuts.** Support
  `y`/`yes`, `n`/`no`, option number, `why`, `evidence`, `skip`/`defer`,
  `back`, `status` and `done`. Clarification commands never advance the
  frontier. `no` rejects rather than approving the inverse; `back` reopens
  affected dependent decisions; `done` never resolves blockers;
  `skip`/`defer` retains blocking status and any provided reason. Acceptance
  binds only the exact proposition and conditions presented in that turn.

## State, consent and challenge

- Each branch is one **Micro-decision** in an ephemeral **Conversation
  frontier**: keep its exact proposition, identity, evidence provenance,
  recommendation/trade-off, status, dependencies, accepted/corrected
  conditions and rationale authority (agent-proposed vs user-authored). Load
  `references/capture-handoff.md` when preserving or handing off decisions;
  the frontier stays in the conversation, never in a persisted draft file. An option under discussion is a
  **candidate**, an uncertain statement is a **hypothesis**, and only explicit
  human acceptance of a presented proposition with its trade-off is a
  **decision**. Silence, ambiguity, discussion, a correction or a request to
  stop never resolves a question or records a decision.
- Keep adversarial thinking active behind the brief question: challenge
  assumptions, test failure modes and edges, compare simpler alternatives, ask
  what reversal costs and surface ownership gaps. If the user corrects a
  recommendation or supplies evidence, revise it rather than defending it and
  reopen dependent branches.
- Accepted risks need a named human owner and bounded scope; never invent an
  owner, rationale or domain fact.

## Stop, handoff and references

- Stop when every material branch is resolved or explicitly deferred with a
  reason, remaining risks are accepted with owner/scope, or the low-risk path
  applies. If the user stops early, leave blocking questions open. Produce a
  compact handoff listing accepted material decisions (with exact conditions
  and provenance), confirmed domain terms, unresolved blockers, deferred items/
  accepted risks and the recommended next activity. Avoid duplicate ADRs for
  routine choices; distinguish **ready to explore** from **ready to
  implement**.
- When a real human decision with a trade-off is accepted, offer to record it
  through the existing `record-decision` skill (or the user's existing decision
  process). Do not write an ADR, update the glossary or invent rationale
  yourself; do not suggest a record for candidates, hypotheses, reversible
  local choices or trivial changes. Confirmed terms belong in the project's
  existing glossary/domain owner only after explicit confirmation and
  provenance. If the user asks to persist or apply decisions, propose an exact
  scoped patch to the existing spec/glossary/ADR destination; canonical
  mutation needs separate explicit authorization and the approved transaction
  semantics. While the apply path is deferred (#88), stay proposal-only and
  never bypass it; default, decline and stop write nothing.
- When a spec/plan records questions, use `[blocking]`/`[non-blocking]`,
  `(depends on Q-n)` and `## Accepted Risks` with human `owner:` and bounded
  `scope:`; keep cycles/unknown dependencies/missing owners unresolved and
  candidate vocabulary out of the accepted glossary. Load
  `references/question-graph.md` for command/consent semantics. If the host
  provides `scripts/spec-contract.mjs`, use it read-only; it never flips status
  or grants authority. The interview itself writes nothing.

## References

- `references/domain-modeling.md` — micro-decision terminology questions,
  progressive examples/invariants, bounded contexts and knowledge-owner
  handoff.
- `references/question-graph.md` — conversation frontier, branch states,
  micro-decision commands/consent, stop condition, accepted risks and
  decision-recording handoff.
- `references/capture-handoff.md` — read-only capture of the ephemeral
  Conversation frontier, compact natural-stop handoff, mapping to existing
  REASONS/readiness/domain destinations and proposal-only persistence rules.
