# Implementation receipt reference

Progressive reference for the `implement-from-prompt` skill. The receipt is a
deterministic, evidence-bound projection of what was implemented and observed;
the prompt, spec Markdown and REASONS remain authoritative. The helper is
optional and advisory and never replaces tests or review.

## Validate before editing

If the repository ships `scripts/implementation-contract.mjs`, validate the
prompt read-only before touching code:

```sh
node scripts/implementation-contract.mjs --spec docs/specs/SPEC-000N-name.md \
  --prompt docs/prompts/SPEC-000N-name.prompt.md --root .
```

Stop and report instead of editing when the prompt is stale against its spec
(`stale-spec`, `stale-prompt`, `contract-digest-mismatch`), when a `[read]`
dependency is missing (`missing-read-dependency`) or when a blocking question
remains unresolved. Confirm the prompt's `[write]` targets are exact files and
never directories or globs.

## Reasoned reuse with bounded comparison

Before adding a helper, compare at most three existing candidate functions or
modules that overlap the prompt's Operations on behavior and fit. Reuse or
extend the best fit; when none fits, say why in the closeout note instead of
duplicating silently. An exhaustive search is not required; a bounded,
documented comparison is what makes reuse a reasoned default.

## Receipt closeout

If the repository ships `scripts/implementation-receipt.mjs`, validate the
receipt read-only:

```sh
node scripts/implementation-receipt.mjs --receipt receipt.json --context context.json --json
```

Exit `0` means the receipt holds, `1` means findings, `2` is a usage/read error.
Without the helper, record the same facts in the closeout by hand. The receipt
binds:

- spec id and digest, prompt path and body digest, contract digest, subject
  `base`/`tree` digests;
- exact `changed_files` matching the observed diff and staying inside the
  contract write targets;
- read-dependency snapshot (`path` + `sha256` digest) for every `[read]` path;
- a disposition for every `AC-n` and `OB-n`: `pass`/`satisfied` needs at least
  one resolved evidence reference (`run:<id>` to an observed run or
  `evidence:<predicate>` to a trusted evidence receipt); `fail`/`violated` or
  `unknown` do not pass;
- authorized exceptions (`documentation_only`, `spike`, `legacy_characterization`,
  `behavioral_refactor`) with `authority: "human"`, `approved_by` and `reason`.
  Only `documentation_only` and `spike` waive missing test evidence; the other
  kinds still require passing test evidence. `documentation_only` cannot cover
  code paths and `legacy_characterization` needs a characterization test path;
- observed runner outcomes (reused from `evaluateTestRun`): `failed`,
  `no_tests`, `collection_error`, `timeout`, `invalid` and `unknown` never pass;
- trusted evidence receipts validated through the shared evidence contract and
  gate; untrusted, stale, invalid or denied evidence fails closed;
- optional TDD chronology from a recorded transcript. It is reported as
  evidence with `quality_claim: "not_claimed"`; a claimed chronology without a
  transcript is unverified and a claim contradicting the transcript is
  rejected. It is never an AC pass condition or a quality grade.

Report only runs actually observed, state what was not run, and list the
receipt findings or fallback facts in the final output.
