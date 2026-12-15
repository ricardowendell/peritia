# Implementation languages — bounded readiness-evaluator spike (SPEC-0125 / #56)

Offline comparison of the JS baseline, a strict TypeScript candidate and a
bounded pure Rust candidate on the same frozen JSON fixtures. No production
helper, skill, runtime, dependency or lockfile was changed; nothing was
installed and no network/model call was made.

## What was compared

- **Fixtures:** 13 frozen fixtures under `docs/analysis/language-readiness/`
  using the SPEC-0121 evidence/readiness vocabulary (not a new protocol):
  valid-ready, ordering-invariance, requires-approval, deny-failed-predicate,
  unknown/missing/not-applicable required predicates, malformed missing
  producer, stale subject, invalid digest, duplicate predicate,
  unsupported version and untrusted producer. Every fixture has input and
  expected-output digests in `manifest.json`.
- **JS baseline:** `docs/analysis/language-readiness/baseline.mjs`, importing
  `scripts/lib/evidence-contract.mjs` read-only (no fork of the production
  contract).
- **TypeScript candidate:** `docs/analysis/language-readiness/candidate.ts`, a
  standalone strict-typed implementation run through Node's native TypeScript
  type stripping. `tsc` is not installed in this environment, so static
  type-checking is **unknown**; only runtime conformance was measured.
- **Rust candidate:** `docs/analysis/language-readiness/rust-assessor/`, a
  stdlib-only pure evaluator with a minimal JSON parser for the fixture shape,
  no crate dependencies, committed `Cargo.lock`, built offline into a temporary
  target directory (`--offline --locked`).
- **Runner:** `docs/analysis/language-readiness/run-conformance.mjs` runs each
  candidate against all fixtures, verifies input/expected digests, compares
  parsed output to expected, and measures startup/evaluation on `valid-ready`
  over 5 runs.

Versions observed: Node `v24.22.3`, cargo `1.100.0 (3acc79c0c 2026-11-05)`;
`tsc` unavailable (`unknown`).

## Commands and observed results

```sh
node docs/analysis/language-readiness/run-conformance.mjs --json
```

The captured `--json` run below (timing varies slightly between host runs;
conformance/digests are identical):

| Candidate | Available | Conformance | Median startup/eval | p95 | Runs |
| --- | --- | --- | ---: | ---: | ---: |
| JS baseline | yes | 13/13 | 25.297 ms | 27.047 ms | 5 |
| TypeScript | yes (runtime) | 13/13 | 55.335 ms | 58.231 ms | 5 |
| Rust (built binary) | yes | 13/13 | 2.967 ms | 6.136 ms | 5 |

- **Total conformance cells:** 39/39 (3 candidates × 13 fixtures), 0 mismatches.
- **Rust offline build time:** one measured build, 326.735 ms (not a
  distribution; build output removed after the run).
- **Fixture/artefact hash:** manifest sha256
  `4045653f57705c47c1acd017d9fa3aef0d529addc3b0c3341133c330af29246a`;
  language-readiness tree hash
  `b0bfba14470b865c56878c8476969c2a2cd1b32eabb54687789d72db3812e7a1` (20
  files; excludes this report). Input and expected-output digests verified by
  the runner.
- **Determinism/ordering:** ordering-invariance fixture reverses input order
  and matches the same result; two runner invocations produced the same
  conformance matrix (timing samples vary with host load).
- **Read-only:** fixtures unchanged; Rust build output used a temporary
  `CARGO_TARGET_DIR` and was deleted; no repository helper edited.

## Effort, packaging and maintenance notes

- **JS baseline:** zero new code for the evaluator itself (existing contract
  import), no toolchain, no build step; median ~25 ms includes Node startup.
- **TypeScript:** ~251 lines standalone; runs with Node 24 type stripping but
  no static type check without adding `tsc`/TypeScript tooling (unknown here);
  ~55 ms median (Node startup + stripping) — slower than baseline in this
  probe; strict types are only enforced if a compiler is adopted.
- **Rust:** ~656 lines (most is the dependency-free JSON parser) + 2-line
  manifest/lockfile; fastest process startup (~3 ms) and single binary, but
  requires a cargo toolchain to build and a maintained parser for the JSON
  shape; no external crates means no network/lockfile risk in this spike.

## Limitations and unknowns

- **Small synthetic fixture set (13 cases)** and **5 timing runs**: this is a
  bounded spike, not a general statistical claim; host/process startup jitter
  affects millisecond numbers. No real production workload or maintainer effort
  over time was measured.
- **Static type checking is unknown:** `tsc` is absent; Node type stripping
  validates runtime behavior only, not strict compile-time contracts.
- **Rust JSON parser is fixture-shaped**, not a general-purpose JSON library;
  its code-size/packaging cost is visible in the report rather than hidden by a
  dependency.
- **No concurrency, auth or timeout workload** was exercised; the fixtures are
  pure input/output conformance cases.

## Decision and stop criteria

**Decision: retain `.mjs` as the default implementation language for this
boundary; do not adopt TypeScript or Rust for production from this spike.**
The JS baseline already conforms with no new runtime/build/tooling; TypeScript
adds runtime cost and static type-checking remains unverified without installing
tooling; Rust wins process startup and packaging clarity only for the built
binary while adding a toolchain requirement and ~650 lines of stdlib-only
parser surface for this small boundary. Rust/TypeScript remain viable
experiments if a later consumer shows a concrete typed-kernel need or a
distribution requirement that justifies their cost.

**Stop criteria:** stop here; no production CLI boundary, migration,
packaging, dependency install or mandatory runtime is authorized. Re-open only
with a bounded later spec citing a real consumer, measured benefit over the JS
baseline and an explicit toolchain/distribution decision.
