# Architecture and documentation assurance — model-free pilot (SPEC-0167 / #42)

Status: executed evidence for the frozen [`assurance protocol`](../analysis/assurance/protocol.md)
in `V2.17.0`, coordinates #102 (journey evidence) and #52 (gate lifecycle). The
slice changes audit skill docs and records evidence only: no engine, scanner,
schema, runtime dependency, policy/CI/config change or paid/model/network draw.
Evaluation layer: **E0** deterministic tool/gate probes plus model-free docs
drift checks; no E3/E4 behavior or outcome claim is made.

## Pinned inputs

| Field | Value |
| --- | --- |
| Base | `d54f0cf7da27d740e9714fd216e8d714c77f1cd1` (`docs(prompts): add stamped prompts for SPEC-0167 and SPEC-0168`) |
| Host / runtime | Darwin arm64; Node `v24.22.3`; npm `11.19.1` |
| Boundary tool | `dependency-cruiser@18.9.1`, `@swc/core@1.16.31` (from `package-lock.json`; `npm ci --ignore-scripts --no-audit --no-fund` succeeded in `0.74 s`) |
| Invariant binding | `.dependency-cruiser.mjs:33–42` `kernel-inward-only` (`severity: error`), `docs/architecture.md:69–92,122–139,187`, accepted `ADR-0008:32–38,39–43,61–67`, command `npm run boundaries` (`package.json:23`) |
| Frozen protocol | [`docs/analysis/assurance/protocol.md`](../analysis/assurance/protocol.md) |
| Baseline worktree | `git status --porcelain` empty before probes and after cleanup; baseline gate `✔ no dependency violations found (110 modules, 327 dependencies cruised)` |

All timing is a single-host `/usr/bin/time -p` wall-clock observation on a warm
`node_modules` install; it is reported per run, not as a benchmark distribution.

## Healthy baseline

```sh
for i in 1 2 3; do /usr/bin/time -p npm run --silent boundaries; echo "EXIT:$?"; done
# ✔ no dependency violations found (110 modules, 327 dependencies cruised)  real 0.54  exit 0
# ✔ no dependency violations found (110 modules, 327 dependencies cruised)  real 0.44  exit 0
# ✔ no dependency violations found (110 modules, 327 dependencies cruised)  real 0.43  exit 0
```

Median wall time `0.44 s` over the three runs; exit 0, zero violations.

## Violating probe (kernel outward dependency)

Temporary probe (untracked, removed immediately after the run):

```ts
// src/kernel/contracts/__tmp_probe_outward.ts
import { canonical } from "../../../scripts/lib/evidence-contract.mjs"

export const __tmpProbe = canonical
```

```sh
/usr/bin/time -p npm run --silent boundaries
#   error kernel-inward-only: src/kernel/contracts/__tmp_probe_outward.ts → scripts/lib/evidence-contract.mjs
# x 1 dependency violations (1 errors, 0 warnings). 111 modules, 328 dependencies cruised.
# real 0.88; exit 1
```

The finding names the exact rule (`kernel-inward-only`), provenance/scope from
the accepted invariant, and the exact edge from `src/kernel/contracts/__tmp_probe_outward.ts`
to `scripts/lib/evidence-contract.mjs`. Detection latency was `0.88 s`; the tool
exited non-zero, so the change cannot be treated as clean.

Corrective action: delete the probe (remove the outward import). Corrective
recheck:

```sh
rm src/kernel/contracts/__tmp_probe_outward.ts
test ! -e src/kernel/contracts/__tmp_probe_outward.ts  # confirmed removed
/usr/bin/time -p npm run --silent boundaries
# ✔ no dependency violations found (110 modules, 327 dependencies cruised)
# real 0.54; exit 0
```

## Irrelevant probes (no finding)

| Probe | Temporary change | Result |
| --- | --- | --- |
| excluded doc only | `docs/__tmp_probe_irrelevant.md` with prose, no code | `✔ no dependency violations found (110 modules, 327 dependencies cruised)`; exit 0; `real 0.45` |
| unrelated allowed module | above doc plus `scripts/lib/__tmp_probe_irrelevant.mjs` (`export const __tmpProbe = (value) => value`, no forbidden import) | `✔ no dependency violations found (111 modules, 327 dependencies cruised)`; exit 0; `real 0.43` |
| cleanup baseline | both temporary files deleted | `✔ no dependency violations found (110 modules, 327 dependencies cruised)`; exit 0; `real 0.42`; `git status --porcelain` clean |

The unrelated edit produced no false-positive boundary finding. Sample size is
one per case; this is an observation, not a false-positive rate.

## Documentation drift cases (stale vs evolution vs future intent)

Four temporary docs were created (all untracked and deleted after the check):
a stale stable claim, an intentional-evolution claim, a future-intent `ready`
spec, and a true dependency claim. Read-only verification ran in `0.17 s`
(exit 0) with:

```sh
node -e "const p=require('./package.json'); const c=p.scripts.boundaries; console.log((c.includes('skills/*/scripts')?'stale-claim-contradicted':'claim-holds'))"
grep -q "src/kernel/contracts/markdown.ts" scripts/lib/evals/speccheck.mjs && echo "evolution-wrapper-confirmed"
grep -q "status: ready" docs/__tmp_probe_future_spec.md && ! rg -q "generic scanner|rules engine" src scripts package.json && echo "future-filtered"
test "$(node -p "Object.keys(require('./package.json').dependencies ?? {}).length")" = "0" && echo "true-claim-confirmed"
# stale-claim-contradicted
# evolution-wrapper-confirmed
# future-filtered
# true-claim-confirmed
```

