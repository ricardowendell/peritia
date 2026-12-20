# Evidence context projections and analysis decomposition — model-free verification

Model-free evidence for `SPEC-0208` (`V2.30.0`, `#121` follow-up, `TASK-234`).
The slice decomposes `src/capabilities/evidence/context.ts` into eight pure
strict Node 24 erasable TypeScript modules under
`src/capabilities/evidence/context/` behind the compatibility barrel
`context.ts`, preserves the complete previous export surface and behavior,
adds typed decomposition/purity tests, updates the existing source-purity and
typed-discovery guardrail assertions additively, records the
`evaluateReceipt()` versus review-gate eligibility ownership decision, and
syncs architecture/registry/inventory docs. No query output, exit code, CLI/bin
behavior, schema, storage format, authority, dependency, package/lockfile, CI,
policy, skill or historical ADR/spec/evidence change was made; no model,
network, paid draw, push or tag was used. All temporary differential fixtures
lived under the OS temp directory and were removed in `finally`.

Environment observed in the worktree:

- Base commit `1b9254e83286667348d308c801e4ec6cfbd2ddd3` (`1b9254e`,
  2026-12-20), branch `pdlc/SPEC-0208-evidence-context-decomposition`; Darwin
  arm64 (macOS `27.2.1`), Node `v24.22.3`, npm `11.19.1`; pinned
  `typescript@7.0.2`, `@types/node@24.19.5`, `dependency-cruiser@18.9.1`,
  `@swc/core@1.16.31`; runtime `commander@15.1.0` (unchanged).
- Fresh worktree offline install:
  `npm ci --ignore-scripts --no-audit --no-fund --offline` (240 packages;
  `node_modules/` ignored and not committed).

## Before/after measurements

| Measure | Before (`1b9254e`) | After SPEC-0208 |
| --- | --- | --- |
| Implementation source files | 1 (`src/capabilities/evidence/context.ts`) | 9 (compatibility barrel + 8 `context/*.ts` modules) |
| `context.ts` lines / bytes | 3,528 / 138,709 | barrel 62 / 1,912; eight implementation context modules 3,675 / 143,184; barrel + modules 3,737 / 145,096 |
| `context.ts` SHA-256 | `2ecf3331c8453493d19647cee85d85f9b66460f03f8355cb1a809354f7ef5360` | barrel `00a756f1a7000931beb1a5f43259e0487cae85ab2ba72a7d68269504d0719b23` |
| Runtime exports | 23 | 23 (exact frozen list; identity checked against direct modules) |
| Public types | 15 | 15 (all still exported from the barrel) |
| Total exported names | 38 | 38 |
| Typed capability modules (`src/capabilities/**/*.ts`) | 24 | 32 (33 including the new typed decomposition test) |
| Typed test files under `src/` | 1 (`markdown.test.ts`) | 2 (adds `src/capabilities/evidence/context-decomposition.test.ts`) |
| Repository modules in boundary graph | 153 | 161 |
| Boundary modules / cruised dependencies | 162 / 524 | 170 / 553 (29 new internal capability dependencies) |
| Boundary violations / cycles | 0 / 0 | 0 / 0 |
| Typed decomposition test file | none | 882 lines / 33,471 bytes / SHA-256 `0493fb0fe0b36c119e6c3984cc7df4d77ac0548a60c060fc59219306e4863ce1` (5 tests) |

The 29 new dependency-cruiser edges are all internal `context/*` module
imports: 24 unique module-to-module source/target pairs plus 5 value+type import
pairs to `contract.ts` that dependency-cruiser records separately. Cross-layer
counts are unchanged (`scripts` -> `lib` 49, `lib` -> adapters 6, `adapters` ->
capabilities 20, `capabilities` -> kernel 1, `lib` -> kernel 3, lab -> kernel 1,
etc.).

### Module inventory (measured in this worktree)

