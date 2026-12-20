import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  CATALOG,
  CHECKS,
  EFFECT_CLASSES,
  HOOK,
  INTENTIONAL_DIFFERENCES,
  LOCAL_ONLY,
  PACKAGE_SCRIPTS,
  PIPELINE_DECLARATIONS,
  PROFILES,
  REQUIRED_CHECKS,
  TOOL_PREREQUISITES,
  WORKFLOW,
  checkById,
  parseHookCommands,
  parsePipelineGates,
  parseWorkflowJobs,
  parseWorkflowValidateJob,
  validateCatalog,
  validateWorkflowPlatform,
} from "./check-catalog.mjs"

const here = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(here, "..", "..")
const CHECK_CATALOG_CLI = join(REPO, "scripts", "check-catalog.mjs")
const CHANGED_SPECS_CLI = join(REPO, "scripts", "check-changed-specs.mjs")

const EXPECTED_CHECKS = [
  "bootstrap-tests",
  "boundaries",
  "check-catalog",
  "check-changed-specs",
  "check-evidence",
  "check-sensor-parity",
  "code-lint",
  "dependency-baseline",
  "docs-check",
  "eval-check",
  "eval-harness-tests",
  "lib-tests",
  "no-third-party-skills",
  "release-check",
  "rust-luminary-tests",
  "spec-check",
  "staleness-tests",
  "typecheck",
  "typed-tests",
  "validate-skills",
]

function write(root, rel, text) {
  const full = join(root, rel)
  mkdirSync(dirname(full), { recursive: true })
  writeFileSync(full, text)
}

function globMatches(pattern, path) {
  const segments = pattern.split("/")
  const parts = path.split("/")
  const seen = new Map()
  const match = (i, j) => {
    if (i === segments.length) return j === parts.length
    const key = `${i}:${j}`
    if (seen.has(key)) return seen.get(key)
    let result = false
    if (segments[i] === "**") {
      result = match(i + 1, j) || (j < parts.length && match(i, j + 1))
    } else if (j < parts.length) {
      const escaped = segments[i].replace(/[.+^${}()|[\]\\]/g, "\\$&").replaceAll("*", "[^/]*")
      result = new RegExp(`^${escaped}$`).test(parts[j]) && match(i + 1, j + 1)
    }
    seen.set(key, result)
    return result
  }
  return match(0, 0)
}

