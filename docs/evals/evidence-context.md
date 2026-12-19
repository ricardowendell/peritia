# Read-only evidence discovery, assurance queries and bounded handover context — model-free verification

Model-free evidence for `SPEC-0191` (`V2.27.0`, issue `#118` EV2 P0, `TASK-217`).
This slice adds pure effect-free strict-TS projections/rendering
(`src/capabilities/evidence/context.ts`), read-only composition
(`scripts/lib/evidence-context.mjs`), the thin CLI query entry point
(`scripts/evidence-context.mjs`) and additive `peritia evidence status|list|show|explain|pending|context`
verbs, plus optional skill guidance, docs and the interrupted/resumed fixture
story below. No model, network, paid draw, run directory, dependency, lockfile,
package script, CI workflow, schema/rule change, database/index/daemon, query
DSL, new runner or trust uplift was introduced. Host observed: macOS arm64
(`Darwin 27.2.0`), Apple M4 Max 14 logical CPUs, `38654705664` bytes memory,
Node `v24.22.3`, Git `2.56.1`; Linux/Windows were not measured.

## Exact commands and results

Run from the worktree root (all model-free):

```sh
node --test scripts/lib/evidence-context.test.mjs
# tests 20, pass 20, fail 0, duration_ms 6818.349 (observed run)

node --test scripts/lib/cli.test.mjs
# tests 32, pass 32, fail 0, duration_ms 67468.71825 (observed run)

node --test scripts/lib/controlled-language.test.mjs
# tests 17, pass 17, fail 0 (observed run)

node --test scripts/lib/controlled-language-screen.test.mjs
# tests 29, pass 29, fail 0 (observed run)

node scripts/check-controlled-language.mjs docs/analysis/controlled-language
# 12 cases, 0 findings (0 errors, 0 warnings)

node --test scripts/lib/*.test.mjs
# tests 617, pass 617, fail 0, duration_ms 67447.648084 (observed run)

node scripts/implementation-contract.mjs --spec docs/specs/active/SPEC-0191-evidence-discovery-queries-and-bounded-handover-context.md --prompt docs/prompts/SPEC-0191-evidence-discovery-queries-and-bounded-handover-context.prompt.md
# ImplementationContract SPEC-0191 — OK ... no findings (exit 0)

npx tsc --noEmit
# exit 0 (TypeScript: No errors found)

npm run --silent boundaries
# ✔ no dependency violations found (134 modules, 404 dependencies cruised)

node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

node scripts/eval.mjs check --root skills
# Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged. No findings.
# (pre-existing unverified-target warnings on stderr)

node scripts/check-docs-assurance.mjs
# ok docs assurance — 6 documents, 2 SVG diagrams, 4 Mermaid blocks,
# 3 external links advisory (not fetched); 0 errors, 0 warnings

node scripts/check-capability-transparency.mjs
# ok capability transparency — 6 documents checked

node scripts/check-catalog.mjs
# ok check catalog — 15 checks, 4 profiles, 7 intentional differences;
# 0 errors, 0 warnings

node scripts/check-evidence.mjs
# 6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b;
# store /Users/wendell/.local/share/opencode/evals/runs

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0191-evidence-discovery-queries-and-bounded-handover-context.md --base 885e315
# ok /Users/wendell/code/personal/public/peritia/.lane/trees/SPEC-0191-evidence-discovery-queries-and-bounded-handover-context/docs/specs/active/SPEC-0191-evidence-discovery-queries-and-bounded-handover-context.md — contract holds
```

Committed locally on `pdlc/SPEC-0191-evidence-discovery-queries-and-bounded-handover-context`
in one clean commit against base `885e315`
(`git diff --name-only 885e315` = the 22 declared files). The repository
pre-commit hook ran normally (no bypass) and passed all its checks including
the full library and controlled-language tests. No push or tag was made.

