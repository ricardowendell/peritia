# Peritia architecture

Status: normative for code organization in this repository, recorded by
`SPEC-0152` for `V2.12.0` (#90 ARCH1), extended by
[`ADR-0008`](decisions/ADR-0008-narrow-pure-kernel.md) for the narrow pure
kernel, by `SPEC-0223`/`ADR-0015` for the additive portable evidence bundle
contract and mixed read-only plus explicit-export evidence family, and by
`SPEC-0224` for the pure deterministic assurance projection module plus
read-only runtime script and documented bounded CI publishing exemplar, and by
`SPEC-0225` for the pure deterministic review-ready projection module, additive
detailed-facts helper, read-only projection adapter/script and temp-only
external-side consumer template (no new `peritia` CLI verb/option or contract
version), by `SPEC-0228` for the pure strict-TypeScript spec-contract
extraction behind its unchanged thin compatibility wrapper, by `SPEC-0230`
for the pure strict-TypeScript implementation-contract extraction behind its
unchanged thin compatibility wrapper plus the additive ImplementationReceipt
artifact types and published ImplementationContract/ImplementationReceipt
schemas, and by `SPEC-0231` for the pure read-only semantic projection and
conservative affected-input closure module over existing detailed bundle facts
(no new CLI, storage, schema family, graph engine, dependency or authority), and
by `SPEC-0234` for the pure strict-TypeScript DecisionFrontier extraction behind
its unchanged thin compatibility wrapper with exported domain types and no new
CLI, schema, version, dependency or authority, and by `SPEC-0235` for the pure
strict-TypeScript DomainProjection and shared glossary-helper extraction behind
its unchanged thin compatibility wrapper and delegation with exported domain
types and no new CLI, schema, version, dependency or authority, and by
`SPEC-0236` for the pure strict-TypeScript DecisionContract, CorrectionProposal
and decision replay extraction behind their unchanged thin compatibility
wrappers with exported domain types and no new CLI, schema, version, dependency,
authority, behavior or corpus change. [`docs/pipeline.md`](pipeline.md) remains
the process policy; [`docs/decisions/`](decisions/README.md) remains the record
of accepted decisions; `AGENTS.md` is the routing contract. This document says
where code belongs, which direction dependencies may point and where purity and
authority boundaries sit. It is a rule set for new and migrated code, not a
plan to reorganize the tree in one step. The post-foundation read-only
engineering assessment (`SPEC-0196`) is recorded in
[`engineering-assessment.md`](analysis/architecture/engineering-assessment.md)
and
[`quality-attributes-and-readiness.md`](analysis/architecture/quality-attributes-and-readiness.md),
with model-free evidence in
[`architecture-assessment.md`](evals/architecture-assessment.md); it records
findings and candidate slices and does not change the rules in this document.

## Context

Peritia combines a portable skill library, deterministic helpers and
contracts, a local CLI, a repository bootstrap and an evaluation lab in one
Node 24 ESM package. The baseline in
[`docs/evals/architecture-core.md`](evals/architecture-core.md) records the
current layout, consumers, effects and the places where these concerns already
meet. The bounded language spike (`SPEC-0125`) retained `.mjs` for the
evaluator boundary and did not adopt a runtime; [`ADR-0007`](decisions/ADR-0007-modular-node-typescript-core.md)
keeps Node 24 ESM and adopts strict incremental TypeScript only for new shared
domain logic, behind evidence; [`ADR-0008`](decisions/ADR-0008-narrow-pure-kernel.md)
bounds the narrow pure kernel used for shared contract primitives. The
[diagram registry](diagrams/README.md) is the canonical list of ownership, status,
regeneration rules and accessible text for the baseline diagrams (D1, D2, D3,
D4, D5, D6, D8 and BP); this document owns D2, D3, D4 and D8.

## System context (D2)

C4-style system context for the current baseline. Solid arrows show the current
data and authority direction; dashed arrows are optional or planned surfaces and
are not shipped integrations. The local boundary is the default: no network or
model calls happen unless the caller explicitly invokes a local paid/model
operation. Peritia returns assessments and findings; it never receives or grants
approval authority, and no native host adapter is claimed for the documented
file/symlink hosts.

```mermaid
%% diagram-id: D2
flowchart LR
    subgraph Local["Local boundary default: no network or model calls"]
        Dev["Developer or maintainer"]
        Hosts["Documented supported hosts<br/>OpenCode / GitHub Copilot CLI / Claude Code<br/>skills loaded from files; no native adapter claimed"]
        Core["Peritia local core<br/>skills, contracts, deterministic checks, local CLI"]
        Repo["Consumer repository<br/>checkout, docs and source, optional .peritia project state"]
        Tools["Git, compiler and test tools<br/>explicit local effects"]
    end
    subgraph External["Hosted and optional surfaces"]
        CI["GitHub Actions CI<br/>model-free checks, read-only token"]
        MaintainerOrch["Maintainer orchestration<br/>optional local pdlc harness, outside product runtime"]
        ConsumerOrch["Consumer orchestration<br/>planned, not shipped, no integration claimed"]
        ModelProvider["Explicit paid or model provider<br/>only explicit opt-in eval run; never default or CI"]
    end
    Dev -->|"intent and caller authority"| Hosts
    Hosts -->|"skill instructions and context"| Core
    Core -->|"assessments and findings, never approval authority"| Hosts
    Hosts -->|"edits and decisions in repository"| Repo
    Repo -->|"files and git state"| Core
    Core -->|"explicit local commands"| Tools
    Tools -->|"observed outputs"| Core
    CI -->|"model-free gates read checkout"| Repo
    MaintainerOrch -.->|"optional coordination, not required"| Dev
    ConsumerOrch -.->|"planned, no adapter claimed"| Hosts
    Core -.->|"explicit eval only"| ModelProvider
```

## Component architecture (D3)

Actual current component architecture and import direction at base commit
`006cb95` with the SPEC-0209 evidence CLI Commander migration, the
SPEC-0223 additive portable evidence bundle/export/inspect slice, SPEC-0224
assurance projection, SPEC-0225 review-ready projection, SPEC-0228 pure
spec-contract extraction, SPEC-0230 pure implementation-contract extraction,
SPEC-0231 pure semantic projection/closure, SPEC-0234 pure DecisionFrontier
extraction, SPEC-0235 pure DomainProjection/glossary extraction and SPEC-0236
pure DecisionContract/CorrectionProposal/replay extraction, with the
known legacy/debt exceptions from
[`docs/evals/architecture-core.md`](evals/architecture-core.md),
[`ADR-0008`](decisions/ADR-0008-narrow-pure-kernel.md) and the current boundary
config. Solid arrows are current imports or explicit dispatch used by the
shipped baseline; dashed arrows are known legacy debt to remove in bounded
migrations or the ADR-0007/ADR-0008 proposed direction, not a pattern to copy.
Implemented strict-TS pure capability modules live under `src/capabilities/`
(including the eight pure `src/capabilities/evidence/context/*` modules
re-exported by the `evidence/context.ts` compatibility barrel, the pure
`evidence/bundle.ts` 1.0.0 manifest/validation/projection, the pure
deterministic `evidence/assurance-projection.ts`, the pure
`evidence/review-ready.ts` and `evidence/semantic-projection.ts` modules, the
pure `decisions/decision-frontier.ts` validator/projection/readiness bridge/
renderer behind the unchanged thin `scripts/lib/decision-frontier.mjs`
compatibility re-export, the pure `decisions/domain-projection.ts` validator/
parser/projector/renderer and shared `decisions/glossary.ts` parser/validator
behind the unchanged thin `scripts/lib/domain-projection.mjs` compatibility
re-export and the glossary-helper delegation in
`scripts/lib/decision-integrity.mjs`, the pure `decisions/decision-contract.ts`,
`decisions/correction-proposal.ts` and `decisions/decision-replay.ts` owners
behind the unchanged thin `scripts/lib/decision-contract.mjs`,
`scripts/lib/correction-proposal.mjs` and `scripts/lib/decision-replay.mjs`
compatibility re-exports, and the pure `spec/contract.ts`
projection/readiness/rendering owner behind the unchanged thin
`scripts/lib/spec-contract.mjs` compatibility re-export) and explicit
effect adapters under `src/adapters/activation/` and `src/adapters/evidence/`
(including the bounded `bundle-io.ts` export/inspection adapter); legacy
`scripts/lib/*.mjs` paths remain compatibility facades or legacy modules. The
two Commander-owned CLI families live under `src/cli/` (`registry.ts`/
`commands/capabilities.ts` for `capability list|show|doctor` and
`evidence-registry.ts`/`commands/evidence.ts` for the mixed `evidence` family:
read-only `run|audit|status|list|show|explain|pending|context|inspect-bundle`
plus explicit-write `export`, with shared `main.ts` wiring and `errors.ts`
mapping); other CLI families stay on static dispatch. The separate
proposed-direction subgraph records only
remaining bounded migrations; it is not shipped and asserts no orchestration
layer. The evaluation lab is isolated from runtime modules and may depend on
the kernel, never the reverse.

```mermaid
%% diagram-id: D3
flowchart LR
    subgraph Current["Current baseline (SPEC-0236 layout at base 006cb95)"]
        Bin["bin/peritia.mjs thin launcher<br/>static dispatch plus lazy capability/evidence Commander families"]
        LegacyScripts["Legacy entry wrappers scripts/*.mjs<br/>CLIs and compatibility entry points"]
        TypedCli["Typed CLI registry/handlers src/cli/*.ts<br/>main, registry, errors, evidence-registry<br/>commands/{capabilities,evidence}<br/>Commander capability list|show|doctor + mixed evidence family (read-only queries/inspect-bundle; explicit export)"]
        Commander["Runtime dependency commander@15.1.0<br/>MIT; imported only by src/cli/main.ts and errors.ts"]
        TypedCaps["Pure typed capabilities src/capabilities/**/*.ts<br/>decisions/{decision-contract,correction-proposal,decision-replay,decision-frontier,domain-projection,glossary}<br/>evidence/{contract,eligibility,review-gate,implementation-contract,implementation-receipt,store,context,bundle,assurance-projection,review-ready,semantic-projection,tdd-signature}<br/>evidence/context/{contract,primitives,normalize,assess,analyze,projections,handover,render}<br/>exploration/experiment-contract<br/>profiles/{model,resolver,builtins,discovery,first-run,activation,activation/*}<br/>spec/contract"]
        LegacyLib["Legacy library and compatibility facades scripts/lib/*.mjs<br/>re-exports, legacy pure domain and effect composition"]
        AdaptersAct["Explicit effect adapters src/adapters/activation/*.ts<br/>executor, filesystem, lock, observation, recovery, state-store"]
        AdaptersEv["Explicit effect adapters src/adapters/evidence/*.ts<br/>git-observation (only child_process), filesystem-io, store-io, bundle-io"]
        Kernel["Narrow pure kernel src/kernel/contracts/markdown.ts<br/>deterministic; imports no internal module"]
        Lab["Isolated evaluation lab<br/>scripts/lib/evals/*.mjs, evals/ corpus, local eval runs"]
        Skills["Portable skill directories skills/*/<br/>SKILL.md, references, skill-local scripts; no repository imports"]
    end
    subgraph Proposed["Proposed direction only (ADR-0007 / ADR-0008; not shipped)"]
        ProposedCaps["Remaining legacy scripts/lib/*.mjs pure domain<br/>moves only in bounded parity slices behind wrappers"]
        ProposedAdapters["Remaining legacy effect composition<br/>moves only where reuse justifies an adapter"]
    end
    Bin -->|"lazy import"| TypedCli
    Bin -.->|"static spawn dispatch (no shell)"| LegacyScripts
    TypedCli -->|"imports commander only here"| Commander
    LegacyScripts -->|"imports"| LegacyLib
    LegacyScripts -->|"imports typed capabilities"| TypedCaps
    LegacyLib -->|"compatibility facades re-export"| TypedCaps
    LegacyLib -->|"facade re-exports"| AdaptersAct
    LegacyLib -->|"facade re-exports"| AdaptersEv
    AdaptersAct -->|"imports pure capability model"| TypedCaps
    AdaptersEv -->|"imports pure evidence contract/gate/store"| TypedCaps
    AdaptersEv -->|"imports parser primitives"| Kernel
    TypedCaps -->|"imports markdown parser"| Kernel
    LegacyLib -.->|"known debt: eval-economics to evals/cache and evals/runcheck, review-enforcement-e3 to evals/verdict"| Lab
    LegacyLib -.->|"known debt: implementation-receipt to bootstrap-operational skill helper"| Skills
    Lab -->|"may import kernel only"| Kernel
    Bin -.->|"wrapper dispatch to documented skill commands"| Skills
    LegacyLib -.->|"proposed bounded migration only"| ProposedCaps
    LegacyLib -.->|"proposed bounded migration only"| ProposedAdapters
```

Legend: solid arrows are the shipped baseline direction (entry points ->
typed capabilities/legacy library -> narrow pure kernel; effect adapters ->
pure capabilities/kernel; the evaluation lab -> kernel only); dashed arrows are
known legacy exception debt, explicit wrapper dispatch or the proposed-direction
subgraph. The proposed-direction subgraph is a direction for bounded migrations
from `ADR-0007`/`ADR-0008`, not a shipped layout or a big-bang plan. No
orchestration, policy engine, authority layer or additional runtime dependency
is present. The evidence context barrel `src/capabilities/evidence/context.ts`
re-exports the eight pure `evidence/context/*` modules
(`contract`, `primitives`, `normalize`, `assess`, `analyze`, `projections`,
`handover`, `render`); they import only sibling context modules while
capabilities keep their relative/kernel/`node:crypto` boundaries, adding no
layer, behavior, authority or effect. `src/capabilities/evidence/bundle.ts`
(pure 1.0.0 manifest/validation/inspection projection) and
`src/adapters/evidence/bundle-io.ts` (bounded export/inspection effects behind
`scripts/lib/evidence-bundle.mjs` and thin `scripts/evidence-bundle.mjs`) add
the portable evidence bundle slice without a new layer, dependency, store or
authority. `SPEC-0224` adds the pure `src/capabilities/evidence/assurance-projection.ts`,
read-only composition `scripts/lib/evidence-assurance.mjs` and thin
`scripts/evidence-assurance.mjs` (no `peritia` CLI verb/option) plus the
documented bounded CI publishing exemplar (`docs/guides/examples/evidence-publishing.yml`)
without a new layer, dependency, store or authority. `SPEC-0225` adds the pure
`src/capabilities/evidence/review-ready.ts` over the additive detailed-facts
helper in `src/capabilities/evidence/bundle.ts`, the read-only adapter entry
point in `src/adapters/evidence/bundle-io.ts` and the separate read-only
`scripts/lib/evidence-review-ready.mjs`/`scripts/evidence-review-ready.mjs`
runtime script (no `peritia` CLI verb/option), plus the
`docs/guides/examples/evidence-external-consumer.py` external-side template
(not a committed external-repo change), without a new layer, dependency, store
or authority. `SPEC-0228` adds the pure `src/capabilities/spec/contract.ts`
behind the unchanged thin `scripts/lib/spec-contract.mjs` compatibility
re-export, preserving all eleven exports and observable behavior without a new
layer, dependency, CLI surface, authority or contract change. `SPEC-0230`
adds the pure `src/capabilities/evidence/implementation-contract.ts` behind the
unchanged thin `scripts/lib/implementation-contract.mjs` compatibility
re-export, preserving all nine runtime exports and observable behavior, and
exports type-only `ImplementationReceipt` artifact types from
`src/capabilities/evidence/implementation-receipt.ts` without a new runtime
dependency, layer, CLI surface, authority or contract change. `SPEC-0231`
adds the pure `src/capabilities/evidence/semantic-projection.ts` over existing
`DetailedBundleFacts` (imports only `context.ts`, `context/primitives.ts`,
`review-ready.ts` and `bundle.ts` types) with no new CLI verb/option, wrapper,
storage, schema family, graph engine, runtime dependency, layer, authority,
contract version or behavior change; the typed capability list now also
reflects the existing `review-ready.ts` module. `SPEC-0234` adds the pure
`src/capabilities/decisions/decision-frontier.ts` validator, projection,
readiness bridge and renderer with exported type-only domain declarations
behind the unchanged thin `scripts/lib/decision-frontier.mjs` compatibility
re-export, preserving all eight runtime exports, values, findings, digests,
renders and throws with no new CLI, wrapper path, storage, schema, version,
runtime dependency, layer, authority or behavior change. `SPEC-0235` adds the
pure `src/capabilities/decisions/domain-projection.ts` validator/parser/
projector/renderer and shared `src/capabilities/decisions/glossary.ts`
parser/validator with exported type-only domain declarations behind the
unchanged thin `scripts/lib/domain-projection.mjs` compatibility re-export,
and makes `scripts/lib/decision-integrity.mjs` delegate only
`parseGlossary`/`validateGlossaryDocument` to the typed glossary helper while
preserving every other F9 export, behavior and CLI output, with no new CLI,
wrapper path, storage, schema, version, runtime dependency, layer, authority,
behavior or full F9 migration change. `SPEC-0236` adds the pure
`src/capabilities/decisions/decision-contract.ts`,
`src/capabilities/decisions/correction-proposal.ts` and
`src/capabilities/decisions/decision-replay.ts` owners with exported type-only
domain declarations behind the unchanged thin
`scripts/lib/decision-contract.mjs`, `scripts/lib/correction-proposal.mjs` and
`scripts/lib/decision-replay.mjs` compatibility re-exports; the owners import
only `node:crypto`, with one directed `decision-replay.ts` ->
`decision-contract.ts` edge, preserving all runtime exports, values, defaults,
findings, decisions, proposals, replay behavior, digests, throws,
non-mutation, camelCase `contractVersion`, `PROMOTION = "none"`, disabled
replay default, frozen corpora, checkers and the 57 existing tests with no new
CLI, wrapper path, storage, schema, version, runtime dependency, layer,
authority, replay enablement or behavior change. `src/cli/` holds the two Commander-owned families (`capability` and
the mixed read-only/explicit-write `evidence` family) under shared
`main.ts`/`errors.ts` wiring; no other family uses Commander.

## Domain context map (D4)

DDD-style context map of the evidence, verification, assurance and supporting
contexts, adapted from the #121 evidence domain context map in
[`docs/analysis/evidence/domain-context-map.md`](analysis/evidence/domain-context-map.md)
(companion evidence in
[`docs/evals/evidence-domain-map.md`](evals/evidence-domain-map.md)). The map's
analytical headings **Intent**, **Verification**, **Evidence** and **Assurance**
are navigation labels, not accepted glossary terms or a new domain model; this
section creates no policy, schema or authority. The #121 analysis recorded the
V2.29.0 typed extractions as proposed at commit `14c1cf4`; the bounded slices
`SPEC-0199`, `SPEC-0200`, `SPEC-0201` and `SPEC-0202` delivered them, and
`SPEC-0223` delivers the bounded `#119` portable export/read-only inspection
slice (`bundle.ts`/`bundle-io.ts` + 1.0.0 manifest), `SPEC-0224` delivers
the deterministic read-only assurance projection (`assurance-projection.ts` +
read-only script) and documented bounded CI publishing exemplar, and
`SPEC-0225` delivers the deterministic read-only review-ready projection
(`review-ready.ts` + read-only script/adapter) and temp-only external-side
consumer template, so this D4 labels those implemented modules actual and keeps
only still-undelivered items (such as `#119` import/archive/live external-native
integration and `#70` native host adapters) as proposed/not shipped. The canonical source of D4 is this Mermaid
block in this document; the domain analysis remains the source reference and
accessible rationale, not a second diagram source.

```mermaid
%% diagram-id: D4
flowchart LR
    subgraph Intent["Intent context (analytical heading; authored Markdown authoritative)"]
        IntentDocs["Specs, prompts, decisions, glossary Markdown<br/>pure projections: spec-contract, implementation-contract, decision-frontier, decision-integrity, domain-projection"]
    end
    subgraph Verification["Verification context"]
        VerifyChecks["Deterministic checks, tests, tools and eval-lab checks<br/>scripts/*.mjs and scripts/lib/evals/*"]
        VerifyCollector["Review collector and observation producer<br/>src/adapters/evidence/git-observation.ts and evidence-adapter.mjs"]
        VerifyGate["Pure review assessment and enforced boundary<br/>src/capabilities/evidence/review-gate.ts"]
    end
    subgraph Evidence["Evidence context"]
        EvidenceContract["EvidenceReceipt v1 pure contract, eligibility/gate/provenance<br/>src/capabilities/evidence/contract.ts and eligibility.ts"]
        EvidenceStore["Project-local evidence store contract and effect adapter<br/>src/capabilities/evidence/store.ts and src/adapters/evidence/store-io.ts<br/>.peritia/evidence opt-in; filesystem authoritative"]
        EvidenceQuery["Read-only evidence queries and context<br/>src/capabilities/evidence/context.ts and scripts/lib/evidence-context.mjs<br/>query_only; never approval"]
        EvidenceBundle["Portable evidence bundle export and read-only inspection (SPEC-0223 actual)<br/>src/capabilities/evidence/bundle.ts and src/adapters/evidence/bundle-io.ts<br/>1.0.0 manifest; explicit export, no overwrite; no rehash/trust uplift"]
        EvidenceAssurance["Deterministic assurance projection and CI publishing exemplar (SPEC-0224 actual)<br/>src/capabilities/evidence/assurance-projection.ts and scripts/evidence-assurance.mjs<br/>query_only; no score/green/approval; documented bounded example, not a live workflow"]
    end
    subgraph Assurance["Assurance context (analytical heading; several surfaces)"]
        AssuranceGates["Review and implementation assessment/closeout<br/>src/capabilities/evidence/review-gate.ts and implementation-receipt.ts"]
        AssuranceChecks["Read-only docs, claims, catalog and citation checks<br/>docs-assurance, capability-transparency, check-catalog, check-evidence"]
    end
    subgraph Supporting["Supporting contexts"]
        SupportProfiles["Profiles and activation<br/>src/capabilities/profiles/* and src/adapters/activation/*<br/>.peritia/profile.json tracked; .peritia/activation/* separate"]
        SupportExplore["Exploration and eval lab<br/>experiment-contract.ts, scripts/lib/evals/*, evals/*"]
        SupportSkills["Portable skills skills/*<br/>optional helper references; manual fallback preserved"]
        SupportPdlc["Tracked pdlc runs/* and runs/metrics/*<br/>external process provenance; no repository evidence consumer"]
    end
    Caller["Caller authority and supplied facts<br/>trusted producers, authorized exceptions, required checks, valid time, human approval, observed current facts"]
    Proposed["Proposed only (not shipped)<br/>#119 import/archive/CI publishing/external consumer; #70 native host adapters"]
    IntentDocs -->|"obligations, AC/OB and spec/contract digests as pure projections"| AssuranceGates
    IntentDocs -->|"adapted expected obligations"| VerifyGate
    VerifyChecks -->|"observed outcomes"| VerifyCollector
    VerifyCollector -->|"ReviewPacket and receipt claims, never authority"| VerifyGate
    VerifyCollector -->|"produced EvidenceReceipt"| EvidenceContract
    EvidenceContract -->|"validated records and provenance classification, never trust uplift"| AssuranceGates
    EvidenceContract -->|"pure store layout, validation and lineage"| EvidenceStore
    EvidenceStore -->|"stored artifacts read-time validated; never replaces fresh observation"| VerifyGate
    EvidenceStore -->|"read-only run projections"| EvidenceQuery
    EvidenceStore -->|"allowlisted exact-byte export (explicit caller write)"| EvidenceBundle
    EvidenceBundle -->|"bundle 1.0.0 + findings/omissions; never approval or current eligibility"| Caller
    AssuranceGates -->|"assessment or gate decision, never approval"| Caller
    AssuranceChecks -->|"findings over docs, claims and citations"| Caller
    SupportProfiles -->|"profile plan and activation state; separate from evidence store"| EvidenceStore
    SupportExplore -->|"checkRun mapped by evidence-adapter runcheck@1.0.0"| EvidenceContract
    SupportSkills -.->|"optional helper invocation by host or agent"| AssuranceGates
    Caller -->|"explicit authority and current facts supplied separately"| VerifyGate
    Caller -->|"explicit authority and approval supplied separately"| AssuranceGates
    Caller -->|"explicit approval for mutation"| SupportProfiles
    Caller -->|"explicit authority for publication and cleanup"| EvidenceStore
    EvidenceBundle -.->|"proposed import/archive/CI publishing/external consumer (#119 follow-ups); never trust uplift"| Proposed
    SupportPdlc -.->|"separate external provenance; not an evidence store"| EvidenceStore
```

Accessible text equivalent: the Intent context is authored Markdown (specs,
prompts, decisions, glossary) plus pure deterministic projections
(`spec-contract.mjs`, `implementation-contract.mjs`, `decision-frontier.mjs`,
`decision-integrity.mjs`, `domain-projection.mjs`); it supplies obligations,
AC/OB and digests but never writes status or approves. The Verification context
covers deterministic checks and the eval lab, the review collector/observation
producer (`src/adapters/evidence/git-observation.ts`,
`scripts/lib/evidence-adapter.mjs`) and the pure review gate plus explicit
enforced boundary (`src/capabilities/evidence/review-gate.ts`); checks are
explicit caller action and packet claims are never authority. The Evidence
context holds the pure `EvidenceReceipt` contract/eligibility/provenance
(`src/capabilities/evidence/contract.ts`, `eligibility.ts`), the project-local
store contract and adapter (`store.ts`, `src/adapters/evidence/store-io.ts`,
`.peritia/evidence` opt-in, filesystem authoritative), the read-only query
layer (`context.ts`, `evidence-context.mjs`), the SPEC-0223 portable bundle
contract/adapter (`bundle.ts`, `bundle-io.ts`) for explicit allowlisted export
and strictly read-only inspection the SPEC-0224 deterministic assurance
projection/read-only script (`assurance-projection.ts`,
`scripts/evidence-assurance.mjs`) plus documented bounded CI publishing
exemplar, and the SPEC-0225 deterministic review-ready projection
(`review-ready.ts`, additive detailed-facts helper in `bundle.ts`, read-only
`scripts/evidence-review-ready.mjs`, and temp-only external-side Python
template); structural, copied or stored validity never
grants trust, current-subject match or authority, and query/inspection/projection output
is assessment data only. The Assurance context is several existing surfaces, not
one module: pure review/implementation assessment/closeout and read-only
docs/claims/catalog/citation checks; they return findings or gate decisions and
own no merge or approval authority. Supporting contexts cover profiles and
activation (`src/capabilities/profiles/*`, `src/adapters/activation/*`;
tracked `.peritia/profile.json` and separate `.peritia/activation/*`),
exploration/eval lab (the isolated lab and local runs bridged only by the
`runcheck@1.0.0` adapter), portable skills (self-contained with optional helper
references) and tracked pdlc `runs/` provenance (external historical record,
not an evidence store). Caller-supplied authority/current facts/approval are
explicit separate inputs to verification, assurance, activation and store
effects; they are never inferred from packets, fixtures, stored artifacts or
persistence. The only proposed/not-shipped items shown are the `#119` follow-up
import/archive/live external-native integration slice and `#70` native host
adapters, drawn dashed and carrying no approval.

## Actual dependency view (D8)

Collapsed actual dependency view derived from the worktree boundary graph on
base commit `006cb95` with the SPEC-0209 evidence CLI Commander migration, the
SPEC-0223 portable evidence bundle export/inspect slice, SPEC-0224 assurance
projection, SPEC-0225 review-ready projection, SPEC-0228 spec-contract
extraction, SPEC-0230 implementation-contract extraction, SPEC-0231 semantic
projection/closure, SPEC-0234 DecisionFrontier extraction, SPEC-0235
DomainProjection/glossary extraction and SPEC-0236 DecisionContract,
CorrectionProposal and replay extraction, using `dependency-cruiser@18.9.1`
(parser
`@swc/core@1.16.31`, config `.dependency-cruiser.mjs`, `tsconfig.json`; Node
`v24.22.3`). This is a hand-maintained collapsed view, not generated output:
the reproducible command `npm run --silent boundaries` (`depcruise --config
.dependency-cruiser.mjs src scripts bin skills/*/scripts`) reported **194
modules, 607 dependencies cruised, 0 violations** and the `no-circular` rule
passed. Those 194 modules are 185 repository modules (1 kernel, 44
capabilities, 10 adapters, 6 CLI, 1 `bin`, 53 top-level scripts, 39
`scripts/lib`, 24 eval-lab, 7 skill `.mjs`) plus 8 Node built-ins and 1
`commander` module. The SPEC-0223 slice adds the pure
`src/capabilities/evidence/bundle.ts`, the bounded adapter
`src/adapters/evidence/bundle-io.ts`, the composition
`scripts/lib/evidence-bundle.mjs` and the thin `scripts/evidence-bundle.mjs`
entry point without adding a dependency, layer or boundary violation; the
SPEC-0224 slice adds the pure
`src/capabilities/evidence/assurance-projection.ts`, the read-only composition
`scripts/lib/evidence-assurance.mjs` and the thin
`scripts/evidence-assurance.mjs` entry point (no new `peritia` verb) without a
dependency, layer or boundary violation; the SPEC-0225 slice adds the pure
`src/capabilities/evidence/review-ready.ts`, the additive detailed-facts helper
in `bundle.ts`, the read-only adapter entry point in `bundle-io.ts`, the
read-only composition `scripts/lib/evidence-review-ready.mjs` and the thin
`scripts/evidence-review-ready.mjs` entry point (also no new `peritia` verb)
without a dependency, layer or boundary violation; the SPEC-0228 slice adds the
pure `src/capabilities/spec/contract.ts` and turns
`scripts/lib/spec-contract.mjs` into a thin compatibility re-export (the typed
owner imports only the kernel markdown parser, `canonical` from
`src/capabilities/evidence/contract.ts` and `node:crypto`), adding no
dependency, layer, cycle or boundary violation; the SPEC-0230 slice adds the
pure `src/capabilities/evidence/implementation-contract.ts` and turns
`scripts/lib/implementation-contract.mjs` into a thin compatibility re-export
(the typed owner imports only the kernel markdown parser, `canonical` from
`src/capabilities/evidence/contract.ts`, `projectSpecContract` from
`src/capabilities/spec/contract.ts` and `node:crypto`), adding one repository
module and one import-graph dependency (186/595 to 187/596) with no new runtime
dependency, layer, cycle or boundary violation; the SPEC-0231 slice adds the
pure `src/capabilities/evidence/semantic-projection.ts` importing only sibling
capability modules (`context.ts`, `context/primitives.ts`, `review-ready.ts`
and `bundle.ts` types), adding one repository module and four import-graph
dependencies (187/596 to 188/600) with no new runtime dependency, layer, cycle
or boundary violation; the SPEC-0234 slice adds the pure
`src/capabilities/decisions/decision-frontier.ts` and turns
`scripts/lib/decision-frontier.mjs` into a thin compatibility re-export (the
typed owner imports only `node:crypto` and `canonical` from
`src/capabilities/evidence/contract.ts`), adding one repository module and one
import-graph dependency (188/600 to 189/601) with no new runtime dependency,
layer, cycle or boundary violation; the SPEC-0235 slice adds the pure
`src/capabilities/decisions/domain-projection.ts` and
`src/capabilities/decisions/glossary.ts` and turns
`scripts/lib/domain-projection.mjs` into a thin compatibility re-export while
making `scripts/lib/decision-integrity.mjs` delegate its two glossary helpers
(the typed owner imports only `node:crypto`, the kernel markdown parser and
`./glossary.ts`; the glossary helper imports nothing; the wrapper also keeps
the pure legacy `scripts/lib/decision-integrity.mjs` module in the public CLI
import closure), adding two repository modules and three import-graph
dependencies (189/601 to 191/604) with no new runtime dependency, layer, cycle
or boundary violation; the SPEC-0236 slice adds the pure
`src/capabilities/decisions/decision-contract.ts`,
`src/capabilities/decisions/correction-proposal.ts` and
`src/capabilities/decisions/decision-replay.ts` and turns
`scripts/lib/decision-contract.mjs`, `scripts/lib/correction-proposal.mjs` and
`scripts/lib/decision-replay.mjs` into thin compatibility re-exports (the
DecisionContract and CorrectionProposal owners import only `node:crypto`; the
replay owner imports only the typed DecisionContract owner in one directed
`decision-replay.ts` -> `decision-contract.ts` edge), adding three repository
modules and three import-graph dependencies (191/604 to 194/607, with
`scripts/lib` -> typed capabilities rising from 15 to 18 and one internal
sibling capability edge) with no new runtime dependency, layer, cycle or
boundary violation. Solid
arrows are observed import/dispatch direction; dashed arrows are the four
allowlisted debt edges or the proposed remaining-migration direction.
Regeneration/update rule: when the import graph
or `.dependency-cruiser.mjs` changes, re-run `npm run --silent boundaries`,
record the new module/dependency counts and commit in this section and the
registry row, and update the collapsed nodes/edges in the same bounded change.

```mermaid
%% diagram-id: D8
flowchart LR
    subgraph Observed["Observed current baseline at base 006cb95 with SPEC-0209 + SPEC-0223 + SPEC-0224 + SPEC-0225 + SPEC-0228 + SPEC-0230 + SPEC-0231 + SPEC-0234 + SPEC-0235 + SPEC-0236<br/>194 modules, 607 dependencies cruised, 0 violations, 0 cycles"]
        D8Bin["bin/peritia.mjs (1)"]
        D8Cli["src/cli/** (6 TS)<br/>commander confined here"]
        D8Kernel["src/kernel/** (1 TS)<br/>imports no internal module"]
        D8Caps["src/capabilities/** (44 TS)<br/>decisions/{decision-contract,correction-proposal,decision-replay,decision-frontier,domain-projection,glossary}, evidence (incl. implementation-contract, context/*, bundle, assurance-projection, review-ready, semantic-projection), exploration, profiles, spec; node:crypto only"]
        D8Adapters["src/adapters/** (10 TS)<br/>activation/* and evidence/* (incl. bundle-io)"]
        D8Scripts["scripts/*.mjs (53 entry CLIs/wrappers)"]
        D8Lib["scripts/lib/*.mjs (39)<br/>legacy pure modules and compatibility facades"]
        D8Lab["scripts/lib/evals/*.mjs (24)<br/>isolated eval lab"]
        D8Skills["skills/*/scripts/* (7 .mjs cruised)<br/>portable skill-local helpers"]
        D8Debt["Known debt edges (4 across 3 modules)<br/>eval-economics to evals/cache and evals/runcheck<br/>review-enforcement-e3 to evals/verdict<br/>implementation-receipt to bootstrap-operational"]
    end
    subgraph Proposed["Proposed only (not shipped)"]
        D8Proposed["Remaining legacy scripts/lib migrations<br/>bounded parity slices behind facades only"]
    end
    CommanderD8["commander@15.1.0 (npm runtime dependency)"]
    D8Bin -->|"1 lazy import"| D8Cli
    D8Bin -.->|"spawn dispatch (not imported)"| D8Scripts
    D8Cli -->|"2 imports, src/cli only"| CommanderD8
    D8Scripts -->|"54 imports"| D8Lib
    D8Scripts -->|"11 imports"| D8Caps
    D8Scripts -->|"27 imports"| D8Lab
    D8Lib -->|"8 facade re-exports"| D8Adapters
    D8Lib -->|"18 imports"| D8Caps
    D8Adapters -->|"24 imports"| D8Caps
    D8Adapters -->|"1 import"| D8Kernel
    D8Caps -->|"4 imports"| D8Kernel
    D8Lab -->|"1 import"| D8Kernel
    D8Lib -.->|"3 allowlisted debt edges"| D8Debt
    D8Debt -.->|"eval-lab dependency debt"| D8Lab
    D8Lib -.->|"1 allowlisted reverse skill edge"| D8Skills
    D8Lib -.->|"proposed bounded migration only"| D8Proposed
```

Accessible text equivalent: the observed baseline has 194 modules and 607
dependencies with no violations or cycles: `bin/peritia.mjs` lazily imports
`src/cli/**` (one edge) and statically spawns `scripts/*.mjs` entry wrappers
(dispatch, not an import); `src/cli/**` imports `commander@15.1.0` twice and is
the only layer allowed to; top-level `scripts/*.mjs` import `scripts/lib/*.mjs`
(54), typed capabilities (11) and the eval lab (27); `scripts/lib/*.mjs`
re-export typed adapters (8), import typed capabilities (18) and no direct
kernel module; the explicit adapter groups import pure capabilities (24),
adapters (16) and the kernel parser (1); `src/capabilities/**` imports the
kernel parser (4), sibling capabilities (including the directed replay to
contract owner edge) and only `node:crypto` as a built-in; the kernel imports no
internal module; the eval lab imports the kernel parser (1) and never the
reverse. The SPEC-0209 migration left six `src/cli` modules, the SPEC-0223
slice adds `src/capabilities/evidence/bundle.ts`,
`src/adapters/evidence/bundle-io.ts`, `scripts/lib/evidence-bundle.mjs` and
`scripts/evidence-bundle.mjs`, the SPEC-0224 slice adds
`src/capabilities/evidence/assurance-projection.ts`,
`scripts/lib/evidence-assurance.mjs` and `scripts/evidence-assurance.mjs`, the
SPEC-0225 slice adds `src/capabilities/evidence/review-ready.ts`,
`scripts/lib/evidence-review-ready.mjs` and `scripts/evidence-review-ready.mjs`,
the SPEC-0228 slice adds `src/capabilities/spec/contract.ts` behind the thin
`scripts/lib/spec-contract.mjs` compatibility re-export, the SPEC-0230 slice
adds `src/capabilities/evidence/implementation-contract.ts` behind the thin
`scripts/lib/implementation-contract.mjs` compatibility re-export, the
SPEC-0231 slice adds the pure
`src/capabilities/evidence/semantic-projection.ts` with only sibling capability
imports, and the SPEC-0234 slice adds the pure
`src/capabilities/decisions/decision-frontier.ts` behind the thin
`scripts/lib/decision-frontier.mjs` compatibility re-export, and the
SPEC-0235 slice adds the pure `src/capabilities/decisions/domain-projection.ts`
and `src/capabilities/decisions/glossary.ts` behind the thin
`scripts/lib/domain-projection.mjs` compatibility re-export and the glossary
helper delegation in `scripts/lib/decision-integrity.mjs`, and the SPEC-0236
slice adds the pure `src/capabilities/decisions/decision-contract.ts`,
`src/capabilities/decisions/correction-proposal.ts` and
`src/capabilities/decisions/decision-replay.ts` behind the thin
`scripts/lib/decision-contract.mjs`, `scripts/lib/correction-proposal.mjs` and
`scripts/lib/decision-replay.mjs` compatibility re-exports, all with no new
runtime dependency, cross-layer exception or cycle. Known allowlisted debt is exactly four edges:
`scripts/lib/eval-economics.mjs` -> `evals/cache.mjs` and `evals/runcheck.mjs`,
`scripts/lib/review-enforcement-e3.mjs` -> `evals/verdict.mjs`, and
`scripts/lib/implementation-receipt.mjs` ->
`skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs`. The
remaining-migration node is proposed only and carries no delivery claim.

## Capability model

Peritia's product vocabulary is defined in
[`docs/glossary.md`](glossary.md): an **Engineering capability** is a reusable
engineering operation or composition that addresses a consumer need, a **Service
category** is a presentation grouping of capabilities in the
[service blueprint](product/service-blueprint.md), and **Capability** is the
bootstrap/readiness term. A skill is one interface for applying knowledge, not
the architectural boundary of a capability; a capability may combine procedural
knowledge, sensors, contracts, evaluators, tool adapters and one or more
interfaces. Reuse existing mechanisms; separate observation from judgment,
evidence from authority and read-only assessment from explicit gate decisions.
The service blueprint records the proposed consumer-facing model; this document
remains the normative rule set for code and dependencies.

```mermaid
flowchart TD
    Need[Engineering need] --> Resolve[Resolve activity and applicable obligations]
    Resolve --> Knowledge[Knowledge and semantic judgment]
    Resolve --> Contracts[Symbolic contracts and authority]
    Knowledge --> Execute[Agent or deterministic operation]
    Contracts --> Execute
    Execute --> Verify[Independent observable checks]
    Verify --> Evidence[Evidence and bounded outcome]
    Verify -->|Correct or abstain| Knowledge
```

## Rules

### 1. One Node 24 ESM package, modular monolith

- Keep one repository, one `package.json` (identity `agent-skills`, private,
  `1.0.0` per `ADR-0001`) and the Node 24 ESM runtime. Do not add npm
  workspaces, a monorepo, a second runtime, a bundler or a published registry
  package without a new human decision record.
- Organize code by capability and responsibility. Do not create folders or
  packages for generic file types.
- The evaluation lab (`scripts/lib/evals/`, `evals/`, run artifacts and
  behavior-comparison tools) is not a dependency of the portable runtime
  modules. New shared domain code must not import the evaluation runner, and
  existing cross-imports named in the baseline are debt to remove when a real
  migration touches them.

### 2. Domain-oriented boundaries and the narrow pure kernel

- A new shared module needs a real consumer and reuse. Do not create a generic
  kernel, plugin system, policy DSL, rule engine or framework in anticipation
  of future uses.
- `src/kernel/` is the only kernel and is intentionally narrow (`ADR-0008`):
  pure, deterministic, capability-neutral shared primitives admitted only when
  at least two capabilities consume them or they remove an existing boundary
  violation. Kernel modules have no filesystem/process/git/network/clock/
  randomness/model access, make no policy or authority decisions, and do not
  import capabilities, adapters, CLI, the eval lab, non-kernel scripts or
  skills. Do not create speculative `diagnostics/` or `obligations/` folders;
  `evidence-contract` and neutral parsing/digest primitives are candidates,
  while `review-gate`, `spec-contract`, `implementation-contract` and
  `tdd-signature` stay in capabilities.
- Keep capability logic close to the capability that owns it. Shared contract
  primitives exist only when at least two concrete consumers need the same
  behavior and the boundary is named in a decision or spec.
- The target layout direction is `src/kernel/<primitive>/` for shared pure
  primitives, `src/capabilities/<capability>/` for migrated shared domain
  logic, `src/adapters/` for shared effect adapters only when reuse justifies
  them and `src/cli/` for a bounded pilot only if wrapper logic outgrows static
  dispatch. The implemented strict-TS layout places migrated pure domain
  modules under `src/capabilities/<capability>/`, explicit effect adapters
  under `src/adapters/activation/` and `src/adapters/evidence/`, and the
  bounded CLI pilot under `src/cli/`; legacy `scripts/lib/*.mjs` paths remain
  thin compatibility facades/reexports. The direction applies to remaining
  bounded migrations one slice at a time, not as a requirement to move existing
  `scripts/` or skill-local helpers wholesale.

### 3. Pure domain versus explicit effects

- Pure domain functions receive facts and policy and return decisions. They do
  no filesystem, process, git, network, clock, randomness or model access.
  Deterministic hashing of caller-supplied data (`node:crypto` digests) is
  allowed; it must not read a clock or environment.
- Effects live in explicit adapters and entry points: the strict-TS adapters
  under `src/adapters/activation/` and `src/adapters/evidence/` (re-exported by
  the legacy `scripts/lib/*.mjs` compatibility facades), `bin/peritia.mjs`,
  top-level `scripts/*.mjs` CLIs, skill-local command entry points, the eval
  runner/agent adapters and model/embedding clients. A pure module may be
  imported by an effectful entry point or adapter, never the reverse.
- Keep authority caller-supplied. Validators and projections report readiness,
  findings or gate decisions from explicit inputs; they do not write state,
  flip statuses, infer approval, or turn `unknown` into `pass`/`0`.

### 4. Thin CLI and CLI-library confinement

- `bin/peritia.mjs` is a thin adapter: static dispatch for remaining command
  families, a lazy import of the typed `src/cli/` Commander families for the
  read-only `capability list|show|doctor` pilot and the mixed `evidence` family
  (read-only `run|audit|status|list|show|explain|pending|context|inspect-bundle`
  plus explicit-write `export`), wrapper-owned help and usage errors, and
  unchanged argv/stdout/stderr/exit/signal forwarding. It contains no business rules, no shell, no flag rewriting and no
  JSON envelope. Wrapper errors exit 2 without starting a child.
- Commander (`commander@15.1.0`, MIT) is the single approved runtime CLI
  dependency (`ADR-0011`) and is imported only under `src/cli/**`, enforced by
  the `cli-library-confinement` dependency-cruiser rule. Typed command
  definitions and handlers validate/translate argv and delegate to existing
  legacy behavior with no domain, filesystem, process, network, model or trust
  policy; parsing uses `exitOverride`/configured output rather than
  `process.exit`. The frozen `cli-contract-v2` fixture/tests are the active
  oracle (superseding v1 under ADR-0015; `cli-contract-v1.json` stays
  byte-identical historical provenance), and no new verbs, options, aliases or
  help/UX changes are allowed without a human decision. The evidence family is
  mixed: existing verbs and `inspect-bundle` are `forward-read-only`; `export`
  is the one additive `forward-explicit-write` verb.
- New CLI operations map to an existing or newly declared script/module whose
  contract is tested directly. If dispatch/help grows too large, extract a
  table or helper only with behavior-parity evidence; do not create a generic
  CLI framework or migrate additional command families without a bounded spec.
- Legacy `scripts/*.mjs` entry points remain authoritative until a bounded
  migration replaces them behind a thin compatibility wrapper.

### 5. Explicit public interfaces and dependency direction

- Every library module exposes named exports and documents its public
  functions; consumers import the library, not another entry point's internal
  helpers. Entry-point scripts own argv parsing, I/O and exit codes.
- Dependency direction is: CLI/entry points -> capability/domain modules ->
  `src/kernel/` shared contract primitives. The kernel imports no internal
  modules outside itself; adapters implement effects for entry points and call
  pure capabilities; the evaluation lab may depend on kernel but not the
  reverse. In the implemented typed layout, `src/capabilities/**` is
  effect-free and may import only capabilities/kernel and deterministic
  `crypto` (`capability-purity`), while `src/adapters/**` may import adapters,
  pure capabilities, the kernel and its explicit allowed built-ins, with
  `child_process` confined to `src/adapters/evidence/git-observation.ts`
  (`adapter-purity`, `evidence-git-observation-effects`). A domain module must
  not import an entry point, a skill-local implementation detail or the
  evaluation lab. Pure modules must not pull in effectful modules. The one
  approved runtime CLI library (`commander`) may be imported only from
  `src/cli/**`; no other layer imports it.
- Skill-local helpers under `skills/*/scripts/` are portable skill files. They
  must not import repository-only paths (`scripts/`, `bin/`, `docs/`) or assume
  the repository root as cwd; if a skill needs shared behavior, either keep the
  helper self-contained or add an explicit adapter/packaging decision. The
  baseline's `implementation-receipt.mjs` -> skill-local
  `bootstrap-operational.mjs` import is a known violation to remove, not a
  pattern to copy.

### 6. Shared contracts only with real consumers

- Keep Markdown/specs and existing contract artifacts authoritative; contracts
  are deterministic projections. No second authored representation, sidecar
  schema or duplicated validator per capability.
- Reuse an existing contract vocabulary (`evidence-contract.mjs`,
  `review-gate.mjs`, `spec-contract.mjs`, `implementation-contract.mjs`) when it
  fits. Extend it only with a concrete consumer and compatibility tests; do not
  create a parallel evidence/readiness/review format.
- Historical evidence, specs, ADRs and run records are provenance. Do not
  rewrite them to fit a refactor; supersede decisions with a new ADR instead.

### 7. Portability and installed-skill boundary

- A skill directory is the distributed unit: `SKILL.md`, optional
  `references/` and optional `scripts/` helpers. A skill must keep working
  when its directory is symlinked or copied by itself, without the Peritia
  checkout.
- Repository-side helpers (`bin/`, `scripts/`) are available to maintainers and
  repo-local workflows; they are optional for portable skills. Skills may
  detect and use optional helpers when present, but must keep their documented
  procedure when absent.
- Installation stays ordinary file/symlink wiring as documented in
  [`docs/integrations/opencode.md`](integrations/opencode.md). Contextual
  activation/profiles remain future work (#68/#69/#89); do not make runtime
  behavior depend on a global install or `$HOME` layout without explicit
  documented fallback.

### 8. Read-only and authority boundaries

- Declared read-only operations perform no writes and no model/network calls.
  Paid/model operations are explicit and isolated; tests use stubs or fixtures,
  never real providers.
- Wrappers and helpers add no trust, approval, merge or policy authority.
  Gate and review results remain assessments over caller-supplied trust and
  authorization inputs.

### 9. TypeScript adoption, migration and exceptions

The full baseline inventory, verified gate facts, exception taxonomy and
normative rules live in
[`docs/analysis/architecture/typescript-migration-rules.md`](analysis/architecture/typescript-migration-rules.md);
model-free evidence is in
[`docs/evals/typescript-migration-rules.md`](evals/typescript-migration-rules.md).
This document records the architecture contract those rules implement:

- **New code defaults to strict native erasable TypeScript.** New shared
  domain logic, shared effect adapters with real reuse and CLI command
  definitions use strict Node 24 native erasable TypeScript under
  `src/capabilities/<capability>/` (`src/adapters/` only when reused,
  `src/cli/` only when static dispatch outgrows the wrapper), following the
  existing `tsconfig.json` NodeNext/`strict`/`noEmit`/`erasableSyntaxOnly`/
  `verbatimModuleSyntax` flags. No build step, bundler or second runtime.
- **Migrate legacy `.mjs` one coherent slice at a time.** Keep the legacy path
  as a thin wrapper/re-export with old/new export, output, exit, JSON and
  digest parity, characterized before the move per `ADR-0007`. Never combine a
  behavior change with the typing/location change, never bulk-convert, and
  restore the `.mjs` implementation if parity or native execution fails.
- **Type and escape discipline.** Do not add unchecked `any`, blanket
  `@ts-ignore`/`@ts-expect-error`, non-null assertion or `as` escape hatches in
  new typed production code. Validate unknown/untrusted input at explicit
  boundaries and use explicit discriminated/unknown states. Existing legacy
  files and `.mjs` tests are exceptions, not precedent; do not sweep them.
- **Test placement and truthful discovery.** Typed modules require model-free
  `node:test` coverage. Current discovery is the `.mjs` globs
  (`scripts/lib/*.test.mjs`, `scripts/lib/evals/*.test.mjs`,
  `skills/bootstrap-project-harness/scripts/*.test.mjs`), the tracked
  standalone suites `scripts/check-staleness.test.mjs` and
  `skills/rust-luminary/scripts/scan.test.mjs`, and the quoted recursive typed
  glob `node --test "src/**/*.test.ts"`; `tsconfig.json` includes `src/**/*.ts`.
  The two standalone suites and the typed glob are each wired once into the
  package `selftest` script, the pre-commit hook, the CI validate job and the
  static catalog (`typed-tests` check), verified by
  `scripts/lib/test-integrity.test.mjs`. Fixture `.test.ts` files under
  `evals/*/fixtures/**` are data, not tests.
- **Preserve the boundaries.** Keep kernel purity/inward-only, no cycles,
  domain-no-eval-lab, portable-skill self-containment, repo-runtime-no-skills,
  capability/adapter purity and explicit effect adapters; add no new debt edges.
  `capability-purity`, `adapter-purity` and `evidence-git-observation-effects`
  enforce the implemented typed layout, and CLI-only runtime library
  confinement is enforced for the approved `commander` dependency: only
  `src/cli/**` may import it (`cli-library-confinement`, `ADR-0011`), with
  positive/negative fixtures in `scripts/lib/cli-pilot.test.mjs` and
  `scripts/lib/evidence-adapter-domains.test.mjs`. Do not add a bespoke AST
  scanner, analyzer or threshold framework.
- **Exceptions are explicit.** Every exception uses the taxonomy in the
  analysis page — legacy maintained `.mjs`, compatibility wrapper, portable
  skill, frozen corpus/fixture, generated/template — with an owner, reason and
  removal/exit condition. `Biome`/lint/format remains deferred per the
  `SPEC-0153` pilot result; property/mutation tests (`#123`), coverage and
  arbitrary line/type quotas remain deferred. Quality ratchets require a
  measured baseline and human approval.
- **Executable versus review-only.** `npm run typecheck` enforces compiler
  flags/types/erasable syntax and `npm run boundaries` enforces the import
  graph/exception rules; escape-hatch discipline, migration parity coherence
  and deferred conventions are review-checked and must not be claimed as
  automatically enforced.

## Architecture fitness invariants

These are the invariants future changes should preserve. The baseline records
which already hold, which have known exceptions and which are enforced by the
boundary gate introduced from ADR-0008; this document itself creates no gate.

| Invariant | Observable rule | Current status |
| --- | --- | --- |
| Pure domain and kernel have no ambient effects | Pure modules and `src/kernel/` import no `fs`, process, network, clock or model APIs; kernel imports no internal module outside itself | Holds for pure contract modules; `capability-purity`, `adapter-purity` and `evidence-git-observation-effects` enforce the implemented typed layout; the kernel invariant is enforced by the boundary gate from its first slice |
| Kernel stays narrow and inward | `src/kernel/` imports only kernel-internal modules and the allowed deterministic built-ins; capability/CLI/adapters may import kernel | Kernel rules are strict in the boundary gate; admission requires ≥2 consumers or debt removal (ADR-0008) |
| Domain modules do not depend on the eval lab | `scripts/lib/*` imports no `scripts/lib/evals/*` | Known debt after `SPEC-0156`: `eval-economics` imports `evals/cache.mjs` and `evals/runcheck.mjs`; `review-enforcement-e3` imports `evals/verdict.mjs` (3 lab edges; the five `speccheck.mjs` edges were removed by the kernel parser slice) |
| Portable skills stay self-contained | `skills/*/scripts/*` import no repository-only paths; reverse imports are absent | Holds for skill -> repo imports; one repo -> skill import (`implementation-receipt` -> `bootstrap-operational`) is debt |
| CLI contains no business rules | `bin/peritia.mjs` owns only dispatch/help/usage forwarding; `src/cli/**` Commander definitions/handlers only validate/translate argv and delegate | Holds: static dispatch for remaining families; bounded typed Commander registry/handlers for `capability list|show|doctor` and mixed `evidence` (read-only `run|audit|status|list|show|explain|pending|context|inspect-bundle`, explicit-write `export`) with no domain/fs/process/trust policy; active frozen `cli-contract-v2` oracle passes and `cli-contract-v1.json` stays byte-identical |
| Read-only operations do not write | Read-only commands leave target trees unchanged | Holds per CLI3 evidence/tests and CLI4/pilot read-only snapshots; keep testing on new commands |
| Public contracts do not change silently | Contract/CLI changes carry parity, fixture or compatibility tests | Holds: active frozen `cli-contract-v2` fixture/tests (with additive-only migration tests from byte-identical `cli-contract-v1.json`) guard the CLI contract; legacy wrappers keep direct parity tests |
| Dependencies are justified | No new runtime dependency without an ADR and lockfile review | One exact-pinned runtime dependency `commander@15.1.0` (MIT, zero transitive runtime deps) per ADR-0011, confined to `src/cli/**` and shipped only as the allowlisted archive closure; pinned dev tooling (`typescript`, `@types/node`, `dependency-cruiser`, and `@swc/core` as its TypeScript parser) is development-only |
| CLI library confinement | Only `src/cli/**` imports `commander`; kernel/capabilities/adapters/scripts/bin/skills do not | Enforced by the strict `cli-library-confinement` dependency-cruiser rule with positive/negative fixtures |
| Strict TypeScript baseline stays enforceable | `src/**/*.ts` stays strict/NodeNext/erasable/`noEmit` under `tsconfig.json`; new shared code defaults to strict TypeScript and exceptions are explicit | `npm run typecheck` is required in the catalog fast/full/ci profiles and CI; the migration guardrail test verifies config, gates and bounded fixtures; migration/escape discipline is review-checked |
| Boundary and exception debt stays explicit | New effect/eval-lab/cycle/skill boundary edges fail the boundary gate; existing debt edges are per-edge allowlists with removal notes | 13 `severity: error` rules in `.dependency-cruiser.mjs`: 10 general boundary/purity/confinement/cycle/skill rules (including `capability-purity`, `adapter-purity`, `evidence-git-observation-effects` and `cli-library-confinement`) plus 3 per-edge debt-exception rules covering 4 explicit baseline debt edges; the guardrail/adapter/pilot fixtures prove valid imports pass and forbidden shapes fail |
| No dependency cycles | Relative-import graph has no cycles | Holds: 0 cycles in the current boundary graph (194 modules, 607 dependencies at base `006cb95` with SPEC-0228, SPEC-0230, SPEC-0231, SPEC-0234, SPEC-0235 and SPEC-0236); the baseline SPEC-0152 scan recorded 0 cycles across 96 non-test modules; the boundary gate enforces no cycles over the current production graph |

## Change checklist

- Put new pure logic in a capability-named module with named exports and a
  focused test file; keep argv/I/O in the entry point.
- Check dependency direction before importing: no pure module importing an
  effect module, no domain module importing the eval lab or skill internals, no
  skill helper importing repository paths, and no kernel module importing
  anything outside kernel/allowed built-ins.
- Keep CLI changes model-free thin forwarding; prove parity and read-only
  behavior when touching `bin/peritia.mjs`, and keep `commander` imports inside
  `src/cli/**` with the `cli-library-confinement` rule green.
- Prefer a bounded migration behind a legacy `.mjs` wrapper over a big-bang
  move. Follow the migration protocol in `ADR-0007` and record old/new
  behavior in evidence.
- Add new shared domain/effect-adapter/CLI code as strict Node 24 native
  erasable TypeScript in the capability layout; follow the rules and exception
  taxonomy in
  [`docs/analysis/architecture/typescript-migration-rules.md`](analysis/architecture/typescript-migration-rules.md).
- Keep new typed code free of unchecked `any`, blanket `@ts-ignore`/
  `@ts-expect-error`, non-null assertion and `as` escape hatches; validate
  unknown input at explicit boundaries. Typed tests under `src/**/*.test.ts`
  are discovered through the existing quoted glob wired into package
  `selftest`, the pre-commit hook, the CI validate job and the static catalog
  `typed-tests` entry; fixture `.test.ts` files under `evals/*/fixtures/**`
  remain data. Run `npm run typecheck`, `npm run boundaries` and the relevant
  model-free tests.
- Do not add a generic abstraction, schema, framework or dependency without a
  concrete consumer, measured justification and an accepted decision record.
- Preserve historical evidence and update docs that describe a changed status.

## Related records

- [`ADR-0001`](decisions/ADR-0001-peritia-identity.md) — package and repository
  identity.
- [`ADR-0002`](decisions/ADR-0002-shared-evidence-kernel.md) — shared evidence
  vocabulary.
- [`ADR-0007`](decisions/ADR-0007-modular-node-typescript-core.md) — Node 24
  ESM, incremental strict TypeScript, alternatives and migration protocol.
- [`ADR-0008`](decisions/ADR-0008-narrow-pure-kernel.md) — narrow pure kernel,
  admission rules, boundary gate and migration sequence.
- [`ADR-0009`](decisions/ADR-0009-explicit-review-enforcement-and-provenance.md)
  — explicit review enforcement, provenance and caller-supplied authority
  limits.
- [`docs/analysis/evidence/domain-context-map.md`](analysis/evidence/domain-context-map.md)
  and [`docs/evals/evidence-domain-map.md`](evals/evidence-domain-map.md) —
  #121 evidence domain context map and evidence behind the D4 source
  reference (analysis, not policy).
- [`docs/analysis/architecture/typescript-migration-rules.md`](analysis/architecture/typescript-migration-rules.md)
  — verified typed/legacy/exception inventory and normative migration,
  typing, test-discovery, boundary and deferred-decision rules.
- [`docs/evals/typescript-migration-rules.md`](evals/typescript-migration-rules.md)
  — model-free commands, fixture outcomes and limits for the TypeScript
  migration baseline.
- [`ADR-0010`](decisions/ADR-0010-project-local-evidence-store.md) — project-
  local evidence store layout, lifecycle and deterministic root/path contract
  (`src/capabilities/evidence/store.ts`); a storage contract, not a new
  architecture layer, and the rules above remain unchanged.
- [`ADR-0011`](decisions/ADR-0011-commander-cli-runtime-dependency.md) — one
  exact-pinned Commander runtime CLI dependency confined to `src/cli/**` and
  the self-contained allowlisted archive closure.
- [`docs/evals/architecture-core.md`](evals/architecture-core.md) —
  reproducible inventory and baseline behind this document.
- [`docs/analysis/architecture/engineering-assessment.md`](analysis/architecture/engineering-assessment.md)
  — read-only post-foundation engineering assessment, debt/risk register and
  staged candidate roadmap (`SPEC-0196`; not a policy or plan approval).
- [`docs/analysis/architecture/quality-attributes-and-readiness.md`](analysis/architecture/quality-attributes-and-readiness.md)
  — measurable quality-attribute scenarios and non-self-certifying
  production-readiness matrix (`SPEC-0196`).
- [`docs/evals/architecture-assessment.md`](evals/architecture-assessment.md)
  — model-free commands, results and limits for the assessment.
- [`docs/evals/diagrams-refresh.md`](evals/diagrams-refresh.md) — model-free
  commands, counts, registry/required-ID outcomes and limits for the scoped
  D3/D4/D5/D6/D8 refresh (`SPEC-0204`).

## Proposed shared delivery semantic alignment

See the [semantic alignment proposal](strategy/v2/semantic-alignment.md). This is planning guidance, not a change to current contracts, accepted decisions, active policy, historical milestones or implementation status. Preserve native semantics and evaluate incremental value before remodeling or introducing dependencies.
