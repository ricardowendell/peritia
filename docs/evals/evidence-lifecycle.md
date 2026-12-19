# Evidence lifecycle inventory, ADR-0010 and pure store contract — model-free verification

Model-free evidence for `SPEC-0189` (`V2.27.0`, issue `#117` EV1-A, TASK-215).
This slice delivers a truthful inventory, an accepted ADR, links and a pure
effect-free strict TypeScript root/path/store contract with tests. No store
write/read adapter, publication, migration, cleanup, CLI change, dependency,
lockfile, schema change, historical rewrite, model/network call or paid draw
was made or run. Host observed: macOS arm64, Node `v24.22.3`, local Git
`2.56.1`; Linux/Windows were not measured.

## Exact commands and results

Run from the worktree root:

```sh
node --test scripts/lib/evidence-store.test.mjs
# tests 15, suites 0, pass 15, fail 0, cancelled 0, skipped 0
# duration_ms 79.309792

node --test scripts/lib/*.test.mjs
# tests 562, suites 0, pass 562, fail 0, cancelled 0, skipped 0

npx tsc --noEmit
# exit 0 (no diagnostics)

npm run --silent boundaries
# ✔ no dependency violations found (130 modules, 385 dependencies cruised)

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

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0189-evidence-lifecycle-inventory-store-adr-and-root-contract.md --base HEAD~1
# ok docs/specs/active/SPEC-0189-evidence-lifecycle-inventory-store-adr-and-root-contract.md — contract holds
```

No paid/behavioural eval was run; no model, network provider or run directory
was created. No real repository or global state was mutated by the pure
contract or tests (the only filesystem test uses an isolated OS temp fixture
removed in `finally`).

## Inventory summary and reproducible baseline

`docs/analysis/evidence/lifecycle-inventory.md` records 12 current producer/
consumer rows (eval runner/local run store; run-check/evidence adapter;
evidence contract/fixtures; implementation receipt validation; review collector/
`ReviewPacket`; review gate/assessment and enforced boundary; experiment
contract; bootstrap state/plan/readiness/apply; profile config/first-run/doctor;
activation apply/rollback state; citation/docs-assurance/catalog/transparency
checks; threat-model/security constraints) with paths/output, flags,
schema/version, authority/trust, sensitivity/redaction, lifecycle, mutations,
compatibility and disposition, plus the exact-path migration matrix.

Baseline scattered count over the committed repository snapshot at `746a8b9`
(read-only; exact command reproduced in the inventory):

```text
contracts/evidence	11
contracts/review	36
scripts/lib/fixtures	7
runs	234
evals	514
docs/evals	177
docs/analysis/evidence	3
docs/decisions	10
docs/specs/active	77
declared-evidence-like-total	1069
json	582
md	1256
all-tracked	2395
```

One existing fixture was reproduced with the existing read-only command:

```sh
node scripts/check-review-gate.mjs --input contracts/review/fixtures/healthy-diff.json
# decision: allow
# reasons: none
# disclosures: evidence_basis
# exit 0
```

**Explicit external-consumer limit:** no actual external consumer artifact
inventory, production bundle, remote run or consumer outcome was available or
observed. No external consumer counts or results are claimed; the counts above
are only a fixed repository-snapshot path-family count and a local fixture
reproduction.

## Accepted decision and links

`docs/decisions/ADR-0010-project-local-evidence-store.md` is an accepted ADR
under the existing format fixing:

- tracked `.peritia/profile.json` config vs ignored operational
  `.peritia/{evidence,reports,state,cache}` and separate existing
  `.peritia/activation/*`; project-authored knowledge stays in project docs; no
  mandatory init or empty directories;
- candidate layout `.peritia/evidence/runs/<run-id>/{manifest.json,receipts/,artifacts/}`
  plus optional `objects/` only with measured dedup need, `reports/`, `state/`
  and `cache/`; filesystem authoritative (no DB/daemon/CAS/index/network);
