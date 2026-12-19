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
  | "invalid-kind"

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

// ---------------------------------------------------------------------------
// SPEC-0190 extensions: subject observation, immutable publication, bounded
// reads/list, lifecycle, cleanup/migration and ignore planning decisions.
// Everything below remains pure and deterministic: callers supply observed
// facts; no runtime effects, clocks or randomness happen here.

export const MANAGED_OPERATIONAL_ROOTS = Object.freeze([
  EVIDENCE_ROOT,
  REPORT_ROOT,
  STATE_ROOT,
  CACHE_ROOT,
] as const)

export type SubjectObservationClassification = {
  ok: boolean
  path: string | null
  excluded: boolean
  kind: ProjectPathKind
  area: ProjectPathArea
  reason: string | null
  detail: string | null
}

export function classifySubjectObservationPath(value: unknown): SubjectObservationClassification {
  const base = classifyProjectPath(value)
  if (!base.ok) {
    return {
      ok: false,
      path: null,
      excluded: false,
      kind: "invalid",
      area: null,
      reason: base.reason,
      detail: base.detail,
    }
  }
  if (base.kind === "operational" && base.storeManaged) {
    return {
      ok: true,
      path: base.path,
      excluded: true,
      kind: base.kind,
      area: base.area,
      reason: "managed-operational-state",
      detail: "exact managed operational project-local state is excluded from subject observation",
    }
  }
  return {
    ok: true,
    path: base.path,
    excluded: false,
    kind: base.kind,
    area: base.area,
    reason: base.reason,
    detail: base.detail,
  }
}

export function isManagedOperationalPath(value: unknown): boolean {
  return classifySubjectObservationPath(value).excluded
}

export const DIGEST_DOMAINS = Object.freeze([
  "exact-bytes-sha256",
  "canonical-json-sha256",
] as const)
export type DigestDomain = (typeof DIGEST_DOMAINS)[number]

const DIGEST_VALUE = /^sha256:[0-9a-f]{64}$/

export type DigestValidation =
  | { ok: true; digest: string }
  | { ok: false; reason: "invalid-digest"; detail: string }

export function validateDigestValue(value: unknown): DigestValidation {
  if (typeof value !== "string" || !DIGEST_VALUE.test(value)) {
    return {
      ok: false,
      reason: "invalid-digest",
      detail: "digest must be sha256 followed by 64 lowercase hexadecimal characters",
    }
  }
  return { ok: true, digest: value }
}

export type DigestPairValidation =
  | { ok: true; exactBytesDigest: string; canonicalJsonDigest: string }
  | {
      ok: false
      reason: "invalid-exact-bytes-digest" | "invalid-canonical-json-digest"
      detail: string
    }

export function validateDigestPair(
  input: { exactBytes?: unknown; canonicalJson?: unknown } = {},
): DigestPairValidation {
  const exact = validateDigestValue(input.exactBytes)
  if (!exact.ok) {
    return {
      ok: false,
      reason: "invalid-exact-bytes-digest",
      detail: `exact-bytes digest: ${exact.detail}`,
    }
  }
  const canonical = validateDigestValue(input.canonicalJson)
  if (!canonical.ok) {
    return {
      ok: false,
      reason: "invalid-canonical-json-digest",
      detail: `canonical-json digest: ${canonical.detail}`,
    }
  }
  return {
    ok: true,
    exactBytesDigest: exact.digest,
    canonicalJsonDigest: canonical.digest,
  }
}

export type DigestEquality =
  | { ok: true; exactEqual: boolean; canonicalEqual: boolean; identical: boolean }
  | { ok: false; reason: string; detail: string }

export function classifyDigestEquality(
  input: {
    exactBytesLeft?: unknown
    exactBytesRight?: unknown
    canonicalJsonLeft?: unknown
    canonicalJsonRight?: unknown
  } = {},
): DigestEquality {
  const left = validateDigestPair({
    exactBytes: input.exactBytesLeft,
    canonicalJson: input.canonicalJsonLeft,
  })
  if (!left.ok) return { ok: false, reason: left.reason, detail: `left ${left.detail}` }
  const right = validateDigestPair({
    exactBytes: input.exactBytesRight,
    canonicalJson: input.canonicalJsonRight,
  })
  if (!right.ok) return { ok: false, reason: right.reason, detail: `right ${right.detail}` }
  const exactEqual = left.exactBytesDigest === right.exactBytesDigest
  const canonicalEqual = left.canonicalJsonDigest === right.canonicalJsonDigest
  return { ok: true, exactEqual, canonicalEqual, identical: exactEqual && canonicalEqual }
}

export const PUBLICATION_TARGET_STATES = Object.freeze([
  "missing",
  "regular-file",
  "symlink",
  "directory",
  "other",
  "unknown",
] as const)
export type PublicationTargetState = (typeof PUBLICATION_TARGET_STATES)[number]

export type PublicationRefusalReason =
  | "invalid-path"
  | "unmanaged-target"
  | "size-exceeded"
  | "invalid-digest"
  | "target-state-invalid"
  | "symlink-target"
  | "directory-target"
  | "non-regular-target"
  | "content-conflict"

export type PublicationDecision =
  | {
      ok: true
      action: "create" | "idempotent"
      path: string
      reason: "create" | "identical-content"
      detail: string
      exactBytesDigest: string
      canonicalJsonDigest: string
    }
  | {
      ok: false
      action: "refuse"
      path: string | null
      reason: PublicationRefusalReason
      marker: string
      detail: string
    }

export type PublicationObservation = {
  path: unknown
  target?: PublicationTargetState
  managed?: boolean
  byteLength?: number
  maxBytes?: number
  newExactBytesDigest?: unknown
  newCanonicalJsonDigest?: unknown
  existingExactBytesDigest?: unknown
  existingCanonicalJsonDigest?: unknown
}

