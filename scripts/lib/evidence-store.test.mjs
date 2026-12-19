// evidence-store.test.mjs — pure project-local evidence store contract tests
// (SPEC-0189 / ADR-0010).
//
// Model-free and filesystem-independent except for one isolated temporary
// fixture (created under the OS temp directory and removed in a finally block).
// No test writes to the real repository, its .peritia state, a real eval store
// or global state.

import { test } from "node:test"
import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  ACTIVATION_ROOT,
  CACHE_ROOT,
  DEFAULT_MAX_LIST_ENTRIES,
  DEFAULT_MAX_READ_BYTES,
  DIGEST_DOMAINS,
  EVIDENCE_ROOT,
  INCOMPLETE_RUN_MARKER,
  LIFECYCLE_CLASSES,
  MANAGED_OPERATIONAL_IGNORE_RULES,
  MANAGED_OPERATIONAL_ROOTS,
  MAX_KEY_BYTES,
  MAX_LIST_ENTRIES_LIMIT,
  MAX_READ_BYTES_LIMIT,
  MAX_RUN_ID_BYTES,
  MAX_SEGMENT_BYTES,
  MAX_STORE_PATH_BYTES,
  REPORT_ROOT,
  RUNS_ROOT,
  STATE_ROOT,
  STORE_CONTRACT_VERSION,
  STORE_LAYOUT_VERSION,
  STORE_MANIFEST_KIND,
  SUPPORTED_LAYOUT_VERSIONS,
  TEMP_FILE_PREFIX,
  TRACKED_CONFIG_PATH,
  UNSUPPORTED_LAYOUT_MARKER,
  buildCleanupPlan,
  cachePath,
  classifyDigestEquality,
  classifyLayoutVersion,
  classifyLifecycleRecord,
  classifyListBound,
  classifyProjectPath,
  classifyReadSize,
  classifyRecordLineage,
  classifyRunCompletion,
  classifyStoreManifest,
  classifyStoredRecord,
  classifySubjectObservationPath,
  decideLegacyMigration,
  decidePublication,
  isManagedOperationalPath,
  isPathContainedIn,
  parseStoredPacketReference,
  planGitignoreUpdate,
  reportPath,
  resolveProjectRoot,
  runArtifactPath,
  runManifestPath,
  runReceiptPath,
  statePath,
  storeReferencePath,
  validateBoundedKey,
  validateDigestPair,
  validateDigestValue,
  validateRunId,
  validateStoreRecordKind,
  validateStoreRelativePath,
} from "../../src/capabilities/evidence/store.ts"

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(HERE, "../..")
const STORE_SOURCE = join(ROOT, "src", "capabilities", "evidence", "store.ts")

function gitObs(overrides = {}) {
  return { insideWorkTree: true, topLevel: "/tmp/project", ...overrides }
}

function safeAncestry(overrides = {}) {
  return { explicitProject: "safe", cwd: "safe", gitTopLevel: "safe", ...overrides }
}

function observe(overrides = {}) {
  return {
    cwd: "/tmp/project/src/nested",
    explicitProject: null,
    git: gitObs(),
    realpaths: null,
    symlinkAncestry: safeAncestry(),
    ...overrides,
  }
}

test("contract constants and lifecycle markers are stable and deterministic", () => {
  assert.equal(STORE_CONTRACT_VERSION, "1.0.0")
  assert.equal(STORE_LAYOUT_VERSION, "1.0.0")
  assert.deepEqual(SUPPORTED_LAYOUT_VERSIONS, ["1.0.0"])
  assert.equal(TRACKED_CONFIG_PATH, ".peritia/profile.json")
  assert.equal(EVIDENCE_ROOT, ".peritia/evidence")
  assert.equal(REPORT_ROOT, ".peritia/reports")
  assert.equal(STATE_ROOT, ".peritia/state")
  assert.equal(CACHE_ROOT, ".peritia/cache")
  assert.equal(ACTIVATION_ROOT, ".peritia/activation")
  assert.equal(RUNS_ROOT, ".peritia/evidence/runs")
  assert.deepEqual(LIFECYCLE_CLASSES, [
    "temporary",
    "cache",
    "operational",
    "referenced",
    "pinned",
    "published",
  ])
  assert.equal(UNSUPPORTED_LAYOUT_MARKER, "unsupported-layout-version")
  assert.equal(INCOMPLETE_RUN_MARKER, "incomplete")

  assert.deepEqual(classifyLayoutVersion("1.0.0"), { ok: true, version: "1.0.0" })
  assert.deepEqual(classifyLayoutVersion("2.0.0"), {
    ok: false,
    marker: UNSUPPORTED_LAYOUT_MARKER,
    detail: 'unsupported layout version "2.0.0"',
  })
  assert.equal(classifyLayoutVersion(null).ok, false)
  assert.equal(classifyLayoutVersion(null).marker, UNSUPPORTED_LAYOUT_MARKER)

  assert.deepEqual(classifyRunCompletion("completed"), {
    status: "complete",
    marker: null,
    detail: "run manifest is completed",
  })
  assert.deepEqual(classifyRunCompletion("running"), {
    status: "incomplete",
    marker: INCOMPLETE_RUN_MARKER,
    detail: 'run manifest is not completed: "running"',
  })
  assert.equal(classifyRunCompletion("failed").marker, INCOMPLETE_RUN_MARKER)
  assert.equal(classifyRunCompletion(null).status, "unknown")
  assert.equal(classifyRunCompletion(null).marker, INCOMPLETE_RUN_MARKER)
})

test("explicit project wins deterministically over cwd and git observations", () => {
  const input = observe({
    explicitProject: "/tmp/explicit project ",
    cwd: "/tmp/other/place",
    git: gitObs({ topLevel: "/tmp/other", linkedWorktree: true }),
    realpaths: { explicitProject: "/private/tmp/explicit project " },
    symlinkAncestry: safeAncestry(),
  })
  const first = resolveProjectRoot(input)
  const second = resolveProjectRoot(input)
  assert.deepEqual(first, second)
  assert.equal(JSON.stringify(first), JSON.stringify(second))
  assert.equal(first.ok, true)
  assert.equal(first.root, "/private/tmp/explicit project ")
  assert.equal(first.lexicalRoot, "/tmp/explicit project ")
  assert.equal(first.source, "explicit-project")
  assert.equal(first.isolation, "explicit-project")
  assert.deepEqual(first.layout, {
    profile: ".peritia/profile.json",
    evidence: ".peritia/evidence",
    runs: ".peritia/evidence/runs",
    reports: ".peritia/reports",
    state: ".peritia/state",
    cache: ".peritia/cache",
    activation: ".peritia/activation",
  })
})

