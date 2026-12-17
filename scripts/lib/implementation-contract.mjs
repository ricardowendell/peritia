// implementation-contract.mjs — deterministic implementation prompt/contract
// validator (SPEC-0144 / #39). Markdown/REASONS remain authoritative; this
// module is pure, read-only and never claims semantic equivalence.

import { createHash } from "node:crypto"
import { canonical } from "./evidence-contract.mjs"
import { asListForCorpus, parseFrontmatter } from "../../src/kernel/contracts/markdown.ts"
import { projectSpecContract } from "./spec-contract.mjs"

export const SCHEMA_VERSION = "1.0.0"
export const PRODUCER = Object.freeze({ name: "implementation-contract", version: "1.0.0" })
export const EXCEPTIONS = Object.freeze(["documentation_only", "spike", "legacy_characterization", "behavioral_refactor"])
export const REASONS_SECTIONS = Object.freeze([
  "Requirements",
  "Entities",
  "Approach",
  "Structure",
  "Operations",
  "Norms",
  "Safeguards",
  "Verification",
])
export const MODALITIES = Object.freeze(["MUST NOT", "MUST", "SHOULD NOT", "SHOULD", "MAY"])

const MODALITY_RE = /\b(MUST NOT|MUST|SHOULD NOT|SHOULD|MAY)\b/
const MODALITY_RANK = Object.freeze({ MAY: 1, SHOULD: 2, "SHOULD NOT": 2, MUST: 3, "MUST NOT": 3 })
const DIGEST_HEX = /^[a-f0-9]{64}$/
const isObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value)
const nonEmpty = (value) => typeof value === "string" && value.trim().length > 0
const normalize = (value) => String(value ?? "").replace(/\s+/g, " ").trim()
const sha256Hex = (text) => createHash("sha256").update(String(text ?? ""), "utf8").digest("hex")
const sha256Digest = (text) => `sha256:${sha256Hex(text)}`
const normalizeDigest = (value) => {
  const text = String(value ?? "").trim().toLowerCase()
  if (DIGEST_HEX.test(text)) return text
  if (/^sha256:[a-f0-9]{64}$/.test(text)) return text.slice(7)
  return null
}
const normalizePath = (value) => String(value ?? "").trim().replace(/^\.\//, "")
const add = (findings, level, code, path, message) => findings.push({ level, code, path, message })

function bodyLines(text) {
  const lines = String(text ?? "").split(/\r?\n/)
  let start = 0
  if (lines[0]?.trim() === "---") {
    for (let i = 1; i < lines.length; i++) {
      if (lines[i].trim() === "---") {
        start = i + 1
        break
      }
    }
  }
  return { lines, start }
}

function parsePromptItems(promptText) {
  const parsed = parseFrontmatter(promptText)
  if (parsed.error) throw new Error(`prompt: ${parsed.error}`)
  const { lines, start } = bodyLines(promptText)
  const sections = []
  let current = null
  let currentItem = null
  const flushItem = () => {
    if (currentItem && current) current.items.push(currentItem)
    currentItem = null
  }
  for (let i = start; i < lines.length; i++) {
    const raw = lines[i]
    const number = i + 1
    const heading = raw.match(/^##\s+(.+?)\s*$/)
    if (heading) {
      flushItem()
      current = { name: heading[1].trim(), line: number, items: [] }
      sections.push(current)
      continue
    }
    if (!current) continue
    const bullet = raw.match(/^\s*[-*]\s+(.*)$/)
    if (bullet) {
      flushItem()
      currentItem = { text: bullet[1], line: number }
    } else if (currentItem && raw.trim() && /^\s+/.test(raw)) {
      currentItem.text += ` ${raw.trim()}`
    } else if (raw.trim() === "") {
      flushItem()
    }
  }
  flushItem()
  return { data: parsed.data, body: parsed.body, sections }
}

function parseItems(sections, findings) {
  const items = []
  for (const section of sections) {
    if (!REASONS_SECTIONS.includes(section.name)) continue
    for (const rawItem of section.items) {
      const text = normalize(rawItem.text)
      const marker = text.match(/^\[(required|suggested|write|read)\]\s*(.*)$/i)
      const label = marker ? marker[1].toLowerCase() : null
      const rest = marker ? marker[2].trim() : text
      const pathMatch = rest.match(/`([^`]+)`/) ?? rest.match(/^([^\s(]+)/)
      const originMatch = rest.match(/\(source:\s*([^)]+)\)/i) ?? rest.match(/\bsource:\s*([^;]+)/i)
      const origin = originMatch ? normalize(originMatch[1]) : null
      const obligations = [...new Set([...rest.matchAll(/\b(OB-\d+)\b/g)].map((match) => match[1]))]
      const criteria = [...new Set([...rest.matchAll(/\b(AC-\d+)\b/g)].map((match) => match[1]))]
      const modality = rest.match(MODALITY_RE)?.[1] ?? null
      if (label === "write" || label === "read") {
        const path = normalizePath(pathMatch?.[1] ?? "")
        if (!path) add(findings, "error", "missing-path", `${section.name}:${rawItem.line}`, `${label} item needs an exact path`)
        items.push({
          section: section.name,
          line: rawItem.line,
          type: "path",
          direction: label,
          path,
          origin,
          text,
        })
        continue
      }
      const classification = label === "required" || label === "suggested" ? label : null
      if (!classification) {
        add(findings, "error", "missing-classification", `${section.name}:${rawItem.line}`, "bullet needs [required] or [suggested] classification")
      }
      if (!origin && obligations.length === 0 && criteria.length === 0) {
        add(findings, "error", "missing-origin", `${section.name}:${rawItem.line}`, "constraint needs (source: ...) or an OB/AC reference")
      }
      items.push({
        section: section.name,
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

function parseExceptions(exceptions, findings) {
  if (exceptions === undefined) return []
  if (!Array.isArray(exceptions)) {
    add(findings, "error", "invalid-exception", "exceptions", "exceptions must be an array")
    return []
  }
  const valid = []
  exceptions.forEach((exception, index) => {
    const path = `exceptions[${index}]`
    if (!isObject(exception)) {
      add(findings, "error", "invalid-exception", path, "exception must be an object")
      return
    }
    if (!EXCEPTIONS.includes(exception.kind)) {
      add(findings, "error", "invalid-exception", path, `unknown exception kind ${String(exception.kind)}`)
      return
    }
    if (exception.authority !== "human" || !nonEmpty(exception.approved_by) || !nonEmpty(exception.reason)) {
      add(findings, "error", "unauthorized-exception", path, "exception requires human authority, approved_by and reason")
      return
    }
    valid.push({
      kind: exception.kind,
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
} = {}) {
  const findings = []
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
    if (!sections.has(name)) add(findings, "error", "missing-section", `prompt.${name}`, `prompt is missing REASONS section ${name}`)
  }
  const items = parseItems(promptParsed.sections, findings)
  const validExceptions = parseExceptions(exceptions, findings)
  const snapshotFiles = new Set((snapshot?.files ?? []).map(normalizePath))

  const specObligations = new Map(specContract.obligations.map((obligation) => [obligation.id, obligation]))
  const specCriteria = new Map(specContract.criteria.map((criterion) => [criterion.id, criterion]))
  const seenObligations = new Set()
  const verifiedCriteria = new Set()

  for (const item of items) {
    const pathLabel = `${item.section}:${item.line}`
    if (item.type === "path") {
      if (!item.path) continue
      if (item.path.startsWith("/") || item.path.split("/").includes("..")) {
        add(findings, "error", "path-escape", pathLabel, `path ${item.path} must stay inside the repository`)
        continue
      }
      if (item.path.endsWith("/") || /[*?\[\]]/.test(item.path)) {
        add(findings, "error", "directory-or-glob-scope", pathLabel, `path ${item.path} must be one exact file path`)
        continue
      }
      if (item.direction === "write" && !specFiles.includes(item.path)) {
        add(findings, "error", "out-of-scope-write", pathLabel, `write target ${item.path} is not in the spec files: list`)
      }
      if (item.direction === "read" && !snapshotFiles.has(item.path)) {
        add(findings, "error", "missing-read-dependency", pathLabel, `read dependency ${item.path} does not exist in the snapshot`)
      }
      continue
    }

    for (const criterionId of item.criteria) {
      if (!specCriteria.has(criterionId)) add(findings, "error", "unknown-criterion", pathLabel, `unknown criterion ${criterionId}`)
    }
    if (item.section === "Verification") {
      for (const criterionId of item.criteria) verifiedCriteria.add(criterionId)
    }
    const expectedClass = (modality) => (modality === "MUST" || modality === "MUST NOT" ? "required" : "suggested")
    for (const obligationId of item.obligations) {
      const obligation = specObligations.get(obligationId)
      if (!obligation) {
        add(findings, "error", "unknown-obligation", pathLabel, `unknown obligation ${obligationId}`)
        continue
      }
      seenObligations.add(obligationId)
      if (item.classification !== expectedClass(obligation.modality)) {
        if (expectedClass(obligation.modality) === "suggested") {
          add(findings, "error", "promoted-suggestion", pathLabel, `${obligationId} is a preference but is marked ${item.classification}`)
        } else {
          add(findings, "error", "weakened-obligation", pathLabel, `${obligationId} is mandatory but is marked ${item.classification}`)
        }
      }
      if (!item.modality) {
        add(findings, "error", "modality-changed", pathLabel, `${obligationId} needs its ${obligation.modality} modality`)
      } else if (item.modality !== obligation.modality) {
        const specRank = MODALITY_RANK[obligation.modality]
        const promptRank = MODALITY_RANK[item.modality]
        let code = "modality-changed"
        if (specRank > promptRank) code = "weakened-obligation"
        else if (specRank < promptRank) code = "strengthened-obligation"
        else if (obligation.modality === "MUST" && item.modality === "MUST NOT" || obligation.modality === "MUST NOT" && item.modality === "MUST") code = "changed-prohibition"
        add(findings, "error", code, pathLabel, `${obligationId} changes ${obligation.modality} to ${item.modality}`)
      }
    }
    if (item.classification === "required" && (item.modality === "SHOULD" || item.modality === "SHOULD NOT" || item.modality === "MAY")) {
      add(findings, "error", "promoted-suggestion", pathLabel, `preference modality ${item.modality} cannot be marked required`)
    }
    if (item.classification === "suggested" && (item.modality === "MUST" || item.modality === "MUST NOT") && item.obligations.length === 0) {
      add(findings, "error", "weakened-obligation", pathLabel, `mandatory modality ${item.modality} cannot be marked suggested`)
    }
  }

  for (const obligationId of specObligations.keys()) {
    if (!seenObligations.has(obligationId)) add(findings, "error", "missing-obligation", "prompt.items", `spec obligation ${obligationId} is missing from the prompt`)
  }
  const waivedKinds = new Set(validExceptions.filter((item) => item.kind === "documentation_only" || item.kind === "spike").map((item) => item.kind))
  const missingCriteria = [...specCriteria.keys()].filter((id) => !verifiedCriteria.has(id))
  if (missingCriteria.length && waivedKinds.size === 0) {
    add(findings, "error", "missing-ac-verification", "prompt.Verification", `missing Verification entries for ${missingCriteria.join(", ")}`)
  } else if (missingCriteria.length) {
    add(findings, "info", "exception-applied", "prompt.Verification", `${missingCriteria.join(", ")} waived by authorized ${[...waivedKinds].join("+")} exception`)
  }

  const promptBodyDigest = sha256Digest(promptParsed.body)
  const readDependencies = [...new Set(items.filter((item) => item.type === "path" && item.direction === "read").map((item) => item.path))]
  const writeTargets = [...new Set(items.filter((item) => item.type === "path" && item.direction === "write").map((item) => item.path))]
  const contractBase = {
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
    criteria: [...specCriteria.values()].map((criterion) => ({ id: criterion.id, text_digest: criterion.text_digest })),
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
      obligations: contractBase.obligations.map((obligation) => {
        const { path, ...source } = obligation.source
        return { ...obligation, source }
      }),
      items: contractBase.items.map((item) => {
        const { line, ...rest } = item
        return rest
      }),
    }),
  )
  const promptSpecId = nonEmpty(promptData.spec) ? promptData.spec.trim() : null
  const promptSpecSha = normalizeDigest(promptData.spec_sha)
  if (!promptSpecId || promptSpecId !== specContract.spec.id || promptSpecSha !== specHex) {
    add(findings, "error", "stale-spec", "prompt.frontmatter", "prompt spec/spec_sha does not match this spec digest")
  }
  const promptContractSha = normalizeDigest(promptData.contract_sha)
  if (!promptContractSha) {
    add(findings, "error", "missing-contract-sha", "prompt.frontmatter", "prompt frontmatter needs contract_sha")
  } else if (promptContractSha !== contractSha) {
    add(findings, "error", "contract-digest-mismatch", "prompt.frontmatter", "contract_sha does not match the projected contract")
  }
  const contract = { ...contractBase, contract_sha: contractSha }
  return { ok: !findings.some((finding) => finding.level === "error"), findings, contract }
}

export const validateImplementationPrompt = projectImplementationContract

export function stampContractSha(promptText, options = {}) {
  const result = projectImplementationContract({ ...options, promptText })
  const match = String(promptText).match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!match) throw new Error("prompt requires YAML frontmatter")
  const line = `contract_sha: ${result.contract.contract_sha}`
  let frontmatter = match[1]
  if (/^contract_sha:\s*.*$/m.test(frontmatter)) {
    frontmatter = frontmatter.replace(/^contract_sha:\s*.*$/m, line)
  } else {
    frontmatter = `${frontmatter}\n${line}`
  }
  return `${promptText.slice(0, match.index)}---\n${frontmatter}\n---${promptText.slice(match.index + match[0].length)}`
}

export function renderImplementationContract(result) {
  if (!isObject(result) || !isObject(result.contract) || result.contract.schema_version !== SCHEMA_VERSION) {
    throw new Error("renderImplementationContract requires a versioned contract result")
  }
  const lines = [
    `ImplementationContract ${result.contract.spec.id} — ${result.ok ? "OK" : "FINDINGS"}`,
    `spec: ${result.contract.spec.digest} | prompt: ${result.contract.prompt.body_digest}`,
    `contract_sha: ${result.contract.contract_sha} | semantic_equivalence: ${result.contract.semantic_equivalence}`,
  ]
  for (const finding of result.findings) lines.push(`[${finding.level}] ${finding.code} ${finding.path} — ${finding.message}`)
  if (result.findings.length === 0) lines.push("no findings")
  return `${lines.join("\n")}\n`
}
