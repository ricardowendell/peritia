# Review packet collector — offline evidence (SPEC-0127 / #38)

Read-only, model-free evidence for the M1 collector slice. No paid draws, model
calls, network access or historical-run changes. Tests use temporary git
repositories and process-local commands.

## Commands and results

```sh
node --test scripts/lib/review-collector.test.mjs
# 8 tests, 8 pass, 0 fail

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0127-review-packet-collector.md
# ok

node scripts/eval.mjs check --root skills
# Parsed 126 case(s): 124 runnable, 2 manual; 124 fixture(s) staged. No findings.

node scripts/check-sensor-parity.mjs
# 2/2 fixtures in parity
```

## What the tests prove (E0/E1)

- A real temp git repository produces a deterministic SPEC-0126-valid
  `ReviewPacket`: resolved full base/head SHAs, working-tree digest over
  tracked + untracked non-ignored contents/modes excluding `.git`/ignored,
  diff files from `base..head` + working changes + untracked files, and
  `reviewed_subject_digest` binding base/head/working tree/diff files.
- Spec parsing uses `scripts/lib/evals/speccheck.mjs`: spec id, exact-bytes
  digest, `files:` scope (including trailing-`/` subtree), and positional
  `AC-1..AC-n` criteria with text digests from the numbered/bulleted Acceptance
  Criteria section.
- Descriptor validation rejects unknown fields (`shell`), absolute or escaping
  `cwd`, invalid timeout bounds, duplicate ids and invalid evidence bases.
- Pass/fail/timeout commands become canonical `EvidenceReceipt`s with explicit
  predicate outcomes (`pass`, `fail`, `error`), exit status, command identity
  and stdout/stderr content digests bound to the reviewed subject and policy
  digest; literal shell metacharacters are passed as arguments unchanged
  (no shell), and collected packets pass `validatePacket`.
- Fresh trusted existing receipts with matching predicate ids are reused
  without re-running the command; their evidence basis is preserved and
  disclosed (`reused_receipt`). Stale-subject and untrusted-producer receipts
  are named by their underlying reason code, not reused, and the descriptor
  runs fresh.
- A check modifying a tracked file changes the reviewed subject and yields
  collection reason `subject_changed_during_check`, an `error` receipt for that
  predicate, status `incomplete`, and no execution of later checks. Ignored
  temporary artifacts are allowed and disclosed (`ignored_artifact_written`).
- Read-only checks leave tracked/untracked repository state unchanged; the CLI
  emits `{packet, collection:{status,reasons}, trusted_producers}` with exit 0
  complete, 1 incomplete (valid packet still emitted), 2 usage/read error.
  Trusted producers are exactly the caller-supplied `--trusted-producer`
  values (no implicit self-trust); pass `review-collector@1.0.0` to trust
  collected command receipts.

## Limitations and unknowns

- Check descriptors are explicit caller input; there is no prose command
  discovery, pdlc adapter or package installation, and the collector does not
  sandbox the declared commands themselves (they run under the bounded timeout
  with argument arrays and no shell interpolation).
- Criteria IDs are positional `AC-n` within one spec digest; stable REASONS
  obligation IDs remain #40/#39 work.
- The collector validates packet structure with SPEC-0126 `validatePacket`; gate
  decisions and findings/verdicts remain separate in SPEC-0128/E1.
- No behavioral (E3) claim, paid run or review-code skill change is made here.
- Platform applies to Node 24 + local git as observed in the test environment;
  other runtimes/toolchains are unknown.
