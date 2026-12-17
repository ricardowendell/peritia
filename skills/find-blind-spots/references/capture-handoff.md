# Capture and handoff for micro-decision discovery

Load this reference when a discovery conversation needs to preserve its
working state or hand accepted intent to the project's existing records. This
slice is **read-only and proposal-only**: the interview writes no files and
never bypasses an approved apply path. Persistent draft capture and apply
remain outside this slice until #88 supplies that authority.

## Ephemeral conversation frontier

Maintain the **Conversation frontier** only in the conversation as an
ephemeral working set of **Micro-decision**s: their exact proposition,
identity, recommendation/trade-off/evidence pointer, human
acceptance/corrections/conditions, status, dependencies and authority. It is
not persisted, not an authority-bearing store, and is not a **DecisionFrontier**
unless the human explicitly authorizes persistence through the existing
project process.

For each item preserve:

- the exact proposition and scope/conditions the human accepted or rejected;
- evidence provenance and the recommendation/trade-off that was presented;
- user acceptance, corrections and conditions separately from agent proposals;
- status (open, accepted, rejected, deferred/reconsider, accepted risk) and
  dependency edges that reopen when an upstream premise changes;
- rationale authority: distinguish agent-proposed rationale from user-authored
  rationale; never invent user rationale, accepted risk owner or scope. Use
  existing REASONS dimensions only when applicable and without mandatory empty
  sections.

Reject, defer, reconsider, `back` and stop semantics remain
uncertainty-preserving (`references/question-graph.md`). Candidates and
hypotheses are excluded from the accepted glossary and downstream accepted
obligations. An accepted risk needs a named human owner and bounded scope.

## Compact natural-stop handoff

At a natural stopping point (or when the user asks for status/handoff) produce
a compact handoff, not a transcript dump:

```markdown
Conversation handoff
- Accepted material decisions: <exact decision + conditions + authority/provenance>
- Confirmed domain terms: <term/context/meaning + confirmation provenance>
- Unresolved blockers: <blocking questions still open>
- Deferred / accepted risks: <reason/defer or owner + bounded scope>
- Recommended next activity: <next activity; ready to explore / ready to implement>
```

Write `None` for empty groups rather than inventing content. Do not create a
duplicate ADR or glossary entry for routine reversible choices; offer existing
`record-decision` only for a real accepted human trade-off. Map accepted intent
through existing readiness/REASONS and domain projections rather than a
parallel knowledge model. Keep **ready to explore** distinct from **ready to
implement**; blocking questions prevent ready-to-implement.

## Proposal-only persistence

If the user requests persistence or applying decisions:

1. Propose an exact scoped patch naming the existing project destination
   (spec, glossary/domain owner, ADR via `record-decision`, or approved
   transaction), the exact change and its evidence. Follow the project's real
   conventions and stale-plan/approval-scope/dependency checks.
2. Canonical mutation requires separate explicit authorization for that exact
   patch and the existing approved semantics. Draft permission alone never
   authorizes canonical files.
3. When the authorized apply path is not available (as with the deferred #88
   authority/apply slice), stay **proposal-only** and coordinate #88. Never
   bypass the approved path or write files on your own initiative.
4. Default, declined, stopped or interrupted sessions perform no filesystem
   mutation. Existing `record-decision`/`groom-backlog` behavior and existing
   decision/domain contracts remain authoritative; do not create a parallel
   store, session database or workflow engine.
