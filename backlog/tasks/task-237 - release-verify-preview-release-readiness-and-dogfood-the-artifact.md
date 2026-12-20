---
id: TASK-237
title: >-
  release: verify preview release readiness and dogfood the artifact
status: To Do
assignee: []
created_date: '2026-12-20T04:10:00Z'
updated_date: '2026-12-20T04:10:00Z'
labels:
  - v2
  - release
  - pipeline
  - evidence
dependencies:
  - TASK-236
priority: high
type: enhancement
ordinal: 237000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #71/#102 (V2.30.0 Wave 4 preview-release verification and dogfood gate; depends TASK-236). Add a deterministic model-free preview-release readiness test (`scripts/lib/preview-release-readiness.test.mjs`) that verifies package/CHANGELOG/tag-format release preconditions, builds the deterministic release archive from the hardened checkout, verifies manifest/checksum/runtime closure, extracts it into an isolated temp workspace and dogfoods a representative consumer journey through the extracted artifact (version/help, capability read-only commands, init/doctor, activation plan, read-only evidence queries incl. the migrated Commander family, and a real isolated review packet/gate flow) with isolated HOME/project, cleanup and no repo/global writes; record exact commands/results/counts/raw timing samples and honest limits in `docs/evals/preview-release-readiness.md`; write the human-gated preview-release runbook/checklist in `docs/guides/preview-release.md` and link it from the release guide. Never create/push tags, publish/draft a GitHub Release, bump versions or claim external/#102 outcomes. No new dependency/package/CI/policy/schema/CLI behavior/history change, no `docs/README.md` edit. Spec: SPEC-0211.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 #1 SPEC-0211 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; preview-release readiness and extracted-artifact dogfood are reproducible, isolated and honest, with human-gated tag/publish steps documented and not executed.
<!-- AC:END -->
