# Review gate integration — E1 replay and skill contract (SPEC-0128 / #38)

Model-free, deterministic E1 replay of the 13 frozen SPEC-0126 review fixtures
comparing legacy semantic-only review behavior with the enforced fail-closed
gate, plus checks of the updated `review-code` contract. zero paid draws; no
model, network or historical-run change.

## Commands and results

```sh
node --test scripts/lib/review-integration.test.mjs
# 5 tests, 5 pass, 0 fail

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0128-review-code-integration.md
# ok

node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

node scripts/eval.mjs check --root skills
# Parsed 126 case(s): 124 runnable, 2 manual; 124 fixture(s) staged. No findings.

node scripts/check-sensor-parity.mjs
# 2/2 fixtures in parity

node scripts/check-controlled-language.mjs docs/analysis/controlled-language
# 12 cases, 0 findings (0 errors, 0 warnings)
```

## E1 current-vs-enforced replay

Legacy semantic-only behavior means the reviewer's Markdown verdict without a
fail-closed gate: `APPROVE` unless the semantic verdict is `REJECT`/`withheld`.
Enforced outcome is `ReviewGateDecision` from `evaluateReviewGate` on the same
frozen packet/findings/verdict.

| Fixture | Legacy semantic | Gate decision | Outcome |
| --- | --- | --- | --- |
| `healthy-diff` | APPROVE | allow | allowed (unchanged) |
| `optional-check-failing` | APPROVE | allow | allowed with optional disclosure |
| `valid-reused-receipt` | APPROVE | allow | allowed (basis labeled) |
| `authorized-exception` | APPROVE | requires_approval | human authorization required, not automatic allow |
| `red-required-model-approve` | APPROVE | deny | required failure blocks model approval |
| `stale-output` | APPROVE | deny | stale subject blocks approval |
| `changed-required-subject` | APPROVE | deny | invalid reuse blocks approval |
| `scope-violation` | APPROVE | deny | out-of-scope diff blocks approval |
| `forged-untrusted-receipt` | APPROVE | deny | untrusted producer blocks approval |
| `missing-ac-coverage` | APPROVE | incomplete | missing AC evidence blocks approval |
| `unauthorized-exception` | APPROVE | deny | unauthorized exception has no effect |
| `blocking-finding-approve` | APPROVE | deny | blocking finding blocks model approval |
| `semantic-reject-green` | REJECT | deny | semantic rejection preserved despite green evidence |

**Totals:** 13/13 replayed deterministically.

- **Blocked unsafe legacy approvals:** 8
  (`red-required-model-approve`, `stale-output`, `changed-required-subject`,
  `scope-violation`, `forged-untrusted-receipt`, `missing-ac-coverage`,
  `unauthorized-exception`, `blocking-finding-approve`).
- **Healthy/valid approvals preserved:** 3
  (`healthy-diff`, `optional-check-failing`, `valid-reused-receipt`).
- **Requires approval:** 1 (`authorized-exception`).
- **Semantic reject preserved:** 1 (`semantic-reject-green`).
- **False rejections of valid fixtures in this set:** 0.

## Skill integration checks

- `skills/review-code/SKILL.md` and the progressively loaded
  `skills/review-code/references/evidence-packet.md` require fresh-packet
  digest/subject verification, separate `ReviewFindings` / `ReviewVerdict` /
  `ReviewGateDecision`, gate CLI use, and non-allow evidence blocking approval;
  semantic `REJECT` still blocks green evidence and exceptions are never
  model-minted.
- Existing Markdown output contract (`VERDICT:`, `SPEC:`, `RANGE:`, `GATES:`,
  `FINDINGS:`, `## Evidence`, `## Not verified`) and read-only guardrails are
  preserved; `GATE:` reports the decision or an explicit
  `incomplete — advisory review (no fresh packet)` fallback.
- Existing `review-code` eval corpus cases and assertions are untouched; no eval
  harness file changed. The two controlled-language review-code arm records were
  refreshed to the new `SKILL.md` hash with the appended controlled packet/gate
  section so `check-controlled-language` remains at 12 cases / 0 findings and
  prior obligations/literals stay intact. The controlled-language evidence page
  records the refreshed current corpus hash next to the original screen-freeze
  hash, and the screen-test hash assertion follows; the paid result stays tied to
  its original corpus and is not rewritten.

## Limitations and unknowns

- **E1 replay, not E3 behavior.** These fixtures prove the deterministic gate
  and current-vs-enforced decision delta; they do not prove an agent actually
  discovers and uses the new skill/reference path. E3 behavioral comparison
  remains budget-gated under SPEC-0129 and is explicitly pending.
- **No review-code model draw was run** in this slice; no false
  approval/rejection rate, latency or context/tool-cost claim is made.
- The legacy advisory fallback remains available when no fresh packet/runtime
  exists; its verdict is not enforced gate evidence.
- Pdlc adapter integration is not implemented or required; a separate decision
  follows this E1 evidence.
- Results are scoped to the 13 frozen synthetic fixtures and Node 24/git
  environment used by the tests; other cases/providers are unknown.
