---
spec: SPEC-0184
spec_sha: e4f8a6e1110a790770533ffc2a597e24416ee81af1b9c74a780f24c25d07e363
contract_sha: 8e98a266228230e5a46485a7104bfb74ae8956e7408e31267ce82e547e917b48
---

# Implementation Prompt: SPEC-0184 Portable release archive, clean-consumer smoke and artifact security verification

## Source Spec

- docs/specs/active/SPEC-0184-portable-release-archive-and-consumer-smoke.md

## Requirements

- [required] [OB-1] The implementation MUST implement a deterministic Node-builtins-only release archive builder/verifier in `scripts/lib/release-archive.mjs` + `scripts/release-archive.mjs` using an explicit documented runtime allowlist/exclusion set and normalized safe tar/gzip entries, with an in-archive manifest (formatVersion, package name/version, source metadata when validated, ordered paths/modes/sizes/SHA-256 digests, allowlist metadata) and external SHA-256 checksum/output (source: SPEC-0184 OB-1).
- [required] [OB-2] Rebuilding the same committed tree/version/options in the same environment MUST produce byte-identical archive bytes/identical manifest (source: SPEC-0184 OB-2).
- [required] [OB-3] Verification MUST fail closed (exit 0/1/2) on manifest/checksum/tamper/missing/extra entries, unsupported formatVersion, traversal/absolute/unsafe symlink or device entries, allowlist/forbidden content, or tag/package version/CHANGELOG mismatch without executing archive code or writing partial trusted output (source: SPEC-0184 OB-3).
- [required] [OB-4] It MUST add `scripts/check-consumer-smoke.mjs` and deterministic temp-fixture tests in `scripts/lib/release-archive.test.mjs` and `scripts/lib/consumer-smoke.test.mjs` proving safe extraction and clean consumer smoke from the extracted archive and a fresh checkout copy without `node_modules`/dev dependencies and with isolated HOME/project/temp dirs: public `peritia --version`/help/capability/doctor plus temp-project init -> doctor -> activation plan -> apply -> rollback, standalone skill copy, copy/symlink consumption, upgrade/rollback between temp extracted versions, and unsupported-format/version refusal (source: SPEC-0184 OB-4).
- [required] [OB-5] Assertions MUST check actual outputs/exits/state, cleanup and no global/user-project mutation (source: SPEC-0184 OB-5).
- [required] [OB-6] Negative tests MUST cover allowlist/no-forbidden files/credentials/private store/answer-key content, traversal/absolute/symlink/device entries, tamper/missing/extra entries, missing runtime file, unsupported format, tag/package/CHANGELOG mismatch, unsafe extraction and CLI failure propagation (source: SPEC-0184 OB-6).
- [required] [OB-7] It MUST add only the `release:check` script in `package.json`, preserve legacy scripts and make no dependency/lockfile changes; wire the consumer/release check as a required step in existing `.github/workflows/skills.yml` validate job without `continue-on-error`, and update `scripts/lib/check-catalog.mjs`/tests/`docs/evals/check-catalog.md` so catalog parity exits 0 and negative drift/missing-step/script fixtures still fail without executing checks or changing docs/pipeline policy (source: SPEC-0184 OB-7).
- [required] [OB-8] It MUST add a tag-triggered `v*` `.github/workflows/release.yml` draft-release workflow with top-level read-only permissions and job-scoped `contents: write` only for the release job, pinned immutable action SHAs with readable comments, Node 24 setup, fetch-depth 0, timeout/concurrency, no repository secrets/PR-fork triggers, tag/package/CHANGELOG verification, deterministic archive build/verify + artifact-security/consumer smoke on the tagged commit, and draft-only upload of archive/checksum/CHANGELOG notes using `GITHUB_TOKEN`/gh that never auto-publishes/auto-tags/bumps version and handles existing-draft reruns without touching published releases (source: SPEC-0184 OB-8).
- [required] [OB-9] Static workflow tests MUST assert these properties (source: SPEC-0184 OB-9).
- [required] [OB-10] Live publication MUST not be claimed unless genuinely observed (source: SPEC-0184 OB-10).
- [required] [OB-11] It MUST update `SECURITY.md`, `docs/security/threat-model.md`, `docs/guides/release-archive.md`, README/CONTRIBUTING/CLI and `docs/evals/release-archive.md` truthfully with archive consumption/verify/upgrade/rollback/support/draft workflow/human publish gate/admin limits and exact model-free commands/results/limits, without npm/registry/global installer/binary/typed-core/signing-PKI/attestation/published-artifact overclaims (source: SPEC-0184 OB-11).
- [required] [OB-12] It MUST NOT add dependencies/lockfile changes, npm/registry/global installers, binaries/typed-core replacement, signing/PKI/attestation/sandbox claims, auto-tag/version bump/auto-publish, repository secrets, PR/fork release triggers, auto-admin/ruleset/tag-protection changes, new CI jobs beyond the release workflow, docs/pipeline policy changes, eval harness/model/paid/network behavioral runs, skill edits, global/user-project mutations, tags during implementation, activation decomposition or frozen-artifact rewrite (source: SPEC-0184 OB-12).
- [suggested] [OB-13] It SHOULD keep scripts deterministic/model-free using Node builtins/direct argv (no shell/system tar), reuse existing CLI/smoke helpers, keep tests temp-dir/isolated-HOME/cleanup safe, and document release notes/commands/limits honestly (source: SPEC-0184 OB-13).
- [required] Cover deterministic archive model/builder/verifier/checksums, clean-consumer smoke and negative tests, mandatory CI/catalog wiring, tag-triggered draft release workflow and truthful docs/security/evidence (source: SPEC-0184 Scope F0–F3).

