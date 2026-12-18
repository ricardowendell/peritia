# Evidence enforcement — model-free verification (SPEC-0173 / issue #107)

Model-free, deterministic evidence for the explicit enforced review boundary
and producer provenance classification added by `SPEC-0173`. No behavioural
(paid) eval draw, model, network, tag or new dependency was run; no historical
evidence, frozen review fixture, `contracts/review/e3/` artifact or schema was
rewritten. Runtime: Node `v24.22.3` (local checkout).

## Preservation of frozen assessment behavior

- `evaluateReviewGate` is unchanged in behavior and outputs. The pure test in
  `scripts/lib/review-gate.test.mjs` reads all 13 frozen files in
  `contracts/review/fixtures/` and asserts their exact expected decision,
  reason codes and disclosure codes; `scripts/lib/review-integration.test.mjs`
  re-runs every fixture through the assessment CLI and asserts the CLI JSON
  equals the direct pure result at exit `0`, with `--input` unchanged.
- The frozen review E3 corpus (`contracts/review/e3/`) tests continue to pass
  unchanged in the full library run (`the frozen corpus has 13 valid bundles
  with exact expected gate outcomes`; `the real E3 page approves exactly the
  52-draw frozen protocol`).
- `docs/analysis/evidence/enforcement-boundary.md` records the assessment vs
  enforcement contract; no fixture, E3 or historical evidence file is in the
  diff.

## Commands and results

Run from the worktree root:

```sh
node --test scripts/lib/review-gate.test.mjs
# tests 12, pass 12, fail 0

node --test scripts/lib/evidence-contract.test.mjs
# tests 10, pass 10, fail 0

node --test scripts/lib/review-integration.test.mjs
# tests 9, pass 9, fail 0

node --test scripts/lib/*.test.mjs
# tests 408, pass 408, fail 0

node scripts/check-evidence.mjs
# 6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b;
# store /Users/wendell/.local/share/opencode/evals/runs

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0173-enforced-review-boundary.md --base HEAD~1
# ok docs/specs/active/SPEC-0173-enforced-review-boundary.md — contract holds
```

## Case coverage

