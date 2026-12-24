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
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, relative, resolve, sep } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import boundaryConfig from "../../.dependency-cruiser.mjs"
import {
  CATALOG,
  HOOK,
  PACKAGE_SCRIPTS,
  TOOL_PREREQUISITES,
  WORKFLOW,
} from "./check-catalog.mjs"

// SPEC-0192 model-free guardrail baseline.
//
// Verifies the current strict TypeScript configuration, mandatory CI/catalog
// wiring, dependency-cruiser rule structure and explicit debt exceptions, the
// maintained legacy/portable/frozen inventory, and bounded positive/negative
// fixtures using the pinned local TypeScript and dependency-cruiser binaries
// plus Node 24 native `.ts` execution. Fixtures live only under the OS temp
// directory and are cleaned up; no repository or global state is written and
// no network, npx or model call is used.
//
// The inventory baseline is a snapshot (SPEC-0192/0193). Additive slices may add
// strict `.ts` modules, tests, fixtures or strict boundary rules (e.g. SPEC-0194/
// SPEC-0195), so typed-module/test/fixture assertions are presence/minimum
// checks; legacy production `.mjs` counts, wrappers, debt edges, frozen corpora
// and required core rules remain exact ratchets.

const here = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(here, "..", "..")

const TYPED_MODULES = [
  "src/capabilities/evidence/assurance-projection.ts",
  "src/capabilities/evidence/context.ts",
  "src/capabilities/evidence/review-ready.ts",
  "src/capabilities/evidence/store.ts",
  "src/capabilities/evidence/tdd-signature.ts",
  "src/capabilities/exploration/experiment-contract.ts",
  "src/capabilities/profiles/activation.ts",
  "src/capabilities/profiles/builtins.ts",
  "src/capabilities/profiles/discovery.ts",
  "src/capabilities/profiles/first-run.ts",
  "src/capabilities/profiles/model.ts",
  "src/capabilities/profiles/resolver.ts",
  "src/kernel/contracts/markdown.ts",
]

const REQUIRED_COMPILER_OPTIONS = {
  target: "ES2024",
  module: "NodeNext",
  moduleResolution: "NodeNext",
  lib: ["ES2024"],
  types: ["node"],
  strict: true,
  noEmit: true,
  verbatimModuleSyntax: true,
  noUncheckedIndexedAccess: true,
  exactOptionalPropertyTypes: true,
  erasableSyntaxOnly: true,
  noImplicitOverride: true,
  noFallthroughCasesInSwitch: true,
  forceConsistentCasingInFileNames: true,
  allowImportingTsExtensions: true,
}

const EXPECTED_RULES = [
  "kernel-purity",
  "kernel-inward-only",
  "capability-purity",
  "adapter-purity",
  "cli-library-confinement",
  "no-circular",
  "domain-no-eval-lab",
  "debt-eval-economics-lab",
  "debt-review-enforcement-e3-verdict",
  "skill-scripts-self-contained",
  "repo-runtime-no-skills",
  "debt-implementation-receipt-bootstrap-operational",
]

const EXPECTED_DEBT_IMPORTS = [
  {
    file: "scripts/lib/eval-economics.mjs",
    imports: ['from "./evals/cache.mjs"', 'from "./evals/runcheck.mjs"'],
  },
  {
    file: "scripts/lib/review-enforcement-e3.mjs",
    imports: ['from "./evals/verdict.mjs"'],
  },
  {
    file: "scripts/lib/implementation-receipt.mjs",
    imports: ['from "../../skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs"'],
  },
]

function read(rel) {
  return readFileSync(join(REPO, rel), "utf8")
}

function readJson(rel) {
  return JSON.parse(read(rel))
}

function walkFiles(root, predicate = () => true) {
  const out = []
  const visit = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) visit(full)
      else if (entry.isFile() && predicate(full)) out.push(relative(root, full).split(sep).join("/"))
    }
  }
  visit(root)
  return out.sort()
}

