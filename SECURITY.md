# Security Policy

Peritia is a local-first, public-source engineering capability repository. It is
used from a local checkout today, and a preview deterministic release-archive
builder/verifier plus a tag-triggered **draft** GitHub Release workflow now
exist (SPEC-0184; #71 first slice). There is still no npm package, registry
publication, global installer, binary distribution, signing/PKI/attestation
service or published release artifact claimed by this slice; a release artifact
exists publicly only after a human publishes a draft GitHub Release (not
observed here). The project's security posture is intentionally proportionate:
it documents what is verified, what is not, and where residual risk remains
(same-user hostile processes, no sandbox, no PKI or attestation, no signature
or attestation service, heuristic archive scans and unverified GitHub admin
settings).

Read the full [threat model and risk register](docs/security/threat-model.md),
the model-free [security baseline evidence](docs/evals/security-baseline.md),
the [dependency baseline evidence](docs/evals/dependency-security-baseline.md)
and the [release archive guide](docs/guides/release-archive.md) /
[release archive evidence](docs/evals/release-archive.md) before reporting a
known limitation as a vulnerability.

## Supported versions

| Version / channel | Status | Security support |
| --- | --- | --- |
| `main` / current unreleased checkout | Active development source preview | Best effort: fixes land on `main`. No backport branches. |
| Feature branches, preview snapshots and local worktrees | Unreleased work in progress | Not separately supported; use the latest `main`. |
| Locally built/verified release archive (`scripts/release-archive.mjs`) | Preview / draft-workflow artifact only (checksum + manifest + allowlist verification; no live tag or publication observed) | Best effort on `main`; verify checksum/manifest before extraction. Unsigned; heuristic content scan is not a substitute for human review or signature/PKI. |
| Draft / human-published GitHub Release archive | Draft exists only when the workflow runs; publication requires a human review/publication gate | Published release artifacts are not claimed available today; if a human publishes a draft later, treat it as an unsigned artifact and compare its SHA-256 checksum and manifest. |
| Historical Git tags (`v0.x`, `v1.0.0`, etc.) | Archived historical record of the V1 baseline | Not maintained for security fixes; no backports or patches. |
| Published package / registry version / global installer / binary distribution | **None exist** — npm/registry/installer/binaries remain pending #71 | No registry/installer support claim is made. |

There are no LTS branches, security patch releases, signed artifacts or
supported binary artifacts at this time. The release workflow runs only on
human-created `v*` tags with top-level read-only permissions and single-job
`contents: write`; it never auto-publishes, auto-tags or bumps versions. If you
are unsure which checkout you run, report the commit SHA and date from
`git rev-parse HEAD`.

## Reporting a vulnerability

**Do not open a public issue with vulnerability details, secrets, credentials,
private paths or exploit steps.** Feature requests and ordinary bugs are handled
through normal GitHub issues; security reports use a separate route.

### Private disclosure route (not yet verified)

This repository does **not** publish a security email address or `security.txt`,
and none is invented here. GitHub's private vulnerability reporting / Security
Advisories feature is the preferred private channel **if it is enabled** for
this repository:

1. Open the repository's **Security** tab on GitHub and look for **Report a
   vulnerability** (or the repository's private vulnerability reporting form).
2. Send the report privately there with affected commit, impact, minimal
   reproduction and suggested fix if available.

**Verification blocker:** whether private vulnerability reporting is enabled is a
GitHub repository setting that cannot be verified from repository files; this
baseline slice did not change or query GitHub admin settings, and it makes no
claim that the private form is available. If the Security tab does not offer a
private report form, use the maintainer route below.

### Documented maintainer route (when private reporting is unavailable)

The repository owner is `ricardowendell` on GitHub
(https://github.com/ricardowendell), the maintainer identity recorded by this
repository's Git remote. If the private report form is unavailable:

1. Open a normal GitHub issue containing **only** a request for a private
   coordination channel — no vulnerability details, reproduction steps, secrets
   or personal data.
2. The maintainer will arrange a private channel through GitHub and follow up
   there.

There is no published security email contact; do not guess or send sensitive
material to an unverified address.

### What to include

- Affected commit/branch and how you obtained the checkout or preview archive
  (no published release artifact is claimed available yet; if you used a local
  or draft archive, include its checksum and `release-manifest.json`
  `source.tag`/`commit`, never credentials).
- The asset/entrypoint affected and the realistic threat assumed (see the
  [threat model](docs/security/threat-model.md) for assets, actors, entrypoints
  and the trust boundary).
- Minimal reproduction or reasoning, expected vs observed result, and impact.
- Suggested mitigation if you have one; keep credentials, real user data and
  third-party personal information out of reports, fixtures and logs.

## Triage expectations

This is a solo-maintained project with best-effort support; there is no SLA,
24/7 response, security team or bug bounty. Realistic expectations:

- The maintainer acknowledges a report when available and assesses impact and
  reachability in the context of the documented threat model.
- Fixes, tests and coordinated disclosure are prepared before public details
  are shared; there is no guaranteed timeline or embargo length.
- Some reports may be accepted residual risks explicitly documented in the
  threat model, such as a same-user malicious process editing local files or
  invoking local adapters, lack of a sandbox, lack of PKI/signatures/attestation,
  and unverified GitHub administration settings (branch protection, rulesets,
  Dependabot, CodeQL, secret scanning, private reporting availability).
- Reports about unsupported historical tags, preview snapshots, third-party
  skills installed outside this repository, or the model provider's service are
  out of scope for repository fixes; the maintainer may still advise on the
  documented boundary.

## Security model and known limitations (summary)

- **Authority vs evidence:** caller authority and fresh local observation are
  separate from packet/fixture claims (ADR-0009). A producer allowlist is not
  authentication; packet-embedded receipts are claims, not observed execution.
- **Same-user hostile process:** no defense exists against another process with
  the same filesystem/process permissions; it can edit files, symlinks, git
  state, policy or invoke the adapter.
- **No sandbox:** scripts, checks and caller-authorized collector commands run
  as ordinary user processes. Effect classes are labels, not isolation.
- **No PKI / signatures / attestation:** provenance is process-local handover
  classification and does not prove who ran a check on another host. The
  preview release archive's SHA-256 checksum and manifest provide integrity
  against accidental corruption/tampering relative to a trusted source, not a
  cryptographic signature or attestation; heuristic credential/path/allowlist
  scans are not exhaustive and remain a human review gate.
- **No storage trust uplift:** saved/indexed/bundled evidence is not
  authenticated by persistence (#117–#119 must preserve provenance/redaction;
  see the threat model).
- **CI workflow:** `.github/workflows/skills.yml` uses explicit top-level
  `permissions: contents: read`, SHA-pinned `actions/checkout` and
  `actions/setup-node` with readable version comments, `pull_request` (not
  `pull_request_target`), no repository secrets and no credential persistence.
  Three parallel Linux `static`/`tests`/`release` work jobs on pinned
  `ubuntu-24.04`/Node 24 run every mandatory command once without
  `continue-on-error`, behind one fail-closed `validate` aggregate. The
  `static` job includes `npm run security:deps` (offline dependency/lockfile
  policy baseline), `npm run lint:code`, `npm run boundaries`, `npm run
  typecheck`, catalog/docs assurance/corpus/PR-spec/sensor checks; the
  `release` job runs the model-free `release:check` consumer smoke.
- **Draft release workflow:** `.github/workflows/release.yml` is tag-triggered
  (`v*`) only, with top-level `permissions: contents: read` and job-scoped
  `contents: write` only for the single release job, SHA-pinned
  `actions/checkout`/`actions/setup-node` with version comments, Node 24,
  `fetch-depth: 0`, timeout/concurrency, no repository secrets, no PR/fork
  triggers and no untrusted run-script interpolation. It verifies tag/package/
  CHANGELOG, builds/verifies the deterministic archive/checksum and runs
  security/consumer smoke before uploading only a **draft** GitHub Release
  with the job token/`gh`; it never auto-publishes, auto-tags or bumps a
  version, refuses to modify published releases and uses `--clobber` for safe
  draft reruns. A human publishes the draft. Admin protection settings (tag/
  release environment protection, rulesets, Dependabot/CodeQL/secret scanning)
  are proposed/unverified human follow-ups, not auto-configured here.
- **Supply chain:** one exact-pinned runtime dependency `commander@15.1.0`
  (MIT, Node `>=22.12.0`, zero transitive runtime dependencies, lockfile
  integrity, confined to `src/cli/**` by dependency-cruiser
  `cli-library-confinement` and ADR-0011) plus eight exact-pinned devDependencies
  (including dev-only property/mutation tooling `fast-check@5.0.1`/`pure-rand@8.4.2`
  and evaluation-only `@stryker-mutator/core@10.2.0`, and dev-only lint-only
  `oxlint@1.98.0`/`oxlint-tsgolint@7.1.2000`) with a committed lockfile and
  `npm ci --ignore-scripts --no-audit --no-fund`. The offline, model-free
  fail-closed baseline gate `npm run security:deps`
  (`scripts/check-dependency-baseline.mjs`) validates exact root runtime/dev
  pins, lockfileVersion 3 and root name/version/dependency parity, HTTPS
  registry resolved URLs with `sha512-` integrity and non-empty permissive
  licenses for all 297 non-root lock entries, the exact `commander@15.1.0`
  runtime allowlist closure as non-dev with matching archive metadata, every
  other entry as dev-only, and an explicit `hasInstallScript` allowlist
  (`@swc/core` only); it is mandatory in the Linux `static` CI job and catalog.
  The release archive builder/verifier uses Node built-ins only and ships only
  the allowlisted commander runtime closure (`package.json`, `index.js`,
  `lib/*.js`, `LICENSE`) with pinned license/integrity/provenance metadata; no
  other node_modules or dev dependency is copied. No dependency/advisory
  scanner, SBOM generator or signing/PKI/attestation tool is adopted and no
  clean scan or network guarantee is claimed; the offline gate is a policy
  check, not a vulnerability scan. The bounded observed advisory snapshot in
  [`docs/evals/dependency-security-baseline.md`](docs/evals/dependency-security-baseline.md)
  is point-in-time and currently records 4 moderate advisories in the
  evaluation-only `@stryker-mutator/core` dev closure (0 low/high/critical; no
  runtime `commander` entry named) — it is not a clean bill of health and may
  change. The archive is unsigned and registry/network compromise during
  `npm ci` plus maintenance trust remain residual risks. Updating Commander is
  a human-gated exact-pin bump (or rollback) with the frozen CLI contract,
  confinement, archive and smoke tests re-run; fixes for the observed dev-only
  advisories require separate human review because this slice adds no
  dependency/lockfile change. GitHub admin/scanner settings remain human
  follow-ups and unverified.
- **Publication/retention:** persisting, indexing or bundling evidence must not
  raise its provenance or drop redaction/retention constraints (#117–#119).
  Release publication remains human-gated: no artifact is published by CI and
  no live tag/workflow/publication is observed in the SPEC-0184 preview slice;
  the runtime allowlist excludes private eval store/run directories, answer
  keys, credentials and project/Git state. Residual risk: unsigned archives,
  heuristic scans, unverified admin settings and same-user tampering remain.

## Verification and tests

- Workflow security validator and negative/positive tests:
  [`scripts/lib/workflow-security.mjs`](scripts/lib/workflow-security.mjs),
  [`scripts/lib/workflow-security.test.mjs`](scripts/lib/workflow-security.test.mjs)
  (run by `node --test scripts/lib/*.test.mjs`).
- Offline dependency/lockfile policy baseline and bounded advisory/source
  snapshot: [`scripts/check-dependency-baseline.mjs`](scripts/check-dependency-baseline.mjs),
  [`scripts/lib/dependency-baseline.test.mjs`](scripts/lib/dependency-baseline.test.mjs)
  (`npm run security:deps`, `node --test scripts/lib/dependency-baseline.test.mjs`)
  and [`docs/evals/dependency-security-baseline.md`](docs/evals/dependency-security-baseline.md).
- Release archive/security/consumer smoke and static draft-workflow checks:
  [`scripts/lib/release-archive.test.mjs`](scripts/lib/release-archive.test.mjs),
  [`scripts/lib/consumer-smoke.test.mjs`](scripts/lib/consumer-smoke.test.mjs),
  [`docs/guides/release-archive.md`](docs/guides/release-archive.md) and
  [`docs/evals/release-archive.md`](docs/evals/release-archive.md).
- Commander CLI pilot/confinement tests:
  [`scripts/lib/cli-pilot.test.mjs`](scripts/lib/cli-pilot.test.mjs),
  [`scripts/lib/cli-contract.test.mjs`](scripts/lib/cli-contract.test.mjs) and
  [`docs/evals/cli-commander-pilot.md`](docs/evals/cli-commander-pilot.md).
- Threat model, risk register, supply-chain policy and #117–#119 constraints:
  [`docs/security/threat-model.md`](docs/security/threat-model.md).
- Model-free commands, observed results, verified vs human admin items and
  residual risks: [`docs/evals/security-baseline.md`](docs/evals/security-baseline.md).
- Contributor guidance and general limitations:
  [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`README.md`](README.md#limitations).
