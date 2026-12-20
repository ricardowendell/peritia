# End-to-end evidence journey, direct-versus-stored equivalence and cost evidence — model-free verification (SPEC-0205)

Model-free evidence for `SPEC-0205` (`V2.29.0`, issue `#121` slice D,
`TASK-231`). This slice adds one model-free isolated journey test
(`scripts/lib/evidence-vertical-journey.test.mjs`) and this evidence page; it
makes no production/source/script/schema/storage/format/authority/CLI/policy/
package/lockfile/CI change. No model, network, npx, paid draw, run directory,
new dependency, historical rewrite, `docs/README.md` edit, global or
real-project mutation, push or tag was made. Existing evidence/store/collector/
review-gate/context/implementation-receipt/adapter tests were not edited or
weakened. Only the three declared files changed.

Environment observed: base commit
`1967e90` (`2026-12-19`, current main including merged V2.29 slices
SPEC-0197–SPEC-0204), worktree
`SPEC-0205-evidence-end-to-end-journey-direct-vs-stored-equivalence-and-cost`;
host `Ricardos-MacBook-Pro.local`, Darwin arm64 kernel `27.2.0`, macOS
`27.2.1`, Apple M4 Max 14 logical CPUs, `38654705664` bytes memory, Node
`v24.22.3`, npm `11.19.1`, Git `2.56.1`, package version `1.0.0`, pinned
`typescript@7.0.2`, `@types/node@24.19.5`, `dependency-cruiser@18.9.1`,
`@swc/core@1.16.31`, runtime `commander@15.1.0`. Worktree dependencies were
installed locally with the offline command
`npm ci --ignore-scripts --no-audit --no-fund --offline --silent` (exit 0;
`node_modules` is ignored and not committed; no package/lockfile change).

## Exact model-free commands and observed results

All commands were run from the worktree root on the final worktree:

| Command | Observed result |
| --- | --- |
| `node --test scripts/lib/evidence-vertical-journey.test.mjs` | exit 0 — `tests 4`, `pass 4`, `fail 0`, `cancelled 0`, `skipped 0`, `duration_ms 12695.699833` |
| `node --test scripts/lib/evidence-store-io.test.mjs` | exit 0 — `tests 19`, `pass 19`, `fail 0` (existing suite unmodified) |
| `node --test scripts/lib/review-collector.test.mjs` | exit 0 — `tests 22`, `pass 22`, `fail 0` (existing suite unmodified) |
| `node --test scripts/lib/review-gate.test.mjs` | exit 0 — `tests 15`, `pass 15`, `fail 0` |
| `node --test scripts/lib/evidence-context.test.mjs` | exit 0 — `tests 20`, `pass 20`, `fail 0` |
| `node --test scripts/lib/implementation-receipt.test.mjs` | exit 0 — `tests 9`, `pass 9`, `fail 0` |
| `node --test scripts/lib/evidence-adapter.test.mjs` | exit 0 — `tests 3`, `pass 3`, `fail 0` |
| `node --test scripts/lib/evidence-adapter-domains.test.mjs` | exit 0 — `tests 9`, `pass 9`, `fail 0` |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 709`, `pass 709`, `fail 0`, `cancelled 0`, `skipped 0`, `duration_ms 75920.849584` |
| `npx tsc --noEmit` | exit 0 — `TypeScript: No errors found` |
| `npm run --silent boundaries` | exit 0 — `no dependency violations found (162 modules, 524 dependencies cruised)` |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `ok docs assurance — 7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-capability-transparency.mjs` | exit 0 — `ok capability transparency — 6 documents checked` |
| `node scripts/check-catalog.mjs` | exit 0 — `ok check catalog — 15 checks, 4 profiles, 7 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store /Users/wendell/.local/share/opencode/evals/runs` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots. All clear.` |
| `node scripts/eval.mjs check --root skills` | exit 0 — `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged. No findings.` |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0205-evidence-end-to-end-journey-direct-vs-stored-equivalence-and-cost.md --base HEAD~1` | exit 0 — contract holds; diff is exactly the three declared files; 2 pre-existing `depends_on-asymmetric` warnings (SPEC-0202 and SPEC-0204 do not list SPEC-0205 in `blocks:`) |
| `git diff --check` | exit 0 — no output (no trailing whitespace) |

No behavioural model draw, provider call or eval run directory was created.
Every journey fixture lives under an isolated OS temp directory (`HOME`,
`XDG_*`, `TMPDIR`, `LC_ALL=C`, `LANG=C`, `TZ=UTC`, `NO_COLOR=1`) and is
removed in `finally`; each test asserts the temp root no longer exists, the
isolated HOME/XDG/TMPDIR tree is empty, and the real repository `.peritia`
tree is unchanged with no `.peritia/{evidence,reports,cache}` created.

## Fixture design and public paths exercised

The test creates a real local temp Git project (`journey  project`) with:

- `docs/specs/SPEC-9001-demo.md` (`status: ready`, scope `src/` + `tests/`,
  `AC-1`/`AC-2`) and `docs/prompts/SPEC-9001-demo.prompt.md`;
- `.peritia/profile.json` (`{"version":1}`), tracked/unchanged;
- `src/shared.mjs`, `src/feature.mjs`, `tests/feature.test.mjs`,
  `checks/lint.mjs`, `checks/unit.mjs`;
- base commit feature value `1`, implementation head commit value `2` (worktree
  and test updated); a post-green commit changes both to `3` while checks stay
  green;
- two read-only deterministic check commands run by the real collector:
  `node checks/lint.mjs` (`lint:ok`) and `node checks/unit.mjs`
  (`unit:ok`, validates the imported feature export).

Public entry points used throughout (no stand-ins or bypasses):
`scripts/review-packet.mjs`, `scripts/check-review-gate.mjs`,
`scripts/evidence-context.mjs`, `scripts/implementation-receipt.mjs`,
`bin/peritia.mjs` (`review packet`, `review gate`, `evidence *`,
`implementation receipt`), and the compatibility adapter facades
`scripts/lib/{review-collector,evidence-store-io,evidence-context,review-gate}.mjs`.

The test has four model-free cases (all pass): the implementation-to-review and
resumed-agent journey; stale/forged/removed/unknown/missing/corrupt/truncated
refusal matrix; unauthorized/unmanaged write and no-trust-uplift safety; and
non-vacuous drift controls.

## Journey steps, outputs and exit codes

| Step | Public entry point / input | Observed output and exit | Key assertions |
| --- | --- | --- | --- |
| 1. Default collection | `scripts/review-packet.mjs --repo ... --base ... --head ... --spec ... --checks ... --trusted-producer review-collector@1.0.0 --created-at 2026-12-19T00:00:00.000Z --id journey-001 --json` and wrapper `peritia review packet ...` | stdinless, stdout complete packet JSON, stderr empty, exit 0; wrapper stdout/stderr/exit identical | no `.peritia/evidence`, project tree unchanged; packet validates; two `pass` receipts (`lint`, `unit`); spec id/digest/scope, diff files and subject digests agree with fresh read-only `parseSpec`/`reviewPolicyDigest`/`diffFiles`/`workingTreeDigest`/`reviewedSubjectDigest` |
| 2. Implementation receipt | `scripts/implementation-receipt.mjs --receipt <green-receipt.json> --context <green-context.json> --json` and wrapper `peritia implementation receipt ...` | stdout JSON `ok:true`, `findings:[]`, `quality_claim:"not_claimed"`, `semantic_equivalence:"unknown"`, exit 0; wrapper parity; inputs unchanged | receipt binds SPEC-9001 spec/prompt digests, contract digest, subject, exact changed files (`src/feature.mjs`, `tests/feature.test.mjs`), read snapshot, a real `node --test tests/feature.test.mjs` observed run and eligibility; no file writes |
| 3. Publication and repeat | `scripts/review-packet.mjs ... --json --store-publish`, repeated identically; adapter `loadStoredReviewPacket`/`listRuns` | first: stdout equal to default collection, stderr `store: created review-<hex> @ .peritia/evidence/runs/<run-id>/manifest.json`, exit 0; repeat: `store: idempotent ...`, stdout equal, exit 0 | only approved paths added: `.peritia/evidence/runs/<run-id>/{manifest.json,artifacts/packet.json,receipts/receipt-check-lint.json,receipts/receipt-check-unit.json}` plus their directories; every pre-existing file unchanged; manifest layout/version/kind/run id exact; loaded packet deep-equals collected packet and lists 2 receipts; one complete run; repeat tree identical |
| 4. Assessment direct vs stored | `check-review-gate.mjs --packet <stored packet file> ... --json` vs wrapper `peritia review gate --stored-packet <run-id>/packet.json --store-project <project> ... --json` with caller `--trusted-producer` and bound findings/verdict | both exit 0, decision `allow`, stdout/stderr byte-identical, normalized snapshot equal (reasons `[]`) | no trust uplift: without trusted producers both direct and stored exit 0 decision `deny`, byte-identical, reason `untrusted_producer`; gate tree unchanged, no `.peritia/reports`/`cache` |
| 5. Enforced direct vs stored | `check-review-gate.mjs --enforce --packet ... --repo ... --base ... --head ... --spec ... --checks ... --required-check lint --required-check unit --trusted-producer ...` vs wrapper `peritia review gate --enforce --stored-packet ...` | both exit 0, decision `allow`, stdout/stderr byte-identical, normalized snapshot equal; fresh observation recorded | independent fresh re-observation runs both checks from caller descriptors, not the stored packet; gate read-only |
| 6. Read-only queries/context | `scripts/evidence-context.mjs status|list|show|explain|pending|context --project ... --current <current.json> --json`; repeat for `pending`/`context` with wrapper parity | all exit 0, stderr empty, JSON `query_only:true`, authorization text says never approval, no `enforce_eligible:true` or `decision:"allow"`; `pending` AC-1/AC-2 `pass` verified with `assessment_eligible:true`, `enforce_eligible:false`; `context --max-bytes 8000` verified 2, pending 0, `required_unknowns_preserved:true` | repeat stdout deterministic; wrapper/direct parity; `.peritia` snapshot identical before/after all queries |
| 7. Post-green edit invalidation | new commit changing `src/feature.mjs` and `tests/feature.test.mjs` to value 3 (independent `node --test` still exit 0); current facts re-observed with collector helpers | `pending`/`context` over prior run: exit 0, obligations `stale`, verified 0, required unknowns preserved, stale suggestions present; enforced gate over old direct/stored packet with new head: both exit 1, decision `deny`, byte-identical, reason `stale_subject`; old implementation receipt with fresh context: exit 1, `stale-subject`; fresh receipt/context: exit 0, ok true | prior evidence invalidated by subject freshness even though checks remain green; stored run bytes unchanged; no allow or verified observation from stale data |
| 8. Resumed agent | `peritia evidence list --project ... --run <run1> --json` and `evidence context --project ... --run <run1> --max-bytes 8000 --json` without current; then fresh publication `peritia review packet ... --head <head2> --store-publish`; fresh queries, receipts and gate | no-current list exit 0 shows the stored run; no-current context exit 0, verified 0, required unknown `missing-current-subject`; fresh publication exit 0 creates a second run; fresh `pending`/`context` exit 0, obligations pass verified 2; fresh implementation receipt exit 0; fresh assessment/enforce direct vs stored exit 0 allow byte-identical | old run immutable after new publication; only approved run-2 paths added; old implementation receipt stays stale against fresh context; no transcript or prior agent state used |
| 9. Interrupted publication | `publishReviewPacket` with `collectionStatus:"incomplete"` under `interrupted-run-001`; `loadStoredReviewPacket`; `evidence show --run interrupted-run-001 --json` | loader `ok:false`, reason `incomplete-run`; `show` exit 1 with explicit finding, no enforced allow | interrupted/incomplete run is explicit and never verified; zero writes by queries |
| 10. Non-vacuous controls | independent `node --test tests/feature.test.mjs` on green vs drifted feature; `pending` with no caller obligations/bindings; gate outputs with/without trusted producer compared through the normalizer | oracle green exit 0 with `ℹ pass 1`, drifted exit 1 with `ℹ fail 1`; no-binding pending exit 0 with obligations `unresolved` + `missing-approved-manual-binding` and no pass; allow vs deny normalized snapshots differ and equivalence assertion throws | proves the journey can fail on implementation drift and does not normalize away decision/reason drift or invent passes |

## Negative refusal matrix

All negative cases ran model-free against the same public entry points and left
the store bytes and repository/global fixtures unchanged (asserted by snapshots
and temp-fixture cleanup):

| Case | Setup | Observed refusal |
| --- | --- | --- |
| Stale | post-green edit changes subject (working-tree or committed head) | `pending`/`context` exit 0 with obligations `stale` and verified 0; `--enforce` exit 1 `deny` with reason `stale_subject` |
| Forged claim | receipt producer replaced with `forger@9.9.9`, packet/findings/verdict rebound | gate assessment exit 0 decision `deny`, reason `untrusted_producer` |
| Forged stored bytes | stored receipt JSON edited (`pass` → `fail`) | `--stored-packet` exit 2, stderr `check-review-gate: stored packet digest-mismatch: ...`; `evidence show` exit 1 with explicit finding |
| Removed artifact | stored lint receipt deleted; manifest deleted | `--stored-packet` exit 2, stderr `stored packet missing: ...`; `evidence show` exit 1 finding; tampered-tree snapshot unchanged by queries |
| Missing run | request `run-missing/packet.json` / `evidence show --run run-missing` | gate exit 2 `stored packet missing`; query exit 1 with `run_missing`/finding |
| Corrupt artifact | packet/manifest overwritten with invalid JSON | gate exit 2 `stored packet corrupt`; query exit 1 finding; zero query writes |
| Truncated artifact | packet and receipt bytes cut to a prefix | gate exit 2 `stored packet corrupt|digest-mismatch`; query exit 1 finding; zero query writes |
| Unknown evidence | current requires check `typecheck` absent from packet + obligation bound to it; packet receipt result changed to `unknown` | `pending` exit 1 finding `missing_required_check_definition`, AC-3 `missing`, no verified `typecheck`; direct packet assessment exit 0 decision `incomplete` reason `unknown_required_predicate`; enforced direct/stored exit 1 decision `incomplete` reason `missing_check_definition`, byte-identical |
| Unauthorized writes | cleanup/gitignore/migration plans applied with `approved:false` | each returns `ok:false`, `approval-required`, zero writes (tree/gitignore/target unchanged) |
| Unmanaged/unsafe writes | symlinked target dir, symlinked `.peritia`, traversal/absolute/`.git` refs, pre-existing occupied artifact | `unsafe-path`/`invalid-path`/`content-conflict`; outside victim and occupied content unchanged |
| No trust uplift | valid stored packet + valid loaded receipts without caller trust | direct and stored assessment both exit 0 `deny` `untrusted_producer`; `pending` obligations `ineligible`, verified 0, reason `untrusted-producer` |
| Persistence/loading | `loadStoredReviewPacket` on fresh publication; `getRecord` manifest | returns `ok:true` and exact packet/artifacts; read-only, store/repo snapshots unchanged |

## Direct-versus-stored equivalence evidence

For every equivalent pair the test asserts (not just deserializes) identical
exit status, identical stdout bytes, identical stderr bytes, and equal
deterministic normalized snapshots (`decision`, sorted reason codes/details,
sorted disclosure codes/details):

| Scenario | Direct | Stored | Exit | Normalized decision / reasons |
| --- | --- | --- | --- | --- |
| Green assessment (trusted) | `--packet <run1 packet file>` | `--stored-packet <run1>/packet.json --store-project <project>` | 0 / 0 | `allow` / none |
| Green assessment (untrusted) | `--packet <run1 packet file>` | `--stored-packet <run1>/packet.json --store-project <project>` | 0 / 0 | `deny` / `untrusted_producer` |
| Green enforced (fresh observation) | `--enforce --packet <run1 packet file> ...` | `--enforce --stored-packet <run1>/packet.json ...` | 0 / 0 | `allow` / none |
| Post-green stale enforced | `--enforce --packet <run1 packet file> ... --head <head2>` | `--enforce --stored-packet <run1>/packet.json ... --head <head2>` | 1 / 1 | `deny` / `stale_subject` |
| Fresh assessment after resume | `--packet <run2 packet file>` | `--stored-packet <run2>/packet.json --store-project <project>` | 0 / 0 | `allow` / none |
| Fresh enforced after resume | `--enforce --packet <run2 packet file> ...` | `--enforce --stored-packet <run2>/packet.json ...` | 0 / 0 | `allow` / none |
| Unknown required check enforced | `--enforce --packet <run1 packet file> ... --required-check typecheck` | `--enforce --stored-packet <run1>/packet.json ... --required-check typecheck` | 1 / 1 | `incomplete` / `missing_check_definition` |
| Safety fixture untrusted | `--packet <packet file>` | `--stored-packet <run>/packet.json --store-project <project>` | 0 / 0 | `deny` / `untrusted_producer` |

Storage never supplies authority: the stored and direct outcomes match in both
authority states, and a valid stored artifact never becomes an enforced allow
without caller-supplied trust/fresh observation. Storage and receipt validity
also never changes `quality_claim` (`not_claimed`) or `semantic_equivalence`
(`unknown`).

## Cleanup, read-only and no repository/global mutation

- Every temp fixture root (including project, isolated HOME/XDG/TMPDIR, and
  measurement harness temp) is removed in `finally`; tests assert
  `existsSync(tempRoot) === false` after cleanup.
- Isolated HOME/XDG/TMPDIR snapshot is `[]` at the end of each fixture test; no
  `.peritia` is created there.
- The real repository `.peritia` tree is snapshotted before/after each test and
  compared for exact file contents; tests assert no `.peritia/evidence`,
  `.peritia/reports`, or `.peritia/cache` exists in the real repository.
- Read-only query/context calls, gate calls, loader calls and receipt
  validation never mutate the store or project trees; `git` tracked/untracked
  status of the temp project is unchanged except for explicit test commits.
- Worktree `node_modules` is ignored by `.gitignore`, was installed only for
  local gates from the offline cache, and is not part of the diff.

## Measured repeated validation/retrieval overhead (#116 protocol)

Harness: one temporary Node script outside the repository (removed after use;
no new repository script/dependency), run on the final worktree fixture. The
harness followed the existing `#116` model-free protocol where feasible: fresh
Node child per sample with direct argv (no shell), monotonic `performance.now()`
wall-clock around `spawnSync`, isolated `HOME`/`XDG_CONFIG_HOME`/
`XDG_DATA_HOME`/`XDG_CACHE_HOME`/`TMPDIR`, `LC_ALL=C`, `LANG=C`, `TZ=UTC`,
`NO_COLOR=1`, fixture setup excluded from timing (`setup_ms 547.394`), no OS
page-cache flush/drop (cold means cold process/fixture, not emptied cache),
per-sample correctness oracle (exit status and stdout byte signature against
baseline, plus direct-vs-stored assessment parity), all raw samples retained,
linear-interpolation-R7 p50/p95 summaries, `5` samples per scenario, no timing
threshold enforced or proposed. Every sample exited with the expected status
and byte-identical stdout (`stdout_stable:true` for all scenarios).

