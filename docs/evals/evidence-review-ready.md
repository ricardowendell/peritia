# Review-ready projection and external-side consumer round-trip — model-free evidence (`SPEC-0225`)

Status: model-free evidence for `SPEC-0225` (`V2.32.0`, issue `#119` EV3 final
follow-up slice, `TASK-251`). Observed on one macOS arm64 host: `Darwin 27.2.0`,
macOS `27.2.1`, 14 logical CPUs, `38654705664` bytes memory (36864 MiB), Node
`v24.22.3`, Python `3.15.3`, `just 1.60.0`, Git `2.56.1`, TypeScript `7.0.2`.
Model/API cost: **$0, 0 tokens, 0 paid/model calls** (all commands are
deterministic and model-free). No network, model draw, paid run, repository
store write, real external-repo mutation or global state is involved. This
page records observed commands/results, measured sizes/costs/latency, the
temp-only external snapshot round-trip and honest limits; it changes no policy,
contract, status or historical record.

Related contracts and design:
[evidence contract](../../contracts/evidence/README.md),
[CLI contract](../cli.md),
[evidence lifecycle guide](../guides/evidence-lifecycle.md),
[threat model](../security/threat-model.md),
[architecture](../architecture.md),
[portable bundle evidence](evidence-bundle.md),
[assurance projection evidence](evidence-assurance.md),
[`docs/analysis/evidence/discovery-and-handover.md`](../analysis/evidence/discovery-and-handover.md),
[`docs/analysis/evidence/lifecycle-inventory.md`](../analysis/evidence/lifecycle-inventory.md),
[`docs/analysis/evidence/domain-context-map.md`](../analysis/evidence/domain-context-map.md),
[`ADR-0009`](../decisions/ADR-0009-explicit-review-enforcement-and-provenance.md),
[`ADR-0010`](../decisions/ADR-0010-project-local-evidence-store.md),
[`ADR-0015`](../decisions/ADR-0015-additive-cli-contract-v2-for-evidence-bundle-verbs.md).

## What was implemented and verified (model-free)

- Pure effect-free strict-TS `src/capabilities/evidence/review-ready.ts`
  (`peritia/evidence-review-ready/1`, contract `1.0.0`) consuming only the
  additive detailed-facts helper `inspectBundleFactsDetailed` in
  `src/capabilities/evidence/bundle.ts` (validated manifest, packet facts,
  revalidated manifest-referenced receipt artifacts, normalized current facts
  preserving obligations/bindings/required checks/exceptions, per-input
  comparison states, sorted findings and deterministic packet-embedded-claim
  comparisons). Existing `inspectBundleFacts` /
  `peritia/evidence-bundle-result/1` output and behavior stay unchanged.
- Packet-embedded receipts are untrusted claims; evidence results/dependency
  facts come only from revalidated receipt artifacts referenced by the source
  store manifest. Any packet-embedded receipt ID/result/producer/input claim
  disagreement or missing referenced artifact emits the sorted bundle-wide
  `embedded_receipt_claim_mismatch` finding and makes every obligation in the
  bundle `ineligible`.
- Read-only adapter entry point `reviewReadyEvidenceBundle` in
  `src/adapters/evidence/bundle-io.ts` reusing the existing bounded bundle
  inspection/containment/current parsing path; read-only composition
  `scripts/lib/evidence-review-ready.mjs` and thin
  `scripts/evidence-review-ready.mjs` with exact
  `--bundle <path> [--current <file>] [--json] [--help]` flags/exits, no store
  initialization/reads, extraction, execution, writes, implicit git/check
  observation, model/network or new `peritia` CLI verb/contract/frozen fixture.
- Deterministic JSON/Markdown with the exact invalidation vocabulary, required
  versus informational manifest unknowns, result/disposition mapping/priority,
  subject/input dependency digests/coverage, declared provenance/authentication
  none, policy/tool/config identity, trust basis, artifact references, unknown
  coverage/omissions/lineage, conservative-rerun fact and sanitized untrusted
  text (no raw logs/transcripts/source/secrets/credentials/absolute paths and no
  aggregate score/pass-rate/green/approved/allow/decision/merge-permission
  field).
