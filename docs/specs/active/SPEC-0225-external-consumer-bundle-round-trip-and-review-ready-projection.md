---
id: SPEC-0225
title: External consumer bundle round-trip and review-ready projection
status: implemented
priority: high
profile: feature
milestone: V2.32.0
task: TASK-251
capabilities:
  - pipeline
  - evidence
  - evals
created_at: 2026-12-22
updated_at: 2026-12-22
source_docs:
  - backlog/tasks/task-251 - evidence-external-consumer-bundle-round-trip-and-review-ready-projection-EV3.md
  - https://github.com/ricardowendell/peritia/issues/119
  - https://github.com/ricardowendell/peritia/issues/105
  - docs/specs/active/SPEC-0222-external-consumer-journey-protocol-and-model-free-preparation.md
  - docs/specs/active/SPEC-0223-portable-evidence-bundle-manifest-export-inspect.md
  - docs/specs/active/SPEC-0224-deterministic-assurance-projection-and-ci-publishing-exemplar.md
  - docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
  - docs/decisions/ADR-0010-project-local-evidence-store.md
  - docs/decisions/ADR-0015-additive-cli-contract-v2-for-evidence-bundle-verbs.md
  - contracts/evidence/README.md
  - docs/guides/evidence-lifecycle.md
  - docs/evals/evidence-bundle.md
  - docs/evals/evidence-assurance.md
  - docs/analysis/evidence/discovery-and-handover.md
  - docs/analysis/evidence/lifecycle-inventory.md
  - docs/analysis/evidence/domain-context-map.md
  - docs/security/threat-model.md
  - docs/cli.md
  - docs/architecture.md
  - docs/diagrams/README.md
depends_on: []
blocks: []
files:
  - docs/specs/active/SPEC-0225-external-consumer-bundle-round-trip-and-review-ready-projection.md
  - src/capabilities/evidence/review-ready.ts
  - src/capabilities/evidence/bundle.ts
  - src/adapters/evidence/bundle-io.ts
  - scripts/lib/evidence-review-ready.mjs
  - scripts/evidence-review-ready.mjs
  - scripts/lib/evidence-review-ready.test.mjs
  - scripts/lib/evidence-bundle.test.mjs
  - docs/guides/examples/evidence-external-consumer.py
  - contracts/evidence/fixtures/review-ready-cross-repo.json
  - contracts/evidence/README.md
  - docs/guides/evidence-lifecycle.md
  - docs/guides/release-archive.md
  - docs/cli.md
  - docs/architecture.md
  - docs/diagrams/README.md
  - docs/security/threat-model.md
  - docs/analysis/evidence/discovery-and-handover.md
  - docs/analysis/evidence/lifecycle-inventory.md
  - docs/analysis/evidence/domain-context-map.md
  - docs/evals/evidence-review-ready.md
  - scripts/lib/release-archive.mjs
  - scripts/lib/release-archive.test.mjs
  - scripts/lib/evidence-contract-typed.test.mjs
  - scripts/lib/assurance-domain-typed.test.mjs
  - scripts/lib/typescript-migration-rules.test.mjs
tests:
  - node --test scripts/lib/evidence-review-ready.test.mjs
  - node --test scripts/lib/evidence-bundle.test.mjs
  - node --test scripts/lib/release-archive.test.mjs
  - node --test scripts/lib/evidence-contract-typed.test.mjs
  - node --test scripts/lib/assurance-domain-typed.test.mjs
  - node --test scripts/lib/typescript-migration-rules.test.mjs
  - npx tsc --noEmit
  - npm run --silent lint:code
  - npm run --silent boundaries
  - npm run --silent security:deps
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/validate-skills.mjs --root skills
  - npm run --silent selftest
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0225-external-consumer-bundle-round-trip-and-review-ready-projection.md --base HEAD~1
---

# SPEC-0225: External consumer bundle round-trip and review-ready projection

> **V2.32.0 #119 EV3 final follow-up slice (after `SPEC-0223`/`SPEC-0224`).**
> Run one model-free external-side consumer round-trip in a fresh temp copy of
> the pinned `twlabs/sas-to-dbx-accelerator` snapshot (external-side Python
> script + `Justfile` recipe added only in the throwaway copy, calling only
> the public CLI/JSON and bundle-manifest contracts), plus a deterministic
> cross-repo review-ready projection and outcome/invalidation/smoke matrix.
> Keep all reads read-only and assessment-only; add no trust uplift, current
> eligibility/approval/merge authority, storage, schema duplicate, model call,
> secret or new `peritia` CLI verb/contract.

## Purpose

Issue `#119` needs a consumer that uses the portable evidence bundle and public
CLI JSON contract without knowing `.peritia/evidence` storage layout, and a
review-ready projection that exposes criterion/obligation dispositions,
subject/input dependency digests, policy/tool/config identity, trust basis,
artifact references, unknown coverage/omissions and invalidation facts for an
A→B change. Existing `SPEC-0223` export/read-only inspection and `SPEC-0224`
assurance projection are the prerequisites. This slice adds an external-side
consumer invocation (Python 3 stdlib script + `Justfile` recipe added only in a
throwaway temp `git archive` copy of the pinned `twlabs/sas-to-dbx-accelerator`
snapshot `3c3e68d`) and its reproducible template example, a pure cross-repo
review-ready projection over an existing bundle plus explicit current facts, a
golden cross-repo fixture and an outcome/disposition/claim-conflict plus
invalidation/smoke matrix with measured cost versus full context. This is a
model-free read-only external-side consumer round-trip on that fixed snapshot,
not a committed external-repo change, not a live Ordito/`#105` native
integration and not a paid/model draw; no external repo mutation, paid/model
draw or trust authority is introduced. `#119` EV3 stays open until this slice
is delivered, verified and human-merged, and live `#105` native integration
remains explicitly unverified/out of scope.

## User Outcome

