import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  AVAILABILITY_VALUES,
  EVIDENCE_MATURITY_VALUES,
  HOST_PRIORITY,
  PLANNED_FEATURE_TERMS,
  checkRelativeLinks,
  checkTransparency,
  extractRelativeLinks,
  parseCliCommands,
  parseSkillsIndex,
} from "./capability-transparency.mjs"

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, "..", "..")
const cli = join(repo, "scripts", "check-capability-transparency.mjs")
const transparencyDoc = "docs/evals/capability-transparency.md"
const specDoc = "docs/specs/active/SPEC-0161-capability-transparency.md"

const availability = "`available` for delivered skills, read-only capability discovery/doctor and activation plan, and plan-only capability profile resolver; `planned`/`not available`: apply, installer, registry, distribution, contextual activation."
const maturity = "`current` for deterministic checks; `inconclusive` for outcome."

function makeReadme(hostRows) {
  return `# Fixture

## Integration

| Host | Priority | Skills directory | Commands | Subagent | Support status |
| --- | --- | --- | --- | --- | --- |
${hostRows.join("\n")}
`
}

const defaultHostRows = [
  "| OpenCode | 1 | `~/.config/opencode/skills/` | `~/.config/opencode/commands/` | `~/.config/opencode/agents/` | Documented; untested |",
  "| GitHub Copilot CLI | 2 | `~/.agents/skills/` | call by name | custom agents | Documented; untested |",
  "| Claude Code | 3 | `~/.claude/skills/` | `~/.claude/commands/` | `~/.claude/agents/` | Documented; untested |",
  "| Codex | — | `~/.codex/skills/` | call by name | — | Documented; untested |",
]

function baseFixture() {
  return {
    skillsIndex: JSON.stringify({
      version: 1,
      scopes: { pipeline: { skills: ["alpha-skill", "beta-skill"] } },
    }),
    cliMarkdown: `# CLI

| Command | Forwards to | Notes |
| --- | --- | --- |
| \`peritia eval check [skill]\` | \`scripts/eval.mjs\` | model-free |
`,
    glossaryMarkdown: `# Glossary

**Host**:
An agent CLI or harness.

**Evidence maturity**:
A label: current, historical, stale, inconclusive or absent.
`,
    capabilitiesMarkdown: `# Fixture

## Capability and skill coverage map

| Engineering capability | Skills (from \`skills.index.json\`) | Availability | Evidence maturity |
| --- | --- | --- | --- |
| Alpha capability | \`alpha-skill\`, \`beta-skill\` | ${availability} | ${maturity} |

## Alpha capability

**Problem solved.** A fixture capability.

### Consumer claim

| Field | Claim |
| --- | --- |
| Interfaces | Skills: \`alpha-skill\`, \`beta-skill\`; CLI operations: \`peritia eval check\`. |
| Prerequisites | Node 24 for CLI operations; a Host that loads \`SKILL.md\`. |
| Observable outcome | A fixture outcome. |
| Effect and authority | Read-only assessment; no merge authority. |
| Recovery and limitations | Missing helpers report a gap; profiles are planned and not available. |
| Availability | ${availability} |
| Evidence maturity | ${maturity} |
| Provenance | [evidence](evals/example.md). |
`,
    readmeMarkdown: makeReadme(defaultHostRows),
    serviceBlueprintMarkdown: "# Service blueprint\n\n## Service-category map\n\nCategories are presentation groupings.\n",
  }
}

const addFixture = (capabilitiesMarkdown) => ({
  ...baseFixture(),
  capabilitiesMarkdown,
})

test("positive fixture passes every transparency rule", () => {
  const fixture = baseFixture()
  assert.deepEqual(parseSkillsIndex(fixture.skillsIndex), ["alpha-skill", "beta-skill"])
  assert.deepEqual([...parseCliCommands(fixture.cliMarkdown)], ["eval check"])
  assert.deepEqual(AVAILABILITY_VALUES, ["available", "planned", "not available"])
  assert.deepEqual(EVIDENCE_MATURITY_VALUES, ["current", "historical", "stale", "inconclusive", "absent"])
  assert.deepEqual(HOST_PRIORITY, ["OpenCode", "GitHub Copilot CLI", "Claude"])
  for (const term of ["apply", "rollback", "installer", "registry", "distribution", "profile", "resolver", "doctor"]) {
    assert.ok(PLANNED_FEATURE_TERMS.includes(term), `planned term ${term}`)
  }
  const findings = checkTransparency(fixture)
  assert.deepEqual(findings, [])
})

