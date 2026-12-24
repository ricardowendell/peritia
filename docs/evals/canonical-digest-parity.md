# Cross-family canonical and digest parity vectors — model-free evidence (`SPEC-0238`)

Status: model-free evidence for `SPEC-0238` (`V2.33.0`, `TASK-263`, issue
`#106`): the `F19 Validation-layer/canonical identity` P5/S5 slice from the
`SPEC-0233` audit. Observed on one macOS arm64 host: Darwin `27.2.0`, macOS
`27.2.1` (`26B131`), arm64, 14 logical CPUs, `38654705664` bytes memory, Node
`v24.22.3`, npm `11.19.1`, Git `2.56.1`, TypeScript `7.0.2`,
`dependency-cruiser@18.9.1`, `oxlint@1.98.0`, `oxlint-tsgolint@7.1.2000`.
Model/API cost: **$0, 0 tokens, 0 paid/model calls**; no network call, paid run,
push, tag, publication or repository/global mutation is involved. The
worktree's gitignored `node_modules/` was copied offline from the already
installed exact-pinned checkout (`package-lock.json` unchanged); no `npm install`
or network download ran. Temp state used only isolated OS temp directories that
were removed.

- **Pinned baseline:** `d5060a60f9d5e49b548e0129c2254e23191d643f` (`d5060a6`),
  base of branch
  `pdlc/SPEC-0238-cross-family-canonical-digest-parity-vectors-and-validation-layer-evidence`.
  Every expected output below was captured from the existing implementation at
  this revision before the fixture was frozen.
- **Companion analysis:** [`docs/analysis/architecture/validation-layer-canonical-parity.md`](../analysis/architecture/validation-layer-canonical-parity.md).
- **Declared change set (only five files):**
  `scripts/lib/fixtures/canonical-digest-parity.json` (new),
  `scripts/lib/canonical-digest-parity.test.mjs` (new),
  `docs/analysis/architecture/validation-layer-canonical-parity.md` (new),
  `docs/evals/canonical-digest-parity.md` (new), and this spec's
  `Results`/`status: implemented`. No production source/helper/wrapper/CLI/
  schema/existing fixture/prompt/history/glossary/ADR/policy/authority/package/
  lockfile/CI/dependency changed; no existing vector was rewritten.

## 1. Fixture

- Path: `scripts/lib/fixtures/canonical-digest-parity.json`
- Schema: `schema_version: "1.0.0"`; `domain_tag: { "exists": false, ... }`
- Case count: **16** (`canonical_vectors` 5, `family_vectors` 10,
  `framing_vectors` 1)
- Size: **16460 bytes**
- SHA-256: **`b46e7e9f0e1d9810c893d99610916f6403e4d096a00b3411c9d75fddffa5b220`**
- Fixture SHA-256, byte length, schema version, case count and section counts
  are pinned in `scripts/lib/canonical-digest-parity.test.mjs`. Inputs are
  synthetic (no secrets or absolute paths) and expected outputs are root-
  independent relative paths/values.

### Case matrix

| Section | Family / vector | Input selection / framing | Pinned expected outputs |
| --- | --- | --- | --- |
| `canonical_vectors` (5) | `key-order`, `arrays-and-scalars`, `strings-escaping-and-unicode`, `nested-objects`, `combined-nested-unicode-scalars` | Canonical JSON through typed evidence `canonical` and `scripts/lib/evidence-contract.mjs` wrapper | Canonical JSON string, SHA-256 hex, `sha256:<hex>` digest for each vector |
| `family_vectors` (10) | `decision-contract` / `digestOf` | Canonical JSON over the entire supplied value | `sha256:` digest |
| | `decision-contract` / `questionFor-questionDigest` | Canonical JSON over nine selected question fields (`questionDigest`) plus `questionFor` output | Full question object and `question_digest` |
| | `correction-proposal` / `contextDigest-raw-text` | Raw UTF-8 text | `sha256:` digest |
| | `decision-frontier` / `applyFrontierToReadiness-frontier-digest-and-projections` | Canonical JSON over the **supplied** frontier object; validator and projection outputs | `validate_ok`, `open_questions`, `frontier_digest`, readiness status/blockers/blocking questions |
| | `spec-contract` / `projectSpecContract-raw-spec-digest-and-readiness-contract-digest` | Raw UTF-8 spec text for `spec.digest`; canonical JSON over projected contract for `contract_digest` | `spec_digest`, `contract_digest`, readiness status, criteria count |
| | `domain-projection` / `validateDomainMarkdown-raw-source-digest-and-projection` | Raw UTF-8 Markdown | `source_digest` and projection summary (source/authority/semantic_equivalence/domain/consumer/counts) |
| | `experiment-contract` / `canonical-and-sha256Digest` | Canonical JSON | `canonical_json`, `sha256:` digest |
| | `evidence-adapter` / `digestOf` | Canonical JSON via evidence `canonical` | `sha256:` digest |
| | `evals-cache` / `canonical` | Canonical JSON | `canonical_json` |
| | `profiles-resolver` / `canonicalJson` | Canonical JSON | `canonical_json` |
| `framing_vectors` (1) | `raw-text-vs-canonical-json-same-string` | Same string framed raw UTF-8 text vs canonical JSON | `raw_text_digest`, `canonical_json`, `canonical_json_digest` and their difference |

