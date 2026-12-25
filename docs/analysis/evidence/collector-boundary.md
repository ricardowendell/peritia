# Review collector boundary — exact paths, read failures, closure and effects

Protocol reference for `scripts/lib/review-collector.mjs` (SPEC-0175, V2.20.0
evidence-integrity slice; extended by SPEC-0244, V2.34.0 `#135` S2). The
collector is a read-only, model-free producer of v1 `ReviewPacket` artifacts.
It reads Git facts, a repository-relative spec and caller-authorized check
descriptors; it never writes repository source, never uses a shell, never opens
the network and never installs or discovers commands implicitly. It produces
in-memory deep-frozen execution facts but performs no store or bundle write.

## Boundary and non-sandbox statement

- Before/after subject and ignored snapshots are **not a sandbox**. They detect
  persistent changed state between observations; they do not prevent arbitrary
  side effects by a caller-authorized command and cannot observe a mutation that
  is restored before the after-snapshot (change-and-restore).
- Descriptor commands remain explicit caller-authorized commands: `command` +
  `args` arrays are executed with `spawnSync(..., { shell: false })` in a
  validated `cwd`. There is no prose command discovery, shell execution, syscall
  tracing or process isolation.
- `environment` is explicit per descriptor: an `env_allowlist` passes the child
  exactly the allowlisted names present in `process.env` (missing names omitted,
  empty allowlist passes an empty object); absent allowlist inherits the
  collector's `process.env` unchanged and records `environment_inherited` for
  that predicate. Environment identity hashes effective name/value pairs into a
  canonical digest; values are never returned in identities, receipts, facts or
  closure. This is observation, not host isolation.
- `isolation` is an explicit declaration (`none` or `required`, default
  `none`). No isolated-workspace implementation exists: `isolation: "required"`
  is refused with `isolation_unavailable`, `incomplete` status and no receipt or
  fact, never executed unsandboxed. Closure reports `sandbox: "none"` and
  `isolated_workspace: "unavailable"` and makes no sandbox claim.
- Runtime approval is enforced: a descriptor with `approval: true` executes
  only when the caller passes `approved: true` (a boolean option; any other
  defined value throws `approved must be boolean`). Without it the descriptor is
  refused with `approval_required_not_granted`, `incomplete` status and no
  receipt or fact. The packet check's existing `approval` field is unchanged.
- `effect_class` is a declared effect classification, not a permission or a
  sandbox. Missing `effect_class` defaults to explicit `unknown` and `unknown`
  is never treated as `read_only`.
- `collection.reasons` and `collection.disclosures` record normalizations and
  limitations; `collection.closure` states the closed/open input domains and
  observed/unknown identity values; `collection.facts` carries in-memory
  immutable execution facts. Errors in JSON/CLI invocation are fail-closed;
  unreadable or unverified required inputs yield a valid packet with
  `status: "incomplete"` (CLI exit 1) rather than a silent pass.
- The v1 `ReviewPacket` `checks` schema is unchanged (`id`, `required`, optional
  `approval`, optional `accepted_bases`). Normalized `effect_class`, bounds and
  defaults are recorded in the normalized descriptor/policy digest, collection
  reasons/disclosures and receipt inputs (`command:<id>`, `effect_class:<id>`).
- Closed descriptor extensions are optional: `env_allowlist`, `oracle`,
  `isolation`, `dependency_paths`, `input_paths`. Each appears in the normalized
  descriptor and therefore changes the policy digest only when supplied.

## Exact Git/NUL path handling, ordering and digest framing

- Git path listings use `-z` and are split on NUL only. Whitespace, tabs,
  newlines, leading/trailing spaces and Unicode are preserved; `splitNul` never
  trims. An empty trailing field from the final NUL terminator is ignored.
- Ordering uses UTF-16 code-unit comparison (`a < b ? -1 : a > b ? 1 : 0`), not
  `localeCompare` and not locale-sensitive collation. The same comparator orders
  diff paths, ignored paths, working-tree entries, submodule problems,
  collection and receipt ids, normalized descriptor new-field arrays,
  identity entries and `collection.facts` by `check_id`.
- Digests use the exported length-prefixed framing
  `frameEntriesDigest(domain, entries)` (frame version `review-collector:v2`):
  every component (version, domain, entry count, field count, each field) is
  prefixed by `<UTF-8 byte length>:`. Newlines, tabs, colons, whitespace, Unicode
  or separator-like text in a path cannot collide with another field or entry.
  `workingTreeDigest` and the ignored snapshot both use this framing.