- Synthetic frozen golden fixture
  `contracts/evidence/fixtures/review-ready-cross-repo.json` (23,967 bytes)
  reconstructing its bundle scenario to an exact deterministic projection and
  SHA-256 JSON/canonical digests; golden bundle 4 files / 10,810 bytes
  (`bundle-manifest.json` 5,731 B, `artifacts/packet.json` 2,783 B,
  `receipts/receipt-cross-001.json` 1,346 B, `store-manifest.json` 950 B);
  golden review-ready JSON 13,189 characters (13,197 UTF-8 bytes), Markdown
  9,032 characters (9,042 UTF-8 bytes), exit `0`.
- External-side Python 3 stdlib template
  `docs/guides/examples/evidence-external-consumer.py` (reads only the
  published `bundle-manifest.json` and public `evidence inspect-bundle` +
  `scripts/evidence-review-ready.mjs` JSON contracts; no internal imports or
  storage-layout coupling; emits only `deny`/`incomplete`/`not-approved`).
- Full model-free matrix `scripts/lib/evidence-review-ready.test.mjs` (11 tests,
  11 pass) plus detailed-facts contract test added to
  `scripts/lib/evidence-bundle.test.mjs` (16 tests, 16 pass).

## Observed model-free commands and results

Run from the worktree root with `LC_ALL=C`, `TZ=UTC` (all model-free):

```sh
node --test scripts/lib/evidence-review-ready.test.mjs
# tests 11, pass 11, fail 0 (observed run; duration ~14.6s)

node --test scripts/lib/evidence-bundle.test.mjs
# tests 16, pass 16, fail 0 (observed run; duration ~8.0s)

node --test scripts/lib/release-archive.test.mjs
# tests 16, pass 16, fail 0 (observed run)

node --test scripts/lib/evidence-contract-typed.test.mjs \
  scripts/lib/assurance-domain-typed.test.mjs \
  scripts/lib/typescript-migration-rules.test.mjs
# tests pass, 0 fail (see final verification below)

npx tsc --noEmit
# exit 0 (TypeScript 7.0.2: no errors)

npm run --silent lint:code
npm run --silent boundaries
# 185 modules, 594 dependencies cruised, 0 violations

npm run --silent security:deps
node scripts/check-docs-assurance.mjs
node scripts/check-catalog.mjs
node scripts/check-evidence.mjs
node scripts/validate-skills.mjs --root skills
npm run --silent selftest
node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0225-external-consumer-bundle-round-trip-and-review-ready-projection.md --base HEAD~1
```

Observed gate results are recorded in the final verification update below.

## Golden fixture and invalidation/outcome matrix observations

The test suites observed:

- **Golden fixture:** exact reconstructed projection facts and both digests
  match; CLI JSON/Markdown/runner parity and byte-identical repeat output; no
  absolute workspace paths, secrets or forbidden aggregate keys.
- **Healthy path:** all-pass projection with informational manifest
  `execution-identity-unknown` stays exit `0`, `required_unknown` absent,
  `conservative_rerun_required: false`, criteria/obligations/bindings/results/
  dispositions (`recorded-pass`), subject/input digests/coverage, policy/tool/
  config identity, declared trust basis, sorted artifact references, omissions
  and completeness/unknown coverage explicit.
- **Outcome/disposition mapping:** `pass`→`recorded-pass` (exit 0); `fail`→
  `failed`/`result_failed`; `unknown`→`unknown`/`result_unknown` with
  conservative rerun; `error`→`error`/`result_error`; `not_applicable`→
  `not-applicable`/`result_not_applicable`; zero matches→`missing`/`missing_result`;
  multiple identical results deduplicated to `pass`; distinct results→`conflict`/
  `conflicting_results`; no confirmed binding→`unresolved`/`no_confirmed_binding`;
  untrusted producer→`ineligible`/`producer_not_trusted`/`trust_ineligible`.
- **Bundle-wide claim mismatch:** changing one packet-embedded receipt result
  while the referenced receipt artifact stays valid keeps existing inspection at
  exit `0` but yields `embedded_receipt_claim_mismatch` and makes both the
  affected and unrelated obligations `ineligible`; multi-obligation fixture
  covers both.
- **Dependency/applicability invalidation:** changed current subject digest
  (`subject_mismatch`/stale); policy change (`policy_mismatch`/stale); changed
  unrelated extra input (`unrelated` state, `inputs_mismatch` +
  `dependency_coverage_partial`, no recorded digest mismatch); changed
  transitive input (`mismatch`, partial); omitted recorded input (`missing`,
  partial); absent current facts (`current_facts_absent` alone, no field-missing
  tokens, unknown coverage); partial current facts (missing policy/spec/trusted
  producers with matching subject/inputs → `policy_missing`, `spec_missing`,
  `tool_version_missing`, unknown disposition/reasons); mixed match/unknown/
  mismatch (priority unknown over stale, all applicable invalidation tokens).
