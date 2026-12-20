// Model-free validation for SPEC-0210 static-analysis lint tooling evaluation.
//
// Reads the frozen fixture and repository files only. It never invokes Biome,
// Oxlint, ESLint, tsc, npx, npm, git or any network/model/paid service.

import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { existsSync, readFileSync, statSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..")
const FIXTURE_REL = "docs/analysis/architecture/static-analysis-fixtures.json"
const fixture = JSON.parse(readFileSync(join(ROOT, FIXTURE_REL), "utf8"))

const sha256 = (buf) => createHash("sha256").update(buf).digest("hex")
const isPlainObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v)
const nonEmptyString = (v) => typeof v === "string" && v.trim().length > 0

const candidateArms = () => fixture.candidate_manifest.filter((arm) => arm.kind === "candidate")
const violationCases = () => fixture.seeded_cases.filter((c) => c.violation)

test("fixture declares pre-declared constraints, criteria, seeded cases and digests", () => {
  assert.equal(fixture.fixture_version, "1.0.0")
  assert.equal(fixture.spec, "SPEC-0210")
  assert.match(fixture.environment.base_commit, /^[0-9a-f]{40}$/)
  assert.equal(fixture.environment.node, "v24.22.3")
  assert.equal(fixture.environment.npm, "11.19.1")
  assert.ok(Array.isArray(fixture.frozen_policy.predeclared_fields))
  assert.ok(fixture.frozen_policy.predeclared_fields.includes("decision_criteria"))
  assert.ok(fixture.frozen_policy.predeclared_fields.includes("seeded_cases"))
  assert.ok(fixture.frozen_policy.predeclared_fields.includes("repo_inputs"))

  assert.ok(Array.isArray(fixture.hard_constraints) && fixture.hard_constraints.length >= 6)
  const hcIds = new Set()
  for (const hc of fixture.hard_constraints) {
    assert.match(hc.id, /^HC-\d+$/)
    assert.ok(!hcIds.has(hc.id))
    hcIds.add(hc.id)
    assert.ok(nonEmptyString(hc.text) && hc.text.length > 20)
  }
  for (const id of ["HC-1", "HC-2", "HC-3", "HC-4", "HC-5", "HC-6"]) assert.ok(hcIds.has(id), `missing ${id}`)

  assert.ok(Array.isArray(fixture.decision_criteria) && fixture.decision_criteria.length >= 8)
  const dcIds = new Set()
  for (const dc of fixture.decision_criteria) {
    assert.match(dc.id, /^DC-\d+$/)
    assert.ok(!dcIds.has(dc.id))
    dcIds.add(dc.id)
    assert.ok(nonEmptyString(dc.name))
    assert.ok(nonEmptyString(dc.requirement) && dc.requirement.length > 20)
  }
  for (const id of ["DC-1", "DC-2", "DC-3", "DC-4", "DC-5", "DC-6", "DC-7", "DC-8", "DC-9"]) {
    assert.ok(dcIds.has(id), `missing ${id}`)
  }
  const names = fixture.decision_criteria.map((c) => c.name).join(" | ").toLowerCase()
  for (const needle of ["dev-only exact pin", "node 24", "license", "offline/scoped install", "deterministic lint-only", "false positives", "formatting rewrite", "runtime/archive/ci-weight", "rule coverage"]) {
    assert.ok(names.includes(needle), `criteria missing ${needle}`)
  }

  assert.ok(Array.isArray(fixture.seeded_cases) && fixture.seeded_cases.length >= 7)
  const caseIds = new Set()
  const categories = new Set()
  let sawClean = false
  let sawTypeErrorControl = false
  for (const c of fixture.seeded_cases) {
    assert.ok(!caseIds.has(c.id))
    caseIds.add(c.id)
    assert.ok(nonEmptyString(c.category))
    categories.add(c.category)
    assert.equal(typeof c.violation, "boolean")
    assert.equal(c.lint_expected, c.violation ? "findings>0" : "findings==0")
    assert.ok(Number.isInteger(c.typecheck_expected_exit) && [0, 1].includes(c.typecheck_expected_exit))
    assert.ok(nonEmptyString(c.source) && c.source.endsWith("\n"))
    assert.equal(sha256(Buffer.from(c.source, "utf8")), c.source_sha256, `digest mismatch ${c.id}`)
    assert.match(c.file, /^[a-z0-9-]+\.ts$/)
    if (c.id === "clean-baseline") {
      sawClean = true
      assert.equal(c.violation, false)
      assert.equal(c.typecheck_expected_exit, 0)
    }
    if (c.id === "type-error-control") {
      sawTypeErrorControl = true
      assert.equal(c.violation, false)
      assert.equal(c.typecheck_expected_exit, 1)
    }
  }
  assert.ok(sawClean && sawTypeErrorControl)
  for (const required of ["explicit-any", "non-null-assertion", "ts-ignore", "ts-expect-error", "unsafe-double-cast", "clean-baseline"]) {
    assert.ok(categories.has(required), `missing seeded category ${required}`)
  }
  const violationCats = new Set(violationCases().map((c) => c.category))
  assert.deepEqual(
    [...violationCats].sort(),
    ["explicit-any", "non-null-assertion", "ts-expect-error", "ts-ignore", "unsafe-double-cast"],
  )
})