| Required case | Where verified | Observed result |
| --- | --- | --- |
| Pure assessment outputs on 13 frozen fixtures | `review-gate.test.mjs` frozen-fixture test; `review-integration.test.mjs` assessment parity test | 13/13 decisions, reason codes and disclosure codes match; assessment CLI equals pure gate; exit `0` |
| Frozen E3 preservation | `scripts/lib/review-enforcement-e3.test.mjs` inside `node --test scripts/lib/*.test.mjs` | E3 corpus and 52-draw protocol checks pass |
| Provenance levels explicit (`declared`, `structurally_validated`, `observed`, `independently_verified`, optional `attested`) | `evidence-contract.test.mjs` provenance tests | levels exported exactly; `attested` reserved/unsupported without attestation service |
| Allowlist is compatibility metadata, not provenance/authentication | `evidence-contract.test.mjs` provenance classification | allowlisted embedded receipt stays `structurally_validated`, `enforce_eligible: false` |
| Protected caller-controlled handover required for observed/independently_verified | `evidence-contract.test.mjs` protected handover test; `review-gate.test.mjs` forged handover test | branded handover yields `observed`/`independently_verified`; plain JSON handover is rejected (`invalid_receipt_provenance`, deny) |
| Missing observation / handover / input closure / check definitions | `review-gate.test.mjs` incomplete-observation test | decision `incomplete` with `missing_observation`, `missing_receipt_handover`, `missing_input_closure`, `missing_check_definition` |
| Stale source/spec/policy/diff and historical packet after edit | `review-gate.test.mjs` stale/edited test; CLI fixture rejection test | decision `deny` with `stale_subject`/`stale_spec`/`stale_policy`/`stale_diff` |
| Edited packet with recomputed hashes | `review-gate.test.mjs` removed-check, downgraded-check and edited-evidence cases (packet/findings/verdict digests recomputed) | decision `deny` with `removed_required_check` / `packet_evidence_mismatch` |
| Removed required check / mismatched check definition | `review-gate.test.mjs`; CLI enforced run with changed descriptors | `removed_required_check` / `check_definition_mismatch` / `required_predicate_failed` |
| Self-authored/embedded receipts never observed | `review-gate.test.mjs` self-authored test (empty protected handover; failing/not_applicable observed receipts); CLI enforced deny test | packet-embedded claims do not count; `packet_receipt_provenance` declared at most structurally validated; empty handover is incomplete, conflicting observed outcome denies; required `not_applicable` stays incomplete |
| Packet/fixture cannot choose policy/checks/authority or override external authority | `review-gate.test.mjs` authority test; `review-integration.test.mjs` exception/fixture tests | packet `gateOptions` rejected as invalid packet; external `authorizedExceptions` controls result (requires_approval vs unauthorized deny); `--enforce --input` exits 2 |
| Exception authority external, scoped, no producer self-waiver | `review-integration.test.mjs` exception tests; `review-gate.test.mjs` exception/authority tests | matching external exception yields `requires_approval`; without it `unauthorized_exception` denies; observed `not_applicable` cannot self-waive |
| Expiring exception requires independent valid `now` | `review-gate.test.mjs` expiry test; `review-integration.test.mjs` expiring exception CLI test | missing time `incomplete` (`exception_time_missing` + `exception_expiry_unchecked` disclosure); invalid time `incomplete` (`invalid_time`) / CLI exit 2; expired `deny`; future valid time `requires_approval` |
| `--now` validated whenever supplied | `review-gate.test.mjs` `isValidReviewTimestamp`; `review-integration.test.mjs` assessment and enforced invalid `--now` runs | invalid assessment/enforced `--now` exits 2; valid ISO date-time accepted |
| Assessment CLI exits `0`/`2` and `--input` assessment-only | `review-integration.test.mjs` existing and new CLI tests | all 13 fixtures exit 0; malformed/missing/unknown args exit 2; `--input` with `--enforce` exits 2 (`assessment-only`) |
| Enforced exits `0` only allow, `1` deny/incomplete/requires_approval, `2` invalid/read/observation error | `review-integration.test.mjs` enforced CLI tests | allow `0`; stale/fail deny `1`; error receipt incomplete `1`; approval check requires_approval `1`; invalid `--now`, missing args/files, bad spec observation, fixture `--input` `2` |
| Fresh local observation via collector helpers, no observation-JSON authority | `scripts/check-review-gate.mjs` implementation (imports `workingTreeDigest`, `diffFiles`, `parseSpec`, `normalizeCheckDescriptors`, `reviewPolicyDigest`, `reviewedSubjectDigest`, `resolveCommit`, `collectReviewPacket`); CLI enforced allow test observes a real temp git repo | read-only run leaves `git status --porcelain` unchanged; outputs `decision: allow` |
| Wrapper parity and read-only/model-free boundary | `review-integration.test.mjs` direct CLI vs `bin/peritia.mjs review gate`; source scan test | status/stdout/stderr identical for enforced allow; assessment parity unchanged; CLI source has no write/model/network tokens |
| Only 12 declared files changed, listed gates green | `git diff --name-only`, `spec-check --base HEAD~1`, test commands above | only the declared files change; all listed commands pass |

## Limits and unknowns

- The protected handover is a process-local trust boundary (module-private
  brand on a live object created by the caller-controlled adapter), not a
  signature, PKI or remote attestation. It prevents plain packet/fixture JSON
  from claiming `observed`; it does not protect against a caller with equal
  workspace/process permissions who can replace code, descriptors, git state or
  invoke the adapter factory. This residual risk is documented in
  `docs/analysis/evidence/enforcement-boundary.md`.
- No paid/behavioural eval was run: this slice changes deterministic pure
  logic, the local CLI adapter and docs; E1/E3 frozen checks remain the
  behavioral record. Zero model/network/paid draws were used.
- The enforced CLI reuses existing collector behavior to run caller-supplied
  check descriptors to obtain fresh receipts. Descriptor execution is
  caller-authorized existing collector behavior, not a sandbox claim; effect
  class hardening is owned by `SPEC-0175`. The CLI itself writes no files,
  never merges/pushes/writes approvals and has no model/network path.
- `attested` is a reserved optional provenance level only; not produced or
  accepted because no attestation service/PKI exists in this slice.
- `--input` fixture evaluation is assessment/test-only and cannot provide
  enforcement authority; fixture `gateOptions` remain read only in assessment.
- E3 results are not recomputed or rewritten by this slice; the full library
  run confirms the frozen E3 protocol/corpus tests still pass.
