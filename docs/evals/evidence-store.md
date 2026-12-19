# Project-local evidence store adapter, immutable publication and first migration — model-free verification

Model-free evidence for `SPEC-0190` (`V2.27.0`, issue `#117` EV1-B, `TASK-216`).
This slice implements the ADR-0010 pure/effect project-local evidence store
adapter, immutable no-clobber publication, bounded reads/list/resolve,
explicit-approval cleanup/migration/gitignore planners, managed-state subject
exclusion and the first opt-in `ReviewPacket` producer -> `ReviewGate` consumer
migration. No model, network, paid draw, run directory, new dependency,
lockfile, package script, CI workflow, CLI verb, schema/authority change,
database, daemon, CAS/index or automatic GC/delete/rewrite was introduced or
run. Host observed: macOS arm64 (`Darwin 27.2.0`), Node `v24.22.3`, local Git
`2.56.1`; Linux/Windows were not measured.

## Exact commands and results

Run from the worktree root (all commands model-free):

```sh
node --test scripts/lib/evidence-store-io.test.mjs
# tests 19, pass 19, fail 0, duration_ms 5803.12625 (observed run)

node --test scripts/lib/evidence-store.test.mjs
# tests 24, pass 24, fail 0, duration_ms 106.592042 (observed run)

node --test scripts/lib/review-collector.test.mjs
# tests 22, pass 22, fail 0, duration_ms 9891.570584 (observed run)

node --test scripts/lib/cli.test.mjs
# tests 30, pass 30, fail 0, duration_ms 52715.436167 (observed run)

node --test scripts/lib/*.test.mjs
# tests 595, pass 595, fail 0, duration_ms 60358.234375 (observed run)

npx tsc --noEmit
# exit 0 (TypeScript: No errors found)

npm run --silent boundaries
# ✔ no dependency violations found (131 modules, 397 dependencies cruised)

node scripts/check-docs-assurance.mjs
# ok docs assurance — 6 documents, 2 SVG diagrams, 4 Mermaid blocks,
# 3 external links advisory (not fetched); 0 errors, 0 warnings

node scripts/check-capability-transparency.mjs
# ok capability transparency — 6 documents checked

node scripts/check-catalog.mjs
# ok check catalog — 15 checks, 4 profiles, 7 intentional differences;
# 0 errors, 0 warnings

node scripts/check-evidence.mjs
# 6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b;
# store /Users/wendell/.local/share/opencode/evals/runs

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0190-project-local-evidence-store-adapter-and-first-migration.md --base 9871729
# ok <resolved absolute spec path> — contract holds (all 16 declared files changed vs base)

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0190-project-local-evidence-store-adapter-and-first-migration.md --base HEAD~1
# exit 0 with expected files-declared-untouched warnings for the declared files
# changed only in the preceding implementation commit (follow-up fixes commit
# touches a subset of the 16 declared files; no errors)
```

The journey test can be run alone with
`node --test --test-name-pattern="implementation-to-review journey" scripts/lib/evidence-store-io.test.mjs`
(it is part of the 19-test evidence-store-io result above). No behavioural
model draw, provider call or run directory was created. Tests use isolated
temp project/HOME fixtures removed in `finally`; they do not write the real
repository `.peritia` state or global host state.

## Pure contract and effect adapter matrix

`src/capabilities/evidence/store.ts` remains strict TypeScript, import-free and
effect-free (static purity assertion still passes) and extends the SPEC-0189
contract with:

- subject-observation classification (exact managed operational paths
  `.peritia/{evidence,reports,state,cache}` excluded; `.peritia/profile.json`,
  `.peritia/activation/*`, false prefixes, unmanaged/traversal/absolute paths
  not excluded);
- digest validation/domain equality (`exact-bytes-sha256` vs
  `canonical-json-sha256`), immutable publication decision (`create`,
  `idempotent`, `conflict`, unmanaged/symlink/directory/non-regular/size/
  digest refusals);
- bounded read/list size/truncation decisions, stored-record classification
  (`missing`, `corrupt`, `unsupported-version`, `incomplete-run`,
  `invalid-lineage`, `digest-mismatch`, `size-exceeded`, `unreadable`,
  `unsafe-path`), receipt lineage and store-manifest shape/version/allowlist
  validation, record-kind/reference and stored-packet reference parsing;
