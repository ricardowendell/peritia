import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { runConsumerSmoke } from "../check-consumer-smoke.mjs"
import {
  ARCHIVE_FORMAT_VERSION,
  ARCHIVE_LIMITS,
  GZIP_SETTINGS,
  MANIFEST_PATH,
  MAX_DECOMPRESSED_BYTES,
  REQUIRED_RUNTIME_FILES,
  RUNTIME_ALLOWLIST,
  RUNTIME_DEPENDENCY,
  RUNTIME_DEPENDENCY_FILES,
  RUNTIME_EXCLUSIONS,
  RUNTIME_LIBRARY_FILES,
  RUNTIME_SCRIPT_FILES,
  ArchiveError,
  buildReleaseArchive,
  canonicalRuntimeDependencyMetadata,
  collectRuntimeFiles,
  createDeterministicGzip,
  encodeArchive,
  encodeTarArchive,
  extractReleaseNotes,
  formatChecksumText,
  isAllowedRuntimePath,
  isSafeArchivePath,
  parseChecksumText,
  parseTarArchive,
  safeExtractArchive,
  sha256Hex,
  validateReleaseTag,
  verifyArchiveBytes,
  verifyArchiveFile,
  writeRuntimeCheckout,
} from "./release-archive.mjs"

const here = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(here, "..", "..")
const CLI = join(REPO, "scripts", "release-archive.mjs")

function tempRoot(prefix = "release-archive-test-") {
  return mkdtempSync(join(tmpdir(), prefix))
}

function runtimeFixture(prefix = "release-archive-fixture-") {
  const root = tempRoot(prefix)
  writeRuntimeCheckout(REPO, root)
  return root
}

function runCli(args, options = {}) {
  return spawnSync(process.execPath, [CLI, ...args], {
    cwd: options.cwd ?? REPO,
    encoding: "utf8",
    env: options.env ?? process.env,
  })
}

function snapshot(dir) {
  const out = []
  const walk = (current, rel) => {
    for (const item of readdirSync(current, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = join(current, item.name)
      const name = rel ? `${rel}/${item.name}` : item.name
      if (item.isDirectory()) {
        out.push([name, "dir"])
        walk(full, name)
      } else {
        out.push([name, "file", sha256Hex(readFileSync(full))])
      }
    }
  }
  walk(dir, "")
  return out
}

// --- deterministic archive, manifest, checksum, verification ---------------

test("build produces byte-identical deterministic archive, sorted manifest entries and external checksum", () => {
  const first = buildReleaseArchive({ root: REPO })
  const second = buildReleaseArchive({ root: REPO })
  assert.equal(Buffer.compare(first.archiveBytes, second.archiveBytes), 0)
  assert.deepEqual(first.manifest, second.manifest)
  assert.equal(first.checksumText, second.checksumText)
  assert.match(first.checksumText, /^[0-9a-f]{64}  peritia-1\.1\.0-preview\.1\.tar\.gz\n$/)
  assert.equal(first.checksum, sha256Hex(first.archiveBytes))
  assert.equal(parseChecksumText(first.checksumText).ok, true)

  const manifest = first.manifest
  assert.equal(manifest.formatVersion, ARCHIVE_FORMAT_VERSION)
  assert.equal(manifest.format, "peritia-release-archive")
  assert.deepEqual(manifest.package, { name: "agent-skills", version: "1.1.0-preview.1" })
  assert.deepEqual(manifest.source, { tag: null, commit: null, validated: false })
  assert.deepEqual(manifest.dependencies, canonicalRuntimeDependencyMetadata())
  assert.equal(manifest.dependencies.name, "commander")
  assert.equal(manifest.dependencies.version, "15.1.0")
  assert.equal(manifest.dependencies.license, "MIT")
  assert.equal(manifest.dependencies.integrity, RUNTIME_DEPENDENCY.integrity)
  assert.match(manifest.dependencies.integrity, /^sha512-[A-Za-z0-9+/=]+$/)
  assert.equal(manifest.dependencies.files.length, 9)
  assert.deepEqual(manifest.archive.gzip, GZIP_SETTINGS)
  assert.equal(manifest.archive.manifestPath, MANIFEST_PATH)
  assert.deepEqual(manifest.allowlist.entries, RUNTIME_ALLOWLIST)
  assert.deepEqual(manifest.allowlist.exclusions, RUNTIME_EXCLUSIONS)
  assert.ok(Array.isArray(manifest.entries) && manifest.entries.length > 30)
  const paths = manifest.entries.map((entry) => entry.path)
  assert.deepEqual(paths, [...paths].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)))
  assert.equal(new Set(paths).size, paths.length)
  assert.equal(paths.includes(MANIFEST_PATH), false)
  for (const required of REQUIRED_RUNTIME_FILES) assert.ok(paths.includes(required), `missing ${required}`)
  const dependencyPaths = paths.filter((path) => path.startsWith("node_modules/"))
  assert.deepEqual(dependencyPaths, [...RUNTIME_DEPENDENCY_FILES].sort())
  for (const dependencyFile of RUNTIME_DEPENDENCY.files) {
    const entry = manifest.entries.find((item) => item.path === dependencyFile.path)
    assert.ok(entry, `missing dependency entry ${dependencyFile.path}`)
    assert.equal(entry.size, dependencyFile.size)
    assert.equal(entry.sha256, dependencyFile.sha256)
  }
  for (const expected of [
    "bin/peritia.mjs",
    "package.json",
    "skills.index.json",
    "LICENSE",
    "README.md",
    "SECURITY.md",
    "CHANGELOG.md",
    "scripts/eval.mjs",
    "scripts/profile-init.mjs",
    "scripts/project-doctor.mjs",
    "scripts/capability-profile.mjs",
    "scripts/activation-apply.mjs",
    "scripts/activation-rollback.mjs",
    "scripts/lib/activation-io.mjs",
    "src/capabilities/profiles/first-run.ts",
    "skills/review-code/SKILL.md",
    "contracts/evidence/evidence.schema.json",
    "contracts/evidence/bundle.schema.json",
    "scripts/evidence-assurance.mjs",
    "scripts/lib/evidence-assurance.mjs",
    "src/capabilities/evidence/assurance-projection.ts",
    "scripts/evidence-bundle.mjs",
    "scripts/lib/evidence-bundle.mjs",
    "src/capabilities/evidence/bundle.ts",
    "src/adapters/evidence/bundle-io.ts",
    "scripts/evidence-review-ready.mjs",
    "scripts/lib/evidence-review-ready.mjs",
    "src/capabilities/evidence/review-ready.ts",
  ]) {
    assert.ok(paths.includes(expected), `expected runtime file ${expected}`)
  }
  for (const entry of manifest.entries) {
    assert.equal(isSafeArchivePath(entry.path), true, entry.path)
    assert.equal(isAllowedRuntimePath(entry.path), true, entry.path)
    assert.match(entry.sha256, /^[0-9a-f]{64}$/)
    assert.equal(entry.sha256, sha256Hex(entry.path === "release-manifest.json" ? Buffer.alloc(0) : readFileSync(join(REPO, entry.path))))
    assert.equal(entry.size, readFileSync(join(REPO, entry.path)).length)
    assert.ok(entry.mode === 0o644 || entry.mode === 0o755)
  }

  const verified = verifyArchiveBytes(first.archiveBytes, {
    checksumText: first.checksumText,
    requireChecksum: true,
  })
  assert.equal(verified.ok, true, JSON.stringify(verified.findings))
  assert.deepEqual(verified.findings, [])
  assert.equal(verified.manifest.formatVersion, ARCHIVE_FORMAT_VERSION)
})

