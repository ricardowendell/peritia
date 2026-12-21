# Quality attributes and production-readiness matrix

Status: **read-only reconciliation** for `V2.31.0`, issue #112, measured
against final candidate commit `e2619354d884e7d651481b0b7cd1b3e984486756`
(tree `dbdbdf89872da6e1459538994ea8f1750e340cb5`) on one macOS host
(2026-12-21). The earlier SPEC-0216 observation at `b680207` is historical after
the final `CHANGELOG.md` candidate edit.
The implementation changes documentation only. The earlier `V2.28.0`
assessment at `1430e91` remains historical:
[`architecture-assessment.md`](../../evals/architecture-assessment.md) and
[`engineering-assessment.md`](engineering-assessment.md). Commands, counts,
timings, corrections and limits for this reconciliation are in
[`readiness-reconciliation.md`](../../evals/readiness-reconciliation.md).

**Non-self-certification statement:** This matrix is not a checklist or a
production-readiness declaration. No cell is self-certified. Local model-free
checks do not prove semantic quality, security, external value or fitness for
production. Static configuration is not a live CI, GitHub administration or
release observation.

Status vocabulary: **verified** means the stated model-free measure on its
observed scope only; **partial** means some facets remain missing, historical
or static; **unknown** means unmeasured; **unsupported** means explicitly
not supported, not a test failure or pass.

## Quality-attribute scenarios

| ID / scenario | Evidence and observed scope | Status | Gap / next action |
| --- | --- | --- | --- |
| REL-1 apply/repeat/drift/rollback | Characterization, activation and CLI tests pass in the local suite; the historical five-step oracle is in the [prior assessment](../../evals/architecture-assessment.md). | partial | Preserve the oracle; no power-loss or cross-platform proof (activation). |
| REL-2 interruption and recovery | Local suite includes subprocess interruption and recovery tests. | partial | No OS crash or power-loss simulation (activation). |
| REL-3 cooperative locking | Local activation and characterization fixtures cover lock refusal and concurrency. | partial | No distributed, NFS or cross-user guarantee (activation). |
| REL-4 arbitrary power loss / hostile race | Residual final-instant race and filesystem limits remain documented in the [threat model](../../security/threat-model.md). | unknown | No crash model or kernel-level guarantee; investigate only under an approved design. |
| PORT-1 standalone skill | Local consumer smoke passes 17 checks, including copied and symlinked skill consumption. | partial | Actual host applications and external installation unobserved. |
| PORT-2 native TypeScript | Local `npm run --silent typecheck` exits 0; Node 24 tests pass. | partial | Linux runtime remains unobserved; Windows unsupported. |
| PORT-3 Linux | Workflow statically configures `ubuntu-24.04` and Node 24. | unknown | A human must observe a live Linux run; static YAML is not a run. |
| PORT-4 Windows | No Windows support decision or test. | unsupported | Separate design and support decision required. |
| COMP-1 CLI contract | Local full suite passes CLI contract and parity fixtures. | partial | Live external commands and signal/error branches are not all observed. |
| COMP-2 frozen contracts | Local suite passes contract and typed decomposition tests; evidence covers fixture scope. | partial | Synthetic fixtures do not establish real consumer outcomes. |
| COMP-3 archive and smoke | Final untagged candidate archive: 703,565 bytes, SHA-256 `819b6ef01981b8c9b883d1f1c6b9178f72c02f853fbb83d39fd87f789216096e`; 269 manifest/270 tar entries; smoke 17/17. | partial | Unsigned; no cross-platform identity, live publication or external consumer. |
| COMP-4 live host integration | No live OpenCode, Copilot CLI or Claude Code installation observed. | unknown | An approved live-host trial is needed. |
| MAIN-1 boundaries and types | Local graph: 175 modules, 567 dependencies, 0 violations; typecheck clean. | partial | Runtime purity and design cohesion still need review. |
| MAIN-2 discovery and tests | Local full selftest: 1,457 passed, including both standalone suites and `src/**/*.test.ts`; package selftest and static tests job wire them. | partial | No coverage floor or mutation guarantee; local results are not live CI. |
| MAIN-3 docs and diagrams | Docs assurance: 7 documents, 2 SVG, 7 Mermaid, 0 errors/warnings; 3 external links advisory. | partial | Scope is limited; no live render or fetched external-link check. |
| MAIN-4 change coupling | Activation and evidence context have been decomposed behind compatibility barrels; see [activation](../../evals/activation-domain-decomposition.md) and [evidence context](../../evals/evidence-context-decomposition.md). | partial | Characterization is not a cohesion measurement; further work needs an approved slice. |
| MAIN-5 dependency confinement | Static boundaries and local archive smoke pass; pinned Commander runtime closure has 9 files. | partial | Metadata and closure checks are not a vulnerability scan. |
| SEC-1 trust boundaries | Local contract/fixture tests and [threat model](../../security/threat-model.md) cover stated authority boundaries, including strict bound review authority and explicit evidence eligibility (SPEC-0218). | partial | No PKI or sandbox; caller authority remains an accountable assertion, not authentication; same-user risks remain. |
| SEC-2 path races | Local activation fixtures exercise path checks and recovery. | partial | Final-instant TOCTOU, power-loss and other-platform limits remain. |
| SEC-3 supply chain | Offline dependency baseline: 1 runtime, 296 dev-only, 297 non-root entries, 1 permitted install-script entry, 0 errors. | partial | No advisory-clean, SBOM or authenticity claim; review/admin actions require humans. |
| SEC-4 workflow security | Static workflow and security fixtures pass locally; Linux jobs and pinned actions are visible in YAML. | partial | No live run or branch protection, ruleset, scanner or account-setting verification. |
| SEC-5 artifact authenticity | Manifest and checksum provide integrity, not authentication. | unsupported | Archive unsigned; no PKI or attestation. |
| LAT-1 CLI startup | [Preview evidence](../../evals/preview-release-readiness.md) records current per-suite timing observations; its previous single-host CLI timing samples are historical (candidate `55d1491`). | partial | Descriptive only; no threshold or cross-host claim. |
| LAT-2 verification duration | Local full selftest 1,457 tests passed; observed suite durations and ~110.4 s wall time are in the reconciliation evidence. | partial | One host/run, no CI speed or performance guarantee. |
| LAT-3 activation latency | [Quality baseline](../../evals/quality-baselines.md) is historical, not a fresh activation timing run. | partial | A future approved protocol run is needed; budgets are advisory. |
| LAT-4 Linux/Windows latency | No target-platform measurement here. | unknown | Linux requires observation; Windows is unsupported. |