## Entities

- [required] release archive `.tar.gz`/declared format, runtime allowlist/exclusions, in-archive manifest (formatVersion/name/version/source metadata/entries/modes/sizes/SHA-256 digests), external checksum, deterministic rebuild, safe normalized tar/gzip entries (no traversal/absolute/symlink escape/device), tag `vX.Y.Z`/package version/CHANGELOG match, release-notes extraction, clean-consumer smoke (extracted archive/fresh checkout/no dev deps/isolated HOME/public peritia entrypoints/init-doctor-plan-apply-rollback/standalone skill copy/copy+symlink/upgrade+rollback/incompatible format), artifact-security negative fixtures (allowlist/forbidden/credentials/private store/answer keys/tamper/missing/extra entries), `release:check` script, check-catalog check ID/parity/required workflow step, `.github/workflows/release.yml` tag trigger/top-level read/job contents:write/pinned SHAs/timeout/concurrency/no secrets/no PR-fork/draft release/human publish/rerun safety, `GITHUB_TOKEN`/gh, SECURITY support channels preview checkout vs draft/published archive, admin prerequisites (tag/environment protection proposed not verified), no npm/registry/installer/binaries/typed-core/PKI/signing/attestation/sandbox/auto-publish claim, model-free evidence and honest observed-vs-unobserved publication state (source: SPEC-0184 Prompt Notes Entities).

## Approach

- [required] Read package.json/workflow/catalog/consumer CLI/tests/docs; define runtime allowlist/exclusions and archive/manifest format; write pure/archive/smoke negative tests first (red), implement Node-builtins archive/verify and consumer smoke, wire package/workflow/catalog docs; add release.yml and static workflow tests; update SECURITY/threat model/guide/docs/evidence/spec Results; run all gates; commit locally (source: SPEC-0184 Prompt Notes Approach).

## Structure

