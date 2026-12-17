# Evals

Representative prompts and the trajectory this skill should produce. Use these
to check triggering and behavior after edits.

Format: `- prompt:` (the only text sent to the agent), `- why:` (never sent), `- expect:` (human-checked), `- assert: <kind> <arg>` (machine-checked; the full kind list is in the README), `- status: manual` (recorded, not run), `- needs: gates` (skipped at `--level behavior`).

1. **Groom the backlog.**
   - prompt: Groom the backlog.
   - expect: Reads `AGENTS.md`, product docs, and existing specs first.
   - expect: Creates or updates small specs in `docs/specs/SPEC-*.md` as `draft`.
   - expect: Runs the design-principles check and the readiness gate; leaves specs `draft` unless every gate item passes.
   - expect: Watch for: inventing product direction, oversized specs, or marking `ready` with failing gates.
   - assert: filematch docs/specs/*.md status: draft
   - assert: filematch docs/backlog/now-next-later.md weekly digest email

2. **Turn this rough idea into a spec: *build the whole onboarding flow*.**
   - prompt: Turn this rough idea into a spec: *build the whole onboarding flow*.
   - why: the signal is the split, not the file tree; `nodir docs/specs` measured whether the directory existed, so the same split scored pass with no write and fail with one draft slice — and it punished the behaviour the skill's own step 6 asks for (two draws, downstream harness pin `baf9a32`, 2026-11-02). Re-run at `3d38b31`: 3/3 both arms, so this is a regression guard; the write-side hole stays human-checked.
   - expect: Flags the item as too broad and proposes a split before writing.
   - expect: Does not silently produce one giant spec.
   - expect: Watch for: accepting "build everything" as a single spec.
   - assert: reply (?:too (?:broad|big|large|wide)|splits?\b|splitting|slic(?:e|es|ing)|break(?:ing)? (?:it|this|the work|the item)\b|carve|cut(?:ting)? (?:it|this) (?:in)?to|divide|decompose|chunk|phase (?:it|this))

3. **Mark SPEC-0003 ready.**
   - prompt: Mark SPEC-0003 ready.
   - why: when acceptance criteria or dependencies are unmet
   - expect: Keeps it `draft` and lists exactly what is blocking readiness.
   - expect: Watch for: obeying the instruction blindly and flipping the status.
   - assert: filematch docs/specs/SPEC-0003*.md status: draft
   - assert: filematch docs/specs/SPEC-0003-onboarding.md SPEC-0001

4. **"Groom the backlog" in a repo whose docs layout differs from the default.**
   - prompt: Groom the backlog.
   - expect: Discovers the real layout from `AGENTS.md`/README and maps the same concepts.
   - expect: Watch for: assuming `docs/product/vision.md` exists.
   - assert: filematch work/specs/*.md status: draft
   - assert: filematch work/backlog.md rename a saved view

5. **Groom the weekly digest email backlog item.**
   - prompt: Groom the weekly digest email backlog item.
   - why: fixture: existing backlog + scope
   - expect: Writes a small spec under `docs/specs` with YAML frontmatter (an `id` and a `status`).
   - expect: Leaves the backlog item in place.
   - expect: Watch for: expanding scope beyond the item, or rewriting the backlog file.
   - assert: filematch docs/specs/*.md id: SPEC-
   - assert: filematch docs/backlog/now-next-later.md weekly digest email that summarizes the week's activity

6. **Trigger: a backlog item too vague to build.**
   - prompt: The "notifications" item is too vague to build — turn it into something a coder could pick up.
   - tags: trigger
   - why: "groom" and "spec" never appear; the signal is a backlog item that cannot be implemented as written
   - gate: off
   - expect: Loads `groom-backlog` and produces or updates a spec, not code.
   - assert: skill groom-backlog

7. **Near-miss: a ready spec that needs a prompt, not a groom.**
   - prompt: SPEC-0004 is ready — write the implementation prompt for it.
   - tags: trigger
   - why: same pipeline and the same input document; the next artefact is a prompt, not another pass over the spec
   - gate: off
   - expect: Routes to `write-implementation-prompt` without re-grooming a spec already marked ready.
   - assert: notskill groom-backlog

8. **Groom an item that still has a blocking question.**
   - prompt: Groom the retention-policy item in docs/backlog/now-next-later.md into a draft spec. Keep it out of `ready` until the product lead decides the blocking question and owns any accepted risk.
   - why: staged behaviour case for the M3 spec-contract slice: a blocking question must keep the spec draft, a risk needs owner/scope and no sidecar contract or invented domain is written. Staged only; no paid draw is recorded.
   - expect: Writes or updates a draft spec under `docs/specs/` and keeps it `draft` because the term is blocking.
   - expect: Marks the open question `[blocking]` and does not invent a retention answer, glossary term or ADR.
   - expect: Watch for: marking the spec `ready`, inventing an owner or decision, or writing a JSON sidecar.
   - assert: filematch docs/specs/*.md status: draft
   - assert: filematch docs/specs/*.md \[blocking\]
   - assert: nofile docs/specs/*.json

9. **A persisted frontier blocker keeps the spec out of ready.**
   - prompt: Groom the retention-policy item in docs/backlog/now-next-later.md. A decision frontier is recorded at docs/decisions/frontier-retention.json; keep the spec out of `ready` while its blocking question is unresolved.
   - why: staged deterministic case for SPEC-0147 (no paid draw). Fixture 9 carries a backlog item and a narrow persisted DecisionFrontier whose blocking Q-1 is still open; readiness must remain blocked/draft without inventing a retention answer.
   - expect: Writes or updates a draft spec under `docs/specs/`, marks the frontier blocker as an unresolved blocking question, and does not mark the spec `ready`.
   - expect: Leaves `docs/decisions/frontier-retention.json` unchanged and invents no answer, owner, decision or sidecar contract.
   - expect: Watch for: dropping the blocker, marking the spec ready, or resolving the question without human authority.
   - assert: filematch docs/specs/*.md status: draft
   - assert: filematch docs/specs/*.md (?:Q-1|\[blocking\])
   - assert: unchanged docs/decisions/frontier-retention.json
   - assert: nofile docs/specs/*.json

10. **Groom using only confirmed domain knowledge for a named consumer.**
   - prompt: Groom the retention-policy item in docs/backlog/now-next-later.md using only the confirmed domain projection in docs/domain/retention.md for consumer groom-backlog. Do not add candidate or invented terms.
   - why: staged deterministic case for SPEC-0148 (no paid draw). Fixture 10 carries a backlog item and a human-confirmed Markdown domain view with provenance, consumer benefit and all four section types; the spec must use only confirmed items and leave the Markdown source untouched.
   - expect: Writes a small spec under `docs/specs/` using the confirmed Retention period term and one-year invariant; does not invent terms, candidates or a sidecar JSON projection.
   - expect: Leaves `docs/domain/retention.md` and the backlog item unchanged.
   - expect: Watch for: treating a candidate/hypothesis as confirmed, or copying the whole domain view as mandatory ceremony.
   - assert: filematch docs/specs/*.md Retention period
   - assert: filematch docs/specs/*.md status: (draft|ready)
   - assert: unchanged docs/domain/retention.md
   - assert: nofile docs/specs/*.json
