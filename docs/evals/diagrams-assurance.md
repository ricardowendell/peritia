# Baseline diagrams, diagram registry and docs assurance (SPEC-0186 / #114 slice A)

Model-free evidence for the first `V2.26.0` documentation slice: canonical
baseline diagrams D1/D2/D3/D5 with an owner/source/status registry, minimal
README/owner links and truthful service-blueprint drift fixes, plus pure
dependency-free docs-assurance checks exposed as `npm run docs:check` and wired
as a mandatory validate-job step. Catalog parity is updated to 15 checks and 4
profiles. No dependency, lockfile, lockfile-backed renderer, docs site/framework,
architecture/ADR/contract/schema/CLI/code/behavior change, D4/D6–D11 slice,
history rewrite, paid draw or tag was added; `docs/README.md` was not edited.

## Commands and observed results

Environment: macOS arm64, Node `v24.22.3`, npm `11.19.1`, TypeScript `7.0.2`
(pinned development tooling, zero runtime dependency). `npm ci --ignore-scripts
--no-audit --no-fund` installed 51 packages from the existing lockfile; all
commands below are model-free and read-only apart from temporary test fixtures
that are removed in `finally`.

| Command | Observed result |
| --- | --- |
| `node --test scripts/lib/docs-assurance.test.mjs` | exit 0 — `tests 14`, `pass 14`, `fail 0` |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `ok docs assurance — 6 documents, 2 SVG diagrams, 4 Mermaid blocks, 2 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-docs-assurance.mjs --json` | exit 0 — `ok: true`; `summary: { documents: 6, svgDiagrams: 2, mermaidBlocks: 4, externalLinks: 2, errors: 0, warnings: 0 }`; `findings: []`; scope names the 6 canonical documents, `docs/diagrams/README.md` registry and exempt historical prefixes |
| `node scripts/check-docs-assurance.mjs --help` | exit 0 — usage text |
| `node --test scripts/lib/check-catalog.test.mjs` | exit 0 — `tests 11`, `pass 11`, `fail 0` |
| `node scripts/check-catalog.mjs` | exit 0 — `ok check catalog — 15 checks, 4 profiles, 7 intentional differences; 0 errors, 0 warnings` |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 547`, `pass 547`, `fail 0` |
| `node scripts/check-capability-transparency.mjs` | exit 0 — `ok capability transparency — 6 documents checked` |
| `npx tsc --noEmit` | exit 0 — `TypeScript: No errors found` |
| `npm run --silent boundaries` | exit 0 — `✔ no dependency violations found (129 modules, 385 dependencies cruised)` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store /Users/wendell/.local/share/opencode/evals/runs` |
| `node --test scripts/lib/workflow-security.test.mjs` | exit 0 — `tests 13`, `pass 13`, `fail 0` (existing workflow pins/permissions preserved) |

The docs-assurance CLI reads only the 6 canonical documents in
`SCOPED_DOCS` (`README.md`, `docs/architecture.md`, `contracts/evidence/README.md`,
`docs/diagrams/README.md`, `docs/product/service-blueprint.md`,
`CONTRIBUTING.md`), the registry and registered SVG sources; link targets are
read for anchor checks. It exits `0` clean, `1` on
document/diagram/security/link/anchor/drift findings and `2` on usage/read/parse
errors, supports deterministic text and `--json` output, and never renders,
fetches external links, calls a model, executes a checked snippet or modifies a
file.

## Diagram registry matrix

Canonical sources and owner/status metadata are maintained in
[`docs/diagrams/README.md`](../diagrams/README.md) and validated by
docs-assurance:

| ID | Title | Owner document | Source | Status | Underlying model / ADR / test / commit | Regeneration / update | Review trigger |
| --- | --- | --- | --- | --- | --- | --- | --- |
| D1 | Product conceptual model | [`docs/diagrams/README.md`](../diagrams/README.md) | [`docs/diagrams/product-model.svg`](../diagrams/product-model.svg) | current | `SPEC-0186`; `docs/architecture.md#capability-model`; `README.md#how-it-works`; `scripts/lib/docs-assurance.test.mjs` | Edit the static SVG directly; keep title/desc, <=7 major nodes, legend, accessible text and README link in sync | Any change to product capabilities, intent/authority, checks/observations, evidence or the decision loop |
| D2 | System context (C4-style) | [`docs/architecture.md`](../architecture.md) | [`docs/architecture.md`](../architecture.md) (`%% diagram-id: D2`) | current | `docs/architecture.md#context`; `ADR-0007`; `ADR-0008`; `scripts/lib/docs-assurance.test.mjs` | Edit the D2 Mermaid block in place; keep marker, legend and registry row in sync | Any new documented host, integration, CLI surface, external boundary or network/model default change |
| D3 | Current component architecture | [`docs/architecture.md`](../architecture.md) | [`docs/architecture.md`](../architecture.md) (`%% diagram-id: D3`) | current | `docs/architecture.md#rules`; [`docs/evals/architecture-core.md`](architecture-core.md); `ADR-0007`; `ADR-0008`; `scripts/lib/docs-assurance.test.mjs` | Edit the D3 Mermaid block in place; keep marker, current-vs-proposed split, legacy-exception arrows and registry row in sync | Any change to repository layout, import direction, kernel rules, TypeScript capability paths or known legacy exceptions |
| D5 | Evidence lifecycle | [`contracts/evidence/README.md`](../../contracts/evidence/README.md) | [`contracts/evidence/README.md`](../../contracts/evidence/README.md) (`%% diagram-id: D5`) | current | [`contracts/evidence/README.md`](../../contracts/evidence/README.md); `ADR-0002`; `ADR-0009`; `scripts/lib/docs-assurance.test.mjs` | Edit the D5 Mermaid block in place; keep marker, authority/gate boundary text and registry row in sync | Any change to the evidence contract, review gate/enforced boundary, freshness/relevance/lineage rules or ADR-0009 limits |
| BP | Service blueprint (target state) | [`docs/product/service-blueprint.md`](../product/service-blueprint.md) | [`docs/diagrams/service-blueprint.svg`](../diagrams/service-blueprint.svg) | proposed | [`docs/product/service-blueprint.md`](../product/service-blueprint.md); [`docs/product/vision.md`](../product/vision.md); `SPEC-0186`; `scripts/lib/docs-assurance.test.mjs` | Edit the SVG directly and keep the service-blueprint text equivalent, tables and registry row in sync | Any change to service categories, consumer journeys, touchpoints or availability claims |

D1 is an editable static SVG (viewBox `0 0 760 960`, `<title>`/`<desc>`,
`role="img"`, `aria-labelledby`, `data-diagram-id="D1"`, neutral slate palette,
five major stage nodes plus a legend, no scripts/event handlers/javascript/
`data:`/remote href/`foreignObject`/embedded external assets). D2 separates the
local no-network/no-model default boundary from hosted/optional surfaces and
marks consumer orchestration planned/not shipped. D3 shows current paths and
import direction (`bin/peritia.mjs` and `scripts/*.mjs` entry points,
`src/capabilities/*`, `scripts/lib/*`, explicit effect adapters,
`src/kernel/contracts/markdown.ts`, isolated `scripts/lib/evals/`, portable
`skills/*/`), three known legacy exceptions, and a separate ADR-0007/ADR-0008
proposed-direction subgraph marked not shipped. D5 separates caller-supplied
authority and pure assessment exits (`0`/`2`) from the enforced boundary exits
(`0`/`1`/`2`), current-subject/immutable-parent lineage and explicit no-PKI/
no-sandbox limits. The existing service-blueprint SVG is retained; V2.18/V2.21
drift in `docs/product/service-blueprint.md` (Explore/experiment availability,
stale CLI4 shorthand, progression wording) was corrected truthfully without
rewriting history.

## Positive and negative fixture coverage

`scripts/lib/docs-assurance.test.mjs` exercises the pure module and the CLI over
the real repository plus temporary in-memory/in-temp-tree fixtures:

- **Real repository positive:** clean deterministic text and JSON CLI runs with
  6 scoped documents, 2 SVG diagrams, 4 Mermaid blocks, 2 external-link
  advisories (not fetched), zero findings; `--help` usage; pure module
  dependency/purity assertions (no fs/process/network/clock/randomness/model
  import or call).
- **Markdown links/anchors/images:** valid relative link/self-anchor/image,
  links inside fenced blocks and inline code ignored, unclosed fence finding,
  broken internal link/anchor (self and other document)/image rules,
  GitHub-compatible slug rules (punctuation/parentheses and duplicate `-1`
  anchors), external links/images/mailto advisory-only with no `exists`/network
  touch.
- **Mermaid:** valid D2/D3-style blocks; zero-content and declaration-only
  `content.length < 2` bodies (both assert their distinct `mermaid-empty`
  messages); unrecognized kind, missing flowchart/graph direction, duplicate
  canonical ID, unregistered ID, registry source mismatch, registered block
  missing in source, and an explicitly Mermaid-labeled unclosed fence asserting
  `code-fence-unclosed` with the `"mermaid"` fence message.
