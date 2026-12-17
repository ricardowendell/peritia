# CLI3 — read-only spec and bootstrap inspection through the Peritia CLI (SPEC-0151 / #88)

Model-free integration evidence for forwarding existing read-only operations
through `bin/peritia.mjs`. No legacy script, fixture, schema, policy or
authority/apply operation changed; no model, network or real write occurred.

## Wrapped commands and boundaries

| Command | Forwards to | Boundary |
| --- | --- | --- |
| `peritia spec check [...]` | `scripts/spec-check.mjs [...]` | read-only spec contract check; `--spec`, `--base`, `--json`; exit 0/1/2 preserved; git root comes from caller cwd and `--base` reads that repo's diff |
| `peritia spec contract [...]` | `scripts/spec-contract.mjs [...]` | read-only SpecContract/readiness projection; `--spec`, `--json`; exit 0 (ready/blocked data) or 2 (usage/read/malformed) |
| `peritia spec frontier [...]` | `scripts/decision-frontier.mjs [...]` | read-only DecisionFrontier validation/projection/readiness bridge; `--frontier`, `--spec`, `--spec-id`, `--json`; exit 0/1/2 preserved |
| `peritia spec project [...]` | `scripts/domain-projection.mjs [...]` | read-only confirmed domain projection; `--glossary` or `--domain`, `--consumer`, optional `--confirmed-by`/`--source`, `--json`; exit 0/1/2 preserved |
| `peritia implementation contract [...]` | `scripts/implementation-contract.mjs [...]` | read-only prompt contract validation; `--spec`, `--prompt`, `--root`, `--json`, `--stamp`; `--stamp` prints stdout and never writes; exit 0/1/2 preserved |
| `peritia implementation receipt [...]` | `scripts/implementation-receipt.mjs [...]` | read-only receipt validation; `--receipt`, `--context`, `--json`; exit 0/1/2 preserved |
| `peritia bootstrap state --json [...]` | `skills/bootstrap-project-harness/scripts/harness-state.mjs [...]` | pure read-only RepositoryObservation only; wrapper requires `--json` (missing exits 2 without a child); forwards `--json`, `--scope <relative-dir>`, optional `dir`; exit 0 readable/64 unreadable; legacy default text smoke mode not exposed |
| `peritia bootstrap rust [...]` | `skills/bootstrap-project-harness/scripts/bootstrap-rust.mjs [...]` | read-only Rust profile or plan-only Rust bootstrap plan; `--json`, `--plan`, `--activity <activity>`, optional `dir`; exit 0/2/64 preserved; never writes/installs/executes cargo |

`bootstrap state` deliberately excludes legacy default text mode because
`stateOf` runs `smoke()`, which can spawn `just smoke` or `python3 -m
py_compile` in the target repository. The `--json` path uses pure `observe()`
file/manifest reads and is the only mode exposed through the wrapper.

The wrapper performs static dispatch only: argv arrays to existing scripts via
`process.execPath`, no shell, no flag rewriting, no JSON wrapper. Unsupported
nouns/verbs exit 2 on stderr without a child; forwarded legacy errors preserve
exit/stderr including exit 64.

## Deferred scope

Not exposed by this slice: bootstrap `apply`; adapters for the pure-module
`bootstrap-plan`/`bootstrap-readiness`/`bootstrap-operational` libraries (no
existing CLI entry point); `adr-transaction --apply`; any approval/stale-plan
authority operation; CLI4 profiles/activation. #88 remains open for a later
authority slice only when an existing authority contract/CLI is exposed.

## Pinned commands and observed results (worktree, 2026-12-17)