- `diffFiles(root, base, head)` is the sorted union of raw NUL paths from
  `git diff --name-only -z base head`, `git diff --name-only -z head` and
  `git ls-files --others --exclude-standard -z`.
- `reviewedSubjectDigest` binds resolved full `base`/`head` SHAs,
  `working_tree_digest` and the exact sorted `diff_files` array through
  `digestOf` canonical JSON.
- Spec frontmatter `files:` scope entries are declarations (YAML strings) and
  retain their existing `.trim()`/leading-`./` normalization; the `--spec` path
  itself is exact and not trimmed.

## Read failures and Git failures

Filesystem states are distinguished instead of collapsing to `missing`:

| State | Filesystem condition | Digest marker | Collection behavior |
| --- | --- | --- | --- |
| missing | `ENOENT`/`ENOTDIR` on lstat/read/readlink | `missing` | explicit `working_tree_input_missing` / `ignored_input_missing` reason; a tracked deleted file is an observable deletion state |
| unreadable | any other error, e.g. `EACCES`, `EPERM`, `EIO`, `EISDIR` | `unreadable:<code>` | explicit `working_tree_input_unreadable` / `ignored_input_unreadable`; required input fails closed to `incomplete` |
| unverified | non-regular file (FIFO/socket/device) or unverifiable submodule | `unverified` / `gitlink-unverified` | explicit `working_tree_input_unverified` / `ignored_input_unverified`; required input fails closed to `incomplete` |

- Spec reads: missing spec is `spec file not found: <path>`; permission/IO/dir
  failure is `spec file unreadable: <path> (<code>)`; a symlink resolving outside
  the repository is `spec path escapes repository: <path>`.
- Git invocation failures (spawn error, signal, nonzero exit, NUL/stage parse
  error, max-buffer overflow) throw an explicit `git ... failed: <reason>`
  error; they are never converted to an empty or missing snapshot. The old
  `allowFailure` collapse in the ignored snapshot is removed.
- If the initial working-tree scan has required unreadable/unverified inputs,
  collection sets `status: "incomplete"`, records the named reasons, blocks
  reuse of existing receipts (`reuse_blocked_subject_unverifiable`) and skips
  descriptor execution (`checks_skipped_subject_unverifiable`).
- If an ignored snapshot fails during a check, the reason is
  `ignored_snapshot_failed`, the check receives an `error` receipt (no
  execution fact because the process was not spawned) and status is
  `incomplete`. If the after-scan or after-diff fails (for example repository
  metadata was damaged during a check), the reason is
  `subject_verification_failed`, the check receives an `error` receipt and a
  matching `error` execution fact, and status is `incomplete`.

## Subject and input-closure semantics

