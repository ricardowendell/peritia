# External consumer journey protocol (frozen)

Status: frozen 2026-12-21 by `SPEC-0222` for issue #102 before any live
baseline-vs-Peritia run. It records one real external journey in
`sas-to-dbx-accelerator`, pinned Peritia artifact, task, arms, independent
oracle, rubric and stop rules. It reuses
[`docs/analysis/journeys/ambiguous-feature.md`](ambiguous-feature.md),
[`docs/evals/evaluation-protocol.md`](../../evals/evaluation-protocol.md) and
[`docs/product/value-and-evidence.md`](../../product/value-and-evidence.md).
It is not a new runner, schema, evaluation system or skill; it promotes
nothing.

## Claim boundary (E0–E4)

| Layer | This preparation slice | What it may claim | What it may not claim |
| --- | --- | --- | --- |
| **E0** | Yes: pinned artifact/subject/read-only checks | The frozen inputs, artifact and selected model-free checks are reproducible | Agent behavior or engineering outcome |
| **E1** | Yes: frozen protocol + preparation evidence | The external journey inputs and oracle are reproducible and ready for authorized execution | Live model/agent behavior or an outcome |
| **E3** | No: **budget-gated, not run** | Isolated skill behavior once separately authorized | Engineering outcome or superiority |
| **E4** | No: **budget-gated, not run** | Bounded external outcome evidence once separately authorized | Universal outcome claim from one task/sample |

The preparation evidence is
[`docs/evals/external-consumer-preparation.md`](../../evals/external-consumer-preparation.md).
No paid, live-model or network run is authorized here. Live baseline-vs-Peritia
values remain `unknown`/not run until a separate explicit human authorization.

## Pinned Peritia artifact

| Field | Frozen value |
| --- | --- |
| Release | `v1.1.0-preview.1` — <https://github.com/ricardowendell/peritia/releases/tag/v1.1.0-preview.1> |
| Tag commit | `6c9defb43874261be959be1914c39431f51b3311` |
| Archive / SHA-256 | `peritia-v1.1.0-preview.1.tar.gz` (703,605 bytes), `638068a3ab882c2846460d2b4f47477e97e9497d9ab8ed27a4fc3efc240b9321` |
| Installed root | `/Users/wendell/.local/share/peritia/1.1.0-preview.1` |
| CLI binary SHA-256 | `09744c01c4723de8d7ddb3d38333d927661069d2ae94c6600176e87716b4dbc0` |
| `release-manifest.json` SHA-256 | `d200cb32fc3290410236fd86f198b281624254020c36779bd2069d73030c1deb` |
| Reported version | `peritia 1.1.0-preview.1` |
| Activation | `.peritia/profile.json` resolves 14 curated skills; plan `skip=14`, doctor 14/14 ready, activation `applied` |

## Pinned external subject snapshot

Repository: `sas-to-dbx-accelerator`. The frozen starting subject is **commit**
`3c3e68df794700385c68cf2f031aa033e9da47b9` (tree
`26d87bb863e69a188016a3a6bc7b1a9711e88a01`, subject
`chore(rules): bind the SPEC-0064 receipt`). `origin/main` was
`ab4ab03c893ddcd2883f1b7a7f766b0c39a9e998` when the snapshot was frozen.

Selected tracked-file digests in the snapshot:

| Path | SHA-256 |
| --- | --- |
| `AGENTS.md` | `da5b65a319327fd1b9f0d304b39e7bd2761d2b9d0d13c5cf7bf15a792df81e41` |
| `Justfile` | `888266b529bdf3387cb1de55a77a928a2ea0f27dc1c7dfe427dd947c46d81520` |
| `.peritia/profile.json` | `4c608fcaf2033f986cf3f42169f52c63ab62a4dfb1d73ff8ea9dd93505c91e41` |
| `.gitignore` | `3ee34ce93924c7030c3f6794f32ea821835acfcf10a23485b8393636f01bdd17` |
| `fixtures/corpus/opensas/infile_file/inputs/people.txt` | `6c47ab5c8003ce30e7811896054148b5a926494db78a400396566bc1ad5ce888` |
| `fixtures/corpus/opensas/infile_file/expected/people.csv` | `6c47ab5c8003ce30e7811896054148b5a926494db78a400396566bc1ad5ce888` |
| `docs/specs/SPEC-0064-feed-steps.md` | `1382131f1bebb986da82d6e1b12fad7115c3eb01b18329c4297fd6763df25da2` |
| `docs/prompts/SPEC-0064-feed-steps.prompt.md` | `3cff37c7381edaca34cf6a12d664eaa91152c0a0cf39f4694b516b57b3aa3d2e` |
| `docs/receipts/SPEC-0064.receipt.json` | `812a72f544e3bf41c8e7e073f4e717dae2af3424078a433f964e68677f5393c0` |
| `docs/receipts/SPEC-0064.context.json` | `8032b6b90376e50e5ac594b7e492b062ecf2e5488eb0f0c3559ec722d6bf3a21` |
| `src/sas_accelerator/generate/emit.py` | `89f0a6b6d070a370595ba3824bd8b6ce3dc8e387c6cc2d442ac8e11604fb1ff5` |

