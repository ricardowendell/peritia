# Minimal D3/D4/D5/D6/D8 diagram and architecture refresh (SPEC-0204 / #114)

Model-free evidence for the `V2.29.0`-coordinated bounded diagram refresh:
D3 component architecture, D4 domain context map, D5 evidence lifecycle, D6
activation state machine and D8 actual dependency view. The refresh is
documentation/validation only: no production code, runtime, schema, authority,
dependency, package, lockfile, CI, policy, historical record or
`docs/README.md` change was made; D7/D9/D10/D11 remain deferred.

## Provenance and environment

- Baseline commit: `3d181b2` (parent of this slice; `main` after the approved
  scope amendment for the frozen D5 hash expectation update), on top of
  `6ed379078e593255fdcb5cb9b0c29647cae989bb` (`6ed3790`, containing merged
  V2.29.0 slices SPEC-0197–SPEC-0203). D8 was observed at `6ed3790`; the
  architecture layout did not change in `3d181b2`.
- Host: macOS arm64 (Darwin), Node `v24.22.3`, npm `11.19.1`.
- Pinned toolchain: `typescript@7.0.2`, `@types/node@24.19.5`,
  `dependency-cruiser@18.9.1`, `@swc/core@1.16.31`, runtime
  `commander@15.1.0` (unchanged). The existing checkout's installed
  `node_modules` was linked read-only in the worktree only to execute the
  repository's own tests; no dependency or lockfile content was changed.
- D8 graph provenance: `npm run --silent boundaries`
  (`depcruise --config .dependency-cruiser.mjs src scripts bin skills/*/scripts`)
  over config `.dependency-cruiser.mjs`, `tsconfig.json`, parser `@swc/core`
  `1.16.31`.
- D4 analysis reference: `docs/analysis/evidence/domain-context-map.md` and
  `docs/evals/evidence-domain-map.md` (observed at `14c1cf4`); its proposed
  V2.29.0 typed extractions were delivered by SPEC-0199/0200/0201/0202 and are
  labelled actual in D4, with only undelivered items such as `#119` portable
  export/bundles and `#70` native host adapters marked proposed.

## Changed diagram, registry and required-ID scope

- `docs/architecture.md`: refreshed D3 (actual typed pure capabilities,
  `src/adapters/activation|evidence`, `src/cli`, `src/kernel`, legacy
  `scripts/lib` facades, eval lab and skills; known four debt edges;
  current-vs-proposed split with no orchestration); added D4 domain context map
  (`%% diagram-id: D4`) with analytical Intent/Verification/Evidence/Assurance
  and supporting contexts, caller-authority/effect boundaries, current-vs-
  proposed labels and one canonical-source rule; added D8 actual dependency
  view (`%% diagram-id: D8`) with collapsed module/capability graph, observed
  counts and baseline/tool/config provenance; updated rule text only
  factually for the implemented typed layout and boundary/purity rules.
- `contracts/evidence/README.md`: refreshed D5 (`%% diagram-id: D5`) for typed
  structural/eligibility contract boundaries, collector/store adapters,
  read-only query layer, separate pure assessment versus enforced review
  boundary, store states/limits and ADR-0009/ADR-0010 authority limits.
- `docs/analysis/profiles/activation.md`: added D6 activation state machine
  (`%% diagram-id: D6`) with plan-digest/`--yes` approval guards, lock refusal,
  durable journal phases, observed verified restoration versus
  `recovery-required`, rollback drift refusal, interrupted reconciliation,
  no-op idempotence and unknown/malformed refusal.
- `docs/diagrams/README.md`: updated D3 and D5 rows; registered D4, D6 and D8
  rows with owner, canonical source, current status, underlying model/ADR/test/
  commit, regeneration/update, review trigger and accessible-text columns;
  updated owner links and canonical-source rule; no duplicate diagram sources.
- `scripts/lib/docs-assurance.mjs`: added `docs/analysis/profiles/activation.md`
  to `SCOPED_DOCS` (7 scoped documents) and added `D4`, `D6`, `D8` to
  `REQUIRED_DIAGRAM_IDS` (`D1,D2,D3,D4,D5,D6,D8,BP`); deterministic pure,
  dependency-free/no-render/no-network checks unchanged.
- `scripts/lib/docs-assurance.test.mjs`: updated fixture scope/blocks/counts and
  added positive/negative coverage for D4/D6/D8 required IDs, source blocks,
  registry source mismatch, accessible-text reference drift and unregistered
  source-block ID.
- `scripts/lib/evidence-contract-typed.test.mjs`: updated **only** the frozen
  `contracts/evidence/README.md` SHA-256 expectation from
  `e2b3c62567cc2e2bb3e155fbf65fd4ff51605f1ec4021ba8aac4ed0b7b59bd10` to
  `4204276eb26d4fb79c4837bb52871315b726d0c8d40813d56d7ef39804d0e811`
  (approved in scope-amendment commit `3d181b2`, OB-8); every other frozen
  artifact hash, fixture oracle and behavior assertion is byte-for-byte
  unchanged. The hash changed only because the living contract README
  document's D5 diagram/accessible text was refreshed; no evidence contract
  schema, version, fixture, canonical digest, error code, authority or runtime
  behavior changed.
- `docs/evals/diagrams-refresh.md`: this evidence page.

## Commands and observed results

