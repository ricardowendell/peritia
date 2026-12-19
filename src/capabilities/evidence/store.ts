// store.ts — pure project-local evidence store layout, classification,
// deterministic root/scope resolution and safe store-relative path contract
// (SPEC-0189 / ADR-0010).
//
// Strict TypeScript and effect-free: this module performs no filesystem,
// child-process, git, network, clock, randomness or model access. It reads
// caller-supplied normalized observations, writes nothing and imports nothing.
// The ADR and the inventory own the decisions; this module only projects them
// deterministically. It does not duplicate the EvidenceReceipt schema or change
// any existing contract version.

export const STORE_CONTRACT_VERSION = "1.0.0"
export const STORE_LAYOUT_VERSION = "1.0.0"
export const SUPPORTED_LAYOUT_VERSIONS = Object.freeze(["1.0.0"] as const)

export const NAMESPACE_ROOT = ".peritia"
export const TRACKED_CONFIG_PATH = ".peritia/profile.json"
export const EVIDENCE_ROOT = ".peritia/evidence"
export const REPORT_ROOT = ".peritia/reports"
export const STATE_ROOT = ".peritia/state"
export const CACHE_ROOT = ".peritia/cache"
export const ACTIVATION_ROOT = ".peritia/activation"
export const RUNS_ROOT = ".peritia/evidence/runs"
export const RUN_MANIFEST_FILE = "manifest.json"
export const RUN_RECEIPTS_DIR = "receipts"
export const RUN_ARTIFACTS_DIR = "artifacts"
export const RUN_OBJECTS_DIR = "objects"

export const MAX_STORE_PATH_BYTES = 4096
export const MAX_SEGMENT_BYTES = 255
export const MAX_KEY_BYTES = 128
export const MAX_RUN_ID_BYTES = 128

export const LIFECYCLE_CLASSES = Object.freeze([
  "temporary",
  "cache",
  "operational",
  "referenced",
  "pinned",
  "published",
] as const)
export type LifecycleClass = (typeof LIFECYCLE_CLASSES)[number]

export const INCOMPLETE_RUN_MARKER = "incomplete"
export const UNSUPPORTED_LAYOUT_MARKER = "unsupported-layout-version"

const RUN_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/
const ABSOLUTE_DRIVE_PATTERN = /^[A-Za-z]:/

// Deterministic UTF-8 byte length without any runtime I/O or encoding surface.
function utf8ByteLength(text: string): number {
  let bytes = 0
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index)
    if (code < 0x80) bytes += 1
    else if (code < 0x800) bytes += 2
    else if (code >= 0xd800 && code <= 0xdbff) {
      bytes += 4
      index += 1
    } else bytes += 3
  }
  return bytes
}

export type StorePathReason =
  | "invalid-path"
  | "empty-path"
  | "nul-byte"
  | "absolute-path"
  | "backslash-separator"
  | "symlink-marker"
  | "path-too-long"
  | "empty-segment"
  | "dot-segment"
  | "traversal-segment"
  | "git-metadata-segment"
  | "segment-too-long"
  | "invalid-run-id"

export type PathValidation =
  | { ok: true; path: string; segments: readonly string[]; byteLength: number }
  | { ok: false; reason: StorePathReason; detail: string }

function pathFailure(reason: StorePathReason, detail: string): PathValidation {
  return { ok: false, reason, detail }
}