test("non-Git projects resolve deterministically from caller observations", () => {
  const fromCwd = resolveProjectRoot(
    observe({
      cwd: "/tmp/non-git project",
      git: { insideWorkTree: false },
    }),
  )
  assert.equal(fromCwd.ok, true)
  assert.equal(fromCwd.root, "/tmp/non-git project")
  assert.equal(fromCwd.source, "non-git-cwd")
  assert.equal(fromCwd.isolation, "non-git")

  const fromExplicit = resolveProjectRoot({
    explicitProject: "/tmp/non-git-explicit",
    cwd: null,
    git: { insideWorkTree: false },
    symlinkAncestry: { explicitProject: "safe" },
  })
  assert.equal(fromExplicit.ok, true)
  assert.equal(fromExplicit.root, "/tmp/non-git-explicit")
  assert.equal(fromExplicit.source, "explicit-project")

  const missingGit = resolveProjectRoot(observe({ git: null }))
  assert.equal(missingGit.ok, false)
  assert.equal(missingGit.reason, "git-observation-missing")

  const missingEverything = resolveProjectRoot({
    cwd: null,
    explicitProject: null,
    git: { insideWorkTree: false },
    symlinkAncestry: safeAncestry(),
  })
  assert.equal(missingEverything.ok, false)
  assert.equal(missingEverything.reason, "project-root-unavailable")

  const inconsistent = resolveProjectRoot(
    observe({ git: { insideWorkTree: false, linkedWorktree: true } }),
  )
  assert.equal(inconsistent.ok, false)
  assert.equal(inconsistent.reason, "git-observation-inconsistent")
})

test("nested cwd resolves within its containing Git project", () => {
  const result = resolveProjectRoot(
    observe({
      cwd: "/tmp/project/a/b/c",
      git: gitObs({ topLevel: "/tmp/project" }),
      realpaths: { cwd: "/private/tmp/project/a/b/c", gitTopLevel: "/private/tmp/project" },
    }),
  )
  assert.equal(result.ok, true)
  assert.equal(result.root, "/private/tmp/project")
  assert.equal(result.lexicalRoot, "/tmp/project")
  assert.equal(result.source, "git-top-level")
  assert.equal(result.isolation, "git-project")

  const outside = resolveProjectRoot(
    observe({
      cwd: "/tmp/project-other/nested",
      git: gitObs({ topLevel: "/tmp/project" }),
    }),
  )
  assert.equal(outside.ok, false)
  assert.equal(outside.reason, "cwd-outside-project-root")

  const realOutside = resolveProjectRoot(
    observe({
      cwd: "/tmp/project/nested",
      git: gitObs({ topLevel: "/tmp/project" }),
      realpaths: { cwd: "/private/tmp/elsewhere", gitTopLevel: "/private/tmp/project" },
    }),
  )
  assert.equal(realOutside.ok, false)
  assert.equal(realOutside.reason, "realpath-outside-project-root")

  const missingTop = resolveProjectRoot(
    observe({ git: { insideWorkTree: true, topLevel: null } }),
  )
  assert.equal(missingTop.ok, false)
  assert.equal(missingTop.reason, "git-top-level-missing")
})

test("partial realpath observations fail closed instead of skipping containment", () => {
  const cwdOnlyOutside = resolveProjectRoot(
    observe({
      cwd: "/tmp/project/nested",
      git: gitObs({ topLevel: "/tmp/project" }),
      realpaths: { cwd: "/private/tmp/elsewhere" },
    }),
  )
  assert.equal(cwdOnlyOutside.ok, false)
  assert.equal(cwdOnlyOutside.reason, "realpath-observation-incomplete")
  assert.equal(cwdOnlyOutside.root, null)

  const topOnly = resolveProjectRoot(
    observe({
      cwd: "/tmp/project/nested",
      git: gitObs({ topLevel: "/tmp/project" }),
      realpaths: { gitTopLevel: "/private/tmp/project" },
    }),
  )
  assert.equal(topOnly.ok, false)
  assert.equal(topOnly.reason, "realpath-observation-incomplete")
  assert.equal(topOnly.root, null)
})

test("linked worktrees isolate to their own top-level, not a parent checkout", () => {
  const result = resolveProjectRoot(
    observe({
      cwd: "/tmp/worktrees/feature branch/src",
      git: gitObs({
        topLevel: "/tmp/worktrees/feature branch",
        linkedWorktree: true,
      }),
    }),
  )
  assert.equal(result.ok, true)
  assert.equal(result.root, "/tmp/worktrees/feature branch")
  assert.equal(result.isolation, "linked-worktree")

  const missing = resolveProjectRoot(
    observe({
      git: { insideWorkTree: true, topLevel: null, linkedWorktree: true },
    }),
  )
  assert.equal(missing.ok, false)
  assert.equal(missing.reason, "worktree-root-missing")

  const parentCwd = resolveProjectRoot(
    observe({
      cwd: "/tmp/main/checkout",
      git: gitObs({
        topLevel: "/tmp/worktrees/feature",
        linkedWorktree: true,
      }),
    }),
  )
  assert.equal(parentCwd.ok, false)
  assert.equal(parentCwd.reason, "cwd-outside-project-root")
})

test("nested repositories and submodules isolate by default", () => {
  const nested = resolveProjectRoot(
    observe({
      cwd: "/tmp/main/vendor/nested/src",
      git: gitObs({ topLevel: "/tmp/main/vendor/nested", nestedRepository: true }),
    }),
  )
  assert.equal(nested.ok, true)
  assert.equal(nested.root, "/tmp/main/vendor/nested")
  assert.equal(nested.isolation, "nested-repository")

  const nestedMissing = resolveProjectRoot(
    observe({
      git: { insideWorkTree: true, topLevel: null, nestedRepository: true },
    }),
  )
  assert.equal(nestedMissing.ok, false)
  assert.equal(nestedMissing.reason, "nested-repository-root-missing")

  const submodule = resolveProjectRoot(
    observe({
      cwd: "/tmp/main/modules/dep/lib",
      git: gitObs({ topLevel: "/tmp/main/modules/dep", submodule: true }),
    }),
  )
  assert.equal(submodule.ok, true)
  assert.equal(submodule.root, "/tmp/main/modules/dep")
  assert.equal(submodule.isolation, "submodule")

  const submoduleMissing = resolveProjectRoot(
    observe({
      git: { insideWorkTree: true, topLevel: null, submodule: true },
    }),
  )
  assert.equal(submoduleMissing.ok, false)
  assert.equal(submoduleMissing.reason, "submodule-root-missing")

  const parentEscape = resolveProjectRoot(
    observe({
      cwd: "/tmp/main/docs",
      git: gitObs({ topLevel: "/tmp/main/modules/dep", submodule: true }),
    }),
  )
  assert.equal(parentEscape.ok, false)
  assert.equal(parentEscape.reason, "cwd-outside-project-root")
})

