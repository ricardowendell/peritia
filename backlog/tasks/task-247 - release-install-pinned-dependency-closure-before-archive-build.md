---
id: TASK-247
title: 'release: install pinned dependency closure before archive build'
status: Done
assignee: []
created_date: '2026-12-21T16:16:00Z'
updated_date: '2026-12-21T16:36:00Z'
labels:
  - v2
  - release
milestone: V2.31.0
dependencies: []
priority: high
type: bug
ordinal: 247000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The v1.1.0-preview.1 tag-triggered release workflow failed before creating a draft because .github/workflows/release.yml lacks npm ci before release-archive build; add the install step and a regression test.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Release workflow installs the pinned runtime dependency closure once before building the archive; regression tests assert the install and ordering and fail closed if removed; declared checks pass with no tag/release mutation.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-21T16:36:53.842Z

---

SPEC-0221 merged: release workflow now runs pinned npm ci after setup-node before validate-tag/archive build; consumer-smoke tests assert presence/order and reject missing/duplicate/after-build mutations; release-archive guide updated; declared tests/selftest/policy gates green. Tag/remote release state not mutated by this fix.

---
<!-- COMMENTS:END -->