| Command | Observed result |
| --- | --- |
| `node --test scripts/lib/docs-assurance.test.mjs` | exit 0 — `tests 15`, `pass 15`, `fail 0` |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `ok docs assurance — 7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-docs-assurance.mjs --json` | exit 0 — `ok: true`; `documents: 7`, `svgDiagrams: 2`, `mermaidBlocks: 7`, `externalLinks: 3`, `errors: 0`, `warnings: 0`, `findings: []` |
| `node --test scripts/lib/evidence-contract-typed.test.mjs` | exit 0 — `tests 12`, `pass 12`, `fail 0` |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 705`, `pass 705`, `fail 0` |
| `node --test scripts/lib/evals/*.test.mjs` | exit 0 — `tests 575`, `pass 575`, `fail 0` |
| `node --test skills/bootstrap-project-harness/scripts/*.test.mjs` | exit 0 — `tests 90`, `pass 90`, `fail 0` |
| `node scripts/check-sensor-parity.mjs` | exit 0 — `2/2 fixtures in parity` |
| `npx tsc --noEmit` | exit 0 — `TypeScript: No errors found` |
| `npm run --silent boundaries` | exit 0 — `no dependency violations found (162 modules, 524 dependencies cruised)` |
| `node scripts/check-capability-transparency.mjs` | exit 0 — `ok capability transparency — 6 documents checked` |
| `node scripts/check-catalog.mjs` | exit 0 — `ok check catalog — 15 checks, 4 profiles, 7 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots. All clear.` |
| `node scripts/eval.mjs check --root skills` | exit 0 — `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged. No findings.` |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0204-architecture-minimal-d3-d4-d5-d6-d8-diagram-and-architecture-refresh.md --base HEAD~1` | exit 0 — contract holds; one pre-existing `depends_on-asymmetric` warning (SPEC-0202 does not list SPEC-0204 in `blocks:`) |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0204-architecture-minimal-d3-d4-d5-d6-d8-diagram-and-architecture-refresh.md --base main` | exit 0 — contract holds; same pre-existing `depends_on-asymmetric` warning |
| `git diff --check` | exit 0 — clean |
| `git diff --name-only 3d181b2` | exactly the nine declared files |

The D8 boundary baseline was verified from the observed dependency-cruiser
graph: 162 modules (153 repository modules: 1 kernel, 24 capabilities, 9
adapters, 4 CLI, 1 `bin`, 48 top-level scripts, 35 `scripts/lib`, 24 eval-lab,
7 skill `.mjs`; plus 8 Node built-ins and 1 `commander`), 524 dependencies, 0
violations, 0 cycles; the only npm runtime import is `commander` in
`src/cli/main.ts` and `src/cli/errors.ts`; the four known debt edges and three
debt-exception rules are unchanged.

## Accessible-text and registry checks

- Each registered Mermaid source carries its unique `%% diagram-id: <ID>`:
  D2/D3/D4/D8 in `docs/architecture.md`, D5 in `contracts/evidence/README.md`,
  D6 in `docs/analysis/profiles/activation.md`; D1 and BP remain the registered
  static SVGs.
- Each registry row has all nine required columns, a `current` or `proposed`
  status, an existing owner/source/accessible-text document, and the owner and
  accessible-text documents reference the diagram ID or source basename; no
  duplicate IDs or duplicate canonical sources exist.
- Each D3/D4/D5/D6/D8 owner document contains an accessible prose equivalent/
  legend next to its Mermaid block, describing actual paths, direction,
  authority/effect boundaries, states/guards and current-versus-proposed
  labels.
- `docs-assurance` validates links/anchors/registry/Mermaid structural rules
  without rendering, executing snippets, fetching external links or network
  access; its pure-module source check still proves no fs/process/network/
  clock/randomness/model access.

## Scope amendment and frozen-hash update

The initial implementation was blocked because
`scripts/lib/evidence-contract-typed.test.mjs` (delivered by SPEC-0200)
froze the SHA-256 of `contracts/evidence/README.md`, while the D5 refresh
necessarily edits that living document. The approved amendment on `main`
(`3d181b2`, `docs(specs): add frozen D5 hash expectation update to SPEC-0204`)
expanded SPEC-0204 to nine declared files and added OB-8: update **only** that
document's expected SHA-256 while preserving every other frozen artifact hash,
fixture oracle and behavior assertion. Only the one hash line in that test
changed (`e2b3c625...` -> `4204276e...`); no evidence-contract runtime, schema,
fixture, canonical-JSON, error-code, authority or CLI behavior was touched. The
contract README hash legitimately changed because D5's Mermaid diagram and
accessible text were refreshed for the implemented typed contract/store/
collector/gate boundaries. All declared gates are green after this update.

## Limits (observed versus unverified)

- **Static checks only:** docs-assurance proves link/anchor/registry/Mermaid
  structural conventions and SVG safety; it does not prove semantic diagram
  correctness or render output.
- **Unverified rendering:** no browser, GitHub Markdown/Mermaid renderer,
  screenshot service, assistive-technology walkthrough or docs site was invoked;
  desktop/mobile, light/dark themes, label overlap and legibility remain
  unverified.
- **External links advisory:** external links are reported advisory and never
  fetched; no link-health network call was made.
- **Scoped/historical:** only the seven canonical scoped documents, registry
  and registered SVG sources are checked; historical specs, runs and eval pages
  remain exempt provenance and were not rewritten.
- **No model/paid draw, no push/tag:** all execution was model-free local; no
  behavioural eval run directory, paid/model/network call, global mutation or
  tag was created.