- **Unknowns/lineage:** healthy receipt informational
  `execution-identity-unknown` exit `0`; extra unrelated informational unknown
  exit `0`; required-ref unknowns matching exactly `obligation:AC-1`, `lint`
  (projected obligation predicate / required packet check ID) or
  `required-check:lint` emit `required_unknown`, set
  `conservative_rerun_required: true` and exit `1`; prefixed/invented forms such
  as `predicate:lint` and a bare caller-only required check ID remain
  informational (while the emitted `required-check:<id>` ref is required),
  and receipt-level lineage unknown emits `lineage_unknown`, unknown coverage
  and exit `1`.
- **Integrity failures:** unsupported bundle version, missing manifest,
  malformed manifest, corrupt packet artifact, tampered receipt bytes and
  missing required receipt all emit structured exit-1 projections with sorted
  findings/`bundle_findings` (and claim mismatch where applicable) and
  `ineligible` obligations.
- **Sanitization:** malicious Markdown headings/links/HTML, secret canary,
  `javascript:` URI and absolute local paths in obligation statements/manifest
  unknowns are absent from JSON/Markdown; Markdown quotes untrusted text as
  `[data]` and shows `[redacted-secret]`/`[redacted-path]`/`[redacted-uri]`.
- **Exit boundary and read-only:** usage errors, unknown/duplicate/missing-value/
  positional options, missing bundle path, malformed/invalid/missing current
  all exit `2` with stderr and empty stdout; missing manifest in an existing
  bundle exits `1` with a structured projection; bundle/current/home snapshots
  are unchanged and no `.peritia` directory is created.
- **External consumer matrix in isolated fixture workspaces (no `.peritia`
  directory, isolated HOME/XDG/TMPDIR):** healthy/clean → `not-approved`; stale
  → `incomplete`; red/fail → `deny`; missing result → `incomplete`; untrusted
  producer → `deny`; tampered → `deny`; unsupported → `deny`; never an
  approval/allow/merge outcome, workspace/home snapshots unchanged, both public
  contracts recorded. Static assertions assert Python stdlib-only imports, no
  `src/`/`scripts/lib/`/`.peritia` references and no `shell=True`.

## Observed external-side snapshot round-trip (temp-only provenance)

Observed on the pinned external snapshot
`twlabs/sas-to-dbx-accelerator` commit
`3c3e68df794700385c68cf2f031aa033e9da47b9` (tree
`26d87bb863e69a188016a3a6bc7b1a9711e88a01`) from the local read-only checkout
`/Users/wendell/code/tw/poc/sas-to-dbx-accelerator` (HEAD at observation
`9a0c82d29205c3aef690372f13ad2d3ead9ec3f7`, clean status `0` entries). A fresh
throwaway copy was created with `git archive 3c3e68d | tar -x -C <temp-copy>`
under ephemeral temp root
`/var/folders/4y/djb3lgn91gl9t5hxytq19y600000gn/T/spec0225-external-4T0xD8/external-copy`
(removed after observation).

Temp-only additions (never committed to any external repository):

- `scripts/peritia_evidence_review.py` copied byte-for-byte from
  `docs/guides/examples/evidence-external-consumer.py`; SHA-256
  `dbae2fa7f82686e4a8a1738afb236621ff02918d486bd1a864eca1f29e6846f8` for both.
- Temp copy `Justfile` appended recipe (original `Justfile` otherwise unchanged;
  after-append SHA-256
  `bd7c52141ab1da3e30988edf2d4b6accf50b943f8e2220ac023b22025c69cb87`):

```diff
+# temp-only external consumer recipe added for SPEC-0225 round-trip
+peritia-review bundle current peritia_repo:
+    @python3 scripts/peritia_evidence_review.py {{bundle}} {{current}} {{peritia_repo}}
```

- Fixture bundle/current directories
  `peritia-evidence-fixture/{clean-bundle,clean-current.json,stale-current.json,tampered-bundle}`
  reconstructed from the golden fixture inside the temp copy.

Commands run from the temp-copy root with isolated
`HOME`/`XDG_CONFIG_HOME`/`XDG_CACHE_HOME`/`XDG_DATA_HOME`/`TMPDIR` and
`LC_ALL=C LANG=C TZ=UTC`:

```sh
just peritia-review peritia-evidence-fixture/clean-bundle \
  peritia-evidence-fixture/clean-current.json <peritia-worktree>
just peritia-review peritia-evidence-fixture/clean-bundle \
  peritia-evidence-fixture/stale-current.json <peritia-worktree>
just peritia-review peritia-evidence-fixture/tampered-bundle \
  peritia-evidence-fixture/clean-current.json <peritia-worktree>
```

Observed summarized outputs:

| Case | `just` exit | Outcome | Reasons / projection exit | Obligations |
| --- | --- | --- | --- | --- |
| clean | 0 | `not-approved` | `[]`, projection exit `0` (inspect/review-ready exit `0`) | AC-1/AC-2 `recorded-pass` |
| stale | 0 | `incomplete` | `["conservative_rerun_required","disposition_stale","invalidation_subject_mismatch","projection_nonzero"]`, projection exit `1` | AC-1/AC-2 `stale` |
| tampered | 0 | `deny` | `["bundle_findings","disposition_ineligible","integrity_findings"]`, projection exit `1` | AC-1/AC-2 `ineligible` |

Versions during the run: Python `3.15.3`, `just 1.60.0`, Node `v24.22.3`.
Before/after checks confirmed the real external checkout was unchanged (HEAD
`9a0c82d29205c3aef690372f13ad2d3ead9ec3f7`, `git status --porcelain` 0 entries),
its tracked `.peritia/profile.json` SHA-256 was unchanged
(`4c608fcaf2033f986cf3f42169f52c63ab62a4dfb1d73ff8ea9dd93505c91e41` in real
checkout, temp archive copy and after run), no `.peritia/evidence` store
existed in the real checkout or temp copy, and the consumer never read the
tracked `.peritia/profile.json`. The temp copy was removed after observation
(`TEMP_CLEANED=yes`).

**Honest limit:** this was a read-only, model-free external-side invocation
added only in the throwaway temp copy. It is not a committed external-repo
change, not live Ordito/`#105` native integration and not a paid/model run.

## Measurement context and limits (#116-style)

- **Environment:** one macOS arm64 host as above with isolated OS temp
  workspaces and isolated `HOME`/`XDG`/`TMPDIR` for spawned children.
- **Repetitions:** the healthy-fixture table below samples 5 in-process exports
  and 7 in-process inspection/review-ready/context calls on one seeded temp
  project; individual values and median are reported. Test durations are
  single observed `node:test` runs. No p95, memory, threshold or cross-host
  claim is made; Node process startup is excluded from in-process latency.
- **Scope:** every command is model-free/offline; no model/provider call,
  network fetch, run directory under
  `~/.local/share/opencode/evals/runs/`, signing/attestation or retention
  enforcement was exercised. Explicitly single-run observations are the
  external snapshot round-trip and test suite runs.

### Healthy fixture sizes, cost and latency

Fixture: frozen `contracts/review/fixtures/healthy-diff.json` packet published
into a temporary project (`run-1`) and exported to a temp bundle; explicit
current facts supplied matching the packet (current subject/policy/spec/
trusted producer/required checks/two obligations+bindings/inputs).

| Measurement | Observed value | Notes |
| --- | --- | --- |
| Bundle files/size | 4 files, **10,368 bytes** | `bundle-manifest.json` 5,675 B; `artifacts/packet.json` 2,585 B; `receipts/receipt-review-001.json` 1,164 B; `store-manifest.json` 944 B |
| Export construction cost | median **77.857 ms** (5 samples: 77.857, 69.884, 74.155, 82.059, 85.979 ms) | in-process `exportEvidenceBundle` including validation/staging/fsync/publication/cleanup; $0 / 0 tokens |
| Inspection latency | median **0.641 ms** (7 samples: 1.948, 0.753, 0.745, 0.582, 0.641, 0.569, 0.512 ms) | in-process `inspectEvidenceBundle` with current facts |
| Review-ready latency | median **1.256 ms** (7 samples: 3.372, 1.341, 1.271, 1.256, 1.202, 1.044, 1.112 ms) | in-process `reviewReadyEvidenceBundle` (read-only inspect + detailed facts + pure projection) |
| Full `evidence context` query latency | median **1.636 ms** (7 samples: 5.026, 1.878, 1.558, 1.636, 1.690, 1.460, 1.476 ms) | existing `queryEvidence({verb:"context", json:true})` with the same current facts; comparison only |
| Output sizes | inspect CLI JSON **6,331 bytes**; review-ready JSON **12,761 characters (12,769 UTF-8 bytes)** / Markdown **8,715 characters (8,725 UTF-8 bytes)**; context JSON **3,736 bytes** | review-ready carries criteria/obligations/dependency/trust/artifact/unknown/invalidation facts; for this small fixture it is larger than full context — not a compression claim |