function publicationRefusal(
  reason: PublicationRefusalReason,
  marker: string,
  detail: string,
  path: string | null,
): PublicationDecision {
  return { ok: false, action: "refuse", path, reason, marker, detail }
}

export function decidePublication(observation: PublicationObservation): PublicationDecision {
  const validated = validateStoreRelativePath(observation?.path)
  if (!validated.ok) {
    return publicationRefusal(
      "invalid-path",
      "unsafe-path",
      `${validated.reason}: ${validated.detail}`,
      null,
    )
  }
  const path = validated.path
  const classified = classifyProjectPath(path)
  if (
    !classified.ok ||
    classified.kind !== "operational" ||
    !classified.storeManaged ||
    observation.managed === false
  ) {
    return publicationRefusal(
      "unmanaged-target",
      "unmanaged-path",
      "publication path is not a managed operational store path",
      path,
    )
  }
  if (observation.byteLength !== undefined) {
    if (!Number.isInteger(observation.byteLength) || observation.byteLength < 0) {
      return publicationRefusal(
        "target-state-invalid",
        "invalid-size",
        "byteLength must be a non-negative integer",
        path,
      )
    }
  }
  if (observation.maxBytes !== undefined) {
    if (!Number.isInteger(observation.maxBytes) || observation.maxBytes < 1) {
      return publicationRefusal(
        "size-exceeded",
        "invalid-limit",
        "maxBytes must be a positive integer",
        path,
      )
    }
  }
  if (
    observation.byteLength !== undefined &&
    observation.maxBytes !== undefined &&
    observation.byteLength > observation.maxBytes
  ) {
    return publicationRefusal(
      "size-exceeded",
      "size-exceeded",
      `record is ${observation.byteLength} bytes; maximum is ${observation.maxBytes}`,
      path,
    )
  }
  const incoming = validateDigestPair({
    exactBytes: observation.newExactBytesDigest,
    canonicalJson: observation.newCanonicalJsonDigest,
  })
  if (!incoming.ok) {
    return publicationRefusal("invalid-digest", "corrupt", incoming.detail, path)
  }
  const state = observation.target
  if (state === undefined || !(PUBLICATION_TARGET_STATES as readonly string[]).includes(state)) {
    return publicationRefusal(
      "target-state-invalid",
      "target-state-invalid",
      "publication requires an observed target state",
      path,
    )
  }
  if (state === "missing") {
    return {
      ok: true,
      action: "create",
      path,
      reason: "create",
      detail: "target is missing; immutable publication may create it",
      exactBytesDigest: incoming.exactBytesDigest,
      canonicalJsonDigest: incoming.canonicalJsonDigest,
    }
  }
  if (state === "unknown") {
    return publicationRefusal(
      "target-state-invalid",
      "target-state-invalid",
      "target state was not observed reliably",
      path,
    )
  }
  if (state === "symlink") {
    return publicationRefusal(
      "symlink-target",
      "unsafe-target",
      "target is a symlink; refusing to publish through a symlink",
      path,
    )
  }
  if (state === "directory") {
    return publicationRefusal(
      "directory-target",
      "unsafe-target",
      "target is a directory; refusing to clobber it",
      path,
    )
  }
  if (state !== "regular-file") {
    return publicationRefusal(
      "non-regular-target",
      "unsafe-target",
      `target is ${state}; only regular files may hold immutable records`,
      path,
    )
  }
  const existing = validateDigestPair({
    exactBytes: observation.existingExactBytesDigest,
    canonicalJson: observation.existingCanonicalJsonDigest,
  })
  if (!existing.ok) {
    return publicationRefusal(
      "invalid-digest",
      "corrupt",
      `existing target digest is invalid: ${existing.detail}`,
      path,
    )
  }
  if (
    existing.exactBytesDigest === incoming.exactBytesDigest &&
    existing.canonicalJsonDigest === incoming.canonicalJsonDigest
  ) {
    return {
      ok: true,
      action: "idempotent",
      path,
      reason: "identical-content",
      detail: "target already holds identical exact bytes and canonical content",
      exactBytesDigest: incoming.exactBytesDigest,
      canonicalJsonDigest: incoming.canonicalJsonDigest,
    }
  }
  return publicationRefusal(
    "content-conflict",
    "conflict",
    "same immutable target already holds different content",
    path,
  )
}

export const DEFAULT_MAX_READ_BYTES = 2 * 1024 * 1024
export const MAX_READ_BYTES_LIMIT = 16 * 1024 * 1024
export const DEFAULT_MAX_LIST_ENTRIES = 512
export const MAX_LIST_ENTRIES_LIMIT = 5000
export const TEMP_FILE_PREFIX = ".peritia-tmp-"

export type ReadSizeDecision = {
  ok: boolean
  bytes: number | null
  maxBytes: number
  reason: "ok" | "size-exceeded" | "invalid-size" | "invalid-limit"
  detail: string
}

export function classifyReadSize(
  input: { bytes?: unknown; maxBytes?: unknown } = {},
): ReadSizeDecision {
  const maxBytes = input.maxBytes === undefined ? DEFAULT_MAX_READ_BYTES : input.maxBytes
  if (
    typeof maxBytes !== "number" ||
    !Number.isInteger(maxBytes) ||
    maxBytes < 1 ||
    maxBytes > MAX_READ_BYTES_LIMIT
  ) {
    return {
      ok: false,
      bytes: null,
      maxBytes: typeof maxBytes === "number" ? maxBytes : DEFAULT_MAX_READ_BYTES,
      reason: "invalid-limit",
      detail: `maxBytes must be an integer between 1 and ${MAX_READ_BYTES_LIMIT}`,
    }
  }
  if (typeof input.bytes !== "number" || !Number.isInteger(input.bytes) || input.bytes < 0) {
    return {
      ok: false,
      bytes: null,
      maxBytes,
      reason: "invalid-size",
      detail: "byte count must be a non-negative integer",
    }
  }
  if (input.bytes > maxBytes) {
    return {
      ok: false,
      bytes: input.bytes,
      maxBytes,
      reason: "size-exceeded",
      detail: `record is ${input.bytes} bytes; maximum is ${maxBytes}`,
    }
  }
  return {
    ok: true,
    bytes: input.bytes,
    maxBytes,
    reason: "ok",
    detail: `record is ${input.bytes} bytes within ${maxBytes}`,
  }
}