- lifecycle classification and deterministic cleanup plans (protect
  referenced/pinned/active/legacy/published/unmanaged records; only
  temporary/cache candidates deletable), legacy migration decisions (copy/skip/
  conflict/refuse, source preserved, protected sources refused) and gitignore
  planning (approved managed rules only, preserves existing rules/comments/
  CRLF, idempotent, fails closed on broad/negation/anchored/overlap/unknown
  rules).

`scripts/lib/evidence-store-io.mjs` is the thin effect adapter:

- deterministic root observation via the pure scope policy: nested cwd,
  explicit project (wins; non-Git explicit), non-Git cwd, linked worktree,
  nested repository, submodule (local submodule fixture), whitespace/trailing
  space paths preserved, missing root refusal, no HOME/global fallback;
- `putRecord/getRecord/resolveRecord/listRecords/listRuns/listOrphans` with
  exact-prefix/symlink/realpath containment, unmanaged/activation/profile path
  refusal, absolute/traversal/`.git` refusal, directory/symlink target refusal
  and no implicit store initialization;
- immutable publication through same-directory exclusive temp + file fsync +
  atomic no-clobber `link` + parent-directory fsync; identical content is
  idempotent, same ID/different exact bytes (even same canonical JSON) is a
  refused conflict, concurrent writer processes yield exactly one creator and
  conflicts (no clobber), and ENOSPC / EROFS / EACCES / injected unsupported
  fsync / parent-fsync failure return deterministic errors with no published
  target or leftover temp; post-link parent-fsync failure verifies the rollback
  and reports `wrote:false, rollback:"restored"` when the created record is
  removed or `wrote:true, changed:true, rollback:"failed", recoveryRequired:true,
  state:"recovery-required"` when it could not be removed; injected partial
  writes are looped to completion;
- bounded read size and list limit errors, corrupt/missing/truncated/incomplete/
  unsupported/lineage outcomes, orphan temp and partial-run reporting without
  automatic deletion;
- dry-run cleanup/migration/gitignore plans with zero writes; application APIs
  refuse without `approved: true` (`approval-required`), revalidate the
  current plan digest (`plan-stale`), protect referenced/pinned/active/legacy/
  unmanaged/symlink/evidence/report/state records, delete only owned
  temporary/cache regular files, copy legacy sources without deleting them,
  idempotently skip identical targets and refuse conflicts/protected sources;
  gitignore application preserves existing content, is idempotent, refuses
  unreadable/symlink/nested/broad/negation/anchored hazards with zero writes;
  immediately before rename it re-reads the target and fails closed
  (`plan-stale`, zero overwrite) if the existing content digest or absence no
  longer matches the reviewed plan, and on post-rename parent-fsync failure it
  restores the exact preimage/absence and reports truthful rollback/recovery
  state (`rollback:"restored"` with `wrote:false, changed:false`, or
  `rollback:"failed"` with `wrote:true, changed:true, recoveryRequired:true`);
  list limit/`maxBytes` options are validated before missing-store early
  returns so invalid bounds never return a false `ok:true`;
- strict JSON values: `serializeStoreJson`/`putRecord` reject before any write
  `undefined`, functions, symbols, bigint, NaN/Infinity, circular values,
  sparse/non-index arrays, accessor properties and non-plain objects (Date/Map/
  Set/etc.), and verify the serialized bytes parse back to the same canonical
  digest; rejected values return `invalid-json` with zero writes/no temp and
  valid values round-trip exact-byte and canonical digests consistently;
- review packet publication/load: manifest allowlisted metadata only (no raw
  logs/stdout), receipts/packet published deterministically before manifest,
  idempotent repeat, conflict refusal leaving original intact, exact/canonical
  digest, receipt identity/lineage, unsupported layout/version and corrupt/
  missing/mismatched-artifact explicit diagnostics; read paths enforce receipt
  schema_version presence/type/supported `1.0.0`, existing
  `validateReceiptStructure` structural validation plus lineage, versioned
  artifact schema_version type/version checks, manifest layout_version presence/
  type/version validation, embedded receipt validation and manifest-to-packet
  `policy_digest`/`subject_reviewed_digest`/`created_at` metadata cross-checks;
  missing/non-string/malformed/unsupported values return explicit `corrupt`/
  `unsupported-version`/`invalid-lineage` rather than false `ok:true`;
  filesystem authoritative with no DB/CAS/index/daemon/network; no arbitrary
  shell/model/network.