Measurement reproduction (model-free inline Node harness; temp workspace
removed):

```sh
node --input-type=module -e '
import { mkdtempSync, mkdirSync, readFileSync, rmSync, statSync, readdirSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { performance } from "node:perf_hooks"
import { publishReviewPacket } from "./scripts/lib/evidence-store-io.mjs"
import { exportEvidenceBundle, inspectEvidenceBundle, reviewReadyEvidenceBundle } from "./src/adapters/evidence/bundle-io.ts"
import { queryEvidence } from "./scripts/lib/evidence-context.mjs"
const base = mkdtempSync(join(tmpdir(), "rr-measure-"))
const project = join(base, "project"); const other = join(base, "other")
mkdirSync(project); mkdirSync(other)
const healthy = JSON.parse(readFileSync("contracts/review/fixtures/healthy-diff.json", "utf8"))
publishReviewPacket({ project, packet: healthy.packet, runId: "run-1" })
const p = healthy.packet
const current = { subject: p.subject, policy_digest: p.policy_digest,
  spec: { id: p.spec.id, digest: p.spec.digest, scope: p.spec.scope },
  trusted_producers: ["gate-runner@1.0.0"], required_checks: ["lint", "unit-tests"],
  authorized_exceptions: [], now: "2026-12-19T00:00:00.000Z",
  obligations: [{ id: "AC-1", kind: "AC", task: "task-1" }, { id: "AC-2", kind: "AC", task: "task-2" }],
  bindings: [{ obligation: "AC-1", predicate: "lint", confirmed: true, confirmed_by: "caller" },
    { obligation: "AC-2", predicate: "unit-tests", confirmed: true, confirmed_by: "caller" }],
  inputs: p.evidence[0].inputs }
const currentFile = join(other, "current.json"); writeFileSync(currentFile, JSON.stringify(current, null, 2) + "\n")
const out = join(other, "bundle"); exportEvidenceBundle({ project, cwd: project, runId: "run-1", output: out })
for (let i = 0; i < 5; i++) { const t = performance.now(); exportEvidenceBundle({ project, cwd: project, runId: "run-1", output: join(other, `b-${i}`) }); console.log("export", performance.now() - t) }
for (let i = 0; i < 7; i++) {
  let t = performance.now(); inspectEvidenceBundle({ bundlePath: out, cwd: other, currentFile }); console.log("inspect", performance.now() - t)
  t = performance.now(); reviewReadyEvidenceBundle({ bundlePath: out, cwd: other, currentFile }); console.log("review", performance.now() - t)
  t = performance.now(); queryEvidence({ verb: "context", project, run: "run-1", currentFile, cwd: project, json: true }); console.log("context", performance.now() - t)
}
rmSync(base, { recursive: true, force: true })
'
```

## Observed vs unobserved and residual trust boundary

- **Observed:** pure/static module and adapter/script behavior, deterministic
  JSON/Markdown output and digests, golden fixture reconstruction, full model-
  free outcome/disposition/claim-mismatch/exit/invalidation/unknowns/sanitization/
  read-only matrix, isolated external-consumer fixtures and one temp-only
  external snapshot round-trip (clean/stale/tampered) on this macOS host/Node/
  Python/Just versions.
- **Unobserved/unverified:** no live Ordito/`#105` native integration, no
  committed external-repository change, no live CI workflow run, no Linux/
  Windows behavior, large-bundle performance/memory, p95/threshold, provider
  authentication, signing/PKI/attestation/DLP, archive/import formats or paid/
  model draw was observed or is claimed.
- **Residual trust boundary:** recorded provenance is declared/authentication
  none; bundle/current inputs and local copies remain same-user mutable and
  unauthenticated; packet-embedded receipts are untrusted claims (only
  revalidated manifest-referenced receipt artifacts supply results/dependency
  facts); trusted producers and recorded passes never grant current eligibility
  or approval; missing/partial/mismatched/unknown dependency coverage and
  required unknowns imply explicit invalidation and conservative rerun, never
  approval/merge authority; redaction and leak-guarded exact-byte bundles are
  best-effort, not a DLP guarantee; the review-ready projection never writes,
  executes, calls a model/network or extracts/imports a bundle.

