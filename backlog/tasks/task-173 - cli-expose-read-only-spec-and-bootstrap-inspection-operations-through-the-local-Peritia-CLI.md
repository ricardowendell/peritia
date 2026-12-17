---
id: TASK-173
title: >-
  cli: expose read-only spec and bootstrap inspection operations through the
  local Peritia CLI
status: Done
assignee: []
created_date: '2026-12-17T08:19:00Z'
updated_date: '2026-12-17T09:17:00Z'
labels:
  - v2
  - pipeline
  - evidence
  - cli
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/88
  - docs/cli.md
  - docs/specs/active/SPEC-0149-cli-evidence-review.md
priority: high
type: enhancement
ordinal: 173000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: issue #88 / CLI3 (portfolio M3; M5 CLI conventions). One read-only spec over existing CLI entry points: peritia spec check, spec contract, spec frontier, spec project; peritia implementation contract, implementation receipt; peritia bootstrap state and bootstrap rust, each forwarding argv without shell/flag rewriting/JSON wrapping while preserving legacy outputs, exits/signals and read-only/model-free behavior. Document that spec check derives the git root from the caller cwd and that bootstrap rust --plan is plan-only; wrapper adds no trust, writes, model or network. Explicitly defer bootstrap plan/readiness/apply adapters, adr-transaction --apply and approval/stale-plan authority operations; #88 remains open for that later slice. Groomed as draft SPEC-0151; no active-horizon change.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 docs/cli.md records the CLI3 eight read-only commands/mappings, verified flags/stdout-exit contracts, cwd/git-root semantics for spec check, plan-only rust behavior and explicitly deferred authority/apply operations.
- [ ] #2 bin/peritia.mjs statically dispatches spec check/contract/frontier/project, implementation contract/receipt and bootstrap state/rust with wrapper-owned model-free help, no shell/flag rewriting/JSON wrapping, inherited stdio and preserved exits/signals; unknown nouns/verbs exit 2 without a child.
- [ ] #3 scripts/lib/cli.test.mjs proves legacy parity across existing spec/implementation/decision/domain fixtures and bootstrap temp fixtures, blocked/unknown assessments, stale/invalid inputs, paths with spaces/outside repo and read-only/no-write/no-model/no-network source scan.
- [ ] #4 Evidence docs/evals/cli-spec-bootstrap.md records exact commands/results, assessment-not-authority boundaries, deferred scope and limitations; gates pass with only declared files changed and no legacy script/schema/policy/paid change or tag.
<!-- AC:END -->
