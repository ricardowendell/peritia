---
name: Bug report
about: Report a reproducible defect in a skill, script, CLI command or documented claim
title: "[Bug]: "
labels: bug
assignees: ""
---

<!--
Before filing: search existing issues and check the known limitations in
README.md/SECURITY.md. Do not report security vulnerabilities here — follow
SECURITY.md privately instead. Never include real credentials, tokens, secrets,
raw sessions, personal data or private paths; use synthetic values only.
Keep answers proportional; omit a field only when it genuinely does not apply.
-->

## Version and commit

- Package version (`package.json`): <!-- e.g. agent-skills@1.0.0 -->
- Current commit (`git rev-parse HEAD`): <!-- 40-hex SHA or branch/date -->
- How you obtained the checkout (checkout, local preview archive, human-published draft): <!-- no published release artifact is assumed -->

## Environment

- OS and architecture: <!-- e.g. macOS arm64, Linux x64 -->
- Node version (`node --version`): <!-- Node 24 is required -->
- Host / integration, if relevant: <!-- OpenCode, GitHub Copilot CLI, Claude Code, direct CLI, other -->

## Command and expected vs actual

- Exact command(s) run:
- Expected result:
- Actual result:

## Sanitized minimal reproduction

<!-- Steps, smallest fixture or command needed. Replace secrets, personal data and private paths with synthetic values. -->

## Logs, exit and effects

- Exit code / error output:
- Files or directories created, modified or left behind (use synthetic paths if private):
- Any temp/global state involved:

## Regression

<!-- If applicable: did this work before? Which commit/version, and what changed? -->

## Checklist

- [ ] I searched existing issues and known limitations before filing.
- [ ] I included the version/commit, OS/Node/host and exact command where applicable.
- [ ] The reproduction is sanitized: no secrets, credentials, raw sessions or personal data.
- [ ] This is not a security vulnerability (vulnerabilities go privately to SECURITY.md, never a public issue).
