# Gate evolution protocol and examples (SPEC-0168 / #52)

Status: frozen decision model for this slice. It extends `tighten-harness` and
`docs/evals/evaluation-protocol.md`; it does not add a validator, engine, schema,
runtime dependency, paid draw or automatic promotion. No policy/CI/config file
is changed by this document (or by this slice). Any edit to `docs/pipeline.md`,
`.github/**`, hooks, package scripts or `.dependency-cruiser.mjs` is a separate
human gate.

Authorities reused here: [`docs/pipeline.md`](../../pipeline.md) (policy and
gates), [`docs/evals/evaluation-protocol.md`](../../evals/evaluation-protocol.md)
(layers, evidence classes, promotion/stop/retention),
[`docs/evals/architecture-boundaries.md`](../../evals/architecture-boundaries.md)
(boundary gate baseline and probes) and
[`docs/product/value-and-evidence.md`](../../product/value-and-evidence.md)
(value/evidence dimensions). This page records how an existing gate is observed,
strengthened, moved, replaced, consolidated or retired; it does not rewrite
their evidence.

## Decision model

### Lifecycle states

| State | Behavior | Entry evidence | Authority / exit |
| --- | --- | --- | --- |
| `proposed` | Written candidate; gate behavior unchanged. | Exact diff, comparable baseline/headroom, expected churn, cost, rollback, target state. | Owning human approves or rejects; no automatic transition. |
| `observing` | Shadow run records outcomes; never blocks or counts as a pass. | Approved proposal, recorded scope/window, stop/promote criteria. | Promote to `advisory`/`enforced` on recorded criteria; else return to `proposed` or retain baseline. |
| `advisory` | Visible non-blocking warning only. | Positive/negative fixtures, false-positive/latency/cost sample, explicit non-blocking label. | Promote to `enforced` after churn/false-positive review; otherwise revert. |
| `enforced` | Blocking required control. | Fixtures, comparable baseline, bounded/zero churn, latency/cost accepted, mandatory controls intact, exact diff approved. | Change only through a new coherent change set; weaken/retire only with separate approval + proof. |
| `retired` | Removed/replaced; history and removal note retained. | Separate weakening/retirement approval and proof required guarantees remain enforced. | Restore from git as rollback; record reason. |

Transitions are honest and reversible: `proposed` → `observing`/`advisory` →
`enforced` → `retired`. Direct `proposed` → `enforced` is allowed only when the
existing predicate already has a comparable baseline, positive/negative fixtures
and zero current churn, and the approval names that evidence. A green run or an
absent objection does not change a state; silence is not consent.

### Operations

| Operation | Change | Minimum evidence / approval |
| --- | --- | --- |
| `observe` | Add shadow measurement, no blocking. | Scope, recorded signal, stop criteria. |
| `advisory` | Run as non-blocking visible warning. | Fixtures, false-positive/latency/cost sample, explicit advisory wording. |
| `strengthen` | Tighten predicate/threshold or warn → error. | Comparable baseline/headroom, churn, fixtures, cost, rollback. |
| `introduce` | Add a new gate step/check. | Positive + negative fixtures, false-positive probe, latency/cost, baseline, churn. |
| `replace` | Swap predicate/tool for the same guarantee. | Parity on same fixtures/baseline, cutover has no gap, rollback. |
| `consolidate` | Merge duplicate checks into one owner. | Guarantee map, surviving enforced check still rejects the negative fixture. |
| `retire` | Remove or permanently unblock a check. | Separate explicit approval + proof required guarantees remain enforced. |
| `rebalance` | Move a check between local/hook/CI (for example expensive local check moved to enforced CI). | Latency/cost/feedback measurement, proof no stage loses guarantee, rollback. |

### Coherent guarantee change set

The skill's earlier literal "one ratchet per pass" rule is superseded by **one
coherent, attributable guarantee improvement per approved change set**. A
change set may include every coupled file needed to realize that one guarantee
(config/predicate, exception list, CI/hook/package/policy wiring and the
evidence page), provided the reason, exact diff, churn, rollback and owner are
singular. Independent thresholds are separate change sets/commits: two unrelated
values in one diff make churn unattributable and rollback ambiguous.

### Evidence and authority rules

- **Comparable baseline/headroom:** same snapshot, paths, config, tool/runtime
  pin, host and detector; exact commands and results recorded. A baseline from
  an older session or before a code/config/tool change is stale and rejected;
  remeasure instead of guessing. Unknown telemetry stays `unknown`.
- **Fixtures:** every new/changed check has a positive fixture that passes and a
  crafted negative fixture that fails the intended violation (plus a near-miss
  where false positives are plausible).
- **False-positive/latency/cost:** record observed false positives or state the
  sample is unknown; measure local and CI latency/cost; no paid/model action
  without explicit authorization.
- **Churn and rollback:** record how many files/rules/cells fail today under the
  new value/check and the exact revert path/cleanup. Source remediation is a
  separate scoped task; never fix source in the harness change.
- **Risk override:** exception, not default. Name gate/check, bounded scope
  (commit/branch/path/time), reason, human authority, compensating control,
  expiry and follow-up. It is recorded, never blanket, permanent or implicit,
  and never bypasses mandatory security/release controls.
- **Mandatory controls preserved:** weakening or retiring any required control
  needs separate explicit approval and proof required guarantees remain enforced
  (each guarantee mapped to a surviving enforced predicate and its negative
  fixture). This skill never performs that change automatically.
- **Incident/observed-friction discovery:** candidates come from real incidents,
  observed friction, failed/bypassed gates, review findings or measured
  latency/churn with a cited reference, not speculation.