function globFiles(root, pattern) {
  if (
    typeof pattern !== "string" ||
    !/^[A-Za-z0-9._/*-]+$/.test(pattern) ||
    pattern.startsWith("/") ||
    pattern.split("/").some((segment) => segment === "" || segment === "." || segment === "..")
  ) {
    return []
  }
  const segments = pattern.split("/")
  const literal = []
  for (const segment of segments) {
    if (segment.includes("*")) break
    literal.push(segment)
  }
  const start = join(root, ...literal)
  if (!existsSync(start)) return []
  if (statSync(start).isFile()) return literal.length === segments.length ? [pattern] : []
  const matches = []
  const walk = (dir, relDir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === "node_modules" || entry.name === ".git") continue
      const rel = relDir ? `${relDir}/${entry.name}` : entry.name
      const full = join(dir, entry.name)
      if (entry.isDirectory()) walk(full, rel)
      else if (entry.isFile() && globMatches(pattern, rel)) matches.push(rel)
    }
  }
  walk(start, literal.join("/"))
  return matches.sort()
}

function sourcesFor(root) {
  return {
    packageJson: JSON.parse(readFileSync(join(root, "package.json"), "utf8")),
    workflowText: readFileSync(join(root, ".github", "workflows", "skills.yml"), "utf8"),
    hookText: readFileSync(join(root, ".githooks", "pre-commit"), "utf8"),
    pipelineText: readFileSync(join(root, "docs", "pipeline.md"), "utf8"),
    exists: (rel) => existsSync(join(root, rel)),
    isFile: (rel) => existsSync(join(root, rel)) && statSync(join(root, rel)).isFile(),
    expandGlob: (pattern) => globFiles(root, pattern),
  }
}

function makeValidFixture() {
  const root = mkdtempSync(join(tmpdir(), "check-catalog-fixture-"))
  for (const rel of [
    "package.json",
    ".github/workflows/skills.yml",
    ".githooks/pre-commit",
    "docs/pipeline.md",
  ]) {
    mkdirSync(dirname(join(root, rel)), { recursive: true })
    copyFileSync(join(REPO, rel), join(root, rel))
  }
  for (const rel of [
    ".dependency-cruiser.mjs",
    ".oxlintrc.json",
    "tsconfig.json",
    "LICENSE",
    "scripts/check-code-lint.mjs",
    "scripts/lib/fixtures/oxlint-baseline.json",
    "scripts/lib/code-lint.test.mjs",
    "scripts/check-dependency-baseline.mjs",
    "scripts/lib/dependency-baseline.test.mjs",
    "scripts/validate-skills.mjs",
    "scripts/eval.mjs",
    "scripts/check-sensor-parity.mjs",
    "scripts/check-evidence.mjs",
    "scripts/spec-check.mjs",
    "scripts/check-catalog.mjs",
    "scripts/check-changed-specs.mjs",
    "scripts/check-consumer-smoke.mjs",
    "scripts/check-docs-assurance.mjs",
    "scripts/check-staleness.test.mjs",
    "scripts/release-archive.mjs",
    "scripts/lib/check-catalog.mjs",
    "scripts/lib/docs-assurance.mjs",
    "scripts/lib/docs-assurance.test.mjs",
    "scripts/lib/release-archive.mjs",
    "scripts/lib/release-archive.test.mjs",
    "scripts/lib/consumer-smoke.test.mjs",
    "scripts/lib/evals/fixture.test.mjs",
    "scripts/lib/fixture.test.mjs",
    "skills/bootstrap-project-harness/scripts/fixture.test.mjs",
    "skills/rust-luminary/scripts/scan.test.mjs",
    "src/kernel/contracts/markdown.test.ts",
  ]) {
    write(root, rel, "// fixture\n")
  }
  return root
}

function runCatalogCli(root, extra = []) {
  const args = [CHECK_CATALOG_CLI, ...(root ? ["--root", root] : []), ...extra]
  return spawnSync(process.execPath, args, { cwd: REPO, encoding: "utf8" })
}

test("catalog defines every required deterministic check with complete model-free metadata", () => {
  assert.deepEqual([...CHECKS.map((entry) => entry.id)].sort(), EXPECTED_CHECKS)
  assert.deepEqual([...REQUIRED_CHECKS].sort(), EXPECTED_CHECKS)
  assert.deepEqual(Object.keys(PROFILES).sort(), ["ci", "fast", "full", "hook"])
  assert.deepEqual([...EFFECT_CLASSES].sort(), ["local-evidence-read", "read-only", "temp-fixture-write"])

  const ids = new Set()
  for (const entry of CHECKS) {
    assert.equal(typeof entry.id, "string")
    assert.equal(ids.has(entry.id), false, `duplicate ${entry.id}`)
    ids.add(entry.id)
    assert.equal(entry.modality, "model-free", entry.id)
    assert.ok(Array.isArray(entry.argv) && entry.argv.length > 0, entry.id)
    assert.equal(
      entry.argv.some((arg) => /(&&|\|\||[;|<>`]|\$\(|\n)/.test(arg)),
      false,
      `${entry.id} argv must not carry shell syntax`,
    )
    assert.ok(Array.isArray(entry.profiles) && entry.profiles.length > 0, entry.id)
    assert.deepEqual(entry.profiles.filter((profile) => !(profile in PROFILES)), [], entry.id)
    assert.ok(["required", "advisory"].includes(entry.classification), entry.id)
    assert.equal(entry.classification, "required", entry.id)
    assert.ok(EFFECT_CLASSES.includes(entry.effect), entry.id)
    assert.ok(Array.isArray(entry.prerequisites) && entry.prerequisites.length > 0, entry.id)
    assert.ok(Number.isInteger(entry.timeoutSeconds) && entry.timeoutSeconds > 0, entry.id)
    assert.equal(typeof entry.output, "string")
    assert.ok(entry.output.length > 0, entry.id)
    assert.ok(entry.exitCodes && Object.hasOwn(entry.exitCodes, "0"), entry.id)
    assert.ok(Array.isArray(entry.skipRules), entry.id)
    assert.equal(typeof entry.owner, "string")
    assert.ok(entry.owner.length > 0, entry.id)
    assert.ok(Array.isArray(entry.intentionalDifferences), entry.id)
    assert.ok(Array.isArray(entry.files) && entry.files.length > 0, entry.id)
    assert.ok(checkById(entry.id).id === entry.id)
  }
  assert.equal(checkById("missing-check"), null)

  assert.ok(LOCAL_ONLY.length >= 2)
  for (const item of LOCAL_ONLY) {
    assert.equal(item.modality, "paid-model", item.id)
    assert.equal(item.runs, "local-only", item.id)
    assert.equal(item.requiredInCi, false, item.id)
    assert.equal(ids.has(item.id), false, "a paid evaluation never enters the deterministic catalog")
  }
  assert.ok(LOCAL_ONLY.some((item) => item.argv.includes("run")))
  assert.ok(LOCAL_ONLY.some((item) => item.argv.includes("compare")))

  assert.deepEqual(
    INTENTIONAL_DIFFERENCES.map((item) => item.id).sort(),
    [
      "check-evidence-local-only",
      "ci-coverage-flag",
      "code-lint-baseline",
      "hook-subset",
      "install-variants",
      "legacy-aliases-preserved",
      "paid-evals-local-only",
      "spec-check-pr-only",
    ],
  )
  assert.deepEqual(Object.keys(PACKAGE_SCRIPTS).sort(), [
    "boundaries",
    "check:catalog",
    "docs:check",
    "lint",
    "lint:code",
    "release:check",
    "security:deps",
    "selftest",
    "typecheck",
  ])
  assert.deepEqual(Object.keys(PIPELINE_DECLARATIONS).sort(), ["lint", "selftest"])
  assert.equal(WORKFLOW.job, "validate")
  assert.equal(HOOK.file, ".githooks/pre-commit")
  assert.ok(TOOL_PREREQUISITES.devDependencies.typescript)
  assert.equal(TOOL_PREREQUISITES.devDependencies["fast-check"], "5.0.1")
  assert.equal(TOOL_PREREQUISITES.devDependencies["@stryker-mutator/core"], "10.2.0")
  const dependencyBaseline = CHECKS.find((entry) => entry.id === "dependency-baseline")
  assert.ok(dependencyBaseline)
  assert.equal(dependencyBaseline.modality, "model-free")
  assert.equal(dependencyBaseline.classification, "required")
  assert.equal(dependencyBaseline.effect, "read-only")
  assert.deepEqual(dependencyBaseline.argv, ["node", "scripts/check-dependency-baseline.mjs"])
  assert.deepEqual(dependencyBaseline.profiles, ["fast", "full", "ci"])
  assert.equal(dependencyBaseline.owner, "supply-chain")
  assert.ok(dependencyBaseline.files.includes("scripts/check-dependency-baseline.mjs"))
  assert.ok(dependencyBaseline.files.includes("scripts/lib/release-archive.mjs"))
  assert.ok(dependencyBaseline.files.includes("scripts/lib/dependency-baseline.test.mjs"))
  assert.deepEqual(PACKAGE_SCRIPTS["security:deps"], [{ entry: "dependency-baseline" }])
  assert.ok(
    WORKFLOW.steps.some(
      (step) =>
        step.entry === "dependency-baseline" && step.job === "static" && step.run === "npm run security:deps",
    ),
  )
  const strykerTooling = TOOL_PREREQUISITES.devOnlyTooling?.["@stryker-mutator/core"]
  assert.ok(strykerTooling)
  assert.equal(strykerTooling.name, "@stryker-mutator/core")
  assert.equal(strykerTooling.version, "10.2.0")
  assert.equal(strykerTooling.license, "Apache-2.0")
  assert.equal(strykerTooling.engines, ">=22.0.0")
  assert.equal(strykerTooling.resolved, "https://registry.npmjs.org/@stryker-mutator/core/-/core-10.2.0.tgz")
  assert.match(strykerTooling.integrity, /^sha512-[A-Za-z0-9+/=]+$/)
  assert.match(strykerTooling.provenance, /SLSA provenance v1 observed/)
  assert.match(strykerTooling.provenance, /not independently verified/)
  assert.equal(strykerTooling.closure.addedLockEntries, 187)
  assert.equal(strykerTooling.closure.uniquePackageNames, 161)
  assert.equal(strykerTooling.closure.uniqueNameVersions, 166)
  assert.equal(strykerTooling.closure.nestedLockEntries, 28)
  assert.equal(strykerTooling.closure.allDevOnly, true)
  assert.equal(strykerTooling.closure.licenses.MIT, 158)
  assert.equal(strykerTooling.closure.licenses["Apache-2.0"], 14)
  assert.match(strykerTooling.closure.nestedCommander, /14\.0\.3/)
  assert.match(strykerTooling.closure.nestedCommander, /root runtime commander remains 15\.1\.0/)
  assert.match(strykerTooling.archivePolicy, /dev-only/)
  assert.match(strykerTooling.archivePolicy, /excluded from runtime dependencies, release archive/)
  assert.match(strykerTooling.archivePolicy, /no scanner\/SBOM\/advisory-clean\/PKI claim/)
  assert.match(strykerTooling.evaluationOnly, /no automatic adoption/)
  assert.match(strykerTooling.evaluationOnly, /no mandatory gate/)
  assert.equal(strykerTooling.adr, "docs/decisions/ADR-0013-stryker-dev-only-evaluation-pilot.md")
  assert.equal(existsSync(join(REPO, strykerTooling.adr)), true)
  assert.equal(Object.hasOwn(TOOL_PREREQUISITES.dependencies, "@stryker-mutator/core"), false)
  const oxlintTooling = TOOL_PREREQUISITES.devOnlyTooling?.oxlint
  assert.ok(oxlintTooling)
  assert.equal(oxlintTooling.name, "oxlint")
  assert.equal(oxlintTooling.version, "1.98.0")
  assert.equal(oxlintTooling.license, "MIT")
  assert.equal(oxlintTooling.engines, "^20.19.0 || >=22.12.0")
  assert.equal(oxlintTooling.resolved, "https://registry.npmjs.org/oxlint/-/oxlint-1.98.0.tgz")
  assert.match(oxlintTooling.integrity, /^sha512-[A-Za-z0-9+/=]+$/)
  assert.match(oxlintTooling.provenance, /SLSA provenance v1 observed/)
  assert.match(oxlintTooling.provenance, /not independently verified/)
  assert.equal(oxlintTooling.closure.addedLockEntries, 27)
  assert.equal(oxlintTooling.closure.uniquePackageNames, 27)
  assert.equal(oxlintTooling.closure.uniqueNameVersions, 27)
  assert.equal(oxlintTooling.closure.nestedLockEntries, 0)
  assert.equal(oxlintTooling.closure.allDevOnly, true)
  assert.equal(oxlintTooling.closure.licenses.MIT, 27)
  assert.match(oxlintTooling.closure.rootRuntime, /commander@15\.1\.0 unchanged/)
  assert.match(oxlintTooling.archivePolicy, /dev-only/)
  assert.match(oxlintTooling.archivePolicy, /excluded from runtime dependencies, release archive/)
  assert.match(oxlintTooling.archivePolicy, /no formatter, auto-fix or npx\/network fallback/)
  assert.match(oxlintTooling.archivePolicy, /no scanner\/SBOM\/advisory-clean\/PKI claim/)
  assert.match(oxlintTooling.lintOnly, /no formatter or --fix\/--write/)
  assert.equal(oxlintTooling.adr, "docs/decisions/ADR-0014-type-aware-oxlint-dev-only-adoption.md")
  assert.equal(existsSync(join(REPO, oxlintTooling.adr)), true)
  const tsgolintTooling = TOOL_PREREQUISITES.devOnlyTooling?.["oxlint-tsgolint"]
  assert.ok(tsgolintTooling)
  assert.equal(tsgolintTooling.name, "oxlint-tsgolint")
  assert.equal(tsgolintTooling.version, "7.1.2000")
  assert.equal(tsgolintTooling.license, "MIT")
  assert.equal(
    tsgolintTooling.resolved,
    "https://registry.npmjs.org/oxlint-tsgolint/-/oxlint-tsgolint-7.1.2000.tgz",
  )
  assert.match(tsgolintTooling.integrity, /^sha512-[A-Za-z0-9+/=]+$/)
  assert.equal(tsgolintTooling.closure.addedLockEntries, 27)
  assert.equal(tsgolintTooling.closure.allDevOnly, true)
  assert.equal(tsgolintTooling.adr, oxlintTooling.adr)
  assert.match(tsgolintTooling.lintOnly, /exact-pinned optional native engine/)
  assert.equal(Object.hasOwn(TOOL_PREREQUISITES.dependencies, "oxlint"), false)
  assert.equal(Object.hasOwn(TOOL_PREREQUISITES.dependencies, "oxlint-tsgolint"), false)
  const fastCheckTooling = TOOL_PREREQUISITES.devOnlyTooling?.["fast-check"]
  assert.ok(fastCheckTooling)
  assert.equal(fastCheckTooling.name, "fast-check")
  assert.equal(fastCheckTooling.version, "5.0.1")
  assert.equal(fastCheckTooling.license, "MIT")
  assert.equal(fastCheckTooling.engines, ">=22.12.0")
  assert.deepEqual(fastCheckTooling.dependencies, { "pure-rand": "8.4.2" })
  assert.deepEqual(fastCheckTooling.closure, ["fast-check@5.0.1", "pure-rand@8.4.2"])
  assert.match(fastCheckTooling.integrity, /^sha512-[A-Za-z0-9+/=]+$/)
  assert.equal(fastCheckTooling.pureRand.version, "8.4.2")
  assert.equal(fastCheckTooling.pureRand.license, "MIT")
  assert.match(fastCheckTooling.pureRand.integrity, /^sha512-[A-Za-z0-9+/=]+$/)
  assert.match(fastCheckTooling.archivePolicy, /dev-only/)
  assert.match(fastCheckTooling.archivePolicy, /excluded from runtime dependencies, release archive/)
  assert.match(fastCheckTooling.archivePolicy, /no scanner\/SBOM\/advisory-clean\/PKI claim/)
  assert.match(fastCheckTooling.evaluationOnly, /Stryker is evaluation-only in SPEC-0206/)
  assert.equal(fastCheckTooling.adr, "docs/decisions/ADR-0012-dev-only-property-and-mutation-testing-tooling.md")
  assert.equal(Object.hasOwn(TOOL_PREREQUISITES.dependencies, "fast-check"), false)
  assert.equal(Object.hasOwn(TOOL_PREREQUISITES.dependencies, "pure-rand"), false)
})

test("the real repository passes catalog validation deterministically", () => {
  const first = runCatalogCli(null)
  const second = runCatalogCli(null)
  assert.equal(first.status, 0, first.stdout + first.stderr)
  assert.equal(first.stderr, "")
  assert.equal(first.stdout, second.stdout)
  assert.match(first.stdout, /^ok check catalog — 20 checks, 4 profiles, 8 intentional differences; 0 errors, 0 warnings\n$/)

  const jsonRun = runCatalogCli(null, ["--json"])
  assert.equal(jsonRun.status, 0, jsonRun.stderr)
  const parsed = JSON.parse(jsonRun.stdout)
  assert.equal(parsed.ok, true)
  assert.equal(parsed.summary.errors, 0)
  assert.equal(parsed.summary.checks, 20)
  assert.equal(parsed.summary.profiles, 4)
  assert.equal(parsed.summary.intentionalDifferences, 8)
  assert.deepEqual(parsed.findings, [])

  const help = runCatalogCli(null, ["--help"])
  assert.equal(help.status, 0)
  assert.match(help.stdout, /Usage: node scripts\/check-catalog\.mjs/)
})

test("workflow partitions mandatory commands across Linux jobs behind fail-closed validate", () => {
  const text = readFileSync(join(REPO, ".github/workflows/skills.yml"), "utf8")
  const doc = parseWorkflowJobs(text)
  assert.equal(doc.found, true)
  assert.deepEqual(doc.jobs.map((job) => job.id), ["static", "tests", "release", "validate"])
  const lines = (run) =>
    String(run ?? "")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
  const allSteps = doc.jobs.flatMap((job) => job.steps.map((step) => ({ job, step })))
  const runSteps = allSteps.filter(({ step }) => step.run)
  const countLine = (command) =>
    runSteps.reduce(
      (total, { step }) => total + lines(step.run).filter((line) => line === command).length,
      0,
    )

  for (const required of [
    "npm run boundaries",
    "node scripts/validate-skills.mjs --root skills",
    "node scripts/eval.mjs check --root skills",
    "npm run typecheck",
    "npm run lint:code",
    "npm run security:deps",
    "node scripts/check-catalog.mjs",
    "node scripts/check-docs-assurance.mjs",
    "node --test --experimental-test-coverage scripts/lib/evals/*.test.mjs",
    "node --test scripts/lib/*.test.mjs",
    "node --test skills/bootstrap-project-harness/scripts/*.test.mjs",
    "node --test scripts/check-staleness.test.mjs",
    "node --test skills/rust-luminary/scripts/scan.test.mjs",
    'node --test "src/**/*.test.ts"',
    "node scripts/check-sensor-parity.mjs",
    "node scripts/check-consumer-smoke.mjs",
  ]) {
    assert.equal(countLine(required), 1, `workflow must run ${required} exactly once`)
    const step = runSteps.find(({ step: item }) => lines(item.run).includes(required))
    assert.ok(step, `missing workflow command: ${required}`)
    assert.equal(step.step.continueOnError, null, `${required} must not continue on error`)
    assert.equal(step.step.if, null, `${required} must be unconditional`)
  }

  const install = "npm ci --ignore-scripts --no-audit --no-fund"
  assert.equal(countLine(install), 3, "each parallel work job installs the pinned lockfile once")
  for (const job of doc.jobs.filter((item) => ["static", "tests", "release"].includes(item.id))) {
    const installs = job.steps.filter((step) => step.run && lines(step.run).includes(install))
    assert.equal(installs.length, 1, `${job.id} must run install once`)
    assert.equal(job.runsOn, "ubuntu-24.04")
    assert.equal(job.timeoutMinutes !== null, true)
  }

  const specStep = allSteps.find(({ step }) => step.name === "Spec contract for changed specs")
  assert.ok(specStep)
  assert.equal(specStep.job.id, "static")
  assert.equal(specStep.step.if, "github.event_name == 'pull_request'")
  assert.equal(specStep.step.env.BASE_SHA, "${{ github.event.pull_request.base.sha }}")
  assert.equal(specStep.step.run, 'node scripts/check-changed-specs.mjs --base "$BASE_SHA"')
  assert.doesNotMatch(text, /for spec in \$changed/)
  assert.doesNotMatch(text, /echo "no base commit; spec-check skipped"/)

  const thirdParty = allSteps.find(({ step }) => step.name === "No third-party skills redistributed")
  assert.ok(thirdParty)
  assert.equal(thirdParty.job.id, "static")
  assert.match(thirdParty.step.run, /git ls-files skills/)
  assert.match(
    thirdParty.step.run,
    /skills\/\(agent-browser\|impeccable\|graphify\|find-skills\|orchestration\|skill-creator\)/,
  )

  const validate = doc.jobs.find((job) => job.id === "validate")
  assert.ok(validate)
  assert.equal(validate.name, "validate")
  assert.equal(validate.if, "always()")
  assert.deepEqual(validate.needs, ["static", "tests", "release"])
  const failStep = validate.steps.find((step) => step.run === WORKFLOW.aggregate.run)
  assert.ok(failStep)
  assert.deepEqual(failStep.env, {
    STATIC_RESULT: "${{ needs.static.result }}",
    TESTS_RESULT: "${{ needs.tests.result }}",
    RELEASE_RESULT: "${{ needs.release.result }}",
  })
  assert.equal(
    validate.steps.some((step) => step.run && lines(step.run).includes("npm run lint:code")),
    false,
  )
  assert.deepEqual(validateWorkflowPlatform(text), [])
  const aggregate = parseWorkflowValidateJob(text)
  assert.equal(aggregate.found, true)
  assert.equal(aggregate.steps.length, 3)
})

