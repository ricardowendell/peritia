# Portable experiment contract and model-free integrity verifier (SPEC-0170 / #93)

Status: portable **experiment contract v1** plus its pure structural verifier
for `V2.18.0`. It composes the vocabulary of
[`docs/evals/evaluation-protocol.md`](../../evals/evaluation-protocol.md) and
the existing evidence contract/evidence primitives rather than creating a
runner, evidence store, schema framework or policy gate. The structured
contract is optional; a plain Markdown brief remains authoritative, and the
verifier is **E0 structural evidence only** — it never claims scientific
validity.

## Purpose and boundary

Exploratory experiments in arbitrary engineering projects need a portable way
to state a question, a falsifiable hypothesis, matched arms, predeclared
criteria/oracle and budget, the actual runs and artifacts, honest unknowns and
a disposition. They do not need Peritia's internal skill-eval runner.

- **Markdown brief** — the human-readable record. Keep it in an existing brief
  or findings note; do not scaffold empty documents for quick observations.
- **Structured contract v1 (optional JSON)** — the smallest machine-checkable
  projection of that brief where structural checks help.
- **Pure verifier + thin read-only entry** —
  `src/capabilities/exploration/experiment-contract.ts` and
  `scripts/experiment-contract.mjs` validate structure, digests, freeze and
  outcome consistency from caller-supplied JSON. They do not execute commands,
  write files, call a model or use the network.
- **Arbitrary project tools remain the execution owners.** A contract records
  what was run (command, identity, environment, exit), what was observed
  (values, artifacts/digests) and what is unknown; it never triggers a run.

