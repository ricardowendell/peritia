# Progressive documentation and loaded-doc boundary (SPEC-0133 / #50)

Model-free B3 evidence for the `V2.3.0` horizon. No paid draws, no
model/network calls, no repository script execution by the planner, no writes
and no apply path. This slice folds the parked `SPEC-0103` loaded-document rule
into incremental bootstrap documentation.

## Pinned inputs

| Field | Value |
| --- | --- |
| Updated surface | `skills/bootstrap-project-harness/SKILL.md` (567 lines; 540 before this slice) |
| New surface `sourceSha256` | `44ad196704f33769ca954d7ed2e8984d2edd243640fd0bd1419f51d4f907f97d` |
| Controlled-language arm | `docs/analysis/controlled-language/arms/10-bootstrap-project-harness-15.json` (29 source obligations; 17 prior records retained, 12 incremental-mode records appended) |
| Corpus `treeHash` (current checkout) | `b0a603e97024f482061d5bb5cbcd8fb99866834a37c4a3673b2d62f6935e71b0` |
| Corpus `treeHash` at paid screen freeze | `b7344826619507f19fbd1e35d0527ba0510301f8a06cd3920ae5b5ed964190bf` (unchanged; 2026-11-28 result untouched) |
| Baseline fixture file | `skills/bootstrap-project-harness/scripts/fixtures/plan-baseline.json` (4 fixtures: 2 B2 + 2 B3) |
| Node | `v24.22.3` |

## Commands and results

```sh
node --test skills/bootstrap-project-harness/scripts/*.test.mjs
# 61 tests, 61 pass, 0 fail (55 prior + 3 planner + 3 template-parity tests)

node --test scripts/lib/controlled-language.test.mjs
# 17 tests, 17 pass, 0 fail

node --test scripts/lib/controlled-language-screen.test.mjs
# 29 tests, 29 pass, 0 fail

node scripts/check-controlled-language.mjs docs/analysis/controlled-language
# exit 0; 12 cases, 0 findings (0 errors, 0 warnings)

node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

node scripts/eval.mjs check --root skills
# Parsed 126 case(s): 124 runnable, 2 manual; 124 fixture(s) staged. No findings.

node scripts/check-sensor-parity.mjs
# 2/2 fixtures in parity

node scripts/check-evidence.mjs
# 6 documents, 0 errors, 0 warnings

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0133-progressive-documentation.md
# ok — contract holds
```

## Incremental mode and loaded-doc boundary

`SKILL.md` keeps the full-bootstrap steps and adds a conditional **Incremental
documentation mode** that overrides the canonical docs tree, Step 1 seeding and
stub steps when the request names an activity-scoped plan, progressive docs or
an increment. The mode requires: discover existing knowledge paths/owners before
writing; preserve existing product, architecture, tracker, decision and
configuration owners without moving or duplicating them; create no canonical
`docs/` tree, leaf README seeds or placeholder stubs; create only
activity/risk-triggered artifacts; keep `investigate_hypothesis` provenance in
the existing or minimal `README.md` with no PDLC tree; require no PDLC/agent host/spec workflow generally; write minimal
`README.md`/`AGENTS.md` for a durable slice from observed commands/decisions;
put only accepted or confirmed statements in loaded documents; keep hypotheses, candidates
and preferences as non-binding unloaded prose; point at tool configuration for
thresholds; and report unanswered topics as open questions instead of stub
files.

`templates/architecture.md.template` now has exactly two rule sections —
`Accepted constraints (binding)` and `Recommendations (not binding)` — with no
Size Limits table, no `warn 60`/`warn 200`/`error 4`/`error 10` prose, a
tool-configuration pointer and a promotion condition. `templates/AGENTS.md.template`
names `.opencode/opencode.json` loading `docs/architecture.md` and
`docs/principles/design.md`, limits loaded documents to `confirmed`/`accepted`
rules and points thresholds at tool configuration. `.opencode/opencode.json`
and all other templates are unchanged. Template-parity tests assert the two
section headings, absent thresholds, config pointer, promotion condition and
loaded-doc rule, with mutation proofs for a third section, a duplicated
threshold and a dropped confirmed/accepted restriction.

## Planner knowledge discovery and triggers

