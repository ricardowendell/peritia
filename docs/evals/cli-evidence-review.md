# Evidence and review CLI (SPEC-0149 / CLI1, #86)

Model-free evidence for the V2.10.0 stretch slice. Extends the local
dependency-free `bin/peritia.mjs` static dispatch with four evidence/review
commands over the already-verified legacy contracts; no new schema, review
engine, policy, trust grant, legacy flag/output change, dependency, paid draw
or tag.

## Pinned inputs

| Field | Value |
| --- | --- |
| Wrapper | `bin/peritia.mjs` (CLI0 + CLI1 static dispatch/help; imports remain `node:child_process`, `node:fs`, `node:path`, `node:url`) |
| Wrapped legacy scripts | `scripts/review-packet.mjs`, `scripts/check-review-gate.mjs`, `scripts/check-eval-run.mjs`, `scripts/check-evidence.mjs` (all unchanged) |
| Contracts | existing ReviewPacket/ReviewFindings/ReviewVerdict/GateDecision JSON and gate CLI files; eval-run directories; evidence docs + store; no new stdin/JSON protocol |
| Tests | `scripts/lib/cli.test.mjs` (14 tests: 9 CLI0 + 5 CLI1) |
| Docs | `docs/cli.md` updated to CLI1 (commands, trust boundaries, assessment-vs-gate, consumer example, post-CLI0 helper note) |
| Fixtures dogfooded | all 13 `contracts/review/fixtures/*.json` plus a local packet/findings/verdict payload extracted from `healthy-diff.json` |
| Node | v24.22.3 |

## Commands and results

```sh
node --test scripts/lib/cli.test.mjs
# 14 tests, 14 pass, 0 fail

node --test scripts/lib/*.test.mjs
# 314 tests, 314 pass, 0 fail

node --test scripts/lib/evals/*.test.mjs
# 575 tests, 575 pass, 0 fail

node --test scripts/lib/controlled-language.test.mjs scripts/lib/controlled-language-screen.test.mjs
# 46 tests, 46 pass, 0 fail

node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

node scripts/eval.mjs check --root skills
# Parsed 135 case(s): 133 runnable, 2 manual; 133 fixture(s) staged. No findings.

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0149-cli-evidence-review.md
# ok — contract holds (depends_on asymmetry warning only)

node scripts/check-sensor-parity.mjs
# 2/2 fixtures in parity
```

## Commands and boundaries

| Command | Legacy script | Boundary |
| --- | --- | --- |
| `peritia review packet [options]` | `review-packet.mjs` | evidence collection only (not a gate or merge approval); reads git/spec/receipts and runs caller-supplied check descriptors exactly as legacy; wrapper adds no trust |
| `peritia review gate [options]` | `check-review-gate.mjs` | **explicit fail-closed gate**; pure ReviewGateDecision allow/deny/incomplete/requires_approval; trust only from caller `--trusted-producer`/`--authorized-exception`; exit 0 for any valid decision, 2 for usage/read/JSON errors |
| `peritia evidence run <run-dir>...` | `check-eval-run.mjs` | **read-only assessment** of eval run dirs; not a gate/permission; exits 0/1/2 preserved |
| `peritia evidence audit [options]` | `check-evidence.mjs` | **read-only assessment** of evidence citations/docs/store; not a gate/permission; exits 0/1/2 preserved |

Forwarding is argv arrays to `process.execPath` with no shell, no flag
rewriting, no JSON wrapper, inherited stdio, preserved exits/signals. Wrapper
help/version are model-free; unsupported nouns/verbs exit 2 on stderr without a
child; unknown options are forwarded to the legacy validator and preserve its
exit 2/stderr.

## Real fixture parity and local payload dogfooding

`peritia review gate --input contracts/review/fixtures/<fixture>.json --json`
matches the legacy script byte-for-byte (stdout/stderr/exit) for every fixture:
healthy-diff `allow`; optional-check-failing `allow`; valid-reused-receipt
`allow`; authorized-exception `requires_approval`; missing-ac-coverage
`incomplete`; red-required-model-approve `deny`; forged-untrusted-receipt
`deny`; stale-output `deny`; changed-required-subject `deny`; scope-violation
`deny`; semantic-reject-green `deny`; unauthorized-exception `deny`;
blocking-finding-approve `deny`. Malformed JSON, missing files and unknown
options preserve legacy exit 2/stderr; paths with spaces and invocation from
outside the repository match legacy. A local payload extracted from
`healthy-diff.json` (`--packet/--findings/--verdict` files plus
`--trusted-producer gate-runner@1.0.0`) returned `allow`, matching legacy.

`review gate` and `evidence audit` consumer examples:

```sh
node bin/peritia.mjs review gate --input contracts/review/fixtures/healthy-diff.json --json
# decision: allow (unchanged legacy ReviewGateDecision JSON)
node bin/peritia.mjs review gate --input contracts/review/fixtures/red-required-model-approve.json --json
# decision: deny
node bin/peritia.mjs evidence audit --json
# unchanged legacy read-only assessment JSON
```

`review packet` parity is tested on an isolated temporary git repository with
fixed `--created-at`/`--id`: wrapper and legacy output are identical and the
repository status is unchanged. `evidence run` parity covers a readable clean
run (exit 0), an aborted/finding run (exit 1) and an unreadable path (exit 2);
`evidence audit` parity uses a temporary empty store (read-only). Existing
CLI0 parity tests remain green; target fixture/spec/run trees remain unchanged.

## Trust boundaries and limitations

- The wrapper grants no trust, approval or merge authority, never modifies
  legacy scripts/fixtures/contracts/evals/skills/policy and adds no new
  schema, stdin protocol, JSON wrapper or flag rewriting. `review packet`
  inherits the legacy collector's execution of caller-supplied check
  descriptors; callers must treat those descriptors as trusted input exactly as
  when calling the legacy script directly.
- `review gate` returns a pure policy result; `evidence run`/`evidence audit`
  are read-only assessments, not gate decisions or permission. `review packet`
  is collection only. No paid/model draw or network call was made; no
  behavioral/efficiency claim is made.
- `docs/cli.md` notes the five post-CLI0 public helpers (V2.8/V2.9) that CLI1
  does not wrap; CLI2–CLI4 remain later slices. No tag is cut.