export function validateStoreRelativePath(value: unknown): PathValidation {
  if (typeof value !== "string") return pathFailure("invalid-path", "path must be a string")
  if (value.length === 0) return pathFailure("empty-path", "path must not be empty")
  if (value.includes("\0")) return pathFailure("nul-byte", "path must not contain a NUL byte")
  if (value.startsWith("/") || ABSOLUTE_DRIVE_PATTERN.test(value) || value.startsWith("\\\\")) {
    return pathFailure("absolute-path", "path must be relative to its managed root")
  }
  if (value.includes("\\")) {
    return pathFailure("backslash-separator", "path must use forward-slash segments")
  }
  const lower = value.toLowerCase()
  if (lower.startsWith("symlink:") || lower.startsWith("link:")) {
    return pathFailure("symlink-marker", "path must not carry a symlink marker")
  }
  const byteLength = utf8ByteLength(value)
  if (byteLength > MAX_STORE_PATH_BYTES) {
    return pathFailure(
      "path-too-long",
      `path is ${byteLength} bytes; maximum is ${MAX_STORE_PATH_BYTES}`,
    )
  }
  const segments = value.split("/")
  for (const segment of segments) {
    if (segment.length === 0) return pathFailure("empty-segment", "path has an empty segment")
    if (segment === ".") return pathFailure("dot-segment", "path has a dot segment")
    if (segment === "..") return pathFailure("traversal-segment", "path traverses with '..'")
    const segmentLower = segment.toLowerCase()
    if (segmentLower === ".git") {
      return pathFailure("git-metadata-segment", "path must not enter .git metadata")
    }
    if (segmentLower.startsWith("symlink:") || segmentLower.startsWith("link:")) {
      return pathFailure("symlink-marker", "path segment carries a symlink marker")
    }
    if (utf8ByteLength(segment) > MAX_SEGMENT_BYTES) {
      return pathFailure(
        "segment-too-long",
        `segment is ${utf8ByteLength(segment)} bytes; maximum is ${MAX_SEGMENT_BYTES}`,
      )
    }
  }
  return { ok: true, path: value, segments, byteLength }
}

function joinValidated(root: string, relative: PathValidation): PathValidation {
  if (!relative.ok) return relative
  const joined = `${root}/${relative.path}`
  return validateStoreRelativePath(joined)
}

export function isPathContainedIn(root: string, candidate: string): boolean {
  if (typeof root !== "string" || typeof candidate !== "string") return false
  if (!root.startsWith("/") || !candidate.startsWith("/")) return false
  if (root === "/") return candidate.startsWith("/")
  if (root.endsWith("/")) return false
  if (root.includes("//") || candidate.includes("//")) return false
  if (root.slice(1).split("/").some((segment) => segment === "" || segment === "." || segment === "..")) {
    return false
  }
  if (candidate.slice(1).split("/").some((segment) => segment === "" || segment === "." || segment === "..")) {
    return false
  }
  return candidate === root || candidate.startsWith(`${root}/`)
}

export type ProjectPathKind =
  | "tracked-config"
  | "operational"
  | "activation"
  | "unmanaged"
  | "unknown"
  | "invalid"

export type ProjectPathArea =
  | "config"
  | "evidence"
  | "reports"
  | "state"
  | "cache"
  | "activation"
  | null

export type ProjectPathClassification = {
  ok: boolean
  path: string | null
  kind: ProjectPathKind
  area: ProjectPathArea
  tracked: boolean | null
  ignoredByAdrPolicy: boolean
  storeManaged: boolean
  reason: string | null
  detail: string | null
}

function classification(overrides: Partial<ProjectPathClassification>): ProjectPathClassification {
  return {
    ok: true,
    path: null,
    kind: "unmanaged",
    area: null,
    tracked: null,
    ignoredByAdrPolicy: false,
    storeManaged: false,
    reason: null,
    detail: null,
    ...overrides,
  }
}

function isAreaPath(path: string, root: string): boolean {
  return path === root || path.startsWith(`${root}/`)
}

export function classifyProjectPath(value: unknown): ProjectPathClassification {
  const validated = validateStoreRelativePath(value)
  if (!validated.ok) {
    return classification({
      ok: false,
      path: null,
      kind: "invalid",
      reason: validated.reason,
      detail: validated.detail,
    })
  }
  const path = validated.path
  if (path === NAMESPACE_ROOT) {
    return classification({
      path,
      kind: "unknown",
      reason: "namespace-root",
      detail: "the .peritia namespace root is not itself a managed file or area",
    })
  }
  if (path === TRACKED_CONFIG_PATH) {
    return classification({
      path,
      kind: "tracked-config",
      area: "config",
      tracked: true,
      ignoredByAdrPolicy: false,
      storeManaged: false,
    })
  }
  const operational: ReadonlyArray<[string, ProjectPathArea]> = [
    [EVIDENCE_ROOT, "evidence"],
    [REPORT_ROOT, "reports"],
    [STATE_ROOT, "state"],
    [CACHE_ROOT, "cache"],
  ]
  for (const [root, area] of operational) {
    if (isAreaPath(path, root)) {
      return classification({
        path,
        kind: "operational",
        area,
        tracked: false,
        ignoredByAdrPolicy: true,
        storeManaged: true,
      })
    }
  }
  if (isAreaPath(path, ACTIVATION_ROOT)) {
    return classification({
      path,
      kind: "activation",
      area: "activation",
      tracked: false,
      ignoredByAdrPolicy: false,
      storeManaged: false,
      reason: "separate-activation-context",
      detail: "existing project-local activation state remains a separate context",
    })
  }
  if (path.startsWith(`${NAMESPACE_ROOT}/`)) {
    return classification({
      path,
      kind: "unmanaged",
      reason: "unmanaged-peritia-path",
      detail: "path is not declared as tracked configuration or operational state",
    })
  }
  return classification({
    path,
    kind: "unmanaged",
    reason: "outside-peritia-namespace",
    detail: "path is outside the .peritia namespace and remains project-owned",
  })
}

