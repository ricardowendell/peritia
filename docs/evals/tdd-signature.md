# tdd-signature runtime-contract and golden evidence (SPEC-0237 / #106)

Model-free evidence for the existing strict TypeScript F20d `tdd-signature`
owner, its legacy wrapper, read-only checker CLI and sole production receipt
caller. The runtime contract and code citations live in
[`docs/analysis/architecture/tdd-signature-runtime-contract.md`](../analysis/architecture/tdd-signature-runtime-contract.md).
No runtime, behavior, CLI, schema, version, dependency, authority, policy or
historical-evidence change is made; no model, network or paid draw is used.

## Pinned inputs

| Field | Value |
| --- | --- |
| Base | `28047b1` (worktree branch `pdlc/SPEC-0237-spec-contract-exported-types-and-tdd-signature-runtime-contract-evidence`) |
| Node | v24.22.3 |
| Strict-TS owner | `src/capabilities/evidence/tdd-signature.ts` (231 lines, SHA-256 `4ca41fdd9ec26ba653137f83e8f2980d7f49b5a9ccec8ef6a10bab4cec956742`) |
| Legacy wrapper | `scripts/lib/tdd-signature.mjs` (9 lines, SHA-256 `60f90878a9532de1f8d0d59c2c26f5f4340c9d4e591c7309d0307f9bc82c8997`) |
| Existing behavior tests | `scripts/lib/tdd-signature.test.mjs` (11 tests, SHA-256 `aacc649b1e6b66505b0887ccc6d06adb7b21cb2f04b74249823f4339e4a4762a`) |
| Frozen golden fixture | `scripts/lib/fixtures/tdd-signature-golden.json` (21,643 bytes, SHA-256 `164050e9e9b076a29ecdd4817ed9e2dc6ede452528c70b7bec26d0f35df89de3`) |
| New golden parity test | `scripts/lib/tdd-signature-golden.test.mjs` (8 tests) |
| Read-only CLI | `scripts/check-tdd-signature.mjs` (104 lines) |
| Sole production caller | `scripts/lib/implementation-receipt.mjs:15,28` |
| `SIGNATURE_VERSION` | `016465e7d7743734` |

## Commands and results

All commands are model-free, offline and deterministic:

```sh
node --test scripts/lib/tdd-signature.test.mjs
# 11 tests, 11 pass, 0 fail

node --test scripts/lib/tdd-signature-golden.test.mjs
# 8 tests, 8 pass, 0 fail

node --input-type=module -e "import { SIGNATURE_VERSION, signature } from './src/capabilities/evidence/tdd-signature.ts'; console.log(SIGNATURE_VERSION, signature('').events)"
# 016465e7d7743734 0

node --input-type=module -e "import { createHash } from 'node:crypto'; console.log(createHash('sha256').update('tdd-signature-v1:write-content+edit-additions+test-run-exit').digest('hex').slice(0, 16))"
# 016465e7d7743734

node --test "src/**/*.test.ts"
# 33 tests, 33 pass, 0 fail
```

The golden test computes the fixture SHA-256 from the frozen bytes and pins
`164050e9e9b076a29ecdd4817ed9e2dc6ede452528c70b7bec26d0f35df89de3`; it pins 12
signature cases, 15 `classifyPath` cases and 5 `parseEvents` cases, the
`SIGNATURE_VERSION` derivation/value and the unchanged hashes above.

## Golden fixture contents and parity observations

`scripts/lib/fixtures/tdd-signature-golden.json` is synthetic and deterministic
with relative paths only and no secrets or absolute paths (self-scanned by the
test). It pins:

- 15 `classifyPath` rows: source/test/other extensions, test directories
  (`test/`, `tests/`, `__tests__/`, `spec/`), test file suffixes, non-code files
  in test directories, docs/JSON/extensionless paths, uppercase extension,
  `contest/` prefix non-match, backslash paths and empty input;
- 5 `parseEvents` rows: fenced `## Transcript` with prose outside the fence,
  raw JSONL with a truncated frame, malformed non-JSON lines, non-string `null`,
  heading without a fence and empty input;
- 12 `signature` rows: empty transcript, batch (test then source then green),
  TDD red-green, piped failing output with tool exit 0, explicit `EXIT=1`
  marker, green `fail 0` + `EXIT=0`, raw JSONL, truncated raw frame, malformed
  fenced lines, classification/dedup with patch-line and `newString`
  fallbacks plus a docs mutation, pre-existing red and `newString` fallback.

Observed parity through both `scripts/lib/tdd-signature.mjs` (wrapper) and
`src/capabilities/evidence/tdd-signature.ts` (typed owner):

- every one of the 12 signature results is `deepEqual` to the frozen expected
  object and identical in `JSON.stringify` key order (`version`, `events`,
  `mutations`, `testFirst`, `redBeforeImplementation`, `testFiles`,
  `sourceFiles`, `firstTestWrite`, `firstSourceWrite`, `added`, `testRuns`);
- every parse and classification result matches the frozen expectation for
  both paths; repeated calls are deterministic and the fixture/transcripts are
  not mutated;
- wrapper and typed owner export the same four runtime names with identical
  values, and the wrapper remains a 9-line pure re-export;
- the read-only CLI reproduces the `tdd-red-green` golden reading in text and
  `--json` modes, exits 2 for a directory without `cases/`, exits 0 for
  `--help`, and leaves the temporary run tree unchanged;
- `SIGNATURE_VERSION` is the derived 16-hex prefix of
  `sha256("tdd-signature-v1:write-content+edit-additions+test-run-exit")` and
  equals `016465e7d7743734` in the owner, wrapper and fixture.

## Limits

- Synthetic transcripts only: no real evaluation run, live host, model,
  network or paid draw was used; no behavioral rate or quality claim is made.
- The golden fixture is parity strengthening for the existing reader, not a new
  schema, store, flag, assertion kind or authority; chronology remains evidence
  and never a pass condition.
- The existing 11 behavior tests, `SIGNATURE_VERSION`, wrapper contract,
  historical prompt/evidence pages and frozen fixtures are unchanged; this page
  adds current evidence and does not rewrite historical pilot records.
- The fixture/test record only this owner's pure behavior; downstream receipt
  use stays advisory through the unchanged injection boundary documented in the
  runtime-contract page.
