---
id: TASK-195
title: >-
  cli: add first-run init and project-focused doctor with updated onboarding
  docs
status: Done
assignee: []
created_date: '2026-12-17T22:23:00Z'
updated_date: '2026-12-17T23:10:00Z'
labels:
  - v2
  - cli
  - onboarding
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/89
  - https://github.com/ricardowendell/peritia/issues/100
  - https://github.com/ricardowendell/peritia/issues/71
  - https://github.com/ricardowendell/peritia/issues/101
  - docs/cli.md
  - docs/guides/getting-started.md
  - docs/analysis/profiles/README.md
priority: high
type: feature
ordinal: 195000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: installation/distribution UX grilled plan, V2.19.0 first-run UX + docs slice. Add top-level thin model-free CLI commands peritia init and peritia doctor preserving CLI0-CLI4 parity: init is non-interactive with defaults OpenCode + core, supports --project/--host/--profile core|python|rust/--skill repeatable extras/--json/--force, writes compact .peritia/profile.json (version/name/extends/hosts/enabled extras), refuses existing profile without --force, never writes links/global config; doctor is read-only profile-scoped project view (selected/disabled skills, project host roots, relevant global shadows/duplicates, readiness/recovery/profile errors), suppresses unrelated personal global skills, missing profile gives init hint, capability doctor stays broad. Update docs/cli.md, README quickstart, docs/guides/getting-started.md stale statements, docs/capabilities.md/service blueprint availability claims and transparency checker/tests truthfully (init/doctor available; apply/installer/registry/distribution still planned). Publish docs/evals/first-run.md evidence. No apply/installer/registry/npm/tarball/runtime dependency/global mutation in this slice; later capability-oriented init waits on explicit Engineering capability identity mapping. Draft spec: SPEC-0172.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 bin/peritia.mjs adds top-level init/doctor static dispatch, wrapper help/usage exit 2 no child, preserves CLI0-CLI4 parity and adds no business rules/shell/model/network; init defaults OpenCode+core, supports --project/--host/--profile/--skill/--json/--force, writes compact .peritia/profile.json with validation/refusal-overwrite/no-links/no-global; docs/cli.md documents commands/flags/outputs/write boundary.
- [x] #2 Peritia doctor is read-only profile-focused: selected/disabled/profile skills, project host roots, relevant global shadows/duplicates, readiness/recovery/profile errors, suppresses unrelated global skills, missing/malformed profile gives init hint/exit 2; capability doctor/list/show and activation plan unchanged; pure helpers in src/capabilities/profiles/first-run.ts + thin scripts with deterministic JSON/text and tests for init defaults/overwrite/force/hosts/profile/skills/unsupported/read-only and doctor scope/findings.
- [x] #3 README quickstart/getting-started/docs/cli/capabilities/service-blueprint and capability-transparency checker/tests are refreshed truthfully for init/doctor read-only vs explicit profile write (no destructive ln -sfn loop; apply/installer/registry/distribution remain planned); docs/evals/first-run.md records commands/results/limitations; only declared files change; typecheck/boundaries/lib tests/transparency/spec-check pass.
<!-- AC:END -->