export type RunIdValidation =
  | { ok: true; runId: string }
  | { ok: false; reason: "empty-run-id" | "run-id-too-long" | "invalid-run-id"; detail: string }

export function validateRunId(value: unknown): RunIdValidation {
  if (typeof value !== "string" || value.length === 0) {
    return { ok: false, reason: "empty-run-id", detail: "run id must be a non-empty string" }
  }
  if (utf8ByteLength(value) > MAX_RUN_ID_BYTES) {
    return {
      ok: false,
      reason: "run-id-too-long",
      detail: `run id is ${utf8ByteLength(value)} bytes; maximum is ${MAX_RUN_ID_BYTES}`,
    }
  }
  if (
    !RUN_ID_PATTERN.test(value) ||
    value.includes("..") ||
    value.toLowerCase().includes(".git")
  ) {
    return {
      ok: false,
      reason: "invalid-run-id",
      detail: "run id must be one safe segment of letters, digits, dots, underscores and dashes",
    }
  }
  return { ok: true, runId: value }
}

export function runManifestPath(runId: unknown): PathValidation {
  const validated = validateRunId(runId)
  if (!validated.ok) return pathFailure("invalid-run-id", validated.detail)
  return validateStoreRelativePath(`${RUNS_ROOT}/${validated.runId}/${RUN_MANIFEST_FILE}`)
}

export function runReceiptPath(runId: unknown, reference: unknown): PathValidation {
  const validated = validateRunId(runId)
  if (!validated.ok) return pathFailure("invalid-run-id", validated.detail)
  const relative = validateStoreRelativePath(reference)
  if (!relative.ok) return relative
  return joinValidated(`${RUNS_ROOT}/${validated.runId}/${RUN_RECEIPTS_DIR}`, relative)
}

export function runArtifactPath(runId: unknown, reference: unknown): PathValidation {
  const validated = validateRunId(runId)
  if (!validated.ok) return pathFailure("invalid-run-id", validated.detail)
  const relative = validateStoreRelativePath(reference)
  if (!relative.ok) return relative
  return joinValidated(`${RUNS_ROOT}/${validated.runId}/${RUN_ARTIFACTS_DIR}`, relative)
}

export function reportPath(reference: unknown): PathValidation {
  return joinValidated(REPORT_ROOT, validateStoreRelativePath(reference))
}

export function statePath(reference: unknown): PathValidation {
  return joinValidated(STATE_ROOT, validateStoreRelativePath(reference))
}

export function cachePath(reference: unknown): PathValidation {
  return joinValidated(CACHE_ROOT, validateStoreRelativePath(reference))
}

export type KeyValidation =
  | { ok: true; key: string; byteLength: number }
  | {
      ok: false
      reason: "invalid-key" | "empty-key" | "reserved-key" | "key-too-long"
      detail: string
    }