- **SVG:** valid accessible SVG with whitespace-only content outside the root;
  malformed XML/unbalanced tags; missing viewBox/role/title/desc;
  multiple-root and leading/trailing non-whitespace text outside the root
  (`svg-malformed`); `<script>`, `on*` event handler, `javascript:` href,
  external href, `foreignObject`, remote `<image>` asset, `data:` URI, external
  asset in `style` url().
- **Registry:** valid parse/validation, missing table/column/field, duplicate
  ID, missing source file, invalid status, missing owner document, missing
  accessible-text document, owner reference missing, missing required baseline
  diagram, registered Mermaid block missing from source.
- **Claims/obsolete commands:** availability expectation valid/wrong/missing
  statement reusing the shared `AVAILABILITY_VALUES` vocabulary, obsolete
  command detected outside fences and ignored inside a fenced block.
- **CLI behavior:** exit 0 clean fixture, exit 1 broken link and unsafe SVG,
  exit 2 unknown option/missing root/unreadable file, historical
  specs/runs/evals exemption fixture, read-only tree snapshot unchanged, fenced
  shell snippet not executed, and static CLI source check for no
  write/network/process calls.
- **Catalog/workflow parity:** `check-catalog.test.mjs` covers 15 checks/4
  profiles, package `docs:check` script drift, missing docs-assurance workflow
  step, `continue-on-error` on docs assurance, missing
  `scripts/check-docs-assurance.mjs`, and existing drift/usage fixtures still
  exit 1/2; the catalog validator never executes checks. Workflow-security tests
  continue to cover pinned actions, read-only permissions and mandatory steps.

## Render review notes (observed vs unobserved)

- **Observed locally (static/source inspection only):** both SVGs parse as
  well-formed XML with a single root element and only whitespace outside it, and
  pass the accessibility/security rules (viewBox, role, non-empty title and desc,
  no forbidden elements/attributes/references); D1
  source review confirms 5 major stage nodes plus legend box, neutral slate
  colours on white, 26px/20px/14px/12px text sizes and a responsive viewBox; D2,
  D3, D5 and the existing capability-model Mermaid blocks pass fence/declaration/
  body/ID/registry structural checks. No browser, GitHub Markdown/Mermaid
  renderer, screenshot service or docs site was invoked.
- **Unobserved:** actual GitHub rendering of SVG and Mermaid on desktop and
  mobile, light/dark themes, assistive-technology navigation and visual
  legibility/overflow at small widths were not inspected in a rendered browser.
  The SVG `viewBox` and text sizes are designed for legibility, but that is a
  design intent, not a measured visual pass. Visual/Mermaid render review and
  independent human review remain required before claiming rendering quality.

## Residual limits

- **Static syntax is not semantic proof.** Docs-assurance checks links/anchors/
  images, registry metadata/reference consistency, SVG XML/accessibility/security
  and Mermaid structural conventions. It cannot prove that a diagram semantically
  matches the architecture, evidence contract or product model; source/ADR/test
  references in the registry and independent reviewer inspection remain required.
- **External links are advisory.** They are not fetched, status-checked or
  enforced; no network call or link-health service is used.
- **Scoped and historical.** Only the six canonical documents, the registry and
  its registered SVG sources are checked; historical specs, run records and
  published evidence pages are exempt as provenance. The D4 context map (after
  #112/TASK-204) and D6–D11 slices are outside this baseline.
- **No renderer or docs site.** No dependency, lockfile change, Mermaid/SVG
  renderer, docs framework/site, screenshot service, model call or paid draw was
  added, and no architecture/ADR/contract/schema/CLI/code behavior was changed.
- **Honest delivery status.** CI wiring and negative-PR evidence are verified
  statically/locally only (no push, no GitHub Actions run); live CI observation
  and GitHub desktop/mobile/light/dark rendering remain unobserved.

## Review follow-up correction

After the initial reviewer APPROVE on `f922012`, two LOW findings were closed in
a follow-up local commit: (1) explicit test assertions now cover
`svg-missing-role`, the declaration-only Mermaid `content.length < 2` branch
distinct from zero-content, and a Mermaid-labeled unclosed fence; and (2)
`parseXml`/`validateSvg` now reject multiple root elements and non-whitespace
text before/after the root element, with negative fixtures while both current
repository SVGs still pass clean. Observed after the fix:
`node --test scripts/lib/docs-assurance.test.mjs` exit 0 (`tests 14, pass 14,
fail 0`), `node scripts/check-docs-assurance.mjs` exit 0 (same clean summary),
and `node --test scripts/lib/*.test.mjs` exit 0 (`tests 547, pass 547, fail 0`).
