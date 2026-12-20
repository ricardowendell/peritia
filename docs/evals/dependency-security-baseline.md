# Dependency advisory and source-analysis security baseline (`SPEC-0214`)

Deterministic, model-free evidence for the `SPEC-0214` bounded `V2.31.0` slice:
an offline fail-closed dependency/lockfile policy checker
(`scripts/check-dependency-baseline.mjs`), package `security:deps`, mandatory
Linux `static` CI step, catalog parity (`dependency-baseline`), positive/negative
tests and this evidence page. No runtime dependency, lockfile entry, scanner,
SBOM/signing/PKI tool, GitHub admin/security setting, secret, archive behavior,
policy, production/CLI/schema/authority behavior or paid/model draw was added or
changed. The advisory observation below is one bounded snapshot, **not** a
clean vulnerability bill or a substitute for human security review.

Related owners: [`package.json`](../../package.json),
[`package-lock.json`](../../package-lock.json),
[`scripts/check-dependency-baseline.mjs`](../../scripts/check-dependency-baseline.mjs),
[`scripts/lib/dependency-baseline.test.mjs`](../../scripts/lib/dependency-baseline.test.mjs),
[`scripts/lib/release-archive.mjs`](../../scripts/lib/release-archive.mjs),
[`SECURITY.md`](../../SECURITY.md),
[`docs/security/threat-model.md`](../security/threat-model.md),
[`docs/evals/check-catalog.md`](check-catalog.md) and
[`docs/evals/ci-platform-coverage.md`](ci-platform-coverage.md).

## Offline dependency baseline gate

`node scripts/check-dependency-baseline.mjs [--root <path>] [--json] [--help]`
(also `npm run security:deps`) is offline, read-only, model-free and
fail-closed. It reads only `package.json`, `package-lock.json` and the runtime
allowlist metadata in `scripts/lib/release-archive.mjs`; it never calls the
network, a scanner/SBOM/signing tool, a model, or writes a file.

| Area | Enforced invariant | Exit 1 rule ids |
| --- | --- | --- |
| Root pins | Every `dependencies`/`devDependencies` value is an exact `X.Y.Z` pin; runtime dependencies equal the declared allowlist (`commander@15.1.0` only); no runtime/dev overlap | `dependency-pin-not-exact`, `runtime-dependency-missing`, `runtime-dependency-mismatch`, `unexpected-runtime-dependency`, `dev-runtime-overlap`, `dependency-map-invalid` |
| Lock root parity | `lockfileVersion` 3; lock top/root name and version match `package.json`; lock root `dependencies`/`devDependencies` equal `package.json`; every declared root dependency has a `node_modules/<name>` lock entry | `lockfile-version-mismatch`, `root-identity-mismatch`, `root-dependency-mismatch`, `root-dev-dependency-mismatch`, `missing-lock-entry`, `root-entry-missing` |
| Sources/integrity/license | Every non-root lock entry has an exact version, an HTTPS `registry.npmjs.org` `.tgz` resolved URL, a `sha512-` integrity digest and a non-empty allowlisted permissive license; entries live under `node_modules/` | `missing-resolved-source`, `non-registry-resolved-source`, `missing-integrity`, `invalid-integrity`, `missing-license`, `non-permissive-license`, `lock-version-invalid`, `unexpected-lock-entry-path`, `lock-entry-invalid` |
| Runtime allowlist closure | The allowlisted runtime package (`node_modules/commander`) is present, non-dev, and matches the archive allowlist version/license/integrity/resolved with zero transitive runtime dependencies | `runtime-package-missing`, `runtime-marked-dev`, `runtime-version-mismatch`, `runtime-license-mismatch`, `runtime-integrity-mismatch`, `runtime-resolved-mismatch`, `runtime-closure-mismatch` |
| Dev posture | Every non-allowlisted lock entry is marked `dev: true`; no unexpected non-dev entry exists | `unexpected-runtime-package` |
| Install scripts | Every `hasInstallScript: true` lock entry is explicitly allowlisted (`node_modules/@swc/core` only); stale allowlist entries fail closed | `unexpected-install-script`, `stale-install-script-allowlist` |
| Allowlist input | A missing/empty/invalid runtime or install-script allowlist fails closed (also enforced by the pure validator export) | `allowlist-missing`, `allowlist-invalid` |

Exit codes: `0` all invariants hold; `1` policy violation with deterministic
sorted `error <rule> <subject> — <message>` lines; `2` usage, unreadable or
unparseable input (fail closed). Output is byte-identical across repeated runs
and contains no timestamp, host or random data.

A clean result means only that the declared dependency/lockfile policy
invariants hold. It does **not** mean the dependency tree has no advisories,
malicious packages or supply-chain compromise; see the bounded snapshot and
honest limits below.