export type ListBoundDecision =
  | { ok: true; limit: number; total: number; truncated: false }
  | {
      ok: false
      limit: number | null
      total: number | null
      truncated: boolean
      reason: "list-limit-exceeded" | "invalid-limit" | "invalid-total"
      detail: string
    }

export function classifyListBound(
  input: { total?: unknown; limit?: unknown } = {},
): ListBoundDecision {
  const limit = input.limit === undefined ? DEFAULT_MAX_LIST_ENTRIES : input.limit
  if (
    typeof limit !== "number" ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > MAX_LIST_ENTRIES_LIMIT
  ) {
    return {
      ok: false,
      limit: null,
      total: null,
      truncated: false,
      reason: "invalid-limit",
      detail: `list limit must be an integer between 1 and ${MAX_LIST_ENTRIES_LIMIT}`,
    }
  }
  if (typeof input.total !== "number" || !Number.isInteger(input.total) || input.total < 0) {
    return {
      ok: false,
      limit,
      total: null,
      truncated: false,
      reason: "invalid-total",
      detail: "list total must be a non-negative integer",
    }
  }
  if (input.total > limit) {
    return {
      ok: false,
      limit,
      total: input.total,
      truncated: true,
      reason: "list-limit-exceeded",
      detail: `list has ${input.total} entries, exceeding limit ${limit}`,
    }
  }
  return { ok: true, limit, total: input.total, truncated: false }
}

export const STORE_ERROR_REASONS = Object.freeze([
  "missing",
  "corrupt",
  "incomplete-run",
  "unsupported-version",
  "invalid-lineage",
  "invalid-packet",
  "invalid-path",
  "invalid-input",
  "invalid-reference",
  "invalid-json",
  "unreadable",
  "unsafe-path",
  "unmanaged-path",
  "size-exceeded",
  "list-limit-exceeded",
  "digest-mismatch",
  "content-conflict",
  "conflict",
  "duplicate-record",
  "approval-required",
  "plan-stale",
  "durability-unsupported",
  "permission-denied",
  "read-only-filesystem",
  "no-space",
  "io-error",
  "migration-refused",
  "store-missing",
] as const)
export type StoreErrorReason = (typeof STORE_ERROR_REASONS)[number]

export type StoreErrorRecord = {
  ok: false
  reason: StoreErrorReason
  marker: string
  detail: string
}

export function storeErrorMarker(reason: StoreErrorReason): string {
  switch (reason) {
    case "missing":
      return "missing"
    case "corrupt":
    case "digest-mismatch":
    case "invalid-json":
    case "invalid-packet":
      return "corrupt"
    // (invalid-json belongs to the corrupt group above)
    case "incomplete-run":
      return "incomplete"
    case "unsupported-version":
      return UNSUPPORTED_LAYOUT_MARKER
    case "invalid-lineage":
      return "invalid-lineage"
    case "size-exceeded":
      return "size-exceeded"
    case "list-limit-exceeded":
      return "list-limit"
    case "content-conflict":
    case "conflict":
    case "duplicate-record":
      return "conflict"
    case "unsafe-path":
    case "unmanaged-path":
    case "invalid-path":
    case "invalid-reference":
      return "unsafe-path"
    case "approval-required":
      return "approval-required"
    case "plan-stale":
      return "plan-stale"
    case "durability-unsupported":
      return "durability-unsupported"
    case "permission-denied":
      return "permission-denied"
    case "read-only-filesystem":
      return "read-only-filesystem"
    case "no-space":
      return "no-space"
    case "unreadable":
      return "unreadable"
    case "migration-refused":
      return "refused"
    case "invalid-input":
      return "invalid-input"
    case "io-error":
      return "error"
    case "store-missing":
      return "missing"
  }
}

export type RecordLineageClassification =
  | { ok: true; checked: boolean; detail: string }
  | { ok: false; reason: "invalid-lineage"; marker: "invalid-lineage"; detail: string }

function lineageFailure(detail: string): RecordLineageClassification {
  return { ok: false, reason: "invalid-lineage", marker: "invalid-lineage", detail }
}

export function classifyRecordLineage(value: unknown): RecordLineageClassification {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return lineageFailure("record is not a JSON object")
  }
  const record = value as Record<string, unknown>
  const hasBasis = Object.prototype.hasOwnProperty.call(record, "evidence_basis")
  const hasDerived = Object.prototype.hasOwnProperty.call(record, "derived_from")
  if (!hasBasis && !hasDerived) {
    return { ok: true, checked: false, detail: "record carries no receipt lineage fields" }
  }
  const basis = record.evidence_basis
  if (typeof basis !== "string" || basis.length === 0) {
    return lineageFailure("evidence_basis must be a non-empty string")
  }
  const derived = record.derived_from
  if (basis === "derived_grading") {
    if (typeof derived !== "object" || derived === null || Array.isArray(derived)) {
      return lineageFailure("derived_grading requires one derived_from parent object")
    }
    const parent = derived as Record<string, unknown>
    for (const key of Object.keys(parent)) {
      if (!["kind", "id", "digest"].includes(key)) {
        return lineageFailure(`derived_from has unknown field ${key}`)
      }
    }
    if (typeof parent.kind !== "string" || parent.kind.length === 0) {
      return lineageFailure("derived_from.kind must be a non-empty string")
    }
    if (typeof parent.id !== "string" || parent.id.length === 0) {
      return lineageFailure("derived_from.id must be a non-empty string")
    }
    const digest = validateDigestValue(parent.digest)
    if (!digest.ok) return lineageFailure(`derived_from.digest ${digest.detail}`)
    return { ok: true, checked: true, detail: "derived_grading has one valid immutable parent" }
  }
  if (hasDerived && derived !== null && derived !== undefined) {
    return lineageFailure("derived_from must be absent or null unless evidence_basis is derived_grading")
  }
  return { ok: true, checked: true, detail: "lineage fields are structurally consistent" }
}