test("whitespace paths stay one exact path and are never trimmed or split", () => {
  const root = "/tmp/project with  spaces/rust-luminary "
  const result = resolveProjectRoot(
    observe({
      cwd: `${root}/nested\tfolder`,
      git: gitObs({ topLevel: root }),
    }),
  )
  assert.equal(result.ok, true)
  assert.equal(result.root, root)
  assert.equal(result.lexicalRoot, root)
  assert.equal(result.root.endsWith(" "), true)
  assert.equal(result.root.includes("  "), true)

  const ref = validateStoreRelativePath("artifacts/with  spaces and trailing ")
  assert.equal(ref.ok, true)
  assert.equal(ref.path, "artifacts/with  spaces and trailing ")
  assert.deepEqual(ref.segments, ["artifacts", "with  spaces and trailing "])

  const explicit = resolveProjectRoot({
    explicitProject: "/tmp/ leading space project",
    symlinkAncestry: { explicitProject: "safe" },
  })
  assert.equal(explicit.ok, true)
  assert.equal(explicit.root, "/tmp/ leading space project")
})

test("unsafe roots, symlinks and traversal are refused with named reasons", () => {
  const cases = [
    [{ explicitProject: "relative/project", symlinkAncestry: { explicitProject: "safe" } }, "root-not-absolute"],
    [{ explicitProject: "", symlinkAncestry: { explicitProject: "safe" } }, "root-invalid"],
    [{ explicitProject: null, cwd: null }, "project-root-unavailable"],
    [{ explicitProject: "/", symlinkAncestry: { explicitProject: "safe" } }, "root-filesystem-root"],
    [{ explicitProject: "/tmp/../etc", symlinkAncestry: { explicitProject: "safe" } }, "root-traversal"],
    [{ explicitProject: "/tmp/./project", symlinkAncestry: { explicitProject: "safe" } }, "root-not-normalized"],
    [{ explicitProject: "/tmp//project", symlinkAncestry: { explicitProject: "safe" } }, "root-not-normalized"],
    [{ explicitProject: "/tmp/project/", symlinkAncestry: { explicitProject: "safe" } }, "root-not-normalized"],
    [{ explicitProject: "/tmp/proj\0ect", symlinkAncestry: { explicitProject: "safe" } }, "root-nul-byte"],
    [{ explicitProject: "/tmp\\project", symlinkAncestry: { explicitProject: "safe" } }, "root-not-normalized"],
    [{ explicitProject: "/tmp/project", symlinkAncestry: { explicitProject: "escape" } }, "symlink-ancestor-escape"],
    [{ explicitProject: "/tmp/project", symlinkAncestry: { explicitProject: "unknown" } }, "symlink-ancestry-unverified"],
    [{ explicitProject: "/tmp/project", symlinkAncestry: null }, "symlink-ancestry-unverified"],
    [
      {
        explicitProject: "/tmp/project",
        symlinkAncestry: { explicitProject: "safe" },
        realpaths: { explicitProject: "../outside" },
      },
      "realpath-invalid",
    ],
  ]
  for (const [observation, reason] of cases) {
    const result = resolveProjectRoot(observation)
    assert.equal(result.ok, false, JSON.stringify(observation))
    assert.equal(result.reason, reason, JSON.stringify(result))
    assert.equal(result.root, null)
  }

  const cwdEscape = resolveProjectRoot(
    observe({
      cwd: "/tmp/project/nested",
      symlinkAncestry: { cwd: "escape", gitTopLevel: "safe" },
    }),
  )
  assert.equal(cwdEscape.ok, false)
  assert.equal(cwdEscape.reason, "symlink-ancestor-escape")

  const gitAncestry = resolveProjectRoot(
    observe({
      symlinkAncestry: { cwd: "safe", gitTopLevel: "unknown" },
    }),
  )
  assert.equal(gitAncestry.ok, false)
  assert.equal(gitAncestry.reason, "symlink-ancestry-unverified")

  const tooLong = resolveProjectRoot({
    explicitProject: `/tmp/${"a".repeat(MAX_STORE_PATH_BYTES)}`,
    symlinkAncestry: { explicitProject: "safe" },
  })
  assert.equal(tooLong.ok, false)
  assert.equal(tooLong.reason, "root-too-long")
})

test("store-relative path validation covers safe segments, bounds and refusals", () => {
  const valid = validateStoreRelativePath("runs/2026-12-19T10-00-00--demo/manifest.json")
  assert.equal(valid.ok, true)
  assert.deepEqual(valid.segments, ["runs", "2026-12-19T10-00-00--demo", "manifest.json"])
  assert.ok(valid.byteLength > 0)

  const unicode = validateStoreRelativePath("artifacts/résumé file.txt")
  assert.equal(unicode.ok, true)

  const cases = [
    [null, "invalid-path"],
    ["", "empty-path"],
    ["/etc/passwd", "absolute-path"],
    ["C:/Windows/system.ini", "absolute-path"],
    ["\\\\server\\share", "absolute-path"],
    ["a\\b", "backslash-separator"],
    ["a\0b", "nul-byte"],
    ["symlink:/tmp/outside", "symlink-marker"],
    ["a/symlink:target", "symlink-marker"],
    ["a//b", "empty-segment"],
    ["a/", "empty-segment"],
    ["a/./b", "dot-segment"],
    ["a/../b", "traversal-segment"],
    [".git/config", "git-metadata-segment"],
    ["a/.GIT/config", "git-metadata-segment"],
    [`a/${"b".repeat(MAX_SEGMENT_BYTES + 1)}`, "segment-too-long"],
    [`${"a".repeat(MAX_SEGMENT_BYTES)}/${"b".repeat(MAX_SEGMENT_BYTES)}/${"c".repeat(MAX_STORE_PATH_BYTES)}`, "path-too-long"],
  ]
  for (const [input, reason] of cases) {
    const result = validateStoreRelativePath(input)
    assert.equal(result.ok, false, String(input))
    assert.equal(result.reason, reason, String(input))
  }
})

