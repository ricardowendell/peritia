# Portable evidence bundle manifest, export and inspection — evidence (`SPEC-0223`)

Status: model-free evidence for `SPEC-0223` (`V2.32.0`, #119 EV3 first bounded
slice, `TASK-249`). Observed on a single macOS arm64 host, Node `v24.22.3`,
with isolated OS temp workspaces; no model, network, paid draw, repository
store write or global state is involved. Model/API cost: **$0, 0 tokens, 0
paid/model calls** (all commands are deterministic and model-free). This page
records observed commands/results and honest limits; it changes no policy,
contract, status or historical record.

Related contracts and design:
[evidence contract](../../contracts/evidence/README.md),
[CLI contract](../cli.md),
[evidence lifecycle guide](../guides/evidence-lifecycle.md),
[threat model](../security/threat-model.md),
[architecture](../architecture.md),
[`ADR-0015`](../decisions/ADR-0015-additive-cli-contract-v2-for-evidence-bundle-verbs.md),
[`ADR-0010`](../decisions/ADR-0010-project-local-evidence-store.md),
[`ADR-0009`](../decisions/ADR-0009-explicit-review-enforcement-and-provenance.md),
[`docs/analysis/evidence/discovery-and-handover.md`](../analysis/evidence/discovery-and-handover.md),
[`docs/analysis/evidence/lifecycle-inventory.md`](../analysis/evidence/lifecycle-inventory.md).

## What was verified (model-free)

- Versioned `1.0.0` directory bundle manifest schema/contract
  (`contracts/evidence/bundle.schema.json`), schema/runtime differential fixture
  (`contracts/evidence/fixtures/bundle-schema-parity.json`; 32 cases including
  valid, missing/unknown fields, absent/malformed/unknown/newer versions,
  duplicate/conflicting IDs/paths, traversal/absolute/backslash/symlink/.git
  paths, wrong digest algorithm/domain/value, invalid calendar/shape
  timestamps, authorization/enforced uplift, unknown-lineage omission,
  missing source-manifest, scope mismatch and negative size/media type), and
  pure strict-TS validation/projection/rendering
  (`src/capabilities/evidence/bundle.ts`).
- Explicit `peritia evidence export --run <id> --output <path> [--project
  <dir>] [--json] [--help]` over the existing project-local store: allowlisted
  exact-byte copy of the source store manifest, packet artifact and
  manifest-referenced receipt artifacts; same-parent bounded staging, per-file
  fsync, atomic no-clobber output reservation, manifest-last ordering and
  parent-directory fsync where supported; refusal of existing output, racing
  creation, unsafe/symlink paths, missing/corrupt/incomplete/unsupported source,
  digest conflicts and credential-like content; source store and external
  paths unchanged; no sensitive-inclusion flag.
- Strictly read-only `peritia evidence inspect-bundle <path> [--current
  <file>] [--json] [--help]`: schema/version `1.0.0`, containment,
  duplicate/conflict, bounded size/count, exact/canonical digest, packet/
  receipt/source-manifest validity and lineage checks; explicit `--current`
  only (no implicit git/collector/check observation); never extracts, executes,
  writes, follows untrusted symlinks, calls a model/network or uplifts trust/
  current eligibility/approval.
- Deterministic JSON (`peritia/evidence-bundle-result/1`, stable key order,
  sorted findings/entries, bundle-relative paths, no untrusted absolute paths)
  and ordered text sections/counts with documented `0/1/2` exits.
- Review-hardening coverage: inspection enforces total-byte and entry-count
  limits while walking/reading untrusted bundles (stops further artifact reads
  once exceeded; explicit `size_exceeded`/`entry_limit_exceeded` findings;
  regression counts bytes read/opens on 24 MiB and 600-entry bundles);
  cross-checks `original_provenance.source_manifest` exact/canonical digests
  against the store-manifest artifact and the source-manifest packet canonical
  digest against the packet entry (tampered provenance with recomputed
  `bundle_id` rejected with `manifest_lineage_mismatch`); export total-byte
  accounting includes the bundle manifest so a near-limit export cannot fail
  its own inspection total-size check (regression builds a ~16 MiB source run
  and proves refusal); `unrelated_receipt` reports the actual manifest receipt
  path; `--current` validates `required_checks`, `authorized_exceptions`,
  `obligations` and `bindings` entry shapes consistent with the existing
  evidence-context input shape; and the sensitive-content guard mirrors (does
  not import) the existing leak/redaction pattern families, with a drift test
  tying overlapping families to `context/primitives.ts` and
  `release-archive.mjs`.
