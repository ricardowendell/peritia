// src/adapters/activation/observation.ts — read-only observation adapter for
// project profile, skills index, prior activation state and project-local
// native host roots (SPEC-0176, SPEC-0199).
//
// Effect-bounded: reads project-local files/roots with lstat/realpath
// containment checks and returns caller facts/observations to the pure model.
// It never mutates state, follows symlinked state/roots, or repairs anything.

import { createHash } from "node:crypto"
import {
  existsSync,
  lstatSync,
  readFileSync,
  readdirSync,
  readlinkSync,
  realpathSync,
  statSync,
  type Stats,
} from "node:fs"
import { basename, dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  managedTargetsFromPrior,
  parseActivationBackup,
  parseActivationJournal,
  parseActivationReceipt,
  type ActivationJournal,
  type ActivationRecoveryObserved,
} from "../../capabilities/profiles/activation.ts"
import {
  HOST_DEFINITIONS,
  PROFILE_PATH,
  type ObservedState,
  type SkillIdentity,
  type SkillMetadata,
  type TargetObservation,
} from "../../capabilities/profiles/model.ts"
import type { ResolverFacts } from "../../capabilities/profiles/resolver.ts"
import {
  ActivationInputError,
  errorCode,
  errorMessage,
  errorText,
  inspectDirectoryChain,
  isWithin,
  lstatOrNull,
  resolveProject,
  type ProjectInfo,
} from "./filesystem.ts"
import { statePaths } from "./state-store.ts"

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

const HERE = dirname(fileURLToPath(import.meta.url))
export const REPO_ROOT = resolve(HERE, "..", "..", "..")

export type PriorState = {
  unsafe: string | null
  receipt: unknown | null
  backup: unknown | null
  journal: unknown | null
  receiptExists: boolean
  backupExists: boolean
  journalExists: boolean
  stateDirExists: boolean
  backupPath: string
  receiptPath: string
  journalPath: string
}

export type ActivationObservationOptions = {
  project?: string | null
  profile?: string
  skills?: string
  skillsIndex?: string
}

export type ActivationObservation = {
  projectRoot: string
  projectCanonical: string
  profilePath: string
  skillsDir: string | null
  indexPath: string | null
  facts: ResolverFacts | null
  priorState: PriorState
}

export function readJsonFile(path: string, label: string): unknown {
  let text: string
  try {
    text = readFileSync(path, "utf8")
  } catch (error) {
    throw new ActivationInputError(
      `cannot read ${label} ${path}: ${errorText(error)}`,
    )
  }
  try {
    return JSON.parse(text)
  } catch (error) {
    throw new ActivationInputError(
      `cannot parse ${label} ${path}: ${errorMessage(error) ?? String(error)}`,
    )
  }
}