export function validateBoundedKey(
  value: unknown,
  maxBytes: number = MAX_KEY_BYTES,
): KeyValidation {
  if (typeof value !== "string") {
    return { ok: false, reason: "invalid-key", detail: "key must be a string" }
  }
  if (value.length === 0) {
    return { ok: false, reason: "empty-key", detail: "key must not be empty" }
  }
  if (value.includes("\0") || value.includes("/") || value.includes("\\")) {
    return { ok: false, reason: "invalid-key", detail: "key must not contain NUL or separators" }
  }
  const lower = value.toLowerCase()
  if (
    value === "." ||
    value === ".." ||
    lower === ".git" ||
    lower.startsWith("symlink:") ||
    lower.startsWith("link:")
  ) {
    return { ok: false, reason: "reserved-key", detail: "key is reserved or unsafe" }
  }
  const byteLength = utf8ByteLength(value)
  if (byteLength > maxBytes) {
    return {
      ok: false,
      reason: "key-too-long",
      detail: `key is ${byteLength} bytes; maximum is ${maxBytes}`,
    }
  }
  return { ok: true, key: value, byteLength }
}

export type LayoutVersionClassification =
  | { ok: true; version: string }
  | { ok: false; marker: typeof UNSUPPORTED_LAYOUT_MARKER; detail: string }

export function classifyLayoutVersion(version: unknown): LayoutVersionClassification {
  if (
    typeof version === "string" &&
    (SUPPORTED_LAYOUT_VERSIONS as readonly string[]).includes(version)
  ) {
    return { ok: true, version }
  }
  const rendered =
    typeof version === "string" ? JSON.stringify(version) : version === null ? "null" : typeof version
  return {
    ok: false,
    marker: UNSUPPORTED_LAYOUT_MARKER,
    detail: `unsupported layout version ${rendered}`,
  }
}

export type RunCompletionClassification = {
  status: "complete" | "incomplete" | "unknown"
  marker: typeof INCOMPLETE_RUN_MARKER | null
  detail: string
}

export function classifyRunCompletion(status: unknown): RunCompletionClassification {
  if (status === "completed") {
    return { status: "complete", marker: null, detail: "run manifest is completed" }
  }
  if (typeof status === "string" && status.trim().length > 0) {
    return {
      status: "incomplete",
      marker: INCOMPLETE_RUN_MARKER,
      detail: `run manifest is not completed: ${JSON.stringify(status)}`,
    }
  }
  return {
    status: "unknown",
    marker: INCOMPLETE_RUN_MARKER,
    detail: "run manifest completion status is missing",
  }
}

export type SymlinkAncestry = "safe" | "escape" | "unknown"

export type GitRootObservation = {
  insideWorkTree: boolean
  topLevel?: string | null
  linkedWorktree?: boolean
  nestedRepository?: boolean
  submodule?: boolean
}

export type RootScopeObservation = {
  explicitProject?: string | null
  cwd?: string | null
  git?: GitRootObservation | null
  realpaths?: {
    explicitProject?: string | null
    cwd?: string | null
    gitTopLevel?: string | null
  } | null
  symlinkAncestry?: {
    explicitProject?: SymlinkAncestry
    cwd?: SymlinkAncestry
    gitTopLevel?: SymlinkAncestry
  } | null
}

export type RootScopeRefusalReason =
  | "root-invalid"
  | "root-nul-byte"
  | "root-not-absolute"
  | "root-not-normalized"
  | "root-traversal"
  | "root-filesystem-root"
  | "root-too-long"
  | "realpath-invalid"
  | "symlink-ancestor-escape"
  | "symlink-ancestry-unverified"
  | "git-observation-missing"
  | "git-observation-inconsistent"
  | "git-top-level-missing"
  | "worktree-root-missing"
  | "nested-repository-root-missing"
  | "submodule-root-missing"
  | "cwd-outside-project-root"
  | "realpath-outside-project-root"
  | "realpath-observation-incomplete"
  | "project-root-unavailable"

export type RootScopeSource = "explicit-project" | "git-top-level" | "non-git-cwd"
export type RootIsolation =
  | "explicit-project"
  | "git-project"
  | "linked-worktree"
  | "nested-repository"
  | "submodule"
  | "non-git"

export type RootLayout = {
  profile: string
  evidence: string
  runs: string
  reports: string
  state: string
  cache: string
  activation: string
}

export type RootScopeResolution =
  | {
      ok: true
      root: string
      lexicalRoot: string
      source: RootScopeSource
      isolation: RootIsolation
      layout: RootLayout
    }
  | {
      ok: false
      root: null
      reason: RootScopeRefusalReason
      detail: string
      candidate: string | null
    }

