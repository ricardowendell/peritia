import { test } from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs"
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

test("rejects a target outside an explicit root and leaves the control readable", () => {
  const temp = mkdtempSync(join(tmpdir(), "rust-luminary-outside-test-"))
  try {
    const bad = spawnSync(process.execPath, [SCAN, "--json", "--root", join(WORKSPACE, "engine"), WORKSPACE], {
      encoding: "utf8",
    })
    assert.equal(bad.status, 2)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
  const control = join(REPO, "evals/rust-luminary/fixtures/control")
  const result = runScan(["--root", control, control])
  assert.equal(typeof result.metrics.phases.totalMs, "number")
  assert.ok(Array.isArray(result.metrics.commands))
  const st = statSync(control)
  assert.ok(st.isDirectory())
})
