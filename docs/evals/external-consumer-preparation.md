# External consumer journey — model-free preparation evidence (SPEC-0222 / #102)

Status: model-free preparation and validation for the frozen
[`external-consumer protocol`](../analysis/journeys/external-consumer.md),
recorded 2026-12-21. Evaluation layer: **E0/E1 preparation only**. No live
model, paid draw, network evaluation or external-repo modification was run;
all live baseline-vs-Peritia behavior/outcome values remain **unknown/not run**
until a separate explicit human authorization. This page complements the
historical synthetic
[`ambiguous-feature journey`](ambiguous-feature-journey.md), which is not
rewritten. A later separately authorized one-draw-per-arm live screening
(2026-12-21) is recorded in
[`external-consumer-screening.md`](external-consumer-screening.md); it is E4
screening only. A separately authorized five-valid-draw-per-arm confirmatory
cell (2026-12-22) is recorded in
[`external-consumer-confirmatory.md`](external-consumer-confirmatory.md)
(E4 bounded outcome evidence with infrastructure exclusions recorded; neither
page changes this preparation record's model-free claim boundary).

## Pinned Peritia artifact and activation

Observed on the macOS arm64 host with Node `v24.22.3`:

| Command / fact | Observed result |
| --- | --- |
| Published release | <https://github.com/ricardowendell/peritia/releases/tag/v1.1.0-preview.1> (`prerelease: true`; tag → commit `6c9defb43874261be959be1914c39431f51b3311`) |
| Published archive | `peritia-v1.1.0-preview.1.tar.gz`, 703,605 bytes, SHA-256 `638068a3ab882c2846460d2b4f47477e97e9497d9ab8ed27a4fc3efc240b9321` |
| Installed root | `/Users/wendell/.local/share/peritia/1.1.0-preview.1` (extracted after checksum verification) |
| `shasum -a 256 "$ROOT/bin/peritia.mjs"` | `09744c01c4723de8d7ddb3d38333d927661069d2ae94c6600176e87716b4dbc0` |
| `shasum -a 256 "$ROOT/release-manifest.json"` | `d200cb32fc3290410236fd86f198b281624254020c36779bd2069d73030c1deb` |
| `peritia --version` | `peritia 1.1.0-preview.1` |
| `peritia activation plan --project . --json` | `readiness: {ready: true, blocking: false, requiredSatisfied: true}`, `plan.summary: {createLink: 0, replaceManaged: 0, skip: 14, preserve: 0, conflict: 0}`, digest `sha256:00085ea55b9adf8a8a9872783ebeaf6c10ccf017711ac270d07d4922b0cb4115` |
| `peritia doctor --project . --json` | `fatal: false`; 14 skills installed/discoverable/ready; 0 conflicts/warnings/errors; activation `status: applied`, `journal-phase=applied`, `receipt-status=applied`, targets 14, affected 0 |

The active package version in this Peritia checkout is `1.1.0-preview.1`; the
release tag and published checksum above are the artifact identity, not an
untagged candidate reconstruction.

## Pinned external subject snapshot

`sas-to-dbx-accelerator` snapshot identity:

```sh
git rev-parse 3c3e68d
# 3c3e68df794700385c68cf2f031aa033e9da47b9
git rev-parse 3c3e68d^{tree}
# 26d87bb863e69a188016a3a6bc7b1a9711e88a01
git rev-parse origin/main
# ab4ab03c893ddcd2883f1b7a7f766b0c39a9e998
```

Selected tracked-file digests at `3c3e68d` (all observed with
`git show 3c3e68d:<path> | shasum -a 256`):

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

Observed absence of solution files in the snapshot (`git cat-file -e` returned
non-zero for each): `src/sas_accelerator/verify/feed_proof.py`,
`tests/unit/generate/test_feed_writer.py`,
`tests/unit/corpus/test_feed_proof.py`,
`fixtures/corpus/opensas/infile_file/homologation.json`,
`docs/plan/feeds.json`, `docs/specs/SPEC-0065-feed-proof.md`,
`docs/prompts/SPEC-0065-feed-proof.prompt.md`, and
`backlog/tasks/task-58 - prove one feed end to end.md`.

### Dirty WIP exclusion

At preparation time the external working tree had pre-existing uncommitted
WIP: modified `src/sas_accelerator/generate/emit.py`,
`src/sas_accelerator/rules/catalog.py`, `src/sas_accelerator/rules/extract.py`,
`src/sas_accelerator/rules/model.py`, and untracked
`backlog/tasks/task-58 - prove one feed end to end.md` and
`docs/specs/SPEC-0065-feed-proof.md`. That WIP was not staged, edited, copied
or treated as subject evidence. During the review period the external repo
advanced with its own later commits (including `697f119`/`9b250d7` for
SPEC-0065 and later SPEC-0066), leaving a clean working tree; those later
commits are still outside the frozen snapshot. The frozen subject is commit
`3c3e68d`; live arms must use an isolated export/archive of that commit with
no later refs or remote history.

## Model-free Peritia CLI checks against the external consumer

Read-only commands were run from the external checkout against the installed
artifact:

```sh
peritia spec check --spec docs/specs/SPEC-0064-feed-steps.md
# exit 0
# warning depends_on-asymmetric SPEC-0064 -> SPEC-0061, SPEC-0063
```

```sh
peritia implementation contract \
  --spec docs/specs/SPEC-0064-feed-steps.md \
  --prompt docs/prompts/SPEC-0064-feed-steps.prompt.md --root .
# ImplementationContract SPEC-0064 — OK
# spec: sha256:1382131f…25da2 | prompt: sha256:55d015fb…5866a
# contract_sha: 10e9a76a36ffb44ecfda38f4cdfa869b1555dbf0fb5b98ae3f43dfbcab2d92fc | semantic_equivalence: unknown
# no findings; exit 0
```

A historical receipt check was also attempted read-only and is recorded as a
known negative/limit:

```sh
peritia implementation receipt \
  --receipt docs/receipts/SPEC-0064.receipt.json \
  --context docs/receipts/SPEC-0064.context.json
# exit 1: missing-binding-context / unverified-run-binding /
# missing-eligibility findings (the historical receipt/context predates
# current strict binding fields; no passing receipt claim is made)
```

## Frozen task, arms and oracle readiness

- Frozen task: external `SPEC-0065` / `TASK-58` "Prove one feed end to end"
  (delivered verbatim in the protocol, since the snapshot predates its files).
- Golden/input fixture: `inputs/people.txt` and `expected/people.csv` both hash
  `6c47ab5c8003ce30e7811896054148b5a926494db78a400396566bc1ad5ce888`.
- Arms: **B** baseline (no Peritia) and **H** hybrid Peritia; optional G/CF
  only under separate authorization.
- Independent oracle: headerless read shape/text writer, byte-identical golden
  proof, `just prove-feed` PASS record, benchmark 18/74 complete, 5/20 writers,
  accounted 36, no-feed/refusal behavior, and project/docs gates.
- No live arm was started; no task/model run or external repo mutation
  occurred. The pre-existing WIP was not touched during preparation.
- Cleanup: no temporary snapshots, archives or probe files remain; the one
  temporary `git archive` check directory was removed, and all read-only
  Peritia CLI checks wrote nothing to the external repo or Peritia worktree.

## Claim boundary and unknowns

Observed: artifact identity/checksum/installation, activation plan/doctor,
external snapshot identity and selected file digests, absence of solution files
in the snapshot, read-only Peritia spec/contract checks, and the historical
receipt validation limit. Not observed / not claimed: live baseline-vs-Peritia
model behavior, accepted-change rate, defect/rework counts, tokens/cost,
verification latency, human intervention burden, false blocks or any outcome
superiority; all remain `unknown`/not run pending explicit human authorization.
The Radar V35 refinement (discovery/UX scenario, reference-excerpt comparison,
PDLC #96/#108 coordination) is a separate follow-up and is not claimed here.
