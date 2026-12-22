// release-archive.mjs — deterministic, model-free portable release archive
// builder/verifier using Node built-ins only.
//
// The module is intentionally dependency-free and effect-bounded: it reads
// allowlisted repository files, encodes normalized ustar tar + gzip bytes with
// stable paths/modes/uid/gid/mtime, writes an in-archive manifest plus external
// SHA-256 checksum, and verifies archives fail-closed (checksum/manifest/
// tamper/missing/extra/unsupported-format/unsafe-path/forbidden-content/tag/
// package/CHANGELOG checks) without executing archive code. It never shells out
// to system tar, a model or the network, and it never extracts unsafe entries.
//
// Honest limits: this is integrity/allowlist verification and high-confidence
// credential heuristics, not signing, PKI, attestation or a substitute for
// human review.

import { createHash } from "node:crypto"
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { dirname, join, resolve, sep } from "node:path"
import { deflateRawSync, gunzipSync } from "node:zlib"

export const ARCHIVE_FORMAT_VERSION = 1
export const ARCHIVE_FORMAT = "peritia-release-archive"
export const MANIFEST_PATH = "release-manifest.json"

export const GZIP_SETTINGS = Object.freeze({
  format: "gzip",
  level: 9,
  mtime: 0,
  xfl: 2,
  os: 255,
  header: "1f8b08000000000002ff",
})

export const ARCHIVE_LIMITS = Object.freeze({
  maxEntries: 4000,
  maxFileBytes: 2_000_000,
  maxTotalBytes: 20_000_000,
})

// Bound gzip decompression so a compressed bomb cannot allocate unbounded
// memory before tar/entry limits run. The bound covers maxTotalBytes file
// content, per-entry 1 KiB tar/header overhead, and 1 MiB slack.
export const MAX_DECOMPRESSED_BYTES =
  ARCHIVE_LIMITS.maxTotalBytes + ARCHIVE_LIMITS.maxEntries * 1024 + 1024 * 1024

export const ARCHIVE_NORMALIZATION = Object.freeze({
  uid: 0,
  gid: 0,
  mtime: 0,
  uname: "",
  gname: "",
  pathOrder: "lexicographic",
  entryTypes: ["file"],
})

export const RUNTIME_SCRIPT_FILES = Object.freeze([
  "scripts/activation-apply.mjs",
  "scripts/activation-rollback.mjs",
  "scripts/audit-eval-economics.mjs",
  "scripts/capability-discovery.mjs",
  "scripts/capability-profile.mjs",
  "scripts/check-eval-run.mjs",
  "scripts/check-evidence.mjs",
  "scripts/check-review-gate.mjs",
  "scripts/decision-frontier.mjs",
  "scripts/domain-projection.mjs",
  "scripts/eval.mjs",
  "scripts/evidence-assurance.mjs",
  "scripts/evidence-bundle.mjs",
  "scripts/evidence-context.mjs",
  "scripts/evidence-review-ready.mjs",
  "scripts/implementation-contract.mjs",
  "scripts/implementation-receipt.mjs",
  "scripts/profile-init.mjs",
  "scripts/project-doctor.mjs",
  "scripts/review-packet.mjs",
  "scripts/spec-check.mjs",
  "scripts/spec-contract.mjs",
  "scripts/validate-skills.mjs",
])

// Explicit runtime-library allowlist: the transitive relative-import closure
// of RUNTIME_SCRIPT_FILES (public CLI commands). Maintainer/experiment helpers
// (for example workflow-security, review-enforcement-e3, compress, related,
// backlog-comment, check-catalog and the release-archive tooling itself) are
// intentionally excluded even though they live under scripts/lib/.
export const RUNTIME_LIBRARY_FILES = Object.freeze([
  "scripts/lib/activation-io.mjs",
  "scripts/lib/authority-json.mjs",
  "scripts/lib/backlog-tasks.mjs",
  "scripts/lib/decision-frontier.mjs",
  "scripts/lib/decision-integrity.mjs",
  "scripts/lib/domain-projection.mjs",
  "scripts/lib/eval-economics.mjs",
  "scripts/lib/evals/agent.mjs",
  "scripts/lib/evals/assertions.mjs",
  "scripts/lib/evals/cache.mjs",
  "scripts/lib/evals/commands.mjs",
  "scripts/lib/evals/events.mjs",
  "scripts/lib/evals/evidence.mjs",
  "scripts/lib/evals/execute.mjs",
  "scripts/lib/evals/fixture.mjs",
  "scripts/lib/evals/glob.mjs",
  "scripts/lib/evals/isolation.mjs",
  "scripts/lib/evals/judge.mjs",
  "scripts/lib/evals/kinds.mjs",
  "scripts/lib/evals/leak.mjs",
  "scripts/lib/evals/parse.mjs",
  "scripts/lib/evals/rejudge.mjs",
  "scripts/lib/evals/report.mjs",
  "scripts/lib/evals/result.mjs",
  "scripts/lib/evals/runcheck.mjs",
  "scripts/lib/evals/runs.mjs",
  "scripts/lib/evals/schedule.mjs",
  "scripts/lib/evals/speccheck.mjs",
  "scripts/lib/evals/transcript.mjs",
  "scripts/lib/evals/verdict.mjs",
  "scripts/lib/evidence-adapter.mjs",
  "scripts/lib/evidence-assurance.mjs",
  "scripts/lib/evidence-bundle.mjs",
  "scripts/lib/evidence-contract.mjs",
  "scripts/lib/evidence-context.mjs",
  "scripts/lib/evidence-review-ready.mjs",
  "scripts/lib/evidence-store-io.mjs",
  "scripts/lib/implementation-contract.mjs",
  "scripts/lib/implementation-receipt.mjs",
  "scripts/lib/review-collector.mjs",
  "scripts/lib/review-gate.mjs",
  "scripts/lib/spec-contract.mjs",
  "scripts/lib/tdd-signature.mjs",
])

export const RUNTIME_DEPENDENCY = Object.freeze({
  name: "commander",
  version: "15.1.0",
  license: "MIT",
  integrity:
    "sha512-cgnQ88TRrWcC7pVq46RzJVRMktu3W2RcbnoidnfBsl1bmDCBwJS/udcIZpKoCrbAYYaCqsz1yZCVIgbIaU3ddQ==",
  resolved: "https://registry.npmjs.org/commander/-/commander-15.1.0.tgz",
  registry: "https://registry.npmjs.org",
  repository: "git+https://github.com/tj/commander.js.git",
  engines: Object.freeze({ node: ">=22.12.0" }),
  adr: "docs/decisions/ADR-0011-commander-cli-runtime-dependency.md",
  files: Object.freeze([
    Object.freeze({
      path: "node_modules/commander/LICENSE",
      size: 1098,
      sha256: "04512a63dce4d2d506ad612dc0bd7681ccf6e3655f7b6eaef7dfac8323d1ec0b",
    }),
    Object.freeze({
      path: "node_modules/commander/index.js",
      size: 697,
      sha256: "732a09a62a766dabc012a5edc592c2f9866f1a2028763b9319e44ac0313e3225",
    }),
    Object.freeze({
      path: "node_modules/commander/lib/argument.js",
      size: 3134,
      sha256: "a86c43174d904198b92ece266e97b6b711e640f3b89ac45291b682a753e145e4",
    }),
    Object.freeze({
      path: "node_modules/commander/lib/command.js",
      size: 88266,
      sha256: "99cecd3ca1720f9a9ae06c150a3b25e210d80713ae28591916b120319c228c2b",
    }),
    Object.freeze({
      path: "node_modules/commander/lib/error.js",
      size: 1089,
      sha256: "98ac5e1b63894792fa7740e5fb2b79ef8c016d94fc41e55bb6ff85fff3346e72",
    }),
    Object.freeze({
      path: "node_modules/commander/lib/help.js",
      size: 20942,
      sha256: "e3c4c079a2596b233a38c1d57b52e08408da0adb258369487ce4d69b87fb7941",
    }),
    Object.freeze({
      path: "node_modules/commander/lib/option.js",
      size: 10251,
      sha256: "94c2b305718c5fcf222d2977505ff320f2b6d6b76e629e4ddcff8708c9c32371",
    }),
    Object.freeze({
      path: "node_modules/commander/lib/suggestSimilar.js",
      size: 2735,
      sha256: "eaa0c4bd9f4d51259c9107e65173f7de37a5413cbd5de39a5795d83d3c7deb3f",
    }),
    Object.freeze({
      path: "node_modules/commander/package.json",
      size: 1668,
      sha256: "130b7d64b2681da74e60757da092067ec3b69315acbb4549c79f9f0e1d13a40d",
    }),
  ]),
})

export const RUNTIME_DEPENDENCY_FILES = Object.freeze(
  RUNTIME_DEPENDENCY.files.map((file) => file.path),
)

const RUNTIME_DEPENDENCY_FILE_SET = new Set(RUNTIME_DEPENDENCY_FILES)