**Post-review remediation (same 22-file scope, same single local commit):**
fixed the reviewer's five findings and added regression coverage. (1)
`bin/peritia.mjs` verb dispatch now uses own-property lookup for evidence/eval/
spec/implementation/capability tables so inherited `Object.prototype` keys
(`constructor`, `toString`, `__proto__`, `hasOwnProperty`, `valueOf`,
`prototype`) exit 2 on stderr without spawning a child; `scripts/evidence-context.mjs`
also guards its per-verb option table with an own-property check. (2) A `--limit`
below the stored run count preserves store presence (`store.present:true`,
`store.empty:false`, `truncated:true`, observed `total`) and reports only
`list_limit_exceeded` (plus the truncated listing) without false `store_missing`/
`store-empty` findings or unknowns. (3) A valid scoped exception for a failed
predicate still yields `requires_approval` data (never allow, exit 0, no red
finding), but it never waives a missing observation: a missing observation stays
`missing` with `missing_predicate_evidence`, reason `missing-observation-not-waived`
and exit 1. (4) Requested `--run` absence yields `run_missing` finding and
`run-unavailable` unknown consistently across `list`/`show`/`explain`/`pending`/
`context`; unmatched spec filters yield `filter_no_match` across the applicable
verbs (including a present empty store) and unmatched task filters yield
`filter_no_match` for `pending`/`context`. (5) `docs/cli.md`, analysis, guide,
contracts and threat-model exit wording now matches shipped behavior: a present
empty store is exit 0 with explicit `store-empty` for `status`/`list`/`context`,
exit 1 for `pending` (`missing_obligations`) or any explicit missing `--run`
(`run_missing`), and `--limit` truncation preserves presence.

Controlled-language sync (SPEC-0128/SPEC-0130 precedent): the review-code
`SKILL.md` section appended plain prose with no new surface literals; arms
`06-review-code-3` and `07-review-code-4` were refreshed to source SHA
`b702a25a7177f353187e13f899b7b603e0519511b7b705be3d5ce05c8a57afb6` with
faithful B/C/D appended texts (C/D profile-v1 compliant; historical obligations
and literals preserved). `docs/evals/controlled-language.md` current-checkout
corpus treeHash is now
`0b9709cf135bb4a681fcc0610864bf78cc302a053661ac1a0b9088b5e08d6a4a` (15 files;
exact documented `find ... | LC_ALL=C sort | xargs shasum -a 256 | shasum -a 256`
command); the historical screen-freeze hash
`b7344826619507f19fbd1e35d0527ba0510301f8a06cd3920ae5b5ed964190bf` and the
2026-11-28 measurement are untouched. The screen test's hardcoded page-hash
assertion was updated to the same current-checkout hash per precedent.

The fixture tests use isolated temp project/HOME/XDG/TMPDIR fixtures removed in
`finally`; they do not write the real repository `.peritia`, global host state,
eval store or any network/model provider. No behavioural model draw, provider
call or run directory was created.

## Fixture matrix (model-free)

