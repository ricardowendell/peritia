---
id: SPEC-0217
title: Explicit semantic authority handover for enforced review
status: paused
priority: high
profile: bug
milestone: V2.31.0
task: TASK-243
capabilities:
  - pipeline
  - evidence
created_at: 2026-12-21
updated_at: 2026-12-21
source_docs:
  - backlog/tasks/task-243 - review-expose-explicit-semantic-authority-to-enforced-gate.md
  - docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
  - docs/decisions/ADR-0003-portable-review-gate.md
  - docs/analysis/evidence/relevance-lineage.md
  - docs/specs/active/SPEC-0173-enforced-review-boundary.md
  - docs/specs/active/SPEC-0174-relevant-evidence-lineage.md
  - docs/specs/active/SPEC-0216-production-readiness-matrix-reconciliation.md
  - docs/cli.md
depends_on:
  - SPEC-0173-enforced-review-boundary
  - SPEC-0174-relevant-evidence-lineage
  - SPEC-0218-enforced-review-criterion-evidence-relevance
blocks: []
files:
  - bin/peritia.mjs
  - scripts/check-review-gate.mjs
  - scripts/lib/review-integration.test.mjs
  - docs/cli.md
  - skills/review-code/references/evidence-packet.md
  - docs/specs/active/SPEC-0217-enforced-review-semantic-authority-handover.md
tests:
  - node --test scripts/lib/review-gate.test.mjs
  - node --test scripts/lib/review-integration.test.mjs
  - node scripts/validate-skills.mjs --root skills
---

# SPEC-0217: Explicit semantic authority handover for enforced review

> **Paused:** Independent design review found that landing the relevance change
> without the CLI handover would strand enforced CLI callers. The two repairs
> are being consolidated into draft SPEC-0218 for one atomic implementation and
> human review. This file remains a draft design record, not a second dispatch.

## Purpose

The enforced review domain accepts explicit caller `semanticJudgments` and
`subjectiveCriteria`, but the CLI constructs authority without either field.
The independent review of SPEC-0216 therefore returned
`unresolved_semantic_judgment` for each of its five criteria, even though its
fresh packet collected all 11 authorized checks successfully. This spec
addresses the missing handover, not the correctness of that review's judgments.

## User Outcome

A caller can explicitly supply semantic review authority to the enforced CLI,
separately from the packet and findings, and receive the existing fail-closed
decision with semantic support identified as judgment rather than proof.

## Scope

- The enforced CLI MUST accept an explicit, separately supplied caller input
  as one JSON file containing subjective-criterion declarations, semantic
  judgments and criterion-to-evidence eligibility mappings, and pass the
  approved fields to the enforced review boundary without deriving authority
  from packet, findings, verdict, stored packet or assessment fixture content.
- The input MUST be accepted only in enforced mode and MUST be bound to the
  reviewed subject and spec digest. Changed bindings MUST require reassessment.
  Duplicate, unknown, malformed or unreadable input MUST fail closed, with
  invocation errors distinguished from computed non-allow decisions.
- The input MUST use the existing domain's authority field meanings and
  validation; it MUST NOT introduce an observation file as an authority source,
  infer subjective criteria, create judgments, or grant an exception.
- When semantic support is referenced, the CLI MUST fail closed for absent,
  malformed, unknown-criterion, mismatched or unresolved semantic authority
  and preserve the existing distinction between semantic-only and deterministic
  support. Criterion-to-evidence eligibility is a separate prerequisite owned by
  SPEC-0218; this handover MUST NOT claim to establish relevance on its own.
- The CLI MUST preserve existing assessment behavior, frozen fixture outputs,
  direct and stored packet behavior when the new input is absent, fresh local
  observation, required-check enforcement and enforced exit semantics. The
  `bin/peritia.mjs` wrapper MUST forward the new input consistently with the
  underlying CLI.
- Documentation MUST describe the explicit input, the caller's responsibility
  for judgments, the judgment-not-proof disclosure, the same-user trust limit
  and the distinction between a gate decision and merge authorization. A
  separately supplied input MUST NOT be described as authentication or proof
  of independent review.
- Tests MUST exercise the real enforced CLI and wrapper with a fresh observed
  subject, including a valid subjective semantic judgment and negative cases
  for missing, malformed, mismatched, unknown and packet-embedded authority.
  Tests MUST show that a semantic rejection or a failing required check still
  prevents `allow`.
- Implementation MUST remain within `files:` and MUST NOT modify production
  domain rules, frozen CLI/review fixtures, schema versions, pdlc state or
  repository policy, nor introduce a dependency, network access or model call.

