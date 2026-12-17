# Progressive domain modeling

Load this reference when a plan or question depends on unclear terminology,
conflicting rules, invariants or ownership. Domain modeling here is a technique
inside discovery, not a separate public skill and never a mandatory file tree.

## Discover existing knowledge owners first

Before naming or changing anything, inspect the repository for existing owners:
glossary/domain documents, product/architecture docs, decisions/ADRs, specs,
tests and code. Follow the project's real paths and conventions. Do not assume
`GLOSSARY.md` or `CONTEXT.md` exists, and do not create a new glossary, context
map or ontology unless the user explicitly asks through the project's own
process. Preserve existing terms and owners.

## Sharpen language

- Treat a terminology or rule clarification as a **Micro-decision**: one term
  or meaning per turn, with a recommended canonical meaning and its trade-off
  or evidence pointer; acceptance binds only the exact term/context presented.
- Notice when a term is overloaded, vague or used differently by different
  people/modules. Ask one focused question: "Does **account** mean the billing
  customer or the login identity here?"
- Propose a precise canonical term only as a candidate for the user to confirm;
  never silently rename a concept or invent a definition.
- Ask which bounded context/owner a meaning belongs to when the same word has
  different valid meanings in different parts of the project. Do not force one
  global definition across boundaries.
- Keep unconfirmed wording as an open question or candidate; a candidate does
  not become authoritative because it appears in the conversation.

## Test rules through concrete scenarios

Use a concrete example, edge case or counterexample to reveal a hidden rule:
"Walk through what happens when a trial workspace is deleted and then restored."
Prefer a specific scenario over asking for an abstract policy. If the human
states a rule, test its boundary and exceptions before treating it as an
invariant.

An **invariant** is recorded only when a human confirms it must always hold,
with its applicability/scope and source authority. Do not promote a preference,
observed behavior or hypothesis into an invariant. Verify stated rules against
code, tests and existing docs; a contradiction is a question for the human, not
a silent rewrite.

## Keep examples and decisions proportionate

- A trivial naming/formatting choice needs no glossary entry, ADR or domain
  ceremony; follow the surrounding convention.
- Confirmed terminology may be recorded only after explicit human confirmation
  and provenance, in the project's existing glossary/domain document through the
  user's normal process (never automatic writes from this skill).
- A decision goes through `record-decision` only when it is a real accepted
  human choice with a trade-off and is hard to reverse/surprising enough to
  remember. Offer that handoff; do not write ADR/glossary content yourself or
  invent rationale/alternatives.
- Candidate terms, hypotheses and unresolved terminology remain visible in
  working text or open questions until confirmed.
