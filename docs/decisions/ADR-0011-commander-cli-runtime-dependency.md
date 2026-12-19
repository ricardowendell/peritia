# ADR-0011: Commander CLI runtime dependency, `src/cli` confinement and self-contained archive distribution

- **Status:** Accepted
- **Date:** 2026-12-19
- **Authority:** human — user selected the recommended V2.28.0 planning direction on 2026-12-19: one exact pinned `commander@15.1.0` production CLI runtime dependency confined to `src/cli/**`, distributed in the self-contained allowlisted release archive. Recorded from the `SPEC-0194` prompt/plan as accepted policy direction, not a self-granted exception to ADR-0007/ADR-0008.
- **Source:** [SPEC-0194](../specs/active/SPEC-0194-cli-contract-inventory-and-commander-runtime-dependency-decision.md), [SPEC-0192](../specs/active/SPEC-0192-typescript-migration-rules-and-boundary-ratchet-baseline.md), [CLI contract inventory](../analysis/architecture/cli-contract-inventory.md), [docs/cli.md](../cli.md), [ADR-0007](ADR-0007-modular-node-typescript-core.md), [ADR-0008](ADR-0008-narrow-pure-kernel.md), [ADR-0010](ADR-0010-project-local-evidence-store.md), [`package.json`](../../package.json), [`package-lock.json`](../../package-lock.json), [`scripts/lib/release-archive.mjs`](../../scripts/lib/release-archive.mjs), [`scripts/check-consumer-smoke.mjs`](../../scripts/check-consumer-smoke.mjs), [threat model](../security/threat-model.md), [`SECURITY.md`](../../SECURITY.md), issues `#122`, `#91`, `#111`, `#71`

## Context

`bin/peritia.mjs` is a 1,126-line static-dispatch launcher with 43 help texts,
33 command forms (2 top-level + 31 noun/verb), 22 legacy script targets and no
runtime dependencies. Its observable contract is now frozen by
[`docs/analysis/architecture/cli-contract-inventory.md`](../analysis/architecture/cli-contract-inventory.md),
[`scripts/lib/fixtures/cli-contract-v1.json`](../../scripts/lib/fixtures/cli-contract-v1.json)
and `scripts/lib/cli-contract.test.mjs`. Any library migration must preserve
that contract exactly or make an explicitly human-approved versioned UX change.

Existing decisions constrain this change:

- [ADR-0007](ADR-0007-modular-node-typescript-core.md) keeps one private Node 24
  ESM package, rejects a second runtime/workspace and a build step, and requires
  an ADR and lockfile review for any new runtime dependency. Its current
  statement is zero runtime dependencies; TypeScript and boundary tooling are
  development-only.
- [ADR-0008](ADR-0008-narrow-pure-kernel.md) adopted `dependency-cruiser` as a
  pinned **development** dependency for declarative boundary rules; it does not
  authorize runtime use of its transitive packages (including Commander).
- [ADR-0010](ADR-0010-project-local-evidence-store.md) keeps the project-local
  evidence store filesystem-authoritative and has no bearing on CLI parsing;
  its independence is preserved.
- The threat model (R-11/R-12, `#111`) requires explicit supply-chain review,
  exact pins, lockfile integrity, no automatic dependency bot/scanner claim and
  documented residual risk. `#71` owns preview release-archive distribution:
  the archive is self-contained and must run offline from an extracted copy with
  no `node_modules` or npm install.
- At this baseline `package-lock.json` already contains `node_modules/commander`
  `15.1.0` as a **dev-only transitive** dependency of `dependency-cruiser`
  `18.9.1` (`"dev": true`). That presence does not authorize runtime import.

The human plan asks for a bounded production CLI-library pilot and an explicit
distribution decision before any runtime import merges. This ADR records that
decision. **No runtime dependency, import, package manifest, lockfile, archive
allowlist, smoke test or CLI implementation change occurs in SPEC-0194**; the
implementation is gated to SPEC-0195 after this ADR is merged.

## Decision

### 1. Commander as the single production CLI parser, confined to `src/cli/**`

- Adopt Commander as the **single** production CLI parsing library for the
  bounded pilot. Parsing/definition code lives only under `src/cli/**` in
  strict Node 24 erasable TypeScript with `.mjs` launchers where required.
- **Confinement:** only `src/cli/**` may import `commander`. No file under
  `src/capabilities/`, `src/adapters/`, `src/kernel/`, `scripts/`, `bin/` or
  `skills/` may import `commander` (or rely on the dev-transitive copy). The
  accepted policy is enforced in SPEC-0195 by an explicit
  `dependency-cruiser` rule: allow `^src/cli/` → `^commander$`; forbid every
  other repo-runtime path → `^commander$`, with positive and negative boundary
  fixtures/evidence. This ADR itself adds no rule or dependency.
