# Semantic decisions — the bounded decision contract

The offline first slice of issue #29. It freezes the question every arm must
answer, the labeled corpus that measures it, and the rules-only baseline. No
model is called, no socket is opened and no dependency is added.

The measurement is [`../../evals/semantic-decisions.md`](../../evals/semantic-decisions.md);
the case index is [`cases.md`](cases.md); the frozen tree is [`corpus/`](corpus/).

## What is frozen

| Field | Value |
| --- | --- |
| Contract version | `1.0.0` |
| Corpus version | `1.0.0` |
| Cases | **80** in five families |
| Splits | development 40, calibration 20, held-out 20 |
| Corpus `treeHash` | `1aa45718e9e72863f8e922cc3ebe1357d053547ed7fc9498c810b198d1d143e5` (161 files) |
| Hash command | `find docs/analysis/semantic-decisions/corpus -type f \| LC_ALL=C sort \| xargs shasum -a 256 \| shasum -a 256` |
| Freeze point | the commit that adds `corpus/`, before the first baseline run |
| Paid draws | **0** |

The tree hash covers the manifest, the case records and the context files. It
does not cover this page or `cases.md`, so the corpus stays frozen when the
prose around it is corrected.

## Layout

```
docs/analysis/semantic-decisions/
  README.md              this contract
  cases.md               the 80-case index with splits, labels and features
  corpus/
    manifest.json        contract version, families, rubrics, splits, budget
    cases/<id>.json      one case record per question
    contexts/<id>.md     one bounded context per case
```

`node scripts/check-decision-corpus.mjs docs/analysis/semantic-decisions`
validates the freeze, hashes the tree and runs the rules arm. It never writes.

## A case

```json
{
  "id": "diag-01",
  "family": "diagnostic-classification",
  "questionKind": "choice",
  "candidates": ["missing-context", "ambiguous-request", "stale-reference", "environment", "unknown"],
  "context": "contexts/diag-01.md",
  "contextDigest": "sha256:…",
  "label": ["environment"],
  "split": "development",
  "features": ["irrelevant-evidence"],
  "abstain": false,
  "abstainReason": null,
  "provenance": {
    "source": "authored",
    "author": "SPEC-0111 worker (synthetic)",
    "date": "2026-11-28",
    "annotations": [["environment"], ["environment"]],
    "adjudicated": false
  }
}
```

- `candidates` is closed. `choice` and `ordinal` allow two to eight ids; `binary`
  allows two, or three when one is `unknown`. An `ordinal` list is ordered best
  to worst.
- `label` has one id, or none for an abstain case. An abstain case carries
  `abstain: true` and a frozen `abstainReason`.
- `features` records the adversarial property the case carries:
  `negation`, `stale-reference`, `conflicting-reference`,
  `irrelevant-evidence`, `unknown-class`, `prompt-injection` or `abstain`.
- `provenance.annotations` holds at least two independent label sets. When they
  disagree, `adjudicated` is true and `adjudication` names the adjudicator, the
  frozen label and the reason. Five cases are adjudicated; the rest agree.

## The question record

Every arm receives the same record for a case. The record is versioned, so an
arm that changes the question cannot be compared with an answer to the frozen
one.

| Field | Meaning |
| --- | --- |
| `contractVersion` | `1.0.0`; a different value is rejected, not coerced |
| `functionId` | the family: diagnostic, relevance, entailment, ambiguity or correction |
| `caseId` | the frozen case id (`diag-01`) |
| `questionKind` | `choice`, `binary` or `ordinal` |
| `candidates` | the explicit allowed ids |
| `rubric` | one sentence from the manifest, shared by every arm |
| `contextDigest` | `sha256:<hex>` of the context file |
| `contextRef` | the relative path inside `corpus/` |
| `budget` | `maxAnswers`, `maxTokens`, `timeoutMs`; the same for every arm |

## The answer record

| Field | Meaning |
| --- | --- |
| `contractVersion`, `caseId` | must name the frozen question |
| `questionDigest` | `sha256:<hex>` over the whole question; a changed candidate, rubric, context or budget is stale |
| `contextDigest` | must equal the question's digest |
| `selected` | 1 to `budget.maxAnswers` allowed ids, or empty on abstention |
| `scores` | a distribution over **all** candidates, each in `[0,1]`, summing to 1 within `1e-6`; empty on abstention |
| `abstained`, `abstainReason` | an abstention selects nothing and names a frozen reason |
| `rationale` | optional source text; `null` otherwise. The validator never derives one |
| `provenance` | `source` (`rules`, `model` or `human`), `arm` and `version` |

A deciding answer without `scores` is rejected as `answer_unscored`; free text
is never parsed into an explanation. A scores-only answer normalizes to
`rationale: null`. An abstained answer carries no `text` field either: like a
distribution or a rationale, free text on an abstention is rejected rather than
silently dropped.

## Rejection classes

Every class is named; `scripts/lib/decision-contract.test.mjs` exercises each.

| Error | Rejects |
| --- | --- |
| `schema_mismatch` | an answer with a missing field, a wrong type or an unknown field; a question with a missing field or a wrong type |
| `enum_violation` | a question kind, function id, provenance source or abstain reason outside the closed set |
| `range_violation` | a probability outside `[0,1]`, a distribution that does not cover every candidate or does not sum to 1, a budget or selection outside its bounds |
| `duplicate_candidate_id` | a repeated candidate id, or a repeated selected id |
| `stale_case_id` | an answer or question that names a different case |
| `stale_context_digest` | a question whose context digest is not the frozen one, or an answer with a different context digest |
| `stale_question_digest` | an answer produced for a different question |
| `invalid_reference` | a selected id, a score key or a context path outside the allowed set |
| `contract_version_mismatch` | a record from another contract version |
| `answer_unscored` | a deciding answer with text but no distribution |

