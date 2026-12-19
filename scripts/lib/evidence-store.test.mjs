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
  EVIDENCE_ROOT,
  INCOMPLETE_RUN_MARKER,
  LIFECYCLE_CLASSES,
  MAX_KEY_BYTES,
  MAX_RUN_ID_BYTES,
  MAX_SEGMENT_BYTES,
  MAX_STORE_PATH_BYTES,
  REPORT_ROOT,
  RUNS_ROOT,
  STATE_ROOT,
  STORE_CONTRACT_VERSION,
  STORE_LAYOUT_VERSION,
  SUPPORTED_LAYOUT_VERSIONS,
  TRACKED_CONFIG_PATH,
  UNSUPPORTED_LAYOUT_MARKER,
  cachePath,
  classifyLayoutVersion,
  classifyProjectPath,
  classifyRunCompletion,
  isPathContainedIn,
  reportPath,
  resolveProjectRoot,
  runArtifactPath,
  runManifestPath,
  runReceiptPath,
  statePath,
  validateBoundedKey,
  validateRunId,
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
