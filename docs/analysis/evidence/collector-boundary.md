# Review collector boundary — exact paths, read failures, closure and effects

Protocol reference for `scripts/lib/review-collector.mjs` (SPEC-0175, V2.20.0
evidence-integrity slice). The collector is a read-only, model-free producer of
v1 `ReviewPacket` artifacts. It reads Git facts, a repository-relative spec and
caller-authorized check descriptors; it never writes repository source, never
uses a shell, never opens the network and never installs or discovers commands
implicitly.

## Boundary and non-sandbox statement

- Before/after subject and ignored snapshots are **not a sandbox**. They detect
  persistent changed state between observations; they do not prevent arbitrary
  side effects by a caller-authorized command and cannot observe a mutation that
  is restored before the after-snapshot (change-and-restore).
- Descriptor commands remain explicit caller-authorized commands: `command` +
  `args` arrays are executed with `spawnSync(..., { shell: false })` in a
  validated `cwd`. There is no prose command discovery, environment provider,
  syscall tracing or process isolation.
- `effect_class` is a declared effect classification, not a permission or
  sandbox. Missing `effect_class` defaults to explicit `unknown` and `unknown`
  is never treated as `read_only`.
- `collection.reasons` and `collection.disclosures` record normalizations and
  limitations; `collection.closure` states the closed/open input domains.
  Errors in JSON/CLI invocation are fail-closed; unreadable or unverified
  required inputs yield a valid packet with `status: "incomplete"` (CLI exit 1)
  rather than a silent pass.
- The v1 `ReviewPacket` `checks` schema is unchanged (`id`, `required`, optional
  `approval`, optional `accepted_bases`). Normalized `effect_class`, bounds and
  defaults are recorded in the normalized descriptor/policy digest, collection
  reasons/disclosures and receipt inputs (`command:<id>`, `effect_class:<id>`).

## Exact Git/NUL path handling, ordering and digest framing

- Git path listings use `-z` and are split on NUL only. Whitespace, tabs,
  newlines, leading/trailing spaces and Unicode are preserved; `splitNul` never
  trims. An empty trailing field from the final NUL terminator is ignored.
- Ordering uses UTF-16 code-unit comparison (`a < b ? -1 : a > b ? 1 : 0`), not
  `localeCompare` and not locale-sensitive collation. The same comparator orders
  diff paths, ignored paths, working-tree entries, submodule problems, collection
  and receipt ids.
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
  `ignored_snapshot_failed`, the check receives an `error` receipt and status is
  `incomplete`. If the after-scan or after-diff fails (for example repository
  metadata was damaged during a check), the reason is
  `subject_verification_failed`, the check receives an `error` receipt and
  status is `incomplete`.

## Subject and input-closure semantics

| Input | Defined semantics | Unknown-closure handling |
| --- | --- | --- |
| Tracked + untracked non-ignored files | Exact path, executable/file mode, full content SHA-256 in `working_tree_digest`; range diff in `reviewed_subject_digest` | Full bytes hashed every observation; no caching/sampling |
| Symlinks | Link path + exact `readlink` target string digest; target content is **not** followed. A tracked target inside the repo is covered by its own path. | Target content outside repo (or ignored target) is outside closure; changes to it are not observed |
| Submodules / gitlinks | Mode `160000` paths from `git ls-files --stage -z`; digest includes index gitlink SHA, nested `HEAD` and clean status. A dirty, uninitialized, non-directory, invalid or unreadable nested checkout is marked unverified and collection is `incomplete` (`submodule_dirty_unverified` / `submodule_uninitialized` / `submodule_unverified`). Nested ignored content is not in closure. | Dirty/uninitialized nested closure is not assumed unchanged: fail closed `incomplete`, no checks executed when initial state is unverified |
| Ignored/generated config and outputs | Excluded from `working_tree_digest` by design; snapshotted via `git ls-files --others --ignored --exclude-standard -z` before/after each executed check. Persistent writes during a check yield `ignored_artifact_written`. | Relevance is explicitly unknown (`ignored_input_closure_unknown`); declared `read_only` writes fail closed (`read_only_effect_violation`, `incomplete`, error receipt); `writes_ignored` and default `unknown` writes are disclosed but keep `complete` if the subject is unchanged. Pre-existing ignored edits, edits after the after-snapshot, and changed-and-restored ignored files are not detected |
| Environment / dependency identity | Not fingerprinted into the v1 subject. `execution_identity.environment` and `isolation` remain `"unknown"`; collection records `environment_identity_unknown` and `dependency_identity_unknown`. | Unknown identity is never treated as unchanged/read-only. Non-reused checks execute fresh; existing receipt reuse is caller-trust-bounded subject/policy validation and still carries the unknown-identity disclosures. Environment/dependency-sensitive checks must use fresh execution or caller policy outside this v1 descriptor contract |
| Relevant input closure | Closed only for the observed repository subject above; ignored relevance and ambient environment/dependencies stay open and are disclosed | Conservative behavior: `incomplete` for unreadable/unverified/subject-verification failures; broader subject includes nested submodule state; fresh execution for declared checks |

### Mutation detection limits

- Persistent tracked or untracked mutation during a check changes
  `reviewed_subject_digest` after the check: reason
  `subject_changed_during_check`, an `error` receipt for that predicate, status
  `incomplete`, and later checks are not executed.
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

## Containment, descriptor validation and bounds

- Repository roots are resolved with `realpathSync`; missing roots are
  `repository not found`, other errors `repository root unreadable`.
- Descriptor `cwd` must be a non-empty repository-relative path (no absolute
  path, no NUL, no lexical `..` escape). At execution the deepest existing
  ancestor of the candidate is resolved with `realpathSync` and the full/derived
  candidate must remain inside the real repository root. A symlink inside the
  repo pointing outside is rejected (`check <id> cwd escapes repository`), while
  an in-repo symlink resolving inside is allowed. Spec paths get the same
  realpath escape rejection.
- Descriptor fields are closed: unknown fields are rejected. Optional
  `effect_class` must be one of `read_only`, `writes_ignored`, `unknown`;
  missing defaults to explicit `unknown` with an `effect_class_defaulted`
  disclosure; invalid values are rejected.
- Bounded execution: `timeoutMs` is an integer `1..600000` (default `120000`);
  `maxOutputBytes` is an integer `1..10485760` (default `10485760`, 10 MiB).
  Out-of-range or non-integer values are rejected at descriptor validation.
  `spawnSync` runs with `shell: false`, the validated timeout and max buffer;
  `ETIMEDOUT` -> `timeout after <ms>ms`, `ENOBUFS` -> `max-buffer overflow:
  output exceeded <bytes> bytes (ENOBUFS)`, other spawn error -> `spawn error
  <code>`, signal -> `signal <SIG>`, nonzero exit -> `exit <status>` (`fail`).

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
- SHA-256 digests provide content identity, not signatures, authentication,
  immutability against a malicious actor with equal filesystem/process access, or
  a claim that observations are protected from concurrent mutation.
- No OS/container sandbox, syscall tracing, new runtime dependency, schema
  migration, frozen review fixture/E3 rewrite, skill/runner/model/network/paid
  draw, policy/CI change or tag is introduced by this slice.
