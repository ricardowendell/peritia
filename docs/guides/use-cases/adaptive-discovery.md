# Adaptive discovery

## Problem

A proposed draft-autosave feature says "save drafts automatically" but leaves
ownership, recovery, conflicts and expiration ambiguous.

## Prerequisites

An agent with [find-blind-spots](../../../skills/find-blind-spots/SKILL.md)
installed as described in [getting started](../getting-started.md); an existing
project or a disposable checkout. No model-free claim applies to the agent conversation.

## Walkthrough

1. Ask: "Use find-blind-spots to challenge my plan: save drafts automatically
   and restore them after refresh. Investigate the repository first."
2. Observe whether the agent distinguishes known facts from hypotheses and asks
   one material question rather than inventing a domain rule.
3. Explicitly choose or defer a decision; inspect whether it preserves the
   rationale, unresolved risks and counterexamples.
4. Stop early; check that unresolved blocking questions remain open and no
   persistent files were written without authorization.

## Evidence and comparison

Record the interaction, material questions, confirmed decisions, unresolved
risks, elapsed time and unexpected writes. Repeat with the same agent/model
and equivalent starting context without the skill. Compare with an independent
review of ambiguity coverage and unnecessary questions. No new comparative
run has been performed for this walkthrough.

The [evaluation coverage](../../evals/coverage.md) contains historical
skill-specific evidence. This walkthrough is not itself proof of reduced rework.