const KNOWN_NON_RUNTIME_DEPENDENCY_FILES = new Set([
  "Readme.md",
  "package-support.json",
  "typings/index.d.ts",
])

export function canonicalRuntimeDependencyMetadata() {
  return {
    name: RUNTIME_DEPENDENCY.name,
    version: RUNTIME_DEPENDENCY.version,
    license: RUNTIME_DEPENDENCY.license,
    integrity: RUNTIME_DEPENDENCY.integrity,
    resolved: RUNTIME_DEPENDENCY.resolved,
    registry: RUNTIME_DEPENDENCY.registry,
    repository: RUNTIME_DEPENDENCY.repository,
    engines: { ...RUNTIME_DEPENDENCY.engines },
    adr: RUNTIME_DEPENDENCY.adr,
    files: RUNTIME_DEPENDENCY.files.map(({ path, size, sha256 }) => ({ path, size, sha256 })),
  }
}

export const RUNTIME_ALLOWLIST = Object.freeze([
  Object.freeze({
    path: "bin/peritia.mjs",
    kind: "file",
    rationale:
      "public peritia CLI entry point (thin launcher routing the capability pilot and mixed evidence Commander family — read-only queries plus explicit export/inspect-bundle — through src/cli plus static dispatch, help/version and other commands)",
  }),
  Object.freeze({
    path: "src",
    kind: "directory",
    rationale:
      "strict TypeScript capability/profile/contract runtime (including the pure evidence bundle contract, deterministic assurance projection module, pure review-ready projection module and bounded bundle effect adapter) plus the confined capability and evidence Commander registry/handlers imported by the public CLI through Node 24 type stripping",
  }),
  Object.freeze({
    path: "scripts",
    kind: "directory",
    rationale:
      "thin wrapped runtime CLI scripts listed in RUNTIME_SCRIPT_FILES plus the explicit transitive import closure RUNTIME_LIBRARY_FILES under scripts/lib; tests, fixtures, maintainer/experiment helpers and release tooling itself are excluded",
  }),
  Object.freeze({
    path: "skills",
    kind: "directory",
    rationale:
      "first-party authored skills, references, bundled skill-local helper scripts and templates; eval corpora, tests and fixtures are excluded",
  }),
  Object.freeze({
    path: "contracts",
    kind: "directory",
    rationale:
      "public evidence/review contract READMEs and JSON schemas (including the versioned 1.0.0 portable bundle manifest schema); fixture and E3 experimental corpora are excluded",
  }),
  Object.freeze({
    path: "skills.index.json",
    kind: "file",
    rationale: "first-party skill scope index read by init/doctor/capability/activation commands",
  }),
  Object.freeze({
    path: "companion-skills.json",
    kind: "file",
    rationale: "public companion-skills metadata reference",
  }),
  Object.freeze({
    path: "package.json",
    kind: "file",
    rationale:
      "package identity, version, one exact pinned runtime dependency and bin metadata read by peritia --version and CLI scripts",
  }),
  Object.freeze({
    path: "LICENSE",
    kind: "file",
    rationale: "license text redistributed with the runtime",
  }),
  Object.freeze({
    path: "README.md",
    kind: "file",
    rationale: "public consumer overview",
  }),
  Object.freeze({
    path: "SECURITY.md",
    kind: "file",
    rationale: "public security policy",
  }),
  Object.freeze({
    path: "CHANGELOG.md",
    kind: "file",
    rationale: "release notes source and release tag/version validation input",
  }),
  Object.freeze({
    path: "node_modules/commander",
    kind: "directory",
    rationale:
      "exact allowlisted runtime dependency closure for commander@15.1.0 (package.json, index.js, lib/*.js, LICENSE) with pinned license/provenance/integrity; every other node_modules path is excluded",
  }),
])

export const RUNTIME_EXCLUSIONS = Object.freeze([
  Object.freeze({ pattern: ".git/", rationale: "VCS history and credentials/config state" }),
  Object.freeze({ pattern: "node_modules/", rationale: "installed development dependencies and any other node_modules content are not runtime; only the exact allowlisted node_modules/commander closure ships" }),
  Object.freeze({
    pattern: "package-lock.json",
    rationale:
      "development lockfile not shipped; the single runtime dependency integrity/provenance is recorded in the archive manifest",
  }),
  Object.freeze({ pattern: "tsconfig.json", rationale: "development TypeScript tooling configuration" }),
  Object.freeze({ pattern: ".dependency-cruiser.mjs", rationale: "development boundary tooling configuration" }),
  Object.freeze({ pattern: ".github/", rationale: "CI workflows belong to the repository, not the runtime archive" }),
  Object.freeze({ pattern: ".githooks/", rationale: "local development hook, not consumer runtime" }),
  Object.freeze({ pattern: ".opencode/", rationale: "repository-local host configuration, not the consumer archive" }),
  Object.freeze({ pattern: ".peritia/", rationale: "project-local state; must never be redistributed" }),
  Object.freeze({ pattern: ".pdlc/", rationale: "local pdlc pipeline state; excluded" }),
  Object.freeze({ pattern: ".lane/", rationale: "local worktrees; excluded" }),
  Object.freeze({ pattern: "backlog/", rationale: "working queue and archived tasks; development only" }),
  Object.freeze({ pattern: "runs/", rationale: "local eval run transcripts/private store; never shipped" }),
  Object.freeze({ pattern: "evals/", rationale: "eval corpus answer keys and case fixtures; never shipped" }),
  Object.freeze({ pattern: "docs/", rationale: "repository documentation/evidence; not needed by the public CLI/skills" }),
  Object.freeze({ pattern: "**/*.test.*", rationale: "tests are development tooling" }),
  Object.freeze({ pattern: "**/fixtures/**", rationale: "fixture trees are tests/answer-key-adjacent and never shipped" }),
  Object.freeze({ pattern: "**/__pycache__/**", rationale: "Python bytecode cache is not source" }),
  Object.freeze({
    pattern: "scripts/* not in RUNTIME_SCRIPT_FILES; scripts/lib/* not in RUNTIME_LIBRARY_FILES",
    rationale:
      "maintainer/experiment/release-tooling scripts and libraries outside the public-CLI import closure stay out of the runtime artifact",
  }),
  Object.freeze({ pattern: "skills/**/evals/**", rationale: "legacy in-skill eval answer keys are excluded" }),
  Object.freeze({ pattern: "contracts/review/e3/**", rationale: "E3 experiment arms/base corpus and cases are development fixtures" }),
  Object.freeze({
    pattern: "credentials/secrets/private keys/.env*",
    rationale: "credential-like paths and contents fail closed and are never shipped",
  }),
])

export const REQUIRED_RUNTIME_FILES = Object.freeze([
  ...new Set([
    "package.json",
    "bin/peritia.mjs",
    "skills.index.json",
    "scripts/profile-init.mjs",
    "scripts/project-doctor.mjs",
    "scripts/capability-discovery.mjs",
    "scripts/capability-profile.mjs",
    "scripts/activation-apply.mjs",
    "scripts/activation-rollback.mjs",
    "scripts/eval.mjs",
    "scripts/evidence-assurance.mjs",
    "scripts/evidence-bundle.mjs",
    "scripts/evidence-context.mjs",
    "scripts/evidence-review-ready.mjs",
    "scripts/validate-skills.mjs",
    ...RUNTIME_LIBRARY_FILES,
    ...RUNTIME_DEPENDENCY_FILES,
    "src/capabilities/profiles/first-run.ts",
    "src/capabilities/profiles/resolver.ts",
    "src/capabilities/profiles/model.ts",
    "src/capabilities/profiles/activation.ts",
    "src/capabilities/evidence/assurance-projection.ts",
    "src/capabilities/evidence/bundle.ts",
    "src/capabilities/evidence/review-ready.ts",
    "src/adapters/evidence/bundle-io.ts",
    "src/cli/main.ts",
    "src/cli/registry.ts",
    "src/cli/errors.ts",
    "src/cli/commands/capabilities.ts",
    "src/cli/evidence-registry.ts",
    "src/cli/commands/evidence.ts",
    "skills/review-code/SKILL.md",
  ]),
])

const TOP_LEVEL_FILES = new Set([
  "skills.index.json",
  "companion-skills.json",
  "package.json",
  "LICENSE",
  "README.md",
  "SECURITY.md",
  "CHANGELOG.md",
])

const FORBIDDEN_ROOT_SEGMENTS = new Set([
  ".git",
  ".github",
  ".githooks",
  ".opencode",
  ".peritia",
  ".pdlc",
  ".lane",
  "backlog",
  "runs",
  "evals",
  "docs",
  "node_modules",
])

const FORBIDDEN_ANYWHERE_SEGMENTS = new Set([".git", "node_modules", "__pycache__"])

