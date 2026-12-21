---
id: SPEC-0223
title: Portable evidence bundle manifest, explicit export and read-only inspection
status: ready
priority: high
profile: feature
milestone: V2.32.0
task: TASK-249
capabilities:
  - pipeline
  - evidence
  - evals
created_at: 2026-12-21
updated_at: 2026-12-21
source_docs:
  - backlog/tasks/task-249 - evidence-portable-evidence-bundles-and-assurance-publishing-EV3.md
  - https://github.com/ricardowendell/peritia/issues/119
  - https://github.com/ricardowendell/peritia/issues/117
  - https://github.com/ricardowendell/peritia/issues/118
  - https://github.com/ricardowendell/peritia/issues/121
  - https://github.com/ricardowendell/peritia/issues/122
  - docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
  - docs/decisions/ADR-0010-project-local-evidence-store.md
  - docs/decisions/ADR-0011-commander-cli-runtime-dependency.md
  - contracts/evidence/README.md
  - docs/guides/evidence-lifecycle.md
  - docs/analysis/evidence/lifecycle-inventory.md
  - docs/security/threat-model.md
  - docs/cli.md
depends_on: []
blocks: []
files:
  - contracts/evidence/bundle.schema.json
  - contracts/evidence/README.md
  - src/capabilities/evidence/bundle.ts
  - src/adapters/evidence/bundle-io.ts
  - scripts/lib/evidence-bundle.mjs
  - scripts/evidence-bundle.mjs
  - scripts/lib/evidence-bundle.test.mjs
  - src/cli/evidence-registry.ts
  - src/cli/commands/evidence.ts
  - bin/peritia.mjs
  - scripts/lib/fixtures/cli-contract-v2.json
  - scripts/lib/cli-contract.test.mjs
  - scripts/lib/cli-evidence.test.mjs
  - scripts/lib/cli-pilot.test.mjs
  - scripts/lib/cli.test.mjs
  - scripts/lib/release-archive.mjs
  - scripts/lib/release-archive.test.mjs
  - docs/cli.md
  - docs/architecture.md
  - docs/diagrams/README.md
  - docs/guides/evidence-lifecycle.md
  - docs/guides/release-archive.md
  - docs/security/threat-model.md
  - docs/evals/evidence-bundle.md
  - docs/specs/active/SPEC-0223-portable-evidence-bundle-manifest-export-inspect.md
tests:
  - node --test scripts/lib/evidence-bundle.test.mjs
  - node --test scripts/lib/cli-contract.test.mjs
  - node --test scripts/lib/cli-evidence.test.mjs
  - node --test scripts/lib/cli-pilot.test.mjs
  - node --test scripts/lib/cli.test.mjs
  - node --test scripts/lib/release-archive.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/validate-skills.mjs --root skills
  - npm run --silent selftest
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0223-portable-evidence-bundle-manifest-export-inspect.md --base HEAD~1
---

# SPEC-0223: Portable evidence bundle manifest, explicit export and read-only inspection

> **V2.32.0 #119 EV3 core slice.** Define a versioned directory bundle
> manifest with explicit allowlisted export from the existing project-local
> evidence store and read-only independent inspection. Reuse the existing
> store, read-only queries, portable contracts and ADR-0009/ADR-0010/ADR-0011
> boundaries. No trust uplift, silent rehash, new store/daemon/schema
> duplicate, import authority, merge authority or paid/model draw.

## Purpose

Issue #119 needs Peritia evidence to be inspectable by independent reviewers,
developers and CI without coupling them to the `.peritia/evidence` storage
layout. The existing store and read-only query family are project-local and
non-portable. This first bounded slice freezes a versioned directory bundle
manifest contract, an explicit export that copies only selected evidence and
necessary referenced artifacts, and a read-only inspector that validates
integrity, schema/version, lineage and path safety while preserving original
provenance and explicit omissions. It deliberately leaves import/archive
formats, deterministic assurance projection/CI publishing and an external
consumer to separately groomed follow-up slices.

## User Outcome

A maintainer, reviewer or external tool can run
`peritia evidence export --run <id> --output <path>` against an existing
project-local store and inspect the resulting directory bundle from a separate
workspace with `peritia evidence inspect-bundle <path>`. Inspection reports
original provenance, subject/policy identity, digest domains, artifact
references, scope, omissions, unknowns and unsupported/tampered/missing/unsafe
conditions without executing or extracting untrusted content and without
treating the copy as trusted, current-eligible or approved. Existing evidence
commands and defaults remain compatible, and no new storage or runtime
authority is introduced.

## Scope

- The bundle contract MUST define a minimal versioned directory bundle manifest
  (versioned JSON Schema under `contracts/evidence/`) including subject/policy/
  producer identity, digest algorithm and domain, original provenance, artifact
  digest/size/reference, selected scope, explicit omissions and supported
  version information; it MUST NOT duplicate the existing receipt schema.
