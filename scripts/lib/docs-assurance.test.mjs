import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  AVAILABILITY_VALUES,
  REGISTRY_PATH,
  REQUIRED_DIAGRAM_IDS,
  SCOPED_DOCS,
  checkAvailabilityClaims,
  checkDocsAssurance,
  checkMarkdownFences,
  checkMermaidBlocks,
  checkObsoleteCommands,
  collectAnchors,
  parseDiagramRegistry,
  parseMarkdownFences,
  slugifyHeading,
  validateDiagramRegistry,
  validateMarkdownLinks,
  validateSvg,
} from "./docs-assurance.mjs"

const here = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(here, "..", "..")
const CLI = join(REPO, "scripts", "check-docs-assurance.mjs")
const MODULE = join(here, "docs-assurance.mjs")

const VALID_SVG = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80" role="img" aria-labelledby="t d" data-diagram-id="D1">
  <title id="t">Fixture diagram</title>
  <desc id="d">Accessible fixture description.</desc>
  <rect x="4" y="4" width="112" height="72" fill="#f8fafc" stroke="#475569"/>
</svg>
`

function svgWith(body, attrs = 'viewBox="0 0 120 80" role="img" aria-labelledby="t d"') {
  return `<svg xmlns="http://www.w3.org/2000/svg" ${attrs}><title id="t">Fixture</title><desc id="d">Description</desc>${body}</svg>`
}

function rules(findings) {
  return findings.map((item) => item.rule)
}

function fixture(contents) {
  const files = new Map(Object.entries(contents))
  return {
    files,
    documents: Object.keys(contents)
      .filter((path) => path.endsWith(".md"))
      .map((path) => ({ path, text: contents[path] })),
    exists: (path) => files.has(path),
    isDirectory: (path) => [...files.keys()].some((name) => name.startsWith(`${path}/`)),
    readText: (path) => files.get(path) ?? null,
  }
}

const REGISTRY_HEADER =
  "| ID | Title | Owner | Source | Status | Underlying model / ADR / test / commit | Regeneration / update | Review trigger | Accessible text |\n" +
  "| --- | --- | --- | --- | --- | --- | --- | --- | --- |\n"

function registryRow({
  id,
  title = "Fixture diagram",
  owner = "docs/architecture.md",
  source = "docs/architecture.md",
  status = "current",
  model = "ADR-0007; scripts/lib/docs-assurance.test.mjs",
  regeneration = "Edit the source block in place and keep this row in sync.",
  review = "Any change to the diagram source or its owning model.",
  accessible = "docs/architecture.md",
} = {}) {
  return `| ${id} | ${title} | ${owner} | ${source} | ${status} | ${model} | ${regeneration} | ${review} | ${accessible} |\n`
}

function registryMarkdown(rows = [registryRow({ id: "D2" })]) {
  return `# Diagram sources\n\n## Registry\n\n${REGISTRY_HEADER}${rows.join("")}`
}

function mermaidBlock(id, kind = "flowchart LR", body = '    A["start"] --> B["finish"]') {
  const header = id ? `%% diagram-id: ${id}\n` : ""
  return "```mermaid\n" + header + kind + "\n" + body + "\n```\n"
}

