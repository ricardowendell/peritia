# Spec contract and proportional readiness (SPEC-0139 / #40A)

Model-free evidence for the M3 specification-readiness slice, with the owner
and current test counts refreshed by SPEC-0237. Markdown and
frontmatter stay authoritative (ADR-0005); the projection and readiness report
are pure, read-only and opt-in. No `spec-check`, CI, pdlc, review-gate or frozen
eval-harness change; no paid draws.

## Pinned inputs

| Field | Value |
| --- | --- |
| Projection/readiness owner | `src/capabilities/spec/contract.ts` (strict TypeScript; contract/readiness schema `1.0.0`; exported type-only declarations for `Modality`, `Criterion`, `Obligation`, `Question`, `AcceptedRisk`, `SpecContract`, `FindingLevel`, `Finding`, `ReadinessStatus`, `SpecReadinessReport`; 11 runtime exports unchanged) |
| Compatibility wrapper | `scripts/lib/spec-contract.mjs` (21-line re-export of the 11 runtime exports; no implementation or behavior change) |
| Read-only CLI | `scripts/spec-contract.mjs --spec <path> [--json]` |
| Frozen fixtures | `scripts/lib/fixtures/spec-contracts.json` (11 cases, SHA-256 `b1eefafc980f5b0497b8651e363e3f4e1827590830f034e0d5a6580cea5fafe2`) |
| Tests | unchanged existing `scripts/lib` suites `scripts/lib/spec-contract.test.mjs` (14 tests) + `scripts/lib/spec-contract-typed.test.mjs` (11 tests) = 25 tests, plus observed new `src/capabilities/spec/contract.test.ts` (2 tests) |
| Skill updates | `skills/groom-backlog/SKILL.md` + `references/spec-readiness.md`; `skills/find-blind-spots/SKILL.md` + `references/question-graph.md` |
| Staged eval cases | `evals/groom-backlog/cases.md` #8 + fixture 8; `evals/find-blind-spots/cases.md` #5 + fixture 5 |
| Node | v24.22.3 |

## Commands and results

Current observed model-free commands (SPEC-0237 worktree at base `28047b1`, Node
v24.22.3):

```sh
node --test scripts/lib/spec-contract.test.mjs
# 14 tests, 14 pass, 0 fail

node --test scripts/lib/spec-contract-typed.test.mjs
# 11 tests, 11 pass, 0 fail

node --test src/capabilities/spec/contract.test.ts
# 2 tests, 2 pass, 0 fail

node --test "src/**/*.test.ts"
# 33 tests, 33 pass, 0 fail
```

Historical outputs retained as provenance from the original SPEC-0139 baseline
(not current counts; the spec digest, status and suite-wide totals have since
changed):

```sh
# Historical — recorded during SPEC-0139:
node --test scripts/lib/spec-contract.test.mjs
# 14 tests, 14 pass, 0 fail

node --test scripts/lib/*.test.mjs
# 255 tests, 255 pass, 0 fail

node --test scripts/lib/evals/*.test.mjs
# 575 tests, 575 pass, 0 fail

node scripts/spec-contract.mjs --spec docs/specs/active/SPEC-0139-spec-contract-readiness.md
# SpecContract SPEC-0139 — A spec contract and proportional readiness block unresolved questions without inventing domain
# status: ready | profile: feature | digest: sha256:5209b2d6bfc588622e579fe5741b7769a0f1e395658a6bb0120c185c9c19ee0c
# criteria: 4 | obligations: 7 | questions: 0 | accepted risks: 0
# SpecReadiness SPEC-0139: READY
# profile: feature | digest: sha256:5209b2d6bfc588622e579fe5741b7769a0f1e395658a6bb0120c185c9c19ee0c | authorization: false
# no findings

node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

node scripts/eval.mjs check --root skills
# Parsed 129 case(s): 127 runnable, 2 manual; 127 fixture(s) staged. No findings.

node scripts/check-sensor-parity.mjs
# 2/2 fixtures in parity

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0139-spec-contract-readiness.md
# ok — contract holds
```

## Contract and readiness behavior

