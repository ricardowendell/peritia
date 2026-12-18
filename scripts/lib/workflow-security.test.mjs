import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { validateWorkflowSecurity } from "./workflow-security.mjs"

const here = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(here, "..", "..")
const WORKFLOW_PATH = join(REPO, ".github", "workflows", "skills.yml")
const VALIDATOR_PATH = join(here, "workflow-security.mjs")
const REAL_WORKFLOW = readFileSync(WORKFLOW_PATH, "utf8")

const CHECKOUT_LINE =
  "      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1"
const SETUP_NODE_LINE =
  "      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0"

function mutate(from, to) {
  assert.ok(REAL_WORKFLOW.includes(from), `fixture precondition: workflow is missing ${JSON.stringify(from)}`)
  return REAL_WORKFLOW.replace(from, to)
}

function assertFinding(result, rule, pattern) {
  assert.equal(result.ok, false, `expected ${rule} to fail the workflow`)
  const finding = result.findings.find((item) => item.rule === rule)
  assert.ok(finding, `expected rule ${rule}; got ${result.findings.map((item) => item.rule).join(", ")}`)
  assert.equal(finding.level, "error")
  assert.ok(Number.isInteger(finding.line) && finding.line >= 1, `${rule} needs a 1-based line`)
  assert.ok(finding.message.length > 0, `${rule} needs an actionable message`)
  if (pattern) assert.match(finding.message, pattern)
  return finding
}

test("real CI workflow passes workflow security validation", () => {
  const result = validateWorkflowSecurity(REAL_WORKFLOW)
  assert.deepEqual(result.findings, [])
  assert.equal(result.ok, true)
})