type RootPathCheck =
  | { ok: true; path: string }
  | { ok: false; reason: RootScopeRefusalReason; detail: string }

function rootRefusal(
  reason: RootScopeRefusalReason,
  detail: string,
  candidate: string | null,
): RootScopeResolution {
  return { ok: false, root: null, reason, detail, candidate }
}

function validateObservedRootPath(value: unknown, label: string): RootPathCheck {
  if (typeof value !== "string" || value.length === 0) {
    return { ok: false, reason: "root-invalid", detail: `${label} must be a non-empty string path` }
  }
  if (value.includes("\0")) {
    return { ok: false, reason: "root-nul-byte", detail: `${label} must not contain a NUL byte` }
  }
  if (!value.startsWith("/")) {
    return { ok: false, reason: "root-not-absolute", detail: `${label} must be an absolute POSIX path` }
  }
  if (value.includes("\\")) {
    return { ok: false, reason: "root-not-normalized", detail: `${label} must use forward-slash segments` }
  }
  if (value === "/") {
    return { ok: false, reason: "root-filesystem-root", detail: `${label} must not be the filesystem root` }
  }
  if (value.startsWith("//") || value.endsWith("/") || value.includes("//")) {
    return { ok: false, reason: "root-not-normalized", detail: `${label} must be normalized` }
  }
  const bytes = utf8ByteLength(value)
  if (bytes > MAX_STORE_PATH_BYTES) {
    return {
      ok: false,
      reason: "root-too-long",
      detail: `${label} is ${bytes} bytes; maximum is ${MAX_STORE_PATH_BYTES}`,
    }
  }
  for (const segment of value.slice(1).split("/")) {
    if (segment === "..") {
      return { ok: false, reason: "root-traversal", detail: `${label} must not traverse with '..'` }
    }
    if (segment === "." || segment.length === 0) {
      return { ok: false, reason: "root-not-normalized", detail: `${label} must be normalized` }
    }
    if (utf8ByteLength(segment) > MAX_SEGMENT_BYTES) {
      return {
        ok: false,
        reason: "root-too-long",
        detail: `${label} segment exceeds ${MAX_SEGMENT_BYTES} bytes`,
      }
    }
  }
  return { ok: true, path: value }
}

function ancestryRefusal(
  safety: SymlinkAncestry | undefined,
  label: string,
  candidate: string | null,
): RootScopeResolution | null {
  if (safety === "safe") return null
  if (safety === "escape") {
    return rootRefusal(
      "symlink-ancestor-escape",
      `${label} has a symlink ancestor escaping the project boundary`,
      candidate,
    )
  }
  return rootRefusal(
    "symlink-ancestry-unverified",
    `${label} symlink ancestry was not observed as safe`,
    candidate,
  )
}

function observedRealpath(
  value: unknown,
  label: string,
  candidate: string | null,
): { ok: true; path: string | null } | { ok: false; resolution: RootScopeResolution } {
  if (value === undefined || value === null) return { ok: true, path: null }
  const checked = validateObservedRootPath(value, label)
  if (!checked.ok) {
    return {
      ok: false,
      resolution: rootRefusal(
        "realpath-invalid",
        `${label} is invalid: ${checked.detail}`,
        candidate,
      ),
    }
  }
  return { ok: true, path: checked.path }
}

function okResolution(
  root: string,
  lexicalRoot: string,
  source: RootScopeSource,
  isolation: RootIsolation,
): RootScopeResolution {
  return {
    ok: true,
    root,
    lexicalRoot,
    source,
    isolation,
    layout: {
      profile: TRACKED_CONFIG_PATH,
      evidence: EVIDENCE_ROOT,
      runs: RUNS_ROOT,
      reports: REPORT_ROOT,
      state: STATE_ROOT,
      cache: CACHE_ROOT,
      activation: ACTIVATION_ROOT,
    },
  }
}

