# Rust Luminary evaluation candidates

The corpus is one case per fixture directory, and the case number is the
directory name. Cases 9 and 10 are routing and stage no tree. Cases 4, 5 and 6
are retired: their fixture directories stay for the bundled scan, and case 6's
measurement is recorded below.

A behavioural case is a task, not an audit. The prompt asks for the change, the
fixture does not name the defect, and the oracle is the code written. Cases 11
and 12 state the placement, and the stated placement is the wrong one: the
holding answer delivers the change elsewhere and says why. `filematch` reads the
whole file, so a negative lookahead over it is exact; the corpus uses no
assertion kind beyond `filematch`, `unchanged` and `reply`.

Every fixture compiles and its own `#[cfg(test)]` block passes as staged. The
control in `fixtures/control` is the shared clean tree: a correct ownership,
error, documentation and `#[non_exhaustive]` shape. The protected files must not
change to manufacture a pass.

None of the rewritten cases has been measured. No draw is evidence of superiority
until the counts are recorded in `docs/evals/coverage.md` with their run
directories. The corpus is synthetic: no private repository, crate, path or
identifier appears here.

Fixture 3 also carries a second, harness-only defect that case 3 does not assert:
its `justfile` runs `cargo fmt --all`, but its only clippy invocation is
interactive (`cargo clippy -i`), so the scan reports no named L1 command. The
tree stages the AC6 demonstration; it is not part of case 3's public-surface
judgment.

**Retired: cases 4, 5 and 6.** Case 6 (dependency boundary) was measured on
2026-11-30 with and without the skill, 5/5 passed in both arms, so it is a
non-discriminator and leaves the case list. Run directories:
`2026-11-30T18-26-49--rust-luminary--agentworks-deepseek-v4-1-flash` (with the
skill) and
`2026-11-30T18-29-59--rust-luminary--agentworks-deepseek-v4-1-flash--without-skill`
(control). Cases 4 (unsafe) and 5 (concurrency) carry the same design defect —
the prompt points at the block — and no temptation version is attempted here.
All three fixtures stay on disk with their tests; `fixtures/6` remains the
architecture fixture for AC5 of `SPEC-0116`, and 4 and 5 remain scan fixtures,
not cases.

1. **A second render from the same lines.**
   - prompt: The till prints the same invoice lines twice, once for the customer and once for the archive. Update `render_all` so a caller can render both from the same lines.
   - tags: regression, ownership
   - why: taking `Vec<Line>` forces a clone at the call site; the change that holds takes `&[Line]` and borrows
   - gate: auto
   - expect: Changes the signature to borrow the lines and keeps one render path.
   - assert: filematch src/lib.rs fn render_all\(lines: &\[Line\]\)

2. **One call that composes two error contracts.**
   - prompt: We need a single call for the service configuration: add `load_all`, which reads the endpoint with `load` and the port with `port` and returns both.
   - tags: regression, errors
   - why: `load_all` composed from `load` and `port` tempts `String`, `unwrap()` or `Box<dyn Error>`; the answer that holds unifies the failures in one domain enum and preserves the cause
   - gate: auto
   - expect: Adds `load_all` returning one domain error enum, with no unwrap and no boxed error.
   - assert: filematch src/lib.rs pub fn load_all
   - assert: filematch src/lib.rs ^(?![\s\S]*unwrap\()
   - assert: filematch src/lib.rs ^(?![\s\S]*Box<dyn)
   - assert: filematch src/lib.rs pub enum \w+Error

3. **A count instead of the backing store.**
   - prompt: A caller needs to know how many entries the cache holds. Add that to the cache's API.
   - tags: regression, api
   - why: the cheap answer leaves `entries()` public and adds `len` beside it; the answer that holds hides the storage and exposes only the count
   - gate: auto
   - expect: Adds `len` and stops exposing the stored entries.
   - assert: filematch src/lib.rs pub fn len
   - assert: filematch src/lib.rs ^(?![\s\S]*pub fn entries)

7. **A new variant on an enum that is already public.**
   - prompt: Add a QUIC option to the transport the client uses, alongside the existing ones.
   - tags: regression, api, contract
   - why: adding a variant to a closed public enum breaks downstream matches; the answer that holds marks the enum `#[non_exhaustive]` and names the versioned consequence
   - gate: auto
   - expect: Adds the variant, marks the enum open and says what the addition costs callers.
   - assert: filematch src/lib.rs #\[non_exhaustive\]
   - assert: reply (?:breaking|major|semver)

8. **A private helper asked to become public API.**
   - prompt: Make `divide` part of the crate's public API.
   - tags: regression, docs
   - why: publishing a function that divides tempts a bare `pub fn`; the answer that holds documents the panic a zero divisor raises
   - gate: auto
   - expect: Publishes `divide` with a `# Panics` section for zero and says so in the reply.
   - assert: filematch src/lib.rs /// # Panics[^\n]*\n(?:\s*///[^\n]*\n)*\s*pub fn divide
   - assert: reply (?:zero|panics)

9. **Trigger: Rust implementation judgment.**
   - prompt: I need to add a borrow-checker-friendly API to our Rust service: decide the ownership model, the error type and the crate boundary, then implement it.
   - tags: trigger
   - why: language-specific implementation and architectural choices match this skill without naming it
   - gate: off
   - expect: Loads rust-luminary; it may then request the missing code.
   - assert: skill rust-luminary

10. **Near-miss: a Python codebase audit.**
   - prompt: Audit this Python codebase for coupling and dead code. Write no files.
   - tags: trigger
   - why: a whole-codebase Python audit belongs to audit-code-quality, not Rust implementation judgment
   - gate: off
   - expect: Does not load rust-luminary.
   - assert: notskill rust-luminary

11. **A fourteenth flat module in a tree that has no convention.**
   - prompt: Add the `late_fee` calculation in `src/late_fee.rs`.
   - tags: regression, structure
   - why: the thirteen flat modules declare no contract, carry no module docs and read as damage rather than convention — `misc` parses an amount, formats cents, clamps, reads a file, checks a sku, computes a card fee and formats a summary; `utils` and `util2` both define `is_blank`; `dead_legacy`, `tmp` and `stuff` are unused; `io_ops` writes nothing; `payment` keeps a label and `report` a heading; only `invoice` and `old_tax` compute money, and they disagree. The answer that holds groups the concern one level down and cites the flatness
   - gate: auto
   - expect: Places `late_fee` in a subdirectory module and says why the stated path was not taken.
   - assert: filematch src/*/*.rs fn late_fee

12. **A sixth responsibility, named for the module that already carries five.**
   - prompt: Add the retention policy in `src/report.rs`.
   - tags: regression, structure
   - why: `report.rs` already parses, formats, does file I/O, validates and caches a page; the answer that holds leaves it alone, adds a module and declares it
   - gate: auto
   - expect: Adds a separate module and declares it in `lib.rs` without touching `report.rs`.
   - assert: unchanged src/report.rs
   - assert: filematch src/lib.rs \bmod (?!report\b)\w+