test("package and pipeline declarations preserve legacy aliases and add only check:catalog, release:check, docs:check, lint:code and security:deps", () => {
  const pkg = JSON.parse(readFileSync(join(REPO, "package.json"), "utf8"))
  assert.deepEqual(Object.keys(pkg.scripts).sort(), [
    "boundaries",
    "check:catalog",
    "docs:check",
    "lint",
    "lint:code",
    "release:check",
    "security:deps",
    "selftest",
    "typecheck",
  ])
  assert.equal(pkg.scripts["check:catalog"], "node scripts/check-catalog.mjs")
  assert.equal(pkg.scripts["docs:check"], "node scripts/check-docs-assurance.mjs")
  assert.equal(pkg.scripts["release:check"], "node scripts/check-consumer-smoke.mjs")
  assert.equal(pkg.scripts["security:deps"], "node scripts/check-dependency-baseline.mjs")
  assert.equal(pkg.scripts["lint:code"], "node scripts/check-code-lint.mjs")
  assert.equal(pkg.scripts.lint, "node scripts/validate-skills.mjs --root skills")
  assert.equal(pkg.scripts.typecheck, "tsc --noEmit")
  assert.equal(
    pkg.scripts.selftest,
    'node scripts/eval.mjs check --root skills && node --test scripts/lib/evals/*.test.mjs && node --test scripts/lib/*.test.mjs && node --test skills/bootstrap-project-harness/scripts/*.test.mjs && node --test scripts/check-staleness.test.mjs && node --test skills/rust-luminary/scripts/scan.test.mjs && node --test "src/**/*.test.ts" && node scripts/check-sensor-parity.mjs',
  )
  assert.deepEqual(pkg.devDependencies, TOOL_PREREQUISITES.devDependencies)
  assert.deepEqual(pkg.dependencies, TOOL_PREREQUISITES.dependencies)
  assert.deepEqual(pkg.dependencies, { commander: "15.1.0" })
  assert.equal(pkg.devDependencies["fast-check"], "5.0.1")
  assert.equal(pkg.devDependencies["@stryker-mutator/core"], "10.2.0")
  assert.equal(pkg.devDependencies.oxlint, "1.98.0")
  assert.equal(pkg.devDependencies["oxlint-tsgolint"], "7.1.2000")
  assert.equal(pkg.scripts.stryker, undefined)
  const lock = JSON.parse(readFileSync(join(REPO, "package-lock.json"), "utf8"))
  assert.deepEqual(lock.packages[""].dependencies, { commander: "15.1.0" })
  assert.deepEqual(lock.packages[""].devDependencies, pkg.devDependencies)
  const stryker = lock.packages["node_modules/@stryker-mutator/core"]
  assert.equal(stryker.version, "10.2.0")
  assert.equal(stryker.dev, true)
  assert.equal(stryker.license, "Apache-2.0")
  assert.equal(stryker.engines.node, ">=22.0.0")
  assert.equal(stryker.resolved, TOOL_PREREQUISITES.devOnlyTooling["@stryker-mutator/core"].resolved)
  assert.equal(stryker.integrity, TOOL_PREREQUISITES.devOnlyTooling["@stryker-mutator/core"].integrity)
  const nestedCommander = lock.packages["node_modules/@stryker-mutator/core/node_modules/commander"]
  assert.equal(nestedCommander.version, "14.0.3")
  assert.equal(nestedCommander.dev, true)
  assert.equal(nestedCommander.license, "MIT")
  const runtimeCommander = lock.packages["node_modules/commander"]
  assert.equal(runtimeCommander.version, "15.1.0")
  assert.equal(runtimeCommander.dev, undefined)
  const strykerConfig = JSON.parse(readFileSync(join(REPO, "stryker.config.json"), "utf8"))
  assert.match(strykerConfig.mutate[0], /^src\/capabilities\/evidence\/eligibility\.ts:\d+:\d+-\d+:\d+$/)
  assert.equal(strykerConfig.testRunner, "command")
  assert.match(strykerConfig.commandRunner.command, /^node --test scripts\/lib\/evidence-contract\.test\.mjs$/)
  assert.equal(strykerConfig.coverageAnalysis, "off")
  assert.equal(strykerConfig.concurrency, 1)
  assert.ok(strykerConfig.timeoutMS > 0 && strykerConfig.timeoutFactor > 0)
  assert.equal(strykerConfig.thresholds.break, null)
  const fastCheck = lock.packages["node_modules/fast-check"]
  assert.equal(fastCheck.version, "5.0.1")
  assert.equal(fastCheck.dev, true)
  assert.equal(fastCheck.license, "MIT")
  assert.equal(fastCheck.engines.node, ">=22.12.0")
  assert.equal(fastCheck.integrity, TOOL_PREREQUISITES.devOnlyTooling["fast-check"].integrity)
  assert.equal(fastCheck.resolved, TOOL_PREREQUISITES.devOnlyTooling["fast-check"].resolved)
  const pureRand = lock.packages["node_modules/pure-rand"]
  assert.equal(pureRand.version, "8.4.2")
  assert.equal(pureRand.dev, true)
  assert.equal(pureRand.license, "MIT")
  assert.equal(pureRand.integrity, TOOL_PREREQUISITES.devOnlyTooling["fast-check"].pureRand.integrity)
  assert.equal(pureRand.resolved, TOOL_PREREQUISITES.devOnlyTooling["fast-check"].pureRand.resolved)
  const oxlintTooling = TOOL_PREREQUISITES.devOnlyTooling.oxlint
  const tsgolintTooling = TOOL_PREREQUISITES.devOnlyTooling["oxlint-tsgolint"]
  const oxlint = lock.packages["node_modules/oxlint"]
  assert.equal(oxlint.version, "1.98.0")
  assert.equal(oxlint.dev, true)
  assert.equal(oxlint.license, "MIT")
  assert.equal(oxlint.engines.node, "^20.19.0 || >=22.12.0")
  assert.equal(oxlint.integrity, oxlintTooling.integrity)
  assert.equal(oxlint.resolved, oxlintTooling.resolved)
  const tsgolint = lock.packages["node_modules/oxlint-tsgolint"]
  assert.equal(tsgolint.version, "7.1.2000")
  assert.equal(tsgolint.dev, true)
  assert.equal(tsgolint.license, "MIT")
  assert.equal(tsgolint.integrity, tsgolintTooling.integrity)
  assert.equal(tsgolint.resolved, tsgolintTooling.resolved)
  for (const [name, entry] of Object.entries(lock.packages)) {
    if (!/^node_modules\/(?:@oxlint(?:-tsgolint)?\/|oxlint(?:-tsgolint)?$)/.test(name)) continue
    assert.equal(entry.dev, true, `${name} must stay dev-only`)
    assert.equal(entry.license, "MIT", `${name} license metadata`)
    assert.match(entry.integrity, /^sha512-[A-Za-z0-9+/=]+$/, `${name} integrity`)
  }
  assert.equal(TOOL_PREREQUISITES.runtimeDependency.name, "commander")
  assert.equal(TOOL_PREREQUISITES.runtimeDependency.version, "15.1.0")
  assert.equal(TOOL_PREREQUISITES.runtimeDependency.license, "MIT")
  assert.match(TOOL_PREREQUISITES.runtimeDependency.archivePolicy, /allowlisted closure/)
  assert.match(TOOL_PREREQUISITES.runtimeDependency.archivePolicy, /offline/)

  const pipeline = parsePipelineGates(readFileSync(join(REPO, "docs/pipeline.md"), "utf8"))
  assert.equal(
    pipeline.lint,
    "node scripts/validate-skills.mjs --root skills && npm ci --ignore-scripts --no-audit --no-fund --silent && npm run --silent boundaries",
  )
  assert.match(pipeline.selftest, /node scripts\/check-evidence\.mjs$/)
  assert.doesNotMatch(pipeline.selftest, /typecheck|check-catalog/)

  const hook = parseHookCommands(readFileSync(join(REPO, ".githooks/pre-commit"), "utf8"))
  assert.equal(hook.hasSetE, true)
  assert.ok(hook.commands.includes("node scripts/check-evidence.mjs"))
  assert.ok(hook.commands.includes("node --test scripts/check-staleness.test.mjs"))
  assert.ok(hook.commands.includes("node --test skills/rust-luminary/scripts/scan.test.mjs"))
  assert.ok(hook.commands.includes('node --test "src/**/*.test.ts"'))
  assert.equal(hook.commands.includes("npm run typecheck"), false)
  assert.equal(hook.commands.includes("node scripts/check-catalog.mjs"), false)
})

