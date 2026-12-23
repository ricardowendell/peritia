# DDD ownership, public-interface, authority-effect and quality reconciliation

Status: **read-only reconciliation and observed-status analysis** for `SPEC-0227`
(`V2.33.0` Phase 1B, issues `#106`/`#121`, `TASK-204` folded into this slice).
This page reconciles the evidence/verification/assurance/supporting context map
with the **actual owners**, accepted glossary vocabulary, public interfaces,
preconditions/postconditions, authority/effect boundaries and observed
quality-attribute/readiness status at pinned revision
`2fa90983b5fa5354de8c771c60b23fb42f3d5e3c` (`2fa9098`). It changes no
production code, schema, contract, fixture, dependency, CI, policy, authority,
ADR status, glossary, diagram or historical record, and publishes **no new
normative architecture rules or diagrams**.

- **Every item below is labelled Actual or Proposed.** *Actual* means present
  and observed in the checkout at `2fa9098`; *Proposed* means named in accepted
  planning/assessment material or a queued/human-gated direction but not
  delivered or authorized by this slice.
- **Phase 1A cross-reference:**
  [`docs/analysis/architecture/contract-semantic-refresh.md`](contract-semantic-refresh.md)
  (current facts and tiered schema/strict-type target matrix) and
  [`docs/evals/contract-semantic-refresh.md`](../../evals/contract-semantic-refresh.md).
  The Phase 1A tiered schema/strict-type matrix and the companion
  [`typescript-target-proposal.md`](typescript-target-proposal.md) are
  **non-preempting proposals for separate human gates**, with the same
  deferral list and no conflicting deferral lists (§7).
- **Companion evidence (commands, observed counts, gates, limits):**
  [`docs/evals/architecture-governance-refresh.md`](../../evals/architecture-governance-refresh.md).
- **Limits:** static, single-host model-free observation at `2fa9098`; no live
  CI/Linux/Windows run, no paid/model/network draw, no production-readiness
  declaration, no semantic-cohesion/coverage/mutation measurement. Historical
  analyses (`docs/analysis/evidence/domain-context-map.md` at `14c1cf4`,
  `docs/analysis/architecture/quality-attributes-and-readiness.md` at
  `e261935`) keep their recorded facts and are not rewritten; current observed
  status is recorded here and in the evidence page.

## 1. Context map reconciled to actual owners (Actual vs Proposed)

The analytical headings **Intent**, **Verification**, **Evidence** and
**Assurance** remain navigation labels only, as recorded in
[`domain-context-map.md`](../evidence/domain-context-map.md) lines 25–31; they
are **not accepted glossary terms or a new domain model**. The context map's
historical observations at `14c1cf4` are preserved; the current owners below
include the typed modules delivered after that snapshot (e.g.
`SPEC-0198`–`SPEC-0202`, `SPEC-0208`, `SPEC-0223`–`SPEC-0225`).

