# Decision integrity reference

Progressive reference for the `record-decision` skill. The helper is optional,
deterministic and advisory: documents stay authoritative, a person makes the
decision, and nothing here invents rationale, alternatives or domain meaning.

## DecisionRecord validation

`scripts/lib/decision-integrity.mjs` exports pure functions (no filesystem,
network, clock or model):

```js
import { validateDecisionRecord } from "./scripts/lib/decision-integrity.mjs"
const result = validateDecisionRecord(record, { date: "2026-12-16" })
```

An accepted DecisionRecord has `status: "accepted"`, nonempty title/question,
context, decision, trade-off, `authority: "human"`, `approved_by`, `source` and
optional alternatives the user actually gave. Findings are stable:

- `candidate-not-decision`, `hypothesis-not-decision`, `unaccepted-status` —
  candidates, hypotheses, open/proposed records are not decisions;
- `missing-human-authority` — a model, assistant, inference or silence never
  creates a decision;
- `missing-question`, `missing-context`, `missing-decision`, `missing-tradeoff`,
  `missing-provenance` — minimum content/provenance is absent;
- `ceremony-not-needed` — a trivial or reversible local choice does not need
  an ADR; say why instead of recording one;
- `invalid-alternatives`, `invalid-date`, `invalid-supersedes`.

## ADR model and atomic recording

Pure helpers: `nextAdrNumber(files)`, `parseAdrStatus(markdown)`,
`setAdrStatus(markdown, "superseded by ADR-NNNN")`, `renderAdr`,
`renderIndexRow`, and `planAdrRecording({ files, input, date })`. The planner
returns `{ok, findings, plan}` where `plan.writes` is ordered: create new ADR,
update the superseded old status line only (body byte-identical), append the
index row preserving every prior row and its order. Findings include
`missing-supersedes-target`, `duplicate-supersedes-target`, `already-superseded`,
`invalid-supersedes-target`, `missing-index`, `unappendable-index` and
`adr-file-exists`.

The optional transactional helper dries-run by default:

```sh
node scripts/adr-transaction.mjs --decisions-dir docs/decisions \
  --input decision.json --date YYYY-MM-DD        # plan only, writes nothing
node scripts/adr-transaction.mjs --decisions-dir docs/decisions \
  --input decision.json --date YYYY-MM-DD --apply
```

`--apply` writes the new ADR first, updates the superseded status second and
appends the index last; if any write fails it removes the new file, restores
the old ADR and index bytes and reports `rolled_back: true` with an
`apply-failed` finding. Exit codes: 0 valid/applied, 1 findings, 2 usage/read
errors. No model or network access; there is no second writer, and the
by-hand path keeps the same order and all-or-nothing rule.

Example decision input (filled only from what the human actually said):

```json
{
  "title": "Short decision title",
  "status": "accepted",
  "context": "the forces that made this a real choice",
  "decision": "what was chosen",
  "tradeoff": "what was traded away / consequences",
  "alternatives": [{ "option": "mentioned option", "reason": "why it lost" }],
  "authority": "human",
  "approved_by": "the human decision maker",
  "source": "session, prompt or document where the human decided",
  "supersedes": "ADR-0004"
}
```

## Accepted-only glossary

`parseGlossary(markdown)` reads the `**Term**: meaning` / `_Avoid_:` form used in
`docs/glossary.md`; an explicit `_Status_: candidate` or `hypothesis` marker is
rejected by `validateGlossaryDocument`. Proposals use `validateGlossaryTerm`:
an accepted term needs `term`, `meaning`, `status: "accepted"` and
`provenance: { authority: "human", confirmed_by, source }`. Candidate and
hypothesis terms (`candidate-not-accepted`, `hypothesis-not-accepted`),
missing meanings and missing/non-human provenance are rejected; duplicate
terms are reported. Candidate vocabulary belongs in specs, questions or working
notes until a human confirms it with provenance.