test("required claim fields are enforced", () => {
  const fixture = baseFixture()
  const missing = fixture.capabilitiesMarkdown.replace("| Observable outcome | A fixture outcome. |\n", "")
  const findings = checkTransparency(addFixture(missing))
  assert.ok(findings.some((finding) => finding.rule === "claim-field-missing"), "missing field rule")
  const empty = fixture.capabilitiesMarkdown.replace("| Prerequisites | Node 24 for CLI operations; a Host that loads `SKILL.md`. |", "| Prerequisites |  |")
  const emptyFindings = checkTransparency(addFixture(empty))
  assert.ok(emptyFindings.some((finding) => finding.rule === "claim-field-empty"), "empty field rule")
})

test("unknown skills, unknown CLI commands and omitted indexed skills are rejected", () => {
  const fixture = baseFixture()
  const mutated = fixture.capabilitiesMarkdown
    .replace("| Alpha capability | `alpha-skill`, `beta-skill` |", "| Alpha capability | `alpha-skill` |")
    .replace("Skills: `alpha-skill`, `beta-skill`;", "Skills: `gamma-skill`, `beta-skill`;")
    .replace("CLI operations: `peritia eval check`.", "CLI operations: `peritia eval nope`.")
  const rules = checkTransparency(addFixture(mutated)).map((finding) => finding.rule)
  assert.ok(rules.includes("coverage-map-header") === false)
  assert.ok(rules.includes("unknown-skill"), "unknown skill rule")
  assert.ok(rules.includes("unknown-cli-command"), "unknown CLI rule")
  assert.ok(rules.includes("skill-omitted"), "omitted indexed skill rule")
})

test("availability, evidence maturity and planned labels use the accepted vocabulary", () => {
  const fixture = baseFixture()
  const badMaturity = fixture.capabilitiesMarkdown.replaceAll(maturity, "`confirmed` for deterministic checks.")
  const maturityRules = checkTransparency(addFixture(badMaturity)).map((finding) => finding.rule)
  assert.ok(maturityRules.includes("evidence-maturity-invalid"))
  const unlabelledMaturity = fixture.capabilitiesMarkdown.replaceAll(maturity, "current for deterministic checks.")
  assert.ok(
    checkTransparency(addFixture(unlabelledMaturity)).some(
      (finding) => finding.rule === "evidence-maturity-missing",
    ),
  )

  const badAvailability = fixture.capabilitiesMarkdown.replaceAll(
    availability,
    "`available` for profiles and resolver.",
  )
  const availabilityRules = checkTransparency(addFixture(badAvailability)).map((finding) => finding.rule)
  assert.ok(availabilityRules.includes("planned-marked-available"))
  const invalidAvailability = fixture.capabilitiesMarkdown.replaceAll(availability, "`soon` for delivered skills.")
  assert.ok(
    checkTransparency(addFixture(invalidAvailability)).some(
      (finding) => finding.rule === "availability-invalid",
    ),
  )

  const unlabelled = fixture.capabilitiesMarkdown.replaceAll(availability, "available for delivered skills.")
  assert.ok(
    checkTransparency(addFixture(unlabelled)).some((finding) => finding.rule === "availability-missing"),
  )
})

test("delivered read-only discovery/doctor/plan stay available while planned features stay rejected", () => {
  const fixture = baseFixture()
  const delivered = fixture.capabilitiesMarkdown.replaceAll(
    availability,
    "`available` for delivered skills, read-only CLI4 capability list/show/doctor and activation plan, read-only capability discovery, and plan-only capability profile model/resolver; `planned`/`not available`: apply, installer, registry, distribution, contextual activation.",
  )
  const deliveredFindings = checkTransparency(addFixture(delivered))
  assert.equal(
    deliveredFindings.some((finding) => finding.rule === "planned-marked-available"),
    false,
    JSON.stringify(deliveredFindings),
  )
  for (const bad of [
    "`available` for profiles and resolver.",
    "`available` for doctor.",
    "`available` for capability doctor apply.",
    "`available` for installer.",
    "`available` for registry.",
    "`available` for distribution.",
    "`available` for contextual activation.",
    "`available` for CLI4 profiles or activation.",
  ]) {
    const mutated = fixture.capabilitiesMarkdown.replaceAll(availability, bad)
    const rules = checkTransparency(addFixture(mutated)).map((finding) => finding.rule)
    assert.ok(rules.includes("planned-marked-available"), `expected rejection for: ${bad}`)
  }
})

