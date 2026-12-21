# Preview release runbook and checklist (human-gated)

Status: **V2.31.0 preview-release candidate runbook** (`SPEC-0215`; final
evidence refreshed by `SPEC-0219`) for the
`1.1.0-preview.1` package/`v1.1.0-preview.1` tag. This is an internal
maintainer checklist for a future human-approved preview tag and GitHub draft
Release. It does **not** create, move or push a tag, draft, publish or edit a
GitHub Release, trigger the release workflow, bump versions or change
`CHANGELOG.md`. It records no remote tag or release state and is not authority
by itself: every action that changes shared state needs explicit human approval
from the release owner.

The deterministic artifact contract, allowlist, commands and limits are in the
[release archive guide](release-archive.md). Model-free readiness evidence for
the candidate tree (archive digest, closure, dogfood journey, negative control
and timings) is in
[`docs/evals/preview-release-readiness.md`](../evals/preview-release-readiness.md).
The actual published `v1.1.0-preview.1` release record is in
[`docs/evals/preview-release-publication.md`](../evals/preview-release-publication.md).
Security posture and residual risk are in [`SECURITY.md`](../../SECURITY.md)
and the [threat model](../security/threat-model.md).

## Observed repository preconditions

Check these on the exact commit to be released; do not assume them from an
older checkout or from any unverified remote state:

- `package.json` identity: `"name": "agent-skills"`, `"version":
  "1.1.0-preview.1"`, `"private": true`, `"bin": { "peritia":
  "./bin/peritia.mjs" }`, `"engines": { "node": ">=24" }`, and exactly
  `"dependencies": { "commander": "15.1.0" }`. `package-lock.json` declares the
  same root name/version and lockfileVersion `3` with unchanged dependency
  closure.
- `CHANGELOG.md` has a matching non-empty `## [1.1.0-preview.1] — 2026-12-20`
  section (`Preview release candidate for V2.31.0`); the tag string to validate
  is `v1.1.0-preview.1`.
