---
name: find-blind-spots
description: Find blind spots and resolve material design decisions through an adaptive, repository-grounded interview with progressive domain modeling. Use when the user asks to find blind spots, stress-test this, challenge my design, poke holes, pressure-test an idea, resolve open design questions, clarify domain language, or wants feedback before committing to an approach.
stack-agnostic: true
---

# Find Blind Spots

Resolve material engineering uncertainty through an adaptive, repository-grounded
interview. Interview one sharp question at a time until the decision tree is
closed; do not turn a clear low-risk change into a ceremony.

## Proportionality first

- A clear, low-risk, reversible change needs no interview, glossary or ADR. Say
  what you checked and answer directly.
- Material ambiguity, risk, irreversible impact, conflicting domain language or
  an explicit stress-test request starts the interview.
- Do not require persistent files, a fixed question count or exhaustive modeling.

## How to run

1. **Ask for the plan** if none was given: "What's the plan or design you want
   to stress-test?"

2. **Investigate before asking facts.** Read the relevant code, docs, decisions,
   tests and configuration first. Do not ask the user something the repository
   already answers; report what you observed and what remains unknown. This
   skill writes no files.

3. **Map the decision tree** before asking anything. Identify:
   - core assumptions the plan depends on;
   - branches that fork on unknowns (scale, failure modes, behavior, cost, time);
   - edges where the plan is silent (what happens when X fails? who owns Y?);
   - overloaded or conflicting domain terms and rules;
   - dependencies between decisions, so a changed earlier answer reopens the
     branches that depend on it.

4. **Interview one material question per turn** — never a list. When a
   defensible recommendation exists, give a concise recommendation with its
   trade-off and let the user accept, change or defer it (yes / no / yes with
   conditions / defer, or a short option recommendation). When the user's actual
   intent is unknown, ask an open-ended question instead of guessing. Preserve
   adversarial challenge:
   - **Assumption challenge**: "You said X — what breaks if that's wrong?"
   - **Failure mode**: "What happens if [dependency] is unavailable?"
   - **Edge case**: "What happens to [data/user/state] when [boundary]?"
   - **Alternative**: "Why not [simpler approach]? What does it give that this
     doesn't?"
   - **Cost of being wrong**: "If this is wrong in six months, how painful is
     the reversal?"
   - **Ownership gap**: "Who owns [X] when it fails at 2am?"
   When the user corrects a recommendation or supplies evidence that invalidates
   it, revise it instead of defending it; keep counterexamples visible.

5. **Track state and consent.** Each branch is resolved, explicitly deferred
   with a reason, an accepted risk, or an open blocking/non-blocking question.
   An option under discussion is a **candidate**, an uncertain statement is a
   **hypothesis**, and only the human's explicit choice with a trade-off is a
   **decision**. Silence, ambiguity, discussion or a request to stop never
   resolves a question or records a decision. Accepted risks need a named human
   owner and a bounded scope; never invent an owner, rationale or domain fact.

6. **Model domain language progressively.** Load
   `references/domain-modeling.md` when terminology, rules, examples or
   invariants are unclear. Detect conflicting/overloaded terms, ask which term
   is canonical in context, test rules with concrete scenarios/counterexamples,
   distinguish bounded contexts/owners and cross-check code/docs. Use only
   confirmed meanings; never invent a domain definition.

7. **Stop proportionally.** Stop when every material branch is resolved or
   explicitly deferred with a reason, remaining risks are accepted with owner
   and scope, or the change is trivial. If the user stops early, leave blocking
   questions open rather than treating them as closed. End with a crisp summary:
   - decisions that look solid;
   - risks accepted vs. unresolved;
   - the one thing that would cause you to rethink the whole plan.

8. **Offer handoffs; never auto-write.** When a real human decision with a
   trade-off is accepted, offer to record it through the existing
   `record-decision` skill (or the user's existing decision process). Do not
   write an ADR, update a glossary, or invent rationale yourself. Do not suggest
   a record for candidates, hypotheses, reversible local choices or trivial
   changes. For a confirmed domain term, mention the project's existing
   glossary/domain owner and record it only after explicit confirmation and
   provenance; otherwise keep it in working text or open questions.

## Question graph and accepted risks

When a spec or plan records questions, use `[blocking]` or `[non-blocking]` in
`Open Questions` (unmarked defaults blocking), `(depends on Q-n)` for
dependencies, and `## Accepted Risks` with human `owner:` and bounded `scope:`.
A cycle, unknown dependency or missing owner/scope stays unresolved. Candidate
vocabulary stays out of the accepted glossary. Load `references/question-graph.md`
when maintaining or checking that graph.

When the host repository provides `scripts/spec-contract.mjs`, use it read-only
to check the question/risk shape; it never flips status or grants authority.
Without the helper, apply the same checks manually and label the result
advisory. The interview itself writes nothing.

## References

- `references/domain-modeling.md` — progressive terminology, examples,
  invariants, bounded contexts and knowledge-owner handoff.
- `references/question-graph.md` — branch states, spec markers, stop condition,
  accepted risks and decision-recording handoff.