## Final verification update

Implemented the complete declared SPEC-0225 slice within the declared files (no
new `peritia` CLI verb/option/alias/contract/frozen fixture, no new storage/
schema duplicate/dependency/trust uplift/approval/merge authority, no committed
external-repo change, no history rewrite, no `docs/README.md` or milestone
edit):


- Pure projection/helper/adapter/script, golden fixture, external consumer
  template and tests as described above; all declared files changed and no
  others (no `docs/README.md`/milestone edit, no new `peritia` CLI verb/option/
  alias/contract/frozen fixture, no dependency/storage/schema/trust uplift).
- `node --test scripts/lib/evidence-review-ready.test.mjs` -> exit 0 (11 tests,
  11 pass, 0 fail).
- `node --test scripts/lib/evidence-bundle.test.mjs` -> exit 0 (16 tests, 16
  pass, 0 fail).
- `node --test scripts/lib/release-archive.test.mjs` -> exit 0 (16 tests, 16
  pass, 0 fail).
- `node --test scripts/lib/evidence-contract-typed.test.mjs
  scripts/lib/assurance-domain-typed.test.mjs
  scripts/lib/typescript-migration-rules.test.mjs` -> exit 0 (27 tests, 27 pass,
  0 fail).
- `npx tsc --noEmit` -> exit 0.
- `npm run --silent lint:code` -> exit 0 (`85 findings across 54 files match 85
  explicit baseline entries; 0 new, 0 stale`).
- `npm run --silent boundaries` -> exit 0 (185 modules, 594 dependencies, 0
  violations).
- `npm run --silent security:deps` -> exit 0 (0 errors).
- `node scripts/check-docs-assurance.mjs` -> exit 0 (7 documents, 2 SVG, 7
  Mermaid blocks, 3 advisory external links, 0 errors/warnings).
- `node scripts/check-catalog.mjs` -> exit 0 (20 checks, 4 profiles, 8
  intentional differences, 0 errors/warnings).
- `node scripts/check-evidence.mjs` -> exit 0 (6 documents, 0 errors/warnings).
- `node scripts/validate-skills.mjs --root skills` -> exit 0 (18 SKILL.md, all
  clear).
- `npm run --silent selftest` -> exit 0 (full model-free suite pass, sensor
  parity 2/2).
- `node scripts/spec-check.mjs --spec
  docs/specs/active/SPEC-0225-external-consumer-bundle-round-trip-and-review-ready-projection.md
  --base 8685e3ffb3a80d144816aa93c9f78a363ceb5e75` -> exit 0 (`contract holds`
  on the committed declared-file diff).
- Limits: no live Ordito/`#105` native integration, committed external-repo
  change, live CI workflow, Linux/Windows behavior, large-bundle/p95/memory,
  PKI/signature/encryption/sandbox/DLP guarantee, trust uplift, approval or
  merge authority is claimed; bundle/current inputs remain same-user mutable
  and unauthenticated; `#119` EV3 remains open until delivered, verified and
  human-merged, with separate closure bookkeeping for `docs/README.md` and
  milestone status.


### Review remediation (fix commit)

Review findings fixed in the follow-up fix commit:
- Detailed facts now populate recorded receipt-input comparison entries
  (`state: "unknown"`, recorded digest retained, current digest null) and
  manifest/receipt producer arrays even when current facts are absent; only
  current-state comparison and trust logic stays gated on supplied current
  facts. Golden fixture and healthy absent-current tests assert recorded inputs
  and producer arrays are present.
- Required-unknown classification was restricted to the exact closed predicate
  (projected obligation stable refs, obligation predicates, required packet
  check IDs and emitted `required-check:<id>` refs); over-broad
  `predicate:<id>` and bare caller-only check IDs remain informational and are
  tested.
- Measurements were re-run on the fixed tree and updated above/spec Results
  (golden JSON 13,189 chars / 13,197 UTF-8 bytes, Markdown 9,032 chars / 9,042
  UTF-8 bytes; healthy JSON 12,761 chars / 12,769 UTF-8 bytes, Markdown 8,715
  chars / 8,725 UTF-8 bytes; latest latency samples recorded in the table).
