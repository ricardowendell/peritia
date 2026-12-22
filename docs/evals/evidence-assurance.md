# Deterministic assurance projection and bounded CI publishing exemplar — model-free verification

Model-free evidence for `SPEC-0224` (`V2.32.0`, issue `#119` EV3 follow-up
slice, `TASK-250`). This slice adds a pure effect-free strict-TS projection
module (`src/capabilities/evidence/assurance-projection.ts`), a read-only
composition (`scripts/lib/evidence-assurance.mjs`) and thin runtime script
(`scripts/evidence-assurance.mjs`) over the existing `#118` `pending`/`context`
query results, model-free dogfood/negative tests
(`scripts/lib/evidence-assurance.test.mjs`), the documented bounded GitHub
Actions publishing exemplar
(`docs/guides/examples/evidence-publishing.yml`), and the docs/contract/
threat-model/analysis/release-archive closure. No new `peritia` CLI verb,
option, alias, contract version, runtime dependency, storage/daemon/DB/CAS/
index/cache, schema duplicate, trust uplift, eligibility/approval/merge
authority, actual workflow change, model call, secret or global state was
introduced. Host observed: macOS arm64 (`Darwin 27.2.0`), Apple M4 Max 14
logical CPUs, `36864` MiB memory, Node `v24.22.3`, Git `2.56.1`, TypeScript
`7.0.2`; Linux/Windows and live GitHub Actions were not measured.

## Measurement context and limits (#116-style)

- **Environment:** one local macOS arm64 host as above, repository-local temp
  workspaces under the OS temp directory with isolated `HOME`/`XDG`/`TMPDIR`
  for spawned children; commands run from the worktree root with
  `LC_ALL=C`, `LANG=C`, `TZ=UTC` where the harness sets them.
- **Repetitions:** the latency sample below is 7 in-process
  `runEvidenceAssuranceCli` calls over one seeded temp project, reported as
  individual runs plus a descriptive median. It is a single-host, single-run
  descriptive observation, not a statistical performance claim. Test durations
  are single observed runs of `node:test`.
- **No paid/model draw:** every command is model-free/offline. No provider or
  model call, run directory under `~/.local/share/opencode/evals/runs/`,
  network fetch, signing/attestation or retention enforcement was exercised.
- **Scope of claims:** the projection is assessment-only data; no exit is
  approval, eligibility or an enforced gate allow. The CI exemplar is a
  documented example under `docs/guides/examples/`, not a live `.github/workflows`
  file; no live CI run, fork setting, pinned-action execution, GitHub artifact
  retention or provider authentication was observed.

## Exact commands and results

Run from the worktree root (all model-free):

```sh
node --test scripts/lib/evidence-assurance.test.mjs
# tests 12, pass 12, fail 0, duration_ms 14794.984375 (observed run)

node --test scripts/lib/release-archive.test.mjs
# tests 16, pass 16, fail 0, duration_ms 17203.976792 (observed run)

node --test scripts/lib/evidence-contract-typed.test.mjs scripts/lib/assurance-domain-typed.test.mjs scripts/lib/typescript-migration-rules.test.mjs
# tests 27, pass 27, fail 0, duration_ms 2389.292 (observed run)

npx tsc --noEmit
# TypeScript: No errors found (exit 0)

npm run --silent lint:code
# ok code lint — 85 findings across 53 files match 85 explicit baseline entries; 0 new, 0 stale

npm run --silent boundaries
# ✔ no dependency violations found (182 modules, 587 dependencies cruised)

npm run --silent security:deps
# ok dependency baseline — package agent-skills@1.1.0-preview.1; lockfileVersion 3; 1 runtime package; 296 dev-only; 297 non-root entries; 1 install-script entry (@swc/core); 0 errors

node scripts/check-docs-assurance.mjs
# ok docs assurance — 7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings

node scripts/check-catalog.mjs
# ok check catalog — 20 checks, 4 profiles, 8 intentional differences; 0 errors, 0 warnings

node scripts/check-evidence.mjs
# 6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store /Users/wendell/.local/share/opencode/evals/runs

node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

npm run --silent selftest
# exit 0 (observed: 799 lib tests pass/0 fail, 90 bootstrap tests pass,
# 7 rust-luminary tests pass, 4 staleness tests pass, 11 typed tests pass,
# sensor parity 2/2 fixtures clean/mixed)

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0224-deterministic-assurance-projection-and-ci-publishing-exemplar.md --base HEAD~1
# ok ... — contract holds (run on the committed change; see final update below)
```

## Projection sizes, truncation and latency

Measured with one seeded isolated temp project (healthy review fixture
published to `.peritia/evidence`, explicit current JSON with current subject,
policy, spec, trusted producers, required checks and a manual binding):

- Default projection (`--project <dir> --current <file>`): JSON `7744` bytes,
  Markdown `4305` bytes, exit `0` (both within default `--max-bytes 8192`).
