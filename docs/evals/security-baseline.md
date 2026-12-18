# Security baseline evidence (SPEC-0181 / #111 first slice)

Deterministic, model-free evidence for the `V2.24.0` security baseline: threat
model/risk register, honest `SECURITY.md`, hardened CI workflow with minimal
permissions and immutable action pins, pure workflow-security validator with
negative/positive fixtures, and the pinned dev-dependency/lockfile supply-chain
inventory. No runtime/dev dependency, `package.json`, `package-lock.json`,
GitHub admin/security setting, scanner automation, extra CI job, tag or release
artifact was added or changed. No paid/model/behavioural evaluation was run.

Environment: macOS arm64, Node `v24.22.3`, npm `11.19.1`, worktree branch
`pdlc/SPEC-0181-security-baseline-threat-model-and-workflow-hardening` based on
`c34df3c`. Network was used only to resolve the public action tags/commits via
`git ls-remote` and the GitHub API; the repository checks below are model-free
and otherwise local.

## Threat model and policy

- [`docs/security/threat-model.md`](../../docs/security/threat-model.md):
  assets (source/config, evidence/authority, managed activation links/state,
  credentials, release artifacts, local runs), actors (maintainer, external
  contributor, agent/worker, consumer, malicious repository/content/artifact/
  dependency, same-user hostile process), entrypoints (CLI/JSON/Markdown, Git
  paths, profile/backup/receipt/journal state, subprocess/install, CI/forks,
  publishing), trust-boundary diagram (human/policy authority → agent → pure
  core/effect adapter → workspace/tools → evidence consumer, plus the separate
  GitHub runner and future release boundary), trusted caller inputs vs
  untrusted claims, ADR-0009 authority/provenance separation, explicit
  same-user/no-sandbox/no-PKI limits, #117–#119 publication/retention
  constraints, supply-chain inventory/policy and a 12-row risk register with
  likelihood/impact, mitigations/tests, residual risk and owner.
