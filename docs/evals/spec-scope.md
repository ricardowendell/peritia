# Exact `files:` path scope (SPEC-0138 / #32)

Deterministic, model-free evidence for the M3 exact-path rule. No eval-harness
assertion kind, command, manifest, pdlc or `docs/pipeline.md` change.

## Pinned inputs

| Field | Value |
| --- | --- |
| Checker | `scripts/lib/evals/speccheck.mjs` (`checkSpec`), CLI `scripts/spec-check.mjs` |
| Documentation | `CONTRIBUTING.md` § Spec file scope |
| New error rules | `files-entry-is-a-directory`, `files-entry-is-a-glob` |
| Test file | `scripts/lib/evals/speccheck.test.mjs` |
| Migrated corpus | `SPEC-0124` (36 files), `SPEC-0125` (22 files), `SPEC-0126` (17 files) |
| Queue check | 23 specs in `docs/specs/active/` |
| Node | v24.22.3 |

## Commands and results

```sh
node --test scripts/lib/evals/speccheck.test.mjs
# 26 tests, 26 pass, 0 fail

node --test scripts/lib/evals/*.test.mjs
# 575 tests, 575 pass, 0 fail

node --test scripts/lib/*.test.mjs
# 241 tests, 241 pass, 0 fail

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0138-exact-files-path-scope.md
# ok — contract holds

node scripts/spec-check.mjs --spec <each active SPEC-*.md>
# 23/23 exit 0 (all active specs; no directory/glob findings)

node scripts/eval.mjs check --root skills
# Parsed 127 case(s): 125 runnable, 2 manual; 125 fixture(s) staged. No findings.

node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

node scripts/check-sensor-parity.mjs
# 2/2 fixtures in parity
```

## Behavior

- `files:` entries are exact repo-relative file paths; there is no subtree
  expansion. A trailing `/` is an error `files-entry-is-a-directory`; an entry
  containing `*`, `?`, `[` or `]` is an error `files-entry-is-a-glob`; both name
  the offending entry and fire even without a `--base` diff.
- Exact entries keep exact set comparison against the diff: a declared untouched
  file is a warning (`files-declared-untouched`), a touched undeclared file is an
  error (`files-touched-undeclared`), and existing task/dependency/status rules
  are unchanged.
- The active queue migration replaces the three previous `/**` entries with
  their actual files, without changing historical Results or evidence. The
  active queue test in `speccheck.test.mjs` runs the real CLI over every active
  spec and requires exit 0.

## Limits

- A directory path without a trailing slash cannot be distinguished from a
  file path by a pure text checker; the documented rule and trailing-slash/glob
  rejection enforce the format. `pdlc` itself is not modified; #32's pdlc#80
  upstream proposal remains separate.
- No behavioral eval or paid draw; this is a structural local gate and
  documentation change only.