- The manifest and export MUST preserve original provenance, digest domains and
  exact artifact bytes; they MUST NOT silently rehash, normalize away
  provenance, use absolute/path-dependent references as authority or omit
  lineage without recording an explicit omission/unknown.
- Export MUST be explicit caller action with
  `peritia evidence export --run <id> --output <path>` (plus explicit project
  selection, JSON output and help): it MUST use only an explicit allowlist of
  selected evidence and necessary referenced artifacts, MUST refuse overwrite,
  conflict, missing/corrupt/incomplete data, unsupported versions and unsafe
  path/symlink/traversal conditions, and MUST NOT mutate the source store or
  any path outside the authorized output.
- Export MUST exclude sensitive raw logs, transcripts, source contents,
  credentials and secrets by default and MUST treat redaction as best-effort,
  never as a guarantee or DLP claim; the manifest MUST keep explicit
  omissions/unknowns so missing or omitted lineage cannot count as complete.
- The bundle inspector MUST be read-only with
  `peritia evidence inspect-bundle <path>` (plus JSON output and help) and MUST
  validate path containment, duplicate entries, bounded size/count limits,
  digest/schema/version, supported/legacy version negotiation and lineage; it
  MUST NOT extract, execute, write, call a model/network or follow untrusted
  paths/symlinks.
- Inspection MUST distinguish integrity, recorded provenance/applicability and
  authorization status; it MUST report original provenance and explicit
  unknown/omitted/stale/mismatched/unsupported/tampered conditions, MUST keep
  unknown dependency coverage conservative, and MUST NOT grant eligibility,
  approval, enforced-allow or merge authority.
- The evidence CLI family MUST add the two additive verbs through the typed
  Commander registry and preserve existing `evidence run|audit|status|list|show|explain|pending|context`
  behavior; the CLI contract change MUST be explicitly versioned with a new
  frozen fixture/digest and migration/negative tests while historical
  `cli-contract-v1` fixture/tests remain preserved or explicitly superseded by
  the approved versioned contract, with no new runtime dependency.
- The implementation MUST cover a model-free matrix including separate-workspace
  round-trip inspection, valid version negotiation, tampered/missing bytes,
  unrelated receipt, conflicting IDs/duplicates, unsafe paths/symlinks/
  traversal, unsupported version, oversized/partial/truncated bundle, omitted
  required artifact/lineage, secret canary, unauthorized write/no-overwrite,
  mismatched subject/policy, changed unrelated/transitive input,
  missing-required-receipt, tool-version change and unknown coverage that
  remains conservative; tests MUST prove no silent rehash and no trust uplift.
- The implementation MUST update `contracts/evidence/README.md`, `docs/cli.md`,
  `docs/guides/evidence-lifecycle.md`, `docs/security/threat-model.md`,
  `docs/architecture.md`/`docs/diagrams/README.md` where the current graph
  changes, archive allowlist/rationale and `docs/evals/evidence-bundle.md` with
  exact observed commands/results/costs/latency and honest limits, and MUST
  keep all declared docs/spec/evidence/catalog/boundary/test gates green.
- The implementation MUST NOT add/change any import/archive/zip format,
  signing/PKI/encryption, hosted/network/storage service, runtime dependency,
  package script, CI workflow, policy/horizon, real external repository or
  global state, and MUST NOT rewrite historical specs/evals/ADRs/frozen
  fixtures (other than an explicitly versioned additive CLI contract fixture)
  or claim production/audit-certification/merge authority.

## Non-Goals

- No import/import authority, archive/zip/tar bundle format, signing, PKI,
  encryption, secure erase, sandbox or DLP claim in this slice.
- No deterministic assurance projection/CI publishing exemplar, GitHub Actions
  workflow change, hosted dashboard, external consumer integration or paid/model
  draw in this slice.
- No new store/daemon/DB/CAS/index/distributed store/MCP, no silent fallback,
  auto-GC, path-dependent manifest authority or duplicate evidence schema.
- No `.peritia`/`.pdlc` namespace migration, no rewrite of historical evidence,
  no change to existing command defaults or to unrelated CLI families.

## Flow

1. A caller explicitly exports one stored run from an existing project-local
   evidence store to a new directory path; export validates the source and
   output path, selects only allowlisted records/artifacts/receipts and writes a
   versioned manifest plus exact copied bytes deterministically without
   overwriting anything.
2. A consumer in a separate workspace runs read-only inspection over the bundle
   directory; inspection validates schema/version, bounded entries, containment,
   duplicate/conflict checks, exact digests/physical sizes, recorded
   provenance/subject/policy/scope and explicit omissions/unknowns.
3. The inspector reports findings with documented exits and JSON/text output;
   it does not execute, extract, mutate, infer trust or decide current
   eligibility/authorization. The consumer must independently validate current
   state and authority before any reuse.

## Data