test("project path classification preserves tracked config, operational and activation meanings", () => {
  assert.deepEqual(classifyProjectPath(".peritia/profile.json"), {
    ok: true,
    path: ".peritia/profile.json",
    kind: "tracked-config",
    area: "config",
    tracked: true,
    ignoredByAdrPolicy: false,
    storeManaged: false,
    reason: null,
    detail: null,
  })

  const operational = [
    [".peritia/evidence", "evidence"],
    [".peritia/evidence/runs/run-1/manifest.json", "evidence"],
    [".peritia/reports/summary.json", "reports"],
    [".peritia/state/index.json", "state"],
    [".peritia/cache/entry.bin", "cache"],
  ]
  for (const [path, area] of operational) {
    const result = classifyProjectPath(path)
    assert.equal(result.ok, true)
    assert.equal(result.kind, "operational")
    assert.equal(result.area, area)
    assert.equal(result.tracked, false)
    assert.equal(result.ignoredByAdrPolicy, true)
    assert.equal(result.storeManaged, true)
  }

  const activation = classifyProjectPath(".peritia/activation/backup.json")
  assert.equal(activation.kind, "activation")
  assert.equal(activation.area, "activation")
  assert.equal(activation.tracked, false)
  assert.equal(activation.ignoredByAdrPolicy, false)
  assert.equal(activation.storeManaged, false)
  assert.equal(activation.reason, "separate-activation-context")

  const activationRoot = classifyProjectPath(".peritia/activation")
  assert.equal(activationRoot.kind, "activation")

  const unknown = classifyProjectPath(".peritia")
  assert.equal(unknown.kind, "unknown")
  assert.equal(unknown.reason, "namespace-root")
  assert.equal(unknown.storeManaged, false)

  const unmanaged = [
    ".peritia/unknown.json",
    ".peritia/evidence-other/file.json",
    ".peritia/activation-backup.json",
    ".peritia/profile.json/child",
    "docs/specs/SPEC-0189.md",
    ".peritiax/foo",
  ]
  for (const path of unmanaged) {
    const result = classifyProjectPath(path)
    assert.equal(result.ok, true, path)
    assert.equal(result.kind, "unmanaged", path)
    assert.equal(result.storeManaged, false, path)
    assert.equal(result.tracked, null, path)
  }

  for (const [bad, reason] of [
    ["/tmp/.peritia/profile.json", "absolute-path"],
    [".peritia/../outside", "traversal-segment"],
    [".peritia/\0bad", "nul-byte"],
  ]) {
    const result = classifyProjectPath(bad)
    assert.equal(result.ok, false)
    assert.equal(result.kind, "invalid")
    assert.equal(result.reason, reason)
  }
})

test("run ids and store layout paths are bounded and store-relative", () => {
  assert.deepEqual(validateRunId("2026-12-19T10-00-00--demo--model.v1"), {
    ok: true,
    runId: "2026-12-19T10-00-00--demo--model.v1",
  })
  for (const [id, reason] of [
    [null, "empty-run-id"],
    ["", "empty-run-id"],
    ["../escape", "invalid-run-id"],
    [".git", "invalid-run-id"],
    ["a/b", "invalid-run-id"],
    ["a..b", "invalid-run-id"],
    ["has space", "invalid-run-id"],
    ["a".repeat(MAX_RUN_ID_BYTES + 1), "run-id-too-long"],
  ]) {
    const result = validateRunId(id)
    assert.equal(result.ok, false, String(id))
    assert.equal(result.reason, reason, String(id))
  }

  const manifest = runManifestPath("run-1")
  assert.equal(manifest.ok, true)
  assert.equal(manifest.path, ".peritia/evidence/runs/run-1/manifest.json")
  assert.deepEqual(validateStoreRelativePath(manifest.path).segments, manifest.segments)

  assert.equal(
    runManifestPath("").ok,
    false,
  )

  const receipt = runReceiptPath("run-1", "receipts/../x")
  assert.equal(receipt.ok, false)
  assert.equal(receipt.reason, "traversal-segment")

  const validReceipt = runReceiptPath("run-1", "predicate-1.json")
  assert.equal(validReceipt.ok, true)
  assert.equal(validReceipt.path, ".peritia/evidence/runs/run-1/receipts/predicate-1.json")

  const validArtifact = runArtifactPath("run-1", "logs/command output.txt")
  assert.equal(validArtifact.ok, true)
  assert.equal(validArtifact.path, ".peritia/evidence/runs/run-1/artifacts/logs/command output.txt")

  for (const [fn, ref] of [
    [runReceiptPath, "/abs/receipt.json"],
    [runReceiptPath, ".git/receipt.json"],
    [runArtifactPath, "symlink:/tmp/leak"],
    [runArtifactPath, "hot\0name"],
  ]) {
    const result = fn("run-1", ref)
    assert.equal(result.ok, false, `${fn.name} ${ref}`)
  }

  for (const [fn, expected] of [
    [reportPath, ".peritia/reports/summary.json"],
    [statePath, ".peritia/state/last.json"],
    [cachePath, ".peritia/cache/hash.bin"],
  ]) {
    const result = fn(expected.split("/").slice(2).join("/"))
    assert.equal(result.ok, true)
    assert.equal(result.path, expected)
    const bad = fn("../escape.json")
    assert.equal(bad.ok, false)
    assert.equal(bad.reason, "traversal-segment")
  }

  const tooLongRef = `${"a".repeat(MAX_SEGMENT_BYTES)}/${"b".repeat(MAX_SEGMENT_BYTES)}/${"c".repeat(MAX_STORE_PATH_BYTES)}`
  assert.equal(runArtifactPath("run-1", tooLongRef).ok, false)
})

test("bounded keys and containment helpers fail closed", () => {
  assert.deepEqual(validateBoundedKey("run-provenance"), {
    ok: true,
    key: "run-provenance",
    byteLength: 14,
  })
  assert.deepEqual(validateBoundedKey("k".repeat(MAX_KEY_BYTES)), {
    ok: true,
    key: "k".repeat(MAX_KEY_BYTES),
    byteLength: MAX_KEY_BYTES,
  })
  for (const [key, reason] of [
    [null, "invalid-key"],
    ["", "empty-key"],
    [".", "reserved-key"],
    ["..", "reserved-key"],
    [".git", "reserved-key"],
    ["symlink:foo", "reserved-key"],
    ["a/b", "invalid-key"],
    ["a\0b", "invalid-key"],
    ["k".repeat(MAX_KEY_BYTES + 1), "key-too-long"],
  ]) {
    const result = validateBoundedKey(key)
    assert.equal(result.ok, false, String(key))
    assert.equal(result.reason, reason, String(key))
  }

  assert.equal(isPathContainedIn("/tmp/project", "/tmp/project"), true)
  assert.equal(isPathContainedIn("/tmp/project", "/tmp/project/a/b"), true)
  assert.equal(isPathContainedIn("/tmp/project", "/tmp/project-other/a"), false)
  assert.equal(isPathContainedIn("/tmp/project", "/tmp"), false)
  assert.equal(isPathContainedIn("/tmp/project", "/tmp/project/../outside"), false)
  assert.equal(isPathContainedIn("/tmp/project", "relative"), false)
  assert.equal(isPathContainedIn("/", "/tmp/project"), true)
})