function flatFiles(rel) {
  return readdirSync(join(REPO, rel), { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .sort()
}

function countFiles(rel, predicate = () => true) {
  return walkFiles(join(REPO, rel), predicate).length
}

function findLocalPackage(name) {
  let dir = REPO
  while (true) {
    const candidate = join(dir, "node_modules", name)
    if (existsSync(join(candidate, "package.json"))) return candidate
    const parent = dirname(dir)
    if (parent === dir) break
    dir = parent
  }
  throw new Error(
    `pinned local package ${name} was not found under node_modules from ${REPO}; run npm ci --ignore-scripts --no-audit --no-fund`,
  )
}

function localTools() {
  const packageJson = readJson("package.json")
  const tsDir = findLocalPackage("typescript")
  const nodeModules = dirname(tsDir)
  for (const [name, expected] of Object.entries(packageJson.devDependencies ?? {})) {
    const pkgFile = join(nodeModules, name, "package.json")
    assert.ok(existsSync(pkgFile), `pinned dev dependency ${name} must be installed locally`)
    const installed = JSON.parse(readFileSync(pkgFile, "utf8")).version
    assert.equal(installed, expected, `${name} must match the pinned package.json version`)
  }
  return {
    nodeModules,
    tscBin: join(nodeModules, "typescript", "bin", "tsc"),
    dcBin: join(nodeModules, "dependency-cruiser", "bin", "dependency-cruiser.mjs"),
  }
}

function makeTempRoot(t, prefix) {
  const root = mkdtempSync(join(tmpdir(), prefix))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  return root
}

function writeFixture(root, files) {
  for (const [rel, text] of Object.entries(files)) {
    const full = join(root, rel)
    mkdirSync(dirname(full), { recursive: true })
    writeFileSync(full, text)
  }
}

function fixtureTsconfig(nodeModules) {
  const repo = readJson("tsconfig.json")
  return `${JSON.stringify(
    {
      ...repo,
      compilerOptions: {
        ...repo.compilerOptions,
        typeRoots: [join(nodeModules, "@types")],
      },
    },
    null,
    2,
  )}\n`
}

function run(command, args, options = {}) {
  return spawnSync(command, args, { encoding: "utf8", ...options })
}

function combined(result) {
  return `${result.stdout ?? ""}${result.stderr ?? ""}`
}

test("tsconfig retains strict Node 24 erasable flags and includes the maintained src typed modules", () => {
  const tsconfig = readJson("tsconfig.json")
  for (const [key, expected] of Object.entries(REQUIRED_COMPILER_OPTIONS)) {
    assert.deepEqual(
      tsconfig.compilerOptions[key],
      expected,
      `tsconfig compilerOptions.${key} must remain ${JSON.stringify(expected)}`,
    )
  }
  assert.deepEqual(tsconfig.include, ["src/**/*.ts"])

  const srcFiles = walkFiles(join(REPO, "src")).map((file) => `src/${file}`)
  assert.equal(TYPED_MODULES.length, 13)
  for (const baselineModule of TYPED_MODULES) {
    assert.ok(srcFiles.includes(baselineModule), `baseline typed module ${baselineModule} must remain present`)
  }
  assert.equal(srcFiles.length >= TYPED_MODULES.length, true)
  assert.equal(srcFiles.some((file) => !file.endsWith(".ts")), false)
  assert.equal(
    srcFiles.every((file) =>
      /^src\/(capabilities|kernel|cli|adapters)\//.test(file),
    ),
    true,
  )
})

test("typecheck and boundary gates are mandatory in package, CI workflow and check catalog", () => {
  const packageJson = readJson("package.json")
  assert.equal(packageJson.type, "module")
  assert.equal(packageJson.engines?.node, TOOL_PREREQUISITES.node)
  assert.equal(packageJson.engines.node, ">=24")
  // Runtime dependencies stay zero by default; any runtime dependency must be
  // an exact pinned version explicitly recorded in an accepted ADR (ADR-0011).
  const runtimeDependencies = Object.entries(packageJson.dependencies ?? {})
  if (runtimeDependencies.length > 0) {
    const adrDir = join(REPO, "docs", "decisions")
    const adrText = readdirSync(adrDir)
      .filter((name) => /^ADR-\d{4}-.*\.md$/.test(name))
      .map((name) => readFileSync(join(adrDir, name), "utf8"))
      .join("\n")
    for (const [name, version] of runtimeDependencies) {
      assert.equal(typeof version, "string", `runtime dependency ${name} must be an exact pin`)
      assert.match(version, /^\d+\.\d+\.\d+$/, `runtime dependency ${name} must be an exact version`)
      assert.ok(
        adrText.includes(`${name}@${version}`),
        `runtime dependency ${name}@${version} must be recorded in an ADR`,
      )
    }
  }
  assert.deepEqual(packageJson.devDependencies, TOOL_PREREQUISITES.devDependencies)
  assert.equal(packageJson.scripts.typecheck, "tsc --noEmit")
  assert.equal(
    packageJson.scripts.boundaries,
    "depcruise --config .dependency-cruiser.mjs src scripts bin skills/*/scripts",
  )
  assert.equal(Object.hasOwn(packageJson.scripts, "build"), false)

  const workflow = read(".github/workflows/skills.yml")
  assert.match(workflow, /^\s*-\s+run: npm run boundaries\s*$/m)
  assert.match(workflow, /^\s*-\s+run: npm run typecheck\s*$/m)
  assert.match(workflow, /^\s*-\s+run: node scripts\/check-catalog\.mjs\s*$/m)
  assert.doesNotMatch(workflow, /continue-on-error:\s*true/)

  const typecheck = CATALOG.checks.find((entry) => entry.id === "typecheck")
  assert.ok(typecheck)
  assert.equal(typecheck.modality, "model-free")
  assert.equal(typecheck.classification, "required")
  assert.equal(typecheck.effect, "read-only")
  assert.deepEqual(typecheck.argv, ["tsc", "--noEmit"])
  assert.deepEqual(typecheck.files, ["tsconfig.json"])
  assert.equal(typecheck.owner, "typescript-core")
  for (const profile of ["fast", "full", "ci"]) assert.ok(typecheck.profiles.includes(profile))
  assert.equal(typecheck.profiles.includes("hook"), false)

  const boundaries = CATALOG.checks.find((entry) => entry.id === "boundaries")
  assert.ok(boundaries)
  assert.equal(boundaries.modality, "model-free")
  assert.equal(boundaries.classification, "required")
  assert.equal(boundaries.effect, "read-only")
  assert.deepEqual(boundaries.argv, [
    "depcruise",
    "--config",
    ".dependency-cruiser.mjs",
    "src",
    "scripts",
    "bin",
    "skills/*/scripts",
  ])
  assert.ok(boundaries.files.includes(".dependency-cruiser.mjs"))
  assert.equal(boundaries.owner, "architecture")
  for (const profile of ["fast", "full", "ci", "hook"]) assert.ok(boundaries.profiles.includes(profile))

  assert.deepEqual(PACKAGE_SCRIPTS.typecheck, [{ entry: "typecheck" }])
  assert.deepEqual(PACKAGE_SCRIPTS.boundaries, [{ entry: "boundaries" }])
  assert.ok(
    CATALOG.pipeline.lint.some(
      (segment) => Array.isArray(segment.argv) && segment.argv.join(" ") === "npm run --silent boundaries",
    ),
  )
  assert.ok(HOOK.steps.some((step) => step.entry === "boundaries"))
  assert.equal(HOOK.steps.some((step) => step.entry === "typecheck"), false)
  assert.ok(WORKFLOW.steps.some((step) => step.entry === "boundaries"))
  assert.ok(WORKFLOW.steps.some((step) => step.entry === "typecheck"))

  const parity = run(process.execPath, [join(REPO, "scripts", "check-catalog.mjs")], { cwd: REPO })
  assert.equal(parity.status, 0, combined(parity))
  assert.match(
    parity.stdout.trim(),
    /^ok check catalog — \d+ checks, \d+ profiles, \d+ intentional differences; 0 errors, 0 warnings$/,
  )
})

test("test discovery wires both standalone suites and the quoted recursive typed glob without duplicates", () => {
  const packageJson = readJson("package.json")
  const selftest = packageJson.scripts.selftest.split(" && ")
  const legacyCommands = [
    "node --test scripts/lib/evals/*.test.mjs",
    "node --test scripts/lib/*.test.mjs",
    "node --test skills/bootstrap-project-harness/scripts/*.test.mjs",
  ]
  const wiredCommands = [
    "node --test scripts/check-staleness.test.mjs",
    "node --test skills/rust-luminary/scripts/scan.test.mjs",
    'node --test "src/**/*.test.ts"',
  ]
  for (const command of [...legacyCommands, ...wiredCommands]) {
    assert.equal(selftest.filter((item) => item === command).length, 1, `selftest runs ${command} once`)
  }
  assert.equal(new Set(selftest).size, selftest.length, "selftest has no duplicate command")

  const workflow = read(".github/workflows/skills.yml")
  for (const command of wiredCommands) {
    assert.ok(workflow.includes(`- run: ${command}\n`), `workflow runs ${command}`)
  }
  const hook = read(".githooks/pre-commit")
  for (const command of wiredCommands) {
    assert.ok(hook.includes(`${command} > /dev/null\n`), `hook runs ${command}`)
  }

  const byId = new Map(CATALOG.checks.map((entry) => [entry.id, entry]))
  const expected = [
    {
      id: "staleness-tests",
      argv: ["node", "--test", "scripts/check-staleness.test.mjs"],
      files: ["scripts/check-staleness.test.mjs"],
      testGlobs: ["scripts/check-staleness.test.mjs"],
    },
    {
      id: "rust-luminary-tests",
      argv: ["node", "--test", "skills/rust-luminary/scripts/scan.test.mjs"],
      files: ["skills/rust-luminary/scripts/scan.test.mjs"],
      testGlobs: ["skills/rust-luminary/scripts/scan.test.mjs"],
    },
    {
      id: "typed-tests",
      argv: ["node", "--test", "src/**/*.test.ts"],
      files: ["src/**/*.test.ts"],
      testGlobs: ["src/**/*.test.ts"],
    },
  ]
  for (const item of expected) {
    const entry = byId.get(item.id)
    assert.ok(entry, `catalog defines ${item.id}`)
    assert.deepEqual(entry.argv, item.argv)
    assert.deepEqual(entry.files, item.files)
    assert.deepEqual(entry.testGlobs, item.testGlobs)
    assert.equal(entry.modality, "model-free")
    assert.equal(entry.classification, "required")
    for (const profile of ["full", "ci", "hook"]) assert.ok(entry.profiles.includes(profile))
    assert.ok(PACKAGE_SCRIPTS.selftest.some((segment) => segment.entry === item.id))
    assert.ok(HOOK.steps.some((step) => step.entry === item.id))
    assert.ok(WORKFLOW.steps.some((step) => step.entry === item.id))
  }

  const typedTests = walkFiles(join(REPO, "src"), (file) => file.endsWith(".test.ts"))
  const expectedTypedTests = [
    "capabilities/evidence/context-decomposition.test.ts",
    "kernel/contracts/markdown.test.ts",
  ]
  for (const expected of expectedTypedTests) {
    assert.ok(typedTests.includes(expected), `typed test discovery must include ${expected}`)
  }
  assert.equal(typedTests.length >= expectedTypedTests.length, true)
  assert.equal(countFiles("scripts", (file) => file.endsWith(".test.ts")), 0)
  assert.equal(countFiles("scripts", (file) => file.endsWith(".test.mjs")) >= 86, true)
  assert.equal(countFiles("skills", (file) => file.includes("/scripts/") && file.endsWith(".test.mjs")), 10)
  assert.equal(
    countFiles("skills/bootstrap-project-harness/scripts", (file) => file.endsWith(".test.mjs")),
    9,
  )
  assert.equal(
    countFiles("skills/rust-luminary/scripts", (file) => file.endsWith(".test.mjs")),
    1,
  )
  assert.equal(countFiles("evals", (file) => file.includes("/fixtures/") && file.endsWith(".test.ts")), 2)
})

test("legacy inventory, wrappers and dependency-cruiser exceptions match the baseline files", () => {
  const topScripts = flatFiles("scripts").filter(
    (name) => name.endsWith(".mjs") && !name.endsWith(".test.mjs"),
  )
  assert.equal(topScripts.length, 53)
  assert.equal(topScripts.includes("eval.mjs"), true)
  assert.equal(topScripts.includes("check-catalog.mjs"), true)
  assert.equal(topScripts.includes("check-code-lint.mjs"), true)
  assert.equal(topScripts.includes("check-dependency-baseline.mjs"), true)
  assert.equal(topScripts.includes("spec-check.mjs"), true)
  assert.equal(topScripts.includes("check-staleness.test.mjs"), false)

  const topScriptTests = flatFiles("scripts").filter((name) => name.endsWith(".test.mjs"))
  assert.deepEqual(topScriptTests, ["check-staleness.test.mjs"])

  const libModules = flatFiles("scripts/lib").filter(
    (name) => name.endsWith(".mjs") && !name.endsWith(".test.mjs"),
  )
  assert.equal(libModules.length, 39)
  const libTests = flatFiles("scripts/lib").filter((name) => name.endsWith(".test.mjs"))
  assert.equal(libTests.length >= 60, true)
  assert.equal(libTests.includes("activation-characterization.test.mjs"), true)
  assert.equal(libTests.includes("code-lint.test.mjs"), true)
  assert.equal(libTests.includes("dependency-baseline.test.mjs"), true)
  assert.equal(libTests.includes("typescript-migration-rules.test.mjs"), true)
  assert.equal(libTests.includes("test-integrity.test.mjs"), true)

  const evalLabModules = flatFiles("scripts/lib/evals").filter(
    (name) => name.endsWith(".mjs") && !name.endsWith(".test.mjs"),
  )
  assert.equal(evalLabModules.length, 24)
  assert.equal(flatFiles("scripts/lib/evals").filter((name) => name.endsWith(".test.mjs")).length, 26)

  assert.equal(existsSync(join(REPO, "bin", "peritia.mjs")), true)

  const skillMjs = walkFiles(
    join(REPO, "skills"),
    (file) => file.includes("/scripts/") && file.endsWith(".mjs") && !file.endsWith(".test.mjs"),
  )
  assert.equal(skillMjs.length, 7)
  assert.equal(
    walkFiles(join(REPO, "skills"), (file) => file.includes("/scripts/") && file.endsWith(".py")).length,
    10,
  )
  assert.equal(
    walkFiles(join(REPO, "skills"), (file) => file.includes("/scripts/") && file.endsWith(".test.mjs")).length,
    10,
  )

  const tddWrapper = read("scripts/lib/tdd-signature.mjs")
  assert.match(tddWrapper, /from "\.\.\/\.\.\/src\/capabilities\/evidence\/tdd-signature\.ts"/)
  for (const name of ["SIGNATURE_VERSION", "classifyPath", "parseEvents", "signature"]) {
    assert.match(tddWrapper, new RegExp(`\\b${name}\\b`))
  }
  const speccheckWrapper = read("scripts/lib/evals/speccheck.mjs")
  assert.match(
    speccheckWrapper,
    /import \{ asListForCorpus, parseFrontmatter, section \} from "\.\.\/\.\.\/\.\.\/src\/kernel\/contracts\/markdown\.ts"/,
  )
  assert.match(speccheckWrapper, /export \{ asListForCorpus, parseFrontmatter, section \}/)

  for (const debt of EXPECTED_DEBT_IMPORTS) {
    const text = read(debt.file)
    for (const expected of debt.imports) assert.ok(text.includes(expected), `${debt.file} must contain ${expected}`)
  }

  const rules = boundaryConfig.forbidden
  const ruleNames = rules.map((rule) => rule.name)
  assert.equal(new Set(ruleNames).size, ruleNames.length, "boundary rule names must be unique")
  for (const required of EXPECTED_RULES) {
    assert.ok(ruleNames.includes(required), `required baseline boundary rule ${required} must remain present`)
  }
  for (const rule of rules) assert.equal(rule.severity, "error", `${rule.name} must stay a strict error`)
  const byName = Object.fromEntries(rules.map((rule) => [rule.name, rule]))

  assert.equal(byName["kernel-purity"].from.path, "^src/kernel/")
  const effectPattern = new RegExp(byName["kernel-purity"].to.path)
  for (const effect of ["fs", "node:fs", "child_process", "node:http", "dgram", "worker_threads", "sqlite"]) {
    assert.equal(effectPattern.test(effect), true, `kernel-purity must reject ${effect}`)
  }
  for (const allowed of ["crypto", "node:crypto"]) {
    assert.equal(effectPattern.test(allowed), false, `kernel-purity must not reject ${allowed}`)
  }

  assert.equal(byName["kernel-inward-only"].from.path, "^src/kernel/")
  assert.deepEqual(byName["kernel-inward-only"].to.pathNot, [
    "^src/kernel/",
    "^crypto$",
    "^node:crypto$",
  ])

  assert.deepEqual(byName["no-circular"].from, {})
  assert.equal(byName["no-circular"].to.circular, true)

  assert.equal(byName["domain-no-eval-lab"].from.path, "^scripts/lib/")
  assert.deepEqual(byName["domain-no-eval-lab"].from.pathNot, [
    "^scripts/lib/evals/",
    "^scripts/lib/eval-economics\\.mjs$",
    "^scripts/lib/review-enforcement-e3\\.mjs$",
  ])
  assert.equal(byName["domain-no-eval-lab"].to.path, "^scripts/lib/evals/")

  assert.deepEqual(byName["debt-eval-economics-lab"].from, {
    path: "^scripts/lib/eval-economics\\.mjs$",
  })
  assert.deepEqual(byName["debt-eval-economics-lab"].to, {
    path: "^scripts/lib/evals/",
    pathNot: ["^scripts/lib/evals/cache\\.mjs$", "^scripts/lib/evals/runcheck\\.mjs$"],
  })
  assert.match(byName["debt-eval-economics-lab"].comment, /Removal note:/)

  assert.deepEqual(byName["debt-review-enforcement-e3-verdict"].from, {
    path: "^scripts/lib/review-enforcement-e3\\.mjs$",
  })
  assert.deepEqual(byName["debt-review-enforcement-e3-verdict"].to, {
    path: "^scripts/lib/evals/",
    pathNot: "^scripts/lib/evals/verdict\\.mjs$",
  })
  assert.match(byName["debt-review-enforcement-e3-verdict"].comment, /Removal note:/)

  assert.equal(byName["skill-scripts-self-contained"].from.path, "^skills/[^/]+/scripts/")
  assert.deepEqual(byName["skill-scripts-self-contained"].to, {
    pathNot: "^skills/",
    dependencyTypesNot: ["core"],
  })

  assert.equal(byName["repo-runtime-no-skills"].from.path, "^(src|scripts|bin)/")
  assert.equal(byName["repo-runtime-no-skills"].from.pathNot, "^scripts/lib/implementation-receipt\\.mjs$")
  assert.deepEqual(byName["repo-runtime-no-skills"].to, { path: "^skills/" })

  assert.deepEqual(byName["debt-implementation-receipt-bootstrap-operational"].from, {
    path: "^scripts/lib/implementation-receipt\\.mjs$",
  })
  assert.deepEqual(byName["debt-implementation-receipt-bootstrap-operational"].to, {
    path: "^skills/",
    pathNot: "^skills/bootstrap-project-harness/scripts/bootstrap-operational\\.mjs$",
  })
  assert.match(byName["debt-implementation-receipt-bootstrap-operational"].comment, /Removal note:/)

  assert.equal(boundaryConfig.options.parser, "swc")
  assert.deepEqual(boundaryConfig.options.tsConfig, { fileName: "tsconfig.json" })
  const excluded = boundaryConfig.options.exclude.path
  for (const pattern of [
    "\\.test\\.(mjs|js|ts)$",
    "/fixtures/",
    "/templates/",
    "^evals/",
    "^docs/",
    "^backlog/",
    "^runs/",
    "^\\.lane/",
    "^\\.pdlc/",
    "node_modules",
  ]) {
    assert.ok(excluded.includes(pattern), `dependency-cruiser exclude must keep ${pattern}`)
  }

  // Frozen exception surfaces recorded by the inventory stay explicit and
  // present; the guardrail test itself never mutates them.
  assert.equal(countFiles("evals", () => true), 514)
  assert.deepEqual(
    walkFiles(join(REPO, "evals"), (file) => file.endsWith("cases.md")).length,
    17,
  )
  assert.equal(countFiles("evals", (file) => file.includes("/fixtures/")), 493)
  assert.equal(countFiles("skills/bootstrap-project-harness/templates", () => true), 46)
  assert.equal(countFiles(".github/ISSUE_TEMPLATE", () => true), 3)
  assert.equal(countFiles("contracts", (file) => file.includes("/fixtures/")), 25)
  const libFixtureFiles = flatFiles("scripts/lib/fixtures").filter((name) =>
    name.endsWith(".json"),
  )
  assert.equal(libFixtureFiles.length >= 8, true)
  assert.equal(libFixtureFiles.includes("activation-characterization.json"), true)
})

test("positive strict erasable TypeScript fixture passes pinned tsc and runs natively on Node 24", (t) => {
  const { nodeModules, tscBin } = localTools()
  const root = makeTempRoot(t, "typescript-migration-rules-positive-")
  const project = join(root, "project")
  writeFixture(project, {
    "package.json": '{"type":"module"}\n',
    "tsconfig.json": fixtureTsconfig(nodeModules),
    "src/types.ts": 'export type Item = { readonly id: string }\n',
    "src/use.ts":
      'import type { Item } from "./types.ts"\nexport function id(item: Item): string {\n  return item.id\n}\nexport const label: string = "ok"\n',
    "src/run.ts":
      'import { id } from "./use.ts"\nconsole.log(`native:${id({ id: "x" })}`)\n',
  })

  const typecheck = run(process.execPath, [tscBin, "-p", join(project, "tsconfig.json")])
  assert.equal(typecheck.status, 0, combined(typecheck))
  assert.equal(typecheck.stdout, "")
  assert.equal(typecheck.stderr, "")

  const native = run(process.execPath, [join(project, "src", "run.ts")], { cwd: project })
  assert.equal(native.status, 0, combined(native))
  assert.equal(native.stdout, "native:x\n")

  const kernelUrl = pathToFileURL(join(REPO, "src", "kernel", "contracts", "markdown.ts")).href
  const kernel = run(
    process.execPath,
    [
      "--input-type=module",
      "--eval",
      `import { parseFrontmatter } from ${JSON.stringify(kernelUrl)}; console.log(parseFrontmatter("---\\nid: OK\\n---\\nbody").data.id)`,
    ],
    { cwd: REPO },
  )
  assert.equal(kernel.status, 0, combined(kernel))
  assert.equal(kernel.stdout, "OK\n")
})

test("negative strict TypeScript fixtures fail pinned tsc on type, erasable-syntax and verbatim-module errors", (t) => {
  const { nodeModules, tscBin } = localTools()
  const root = makeTempRoot(t, "typescript-migration-rules-negative-")
  const project = join(root, "project")
  writeFixture(project, {
    "package.json": '{"type":"module"}\n',
    "tsconfig.json": fixtureTsconfig(nodeModules),
    "src/types.ts": "export type Item = { readonly id: string }\n",
    "src/bad-type.ts": 'export const count: number = "not a number"\n',
    "src/bad-enum.ts": "export enum Color {\n  Red,\n}\n",
    "src/bad-import.ts": 'import { Item } from "./types.ts"\nexport const item: Item = { id: "a" }\n',
    "src/bad-index.ts": 'const values: string[] = ["a"]\nexport const first: string = values[0]\n',
  })

  const typecheck = run(process.execPath, [tscBin, "-p", join(project, "tsconfig.json")])
  const output = combined(typecheck)
  assert.equal(typecheck.status, 1, output)
  assert.match(output, /error TS2322:/)
  assert.match(output, /bad-type\.ts/)
  assert.match(output, /bad-index\.ts/)
  assert.match(output, /error TS1294:/)
  assert.match(output, /bad-enum\.ts/)
  assert.match(output, /error TS1484:/)
  assert.match(output, /bad-import\.ts/)

  // Explicit `any`, `as`, non-null assertions and `@ts-ignore`/`@ts-expect-error`
  // are lint-enforced escape-hatch rules for typed production code (ADR-0014):
  // `tsc` itself does not reject them and this fixture does not fake a tsc
  // failure for them; `npm run lint:code` enforces them through the lint-only
  // type-aware Oxlint config and explicit baseline proven by code-lint.test.mjs.
})

test("adopted lint-only Oxlint gate enforces escape-hatch rules with explicit baseline and no formatter/auto-fix", () => {
  const packageJson = readJson("package.json")
  assert.equal(packageJson.scripts["lint:code"], "node scripts/check-code-lint.mjs")
  assert.equal(packageJson.scripts["lint:code"].includes("--fix"), false)
  assert.equal(packageJson.scripts["lint:code"].includes("--write"), false)
  const workflow = read(".github/workflows/skills.yml")
  assert.match(workflow, /^\s*-\s+run: npm run lint:code\s*$/m)
  assert.doesNotMatch(workflow, /continue-on-error:\s*true/)
  const codeLint = CATALOG.checks.find((entry) => entry.id === "code-lint")
  assert.ok(codeLint)
  assert.equal(codeLint.modality, "model-free")
  assert.equal(codeLint.classification, "required")
  assert.equal(codeLint.effect, "read-only")
  assert.deepEqual(codeLint.argv, ["node", "scripts/check-code-lint.mjs"])
  for (const profile of ["fast", "full", "ci"]) assert.ok(codeLint.profiles.includes(profile))
  assert.equal(codeLint.profiles.includes("hook"), false)
  assert.deepEqual(PACKAGE_SCRIPTS["lint:code"], [{ entry: "code-lint" }])
  assert.ok(WORKFLOW.steps.some((step) => step.entry === "code-lint"))
  assert.equal(HOOK.steps.some((step) => step.entry === "code-lint"), false)
  assert.equal(TOOL_PREREQUISITES.devDependencies.oxlint, "1.98.0")
  assert.equal(TOOL_PREREQUISITES.devDependencies["oxlint-tsgolint"], "7.1.2000")
  const oxlintTooling = TOOL_PREREQUISITES.devOnlyTooling.oxlint
  assert.equal(oxlintTooling.adr, "docs/decisions/ADR-0014-type-aware-oxlint-dev-only-adoption.md")
  assert.match(oxlintTooling.lintOnly, /no formatter or --fix\/--write/)
  assert.match(oxlintTooling.archivePolicy, /excluded from runtime dependencies, release archive/)

  const config = readJson(".oxlintrc.json")
  assert.deepEqual(Object.keys(config.rules).sort(), [
    "typescript/ban-ts-comment",
    "typescript/no-explicit-any",
    "typescript/no-non-null-assertion",
    "typescript/no-unsafe-type-assertion",
  ])
  assert.deepEqual(config.plugins, ["typescript"])
  for (const category of ["correctness", "suspicious", "pedantic", "perf", "style", "restriction", "nursery"]) {
    assert.equal(config.categories[category], "allow", `category ${category} must stay disabled`)
  }
  assert.equal(config.options.denyWarnings, true)
  assert.equal(config.options.fix, undefined)

  const baseline = readJson("scripts/lib/fixtures/oxlint-baseline.json")
  assert.equal(baseline.version, 1)
  assert.equal(baseline.historical_reassessment.historical_commit, "d5a10f6d4f6310da3f941323ca4cf4852c67f267")
  assert.equal(baseline.historical_reassessment.historical_findings, 84)
  assert.equal(baseline.historical_reassessment.historical_files, 12)
  assert.equal(baseline.historical_reassessment.current_findings, 85)
  assert.equal(baseline.historical_reassessment.current_files, 16)
  assert.equal(baseline.entries.length, 85)
  const files = new Set(baseline.entries.map((entry) => entry.file))
  assert.equal(files.size, 16)
  const byFile = {}
  for (const entry of baseline.entries) {
    byFile[entry.file] = (byFile[entry.file] ?? 0) + 1
    assert.equal(entry.file.includes("*"), false)
    assert.ok(config.rules[entry.rule])
    assert.match(entry.source_sha256, /^[0-9a-f]{64}$/)
    assert.ok(entry.category.trim().length > 0)
    assert.ok(entry.rationale.trim().length > 0)
    assert.ok(entry.remediation_trigger.trim().length > 0)
  }
  assert.deepEqual(byFile, baseline.historical_reassessment.current_by_file)
  assert.equal(
    Object.values(baseline.historical_reassessment.historical_by_file).reduce((a, b) => a + b, 0),
    84,
  )
  assert.equal(
    Object.values(baseline.historical_reassessment.current_by_file).reduce((a, b) => a + b, 0),
    85,
  )
  assert.doesNotMatch(workflow, /^\s*-\s+run: npx\s/m)
})

function boundaryFixtureFiles(overrides = {}) {
  return {
    ".dependency-cruiser.mjs": read(".dependency-cruiser.mjs"),
    "tsconfig.json": read("tsconfig.json"),
    "package.json": '{"type":"module"}\n',
    "src/kernel/contracts/a.ts": "export const a = 1\n",
    "src/kernel/contracts/b.ts": 'import { a } from "./a.ts"\nexport const b = a + 1\n',
    "scripts/lib/domain.mjs":
      'import { b } from "../../src/kernel/contracts/b.ts"\nexport const d = b\n',
    "bin/peritia.mjs": "export const cli = true\n",
    "skills/example/scripts/helper.mjs": "export const helper = 1\n",
    ...overrides,
  }
}

function runBoundary(dcBin, cwd) {
  return run(
    process.execPath,
    [dcBin, "--config", ".dependency-cruiser.mjs", "src", "scripts", "bin", "skills"],
    { cwd },
  )
}

test("pinned dependency-cruiser accepts a valid boundary fixture and rejects forbidden shapes", (t) => {
  const { dcBin } = localTools()
  const root = makeTempRoot(t, "typescript-migration-rules-boundary-")
  const writeCase = (name, overrides = {}) => {
    const dir = join(root, name)
    writeFixture(dir, boundaryFixtureFiles(overrides))
    return dir
  }

  const positive = runBoundary(dcBin, writeCase("positive"))
  assert.equal(positive.status, 0, combined(positive))
  assert.match(combined(positive), /no dependency violations found/)

  const cases = [
    {
      name: "kernel-effect",
      overrides: {
        "src/kernel/contracts/effect.ts":
          'import { readFileSync } from "node:fs"\nexport const effect = readFileSync\n',
      },
      rules: ["kernel-purity", "kernel-inward-only"],
      edge: "kernel-purity: src/kernel/contracts/effect.ts → fs",
    },
    {
      name: "domain-eval-lab",
      overrides: {
        "scripts/lib/evals/lab.mjs": "export const lab = 1\n",
        "scripts/lib/domain.mjs": 'import { lab } from "./evals/lab.mjs"\nexport const d = lab\n',
      },
      rules: ["domain-no-eval-lab"],
      edge: "domain-no-eval-lab: scripts/lib/domain.mjs → scripts/lib/evals/lab.mjs",
    },
    {
      name: "debt-edge-allowlist",
      overrides: {
        "scripts/lib/evals/verdict.mjs": "export const stance = 1\n",
        "scripts/lib/eval-economics.mjs":
          'import { stance } from "./evals/verdict.mjs"\nexport const s = stance\n',
      },
      rules: ["debt-eval-economics-lab"],
      edge: "debt-eval-economics-lab: scripts/lib/eval-economics.mjs → scripts/lib/evals/verdict.mjs",
    },
    {
      name: "cycle",
      overrides: {
        "scripts/lib/cycle-a.mjs": 'import { b } from "./cycle-b.mjs"\nexport const a = b\n',
        "scripts/lib/cycle-b.mjs": 'import { a } from "./cycle-a.mjs"\nexport const b = a\n',
      },
      rules: ["no-circular"],
      edge: "no-circular: scripts/lib/cycle-a.mjs →",
    },
    {
      name: "repo-imports-skill",
      overrides: {
        "scripts/lib/reverse.mjs":
          'import { helper } from "../../skills/example/scripts/helper.mjs"\nexport const bad = helper\n',
      },
      rules: ["repo-runtime-no-skills"],
      edge: "repo-runtime-no-skills: scripts/lib/reverse.mjs → skills/example/scripts/helper.mjs",
    },
    {
      name: "skill-imports-repo",
      overrides: {
        "skills/example/scripts/helper.mjs":
          'import { d } from "../../../scripts/lib/domain.mjs"\nexport const bad = d\n',
      },
      rules: ["skill-scripts-self-contained"],
      edge: "skill-scripts-self-contained: skills/example/scripts/helper.mjs → scripts/lib/domain.mjs",
      requiresResolved: "scripts/lib/domain.mjs",
    },
  ]

  for (const entry of cases) {
    const dir = writeCase(entry.name, entry.overrides)
    if (entry.requiresResolved) {
      assert.equal(
        existsSync(join(dir, entry.requiresResolved)),
        true,
        `${entry.name} fixture target must resolve to an existing file`,
      )
    }
    const result = runBoundary(dcBin, dir)
    const output = combined(result)
    assert.notEqual(result.status, 0, `${entry.name} fixture must fail the boundary gate`)
    assert.ok(
      output.includes(entry.edge),
      `${entry.name} fixture must report the resolved edge ${entry.edge}: ${output}`,
    )
    assert.doesNotMatch(
      output,
      /→\s+\.{1,2}\//,
      `${entry.name} fixture must report resolved targets, not raw relative paths: ${output}`,
    )
    for (const rule of entry.rules) {
      assert.match(
        output,
        new RegExp(`\\berror ${rule}:`),
        `${entry.name} fixture must report ${rule}: ${output}`,
      )
    }
  }
})
