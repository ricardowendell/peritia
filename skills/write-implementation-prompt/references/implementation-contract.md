# Implementation contract reference

This is the progressive reference for the `write-implementation-prompt` skill.
The prompt stays a human-readable Markdown file; the contract is a deterministic
projection that proves the prompt preserved the spec's REASONS, obligations and
exact scope.

## When the helper exists

If the repository ships `scripts/implementation-contract.mjs`, use it read-only:

```sh
node scripts/implementation-contract.mjs --spec docs/specs/SPEC-000N-name.md \
  --prompt docs/prompts/SPEC-000N-name.prompt.md --root . --json
```

Exit `0` means the contract holds, `1` means findings are printed, and `2` is a
usage or read error. To generate the prompt frontmatter digest without editing
the file, run the same command with `--stamp`; it prints the prompt with
`contract_sha` inserted or replaced on stdout and never writes.

When the helper is absent, follow the same conventions by hand. The helper is
optional and advisory; it is never a pdlc or review gate and it never changes
spec status or writes a prompt.

## Conventions

- **REASONS**: keep the sections `Requirements`, `Entities`, `Approach`,
  `Structure`, `Operations`, `Norms`, `Safeguards` and `Verification`.
- **Classification**: every non-path bullet starts with `[required]` or
  `[suggested]`. Mandatory spec obligations (`MUST`, `MUST NOT`) are
  `[required]`; preferences (`SHOULD`, `MAY`) and author suggestions are
  `[suggested]`. Never promote a suggestion or weaken a mandatory obligation.
- **Identity and origin**: cite stable `[OB-n]` and `[AC-n]` IDs from the spec,
  keep the obligation's modality word in the bullet, and name an origin with
  `(source: ...)` or an ID reference. Valid paraphrase survives as long as IDs,
  modality, classification and origin are preserved.
- **Scope**: declare exact repository-relative paths with `[write]` or `[read]`
  bullets followed by the path in backticks: writes only for files in the spec
  `files:` list, reads for existing read dependencies. Directories, globs and
  escaping paths are rejected.
- **Verification**: each acceptance criterion has a Verification bullet citing
  its `[AC-n]`. A missing test is waived only by an authorized exception of
  kind `documentation_only`, `spike`, `legacy_characterization` or
  `behavioral_refactor` that carries human authority, approver and reason.
- **Digests**: `spec_sha` binds the raw spec text; `contract_sha` binds the
  projected contract (spec digest, prompt body digest, items and scope) and is
  recomputed without `contract_sha` itself, so stamping is idempotent. A changed
  spec marks the old prompt stale; a changed prompt body changes the digest.
- **Semantics**: the validator reports `semantic_equivalence: "unknown"`. It
  checks structural conservation only; judging whether a paraphrase means the
  same thing remains a review task.