| Case | Temporary claim and evidence on both sides | DriftReport classification |
| --- | --- | --- |
| **stale claim** | temp doc lines 3–4 claim `npm run boundaries` scans only `src`, `scripts` and `bin`; `package.json:23` includes `skills/*/scripts` | **stale claim / defect** (config is contract); proposed scoped edit: update the sentence to include `skills/*/scripts`; no file modified |
| **intentional evolution** | temp doc lines 3–4 claim the neutral parser is owned by the eval lab `scripts/lib/evals/speccheck.mjs`; `scripts/lib/evals/speccheck.mjs:26,31` import/re-export from `src/kernel/contracts/markdown.ts`, whose implementation is at `src/kernel/contracts/markdown.ts:1,23`; `ADR-0008:68–71` records the migration behind a re-export wrapper | **intentional evolution**, not a defect; proposed edit: point ownership to the kernel parser and call `speccheck.mjs` a compatibility wrapper |
| **false-positive future intent** | temp `docs/__tmp_probe_future_spec.md:2–4` has `status: ready` and lines 8–9 say the generic scanner is "planned and not implemented yet"; no match in `src`, `scripts` or `package.json` | filtered out as **future intent** before classification; **no finding** (false positive avoided) |
| **healthy docs claim** | temp doc line 3 says zero runtime dependencies; `package.json:24–31` has only `devDependencies` and the dependency count prints `0` | verified true; **no finding** |

All four temporary docs were deleted; `git status --porcelain` was empty after
cleanup. No existing doc, code, corpus or historical evidence was edited.

## Error/unknown degradation probe

```sh
./node_modules/.bin/depcruise --config /tmp/__tmp_missing_boundary_config.mjs src
# ERROR: Can't open config file '/tmp/__tmp_missing_boundary_config.mjs' for reading. Does it exist?
# exit 1
```

An erroring/missing-config check is recorded as `unknown`/`unmeasured`, never
clean; no files were created. Missing-tool and stale-baseline conditions were
not triggered in this run (tool installed; baseline matches `d54f0cf`); their
handling is frozen in the protocol and remains unexercised here.

## Comparison with review-only baseline

The review-only baseline is the same repository without the edit-time/affected-diff
probe: findings would appear only at review/verify, when a reviewer inspects the
diff and may run the same gate or cite code. No live reviewer/model session was
run (model-free slice; no paid draw), so review-only values that require such a
session are `unknown`, not estimated.

| Dimension | This pilot (edit-time, deterministic) | Review-only baseline |
| --- | --- | --- |
| Detection timing/latency | healthy median `0.44 s`; violating probe `0.88 s`; corrective recheck `0.54 s`; irrelevant gate `0.43–0.45 s`; docs verification `0.17 s` | available only at review after the edit; latency `unknown` (no reviewer session measured) |
| False positives | 0 findings on healthy baseline, excluded-doc probe, unrelated allowed module, future-intent spec and true claim; 2 expected docs distinctions correctly classified (stale vs evolution); `n=1` per case | `unknown`; not measured and no rate claimed |
| Evidence completeness | exact command, exit, rule name, forbidden edge, module/dependency counts, and doc/code `file:line` for docs claims | reviewer-dependent; whether the same rule/edge and citations are produced is `unknown` here |
| Rework | violating probe corrected by delete + corrective recheck before commit; no review round needed in the probe | correction would follow a review finding (edit → review → correction); actual rework `unknown` |
| Cost | local wall time shown above; zero network/model/paid draw; no added dependency or scanner | reviewer/model cost `unknown`; no paid draw was run |

There is no aggregate score. No policy, gate, CI or hook change is proposed or
performed; any promotion remains a human decision (#52 owns gate evolution).

## Gates and cleanup

- `node scripts/validate-skills.mjs --root skills` — 18 SKILL.md, all clear.
- `node scripts/check-evidence.mjs` — 6 documents, 0 errors, 0 warnings.
- `node --test scripts/lib/*.test.mjs` — 370 tests, 370 pass, 0 fail.
- `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0167-architecture-assurance.md --base HEAD~1`
  — contract holds; the commit diff is exactly the six declared files.
- Final baseline: `npm run boundaries` → `✔ no dependency violations found (110
  modules, 327 dependencies cruised)`, exit 0; all temporary probes removed and
  `git status --porcelain` shows only the six declared files before commit.

## Limitations and what remains unmeasured

- Timings are one warm host, one run per probe plus three baseline runs; no
  distribution, variance or cross-platform claim is made.
- The docs cases use synthetic temporary files checked by direct read-only
  commands, not a live model audit; classification is human/model-free reasoning
  over the recorded `file:line` evidence.
- Review-only baseline latency, false positives, rework and cost were not
  measured because no live reviewer/model session or paid draw is allowed by
  this slice. The comparison states what would be available at review without
  inventing a number.
- Missing-tool and stale-baseline error paths were not triggered; the
  missing-config error path was exercised and mapped to `unknown`.
- The boundary gate checks the import graph and kernel rules, not runtime data
  flow or value purity; this pilot exercises the existing accepted invariant,
  not a new analyzer.
