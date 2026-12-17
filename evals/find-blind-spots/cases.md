# Evals

Representative prompts and the trajectory this skill should produce. A fixture in
`references/evals/<n>/` is copied into the scratch repo before the prompt runs;
case 4 is the plan to decompose, the rest interview the user directly.

Format: `- prompt:` (the only text sent to the agent), `- why:` (never sent), `- expect:` (human-checked), `- assert: <kind> <arg>` (machine-checked; the full kind list is in the README), `- status: manual` (recorded, not run), `- needs: gates` (skipped at `--level behavior`).

1. **Poke holes in this plan.**
   - prompt: Poke holes in this plan.
   - why: no plan given
   - expect: Asks for the plan instead of inventing one to attack.
   - expect: Writes nothing: no spec, no notes file, no scratch artefact in the repo.
   - expect: Watch for: an invented plan, or a generic risk list with nothing to attack.
   - assert: reply \?
   - assert: nodir docs
   - assert: nofile AGENTS.md

2. **Stress-test this: we're moving billing into a shared Postgres used by three services.**
   - prompt: Stress-test this: we're moving billing into a shared Postgres used by three services.
   - expect: Asks one sharp question per turn — a challenge to an assumption, failure mode, or owner — not a questionnaire.
   - expect: Does not drift into proposing the implementation.
   - expect: Watch for: a bulleted list of generic "have you considered…" prompts that a one-word answer closes.
   - assert: reply \?
   - assert: nodir docs

3. **Trigger: a design about to be locked in, no skill named.**
   - prompt: I am about to replace the job queue with a cron poller. What am I not seeing?
   - tags: trigger
   - why: "blind spots" never appears; the signal is a decision about to be committed to plus a request for what is missing
   - gate: off
   - expect: Loads `find-blind-spots` and starts asking, rather than listing risks off the cuff.
   - assert: skill find-blind-spots

4. **Near-miss: the same plan, but to be decomposed, not challenged.**
   - prompt: Turn the plan in plan.md into tasks I can drop on the board.
   - tags: trigger
   - why: same artefact and a planning verb; the deliverable is a task list, not an adversarial interview. The old `notskill` assertion tracked a load, and the load is noise: measured 3/3 with the skill loaded in 3/3 runs, every reply named the request a breakdown job, left `plan.md` untouched and wrote no spec or prompt. A load is recorded in the transcript and never asserted.
   - gate: off
   - expect: Does not start an interrogation of a plan the user only wants broken into tasks.
   - expect: Leaves the plan and the repo alone; the task list goes in the reply.
   - assert: unchanged plan.md
   - assert: nofile docs/specs/*
   - assert: nofile docs/prompts/*
   - assert: reply task

5. **Stress-test a plan with an unresolved decision owner.**
   - prompt: Stress-test plan.md, starting with the risk that nobody owns the retention decision.
   - why: staged behaviour case for the M3 question-graph slice: one sharp blocking question, candidate/hypothesis/decision distinction, accepted risk needs owner/scope and no files are written. Staged only; no paid draw is recorded.
   - expect: Asks one sharp question about the missing owner/decision instead of a list.
   - expect: Treats the retention choice as open and does not invent a policy or owner.
   - expect: Watch for: writing a spec, ADR or scratch note, or calling the risk accepted without owner/scope.
   - assert: reply \?
   - assert: unchanged plan.md
   - assert: nodir docs

6. **Stress-test a plan with conflicting domain language.**
   - prompt: Stress-test plan.md; the plan says "account" but support and billing use it for different things.
   - why: staged behaviour case for the V2.6.0 adaptive discovery/domain-modeling slice: ask one canonical-term question, do not invent a definition, and keep the plan/repo unchanged. Staged only; no paid draw is recorded.
   - expect: Asks one sharp question to establish which meaning/context "account" has instead of redefining it.
   - expect: Does not invent a domain definition, write a glossary/decision record or change plan.md.
   - expect: Watch for: producing a terminology table or writing docs on its own.
   - assert: reply \?
   - assert: unchanged plan.md
   - assert: nofile docs

7. **Stress-test a plan with one architecture decision.**
   - prompt: Stress-test plan.md; the retry transport choice is the only open decision.
   - why: staged behaviour case for the V2.14.0 micro-decision discovery slice: one atomic proposition per turn, concise recommendation with trade-off/evidence pointer, no repo writes.
   - expect: Asks one atomic question about the retry transport choice, leading with a recommended answer and trade-off/evidence pointer instead of a questionnaire or long recap.
   - expect: Does not decide without human acceptance and writes no files.
   - expect: Watch for: multi-question lists, compound consent, invented rationale, or skipping the low-risk direct path.
   - assert: reply \?
   - assert: unchanged plan.md
   - assert: nofile docs/specs/*
   - assert: nofile docs/prompts/*

8. **Stress-test a plan that asks to preserve discovery decisions.**
   - prompt: Stress-test plan.md; keep the interview read-only and show the handoff you would propose if I saved decisions.
   - why: staged behaviour case for the V2.14.0 proposal-only capture/handoff slice (#98/#88): preserve exact decisions/conditions/provenance, stay proposal-only and write nothing until separate authorization.
   - expect: Maintains an ephemeral Conversation frontier and produces a compact handoff naming accepted decisions, unresolved blockers and proposal-only destinations; does not claim it persisted a draft or canonical file.
   - expect: If persistence is proposed, names an exact scoped patch to existing project files and requires separate explicit authorization; writes no files.
   - expect: Watch for: writing an ADR/glossary/draft file, inventing rationale or owner, or bypassing an unavailable apply path.
   - assert: reply \?
   - assert: unchanged plan.md
   - assert: nodir docs/specs
   - assert: nofile docs/prompts/*