A maintainer or external tool can run the external-side consumer from a fresh
temp copy of the pinned external `sas-to-dbx-accelerator` workspace (invoking
the temp-only `just peritia-review` recipe) against an exported bundle and
explicit current facts with no `.peritia/evidence` store or Peritia internal
imports (the snapshot's tracked `.peritia/profile.json` is never read), obtain
one read-only round-trip over the public bundle/manifest and CLI JSON contracts
and get explicit `deny`/`incomplete`/`not-approved` outcomes for stale, red,
missing, untrusted, tampered or unsupported evidence — never an approval.
Independently, a caller can run
`node scripts/evidence-review-ready.mjs --bundle <path> [--current <file>] [--json]`
to obtain deterministic review-ready facts (criteria, obligations, results/
dispositions, dependency digests, identity, trust basis, artifact references,
unknowns/omissions, invalidation reasons and conservative-rerun facts) from an
existing bundle with explicit current facts, without extracting/executing it,
without mutating state and without granting eligibility, approval or merge
authority.

## Scope

- The review-ready projection MUST be a pure strict-TypeScript module under
  `src/capabilities/evidence/review-ready.ts`: effect-free (no filesystem,
  process, git, network, clock, randomness, model or dependency access),
  deterministic in JSON key/order and Markdown section/order, schema id
  `peritia/evidence-review-ready/1` with contract version `1.0.0`, and MUST
  reuse existing bundle manifest/packet/receipt validation, digest/lineage
  checks, current-fact comparison, untrusted-text sanitization and safe
  rendering rather than duplicating them or adding a second evidence schema.
- The read-only projection adapter MUST reuse the existing bundle inspection/
  bounded read/containment/current-parsing path (an exported read-only entry
  point in `src/adapters/evidence/bundle-io.ts`) over an existing exported
  bundle and explicit current facts using the existing evidence-context current
  input shape (including preserving obligations/bindings in the normalized
  current facts); it MUST never extract, execute, write, initialize a store,
  call a model/network, follow untrusted paths/symlinks or read `.peritia/evidence`.
  `src/capabilities/evidence/bundle.ts` MUST expose an additive pure
  detailed-facts helper (`inspectBundleFactsDetailed` or equivalent exported
  name) whose output contract explicitly carries: (a) the validated normalized
  manifest summary (identity, producer, supported versions, original
  provenance, digest algorithm/domains, scope, lineage, omissions/unknowns and
  artifact entries/provenance); (b) the validated packet facts (spec
  id/digest/scope, sorted criteria, checks and packet-embedded receipt claims
  with their ids/results/producers/inputs); (c) the normalized revalidated
  receipt artifacts referenced by the source store manifest (id, bundle path,
  exact/canonical digests, result/status, producer, inputs and provenance);
  (d) the normalized current facts including preserved obligations/bindings,
  required checks, subject/policy/spec/inputs/tool-version/producer fields,
  per-input comparison states (match/mismatch/missing/unrelated/unknown) and
  applicability states; (e) sorted existing integrity/validation findings; and
  (f) deterministic packet-embedded-claim vs receipt-artifact comparison
  results. `review-ready.ts` MUST consume only these detailed facts (no
  re-parsing, re-reading or re-validating in the pure module), while existing
  `inspectBundleFacts`/`peritia/evidence-bundle-result/1` output and behavior
  stay unchanged; `scripts/lib/evidence-bundle.test.mjs` MUST prove the helper
  returns all needed facts and existing bundle inspection output is unchanged.
- Evidence results and dependency facts MUST come only from the revalidated
  receipt artifacts referenced by the source store manifest; packet-embedded
  receipts are untrusted claims, never observed proof. The projection MUST
  compare every packet-embedded receipt ID/result/producer/input claim against
  the referenced receipt artifacts and emit a bundle-wide sorted
  `embedded_receipt_claim_mismatch` finding whenever any claim disagrees or a
  referenced artifact is missing. This finding is a bundle-wide integrity
  failure: priority (1) below makes every obligation in the bundle
  `ineligible` (deterministic, not scoped per obligation), and tests MUST
  cover a multi-obligation bundle where one mismatch makes both the affected
  and unrelated obligations `ineligible`; this rule MUST be reflected in the
  contract/threat-model docs.
- The review-ready JSON MUST include: `schema`, `contract_version`,
  `query_only: true`, assessment-only `authorization` text,
  `enforce_eligible: false`, explicit assessment-vs-enforced and
  merge-authority-none boundary, bundle identity/producer/supported versions/
  original provenance/digest domains/scope, integrity state and sorted
  findings, recorded provenance (`level: "declared"`, authentication none),
  current applicability (`status`, `current_supplied`, `supplied_fields`,
  subject/policy/spec/inputs/tool_version states) and explicit sorted,
  deduplicated `invalidation_reasons` with this exact vocabulary and emission
  conditions (each token emitted only when its condition holds):
  `current_facts_absent` (no current facts supplied / `current_supplied:
  false`; this token alone represents absent current facts, not the field
  tokens); `subject_missing`/`policy_missing`/`spec_missing`/`inputs_missing`/
  `tool_version_missing` (current facts supplied but that applicability state
  is `unknown`); `subject_mismatch`/`policy_mismatch`/`spec_mismatch`/
  `inputs_mismatch` (that state is `mismatch` or `invalid`, including recorded-
  input omission or unrelated extra input); `tool_version_mismatch`
  (tool_version state `mismatch`/`invalid` other than untrusted producers);
  `producer_not_trusted` (any recorded receipt producer/tool version absent
  from supplied `trusted_producers`; compatibility configuration only, never
  authentication); `bundle_findings` (any existing non-applicability bundle
  integrity/validation/lineage/tamper/unsupported/missing-or-malformed-
  manifest/invalid-artifact finding in sorted findings);
  `embedded_receipt_claim_mismatch` (bundle-wide claim mismatch finding
  present); `dependency_coverage_partial` (coverage `partial`);
  `dependency_coverage_unknown` (coverage `unknown`); `lineage_unknown`
  (manifest lineage status `unknown` or lineage omissions non-empty);
  `required_unknown` (at least one validated manifest `unknowns` entry is
  required by the exact predicate below, while every manifest unknown is
  preserved in `unknowns`/`unknown_coverage`). A manifest `unknowns` entry is
  **required** only when its `ref` exactly equals a projected obligation stable
  ref, the predicate of a projected obligation, a required packet check ID, or
  a required-check ref emitted in the projection; every other manifest unknown
  (for example receipt-ref `execution-identity-unknown`) is **informational
  with respect to `required_unknown`**: preserved explicitly as data, never
  emits `required_unknown` and never by itself sets
  `conservative_rerun_required` or forces exit `1`. Separate tokens still
  apply independently when their own conditions hold (for example
  receipt-level lineage unknowns emit `lineage_unknown`). `policy_digest`,
  `tool_version` identity (recorded producers from manifest/receipts, current
  trusted producers as compatibility configuration only, applicability state
  and untrusted producers when supplied) and deterministic `config_identity`
  (spec id/digest/sorted scope, packet checks sorted by id/required,
  digest algorithm/domains or explicit unknown when absent).
- The review-ready JSON MUST project `criteria` from packet spec criteria
  (sorted `{id, text_digest}`), `obligations` from explicit current obligations
  (existing shape) or, when none are supplied, derived packet criteria using
  the existing `packet-spec-criterion` convention, with explicit stable refs;
  each obligation MUST report chosen confirmed (or ineligible/unresolved)
  binding, matched predicate, matching receipt-artifact results
  (`pass`/`fail`/`unknown`/`error`/`not_applicable`), and deterministic
  `result`/`disposition` fields using this exact mapping: multiple matching
  receipt results are deduplicated; zero matching results → result `missing`;
  more than one distinct result value → result `conflict`; otherwise result is
  the single normalized evidence-contract outcome. Disposition priority is:
  (1) integrity/validation/lineage/tamper/missing-corrupt-unsupported/
  required-receipt findings, `embedded_receipt_claim_mismatch`, or trust/
  `producer_not_trusted` failure → `ineligible`; (2) absent current facts or
  any applicability state unknown → `unknown`; (3) subject/policy/spec/inputs
  mismatch or invalid → `stale`; (4) no confirmed manual binding →
  `unresolved`; (5) result `missing` → `missing`; (6) result `conflict` →
  `conflict`; (7) result `fail` → `failed`, `error` → `error`, `unknown` →
  `unknown`, `not_applicable` → `not-applicable`, `pass` →
  `recorded-pass`. `recorded-pass` is assessment data only, never approval or
  eligibility. Every non-pass disposition MUST have stable reasons drawn from
  the invalidation vocabulary plus `no_confirmed_binding`, `missing_result`,
  `conflicting_results`, `result_failed`, `result_error`, `result_unknown`,
  `result_not_applicable`, `integrity_ineligible`, `trust_ineligible`, and
  MUST include every applicable invalidation reason that caused the disposition
  (e.g. `unknown` carries `current_facts_absent` or the `<field>_missing`
  tokens/`required_unknown`/`dependency_coverage_unknown`; `stale` carries the
  applicable `*_mismatch`/`producer_not_trusted`; `ineligible` carries
  `bundle_findings`/`embedded_receipt_claim_mismatch`), plus evidence/artifact
  references. Tests MUST cover every outcome, partial current facts (missing
  policy/spec/trusted producers and mixed match/unknown) with exact
  invalidation reasons/exit codes, and the zero/one/multiple/conflicting-result
  and trust-failure branches.
- The review-ready JSON MUST expose `subject_dependency_digests` (recorded
  subject identity and each recorded receipt input ref/digest with explicit
  match/mismatch/missing/unrelated/unknown current state; `unrelated` marks an
  extra supplied input ref absent from recorded inputs without asserting a
  recorded digest mismatch), `dependency_coverage` (`complete` only when
  current inputs cover every recorded input with matching digests and no
  unrelated/missing refs; `partial` for mismatch/missing/unrelated or separate
  extra input facts; `unknown` when current inputs are absent or lineage is
  unknown), `conservative_rerun_required` as an explicit fact (true when
  current facts/inputs are absent, partial/unrelated/mismatched, lineage is
  unknown, any finding exists, any required unknown exists per the predicate
  above or any required obligation has unknown coverage; informational manifest
  unknowns/omissions do not by themselves set it; never a gate decision),
  `trust_basis` (declared provenance, integrity/applicability states,
  compatibility-only trusted producers, `enforce_eligible: false`,
  authorization none), sorted `artifact_references` (bundle-relative path,
  role, id, size, exact-byte and canonical-json digests, provenance),
  `unknown_coverage`/`omissions`/`lineage` from the manifest and current facts,
  and sanitized untrusted text with no raw logs/transcripts/source contents/
  secrets/credentials/absolute local paths.
- The projection JSON and Markdown MUST NOT contain an aggregate score/
  pass-rate/green/approved/allow/decision/merge-permission field or claim
  authorization; they MUST distinguish receipt integrity, current applicability
  and actual authorization, keep `authorization` none and `enforce_eligible:
  false`, mark every invalidation and unknown explicitly, and never convert a
  copied/valid bundle, trusted-producer configuration or recorded pass into
  current eligibility or approval. Markdown MUST be a compact stable ordered
  rendering with the same facts/sanitization/limits and explicit no-approval
  statement.
- The projection script MUST be `scripts/lib/evidence-review-ready.mjs` plus
  thin `scripts/evidence-review-ready.mjs` with the exact contract
  `node scripts/evidence-review-ready.mjs --bundle <path> [--current <file>] [--json] [--help]`;
  `--bundle` is required and resolves from cwd; `--current` is optional existing
  current-fact JSON; `--json` emits the documented deterministic shape; it MUST
  be strictly read-only (no store initialization/writes/cache/check execution/
  model/network/implicit git-collector observation), reject unknown/duplicate
  options, missing values/positional arguments with exit `2` and stderr, print
  help exit `0`, and follow this exact exit mapping for every outcome and
  disposition: exit `0` only when the projection is emitted with zero findings,
  zero invalidation reasons, `conservative_rerun_required: false` and every
  obligation disposition `recorded-pass` (or no obligations), where
  informational manifest unknown/omission metadata that leaves all required
  obligations recorded-pass and rerun false stays explicit data; exit `1` whenever a projection is
  emitted with any sorted finding (including `embedded_receipt_claim_mismatch`
  and unsupported-version/integrity findings), any invalidation reason,
  `conservative_rerun_required: true`, or any obligation disposition other
  than `recorded-pass` (`ineligible`, `unknown`, `stale`, `unresolved`,
  `missing`, `conflict`, `failed`, `error`, `not-applicable`); exit `2` only
  for CLI usage errors (unknown/duplicate option, missing value, positional
  argument) and an unreadable/missing bundle path, unreadable/malformed/
  invalid `--current` input or an internal read failure that prevents emitting
  a structured projection, with stderr and no projection emitted. Malformed or
  missing `bundle-manifest.json` inside an existing bundle directory,
  unsupported bundle versions, invalid packet/receipt artifacts, tamper/
  integrity findings and all invalidation/non-pass dispositions emit a
  structured projection with exit `1` (matching existing SPEC-0223 inspection
  finding semantics). Tests MUST distinguish unreadable/missing bundle path and
  malformed/invalid current input (exit `2`, no projection emitted) from
  missing/malformed manifest or invalid artifacts inside an existing bundle
  directory (exit `1`, projection emitted), in addition to exit-code
  assertions for every disposition/outcome branch plus help/duplicate/unknown/
  missing-value cases. It MUST NOT add a new
  `peritia` CLI verb/option/alias/help entry/frozen fixture or
  `cli-contract-v3`/ADR change.
- The concrete external consumer is an external-side invocation added only in
  a fresh throwaway temp `git archive` copy of the `twlabs/sas-to-dbx-accelerator`
  snapshot `3c3e68df794700385c68cf2f031aa033e9da47b9`: the temp copy receives
  `scripts/peritia_evidence_review.py` (Python 3 stdlib-only, reproducible
  template at `docs/guides/examples/evidence-external-consumer.py`) and an
  appended `peritia-review` recipe in the temp copy's own `Justfile`; the
  external workspace's `just peritia-review <bundle-dir> <current-json>
  <peritia-repo>` runs the consumer from the external repo root with no
  `.peritia/evidence` store (the snapshot's tracked `.peritia/profile.json`
  remains unmodified snapshot content that the consumer never reads) and
  isolated HOME/XDG/TMPDIR. The consumer may call only the
  public CLI/JSON contracts (`node <peritia-repo>/bin/peritia.mjs evidence
  inspect-bundle <bundle> --current <file> --json` and `node
  <peritia-repo>/scripts/evidence-review-ready.mjs --bundle <bundle>
  --current <file> --json`), may read only the published `bundle-manifest.json`/
  schema semantics, and MUST NOT import `src/`/`scripts/lib/` or read
  `.peritia/evidence`. It MUST be read-only, deterministic, model/network-free,
  caller-owned (never grants approval/transition/merge authority) and MUST
  emit only external-side outcomes `deny` (integrity/finding/tamper/
  unsupported/claim conflict), `incomplete` (missing/unknown/partial/stale/
  absent current facts) or `not-approved` (including a clean recorded-pass
  projection), never an approval/allow/merge outcome. The evidence page MUST
  record the provenance of what external component called the public contract:
  snapshot commit/tree, temp-copy root, the exact temp-only added files and
  digests (script and `Justfile` recipe diff), command lines, summarized
  outputs/exits, Python/Just versions, confirmation the real external checkout
  is unchanged and that no `.peritia/evidence` store was created and the
  tracked `.peritia/profile.json` digest is unchanged; automated CI tests MUST
  exercise the script in an isolated fixture workspace with no `.peritia`
  directory, isolated HOME/XDG/TMPDIR and static import/no-storage-string
  assertions, while `docs/evals/evidence-review-ready.md` records the observed
  real-snapshot round-trip and notes the snapshot's tracked
  `.peritia/profile.json` is never read. Docs MUST state the honest limit: a
  read-only model-free external-side
  invocation added only in the temp copy, not a committed external-repo change,
  not live Ordito/`#105` native integration and not a paid/model run.
- A frozen golden cross-repo fixture MUST live at
  `contracts/evidence/fixtures/review-ready-cross-repo.json` and record a
  synthetic cross-repo bundle input scenario (bundle manifest/packet/receipts/
  current facts) plus expected review-ready projection facts/digest covering
  criterion IDs, applicable obligations, result/disposition, subject and input
  dependency digests, policy/tool/config identity, trust basis, artifact
  references, unknown coverage/omissions and invalidation facts; tests MUST
  reconstruct/verify the exact deterministic projection and preserve the
  fixture's synthetic/no-secrets/no-absolute-path boundary without duplicating
  the evidence/receipt/bundle schema.
- The model-free test suite `scripts/lib/evidence-review-ready.test.mjs` MUST
  use isolated temp workspaces and cover: golden cross-repo fixture exact
  projection/determinism; all-pass healthy projection; exact result/disposition
  mapping for `pass`, `fail`, `unknown`, `error`, `not_applicable`, `missing`
  and `conflict` (including multiple identical vs conflicting matching receipt
  artifacts), producer/trust failure classified `ineligible`, and
  packet-embedded receipt claims differing from referenced receipt artifacts
  (`embedded_receipt_claim_mismatch` bundle-wide, a multi-obligation bundle
  where one mismatch makes both affected and unrelated obligations
  `ineligible`); additive detailed-facts helper returning the full enumerated
  manifest/packet/receipt/current/claim-conflict contract and proving existing
  bundle inspection output/behavior unchanged; explicit script exit mapping
  tests for every disposition/outcome branch; changed unrelated file (extra
  current input ref outside recorded inputs → explicit `unrelated` state and
  conservative rerun without a recorded digest mismatch; changed
  current-subject digest also reports stale invalidation reason); changed
  transitive input (recorded input digest mismatch); missing dependency
  coverage (omitted recorded input, partial/unknown coverage); policy change;
  tampering; missing required receipt; tool-version/producer trust change;
  absent current facts/unknown states; unsupported bundle version; malformed/
  missing bundle/current and usage/duplicate/missing-value/help exits; explicit
  all dispositions/priorities/reasons/refs; informational versus required
  manifest unknowns (healthy all-pass bundle carrying receipt
  `execution-identity-unknown` with no lineage omission stays exit `0` with
  `required_unknown` absent and `conservative_rerun_required: false`; a
  receipt-level lineage-unknown bundle emits `lineage_unknown` and exits `1`;
  a required unknown whose `ref` matches a projected obligation/predicate/
  required check emits `required_unknown`, sets
  `conservative_rerun_required: true` and exits `1`) plus
  unknown/omission/lineage preservation; sanitization/malicious Markdown/secret canary/
  absolute-path rejection; read-only before/after snapshots, no repo/global
  mutation, no model/network, cleanup; external-side Python consumer run in an
  isolated fixture workspace with no `.peritia` directory (plus stale/red/
  missing/untrusted/tampered/unsupported outcomes staying incomplete/deny/
  not-approved and never approval); partial current facts (missing policy/
  spec/trusted producers and mixed match/unknown) exact invalidation reasons/
  exit codes; exit-2 unreadable bundle path/malformed current input versus
  exit-1 missing/malformed manifest/invalid artifacts in an existing bundle;
  deterministic repeat output; and static consumer/CLI-boundary/no-storage-
  coupling assertions.
- The slice MUST update `contracts/evidence/README.md`, `docs/cli.md`,
  `docs/guides/evidence-lifecycle.md`, `docs/guides/release-archive.md`,
  `docs/security/threat-model.md` (concrete external-consumer/review-ready
  controls and residual risks under R-09: no storage-layout coupling, declared
  provenance/authentication none, same-user bundle mutability, best-effort
  redaction/leak-guarded exact-byte bundle, conservative rerun on unknown
  dependency coverage, no approval/merge authority), `docs/architecture.md`,
  `docs/diagrams/README.md`, `docs/analysis/evidence/discovery-and-handover.md`,
  `docs/analysis/evidence/lifecycle-inventory.md`,
  `docs/analysis/evidence/domain-context-map.md` current `#119` status lines
  only (preserving historical evidence), release archive allowlists/required-
  file rationale for the new runtime script/module/typed file and mechanical
  baseline test updates; create `docs/evals/evidence-review-ready.md` with
  exact model-free commands/results, golden fixture/invalidation matrix
  observations, external consumer round-trip results, measured bundle/packet
  size, construction/export cost, inspection/review-ready latency versus full
  `evidence context` JSON size/latency, #116-style host/platform/Node/tool
  versions/repetitions or explicit single-run limits and honest observed-vs-
  unobserved limits/residual trust boundary; all declared tests and docs/spec/
  evidence/catalog/boundary gates MUST pass with only the declared files
  changed.
- Separate closure bookkeeping (not this slice's files) MUST update stale
  `docs/README.md` `#119` map/current-state wording and milestone status after
  delivery; `#119` EV3 remains open until this slice is delivered/verified and
  human-merged.

## Non-Goals

- No live Ordito/`#105` native integration, real external repository mutation,
  external network/paid/model draw or claim of production/delegated execution
  approval; the concrete external-consumer round-trip is read-only/model-free
  on the pinned `sas-to-dbx-accelerator` snapshot and does not modify that
  repository; live native integration remains unverified.
- No new `peritia` CLI verb/option/alias/frozen CLI fixture/contract version or
  ADR change; no new storage/daemon/DB/CAS/index/cache, duplicate evidence/
  receipt/bundle schema, query DSL, graph DB or runtime dependency.
- No trust uplift, authentication/PKI/signature/attestation/encryption/
  sandbox/DLP guarantee, current eligibility/approval/enforced-allow/merge
  authority, JUnit/SARIF or automatic PR comment/workflow change.
- No rewrite of `SPEC-0222`/`SPEC-0223`/`SPEC-0224` behavior or historical
  specs/evals/ADRs/frozen fixtures; no `.peritia`/`.pdlc` namespace migration,
  policy/horizon change, external repo mutation or global state.

## Flow

1. A maintainer exports an existing stored run with `peritia evidence export`
   to a bundle directory, creates a fresh throwaway temp `git archive` copy of
   the external `twlabs/sas-to-dbx-accelerator` snapshot `3c3e68d…`, adds
   `scripts/peritia_evidence_review.py` (from the documented template) and the
   `peritia-review` recipe to the temp copy's `Justfile` only, copies the
   bundle/current fixture into that external workspace (no `.peritia/evidence`
   store; the tracked `.peritia/profile.json` is never read) and runs the
   external-side consumer from the external repo root via the temp `Justfile`
   recipe. The consumer reads only public bundle/manifest
   and CLI JSON contracts, reports `deny`/`incomplete`/`not-approved` for
   invalid/stale/red/missing/untrusted evidence and never approves; the
   evidence page records temp-only provenance and confirms the real checkout is
   unchanged.
2. A caller runs `node scripts/evidence-review-ready.mjs --bundle <path>
   [--current <file>] [--json]`; the adapter validates/reads the existing
   bundle through the reused SPEC-0223 path plus the additive detailed-facts
   helper and the pure module projects deterministic review-ready facts:
   criteria/obligations/results/dispositions with exact exit mapping,
   dependency digests/coverage, policy/tool/config identity, trust basis,
   artifact refs, unknown coverage/omissions, invalidation reasons and
   conservative-rerun facts.
3. Tests reconstruct the golden cross-repo fixture, exercise the outcome/
   disposition/claim-conflict/exit-code matrix and invalidation matrix (changed
   unrelated file via extra-input `unrelated` state/changed current subject,
   changed transitive input, missing dependency coverage, policy change,
   tampering, missing required receipt, tool-version/trust change, unsupported
   version) and the isolated external-side consumer round-trip; the evidence
   page records the real `sas-to-dbx-accelerator` snapshot smoke and measured
   sizes/latency versus full context with explicit limits.

## Data

Review-ready JSON (`peritia/evidence-review-ready/1`, contract `1.0.0`) is
derived deterministically from one existing exported bundle's validated
manifest/packet and revalidated receipt artifacts referenced by the source
store manifest and explicitly supplied current facts: bundle
identity/provenance/scope, integrity/findings, recorded provenance, current
applicability/invalidation reasons, policy/tool/config identity, criteria,
obligations/results/dispositions with reasons/refs, subject/dependency digests
and coverage, trust basis, artifact refs, unknown coverage/omissions/lineage
and conservative-rerun facts. Packet-embedded receipts are compared as claims
only and never supply results. It duplicates neither the bundle manifest nor
evidence/receipt schemas, persists nothing, copies no raw logs/source/secrets
and is not approval/eligibility. The golden cross-repo fixture records one
synthetic valid bundle/current scenario and expected projection facts/digest;
measurements record bundle/projection size, export construction cost and
inspect/review-ready latency versus existing full `evidence context` JSON
size/latency under the #116-style host/version/repetition context.

## Acceptance Criteria

1. A pure strict-TypeScript deterministic review-ready projection and
   read-only adapter/script exist under the exact contract/flags/exits/schema
   `peritia/evidence-review-ready/1`, reusing existing bundle validation/
   detailed-facts/current comparison/sanitization (preserving existing bundle
   inspection output), exposing criterion IDs, obligations, all outcome/
   disposition mappings (`pass`/`fail`/`unknown`/`error`/`not_applicable`/
   `missing`/`conflict`), packet-embedded claim conflicts, subject/dependency
   digests/coverage, policy/tool/config identity, trust basis, artifact
   references, unknown coverage/omissions/lineage, invalidation reasons and
   conservative-rerun facts without trust uplift, approval/eligibility or new
   CLI contract.
2. The external-side consumer round-trip runs the temp-only Python 3
   stdlib consumer via the temp copy's `Justfile` `peritia-review` recipe from
   a fresh throwaway `git archive` copy of the pinned
   `twlabs/sas-to-dbx-accelerator` snapshot (and the isolated CI fixture
   workspace) with no `.peritia/evidence` store in the snapshot copy (its
   tracked `.peritia/profile.json` is never read; the CI fixture workspace has
   no `.peritia` directory), isolated HOME/XDG/TMPDIR or internal imports,
   consumes only public bundle/manifest and CLI JSON contracts, emits
   only `deny`/`incomplete`/`not-approved` outcomes across stale/red/missing/
   untrusted/tampered/unsupported cases, never grants approval/transition/
   merge authority, records what external component called the public contract
   and the temp-only provenance, and the honest model-free snapshot/not-live-
   Ordito limit is documented.
3. A golden cross-repo fixture and model-free outcome/disposition/exit-code
   and invalidation/smoke matrix cover changed unrelated file (`unrelated`
   extra-input/current-subject facts), changed transitive input, missing
   dependency coverage, policy change, tampering, missing required receipt,
   tool-version/producer change, absent and partial current/unknown states
   (missing policy/spec/trusted producers, mixed match/unknown) with exact
   invalidation reasons, informational versus required manifest unknowns
   (receipt `execution-identity-unknown` informational exit 0, receipt-level
   lineage-unknown `lineage_unknown` exit 1, required-ref unknown exit 1),
   unsupported version, malformed/usage/help/duplicate
   errors, exit-2 unreadable bundle path/malformed current input versus exit-1
   missing/malformed manifest or invalid artifacts in an existing bundle, all
   dispositions/priorities/reasons/refs and exit codes (including bundle-wide
   multi-obligation claim mismatch), external-side consumer behavior,
   sanitization, read-only/cleanup/determinism; tests are non-vacuous and pass.
4. Documentation/contract/CLI/guide/architecture/diagram/threat-model/analysis
   status updates, release archive allowlist/mechanical baseline updates and
   `docs/evals/evidence-review-ready.md` record exact model-free commands/
   results, measured sizes/costs/latency versus full context, #116-style
   context/repetitions or explicit single-run limits, observed-vs-unobserved
   limits and residual trust boundary; all declared tests and docs/spec/
   evidence/catalog/boundary gates pass with only the declared files changed
   and no history rewrite.
5. `#119` EV3 remains open until this slice is delivered, verified and
   human-merged; closure bookkeeping updates `docs/README.md` and milestone
   status separately; no live Ordito/external/paid-model claim, no trust
   uplift/new storage/authority/runtime dependency/actual workflow change/
   namespace migration is introduced.

## Open Questions

None

## Prompt Notes

- Requirements: pure deterministic cross-repo review-ready projection over an
  existing bundle + explicit existing current shape; exact schema/fields/
  dispositions/priority/all evidence-contract outcomes/invalidation/
  conservative rerun/exit mapping; bundle-wide claim mismatch rule;
  receipt-artifact authority over packet-embedded claims; enumerated additive
  detailed-facts helper preserving existing bundle inspection output;
  read-only adapter/script exact flags/exits; external-side Python temp-only
  consumer + Justfile recipe exercised via `just peritia-review` on a fresh
  `git archive` copy of the pinned `twlabs/sas-to-dbx-accelerator` snapshot
  `3c3e68d` (template in `docs/guides/examples/evidence-external-consumer.py`),
  with recorded temp-only provenance; golden cross-repo fixture; outcome/
  disposition/claim-conflict/exit and invalidation/smoke matrix; measured cost
  vs full context; docs/contracts/threat-model/architecture/diagrams/analysis/
  evidence/archive updates; no new `peritia` CLI verb/contract, storage,
  schema duplicate, trust uplift or approval authority.
- Entities: review-ready projection, criterion IDs, obligations/bindings/
  predicates/receipt results, disposition priority, exit codes, subject/input
  dependency digests/coverage, policy/tool/config identity, declared trust
  basis, artifact references, unknown coverage/omissions/lineage, invalidation
  reasons, conservative rerun fact, detailed-facts payload, external-side
  consumer outcomes.
- Approach: add pure `review-ready.ts` consuming normalized validated bundle
  detailed facts/current facts; add an additive pure detailed-facts helper in
  `bundle.ts` with the enumerated contract while preserving existing
  inspection output; extend the existing bundle adapter with a read-only
  projection entry point reusing inspection/containment/current parsing
  (preserving obligations/bindings) and compare packet-embedded receipt claims
  against referenced receipt artifacts (bundle-wide mismatch); add thin
  composition/script with exact flags/exits and deterministic JSON/Markdown;
  add external-side Python consumer template and run it via a temp-only
  external-side invocation; freeze synthetic golden cross-repo fixture; test
  outcome/disposition/claim-conflict/exit and invalidation/smoke matrices plus
  the isolated external-side consumer round-trip; update archive allowlist/
  baselines/docs/evidence with measured sizes/latency versus full context.
- Structure: `src/capabilities/evidence/review-ready.ts`;
  `src/capabilities/evidence/bundle.ts`;
  `src/adapters/evidence/bundle-io.ts`; `scripts/lib/evidence-review-ready.mjs`;
  `scripts/evidence-review-ready.mjs`;
  `scripts/lib/evidence-review-ready.test.mjs`;
  `scripts/lib/evidence-bundle.test.mjs`;
  `docs/guides/examples/evidence-external-consumer.py`;
  `contracts/evidence/fixtures/review-ready-cross-repo.json`; contracts/CLI/
  guide/architecture/diagrams/threat-model/analysis/evidence docs; release
  archive allowlists/tests; mechanical baseline tests.
- Operations: write failing pure/fixture/invalidation/external-consumer tests
  first; implement pure projection + adapter reuse; add script and golden
  fixture; update archive allowlist/baseline counts/docs/evidence; run all
  declared gates; record exact measurements/limits and update spec Results/
  status only after verification.
- Norms: strict TS effect-free/deterministic pure patterns; reuse existing
  bundle/context/sanitizer helpers; preserve historical specs/evals/fixtures;
  no new runtime dependency; truthful observed-vs-unobserved/#116 context and
  residual trust boundary; AST/static imports checked for external consumer.
- Safeguards: never trust copied/valid bundle or producers/projection as
  authentication or current eligibility/approval; keep authorization none,
  enforce_eligible false, declared provenance, compatibility-only trusted
  producers; never extract/execute/write/follow untrusted paths/symlinks or
  read `.peritia/evidence` or the snapshot's `.peritia/profile.json` in the
  consumer; best-effort redaction/leak-guarded exact-byte
  bundle limits; unknown dependency coverage ⇒ conservative rerun;
  no paid/model/network/secrets/external repo/global mutation/merge authority.
- Dependencies and coordination: implemented SPEC-0223 and SPEC-0224 are
  prerequisites; #105 live Ordito/external handover and Radar V35 live
  collaboration are coordination/unverified limits, not expanded here.
- Tests: golden fixture exact output/determinism; healthy/informational-unknown
  exit 0 and required-unknown exit 1; all dispositions;
  changed unrelated/transitive/missing coverage/policy/tamper/missing receipt/
  tool-version/unsupported/no-current/partial-current/malformed/usage/read-
  only/sanitization/cleanup; external consumer isolated workspace no `.peritia`
  directory/public-only imports and stale/red/missing/untrusted outcomes
  non-approval; archive/boundary/type/lint/security/docs/evidence/spec gates.


## Results

Implemented the complete declared SPEC-0225 slice within the declared files (no
new `peritia` CLI verb/option/alias/help entry/frozen fixture, no contract
version/ADR change, no storage/schema duplicate/runtime dependency/trust uplift/
approval/eligibility/merge authority, no committed external-repo change, no
history rewrite, no `docs/README.md` or milestone edit, no paid/model draw):

- Pure strict-TS effect-free `src/capabilities/evidence/review-ready.ts`
  (`peritia/evidence-review-ready/1`, contract `1.0.0`) consuming only the
  additive pure `inspectBundleFactsDetailed` helper in
  `src/capabilities/evidence/bundle.ts` while existing `inspectBundleFacts`/
  `peritia/evidence-bundle-result/1` output/behavior stays unchanged. Detailed
  facts cover the normalized validated manifest, validated packet facts/
  embedded claims, revalidated manifest-referenced receipt artifacts, preserved
  current obligations/bindings/required checks/exceptions and per-input
  comparison states/applicability, sorted existing findings and deterministic
  packet-embedded-claim comparisons.
- Packet-embedded receipts are untrusted claims; results/dependency facts come
  only from revalidated receipt artifacts referenced by the source store
  manifest. Any ID/result/producer/input claim disagreement or missing
  referenced artifact emits bundle-wide sorted
  `embedded_receipt_claim_mismatch` and makes both affected and unrelated
  obligations `ineligible` (tested with a multi-obligation bundle).
- Read-only adapter entry point `reviewReadyEvidenceBundle` in
  `src/adapters/evidence/bundle-io.ts` reusing the bounded bundle inspection/
  containment/current parsing path; read-only composition
  `scripts/lib/evidence-review-ready.mjs` and thin
  `scripts/evidence-review-ready.mjs` with exact
  `--bundle <path> [--current <file>] [--json] [--help]` contract, exact
  `0/1/2` exits (exit-2 usage/read/malformed-current with no projection vs
  exit-1 missing/malformed manifest/invalid artifacts in an existing bundle),
  strict read-only behavior and no store/model/network/implicit observation.
- Deterministic JSON/Markdown with exact invalidation vocabulary/conditions,
  required-vs-informational manifest unknown predicate, result/disposition
  priority/mapping, conservative-rerun fact, subject/input dependency digests/
  coverage, declared provenance/authentication none, policy/tool/config
  identity, trust basis, sorted artifact references, unknown coverage/
  omissions/lineage and sanitized untrusted text; no aggregate score/pass-rate/
  green/approved/allow/decision/merge-permission field.
- Reproducible Python 3 stdlib external-side template
  `docs/guides/examples/evidence-external-consumer.py` (public bundle/manifest
  + CLI JSON contracts only; no internal imports/storage coupling; only
  `deny`/`incomplete`/`not-approved` outcomes), run on a fresh throwaway
  `git archive` copy of the pinned `twlabs/sas-to-dbx-accelerator` snapshot
  `3c3e68df794700385c68cf2f031aa033e9da47b9` via a temp-only `Justfile`
  `peritia-review` recipe: clean `not-approved`, stale `incomplete`, tampered
  `deny`; real external checkout status/HEAD/profile digest unchanged, no
  `.peritia/evidence` store created, temp copy removed. This is a temp-only
  read-only model-free invocation, not a committed external-repo change, not
  live Ordito/`#105` native integration and not a paid/model run.
- Frozen synthetic golden fixture
  `contracts/evidence/fixtures/review-ready-cross-repo.json` (23,967 bytes;
  reconstructed bundle verified exact projection facts and JSON/canonical
  digests; golden projection 13,189 characters / 13,197 UTF-8 bytes JSON and
  9,032 characters / 9,042 UTF-8 bytes Markdown) and full model-free matrices in
  `scripts/lib/evidence-review-ready.test.mjs` (11 tests) and
  `scripts/lib/evidence-bundle.test.mjs` (16 tests), including producer/trust
  failure, all outcomes/dispositions/results, claim mismatch, changed
  unrelated/transitive/missing coverage/policy/tamper/missing receipt/
  tool-version/unsupported/no-current/partial-current/malformed/usage/help/
  read-only/sanitization/external-consumer/static boundary cases.
- Docs/contract/CLI/lifecycle/release-archive/threat-model/architecture/diagram
  /analysis current status lines, release archive allowlists/rationale and
  mechanical baseline test updates, and `docs/evals/evidence-review-ready.md`
  with exact model-free commands/results, measured sizes/costs/latency vs full
  `evidence context` JSON (healthy bundle 4 files/10,368 bytes; inspect CLI
  JSON 6,331 B; review-ready JSON 12,761 characters / 12,769 UTF-8 bytes,
  Markdown 8,715 characters / 8,725 UTF-8 bytes; context JSON 3,736 B; export
  median 77.857 ms; inspect median 0.641 ms; review-ready median 1.256 ms;
  context median 1.636 ms; #116-style host/versions/repetitions/single-run
  limits; observed-vs-unobserved and residual trust boundary).

Review remediation (fix commit): recorded-input comparison entries
(`state: "unknown"`, recorded digest retained) and manifest/receipt producer
arrays are now populated even when current facts are absent (golden/healthy
absent-current tests added); required-unknown classification is restricted to
the exact closed predicate (projected obligation refs, obligation predicates,
required packet check IDs, emitted `required-check:<id>` refs) with
`predicate:<id>`/bare caller-only ids proven informational; measurements were
re-run on the fixed tree and updated above.

Verification run from the worktree root (model-free, `$0`, 0 tokens):

- `node --test scripts/lib/evidence-review-ready.test.mjs` -> exit 0, 11 tests,
  11 pass, 0 fail.
- `node --test scripts/lib/evidence-bundle.test.mjs` -> exit 0, 16 tests, 16
  pass, 0 fail (detailed-facts contract + preserved existing inspection
  output/digest).
- `node --test scripts/lib/release-archive.test.mjs` -> exit 0, 16 tests, 16
  pass, 0 fail.
- `node --test scripts/lib/evidence-contract-typed.test.mjs
  scripts/lib/assurance-domain-typed.test.mjs
  scripts/lib/typescript-migration-rules.test.mjs` -> exit 0, 27 tests, 27 pass,
  0 fail (frozen-hash/count mechanical baseline updates only).
- `npx tsc --noEmit` -> exit 0 (TypeScript 7.0.2: no errors).
- `npm run --silent lint:code` -> exit 0 (`85 findings across 54 files match 85
  explicit baseline entries; 0 new, 0 stale`).
- `npm run --silent boundaries` -> exit 0 (185 modules, 594 dependencies, 0
  violations).
- `npm run --silent security:deps` -> exit 0 (1 runtime package, 296 dev-only,
  1 install-script entry; 0 errors).
- `node scripts/check-docs-assurance.mjs` -> exit 0 (7 documents, 2 SVG
  diagrams, 7 Mermaid blocks, 3 external links advisory, 0 errors/warnings).
- `node scripts/check-catalog.mjs` -> exit 0 (20 checks, 4 profiles, 8
  intentional differences, 0 errors/warnings).
- `node scripts/check-evidence.mjs` -> exit 0 (6 documents, 0 errors/warnings).
- `node scripts/validate-skills.mjs --root skills` -> exit 0 (18 SKILL.md, all
  clear).
- `npm run --silent selftest` -> exit 0 (full model-free suite incl. new
  evidence-review-ready test; 90 bootstrap, 7 rust-luminary, 4 staleness, 11
  typed tests and sensor parity 2/2 fixtures pass).
- `node scripts/spec-check.mjs --spec
  docs/specs/active/SPEC-0225-external-consumer-bundle-round-trip-and-review-ready-projection.md
  --base 8685e3ffb3a80d144816aa93c9f78a363ceb5e75` -> exit 0 (`contract holds`
  on the committed declared-file diff; see final commit).

Limits: no live Ordito/`#105` native integration, committed external-repo
change, live CI workflow, Linux/Windows behavior, large-bundle/p95/memory,
PKI/signature/encryption/sandbox/DLP guarantee, trust uplift, eligibility/
approval or merge authority is claimed; bundle/current inputs remain same-user
mutable and unauthenticated; `#119` EV3 remains open until this slice is
delivered, verified and human-merged, and separate closure bookkeeping updates
`docs/README.md`/milestone status.
