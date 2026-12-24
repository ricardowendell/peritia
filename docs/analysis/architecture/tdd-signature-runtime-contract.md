# TDD signature runtime contract (`src/capabilities/evidence/tdd-signature.ts`)

Status: **current runtime-contract reference** for the existing pure F20d
`tdd-signature` reader under [`ADR-0016`](../../decisions/ADR-0016-strict-typescript-target-for-maintained-runtime.md)
and [`ADR-0017`](../../decisions/ADR-0017-tiered-contract-schema-and-strict-type-policy.md).
This page documents what already exists; it introduces no behavior, schema,
store, flag, assertion kind, CLI, dependency or authority change.

- **Strict-TS owner:** `src/capabilities/evidence/tdd-signature.ts` (231 lines;
  pure, `node:crypto` only).
- **Legacy compatibility wrapper:** `scripts/lib/tdd-signature.mjs` (9 lines).
- **Read-only checker CLI:** `scripts/check-tdd-signature.mjs` (104 lines).
- **Sole production caller:** `scripts/lib/implementation-receipt.mjs:15,28`
  injects the wrapper reader into
  `src/capabilities/evidence/implementation-receipt.ts`; the CLI and tests are
  the other wrapper consumers.
- **Frozen golden evidence:** `scripts/lib/fixtures/tdd-signature-golden.json`
  and `scripts/lib/tdd-signature-golden.test.mjs`; commands/results/limits are
  in [`docs/evals/tdd-signature.md`](../../evals/tdd-signature.md).

## Exported surface and types

The typed owner exports four runtime values and three types
(`src/capabilities/evidence/tdd-signature.ts:20-21,39-56,62,76,167`):

| Export | Kind | Location |
| --- | --- | --- |
| `PathClass` | type `"other" \| "test" \| "source"` | `tdd-signature.ts:20` |
| `TranscriptEvent` | type `Record<string, unknown>` | `tdd-signature.ts:21` |
| `TddSignature` | type of the `signature(...)` result | `tdd-signature.ts:39-51` |
| `SIGNATURE_VERSION` | derived 16-hex constant | `tdd-signature.ts:53-56` |
| `classifyPath(path)` | path classification | `tdd-signature.ts:62-66` |
| `parseEvents(transcript)` | transcript-to-events reader | `tdd-signature.ts:76-99` |
| `signature(transcript)` | transcript signature projection | `tdd-signature.ts:167-231` |

Internal (non-exported) helper shapes are `Mutation` (`tdd-signature.ts:24-30`),
`TestRun` (`tdd-signature.ts:32-37`) and `LooseRecord`
(`tdd-signature.ts:22`). `TddSignature` has **no** data `schema_version` field
and no hash field; its only version value is `version: SIGNATURE_VERSION`
(`tdd-signature.ts:219`).

### `SIGNATURE_VERSION` derivation

`SIGNATURE_VERSION` is derived, not hand-maintained
(`tdd-signature.ts:53-56`):

```text
sha256("tdd-signature-v1:write-content+edit-additions+test-run-exit")
  .digest("hex")
  .slice(0, 16)
```

The observed value at this base is `016465e7d7743734`. It is not a schema
version; there is no published JSON Schema for `TddSignature`.

### Wrapper `scripts/lib/tdd-signature.mjs`

The 9-line wrapper is a single pure re-export of the same four runtime names to
`../../src/capabilities/evidence/tdd-signature.ts`
(`scripts/lib/tdd-signature.mjs:4-9`), with no logic, state, effects or
additional export. Existing callers keep the legacy path while the one source
of truth stays in `src/`.

## `classifyPath(path)` rules

`classifyPath` accepts `unknown`, coerces with `String(path ?? "")` and
normalizes backslashes to `/` (`tdd-signature.ts:63`). The regexes are:

- `CODE = /\.(?:[cm]?[jt]sx?|py|rb|go|rs|java|cs|php|kt|swift)$/i`
  (`tdd-signature.ts:10`) — code extensions only (case-insensitive).