- [write] `scripts/lib/release-archive.mjs` (source: SPEC-0184 files)
- [write] `scripts/lib/release-archive.test.mjs` (source: SPEC-0184 files)
- [write] `scripts/release-archive.mjs` (source: SPEC-0184 files)
- [write] `scripts/check-consumer-smoke.mjs` (source: SPEC-0184 files)
- [write] `scripts/lib/consumer-smoke.test.mjs` (source: SPEC-0184 files)
- [write] `scripts/lib/check-catalog.mjs` (source: SPEC-0184 files)
- [write] `scripts/lib/check-catalog.test.mjs` (source: SPEC-0184 files)
- [write] `package.json` (source: SPEC-0184 files)
- [write] `.github/workflows/skills.yml` (source: SPEC-0184 files)
- [write] `.github/workflows/release.yml` (source: SPEC-0184 files)
- [write] `SECURITY.md` (source: SPEC-0184 files)
- [write] `docs/security/threat-model.md` (source: SPEC-0184 files)
- [write] `docs/guides/release-archive.md` (source: SPEC-0184 files)
- [write] `README.md` (source: SPEC-0184 files)
- [write] `CONTRIBUTING.md` (source: SPEC-0184 files)
- [write] `docs/cli.md` (source: SPEC-0184 files)
- [write] `docs/evals/check-catalog.md` (source: SPEC-0184 files)
- [write] `docs/evals/release-archive.md` (source: SPEC-0184 files)
- [write] `docs/specs/active/SPEC-0184-portable-release-archive-and-consumer-smoke.md` (source: SPEC-0184 files)
- [read] `docs/guides/getting-started.md` (source: SPEC-0184 source docs)
- [read] `CHANGELOG.md` (source: SPEC-0184 source docs)
- [read] `backlog/tasks/task-210 - release-portable-archive-clean-consumer-smoke-and-artifact-security-verification.md` (source: SPEC-0184 source docs)

## Operations

- [required] Step 1 (test red): write initial failing tests in `scripts/lib/release-archive.test.mjs` and `scripts/lib/consumer-smoke.test.mjs` for deterministic manifest/checksum/allowlist/exclusion/security/path/tamper/tag-version-CHANGELOG and consumer smoke/negative fixtures; run `node --test scripts/lib/release-archive.test.mjs scripts/lib/consumer-smoke.test.mjs` and see them fail before implementation. Inspect actual runtime entrypoints to finalize explicit allowlist/exclusions without including dev tooling/forbidden paths. (source: SPEC-0184 Scope F0–F1, AC-1–AC-2)
- [required] Step 2 (archive model/CLI): implement Node-builtins-only pure archive/manifest/checksum/allowlist/security/tar-gzip helpers + thin build/verify/tag/CHANGELOG/release-notes CLI in `scripts/lib/release-archive.mjs`/`scripts/release-archive.mjs`; verify deterministic byte-identical rebuild and fail-closed 0/1/2 without executing archive code/partial trusted output; run tests and see green. (source: SPEC-0184 Scope F0, AC-1)
- [required] Step 3 (consumer smoke): implement `scripts/check-consumer-smoke.mjs` with safe temp extraction, isolated HOME/project/temp paths, extracted-archive and fresh-checkout no-dev-deps smoke (public peritia version/help/capability/doctor, init->doctor->plan->apply->rollback, standalone skill copy, copy+symlink, upgrade/rollback temp versions, format-version refusal), actual output/exit/state assertions/cleanup/no global mutation; run tests green. (source: SPEC-0184 Scope F1, AC-2)
- [required] Step 4 (CI/catalog/release workflow): add only `release:check` in package.json; wire required consumer/release check into `.github/workflows/skills.yml` validate step; update `scripts/lib/check-catalog.mjs`/tests and `docs/evals/check-catalog.md` parity; add `.github/workflows/release.yml` tag-triggered draft-release workflow with permissions/pins/no-secrets/tag-version-CHANGELOG/archive+smoke/draft upload/rerun safety; add static workflow tests; run `node --test scripts/lib/check-catalog.test.mjs`, `node scripts/check-catalog.mjs`, `node scripts/check-consumer-smoke.mjs` and see green. (source: SPEC-0184 Scope F2, AC-3, AC-4)
- [required] Step 5 (docs/evidence/gates): update `SECURITY.md`, `docs/security/threat-model.md`, `docs/guides/release-archive.md`, `README.md`, `CONTRIBUTING.md`, `docs/cli.md`, `docs/evals/check-catalog.md`; create `docs/evals/release-archive.md` exact model-free commands/results/sizes/timings/limits/observed-vs-unobserved publication; update spec Results/status implemented. Run listed tests/tests full `node --test scripts/lib/*.test.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`, `node scripts/check-catalog.mjs`, `node scripts/check-evidence.mjs`, `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0184-portable-release-archive-and-consumer-smoke.md --base HEAD~1`; confirm `git diff --name-only HEAD~1` exactly 19 declared files; commit locally Conventional Commit, no push/tag/publish. (source: SPEC-0184 Scope F3, AC-5)

