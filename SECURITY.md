# Security Policy

Peritia is a local-first, public-source engineering capability repository. It is
used from a local checkout today; there is no npm package, registry publication,
release tarball or installer yet (tracked by #71). The project's security posture
is intentionally proportionate: it documents what is verified, what is not, and
where residual risk remains (same-user hostile processes, no sandbox, no PKI or
attestation, and no verified GitHub admin settings).

Read the full [threat model and risk register](docs/security/threat-model.md) and
the model-free [security baseline evidence](docs/evals/security-baseline.md)
before reporting a known limitation as a vulnerability.

## Supported versions

| Version / channel | Status | Security support |
| --- | --- | --- |
| `main` / current unreleased checkout | Active development source preview | Best effort: fixes land on `main`. No backport branches. |
| Feature branches, preview snapshots and local worktrees | Unreleased work in progress | Not separately supported; use the latest `main`. |
| Historical Git tags (`v0.x`, `v1.0.0`, etc.) | Archived historical record of the V1 baseline | Not maintained for security fixes; no backports or patches. |
| Published package / registry version / release tarball / installer | **None exist** — distribution/installer is pending #71 | No release-artifact support claim is made. |

There are no LTS branches, security patch releases or supported binary
artifacts at this time. If you are unsure which checkout you run, report the
commit SHA and date from `git rev-parse HEAD`.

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

- Affected commit/branch and how you obtained the checkout (no published release
  version exists yet).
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
  classification and does not prove who ran a check on another host.
- **No storage trust uplift:** saved/indexed/bundled evidence is not
  authenticated by persistence (#117–#119 must preserve provenance/redaction;
  see the threat model).
- **CI workflow:** `.github/workflows/skills.yml` uses explicit top-level
  `permissions: contents: read`, SHA-pinned `actions/checkout` and
  `actions/setup-node` with readable version comments, `pull_request` (not
  `pull_request_target`), no repository secrets and no credential persistence.
- **Supply chain:** zero runtime dependencies; four exact-pinned devDependencies
  with a committed lockfile and `npm ci --ignore-scripts --no-audit --no-fund`;
  no dependency/advisory scanner is adopted and no clean scan is claimed. GitHub
  admin/scanner settings remain human follow-ups.
- **Publication/retention:** persisting, indexing or bundling evidence must not
  raise its provenance or drop redaction/retention constraints (#117–#119).
  Release artifacts are not published yet (#71).

## Verification and tests

- Workflow security validator and negative/positive tests:
  [`scripts/lib/workflow-security.mjs`](scripts/lib/workflow-security.mjs),
  [`scripts/lib/workflow-security.test.mjs`](scripts/lib/workflow-security.test.mjs)
  (run by `node --test scripts/lib/*.test.mjs`).
- Threat model, risk register, supply-chain policy and #117–#119 constraints:
  [`docs/security/threat-model.md`](docs/security/threat-model.md).
- Model-free commands, observed results, verified vs human admin items and
  residual risks: [`docs/evals/security-baseline.md`](docs/evals/security-baseline.md).
- Contributor guidance and general limitations:
  [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`README.md`](README.md#limitations).