| Requirement / negative case | Coverage in `scripts/lib/evidence-context.test.mjs` and `scripts/lib/cli.test.mjs` | Observed expectation |
| --- | --- | --- |
| Pure strict-TS/effect-free projections, stable ids/order/dedupe/conflicts/unsupported/missing/lineage/unknown | static purity test + pure projection tests | import-free/no fs/process/Date.now/new Date/randomness/fetch; deterministic JSON; duplicate/conflicting runs/predicates explicit |
| Explain both directions + ineligibility reasons + manual binding/unbound/no invented requirement | pure explain test + positive fixture | forward obligation -> binding -> predicate -> observation/receipt -> assessment and reverse predicate -> obligations/checks; unknown binding target ignored with diagnostic; absent/unconfirmed binding `unresolved` |
| Pending AC/OB/REASONS obligations + manual confirmed binding + eligible observations + scoped exceptions | pure pending/exception tests + positive fixture + expired/valid exception fixture | `pass` only with explicit current facts and caller trust; unconfirmed/missing binding unresolved; expired exception finding; valid scoped exception for a failed predicate `requires_approval`, never `allow`; missing observation never waived (`missing` + `missing_predicate_evidence`, exit 1) |
| Bounded context determinism/caps/required unknowns/untrusted Markdown/redaction | pure bounded context test + oversized fixture + malicious Markdown fixture | byte and character caps enforced; truncation/omissions marked; `required_unknowns` preserved; secrets/paths redacted; HTML neutralized; Markdown quoted as `[data]` |
| Missing/empty store read-only/no init/no writes | missing/empty fixture test + CLI parity | missing store finding `store_missing` exit 1 and no `.peritia` created; present empty store explicit `store-empty` with `status`/`list`/`context` exit 0, `pending` exit 1 (`missing_obligations`), explicit missing `--run` `run_missing` exit 1 across `show`/`explain`/`list`/`pending`/`context`; `.peritia` tree unchanged |
| Stale after relevant edit | negative matrix | receipt/obligation `stale`, no verified observation |
| Changed policy / required predicate | negative matrix | policy change `stale`; unknown required check definition finding exit 1 |
| Unrelated green / forged claim / removed artifact | negative matrix + positive forged fixture | unrelated pass does not satisfy stale/unresolved obligation; untrusted-producer receipt ineligible; tampered receipt artifact digest failure finding; removed receipt explicit failure finding |
| Invalid lineage / unsupported version | negative matrix | manifest metadata mismatch finding `invalid_lineage`; layout `9.9.9` finding `unsupported_version`; pure lineage/version cases |
| Unknown applicability / cross-worktree mismatch / missing authority | pure unknown test + negative matrix + explicit missing-authority fixture | missing current subject/policy/spec/authority/time stays `unknown`/`ineligible`; cross-worktree subject stale; no verified |
| Malicious/instruction-like Markdown artifact | malicious Markdown fixture + pure text test | no raw secret/path/`<script>`; no active heading/link; quoted untrusted-data notice in show/explain/pending/context |
| Oversized/truncated context preserving required unknowns | pure + integration oversized fixture + tiny cap | `truncated`/`omitted_count`/`omitted_refs` explicit; required unknown refs preserved; tiny cap `cap_exceeded_by_required_unknowns: true` |
| Stable IDs/determinism JSON-Markdown/CLI exits/parity/read-only snapshots | positive fixture + CLI tests + usage tests | byte-identical repeated JSON/Markdown, wrapper/direct parity, `.peritia` snapshot unchanged, exit 0/1/2 semantics |
| Legacy evidence run/audit + unsupported/prototype-key verbs | existing CLI1 test + new wrapper test | `evidence run`/`evidence audit` parity/args/exits unchanged; `wat`/`lint`/`store`/`export` and inherited keys `constructor`/`toString`/`__proto__`/`hasOwnProperty`/`valueOf`/`prototype` exit 2 with empty stdout and no module/child error across evidence/eval/spec/implementation/capability dispatch |
| Limit truncation, requested missing run, unmatched filter | new fixture regressions | `--limit 1` on a 3-run store exits 1 with `list_limit_exceeded`, `store.present:true`, `store.empty:false`, `truncated:true`, `total:3`, no `store_missing`/`store-empty` finding or unknown; missing `--run` yields `run_missing` + `run-unavailable` across list/show/explain/pending/context; unmatched spec gives `filter_no_match` across applicable verbs (including empty store) and unmatched task gives `filter_no_match` for pending/context |
| No false current verification/enforced allow | multiple assertions across tests | no `enforce_eligible:true`, no `decision:"allow"`, `authorization` states never approval; `query_only:true` |

## Interrupted/resumed consumer story (temp fixture)

The story was executed as a model-free temp-fixture consumer simulation using
the real CLI and store adapter (not a live model/agent or external consumer):

1. **Interrupted after checks.** Publish a stored review run `interrupted-1`
   for a changed file where `lint` passed and `unit-tests` was `unknown`
   (interrupted before completion). The explicit current context supplies
   obligations `AC-1`/`AC-2` and caller-confirmed manual bindings to `lint` and
   `unit-tests`. `pending` reports `AC-1=pass` and `AC-2=unknown`, with explicit
   `obligation-unknown` required unknown.
2. **Relevant edit.** Simulate an edit changing the current subject head,
   working-tree digest and reviewed-subject digest. `context`/`pending` now
   report both obligations `stale`, zero verified observations and required
   unknowns for both obligations/required checks; the previous receipt is not
   treated as current.
3. **Resume without transcript.** A new agent reads only the store via the
   shared read-only queries (`pending`, `context`, `explain`, `show`, `list`):
   `pending` returns the stale checks with reasons/suggestions and stable links;
   `context --max-bytes 6000` returns bounded JSON/Markdown (observed JSON 4936
   bytes, Markdown 1909 bytes, `omitted_count=13`, all 4 `required_unknowns`
   preserved) with next steps to re-run the predicates; no prior transcript or
   code edits were needed or touched.
