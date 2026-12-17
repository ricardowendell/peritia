// markdown.ts — neutral frontmatter and Markdown section primitives.
//
// Pure kernel module (ADR-0008): deterministic, capability-neutral and
// effect-free. No filesystem, process, git, network, clock, randomness or
// model access and no imports outside src/kernel/. Extracted from the eval-lab
// scripts/lib/evals/speccheck.mjs by SPEC-0156 without behavior change; the
// legacy path stays as a re-export wrapper.

const LIST_KEYS = new Set(["files", "tests", "depends_on", "blocks", "source_docs", "related_decisions"])

const stripQuotes = (value: unknown): string => String(value ?? "").trim().replace(/^["']|["']$/g, "")

export interface FrontmatterResult {
  data: Record<string, string | string[]>
  body: string
  error: string | null
}

// The specs use a small, regular subset of YAML: scalars, `[]`, inline lists and
// block lists. A dependency on a YAML package would be a new dependency for a
// file whose whole job is to avoid one; an unsupported shape simply reads as an
// empty list and shows up as a finding downstream.
export function parseFrontmatter(text: unknown): FrontmatterResult {
  const source = String(text ?? "")
  const m = source.match(/^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/)
  if (!m) return { data: {}, body: source, error: "missing YAML frontmatter" }

  const data: Record<string, string | string[]> = {}
  let current: string | null = null
  for (const raw of (m[1] ?? "").split(/\r?\n/)) {
    const line = raw.replace(/\s+$/, "")
    if (!line.trim() || line.trim().startsWith("#")) continue

    const item = line.match(/^\s+-\s+(.*)$/)
    if (item && current) {
      const existing = data[current]
      if (Array.isArray(existing)) existing.push(stripQuotes(item[1]))
      continue
    }

    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/)
    if (!kv) continue
    const key = kv[1] ?? ""
    const value = (kv[2] ?? "").trim()
    if (!value) {
      data[key] = []
      current = LIST_KEYS.has(key) ? key : null
      continue
    }
    if (value === "[]") {
      data[key] = []
      current = null
      continue
    }
    if (value.startsWith("[") && value.endsWith("]")) {
      data[key] = value
        .slice(1, -1)
        .split(",")
        .map(stripQuotes)
        .filter(Boolean)
      current = null
      continue
    }
    data[key] = stripQuotes(value)
    current = null
  }

  return { data, body: source.slice(m[0].length), error: null }
}

export function section(body: unknown, name: string): string | null {
  const source = String(body ?? "")
  const re = new RegExp(`^##\\s+${name}\\b.*$`, "m")
  const m = re.exec(source)
  if (!m) return null
  const rest = source.slice(m.index + m[0].length)
  const next = rest.search(/^##\s+/m)
  return (next < 0 ? rest : rest.slice(0, next)).trim()
}

export function asListForCorpus(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(stripQuotes).filter(Boolean)
  if (typeof value === "string" && value.trim() && value.trim() !== "[]") return [stripQuotes(value)]
  return []
}
