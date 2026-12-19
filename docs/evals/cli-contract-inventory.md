# CLI contract inventory and Commander dependency decision — model-free evidence (SPEC-0194)

Status: **executed model-free evidence** for
[`SPEC-0194`](../specs/active/SPEC-0194-cli-contract-inventory-and-commander-runtime-dependency-decision.md)
(`V2.28.0`, TASK-220, #122 slice 1). Companion inventory:
[`docs/analysis/architecture/cli-contract-inventory.md`](../analysis/architecture/cli-contract-inventory.md).
Accepted decision:
[`docs/decisions/ADR-0011-commander-cli-runtime-dependency.md`](../decisions/ADR-0011-commander-cli-runtime-dependency.md).

This slice records the frozen CLI contract and the human-approved Commander
distribution/confinement direction. **It changes no dependency, import,
`package.json`, `package-lock.json`, `src/cli`, `bin/peritia.mjs`, release
archive allowlist/verifier, consumer smoke, dependency-cruiser/boundary
configuration, package script, CI workflow, policy, schema, skill, catalog or
historical evidence, and produces no CLI behavior/help/exit/output change and
no paid/model/network draw in tests.** Exactly the 7 declared files changed
relative to `main`:

1. `docs/analysis/architecture/cli-contract-inventory.md`
2. `scripts/lib/fixtures/cli-contract-v1.json`
3. `scripts/lib/cli-contract.test.mjs`
4. `docs/decisions/ADR-0011-commander-cli-runtime-dependency.md`
5. `docs/decisions/README.md`
6. `docs/evals/cli-contract-inventory.md`
7. `docs/specs/active/SPEC-0194-cli-contract-inventory-and-commander-runtime-dependency-decision.md`

## Pinned inputs

| Field | Value |
| --- | --- |
| Source baseline commit | `f7dd35b4960653c5e352d92016c1216027be2067` (inventory/fixture source baseline) |
| Verification base `main` | `3b4ad838a167087ab3b0374cc094cf0f3cc6a56e` (merged into branch as `91d31a4f06e5cf3540dead1b3fd470e5d4cb905c`) |
| Worktree branch | `pdlc/SPEC-0194-cli-contract-inventory-and-commander-runtime-dependency-decision` |
| Host | Darwin arm64, macOS 27.2.1 |
| Runtime | Node `v24.22.3`, npm `11.19.1` |
| Package engine | `node >=24`; `"type": "module"`; runtime dependencies `0` (unchanged) |
| Golden contract fixture | `scripts/lib/fixtures/cli-contract-v1.json`, 134,234 bytes |
| Fixture SHA-256 | `1d48e35c5c4d68b20e491da9b06853166d89a56426b9a47eb9ab8be300b8f955` |
| Contract test | `scripts/lib/cli-contract.test.mjs` — 9 tests, 9 pass, 0 fail |

**Main guardrail maintenance context (not a SPEC-0194 change):** main commit
`3b4ad838a167087ab3b0374cc094cf0f3cc6a56e`
(`fix(architecture): keep TS migration guardrail tolerant of additive slices`,
merged into this branch as `91d31a4f06e5cf3540dead1b3fd470e5d4cb905c`) made the
SPEC-0192 TypeScript migration guardrail's typed-module/test/fixture/rule
assertions additive-tolerant while keeping legacy production ratchets. That
maintenance is main history, not a file changed by SPEC-0194; the diff from
`main` remains exactly the 7 declared files and the full lib suite is green.

## Reproducible inventory and fixture counts

```sh
wc -l < bin/peritia.mjs                                                     # 1126
rg -c '^const [A-Z0-9_]+_HELP = `' bin/peritia.mjs                          # 43
rg -c '^const [A-Z0-9_]+_SCRIPT ' bin/peritia.mjs                           # 22
rg -c 'await forward\(' bin/peritia.mjs                                     # 14
rg -c 'hasOwn\(' bin/peritia.mjs                                            # 7 occurrences (6 call sites + helper definition)
sha256sum scripts/lib/fixtures/cli-contract-v1.json
# 1d48e35c5c4d68b20e491da9b06853166d89a56426b9a47eb9ab8be300b8f955
```

Observed source/runtime inventory (actual baseline `bin/peritia.mjs`, not
guessed):

- 1,126 lines, 43 help template constants, 22 resolved script path constants
  (+ `PACKAGE_FILE`), 8 wrapper option sets (27 entries), 14 `forward()` call
  sites, 6 `hasOwn()` call sites + 1 helper definition (7 `hasOwn(`
  occurrences), imports only
  `node:child_process`/`node:fs`/`node:path`/`node:url`.
- 2 top-level commands (`init`, `doctor`), 9 noun families, 31 verbs = 33
  command forms and 43 help texts (1 root + 2 top-level + 9 noun + 31 verb).
- 22 unique legacy script targets (20 under `scripts/`, 2 under
  `skills/bootstrap-project-harness/scripts/`).
- Observed exit codes exercised by frozen cases: `0`, `1`, `2`, `64`.
- Top-level validators (`validateTopLevelArgs`) reject a missing next token or
  a token starting with `--`, but accept and forward an empty string; observed
  and frozen: `init --project "" --json` from an isolated project directory
  exits 0 and writes `.peritia/profile.json` for the caller cwd. `skill lint
  --root ""` rejects empty at the wrapper.

Frozen fixture (`cli-contract-v1`): 43 help texts with `-h` aliases/root
`help`, 6 help overrides, 88 wrapper-owned error cases, prototype-key rejection
for 9 nouns x 6 keys (+4 extra variants: evidence `--help`/`--json`, spec
`--json`, capability `--json`), 12 golden command cases, 37 wrapper/direct
parity cases. Nine of the 12 golden cases carry direct-script parity covering 6
distinct scripts; parity cases cover 19 distinct target scripts; together they
cover all 22 legacy script targets (parity alone omits `scripts/check-evidence.mjs`,
`scripts/activation-rollback.mjs` and
`skills/bootstrap-project-harness/scripts/harness-state.mjs`, which appear in
golden cases; three scripts overlap: `scripts/eval.mjs`,
`scripts/check-review-gate.mjs`,
`skills/bootstrap-project-harness/scripts/bootstrap-rust.mjs`). It stores no
timestamps, temp paths, absolute checkout paths or generated secrets; the test
recursively verifies that. Normalization replaces only the isolated temp
workspace root (raw and realpath) with `<BASE>`, the repository path (raw and
realpath) with `<REPO>`, and `<VERSION>` with local `package.json` version;
exit codes, stdout/stderr selection, whitespace, argument order and error
wording are not normalized. Path-dependent digests in `spec contract`/
capability/activation JSON are asserted through non-digest fields plus exact
wrapper/direct parity, never as literal frozen digests.

## Model-free test and check results

Run in the SPEC-0194 worktree against current `main` above:

| Command | Result |
| --- | --- |
| `node --test scripts/lib/cli-contract.test.mjs` | **pass — 9 tests, 9 pass, 0 fail** |
| `node --test scripts/lib/cli.test.mjs` | **pass — 32 tests, 32 pass, 0 fail** |
| `node --test scripts/lib/*.test.mjs` | **pass — 641 tests, 641 pass, 0 fail** |
| `npx tsc --noEmit` | pass (exit 0) |
| `npm run --silent boundaries` | pass (exit 0): `no dependency violations found (134 modules, 404 dependencies cruised)` |
| `node scripts/check-docs-assurance.mjs` | pass (exit 0): 6 documents, 2 SVG diagrams, 4 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings |
| `node scripts/check-capability-transparency.mjs` | pass (exit 0): `ok capability transparency — 6 documents checked` |
| `node scripts/check-catalog.mjs` | pass (exit 0): `ok check catalog — 15 checks, 4 profiles, 7 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-evidence.mjs` | pass (exit 0): `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store /Users/wendell/.local/share/opencode/evals/runs` |
| `node scripts/validate-skills.mjs --root skills` | pass (exit 0): `Scanned 18 SKILL.md across 1 roots.` / `All clear.` |
| `node scripts/eval.mjs check --root skills` | pass (exit 0): `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged.` / `No findings.` (pre-existing unverified-target warnings observed) |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0194-cli-contract-inventory-and-commander-runtime-dependency-decision.md --base main` | pass (exit 0): `ok /Users/wendell/code/personal/public/peritia/.lane/trees/SPEC-0194-cli-contract-inventory-and-commander-runtime-dependency-decision/docs/specs/active/SPEC-0194-cli-contract-inventory-and-commander-runtime-dependency-decision.md — contract holds` |
| `git diff --name-only main` / `git diff --name-only main...HEAD` | exactly the 7 declared files |
| `git diff --check` | clean (no trailing whitespace) |
| normal pre-commit hook on follow-up commit | pass (validate-skills, boundaries, eval check, eval-lab/lib/bootstrap/sensor/evidence checks) |

Exact `git diff --name-only main` output after the follow-up commit:

```text
docs/analysis/architecture/cli-contract-inventory.md
docs/decisions/ADR-0011-commander-cli-runtime-dependency.md
docs/decisions/README.md
docs/evals/cli-contract-inventory.md
docs/specs/active/SPEC-0194-cli-contract-inventory-and-commander-runtime-dependency-decision.md
scripts/lib/cli-contract.test.mjs
scripts/lib/fixtures/cli-contract-v1.json
```

## Golden fixture/test coverage and isolation

`scripts/lib/cli-contract.test.mjs` executes only model-free temp-fixture
subprocesses of `bin/peritia.mjs` and direct legacy scripts under
`mkdtempSync(join(tmpdir(), "peritia cli contract "))`; `HOME`,
`XDG_CONFIG_HOME`/`XDG_DATA_HOME`/`XDG_CACHE_HOME`, `TMPDIR`,
`LC_ALL=C`/`LANG=C`/`LC_MESSAGES=C`, `TZ=UTC`, `GIT_CONFIG_NOSYSTEM=1` and
`GIT_CEILING_DIRECTORIES=<base>` are isolated, and every workspace/sentinel dir
is removed via `t.after`. No repository or real user/global directory is
written; no network, npx, model or paid draw is used.

- Help/version: all 43 help texts + aliases, 6 help overrides, `--version`/`-v`
  and ignored trailing args compared exactly; `NODE_OPTIONS --import` temp
  preload sentinel records process argv and proves exactly one process (the
  wrapper) started, no child.
- Wrapper invalid invocations: all 88 cases (missing/unknown noun/verb,
  unknown/short option, duplicate `skill lint --root`, missing value/value
  starting `--`, extra positional, `--`, help+invalid precedence across
  init/doctor/skill/activation/bootstrap/capability) assert exit 2, empty
  stdout, exact stderr and sentinel no-child; workspace snapshot unchanged.
- Prototype keys: `constructor`, `toString`, `__proto__`, `hasOwnProperty`,
  `valueOf`, `prototype` across all 9 dispatch tables/variants assert unknown
  verb exit 2, empty stdout, exact stderr and no child.
- Golden cases (12): exact normalized stdout/stderr/status + wrapper/direct raw
  parity where applicable for `init` comma hosts, duplicate `--project`
  last-wins, and empty `--project ""` resolving to cwd; `eval list --json`,
  `eval check`, `review gate` JSON/text (including `healthy copy.json`),
  `bootstrap state --json` readable (`0`) and unreadable (`64`), `bootstrap
  rust --json`, `evidence audit --json` missing store, `activation rollback
  --json` missing receipt (`1`). Nine of the 12 golden cases carry direct-script
  parity covering 6 distinct scripts; init cases verify only the explicit
  project profile is created and the other duplicate target stays empty.
- Parity/passthrough cases (37): exact wrapper/direct raw parity over 19
  distinct target scripts (combined with the 6 distinct golden direct-script
  targets, all 22 legacy script targets are covered; parity alone omits
  `scripts/check-evidence.mjs`, `scripts/activation-rollback.mjs` and
  `skills/bootstrap-project-harness/scripts/harness-state.mjs`); paths with
  spaces (`skills root`, `broken root`, `skills dir`, `project with spaces`,
  `SPEC-0001-demo.md`), comma host lists, duplicate options,
  missing/unknown/extra args, JSON path checks, `--` forwarded to legacy
  (`unknown flag --`, exit 2), help-with-`--`, bootstrap exit 64, evidence
  query 0/1/2, spec/implementation/frontier/project error parity, capability
  list/show/doctor JSON, activation plan/apply/refused and init/doctor parity.
  All four observed exits `0/1/2/64` are covered; the full workspace snapshot
  is unchanged after the read-only/refused parity run.
- Top-level valid `init` parity runs wrapper and direct `profile-init.mjs` on
  two equivalent isolated projects and compares profile contents + normalized
  output; the golden empty `--project ""` case freezes the validator empty-value
  quirk on a dedicated isolated project directory.
- Drift sensitivity: fixture hash is pinned in the test; a synthetic
  one-character help mutation fails the exact comparator and adding one byte to
  the fixture fails the pinned hash.

## ADR-0011 verification (observed at planning/implementation)

Commands (no dependency/lock/package/archive code change):

```sh
npm view commander@15.1.0 version license engines dependencies peerDependencies \
  optionalDependencies dist bin main type files _hasShrinkwrap --json
node -e 'const l=require("./package-lock.json"); console.log(l.packages["node_modules/commander"])'
```

Observed:

| Field | Observed value |
| --- | --- |
| Version | `15.1.0` (existing dev-transitive lock pin matches; no version guessed) |
| License | `MIT` (registry, lockfile, installed dev copy `LICENSE`) |
| Engines | `node >=22.12.0`; repo `>=24`; observed Node `v24.22.3` |
| Runtime deps | none (`dependencies`/`peerDependencies`/`optionalDependencies` absent); `_hasShrinkwrap: false`; no install script observed |
| Lock entry | `node_modules/commander` `dev: true`, `resolved https://registry.npmjs.org/commander/-/commander-15.1.0.tgz`, `license: MIT`, `engines.node: >=22.12.0` |
| Integrity | `sha512-cgnQ88TRrWcC7pVq46RzJVRMktu3W2RcbnoidnfBsl1bmDCBwJS/udcIZpKoCrbAYYaCqsz1yZCVIgbIaU3ddQ==` (same in registry `dist.integrity` and lockfile) |
| shasum / files / size | `397e6a353fda8e9d4e1eb9e3c0c28644cfd69406`; 12 files; 207,052 bytes unpacked |
| Files observed | `package.json`, `index.js`, 6 `lib/*.js`, `LICENSE`, `typings/index.d.ts`, `package-support.json`, `Readme.md` |
| Repository / maintainers / publish | `git+https://github.com/tj/commander.js.git`; `shadowspawn`, `abetomo`; `_npmUser: abetomo`; `15.1.0` at `2026-11-07T01:27:22.311Z` |
| Provenance/signatures | registry `dist.signatures` present (two key IDs `SHA256:DhQ8wR5APBvFHLF/+Tc+AYvPOdTpcIDqOhxsBHRwC7U`); **no `dist.attestations`/SLSA provenance observed** |
| Advisory limit | No advisory scanner/Dependabot/CodeQL/SBOM was adopted or run; no clean bill of health claimed; human-gated upgrade/advisory review recorded |

No `npm install`, dependency addition, lockfile change, Commander import,
`src/cli` code, `bin/peritia.mjs`, archive allowlist/verifier or consumer-smoke
change was made in this slice. ADR-0011 authorizes implementation only in
SPEC-0195, with hard-constraint re-verification and native/static fallback
(`util.parseArgs`/existing wrapper) if any constraint fails.

## Observed vs unverified

**Observed (this slice):** source counts and options from `bin/peritia.mjs`;
all 43 help/version outputs; all 88 wrapper-owned error paths and no-child
behavior; prototype-key rejection; 12 exact golden outputs; 37 wrapper/direct
parity cases plus golden direct-script cases covering all 22 script targets
(parity alone 19, golden alone 6, three overlap); comma lists, path spaces,
JSON shapes, `--`, duplicate/missing/extra options, the empty top-level
`--project ""` quirk and exits `0/1/2/64`; read-only/refused workspace
snapshots; isolated temp cleanup; fixture hash/path/timestamp hygiene;
Commander registry/lock metadata; all listed checks green.

**Unverified / limits:**

- Child **signal forwarding** (`forward()` re-raises the child signal) is
  source-inspected but not deterministically triggerable through fixed legacy
  scripts with read-only temp fixtures; no signal behavior is claimed.
- Child **spawn-error** branch (`peritia: failed to start ...`, exit 1), wrapper
  **version-read failure** (`--version` with unreadable `package.json`) and
  generic top-level catch exit 1 were not runtime-triggered because tests must
  not mutate repository files.
- **Platforms:** only Darwin arm64 / Node 24.22.3 was measured; Linux/Windows,
  real host installs/global roots, filesystem/permission edge cases and
  real-consumer outcomes are unverified.
- **Path-dependent digests:** `spec contract`, capability discovery and
  activation apply digests include absolute paths; literal digests are not
  frozen (only non-digest JSON fields + exact wrapper/direct parity).
- **Legacy breadth:** deep valid-state legacy behaviors remain covered by the
  existing `scripts/lib/cli.test.mjs` suite and `docs/cli.md`; the new golden
  suite focuses on the wrapper contract and representative temp-fixture paths.
- **External diagnostics:** `skill lint` (and other delegated scripts) can emit
  host/locale/platform-dependent `git` diagnostics; tests isolate `LC_ALL=C`
  and assert wrapper/direct parity rather than freezing external tool wording.
- **Commander runtime/archive:** actual `commander` import/execution,
  dependency-cruiser confinement rule evidence, exact archive file closure/
  manifest/integrity verification, offline extracted-archive smoke and
  consumer no-`node_modules` execution are deferred to SPEC-0195; no runtime or
  archive behavior is claimed here.
- **Security scanning:** no advisory scanner/SBOM/clean-scan claim is made;
  tarball bytes were not re-downloaded/hashed in this slice (lock/registry/
  installed metadata compared only); registry signatures are not full SLSA/PKI
  attestation.
