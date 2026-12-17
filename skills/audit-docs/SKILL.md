---
name: audit-docs
description: Audit a product's whole doc set for contradictions, duplicates, unclear principles, misplaced ideas, and scope creep, or for drift between the docs and the code. Use when the user asks whether the docs agree with each other, what no longer matches the implementation, for a product-doc audit, or for an architecture/constraints alignment check. Not for reviewing one change — a diff goes to review-code. Proposes scoped edits without expanding scope.
stack-agnostic: true
---

# Check Doc Consistency

## Purpose

Review product-thinking Markdown files for drift, contradiction, duplication, and scope creep. Recommend precise edits that make the existing product direction clearer without adding new ambitions.

## Workflow

1. Read `AGENTS.md` first.
2. Read all Markdown files under the repository, prioritizing `docs/**/*.md`.
3. Include inbox notes only as source context:
   - Use processed inbox notes to understand source material.
   - Do not treat raw inbox wording as stable product direction if it conflicts with stable docs.
   - Flag unprocessed inbox notes separately if they contain ideas not reflected elsewhere.
4. Compare stable docs across:
   - Product vision and philosophy.
   - Design and AI principles.
   - Experience flows.
   - System architecture.
   - Product and technical constraints.
   - Backlog and decisions.
5. Identify only meaningful issues.

## Mode: drift against the code

Use this mode when the question is whether the docs still describe the code —
"what drifted", "does this match the implementation", "is this still true". The
workflow above compares documents with each other; this mode compares a document
with the code, the tests and the documented gates. It is still read-only.

1. Read `AGENTS.md` and resolve the normative docs, the code entry points and
   the documented gates.
2. Build the **DocumentationClaimSet**: enumerate the falsifiable claims — a
   command, field, contract, behaviour, component or limit — each with its doc
   `file:line` and its status/intent (stable, draft, ready, proposed, backlog,
   roadmap).
3. Filter status and intent before classification. A `draft` or `ready` spec, a
   roadmap item, a backlog note or a `proposed` decision describes future intent
   and is not drift; keep it out of the DriftReport so it cannot become a
   false-positive finding.
4. Verify each remaining stable claim against code, tests or configuration and
   cite both sides (`file:line` on the doc and on the code). When the claim is
   about behaviour and the project documents a local gate, run it and keep the
   exact command and result. Otherwise cite the code or test and mark the claim
   as not verified; do not guess.
5. Build the **DriftReport** classification:
   - **stale claim / defect** — code and doc disagree and the doc is the contract;
   - **intentional evolution** — a later decision changed the contract;
   - **open question** — the evidence cannot separate evolution from staleness.
   A true claim produces no finding. Report each stale claim with both
   `file:line` citations and a proposed scoped edit; never modify a file.
6. Reuse the project's existing sensors and tools: the docs-check `spec_sha`
   comparison for prompt/spec pairs, and documented gates for behaviour claims.
   Add no scanner, dependency or engine.

## Review Checklist

Look for:

- Contradictions between docs.
- Duplicated ideas that should be consolidated or cross-referenced.
- Principles that are vague, overloaded, or not actionable.
- Ideas that belong in another file.
- Features that violate the simplicity philosophy.
- Architecture decisions or components not reflected in constraints.
- Backlog items that imply product scope expansion without support from vision or constraints.
- Claims that no longer match the code, tests or documented gates (drift).
- Planned features or proposed decisions described as if they were already implemented.
- Product-facing language that conflicts with the project's interface language direction (per `AGENTS.md`).

## Edit Policy

- Propose edits first unless the user explicitly asks to apply them.
- Keep edits scoped to consistency, clarity, routing, and deduplication.
- Do not add features, modules, or architecture components to solve inconsistencies.
- Prefer removing, moving, merging, or clarifying over expanding.
- Preserve the user's intent and terminology.
- If the right fix requires a product decision, write it as an open question.
- In drift mode, every finding is a proposal: read the code, never edit it.

## Output Format

Start with findings, ordered by severity:

```markdown
## Findings

- [High/Medium/Low] File/path: issue and why it matters.
  Proposed edit: ...
```

Then include:

```markdown
## Suggested Edits

- ...

## Open Questions

- ...
```

If no meaningful issues are found, say that clearly and mention any residual risk.