Host: macOS arm64 (`Darwin 27.2.0`), Apple M4 Max 14 logical CPUs,
`38654705664` bytes memory, Node `v24.22.3`, npm `11.19.1`, Git `2.56.1`.
Samples include Node process startup and synchronous check execution for
enforced arms; this is a repeated CLI/validation/retrieval measurement, not a
storage microbenchmark.

| Scenario (fresh child, 5 samples in order) | Raw samples (ms) | min | mean | p50 | p95 | max | stdout bytes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `review-packet` default (stdout only) | `257.173, 269.349, 275.679, 269.475, 268.210` | 257.173 | 267.977 | 269.349 | 274.438 | 275.679 | 8560 |
| `review-packet --store-publish` (idempotent repeat) | `272.211, 271.251, 270.624, 291.882, 284.782` | 270.624 | 278.150 | 272.211 | 290.462 | 291.882 | 8560 |
| `review-gate --packet` assessment | `72.604, 72.284, 72.606, 72.823, 73.277` | 72.284 | 72.719 | 72.606 | 73.187 | 73.277 | 288 |
| `review-gate --stored-packet --store-project` assessment | `80.260, 86.440, 86.763, 83.646, 81.361` | 80.260 | 83.694 | 83.646 | 86.698 | 86.763 | 288 |
| `review-gate --enforce --packet` (fresh observation) | `341.659, 320.245, 314.552, 324.289, 316.209` | 314.552 | 323.391 | 320.245 | 338.185 | 341.659 | 1112 |
| `review-gate --enforce --stored-packet` (fresh observation) | `331.603, 316.680, 316.018, 331.596, 321.050` | 316.018 | 323.389 | 321.050 | 331.601 | 331.603 | 1112 |
| `evidence pending --json` | `79.077, 81.872, 81.394, 81.309, 82.285` | 79.077 | 81.188 | 81.394 | 82.203 | 82.285 | 13870 |
| `evidence context --json --max-bytes 8000` | `81.811, 83.330, 81.617, 82.867, 87.536` | 81.617 | 83.432 | 82.867 | 86.695 | 87.536 | 7584 |
| `implementation receipt --json` (validation) | `70.666, 69.690, 68.984, 71.075, 69.392` | 68.984 | 69.961 | 69.690 | 70.993 | 71.075 | 2271 |