| Module (relative to `src/capabilities/evidence/`) | Lines / bytes / SHA-256 | Responsibility |
| --- | --- | --- |
| `context.ts` (compatibility barrel) | 62 / 1,912 / `00a756f1a7000931beb1a5f43259e0487cae85ab2ba72a7d68269504d0719b23` | Re-exports the complete previous value and type surface from the eight modules; no implementation. |
| `context/contract.ts` | 431 / 11,617 / `e8b87c2ce6584a1cc5ab47c73b84aba85cc932db43db271da0a46996da957ead` | Contract constants, public input/result types and internal shared normalized-analysis types. |
| `context/primitives.ts` | 200 / 6,864 / `a80d3db1ec317c47aabfcd43b67b628a0a0550d192b786f4a3f1ff02934a4a98` | Deterministic byte/character primitives, stable JSON, untrusted-text redaction/Markdown escaping, diagnostics and reference helpers. |
| `context/normalize.ts` | 143 / 5,758 / `3d0524eb0aec4857d86428b09c77ae25fdfeeffe26fb53b7450912d4ae7560ff` | Caller-input normalization for current context, exceptions and filters. |
| `context/assess.ts` | 516 / 19,739 / `e34801f208ae5e90748a260a47672abaafbe56fb1846e24c33b496307bab294b` | Current-context assessment, stored receipt eligibility/freshness, authorized exception evaluation. |
| `context/analyze.ts` | 945 / 37,572 / `7093d4309234013cef3788e8e4eab7c22f04d699865997312ea7a7e341e97e0f` | Predicate reconciliation/resolution, bindings, obligations, required predicates and the shared catalog analysis pipeline. |
| `context/projections.ts` | 682 / 25,991 / `f49c5eeb279a41d4e6647afc81d1367039c1446ddbb91682a0bc5be495d5cebb` | Output shaping and the read-only status/list/show/explain/pending projections. |
| `context/handover.ts` | 404 / 15,344 / `4eebde8472dcf5843dc8331ab219f4b2f39647787cdc33c8de5600d7ef3f341a` | Bounded handover context projection, section budgeting/truncation and omission accounting. |
| `context/render.ts` | 354 / 20,299 / `8dba3753ef57abf076255296d5f4c773dbef547e9dd29d1874f0dbdb97523237` | Deterministic Markdown/JSON rendering (results and bounded context) and exit-code mapping. |

Import direction (acyclic; every module imports only earlier/sibling context
modules):

```text
contract.ts <- primitives.ts <- normalize.ts, assess.ts, render.ts
normalize.ts, assess.ts, primitives.ts, contract.ts <- analyze.ts
analyze.ts, primitives.ts, contract.ts <- projections.ts
analyze.ts, projections.ts, render.ts, primitives.ts, contract.ts <- handover.ts
context.ts (barrel) -> contract.ts, primitives.ts, projections.ts, render.ts, handover.ts
```

## Behavior, export and differential evidence

- **Frozen public surface:** the barrel export name list equals the previous
  23 runtime names and the type-parity tuple covers all 15 previous public
  types; constants and `EXCLUDED_BY_DEFAULT` values are exact and frozen, and
  every barrel function is the same binding as its direct module function
  (`context-decomposition.test.ts`).
- **Direct module behavior:** typed tests exercise each module directly:
  primitives/redaction, snake_case normalization, current assessment, receipt
  eligibility/staleness/context-error reasons, exception validity/expiry,
  duplicate/conflicting run and predicate diagnostics, sorted ordering,
  projections, rendering, budget/omission accounting and required-unknown
  preservation (`5` tests, `5` pass).
- **Existing behavior suites:** `scripts/lib/evidence-context.test.mjs`
  (`20/20`), `scripts/lib/evidence-adapter-domains.test.mjs` (`9/9`) and
  `scripts/lib/evidence-vertical-journey.test.mjs` (`4/4`) all pass unchanged
  in their behavioral assertions; only the source-purity assertions in the two
  named test files were extended to follow the barrel and its eight modules.
- **Direct differential probe (isolated temp fixture, removed in `finally`):**
  the previous `context.ts` at `1b9254e` and the new barrel were imported in
  one model-free Node process and compared across 13 synthetic cases
  (`projectStatus`, `projectList`, `projectShow`, `projectExplain`,
  `projectPending`, bounded context default/large/tiny with redaction and
  required unknowns, stale/conflicting/duplicate runs, JSON and Markdown
  rendering). Result: `differential parity OK: 13/13 cases byte-identical
  (JSON-serialized outputs)`. This is a synthetic fixture comparison, not an
  exhaustive proof over arbitrary inputs.

## `evaluateReceipt()` versus review-gate eligibility analysis

Source inspected: `src/capabilities/evidence/context/assess.ts:190`
(`evaluateReceipt`), `src/capabilities/evidence/review-gate.ts:507`
(`evaluateReviewGate`), `review-gate.ts:1269`
(`evaluateEnforcedReviewBoundary`), and
`src/capabilities/evidence/eligibility.ts:63,177,620` (`validateReceipt`,
`evaluateGate`, `classifyReceiptProvenance`).