export type StoredRecordClassificationInput = {
  present?: boolean
  regularFile?: boolean
  readable?: boolean
  byteLength?: number
  maxBytes?: number
  parsed?: boolean
  checkLayoutVersion?: boolean
  layoutVersion?: unknown
  checkCompletion?: boolean
  completionStatus?: unknown
  checkLineage?: boolean
  lineageValue?: unknown
  declaredExactBytesDigest?: unknown
  actualExactBytesDigest?: unknown
  declaredCanonicalJsonDigest?: unknown
  actualCanonicalJsonDigest?: unknown
}

export type StoredRecordClassification =
  | { ok: true; marker: null; detail: string }
  | StoreErrorRecord

function recordFailure(reason: StoreErrorReason, detail: string): StoreErrorRecord {
  return { ok: false, reason, marker: storeErrorMarker(reason), detail }
}

export function classifyStoredRecord(
  input: StoredRecordClassificationInput = {},
): StoredRecordClassification {
  if (input.present === false) {
    return recordFailure("missing", "record is missing")
  }
  if (input.regularFile === false) {
    return recordFailure("unsafe-path", "record is not a regular file")
  }
  if (input.readable === false) {
    return recordFailure("unreadable", "record could not be read")
  }
  if (input.byteLength !== undefined) {
    const size = classifyReadSize({ bytes: input.byteLength, maxBytes: input.maxBytes })
    if (!size.ok) {
      const reason: StoreErrorReason =
        size.reason === "size-exceeded" ? "size-exceeded" : "invalid-input"
      return recordFailure(reason, size.detail)
    }
  }
  if (input.parsed === false) {
    return recordFailure("corrupt", "record is not valid JSON")
  }
  if (input.checkLayoutVersion === true) {
    const version = classifyLayoutVersion(input.layoutVersion)
    if (!version.ok) return recordFailure("unsupported-version", version.detail)
  }
  if (input.checkCompletion === true) {
    const completion = classifyRunCompletion(input.completionStatus)
    if (completion.status !== "complete") {
      return recordFailure("incomplete-run", completion.detail)
    }
  }
  if (input.checkLineage === true) {
    const lineage = classifyRecordLineage(input.lineageValue)
    if (!lineage.ok) return recordFailure("invalid-lineage", lineage.detail)
  }
  const declaredExact = input.declaredExactBytesDigest
  if (declaredExact !== undefined) {
    const declared = validateDigestValue(declaredExact)
    if (!declared.ok) {
      return recordFailure("corrupt", `declared exact-bytes digest: ${declared.detail}`)
    }
    const actual = validateDigestValue(input.actualExactBytesDigest)
    if (!actual.ok) {
      return recordFailure("corrupt", `actual exact-bytes digest: ${actual.detail}`)
    }
    if (declared.digest !== actual.digest) {
      return recordFailure("digest-mismatch", "exact-bytes digest does not match the declared digest")
    }
  }
  const declaredCanonical = input.declaredCanonicalJsonDigest
  if (declaredCanonical !== undefined) {
    const declared = validateDigestValue(declaredCanonical)
    if (!declared.ok) {
      return recordFailure("corrupt", `declared canonical-json digest: ${declared.detail}`)
    }
    const actual = validateDigestValue(input.actualCanonicalJsonDigest)
    if (!actual.ok) {
      return recordFailure("corrupt", `actual canonical-json digest: ${actual.detail}`)
    }
    if (declared.digest !== actual.digest) {
      return recordFailure(
        "digest-mismatch",
        "canonical-json digest does not match the declared digest",
      )
    }
  }
  return { ok: true, marker: null, detail: "record passed store consistency checks" }
}

export const STORE_RECORD_KINDS = Object.freeze(["manifest", "receipt", "artifact"] as const)
export type StoreReferenceKind = (typeof STORE_RECORD_KINDS)[number]

export function validateStoreRecordKind(
  value: unknown,
): { ok: true; kind: StoreReferenceKind } | { ok: false; reason: "invalid-kind"; detail: string } {
  if (typeof value === "string" && (STORE_RECORD_KINDS as readonly string[]).includes(value)) {
    return { ok: true, kind: value as StoreReferenceKind }
  }
  return {
    ok: false,
    reason: "invalid-kind",
    detail: `record kind must be one of ${STORE_RECORD_KINDS.join(", ")}`,
  }
}

export function storeReferencePath(
  kind: unknown,
  runId: unknown,
  ref: unknown = null,
): PathValidation {
  const validatedKind = validateStoreRecordKind(kind)
  if (!validatedKind.ok) return pathFailure("invalid-kind", validatedKind.detail)
  if (validatedKind.kind === "manifest") {
    if (ref !== null && ref !== undefined) {
      return pathFailure("invalid-kind", "manifest references take no separate ref")
    }
    return runManifestPath(runId)
  }
  if (ref === null || ref === undefined) {
    return pathFailure("invalid-path", `${validatedKind.kind} references require a ref`)
  }
  return validatedKind.kind === "receipt"
    ? runReceiptPath(runId, ref)
    : runArtifactPath(runId, ref)
}

export const STORE_MANIFEST_KIND = "review-packet"
export const STORE_MANIFEST_KEYS = Object.freeze([
  "layout_version",
  "kind",
  "run_id",
  "status",
  "created_at",
  "collection_status",
  "policy_digest",
  "subject_reviewed_digest",
  "packet",
  "receipts",
] as const)

