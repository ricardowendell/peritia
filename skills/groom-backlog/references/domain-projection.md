# Confirmed domain projection reference

Progressive reference for `groom-backlog`. Markdown and the accepted glossary
remain the authoritative source; a projection is a read-only view for a named
consumer, not a second store and not authority to invent or confirm domain
knowledge.

## What may project

Only human-confirmed items with provenance and a consumer benefit:

- **domain** — the bounded area name;
- **consumer** — why this consumer benefits (for example `groom-backlog`);
- **authority** — `human`;
- **confirmed_by** and **source** — who confirmed it and where it came from;
- items in four sections: `Terms`, `Invariants`, `Examples` and
  `Bounded contexts`, each bullet explicitly marked `[confirmed]`:
  `- [confirmed] **Name** — statement`.

Candidate, hypothesis, proposed, unconfirmed or unmarked items fail closed and
never enter a projection; missing provenance, missing consumer benefit, empty
meanings, malformed bullets, duplicate names and consumer mismatch are reported
with stable codes.

## Optional read-only helper

The pure helper lives at `scripts/lib/domain-projection.mjs`
(`validateDomainItem`, `parseDomainMarkdown`, `validateDomainMarkdown`,
`projectGlossaryTerms`, `renderDomainProjection`). Its read-only CLI:

```sh
node scripts/domain-projection.mjs --domain docs/domain/retention.md \
  --consumer groom-backlog --json
node scripts/domain-projection.mjs --glossary docs/glossary.md \
  --consumer groom-backlog --confirmed-by "project glossary" \
  --source docs/glossary.md --json
```

The domain mode validates the confirmed Markdown view; the glossary mode reuses
the accepted glossary validator and projects accepted terms only. Both print a
projection with `source_digest` and `semantic_equivalence: "unknown"`, never
write files, never call a model or network and exit 0 valid, 1 findings, 2
usage/read errors. Without the helper, apply the same rule by hand and label it
advisory. Never turn a candidate into a confirmed term or add a domain document
as mandatory ceremony for trivial work.