| Input | Defined semantics | Unknown-closure handling |
| --- | --- | --- |
| Tracked + untracked non-ignored files | Exact path, executable/file mode, full content SHA-256 in `working_tree_digest`; range diff in `reviewed_subject_digest` | Full bytes hashed every observation; no caching/sampling |
| Symlinks | Link path + exact `readlink` target string digest; target content is **not** followed. A tracked target inside the repo is covered by its own path. | Target content outside repo (or ignored target) is outside closure; changes to it are not observed |
| Submodules / gitlinks | Mode `160000` paths from `git ls-files --stage -z`; digest includes index gitlink SHA, nested `HEAD` and clean status. A dirty, uninitialized, non-directory, invalid or unreadable nested checkout is marked unverified and collection is `incomplete` (`submodule_dirty_unverified` / `submodule_uninitialized` / `submodule_unverified`). Nested ignored content is not in closure. | Dirty/uninitialized nested closure is not assumed unchanged: fail closed `incomplete`, no checks executed when initial state is unverified |
| Ignored/generated config and outputs | Excluded from `working_tree_digest` by design; snapshotted via `git ls-files --others --ignored --exclude-standard -z` before/after each executed check. Persistent writes during a check yield `ignored_artifact_written`. | Relevance is explicitly unknown (`ignored_input_closure_unknown` when inputs are undeclared or no facts exist); declared `read_only` writes fail closed (`read_only_effect_violation`, `incomplete`, error receipt); `writes_ignored` and default `unknown` writes are disclosed but keep `complete` if the subject is unchanged. Pre-existing ignored edits, edits after the after-snapshot, and changed-and-restored ignored files are not detected |
| Environment identity | Effective environment name/value pairs are hashed by `environmentIdentity` (`check-environment` canonical digest; `inherit` or `allowlist` mode, count, digest). Receipts and facts carry the digest, never values. | Effective environment identity is reported as observed (`environment_identity_observed`) when executed facts exist, otherwise `environment_identity_unknown`. Reused receipts do not supply closure facts, so a collection that only reuses receipts reports identity `unknown` by design even though the receipt itself records its observed identity. Environment inheritance is disclosed per predicate (`environment_inherited`). |
| Tool identity | The command is resolved to an existing regular file: a command with `/` or absolute is resolved against the contained `cwd` (or used as absolute) and `realpath`-resolved; a bare command searches the effective `PATH` (allowlist `PATH` in allowlist mode, inherited `process.env.PATH` in inherit mode) split by the host delimiter, taking the first existing regular file. `ToolIdentity` records command, `resolved_path` (`null` when unresolved) and canonical digest. | An unresolved tool yields `resolved_path: null`, the execution-time `tool_identity_unknown` disclosure/reason and an `error` spawn receipt if spawning fails; it blocks reuse (`reuse_blocked_identity_unknown`) but does not skip execution. Closure `tool_identity` is observed only when every executed fact resolved a path, else `unknown`. No version query or binary hash is performed. |
| Declared dependency/relevant inputs | `dependency_paths` and `input_paths` are explicit arrays of unique repository-relative files, validated and normalized to sorted `/` paths. Each is resolved inside the real repository root with `resolveContainedRealPath` and observed with `observePathEntry` (regular files only; symlinks are link/target-only and never followed; bounded reads use the existing `MAX_OBSERVED_FILE_BYTES`). Observed entries form `inputIdentity` (`check-inputs` canonical digest over sorted `{path, digest, bytes}`); omitted fields use the explicit undeclared identity (`declared: false`, empty entries, `digest: null`), while empty arrays mean declared with no files. | A failure emits one reason per failing path sorted by kind then path with the predicate: missing -> `descriptor_input_missing`; unreadable/bound error -> `descriptor_input_unreadable`; symlink/directory/other/containment escape -> `descriptor_input_unverified` (message carries detail). Any failure sets `incomplete`, refuses reuse/execution and produces no receipt or fact. Closure `dependency_identity` and `ignored_relevant_closure` are observed only when every executed fact declared that input kind; undeclared remains `dependency_identity_unknown` / `ignored_input_closure_unknown`. Declared input failures are detected at context observation before approval/isolation preconditions. |

### Mutation detection limits

- Persistent tracked or untracked mutation during a check changes
  `reviewed_subject_digest` after the check: reason
  `subject_changed_during_check`, an `error` receipt for that predicate, a
  matching `error` execution fact using the receipt's discarded output values,
  status `incomplete`, and later checks are not executed.
- Persistent ignored mutation during a check is detected by snapshot comparison
  and treated as disclosed/`writes_ignored`, or fail-closed/incomplete under a
  declared `read_only` class, or fail-closed/incomplete when ignored inputs are
  unreadable/unverified.
- Change-and-restore mutations (tracked or ignored) can be undetected because
  only before/after states are compared. This is tested and documented as a
  limitation, not a sandbox guarantee.
- Subprocess failures never become passing receipts: spawn errors, timeouts,
  signals, max-buffer overflow and nonzero exits yield explicit `error`/`fail`
  results, never `pass` or a crash.

## Oracle, outcomes and receipts

- Every descriptor has a normalized exit-code oracle: default
  `{ kind: "exit_codes", accepted_exit_codes: [0] }`; custom declarations must
  have exactly `kind` and `accepted_exit_codes`, `kind: "exit_codes"`, and a
  non-empty array of unique integers `0..255`, sorted ascending. Invalid input
  throws an error whose message names `oracle`.
- Oracle assertion text is exactly `exit==0` for `[0]`, otherwise
  `exit in [<sorted codes joined by ",">]` (for example `exit in [0,3]`).
- `runBoundedCheckProcess` remains oracle-free: timeout, overflow, signal and
  spawn errors are `error`; exit `0` is `pass`; other integer exits are `fail`.
  The collector then applies the descriptor oracle: accepted exit -> `pass`
  with message `exit <status>`, unaccepted integer exit -> `fail` with message
  `exit <status>`, and error/timeout/overflow/signal remain `error` regardless
  of accepted codes; a non-integer exit returns `error` with
  `exit status unavailable`. The pure helper also preserves `unknown` and
  `not_applicable` separately and never maps them to pass/fail; the collector
  never emits those two outcomes.