test("first-run init/doctor commands and delivered phrases stay available while planned features stay rejected", () => {
  const fixture = baseFixture()
  const withCommands = {
    ...fixture,
    cliMarkdown: `${fixture.cliMarkdown}| \`peritia init [options]\` | \`scripts/profile-init.mjs\` | writes only the project profile |
| \`peritia doctor [options]\` | \`scripts/project-doctor.mjs\` | read-only profile-scoped doctor |
`,
  }
  const commands = parseCliCommands(withCommands.cliMarkdown)
  assert.equal(commands.has("init"), true)
  assert.equal(commands.has("doctor"), true)
  const delivered =
    "`available` for delivered skills, read-only capability discovery/doctor and activation plan, plan-only capability profile resolver, and first-run peritia init and peritia doctor (explicit project profile writer and read-only profile-scoped doctor); `planned`/`not available`: apply/sync, installer, registry, distribution, contextual activation."
  const deliveredMarkdown = withCommands.capabilitiesMarkdown
    .replaceAll(availability, delivered)
    .replace(
      "CLI operations: `peritia eval check`.",
      "CLI operations: `peritia eval check`, `peritia init`, `peritia doctor`.",
    )
  const deliveredFindings = checkTransparency({
    ...withCommands,
    capabilitiesMarkdown: deliveredMarkdown,
  })
  assert.deepEqual(deliveredFindings, [], JSON.stringify(deliveredFindings))
  for (const bad of [
    "`available` for profiles and resolver.",
    "`available` for doctor.",
    "`available` for profile-scoped doctor apply.",
    "`available` for peritia init apply.",
    "`available` for profile writer symlink apply.",
    "`available` for installer.",
    "`available` for registry.",
    "`available` for distribution.",
    "`available` for contextual activation.",
  ]) {
    const mutated = withCommands.capabilitiesMarkdown.replaceAll(availability, bad)
    const rules = checkTransparency({
      ...withCommands,
      capabilitiesMarkdown: mutated,
    }).map((finding) => finding.rule)
    assert.ok(rules.includes("planned-marked-available"), `expected rejection for: ${bad}`)
  }
})

test("explicit project-local activation apply/rollback stay available while unqualified apply/rollback stay rejected", () => {
  const fixture = baseFixture()
  const withActivation = {
    ...fixture,
    cliMarkdown:
      `${fixture.cliMarkdown}| \`peritia activation plan [options]\` | \`scripts/capability-profile.mjs\` | plan-only |
| \`peritia activation apply [options]\` | \`scripts/activation-apply.mjs\` | explicit project-local apply |
| \`peritia activation rollback [options]\` | \`scripts/activation-rollback.mjs\` | drift-refusing rollback |
`,
  }
  const delivered =
    "`available` for delivered skills, read-only capability discovery/doctor and activation plan, plan-only capability profile resolver, first-run peritia init and peritia doctor, and explicit project-local activation apply/rollback; `planned`/`not available`: sync, installer, registry, distribution, contextual activation."
  const deliveredMarkdown = withActivation.capabilitiesMarkdown
    .replaceAll(availability, delivered)
    .replace(
      "CLI operations: `peritia eval check`.",
      "CLI operations: `peritia eval check`, `peritia activation plan`, `peritia activation apply`, `peritia activation rollback`.",
    )
  const findings = checkTransparency({
    ...withActivation,
    capabilitiesMarkdown: deliveredMarkdown,
  })
  assert.deepEqual(findings, [], JSON.stringify(findings))
  for (const bad of [
    "`available` for apply.",
    "`available` for rollback.",
    "`available` for installer.",
    "`available` for registry.",
    "`available` for distribution.",
    "`available` for contextual activation.",
    "`available` for automatic activation.",
  ]) {
    const mutated = withActivation.capabilitiesMarkdown.replaceAll(availability, bad)
    const rules = checkTransparency({
      ...withActivation,
      capabilitiesMarkdown: mutated,
    }).map((finding) => finding.rule)
    assert.ok(rules.includes("planned-marked-available"), `expected rejection for: ${bad}`)
  }
})

