# Confirmed domain projection (SPEC-0148 / #40 remaining)

Model-free evidence for the third V2.9.0 slice. Adds a pure confirmed-domain
projector and read-only CLI, then updates `groom-backlog`; Markdown and the
accepted glossary stay authoritative and no paid draw, invented domain,
mandatory domain-doc ceremony, review/PDLC change or edit to
`docs/glossary.md`/`decision-integrity.mjs`/`decision-frontier.mjs`/
`spec-contract.mjs` is made.

## Pinned inputs

| Field | Value |
| --- | --- |
| Pure projector | `scripts/lib/domain-projection.mjs` (schema `1.0.0`, producer `domain-projection`) |
| Read-only helper | `scripts/domain-projection.mjs --glossary <path> --consumer <name> [--confirmed-by <who>] [--source <path>] [--json]` or `--domain <path> [--consumer <name>] [--json]` |
| Frozen fixtures | `scripts/lib/fixtures/domain-projections.json` (11 item cases, 17 domain Markdown cases, 5 glossary projection cases) |
| Tests | `scripts/lib/domain-projection.test.mjs` (5 tests) |
| Skill update | `skills/groom-backlog/SKILL.md` + `references/domain-projection.md`; no controlled-language arm exists for groom-backlog so the frozen corpus is unchanged (`84058851…`) |
| Staged eval case | `evals/groom-backlog/cases.md` #10 + `fixtures/10` (backlog item + human-confirmed domain view with provenance, consumer and four section types) |
| Dogfooding | Real accepted-glossary projection of `docs/glossary.md` (43 terms) for consumer `groom-backlog` |
| Node | v24.22.3 |

## Commands and results

```sh
node --test scripts/lib/domain-projection.test.mjs
# 5 tests, 5 pass, 0 fail

node --test scripts/lib/*.test.mjs
# 309 tests, 309 pass, 0 fail

node --test scripts/lib/evals/*.test.mjs
# 575 tests, 575 pass, 0 fail

node --test scripts/lib/controlled-language.test.mjs scripts/lib/controlled-language-screen.test.mjs
# 46 tests, 46 pass, 0 fail

node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

node scripts/eval.mjs check --root skills
# Parsed 135 case(s): 133 runnable, 2 manual; 133 fixture(s) staged. No findings.

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0148-domain-projection.md
# ok — contract holds (depends_on asymmetry warning only)

node scripts/check-sensor-parity.mjs
# 2/2 fixtures in parity
```

## Projection behavior

- `validateDomainItem` accepts only `term`, `invariant`, `example` or
  `bounded_context` items with an explicit confirmed status, human authority,
  `confirmed_by`/`source` provenance and a named consumer; it rejects
  candidates/hypotheses/unconfirmed/proposed items, non-human authority,
  missing metadata/meaning and missing consumer benefit. Inputs are not mutated.
- `parseDomainMarkdown`/`validateDomainMarkdown` parse the Markdown domain view
  frontmatter (`domain`, `consumer`, `status: confirmed`, `authority: human`,
  `confirmed_by`, `source`) and `Terms`/`Invariants`/`Examples`/`Bounded
  contexts` sections; every bullet must say `[confirmed]`. Unconfirmed
  documents/items, candidate/hypothesis markers, missing provenance/domain/
  consumer, consumer mismatch, no items, malformed bullets, missing meanings
  and duplicates fail closed with stable codes. A valid view returns a
  deterministic read-only projection with `source: "markdown"`, `source_digest`,
  `authority: "human"`, `semantic_equivalence: "unknown"`; invalid input returns
  `projection: null`.
- `projectGlossaryTerms` reuses `decision-integrity.mjs`'s accepted glossary
  validator and projects only accepted terms with provenance and consumer
  benefit; candidate/hypothesis documents, missing consumer/provenance and
  invalid documents reject.

## Fixture outcomes

| Group | Cases | Result |
| --- | --- | --- |
| Structured items | `valid-term`, `valid-bounded-context`; `candidate-item`, `hypothesis-item`, `unconfirmed-item`, `missing-authority`, `missing-provenance`, `missing-consumer`, `missing-name`, `missing-statement`, `invalid-type` | pass only confirmed human-provenanced items; reject others |
| Domain Markdown | `valid-full`, `valid-consumer-match`; `consumer-mismatch`, `candidate-document`, `hypothesis-document`, `unconfirmed-document`, `missing-authority`, `missing-provenance`, `missing-domain`, `missing-consumer`, `no-items`, `candidate-item`, `hypothesis-item`, `unmarked-item`, `malformed-item`, `missing-meaning`, `duplicate-item` | pass only the confirmed full view; all others reject with `projection: null` |
| Glossary projection | `valid-glossary`; `missing-consumer`, `missing-provenance`, `candidate-glossary`, `hypothesis-glossary` | pass accepted terms only; candidates/unconfirmed reject |

## Dogfooding

`node scripts/domain-projection.mjs --glossary docs/glossary.md --consumer
groom-backlog --confirmed-by "Peritia project glossary" --source
docs/glossary.md --json` returned `ok: true` with **43 accepted terms**,
0 invariants/examples/bounded contexts, `authority: "human"`,
`source_document: "docs/glossary.md"`,
`source_digest: sha256:0a9ea3f9c99af2669e68ee141ccfd51e1a6398950df32c77dacd4274c52f0442`,
`semantic_equivalence: "unknown"`; `docs/glossary.md` was not modified. No
candidate or hypothesis term appeared.

## Limitations

- No paid/model draw was run; staged eval case 10 is declared, not measured. No
  behavioral efficiency or quality claim is made.
- The projector is optional, pure and read-only: it never writes Markdown, never
  confirms/auto-adds terms, never invents domain and is not a pdlc/review gate.
  Domain documents are only needed when a consumer benefits — no ceremony for
  trivial work.
- No decision/frontier/readiness, review/pdlc/frozen-runner, controlled-language
  corpus or CLI1 change is included; invariant/example/bounded-context projection
  is proven by fixtures while the real dogfooding is the accepted glossary.