- `commandReceipt` keeps the frozen v1 packet/receipt schema and keys. Receipt
  `inputs` start with the existing five refs unchanged (`command:<id>` digest of
  `{command,args,cwd,timeout_ms,max_output_bytes,effect_class}`,
  `effect_class:<id>` digest of `{effect_class}`, `stdout:<id>` exact-bytes
  sha256 digest, `stderr:<id>` exact-bytes sha256 digest, `result:<id>` digest
  of `{outcome,message,exit}`), followed in order by the identity inputs
  `oracle:<id>`, `isolation:<id>`, `tool:<id>`, `environment:<id>`, and
  `dependency:<id>` / `inputs:<id>` only when those inputs are declared.
- Receipt `execution_identity` is `{ model: "not_applicable", harness:
  "review-collector@1.0.0", prompt_context: "not_applicable", fixtures_skills:
  reviewedSubject, isolation: "none", environment: environment.digest }`.
  `grading_identity` is `{ oracle_assertions: formatOracleAssertions(oracle),
  rubric: "check:<id>", judge: "not_applicable", scoring_policy:
  "exit-status" }`. `evidence_basis` stays `"execution"`, `derived_from` stays
  `null`, and `producer`/`subject`/`schema_version` stay unchanged.

## Immutable execution facts and artifact references

- For every descriptor whose process was actually spawned — including outcomes
  later overridden to `error` by post-run re-observation (working-tree
  unverifiable, ignored input unreadable/unverified,
  `read_only_effect_violation`, `subject_changed_during_check`,
  `subject_verification_failed`) but never for pre-spawn refusals,
  `ignored_snapshot_failed`, or reused receipts — the collector creates one
  deep-frozen `ExecutionFact` via `createExecutionFact`, using exactly the
  receipt's final outcome/message/exit and stdout/stderr strings. Post-run
  receipts that intentionally discard stdout/stderr/exit use the same
  empty/null values in the fact.
- Fact keys are exactly `check_id`, `outcome`, `message`, `exit_status`,
  `oracle`, `oracle_assertions`, `scoring_policy` (`"exit-status"`),
  `evidence_basis` (`"execution"`), `isolation` (`"none"`), `environment`,
  `tool`, `dependency`, `inputs`, `stdout`, `stderr`, `fact_digest`. No
  timestamp or schema version is included.
- `stdout`/`stderr` are exact-bytes `ArtifactReference`s (`stdout:<id>`,
  `stderr:<id>`) with SHA-256 digest and UTF-8 byte length, without storing
  content. `fact_digest` is the canonical-JSON digest of
  `{ domain: "check-execution-fact", fact }` over the fact without
  `fact_digest`.
- `collection.facts` is an additive collection field, present even when empty,
  sorted by `check_id` (code-unit ascending) and deep-frozen. It is
  consumer-visible, including through serialized `review-packet --json` output,
  and discloses `tool.resolved_path` as its only observed host-specific path,
  environment digests for values (never variable values), repository-relative
  paths, digests and outcome/message/exit. It never contains artifact content
  and performs no store or bundle write; `ExecutionFact` is an in-memory value,
  not a new stored schema.

## Compatibility-based receipt reuse

- Existing base validation stays: `validateReceipt(receipt, { trustedProducers,
  subject: reviewedSubject, policyDigest })`; failures emit their existing
  error codes with `receipt` and `field` as before. `unused_receipt` for a
  receipt with no matching declared predicate and `ambiguous_existing_receipt`
  for multiple providers keep their existing shapes.
- For every normalized descriptor the collector computes its identity context
  before the reuse decision: effective environment identity, tool identity,
  and observation of any declared dependency/input paths (so declared input
  failures happen before reuse and before approval/isolation preconditions).
- For each base-valid receipt whose results name matching declared predicates,
  `receiptCompatibility` is evaluated per descriptor with `base_inputs` holding
  only the expected `command:<id>` and `effect_class:<id>` digests and the
  computed oracle/environment/tool/dependency/inputs context.
