// implementation-contract.ts — pure deterministic implementation contract
// projection and validation (SPEC-0144 / #39, extracted by SPEC-0230).
//
// Strict Node 24 native erasable TypeScript. Markdown/REASONS remain
// authoritative; this module is pure, read-only and never claims semantic
// equivalence. It imports only the kernel markdown helpers, the pure typed
// canonical helper and node:crypto for deterministic SHA-256.

import { createHash } from "node:crypto"
import { canonical } from "./contract.ts"
import { asListForCorpus, parseFrontmatter } from "../../kernel/contracts/markdown.ts"
import { projectSpecContract } from "../spec/contract.ts"

export const SCHEMA_VERSION = "1.0.0"
export const PRODUCER: {
  readonly name: "implementation-contract"
  readonly version: "1.0.0"
} = Object.freeze({ name: "implementation-contract", version: "1.0.0" })
export type ImplementationModality = "MUST NOT" | "MUST" | "SHOULD NOT" | "SHOULD" | "MAY"
export const MODALITIES: ReadonlyArray<ImplementationModality> = Object.freeze([
  "MUST NOT",
  "MUST",
  "SHOULD NOT",
  "SHOULD",
  "MAY",
])
export type ImplementationExceptionKind =
  | "documentation_only"
  | "spike"
  | "legacy_characterization"
  | "behavioral_refactor"
export const EXCEPTIONS: ReadonlyArray<ImplementationExceptionKind> = Object.freeze([
  "documentation_only",
  "spike",
  "legacy_characterization",
  "behavioral_refactor",
])
export type ImplementationReasonSection =
  | "Requirements"
  | "Entities"
  | "Approach"
  | "Structure"
  | "Operations"
  | "Norms"
  | "Safeguards"
  | "Verification"
export const REASONS_SECTIONS: ReadonlyArray<ImplementationReasonSection> = Object.freeze([
  "Requirements",
  "Entities",
  "Approach",
  "Structure",
  "Operations",
  "Norms",
  "Safeguards",
  "Verification",
])

export type ImplementationFindingLevel = "error" | "info"
export type ImplementationFinding = {
  level: ImplementationFindingLevel
  code: string
  path: string
  message: string
}
export type ImplementationContractSpec = {
  id: string | null
  path: string
  digest: string
}
export type ImplementationContractPrompt = {
  path: string
  body_digest: string
}
export type ImplementationContractReasons = {
  sections: string[]
}
export type ImplementationContractPathItem = {
  section: ImplementationReasonSection
  line: number
  type: "path"
  direction: "read" | "write"
  path: string
  origin: string | null
  text: string
}
export type ImplementationContractConstraintItem = {
  section: ImplementationReasonSection
  line: number
  type: "constraint"
  classification: "required" | "suggested" | null
  text: string
  origin: string | null
  modality: ImplementationModality | null
  obligations: string[]
  criteria: string[]
}
export type ImplementationContractItem =
  | ImplementationContractPathItem
  | ImplementationContractConstraintItem
export type ImplementationContractSource = {
  path: string
  section: string
  line: number
}
export type ImplementationContractObligation = {
  id: string
  modality: ImplementationModality
  source: ImplementationContractSource
}
export type ImplementationContractCriterion = {
  id: string
  text_digest: string
}
export type ImplementationContractException = {
  kind: ImplementationExceptionKind
  authority: "human"
  approved_by: string
  reason: string
}
export type ImplementationContract = {
  schema_version: typeof SCHEMA_VERSION
  producer: {
    name: "implementation-contract"
    version: "1.0.0"
  }
  spec: ImplementationContractSpec
  prompt: ImplementationContractPrompt
  reasons: ImplementationContractReasons
  items: ImplementationContractItem[]
  obligations: ImplementationContractObligation[]
  criteria: ImplementationContractCriterion[]
  read_dependencies: string[]
  write_targets: string[]
  exceptions: ImplementationContractException[]
  semantic_equivalence: "unknown"
  contract_sha: string
}
export type ImplementationContractProjection = {
  ok: boolean
  findings: ImplementationFinding[]
  contract: ImplementationContract
}
export type ImplementationContractSnapshot = {
  files?: ReadonlyArray<unknown> | null
}
export type ImplementationContractOptions = {
  specText?: unknown
  specPath?: string
  promptText?: unknown
  promptPath?: string
  snapshot?: ImplementationContractSnapshot | null
  exceptions?: unknown
}