function minimalFixtureFiles() {
  const registryRows = [
    registryRow({
      id: "D1",
      title: "Product model",
      owner: "docs/diagrams/README.md",
      source: "docs/diagrams/product-model.svg",
      model: "SPEC-0186; README.md; scripts/lib/docs-assurance.test.mjs",
      regeneration: "Edit docs/diagrams/product-model.svg and the accessible text here together.",
      review: "Any product-model or architecture change.",
      accessible: "docs/diagrams/README.md",
    }),
    registryRow({
      id: "D2",
      title: "System context",
      owner: "docs/architecture.md",
      source: "docs/architecture.md",
      model: "ADR-0007; ADR-0008; scripts/lib/docs-assurance.test.mjs",
      regeneration: "Edit the D2 Mermaid block and this row together.",
      review: "Any new host, integration or external boundary.",
      accessible: "docs/architecture.md",
    }),
    registryRow({
      id: "D3",
      title: "Component architecture",
      owner: "docs/architecture.md",
      source: "docs/architecture.md",
      model: "ADR-0007; ADR-0008; scripts/lib/docs-assurance.test.mjs",
      regeneration: "Edit the D3 Mermaid block and this row together.",
      review: "Any layout, import direction or legacy-exception change.",
      accessible: "docs/architecture.md",
    }),
    registryRow({
      id: "D4",
      title: "Domain context map",
      owner: "docs/architecture.md",
      source: "docs/architecture.md",
      model: "docs/analysis/evidence/domain-context-map.md; ADR-0009; scripts/lib/docs-assurance.test.mjs",
      regeneration: "Edit the D4 Mermaid block and this row together.",
      review: "Any context, boundary or authority change.",
      accessible: "docs/architecture.md",
    }),
    registryRow({
      id: "D5",
      title: "Evidence lifecycle",
      owner: "contracts/evidence/README.md",
      source: "contracts/evidence/README.md",
      model: "ADR-0002; ADR-0009; scripts/lib/docs-assurance.test.mjs",
      regeneration: "Edit the D5 Mermaid block and this row together.",
      review: "Any evidence contract or review-boundary change.",
      accessible: "contracts/evidence/README.md",
    }),
    registryRow({
      id: "D6",
      title: "Activation state machine",
      owner: "docs/analysis/profiles/activation.md",
      source: "docs/analysis/profiles/activation.md",
      model: "SPEC-0176; SPEC-0199; ADR-0010; scripts/lib/docs-assurance.test.mjs",
      regeneration: "Edit the D6 Mermaid block and this row together.",
      review: "Any activation state, guard, recovery or refusal change.",
      accessible: "docs/analysis/profiles/activation.md",
    }),
    registryRow({
      id: "D8",
      title: "Actual dependency view",
      owner: "docs/architecture.md",
      source: "docs/architecture.md",
      model: ".dependency-cruiser.mjs; commit 6ed3790; scripts/lib/docs-assurance.test.mjs",
      regeneration: "Re-run boundaries, update the D8 block, counts and this row together.",
      review: "Any import-graph, boundary-rule or dependency change.",
      accessible: "docs/architecture.md",
    }),
    registryRow({
      id: "BP",
      title: "Service blueprint",
      owner: "docs/product/service-blueprint.md",
      source: "docs/diagrams/service-blueprint.svg",
      status: "proposed",
      model: "docs/product/vision.md; scripts/lib/docs-assurance.test.mjs",
      regeneration: "Edit service-blueprint.svg and the service-blueprint.md text together.",
      review: "Any journey, service-category or availability change.",
      accessible: "docs/product/service-blueprint.md",
    }),
  ]
  return {
    "README.md":
      "# Peritia\n\nSee the [product model](docs/diagrams/product-model.svg) and [diagram registry](docs/diagrams/README.md).\n",
    "CONTRIBUTING.md": "# Contributing\n\nSee [README](README.md#peritia).\n",
    "docs/architecture.md":
      "# Architecture\n\n## System context (D2)\n\n" +
      mermaidBlock("D2") +
      "\n## Component architecture (D3)\n\n" +
      mermaidBlock("D3") +
      "\n## Domain context map (D4)\n\n" +
      mermaidBlock("D4") +
      "\n## Actual dependency view (D8)\n\n" +
      mermaidBlock("D8"),
    "contracts/evidence/README.md": "# Evidence contract\n\n" + mermaidBlock("D5"),
    "docs/analysis/profiles/activation.md":
      "# Activation protocol\n\n## Activation state machine (D6)\n\n" +
      mermaidBlock("D6", "stateDiagram-v2", "    [*] --> Applied"),
    "docs/diagrams/README.md":
      "# Diagram sources\n\n" +
      "D1 accessible text equivalent: human intent and authority -> agent knowledge and contracts -> checks and observations -> evidence -> decision and feedback.\n\n" +
      "See [product model](product-model.svg) and [blueprint](service-blueprint.svg).\n\n" +
      "## Registry\n\n" +
      REGISTRY_HEADER +
      registryRows.join(""),
    "docs/product/service-blueprint.md":
      "# Service blueprint\n\n![Service blueprint](../diagrams/service-blueprint.svg)\n\nSee [diagram registry](../diagrams/README.md).\n\n| Service category | Consumer outcome | Availability |\n| --- | --- | --- |\n" +
      "| Discover | Resolve ambiguity | `available` delivered skills; `planned` contextual activation. |\n" +
      "| Engineer | Apply judgment | `available` delivered contracts; `planned` contextual activation. |\n" +
      "| Assure | Produce evidence | `available` delivered reviews; `planned` contextual activation. |\n" +
      "| Explore | Enable learning | `available` delivered model-free contracts; `planned` comparative evaluation (#95). |\n" +
      "| Improve | Improve harness | `available` delivered skills; `planned` contextual activation. |\n",
    "docs/diagrams/product-model.svg": VALID_SVG,
    "docs/diagrams/service-blueprint.svg": svgWith('<rect x="4" y="4" width="20" height="20"/>').replace(
      'aria-labelledby="t d"',
      'aria-labelledby="t d"',
    ),
  }
}

function writeFixture(files) {
  const root = mkdtempSync(join(tmpdir(), "docs-assurance-fixture-"))
  for (const [rel, text] of Object.entries(files)) {
    const full = join(root, rel)
    mkdirSync(dirname(full), { recursive: true })
    writeFileSync(full, text)
  }
  return root
}

function runCli(root, extra = []) {
  const args = [CLI, ...(root ? ["--root", root] : []), ...extra]
  return spawnSync(process.execPath, args, { cwd: REPO, encoding: "utf8" })
}

