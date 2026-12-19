# Support

Peritia is a local-first, public-source project maintained on a best-effort
basis by a solo maintainer. There is no support team, paid support plan,
guaranteed response time, SLA, security team or bug bounty. Please use the
public GitHub routes below and keep expectations proportionate.

## Where to get help

All support happens through the repository's GitHub issues
(<https://github.com/ricardowendell/peritia/issues>) using the issue templates
in [`.github/ISSUE_TEMPLATE/`](.github/ISSUE_TEMPLATE/bug_report.md). No private
email, chat channel or external support service is published or required.

- **Usage, how-to and questions:** open an issue with the
  [docs feedback template](.github/ISSUE_TEMPLATE/docs_feedback.md) if the
  documentation is unclear, or a
  [bug report](.github/ISSUE_TEMPLATE/bug_report.md) if a documented behavior is
  broken. First check the [README](README.md), the
  [getting-started guide](docs/guides/getting-started.md),
  [`docs/README.md`](docs/README.md), [`docs/cli.md`](docs/cli.md),
  [`docs/capabilities.md`](docs/capabilities.md) and
  [`docs/evals/coverage.md`](docs/evals/coverage.md).
- **Bugs:** use the [bug report template](.github/ISSUE_TEMPLATE/bug_report.md)
  and include the version/commit, OS, Node and host, exact command,
  expected/actual result, a sanitized minimal reproduction, and logs/exits/file
  effects where relevant. Never include secrets, credentials, raw sessions,
  personal data or private paths; sanitize reproduction data with synthetic
  values only.
- **Feature or architecture proposals:** use the
  [proposal template](.github/ISSUE_TEMPLATE/feature_or_architecture_proposal.md).
  Substantial architecture, security or public-contract changes need design
  discussion and an ADR proposal under
  [`docs/decisions/`](docs/decisions/README.md) plus independent review; a small
  fix does not. A proposal is not an implementation or merge entitlement.
- **Documentation feedback:** use the
  [docs feedback template](.github/ISSUE_TEMPLATE/docs_feedback.md) with the
  location, confusing/incorrect claim, suggested correction and any evidence or
  link.
- **Vulnerabilities:** do **not** open a public issue or pull request with
  vulnerability details, secrets, credentials, private paths or exploit steps.
  Follow the private route documented in [`SECURITY.md`](SECURITY.md) (GitHub's
  private vulnerability reporting form in the Security tab **if enabled**, or the
  documented maintainer GitHub coordination route when it is unavailable). No
  security email or `security.txt` is published; do not guess an address.

## Supported versions and status

Peritia is currently used from a local checkout and has no published release
artifact, npm package, registry version or global installer. The preview
deterministic release archive and tag-triggered **draft** GitHub Release workflow
exist, but a release artifact is published publicly only when a human publishes
a draft (not observed automatically); nothing is claimed available from npm or a
registry. See the [supported versions table](SECURITY.md#supported-versions),
the [release archive guide](docs/guides/release-archive.md) and its
[model-free evidence](docs/evals/release-archive.md) for the authoritative
status.

In short:

| Channel | Support status |
| --- | --- |
| `main` / current unreleased checkout | Active development source preview; best-effort fixes land on `main`. |
| Feature branches, preview snapshots and local worktrees | Unreleased work in progress; not separately supported. |
| Preview/draft release archive (if a human publishes a draft later) | Unsigned preview artifact; verify checksum/manifest and treat as best-effort on `main`. |
| Historical Git tags, published package/registry/global installer/binaries | Historical record or none exist; not maintained for security fixes, and no registry/installer support is claimed. |

There are no LTS branches, backport branches, signed artifacts or guaranteed
security response timelines.

## Maintenance expectations

- This is a solo-maintained project; maintenance and replies are best effort
  and may be delayed or declined. There is no SLA, 24/7 coverage, guaranteed
  acknowledgement time or response-time commitment.
- Supported fixes target the latest `main`; historical tags and release
  branches are not backported. Small, reproducible bug reports and focused PRs
  are most likely to be actionable.
- Model-free checks and public contributions do not require paid or model
  credentials. Paid behavioural evals are explicit local actions, cost money
  and are not a CI gate or support obligation.
- For how to contribute, see [`CONTRIBUTING.md`](CONTRIBUTING.md). For
  collaboration expectations and conduct reporting, see
  [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) and [`SECURITY.md`](SECURITY.md).