Observation: stored assessment and enforced stored runs are within measurement
noise of their direct-file counterparts on this single host; stored assessment
adds digest/manifest/lineage validation while enforced arms redominate due to
fresh check execution. Raw samples are few, include Node startup and OS/disk
variance; no directional performance, speedup, throughput, large-store,
concurrency or cross-host claim is made, no threshold is set and these numbers
are not a CI gate. No task-time budget is asserted; the only observed wall
time for the journey suite is the test-run duration above.

## Observed versus unverified limits

**Observed (model-free, reproducible):**

- The 4-test journey suite passes with the exact per-step exits, byte-equal
  direct/stored outputs, normalized snapshots, post-green invalidation,
  resumed-agent bounded context, interrupted/incomplete refusal, stale/forged/
  removed/unknown refusal, missing/corrupt/truncated artifact refusal,
  unauthorized/unmanaged write refusal, no-trust-uplift, non-vacuous drift
  controls, cleanup and no-repository/global-write assertions above.
- Existing evidence-store-io (19/19), review-collector (22/22), review-gate
  (15/15), evidence-context (20/20), implementation-receipt (9/9),
  evidence-adapter (3/3), evidence-adapter-domains (9/9) and full library
  (709/709) suites pass unmodified; all declared gates above are green; the
  single-host raw `#116` samples are recorded with their exact host/platform/
  Node/npm/Git/tool versions and limits.
