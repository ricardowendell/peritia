# Experiment contract and model-free verifier evidence (SPEC-0170 / #93)

Model-free E0 evidence for `V2.18.0`. Markdown remains authoritative and the
structured contract is optional and read-only. No eval store run directory,
paid draw, model call, network call, new skill, new CLI subcommand, runner or
runtime dependency was added. Under
[`evaluation-protocol.md`](evaluation-protocol.md), this is deterministic
contract evidence only: it never claims scientific validity, behavioral
outcome or a live comparison.

## Pinned inputs

| Field | Value |
| --- | --- |
| Contract guidance | `docs/analysis/exploration/experiment-contract.md` (contract v1) |
| Pure validator | `src/capabilities/exploration/experiment-contract.ts` (schema `1.0.0`, producer `experiment-contract`) |
| Read-only helper | `scripts/experiment-contract.mjs <contract.json> [--json]` (also `--contract`, repeatable `--run`, `--help`) |
| Frozen fixtures | `scripts/lib/fixtures/experiment-contract.json` (13 cases) |
| Tests | `scripts/lib/experiment-contract.test.mjs` (11 tests) |
| Node | v24.22.3 |

## Commands and results

```sh
node --test scripts/lib/experiment-contract.test.mjs
# 11 tests, 11 pass, 0 fail

npx tsc --noEmit
# TypeScript: No errors found (strict TypeScript, erasable syntax)

npm run --silent boundaries
# no dependency violations found (112 modules, 331 dependencies cruised)

node scripts/check-evidence.mjs
# 6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; exit 0

node --test scripts/lib/*.test.mjs
# 381 tests, 381 pass, 0 fail

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0170-experiment-contract.md --base HEAD~1
# ok after the implementation commit; only the 7 declared files change
```

The pure-module source scan in the test suite asserts only a `node:crypto`
import and no filesystem/process/network/clock/randomness/model access. The CLI
source scan and read-only directory snapshot assert no writes, command
execution, shell, model flags, network or mutation of the input contract.

## Fixture matrix and structural findings

`node --input-type=module -e '… validate each fixture case …'` (the same
assertions are covered by `scripts/lib/experiment-contract.test.mjs`) produced:

| Fixture | `ok` | Outcome | Errors/warnings/info | Finding codes | Severity |
| --- | --- | --- | --- | --- | --- |
| `valid-supported` | true | `supported` | 0/0/0 | none | — |
| `valid-rejected` | true | `rejected` | 0/0/0 | none | — |
| `valid-inconclusive` | true | `inconclusive` | 0/0/0 | none | — |
| `valid-invalid` | true | `invalid` | 0/0/1 | `aborted-run` | info (visible, non-blocking) |
| `valid-lightweight` | true | `inconclusive` | 0/0/0 | none | — |
| `malformed` | false | `supported` | 6/0/0 | `malformed-contract` ×6 | error |
| `stale` | false | `supported` | 1/0/0 | `stale-freeze` | error |
| `changed-oracle` | false | `supported` | 1/0/0 | `oracle-changed` | error |
| `unequal-inputs` | false | `supported` | 1/0/0 | `unequal-inputs` | error |
| `post-hoc-threshold` | false | `supported` | 2/0/0 | `post-hoc-threshold` ×2 | error |
| `missing-run` | false | `supported` | 1/0/0 | `missing-run` | error |
| `aborted-run` | false | `supported` | 1/0/0 | `aborted-run` | error |
| `fabricated` | false | `supported` | 1/0/0 | `fabricated-evidence` | error |

Additional mutation tests cover an unfalsifiable hypothesis, missing baseline,
duplicate ids, unknown arm, unequal controls, an explicitly declared arm
difference (info, valid), post-hoc oracle, unknown criterion value with a
claimed pass (`unknown-not-pass`), promotion without authority, invalid outcome
without `invalid_reason` and unknown fields. Every result carries
`scientific_validity: "not_assessed"` and preserves `judgment_required` and
`unknown` lists instead of turning them into pass.

## Reproduced local model-free comparison

This is one real local, deterministic comparison run during implementation,
not a paid/model/network experiment. It compared a baseline insertion-order
JSON SHA-256 digest with the contract module's canonical sorted-key digest on
the same two-key objects in two insertion orders.

