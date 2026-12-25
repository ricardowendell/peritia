import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { resolve } from "node:path"

// SPEC-0241: model-free drift guard for the peritia subagent profiles.
// Node built-ins only, no YAML dependency, no network, no model draw.
const REPO = resolve(import.meta.dirname, "..", "..")

const PROFILES = [
  {
    path: ".opencode/agents/worker.md",
    model: "opencode-go/deepseek-v4.1-flash",
    steps: 220,
    cap: 220,
    permissions: [],
  },
  {
    path: ".opencode/agents/reviewer.md",
    model: "agentworks/deepseek-v4-1-flash",
    steps: 120,
    cap: 120,
    permissions: [{ action: "edit", resource: "*", effect: "deny" }],
  },
  {
    path: "agents/spec-reviewer.md",
    model: "agentworks/deepseek-v4-1-flash",
    steps: 120,
    cap: 120,
    permissions: [{ action: "shell", resource: "*", effect: "deny" }],
  },
]

const MODEL_PATTERN = /^[^\s/]+\/[^\s/]+$/
const PLACEHOLDER_PATTERN = /\bTODO\b|\bTBD\b|\bREPLACE\b|<[^>]+>/i

function stripQuotes(value) {
  if (
    value.length >= 2 &&
    ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'")))
  ) {
    return value.slice(1, -1)
  }
  return value
}

function parseFrontmatter(text, label) {
  const lines = text.split(/\r?\n/)
  assert.equal(lines[0]?.trim(), "---", `${label}: frontmatter must start with ---`)
  const close = lines.indexOf("---", 1)
  assert.ok(close > 0, `${label}: frontmatter must close with ---`)

  const frontmatter = {}
  let currentList = null
  let currentItem = null
  for (const raw of lines.slice(1, close)) {
    if (raw.trim() === "") continue
    const item = raw.match(/^\s+-\s+([A-Za-z0-9_-]+):\s*(.*)$/)
    const prop = raw.match(/^\s+([A-Za-z0-9_-]+):\s*(.*)$/)
    const top = raw.match(/^([A-Za-z0-9_-]+):\s*(.*)$/)
    if (item) {
      assert.ok(currentList, `${label}: list item outside a list: ${raw}`)
      currentItem = { [item[1]]: stripQuotes(item[2].trim()) }
      currentList.push(currentItem)
    } else if (prop) {
      assert.ok(currentItem, `${label}: property outside a list item: ${raw}`)
      currentItem[prop[1]] = stripQuotes(prop[2].trim())
    } else if (top) {
      const [, key, value] = top
      const trimmed = value.trim()
      currentItem = null
      if (trimmed === "") {
        currentList = []
        frontmatter[key] = currentList
      } else {
        currentList = null
        frontmatter[key] = stripQuotes(trimmed)
      }
    } else {
      assert.fail(`${label}: unparsed frontmatter line: ${raw}`)
    }
  }
  return frontmatter
}

function checkProfile(frontmatter, expected) {
  const problems = []

  if (!("model" in frontmatter)) {
    problems.push("missing model")
  } else {
    const model = String(frontmatter.model)
    if (PLACEHOLDER_PATTERN.test(model)) problems.push(`model contains a placeholder: ${model}`)
    if (!MODEL_PATTERN.test(model)) problems.push(`model is not provider/model-like: ${model}`)
    if (model !== expected.model) problems.push(`model must be ${expected.model}, got ${model}`)
  }

  if (!("steps" in frontmatter)) {
    problems.push("missing steps")
  } else {
    const raw = String(frontmatter.steps)
    if (PLACEHOLDER_PATTERN.test(raw)) problems.push(`steps contains a placeholder: ${raw}`)
    if (!/^\d+$/.test(raw)) {
      problems.push(`steps is not a numeric integer: ${raw}`)
    } else {
      const steps = Number(raw)
      if (!Number.isSafeInteger(steps) || steps <= 0) {
        problems.push(`steps must be a positive integer: ${raw}`)
      }
      if (steps !== expected.steps) problems.push(`steps must be ${expected.steps}, got ${steps}`)
      if (steps > expected.cap) problems.push(`steps ${steps} exceeds cap ${expected.cap}`)
    }
  }

  for (const permission of expected.permissions) {
    const matched =
      Array.isArray(frontmatter.permissions) &&
      frontmatter.permissions.some(
        (entry) =>
          entry.action === permission.action &&
          entry.resource === permission.resource &&
          entry.effect === permission.effect,
      )
    if (!matched) {
      problems.push(`missing permission ${permission.action} ${permission.resource} ${permission.effect}`)
    }
  }

  return problems
}

function readProfile(relativePath) {
  const text = readFileSync(resolve(REPO, relativePath), "utf8")
  return parseFrontmatter(text, relativePath)
}

for (const expected of PROFILES) {
  test(`${expected.path} pins model ${expected.model} and steps ${expected.steps} (cap ${expected.cap})`, () => {
    const frontmatter = readProfile(expected.path)
    assert.deepEqual(checkProfile(frontmatter, expected), [])
  })
}

test("guard rejects missing, wrong, non-numeric, over-cap, placeholder and permission drift", () => {
  const reviewer = PROFILES[1]
  const base = {
    model: reviewer.model,
    steps: String(reviewer.steps),
    permissions: [{ action: "edit", resource: "*", effect: "deny" }],
  }
  assert.deepEqual(checkProfile(base, reviewer), [])

  const withoutModel = { ...base }
  delete withoutModel.model
  assert.match(checkProfile(withoutModel, reviewer).join("; "), /missing model/)

  const withoutSteps = { ...base }
  delete withoutSteps.steps
  assert.match(checkProfile(withoutSteps, reviewer).join("; "), /missing steps/)

  assert.match(
    checkProfile({ ...base, model: "opencode-go/deepseek-v4.1-flash" }, reviewer).join("; "),
    /model must be agentworks\/deepseek-v4-1-flash/,
  )
  assert.match(checkProfile({ ...base, model: "no-provider" }, reviewer).join("; "), /provider\/model-like/)
  assert.match(checkProfile({ ...base, model: "TODO/model" }, reviewer).join("; "), /placeholder/)
  assert.match(checkProfile({ ...base, steps: "many" }, reviewer).join("; "), /not a numeric integer/)
  assert.match(checkProfile({ ...base, steps: "121" }, reviewer).join("; "), /exceeds cap 120/)
  assert.match(checkProfile({ ...base, steps: "119" }, reviewer).join("; "), /steps must be 120/)

  const specReviewer = PROFILES[2]
  const specBase = {
    model: specReviewer.model,
    steps: String(specReviewer.steps),
    permissions: [{ action: "shell", resource: "*", effect: "deny" }],
  }
  assert.match(
    checkProfile({ ...specBase, permissions: [] }, specReviewer).join("; "),
    /missing permission shell \* deny/,
  )
  assert.match(checkProfile({ ...base, permissions: [] }, reviewer).join("; "), /missing permission edit \* deny/)
})
