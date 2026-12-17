#!/usr/bin/env node
// profile-init.mjs — thin first-run writer for a compact Capability profile
// (SPEC-0172).
//
// Parses argv and performs the explicit, bounded write: it creates
// `<project>/.peritia/profile.json` only. It never creates symlinks, applies or
// installs anything, runs a shell, calls a model or network, or mutates global
// host roots/config. Validation rules live in the pure
// `src/capabilities/profiles/first-run.ts` module.

import {
  closeSync,
  constants as fsConstants,
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  statSync,
  writeSync,
} from "node:fs"
import { basename, dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { PROFILE_PATH } from "../src/capabilities/profiles/model.ts"
import { buildFirstRunProfile } from "../src/capabilities/profiles/first-run.ts"

const USAGE = `Usage: node scripts/profile-init.mjs [options]

Write a compact .peritia/profile.json v1 for an existing project. Defaults to
the OpenCode host and the built-in core profile. Writes only the project
profile file (creating a real .peritia directory when needed); never creates
symlinks, applies or installs anything, runs a shell, calls a model/network or
mutates global host config. Existing profiles are refused unless --force is
given; a symlinked/non-directory .peritia path or symlinked/non-regular
profile path is always refused with zero writes.

Options:
  --project <dir>        project root (default cwd)
  --host <list>          comma-separated/repeatable host list
                         (opencode, copilot, claude; default opencode)
  --profile <name>       built-in profile: core, python or rust (default core)
  --skill <id>           repeatable extra enabled skill id (validated against
                         the skills index; omitted when empty)
  --json                 deterministic JSON output
  --force                overwrite an existing .peritia/profile.json
  --skills <dir>         skills directory (default <repo>/skills)
  --skills-index <path>  skills.index.json (default <repo>/skills.index.json)
  --help, -h             show this help and exit 0

Exit codes:
  0  profile created or overwritten
  1  refused: profile already exists and --force was not given (no writes)
  2  usage, read or validation error (no writes)
`

class UsageError extends Error {}

function parseArgs(argv) {
  const options = {
    project: null,
    hosts: null,
    profile: null,
    skills: [],
    skillsDir: null,
    skillsIndex: null,
    json: false,
    force: false,
    help: false,
  }
  const takeValue = (index, flag) => {
    const value = argv[index + 1]
    if (value === undefined || value.startsWith("--")) {
      throw new UsageError(`${flag} requires a value`)
    }
    return value
  }
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === "--help" || arg === "-h") {
      options.help = true
    } else if (arg === "--json") {
      options.json = true
    } else if (arg === "--force") {
      options.force = true
    } else if (arg === "--project") {
      options.project = takeValue(i, arg)
      i += 1
    } else if (arg === "--host") {
      const raw = takeValue(i, arg)
      const hosts = raw
        .split(",")
        .map((host) => host.trim())
        .filter(Boolean)
      if (hosts.length === 0) throw new UsageError("--host requires at least one host name")
      options.hosts = [...(options.hosts ?? []), ...hosts]
      i += 1
    } else if (arg === "--profile") {
      options.profile = takeValue(i, arg)
      i += 1
    } else if (arg === "--skill") {
      const value = takeValue(i, arg).trim()
      if (!value) throw new UsageError("--skill requires a skill id")
      options.skills.push(value)
      i += 1
    } else if (arg === "--skills") {
      options.skillsDir = takeValue(i, arg)
      i += 1
    } else if (arg === "--skills-index") {
      options.skillsIndex = takeValue(i, arg)
      i += 1
    } else if (arg.startsWith("-")) {
      throw new UsageError(`unknown option ${arg}`)
    } else {
      throw new UsageError(`unexpected argument ${arg}`)
    }
  }
  return options
}

function readJsonFile(path, label) {
  let text
  try {
    text = readFileSync(path, "utf8")
  } catch (error) {
    throw new Error(`cannot read ${label} ${path}: ${error?.code ?? error?.message ?? error}`)
  }
  try {
    return JSON.parse(text)
  } catch (error) {
    throw new Error(`cannot parse ${label} ${path}: ${error?.message ?? error}`)
  }
}

function readSkillsIndex(path) {
  const raw = readJsonFile(path, "skills index")
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error(`skills index ${path} must be a JSON object`)
  }
  const scopes = raw.scopes
  if (scopes === undefined) return { capabilities: {}, ids: [] }
  if (scopes === null || typeof scopes !== "object" || Array.isArray(scopes)) {
    throw new Error(`skills index ${path} scopes must be an object`)
  }
  const capabilities = {}
  const ids = new Set()
  for (const name of Object.keys(scopes).sort()) {
    const scope = scopes[name]
    const list =
      scope && typeof scope === "object" && Array.isArray(scope.skills)
        ? scope.skills.filter((item) => typeof item === "string" && item.trim()).map((item) => item.trim())
        : []
    capabilities[name] = [...new Set(list)].sort()
    for (const id of capabilities[name]) ids.add(id)
  }
  return { capabilities, ids: [...ids].sort() }
}

function lstatOrNull(path, label) {
  try {
    return lstatSync(path)
  } catch (error) {
    if (error?.code === "ENOENT") return null
    throw new Error(`cannot inspect ${label} ${path}: ${error?.code ?? error?.message ?? error}`)
  }
}

