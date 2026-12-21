---
spec: SPEC-0223
spec_sha: 5eec0b0227343ee0b909a70b6822cf36d85569fd34b4539024b4ffc4c1170a4c
contract_sha: ac8f1e6b3661ccfa14a35a4c07ffe1afe06b9127d4e6b9d72fc6993903fd1698
---

# Implementation Prompt: SPEC-0223 Portable evidence bundle manifest, explicit export and read-only inspection

## Source Spec

- docs/specs/active/SPEC-0223-portable-evidence-bundle-manifest-export-inspect.md
- backlog/tasks/task-249 - evidence-portable-evidence-bundles-and-assurance-publishing-EV3.md
- https://github.com/ricardowendell/peritia/issues/119
- docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
- docs/decisions/ADR-0010-project-local-evidence-store.md
- docs/decisions/ADR-0011-commander-cli-runtime-dependency.md
- docs/decisions/ADR-0015-additive-cli-contract-v2-for-evidence-bundle-verbs.md
- docs/specs/active/SPEC-0189-evidence-lifecycle-inventory-store-adr-and-root-contract.md
- docs/specs/active/SPEC-0190-project-local-evidence-store-adapter-and-first-migration.md
- docs/specs/active/SPEC-0191-evidence-discovery-queries-and-bounded-handover-context.md
- docs/specs/active/SPEC-0209-evidence-cli-family-commander-migration-and-retirement-criteria.md
- contracts/evidence/README.md
- docs/guides/evidence-lifecycle.md
- docs/security/threat-model.md
- docs/cli.md
- docs/architecture.md

## Requirements