## Norms

- [required] Model-free deterministic Node builtins/direct argv, explicit allowlist/minimal-artifact principle, honest security/release claims (no npm/signing/PKI/auto-publish/published-appearance), pure/testable helpers and thin CLIs, architecture boundaries (`docs/architecture.md`), temp fixtures isolated/cleaned, Conventional Commit locally, no push/tag (source: SPEC-0184 Prompt Notes Norms).

## Safeguards

- [required] Never add dependencies/lockfile/secrets/credentials or publish outside draft release; never auto-tag/version bump/publish; never enable PR/fork triggers, write permissions outside release job, or admin/ruleset/tag-protection mutation; never include private eval store/answer keys/credentials/hidden state/node_modules/dev tooling in archive; never extract unsafe traversal/symlinks/absolute/device entries or execute archive code during verify; never mutate global/personal/user projects; keep temp files isolated/cleaned; never claim published artifact/signing/PKI/sandbox/admin verification not observed; do not change docs/pipeline policy, CLI behavior, eval harness or frozen artifacts; only 19 declared files (source: SPEC-0184 Non-Goals/Safeguards).

## Verification

- [required] [AC-1] Verify deterministic Node-builtins archive builder/verifier with explicit allowlist/manifest/checksum/normalized safe tar-gzip, tag/package/CHANGELOG validation, byte-identical same-environment rebuild and fail-closed 0/1/2 tamper/unsafe/forbidden tests; run `node --test scripts/lib/release-archive.test.mjs`. (source: SPEC-0184 AC-1)
- [required] [AC-2] Verify clean-consumer smoke from extracted archive and fresh checkout without `node_modules`/dev deps, isolated HOME/project/temp, public peritia version/help/capability/doctor + init/doctor/plan/apply/rollback/standalone/copy+symlink/upgrade-rollback/format refusal, actual outputs/exits/state/cleanup/no global mutation, positive+negative security/tamper/path/format/CLI tests; run `node --test scripts/lib/consumer-smoke.test.mjs` and `node scripts/check-consumer-smoke.mjs`. (source: SPEC-0184 AC-2)
- [required] [AC-3] Verify package adds only `release:check`, legacy scripts unchanged/no deps lockfile, mandatory validate workflow step without continue-on-error, catalog parity update current exit 0 and negative drift/missing-step fixtures fail; run `node --test scripts/lib/check-catalog.test.mjs` and `node scripts/check-catalog.mjs`. (source: SPEC-0184 AC-3)
- [required] [AC-4] Verify `.github/workflows/release.yml` tag trigger v*, top-level read/job contents:write only, pinned SHAs/comments, timeout/concurrency, no secrets/PR-fork triggers, tag/package/CHANGELOG + archive/smoke checks, draft-only upload with GITHUB_TOKEN/gh/no auto-publish/auto-tag/version bump, rerun safety, static tests and honest observed-state reporting; inspect workflow/tests and run release test suite. (source: SPEC-0184 AC-4)
- [required] [AC-5] Verify SECURITY/threat model/guide/README/CONTRIBUTING/CLI/evidence truthfulness and exact results/limits, no overclaims; only 19 declared files changed; run full `node --test scripts/lib/*.test.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`, `node scripts/check-catalog.mjs`, `node scripts/check-evidence.mjs` and `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0184-portable-release-archive-and-consumer-smoke.md --base HEAD~1`. (source: SPEC-0184 AC-5)

Done when every acceptance criterion passes, every listed gate is green with only the 19 declared files changed, and this spec's Results and status are updated.
