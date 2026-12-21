---
id: SPEC-0223
title: Portable evidence bundle manifest, explicit export and read-only inspection
status: implemented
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
  - docs/decisions/ADR-0015-additive-cli-contract-v2-for-evidence-bundle-verbs.md
  - docs/specs/active/SPEC-0189-evidence-lifecycle-inventory-store-adr-and-root-contract.md
  - docs/specs/active/SPEC-0190-project-local-evidence-store-adapter-and-first-migration.md
  - docs/specs/active/SPEC-0191-evidence-discovery-queries-and-bounded-handover-context.md
  - docs/specs/active/SPEC-0209-evidence-cli-family-commander-migration-and-retirement-criteria.md
  - contracts/evidence/README.md
  - docs/guides/evidence-lifecycle.md
  - docs/analysis/evidence/domain-context-map.md
  - docs/analysis/evidence/discovery-and-handover.md
  - docs/analysis/evidence/lifecycle-inventory.md
  - docs/security/threat-model.md
  - docs/cli.md
  - docs/architecture.md
  - docs/diagrams/README.md
depends_on: []
blocks: []
files:
  - contracts/evidence/bundle.schema.json
  - contracts/evidence/fixtures/bundle-schema-parity.json
  - contracts/evidence/README.md
  - src/capabilities/evidence/bundle.ts
  - src/adapters/evidence/bundle-io.ts
  - scripts/lib/evidence-bundle.mjs
  - scripts/evidence-bundle.mjs
  - scripts/lib/evidence-bundle.test.mjs
  - src/cli/evidence-registry.ts
  - src/cli/commands/evidence.ts
  - src/cli/main.ts
  - bin/peritia.mjs
  - scripts/lib/fixtures/cli-contract-v2.json
  - scripts/lib/cli-contract.test.mjs
  - scripts/lib/cli-evidence.test.mjs
  - scripts/lib/cli-pilot.test.mjs
  - scripts/lib/cli.test.mjs
  - scripts/lib/release-archive.mjs
  - scripts/lib/release-archive.test.mjs
  - scripts/lib/evidence-context.test.mjs
  - scripts/lib/evidence-contract-typed.test.mjs
  - scripts/lib/assurance-domain-typed.test.mjs
  - scripts/lib/typescript-migration-rules.test.mjs
  - docs/cli.md
  - docs/architecture.md
  - docs/diagrams/README.md
  - docs/analysis/evidence/domain-context-map.md
  - docs/analysis/evidence/discovery-and-handover.md
  - docs/analysis/evidence/lifecycle-inventory.md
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
> boundaries under the additive CLI contract decision in ADR-0015. No trust
> uplift, silent rehash, new store/daemon/schema duplicate, import authority,
> merge authority or paid/model draw.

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
consumer to separately groomed follow-up slices (`TASK-250`/`TASK-251`); `#119`
EV3 remains open after this slice.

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
- The initial bundle manifest version MUST be `1.0.0` with schema/runtime
  parity differential fixtures in `contracts/evidence/fixtures/bundle-schema-parity.json`;
  absent, malformed, unknown or newer manifest versions MUST fail closed (no
  silent downgrade or best-effort acceptance), and no legacy bundle format
  exists in this slice (existing `evidence.schema.json` v1.0.0 receipts/
  portable contracts remain readable inside the bundle).
- The manifest and export MUST preserve original provenance, digest domains and
  exact artifact bytes; they MUST NOT silently rehash, normalize away
  provenance, use absolute/path-dependent references as authority or omit
  lineage without recording an explicit omission/unknown.
- Export MUST be explicit caller action with the exact contract
  `peritia evidence export --run <id> --output <path> [--project <dir>] [--json] [--help]`:
  `--run` and `--output` are required; `--project` defaults to the same
  read-only project-root resolution as existing evidence queries (no global
  fallback); `--output` resolves from cwd and MUST refuse any existing path;
  `--json` emits the documented deterministic result shape; export MUST use
  only an explicit allowlist of selected evidence and necessary referenced
  artifacts, MUST refuse overwrite, conflict, missing/corrupt/incomplete data,
  unsupported versions and unsafe path/symlink/traversal conditions, and MUST
  NOT mutate the source store or any path outside the authorized output.