- Typed Commander evidence-family registration under ADR-0015: active frozen
  `cli-contract-v2` fixture/digest (45 help entries, 88 errors, 12 golden, 39
  parity cases), byte-identical historical `cli-contract-v1.json` provenance,
  additive-only migration tests, mixed `forward-read-only`/`forward-explicit-
  write` classification and unchanged existing evidence command behavior.
- Release archive allowlist/rationale, contract/CLI/guide/threat-model/
  architecture/diagram/analysis docs and all declared gates.

## Observed commands and results

```sh
node --test scripts/lib/evidence-bundle.test.mjs    # 15 tests, 15 pass, 0 fail
node --test scripts/lib/cli-contract.test.mjs       # 10 tests, 10 pass, 0 fail
node --test scripts/lib/cli-evidence.test.mjs       # 5 tests, 5 pass, 0 fail
node --test scripts/lib/cli-pilot.test.mjs          # 6 tests, 6 pass, 0 fail
node --test scripts/lib/cli.test.mjs                # 33 tests, 33 pass, 0 fail
node --test scripts/lib/release-archive.test.mjs    # 16 tests, 16 pass, 0 fail
npx tsc --noEmit                                    # exit 0
npm run --silent boundaries                         # exit 0; 179 modules, 582 dependencies, 0 violations
node scripts/check-docs-assurance.mjs               # exit 0; 7 docs, 2 SVG, 7 Mermaid, 0 errors/warnings
node scripts/check-catalog.mjs                      # exit 0; 20 checks, 4 profiles, 0 errors/warnings
node scripts/check-evidence.mjs                     # exit 0; 6 docs, 0 errors/warnings
node scripts/validate-skills.mjs --root skills      # exit 0; 18 SKILL.md, all clear
npm run --silent selftest                           # exit 0 (full model-free suite)
```

Mechanical selftest baseline updates required by the changed frozen artifacts
(declared in the spec `files:` allowlist): the frozen-artifact SHA-256 entries
for `contracts/evidence/README.md` and
`docs/analysis/evidence/domain-context-map.md`, the script/library/contract-
fixture inventory counts (new bundle script/library/fixture), and the legacy
evidence unsupported-verb expectation (removing the now-implemented `export`
from the unknown-verb list); no behavior, fixture or historical record was
rewritten.

`scripts/lib/evidence-bundle.test.mjs` covers the schema/runtime parity suite,
separate-workspace round-trip export/inspect, exact-byte preservation and source
store/external-path no-mutation snapshots, deterministic JSON/text output and
direct/wrapper parity, explicit `--current` match/mismatch/partial/unknown/
malformed cases, no-overwrite/existing/racing/unsafe/symlink/secret-canary/
missing/corrupt/incomplete/unsupported source refusals, staged fsync/rename
interruption cleanup and `recovery-required` reporting, tampered/missing/
truncated/corrupt/unlisted/symlink/version/path/duplicate/conflicting/
unrelated-receipt/missing-required-receipt/omitted-artifact/mismatched subject-
policy/oversized/entry-limit/secret-content inspection cases, lineage omission
and unknown/incomplete label preservation, pure immutability, no silent rehash
and no trust uplift (authorization always none; `enforce_eligible: false`;
provenance/reported level stays `declared`).

## Cost, size and latency (observed harness, single host)

Fixture: the frozen `contracts/review/fixtures/healthy-diff.json` packet
published into a temporary `.peritia/evidence` project (`run-1`), exported to a
new temp directory bundle, inspected in a separate temp workspace and compared
with the existing read-only `peritia evidence context` handover command. All
temp paths were removed after measurement; no repository or global state was
written. Latency was sampled 5 (export) and 7 (inspect/context) times in one
harness; no p95, memory or threshold claim is made and values vary with host
load.

