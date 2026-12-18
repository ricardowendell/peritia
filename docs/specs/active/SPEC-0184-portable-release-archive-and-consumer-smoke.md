---
id: SPEC-0184
title: Portable release archive, clean-consumer smoke and artifact security verification
status: implemented
priority: high
milestone: V2.25.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-210
profile: feature
created_at: 2026-12-18
updated_at: 2026-12-18
source_docs:
  - backlog/tasks/task-210 - release-portable-archive-clean-consumer-smoke-and-artifact-security-verification.md
  - https://github.com/ricardowendell/peritia/issues/71
  - https://github.com/ricardowendell/peritia/issues/110
  - https://github.com/ricardowendell/peritia/issues/111
  - https://github.com/ricardowendell/peritia/issues/116
  - SECURITY.md
  - docs/security/threat-model.md
  - docs/guides/getting-started.md
  - docs/cli.md
  - docs/evals/check-catalog.md
  - scripts/lib/check-catalog.mjs
  - package.json
  - .github/workflows/skills.yml
  - CHANGELOG.md
depends_on: []
blocks:
  - SPEC-0185-quality-attribute-baselines
files:
  - scripts/lib/release-archive.mjs
  - scripts/lib/release-archive.test.mjs
  - scripts/release-archive.mjs
  - scripts/check-consumer-smoke.mjs
  - scripts/lib/consumer-smoke.test.mjs
  - scripts/lib/check-catalog.mjs
  - scripts/lib/check-catalog.test.mjs
  - package.json
  - .github/workflows/skills.yml
  - .github/workflows/release.yml
  - SECURITY.md
  - docs/security/threat-model.md
  - docs/guides/release-archive.md
  - README.md
  - CONTRIBUTING.md
  - docs/cli.md
  - docs/evals/check-catalog.md
  - docs/evals/release-archive.md
  - docs/specs/active/SPEC-0184-portable-release-archive-and-consumer-smoke.md
