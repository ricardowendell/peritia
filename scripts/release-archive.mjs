#!/usr/bin/env node
// release-archive.mjs — thin model-free CLI for the deterministic release
// archive builder/verifier in scripts/lib/release-archive.mjs.
//
// Commands:
//   build --out <path> [--root <dir>] [--tag vX.Y.Z] [--source-commit <40-hex>]
//         [--checksum <path>] [--notes <path>] [--json]
//   verify --archive <path> [--checksum <path>] [--tag vX.Y.Z] [--json]
//   extract --archive <path> --dest <dir> [--checksum <path>] [--tag vX.Y.Z] [--json]
//   notes --tag vX.Y.Z [--root <dir>] [--out <path>] [--json]
//   validate-tag --tag vX.Y.Z [--root <dir>] [--json]
//
// Exit codes: 0 valid/built, 1 verification/security/tag-version/CHANGELOG
// mismatch, 2 usage/read/parse error. No shell, model, network, or archive-code
// execution; verify/extract refuse before writing partial trusted output.

import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs"
import { basename, dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  ARCHIVE_FORMAT_VERSION,
  MANIFEST_PATH,
  ArchiveError,
  buildReleaseArchive,
  extractReleaseNotes,
  safeExtractArchive,
  validateReleaseTag,
  verifyArchiveFile,
} from "./lib/release-archive.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const DEFAULT_ROOT = resolve(HERE, "..")

const USAGE = `Usage: node scripts/release-archive.mjs <command> [options]
       node scripts/release-archive.mjs --verify <archive> [options]
       node scripts/release-archive.mjs --out <path> [build options]

Deterministic Node-builtins-only portable release archive from the explicit
runtime allowlist (normalized ustar tar + fixed-header gzip, sorted entries,
uid/gid/mtime 0, in-archive release-manifest.json and external SHA-256
checksum). Model-free: no shell/system tar, model, network or dependencies.
Verify fails closed without executing archive code, and extract verifies before
writing to a fresh destination (no partial trusted output).

Commands:
  build --out <path>        build deterministic archive; writes <path> and
                            <path>.sha256 (or --checksum <path>) and optional
                            --notes <path> from the matching CHANGELOG section
  verify --archive <path>   verify checksum/manifest/content/tag/version/
                            CHANGELOG/allowlist/forbidden content; read-only
  extract --archive <path> --dest <dir>
                            verify then safely extract into a fresh destination
  notes --tag vX.Y.Z        print deterministic release notes for the CHANGELOG
                            section matching the tag/package version
  validate-tag --tag vX.Y.Z verify tag vX.Y.Z matches package.json version and
                            a CHANGELOG.md section

Options:
  --root <dir>              repository root (default: this checkout)
  --tag vX.Y.Z              release tag to validate/record
  --source-commit <40-hex>  source commit metadata to validate/record
  --checksum <path>         external checksum path (build default <out>.sha256)
  --notes <path>            write release notes file (build requires --tag)
  --out <path>              output path (build; also --notes output)
  --archive <path>          archive path (verify/extract; alias --verify <path>)
  --dest <dir>              extraction destination (must not exist)
  --json                    deterministic JSON output
  --help, -h                show this help and exit 0

Exit codes:
  0  valid, built or extracted
  1  verification/security/tamper/tag-version/CHANGELOG/unsupported-format mismatch
  2  usage, unreadable input, parse or output write error
`

class UsageError extends Error {}

function parseArgs(argv) {
  const allowed = new Set([
    "--root",
    "--tag",
    "--source-commit",
    "--out",
    "--checksum",
    "--notes",
    "--archive",
    "--verify",
    "--dest",
    "--json",
    "--help",
    "-h",
  ])
  const options = {
    root: null,
    tag: null,
    sourceCommit: null,
    out: null,
    checksum: null,
    notes: null,
    archive: null,
    dest: null,
    json: false,
    help: false,
  }
  const takeValue = (index, flag) => {
    const value = argv[index + 1]
    if (value === undefined || value.startsWith("--")) throw new UsageError(`${flag} requires a value`)
    return value
  }
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === "--help" || arg === "-h") options.help = true
    else if (arg === "--json") options.json = true
    else if (arg === "--root") {
      options.root = takeValue(i, arg)
      i += 1
    } else if (arg === "--tag") {
      options.tag = takeValue(i, arg)
      i += 1
    } else if (arg === "--source-commit") {
      options.sourceCommit = takeValue(i, arg)
      i += 1
    } else if (arg === "--out") {
      options.out = takeValue(i, arg)
      i += 1
    } else if (arg === "--checksum") {
      options.checksum = takeValue(i, arg)
      i += 1
    } else if (arg === "--notes") {
      options.notes = takeValue(i, arg)
      i += 1
    } else if (arg === "--archive") {
      options.archive = takeValue(i, arg)
      i += 1
    } else if (arg === "--verify") {
      options.archive = takeValue(i, arg)
      i += 1
    } else if (arg === "--dest") {
      options.dest = takeValue(i, arg)
      i += 1
    } else if (arg.startsWith("-")) {
      throw new UsageError(`unknown option ${arg}`)
    } else {
      throw new UsageError(`unexpected argument ${arg}`)
    }
  }
  return options
}

