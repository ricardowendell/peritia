// activation/model.ts — pure activation value model, canonical digest, path
// safety, preimage/postimage conversion and shared wire validation primitives.
//
// Effect-free: the module hashes caller-supplied data with node:crypto only for
// stable digests and performs no filesystem, process, clock, randomness, network
// or model access (SPEC-0198).

import { createHash } from "node:crypto"
import {
  HOST_DEFINITIONS,
  type Diagnostic,
  type ObservedState,
  type TargetObservation,
} from "../model.ts"
import { canonicalJson } from "../resolver.ts"

export const ACTIVATION_SCHEMA_VERSION = "1.0.0"

export type ActivationApproval = {
  planDigest: string | null
  yes: boolean
}

export type SealedApproval = {
  planDigest: string
  yes: true
}

export type ActivationPreimage =
  | { kind: "missing" }
  | {
      kind: "symlink"
      target: string | null
      skillId: string | null
      managed: boolean
      dangling: boolean
    }
  | { kind: "directory"; skillId: string | null; unmanaged: boolean }
  | { kind: "file"; unmanaged: boolean }
  | { kind: "unknown"; reason: string }

export type ActivationAction = "create-link" | "replace-managed"

export type ActivationRecoveryExpected =
  | { kind: "absent" }
  | { kind: "symlink"; target: string | null }
  | { kind: "unsupported"; reason: string }

export type ActivationRecoveryObserved =
  | { kind: "absent" }
  | { kind: "symlink"; target: string | null }
  | { kind: "file" }
  | { kind: "directory" }
  | { kind: "other" }
  | { kind: "unreadable"; error: string }

export type ActivationRecoveryTargetInput = {
  target: string
  expected: ActivationRecoveryExpected
  observed: ActivationRecoveryObserved
  error?: string | null
}

export type ActivationRecoveryTargetResult = {
  target: string
  verified: boolean
  expected: ActivationRecoveryExpected
  observed: ActivationRecoveryObserved
  error: string | null
}

export type ActivationRecoveryRecord = {
  outcome: "verified" | "recovery-required"
  verified: boolean
  expectedState: "preimage" | "applied-postimage"
  targets: ActivationRecoveryTargetResult[]
  affectedTargets: string[]
  errors: string[]
  nextSteps: string[]
  message: string
}

export type ActivationSummary = {
  created: number
  replaced: number
  skipped: number
  preserved: number
}

export type ActivationPostimage = {
  targets: Record<string, ActivationPreimage>
}

export type ActivationParseResult<T> = {
  value: T | null
  diagnostics: Diagnostic[]
}

const SKILL_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/

export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0
}

export function diagnostic(code: string, message: string, subject: string | null = null): Diagnostic {
  return { code, severity: "error", message, subject }
}

export function activationDigest(value: unknown): string {
  return `sha256:${createHash("sha256").update(canonicalJson(value)).digest("hex")}`
}

export function isSafeSkillId(skillId: string): boolean {
  return (
    skillId.length > 0 &&
    skillId !== "." &&
    skillId !== ".." &&
    SKILL_ID_PATTERN.test(skillId)
  )
}

export function isSafeNativeTarget(target: string, host: string, skillId: string): boolean {
  if (!isSafeSkillId(skillId)) return false
  const definition = HOST_DEFINITIONS.find((candidate) => candidate.host === host)
  if (!definition) return false
  return target === `${definition.root}/${skillId}`
}

export function isSafeRelativeActivationTarget(target: string): boolean {
  for (const definition of HOST_DEFINITIONS) {
    const prefix = `${definition.root}/`
    if (!target.startsWith(prefix)) continue
    const skillId = target.slice(prefix.length)
    if (!isSafeSkillId(skillId)) return false
    return target === `${definition.root}/${skillId}`
  }
  return false
}

export function isSafeActivationSource(source: string | null): source is string {
  return typeof source === "string" && source.length > 0 && !source.includes("\u0000")
}

export function preimageFromObservation(observation: TargetObservation): ActivationPreimage {
  if (observation.kind === "missing") return { kind: "missing" }
  if (observation.kind === "symlink") {
    return {
      kind: "symlink",
      target: observation.target,
      skillId: observation.skillId,
      managed: observation.managed,
      dangling: observation.dangling,
    }
  }
  if (observation.kind === "directory") {
    return {
      kind: "directory",
      skillId: observation.skillId,
      unmanaged: observation.unmanaged,
    }
  }
  if (observation.kind === "file") {
    return { kind: "file", unmanaged: observation.unmanaged }
  }
  return { kind: "unknown", reason: observation.reason }
}

