// ci-platform.test.mjs — SPEC-0213 model-free Linux CI platform coverage.
//
// Pure text-in positive checks and negative mutation fixtures for the bounded
// parallel Linux workflow behind the fail-closed `validate` aggregate status.
// No filesystem, repository, dependency, network or model mutation is used by
// the validator; the aggregate shell check runs only `test` in a local `sh`
// with synthetic status values. Every mutation fixture is an in-memory copy of
// the real workflow and never rewrites repository files.

import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  CATALOG,
  WORKFLOW,
  argvFor,
  parseWorkflowJobs,
  renderShellCommand,
  validateWorkflowPlatform,
} from "./check-catalog.mjs"

const here = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(here, "..", "..")
const WORKFLOW_PATH = join(REPO, ".github", "workflows", "skills.yml")
const REAL_WORKFLOW = readFileSync(WORKFLOW_PATH, "utf8")
const INSTALL = "npm ci --ignore-scripts --no-audit --no-fund"

function mutate(text, from, to, occurrence = 1) {
  assert.ok(from.length > 0, "mutation source must be non-empty")
  let found = -1
  let start = 0
  for (let i = 0; i < occurrence; i++) {
    found = text.indexOf(from, start)
    assert.notEqual(
      found,
      -1,
      `fixture precondition: missing ${JSON.stringify(from)} occurrence ${i + 1}`,
    )
    start = found + from.length
  }
  return text.slice(0, found) + to + text.slice(found + from.length)
}

function expectFinding(text, rule, pattern, label) {
  const findings = validateWorkflowPlatform(text)
  assert.ok(findings.length > 0, `${label} must fail the workflow platform validator`)
  for (const finding of findings) {
    assert.equal(finding.level, "error", `${label}: finding must be an error`)
    assert.equal(typeof finding.rule, "string", `${label}: finding needs a rule`)
    assert.equal(typeof finding.subject, "string", `${label}: finding needs a subject`)
    assert.ok(finding.message.length > 0, `${label}: finding needs a message`)
  }
  const finding = findings.find(
    (item) => item.rule === rule && (!pattern || pattern.test(item.message)),
  )
  assert.ok(
    finding,
    `${label}: expected ${rule}${pattern ? ` matching ${pattern}` : ""}; got ${JSON.stringify(findings)}`,
  )
  return findings
}