test("isolated temporary fixture resolves like a project and is cleaned up", () => {
  const fixture = mkdtempSync(join(tmpdir(), "peritia-evidence-store-test-"))
  try {
    const project = join(fixture, "project with spaces")
    const nested = join(project, "src", "nested")
    mkdirSync(nested, { recursive: true })
    mkdirSync(join(project, ".peritia"), { recursive: true })
    writeFileSync(join(project, ".peritia", "profile.json"), '{"version":1}\n')
    writeFileSync(join(nested, "probe.txt"), "fixture only\n")

    const realProject = realpathSync(project)
    const realNested = realpathSync(nested)
    const observation = {
      cwd: realNested,
      explicitProject: null,
      git: { insideWorkTree: true, topLevel: realProject },
      realpaths: { cwd: realNested, gitTopLevel: realProject },
      symlinkAncestry: safeAncestry(),
    }
    assert.deepEqual(resolveProjectRoot(observation), resolveProjectRoot(observation))
    const result = resolveProjectRoot(observation)
    assert.equal(result.ok, true)
    assert.equal(result.root, realProject)
    assert.equal(result.lexicalRoot, realProject)
    assert.equal(classifyProjectPath(".peritia/profile.json").kind, "tracked-config")
    assert.equal(classifyProjectPath(".peritia/evidence/runs/run-1/manifest.json").ignoredByAdrPolicy, true)
    assert.equal(readFileSync(join(nested, "probe.txt"), "utf8"), "fixture only\n")
  } finally {
    rmSync(fixture, { recursive: true, force: true })
  }
})