Shared invariants (conceptually equivalent):

- Both are pure and effect-free; structural/schema validity never uplifts
  trust, and absent/invalid current facts stay unknown/ineligible.
- Both check caller trust, current subject/policy matching, explicit
  authorized exceptions and exception expiry without allowing stored claims or
  expired exceptions to grant authority.
- Both keep assessment data separate from an enforced gate allow; context
  never returns approval (`authorization: "none"`, `enforceEligible: false`),
  and the enforced boundary in review-gate is a separate explicit API.

Observed divergences (not behavior-identical):

- **Inputs:** `evaluateReceipt` takes already-normalized stored receipt/run
  projections plus a `CurrentAssessment`; review-gate validates raw
  `packet`, `findings` and `verdict` artifacts and caller options
  (`trustedProducers`, `authorizedExceptions`, `now`).
- **Purpose/output:** context produces query projection fields (state,
  freshness, reasons, `assessmentEligible`, `enforceEligible: false`,
  observation count, diagnostics) for handover/explain flows; review-gate
  produces a `ReviewGateResult` decision (`allow` / `deny` / `incomplete` /
  `requires_approval`) with packet/findings/verdict digest binding, coverage
  checks, disclosures and protected handover/observed-check handling; the
  separate `evaluateEnforcedReviewBoundary` is the explicit enforced layer.
- **State/reason vocabulary and rules:** context maps normalized receipt
  issues and `contextErrors` to reasons such as `stale-subject`,
  `stale-packet-subject`, `stale-policy`, `missing-current-spec`,
  `invalid-receipt` and `untrusted-producer`; review-gate uses artifact codes
  such as `invalid_packet`, `verdict_packet_mismatch`,
  `verdict_findings_mismatch`, `untrusted_producer`, coverage/exception
  reasons and coverage-support states.
- **Normalization/lineage:** context compares normalized stored packets to
  caller-supplied subject/base/head/working-tree/policy/spec facts; review-gate
  checks digest bindings among packet, findings and verdict and re-validates
  packet evidence receipts.
- **Provenance/handover:** context reports the stored provenance level without
  treating it as trust; review-gate applies protected-handover/observed-check
  semantics and coverage authority.

**Ownership/consolidation decision:** consolidation was not attempted because
the contracts are not behavior-identical; replacing `evaluateReceipt` with
review-gate eligibility would require manufacturing raw packet/findings/verdict
artifacts for normalized store projections and would change reason/state/output
and decision semantics (including `allow`/enforced-boundary vocabulary).
Current behavior stays split: `context/assess.ts` owns read-only context query
assessment, while `review-gate.ts`/`eligibility.ts` own review artifact
assessment and the explicit enforced boundary. Any future sharing requires a
separately specified normalized eligibility/reason model with proven
equivalence; no unproven consolidation occurred here.

## Timing samples (#116-style, single host)

Protocol: 5 fresh Node child processes with direct argv (no shell), isolated
`HOME`/`XDG_*`/`TMPDIR` temp directories removed in `finally`, monotonic
`performance.now()` around `spawnSync`, fixture constant in-process (excluded
from timing), no OS page-cache drop, no threshold asserted. Scenario: import
the `context.ts` barrel and run `projectStatus`, `projectPending` and
`buildBoundedContext({maxBytes:100000})` on a synthetic in-memory fixture; all
children verified `exit 0` and the same output length (`4` bytes printed for
the bounded-context JSON byte length).

| Raw samples (ms, in order) | min | mean | p50 | p95 | max |
| --- | --- | --- | --- | --- | --- |
| `101.210, 85.988, 81.886, 79.858, 78.617` | `78.617` | `85.512` | `81.886` | `98.166` | `101.210` |

These are single-host process-start plus small-fixture samples, not a
performance claim or before/after speed assertion.

## Exact model-free commands and observed results

All commands were run in this worktree with the pinned toolchain; results are
the actual observed outputs (exact durations are from the recorded run).