- `TEST_DIR = /(^|\/)(?:tests?|__tests__|spec)(\/|$)/i`
  (`tdd-signature.ts:11`) — a `test`, `tests`, `__tests__` or `spec` path
  segment, not a prefix of one (`contest/` does not match).
- `TEST_FILE = /\.(?:test|spec)\.[^/]+$/i` (`tdd-signature.ts:12`) — a
  `.test.*`/`.spec.*` file suffix.

Order (`tdd-signature.ts:64-65`): a non-code path (including docs, JSON,
extensionless names, and non-code files inside test directories) is `"other"`;
a code path matching `TEST_DIR` or `TEST_FILE` is `"test"`; every other code
path is `"source"`. Nullish/empty input becomes `""` and classifies as
`"other"`.

## `parseEvents(transcript)` input and behavior

Input is any value; it is coerced to text with `String(transcript ?? "")`
(`tdd-signature.ts:77`). Two transcript shapes are accepted
(`tdd-signature.ts:74-99`):

1. **Fenced markdown after `## Transcript`:** split on `\n`
   (`tdd-signature.ts:78`), find the first line whose trimmed value is exactly
   `## Transcript` (`tdd-signature.ts:79`), scan to the opening fence line
   whose trimmed value is ```` ``` ```` (`tdd-signature.ts:82`), then take
   lines until the next closing ```` ``` ```` line
   (`tdd-signature.ts:83-87`). Prose before/after the fence is ignored. If a
   heading exists without an opening fence, the selected body is empty
   (`tdd-signature.ts:82-87`).
2. **Raw JSONL:** with no `## Transcript` heading, every input line is a body
   candidate (`tdd-signature.ts:80-81,88`).

Within the body, only lines whose trimmed text starts with `{` are parsed
(`tdd-signature.ts:90-93`); each is `JSON.parse`d (`tdd-signature.ts:93`).
Non-`{` prose and blank lines are skipped. A malformed or truncated JSON frame
is swallowed (`tdd-signature.ts:94-96`): earlier complete frames are preserved
and later complete frames still parse. Events keep transcript line order.
`parseEvents` never throws for malformed content; it returns `[]` for empty or
non-string inputs. Event `index` values used by `signature` are positions in
this parsed event array, not transcript line numbers.

## `signature(transcript)` output and semantics

`signature` projects a `TddSignature` from `parseEvents(transcript)`
(`tdd-signature.ts:167-231`). Every parsed event contributes to `events`, but
only JSON objects with `type === "tool_use"` are processed
(`tdd-signature.ts:172-173`). Event fields are read defensively through
`recordOf(event.part)` / `recordOf(part.state)`
(`tdd-signature.ts:101-105`); missing/non-object shapes behave as empty
records.

### Mutations (`write` / `edit`)

Only tool names `"write"` and `"edit"` count (`tdd-signature.ts:163-165,175-186`).
A mutation with no path from `state.input.path ?? input.filePath ?? input.file`
(`tdd-signature.ts:107-111`) is skipped (`tdd-signature.ts:177-178`). Each
mutation records its parsed-event `index`, `tool`, original `path`
(backslashes are normalized only for classification), `class: classifyPath(path)`
and `added` count (`tdd-signature.ts:179-185`):

- `write`: line count of `state.input.content` (`tdd-signature.ts:184`);
  `countLines` returns `0` for empty text, strips one trailing newline, and
  counts `\n`-separated lines (`tdd-signature.ts:68-72`).
- `edit`: `addedLinesOf(state)` (`tdd-signature.ts:116-133`): read
  `state.metadata.metadata.files`; select the entry whose `file` equals the
  target path or `input.path`, else the first entry (`tdd-signature.ts:122`);
  prefer an integer `additions` (`tdd-signature.ts:123`); otherwise count patch
  lines starting with `+` but not `+++` (`tdd-signature.ts:124-128`); if no
  file entry, fall back to `countLines(input.newString)`
  (`tdd-signature.ts:130-131`); otherwise `0` (`tdd-signature.ts:132`).

### Test runs (`shell` / `bash`)