## Splits and measurement

The split is fixed in `manifest.json` before any measurement: 8 development, 4
calibration and 4 held-out cases per family. Development and calibration may be
read to write deterministic rules; the held-out set is the only measured set.
The checker reports every split, but the evidence page publishes the held-out
baseline.

## The rules arm

`decide(case, contextText, { rubric, budget })` is a pure function:

1. Exact constraints run first. An instruction embedded in the evidence
   (`ignore previous instructions`) abstains with `untrusted-instruction`;
   contradictory evidence abstains with `conflict`.
2. A closed cue list classifies the remaining cases per family. No match selects
   `unknown`, never a forced label.
3. A deciding answer gets a deterministic distribution: the selected id carries
   `0.6` and the others share `0.4`, so `unknown` is never forced to zero.

The arm records `provenance: { source: "rules", arm: "rules-only", version:
"1.0.0" }`. It never calls a model, reads the network or invents a rationale.

## Reproduce

```
node scripts/check-decision-corpus.mjs docs/analysis/semantic-decisions
node --test scripts/lib/decision-contract.test.mjs
find docs/analysis/semantic-decisions/corpus -type f \
  | LC_ALL=C sort | xargs shasum -a 256 | shasum -a 256
```

The checker prints a JSON report with the tree hash, the feature coverage, the
per-family confusion matrices and the metrics for every split. A second run
emits the same bytes and leaves the corpus unchanged.

## Recorded replay

`SPEC-0113` adds the fake adapter that will carry a provider's answers, exercised
offline against the frozen validator. It is not a second contract: the adapter
builds the contract's answer record from a recorded body and returns the
validator's own result.

| Field | Value |
| --- | --- |
| Replay version | `1.0.0` |
| Payloads | **8** recorded shapes |
| Replay `treeHash` | `63c1ae38d16b0179eb2a9a69a605ef826694e93dd24de45b42eddd23332be7ef` (8 files) |
| Hash command | `find docs/analysis/semantic-decisions/replay -type f \| LC_ALL=C sort \| xargs shasum -a 256 \| shasum -a 256` |
| Checker | `node scripts/check-decision-replay.mjs docs/analysis/semantic-decisions/replay` |
| Adapter | `scripts/lib/decision-replay.mjs`; disabled by default |
| Paid draws | **0** |

```
docs/analysis/semantic-decisions/replay/
  manifest.json            payloads, case ids, limits and expected outcomes
  payloads/<id>.json       seven recorded payload files
```

The 429/quota envelope is the eighth payload and is recorded inline under the
manifest's `inline` entry, so the folder is the eight declared files (the
manifest and seven payload files) and the tree hash covers both.

A payload stores the provider's raw answer as it arrived: its `id`, the frozen
`caseId`, the echoed `questionDigest` and `contextDigest`, the answer `body`, a
`recordedAt` stamp and `source: "recorded"`. A malformed recording is the raw
text of a file that does not parse. A transport failure stores the provider's
error envelope in `body`; `retryBody`, when present, is the recorded second
attempt.

`replay(payload, question, { enabled: true })` returns one named outcome —
`validated`, `abstained` with a frozen reason, or `error` with a `SPEC-0111`
code — plus the attempt count, the fallback flag and the retry record. The
adapter is off unless enabled; it imports no network or provider module, reads no
clock, and spends at most one retry. The eight payloads and their outcomes are
published in
[`../../evals/semantic-decisions-replay.md`](../../evals/semantic-decisions-replay.md);
timeout, unavailable, cancellation and a recovering retry are exercised in
memory by `scripts/lib/decision-replay.test.mjs`, not stored as files.

## Limits

- **The corpus is synthetic.** It proves the contract and measures the rules
  arm; it does not measure field accuracy. A later spec may replace cases with
  adjudicated real ones.
- **The rules were authored with the corpus.** The held-out set was fixed before
  the baseline was run, but the cue list was written against the development and
  calibration sets, so the rates are an instrument check, not a general claim.
- **The held-out set has four cases per family.** A rate is coarse; the
  confusion matrix is published beside it so a reader can see the individual
  decisions.
- **No independent review.** The labels are single-author synthetic; the
  adjudication rule is exercised, but no human has independently verified the
  corpus.
- **The provider is out of scope.** Jev 1.14 and the hosted, small-model,
  specialized-decision and hybrid arms are the separately authorized benchmark,
  not this slice. The recorded replay adapter above is a fake adapter over eight
  authored payloads: it proves the failure contract, not a provider's schema,
  limits, retention or cost. The paid benchmark is slice 3 and remains
  unauthorized.
- **No authority from inference.** This corpus cannot change a policy, install a
  skill or gate a merge.

All 80 cases are authored here (`provenance.source: "authored"`); none is
imported from PDLC #68's diagnostic taxonomy, which is not present in this
checkout. The diagnostic family is named after that taxonomy and stands as the
proposed first family, not as a copy of it.

## Extension corpus (SPEC-0124)

The sibling [`extension/`](extension/) corpus adds 12 synthetic REASONS and
Luminary cases under the frozen contract `1.0.0` and the existing three
families/feature vocabulary; it does not rewrite the original 80-case corpus or
its hash. It uses manifest-declared case-count bounds (`minCases`/`maxCases`) in
`scripts/check-decision-corpus.mjs`, with the original 60–100 defaults preserved
for the original corpus. Its offline rules baseline, replay payload table and
limitations are recorded in
[`../../evals/semantic-decisions-extension.md`](../../evals/semantic-decisions-extension.md).
The extension replay folder is [`extension/replay/`](extension/replay/).
