---
spec: SPEC-0175
spec_sha: 2816ed259b5cc416489f1d191735f1142113fe3364926d7d7a2061fc6545d84e
contract_sha: 8a83732d51de5036784b4e138f41e3d16e2c17ed673e918489b329d7cb466d81
---

# Implementation Prompt: SPEC-0175 Review collector exact-path, read-failure, fingerprint and effect-boundary hardening

## Source Spec

- docs/specs/active/SPEC-0175-collector-evidence-hardening.md

## Requirements

- [required] [OB-1] MUST preserve exact whitespace/newline/Unicode Git paths with locale-independent deterministic ordering and unambiguous digest framing (source: SPEC-0175 OB-1).
- [required] [OB-2] MUST distinguish missing from unreadable/error inputs and fail closed/incomplete for required unreadable inputs (source: SPEC-0175 OB-2).
- [required] [OB-3] MUST define explicit subject/symlink/submodule/ignored/config/environment/dependency and unknown-closure semantics with conservative broader/fresh/incomplete behavior (source: SPEC-0175 OB-3).
- [required] [OB-4] MUST verify realpath cwd containment against symlink escape (source: SPEC-0175 OB-4).
- [required] [OB-5] MUST enforce bounded timeout/output and validate optional `effect_class` (`read_only`/`writes_ignored`/`unknown`, missing means explicit `unknown` disclosure, invalid values rejected) and authorized caller descriptors, turning spawn/timeout/signal/max-buffer failures into explicit error/fail receipts (source: SPEC-0175 OB-5).
- [required] [OB-6] MUST document and test persistent/ignored mutation, change-and-restore limitation and non-sandbox behavior (source: SPEC-0175 OB-6).
- [required] [OB-7] MUST measure hashing latency/bytes without unsafe optimization (source: SPEC-0175 OB-7).
- [required] [OB-8] MUST NOT add a sandbox, new runtime dependency, packet schema migration, frozen artifact rewrite, review-gate/lineage changes, skill/runner/model/network/paid draw/policy/CI change or tag (source: SPEC-0175 OB-8).
- [suggested] [OB-9] SHOULD preserve existing packet consumers and deterministic model-free behavior (source: SPEC-0175 OB-9).
- [required] Cover exact path/NUL framing/order, read failures, subject/symlink/submodule/ignored/config/environment closure, realpath cwd containment, bounds/effect classes, mutation/non-sandbox tests and hashing cost evidence (source: SPEC-0175 Scope F0–F2).

## Entities

- [required] ReviewPacket, Subject, Observation, Evidence receipt, Producer, ignored snapshot, working-tree digest, reviewed subject digest, exact Git path/NUL framing, read error vs missing, symlink target, submodule/gitlink, ignored/generated config, environment/dependency identity, input closure, realpath cwd containment, check descriptor, optional effect class (`read_only`/`writes_ignored`/`unknown`), authorized command, timeout/output bound, subprocess failure, persistent vs change-and-restore mutation, non-sandbox boundary, hashing latency/bytes (source: SPEC-0175 Prompt Notes Entities).

## Approach

- [required] Inspect current collector/tests/CLI descriptors and packet consumers; freeze compatibility expectations; implement exact path/read/closure handling and realpath/bounds/effect-class validation; add temp-repo mutation/subprocess/escape tests and measurements; update docs/evidence; run gates/spec-check (source: SPEC-0175 Prompt Notes Approach).
- [suggested] SHOULD reuse existing `splitNul`/`ignoredSnapshot`/`workingTreeDigest`/`diffFiles`/`parseSpec`/`normalizeCheckDescriptors`/`reviewPolicyDigest`/`collectReviewPacket` behavior while preserving existing packet consumers and deterministic model-free behavior (source: SPEC-0175 OB-9).

## Structure

- [write] `scripts/lib/review-collector.mjs` (source: SPEC-0175 files)
- [write] `scripts/lib/review-collector.test.mjs` (source: SPEC-0175 files)
- [write] `scripts/lib/cli.test.mjs` (source: SPEC-0175 files)
- [write] `docs/analysis/evidence/collector-boundary.md` (source: SPEC-0175 files)
- [write] `docs/evals/evidence-collector-hardening.md` (source: SPEC-0175 files)
- [write] `docs/specs/active/SPEC-0175-collector-evidence-hardening.md` (source: SPEC-0175 files)
- [read] `backlog/tasks/task-198 - review-harden-collector-exact-paths-read-failures-fingerprints-and-effect-boundaries.md` (source: SPEC-0175 source docs)
- [read] `docs/glossary.md` (source: SPEC-0175 source docs)
- [read] `docs/architecture.md` (source: SPEC-0175 source docs)
- [read] `docs/decisions/ADR-0003-portable-review-gate.md` (source: SPEC-0175 source docs)
- [read] `docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md` (source: SPEC-0175 source docs)
- [read] `contracts/review/README.md` (source: SPEC-0175 source docs)
- [read] `docs/evals/review-packet-collector.md` (source: SPEC-0175 source docs)
- [read] `docs/evals/review-gate-integration.md` (source: SPEC-0175 source docs)
- [read] `docs/specs/active/SPEC-0126-review-packet-gate.md` (source: SPEC-0175 source docs)
- [read] `docs/specs/active/SPEC-0127-review-packet-collector.md` (source: SPEC-0175 source docs)

