# Frozen golden parity vectors for capability profile/resolver/discovery/first-run — model-free evidence (`SPEC-0239`)

Status: model-free evidence for `SPEC-0239` (`V2.33.0`, `TASK-264`, issue
`#106`), the `F6 CapabilityProfile` part of the Tier 2 frozen golden parity
closure. Observed on one macOS arm64 host: Darwin `27.2.0`, arm64, 14 logical
CPUs, `38654705664` bytes memory, Node `v24.22.3`, npm `11.19.1`, Git `2.56.1`,
TypeScript `7.0.2`, `oxlint@1.98.0`, `dependency-cruiser@18.9.1`, package
`agent-skills@1.1.0-preview.1`. Model/API cost: **$0, 0 tokens, 0 paid/model
calls**; no network call, paid run, push, tag, publication or repository/global
mutation is involved. The worktree's gitignored `node_modules/` was copied
offline from the already installed exact-pinned checkout (`package-lock.json`
unchanged); no `npm install` or network download ran. Temp state used only
isolated OS temp directories that were removed in `finally` blocks.

- **Pinned baseline:** `843e64d58742346fab981aa47182860b04979910` (`843e64d`),
  base of branch
  `pdlc/SPEC-0239-frozen-golden-parity-vectors-profile-store-query-assurance-projections`.
  Every expected output was captured from the existing strict-TS owners at this
  revision before the fixture was frozen.
- **Declared change set (exactly ten files):** the spec, three frozen fixtures
  under `scripts/lib/fixtures/`, three model-free parity tests under
  `scripts/lib/`, and three evidence pages under `docs/evals/`.

## 1. Fixture

- Path: `scripts/lib/fixtures/capability-profile-parity.json`
- Schema tag: `peritia/capability-profile-parity/1`; schema version `1.0.0`
- Case count: **9** (`profile_vectors` 3, `resolver_vectors` 1,
  `discovery_vectors` 1, `first_run_vectors` 3, `doctor_vectors` 1)
- Size: **99249 bytes**
- SHA-256: **`5409d290350355f903ea0785218490e0b0e68bb31a951220fab0f601bce0cc31`**
- All inputs are fixed synthetic caller facts with fixture-relative paths only;
  the fixture text has no secret patterns or absolute-path prefixes
  (`/Users`, `/home`, `/tmp`, `/private`, `/etc`, URLs). Expected outputs are
  root-independent.

### Case matrix

| Owner (`src/capabilities/profiles/`) | Vector(s) | Pinned expected outputs |
| --- | --- | --- |
| `model.ts` `parseProfile` | `parse-accept-normalized`, `reject-wrong-version`, `reject-unknown-field` (3) | Full normalized `profile` (`extends`/`hosts`/`enabled`/`disabled`/`manual`/`required`/`capabilities`/`pins`/local `profiles`) or `profile: null` with exact sorted diagnostics (`profile-version`, `profile-unknown-field`) |
| `resolver.ts` `resolveCapabilityProfile`/`applyCapabilityPlan` | `blocked-required-pin-observation-idempotent` (1) | Full resolution object incl. plan operations/summary, digest, hosts, skills, required reports, diagnostics, shadows, readiness; `required-disabled` blocked required gate; verified version/digest pins; observed unmanaged directory and symlink states; in-memory `observed_after_first`; repeat digest/plan summary; `observed_after_repeat` equals `observed_after_first` |
| `discovery.ts` `discoverCapabilities`/`listCapabilities`/`showCapability`/`doctorCapabilities` | `hosts-occurrences-shadows-and-views` (1) | Full discovery result/digest, host statuses/priority (available/unavailable/unknown) plus unsupported/unknown host diagnostics, occurrences/ownership/shadows/overlaps, and full `list`/`show`/`doctor` views |
| `first-run.ts` `buildFirstRunProfile` | `defaults`, `override-hosts-profile-extras`, `reject-unsupported-host` (3) | Full builder results: default `core`/`opencode` compact profile; override host priority/profile/extra skill normalization; rejected unsupported hosts/profile diagnostics with `profile: null` |
| `first-run.ts` `projectDoctor` | `profile-scoped-filtered-digest` (1) | Full profile-scoped doctor result/digest: only referenced skills (`alpha`, `beta`, `delta`, `gamma`; unrelated `zeta` filtered), filtered roots/overlaps/diagnostics/readiness/summary |

### Parity, determinism and negative observations

- The test pins schema tag/version, section counts, case count, byte length and
  SHA-256 constants; it compares every owner output with `assert.deepEqual`,
  checks digest shape with `^sha256:[a-f0-9]{64}$`, and deep-compares every
  input facts object before/after each call (including `ObservedState`) to
  prove no input mutation.
- Resolver vector proves a blocked required gate (`required-disabled`,
  `readiness.blocking: true`), verified pin/observation state, deterministic
  plan/digest, and repeat-plan idempotence through `applyCapabilityPlan`
  (`observed_after_repeat` equals `observed_after_first`) without filesystem
  effects.