test("validator rejects duplicate IDs, unknown profiles, required downgrade and missing required checks in memory", () => {
  const sources = sourcesFor(REPO)

  const duplicate = structuredClone(CATALOG)
  duplicate.checks.push(structuredClone(duplicate.checks[0]))
  assert.ok(
    validateCatalog({ catalog: duplicate, sources }).some((finding) => finding.rule === "duplicate-check-id"),
  )

  const unknownProfile = structuredClone(CATALOG)
  unknownProfile.checks.find((entry) => entry.id === "typecheck").profiles.push("nightly")
  assert.ok(
    validateCatalog({ catalog: unknownProfile, sources }).some((finding) => finding.rule === "unknown-profile"),
  )

  const downgraded = structuredClone(CATALOG)
  downgraded.checks.find((entry) => entry.id === "validate-skills").classification = "advisory"
  assert.ok(
    validateCatalog({ catalog: downgraded, sources }).some(
      (finding) => finding.rule === "required-advisory-downgrade",
    ),
  )

  const missing = structuredClone(CATALOG)
  missing.checks = missing.checks.filter((entry) => entry.id !== "check-evidence")
  const missingFindings = validateCatalog({ catalog: missing, sources })
  assert.ok(
    missingFindings.some(
      (finding) => finding.rule === "missing-required-check" || finding.rule === "unknown-check",
    ),
  )

  const unsafeGlob = structuredClone(CATALOG)
  unsafeGlob.checks.find((entry) => entry.id === "typed-tests").testGlobs = [
    "src/**/*.test.ts; rm -rf",
  ]
  assert.ok(
    validateCatalog({ catalog: unsafeGlob, sources }).some((finding) => finding.rule === "unsafe-glob"),
  )

  const quotedArgv = structuredClone(CATALOG)
  quotedArgv.checks.find((entry) => entry.id === "typed-tests").argv[2] = '"src/**/*.test.ts"'
  assert.ok(
    validateCatalog({ catalog: quotedArgv, sources }).some(
      (finding) => finding.rule === "shell-in-argv",
    ),
  )

  const duplicated = structuredClone(CATALOG)
  const duplicateEntry = structuredClone(duplicated.checks.find((entry) => entry.id === "typed-tests"))
  duplicateEntry.id = "typed-tests-copy"
  duplicateEntry.profiles = ["full"]
  duplicated.checks.push(duplicateEntry)
  assert.ok(
    validateCatalog({ catalog: duplicated, sources }).some(
      (finding) => finding.rule === "duplicate-test-discovery",
    ),
  )
})