- [required] [OB-1] The bundle contract MUST define a minimal versioned directory bundle manifest (versioned JSON Schema under `contracts/evidence/`) including subject/policy/ producer identity, digest algorithm and domain, original provenance, artifact digest/size/reference, selected scope, explicit omissions and supported version information. (source: SPEC-0223 OB-1).
- [required] [OB-2] it MUST NOT duplicate the existing receipt schema.. (source: SPEC-0223 OB-2).
- [required] [OB-3] The initial bundle manifest version MUST be `1.0.0` with schema/runtime parity differential fixtures in `contracts/evidence/fixtures/bundle-schema-parity.json`; absent, malformed, unknown. (source: SPEC-0223 OB-3).
- [required] [OB-4] newer manifest versions MUST fail closed (no silent downgrade or best-effort acceptance), and no legacy bundle format exists in this slice (existing `evidence.schema.json` v1.0.0 receipts/ portable contracts remain readable inside the bundle).. (source: SPEC-0223 OB-4).
- [required] [OB-5] The manifest and export MUST preserve original provenance, digest domains and exact artifact bytes. (source: SPEC-0223 OB-5).
- [required] [OB-6] they MUST NOT silently rehash, normalize away provenance, use absolute/path-dependent references as authority or omit lineage without recording an explicit omission/unknown.. (source: SPEC-0223 OB-6).
- [required] [OB-7] Export MUST be explicit caller action with the exact contract `peritia evidence export --run <id> --output <path> [--project <dir>] [--json] [--help]`: `--run` and `--output` are required; `--project` defaults to the same read-only project-root resolution as existing evidence queries (no global fallback); `--output` resolves from cwd. (source: SPEC-0223 OB-7).
- [required] [OB-8] MUST refuse any existing path; `--json` emits the documented deterministic result shape. (source: SPEC-0223 OB-8).
- [required] [OB-9] export MUST use only an explicit allowlist of selected evidence and necessary referenced artifacts. (source: SPEC-0223 OB-9).
- [required] [OB-10] MUST refuse overwrite, conflict, missing/corrupt/incomplete data, unsupported versions and unsafe path/symlink/traversal conditions. (source: SPEC-0223 OB-10).
- [required] [OB-11] and MUST NOT mutate the source store or any path outside the authorized output.. (source: SPEC-0223 OB-11).
- [required] [OB-12] Export MUST follow ADR-0010 write-safety semantics for its output directory: bounded staging in a same-parent temporary path, file fsync and atomic no-clobber publication with parent-directory fsync where supported, fail closed when durability cannot be established, never claim a partial bundle as complete and report `recovery-required`/cleanup diagnostics on failure; interrupted/partial export, concurrent/racing output creation. (source: SPEC-0223 OB-12).
- [required] [OB-13] no-overwrite refusals MUST be tested.. (source: SPEC-0223 OB-13).
- [required] [OB-14] Export MUST exclude sensitive raw logs, transcripts, source contents, credentials and secrets by default. (source: SPEC-0223 OB-14).
- [required] [OB-15] MUST reuse existing leak/redaction checks (with their best-effort limits) rather than copying raw local state. (source: SPEC-0223 OB-15).
- [required] [OB-16] and this slice MUST expose no inclusion flag and always exclude those classes; no implicit inclusion is permitted.. (source: SPEC-0223 OB-16).
- [required] [OB-17] Redaction stays best-effort, never a guarantee or DLP claim; the manifest MUST keep explicit omissions/unknowns so missing or omitted lineage cannot count as complete. (source: SPEC-0223 OB-17).
- [required] [OB-18] MUST preserve original unknown/incomplete status and explicit assessment-vs-enforced context.. (source: SPEC-0223 OB-18).
- [required] [OB-19] The bundle inspector MUST be strictly read-only with the exact contract `peritia evidence inspect-bundle <path> [--current <file>] [--json] [--help]`: `<path>` is required; optional `--current <file>` supplies explicit current facts using the existing evidence-context input shape (no implicit git, collector or check observation; absent current facts leave current applicability/staleness `unknown`, never assumed current); `--json` emits the documented deterministic result shape. (source: SPEC-0223 OB-19).
- [required] [OB-20] the inspector MUST validate path containment, duplicate entries, bounded size/count limits, digest/schema/ version, supported version `1.0.0` and lineage. (source: SPEC-0223 OB-20).
- [required] [OB-21] it MUST NOT extract, execute, write, call a model/network or follow untrusted paths/symlinks.. (source: SPEC-0223 OB-21).
- [required] [OB-22] Inspection MUST distinguish integrity, recorded provenance/applicability and authorization status. (source: SPEC-0223 OB-22).
- [required] [OB-23] it MUST report original provenance and explicit unknown/omitted/stale/mismatched/unsupported/tampered conditions. (source: SPEC-0223 OB-23).
- [required] [OB-24] MUST keep unknown dependency coverage conservative. (source: SPEC-0223 OB-24).
- [required] [OB-25] and MUST NOT grant eligibility, approval, enforced-allow or merge authority.. (source: SPEC-0223 OB-25).
- [required] [OB-26] Both verbs MUST have a documented deterministic text/JSON output contract: JSON schema id `peritia/evidence-bundle-result/1`, stable key order, sorted findings/entries with explicit codes/messages/bundle-relative paths and no untrusted absolute paths; export exit `0` success, `1` refused/finding (missing/corrupt/incomplete/unsupported source, existing output/conflict/ unsafe path, partial/recovery-required), `2` usage/parse error; inspect exit `0` valid/no findings (explicit omissions/unknowns are data), `1` findings (missing/tampered/corrupt/duplicate/conflict/unsupported version/path/size/ lineage/current mismatch), `2` usage/read/parse error; text mode uses stable ordered sections and counts.. (source: SPEC-0223 OB-26).
- [required] [OB-27] The evidence CLI family MUST add the two additive verbs through the typed Commander registry under ADR-0015 and preserve existing `evidence run|audit|status|list|show|explain|pending|context` behavior. (source: SPEC-0223 OB-27).
- [required] [OB-28] the CLI contract change MUST use the named versioned `cli-contract-v2` fixture/ digest replacing the active v1 oracle, keep `cli-contract-v1.json` byte-identical as historical provenance, and include migration/negative tests proving additive-only differences; existing verbs and `inspect-bundle` keep `forward-read-only` while `export` uses the explicit additive `forward-explicit-write` classification, with no new runtime dependency and no effect policy in Commander parser callbacks.. (source: SPEC-0223 OB-28).
- [required] [OB-29] The implementation MUST cover a model-free matrix including separate-workspace round-trip inspection, valid version handling, tampered/missing bytes, unrelated receipt, conflicting IDs/duplicates, unsafe paths/symlinks/ traversal, unsupported/absent/newer version, oversized/partial/truncated bundle, omitted required artifact/lineage, secret canary, unauthorized write/ no-overwrite, interrupted/racing export/partial-output cleanup, mismatched subject/policy, changed unrelated/transitive input, missing-required-receipt, tool-version change, preserved assessment-vs-enforced and unknown/incomplete labels and conservative unknown coverage. (source: SPEC-0223 OB-29).
- [required] [OB-30] tests MUST prove no silent rehash and no trust uplift.. (source: SPEC-0223 OB-30).
- [required] [OB-31] The implementation MUST update `contracts/evidence/README.md`, `docs/cli.md`, `docs/guides/evidence-lifecycle.md`, `docs/security/threat-model.md`, `docs/architecture.md` (explicit D3/D4/D5/D8 actual-vs-proposed wording), `docs/diagrams/README.md` rows, `docs/analysis/evidence/domain-context-map.md`, `docs/analysis/evidence/discovery-and-handover.md`, `docs/analysis/evidence/lifecycle-inventory.md` (current `#119` status lines only; preserve historical evidence), archive allowlist/rationale and `docs/evals/evidence-bundle.md` with exact observed commands/results/costs/ latency (bundle size, construction cost, inspection latency versus full context) and honest limits. (source: SPEC-0223 OB-31).
- [required] [OB-32] and MUST keep all declared docs/spec/evidence/ catalog/boundary/test gates green.. (source: SPEC-0223 OB-32).
- [required] [OB-33] This slice relies on implemented SPEC-0189/SPEC-0190/SPEC-0191/SPEC-0209 behavior; `#121` shared evidence semantics and `#122` remaining CLI-family migrations are coordination risks, not blockers, and MUST NOT be expanded here.. (source: SPEC-0223 OB-33).
- [required] [OB-34] The implementation MUST NOT add/change any import/archive/zip format, signing/PKI/encryption, hosted/network/storage service, runtime dependency, package script, CI workflow, policy/horizon, `.peritia`/`.pdlc` namespace migration, real external repository or global state. (source: SPEC-0223 OB-34).
- [required] [OB-35] and MUST NOT rewrite historical specs/evals/ADRs/frozen fixtures (other than the explicitly versioned additive `cli-contract-v2` fixture and ADR-0015 index entry) or claim production/audit-certification/merge authority.. (source: SPEC-0223 OB-35).
- [required] [OB-36] Dependencies and coordination: implemented SPEC-0189/SPEC-0190/SPEC-0191/ SPEC-0209 are the behavioral prerequisites; `#121` shared evidence semantics and `#122` remaining CLI-family migrations are coordination risks only and MUST NOT be expanded here.. (source: SPEC-0223 OB-36).

