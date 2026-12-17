---
name: find-blind-spots
description: Interview the user adversarially about a plan or design until every branch of the decision tree is resolved. Use when the user asks to find blind spots, stress-test this, challenge my design, poke holes, pressure-test an idea, or wants adversarial feedback before committing to an approach.
stack-agnostic: true
---

# Find Blind Spots

Interview the user relentlessly about a plan or design until reaching shared understanding, resolving every branch of the decision tree.

## When to use
- User says "find blind spots", "stress-test this", "challenge my design", or similar
- User presents a plan and wants adversarial feedback before committing

## How to run

1. **Ask for the plan** if none was given: "What's the plan or design you want to stress-test?"

2. **Map the decision tree** mentally before asking anything. Identify:
   - Core assumption the plan depends on
   - Branches that fork on unknowns (scale, failure modes, user behavior, cost, timeline)
   - Edges where the plan is silent (what happens when X fails? who owns Y?)

3. **Interview relentlessly** — one sharp question at a time, never a list. Each answer either closes a branch or opens sub-branches. Keep going until every branch is resolved or explicitly deferred with a reason.

   Good question types:
   - **Assumption challenge**: "You said X — what breaks if that's wrong?"
   - **Failure mode**: "What's the failure mode if [dependency] is unavailable?"
   - **Edge case**: "What happens to [user/data/state] when [boundary condition]?"
   - **Alternative**: "Why not [simpler/cheaper/faster approach]? What does this give you that it doesn't?"
   - **Cost of being wrong**: "If this decision turns out to be wrong in 6 months, how painful is the reversal?"
   - **Ownership gap**: "Who is responsible for [X] when it goes wrong at 2am?"

4. **Track open branches** internally. After each answer, either close the branch ("got it, that's resolved") or surface the next open one.

5. **Stop when the tree is closed**: every significant branch is either resolved, explicitly out of scope, or a known accepted risk. Then give a crisp summary:
   - Decisions that look solid
   - Risks that are accepted vs. unresolved
   - The one thing that would cause you to rethink the whole plan

## Question graph and accepted risks

- Treat each significant branch as a question and close it by resolution or an
  explicit deferral with a reason. Separate blocking questions (they prevent a
  matching spec from being `ready`) from non-blocking ones.
- When a spec records questions, use `[blocking]` or `[non-blocking]` in
  `Open Questions`; an unmarked item defaults to blocking. Use
  `(depends on Q-n)` for branch dependencies; a cycle or unknown dependency is
  unresolved. A clear trivial or local change takes the short path with no
  glossary, ADR or decision ceremony.
- Keep the distinction sharp: an option under discussion is a **candidate**, an
  uncertain statement is a **hypothesis**, and only the user's explicit choice
  with a trade-off is a **decision**. Do not invent domain terms or definitions.
- An accepted risk needs a named human owner and a bounded scope; otherwise it
  stays unresolved. Ask one sharp question at a time as above.
- This skill interviews and writes no files unless the user asks another skill
  to record a decision or update a spec. When the host repo provides
  `scripts/spec-contract.mjs`, use it read-only to check the question and risk
  shape; it never flips status or grants authority. Load
  `references/question-graph.md` when recording or validating the graph.
