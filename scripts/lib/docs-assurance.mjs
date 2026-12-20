// docs-assurance.mjs — pure, deterministic documentation and diagram checks.
//
// No filesystem, process, network, clock, randomness or model access lives
// here: callers supply document text, diagram text and read/exists callbacks.
// The thin read-safe CLI `scripts/check-docs-assurance.mjs` feeds the real
// repository files into these helpers and never renders, fetches or executes
// a checked snippet.
//
// Scope: canonical docs named in SCOPED_DOCS plus the diagram registry and the
// SVG/Mermaid sources registered there. Historical specs, run records and
// published evidence pages stay provenance and are not swept.

import { AVAILABILITY_VALUES, resolveRelativeLink } from "./capability-transparency.mjs"

export { AVAILABILITY_VALUES }

export const REGISTRY_PATH = "docs/diagrams/README.md"

export const SCOPED_DOCS = Object.freeze([
  "README.md",
  "docs/architecture.md",
  "contracts/evidence/README.md",
  "docs/analysis/profiles/activation.md",
  "docs/diagrams/README.md",
  "docs/product/service-blueprint.md",
  "CONTRIBUTING.md",
])

export const HISTORICAL_EXEMPT = Object.freeze([
  "docs/specs/**",
  "runs/**",
  "docs/evals/**",
])

export const REGISTRY_STATUSES = Object.freeze(["current", "proposed"])

export const REGISTRY_REQUIRED_COLUMNS = Object.freeze([
  { key: "id", label: "ID" },
  { key: "title", label: "Title" },
  { key: "owner", label: "Owner" },
  { key: "source", label: "Source" },
  { key: "status", label: "Status" },
  { key: "model", label: "Underlying model / ADR / test / commit" },
  { key: "regeneration", label: "Regeneration / update" },
  { key: "reviewTrigger", label: "Review trigger" },
  { key: "accessibleText", label: "Accessible text" },
])

export const REQUIRED_DIAGRAM_IDS = Object.freeze(["D1", "D2", "D3", "D4", "D5", "D6", "D8", "BP"])

export const DOCUMENTED_AVAILABILITY_EXPECTATIONS = Object.freeze([
  {
    file: "docs/product/service-blueprint.md",
    contains: "| Discover | Resolve",
    expectedAvailability: "available",
  },
  {
    file: "docs/product/service-blueprint.md",
    contains: "| Engineer | Apply",
    expectedAvailability: "available",
  },
  {
    file: "docs/product/service-blueprint.md",
    contains: "| Assure | Produce",
    expectedAvailability: "available",
  },
  {
    file: "docs/product/service-blueprint.md",
    contains: "| Explore | Enable",
    expectedAvailability: "available",
  },
  {
    file: "docs/product/service-blueprint.md",
    contains: "| Improve | Improve",
    expectedAvailability: "available",
  },
])

export const OBSOLETE_DOC_COMMANDS = Object.freeze([
  { command: "npm run check:fast", replacement: "the documented canonical checks" },
  { command: "npm run docs", replacement: "npm run docs:check" },
])

const MERMAID_KINDS = new Set([
  "flowchart",
  "graph",
  "sequenceDiagram",
  "stateDiagram",
  "stateDiagram-v2",
  "classDiagram",
  "classDiagram-v2",
  "erDiagram",
  "journey",
  "gantt",
  "pie",
  "mindmap",
  "timeline",
  "quadrantChart",
  "gitGraph",
  "requirementDiagram",
  "C4Context",
  "C4Container",
  "C4Component",
  "C4Dynamic",
  "C4Deployment",
  "sankey-beta",
  "xychart-beta",
  "block-beta",
  "packet-beta",
  "architecture-beta",
])

const FLOW_DIRECTIONS = new Set(["TB", "TD", "BT", "RL", "LR"])

const finding = (rule, file, line, message, level = "error") => ({
  level,
  rule,
  file: String(file ?? "(unknown)"),
  line: Number.isInteger(line) && line > 0 ? line : 1,
  message,
})

function compareText(a, b) {
  return a < b ? -1 : a > b ? 1 : 0
}

function sortFindings(findings) {
  return findings
    .slice()
    .sort(
      (a, b) =>
        compareText(a.file, b.file) ||
        (a.line ?? 0) - (b.line ?? 0) ||
        compareText(a.rule, b.rule) ||
        compareText(a.message, b.message),
    )
}

function baseName(path) {
  return String(path ?? "").split("/").pop() ?? ""
}

function escapeRegExp(text) {
  return String(text).replace(/[.+^${}()|[\]\\]/g, "\\$&")
}