## Entities

- [suggested] Versioned 1.0.0 directory bundle manifest, selected evidence/artifacts/receipts, digest algorithm/domain, original provenance, subject/policy identity, scope, omissions/unknowns, unsupported version, export/inspect deterministic findings and results. (source: SPEC-0223 Prompt Notes Entities).

## Approach

- [required] Extend the existing evidence contract, store adapter and read-only query boundaries with a pure strict-TypeScript bundle manifest model and a bounded effect adapter; register additive evidence verbs in the typed Commander family under ADR-0015; version the CLI contract explicitly as cli-contract-v2 while preserving cli-contract-v1 fixture bytes as history, reuse existing CLI/archive/docs gates and freeze the negative matrix. (source: SPEC-0223 Prompt Notes Approach).
- [required] This slice relies on implemented SPEC-0189/SPEC-0190/SPEC-0191/SPEC-0209 behavior; #121 shared evidence semantics and #122 remaining CLI-family migrations are coordination risks, not blockers, and MUST NOT be expanded here. (source: SPEC-0223 Prompt Notes Dependencies).

## Structure

- [write] `contracts/evidence/bundle.schema.json` — allowed implementation path.
- [write] `contracts/evidence/fixtures/bundle-schema-parity.json` — allowed implementation path.
- [write] `contracts/evidence/README.md` — allowed implementation path.
- [write] `src/capabilities/evidence/bundle.ts` — allowed implementation path.
- [write] `src/adapters/evidence/bundle-io.ts` — allowed implementation path.
- [write] `scripts/lib/evidence-bundle.mjs` — allowed implementation path.
- [write] `scripts/evidence-bundle.mjs` — allowed implementation path.
- [write] `scripts/lib/evidence-bundle.test.mjs` — allowed implementation path.
- [write] `src/cli/evidence-registry.ts` — allowed implementation path.
- [write] `src/cli/commands/evidence.ts` — allowed implementation path.
- [write] `src/cli/main.ts` — allowed implementation path.
- [write] `bin/peritia.mjs` — allowed implementation path.
- [write] `scripts/lib/fixtures/cli-contract-v2.json` — allowed implementation path.
- [write] `scripts/lib/cli-contract.test.mjs` — allowed implementation path.
- [write] `scripts/lib/cli-evidence.test.mjs` — allowed implementation path.
- [write] `scripts/lib/cli-pilot.test.mjs` — allowed implementation path.
- [write] `scripts/lib/cli.test.mjs` — allowed implementation path.
- [write] `scripts/lib/release-archive.mjs` — allowed implementation path.
- [write] `scripts/lib/release-archive.test.mjs` — allowed implementation path.
- [write] `scripts/lib/evidence-context.test.mjs` — allowed implementation path.
- [write] `scripts/lib/evidence-contract-typed.test.mjs` — allowed implementation path.
- [write] `scripts/lib/assurance-domain-typed.test.mjs` — allowed implementation path.
- [write] `scripts/lib/typescript-migration-rules.test.mjs` — allowed implementation path.
- [write] `docs/cli.md` — allowed implementation path.
- [write] `docs/architecture.md` — allowed implementation path.
- [write] `docs/diagrams/README.md` — allowed implementation path.
- [write] `docs/analysis/evidence/domain-context-map.md` — allowed implementation path.
- [write] `docs/analysis/evidence/discovery-and-handover.md` — allowed implementation path.
- [write] `docs/analysis/evidence/lifecycle-inventory.md` — allowed implementation path.
- [write] `docs/guides/evidence-lifecycle.md` — allowed implementation path.
- [write] `docs/guides/release-archive.md` — allowed implementation path.
- [write] `docs/security/threat-model.md` — allowed implementation path.
- [write] `docs/evals/evidence-bundle.md` — allowed implementation path.
- [write] `docs/specs/active/SPEC-0223-portable-evidence-bundle-manifest-export-inspect.md` — allowed implementation path.
- [read] `docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md` — authority boundary and provenance rules.
- [read] `docs/decisions/ADR-0010-project-local-evidence-store.md` — store/root lifecycle, write-safety and trust constraints.
- [read] `docs/decisions/ADR-0011-commander-cli-runtime-dependency.md` — CLI runtime dependency and contract rules.
- [read] `docs/decisions/ADR-0015-additive-cli-contract-v2-for-evidence-bundle-verbs.md` — additive CLI contract v2 decision.
- [read] `contracts/evidence/evidence.schema.json` — existing receipt schema that must not be duplicated.
- [read] `scripts/lib/evidence-store-io.mjs` — existing store effect adapter to reuse.
- [read] `scripts/lib/evidence-context.mjs` — existing read-only query composition and current-facts semantics to reuse.
- [read] `scripts/evidence-context.mjs` — existing thin evidence query CLI.