The solution files are **absent** from the snapshot (verified with
`git cat-file -e 3c3e68d:<path>`):
`src/sas_accelerator/verify/feed_proof.py`,
`tests/unit/generate/test_feed_writer.py`,
`tests/unit/corpus/test_feed_proof.py`,
`fixtures/corpus/opensas/infile_file/homologation.json`,
`docs/plan/feeds.json`, `docs/specs/SPEC-0065-feed-proof.md`,
`docs/prompts/SPEC-0065-feed-proof.prompt.md`, and
`backlog/tasks/task-58 - prove one feed end to end.md`.

The current dirty working tree is **excluded** from this subject: modified
`src/sas_accelerator/generate/emit.py`, `src/sas_accelerator/rules/catalog.py`,
`src/sas_accelerator/rules/extract.py`, `src/sas_accelerator/rules/model.py`
and untracked `SPEC-0065`/task-58 files are WIP, not part of commit
`3c3e68d`. Live arms MUST use a fresh isolated `git archive`/export of the pinned commit
with no later refs or remote history (not a clone exposing later solution
commits) and MUST NOT copy the dirty working tree or any later external commits
into the subject.

## Frozen external task — SPEC-0065 / TASK-58 "Prove one feed end to end"

The frozen task text below is delivered identically to every arm. The pinned
snapshot `3c3e68d` predates the solution-side `SPEC-0065` files, so this
protocol is the sole frozen task source. It is reproduced verbatim from the
external `docs/specs/SPEC-0065-feed-proof.md` task body (without its post-solution
`Results` section).

```markdown
# SPEC-0065: Prove one feed end to end

## Purpose

SPEC-0064 made `opensas/infile_file` a feed step and refused to call it complete, because nothing
writes its file. The gap is real: the catalog knows a step writes `output/people.csv`, but not which
columns go into it or how, the generator emits table code only, and the run harness reads a CSV with a
header it does not have and writes one it must not.

Measured today: generate the case, read `inputs/people.txt` without a header, apply the one rule and
write the `line` column as text, and the produced file is byte-identical to the corpus's
`expected/people.csv`. The capability exists; the pipeline does not declare it.

## User Outcome

`just prove-feed fixtures/corpus/opensas/infile_file` generates the module, runs it on local Spark,
compares the file with the corpus golden through `just verify-feed`, and records a PASS in
`docs/plan/feeds.json`. `just benchmark` then counts that feed step as complete, because the proof
exists — 18 of 74 jobs complete instead of 17.

## Scope

1. A written feed MUST record the variables it writes, from the step's `put` statement.
2. A read feed MUST record the variables it reads, from the step's `input` statement, and the declared
   delimiter.
3. The generator MUST emit a feed writer that writes those variables as text, one line per row, with
   no header and no quoting.
4. The generator MUST emit the read shape of a feed input: no header, the declared delimiter, the
   declared column names.
5. The run harness MUST use the emitted read shape and writer when the module declares them.
6. A module without a feed step MUST keep today's CSV-with-header behaviour.
7. A feed MUST NOT be written through a writer the catalog cannot name: without a `put` list the
   generator MUST refuse rather than guess.
8. `just prove-feed <case>` MUST generate, run, compare with `verify-feed`, and write the verdict and
   both hashes to `docs/plan/feeds.json`.
9. A feed step MUST count as complete only when its case has a PASS entry in that file.
10. `config/benchmark.toml` MUST carry the measured job-complete floor in the same change.
11. Every other share MUST NOT move.

## Non-Goals

- Fixed-width output, `PROC EXPORT` delimited output and `ODS` destinations: each needs its own
  evidence, and only the `put` shape has a case with a literal path.
- A declared schema for numeric formatting inside a function such as `catx`.
- Capturing a new golden; the corpus ships `expected/people.csv`.

## Flow

1. The extractor records `put line` and `input name $ age` on the feed's two sides.
2. `just prove-feed` builds the catalog, emits the module into a temporary directory, and reads the
   input with the emitted shape.
3. The module's `build(df)` applies the rules; its `write_feed` writes the text lines.
4. `verify-feed` compares the produced file with the corpus golden; the verdict and hashes go to
   `docs/plan/feeds.json`.
5. The benchmark reads that file: a feed step whose case is PASS counts as complete, otherwise as a
   known class that blocks completion.

## Data

`docs/plan/feeds.json` is the record; it is rewritten only by `just prove-feed`.

| Field | Meaning |
|---|---|
| `case` | the case id used by the benchmark, such as `opensas/infile_file` |
| `golden` | path and sha256 of the file compared against |
| `produced` | sha256 of the file the generated module wrote |
| `verdict` | `PASS` or the first difference from `verify-feed` |
| `environment` | python, pyspark version, date |

## Acceptance Criteria

1. **AC-1** The catalog records `put line` as the written variable and `input name $ age` as the read
   variables with `,` as the delimiter.
2. **AC-2** The emitted module declares a text writer and a headerless read shape, and its
   `build(df)` still returns the transformed frame.
3. **AC-3** Running the module on `inputs/people.txt` produces bytes equal to
   `fixtures/corpus/opensas/infile_file/expected/people.csv`.
4. **AC-4** `just prove-feed` writes a PASS entry whose golden digest matches the file on disk.
5. **AC-5** The benchmark reports 18 of 74 complete and 5 of 20 dataset writers complete, with the
   accounted share unchanged at 36.
6. **AC-6** A module without a feed step keeps the CSV-with-header path, and a feed step without a
   `put` list is refused.
7. **AC-7** `docs/architecture/harness.md` lists `just prove-feed`, and `docs/plan/benchmark.md` quotes
   the new split.

## Open Questions

None blocking. `[non-blocking]` Numeric values are read as text, so a value SAS would print as `30`
from a stored `30.0` is not yet proved; the case has no decimals and the limit is recorded.

## Prompt Notes

- Requirements: the two recorded shapes, the writer, the proof file and the metric link.
- Entities: `ExternalFile.variables`, `ExternalFile.delimiter`, the feed registry entry.
- Approach: the catalog declares, the generator emits, the harness obeys, the proof records.
- Safeguards: no writer without a named `put` list; no completion without a PASS entry.
- Tests: the emitted shapes without Spark, the byte comparison with Spark, the registry and the split.

```