## 2. Cross-family parity and framing observations

- **Wrapper/typed agreement:** the test asserts strict function identity and
  exact output agreement between the compatibility wrappers
  (`scripts/lib/{evidence-contract,decision-contract,correction-proposal,decision-frontier,spec-contract,domain-projection}.mjs`)
  and their strict-TS owners, plus identical question, readiness, contract,
  projection and digest outputs.
- **Canonical JSON agreement:** for the supplied nested/Unicode/scalar input,
  evidence `canonical` (typed and wrapper), decision-contract `digestOf`,
  experiment-contract `canonical`/`sha256Digest`, eval-cache `canonical`,
  profile-resolver `canonicalJson` and evidence-adapter `digestOf` agree
  byte-for-byte (`canonical_json` and `sha256:` digest); reversed object keys
  produce identical output. Determinism and before/after deep compares show no
  input mutation.
- **Raw-text vs canonical-JSON framing:** for the same string, raw UTF-8 text
  digest (`correction-proposal.contextDigest`) is `sha256:96c60aa5…` while
  canonical-JSON digest (`decision-contract.digestOf` / evidence canonical +
  SHA-256) is `sha256:8c84b3ef…`; spec raw `spec.digest` differs from its
  projected canonical `contract_digest`; domain raw `source_digest` differs from
  canonical JSON over the same Markdown. These are input-selection/framing
  differences, not a domain tag.
- **No per-family domain tag:** every digest is `sha256:<64 hex>` over either
  raw UTF-8 bytes or canonical JSON (whole value or selected fields). No family
  or domain label appears in canonical JSON or in any digest; the test asserts
  that no covered family label is a substring of the canonical JSON/digest and
  that raw/framed digests equal plain SHA-256 of the stated framing. The fixture
  records `domain_tag.exists: false`. This slice does not claim distinct
  cryptographic domain separation beyond framing/selection.
- **Selected-field and supplied-object framing:** `questionFor` +
  `questionDigest` pins the nine selected fields; an extra unrelated property
  changes `digestOf` but not `questionDigest`. `applyFrontierToReadiness`
  `frontier.digest` equals canonical JSON over the supplied frontier object and
  also matches evidence canonical + SHA-256; validator/projection outputs stay
  deterministic and the readiness report keeps `authorization: false`.
- **Negative control (temp-only):** a temp copy of the fixture is mutated in
  four ways (expected canonical JSON field, expected family digest, case count,
  schema version); the parity comparison fails for each mutation independent of
  the file-SHA-256 freeze check, while the repository fixture remains untouched
  and its SHA-256 unchanged.
- **Source self-scan:** the new `.mjs` test source/code is scanned for forbidden
  tokens (`any`, `as <identifier>`, non-null assertion, `@ts-ignore`,
  `@ts-expect-error`, `@ts-nocheck`) and effect imports; the scan passes.
- **Documented-only owners:** evidence `bundle`, `store` and `store-io`
  (plus the `review-gate` digest used by `bundle`/`store-io`) are documented in
  the companion analysis with citations but are not fixture-covered here.

## 3. Exact model-free commands and results

All commands run from the worktree root with `LC_ALL=C TZ=UTC`. Focused counts
are from the observed runs at baseline `d5060a6` with the five declared files.

