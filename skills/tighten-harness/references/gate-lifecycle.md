# Gate lifecycle and coherent change sets

Load this reference when evaluating, changing, weakening or retiring an existing
gate, or when a change touches more than one harness file. The main skill keeps
the short loop; this page owns the lifecycle, evidence and authority rules.

## Lifecycle states

| State | Meaning | Required evidence to enter | Exit / authority |
| --- | --- | --- | --- |
| `proposed` | Candidate written down; gate behavior is unchanged. | Exact diff, current baseline/headroom, expected churn, expected cost, rollback and lifecycle target. | Explicit human approval to move to `observing`, `advisory` or `enforced`; otherwise retain baseline or reject. |
| `observing` | Candidate runs in shadow and records outcomes without blocking. | Proposal approval; instrumented run/record and its scope; success/stop criteria. | Promote to `advisory` or `enforced` when the recorded window meets criteria; drop back to `proposed`/retain baseline. |
| `advisory` | Signal prints as a visible non-blocking warning; it is not pass evidence. | Positive and negative fixtures, baseline/headroom, false-positive and latency/cost data; the warning text says non-blocking. | Promote to `enforced` after false-positive/churn review; revert to `proposed` without weakening an enforced control. |
| `enforced` | Blocking required gate/control; failures stop the change or merge. | Fixtures pass/fail as intended; comparable baseline; zero or bounded churn; latency/cost accepted; mandatory controls intact; approval of the exact diff. | Strengthen, rebalance or replace only through a new coherent change set; weakens/retires only through the separate approval below. |
| `retired` | Gate removed or replaced; history and removal note remain. | Separate weakening/retirement approval and proof required guarantees stay enforced. | Restore from version history as the rollback path; record why. |

Transitions are explicit and reversible. Never skip from `proposed` to
`enforced` silently: direct enforcement is allowed only when the existing
gate/predicate already has comparable measured baseline, positive/negative
fixtures and zero current churn, and the approval records that evidence. A
state is recorded in the proposal and commit/PR body — never inferred from a
green run. `observing` is not `advisory`: shadow output must not be cited as a
pass; `advisory` is not `enforced`: a warning is not a blocking gate.

## Operations

| Operation | What changes | Minimum evidence |
| --- | --- | --- |
| `observe` | Add shadow instrumentation or replay of a candidate; nothing blocks. | Scope, what is recorded, stop criteria, no gate behavior change. |
| `advisory` | Run a check as non-blocking visible output. | Positive/negative fixtures, sample false-positive and latency/cost data, explicit non-blocking label. |
| `strengthen` | Tighten an existing predicate/threshold or promote warning to error. | Comparable baseline, headroom, current churn, fixtures, expected cost and rollback. |
| `introduce` | Add a new gate step or check. | Positive acceptance fixture and negative rejection fixture, false-positive probe, latency/cost, baseline and churn. |
| `replace` | Swap one predicate/tool for another covering the same guarantee. | Parity evidence on the same fixtures and baseline, migration/rollback, no gap during cutover. |
| `consolidate` | Merge duplicate checks into one authoritative owner. | Map each old check to the surviving enforced check; prove the guarantee still fails on its negative fixture. |
| `retire` | Remove a check or make it non-blocking permanently. | Separate explicit weakening/retirement approval plus proof required guarantees remain enforced. |
| `rebalance` | Move a check between local hook, pre-commit, CI or another gate (for example an expensive local check moved to enforced CI). | Latency/cost and feedback-time measurement, proof no stage loses the guarantee, rollback. |

## One coherent guarantee change set

This explicitly supersedes the earlier literal "one ratchet per pass" wording:
**one coherent, attributable guarantee improvement per approved change set**.
A change set may touch several harness files when they are required to realize
the same guarantee — for example a boundary predicate/config rule, its per-edge
exception list, and the gate/CI wiring that invokes it; or moving one check from
local hook to CI with updated script and policy entries. Unrelated thresholds or
guarantees stay separate: if two changes have different guarantees, rollback
paths or owners, they are two change sets/commits, not one bundle.

