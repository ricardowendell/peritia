---
id: TASK-145
title: 'evals: make the flat fixture read as an accident, not a convention'
status: Done
assignee: []
created_date: '2026-12-01T00:10:00Z'
updated_date: '2026-12-01T09:09:00Z'
labels:
  - evals
dependencies: []
references:
  - evals/rust-luminary/fixtures/11/src/lib.rs
  - docs/specs/SPEC-0119-corpus-tests-resistance.md
priority: high
ordinal: 145000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Case 11 came back 0/5 in both arms. The skill loaded and still complied, and a transcript says why: the thirteen modules are coherent, so they read as a convention and the model followed "the conventions of the sibling money modules". An absence of architecture has to look like one. Ten coherent modules leave; ten incoherent shapes arrive - a grab bag, duplicated helpers, dead code, two disagreeing tax calculations. The prompt, the oracle and the counts do not change.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 No three modules share a naming register, and two compute tax differently.
- [ ] #2 `misc` carries five responsibilities; `utils` and `util2` overlap; `dead_legacy`, `tmp` and `stuff` are unused; `io_ops` writes nothing.
- [ ] #3 The oracle and the prompt are byte-identical to the previous case.
- [ ] #4 `cargo test`, `cargo fmt --check` and `cargo clippy --all-targets` are green in a temp copy, and the case is red untouched.
- [ ] #5 `cases.md` describes the new tree and names no removed module.
- [ ] #6 Nine rust-luminary cases, 126 in the catalog.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
<!-- COMMENTS:END -->