export type StoreManifestEntry = {
  ref: string
  exact_byte_digest: string
  canonical_json_digest: string
}

export type StoreManifestReceiptEntry = StoreManifestEntry & { id: string }

export type StoreManifest = {
  layout_version: string
  kind: typeof STORE_MANIFEST_KIND
  run_id: string
  status: string
  created_at: string
  collection_status?: "complete" | "incomplete"
  policy_digest: string
  subject_reviewed_digest: string
  packet: StoreManifestEntry
  receipts: StoreManifestReceiptEntry[]
}

export type StoreManifestClassification =
  | { ok: true; manifest: StoreManifest }
  | StoreErrorRecord

function manifestEntry(
  value: unknown,
  { requireId = false }: { requireId?: boolean } = {},
): StoreManifestEntry | StoreErrorRecord | (StoreManifestReceiptEntry & Record<string, unknown>) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return recordFailure("corrupt", "manifest entry must be a JSON object")
  }
  const entry = value as Record<string, unknown>
  const allowed = requireId
    ? ["id", "ref", "exact_byte_digest", "canonical_json_digest"]
    : ["ref", "exact_byte_digest", "canonical_json_digest"]
  for (const key of Object.keys(entry)) {
    if (!allowed.includes(key)) {
      return recordFailure("corrupt", `manifest entry has unknown field ${key}`)
    }
  }
  const ref = validateStoreRelativePath(entry.ref)
  if (!ref.ok) {
    return recordFailure("corrupt", `manifest entry ref is invalid: ${ref.reason}: ${ref.detail}`)
  }
  const digests = validateDigestPair({
    exactBytes: entry.exact_byte_digest,
    canonicalJson: entry.canonical_json_digest,
  })
  if (!digests.ok) {
    return recordFailure("corrupt", `manifest entry digest is invalid: ${digests.detail}`)
  }
  if (requireId) {
    const id = validateBoundedKey(entry.id)
    if (!id.ok) {
      return recordFailure("corrupt", `manifest receipt id is invalid: ${id.reason}: ${id.detail}`)
    }
    return {
      id: id.key,
      ref: ref.path,
      exact_byte_digest: digests.exactBytesDigest,
      canonical_json_digest: digests.canonicalJsonDigest,
    }
  }
  return {
    ref: ref.path,
    exact_byte_digest: digests.exactBytesDigest,
    canonical_json_digest: digests.canonicalJsonDigest,
  }
}

function isStoreErrorRecord(value: unknown): value is StoreErrorRecord {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { ok?: unknown }).ok === false &&
    typeof (value as { reason?: unknown }).reason === "string"
  )
}

export function classifyStoreManifest(
  value: unknown,
  expectedRunId: unknown = undefined,
  options: { allowIncomplete?: boolean } = {},
): StoreManifestClassification {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return recordFailure("corrupt", "manifest must be a JSON object")
  }
  const raw = value as Record<string, unknown>
  for (const key of Object.keys(raw)) {
    if (!(STORE_MANIFEST_KEYS as readonly string[]).includes(key)) {
      return recordFailure("corrupt", `manifest has unknown field ${key}`)
    }
  }
  if (
    !Object.prototype.hasOwnProperty.call(raw, "layout_version") ||
    typeof raw.layout_version !== "string"
  ) {
    return recordFailure("corrupt", "manifest layout_version is missing or not a string")
  }
  const version = classifyLayoutVersion(raw.layout_version)
  if (!version.ok) return recordFailure("unsupported-version", version.detail)
  if (raw.kind !== STORE_MANIFEST_KIND) {
    return recordFailure("corrupt", `manifest kind must be ${STORE_MANIFEST_KIND}`)
  }
  const runId = validateRunId(raw.run_id)
  if (!runId.ok) return recordFailure("corrupt", `manifest run id is invalid: ${runId.detail}`)
  if (expectedRunId !== undefined) {
    const expected = validateRunId(expectedRunId)
    if (!expected.ok || expected.runId !== runId.runId) {
      return recordFailure("invalid-lineage", "manifest run id does not match the expected run")
    }
  }
  if (typeof raw.status !== "string" || raw.status.length === 0) {
    return recordFailure("incomplete-run", "manifest completion status is missing")
  }
  if (raw.collection_status !== undefined) {
    if (raw.collection_status !== "complete" && raw.collection_status !== "incomplete") {
      return recordFailure("corrupt", "manifest collection_status must be complete or incomplete")
    }
    if (raw.collection_status === "incomplete" && raw.status === "completed") {
      return recordFailure(
        "invalid-lineage",
        "manifest cannot be completed while collection_status is incomplete",
      )
    }
  }
  if (!options.allowIncomplete) {
    const completion = classifyRunCompletion(raw.status)
    if (completion.status !== "complete") {
      return recordFailure("incomplete-run", completion.detail)
    }
  }
  if (typeof raw.created_at !== "string" || raw.created_at.length === 0) {
    return recordFailure("corrupt", "manifest created_at must be a non-empty string")
  }
  const policy = validateDigestValue(raw.policy_digest)
  if (!policy.ok) return recordFailure("corrupt", `manifest policy_digest is invalid`)
  const subject = validateDigestValue(raw.subject_reviewed_digest)
  if (!subject.ok) return recordFailure("corrupt", `manifest subject_reviewed_digest is invalid`)
  const packet = manifestEntry(raw.packet)
  if (isStoreErrorRecord(packet)) return packet
  if (!Array.isArray(raw.receipts)) {
    return recordFailure("corrupt", "manifest receipts must be an array")
  }
  const receipts: StoreManifestReceiptEntry[] = []
  const ids = new Set<string>()
  for (const item of raw.receipts) {
    const entry = manifestEntry(item, { requireId: true })
    if (isStoreErrorRecord(entry)) return entry
    const receipt = entry as StoreManifestReceiptEntry
    if (ids.has(receipt.id)) {
      return recordFailure("invalid-lineage", `manifest has duplicate receipt id ${receipt.id}`)
    }
    ids.add(receipt.id)
    receipts.push(receipt)
  }
  const manifest: StoreManifest = {
    layout_version: version.version,
    kind: STORE_MANIFEST_KIND,
    run_id: runId.runId,
    status: raw.status,
    created_at: raw.created_at,
    policy_digest: policy.digest,
    subject_reviewed_digest: subject.digest,
    packet: packet as StoreManifestEntry,
    receipts,
  }
  if (raw.collection_status === "complete" || raw.collection_status === "incomplete") {
    manifest.collection_status = raw.collection_status
  }
  return { ok: true, manifest }
}