export function readPriorState(projectRoot: string, projectCanonical: string): PriorState {
  const paths = statePaths(projectRoot)
  const empty: PriorState = {
    unsafe: null,
    receipt: null,
    backup: null,
    journal: null,
    receiptExists: false,
    backupExists: false,
    journalExists: false,
    stateDirExists: false,
    ...paths,
  }
  const parent = inspectDirectoryChain(projectRoot, projectCanonical, [".peritia"], { create: false })
  if (!parent.ok) return { ...empty, unsafe: parent.reason }
  if (!parent.exists) return empty
  const activation = inspectDirectoryChain(projectRoot, projectCanonical, [".peritia", "activation"], {
    create: false,
  })
  if (!activation.ok) return { ...empty, unsafe: activation.reason }
  if (!activation.exists) return empty
  const readStateFile = (
    file: string,
    label: string,
  ): { exists: boolean; value: unknown | null; unsafe: string | null } => {
    const stat = lstatOrNull(file)
    if (stat === null) return { exists: false, value: null, unsafe: null }
    if (stat.isSymbolicLink()) {
      return { exists: true, value: null, unsafe: `${label} ${file} is a symlink; refusing to follow it` }
    }
    if (!stat.isFile()) {
      return { exists: true, value: null, unsafe: `${label} ${file} is not a regular file` }
    }
    let real: string
    try {
      real = realpathSync(file)
    } catch (error) {
      return {
        exists: true,
        value: null,
        unsafe: `cannot resolve ${label} ${file}: ${errorText(error)}`,
      }
    }
    if (!isWithin(projectCanonical, real)) {
      return { exists: true, value: null, unsafe: `${label} ${file} resolves outside the project root` }
    }
    return { exists: true, value: readJsonFile(file, label), unsafe: null }
  }
  const receipt = readStateFile(paths.receiptPath, "activation receipt")
  if (receipt.unsafe) {
    return {
      ...empty,
      unsafe: receipt.unsafe,
      receiptExists: receipt.exists,
      stateDirExists: true,
    }
  }
  const backup = readStateFile(paths.backupPath, "activation backup")
  if (backup.unsafe) {
    return {
      ...empty,
      unsafe: backup.unsafe,
      receipt: receipt.value,
      receiptExists: receipt.exists,
      backupExists: backup.exists,
      stateDirExists: true,
    }
  }
  const journal = readStateFile(paths.journalPath, "activation journal")
  if (journal.unsafe) {
    return {
      ...empty,
      unsafe: journal.unsafe,
      receipt: receipt.value,
      backup: backup.value,
      receiptExists: receipt.exists,
      backupExists: backup.exists,
      journalExists: journal.exists,
      stateDirExists: true,
    }
  }
  if (receipt.exists) {
    const parsed = parseActivationReceipt(receipt.value)
    if (!parsed.value) {
      throw new ActivationInputError(
        `malformed activation receipt ${paths.receiptPath}: ${parsed.diagnostics
          .map((item) => `${item.code}: ${item.message}`)
          .join("; ")}`,
      )
    }
  }
  if (backup.exists) {
    const parsed = parseActivationBackup(backup.value)
    if (!parsed.value) {
      throw new ActivationInputError(
        `malformed activation backup ${paths.backupPath}: ${parsed.diagnostics
          .map((item) => `${item.code}: ${item.message}`)
          .join("; ")}`,
      )
    }
  }
  if (journal.exists) {
    const parsed = parseActivationJournal(journal.value)
    if (!parsed.value) {
      throw new ActivationInputError(
        `malformed activation journal ${paths.journalPath}: ${parsed.diagnostics
          .map((item) => `${item.code}: ${item.message}`)
          .join("; ")}`,
      )
    }
  }
  return {
    ...empty,
    unsafe: null,
    receipt: receipt.value,
    backup: backup.value,
    journal: journal.value,
    receiptExists: receipt.exists,
    backupExists: backup.exists,
    journalExists: journal.exists,
    stateDirExists: true,
  }
}

export function readSkillsIndex(path: string): {
  capabilities: Record<string, string[]>
  ids: string[]
} {
  const raw = readJsonFile(path, "skills index")
  if (!isRecord(raw)) {
    throw new ActivationInputError(`skills index ${path} must be a JSON object`)
  }
  const scopes = raw.scopes
  if (scopes === undefined) return { capabilities: {}, ids: [] }
  if (!isRecord(scopes)) {
    throw new ActivationInputError(`skills index ${path} scopes must be an object`)
  }
  const capabilities: Record<string, string[]> = {}
  const ids = new Set<string>()
  for (const name of Object.keys(scopes).sort()) {
    const scope = scopes[name]
    const list =
      isRecord(scope) && Array.isArray(scope.skills)
        ? scope.skills
            .filter(
              (item): item is string => typeof item === "string" && item.trim().length > 0,
            )
            .map((item) => item.trim())
        : []
    const sorted = [...new Set(list)].sort()
    capabilities[name] = sorted
    for (const id of sorted) ids.add(id)
  }
  return { capabilities, ids: [...ids].sort() }
}

