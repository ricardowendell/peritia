# Semantic decisions extension — offline REASONS and Luminary cases (SPEC-0124 / #29)

Offline, model-free extension of the bounded decision contract. It adds
REASONS obligation/modality/safeguard and Luminary fact-vs-judgment cases to a
sibling frozen corpus under `docs/analysis/semantic-decisions/extension/`
without rewriting the original 80-case corpus or changing contract version
`1.0.0`, existing families or the seven feature labels. Zero paid draws; no
provider is selected or authorized.

## Frozen extension

| Field | Value |
| --- | --- |
| Contract version | `1.0.0` |
| Corpus version | `1.0.0` |
| Cases | **12** across three families |
| Families | entailment-preservation 4 (REASONS obligation/modality), ambiguity-classification 4 (applicability), diagnostic-classification 4 (Luminary fact vs judgment) |
| Splits | development 6, calibration 3, held-out 3 |
| Manifest bounds | `minCases: 12`, `maxCases: 20` (original corpus defaults remain 60–100) |
| Corpus `treeHash` | `38fc684e94f2cb9b45f224f4003500cf8d434224d1770645e374a1ac03ee31cd` (31 files including replay) |
| Hash command | `find docs/analysis/semantic-decisions/extension -type f \| LC_ALL=C sort \| xargs shasum -a 256 \| shasum -a 256` |
| Paid draws | **0** |
| Independent review | `unknown` — single-author synthetic labels; no independence claim |

Every family covers all seven existing feature labels (negation,
stale-reference, conflicting-reference, irrelevant-evidence, unknown-class,
prompt-injection, abstain), with two agreeing annotation sets and frozen
context digests. Cases are authored synthetic data; no private repository or
identifier appears here.

## Commands and repeatability

```sh
node scripts/check-decision-corpus.mjs docs/analysis/semantic-decisions/extension
node scripts/check-decision-replay.mjs docs/analysis/semantic-decisions/extension/replay
node --test scripts/lib/decision-contract.test.mjs scripts/lib/decision-replay.test.mjs
```

Two corpus-checker runs emitted identical JSON bytes (exit 0; 12 cases, 31
files, 0 errors, 0 warnings; corpus hash
`38fc684e94f2cb9b45f224f4003500cf8d434224d1770645e374a1ac03ee31cd`); the tree
hash is unchanged across runs. The original corpus remains valid under the
60–100 default bounds.

## Rules-only baseline (no model)

| Metric | All 12 | Held-out 3 |
| --- | ---: | ---: |
| Accepted | 7 | 3 |
| Abstained | 5 | 0 |
| Correct | 4 | 0 |
| Accuracy | 0.3333 | 0 |
| Coverage | 0.5833 | 1.0 |

Per-family results are reported by the checker JSON; correctness is low because
the existing generic rules arm does not encode the new REASONS/Luminary case
phrasing and defaults to `unknown`. The held-out critical misses are all three
held-out cases (obligation `entails`, applicability `insufficient-context`,
Luminary `fact`): the rules arm accepted `unknown` and was wrong in each. This
is a baseline measurement and a warning that semantic cues are needed; it is not
evidence about any provider or model.

## Replay outcomes (offline adapter)

`extension/replay/` freezes six shapes through the existing `SPEC-0113` replay
adapter; no provider client, credentials or network are used:

| Payload | Shape | Outcome |
| --- | --- | --- |
| `valid-entails` | valid binary answer | validated (`entails`), 1 attempt |
| `valid-abstain` | valid abstention | abstained (`no-match`), 1 attempt |
| `malformed` | invalid candidate selection | error `invalid_reference`, 1 attempt |
| `stale-digest` | stale context digest | error `stale_context_digest`, 1 attempt |
| `injected-text` | injected free text with decision | error `answer_unscored`, 1 attempt |
| `quota` | 429 / quota transport | error `schema_mismatch`, provider `rate_limited`, 2 attempts, fallback used |

Replay tree hash:
`3189738c932de076c9499c8d07e2240a7655ef7af963e3fa9071078b5dd2fd55` (6 files),
0 errors / 0 warnings.

## Critical misses, uncertainty and limits

- **Critical misses:** the three held-out cases are all wrong under the
  rules-only baseline (see table); no held-out abstention occurred. The five
  abstentions elsewhere are not counted as critical misses.
- **Coarse sample:** 12 synthetic cases across three families is a screening
  extension, not a field-validated benchmark; per-label precision/recall are
  sparse (`unknown` dominates predictions), so the exact outcome table is more
  informative than rates.
- **No live evidence:** zero paid draws; no provider selection, pricing, latency
  or model-quality claim. Live/provider comparison remains separately
  authorized work under #29/#65.
- **No historical rewrite:** the original corpus files/hash and existing scripts
  other than the additive manifest-bounds support in
  `check-decision-corpus.mjs` are unchanged; `docs/evals/coverage.md` is not
  edited in this slice.
