# ADR-0006: Persist a decision frontier only when needed

- **Status:** Accepted
- **Date:** 2026-12-16
- **Authority:** human — human decision-maker (fresh session turn 2 answer: yes)
- **Source:** docs/analysis/discovery/sessions/peritia-decision-frontier.json (Q-1 / D-1, human answer turn 2)

## Context

Discovery sessions can contain consequential unresolved decisions or need to be resumed; persisting a decision frontier for every conversation would add a mandatory artifact and competing store. A fresh human-reviewed Peritia dogfooding session after SPEC-0141 asked whether persistence should be limited to those cases.

## Decision

Persist a DecisionFrontier only when a session contains consequential unresolved decisions or needs to be resumed; not every conversation.

## Alternatives considered

- **Persist a DecisionFrontier for every conversation:** Rejected by the human-reviewed session answer to Q-1: persistence is not needed when a session has no consequential unresolved decisions and does not need resume.

## Consequences

Short sessions without a persisted frontier rely on conversation context; follow-up may need to reconstruct context.
