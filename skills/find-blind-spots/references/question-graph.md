# Question graph and accepted risks

Use this reference after mapping the decision tree of a plan or design.

## Branch states

- Maintain the active branches as a **Conversation frontier** in the
  conversation, not as a file or persisted store. Each branch is one
  **Micro-decision** with its proposition, recommendation/trade-off, evidence
  pointer, status and dependencies.
- For each significant assumption, failure mode, boundary or ownership gap,
  choose one state: resolved by an answer, explicitly deferred with a reason,
  or an accepted risk.
- Keep the blocking/non-blocking distinction. A **blocking question** prevents
  a matching spec from becoming `ready`; a **non-blocking question** is useful
  follow-up that does not stop safe work.
- A proposal under discussion is a **candidate**. An uncertain statement is a
  **hypothesis**. A **decision** is the human's explicit choice with a trade-off;
  do not treat a candidate or hypothesis as authority.

## Recording in a spec

When a spec records the questions in `## Open Questions`:

- mark each item `[blocking]` or `[non-blocking]`; unmarked defaults blocking;
- write a dependency as `(depends on Q-n)`;
- cycles and unknown dependencies stay unresolved and block readiness;
- `None` or an absent section means no open questions.

An accepted risk is a known unresolved risk, not a resolved question. Record it
only with a named human **owner** and a bounded **scope**:

```markdown
- New query may be slow; owner: @data-owner; scope: read-only export preview.
```

Missing owner or scope means it is still unresolved — ask, do not fill it in.
A trivial or local change takes the short path with no glossary, ADR or
decision ceremony.

## Micro-decision commands and consent

- Natural language is primary; optional shortcuts are `y`/`yes`, `n`/`no`,
  an option number, `why`, `evidence`, `skip`/`defer`, `back`, `status` and
  `done`.
- Clarification commands (`why`, `evidence`, `status`) never advance the
  frontier. `n`/`no` rejects the exact proposition rather than accepting its
  inverse. `skip`/`defer` keeps the branch blocking and preserves any stated
  reason. `back` reopens affected dependent decisions when a premise changes.
  `done` never resolves remaining blockers.
- Acceptance binds only the exact proposition and conditions presented in that
  turn; silence, ambiguity, discussion, a stop request or a correction never
  implies consent. Corrections revise or reopen the affected branch and its
  dependents instead of defending the prior recommendation.

## Stop condition

Stop when every material branch is resolved or explicitly deferred with a
reason, remaining risks are recorded as accepted with a named human owner and
bounded scope, or the change is trivial/local and needs no further interview.
Do not use a fixed question quota or manufacture ceremony. If the user stops
early, leave unresolved blocking questions open (they still prevent readiness)
rather than treating silence as closure. End with solid decisions, accepted vs
unresolved risks and the one thing that would change the plan.

## Domain language

Use only terms confirmed by the user or source docs. If a term is ambiguous or
two words name the same concept, ask which one is canonical. Do not invent
definitions, invariants or domain names. Candidate vocabulary stays in working
text or open questions until a human confirms it; a decision record is written
only after a real trade-off is chosen (see `record-decision`).

## Checking the shape

When the host repo provides `scripts/spec-contract.mjs`, run it read-only on
the spec to see projected question IDs, dependencies, risk ownership and
readiness. It never writes files, flips status or grants authority. Without the
helper, check the markers and owners manually and label the result advisory.

## Decision and domain handoff

- A real human decision with a trade-off may be recorded only through the
  existing `record-decision` skill (or the user's existing process). Offer the
  handoff; never write an ADR or update the accepted glossary yourself, never
  invent rationale, and never propose a record for candidates, hypotheses,
  reversible local choices or trivial changes.
- Confirmed domain terms require explicit human confirmation and provenance and
  belong in the project's existing glossary/domain document through the user's
  normal process. Unconfirmed terms stay in working text or open questions.
- Loading `domain-modeling.md` guides terminology, concrete examples,
  invariants, bounded contexts and code/docs cross-checks; it does not create a
  mandatory glossary, context map or domain-modeling skill.
- At a natural stop use the compact handoff in `capture-handoff.md`
  (accepted material decisions with exact conditions/provenance, confirmed
  terms, unresolved blockers, deferred items/accepted risks, recommended next
  activity; ready-to-explore vs ready-to-implement). The handoff and working
  **Conversation frontier** stay read-only and in-conversation. Persistence
  requests are proposal-only exact patches to existing spec/glossary/ADR
  destinations; canonical mutation needs separate explicit authorization and
  existing `record-decision`/approved transaction semantics, with no bypass of
  #88 and no writes on default/decline/stop.