- **No policy or effects in parser callbacks:** Commander command/option
  definitions may validate/transform argv and delegate; they must not perform
  filesystem, process, network, clock, randomness, model or authority policy.
  Existing legacy scripts remain authoritative for behavior and effects;
  parsing is thin argv validation/routing only, preserving the frozen CLI
  contract (help/usage/version/error text, exit 2 wrapper errors, stdout/stderr
  separation, no-child behavior, argv passthrough, direct-script parity).
- **Bounded pilot:** SPEC-0195 migrates one representative read-only family
  (`capability list|show|doctor`) against a native `util.parseArgs` control;
  full command-family migration (#122 slices 4–5) is deferred to later specs.
  No new verbs/options/aliases/help text/exit/UX change is allowed; any UX
  change would require a human-approved versioned decision.
- **Promotion only through this ADR:** the existing dev-transitive Commander copy
  in `package-lock.json` is not runtime authorization. SPEC-0195 promotes it by
  adding the exact runtime dependency and lockfile entries described below.

### 2. One exact pinned runtime dependency: `commander@15.1.0`

- **Exact pin only:** SPEC-0195 adds `"commander": "15.1.0"` as the sole
  entry under `package.json` `dependencies` and updates
  `package-lock.json` with the matching integrity and runtime classification
  (no caret, tilde, tag or range). No second runtime dependency and no
  transitive runtime dependency is permitted unless separately vetted by a new
  ADR. Commander currently reports zero runtime dependencies.
- **Verified facts at planning/implementation (2026-12-19):** verified from
  `npm view commander@15.1.0 --json` registry metadata, the committed
  `package-lock.json` entry and the locally installed dev copy; this is not a
  security scan.

| Field | Observed value |
| --- | --- |
| Package / version | `commander@15.1.0` (no version guess; existing lock pin matches) |
| License | `MIT` (registry `license`, lockfile `license`, installed `LICENSE`) |
| Engines | `node >=22.12.0`; compatible with repo `>=24` and observed Node `v24.22.3` |
| Runtime dependencies | none (`dependencies`/`peerDependencies`/`optionalDependencies` absent); `_hasShrinkwrap: false`; no install script observed |
| Registry tarball | `https://registry.npmjs.org/commander/-/commander-15.1.0.tgz` |
| Integrity | `sha512-cgnQ88TRrWcC7pVq46RzJVRMktu3W2RcbnoidnfBsl1bmDCBwJS/udcIZpKoCrbAYYaCqsz1yZCVIgbIaU3ddQ==` (same value in committed lockfile and registry `dist.integrity`) |
| shasum / size | `397e6a353fda8e9d4e1eb9e3c0c28644cfd69406`; 12 files, unpacked 207,052 bytes |
| Package files | `package.json`, `index.js`, `lib/*.js` (6 modules), `LICENSE`, `typings/index.d.ts`, `package-support.json`, `Readme.md` |
| Repository / publisher | `git+https://github.com/tj/commander.js.git`; maintainers `shadowspawn`, `abetomo`; `_npmUser: abetomo`; `15.1.0` publish time `2026-11-07T01:27:22.311Z` |
| Registry signatures / provenance | `dist.signatures` present (two registry key IDs `SHA256:DhQ8wR5APBvFHLF/+Tc+AYvPOdTpcIDqOhxsBHRwC7U`); **no `dist.attestations`/SLSA provenance observed** in registry metadata |
| Advisory limits | No advisory scanner, Dependabot, CodeQL or SBOM tool is adopted or run. This is a metadata lock/pin review, **not a clean bill of health**; absence of a scanner result is not evidence of no advisories |

- **Hard-constraint rule:** SPEC-0195 must re-verify at implementation the
  exact version/license/`engines`/zero-dependency/install-script/footprint/
  integrity values, Node 24 execution and exact frozen-contract parity. If any
  hard constraint fails (license, engines/Node 24 execution, integrity/
  provenance consistency, zero runtime deps, footprint/startup budget or frozen
  contract parity), do **not** guess another version or silently loosen a
  constraint: record the failed check, stop the Commander import, and keep the
  native/static fallback (`util.parseArgs` or the existing static wrapper).
  SPEC-0195 records the native/static control/fallback decision and evidence.
- **Local tarball limit:** the integrity value was compared across registry
  metadata and the committed lockfile and the installed dev copy was inspected;
  the tarball was not re-downloaded/hash-verified in SPEC-0194. SPEC-0195 lock/
  install/archive verification must verify the actual installed/archived bytes
  against the pinned integrity.

### 3. Distribution: self-contained release archive with an exact allowlisted runtime closure

- **Preserve offline zero-install consumption.** The release archive remains
  self-contained and runs after safe extraction without `node_modules`, npm,
  network or dev tooling, matching the existing consumer-smoke contract.
- **Exact allowlisted Commander closure.** The archive includes only the
  exact pinned runtime file closure needed to `import "commander"` through its
  ESM exports:
  - `node_modules/commander/package.json`
  - `node_modules/commander/index.js`
  - `node_modules/commander/lib/**` (the six `lib/*.js` modules)
  - `node_modules/commander/LICENSE`
  - required archive manifest metadata: dependency name, exact version,
    integrity, registry provenance/source metadata, license and ordered file
    digests/sizes. Non-runtime files (`Readme.md`, `typings/index.d.ts`,
    `package-support.json`) are excluded unless SPEC-0195 explicitly records
    them as required metadata; no other `node_modules` content is included.
- **No consumer npm install and no dev-dependency copy.** Consumers never run
  `npm ci --omit=dev`, `npm install` or any network install at runtime. A clean
  checkout continues to use the existing `npm ci --ignore-scripts --no-audit
  --no-fund` development setup; dev dependencies (`@swc/core`, `@types/node`,
  `dependency-cruiser`, `typescript` and their transitive trees) are never
  copied into the archive or required at runtime.
- **No bundler/build/second runtime.** No bundle step, generated runtime
  artifact, single-file embed or second runtime is introduced. A bundler would
  require a separate later ADR with its own reproducibility/provenance decision.
- **Fail-closed archive verification.** SPEC-0195 updates the deterministic
  archive builder/verifier, manifest allowlist, negative tests and
  `check-consumer-smoke.mjs` so the archive fails closed on missing, extra,
  unlisted, modified or mismatched Commander files, missing `LICENSE`/
  provenance/version/integrity metadata, or an extracted runtime that cannot
  import Commander offline. `release-archive.mjs` remains Node-builtins-only and
  unsigned; checksum/manifest integrity is not signing/PKI/attestation.
- **Boundary with `#71`:** `#71` owns future distribution/installer/publishing
  decisions; this ADR authorizes only the allowlisted dependency closure inside
  the existing preview archive/consumer workflow, not npm publication,
  installers, signing, registry release or auto-publishing.

### 4. `#111` supply-chain constraints and confinement verification

- Update the threat-model/security docs in SPEC-0195 to record the single
  exact runtime dependency, its license/engines/integrity/provenance,
  archive closure and residual limits (unsigned archive, no scanner, registry/
  network compromise during `npm ci`, maintenance trust).
- No automatic dependency updates, no assumed Dependabot/CodeQL/secret-scanning
  or advisory bot, and no scanner clean claim. The pinned version and lockfile
  are reviewed by a human; a future bump is a human-gated change.
- The `dependency-cruiser` CLI-only confinement rule and its positive/negative
  fixtures are part of SPEC-0195's verification, alongside the frozen
  `cli-contract-v1` fixture/tests, the Commander pilot tests and the archive/
  consumer-smoke tests.

### 5. Consequences, rollback and upgrade/advisory policy

**Consequences.** SPEC-0195 adds one exact runtime dependency and lockfile
update, `src/cli/**` definitions, a thin launcher integration, the confined
dependency-cruiser rule, archive allowlist/manifest/verifier updates and
consumer-smoke coverage, plus truthful `docs/cli.md`/`docs/architecture.md`/
threat-model/security/guide/evidence updates. The archive grows by the
allowlisted Commander closure (~207 KB unpacked + manifest metadata) and its
manifest/checksum changes. The existing frozen contract remains the exact
regression oracle; the CLI surface and authority boundaries do not change.

**Rollback.** The pilot is reversible without data migration: revert the
launcher/pilot wiring to the existing static wrapper or the native
`util.parseArgs` control, remove `commander` from `package.json` and
`package-lock.json`, remove the archive allowlist/manifest/provenance closure
entries and dependency-cruiser rule/tests, and restore the zero-runtime
dependency documentation. The frozen `bin/peritia.mjs` contract and archive
smoke must pass after rollback; no CLI behavior change is allowed to depend on
persisted state.

**Upgrade/advisory policy.** Upgrading Commander is a human-gated exact-pin
bump: update `package.json` and lockfile together, inspect release notes/
changelog/advisory/maintenance and footprint, re-run the frozen CLI contract
tests, dependency-cruiser rule evidence, archive verification/consumer smoke
and all model-free gates, and record the evidence. No auto-merge, caret range,
background update or automatic scanner claim. If an advisory is reported, the
human reviews reachability and either pins a fixed vetted version through the
same process or rolls back to the native/static parser.

### 6. Scope of this decision

This ADR authorizes implementation **only in SPEC-0195** after this ADR is
merged. SPEC-0194 delivers only the inventory, frozen fixture/tests, this
accepted ADR, decisions index entry, evidence page and spec update. It adds no
Commander import, no dependency, no `package.json`/`package-lock.json` change,
no `src/cli` code, no `bin/peritia.mjs` change, no archive allowlist/consumer
smoke or boundary configuration change, no build/bundler/second runtime, no new
verbs/options/help/exit behavior and no security scanner claim.

## Verification

Observed in SPEC-0194 (model-free except registry metadata lookup):

```sh
npm view commander@15.1.0 version license engines dependencies peerDependencies optionalDependencies dist --json
node -e 'const l=require("./package-lock.json"); console.log(l.packages["node_modules/commander"])'
sha256sum scripts/lib/fixtures/cli-contract-v1.json   # 303990aa...
node --test scripts/lib/cli-contract.test.mjs          # contract oracle for SPEC-0195
```

Observed: version `15.1.0`, license `MIT`, engines `node >=22.12.0`, no
dependencies/peer/optional dependencies, lockfile entry matches `dev: true`
with the same integrity/license/engines, registry signatures present and no
`dist.attestations`; installed dev copy version/license/files match. No
package/lockfile/archive/CLI code was changed by SPEC-0194.

Planned in SPEC-0195 before claiming completion: exact pin + lockfile install
and integrity check, Node 24 import/execution, frozen CLI contract tests,
pilot parity with native `util.parseArgs`, dependency-cruiser positive/negative
confinement fixtures, archive closure/provenance/integrity verification and
negative tests, offline extracted-archive/clean-checkout consumer smoke without
`node_modules`, and all declared model-free gates. Failure of any hard
constraint stops the import and keeps the native/static fallback.

## Alternatives considered

- **Status quo / native `util.parseArgs` or static wrapper (fallback):**
  preserves zero runtime dependencies and is the rollback/fallback, but does
  not deliver the requested production CLI-library pilot with measured proof;
  not chosen for the pilot path, and remains the required fallback if a hard
  constraint fails.
- **Vendored Commander source snapshot:** avoids a registry dependency but
  copies third-party code into the repository without lockfile integrity,
  provenance or a clean upgrade path, increasing license/notice and review
  burden; rejected. Copying source is not an equivalent supply-chain decision.
- **Consumer `npm ci --omit=dev` or runtime `npm install`:** breaks the
  offline zero-install extracted-archive workflow and adds network/registry
  availability to runtime; rejected.
- **Build-time bundling/embedding (for example esbuild):** adds a build step,
  generated artifact, toolchain/provenance/reproducibility complexity and
  violates ADR-0007's no-default-build posture; rejected unless a future ADR
  explicitly approves a bundler.
- **Copying the dev `node_modules`/dev dependency tree:** would ship
  undeclared/unreviewed transitive tooling and blur runtime/dev boundaries;
  rejected in favor of the exact allowlisted runtime closure.
- **Second runtime or additional runtime/dev dependency:** no measured need is
  established for the pilot; rejected (development tooling stays dev-only;
  zero transitive runtime dependencies required).

## Related records

- [`ADR-0007`](ADR-0007-modular-node-typescript-core.md) — Node 24 ESM, no
  second runtime/build, runtime dependency requires ADR + lockfile review.
- [`ADR-0008`](ADR-0008-narrow-pure-kernel.md) — narrow pure kernel and
  `dependency-cruiser` boundary gate (development tooling only).
- [`ADR-0010`](ADR-0010-project-local-evidence-store.md) — project-local
  evidence store layout; authority/store semantics unchanged.
- [`ADR-0009`](ADR-0009-explicit-review-enforcement-and-provenance.md) —
  assessment vs enforced authority boundary preserved by CLI parsing changes.
- [`SPEC-0194`](../specs/active/SPEC-0194-cli-contract-inventory-and-commander-runtime-dependency-decision.md)
  — frozen contract inventory/fixture/tests and this ADR.
- [`SPEC-0195`](../specs/active/SPEC-0195-commander-cli-pilot-and-self-contained-archive-distribution.md)
  — bounded Commander pilot, `src/cli` implementation, confinement rule and
  self-contained archive distribution.
- [`docs/analysis/architecture/cli-contract-inventory.md`](../analysis/architecture/cli-contract-inventory.md),
  [`docs/evals/cli-contract-inventory.md`](../evals/cli-contract-inventory.md),
  [`docs/guides/release-archive.md`](../guides/release-archive.md),
  [`docs/security/threat-model.md`](../security/threat-model.md),
  [`SECURITY.md`](../../SECURITY.md).
- Issues `#122` (CLI architecture/migration), `#91` (architecture/TypeScript
  baseline), `#111` (supply-chain/security baseline), `#71` (release archive
  distribution).