The set must have one reason, one exact approved diff, one expected churn
number, one rollback path and one owner. Splitting coupled wiring across
separate changes leaves an intermediate state that misstates the guarantee;
bundling independent thresholds destroys attribution. Both are rejected.

## Evidence rules

- **Comparable baseline and headroom.** Measure before changing anything, on the
  same repository snapshot, paths, config, tool/runtime pin, host and detector;
  record exact commands and outputs. Headroom is the measured distance between
  the current code and the ceiling (or current failure count for a new check). A
  baseline from an older session, a different checkout/tool/host, or before a
  code/config change is stale: remeasure, never reuse it. Mark unknown data as
  unknown; do not substitute zero or a pass.
- **Positive and negative fixtures.** A new or changed check needs a fixture
  that passes compliant input and a crafted fixture that fails the intended
  violation (plus a near-miss for false positives where relevant). A check with
  only a green fixture has not shown it can catch anything.
- **False positives.** Record observed false-positive cases/rate at the tested
  scope, or state the sample is unknown; never claim zero from a single happy
  path. Advisory/observing evidence may be small and must say so.
- **Latency and cost.** Measure local/CI runtime, install/network or tool cost
  and expected per-run cost; compare with the existing gate budget. Behavioural
  or paid/model runs require explicit authorization and are not a default gate.
- **Churn.** State how many files/rules/cells/fixtures would change or fail
  today under the new value/check. Large churn is a project, not a small
  guarantee tightening.
- **Source remediation is separate.** If the change surfaces violations, report
  them as a scoped follow-up list. Do not fix source inside the harness change
  and do not relax the threshold you just set.
- **Rollback and churn record.** Give the exact revert path (diff/commit
  revert, restored config value or hook line), any state/temp cleanup and the
  expected churn again. Reversibility must be practical, not theoretical.
- **Risk override.** An override is an exception, never the default: name the
  exact gate/check, bounded scope (specific commit/branch/path/time window),
  reason, named human authority, compensating control, expiry and follow-up
  remediation. It cannot be broad, implicit, permanent or used to conceal a
  failure; mandatory security/release controls stay enforced. Record the
  override in the change record.
- **Incident and observed-friction discovery.** Prefer candidates grounded in a
  real incident, observed friction, failed/bypassed gate, review finding or
  measured latency/churn; cite the incident or observation. Do not invent a
  gate for speculative risk without evidence.
- **Mandatory controls preserved.** Security, release and other required
  controls are not weakened or retired by this skill. Any weakening or
  retirement requires a separate explicit approval and proof that required
  guarantees remain enforced (map each guarantee to its surviving enforced
  predicate and its negative fixture; keep compensating controls).
- **No automatic policy mutation.** Evaluation results never promote, weaken or
  retire a gate automatically. Propose the exact diff and wait; an unanswered or
  absent approval is not approval, and silence is not consent. In a
  non-interactive or auto-approved run, stop after the proposal and apply
  nothing. Policy, CI and hook edits are human gates owned by the repository,
  not drive-by edits.

## Reject before applying

Reject and return to the proposal when any of these hold:

- **Stale baseline:** measurement is from another snapshot, tool, host or
  session, or predates the code/config change.
- **Unauthorized diff:** the applied/approved diff adds files, thresholds,
  rules or exemptions not named in the approved change set.
- **Unrelated changes:** two independent guarantees or cleanup/refactor work
  bundled into one change set.
- **Bypassed gate:** override without bounded scope/named authority, a skipped
  or ignored required control, or `--no-verify`/manual-only pass treated as a
  gate pass.
- **Concealed failure:** loosening a limit to make a failing gate pass,
  deleting/weakening a test or warning, hiding a red/unknown result, or citing a
  lower-layer pass as a higher-layer proof.

## Output contract

Report the gate/guarantee and lifecycle state plus operation; old and new
value/check with file and line; comparable measurement commands and results;
headroom and churn; positive/negative fixtures and false-positive/latency-cost
evidence (or unknown); risk override or `None`; rollback; gates run and gates
skipped with reason; follow-up violations or `None`; and whether anything was
applied (usually nothing until approval).
