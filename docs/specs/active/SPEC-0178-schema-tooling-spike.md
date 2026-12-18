---
id: SPEC-0178
title: Schema tooling and commodity library evaluation spike
status: implemented
priority: high
milestone: V2.22.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-201
profile: spike
created_at: 2026-12-18
updated_at: 2026-12-18
source_docs:
  - backlog/tasks/task-201 - architecture-evaluate-schema-tooling-and-commodity-libraries-against-evidence-review-contracts.md
  - https://github.com/ricardowendell/peritia/issues/108
  - https://github.com/ricardowendell/peritia/issues/106
  - https://github.com/ricardowendell/peritia/issues/107
  - docs/architecture.md
  - docs/decisions/ADR-0007-modular-node-typescript-core.md
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
  - contracts/evidence/README.md
  - contracts/evidence/evidence.schema.json
  - contracts/review/README.md
  - docs/specs/active/SPEC-0177-schema-typing-inventory.md
depends_on:
  - SPEC-0177-schema-typing-inventory
blocks: []
files:
  - docs/analysis/architecture/schema-tooling-spike.md
  - docs/analysis/architecture/schema-tooling-fixtures.json
  - docs/evals/schema-tooling.md
  - docs/specs/active/SPEC-0178-schema-tooling-spike.md
tests:
  - node scripts/check-evidence.mjs
  - node --test scripts/lib/*.test.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0178-schema-tooling-spike.md
---

# SPEC-0178: Schema tooling and commodity library evaluation spike

> **V2.22.0 #108 P0/M5 ARCH4 bounded spike; depends on SPEC-0177 inventory.**
> Compares A baseline JSON Schema + handwritten JS/TS validators, B JSON
> Schema-first generated TS types + Ajv 2020-12, and C TypeBox inferred types +
> emitted schema + Ajv on frozen EvidenceReceipt and small ReviewPacket fixtures,
> plus canonical JSON vs RFC 8785 JCS golden vectors. Measures candidate
> versions/licenses/footprint/import closure/performance/type behavior; delivers
> decision matrix and draft ADR recommendation. No adoption, repo dependency
> change, normative contract change or runtime dependency is authorized.

## Purpose

#108 asks whether commodity schema tooling earns a place against Peritia's
current single EvidenceReceipt JSON Schema + handwritten validators and zero
runtime dependencies. Without measured evidence, adopting Ajv/TypeBox/codegen
or a canonicalization library could add install footprint/trust/native or
maintenance cost without removing owned complexity. This spike executes a
bounded, reproducible model-free comparison on real frozen contract fixtures
using SPEC-0177's inventory baseline, and records recommendations for human
decision without changing normative contracts or repository dependencies.

## User Outcome

A maintainer gets a reproducible decision record: candidate exact versions/
licenses/footprints/import closure, positive and adversarial parity results
against independently frozen expectation/golden vectors, owned production LOC
and duplicate-definition changes, type-generation/validation behavior, cold/warm
startup and validation throughput/memory measurements, diagnostic mapping and
risks, with a no-adopt baseline option, recommendation and draft ADR direction.
Deferred dependency mini-spikes (fast-check, Commander, mdast, Execa, Biome)
are explicitly listed out of this slice.

## Scope

- **F0 — frozen fixtures, oracle and protocol
  (`docs/analysis/architecture/schema-tooling-fixtures.json`,
  `docs/analysis/architecture/schema-tooling-spike.md`).**
  - Freeze real fixtures/golden expectations for: EvidenceReceipt positive and
    adversarial cases (absent base, timestamp calendar/format, derived_from
    conditional, unknown fields, duplicate predicates semantic vs structural,
    lineage/regrade unknown), and a small ReviewPacket/findings/verdict subset
    (nested required/unknown/enums/digests plus cross-field semantic checks).
  - Freeze canonical identity golden vectors for key permutations, arrays,
    Unicode/surrogate rejection, escaping, negative zero, nonfinite/undefined,
    number serialization, duplicate JSON keys policy, raw bytes vs canonical
    object, existing historical digest compatibility and RFC 8785 JCS behavior;
    record algorithm/domain/version and independent reference check where
    practical; no silent rehash.
  - Document protocol: frozen commit/versions/lockfiles/Node/platform, exact
    measurement commands, deterministic fixture digests, stop/selection criteria,
    hard constraints (no behavior regressions, no authority weakening, no hidden
    network/runtime fetch, no coercion/defaults/field removal, strict dialect,
    bounded input, trusted local schemas, explicit dialect/options, preserved
    historical artifacts, no repo `package.json`/lockfile changes), and scoring
    weights/decision matrix from #108. Explicitly keep heuristic scores
    subordinate to hard constraints.
- **F1 — A/B/C comparison and canonical identity measurements
  (`docs/analysis/architecture/schema-tooling-spike.md`,
  `docs/evals/schema-tooling.md`).**
  - Use isolated temporary install directories outside the repository for
    candidate packages (record exact versions/licenses/integrity/transitive
    counts/install scripts/standalone import closure/runtime support); do not
    modify repository dependencies or claim installed-size measures as portable
    without recorded conditions. Network only for dev-time package provisioning,
    never runtime/fixture validation.
  - Arm A: current JSON Schema + handwritten JS/TS validators/contracts as
    baseline. Arm B: existing 2020-12 JSON Schema authoritative + generated TS
    types (`json-schema-to-typescript` or verified equivalent) + Ajv 2020-12
    strict structural validator; evaluate standalone validator generation as a
    separate deployment variant from runtime dependency. Arm C: TypeBox schema/
    types + Ajv (or verified compatible) validation; clear dialect/version.
    Measure owned production LOC removed/added (exclude generated code and
    report separately), duplicate definitions, parity across frozen fixtures,
    diagnostic path/code mapping, type/compile behavior, cold/warm startup,
    validation throughput/memory and installed footprint; report repetitions/
    p50-p95 only if sample adequate, otherwise raw/reported limits.
  - Canonical identity: compare existing sorted-key canonical JSON vs RFC 8785
    JCS library (`canonicalize` or verified equivalent) + independent
    implementation/node built-in where applicable on frozen golden vectors;
    record exact bytes/error behavior and interoperability; Node crypto retained;
    no incompatible digest adopted.
  - Produce decision matrix, risks/mitigations, recommended canonical source and
    runtime/dev/generated deployment choice from {A,B,C,no-adopt} with human
    decision pending; include draft ADR recommendation extending/superseding
    ADR-0007/0008 only if justified. No adoption or code migration.
- **Production constraints and coordination (#109/#110/#111/#114/#116/#71/#65).** Apply clean public-fork/no-credential workflow and supply-chain checks (license/advisory/install-script/native-binary/SHA-pinned workflow); follow #116 comparable measurement protocol (same Node/platform/fixture, cold startup, dependency footprint, actual owned code removed); record offline consumer archive/standalone closure (#71); respect #111 threat model and #114 diagram/link tooling boundaries; do not block #109 activation safety or propose any recovery-path dependency without approved ADR. Document coordination and residual gaps.
- **F2 — model-free evidence and limits (`docs/evals/schema-tooling.md`).**
  - Record exact temp-dir commands, candidate versions/lockfiles/licenses/
    advisories/transitive counts, frozen fixture digests, measured outputs,
    observed failures/noise/variance, reproducibility commands and honest limits
    (Node/platform, sample sizes, generated-code reporting, standalone closure,
    no live/model/paid draw, no runtime dependency adoption, no normative
    contract change). Deferred optional mini-spikes (fast-check/Commander/mdast/
    Execa/Biome) listed as later independent decisions.

## Non-Goals

- No adoption of Ajv/TypeBox/json-schema-to-typescript/canonicalize or any
  runtime/dev dependency in repository `package.json`/lockfile; no new runtime
  dependency, bundler, framework, policy/CI change, hook, schema migration or
  norm changes; no changes to existing validators/contracts/fixtures/history.
- No implementation of optional fast-check/Commander/mdast/Execa/Biome
  mini-spikes, property/mutation harness, CLI rewrite, Markdown parser rewrite,
  process runner rewrite or lint migration; no production code/config changes.
- No paid/model/network draw at validation/runtime, no remote schema fetch,
  dynamic code from untrusted input, secrets/source egress, package install in
  target repo, release tag or automatic ADR acceptance.

## Acceptance Criteria

1. Frozen fixture/golden-vector file and protocol document define real
   EvidenceReceipt + small ReviewPacket fixtures, adversarial structural/
   semantic/cross-field cases, canonical JCS golden vectors and hard stop/
   selection criteria/weights; fixture digests and independent oracle
   expectations are recorded and reproducible.
2. A/B/C comparison runs in isolated temporary provisioning without modifying
   repo package files, records exact candidate versions/licenses/lockfiles/
   footprint/transitive counts/import closure/Node-platform and measures owned
   production LOC/duplicate definitions, parity/diagnostics/types, cold/warm
   startup and validation throughput/memory with raw samples/limits; canonical
   identity comparison records exact bytes/error behavior against existing
   golden/historical digests and JCS vectors.
3. Decision matrix records measured evidence, no-adopt option, risks/mitigations
   and recommendation (canonical source + runtime/dev/generated deployment),
   with hard constraints dominant and deferred dependency mini-spikes named;
   draft ADR direction is proposed only, no adoption authorized.
4. `docs/evals/schema-tooling.md` records exact commands/results/sample sizes/
   limitations/noise and no repo dependency/runtime contract/fixture/history
   changes; only the 4 declared files change; `check-evidence`, full lib tests
   and `spec-check` pass; spec Results/status updated.

## Open Questions

- [non-blocking] Which arm (A baseline/no-adopt, B JSON Schema-first generated
  TS + Ajv, or C TypeBox + Ajv) best satisfies the hard constraints and saves
  owned complexity on frozen fixtures? The spike records the measured evidence
  and recommendation; the human decision remains pending and no adoption is
  authorized.

## Prompt Notes

- Requirements: The implementation MUST compare current baseline A, JSON Schema-
  first generated-TS + Ajv B, and TypeBox + Ajv C on frozen real EvidenceReceipt
  and small ReviewPacket fixtures, and compare existing canonical JSON vs RFC
  8785 JCS golden vectors, with reproducible isolated measurements. It MUST
  record exact versions/licenses/footprint/import closure/NODE-platform,
  owned LOC/duplicate definitions, parity/diagnostic/type behavior, startup and
  throughput/memory with raw samples/limits, and canonical bytes/errors. It MUST
  deliver a decision matrix/no-adopt option/risk mitigation/recommendation and
  draft ADR direction; no adoption. It MUST satisfy the production adoption constraints from #109/#110/#111/#114/#116/#71/#65: clean public fork/no credentials, lockfile/license/advisory/install-script/native-binary/SHA-pinned workflow review, #116 comparable measurement protocol (same host/platform/fixture, cold startup, footprint, owned code removed, standalone import closure/offline consumer archive), threat-model constraints, no new dependency in activation/recovery path without approved ADR, and no blocking #109 safety on this spike. It MUST NOT modify repo dependencies/package
  files, normative contracts/validators/fixtures/history, policy/CI/hooks,
  runtime network/schema fetch/dynamic untrusted code, runtime validators,
  paid/model/network draw or tag; no coercion/defaults/field removal; no
  optional fast-check/Commander/mdast/Execa/Biome mini-spikes. It SHOULD use
  isolated temp installs and freeze oracle expectations before runs.
- Entities: Arm A current JSON Schema+handwritten validators, Arm B JSON Schema-
  first generated TS + Ajv 2020-12, Arm C TypeBox+Ajv, EvidenceReceipt,
  ReviewPacket/Findings/Verdict subset, JSON Schema 2020-12, structural vs
  semantic/cross-field/contextual trust/policy validation, RFC 8785 JCS,
  canonical JSON golden vectors, historical digests, candidate versions/
  licenses/footprint/transitive deps/import closure, diagnostics mapping,
  measurement matrix/weights/hard constraints, no-adopt, draft ADR.
- Approach: Read SPEC-0177 inventory, #108 protocol and existing schema/
  validators/fixtures/ADR-0007/0008/0009; freeze fixtures/golden vectors/oracle;
  provision candidates in temp dirs, run A/B/C and canonical measurements
  reproducibly, record raw evidence/limits; write decision matrix+recommendation;
  run gates/spec-check; no repo package/config changes.
- Structure: `docs/analysis/architecture/schema-tooling-fixtures.json`,
  `docs/analysis/architecture/schema-tooling-spike.md`,
  `docs/evals/schema-tooling.md`, this spec.
- Operations: Step 1 read #106 inventory/#108/protocol/current schema/tests and
  freeze fixtures/oracle/hard constraints/measurement commands. Step 2 provision
  candidates isolated (record versions/licenses/lockfiles/footprint/closure)
  and run A/B/C parity/diagnostic/type/perf/startup measurements. Step 3 run
  canonical JSON vs JCS golden vectors and historical-digest compatibility
  checks; record raw output/errors. Step 4 write decision matrix/recommendation/
  draft ADR direction and evidence commands/results/limits; update spec Results/
  status implemented; run gates and spec-check `--base HEAD~1`; confirm only 4
  files changed.
- Norms: Model-free spike; strict honest evidence/no fabricated scores; preserve
  historical digests/artifacts; portable isolated provisioning; concise docs;
  Conventional Commit locally, no push.
- Safeguards: Do not modify repo `package.json`/lockfile/node_modules policy or
  normative contracts/validators/schema/frozen fixtures/history; no candidate
  runtime dependency adoption, auto-ADR or policy/CI change; no network at
  validation/runtime/remote schema/dynamic untrusted code/secrets egress; no
  model/paid draw; restore temp directories and clean repo status.
- Tests: fixture/golden JSON validation + digests reproducible; independent
  oracle parity across A/B/C and canonical implementations; repeated measurement
  raw samples/limits; evidence audit/full lib tests/spec-check; confirm repo
  package/dependency files unchanged and only 4 files changed.

## Results

Implemented as a model-free, isolated-provisioning spike at base commit
`2e7d4b737a2d4f27daf74910b186446e0afc5928` (Node `v24.22.3`, npm `11.19.1`,
darwin arm64). Exactly the 4 declared files changed; no repository package/
lockfile/node_modules, contract/validator/fixture/history, policy/CI/hook,
runtime dependency, tag or paid/model draw changed.

- **Frozen oracle (F0):** `docs/analysis/architecture/schema-tooling-fixtures.json`
  (SHA-256 `509833b663bddf2d7fffdfc4bbc7c205a03b85366025d5d5bda15af890ea96f4`)
  pins 18 EvidenceReceipt cases (16 differential structural + 2 regrade/lineage),
  13 review subset cases (healthy-diff + 12 adversarial), 19 canonical value
  vectors + duplicate-key policy, 17 historical canonical digests, independent
  RFC 8785 JCS reference and duplicate-key scanner; per-case digests are
  embedded. Protocol, hard constraints, scoring weights and stop/selection
  criteria are in `docs/analysis/architecture/schema-tooling-spike.md`.
- **Isolated A/B/C comparison (F1):** temp-only exact installs of
  `ajv@8.20.0`, `ajv-formats@3.0.1`, `json-schema-to-typescript@16.0.0`,
  `@sinclair/typebox@0.34.52`, `canonicalize@5.1.0` and `typescript@7.0.2`
  (lockfile SHA-256/integrity/licenses/transitive counts/install-script/native/
  audit/footprint recorded in `docs/evals/schema-tooling.md`; zero advisories,
  zero candidate install scripts/native binaries; public registry/no creds).
  Parity: evidence A 18/18, B 18/18, C 18/18; review A 13/13, B 13/13, C 13/13
  (duplicate predicate/check and digest-chain boundaries explicitly recorded).
  B generated TS (165 lines excluded; ~55–60 ms) loses conditional narrowing;
  C TypeBox Static (79-line typed module; 1,010-line emitted schema excluded)
  preserves literals and conditional narrowing. Owned baseline
  `evidence-contract` 547 / `review-gate` 1,497 lines and duplicate canonical/
  digest debt recorded; semantic/contextual rules remain owned in all arms.
- **Canonical identity:** existing sorted-key canonical matches all 17
  historical digests and equals `canonicalize@5.1.0` on all 17 historical plus
  14/19 value vectors; 5 JS-extension/non-I-JSON differences (NaN/Infinity,
  undefined object property, lone surrogate, BigInt) and raw-bytes vs
  canonical-object equality recorded; no silent rehash or canonical adoption.
- **Measurements/closure (`#116/#71`):** cold samples, warm setup/throughput,
  memory/noise and limits plus closures/archives (B runtime 6 pkgs 1.37 MB,
  archive 358,724 bytes; C runtime 7 pkgs 3.28 MB, archive 735,105 bytes;
  offline extraction exit 0 for both; #109/#110/#111/#114/#65 coordination
  documented) are in `docs/analysis/architecture/schema-tooling-spike.md` and
  `docs/evals/schema-tooling.md`.
- **Decision:** decision matrix with hard constraints dominant and soft weights;
  every arm passes frozen parity, **recommendation: no-adopt / retain Arm A**
  for runtime validators and existing sorted-key canonical JSON + SHA-256;
  Arm C (TypeBox dev-only + Ajv dev/test only) is the preferred candidate if a
  future human-approved bounded dev-only schema/type pilot is desired (B is
  fallback with conditional-narrowing limitation). Draft ADR direction (not
  written/accepted): preserve ADR-0007 zero-runtime-dependency and ADR-0008
  narrow-kernel discipline; no runtime adoption/migration. Optional
  fast-check/Commander/mdast/Execa/Biome mini-spikes explicitly deferred.
- **Validation:** `node scripts/spec-check.mjs --spec
  docs/specs/active/SPEC-0178-schema-tooling-spike.md` exit 0;
  `node scripts/spec-check.mjs --spec
  docs/specs/active/SPEC-0178-schema-tooling-spike.md --base HEAD~1` exit 0;
  `node scripts/check-evidence.mjs` exit 0; `node --test
  scripts/lib/*.test.mjs` exit 0 (448 tests). Only the 4 declared files changed.