| Context | Actual owners/artifacts at `2fa9098` | Actual public interfaces (examples) | Actual consumers | Accepted vocabulary / authority-effect boundary | Proposed (not delivered / human-gated) |
| --- | --- | --- | --- | --- | --- |
| **Intent** (analytical heading) | Authored Markdown specs/prompts/decisions/glossary; `src/kernel/contracts/markdown.ts` (`parseFrontmatter` 23, `section` 71, `asListForCorpus` 81); pure `scripts/lib/spec-contract.mjs` (`projectSpecContract` 362, `evaluateSpecReadiness` 419), `implementation-contract.mjs` (`projectImplementationContract` 179), `decision-frontier.mjs` (`validateDecisionFrontier` 128, `applyFrontierToReadiness` 279), `decision-integrity.mjs` (`validateDecisionRecord` 61, `parseGlossary` 160, `validateGlossaryDocument` 206, `planAdrRecording` 304), `domain-projection.mjs` (`validateDomainMarkdown` 128, `projectGlossaryTerms` 200), `decision-contract.mjs`, `correction-proposal.mjs`, `decision-replay.mjs` (`REPLAY_ENABLED = false` 21); consumer CLIs `scripts/{spec-contract,implementation-contract,decision-frontier,domain-projection,adr-transaction,check-decision-*,check-correction-corpus}.mjs` and `bin/peritia.mjs` | `projectSpecContract`, `evaluateSpecReadiness`, `projectImplementationContract`, `stampContractSha`, `validateDecisionFrontier`, `projectUnresolvedQuestions`, `applyFrontierToReadiness`, `validateDecisionRecord`, `validateGlossaryTerm`, `parseGlossary`, `validateGlossaryDocument`, `planAdrRecording`, `validateDomainItem`, `validateDomainMarkdown`, `projectGlossaryTerms`, `render*`; CLI exits/findings only | `bin/peritia.mjs` (`spec contract/frontier/project`, `implementation contract`), skills (`groom-backlog`, `find-blind-spots`, `record-decision`, `write-implementation-prompt`, `implement-from-prompt`) via docs/optional helpers, tests, docs/evals pages | Markdown/frontmatter authoritative (`ADR-0005`; `contract-semantic-refresh.md` F8–F12); pure projections/validators; no schema/status flip/approval; frontier persistence only when justified (`ADR-0006`); candidates/hypotheses never project; `DecisionRecord`/glossary/ADR terms preserved (`docs/glossary.md` 315–358); replay disabled by default; decisions remain human authority | Strict-TS runtime contracts for SpecContract/implementation/decision/domain families per Phase 1A Tier 2 proposals; schema/type policy is a separate human gate; no Intent schema/policy layer exists here |
| **Verification** | Pure review gate `src/capabilities/evidence/review-gate.ts` (`validatePacket` 195, `validateFindings` 307, `validateVerdict` 381, `evaluateReviewGate` 507, `evaluateEnforcedReviewBoundary` 1569); git/fs collector adapter `src/adapters/evidence/git-observation.ts` (`collectReviewPacket` 1073, `normalizeCheckDescriptors` 854, `reviewPolicyDigest` 858, `runGitCommand` 187); legacy wrappers `scripts/lib/review-gate.mjs` (25 lines), `scripts/lib/review-collector.mjs` (28 lines); run-check bridge `scripts/lib/evidence-adapter.mjs` (`receiptForRunCheck` 39, `PRODUCER` 11, `SCHEMA_VERSION` 13); implementation receipt typed module `src/capabilities/evidence/implementation-receipt.ts` (`projectImplementationReceipt` 1301) + `scripts/lib/implementation-receipt.mjs` injection wrapper; `src/capabilities/evidence/tdd-signature.ts` + `scripts/lib/tdd-signature.mjs`; eval-lab run checks `scripts/lib/evals/runcheck.mjs`, `scripts/check-eval-run.mjs`; `scripts/check-evidence.mjs` + `scripts/lib/evals/evidence.mjs` | `validatePacket`, `validateFindings`, `validateVerdict`, `evaluateReviewGate`, `evaluateEnforcedReviewBoundary`, `collectReviewPacket`, `receiptForRunCheck`, `projectImplementationReceipt`, `signature`, `classifyPath`, `checkRun`/citation checks; CLIs `scripts/review-packet.mjs`, `scripts/check-review-gate.mjs`, `scripts/run-review-enforcement-e3.mjs` | Review/reviewer skills (`review-code`, `implement-from-prompt` optional helpers), `bin/peritia.mjs` `review packet|gate`, `scripts/check-eval-run.mjs`, `scripts/check-evidence.mjs`, tests and evidence pages | `ReviewPacket`/`ReviewFinding`/`ReviewVerdict`/`ReviewGateDecision`/`Enforcement boundary`/`Producer provenance`/`Effect class`/`Semantic support`/`Review exception` (`docs/glossary.md` 35–129); pure assessment is distinct from explicit enforced boundary (`ADR-0009`); collector reads git/fs and runs caller-authorized descriptors with `shell:false`/bounded output; `effect_class` is disclosure, not a sandbox; packet claims never authority; assessment never merge/approval; implementation receipt is advisory, not a gate (`ADR-0009`; `contract-semantic-refresh.md` F3–F4) | Remaining catalog/CLI/harness untyped; schema/strict-type Review/Implementation slices and `#121` semantic projection/closure are proposed and separately groomed; no schema/authority change here |
| **Evidence** | Published schemas `contracts/evidence/evidence.schema.json` (JSON Schema 2020-12, v1.0.0) and `contracts/evidence/bundle.schema.json` (v1.0.0); `contracts/evidence/README.md` + fixtures; pure `src/capabilities/evidence/contract.ts` (458 lines; `validateReceiptStructure` and constants) and `eligibility.ts` (648 lines; `validateReceipt` 63, `evaluateGate` 177, `regradeEligibility` 385, `createReceiptHandover` 542, `classifyProducerProvenance` 599, `classifyReceiptProvenance` 620) behind `scripts/lib/evidence-contract.mjs` (35 lines); pure store contract `src/capabilities/evidence/store.ts` (2,269 lines; `STORE_CONTRACT_VERSION` 12, layout paths 16–27, `validateStoreRelativePath` 89, `classifySubjectObservationPath` 770, `planGitignoreUpdate` 2108) + explicit adapter `src/adapters/evidence/store-io.ts` (3,852 lines; `observeProjectRoot` 567, `putRecord` 1738, `publishReviewPacket` 3430, `loadStoredReviewPacket` 3654, `planCleanup` 2338, `applyCleanupPlan` 2423) behind `scripts/lib/evidence-store-io.mjs` (31 lines); pure read-only query barrel `src/capabilities/evidence/context.ts` (62 lines) over eight `context/*` modules (`contract.ts` versions 7–15; `projections.ts` 212–543; `render.ts` 8/120/352) + `scripts/lib/evidence-context.mjs` (870 lines; `queryEvidence` 850) + `scripts/evidence-context.mjs`; pure `bundle.ts` (3,650 lines; `BUNDLE_CONTRACT_VERSION` 31, `validateBundleManifest` 1079) + `assurance-projection.ts` (849 lines; `buildAssuranceProjection` 717) + `review-ready.ts` (1,127 lines; `buildReviewReadyProjection` 741) + adapter `bundle-io.ts` (2,047 lines; `exportEvidenceBundle` 545, `inspectEvidenceBundle` 2005, `reviewReadyEvidenceBundle` 2026); layout `.peritia/evidence` (`store.ts` 18) | Named exports above; query verbs `evidence status|list|show|explain|pending|context`; export/inspect-bundle; read-only assurance/review-ready scripts; `EvidenceReceipt` schema/structure/eligibility/gate functions; no CLI verb for assurance/review-ready | `bin/peritia.mjs`, `scripts/evidence-bundle.mjs`, `scripts/evidence-assurance.mjs`, `scripts/evidence-review-ready.mjs`, `scripts/check-eval-run.mjs`, review/implementation consumers, `scripts/lib/evidence-store-io.mjs`, tests/docs; `review-collector` imports `store.classifySubjectObservationPath`; `evidence-bundle`/`store-io` cross-check | `Evidence receipt`, `Subject`, `Observation`, `Predicate result`, `Producer`, `Producer provenance`, `Execution identity`, `Grading identity`, `Derived grading`, `Gate`, `Evidence eligibility`, `Review exception` (`docs/glossary.md` 9–122); structural validity never establishes trust/authority/current eligibility (`ADR-0002`, `ADR-0009`, `ADR-0010`); pure modules perform no fs/process/network/clock/randomness/model access; store/adapters are same-user mutable, no PKI/encryption/sandbox; queries are read-only `query_only: true`/data-only; export writes only explicit new allowlisted output; persistence never uplifts trust | `#119` import/archive/live external-native integration remains proposed/unverified; formal schema/strict-TS tiers are Phase 1A proposals and Type-2 store/query schema is not adopted; no APSD interchange schema/fields; no new store/database/CAS/graph engine |
| **Assurance** (analytical heading; several surfaces) | Pure review gate + implementation receipt (above) and read-only evidence query layer (`context/*`, `evidence-context.mjs`) provide assessment/closeout/assurance-facing queries (`query_only: true`); read-only checks `scripts/lib/docs-assurance.mjs` (SCOPED_DOCS 19–27; historical exemptions 29–33; required IDs 49), `capability-transparency.mjs` (`checkTransparency` 636), `check-catalog.mjs` (20 checks/4 profiles/8 differences), `scripts/lib/evals/evidence.mjs` + `scripts/check-evidence.mjs`, `scripts/check-sensor-parity.mjs`; CLIs `scripts/check-docs-assurance.mjs`, `scripts/check-capability-transparency.mjs`, `scripts/check-catalog.mjs` | `evaluateReviewGate`/`evaluateEnforcedReviewBoundary`; `projectImplementationReceipt`; `queryEvidence`/`renderEvidenceQuery`; `checkDocsAssurance`, `checkTransparency`, `validateCatalog`, `checkDocuments`; exit codes/findings only | Reviewers/implementers/maintainers, docs/CI/package/pre-commit gates, skills, tests | No merge/approval authority; validators/projections report findings/assessment data only; docs-assurance `SCOPED_DOCS` is the 7 canonical documents including `docs/analysis/profiles/activation.md` (`scripts/lib/docs-assurance.mjs:19-27`) and `HISTORICAL_EXEMPT` covers `docs/specs/**`, `runs/**`, `docs/evals/**` (`:29-33`); the two new `docs/analysis/architecture/*.md` pages are outside docs-assurance scope and are not exempt; no trust uplift or policy layer (`docs/architecture.md` rules 8; `ADR-0009`) | No new generic assurance layer/schema/check harness; `#121` semantic projection/closure is a separate proposed slice; check-harness retain/defer is a human gate |
| **Supporting: profiles and activation** | Pure `src/capabilities/profiles/{model,resolver,builtins,discovery,first-run}.ts` (`PROFILE_VERSION = 1`/`PROFILE_PATH` model.ts 13–14; `parseProfile` 307; `resolveCapabilityProfile` 312; `applyCapabilityPlan` 946; `discoverCapabilities` 434; `buildFirstRunProfile` 168; `projectDoctor` 474); ten pure strict-TS modules under `src/capabilities/profiles/activation/` re-exported by 178-line `activation.ts` barrel (97 exports = 45 runtime + 52 types); six typed effect adapters `src/adapters/activation/{executor,filesystem,lock,observation,recovery,state-store}.ts` behind 28-line `scripts/lib/activation-io.mjs` (10 exports); CLIs `scripts/{profile-init,project-doctor,capability-profile,capability-discovery,activation-apply,activation-rollback}.mjs`; tracked `.peritia/profile.json` vs operational `.peritia/activation/{backup,receipt,journal}.json` + lock | `parseProfile`, `resolveCapabilityProfile`, `applyCapabilityPlan`, `discoverCapabilities`, `listCapabilities`/`showCapability`/`doctorCapabilities`, `buildFirstRunProfile`, `projectDoctor`; activation barrel 97 exports; facade `readActivationObservation`, `acquireActivationLock`/`releaseActivationLock`, `runActivationApply`/`runActivationRollback`, `formatApplyText`/`formatRollbackText`, `resolveCreatedAt`, error classes | `bin/peritia.mjs` `init`, `doctor`, `capability list|show|doctor`, `activation plan|apply|rollback`; profile/activation scripts; `evidence-store-io.mjs`/`src/adapters/evidence/store-io.ts` path classification; `review-collector` subject exclusion; tests/docs | `Capability profile`, `Activation`, `Preimage`, `Approval`, `Apply receipt`, `Capability`, `Readiness` (`docs/glossary.md` 198–254, 133–171); pure modules no ambient effects; adapters own bounded project-local effects (`.opencode/skills`, `.github/skills`, `.claude/skills`, `.peritia/activation/*`, lock) with realpath/lstat/temp+rename/symlink refusal; apply requires exact plan digest + `--yes`; rollback refuses drift; activation grants visibility only, never gate waiver/global config; no storage sharing with evidence (`ADR-0010`; `SPEC-0198`/`SPEC-0199` Results) | Remaining wrapper/facade retirement or schema/strict-type accessor props are proposed/human-gated; no formal JSON Schema exists for activation artifacts; no shared storage/transaction logic with evidence; no new adapter layer |
| **Supporting: exploration/evaluation lab** | Pure `src/capabilities/exploration/experiment-contract.ts` (987 lines; `validateExperimentContract` 201, `renderExperimentContract` 959) + `scripts/experiment-contract.mjs`; `scripts/eval.mjs`; isolated `scripts/lib/evals/*.mjs` (24 non-test, 26 test); `evals/` corpus (514 files: 17 `cases.md`, 493 fixtures); local `~/.local/share/opencode/evals/runs/*` host state; `scripts/lib/eval-economics.mjs`, `scripts/audit-eval-economics.mjs`, `scripts/check-eval-run.mjs`, `scripts/check-evidence.mjs` | `validateExperimentContract`/`renderExperimentContract`; eval runner/check/report; runcheck/citation checks; `evidence-adapter` bridge (`runcheck@1.0.0`) | Experiment-contract CLI, eval CLI/local runs, `check-eval-run`, `check-evidence`, docs/evals coverage/matrices, tests; experiment contract is not wired into runner/store/`bin/peritia.mjs` | `Exploratory activity`, `Exploration disposition`, `Predicate result`, `Producer`, `Observation` (`docs/glossary.md` 265–271, 20–33); experiment verifier is pure structural E0 (`scientific_validity: "not_assessed"`); eval harness frozen by `docs/pipeline.md`; local run artifacts untrusted; paid/model commands explicit and isolated; `eval-economics` has two recorded lab debt edges; no model/network in checks | Lab strict-TS conversion is deferred behind harness human gate; `#121` sem projection/closure and StyleSeed comparison are separately groomed; no new harness feature/assertion/store schema or paid draw |
| **Supporting: pdlc run records (external provenance)** | `runs/README.md`; at `2fa9098` 75 top-level files (74 JSON; 73 with external `schema_version: 1` plus one legacy cycle JSON) and 198 `runs/metrics/*.json` (schema_version 1); total 273 tracked `runs` files | External pdlc record format; no repository validator or code module exports | External pdlc harness/audit; `eval.mjs` names `runs` only as host-root leak-control exclusion; `audit-eval-economics.mjs` excludes pdlc metrics; no repository eval/evidence script consumes them as evidence | External process provenance, not eval-lab manifests and not `.peritia/evidence`; historical records never rewritten; no schema/authority claim (`docs/analysis/evidence/domain-context-map.md` §2.6; `contract-semantic-refresh.md` F16/F16b) | None proposed here; no migration into evidence store; any future consumer requires an approved contract (Tier 3 exception) |
| **Supporting: portable skills** | 18 `skills/*/SKILL.md` directories; 33 files under `skills/*/scripts/` (7 non-test `.mjs` helpers: 6 bootstrap + 1 rust-luminary; 10 `.test.mjs`; 10 Python files; 6 fixture JSON); optional helper references in `implement-from-prompt` and `review-code`; one reverse repo→skill import in `scripts/lib/implementation-receipt.mjs` → `bootstrap-operational.mjs` | Self-contained skill procedures/helpers; optional repository helper commands when present | Host-loaded skills; optional repository helpers (`review-packet`, `check-review-gate`, `implementation-contract`, `implementation-receipt`, `evidence-context`, `spec-contract`, `decision-frontier`) when present; manual/standalone fallback | `Engineering capability`, `Service category`, `Host`, `Capability profile` (`docs/glossary.md` 217–247); skills are self-contained, no repository imports, no assumption of checkout; the reverse import is explicit debt (`repo-runtime-no-skills`/`debt-implementation-receipt-bootstrap-operational`); skill guidance adds no authority or duplicate query model | `#70` native host adapters remain queued/proposed; no packaging change; skill-local scripts stay outside the strict-TS target (exception in companion proposal) |

