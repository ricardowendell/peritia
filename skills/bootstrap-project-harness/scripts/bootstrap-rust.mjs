// bootstrap-rust.mjs — read-only Rust profile detection and pure plan-only
// Rust bootstrap planner (SPEC-0137 / B8).
//
// Detection reads Cargo.toml and existing toolchain/hook/CI/command files and
// never writes, installs, executes cargo or opens the network. Planning consumes
// the resulting profile and returns a deterministic content-free plan with
// preserve/add/defer/verify operations referencing shipped Rust templates by
// path. No optional sensor becomes a required gate and no nightly/tool install
// is proposed.

import { createHash } from "node:crypto"
import { existsSync, lstatSync, readdirSync, readFileSync, statSync } from "node:fs"
import { isAbsolute, join, relative, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"

export const RUST_SCHEMA_VERSION = "1.0.0"
export const RUST_PRODUCER = Object.freeze({ name: "bootstrap-rust", version: "1.0.0" })
export const RUST_TEMPLATES = Object.freeze({
  toolchain: "skills/bootstrap-project-harness/templates/rust/rust-toolchain.toml.template",
  justfile: "skills/bootstrap-project-harness/templates/rust/justfile.template",
  deny: "skills/bootstrap-project-harness/templates/rust/deny.toml.template",
  ci: "skills/bootstrap-project-harness/templates/rust/.github/workflows/ci.yml.template",
  gitignore: "skills/bootstrap-project-harness/templates/.gitignore.template",
  readme: "skills/bootstrap-project-harness/templates/README.template",
  agents: "skills/bootstrap-project-harness/templates/AGENTS.md.template",
})

export const RUST_ACTIVITIES = Object.freeze(["investigate_hypothesis", "implement_vertical_slice"])
export const RUST_COMMAND_RECIPES = Object.freeze(["fmt-check", "clippy", "test", "deps"])

const TOOLCHAIN_FILES = ["rust-toolchain.toml", "rust-toolchain"]
const HOOK_FILES = ["lefthook.yml", "lefthook.yaml", ".lefthook.yml", ".pre-commit-config.yaml", ".husky"]
const OTHER_CI_FILES = [".gitlab-ci.yml", ".circleci/config.yml", "Jenkinsfile", "azure-pipelines.yml", ".buildkite/pipeline.yml"]
const RUSTFMT_CONFIGS = ["rustfmt.toml", ".rustfmt.toml"]
const MAX_READ_BYTES = 2 * 1024 * 1024

function canonical(value) {
  if (value === null || value === undefined) return "null"
  if (typeof value !== "object") return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`
  return `{${Object.keys(value)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`)
    .join(",")}}`
}

function digestOf(value) {
  return `sha256:${createHash("sha256").update(canonical(value)).digest("hex")}`
}

function rustError(message, code) {
  const error = new Error(message)
  error.code = code
  return error
}

function resolveRoot(root) {
  if (typeof root !== "string" || !root.trim()) throw rustError("rust root must be a directory path", "RUST_UNREADABLE")
  const absolute = resolve(root)
  let stats
  try {
    stats = statSync(absolute)
  } catch {
    throw rustError(`rust root is not readable: ${root}`, "RUST_UNREADABLE")
  }
  if (!stats.isDirectory()) throw rustError(`rust root is not a directory: ${root}`, "RUST_UNREADABLE")
  return absolute
}

function has(root, rel) {
  try {
    lstatSync(join(root, rel))
    return true
  } catch {
    return false
  }
}

function readText(root, rel) {
  try {
    const path = join(root, rel)
    const stats = lstatSync(path)
    if (!stats.isFile() || stats.size > MAX_READ_BYTES) return null
    return readFileSync(path, "utf8")
  } catch {
    return null
  }
}

function safeMemberPath(root, member) {
  if (typeof member !== "string" || !member.trim()) return null
  const normalized = member.replace(/\\/g, "/").replace(/\/+$/, "")
  if (!normalized || isAbsolute(normalized) || /^[A-Za-z]:/.test(normalized)) return null
  const parts = normalized.split("/")
  if (parts.some((part) => !part || part === "." || part === "..")) return null
  const target = resolve(root, normalized)
  const rel = relative(root, target)
  if (!rel || rel.startsWith("..") || isAbsolute(rel) || rel === sep) return null
  return rel
}

function parseCargoWorkspace(cargoText) {
  const workspace = /^\s*\[workspace\]\s*$/m.test(cargoText) || /^\s*\[workspace\./m.test(cargoText)
  const membersMatch = cargoText.match(/members\s*=\s*\[([\s\S]*?)\]/m)
  const members = membersMatch
    ? [...membersMatch[1].matchAll(/"([^"]+)"/g)].map((match) => match[1]).sort()
    : []
  const edition = (cargoText.match(/^\s*edition\s*=\s*"([^"]+)"/m) ?? [])[1] ?? null
  const packageName = (cargoText.match(/^\s*name\s*=\s*"([^"]+)"/m) ?? [])[1] ?? null
  return { kind: workspace ? "workspace" : "single-crate", members, edition, package_name: packageName }
}

function hasDependencyEntries(text) {
  let inDependencies = false
  for (const raw of String(text ?? "").split("\n")) {
    const line = raw.replace(/#.*$/, "").trim()
    if (!line) continue
    const section = line.match(/^\[([^\]]+)\]$/)
    if (section) {
      inDependencies = section[1].trim().toLowerCase().endsWith("dependencies")
      continue
    }
    if (inDependencies && /^[A-Za-z0-9_-]+\s*=/.test(line)) return true
  }
  return false
}

function readToolchain(root) {
  const paths = TOOLCHAIN_FILES.filter((path) => has(root, path)).sort()
  let channel = null
  const components = new Set()
  for (const path of paths) {
    const text = readText(root, path) ?? ""
    if (channel === null) channel = (text.match(/^\s*channel\s*=\s*"([^"]+)"/m) ?? [])[1] ?? null
    const match = text.match(/components\s*=\s*\[([\s\S]*?)\]/)
    if (match) for (const item of match[1].matchAll(/"([^"]+)"/g)) components.add(item[1])
  }
  return { paths, channel, components: [...components].sort() }
}

function readJustfile(root) {
  const path = "justfile"
  const present = has(root, path)
  const text = present ? readText(root, path) ?? "" : ""
  const recipes = {
    fmtCheck: /^fmt-check\s*:/m.test(text),
    clippy: /^clippy\s*:/m.test(text),
    test: /^test\s*:/m.test(text),
    deps: /^deps\s*:/m.test(text),
  }
  return { present, path, recipes }
}

function readCiPaths(root) {
  const found = new Set()
  let workflows = []
  try {
    workflows = readdirSync(join(root, ".github", "workflows")).filter((name) => /\.ya?ml$/.test(name))
  } catch {
    workflows = []
  }
  for (const name of workflows) found.add(`.github/workflows/${name}`)
  for (const path of OTHER_CI_FILES) if (has(root, path)) found.add(path)
  return [...found].sort()
}

function readHooks(root) {
  return HOOK_FILES.filter((path) => has(root, path)).sort()
}

function readRustfmt(root) {
  return RUSTFMT_CONFIGS.filter((path) => has(root, path)).sort()
}

function scanExternalDependencies(root, workspace, cargoText) {
  if (hasDependencyEntries(cargoText)) return true
  for (const member of workspace.members) {
    const rel = safeMemberPath(root, member)
    if (!rel) continue
    const text = readText(root, join(rel, "Cargo.toml"))
    if (text && hasDependencyEntries(text)) return true
  }
  return false
}

export function detectRustProject(root = ".") {
  const rootAbs = resolveRoot(root)
  const cargoText = readText(rootAbs, "Cargo.toml")
  if (cargoText === null) throw rustError("no readable Cargo.toml found for Rust profile", "RUST_NO_MANIFEST")
  const workspace = parseCargoWorkspace(cargoText)
  const toolchain = readToolchain(rootAbs)
  const justfile = readJustfile(rootAbs)
  const ci = readCiPaths(rootAbs)
  const hooks = readHooks(rootAbs)
  const rustfmtConfig = readRustfmt(rootAbs)
  const packageKind = has(rootAbs, "src/lib.rs") ? "library" : has(rootAbs, "src/main.rs") ? "binary" : "unknown"
  const external = scanExternalDependencies(rootAbs, workspace, cargoText)
  const collisions = []
  if (toolchain.paths.length > 1) collisions.push(`toolchain: ${toolchain.paths.join(", ")}`)
  if (hooks.length > 1) collisions.push(`hook manager: ${hooks.join(", ")}`)
  if (rustfmtConfig.length > 1) collisions.push(`rustfmt config: ${rustfmtConfig.join(", ")}`)
  const existing = {
    justfile: justfile.present,
    justfile_path: justfile.present ? justfile.path : null,
    recipes: justfile.recipes,
    ci,
    hooks,
    deny: has(rootAbs, "deny.toml"),
    clippy: has(rootAbs, "clippy.toml"),
    rustfmt_config: rustfmtConfig,
    cargo_lock: has(rootAbs, "Cargo.lock"),
    gitignore: has(rootAbs, ".gitignore"),
    readme: has(rootAbs, "README.md"),
    agents: has(rootAbs, "AGENTS.md"),
  }
  return {
    schema_version: RUST_SCHEMA_VERSION,
    producer: { ...RUST_PRODUCER },
    scope: ".",
    stack: "rust",
    cargo_manifest: "Cargo.toml",
    workspace,
    package_kind: packageKind,
    external_dependencies: external,
    toolchain,
    existing,
    collisions: collisions.sort(),
  }
}

export function renderRustProfileSummary(profile) {
  validateProfile(profile)
  const ws = profile.workspace
  const kind =
    ws.kind === "workspace"
      ? `Cargo workspace${ws.members.length ? ` members: ${ws.members.join(", ")}` : ""}`
      : `single crate${ws.package_name ? ` ${ws.package_name}` : ""}`
  const preserved = [
    profile.cargo_manifest,
    ...profile.toolchain.paths,
    ...(profile.existing.justfile_path ? [profile.existing.justfile_path] : []),
    ...profile.existing.ci,
    ...profile.existing.hooks,
    ...(profile.existing.deny ? ["deny.toml"] : []),
    ...profile.existing.rustfmt_config,
    ...(profile.existing.cargo_lock ? ["Cargo.lock"] : []),
  ]
  const parts = [`Rust (${kind}; edition ${ws.edition ?? "unknown"}; package ${profile.package_kind}`]
  parts.push(`preserved: ${[...new Set(preserved)].sort().join(", ") || "none"}`)
  if (profile.collisions.length) parts.push(`collisions: ${profile.collisions.join("; ")}`)
  parts.push(`toolchain: ${profile.toolchain.paths.length ? profile.toolchain.channel ?? "configured" : "missing"}`)
  return `${parts.join("; ")})`
}

function validateProfile(profile) {
  if (!profile || typeof profile !== "object" || profile.schema_version !== RUST_SCHEMA_VERSION || profile.stack !== "rust") {
    throw new Error("Rust plan requires a schema_version 1.0.0 RustProjectProfile")
  }
  if (!profile.workspace || !["workspace", "single-crate"].includes(profile.workspace.kind)) {
    throw new Error("Rust profile has no recognized workspace kind")
  }
  if (!profile.toolchain || !Array.isArray(profile.toolchain.paths)) throw new Error("Rust profile has no toolchain record")
  if (!profile.existing || typeof profile.existing !== "object") throw new Error("Rust profile has no existing record")
  if (!Array.isArray(profile.existing.ci) || !Array.isArray(profile.existing.hooks)) {
    throw new Error("Rust profile existing ci/hooks must be arrays")
  }
  if (!Array.isArray(profile.collisions)) throw new Error("Rust profile collisions must be an array")
}

export function planRustBootstrap(profile, { activity = "implement_vertical_slice" } = {}) {
  validateProfile(profile)
  if (!RUST_ACTIVITIES.includes(activity)) {
    throw new Error(`unknown Rust bootstrap activity ${JSON.stringify(activity ?? null)}; expected ${RUST_ACTIVITIES.join(" or ")}`)
  }
  const existing = profile.existing
  const toolchainPresent = profile.toolchain.paths.length > 0
  const recipesComplete = RUST_COMMAND_RECIPES.every((recipe) =>
    recipe === "fmt-check" ? existing.recipes.fmtCheck : Boolean(existing.recipes[recipe]),
  )
  const commandsStatus = !existing.justfile ? "absent" : recipesComplete ? "present" : "partial"
  const dependencyPresent = existing.deny || !profile.external_dependencies
  const readmePresent = Boolean(existing.readme)
  const agentsPresent = Boolean(existing.agents)
  const requirements = []
  const requirementById = new Map()
  const operations = []
  let sequence = 0

  function addRequirement(id, capability, status, reason, mandatory = true) {
    const requirement = { id, capability, mandatory, status, reason, operation_refs: [] }
    requirements.push(requirement)
    requirementById.set(id, requirement)
    return requirement
  }

  function emit(kind, options) {
    const id = `OP-${String(++sequence).padStart(2, "0")}`
    const refs = [...new Set(options.requirement_refs ?? [])]
    const record = {
      id,
      kind,
      capability: options.capability ?? null,
      target: options.target ?? null,
      template: options.template ?? null,
      provider: options.provider ?? null,
      evidence: options.evidence ?? null,
      requirement_refs: refs,
      reason: options.reason,
    }
    operations.push(record)
    for (const ref of refs) requirementById.get(ref)?.operation_refs.push(id)
    return record
  }

  addRequirement("REQ-MANIFEST", "manifest", "present", "existing Cargo manifest")
  addRequirement("REQ-TOOLCHAIN", "toolchain", toolchainPresent ? "present" : "absent", "pinned Rust toolchain configuration")
  addRequirement("REQ-FORMATTER", "formatter", toolchainPresent ? "present" : "absent", "rustfmt component and fmt --check command")
  addRequirement("REQ-LINTER", "linter", toolchainPresent ? "present" : "absent", "clippy component with clippy -D warnings command")
  addRequirement("REQ-TEST", "test", toolchainPresent ? "present" : "absent", "cargo test --workspace command")
  addRequirement("REQ-VERIFY", "verification-command", commandsStatus, "named fmt-check, clippy, test and deps commands")
  addRequirement(
    "REQ-DEPENDENCY-POLICY",
    "dependency-policy",
    dependencyPresent ? "present" : "absent",
    profile.external_dependencies
      ? "cargo deny check and deny.toml policy for external dependencies"
      : "cargo deny check; no external dependency configuration is required",
  )
  addRequirement("REQ-CI", "ci", existing.ci.length ? "present" : "absent", "CI invoking the same Rust commands")
  addRequirement("REQ-SECRET-SAFETY", "secret-safety", existing.gitignore ? "present" : "absent", "repository ignore/secret safety metadata")
  if (activity === "investigate_hypothesis") {
    addRequirement("REQ-EXPERIMENT-PROVENANCE", "experiment-provenance", readmePresent ? "present" : "absent", "minimal experiment purpose and provenance README")
  } else {
    const productStatus = readmePresent && agentsPresent ? "present" : readmePresent || agentsPresent ? "partial" : "absent"
    addRequirement("REQ-PRODUCT-PURPOSE", "product-purpose", productStatus, "minimal product purpose and AGENTS routing")
  }

  emit("preserve", {
    capability: "manifest",
    target: "Cargo.toml",
    provider: "cargo",
    evidence: ["file:Cargo.toml"],
    requirement_refs: ["REQ-MANIFEST"],
    reason: "preserve existing Rust manifest and workspace metadata",
  })

  if (toolchainPresent) {
    for (const path of profile.toolchain.paths) {
      emit("preserve", {
        capability: "toolchain",
        target: path,
        provider: "rust-toolchain",
        evidence: [`file:${path}`],
        requirement_refs: ["REQ-TOOLCHAIN", "REQ-FORMATTER", "REQ-LINTER", "REQ-TEST"],
        reason: `preserve existing Rust toolchain configuration${profile.toolchain.channel ? ` (channel ${profile.toolchain.channel})` : ""}; do not install or change it`,
      })
    }
  } else {
    emit("add", {
      capability: "toolchain",
      target: "rust-toolchain.toml",
      template: RUST_TEMPLATES.toolchain,
      requirement_refs: ["REQ-TOOLCHAIN", "REQ-FORMATTER", "REQ-LINTER", "REQ-TEST"],
      reason: "add pinned Rust toolchain template with rustfmt and clippy components; no toolchain is installed",
    })
  }

  if (existing.cargo_lock) {
    emit("preserve", {
      capability: "lockfile",
      target: "Cargo.lock",
      provider: "cargo-lock",
      evidence: ["file:Cargo.lock"],
      requirement_refs: [],
      reason: "preserve existing committed Cargo lockfile",
    })
  } else {
    emit("defer", {
      capability: "lockfile",
      reason: "Cargo.lock is not generated automatically; commit policy differs for libraries, binaries and workspaces",
    })
  }

  if (existing.justfile) {
    emit("preserve", {
      capability: "verification-command",
      target: "justfile",
      provider: "justfile",
      evidence: ["file:justfile"],
      requirement_refs: ["REQ-VERIFY"],
      reason: "preserve existing justfile; missing recipes are named rather than overwritten",
    })
    const recipeFlags = {
      "fmt-check": existing.recipes.fmtCheck,
      clippy: existing.recipes.clippy,
      test: existing.recipes.test,
      deps: existing.recipes.deps,
    }
    for (const recipe of RUST_COMMAND_RECIPES) {
      if (!recipeFlags[recipe]) {
        emit("defer", {
          capability: `just-recipe-${recipe}`,
          reason: `existing justfile preserved; add the missing ${recipe} recipe manually`,
        })
      }
    }
  } else {
    emit("add", {
      capability: "verification-command",
      target: "justfile",
      template: RUST_TEMPLATES.justfile,
      requirement_refs: ["REQ-VERIFY"],
      reason: "add Rust command set template (fmt-check, clippy, test, deps, check, ci)",
    })
  }

  if (existing.ci.length) {
    for (const path of existing.ci) {
      emit("preserve", {
        capability: "ci",
        target: path,
        provider: "existing-ci",
        evidence: [`file:${path}`],
        requirement_refs: ["REQ-CI"],
        reason: "preserve existing CI job and its commands",
      })
    }
  } else {
    emit("add", {
      capability: "ci",
      target: ".github/workflows/ci.yml",
      template: RUST_TEMPLATES.ci,
      requirement_refs: ["REQ-CI"],
      reason: "add CI workflow invoking the same fmt/clippy/test/dependency-policy commands",
    })
  }

  if (existing.deny) {
    emit("preserve", {
      capability: "dependency-policy",
      target: "deny.toml",
      provider: "cargo-deny",
      evidence: ["file:deny.toml"],
      requirement_refs: ["REQ-DEPENDENCY-POLICY"],
      reason: "preserve existing dependency policy configuration",
    })
  } else if (profile.external_dependencies) {
    emit("add", {
      capability: "dependency-policy",
      target: "deny.toml",
      template: RUST_TEMPLATES.deny,
      requirement_refs: ["REQ-DEPENDENCY-POLICY"],
      reason: "add dependency policy template because external dependencies are present",
    })
  } else {
    emit("defer", {
      capability: "deny-config",
      reason: "no external dependencies detected; deny.toml policy configuration is not required",
    })
  }

  if (existing.hooks.length) {
    for (const path of existing.hooks) {
      emit("preserve", {
        capability: "hooks",
        target: path,
        provider: "existing-hooks",
        evidence: [`file:${path}`],
        requirement_refs: [],
        reason: "preserve existing hook configuration; do not install a second hook manager",
      })
    }
  } else {
    emit("defer", {
      capability: "hooks",
      reason: "hook configuration is optional for the Rust profile and is not a required gate",
    })
  }

  if (existing.gitignore) {
    emit("preserve", {
      capability: "secret-safety",
      target: ".gitignore",
      provider: "gitignore",
      evidence: ["file:.gitignore"],
      requirement_refs: ["REQ-SECRET-SAFETY"],
      reason: "preserve existing repository ignore metadata",
    })
  } else {
    emit("add", {
      capability: "secret-safety",
      target: ".gitignore",
      template: RUST_TEMPLATES.gitignore,
      requirement_refs: ["REQ-SECRET-SAFETY"],
      reason: "add repository ignore/secret safety metadata",
    })
  }

  if (activity === "investigate_hypothesis") {
    if (readmePresent) {
      emit("preserve", {
        capability: "experiment-provenance",
        target: "README.md",
        provider: "README.md",
        evidence: ["file:README.md"],
        requirement_refs: ["REQ-EXPERIMENT-PROVENANCE"],
        reason: "preserve existing minimal experiment provenance notes",
      })
    } else {
      emit("add", {
        capability: "experiment-provenance",
        target: "README.md",
        template: RUST_TEMPLATES.readme,
        requirement_refs: ["REQ-EXPERIMENT-PROVENANCE"],
        reason: "add minimal experiment provenance template",
      })
    }
  } else {
    for (const [target, template, present, label] of [
      ["README.md", RUST_TEMPLATES.readme, readmePresent, "minimal product purpose"],
      ["AGENTS.md", RUST_TEMPLATES.agents, agentsPresent, "AGENTS routing"],
    ]) {
      if (present) {
        emit("preserve", {
          capability: "product-purpose",
          target,
          provider: target,
          evidence: [`file:${target}`],
          requirement_refs: ["REQ-PRODUCT-PURPOSE"],
          reason: `preserve existing ${label}`,
        })
      } else {
        emit("add", {
          capability: "product-purpose",
          target,
          template,
          requirement_refs: ["REQ-PRODUCT-PURPOSE"],
          reason: `add ${label} from the template`,
        })
      }
    }
  }

  if (profile.collisions.length) {
    emit("defer", {
      capability: "collision",
      reason: `existing conflicting owners reported by name and preserved: ${profile.collisions.join("; ")}`,
    })
  }
  emit("defer", {
    capability: "docs-sensor",
    reason: "the Rust profile does not add or require a documentation sensor gate",
  })
  if (activity === "investigate_hypothesis") {
    emit("defer", { capability: "full-product-docs", reason: "research keeps minimal experiment provenance only" })
    emit("defer", { capability: "architecture-docs", reason: "architecture rules wait for durable structure" })
  } else {
    emit("defer", { capability: "full-product-docs", reason: "durable slice keeps minimal purpose/routing only" })
    emit("defer", { capability: "architecture-docs", reason: "architecture rules wait for accepted constraints" })
  }

  const commandsComplete = !existing.justfile || recipesComplete
  if (commandsComplete) {
    emit("verify", {
      capability: "verification-command",
      target: "just check",
      requirement_refs: ["REQ-FORMATTER", "REQ-LINTER", "REQ-TEST", "REQ-VERIFY"],
      reason: "run cargo fmt --all -- --check, cargo clippy --workspace --all-targets -- -D warnings and cargo test --workspace",
    })
    emit("verify", {
      capability: "verification-command",
      target: "just deps",
      requirement_refs: ["REQ-DEPENDENCY-POLICY", "REQ-VERIFY"],
      reason: "run cargo deny check dependency policy",
    })
  }

  const deferred = operations
    .filter((operation) => operation.kind === "defer")
    .map((operation) => ({ operation_id: operation.id, capability: operation.capability, reason: operation.reason }))
  const verification = operations
    .filter((operation) => operation.kind === "verify")
    .map((operation) => ({
      operation_id: operation.id,
      command: operation.target,
      requirement_refs: operation.requirement_refs,
      purpose: operation.reason,
    }))
  const summary = { preserve: 0, add: 0, merge: 0, defer: 0, verify: 0, total: operations.length }
  for (const operation of operations) summary[operation.kind]++

  return {
    schema_version: RUST_SCHEMA_VERSION,
    producer: { ...RUST_PRODUCER },
    activity,
    stack: "rust",
    input_profile_digest: digestOf(profile),
    profile_summary: renderRustProfileSummary(profile),
    requirements,
    operations,
    deferred,
    verification,
    collisions: [...profile.collisions],
    summary,
  }
}

const USAGE = `Usage: node scripts/bootstrap-rust.mjs [--json] [--plan] [--activity <activity>] [dir]

Default prints the Rust profile summary; --json prints the RustProjectProfile;
--plan prints a plan-only Rust bootstrap plan. Detection is read-only and never
writes, installs or executes cargo.
`

function parseCli(argv) {
  const opt = { dir: ".", json: false, plan: false, activity: "implement_vertical_slice", help: false }
  let positional = false
  for (let index = 2; index < argv.length; index++) {
    const arg = argv[index]
    if (arg === "--json") opt.json = true
    else if (arg === "--plan") opt.plan = true
    else if (arg === "--activity") {
      const value = argv[++index]
      if (!value || value.startsWith("--")) throw new Error("--activity needs a value")
      opt.activity = value
    } else if (arg === "--help" || arg === "-h") opt.help = true
    else if (arg.startsWith("-")) throw new Error(`unknown flag ${arg}`)
    else if (positional) throw new Error(`unexpected argument ${arg}`)
    else {
      opt.dir = arg
      positional = true
    }
  }
  return opt
}

function main(argv) {
  let opt
  try {
    opt = parseCli(argv)
  } catch (error) {
    console.error(error.message)
    console.error(USAGE)
    return 2
  }
  if (opt.help) {
    console.log(USAGE)
    return 0
  }
  try {
    const profile = detectRustProject(opt.dir)
    const output = opt.plan ? planRustBootstrap(profile, { activity: opt.activity }) : profile
    if (opt.json || opt.plan) console.log(JSON.stringify(output, null, 2))
    else console.log(renderRustProfileSummary(profile))
    return 0
  } catch (error) {
    console.error(error.message)
    return error.code === "RUST_UNREADABLE" ? 64 : 2
  }
}

const invoked = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]
if (invoked) process.exit(main(process.argv))
