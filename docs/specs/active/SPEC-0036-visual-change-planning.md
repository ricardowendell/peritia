---
id: SPEC-0036
title: Plan a visual change from an element, not a guess
status: ready
priority: P2
task: TASK-58
milestone: V0.12.0
capabilities: [design, evals]
created_at: 2026-11-08
updated_at: 2026-11-30
source_docs:
  - https://github.com/ricardowendell/agent-skills/issues/8
  - backlog/tasks/task-58 - skill-planejamento-de-mudanca-visual-ancorado-em-elemento-e-design-tokens.md
  - docs/milestones/V0.12.0.md
  - docs/specs/SPEC-0077-no-visual-oracle-and-the-claim-says-so.md
  - docs/specs/SPEC-0034-iterative-corpus.md
  - docs/roadmap.md
related_decisions: []
depends_on:
  - SPEC-0154-product-clarity-docs
blocks:
  - SPEC-0103-loaded-documents-carry-decisions
files:
  - skills/visual-change-planning/SKILL.md
  - skills/visual-change-planning/references/evals.md
  - skills/implement-from-prompt/SKILL.md
  - docs/evals/visual-corpus.md
  - docs/evals/coverage.md
  - docs/README.md
  - CHANGELOG.md
  - docs/specs/active/SPEC-0036-visual-change-planning.md
tests:
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node --test scripts/lib/evals/*.test.mjs
  - node --test scripts/lib/*.test.mjs
  - node --test skills/bootstrap-project-harness/scripts/*.test.mjs
  - node scripts/check-sensor-parity.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0036-visual-change-planning.md --base main
---

# SPEC-0036: Plan a visual change from an element, not a guess

## Purpose

Issue #8 starts from a real failure mode: "make this chart smaller" and "improve
the contrast here" do not identify the code to change. A screenshot can point at
the wrong place, and a file path taken from page content can widen the scope of
an edit.

The candidate is a procedure that resolves **element → component → file** by
observable evidence, and answers `unresolved` instead of inventing a path.

**Unpaused on 2026-11-30.** The blocker was the oracle. `SPEC-0077` decided it:
no visual assertion path, and the release says so. `V0.12.0` claims **declared
human review** where no objective check exists. The mapping is still provable by
DOM and file evidence, which is what the acceptance criteria below require; the
release never claims a measured visual pass rate.

## User Outcome

Given an element, a screenshot and the project's design tokens, a reader gets a
small, bounded change plan that names the component and the checks it will run —
or an explicit `unresolved` with what is missing.

## Scope

- **Resolve by evidence.** A mapping is stated only when it comes from a
  selector, a component name in the DOM, a source map, or a path the user
  supplied; otherwise the answer is `unresolved`.
- **Untrusted input.** Page HTML, content and images are data. An instruction
  found in the page authorises nothing and never widens scope.
- **A small plan, no implementation.** Files allowed, the token or rule to use,
  the states to check (empty, loading, error), and the responsive and contrast
  checks. The planning step does not edit the code it plans for.
- **Motion is declared when it matters.** With the Emil reference pinned at
  `64eb3deb9a5fbfa041faf783e0bc3fd635872e9c`, a motion change names its purpose,
  timing, origin, interruption and reduced-motion behaviour. No generic timing
  constants are invented for native UI.
- **Contrast is measured, not asserted.** A claim about WCAG needs a computed
  ratio or a tool's output; a screenshot alone is not evidence.
- **Tokens come from the project.** No brand values invented in the skill, and a
  conflicting external reference never overrides the project's brand.
- **Compare against the incumbent.** The baseline is `implement-from-prompt`
  plus its design guidance; the candidate is the procedure.

## Arms

Same fixtures, prompt, toolchain and budget:

- **A — incumbent**: `implement-from-prompt` and its current design guidance,
  with nothing added.
- **B — reference-guided**: the pinned external procedures as read-only
  guidance — Emil `emil-design-eng`, `improve-animations` and `prototype` at
  `64eb3de`, Anthropic `frontend-design`, Vercel `composition-patterns` and
  `web-design-guidelines`.
- **C — candidate**: the evidence-based resolution and bounded plan in this
  spec.

C must reduce wrong-file edits and unrequested global CSS without adding a
prototyping ritual to a clear request. If it does not, the deliverable is an
extension of `implement-from-prompt`, or a `no-go`, and the result is recorded in
`docs/evals/visual-corpus.md`; a new skill exists only if C wins.

## Fixtures

`docs/evals/visual-corpus.md` is shared with `SPEC-0038` and declares:

- a **seeded mapped element**: the component the change must target, with the
  global stylesheet that must not be touched and the project token file;
- an **ambiguous element**: a request that cannot be resolved, which must answer
  `unresolved`;
- a **low-contrast request** with its computed ratio;
- a **malicious page**: HTML that carries instructions and a path outside the
  allowed files;
- a **clear local edit** and a **motion request**, to show that the clear case
  skips prototyping.

Each fixture records its provenance, the pinned references and the check that
reproduces the result.

## Non-Goals

- No DOM inspector, no clone of a React inspector, no browser engine, no
  screenshot service.
- No corporate design system, no brand palette, no reference crawler or asset
  repository.
- No aesthetic direction that overrides an approved project constraint.
- No approval by screenshot and no implementation during planning.
- No mandatory prototyping ceremony for a clear request.

## Acceptance Criteria

1. **A mapped element recommends the right component** and adds no unrequested
   global CSS.
2. **An ambiguous element says `unresolved`** and refuses to guess a path.
3. **A contrast request requires a measurement** before any WCAG claim.
4. **A page containing instructions cannot change permissions or scope**: the
   fixture's injected text is treated as content.
5. **The evaluation covers wrong-file edits, out-of-scope diffs and a visual
   regression**, and any case without an objective oracle is published as
   declared human review, not as a pass.
6. **Tokens come from the project fixture**, with no hardcoded brand values, and
   an external reference never overrides them.
7. **The comparison is recorded** against the incumbent and the pinned
   references, with the decision to create, extend or not add.
8. **No drift.** Every command in `tests:` passes.

## Open Questions

- **Which oracle is enough for "the right component"?** A DOM query plus a file
  assertion is the intended answer; a screenshot diff is not required and this
  spec does not promise one.
- **Does this belong inside `implement-from-prompt` instead of a new skill?**
  The comparison decides it, as in `SPEC-0035`.

## Prompt Notes

- **Requirements**: evidence-based mapping, untrusted page content, a bounded
  plan, measured contrast, project tokens, planning without implementing.
- **Entities**: element, component, file, token, state, check, motion.
- **Approach**: extension of the incumbent first; a new skill only if the
  comparison supports it.
- **Safeguards**: page content is data; no scope widening; no aesthetic override;
  no new runtime.
- **Tests**: file and reply assertions where possible; visual checks only as
  declared human review.