### 1.1 Reconciliation notes against the historical context map

- **Actual now, formerly proposed in the `14c1cf4` map:** typed `review-gate.ts`,
  `contract.ts`/`eligibility.ts`, `implementation-receipt.ts`, `store.ts`,
  `context/*`, `store-io.ts`, `git-observation.ts`, activation pure/adapters and
  list above are actual at `2fa9098`; the `14c1cf4` map listed them as proposed
  (`domain-context-map.md` lines 75–82, 319; `docs/architecture.md` D4 lines
  186–262). This reconciliation does not edit that historical map; the current
  actual owners are recorded in §1 and §3.
- **Actual unchanged boundaries:** `domain-context-map.md` records no new
  policy/authority/schema and that the analytical headings are not glossary
  terms; this page preserves that boundary. No requirement/authorization model
  is invented here.
- **Proposed without delivery:** `#119` import/archive/live external-native
  integration, `#70` native host adapters, schema/strict-type target slices,
  `#121` semantic projection/closure, StyleSeed comparison and any ADR-0007
  evolution remain Proposed only; they are not counted as actual artifacts.

## 2. Preconditions, postconditions and public interfaces (Actual)

| Interface family / actual owner | Preconditions (caller-supplied) | Postconditions / observed behavior | Authority and effect boundary |
| --- | --- | --- | --- |
| **Evidence contract & eligibility** — `src/capabilities/evidence/contract.ts` (458 lines), `eligibility.ts` (648 lines), legacy re-export `scripts/lib/evidence-contract.mjs` (35 lines) | Valid receipt/structure input or caller context (`subject`, `policyDigest`, `inputs`, `trustedProducers`, `required`, `exceptions`, current facts); calendar-valid timestamps; known/unknown execution identity explicit | `validateReceiptStructure`/`validateReceipt` return structural/context findings; `evaluateGate` returns pure `allow|deny|incomplete|requires_approval` with reasons/reasons; `regradeEligibility` fails closed for missing/multiple parent or unknown identity; `createReceiptHandover` protected handover; provenance classification; duplicate predicate IDs rejected by runtime | Pure, deterministic (`node:crypto` hashing only); no fs/process/clock/randomness/model access in typed contract/eligibility; schema validity never establishes authenticity/trust/current eligibility; `trustedProducers` is compatibility configuration; protected handover is process-local `WeakMap` brand, not a signature; `ADR-0002`/`ADR-0009`/`contract-semantic-refresh.md` F1/F19 |
| **Review gate & enforced boundary** — `src/capabilities/evidence/review-gate.ts` (2,196 lines), wrapper `scripts/lib/review-gate.mjs` (25 lines) | `validatePacket`/findings/verdict over caller-supplied immutable artifacts; timestamps valid; gate options and caller authority/required checks/supplied current observations for enforced mode; protected handover where required | Validation findings + pure gate decision (`allow|deny|incomplete|requires_approval`, never overridden by semantic verdict); enforced boundary exits/decisions only from separately supplied current observations/authority, missing observation rejected/incomplete; no merge/approval/write | Pure assessment gate; enforced boundary consumes separately supplied current observations, exact authority and fresh handover; `--input` fixtures are assessment-only; assessment CLI exits 0/2 while enforced uses 0 allow, 1 non-allow, 2 invalid/read/observation; never grants merge/approval (`ADR-0009`; `contract-semantic-refresh.md` F3) |
| **Review collector adapter** — `src/adapters/evidence/git-observation.ts` (1,536 lines), wrapper `scripts/lib/review-collector.mjs` (28 lines) | Caller-authorized descriptors, repository root, base/head refs, bounded timeout/output; missing effect class defaults to explicit `unknown` | Builds `ReviewPacket` with digests/observations; git commands use fixed argv/`shell:false` with bounded output/timeout; effect class disclosed; no write/approval/trust uplift | Explicit fs/git observation effects with `child_process` confined to this module (`evidence-git-observation-effects`); not a sandbox; change-and-restore not detected; `shell:false` bounded execution is not isolation proof |
| **Evidence store contract & adapter** — `src/capabilities/evidence/store.ts` (2,269 lines), `src/adapters/evidence/store-io.ts` (3,852 lines), facade `scripts/lib/evidence-store-io.mjs` (31 lines), query `src/capabilities/evidence/context.ts` (62 lines + 8 context modules), `scripts/lib/evidence-context.mjs` (870 lines) | Caller supplies project root/records/current facts; store paths validated/contained; explicit authorization for publication/cleanup/migration/gitignore plans; read-only query inputs; optional caller-authorized `--store-publish` | Bounded read/list/query/explain/pending/context outputs with `query_only: true` and budgets/truncation; store adapter performs bounded fs operations with containment/immutability/no-clobber; read-time validation of versions/digests/integrity/lineage; cleanup/migration/gitignore only via explicit plans/explicit apply; no automatic GC | Pure contract/query modules have no ambient effects; adapter owns bounded project-local fs effects under `.peritia/evidence`; same-user mutable, no DB/CAS/index/daemon/encryption/PKI/sandbox; persistence never replaces fresh observation/uplifts trust; `ADR-0010`; `contract-semantic-refresh.md` F17 |
| **Bundle, assurance and review-ready projections** — `src/capabilities/evidence/bundle.ts` (3,650 lines), `assurance-projection.ts` (849 lines), `review-ready.ts` (1,127 lines), `src/adapters/evidence/bundle-io.ts` (2,047 lines), `scripts/lib/evidence-bundle.mjs`/`evidence-assurance.mjs`/`evidence-review-ready.mjs` | Caller supplies manifest/store artifacts, explicit output directory for export, current facts if supplied; read-only inspect/assurance/review-ready input; no untrusted symlink/traversal/secret-like content | Bundle manifest validation/projection, allowlisted exact-byte export with same-parent staged no-clobber publication, strictly read-only inspection; assurance/review-ready projections return assessment data with `query_only: true`/`enforce_eligible: false`/`authorization: none`; no approval/eligibility/trust uplift/execution/extraction | Pure capabilities plus explicit bounded effect adapter; export writes only explicit new output; no rehash/digest-domain change; `bundle-io` read functions never write/execute/follow untrusted symlinks; `ADR-0015`; `contract-semantic-refresh.md` F2/F18 |
| **Implementation receipt & contract** — `src/capabilities/evidence/implementation-receipt.ts` (1,999 lines), wrapper `scripts/lib/implementation-receipt.mjs` (31 lines, injects skill evaluator), `scripts/lib/implementation-contract.mjs` (369 lines) | Ready spec/contract/prompt + caller-supplied subject/policy/input/oracle/eligibility/test-run facts; explicit receipt context; TDD chronology evidence optional | Advisory `ImplementationReceipt` projection/validation/render with findings, criterion/obligation dispositions; no gate decision; `semantic_equivalence: "unknown"`, quality claim `not_claimed`; chronology evidence not a pass condition | Pure receipt module receives evaluator/signature by injection; wrapper preserves reverse-skill debt edge; contract projection is read-only/pure; receipt never approves or passes on fabricated/unknown claims; `ADR-0005`/`ADR-0009`; `contract-semantic-refresh.md` F4 |
| **Spec/decision/domain projections** — pure `scripts/lib/{spec-contract,implementation-contract,decision-frontier,decision-integrity,domain-projection,decision-contract,correction-proposal,decision-replay}.mjs`, kernel `src/kernel/contracts/markdown.ts` (85 lines) | Caller-supplied Markdown/frontmatter/corpus/JSON; replay off unless explicitly enabled; human-confirmed glossary/domain items only for projection | Deterministic projections/validators/readiness reports/findings; `evaluateSpecReadiness` returns findings only (`authorization: false` convention); `projectGlossaryTerms`/domain projections include confirmed items only; frontier persistence only when justified; replay copies recorded bodies as data | Pure, no filesystem/model/network/status write or approval; Markdown authoritative (`ADR-0005`, `ADR-0006`); `adr-transaction.mjs` is the explicit dry-run-default apply helper; human authority owns accepted ADR/glossary decisions; `contract-semantic-refresh.md` F8–F12 |
| **Profiles & activation** — `src/capabilities/profiles/{model,resolver,builtins,discovery,first-run,activation}.ts` (six pure/barrel modules; line counts recorded in the companion evidence page), ten pure activation modules, six typed adapters (4,737 lines total), facade `scripts/lib/activation-io.mjs` (28 lines), CLIs `scripts/{profile-init,project-doctor,capability-profile,capability-discovery,activation-apply,activation-rollback}.mjs` | Caller supplies project root/profile/skills index/observation facts; explicit activation plan digest + `--yes` + freshness/authority; containment and path-chain facts | Resolver/discovery/first-run pure plans/read-only projections; activation pure apply/rollback/plan/recovery/lock/ownership decisions; adapters observe project/skills/state, acquire cooperative lock, write journal/backup/receipt temp+fsync+rename, apply symlinks with revalidation, recover interrupted journal and refuse drift/conflicts/unknown; no global-root mutation; all 97 barrel exports/10 adapter exports preserved | Pure modules only `node:crypto` + pure capability/kernel imports (no fs/process/clock/network/model); adapters bounded to exact project-local host roots and `.peritia/activation/*`; explicit authority/plan digest; rollback/recovery fail closed; tracked `.peritia/profile.json` vs operational `.peritia/activation/*` (`ADR-0010`); `SPEC-0198`/`SPEC-0199` Results and §6 |
| **Exploration/eval** — `src/capabilities/exploration/experiment-contract.ts` (987 lines), `scripts/lib/evals/*.mjs` (24 non-test), `scripts/eval.mjs`, local eval runs | Experiment contract as `unknown` JSON object; eval commands explicit; local run artifacts are untrusted input until checked; paid/model commands only explicit | Pure structural validation result (`scientific_validity: "not_assessed"`) and renderer; eval runner/checks validate/report; eval-local runs outside repo; no store schema/version change; evidence-adapter maps `checkRun` output to receipt | Pure experiment verifier (no execution/writes/model); eval lab frozen and isolated (may import kernel only); checks read local store only, no model/network/write; paid draws not a CI gate (`docs/pipeline.md`; `contract-semantic-refresh.md` F5/F16/F20c) |
| **CLI / entry points** — `bin/peritia.mjs` (942 lines), `src/cli/**` (6 files, 1,079 lines), 53 top-level `scripts/*.mjs`, `src/kernel/contracts/markdown.ts` (85 lines) | argv/help/usage flags and valid existing script targets; typed Commander families parse/translate and delegate; capability/evidence handlers validate invocation | Wrapper-owned help/usage errors, unchanged argv/stdout/stderr/exit/signal forwarding; `src/cli` uses `exitOverride`/configured output without `process.exit`; errors exit usage code 2; no child start on wrapper error; frozen CLI contract/parity tests | `bin/peritia.mjs` contains no business rules/shell/flag rewriting/JSON envelope; `commander@15.1.0` imported only under `src/cli/**` (`cli-library-confinement`, `ADR-0011`); no domain/fs/process/trust policy in CLI parsers (`docs/architecture.md` rule 4; `contract-semantic-refresh.md` F20f) |
| **Assurance checks & portable skills** — docs/claims/catalog/citation checks (`docs-assurance.mjs`, `capability-transparency.mjs`, `check-catalog.mjs`, `evals/evidence.mjs`, `check-sensor-parity.mjs`); 18 portable skill dirs | Explicit document/catalog/claim/citation inputs; skill-local helpers only; optional repo helpers when present; manual fallback | Read-only findings/exit contracts; docs assurance validates 7 scoped docs + registry/diagrams/links; catalog validates 20 checks/4 profiles/8 differences; skills validate/index 18 `SKILL.md`; skill helpers self-contained | Checks report findings only, never approve/merge/write; no new authority; docs-assurance exemptions `docs/specs/**`, `runs/**`, `docs/evals/**`; skill-scripts-self-contained boundary; one reverse debt edge (`docs/architecture.md` rule 7; `contract-semantic-refresh.md` F13/F14/F20b) |

