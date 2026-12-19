# Peritia architecture

Status: normative for code organization in this repository, recorded by
`SPEC-0152` for `V2.12.0` (#90 ARCH1), and extended by
[`ADR-0008`](decisions/ADR-0008-narrow-pure-kernel.md) for the narrow pure
kernel. [`docs/pipeline.md`](pipeline.md) remains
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
[diagram registry](diagrams/README.md) records ownership, status and
regeneration rules for the baseline diagrams in this document (D2, D3) and their
accessible text.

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

Actual current component architecture and import direction, with the known
legacy exceptions from [`docs/evals/architecture-core.md`](evals/architecture-core.md)
and [`ADR-0008`](decisions/ADR-0008-narrow-pure-kernel.md). Solid arrows are
current imports or dispatch used by the shipped baseline; dashed arrows labelled
legacy exception are known debt to remove in bounded migrations, not a pattern
to copy. The separate proposed-direction subgraph records only the
`ADR-0007`/`ADR-0008` target layout direction; it is not shipped, requires
bounded migrations and does not present any unapproved target as delivered. The
eval lab is isolated from runtime modules and may depend on the kernel, never
the reverse.

```mermaid
%% diagram-id: D3
flowchart LR
    subgraph Current["Current baseline (shipped)"]
        Entry["CLI and wrappers<br/>bin/peritia.mjs thin launcher<br/>scripts/*.mjs CLIs and legacy wrappers"]
        TypedCli["Typed CLI pilot src/cli/*.ts<br/>Commander capability list|show|doctor<br/>parser/handlers only; ADR-0011"]
        TypedCaps["Typed capability modules (current)<br/>src/capabilities/evidence/tdd-signature.ts<br/>src/capabilities/exploration/experiment-contract.ts<br/>src/capabilities/profiles/*"]
        Domain["Capability and domain modules<br/>scripts/lib/*.mjs<br/>evidence-contract, review-gate, spec-contract, implementation-contract, implementation-receipt, decision-frontier, domain-projection, capability-transparency, check-catalog"]
        Adapters["Explicit effect adapters<br/>scripts/lib/review-collector.mjs, backlog-tasks.mjs<br/>local model clients and FS/process entry points"]
        Kernel["Narrow pure kernel<br/>src/kernel/contracts/markdown.ts<br/>deterministic, no ambient effects"]
        Lab["Isolated evaluation lab<br/>scripts/lib/evals/*.mjs<br/>evals/ case corpus, runs/ records"]
        Skills["Portable skill directories<br/>skills/*/ SKILL.md, references/, scripts/<br/>self-contained; no repository imports"]
    end
    subgraph Proposed["Proposed direction only (ADR-0007 / ADR-0008; not shipped)"]
        ProposedCaps["src/capabilities/{capability}/ shared domain moves"]
        ProposedAdapters["src/adapters/ shared effects only with reuse"]
    end
    Entry -->|"imports or static dispatch"| TypedCaps
    Entry -->|"lazy import of bounded pilot"| TypedCli
    TypedCli -->|"imports commander only here"| Commander["Runtime dependency commander@15.1.0<br/>MIT; src/cli/** only"]
    Entry -->|"imports"| Domain
    Entry -->|"assembles effects"| Adapters
    Domain -->|"imports"| TypedCaps
    Domain -->|"imports neutral primitives"| Kernel
    Domain -.->|"known legacy exception debt: eval-economics to evals/cache and runcheck; review-enforcement-e3 to evals/verdict"| Lab
    Domain -.->|"known legacy exception debt: implementation-receipt to bootstrap-operational skill helper"| Skills
    Lab -->|"may import kernel only"| Kernel
    Entry -.->|"current wrapper dispatch to documented skill commands"| Skills
```

Legend: solid arrows are the shipped baseline direction (entry points ->
capability/domain modules -> narrow pure kernel; the evaluation lab -> kernel
only); dashed arrows are known legacy exception debt or explicit wrapper
dispatch. The proposed-direction subgraph is a direction for bounded migrations
from `ADR-0007`/`ADR-0008`, not a shipped layout or a big-bang plan.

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
  them and `src/cli/` only if wrapper logic outgrows static dispatch. This is
  a direction for bounded migrations, not a requirement to move existing
  `scripts/` or skill-local helpers.

### 3. Pure domain versus explicit effects

- Pure domain functions receive facts and policy and return decisions. They do
  no filesystem, process, git, network, clock, randomness or model access.
  Deterministic hashing of caller-supplied data (`node:crypto` digests) is
  allowed; it must not read a clock or environment.
- Effects live in explicit adapters and entry points: `bin/peritia.mjs`,
  top-level `scripts/*.mjs` CLIs, skill-local command entry points, the
  review collector, the eval runner/agent adapters and model/embedding
  clients. A pure module may be imported by an effectful entry point, never
  the reverse.
- Keep authority caller-supplied. Validators and projections report readiness,
  findings or gate decisions from explicit inputs; they do not write state,
  flip statuses, infer approval, or turn `unknown` into `pass`/`0`.

### 4. Thin CLI and CLI-library confinement

- `bin/peritia.mjs` is a thin adapter: static dispatch for non-pilot command
  families, a lazy import of the bounded `src/cli/` pilot for the read-only
  `capability list|show|doctor` family, wrapper-owned help and usage errors,
  and unchanged argv/stdout/stderr/exit/signal forwarding. It contains no
  business rules, no shell, no flag rewriting and no JSON envelope. Wrapper
  errors exit 2 without starting a child.
- Commander (`commander@15.1.0`, MIT) is the single approved runtime CLI
  dependency (`ADR-0011`) and is imported only under `src/cli/**`, enforced by
  the `cli-library-confinement` dependency-cruiser rule. Typed command
  definitions and handlers validate/translate argv and delegate to existing
  legacy behavior with no domain, filesystem, process, network, model or trust
  policy; parsing uses `exitOverride`/configured output rather than
  `process.exit`. The frozen `cli-contract-v1` fixture/tests remain the oracle,
  and no new verbs, options, aliases or help/UX changes are allowed without a
  human decision.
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
  modules; adapters implement effects used by capabilities/entry points; the
  evaluation lab may depend on kernel but not the reverse. A domain module must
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
  `node:test` coverage. Current discovery is `.mjs` globs
  (`scripts/lib/*.test.mjs`, `scripts/lib/evals/*.test.mjs`,
  `skills/bootstrap-project-harness/scripts/*.test.mjs`);
  `tsconfig.json` includes only `src/**/*.ts`. Tracked standalone tests not
  matched by those globs (for example `scripts/check-staleness.test.mjs` and
  `skills/rust-luminary/scripts/scan.test.mjs`) are not run by any package,
  CI, hook, pipeline or catalog gate. `.ts` tests are not automatically
  discovered or run; adding a typed test path requires a separate approved
  script/CI/catalog change. Fixture `.test.ts` files under
  `evals/*/fixtures/**` are data, not tests.
- **Preserve the boundaries.** Keep kernel purity/inward-only, no cycles,
  domain-no-eval-lab, portable-skill self-containment, repo-runtime-no-skills
  and explicit effect adapters; add no new debt edges. CLI-only runtime library
  confinement is enforced for the approved `commander` dependency: only
  `src/cli/**` may import it (`cli-library-confinement`, `ADR-0011`), with
  positive/negative fixtures in `scripts/lib/cli-pilot.test.mjs`. Do not add a
  bespoke AST scanner, analyzer or threshold framework.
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
| Pure domain and kernel have no ambient effects | Pure modules and `src/kernel/` import no `fs`, process, network, clock or model APIs; kernel imports no internal module outside itself | Holds for pure contract modules; kernel invariant is enforced by the boundary gate from its first slice |
| Kernel stays narrow and inward | `src/kernel/` imports only kernel-internal modules and the allowed deterministic built-ins; capability/CLI/adapters may import kernel | Kernel rules are strict in the boundary gate; admission requires ≥2 consumers or debt removal (ADR-0008) |
| Domain modules do not depend on the eval lab | `scripts/lib/*` imports no `scripts/lib/evals/*` | Known debt after `SPEC-0156`: `eval-economics` imports `evals/cache.mjs` and `evals/runcheck.mjs`; `review-enforcement-e3` imports `evals/verdict.mjs` (3 lab edges; the five `speccheck.mjs` edges were removed by the kernel parser slice) |
| Portable skills stay self-contained | `skills/*/scripts/*` import no repository-only paths; reverse imports are absent | Holds for skill -> repo imports; one repo -> skill import (`implementation-receipt` -> `bootstrap-operational`) is debt |
| CLI contains no business rules | `bin/peritia.mjs` owns only dispatch/help/usage forwarding; `src/cli/**` Commander definitions/handlers only validate/translate argv and delegate | Holds: static dispatch for non-pilot families; bounded typed Commander pilot for `capability list|show|doctor` with no domain/fs/process/trust policy; frozen `cli-contract-v1` oracle passes |
| Read-only operations do not write | Read-only commands leave target trees unchanged | Holds per CLI3 evidence/tests and CLI4/pilot read-only snapshots; keep testing on new commands |
| Public contracts do not change silently | Contract/CLI changes carry parity, fixture or compatibility tests | Holds: frozen `cli-contract-v1` fixture/tests guard the CLI contract; legacy wrappers keep direct parity tests |
| Dependencies are justified | No new runtime dependency without an ADR and lockfile review | One exact-pinned runtime dependency `commander@15.1.0` (MIT, zero transitive runtime deps) per ADR-0011, confined to `src/cli/**` and shipped only as the allowlisted archive closure; pinned dev tooling (`typescript`, `@types/node`, `dependency-cruiser`, and `@swc/core` as its TypeScript parser) is development-only |
| CLI library confinement | Only `src/cli/**` imports `commander`; kernel/capabilities/adapters/scripts/bin/skills do not | Enforced by the strict `cli-library-confinement` dependency-cruiser rule with positive/negative fixtures |
| Strict TypeScript baseline stays enforceable | `src/**/*.ts` stays strict/NodeNext/erasable/`noEmit` under `tsconfig.json`; new shared code defaults to strict TypeScript and exceptions are explicit | `npm run typecheck` is required in the catalog fast/full/ci profiles and CI; the migration guardrail test verifies config, gates and bounded fixtures; migration/escape discipline is review-checked |
| Boundary and exception debt stays explicit | New effect/eval-lab/cycle/skill boundary edges fail the boundary gate; existing debt edges are per-edge allowlists with removal notes | 10 strict error rules in `.dependency-cruiser.mjs` (including `cli-library-confinement`; 4 explicit baseline debt edges); the guardrail/pilot fixtures prove valid imports pass and forbidden shapes fail |
| No dependency cycles | Relative-import graph has no cycles | Holds in the SPEC-0152 baseline scan (0 cycles across 96 non-test modules); the boundary gate enforces no cycles over the current production graph |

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
  unknown input at explicit boundaries. Current tests are `.mjs` only; typed
  test paths are not auto-discovered. Run `npm run typecheck`,
  `npm run boundaries` and the relevant model-free tests.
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