const MODALITY_RE = /\b(MUST NOT|MUST|SHOULD NOT|SHOULD|MAY)\b/
const MODALITY_RANK: Readonly<Record<ImplementationModality, number>> = Object.freeze({
  MAY: 1,
  SHOULD: 2,
  "SHOULD NOT": 2,
  MUST: 3,
  "MUST NOT": 3,
})
const DIGEST_HEX = /^[a-f0-9]{64}$/
const isObject = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value)
const nonEmpty = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0
const normalize = (value: unknown): string => String(value ?? "").replace(/\s+/g, " ").trim()
const sha256Hex = (text: unknown): string =>
  createHash("sha256").update(String(text ?? ""), "utf8").digest("hex")
const sha256Digest = (text: unknown): string => `sha256:${sha256Hex(text)}`
const normalizeDigest = (value: unknown): string | null => {
  const text = String(value ?? "").trim().toLowerCase()
  if (DIGEST_HEX.test(text)) return text
  if (/^sha256:[a-f0-9]{64}$/.test(text)) return text.slice(7)
  return null
}
const normalizePath = (value: unknown): string => String(value ?? "").trim().replace(/^\.\//, "")
const add = (
  findings: ImplementationFinding[],
  level: ImplementationFindingLevel,
  code: string,
  path: string,
  message: string,
): void => {
  findings.push({ level, code, path, message })
}

function isPathItem(item: ImplementationContractItem): item is ImplementationContractPathItem {
  return item.type === "path"
}

function isImplementationModality(value: unknown): value is ImplementationModality {
  return typeof value === "string" && MODALITIES.some((modality) => modality === value)
}

function isImplementationExceptionKind(value: unknown): value is ImplementationExceptionKind {
  return typeof value === "string" && EXCEPTIONS.some((kind) => kind === value)
}

function isImplementationReasonSection(value: unknown): value is ImplementationReasonSection {
  return typeof value === "string" && REASONS_SECTIONS.some((section) => section === value)
}

function bodyLines(text: unknown): { lines: string[]; start: number } {
  const lines = String(text ?? "").split(/\r?\n/)
  let start = 0
  if (lines[0]?.trim() === "---") {
    for (let i = 1; i < lines.length; i++) {
      if ((lines[i] ?? "").trim() === "---") {
        start = i + 1
        break
      }
    }
  }
  return { lines, start }
}

type ParsedPromptItem = { text: string; line: number }
type ParsedPromptSection = { name: string; line: number; items: ParsedPromptItem[] }
type ParsedPrompt = {
  data: Record<string, string | string[]>
  body: string
  sections: ParsedPromptSection[]
}

function parsePromptItems(promptText: unknown): ParsedPrompt {
  const parsed = parseFrontmatter(promptText)
  if (parsed.error) throw new Error(`prompt: ${parsed.error}`)
  const { lines, start } = bodyLines(promptText)
  const sections: ParsedPromptSection[] = []
  let current: ParsedPromptSection | null = null
  let currentItem: ParsedPromptItem | null = null
  const flushItem = (): void => {
    if (currentItem && current) current.items.push(currentItem)
    currentItem = null
  }
  for (let i = start; i < lines.length; i++) {
    const raw = lines[i] ?? ""
    const number = i + 1
    const heading = raw.match(/^##\s+(.+?)\s*$/)
    if (heading) {
      flushItem()
      current = { name: (heading[1] ?? "").trim(), line: number, items: [] }
      sections.push(current)
      continue
    }
    if (!current) continue
    const bullet = raw.match(/^\s*[-*]\s+(.*)$/)
    if (bullet) {
      flushItem()
      currentItem = { text: bullet[1] ?? "", line: number }
    } else if (currentItem && raw.trim() && /^\s+/.test(raw)) {
      currentItem.text += ` ${raw.trim()}`
    } else if (raw.trim() === "") {
      flushItem()
    }
  }
  flushItem()
  return { data: parsed.data, body: parsed.body, sections }
}

function parseItems(
  sections: ParsedPromptSection[],
  findings: ImplementationFinding[],
): ImplementationContractItem[] {
  const items: ImplementationContractItem[] = []
  for (const section of sections) {
    const sectionName = section.name
    if (!isImplementationReasonSection(sectionName)) continue
    for (const rawItem of section.items) {
      const text = normalize(rawItem.text)
      const marker = text.match(/^\[(required|suggested|write|read)\]\s*(.*)$/i)
      const label = marker ? (marker[1] ?? "").toLowerCase() : null
      const rest = marker ? (marker[2] ?? "").trim() : text
      const pathMatch = rest.match(/`([^`]+)`/) ?? rest.match(/^([^\s(]+)/)
      const originMatch = rest.match(/\(source:\s*([^)]+)\)/i) ?? rest.match(/\bsource:\s*([^;]+)/i)
      const origin = originMatch ? normalize(originMatch[1] ?? "") : null
      const obligations = [
        ...new Set([...rest.matchAll(/\b(OB-\d+)\b/g)].map((match) => match[1] ?? "")),
      ]
      const criteria = [
        ...new Set([...rest.matchAll(/\b(AC-\d+)\b/g)].map((match) => match[1] ?? "")),
      ]
      const rawModality = rest.match(MODALITY_RE)?.[1] ?? null
      const modality = isImplementationModality(rawModality) ? rawModality : null
      if (label === "write" || label === "read") {
        const path = normalizePath(pathMatch?.[1] ?? "")
        if (!path) {
          add(
            findings,
            "error",
            "missing-path",
            `${sectionName}:${rawItem.line}`,
            `${label} item needs an exact path`,
          )
        }
        items.push({
          section: sectionName,
          line: rawItem.line,
          type: "path",
          direction: label,
          path,
          origin,
          text,
        })
        continue
      }
      const classification: "required" | "suggested" | null =
        label === "required" || label === "suggested" ? label : null
      if (!classification) {
        add(
          findings,
          "error",
          "missing-classification",
          `${sectionName}:${rawItem.line}`,
          "bullet needs [required] or [suggested] classification",
        )
      }
      if (!origin && obligations.length === 0 && criteria.length === 0) {
        add(
          findings,
          "error",
          "missing-origin",
          `${sectionName}:${rawItem.line}`,
          "constraint needs (source: ...) or an OB/AC reference",
        )
      }
      items.push({
        section: sectionName,
        line: rawItem.line,
        type: "constraint",
        classification,
        text: rest,
        origin,
        modality,
        obligations,
        criteria,
      })
    }
  }
  return items
}

function parseExceptions(
  exceptions: unknown,
  findings: ImplementationFinding[],
): ImplementationContractException[] {
  if (exceptions === undefined) return []
  if (!Array.isArray(exceptions)) {
    add(findings, "error", "invalid-exception", "exceptions", "exceptions must be an array")
    return []
  }
  const valid: ImplementationContractException[] = []
  exceptions.forEach((exception: unknown, index: number) => {
    const path = `exceptions[${index}]`
    if (!isObject(exception)) {
      add(findings, "error", "invalid-exception", path, "exception must be an object")
      return
    }
    const kind = exception.kind
    if (!isImplementationExceptionKind(kind)) {
      add(findings, "error", "invalid-exception", path, `unknown exception kind ${String(kind)}`)
      return
    }
    if (
      exception.authority !== "human" ||
      !nonEmpty(exception.approved_by) ||
      !nonEmpty(exception.reason)
    ) {
      add(
        findings,
        "error",
        "unauthorized-exception",
        path,
        "exception requires human authority, approved_by and reason",
      )
      return
    }
    valid.push({
      kind,
      authority: "human",
      approved_by: normalize(exception.approved_by),
      reason: normalize(exception.reason),
    })
  })
  return valid
}

/**
 * Project and validate one implementation prompt against its ready spec.
 * Pure: no filesystem, writes, network, clock or model.
 */
export function projectImplementationContract({
  specText,
  specPath = "spec",
  promptText,
  promptPath = "prompt",
  snapshot = {},
  exceptions = [],
}: ImplementationContractOptions = {}): ImplementationContractProjection {
  const findings: ImplementationFinding[] = []
  if (!nonEmpty(specText)) throw new Error("implementation contract needs specText")
  if (!nonEmpty(promptText)) throw new Error("implementation contract needs promptText")
  const specContract = projectSpecContract(specText, { path: specPath })
  const specFrontmatter = parseFrontmatter(specText).data
  const specFiles = asListForCorpus(specFrontmatter.files).map(normalizePath)
  const specDigest = specContract.spec.digest
  const specHex = normalizeDigest(specDigest)
  const promptParsed = parsePromptItems(promptText)
  const promptData = promptParsed.data
  const sections = new Map(promptParsed.sections.map((section) => [section.name, section]))
  for (const name of REASONS_SECTIONS) {
    if (!sections.has(name)) {
      add(
        findings,
        "error",
        "missing-section",
        `prompt.${name}`,
        `prompt is missing REASONS section ${name}`,
      )
    }
  }
  const items = parseItems(promptParsed.sections, findings)
  const validExceptions = parseExceptions(exceptions, findings)
  const snapshotFiles = new Set((snapshot?.files ?? []).map(normalizePath))

  const specObligations = new Map(
    specContract.obligations.map((obligation) => [obligation.id, obligation]),
  )
  const specCriteria = new Map(specContract.criteria.map((criterion) => [criterion.id, criterion]))
  const seenObligations = new Set<string>()
  const verifiedCriteria = new Set<string>()

  for (const item of items) {
    const pathLabel = `${item.section}:${item.line}`
    if (item.type === "path") {
      if (!item.path) continue
      if (item.path.startsWith("/") || item.path.split("/").includes("..")) {
        add(
          findings,
          "error",
          "path-escape",
          pathLabel,
          `path ${item.path} must stay inside the repository`,
        )
        continue
      }
      if (item.path.endsWith("/") || /[*?\[\]]/.test(item.path)) {
        add(
          findings,
          "error",
          "directory-or-glob-scope",
          pathLabel,
          `path ${item.path} must be one exact file path`,
        )
        continue
      }
      if (item.direction === "write" && !specFiles.includes(item.path)) {
        add(
          findings,
          "error",
          "out-of-scope-write",
          pathLabel,
          `write target ${item.path} is not in the spec files: list`,
        )
      }
      if (item.direction === "read" && !snapshotFiles.has(item.path)) {
        add(
          findings,
          "error",
          "missing-read-dependency",
          pathLabel,
          `read dependency ${item.path} does not exist in the snapshot`,
        )
      }
      continue
    }

    for (const criterionId of item.criteria) {
      if (!specCriteria.has(criterionId)) {
        add(
          findings,
          "error",
          "unknown-criterion",
          pathLabel,
          `unknown criterion ${criterionId}`,
        )
      }
    }
    if (item.section === "Verification") {
      for (const criterionId of item.criteria) verifiedCriteria.add(criterionId)
    }
    const expectedClass = (modality: ImplementationModality): "required" | "suggested" =>
      modality === "MUST" || modality === "MUST NOT" ? "required" : "suggested"
    for (const obligationId of item.obligations) {
      const obligation = specObligations.get(obligationId)
      if (!obligation) {
        add(findings, "error", "unknown-obligation", pathLabel, `unknown obligation ${obligationId}`)
        continue
      }
      seenObligations.add(obligationId)
      if (item.classification !== expectedClass(obligation.modality)) {
        if (expectedClass(obligation.modality) === "suggested") {
          add(
            findings,
            "error",
            "promoted-suggestion",
            pathLabel,
            `${obligationId} is a preference but is marked ${item.classification}`,
          )
        } else {
          add(
            findings,
            "error",
            "weakened-obligation",
            pathLabel,
            `${obligationId} is mandatory but is marked ${item.classification}`,
          )
        }
      }
      if (!item.modality) {
        add(
          findings,
          "error",
          "modality-changed",
          pathLabel,
          `${obligationId} needs its ${obligation.modality} modality`,
        )
      } else if (item.modality !== obligation.modality) {
        const specRank = MODALITY_RANK[obligation.modality]
        const promptRank = MODALITY_RANK[item.modality]
        let code = "modality-changed"
        if (specRank > promptRank) code = "weakened-obligation"
        else if (specRank < promptRank) code = "strengthened-obligation"
        else if (
          (obligation.modality === "MUST" && item.modality === "MUST NOT") ||
          (obligation.modality === "MUST NOT" && item.modality === "MUST")
        ) {
          code = "changed-prohibition"
        }
        add(
          findings,
          "error",
          code,
          pathLabel,
          `${obligationId} changes ${obligation.modality} to ${item.modality}`,
        )
      }
    }
    if (
      item.classification === "required" &&
      (item.modality === "SHOULD" || item.modality === "SHOULD NOT" || item.modality === "MAY")
    ) {
      add(
        findings,
        "error",
        "promoted-suggestion",
        pathLabel,
        `preference modality ${item.modality} cannot be marked required`,
      )
    }
    if (
      item.classification === "suggested" &&
      (item.modality === "MUST" || item.modality === "MUST NOT") &&
      item.obligations.length === 0
    ) {
      add(
        findings,
        "error",
        "weakened-obligation",
        pathLabel,
        `mandatory modality ${item.modality} cannot be marked suggested`,
      )
    }
  }

  for (const obligationId of specObligations.keys()) {
    if (!seenObligations.has(obligationId)) {
      add(
        findings,
        "error",
        "missing-obligation",
        "prompt.items",
        `spec obligation ${obligationId} is missing from the prompt`,
      )
    }
  }
  const waivedKinds = new Set(
    validExceptions
      .filter((item) => item.kind === "documentation_only" || item.kind === "spike")
      .map((item) => item.kind),
  )
  const missingCriteria = [...specCriteria.keys()].filter((id) => !verifiedCriteria.has(id))
  if (missingCriteria.length && waivedKinds.size === 0) {
    add(
      findings,
      "error",
      "missing-ac-verification",
      "prompt.Verification",
      `missing Verification entries for ${missingCriteria.join(", ")}`,
    )
  } else if (missingCriteria.length) {
    add(
      findings,
      "info",
      "exception-applied",
      "prompt.Verification",
      `${missingCriteria.join(", ")} waived by authorized ${[...waivedKinds].join("+")} exception`,
    )
  }

  const promptBodyDigest = sha256Digest(promptParsed.body)
  const readDependencies = [
    ...new Set(
      items.filter(isPathItem).filter((item) => item.direction === "read").map((item) => item.path),
    ),
  ]
  const writeTargets = [
    ...new Set(
      items.filter(isPathItem).filter((item) => item.direction === "write").map((item) => item.path),
    ),
  ]
  const contractBase: Omit<ImplementationContract, "contract_sha"> = {
    schema_version: SCHEMA_VERSION,
    producer: { ...PRODUCER },
    spec: {
      id: specContract.spec.id,
      path: specPath,
      digest: specDigest,
    },
    prompt: {
      path: promptPath,
      body_digest: promptBodyDigest,
    },
    reasons: { sections: [...sections.keys()] },
    items,
    obligations: [...specObligations.values()].map((obligation) => ({
      id: obligation.id,
      modality: obligation.modality,
      source: obligation.source,
    })),
    criteria: [...specCriteria.values()].map((criterion) => ({
      id: criterion.id,
      text_digest: criterion.text_digest,
    })),
    read_dependencies: readDependencies,
    write_targets: writeTargets,
    exceptions: validExceptions,
    semantic_equivalence: "unknown",
  }
  const contractSha = sha256Hex(
    canonical({
      ...contractBase,
      spec: { id: contractBase.spec.id, digest: contractBase.spec.digest },
      prompt: { body_digest: contractBase.prompt.body_digest },
      obligations: contractBase.obligations.map((obligation) => ({
        id: obligation.id,
        modality: obligation.modality,
        source: {
          section: obligation.source.section,
          line: obligation.source.line,
        },
      })),
      items: contractBase.items.map((item) =>
        item.type === "path"
          ? {
              section: item.section,
              type: item.type,
              direction: item.direction,
              path: item.path,
              origin: item.origin,
              text: item.text,
            }
          : {
              section: item.section,
              type: item.type,
              classification: item.classification,
              text: item.text,
              origin: item.origin,
              modality: item.modality,
              obligations: item.obligations,
              criteria: item.criteria,
            },
      ),
    }),
  )
  const promptSpecRaw = promptData.spec
  const promptSpecId = nonEmpty(promptSpecRaw) ? promptSpecRaw.trim() : null
  const promptSpecSha = normalizeDigest(promptData.spec_sha)
  if (!promptSpecId || promptSpecId !== specContract.spec.id || promptSpecSha !== specHex) {
    add(
      findings,
      "error",
      "stale-spec",
      "prompt.frontmatter",
      "prompt spec/spec_sha does not match this spec digest",
    )
  }
  const promptContractSha = normalizeDigest(promptData.contract_sha)
  if (!promptContractSha) {
    add(
      findings,
      "error",
      "missing-contract-sha",
      "prompt.frontmatter",
      "prompt frontmatter needs contract_sha",
    )
  } else if (promptContractSha !== contractSha) {
    add(
      findings,
      "error",
      "contract-digest-mismatch",
      "prompt.frontmatter",
      "contract_sha does not match the projected contract",
    )
  }
  const contract: ImplementationContract = { ...contractBase, contract_sha: contractSha }
  return { ok: !findings.some((finding) => finding.level === "error"), findings, contract }
}

export const validateImplementationPrompt = projectImplementationContract

export function stampContractSha(
  promptText: string,
  options: ImplementationContractOptions = {},
): string {
  const result = projectImplementationContract({ ...options, promptText })
  const match = String(promptText).match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!match) throw new Error("prompt requires YAML frontmatter")
  const line = `contract_sha: ${result.contract.contract_sha}`
  let frontmatter = match[1] ?? ""
  if (/^contract_sha:\s*.*$/m.test(frontmatter)) {
    frontmatter = frontmatter.replace(/^contract_sha:\s*.*$/m, line)
  } else {
    frontmatter = `${frontmatter}\n${line}`
  }
  const whole = match[0] ?? ""
  const matchIndex = match.index ?? 0
  return `${promptText.slice(0, match.index)}---\n${frontmatter}\n---${promptText.slice(matchIndex + whole.length)}`
}

type RenderableContract = {
  schema_version: unknown
  spec: { id: unknown; digest: unknown }
  prompt: { body_digest: unknown }
  semantic_equivalence: unknown
  contract_sha: unknown
}
type RenderableContractResult = {
  ok: boolean
  findings: ImplementationFinding[]
  contract: RenderableContract
}

function isRenderableContractResult(value: unknown): value is RenderableContractResult {
  if (!isObject(value)) return false
  const contract = value.contract
  return isObject(contract) && contract.schema_version === SCHEMA_VERSION
}

export function renderImplementationContract(result: unknown): string {
  if (!isRenderableContractResult(result)) {
    throw new Error("renderImplementationContract requires a versioned contract result")
  }
  const lines = [
    `ImplementationContract ${result.contract.spec.id} — ${result.ok ? "OK" : "FINDINGS"}`,
    `spec: ${result.contract.spec.digest} | prompt: ${result.contract.prompt.body_digest}`,
    `contract_sha: ${result.contract.contract_sha} | semantic_equivalence: ${result.contract.semantic_equivalence}`,
  ]
  for (const finding of result.findings) {
    lines.push(`[${finding.level}] ${finding.code} ${finding.path} — ${finding.message}`)
  }
  if (result.findings.length === 0) lines.push("no findings")
  return `${lines.join("\n")}\n`
}