function writeFileAtomic(path, data) {
  const target = resolve(path)
  mkdirSync(dirname(target), { recursive: true })
  const temp = `${target}.tmp-${process.pid}`
  try {
    writeFileSync(temp, data)
    renameSync(temp, target)
  } catch (error) {
    rmSync(temp, { force: true })
    throw error
  }
}

function readRootTexts(root) {
  const packagePath = join(root, "package.json")
  const changelogPath = join(root, "CHANGELOG.md")
  if (!existsSync(packagePath)) throw new ArchiveError(`cannot read package.json under ${root}`, { exitCode: 2 })
  let packageJson
  try {
    packageJson = JSON.parse(readFileSync(packagePath, "utf8"))
  } catch (error) {
    throw new ArchiveError(`cannot parse package.json under ${root}: ${error?.message ?? error}`, { exitCode: 2 })
  }
  if (!packageJson || typeof packageJson !== "object" || typeof packageJson.name !== "string" || typeof packageJson.version !== "string") {
    throw new ArchiveError("package.json must declare string name and version", { exitCode: 2 })
  }
  const changelogPathReal = join(root, "CHANGELOG.md")
  const changelogText = existsSync(changelogPathReal) ? readFileSync(changelogPathReal, "utf8") : ""
  return { packageJson, changelogText }
}

function formatFindings(findings) {
  return findings.map((finding) => `error ${finding.rule} — ${finding.message}`).join("\n")
}