## Non-Goals

- Approving SPEC-0216, deciding which of its criteria are subjective, fabricating
  judgments, changing a review verdict or waiving an enforced gate.
- Authentication, sandboxing, remote attestation, a new evidence store or a new
  schema version.
- Release, tag, push, policy or active-horizon changes.

## Acceptance Criteria

1. Given a fresh packet with an actually observed passing required check, a
   relevant caller-supplied judgment and a declared subjective criterion, both
   the direct enforced CLI and wrapper produce `allow` and disclose semantic
   support; no judgment is described as deterministic proof.
2. When semantic support is referenced, missing, malformed, mismatched,
   unknown-criterion or unresolved authority cannot produce `allow`; packet,
   findings, verdict and fixture content cannot supply caller authority. A
   semantic-only criterion not declared subjective cannot produce `allow`.
3. A semantic `REJECT`, failing required check, stale subject or non-allow
   exception still prevents `allow`; existing no-input and assessment behavior,
   frozen fixtures, direct/stored packet behavior and exit codes remain intact.
4. CLI help, `docs/cli.md` and the review-code packet reference explain the
   explicit handover and its authority, provenance and limitations. No repository
   state, approval, merge, push or network action is created by the gate.
5. The declared tests and repository policy gates pass, only declared files
   change, and the review independently verifies each criterion and safeguards.

## Open Questions

- [blocking] Specify and independently review the exact JSON field names,
  validation and caller-authority trust boundary before marking this spec ready.
- [blocking] Agree a policy-compliant independent-review bootstrap and resolve
  file overlap and sequencing with SPEC-0218. Neither a gate waiver nor an
  advisory review may be treated as an enforced allow.

## Candidate authority input (not approved)

For independent review and subsequent human approval, the CLI would accept one
explicit `--semantic-authority <file>` in enforced mode:

```json
{
  "subject": {
    "reviewed_subject_digest": "sha256:<digest>",
    "spec_digest": "sha256:<digest>",
    "policy_digest": "sha256:<digest>"
  },
  "subjectiveCriteria": ["AC-2"],
  "semanticJudgments": [
    { "id": "judgment-ac2", "criterion": "AC-2", "statement": "Reviewer judgment and supporting evidence." }
  ],
  "evidenceEligibility": [
    { "criterion": "AC-1", "reference": "check:unit-tests" }
  ]
}
```

This candidate is not an implemented contract. The explicit file would have
exactly these top-level and nested keys; arrays and strings would be
type-checked, nonempty identifiers required, duplicate entries rejected, and
unknown keys and aliases refused. Bindings would be compared with independently
observed subject, spec and policy/check-descriptor digests. The caller and
reviewer must inspect actual descriptors, required checks and effect classes;
matching digests establish equality, not appropriateness. Input/read/shape errors would exit 2;
well-formed authority that fails enforcement would produce a non-allow decision
and exit 1. Existing enforcement results determine exit 0 only on `allow`.
The caller's eligibility assertions would not prove relevance or authenticate
identity. The independent reviewer would evaluate each assertion and judgment.

The precise treatment of duplicate JSON keys and criteria, reference grammar,
normalization, path aliasing, size limits and stale bindings remains subject to
independent review and human approval; no candidate field or example grants
authorization.

## Prompt Notes

- **Entities:** caller authority, semantic support, subjective criterion,
  ReviewPacket, ReviewFindings, ReviewVerdict and ReviewGateDecision as defined
  in the existing glossary and ADR-0009.
- **Approach:** Reproduce the missing CLI handover with a focused red integration
  test, then expose the existing domain fields through an explicit separately
  supplied caller input. Keep observation and authority separate.
- **Blast radius:** the review CLI and wrapper, review skill guidance and
  enforced consumers; regressions can affect SPEC-0173, SPEC-0174 and SPEC-0128.
  The pure domain and archived assessment are not change targets.
- **Safeguards:** Caller-controlled input is not authentication, a sandbox or
  proof of reviewer independence. Never infer authority from untrusted artifacts;
  preserve named denial/incomplete reasons and no-allow behavior. The caller is
  accountable for classifications and judgments; the independent reviewer
  separately assesses the criterion, evidence and supplied authority and may
  reject or withhold.
- **Verification:** Exercise positive and negative CLI cases, wrapper parity,
  frozen assessment fixtures, fresh observation and the repository's lint and
  selftest policy gates. Run skill validation after changing the reference.

## Results

Pending implementation.