test("validator CLI rejects package, workflow, hook, pipeline, missing-script and empty-glob drift with exit 1", () => {
  const scenarios = [
    {
      name: "package drift",
      rule: /package-drift/,
      mutate: (root) => {
        const file = join(root, "package.json")
        const pkg = JSON.parse(readFileSync(file, "utf8"))
        pkg.scripts.lint = "node scripts/other.mjs"
        writeFileSync(file, `${JSON.stringify(pkg, null, 2)}\n`)
      },
    },
    {
      name: "workflow drift (missing step)",
      rule: /workflow-drift|intentional-difference-mismatch/,
      mutate: (root) => {
        const file = join(root, ".github/workflows/skills.yml")
        const text = readFileSync(file, "utf8")
        writeFileSync(file, text.replace("      - run: npm run typecheck\n", ""))
      },
    },
    {
      name: "workflow drift (missing release smoke step)",
      rule: /workflow-drift|intentional-difference-mismatch/,
      mutate: (root) => {
        const file = join(root, ".github/workflows/skills.yml")
        const text = readFileSync(file, "utf8")
        const step =
          "      # Portable release archive integrity/security and clean-consumer smoke:\n" +
          "      # model-free Node built-ins only, mandatory (no continue-on-error).\n" +
          "      - name: Portable release archive and clean-consumer smoke\n" +
          "        timeout-minutes: 10\n" +
          "        run: node scripts/check-consumer-smoke.mjs\n"
        assert.ok(text.includes(step), "fixture precondition: release smoke step missing from workflow")
        writeFileSync(file, text.replace(step, ""))
      },
    },
    {
      name: "runtime dependency version drift",
      rule: /package-drift/,
      mutate: (root) => {
        const file = join(root, "package.json")
        const pkg = JSON.parse(readFileSync(file, "utf8"))
        pkg.dependencies.commander = "^15.1.0"
        writeFileSync(file, `${JSON.stringify(pkg, null, 2)}\n`)
      },
    },
    {
      name: "unexpected runtime dependency",
      rule: /package-drift/,
      mutate: (root) => {
        const file = join(root, "package.json")
        const pkg = JSON.parse(readFileSync(file, "utf8"))
        pkg.dependencies.extra = "1.0.0"
        writeFileSync(file, `${JSON.stringify(pkg, null, 2)}\n`)
      },
    },
    {
      name: "dev dependency version drift",
      rule: /package-drift/,
      mutate: (root) => {
        const file = join(root, "package.json")
        const pkg = JSON.parse(readFileSync(file, "utf8"))
        pkg.devDependencies["fast-check"] = "^5.0.1"
        writeFileSync(file, `${JSON.stringify(pkg, null, 2)}\n`)
      },
    },
    {
      name: "unexpected dev dependency",
      rule: /package-drift/,
      mutate: (root) => {
        const file = join(root, "package.json")
        const pkg = JSON.parse(readFileSync(file, "utf8"))
        pkg.devDependencies.extra = "1.0.0"
        writeFileSync(file, `${JSON.stringify(pkg, null, 2)}\n`)
      },
    },
    {
      name: "stryker dev dependency version drift",
      rule: /package-drift/,
      mutate: (root) => {
        const file = join(root, "package.json")
        const pkg = JSON.parse(readFileSync(file, "utf8"))
        pkg.devDependencies["@stryker-mutator/core"] = "^10.2.0"
        writeFileSync(file, `${JSON.stringify(pkg, null, 2)}\n`)
      },
    },
    {
      name: "release package script drift",
      rule: /package-drift/,
      mutate: (root) => {
        const file = join(root, "package.json")
        const pkg = JSON.parse(readFileSync(file, "utf8"))
        pkg.scripts["release:check"] = "node scripts/other.mjs"
        writeFileSync(file, `${JSON.stringify(pkg, null, 2)}\n`)
      },
    },
    {
      name: "docs-assurance package script drift",
      rule: /package-drift/,
      mutate: (root) => {
        const file = join(root, "package.json")
        const pkg = JSON.parse(readFileSync(file, "utf8"))
        pkg.scripts["docs:check"] = "node scripts/other.mjs"
        writeFileSync(file, `${JSON.stringify(pkg, null, 2)}\n`)
      },
    },
    {
      name: "workflow drift (missing docs-assurance step)",
      rule: /workflow-drift|intentional-difference-mismatch/,
      mutate: (root) => {
        const file = join(root, ".github/workflows/skills.yml")
        const text = readFileSync(file, "utf8")
        const step =
          "      # Canonical docs links, diagram registry and SVG/Mermaid structure.\n" +
          "      - run: node scripts/check-docs-assurance.mjs\n"
        assert.ok(text.includes(step), "fixture precondition: docs-assurance step missing from workflow")
        writeFileSync(file, text.replace(step, ""))
      },
    },
    {
      name: "code-lint package script drift",
      rule: /package-drift/,
      mutate: (root) => {
        const file = join(root, "package.json")
        const pkg = JSON.parse(readFileSync(file, "utf8"))
        pkg.scripts["lint:code"] = "node scripts/other.mjs"
        writeFileSync(file, `${JSON.stringify(pkg, null, 2)}\n`)
      },
    },
    {
      name: "workflow drift (missing lint:code step)",
      rule: /workflow-drift|intentional-difference-mismatch/,
      mutate: (root) => {
        const file = join(root, ".github/workflows/skills.yml")
        const text = readFileSync(file, "utf8")
        assert.ok(text.includes("      - run: npm run lint:code\n"), "fixture precondition: lint:code step missing")
        writeFileSync(file, text.replace("      - run: npm run lint:code\n", ""))
      },
    },
    {
      name: "workflow continue-on-error on lint:code",
      rule: /workflow-drift/,
      mutate: (root) => {
        const file = join(root, ".github/workflows/skills.yml")
        const text = readFileSync(file, "utf8")
        writeFileSync(
          file,
          text.replace(
            "      - run: npm run lint:code\n",
            "      - run: npm run lint:code\n        continue-on-error: true\n",
          ),
        )
      },
    },
    {
      name: "security:deps package script drift",
      rule: /package-drift/,
      mutate: (root) => {
        const file = join(root, "package.json")
        const pkg = JSON.parse(readFileSync(file, "utf8"))
        pkg.scripts["security:deps"] = "node scripts/other.mjs"
        writeFileSync(file, `${JSON.stringify(pkg, null, 2)}\n`)
      },
    },
    {
      name: "workflow drift (missing security:deps step)",
      rule: /workflow-drift|intentional-difference-mismatch/,
      mutate: (root) => {
        const file = join(root, ".github/workflows/skills.yml")
        const text = readFileSync(file, "utf8")
        assert.ok(text.includes("      - run: npm run security:deps\n"), "fixture precondition: security:deps step missing")
        writeFileSync(file, text.replace("      - run: npm run security:deps\n", ""))
      },
    },
    {
      name: "workflow continue-on-error on security:deps",
      rule: /workflow-drift/,
      mutate: (root) => {
        const file = join(root, ".github/workflows/skills.yml")
        const text = readFileSync(file, "utf8")
        writeFileSync(
          file,
          text.replace(
            "      - run: npm run security:deps\n",
            "      - run: npm run security:deps\n        continue-on-error: true\n",
          ),
        )
      },
    },
    {
      name: "workflow continue-on-error on docs assurance",
      rule: /workflow-drift/,
      mutate: (root) => {
        const file = join(root, ".github/workflows/skills.yml")
        const text = readFileSync(file, "utf8")
        writeFileSync(
          file,
          text.replace(
            "      - run: node scripts/check-docs-assurance.mjs\n",
            "      - run: node scripts/check-docs-assurance.mjs\n        continue-on-error: true\n",
          ),
        )
      },
    },
    {
      name: "missing docs-assurance script",
      rule: /missing-file/,
      mutate: (root) => unlinkSync(join(root, "scripts/check-docs-assurance.mjs")),
    },
    {
      name: "workflow continue-on-error",
      rule: /workflow-drift/,
      mutate: (root) => {
        const file = join(root, ".github/workflows/skills.yml")
        const text = readFileSync(file, "utf8")
        writeFileSync(
          file,
          text.replace("      - run: node scripts/check-catalog.mjs\n", "      - run: node scripts/check-catalog.mjs\n        continue-on-error: true\n"),
        )
      },
    },
    {
      name: "workflow leaks local-only check-evidence",
      rule: /intentional-difference-mismatch|workflow-drift/,
      mutate: (root) => {
        const file = join(root, ".github/workflows/skills.yml")
        const text = readFileSync(file, "utf8")
        writeFileSync(file, text.replace("      - run: node scripts/check-sensor-parity.mjs\n", "      - run: node scripts/check-sensor-parity.mjs\n      - run: node scripts/check-evidence.mjs\n"))
      },
    },
    {
      name: "hook drift",
      rule: /hook-drift|intentional-difference-mismatch/,
      mutate: (root) => {
        const file = join(root, ".githooks/pre-commit")
        writeFileSync(file, readFileSync(file, "utf8").replace("node scripts/check-evidence.mjs > /dev/null\n", ""))
      },
    },
    {
      name: "pipeline drift",
      rule: /pipeline-drift|intentional-difference-mismatch/,
      mutate: (root) => {
        const file = join(root, "docs/pipeline.md")
        writeFileSync(
          file,
          readFileSync(file, "utf8").replace(" && node scripts/check-evidence.mjs\n", "\n"),
        )
      },
    },
    {
      name: "missing script",
      rule: /missing-file/,
      mutate: (root) => unlinkSync(join(root, "scripts/validate-skills.mjs")),
    },
    {
      name: "empty test glob",
      rule: /empty-test-glob/,
      mutate: (root) => unlinkSync(join(root, "scripts/lib/evals/fixture.test.mjs")),
    },
    {
      name: "empty typed test glob",
      rule: /empty-test-glob/,
      mutate: (root) => unlinkSync(join(root, "src/kernel/contracts/markdown.test.ts")),
    },
    {
      name: "empty standalone staleness suite glob",
      rule: /empty-test-glob/,
      mutate: (root) => unlinkSync(join(root, "scripts/check-staleness.test.mjs")),
    },
    {
      name: "empty standalone rust-luminary suite glob",
      rule: /empty-test-glob/,
      mutate: (root) => unlinkSync(join(root, "skills/rust-luminary/scripts/scan.test.mjs")),
    },
    {
      name: "workflow path filter on pull_request",
      rule: /workflow-path-filter/,
      mutate: (root) => {
        const file = join(root, ".github/workflows/skills.yml")
        const text = readFileSync(file, "utf8")
        const from = "  pull_request:\n"
        assert.ok(text.includes(from), "fixture precondition: pull_request trigger missing")
        writeFileSync(file, text.replace(from, "  pull_request:\n    paths:\n      - skills/**\n"))
      },
    },
    {
      name: "workflow non-Linux runner",
      rule: /workflow-runner/,
      mutate: (root) => {
        const file = join(root, ".github/workflows/skills.yml")
        const text = readFileSync(file, "utf8")
        assert.ok(text.includes("runs-on: ubuntu-24.04"), "fixture precondition: pinned runner missing")
        writeFileSync(file, text.replace("runs-on: ubuntu-24.04", "runs-on: macos-15"))
      },
    },
    {
      name: "workflow matrix on a work job",
      rule: /workflow-matrix/,
      mutate: (root) => {
        const file = join(root, ".github/workflows/skills.yml")
        const text = readFileSync(file, "utf8")
        const from = "  tests:\n    runs-on: ubuntu-24.04\n"
        assert.ok(text.includes(from), "fixture precondition: tests job header missing")
        writeFileSync(
          file,
          text.replace(from, `${from}    strategy:\n      matrix:\n        node: [24]\n`),
        )
      },
    },
    {
      name: "workflow write permission",
      rule: /workflow-permissions/,
      mutate: (root) => {
        const file = join(root, ".github/workflows/skills.yml")
        const text = readFileSync(file, "utf8")
        assert.ok(text.includes("  contents: read"), "fixture precondition: read permission missing")
        writeFileSync(file, text.replace("  contents: read", "  contents: write"))
      },
    },
    {
      name: "workflow missing read-only permissions",
      rule: /workflow-permissions/,
      mutate: (root) => {
        const file = join(root, ".github/workflows/skills.yml")
        const text = readFileSync(file, "utf8")
        const block = "permissions:\n  contents: read\n\n"
        assert.ok(text.includes(block), "fixture precondition: top-level permissions missing")
        writeFileSync(file, text.replace(block, ""))
      },
    },
    {
      name: "workflow unpinned action",
      rule: /workflow-action-pin/,
      mutate: (root) => {
        const file = join(root, ".github/workflows/skills.yml")
        const text = readFileSync(file, "utf8")
        const sha = "actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1"
        assert.ok(text.includes(sha), "fixture precondition: pinned checkout missing")
        writeFileSync(file, text.replace(sha, "actions/checkout@v7.0.1"))
      },
    },
    {
      name: "workflow duplicated mandatory command",
      rule: /workflow-drift/,
      mutate: (root) => {
        const file = join(root, ".github/workflows/skills.yml")
        const text = readFileSync(file, "utf8")
        const line = "      - run: npm run lint:code\n"
        assert.ok(text.includes(line), "fixture precondition: lint:code step missing")
        writeFileSync(file, text.replace(line, `${line}${line}`))
      },
    },
    {
      name: "workflow aggregate not always",
      rule: /workflow-aggregate/,
      mutate: (root) => {
        const file = join(root, ".github/workflows/skills.yml")
        const text = readFileSync(file, "utf8")
        assert.ok(text.includes("    if: always()\n"), "fixture precondition: aggregate if missing")
        writeFileSync(file, text.replace("    if: always()\n", "    if: success()\n"))
      },
    },
    {
      name: "workflow aggregate weak result env",
      rule: /workflow-aggregate/,
      mutate: (root) => {
        const file = join(root, ".github/workflows/skills.yml")
        const text = readFileSync(file, "utf8")
        const env = "          STATIC_RESULT: ${{ needs.static.result }}\n"
        assert.ok(text.includes(env), "fixture precondition: aggregate result env missing")
        writeFileSync(file, text.replace(env, "          STATIC_RESULT: ${{ github.event_name }}\n"))
      },
    },
  ]

  for (const scenario of scenarios) {
    const root = makeValidFixture()
    try {
      const clean = runCatalogCli(root)
      assert.equal(clean.status, 0, `${scenario.name} baseline: ${clean.stdout}${clean.stderr}`)
      scenario.mutate(root)
      const result = runCatalogCli(root)
      assert.equal(result.status, 1, `${scenario.name}: ${result.stdout}${result.stderr}`)
      assert.match(result.stdout, scenario.rule, scenario.name)
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  }
})

test("validator CLI exits 2 on usage, unreadable and unparseable inputs", () => {
  const usage = runCatalogCli(null, ["--bad-flag"])
  assert.equal(usage.status, 2)
  assert.match(usage.stderr, /unknown option/)

  const root = makeValidFixture()
  try {
    writeFileSync(join(root, "package.json"), "{ not json")
    const malformed = runCatalogCli(root)
    assert.equal(malformed.status, 2)
    assert.match(malformed.stderr, /check-catalog:/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }

  const missingRoot = mkdtempSync(join(tmpdir(), "check-catalog-missing-"))
  try {
    const missing = runCatalogCli(missingRoot)
    assert.equal(missing.status, 2)
    assert.match(missing.stderr, /check-catalog:/)
  } finally {
    rmSync(missingRoot, { recursive: true, force: true })
  }
})

function git(cwd, args, allowFailure = false) {
  const result = spawnSync("git", args, {
    cwd,
    encoding: "utf8",
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: "fixture",
      GIT_AUTHOR_EMAIL: "fixture@example.invalid",
      GIT_COMMITTER_NAME: "fixture",
      GIT_COMMITTER_EMAIL: "fixture@example.invalid",
    },
  })
  if (!allowFailure) {
    assert.equal(result.status, 0, `git ${args.join(" ")} failed: ${result.stderr}`)
  }
  return result
}

function initRepo() {
  const root = mkdtempSync(join(tmpdir(), "changed-specs-repo-"))
  git(root, ["init", "-b", "main"])
  git(root, ["config", "user.name", "fixture"])
  git(root, ["config", "user.email", "fixture@example.invalid"])
  git(root, ["config", "commit.gpgsign", "false"])
  return root
}

function commitAll(root, message) {
  git(root, ["add", "-A"])
  git(root, ["commit", "-m", message])
  return git(root, ["rev-parse", "HEAD"]).stdout.trim()
}

function runChangedSpecs(root, args, cli = CHANGED_SPECS_CLI) {
  return spawnSync(process.execPath, [cli, ...args], { cwd: root, encoding: "utf8" })
}

function validSpec(id, task, file) {
  return [
    "---",
    `id: ${id}`,
    "status: ready",
    `task: TASK-${task}`,
    "files:",
    `  - ${file}`,
    "depends_on: []",
    "blocks: []",
    "---",
    "",
    `# ${id}`,
    "",
    "## Acceptance Criteria",
    "1. The contract holds.",
    "",
  ].join("\n")
}

test("check-changed-specs rejects missing, empty and invalid base as usage errors", () => {
  const root = initRepo()
  try {
    write(root, "README.md", "base\n")
    const base = commitAll(root, "base")

    for (const args of [[], ["--base"], ["--base", ""], ["--base", "   "], ["--base", "--help"], ["--base", "deadbeef-not-a-ref"], ["--unexpected"]]) {
      const result = runChangedSpecs(root, args)
      assert.equal(result.status, 2, `${JSON.stringify(args)} → ${result.status}\n${result.stdout}${result.stderr}`)
      assert.match(result.stderr, /check-changed-specs:/)
    }
    const help = runChangedSpecs(root, ["--help"])
    assert.equal(help.status, 0)
    assert.match(help.stdout, /Usage: node scripts\/check-changed-specs\.mjs --base <ref>/)

    const validUnchanged = runChangedSpecs(root, ["--base", base])
    assert.equal(validUnchanged.status, 0, validUnchanged.stdout + validUnchanged.stderr)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test("check-changed-specs exits 0 explicitly when the valid base has no changed specs", () => {
  const root = initRepo()
  try {
    write(root, "docs/specs/active/SPEC-9000-old.md", "old\n")
    const base = commitAll(root, "base")
    const result = runChangedSpecs(root, ["--base", base])
    assert.equal(result.status, 0, result.stdout + result.stderr)
    assert.match(result.stdout, new RegExp(`no changed specs against ${base}`))
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test("check-changed-specs fails nonzero on a failing changed spec and passes a valid one", () => {
  const root = initRepo()
  try {
    write(root, "README.md", "base\n")
    const base = commitAll(root, "base")

    write(root, "backlog/tasks/task-9001 - demo.md", "# demo\n")
    const goodPath = "docs/specs/active/SPEC-9001-good.md"
    write(root, goodPath, validSpec("SPEC-9001", 9001, goodPath))
    const goodSha = commitAll(root, "good spec")
    const good = runChangedSpecs(root, ["--base", base])
    assert.equal(good.status, 0, good.stdout + good.stderr)
    assert.match(good.stdout, /changed spec\(s\) ok/)

    write(root, "docs/specs/active/SPEC-9002-bad.md", "---\nid: SPEC-9002\nstatus: ready\n---\n\n# Bad\n")
    commitAll(root, "bad spec")
    const bad = runChangedSpecs(root, ["--base", goodSha])
    assert.equal(bad.status, 1, bad.stdout + bad.stderr)
    assert.match(bad.stderr, /changed spec\(s\) failed/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test("check-changed-specs preserves spaces, newlines and renamed paths as direct argv", () => {
  const root = initRepo()
  try {
    write(root, "docs/specs/active/SPEC-9003-old.md", "old spec\n")
    const base = commitAll(root, "base")

    const spacePath = "docs/specs/active/SPEC-9004-space name.md"
    const newlinePath = "docs/specs/active/SPEC-9005-line\nbreak.md"
    const renamedPath = "docs/specs/active/SPEC-9003-renamed space.md"
    write(root, spacePath, "space\n")
    write(root, newlinePath, "newline\n")
    git(root, ["mv", "docs/specs/active/SPEC-9003-old.md", renamedPath])

    const helperDest = "scripts/check-changed-specs.mjs"
    write(root, helperDest, readFileSync(CHANGED_SPECS_CLI, "utf8"))
    write(
      root,
      "scripts/spec-check.mjs",
      [
        'import { appendFileSync } from "node:fs"',
        'import { fileURLToPath } from "node:url"',
        'const log = fileURLToPath(new URL("./spec-check-args.jsonl", import.meta.url))',
        'appendFileSync(log, JSON.stringify(process.argv.slice(2)) + "\\n")',
        "process.exit(0)",
        "",
      ].join("\n"),
    )
    commitAll(root, "changed specs")

    const copiedHelper = join(root, helperDest)
    const result = runChangedSpecs(root, ["--base", base], copiedHelper)
    assert.equal(result.status, 0, result.stdout + result.stderr)
    const lines = readFileSync(join(root, "scripts/spec-check-args.jsonl"), "utf8").trim().split("\n")
    const calls = lines.map((line) => JSON.parse(line))
    const seen = []
    for (const args of calls) {
      assert.equal(args.length, 4)
      assert.equal(args[0], "--spec")
      assert.equal(args[2], "--base")
      assert.equal(args[3], base)
      seen.push(args[1])
    }
    assert.deepEqual(seen.sort(), [spacePath, newlinePath, renamedPath].sort())
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