const FORBIDDEN_PATH_REGEXES = [
  /(?:^|\/)fixtures(?:\/|$)/,
  /(?:^|\/)\.env(?:\.|$)/,
  /(?:^|\/)(?:credentials?|secrets?|answers?)(?:[._-]|$)/i,
  /(?:^|\/)cases\.md$/,
  /(?:^|\/)references\/evals\.md$/,
  /^skills\/.+\/evals(?:\/|$)/,
  /\.(?:pem|key)$/i,
  /\.test\.(?:mjs|js|ts)$/,
  /^contracts\/review\/e3\//,
]

const CONTENT_RULES = [
  {
    rule: "forbidden-content",
    pattern: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP |ENCRYPTED )?PRIVATE KEY-----/,
    label: "private key material",
  },
  { rule: "forbidden-content", pattern: /\bAKIA[0-9A-Z]{16}\b/, label: "AWS access key id" },
  { rule: "forbidden-content", pattern: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/, label: "GitHub token" },
  { rule: "forbidden-content", pattern: /\bsk-[A-Za-z0-9]{20,}\b/, label: "API key token" },
  { rule: "forbidden-content", pattern: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/, label: "Slack token" },
  {
    rule: "forbidden-content",
    pattern: /\b(?:api[_-]?key|secret[_-]?key|access[_-]?token|client[_-]?secret|password)\b\s*[:=]\s*["'][A-Za-z0-9+/=_-]{16,}["']/i,
    label: "credential-like assignment",
  },
]

const RUNTIME_LIBRARY_SET = new Set(RUNTIME_LIBRARY_FILES)

export class ArchiveError extends Error {
  constructor(message, { findings = [], exitCode = 1, code = null } = {}) {
    super(message)
    this.name = "ArchiveError"
    this.findings = Array.isArray(findings) ? findings : []
    this.exitCode = Number.isInteger(exitCode) ? exitCode : 1
    this.code = code
  }
}

function compareText(a, b) {
  return a < b ? -1 : a > b ? 1 : 0
}

export function sha256Hex(data) {
  return createHash("sha256").update(data).digest("hex")
}

export function isSafeArchivePath(path) {
  if (typeof path !== "string" || path.length === 0 || path.length > 300) return false
  if (path.includes("\\") || path.includes("\0")) return false
  if (path.startsWith("/") || /^[A-Za-z]:/.test(path) || path.endsWith("/")) return false
  for (const segment of path.split("/")) {
    if (!segment || segment === "." || segment === "..") return false
    if (/[\x00-\x1f\x7f]/.test(segment)) return false
  }
  return true
}

export function isForbiddenPath(path) {
  if (typeof path !== "string" || path.length === 0) return true
  const normalized = path.replace(/\\/g, "/")
  if (RUNTIME_DEPENDENCY_FILE_SET.has(normalized)) return false
  const segments = normalized.split("/")
  if (FORBIDDEN_ROOT_SEGMENTS.has(segments[0])) return true
  if (segments.some((segment) => FORBIDDEN_ANYWHERE_SEGMENTS.has(segment))) return true
  return FORBIDDEN_PATH_REGEXES.some((re) => re.test(normalized))
}

export function isAllowedRuntimeDependencyPath(path) {
  return typeof path === "string" && RUNTIME_DEPENDENCY_FILE_SET.has(path.replace(/\\/g, "/"))
}

export function isAllowedRuntimePath(path) {
  if (path === MANIFEST_PATH) return true
  if (!isSafeArchivePath(path)) return false
  if (isForbiddenPath(path)) return false
  if (TOP_LEVEL_FILES.has(path)) return true
  if (path === "bin/peritia.mjs") return true
  if (isAllowedRuntimeDependencyPath(path)) return true
  if (path.startsWith("src/")) return true
  if (/^scripts\/[^/]+\.mjs$/.test(path)) return RUNTIME_SCRIPT_FILES.includes(path)
  if (path.startsWith("scripts/lib/")) return RUNTIME_LIBRARY_SET.has(path)
  if (path.startsWith("skills/")) return true
  if (path.startsWith("contracts/")) return !path.startsWith("contracts/review/e3/")
  return false
}

export function canonicalAllowlistMetadata() {
  return {
    policy: "explicit-runtime-allowlist",
    entries: RUNTIME_ALLOWLIST.map(({ path, kind, rationale }) => ({ path, kind, rationale })),
    libraryFiles: [...RUNTIME_LIBRARY_FILES],
    dependencyFiles: [...RUNTIME_DEPENDENCY_FILES],
    exclusions: RUNTIME_EXCLUSIONS.map(({ pattern, rationale }) => ({ pattern, rationale })),
  }
}

export function scanForbiddenContent(path, data) {
  const findings = []
  const buffer = Buffer.isBuffer(data) ? data : Buffer.from(data ?? "")
  const text = buffer.toString("utf8")
  for (const check of CONTENT_RULES) {
    if (check.pattern.test(text)) {
      findings.push({
        rule: check.rule,
        level: "error",
        message: `${path}: credential-like content detected (${check.label})`,
      })
    }
  }
  return findings
}

// --- deterministic gzip + normalized ustar tar -----------------------------

let crcTable = null

function crc32(buffer) {
  if (!crcTable) {
    crcTable = new Uint32Array(256)
    for (let n = 0; n < 256; n += 1) {
      let c = n
      for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
      crcTable[n] = c >>> 0
    }
  }
  let crc = 0xffffffff
  for (const byte of buffer) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

export function createDeterministicGzip(data, { level = GZIP_SETTINGS.level } = {}) {
  const buffer = Buffer.isBuffer(data) ? data : Buffer.from(data ?? "")
  const deflated = deflateRawSync(buffer, { level })
  const header = Buffer.from([0x1f, 0x8b, 0x08, 0x00, 0, 0, 0, 0, GZIP_SETTINGS.xfl, GZIP_SETTINGS.os])
  const trailer = Buffer.alloc(8)
  trailer.writeUInt32LE(crc32(buffer) >>> 0, 0)
  trailer.writeUInt32LE(buffer.length >>> 0, 4)
  return Buffer.concat([header, deflated, trailer])
}

function canonicalGzipHeader() {
  return Buffer.from([0x1f, 0x8b, 0x08, 0x00, 0, 0, 0, 0, GZIP_SETTINGS.xfl, GZIP_SETTINGS.os])
}

export function decodeDeterministicGzip(data, { maxOutputBytes = MAX_DECOMPRESSED_BYTES } = {}) {
  const buffer = Buffer.isBuffer(data) ? data : Buffer.from(data ?? "")
  if (
    buffer.length < 10 ||
    buffer[0] !== 0x1f ||
    buffer[1] !== 0x8b ||
    buffer[2] !== 0x08 ||
    (buffer[3] & 0xe0) !== 0
  ) {
    const message = "archive is not a valid gzip stream (bad magic/method/header length)"
    throw new ArchiveError(message, {
      findings: [{ rule: "archive-parse-error", level: "error", message }],
      exitCode: 2,
    })
  }
  if (!buffer.subarray(0, 10).equals(canonicalGzipHeader())) {
    const message = `gzip header ${buffer.subarray(0, 10).toString("hex")} differs from fixed normalized header ${GZIP_SETTINGS.header}`
    throw new ArchiveError(message, {
      findings: [{ rule: "gzip-header-mismatch", level: "error", message }],
      exitCode: 1,
    })
  }
  try {
    return gunzipSync(buffer, { maxOutputLength: maxOutputBytes })
  } catch (error) {
    const tooLarge =
      error?.code === "ERR_BUFFER_TOO_LARGE" ||
      /larger than|maxOutputLength|Cannot create a Buffer larger/i.test(String(error?.message ?? ""))
    if (tooLarge) {
      const message = `gzip archive expands beyond the normalized decompression bound (${maxOutputBytes} bytes)`
      throw new ArchiveError(message, {
        findings: [{ rule: "decompressed-size-exceeded", level: "error", message }],
        exitCode: 1,
      })
    }
    const message = `cannot decode gzip archive: ${error?.message ?? error}`
    throw new ArchiveError(message, {
      findings: [{ rule: "archive-parse-error", level: "error", message }],
      exitCode: 2,
    })
  }
}

const TAR_BLOCK = 512

function writeString(buffer, offset, length, value) {
  const raw = Buffer.from(String(value ?? ""), "utf8")
  if (raw.length > length) throw new ArchiveError(`tar field too long: ${value}`, { exitCode: 2 })
  raw.copy(buffer, offset, 0, raw.length)
}

function writeOctal(buffer, offset, length, value) {
  const text = Math.max(0, Math.trunc(value)).toString(8).padStart(length - 1, "0").slice(-(length - 1))
  buffer.write(text + "\0", offset, length, "ascii")
}

function readCString(buffer, offset, length) {
  const slice = buffer.subarray(offset, offset + length)
  const zero = slice.indexOf(0)
  return slice.subarray(0, zero < 0 ? slice.length : zero).toString("utf8")
}

function readOctal(buffer, offset, length) {
  const text = buffer
    .subarray(offset, offset + length)
    .toString("ascii")
    .replace(/\0.*$/, "")
    .trim()
  if (!text) return 0
  if (!/^[0-7]+$/.test(text)) throw new Error(`invalid octal tar field: ${JSON.stringify(text)}`)
  return Number.parseInt(text, 8)
}

function splitTarPath(path) {
  if (Buffer.byteLength(path, "utf8") <= 100) return { name: path, prefix: "" }
  for (let i = path.length - 1; i > 0; i -= 1) {
    if (path[i] !== "/") continue
    const prefix = path.slice(0, i)
    const name = path.slice(i + 1)
    if (name && Buffer.byteLength(prefix, "utf8") <= 155 && Buffer.byteLength(name, "utf8") <= 100) {
      return { name, prefix }
    }
  }
  throw new ArchiveError(`archive path too long for ustar header: ${path}`, { exitCode: 2 })
}

function tarHeader({ path, size, mode, uid, gid, mtime, typeflag, linkname, uname, gname }) {
  const header = Buffer.alloc(TAR_BLOCK, 0)
  const { name, prefix } = splitTarPath(path)
  writeString(header, 0, 100, name)
  writeOctal(header, 100, 8, mode)
  writeOctal(header, 108, 8, uid)
  writeOctal(header, 116, 8, gid)
  writeOctal(header, 124, 12, size)
  writeOctal(header, 136, 12, mtime)
  header.fill(0x20, 148, 156)
  writeString(header, 156, 1, typeflag)
  writeString(header, 157, 100, linkname)
  writeString(header, 257, 8, "ustar")
  writeString(header, 263, 2, "00")
  writeString(header, 265, 32, uname)
  writeString(header, 297, 32, gname)
  writeOctal(header, 329, 8, 0)
  writeOctal(header, 337, 8, 0)
  writeString(header, 345, 155, prefix)
  let checksum = 0
  for (const byte of header) checksum += byte
  const text = checksum.toString(8).padStart(6, "0").slice(-6)
  header.write(`${text}\0 `, 148, 8, "ascii")
  return header
}

export function encodeTarArchive(inputEntries, { sort = true } = {}) {
  const entries = sort
    ? [...inputEntries].sort((a, b) => compareText(String(a.path ?? ""), String(b.path ?? "")))
    : [...inputEntries]
  const chunks = []
  for (const entry of entries) {
    const data = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data ?? "")
    const typeflag = entry.typeflag ?? "0"
    const isLink = typeflag === "1" || typeflag === "2"
    const size = isLink && entry.size === undefined ? 0 : data.length
    const header = tarHeader({
      path: String(entry.path ?? ""),
      size,
      mode: entry.mode ?? 0o644,
      uid: entry.uid ?? 0,
      gid: entry.gid ?? 0,
      mtime: entry.mtime ?? 0,
      typeflag,
      linkname: entry.linkname ?? "",
      uname: entry.uname ?? "",
      gname: entry.gname ?? "",
    })
    chunks.push(header)
    if (size > 0) {
      const payload = data.length === size ? data : data.subarray(0, size)
      chunks.push(payload)
      const remainder = size % TAR_BLOCK
      if (remainder !== 0) chunks.push(Buffer.alloc(TAR_BLOCK - remainder, 0))
    }
  }
  chunks.push(Buffer.alloc(TAR_BLOCK, 0), Buffer.alloc(TAR_BLOCK, 0))
  return Buffer.concat(chunks)
}