| Measurement | Observed value | Notes |
| --- | --- | --- |
| Bundle files/size | 4 files, **10,368 bytes** total | `bundle-manifest.json` 5,675 B; `store-manifest.json` 944 B; `artifacts/packet.json` 2,585 B; `receipts/receipt-review-001.json` 1,164 B |
| Export construction cost | median **71.11 ms** (5 samples: 66.76, 66.42, 77.39, 71.11, 80.84 ms) | In-process `exportEvidenceBundle` including digest validation, staging, per-file fsync, output-dir reservation/fsync and cleanup; $0 / 0 tokens / 0 model calls |
| Inspection latency (in-process) | median **1.06 ms** (7 samples: 2.00, 1.21, 1.02, 1.13, 1.06, 1.01, 0.98 ms) | `inspectEvidenceBundle` read-only validation/projection |
| Full context query latency (in-process) | median **2.62 ms** (7 samples: 7.55, 3.25, 2.69, 2.62, 2.39, 2.46, 2.38 ms) | existing `queryEvidence({verb:"context"})` over the same run; comparison only, not a claim about larger fixtures |
| CLI process latency (spawn) | inspect median **96.66 ms** vs context **105.46 ms** (7 samples each) | Node process startup dominates small-fixture CLI timing; both remain model-free |
| Output size | inspect JSON **6,133 bytes** vs context JSON **3,852 bytes** | for this tiny fixture the inspect result carries the full manifest/omissions/unknowns metadata; not a general compression claim |

Measurement reproduction (model-free inline Node harness; temp workspace removed):

```sh
node --input-type=module -e '
import { mkdtempSync, readFileSync, rmSync, mkdirSync, statSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { performance } from "node:perf_hooks"
import { publishReviewPacket } from "./scripts/lib/evidence-store-io.mjs"
import { exportEvidenceBundle, inspectEvidenceBundle } from "./src/adapters/evidence/bundle-io.ts"
import { queryEvidence } from "./scripts/lib/evidence-context.mjs"
const base = mkdtempSync(join(tmpdir(), "bundle-measure-"))
const project = join(base, "project"); const other = join(base, "other")
mkdirSync(project); mkdirSync(other)
const healthy = JSON.parse(readFileSync("contracts/review/fixtures/healthy-diff.json", "utf8"))
publishReviewPacket({ project, packet: healthy.packet, runId: "run-1" })
const out = join(other, "bundle")
const t0 = performance.now()
const exported = exportEvidenceBundle({ project, cwd: project, runId: "run-1", output: out })
const exportMs = performance.now() - t0
const t1 = performance.now()
const inspected = inspectEvidenceBundle({ bundlePath: out, cwd: other })
const inspectMs = performance.now() - t1
const t2 = performance.now()
queryEvidence({ verb: "context", project, run: "run-1", cwd: project, json: true })
const contextMs = performance.now() - t2
console.log({ exit: [exported.exit_code, inspected.exit_code], exportMs, inspectMs, contextMs,
  bytes: statSync(join(out, "bundle-manifest.json")).size })
rmSync(base, { recursive: true, force: true })
'
```

The table above reports the median of repeated 5-sample (export) and 7-sample
(inspect/context and CLI-spawn) runs of this harness; a single run above is a
smoke reproduction, not a threshold claim.

## Honest limits

- The source store and every copied bundle directory are same-user mutable and
  tamperable by a hostile same-user process; copying or structural validity
  never authenticates content and is never trust uplift. No PKI/signature/
  attestation, encryption, secure-erase, sandbox, cross-user/NFS/distributed
  guarantee or power-loss durability claim beyond implemented fsync/rename
  ordering is made.
- Redaction/leak checks are high-confidence best-effort pattern families that
  mirror (do not import) the existing `context/primitives.ts` and
  `release-archive.mjs` families (drift-tested on representative overlapping
  samples), not an exhaustive DLP guarantee. Export exposes no sensitive-inclusion flag and
  always excludes raw logs/transcripts/source contents by default; callers must
  still keep secrets out of stored artifacts.
- No import/import authority, archive/zip/tar format, deterministic assurance
  projection/CI publishing, GitHub Actions change, hosted dashboard, external
  consumer integration or paid/model draw is implemented in this slice (`#119`
  EV3 remains open; `TASK-250`/`TASK-251` follow-ups). No production,
  audit-certification, approval or merge authority is claimed.
- Measurements are from one macOS arm64 host and one small healthy fixture;
  Linux/Windows behavior, large-bundle performance, memory use, power-loss
  behavior and real external consumer outcomes remain unverified.
