---
spec: SPEC-0219
spec_sha: 261cf1b7893e52a124dab482fcac567fbac520a222c3f6f7342d50e1c58bd0fd
contract_sha: a1552dc1d4ff7a06b646eede1ebc9357e9fa08e83441d8f7d153a545975d3f92
---

# Implementation Prompt: SPEC-0219 Final preview and readiness evidence refresh

## Source Spec

- docs/specs/active/SPEC-0219-final-preview-and-readiness-evidence-refresh.md
- docs/evals/preview-release-readiness.md
- docs/guides/preview-release.md
- docs/guides/release-archive.md
- docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
- docs/specs/active/SPEC-0218-enforced-review-criterion-evidence-relevance.md

## Requirements

- [required] [OB-1] After the prerequisite fixes and SPEC-0216 review, the implementation MUST identify the measured source subject and rerun affected archive, extracted-consumer, readiness and documentation checks model-free. (source: SPEC-0219 OB-1).
- [required] [OB-2] The implementation MUST update the `CHANGELOG.md` `1.1.0-preview.1` section with the SPEC-0218 review-authority/relevance repair and update `docs/guides/release-archive.md` runtime-library allowlist facts and the preview runbook for that repair; the frozen `v1.0.0` tag (source: SPEC-0219 OB-2).
- [required] [OB-3] version `1.1.0-preview.1` MUST remain unchanged. (source: SPEC-0219 OB-3).
- [required] [OB-4] The implementation MUST use this reproducible binding procedure: first commit every release-affecting change (including `CHANGELOG.md` and any path included by the release archive, plus any guide/docs edits that do not depend on measurement) as the frozen candidate commit C; from clean C run the archive build/verify/extract, consumer smoke, preview readiness test and declared model-free checks; then record the measured docs, readiness reconciliation and spec Results in a separate evidence commit E containing only paths excluded from the release archive. (source: SPEC-0219 OB-4).
- [required] [OB-5] It MUST rebuild/verify after E and confirm identical untagged archive bytes/digest; if any release-affecting file changes after C or the digest differs, stop and repeat from a new C. (source: SPEC-0219 OB-5).
- [required] [OB-6] It MUST name C and E separately (source: SPEC-0219 OB-6).
- [required] [OB-7] MUST NOT claim the later tagged workflow artifact has the same bytes/digest. (source: SPEC-0219 OB-7).
- [required] [OB-8] The implementation MUST reconcile declared current evidence and runbook claims with observed outputs, preserving historical observations as historical and stating exact commands, subject identities and limitations. (source: SPEC-0219 OB-8).
- [required] [OB-9] The implementation MUST NOT silently claim that evidence measured on one tree or commit applies to another. (source: SPEC-0219 OB-9).
- [required] [OB-10] If changes needed to record evidence alter the measured subject, it MUST stop unless an approved reproducible binding procedure resolves the distinction without a self-reference claim. (source: SPEC-0219 OB-10).
- [required] [OB-11] The implementation MUST name the measured code commit and separately identify any later evidence or bookkeeping commit; tagged (source: SPEC-0219 OB-11).
- [required] [OB-12] untagged archive measurements MUST remain distinct. (source: SPEC-0219 OB-12).
- [required] [OB-13] A subsequent release-affecting change MUST trigger a rebuild and reverification against the resulting candidate. (source: SPEC-0219 OB-13).
- [required] [OB-14] The implementation MUST NOT create, move, delete or push tags; create or publish a release; change runtime behavior, dependencies, archive contracts, policy or historical spec results; or claim live CI, admin or external outcomes. (source: SPEC-0219 OB-14).

## Entities

- [suggested] Distinguish measured candidate commit C (all release-affecting files committed and frozen), evidence commit E (docs/spec only, excluded from the release archive), historical observations, and the later human-tagged workflow artifact. (source: SPEC-0219 Prompt Notes Entities).
- [suggested] Use the vocabulary in docs/glossary.md and the human-gated runbook; local green checks are observations, not publication or production-readiness claims. (source: SPEC-0219 Prompt Notes Entities).

## Approach

