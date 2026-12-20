import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

// Model-free positive/negative controls for the SPEC-0212 lint:code gate.
// All fixtures live under the OS temp directory, are isolated from the real
// repository and are removed on every path. The runner itself is read-only.

const here = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(here, "..", "..")
const RUNNER = join(REPO, "scripts", "check-code-lint.mjs")
const BASELINE_REL = "scripts/lib/fixtures/oxlint-baseline.json"
const CONFIG = readFileSync(join(REPO, ".oxlintrc.json"), "utf8")
const TSCONFIG = readFileSync(join(REPO, "tsconfig.json"), "utf8")

const sha256 = (text) => createHash("sha256").update(Buffer.from(text, "utf8")).digest("hex")

function runRunner(args, options = {}) {
  return spawnSync(process.execPath, [RUNNER, ...args], {
    cwd: options.cwd ?? REPO,
    encoding: "utf8",
    env: { ...process.env, NO_COLOR: "1", ...(options.env ?? {}) },
  })
}

function writeFile(root, rel, text) {
  const full = join(root, rel)
  mkdirSync(dirname(full), { recursive: true })
  writeFileSync(full, text)
}

function snapshot(root) {
  const out = []
  const walk = (dir, rel) => {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = join(dir, entry.name)
      const name = rel ? `${rel}/${entry.name}` : entry.name
      if (entry.isSymbolicLink()) out.push([name, "link"])
      else if (entry.isDirectory()) {
        out.push([name, "dir"])
        walk(full, name)
      } else out.push([name, "file", sha256(readFileSync(full))])
    }
  }
  walk(root, "")
  return out
}

function makeFixture({
  files = {},
  baseline = { version: 1, entries: [] },
  withTool = true,
  config = CONFIG,
  packageJson = {
    name: "code-lint-fixture",
    private: true,
    type: "module",
    devDependencies: { oxlint: "1.98.0", "oxlint-tsgolint": "7.1.2000" },
  },
  tsconfig = TSCONFIG,
} = {}) {
  const root = mkdtempSync(join(tmpdir(), "code-lint-fixture-"))
  writeFile(root, "package.json", `${JSON.stringify(packageJson, null, 2)}\n`)
  if (config !== null) writeFile(root, ".oxlintrc.json", config)
  if (tsconfig !== null) writeFile(root, "tsconfig.json", tsconfig)
  writeFile(root, BASELINE_REL, typeof baseline === "string" ? baseline : `${JSON.stringify(baseline, null, 2)}\n`)
  for (const [rel, text] of Object.entries(files)) writeFile(root, rel, text)
  if (withTool) symlinkSync(join(REPO, "node_modules"), join(root, "node_modules"), "dir")
  return root
}

function withFixture(options, fn) {
  const root = makeFixture(options)
  try {
    return fn(root)
  } finally {
    rmSync(root, { recursive: true, force: true })
    assert.equal(existsSync(root), false, `fixture root not cleaned: ${root}`)
  }
}

function baselineEntry(file, rule, slice, line = 1) {
  return {
    file,
    rule,
    source_sha256: sha256(slice),
    line,
    column: 1,
    category: "test-fixture-narrowing",
    rationale: "Synthetic negative/positive control entry for the explicit baseline comparison.",
    remediation_trigger: "Remove when the synthetic fixture is updated.",
  }
}

test("real current tree passes the explicit baseline and does not write repository files", () => {
  const baseline = JSON.parse(readFileSync(join(REPO, BASELINE_REL), "utf8"))
  const before = snapshot(join(REPO, "src"))
  const result = runRunner([])
  assert.equal(result.status, 0, result.stdout + result.stderr)
  assert.equal(result.stderr, "")
  assert.match(
    result.stdout,
    new RegExp(`^ok code lint — ${baseline.entries.length} findings across \\d+ files match ${baseline.entries.length} explicit baseline entries; 0 new, 0 stale\\n$`),
  )
  assert.deepEqual(snapshot(join(REPO, "src")), before)
  assert.equal(readFileSync(join(REPO, ".oxlintrc.json"), "utf8"), CONFIG)
  assert.deepEqual(JSON.parse(readFileSync(join(REPO, BASELINE_REL), "utf8")), baseline)
})