- No production behavior, schema, storage format, authority, CLI, dependency,
  package/lockfile, CI, policy, historical evidence/ADR or `docs/README.md`
  change was made. Only the three declared files changed.

**Unverified / not claimed:**

- No real external consumer, human trial or live agent was observed; the
  journey is a scripted model-free temp-fixture exercise. Interruption/resume is
  simulated through real public helpers/publication states, not a real process
  kill.
- No `#102` external outcomes, adoption/behavioral-rate claim, or
  production/release certification; no `#119` portable export/import/bundle or
  cross-project transfer was implemented or claimed (those remain deferred to
  their own specs).
- No Linux/Windows, other filesystem, network/NFS/distributed, cross-user,
  sandbox, hostile same-user TOCTOU/symlink-swap, PKI/signature/attestation,
  encryption-at-rest, secure-erase or power-loss/fsync crash proof is claimed.
  Persistence remains same-user mutable and never uplifts trust or authority.
- Timing samples are 5 fresh-child samples on one macOS arm64 host including
  Node startup, with no page-cache drop, no threshold, no large-store or
  concurrent-throughput measurement and no performance superiority claim.
- Residual gaps/stop-refine criteria for later work: export/import and external
  outcome evaluation belong to `#119`/`#102`; if a cross-platform or larger
  timing claim is needed, re-run under a controlled multi-host protocol rather
  than reusing these samples. Stop/refine if any public contract, schema,
  storage/digest format, authority separation or existing test regresses; drift
  is rejected by the journey's negative/drift controls.