- A receipt is compatible only when: `accepted_bases`, when present as a
  non-empty array, includes the receipt `evidence_basis` (else
  `evidence_basis_not_accepted` on `evidence_basis`); expected identity is not
  unknown (`expected.tool.resolved_path === null` or receipt
  `execution_identity.environment`/`isolation` is `"unknown"`, else
  `reuse_blocked_identity_unknown` on `execution_identity`); receipt
  `execution_identity.environment` equals the expected environment digest,
  `execution_identity.isolation` equals `"none"`, and
  `grading_identity.oracle_assertions`/`scoring_policy` match the expected
  oracle text and `"exit-status"` (else `receipt_identity_mismatch` on the
  corresponding field); and every expected input ref exists in receipt
  `inputs` (missing -> `missing_input`, present with no matching digest ->
  `mismatched_input`; any matching digest among duplicate receipt refs
  satisfies). Unknown identity is never inferred equivalent.
- Any compatibility reason emits a collector reason `{ code, predicate,
  receipt, field: reason.field ?? null, message: "receipt not reused:
  <code>" }`, excludes that receipt from evidence and falls through to fresh
  execution. Compatibility reasons are deterministic, sorted by code then
  field.
- A receipt is a candidate for every predicate its results name. If it fails
  compatibility for any of its declared predicates, it is excluded from
  evidence as a whole, all its predicates re-execute fresh, and no partially
  reused receipt is retained (fail-closed). A receipt is reused — emitting
  `reused_receipt` with `receipt`, sorted `predicates` and `basis` and adding
  the receipt once to evidence — only when compatible for every predicate, its
  identity context was observed successfully, no descriptor input is
  unavailable and its predicates are unambiguous. Legacy receipts lacking
  identity inputs (environment/isolation still `"unknown"`) are rejected with
  `reuse_blocked_identity_unknown` alongside `missing_input` /
  `receipt_identity_mismatch` reasons as applicable and re-execute.
- Reused receipts are not closure facts; their observed identity appears only
  in the receipt, while `collection.closure` reports identity `"unknown"` when
  no fresh facts exist.

## Closure, reasons and collection shape

- `collection.closure` keeps `subject`, `symlinks`, `gitlinks`,
  `ignored_generated_config`, `sandbox: "none"` and adds `tool_identity` and
  `isolated_workspace: "unavailable"` alongside `environment_identity`,
  `dependency_identity`, `ignored_relevant_closure`. `collection.executed_ids`
  stays a sorted top-level collection field.
- Closure identity values are computed from the newly executed facts. With no
  facts all four identity fields are `"unknown"`. Otherwise:
  `environment_identity` is `"observed:" + canonicalJsonDigestOf({ domain:
  "check-closure-environment", entries: sorted [{ check_id, digest:
  fact.environment.digest }] })`; `tool_identity` uses domain
  `"check-closure-tool"` over `fact.tool.digest` iff every fact has
  `tool.resolved_path !== null`, else `"unknown"`; `dependency_identity` uses
  domain `"check-closure-dependency"` over `fact.dependency.digest` iff every
  fact declares dependencies, else `"unknown"`; `ignored_relevant_closure` uses
  domain `"check-closure-inputs"` over `fact.inputs.digest` iff every fact
  declares inputs, else `"unknown"`.
- After execution/reuse the collector records via `record()` (reasons +
  disclosures, fixed order) one code per identity:
  `environment_identity_observed`/`environment_identity_unknown`,
  `tool_identity_observed`/`tool_identity_unknown`,
  `dependency_identity_observed`/`dependency_identity_unknown`, and
  `relevant_input_closure_observed`/`ignored_input_closure_unknown`. Each entry
  carries the matching closure value field and a deterministic message noting
  it is not a sandbox. The old unconditional upfront unknown records are
  replaced by these post-collection records.
- `env_allowlist` absent also records `environment_inherited` (with predicate
  and `mode: "inherit"`) per descriptor before execution. An unresolved tool
  records `tool_identity_unknown` (with predicate) on execution.
- All not-executed refusals (approval not granted, isolation unavailable,
  declared input missing/unreadable/unverified) are represented only by
  explicit reasons plus `status: "incomplete"` and an omitted receipt/fact;
  they never produce a `skipped`, `not_applicable` or `unknown` outcome and
  never reuse a receipt when declared input identity was not observed. A
  compatible trusted receipt evaluated before approval/isolation preconditions
  is reused without executing the command.

## Containment, descriptor validation and bounds

