import { test } from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

import {
  RUST_ACTIVITIES,
  RUST_COMMAND_RECIPES,
  RUST_PRODUCER,
  RUST_SCHEMA_VERSION,
  RUST_TEMPLATES,
  detectRustProject,
  planRustBootstrap,
  renderRustProfileSummary,
} from "./bootstrap-rust.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(HERE, "../../..")
const SCRIPT = join(HERE, "bootstrap-rust.mjs")
const FIXTURE_FILE = join(HERE, "fixtures", "rust-baseline.json")
const fixtureDoc = JSON.parse(readFileSync(FIXTURE_FILE, "utf8"))
const projectById = new Map(fixtureDoc.projects.map((project) => [project.id, project]))

function materialize(project, root = mkdtempSync(join(tmpdir(), "bootstrap-rust-"))) {
  for (const [rel, content] of Object.entries(project.files)) {
    const path = join(root, rel)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, content)
  }
  return root
}

function treeDigest(root) {
  const rows = []
  const walk = (dir, prefix = "") => {
    for (const name of readdirSync(dir).sort()) {
      const rel = prefix ? `${prefix}/${name}` : name
      const path = join(dir, name)
      if (statSync(path).isDirectory()) {
        rows.push(`d ${rel}`)
        walk(path, rel)
      } else {
        rows.push(`f ${rel} ${createHash("sha256").update(readFileSync(path)).digest("hex")}`)
      }
    }
  }
  walk(root)
  return rows.join("\n")
}

function assertNoContent(value, where = "value") {
  if (!value || typeof value !== "object") return
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertNoContent(item, `${where}[${index}]`))
    return
  }
  for (const [key, child] of Object.entries(value)) {
    assert.notEqual(key, "content", `${where}.${key} must not carry inline content`)
    assert.notEqual(key, "apply", `${where}.${key} must not carry apply authority`)
    assertNoContent(child, `${where}.${key}`)
  }
}