Tool names `"shell"` and `"bash"` are test-run candidates
(`tdd-signature.ts:188-194`). The command is
`String(state.input.command ?? "")`; only commands matching the closed
`TEST_COMMAND` list (`node --test`, `npm/pnpm/yarn test`, `bun test`,
`vitest`/`jest`/`npx vitest|jest`, `pytest`/`python -m pytest`, `go test`,
`cargo test`, `deno test`; `tdd-signature.ts:17-18`) are recorded
(`tdd-signature.ts:189-190`). Recorded fields are the parsed-event `index`,
trimmed `command`, `exit` and `failed` (`tdd-signature.ts:191-193`).

`exit` (`tdd-signature.ts:135-143`) checks `metadata.metadata.exit`,
`metadata.exit`, then `state.exit`, accepting a finite number or an integer
string (trimmed), otherwise `null`. `failed` (`tdd-signature.ts:151-161`)
reads output from `state.output ?? state.metadata.output ?? ""` and applies this
precedence:

1. last line-level `EXIT=<n>` marker (`tdd-signature.ts:153-154`): failed iff
   `n !== 0`;
2. last `ℹ fail <n>` summary line (`tdd-signature.ts:155-156`): failed iff
   `n > 0`;
3. any line-level `✖ failing tests:`, `'test failed'`, or `FAIL` marker
   (`tdd-signature.ts:157-159`);
4. otherwise `exit !== null && exit !== 0` (`tdd-signature.ts:160`).

This keeps a piped test run red when the shell's exit reflects only the last
pipeline element (`tdd-signature.ts:145-150`): an explicit `EXIT=` marker wins
over the runner summary, which wins over the tool exit.

### Fields, ordering and truncation

The returned object literal fixes the key order
(`tdd-signature.ts:218-230`):

1. `version` — `SIGNATURE_VERSION` (`tdd-signature.ts:219`);
2. `events` — number of parsed events (`tdd-signature.ts:220`);
3. `mutations` — number of recorded write/edit mutations
   (`tdd-signature.ts:221`);
4. `testFirst` — a test mutation exists and either no source mutation exists or
   the first test index precedes the first source index
   (`tdd-signature.ts:197-199,222`);
5. `redBeforeImplementation` — both a test and a source mutation exist and at
   least one failed test run has `firstTest.index < run.index < firstSource.index`
   (`tdd-signature.ts:203-208,223`);
6. `testFiles` / `sourceFiles` — de-duplicated paths in first-seen mutation
   order for class `"test"` / `"source"` (`tdd-signature.ts:210-214,224-225`);
7. `firstTestWrite` / `firstSourceWrite` — `{ index, path }` for the first
   mutation of each class, or `null` (`tdd-signature.ts:197-198,226-227`);
8. `added` — `{ test, source }` sums of `added` lines over mutations of each
   class (`tdd-signature.ts:215-216,228`); `"other"` mutations are recorded in
   `mutations` but contribute to neither sum;
9. `testRuns` — test-run objects in first-seen event order
   (`tdd-signature.ts:193,229`).

Malformed/truncated JSON lines are skipped before projection, so a truncated
stream keeps only complete frames; malformed structured event bodies degrade
through record guards rather than throwing. `signature` has no explicit throw
path for arbitrary input text; it returns a deterministic object without
reading files or clocks.

## Purity, authority and change boundaries

- **Pure and effect-free:** the owner imports only `node:crypto`
  (`tdd-signature.ts:8`) for the derived version digest; comments state it uses
  no filesystem, process, network, clock, randomness or model access
  (`tdd-signature.ts:3-6`). The wrapper adds no logic
  (`scripts/lib/tdd-signature.mjs:4-9`).
- **Chronology is evidence, not a pass condition:** `testFirst` and
  `redBeforeImplementation` describe observed transcript order; they grant no
  approval, grade, quality claim or merge authority. The CLI calls the
  signature "a reading, not a pass/fail gate" (`scripts/check-tdd-signature.mjs:22-23`).
- **No store/flag/schema/assertion-kind change:** the reader changes nothing the
  runner wrote, adds no assertion kind, flag, stage or store field
  (`tdd-signature.ts:3-6`), and defines no JSON Schema or `schema_version`.
  `SIGNATURE_VERSION` is a derived 16-hex version constant only
  (`tdd-signature.ts:53-56`).