- Export MUST follow ADR-0010 write-safety semantics for its output directory:
  bounded staging in a same-parent temporary path, file fsync and atomic
  no-clobber publication with parent-directory fsync where supported, fail
  closed when durability cannot be established, never claim a partial bundle as
  complete and report `recovery-required`/cleanup diagnostics on failure;
  interrupted/partial export, concurrent/racing output creation and no-overwrite
  refusals MUST be tested.
- Export MUST exclude sensitive raw logs, transcripts, source contents,
  credentials and secrets by default, MUST reuse existing leak/redaction checks
  (with their best-effort limits) rather than copying raw local state, and this
  slice MUST expose no inclusion flag and always exclude those classes; no
  implicit inclusion is permitted. Redaction stays best-effort, never a
  guarantee or DLP claim; the manifest MUST keep explicit omissions/unknowns so
  missing or omitted lineage cannot count as complete and MUST preserve
  original unknown/incomplete status and explicit assessment-vs-enforced
  context.
- The bundle inspector MUST be strictly read-only with the exact contract
  `peritia evidence inspect-bundle <path> [--current <file>] [--json] [--help]`:
  `<path>` is required; optional `--current <file>` supplies explicit current
  facts using the existing evidence-context input shape (no implicit git,
  collector or check observation; absent current facts leave current
  applicability/staleness `unknown`, never assumed current); `--json` emits the
  documented deterministic result shape; the inspector MUST validate path
  containment, duplicate entries, bounded size/count limits, digest/schema/
  version, supported version `1.0.0` and lineage; it MUST NOT extract, execute,
  write, call a model/network or follow untrusted paths/symlinks.
- Inspection MUST distinguish integrity, recorded provenance/applicability and
  authorization status; it MUST report original provenance and explicit
  unknown/omitted/stale/mismatched/unsupported/tampered conditions, MUST keep
  unknown dependency coverage conservative, and MUST NOT grant eligibility,
  approval, enforced-allow or merge authority.
- Both verbs MUST have a documented deterministic text/JSON output contract:
  JSON schema id `peritia/evidence-bundle-result/1`, stable key order,
  sorted findings/entries with explicit codes/messages/bundle-relative paths and
  no untrusted absolute paths; export exit `0` success, `1` refused/finding
  (missing/corrupt/incomplete/unsupported source, existing output/conflict/
  unsafe path, partial/recovery-required), `2` usage/parse error; inspect exit
  `0` valid/no findings (explicit omissions/unknowns are data), `1` findings
  (missing/tampered/corrupt/duplicate/conflict/unsupported version/path/size/
  lineage/current mismatch), `2` usage/read/parse error; text mode uses stable
  ordered sections and counts.
- The evidence CLI family MUST add the two additive verbs through the typed
  Commander registry under ADR-0015 and preserve existing
  `evidence run|audit|status|list|show|explain|pending|context` behavior; the
  CLI contract change MUST use the named versioned `cli-contract-v2` fixture/
  digest replacing the active v1 oracle, keep `cli-contract-v1.json`
  byte-identical as historical provenance, and include migration/negative tests
  proving additive-only differences; existing verbs and `inspect-bundle` keep
  `forward-read-only` while `export` uses the explicit additive
  `forward-explicit-write` classification, with no new runtime dependency and
  no effect policy in Commander parser callbacks.
