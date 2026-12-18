# Review collector hardening — model-free evidence (SPEC-0175)

Offline, deterministic, model-free evidence for the V2.20.0 collector
hardening slice (#107 I4). No paid draws, model calls, network access, sandbox,
new runtime dependency or frozen-artifact rewrite. Tests use temporary Git
repositories and process-local commands; all temporary trees are removed.

## Commands and results

Executed in the SPEC-0175 worktree on 2026-12-17 (macOS 27.2.1 arm64, Node
v24.22.3, Git 2.56.1):

```sh
node --test scripts/lib/review-collector.test.mjs
# 20 tests, 20 pass, 0 fail

node --test scripts/lib/cli.test.mjs
# 23 tests, 23 pass, 0 fail

node --test scripts/lib/*.test.mjs
# 409 tests, 409 pass, 0 fail

node --test scripts/lib/evals/*.test.mjs
# 575 tests, 575 pass, 0 fail

node scripts/check-evidence.mjs
# 6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b

node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

node scripts/eval.mjs check --root skills
# Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged. No findings.

node scripts/check-sensor-parity.mjs
# 2/2 fixtures in parity

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0175-collector-evidence-hardening.md --base HEAD~1
# ok docs/specs/active/SPEC-0175-collector-evidence-hardening.md — contract holds
```

No behavioural eval, model draw, network call or paid run was executed for this
slice; `docs/evals/` has no new run directory to cite.

## What the tests prove

- **Exact Git/NUL paths and framing (AC-1).** Temporary repos with leading/
  trailing spaces, tabs, embedded newline, Unicode (`unicodé-文件.txt`), upper/
  lower case and `.txt` names preserve exact paths through `diffFiles` and
  `workingTreeDigest`; order is code-unit (`Z.txt` before `a.txt`) and identical
  in child processes under `LC_ALL=C`, `en_US.UTF-8` and `tr_TR.UTF-8`.
  `frameEntriesDigest` distinguishes field-boundary collisions (`[a, bc]` vs
  `[ab, c]`, newline-shifted entries) and repos with `same-content.txt` vs
  ` same-content.txt ` produce different digests, proving no trimming/locale
  normalization/separator ambiguity.
- **Read and Git failure distinctions (AC-1).** Missing spec/missing tracked
  file (`ENOENT`) is distinguished from unreadable spec/working-tree file
  (`EACCES`), non-repository Git failures (`git rev-parse ... failed`,
  `git ls-files ... failed`) from `repository not found`, and missing from
  unreadable/unverified scan problems. An unreadable tracked working-tree input
  yields `status: "incomplete"`, `working_tree_input_unreadable` reason,
  `checks_skipped_subject_unverifiable`, no pass receipt, and still a
  `validatePacket`-valid packet; a deleted tracked file is recorded as
  `working_tree_input_missing`.
- **Symlink, submodule, ignored/generated config and closure semantics (AC-1).**
  Symlink subject identity changes with link target string but not with outside
  target content (link target content is not followed). A clean tracked
  submodule includes index SHA and nested HEAD; dirty nested checkout changes
  the digest and fails closed `incomplete` with `submodule_dirty_unverified`; an
  uninitialized gitlink fails closed with `submodule_uninitialized`. Ignored
  generated config is excluded from the subject digest, mutations during checks
  are detected; a `read_only` descriptor writing ignored config yields
  `ignored_artifact_written` + `read_only_effect_violation`, `incomplete` and an
  `error` receipt; `writes_ignored` and defaulted `unknown` writes are disclosed
  and remain explicit non-sandbox declarations. `ignored_input_closure_unknown`,
  `environment_identity_unknown` and `dependency_identity_unknown` reasons and
  closure metadata are recorded.
- **Realpath containment (AC-2).** A repository-internal symlink to an outside
  directory with descriptor `cwd: "src/escape"` passes lexical validation but
  is rejected by realpath containment (`escapes repository`); an in-repo
  symlink resolving inside works and passes; a spec symlink resolving outside
  is rejected. Repository roots are realpath-resolved.
- **Bounds, effect classes and subprocess failures (AC-2).** Descriptor
  validation accepts `read_only`, `writes_ignored`, `unknown` and rejects
  invalid classes (`read-write`, `sandbox`, empty, `null`, non-string);
  omitted `effect_class` normalizes to `unknown` with an
  `effect_class_defaulted` disclosure; `timeoutMs` and `maxOutputBytes` reject
  out-of-range/non-integer values. `spawnSync` missing command -> `error`/
  `spawn error ENOENT`; timeout -> `error`/`timeout after 30ms`; SIGTERM ->
  `error`/`signal SIGTERM`; output overflow with 1024-byte bound ->
  `error`/`max-buffer overflow... (ENOBUFS)`; exit 7 -> `fail`/`exit 7`. None
  become `pass` or crash. Normalized class and bounds appear in reasons,
  disclosures and receipt inputs (`command:<id>`, `effect_class:<id>`); the v1
  packet `checks` array remains exactly `{id, required}` etc. without
  `effect_class`.
- **Mutation limits and non-sandbox (AC-2).** Persistent tracked and untracked
  mutations yield `subject_changed_during_check`, `incomplete`, an `error`
  receipt and skip later checks. Ignored relevant mutation is detected/disclosed
  or `incomplete` under declared `read_only`. A tracked change-and-restore and
  an ignored change-and-restore both finish `complete`/`pass` and are documented
  as undetected; `collection.closure.sandbox === "none"` and reasons state
  "not a sandbox".
- **Compatibility (AC-3).** The existing collector/gate tests and the CLI packet
  parity test pass; a new CLI test verifies explicit and defaulted
  `effect_class` reasons and rejection of an invalid class through both
  `scripts/review-packet.mjs` and `bin/peritia.mjs` with identical
  stdout/stderr/exit. Frozen review fixtures/E3 artifacts are untouched.

## Reproducible hashing measurement (AC-3)

Protocol: create a temporary Git repository with 200 deterministic 16 KiB files
(3,276,800 bytes, LCG seed `123456789`), commit them, then run
`scanWorkingTree(repo)` 7 times in-process and separately time a bare SHA-256
over the same 200 buffers 7 times. The scan runs the full collector path
(`git ls-files`, untracked list, `git ls-files --stage`, stat/read/hash every
path, length-prefixed framing); there is no cache, sampling or change-detection
skip. Exact command:

```sh
node --input-type=module -e '
import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { performance } from "node:perf_hooks"
import { scanWorkingTree } from "./scripts/lib/review-collector.mjs"
const temp = mkdtempSync(join(tmpdir(), "collector-bench-"))
const repo = join(temp, "repo")
mkdirSync(join(repo, "src"), { recursive: true })
const git = (...args) => { const r = spawnSync("git", args, { cwd: repo, encoding: "utf8" }); if (r.status !== 0) throw new Error(r.stderr || r.stdout) }
git("init", "-q", "-b", "main"); git("config", "user.email", "bench@example.invalid"); git("config", "user.name", "Bench")
let seed = 123456789
const nextByte = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % 256 }
const files = 200; const size = 16 * 1024; const buffers = []
for (let i = 0; i < files; i++) { const buf = Buffer.alloc(size); for (let j = 0; j < size; j++) buf[j] = nextByte(); buffers.push(buf); writeFileSync(join(repo, "src", `f${String(i).padStart(3, "0")}.bin`), buf) }
git("add", "-A"); git("commit", "-q", "-m", "bench")
const scanMs = []; const hashMs = []
let bytes = 0; let paths = 0; let digest = ""
for (let i = 0; i < 7; i++) {
  const t0 = performance.now(); const s = scanWorkingTree(repo); const elapsed = performance.now() - t0
  scanMs.push(Number(elapsed.toFixed(2))); bytes = s.stats.contentBytes; paths = s.paths.length; digest = s.digest
  const h0 = performance.now(); const h = createHash("sha256"); for (const b of buffers) h.update(b); h.digest("hex"); hashMs.push(Number((performance.now() - h0).toFixed(2)))
}
const summarize = (xs) => { const s = [...xs].sort((a, b) => a - b); return { runsMs: xs, minMs: s[0], medianMs: s[Math.floor(s.length / 2)], maxMs: s[s.length - 1] } }
console.log(JSON.stringify({ node: process.version, git: spawnSync("git", ["--version"], { encoding: "utf8" }).stdout.trim(), platform: process.platform, arch: process.arch, files, fileBytes: size, trackedPaths: paths, contentBytes: bytes, digest, scanWorkingTree: summarize(scanMs), sha256Only: summarize(hashMs) }, null, 2))
rmSync(temp, { recursive: true, force: true })
'
```

Observed result (single host: Apple M4 Max, macOS 27.2.1, Node v24.22.3, Git
2.56.1, darwin/arm64):

| Metric | Value |
| --- | --- |
| Files / paths | 200 / 200 |
| Full content bytes hashed | 3,276,800 (200 × 16,384) |
| Working-tree digest | `sha256:3ab7a4751a173f30bf5af1045e3ff050407175be532518e67aeabcfc9575e6ba` |
| `scanWorkingTree` 7 runs (ms) | 32.15, 31.04, 31.73, 30.62, 28.50, 28.64, 28.59 |
| `scanWorkingTree` min / median / max (ms) | 28.50 / 30.62 / 32.15 |
| SHA-256 only 7 runs (ms) | 1.17, 1.10, 0.98, 0.99, 1.06, 1.08, 1.12 |
| SHA-256 only min / median / max (ms) | 0.98 / 1.08 / 1.17 |

Interpretation and measurement limits:

- Full content hashing is about 1 ms median for 3.28 MB (~3.0 GB/s) on this
  host; the collector scan is about 30 ms median, dominated by its three local
  `git` child listings and filesystem metadata/read calls, not by SHA-256.
- The test suite also verifies `stats.contentBytes` equals the sum of on-disk
  file sizes/link target bytes and that mutating one byte in the middle of a
  64 KiB file changes the digest, proving full-content hashing.
- No optimization (caching, mtime/size short-circuit, sampling or incremental
  hashing) was applied because it could weaken invalidation correctness; this
  measurement records the unoptimized cost.
- This is a 7-run single-machine observation with warm filesystem cache, not a
  benchmark: spread was 28.50–32.15 ms (`scanWorkingTree`) and 0.98–1.17 ms
  (SHA-256 only). CPU, OS, Node/OpenSSL build, Git version, filesystem, storage,
  background load, path count and concurrent processes change latency; the
  digest is deterministic for identical temp contents and seed but temp absolute
  paths/host metadata are not part of the digest.
- The measurement command is reproducible for content bytes/digest; treat
  latency as an order-of-magnitude figure for this supported host only.

## Limitations and unknowns

- Before/after snapshots are not a sandbox and cannot stop command side effects;
  change-and-restore mutations are explicitly undetected.
- Ignored/generated config relevance and environment/dependency identity are
  unknown in the v1 contract; environment/dependency identity is disclosed, not
  fingerprinted. Pre-existing ignored edits and ignored changes restored between
  snapshots are outside detection.
- Dirty/uninitialized/unreadable submodule nested closure fails closed as
  `incomplete`; nested ignored content is not fingerprinted. Nested Git config
  or hooks on another host can affect nested status output.
- Filenames that are not valid UTF-8, Windows path behavior, other filesystems'
  case/normalization defaults and non-macOS hosts are unknown and untested here.
- No PKI/signature, producer authentication, merge authority, schema migration,
  frozen review fixture/E3 rewrite, new runtime dependency, policy/CI change,
  paid/model/network draw or tag is claimed or added.
