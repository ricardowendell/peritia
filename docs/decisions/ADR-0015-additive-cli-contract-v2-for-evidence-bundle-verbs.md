# ADR-0015: Additive CLI contract v2 for evidence bundle export and inspection verbs

- **Status:** Accepted
- **Date:** 2026-12-21
- **Authority:** human — `V2.32.0` planning authorization for `#119 EV3` (`TASK-249`) to groom the additive typed evidence-family verbs `export` and `inspect-bundle` with an explicit versioned CLI contract; recorded from the approved planning direction and not a self-approval of unrelated CLI-family migrations or policy changes.
- **Source:** [SPEC-0223](../specs/active/SPEC-0223-portable-evidence-bundle-manifest-export-inspect.md), [ADR-0011](ADR-0011-commander-cli-runtime-dependency.md), [SPEC-0209](../specs/active/SPEC-0209-evidence-cli-family-commander-migration-and-retirement-criteria.md), issues `#119`/`#122`, [`docs/cli.md`](../cli.md), [`docs/architecture.md`](../architecture.md)

## Context

Issue `#119` requires explicit portable evidence export and read-only bridge
inspection DX. The current evidence CLI family is Commander-owned and
read-only (`peritia evidence run|audit|status|list|show|explain|pending|context`),
covered by the hash-pinned `cli-contract-v1` fixture. Adding verbs necessarily
changes the observable top-level/evidence help and verb registry. `ADR-0011`
and `SPEC-0209` require a human-approved versioned CLI contract decision before
any such observable change, and the existing evidence verbs are classified
`forward-read-only` while export is an explicit write.

## Decision

1. **Allowed additive verbs:** `SPEC-0223` may add exactly two evidence-family
   verbs: `peritia evidence export --run <id> --output <path>` (explicit write)
   and `peritia evidence inspect-bundle <path>` (read-only), both registered in
   the typed Commander evidence family under `src/cli/**`. No other verb,
   option, alias, help text, exit or behavior change is authorized; existing
   `evidence run|audit|status|list|show|explain|pending|context` behavior is
   unchanged.
2. **Versioned contract rule:** `cli-contract-v2` is the named successor
   contract. `scripts/lib/fixtures/cli-contract-v1.json` stays byte-identical
   and SHA-256-pinned as historical provenance; active CLI contract tests
   validate the current observable contract against the new frozen
   `cli-contract-v2.json` fixture/digest, with migration/negative tests proving
   every existing v1 case is unchanged apart from the documented additive root/
   evidence help, verb registry/error surface and new verb cases. The v1 fixture
   is explicitly superseded as the active oracle by this decision; it is not
   silently rewritten or deleted.
3. **Effect classification:** existing evidence verbs and `inspect-bundle` keep
   `forward-read-only`; `export` has an explicit additive
   `forward-explicit-write` classification in registry/tests. Commander parser
   handlers remain pure/effect-free and forward to the legacy script/adapter;
   no filesystem/process/network/trust policy lives in parser callbacks, and no
   new runtime dependency is introduced.
4. **Documentation and rollback:** `docs/cli.md`, `docs/architecture.md` and
   evidence-family tests state that the family is mixed read-only plus an
   explicit-export verb. Rollback removes the two verbs and restores the v1
   active oracle without rewriting historical v1 fixture bytes.
5. **Scope limit:** this decision authorizes only the additive verbs and
   versioned contract needed by `SPEC-0223`; it does not authorize migration of
   other CLI families, new flags/verbs beyond these two, network/model effects
   or changes to the frozen archive/authority model.

## Consequences

- The two verbs become public CLI surface with a documented versioned contract
  and migration tests; existing read-only guarantees and frozen v1 provenance
  remain visible.
- The active CLI contract advances to v2 and tests must enforce additive-only
  differences; `docs/cli.md`/architecture wording must stop calling the whole
  evidence family read-only.
- No dependency, storage, schema/authority uplift, merge authority, paid draw
  or unrelated CLI migration is granted.