4. **Fresh re-observation.** The agent re-runs/observes the current checks and
   publishes a new immutable run `refreshed-1` with the new subject and
   `pass` results; the superseded run remains unchanged. `pending` now reports
   `AC-1=pass`, `AC-2=pass`, verified observations with
   `assessment_eligible:true` and `enforce_eligible:false`; `context` exposes
   them as verified data only, never an enforced allow.
5. **Fresh reviewer independent verification.** A fresh reviewer loads the
   bounded context/explain output, independently re-observes the current
   subject and runs a real model-free verification child
   (`node -e "process.exit(0)"`) rather than trusting the worker assertion; the
   query output remains `query_only:true` and `authorization` never approval.
6. **Trivial-change control.** With no explicit obligations/bindings and the
   refreshed packet's criteria only, `pending` yields `unresolved` obligations
   (absent manual binding), no `pass` and explicit data exit 0 — no invented
   requirement, binding or approval.
7. **Standalone/manual degradation.** On a project with no store/CLI, queries
   report `store_missing` read-only with exit 1 and write nothing; the skill
   references keep the standalone/manual procedure and never require the
   helper. (Skill guidance changes are recorded below and in the docs.)

## Before/after measurements (#116 protocol)

Protocol followed where feasible: fresh Node child per sample with direct argv
(no shell), monotonic `performance.now()` wall-clock around `spawnSync`,
isolated `HOME`/`XDG_CONFIG_HOME`/`XDG_DATA_HOME`/`XDG_CACHE_HOME`/`TMPDIR`,
fixture setup excluded from timing, no OS page-cache drop (cold means cold
process/fixture, not emptied cache), correctness/oracle checked separately
(exit/status/stdout/stderr plus story assertions), all raw samples retained,
linear-interpolation-R7 p50/p95 summaries, 5 samples per scenario, no timing
threshold enforced or proposed, small synthetic fixture.

**Before (scattered manual read path).** To inspect the interrupted run
manually a fresh child listed/read the store's manifest, packet and receipt
files (`4811` raw bytes across 3 files; real discovery would additionally need
a directory listing). Raw samples (ms, in order): `26.248, 24.169, 23.513,
30.698, 24.053`; min `23.513`, mean `25.736`, p50 `24.169`, p95 `29.808`, max
`30.698`; stdout `4811` bytes. This baseline only reads files: it has no
shared validation, current-context comparison, pending state, provenance
classification or unknown preservation.

**After (shared read-only queries over the same temp fixture).** Raw wall
samples (ms, in order), all exit 0, stderr empty:

| Scenario | Raw samples (ms) | min | mean | p50 | p95 | max | stdout bytes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `evidence pending --json` (interrupted/stale) | 91.319, 81.203, 79.773, 80.194, 84.644 | 79.773 | 83.427 | 81.203 | 89.984 | 91.319 | 11637 |
| `evidence context --json --max-bytes 6000` (interrupted/stale) | 89.720, 87.219, 88.594, 85.501, 86.130 | 85.501 | 87.433 | 87.219 | 89.495 | 89.720 | 4936 |
| `evidence context` markdown `--max-bytes 6000` | 88.384, 85.977, 88.656, 86.103, 86.140 | 85.977 | 87.052 | 86.140 | 88.602 | 88.656 | 1909 |
| `evidence explain --json` (interrupted/stale) | 84.956, 80.529, 81.513, 82.269, 78.400 | 78.400 | 81.533 | 81.513 | 84.419 | 84.956 | 16434 |
| `evidence context --json --max-bytes 4096` (oversized/truncated) | 84.033, 83.164, 81.802, 83.062, 83.936 | 81.802 | 83.199 | 83.164 | 84.014 | 84.033 | 3439 |
| `evidence status --json` | 95.565, 79.624, 79.268, 79.830, 79.260 | 79.260 | 82.709 | 79.624 | 92.418 | 95.565 | 5343 |
| `evidence list --json` | 80.232, 79.816, 80.299, 81.589, 92.444 | 79.816 | 82.876 | 80.299 | 90.273 | 92.444 | 2875 |

Story measurements from the same fixture:

- **Retrieval calls:** manual baseline = 1 fresh child performing 3 file reads
  (plus directory listing if discovering); shared path = 1 query invocation
  (`pending` or `context`) for the selected run. Queries made `0` check
  executions; the fresh reviewer explicitly ran `1` independent model-free
  check command; re-observation published 1 new refreshed run containing 2
  check results.
