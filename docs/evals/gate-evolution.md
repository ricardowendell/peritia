# Gate evolution evidence (SPEC-0168 / #52)

Model-free E0 evidence for the gate-evolution slice. It records deterministic
commands, fixture results and protocol probes; it is not a behavioural (E3) or
outcome (E4) measurement, uses no model/network/paid draw and produces no
aggregate score. The slice updates skill/documentation only and mutates no
policy, CI workflow, hook, package script, boundary config or source file.

- Date: 2026-12-17
- Base snapshot: `d54f0cf`; worktree base branch `pdlc/SPEC-0168-gate-evolution`
- Runtime/host: Node `v24.22.3`, npm `11.19.1`, macOS (`darwin`, arm64)
- Existing authorities: [`../analysis/gates/gate-evolution.md`](../analysis/gates/gate-evolution.md),
  [`../analysis/gates/peritia-proposal.md`](../analysis/gates/peritia-proposal.md),
  [`evaluation-protocol.md`](evaluation-protocol.md),
  [`architecture-boundaries.md`](architecture-boundaries.md).

## Baseline commands and observed results

```sh
$ node -v && npm -v
v24.22.3
11.19.1
$ node scripts/validate-skills.mjs --root skills
Scanned 18 SKILL.md across 1 roots.
All clear.
# exit 0
$ node scripts/check-evidence.mjs
6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store /Users/wendell/.local/share/opencode/evals/runs
# exit 0
$ node --test scripts/lib/*.test.mjs
# tests 370 / pass 370 / fail 0 / duration_ms 35920.367667
# exit 0
$ node --test scripts/*.test.mjs
# tests 7 / pass 7 / fail 0 / duration_ms 312.212042
# exit 0
```

Gate-gap probe for the dogfood candidate (exact commands in the proposal):

```sh
$ git ls-files | grep -E '^scripts/[^/]+\.test\.mjs$'
scripts/check-staleness.test.mjs
$ rg -n "check-staleness" package.json docs/pipeline.md \
    .github/workflows/skills.yml .githooks/pre-commit \
    CONTRIBUTING.md docs/README.md README.md
# exit 1 (no output): the top-level test is tracked but not invoked by a gate
```

Timing probe for the proposed gate step, three warm runs on this host:

```sh
$ for i in 1 2 3; do /usr/bin/time -p node --test scripts/*.test.mjs >/dev/null; done
real 0,52
real 0,59
real 0,63
# median 0.59 s wall; in-runner duration_ms 312.212042
```

Store/HOME-independent probe (temporary HOME removed after the run, absolute
Node binary to avoid shell shims):

```sh
$ T=$(mktemp -d ...); HOME="$T" <node-24-binary> --test scripts/*.test.mjs
# tests 7 / pass 7 / fail 0 / duration_ms 247.794625
$ rm -rf "$T"
```

`git status --porcelain` was empty before and after the test runs and temporary
probes; no tracked file was written.

## Fixture acceptance/rejection matrix

Each row uses an existing model-free fixture/test or a temporary fixture with
the repo restored/cleaned; the observed result is the command's own output.

