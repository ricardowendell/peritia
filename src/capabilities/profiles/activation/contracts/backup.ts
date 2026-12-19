// activation/contracts/backup.ts — v1 activation backup wire contract, parser
// and sealing/target-postimage builders (SPEC-0198).

import { sortDiagnostics, type Diagnostic } from "../../model.ts"
import {
  ACTIVATION_SCHEMA_VERSION,
  activationDigest,
  diagnostic,
  isNonEmptyString,
  isRecord,
  isSafeActivationSource,
  parseActivationPreimage,
  parseSealedApproval,
  sortedPostimage,
  type ActivationAction,
  type ActivationParseResult,
  type ActivationPostimage,
  type ActivationPreimage,
  type SealedApproval,
} from "../model.ts"

export const ACTIVATION_BACKUP_KIND = "activation-backup"
export const ACTIVATION_BACKUP_PATH = ".peritia/activation/backup.json"

export type ActivationBackupTarget = {
  target: string
  host: string
  skillId: string
  action: ActivationAction
  source: string
  preimage: ActivationPreimage
  managed: true
}

export type ActivationBackup = {
  kind: typeof ACTIVATION_BACKUP_KIND
  version: typeof ACTIVATION_SCHEMA_VERSION
  createdAt: string
  planDigest: string
  approval: SealedApproval
  targets: ActivationBackupTarget[]
  digest: string
}

export function sealBackup(base: Omit<ActivationBackup, "digest">): ActivationBackup {
  return { ...base, digest: activationDigest(base) }
}

export function parseActivationBackup(input: unknown): ActivationParseResult<ActivationBackup> {
  const diagnostics: Diagnostic[] = []
  const fail = (field: string, message: string): void => {
    diagnostics.push(diagnostic("backup-malformed", message, field))
  }
  if (!isRecord(input)) {
    fail("backup", "backup must be a JSON object")
    return { value: null, diagnostics: sortDiagnostics(diagnostics) }
  }
  if (input.kind !== ACTIVATION_BACKUP_KIND) {
    diagnostics.push(
      diagnostic(
        "backup-version-incompatible",
        `backup kind must be ${ACTIVATION_BACKUP_KIND}; incompatible kind/version`,
        "kind",
      ),
    )
  }
  if (input.version !== ACTIVATION_SCHEMA_VERSION) {
    diagnostics.push(
      diagnostic(
        "backup-version-incompatible",
        `backup version must be ${ACTIVATION_SCHEMA_VERSION}; unsupported future/incompatible version`,
        "version",
      ),
    )
  }
  if (!isNonEmptyString(input.createdAt)) fail("createdAt", "backup createdAt must be a non-empty string")
  if (!isNonEmptyString(input.planDigest)) fail("planDigest", "backup planDigest must be a non-empty string")
  const approval = parseSealedApproval(input.approval)
  if (!approval) fail("approval", "backup approval must carry planDigest and yes: true")
  else if (isNonEmptyString(input.planDigest) && approval.planDigest !== input.planDigest) {
    fail("approval", "backup approval planDigest must equal the backup planDigest")
  }
  const parsedTargets: ActivationBackupTarget[] = []
  if (!Array.isArray(input.targets)) {
    fail("targets", "backup targets must be an array")
  } else {
    input.targets.forEach((raw, index) => {
      const field = `targets[${index}]`
      if (!isRecord(raw)) {
        fail(field, "backup target must be an object")
        return
      }
      if (!isNonEmptyString(raw.target)) fail(`${field}.target`, "backup target path must be non-empty")
      if (!isNonEmptyString(raw.host)) fail(`${field}.host`, "backup target host must be non-empty")
      if (!isNonEmptyString(raw.skillId)) fail(`${field}.skillId`, "backup target skillId must be non-empty")
      if (raw.action !== "create-link" && raw.action !== "replace-managed") {
        fail(`${field}.action`, "backup target action must be create-link or replace-managed")
      }
      if (!isSafeActivationSource(typeof raw.source === "string" ? raw.source : null)) {
        fail(`${field}.source`, "backup target source must be a non-empty path string")
      }
      if (raw.managed !== true) fail(`${field}.managed`, "backup target must be managed: true")
      const preimage = parseActivationPreimage(raw.preimage)
      if (!preimage) {
        fail(`${field}.preimage`, "backup target preimage is malformed")
        return
      }
      if (raw.action === "create-link" && preimage.kind !== "missing") {
        fail(`${field}.preimage`, "create-link backup preimage must be missing")
      }
      if (raw.action === "replace-managed" && preimage.kind !== "symlink") {
        fail(`${field}.preimage`, "replace-managed backup preimage must be a symlink")
      }
      if (
        isNonEmptyString(raw.target) &&
        isNonEmptyString(raw.host) &&
        isNonEmptyString(raw.skillId) &&
        (raw.action === "create-link" || raw.action === "replace-managed") &&
        isSafeActivationSource(typeof raw.source === "string" ? raw.source : null) &&
        raw.managed === true
      ) {
        parsedTargets.push({
          target: raw.target,
          host: raw.host,
          skillId: raw.skillId,
          action: raw.action,
          source: raw.source as string,
          preimage,
          managed: true,
        })
      }
    })
  }
  if (diagnostics.length > 0) return { value: null, diagnostics: sortDiagnostics(diagnostics) }
  const base: Omit<ActivationBackup, "digest"> = {
    kind: ACTIVATION_BACKUP_KIND,
    version: ACTIVATION_SCHEMA_VERSION,
    createdAt: input.createdAt as string,
    planDigest: input.planDigest as string,
    approval: approval as SealedApproval,
    targets: parsedTargets,
  }
  if (typeof input.digest !== "string" || input.digest !== activationDigest(base)) {
    return {
      value: null,
      diagnostics: [diagnostic("backup-malformed", "backup digest does not match its content", "digest")],
    }
  }
  return { value: sealBackup(base), diagnostics: [] }
}

export function buildPostimageForTargets(
  targets: ActivationBackupTarget[],
): ActivationPostimage {
  const map: Record<string, ActivationPreimage> = {}
  for (const target of targets) {
    map[target.target] = {
      kind: "symlink",
      target: target.source,
      skillId: target.skillId,
      managed: true,
      dangling: false,
    }
  }
  return sortedPostimage(map)
}

export function buildBackupBase(
  createdAt: string,
  planDigest: string,
  targets: ActivationBackupTarget[],
): Omit<ActivationBackup, "digest"> {
  return {
    kind: ACTIVATION_BACKUP_KIND,
    version: ACTIVATION_SCHEMA_VERSION,
    createdAt,
    planDigest,
    approval: { planDigest, yes: true },
    targets,
  }
}