| Command | Observed result |
| --- | --- |
| `node --test scripts/lib/canonical-digest-parity.test.mjs` | exit 0 — `tests 7`, `pass 7`, `fail 0` |
| `node --test scripts/lib/evidence-contract.test.mjs` | exit 0 — `tests 13`, `pass 13`, `fail 0` |
| `node --test scripts/lib/decision-contract.test.mjs` | exit 0 — `tests 19`, `pass 19`, `fail 0` |
| `node --test scripts/lib/correction-proposal.test.mjs` | exit 0 — `tests 19`, `pass 19`, `fail 0` |
| `node --test scripts/lib/decision-frontier.test.mjs` | exit 0 — `tests 5`, `pass 5`, `fail 0` |
| `node --test scripts/lib/domain-projection.test.mjs` | exit 0 — `tests 5`, `pass 5`, `fail 0` |
| `node --test scripts/lib/spec-contract.test.mjs` | exit 0 — `tests 14`, `pass 14`, `fail 0` |
| `node --test scripts/lib/experiment-contract.test.mjs` | exit 0 — `tests 11`, `pass 11`, `fail 0` |
| `node --test scripts/lib/profile-resolver.test.mjs` | exit 0 — `tests 22`, `pass 22`, `fail 0` |
| `node --test scripts/lib/evidence-bundle.test.mjs` | exit 0 — `tests 16`, `pass 16`, `fail 0` |
| `node --test scripts/lib/evidence-store.test.mjs` | exit 0 — `tests 24`, `pass 24`, `fail 0` |
| `node --test scripts/lib/evidence-store-io.test.mjs` | exit 0 — `tests 19`, `pass 19`, `fail 0` |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 973`, `pass 973`, `fail 0` |
| `npm run --silent selftest` | exit 0 — `eval.mjs check` exit 0; evals `tests 575` pass 575 fail 0; lib `tests 973` pass 973 fail 0; bootstrap `tests 90` pass 90 fail 0; check-staleness `tests 7` pass 7 fail 0; rust-luminary `tests 4` pass 4 fail 0; src TS `tests 33` pass 33 fail 0; sensor parity `2/2 fixtures in parity` |
| `npm run --silent typecheck` | exit 0 — empty stdout/stderr (TypeScript `7.0.2`, pinned `tsc --noEmit`) |
| `npm run --silent lint:code` | exit 0 — `ok code lint — 85 findings across 70 files match 85 explicit baseline entries; 0 new, 0 stale` |
| `npm run --silent boundaries` | exit 0 — `no dependency violations found (194 modules, 607 dependencies cruised)` |
| `npm run --silent release:check` | exit 0 — `ok consumer smoke — archive agent-skills@1.1.0-preview.1 (1); checks 17; isolated HOME unchanged; workspace cleaned` |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `ok docs assurance — 7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-catalog.mjs` | exit 0 — `ok check catalog — 20 checks, 4 profiles, 8 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots.` / `All clear.` |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0238-cross-family-canonical-digest-parity-vectors-and-validation-layer-evidence.md --base d5060a6` | exit 0 — contract holds |

## 4. Focused existing-suite counts and unchanged surfaces

The focused suites above total 167 tests (`13 + 19 + 19 + 5 + 5 + 14 + 11 + 22
+ 16 + 24 + 19`) plus the new 7-test parity suite, all passing. Existing
frozen/current surfaces were not modified: `contracts/evidence/fixtures/schema-parity.json`
(16 differential + 17 golden canonical vectors), `scripts/lib/fixtures/*`
existing files (including `domain-projections.json`, `spec-contracts.json`,
`decision-frontiers.json`, `experiment-contract.json`), `docs/glossary.md`,
ADRs, prompts, history and the five layer-owner modules themselves remain
unchanged. No contract fixture count changed (the new fixture lives under
`scripts/lib/fixtures/`). `git diff --name-only d5060a6...HEAD` lists exactly
the five declared files.

## 5. Honest limits

- Synthetic vectors only: no external consumer, production data, real run
  artifact, historical fixture rewrite/rehash or real project store was used.
- One macOS arm64 host; no network access, paid/model draw, schema-tooling
  adoption, generated types, build step, formal JSON Schema, new dependency or
  runtime behavior change.
- This slice is parity/analysis only: it does **not** extract a shared canonical
  library/kernel/package, does not change any helper/wrapper/signature/digest,
  and does not satisfy or approve an `ADR-0008` kernel admission; any future
  extraction needs its own approved spec, named public interface, behavior/
  parity and purity tests, and recorded ownership.
- Documented-only owners (`bundle`, `store`, `store-io` and `review-gate`'s
  digest use) are covered by existing tests and the companion analysis citations,
  not by new fixture vectors.
- No action or claim here closes `#106`, the `V2.33.0` horizon or any remaining
  slice; repository-recorded references and remaining slices stay open for
  separate human decisions.