function safeDecode(value) {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

/** Parse Markdown fenced code blocks while preserving 1-based line numbers. */
export function parseMarkdownFences(markdown) {
  const lines = String(markdown ?? "").split(/\r?\n/)
  const fences = []
  const unclosed = []
  let open = null
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index]
    if (!open) {
      const match = line.match(/^[ \t]{0,3}(`{3,}|~{3,})(.*)$/)
      if (!match) continue
      open = {
        char: match[1][0],
        len: match[1].length,
        info: match[2].trim(),
        startLine: index + 1,
        bodyLines: [],
      }
      continue
    }
    const closeRe = new RegExp(`^[ \\t]{0,3}${escapeRegExp(open.char)}{${open.len},}[ \\t]*$`)
    if (closeRe.test(line)) {
      fences.push({
        info: open.info,
        startLine: open.startLine,
        endLine: index + 1,
        body: open.bodyLines.join("\n"),
        bodyStartLine: open.startLine + 1,
      })
      open = null
    } else {
      open.bodyLines.push(line)
    }
  }
  if (open) {
    unclosed.push({
      info: open.info,
      line: open.startLine,
      body: open.bodyLines.join("\n"),
    })
  }
  return { fences, unclosed }
}

function fenceMaskedLines(markdown) {
  const lines = String(markdown ?? "").split(/\r?\n/)
  const { fences, unclosed } = parseMarkdownFences(markdown)
  const blocked = new Set()
  for (const fence of fences) {
    for (let line = fence.startLine; line <= fence.endLine; line++) blocked.add(line)
  }
  if (unclosed.length > 0) {
    for (let line = unclosed[unclosed.length - 1].line; line <= lines.length; line++) blocked.add(line)
  }
  return lines.map((line, index) => (blocked.has(index + 1) ? "" : line))
}

/** Check unclosed Markdown code fences in supplied documents. */
export function checkMarkdownFences({ documents = [] } = {}) {
  const findings = []
  for (const document of documents) {
    const { unclosed } = parseMarkdownFences(document.text)
    for (const item of unclosed) {
      findings.push(
        finding(
          "code-fence-unclosed",
          document.path,
          item.line,
          `unclosed code fence opened with "${item.info || "(plain)"}"`,
        ),
      )
    }
  }
  return sortFindings(findings)
}

/** GitHub-compatible heading slug (lowercase, punctuation removed, spaces to hyphens). */
export function slugifyHeading(text) {
  return String(text ?? "")
    .replace(/<[^>]+>/g, "")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[`*~]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .trim()
    .replace(/\s+/g, "-")
}

/** Collect heading anchors (including GitHub duplicate suffixes) from Markdown. */
export function collectAnchors(markdown) {
  const anchors = new Set()
  const counts = new Map()
  for (const line of fenceMaskedLines(markdown)) {
    const match = line.match(/^#{1,6}\s+(.+?)\s*#*\s*$/)
    if (!match) continue
    const base = slugifyHeading(match[1])
    if (!base) continue
    const seen = counts.get(base) ?? 0
    const slug = seen === 0 ? base : `${base}-${seen}`
    counts.set(base, seen + 1)
    anchors.add(slug)
  }
  for (const line of fenceMaskedLines(markdown)) {
    for (const match of line.matchAll(/<a\b[^>]*\b(?:id|name)=["']([^"']+)["']/gi)) {
      anchors.add(match[1])
    }
  }
  return anchors
}

function cleanLinkTarget(raw) {
  let target = String(raw ?? "").trim()
  if (target.startsWith("<")) {
    const end = target.indexOf(">")
    if (end > 0) target = target.slice(1, end)
  } else {
    target = target.replace(/^<|>$/g, "").split(/\s+(?=["'])/)[0].trim()
  }
  return target.trim()
}

function extractLinks(markdown) {
  const links = []
  const lines = fenceMaskedLines(markdown).map((line) => line.replace(/`[^`\n]*`/g, (match) => " ".repeat(match.length)))
  lines.forEach((line, index) => {
    for (const match of line.matchAll(/!?\[([^\]]*)\]\(([^)]+)\)/g)) {
      links.push({
        line: index + 1,
        isImage: match[0].startsWith("!"),
        target: cleanLinkTarget(match[2]),
      })
    }
  })
  return links
}

function isExternalTarget(target) {
  return /^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("//")
}

/** Validate internal relative Markdown links, anchors and images. */
export function validateMarkdownLinks({
  documents = [],
  exists,
  isDirectory = () => false,
  readText,
} = {}) {
  const findings = []
  const externalLinks = []
  const docText = new Map(documents.map((document) => [document.path, document.text]))
  const getText = (path) => {
    if (docText.has(path)) return docText.get(path)
    if (typeof readText === "function") return readText(path)
    return null
  }
  const addBrokenAnchor = (file, line, target, anchor) => {
    findings.push(
      finding("broken-anchor", file, line, `anchor "#${anchor}" in "${target}" does not match a heading or explicit id`),
    )
  }
  for (const document of documents) {
    const file = document.path
    const selfAnchors = collectAnchors(document.text)
    for (const link of extractLinks(document.text)) {
      const target = link.target
      if (!target) continue
      if (isExternalTarget(target)) {
        externalLinks.push({
          file,
          line: link.line,
          target,
          kind: link.isImage ? "image" : "link",
          advisory: true,
        })
        continue
      }
      if (target.startsWith("#")) {
        const anchor = safeDecode(target.slice(1))
        if (anchor && !selfAnchors.has(anchor)) addBrokenAnchor(file, link.line, target, anchor)
        continue
      }
      const hashIndex = target.indexOf("#")
      let pathPart = hashIndex >= 0 ? target.slice(0, hashIndex) : target
      const fragment = hashIndex >= 0 ? safeDecode(target.slice(hashIndex + 1)) : ""
      const queryIndex = pathPart.indexOf("?")
      if (queryIndex >= 0) pathPart = pathPart.slice(0, queryIndex)
      pathPart = safeDecode(pathPart)
      if (!pathPart) continue
      let resolved
      if (pathPart.startsWith("/")) {
        resolved = pathPart.replace(/^\/+/, "")
        if (resolved.includes("..")) {
          findings.push(finding("link-outside-root", file, link.line, `link "${target}" escapes the repository root`))
          continue
        }
      } else {
        resolved = resolveRelativeLink(file, pathPart)
      }
      if (!resolved) continue
      resolved = resolved.replace(/^\.\//, "")
      if (resolved === ".." || resolved.startsWith("../")) {
        findings.push(finding("link-outside-root", file, link.line, `link "${target}" resolves outside the repository`))
        continue
      }
      if (typeof exists !== "function" || !exists(resolved)) {
        findings.push(
          finding(
            link.isImage ? "broken-image" : "broken-link",
            file,
            link.line,
            `${link.isImage ? "image" : "link"} "${target}" resolves to missing path ${resolved}`,
          ),
        )
        continue
      }
      if (!fragment || !/\.md$/i.test(resolved) || isDirectory(resolved)) continue
      const text = getText(resolved)
      if (typeof text !== "string") continue
      const anchors = collectAnchors(text)
      if (!anchors.has(fragment)) addBrokenAnchor(file, link.line, target, fragment)
    }
  }
  return { findings: sortFindings(findings), externalLinks }
}

function parseMermaidBlocksInDoc(path, text) {
  const findings = []
  const blocks = []
  const { fences } = parseMarkdownFences(text)
  for (const fence of fences) {
    const kindInfo = fence.info.split(/\s+/)[0]?.toLowerCase()
    if (kindInfo !== "mermaid") continue
    const rawLines = fence.body.split("\n")
    let id = null
    const content = []
    for (let index = 0; index < rawLines.length; index++) {
      const raw = rawLines[index].trim()
      if (!raw) continue
      const marker = raw.match(/^%%\s*diagram-id:\s*([A-Za-z0-9._-]+)\s*$/)
      if (marker) {
        if (id === null) id = marker[1]
        continue
      }
      if (raw.startsWith("%%")) continue
      content.push(raw)
    }
    if (content.length === 0) {
      findings.push(finding("mermaid-empty", path, fence.startLine, "Mermaid block has no meaningful content"))
      blocks.push({ file: path, line: fence.startLine, endLine: fence.endLine, id, kind: null, body: "" })
      continue
    }
    const first = content[0]
    const firstMatch = first.match(/^([A-Za-z][A-Za-z0-9-]*)(?:\s+(.*))?$/)
    const kind = firstMatch ? firstMatch[1] : null
    if (!kind || !MERMAID_KINDS.has(kind)) {
      findings.push(
        finding(
          "mermaid-unrecognized-kind",
          path,
          fence.startLine,
          `unrecognized Mermaid diagram kind "${kind ?? first.slice(0, 24)}"`,
        ),
      )
    } else if (kind === "flowchart" || kind === "graph") {
      const direction = (firstMatch[2] ?? "").trim().split(/\s+/)[0]
      if (!FLOW_DIRECTIONS.has(direction)) {
        findings.push(
          finding(
            "mermaid-missing-declaration",
            path,
            fence.startLine,
            `Mermaid ${kind} needs a direction (${[...FLOW_DIRECTIONS].join("|")})`,
          ),
        )
      }
    }
    if (content.length < 2) {
      findings.push(
        finding("mermaid-empty", path, fence.startLine, "Mermaid block has a declaration but no meaningful body"),
      )
    }
    blocks.push({
      file: path,
      line: fence.startLine,
      endLine: fence.endLine,
      id,
      kind,
      body: content.join("\n"),
    })
  }
  return { blocks, findings }
}

/** Structural Mermaid fence checks, canonical ID uniqueness and registry matching. */
export function checkMermaidBlocks({ documents = [], registry = [] } = {}) {
  const findings = []
  const blocks = []
  for (const document of documents) {
    const parsed = parseMermaidBlocksInDoc(document.path, document.text)
    findings.push(...parsed.findings)
    blocks.push(...parsed.blocks)
  }
  const registryById = new Map(registry.map((entry) => [entry.id, entry.source]))
  const seenIds = new Map()
  for (const block of blocks) {
    if (!block.id) continue
    if (seenIds.has(block.id)) {
      findings.push(
        finding(
          "mermaid-duplicate-id",
          block.file,
          block.line,
          `duplicate canonical diagram id ${block.id}; first declared at ${seenIds.get(block.id).file}:${seenIds.get(block.id).line}`,
        ),
      )
    } else {
      seenIds.set(block.id, block)
    }
    if (!registryById.has(block.id)) {
      findings.push(
        finding(
          "mermaid-unregistered-id",
          block.file,
          block.line,
          `canonical diagram id ${block.id} is not registered in ${REGISTRY_PATH}`,
        ),
      )
    } else if (registryById.get(block.id) !== block.file) {
      findings.push(
        finding(
          "mermaid-registry-source-mismatch",
          block.file,
          block.line,
          `diagram ${block.id} is declared in ${block.file}, but the registry names ${registryById.get(block.id)}`,
        ),
      )
    }
  }
  return { blocks, findings: sortFindings(findings) }
}

function decodeXmlEntities(value) {
  return String(value).replace(/&(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);/g, (match, entity) => {
    if (entity === "amp") return "&"
    if (entity === "lt") return "<"
    if (entity === "gt") return ">"
    if (entity === "quot") return '"'
    if (entity === "apos") return "'"
    if (entity.startsWith("#x")) return String.fromCodePoint(Number.parseInt(entity.slice(2), 16))
    return String.fromCodePoint(Number.parseInt(entity.slice(1), 10))
  })
}

function parseXml(path, text) {
  const findings = []
  const add = (rule, message, line = 1) => findings.push(finding(rule, path, line, message))
  const document = { tag: "#document", attrs: {}, children: [], text: "", line: 1 }
  const stack = [document]
  let index = 0
  let line = 1
  const length = text.length
  const advance = (from, to) => {
    for (let cursor = from; cursor < to; cursor++) if (text[cursor] === "\n") line++
  }
  while (index < length) {
    if (text[index] !== "<") {
      const next = text.indexOf("<", index)
      const end = next < 0 ? length : next
      const raw = text.slice(index, end)
      if (/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(raw)) {
        add("svg-malformed", 'unescaped "&" in text content', line)
      }
      const current = stack[stack.length - 1]
      if (current) current.text += decodeXmlEntities(raw)
      advance(index, end)
      index = end
      continue
    }
    if (text.startsWith("<!--", index)) {
      const end = text.indexOf("-->", index + 4)
      if (end < 0) {
        add("svg-malformed", "unterminated XML comment", line)
        break
      }
      advance(index, end + 3)
      index = end + 3
      continue
    }
    if (text.startsWith("<![CDATA[", index)) {
      const end = text.indexOf("]]>", index + 9)
      if (end < 0) {
        add("svg-malformed", "unterminated CDATA section", line)
        break
      }
      const current = stack[stack.length - 1]
      if (current) current.text += text.slice(index + 9, end)
      advance(index, end + 3)
      index = end + 3
      continue
    }
    if (text.startsWith("<?", index)) {
      const end = text.indexOf("?>", index + 2)
      if (end < 0) {
        add("svg-malformed", "unterminated processing instruction", line)
        break
      }
      advance(index, end + 2)
      index = end + 2
      continue
    }
    if (text.startsWith("<!", index)) {
      const end = text.indexOf(">", index + 2)
      if (end < 0) {
        add("svg-malformed", "unterminated declaration", line)
        break
      }
      const declaration = text.slice(index, end + 1)
      if (/^<!DOCTYPE/i.test(declaration)) {
        add("svg-external-ref", "DOCTYPE declarations are not allowed in SVG diagrams", line)
      }
      advance(index, end + 1)
      index = end + 1
      continue
    }
    let cursor = index + 1
    let quote = null
    while (cursor < length) {
      const char = text[cursor]
      if (quote) {
        if (char === quote) quote = null
      } else if (char === '"' || char === "'") {
        quote = char
      } else if (char === ">") {
        break
      }
      cursor++
    }
    if (cursor >= length) {
      add("svg-malformed", "unterminated XML tag", line)
      break
    }
    const tagLine = line
    const rawTag = text.slice(index + 1, cursor)
    advance(index, cursor + 1)
    index = cursor + 1
    if (rawTag.startsWith("/")) {
      const name = rawTag.slice(1).trim()
      if (!/^[A-Za-z_][\w:.-]*$/.test(name)) {
        add("svg-malformed", `invalid closing tag </${name}>`, tagLine)
        continue
      }
      const top = stack[stack.length - 1]
      if (!top || top.tag !== name) {
        add("svg-malformed", `mismatched closing tag </${name}>`, tagLine)
      } else {
        stack.pop()
      }
      continue
    }
    const tagMatch = rawTag.match(/^([A-Za-z_][\w:.-]*)([\s\S]*)$/)
    if (!tagMatch) {
      add("svg-malformed", `invalid tag <${rawTag.slice(0, 24)}>`, tagLine)
      continue
    }
    const name = tagMatch[1]
    let rest = tagMatch[2]
    let selfClosing = false
    if (/\/\s*$/.test(rest)) {
      selfClosing = true
      rest = rest.replace(/\/\s*$/, "")
    }
    const attrs = {}
    let restIndex = 0
    let malformed = false
    while (restIndex < rest.length) {
      while (restIndex < rest.length && /\s/.test(rest[restIndex])) restIndex++
      if (restIndex >= rest.length) break
      const attrMatch = rest.slice(restIndex).match(/^([A-Za-z_:][\w:.-]*)/)
      if (!attrMatch) {
        add("svg-malformed", `malformed attribute in <${name}>`, tagLine)
        malformed = true
        break
      }
      const attrName = attrMatch[1]
      restIndex += attrName.length
      while (restIndex < rest.length && /\s/.test(rest[restIndex])) restIndex++
      if (rest[restIndex] !== "=") {
        add("svg-malformed", `attribute "${attrName}" in <${name}> is missing "="`, tagLine)
        malformed = true
        break
      }
      restIndex++
      while (restIndex < rest.length && /\s/.test(rest[restIndex])) restIndex++
      const attrQuote = rest[restIndex]
      if (attrQuote !== '"' && attrQuote !== "'") {
        add("svg-malformed", `attribute "${attrName}" in <${name}> is not quoted`, tagLine)
        malformed = true
        break
      }
      restIndex++
      const attrEnd = rest.indexOf(attrQuote, restIndex)
      if (attrEnd < 0) {
        add("svg-malformed", `unterminated attribute "${attrName}" in <${name}>`, tagLine)
        malformed = true
        break
      }
      const value = decodeXmlEntities(rest.slice(restIndex, attrEnd))
      restIndex = attrEnd + 1
      if (Object.hasOwn(attrs, attrName)) {
        add("svg-malformed", `duplicate attribute "${attrName}" in <${name}>`, tagLine)
        malformed = true
      }
      attrs[attrName] = value
    }
    const node = { tag: name, attrs, children: [], text: "", line: tagLine }
    const parent = stack[stack.length - 1]
    parent.children.push(node)
    if (!malformed && !selfClosing) stack.push(node)
  }
  while (stack.length > 1) {
    const unclosed = stack.pop()
    add("svg-malformed", `unclosed tag <${unclosed.tag}>`, unclosed.line)
  }
  if (document.children.length > 1) {
    add(
      "svg-malformed",
      `SVG document has ${document.children.length} root elements; exactly one is allowed`,
      document.children[1].line,
    )
  }
  if (document.text.trim()) {
    add("svg-malformed", "unexpected text or content outside the root SVG element", 1)
  }
  return { document, findings }
}

function collectElements(node, output = []) {
  for (const child of node.children) {
    output.push(child)
    collectElements(child, output)
  }
  return output
}

function isValidViewBox(value) {
  const parts = String(value ?? "").trim().split(/[\s,]+/)
  if (parts.length !== 4) return false
  const numbers = parts.map((part) => Number(part))
  if (numbers.some((number) => !Number.isFinite(number))) return false
  return numbers[2] > 0 && numbers[3] > 0
}

/** Check SVG well-formedness, accessibility root/viewBox/title/desc and safety. */
export function validateSvg({ file = "diagram.svg", text = "" } = {}) {
  const { document, findings } = parseXml(file, String(text ?? ""))
  const add = (rule, message, line = 1) => findings.push(finding(rule, file, line, message))
  const elements = collectElements(document)
  if (elements.length === 0) {
    add("svg-malformed", "SVG document has no elements", 1)
    return sortFindings(findings)
  }
  const rootElement = elements.find((element) => element.tag.toLowerCase() === "svg")
  if (!rootElement) {
    add("svg-root", "root element must be <svg>", document.children[0]?.line ?? 1)
  } else {
    const viewBox = rootElement.attrs.viewBox
    if (viewBox === undefined) add("svg-missing-viewbox", "root <svg> must declare a viewBox", rootElement.line)
    else if (!isValidViewBox(viewBox)) {
      add("svg-invalid-viewbox", `viewBox "${viewBox}" must hold four numbers with positive width and height`, rootElement.line)
    }
    if (String(rootElement.attrs.role ?? "").toLowerCase() !== "img") {
      add("svg-missing-role", 'root <svg> must declare role="img"', rootElement.line)
    }
    if (!elements.some((element) => element.tag.toLowerCase() === "title" && element.text.trim())) {
      add("svg-missing-title", "SVG needs a non-empty <title>", rootElement.line)
    }
    if (!elements.some((element) => element.tag.toLowerCase() === "desc" && element.text.trim())) {
      add("svg-missing-desc", "SVG needs a non-empty <desc>", rootElement.line)
    }
  }
  const forbidden = new Set(["iframe", "object", "embed", "animate", "set", "audio", "video", "canvas"])
  for (const element of elements) {
    const tag = element.tag.toLowerCase()
    if (tag === "script") add("svg-script", "<script> elements are forbidden in SVG diagrams", element.line)
    if (tag === "foreignobject") {
      add("svg-foreign-object", "<foreignObject> elements are forbidden in SVG diagrams", element.line)
    }
    if (forbidden.has(tag)) {
      add("svg-forbidden-element", `<${element.tag}> elements are forbidden in SVG diagrams`, element.line)
    }
    if (tag === "style" && /@import|url\(\s*["']?(?!#)/i.test(element.text)) {
      add("svg-external-asset", "<style> may not import or embed an external asset", element.line)
    }
    for (const [attrName, rawValue] of Object.entries(element.attrs)) {
      const name = attrName.toLowerCase()
      const value = String(rawValue ?? "")
      if (/^on[a-z]/i.test(attrName)) {
        add("svg-event-handler", `event handler attribute "${attrName}" is forbidden`, element.line)
      }
      if (name === "xmlns" || name.startsWith("xmlns:")) continue
      const javascript = /javascript\s*:/i.test(value)
      if (javascript) add("svg-javascript", `javascript: URL in attribute "${attrName}" is forbidden`, element.line)
      if (name === "href" || name === "src" || name === "xlink:href") {
        const target = value.trim()
        if (!javascript) {
          if (/^data:/i.test(target)) {
            add("svg-data-uri", `data: URI in "${attrName}" is forbidden in SVG diagrams`, element.line)
          } else if (!target.startsWith("#")) {
            const remoteAsset = ["image", "use", "link", "feimage"].includes(tag)
            add(
              remoteAsset ? "svg-remote-asset" : "svg-external-ref",
              `external reference "${target}" in "${attrName}" is forbidden; use only same-document #fragment references`,
              element.line,
            )
          }
        }
      }
      if (name === "style" || /url\s*\(/i.test(value)) {
        if (/@import/i.test(value)) add("svg-external-asset", `@import in attribute "${attrName}" is forbidden`, element.line)
        for (const match of value.matchAll(/url\(\s*([^)]*)\s*\)/gi)) {
          const target = match[1].trim().replace(/^['"]|['"]$/g, "")
          if (!target || target.startsWith("#")) continue
          add("svg-external-asset", `external url(${target}) in attribute "${attrName}" is forbidden`, element.line)
        }
      }
    }
  }
  return sortFindings(findings)
}

function normalizeHeaderCell(value) {
  return String(value ?? "")
    .replace(/`/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\*\*|__/g, "")
    .replace(/\s+/g, " ")
    .replace(/\s*\/\s*/g, " / ")
    .trim()
    .toLowerCase()
}

function splitTableRow(line) {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim())
}

function isSeparatorRow(cells) {
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell))
}

function cellText(raw) {
  return String(raw ?? "")
    .replace(/`/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\*\*|__/g, "")
    .trim()
}

function cellPath(raw) {
  const match = String(raw ?? "").match(/`([^`]+)`/)
  return (match ? match[1] : cellText(raw)).trim()
}

/** Parse the Markdown registry table in docs/diagrams/README.md. */
export function parseDiagramRegistry(markdown, file = REGISTRY_PATH) {
  const findings = []
  const lines = String(markdown ?? "").split(/\r?\n/)
  let table = null
  for (let index = 0; index < lines.length; index++) {
    if (!/^\s*\|/.test(lines[index])) continue
    const start = index
    const rows = []
    while (index < lines.length && /^\s*\|/.test(lines[index])) {
      rows.push({ line: index + 1, cells: splitTableRow(lines[index]) })
      index++
    }
    index--
    if (rows.length === 0) continue
    const header = rows[0].cells.map(normalizeHeaderCell)
    if (header.includes("id") && header.includes("source")) {
      table = { start: start + 1, header, rows: rows.slice(1).filter((row) => !isSeparatorRow(row.cells)) }
      break
    }
  }
  if (!table) {
    findings.push(finding("registry-missing-table", file, 1, "diagram registry table was not found"))
    return { entries: [], findings: sortFindings(findings) }
  }
  const columnIndex = new Map()
  for (const column of REGISTRY_REQUIRED_COLUMNS) {
    const normalizedLabel = normalizeHeaderCell(column.label)
    const index = table.header.indexOf(normalizedLabel)
    if (index < 0) {
      findings.push(
        finding("registry-missing-column", file, table.start, `registry table is missing column "${column.label}"`),
      )
    } else {
      columnIndex.set(column.key, index)
    }
  }
  const entries = []
  for (const row of table.rows) {
    if (row.cells.every((cell) => !cell)) continue
    const valueAt = (key) => {
      const index = columnIndex.get(key)
      return index === undefined ? "" : (row.cells[index] ?? "")
    }
    entries.push({
      id: cellPath(valueAt("id")),
      title: cellText(valueAt("title")),
      owner: cellPath(valueAt("owner")),
      source: cellPath(valueAt("source")),
      status: cellText(valueAt("status")).toLowerCase(),
      model: cellText(valueAt("model")),
      regeneration: cellText(valueAt("regeneration")),
      reviewTrigger: cellText(valueAt("reviewTrigger")),
      accessibleText: cellPath(valueAt("accessibleText")),
      line: row.line,
    })
  }
  return { entries, findings: sortFindings(findings) }
}

/** Validate diagram registry metadata, uniqueness, sources, status and references. */
export function validateDiagramRegistry({
  registryMarkdown,
  registryPath = REGISTRY_PATH,
  exists,
  isDirectory = () => false,
  readText,
  documents = [],
  mermaidBlocks,
  requiredIds = REQUIRED_DIAGRAM_IDS,
} = {}) {
  const parsed = parseDiagramRegistry(registryMarkdown, registryPath)
  const findings = [...parsed.findings]
  const docText = new Map(documents.map((document) => [document.path, document.text]))
  const getText = (path) => {
    if (docText.has(path)) return docText.get(path)
    if (typeof exists === "function" && !exists(path)) return null
    if (typeof readText === "function") return readText(path)
    return null
  }
  const allBlocks =
    Array.isArray(mermaidBlocks)
      ? mermaidBlocks
      : documents.flatMap((document) => parseMermaidBlocksInDoc(document.path, document.text).blocks)
  const seenIds = new Set()
  for (const entry of parsed.entries) {
    const id = entry.id || "(missing-id)"
    const fields = [
      ["id", "ID", entry.id],
      ["title", "Title", entry.title],
      ["owner", "Owner", entry.owner],
      ["source", "Source", entry.source],
      ["status", "Status", entry.status],
      ["model", "Underlying model / ADR / test / commit", entry.model],
      ["regeneration", "Regeneration / update", entry.regeneration],
      ["reviewTrigger", "Review trigger", entry.reviewTrigger],
      ["accessibleText", "Accessible text", entry.accessibleText],
    ]
    for (const [key, label, value] of fields) {
      if (!String(value ?? "").trim()) {
        findings.push(
          finding("registry-missing-field", registryPath, entry.line, `diagram ${id} is missing required field "${label}" (${key})`),
        )
      }
    }
    if (entry.id) {
      if (seenIds.has(entry.id)) {
        findings.push(finding("registry-duplicate-id", registryPath, entry.line, `duplicate diagram id ${entry.id}`))
      }
      seenIds.add(entry.id)
    }
    if (entry.status && !REGISTRY_STATUSES.includes(entry.status)) {
      findings.push(
        finding(
          "registry-invalid-status",
          registryPath,
          entry.line,
          `diagram ${id} status "${entry.status}" must be one of ${REGISTRY_STATUSES.join(", ")}`,
        ),
      )
    }
    if (entry.source && typeof exists === "function" && !exists(entry.source)) {
      findings.push(
        finding("registry-missing-source", registryPath, entry.line, `diagram ${id} source does not exist: ${entry.source}`),
      )
    }
    if (entry.source && /\.md$/i.test(entry.source) && entry.id) {
      let sourceBlocks = allBlocks.filter((block) => block.file === entry.source && block.id === entry.id)
      if (sourceBlocks.length === 0) {
        const sourceText = getText(entry.source)
        if (typeof sourceText === "string") {
          sourceBlocks = parseMermaidBlocksInDoc(entry.source, sourceText).blocks.filter((block) => block.id === entry.id)
        }
      }
      if (sourceBlocks.length === 0) {
        findings.push(
          finding(
            "registry-mermaid-missing",
            registryPath,
            entry.line,
            `diagram ${id} has no registered Mermaid block "%% diagram-id: ${entry.id}" in ${entry.source}`,
          ),
        )
      }
    }
    const referencesDiagram = (text) =>
      typeof text === "string" && (text.includes(entry.id) || text.includes(baseName(entry.source)))
    if (entry.owner) {
      if (typeof exists === "function" && !exists(entry.owner)) {
        findings.push(
          finding("registry-missing-owner", registryPath, entry.line, `diagram ${id} owner document does not exist: ${entry.owner}`),
        )
      } else {
        const ownerText = getText(entry.owner)
        if (!referencesDiagram(ownerText)) {
          findings.push(
            finding(
              "registry-owner-reference-missing",
              registryPath,
              entry.line,
              `diagram ${id} owner document ${entry.owner} does not reference ${entry.id} or ${baseName(entry.source)}`,
            ),
          )
        }
      }
    }
    if (entry.accessibleText) {
      if (typeof exists === "function" && !exists(entry.accessibleText)) {
        findings.push(
          finding(
            "registry-missing-accessible-text",
            registryPath,
            entry.line,
            `diagram ${id} accessible text document does not exist: ${entry.accessibleText}`,
          ),
        )
      } else {
        const text = getText(entry.accessibleText)
        if (!referencesDiagram(text)) {
          findings.push(
            finding(
              "registry-accessible-text-reference-missing",
              registryPath,
              entry.line,
              `diagram ${id} accessible text ${entry.accessibleText} does not reference ${entry.id} or ${baseName(entry.source)}`,
            ),
          )
        }
      }
    }
  }
  const presentIds = new Set(parsed.entries.map((entry) => entry.id).filter(Boolean))
  for (const id of requiredIds ?? []) {
    if (!presentIds.has(id)) {
      findings.push(
        finding("registry-missing-required-diagram", registryPath, 1, `registry is missing required baseline diagram ${id}`),
      )
    }
  }
  return sortFindings(findings)
}

/** Check availability labels against supplied expectations using the shared vocabulary. */
export function checkAvailabilityClaims({
  documents = [],
  expectations = [],
  vocabulary = AVAILABILITY_VALUES,
} = {}) {
  const findings = []
  const docMap = new Map(documents.map((document) => [document.path, document.text]))
  for (const expectation of expectations) {
    const file = expectation.file
    const text = docMap.get(file)
    if (typeof text !== "string") {
      findings.push(finding("claim-document-missing", file, 1, `claim document ${file} was not supplied`))
      continue
    }
    const expected = String(expectation.expectedAvailability ?? "").trim().toLowerCase()
    if (!vocabulary.includes(expected)) {
      findings.push(
        finding(
          "claim-expectation-invalid",
          file,
          1,
          `expected availability "${expected}" is not in the accepted vocabulary (${vocabulary.join(", ")})`,
        ),
      )
      continue
    }
    const lines = text.split(/\r?\n/)
    const index = lines.findIndex((line) => line.includes(expectation.contains))
    if (index < 0) {
      findings.push(
        finding("claim-statement-missing", file, 1, `claim statement containing "${expectation.contains}" was not found`),
      )
      continue
    }
    const tokens = [...lines[index].matchAll(/`([^`]+)`/g)].map((match) => match[1].trim().toLowerCase())
    if (!tokens.includes(expected)) {
      findings.push(
        finding(
          "claim-availability-mismatch",
          file,
          index + 1,
          `claim containing "${expectation.contains}" should state \`${expected}\`; found backticked tokens [${tokens.join(", ")}]`,
        ),
      )
    }
  }
  return sortFindings(findings)
}

/** Check documented commands against a supplied obsolete-command table (fenced code ignored). */
export function checkObsoleteCommands({ documents = [], commands = [] } = {}) {
  const findings = []
  for (const document of documents) {
    const lines = fenceMaskedLines(document.text)
    for (const entry of commands) {
      if (!entry || !entry.command) continue
      const pattern = new RegExp(
        `(?<![A-Za-z0-9:_-])${escapeRegExp(entry.command)}(?![A-Za-z0-9:_-])`,
      )
      lines.forEach((line, index) => {
        if (!pattern.test(line)) return
        findings.push(
          finding(
            "obsolete-command",
            document.path,
            index + 1,
            `obsolete command "${entry.command}"; use ${entry.replacement ?? "the documented command"}`,
          ),
        )
      })
    }
  }
  return sortFindings(findings)
}

/** Run the pure documentation and diagram assurance suite over caller-supplied inputs. */
export function checkDocsAssurance({
  documents = [],
  registryPath = REGISTRY_PATH,
  registryMarkdown,
  exists,
  isDirectory = () => false,
  readText,
  availabilityExpectations = DOCUMENTED_AVAILABILITY_EXPECTATIONS,
  obsoleteCommands = OBSOLETE_DOC_COMMANDS,
  requiredIds = REQUIRED_DIAGRAM_IDS,
} = {}) {
  const docMap = new Map(documents.map((document) => [document.path, document.text]))
  const registryText = registryMarkdown ?? docMap.get(registryPath) ?? ""
  const parsedRegistry = parseDiagramRegistry(registryText, registryPath)
  const mermaidResult = checkMermaidBlocks({
    documents,
    registry: parsedRegistry.entries.map((entry) => ({ id: entry.id, source: entry.source })),
  })
  const registryFindings = validateDiagramRegistry({
    registryMarkdown: registryText,
    registryPath,
    exists,
    isDirectory,
    readText,
    documents,
    mermaidBlocks: mermaidResult.blocks,
    requiredIds,
  })
  const svgSources = new Set(
    parsedRegistry.entries.map((entry) => entry.source).filter((source) => /\.svg$/i.test(source)),
  )
  const svgFindings = []
  for (const source of svgSources) {
    const sourceExists = typeof exists === "function" ? exists(source) : false
    const svgText = typeof readText === "function" && sourceExists ? readText(source) : null
    if (typeof svgText === "string") {
      svgFindings.push(...validateSvg({ file: source, text: svgText }))
    } else if (typeof exists === "function" && exists(source)) {
      svgFindings.push(finding("svg-unreadable", source, 1, `SVG source could not be read: ${source}`))
    }
  }
  const linkResult = validateMarkdownLinks({ documents, exists, isDirectory, readText })
  const findings = [
    ...checkMarkdownFences({ documents }),
    ...mermaidResult.findings,
    ...registryFindings,
    ...svgFindings,
    ...linkResult.findings,
    ...checkAvailabilityClaims({ documents, expectations: availabilityExpectations }),
    ...checkObsoleteCommands({ documents, commands: obsoleteCommands }),
  ]
  return {
    findings: sortFindings(findings),
    externalLinks: linkResult.externalLinks,
    registryEntries: parsedRegistry.entries,
    mermaidBlocks: mermaidResult.blocks,
    svgDiagrams: svgSources.size,
  }
}