- The implementation MUST cover a model-free matrix including separate-workspace
  round-trip inspection, valid version handling, tampered/missing bytes,
  unrelated receipt, conflicting IDs/duplicates, unsafe paths/symlinks/
  traversal, unsupported/absent/newer version, oversized/partial/truncated
  bundle, omitted required artifact/lineage, secret canary, unauthorized write/
  no-overwrite, interrupted/racing export/partial-output cleanup, mismatched
  subject/policy, changed unrelated/transitive input, missing-required-receipt,
  tool-version change, preserved assessment-vs-enforced and unknown/incomplete
  labels and conservative unknown coverage; tests MUST prove no silent rehash
  and no trust uplift.
- The implementation MUST update `contracts/evidence/README.md`, `docs/cli.md`,
  `docs/guides/evidence-lifecycle.md`, `docs/security/threat-model.md`,
  `docs/architecture.md` (explicit D3/D4/D5/D8 actual-vs-proposed wording),
  `docs/diagrams/README.md` rows, `docs/analysis/evidence/domain-context-map.md`,
  `docs/analysis/evidence/discovery-and-handover.md`,
  `docs/analysis/evidence/lifecycle-inventory.md` (current `#119` status lines
  only; preserve historical evidence), archive allowlist/rationale and
  `docs/evals/evidence-bundle.md` with exact observed commands/results/costs/
  latency (bundle size, construction cost, inspection latency versus full
  context) and honest limits, and MUST keep all declared docs/spec/evidence/
  catalog/boundary/test gates green.
- This slice relies on implemented SPEC-0189/SPEC-0190/SPEC-0191/SPEC-0209
  behavior; `#121` shared evidence semantics and `#122` remaining CLI-family
  migrations are coordination risks, not blockers, and MUST NOT be expanded
  here.
- The implementation MUST NOT add/change any import/archive/zip format,
  signing/PKI/encryption, hosted/network/storage service, runtime dependency,
  package script, CI workflow, policy/horizon, `.peritia`/`.pdlc` namespace
  migration, real external repository or global state, and MUST NOT rewrite
  historical specs/evals/ADRs/frozen fixtures (other than the explicitly
  versioned additive `cli-contract-v2` fixture and ADR-0015 index entry) or
  claim production/audit-certification/merge authority.

## Non-Goals

- No import/import authority, archive/zip/tar bundle format, signing, PKI,
  encryption, secure erase, sandbox or DLP claim in this slice.
- No deterministic assurance projection/CI publishing exemplar, GitHub Actions
  workflow change, hosted dashboard, external consumer integration or paid/model
  draw in this slice; those remain `TASK-250`/`TASK-251` follow-ups and `#119`
  EV3 stays open until they land.
- No new store/daemon/DB/CAS/index/distributed store/MCP, no silent fallback,
  auto-GC, path-dependent manifest authority or duplicate evidence schema.
- No `.peritia`/`.pdlc` namespace migration, no rewrite of historical evidence,
  no change to existing command defaults or to unrelated CLI families.

## Flow

1. A caller explicitly exports one stored run from an existing project-local
   evidence store to a new directory path; export validates the source and
   output path, selects only allowlisted records/artifacts/receipts and writes a
   versioned manifest plus exact copied bytes deterministically into a staged
   same-parent temporary directory, then publishes with atomic no-clobber
   semantics without overwriting anything.
2. A consumer in a separate workspace runs read-only inspection over the bundle
   directory; inspection validates schema/version, bounded entries, containment,
   duplicate/conflict checks, exact digests/physical sizes, recorded
   provenance/subject/policy/scope and explicit omissions/unknowns, optionally
   comparing explicit `--current <file>` facts without implicit observation.
3. The inspector reports findings with documented exits and deterministic JSON/
   text output; it does not execute, extract, mutate, infer trust or decide
   current eligibility/authorization. The consumer must independently validate
   current state and authority before any reuse.

## Data

Bundle directories contain a versioned manifest (`1.0.0`) plus only selected
evidence records/receipts/artifacts referenced by it. Manifest entries record
original provenance, digest algorithm/domain, artifact digest/size/reference,
scope, omissions and supported versions; paths are bundle-relative and bounded,
duplicate/conflicting entries and unsupported versions fail closed, and missing
or omitted required lineage remains an explicit finding/unknown rather than a
silent pass. No new store or mutable index is created; `.peritia` remains the
existing store namespace.

