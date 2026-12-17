# Decision frontier reference

Progressive reference for `groom-backlog`. A persistent `DecisionFrontier` is
opt-in and narrow: it exists only when a session has consequential unresolved
decisions or needs to be resumed (ADR-0006), never as a mandatory artifact for
every conversation. Its unresolved projection is an `OpenQuestionSet` readiness
view, not a second question store; Markdown specs and docs remain authoritative.

## Readiness rule

When a frontier file is present (for example under `docs/decisions/`), consult
it before marking a spec `ready`:

- a node with `disposition: open` and `blocking: true` for the spec (matching
  `spec_id` or with no `spec_id`) keeps readiness blocked/draft exactly like a
  blocking question;
- `resolved` nodes require human `answer`, `evidence` and `authority: human`;
- `deferred` nodes require `authority: human` and a `reason`;
- `accepted_risk` nodes require `authority: human`, a human `owner` and a
  bounded `scope`;
- dependencies must reference known nodes without cycles, and a node cannot be
  closed while a dependency is still open; never silently drop a blocking node;
- do not invent answers, options, owners or decisions for the human. Leave the
  missing half open and keep the spec `draft`.

## Optional helper

The pure helper lives at `scripts/lib/decision-frontier.mjs`
(`shouldPersistFrontier`, `validateDecisionFrontier`,
`projectUnresolvedQuestions`, `applyFrontierToReadiness`). Its read-only CLI:

```sh
node scripts/decision-frontier.mjs --frontier docs/decisions/frontier.json --json
node scripts/decision-frontier.mjs --frontier docs/decisions/frontier.json \
  --spec docs/specs/SPEC-0001-name.md --json
```

The first validates the frontier and prints its unresolved projection; the
second also projects the spec, evaluates its `SpecReadinessReport` and applies
the frontier bridge: matching unresolved blocking nodes force
`status: "blocked"` with `unresolved-frontier-blocker` findings and
`frontier_blockers` on a read-only copy (the spec file and its status are never
modified). Exit 0 means valid (readiness status is data), 1 findings, 2 usage or
read errors. Without the helper, apply the same rule by hand and label it
advisory. Resolving a frontier question always goes through a human decision
(`record-decision` when an ADR is warranted), not this helper.
