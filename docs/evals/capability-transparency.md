# Capability discovery and evidence transparency (SPEC-0161 / #101)

Model-free evidence for the V2.15.0 static consumer-transparency slice. The
static capability value sheets, service-category map and README host table now
make interfaces, prerequisites, observable outcome, effect/authority,
recovery/limitations, availability and evidence maturity explicit, and a
dependency-free checker validates the claims against `skills.index.json`,
`docs/cli.md`, the accepted glossary vocabulary, the README host order and
local evidence links. No registry, profile resolver, schema, CLI command,
runtime dependency, paid/model draw or live host trial is introduced.

## Pinned inputs

| Field | Value |
| --- | --- |
| Consumer claim authority | [`docs/capabilities.md`](../capabilities.md) (existing value-sheet prose plus `### Consumer claim` tables and the `## Capability and skill coverage map`) |
| Service map | [`docs/product/service-blueprint.md`](../product/service-blueprint.md) `## Service-category map` |
| Host order | [`README.md`](../../README.md#integration) `## Integration` table: OpenCode -> GitHub Copilot CLI -> Claude Code, then Codex |
| Skill inventory | [`skills.index.json`](../../skills.index.json) (18 indexed skills) |
| CLI contract | [`docs/cli.md`](../cli.md) (CLI0–CLI3 documented commands; CLI4 planned) |
| Glossary | [`docs/glossary.md`](../glossary.md) (49 terms, including **Engineering capability**, **Service category**, **Host** and **Evidence maturity**) |
| Checker | [`scripts/lib/capability-transparency.mjs`](../../scripts/lib/capability-transparency.mjs) pure rules; [`scripts/check-capability-transparency.mjs`](../../scripts/check-capability-transparency.mjs) CLI wrapper |
| Unit tests | [`scripts/lib/capability-transparency.test.mjs`](../../scripts/lib/capability-transparency.test.mjs) |
| Runtime | Node v24.22.3; no dependencies |
| Paid/model/network | None; no new eval arm, paid draw, live host session or external install |

## Commands and observed results

```sh
node scripts/check-capability-transparency.mjs
# ok capability transparency — 6 documents checked

node --test scripts/lib/capability-transparency.test.mjs
# 8 tests, 8 pass, 0 fail

node scripts/check-evidence.mjs
# 6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b;
# store /Users/wendell/.local/share/opencode/evals/runs

node --test scripts/lib/*.test.mjs
# 335 tests, 335 pass, 0 fail

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0161-capability-transparency.md
# ok docs/specs/active/SPEC-0161-capability-transparency.md — contract holds
```

The checker validates: all required claim fields in every capability section;
backticked skill references against `skills.index.json`; every indexed skill's
presence in the coverage map; documented `peritia` command references against
`docs/cli.md`; availability and evidence-maturity values against the accepted
sets; a local provenance link per claim; the glossary **Host** and **Evidence
maturity** terms and vocabulary; README host priority order and priority
numbers; relative Markdown links in the changed docs; and that planned features
are not labelled `available`. The unit test covers positive and negative
fixture roots, link resolution, host order, vocabulary violations and the real
repository. It is a structural claim check, not semantic proof of the prose.

## Model-free selection walkthrough

Author walkthrough performed after the claim tables and service map were
updated, using only local Markdown and commands (no model, network or live host
session). Effort is the author's observed document lookups and approximate
reading time; it is not an independent human usability study.

### 1. Review a change against its spec before merge

- **Need.** "I need a read-only review of a diff against its source spec before
  merge, without the review tool editing or merging."
- **Selection path.** `README.md` `## Capabilities` -> Continuous Engineering
  Assurance row -> [`docs/capabilities.md`](../capabilities.md) claim table
  (Interfaces: `review-code`, `peritia review packet`, `peritia review gate`,
  `peritia evidence run`, `peritia evidence audit`). The service-category map
  row `Assure` links to the same claim fields; `docs/cli.md` confirms the
  review/evidence commands and their read-only/gate boundaries.
- **Chosen capability.** Continuous Engineering Assurance with `review-code`
  for the diff-vs-spec verdict, or `peritia review packet` plus
  `peritia review gate` when an explicit fail-closed gate over caller-supplied
  trust is needed. The claim states read-only assessment and no merge
  authority, and separates `available` from `current` deterministic /
  `inconclusive` general evidence.
- **Effort.** 3 document lookups and 1 claim-table read; about 2 minutes and 0
  command errors.
- **Errors/ambiguities found.** Before this slice the service map's single
  "Maturity / limitation" column mixed availability with evidence strength,
  and the value sheet had no single place naming real interfaces or authority
  limits. Fixed by the per-capability claim table and split service-map columns;
  the remaining distinction between the `review-code` verdict and the
  `review gate` policy decision is explicit in the claim and CLI contract.

### 2. Groom an ambiguous backlog item and preserve the accepted decision

- **Need.** "Turn a rough backlog note into a small ready spec, and record the
  architecture decision we agreed, without inventing product direction."
- **Selection path.** `README.md` -> Intent Preservation -> capability claim
  table (Interfaces: `capture-idea`, `process-inbox`, `groom-backlog`,
  `write-implementation-prompt`, `implement-from-prompt`, `record-decision`;
  CLI operations `peritia spec check`, `peritia spec contract`,
  `peritia spec project` and related read-only helpers). The coverage map
  confirms all six skills belong to the capability, while the service-category
  map's `Discover` and `Engineer` rows point to that claim as presentation
  groupings.
- **Chosen capability.** Intent Preservation, starting with `capture-idea` if
  the input is raw and `groom-backlog` for the ready spec; `record-decision`
  records any confirmed ADR. If a material branch is still open, the claim
  points to `find-blind-spots` (Engineering Discovery) for a bounded interview.
- **Effort.** 3 document lookups and 1 `docs/cli.md` table check; about 2
  minutes and 0 command errors.
- **Errors/ambiguities found.** A service category named Discover and an
  Engineering capability named Engineering Discovery can be confused on a fast
  read. The coverage map and service-map preamble state that categories are
  presentation groupings, not capabilities or profiles; recorded as a residual
  navigation ambiguity rather than adding a new profile or catalogue.

### 3. Language-specific judgment for an unsupported language (honest refusal)

- **Need.** "I need language-specific architectural judgment and a local scan
  for a Java or Kotlin codebase, like the Python and Rust luminaries."
- **Selection path.** `README.md` Engineering Expertise row -> capability claim
  (Interfaces: `python-luminary`, `rust-luminary`; CLI operations: none because
  scans are bundled). The claim's recovery/limitations field and coverage map
  show only Python and Rust scanners; there is no Java, Kotlin or Go skill in
  `skills.index.json`.
- **Chosen capability.** Honest refusal of the unsupported language-specific
  claim. Fallback named by the claim: `review-code` for diff-vs-spec review and
  `audit-code-quality` for language-agnostic debt findings, while Python/Rust
  specific scans are not claimed for those files.
- **Effort.** 3 document lookups; about 3 minutes including one claim edit and
  re-check.
- **Errors/ambiguities found.** The first draft claim listed the two luminary
  skills but did not name the unsupported-language boundary. Added an explicit
  recovery/limitation clause ("no luminary covers other languages such as Java,
  Kotlin or Go, so fall back to `review-code` or `audit-code-quality`") and
  re-ran the checker green.

### 4. Planned-only functionality boundary: contextual profiles or resolver (honest refusal)

- **Need.** "Enable per-project contextual activation, select only relevant
  skills through profiles, or ask a `peritia` resolver/doctor/registry which
  capabilities apply."
- **Selection path.** `README.md` Try it/Integration sections and capability
  table -> availability labels (`planned`/not available for profiles, resolver,
  doctor, registry and distribution). [`docs/capabilities.md`](../capabilities.md)
  claim availability fields and coverage map repeat the same boundary;
  [`docs/cli.md`](../cli.md) migration map records CLI4 profiles/activation as
  later work and CLI0–CLI3 as the delivered read-only/evaluation surface;
  [`docs/product/service-blueprint.md`](../product/service-blueprint.md)
  cross-cutting activation paragraph says manual on-demand today.
- **Chosen capability.** Honest refusal for profiles/resolver/doctor/registry:
  they are `planned`/not available in this slice. Fallback: manual per-skill
  symlinks/copies into the chosen Host directory (README integration table,
  priority OpenCode -> GitHub Copilot CLI -> Claude Code, all documented and
  untested here) or the repository-local OpenCode `"skills": ["./skills"]`
  configuration.
- **Effort.** 2 document lookups plus the README host table; about 1–2 minutes
  and 0 command errors.
- **Errors/ambiguities found.** The quick-start shell example used the Claude
  Code host while the priority order puts OpenCode first; changed the example
  to OpenCode and kept all host rows explicitly documented/untested so no
  trial evidence is implied. No resolver/doctor/registry interface was
  invented.

## Limitations and honest boundaries

- This slice is static documentation plus a model-free claim checker. It does
  not build a resolver, profile model, registry, schema, generated catalogue,
  installer, distribution channel, doctor command, new CLI command or runtime
  dependency; #68/#69/#89 own later context/CLI work.
- Evidence maturity labels cite existing published pages
  ([`coverage.md`](coverage.md) and the linked evidence pages under
  `docs/evals/`); no new paid/model draw, behavioral arm, live Host session or outcome
  measurement was run. Host support is documented/untested, not claimed as
  tested.
- The walkthrough is a model-free author check for discoverability and honest
  refusal/fallback, not a measured usability study. It records the document
  gaps found and the edits made; the checker proves structural claim
  consistency, not that prose judgment is semantically complete.
- Only the spec's declared files were changed; glossary terms **Host** and
  **Evidence maturity** were already present and were not duplicated, and
  canonical historical evidence, frozen protocol, skills, runner, policy and
  `docs/guides/getting-started.md` were left untouched.