test("frozen projects detect Cargo workspaces, single crates, tools, collisions and existing owners", () => {
  assert.equal(fixtureDoc.schema_version, "1.0.0")
  assert.deepEqual(RUST_ACTIVITIES, ["investigate_hypothesis", "implement_vertical_slice"])
  assert.deepEqual(RUST_COMMAND_RECIPES, ["fmt-check", "clippy", "test", "deps"])
  assert.deepEqual(
    fixtureDoc.projects.map((project) => project.id),
    [
      "single-crate-library",
      "workspace-existing-tooling",
      "external-dependency-workspace",
      "collision-single-crate",
      "partial-justfile",
      "single-crate-research",
    ],
  )
  for (const project of fixtureDoc.projects) {
    const dir = materialize(project)
    try {
      const profileA = detectRustProject(dir)
      const profileB = detectRustProject(dir)
      assert.deepEqual(profileA, profileB, project.id)
      assert.equal(JSON.stringify(profileA), JSON.stringify(profileB))
      assert.equal(profileA.schema_version, RUST_SCHEMA_VERSION)
      assert.deepEqual(profileA.producer, RUST_PRODUCER)
      assert.equal(profileA.stack, "rust")
      assert.equal(profileA.scope, ".")
      assert.equal(profileA.cargo_manifest, "Cargo.toml")
      const expected = project.expected.detection
      assert.deepEqual(profileA.workspace, expected.workspace, project.id)
      assert.equal(profileA.package_kind, expected.package_kind, project.id)
      assert.equal(profileA.external_dependencies, expected.external_dependencies, project.id)
      assert.deepEqual(profileA.toolchain, expected.toolchain, project.id)
      assert.deepEqual(profileA.existing.ci, expected.ci, project.id)
      assert.deepEqual(profileA.existing.hooks, expected.hooks, project.id)
      assert.deepEqual(profileA.collisions, expected.collisions, project.id)
      assert.equal(profileA.existing.justfile, expected.justfile, project.id)
      assert.deepEqual(profileA.existing.recipes, expected.recipes, project.id)
      assert.equal(profileA.existing.deny, expected.deny, project.id)
      assert.equal(profileA.existing.cargo_lock, expected.cargo_lock, project.id)
      assert.equal(renderRustProfileSummary(profileA), expected.summary, project.id)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }
  assert.equal(projectById.get("workspace-existing-tooling").expected.detection.workspace.kind, "workspace")
  assert.deepEqual(projectById.get("workspace-existing-tooling").expected.detection.workspace.members, ["crates/a", "crates/b"])
  assert.equal(projectById.get("workspace-existing-tooling").expected.detection.workspace.edition, "2024")
  assert.equal(projectById.get("single-crate-library").expected.detection.workspace.kind, "single-crate")
  assert.equal(projectById.get("single-crate-library").expected.detection.package_kind, "library")
  assert.equal(projectById.get("collision-single-crate").expected.detection.package_kind, "binary")
  assert.equal(projectById.get("external-dependency-workspace").expected.detection.external_dependencies, true)
  assert.equal(projectById.get("workspace-existing-tooling").expected.detection.external_dependencies, false)
  assert.deepEqual(projectById.get("collision-single-crate").expected.detection.collisions, [
    "hook manager: .pre-commit-config.yaml, lefthook.yml",
    "toolchain: rust-toolchain, rust-toolchain.toml",
  ])
  assert.match(projectById.get("workspace-existing-tooling").expected.detection.summary, /^Rust \(Cargo workspace members: crates\/a, crates\/b; edition 2024/)
  assert.match(projectById.get("single-crate-library").expected.detection.summary, /^Rust \(single crate demo; edition 2021; package library/)
})

test("plans preserve existing owners, add only missing template pieces, defer optional items and verify Rust commands", () => {
  for (const project of fixtureDoc.projects) {
    const dir = materialize(project)
    try {
      const before = treeDigest(dir)
      const profile = detectRustProject(dir)
      const snapshot = JSON.stringify(profile)
      const planA = planRustBootstrap(profile, { activity: project.activity })
      const planB = planRustBootstrap(profile, { activity: project.activity })
      assert.deepEqual(planA, planB, project.id)
      assert.equal(JSON.stringify(planA), JSON.stringify(planB))
      assert.equal(JSON.stringify(profile), snapshot, "plan must not mutate the profile")
      assert.equal(treeDigest(dir), before, "plan-only must not write")
      assert.equal(planA.schema_version, RUST_SCHEMA_VERSION)
      assert.deepEqual(planA.producer, RUST_PRODUCER)
      assert.equal(planA.stack, "rust")
      assert.equal(planA.activity, project.activity)
      assert.equal(planA.profile_summary, project.expected.detection.summary)
      assert.deepEqual(planA.summary, project.expected.plan.summary, project.id)
      assert.deepEqual(
        planA.operations.filter((operation) => operation.kind === "preserve").map((operation) => `${operation.capability}:${operation.target}`),
        project.expected.plan.preserve,
        project.id,
      )
      assert.deepEqual(
        planA.operations.filter((operation) => operation.kind === "add").map((operation) => `${operation.capability}:${operation.target}:${operation.template}`),
        project.expected.plan.add,
        project.id,
      )
      assert.deepEqual(planA.deferred.map((item) => item.capability), project.expected.plan.defer, project.id)
      assert.deepEqual(planA.verification.map((item) => item.command), project.expected.plan.verify, project.id)
      assert.deepEqual(
        Object.fromEntries(planA.requirements.map((requirement) => [requirement.id, requirement.status])),
        project.expected.plan.requirement_status,
        project.id,
      )
      assert.deepEqual(planA.collisions, project.expected.plan.collisions, project.id)
      assertNoContent(planA)
      for (const operation of planA.operations) {
        if (operation.template !== null) assert.ok(existsSync(join(REPO, operation.template)), `template exists: ${operation.template}`)
        for (const ref of operation.requirement_refs) {
          assert.ok(planA.requirements.some((requirement) => requirement.id === ref), `unknown requirement ref ${ref}`)
        }
      }
      for (const requirement of planA.requirements) {
        for (const ref of requirement.operation_refs) {
          assert.ok(planA.operations.some((operation) => operation.id === ref), `unknown operation ref ${ref}`)
        }
      }
      assert.match(renderRustProfileSummary(profile), /Rust \(/)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }

  const existing = projectById.get("workspace-existing-tooling").expected.plan
  assert.deepEqual(existing.add, [])
  assert.ok(existing.preserve.includes("toolchain:rust-toolchain.toml"))
  assert.ok(existing.preserve.includes("verification-command:justfile"))
  assert.ok(existing.preserve.includes("ci:.github/workflows/ci.yml"))
  assert.ok(existing.preserve.includes("hooks:lefthook.yml"))
  assert.ok(existing.preserve.includes("dependency-policy:deny.toml"))
  assert.ok(existing.preserve.includes("lockfile:Cargo.lock"))
  assert.ok(existing.preserve.includes("secret-safety:.gitignore"))
  assert.ok(existing.preserve.includes("product-purpose:README.md"))
  assert.ok(existing.preserve.includes("product-purpose:AGENTS.md"))

  const external = projectById.get("external-dependency-workspace").expected.plan
  assert.ok(external.add.some((item) => item.startsWith("dependency-policy:deny.toml:")))
  assert.ok(!projectById.get("single-crate-library").expected.plan.add.some((item) => item.startsWith("dependency-policy:deny.toml:")))
  assert.ok(projectById.get("collision-single-crate").expected.plan.defer.includes("collision"))
  assert.ok(projectById.get("partial-justfile").expected.plan.defer.includes("just-recipe-clippy"))
  assert.deepEqual(projectById.get("partial-justfile").expected.plan.verify, [])
  assert.ok(!projectById.get("single-crate-research").expected.plan.add.some((item) => item.includes("AGENTS.md")))
  assert.ok(projectById.get("single-crate-research").expected.plan.add.some((item) => item.startsWith("experiment-provenance:README.md:")))
})

test("Rust templates encode the exact command set and no install or forced nightly", () => {
  const toolchain = readFileSync(join(REPO, RUST_TEMPLATES.toolchain), "utf8")
  const justfile = readFileSync(join(REPO, RUST_TEMPLATES.justfile), "utf8")
  const deny = readFileSync(join(REPO, RUST_TEMPLATES.deny), "utf8")
  const ci = readFileSync(join(REPO, RUST_TEMPLATES.ci), "utf8")
  assert.match(toolchain, /channel = "stable"/)
  assert.match(toolchain, /components = \["rustfmt", "clippy"\]/)
  assert.doesNotMatch(toolchain, /nightly/)
  assert.match(justfile, /^fmt-check:\n    cargo fmt --all -- --check$/m)
  assert.match(justfile, /^clippy:\n    cargo clippy --workspace --all-targets -- -D warnings$/m)
  assert.match(justfile, /^test:\n    cargo test --workspace$/m)
  assert.match(justfile, /^deps:\n    cargo deny check$/m)
  assert.match(justfile, /^check: fmt-check clippy test$/m)
  assert.match(justfile, /^ci: check deps$/m)
  assert.match(ci, /cargo fmt --all -- --check/)
  assert.match(ci, /cargo clippy --workspace --all-targets -- -D warnings/)
  assert.match(ci, /cargo test --workspace/)
  assert.match(ci, /cargo deny check/)
  for (const text of [justfile, ci]) {
    assert.doesNotMatch(text, /cargo install|rustup|curl|nightly|npm install|uv add/)
  }
  for (const section of ["[advisories]", "[licenses]", "[bans]", "[sources]"]) assert.ok(deny.includes(section))
})

test("CLI, determinism and fail-closed detection/planning paths work", () => {
  const project = projectById.get("single-crate-library")
  const dirA = materialize(project)
  const dirB = materialize(project)
  try {
    const first = detectRustProject(dirA)
    const second = detectRustProject(dirB)
    assert.deepEqual(first, second)
    assert.equal(renderRustProfileSummary(first), renderRustProfileSummary(second))
    assert.deepEqual(planRustBootstrap(first, { activity: "implement_vertical_slice" }), planRustBootstrap(second, { activity: "implement_vertical_slice" }))

    const json = spawnSync(process.execPath, [SCRIPT, "--json", dirA], { encoding: "utf8" })
    assert.equal(json.status, 0, json.stderr)
    assert.deepEqual(JSON.parse(json.stdout), first)
    const plan = spawnSync(process.execPath, [SCRIPT, "--plan", "--activity", "investigate_hypothesis", dirA], { encoding: "utf8" })
    assert.equal(plan.status, 0, plan.stderr)
    assert.equal(JSON.parse(plan.stdout).activity, "investigate_hypothesis")
    const summary = spawnSync(process.execPath, [SCRIPT, dirA], { encoding: "utf8" })
    assert.equal(summary.status, 0)
    assert.equal(summary.stdout.trim(), renderRustProfileSummary(first))
    const help = spawnSync(process.execPath, [SCRIPT, "--help"], { encoding: "utf8" })
    assert.equal(help.status, 0)
    const badFlag = spawnSync(process.execPath, [SCRIPT, "--bogus"], { encoding: "utf8" })
    assert.equal(badFlag.status, 2)
  } finally {
    rmSync(dirA, { recursive: true, force: true })
    rmSync(dirB, { recursive: true, force: true })
  }

  const emptyDir = mkdtempSync(join(tmpdir(), "bootstrap-rust-empty-"))
  try {
    assert.throws(() => detectRustProject(emptyDir), /no readable Cargo\.toml/)
    const cli = spawnSync(process.execPath, [SCRIPT, emptyDir], { encoding: "utf8" })
    assert.equal(cli.status, 2)
    assert.match(cli.stderr, /no readable Cargo\.toml/)
  } finally {
    rmSync(emptyDir, { recursive: true, force: true })
  }
  assert.throws(() => detectRustProject("/does/not/exist"), /not readable/)
  const missing = spawnSync(process.execPath, [SCRIPT, "/does/not/exist"], { encoding: "utf8" })
  assert.equal(missing.status, 64)

  const profileDir = materialize(project)
  try {
    const profile = detectRustProject(profileDir)
    assert.throws(() => planRustBootstrap(null), /RustProjectProfile/)
    assert.throws(() => planRustBootstrap({ ...profile, stack: "python" }), /RustProjectProfile/)
    assert.throws(() => planRustBootstrap(profile, { activity: "deploy" }), /unknown Rust bootstrap activity/)
  } finally {
    rmSync(profileDir, { recursive: true, force: true })
  }
  const source = readFileSync(SCRIPT, "utf8")
  assert.doesNotMatch(source, /node:child_process|node:http|node:https|fetch\(|spawnSync|execSync|writeFile|mkdirSync|renameSync|rmSync|unlinkSync/)
})

test("Rust reference and SKILL guidance exist with preservation and no-install obligations", () => {
  const reference = readFileSync(join(HERE, "..", "references", "rust.md"), "utf8")
  for (const heading of ["## Detection and preservation", "## Command set", "## Templates", "## No installs or optional gates"]) {
    assert.ok(reference.includes(heading), `rust reference missing ${heading}`)
  }
  assert.match(reference, /cargo fmt --all -- --check/)
  assert.match(reference, /cargo clippy --workspace --all-targets -- -D warnings/)
  assert.match(reference, /cargo test --workspace/)
  assert.match(reference, /cargo deny check/)
  const skill = readFileSync(join(HERE, "..", "SKILL.md"), "utf8")
  assert.ok(skill.includes("Rust profile"))
  assert.ok(skill.includes("references/rust.md"))
  assert.match(skill, /MUST NOT install a Rust toolchain/)
})