- **No automatic policy mutation:** evaluation results never promote, weaken or
  retire a gate. The proposal waits for explicit approval; an unanswered or
  absent approval is not approval, and silence is not consent.

## Example (a): coupled boundary-policy change set

This is an illustrative frozen case, **not applied** here. Suppose Peritia wants
the architecture boundary gate to also cover a new top-level `adapters/`
dependency source and enforce `no-circular` and `kernel-inward-only` over it.
The guarantee ("repository runtime imports respect the declared boundaries,
including adapters") cannot be delivered by one value:

- `.dependency-cruiser.mjs` changes predicate/config scope (`from` rules and the
  scan roots);
- `package.json` `boundaries` script adds `adapters` to the cruised paths, and
  the hook/CI invoke that same script (if they did not, their wiring changes in
  the same set);
- `docs/evals/architecture-boundaries.md` records the new scan scope and a
  negative fixture (an adapter importing a forbidden module) plus a positive
  fixture (a compliant adapter), with baseline counts and rollback.

Changing only the config leaves `adapters/` unscanned: a false sense of
enforcement. Changing only the wiring scans no predicate for it: the gate
reports green without the guarantee. Changing all three together is one
coherent guarantee improvement, one reason, one revert (restore all three
files). An unrelated threshold change (for example a file-length ceiling) does
not belong in that set. Acceptance requires measured baseline/headroom (module
and dependency counts), positive/negative fixtures, latency before/after,
expected churn (new baseline violations vs explicit removal-noted exceptions)
and mandatory boundary rules still enforced. Rejection applies if the baseline
was measured before the new source existed, if wiring adds paths not in the
approved diff, or if an exception is widened without its own removal note.

## Example (b): independent threshold change set

This is also illustrative, **not applied**. Suppose a linter already enforces a
file-length `max-lines` ceiling in one config file, and that gate is already
wired into hooks and CI. The measured headroom is 175 lines against a ceiling of
400, and the proposed value is 200: churn is 0 files today, the wiring does not
change, and rollback is changing one value back. That is a complete,
independent threshold change set — one value is sufficient because the
predicate, wiring and guarantee semantics are unchanged (`max-lines` is already
read by the existing gate). Bundling a second unrelated threshold (for example
complexity 15 → 10) is rejected as unrelated changes, even if both are "small":
they have separate headroom, churn and rollback. If lowering the threshold
surfaces violations, report them as a follow-up list rather than fixing source
in the same pass.

## Acceptance and rejection cases

| Case | Decision | Reason / required correction |
| --- | --- | --- |
| Coherent change set with exact diff, comparable baseline, fixtures, churn, cost, rollback, lifecycle state and intact mandatory controls | **Accept** (proposal → approved transition) | One attributable guarantee; evidence and reversibility are explicit. |
| Stale baseline (older session, different snapshot/tool/host, or pre-change measurement) | **Reject** | Header can look right while evidence does not describe the current tree; remeasure on the pinned snapshot. |
| Unauthorized diff (extra file/rule/threshold/exemption not in the approved change set) | **Reject** | Approval is for the exact diff, not a summary; re-propose or move extra work to a separate set. |
| Unrelated changes (two independent guarantees, drive-by cleanup/refactor) | **Reject** | Churn, rollback and ownership become ambiguous; split into separate change sets. |
| Bypassed gate (override without bounded scope/authority/expiry, skipped/ignored required control, `--no-verify` or manual pass cited as gate pass) | **Reject / finding** | A required guarantee was not enforced; record override scope/compensating control/follow-up or remove the bypass. |
| Concealed failure (loosening a limit to pass, deleting/weakening a test or warning, hiding red/unknown, lower-layer pass cited as higher-layer proof) | **Reject / finding** | Failure is the signal working; report the violation, restore the control, and use the separate weakening/retirement approval + proof path. |

## Safe retirement and override rules

Safe retirement is a separate, evidence-backed change after an `enforced` gate
is shown low-value or duplicated:

1. Record the incident/friction and the measured reason (false-positive rate,
   latency/cost/churn, duplicate coverage) and name the exact guarantee(s) the
   gate currently enforces.
2. Map each required guarantee to a surviving enforced predicate (or a named
   compensating control) and show positive and negative fixtures that still
   pass/fail under the surviving control. If no surviving owner exists, the
   guarantee is not retired.
3. Obtain separate explicit approval from the owning human for weakening or
   retirement; never infer it from a green gate or absence of complaints.
4. Transition to `retired` with a removal note/history entry; rollback is
   restoring the previous rule/hook/config from git and re-running the fixtures.
5. Monitor the surviving control; if its evidence is stale, re-evaluate rather
   than silently accepting.

**Model-free demonstration:** the slice's evidence page runs a temporary
fixture root with a stray `references/evals-*` file and shows
`validate-skills --root <temp>` fails with `stray eval corpus` (exit 1) and then
passes clean when the stray file is removed (exit 0). A duplicate advisory grep
check can therefore be retired while the surviving enforced validator still
rejects the negative fixture; the temp root is deleted and no repo file changes.

**Risk override** is the inverse of retirement: an exception for a bounded
case. Required fields: exact gate/check, scope (commit/branch/path/time window),
reason/incident reference, named human authority, compensating control (for
example a local run recorded in the change), expiry and follow-up remediation.
The default remains enforced; the override never authorizes weakening a
mandatory security/release control or hiding a failure, and it is void once its
scope/expiry passes.

## Boundary between proposal and application

This document and the skill define the decision model and examples only. They
change no gate, policy, CI workflow, hook, package script or boundary config.
The one real Peritia proposal is in
[`peritia-proposal.md`](peritia-proposal.md) and is explicitly **not applied**;
its measurements are model-free and local. Promotion or application is a human
gate in a separate, scoped change.