- **No authority promotion:** receipt projection treats observed chronology as
  evidence only (`src/capabilities/evidence/implementation-receipt.ts:1963`),
  emits `unverified-chronology` for unobserved claims
  (`implementation-receipt.ts:1977-1978`) and `mismatched-chronology` when a
  claim contradicts the observed transcript (`implementation-receipt.ts:1980-1997`);
  quality claim remains advisory (`implementation-receipt.ts:2024-2025`).

## Read-only CLI `scripts/check-tdd-signature.mjs`

Usage: `node scripts/check-tdd-signature.mjs <run-dir>... [--json]`
(`scripts/check-tdd-signature.mjs:9-11,17-24`).

- **Input layout:** each run directory must contain `cases/`
  (`scripts/check-tdd-signature.mjs:39-41`); every case directory contributes
  `transcript.md` / `transcript.r<N>.md` files only
  (`scripts/check-tdd-signature.mjs:32-37`), sorted by repetition number
  (`transcript.r2.md` before `transcript.r10.md`) then locale name
  (`scripts/check-tdd-signature.mjs:26-35`). Each transcript is read as UTF-8
  and passed to `signature` (`scripts/check-tdd-signature.mjs:36,46`).
- **Memory only, no writes:** imports only `existsSync`, `readFileSync` and
  `readdirSync` (`scripts/check-tdd-signature.mjs:13`); it never writes files,
  changes status or calls a model.
- **Output:** `--json` prints pretty `{ report: [{ dir, draws: [{ case, rep,
  reading }] }] }` to stdout (`scripts/check-tdd-signature.mjs:57-58,69,73-75`);
  text mode prints `run <resolved-dir>` then one line per draw with
  `test-first`, `red-before`, `added test/source`, `tests`, `sources`, then a
  draw summary (`scripts/check-tdd-signature.mjs:78-100`).
- **Exit codes:** no arguments or `--help`/`-h` prints usage and exits 0
  (`scripts/check-tdd-signature.mjs:52-56`); any directory without `cases/`
  prints `not a readable run dir: <dir> — no cases/` to stderr and the process
  exits 2 without printing the report (`scripts/check-tdd-signature.mjs:41,60-71`);
  a readable run exits 0 regardless of signature values
  (`scripts/check-tdd-signature.mjs:71,101`). It never treats chronology as a
  pass/fail gate.

## Sole production caller and authority boundary

`scripts/lib/implementation-receipt.mjs:15` imports `signature` from
`./tdd-signature.mjs` and injects it as `readTddSignature` into the pure
projector (`scripts/lib/implementation-receipt.mjs:27-29`). The typed receipt
module receives the reader by dependency injection
(`src/capabilities/evidence/implementation-receipt.ts:917-926`) and calls it
only when `context.transcript` is non-empty (`implementation-receipt.ts:1965-1976`),
recording `{ test_first, red_before_implementation, version, source: "observed" }`.
The receipt projection keeps chronology as advisory evidence, never a quality
grade or authorization (`implementation-receipt.ts:1963,2024-2025`), and the
wrapper itself adds no write, policy, approval or gate behavior
(`scripts/lib/implementation-receipt.mjs:1-11`).

## Golden evidence

`scripts/lib/fixtures/tdd-signature-golden.json` freezes deterministic
synthetic classification, parsing and signature cases captured from this owner
at base `28047b1`; `scripts/lib/tdd-signature-golden.test.mjs` asserts both the
wrapper and typed owner reproduce every value byte for byte, key-order
determinism, non-mutation, fixture SHA-256/case counts, wrapper contract and
`SIGNATURE_VERSION` derivation/value, plus read-only CLI behavior. The fixture
contains no secrets or absolute paths; the original 11 behavior tests in
`scripts/lib/tdd-signature.test.mjs` remain unchanged. Exact commands, counts,
hashes and limits are recorded in
[`docs/evals/tdd-signature.md`](../../evals/tdd-signature.md).