test("synthetic controls prove the lint rules fire and a clean fixture passes the baseline", () => {
  withFixture(
    { files: { "src/clean.ts": 'export const label: string = "clean"\n' } },
    (root) => {
      const before = snapshot(root)
      const result = runRunner(["--root", root])
      assert.equal(result.status, 0, result.stdout + result.stderr)
      assert.match(result.stdout, /0 findings across 1 files match 0 explicit baseline entries; 0 new, 0 stale/)
      assert.deepEqual(snapshot(root), before)
    },
  )

  withFixture(
    {
      files: {
        "src/violations.ts": [
          "export const anyValue: any = 1",
          "export const maybe: { value?: string } = {}",
          "export const nonNull = maybe.value!",
          "const raw: unknown = \"ok\"",
          "export const asserted = raw as string",
          "// @ts-ignore",
          "export const ignored: number = \"not a number\"",
          "// @ts-expect-error",
          "export const expected: number = \"still not a number\"",
          "",
        ].join("\n"),
      },
    },
    (root) => {
      const before = snapshot(root)
      const result = runRunner(["--root", root])
      assert.equal(result.status, 1, result.stdout + result.stderr)
      for (const rule of [
        "typescript/no-explicit-any",
        "typescript/no-non-null-assertion",
        "typescript/no-unsafe-type-assertion",
        "typescript/ban-ts-comment",
      ]) {
        assert.ok(result.stdout.includes(rule), `missing ${rule}: ${result.stdout}`)
      }
      assert.match(result.stdout, /code lint failed — [1-9]\d* new\/unmatched finding\(s\), 0 stale baseline entry\(ies\)/)
      assert.deepEqual(snapshot(root), before)
    },
  )
})

test("a synthetic new/unbaselined finding fails while existing matches stay green", () => {
  const source = 'const raw: unknown = "ok"\nexport const narrowed = raw as string\n'
  withFixture(
    {
      files: { "src/known.ts": source },
      baseline: {
        version: 1,
        entries: [baselineEntry("src/known.ts", "typescript/no-unsafe-type-assertion", "raw as string", 2)],
      },
    },
    (root) => {
      const clean = runRunner(["--root", root])
      assert.equal(clean.status, 0, clean.stdout + clean.stderr)
      assert.match(clean.stdout, /1 findings across 1 files match 1 explicit baseline entries; 0 new, 0 stale/)
      writeFile(root, "src/extra.ts", 'const raw: unknown = 1\nexport const added = raw as number\n')
      const before = snapshot(root)
      const failed = runRunner(["--root", root])
      assert.equal(failed.status, 1, failed.stdout + failed.stderr)
      assert.match(failed.stdout, /new finding: src\/extra\.ts:\d+:\d+ typescript\/no-unsafe-type-assertion /)
      assert.match(failed.stdout, /code lint failed — 1 new\/unmatched finding\(s\), 0 stale baseline entry\(ies\)/)
      assert.ok(snapshot(root).some(([name, kind]) => name === "src/extra.ts" && kind === "file"))
      assert.deepEqual(snapshot(root), before)
    },
  )
})

test("a changed source fingerprint or stale baseline entry fails closed", () => {
  const original = 'const raw: unknown = "ok"\nexport const narrowed = raw as string\n'
  const entry = baselineEntry("src/change.ts", "typescript/no-unsafe-type-assertion", "raw as string", 2)
  withFixture(
    {
      files: { "src/change.ts": original },
      baseline: { version: 1, entries: [entry] },
    },
    (root) => {
      const ok = runRunner(["--root", root])
      assert.equal(ok.status, 0, ok.stdout + ok.stderr)
      writeFile(root, "src/change.ts", 'const raw: unknown = "ok"\nexport const narrowed = raw as number\n')
      const drifted = runRunner(["--root", root])
      assert.equal(drifted.status, 1, drifted.stdout + drifted.stderr)
      assert.match(drifted.stdout, /new finding: src\/change\.ts:/)
      assert.match(drifted.stdout, /stale baseline entry: src\/change\.ts typescript\/no-unsafe-type-assertion /)
      assert.match(drifted.stdout, /1 new\/unmatched finding\(s\), 1 stale baseline entry\(ies\)/)
    },
  )

  withFixture(
    {
      files: { "src/fixed.ts": 'export const clean: string = "ok"\n' },
      baseline: { version: 1, entries: [entry] },
    },
    (root) => {
      const stale = runRunner(["--root", root])
      assert.equal(stale.status, 1, stale.stdout + stale.stderr)
      assert.match(stale.stdout, /stale baseline entry: src\/change\.ts typescript\/no-unsafe-type-assertion /)
      assert.match(stale.stdout, /0 new\/unmatched finding\(s\), 1 stale baseline entry\(ies\)/)
    },
  )
})