export function parseTarArchive(
  input,
  {
    maxEntries = ARCHIVE_LIMITS.maxEntries,
    maxTotalBytes = ARCHIVE_LIMITS.maxTotalBytes,
    maxFileBytes = ARCHIVE_LIMITS.maxFileBytes,
  } = {},
) {
  const buffer = Buffer.isBuffer(input) ? input : Buffer.from(input ?? "")
  const entries = []
  let offset = 0
  let sawEnd = false
  let totalBytes = 0
  const limitFail = (rule, message) => {
    throw new ArchiveError(message, {
      findings: [{ rule, level: "error", message }],
      exitCode: 1,
    })
  }
  const fail = (message) => {
    throw new ArchiveError(message, {
      findings: [{ rule: "archive-parse-error", level: "error", message }],
      exitCode: 2,
    })
  }
  while (offset + TAR_BLOCK <= buffer.length) {
    const header = buffer.subarray(offset, offset + TAR_BLOCK)
    let allZero = true
    for (let i = 0; i < TAR_BLOCK; i += 1) {
      if (header[i] !== 0) {
        allZero = false
        break
      }
    }
    if (allZero) {
      for (let i = offset; i < buffer.length; i += 1) {
        if (buffer[i] !== 0) fail("non-zero bytes after tar end-of-archive marker")
      }
      sawEnd = true
      break
    }
    let checksum = 0
    for (let i = 0; i < TAR_BLOCK; i += 1) {
      checksum += i >= 148 && i < 156 ? 0x20 : header[i]
    }
    let recorded
    try {
      recorded = readOctal(header, 148, 8)
    } catch (error) {
      fail(`invalid tar header checksum field: ${error.message}`)
    }
    if (recorded !== checksum) fail(`tar header checksum mismatch at offset ${offset}`)
    let size
    let mode
    let uid
    let gid
    let mtime
    try {
      size = readOctal(header, 124, 12)
      mode = readOctal(header, 100, 8)
      uid = readOctal(header, 108, 8)
      gid = readOctal(header, 116, 8)
      mtime = readOctal(header, 136, 12)
    } catch (error) {
      fail(`invalid numeric tar header field: ${error.message}`)
    }
    const name = readCString(header, 0, 100)
    const prefix = readCString(header, 345, 155)
    const path = prefix ? `${prefix}/${name}` : name
    const rawType = header[156]
    const typeflag = rawType === 0 ? "0" : String.fromCharCode(rawType)
    const type = typeflag === "0" ? "file" : typeflag === "5" ? "directory" : `type-${typeflag}`
    const linkname = readCString(header, 157, 100)
    const uname = readCString(header, 265, 32)
    const gname = readCString(header, 297, 32)
    if (entries.length + 1 > maxEntries) {
      limitFail("entry-count-exceeded", `tar archive has more than maxEntries (${maxEntries}) entries`)
    }
    if (size > maxFileBytes) {
      limitFail("size-limit-exceeded", `tar entry ${path} size ${size} exceeds maxFileBytes (${maxFileBytes})`)
    }
    if (path !== MANIFEST_PATH) totalBytes += size
    if (totalBytes > maxTotalBytes) {
      limitFail("total-size-exceeded", `tar entry bytes ${totalBytes} exceed maxTotalBytes (${maxTotalBytes})`)
    }
    const dataOffset = offset + TAR_BLOCK
    if (dataOffset + size > buffer.length) fail(`truncated tar entry data for ${path}`)
    const data = buffer.subarray(dataOffset, dataOffset + size)
    entries.push({ path, type, typeflag, mode, uid, gid, mtime, uname, gname, size, linkname, data })
    offset = dataOffset + Math.ceil(size / TAR_BLOCK) * TAR_BLOCK
  }
  if (!sawEnd) fail("tar archive is missing its end-of-archive marker")
  return entries
}

// --- checksum, manifest, build and verify ----------------------------------

export function formatChecksumText(digest, filename) {
  return `${String(digest).toLowerCase()}  ${filename}\n`
}

export function parseChecksumText(text) {
  const lines = String(text ?? "")
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
  if (lines.length !== 1) {
    return { ok: false, error: "checksum file must contain exactly one non-empty line" }
  }
  const match = lines[0].match(/^([0-9a-fA-F]{64})[ \t]+\*?(.+?)[ \t]*$/)
  if (!match) return { ok: false, error: "checksum line must be '<64-hex-sha256>  <filename>'" }
  return { ok: true, digest: match[1].toLowerCase(), filename: match[2] }
}

export function extractReleaseNotes(changelogText, version) {
  const findings = []
  const lines = String(changelogText ?? "").split(/\r?\n/)
  const headingRe = /^## \[([^\]]+)\]\s*(.*)$/
  let start = -1
  let end = lines.length
  for (let i = 0; i < lines.length; i += 1) {
    const match = lines[i].match(headingRe)
    if (!match) continue
    if (start >= 0) {
      end = i
      break
    }
    if (match[1] === version) start = i
  }
  if (start < 0) {
    findings.push({
      rule: "changelog-missing",
      level: "error",
      message: `CHANGELOG.md has no section for version ${version}`,
    })
    return { ok: false, notes: null, findings }
  }
  const notes = `${lines.slice(start, end).join("\n").replace(/\s+$/, "")}\n`
  return { ok: true, notes, findings: [] }
}