test("runtime allowlist excludes dev tooling, tests, fixtures, state, private store and answer keys", () => {
  const result = buildReleaseArchive({ root: REPO })
  const paths = result.manifest.entries.map((entry) => entry.path)
  const excluded = [
    "package-lock.json",
    "tsconfig.json",
    "AGENTS.md",
    "docs/evals/coverage.md",
    "evals/review-code/cases.md",
    "backlog/config.yml",
    "runs/README.md",
    ".peritia/profile.json",
    ".opencode/opencode.json",
    ".gitignore",
    "scripts/check-catalog.mjs",
    "scripts/lib/check-catalog.mjs",
    "scripts/lib/check-catalog.test.mjs",
    "scripts/lib/activation.test.mjs",
    "scripts/lib/fixtures/implementation-receipts.json",
    "scripts/lib/evals/fixtures/stream.jsonl",
    "skills/bootstrap-project-harness/scripts/fixtures/plan-baseline.json",
    "skills/bootstrap-project-harness/scripts/harness-state.test.mjs",
    "skills/rust-luminary/scripts/scan.test.mjs",
    "contracts/review/fixtures/healthy-diff.json",
    "contracts/review/e3/cases.json",
    "contracts/evidence/fixtures/valid-receipt.json",
    "contracts/evidence/fixtures/bundle-schema-parity.json",
  ]
  for (const path of excluded) assert.equal(paths.includes(path), false, `excluded path leaked: ${path}`)
  const nodeModulesPaths = paths.filter((path) => path.includes("node_modules"))
  assert.deepEqual(nodeModulesPaths, [...RUNTIME_DEPENDENCY_FILES].sort())
  for (const nonRuntimeCommanderFile of [
    "node_modules/commander/Readme.md",
    "node_modules/commander/typings/index.d.ts",
    "node_modules/commander/package-support.json",
    "node_modules/typescript/package.json",
    "node_modules/dependency-cruiser/package.json",
    "node_modules/.bin/depcruise",
    "node_modules/fast-check/package.json",
    "node_modules/fast-check/lib/fast-check.js",
    "node_modules/fast-check/LICENSE",
    "node_modules/pure-rand/package.json",
    "node_modules/pure-rand/lib/esm/pure-rand.js",
  ]) {
    assert.equal(paths.includes(nonRuntimeCommanderFile), false, `non-runtime dependency file leaked: ${nonRuntimeCommanderFile}`)
  }
  assert.equal(
    paths.some((path) => /fast-check|pure-rand/.test(path)),
    false,
    "dev-only property-testing closure must never enter the release archive",
  )
  assert.equal(paths.some((path) => path.endsWith(".test.mjs")), false)
  assert.equal(paths.some((path) => path.includes("/fixtures/")), false)
  assert.equal(paths.some((path) => path.startsWith("scripts/check-catalog.mjs")), false)
  assert.equal(paths.some((path) => path.startsWith("scripts/lib/check-catalog")), false)
})