test("README host priority order and priorities are checked", () => {
  const fixture = baseFixture()
  const reordered = {
    ...fixture,
    readmeMarkdown: makeReadme([defaultHostRows[2], defaultHostRows[1], defaultHostRows[0], defaultHostRows[3]]),
  }
  const rules = checkTransparency(reordered).map((finding) => finding.rule)
  assert.ok(rules.includes("host-order"), "host order rule")
  const wrongPriority = {
    ...fixture,
    readmeMarkdown: makeReadme([
      defaultHostRows[0],
      defaultHostRows[1].replace("| 2 |", "| 9 |"),
      defaultHostRows[2],
      defaultHostRows[3],
    ]),
  }
  assert.ok(
    checkTransparency(wrongPriority).some((finding) => finding.rule === "host-priority-mismatch"),
  )
  const missing = { ...fixture, readmeMarkdown: makeReadme([defaultHostRows[0], defaultHostRows[3]]) }
  const missingRules = checkTransparency(missing).map((finding) => finding.rule)
  assert.ok(missingRules.includes("host-missing"))
})

test("relative markdown links resolve through the supplied exists callback", () => {
  const text = [
    "[ok](other.md)",
    "[bad](missing.md)",
    "[flow](../README.md#integration)",
    "[external](https://example.com/x)",
    "[anchor](#local)",
  ].join("\n")
  const links = extractRelativeLinks(text, "docs/capabilities.md")
  assert.deepEqual(
    links.map((link) => [link.target, link.resolved]),
    [
      ["other.md", "docs/other.md"],
      ["missing.md", "docs/missing.md"],
      ["../README.md#integration", "README.md"],
    ],
  )
  assert.deepEqual(links.map((link) => link.line), [1, 2, 3])
  const findings = checkRelativeLinks({
    documents: [{ path: "docs/capabilities.md", text }],
    exists: (path) => path === "docs/other.md" || path === "README.md",
  })
  assert.equal(findings.length, 1)
  assert.equal(findings[0].rule, "broken-link")
  assert.match(findings[0].message, /missing\.md.*docs\/missing\.md/)
  assert.equal(findings[0].line, 2)
})

test("the CLI succeeds on a fixture root and fails on a broken claim root", () => {
  const dir = mkdtempSync(join(tmpdir(), "capability-transparency-"))
  try {
    const fixture = baseFixture()
    const files = {
      "skills.index.json": fixture.skillsIndex,
      "README.md": fixture.readmeMarkdown,
      "docs/capabilities.md": fixture.capabilitiesMarkdown,
      "docs/cli.md": fixture.cliMarkdown,
      "docs/glossary.md": fixture.glossaryMarkdown,
      "docs/product/service-blueprint.md": fixture.serviceBlueprintMarkdown,
      [transparencyDoc]: "# Capability transparency\n",
      [specDoc]: "---\nid: SPEC-0161\n---\n",
      "docs/evals/example.md": "# Evidence fixture\n",
    }
    for (const [path, text] of Object.entries(files)) {
      const full = join(dir, path)
      mkdirSync(dirname(full), { recursive: true })
      writeFileSync(full, text)
    }
    const okRun = spawnSync(process.execPath, [cli, "--root", dir, "--json"], { encoding: "utf8" })
    assert.equal(okRun.status, 0, okRun.stderr || okRun.stdout)
    const okReport = JSON.parse(okRun.stdout)
    assert.equal(okReport.ok, true)
    assert.equal(okReport.summary.errors, 0)

    writeFileSync(
      join(dir, "docs/capabilities.md"),
      fixture.capabilitiesMarkdown.replace("CLI operations: `peritia eval check`.", "CLI operations: `peritia eval nope`."),
    )
    const badRun = spawnSync(process.execPath, [cli, "--root", dir, "--json"], { encoding: "utf8" })
    assert.equal(badRun.status, 1, badRun.stderr || badRun.stdout)
    const badReport = JSON.parse(badRun.stdout)
    assert.equal(badReport.ok, false)
    assert.ok(badReport.findings.some((finding) => finding.rule === "unknown-cli-command"))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test("the real repository passes the checker", () => {
  const indexPath = join(repo, "skills.index.json")
  assert.equal(parseSkillsIndex(readFileSync(indexPath, "utf8")).length, 18)
  const run = spawnSync(process.execPath, [cli], { cwd: repo, encoding: "utf8" })
  assert.equal(run.status, 0, run.stderr || run.stdout)
  assert.match(run.stdout, /^ok capability transparency/)
  const jsonRun = spawnSync(process.execPath, [cli, "--json"], { cwd: repo, encoding: "utf8" })
  assert.equal(jsonRun.status, 0, jsonRun.stderr || jsonRun.stdout)
  assert.equal(JSON.parse(jsonRun.stdout).ok, true)
})