export type StoredPacketReferenceParse =
  | { ok: true; runId: string; artifactRef: string; value: string }
  | { ok: false; reason: "invalid-reference"; detail: string }

export function parseStoredPacketReference(value: unknown): StoredPacketReferenceParse {
  if (typeof value !== "string" || value.length === 0) {
    return { ok: false, reason: "invalid-reference", detail: "stored packet reference must be a non-empty string" }
  }
  const slash = value.indexOf("/")
  if (slash <= 0 || slash === value.length - 1) {
    return {
      ok: false,
      reason: "invalid-reference",
      detail: "stored packet reference must be <run-id>/<artifact-ref>",
    }
  }
  const runId = validateRunId(value.slice(0, slash))
  if (!runId.ok) {
    return {
      ok: false,
      reason: "invalid-reference",
      detail: `stored packet run id: ${runId.detail}`,
    }
  }
  const artifactRef = validateStoreRelativePath(value.slice(slash + 1))
  if (!artifactRef.ok) {
    return {
      ok: false,
      reason: "invalid-reference",
      detail: `stored packet artifact ref: ${artifactRef.reason}: ${artifactRef.detail}`,
    }
  }
  return { ok: true, runId: runId.runId, artifactRef: artifactRef.path, value }
}

export type LifecycleRecordClassification = {
  ok: boolean
  path: string | null
  lifecycle: LifecycleClass | "unmanaged" | "invalid"
  protected: boolean
  deletable: boolean
  reason: string
  detail: string
}

export type LifecycleRecordInput = {
  path: unknown
  lifecycle?: unknown
  managed?: boolean
  referenced?: boolean
  pinned?: boolean
  active?: boolean
  legacy?: boolean
  temporary?: boolean
  cache?: boolean
  published?: boolean
  operational?: boolean
}

export function classifyLifecycleRecord(
  input: LifecycleRecordInput,
): LifecycleRecordClassification {
  const validated = validateStoreRelativePath(input?.path)
  if (!validated.ok) {
    return {
      ok: false,
      path: null,
      lifecycle: "invalid",
      protected: true,
      deletable: false,
      reason: "invalid-path",
      detail: `${validated.reason}: ${validated.detail}`,
    }
  }
  const path = validated.path
  const classified = classifyProjectPath(path)
  const managedOperational =
    classified.ok && classified.kind === "operational" && classified.storeManaged
  if (input.managed === false || !managedOperational) {
    return {
      ok: true,
      path,
      lifecycle: "unmanaged",
      protected: true,
      deletable: false,
      reason: "unmanaged-protected",
      detail: "path is not managed operational store state and is protected",
    }
  }
  if (input.pinned === true) {
    return {
      ok: true,
      path,
      lifecycle: "pinned",
      protected: true,
      deletable: false,
      reason: "pinned-protected",
      detail: "pinned record is protected from cleanup",
    }
  }
  if (input.referenced === true) {
    return {
      ok: true,
      path,
      lifecycle: "referenced",
      protected: true,
      deletable: false,
      reason: "referenced-protected",
      detail: "referenced record is protected from cleanup",
    }
  }
  if (input.legacy === true) {
    return {
      ok: true,
      path,
      lifecycle: "operational",
      protected: true,
      deletable: false,
      reason: "legacy-protected",
      detail: "legacy record is protected from cleanup",
    }
  }
  if (input.active === true) {
    return {
      ok: true,
      path,
      lifecycle: "operational",
      protected: true,
      deletable: false,
      reason: "active-protected",
      detail: "active record is protected from cleanup",
    }
  }
  if (input.published === true) {
    return {
      ok: true,
      path,
      lifecycle: "published",
      protected: true,
      deletable: false,
      reason: "published-retained",
      detail: "published record is retained, not auto-deleted",
    }
  }
  let requested: string | null = null
  if (input.lifecycle !== undefined && input.lifecycle !== null) {
    if (
      typeof input.lifecycle !== "string" ||
      !(LIFECYCLE_CLASSES as readonly string[]).includes(input.lifecycle)
    ) {
      return {
        ok: true,
        path,
        lifecycle: "operational",
        protected: true,
        deletable: false,
        reason: "unknown-lifecycle-retained",
        detail: "unknown lifecycle class falls back to retained operational state",
      }
    }
    requested = input.lifecycle
  }
  const lifecycle: LifecycleClass =
    requested !== null
      ? (requested as LifecycleClass)
      : input.temporary === true
        ? "temporary"
        : input.cache === true
          ? "cache"
          : "operational"
  if (lifecycle === "pinned") {
    return {
      ok: true,
      path,
      lifecycle,
      protected: true,
      deletable: false,
      reason: "pinned-protected",
      detail: "pinned record is protected from cleanup",
    }
  }
  if (lifecycle === "referenced") {
    return {
      ok: true,
      path,
      lifecycle,
      protected: true,
      deletable: false,
      reason: "referenced-protected",
      detail: "referenced record is protected from cleanup",
    }
  }
  if (lifecycle === "published") {
    return {
      ok: true,
      path,
      lifecycle,
      protected: true,
      deletable: false,
      reason: "published-retained",
      detail: "published record is retained, not auto-deleted",
    }
  }
  if (lifecycle === "temporary" || lifecycle === "cache") {
    return {
      ok: true,
      path,
      lifecycle,
      protected: false,
      deletable: true,
      reason: `${lifecycle}-candidate`,
      detail: `${lifecycle} record is a cleanup candidate only under an explicitly approved current plan`,
    }
  }
  return {
    ok: true,
    path,
    lifecycle: "operational",
    protected: true,
    deletable: false,
    reason: "operational-retained",
    detail: "operational record is retained, not auto-deleted",
  }
}

