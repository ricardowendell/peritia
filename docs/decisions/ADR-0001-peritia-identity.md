# ADR-0001: Rename agent-skills to Peritia

- **Status:** Accepted
- **Date:** 2026-12-15

## Context

The repository began as `agent-skills`, a catalog of authored skills for a
product-thinking workflow. It now also carries deterministic helpers and sensors,
contracts, an evaluation harness, published evidence and the proposed V2 strategy
for a composable neuro-symbolic engineering capability library. The old name
describes only one interface (skills) and no longer represents the project's
intended scope.

## Decision

Rename the GitHub repository from `ricardowendell/agent-skills` to
`ricardowendell/peritia` and adopt the project name **Peritia** — from Latin
*peritia*, meaning skill, experience or expertise — with the tagline “Knowledge
into capability. Capability into evidence.” Peritia is a portable, composable,
neuro-symbolic engineering capability library for AI agents.

Skills remain an important interface for consuming capabilities, but they are not
the architectural boundary of the project. This transition is a rebrand and
compatibility pass, not architectural evolution: V1.0 (`v1.0.0`, `88f517c`) stays
the historical baseline and the V2 proposals remain proposed, not accepted.

## Compatibility and scope decisions

- **Changed:** GitHub repository name, description and topics; local `origin`
  URL; current README, contributor docs, documentation map, integration paths,
  package repository/homepage/description, backlog project label and strategy
  document naming notes and canonical repository links; decision record added.
- **Preserved:** the GitHub repository ID (`1428878424`) and its history; tags,
  including `v1.0.0`, and historical releases; issues, native milestones and
  closed issue history; all skill identifiers, `SKILL.md` frontmatter, discovery
  and install paths; script/executable names and output contracts; evaluation
  fixture and case identifiers; provider configuration; historical specs,
  changelogs, inbox notes, backlog records, eval evidence and run records.
- **Package name:** `package.json` stays `agent-skills` (private, never
  published); no `peritia` package was published or registry-checked. Renaming
  published package names or CLI commands needs external-consumer evidence and is
  deferred.
- **Local machine:** the checkout directory was renamed from
  `~/code/personal/public/agent-skills` to `~/code/personal/public/peritia`;
  active local references in `~/.config/opencode/AGENTS.md`, `opencode.json`,
  `SKILL-SOURCES.md` and the `~/.local/bin/related*` shims now use the new path.
  Pre-existing unrelated changes in the local `~/.config/opencode` repository
  were preserved.
- **Known limitations:** old GitHub URLs rely on GitHub redirects; references in
  historical records keep the old name intentionally; strategy document filenames
  with `agent-skills` are preserved for link stability; external repositories or
  automation referencing the old name need their own follow-up.

## Alternatives considered

- **Keep `agent-skills`:** rejected — the name narrows the project to skills and
  understates contracts, deterministic tools and evidence.
- **Create a new repository:** rejected — it would split issue, milestone,
  release and commit history and lose redirects.
- **Rename packages, binaries or skills too:** rejected — no evidence of a
  beneficial breaking change; existing interfaces stay stable.

## Consequences

The rename is visible in current documentation, metadata and the canonical
GitHub URL; history and evidence keep the old name as provenance. No architecture
or behavior changes are made, and the V2 implementation initiative remains
separate work. Follow-up migration items are any external repositories referencing the old URL
and a future package name decision if a distribution is ever published.
