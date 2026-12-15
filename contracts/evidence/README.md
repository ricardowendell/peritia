# Evidence contract (v1.0.0)

The evidence contract is Peritia's small shared boundary vocabulary for
observations, predicate outcomes and producer receipts; canonical terms are in
[`docs/glossary.md`](../../docs/glossary.md). The schema documents the boundary
and `scripts/lib/evidence-contract.mjs` implements its pure core rules without
a runtime dependency. Nothing here rewrites the eval harness or historical runs.

## Shape and identity

`contracts/evidence/evidence.schema.json` (JSON Schema 2020-12) defines minimal
`Observation`, `PredicateResult` and `EvidenceReceipt` definitions. One receipt
is one producer evaluation over one subject/inputs/policy/fixture with named
predicate results; duplicate or conflicting predicate ids fail closed.

- `execution_identity` records the inputs that determine run behaviour (model
  and provider revision with explicit `unknown` when unavailable, harness/tool
  configuration, prompt/context, fixture/skill digests, isolation contract and
  relevant environment).
- `grading_identity` records oracle/assertion version, rubric/expected
  behaviour, judge configuration and scoring policy. `evaluation identity` is
  not a second field; the canonical term is `grading_identity`.
- `evidence_basis` is `execution`, `replay` or `derived_grading`. A
  `derived_grading` receipt must name one immutable parent via `derived_from`
  (`{kind, id, digest}`); missing/multiple/empty parents are rejected.

## Trust and regrading limits

Schema validity never establishes authenticity, authority, model judgment,
environment correctness, code execution or reproducibility across unavailable
provider revisions. Validation requires a caller-supplied trusted-producer set;
a producer outside it is rejected as `untrusted_producer`. A producer's
`not_applicable` result does not satisfy a required predicate unless the
caller's requirement explicitly marks it optional/inapplicable — producers
report, the requirement decides obligation.

Changed grading identity with unchanged execution identity may produce a derived
grading receipt only when the immutable execution artifact is sufficient and
`derived_from` names it. Changed execution identity invalidates reuse. An
insufficient artifact yields `unknown` or requires a fresh execution; historical
results are never silently rewritten.

## Bound producer and consumer

The first real existing binding is the deterministic `checkRun()` verdict
producer in `scripts/lib/evals/runcheck.mjs` consumed by
`scripts/check-eval-run.mjs` through the thin
`scripts/lib/evidence-adapter.mjs`. The adapter declares its producer
name/version mapping, maps missing identity to explicit `unknown`, and
`check-eval-run.mjs` validates the receipt in memory before its existing
report/exit status. Default output/exit semantics are unchanged; no new flag is
added here. `scripts/check-evidence.mjs` and `scripts/eval.mjs` are untouched.

## Migration route (from the inventory)

- **Reuse now / adapt through this vocabulary:** `runcheck.mjs` run verdicts via
  the thin adapter; decision-contract/decision-replay and correction-proposal
  named outcomes can map through adapters without changing their own contracts.
- **Adapt later:** `check-evidence.mjs` citation findings, `spec-check.mjs`
  findings, `check-sensor-parity.mjs` exit/output and `runs/metrics` sidecars
  remain in their own shapes until a concrete consumer needs a receipt.
- **Defer:** `prose.mjs` and `tdd-signature.mjs` keep their present contracts;
  no migration is authorized in this M0 slice.