## 3. Quality-attribute scenarios and readiness gaps — observed status

**Observed status at `2fa9098` (model-free, single host):** `npm run typecheck`
exit 0 (no output); `npm run boundaries` 185 modules / 594 dependencies /
0 violations; full selftest exit 0 with 811 lib + 575 eval-lab + 90 bootstrap +
7 staleness + 4 rust-luminary + 11 typed = **1,498 passing tests**; docs
assurance 7 documents / 2 SVG / 7 Mermaid / 3 advisory external links / 0
errors / 0 warnings; catalog 20 checks / 4 profiles / 8 intentional differences;
code lint 85 findings across 54 files matching baseline (0 new/0 stale);
dependency baseline 1 runtime / 296 dev-only / 297 non-root / 1 install-script
entry / 0 errors; cap transparency 6 documents; check-evidence 6 documents /
0 errors / 0 warnings; validate-skills 18 clear; eval check 137 cases (135
runnable, 2 manual, 135 staged, no findings). Exact commands are in the
companion evidence page.

The status vocabulary is the existing one from
[`quality-attributes-and-readiness.md`](quality-attributes-and-readiness.md)
lines 21–24: **verified** (stated model-free measure on observed scope),
**partial** (some facets missing/historical/static), **unknown** (unmeasured),
**unsupported** (explicitly not supported). That page is a historical `e261935`
reconciliation; statuses below are the observed status at `2fa9098`, with
`quality-attributes-and-readiness.md` named as prior evidence.