export type CleanupPlanEntry = {
  path: string
  lifecycle: LifecycleClass | "unmanaged"
  action: "delete" | "retain"
  protected: boolean
  deletable: boolean
  reason: string
  detail: string
}

export type CleanupPlan = {
  ok: true
  dryRun: true
  entries: CleanupPlanEntry[]
  candidates: string[]
  retained: string[]
}

export function buildCleanupPlan(
  records: ReadonlyArray<LifecycleRecordInput>,
): CleanupPlan | { ok: false; reason: "invalid-record" | "duplicate-path"; detail: string } {
  if (!Array.isArray(records)) {
    return { ok: false, reason: "invalid-record", detail: "cleanup records must be an array" }
  }
  const seen = new Set<string>()
  const entries: CleanupPlanEntry[] = []
  for (const record of records) {
    const classified = classifyLifecycleRecord(record)
    if (!classified.ok || classified.path === null || classified.lifecycle === "invalid") {
      return {
        ok: false,
        reason: "invalid-record",
        detail: classified.detail,
      }
    }
    if (seen.has(classified.path)) {
      return {
        ok: false,
        reason: "duplicate-path",
        detail: `cleanup record path is duplicated: ${classified.path}`,
      }
    }
    seen.add(classified.path)
    entries.push({
      path: classified.path,
      lifecycle: classified.lifecycle,
      action: classified.deletable ? "delete" : "retain",
      protected: classified.protected,
      deletable: classified.deletable,
      reason: classified.reason,
      detail: classified.detail,
    })
  }
  entries.sort((left, right) => (left.path === right.path ? 0 : left.path < right.path ? -1 : 1))
  return {
    ok: true,
    dryRun: true,
    entries,
    candidates: entries.filter((entry) => entry.action === "delete").map((entry) => entry.path),
    retained: entries.filter((entry) => entry.action === "retain").map((entry) => entry.path),
  }
}

export type MigrationAction = "copy" | "skip-identical" | "conflict" | "refuse"

export type MigrationDecision = {
  ok: boolean
  action: MigrationAction
  reason: string
  detail: string
  targetPath: string | null
}

export type LegacyMigrationDecisionInput = {
  sourcePath: unknown
  sourceExists?: boolean
  sourceExactBytesDigest?: unknown
  sourceCanonicalJsonDigest?: unknown
  target: PublicationObservation
}

function migrationRefusal(reason: string, detail: string): MigrationDecision {
  return { ok: false, action: "refuse", reason, detail, targetPath: null }
}

export function decideLegacyMigration(input: LegacyMigrationDecisionInput): MigrationDecision {
  const source = validateStoreRelativePath(input?.sourcePath)
  if (!source.ok) {
    return migrationRefusal(
      "source-invalid-path",
      `legacy source path is invalid: ${source.reason}: ${source.detail}`,
    )
  }
  const sourceClass = classifyProjectPath(source.path)
  if (!sourceClass.ok) {
    return migrationRefusal(
      "source-invalid-path",
      `legacy source path cannot be classified: ${sourceClass.reason ?? "invalid"}`,
    )
  }
  if (sourceClass.kind === "operational") {
    return migrationRefusal(
      "source-protected",
      "managed operational store state is not a legacy migration source",
    )
  }
  if (sourceClass.kind === "activation") {
    return migrationRefusal(
      "source-protected",
      "activation state remains a separate context and is not migrated into the evidence store",
    )
  }
  if (input.sourceExists !== true) {
    return migrationRefusal("source-missing", "legacy source does not exist")
  }
  const sourceDigests = validateDigestPair({
    exactBytes: input.sourceExactBytesDigest,
    canonicalJson: input.sourceCanonicalJsonDigest,
  })
  if (!sourceDigests.ok) {
    return migrationRefusal("source-digest-invalid", sourceDigests.detail)
  }
  const target = decidePublication({
    ...input.target,
    newExactBytesDigest: sourceDigests.exactBytesDigest,
    newCanonicalJsonDigest: sourceDigests.canonicalJsonDigest,
  })
  if (target.ok) {
    if (target.action === "create") {
      return {
        ok: true,
        action: "copy",
        reason: "target-missing",
        detail: "copy legacy source to a new immutable target; source is preserved",
        targetPath: target.path,
      }
    }
    return {
      ok: true,
      action: "skip-identical",
      reason: "target-identical",
      detail: "target already holds identical content; source is preserved",
      targetPath: target.path,
    }
  }
  if (target.reason === "content-conflict") {
    return {
      ok: false,
      action: "conflict",
      reason: "target-conflict",
      detail: target.detail,
      targetPath: target.path,
    }
  }
  return {
    ok: false,
    action: "refuse",
    reason: target.reason,
    detail: target.detail,
    targetPath: target.path,
  }
}

export const MANAGED_OPERATIONAL_IGNORE_RULES = Object.freeze([
  ".peritia/evidence/",
  ".peritia/reports/",
  ".peritia/state/",
  ".peritia/cache/",
] as const)

