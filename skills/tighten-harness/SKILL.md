---
name: tighten-harness
description: Raise a project's quality bar deliberately — inventory the harness (lint limits, type/test gates, hooks, docs checks), measure a comparable baseline and headroom, and propose one coherent, attributable guarantee improvement through the gate lifecycle (proposed, observing/advisory, enforced, retired). Applies harness config/predicate/CI wiring only after approval, never refactors source, and never weakens a gate to make it pass.
stack-agnostic: true
---

# Tighten The Harness

## Purpose

Make the existing harness stricter, on purpose and with evidence. The bootstrap installs the first version of the harness; this skill is the loop that keeps it honest as the code improves.

A **coherent guarantee improvement** is one attributable change set that makes an existing guarantee stronger, clearer or cheaper while keeping mandatory controls intact. This explicitly supersedes the earlier literal "one ratchet per pass" wording: related config, predicate, evidence and CI/hook wiring may change together for the same guarantee; unrelated thresholds stay separate. It is not a new tool, not a refactor, not a cleanup pass and not an automatic policy change.

Load `references/gate-lifecycle.md` for lifecycle states, operations, evidence, risk override, rollback and rejection rules.

## Workflow

1. Read `AGENTS.md` first.
2. Resolve from it where the harness lives: the task runner file, the linter config, the type checker config, the test runner config, the Git hooks, and the CI workflow.
3. **Inventory the sensors and their exact thresholds.** Record value plus file and line, for example the file-length ceiling, the function-length ceiling, the cyclomatic-complexity ceiling, the parameter ceiling, the coverage floor, and any rule sitting at `warn` that could be `error`. State each gate's lifecycle state and note observed incidents or friction that justify a change.
4. **Measure a comparable baseline and headroom.** Run the gates as they are and collect real numbers on the same snapshot, config, tool/runtime pin and host: which files sit closest to each ceiling, how many rules have zero violations, what coverage actually is. Do not estimate, do not reuse numbers from an older session, and mark unknown data as unknown.
5. **Pick one coherent guarantee improvement** with the best signal-to-churn ratio. State the lifecycle state and operation (observe, advisory, strengthen, introduce, replace, consolidate, retire, rebalance), the exact guarantee strengthened or moved, and the expected churn: how many files, rules or cells would violate/change today. A change that breaks dozens of files is a project, not a tightening. Keep unrelated thresholds separate.
6. **Gather the evidence.** For a new or changed check, show positive and negative fixtures, false-positive observations (or state the sample is unknown), latency/cost, comparable baseline and headroom, expected churn, and the rollback path. If a bounded risk override is needed, name its exact scope, authority, expiry, compensating control and follow-up. Source remediation stays a separate task.
7. **Propose before applying:** the exact diff, the measurements, the expected churn, the lifecycle state/operation, fixtures and how to revert. Wait for explicit approval. An unanswered or absent approval is **not** approval — silence is not consent. In a non-interactive or auto-approved run, stop after the proposal and apply nothing. Weakening or retiring a gate needs separate explicit approval and proof that required guarantees remain enforced; mandatory security/release controls stay enforced.
8. **Apply harness wiring only, after approval.** Then run every gate that can run locally. If the tighter value surfaces violations, report them as a follow-up list — do not fix source in the same pass, and do not relax the value you just set. Do not promote or mutate policy automatically.
9. Record the new baseline, lifecycle state, accepted churn and rollback in the commit message or PR body, so the next session knows the change already happened.

## What counts as a coherent improvement

- Lowering a file-length, function-length, complexity, or parameter ceiling.
- Raising a coverage floor to what the suite already achieves.
- Promoting an existing `warn` rule to `error`.
- Turning on a rule that currently reports zero violations.
- Adding a pre-commit step that already passes, so regressions get caught earlier.
- Consolidating duplicate checks or rebalancing one between local and CI while preserving its guarantee.
- Moving an existing check through `observing`/`advisory` to `enforced` with recorded evidence.

## What is not

- Refactoring source to fit a new limit.
- Replacing or adding a tool without parity evidence.
- Deleting or weakening a test.
- Loosening a limit, for any reason, in the same pass.
- Enabling a rule that fails today "so it gets fixed later" — that just makes the gate red.
- Bundling unrelated thresholds, drive-by edits or unrecorded risk overrides.

## Guardrails

- **One coherent guarantee change set per approved change set.** Related config, predicate and CI/hook wiring may change together; two unrelated tightenings in one commit make the churn unattributable.
- **Never weaken a limit to make a failing gate pass.** If the gate fails, that is the signal working. Report the violation; weakening or retiring needs its own evidence, separate explicit approval and proof required guarantees remain enforced.
- **Preserve mandatory controls.** Security, release and other required gates are not bypassed, weakened or retired here; a risk override is bounded, named, expiring and recorded.
- **Never edit source in this skill.** If a violation must be fixed, hand it off as a scoped task. Harness config/predicate/CI wiring only, and only after approval.
- **No automatic policy mutation.** Absent/unanswered approval stops at the proposal; policy, CI and hook edits are human gates.
- **Do not touch product scope.** Thresholds are not product decisions.
- **No harness present?** Stop and point to `bootstrap-project-harness`. Do not invent a harness in this skill.
- **Report what you did not run.** A sensor you could not execute locally is a gap, not a pass.

## Output

End with:

- The guarantee/sensor changed, lifecycle state and operation, with the old and new value plus file and line.
- The comparable measurement that justified it, headroom, fixtures, false-positive/latency-cost evidence, and the observed churn.
- Risk override (or `None`) and the rollback path.
- Gates run, and gates skipped with the reason.
- Follow-up violations, or `None`.

## Pipeline

Runs outside the spec loop, after a few `implement-from-prompt` cycles or at a milestone. `bootstrap-project-harness` installs the initial thresholds; this skill is how they improve. Lifecycle, operations, evidence, override and retirement rules live in `references/gate-lifecycle.md`.