test("malformed baselines, config errors and tool absence fail closed with no npx fallback", () => {
  const source = { "src/clean.ts": 'export const clean: string = "ok"\n' }
  const validEntry = baselineEntry("src/clean.ts", "typescript/no-unsafe-type-assertion", "raw as string", 1)
  const malformed = [
    "{ not json",
    JSON.stringify({ version: 2, entries: [] }),
    JSON.stringify({ version: 1 }),
    JSON.stringify({ version: 1, entries: [], unexpected: true }),
    JSON.stringify({ version: 1, entries: [{ ...validEntry, rationale: "" }] }),
    JSON.stringify({ version: 1, entries: [{ ...validEntry, file: "src/*.ts" }] }),
    JSON.stringify({ version: 1, entries: [{ ...validEntry, rule: "eslint/no-explicit-any" }] }),
    JSON.stringify({ version: 1, entries: [{ ...validEntry, source_sha256: "not-a-sha256" }] }),
  ]
  for (const baseline of malformed) {
    withFixture({ files: source, baseline }, (root) => {
      const before = snapshot(root)
      const result = runRunner(["--root", root])
      assert.equal(result.status, 2, `${baseline.slice(0, 80)}: ${result.stdout}${result.stderr}`)
      assert.match(result.stderr, /^code lint error: /)
      assert.deepEqual(snapshot(root), before)
    })
  }

  for (const badConfig of [null, JSON.stringify({ ...JSON.parse(CONFIG), plugins: ["typescript", "unicorn"] })]) {
    withFixture({ files: source, config: badConfig }, (root) => {
      const result = runRunner(["--root", root])
      assert.equal(result.status, 2, result.stdout + result.stderr)
      assert.match(result.stderr, /^code lint error: /)
    })
  }

  const sentinelDir = mkdtempSync(join(tmpdir(), "code-lint-npx-sentinel-"))
  const sentinel = join(sentinelDir, "npx-invoked")
  try {
    const fakeBin = join(sentinelDir, "bin")
    mkdirSync(fakeBin)
    const fakeNpx = join(fakeBin, "npx")
    writeFileSync(fakeNpx, `#!/bin/sh\necho invoked > ${JSON.stringify(sentinel)}\nexit 0\n`)
    chmodSync(fakeNpx, 0o755)
    withFixture({ files: source, withTool: false }, (root) => {
      const result = runRunner(["--root", root], {
        env: { PATH: `${fakeBin}:/usr/bin:/bin` },
      })
      assert.equal(result.status, 2, result.stdout + result.stderr)
      assert.match(result.stderr, /missing local tool oxlint@1\.98\.0/)
      assert.match(result.stderr, /never falls back to npx\/network/)
      assert.equal(existsSync(sentinel), false, "runner must never invoke npx")
    })
  } finally {
    rmSync(sentinelDir, { recursive: true, force: true })
    assert.equal(existsSync(sentinelDir), false)
  }

  withFixture(
    {
      files: source,
      packageJson: {
        name: "code-lint-fixture",
        private: true,
        type: "module",
        devDependencies: { oxlint: "^1.98.0", "oxlint-tsgolint": "7.1.2000" },
      },
    },
    (root) => {
      const result = runRunner(["--root", root])
      assert.equal(result.status, 2, result.stdout + result.stderr)
      assert.match(result.stderr, /devDependencies\.oxlint must be exactly 1\.98\.0/)
    },
  )
})

test("runner CLI usage errors exit 2 and never write", () => {
  const result = runRunner(["--unknown"])
  assert.equal(result.status, 2)
  assert.match(result.stderr, /^code lint error: unknown option/)
  const missingValue = runRunner(["--root"])
  assert.equal(missingValue.status, 2)
  assert.match(missingValue.stderr, /--root requires a value/)
  const help = runRunner(["--help"])
  assert.equal(help.status, 0)
  assert.match(help.stdout, /^Usage: node scripts\/check-code-lint\.mjs/)
})