tests:
  - node --test scripts/lib/release-archive.test.mjs
  - node --test scripts/lib/consumer-smoke.test.mjs
  - node scripts/check-consumer-smoke.mjs
  - node --test scripts/lib/check-catalog.test.mjs
  - node scripts/check-catalog.mjs
  - node --test scripts/lib/*.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-evidence.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0184-portable-release-archive-and-consumer-smoke.md
---

# SPEC-0184: Portable release archive, clean-consumer smoke and artifact security verification

> **V2.25.0 #71 first slice, coordinating #110 consumer smoke and #111
> release-artifact security.** Adds a deterministic model-free release archive
> builder/verifier from an explicit runtime allowlist, a clean-consumer smoke
> runner (extracted archive and fresh checkout without dev dependencies), artifact
> integrity/security negative fixtures, mandatory validate-job consumer smoke with
> check-catalog parity, and a tag-triggered workflow that builds/verifies and
> uploads a **draft** GitHub Release for human publication. No npm/registry/global
> installer, binaries/typed-core replacement, signing/PKI, secret, auto-tag/
> version bump, auto-publish, tag or new dependency.

## Purpose

Peritia currently runs from a Git checkout; there is no versioned portable
archive or clean-consumer smoke proving the public CLI/skills work outside the
development checkout, and #110/#111/#71 require an independently verified
consumer boundary and release-artifact checks before a public release can be
trusted. This bounded slice makes the release artifact construction reproducible
and reviewable, proves extracted/checkout consumption without dev dependencies,
and automates upload to a draft GitHub Release while preserving the human
publication gate.

## User Outcome

A maintainer runs one model-free release check locally or in mandatory CI and
gets a deterministic, allowlisted archive with manifest/checksums, exclusion and
artifact-security verification, and a passing clean-consumer smoke over the
extracted archive and fresh checkout (isolated HOME, no dev dependencies,
`peritia --version`/help, `init`/`doctor`/`plan`/`apply`/`rollback`, standalone
skill copy, symlink/copy consumption, upgrade/rollback and incompatible-format
refusal). Pushing a human-created release tag `vX.Y.Z` matching `package.json`
version and CHANGELOG section builds/verifies the same archive and uploads the
archive + checksums/notes to a **draft** GitHub Release; a human publishes it.
Docs/SECURITY/CLI/README/CONTRIBUTING explain archive consumption/verification/
support/upgrade/rollback and honest preview-vs-draft/published limits. No npm,
registry, global installer, signing/PKI/attestation or auto-publish is claimed.

## Scope

- **F0 — deterministic archive model, builder, verifier and checksums
  (`scripts/lib/release-archive.mjs`, `scripts/release-archive.mjs`).**
  - Pure/testable dependency-free release model using Node builtins only (no
    shell/system `tar`, model, network, runtime/dev dependencies): explicit
    runtime allowlist (declared top-level runtime roots such as `bin/`, `src/`,
    runtime `scripts/` excluding tests/dev tooling, `skills/`, `contracts/`,
    `skills.index.json`, `package.json`, `LICENSE`, `README.md`, `SECURITY.md`,
    `CHANGELOG.md` and docs genuinely required by the public CLI/skills) and
    explicit exclusions (`.git`, `node_modules`, dev tooling/lockfile unless
    proven required, tests/evals fixtures/answer keys, private eval store/`runs`,
    `backlog`, `.pdlc`, `.lane`, `.opencode`, credentials/secrets, hidden
    project state), with a documented rationale for each included root and a
    test proving every included runtime file resolves and forbidden files do
    not leak into the archive.
  - Deterministic archive format (normalized tar entries with stable sorted
    paths, modes/uid/gid/mtime, safe relative paths only, no traversal/absolute
    paths/unsafe symlinks/hardlinks/devices; deterministic gzip settings using
    Node builtins/version recorded) plus in-archive manifest
    (`formatVersion`, package name/version, source metadata such as commit/tag
    when resolved/validated, ordered entry paths/sizes/modes/SHA-256 digests,
    allowlist/exclusions metadata) and external SHA-256 checksum/verification
    output. Rebuilding the same committed tree/version/options twice yields
    byte-identical archive bytes (same environment) and identical manifest;
    verification fails closed without executing archive code on manifest/
    checksum/tamper/unsafe-entry/allowlist/version mismatch.
  - Thin CLI `scripts/release-archive.mjs`: deterministic build (`--out <path>`,
    optional explicit `--tag vX.Y.Z`/`--source-commit <40-hex>` validation,
    release-notes extraction from matching CHANGELOG section or equivalent
    declared output), verify (`--verify <archive>`/checksum/manifest) and
    deterministic concise text/JSON output; exit 0 valid, 1 verification/
    security/tag-version/CHANGELOG mismatch, 2 usage/read/parse error. No
    writes outside explicit output/temp paths, no repo/state mutation by
    verify, no shell/model/network. Tag/version validation: release tag
    `vX.Y.Z` must match `package.json` version and a corresponding
    CHANGELOG section; missing/mismatch fails before build/publish.
  - Artifact security verification covers allowlist/exclusion checks, secret/
    credential/private-store/answer-key-like content heuristics or explicit
    forbidden paths, path traversal/absolute/symlink/device entries, size/count
    sanity bounds, manifest/checksum tamper/missing/extra entries, unsupported
    formatVersion. Deterministic negative tests prove refusal with no partial
    trusted output; honest limits documented (heuristic scans are not a
    substitute for human security review; no signing/PKI/attestation claim).

- **F1 — clean-consumer smoke and artifact-security tests
  (`scripts/check-consumer-smoke.mjs`, `scripts/lib/release-archive.test.mjs`,
  `scripts/lib/consumer-smoke.test.mjs`).**
  - `scripts/check-consumer-smoke.mjs`: model-free runner using Node builtins/
    direct argv (no shell interpolation, no dev dependencies needed at consumer
    runtime) that builds or accepts an archive, extracts it safely into a fresh
    temp directory under an approved temp root, verifies manifest/checksum
    before use, and proves the extracted archive is self-contained without
    `node_modules`/dev tooling: `peritia --version`/`--help`, capability/doctor
    read-only commands, and temp-project `init` -> `doctor` -> `activation plan`
    -> `apply --plan-digest <digest> --yes` -> `rollback` sequence with isolated
    `HOME`/project, asserting actual exit codes/stdout/JSON and project/state
    files; standalone skill copy and extracted archive consumed via copy and
    symlink; no global/personal root mutation, no real user project touched;
    deterministic cleanup and clear failure diagnostics.
  - Fresh-checkout consumer mode: copy only committed/allowlisted runtime files
    (no `node_modules`/dev tooling) to a temp checkout and run the same public
    entrypoints/smoke using Node 24 without `npm ci`, proving the runtime path is
    independent of dev dependencies. Archive mode runs the same smoke from the
    extracted archive. Upgrade/rollback smoke uses two temp version/extraction
    directories (or explicit temp format/version fixtures) to prove
    extract/switch-to-newer, rollback-to-previous, preserved project/state, and
    refusal of unsupported/incompatible archive format/version without touching
    unmanaged/global paths; no global installer or background service.
  - Tests in `scripts/lib/release-archive.test.mjs` and
    `scripts/lib/consumer-smoke.test.mjs` cover positive deterministic rebuild/
    manifest/checksum/verify/smoke plus negative fixtures: allowlist violation/
    forbidden file/credential-like content/private store/answer key, traversal/
    absolute path/symlink escape/hardlink/device, manifest/checksum tamper/missing/
    extra entry, missing runtime file, unsupported format version, tag/package/
    CHANGELOG mismatch, failed/unsafe extraction, CLI failure/nonzero propagation,
    isolated HOME/project non-mutation. Tests use temp directories/fixtures only,
    never mutate repo/global/eval store; assertions check actual extracted files/
    outputs/state.

- **F2 — mandatory CI/catalog consumer smoke and tag-triggered draft release
  workflow (`package.json`, `.github/workflows/skills.yml`,
  `.github/workflows/release.yml`, `scripts/lib/check-catalog.mjs`,
  `scripts/lib/check-catalog.test.mjs`, `docs/evals/check-catalog.md`).**
  - `package.json`: add only `release:check` script (`node
    scripts/check-consumer-smoke.mjs` or declared equivalent) and preserve
    existing lint/selftest/typecheck/boundaries/check:catalog; no dependency/
    devDependency/lockfile changes.
  - `.github/workflows/skills.yml`: add the release/consumer-smoke check as a
    required step in the existing mandatory `validate` job after the required
    install/tests (no `continue-on-error`, no path filter, timeout/clear name);
    preserve all existing steps/permissions/pinned actions. Extend
    `scripts/lib/check-catalog.mjs` data/parity parsing as needed for the new
    check/package script/workflow step (same required semantics; no execution
    by validator), update `scripts/lib/check-catalog.test.mjs` and
    `docs/evals/check-catalog.md` accurately (new check count/profile/argv/
    intentional differences, negative parity coverage); `node
    scripts/check-catalog.mjs` exits 0 with no drift and negative fixtures
    prove missing required step/script still fails. No new CI jobs beyond the
    release workflow below, no docs/pipeline policy change, no rule/legacy
    script removal; full multi-job CI design/matrix/coverage/rulesets remain
    #110 follow-ups.
  - `.github/workflows/release.yml`: tag-triggered draft GitHub Release workflow
    on `v*` tags (optional manual dry-run only if it does not enable publish
    outside the draft gate), top-level `permissions: contents: read`, single
    release job with job-scoped `permissions: contents: write` only, pinned
    verified immutable action SHAs + readable version comments (same pinned
    checkout/setup-node SHAs or verified current docs), Node 24 setup,
    `fetch-depth: 0`, explicit timeout/concurrency, no repository secrets, no
    PR/fork triggers and no untrusted input interpolation. Steps: verify tag/
    package version/CHANGELOG match; build deterministic archive and checksum/
    manifest on the tagged commit; verify artifact-security/exclusions/tamper
    checks and run clean-consumer smoke release check on that commit; create/
    upload archive + checksum + notes from the matching CHANGELOG section to a
    **draft** GitHub Release using `GITHUB_TOKEN`/`gh` (or declared pinned
    non-custom mechanism), never auto-publish, never auto-tag/version bump, and
    make reruns safe for an existing draft without touching published releases.
    A human must review and publish the draft; workflow failure before upload
    blocks artifact creation. Static tests inspect the release workflow for
    trigger/permissions/pins/draft/no-secrets/no-continue-on-error protections
    and simulated step checks where practical; live tag publication is verified
    only if a real non-publishing workflow run/tag is observed, never claimed
    from static tests alone.

- **F3 — truthful docs, security policy and model-free evidence (`SECURITY.md`,
  `docs/security/threat-model.md`, `docs/guides/release-archive.md`,
  `README.md`, `CONTRIBUTING.md`, `docs/cli.md`,
  `docs/evals/release-archive.md`).**
  - `docs/guides/release-archive.md`: archive content/source/verify/checksum,
    extract/copy/symlink consumption, install/upgrade/rollback/version
    compatibility and unsupported-format refusal, supported Node/platforms,
    no npm/registry/global installer/login, release build/check commands, draft
    workflow human-publish gate and admin prerequisites (tag/release environment
    protection proposed, not auto-configured/verified), rollback/uninstall,
    troubleshooting/limits.
  - `SECURITY.md`: update current distribution/support wording truthfully —
    preview checkout + versioned archive/draft-release workflow now exists;
    published release artifacts only exist after human publication of a draft
    (no invented released artifact claim); checksum/manifest verification and
    draft human gate; no signing/PKI/attestation claim; historical tags support
    unchanged; human admin settings remain unverified follow-ups.
  - `docs/security/threat-model.md`: reconcile release boundary/risk mitigations
    with archive allowlist/scan/checksum/draft workflow/pinned read-write scope/
    no-secret posture, note residual risks (unsigned archive trust relies on
    GitHub + checksum comparison; heuristic scan limits; admin settings
    unverified; draft remains human gate); no sandbox/PKI overclaim.
  - `README.md`, `CONTRIBUTING.md`, `docs/cli.md`: accurate minimal availability/
    command/distribution/release-check statements (build/verify/consumer smoke
    available; draft release workflow gate; still no npm/registry/global
    installer/published artifact claim unless published); link the guide. Keep
    historical/roadmap prose truthful without doing #113/#115 redesign.
  - `docs/evals/release-archive.md`: exact model-free commands/results/limits,
    archive/manifest/checksum/reproducibility/security/exclusion/consumer-smoke/
    upgrade-rollback/negative-fixture outcomes, timings/sizes, static release-
    workflow checks, what was observed vs not (tag/publish not performed),
    residual limits. Update `docs/evals/check-catalog.md` for new check parity.

## Non-Goals

- No npm package publication, registry/package distribution, global installer,
  marketplace/native adapters (#70), binaries/platform executable builds,
  typed-core replacement (#71 selective replacement decision), auto-install
  service/background update, or publishing outside GitHub Releases.
- No signing/PKI/attestation/SBOM/provenance service claim, no new dependency/
  devDependency/lockfile change, no new scanner tool adoption, no CodeQL/
  Dependabot/secret-scanning/GitHub ruleset/tag-protection/environment admin
  change (human prerequisites documented, not mutated).
- No auto-tag, automatic version bump, auto-publish of a GitHub Release, no
  repository secrets, no PR/fork release trigger, no workflow that publishes
  from arbitrary untrusted input; draft upload only, human publish click.
- No new CI job beyond the release workflow; no full multi-job CI redesign/
  macOS matrix/coverage/lint ratchet/rulesets (#110 follow-ups), no change to
  `docs/pipeline.md`, existing validate permissions/actions or behavior,
  no eval harness/model/paid/network behavioral run, no skill edits, no global
  or real user project mutation, no tag during implementation, no policy/ADR/
  frozen-artifact rewrite or activation decomposition.

## Acceptance Criteria

1. `scripts/lib/release-archive.mjs` + `scripts/release-archive.mjs` implement a
   deterministic, allowlisted, Node-builtins-only archive builder/verifier with
   manifest (formatVersion/package name/version/source metadata/ordered entries/
   modes/sizes/SHA-256 digests), normalized safe tar/gzip and SHA-256 checksum,
   tag-vs-package-vs-CHANGELOG validation, deterministic byte-identical rebuild
   in the same environment, and fail-closed verify (0/1/2) on tamper/missing/
   extra entries/format mismatch/unsafe paths/symlink/device/forbidden content
   with no code execution or partial trusted output.
2. `scripts/check-consumer-smoke.mjs` runs model-free clean consumer smoke from
   the extracted archive and fresh checkout copy without `node_modules`/dev
   dependencies, isolated HOME/project/temp dirs: public `peritia --version`/
   help/capability/doctor and project `init`->`doctor`->`activation plan`->
   `apply`->`rollback`, standalone skill copy, copy/symlink consumption,
   upgrade/rollback between temp extracted versions and unsupported-format/
   version refusal; assertions check actual outputs/exits/state and cleanup, no
   global/user project mutation. Tests cover positive flows and all listed
   negative security/tamper/allowlist/path/format/CLI/extraction failures.
3. `package.json` adds only `release:check`, legacy scripts unchanged, no
   dependency/lockfile change; `.github/workflows/skills.yml` runs the consumer/
   release check as a required step in the existing validate job without
   `continue-on-error`; `scripts/lib/check-catalog.mjs`/tests and
   `docs/evals/check-catalog.md` remain accurate (new check registered, parity
   validator exit 0 on repo, negative drift/missing-step fixtures fail), with no
   docs/pipeline policy or legacy behavior change.
4. `.github/workflows/release.yml` is tag-triggered (`v*`), top-level read-only
   permissions with job-scoped `contents: write` only for the release job,
   pinned immutable action SHAs with readable comments, timeout/concurrency, no
   repository secrets/PR-fork triggers, verifies tag/package/CHANGELOG, builds/
   verifies archive/checksums/security/consumer smoke on the tagged commit and
   uploads archive + checksum + CHANGELOG notes only to a **draft** GitHub
   Release via `GITHUB_TOKEN`/gh, never auto-publishes/auto-tags/bumps version
   and is rerun-safe for an existing draft without touching published releases;
   static workflow tests assert these properties and genuinely observed vs
   unobserved live publication states are reported honestly.
5. `SECURITY.md`, `docs/security/threat-model.md`, `docs/guides/release-archive.md`,
   README/CONTRIBUTING/CLI and `docs/evals/release-archive.md` truthfully
   describe archive build/verify/consumption/upgrade/rollback/security/draft
   workflow/human publication gate/admin limits with no npm/PKI/signing/
   published-artifact overclaim; only the 19 declared files change; listed
   tests, full lib tests, `tsc --noEmit`, `boundaries`, `check-catalog`,
   `check-evidence` and `spec-check` pass.

## Open Questions

None.

## Prompt Notes

- Requirements: The implementation MUST implement a deterministic
  Node-builtins-only release archive builder/verifier in
  `scripts/lib/release-archive.mjs` + `scripts/release-archive.mjs` using an
  explicit documented runtime allowlist/exclusion set and normalized safe
  tar/gzip entries, with an in-archive manifest (formatVersion, package name/
  version, source metadata when validated, ordered paths/modes/sizes/SHA-256
  digests, allowlist metadata) and external SHA-256 checksum/output;
  rebuilding the same committed tree/version/options in the same environment
  MUST produce byte-identical archive bytes/identical manifest; verification
  MUST fail closed (exit 0/1/2) on manifest/checksum/tamper/missing/extra
  entries, unsupported formatVersion, traversal/absolute/unsafe symlink or
  device entries, allowlist/forbidden content, or tag/package version/CHANGELOG
  mismatch without executing archive code or writing partial trusted output.
  It MUST add `scripts/check-consumer-smoke.mjs` and deterministic temp-fixture
  tests in `scripts/lib/release-archive.test.mjs` and
  `scripts/lib/consumer-smoke.test.mjs` proving safe extraction and clean
  consumer smoke from the extracted archive and a fresh checkout copy without
  `node_modules`/dev dependencies and with isolated HOME/project/temp dirs:
  public `peritia --version`/help/capability/doctor plus temp-project init ->
  doctor -> activation plan -> apply -> rollback, standalone skill copy,
  copy/symlink consumption, upgrade/rollback between temp extracted versions,
  and unsupported-format/version refusal; assertions MUST check actual outputs/
  exits/state, cleanup and no global/user-project mutation, and negative tests
  MUST cover allowlist/no-forbidden files/credentials/private store/answer-key
  content, traversal/absolute/symlink/device entries, tamper/missing/extra
  entries, missing runtime file, unsupported format, tag/package/CHANGELOG
  mismatch, unsafe extraction and CLI failure propagation. It MUST add only
  the `release:check` script in `package.json`, preserve legacy scripts and make
  no dependency/lockfile changes; wire the consumer/release check as a required
  step in existing `.github/workflows/skills.yml` validate job without
  `continue-on-error`, and update `scripts/lib/check-catalog.mjs`/tests/
  `docs/evals/check-catalog.md` so catalog parity exits 0 and negative drift/
  missing-step/script fixtures still fail without executing checks or changing
  docs/pipeline policy. It MUST add a tag-triggered `v*`
  `.github/workflows/release.yml` draft-release workflow with top-level
  read-only permissions and job-scoped `contents: write` only for the release
  job, pinned immutable action SHAs with readable comments, Node 24 setup,
  fetch-depth 0, timeout/concurrency, no repository secrets/PR-fork triggers,
  tag/package/CHANGELOG verification, deterministic archive build/verify +
  artifact-security/consumer smoke on the tagged commit, and draft-only upload
  of archive/checksum/CHANGELOG notes using `GITHUB_TOKEN`/gh that never
  auto-publishes/auto-tags/bumps version and handles existing-draft reruns
  without touching published releases; static workflow tests MUST assert these
  properties and live publication MUST not be claimed unless genuinely observed.
  It MUST update `SECURITY.md`, `docs/security/threat-model.md`,
  `docs/guides/release-archive.md`, README/CONTRIBUTING/CLI and
  `docs/evals/release-archive.md` truthfully with archive consumption/verify/
  upgrade/rollback/support/draft workflow/human publish gate/admin limits and
  exact model-free commands/results/limits, without npm/registry/global
  installer/binary/typed-core/signing-PKI/attestation/published-artifact
  overclaims. It MUST NOT add dependencies/lockfile changes, npm/registry/
  global installers, binaries/typed-core replacement, signing/PKI/attestation/
  sandbox claims, auto-tag/version bump/auto-publish, repository secrets,
  PR/fork release triggers, auto-admin/ruleset/tag-protection changes, new CI
  jobs beyond the release workflow, docs/pipeline policy changes, eval harness/
  model/paid/network behavioral runs, skill edits, global/user-project
  mutations, tags during implementation, activation decomposition or frozen-
  artifact rewrite. It SHOULD keep scripts deterministic/model-free using Node
  builtins/direct argv (no shell/system tar), reuse existing CLI/smoke helpers,
  keep tests temp-dir/isolated-HOME/cleanup safe, and document release notes/
  commands/limits honestly.
- Entities: release archive `.tar.gz`/declared format, runtime allowlist/
  exclusions, in-archive manifest (formatVersion/name/version/source metadata/
  entries/modes/sizes/SHA-256 digests), external checksum, deterministic
  rebuild, safe normalized tar/gzip entries (no traversal/absolute/symlink
  escape/device), tag `vX.Y.Z`/package version/CHANGELOG match, release-notes
  extraction, clean-consumer smoke (extracted archive/fresh checkout/no dev
  deps/isolated HOME/public peritia entrypoints/init-doctor-plan-apply-rollback/
  standalone skill copy/copy+symlink/upgrade+rollback/incompatible format),
  artifact-security negative fixtures (allowlist/forbidden/credentials/private
  store/answer keys/tamper/missing/extra entries), `release:check` script,
  check-catalog check ID/parity/required workflow step, `.github/workflows/
  release.yml` tag trigger/top-level read/job contents:write/pinned SHAs/
  timeout/concurrency/no secrets/no PR-fork/draft release/human publish/rerun
  safety, `GITHUB_TOKEN`/gh, SECURITY support channels preview checkout vs
  draft/published archive, admin prerequisites (tag/environment protection
  proposed not verified), no npm/registry/installer/binaries/typed-core/PKI/
  signing/attestation/sandbox/auto-publish claim, model-free evidence and
  honest observed-vs-unobserved publication state.
- Approach: Read package.json/workflow/catalog/consumer CLI/tests/docs; define
  runtime allowlist/exclusions and archive/manifest format; write pure/archive/
  smoke negative tests first (red), implement Node-builtins archive/verify and
  consumer smoke, wire package/workflow/catalog docs; add release.yml and
  static workflow tests; update SECURITY/threat model/guide/docs/evidence/spec
  Results; run all gates; commit locally.
- Structure: `scripts/lib/release-archive.mjs`,
  `scripts/lib/release-archive.test.mjs`, `scripts/release-archive.mjs`,
  `scripts/check-consumer-smoke.mjs`,
  `scripts/lib/consumer-smoke.test.mjs`, `scripts/lib/check-catalog.mjs`,
  `scripts/lib/check-catalog.test.mjs`, `package.json`,
  `.github/workflows/skills.yml`, `.github/workflows/release.yml`,
  `SECURITY.md`, `docs/security/threat-model.md`,
  `docs/guides/release-archive.md`, `README.md`, `CONTRIBUTING.md`,
  `docs/cli.md`, `docs/evals/check-catalog.md`,
  `docs/evals/release-archive.md`, this spec. No changes to dependency/
  lockfile, docs/pipeline, existing validate permissions/actions/steps
  semantics, CLI behavior/flags/contracts, eval harness, skills, global roots,
  frozen artifacts or historical evidence.
- Operations: Step 1 red tests for archive determinism/manifest/checksum/
  allowlist/exclusions/security/path/tamper/tag-version and clean-consumer
  smoke/negative fixtures; inspect runtime file allowlist by running smoke.
  Step 2 implement pure + CLI release archive builder/verifier with Node
  builtins; verify red->green. Step 3 implement consumer smoke (archive +
  checkout, isolated temp/HOME, init/doctor/plan/apply/rollback/standalone/
  copy+symlink/upgrade-rollback/format refusal), see tests pass. Step 4 wire
  release:check package script + validate workflow required step + catalog
  module/tests/docs parity; implement release.yml draft workflow + static
  workflow tests. Step 5 update SECURITY/threat-model/guide/README/CONTRIBUTING/
  CLI/evidence/spec Results implemented; run listed gates and spec-check
  `--base HEAD~1`; confirm only 19 declared files changed; commit locally
  Conventional Commit; no push/tag/publish.
- Norms: Model-free deterministic Node builtins/direct argv, explicit
  allowlist/minimal-artifact principle, honest security/release claims (no
  npm/signing/PKI/auto-publish/published-appearance), pure/testable helpers and
  thin CLIs, architecture boundaries (`docs/architecture.md`), temp fixtures
  isolated/cleaned, Conventional Commit locally, no push/tag.
- Safeguards: Never add dependencies/lockfile/secrets/credentials or publish
  outside draft release; never auto-tag/version bump/publish; never enable
  PR/fork triggers, write permissions outside release job, or admin/ruleset/
  tag-protection mutation; never include private eval store/answer keys/
  credentials/hidden state/node_modules/dev tooling in archive; never extract
  unsafe traversal/symlinks/absolute/device entries or execute archive code
  during verify; never mutate global/personal/user projects; keep temp files
  isolated/cleaned; never claim published artifact/signing/PKI/sandbox/admin
  verification not observed; do not change docs/pipeline policy, CLI behavior,
  eval harness or frozen artifacts; only 19 declared files.
- Tests: deterministic archive rebuild byte-identical/manifest/checksum/tag-
  package-CHANGELOG; allowlist correctness & forbidden content/credential/
  private-store/answer-key negative; traversal/absolute/symlink/device/unsafe
  extraction; tamper/missing/extra entry/format mismatch/missing runtime file;
  verify CLI exit 0/1/2 no execution/writes; smoke from extracted archive/fresh
  checkout without node_modules/dev deps isolated HOME public peritia version/
  help/capability/doctor plus init-doctor-plan-apply-rollback/standalone skill
  copy/copy+symlink/upgrade-rollback/format-refusal actual outputs/exits/state/
  cleanup/no global mutation; negative CLI/extraction failures; catalog parity
  current/negative drift/missing required workflow step/script; static release
  workflow trigger/permissions/pins/no-secrets/draft/no-auto-publish/rerun
  checks; docs/evidence truthfulness; full lib tests, tsc, boundaries,
  check-catalog, check-evidence, spec-check.

## Results

Implemented locally in the `SPEC-0184` worktree on branch
`pdlc/SPEC-0184-portable-release-archive-and-consumer-smoke` (no push, tag or
publication). Model-free evidence with exact commands, sizes, timings, negative
fixtures, static workflow checks and observed-vs-unobserved limits is in
[`docs/evals/release-archive.md`](../../evals/release-archive.md); the
distribution/consumption guide is
[`docs/guides/release-archive.md`](../../guides/release-archive.md).

- **F0 archive model/builder/verifier:** `scripts/lib/release-archive.mjs` +
  `scripts/release-archive.mjs` implement fixed-header gzip and normalized ustar
  tar entries (sorted paths, regular files only, canonical modes `0644`/`0755`,
  uid/gid/mtime `0`), explicit canonical runtime allowlist/exclusions
  (`RUNTIME_ALLOWLIST`, `RUNTIME_EXCLUSIONS`, `RUNTIME_SCRIPT_FILES`,
  `RUNTIME_LIBRARY_FILES` explicit 37-module public-CLI import closure with no
  unreachable dev/release modules, `REQUIRED_RUNTIME_FILES`), in-archive
  `release-manifest.json` (`formatVersion: 1`, package name/version, source
  tag/commit/validated, ordered entry paths/modes/sizes/SHA-256 digests,
  allowlist metadata including library files), external `<archive>.sha256`
  checksum, bounded decompression (`maxOutputLength = 25,144,576`) plus
  in-parser entry-count/file-size/total-byte limits (manifest excluded from
  total bytes consistently in build/parse/verify), canonical-mode/sorted-
  order/fixed-gzip-header verification, tag/package/CHANGELOG validation,
  deterministic release-notes extraction, fail-closed verify (`0`/`1`/`2`, no
  archive code execution/partial output) and safe verify-before-write
  extraction. Observed re-review-corrected-worktree build (explicit
  `--source-commit 736b5b6…`): 217 entries (+manifest), `555456` archive bytes,
  `2207744` tar bytes, SHA-256
  `35d640498904eebd81474bcdd6c308041d8296df64eedf0829b20dd03532c748`;
  same-environment rebuild byte-identical and notes identical. Negative fixtures
  cover credential-like content, forbidden answer-key/private-store/allowlist
  paths, missing runtime file, checksum/manifest/entry tamper/missing/extra,
  unsupported formatVersion, tag/package/CHANGELOG mismatch, traversal/
  absolute/symlink/hardlink/device entries, non-canonical modes, unsorted tar
  entries, altered gzip headers, decompression/parser limits, `maxEntries`
  manifest-slot boundary, CLI extract positive/negative/parse-error coverage and
  existing-destination refusal without partial output.
- **F1 clean-consumer smoke/security tests:** `scripts/check-consumer-smoke.mjs`
  builds/accepts a verified archive, safely extracts to a fresh temp directory,
  and runs isolated-HOME/project/temp smoke from the extracted archive and a
  fresh runtime-only checkout copy without `node_modules`/`.git`/`backlog`/
  `evals`: `peritia --version`/`--help`, `capability list`/`doctor`, temp-project
  `init` -> `doctor` -> `activation plan` -> `apply --plan-digest <digest>
  --yes --created-at ...` -> `rollback`, standalone skill copy + `skill lint`/
  `capability show`, archive copy/symlink and skill symlink consumption,
  two-version (`1.0.0`/temp `1.0.1`) upgrade/rollback preserving project/profile/
  sentinel, unsupported `formatVersion: 999` refusal with no extraction output,
  isolated HOME snapshot unchanged and temp cleanup in `finally`.
  `scripts/lib/release-archive.test.mjs` (14 tests) and
  `scripts/lib/consumer-smoke.test.mjs` (5 tests) pass, including smoke exit 7
  propagation and failure cleanup.
- **F2 CI/catalog/release workflow:** `package.json` adds only
  `"release:check": "node scripts/check-consumer-smoke.mjs"` (no dependency/
  lockfile change); `.github/workflows/skills.yml` adds the mandatory named
  `node scripts/check-consumer-smoke.mjs` validate step without
  `continue-on-error` and preserves existing steps/permissions/pins;
  `scripts/lib/check-catalog.mjs`/tests and `docs/evals/check-catalog.md` register
  `release-check`/`release:check`/workflow step (catalog exits 0 with 14 checks,
  4 profiles, 7 intentional differences; new negative drift/missing-step/script
  tests pass). `.github/workflows/release.yml` is `v*` tag-triggered only,
  top-level read with job-scoped `contents: write`, pinned immutable checkout/
  setup-node SHAs with comments, Node 24, `fetch-depth: 0`, timeout/concurrency,
  no secrets/PR/fork triggers/untrusted run interpolation, verifies tag/package/
  CHANGELOG + archive/security/tests + clean-consumer smoke, and uploads
  archive/checksum/CHANGELOG notes only to a **draft** GitHub Release via
  `gh`/`GITHUB_TOKEN` (draft create/update, `--clobber` rerun safety, refuses
  published releases, never auto-publishes/auto-tags/bumps versions). Static
  tests inspect these properties and negative mutations.
- **F3 docs/evidence:** updated `SECURITY.md`, `docs/security/threat-model.md`,
  `docs/guides/release-archive.md`, `README.md`, `CONTRIBUTING.md`,
  `docs/cli.md`, `docs/evals/check-catalog.md` and created
  `docs/evals/release-archive.md` with exact model-free commands/results/
  sizes/timings/negative tests/static workflow checks and honest
  observed-vs-unobserved publication limits. No npm/registry/global installer/
  binary/typed-core replacement/signing-PKI/attestation/sandbox/auto-publish/
  published-artifact claim; tag/environment/ruleset/admin settings remain
  unverified human prerequisites.

Review corrections after the first `a67e14a` commit (covered by the follow-up
local commit): replaced the `scripts/lib/**` wildcard with the explicit
`RUNTIME_LIBRARY_FILES` 37-module import closure and a closure/no-unreachable
regression test; bounded gzip decompression with explicit `maxOutputLength`
and enforced entry count/file/total limits while parsing with negative bomb/
limit tests; enforced canonical `0644`/`0755` modes, strictly sorted tar entry
order and the fixed gzip header with negative tests; separated gzip/tar parse
errors (exit `2`) from verification/security failures (exit `1`) and added CLI
junk/malformed parse exit tests; added CLI `extract` positive/negative tests
(valid extraction, existing destination, tampered/unsafe archive, parse errors,
no partial/outside writes); reserved the manifest slot so source entries cap at
3999 and total entries at 4000 with a boundary test; corrected the stale
`docs/evals/check-catalog.md` honest-limits workflow note; updated guide/
evidence/spec counts, sizes and hash. Second re-review correction: aligned all
documented decompression-bound claims to the actual exported
`MAX_DECOMPRESSED_BYTES = 25,144,576` (`20,000,000 + 4000 * 1024 + 1,048,576`)
and added a regression test deriving the constant/formula and asserting every
documented number; excluded the in-archive manifest from `maxTotalBytes`
consistently in parser/build/verify and added a total-byte boundary test
(source at exactly 20,000,000 bytes builds/parses/verifies; one more byte fails)
plus the in-memory manifest-exclusion case.

Gates run locally on macOS arm64 Node `v24.22.3` (pinned dev tooling installed
with `npm ci --ignore-scripts --no-audit --no-fund`; no dependency/lockfile
change): `node --test scripts/lib/release-archive.test.mjs` — 14 pass, 0 fail;
`node --test scripts/lib/consumer-smoke.test.mjs` — 5 pass, 0 fail;
`node scripts/check-consumer-smoke.mjs` — exit 0 (`checks 15`, isolated HOME
unchanged, workspace cleaned); `node --test scripts/lib/check-catalog.test.mjs`
— 11 pass, 0 fail; `node scripts/check-catalog.mjs` — exit 0 (14 checks);
`npx tsc --noEmit` — exit 0 (`TypeScript: No errors found`); `npm run --silent
boundaries` — exit 0 (127 modules, 380 dependencies cruised, no violations);
`node --test scripts/lib/*.test.mjs` — 528 pass, 0 fail;
`node scripts/check-evidence.mjs` — 6 documents, 0 errors, 0 warnings;
`node scripts/spec-check.mjs --spec
docs/specs/active/SPEC-0184-portable-release-archive-and-consumer-smoke.md
--base HEAD~1` and `--base 6e5eb05` — contract holds. Only the 19 declared
files changed vs base `6e5eb05`. Live tag/workflow run/draft upload/publication
and GitHub admin/ruleset/environment protection were not observed and are not
claimed; no push/tag/publish occurred.