## Production-readiness matrix

| Area | Status | Current evidence | Gaps / next action |
| --- | --- | --- | --- |
| Activation | partial | Barrel `activation.ts` 178 lines; `activation-io.mjs` 28 lines; decomposed modules and local regression fixtures. | No power-loss, hostile-race or Linux proof; preserve characterization in future changes. |
| CI / quality | partial | 20 catalog checks, 4 profiles, 8 intentional differences; 175/567/0 boundaries; 1,457 local selftest cases pass. Static Linux `static`, `tests`, `release` jobs feed fail-closed `validate`. Oxlint has 85 baselined findings across 50 files, 0 new/stale. | No observed live CI or required-check/admin verification; no macOS runner (human declined it), Windows unsupported; coverage not enforced. |
| Security / supply chain | partial | Strict bound review authority/evidence eligibility tests and workflow-security fixtures pass; offline dependency baseline; pinned Commander closure and archive integrity checked. | No scanner-clean claim, SBOM, PKI or signature; admin protections and live workflows unverified; human review needed. |
| Docs / diagrams | partial | 7-document docs-assurance scope, 2 SVG/7 Mermaid, 0 errors/warnings. | External links advisory; live rendering and broader portfolio remain unverified. |
| Contributor / onboarding | partial | Contributor instructions and local model-free checks exist; preview smoke uses isolated fixtures. | No external contributor trial, live host or fresh network clone observed. |
| Release / distribution | partial | `1.1.0-preview.1` final local untagged candidate at C; 269 manifest/270 tar entries, 703,565 bytes and SHA-256 `819b6ef01981b8c9b883d1f1c6b9178f72c02f853fbb83d39fd87f789216096e`; smoke 17/17 and cleanup. See [refreshed preview evidence](../../evals/preview-release-readiness.md) and [human-gated runbook](../../guides/preview-release.md). | No live tag, draft, publication or external migration outcome; tagged artifact may differ; unsigned. Release actions require explicit human approval. |
| Performance / measurement | partial | Historical quality-baseline and preview samples; current local suite timing recorded. | No full current activation re-baseline, enforced thresholds or multi-host comparison. |
| #102 external outcomes | unknown | No paid/model draw or external consumer trial in this slice. | No outcome or superiority claim; a separate approved and budgeted evaluation is needed. |

Further changes, policy, administrative settings, release and merge decisions
remain human gates. Historical assessments and accepted decisions are not
rewritten by this reconciliation.