function main(argv) {
  let args = [...argv]
  if (args[0] === "--verify") {
    // Alias: --verify <archive> [options] behaves like verify --archive <archive>.
    const archive = args[1]
    if (!archive || archive.startsWith("--")) throw new UsageError("--verify requires a value")
    args = ["verify", "--archive", archive, ...args.slice(2)]
  }
  if (args[0] === "--out" || args[0] === "--root" || args[0] === "--tag") {
    args = ["build", ...args]
  }
  let command = "build"
  if (args.length > 0 && !args[0].startsWith("-")) {
    command = args[0]
    args = args.slice(1)
  }
  const supported = new Set(["build", "verify", "extract", "notes", "validate-tag"])
  if (!supported.has(command)) throw new UsageError(`unknown command ${command}`)
  const options = parseArgs(args)
  if (options.help) {
    process.stdout.write(USAGE)
    return 0
  }
  const root = resolve(options.root ?? DEFAULT_ROOT)

  if (command === "build") {
    if (!options.out) throw new UsageError("build requires --out <path>")
    if (options.notes && !options.tag) throw new UsageError("--notes requires --tag")
    const out = resolve(options.out)
    const checksumOut = resolve(options.checksum ?? `${out}.sha256`)
    const built = buildReleaseArchive({
      root,
      tag: options.tag,
      sourceCommit: options.sourceCommit,
      archiveName: basename(out),
    })
    writeFileAtomic(out, built.archiveBytes)
    writeFileAtomic(checksumOut, built.checksumText)
    if (options.notes) writeFileAtomic(options.notes, built.releaseNotes ?? "")
    const summary = {
      ok: true,
      formatVersion: ARCHIVE_FORMAT_VERSION,
      package: built.manifest.package,
      source: built.manifest.source,
      archive: {
        path: resolve(options.out),
        filename: built.filename,
        bytes: built.archiveBytes.length,
        sha256: built.checksum,
      },
      checksum: { path: checksumOut, sha256: built.checksum },
      manifest: {
        path: MANIFEST_PATH,
        entries: built.manifest.entries.length,
      },
      notes: options.notes ? resolve(options.notes) : null,
    }
    if (options.json) process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`)
    else {
      process.stdout.write(
        `built release archive ${built.filename}\n` +
          `package: ${built.manifest.package.name}@${built.manifest.package.version}\n` +
          `entries: ${built.manifest.entries.length}\n` +
          `sha256: ${built.checksum}\n` +
          `checksum: ${checksumOut}\n`,
      )
    }
    return 0
  }

  if (command === "verify") {
    if (!options.archive) throw new UsageError("verify requires --archive <path>")
    const result = verifyArchiveFile(resolve(options.archive), {
      checksumPath: options.checksum ? resolve(options.checksum) : undefined,
      requireChecksum: true,
      expectedTag: options.tag ?? undefined,
    })
    const exitCode = result.ok ? 0 : result.findings.some((finding) => finding.rule === "archive-read-error") ? 2 : result.exitCode === 2 ? 2 : 1
    if (options.json) {
      process.stdout.write(
        `${JSON.stringify(
          {
            ok: result.ok,
            archive: resolve(options.archive),
            formatVersion: result.manifest?.formatVersion ?? null,
            package: result.manifest?.package ?? null,
            source: result.manifest?.source ?? null,
            entryCount: result.manifest?.entries?.length ?? 0,
            sha256: result.sha256 ?? null,
            findings: result.findings,
          },
          null,
          2,
        )}\n`,
      )
    } else if (result.ok) {
      process.stdout.write(
        `ok release archive ${resolve(options.archive)}\n` +
          `formatVersion: ${result.manifest.formatVersion}\n` +
          `package: ${result.manifest.package.name}@${result.manifest.package.version}\n` +
          `entries: ${result.manifest.entries.length}\n` +
          `sha256: ${result.sha256}\n`,
      )
    } else if (result.findings.some((finding) => finding.rule === "archive-read-error")) {
      process.stderr.write(`release-archive: ${result.findings[0].message}\n`)
    } else {
      process.stdout.write(`${formatFindings(result.findings)}\n`)
    }
    return exitCode
  }

  if (command === "extract") {
    if (!options.archive) throw new UsageError("extract requires --archive <path>")
    if (!options.dest) throw new UsageError("extract requires --dest <dir>")
    try {
      const extracted = safeExtractArchive({
        archivePath: resolve(options.archive),
        checksumPath: options.checksum ? resolve(options.checksum) : undefined,
        dest: options.dest,
        expectedTag: options.tag ?? undefined,
        requireChecksum: true,
      })
      if (options.json) {
        process.stdout.write(
          `${JSON.stringify(
            {
              ok: true,
              dest: extracted.dest,
              sha256: extracted.sha256,
              package: extracted.manifest.package,
              entries: extracted.manifest.entries.length,
            },
            null,
            2,
          )}\n`,
        )
      } else {
        process.stdout.write(
          `extracted release archive to ${extracted.dest}\nsha256: ${extracted.sha256}\npackage: ${extracted.manifest.package.name}@${extracted.manifest.package.version}\n`,
        )
      }
      return 0
    } catch (error) {
      if (error instanceof ArchiveError) {
        if (options.json) {
          process.stdout.write(`${JSON.stringify({ ok: false, findings: error.findings }, null, 2)}\n`)
        } else {
          process.stdout.write(`${formatFindings(error.findings)}\n`)
        }
        return error.exitCode === 2 ? 2 : 1
      }
      throw error
    }
  }

  if (command === "notes") {
    if (!options.tag) throw new UsageError("notes requires --tag vX.Y.Z")
    const { packageJson, changelogText } = readRootTexts(root)
    const validation = validateReleaseTag({
      tag: options.tag,
      packageName: packageJson.name,
      packageVersion: packageJson.version,
      changelogText,
    })
    if (!validation.ok) {
      if (options.json) process.stdout.write(`${JSON.stringify({ ok: false, findings: validation.findings }, null, 2)}\n`)
      else process.stdout.write(`${formatFindings(validation.findings)}\n`)
      return 1
    }
    const extracted = extractReleaseNotes(changelogText, validation.version)
    if (options.out) writeFileAtomic(options.out, extracted.notes)
    if (options.json) {
      process.stdout.write(
        `${JSON.stringify({ ok: true, tag: options.tag, version: validation.version, notes: extracted.notes }, null, 2)}\n`,
      )
    } else if (!options.out) {
      process.stdout.write(extracted.notes)
    } else {
      process.stdout.write(`wrote release notes for ${options.tag} to ${resolve(options.out)}\n`)
    }
    return 0
  }

  if (command === "validate-tag") {
    if (!options.tag) throw new UsageError("validate-tag requires --tag vX.Y.Z")
    const { packageJson, changelogText } = readRootTexts(root)
    const validation = validateReleaseTag({
      tag: options.tag,
      packageName: packageJson.name,
      packageVersion: packageJson.version,
      changelogText,
    })
    if (options.json) {
      process.stdout.write(
        `${JSON.stringify(
          {
            ok: validation.ok,
            tag: options.tag,
            package: { name: packageJson.name, version: packageJson.version },
            findings: validation.findings,
          },
          null,
          2,
        )}\n`,
      )
    } else if (validation.ok) {
      process.stdout.write(
        `ok release tag ${options.tag} matches ${packageJson.name}@${packageJson.version} and CHANGELOG.md\n`,
      )
    } else {
      process.stdout.write(`${formatFindings(validation.findings)}\n`)
    }
    return validation.ok ? 0 : 1
  }

  throw new UsageError(`unknown command ${command}`)
}

try {
  process.exitCode = main(process.argv.slice(2))
} catch (error) {
  if (error instanceof UsageError) {
    process.stderr.write(`release-archive: ${error.message}\n`)
    process.exitCode = 2
  } else if (error instanceof ArchiveError) {
    process.stderr.write(`release-archive: ${error.message}\n`)
    if (error.findings.length > 0 && !error.message.includes(error.findings[0].rule)) {
      process.stderr.write(`${formatFindings(error.findings)}\n`)
    }
    process.exitCode = error.exitCode
  } else {
    process.stderr.write(`release-archive: ${error?.message ?? error}\n`)
    process.exitCode = 2
  }
}