| ID / scenario | Observed status at `2fa9098` | Actual evidence / gap (Proposed next step is human-gated) |
| --- | --- | --- |
| REL-1 apply/repeat/drift/rollback | **partial** | Activation characterization 8/8, decomposition 4/4, parity 8/8 and activation 48/48 pass locally; frozen characterization fixture hashes stable; no power-loss/cross-platform proof (prior: `quality-attributes-and-readiness.md` line 30; `docs/evals/activation-*.md`). |
| REL-2 interruption and recovery | **partial** | Local suite includes SIGKILL/interruption/recovery tests (`activation-adapter-parity.test.mjs`, 8/8); no OS crash/power-loss simulation. |
| REL-3 cooperative locking | **partial** | Activation/characterization fixtures cover lock refusal and real concurrent-holder subprocess cases; no distributed/NFS/cross-user guarantee. |
| REL-4 arbitrary power loss / hostile race | **unknown** | Residual final-instant race/filesystem limits remain in `docs/security/threat-model.md`; no crash model/kernel guarantee; investigate only under an approved design. |
| PORT-1 standalone skill | **partial** | Prior local consumer smoke 17/17; current slice did not re-run release:check; actual host installs/external consumers unobserved. |
| PORT-2 native TypeScript | **partial** | Local `npm run typecheck` clean; Node 24 typed tests 11/11 and full selftest pass on macOS; Linux/Windows runtime unobserved. |
| PORT-3 Linux | **unknown** | Workflow statically configures `ubuntu-24.04`/Node 24; no live Linux run observed here; static YAML is not a run. |
| PORT-4 Windows | **unsupported** | No Windows support decision or test; separate design/decision required. |
| COMP-1 CLI contract | **partial** | Frozen CLI contract and CLI tests pass within full lib suite; live external commands/signal branches not all observed. |
| COMP-2 frozen contracts | **partial** | Contract/schema parity fixtures and typed decomposition tests pass; synthetic fixtures do not establish real consumer outcomes. |
| COMP-3 archive and smoke | **partial** | Prior candidate archive/smoke recorded at `e261935` (703,565 bytes/269 manifest/270 tar/17 checks); not re-run at `2fa9098`; unsigned, no live publication/cross-platform identity. |
| COMP-4 live host integration | **unknown** | No live OpenCode/Copilot CLI/Claude Code installation observed. |
| MAIN-1 boundaries and types | **partial** | Observed 185/594/0 boundaries, 0 cycles, 13 strict rules, typecheck clean; runtime-value purity beyond import rules and design cohesion remain review-checked. |
| MAIN-2 discovery and tests | **partial** | Full selftest 1,498 pass (including both standalone suites and quoted typed glob); no coverage floor/mutation guarantee; local not live CI. |
| MAIN-3 docs and diagrams | **partial** | Docs assurance 7 docs/2 SVG/7 Mermaid/0 errors/0 warnings; scope limited; external links advisory/not fetched; live rendering unobserved. |
| MAIN-4 change coupling | **partial** | Activation decomposed (10 pure modules/6 adapters/barrels) and evidence context decomposed (8 modules/barrel) behind compatibility paths; characterization is not cohesion measurement; further work needs approved slice. |
| MAIN-5 dependency confinement | **partial** | Static boundaries and current dependency baseline pass; Commander runtime closure policy remains measured historically (9 files); metadata/closure is not a vulnerability scan. |
| SEC-1 trust boundaries | **partial** | Contract/fixture tests and threat model cover stated authority boundaries; no PKI/sandbox; caller authority remains accountable assertion; same-user risks remain. |
| SEC-2 path races | **partial** | Activation fixtures exercise path checks/recovery; final-instant TOCTOU/power-loss/other-platform limits remain. |
| SEC-3 supply chain | **partial** | Observed dependency baseline 1 runtime/296 dev-only/297 non-root/1 install-script/0 errors; no advisory-clean/SBOM/authenticity claim; reviews/admin actions human. |
| SEC-4 workflow security | **partial** | Static workflow/security fixtures pass; no live run/branch protection/ruleset/scanner/account verification. |
| SEC-5 artifact authenticity | **unsupported** | Manifest/checksum integrity only; archive unsigned; no PKI/attestation. |
| LAT-1 CLI startup | **partial** | Prior preview evidence/historical samples only; no current threshold or cross-host claim. |
| LAT-2 verification duration | **partial** | One local full selftest run passed 1,498 tests; no CI speed/performance guarantee or fresh timing table recorded in this slice. |
| LAT-3 activation latency | **partial** | Historical `quality-baselines.md` remains historical; no fresh activation timing run; budgets advisory. |
| LAT-4 Linux/Windows latency | **unknown** | No target-platform measurement; Linux unobserved; Windows unsupported. |