This contract is distinct from Peritia's eval store and from the exploratory
routing in [`routing.md`](routing.md): routing chooses an optional depth
(`L0`–`L3`); this contract defines the experiment record and structural checks.
Disposition workflow belongs to the following slice (#94); this slice records
disposition only structurally.

## Portable Markdown experiment brief

Use only the sections that bound the work. For an `L0`/lightweight observation
inline fields in the conversation or one note are enough; do not create a
template file just to hold them.

```markdown
# Experiment: <question summary>

Question: <intent and specific uncertainty>
Hypothesis: <falsifiable prediction; what observation would reject it?>
Mode: confirmatory | exploratory | lightweight

Arms: baseline <id/description>; candidate <id/description>
Inputs: <ref + sha256 digest>   Controls: <matched host/runtime/settings>

Predeclared metric/criteria: <metric, operator, threshold, unit>
Oracle: <provenance + artifact sha256 digest>
Freeze: <frozen digests before measurement, or "not required" for lightweight>
Budget: <time/attempt/cost envelope>; Stop rule: <when to stop>

Runs:
- <run id> arm=<id> status=<completed|failed|aborted|missing>
  command=<exact command> identity=<execution id> environment=<host/runtime>
  exit=<code|null> observations=<metric=value|unknown>
  artifacts=<ref + sha256> cost=<amount currency | unknown>

Amendments: <pre-measurement vs post-hoc, target, reason, before/after digest>
Outcome: supported | rejected | inconclusive | invalid
Rationale: <why this class fits; invalid reason required for invalid>
Judgment-required: <items structural checks cannot decide>
Unknown: <missing/unknown items; never coerced to pass>
Limitations / uncertainty: <scope, sample, missing telemetry>
Disposition: discard | iterate | retain evidence | promote (<rationale/authority>)
```

Keep unknown values `unknown`/`null` rather than zero or a pass, preserve
negative/inconclusive/invalid runs with their reason, and record cost as
`unknown` when unavailable. Failed, aborted and missing runs remain visible;
they are not silently dropped.

## Versioned structured contract v1

`contract_version` is `"1.0.0"`. Unknown fields in known objects are rejected
strictly; the schema is deliberately small rather than a generic framework.
Canonical JSON (sorted object keys) plus SHA-256 is computed over caller data
only; digests are printed to stdout on request and are **never written** by the
verifier.

| Field | Type / values | Structural meaning |
| --- | --- | --- |
| `contract_version` | `"1.0.0"` | Versioned contract; unsupported versions fail. |
| `id` | non-empty string | Local experiment identifier. |
| `mode` | `confirmatory` \| `exploratory` \| `lightweight` | Claim class; only `confirmatory` enforces freezing/post-hoc boundaries. |
| `question` | non-empty string | What the experiment asks. |
| `hypothesis` | `{statement, falsifiable}` | Falsifiable prediction; `falsifiable: false` is an error outside lightweight mode and a warning there. |
| `arms` | array of `{id, role, description?, inputs[], controls[]}` | `baseline` + `candidate` required for controlled modes; `lightweight` allows one `observation` arm. Arm `inputs`/`controls` must match the baseline unless `declared_differences` records the difference. |
| `inputs` | array of `{ref, digest}` (`sha256:…`) | Frozen input/fixture identities; non-empty for controlled modes. |
| `controls` | string[] | Matched controls; non-empty for controlled modes. |
| `criteria` | `{metric, operator, threshold, unit?, predeclared}` | Predeclared metric/threshold; `predeclared: false` is `post-hoc-threshold` in confirmatory mode. |
| `oracle` | `{provenance, digest, predeclared}` or `null` (lightweight only) | Independent oracle provenance and artifact SHA-256 digest; `predeclared: false` is `post-hoc-oracle` in confirmatory mode. |
| `freeze` | `{status, criteria_digest?, oracle_digest?, inputs_digest?}` | `frozen` before measurement with SHA-256 digests; `not_required` is allowed only outside confirmatory mode. |
| `budget` | `{limit, stop_rule}` | Time/attempt/cost envelope and explicit stop rule. |
| `runs` | array of run records (below) | Actual run identity/environment/command/exit/observations/artifacts/cost; at least one entry. |
| `amendments` | array of `{id, kind, target, reason, before_digest, after_digest}` | `pre-measurement` or `post-hoc` changes with provenance. Use `[]` when none. |
| `outcome` | `{classification, rationale, judgment_required[], unknown[], invalid_reason?}` | Outcome class, rationale, explicit judgment/unknown items; `invalid` requires `invalid_reason`. |
| `limitations` | string[] | Scope and evidence limits. |
| `uncertainty` | `{status: reported\|unknown, detail}` | Stated uncertainty or explicit `unknown`. |
| `disposition` | `{decision, rationale, authority}` | `discard`/`iterate`/`retain evidence`/`promote`; `promote` requires explicit non-empty `authority`. |
| `declared_differences` | optional array of `{field, arms[], reason}` | Explicitly declares an arm input/control difference; otherwise unequal inputs/controls fail. |

Run record:

| Field | Type / values | Structural meaning |
| --- | --- | --- |
| `id` | non-empty unique string | Run identity within the contract. |
| `arm` | declared arm id | Links the run to an arm. |
| `status` | `completed` \| `failed` \| `aborted` \| `missing` | Missing/failed/aborted runs stay recorded and cannot support a claimed pass/reject. |
| `command` | non-empty string | Exact command the execution owner ran (recorded, never executed by the verifier). |
| `identity` | non-empty string | Execution identity; a regrade or changed oracle does not inherit it. |
| `environment` | non-empty string | Host/runtime/tool version context. |
| `exit_code` | integer or `null` | `completed` requires `0`; `failed` cannot be `0`; `null` records missing/aborted exits honestly. |
| `observations` | array of `{metric, value}` | `value` is number/string/boolean/`null` (unknown); `null` for the criterion metric cannot support a claimed outcome. |
| `artifacts` | array of `{ref, digest}` | Recorded artifact paths and SHA-256 digests. |
| `cost` | `{amount, currency}` | Both recorded (amount ≥ 0) or both `null` for unknown; never coerced to zero. |

Digest semantics: `freeze.criteria_digest = sha256(canonical(criteria))`,
`freeze.inputs_digest = sha256(canonical(inputs))`, and
`freeze.oracle_digest = sha256(canonical(oracle))` (binding the oracle
descriptor including its provenance and artifact digest). `oracle.digest` is
the SHA-256 digest of the oracle artifact/rule. Callers compute these over
their own recorded data; the verifier recomputes them in memory and reports
mismatches as findings. The CLI prints computed digests but never writes a
freeze file.

## Freeze, amendments, post-hoc and confirmatory boundaries

- **Freeze before measurement** when the result is used as controlled or
  confirmatory evidence (`mode: confirmatory`, `L2`/`L3`, performance or
  feasibility claim, comparison between arms): record `criteria.predeclared:
  true`, `oracle.predeclared: true`, frozen input identities and
  `freeze.status: frozen` with the three digests **before** running. A digest
  mismatch is `stale-freeze`, `oracle-changed` or `inputs-changed`.
- **Amendments** distinguish `pre-measurement` revisions from `post-hoc`
  changes. Record id, target, reason and before/after digests. A confirmatory
  contract rejects post-hoc changes to criteria (`post-hoc-threshold`), oracle
  (`post-hoc-oracle`) or other targets (`post-hoc-amendment`). Changing the
  oracle without amending its freeze digest is `oracle-changed`; a changed
  criterion is `stale-freeze`.
- **Post-hoc findings cannot become confirmatory evidence.** An exploratory or
  lightweight contract may record a post-hoc change (`post-hoc-recorded`,
  `criteria.predeclared: false`), but it is non-confirmatory; a supported or
  rejected classification in a non-confirmatory mode is flagged
  `non-confirmatory-claim` and must not be promoted as confirmatory proof.
- **Lightweight observation is allowed without mandatory freezing.** Set
  `mode: lightweight`, `freeze.status: "not_required"`, `oracle: null`, one
  `observation` arm and the lowest useful criteria/observations. This stays an
  observation record, not confirmatory evidence, and never waives project
  safety/authorization controls.

## Outcome classes and judgment boundaries

| Class | Meaning | Structural expectations |
| --- | --- | --- |
| `supported` | Recorded observations meet the predeclared hypothesis/criteria. | In confirmatory mode: frozen/predeclared criteria and oracle, matched arms, completed runs with observations/artifacts, no incomplete/post-hoc runs, no unknown criterion values. Non-confirmatory claims warn. |
| `rejected` | Recorded observations contradict the hypothesis/criteria. | Same integrity requirements as `supported`; rejected findings stay recorded rather than hidden. |
| `inconclusive` | Evidence is insufficient, mixed or stopped before decisiveness. | May record unknown values, warnings for incomplete runs, explicit `unknown`/`judgment_required` items; never coerced to pass. |
| `invalid` | Protocol could not produce a usable comparison (for example an aborted/failed/missing run or broken setup). | Requires non-empty `invalid_reason`; incomplete runs remain visible (info for invalid), and the contract itself can still be structurally valid. |

**Structural integrity vs scientific validity.** The verifier decides only
structural facts: version/types/required fields, arm equality or declared
differences, digest/freeze consistency, predeclared vs post-hoc changes,
run/exit/artifact/observation presence, outcome/run consistency and explicit
unknowns. It always reports `scientific_validity: "not_assessed"`. It cannot
decide whether the hypothesis is meaningful, the metric/oracle is a good proxy,
the sample size is adequate, the result generalized, causality holds or the
cost/complexity is worth it; those items stay `judgment_required`/`unknown` for
a human or later evidence layer. Under the evaluation protocol this is **E0**
deterministic contract evidence; it is not E1 replay, E2 semantic measurement,
E3 behavioral comparison or E4 outcome evidence.

## Structural findings and read-only entry

The pure module returns deterministic, sorted findings with stable codes and
severity (`error` blocks, `warning`/`info` are visible but non-blocking). Main
codes include `malformed-contract`, `unknown-field`, `duplicate-id`,
`unknown-arm`, `missing-baseline`, `missing-candidate`,
`hypothesis-not-falsifiable`, `missing-freeze`, `stale-freeze`,
`oracle-changed`, `inputs-changed`, `unequal-inputs`, `unequal-controls`,
`post-hoc-threshold`, `post-hoc-oracle`, `post-hoc-amendment`,
`missing-run`, `aborted-run`, `failed-run`, `fabricated-evidence`,
`unknown-not-pass`, `exit-inconsistent`, `missing-invalid-reason` and
`missing-authority`. It never converts an unknown, missing or aborted item into
a pass and never mutates its input.

`scripts/experiment-contract.mjs <contract.json> [--json]` (also
`--contract <path>`, optional repeatable `--run <run.json>` to append recorded
run JSON in memory, and `--help`) is a thin read-only adapter:

- exits `0` valid/no blocking findings, `1` structural findings, `2`
  usage/read/parse errors;
- deterministic text or JSON output; computed digests print to stdout only;
- no file writes, no command execution/shell, no model/network access and no
  `peritia` CLI subcommand.

Peritia's eval store remains the eval lab's store; this contract is a portable
record validated in place, not a duplicate evidence store or runner. Existing
evidence concepts — execution/grading identity, predeclared criteria/oracle,
unknown telemetry, negative/inconclusive retention and human-gated promotion —
are reused by vocabulary and contract boundary, not reimplemented as a new
evaluation mechanism.