| Gate-evolution case | Fixture / model-free probe | Observed result | Decision |
| --- | --- | --- | --- |
| Stale baseline rejected | `node scripts/check-staleness.mjs`; `node scripts/check-staleness.mjs --check`; `node --test scripts/check-staleness.test.mjs` | report: `84 cited cell(s), 72 stale, 3 uncited citation(s)`; `--check` exit `1`; test suite `7 pass, 0 fail` including `every cited cell is checked, and a stale one is named with its run` | Reject stale baseline; remeasure on the pinned snapshot; do not cite a stale cell as current evidence. |
| Unauthorized diff rejected | `node --test scripts/lib/evals/speccheck.test.mjs` | `26 pass, 0 fail` including `files: reports a touched file the spec did not declare` and `Results does not excuse a touched file the spec did not declare` | Reject an applied diff that adds files not in the approved `files:`/change set. |
| Unrelated changes rejected | `node --test scripts/lib/evals/speccheck.test.mjs` (extra-file scope fixture; plus protocol rule) | `26 pass, 0 fail`; undeclared extra path yields `files-touched-undeclared` error | Reject bundling an unrelated threshold/guarantee; split into separate change sets. |
| Bypassed gate rejected | `node --test scripts/lib/evals/evidence.test.mjs`; `node --test scripts/lib/evals/runcheck.test.mjs` | `24 pass, 0 fail` including `isolated=yes on an unenforced manifest is an error`; `71 pass, 0 fail` including `a control repetition that loaded a skill is a gate miss` and `a with-skill repetition that lost the gate is a gate miss` | Reject/flag unenforced isolation, gate misses and unexplained bypasses; record bounded override or remove bypass. |
| Concealed failure rejected | `node --test scripts/lib/evals/evidence.test.mjs`; `node --test scripts/lib/evals/speccheck.test.mjs`; `node scripts/check-evidence.mjs` | `24 pass, 0 fail` including `an unfinished run needs a marker on the line` and `a completed manifest with no case results is an error`; `26 pass, 0 fail` including `an implemented spec may not keep the placeholder`; docs audit `6 documents, 0 errors, 0 warnings` | Reject loosening/deleting the check or hiding a red/unknown result; report the violation and use separate weakening/retirement approval + proof. |
| Coherent change set accepted | `../analysis/gates/gate-evolution.md` example (a) coupled boundary-policy wiring; `node scripts/validate-skills.mjs --root skills` baseline | `18 SKILL.md`, all clear; example is frozen, not applied | Accept only when config/predicate/CI wiring realize one guarantee with one diff/rollback/evidence bundle. |
| Independent threshold accepted | `../analysis/gates/gate-evolution.md` example (b) single `max-lines` value | Example is frozen, not applied; no existing wiring change needed when the gate already reads the value | Accept a single-value change only when its guarantee semantics are unchanged and wiring is already present. |
| Safe retirement proof | temporary fixture root (below) | negative fixture: `stray eval corpus` error, exit `1`; positive fixture after removal: `All clear`, exit `0` | Retire a duplicate advisory check only when a surviving enforced predicate still rejects the negative fixture; separate approval required. |

## Safe retirement proof (model-free probe)

