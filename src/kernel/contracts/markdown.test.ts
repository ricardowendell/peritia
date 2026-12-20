// markdown.test.ts — the first tracked typed test discovered by SPEC-0207.
//
// Runs through Node 24 native type stripping and the configured quoted
// `src/**/*.test.ts` glob. It exercises the pure kernel Markdown contract on
// boundary shapes that scripts/lib/kernel-contracts.test.mjs does not already
// cover: empty fences, EOF and unterminated fences, non-list key block lines,
// list termination after inline/empty values, key grammar, heading prefix
// boundaries and non-mutating corpus list normalization.

import test from "node:test"
import assert from "node:assert/strict"
import { asListForCorpus, parseFrontmatter, section } from "./markdown.ts"

test("typed markdown contract: empty and EOF fences keep the body boundary exact", () => {
  assert.deepEqual(parseFrontmatter("---\n\n---\nbody"), { data: {}, body: "body", error: null })
  assert.deepEqual(parseFrontmatter("---\n---\nbody"), {
    data: {},
    body: "---\n---\nbody",
    error: "missing YAML frontmatter",
  })
  assert.deepEqual(parseFrontmatter("---\n\n---"), { data: {}, body: "", error: null })
  assert.deepEqual(parseFrontmatter("---\ntitle: x\n--- \t\nbody"), {
    data: { title: "x" },
    body: "body",
    error: null,
  })
  assert.deepEqual(parseFrontmatter("---\ntitle: x\n---\n"), {
    data: { title: "x" },
    body: "",
    error: null,
  })
  assert.deepEqual(parseFrontmatter("---\ntitle: x"), {
    data: {},
    body: "---\ntitle: x",
    error: "missing YAML frontmatter",
  })
})

test("typed markdown contract: key grammar skips malformed lines and keeps scalar values raw", () => {
  const result = parseFrontmatter(
    ["---", "key_1-a: value", "Upper: 1", "bad key: ignored", "no-colon line", "---", "rest"].join("\n"),
  )
  assert.equal(result.error, null)
  assert.deepEqual(result.data, { "key_1-a": "value", Upper: "1" })
  assert.equal(result.body, "rest")
})

test("typed markdown contract: block list items attach only to open list keys and stop at inline values", () => {
  const text = [
    "---",
    "title:",
    "  - ignored under non-list key",
    "files:",
    "  # comment in list",
    "",
    "  - one",
    "  - 'two'",
    "empty: []",
    "  - stray after empty list",
    "tests: [a, 'b', ]",
    "  - late item",
    "source_docs: [x] trailing",
    "---",
    "body",
  ].join("\n")
  assert.deepEqual(parseFrontmatter(text), {
    data: {
      title: [],
      files: ["one", "two"],
      empty: [],
      tests: ["a", "b"],
      source_docs: "[x] trailing",
    },
    body: "body",
    error: null,
  })
})

test("typed markdown contract: inline lists drop empty entries and an explicit [] resets list context", () => {
  const result = parseFrontmatter(
    ["---", "files: [ , 'a' , \"\", b ]", "blocks: []", "  - dropped", "---", "body"].join("\n"),
  )
  assert.deepEqual(result.data, { files: ["a", "b"], blocks: [] })
  assert.equal(result.body, "body")
})

test("typed markdown contract: section requires an exact level-2 heading name boundary", () => {
  assert.equal(
    section("## Results\nx\n### Child heading\ny\n## Next\nz", "Results"),
    "x\n### Child heading\ny",
  )
  assert.equal(section("## Results\nvalue", "Result"), null)
  assert.equal(section("##  Results\n  spaced  \n", "Results"), "spaced")
  assert.equal(section("### Results\nnot level two\n", "Results"), null)
})

test("typed markdown contract: asListForCorpus preserves order and duplicates without mutating input", () => {
  const input = [" b ", "a", "b", ""]
  const values = asListForCorpus(input)
  assert.deepEqual(values, ["b", "a", "b"])
  assert.notEqual(values, input)
  assert.deepEqual(input, [" b ", "a", "b", ""])
})