## Operations

- [required] Step 1: Write the failing model-free tests and schema/runtime parity fixtures for the bundle manifest, validation, export/inspect negative matrix and deterministic output/exit contracts first; run them and see them fail before implementation. (source: SPEC-0223 Prompt Notes Operations order).
- [required] Step 2: Implement the 1.0.0 bundle manifest contract/schema, parity fixtures and pure strict-TS validation/projection; ensure absent/unknown/newer versions fail closed and no silent rehash/trust uplift is accepted. (source: SPEC-0223 Prompt Notes Operations order).
- [required] Step 3: Implement the bounded export/inspect effect adapter with ADR-0010 staging/fsync/atomic no-clobber/partial-failure behavior, allowlisted exact-byte export, redaction/label preservation, explicit --current semantics and read-only inspection; wire the composition and thin CLI script. (source: SPEC-0223 Prompt Notes Operations order).
- [required] Step 4: Register the two additive verbs in the typed Commander evidence family under ADR-0015, add cli-contract-v2 fixture/digest and migration/negative tests while preserving cli-contract-v1.json bytes and existing evidence behavior; update archive allowlist/rationale. (source: SPEC-0223 Prompt Notes Operations order).
- [required] Step 5: Update contracts/evidence README, docs/cli, guides/evidence-lifecycle, threat-model, architecture/diagram/analysis status lines, release-archive guide and docs/evals/evidence-bundle.md with observed commands/results/costs/latency and honest limits. (source: SPEC-0223 Prompt Notes Operations order).
- [required] Step 6: Run all declared tests/gates, update SPEC-0223 Results and status only after verification, and commit locally with only the declared files changed. (source: SPEC-0223 Prompt Notes Operations order).