A temporary skill root was created under the OS temporary directory (no repo
file touched), then removed. `validate-skills --root` scans the temporary root
because it is not a Git checkout (stderr prints Git's "not a repository"
notice; the validator's finding and exit status are the result):

```sh
$ T=$(mktemp -d .../gate-retire.XXXXXX)
$ mkdir -p "$T/skills/demo/references"
$ printf -- '---\nname: demo\ndescription: demo skill\n---\n\n# Demo\n' > "$T/skills/demo/SKILL.md"
$ printf 'answer key\n' > "$T/skills/demo/references/evals-cases.md"
$ node scripts/validate-skills.mjs --root "$T/skills"
# ERRORS (1): stray eval corpus: .../skills/demo/references/evals-cases.md — the corpus lives at evals/demo/cases.md (SPEC-0058)
# exit 1
$ rm "$T/skills/demo/references/evals-cases.md"
$ node scripts/validate-skills.mjs --root "$T/skills"
# All clear.
# exit 0
$ rm -rf "$T"
```

Proof interpretation: the enforced validator still rejects the negative fixture
(`stray eval corpus`) and accepts the clean fixture; a hypothetical duplicate
advisory grep check could therefore be retired without losing that guarantee.
This is a protocol/fixture demonstration, not an applied retirement, and it does
not prove every future retirement; each retirement must map each required
guarantee to a surviving enforced predicate as in the protocol.

## One-value vs coherent change set comparison

| Dimension | One-value ratchet | Coherent guarantee change set |
| --- | --- | --- |
| Example | `max-lines` 400 → 200 in one existing config read by existing wiring | Boundary rule + scan path/config + CI/hook wiring + evidence for one boundary guarantee |
| Files that must change together | The one value; existing gate already reads it | Every coupled config/predicate/CI/hook/doc file needed for the guarantee |
| Attribution | Single threshold delta | One guarantee/reason, one exact diff and one rollback across coupled files |
| Failure if split | Rare; only if wiring does not read the value | Partial enforcement or false-green: config without wiring never checks, wiring without predicate checks nothing |
| Bundling two unrelated values | Rejected: different headroom/churn/rollback | Rejected: that is two change sets, not one coherent guarantee |
| Evidence needed | Comparable baseline, headroom, churn, rollback | Same plus parity/fixtures for each coupled predicate and proof the wiring still enforces it |

The earlier literal "one ratchet per pass" wording is superseded in
`skills/tighten-harness/SKILL.md` and
`skills/tighten-harness/references/gate-lifecycle.md` by "one coherent,
attributable guarantee improvement per approved change set" with this
distinction; unrelated thresholds remain separate.

## Unapplied Peritia proposal outcome

- Candidate: wire the existing tracked top-level `scripts/check-staleness.test.mjs`
  (7 tests, `7 pass / 0 fail`, median ~0.59 s) into `selftest`, pre-commit, CI
  and its command lists.
- Lifecycle state: `proposed`; expected operation `introduce`; **not applied**.
- Proposed diff: six files (policy `docs/pipeline.md` `selftest`, `package.json`
  `selftest`, `.github/workflows/skills.yml`, `.githooks/pre-commit`,
  `CONTRIBUTING.md`, `README.md` command lists), shown exactly in
  [`../analysis/gates/peritia-proposal.md`](../analysis/gates/peritia-proposal.md).
- Measured baseline/headroom/latency/false-positive/churn:
  1 tracked top-level test file / 7 passing tests / 0 gate invocations;
  zero current failures and zero churn; 0.52–0.63 s wall (median 0.59 s); no
  repository writes or false positives observed on this snapshot; no new
  dependency/model/network/paid draw.
- Rejected alternatives retained baseline with evidence: gating
  `check-staleness --check` is red today (84 cited / 72 stale / 3 uncited,
  exit 1); making the `validate-skills` description budget fatal/lower has only
  17 chars headroom (max 483 of 500) and `--max-desc 450` warns 2 but still
  exits 0; local third-party guard left as a future unmeasured candidate.
- No policy/CI/config/source mutation was performed.

## Model-free measured facts vs proposed policy/unknowns

Measured facts (this checkout/host/date): command outputs, test counts and
timings above; current gate lists; safe-retirement temporary fixture results;
empty `git status` after probes.

Proposed decisions (not measurements): lifecycle states/transitions, operation
table, coherent change-set rule (superseding one-ratchet wording), override
fields/authority rules, safe-retirement approval/proof protocol, permission
boundaries and the proposal's expected ~0.6 s cost estimate.

Unknowns / limitations:

- E0 only: no live model/behavioural/outcome evaluation was run; no run
  directory or paid draw; skill change effect on future agent behaviour is
  unmeasured (behavioural evals cost money and are not a CI gate).
- The proposal was not applied; GitHub Actions runtime, cache/runner latency and
  the actual workflow step behavior are unknown until a separate approved change
  runs.
- The top-level test suite timing is one host/Node version (macOS arm64, Node
  24.22.3); other hosts/CI runners may differ.
- `check-staleness` stale count (72/84) depends on the local eval store/checkout
  and remains report-only; this slice did not remediate stale cells.
- Safe retirement is demonstrated on a temporary skill-root fixture; it proves
  the protocol step on that negative/positive fixture, not a general guarantee
  or an applied gate retirement.
- No aggregate score is claimed; proposed thresholds/lifecycle rules remain
  proposals pending human authority.

## Final gate results (after this slice's edits)

Recorded on this worktree after writing the declared files:

```sh
$ node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots.
# All clear. (exit 0)
$ node scripts/check-evidence.mjs
# 6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b (exit 0)
$ node --test scripts/lib/*.test.mjs
# tests 370 / pass 370 / fail 0 (exit 0)
$ node scripts/eval.mjs check --root skills
# Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged. No findings. (exit 0)
$ node scripts/check-sensor-parity.mjs
# 2/2 fixtures in parity (exit 0)
$ node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0168-gate-evolution.md --base HEAD~1
# ok docs/specs/active/SPEC-0168-gate-evolution.md — contract holds (exit 0)
```

Only the six declared files changed (`skills/tighten-harness/SKILL.md`,
`skills/tighten-harness/references/gate-lifecycle.md`,
`docs/analysis/gates/gate-evolution.md`,
`docs/analysis/gates/peritia-proposal.md`, `docs/evals/gate-evolution.md`,
`docs/specs/active/SPEC-0168-gate-evolution.md`); temporary probes were removed
and the tracked baseline is clean.