function stepLines(run) {
  return String(run ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
}

test("real workflow is bounded parallel Linux jobs behind one fail-closed validate aggregate", () => {
  const doc = parseWorkflowJobs(REAL_WORKFLOW)
  assert.equal(doc.found, true)
  assert.deepEqual([...doc.triggers.keys()].sort(), ["pull_request", "push"])
  assert.equal(doc.triggers.get("push").nestedKeys.has("paths"), false)
  assert.equal(doc.triggers.get("pull_request").nestedKeys.has("paths"), false)
  assert.deepEqual(doc.permissions, [{ scope: "contents", value: "read" }])

  assert.deepEqual(
    doc.jobs.map((job) => job.id),
    ["static", "tests", "release", "validate"],
  )
  assert.deepEqual(WORKFLOW.workJobs, ["static", "tests", "release"])
  assert.equal(WORKFLOW.aggregate.job, "validate")
  assert.equal(WORKFLOW.aggregate.if, "always()")
  assert.deepEqual(WORKFLOW.aggregate.needs, ["static", "tests", "release"])

  for (const job of doc.jobs) {
    assert.equal(job.runsOn, "ubuntu-24.04", `${job.id} must run on pinned ubuntu-24.04`)
    assert.equal(job.strategy, false, `${job.id} must not use strategy`)
    assert.equal(job.matrix, false, `${job.id} must not declare a matrix`)
    assert.equal(job.continueOnError, null, `${job.id} must not set continue-on-error`)
    assert.equal(job.hasPermissions, false, `${job.id} must inherit only read permissions`)
    const timeout = Number(job.timeoutMinutes)
    assert.ok(Number.isInteger(timeout) && timeout >= 1 && timeout <= 60, `${job.id} timeout bound`)

    const checkouts = job.steps.filter(
      (step) => step.uses && step.uses.startsWith("actions/checkout@"),
    )
    const setupNodes = job.steps.filter(
      (step) => step.uses && step.uses.startsWith("actions/setup-node@"),
    )
    assert.equal(checkouts.length, 1, `${job.id} needs one checkout`)
    assert.equal(setupNodes.length, 1, `${job.id} needs one setup-node`)
    assert.equal(checkouts[0].with["fetch-depth"], "0")
    assert.equal(checkouts[0].with["persist-credentials"], "false")
    assert.equal(setupNodes[0].with["node-version"], "24")

    for (const step of job.steps) {
      assert.equal(step.continueOnError, null, `${job.id} step must not continue on error`)
      if (step.uses) {
        assert.match(step.uses, /@[0-9a-f]{40}$/, `${step.uses} must be SHA-pinned`)
        assert.match(step.usesComment ?? "", /v\d+\.\d+(?:\.\d+)?/, "version comment present")
      }
    }
  }

  for (const id of WORKFLOW.workJobs) {
    const job = doc.jobs.find((item) => item.id === id)
    assert.ok(job, `missing work job ${id}`)
    assert.equal(job.if, null, `work job ${id} must be unconditional`)
    assert.deepEqual(job.needs, [], `work job ${id} must stay parallel`)
    const installs = job.steps.filter(
      (step) => step.run && stepLines(step.run).includes(INSTALL),
    )
    assert.equal(installs.length, 1, `work job ${id} must install dependencies once`)
  }

  const aggregate = doc.jobs.find((job) => job.id === "validate")
  assert.equal(aggregate.name, "validate")
  assert.equal(aggregate.if, "always()")
  assert.deepEqual(aggregate.needs, ["static", "tests", "release"])
  const failStep = aggregate.steps.find((step) => step.run === WORKFLOW.aggregate.run)
  assert.ok(failStep, "aggregate has the fail-closed result step")
  assert.equal(failStep.if, null)
  assert.equal(failStep.continueOnError, null)
  assert.deepEqual(failStep.env, {
    STATIC_RESULT: "${{ needs.static.result }}",
    TESTS_RESULT: "${{ needs.tests.result }}",
    RELEASE_RESULT: "${{ needs.release.result }}",
  })
  assert.doesNotMatch(REAL_WORKFLOW, /\$\{\{\s*secrets\./)
  assert.doesNotMatch(REAL_WORKFLOW, /pull_request_target/)
  assert.doesNotMatch(REAL_WORKFLOW, /^\s*(?:-\s+)?continue-on-error:\s*/m)
  assert.doesNotMatch(REAL_WORKFLOW, /^\s*(?:strategy|matrix):/m)
  assert.doesNotMatch(REAL_WORKFLOW, /^\s+(?:paths|paths-ignore):/m)
  assert.doesNotMatch(REAL_WORKFLOW, /\b(?:macos|windows)(?:-[A-Za-z0-9_.]+)?\b/i)
  assert.equal(validateWorkflowPlatform(REAL_WORKFLOW).length, 0)
})

test("every mandatory command runs exactly once in its partitioned Linux job", () => {
  const doc = parseWorkflowJobs(REAL_WORKFLOW)
  const entries = new Map(CATALOG.checks.map((entry) => [entry.id, entry]))
  const workJobs = doc.jobs.filter((job) => WORKFLOW.workJobs.includes(job.id))
  assert.equal(workJobs.length, 3)

  const used = []
  for (const stepSpec of WORKFLOW.steps) {
    const entry = entries.get(stepSpec.entry)
    assert.ok(entry, `catalog entry ${stepSpec.entry}`)
    assert.ok(WORKFLOW.workJobs.includes(stepSpec.job), `${stepSpec.entry} job owner`)
    used.push(stepSpec.entry)
    if (stepSpec.inlineStep) {
      const matches = workJobs.flatMap((job) =>
        job.steps
          .filter((step) => step.name === stepSpec.inlineStep)
          .map((step) => ({ job, step })),
      )
      assert.equal(matches.length, 1, `${stepSpec.entry} inline step must appear once`)
      assert.equal(matches[0].job.id, stepSpec.job)
      for (const snippet of entry.inlineWorkflow.requiredSnippets) {
        assert.ok(matches[0].step.run.includes(snippet), `inline guard keeps ${snippet}`)
      }
      continue
    }
    const expectedRun = stepSpec.run ?? renderShellCommand(argvFor(entry, stepSpec.profile ?? null))
    const matches = workJobs.flatMap((job) => {
      const found = []
      for (const step of job.steps) {
        if (!step.run) continue
        const lines = stepLines(step.run)
        const count = lines.filter((line) => line === expectedRun).length
        for (let i = 0; i < count; i++) found.push({ job, step })
      }
      return found
    })
    assert.equal(matches.length, 1, `${stepSpec.entry} must run exactly once (${expectedRun})`)
    assert.equal(matches[0].job.id, stepSpec.job, `${stepSpec.entry} job ownership`)
    if (stepSpec.if) {
      assert.equal(matches[0].step.if, stepSpec.if)
      for (const [key, value] of Object.entries(stepSpec.env ?? {})) {
        assert.equal(matches[0].step.env[key], value)
      }
    } else {
      assert.equal(matches[0].step.if, null, `${stepSpec.entry} must be unconditional`)
    }
  }
  const expectedDirectCi = CATALOG.checks
    .filter((entry) => entry.profiles.includes("ci") && entry.id !== "spec-check")
    .map((entry) => entry.id)
    .sort()
  assert.deepEqual([...used].sort(), expectedDirectCi)
  assert.equal(WORKFLOW.steps.length, 18)

  for (const job of workJobs) {
    const installs = job.steps.filter(
      (step) => step.run && stepLines(step.run).includes(INSTALL),
    )
    assert.equal(installs.length, 1, `${job.id} installs the pinned lockfile once`)
  }
  const aggregate = doc.jobs.find((job) => job.id === "validate")
  const aggregateRuns = aggregate.steps.flatMap((step) => (step.run ? stepLines(step.run) : []))
  assert.deepEqual(aggregateRuns, [WORKFLOW.aggregate.run])
  for (const stepSpec of WORKFLOW.steps) {
    const entry = entries.get(stepSpec.entry)
    if (stepSpec.inlineStep) continue
    const expectedRun = stepSpec.run ?? renderShellCommand(argvFor(entry, stepSpec.profile ?? null))
    assert.equal(aggregateRuns.includes(expectedRun), false, `aggregate must not run ${expectedRun}`)
  }
})

test("aggregate fail-closed shell succeeds only when every needed result is exactly success", () => {
  const doc = parseWorkflowJobs(REAL_WORKFLOW)
  const aggregate = doc.jobs.find((job) => job.id === "validate")
  const failStep = aggregate.steps.find((step) => step.run === WORKFLOW.aggregate.run)
  assert.ok(failStep)
  const keys = Object.keys(WORKFLOW.aggregate.results)
  const baseEnv = { PATH: process.env.PATH ?? "/usr/bin:/bin" }

  const run = (env) => spawnSync("sh", ["-c", failStep.run], { encoding: "utf8", env })

  const allSuccess = run({
    ...baseEnv,
    STATIC_RESULT: "success",
    TESTS_RESULT: "success",
    RELEASE_RESULT: "success",
  })
  assert.equal(allSuccess.status, 0, `${allSuccess.stdout}${allSuccess.stderr}`)

  for (const key of keys) {
    for (const status of ["failure", "cancelled", "skipped"]) {
      const env = {
        ...baseEnv,
        STATIC_RESULT: "success",
        TESTS_RESULT: "success",
        RELEASE_RESULT: "success",
        [key]: status,
      }
      const result = run(env)
      assert.notEqual(
        result.status,
        0,
        `aggregate must fail closed when ${key} is ${status}: ${result.stdout}${result.stderr}`,
      )
    }
    const missing = {
      ...baseEnv,
      STATIC_RESULT: "success",
      TESTS_RESULT: "success",
      RELEASE_RESULT: "success",
    }
    delete missing[key]
    assert.notEqual(run(missing).status, 0, `aggregate must fail closed when ${key} is missing`)
  }
})

test("non-Linux runners, matrices and path filters fail closed", () => {
  for (const runner of ["macos-15", "macos-latest", "windows-latest", "ubuntu-latest"]) {
    const text = mutate(REAL_WORKFLOW, "runs-on: ubuntu-24.04", `runs-on: ${runner}`)
    expectFinding(text, "workflow-runner", new RegExp(runner), `runner ${runner}`)
  }
  assert.doesNotMatch(REAL_WORKFLOW, /\b(?:macos|windows)(?:-[A-Za-z0-9_.]+)?\b/i)

  const pullRequestPaths = mutate(
    REAL_WORKFLOW,
    "  pull_request:\n",
    "  pull_request:\n    paths:\n      - skills/**\n",
  )
  expectFinding(pullRequestPaths, "workflow-path-filter", /paths/, "PR path filter")

  const pushPathsIgnore = mutate(
    REAL_WORKFLOW,
    "    branches: [main]\n",
    "    branches: [main]\n    paths-ignore:\n      - docs/**\n",
  )
  expectFinding(pushPathsIgnore, "workflow-path-filter", /paths-ignore/, "push paths-ignore")

  const matrixText = mutate(
    REAL_WORKFLOW,
    "  tests:\n    runs-on: ubuntu-24.04\n",
    "  tests:\n    runs-on: ubuntu-24.04\n    strategy:\n      matrix:\n        node: [24]\n",
  )
  expectFinding(matrixText, "workflow-matrix", /matrix|strategy/i, "job matrix")

  const missingPullRequest = mutate(REAL_WORKFLOW, "  pull_request:\n", "")
  expectFinding(missingPullRequest, "workflow-drift", /both push and pull_request/, "missing PR")
})

test("permissions, action pins, continue-on-error and timeout drift fail closed", () => {
  const write = mutate(REAL_WORKFLOW, "  contents: read", "  contents: write")
  expectFinding(write, "workflow-permissions", /write/, "top-level write")

  const missingPermissions = mutate(REAL_WORKFLOW, "permissions:\n  contents: read\n\n", "")
  expectFinding(missingPermissions, "workflow-permissions", /contents: read/, "missing permissions")

  const jobWrite = mutate(
    REAL_WORKFLOW,
    "  static:\n",
    "  static:\n    permissions:\n      contents: write\n",
  )
  expectFinding(jobWrite, "workflow-permissions", /write/, "job-level write")

  const unpinned = mutate(
    REAL_WORKFLOW,
    "actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1",
    "actions/checkout@v7.0.1",
  )
  expectFinding(unpinned, "workflow-action-pin", /40-hex/, "unpinned action")

  const noComment = mutate(REAL_WORKFLOW, " # v7.0.1", "")
  expectFinding(noComment, "workflow-action-pin", /version comment/, "missing version comment")

  const coeTrue = mutate(
    REAL_WORKFLOW,
    "      - run: npm run lint:code\n",
    "      - run: npm run lint:code\n        continue-on-error: true\n",
  )
  expectFinding(coeTrue, "workflow-drift", /continue-on-error/, "continue-on-error true")

  const coeFalse = mutate(
    REAL_WORKFLOW,
    "      - run: npm run lint:code\n",
    "      - run: npm run lint:code\n        continue-on-error: false\n",
  )
  expectFinding(coeFalse, "workflow-drift", /continue-on-error/, "continue-on-error false")

  const noTimeout = mutate(REAL_WORKFLOW, "    timeout-minutes: 20\n", "")
  expectFinding(noTimeout, "workflow-timeout", /timeout-minutes/, "missing job timeout")

  const badTimeout = mutate(REAL_WORKFLOW, "    timeout-minutes: 20", "    timeout-minutes: 0")
  expectFinding(badTimeout, "workflow-timeout", /between 1 and 60/, "zero timeout")

  const conditionalJob = mutate(
    REAL_WORKFLOW,
    "  tests:\n    runs-on: ubuntu-24.04\n",
    "  tests:\n    if: github.event_name == 'push'\n    runs-on: ubuntu-24.04\n",
  )
  expectFinding(conditionalJob, "workflow-drift", /unconditional/, "conditional work job")
})

test("command ownership, install, Node setup and unexpected command drift fail closed", () => {
  const missing = mutate(REAL_WORKFLOW, "      - run: npm run typecheck\n", "")
  expectFinding(missing, "workflow-drift", /missing required workflow command: npm run typecheck/, "missing command")

  const duplicated = mutate(
    REAL_WORKFLOW,
    "      - run: npm run lint:code\n",
    "      - run: npm run lint:code\n      - run: npm run lint:code\n",
  )
  expectFinding(duplicated, "workflow-drift", /exactly once/, "duplicated command")

  const duplicatedInStep = mutate(
    REAL_WORKFLOW,
    "      - run: npm run boundaries\n",
    "      - run: |\n          npm run boundaries\n          npm run boundaries\n",
  )
  // A multi-line step no longer matches the single-line expected step, so the
  // command is reported as duplicated/unexpected and cannot silently pass.
  const dupFindings = validateWorkflowPlatform(duplicatedInStep)
  assert.ok(dupFindings.length > 0)
  assert.ok(
    dupFindings.some((finding) => finding.rule === "workflow-drift" && /exactly once/.test(finding.message)),
    JSON.stringify(dupFindings),
  )

  const moved = mutate(mutate(REAL_WORKFLOW, "      - run: npm run boundaries\n", ""), "      - name: Harness tests and coverage\n", "      - run: npm run boundaries\n      - name: Harness tests and coverage\n")
  expectFinding(moved, "workflow-drift", /must run in job static/, "wrong job ownership")

  const missingInstall = mutate(
    REAL_WORKFLOW,
    `      - run: ${INSTALL}\n`,
    "",
    3,
  )
  expectFinding(missingInstall, "workflow-drift", /must run npm ci .* exactly once/, "missing release install")

  const duplicateInstall = mutate(
    REAL_WORKFLOW,
    `      - run: ${INSTALL}\n`,
    `      - run: ${INSTALL}\n      - run: ${INSTALL}\n`,
  )
  expectFinding(duplicateInstall, "workflow-drift", /exactly once/, "duplicate install")

  const noSetup = mutate(
    REAL_WORKFLOW,
    "      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0\n        with:\n          node-version: 24\n",
    "",
    2,
  )
  expectFinding(noSetup, "workflow-node-setup", /setup-node/, "missing setup-node")

  const wrongNode = mutate(
    REAL_WORKFLOW,
    "          node-version: 24\n",
    "          node-version: 22\n",
    2,
  )
  expectFinding(wrongNode, "workflow-node-setup", /node-version: 24/, "wrong Node version")

  const noPersist = mutate(
    REAL_WORKFLOW,
    "          persist-credentials: false\n",
    "          persist-credentials: true\n",
  )
  expectFinding(noPersist, "workflow-drift", /persist-credentials: false/, "persisted credentials")

  const unexpected = mutate(
    REAL_WORKFLOW,
    "      - run: node --test scripts/lib/*.test.mjs\n",
    "      - run: node scripts/check-evidence.mjs\n      - run: node --test scripts/lib/*.test.mjs\n",
  )
  expectFinding(unexpected, "workflow-drift", /unexpected workflow command/, "unexpected command")

  const extraJob = mutate(
    REAL_WORKFLOW,
    "  validate:\n",
    "  extra:\n    runs-on: ubuntu-24.04\n    timeout-minutes: 5\n    steps:\n      - run: echo extra\n  validate:\n",
  )
  expectFinding(extraJob, "workflow-job-ownership", /unexpected workflow job extra/, "extra job")
})

test("aggregate needs, always(), result env and fail-closed run drift fail closed", () => {
  const notAlways = mutate(REAL_WORKFLOW, "    if: always()\n", "    if: success()\n")
  expectFinding(notAlways, "workflow-aggregate", /if: always\(\)/, "non-always aggregate")

  const missingNeed = mutate(
    REAL_WORKFLOW,
    "    needs: [static, tests, release]\n",
    "    needs: [static, tests]\n",
  )
  expectFinding(missingNeed, "workflow-aggregate", /needs must list every work job/, "missing need")

  const duplicatedNeed = mutate(
    REAL_WORKFLOW,
    "    needs: [static, tests, release]\n",
    "    needs: [static, tests, release, static]\n",
  )
  expectFinding(duplicatedNeed, "workflow-aggregate", /needs must list every work job/, "duplicate need")

  const untrustedEnv = mutate(
    REAL_WORKFLOW,
    "          STATIC_RESULT: ${{ needs.static.result }}\n",
    "          STATIC_RESULT: ${{ github.event_name }}\n",
  )
  expectFinding(untrustedEnv, "workflow-aggregate", /must be .*needs\.static\.result/, "untrusted env")

  const missingResultEnv = mutate(REAL_WORKFLOW, "          TESTS_RESULT: ${{ needs.tests.result }}\n", "")
  expectFinding(missingResultEnv, "workflow-aggregate", /TESTS_RESULT must be/, "missing result env")

  const weakenedRun = mutate(
    REAL_WORKFLOW,
    `        run: ${WORKFLOW.aggregate.run}\n`,
    '        run: test "$STATIC_RESULT" = success || true\n',
  )
  expectFinding(weakenedRun, "workflow-aggregate", /fail-closed result check/, "weakened run")

  const missingResultTest = mutate(
    REAL_WORKFLOW,
    'test "$TESTS_RESULT" = success && ',
    "",
  )
  expectFinding(missingResultTest, "workflow-aggregate", /fail-closed result check/, "missing result test")

  const acceptsSkipped = mutate(
    REAL_WORKFLOW,
    'test "$RELEASE_RESULT" = success',
    'test "$RELEASE_RESULT" = skipped',
  )
  expectFinding(acceptsSkipped, "workflow-aggregate", /fail-closed result check/, "accepts skipped")

  const aggregateCommand = mutate(
    REAL_WORKFLOW,
    "      - name: Require every work job to succeed\n",
    "      - run: node scripts/check-catalog.mjs\n      - name: Require every work job to succeed\n",
  )
  const findings = validateWorkflowPlatform(aggregateCommand)
  assert.ok(
    findings.some(
      (finding) =>
        finding.rule === "workflow-drift" && /unexpected command in aggregate job validate/.test(finding.message),
    ),
    JSON.stringify(findings),
  )
})