function runtimeImportClosure() {
  const seen = new Set()
  const libraries = new Set()
  const allVisited = new Set()
  const missing = []
  const roots = ["bin/peritia.mjs", ...RUNTIME_SCRIPT_FILES]
  const visit = (relativePath) => {
    const full = join(REPO, relativePath)
    if (seen.has(relativePath)) return
    seen.add(relativePath)
    allVisited.add(relativePath)
    if (relativePath.startsWith("scripts/lib/")) libraries.add(relativePath)
    if (!existsSync(full)) {
      missing.push(`${relativePath} (missing)`)
      return
    }
    const source = readFileSync(full, "utf8")
    const importRe = /(?:^|\n)\s*(?:import|export)\s+(?:[^;"']*?\s+from\s+)?["']([^"']+)["']/g
    for (const match of source.matchAll(importRe)) {
      const spec = match[1]
      if (!spec.startsWith(".")) continue
      const base = resolve(dirname(full), spec)
      const candidates = [base, `${base}.ts`, `${base}.mjs`, `${base}.json`]
      const resolved = candidates.find((candidate) => existsSync(candidate))
      if (!resolved) {
        missing.push(`${relativePath} -> ${spec}`)
        continue
      }
      const rel = resolve(resolved).slice(REPO.length + 1).replaceAll("\\", "/")
      visit(rel)
    }
  }
  for (const root of roots) visit(root)
  return { libraries: [...libraries].sort(), allVisited: [...allVisited].sort(), missing }
}

test("allowlisted commander closure rejects missing, tampered, unexpected or non-runtime dependency content and metadata drift", () => {
  const base = buildReleaseArchive({ root: REPO })
  const fixture = runtimeFixture("release-dependency-negative-")
  try {
    // Legitimate non-runtime package files are ignored, not archived.
    writeFileSync(join(fixture, "node_modules", "commander", "Readme.md"), "readme\n")
    writeFileSync(join(fixture, "node_modules", "commander", "package-support.json"), "{}\n")
    mkdirSync(join(fixture, "node_modules", "commander", "typings"), { recursive: true })
    writeFileSync(join(fixture, "node_modules", "commander", "typings", "index.d.ts"), "export {}\n")
    // Installed dev-only property/mutation tooling and dev bin shims are ignored.
    mkdirSync(join(fixture, "node_modules", "fast-check", "lib"), { recursive: true })
    writeFileSync(join(fixture, "node_modules", "fast-check", "package.json"), "{\"name\":\"fast-check\"}\n")
    writeFileSync(join(fixture, "node_modules", "fast-check", "lib", "fast-check.js"), "export {}\n")
    mkdirSync(join(fixture, "node_modules", "pure-rand"), { recursive: true })
    writeFileSync(join(fixture, "node_modules", "pure-rand", "package.json"), "{\"name\":\"pure-rand\"}\n")
    mkdirSync(join(fixture, "node_modules", ".bin"), { recursive: true })
    writeFileSync(join(fixture, "node_modules", ".bin", "tsc"), "#!/usr/bin/env node\n")
    const withMetadata = buildReleaseArchive({ root: fixture })
    assert.equal(
      withMetadata.manifest.entries.some((entry) => /fast-check|pure-rand|node_modules\/\.bin/.test(entry.path)),
      false,
    )
    assert.deepEqual(
      withMetadata.manifest.entries
        .map((entry) => entry.path)
        .filter((path) => path.startsWith("node_modules/")),
      [...RUNTIME_DEPENDENCY_FILES].sort(),
    )

    // Unexpected file inside the dependency closure fails closed.
    writeFileSync(join(fixture, "node_modules", "commander", "lib", "extra.js"), "export {}\n")
    assert.throws(
      () => buildReleaseArchive({ root: fixture }),
      (error) =>
        error instanceof ArchiveError &&
        error.findings.some((finding) => finding.rule === "unexpected-dependency-file"),
    )
    rmSync(join(fixture, "node_modules", "commander", "lib", "extra.js"))

    // Symlink inside the dependency closure fails closed.
    try {
      const outside = join(fixture, "outside-commander.js")
      writeFileSync(outside, "outside\n")
      symlinkSync(outside, join(fixture, "node_modules", "commander", "lib", "link.js"))
      assert.throws(
        () => buildReleaseArchive({ root: fixture }),
        (error) =>
          error instanceof ArchiveError &&
          error.findings.some((finding) => finding.rule === "unsafe-symlink-source"),
      )
      rmSync(join(fixture, "node_modules", "commander", "lib", "link.js"))
    } catch (error) {
      if (!(error && typeof error === "object" && error.code === "EEXIST")) throw error
    }

    // Tampered runtime file fails pinned digest/size verification.
    const indexFile = join(fixture, "node_modules", "commander", "index.js")
    const originalIndex = readFileSync(indexFile)
    writeFileSync(indexFile, Buffer.concat([originalIndex, Buffer.from("// tampered\n")]))
    assert.throws(
      () => buildReleaseArchive({ root: fixture }),
      (error) =>
        error instanceof ArchiveError &&
        error.findings.some((finding) => finding.rule === "dependency-file-integrity-mismatch"),
    )
    writeFileSync(indexFile, originalIndex)

    // Missing required runtime dependency file fails closed.
    const licenseFile = join(fixture, "node_modules", "commander", "LICENSE")
    const originalLicense = readFileSync(licenseFile)
    rmSync(licenseFile)
    assert.throws(
      () => buildReleaseArchive({ root: fixture }),
      (error) =>
        error instanceof ArchiveError &&
        error.findings.some((finding) => finding.rule === "missing-required-runtime-file"),
    )
    writeFileSync(licenseFile, originalLicense)

    // Root package.json must declare exactly the one pinned runtime dependency.
    const rootPackagePath = join(fixture, "package.json")
    const originalPackage = readFileSync(rootPackagePath, "utf8")
    const drifted = JSON.parse(originalPackage)
    drifted.dependencies = { commander: "15.1.0", extra: "1.0.0" }
    writeFileSync(rootPackagePath, `${JSON.stringify(drifted, null, 2)}\n`)
    assert.throws(
      () => buildReleaseArchive({ root: fixture }),
      (error) =>
        error instanceof ArchiveError &&
        error.findings.some((finding) => finding.rule === "dependency-metadata-mismatch"),
    )
    writeFileSync(rootPackagePath, originalPackage)

    // Archive manifest license/provenance drift fails verification.
    const metadataDrift = structuredClone(base.manifest)
    metadataDrift.dependencies.license = "GPL-3.0"
    const driftArchive = encodeArchive({ manifest: metadataDrift, files: base.files, archiveName: base.filename })
    const driftResult = verifyArchiveBytes(driftArchive.archiveBytes, { checksumText: driftArchive.checksumText })
    assert.equal(driftResult.ok, false)
    assert.ok(
      driftResult.findings.some((finding) => finding.rule === "manifest-dependency-metadata-mismatch"),
      JSON.stringify(driftResult.findings),
    )

    // Archive commander file tamper with matching manifest entry digest still
    // fails the pinned closure integrity check.
    const tamperedFile = Buffer.from("tampered commander index\n")
    const tamperedFiles = base.files.map((file) =>
      file.path === "node_modules/commander/index.js" ? { ...file, data: tamperedFile } : file,
    )
    const tamperedManifest = structuredClone(base.manifest)
    const tamperedEntry = tamperedManifest.entries.find((entry) => entry.path === "node_modules/commander/index.js")
    assert.ok(tamperedEntry)
    tamperedEntry.size = tamperedFile.length
    tamperedEntry.sha256 = sha256Hex(tamperedFile)
    const tamperedArchive = encodeArchive({
      manifest: tamperedManifest,
      files: tamperedFiles,
      archiveName: base.filename,
    })
    const tamperedResult = verifyArchiveBytes(tamperedArchive.archiveBytes, {
      checksumText: tamperedArchive.checksumText,
    })
    assert.equal(tamperedResult.ok, false)
    assert.ok(
      tamperedResult.findings.some((finding) => finding.rule === "dependency-file-integrity-mismatch"),
      JSON.stringify(tamperedResult.findings),
    )

    // Extra commander metadata file and any other node_modules path are forbidden.
    for (const extraPath of ["node_modules/commander/typings/index.d.ts", "node_modules/other/index.js"]) {
      const extraData = Buffer.from("extra dependency file\n")
      const files = [...base.files, { path: extraPath, data: extraData, mode: 0o644 }]
      const manifest = structuredClone(base.manifest)
      manifest.entries.push({
        path: extraPath,
        type: "file",
        mode: 0o644,
        modeOctal: "0644",
        size: extraData.length,
        sha256: sha256Hex(extraData),
      })
      manifest.entries.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
      const archive = encodeArchive({ manifest, files, archiveName: base.filename })
      const result = verifyArchiveBytes(archive.archiveBytes, { checksumText: archive.checksumText })
      assert.equal(result.ok, false, extraPath)
      assert.ok(
        result.findings.some(
          (finding) => finding.rule === "forbidden-path" || finding.rule === "not-allowlisted-path",
        ),
        `${extraPath}: ${JSON.stringify(result.findings)}`,
      )
    }

    // Missing required commander file when manifest and archive agree.
    const prunedManifest = structuredClone(base.manifest)
    prunedManifest.entries = prunedManifest.entries.filter(
      (entry) => entry.path !== "node_modules/commander/LICENSE",
    )
    const prunedFiles = base.files.filter((file) => file.path !== "node_modules/commander/LICENSE")
    const pruned = encodeArchive({ manifest: prunedManifest, files: prunedFiles, archiveName: base.filename })
    const prunedResult = verifyArchiveBytes(pruned.archiveBytes, { checksumText: pruned.checksumText })
    assert.equal(prunedResult.ok, false)
    assert.ok(
      prunedResult.findings.some((finding) => finding.rule === "missing-required-runtime-file"),
      JSON.stringify(prunedResult.findings),
    )
  } finally {
    rmSync(fixture, { recursive: true, force: true })
  }
})

test("runtime library allowlist is the explicit public-CLI import closure with no unreachable dev modules", () => {
  const closure = runtimeImportClosure()
  assert.deepEqual(closure.missing, [])
  assert.deepEqual([...RUNTIME_LIBRARY_FILES].sort(), closure.libraries)
  assert.ok(RUNTIME_LIBRARY_FILES.length > 20)

  const unreachable = [
    "scripts/lib/workflow-security.mjs",
    "scripts/lib/review-enforcement-e3.mjs",
    "scripts/lib/compress.mjs",
    "scripts/lib/related.mjs",
    "scripts/lib/backlog-comment.mjs",
    "scripts/lib/release-archive.mjs",
    "scripts/lib/check-catalog.mjs",
    "scripts/lib/classify.mjs",
  ]
  const result = buildReleaseArchive({ root: REPO })
  const paths = new Set(result.manifest.entries.map((entry) => entry.path))
  for (const modulePath of unreachable) {
    assert.equal(RUNTIME_LIBRARY_FILES.includes(modulePath), false, `unreachable module in lib allowlist: ${modulePath}`)
    assert.equal(paths.has(modulePath), false, `unreachable module leaked into archive: ${modulePath}`)
    assert.equal(isAllowedRuntimePath(modulePath), false, `allowlist wildcard still admits ${modulePath}`)
  }
  const archiveLibs = result.manifest.entries
    .map((entry) => entry.path)
    .filter((path) => path.startsWith("scripts/lib/"))
    .sort()
  assert.deepEqual(archiveLibs, [...RUNTIME_LIBRARY_FILES].sort())
  for (const visited of closure.allVisited) {
    assert.ok(paths.has(visited), `public CLI import closure file missing from archive: ${visited}`)
  }
})

test("archive decompression and parser limits fail closed before unbounded allocation", () => {
  const huge = Buffer.alloc(MAX_DECOMPRESSED_BYTES + 1024, 0x41)
  const bomb = createDeterministicGzip(huge)
  const bombChecksum = formatChecksumText(sha256Hex(bomb), "bomb.tar.gz")
  const bombResult = verifyArchiveBytes(bomb, { checksumText: bombChecksum })
  assert.equal(bombResult.ok, false)
  assert.ok(
    bombResult.findings.some((finding) => finding.rule === "decompressed-size-exceeded"),
    JSON.stringify(bombResult.findings),
  )
  assert.equal(bombResult.exitCode, 1)

  const tar = encodeTarArchive([
    { path: "a.txt", data: Buffer.from("aaaa\n"), mode: 0o644, typeflag: "0" },
    { path: "b.txt", data: Buffer.from("bbbb\n"), mode: 0o644, typeflag: "0" },
    { path: "c.txt", data: Buffer.from("cccc\n"), mode: 0o644, typeflag: "0" },
  ])
  assert.throws(
    () => parseTarArchive(tar, { maxEntries: 2 }),
    (error) => error instanceof ArchiveError && error.findings.some((finding) => finding.rule === "entry-count-exceeded"),
  )
  assert.throws(
    () => parseTarArchive(tar, { maxFileBytes: 2 }),
    (error) => error instanceof ArchiveError && error.findings.some((finding) => finding.rule === "size-limit-exceeded"),
  )
  assert.throws(
    () => parseTarArchive(tar, { maxTotalBytes: 5 }),
    (error) => error instanceof ArchiveError && error.findings.some((finding) => finding.rule === "total-size-exceeded"),
  )
})

test("documented decompression bound matches the exported constant and formula", () => {
  const computed =
    ARCHIVE_LIMITS.maxTotalBytes + ARCHIVE_LIMITS.maxEntries * 1024 + 1024 * 1024
  assert.equal(MAX_DECOMPRESSED_BYTES, computed)
  assert.equal(MAX_DECOMPRESSED_BYTES, 25_144_576)
  const formatted = MAX_DECOMPRESSED_BYTES.toLocaleString("en-US")
  assert.equal(formatted, "25,144,576")
  const docs = [
    join(REPO, "docs", "guides", "release-archive.md"),
    join(REPO, "docs", "evals", "release-archive.md"),
    join(REPO, "docs", "specs", "active", "SPEC-0184-portable-release-archive-and-consumer-smoke.md"),
  ]
  for (const doc of docs) {
    const text = readFileSync(doc, "utf8")
    assert.ok(text.includes(formatted), `${doc} must document maxOutputLength ${formatted}`)
    assert.doesNotMatch(text, /26,116,096|26116096/, `${doc} carries stale decompression bound`)
  }
  const guide = readFileSync(docs[0], "utf8")
  assert.match(
    guide,
    /20,000,000 \+ 4000 \* 1024 \+ 1,048,576 = 25,144,576/,
    "guide must show the arithmetic for the documented limit",
  )
})

test("total-byte limit excludes the manifest consistently across build, parse and verify", () => {
  const manifestBytes = Buffer.from("{}\n")
  const smallTar = encodeTarArchive([
    { path: "file.txt", data: Buffer.from("12345"), mode: 0o644, typeflag: "0" },
    { path: MANIFEST_PATH, data: manifestBytes, mode: 0o644, typeflag: "0" },
  ])
  const parsed = parseTarArchive(smallTar, { maxTotalBytes: 5 })
  assert.equal(parsed.length, 2)
  assert.throws(
    () => parseTarArchive(smallTar, { maxTotalBytes: 4 }),
    (error) => error instanceof ArchiveError && error.findings.some((finding) => finding.rule === "total-size-exceeded"),
  )

  const fixture = runtimeFixture("release-total-boundary-")
  try {
    const base = collectRuntimeFiles(fixture)
    const baseBytes = base.files.reduce((sum, file) => sum + file.data.length, 0)
    assert.ok(baseBytes < ARCHIVE_LIMITS.maxTotalBytes)
    let remaining = ARCHIVE_LIMITS.maxTotalBytes - baseBytes
    let part = 0
    while (remaining > 0) {
      const size = Math.min(remaining, ARCHIVE_LIMITS.maxFileBytes)
      const partFile = join(
        fixture,
        "skills",
        "review-code",
        "references",
        `exact-limit-${String(part).padStart(2, "0")}.bin`,
      )
      writeFileSync(partFile, Buffer.alloc(size, 0x61))
      remaining -= size
      part += 1
    }
    const built = buildReleaseArchive({ root: fixture })
    const verified = verifyArchiveBytes(built.archiveBytes, { checksumText: built.checksumText })
    assert.equal(
      verified.ok,
      true,
      JSON.stringify(verified.findings.filter((finding) => finding.rule === "total-size-exceeded")),
    )
    assert.equal(
      built.files.reduce((sum, file) => sum + file.data.length, 0),
      ARCHIVE_LIMITS.maxTotalBytes,
    )

    writeFileSync(join(fixture, "skills", "review-code", "references", "over-limit.txt"), "x")
    assert.throws(
      () => buildReleaseArchive({ root: fixture }),
      (error) =>
        error instanceof ArchiveError &&
        error.findings.some((finding) => finding.rule === "total-size-exceeded"),
    )
  } finally {
    rmSync(fixture, { recursive: true, force: true })
  }
})

test("tag, source commit and CHANGELOG release-notes validation rejects mismatches deterministically", () => {
  const changelog = readFileSync(join(REPO, "CHANGELOG.md"), "utf8")
  const pkg = JSON.parse(readFileSync(join(REPO, "package.json"), "utf8"))
  const ok = validateReleaseTag({
    tag: `v${pkg.version}`,
    packageName: pkg.name,
    packageVersion: pkg.version,
    changelogText: changelog,
  })
  assert.equal(ok.ok, true, JSON.stringify(ok.findings))
  assert.equal(ok.version, pkg.version)

  const notes = extractReleaseNotes(changelog, pkg.version)
  assert.equal(notes.ok, true)
  assert.match(notes.notes, /^## \[1\.1\.0-preview\.1\]/)
  assert.match(notes.notes, /Preview release candidate for `V2\.31\.0`/)
  assert.doesNotMatch(notes.notes, /## \[1\.0\.0\]/)
  assert.equal(notes.notes, extractReleaseNotes(changelog, pkg.version).notes)

  const badFormat = validateReleaseTag({
    tag: "1.1.0-preview.1",
    packageName: pkg.name,
    packageVersion: pkg.version,
    changelogText: changelog,
  })
  assert.equal(badFormat.ok, false)
  assert.ok(badFormat.findings.some((finding) => finding.rule === "tag-format-invalid"))

  const mismatch = validateReleaseTag({
    tag: "v9.9.9",
    packageName: pkg.name,
    packageVersion: pkg.version,
    changelogText: changelog,
  })
  assert.equal(mismatch.ok, false)
  assert.ok(mismatch.findings.some((finding) => finding.rule === "tag-version-mismatch"))
  assert.ok(mismatch.findings.some((finding) => finding.rule === "changelog-missing"))

  const missingNotes = extractReleaseNotes(changelog, "9.9.9")
  assert.equal(missingNotes.ok, false)
  assert.ok(missingNotes.findings.some((finding) => finding.rule === "changelog-missing"))

  const commit = "a".repeat(40)
  const tagged = buildReleaseArchive({ root: REPO, tag: `v${pkg.version}`, sourceCommit: commit })
  assert.deepEqual(tagged.manifest.source, { tag: `v${pkg.version}`, commit, validated: true })
  const verified = verifyArchiveBytes(tagged.archiveBytes, {
    checksumText: tagged.checksumText,
    expectedTag: `v${pkg.version}`,
  })
  assert.equal(verified.ok, true, JSON.stringify(verified.findings))
  const wrongTag = verifyArchiveBytes(tagged.archiveBytes, {
    checksumText: tagged.checksumText,
    expectedTag: "v9.9.9",
  })
  assert.equal(wrongTag.ok, false)
  assert.ok(wrongTag.findings.some((finding) => finding.rule === "tag-version-mismatch"))

  assert.throws(
    () => buildReleaseArchive({ root: REPO, tag: "v9.9.9" }),
    (error) => error instanceof ArchiveError && error.findings.some((finding) => finding.rule === "tag-version-mismatch"),
  )
  assert.throws(
    () => buildReleaseArchive({ root: REPO, sourceCommit: "not-a-sha" }),
    (error) => error instanceof ArchiveError && error.findings.some((finding) => finding.rule === "source-commit-invalid"),
  )
})

test("negative security fixtures reject credentials, forbidden paths, unsafe entries and tampering", () => {
  const fixture = runtimeFixture()
  try {
    // Credential-like content inside an otherwise allowlisted file fails the build.
    writeFileSync(
      join(fixture, "skills", "review-code", "references", "sensitive-example.md"),
      "example only\napi_key = \"AKIAIOSFODNN7EXAMPLE\"\n-----BEGIN OPENSSH PRIVATE KEY-----\n",
    )
    assert.throws(
      () => buildReleaseArchive({ root: fixture }),
      (error) => error instanceof ArchiveError && error.findings.some((finding) => finding.rule === "forbidden-content"),
    )
    rmSync(join(fixture, "skills", "review-code", "references", "sensitive-example.md"))

    // Excluded answer-key/private-store/test files never leak into the archive.
    mkdirSync(join(fixture, "evals", "demo"), { recursive: true })
    writeFileSync(join(fixture, "evals", "demo", "cases.md"), "# answer key\n")
    mkdirSync(join(fixture, "runs"), { recursive: true })
    writeFileSync(join(fixture, "runs", "private.json"), "{\"private\":true}\n")
    mkdirSync(join(fixture, "node_modules", "pkg"), { recursive: true })
    writeFileSync(join(fixture, "node_modules", "pkg", "index.js"), "module.exports = 1\n")
    const clean = buildReleaseArchive({ root: fixture })
    const cleanPaths = clean.manifest.entries.map((entry) => entry.path)
    assert.equal(cleanPaths.some((path) => path.startsWith("evals/") || path.startsWith("runs/")), false)
    assert.deepEqual(
      cleanPaths.filter((path) => path.startsWith("node_modules/")),
      [...RUNTIME_DEPENDENCY_FILES].sort(),
      "only the allowlisted commander closure may ship from node_modules",
    )
    assert.equal(cleanPaths.includes("node_modules/pkg/index.js"), false)

    // Missing runtime file fails closed.
    rmSync(join(fixture, "bin", "peritia.mjs"))
    assert.throws(
      () => buildReleaseArchive({ root: fixture }),
      (error) =>
        error instanceof ArchiveError &&
        error.findings.some((finding) => finding.rule === "missing-required-runtime-file"),
    )
  } finally {
    rmSync(fixture, { recursive: true, force: true })
  }

  // Archive-level tampering and unsafe entries.
  const base = buildReleaseArchive({ root: REPO })
  const files = base.files
  assert.ok(files.some((file) => file.path === "bin/peritia.mjs"))

  // Checksum tamper/malformed/missing.
  const wrongChecksum = formatChecksumText("0".repeat(64), base.filename)
  const mismatched = verifyArchiveBytes(base.archiveBytes, { checksumText: wrongChecksum })
  assert.equal(mismatched.ok, false)
  assert.ok(mismatched.findings.some((finding) => finding.rule === "checksum-mismatch"))
  const malformed = verifyArchiveBytes(base.archiveBytes, { checksumText: "not a checksum\n" })
  assert.equal(malformed.ok, false)
  assert.ok(malformed.findings.some((finding) => finding.rule === "checksum-malformed"))
  const missingChecksum = verifyArchiveBytes(base.archiveBytes, { requireChecksum: true })
  assert.equal(missingChecksum.ok, false)
  assert.ok(missingChecksum.findings.some((finding) => finding.rule === "checksum-missing"))

  // Manifest tamper: digest changed, format version unsupported, allowlist metadata changed.
  const tamperedManifest = structuredClone(base.manifest)
  tamperedManifest.entries[0].sha256 = "0".repeat(64)
  const tamperedDigest = encodeArchive({ manifest: tamperedManifest, files, archiveName: base.filename })
  const digestResult = verifyArchiveBytes(tamperedDigest.archiveBytes, { checksumText: tamperedDigest.checksumText })
  assert.equal(digestResult.ok, false)
  assert.ok(digestResult.findings.some((finding) => finding.rule === "entry-digest-mismatch"))

  const unsupported = structuredClone(base.manifest)
  unsupported.formatVersion = 999
  const unsupportedArchive = encodeArchive({ manifest: unsupported, files, archiveName: base.filename })
  const unsupportedResult = verifyArchiveBytes(unsupportedArchive.archiveBytes, {
    checksumText: unsupportedArchive.checksumText,
  })
  assert.equal(unsupportedResult.ok, false)
  assert.ok(unsupportedResult.findings.some((finding) => finding.rule === "unsupported-format-version"))

  const changedAllowlist = structuredClone(base.manifest)
  changedAllowlist.allowlist.entries[0].path = "everything"
  const allowlistArchive = encodeArchive({ manifest: changedAllowlist, files, archiveName: base.filename })
  const allowlistResult = verifyArchiveBytes(allowlistArchive.archiveBytes, {
    checksumText: allowlistArchive.checksumText,
  })
  assert.equal(allowlistResult.ok, false)
  assert.ok(allowlistResult.findings.some((finding) => finding.rule === "manifest-allowlist-mismatch"))

  // Missing and extra entries.
  const missingFiles = files.filter((file) => file.path !== "README.md")
  const missingArchive = encodeArchive({ manifest: base.manifest, files: missingFiles, archiveName: base.filename })
  const missingResult = verifyArchiveBytes(missingArchive.archiveBytes, { checksumText: missingArchive.checksumText })
  assert.equal(missingResult.ok, false)
  assert.ok(missingResult.findings.some((finding) => finding.rule === "missing-entry"))

  const extraFiles = [
    ...files,
    { path: "skills/review-code/references/extra.md", data: Buffer.from("extra\n"), mode: 0o644 },
  ]
  const extraArchive = encodeArchive({ manifest: base.manifest, files: extraFiles, archiveName: base.filename })
  const extraResult = verifyArchiveBytes(extraArchive.archiveBytes, { checksumText: extraArchive.checksumText })
  assert.equal(extraResult.ok, false)
  assert.ok(extraResult.findings.some((finding) => finding.rule === "extra-entry"))

  // Not-allowlisted path, forbidden answer key/private store path.
  for (const [path, expectedRule] of [
    ["notes.txt", "not-allowlisted-path"],
    ["evals/demo/cases.md", "forbidden-path"],
    ["runs/private.json", "forbidden-path"],
    ["skills/review-code/references/evals.md", "forbidden-path"],
  ]) {
    const withFile = [
      ...files,
      { path, data: Buffer.from("fixture\n"), mode: 0o644 },
    ]
    const manifest = structuredClone(base.manifest)
    manifest.entries.push({
      path,
      type: "file",
      mode: 0o644,
      modeOctal: "0644",
      size: Buffer.byteLength("fixture\n"),
      sha256: sha256Hex(Buffer.from("fixture\n")),
    })
    manifest.entries.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
    const archive = encodeArchive({ manifest, files: withFile, archiveName: base.filename })
    const result = verifyArchiveBytes(archive.archiveBytes, { checksumText: archive.checksumText })
    assert.equal(result.ok, false, path)
    assert.ok(
      result.findings.some((finding) => finding.rule === expectedRule || finding.rule === "not-allowlisted-path"),
      `${path}: ${JSON.stringify(result.findings)}`,
    )
  }

  // Missing required runtime file when manifest and archive agree.
  const prunedManifest = structuredClone(base.manifest)
  prunedManifest.entries = prunedManifest.entries.filter((entry) => entry.path !== "bin/peritia.mjs")
  const prunedFiles = files.filter((file) => file.path !== "bin/peritia.mjs")
  const pruned = encodeArchive({ manifest: prunedManifest, files: prunedFiles, archiveName: base.filename })
  const prunedResult = verifyArchiveBytes(pruned.archiveBytes, { checksumText: pruned.checksumText })
  assert.equal(prunedResult.ok, false)
  assert.ok(prunedResult.findings.some((finding) => finding.rule === "missing-required-runtime-file"))

  // Unsafe tar paths and entry types: traversal, absolute, symlink, hardlink, device.
  const unsafeCases = [
    [{ path: "../escape.txt" }, "unsafe-path"],
    [{ path: "/etc/passwd" }, "unsafe-path"],
    [{ path: "safe/link", typeflag: "2", linkname: "../outside" }, "unsafe-entry-type"],
    [{ path: "safe/hard", typeflag: "1", linkname: "bin/peritia.mjs" }, "unsafe-entry-type"],
    [{ path: "safe/dev", typeflag: "3" }, "unsafe-entry-type"],
  ]
  for (const [entry, rule] of unsafeCases) {
    const tar = encodeTarArchive([
      {
        path: entry.path,
        typeflag: entry.typeflag ?? "0",
        linkname: entry.linkname ?? "",
        mode: 0o644,
        uid: 0,
        gid: 0,
        mtime: 0,
        data: Buffer.from("payload\n"),
      },
    ])
    const bytes = createDeterministicGzip(tar)
    const checksumText = formatChecksumText(sha256Hex(bytes), "fixture.tar.gz")
    const result = verifyArchiveBytes(bytes, { checksumText, requireChecksum: true })
    assert.equal(result.ok, false, JSON.stringify(entry))
    assert.ok(result.findings.some((finding) => finding.rule === rule), `${JSON.stringify(entry)}: ${JSON.stringify(result.findings)}`)
  }
})

test("parsed tar entries carry normalized metadata and deterministic gzip settings are fixed", () => {
  const tar = encodeTarArchive([
    {
      path: "a.txt",
      typeflag: "0",
      mode: 0o644,
      uid: 0,
      gid: 0,
      mtime: 0,
      data: Buffer.from("alpha\n"),
    },
  ])
  const parsed = parseTarArchive(tar)
  assert.equal(parsed.length, 1)
  assert.equal(parsed[0].path, "a.txt")
  assert.equal(parsed[0].type, "file")
  assert.equal(parsed[0].mode, 0o644)
  assert.equal(parsed[0].uid, 0)
  assert.equal(parsed[0].gid, 0)
  assert.equal(parsed[0].mtime, 0)
  assert.equal(parsed[0].data.toString("utf8"), "alpha\n")
  const gz = createDeterministicGzip(tar)
  assert.deepEqual([...gz.subarray(0, 10)], [0x1f, 0x8b, 0x08, 0x00, 0, 0, 0, 0, 0x02, 0xff])
  assert.equal(Buffer.compare(gz, createDeterministicGzip(tar)), 0)
  assert.equal(GZIP_SETTINGS.header, "1f8b08000000000002ff")
})

test("verifier enforces canonical modes, sorted tar entries and the fixed gzip header", () => {
  const base = buildReleaseArchive({ root: REPO })

  // Both manifest and tar modes 0777 must fail canonical mode enforcement.
  const badManifest = structuredClone(base.manifest)
  const targetEntry = badManifest.entries.find((entry) => entry.path === "README.md")
  assert.ok(targetEntry)
  targetEntry.mode = 0o777
  targetEntry.modeOctal = "0777"
  const modeFiles = base.files.map((file) =>
    file.path === "README.md" ? { ...file, mode: 0o777 } : file,
  )
  const modeArchive = encodeArchive({
    manifest: badManifest,
    files: modeFiles,
    archiveName: base.filename,
  })
  const modeResult = verifyArchiveBytes(modeArchive.archiveBytes, {
    checksumText: modeArchive.checksumText,
  })
  assert.equal(modeResult.ok, false)
  assert.ok(
    modeResult.findings.some((finding) => finding.rule === "non-canonical-mode"),
    JSON.stringify(modeResult.findings),
  )
  const modeRoot = tempRoot("release-mode-refusal-")
  try {
    const archivePath = join(modeRoot, "mode.tar.gz")
    writeFileSync(archivePath, modeArchive.archiveBytes)
    writeFileSync(`${archivePath}.sha256`, modeArchive.checksumText)
    const dest = join(modeRoot, "extracted")
    assert.throws(
      () => safeExtractArchive({ archivePath, checksumPath: `${archivePath}.sha256`, dest }),
      (error) => error instanceof ArchiveError && error.exitCode === 1,
    )
    assert.equal(existsSync(dest), false)
  } finally {
    rmSync(modeRoot, { recursive: true, force: true })
  }

  // Unsorted tar entries fail verification even with a valid checksum/manifest.
  const manifestBytes = Buffer.from(`${JSON.stringify(base.manifest, null, 2)}\n`, "utf8")
  const rawEntries = [
    ...base.files.map((file) => ({
      path: file.path,
      data: file.data,
      mode: file.mode ?? 0o644,
      typeflag: "0",
      uid: 0,
      gid: 0,
      mtime: 0,
    })),
    {
      path: MANIFEST_PATH,
      data: manifestBytes,
      mode: 0o644,
      typeflag: "0",
      uid: 0,
      gid: 0,
      mtime: 0,
    },
  ]
  const sortedEntries = [...rawEntries].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
  const unsortedTar = encodeTarArchive([...sortedEntries].reverse(), { sort: false })
  const unsortedBytes = createDeterministicGzip(unsortedTar)
  const unsortedResult = verifyArchiveBytes(unsortedBytes, {
    checksumText: formatChecksumText(sha256Hex(unsortedBytes), base.filename),
  })
  assert.equal(unsortedResult.ok, false)
  assert.ok(
    unsortedResult.findings.some((finding) => finding.rule === "archive-entry-order"),
    JSON.stringify(unsortedResult.findings),
  )

  // Altered gzip header mtime/OS with a recomputed checksum fails format checks.
  const altered = Buffer.from(base.archiveBytes)
  altered[4] = 1
  altered[9] = 3
  const alteredResult = verifyArchiveBytes(altered, {
    checksumText: formatChecksumText(sha256Hex(altered), base.filename),
  })
  assert.equal(alteredResult.ok, false)
  assert.ok(
    alteredResult.findings.some((finding) => finding.rule === "gzip-header-mismatch"),
    JSON.stringify(alteredResult.findings),
  )
})

test("archive maxEntries reserves the in-archive manifest slot at the boundary", () => {
  const fixture = runtimeFixture("release-boundary-")
  try {
    const sourceLimit = ARCHIVE_LIMITS.maxEntries - 1
    const baseCount = collectRuntimeFiles(fixture).files.length
    const bulk = join(fixture, "skills", "bulk")
    mkdirSync(bulk, { recursive: true })
    const toAdd = sourceLimit - baseCount
    assert.ok(toAdd > 0)
    for (let i = 0; i < toAdd; i += 1) {
      writeFileSync(join(bulk, `f-${String(i).padStart(5, "0")}.txt`), "x\n")
    }
    const built = buildReleaseArchive({ root: fixture })
    assert.equal(built.manifest.entries.length, sourceLimit)
    const verified = verifyArchiveBytes(built.archiveBytes, { checksumText: built.checksumText })
    assert.equal(verified.ok, true, JSON.stringify(verified.findings.filter((finding) => finding.rule === "entry-count-exceeded")))

    writeFileSync(join(bulk, "overflow.txt"), "y\n")
    assert.throws(
      () => buildReleaseArchive({ root: fixture }),
      (error) =>
        error instanceof ArchiveError &&
        error.findings.some((finding) => finding.rule === "entry-count-exceeded"),
    )
  } finally {
    rmSync(fixture, { recursive: true, force: true })
  }
})

test("safe extraction verifies checksum/manifest first and writes no partial output on refusal", () => {
  const base = buildReleaseArchive({ root: REPO })
  const root = tempRoot("release-extract-test-")
  try {
    const archivePath = join(root, base.filename)
    const checksumPath = `${archivePath}.sha256`
    const dest = join(root, "extracted")
    writeFileSync(archivePath, base.archiveBytes)
    writeFileSync(checksumPath, base.checksumText)
    const extracted = safeExtractArchive({ archivePath, checksumPath, dest })
    assert.equal(extracted.ok, true)
    assert.deepEqual(extracted.sha256, base.checksum)
    assert.equal(existsSync(join(dest, "bin", "peritia.mjs")), true)
    assert.equal(existsSync(join(dest, MANIFEST_PATH)), true)
    assert.equal(existsSync(join(dest, "package.json")), true)
    assert.deepEqual(readdirSync(join(dest, "node_modules")), ["commander"])
    for (const dependencyFile of RUNTIME_DEPENDENCY_FILES) {
      assert.equal(existsSync(join(dest, dependencyFile)), true, `extracted dependency file ${dependencyFile}`)
    }
    assert.equal(existsSync(join(dest, "node_modules", "commander", "Readme.md")), false)
    assert.equal(existsSync(join(dest, "node_modules", "commander", "typings")), false)
    assert.equal(statSync(join(dest, "package.json")).isFile(), true)

    // Tampered archive: extraction refuses and creates no destination.
    const badArchive = join(root, "bad.tar.gz")
    const badDest = join(root, "bad-extracted")
    const tampered = Buffer.from(base.archiveBytes)
    tampered[tampered.length - 1] ^= 0xff
    writeFileSync(badArchive, tampered)
    writeFileSync(`${badArchive}.sha256`, base.checksumText)
    assert.throws(
      () => safeExtractArchive({ archivePath: badArchive, checksumPath: `${badArchive}.sha256`, dest: badDest }),
      (error) => error instanceof ArchiveError && error.exitCode !== 0,
    )
    assert.equal(existsSync(badDest), false)

    // Existing destination is refused with no writes.
    const existing = join(root, "existing")
    mkdirSync(existing)
    writeFileSync(join(existing, "keep.txt"), "keep\n")
    const validArchive = join(root, "valid.tar.gz")
    writeFileSync(validArchive, base.archiveBytes)
    writeFileSync(`${validArchive}.sha256`, base.checksumText)
    assert.throws(
      () => safeExtractArchive({ archivePath: validArchive, checksumPath: `${validArchive}.sha256`, dest: existing }),
      (error) => error instanceof ArchiveError,
    )
    assert.equal(readFileSync(join(existing, "keep.txt"), "utf8"), "keep\n")
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test("release archive CLI builds, verifies, extracts notes and fails closed with 0/1/2 exits without repo writes", () => {
  const root = tempRoot("release-cli-test-")
  try {
    const out = join(root, "peritia-v1.1.0-preview.1.tar.gz")
    const beforeRepo = snapshot(join(REPO, "scripts"))
    const build = runCli([
      "build",
      "--out",
      out,
      "--tag",
      "v1.1.0-preview.1",
      "--source-commit",
      "b".repeat(40),
      "--notes",
      join(root, "notes.md"),
      "--json",
    ])
    assert.equal(build.status, 0, build.stderr + build.stdout)
    assert.equal(existsSync(out), true)
    assert.equal(existsSync(`${out}.sha256`), true)
    const buildResult = JSON.parse(build.stdout)
    assert.equal(buildResult.ok, true)
    assert.equal(buildResult.package.version, "1.1.0-preview.1")
    assert.equal(buildResult.source.tag, "v1.1.0-preview.1")
    assert.match(readFileSync(join(root, "notes.md"), "utf8"), /^## \[1\.1\.0-preview\.1\]/)
    assert.match(readFileSync(`${out}.sha256`, "utf8"), /^[0-9a-f]{64}  peritia-v1\.1\.0-preview\.1\.tar\.gz\n$/)

    const verify = runCli(["verify", "--archive", out, "--tag", "v1.1.0-preview.1", "--json"])
    assert.equal(verify.status, 0, verify.stderr + verify.stdout)
    const verifyResult = JSON.parse(verify.stdout)
    assert.equal(verifyResult.ok, true)
    assert.equal(verifyResult.formatVersion, ARCHIVE_FORMAT_VERSION)
    const beforeVerify = snapshot(root)
    const again = runCli(["verify", "--archive", out])
    assert.equal(again.status, 0, again.stderr)
    assert.match(again.stdout, /ok release archive/)
    assert.deepEqual(snapshot(root), beforeVerify, "verify must be read-only")

    const help = runCli(["--help"])
    assert.equal(help.status, 0)
    assert.match(help.stdout, /Usage: node scripts\/release-archive\.mjs/)

    // Tampered archive -> verification failure exit 1.
    const tampered = Buffer.from(readFileSync(out))
    tampered[tampered.length - 1] ^= 0x01
    writeFileSync(out, tampered)
    const badVerify = runCli(["verify", "--archive", out])
    assert.equal(badVerify.status, 1, badVerify.stdout + badVerify.stderr)
    assert.match(badVerify.stdout + badVerify.stderr, /checksum-mismatch|error/)

    // Missing archive -> read/usage error exit 2.
    const missing = runCli(["verify", "--archive", join(root, "missing.tar.gz")])
    assert.equal(missing.status, 2)

    // Usage error exit 2.
    const usage = runCli(["verify", "--archive"])
    assert.equal(usage.status, 2)
    assert.match(usage.stderr, /release-archive:/)

    // Tag mismatch fails build (exit 1), leaves no output.
    const badOut = join(root, "bad.tar.gz")
    const badTag = runCli(["build", "--out", badOut, "--tag", "v9.9.9"])
    assert.equal(badTag.status, 1)
    assert.equal(existsSync(badOut), false)
    assert.equal(existsSync(`${badOut}.sha256`), false)

    // Notes extraction command is deterministic and read-only.
    const notesA = runCli(["notes", "--tag", "v1.1.0-preview.1"])
    const notesB = runCli(["notes", "--tag", "v1.1.0-preview.1"])
    assert.equal(notesA.status, 0)
    assert.equal(notesA.stdout, notesB.stdout)
    assert.match(notesA.stdout, /^## \[1\.1\.0-preview\.1\]/)
    const notesBad = runCli(["notes", "--tag", "v9.9.9"])
    assert.equal(notesBad.status, 1)

    // Validate-tag matches package/CHANGELOG, rejects mismatch.
    const validTag = runCli(["validate-tag", "--tag", "v1.1.0-preview.1"])
    assert.equal(validTag.status, 0, validTag.stderr)
    const invalidTag = runCli(["validate-tag", "--tag", "v9.9.9"])
    assert.equal(invalidTag.status, 1)

    // --verify alias works and extraction CLI is safe/read-only on refusals.
    const alias = runCli(["--verify", join(root, "missing.tar.gz")])
    assert.equal(alias.status, 2)
    assert.deepEqual(snapshot(join(REPO, "scripts")), beforeRepo)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test("fast-check, pure-rand, Stryker and dev tooling are excluded from archive, runtime checkout and clean-consumer smoke", () => {
  const built = buildReleaseArchive({ root: REPO })
  const archivePaths = built.manifest.entries.map((entry) => entry.path)
  assert.equal(
    archivePaths.some((path) =>
      /(?:^|\/)(?:fast-check|pure-rand|typescript|dependency-cruiser|@swc|@stryker-mutator|stryker)(?:\/|$)|^node_modules\/\.bin\//.test(path),
    ),
    false,
  )
  assert.equal(archivePaths.includes("stryker.config.json"), false)
  assert.deepEqual(
    archivePaths.filter((path) => path.startsWith("node_modules/")),
    [...RUNTIME_DEPENDENCY_FILES].sort(),
  )

  const fixture = runtimeFixture("release-devtool-exclusion-")
  const checkoutRoot = tempRoot("release-devtool-checkout-")
  try {
    mkdirSync(join(fixture, "node_modules", "fast-check", "lib"), { recursive: true })
    writeFileSync(join(fixture, "node_modules", "fast-check", "package.json"), "{\"name\":\"fast-check\"}\n")
    writeFileSync(join(fixture, "node_modules", "fast-check", "lib", "fast-check.js"), "export {}\n")
    mkdirSync(join(fixture, "node_modules", "pure-rand"), { recursive: true })
    writeFileSync(join(fixture, "node_modules", "pure-rand", "package.json"), "{\"name\":\"pure-rand\"}\n")
    mkdirSync(join(fixture, "node_modules", "@stryker-mutator", "core"), { recursive: true })
    writeFileSync(
      join(fixture, "node_modules", "@stryker-mutator", "core", "package.json"),
      "{\"name\":\"@stryker-mutator/core\"}\n",
    )
    writeFileSync(join(fixture, "node_modules", "@stryker-mutator", "core", "stryker.js"), "export {}\n")
    writeFileSync(join(fixture, "stryker.config.json"), "{}\n")
    mkdirSync(join(fixture, "node_modules", ".bin"), { recursive: true })
    writeFileSync(join(fixture, "node_modules", ".bin", "tsc"), "#!/usr/bin/env node\n")

    const collected = collectRuntimeFiles(fixture)
    const collectedPaths = collected.files.map((file) => file.path)
    assert.equal(
      collectedPaths.some((path) =>
        /fast-check|pure-rand|@stryker-mutator|stryker\.config\.json|node_modules\/\.bin|node_modules\/typescript|node_modules\/dependency-cruiser/.test(path),
      ),
      false,
    )
    assert.deepEqual(collected.packageJson.dependencies, { commander: "15.1.0" })
    assert.equal(
      collected.files.some((file) =>
        /(?:^|\n)\s*(?:import|export)\s+(?:[^;"']*?\s+from\s+)?["'](?:fast-check|pure-rand|@stryker-mutator\/[^"']+)["']/.test(
          file.data.toString("utf8"),
        ),
      ),
      false,
    )

    const rebuilt = buildReleaseArchive({ root: fixture })
    assert.deepEqual(
      rebuilt.manifest.entries.map((entry) => entry.path).filter((path) => path.startsWith("node_modules/")),
      [...RUNTIME_DEPENDENCY_FILES].sort(),
    )
    assert.equal(rebuilt.manifest.entries.some((entry) => entry.path === "stryker.config.json"), false)

    const checkout = writeRuntimeCheckout(fixture, join(checkoutRoot, "checkout"))
    assert.equal(
      checkout.files.some((path) => /fast-check|pure-rand|@stryker-mutator|stryker\.config\.json|node_modules\/\.bin|node_modules\/typescript/.test(path)),
      false,
    )
    assert.equal(existsSync(join(checkoutRoot, "checkout", "node_modules", "fast-check")), false)
    assert.equal(existsSync(join(checkoutRoot, "checkout", "node_modules", "pure-rand")), false)
    assert.equal(existsSync(join(checkoutRoot, "checkout", "node_modules", "@stryker-mutator")), false)
    assert.equal(existsSync(join(checkoutRoot, "checkout", "stryker.config.json")), false)
    assert.equal(existsSync(join(checkoutRoot, "checkout", "node_modules", "commander")), true)
  } finally {
    rmSync(fixture, { recursive: true, force: true })
    rmSync(checkoutRoot, { recursive: true, force: true })
  }

  const importClosure = runtimeImportClosure()
  assert.deepEqual(importClosure.missing, [])
  for (const path of importClosure.allVisited) {
    const source = readFileSync(join(REPO, path), "utf8")
    assert.doesNotMatch(
      source,
      /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)["'](?:fast-check|pure-rand|@stryker-mutator\/[^"']+)["']/,
      `${path} must not import dev-only testing tooling`,
    )
  }

  const smoke = runConsumerSmoke({ repoRoot: REPO })
  assert.equal(smoke.ok, true, JSON.stringify(smoke.findings ?? []))
  assert.equal(smoke.modes.archive.runtimeDependencyOnly, true)
  assert.equal(smoke.modes.archive.noDevDependencies, true)
  assert.equal(smoke.modes["fresh-checkout"].runtimeDependencyOnly, true)
  assert.equal(smoke.modes["fresh-checkout"].noDevDependencies, true)
  assert.deepEqual(smoke.modes.archive.dependencyClosure.topLevel, ["commander"])
  assert.equal(
    smoke.modes.archive.dependencyClosure.files.some((path) =>
      /fast-check|pure-rand|@stryker-mutator|stryker\.config\.json|typescript|dependency-cruiser|@swc|node_modules\/\.bin/.test(path),
    ),
    false,
  )
})

test("release archive CLI distinguishes gzip/tar parse errors (exit 2) from verification failures and extracts safely", () => {
  const root = tempRoot("release-cli-extract-test-")
  try {
    const base = buildReleaseArchive({ root: REPO })
    const valid = join(root, "valid.tar.gz")
    writeFileSync(valid, base.archiveBytes)
    writeFileSync(`${valid}.sha256`, formatChecksumText(sha256Hex(base.archiveBytes), "valid.tar.gz"))

    const dest = join(root, "extracted")
    const extracted = runCli(["extract", "--archive", valid, "--dest", dest, "--json"])
    assert.equal(extracted.status, 0, extracted.stdout + extracted.stderr)
    assert.equal(JSON.parse(extracted.stdout).ok, true)
    assert.equal(existsSync(join(dest, "bin", "peritia.mjs")), true)
    assert.equal(existsSync(join(dest, MANIFEST_PATH)), true)

    const existing = join(root, "existing")
    mkdirSync(existing)
    writeFileSync(join(existing, "keep.txt"), "keep\n")
    const refusedExisting = runCli(["extract", "--archive", valid, "--dest", existing])
    assert.equal(refusedExisting.status, 1)
    assert.match(refusedExisting.stdout + refusedExisting.stderr, /extraction-destination-exists/)
    assert.equal(readFileSync(join(existing, "keep.txt"), "utf8"), "keep\n")

    const tampered = join(root, "tampered.tar.gz")
    const tamperedBytes = Buffer.from(base.archiveBytes)
    tamperedBytes[tamperedBytes.length - 1] ^= 0xff
    writeFileSync(tampered, tamperedBytes)
    writeFileSync(
      `${tampered}.sha256`,
      formatChecksumText(sha256Hex(base.archiveBytes), "tampered.tar.gz"),
    )
    const tamperedDest = join(root, "tampered-dest")
    const refusedTampered = runCli(["extract", "--archive", tampered, "--dest", tamperedDest])
    assert.equal(refusedTampered.status, 1)
    assert.equal(existsSync(tamperedDest), false)

    const unsafeBytes = createDeterministicGzip(
      encodeTarArchive([
        {
          path: "escape-link",
          typeflag: "2",
          linkname: "../outside",
          mode: 0o644,
          uid: 0,
          gid: 0,
          mtime: 0,
          data: Buffer.alloc(0),
        },
      ]),
    )
    const unsafe = join(root, "unsafe.tar.gz")
    writeFileSync(unsafe, unsafeBytes)
    writeFileSync(`${unsafe}.sha256`, formatChecksumText(sha256Hex(unsafeBytes), "unsafe.tar.gz"))
    const unsafeDest = join(root, "unsafe-dest")
    const refusedUnsafe = runCli(["extract", "--archive", unsafe, "--dest", unsafeDest])
    assert.equal(refusedUnsafe.status, 1)
    assert.match(refusedUnsafe.stdout + refusedUnsafe.stderr, /unsafe-entry-type/)
    assert.equal(existsSync(unsafeDest), false)
    assert.equal(existsSync(join(root, "outside")), false)

    const junkBytes = Buffer.from("not a gzip archive\n")
    const junk = join(root, "junk.tar.gz")
    writeFileSync(junk, junkBytes)
    writeFileSync(`${junk}.sha256`, formatChecksumText(sha256Hex(junkBytes), "junk.tar.gz"))
    const junkVerify = runCli(["verify", "--archive", junk])
    assert.equal(junkVerify.status, 2, junkVerify.stdout + junkVerify.stderr)
    assert.match(junkVerify.stdout + junkVerify.stderr, /archive-parse-error|parse/)
    const junkDest = join(root, "junk-dest")
    const junkExtract = runCli(["extract", "--archive", junk, "--dest", junkDest])
    assert.equal(junkExtract.status, 2, junkExtract.stdout + junkExtract.stderr)
    assert.equal(existsSync(junkDest), false)

    const shortTarBytes = createDeterministicGzip(Buffer.from("short"))
    const shortTar = join(root, "malformed.tar.gz")
    writeFileSync(shortTar, shortTarBytes)
    writeFileSync(`${shortTar}.sha256`, formatChecksumText(sha256Hex(shortTarBytes), "malformed.tar.gz"))
    const shortVerify = runCli(["verify", "--archive", shortTar])
    assert.equal(shortVerify.status, 2, shortVerify.stdout + shortVerify.stderr)
    assert.match(shortVerify.stdout + shortVerify.stderr, /archive-parse-error/)
    const shortDest = join(root, "short-dest")
    const shortExtract = runCli(["extract", "--archive", shortTar, "--dest", shortDest])
    assert.equal(shortExtract.status, 2)
    assert.equal(existsSync(shortDest), false)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