Bundle directories contain a versioned manifest plus only selected evidence
records/receipts/artifacts referenced by it. Manifest entries record original
provenance, digest algorithm/domain, artifact digest/size/reference, scope,
omissions and supported versions; paths are bundle-relative and bounded,
duplicate/conflicting entries and unsupported versions fail closed, and missing
or omitted required lineage remains an explicit finding/unknown rather than a
silent pass. No new store or mutable index is created; `.peritia` remains the
existing store namespace.

## Acceptance Criteria

1. A versioned bundle manifest schema/contract and pure strict-TypeScript
   validation/projection exist and reject missing required fields, duplicate/
   conflicting IDs, unsupported versions, path/normalization hazards and
   silent rehash/trust-uplift cases.
2. `peritia evidence export --run <id> --output <path>` explicitly exports an
   allowlisted directory bundle from the existing store, preserves exact bytes/
   digests/provenance/omissions, refuses overwrite/unsafe/conflict/incomplete/
   unsupported inputs and leaves the source store and external paths unchanged.
3. `peritia evidence inspect-bundle <path>` is strictly read-only and validates
   containment, duplicates/conflicts, bounded size/count, digest/schema/version
   and lineage, reports provenance/unknown/omitted/unsupported findings and
   never extracts, executes, writes or grants eligibility/approval.
4. Model-free tests cover a separate-workspace round-trip plus the complete
   negative matrix (tampered/missing bytes, unrelated receipt, unsafe path/
   symlink/traversal, conflicting IDs, unsupported version, oversized/partial/
   truncated, omitted required artifact/lineage, secret canary, unauthorized
   write/no-overwrite, mismatched subject/policy, changed unrelated/transitive
   input, missing required receipt, tool-version change and conservative
   unknown coverage) with no silent rehash/trust uplift.
5. The typed evidence CLI family adds both verbs with explicit versioned CLI
   contract fixture/digest and migration/negative tests preserving existing
   evidence commands, help/error/forwarding behavior, no-child/read-only
   guarantees and no new runtime dependency; release archive allowlist and
   architecture/diagram/docs updates pass their gates.
6. `docs/evals/evidence-bundle.md`, contract/CLI/guide/threat-model docs and
   archive rationale record exact model-free commands/results/costs/latency
   (bundle size, construction cost, inspection latency versus full context) and
   honest limits (same-user mutable local store, no PKI/signature/encryption/
   sandbox, no import authority, no production/audit-certification claim); all
   declared tests and docs/spec/evidence/catalog/boundary gates pass with only
   the declared files changed and no history rewrite.

## Open Questions

None

## Prompt Notes

- Requirements: versioned directory bundle manifest, explicit allowlisted
  export from the existing store, read-only independent inspection, original
  provenance/digest domains/omissions preserved, bounded/path-safe/negative
  tests, no trust uplift/new storage/import authority or new runtime dependency.
- Entities: bundle manifest, selected evidence/artifacts/receipts, digest
  algorithm/domain, original provenance, subject/policy identity, scope,
  omissions/unknowns, unsupported version, export/inspect result findings.
- Approach: extend existing evidence contract/store/query boundaries with a
  pure strict-TS manifest model and a bounded effect adapter; register additive
  evidence verbs in the typed Commander family; version the CLI contract
  explicitly; reuse existing CLI/archive/docs gates and freeze the negative
  matrix.
- Structure: `contracts/evidence/bundle.schema.json` + README, pure
  `src/capabilities/evidence/bundle.ts`, explicit effect adapter
  `src/adapters/evidence/bundle-io.ts`, composition/thin CLI under
  `scripts/lib/evidence-bundle.mjs` and `scripts/evidence-bundle.mjs`, typed
  evidence registry/handler and launcher, versioned CLI contract fixture/tests,
  archive allowlist, architecture/CLI/guide/security/evidence docs.
- Operations: implement contract/schema and pure validation first; add
  export/inspect effect adapter and CLI; build the positive/negative round-trip
  matrix; version CLI fixtures and update archive/docs; run all declared gates
  and record exact evidence.
- Norms: reuse existing ADR-0009/ADR-0010/ADR-0011 boundaries, match existing
  strict-TS pure/adapter/CLI patterns, preserve existing evidence command
  output/behavior and historical records; keep prose/commands model-free and
  exact.
- Safeguards: no import/archive authority, no trust uplift from copying or
  structural validity, no silent rehash/path dependence, no new store/daemon/
  network/model/paid draw/dependency/policy/external mutation; exclude raw
  logs/transcripts/source/secrets by default; treat artifact content as
  untrusted data; keep unknown/omitted lineage explicit and fail closed.
- Tests: separate-workspace round-trip, version negotiation, tamper/missing/
  duplicate/conflict/path/symlink/oversize/partial/omission/secret-canary/
  unauthorized-write/mismatched-subject-policy/transitive-input/tool-version/
  conservative-unknown matrix, pure immutability/no-rehash, CLI help/error/
  forwarding/read-only/no-child/contract-v2 migration, archive closure,
  boundaries/typecheck/docs/evidence/spec gates; no live external consumer or
  paid/model draw.
