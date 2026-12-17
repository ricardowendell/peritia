# Bounded architecture and documentation assurance protocol

Status: frozen 2026-12-17 before probe execution for `SPEC-0167` (#42, coordinates
#102 journey evidence and #52 gate lifecycle). Model-free and read-only: no new
engine, scanner, schema, runtime dependency, network call or paid draw. The
protocol records evidence; it does not promote a rule, gate or policy.

## Accepted invariant: `kernel-inward-only`

| Field | Frozen binding |
| --- | --- |
| Provenance | accepted [`docs/decisions/ADR-0008-narrow-pure-kernel.md`](../../decisions/ADR-0008-narrow-pure-kernel.md) (human authority, 2026-12-17; kernel invariants lines 32–38, dependency direction 39–43, boundary gate 61–67) and normative [`docs/architecture.md`](../../architecture.md) (rule 2 lines 69–92, rule 5 lines 122–139, fitness-invariant row line 187) |
| Scope | production modules rooted at `src`, `scripts`, `bin` and `skills/*/scripts`, including every `src/kernel/**` module; tests (`.test.*`), `fixtures`, `templates`, `evals`, `docs`, `backlog`, `runs`, `.lane`, `.pdlc` and `node_modules` are excluded by the tool config |
| Existing tool binding | `.dependency-cruiser.mjs:33–42` rule `kernel-inward-only` (`severity: error`) plus `kernel-purity`; `npm run boundaries` = `depcruise --config .dependency-cruiser.mjs src scripts bin skills/*/scripts` (`package.json:23`), pinned `dependency-cruiser@18.9.1` and `@swc/core@1.16.31` (`package.json:25–30`) |
| Failure mode | a new outward import from `src/kernel/**` (for example to `scripts/`, `src/capabilities/`, `src/adapters/`, `src/cli/`, `bin/`, `skills/` or the eval lab) exits non-zero and prints `error kernel-inward-only: <from> → <to>` with the exact edge and rule; the tool config is never edited for the probe |

The invariant is exercised directly through the existing dependency-cruiser
rule, not through a proxy metric.

## Cases

| Case | Temporary probe | Expected observation |
| --- | --- | --- |
| **healthy** | none; pinned base tree | `npm run boundaries` exits 0 with zero violations and module/dependency counts recorded |
| **violating** | `src/kernel/contracts/__tmp_probe_outward.ts` imports `../../../scripts/lib/evidence-contract.mjs` | exit non-zero; exact `kernel-inward-only` rule and forbidden edge; after deleting the probe, the same command exits 0 |
| **irrelevant** | a temporary excluded doc under `docs/` and a temporary unrelated allowed module under `scripts/lib/` with no forbidden import | zero violations and no finding; deleting both restores the baseline |
| **stale claim** | temporary stable doc claims the boundary script scans only `src`, `scripts` and `bin` | drift finding classified as stale claim/defect with doc `file:line` and `package.json:23` on both sides, plus a scoped edit proposal |
| **intentional evolution** | temporary doc claims the neutral parser is owned by the eval lab `speccheck.mjs` | classified as intentional evolution (ADR-0008 migration moved the parser to `src/kernel/contracts/markdown.ts`; the eval path is a re-export wrapper), not a defect |
| **false-positive future intent** | temporary `status: ready` spec describes an unimplemented generic scanner | filtered out as future intent before classification; no DriftReport finding |
| **healthy docs claim** | temporary stable doc states zero runtime dependencies | verified true against `package.json`; no finding |

## Procedure and commands

1. Record the baseline without editing tracked files:
   `git rev-parse --short HEAD` and `git status --porcelain`.
2. Run the healthy gate three warm times with wall-clock timing:
   `for i in 1 2 3; do /usr/bin/time -p npm run --silent boundaries; echo "EXIT:$?"; done`.
3. Create the temporary violating probe, run the same timed gate, capture the
   exact edge/rule and exit; delete the probe, verify it is absent and re-run the
   gate as the smallest corrective recheck.
4. Create the temporary irrelevant doc, rerun the timed gate; add the unrelated
   allowed module, rerun the timed gate; delete both and rerun the gate.
5. Create the temporary docs-drift claims, verify each against code/tests/config
   with read-only commands, classify them through the `audit-docs` drift mode,
   time the verification shell command, then delete all temporary claims and
   prove `git status --porcelain` is clean.
6. Run the repository gates from the spec (`validate-skills`, `check-evidence`,
   `node --test scripts/lib/*.test.mjs`, `spec-check --base HEAD~1`) and record
   exact commands and outputs.

No tracked source, config, CI, hook or policy file is edited by any probe.
Timing is a single-host wall-clock observation with `/usr/bin/time -p` on a warm
install; it is reported per run, not as a benchmark distribution.

## Unknown, missing, stale and error rules

- A missing tool, missing or unreadable config, missing baseline, stale baseline
  (recorded revision differs from `git rev-parse --short HEAD`), parse error,
  timeout or erroring command is **`unknown`/`unmeasured`**, never clean and
  never zero. Re-run the declared command on the current tree to recheck.
- A non-zero exit is read before classifying: an error message is `unknown`, a
  named violation is a `rule` finding with the exact edge and rule.
- The docs procedure cites both doc and code `file:line`; a claim that cannot be
  verified is marked not verified, not guessed. Future status/intent is filtered
  before classification so it cannot become a false positive.
- No overall score, no automatic policy promotion, no gate lifecycle change;
  any promotion remains a separate human gate (#52 owns gate evolution).

## Metrics and review-only baseline comparison

Metrics are reported per dimension, never collapsed into one score:

| Metric | How it is recorded | Review-only baseline |
| --- | --- | --- |
| Detection timing/latency | `/usr/bin/time -p` `real` for healthy, violating, corrective recheck, irrelevant and docs verification runs | evidence is available only at review/after the edit; detection latency is recorded as `unknown` unless a live reviewer session is measured |
| False positives | count and identity of findings on healthy, irrelevant and future-intent cases, with sample size | `unknown` in this model-free slice; no rate claim |
| Evidence completeness | exact command, exit, rule/edge, module/dependency counts, and doc/code `file:line` | review-only evidence depends on the reviewer's citations/runs; completeness is not measured here |
| Rework | violating probe corrected by delete + corrective recheck before commit | review-only rework (edit → review → corrective edit) is `unknown`; not fabricated |
| Cost | local wall-clock/CPU of the declared command; zero network, model or paid draw; no added dependency | reviewer/model cost is `unknown`; no paid draw is run |

The review-only baseline is the same repository without the pre-edit/affected-diff
probe: architecture findings and doc drift are left to review/verify, where the
reviewer may run the same gate or cite code. This protocol uses no live model
reviewer, so its latency, false-positive and rework values remain `unknown` and
are not inferred.