## Subject self-invalidation and relevant inputs

`scripts/lib/review-collector.mjs` excludes exact managed operational paths
from working-tree, diff and ignored subject observation only when the path
matches the pure managed-operational classifier and no path component is a
symlink:

- creating/updating `.peritia/evidence/runs/...`, `.peritia/reports/...`,
  `.peritia/state/...`, `.peritia/cache/...` leaves `workingTreeDigest`,
  `diffFiles` and collected packet subject digests unchanged (self-invalidation
  prevented), and ignored store paths are excluded from the ignored snapshot;
- `src/` tracked changes, `.peritia/profile.json`, `.peritia/activation/*`,
  `.peritia/evidence-other/*`, `.peritia/evidencex/*`, `.peritia/reports-old/*`,
  `.peritia/statex/*` still change the digest; relevant ignored config
  (`ignored/config.json`) remains in the ignored snapshot and changes its
  digest; a symlinked `.peritia/evidence` or `.peritia` ancestor is never
  excluded and changes the digest;
- all existing #107/enforced-review negative fixtures and collector output/
  reason tests remain green (22/22 collector tests; full lib 590/590).

## Default-vs-opt-in compatibility and exact flags

- Producer default: `node scripts/review-packet.mjs --repo <dir> --base <rev>
  --head <rev> --spec <path> --checks <descriptor-json> ... [--json]` remains
  stdout-only, exact same stdout/stderr and 0/1/2 exits, writes nothing and
  never creates `.peritia/evidence` (verified by CLI and journey tests).
- Producer opt-in: `--store-publish` (optional `--store-run-id <run-id>`;
  `--store-run-id` without `--store-publish` or invalid id exits 2; unknown/
  duplicate flags exit 2; no new CLI verb). Packet stdout/exit are unchanged;
  a deterministic `store: created|idempotent <run-id> @ .peritia/evidence/runs/<run-id>/manifest.json`
  line is written to stderr. Conflicts/unsafe/read-only/unsupported fail exit 2
  with deterministic diagnostics and no partial trusted publication.
- Consumer default: `--input <fixture>` and `--packet <file>` paths are
  unchanged. Consumer opt-in: `--stored-packet <run-id>/<artifact-ref>` with
  `--store-project <dir>` required in assessment mode and defaulting to
  `--repo` in `--enforce` mode (a supplied mismatched `--store-project` exits
  2). `--stored-packet` is mutually exclusive with `--packet`/`--input`, no
  implicit lookup/glob/guess/fallback, no writes. Stored packet reads validate
  manifest layout/version, packet schema version, exact-byte and canonical-json
  digests of packet and every receipt artifact, receipt identity/lineage and
  path containment; missing/corrupt/conflicting/unsupported data exits 2
  deterministically. Direct-file and stored-packet assessment/enforced
  decisions/outputs/exits and caller authority semantics are identical;
  untrusted producers deny identically (storage never supplies trust),
  enforced mode still freshly observes current facts.
- CLI wrapper: `bin/peritia.mjs` help documents the additive flags; dispatch
  remains the unchanged forwarding table (no new verbs, no flag rewriting);
  `scripts/lib/cli.test.mjs` verifies help, direct/wrapper parity, unchanged
  defaults, invalid/ambiguous usage exit 2, and new opt-in flag forwarding.

## Produced store layout and sample manifest

Published review flow layout (filesystem authoritative; manifest written last):

```text
<project>/.peritia/evidence/runs/<run-id>/manifest.json
<project>/.peritia/evidence/runs/<run-id>/artifacts/packet.json
<project>/.peritia/evidence/runs/<run-id>/receipts/<receipt-id>.json
```

Observed sample from a model-free temp fixture (`--id evidence-store-sample`,
fixed `--created-at 2026-12-19T00:00:00.000Z`; packet 2997 bytes in the small
measurement fixture):