export function preimagesEqual(a: ActivationPreimage, b: ActivationPreimage): boolean {
  return canonicalJson(a) === canonicalJson(b)
}

export function observationMatchesPreimage(
  observation: TargetObservation,
  expected: ActivationPreimage,
): boolean {
  return preimagesEqual(preimageFromObservation(observation), expected)
}

export function postimageMatches(
  postimage: ActivationPostimage,
  observed: ObservedState,
): boolean {
  const targets = Object.keys(postimage.targets).sort((a, b) => a.localeCompare(b))
  for (const target of targets) {
    const expected = postimage.targets[target]
    if (!expected) return false
    const observation = observed.targets[target] ?? { kind: "missing" }
    if (!observationMatchesPreimage(observation, expected)) return false
  }
  return true
}

export function recoveryExpectedFromPreimage(
  preimage: ActivationPreimage,
): ActivationRecoveryExpected {
  if (preimage.kind === "missing") return { kind: "absent" }
  if (preimage.kind === "symlink") return { kind: "symlink", target: preimage.target }
  return {
    kind: "unsupported",
    reason: `expected ${preimage.kind} preimage is not restorable`,
  }
}

export function recoveryObservationMatches(
  expected: ActivationRecoveryExpected,
  observed: ActivationRecoveryObserved,
): boolean {
  if (expected.kind === "absent") return observed.kind === "absent"
  if (expected.kind === "symlink") {
    return (
      typeof expected.target === "string" &&
      observed.kind === "symlink" &&
      observed.target === expected.target
    )
  }
  return false
}

export function sortedPostimage(targets: Record<string, ActivationPreimage>): ActivationPostimage {
  const sorted: Record<string, ActivationPreimage> = {}
  for (const key of Object.keys(targets).sort((a, b) => a.localeCompare(b))) {
    const value = targets[key]
    if (value) sorted[key] = value
  }
  return { targets: sorted }
}

export function parseActivationPreimage(value: unknown): ActivationPreimage | null {
  if (!isRecord(value)) return null
  if (value.kind === "missing") return { kind: "missing" }
  if (value.kind === "symlink") {
    if (!(value.target === null || typeof value.target === "string")) return null
    if (!(value.skillId === null || typeof value.skillId === "string")) return null
    if (typeof value.managed !== "boolean") return null
    if (typeof value.dangling !== "boolean") return null
    return {
      kind: "symlink",
      target: value.target,
      skillId: value.skillId,
      managed: value.managed,
      dangling: value.dangling,
    }
  }
  if (value.kind === "directory") {
    if (!(value.skillId === null || typeof value.skillId === "string")) return null
    if (typeof value.unmanaged !== "boolean") return null
    return { kind: "directory", skillId: value.skillId, unmanaged: value.unmanaged }
  }
  if (value.kind === "file") {
    if (typeof value.unmanaged !== "boolean") return null
    return { kind: "file", unmanaged: value.unmanaged }
  }
  if (value.kind === "unknown") {
    if (typeof value.reason !== "string") return null
    return { kind: "unknown", reason: value.reason }
  }
  return null
}

export function parseSealedApproval(value: unknown): SealedApproval | null {
  if (!isRecord(value)) return null
  if (!isNonEmptyString(value.planDigest) || value.yes !== true) return null
  return { planDigest: value.planDigest, yes: true }
}

export function parsePostimage(value: unknown): ActivationPostimage | null {
  if (!isRecord(value) || !isRecord(value.targets)) return null
  const targets: Record<string, ActivationPreimage> = {}
  for (const key of Object.keys(value.targets).sort((a, b) => a.localeCompare(b))) {
    if (!isNonEmptyString(key)) return null
    const preimage = parseActivationPreimage(value.targets[key])
    if (!preimage) return null
    targets[key] = preimage
  }
  return { targets }
}

export function uniqueErrors(errors: readonly (string | null | undefined)[]): string[] {
  const result: string[] = []
  for (const item of errors) {
    if (typeof item === "string" && item.length > 0 && !result.includes(item)) result.push(item)
  }
  return result
}