## Acceptance Criteria

1. A versioned `1.0.0` bundle manifest schema/contract and pure strict-TypeScript
   validation/projection exist with schema/runtime parity fixtures; they reject
   missing required fields, duplicate/conflicting IDs, absent/unknown/newer
   versions, path/normalization hazards and silent rehash/trust-uplift cases.
2. `peritia evidence export --run <id> --output <path>` explicitly exports an
   allowlisted directory bundle from the existing store with staged atomic
   no-clobber publication, preserves exact bytes/digests/provenance/omissions
   and assessment-vs-enforced/unknown/incomplete labels, refuses overwrite/
   unsafe/conflict/incomplete/unsupported inputs, reuses leak/redaction checks
   with best-effort limits and leaves the source store and external paths
   unchanged.
3. `peritia evidence inspect-bundle <path>` is strictly read-only and validates
   containment, duplicates/conflicts, bounded size/count, digest/schema/version
   `1.0.0` and lineage, reports provenance/unknown/omitted/unsupported findings,
   supports explicit `--current <file>` without implicit observation and never
   extracts, executes, writes or grants eligibility/approval.
4. Both verbs have the documented deterministic JSON/text result contract,
   exact flags and exit `0/1/2` mappings; model-free tests cover a
   separate-workspace round-trip plus the complete negative matrix (tampered/
   missing bytes, unrelated receipt, unsafe path/symlink/traversal, conflicting
   IDs, absent/unknown/unsupported version, oversized/partial/truncated,
   omitted required artifact/lineage, secret canary, unauthorized write/
   no-overwrite, interrupted/racing export/partial-output cleanup, mismatched
   subject/policy, changed unrelated/transitive input, missing required receipt,
   tool-version change and conservative unknown coverage) with no silent rehash/
   trust uplift.
5. The typed evidence CLI family adds both verbs under ADR-0015 with exact
   `cli-contract-v2` fixture/digest, byte-identical preserved
   `cli-contract-v1.json`, migration/negative tests, mixed
   `forward-read-only`/`forward-explicit-write` classification and preserved
   existing evidence-command behavior; release archive allowlist and
   architecture/diagram/docs updates pass their gates.
6. `docs/evals/evidence-bundle.md`, contract/CLI/guide/threat-model/analysis
   docs and archive rationale record exact model-free commands/results/costs/
   latency (bundle size, construction cost, inspection latency versus full
   context) and honest limits (same-user mutable local store, no PKI/signature/
   encryption/sandbox, no import authority, no production/audit-certification
   claim); all declared tests and docs/spec/evidence/catalog/boundary gates pass
   with only the declared files changed and no history rewrite.

## Open Questions

None

## Prompt Notes

- Requirements: versioned `1.0.0` directory bundle manifest, explicit
  allowlisted export from the existing store with ADR-0010 write safety, no
  sensitive-inclusion flag in this slice, read-only independent inspection,
  deterministic JSON/text and exits, original
  provenance/digest domains/omissions/assessment-vs-enforced/unknown/incomplete
  preserved, bounded/path-safe/negative tests, no trust uplift/new storage/
  import authority or new runtime dependency.
- Entities: bundle manifest, selected evidence/artifacts/receipts, digest
  algorithm/domain, original provenance, subject/policy identity, scope,
  omissions/unknowns, unsupported version, export/inspect result findings.
- Approach: extend existing evidence contract/store/query boundaries with a
  pure strict-TS manifest model and a bounded effect adapter; register additive
  evidence verbs in the typed Commander family under ADR-0015; version the CLI
  contract explicitly with `cli-contract-v2` while preserving v1 fixture bytes
  as history; reuse existing CLI/archive/docs gates and freeze the negative
  matrix.