**Readiness gap reconciliation (Actual observed vs Proposed):**

| Area | Observed status at `2fa9098` | Current observed evidence | Remaining gap / Proposed status |
| --- | --- | --- | --- |
| Activation | **partial** | Barrel 178 lines; `activation-io.mjs` 28 lines; 10 pure modules; 6 adapters; activation tests 8/8 + 4/4 + 8/8 + 48/48; 97 barrel exports and 10 facade exports observed | No power-loss, hostile-race or Linux proof; preserve characterization; any further decomposition/schema work is Proposed/human-gated. |
| CI / quality | **partial** | Catalog 20/4/8; 185/594/0 boundaries; typecheck clean; local selftest 1,498 pass; Oxlint 85/54 baseline 0 new/stale; static Linux `static`/`tests`/`release` jobs feed fail-closed `validate` | No live CI/required-check/admin verification; Linux unobserved, Windows unsupported; coverage not enforced; live CI is a human/admin gate. |
| Security / supply chain | **partial** | Offline dependency baseline 0 errors; boundary/confinement tests pass; pinned Commander closure metadata | No scanner-clean claim, SBOM, PKI/signature, live workflow/admin verification; human review needed. |
| Docs / diagrams | **partial** | Docs assurance 7 docs/2 SVG/7 Mermaid/0 errors/warnings; existing D1–D8/BP registry unchanged | External links advisory; live rendering/broader portfolio unverified; this slice publishes no diagram/rule change. |
| Contributor / onboarding | **partial** | Contributor instructions and local model-free checks exist; preview smoke uses isolated fixtures historically | No external contributor trial, live host or fresh network clone observed. |
| Release / distribution | **partial** | Prior untagged `1.1.0-preview.1` candidate evidence at `e261935` (703,565 bytes/SHA-256 recorded there; smoke 17/17); not re-run here | No live tag/draft/publication/external migration outcome; unsigned; human-gated release actions. |
| Performance / measurement | **partial** | Historical quality-baseline/preview samples; current slice records no new timing benchmark | No full current activation re-baseline, thresholds or multi-host comparison; no performance claim. |
| `#102` external outcomes | **unknown** | No paid/model/network draw or external consumer trial in this slice | No outcome/superiority claim; separate approved/budgeted evaluation needed. |

This matrix is **not self-certification and not a production-readiness
declaration**; the same non-self-certification statement as
`quality-attributes-and-readiness.md` lines 15–19 applies.

## 4. Actual-versus-proposed dependency and ownership view

### 4.1 Actual dependency/ownership view at `2fa9098` (Actual; no new diagram)

The observed boundary graph has **185 modules, 594 dependencies, 0 violations,
0 cycles**. Repository production nodes are 176: 1 kernel, 35 capabilities,
10 adapters, 6 CLI, 1 `bin`, 53 top-level scripts, 39 `scripts/lib`, 24 eval
lab and 7 skill `.mjs`; the remaining 9 nodes are external/built-in
(`crypto`, `fs`, `os`, `path`, `url`, `child_process`, `zlib`, `node:sqlite`,
`node_modules/commander/index.js`). Actual ownership/direction facts:

- **Kernel:** `src/kernel/contracts/markdown.ts` only; imports no internal
  module (`kernel-inward-only`/`kernel-purity`).
- **Typed pure capabilities:** `src/capabilities/**` (35 non-test modules)
  import pure capabilities/`src/kernel/` and deterministic `node:crypto` only
  (`capability-purity`); no adapters/CLI/scripts/lab/skills/package deps.
- **Explicit effect adapters:** `src/adapters/**` (10 modules: 6 activation,
  4 evidence) import adapters/pure capabilities/kernel and explicit allowed
  built-ins; `child_process` is confined to
  `src/adapters/evidence/git-observation.ts`
  (`adapter-purity`/`evidence-git-observation-effects`).
- **Typed CLI:** `src/cli/**` (6 modules) is the only layer importing
  `commander` (`cli-library-confinement`); `bin/peritia.mjs` lazy-imports its
  entry and statically dispatches legacy `scripts/*.mjs` targets without shell.
- **Legacy runtime:** 117 production `.mjs` modules remain authoritative for
  unmigrated paths; 8 compatibility wrappers/facades (listed in the companion
  TypeScript proposal §4.1) sit over typed owners where extracted; 23 production
  `.mjs` files directly reference typed `.ts` modules (incl. `bin/peritia.mjs`
  lazy import).
- **Explicit debt edges (Actual, 4 edges/3 modules):**
  `scripts/lib/eval-economics.mjs` → `scripts/lib/evals/{cache,runcheck}.mjs`;
  `scripts/lib/review-enforcement-e3.mjs` → `scripts/lib/evals/verdict.mjs`;
  `scripts/lib/implementation-receipt.mjs` →
  `skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs`.
  All other boundaries are strict error rules (13 total, 10 general + 3 debt
  allowlists; `.dependency-cruiser.mjs`; `docs/architecture.md` D8).
- **Ownership by capability not file type (Actual):** evidence pure contracts/
  store/context/bundle/assurance/review-ready live in `src/capabilities/evidence`;
  profiles/activation in `src/capabilities/profiles`; exploration contract in
  `src/capabilities/exploration`; effects in `src/adapters/{activation,evidence}`;
  narrow kernel in `src/kernel`; unchanged legacy `scripts/lib` paths remain
  wrappers/compatibility or unmigrated modules.

### 4.2 Proposed dependency/ownership direction (Proposed only)

- **Proposed:** but not started/adopted by this spec: migrate remaining
  maintained pure `.mjs` slices into `src/capabilities/<capability>/`, shared
  effect slices into `src/adapters/` only where reuse justifies, CLI slices into
  `src/cli/` only where static dispatch outgrows the wrapper, keep old paths as
  thin wrappers until their retirement conditions, and keep the eval lab last
  behind a human harness gate (companion
  [`typescript-target-proposal.md`](typescript-target-proposal.md) §7–§10).
- **Proposed and not delivered:** `#119` import/archive/live external-native
  integration; `#70` native host adapters; the Phase 1A tiered schema/strict-TS
  matrix; `#121` pure semantic projection/affected-input closure; StyleSeed
  comparison; any ADR-0007 evolution. None adds a new layer, dependency,
  authority, schema, store or diagram in this slice.
- **No new normative architecture rule or diagram is published here;**
  [`docs/architecture.md`](../../architecture.md) D3/D4/D8 and
  [`docs/diagrams/README.md`](../../diagrams/README.md) remain unchanged.

## 5. Accepted glossary vocabulary mapping (Actual; no new terms)

The accepted vocabulary is [`docs/glossary.md`](../../glossary.md) (58
`**Term**:` entries, unchanged). No term is added, renamed or edited; no
candidate vocabulary is promoted. Actual expression/ownership:

| Accepted term (glossary lines) | Actual owner/expression at `2fa9098` | Status |
| --- | --- | --- |
| Evidence receipt (9–13) | `contracts/evidence/evidence.schema.json` v1.0.0; `src/capabilities/evidence/contract.ts`/`eligibility.ts`; `scripts/lib/evidence-contract.mjs` | Actual |
| Subject (15–18), Observation (20–23), Predicate result (25–28) | Receipt/packet/store shapes; `contract.ts`/`eligibility.ts`; `review-gate.ts`; `review-collector`/`git-observation.ts`; `context/*` projections; `store.ts` | Actual |
| Producer (30–33), Producer provenance (35–42) | `PRODUCER`/`SCHEMA_VERSION` declarations; `classifyProducerProvenance`/`createReceiptHandover` in `eligibility.ts`; protected WeakMap brand; no PKI | Actual |
| Execution identity / Grading identity (44–54), Derived grading (56–60) | Receipt identity types/closed keys in `contract.ts`; `regradeEligibility` in `eligibility.ts`; frozen fixtures | Actual |
| Gate (62–66), Enforcement boundary (68–75) | `evaluateGate` in `eligibility.ts`; `evaluateReviewGate`/`evaluateEnforcedReviewBoundary` in `review-gate.ts`; `check-review-gate.mjs --enforce`; caller authority | Actual |
| AcceptanceCriterion (77–81), Evidence eligibility (83–87), Obligation (282–287) | Spec/implementation/evidence contracts and projections; `spec-contract.mjs`; `implementation-contract.mjs`; `Evidence eligibility` distinct from regrade/eligibility fields (`contract-semantic-refresh.md` §5) | Actual |
| ReviewPacket (89–93), ReviewFinding (95–98), ReviewVerdict (100–103), ReviewGateDecision (105–109) | `review-gate.ts` validators/evaluators; `contracts/review/README.md`; collector produces packet; frozen fixtures/E3 | Actual |
| Semantic support (111–116), Review exception (118–122), Effect class (124–129) | Review coverage/exception matching in `review-gate.ts`; `EFFECT_CLASSES`/normalization in `git-observation.ts`; disclosure only, not sandbox | Actual |
| Capability (133–139), Provider (141–144), Requirement (151–154), Readiness (167–171) | Bootstrap skill/readiness model (`skills/bootstrap-project-harness/scripts/*`), not repository runtime profile terms | Actual (skill-local) |
| Preimage (198–201), Approval (203–206), Apply receipt (208–212) | Activation pure `activation/contracts/{backup,receipt,journal,lock}` + adapters; plan digest/`--yes`; CLI; no auto-approval; v1 wire kinds | Actual |
| Engineering capability (217–222), Service category (224–227), Host (229–233), Evidence maturity (235–239) | Product docs/skills/profiles; `handbook`/`docs/capabilities.md` claims and `capability-transparency.mjs`; 18 skills; `model.ts` hosts | Actual (docs/skills/profiles) |
| Capability profile (241–247), Activation (249–254) | `src/capabilities/profiles/*`, `src/adapters/activation/*`, `scripts/lib/activation-io.mjs`, `.peritia/profile.json`, `.peritia/activation/*`; `ADR-0010` | Actual |
| Exploratory activity (256–263), Exploration disposition (265–271) | `src/capabilities/exploration/experiment-contract.ts` modes/outcomes/dispositions; `scripts/experiment-contract.mjs`; docs/analysis/exploration | Actual |
| SpecContract (275–280), Task profile (289–294), SpecReadinessReport (296–300), OpenQuestionSet (302–308), Risk acceptance (310–313) | `spec-contract.mjs`, `decision-frontier.mjs`, `decision-integrity.mjs`; Markdown authority; `authorization: false`/findings-only | Actual |
| DecisionRecord (315–319), DecisionFrontier (321–326), Micro-decision (328–334), Conversation frontier (336–341), Candidate (343–347), Hypothesis (349–352), Glossary term (354–358) | `decision-integrity.mjs`, `adr-transaction.mjs`, `decision-frontier.mjs`, `correction-proposal.mjs`; accepted Markdown ADRs/glossary; candidates/hypotheses never accepted | Actual |
| Exact path scope (360–363), ImplementationContract (365–370), Implementation receipt (372–377) | `implementation-contract.mjs`, `implementation-receipt.ts` + wrapper, spec `files:` validation; advisory only | Actual |