- Observed local tag state at preparation time: the pre-existing annotated tag
  `v1.0.0` resolves to commit `88f517c` (an ancestor of this tree's base), and
  `v1.1.0-preview.1` does not exist locally. This slice did not create, move,
  delete or push any tag and makes no claim about remote tags or releases; the
  pure `validate-tag` check only validates the `v1.1.0-preview.1` string
  against `package.json`/`CHANGELOG.md`.
- **Never move, delete, force-update or reuse the pre-existing `v1.0.0` tag**:
  it points at an older commit (`88f517c`) and is historical state, not this
  candidate. The candidate is a distinct `v1.1.0-preview.1` tag/version.
- The candidate keeps the existing dependency/lock closure, package scripts,
  release workflow, policy and schema. The SPEC-0218 review-gate repair changes
  the documented public review behavior and adds the bounded
  `scripts/lib/authority-json.mjs` public-CLI helper to the runtime allowlist;
  it does not change the archive format. `npm ci --ignore-scripts --no-audit
  --no-fund --offline` once per checkout installs the pinned tooling and the
  exact `commander@15.1.0` runtime closure; `node_modules/` is ignored and
  never committed.
- The worktree is clean and the diff contains only reviewed files. Write build
  and notes outputs only to an OS temporary directory outside the repo (for
  example `$RELEASE_DIR` below), not `dist/` which is not gitignored. Check
  GitHub tag/Release state yourself (human) before tag approval; this runbook
  asserts nothing about remote tags, branches or releases.
- Node 24+ is available (verified locally on Node `v24.22.3`, npm `11.19.1`).
  The archive builder/verifier and consumer smoke use Node built-ins only and
  require no network, npm install, model or paid draw at run time.
- The local candidate archive measured in the readiness evidence is built from
  the final candidate worktree as an untagged archive (no tag/commit source
  metadata). The later human-tagged release artifact is rebuilt by the
  workflow on the tagged commit with tag/commit source metadata, so its bytes
  and SHA-256 are expected to differ and are recorded only after that run.

## Preconditions and verification commands (model-free)

Run from the reviewed checkout root; record commit SHA, exact commands, exit
codes and key outputs as release evidence.

```sh
# 1. Pure local tag/package/CHANGELOG validation (does NOT create a tag)
node scripts/release-archive.mjs validate-tag --tag v1.1.0-preview.1 --json

# 2. Readiness gate (preconditions, archive build/verify/extract,
#    isolated extracted-artifact dogfood + negative control)
node --test scripts/lib/preview-release-readiness.test.mjs

# 3. Existing artifact/consumer/CLI contract gates (unmodified behavior)
node --test scripts/lib/release-archive.test.mjs
node --test scripts/lib/consumer-smoke.test.mjs
node scripts/check-consumer-smoke.mjs --json

# 4. Declared repository gates
npx tsc --noEmit
npm run --silent boundaries
node scripts/check-docs-assurance.mjs
node scripts/check-capability-transparency.mjs
node scripts/check-catalog.mjs
node scripts/check-evidence.mjs
node scripts/validate-skills.mjs --root skills
node scripts/eval.mjs check --root skills

# 5. Build the deterministic preview artifact from the reviewed commit into an
#    OS temp directory outside the repo (dist/ is not gitignored). Build only
#    on the human-approved candidate commit; never move or reuse v1.0.0.
RELEASE_DIR="$(mktemp -d "${TMPDIR:-/tmp}/peritia-preview-release.XXXXXX")"
echo "release output directory: $RELEASE_DIR"
node scripts/release-archive.mjs build \
  --tag v1.1.0-preview.1 \
  --source-commit "$(git rev-parse HEAD)" \
  --out "$RELEASE_DIR/peritia-v1.1.0-preview.1.tar.gz" \
  --notes "$RELEASE_DIR/RELEASE-NOTES.md" \
  --json

# 6. Verify checksum, manifest, allowlist/content security, tag/version/CHANGELOG
node scripts/release-archive.mjs verify \
  --archive "$RELEASE_DIR/peritia-v1.1.0-preview.1.tar.gz" \
  --tag v1.1.0-preview.1 \
  --json

# 7. Clean-consumer smoke against that explicit verified archive
node scripts/check-consumer-smoke.mjs \
  --archive "$RELEASE_DIR/peritia-v1.1.0-preview.1.tar.gz" \
  --json
```

Expected local signals: every command exits `0`; validation reports the
matching `agent-skills@1.1.0-preview.1` package and `CHANGELOG.md` section
(`findings: []`); the build produces `peritia-v1.1.0-preview.1.tar.gz`, its
external `.sha256` file and `RELEASE-NOTES.md` under `$RELEASE_DIR`; the
readiness dogfood extracts the archive and reports `peritia 1.1.0-preview.1`
for `--version`; verification reports `ok: true` with no findings; the smoke
exits `0` with isolated HOME unchanged and workspace cleaned. Record
archive bytes, SHA-256, manifest entry count and release-notes section, then
remove `$RELEASE_DIR` after evidence capture; confirm `git status --short`
remains clean. The exact local candidate archive facts for this slice are in
[`docs/evals/preview-release-readiness.md`](../evals/preview-release-readiness.md).

## Human approval gates (mandatory)

Do not let an agent or automation perform any action below. Stop and ask the
human release owner at each gate.

1. **Gate A — approve the release candidate.** A human reviews the commit,
   readiness/evidence page, archive SHA-256/checksum/notes, open release
   blockers and security limits. Only an approved commit and verified archive
   proceed. No tag has been created by this slice or runbook; no draft or
   publication exists.
2. **Gate B — approve tag creation and push.** After Gate A, a human must
   verify that the approved candidate tag `v1.1.0-preview.1` does not already
   exist locally or remotely and approve creating/pushing it. The pre-existing
   local `v1.0.0` tag resolves to `88f517c` and **must never be moved, deleted,
   force-updated or reused**; this slice makes no remote tag/Release state
   claim and created/moved/pushed no tag. If `v1.1.0-preview.1` already exists
   locally or remotely (or any intended tag exists), stop and investigate;
   never move, force-update, delete or re-push a tag without a separate human
   decision. Only after explicit Gate B approval (never by this slice), the
   human-approved placeholder commands are:

   ```sh
   git tag -a v1.1.0-preview.1 <approved-commit-sha> -m "Peritia 1.1.0-preview.1"
   git push origin v1.1.0-preview.1
   ```

   Pushing the tag triggers [`release.yml`](../../.github/workflows/release.yml),
   which validates the tag/package/CHANGELOG, builds/verifies
   `dist/peritia-v1.1.0-preview.1.tar.gz` and runs the smoke tests before
   uploading to a **draft** GitHub Release only.
3. **Gate C — approve draft Release contents.** The tag-triggered workflow (or,
   only after explicit approval, an equivalent manual `gh` draft flow) creates
   or updates a draft GitHub Release with the archive, `.sha256` and release
   notes (`--clobber` rerun safety); it refuses to modify an already-published
   Release and never auto-publishes. A human checks the draft assets, checksum
   `sha256sum`/`shasum -a 256` and notes against the verified tagged build. If
   the workflow does not run or fails, stop and investigate; do not publish a
   draft built from unverified/unapproved bytes. A manual fallback, only if
   approved, is `gh release create v1.1.0-preview.1 --draft --title
   "Peritia 1.1.0-preview.1" --notes-file "$RELEASE_DIR/RELEASE-NOTES.md"`
   followed by `gh release upload v1.1.0-preview.1
   "$RELEASE_DIR/peritia-v1.1.0-preview.1.tar.gz"
   "$RELEASE_DIR/peritia-v1.1.0-preview.1.tar.gz.sha256"`; never use
   `--publish`, `--draft=false`, tag creation/moves or version bumps in an
   automated step.
4. **Gate D — approve publication.** A human explicitly reviews and publishes
   the draft Release in the GitHub UI (or equivalent approved human action).
   Until that click, no published release artifact exists. No npm/registry
   package, installer, signing/PKI/attestation/SBOM or auto-publication is part
   of this flow.

## Rollback and withdrawal

- **Before tag push:** discard local `$RELEASE_DIR` artifacts, delete an
  un-pushed local `v1.1.0-preview.1` tag only with explicit approval if one was
  created manually, and fix the reviewed tree through normal review. Nothing
  public changed; the pre-existing local `v1.0.0` tag stays untouched.
- **Tag pushed, draft not published:** stop the release and do not publish the
  draft. A human may delete the draft Release in the GitHub UI; if the tag
  itself must be withdrawn, that remote tag deletion/rewrite is a separate
  human/admin decision with repository policy review — never force-push or
  move tags automatically, and never touch `v1.0.0`. Record the decision and
  evidence.
- **Published a wrong/unsupported release:** do not silently rewrite history,
  move tags or edit immutable release assets. A human withdraws/deprecates the
  release per repository policy (for example mark it released in error and
  publish a corrected follow-up release with new evidence), and records the
  withdrawal in the evidence/decision record. Consumers revert to the previous
  verified archive/checkout and, for project-local links, run
  `peritia activation rollback --project <dir> --json`; no global installer or
  background updater exists.
- **Artifact integrity concern:** stop using the archive; compare the
  downloaded `.sha256` with the expected digest and re-run
  `node scripts/release-archive.mjs verify --archive <path> --tag v1.1.0-preview.1`
  (or the approved tag) before use. Never extract or publish a
  tampered/unverified archive.

## Evidence to attach to the release record

- Exact reviewed commit SHA, branch/worktree and date, plus the approved
  package identity (`agent-skills@1.1.0-preview.1`) and matching `CHANGELOG.md`
  section.
- Command list with exit codes/counts and key outputs: readiness test,
  release-archive/consumer-smoke/CLI tests, typecheck, boundaries, docs/catalog/
  evidence/skills/eval gates and spec-check.
- Built artifact identity: filename, bytes, SHA-256, external checksum line,
  manifest entry count, source commit/tag, runtime closure (commander@15.1.0
  9-file closure; evidence-query script/library closure included) and release
  notes. Distinguish the local candidate archive measured before tagging from
  the human-tagged workflow artifact built on the approved commit.
- Dogfood journey evidence from the extracted archive under isolated
  HOME/project/temp and minimal PATH (version/help, capability list/show/
  doctor, init -> doctor -> activation plan, evidence status/list/show/explain/
  pending/context, standalone skill lint) and negative-control results.
- Timing samples with host/platform/Node/npm details and honest limits, as in
  [`docs/evals/preview-release-readiness.md`](../evals/preview-release-readiness.md).
- Once (and only if) observed: the live tag/workflow run URL, draft Release URL
  and human publication record. Until then, record them as unverified.

## What remains unverified

- No tag was created, moved or pushed and no GitHub Release was drafted,
  uploaded or published by this slice; the release workflow was not triggered.
  The pre-existing local `v1.0.0` tag at `88f517c` was not created or moved
  here, the candidate `v1.1.0-preview.1` tag does not exist locally, and no
  remote tag/Release state was verified. Live GitHub Actions execution, draft
  upload, token permissions and publication remain unobserved until a
  human-approved real run is recorded.
- The local candidate archive measured in
  [`docs/evals/preview-release-readiness.md`](../evals/preview-release-readiness.md)
  is not the later human-tagged release artifact: it is untagged, while the
  workflow rebuilds on the tagged commit with source tag/commit metadata. No
  claim is made that the later workflow artifact has the same bytes or SHA-256
  until it is built and recorded.
- GitHub admin protections (tag/release environment protection, rulesets,
  branch protection, least-privilege token policy, Dependabot/CodeQL/secret
  scanning) are human prerequisites and are not auto-configured or verified
  here.
- No external consumer trial, npm/registry publication, global installer,
  platform binary, signing/PKI/attestation/SBOM service or automatic update was
  performed; Linux/Windows local runs and cross-platform archive byte identity
  are not claimed. Offline smoke means network-free commands with npm/global
  tools absent from an isolated PATH, not an OS network namespace/sandbox.
- Credential/forbidden-content scanning is a high-confidence heuristic, not
  exhaustive DLP, and archive checksum/manifest integrity is not a signature
  against a compromised account or same-user process. Human review of the
  draft and publication remains required.