- `projectSpecContract(text, {path})` runs in the strict-TS owner
  `src/capabilities/spec/contract.ts`, using the kernel `parseFrontmatter` and
  `asListForCorpus` helpers (`src/kernel/contracts/markdown.ts`) and the typed
  `canonical` helper (`src/capabilities/evidence/contract.ts`); it no longer
  reuses `speccheck.mjs` parsing helpers. It returns raw spec digest (`sha256`
  of text), id/title/status/path, optional
  `profile` (`trivial|bug|feature|refactor|spike|data-migration`; absent ->
  `standard`, invalid throws), outcome/purpose, scope/non-goals/data, positional
  `AC-1..n` with text digests, deterministic `OB-1..n` from closed-modality
  sentences (`MUST`, `MUST NOT`, `SHOULD`, `SHOULD NOT`, `MAY`) with quote,
  section/line, authority, `When <condition>,` applicability and AC refs,
  `Q-1..n` open questions with blocking/dependency markers, `R-1..n` accepted
  risks with owner/scope and dependency links. No sidecar JSON and no hand-
  written IDs; IDs are stable for one raw spec digest.
- Fixture outcomes: ready feature (`ready`, 3 AC, 5 OB modalities incl.
  conditional `SHOULD` and `MAY (AC-1)`, non-blocking question, owned risk);
  blocking question on a `ready` claim (`blocked`: `blocking-question` +
  `status-ready-unmet`); question cycle (`question-cycle`); unknown dependency
  (`question-dependency-unknown`); accepted risk missing owner/scope
  (`risk-missing-owner`/`risk-missing-scope`); trivial minimal spec (`ready`, no
  obligations/questions/risks/optional sections); spike without question
  (`incomplete`, `spike-question-missing`); data-migration without Data
  (`incomplete`, `data-section-missing`) and with Data (`ready`); invalid
  profile throws.
- `evaluateSpecReadiness` returns `ready|incomplete|blocked`, `authorization:
  false`, blocking/open question IDs, accepted-risk ownership and a deterministic
  `contract_digest`; it never writes or changes status. A `ready` claim over
  non-ready findings is reported as `status-ready-unmet`.
- CLI is read-only, prints text or `{contract, readiness}` JSON and exits 0 for a
  valid projection (readiness status is data), 2 for usage/read errors.

## Skill workflow and staged cases

`groom-backlog` now documents the optional profile, closed-modality obligations,
blocking question/dependency markers, accepted-risk owner/scope, confirmed-only
domain vocabulary, trivial path and optional helper use in
`references/spec-readiness.md`; its readiness gate includes the new checks.
`find-blind-spots` documents the question graph, candidate/hypothesis/decision
distinction, accepted-risk ownership, no-file-write boundary and trivial short
path in `references/question-graph.md`. Both remain stack-agnostic and label
manual fallback advisory when no helper exists.

One staged case per skill (groom-backlog #8 and find-blind-spots #5) and their
fixture trees prepare future behavioral comparison; they were not executed and no
behavioral-rate claim is made. Coverage is now 129 total cases (127 runnable,
2 manual; 127 fixtures staged).

## Read-only dogfooding sample

Running the CLI read-only over all 24 specs in `docs/specs/active/` yields:
2 ready (SPEC-0138, SPEC-0139) and 22 blocked. All 22 legacy blocked specs carry
unmarked `Open Questions` prose, which defaults fail-closed to blocking, and one
of them (SPEC-0130) also has no User Outcome/Purpose section
(`outcome-missing`). This is a documented migration limitation, not a gate:
existing specs are not rewritten and readiness stays advisory during M3. The
first two M3 specs pass because their questions are `None` and their
sections/modalities follow the contract.

## Limits and unknowns

- Obligation extraction joins wrapped logical blocks and splits multiple modal
  clauses on closed uppercase modalities, ignoring inline-code and parenthetical
  modality-name enumerations; it does not infer semantic obligations from
  imperative prose or detect prose contradictions; meaning beyond the recorded
  quote remains `unknown`.
- Accepted-risk parsing expects the documented `owner:`/`scope:` labels; free-
  form risk prose without labels fails closed as missing owner/scope.
- The helper is not wired into `spec-check`, CI or pdlc, never grants authority
  and never changes status. Behavioral gains/overhead are not measured; staged
  cases await separate budget approval.