function snapshotTree(root) {
  const entries = []
  const visit = (dir) => {
    for (const name of readdirSync(dir).sort()) {
      const full = join(dir, name)
      const stat = statSync(full)
      if (stat.isDirectory()) visit(full)
      else entries.push({ path: full.slice(root.length + 1), text: readFileSync(full, "utf8"), mtimeMs: stat.mtimeMs })
    }
  }
  visit(root)
  return entries
}

test("docs-assurance module is pure, dependency-free and deterministic", () => {
  const source = readFileSync(MODULE, "utf8")
  assert.doesNotMatch(source, /["']node:(?:fs|child_process|http|https|net|os|process|dns|worker_threads|sqlite)["']/)
  assert.doesNotMatch(source, /\b(?:writeFile|appendFile|mkdir|rmSync|unlink|rename|createWriteStream)\b/)
  assert.doesNotMatch(source, /\b(?:fetch|spawn|execSync|execFile|child_process)\b/)
  assert.doesNotMatch(source, /\b(?:Date\.now|new Date|Math\.random)\b/)
  assert.doesNotMatch(source, /\b(?:openai|anthropic|model)\s*\(/i)
})

test("GitHub-compatible slugs and duplicate anchors are collected outside code fences", () => {
  assert.equal(slugifyHeading("Engineering Expertise (Luminaries)"), "engineering-expertise-luminaries")
  assert.equal(slugifyHeading("Service-category map"), "service-category-map")
  assert.equal(slugifyHeading("Third-party skills"), "third-party-skills")
  const anchors = collectAnchors(
    ["# Title", "## Repeat", "## Repeat", "## Capability and skill coverage map", "```md", "## Ignored", "```"].join("\n"),
  )
  assert.ok(anchors.has("title"))
  assert.ok(anchors.has("repeat"))
  assert.ok(anchors.has("repeat-1"))
  assert.ok(anchors.has("capability-and-skill-coverage-map"))
  assert.equal(anchors.has("ignored"), false)
})

test("internal links, anchors and images validate; code fences are ignored and fences parse", () => {
  const contents = {
    "README.md":
      "# Home\n\n" +
      "See [other](docs/other.md#section-one) and [self](#home) and ![image](docs/pic.png).\n" +
      "Inline code `[not-a-link](missing.md)` is ignored.\n\n" +
      "```md\n[fenced](missing.md)\n![fenced](missing.png)\n```\n\n",
    "docs/other.md": "# Other\n\n## Section one\n\nText.\n",
    "docs/pic.png": "not-a-real-image",
  }
  const io = fixture(contents)
  const clean = validateMarkdownLinks({
    documents: io.documents,
    exists: io.exists,
    isDirectory: io.isDirectory,
    readText: io.readText,
  })
  assert.deepEqual(clean.findings, [])
  assert.deepEqual(clean.externalLinks, [])

  const broken = fixture({
    "README.md":
      "# Home\n\n" +
      "[missing](missing.md)\n" +
      "[bad anchor](#nope)\n" +
      "[bad other anchor](docs/other.md#nope)\n" +
      "![missing image](docs/missing.png)\n",
    "docs/other.md": "# Other\n\n## Section one\n",
  })
  const result = validateMarkdownLinks({
    documents: broken.documents,
    exists: broken.exists,
    isDirectory: broken.isDirectory,
    readText: broken.readText,
  })
  assert.deepEqual(rules(result.findings).sort(), ["broken-anchor", "broken-anchor", "broken-image", "broken-link"])
  assert.ok(result.findings.some((finding) => finding.line === 3 && finding.rule === "broken-link"))
  assert.ok(result.findings.some((finding) => finding.line === 4 && finding.rule === "broken-anchor"))

  const fences = parseMarkdownFences("```md\nunclosed\n")
  assert.equal(fences.unclosed.length, 1)
  const fenceFindings = checkMarkdownFences({ documents: [{ path: "doc.md", text: "```md\nunclosed\n" }] })
  assert.ok(fenceFindings.some((finding) => finding.rule === "code-fence-unclosed"))
})

test("external links and images are advisory only and never fetched", () => {
  const io = fixture({
    "README.md":
      "# Home\n\n" +
      "[site](https://example.invalid/page)\n" +
      "![badge](https://example.invalid/badge.svg)\n" +
      "[mail](mailto:sample@example.invalid)\n",
  })
  let touchedExternal = false
  const result = validateMarkdownLinks({
    documents: io.documents,
    exists: (path) => {
      if (/^https?:/.test(path)) touchedExternal = true
      return io.exists(path)
    },
    isDirectory: io.isDirectory,
    readText: io.readText,
  })
  assert.deepEqual(result.findings, [])
  assert.equal(touchedExternal, false)
  assert.equal(result.externalLinks.length, 3)
  assert.ok(result.externalLinks.every((item) => item.advisory === true))
})

test("Mermaid blocks require fences, recognized kinds, declarations, bodies, unique IDs and registry match", () => {
  const valid = fixture({
    "docs/architecture.md": "# Architecture\n\n" + mermaidBlock("D2") + mermaidBlock("D3", "stateDiagram-v2", "    [*] --> A"),
  })
  assert.deepEqual(checkMarkdownFences({ documents: valid.documents }), [])
  const ok = checkMermaidBlocks({
    documents: valid.documents,
    registry: [
      { id: "D2", source: "docs/architecture.md" },
      { id: "D3", source: "docs/architecture.md" },
    ],
  })
  assert.deepEqual(ok.findings, [])
  assert.equal(ok.blocks.length, 2)

  const empty = checkMermaidBlocks({
    documents: [{ path: "doc.md", text: "```mermaid\n%% diagram-id: D2\n```\n" }],
    registry: [{ id: "D2", source: "doc.md" }],
  })
  assert.ok(rules(empty.findings).includes("mermaid-empty"))
  assert.ok(empty.findings.some((finding) => /no meaningful content/.test(finding.message)))

  const declarationOnly = checkMermaidBlocks({
    documents: [{ path: "doc.md", text: "```mermaid\n%% diagram-id: D2\nflowchart LR\n```\n" }],
    registry: [{ id: "D2", source: "doc.md" }],
  })
  assert.ok(rules(declarationOnly.findings).includes("mermaid-empty"))
  assert.ok(
    declarationOnly.findings.some((finding) => /declaration but no meaningful body/.test(finding.message)),
  )

  const unclosedMermaid = checkMarkdownFences({
    documents: [{ path: "docs/architecture.md", text: "```mermaid\n%% diagram-id: D2\nflowchart LR\n  A --> B\n" }],
  })
  assert.ok(
    unclosedMermaid.some(
      (finding) => finding.rule === "code-fence-unclosed" && /"mermaid"/.test(finding.message),
    ),
  )

  const unrecognized = checkMermaidBlocks({
    documents: [{ path: "doc.md", text: "```mermaid\n%% diagram-id: D2\nnotADiagram x\n```\n" }],
    registry: [{ id: "D2", source: "doc.md" }],
  })
  assert.ok(rules(unrecognized.findings).includes("mermaid-unrecognized-kind"))

  const missingDeclaration = checkMermaidBlocks({
    documents: [{ path: "doc.md", text: "```mermaid\n%% diagram-id: D2\nflowchart\n  A --> B\n```\n" }],
    registry: [{ id: "D2", source: "doc.md" }],
  })
  assert.ok(rules(missingDeclaration.findings).includes("mermaid-missing-declaration"))

  const duplicate = checkMermaidBlocks({
    documents: [
      {
        path: "docs/architecture.md",
        text: mermaidBlock("D2") + mermaidBlock("D2"),
      },
    ],
    registry: [{ id: "D2", source: "docs/architecture.md" }],
  })
  assert.ok(rules(duplicate.findings).includes("mermaid-duplicate-id"))

  const unregistered = checkMermaidBlocks({
    documents: [{ path: "docs/architecture.md", text: mermaidBlock("D9") }],
    registry: [],
  })
  assert.ok(rules(unregistered.findings).includes("mermaid-unregistered-id"))

  const wrongSource = checkMermaidBlocks({
    documents: [{ path: "docs/README.md", text: mermaidBlock("D2") }],
    registry: [{ id: "D2", source: "docs/architecture.md" }],
  })
  assert.ok(rules(wrongSource.findings).includes("mermaid-registry-source-mismatch"))
})

test("SVG validation checks XML, root/viewBox/title/desc and rejects unsafe content", () => {
  assert.deepEqual(validateSvg({ file: "ok.svg", text: VALID_SVG }), [])

  const cases = [
    { name: "malformed", text: '<svg xmlns="http://www.w3.org/2000/svg"><rect></svg>', rule: "svg-malformed" },
    { name: "missing viewBox", text: svgWith('<rect/>', 'role="img"'), rule: "svg-missing-viewbox" },
    {
      name: "missing title",
      text: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" role="img"><desc>d</desc></svg>',
      rule: "svg-missing-title",
    },
    {
      name: "missing desc",
      text: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" role="img"><title>t</title></svg>',
      rule: "svg-missing-desc",
    },
    {
      name: "missing role",
      text: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><title>t</title><desc>d</desc></svg>',
      rule: "svg-missing-role",
    },
    { name: "script", text: svgWith("<script>alert(1)</script>"), rule: "svg-script" },
    { name: "event handler", text: svgWith('<rect onclick="alert(1)"/>'), rule: "svg-event-handler" },
    { name: "javascript", text: svgWith('<a href="javascript:alert(1)">x</a>'), rule: "svg-javascript" },
    { name: "external href", text: svgWith('<a href="https://example.invalid/x">x</a>'), rule: "svg-external-ref" },
    { name: "foreignObject", text: svgWith("<foreignObject><div>x</div></foreignObject>"), rule: "svg-foreign-object" },
    { name: "remote asset", text: svgWith('<image href="https://example.invalid/a.png"/>'), rule: "svg-remote-asset" },
    { name: "data uri", text: svgWith('<image href="data:image/png;base64,AAAA"/>'), rule: "svg-data-uri" },
    {
      name: "external asset in style",
      text: svgWith('<rect style="fill:url(https://example.invalid/x)"/>'),
      rule: "svg-external-asset",
    },
  ]
  for (const item of cases) {
    const findings = validateSvg({ file: "case.svg", text: item.text })
    assert.ok(rules(findings).includes(item.rule), `${item.name}: expected ${item.rule}, got ${rules(findings).join(",")}`)
  }
})

test("SVG XML rejects multiple root elements and non-whitespace text outside the root", () => {
  const bareSvg = VALID_SVG.replace(/^<\?xml[^?]*\?>\s*/, "")
  assert.deepEqual(validateSvg({ file: "ok.svg", text: `\n  ${bareSvg}\n\t` }), [])

  const multipleRoots = validateSvg({ file: "multi.svg", text: `${bareSvg}${bareSvg}` })
  assert.ok(
    multipleRoots.some(
      (finding) => finding.rule === "svg-malformed" && /root elements; exactly one is allowed/.test(finding.message),
    ),
  )

  const trailingText = validateSvg({ file: "trailing.svg", text: `${bareSvg}stray text` })
  assert.ok(
    trailingText.some(
      (finding) =>
        finding.rule === "svg-malformed" && /outside the root SVG element/.test(finding.message),
    ),
  )

  const leadingText = validateSvg({ file: "leading.svg", text: `stray${bareSvg}` })
  assert.ok(
    leadingText.some(
      (finding) =>
        finding.rule === "svg-malformed" && /outside the root SVG element/.test(finding.message),
    ),
  )
})

test("registry parsing and validation enforce metadata, uniqueness, sources, status and owner references", () => {
  const registry = registryMarkdown([
    registryRow({ id: "D2", source: "docs/architecture.md", owner: "docs/architecture.md" }),
  ])
  const parsed = parseDiagramRegistry(registry)
  assert.equal(parsed.entries.length, 1)
  assert.equal(parsed.entries[0].id, "D2")
  assert.equal(parsed.entries[0].status, "current")

  const clean = fixture({
    "docs/architecture.md": "# Architecture\n\n" + mermaidBlock("D2"),
  })
  const cleanFindings = validateDiagramRegistry({
    registryMarkdown: registry,
    exists: clean.exists,
    isDirectory: clean.isDirectory,
    readText: clean.readText,
    documents: clean.documents,
    requiredIds: ["D2"],
  })
  assert.deepEqual(cleanFindings, [])

  const missingField = validateDiagramRegistry({
    registryMarkdown: registryMarkdown([
      registryRow({ id: "D2", source: "docs/architecture.md", status: "" }),
    ]),
    exists: clean.exists,
    isDirectory: clean.isDirectory,
    readText: clean.readText,
    documents: clean.documents,
    requiredIds: ["D2"],
  })
  assert.ok(rules(missingField).includes("registry-missing-field"))

  const duplicate = validateDiagramRegistry({
    registryMarkdown: registryMarkdown([
      registryRow({ id: "D2" }),
      registryRow({ id: "D2" }),
    ]),
    exists: clean.exists,
    isDirectory: clean.isDirectory,
    readText: clean.readText,
    documents: clean.documents,
    requiredIds: ["D2"],
  })
  assert.ok(rules(duplicate).includes("registry-duplicate-id"))

  const missingSource = validateDiagramRegistry({
    registryMarkdown: registryMarkdown([
      registryRow({ id: "D2", source: "docs/missing.md" }),
    ]),
    exists: clean.exists,
    isDirectory: clean.isDirectory,
    readText: clean.readText,
    documents: clean.documents,
    requiredIds: ["D2"],
  })
  assert.ok(rules(missingSource).includes("registry-missing-source"))

  const wrongStatus = validateDiagramRegistry({
    registryMarkdown: registryMarkdown([
      registryRow({ id: "D2", status: "draft" }),
    ]),
    exists: clean.exists,
    isDirectory: clean.isDirectory,
    readText: clean.readText,
    documents: clean.documents,
    requiredIds: ["D2"],
  })
  assert.ok(rules(wrongStatus).includes("registry-invalid-status"))

  const missingOwner = validateDiagramRegistry({
    registryMarkdown: registryMarkdown([
      registryRow({ id: "D2", owner: "docs/missing-owner.md" }),
    ]),
    exists: clean.exists,
    isDirectory: clean.isDirectory,
    readText: clean.readText,
    documents: clean.documents,
    requiredIds: ["D2"],
  })
  assert.ok(rules(missingOwner).includes("registry-missing-owner"))

  const missingAccessible = validateDiagramRegistry({
    registryMarkdown: registryMarkdown([
      registryRow({ id: "D2", accessible: "docs/missing-text.md" }),
    ]),
    exists: clean.exists,
    isDirectory: clean.isDirectory,
    readText: clean.readText,
    documents: clean.documents,
    requiredIds: ["D2"],
  })
  assert.ok(rules(missingAccessible).includes("registry-missing-accessible-text"))

  const missingReference = validateDiagramRegistry({
    registryMarkdown: registryMarkdown([
      registryRow({ id: "D2", owner: "docs/architecture.md", accessible: "docs/architecture.md" }),
    ]),
    exists: fixture({
      "docs/architecture.md": "# Architecture\n\nNo diagram reference here.\n",
    }).exists,
    isDirectory: () => false,
    readText: () => "# Architecture\n\nNo diagram reference here.\n",
    documents: [{ path: "docs/architecture.md", text: "# Architecture\n\nNo diagram reference here.\n" }],
    requiredIds: ["D2"],
  })
  assert.ok(rules(missingReference).includes("registry-mermaid-missing") || rules(missingReference).includes("registry-owner-reference-missing"))

  const missingTable = validateDiagramRegistry({
    registryMarkdown: "# Diagram sources\n\nNo registry table.\n",
    exists: clean.exists,
    isDirectory: clean.isDirectory,
    readText: clean.readText,
    documents: clean.documents,
    requiredIds: [],
  })
  assert.ok(rules(missingTable).includes("registry-missing-table"))

  const missingColumn = validateDiagramRegistry({
    registryMarkdown: "| ID | Title | Owner | Source | Status |\n| --- | --- | --- | --- | --- |\n| D2 | T | docs/architecture.md | docs/architecture.md | current |\n",
    exists: clean.exists,
    isDirectory: clean.isDirectory,
    readText: clean.readText,
    documents: clean.documents,
    requiredIds: [],
  })
  assert.ok(rules(missingColumn).includes("registry-missing-column"))
})

test("registry source consistency requires registered Mermaid blocks/SVG accessible text and unique baseline IDs", () => {
  const rows = [
    registryRow({ id: "D2", source: "docs/architecture.md", owner: "docs/architecture.md" }),
  ]
  const base = {
    "docs/architecture.md": "# Architecture\n\n" + mermaidBlock("D2"),
  }
  const withMismatch = validateDiagramRegistry({
    registryMarkdown: registryMarkdown(rows),
    exists: fixture(base).exists,
    isDirectory: () => false,
    readText: fixture({ ...base, "docs/architecture.md": "# Architecture\n\n" + mermaidBlock("D3") }).readText,
    documents: fixture({ ...base, "docs/architecture.md": "# Architecture\n\n" + mermaidBlock("D3") }).documents,
    requiredIds: ["D2"],
  })
  assert.ok(rules(withMismatch).includes("registry-mermaid-missing"))

  const required = validateDiagramRegistry({
    registryMarkdown: registryMarkdown([
      registryRow({ id: "D2", source: "docs/architecture.md", owner: "docs/architecture.md" }),
    ]),
    exists: fixture(base).exists,
    isDirectory: () => false,
    readText: fixture(base).readText,
    documents: fixture(base).documents,
    requiredIds: ["D1", "D2"],
  })
  assert.ok(rules(required).includes("registry-missing-required-diagram"))
})

test("refreshed scope registers and validates D4/D6/D8 sources, accessibility and required IDs", () => {
  assert.ok(SCOPED_DOCS.includes("docs/analysis/profiles/activation.md"))
  assert.deepEqual(REQUIRED_DIAGRAM_IDS, ["D1", "D2", "D3", "D4", "D5", "D6", "D8", "BP"])

  const files = minimalFixtureFiles()
  const io = fixture(files)
  const clean = checkDocsAssurance({
    documents: io.documents,
    registryMarkdown: files[REGISTRY_PATH],
    exists: io.exists,
    isDirectory: io.isDirectory,
    readText: io.readText,
  })
  assert.deepEqual(clean.findings, [])
  const parsed = parseDiagramRegistry(files[REGISTRY_PATH])
  for (const id of REQUIRED_DIAGRAM_IDS) {
    assert.ok(parsed.entries.some((entry) => entry.id === id), `missing registry fixture entry ${id}`)
  }
  assert.ok(clean.mermaidBlocks.some((block) => block.id === "D4" && block.file === "docs/architecture.md"))
  assert.ok(clean.mermaidBlocks.some((block) => block.id === "D6" && block.file === "docs/analysis/profiles/activation.md"))
  assert.ok(clean.mermaidBlocks.some((block) => block.id === "D8" && block.file === "docs/architecture.md"))

  const missingD6Row = files[REGISTRY_PATH].replace(/^\| D6 \|.*$/m, "")
  const missingRequired = validateDiagramRegistry({
    registryMarkdown: missingD6Row,
    exists: io.exists,
    isDirectory: io.isDirectory,
    readText: io.readText,
    documents: io.documents,
    requiredIds: REQUIRED_DIAGRAM_IDS,
  })
  assert.ok(rules(missingRequired).includes("registry-missing-required-diagram"))

  const withoutD6Block = {
    ...files,
    "docs/analysis/profiles/activation.md": "# Activation protocol\n\nNo state machine.\n",
  }
  const ioWithoutD6 = fixture(withoutD6Block)
  const missingBlock = validateDiagramRegistry({
    registryMarkdown: files[REGISTRY_PATH],
    exists: ioWithoutD6.exists,
    isDirectory: ioWithoutD6.isDirectory,
    readText: ioWithoutD6.readText,
    documents: ioWithoutD6.documents,
    requiredIds: REQUIRED_DIAGRAM_IDS,
  })
  assert.ok(rules(missingBlock).includes("registry-mermaid-missing"))

  const d4AccessibleDriftFiles = {
    ...files,
    "README.md": "# Peritia\n\nNo diagram reference here.\n",
  }
  const d4AccessibleDrift = validateDiagramRegistry({
    registryMarkdown: registryMarkdown([
      registryRow({
        id: "D4",
        owner: "docs/architecture.md",
        source: "docs/architecture.md",
        accessible: "README.md",
        model: "docs/analysis/evidence/domain-context-map.md; scripts/lib/docs-assurance.test.mjs",
      }),
    ]),
    exists: fixture(d4AccessibleDriftFiles).exists,
    isDirectory: () => false,
    readText: fixture(d4AccessibleDriftFiles).readText,
    documents: fixture(d4AccessibleDriftFiles).documents,
    requiredIds: ["D4"],
  })
  assert.ok(rules(d4AccessibleDrift).includes("registry-accessible-text-reference-missing"))

  const d6SourceMismatch = checkMermaidBlocks({
    documents: [
      {
        path: "docs/analysis/profiles/activation.md",
        text: mermaidBlock("D6", "stateDiagram-v2", "    [*] --> Applied"),
      },
    ],
    registry: [{ id: "D6", source: "docs/architecture.md" }],
  })
  assert.ok(rules(d6SourceMismatch.findings).includes("mermaid-registry-source-mismatch"))

  const unregisteredD8 = checkMermaidBlocks({
    documents: [{ path: "docs/architecture.md", text: mermaidBlock("D8") }],
    registry: [],
  })
  assert.ok(rules(unregisteredD8.findings).includes("mermaid-unregistered-id"))
})

test("availability and obsolete-command fixture hooks report mismatches without duplicating transparency rules", () => {
  assert.deepEqual(AVAILABILITY_VALUES, ["available", "planned", "not available"])
  const okIo = fixture({
    "docs/product/service-blueprint.md": "| Explore | `available` delivered contracts; `planned` evaluation. |\n",
  })
  assert.deepEqual(
    checkAvailabilityClaims({
      documents: okIo.documents,
      expectations: [
        { file: "docs/product/service-blueprint.md", contains: "| Explore |", expectedAvailability: "available" },
      ],
    }),
    [],
  )
  const wrong = checkAvailabilityClaims({
    documents: [
      {
        path: "docs/product/service-blueprint.md",
        text: "| Explore | only `planned` and `not available`; no delivered slice. |\n",
      },
    ],
    expectations: [
      { file: "docs/product/service-blueprint.md", contains: "| Explore |", expectedAvailability: "available" },
    ],
  })
  assert.ok(rules(wrong).includes("claim-availability-mismatch"))

  const missingStatement = checkAvailabilityClaims({
    documents: [{ path: "doc.md", text: "# Doc\n" }],
    expectations: [{ file: "doc.md", contains: "Explore", expectedAvailability: "available" }],
  })
  assert.ok(rules(missingStatement).includes("claim-statement-missing"))

  const obsolete = checkObsoleteCommands({
    documents: [
      {
        path: "README.md",
        text: "Run `npm run check:fast` before opening a pull request.\n\n```sh\nnpm run check:fast\n```\n",
      },
    ],
    commands: [{ command: "npm run check:fast", replacement: "npm run docs:check" }],
  })
  assert.equal(obsolete.filter((finding) => finding.rule === "obsolete-command").length, 1)
  assert.match(obsolete[0].message, /npm run docs:check/)
})

test("orchestrator returns deterministic findings for a clean fixture and aggregates module results", () => {
  const files = minimalFixtureFiles()
  const io = fixture(files)
  const first = checkDocsAssurance({
    documents: io.documents,
    registryMarkdown: files[REGISTRY_PATH],
    exists: io.exists,
    isDirectory: io.isDirectory,
    readText: io.readText,
  })
  const second = checkDocsAssurance({
    documents: io.documents,
    registryMarkdown: files[REGISTRY_PATH],
    exists: io.exists,
    isDirectory: io.isDirectory,
    readText: io.readText,
  })
  assert.deepEqual(first.findings, [])
  assert.deepEqual(first, second)
  assert.equal(first.svgDiagrams, 2)

  const broken = { ...files, "README.md": "# Peritia\n\n[broken](docs/nope.md)\n" }
  const ioBroken = fixture(broken)
  const findings = checkDocsAssurance({
    documents: ioBroken.documents,
    registryMarkdown: broken[REGISTRY_PATH],
    exists: ioBroken.exists,
    isDirectory: ioBroken.isDirectory,
    readText: ioBroken.readText,
  }).findings
  assert.ok(findings.some((finding) => finding.rule === "broken-link"))
})

test("CLI exits 0 on the real repository deterministically in text and JSON with scoped documents", () => {
  const first = runCli(null)
  assert.equal(first.status, 0, first.stdout + first.stderr)
  assert.equal(first.stderr, "")
  assert.match(
    first.stdout,
    /^ok docs assurance — 7 documents, 2 SVG diagrams, 7 Mermaid blocks, \d+ external links advisory \(not fetched\); 0 errors, 0 warnings\n$/,
  )
  const second = runCli(null)
  assert.equal(second.stdout, first.stdout)

  const json = runCli(null, ["--json"])
  assert.equal(json.status, 0, json.stderr)
  const parsed = JSON.parse(json.stdout)
  assert.equal(parsed.ok, true)
  assert.equal(parsed.summary.errors, 0)
  assert.equal(parsed.summary.warnings, 0)
  assert.equal(parsed.summary.documents, SCOPED_DOCS.length)
  assert.equal(parsed.summary.svgDiagrams, 2)
  assert.deepEqual(parsed.findings, [])
  assert.equal(parsed.scope.registry, REGISTRY_PATH)
  assert.ok(Array.isArray(parsed.scope.historicalExempt))
  assert.ok(parsed.scope.historicalExempt.length > 0)

  const help = runCli(null, ["--help"])
  assert.equal(help.status, 0)
  assert.match(help.stdout, /Usage: node scripts\/check-docs-assurance\.mjs/)
})

test("CLI fixture root exits 0 clean, 1 on findings and 2 on usage/read errors", () => {
  const root = writeFixture(minimalFixtureFiles())
  try {
    const clean = runCli(root)
    assert.equal(clean.status, 0, clean.stdout + clean.stderr)
    assert.match(clean.stdout, /^ok docs assurance — 7 documents, 2 SVG diagrams, 6 Mermaid blocks, 0 external links advisory/)

    writeFileSync(join(root, "README.md"), "# Peritia\n\n[broken](docs/nope.md)\n")
    const broken = runCli(root)
    assert.equal(broken.status, 1, broken.stdout + broken.stderr)
    assert.match(broken.stdout, /broken-link/)

    writeFileSync(join(root, "README.md"), minimalFixtureFiles()["README.md"])
    const svgPath = join(root, "docs/diagrams/product-model.svg")
    writeFileSync(svgPath, svgWith("<script>alert(1)</script>"))
    const unsafeSvg = runCli(root)
    assert.equal(unsafeSvg.status, 1, unsafeSvg.stdout + unsafeSvg.stderr)
    assert.match(unsafeSvg.stdout, /svg-script/)
    writeFileSync(svgPath, VALID_SVG)

    const unknown = runCli(root, ["--bad-flag"])
    assert.equal(unknown.status, 2)
    assert.match(unknown.stderr, /check-docs-assurance:/)

    const missingRoot = join(tmpdir(), `docs-assurance-missing-${process.pid}-${Date.now()}`)
    const missing = runCli(missingRoot)
    assert.equal(missing.status, 2)
    assert.match(missing.stderr, /check-docs-assurance:/)

    rmSync(join(root, "CONTRIBUTING.md"))
    const unreadable = runCli(root)
    assert.equal(unreadable.status, 2)
    assert.match(unreadable.stderr, /check-docs-assurance:/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test("CLI is read-only, never writes/renders/executes snippets/fetches network, and exempts historical docs", () => {
  const files = minimalFixtureFiles()
  files["docs/specs/active/SPEC-9999-historical.md"] = "# Historical\n\n[broken](missing.md)\n```mermaid\nnot a diagram\n```\n"
  files["docs/evals/frozen.md"] = "# Frozen\n\n[broken](missing.md)\n"
  files["runs/README.md"] = "# Run\n\n[broken](missing.md)\n"
  files["docs/rendering-note.md"] = "# Note\n\n```sh\ntouch executed-snippet-marker\n```\n\n[touch](docs/rendering-note.md)\n"
  const root = writeFixture(files)
  try {
    const before = snapshotTree(root)
    const result = runCli(root)
    assert.equal(result.status, 0, result.stdout + result.stderr)
    assert.equal(existsSync(join(root, "executed-snippet-marker")), false)
    const after = snapshotTree(root)
    assert.deepEqual(after, before)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }

  const cliSource = readFileSync(CLI, "utf8")
  assert.doesNotMatch(cliSource, /["']node:(?:child_process|http|https|net|dgram|tls)["']/)
  assert.doesNotMatch(cliSource, /\b(?:writeFile|appendFile|mkdir|rmSync|unlink|rename)\b/)
  assert.doesNotMatch(cliSource, /\b(?:fetch|spawn|execSync|execFile)\b/)
  assert.doesNotMatch(cliSource, /\b(?:Date\.now|Math\.random)\b/)
})