- deterministic root/scope resolution (nested cwd within project, explicit
  project wins, non-Git explicit/cwd, linked-worktree/nested-repo/submodule
  isolation, whitespace preservation, symlink/traversal refusals, no global
  fallback);
- Git tracking/ignore policy requiring explicit approval and preserving existing
  rules; immutable publication, exact-byte vs canonical digest domain, same-ID
  conflict, incomplete/corrupt/missing/concurrency/recovery expectations;
- persistence never uplifts trust/provenance or replaces fresh observation and
  ADR-0009 enforced exits; lifecycle classes/retention/dry-run cleanup/migration
  approval-only with no auto-GC and non-destructive migration; rejected
  alternatives and consequences; contract-only status in this slice.

`docs/decisions/README.md` indexes ADR-0010 and `docs/architecture.md` links it
under Related records without changing normative architecture rules. The
inventory links `#117`, `#118`, `#119`, `#116`, `#112`, `#106`, the threat-model
R-09 constraints and ADR-0009.

## Pure contract and test coverage

`src/capabilities/evidence/store.ts` is strict TypeScript with zero imports and
no filesystem, child-process, git, network, clock, randomness or model access.
It provides deterministic layout constants and lifecycle markers, tracked/
operational/activation/unmanaged/unknown/invalid project-path classification,
caller-observation root/scope resolution, bounded store-relative path helpers
for run IDs/manifest/receipts/artifacts/reports/state/cache, bounded key
validation, containment and explicit incomplete/unsupported-version markers. It
does not duplicate the EvidenceReceipt schema or change any existing schema.

`scripts/lib/evidence-store.test.mjs` (15 tests, 15 pass, 0 fail) covers
positive and negative branches: explicit project precedence (including non-Git
and whitespace/realpath), nested cwd, non-Git cwd/explicit and inconsistent or
missing observations, linked-worktree isolation, nested repository/submodule
isolation and parent escape refusal, symlink ancestry safe/escape/unknown,
partial realpath observations refused (`realpath-observation-incomplete`),
traversal/non-absolute/non-normalized/NUL/root-filesystem/long roots, safe and
unsafe store-relative refs (absolute, backslash, NUL, symlink markers,
empty/dot/`..`/`.git` segments, size bounds), path classification for all
areas/unknown/unmanaged/invalid, run IDs and layout paths, bounded keys,
containment, isolated temp-fixture resolution with cleanup, repeated deterministic
output, and a static source purity assertion (no imports/requires, no
forbidden effect calls or module tokens). Fixtures are model-free and never
write the real repository/store.

## Observed vs unverified limits

- **Observed here:** the 15 contract tests, 562 library tests, `tsc --noEmit`,
  boundaries, docs assurance, capability transparency, catalog, check-evidence,
  spec-check, the snapshot counts and the single fixture reproduction above.
- **Unverified/unavailable:** actual external consumer artifact inventory and
  consumer outcomes; store write/publication adapter, bounded reads/list,
  gitignore/cleanup/migration implementation (owned by `SPEC-0190`); discovery/
  query/context implementation (`SPEC-0191`); `#119` portable bundles/export;
  Linux/Windows behavior; cross-user/same-user adversarial resistance; PKI/
  signature/attestation, encryption, secure-erase, sandbox, power-loss
  durability, production readiness/release certification, real host/CI runs and
  paid/model/network draws.
- No trust uplift, approval authority, merge authority, tag, version bump,
  dependency or lockfile change and no `docs/README.md` edit is made.
- Changed files are exactly the 8 declared in the spec:
  `docs/analysis/evidence/lifecycle-inventory.md`,
  `docs/decisions/ADR-0010-project-local-evidence-store.md`,
  `docs/decisions/README.md`, `src/capabilities/evidence/store.ts`,
  `scripts/lib/evidence-store.test.mjs`, `docs/evals/evidence-lifecycle.md`,
  `docs/architecture.md` and the updated spec.
