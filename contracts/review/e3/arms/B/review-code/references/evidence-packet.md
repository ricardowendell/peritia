# Evidence packet and fail-closed review gate (M1)

Load this reference only when a review packet is supplied, collected, or the
gate applies. The rest of the skill remains the read-only reviewer; the packet
never grants write authority or merge authorization.

## 1. Obtain or verify a fresh packet

- Use a packet supplied by the caller/pipeline, or collect one read-only:
  `node scripts/review-packet.mjs --repo . --base <rev> --head <rev> --spec <spec> --checks <checks.json> --trusted-producer <name@version> ... --json`.
  The collector runs only declared checks and writes no source files.
- Verify before reviewing:
  - packet `id`, `subject.base`, `subject.head`, `spec.digest`,
    `subject.working_tree_digest`, `subject.reviewed_subject_digest` and
    `packet_digest` match the current review object and spec; a packet for a
    different commit, spec or working tree is stale.
  - collection status is `complete`; `subject_changed_during_check` or any
    incomplete status blocks approval.
  - required evidence receipts are fresh, trusted, bound to the subject/policy
    and with no missing/unknown/error predicate.
- If the packet is stale, mismatched, untrusted, incomplete or missing required
  evidence: return `VERDICT: withheld` or `REJECT` with the reason, emit
  `GATE: incomplete`/`deny`, and never silently refresh the packet or edit code.
- If no packet/runtime can be obtained, continue the legacy procedure but mark
  `GATE: incomplete — advisory review (no fresh packet)`. An advisory verdict
  is not enforced gate evidence.

## 2. Separate findings, verdict and gate decision

Produce distinct records (JSON sidecars/records referenced by digest, not a
second hand-maintained document):

- `ReviewFindings`: `packet_digest`, findings with `severity`
  (`blocking|should-fix|nit`), `criterion_refs` and/or `rule_ref`, `file`,
  `line`, `evidence_refs`, `expected`, `observed`, `action`; plus
  `criteria_coverage` with one disposition (`satisfied|violated|unknown`) per
  acceptance criterion and evidence refs. Every finding names the AC or written
  rule it breaks and one action. Severity/certainty are not invented from
  taste; blocking findings block merge even with green tests.
- `ReviewVerdict`: `packet_digest`, `findings_digest`, semantic
  `APPROVE|REJECT|withheld`, optional rationale. It is the reviewer's decision,
  not authorization to merge.
- `ReviewGateDecision`: run
  `node scripts/check-review-gate.mjs --packet <packet.json> --findings <findings.json> --verdict <verdict.json> --trusted-producer <name@version> ... [--authorized-exception <file>]... [--json]`
  (or `--input <fixture.json>`). Report the decision and reasons:
  - `allow`: all required evidence passes, scope/AC coverage complete, no
    blocking finding, semantic verdict not REJECT/withheld.
  - `deny`: red required predicate, scope violation, blocking finding, invalid/
    stale/untrusted evidence, semantic REJECT, or unauthorized/mismatched/expired
    exception.
  - `incomplete`: missing/unknown/error required evidence, missing/unknown AC
    coverage, withheld verdict, unverified required condition.
  - `requires_approval`: a valid caller-supplied authorized exception or
    required approval; never automatic allow and never minted by the model.

## 3. Output contract

Keep the main skill's Markdown output (`VERDICT:`, `SPEC:`, `RANGE:`,
`GATES:`, `GATE:`, `FINDINGS:`, `## Evidence`, `## Not verified`) as the
human-facing contract. `VERDICT: APPROVE` is allowed only when the semantic
walk finds no blocking finding and the gate decision is `allow`; semantic
REJECT blocks even when evidence is green. Existing refusal conditions, no-spec
handling, risk proportionality and read-only guardrails remain unchanged.