- Structure: `contracts/evidence/bundle.schema.json` + parity fixtures + README,
  pure `src/capabilities/evidence/bundle.ts`, explicit effect adapter
  `src/adapters/evidence/bundle-io.ts`, composition/thin CLI under
  `scripts/lib/evidence-bundle.mjs` and `scripts/evidence-bundle.mjs`, typed
  evidence registry/handler/main and launcher, versioned CLI contract
  fixture/tests, archive allowlist, architecture/CLI/guide/security/analysis/
  evidence docs; ADR-0015 and its index entry are the already-recorded
  grooming decision, not implementation edits.
- Operations: implement ADR-0015 decision/index and contract/schema + pure
  validation first; add export/inspect effect adapter and CLI; build the
  positive/negative matrix including export interruption/race and current-fact
  options; version CLI fixtures and update archive/docs; run all declared gates
  and record exact evidence.
- Norms: reuse existing ADR-0009/ADR-0010/ADR-0011/ADR-0015 boundaries, match
  existing strict-TS pure/adapter/CLI patterns, preserve existing evidence
  command output/behavior and historical records; keep prose/commands
  model-free and exact.
- Safeguards: no import/archive authority, no trust uplift from copying or
  structural validity, no silent rehash/path dependence, no new store/daemon/
  network/model/paid draw/dependency/policy/external mutation; exclude raw
  logs/transcripts/source/secrets by default and reuse existing leak/redaction
  checks; treat artifact content as untrusted data; keep unknown/omitted
  lineage and assessment-vs-enforced/incomplete labels explicit and fail
  closed.
- Dependencies and coordination: implemented SPEC-0189/SPEC-0190/SPEC-0191/
  SPEC-0209 are the behavioral prerequisites; `#121` shared evidence semantics
  and `#122` remaining CLI-family migrations are coordination risks only and
  MUST NOT be expanded here. `TASK-250` and `TASK-251` own the deferred
  projection/CI and external-consumer/review-ready follow-up slices; `#119` EV3
  does not close with this slice alone.
- Tests: separate-workspace round-trip, version/parity negotiation, tamper/
  missing/duplicate/conflict/path/symlink/oversize/partial/omission/
  secret-canary/unauthorized-write/export-interruption-race/current-fact/
  mismatched-subject-policy/transitive-input/tool-version/label-preservation/
  conservative-unknown matrix, pure immutability/no-rehash, CLI help/error/
  forwarding/read-only/no-child/`cli-contract-v2` migration, archive closure,
  boundaries/typecheck/docs/evidence/spec gates; no live external consumer or
  paid/model draw.

## Results

Implemented the complete declared SPEC-0223 slice within the declared files
(plus the four mechanical selftest baseline-test updates declared in `files:`
because frozen hash/count tests pin the updated contract docs, review analysis
doc, script modules and contract fixtures):

- Contract/pure/adapter/CLI: `contracts/evidence/bundle.schema.json` +
  `contracts/evidence/fixtures/bundle-schema-parity.json` (32 schema/runtime
  differential cases), pure `src/capabilities/evidence/bundle.ts` (1.0.0
  manifest validation/projection/rendering, sensitive-content pattern guard,
  deterministic `peritia/evidence-bundle-result/1` results), bounded
  `src/adapters/evidence/bundle-io.ts` (allowlisted exact-byte export with
  same-parent staging, per-file fsync, atomic no-clobber output reservation,
  manifest-last ordering, parent-directory fsync/cleanup/recovery diagnostics;
  strictly read-only inspection with explicit `--current` only),
  `scripts/lib/evidence-bundle.mjs`, thin `scripts/evidence-bundle.mjs`.