## Operations

- [required] Step 1 (test red): add temp-repo tests in `scripts/lib/review-collector.test.mjs` for whitespace/newline/Unicode exact Git paths and separator digest collisions, ENOENT vs unreadable/error/Git failures, symlink target/submodule/ignored/config/environment closure, realpath symlink-escape cwd, invalid `effect_class` and missing default unknown disclosure, bounds/effect-class validation, spawn error/timeout/signal/max-buffer/nonzero exit receipts, persistent tracked/untracked + ignored-relevant + change-and-restore mutations, and hashing latency/bytes measurement; run the test and see new tests fail before implementation. Update descriptor fixtures in `scripts/lib/cli.test.mjs` if required while preserving wrapper/collector parity. (source: SPEC-0175 AC-1–AC-3)
- [required] Step 2 (path/read/closure implementation): fix `splitNul`/ordering/framing and exact spec/diff/working-tree/ignored path handling; distinguish missing vs unreadable/error and fail closed/incomplete for required unreadable inputs; define/test symlink, submodule/gitlink, ignored/generated config, environment/dependency identity and conservative unknown-closure behavior. (source: SPEC-0175 Scope F0, AC-1)
- [required] Step 3 (cwd/bounds/effects): enforce realpath cwd containment against symlink escape; add optional `effect_class` field values `read_only`, `writes_ignored`, `unknown` with missing explicit `unknown` disclosure and invalid rejection; record normalized class in collection reasons/disclosures and descriptor/receipt inputs without changing v1 ReviewPacket `checks` schema; verify timeout/output bounds and explicit error/fail receipts for spawn/timeout/signal/max-buffer/nonzero failures; document/test non-sandbox and mutation/change-restore limits. (source: SPEC-0175 Scope F1, AC-2)
- [required] Step 4 (measurement/docs/evidence): measure reproducible hashing latency/bytes on temp repo, write `docs/analysis/evidence/collector-boundary.md` and `docs/evals/evidence-collector-hardening.md` with protocol/commands/results/host limits, update spec Results/status implemented. (source: SPEC-0175 Scope F2, AC-3)
- [required] Step 5 (verify): run all listed tests, `node --test scripts/lib/*.test.mjs`, `node scripts/check-evidence.mjs`, `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0175-collector-evidence-hardening.md --base HEAD~1`; confirm only 6 declared files change and existing packet/gate consumers/frozen fixtures remain compatible. (source: SPEC-0175 AC-3)

## Norms

- [required] Read-only collector boundary with explicit effects in entry point/adapters per `docs/architecture.md`; Node 24 ESM deterministic model-free; no sandbox/cryptographic claims; document limits honestly; commit locally with Conventional Commits, no push (source: SPEC-0175 Prompt Notes Norms).
- [suggested] SHOULD preserve existing packet consumers and deterministic model-free behavior (source: SPEC-0175 OB-9).

## Safeguards

- [required] Do not add OS/container sandbox, process isolation layer, syscall tracing, runner, mandatory environment provider or claim snapshotting prevents arbitrary side effects (source: SPEC-0175 Non-Goals).
- [required] Do not rewrite frozen review fixtures/E3 artifacts, historical runs or old evidence pages; no packet schema migration, #106 check-harness/architecture redesign, review-gate/evidence-contract/implementation-receipt/schema changes, new dependency/skill/runner/model/network/paid draw, policy/CI change or tag; preserve caller authority and no implicit command discovery (source: SPEC-0175 Non-Goals/Safeguards).
- [required] Do not change existing test expectations except where this spec's explicit effect-class/descriptor contract requires compatibility updates; restore temp repositories/files and clean up (source: SPEC-0175 Non-Goals/Safeguards).

## Verification

- [required] [AC-1] Verify exact whitespace/newline/Unicode paths, locale-independent ordering and unambiguous framing via tests for odd names/separator collisions; verify ENOENT vs unreadable/error/Git distinctions and required-input fail-closed/incomplete; verify symlink target/submodule/ignored config/environment identity semantics/closure and conservative broader-fresh-run/incomplete preservation (source: SPEC-0175 AC-1).
- [required] [AC-2] Verify realpath cwd symlink-escape rejection; timeout/output bounds, descriptor validation, optional `effect_class`/unknown default disclosure/invalid rejection and authorized-command contract; spawn error/timeout/signal/max-buffer/nonzero yields explicit error/fail receipts never pass; persistent relevant mutation is incomplete, ignored relevant mutation detected/disclosed/incomplete per closure, change-and-restore limitation tested/documented, no sandbox claim (source: SPEC-0175 AC-2).
- [required] [AC-3] Verify `docs/analysis/evidence/collector-boundary.md` and `docs/evals/evidence-collector-hardening.md` record protocol/exact commands/results/host limits/reproducible hashing latency/bytes without unsafe optimization; verify existing packet consumers, frozen fixtures/E3 and CLI compatibility; run listed tests, full lib tests, `check-evidence`, `spec-check`; confirm only 6 declared files change and update spec Results/status (source: SPEC-0175 AC-3).

Done when every acceptance criterion passes, listed gates are green with only declared files changed, and this spec's Results and status are updated.