export type GitignorePlanFailure = {
  ok: false
  changed: false
  reason:
    | "existing-unreadable"
    | "conflicting-rule"
    | "anchored-rule-hazard"
    | "invalid-rule"
  line: number | null
  detail: string
}

export type GitignorePlanSuccess = {
  ok: true
  changed: boolean
  text: string
  applied: string[]
  skipped: string[]
  preserved: number
  ruleOrder: string[]
}

export type GitignorePlan = GitignorePlanSuccess | GitignorePlanFailure

function gitignoreFailure(
  reason: GitignorePlanFailure["reason"],
  line: number | null,
  detail: string,
): GitignorePlanFailure {
  return { ok: false, changed: false, reason, line, detail }
}

export function planGitignoreUpdate(
  input: { existingText?: unknown; rules?: unknown } = {},
): GitignorePlan {
  if (typeof input.existingText !== "string") {
    return gitignoreFailure(
      "existing-unreadable",
      null,
      "existing .gitignore text is not a readable string",
    )
  }
  const existingText = input.existingText
  const rulesInput = input.rules === undefined ? [...MANAGED_OPERATIONAL_IGNORE_RULES] : input.rules
  if (!Array.isArray(rulesInput)) {
    return gitignoreFailure("invalid-rule", null, "approved managed rules must be an array")
  }
  const rules: string[] = []
  const seenRules = new Set<string>()
  for (const rule of rulesInput) {
    if (
      typeof rule !== "string" ||
      !(MANAGED_OPERATIONAL_IGNORE_RULES as readonly string[]).includes(rule)
    ) {
      return gitignoreFailure(
        "invalid-rule",
        null,
        `rule ${JSON.stringify(rule)} is not an approved managed operational rule`,
      )
    }
    if (!seenRules.has(rule)) {
      seenRules.add(rule)
      rules.push(rule)
    }
  }
  const existingApproved = new Set<string>()
  const lines = existingText.split(/\r?\n/)
  let preserved = 0
  for (let index = 0; index < lines.length; index += 1) {
    const raw = lines[index] ?? ""
    const lineNumber = index + 1
    const trimmed = raw.trim()
    if (trimmed === "") continue
    if (trimmed.startsWith("#")) {
      preserved += 1
      continue
    }
    const pattern = trimmed
    if (pattern.startsWith("!")) {
      const target = pattern.slice(1).trim()
      if (
        target === ".peritia" ||
        target.startsWith(".peritia/") ||
        target.startsWith(".peritia") ||
        target === "/.peritia" ||
        target.startsWith("/.peritia/") ||
        target.startsWith("/.peritia")
      ) {
        return gitignoreFailure(
          "conflicting-rule",
          lineNumber,
          `negation rule ${JSON.stringify(pattern)} can override managed operational ignore policy`,
        )
      }
      preserved += 1
      continue
    }
    if (pattern.startsWith("/")) {
      const stripped = pattern.slice(1)
      if (stripped === ".peritia" || stripped.startsWith(".peritia/") || stripped.startsWith(".peritia")) {
        return gitignoreFailure(
          "anchored-rule-hazard",
          lineNumber,
          `anchored rule ${JSON.stringify(pattern)} touches the .peritia namespace; review manually`,
        )
      }
      preserved += 1
      continue
    }
    if (
      pattern === ".peritia" ||
      pattern === ".peritia/" ||
      pattern === ".peritia/*" ||
      pattern === ".peritia/**" ||
      pattern === ".peritia*" ||
      pattern === ".peritia/**/*"
    ) {
      return gitignoreFailure(
        "conflicting-rule",
        lineNumber,
        `rule ${JSON.stringify(pattern)} ignores the whole .peritia namespace including tracked config`,
      )
    }
    let consumed = false
    for (const approved of MANAGED_OPERATIONAL_IGNORE_RULES) {
      const approvedBase = approved.replace(/\/$/, "")
      const patternBase = pattern.replace(/\/$/, "")
      if (patternBase === approvedBase) {
        existingApproved.add(approved)
        consumed = true
        break
      }
      if (
        patternBase.startsWith(`${approvedBase}/`) ||
        approvedBase.startsWith(`${patternBase}/`)
      ) {
        return gitignoreFailure(
          "conflicting-rule",
          lineNumber,
          `rule ${JSON.stringify(pattern)} overlaps approved operational rule ${approved}`,
        )
      }
    }
    if (!consumed && patternBaseStartsWithManaged(pattern)) {
      return gitignoreFailure(
        "conflicting-rule",
        lineNumber,
        `rule ${JSON.stringify(pattern)} partially overlaps a managed operational path`,
      )
    }
    preserved += 1
  }
  const applied: string[] = []
  const skipped: string[] = []
  for (const rule of rules) {
    if (existingApproved.has(rule)) skipped.push(rule)
    else applied.push(rule)
  }
  if (applied.length === 0) {
    return {
      ok: true,
      changed: false,
      text: existingText,
      applied,
      skipped,
      preserved,
      ruleOrder: rules,
    }
  }
  const eol = existingText.includes("\r\n") ? "\r\n" : "\n"
  let prefix = existingText
  if (prefix.length > 0 && !prefix.endsWith("\n")) prefix += eol
  const addition = applied.map((rule) => `${rule}${eol}`).join("")
  return {
    ok: true,
    changed: true,
    text: `${prefix}${addition}`,
    applied,
    skipped,
    preserved,
    ruleOrder: rules,
  }
}

function patternBaseStartsWithManaged(pattern: string): boolean {
  const base = pattern.replace(/\/$/, "")
  return MANAGED_OPERATIONAL_IGNORE_ROOTS_BASES.some(
    (managed) => base.startsWith(managed) || managed.startsWith(base),
  )
}

const MANAGED_OPERATIONAL_IGNORE_ROOTS_BASES = Object.freeze(
  MANAGED_OPERATIONAL_IGNORE_RULES.map((rule) => rule.replace(/\/$/, "")),
)
