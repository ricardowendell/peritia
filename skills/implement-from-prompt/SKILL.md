---
name: implement-from-prompt
description: Implement code from a structured implementation prompt or SPEC prompt, and verify it. Use when a prompt file or SPEC prompt is handed over to build. If the contract is missing or the request is ambiguous, ask before editing — do not guess. A small, fully specified edit is out of target. Preserves the prompt's scope and safeguards.
stack-agnostic: true
---

# Implementation Prompt To Code

## Purpose

Implement code from a reviewed implementation prompt while preserving its scope, safeguards, and verification plan.

This skill starts from prompt artifacts, not from vague backlog ideas. If no prompt file exists yet, use the `write-implementation-prompt` skill first.

## Workflow

Concept names below are stable; resolve literal paths from `AGENTS.md`.

1. Read `AGENTS.md` (or the project's equivalent agent configuration file).
2. Read, resolving paths from `AGENTS.md`:
   - the prompt-driven-development system doc, if present
   - the requested implementation prompt
   - the source spec or design doc listed in the prompt
   - related docs and ADRs referenced by the spec or prompt
3. Confirm the prompt has enough detail to implement. If it has blocking gaps, stop and update the spec or prompt first. When the project ships `scripts/implementation-contract.mjs`, validate the prompt read-only before editing; if the prompt is stale against its spec or a read dependency is missing, stop and report the gap. Separate a path the prompt names as a **write target** from one it names as a **read dependency**: a path named as the place to add code, without claiming it exists ("in `src/x.js`, add and export `f`"), is yours to create, while a path named as existing or as something to extend, reuse, build on, or wire into ("the existing `src/x.js`", "extend `f`", "reuse `g`") must already exist, and its absence is a blocking gap: stop and report what is missing. Do not create a missing dependency and call it the implementation — a module you had to invent is not the one the prompt assumed, and its behaviour is a guess. If you need an answer to continue and nobody can answer it — a non-interactive run — stop and report. An unanswered question is not consent to proceed, and the gap is not a scope decision you may make alone.
4. Read the relevant codebase before editing: existing patterns, helpers, and tests in the affected area. Check for existing functions with similar logic and reuse or extend them (DRY) rather than duplicating. Compare at most three candidate helpers on behavior and fit, reuse or extend the best fit, and note why a new helper was needed when none fit. Follow the layering and dependency rules the project documents.
5. Confirm the Operations order mentally before touching code.
6. Read the Safeguards section. It defines forbidden scope, non-goals, and privacy boundaries. Treat any violation as a bug, not a tradeoff. Keep it visible throughout implementation.
7. Set the source spec `status: in_progress`, then implement only the Operations in the prompt. Write only the prompt's `[write]` paths and treat `[read]` paths as existing dependencies. Apply the Norms section for product tone, copy, accessibility, and commit conventions.
8. Add or update tests required by the prompt.
9. Run the verification commands that are available locally.
10. Walk through each Acceptance Criterion in the source spec. Confirm each passes — including all UI states the spec defines (happy path, empty, loading, error). Call out any that are no-ops or deferred.
11. If code realities force a scope or design change, update the prompt/spec before treating the implementation as done. When every Acceptance Criterion passes, set the source spec `status: implemented` and populate its `tests:` list with the test files added or updated.
12. Close out with an ImplementationReceipt as described below, or the same facts by hand when the optional helper is absent.

## Implementation Rules

- Do not implement behavior outside the prompt.
- Do not silently resolve product questions in code.
- Prefer existing project patterns and helpers. Before writing a new function, search for existing functions with similar logic — reuse or extend, never duplicate.
- Keep product and business rules in domain modules, not UI components.
- Follow the project's design system and established UI patterns for frontend work.
- Check any new user-visible copy against the project's voice guidelines before marking done.
- Check specs listed in `depends_on` and `blocks` in the source spec — these are the most likely regression surfaces.
- Avoid introducing security vulnerabilities (injection, XSS, SQL injection, and other OWASP top 10).
- Use small, incremental commits.
- Use Conventional Commits.

## Architecture Rules

Apply the architecture rules the project documents (for example in `docs/architecture.md`): separation of responsibilities, dependency direction, DRY, and any file or function size limits. If the project has no such document, follow the patterns already present in the code and ask when a rule is ambiguous. Violations of the project's stated rules are bugs, not tradeoffs.

## Implementation Contract and Receipt

When the project ships the optional read-only helpers `scripts/implementation-contract.mjs` and `scripts/implementation-receipt.mjs`, they are advisory; Markdown/REASONS and the prompt remain authoritative and the workflow works by hand without them.

- **Validate before editing**: check `spec_sha` and `contract_sha` against the ready spec; if the prompt is stale against its spec, a read dependency is missing or a blocking question is unresolved, stop and report the gap instead of editing.
- **Exact scope**: create or change only the prompt's `[write]` targets; `[read]` paths must already exist; never widen scope to a directory, glob or unrelated file.
- **Reasoned reuse**: reuse is the default, not a guess; compare at most three existing candidate helpers on behavior and fit, reuse or extend the best fit, and record in the closeout why a new helper was needed when none fit.
- **Authorized exceptions**: waive missing tests or obligations only for `documentation_only` or `spike` with human authority, approver and reason; `legacy_characterization` needs a characterization test path and passing evidence; `behavioral_refactor` needs passing test evidence for pre-existing behavior.
- **Evidence-bound closeout**: Build an ImplementationReceipt that binds spec, prompt, contract and subject digests, exact changed files and the read-dependency snapshot; give every AC and OB a disposition with trusted evidence refs or an authorized exception. Never self-assert success; `failed`, `no_tests`, `collection_error`, `timeout`, `invalid` or `unknown` evidence never passes.
- **Honest chronology**: report red and green runs only when observed, state what was not run, and treat `tdd_signature` chronology as evidence with `quality_claim: "not_claimed"`, never a pass condition or quality grade.

## Verification

Follow the prompt's `Verification` section.

If unavailable, choose the narrowest useful checks:

- Typecheck.
- Unit tests for domain rules.
- Component tests for guided flows when present.
- Playwright for core user paths when a runnable app exists.

Always report what was and was not run.

## Prompt Sync

If implementation differs from the prompt:

1. Update the prompt or source spec.
2. Explain why.
3. Then update code.

Do not let the code become the only record of intent.

## Output

End with:

- Code files changed.
- Tests or checks run.
- Prompt/spec updates made, if any.
- Remaining open questions or risks (report even if none).

## Pipeline

Previous stage: `write-implementation-prompt`. After implementation, `audit-docs` can verify the docs still agree with the delivered behavior.