- Typed Commander evidence family (`src/cli/evidence-registry.ts`,
  `src/cli/commands/evidence.ts`, `src/cli/main.ts`, `bin/peritia.mjs`): adds
  `export` (`forward-explicit-write`) and `inspect-bundle`
  (`forward-read-only`) with exact documented flags/help/exits; existing
  `evidence run|audit|status|list|show|explain|pending|context` behavior
  preserved; active `scripts/lib/fixtures/cli-contract-v2.json` fixture/digest
  with `cli-contract-v1.json` byte-identical historical provenance and
  additive-only migration/negative tests in `cli-contract.test.mjs`,
  `cli-evidence.test.mjs`, `cli-pilot.test.mjs`, `cli.test.mjs`.
- Release archive allowlist/rationale and required-file metadata updated for
  the new bundle modules and schema; fixtures remain excluded. Docs updated:
  `contracts/evidence/README.md`, `docs/cli.md`, `docs/architecture.md`
  (D3/D4/D8 actual-vs-proposed and observed counts), `docs/diagrams/README.md`
  rows, `docs/guides/evidence-lifecycle.md`, `docs/guides/release-archive.md`,
  `docs/security/threat-model.md` (R-09/#117–#119 status), the three
  `docs/analysis/evidence/*` current `#119` status lines and
  `docs/evals/evidence-bundle.md` (observed commands/results/costs/latency and
  honest limits).

Verification (exact observed commands/results on this commit tree, macOS arm64
Node v24.22.3, isolated temp fixtures, model-free / $0 / 0 tokens):

- `node --test scripts/lib/evidence-bundle.test.mjs` -> exit 0, 15 tests, 15
  pass, 0 fail (includes review-hardening regressions for bounded inspection
  reads/early stop, provenance/source-manifest/packet digest cross-checks,
  near-limit manifest-inclusive export accounting, actual unrelated-receipt
  path, current input-shape validation and sensitive-guard drift).
- `node --test scripts/lib/cli-contract.test.mjs` -> exit 0, 10/10 pass.
- `node --test scripts/lib/cli-evidence.test.mjs` -> exit 0, 5/5 pass.
- `node --test scripts/lib/cli-pilot.test.mjs` -> exit 0, 6/6 pass.
- `node --test scripts/lib/cli.test.mjs` -> exit 0, 33/33 pass.
- `node --test scripts/lib/release-archive.test.mjs` -> exit 0, 16/16 pass.
- `node --test scripts/lib/evidence-contract-typed.test.mjs
  scripts/lib/assurance-domain-typed.test.mjs
  scripts/lib/typescript-migration-rules.test.mjs
  scripts/lib/evidence-context.test.mjs` -> exit 0, 47/47 pass (mechanical
  frozen-hash/count/unsupported-verb baseline updates only).
- `npx tsc --noEmit` -> exit 0.
- `npm run --silent boundaries` -> exit 0, 179 modules, 582 dependencies, 0
  violations, 0 cycles.
- `node scripts/check-docs-assurance.mjs` -> exit 0, 7 documents, 2 SVG
  diagrams, 7 Mermaid blocks, 0 errors/warnings.
- `node scripts/check-catalog.mjs` -> exit 0, 20 checks, 4 profiles, 8
  intentional differences, 0 errors/warnings.
- `node scripts/check-evidence.mjs` -> exit 0, 6 documents, 0 errors/warnings.
- `node scripts/validate-skills.mjs --root skills` -> exit 0, 18 SKILL.md, all
  clear.
- `npm run --silent selftest` -> exit 0.
- `node scripts/spec-check.mjs --spec
  docs/specs/active/SPEC-0223-portable-evidence-bundle-manifest-export-inspect.md
  --base HEAD~1` -> exit 0 (`ok <spec path> — contract holds`; only
  `files-declared-untouched` warnings for the base-slice files not touched by
  the incremental review-fix commit).

Limits: same-user mutable local store/copied bundle; no PKI/signature/
encryption/secure-erase/sandbox/DLP guarantee (best-effort redaction/leak
pattern guard); no import/import authority, archive/zip/tar format,
deterministic CI publishing, external consumer, model/network or paid draw;
no production/audit-certification/approval/merge authority; Linux/Windows and
real external consumer outcomes unverified; `#119` EV3 remains open.