**Vocabulary boundary:** the analytical headings **Intent**, **Verification**,
**Evidence**, **Assurance** are navigation labels only (as in
`domain-context-map.md` lines 25–31), not accepted glossary terms. The nine
mapping classifications and candidate roles in Phase 1A §5 remain hypotheses/
candidates only; no term is promoted by this reconciliation.

## 6. Activation decomposition gate (Actual; summary; full evidence in evidence page)

- **Actual pure modules:** ten strict-TS modules under
  `src/capabilities/profiles/activation/` (`model.ts`, `contracts/{backup,receipt,journal,lock}.ts`,
  `ownership.ts`, `apply-plan.ts`, `rollback-plan.ts`, `recovery.ts`,
  `safety-state.ts`) behind the 178-line compatibility barrel
  `src/capabilities/profiles/activation.ts`, preserving **97 exports = 45
  runtime + 52 types**; imports stay within pure capabilities/kernel plus
  `node:crypto`, no ambient effects/cycles.
- **Actual adapters/facade:** six strict-TS adapters under
  `src/adapters/activation/` (`executor.ts`, `filesystem.ts`, `lock.ts`,
  `observation.ts`, `recovery.ts`, `state-store.ts`, total 4,737 lines /
  156,151 bytes) behind the 28-line `scripts/lib/activation-io.mjs` facade
  preserving 10 existing runtime exports (2 errors + 8 functions) and
  async/error-class identity; no storage/transaction sharing with evidence.
- **Actual verification:** characterization test 8/8, domain-decomposition
  4/4, independent adapter-parity 8/8, activation 48/48 and focused
  first-run/CLI/release-archive 64/64 pass; frozen characterization fixture
  layout/hashes/wire snapshots retained; boundary rules `capability-purity`,
  `adapter-purity` and current 13-rule config keep positive/negative fixture
  evidence; recorded evidence pages
  `docs/analysis/architecture/activation-characterization.md`,
  `docs/evals/activation-characterization.md`,
  `docs/evals/activation-domain-decomposition.md`,
  `docs/evals/activation-adapter-migration.md` exist.
- **TASK-202 status:** **satisfied** by SPEC-0198/SPEC-0199 (its backlog task
  is marked Done with the recorded completion comment); residual conditions are
  verification limits and future human-gated work, not unmet scope — see the
  companion evidence page §"Activation gate verification" for exact residual
  list and no production edit/performance/security claim.

## 7. Pending human-gated decisions and non-preemption

This reconciliation is **non-preempting** with respect to
`docs/analysis/architecture/contract-semantic-refresh.md` (Phase 1A). Pending
human gates, none adopted/implemented here:

1. ADR-0007 evolution adoption (strict-TS target) — separate human gate; ADR
   remains accepted and unedited.
2. Schema/type policy — Phase 1A tiered matrix and any formal schema/type
   adoption remain separate human gates; no schema/type change here.
3. Check-harness retain/defer — harness freeze policy remains; no harness work.
4. Later migration — any strict-TS migration/wrapper retirement after approval.
5. Separately groomed slices — schema/strict-type (including Review then
   Implementation parity), pure `#121` semantic projection/affected-input
   closure, and separate StyleSeed comparison remain separately groomed and
   human-gated; none is adopted/implemented here.

**Deferral consistency:** the same deferred items apply to both Phase 1A and
this page: Biome/ESLint/formatter not adopted; property/mutation testing `#123`
and coverage/quota floors deferred; schema tooling `#108` remains no-adopt
(dev-only pilot only with separate human approval); no new runtime dependency/
build/bundler, new store/database/CAS/graph engine, generic check harness,
interchange schema/APSD repository change or paid/model/network draw. There are
no conflicting deferral lists.

## Related records

- [`docs/analysis/architecture/typescript-target-proposal.md`](typescript-target-proposal.md)
  — companion ADR-0007 evolution proposal/migration inventory (proposal only).
- [`docs/evals/architecture-governance-refresh.md`](../../evals/architecture-governance-refresh.md)
  — exact commands, observed results, versions and honest limits.
- [`docs/analysis/architecture/contract-semantic-refresh.md`](contract-semantic-refresh.md)
  and [`docs/evals/contract-semantic-refresh.md`](../../evals/contract-semantic-refresh.md)
  — Phase 1A inventory/tiered matrix/semantic delta (non-preempting).
- [`docs/analysis/evidence/domain-context-map.md`](../evidence/domain-context-map.md)
  and [`docs/evals/evidence-domain-map.md`](../../evals/evidence-domain-map.md)
  — historical context map at base `14c1cf4`.
- [`docs/analysis/architecture/quality-attributes-and-readiness.md`](quality-attributes-and-readiness.md)
  and [`docs/evals/readiness-reconciliation.md`](../../evals/readiness-reconciliation.md)
  — historical `e261935` quality/readiness reconciliation.
- [`docs/architecture.md`](../../architecture.md), [`docs/glossary.md`](../../glossary.md),
  [`docs/diagrams/README.md`](../../diagrams/README.md) — canonical
  architecture/glossary/diagram registry (unchanged).
- [`SPEC-0197`](../../specs/active/SPEC-0197-evidence-domain-context-map-and-ownership-inventory.md),
  [`SPEC-0198`](../../specs/active/SPEC-0198-activation-pure-strict-typescript-domain-decomposition.md),
  [`SPEC-0199`](../../specs/active/SPEC-0199-activation-typed-effect-adapters-and-independent-differential-oracle.md),
  [`SPEC-0204`](../../specs/active/SPEC-0204-architecture-minimal-d3-d4-d5-d6-d8-diagram-and-architecture-refresh.md),
  [`SPEC-0226`](../../specs/active/SPEC-0226-refreshed-contract-schema-inventory-semantic-delta-and-apsd-handoff.md).