test("real CI workflow pins both actions to verified immutable SHAs with version comments", () => {
  assert.ok(REAL_WORKFLOW.includes(CHECKOUT_LINE), "actions/checkout is not pinned to the verified v7.0.1 SHA with a comment")
  assert.ok(
    REAL_WORKFLOW.includes(SETUP_NODE_LINE),
    "actions/setup-node is not pinned to the verified v7.2.0 SHA with a comment",
  )
  assert.match(REAL_WORKFLOW, /^permissions:\n  contents: read$/m)
  assert.match(REAL_WORKFLOW, /persist-credentials: false/)
  assert.match(REAL_WORKFLOW, /^\s+pull_request:\s*$/m)
  assert.doesNotMatch(REAL_WORKFLOW, /pull_request_target/)
  assert.doesNotMatch(REAL_WORKFLOW, /\bsecrets\s*[.[]/)
  assert.doesNotMatch(REAL_WORKFLOW, /^\s*(?:-\s+)?continue-on-error:\s*(?:true|yes|on|1)\s*$/im)
})

test("real CI workflow preserves every mandatory validate step and catalog parity", () => {
  const requiredSnippets = [
    "runs-on: ubuntu-24.04",
    "npm ci --ignore-scripts --no-audit --no-fund",
    "npm run boundaries",
    "npm run typecheck",
    "node scripts/check-catalog.mjs",
    "node scripts/validate-skills.mjs --root skills",
    "node scripts/eval.mjs check --root skills",
    "if: github.event_name == 'pull_request'",
    'node scripts/check-changed-specs.mjs --base "$BASE_SHA"',
    "node --test --experimental-test-coverage scripts/lib/evals/*.test.mjs",
    "node --test scripts/lib/*.test.mjs",
    "node --test skills/bootstrap-project-harness/scripts/*.test.mjs",
    "node scripts/check-sensor-parity.mjs",
    "name: No third-party skills redistributed",
    "test -f LICENSE",
    "git ls-files skills",
    "^skills/(agent-browser|impeccable|graphify|find-skills|orchestration|skill-creator)/",
  ]
  for (const snippet of requiredSnippets) {
    assert.ok(REAL_WORKFLOW.includes(snippet), `workflow lost required step/command: ${snippet}`)
  }
})

test("workflow validator module is pure and dependency-free", () => {
  const source = readFileSync(VALIDATOR_PATH, "utf8")
  assert.doesNotMatch(source, /^\s*import\b/m, "validator must not import modules")
  assert.doesNotMatch(source, /\brequire\s*\(/, "validator must not call require")
  assert.doesNotMatch(source, /\bfrom\s+["']/, "validator must not import from a module")
  assert.doesNotMatch(source, /\bprocess\s*\./, "validator must not read process state")
  assert.doesNotMatch(source, /\bfetch\s*\(/, "validator must not perform network calls")
  assert.doesNotMatch(source, /\bchild_process\b/, "validator must not spawn processes")
  assert.doesNotMatch(source, /["']node:/, "validator must not use Node built-ins")
})

test("missing permissions fails with an actionable diagnostic", () => {
  const text = mutate("permissions:\n  contents: read\n\n", "")
  const result = validateWorkflowSecurity(text)
  assertFinding(result, "missing-permissions", /permissions.*contents: read/i)
})

test("write-capable permissions fail closed", () => {
  const text = mutate("  contents: read", "  contents: write")
  const result = validateWorkflowSecurity(text)
  assertFinding(result, "write-permissions", /contents: write/)
})

test("an unpinned tag or branch action fails closed", () => {
  const text = mutate(CHECKOUT_LINE, "      - uses: actions/checkout@v7 # v7.0.1")
  const result = validateWorkflowSecurity(text)
  const finding = assertFinding(result, "unpinned-action", /40-hex/)
  assert.equal(finding.subject, "actions/checkout")
})

test("a pinned action without a readable version comment fails closed", () => {
  const text = mutate(CHECKOUT_LINE, CHECKOUT_LINE.replace(" # v7.0.1", ""))
  const result = validateWorkflowSecurity(text)
  const finding = assertFinding(result, "missing-version-comment", /version comment/)
  assert.equal(finding.subject, "actions/checkout")
})

test("the forbidden pull_request_target trigger fails closed", () => {
  const text = mutate("  pull_request:", "  pull_request_target:")
  const result = validateWorkflowSecurity(text)
  assertFinding(result, "forbidden-trigger", /pull_request_target/)
})

test("a secrets reference in the workflow fails closed", () => {
  const text = mutate(
    "BASE_SHA: ${{ github.event.pull_request.base.sha }}",
    "BASE_SHA: ${{ secrets.BASE_SHA }}",
  )
  const result = validateWorkflowSecurity(text)
  assertFinding(result, "secrets-reference", /secrets\.BASE_SHA/)
})

test("continue-on-error on a mandatory step fails closed", () => {
  const text = mutate(
    "      - run: npm run typecheck",
    "      - run: npm run typecheck\n        continue-on-error: true",
  )
  const result = validateWorkflowSecurity(text)
  const finding = assertFinding(result, "continue-on-error", /mandatory step/)
  assert.match(finding.message, /npm run typecheck/)
})

test("malformed or unparseable workflow text fails with an actionable diagnostic", () => {
  const fixtures = [
    "",
    "name: broken\nnot: [valid\n",
    "name: broken\non: push\n",
    "name: broken\non:\njobs:\n  validate:\n    runs-on: ubuntu-24.04\n    steps:\n      - run: echo ok\n",
    "name: broken\non: push\njobs:\n  validate:\n    runs-on: ubuntu-24.04\n",
  ]
  for (const text of fixtures) {
    const result = validateWorkflowSecurity(text)
    const finding = assertFinding(result, "malformed-workflow", /workflow/)
    assert.ok(finding.line >= 1)
  }
})

test("findings are deterministic and carry only error-level actionable details", () => {
  const text = mutate(
    "  pull_request:",
    "  pull_request_target:\n  # keep a comment about secrets.NOT_A_SECRET",
  )
  const first = validateWorkflowSecurity(text)
  const second = validateWorkflowSecurity(text)
  assert.deepEqual(first, second)
  assert.notEqual(JSON.stringify(first), "{}")
  const sorted = [...first.findings].sort(
    (a, b) =>
      a.line - b.line ||
      (a.rule < b.rule ? -1 : a.rule > b.rule ? 1 : 0) ||
      (a.message < b.message ? -1 : a.message > b.message ? 1 : 0),
  )
  assert.deepEqual(first.findings, sorted)
  for (const finding of first.findings) {
    assert.equal(finding.level, "error")
    assert.equal(typeof finding.rule, "string")
    assert.ok(finding.message.length > 0)
    assert.ok(Number.isInteger(finding.line) && finding.line >= 1)
  }
})