- **Question:** Do two equal JSON objects with different key insertion order
  produce the same SHA-256 digest when keys are canonically sorted?
- **Hypothesis (falsifiable):** Sorting object keys before SHA-256 yields
  identical digests for the same object with different key insertion order; the
  two digests differing rejects it.
- **Arms and controls:** baseline `JSON.stringify` insertion-order SHA-256 vs
  candidate canonical sorted-key SHA-256; same Node v24.22.3, same inputs, local
  no-model/no-network environment.
- **Inputs:** the recorded objects `{b:1,a:2}` and `{a:2,b:1}`, digest
  `sha256:e7ba22556178909f739950758cdc5c8cb411574bdf1fc0c266e9070e04d011f8`.
- **Predeclared criterion/oracle:** `equal == 1` (identical digests across key
  orders); oracle digest
  `sha256:f237724044a4e6759d3b20f62e6d3f83801d279f4708bfb2c14b2d2d98dabfce`
  for the recorded inline equality rule, predeclared before the commands.
- **Budget/stop rule:** 2 local node commands, under 5 seconds, no model or
  network; stop on any command failure.

Recorded input/command/artifact run (temp directory, outside the repository;
removed after recording):

```sh
TMP=$(mktemp -d /private/var/folders/4y/djb3lgn91gl9t5hxytq19y600000gn/T/opencode/exp-eval.XXXXXX)

cd "$TMP"
node -e 'const c=require("node:crypto"); const d=(v)=>"sha256:"+c.createHash("sha256").update(JSON.stringify(v),"utf8").digest("hex"); const a=d({b:1,a:2}), b=d({a:2,b:1}); console.log(JSON.stringify({a,b,equal:a===b?1:0}))' > baseline.out

# from the repository root, with the candidate relative to that root:
node --input-type=module -e 'import { sha256Digest } from "./src/capabilities/exploration/experiment-contract.ts"; const a=sha256Digest({b:1,a:2}), b=sha256Digest({a:2,b:1}); console.log(JSON.stringify({a,b,equal:a===b?1:0}))' > candidate.out
```

Observed run results (exact bytes recorded via `shasum -a 256`):

| Arm | Exit | Recorded output | Artifact SHA-256 | Observed `equal` |
| --- | --- | --- | --- | --- |
| baseline | 0 | `{"a":"sha256:a1d46c…","b":"sha256:d3626a…","equal":0}` | `sha256:63f8fd971a5f2fb4eaf18b97b75ca9d2dd8fd28e24e149a69132c8606c0321aa` | 0 |
| candidate | 0 | `{"a":"sha256:d3626a…","b":"sha256:d3626a…","equal":1}` | `sha256:f6096c913b762a248f982f0cc9ad8257a6bd199fb216962d1e6116100fd5c327` | 1 |

The recorded contract (written to `$TMP/contract.json` in the run; reproduced
below so the check can be rerun) is:

```json
{
  "contract_version": "1.0.0",
  "id": "exp-canonical-key-order",
  "mode": "confirmatory",
  "question": "Do two equal JSON objects with different key insertion order produce the same SHA-256 digest when keys are canonically sorted?",
  "hypothesis": {
    "statement": "Sorting object keys before SHA-256 yields identical digests for the same object with different key insertion order.",
    "falsifiable": true
  },
  "arms": [
    {
      "id": "baseline",
      "role": "baseline",
      "description": "JSON.stringify insertion-order SHA-256",
      "inputs": ["json-objects-key-order"],
      "controls": ["node-v24.22.3", "local-no-model", "same-inputs"]
    },
    {
      "id": "candidate",
      "role": "candidate",
      "description": "canonical sorted-key SHA-256 (experiment contract module)",
      "inputs": ["json-objects-key-order"],
      "controls": ["node-v24.22.3", "local-no-model", "same-inputs"]
    }
  ],
  "inputs": [
    {
      "ref": "json-objects-key-order",
      "digest": "sha256:e7ba22556178909f739950758cdc5c8cb411574bdf1fc0c266e9070e04d011f8"
    }
  ],
  "controls": ["node-v24.22.3", "local-no-model", "same-inputs"],
  "criteria": {
    "metric": "equal",
    "operator": "==",
    "threshold": 1,
    "unit": "boolean-as-int",
    "predeclared": true
  },
  "oracle": {
    "provenance": "recorded Node v24.22.3 inline digest equality commands in this local model-free comparison; baseline.out/candidate.out artifacts",
    "digest": "sha256:f237724044a4e6759d3b20f62e6d3f83801d279f4708bfb2c14b2d2d98dabfce",
    "predeclared": true
  },
  "freeze": {
    "status": "frozen",
    "criteria_digest": "sha256:6bfa7ed466f27af103bac094a8fff2ead3066edcdfc4567ec5dd65b8d788e265",
    "oracle_digest": "sha256:116dc4e0776f165ac34b8e4d39fd70029febd379fedac84eb18bbdd036c6ff5b",
    "inputs_digest": "sha256:2da92b68f1ad32de20527da72c437ef152319c6883029ebec1a9902f526d5094"
  },
  "budget": {
    "limit": "2 local node commands, <5 seconds, no model or network",
    "stop_rule": "stop after one recorded command per arm or on any command failure"
  },
  "runs": [
    {
      "id": "run-baseline-1",
      "arm": "baseline",
      "status": "completed",
      "command": "node -e 'const c=require(\"node:crypto\"); const d=(v)=>\"sha256:\"+c.createHash(\"sha256\").update(JSON.stringify(v),\"utf8\").digest(\"hex\"); const a=d({b:1,a:2}), b=d({a:2,b:1}); console.log(JSON.stringify({a,b,equal:a===b?1:0}))' > baseline.out",
      "identity": "local-baseline-1",
      "environment": "local macOS arm64; node v24.22.3; no model/network",
      "exit_code": 0,
      "observations": [{ "metric": "equal", "value": 0 }],
      "artifacts": [{ "ref": "baseline.out", "digest": "sha256:63f8fd971a5f2fb4eaf18b97b75ca9d2dd8fd28e24e149a69132c8606c0321aa" }],
      "cost": { "amount": 0, "currency": "USD" }
    },
    {
      "id": "run-candidate-1",
      "arm": "candidate",
      "status": "completed",
      "command": "node --input-type=module -e 'import { sha256Digest } from \"./src/capabilities/exploration/experiment-contract.ts\"; const a=sha256Digest({b:1,a:2}), b=sha256Digest({a:2,b:1}); console.log(JSON.stringify({a,b,equal:a===b?1:0}))' > candidate.out",
      "identity": "local-candidate-1",
      "environment": "local macOS arm64; node v24.22.3; no model/network",
      "exit_code": 0,
      "observations": [{ "metric": "equal", "value": 1 }],
      "artifacts": [{ "ref": "candidate.out", "digest": "sha256:f6096c913b762a248f982f0cc9ad8257a6bd199fb216962d1e6116100fd5c327" }],
      "cost": { "amount": 0, "currency": "USD" }
    }
  ],
  "amendments": [],
  "outcome": {
    "classification": "supported",
    "rationale": "Candidate canonical digest matched across key orders (equal=1); baseline insertion-order digest differed (equal=0), meeting the predeclared equal==1 criterion.",
    "judgment_required": ["whether this local single-input check generalizes beyond the recorded objects"],
    "unknown": [
      "other JSON edge cases (for example unicode normalization)",
      "timing/cost beyond local zero-cost run"
    ]
  },
  "limitations": ["single local model-free run", "synthetic two-key objects", "no statistical sample"],
  "uncertainty": {
    "status": "reported",
    "detail": "One run per arm; observed equal values 0 and 1; no interval computed."
  },
  "disposition": {
    "decision": "retain evidence",
    "rationale": "Keep the deterministic digest comparison; no promotion or change to existing contracts.",
    "authority": null
  }
}
```

Through the verifier:

```sh
node scripts/experiment-contract.mjs "$TMP/contract.json" --json
# exit 0; ok: true; outcome: "supported"; findings: []
# summary: 0 errors, 0 warnings, 0 info, 2 runs, 2 completed
# computed.criteria_digest = sha256:6bfa7ed466f27af103bac094a8fff2ead3066edcdfc4567ec5dd65b8d788e265
# computed.oracle_digest   = sha256:116dc4e0776f165ac34b8e4d39fd70029febd379fedac84eb18bbdd036c6ff5b
# computed.inputs_digest   = sha256:2da92b68f1ad32de20527da72c437ef152319c6883029ebec1a9902f526d5094

node scripts/experiment-contract.mjs "$TMP/contract.json"
# exit 0; 14 lines / 677 bytes text output:
# experiment-contract 1.0.0
# id: exp-canonical-key-order
# mode: confirmatory
# outcome: supported
# scientific_validity: not_assessed
# ok: true
# findings: 0 errors, 0 warnings, 0 info
# runs: 2/2 completed
# judgment_required: whether this local single-input check generalizes beyond the recorded objects
# unknown: other JSON edge cases (for example unicode normalization); timing/cost beyond local zero-cost run
# computed:
#   criteria_digest: sha256:6bfa7ed466f27af103bac094a8fff2ead3066edcdfc4567ec5dd65b8d788e265
#   oracle_digest: sha256:116dc4e0776f165ac34b8e4d39fd70029febd379fedac84eb18bbdd036c6ff5b
#   inputs_digest: sha256:2da92b68f1ad32de20527da72c437ef152319c6883029ebec1a9902f526d5094
```

The three computed digests equal the recorded `freeze` digests. The result is
`ok: true` structurally, `outcome: supported` only for this recorded local
criterion, and `scientific_validity: not_assessed`. Judgment-required item:
`whether this local single-input check generalizes beyond the recorded
objects`. Unknown items: `other JSON edge cases (for example unicode
normalization)` and `timing/cost beyond local zero-cost run`.

## Overhead versus plain Markdown

The same recorded comparison was written as a plain Markdown brief (18 lines,
1441 bytes, derived from the recorded contract data) and as the structured
contract JSON (149 lines, 4882 bytes). Measured on Node v24.22.3:

| Measure | Plain Markdown brief | Structured contract v1 | Difference |
| --- | --- | --- | --- |
| Lines | 18 | 149 | +131 lines (about 8.3×) |
| Bytes | 1441 | 4882 | +3441 bytes (about 3.4×) |
| Machine-checkable structural findings | none by contract | verifier reports findings/digests | added checks, added verbosity |
| Verifier output | — | 14 lines / 677 bytes text; 32 lines / 935 bytes JSON | extra tool output |
| Internal validation time | — | 1000 iterations: 9.3 ms total (about 0.0093 ms/call) | negligible CPU vs authoring/reading |
| One CLI process (`/usr/bin/time -p`) | — | real 0.07 s, user 0.08 s, sys 0.01 s | process startup dominates |

Honest reading: the structured contract is substantially larger than a plain
Markdown brief for the same experiment; the Markdown brief alone is sufficient
for lightweight observation or human-only reading. The verifier adds structural
checks (digests, arm equality, freeze/amendment/post-hoc and run/outcome
consistency) but does not reduce authoring burden, and its runtime is tiny
compared with process startup. The Markdown brief was derived from the
structured contract rather than independently authored, so this is an artifact
size/time measurement, not a writing-effort trial; no human-time, token, error
rate or outcome claim is made.

## Limitations and unknowns

- **Structural only (E0).** `ok: true` means the contract obeys schema,
  digest/freeze, arm equality, run/outcome and explicit-unknown rules. It does
  not establish that the hypothesis is meaningful, the oracle is a valid
  proxy, the sample is adequate, causality holds, or the result generalizes.
  `scientific_validity` is always `not_assessed`.
- **Fixtures are structural, not executed experiments.** The 13 fixture
  contracts are synthetic recorded cases for positive/negative branches; their
  outcomes illustrate structural findings, not empirical claims. Only the
  local canonical-digest comparison above was actually executed, and its
  candidate arm uses the same module's digest helper it is checking, so oracle
  independence is limited (the oracle is the recorded equality rule, not an
  independent human review).
- **Overhead is local.** Byte/line counts are for this one comparison; timing
  is one local run on this host and is not a benchmark. Real authoring,
  review, maintenance and error-rate cost versus Markdown remain `unknown`.
- **No external claims.** No paid/model/network/live run, no eval store run
  directory and no run-dir citation were created; `check-evidence` passed with
  6 documents, 0 errors, 0 warnings. No scientific, behavioral or outcome
  superiority claim is made, and no existing runner, contract, skill, policy,
  history, runtime dependency or `peritia` CLI subcommand was changed.
- **Cleanliness.** The temporary comparison directory (`exp-eval.…`) was
  removed after recording; only the 7 declared files in the spec are changed.
