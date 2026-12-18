---
id: TASK-210
title: >-
  release: portable archive, clean-consumer smoke and artifact security
  verification
status: Done
assignee: []
created_date: '2026-12-18T17:25:00Z'
updated_date: '2026-12-18T18:53:00Z'
labels:
  - v2
  - release
  - security
  - ci
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/71
  - https://github.com/ricardowendell/peritia/issues/110
  - https://github.com/ricardowendell/peritia/issues/111
  - https://github.com/ricardowendell/peritia/issues/116
priority: high
type: enhancement
ordinal: 210000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #71 first slice (V2.25.0; coordinates #110 consumer smoke and #111 release-artifact security). Build/verify deterministic reproducible versioned release archive from explicit runtime allowlist with manifest/format/package version/source metadata/checksums; exclude dev tooling/node_modules/private eval store/answer keys/credentials/unsafe paths. Define archive consumption/install-upgrade-rollback contract (extract + copy/symlink in temp dirs; reject incompatible archive format/version; rollback previous extracted version; no unmanaged mutation/global installer/npm/registry/binaries/typed-core replacement/PKI/signing/auto-publish/tag). Add clean-consumer smoke (extracted archive and fresh checkout without dev deps, isolated HOME, init/doctor/plan/apply/rollback, standalone skill copy, public peritia entrypoints/--version) and artifact-security scan/checksum/tamper/path negative fixtures; update SECURITY.md/release usage docs. Wire archive/consumer-smoke check into existing mandatory CI validate job and extend check-catalog parity/tests/docs (#110 consumer-smoke slice; full multi-job CI design/matrix/coverage/rulesets follow-ups). Evidence commands/results/limits. Spec: SPEC-0184.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 SPEC-0184 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; deterministic archive/checksum/allowlist/exclusion/tamper checks and clean extracted-archive/checkout consumer smoke pass in mandatory CI.
<!-- AC:END -->