- A temp-only negative control writes four mutated copies (expected profile
  output, expected resolver digest, case count, schema version) to an OS temp
  directory, asserts each file hash drifts from the frozen SHA-256, asserts
  `verifyFixture` throws for each mutation independent of the file-hash check,
  and asserts the repository fixture text and SHA-256 remain untouched.
- Fixture scan rejects secret/absolute-path content; source self-scan checks
  the new `.mjs` test source/code for forbidden tokens (`any`, `as` assertions,
  non-null `!`, `@ts-ignore`/`@ts-expect-error`/`@ts-nocheck`) and undeclared
  effect/network imports; the scan passes.
- The strict-TS owners are imported directly; F6 has no `scripts/lib` wrapper.
  No CLI vector was added to this fixture; the unchanged existing
  `profile-resolver.test.mjs`, `capability-discovery.test.mjs` and
  `first-run.test.mjs` suites exercise the read-only top-level CLI entry
  points.

## 2. Exact model-free commands and results

Run from the worktree root with the host/tool versions above.

| Command | Observed result |
| --- | --- |
| `node --test scripts/lib/capability-profile-parity.test.mjs` | exit 0 — `tests 5`, `pass 5`, `fail 0` |
| `node --test scripts/lib/profile-resolver.test.mjs` | exit 0 — `tests 22`, `pass 22`, `fail 0` |
| `node --test scripts/lib/capability-discovery.test.mjs` | exit 0 — `tests 11`, `pass 11`, `fail 0` |
| `node --test scripts/lib/first-run.test.mjs` | exit 0 — `tests 15`, `pass 15`, `fail 0` |
| `node --test scripts/lib/evidence-store.test.mjs` | exit 0 — `tests 24`, `pass 24`, `fail 0` |
| `node --test scripts/lib/evidence-store-io.test.mjs` | exit 0 — `tests 19`, `pass 19`, `fail 0` |
| `node --test scripts/lib/evidence-context.test.mjs` | exit 0 — `tests 20`, `pass 20`, `fail 0` |
| `node --test scripts/lib/evidence-assurance.test.mjs` | exit 0 — `tests 12`, `pass 12`, `fail 0` |
| `node --test scripts/lib/evidence-review-ready.test.mjs` | exit 0 — `tests 11`, `pass 11`, `fail 0` |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 988`, `pass 988`, `fail 0` |
| `npm run --silent selftest` | exit 0 — evals `tests 575` pass 575 fail 0; lib `tests 988` pass 988 fail 0; bootstrap `tests 90` pass 90 fail 0; staleness `tests 7` pass 7 fail 0; rust-luminary `tests 4` pass 4 fail 0; src TS `tests 33` pass 33 fail 0; sensor parity `2/2 fixtures in parity` |
| `npm run --silent typecheck` | exit 0 — TypeScript `7.0.2` `tsc --noEmit` |
| `npm run --silent lint:code` | exit 0 — `ok code lint — 85 findings across 70 files match 85 explicit baseline entries; 0 new, 0 stale` |
| `npm run --silent boundaries` | exit 0 — `no dependency violations found (194 modules, 607 dependencies cruised)` |
| `npm run --silent release:check` | exit 0 — `ok consumer smoke — archive agent-skills@1.1.0-preview.1 (1); checks 17; isolated HOME unchanged; workspace cleaned` |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `ok docs assurance — 7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-catalog.mjs` | exit 0 — `ok check catalog — 20 checks, 4 profiles, 8 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots. All clear.` |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0239-frozen-golden-parity-vectors-profile-store-query-assurance-projections.md --base 843e64d` | exit 0 — contract holds on the committed ten-file change |

## 3. Focused suite totals and unchanged surfaces

The focused existing suites above total 134 tests (`22 + 11 + 15 + 24 + 19 + 20 + 12 + 11`),
all passing; the new F6 parity suite adds 5 tests. Existing production
source/tests/fixtures/docs, schemas, versions, dependencies, package/lockfile,
CI, prompts, history, glossary, ADRs, policy and authority are unchanged.
The three new fixtures live only under `scripts/lib/fixtures/`;
`contracts/` fixture counts and existing fixtures remain untouched, including
`contracts/evidence/fixtures/review-ready-cross-repo.json` (SHA-256
`3f72db68f718a43ca1a38ea3379c6574ec21a9a231f09d2017a89364ef52f4e2`).

## 4. Honest limits

- Synthetic vectors only: no live external consumer, real host installation,
  real project store, real skill source tree, historical fixture rewrite/rehash,
  network access, paid/model draw, behavioral eval run or repository/global
  write outside isolated temp directories.
- One macOS arm64 host observation; no cross-platform or statistical claim.
- No behavior/output/schema/version/dependency/authority/policy change and no
  new helper/wrapper/CLI/schema/build step. This slice pins existing owners and
  does not close issue `#106`, the `V2.33.0` horizon or remaining slices.
- F6 has no `scripts/lib` wrapper; CLI behavior is covered by the unchanged
  focused suites, not by a new CLI vector in this fixture.