test("repo baseline inputs and corpus records are internally consistent frozen evaluation snapshots", () => {
  // The records were frozen at environment.base_commit; later approved slices
  // may change those files or add source modules, so this validates record
  // integrity and path existence rather than current-tree byte equality. The
  // live no-candidate-adoption invariant is checked by the next test.
  assert.match(fixture.environment.base_commit, /^[0-9a-f]{40}$/)
  assert.ok(nonEmptyString(fixture.baseline_scope))
  assert.ok(Array.isArray(fixture.repo_inputs) && fixture.repo_inputs.length >= 9)
  const seen = new Set()
  for (const input of fixture.repo_inputs) {
    assert.ok(nonEmptyString(input.path) && !input.path.includes(".."))
    assert.ok(!seen.has(input.path))
    seen.add(input.path)
    assert.ok(Number.isInteger(input.bytes) && input.bytes > 0, `invalid bytes ${input.path}`)
    assert.match(input.sha256, /^[0-9a-f]{64}$/, `invalid sha256 ${input.path}`)
    const full = join(ROOT, input.path)
    assert.ok(existsSync(full), `missing referenced repo input ${input.path}`)
    assert.ok(statSync(full).isFile(), `repo input not a file ${input.path}`)
  }
  for (const required of [
    "package.json",
    "package-lock.json",
    "tsconfig.json",
    ".dependency-cruiser.mjs",
    ".github/workflows/skills.yml",
    ".githooks/pre-commit",
    "docs/pipeline.md",
    "docs/analysis/architecture/typescript-migration-rules.md",
  ]) {
    assert.ok(seen.has(required), `repo_inputs missing ${required}`)
  }

  const corpus = fixture.corpus
  assert.equal(corpus.root, "src")
  assert.equal(corpus.glob, "src/**/*.ts")
  assert.ok(Array.isArray(corpus.files) && corpus.files.length > 0)
  assert.equal(corpus.file_count, corpus.files.length)
  const corpusPaths = []
  for (const f of corpus.files) {
    assert.ok(f.path.startsWith("src/") && !f.path.includes("..") && !corpusPaths.includes(f.path))
    corpusPaths.push(f.path)
    assert.ok(Number.isInteger(f.bytes) && f.bytes > 0)
    assert.ok(Number.isInteger(f.lines) && f.lines > 0)
    assert.match(f.sha256, /^[0-9a-f]{64}$/)
    assert.ok(existsSync(join(ROOT, f.path)), `missing referenced corpus input ${f.path}`)
    assert.ok(statSync(join(ROOT, f.path)).isFile(), `corpus input not a file ${f.path}`)
  }
  assert.deepEqual(corpusPaths, [...corpusPaths].sort())
  const totalBytes = corpus.files.reduce((sum, f) => sum + f.bytes, 0)
  const totalLines = corpus.files.reduce((sum, f) => sum + f.lines, 0)
  assert.equal(totalBytes, corpus.total_bytes)
  assert.equal(totalLines, corpus.total_lines)
  const aggregate = sha256(Buffer.from(corpus.files.map((f) => `${f.path}\n${f.sha256}\n`).join(""), "utf8"))
  assert.equal(aggregate, corpus.aggregate_sha256)

  assert.ok(isPlainObject(fixture.harness_configs))
  assert.match(fixture.harness_configs["eslint.config.mjs"], /@typescript-eslint\/no-explicit-any/)
  assert.match(fixture.harness_configs["eslint.type-aware.config.mjs"], /@typescript-eslint\/no-unsafe-type-assertion/)
  assert.match(fixture.harness_configs["eslint.type-aware.config.mjs"], /projectService:\s*true/)
  assert.match(fixture.harness_configs["fixture_seeded/package.json"], /"type":\s*"module"/)
  assert.match(fixture.harness_configs["fixture_seeded/tsconfig.json"], /"strict":\s*true/)
})