test("strict TypeScript store contract is static-pure and effect-free", () => {
  const source = readFileSync(STORE_SOURCE, "utf8")
  assert.doesNotMatch(source, /^\s*import\b/m)
  assert.doesNotMatch(source, /^\s*export\s+[^;]*\bfrom\s+["']/m)
  assert.doesNotMatch(source, /\brequire\s*\(/)
  assert.doesNotMatch(source, /\bprocess\./)
  assert.doesNotMatch(source, /\bDate\b/)
  assert.doesNotMatch(source, /\bMath\.random\b/)
  assert.doesNotMatch(source, /\bfetch\s*\(/)
  assert.doesNotMatch(
    source,
    /\b(?:readFileSync|writeFileSync|appendFileSync|mkdirSync|rmdirSync|renameSync|unlinkSync|lstatSync|statSync|readdirSync|realpathSync|existsSync|spawnSync|execSync|execFileSync|openSync|createWriteStream|createReadStream|fork)\s*\(/,
  )
  assert.doesNotMatch(source, /\b(?:fs|child_process|http|https|net|tls|dgram|os|worker_threads|cluster|timers|vm|crypto)\b/)
  assert.match(source, /export function resolveProjectRoot\(/)
  assert.match(source, /export function validateStoreRelativePath\(/)
})

// --- SPEC-0190 pure extension tests ---------------------------------------

test("subject observation excludes only exact managed operational state", () => {
  for (const [path, area] of [
    [".peritia/evidence", "evidence"],
    [".peritia/evidence/runs/r1/manifest.json", "evidence"],
    [".peritia/reports/summary.json", "reports"],
    [".peritia/state/last.json", "state"],
    [".peritia/cache/entry.bin", "cache"],
  ]) {
    const result = classifySubjectObservationPath(path)
    assert.equal(result.ok, true, path)
    assert.equal(result.excluded, true, path)
    assert.equal(result.kind, "operational", path)
    assert.equal(result.area, area, path)
    assert.equal(isManagedOperationalPath(path), true, path)
  }
  for (const path of [
    ".peritia",
    ".peritia/profile.json",
    ".peritia/activation/backup.json",
    ".peritia/evidence-other/file.json",
    ".peritia/evidencex",
    ".peritia/reports-old/x",
    ".peritia/unknown.json",
    "docs/specs/SPEC-0190.md",
    "src/.peritia/evidence/x",
  ]) {
    const result = classifySubjectObservationPath(path)
    assert.equal(result.excluded, false, path)
    assert.equal(isManagedOperationalPath(path), false, path)
  }
  for (const [bad, reason] of [
    ["/abs/.peritia/evidence/x", "absolute-path"],
    [".peritia/evidence/../profile.json", "traversal-segment"],
    [".peritia/evidence\0x", "nul-byte"],
  ]) {
    const result = classifySubjectObservationPath(bad)
    assert.equal(result.ok, false, bad)
    assert.equal(result.excluded, false, bad)
    assert.equal(result.reason, reason, bad)
  }
  assert.deepEqual(MANAGED_OPERATIONAL_ROOTS, [
    ".peritia/evidence",
    ".peritia/reports",
    ".peritia/state",
    ".peritia/cache",
  ])
})

test("digest domains, validation and exact-vs-canonical equality are distinct", () => {
  const a = `sha256:${"a".repeat(64)}`
  const b = `sha256:${"b".repeat(64)}`
  assert.deepEqual(validateDigestValue(a), { ok: true, digest: a })
  for (const bad of [null, "", "sha256:xyz", a.toUpperCase(), `sha1:${"a".repeat(40)}`]) {
    const result = validateDigestValue(bad)
    assert.equal(result.ok, false, String(bad))
    assert.equal(result.reason, "invalid-digest")
  }
  assert.deepEqual(validateDigestPair({ exactBytes: a, canonicalJson: b }), {
    ok: true,
    exactBytesDigest: a,
    canonicalJsonDigest: b,
  })
  assert.equal(validateDigestPair({ exactBytes: a, canonicalJson: "bad" }).reason, "invalid-canonical-json-digest")
  assert.equal(validateDigestPair({ exactBytes: "bad", canonicalJson: b }).reason, "invalid-exact-bytes-digest")

  assert.deepEqual(classifyDigestEquality({ exactBytesLeft: a, exactBytesRight: a, canonicalJsonLeft: b, canonicalJsonRight: b }), {
    ok: true,
    exactEqual: true,
    canonicalEqual: true,
    identical: true,
  })
  const canonicalSameExactDiff = classifyDigestEquality({
    exactBytesLeft: a,
    exactBytesRight: b,
    canonicalJsonLeft: a,
    canonicalJsonRight: a,
  })
  assert.equal(canonicalSameExactDiff.ok, true)
  assert.equal(canonicalSameExactDiff.exactEqual, false)
  assert.equal(canonicalSameExactDiff.canonicalEqual, true)
  assert.equal(canonicalSameExactDiff.identical, false)
  assert.deepEqual(DIGEST_DOMAINS, ["exact-bytes-sha256", "canonical-json-sha256"])
})

test("publication decisions cover create, idempotent, conflict and unsafe targets", () => {
  const d1 = `sha256:${"1".repeat(64)}`
  const d2 = `sha256:${"2".repeat(64)}`
  const base = {
    path: ".peritia/evidence/runs/run-1/artifacts/a.json",
    managed: true,
    byteLength: 10,
    maxBytes: 100,
    newExactBytesDigest: d1,
    newCanonicalJsonDigest: d2,
  }
  const create = decidePublication({ ...base, target: "missing" })
  assert.equal(create.ok, true)
  assert.equal(create.action, "create")
  assert.equal(create.reason, "create")
  const idempotent = decidePublication({
    ...base,
    target: "regular-file",
    existingExactBytesDigest: d1,
    existingCanonicalJsonDigest: d2,
  })
  assert.equal(idempotent.ok, true)
  assert.equal(idempotent.action, "idempotent")
  assert.equal(idempotent.reason, "identical-content")
  const conflict = decidePublication({
    ...base,
    target: "regular-file",
    existingExactBytesDigest: d1,
    existingCanonicalJsonDigest: d1,
  })
  assert.equal(conflict.ok, false)
  assert.equal(conflict.reason, "content-conflict")
  assert.equal(conflict.marker, "conflict")
  // Same canonical content, different exact bytes is still immutable conflict.
  const exactDiff = decidePublication({
    ...base,
    target: "regular-file",
    existingExactBytesDigest: d2,
    existingCanonicalJsonDigest: d2,
  })
  assert.equal(exactDiff.ok, false)
  assert.equal(exactDiff.reason, "content-conflict")

  for (const [overrides, reason] of [
    [{ path: ".peritia/profile.json", target: "missing" }, "unmanaged-target"],
    [{ path: ".peritia/activation/receipt.json", target: "missing" }, "unmanaged-target"],
    [{ path: "/tmp/outside.json", target: "missing" }, "invalid-path"],
    [{ path: ".peritia/evidence/../outside.json", target: "missing" }, "invalid-path"],
    [{ managed: false, target: "missing" }, "unmanaged-target"],
    [{ target: "symlink" }, "symlink-target"],
    [{ target: "directory" }, "directory-target"],
    [{ target: "other" }, "non-regular-target"],
    [{ target: "unknown" }, "target-state-invalid"],
    [{ target: "missing", byteLength: 101 }, "size-exceeded"],
    [{ target: "missing", newExactBytesDigest: "bad" }, "invalid-digest"],
    [{ target: "missing", maxBytes: 0 }, "size-exceeded"],
  ]) {
    const result = decidePublication({ ...base, ...overrides })
    assert.equal(result.ok, false, JSON.stringify(overrides))
    assert.equal(result.reason, reason, JSON.stringify(overrides))
  }
  const noState = decidePublication({ ...base })
  assert.equal(noState.ok, false)
  assert.equal(noState.reason, "target-state-invalid")
})

test("bounded read/list limits and store record error classification are explicit", () => {
  assert.equal(DEFAULT_MAX_READ_BYTES > 0, true)
  assert.equal(DEFAULT_MAX_LIST_ENTRIES > 0, true)
  assert.deepEqual(classifyReadSize({ bytes: 10, maxBytes: 10 }), {
    ok: true,
    bytes: 10,
    maxBytes: 10,
    reason: "ok",
    detail: "record is 10 bytes within 10",
  })
  assert.equal(classifyReadSize({ bytes: 11, maxBytes: 10 }).reason, "size-exceeded")
  assert.equal(classifyReadSize({ bytes: 0, maxBytes: MAX_READ_BYTES_LIMIT + 1 }).reason, "invalid-limit")
  assert.equal(classifyReadSize({ bytes: -1, maxBytes: 10 }).reason, "invalid-size")

  assert.deepEqual(classifyListBound({ total: 2, limit: 2 }), {
    ok: true,
    limit: 2,
    total: 2,
    truncated: false,
  })
  const truncated = classifyListBound({ total: 3, limit: 2 })
  assert.equal(truncated.ok, false)
  assert.equal(truncated.reason, "list-limit-exceeded")
  assert.equal(truncated.truncated, true)
  assert.equal(classifyListBound({ total: 1, limit: MAX_LIST_ENTRIES_LIMIT + 1 }).reason, "invalid-limit")
  assert.equal(classifyListBound({ total: -1, limit: 2 }).reason, "invalid-total")

  const malformed = `sha256:${"f".repeat(64)}`
  const expected = `sha256:${"a".repeat(64)}`
  const cases = [
    [{ present: false }, "missing"],
    [{ present: true, regularFile: false }, "unsafe-path"],
    [{ present: true, readable: false }, "unreadable"],
    [{ present: true, byteLength: 5, maxBytes: 2 }, "size-exceeded"],
    [{ present: true, parsed: false }, "corrupt"],
    [{ present: true, checkLayoutVersion: true, layoutVersion: "9.0.0" }, "unsupported-version"],
    [{ present: true, checkCompletion: true, completionStatus: "running" }, "incomplete-run"],
    [{ present: true, checkCompletion: true, completionStatus: null }, "incomplete-run"],
    [
      {
        present: true,
        checkLineage: true,
        lineageValue: { evidence_basis: "derived_grading", derived_from: null },
      },
      "invalid-lineage",
    ],
    [
      {
        present: true,
        declaredExactBytesDigest: expected,
        actualExactBytesDigest: malformed,
      },
      "digest-mismatch",
    ],
    [
      {
        present: true,
        declaredCanonicalJsonDigest: expected,
        actualCanonicalJsonDigest: `sha256:${"b".repeat(64)}`,
      },
      "digest-mismatch",
    ],
  ]
  for (const [input, reason] of cases) {
    const result = classifyStoredRecord({ ...input, present: input.present ?? true })
    assert.equal(result.ok, false, JSON.stringify(input))
    assert.equal(result.reason, reason, JSON.stringify(input))
  }
  const accepted = classifyStoredRecord({
    present: true,
    regularFile: true,
    readable: true,
    byteLength: 2,
    maxBytes: 10,
    parsed: true,
    checkLayoutVersion: true,
    layoutVersion: "1.0.0",
    checkCompletion: true,
    completionStatus: "completed",
    checkLineage: true,
    lineageValue: { evidence_basis: "execution", derived_from: null },
    declaredExactBytesDigest: expected,
    actualExactBytesDigest: expected,
    declaredCanonicalJsonDigest: expected,
    actualCanonicalJsonDigest: expected,
  })
  assert.equal(accepted.ok, true)
  assert.equal(accepted.marker, null)
})

test("record lineage and manifest classification fail closed without a duplicate schema", () => {
  const d = `sha256:${"c".repeat(64)}`
  assert.equal(classifyRecordLineage({ plain: true }).ok, true)
  assert.equal(classifyRecordLineage({ evidence_basis: "execution", derived_from: null }).ok, true)
  assert.equal(classifyRecordLineage({ evidence_basis: "replay" }).ok, true)
  const derivedOk = classifyRecordLineage({
    evidence_basis: "derived_grading",
    derived_from: { kind: "receipt", id: "parent-1", digest: d },
  })
  assert.equal(derivedOk.ok, true)
  for (const bad of [
    { evidence_basis: "derived_grading", derived_from: null },
    { evidence_basis: "derived_grading", derived_from: { kind: "receipt", id: "p", digest: "bad" } },
    { evidence_basis: "derived_grading", derived_from: { kind: "receipt", id: "p", digest: d, extra: 1 } },
    { evidence_basis: "execution", derived_from: { kind: "receipt", id: "p", digest: d } },
    { evidence_basis: 42 },
  ]) {
    const result = classifyRecordLineage(bad)
    assert.equal(result.ok, false, JSON.stringify(bad))
    assert.equal(result.reason, "invalid-lineage")
    assert.equal(result.marker, "invalid-lineage")
  }

  const entry = (ref) => ({
    ref,
    exact_byte_digest: d,
    canonical_json_digest: d,
  })
  const manifest = {
    layout_version: "1.0.0",
    kind: STORE_MANIFEST_KIND,
    run_id: "run-1",
    status: "completed",
    collection_status: "complete",
    created_at: "2026-12-19T00:00:00.000Z",
    policy_digest: d,
    subject_reviewed_digest: d,
    packet: entry("packet.json"),
    receipts: [{ id: "r1", ...entry("r1.json") }],
  }
  const ok = classifyStoreManifest(manifest, "run-1")
  assert.equal(ok.ok, true)
  assert.equal(ok.manifest.packet.ref, "packet.json")
  assert.equal(ok.manifest.receipts.length, 1)

  const incomplete = { ...manifest, status: "running", collection_status: "incomplete" }
  assert.equal(classifyStoreManifest(incomplete, "run-1").reason, "incomplete-run")
  const allowed = classifyStoreManifest(incomplete, "run-1", { allowIncomplete: true })
  assert.equal(allowed.ok, true)
  assert.equal(classifyStoreManifest({ ...manifest, layout_version: "2.0.0" }).reason, "unsupported-version")
  const missingVersion = { ...manifest }
  delete missingVersion.layout_version
  assert.equal(classifyStoreManifest(missingVersion).reason, "corrupt")
  assert.equal(classifyStoreManifest({ ...manifest, layout_version: 2 }).reason, "corrupt")
  assert.equal(classifyStoreManifest(manifest, "run-2").reason, "invalid-lineage")
  assert.equal(classifyStoreManifest({ ...manifest, extra: true }).reason, "corrupt")
  assert.equal(classifyStoreManifest({ ...manifest, status: "completed", collection_status: "incomplete" }).reason, "invalid-lineage")
  assert.equal(
    classifyStoreManifest({ ...manifest, receipts: [{ id: "r1", ...entry("r1.json") }, { id: "r1", ...entry("r1.json") }] }).reason,
    "invalid-lineage",
  )
  assert.equal(
    classifyStoreManifest({ ...manifest, receipts: [{ id: "r1", ...entry("r1.json"), extra: 1 }] }).reason,
    "corrupt",
  )
  assert.equal(classifyStoreManifest({ ...manifest, packet: { ...entry("packet.json"), exact_byte_digest: "bad" } }).reason, "corrupt")
  assert.equal(classifyStoreManifest({ ...manifest, run_id: "../escape" }).reason, "corrupt")
})

test("store record kinds, references and stored packet references are validated", () => {
  assert.deepEqual(validateStoreRecordKind("artifact"), { ok: true, kind: "artifact" })
  assert.equal(validateStoreRecordKind("index").ok, false)
  assert.equal(validateStoreRecordKind("index").reason, "invalid-kind")

  assert.equal(storeReferencePath("manifest", "run-1").path, ".peritia/evidence/runs/run-1/manifest.json")
  assert.equal(storeReferencePath("receipt", "run-1", "r1.json").path, ".peritia/evidence/runs/run-1/receipts/r1.json")
  assert.equal(storeReferencePath("artifact", "run-1", "packet.json").path, ".peritia/evidence/runs/run-1/artifacts/packet.json")
  assert.equal(storeReferencePath("manifest", "run-1", "extra").ok, false)
  assert.equal(storeReferencePath("manifest", "run-1", "extra").reason, "invalid-kind")
  assert.equal(storeReferencePath("artifact", "run-1", null).ok, false)
  assert.equal(storeReferencePath("receipt", "run-1", "../escape").reason, "traversal-segment")
  assert.equal(storeReferencePath("bogus", "run-1", "x").reason, "invalid-kind")

  assert.deepEqual(parseStoredPacketReference("run-1/packet.json"), {
    ok: true,
    runId: "run-1",
    artifactRef: "packet.json",
    value: "run-1/packet.json",
  })
  for (const bad of [
    null,
    "",
    "run-1",
    "/packet.json",
    "run-1/",
    "../escape/packet.json",
    "run-1/../packet.json",
    "run-1//packet.json",
    "run 1/packet.json",
  ]) {
    const result = parseStoredPacketReference(bad)
    assert.equal(result.ok, false, String(bad))
    assert.equal(result.reason, "invalid-reference", String(bad))
  }
})

test("lifecycle classification and cleanup plan protect referenced, pinned, active, legacy and unmanaged records", () => {
  assert.equal(TEMP_FILE_PREFIX.startsWith("."), true)
  const base = ".peritia/cache/entry.bin"
  const cache = classifyLifecycleRecord({ path: base, lifecycle: "cache" })
  assert.equal(cache.lifecycle, "cache")
  assert.equal(cache.deletable, true)
  assert.equal(cache.protected, false)
  const temp = classifyLifecycleRecord({ path: ".peritia/evidence/runs/r1/.peritia-tmp-x", lifecycle: "temporary" })
  assert.equal(temp.lifecycle, "temporary")
  assert.equal(temp.deletable, true)
  for (const [overrides, reason] of [
    [{ referenced: true }, "referenced-protected"],
    [{ pinned: true }, "pinned-protected"],
    [{ active: true }, "active-protected"],
    [{ legacy: true }, "legacy-protected"],
    [{ published: true }, "published-retained"],
    [{ lifecycle: "operational" }, "operational-retained"],
  ]) {
    const result = classifyLifecycleRecord({ path: base, lifecycle: "cache", ...overrides })
    assert.equal(result.deletable, false, JSON.stringify(overrides))
    assert.equal(result.protected, true, JSON.stringify(overrides))
    assert.equal(result.reason, reason, JSON.stringify(overrides))
  }
  const unmanaged = classifyLifecycleRecord({ path: ".peritia/profile.json", lifecycle: "cache" })
  assert.equal(unmanaged.lifecycle, "unmanaged")
  assert.equal(unmanaged.deletable, false)
  assert.equal(unmanaged.protected, true)
  const symlinkManagedFalse = classifyLifecycleRecord({ path: base, lifecycle: "cache", managed: false })
  assert.equal(symlinkManagedFalse.lifecycle, "unmanaged")
  assert.equal(symlinkManagedFalse.deletable, false)
  const invalid = classifyLifecycleRecord({ path: "../escape", lifecycle: "cache" })
  assert.equal(invalid.ok, false)
  assert.equal(invalid.deletable, false)

  const plan = buildCleanupPlan([
    { path: ".peritia/cache/b.bin", lifecycle: "cache" },
    { path: ".peritia/evidence/runs/r1/.peritia-tmp-1", lifecycle: "temporary" },
    { path: ".peritia/cache/a.bin", lifecycle: "cache", referenced: true },
    { path: ".peritia/evidence/runs/r1/artifacts/packet.json", lifecycle: "operational" },
  ])
  assert.equal(plan.ok, true)
  assert.equal(plan.dryRun, true)
  assert.deepEqual(plan.candidates, [
    ".peritia/cache/b.bin",
    ".peritia/evidence/runs/r1/.peritia-tmp-1",
  ])
  assert.deepEqual(plan.retained, [
    ".peritia/cache/a.bin",
    ".peritia/evidence/runs/r1/artifacts/packet.json",
  ])
  assert.equal(plan.entries[0].path, ".peritia/cache/a.bin")
  const duplicate = buildCleanupPlan([
    { path: ".peritia/cache/a.bin", lifecycle: "cache" },
    { path: ".peritia/cache/a.bin", lifecycle: "cache" },
  ])
  assert.equal(duplicate.ok, false)
  assert.equal(duplicate.reason, "duplicate-path")
  const invalidRecord = buildCleanupPlan([{ path: "../escape", lifecycle: "cache" }])
  assert.equal(invalidRecord.ok, false)
  assert.equal(invalidRecord.reason, "invalid-record")
})

test("legacy migration decisions copy, skip identical, conflict and refuse protected sources", () => {
  const d1 = `sha256:${"1".repeat(64)}`
  const d2 = `sha256:${"2".repeat(64)}`
  const targetBase = {
    path: ".peritia/evidence/runs/run-1/artifacts/legacy.json",
    managed: true,
    byteLength: 5,
    maxBytes: 100,
  }
  const copy = decideLegacyMigration({
    sourcePath: "legacy/evidence.json",
    sourceExists: true,
    sourceExactBytesDigest: d1,
    sourceCanonicalJsonDigest: d2,
    target: { ...targetBase, target: "missing" },
  })
  assert.deepEqual([copy.ok, copy.action, copy.reason], [true, "copy", "target-missing"])
  const skip = decideLegacyMigration({
    sourcePath: "legacy/evidence.json",
    sourceExists: true,
    sourceExactBytesDigest: d1,
    sourceCanonicalJsonDigest: d2,
    target: {
      ...targetBase,
      target: "regular-file",
      existingExactBytesDigest: d1,
      existingCanonicalJsonDigest: d2,
    },
  })
  assert.deepEqual([skip.ok, skip.action, skip.reason], [true, "skip-identical", "target-identical"])
  const conflict = decideLegacyMigration({
    sourcePath: "legacy/evidence.json",
    sourceExists: true,
    sourceExactBytesDigest: d1,
    sourceCanonicalJsonDigest: d2,
    target: {
      ...targetBase,
      target: "regular-file",
      existingExactBytesDigest: d2,
      existingCanonicalJsonDigest: d2,
    },
  })
  assert.deepEqual([conflict.ok, conflict.action, conflict.reason], [false, "conflict", "target-conflict"])
  for (const [source, reason] of [
    ["../escape.json", "source-invalid-path"],
    ["/abs/legacy.json", "source-invalid-path"],
    [".peritia/evidence/runs/r1/artifacts/a.json", "source-protected"],
    [".peritia/activation/backup.json", "source-protected"],
  ]) {
    const result = decideLegacyMigration({
      sourcePath: source,
      sourceExists: true,
      sourceExactBytesDigest: d1,
      sourceCanonicalJsonDigest: d2,
      target: { ...targetBase, target: "missing" },
    })
    assert.equal(result.ok, false, source)
    assert.equal(result.action, "refuse", source)
    assert.equal(result.reason, reason, source)
  }
  const missing = decideLegacyMigration({
    sourcePath: "legacy/missing.json",
    sourceExists: false,
    sourceExactBytesDigest: d1,
    sourceCanonicalJsonDigest: d2,
    target: { ...targetBase, target: "missing" },
  })
  assert.equal(missing.action, "refuse")
  assert.equal(missing.reason, "source-missing")
})

test("gitignore planning is idempotent, preserves existing rules and fails closed on hazards", () => {
  assert.deepEqual([...MANAGED_OPERATIONAL_IGNORE_RULES], [
    ".peritia/evidence/",
    ".peritia/reports/",
    ".peritia/state/",
    ".peritia/cache/",
  ])
  const existing = "# keep me\nignored/\n*.log\n"
  const first = planGitignoreUpdate({ existingText: existing })
  assert.equal(first.ok, true)
  assert.equal(first.changed, true)
  assert.deepEqual(first.applied, [...MANAGED_OPERATIONAL_IGNORE_RULES])
  assert.deepEqual(first.skipped, [])
  assert.equal(first.text.startsWith(existing), true)
  assert.match(first.text, /# keep me\nignored\/\n\*\.log\n\.peritia\/evidence\/\n/)
  const second = planGitignoreUpdate({ existingText: first.text })
  assert.equal(second.ok, true)
  assert.equal(second.changed, false)
  assert.equal(second.text, first.text)
  assert.deepEqual(second.applied, [])
  assert.deepEqual(second.skipped, [...MANAGED_OPERATIONAL_IGNORE_RULES])

  const noTrailingNewline = planGitignoreUpdate({ existingText: "ignored/" })
  assert.equal(noTrailingNewline.ok, true)
  assert.match(noTrailingNewline.text, /^ignored\/\n\.peritia\/evidence\/\n/)
  const crlf = planGitignoreUpdate({ existingText: "ignored/\r\n" })
  assert.equal(crlf.ok, true)
  assert.equal(crlf.text.startsWith("ignored/\r\n.peritia/evidence/\r\n"), true)
  const partial = planGitignoreUpdate({ existingText: ".peritia/evidence\ndocs/\n" })
  assert.equal(partial.ok, true)
  assert.deepEqual(partial.skipped, [".peritia/evidence/"])
  assert.deepEqual(partial.applied, [
    ".peritia/reports/",
    ".peritia/state/",
    ".peritia/cache/",
  ])
  assert.equal(partial.text.startsWith(".peritia/evidence\ndocs/\n"), true)

  for (const [text, reason] of [
    ["/.peritia/evidence/\n", "anchored-rule-hazard"],
    ["/.peritia/\n", "anchored-rule-hazard"],
    ["!.peritia/evidence/\n", "conflicting-rule"],
    ["!.peritia/profile.json\n", "conflicting-rule"],
    [".peritia/\n", "conflicting-rule"],
    [".peritia\n", "conflicting-rule"],
    [".peritia/*\n", "conflicting-rule"],
    [".peritia/evidence/sub\n", "conflicting-rule"],
  ]) {
    const result = planGitignoreUpdate({ existingText: text })
    assert.equal(result.ok, false, text)
    assert.equal(result.changed, false, text)
    assert.equal(result.reason, reason, text)
  }
  assert.equal(planGitignoreUpdate({ existingText: null }).reason, "existing-unreadable")
  assert.equal(planGitignoreUpdate({ existingText: "", rules: ["docs/"] }).reason, "invalid-rule")
  assert.equal(planGitignoreUpdate({ existingText: "", rules: "not-array" }).reason, "invalid-rule")
})
