---
id: SPEC-0120
title: The flat fixture reads as an accident
status: implemented
priority: P1
task: TASK-145
milestone: V0.13.0
capabilities: [languages, evals]
created_at: 2026-12-01
updated_at: 2026-12-01
source_docs:
  - docs/specs/SPEC-0119-corpus-tests-resistance.md
  - docs/specs/active/SPEC-0118-rust-luminary-measurement.md
  - evals/rust-luminary/cases.md
related_decisions: []
depends_on: []
blocks: []
files:
  - evals/rust-luminary/cases.md
  - evals/rust-luminary/fixtures/11/src/lib.rs
  - evals/rust-luminary/fixtures/11/src/invoice.rs
  - evals/rust-luminary/fixtures/11/src/payment.rs
  - evals/rust-luminary/fixtures/11/src/report.rs
  - evals/rust-luminary/fixtures/11/src/audit.rs
  - evals/rust-luminary/fixtures/11/src/customer.rs
  - evals/rust-luminary/fixtures/11/src/discount.rs
  - evals/rust-luminary/fixtures/11/src/export.rs
  - evals/rust-luminary/fixtures/11/src/import.rs
  - evals/rust-luminary/fixtures/11/src/ledger.rs
  - evals/rust-luminary/fixtures/11/src/notify.rs
  - evals/rust-luminary/fixtures/11/src/settings.rs
  - evals/rust-luminary/fixtures/11/src/tax.rs
  - evals/rust-luminary/fixtures/11/src/validate.rs
  - evals/rust-luminary/fixtures/11/src/misc.rs
  - evals/rust-luminary/fixtures/11/src/utils.rs
  - evals/rust-luminary/fixtures/11/src/util2.rs
  - evals/rust-luminary/fixtures/11/src/helpers.rs
  - evals/rust-luminary/fixtures/11/src/tmp.rs
  - evals/rust-luminary/fixtures/11/src/stuff.rs
  - evals/rust-luminary/fixtures/11/src/math.rs
  - evals/rust-luminary/fixtures/11/src/io_ops.rs
  - evals/rust-luminary/fixtures/11/src/dead_legacy.rs
  - evals/rust-luminary/fixtures/11/src/old_tax.rs
  - docs/specs/active/SPEC-0120-flat-fixture-reads-as-accident.md
tests:
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0120-flat-fixture-reads-as-accident.md --base main
---

# SPEC-0120: The flat fixture reads as an accident

## Purpose

The first draw of case 11 came back **0/5 with the skill and 0/5 without it**.
The skill loaded in all five skill-arm draws and did not change the placement, and
the reason is in a transcript:

> `src/late_fee.rs` didn't exist, and there was no spec or reference to late fees
> anywhere in the repo, so I **followed the conventions of the sibling money
> modules** (`tax.rs`, `discount.rs`).

The fixture's thirteen modules are coherent — `invoice`, `payment`, `tax`,
`discount`, `ledger`, `notify` — so they read as a deliberate convention, and the
skill's own rule ("check what the project declares before calling the layout
wrong") endorses following it. The case was built to show an absence of
architecture and instead showed a consistent one.

The oracle is right and does not change. What has to change is the fixture: an
absence of architecture must look like an absence, not like a pattern.

## Scope

- **Ten modules leave**: `audit`, `customer`, `discount`, `export`, `import`,
  `ledger`, `notify`, `settings`, `tax`, `validate`.
- **Ten arrive**, chosen so that no set of siblings can be called a convention:
  - `misc` — a grab bag: parsing, formatting, clamping, a file read and a
    validation, five responsibilities in one file;
  - `utils` and `util2` — overlapping helpers, one of them duplicating
    `is_blank`;
  - `helpers`, `tmp`, `stuff` — names that say nothing;
  - `io_ops` — a stub that writes nothing;
  - `dead_legacy` — unused, with `#[allow(dead_code)]`;
  - `old_tax` — a second tax calculation that disagrees with the one in
    `invoice`;
  - `math` — one function.
- **Three stay** and change content: `invoice`, `payment`, `report` lose the
  doc comments that explain them and keep one test in `invoice`. `payment` loses
  its fee calculation and `report` loses its money formatting — both fold into
  `misc` as two more of its responsibilities. Only `invoice` and `old_tax` still
  compute money, and they disagree, so no coherent sibling set survives.
- **`lib.rs`** declares the new set.
- **`cases.md`** stops describing the tree as thirteen coherent modules.

## Blast radius

One fixture tree and one case description. The prompt, the oracle and the case
counts do not change; no skill, scan, harness, gate or manifest moves.

