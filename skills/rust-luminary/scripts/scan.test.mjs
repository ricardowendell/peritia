import { test } from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(HERE, "../../..")
const SCAN = join(HERE, "scan.mjs")
const WORKSPACE = join(REPO, "evals/rust-luminary/workspaces/above-root-embed")

function runScan(args) {
  const result = spawnSync(process.execPath, [SCAN, "--json", ...args], { encoding: "utf8", timeout: 180_000 })
  assert.equal(result.status, 0, result.stderr || result.stdout)
  return JSON.parse(result.stdout).results[0]
}

function treeHash(dir) {
  const files = []
  const walk = (current) => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      if (entry.name === "target" || entry.name === ".git") continue
      const path = join(current, entry.name)
      if (entry.isDirectory()) walk(path)
      else if (entry.isFile()) files.push(path)
    }
  }
  walk(dir)
  files.sort()
  const hash = createHash("sha256")
  for (const file of files) {
    hash.update(relative(dir, file))
    hash.update("\0")
    hash.update(readFileSync(file))
    hash.update("\0")
  }
  return hash.digest("hex")
}

test("above-root include compiles from a bounded explicit root", () => {
  const before = treeHash(WORKSPACE)
  const result = runScan(["--root", WORKSPACE, join(WORKSPACE, "engine")])
  assert.equal(result.target, relative(REPO, join(WORKSPACE, "engine")))
  assert.equal(
    result.findings.some((f) => f.kind === "compile"),
    false,
    JSON.stringify(result.findings),
  )
  assert.equal(
    result.findings.some((f) => /couldn't read/i.test(f.message ?? "")),
    false,
  )
  assert.equal(
    result.findings.some((f) => f.kind === "copy-incomplete"),
    false,
  )
  if (!result.findings.some((f) => f.kind === "toolchain-missing" && f.message === "cargo")) {
    const check = result.checks.find((c) => c.name === "cargo check")
    assert.ok(check, "expected cargo check to run")
    assert.equal(check.status, "ok")
  }
  assert.ok(result.metrics.copied.files >= 3)
  assert.ok(result.metrics.copied.bytes > 0)
  assert.equal(typeof result.metrics.phases.copyMs, "number")
  assert.ok(result.metrics.commands.some((c) => c.name === "cargo check"))
  assert.equal(treeHash(WORKSPACE), before)
  assert.equal(existsSync(join(WORKSPACE, "engine/target")), false)
  assert.equal(existsSync(join(WORKSPACE, "engine/Cargo.lock")), false)
})

test("a file omitted from the copy is copy-incomplete, not compile", () => {
  const temp = mkdtempSync(join(tmpdir(), "rust-luminary-copy-test-"))
  try {
    mkdirSync(join(temp, "engine/src"), { recursive: true })
    mkdirSync(join(temp, "target"), { recursive: true })
    writeFileSync(
      join(temp, "engine/Cargo.toml"),
      '[package]\nname = "copy-boundary"\nversion = "0.1.0"\nedition = "2021"\n\n[dependencies]\n',
    )
    writeFileSync(join(temp, "target/embedded.txt"), "kept in source, excluded from copy\n")
    writeFileSync(
      join(temp, "engine/src/lib.rs"),
      'pub const TEXT: &str = include_str!(concat!(env!("CARGO_MANIFEST_DIR"), "/../target/embedded.txt"));\n',
    )
    const result = runScan(["--root", temp, join(temp, "engine")])
    const cargoMissing = result.findings.some((f) => f.kind === "toolchain-missing" && f.message === "cargo")
    if (!cargoMissing) {
      assert.ok(
        result.findings.some((f) => f.kind === "copy-incomplete" && /target\/embedded\.txt/.test(f.file ?? f.message ?? "")),
        JSON.stringify(result.findings),
      )
      assert.equal(
        result.findings.some((f) => f.kind === "compile" && /couldn't read/i.test(f.message ?? "")),
        false,
      )
    }
    assert.equal(existsSync(join(temp, "engine/target")), false)
    assert.equal(existsSync(join(temp, "engine/Cargo.lock")), false)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})

test("a path outside the bounded root is copy-incomplete, not compile", () => {
  const temp = mkdtempSync(join(tmpdir(), "rust-luminary-outside-include-"))
  try {
    mkdirSync(join(temp, "root/engine/src"), { recursive: true })
    writeFileSync(join(temp, "secret.txt"), "outside the bounded root\n")
    writeFileSync(
      join(temp, "root/engine/Cargo.toml"),
      '[package]\nname = "outside-include"\nversion = "0.1.0"\nedition = "2021"\n\n[dependencies]\n',
    )
    writeFileSync(
      join(temp, "root/engine/src/lib.rs"),
      'pub const SECRET: &str = include_str!(concat!(env!("CARGO_MANIFEST_DIR"), "/../../secret.txt"));\n',
    )
    const result = runScan(["--root", join(temp, "root"), join(temp, "root/engine")])
    if (!result.findings.some((f) => f.kind === "toolchain-missing" && f.message === "cargo")) {
      assert.ok(
        result.findings.some((f) => f.kind === "copy-incomplete" && /secret\.txt/.test(f.file ?? f.message ?? "")),
        JSON.stringify(result.findings),
      )
      assert.equal(
        result.findings.some((f) => (f.kind === "compile" || f.kind === "lint") && /couldn't read/i.test(f.message ?? "")),
        false,
      )
    }
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})

test("rejects a target outside an explicit root and preserves control/symlink behaviour", () => {
  const bad = spawnSync(process.execPath, [SCAN, "--json", "--root", join(WORKSPACE, "engine"), WORKSPACE], {
    encoding: "utf8",
  })
  assert.equal(bad.status, 2)

  const control = join(REPO, "evals/rust-luminary/fixtures/control")
  const result = runScan(["--root", control, control])
  assert.equal(typeof result.metrics.phases.totalMs, "number")
  assert.ok(Array.isArray(result.metrics.commands))
  assert.ok(result.findings.some((f) => f.kind === "harness-missing"))
  assert.equal(result.findings.some((f) => f.kind === "copy-incomplete" || f.kind === "compile"), false)

  const temp = mkdtempSync(join(tmpdir(), "rust-luminary-symlink-target-"))
  try {
    const crate = join(temp, "crate")
    mkdirSync(join(crate, ".git"), { recursive: true })
    mkdirSync(join(crate, "src"), { recursive: true })
    writeFileSync(
      join(crate, "Cargo.toml"),
      '[package]\nname = "symlinked-target"\nversion = "0.1.0"\nedition = "2021"\n\n[dependencies]\n',
    )
    writeFileSync(join(crate, "src/lib.rs"), "pub fn ok() -> bool { true }\n")
    const link = join(temp, "link")
    symlinkSync(crate, link)
    const symlinked = runScan([link])
    assert.equal(symlinked.target, realpathSync(crate))
    assert.equal(symlinked.findings.some((f) => f.kind === "copy-incomplete"), false)
    // Outside any git repository, the target itself is the bounded root.
    const outside = join(temp, "no-git")
    mkdirSync(join(outside, "src"), { recursive: true })
    writeFileSync(
      join(outside, "Cargo.toml"),
      '[package]\nname = "outside-repo"\nversion = "0.1.0"\nedition = "2021"\n\n[dependencies]\n',
    )
    writeFileSync(join(outside, "src/lib.rs"), "pub fn ok() -> bool { true }\n")
    const scanned = runScan([outside])
    assert.equal(scanned.target, realpathSync(outside))
    assert.equal(scanned.copyRoot, realpathSync(outside))
    assert.ok(statSync(control).isDirectory())
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})