export function validateReleaseTag({ tag, packageName, packageVersion, changelogText }) {
  const findings = []
  const text = String(tag ?? "")
  const match = text.match(/^v(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$/)
  if (!match) {
    findings.push({
      rule: "tag-format-invalid",
      level: "error",
      message: `release tag must be vX.Y.Z, found ${JSON.stringify(text)}`,
    })
  } else {
    const version = match[1]
    if (typeof packageVersion !== "string" || version !== packageVersion) {
      findings.push({
        rule: "tag-version-mismatch",
        level: "error",
        message: `release tag ${text} does not match ${packageName ?? "package"} version ${packageVersion}`,
      })
    }
    const notes = extractReleaseNotes(changelogText, version)
    for (const finding of notes.findings) findings.push(finding)
  }
  return { ok: findings.length === 0, findings, version: match ? match[1] : null }
}

function isExcludedFromRuntime(path, isDir = false) {
  if (isDir) {
    if (
      path === "contracts/review/e3" ||
      (path.startsWith("skills/") && path.endsWith("/evals")) ||
      path.endsWith("/fixtures") ||
      path.endsWith("/__pycache__")
    ) {
      return true
    }
    return isForbiddenPath(path)
  }
  return isForbiddenPath(path) || !isAllowedRuntimePath(path)
}

function normalizedMode(stat) {
  return stat.mode & 0o111 ? 0o755 : 0o644
}

function walkRuntimeRoot(root, relRoot, findings, files) {
  const abs = join(root, relRoot)
  if (!existsSync(abs)) return
  const stack = [relRoot]
  while (stack.length > 0) {
    const current = stack.pop()
    const currentAbs = join(root, current)
    const names = readdirSync(currentAbs, { withFileTypes: true })
      .map((item) => item.name)
      .sort(compareText)
      .reverse()
    for (const name of names) {
      const rel = `${current}/${name}`
      const full = join(root, rel)
      const stat = lstatSync(full)
      if (stat.isSymbolicLink()) {
        findings.push({
          rule: "unsafe-symlink-source",
          level: "error",
          message: `symlink is not allowed inside the runtime allowlist: ${rel}`,
        })
        continue
      }
      if (stat.isDirectory()) {
        if (isExcludedFromRuntime(rel, true)) continue
        stack.push(rel)
        continue
      }
      if (!stat.isFile()) {
        findings.push({
          rule: "unsafe-source-entry",
          level: "error",
          message: `non-regular file is not allowed inside the runtime allowlist: ${rel}`,
        })
        continue
      }
      if (isExcludedFromRuntime(rel, false)) continue
      if (!isAllowedRuntimePath(rel)) continue
      const data = readFileSync(full)
      files.set(rel, { path: rel, data, mode: normalizedMode(stat) })
    }
  }
}

function collectRuntimeDependencyFiles(repoRoot, findings, files) {
  const dependencyDir = `node_modules/${RUNTIME_DEPENDENCY.name}`
  const absoluteDir = join(repoRoot, dependencyDir)
  const expectedByPath = new Map(
    RUNTIME_DEPENDENCY.files.map((file) => [file.path, file]),
  )
  if (!existsSync(absoluteDir)) {
    for (const file of RUNTIME_DEPENDENCY.files) {
      findings.push({
        rule: "missing-required-runtime-file",
        level: "error",
        message: `required runtime dependency file is missing from the allowlist source: ${file.path}`,
      })
    }
    return
  }
  const dirStat = lstatSync(absoluteDir)
  if (dirStat.isSymbolicLink()) {
    findings.push({
      rule: "unsafe-symlink-source",
      level: "error",
      message: `symlink is not allowed inside the runtime allowlist: ${dependencyDir}`,
    })
    return
  }
  if (!dirStat.isDirectory()) {
    findings.push({
      rule: "unexpected-dependency-file",
      level: "error",
      message: `runtime dependency path is not a directory: ${dependencyDir}`,
    })
    return
  }
  const seen = new Set()
  const walk = (currentAbs, currentRel) => {
    const names = readdirSync(currentAbs, { withFileTypes: true })
      .map((entry) => entry.name)
      .sort(compareText)
    for (const name of names) {
      const rel = `${currentRel}/${name}`
      const full = join(currentAbs, name)
      const stat = lstatSync(full)
      if (stat.isSymbolicLink()) {
        findings.push({
          rule: "unsafe-symlink-source",
          level: "error",
          message: `symlink is not allowed inside the runtime dependency allowlist: ${rel}`,
        })
        continue
      }
      if (stat.isDirectory()) {
        walk(full, rel)
        continue
      }
      if (!stat.isFile()) {
        findings.push({
          rule: "unexpected-dependency-file",
          level: "error",
          message: `non-regular file is not allowed inside the runtime dependency allowlist: ${rel}`,
        })
        continue
      }
      const expected = expectedByPath.get(rel)
      if (!expected) {
        const packageRelative = rel.slice(`${dependencyDir}/`.length)
        if (KNOWN_NON_RUNTIME_DEPENDENCY_FILES.has(packageRelative)) continue
        findings.push({
          rule: "unexpected-dependency-file",
          level: "error",
          message: `file is outside the allowlisted commander runtime closure: ${rel}`,
        })
        continue
      }
      seen.add(rel)
      const data = readFileSync(full)
      if (data.length !== expected.size || sha256Hex(data) !== expected.sha256) {
        findings.push({
          rule: "dependency-file-integrity-mismatch",
          level: "error",
          message: `${rel} does not match the pinned ${RUNTIME_DEPENDENCY.name}@${RUNTIME_DEPENDENCY.version} closure digest/size`,
        })
      }
      files.set(rel, { path: rel, data, mode: normalizedMode(stat) })
    }
  }
  walk(absoluteDir, dependencyDir)
  for (const expected of RUNTIME_DEPENDENCY.files) {
    if (!seen.has(expected.path)) {
      findings.push({
        rule: "missing-required-runtime-file",
        level: "error",
        message: `required runtime dependency file is missing from the allowlist source: ${expected.path}`,
      })
    }
  }
  const packageData = files.get(`${dependencyDir}/package.json`)?.data
  if (packageData) {
    try {
      const pkg = JSON.parse(packageData.toString("utf8"))
      const metadataValid =
        pkg &&
        typeof pkg === "object" &&
        pkg.name === RUNTIME_DEPENDENCY.name &&
        pkg.version === RUNTIME_DEPENDENCY.version &&
        pkg.license === RUNTIME_DEPENDENCY.license &&
        pkg.dependencies === undefined &&
        pkg.peerDependencies === undefined &&
        pkg.optionalDependencies === undefined &&
        pkg.engines?.node === RUNTIME_DEPENDENCY.engines.node
      if (!metadataValid) {
        findings.push({
          rule: "dependency-metadata-mismatch",
          level: "error",
          message: `archived dependency metadata must be ${RUNTIME_DEPENDENCY.name}@${RUNTIME_DEPENDENCY.version} ${RUNTIME_DEPENDENCY.license} Node ${RUNTIME_DEPENDENCY.engines.node} with zero runtime dependencies`,
        })
      }
    } catch (error) {
      findings.push({
        rule: "dependency-metadata-mismatch",
        level: "error",
        message: `cannot parse commander package.json: ${error?.message ?? error}`,
      })
    }
  }
}

export function collectRuntimeFiles(root) {
  const repoRoot = resolve(root)
  if (!existsSync(repoRoot)) {
    throw new ArchiveError(`repository root does not exist: ${repoRoot}`, { exitCode: 2 })
  }
  const findings = []
  const files = new Map()

  for (const top of ["skills.index.json", "companion-skills.json", "package.json", "LICENSE", "README.md", "SECURITY.md", "CHANGELOG.md"]) {
    const full = join(repoRoot, top)
    if (!existsSync(full)) continue
    const stat = lstatSync(full)
    if (stat.isSymbolicLink()) {
      findings.push({
        rule: "unsafe-symlink-source",
        level: "error",
        message: `symlink is not allowed inside the runtime allowlist: ${top}`,
      })
      continue
    }
    if (stat.isFile()) files.set(top, { path: top, data: readFileSync(full), mode: normalizedMode(stat) })
  }
  for (const dir of ["bin", "src", "scripts", "skills", "contracts"]) {
    walkRuntimeRoot(repoRoot, dir, findings, files)
  }
  collectRuntimeDependencyFiles(repoRoot, findings, files)

  // Remove any file that is not actually allowlisted (e.g. scripts/lib helper
  // excluded by exact name) before required checks.
  for (const path of [...files.keys()]) {
    if (!isAllowedRuntimePath(path) || isForbiddenPath(path)) files.delete(path)
  }

  for (const required of REQUIRED_RUNTIME_FILES) {
    if (!files.has(required)) {
      findings.push({
        rule: "missing-required-runtime-file",
        level: "error",
        message: `required runtime file is missing from the allowlist source: ${required}`,
      })
    }
  }

  let packageJson = null
  if (files.has("package.json")) {
    try {
      packageJson = JSON.parse(files.get("package.json").data.toString("utf8"))
    } catch (error) {
      throw new ArchiveError(`cannot parse package.json: ${error?.message ?? error}`, { exitCode: 2 })
    }
    if (!packageJson || typeof packageJson !== "object" || typeof packageJson.name !== "string" || typeof packageJson.version !== "string") {
      throw new ArchiveError("package.json must declare string name and version", { exitCode: 2 })
    }
    const declaredDependencies = packageJson.dependencies
    const declaredDependencyEntries =
      declaredDependencies && typeof declaredDependencies === "object" && !Array.isArray(declaredDependencies)
        ? Object.entries(declaredDependencies)
        : []
    if (
      declaredDependencyEntries.length !== 1 ||
      declaredDependencyEntries[0]?.[0] !== RUNTIME_DEPENDENCY.name ||
      declaredDependencyEntries[0]?.[1] !== RUNTIME_DEPENDENCY.version
    ) {
      findings.push({
        rule: "dependency-metadata-mismatch",
        level: "error",
        message: `package.json must declare exactly one runtime dependency ${RUNTIME_DEPENDENCY.name}@${RUNTIME_DEPENDENCY.version}`,
      })
    }
  }

  let totalBytes = 0
  for (const file of files.values()) {
    if (file.data.length > ARCHIVE_LIMITS.maxFileBytes) {
      findings.push({
        rule: "size-limit-exceeded",
        level: "error",
        message: `${file.path} exceeds maxFileBytes (${file.data.length} > ${ARCHIVE_LIMITS.maxFileBytes})`,
      })
    }
    totalBytes += file.data.length
    for (const finding of scanForbiddenContent(file.path, file.data)) findings.push(finding)
  }
  const maxSourceEntries = ARCHIVE_LIMITS.maxEntries - 1
  if (files.size > maxSourceEntries) {
    findings.push({
      rule: "entry-count-exceeded",
      level: "error",
      message: `runtime file count ${files.size} exceeds maxSourceEntries (${maxSourceEntries}); one maxEntries slot is reserved for ${MANIFEST_PATH}`,
    })
  }
  if (totalBytes > ARCHIVE_LIMITS.maxTotalBytes) {
    findings.push({
      rule: "total-size-exceeded",
      level: "error",
      message: `runtime total bytes ${totalBytes} exceeds maxTotalBytes (${ARCHIVE_LIMITS.maxTotalBytes})`,
    })
  }

  if (findings.length > 0) {
    throw new ArchiveError(
      `runtime allowlist validation failed: ${[...new Set(findings.map((finding) => finding.rule))].join(", ")}`,
      { findings, exitCode: 1 },
    )
  }

  const sorted = [...files.values()].sort((a, b) => compareText(a.path, b.path))
  return {
    root: repoRoot,
    files: sorted,
    packageJson,
    changelogText: sorted.find((file) => file.path === "CHANGELOG.md")?.data.toString("utf8") ?? null,
  }
}

export function encodeArchive({ manifest, files, archiveName = "release.tar.gz" }) {
  const manifestBytes = Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`, "utf8")
  const entries = [
    ...files.map((file) => ({
      path: file.path,
      data: Buffer.isBuffer(file.data) ? file.data : Buffer.from(file.data ?? ""),
      mode: file.mode ?? 0o644,
      typeflag: "0",
      uid: 0,
      gid: 0,
      mtime: 0,
    })),
    { path: MANIFEST_PATH, data: manifestBytes, mode: 0o644, typeflag: "0", uid: 0, gid: 0, mtime: 0 },
  ]
  const archiveBytes = createDeterministicGzip(encodeTarArchive(entries))
  const checksum = sha256Hex(archiveBytes)
  return {
    archiveBytes,
    checksum,
    checksumText: formatChecksumText(checksum, archiveName),
    filename: archiveName,
    manifest,
    files,
  }
}

export function buildReleaseArchive({ root, tag = null, sourceCommit = null, archiveName = null } = {}) {
  if (!root) throw new ArchiveError("buildReleaseArchive requires a root directory", { exitCode: 2 })
  const collected = collectRuntimeFiles(root)
  const pkg = collected.packageJson
  if (!pkg) {
    throw new ArchiveError("package.json is missing from the runtime allowlist source", {
      findings: [
        { rule: "missing-required-runtime-file", level: "error", message: "package.json is missing from the runtime allowlist source" },
      ],
      exitCode: 1,
    })
  }
  const findings = []
  const source = { tag: null, commit: null, validated: false }
  if (tag !== null && tag !== undefined) {
    const validation = validateReleaseTag({
      tag,
      packageName: pkg.name,
      packageVersion: pkg.version,
      changelogText: collected.changelogText ?? "",
    })
    for (const finding of validation.findings) findings.push(finding)
    if (validation.ok) source.tag = tag
  }
  if (sourceCommit !== null && sourceCommit !== undefined) {
    if (typeof sourceCommit !== "string" || !/^[0-9a-f]{40}$/i.test(sourceCommit)) {
      findings.push({
        rule: "source-commit-invalid",
        level: "error",
        message: `source commit must be a 40-hex commit SHA, found ${JSON.stringify(sourceCommit)}`,
      })
    } else {
      source.commit = sourceCommit.toLowerCase()
    }
  }
  if (findings.length > 0) {
    throw new ArchiveError(
      `release metadata validation failed: ${[...new Set(findings.map((finding) => finding.rule))].join(", ")}`,
      { findings, exitCode: 1 },
    )
  }
  source.validated = Boolean(source.tag || source.commit)

  const entries = collected.files
    .map((file) => ({
      path: file.path,
      type: "file",
      mode: file.mode,
      modeOctal: file.mode.toString(8).padStart(4, "0"),
      size: file.data.length,
      sha256: sha256Hex(file.data),
    }))
    .sort((a, b) => compareText(a.path, b.path))

  const manifest = {
    formatVersion: ARCHIVE_FORMAT_VERSION,
    format: ARCHIVE_FORMAT,
    package: { name: pkg.name, version: pkg.version },
    source,
    dependencies: canonicalRuntimeDependencyMetadata(),
    entries,
    allowlist: canonicalAllowlistMetadata(),
    archive: {
      manifestPath: MANIFEST_PATH,
      gzip: { ...GZIP_SETTINGS },
      normalization: { ...ARCHIVE_NORMALIZATION },
      limits: { ...ARCHIVE_LIMITS },
    },
  }
  const filename = archiveName ?? `peritia-${pkg.version}.tar.gz`
  const encoded = encodeArchive({ manifest, files: collected.files, archiveName: filename })
  const verified = verifyArchiveBytes(encoded.archiveBytes, {
    checksumText: encoded.checksumText,
    requireChecksum: true,
    expectedTag: source.tag ?? undefined,
  })
  if (!verified.ok) {
    throw new ArchiveError("built archive failed self-verification", {
      findings: verified.findings,
      exitCode: 1,
    })
  }
  const releaseNotes = source.tag
    ? extractReleaseNotes(collected.changelogText ?? "", (source.tag.match(/^v(.*)$/) ?? [])[1] ?? pkg.version).notes
    : null
  return {
    archiveBytes: encoded.archiveBytes,
    checksum: encoded.checksum,
    checksumText: encoded.checksumText,
    filename,
    manifest,
    entries,
    files: collected.files,
    releaseNotes,
  }
}

function dedupeAndSortFindings(findings) {
  const seen = new Set()
  const result = []
  for (const finding of findings) {
    const key = `${finding.rule}\u0000${finding.message}`
    if (seen.has(key)) continue
    seen.add(key)
    result.push(finding)
  }
  return result.sort(
    (a, b) =>
      compareText(a.rule, b.rule) ||
      compareText(a.message, b.message) ||
      compareText(a.subject ?? "", b.subject ?? ""),
  )
}

export { dedupeAndSortFindings }

export function verifyArchiveBytes(
  input,
  { checksumText, requireChecksum, expectedTag, expectedFilename = null } = {},
) {
  const requireChecksumFlag =
    requireChecksum === undefined ? typeof checksumText === "string" : Boolean(requireChecksum)
  const bytes = Buffer.isBuffer(input) ? input : Buffer.from(input ?? "")
  const findings = []
  const add = (rule, message, subject) => {
    const finding = { rule, level: "error", message }
    if (subject !== undefined) finding.subject = subject
    findings.push(finding)
  }
  const done = (extra = {}) => {
    const sorted = dedupeAndSortFindings(findings)
    const parseOnly =
      sorted.length > 0 && sorted.every((finding) => finding.rule === "archive-parse-error")
    return {
      ok: sorted.length === 0,
      findings: sorted,
      sha256: sha256Hex(bytes),
      manifest: extra.manifest ?? null,
      entries: extra.entries ?? [],
      exitCode: sorted.length === 0 ? 0 : parseOnly ? 2 : 1,
    }
  }

  if (requireChecksumFlag) {
    if (typeof checksumText !== "string" || checksumText.trim().length === 0) {
      add("checksum-missing", "external SHA-256 checksum is required")
    } else {
      const parsed = parseChecksumText(checksumText)
      if (!parsed.ok) {
        add("checksum-malformed", parsed.error)
      } else if (
        expectedFilename &&
        parsed.filename !== expectedFilename &&
        parsed.filename !== expectedFilename.split(/[\\/]/).pop()
      ) {
        add("checksum-filename-mismatch", `checksum names ${parsed.filename}, expected ${expectedFilename}`)
      } else {
        const actual = sha256Hex(bytes)
        if (parsed.digest !== actual) {
          add("checksum-mismatch", `checksum digest ${parsed.digest} does not match archive digest ${actual}`)
        }
      }
    }
  }

  let tarEntries
  try {
    tarEntries = parseTarArchive(decodeDeterministicGzip(bytes))
  } catch (error) {
    if (error instanceof ArchiveError && error.findings.length > 0) {
      for (const finding of error.findings) findings.push(finding)
    } else {
      add("archive-parse-error", error?.message ?? String(error))
    }
    return done()
  }

  const byPath = new Map()
  let previousActualPath = null
  for (const entry of tarEntries) {
    if (previousActualPath !== null && compareText(entry.path, previousActualPath) <= 0) {
      add(
        "archive-entry-order",
        `tar entries are not strictly sorted by path at ${JSON.stringify(entry.path)} after ${JSON.stringify(previousActualPath)}`,
        entry.path,
      )
    }
    previousActualPath = entry.path
    if (!isSafeArchivePath(entry.path)) add("unsafe-path", `unsafe archive entry path: ${JSON.stringify(entry.path)}`, entry.path)
    if (entry.type !== "file") {
      add("unsafe-entry-type", `archive entry ${entry.path} has forbidden type ${entry.typeflag ?? entry.type}`, entry.path)
    }
    if (entry.mode !== 0o644 && entry.mode !== 0o755) {
      add(
        "non-canonical-mode",
        `archive entry ${entry.path} mode ${entry.mode.toString(8)} is not canonical 0644/0755`,
        entry.path,
      )
    }
    if (
      entry.uid !== 0 ||
      entry.gid !== 0 ||
      entry.mtime !== 0 ||
      (entry.uname ?? "") !== "" ||
      (entry.gname ?? "") !== ""
    ) {
      add("archive-metadata-unnormalized", `archive entry ${entry.path} is not normalized (uid/gid/mtime/uname/gname)`, entry.path)
    }
    if (byPath.has(entry.path)) add("duplicate-entry", `duplicate archive entry path: ${entry.path}`, entry.path)
    else byPath.set(entry.path, entry)
  }

  if (byPath.size > ARCHIVE_LIMITS.maxEntries) {
    add("entry-count-exceeded", `archive has ${byPath.size} entries, exceeding maxEntries ${ARCHIVE_LIMITS.maxEntries}`)
  }

  const manifestEntry = byPath.get(MANIFEST_PATH)
  if (!manifestEntry) {
    add("manifest-missing", `archive is missing ${MANIFEST_PATH}`)
    return done({ entries: [...byPath.values()] })
  }
  if (manifestEntry.type !== "file") {
    add("manifest-invalid", `${MANIFEST_PATH} must be a regular file`)
    return done({ entries: [...byPath.values()] })
  }
  let manifest
  try {
    manifest = JSON.parse(manifestEntry.data.toString("utf8"))
  } catch (error) {
    add("manifest-invalid", `cannot parse ${MANIFEST_PATH}: ${error?.message ?? error}`)
    return done({ entries: [...byPath.values()] })
  }
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
    add("manifest-invalid", `${MANIFEST_PATH} must be a JSON object`)
    return done({ entries: [...byPath.values()] })
  }
  if (manifest.format !== ARCHIVE_FORMAT) {
    add("manifest-invalid", `manifest format must be ${ARCHIVE_FORMAT}`)
  }
  if (manifest.formatVersion !== ARCHIVE_FORMAT_VERSION) {
    add(
      "unsupported-format-version",
      `unsupported archive formatVersion ${JSON.stringify(manifest.formatVersion)}; supported version is ${ARCHIVE_FORMAT_VERSION}`,
    )
  }
  const packageMeta =
    manifest.package && typeof manifest.package === "object" && !Array.isArray(manifest.package)
      ? manifest.package
      : null
  if (!packageMeta || typeof packageMeta.name !== "string" || typeof packageMeta.version !== "string") {
    add("manifest-invalid", "manifest package must declare string name and version")
  }
  if (!manifest.source || typeof manifest.source !== "object" || Array.isArray(manifest.source)) {
    add("manifest-invalid", "manifest source metadata must be an object")
  } else {
    const { tag, commit, validated } = manifest.source
    if (!(tag === null || typeof tag === "string")) add("manifest-invalid", "manifest source.tag must be string or null")
    if (!(commit === null || (typeof commit === "string" && /^[0-9a-f]{40}$/.test(commit)))) {
      add("manifest-invalid", "manifest source.commit must be null or 40-hex")
    }
    if (typeof validated !== "boolean") add("manifest-invalid", "manifest source.validated must be boolean")
    if (tag && !validated) add("manifest-invalid", "manifest source.tag requires validated: true")
  }
  if (
    !manifest.allowlist ||
    JSON.stringify(manifest.allowlist) !== JSON.stringify(canonicalAllowlistMetadata())
  ) {
    add("manifest-allowlist-mismatch", "manifest allowlist/exclusions metadata differs from the canonical runtime allowlist")
  }
  if (
    !manifest.dependencies ||
    JSON.stringify(manifest.dependencies) !== JSON.stringify(canonicalRuntimeDependencyMetadata())
  ) {
    add(
      "manifest-dependency-metadata-mismatch",
      "manifest dependency license/provenance/integrity metadata differs from the canonical allowlisted runtime dependency",
    )
  }
  if (
    !manifest.archive ||
    manifest.archive.manifestPath !== MANIFEST_PATH ||
    JSON.stringify(manifest.archive.gzip) !== JSON.stringify(GZIP_SETTINGS) ||
    JSON.stringify(manifest.archive.normalization) !== JSON.stringify(ARCHIVE_NORMALIZATION) ||
    JSON.stringify(manifest.archive.limits) !== JSON.stringify(ARCHIVE_LIMITS)
  ) {
    add("manifest-archive-metadata-mismatch", "manifest archive/gzip/normalization/limits metadata differs from the declared format")
  }

  const manifestEntries = Array.isArray(manifest.entries) ? manifest.entries : null
  if (!manifestEntries) {
    add("manifest-invalid", "manifest entries must be an array")
    return done({ manifest, entries: [...byPath.values()] })
  }
  const manifestByPath = new Map()
  let previousPath = null
  for (const entry of manifestEntries) {
    if (
      !entry ||
      typeof entry !== "object" ||
      Array.isArray(entry) ||
      typeof entry.path !== "string" ||
      entry.type !== "file" ||
      !Number.isInteger(entry.mode) ||
      !Number.isInteger(entry.size) ||
      entry.size < 0 ||
      typeof entry.sha256 !== "string" ||
      !/^[0-9a-f]{64}$/.test(entry.sha256)
    ) {
      add("manifest-invalid", `manifest entry is malformed: ${JSON.stringify(entry)}`)
      continue
    }
    if (!isSafeArchivePath(entry.path)) add("unsafe-path", `manifest contains unsafe path: ${JSON.stringify(entry.path)}`, entry.path)
    if (entry.mode !== 0o644 && entry.mode !== 0o755) {
      add(
        "non-canonical-mode",
        `manifest entry ${entry.path} mode ${entry.mode.toString(8)} is not canonical 0644/0755`,
        entry.path,
      )
    }
    if (entry.path === MANIFEST_PATH) add("manifest-invalid", `manifest entries must not list ${MANIFEST_PATH} itself`)
    if (previousPath !== null && compareText(entry.path, previousPath) <= 0) {
      add("manifest-entry-order", `manifest entries are not strictly sorted by path at ${entry.path}`)
    }
    previousPath = entry.path
    if (manifestByPath.has(entry.path)) add("duplicate-entry", `duplicate manifest entry ${entry.path}`, entry.path)
    else manifestByPath.set(entry.path, entry)
  }

  let totalBytes = 0
  for (const entry of byPath.values()) {
    if (entry.path === MANIFEST_PATH) continue
    totalBytes += entry.size
    if (entry.size > ARCHIVE_LIMITS.maxFileBytes) {
      add("size-limit-exceeded", `${entry.path} exceeds maxFileBytes (${entry.size} > ${ARCHIVE_LIMITS.maxFileBytes})`, entry.path)
    }
    if (!isSafeArchivePath(entry.path)) continue
    if (isForbiddenPath(entry.path)) add("forbidden-path", `forbidden path in archive: ${entry.path}`, entry.path)
    if (!isAllowedRuntimePath(entry.path)) {
      add("not-allowlisted-path", `archive path is not in the allowlist: ${entry.path}`, entry.path)
    }
    if (entry.type === "file") {
      for (const finding of scanForbiddenContent(entry.path, entry.data)) findings.push(finding)
    }
  }
  if (totalBytes > ARCHIVE_LIMITS.maxTotalBytes) {
    add("total-size-exceeded", `archive total bytes ${totalBytes} exceeds maxTotalBytes ${ARCHIVE_LIMITS.maxTotalBytes}`)
  }

  // Compare manifest and actual entries: missing, extra, size/mode/digest.
  for (const expected of manifestByPath.values()) {
    const actual = byPath.get(expected.path)
    if (!actual) {
      add("missing-entry", `manifest entry is missing from the archive: ${expected.path}`, expected.path)
      continue
    }
    if (actual.size !== expected.size) {
      add("entry-size-mismatch", `${expected.path} size ${actual.size} does not match manifest size ${expected.size}`, expected.path)
    }
    if (actual.mode !== expected.mode) {
      add("entry-mode-mismatch", `${expected.path} mode ${actual.mode.toString(8)} does not match manifest mode ${expected.mode.toString(8)}`, expected.path)
    }
    const digest = sha256Hex(actual.data)
    if (digest !== expected.sha256) {
      add("entry-digest-mismatch", `${expected.path} sha256 ${digest} does not match manifest digest ${expected.sha256}`, expected.path)
    }
  }
  for (const actual of byPath.values()) {
    if (actual.path === MANIFEST_PATH) continue
    if (!manifestByPath.has(actual.path)) {
      add("extra-entry", `archive entry is not listed in the manifest: ${actual.path}`, actual.path)
    }
  }

  for (const required of REQUIRED_RUNTIME_FILES) {
    if (!manifestByPath.has(required) || !byPath.has(required)) {
      add("missing-required-runtime-file", `required runtime file is missing from the archive: ${required}`, required)
    }
  }

  for (const expectedDependencyFile of RUNTIME_DEPENDENCY.files) {
    const actual = byPath.get(expectedDependencyFile.path)
    if (!actual) continue
    if (
      actual.size !== expectedDependencyFile.size ||
      sha256Hex(actual.data) !== expectedDependencyFile.sha256
    ) {
      add(
        "dependency-file-integrity-mismatch",
        `${expectedDependencyFile.path} does not match the pinned ${RUNTIME_DEPENDENCY.name}@${RUNTIME_DEPENDENCY.version} closure digest/size`,
        expectedDependencyFile.path,
      )
    }
  }

  const packageEntry = byPath.get("package.json")
  if (packageMeta && packageEntry) {
    try {
      const archivedPackage = JSON.parse(packageEntry.data.toString("utf8"))
      if (archivedPackage.name !== packageMeta.name || archivedPackage.version !== packageMeta.version) {
        add(
          "package-metadata-mismatch",
          `manifest package ${packageMeta.name}@${packageMeta.version} does not match archived package.json ${archivedPackage.name}@${archivedPackage.version}`,
        )
      }
    } catch (error) {
      add("package-metadata-mismatch", `archived package.json cannot be parsed: ${error?.message ?? error}`)
    }
  }

  const changelogText = byPath.get("CHANGELOG.md")?.data.toString("utf8") ?? ""
  if (packageMeta) {
    if (manifest.source && typeof manifest.source.tag === "string" && manifest.source.tag) {
      const validation = validateReleaseTag({
        tag: manifest.source.tag,
        packageName: packageMeta.name,
        packageVersion: packageMeta.version,
        changelogText,
      })
      for (const finding of validation.findings) findings.push(finding)
    }
    if (typeof expectedTag === "string" && expectedTag.length > 0) {
      const validation = validateReleaseTag({
        tag: expectedTag,
        packageName: packageMeta.name,
        packageVersion: packageMeta.version,
        changelogText,
      })
      for (const finding of validation.findings) findings.push(finding)
      if (manifest.source?.tag && manifest.source.tag !== expectedTag) {
        add(
          "tag-version-mismatch",
          `manifest source tag ${manifest.source.tag} does not match expected tag ${expectedTag}`,
        )
      }
    }
  }

  return done({ manifest, entries: [...byPath.values()].sort((a, b) => compareText(a.path, b.path)) })
}

export function verifyArchiveFile(
  archivePath,
  { checksumPath, requireChecksum = true, expectedTag, expectedFilename = null } = {},
) {
  let bytes
  try {
    bytes = readFileSync(archivePath)
  } catch (error) {
    return {
      ok: false,
      findings: [
        {
          rule: "archive-read-error",
          level: "error",
          message: `cannot read archive ${archivePath}: ${error?.code ?? error?.message ?? error}`,
        },
      ],
      exitCode: 2,
      sha256: null,
      manifest: null,
      entries: [],
    }
  }
  let checksumText
  if (requireChecksum) {
    const resolvedChecksum = checksumPath ?? `${archivePath}.sha256`
    try {
      checksumText = readFileSync(resolvedChecksum, "utf8")
    } catch (error) {
      const result = verifyArchiveBytes(bytes, {
        checksumText: undefined,
        requireChecksum: true,
        expectedTag,
        expectedFilename: expectedFilename ?? archivePath.split(/[\\/]/).pop(),
      })
      result.findings = dedupeAndSortFindings([
        {
          rule: "checksum-missing",
          level: "error",
          message: `cannot read checksum ${resolvedChecksum}: ${error?.code ?? error?.message ?? error}`,
        },
        ...result.findings.filter((finding) => finding.rule !== "checksum-missing"),
      ])
      result.ok = false
      result.exitCode =
        result.findings.length > 0 &&
        result.findings.every((finding) => finding.rule === "archive-parse-error")
          ? 2
          : 1
      return result
    }
  }
  const result = verifyArchiveBytes(bytes, {
    checksumText,
    requireChecksum,
    expectedTag,
    expectedFilename: expectedFilename ?? archivePath.split(/[\\/]/).pop(),
  })
  return result
}

export function safeExtractArchive({
  archivePath,
  checksumPath,
  dest,
  expectedTag,
  requireChecksum = true,
}) {
  if (!dest) throw new ArchiveError("safeExtractArchive requires a destination path", { exitCode: 2 })
  const destination = resolve(dest)
  if (existsSync(destination)) {
    throw new ArchiveError(`extraction destination already exists: ${destination}`, {
      findings: [
        {
          rule: "extraction-destination-exists",
          level: "error",
          message: `extraction destination already exists: ${destination}`,
        },
      ],
      exitCode: 1,
    })
  }
  const result = verifyArchiveFile(archivePath, { checksumPath, expectedTag, requireChecksum })
  if (!result.ok) {
    throw new ArchiveError(
      `archive verification failed: ${result.findings.map((finding) => finding.rule).join(", ")}`,
      { findings: result.findings, exitCode: result.exitCode || 1 },
    )
  }
  const parent = dirname(destination)
  mkdirSync(parent, { recursive: true })
  const temp = mkdtempSync(join(parent, ".peritia-extract-"))
  try {
    for (const entry of result.entries) {
      if (!isSafeArchivePath(entry.path)) {
        throw new ArchiveError(`unsafe extraction path: ${entry.path}`, { exitCode: 1 })
      }
      if (entry.type !== "file") {
        throw new ArchiveError(`unsafe extraction entry type: ${entry.type}`, { exitCode: 1 })
      }
      const full = resolve(temp, entry.path)
      if (full !== temp && !full.startsWith(`${temp}${sep}`)) {
        throw new ArchiveError(`extraction path escapes destination: ${entry.path}`, { exitCode: 1 })
      }
      mkdirSync(dirname(full), { recursive: true })
      writeFileSync(full, entry.data, { flag: "wx", mode: entry.mode & 0o777 || 0o644 })
    }
    renameSync(temp, destination)
  } catch (error) {
    rmSync(temp, { recursive: true, force: true })
    if (error instanceof ArchiveError) throw error
    throw new ArchiveError(`safe extraction failed: ${error?.message ?? error}`, {
      findings: [{ rule: "extraction-failed", level: "error", message: String(error?.message ?? error) }],
      exitCode: 1,
    })
  }
  return {
    ok: true,
    dest: destination,
    sha256: result.sha256,
    manifest: result.manifest,
    entries: result.entries,
  }
}

export function writeRuntimeCheckout(root, dest) {
  const collected = collectRuntimeFiles(root)
  const destination = resolve(dest)
  if (existsSync(destination)) {
    let existing = []
    try {
      existing = readdirSync(destination)
    } catch {
      existing = ["unreadable"]
    }
    if (existing.length > 0) {
      throw new ArchiveError(`runtime checkout destination is not empty: ${destination}`, { exitCode: 1 })
    }
  } else {
    mkdirSync(destination, { recursive: true })
  }
  for (const file of collected.files) {
    if (!isSafeArchivePath(file.path)) throw new ArchiveError(`unsafe checkout path: ${file.path}`, { exitCode: 1 })
    const full = resolve(destination, file.path)
    if (!full.startsWith(`${destination}${sep}`)) {
      throw new ArchiveError(`checkout path escapes destination: ${file.path}`, { exitCode: 1 })
    }
    mkdirSync(dirname(full), { recursive: true })
    writeFileSync(full, file.data, { mode: file.mode })
  }
  return {
    root: destination,
    files: collected.files.map((file) => file.path),
    packageJson: collected.packageJson,
  }
}
