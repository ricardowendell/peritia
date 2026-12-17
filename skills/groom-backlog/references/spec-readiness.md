# Spec contract and proportional readiness

Use this reference when grooming a spec with readiness, obligations, blocking
questions or accepted risks. Markdown/frontmatter is the only source; stable
`AC-n`/`OB-n` IDs and the readiness report are deterministic projections bound
to the spec digest. Do not create a sidecar JSON file or add IDs by hand.

## Optional profile

`profile:` in the spec frontmatter selects applicable dimensions. Omit it for
the minimal standard core. Accepted values:

| Profile | Extra readiness check |
| --- | --- |
| `trivial` | none — core only; no glossary, ADR, entity or optional empty sections |
| `bug` | core (reproducible outcome and verifiable criteria) |
| `feature` | core (user outcome, scope and acceptance criteria) |
| `refactor` | core (preserved behavior belongs in scope/criteria) |
| `spike` | at least one recorded question in `Open Questions` |
| `data-migration` | a non-empty `Data` section stating the data grain/backfill boundary |

Never infer a profile from prose. Missing or invalid profile values are not
guessed: omit the field or fix it.

## Intent and stable IDs

Keep the REASONS Prompt Notes. In normative prose, write each requirement,
prohibition or constraint with one closed modality: `MUST`, `MUST NOT`,
`SHOULD`, `SHOULD NOT` or `MAY`. Suggested approach stays suggestion, not a
normative obligation. Do not duplicate MODALITY labels in separate metadata.

- Acceptance criteria in order become `AC-1..n`.
- Closed-modality sentences become `OB-1..n` with their quote, section, line,
  modality, source authority and any `AC-n` references.
- A leading `When <condition>, ...` remains part of applicability.
- IDs are stable for one spec digest; any edit changes the digest and makes
  downstream prompts/receipts stale.

## Open questions and accepted risks

In `## Open Questions`:

- mark each item `[blocking]` or `[non-blocking]`; an unmarked item defaults to
  blocking;
- record branch dependencies as `(depends on Q-n)`;
- an unresolved blocking question, a dependency cycle or an unknown dependency
  blocks readiness;
- `None` or an absent/empty section means no open questions.

In optional `## Accepted Risks`, each bullet needs a named human owner and a
bounded scope:

```markdown
- Backfill may raise database load; owner: @ops; scope: staging rollout.
```

Missing owner or scope blocks readiness. Never invent an owner, a risk
acceptance or a domain definition; ask the user and leave the question open.

## Readiness report

The pure helper reports `ready`, `incomplete` or `blocked`; it never writes the
spec, flips `status: ready` or authorizes execution or merge. A spec that claims
`ready` while findings are `blocked`/`incomplete` reports `status-ready-unmet`.
Core findings are missing outcome/purpose (`outcome-missing`), missing scope
(`scope-missing`) and missing/empty acceptance criteria (`criteria-missing`).

When the host repo provides `scripts/spec-contract.mjs`, run it read-only:

```sh
node scripts/spec-contract.mjs --spec docs/specs/SPEC-NNNN-name.md
node scripts/spec-contract.mjs --spec docs/specs/SPEC-NNNN-name.md --json
```

Fix blocking findings in the Markdown spec; the command is advisory and is not
a mandatory `spec-check`/CI gate. Without the helper, audit the same checks
manually and label the result advisory.

## Trivial path

A small reversible fix needs outcome/purpose, scope and verifiable criteria.
It does not need a profile-specific data section, non-goals, glossary, ADR,
decision record or empty template sections. See `docs/glossary.md` (when
present) for `SpecContract`, `Obligation`, `Task profile`,
`SpecReadinessReport`, `OpenQuestionSet` and `Risk acceptance`.