| Command | Observed result |
| --- | --- |
| `node --test src/capabilities/evidence/context-decomposition.test.ts` | exit 0 — `tests 5`, `pass 5`, `fail 0`, `duration_ms 96.166583` |
| `node --test src/kernel/contracts/markdown.test.ts` | exit 0 — `tests 6`, `pass 6`, `fail 0`, `duration_ms 67.697167` |
| `node --test "src/**/*.test.ts"` | exit 0 — `tests 11`, `pass 11`, `fail 0`, `duration_ms 94.606292` |
| `node --test scripts/lib/evidence-context.test.mjs` | exit 0 — `tests 20`, `pass 20`, `fail 0`, `duration_ms 7223.0295` |
| `node --test scripts/lib/evidence-adapter-domains.test.mjs` | exit 0 — `tests 9`, `pass 9`, `fail 0`, `duration_ms 2769.859375` |
| `node --test scripts/lib/evidence-vertical-journey.test.mjs` | exit 0 — `tests 4`, `pass 4`, `fail 0`, `duration_ms 13777.988416` |
| `node --test scripts/lib/typescript-migration-rules.test.mjs` | exit 0 — `tests 7`, `pass 7`, `fail 0`, `duration_ms 1730.805458` |
| `node --test scripts/lib/test-integrity.test.mjs` | exit 0 — `tests 4`, `pass 4`, `fail 0`, `duration_ms 600.305209` |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 733`, `pass 733`, `fail 0`, `duration_ms 77249.300583` |
| `npm run selftest` | exit 0 — eval check `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged.` / `No findings.`; eval lab `575/575`; lib `733/733`; bootstrap `90/90`; staleness `7/7`; rust-luminary `4/4`; typed `11/11`; sensor parity `2/2 fixtures in parity` |
| `npx tsc --noEmit` | exit 0 — `TypeScript: No errors found` |
| `npm run --silent boundaries` | exit 0 — `no dependency violations found (170 modules, 553 dependencies cruised)` |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `ok docs assurance — 7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-capability-transparency.mjs` | exit 0 — `ok capability transparency — 6 documents checked` |
| `node scripts/check-catalog.mjs` | exit 0 — `ok check catalog — 18 checks, 4 profiles, 7 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store /Users/wendell/.local/share/opencode/evals/runs` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots.` / `All clear.` |
| `node scripts/eval.mjs check --root skills` | exit 0 — `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged.` / `No findings.` |
| `node scripts/check-sensor-parity.mjs` | exit 0 — `2/2 fixtures in parity` (`python 3.15 (python3)`) |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0208-evidence-context-decomposition.md --base HEAD~1` | exit 0 — `ok /Users/wendell/code/personal/public/peritia/.lane/trees/SPEC-0208-evidence-context-decomposition/docs/specs/active/SPEC-0208-evidence-context-decomposition.md — contract holds` (after the single local commit against base `1b9254e`) |
| `git diff --check` | exit 0 — no output (no whitespace errors) |

The two SPEC-0207 typed-discovery guardrails were updated minimally and
additively per OB-13: `scripts/lib/typescript-migration-rules.test.mjs` now
requires both expected typed test files to be present without pinning a count of
one; `scripts/lib/test-integrity.test.mjs` requires both expected typed test
files, checks the real `src/**/*.test.ts` glob executes `markdown.test.ts`'s six
tests, sums the real discovered per-file tests, and requires the glob's
`tests`/`pass` totals to equal that additive total with `fail 0`. No behavioral
assertion was deleted or weakened.

## Honest limits

- **Single host, local only.** All results were observed on macOS arm64 with
  Node `v24.22.3`; no Linux/Windows host, GitHub Actions run, push or tag was
  performed (policy keeps worktrees local).
- **Differential scope is finite.** The old-versus-new probe compared 13
  synthetic fixture cases in one process; it is strong parity evidence together
  with the existing suites, but it is not a formal proof over arbitrary input
  shapes.
- **Existing suites and guardrails were extended, not rewritten.** Only the
  named source-purity assertions and the two SPEC-0207 typed-discovery
  guardrails changed; all other assertions and frozen fixtures remain intact.
- **`evaluateReceipt()` analysis is source-based.** The equivalence/divergence
  finding and ownership decision come from inspecting the pure module contracts
  and reason sets; no consolidation or shared eligibility helper was introduced.
- **Timing is a small local sample.** Five fresh-child samples with no cache
  drop or threshold; no performance claim is made.
- **Boundary counts are a worktree snapshot.** D3/D8/migration inventory record
  the measured `170` modules / `553` dependencies on the `1b9254e` base with
  this SPEC-0208 layout; no future layout is claimed.
- **Out-of-scope files untouched.** `docs/README.md`, `store.ts`, package
  files/lockfile, CI, policy, skills, schema, CLI/bins and historical
  specs/ADRs/evidence were not edited; only the 19 declared files changed.