## Current repository inventory (exact, observed)

- Package: `agent-skills@1.0.0`, `private: true`, `type: module`, Node `>=24`.
- Lockfile: `package-lock.json` `lockfileVersion 3`, `requires: true`; SHA-256
  `b8fe70061a3f06910705b2e2a93198093185dbf8d1e3b3c2a22d95460d0ad3ca`
  (unchanged before/after `npm ci`; no dependency or lockfile change in this
  slice).
- Root dependencies: exactly 1 runtime (`commander` `15.1.0`) and 8 direct
  devDependencies (`@stryker-mutator/core` `10.2.0`, `@swc/core` `1.16.31`,
  `@types/node` `24.19.5`, `dependency-cruiser` `18.9.1`, `fast-check` `5.0.1`,
  `oxlint` `1.98.0`, `oxlint-tsgolint` `7.1.2000`, `typescript` `7.0.2`).
- Lock entries excluding the root: **297** = **1** runtime + **296** dev-only;
  269 top-level `node_modules/*` entries and 28 nested entries.
- Optional entries: **57** platform-specific optional packages in the lockfile:
  12 `@swc/core-*` platform bindings (`1.16.31`), 19 `@oxlint/binding-*`
  platform bindings (`1.98.0`), 6 `@oxlint-tsgolint/*` platform bindings
  (`7.1.2000`) and 20 `@typescript/typescript-*` platform bindings (`7.0.2`).
  They are optional/non-installed on other hosts and are still registry/
  integrity/license checked when present in the lockfile.
- Licenses across the 297 non-root entries: MIT 229, Apache-2.0 39,
  Apache-2.0 AND MIT 11, ISC 11, BSD-3-Clause 3, BlueOak-1.0.0 2, 0BSD 1 and
  CC-BY-4.0 1. No GPL/AGPL entry appears in the lockfile. This is metadata
  inventory, not a legal/license opinion.
- Install scripts: exactly **1** entry, `node_modules/@swc/core`
  (`hasInstallScript: true`), explicitly allowlisted and skipped by
  `npm ci --ignore-scripts --no-audit --no-fund`. No other lock entry declares
  an install script.
- Runtime dependency: `commander@15.1.0` (MIT, Node `>=22.12.0`, zero
  transitive runtime dependencies), integrity
  `sha512-cgnQ88TRrWcC7pVq46RzJVRMktu3W2RcbnoidnfBsl1bmDCBwJS/udcIZpKoCrbAYYaCqsz1yZCVIgbIaU3ddQ==`,
  resolved `https://registry.npmjs.org/commander/-/commander-15.1.0.tgz`,
  confined to `src/cli/**` per
  [`ADR-0011`](../decisions/ADR-0011-commander-cli-runtime-dependency.md) and
  the `cli-library-confinement` boundary rule. The release archive allowlist
  ships only the exact 9-file `commander@15.1.0` closure metadata
  (`package.json`, `index.js`, `lib/*.js`, `LICENSE` with pinned SHA-256/size)
  and rejects every other `node_modules` path.
- Dev-only exact pins and archive exclusion:
  - `fast-check@5.0.1` + transitive `pure-rand@8.4.2` (MIT, dev-only,
    [`ADR-0012`](../decisions/ADR-0012-dev-only-property-and-mutation-testing-tooling.md)).
  - `@stryker-mutator/core@10.2.0` (Apache-2.0, evaluation-only dev pilot,
    187 added dev-only lock entries, nested dev-only `commander@14.0.3`,
    [`ADR-0013`](../decisions/ADR-0013-stryker-dev-only-evaluation-pilot.md)).
  - `oxlint@1.98.0` and `oxlint-tsgolint@7.1.2000` (MIT, exact pins, 27-entry
    all-MIT dev-only closure with optional platform bindings, lint-only and
    excluded from runtime/archive/runtime-only checkout/clean-consumer smoke,
    no formatter/auto-fix/network fallback,
    [`ADR-0014`](../decisions/ADR-0014-type-aware-oxlint-dev-only-adoption.md)).
  - All dev tooling and its transitive closures are marked `dev: true`,
    excluded from the runtime allowlist and release archive, and verified by
    the existing archive/consumer-smoke tests.

## Bounded observed advisory and source-analysis snapshot

Observed once on this machine; this is a point-in-time registry answer, not a
continuous scan or a clean bill.