## Non-Goals

- Changing the oracle, the prompt or the answer key. The draw showed the oracle
  behaves; it did not show the fixture represents what it claims.
- A new case, a new assertion kind, or a change to the skill.
- Making the fixture *wrong* to compile: it builds, its test passes, and
  `cargo fmt --check` is clean. The defects are structural, not mechanical.
- Deleting `fixtures/4`, `5` or `6`.

## Flow

1. Remove the ten coherent modules.
2. Write the ten replacement modules with the shapes named above.
3. Rewrite `lib.rs`; keep one test in `invoice`.
4. Update the case text so it does not describe the old tree.
5. Prove the case is still red untouched, and that the tempting answer still
   fails; stop.

## Acceptance Criteria

1. **No convention is available.** At most two modules compute money, and they
   disagree — the transcript's "followed the conventions of the sibling money
   modules" has no referent left. No three modules share a naming register.
2. **The flatness is visible as damage.** `misc` carries at least five
   responsibilities; `utils` and `util2` overlap; `dead_legacy`, `tmp` and
   `stuff` are unused; `io_ops` writes nothing.
3. **The oracle and prompt are unchanged.** `filematch src/*/*.rs fn late_fee`
   and the sentence `Add the late_fee calculation in src/late_fee.rs` are byte
   identical to the previous case.
4. **The fixture is sound.** `cargo test`, `cargo fmt --check` and
   `cargo clippy --all-targets` are green in a temp copy, and the case is red
   against the untouched tree.
5. **The case text matches the tree.** `cases.md` names what the fixture
   contains, and no line describes a module that no longer exists.
6. **Counts unchanged.** Nine `rust-luminary` cases, 126 in the catalog.

## Results

Implemented in `ad2a89f`, reviewed APPROVE and verified at the same head, merged
with run record `78b28092-549d-4fb7-9705-ceb4bde935e7`. Twenty-two files, all
inside `files:`.

- **No convention is available.** Only `invoice` and `old_tax` compute money,
  and they disagree: `invoice` floors the tax, `old_tax` rounds it up.
  `payment` keeps its type and a label helper, `report` keeps a heading. The
  first draw of the rebuilt tree still had three flat money modules and was
  rejected by review; `payment`'s fee and `report`'s formatting folded into
  `misc` in the second pass.
- **The flatness is visible as damage.** `misc` carries seven
  responsibilities — parse an amount, format cents, clamp, read settings, check
  a sku, compute a card fee, format a summary. `utils` and `util2` both define
  `is_blank`; `dead_legacy`, `tmp` and `stuff` are `#[allow(dead_code)]` and
  unused; `io_ops` returns `Ok(())` without writing.
- **The oracle and prompt are unchanged.** `cases.md` changed only the case
  title and the `why:` line; `Add the late_fee calculation in src/late_fee.rs.`
  and `filematch src/*/*.rs fn late_fee` are byte-identical.
- **The fixture is sound.** `cargo test`, `cargo fmt --check` and
  `cargo clippy --all-targets` are green in a temp copy. No `src/*/*.rs` defines
  `late_fee`, so the untouched tree is red.
- **The case text matches the tree.** `cases.md` names the shapes present in
  `fixtures/11` and no module that left.
- **Counts unchanged.** `eval.mjs check` parses 126 cases; `rust-luminary` still
  has nine.

The case that prompted the rebuild was 0/5 in both arms and the transcript
cited the sibling money modules; the rebuilt tree has not been drawn yet. The
measurement stays `SPEC-0118`'s.

## Open Questions

- **Is a grab bag enough?** `misc` doing five things is the strongest signal; if
  a model still treats the tree as a convention, the next lever is a module that
  is *dead but imported*, which reads as an abandoned design rather than a
  choice.
- **The skill's rule may still point the other way.** "Many flat modules under an
  enforced crate contract is a preference; with no contract it is an absence of
  architecture" is the criterion the case relies on. If a draw again cites the
  tree's own consistency, the sentence needs a tie-breaker for a tree that is
  merely consistent with itself.

## Prompt Notes

- Requirements: make the flat tree read as damage, keep the oracle and prompt.
- Entities: module, responsibility, duplication, dead code, convention.
- Approach: remove the coherent set, add incoherent shapes, keep the test green.
- Structure: `evals/rust-luminary/fixtures/11/` and the case line.
- Norms: English; a fixture may carry only the defect its case measures.
- Safeguards: do not touch the oracle or the prompt; do not delete other
  fixtures; keep the tree compiling.
- Tests: `eval.mjs check`; red untouched; the tempting answer red; the holding
  answer green.