## Norms

- [suggested] Reuse ADR-0009/ADR-0010/ADR-0011/ADR-0015 boundaries and existing strict-TS pure/adapter/CLI patterns; preserve existing evidence command output/behavior and historical records; keep prose and commands model-free, exact and deterministic. (source: SPEC-0223 Prompt Notes Norms).

## Safeguards

- [required] Do not add/change import/archive/zip format, signing/PKI/encryption, hosted/network/storage service, runtime dependency, package script, CI workflow, policy/horizon, .peritia/.pdlc namespace migration, real external repository or global state; do not rewrite historical specs/evals/ADRs/frozen fixtures beyond the explicit cli-contract-v2 fixture and ADR-0015 index, and do not claim production/audit-certification/merge authority. (source: SPEC-0223 Prompt Notes Safeguards).
- [required] Do not grant trust/eligibility/approval/enforced-allow/merge authority from copying or structural validity; do not silently rehash or use path-dependent authority, and keep unknown/omitted lineage plus assessment-vs-enforced/unknown/incomplete labels explicit. (source: SPEC-0223 Prompt Notes Safeguards).
- [required] Export must expose no sensitive-inclusion flag and must never include raw logs, transcripts, source contents, credentials or secrets; reuse existing leak/redaction checks with best-effort limits only. (source: SPEC-0223 Prompt Notes Safeguards).

## Verification

- [required] AC-1: A versioned `1.0.0` bundle manifest schema/contract and pure strict-TypeScript validation/projection exist with schema/runtime parity fixtures; they reject missing required fields, duplicate/conflicting IDs, absent/unknown/newer versions, path/normalization hazards and silent rehash/trust-uplift cases. (source: SPEC-0223 AC-1).
- [required] AC-2: `peritia evidence export --run <id> --output <path>` explicitly exports an allowlisted directory bundle from the existing store with staged atomic no-clobber publication, preserves exact bytes/digests/provenance/omissions and assessment-vs-enforced/unknown/incomplete labels, refuses overwrite/ unsafe/conflict/incomplete/unsupported inputs, reuses leak/redaction checks with best-effort limits and leaves the source store and external paths unchanged. (source: SPEC-0223 AC-2).
- [required] AC-3: `peritia evidence inspect-bundle <path>` is strictly read-only and validates containment, duplicates/conflicts, bounded size/count, digest/schema/version `1.0.0` and lineage, reports provenance/unknown/omitted/unsupported findings, supports explicit `--current <file>` without implicit observation and never extracts, executes, writes or grants eligibility/approval. (source: SPEC-0223 AC-3).
- [required] AC-4: Both verbs have the documented deterministic JSON/text result contract, exact flags and exit `0/1/2` mappings; model-free tests cover a separate-workspace round-trip plus the complete negative matrix (tampered/ missing bytes, unrelated receipt, unsafe path/symlink/traversal, conflicting IDs, absent/unknown/unsupported version, oversized/partial/truncated, omitted required artifact/lineage, secret canary, unauthorized write/ no-overwrite, interrupted/racing export/partial-output cleanup, mismatched subject/policy, changed unrelated/transitive input, missing required receipt, tool-version change and conservative unknown coverage) with no silent rehash/ trust uplift. (source: SPEC-0223 AC-4).
- [required] AC-5: The typed evidence CLI family adds both verbs under ADR-0015 with exact `cli-contract-v2` fixture/digest, byte-identical preserved `cli-contract-v1.json`, migration/negative tests, mixed `forward-read-only`/`forward-explicit-write` classification and preserved existing evidence-command behavior; release archive allowlist and architecture/diagram/docs updates pass their gates. (source: SPEC-0223 AC-5).
- [required] AC-6: `docs/evals/evidence-bundle.md`, contract/CLI/guide/threat-model/analysis docs and archive rationale record exact model-free commands/results/costs/ latency (bundle size, construction cost, inspection latency versus full context) and honest limits (same-user mutable local store, no PKI/signature/ encryption/sandbox, no import authority, no production/audit-certification claim); all declared tests and docs/spec/evidence/catalog/boundary gates pass with only the declared files changed and no history rewrite. (source: SPEC-0223 AC-6).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