function inspectWritePaths(dirPath, profilePath) {
  const dirStat = lstatOrNull(dirPath, "profile directory")
  if (dirStat !== null) {
    if (dirStat.isSymbolicLink()) {
      return {
        refused: `${dirPath} is a symlink; refusing to write through it (no files were changed)`,
        dirExists: true,
        profileExists: false,
      }
    }
    if (!dirStat.isDirectory()) {
      return {
        refused: `${dirPath} exists and is not a directory (no files were changed)`,
        dirExists: true,
        profileExists: false,
      }
    }
  }
  const profileStat = lstatOrNull(profilePath, "profile path")
  if (profileStat !== null) {
    if (profileStat.isSymbolicLink()) {
      return {
        refused: `${profilePath} is a symlink; refusing to overwrite it (no files were changed)`,
        dirExists: dirStat !== null,
        profileExists: true,
      }
    }
    if (!profileStat.isFile()) {
      return {
        refused: `${profilePath} exists and is not a regular file (no files were changed)`,
        dirExists: dirStat !== null,
        profileExists: true,
      }
    }
  }
  return {
    refused: null,
    dirExists: dirStat !== null,
    profileExists: profileStat !== null,
  }
}

function formatText(output) {
  return `${[
    `profile-init: ${output.action} ${output.profilePath}`,
    JSON.stringify(output.profile, null, 2),
    "next:",
    ...output.next.map((command) => `  ${command}`),
  ].join("\n")}\n`
}

function run(options) {
  const here = dirname(fileURLToPath(import.meta.url))
  const repoRoot = resolve(here, "..")
  const projectRoot = resolve(options.project ?? process.cwd())
  try {
    if (!statSync(projectRoot).isDirectory()) throw new Error("not a directory")
  } catch (error) {
    throw new Error(`cannot read project directory ${projectRoot}: ${error?.code ?? error?.message ?? error}`)
  }

  const skillsDir = resolve(options.skillsDir ?? join(repoRoot, "skills"))
  const indexPath = resolve(options.skillsIndex ?? join(repoRoot, "skills.index.json"))
  const index = readSkillsIndex(indexPath)
  if (!existsSync(skillsDir) || !statSync(skillsDir).isDirectory()) {
    throw new Error(`cannot read skills directory ${skillsDir}`)
  }

  const result = buildFirstRunProfile({
    projectName: basename(projectRoot),
    hosts: options.hosts,
    profile: options.profile,
    extraSkills: options.skills,
    indexedSkills: index.ids,
  })
  if (result.profile === null) {
    const lines = result.diagnostics.map(
      (diagnostic) =>
        `${diagnostic.severity} ${diagnostic.code} ${diagnostic.subject ?? "-"}: ${diagnostic.message}`,
    )
    throw new Error(`profile validation failed\n${lines.map((line) => `  ${line}`).join("\n")}`)
  }

  const profilePath = join(projectRoot, PROFILE_PATH)
  const profileDir = dirname(profilePath)
  const paths = inspectWritePaths(profileDir, profilePath)
  if (paths.refused !== null) {
    process.stderr.write(`profile-init: refused: ${paths.refused}\n`)
    return 1
  }
  if (paths.profileExists && !options.force) {
    process.stderr.write(
      `profile-init: refused: ${profilePath} already exists; pass --force to overwrite (no files were changed)\n`,
    )
    return 1
  }

  if (!paths.dirExists) {
    try {
      mkdirSync(profileDir)
    } catch (error) {
      if (error?.code === "EEXIST") {
        process.stderr.write(
          `profile-init: refused: ${profileDir} appeared concurrently; inspect it before retrying (no files were changed)\n`,
        )
        return 1
      }
      throw error
    }
    const createdStat = lstatOrNull(profileDir, "profile directory")
    if (createdStat === null || createdStat.isSymbolicLink() || !createdStat.isDirectory()) {
      process.stderr.write(
        `profile-init: refused: ${profileDir} was not created as a real directory (no files were changed)\n`,
      )
      return 1
    }
  }

  const content = `${JSON.stringify(result.profile, null, 2)}\n`
  let fd = null
  try {
    fd = openSync(
      profilePath,
      fsConstants.O_WRONLY | fsConstants.O_CREAT | fsConstants.O_TRUNC | fsConstants.O_NOFOLLOW,
      0o644,
    )
    writeSync(fd, content)
  } catch (error) {
    if (error?.code === "ELOOP" || error?.code === "EISDIR") {
      process.stderr.write(
        `profile-init: refused: ${profilePath} is not a writable regular file (no files were changed)\n`,
      )
      return 1
    }
    throw error
  } finally {
    if (fd !== null) closeSync(fd)
  }

  const output = {
    ok: true,
    action: paths.profileExists ? "overwritten" : "created",
    profilePath,
    profile: result.profile,
    next: [
      `peritia doctor --project ${JSON.stringify(projectRoot)}`,
      `peritia activation plan --project ${JSON.stringify(projectRoot)}`,
    ],
  }
  if (options.json) process.stdout.write(`${JSON.stringify(output, null, 2)}\n`)
  else process.stdout.write(formatText(output))
  return 0
}

function main(argv) {
  try {
    const options = parseArgs(argv)
    if (options.help) {
      process.stdout.write(USAGE)
      return 0
    }
    return run(options)
  } catch (error) {
    if (error instanceof UsageError) {
      process.stderr.write(`profile-init: ${error.message}\n\n${USAGE}`)
      return 2
    }
    process.stderr.write(`profile-init: ${error?.message ?? error}\n`)
    return 2
  }
}

process.exitCode = main(process.argv.slice(2))