test("candidate manifest is exact-pinned with verified metadata and rule mapping coverage", () => {
  const ids = fixture.candidate_manifest.map((arm) => arm.id)
  assert.equal(new Set(ids).size, ids.length)
  for (const required of ["baseline-tsc-review", "biome", "oxlint-fast", "oxlint-typeaware", "eslint-typescript", "eslint-typescript-typeaware"]) {
    assert.ok(ids.includes(required), `missing arm ${required}`)
  }
  const baseline = fixture.candidate_manifest.find((arm) => arm.id === "baseline-tsc-review")
  assert.equal(baseline.kind, "baseline")
  assert.equal(baseline.provisioning_ref, null)
  assert.equal(baseline.packages[0].metadata.name, "typescript")
  assert.equal(baseline.packages[0].metadata.version, "7.0.2")

  const violationCats = violationCases().map((c) => c.category).sort()
  for (const arm of candidateArms()) {
    assert.equal(arm.kind, "candidate")
    assert.ok(nonEmptyString(arm.provisioning_ref))
    assert.ok(isPlainObject(fixture.provisioning[arm.provisioning_ref]), `missing provisioning ${arm.provisioning_ref}`)
    assert.ok(Array.isArray(arm.packages) && arm.packages.length >= 1)
    for (const p of arm.packages) {
      const m = p.metadata
      assert.ok(nonEmptyString(m.name))
      assert.match(m.version, /^\d+\.\d+\.\d+$/)
      assert.equal(p.pin, `${m.name}@${m.version}`)
      assert.ok(nonEmptyString(m.license))
      assert.ok(m.engines === null || (isPlainObject(m.engines) && nonEmptyString(m.engines.node)))
      assert.ok(isPlainObject(m.dependencies))
      assert.ok(isPlainObject(m.optionalDependencies))
      assert.ok(nonEmptyString(m.repository))
      assert.ok(Array.isArray(m.maintainers) && m.maintainers.length >= 1)
      assert.ok(isPlainObject(m.dist))
      assert.match(m.dist.integrity, /^sha512-[A-Za-z0-9+/=]+$/)
      assert.match(m.dist.shasum, /^[0-9a-f]{40}$/)
      assert.match(m.dist.tarball, /^https:\/\/registry\.npmjs\.org\//)
      assert.ok(Number.isInteger(m.dist.fileCount) && m.dist.fileCount > 0)
      assert.ok(Number.isInteger(m.dist.unpackedSize) && m.dist.unpackedSize > 0)
      assert.ok(Number.isInteger(m.dist.signatures) && m.dist.signatures >= 1)
      assert.ok(m.dist.attestations === null || (isPlainObject(m.dist.attestations) && nonEmptyString(m.dist.attestations.predicateType)))
    }
    assert.ok(Array.isArray(arm.temp_dependencies))
    for (const p of arm.temp_dependencies) assert.match(p.pin, /^[^@]+@\d+\.\d+\.\d+$|^@[^/]+\/[^@]+@\d+\.\d+\.\d+$/)

    assert.ok(isPlainObject(arm.rule_mapping))
    assert.deepEqual(Object.keys(arm.rule_mapping).filter((k) => violationCats.includes(k)).sort(), violationCats)
    let supported = 0
    for (const [category, entry] of Object.entries(arm.rule_mapping)) {
      assert.ok(violationCats.includes(category))
      assert.equal(typeof entry.supported, "boolean")
      if (entry.supported) {
        assert.ok(nonEmptyString(entry.rule))
        supported++
      } else {
        assert.ok(entry.rule === null || nonEmptyString(entry.rule))
      }
    }
    const declared = arm.declared_rule_support.match(/^(\d+)\/(\d+)/)
    assert.ok(declared, `declared_rule_support must start with N/M for ${arm.id}`)
    assert.equal(Number(declared[1]), supported, `rule support count mismatch ${arm.id}`)
    assert.equal(Number(declared[2]), violationCats.length)
  }

  // Baseline rule mapping covers the violation categories as unsupported.
  assert.deepEqual(Object.keys(baseline.rule_mapping).sort(), violationCats)
  assert.ok(Object.values(baseline.rule_mapping).every((entry) => entry.supported === false && entry.rule === null))
})

test("provisioning metadata is exact, complete and cleaned up outside the repository", () => {
  for (const [label, p] of Object.entries(fixture.provisioning)) {
    assert.match(p.lockfile_sha256, /^[0-9a-f]{64}$/, label)
    assert.equal(p.lockfile_version, 3)
    assert.ok(Number.isInteger(p.lock_entries_excluding_root) && p.lock_entries_excluding_root > 0)
    assert.ok(Array.isArray(p.install_commands) && p.install_commands.length >= 2)
    const allCommands = p.install_commands.join("\n")
    assert.match(allCommands, /--ignore-scripts/)
    assert.match(allCommands, /--no-audit/)
    assert.match(allCommands, /--no-fund/)
    assert.match(allCommands, /--save-exact/)
    assert.ok(p.installed_node_modules.files > 0)
    assert.ok(p.installed_node_modules.bytes > 0)
    assert.equal(p.missing_license_entries, 0, label)
    assert.equal(p.missing_integrity_entries, 0, label)
    assert.equal(p.has_install_script_entries, 0, label)
    assert.equal(p.closure_packages.length, p.lock_entries_excluding_root)
    for (const pkg of p.closure_packages) {
      assert.ok(nonEmptyString(pkg.name))
      assert.match(pkg.version, /^\d+\.\d+\.\d+$/)
      assert.ok(nonEmptyString(pkg.license), `${label} ${pkg.name} license missing`)
      assert.match(pkg.integrity, /^sha512-[A-Za-z0-9+/=]+$/, `${label} ${pkg.name} integrity`)
    }
    assert.ok(isPlainObject(p.audit))
    for (const k of ["info", "low", "moderate", "high", "critical", "total"]) {
      assert.ok(Number.isInteger(p.audit[k]) && p.audit[k] >= 0)
    }
    assert.ok(!p.temp_dir.startsWith(ROOT), "temp provisioning must be outside repository")
    assert.equal(existsSync(p.temp_dir), false, `temp provisioning not cleaned: ${p.temp_dir}`)
  }
  assert.equal(existsSync(fixture.environment.temp_workdir), false, "temp workdir not cleaned")
  assert.ok(!fixture.environment.temp_workdir.startsWith(ROOT))
})

test("evaluation matrix is consistent with seeded cases, corpus inputs, timing and decision criteria", () => {
  const candidates = candidateArms().map((arm) => arm.id).sort()
  const seededIds = fixture.seeded_cases.map((c) => c.id).sort()
  const violationCats = violationCases().map((c) => c.category)
  const seededMatrix = fixture.evaluation_matrix.seeded
  assert.deepEqual(Object.keys(seededMatrix).sort(), candidates)

  for (const [id, row] of Object.entries(seededMatrix)) {
    assert.deepEqual(Object.keys(row.findings_by_case).sort(), seededIds, id)
    for (const value of Object.values(row.findings_by_case)) {
      assert.ok(Number.isInteger(value) && value >= 0)
    }
    const derivedDetected = violationCases()
      .filter((c) => row.findings_by_case[c.id] > 0)
      .map((c) => c.category)
    const derivedMissed = violationCases()
      .filter((c) => row.findings_by_case[c.id] === 0)
      .map((c) => c.category)
    assert.deepEqual([...row.detected_categories].sort(), [...derivedDetected].sort(), `${id} detected`)
    assert.deepEqual([...row.missed_categories].sort(), [...derivedMissed].sort(), `${id} missed`)
    assert.equal(row.true_positives, derivedDetected.length)
    assert.equal(row.false_negatives, derivedMissed.length)
    assert.equal(row.true_positives + row.false_negatives, violationCats.length)
    const derivedFp = fixture.seeded_cases
      .filter((c) => !c.violation)
      .reduce((sum, c) => sum + row.findings_by_case[c.id], 0)
    assert.equal(row.false_positives, derivedFp)
    assert.equal(row.false_positives, 0, `${id} false positives on clean/negative controls`)
    if (Object.values(row.findings_by_case).some((v) => v > 0)) assert.notEqual(row.exit_code, 0)
  }

  const corpusMatrix = fixture.evaluation_matrix.corpus
  assert.deepEqual(Object.keys(corpusMatrix).sort(), candidates)
  const corpusPaths = new Set(fixture.corpus.files.map((f) => f.path))
  for (const [id, row] of Object.entries(corpusMatrix)) {
    assert.equal(row.files_scanned, fixture.corpus.file_count)
    const byRuleSum = Object.values(row.findings_by_rule).reduce((a, b) => a + b, 0)
    const byFileSum = Object.values(row.findings_by_file).reduce((a, b) => a + b, 0)
    assert.equal(row.findings_total, byRuleSum, `${id} rule sum`)
    assert.equal(row.findings_total, byFileSum, `${id} file sum`)
    assert.equal(row.files_with_findings, Object.keys(row.findings_by_file).length)
    for (const [file, count] of Object.entries(row.findings_by_file)) {
      assert.ok(corpusPaths.has(file), `${id} unknown corpus file ${file}`)
      assert.ok(Number.isInteger(count) && count > 0)
    }
    assert.equal(row.exit_code, row.findings_total > 0 ? 1 : 0, `${id} corpus exit`)
  }

  const baseline = fixture.evaluation_matrix.baseline
  assert.equal(baseline.tsc_version, "7.0.2")
  assert.equal(baseline.tsc_corpus_exit, 0)
  assert.equal(baseline.tsc_corpus_findings, 0)
  assert.deepEqual(Object.keys(baseline.tsc_seeded_exits).sort(), seededIds)
  for (const c of fixture.seeded_cases) {
    assert.equal(baseline.tsc_seeded_exits[c.id], c.typecheck_expected_exit, `tsc exit ${c.id}`)
  }

  const timing = fixture.evaluation_matrix.timing
  assert.equal(timing.samples_per_scenario, 7)
  assert.equal(timing.results.length, 11)
  const timingIds = new Set()
  for (const row of timing.results) {
    assert.ok(nonEmptyString(row.id) && !timingIds.has(row.id))
    timingIds.add(row.id)
    assert.equal(row.samples_ms.length, 7)
    assert.equal(row.exits.length, 7)
    for (const s of row.samples_ms) assert.ok(typeof s === "number" && Number.isFinite(s) && s > 0)
    const sorted = [...row.samples_ms].sort((a, b) => a - b)
    assert.equal(row.min, sorted[0])
    assert.equal(row.max, sorted[sorted.length - 1])
    assert.equal(row.median, sorted[3])
  }
  for (const id of candidates) {
    assert.ok(timingIds.has(`${id}-seeded`), `missing timing ${id}-seeded`)
    assert.ok(timingIds.has(`${id}-corpus`), `missing timing ${id}-corpus`)
  }
  assert.ok(timingIds.has("baseline-tsc-corpus"))

  const behavior = fixture.behavior
  assert.equal(behavior.deterministic_repeated_runs.samples, 2)
  assert.equal(behavior.deterministic_repeated_runs.normalized_diagnostics_identical, true)
  assert.deepEqual(Object.keys(behavior.deterministic_repeated_runs.normalized_diagnostics_sha256).sort(), candidates)
  for (const digest of Object.values(behavior.deterministic_repeated_runs.normalized_diagnostics_sha256)) {
    assert.match(digest, /^[0-9a-f]{64}$/)
  }
  assert.equal(behavior.offline_after_install.exits_match_online, true)
  assert.equal(behavior.offline_after_install.diagnostics_match_online, true)
  assert.deepEqual(Object.keys(behavior.offline_after_install.diagnostics_counts).sort(), candidates)
  for (const id of candidates) {
    const seededTotal = Object.values(seededMatrix[id].findings_by_case).reduce((a, b) => a + b, 0)
    assert.equal(behavior.offline_after_install.diagnostics_counts[id], seededTotal, `${id} offline count`)
  }
  assert.equal(behavior.lint_only_no_write.auto_fix_flags_used, false)
  assert.equal(behavior.lint_only_no_write.formatting_rewrite_flags_used, false)
  assert.equal(behavior.lint_only_no_write.all_seeded_and_corpus_copy_hashes_unchanged_after_runs, true)
  assert.equal(behavior.lint_only_no_write.biome_json_summary_changed_zero, true)
  assert.equal(behavior.lint_only_no_write.biome_check_read_only_format_diagnostics_on_seeded_fixture, 9)
  assert.ok(isPlainObject(behavior.exit_semantics))
  assert.equal(behavior.exit_semantics.baseline_tsc.clean_file_exit, 0)
  assert.equal(behavior.exit_semantics.baseline_tsc.type_error_control_exit, 1)
  for (const id of candidates) {
    const exits = behavior.exit_semantics[id]
    assert.ok(isPlainObject(exits), `missing exit semantics ${id}`)
    assert.equal(exits.clean_file_exit, 0, `${id} clean exit`)
    assert.equal(exits.seeded_directory_exit, 1, `${id} seeded exit`)
  }

  const decision = fixture.decision
  assert.equal(decision.adoption_status, "not-adopted")
  assert.equal(decision.human_approval_required, true)
  assert.equal(decision.fallback, "no-adopt-baseline")
  assert.ok(fixture.candidate_manifest.some((arm) => arm.id === decision.recommendation))
  const allArms = fixture.candidate_manifest.map((arm) => arm.id).sort()
  const criterionIds = fixture.decision_criteria.map((c) => c.id).sort()
  assert.deepEqual(Object.keys(decision.criterion_outcomes).sort(), allArms)
  for (const armId of allArms) {
    const outcomes = decision.criterion_outcomes[armId]
    assert.deepEqual(Object.keys(outcomes).sort(), criterionIds, `criteria mismatch ${armId}`)
    for (const [cid, outcome] of Object.entries(outcomes)) {
      assert.ok(["pass", "fail"].includes(outcome.status), `${armId} ${cid} status`)
      assert.ok(nonEmptyString(outcome.note), `${armId} ${cid} note`)
    }
  }
  assert.ok(Array.isArray(decision.qualifying_candidates))
  for (const id of decision.qualifying_candidates) {
    assert.ok(allArms.includes(id))
    assert.ok(Object.values(decision.criterion_outcomes[id]).every((o) => o.status === "pass"), `${id} must pass all criteria`)
  }
  if (decision.recommendation === "no-adopt-baseline") {
    assert.equal(decision.qualifying_candidates.length, 0)
  } else {
    assert.ok(decision.qualifying_candidates.includes(decision.recommendation))
    assert.ok(Object.values(decision.criterion_outcomes[decision.recommendation]).every((o) => o.status === "pass"))
    for (const id of candidates) {
      if (!decision.qualifying_candidates.includes(id)) {
        assert.ok(Object.values(decision.criterion_outcomes[id]).some((o) => o.status === "fail"), `${id} nonqualifier needs a fail`)
      }
    }
    // Decision consistency with measured false negatives.
    for (const id of candidates) {
      const fn = seededMatrix[id].false_negatives
      assert.equal(
        decision.criterion_outcomes[id]["DC-9"].status,
        fn > 0 ? "fail" : "pass",
        `${id} DC-9 must match seeded false negatives`,
      )
    }
    assert.equal(decision.criterion_outcomes["baseline-tsc-review"]["DC-9"].status, "fail")
  }
  assert.ok(nonEmptyString(decision.rationale))
  assert.ok(nonEmptyString(decision.draft_adr_direction))
  assert.ok(Array.isArray(decision.adoption_preconditions) && decision.adoption_preconditions.length >= 3)
  assert.ok(Array.isArray(decision.stop_refine_criteria) && decision.stop_refine_criteria.length >= 3)
})

test("historical SPEC-0210 record stays intact while the live tree matches approved ADR-0014 adoption exactly", () => {
  assert.ok(Array.isArray(fixture.referenced_files) && fixture.referenced_files.length >= 5)
  for (const rel of fixture.referenced_files) {
    const full = join(ROOT, rel)
    assert.ok(existsSync(full), `referenced file missing: ${rel}`)
    assert.ok(statSync(full).isFile())
  }
  const analysis = readFileSync(join(ROOT, "docs/analysis/architecture/static-analysis-evaluation.md"), "utf8")
  const evidence = readFileSync(join(ROOT, "docs/evals/static-analysis-evaluation.md"), "utf8")
  assert.ok(analysis.length > 1000)
  assert.ok(evidence.length > 1000)
  for (const hc of fixture.hard_constraints) assert.ok(analysis.includes(hc.id), `analysis missing ${hc.id}`)
  for (const dc of fixture.decision_criteria) assert.ok(analysis.includes(dc.id), `analysis missing ${dc.id}`)
  assert.ok(analysis.includes(fixture.decision.recommendation), "analysis must name recommendation")
  assert.ok(evidence.includes("SPEC-0210"))
  assert.ok(evidence.includes(FIXTURE_REL))
  for (const needle of [
    "@biomejs/biome@2.6.11",
    "oxlint@1.98.0",
    "oxlint-tsgolint@7.1.2000",
    "eslint@10.17.0",
    "typescript-eslint@8.76.0",
    "typescript@6.0.3",
    "typescript@7.0.2",
  ]) {
    assert.ok(evidence.includes(needle), `evidence missing metadata needle ${needle}`)
  }

  // Approved ADR-0014 adoption: accepted authority and exact dev-only pins.
  const adrRel = "docs/decisions/ADR-0014-type-aware-oxlint-dev-only-adoption.md"
  const adr = readFileSync(join(ROOT, adrRel), "utf8")
  assert.match(adr, /- \*\*Status:\*\* Accepted/)
  assert.match(adr, /oxlint@1\.98\.0/)
  assert.match(adr, /oxlint-tsgolint@7\.1\.2000/)
  const decisionsIndex = readFileSync(join(ROOT, "docs/decisions/README.md"), "utf8")
  assert.match(decisionsIndex, /ADR-0014-type-aware-oxlint-dev-only-adoption\.md/)
  assert.match(decisionsIndex, /ADR-0014[^\n]*\| Accepted \|/)

  const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"))
  assert.deepEqual(pkg.dependencies, { commander: "15.1.0" })
  assert.deepEqual(pkg.devDependencies, {
    "@stryker-mutator/core": "10.2.0",
    "@swc/core": "1.16.31",
    "@types/node": "24.19.5",
    "dependency-cruiser": "18.9.1",
    "fast-check": "5.0.1",
    oxlint: "1.98.0",
    "oxlint-tsgolint": "7.1.2000",
    typescript: "7.0.2",
  })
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
  assert.equal(pkg.scripts["lint:code"], "node scripts/check-code-lint.mjs")
  assert.equal(pkg.scripts["security:deps"], "node scripts/check-dependency-baseline.mjs")
  assert.equal(existsSync(join(ROOT, "scripts/check-code-lint.mjs")), true)
  assert.equal(existsSync(join(ROOT, "scripts/check-dependency-baseline.mjs")), true)
  assert.equal(existsSync(join(ROOT, ".oxlintrc.json")), true)

  const config = JSON.parse(readFileSync(join(ROOT, ".oxlintrc.json"), "utf8"))
  assert.deepEqual(Object.keys(config.rules).sort(), [
    "typescript/ban-ts-comment",
    "typescript/no-explicit-any",
    "typescript/no-non-null-assertion",
    "typescript/no-unsafe-type-assertion",
  ])
  assert.deepEqual(config.plugins, ["typescript"])
  assert.deepEqual(config.categories, {
    correctness: "allow",
    suspicious: "allow",
    pedantic: "allow",
    perf: "allow",
    style: "allow",
    restriction: "allow",
    nursery: "allow",
  })
  assert.equal(config.options.denyWarnings, true)
  assert.equal(config.rules["typescript/no-explicit-any"], "error")
  assert.equal(config.rules["typescript/no-non-null-assertion"], "error")
  assert.equal(config.rules["typescript/no-unsafe-type-assertion"], "error")
  assert.equal(config.rules["typescript/ban-ts-comment"][0], "error")
  assert.equal(config.rules["typescript/ban-ts-comment"][1]["ts-ignore"], true)
  assert.equal(config.rules["typescript/ban-ts-comment"][1]["ts-nocheck"], true)
  assert.equal(config.rules["typescript/ban-ts-comment"][1]["ts-expect-error"], "allow-with-description")
  assert.ok(config.rules["typescript/ban-ts-comment"][1].minimumDescriptionLength >= 10)

  const lock = JSON.parse(readFileSync(join(ROOT, "package-lock.json"), "utf8"))
  assert.deepEqual(lock.packages[""].dependencies, { commander: "15.1.0" })
  assert.deepEqual(lock.packages[""].devDependencies, pkg.devDependencies)
  for (const [name, version] of [
    ["oxlint", "1.98.0"],
    ["oxlint-tsgolint", "7.1.2000"],
  ]) {
    const entry = lock.packages[`node_modules/${name}`]
    assert.equal(entry.version, version)
    assert.equal(entry.dev, true)
    assert.equal(entry.license, "MIT")
  }

  const workflow = readFileSync(join(ROOT, ".github/workflows/skills.yml"), "utf8")
  assert.match(workflow, /^\s*-\s+run: npm run lint:code\s*$/m)
  assert.doesNotMatch(workflow, /npm run lint:code\n\s+continue-on-error:\s*true/)
  assert.doesNotMatch(workflow, /continue-on-error:\s*true/)

  const baseline = JSON.parse(
    readFileSync(join(ROOT, "scripts/lib/fixtures/oxlint-baseline.json"), "utf8"),
  )
  assert.equal(baseline.version, 1)
  assert.ok(Array.isArray(baseline.entries) && baseline.entries.length === 85)
  for (const entry of baseline.entries) {
    assert.match(entry.file, /^src\//)
    assert.equal(entry.file.includes("*"), false)
    assert.ok(config.rules[entry.rule])
    assert.match(entry.source_sha256, /^[0-9a-f]{64}$/)
    for (const field of ["category", "rationale", "remediation_trigger"]) {
      assert.ok(typeof entry[field] === "string" && entry[field].trim().length > 0)
    }
  }

  const packageText = readFileSync(join(ROOT, "package.json"), "utf8")
  const lockText = readFileSync(join(ROOT, "package-lock.json"), "utf8")
  const rejectedCandidatePattern = /biome|eslint/i
  assert.equal(rejectedCandidatePattern.test(packageText), false, "Biome/ESLint leaked into package.json")
  assert.equal(rejectedCandidatePattern.test(lockText), false, "Biome/ESLint leaked into package-lock.json")
  for (const rel of [
    "tsconfig.json",
    ".dependency-cruiser.mjs",
    ".github/workflows/skills.yml",
    ".githooks/pre-commit",
    "docs/pipeline.md",
  ]) {
    const text = readFileSync(join(ROOT, rel), "utf8")
    assert.equal(rejectedCandidatePattern.test(text), false, `Biome/ESLint leaked into ${rel}`)
  }
  assert.equal(JSON.stringify(pkg).includes("typescript-eslint"), false)

  for (const forbidden of [
    "biome.json",
    "biome.jsonc",
    ".oxlintrc",
    "oxlint.json",
    "eslint.config.js",
    "eslint.config.mjs",
    "eslint.config.cjs",
    "eslint.config.ts",
  ]) {
    assert.equal(existsSync(join(ROOT, forbidden)), false, `unapproved adoption config present: ${forbidden}`)
  }
  for (const installed of ["@biomejs", "eslint", "typescript-eslint"]) {
    assert.equal(existsSync(join(ROOT, "node_modules", installed)), false, `unapproved candidate installed: ${installed}`)
  }
  for (const installed of ["oxlint", "oxlint-tsgolint"]) {
    assert.equal(existsSync(join(ROOT, "node_modules", installed)), true, `approved local tool missing: ${installed}`)
  }
})