- [required] Work in the isolated worktree from the dispatched branch. Read SPEC-0219, SPEC-0218 Results, docs/evals/preview-release-readiness.md, docs/guides/preview-release.md, docs/guides/release-archive.md, docs/analysis/evidence/relevance-lineage.md, docs/evals/readiness-reconciliation.md, CHANGELOG.md, the release/readiness/archive tests and current release-archive allowlist before editing. (source: SPEC-0219 Prompt Notes Approach).
- [required] Follow the binding procedure exactly. First update CHANGELOG.md under the existing 1.1.0-preview.1 section with the SPEC-0218 review authority/relevance repair, update docs/guides/release-archive.md runtime library count (now 40 including scripts/lib/authority-json.mjs) and current preview runbook wording if needed; commit all release-affecting changes (CHANGELOG.md is the only release-affecting file in this scope; any other included file must also be committed) as candidate commit C. Keep worktree clean at C. Do not change package version 1.1.0-preview.1, frozen v1.0.0, code, dependencies, workflows or policy. (source: SPEC-0219 Prompt Notes Approach).
- [required] From clean candidate C, run all affected model-free measurements: release-archive build/verify/extract/notes, preview-release-readiness tests, consumer-smoke, selftest, docs/catalog/evidence/skills/eval, typecheck, boundaries, lint:code, security:deps, spec-check, and any timing samples required to refresh evidence. Record exact commands, observed outputs/counts, archive bytes/SHA-256/entry counts/runtime closure, subject/host/Node/npm, limitations and timings. Never carry old 1.1.0-preview.1 measurements (696,198 bytes, f767e522..., 268 entries, 1,447 tests) as current. (source: SPEC-0219 Prompt Notes Approach).
- [required] Update docs/evals/preview-release-readiness.md to the fresh final-candidate observations; update docs/evals/readiness-reconciliation.md and docs/analysis/architecture/quality-attributes-and-readiness.md to reference the refreshed page and current final archive digest while preserving the earlier SPEC-0215/SPEC-0216 observations as historical/superseded where relevant; update docs/guides/preview-release.md for the current candidate and HUMAN gates (no tag/draft/publish); update spec Results/status implemented. Keep relative links valid and do not claim live CI/admin/publication/external outcomes. (source: SPEC-0219 Prompt Notes Approach).
- [required] Commit only the docs/spec evidence edits as evidence commit E with a Conventional Commit message, record both C and E full commit IDs in the evidence page, then from clean E rebuild/verify the untagged archive and confirm byte/SHA identity with the measurement recorded from C. If identical, leave the evidence page accurate (the rebuild check may be reported in Results/final response; do not create another silent release-affecting change). If bytes/digest differ or any release-affecting file changed after C, stop and redo measurement from the new C; do not leave stale evidence. (source: SPEC-0219 Prompt Notes Approach).
- [required] Report exact C and E hashes, files changed, exact gate outcomes/counts/timings, and limits. Do not push, tag, draft or publish; do not update docs/README.md, milestone/roadmap or unrelated files. (source: SPEC-0219 Prompt Notes Approach).

## Structure

- [write] `CHANGELOG.md` — add accurate bullet(s) for the SPEC-0218 review repair under the existing preview section; release-affecting, committed as C.
- [write] `docs/guides/release-archive.md` — update runtime library allowlist facts to 40 modules and mention the review-authority helper where relevant.
- [write] `docs/guides/preview-release.md` — reconcile final candidate/runbook claims with SPEC-0218 and fresh evidence; preserve human gates and rollback.
- [write] `docs/evals/preview-release-readiness.md` — replace stale current candidate evidence with fresh measured C/E evidence and historical context.
- [write] `docs/analysis/architecture/quality-attributes-and-readiness.md` — reconcile final archive/evidence links and numbers.
- [write] `docs/evals/readiness-reconciliation.md` — reconcile final archive/evidence links and numbers, preserving historical observations.
- [write] `docs/specs/active/SPEC-0219-final-preview-and-readiness-evidence-refresh.md` — final Results/status only after verification.
- [read] `docs/specs/active/SPEC-0218-enforced-review-criterion-evidence-relevance.md`
- [read] `docs/specs/active/SPEC-0215-preview-release-1-1-0-preview-1-preparation.md`
- [read] `scripts/lib/release-archive.mjs`
- [read] `scripts/lib/preview-release-readiness.test.mjs`
- [read] `scripts/lib/release-archive.test.mjs`
- [read] `scripts/lib/consumer-smoke.test.mjs`
- [read] `scripts/check-consumer-smoke.mjs`