- **Context output bytes/limits:** interrupted/stale context JSON `4936` bytes
  (Markdown `1909`, char counts `4934`/`1900`) within `--max-bytes 6000`,
  `truncated:true`, `omitted_count:13`, `required_unknowns_preserved:true`;
  oversized fixture at cap `4096`: JSON `3439` bytes (Markdown `1388`),
  `truncated:true`, `omitted_count:14`, `required_unknowns_preserved:true`;
  refreshed context JSON `5916` bytes at cap `6000`. Pending JSON is verbose
  (`11637` bytes) and was not capped; bounded context is the handover output.
- **Repeated executions / rework:** after the simulated edit the stale run was
  not rewritten or deleted; one new refreshed run was published (rework = 1
  new immutable run, 0 rewrites/deletions). `pending`/`context`/`explain`/`show`/
  `list` repeated identically (byte-identical stdout) and executed no checks.
- **Storage growth:** `.peritia` grew from `4811` bytes/3 files to `9614`
  bytes/6 files after publishing `refreshed-1` (+`4803` bytes, +3 files:
  manifest, packet, receipt) while the interrupted run stayed intact.
- **Human interventions:** `0` in this model-free fixture; scoped exception
  tests show `requires_approval` as an explicit state without automatic
  approval, not a human trial.
- **Unsupported completion / false approvals:** interrupted/stale pending had
  `0` verified observations and stale/unknown states; across observed query
  outputs `0` instances of `enforce_eligible:true` or `decision:"allow"` were
  asserted; `0` model/network calls. These are fixture assertions, not
  behavioral rates.
- **Time-to-resume:** only the model-free invocation wall-clock above is
  measured; agent/human time-to-resume, comprehension or outcome improvement
  was not measured and is not claimed. Query wall-clock is higher than the raw
  file-read baseline because each invocation starts Node and validates/projects
  the store; no performance superiority or threshold is claimed.

Raw samples are few and noisy (Node startup/OS variance dominates); no p95
precision, large-store, concurrency-throughput, disk-full recovery,
power-loss, cross-platform or real-consumer claim is made.

## Observed vs unverified limits

- **Observed here:** pure contract and integration fixture tests
  (`scripts/lib/evidence-context.test.mjs` 20/20 including limit, missing-run/
  filter and non-waived-missing-observation regressions), CLI parity/help/
  invalid/legacy/prototype-key tests (`scripts/lib/cli.test.mjs` 32/32),
  controlled-language arm test 17/17, screen test 29/29, validator 12 cases/
  0 findings, full library tests 617/617, `tsc --noEmit`, boundaries (`134`
  modules, `404` dependencies),
  skills validation/eval check, docs assurance, capability transparency,
  catalog, evidence audit, implementation-contract verification, spec-check,
  the interrupted/resumed temp-fixture story and the raw measurement samples
  above.
- **Scope correction:** the original 17-file list omitted the existing
  controlled-language refresh companions required when
  `skills/review-code/SKILL.md` changes (arms #06/#07, `docs/evals/controlled-language.md`,
  and the prompt path for re-stamping); the screen test's hardcoded page-hash
  assertion is also a mandatory companion per SPEC-0128/SPEC-0130/SPEC-0145
  precedent. The spec now declares 22 files; all 22 are changed and no other
  files are touched.
- **Unverified / not claimed:** real external consumer outcome or interrupted/
  resumed agent behavior (only a scripted model-free temp-fixture story was
  run); behavioral superiority, production readiness, certification, release
  artifact or external-human trial; Linux/Windows behavior; large stores,
  power-loss/fsync durability beyond existing store claims; sandbox/PKI/
  encryption/cross-user protection; exact DLP/redaction exhaustiveness;
  `#119` portable bundles/export/import/CI publishing (planned/not available).
- **Skill integration:** implementation receipt reference and review-code
  skill/evidence-packet reference consume the shared read-only queries where
  available, preserve standalone/manual fallback, forbid per-skill directory
  walking/duplicate query model, require independent reviewer re-observation/
  verification/re-running and never treat worker assertion, missing context or
  truncated context as approval; `skills/implement-from-prompt/SKILL.md` and
  `docs/README.md` were untouched.