| Command | Result |
| --- | --- |
| `node --test scripts/lib/cli.test.mjs` | 19 tests, 19 pass, 0 fail (14 prior CLI0/CLI1 + 3 CLI2 + 2 CLI3) |
| `node --test scripts/lib/*.test.mjs` | 319 tests, 319 pass, 0 fail |
| `node --test scripts/lib/evals/*.test.mjs` | 575 tests, 575 pass, 0 fail |
| `node --test skills/bootstrap-project-harness/scripts/*.test.mjs` | 90 tests, 90 pass, 0 fail |
| `node scripts/validate-skills.mjs --root skills` | 18 SKILL.md scanned; `All clear.` |
| `node scripts/eval.mjs check --root skills` | parsed 135 cases (133 runnable, 2 manual); 133 fixtures staged; no findings |
| `node scripts/check-sensor-parity.mjs` | 2/2 fixtures in parity |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0151-cli-spec-bootstrap-operations.md` | exit 0; only expected `depends_on-asymmetric` warnings for implemented dependencies |

## Test coverage and fixture parity

All parity assertions compare exact status, stdout and stderr against the direct
legacy script, and snapshot target/input trees before and after.

- **`spec check`:** clean draft spec (exit 0), directory-scope violation (exit
  1), missing option/file (exit 2) and invocation from outside a git repository
  (legacy git-root error exit 2) matched; spec files unchanged.
- **`spec contract`:** ready, blocked (`blocking-question-ready-claim`) and
  unknown-dependency (`unknown-question-dependency`) fixtures matched in
  text/JSON with exit 0; blocked/unknown readiness stayed data; missing spec and
  malformed no-frontmatter temp spec matched exit 2.
- **`spec frontier`:** `valid-open` frontier (exit 0) and
  `persistence-not-warranted` (exit 1) matched; the
  `blocks-matching-spec` readiness fixture with a matching SPEC-9100 spec file
  exercised the unresolved-blocker bridge in text/JSON (exit 0, blocked
  readiness, `frontier_blockers ["Q-1"]`) with exact legacy parity; no inputs
  mutated.
- **`spec project`:** `valid-full` domain (exit 0), `candidate-item` (exit 1),
  and the real accepted `docs/glossary.md` projection (exit 0, 43 terms, 0
  candidates) matched; Markdown sources unchanged.
- **`implementation contract`:** fixture pairs `valid` (exit 0), `stale-spec`,
  `missing-read-dependency`, `unauthorized-exception` and `lost-must-not`
  (exit 1), JSON/text parity, read-dependency root unchanged; `--stamp` output
  matched, included `contract_sha`, and left the prompt/spec files unchanged
  (stdout-only).
- **`implementation receipt`:** `valid-red-green` (exit 0) and
  `self-asserted-success`, `missing-test-evidence`, `invalid-evidence`,
  `unverified-read-dependency` (exit 1) JSON/text parity, files unchanged;
  broken JSON exit 2 matched.
- **`bootstrap state --json`:** readable repo observation, `--scope sub`,
  missing scope (exit 64) and missing root (exit 64) matched; bad forwarded flag
  exit 2 matched; missing `--json` produced wrapper exit 2, empty stdout,
  stderr `bootstrap state requires --json`, and never invoked legacy text smoke;
  fixture tree unchanged.
- **`bootstrap rust`:** default summary, `--json`, `--plan`, and `--plan
  --activity investigate_hypothesis` matched exit 0 on a temp Cargo fixture;
  missing dir exit 64, empty dir exit 2 and unknown flag exit 2 matched; tree
  unchanged.
- **Wrapper source scan:** only the four existing Node stdlib imports; no
  network module, `fetch`, shell, file-write function or model invocation; all
  prior CLI0/CLI1/CLI2 tests remain green.

## Consumer dogfooding

Real read-only commands on this checkout (no writes or model):

```sh
node bin/peritia.mjs bootstrap state --json .
node bin/peritia.mjs spec project --glossary docs/glossary.md --consumer groom-backlog \
  --confirmed-by "Peritia project glossary" --source docs/glossary.md --json
node bin/peritia.mjs spec contract --spec docs/specs/active/SPEC-0151-cli-spec-bootstrap-operations.md --json
```

Observed: `bootstrap state --json .` returned exit 0 with `readable: true`,
`scope: "."`, `stack: "ts"`, 9 capabilities, no conflicts and no unknowns;
`spec project` returned exit 0 with `ok: true`, 43 terms and 0 candidates;
`spec contract` returned exit 0 with SPEC-0151 obligations/criteria and
readiness data (assessment only; `authorization: false`).

## Limitations

- CLI3 is read-only interface integration: no legacy script, schema, policy,
  PDLC/workflow engine or authority/apply operation was added or changed.
- Deferred bootstrap plan/readiness/apply adapters and `adr-transaction --apply`
  remain out of scope; #88 stays open for the authority/apply slice.
- The wrapper adds a `bootstrap state` `--json` requirement; legacy default text
  behavior (including smoke execution) remains only on the direct legacy script.
- No paid/model/network call or real repository write occurred; no behavioral
  or efficiency claim is made.
- Spec-check reports only pre-existing `depends_on-asymmetric` warnings because
  implemented dependency specs do not list reverse `blocks`.