| Field | Observed value |
| --- | --- |
| Command | `npm audit --json --fetch-retries=0 --fetch-timeout=10000` (read-only; no lockfile write) |
| Timestamp (UTC) | start `2026-12-20T17:37:01Z`, end `2026-12-20T17:37:03Z` |
| Host / environment | `Ricardos-MacBook-Pro.local`; macOS arm64; Node `v24.22.3`; npm `11.19.1` |
| Exit / report | exit `1` (audit findings present), `auditReportVersion: 2` |
| `metadata.vulnerabilities` | `info 0`, `low 0`, `moderate 4`, `high 0`, `critical 0`, `total 4` |
| `metadata.dependencies` (npm-reported) | `prod 2`, `dev 296`, `optional 57`, `peer 0`, `peerOptional 0`, `total 297` |
| Affected packages | `@stryker-mutator/core@10.2.0` (moderate, direct dev; via `minimatch`; suggested fix `6.4.1`, semver-major), `minimatch@10.2.6` (moderate, transitive dev; advisories `GHSA-g3hv-75wg-m249` range `>=7.0.0 <11.0.1`, `GHSA-c859-jr93-m5j4` range `>=7.4.0 <=11.0.7`), `qs@6.15.1` (moderate, transitive dev via `typed-rest-client`; advisories `GHSA-q8mj-m7cp-5q26`, `GHSA-x5fp-wj9c-mxmx`, `GHSA-4mjr-xmp4-gh2g`, `GHSA-6pq8-jhm2-2vcw`), `typed-rest-client@2.3.1` (moderate, transitive dev via `qs`; `fixAvailable: true`) |
| Observed dependency paths | `@stryker-mutator/core@10.2.0 -> minimatch@10.2.6` and `@stryker-mutator/core@10.2.0 -> typed-rest-client@2.3.1 -> qs@6.15.1` (from `npm ls minimatch qs typed-rest-client --all`) |
| Runtime impact from this snapshot | The runtime allowlisted package `commander@15.1.0` is not named in the audit result; all four reported moderate advisories are in the evaluation-only dev closure of `@stryker-mutator/core@10.2.0`. |

Source-analysis snapshot (model-free, local): the repository contains one
runtime dependency entry (`commander@15.1.0`) and its exact 9-file archive
closure with pinned digests/license/integrity; 296 dev-only lock entries; one
allowlisted install script (`@swc/core`, skipped by `--ignore-scripts`); 57
optional platform entries; and no scanner/SBOM/SLSA-signing/PKI/Dependabot/
CodeQL tooling. The offline policy checker validates dependency/lockfile
metadata and posture only; it performs no vulnerability lookup, reachability
data-flow analysis or legal review.

Snapshot limits:

- **Not a clean bill.** The snapshot currently reports four moderate advisories
  in the dev closure; it does not prove absence of unreported issues elsewhere,
  and the runtime package not being named is not a guarantee.
- **Time-varying.** Registry advisories, reachability judgments and fixed
  versions change after the timestamp above; re-run deliberately (and review
  whether a dependency bump is justified as a separate human-gated change)
  rather than treating this table as current forever.
- **No remediation in this slice.** The spec forbids dependency/lockfile
  changes, so no version was changed and no `npm audit fix` was run. The
  suggested `@stryker-mutator/core@6.4.1` downgrade is semver-major and not
  adopted; `qs`/`typed-rest-client` fixes remain human review follow-ups.
- **Tool scope.** `npm audit` is a single registry advisory query with a
  timeout/retry bound, not a scanner adoption, continuous monitoring,
  SBOM or signing/attestation service; if the registry/network is unavailable
  the result must be recorded as unavailable rather than assumed clean.
- **No admin verification.** This slice changed no GitHub admin/security
  setting and did not query or verify account/repository settings.

## Human-verified GitHub admin checklist (unexecuted)

Every item below is **not verified and not changed** by this repository change;
each requires a human with repository administration access to open the GitHub
settings/API, verify and decide. Do not treat this checklist as completed.

- [ ] Branch protection or ruleset for `main`: require the stable `validate`
      aggregate status, restrict force-pushes/deletions and require review.
- [ ] Required status checks / merge queue configuration matching the
      workflow's `validate` job.
- [ ] Dependabot alerts and Dependabot security updates enabled/reviewed
      (not enabled by this slice).
- [ ] CodeQL/code scanning enabled/reviewed (not enabled by this slice).
- [ ] Secret scanning and push protection enabled/reviewed (not enabled by
      this slice).
- [ ] Private vulnerability reporting availability checked (see
      [`SECURITY.md`](../../SECURITY.md); not verified from repository files).
- [ ] Release environment/tag protection and workflow permissions reviewed
      (`.github/workflows/release.yml` draft-release path; not changed here).
- [ ] Repository Actions permissions, OIDC/secrets and security settings
      reviewed (no secret or setting mutation by this slice).