- [`SECURITY.md`](../../SECURITY.md): honest supported versions (current
  unreleased `main`/preview vs historical archived tags vs **no** published
  package, registry version, tarball or installer — #71 pending), no invented
  email/contact, private GitHub reporting route only as a conditional preferred
  route with the verification blocker stated, documented maintainer route and
  realistic solo-maintainer triage expectations, and links to threat model,
  tests and limits.

## Resolved action pins (verified, not guessed)

`git ls-remote <repo> 'refs/tags/v7*'` and the GitHub API tag/commit endpoints
(`GET /repos/actions/checkout/git/ref/tags/v7`,
`GET /repos/actions/checkout/git/commits/<sha>`, and the equivalent for
`actions/setup-node`) resolved the tags to commit objects (API
`object.type: "commit"`, no annotated-tag indirection):

| Action | Major tag | Resolved release tag | Immutable commit SHA | Commit metadata |
| --- | --- | --- | --- | --- |
| `actions/checkout` | `v7` → `v7.0.1` | `v7.0.1` | `3d3c42e5aac5ba805825da76410c181273ba90b1` | 2026-07-17T18:45:11Z, `prep v7.0.1 release (#2531)` |
| `actions/setup-node` | `v7` → `v7.2.0` | `v7.2.0` | `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` | 2026-12-02T02:44:01Z, `chore(deps): bump undici from 6.29.0 to 6.29.1 and Package version update (#1658)` |

Raw `git ls-remote` tag outputs observed on 2026-12-18:

```text
actions/checkout:
3d3c42e5aac5ba805825da76410c181273ba90b1	refs/tags/v7
9c091bb21b7c1c1d1991bb908d89e4e9dddfe3e0	refs/tags/v7.0.0
3d3c42e5aac5ba805825da76410c181273ba90b1	refs/tags/v7.0.1

actions/setup-node:
8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce	refs/tags/v7
820762786026740c76f36085b0efc47a31fe5020	refs/tags/v7.0.0
949feb2413d6458794dcd2491c4babbbce0c15c1	refs/tags/v7.1.0
8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce	refs/tags/v7.2.0
```

## Workflow hardening (`.github/workflows/skills.yml`)

- Top-level `permissions:` block with exactly `contents: read` (no write
  scopes). No job-level write permissions.
- Pinned uses lines with readable version comments:
  - `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1`
  - `actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0`
- Kept `on: push (main)` and `on: pull_request`; no `pull_request_target`; no
  repository secrets or `secrets.*` expression; no `continue-on-error`.
- Added `persist-credentials: false` to the checkout step (the validate job
  only reads the checkout and never pushes; `fetch-depth: 0` is preserved for
  PR base-commit `git diff`).
- Preserved every existing mandatory `validate` job step and command
  verbatim: `npm ci --ignore-scripts --no-audit --no-fund`, `npm run
  boundaries`, `npm run typecheck`, `node scripts/check-catalog.mjs`,
  `node scripts/validate-skills.mjs --root skills`, `node scripts/eval.mjs
  check --root skills`, PR-only `node scripts/check-changed-specs.mjs --base
  "$BASE_SHA"` with `BASE_SHA` env and `if`, harness coverage/test commands,
  lib/bootstrap tests, sensor-parity check, and the inline third-party-skills
  guard (`test -f LICENSE`, `git ls-files skills`, forbidden regex).
- `node scripts/check-catalog.mjs` exits 0 with catalog parity intact; no
  new package script, catalog entry or CI job was added.

## Pure workflow-security validator and tests

- [`scripts/lib/workflow-security.mjs`](../../scripts/lib/workflow-security.mjs)
  is text-in/findings-out: no imports, no `fs`/`process`/network/model access,
  no clock/randomness; it never executes the workflow or any check.
- Exports `validateWorkflowSecurity(text)` and `WORKFLOW_SECURITY_RULES`,
  returning `{ ok, findings }` with deterministic error findings sorted by
  line/rule/message, each `{ rule, level, line, message, subject? }`.
- Rules: `malformed-workflow`, `forbidden-trigger` (`pull_request_target`),
  `missing-permissions` (no top-level block or missing `contents: read`),
  `write-permissions` (any write scope, including inline/job-level),
  `unpinned-action` (non-40-hex/missing SHA), `missing-version-comment`
  (pinned action without readable version comment), `secrets-reference`
  (`secrets.*`/`secrets[...]`), `continue-on-error` (truthy on a step).
- [`scripts/lib/workflow-security.test.mjs`](../../scripts/lib/workflow-security.test.mjs)
  asserts the real workflow passes with pinned SHAs/version comments,
  permissions, no secrets/forbidden trigger/continue-on-error, preserved
  required steps, and validator purity; negative fixtures prove each violation
  fails with actionable diagnostics, and repeated runs are deep-equal.

Red → green (observed):

| Step | Command | Result |
| --- | --- | --- |
| Red (before implementation) | `node --test scripts/lib/workflow-security.test.mjs` | exit 1 — `ERR_MODULE_NOT_FOUND` for missing `scripts/lib/workflow-security.mjs` (test file existed; validator absent) |
| Green (after workflow + validator) | `node --test scripts/lib/workflow-security.test.mjs` | exit 0 — `tests 13`, `pass 13`, `fail 0`, duration ≈ 0.31s |

Negative fixture coverage in that suite: missing permissions; `contents:
write`; `actions/checkout@v7` tag pin; pinned SHA without version comment;
`pull_request_target`; `${{ secrets.BASE_SHA }}`; `continue-on-error: true`
after `npm run typecheck`; malformed inputs (empty, unparseable, missing
`on:`, no triggers, no jobs, no `steps:`); plus determinism/sorted-findings
check.

## Supply-chain inventory (verified from repository files only)

Source: `package.json` and `package-lock.json` (lockfileVersion 3, name
`agent-skills`, version `1.0.0`, `private: true`, zero runtime
`dependencies`, four exact-pinned `devDependencies`).
`package-lock.json` SHA-256:
`a173ce6ab5177af2d5fe6dbca0a023fab0ae5f8a779ed6cb2d34014f25fb55fc`
(before and after `npm ci`; unchanged).

| Direct devDependency | Version | License | Install script | Native / optional posture | Transitive lock entries |
| --- | --- | --- | --- | --- | --- |
| `@swc/core` | `1.16.31` | Apache-2.0 | `hasInstallScript: true` (skipped by `--ignore-scripts`) | 12 optional `@swc/core-*` platform binaries (Apache-2.0 or Apache-2.0 AND MIT) | `@swc/counter`, `@swc/types` + optional platform packages |
| `@types/node` | `24.19.5` | MIT | none | no native binary | `undici-types` |
| `dependency-cruiser` | `18.9.1` | MIT | none | no native binary | 18 direct deps in lockfile (acorn family, commander, enhanced-resolve, json5, picomatch, semver, tsconfig-paths-webpack-plugin, watskeburt, etc.) |
| `typescript` | `7.0.2` | Apache-2.0 | none | 20 optional `@typescript/typescript-*` platform packages (Apache-2.0) | none in lockfile |

Aggregate lockfile facts: 81 package entries excluding root; all 81 have an
`integrity` hash; 32 optional platform entries; only `node_modules/@swc/core`
has `hasInstallScript: true`; license distribution across the 81 entries is MIT
42, Apache-2.0 25, Apache-2.0 AND MIT 11, ISC 2, BlueOak-1.0.0 1 (no GPL/AGPL
package in the lockfile).

Install behavior observed:

| Command | Result |
| --- | --- |
| `shasum -a 256 package-lock.json` (before) | exit 0 — hash above |
| `npm ci --ignore-scripts --no-audit --no-fund` | exit 0 — `added 51 packages in 501ms` (current arm64 platform; optional foreign-platform packages not installed), lockfile unchanged, no install scripts executed, no audit/fund network calls |
| `shasum -a 256 package-lock.json` (after) | exit 0 — same hash above |

Policy (also recorded in the threat model): zero runtime dependencies; exact
pins + committed lockfile integrity; install with `npm ci --ignore-scripts
--no-audit --no-fund`; human-reviewed dependency updates (changelog/advisory/
native-binary/install-script review, gates, evidence) with no auto-merge or
dependency bot assumed; no scanner adopted and no clean scan claimed. Local
model-free checks need no network once `node_modules` exists; `npm ci` and CI
action fetches need network. Behavioral evals need a provider and stay local.

## Verified vs unverified / human admin follow-ups

**Verified locally from repository files and public metadata:**

- Real workflow text passes the pure validator and preserves all mandatory
  validate steps; `check-catalog` parity exits 0.
- `actions/checkout`/`actions/setup-node` public tag refs resolve to the
  recorded commit SHAs with the stated version comments (via `git ls-remote`
  and GitHub API).
- `package.json`/`package-lock.json` contents, lockfile hash, license/install-
  script/native/optional counts and `npm ci --ignore-scripts --no-audit
  --no-fund` local behavior.
- All listed model-free gates below pass; only the 9 declared files change.

**Not verified / not changed — human GitHub admin follow-ups:**

- Private vulnerability reporting availability/enabled state (cannot be
  verified from repository files; no admin/API setting changed). `SECURITY.md`
  records this blocker and the maintainer route.
- Branch protection/rulesets, Dependabot, CodeQL/code scanning, secret
  scanning/push protection, release workflow settings and any GitHub admin
  setting.
- Any dependency/advisory scan result, SBOM generation or online advisory
  database lookup (`npm ci` explicitly used `--no-audit`; no scanner is
  installed).
- Live GitHub Actions run of this branch (work stays local; no push). The
  workflow is verified statically and by catalog parity, not by an observed
  remote CI run.
- Release artifacts/distribution (#71) do not exist; no PKI/signing/
  attestation or sandbox is claimed.

## Commands and observed results (final gates)

| Command | Result |
| --- | --- |
| `node --test scripts/lib/workflow-security.test.mjs` | exit 0 — `tests 13`, `pass 13`, `fail 0` |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 478`, `pass 478`, `fail 0`, duration ≈ 50.6s |
| `npx tsc --noEmit` | exit 0 — `TypeScript: No errors found` |
| `npm run --silent boundaries` | exit 0 — `✔ no dependency violations found (123 modules, 363 dependencies cruised)` |
| `node scripts/check-catalog.mjs` | exit 0 — `ok check catalog — 13 checks, 4 profiles, 7 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store /Users/wendell/.local/share/opencode/evals/runs` |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0181-security-baseline-threat-model-and-workflow-hardening.md --base HEAD~1` | exit 0 — `ok .../docs/specs/active/SPEC-0181-security-baseline-threat-model-and-workflow-hardening.md — contract holds` |
| `git diff --name-only HEAD~1` | exactly the 9 declared files (see file list below) |

Files changed (9 declared): `SECURITY.md`, `docs/security/threat-model.md`,
`.github/workflows/skills.yml`, `scripts/lib/workflow-security.mjs`,
`scripts/lib/workflow-security.test.mjs`, `README.md`, `CONTRIBUTING.md`,
`docs/evals/security-baseline.md`, and the active spec. `package.json`,
`package-lock.json`, `docs/pipeline.md`, ADRs/contracts, CLI/activation code and
frozen artifacts are unchanged.

## Honest limits and residual risks

- **Same-user hostile process:** another process with the same user/filesystem
  permissions can edit files, symlinks, git state or policy, invoke local
  adapters, or forge local artifacts. No defense is claimed.
- **No sandbox:** scripts, checks and collector descriptors run as ordinary
  user processes; effect classes are labels, not isolation.
- **No PKI/signatures/attestation:** provenance is process-local handover
  classification; files stored on disk are not signed and can be replayed by
  the same user. Allowlists are not authentication; storage/persistence is not
  trust uplift (#117–#119 constraints recorded in the threat model).
- **No scanner automation:** no Dependabot/CodeQL/secret scanning/advisory
  scanner/SBOM tooling was enabled, configured or run; `--no-audit` skips npm
  audit. Supply-chain posture is an inventory and human-update policy, not a
  clean vulnerability claim.
- **Static CI verification only:** the unpushed branch has no observed remote
  GitHub Actions run; workflow hardening is verified by the pure validator,
  local tests, catalog parity and workflow text inspection. GitHub runner,
  action repository trust and admin settings remain outside repository control.
- **Unverified disclosure setting:** private vulnerability reporting may or may
  not be enabled; `SECURITY.md` states the verification blocker, documents the
  maintainer route without inventing contacts and sets solo-maintainer
  expectations.
- **No release/signing/distribution claim:** no package, registry version,
  tarball, installer or tag is produced; #71 remains pending.