- `--max-bytes 2048` JSON: `3418` bytes, `budget.truncated: true`,
  `omitted_count: 12`, `budget.cap_exceeded: true` (envelope + required
  unknowns exceed the tiny cap; required unknowns preserved); Markdown
  `2179` bytes, exit `0`.
- Oversized synthetic input (80 obligations + 20 notes + required unknowns):
  full projection exceeds `15000` bytes; caps `15000`, `8000` and `4500`
  truncated deterministically for both JSON and Markdown with required
  unknowns preserved; cap `1` produced envelope-only output with
  `cap_exceeded_by_required_unknowns: true` (and
  `cap_exceeded_by_envelope: true` when no required unknowns exist).
- Underlying context source cap: the composition requests the existing context
  query with `MAX_CONTEXT_CAP` (`16777216`) so a 90-obligation/90-note source
  was not pre-truncated; the projection also reports
  `budget.source_cap_bytes: 16777216`.
- Inference-free latency (in-process, 7 runs, ms): `2.75, 2.60, 2.28, 2.28,
  2.31, 2.30, 2.27`; descriptive median `2.30` ms. (Not a benchmark; excludes
  process startup and is not a cross-host claim.)

## Positive, negative and injected-failure observations

The model-free test suite covers isolated temp workspaces and observed:

- **Positive deterministic path:** repeat byte-identical JSON and Markdown,
  schema `peritia/evidence-assurance-projection/1` / contract `1.0.0`,
  `query_only: true`, assessment-only authorization, explicit
  assessment-vs-enforced/merge-authority boundary, `enforce_eligible: false`,
  current facts/filters/store, merged deduplicated/sorted findings and
  diagnostics, exact mapping of all visible obligations/required predicates
  (including receipt references and assessment flags), verified records,
  exceptions, counts, required unknowns, next steps, rationale, exclusions,
  untrusted-data notice and budget metadata; empty findings exit `0`.
- **All explicit states/no aggregate hiding:** obligations and required
  predicates for `pass`, `failed`, `missing`, `stale`, `unknown`, `ineligible`,
  `error`, `not_applicable`, `invalid`, `conflict`, `unresolved` and
  `requires_approval` were all exposed explicitly; no aggregate score/pass
  rate/green/approved/decision/allow keys or values were present.
- **Findings/exit semantics:** present empty store produced
  `missing_obligations` exit `1` while still emitting explicit unknowns;
  missing store produced `store_missing` exit `1` without creating `.peritia`;
  synthetic duplicate findings/diagnostics merged once in deterministic order;
  no-findings healthy case exit `0`.
- **Truncation/unknowns:** caps `15000`/`8000`/`4500` kept both renderings
  within cap with `truncated`/omitted refs; cap `1` produced envelope-only
  output with preserved `required_unknowns` and `cap_exceeded` flags for both
  renderings; required unknowns were present in JSON and Markdown in every
  case.
- **Sanitization:** malicious Markdown headings/links/HTML, `sk-...` secret
  canary and `/Users/...`, `/etc/passwd` and `C:\Users\...` absolute paths were
  absent from both renderings; Markdown quoted untrusted text as `[data]` and
  redacted secret/path patterns; `javascript:` URI was redacted; no raw logs,
  transcripts or source contents were included.
- **Usage/validation/read-only:** help exit `0`; unknown/duplicate options,
  missing values, positional arguments, invalid limits (`0`, `-1`, `abc`,
  `1.5`, over max cap), malformed/unknown-field current JSON, unreadable
  current and invalid `--run` all exited `2` with stderr and empty stdout (no
  partial projection). Before/after snapshots of project, `.peritia` state and
  isolated HOME showed no writes for successful, finding, missing-store and
  empty-store calls.
- **Actual public CLI exits:** `bin/peritia.mjs review gate --input
  contracts/review/fixtures/healthy-diff.json --json` exited `0` with
  decision `allow`; red fixture exited `0` with decision `deny`; isolated
  `evidence pending` exited `0` on the healthy current facts and `1` for a
  missing run; `evidence export` exited `0`; separate-workspace
  `evidence inspect-bundle --current` exited `0` (`outcome: valid`,
  `integrity: valid`, `enforce_eligible: false`); tampered bundle exited `1`
  (`digest_mismatch`, repeated inspect unchanged); unsupported manifest
  version exited `1` (`unsupported_schema_version`); stale explicit current
  facts exited `1` with `integrity: valid`, `applicability: stale`.
- **Injected failure separation (equivalent isolated pipeline):** using the
  actual public `review gate --enforce` exit, projection script, `evidence
  export` and `evidence inspect-bundle` exits plus persisted per-step outcome
  files: all-pass exited `0` with no diagnostics; required-check/gate failure
  alone exited `1` with only `required-check/gate failure`; projection,
  export, inspection and upload failures each exited `1` with only
  `projection/export/inspection/upload failure`; check+upload failure exited
  `1` with both distinct diagnostics; check failure with successful upload
  still exited `1` with the check diagnostic (upload success never converts a
  failed check into success; upload failure never masks or replaces check
  failure).
