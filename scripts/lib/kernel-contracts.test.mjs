import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  asListForCorpus,
  parseFrontmatter,
  section,
} from "../../src/kernel/contracts/markdown.ts"
import * as legacy from "./evals/speccheck.mjs"

const here = dirname(fileURLToPath(import.meta.url))
const kernelFile = resolve(here, "..", "..", "src", "kernel", "contracts", "markdown.ts")

test("speccheck.mjs re-exports the exact kernel primitives", () => {
  assert.equal(legacy.parseFrontmatter, parseFrontmatter)
  assert.equal(legacy.section, section)
  assert.equal(legacy.asListForCorpus, asListForCorpus)
})

test("parseFrontmatter reports missing frontmatter with the legacy error", () => {
  assert.deepEqual(parseFrontmatter("plain body"), {
    data: {},
    body: "plain body",
    error: "missing YAML frontmatter",
  })
  assert.deepEqual(parseFrontmatter(null), {
    data: {},
    body: "",
    error: "missing YAML frontmatter",
  })
})

test("parseFrontmatter handles scalars, quotes, comments, empty values and CRLF", () => {
  const text =
    "---\r\nid: SPEC-0001\r\ntitle: \"Quoted\"\r\nstatus: 'ready'\r\nempty:\r\ncomment: # keep\r\n---\r\n# Body\r\ntext\r\n"
  assert.deepEqual(parseFrontmatter(text), {
    data: { id: "SPEC-0001", title: "Quoted", status: "ready", empty: [], comment: "# keep" },
    body: "# Body\r\ntext\r\n",
    error: null,
  })
})

test("parseFrontmatter handles block and inline lists", () => {
  const text = [
    "---",
    "files:",
    "  - a.md",
    "  - \"b.md\"",
    "tags: [one, 'two', ]",
    "blocks: []",
    "source_docs: [a, b]",
    "---",
    "body",
  ].join("\n")
  assert.deepEqual(parseFrontmatter(text), {
    data: {
      files: ["a.md", "b.md"],
      tags: ["one", "two"],
      blocks: [],
      source_docs: ["a", "b"],
    },
    body: "body",
    error: null,
  })
})

test("section finds the heading, stops at the next heading and trims", () => {
  const body = "# H\nintro\n## Acceptance Criteria\n1. one\n2. two\n## Results\ndone\n"
  assert.equal(section(body, "Acceptance Criteria"), "1. one\n2. two")
  assert.equal(section(body, "Results"), "done")
  assert.equal(section(body, "Other"), null)
  assert.equal(section("## Acceptance Criteria  \n  item  \n\n## Next\nx\n", "Acceptance Criteria"), "item")
  assert.equal(section("### Acceptance Criteria\nnot a section\n", "Acceptance Criteria"), null)
})

test("asListForCorpus handles arrays, strings, empty and [] values", () => {
  assert.deepEqual(asListForCorpus([" a ", "'b'", '"c"', "", null]), ["a", "b", "c"])
  assert.deepEqual(asListForCorpus("value"), ["value"])
  assert.deepEqual(asListForCorpus("'quoted'"), ["quoted"])
  assert.deepEqual(asListForCorpus(""), [])
  assert.deepEqual(asListForCorpus("[]"), [])
  assert.deepEqual(asListForCorpus("   "), [])
  assert.deepEqual(asListForCorpus(null), [])
  assert.deepEqual(asListForCorpus(3), [])
})

test("the kernel parser matches the legacy re-export across representative fixtures", () => {
  const fmCases = [
    "plain body",
    "---\r\nid: SPEC-0001\r\ntitle: X\r\n---\r\nbody\r\n",
    "---\nid: SPEC-0001\ntitle: \"Quoted\"\nstatus: 'ready'\n---\n# Body\ntext\n",
    "---\nfiles:\n  - a.md\n  - \"b.md\"\ntags: [one, 'two', ]\nempty:\ncomment: # hi\n---\nbody",
    "---\nblocks: []\ndepends_on: [SPEC-0001-a, SPEC-0002]\nsource_docs: [a, b]\n---\n",
    "---\nno colon here\n---\nbody",
  ]
  for (const text of fmCases) {
    assert.deepEqual(parseFrontmatter(text), legacy.parseFrontmatter(text))
  }
  const sectionCases = [
    ["# H\nintro\n## Acceptance Criteria\n1. one\n2. two\n## Results\ndone\n", "Acceptance Criteria"],
    ["## Acceptance Criteria\nA\n## Acceptance Criteria\nB\n## Other\nC\n", "Acceptance Criteria"],
    ["## Acceptance Criteria  \n  item  \n\n## Next\nx\n", "Acceptance Criteria"],
    ["# H\nnothing here\n", "Results"],
  ]
  for (const [body, name] of sectionCases) {
    assert.equal(section(body, name), legacy.section(body, name))
  }
  const listCases = [[" a ", "'b'", '"c"', ""], "value", "\"quoted\"", "", "[]", null, 3, "   "]
  for (const value of listCases) {
    assert.deepEqual(asListForCorpus(value), legacy.asListForCorpus(value))
  }
})

test("markdown.ts is pure: no effects and no imports outside the kernel", () => {
  const source = readFileSync(kernelFile, "utf8")
  assert.doesNotMatch(
    source,
    /writeFile|readFile|node:http|node:https|node:fs|child_process|process\.env|fetch\(|Date\.now|Math\.random/,
  )
  const imports = [...source.matchAll(/(?:import|export)\s+(?:[^"']*?\s+from\s+)?["']([^"']+)["']/g)].map((m) => m[1])
  assert.deepEqual(imports, [], "markdown.ts has no imports")
  assert.doesNotMatch(source, /\bimport\s*\(/)
})
