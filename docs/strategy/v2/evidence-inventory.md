# Evidence inventory (SPEC-0121 / #37 F0)

Read-only inventory of the existing evidence producers/contracts against the
shared vocabulary in [`docs/glossary.md`](../../glossary.md) and
[`contracts/evidence/README.md`](../../contracts/evidence/README.md). This slice
does not rewrite any inventoried helper. Canonical term:
`grading_identity` (oracle/rubric/judge/scoring), not a separate `evaluation
identity` field.

| Existing producer / contract | Shape and outcome vocabulary | Subject / policy / input binding | Execution vs grading identity | Trust stance | Gap against contract | Disposition |
| --- | --- | --- | --- | --- | --- | --- |
| `scripts/lib/evals/runcheck.mjs` (`checkRun`) + `scripts/check-eval-run.mjs` | Run verdict summary `{findings, counts}` with finding kinds `leak`, `skillGate`, `infrastructure`, `incomplete`, `stopped-early`; exit code | Reads a run directory's manifest/cases; no policy digest or receipt subject/tree digest | Run data has model/params/isolation/skill hashes; oracle = `checkRun`; grading hash computable from stored assertions/skill gate | Existing local helper; no trusted-producer concept | No portable receipt envelope, digest binding, explicit identity split or gate decision | **Adapt now** via `scripts/lib/evidence-adapter.mjs`; bound producer `runcheck@1.0.0` → consumer `check-eval-run.mjs`; default output/exit unchanged |
| `scripts/check-evidence.mjs` + `scripts/lib/evals/evidence.mjs` | Citation findings `{level, rule, token, message}`, exit 0/1/2 | Scans `docs/evals/*` citations against stored run dirs; no receipt subject/policy digest | Run metadata only; not an execution/grading receipt | Local doc checker; no producer trust set | Findings are document-citation checks, not one receipt over one subject | **Defer/adapt later**; unchanged in this slice; may translate to receipts when a review consumer needs it |
| `scripts/spec-check.mjs` + `scripts/lib/evals/speccheck.mjs` | Findings `{level, rule, file, message}`; exit 0/1/2 | Spec frontmatter, diff file list, task/spec corpus; no policy digest | No execution/grading identity | Local structural rule checker | Not evidence about a run/fixture; lacks receipt envelope | **Defer**; keep own contract; no edit |
| `scripts/check-sensor-parity.mjs` | Process exit/output per fixture; no JSON receipt | Fixtures under skill references; detector snapshot; no policy digest | No execution/grading identity fields | Local sensor parity check; trusted by repo | Lacks observation/predicate result shape and subject digest | **Defer/adapt later**; unchanged |
| `scripts/lib/decision-contract.mjs` + `scripts/check-decision-corpus.mjs` | `validateQuestion/validateAnswer/decide` with `pass`-equivalent named errors/abstain; rules-only baseline | Contract/corpus versions, case/question/context digests, candidate ids, budget | Corpus/dataset identity available; model/provider only in later arms; rules provenance | Pure validator; no producer allowlist | Distinct semantic contract; no general EvidenceReceipt envelope | **Reuse as-is**; map outcomes through an adapter later if a receipt consumer needs it (tasks 129/137) |
| `scripts/lib/decision-replay.mjs` + `scripts/check-decision-replay.mjs` | Recorded payload outcomes `validated`, `abstained`, `error` with frozen codes, attempts/fallback/retry | Manifest/corpus hashes, question/context digests, payload files; contract version | Replay identity distinguishes recorded payload vs new behavior; no model revision; no execution/grading split | Offline adapter disabled by default; no trust set | Maps cleanly to receipt/replay basis but currently has its own envelope | **Reuse as-is**; candidate adapter later; task 139 reconciled (offline replay delivered, no rewrite) |
| `scripts/lib/correction-proposal.mjs` | Correction proposal schema/validation with named errors; offline arms | Contract version, case ids/digests, proposal fields | No execution/grading identity | Pure contract; no producer allowlist | Separate proposal contract, not an evidence receipt | **Defer**; unchanged; task 138/137 corpus remains independent |
| `scripts/lib/tdd-signature.mjs` + `scripts/check-tdd-signature.mjs` | Transcript signature findings (`test-first`, `red-before-implementation` etc.) | Transcript path/content; no policy digest | Reads recorded transcripts; no explicit execution vs grading identity | Local transcript heuristic | Transcript feature detector, not a receipt | **Defer**; unchanged |
| `scripts/lib/prose.mjs` + `scripts/check-prose.mjs` / `scripts/lib/controlled-language.mjs` | Prose/semantic-preservation findings and corpus outcomes | Frozen corpus/manifest hashes; contract version | Corpus identity only; no model/provider fields | Pure offline checker | Separate prose contract; no receipt envelope | **Defer**; unchanged |
| `scripts/lib/evals/runs.mjs` + stored `manifest.json`/`cases/*/result.json` | Run manifest with run/label/arm/model/level/params/isolation/skill hashes; results with status, assertions, execution `{durationMs,tokens,attempts,retries,error,exit}`, infrastructure/contamination/leak fields | Run ids, repo SHA, skill/fixture/prompt hashes, detector version; no policy digest | Execution fields recorded (model/effectiveModel, params, isolation, hashes); grading hash derivable from assertions via cache; identity is distributed across files | Historical local files; no producer trust registry | No single receipt over a subject; many fields missing across generations (tokens unknown on 39 draws; model sometimes `default`); no policy digest | **Read-only source** for the adapter and SPEC-0122 audit; stored runs never modified |
| `runs/metrics/*.json` (pdlc sidecars) | Stage events `{stage, status, started_at, ended_at, duration_ms, source, measurement_method, context}` for dispatch/review/verify | Spec/policy/head hashes in event context; no eval draw or fixture binding | pdlc workflow execution, not model grading identity | pdlc harness-produced; no trusted set | Different bounded context (delivery process metrics), not eval evidence | **Defer; out of eval-economics scope**; preserved as historical record |
| `scripts/eval.mjs` + `scripts/lib/evals/{execute,cache,report,rejudge,schedule,isolation,leak}.mjs` | Eval draws with pass/fail/unscored/infrastructure/contaminated, assertions, gateway, cache identity, replay/regrade mechanisms | Fixture/skill/prompt/grading hashes; run manifest metadata; no policy digest | Has execution inputs and grading hash; no explicit receipt subject/policy/derived_from | Frozen eval mechanism (SPEC-0081); no producer trust set | Supplies the frozen behaviour; must not be rewritten or reopened | **Read-only reuse**; adapter/validator live outside frozen surface |

## Tasks 129, 137 and 139 reconciliation

- **Task 129** (one evidence contract for bundled skill helpers): still a
  backlog proposal; this slice inventories the candidate helpers and defines
  the vocabulary without migrating them.
- **Task 137** (bounded decision contract/corpus, SPEC-0111): implemented; its
  own `1.0.0` contract and hashes are preserved and not rewritten; mapping to
  evidence receipts is deferred.
- **Task 139** (recorded decision replay, SPEC-0113): implemented; offline
  replay adapter and eight recorded payloads remain untouched; replay basis is
  representable in the new receipt vocabulary without changing that contract.

## Bound pair and what is not rewritten

The bound real pair is `checkRun()` in `scripts/lib/evals/runcheck.mjs`
(producer `runcheck@1.0.0`) → `scripts/check-eval-run.mjs` (consumer), connected
through `scripts/lib/evidence-adapter.mjs`. The adapter maps the existing
verdict to a receipt with explicit `unknown` identity fields; the consumer
validates the receipt in memory via `scripts/lib/evidence-contract.mjs` without
changing default output or exit codes. No existing helper output, skill, frozen
eval mechanism, stored run, pdlc policy or `package.json` is rewritten in this
slice.