- Repository roots are resolved with `realpathSync`; missing roots are
  `repository not found`, other errors `repository root unreadable`.
- Descriptor `cwd` must be a non-empty repository-relative path (no absolute
  path, no NUL, no lexical `..` escape). At context/execution the deepest
  existing ancestor of the candidate is resolved with `realpathSync` and the
  full/derived candidate must remain inside the real repository root. A symlink
  inside the repo pointing outside is rejected (`check <id> cwd escapes
  repository`), while an in-repo symlink resolving inside is allowed. Spec
  paths get the same realpath escape rejection.
- Descriptor fields are closed: unknown fields are rejected. Optional
  `effect_class` must be one of `read_only`, `writes_ignored`, `unknown`;
  missing defaults to explicit `unknown` with an `effect_class_defaulted`
  disclosure; invalid values are rejected. `env_allowlist` must be an array of
  unique names matching `/^[A-Za-z_][A-Za-z0-9_]*$/` (empty valid) and is stored
  sorted; `oracle` is normalized as above; `isolation` must be `none` or
  `required`; `dependency_paths`/`input_paths` must be arrays of unique
  repository-relative paths (non-empty, no NUL, not absolute, not `.`, not
  `..`/`../`) stored sorted after normalization. Invalid values are rejected
  with an error naming the field.
- Bounded execution: `timeoutMs` is an integer `1..600000` (default `120000`);
  `maxOutputBytes` is an integer `1..10485760` (default `10485760`, 10 MiB).
  Out-of-range or non-integer values are rejected at descriptor validation.
  `spawnSync` runs with `shell: false`, the validated timeout and max buffer;
  `ETIMEDOUT` -> `timeout after <ms>ms`, `ENOBUFS` -> `max-buffer overflow:
  output exceeded <bytes> bytes (ENOBUFS)`, other spawn error -> `spawn error
  <code>`, signal -> `signal <SIG>`, nonzero exit -> `exit <status>` (`fail`
  before oracle evaluation).

| `effect_class` | Meaning | Observed ignored write | Observed subject write |
| --- | --- | --- | --- |
| `read_only` | Declared no writes; not a sandbox | `ignored_artifact_written` + `read_only_effect_violation`, `incomplete`, error receipt | `subject_changed_during_check`, `incomplete`, error receipt |
| `writes_ignored` | Declared ignored-path writes allowed; not a sandbox | `ignored_artifact_written` disclosed, `complete` if subject unchanged | `subject_changed_during_check`, `incomplete`, error receipt |
| `unknown` (default when omitted) | Explicit unknown; never treated as `read_only` | `effect_class_defaulted` + `ignored_artifact_written` disclosed, `complete` if subject unchanged | `subject_changed_during_check`, `incomplete`, error receipt |

## Supported-host assumptions and limits

- Verified on macOS (Darwin arm64, macOS 27.2.1) with Node 24 ESM
  (v24.22.3) and local Git 2.56.1. Linux behavior is expected for POSIX paths
  and Git, but was not measured here; Windows path/separator behavior is
  untested.
- Paths are handled as UTF-8 JavaScript strings; filenames that are not valid
  UTF-8 can decode with replacement and collide/be unrepresentable. Filesystem
  case folding or Unicode normalization (for example macOS volume defaults) is a
  host property, not normalized by the collector.
- Nested submodule checks rely on local `git -C <submodule>` reads; hooks,
  global Git configuration or a changing environment can affect nested status
  output on another host.
- Tool identity is bounded to observed executable-path resolution only (no
  version query process, no binary content hash). Dependency and relevant-input
  identity covers only explicitly declared repository-relative regular files;
  undeclared dependency/input closure stays explicitly `unknown`. Environment
  identity hashes effective name/value pairs without claiming host isolation.
- No isolated workspace exists; `isolation: "required"` is refused with
  `isolation_unavailable`, and change-and-restore mutations remain
  undetectable (non-sandbox boundary unchanged). `ExecutionFact` is in-memory
  only (`collection.facts`); no store artifact write or schema family is added.
- SHA-256 digests provide content identity, not signatures, authentication,
  immutability against a malicious actor with equal filesystem/process access, or
  a claim that observations are protected from concurrent mutation.
- No OS/container sandbox, syscall tracing, new runtime dependency, schema
  migration, frozen review fixture/E3 rewrite, skill/runner/model/network/paid
  draw, policy/CI change or tag is introduced by this slice.