export function skillDigest(dir: string): string {
  const hash = createHash("sha256")
  const files: [string, string][] = []
  const walk = (current: string, rel: string): void => {
    for (const entry of readdirSync(current, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      const abs = join(current, entry.name)
      const relPath = rel ? `${rel}/${entry.name}` : entry.name
      if (entry.isDirectory()) walk(abs, relPath)
      else if (entry.isFile()) files.push([relPath, abs])
    }
  }
  walk(dir, "")
  for (const [relPath, abs] of files) {
    hash.update(relPath)
    hash.update("\0")
    hash.update(readFileSync(abs))
    hash.update("\0")
  }
  return `sha256:${hash.digest("hex")}`
}

export function readPackageVersion(repoRoot: string): string | null {
  try {
    const pkg: unknown = JSON.parse(readFileSync(join(repoRoot, "package.json"), "utf8"))
    if (isRecord(pkg) && typeof pkg.version === "string" && pkg.version.length > 0) {
      return pkg.version
    }
    return null
  } catch {
    return null
  }
}

export function observeTarget(
  projectRoot: string,
  projectCanonical: string,
  relTarget: string,
  expectedSkillId: string,
  managedTargets: ReadonlySet<string>,
): TargetObservation {
  const definition = HOST_DEFINITIONS.find((item) => relTarget.startsWith(`${item.root}/`))
  if (!definition) return { kind: "unknown", reason: "target is not in a project-local native host root" }
  const chain = inspectDirectoryChain(projectRoot, projectCanonical, definition.root.split("/"), {
    create: false,
  })
  if (!chain.ok) return { kind: "unknown", reason: chain.reason ?? "unsafe host root path" }
  if (!chain.exists) return { kind: "missing" }
  const abs = join(projectRoot, relTarget)
  try {
    const stat = lstatSync(abs)
    if (stat.isSymbolicLink()) {
      let link: string | null = null
      try {
        link = readlinkSync(abs)
      } catch {
        link = null
      }
      let resolvedPath: string | null = null
      let exists = false
      let isSkillDirectory = false
      if (link !== null) {
        resolvedPath = resolve(dirname(abs), link)
        exists = existsSync(resolvedPath)
        if (exists) {
          try {
            isSkillDirectory =
              statSync(resolvedPath).isDirectory() &&
              existsSync(join(resolvedPath, "SKILL.md"))
          } catch {
            isSkillDirectory = false
          }
        }
      }
      return {
        kind: "symlink",
        target: link,
        skillId: isSkillDirectory && resolvedPath ? basename(resolvedPath) : null,
        managed: managedTargets.has(relTarget),
        dangling: !exists,
      }
    }
    if (stat.isDirectory()) {
      return {
        kind: "directory",
        skillId: existsSync(join(abs, "SKILL.md")) ? expectedSkillId : null,
        unmanaged: true,
      }
    }
    if (stat.isFile()) {
      return { kind: "file", unmanaged: true }
    }
    return { kind: "unknown", reason: "unsupported filesystem entry type" }
  } catch (error) {
    const code = errorCode(error)
    if (code === "ENOENT") return { kind: "missing" }
    return { kind: "unknown", reason: code ?? "unreadable target" }
  }
}

export function observeRecoveryTarget(
  projectRoot: string,
  projectCanonical: string,
  relTarget: string,
): ActivationRecoveryObserved {
  const definition = HOST_DEFINITIONS.find((item) => relTarget.startsWith(`${item.root}/`))
  if (!definition) {
    return { kind: "unreadable", error: "target is not in a project-local native host root" }
  }
  const chain = inspectDirectoryChain(projectRoot, projectCanonical, definition.root.split("/"), {
    create: false,
  })
  if (!chain.ok) return { kind: "unreadable", error: chain.reason ?? "unsafe host root path" }
  if (!chain.exists) return { kind: "absent" }
  const abs = join(projectRoot, relTarget)
  let stat: Stats
  try {
    stat = lstatSync(abs)
  } catch (error) {
    if (errorCode(error) === "ENOENT") return { kind: "absent" }
    return { kind: "unreadable", error: `${errorText(error)}` }
  }
  if (stat.isSymbolicLink()) {
    try {
      return { kind: "symlink", target: readlinkSync(abs) }
    } catch (error) {
      return { kind: "unreadable", error: errorText(error) }
    }
  }
  if (stat.isFile()) return { kind: "file" }
  if (stat.isDirectory()) return { kind: "directory" }
  return { kind: "other" }
}

export function dedupeStrings(items: readonly (string | null | undefined)[]): string[] {
  const result: string[] = []
  for (const item of items) {
    if (typeof item === "string" && item.length > 0 && !result.includes(item)) result.push(item)
  }
  return result
}

export function observeJournalTargets(
  projectRoot: string,
  projectCanonical: string,
  journal: ActivationJournal,
): Record<string, ActivationRecoveryObserved> {
  const observations: Record<string, ActivationRecoveryObserved> = {}
  for (const operation of journal.operations) {
    observations[operation.target] = observeRecoveryTarget(
      projectRoot,
      projectCanonical,
      operation.target,
    )
  }
  return observations
}

function loadProjectFacts(
  options: ActivationObservationOptions,
  projectInfo: ProjectInfo,
  priorState: PriorState,
): {
  projectRoot: string
  projectCanonical: string
  profilePath: string
  skillsDir: string
  indexPath: string
  facts: ResolverFacts
} {
  const { projectRoot, projectCanonical } = projectInfo
  const profilePath = resolve(options.profile ?? join(projectRoot, PROFILE_PATH))
  const profileData = readJsonFile(profilePath, "profile")
  const skillsDir = resolve(options.skills ?? join(REPO_ROOT, "skills"))
  const indexPath = resolve(options.skillsIndex ?? join(REPO_ROOT, "skills.index.json"))
  const index = readSkillsIndex(indexPath)
  if (!existsSync(skillsDir) || !statSync(skillsDir).isDirectory()) {
    throw new ActivationInputError(`cannot read skills directory ${skillsDir}`)
  }
  const packageVersion = readPackageVersion(REPO_ROOT)
  const skills: SkillMetadata[] = index.ids.map((id) => {
    const dir = join(skillsDir, id)
    const present = existsSync(join(dir, "SKILL.md"))
    return {
      id,
      path: present ? dir : null,
      version: null,
      digest: present ? skillDigest(dir) : null,
      dependencies: [],
    }
  })
  const identity: Record<string, SkillIdentity> = {}
  for (const meta of skills) {
    identity[meta.id] = { version: packageVersion, digest: meta.digest }
  }
  const managedTargets = new Set(managedTargetsFromPrior(priorState.receipt, priorState.backup))
  const observed: ObservedState = { targets: {} }
  for (const meta of skills) {
    for (const definition of HOST_DEFINITIONS) {
      const relTarget = `${definition.root}/${meta.id}`
      observed.targets[relTarget] = observeTarget(
        projectRoot,
        projectCanonical,
        relTarget,
        meta.id,
        managedTargets,
      )
    }
  }
  return {
    projectRoot,
    projectCanonical,
    profilePath,
    skillsDir,
    indexPath,
    facts: {
      profile: profileData,
      skills,
      capabilities: index.capabilities,
      identity,
      observed,
      hosts: null,
    },
  }
}

export function readActivationObservation(
  options: ActivationObservationOptions = {},
): ActivationObservation {
  const projectInfo = resolveProject(options.project)
  const priorState = readPriorState(projectInfo.projectRoot, projectInfo.projectCanonical)
  if (priorState.unsafe) {
    return {
      projectRoot: projectInfo.projectRoot,
      projectCanonical: projectInfo.projectCanonical,
      profilePath: resolve(options.profile ?? join(projectInfo.projectRoot, PROFILE_PATH)),
      skillsDir: null,
      indexPath: null,
      facts: null,
      priorState,
    }
  }
  const loaded = loadProjectFacts(options, projectInfo, priorState)
  return {
    projectRoot: projectInfo.projectRoot,
    projectCanonical: projectInfo.projectCanonical,
    profilePath: loaded.profilePath,
    skillsDir: loaded.skillsDir,
    indexPath: loaded.indexPath,
    facts: loaded.facts,
    priorState,
  }
}
