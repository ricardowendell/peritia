# Decision integrity, atomic ADR supersession and accepted glossary (SPEC-0146 / #40)

Model-free evidence for the first V2.9.0 slice. Adds pure DecisionRecord/glossary/ADR
validators and an optional transactional ADR/index helper used by
`record-decision`; Markdown stays authoritative, decisions remain human, and no
paid draw, second writer, mandatory ceremony or review/PDLC change is made.

## Pinned inputs

| Field | Value |
| --- | --- |
| Pure model | `scripts/lib/decision-integrity.mjs` (schema `1.0.0`, producer `decision-integrity`) |
| Transactional helper | `scripts/adr-transaction.mjs` (`--decisions-dir`, `--input`, `--date`, `--apply`, `--json`, dry-run by default) |
| Frozen fixtures | `scripts/lib/fixtures/decision-integrity.json` (20 decision cases, 9 glossary-term cases, 7 glossary-document cases) |
| Tests | `scripts/lib/decision-integrity.test.mjs` (8 tests) |
| Skill update | `skills/record-decision/SKILL.md` + `references/decision-integrity.md`; record-decision has no controlled-language arm, so the frozen corpus is unchanged (`84058851…`) |
| Staged eval case | `evals/record-decision/cases.md` #6 + `fixtures/6` (ready ADR-0001/0002 + index, bounded DecisionFrontier decision sample) |
| Dogfooding | `docs/decisions/ADR-0006-decision-frontier-persistence.md` + append-only `docs/decisions/README.md` row, recorded by the helper; accepted glossary validated |
| Node | v24.22.3 |

## Commands and results

```sh
node --test scripts/lib/decision-integrity.test.mjs
# 8 tests, 8 pass, 0 fail

node --test scripts/lib/*.test.mjs
# 299 tests, 299 pass, 0 fail

node --test scripts/lib/evals/*.test.mjs
# 575 tests, 575 pass, 0 fail

node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

node scripts/eval.mjs check --root skills
# Parsed 133 case(s): 131 runnable, 2 manual; 131 fixture(s) staged. No findings.

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0146-decision-integrity-glossary-adr.md
# ok — contract holds

node scripts/check-sensor-parity.mjs
# 2/2 fixtures in parity
```

## Validator and transaction behavior

- `validateDecisionRecord(record, {date})` accepts only `status: accepted`
  human decisions with title/question, context, decision, trade-off,
  `authority: human`, `approved_by` and `source`; rejects candidate/hypothesis/
  proposed/open records with `candidate-not-decision`/`hypothesis-not-decision`/
  `unaccepted-status`, non-human authority (`missing-human-authority`), missing
  content/provenance, invalid alternatives/date/supersedes and trivial or
  reversible local choices (`ceremony-not-needed`). It does not mutate inputs.
- `validateGlossaryTerm`/`parseGlossary`/`validateGlossaryDocument` validate
  accepted terms and documents: accepted meaning, human `confirmed_by`/provenance,
  rejected candidate/hypothesis markers, duplicate terms and missing meanings;
  the repository `docs/glossary.md` parses to **43 accepted terms** with 0
  findings and no candidate/unconfirmed entries.
- `planAdrRecording({files, input, date})` deterministically plans the next
  `ADR-NNNN` file, an explicit supersession that changes only the old status
  line to `superseded by ADR-NNNN` (old body byte-identical), and an append-only
  index row preserving existing rows/order; it rejects missing/duplicate/
  already-superseded targets, candidate inputs, missing/unappendable indices and
  existing filenames.
- `recordAdr`/`scripts/adr-transaction.mjs` dry-run by default and never write;
  `--apply` writes new ADR → old status update → index append and rolls back
  every earlier write on a forced failure, returning `rolled_back: true` with an
  `apply-failed` finding; if a restore itself fails it reports `rollback-failed`
  and `rolled_back: false` instead of claiming success. Tests prove exact byte
  restoration and removal of the new ADR for failures on both the superseded
  status write and index append, plus the rollback-failed signal.

## Fixture outcomes

| Group | Cases | Result |
| --- | --- | --- |
| DecisionRecord accepted | `valid-accepted`, `reversible-consequential` | pass |
| DecisionRecord rejected | `candidate-status`, `candidate-kind`, `hypothesis-status`, `unaccepted-proposed`, `unaccepted-rejected`, `missing-context`, `missing-decision`, `missing-tradeoff`, `missing-question`, `non-human-authority`, `missing-provenance`, `trivial-ceremony`, `reversible-local`, `invalid-alternatives`, `invalid-supersedes` | reject with stable codes |
| Glossary terms | `valid-accepted`; `candidate-term`, `hypothesis-term`, `unaccepted-term`, `missing-meaning`, `missing-provenance`, `model-provenance`, `missing-term` | pass only accepted with human provenance |
| Glossary documents | `valid-document`; `candidate-document`, `hypothesis-document`, `duplicate-term`, `missing-meaning`, `empty-document`, `non-human-provenance` | pass accepted-only; reject candidates/duplicates/missing/non-human provenance |

## Dogfooding

- The fresh human-reviewed discovery session
  (`docs/analysis/discovery/sessions/peritia-decision-frontier.json`, Q-1/D-1,
  human turn 2 `yes`) was recorded by `scripts/adr-transaction.mjs --apply` as
  `docs/decisions/ADR-0006-decision-frontier-persistence.md` with human
  authority, approver, source provenance, context, decision, the explicitly
  contrasted alternative and the recorded trade-off. The helper appended the
  README row only, leaving ADR-0001–ADR-0005 rows and bodies unchanged; a
  dry-run before apply printed the plan and wrote nothing.
- `validateGlossaryDocument` validated the repository accepted glossary
  (43 terms, 0 findings) with no candidate/unconfirmed entries.

## Limitations

- No paid/model draw was run; staged eval case 6 is declared, not measured.
  No behavioral efficiency or quality claim is made.
- The helper is optional and advisory: it validates and transacts ADR/index
  files, never decides, never invents rationale/alternatives/domain, never
  writes glossary terms, and is not a pdlc/review gate or second authority.
- Historical controlled-language screen evidence and the frozen arm corpus are
  untouched; `record-decision` has no arm in that corpus.
- Persistent `DecisionFrontier`, domain projection and readiness integration
  remain the next slice (SPEC-0147); no CLI1 or review/PDLC change is included.
