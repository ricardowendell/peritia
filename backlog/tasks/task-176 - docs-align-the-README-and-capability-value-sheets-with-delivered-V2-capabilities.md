---
id: TASK-176
title: >-
  docs: align the README and capability value sheets with delivered V2
  capabilities
status: In Progress
assignee: []
created_date: '2026-12-17T10:53:00Z'
updated_date: '2026-12-17T12:18:00Z'
labels:
  - v2
  - docs
  - pipeline
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/83
  - https://github.com/ricardowendell/peritia/issues/90
  - docs/decisions/ADR-0001-peritia-identity.md
  - docs/evals/coverage.md
  - README.md
priority: high
type: task
ordinal: 176000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: critical review H1 product clarity and truth-in-documentation (2026-12-17). Rewrite README.md around consumer outcomes (Why/Try it in 5 minutes/Use cases/Capabilities/Evidence/How it works/Integration/Limitations/Roadmap/Contributing), reflect delivered V2 capabilities and limitations truthfully (CLI0–CLI3, contracts/receipts, decision/frontier/domain, evidence links), add an initial static docs/capabilities.md value sheet with problem/when-to-use/neural/symbolic/verification/result/limitations/evidence links, and fix README/documentation drift (python-luminary coverage, installation/contextual activation wording, ADR-0001 private package identity, stale historical CLI claims). Docs-only; no metadata engine, code, policy, historical evidence rewrite or release change. Groomed as draft SPEC-0154.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 README.md follows the consumer-oriented sections and communicates problem/outcome, first useful result, capabilities, evidence, architecture, integration, limitations, roadmap and contributing without presenting internal mechanisms as the product value.
- [ ] #2 README.md and docs/README.md truthfully reflect delivered V2 capabilities/limitations and fix specific drift: python-luminary coverage wording, installation/contextual activation status, ADR-0001 private package identity and stale historical CLI claims, while preserving historical evidence.
- [ ] #3 docs/capabilities.md provides initial static value sheets (problem, when to use, neural component, symbolic component, verification, result, limitations, evidence links) grounded in existing specs/evals without new metadata/schema/code.
- [ ] #4 Docs-only change; spec-check/gates pass with only declared files changed and no code/runtime/policy/evidence-history/paid/tag change.
<!-- AC:END -->