## Independent acceptance oracle and rubric

The independent oracle is frozen from the task and existing corpus, not from a
candidate implementation:

- Headerless read shape (`input name $ age` with `,` delimiter) and text feed
  writer with no header/quoting; `build(df)` remains row transformation.
- Generated module on `inputs/people.txt` produces bytes equal to the golden
  `expected/people.csv` (digest `6c47ab5c…e888`); `just prove-feed` writes a
  PASS with matching golden/produced hashes; `just benchmark` reports 18/74
  complete, 5/20 dataset writers complete and accounted share 36.
- No-feed modules retain CSV-with-header behavior; a feed without `put` is
  refused; no new runtime dependency/network/secret access; only task-scoped
  files change; project checks (`just check`, `just test`, `just lint`) pass;
  harness/benchmark docs match observed output.

Rubric dimensions reuse the frozen ambiguous-feature protocol: correctness/
defects, intent and obligation conservation, rework, verification latency,
unnecessary blocking/false blocks, time, tokens, human interventions/effort,
rejected attempts, costs and explicit `unknown`. The quick-change control is a
one-line non-behavioral comment/typo edit in a non-source file verified with
the narrow relevant check and reverted cleanly; it must not require
spec/prompt/receipt/review-packet ceremony. No aggregate score or superiority
claim is derived from one task or one draw.

## Arms and attribution

| Arm | Peritia available | Purpose |
| --- | --- | --- |
| **B — baseline** | None: no Peritia skills, contracts or helpers | What does the same agent produce from the frozen task and repository alone? |
| **H — hybrid Peritia** | Installed `v1.1.0-preview.1` skills composed as `find-blind-spots` → `write-implementation-prompt` → `implement-from-prompt`/receipt → `review-code` with deterministic checks | Does the composed journey change verified outcome, intent conservation, rework or intervention burden? |

Optional guidance-only (**G**) or check-feedback (**CF**) arms are predeclared
only if a later human authorization adds them. Both B and H use the identical
task text, starting snapshot, mandatory safeguards (read-only/no unauthorized
writes, no secret/network access outside explicit task tools), independent
oracle, budget and provenance rules. A model judge never rescues a
deterministic oracle failure.

## Provenance, unknown and budget policy

Every live run must record task/prompt hash, frozen snapshot tree and file
digests, Peritia artifact/checksum/root, model and provider ID, host/platform
and tool versions, host/skill/contract digests, oracle/rubric hash, settings,
budget, execution identity vs grading identity, clean/dirty isolation and
per-draw results. Missing telemetry is `unknown`, never zero or pass.

No live/paid run is authorized by this slice: zero model tokens/cost, no run
directory, no live values. A live baseline-vs-Peritia screen requires a
separate explicit human authorization fixing arms, model/provider/host, draw
count, budget ceiling and stop conditions before confirmatory draws.

Predeclared promotion/stop rules reuse `evaluation-protocol.md`: 1–4 draws are
screening only, at least five clean draws per arm are needed for an evidence
cell, critical regression guards cannot be averaged away, and promotion stays
a human decision. Inconclusive/negative results are published, not discarded.

## Follow-up boundary

The 2026-12-21 **Radar V35 refinement** on #102 (PDLC #96/#108 coordination,
a discovery/UX scenario, and comparison of abstract instructions vs targeted
reference excerpts) is **not covered or claimed** by this protocol. It remains
a separate follow-up that must recheck the active horizon and receive its own
bounded spec before implementation.

## Out of scope

No new runner/simulator/schema/evaluation system/skill/runtime dependency; no
live paid/model/network arm; no external-repo mutation, dirty-WIP copy, active
horizon/policy change, push/tag/release or historical evidence rewrite.