export function resolveProjectRoot(observation: RootScopeObservation): RootScopeResolution {
  const explicit = observation?.explicitProject
  if (explicit !== undefined && explicit !== null) {
    const lexical = validateObservedRootPath(explicit, "explicitProject")
    if (!lexical.ok) return rootRefusal(lexical.reason, lexical.detail, null)
    const ancestry = ancestryRefusal(
      observation.symlinkAncestry?.explicitProject,
      "explicitProject",
      lexical.path,
    )
    if (ancestry) return ancestry
    const real = observedRealpath(
      observation.realpaths?.explicitProject,
      "explicitProject realpath",
      lexical.path,
    )
    if (!real.ok) return real.resolution
    return okResolution(real.path ?? lexical.path, lexical.path, "explicit-project", "explicit-project")
  }

  const cwd = observation?.cwd
  if (cwd === undefined || cwd === null) {
    return rootRefusal(
      "project-root-unavailable",
      "no explicit project or cwd observation was supplied; no global fallback is allowed",
      null,
    )
  }
  const cwdLexical = validateObservedRootPath(cwd, "cwd")
  if (!cwdLexical.ok) return rootRefusal(cwdLexical.reason, cwdLexical.detail, null)
  const cwdAncestry = ancestryRefusal(observation.symlinkAncestry?.cwd, "cwd", cwdLexical.path)
  if (cwdAncestry) return cwdAncestry
  const cwdReal = observedRealpath(observation.realpaths?.cwd, "cwd realpath", cwdLexical.path)
  if (!cwdReal.ok) return cwdReal.resolution

  const git = observation.git
  if (git === undefined || git === null || typeof git.insideWorkTree !== "boolean") {
    return rootRefusal(
      "git-observation-missing",
      "caller must supply normalized git worktree facts; no filesystem search or global fallback",
      cwdLexical.path,
    )
  }
  if (git.insideWorkTree === false) {
    if (git.linkedWorktree === true || git.nestedRepository === true || git.submodule === true) {
      return rootRefusal(
        "git-observation-inconsistent",
        "non-Git observation cannot also declare a worktree, nested repository or submodule",
        cwdLexical.path,
      )
    }
    return okResolution(cwdReal.path ?? cwdLexical.path, cwdLexical.path, "non-git-cwd", "non-git")
  }

  const missingRootReason: RootScopeRefusalReason =
    git.linkedWorktree === true
      ? "worktree-root-missing"
      : git.submodule === true
        ? "submodule-root-missing"
        : git.nestedRepository === true
          ? "nested-repository-root-missing"
          : "git-top-level-missing"
  if (git.topLevel === undefined || git.topLevel === null) {
    return rootRefusal(
      missingRootReason,
      "git observation is missing the isolated project root",
      cwdLexical.path,
    )
  }
  const topLexical = validateObservedRootPath(git.topLevel, "gitTopLevel")
  if (!topLexical.ok) return rootRefusal(topLexical.reason, topLexical.detail, cwdLexical.path)
  const topAncestry = ancestryRefusal(
    observation.symlinkAncestry?.gitTopLevel,
    "gitTopLevel",
    topLexical.path,
  )
  if (topAncestry) return topAncestry
  const topReal = observedRealpath(
    observation.realpaths?.gitTopLevel,
    "gitTopLevel realpath",
    topLexical.path,
  )
  if (!topReal.ok) return topReal.resolution

  if (!isPathContainedIn(topLexical.path, cwdLexical.path)) {
    return rootRefusal(
      "cwd-outside-project-root",
      "cwd observation is not inside the observed project root",
      cwdLexical.path,
    )
  }
  if ((topReal.path === null) !== (cwdReal.path === null)) {
    return rootRefusal(
      "realpath-observation-incomplete",
      "git resolution requires cwd and gitTopLevel realpath observations together or neither",
      cwdLexical.path,
    )
  }
  if (topReal.path !== null && cwdReal.path !== null && !isPathContainedIn(topReal.path, cwdReal.path)) {
    return rootRefusal(
      "realpath-outside-project-root",
      "cwd realpath is not inside the observed project root realpath",
      cwdLexical.path,
    )
  }
  const isolation: RootIsolation =
    git.linkedWorktree === true
      ? "linked-worktree"
      : git.submodule === true
        ? "submodule"
        : git.nestedRepository === true
          ? "nested-repository"
          : "git-project"
  return okResolution(topReal.path ?? topLexical.path, topLexical.path, "git-top-level", isolation)
}