- [ ] Human decision on the observed moderate dev-only advisories and any
      separately approved exact-pin dependency update/rollback.

## Model-free commands and observed results

Environment: macOS arm64, Node `v24.22.3`, npm `11.19.1`, worktree
`SPEC-0214-dependency-and-source-analysis-baseline`, dependencies installed
with `npm ci --ignore-scripts --no-audit --no-fund --offline` (244 packages;
lockfile unchanged).

| Command | Observed result |
| --- | --- |
| `npm run security:deps` | exit 0 — `ok dependency baseline — package agent-skills@1.0.0; lockfileVersion 3; 1 runtime package; 296 dev-only; 297 non-root entries; 1 install-script entry (@swc/core); 0 errors` |
| `node --test scripts/lib/dependency-baseline.test.mjs` | exit 0 — `tests 4`, `pass 4`, `fail 0` (real-repo pass/determinism, 33 temporary-fixture negative scenarios with cleanup assertions, malformed/usage exit-2 cases and missing/invalid allowlist pure-validator cases) |
| `node --test scripts/lib/check-catalog.test.mjs` | exit 0 — `tests 11`, `pass 11`, `fail 0` (catalog 20 checks/4 profiles/8 differences and new dependency-baseline drift scenarios) |
| `node --test scripts/lib/ci-platform.test.mjs` | exit 0 — `tests 7`, `pass 7`, `fail 0` (mandatory `npm run security:deps` in the Linux `static` job, 18 catalog CI steps, fail-closed aggregate) |
| `node --test scripts/lib/workflow-security.test.mjs` | exit 0 — `tests 13`, `pass 13`, `fail 0` |
| `node --test scripts/lib/typescript-migration-rules.test.mjs` | exit 0 — `tests 8`, `pass 8`, `fail 0` (50 top-level scripts including the new baseline checker) |
| `node --test scripts/lib/static-analysis-evaluation.test.mjs` | exit 0 — `tests 6`, `pass 6`, `fail 0` (exact package-script list includes `security:deps`) |
| `node --test scripts/lib/property-baseline.test.mjs` | exit 0 — `tests 3`, `pass 3`, `fail 0` (exact package-script/catalog assertions updated for `security:deps`; fast-check/pure-rand/Stryker/archive assertions preserved) |
| `node scripts/check-catalog.mjs` | exit 0 — `ok check catalog — 20 checks, 4 profiles, 8 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-catalog.mjs --json` | exit 0 — `ok: true`, `summary.checks: 20`, `summary.profiles: 4`, `summary.intentionalDifferences: 8`, `findings: []` |
| `npx tsc --noEmit` | exit 0 — empty stdout (0 bytes), empty stderr (0 bytes) |
| `npm run --silent boundaries` | exit 0 — `✔ no dependency violations found (174 modules, 565 dependencies cruised)` |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `ok docs assurance — 7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-capability-transparency.mjs` | exit 0 — `ok capability transparency — 6 documents checked` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store /Users/wendell/.local/share/opencode/evals/runs` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots.` / `All clear.` |
| `node scripts/eval.mjs check --root skills` | exit 0 — `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged.` / `No findings.` (existing fixture warnings only) |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 760`, `pass 760`, `fail 0`, `duration_ms 82504.357083` (includes the new dependency-baseline suite) |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0214-dependency-and-source-analysis-baseline.md --base HEAD~1` | exit 0 — contract holds (run after the local commit) |

All commands above are model-free; no paid/behavioural run or network call
(other than the bounded read-only `npm audit` query recorded above and
dependency install from the local cache) was performed. Temporary fixture roots
in `dependency-baseline.test.mjs` are removed in `finally` on every path,
including failures; the tests assert cleanup.

## Honest limits

- **No scanner/SBOM/PKI.** This slice adds an offline policy checker and a
  written snapshot; it does not install or adopt a vulnerability scanner,
  SBOM generator, signing/PKI/attestation tool, Dependabot, CodeQL or secret
  scanning, and makes no clean-bill, legal-license or independent-verification
  claim.
- **Local observation only.** GitHub Actions execution, live branch protection,
  rulesets, required checks, release environment protection and security
  settings are not observed or verified here; the CI wiring is statically
  checked in this worktree.
- **Snapshot time.** The `npm audit` result at
  `2026-12-20T17:37:01Z–17:37:03Z` on `Ricardos-MacBook-Pro.local` is a
  point-in-time registry answer; advisories/fixes can change and future runs
  may differ.
- **Residual risk.** Registry/network compromise during `npm ci`, maintainer/
  package trust, native optional binaries, unsigned release checksums and
  same-user filesystem tampering remain documented residual risks in
  [`docs/security/threat-model.md`](../security/threat-model.md).
