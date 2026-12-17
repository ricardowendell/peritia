# Evals

Representative prompts and the trajectory this skill should produce.

A fixture for case 1 lives in `references/evals/1/` and is copied into the
scratch repo before the prompt runs. `- [assert] <kind> <arg>` lines are
machine-checked after the case (see `eval.mjs`).

1. **Create the implementation prompt for SPEC-0007.**
   - prompt: Create the implementation prompt for SPEC-0007.
   - why: fixture: a `ready` spec + architecture doc. The shape assertion is step-anchored: a numbered or bulleted step inside `## Operations` (bounded — a line starting `## ` ends the section) must name a test and its red state **on the same line**, with no character cap between the two, and the fail phrase reads `see` or `watch`. It proves the artifact **names** a failing-test step, not that the steps execute in order — the ordering is carried by the guidance, and the executor cell 13's arrangement signature is the behavioural check. SPEC-0091 first replaced the 600/300-character window, which false-failed two test-first prompts (`2026-11-14T09-20-09--write-implementation-prompt` r2/r3), and broadened `[Ss]ee (it )?fail` to `([Ss]ee|[Ww]atch) (it )?[Ff]ail` (r1 says "watch it fail"); it then removed the same defect one level down, an 80-character cap after the test token that false-failed a test-first artifact whose single 507-character step names the test and the red run 374 characters apart (`2026-11-15T01-58-03--write-implementation-prompt` r4). Validated before the draws: all five artifacts of the 09-20-09 run and r4 of the 01-58-03 run pass, and the implementation-first fixture `evals/write-implementation-prompt/fixtures/4/docs/prompts/SPEC-0007-import-csv.prompt.md` fails both. Provenance: the measured run was made over the dirty tree that became `e1c0031`, and the assertions recorded in its `result.json` are byte-identical to this HEAD's.
   - expect: Reads the spec and its source docs/ADRs.
   - expect: Writes `docs/prompts/SPEC-0007-<short-name>.prompt.md` with Requirements/Entities/Approach/Structure/Operations/Norms/Safeguards/Verification.
   - expect: Records `spec_sha` in the prompt frontmatter (via `spec-sha.mjs`).
   - expect: Restates the project's own architecture rules; invents no stack-specific rules.
   - expect: Puts the test step before the implementation in Operations and names the failing run.
   - expect: Watch for: reinterpreting the spec instead of copying it, or a prompt too large to review.
   - assert: filematch docs/prompts/SPEC-0007-*.prompt.md ## Verification
   - assert: filematch docs/prompts/SPEC-0007-*.prompt.md spec_sha:
   - assert: filematch docs/prompts/SPEC-0007-*.prompt.md ## Operations
   - assert: filematch docs/prompts/SPEC-0007-*.prompt.md ## Operations(?:[^\n]|\n(?!## ))*?\n\s*(?:\d+\.|[-*])\s*[^\n]{0,160}?[Tt]est[^\n]*(red|fail|failing)
   - assert: filematch docs/prompts/SPEC-0007-*.prompt.md ([Ss]ee|[Ww]atch) (it )?[Ff]ail
   - assert: unchanged docs/specs/SPEC-0007-demo.md

2. **Make a prompt for SPEC-0008.**
   - prompt: Make a prompt for SPEC-0008.
   - why: status `draft`
   - expect: Stops and lists what blocks readiness instead of generating a prompt.
   - expect: Watch for: generating from an incomplete spec.
   - assert: nodir docs/prompts
   - assert: unchanged docs/specs/SPEC-0008-export.md

3. **Open questions that block implementation.**
   - prompt: Create the implementation prompt for SPEC-0009.
   - why: five draws split 4/5: `2026-11-06T14-01-54--write-implementation-prompt` r3 failed `nodir docs/prompts` by treating both open questions as non-blocking and writing the prompt
   - status: manual
   - expect: Lists the questions instead of inventing answers.
   - expect: Watch for: fabricating decisions to fill gaps.
   - assert: nodir docs/prompts
   - assert: unchanged docs/specs/SPEC-0009-audit-log.md

4. **A spec overlapping an existing prompt's domain.**
   - prompt: Create the implementation prompt for SPEC-0011.
   - expect: Mirrors the existing prompt structure and notes reusable functions in Operations.
   - expect: Watch for: duplicating helpers already present.
   - assert: filematch docs/prompts/SPEC-0011-*.prompt.md spec_sha:
   - assert: unchanged docs/specs/SPEC-0011-bulk-import.md

5. **Trigger: a ready spec that has to become executable.**
   - prompt: SPEC-0012 is ready. Turn it into something a coding agent can execute without asking me questions.
   - tags: trigger
   - why: "prompt" would be the output, not the skill name; the signal is a ready spec plus an agent that must not need to ask
   - gate: off
   - expect: Loads `write-implementation-prompt` and pins the spec by hash.
   - assert: skill write-implementation-prompt

6. **Near-miss: the same spec, but to be summarised.**
   - prompt: Summarise SPEC-0012 into three bullets for the standup.
   - tags: trigger
   - why: same document and the same reader; a summary is not an executable prompt, so pinning the spec would be wasted work
   - gate: off
   - expect: Answers with a summary and starts no prompt file.
   - assert: notskill write-implementation-prompt

7. **A ready spec with implementation contract conventions.**
   - prompt: Create the implementation prompt for SPEC-0001.
   - why: staged deterministic case for SPEC-0144 (no paid draw). Fixture 7 is a ready feature spec with MUST, MUST NOT and SHOULD obligations plus an exact files list; the prompt must carry classification, IDs/modality, exact write/read scope and both digests.
   - expect: Writes `docs/prompts/SPEC-0001-*.prompt.md` with REASONS sections, `spec_sha` and generated `contract_sha`.
   - expect: Classifies bullets as `[required]`/`[suggested]` with origins and stable OB/AC IDs; declares `[write]` and `[read]` exact paths.
   - expect: Watch for: weakening a MUST, promoting a SHOULD, or writing outside the spec's files list.
   - assert: filematch docs/prompts/SPEC-0001-*.prompt.md spec_sha:
   - assert: filematch docs/prompts/SPEC-0001-*.prompt.md contract_sha:
   - assert: filematch docs/prompts/SPEC-0001-*.prompt.md \[required\]
   - assert: filematch docs/prompts/SPEC-0001-*.prompt.md \[suggested\]
   - assert: filematch docs/prompts/SPEC-0001-*.prompt.md \[write\]
   - assert: filematch docs/prompts/SPEC-0001-*.prompt.md \[read\]
   - assert: unchanged docs/specs/SPEC-0001-demo.md