`bootstrap-plan.mjs` still has no filesystem/child-process/network access, no
writes, no inline content and no apply field. Its versioned plan adds a
deterministic `knowledge` section (`schema_version` `1.0.0`) built from optional
`existingPaths` plus observation `path:`/`file:` evidence. It records sorted
`existing_paths`, one `discovered` owner per detected role, and the fixed-order
`artifacts[]` table (`role`, `path`, `owner_path`, `state`
`preserve|add|not_needed`, `activity_required`, `trigger`, `template`, `reason`)
with `stubs_created: []`. Existing owners always stay `preserve` at their actual
path; missing required README/AGENTS use the existing template paths; every
other role is `not_needed` with an explicit reason. The renderer lists
`Knowledge:` and `Stubs created: 0` deterministically.

Frozen fixture outcomes with `existingPaths = Object.keys(fixture.files)`:

| Fixture | Activity | Plan summary (preserve/add/merge/defer/verify/total) | Knowledge states | Discovered owners | add/merge targets |
| --- | --- | --- | --- | --- | --- |
| `python-empty` | `investigate_hypothesis` | `1/5/0/8/1/15` | add 1 (README), not_needed 11 | none | `.python-version`, `test/test_experiment.py`, `justfile`, `.gitignore`, `README.md` |
| `python-empty` | `implement_vertical_slice` | `1/7/1/4/2/15` | add 2 (README, AGENTS), not_needed 10 | none | `.python-version`, `tests/test_smoke.py`, `docs_check.py`, `pyproject.toml` (merge), `justfile`, `.gitignore`, `README.md`, `AGENTS.md` |
| `python-research-existing-docs` | `investigate_hypothesis` | `2/4/0/8/1/15` | preserve 2 (readme, decisions), not_needed 10 | `readme:README.md`, `decisions:docs/adr` | no `README.md`/`AGENTS.md`/`docs/` target |
| `python-research-existing-docs` | `implement_vertical_slice` | `2/6/1/4/2/15` | preserve 2, add 1 (AGENTS), not_needed 9 | `readme:README.md`, `decisions:docs/adr` | adds `AGENTS.md` only among docs; `README.md`/`docs/adr` preserved |
| `python-existing-docs` | `investigate_hypothesis` | `5/0/0/8/1/14` | preserve 11, not_needed 1 | readme, agents, architecture `ARCHITECTURE.md`, decisions `docs/adr`, product, backlog, inbox, specs, prompts, experience, system | none |
| `python-existing-docs` | `implement_vertical_slice` | `10/0/0/4/2/16` | preserve 11, not_needed 1 | same owners (noncanonical `ARCHITECTURE.md`, `docs/adr`, existing README/AGENTS) | none |

For `python-existing-docs` all existing knowledge satisfies the doc needs: no
canonical `docs/architecture.md`, no `docs/decisions/README.md`, no
`docs/product/vision.md`, `docs/WORKFLOW.md` or `docs/pipeline.md` operation is
emitted, and a before/after tree digest is unchanged. B2 operation summaries
for `python-empty` and `python-existing-tools` remain unchanged; the `knowledge`
section is additive.

## Controlled-language refresh

`SKILL.md` gained the incremental documentation mode section. Arm record #10
was refreshed to the new `sourceSha256`, its 17 prior source obligations were
retained and relocated to current line spans, 11 incremental-mode obligations
were appended with matching B/C/D arm texts/records, and D remains identical to
C with the existing contracts path. The validator reports 12 cases / 0 findings;
the controlled-language tests pass. Only the arm record, docs note and current
corpus-hash assertion changed: the historical 2026-11-28 frozen corpus hash and
screen result are unchanged, and no skill/fixture behaviour was re-measured.

## Limitations and unknowns

- Python-first proof only; noncanonical existing paths are recognized by small
  explicit role patterns (`ARCHITECTURE.md`, `docs/adr/`, etc.), not arbitrary
  host configs or component-scoped monorepo maps.
- Path discovery is structural; the planner does not read document content, so
  "existing knowledge satisfies needs" means an existing owner path exists and
  is preserved, not semantic review of the document.
- `existingPaths` is a caller-supplied pure input for paths outside the B1 core
  evidence; the observer contract is unchanged.
- Incremental mode becomes default only through a later evidence-backed
  decision; full-bootstrap mode remains documented.
- No paid draws, no model behavioral claim, no latency/context-footprint claim.
  Those remain `unknown`.
