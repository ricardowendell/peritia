# Pinned upstream reference

External comparison reference only. No upstream skill text is copied into
Peritia, and no runtime or test depends on the upstream repository.

| Field | Value |
| --- | --- |
| Repository | `https://github.com/mattpocock/skills` |
| Pinned commit | `1fffdf0c54d934d4cde43044cdf7477ec5284dfd` (2026-12-09) |
| Package | `mattpocock-skills` 1.3.2 |
| License | MIT (Copyright 2026 Matt Pocock) |
| Relevant surfaces observed | `grill-with-docs` (wrapper calling `grilling` and `domain-modeling`), `grilling`, `domain-modeling` |

## Observed behavior summary

- `grill-with-docs` asks the agent to call both the grilling and
  domain-modeling skills when sharpening a plan and creating docs.
- `grilling` maps a design tree into rounds, asks the frontier of available
  decisions with numbered questions and recommended answers, and waits for the
  user's answers before recomputing the frontier; the session ends when every
  branch is visited and no fact is left to look up before acting.
- `domain-modeling` actively challenges terminology, uses concrete edge-case
  scenarios and code cross-references, updates a glossary inline and offers
  ADRs sparingly for hard-to-reverse/surprising trade-offs. It assumes generic
  `GLOSSARY.md`/context-map file shapes, whereas Peritia discovers existing
  project knowledge owners and keeps domain modeling as a progressive reference.

## Boundary

This metadata is frozen for later A/B comparison; no comparison was run in this
slice. Upstream behavior is not claimed as better or copied into Peritia. If the
reference cannot be verified in a later environment, record it as unavailable
rather than guessing. Attribution remains with the upstream MIT project.