## Operations

- [required] Step 1: Read the current docs, tests and release archive allowlist; inspect git status/log and confirm main includes merged SPEC-0218 and SPEC-0216. Run npm ci --ignore-scripts --no-audit --no-fund --offline once. (source: SPEC-0219 Prompt Notes Approach).
- [required] Step 2: Edit CHANGELOG.md and release-archive/preview guides needed for the candidate; commit release-affecting CHANGELOG (and any other archive-included file) as candidate commit C. Confirm clean worktree and record full C hash/tree. (source: SPEC-0219 Prompt Notes Approach).
- [required] Step 3: Run the full measurement matrix from clean C: preview-release-readiness test, release-archive test, consumer-smoke test, check-consumer-smoke --json, release-archive build/verify/extract/notes and manifest/tar inspection, selftest, typecheck, lint:code, security:deps, boundaries, docs assurance/catalog/transparency/evidence, validate-skills, eval check, spec-check. Capture exact values, counts, timings and limitations. (source: SPEC-0219 Prompt Notes Approach).
- [required] Step 4: Write refreshed docs/evals/preview-release-readiness.md and reconcile the two readiness pages/guides/spec Results with observed facts; preserve historical measurements as historical, distinguish untagged C archive from later tagged workflow artifact, and leave all human release gates unperformed. (source: SPEC-0219 Prompt Notes Approach).
- [required] Step 5: Commit evidence-only docs/spec changes as commit E (Conventional Commit), verify only declared files changed vs branch base and all links/gates pass; then rebuild/verify untagged archive from clean E and confirm identical bytes/SHA to C measurement. If changed, repeat from Step 2. (source: SPEC-0219 Prompt Notes Approach).
- [required] Step 6: Report exact commit IDs C/E, file scope, exact command outcomes, and all limits/unverified items; leave worktree clean. Do not push/tag/publish. (source: SPEC-0219 Prompt Notes Approach).

## Norms

- [suggested] Docs-only evidence refresh; match existing markdown style, relative link style and Keep a Changelog format. Evidence over opinion; re-measure rather than copying old numbers; preserve historical records. Follow git history and policy gates; never auto-fix unrelated files. (source: SPEC-0219 Prompt Notes Safeguards)

## Safeguards

- [required] Do not edit files outside the declared list, including package.json/package-lock.json, source code, scripts, tests, workflows, dependencies, policy, frozen fixtures, historical spec results, docs/README.md, or milestone/roadmap closure files. Do not change version 1.1.0-preview.1 or move/delete/reuse v1.0.0. (source: SPEC-0219 Scope)
- [required] No tag creation/push, no GitHub Release draft/upload/publication, no release workflow trigger, no network/model/paid draw, no live CI/admin/external claims or production-readiness declaration. (source: SPEC-0219 Prompt Notes Safeguards)
- [required] The only release-affecting file in this scope is CHANGELOG.md; if evidence edit would touch any archive-included path, stop and follow the C/E binding procedure rather than silently mixing it. (source: SPEC-0219 Scope)

## Verification

- [required] Verify AC-1: The evidence states the precise measured subject, commands, actual archive size and digest, manifest and consumer results, and limitations; the recorded binding procedure is reproducible and does not conflate subjects. (source: SPEC-0219 AC-1).
- [required] Verify AC-2: Current readiness and runbook claims are reconciled to measured results; historic evidence remains identifiable as historic and relative links resolve. (source: SPEC-0219 AC-2).
- [required] Verify AC-3: Declared tests and policy gates pass, only declared files change, and an independent review checks the evidence and subject binding. (source: SPEC-0219 AC-3).
- [required] Verify AC-4: No tag, release, external outcome, paid draw or production-readiness certification is created or asserted. (source: SPEC-0219 AC-4).

- [required] Run every declared test plus release-archive/preview-readiness/consumer-smoke tests and policy gates; report exact observed results, counts and timings. Verify final docs links via check-docs-assurance, spec-check via HEAD~1, C/E diff paths, clean worktree, and identical archive bytes/SHA from C and E. (source: SPEC-0219 Prompt Notes Approach)

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, C/E are recorded, and this spec's Results and status are updated. No tag, release or publication has been created.