```json
{
  "layout_version": "1.0.0",
  "kind": "review-packet",
  "run_id": "review-77bb3fe50556a29d",
  "status": "completed",
  "collection_status": "complete",
  "created_at": "2026-12-19T00:00:00.000Z",
  "policy_digest": "sha256:c8aeb0cdb3799598a5c7340421716b7395ded3d5d16252f34f668ebc5c7440ec",
  "subject_reviewed_digest": "sha256:16192d915d7b8529e8c329a5eacd3c8ccad34d367e8b09dfa131e8d18a19fa83",
  "packet": {
    "ref": "packet.json",
    "exact_byte_digest": "sha256:3c72cd9d1622f3a314411d2d0da49843e520ec9caee450f460af1d390dd9e6b9",
    "canonical_json_digest": "sha256:77bb3fe50556a29d7350024ca269a79e4f7cbf4741994e288f867deb4358c32d"
  },
  "receipts": [
    {
      "id": "receipt-check-lint",
      "ref": "receipt-check-lint.json",
      "exact_byte_digest": "sha256:62b456406f0f942145b722831243272dd1df7adbc2debcfbcc252d24a17b3801",
      "canonical_json_digest": "sha256:7584c3920d42908bf052ada8deb779a87bc93d87f81a134ae9481badf20f73ac"
    }
  ]
}
```

The manifest is store operational metadata only (explicit key allowlist); it
is not an EvidenceReceipt or ReviewPacket schema change, and receipt/packet
schemas remain `1.0.0`. Measurement fixture file sizes: packet 2997 bytes,
manifest 950 bytes, receipt 1729 bytes.

## Isolated implementation-to-review journey

`scripts/lib/evidence-store-io.test.mjs` includes one isolated temp-project
journey (`journey project ` with spaces, isolated HOME/XDG/TMPDIR, local
model-free checks):

1. Snapshot project tree; run `review-packet.mjs` without `--store-publish`:
   exit 0, same stdout as opt-in, empty stderr, no `.peritia/evidence`, tree
   unchanged.
2. Run `review-packet.mjs ... --json --store-publish`: exit 0, stdout byte-equal
   to default, deterministic `store: created <run-id> @ ...` stderr. Only
   approved files added: `.peritia/evidence/runs/<run-id>/{manifest.json,
   artifacts/packet.json,receipts/receipt-check-lint.json}` plus their
   directories; caller files unchanged; no unexpected paths. Repeat publication
   reports `idempotent`, leaves tree identical.
3. Build findings/verdict bound to the collected packet; run
   `check-review-gate.mjs` with `--packet <stored packet file>` and with
   `--stored-packet <run-id>/packet.json --store-project <project>`: both exit
   0, `allow`, identical stdout and stderr. Without `--trusted-producer` both
   exit 0, `deny`, identical stdout/stderr (no trust uplift from persistence).
4. Run `--enforce` direct packet vs stored packet with fresh local observation,
   trusted producer and `--required-check lint`: identical status (0 `allow`),
   identical stdout/stderr; gate writes nothing (`snapshotTree` unchanged,
   `.peritia/reports`/`.peritia/cache` absent).
5. Missing/wrong stored references and malformed references exit 2 with
   deterministic diagnostics and no writes.

CLI tests repeat wrapper/direct parity for opt-in publication, idempotence,
conflict refusal, stored assessment/enforced gate equivalence and invalid/
ambiguous usage exit 2 without writes. `docs/cli.md` records the exact flags
and commands.

## Measured overhead (#116 protocol)

Measurement followed the existing `#116` model-free protocol where feasible:
fresh Node child process per sample with direct argv (no shell), monotonic
`performance.now()` wall-clock around `spawnSync`, isolated HOME/XDG/TMPDIR,
fixture setup excluded from timing, no OS page-cache flush/drop (cold means
cold process/fixture, not emptied cache), correctness oracle checked separately
(exit/status/stdout/stderr), all raw samples retained, linear-interpolation-R7
p50/p95 summaries, no timing threshold enforced or proposed, small sample
counts. Host: macOS arm64 `Darwin 27.2.0`, Apple M4 Max 14 logical CPUs,
`38654705664` bytes memory, Node `v24.22.3`, Git `2.56.1`.

Small synthetic temp fixture: one git project (`src/a.js` change + spec, one
read-only `node -e process.exit(0)` check); CLI samples 7 per arm, adapter
child worker samples 5 per arm (includes Node startup; not a storage-only
microbenchmark). Re-measured after the review follow-up validation/hardening
fixes:

| Scenario | Samples (ms, in order) | min | mean | p50 | p95 | max |
| --- | --- | --- | --- | --- | --- | --- |
| `review-packet` default (stdout only) | 213.749, 211.136, 268.533, 330.119, 213.679, 229.962, 229.767 | 211.136 | 242.421 | 229.767 | 311.643 | 330.119 |
| `review-packet --store-publish` (create) | 277.813, 260.741, 372.463, 486.609, 445.790, 500.179, 431.457 | 260.741 | 396.436 | 431.457 | 496.108 | 500.179 |
| `review-gate --packet <file>` assessment | 100.980, 80.996, 78.024, 69.992, 82.266, 81.373, 81.581 | 69.992 | 82.173 | 81.373 | 95.366 | 100.980 |
| `review-gate --stored-packet ... --store-project` assessment | 87.282, 79.327, 81.210, 79.683, 81.268, 79.619, 78.869 | 78.869 | 81.037 | 79.683 | 85.477 | 87.282 |
| adapter `putRecord` isolated child (includes Node start) | 109.549, 82.551, 84.471, 85.205, 84.689 | 82.551 | 89.293 | 84.689 | 104.680 | 109.549 |
| adapter `getRecord` isolated child (includes Node start) | 83.601, 86.139, 82.869, 81.733, 81.100 | 81.100 | 83.088 | 82.869 | 85.632 | 86.139 |

Oracle: default `review-packet` stderr empty; opt-in reported created run and
produced the three files; stored gate stdout/stderr matched direct file. Raw
samples are small and noisy: an earlier run of the same scenarios had the
opt-in publish arm faster than default while this run had it slower; cold
process/OS/disk variance dominates, so no directional performance claim is
made. The stored-gate read overhead is within run noise and not isolated from
Node startup. The adapter child samples include Node process startup, so they
do not measure pure filesystem latency; no p95 precision, large-store,
concurrency-throughput, disk-full recovery, power-loss or filesystem-specific
durability measurement is claimed. No timing threshold is set and these
numbers are not a CI gate.

## Observed vs unverified limits

- **Observed here:** pure contract and adapter/unit/temp-fixture tests
  (19 io + 24 pure + 22 collector + 30 CLI; 595 full library tests), subject
  self-invalidation/relevant-input/symlink-containment tests, CLI help/parity/
  default/invalid-usage/opt-in tests, one isolated implementation-to-review
  journey, `tsc --noEmit`, boundaries, docs assurance, capability transparency,
  catalog, evidence audit, spec-check, and the single-host raw timing samples
  above.
- **Unverified / not claimed:** real external consumer artifact inventories or
  outcomes; Linux/Windows behavior or cross-platform filesystems; power-loss
  durability beyond implemented fsync/rename/link ordering and process
  termination; hostile same-user process resistance; network/NFS/distributed
  filesystem or cross-user locking; multiple-process throughput/contention
  beyond the small concurrent-writer matrix; very large stores or response to
  kernel-level ENOSPC/power cut; PKI/signature/attestation, encryption at rest,
  secure erase, sandbox or production readiness; preview release archive
  behavior with the new opt-in flags (the release-archive allowlist was not
  changed in this slice and extracted-archive store flags were not measured);
  #118 discovery/query/context, #119 portable export/bundles, eval-lab/
  historical-run/activation/bootstrap migrations, automatic GC/cleanup or any
  new CLI verb.
- **Review follow-up corrections (in this slice):** read-time receipt/
  packet/manifest version and structural validation is now complete
  (`validateReceiptStructure` plus schema_version presence/type/version,
  embedded receipt checks and manifest-to-packet metadata cross-checks);
  non-JSON values are rejected before publication with round-trip canonical
  digest verification; `.gitignore` replace revalidates exact preimage content
  before rename and performs verified rollback/truthful recovery reporting on
  post-rename durability failure; missing-store list calls validate limits
  before early returns; the analogous publication rollback path reports
  restored/failed truthfully. Regression tests cover each case and added 5
  tests to `evidence-store-io.test.mjs` (14 -> 19).
- Persistence never uplifts trust or supplies caller authority; the store
  manifest is unauthenticated operational metadata, same-user mutable, and
  missing/deleted artifacts remain explicit missing/incomplete states rather
  than a pass. No paid/model/network draw, tag or dependency/lockfile/package-
  script/CI/policy/agent change was made; `docs/README.md` was untouched.