- **CI exemplar static dogfood:** `docs/guides/examples/evidence-publishing.yml`
  (`15097` bytes, `281` lines, 3 full-SHA pinned `uses`, 5 `if: always()`
  steps) has top-level `permissions: contents: read`, checkout
  `fetch-depth: 0`/`persist-credentials: false`, Node 24 setup, a documented
  pinned-lockfile setup step (`npm ci --ignore-scripts --no-audit --no-fund`)
  before required checks, no `pull_request_target`, no `secrets.` references, no
  write permissions, no automatic PR comments, no `continue-on-error`, no
  model/network calls beyond pinned actions/authorized checks, concrete step
  ids/outcomes (`setup_dependencies`, `required_checks`, `evidence_publish`,
  `publish_summary`, `upload_artifacts`, `upload_outcome_record`,
  `publish_status`), persisted outcome files, `bundle: not-produced` handling,
  explicit `retention-days` and explicit sanitized summary/projection plus
  leak-guarded bundle paths; docs record best-effort redaction (not DLP),
  finite retention, job summary not a durable audit store, sanitized projection
  versus exact-byte bundle and no merge authority. `required_checks` uses a
  documented repository required-check command, validates caller files
  (`SPEC_PATH`, `CHECKS_FILE`, `FINDINGS_FILE`, `VERDICT_FILE`, revisions),
  creates a fresh job-observed packet via `peritia review packet` and passes
  `--packet` plus all enforced-gate arguments; `evidence_publish` resolves
  `CURRENT_FILE` to an absolute path before `cd`, captures projection
  invocations with guarded `if node ...; then rc=0; else rc=$?; fi` forms so
  Actions bash `-e` cannot abort before output/outcome handling, treats only
  projection exit `2` as failure (exit `1` retains emitted findings/projection
  output), and preserves the explicit bundle state in the uploaded summary;
  `publish_summary` uses the same guarded invocation and preserves bundle
  state; the equivalent pipeline test observes projection exit `1` retained
  without turning the publish outcome into failure.

## Observed vs unobserved and residual trust boundary

- **Observed:** pure/static module and composition read-only behavior,
  deterministic output/truncation/sanitization, exit semantics, actual local
  public CLI gate/evidence exits on isolated temp fixtures, separate-workspace
  bundle export/inspect round-trip with tamper/unsupported/stale failures, the
  static CI exemplar properties and the equivalent isolated pipeline failure
  separation on this macOS host/Node version.
- **Unobserved/unverified:** no live GitHub Actions run, runner behavior, fork
  permission/secrets policy enforcement, GitHub artifact retention enforcement
  or upload success/failure behavior was observed; Linux/Windows behavior,
  provider authentication, external consumer integration (`TASK-251`), Radar
  V35 fixtures, signing/PKI/attestation/DLP, and any paid/model draw remain
  unverified.
- **Residual trust boundary:** a copied/exported bundle is a leak-guarded
  exact-byte copy, not re-sanitized; untrusted content inside it remains
  untrusted data. Only projection/summary JSON/Markdown is sanitized/escaped/
  redacted, and that redaction is best-effort pattern redaction, not DLP or
  exhaustive secret/PII detection. Worker-observed checks and artifact
  Markdown are never authority; required checks and the enforced gate must be
  independently observed with actual exits. GitHub retention is finite and the
  job summary is not a durable audit store; a fresh job-local store is
  ephemeral unless uploaded; same-user trust limits remain; no merge authority
  is granted. `#119` EV3 remains open for external consumer and Radar V35
  review-ready fixture coverage (`TASK-251`).

## Final verification update

Review remediation (fix commits): `required_checks` now validates caller files,
runs a real repository required-check command after a pinned-lockfile setup
install, and passes a fresh job-observed `--packet` to `review gate --enforce`;
`evidence_publish` and `publish_summary` capture projection exits with guarded
`if node ...; then rc=0; else rc=$?; fi` forms (Actions bash `-e` cannot abort
before output/outcome handling), treat only projection exit `2` as failure and
resolve `CURRENT_FILE` absolutely before `cd`; the uploaded summary preserves
the explicit bundle state; projection Markdown uses the mapped receipt
reference (compact observation also carries its receipt fields); the equivalent
pipeline test covers retained projection exit `1`. Final repository gates
recorded in the implementing fix commit's
verification run: `node --test scripts/lib/evidence-assurance.test.mjs` passed
12/12, `node --test scripts/lib/release-archive.test.mjs` passed 16/16, typed
freezes passed 27/27, `npx tsc --noEmit`, `lint:code`, `boundaries`,
`security:deps`, `check-docs-assurance`, `check-catalog`, `check-evidence`,
`validate-skills --root skills` and `npm run --silent selftest` all passed;
`spec-check --base HEAD~1` held on the committed declared-file diff.
