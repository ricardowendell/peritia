# Evidence domain context map and ownership inventory — model-free evidence

Model-free verification for `SPEC-0197` (`V2.29.0`, issue #121 slice A,
TASK-223). This slice creates
[`docs/analysis/evidence/domain-context-map.md`](../analysis/evidence/domain-context-map.md)
and this evidence page and updates the active spec's Results/status. No
production code, script, test, config, dependency, lockfile, schema, contract,
CLI, activation, evidence format, policy, authority, diagram/registry,
historical spec/run/eval or `docs/README.md` was changed. No model, network
provider, paid draw, run directory, push or tag was created.

## Subject, host and scope

- **Subject commit:** `14c1cf42435033f236276920e453a7ad08d12f46` (`2026-12-19T19:18:57-03:00`,
  `chore(v2): activate V2.29.0 typed domain rehabilitation horizon`).
- **Branch:** `pdlc/SPEC-0197-evidence-domain-context-map-and-ownership-inventory`;
  base `14c1cf4`. Declared diff: exactly the 3 files named in the spec.
- **Observation date:** 2026-12-19 (`2026-12-19T22:39:29Z` /
  `2026-12-19T19:39:29-0300`).
- **Host:** `Ricardos-MacBook-Pro.local`; macOS `27.2.1` (BuildVersion
  `26B131`), Darwin arm64; Apple M4 Max, 14 logical CPUs, `38654705664` bytes
  memory.
- **Runtime/package:** Node `v24.22.3`; npm `11.19.1`; Git `2.56.1`; package
  `agent-skills@1.0.0`, `"type": "module"`, `engines.node >=24`.
- **Dependency note:** the clean worktree had no `node_modules`; before running
  the full tests/gates and the pre-commit hook,
  `npm ci --offline --ignore-scripts --no-audit --no-fund --silent` installed
  the pinned packages from the local cache into the gitignored `node_modules`.
  No lockfile, package or tracked file changed and no network call was made.
- **Scope/effect limits:** docs-only. No real repository/global state was
  mutated beyond this worktree's declared docs and its gitignored local
  dependency install; no paid/model/network/behavioural evaluation was run; no
  diagram, registry, policy, schema, CLI, authority or history file was edited.

## Exact reproducible counts and observations

Run from the worktree root at `14c1cf4` (read-only repository snapshot):

```sh
git rev-parse HEAD
git branch --show-current
git log -1 --format='%H %cI %s'
hostname
sw_vers
uname -m
node -v
npm -v
git --version
sysctl -n machdep.cpu.brand_string
sysctl -n hw.logicalcpu
sysctl -n hw.memsize
```

Observed:

```text
14c1cf42435033f236276920e453a7ad08d12f46
pdlc/SPEC-0197-evidence-domain-context-map-and-ownership-inventory
14c1cf42435033f236276920e453a7ad08d12f46 2026-12-19T19:18:57-03:00 chore(v2): activate V2.29.0 typed domain rehabilitation horizon
Ricardos-MacBook-Pro.local
ProductName: macOS ProductVersion: 27.2.1 BuildVersion: 26B131
arm64
v24.22.3
11.19.1
git version 2.56.1
Apple M4 Max
14
38654705664
```

**Repository counts at base `14c1cf4`** (tracked paths in the commit tree;
computed with `node` over `git ls-tree -r --name-only 14c1cf4`):

```sh
node -e '
const { execFileSync } = require("node:child_process")
const files = execFileSync("git", ["ls-tree","-r","--name-only","14c1cf4"], { encoding: "utf8" })
  .split("\n").filter(Boolean)
const groups = [
  ["all-tracked", /./],
  ["contracts/evidence", /^contracts\/evidence\//],
  ["contracts/review", /^contracts\/review\//],
  ["scripts/lib/fixtures", /^scripts\/lib\/fixtures\//],
  ["scripts/lib/*.test.mjs", /^scripts\/lib\/[^/]+\.test\.mjs$/],
  ["scripts/lib/evals/*.test.mjs", /^scripts\/lib\/evals\/[^/]+\.test\.mjs$/],
  ["skills/bootstrap-project-harness/scripts/*.test.mjs", /^skills\/bootstrap-project-harness\/scripts\/[^/]+\.test\.mjs$/],
  ["src/**/*.ts", /^src\/.*\.ts$/],
  ["skills/*/SKILL.md", /^skills\/[^/]+\/SKILL\.md$/],
  ["docs/analysis/evidence", /^docs\/analysis\/evidence\//],
  ["docs/evals", /^docs\/evals\//],
  ["docs/evals/*.md", /^docs\/evals\/.*\.md$/],
  ["docs/specs/active", /^docs\/specs\/active\//],
  ["docs/prompts/*.prompt.md", /^docs\/prompts\/.*\.prompt\.md$/],
  ["docs/decisions", /^docs\/decisions\//],
  ["docs/diagrams", /^docs\/diagrams\//],
]
for (const [name, re] of groups) console.log(`${name}\t${files.filter((f) => re.test(f)).length}`)
'
```

Observed at `14c1cf4` (before this slice adds two docs):

```text
all-tracked	2486
contracts/evidence	11
contracts/review	36
scripts/lib/fixtures	9
scripts/lib/*.test.mjs	48
scripts/lib/evals/*.test.mjs	26
skills/bootstrap-project-harness/scripts/*.test.mjs	9
src/**/*.ts	15
skills/*/SKILL.md	18
docs/analysis/evidence	5
docs/evals	185
docs/evals/*.md	157
docs/specs/active	92
docs/prompts/*.prompt.md	68
docs/decisions	12
docs/diagrams	3
```

**Fixture/case counts** (JSON read from the checkout; exact values):

```sh
node -e '
const fs = require("node:fs")
const read = (p) => JSON.parse(fs.readFileSync(p, "utf8"))
console.log("evidence fixtures", fs.readdirSync("contracts/evidence/fixtures").filter((f) => f.endsWith(".json")).length)
console.log("review fixtures", fs.readdirSync("contracts/review/fixtures").filter((f) => f.endsWith(".json")).length)
console.log("review E3 files", fs.readdirSync("contracts/review/e3", { recursive: true })
  .filter((f) => fs.statSync(`contracts/review/e3/${f}`).isFile()).length)
const parity = read("contracts/evidence/fixtures/schema-parity.json")
console.log("schema parity cases/golden/regrade", parity.cases.length, parity.golden_vectors.length, parity.regrade_cases.length)
console.log("E3 cases", read("contracts/review/e3/cases.json").cases.length)
console.log("implementation-contract cases", read("scripts/lib/fixtures/implementation-contracts.json").cases.length)
console.log("implementation-receipt cases", read("scripts/lib/fixtures/implementation-receipts.json").cases.length)
console.log("spec-contract cases", read("scripts/lib/fixtures/spec-contracts.json").cases.length)
console.log("experiment-contract cases", read("scripts/lib/fixtures/experiment-contract.json").cases.length)
console.log("decision-frontier cases", Object.values(read("scripts/lib/fixtures/decision-frontiers.json")).filter(Array.isArray).map((a) => a.length).join("/"))
console.log("decision-integrity cases", Object.values(read("scripts/lib/fixtures/decision-integrity.json")).filter(Array.isArray).map((a) => a.length).join("/"))
console.log("domain-projection cases", Object.values(read("scripts/lib/fixtures/domain-projections.json")).filter(Array.isArray).map((a) => a.length).join("/"))
'
```

Observed:

```text
evidence fixtures 9
review fixtures 13
review E3 files 22
schema parity cases/golden/regrade 16 17 2
E3 cases 13
implementation-contract cases 17
implementation-receipt cases 56
spec-contract cases 11
experiment-contract cases 13
decision-frontier cases 25/4/6
decision-integrity cases 20/9/7
domain-projection cases 11/17/5
```

**Tracked pdlc run-record counts** (separate from the eval-lab local store; see
`runs/README.md:1-9`):

```sh
node -e '
const fs = require("node:fs")
const runs = fs.readdirSync("runs").filter((f) => f.endsWith(".json")).sort()
const metrics = fs.readdirSync("runs/metrics").filter((f) => f.endsWith(".json")).sort()
const count = (items, pick) => {
  const out = {}
  for (const item of items) {
    const key = String(pick(item))
    out[key] = (out[key] ?? 0) + 1
  }
  return out
}
const parsed = runs.map((f) => ({ file: f, data: JSON.parse(fs.readFileSync(`runs/${f}`, "utf8")) }))
const meta = metrics.map((f) => ({ file: f, data: JSON.parse(fs.readFileSync(`runs/metrics/${f}`, "utf8")) }))
console.log("top-level runs json", runs.length)
console.log("top-level schema_version", JSON.stringify(count(parsed, (x) => x.data.schema_version)))
console.log("top-level executor", JSON.stringify(count(parsed, (x) => x.data.executor?.name ?? "(none)")))
console.log("top-level without schema_version/executor", parsed.filter((x) => x.data.schema_version === undefined || x.data.executor === undefined).map((x) => x.file).join(", "))
console.log("metrics json", metrics.length)
console.log("metrics schema_version", JSON.stringify(count(meta, (x) => x.data.schema_version)))
'
```

Observed:

```text
top-level runs json 71
top-level schema_version {"1":70,"undefined":1}
top-level executor {"pdlc":70,"(none)":1}
top-level without schema_version/executor 2026-11-28T12-42-56-858Z-cycle.json
metrics json 170
metrics schema_version {"1":170}
```

**Key module line counts** (observed with `wc -l` in the checkout):

```sh
wc -l scripts/lib/evidence-contract.mjs scripts/lib/evidence-adapter.mjs \
  scripts/lib/evidence-store-io.mjs scripts/lib/evidence-context.mjs \
  scripts/lib/review-gate.mjs scripts/lib/review-collector.mjs \
  scripts/lib/implementation-contract.mjs scripts/lib/implementation-receipt.mjs \
  scripts/lib/spec-contract.mjs scripts/lib/decision-contract.mjs \
  scripts/lib/decision-frontier.mjs scripts/lib/decision-integrity.mjs \
  scripts/lib/domain-projection.mjs scripts/lib/correction-proposal.mjs \
  scripts/lib/decision-replay.mjs scripts/lib/docs-assurance.mjs \
  scripts/lib/capability-transparency.mjs scripts/lib/check-catalog.mjs \
  src/capabilities/evidence/context.ts src/capabilities/evidence/store.ts \
  src/capabilities/evidence/tdd-signature.ts \
  src/capabilities/exploration/experiment-contract.ts \
  src/capabilities/profiles/activation.ts scripts/lib/activation-io.mjs
```

Observed:

| File | Lines |
| --- | ---: |
| `scripts/lib/evidence-contract.mjs` | 547 |
| `scripts/lib/evidence-adapter.mjs` | 97 |
| `scripts/lib/evidence-store-io.mjs` | 3056 |
| `scripts/lib/evidence-context.mjs` | 870 |
| `scripts/lib/review-gate.mjs` | 1497 |
| `scripts/lib/review-collector.mjs` | 1264 |
| `scripts/lib/implementation-contract.mjs` | 369 |
| `scripts/lib/implementation-receipt.mjs` | 1156 |
| `scripts/lib/spec-contract.mjs` | 553 |
| `scripts/lib/decision-contract.mjs` | 607 |
| `scripts/lib/decision-frontier.mjs` | 330 |
| `scripts/lib/decision-integrity.mjs` | 379 |
| `scripts/lib/domain-projection.mjs` | 249 |
| `scripts/lib/correction-proposal.mjs` | 532 |
| `scripts/lib/decision-replay.mjs` | 223 |
| `scripts/lib/docs-assurance.mjs` | 1160 |
| `scripts/lib/capability-transparency.mjs` | 792 |
| `scripts/lib/check-catalog.mjs` | 1326 |
| `src/capabilities/evidence/context.ts` | 3528 |
| `src/capabilities/evidence/store.ts` | 2269 |
| `src/capabilities/evidence/tdd-signature.ts` | 231 |
| `src/capabilities/exploration/experiment-contract.ts` | 987 |
| `src/capabilities/profiles/activation.ts` | 3561 |
| `scripts/lib/activation-io.mjs` | 3874 |

**Contract/schema ownership check:** `git ls-files '*.schema.json'` returns
only `contracts/evidence/evidence.schema.json`; the current checkout has 15
`src/**/*.ts` files (listed by the count command above), including the 3
evidence capability modules, 1 exploration module, 6 profiles modules, 4 CLI
pilot modules and 1 kernel module. The older `schema-typing-inventory.md`
records a historical base snapshot at `bdcd4d9`; its Part A counts are not
current.

## Declared gates and observed results

Run from the worktree root after writing the declared docs (all model-free):

```sh
node scripts/check-docs-assurance.mjs
# ok docs assurance — 6 documents, 2 SVG diagrams, 4 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings

node scripts/check-capability-transparency.mjs
# ok capability transparency — 6 documents checked

node scripts/check-catalog.mjs
# ok check catalog — 15 checks, 4 profiles, 7 intentional differences; 0 errors, 0 warnings

node scripts/check-evidence.mjs
# 6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store /Users/wendell/.local/share/opencode/evals/runs

node --test scripts/lib/*.test.mjs
# tests 648, suites 0, pass 648, fail 0, cancelled 0, skipped 0, todo 0
# duration_ms 70615.946084 (observed post-review rerun)

npx tsc --noEmit
# TypeScript: No errors found (exit 0)

npm run --silent boundaries
# ✔ no dependency violations found (139 modules, 412 dependencies cruised)

node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

node scripts/eval.mjs check --root skills
# Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged.
# No findings. (pre-existing unverified-target warnings on stderr)

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0197-evidence-domain-context-map-and-ownership-inventory.md --base HEAD~1
# ok /Users/wendell/code/personal/public/peritia/.lane/trees/SPEC-0197-evidence-domain-context-map-and-ownership-inventory/docs/specs/active/SPEC-0197-evidence-domain-context-map-and-ownership-inventory.md — contract holds
```

**Targeted evidence/assurance test counts** (run separately with
`node --test <file>`; all observed 0 failures):

| Test file | Tests |
| --- | ---: |
| `scripts/lib/evidence-contract.test.mjs` | 13 |
| `scripts/lib/evidence-adapter.test.mjs` | 3 |
| `scripts/lib/evidence-store.test.mjs` | 24 |
| `scripts/lib/evidence-store-io.test.mjs` | 19 |
| `scripts/lib/evidence-context.test.mjs` | 20 |
| `scripts/lib/review-gate.test.mjs` | 15 |
| `scripts/lib/review-collector.test.mjs` | 22 |
| `scripts/lib/review-integration.test.mjs` | 9 |
| `scripts/lib/review-enforcement-e3.test.mjs` | 8 |
| `scripts/lib/implementation-contract.test.mjs` | 7 |
| `scripts/lib/implementation-receipt.test.mjs` | 9 |
| `scripts/lib/spec-contract.test.mjs` | 14 |
| `scripts/lib/decision-contract.test.mjs` | 19 |
| `scripts/lib/decision-frontier.test.mjs` | 5 |
| `scripts/lib/decision-integrity.test.mjs` | 8 |
| `scripts/lib/decision-replay.test.mjs` | 19 |
| `scripts/lib/correction-proposal.test.mjs` | 19 |
| `scripts/lib/domain-projection.test.mjs` | 5 |
| `scripts/lib/docs-assurance.test.mjs` | 14 |
| `scripts/lib/capability-transparency.test.mjs` | 11 |
| `scripts/lib/check-catalog.test.mjs` | 11 |
| `scripts/lib/experiment-contract.test.mjs` | 11 |
| `scripts/lib/tdd-signature.test.mjs` | 11 |

## Link, whitespace and scope verification

```sh
node -e '
const fs = require("node:fs"), path = require("node:path")
const files = ["docs/analysis/evidence/domain-context-map.md", "docs/evals/evidence-domain-map.md"]
let count = 0, missing = []
for (const file of files) {
  for (const match of fs.readFileSync(file, "utf8").matchAll(/\]\(([^)\s]+)\)/g)) {
    const target = match[1]
    if (/^(https?:|mailto:|#)/.test(target)) continue
    count++
    const clean = target.split("#")[0]
    if (!fs.existsSync(path.resolve(path.dirname(file), clean))) missing.push(`${file}: ${target}`)
  }
}
console.log(`relative-links=${count} missing=${missing.length}`)
for (const line of missing) console.log(line)
process.exit(missing.length ? 1 : 0)
'
# relative-links=82 missing=0 (exit 0)
```

The link check was run after both pages were written and observed
`relative-links=82 missing=0` (exit 0); the command fails on any missing
target. D4 source-table endpoint validation:

```sh
node -e '
const fs = require("node:fs")
const lines = fs.readFileSync("docs/analysis/evidence/domain-context-map.md", "utf8").split("\n")
const h1 = lines.findIndex((l) => l.startsWith("### 9.1 Nodes"))
const h2 = lines.findIndex((l) => l.startsWith("### 9.2 Directed relationships"))
const h3 = lines.findIndex((l) => l.startsWith("### 9.3 Boundary annotations"))
const nodes = new Set()
for (let i = h1 + 1; i < h2; i++) { const m = lines[i].match(/^\| `([^`]+)`/); if (m) nodes.add(m[1]) }
const bad = []
const used = new Set()
for (let i = h2 + 1; i < h3; i++) {
  if (!lines[i].startsWith("|")) continue
  const cells = lines[i].split("|").slice(1, -1).map((s) => s.trim())
  if (cells.length < 4 || cells[0] === "From" || cells[0].startsWith("---")) continue
  for (const col of [0, 1]) for (const m of cells[col].matchAll(/`([A-Z][A-Z0-9-]*)`/g)) {
    if (m[1].includes("SPEC")) continue
    used.add(m[1])
    if (!nodes.has(m[1])) bad.push(`${i + 1}: ${m[1]}`)
  }
}
console.log(`d4-nodes=${nodes.size} edge-endpoints=${used.size} unresolved=${bad.length}`)
process.exit(bad.length ? 1 : 0)
'
# d4-nodes=18 edge-endpoints=16 unresolved=0 (exit 0)
```

Whitespace checks (`git diff --check` and a trailing-whitespace scan of both
files) produced no findings. No code/test/config/dependency/schema/CLI/
activation/evidence/diagram/registry/policy/history/docs README file was
modified.

## Post-review remediation

Reviewer findings on `6a82950` were fixed within the same 3-file scope:

1. `scripts/lib/evidence-adapter.mjs` is now classified accurately as a
   clock-reading adapter boundary: `receiptForRunCheck` spans lines 39–97 and
   defaults `createdAt = new Date().toISOString()` at line 44;
   `scripts/check-eval-run.mjs:140-145` omits `createdAt`. The authority/effect
   table, D4 nodes/edges, compact map and citations were corrected.
2. Activation backup/receipt/journal/lock are stated as `kind` +
   `version: "1.0.0"` (not `schema_version`), citing
   `activation.ts:119-127,175-192,217-230,2599-2609` and constants lines
   36–43,2596–2597; version/schema_version claims were audited.
3. D4 nodes now define `ACC-QUERY` (read-only query/context with source lines)
   and `PDLC-RUNS`; every edge endpoint resolves to a node
   (`d4-nodes=18 edge-endpoints=16 unresolved=0`).
4. Tracked `runs/*` (71 top-level JSON: 70 `schema_version: 1`/executor pdlc,
   1 legacy cycle file; 170 `runs/metrics/*.json` `schema_version: 1`; plus
   `runs/README.md`) is separated everywhere from the eval-lab local store
   (`~/.local/share/opencode/evals/runs`, no `schema_version`); no repository
   eval/evidence script consumes tracked pdlc records.
5. `scripts/lib/evidence-contract.mjs` is stated as zero-import/effect-free
   (no `node:crypto` or effect APIs; comment lines 4–6).
6. Stale citations were corrected: adapter ranges (`39–97`),
   `evaluateTestRun` definition (`bootstrap-operational.mjs:239`; import at
   `implementation-receipt.mjs:14`), implementation-receipt timestamp check
   (`implementation-receipt.mjs:311`), context `query_only` lines
   (`context.ts:224-232,2125-2134`), and `store-empty`/`store_missing` terms;
   all 257 explicit line references were checked against the checkout and all
   D4 endpoints resolve.
7. Docs-assurance wording now matches `docs-assurance.mjs:19-32`:
   `SCOPED_DOCS` covers six canonical docs; `HISTORICAL_EXEMPT` lists
   `docs/specs/**`, `runs/**` and `docs/evals/**`; `docs/analysis/**` is
   outside scope (not in the exemption list).

The declared gates, link check, D4 endpoint check, spec-check, diff check and
3-file scope were re-run green after these edits; the final local commit was
amended with the normal hook and no push/tag.

## Inspected sources and evidence links

- Map and evidence:
  [`docs/analysis/evidence/domain-context-map.md`](../analysis/evidence/domain-context-map.md),
  [`docs/evals/evidence-context.md`](./evidence-context.md),
  [`docs/evals/evidence-store.md`](./evidence-store.md),
  [`docs/evals/evidence-lifecycle.md`](./evidence-lifecycle.md),
  [`docs/evals/evidence-enforcement.md`](./evidence-enforcement.md),
  [`docs/evals/evidence-lineage.md`](./evidence-lineage.md).
- Contracts/ADRs:
  [`contracts/evidence/README.md`](../../contracts/evidence/README.md),
  [`contracts/evidence/evidence.schema.json`](../../contracts/evidence/evidence.schema.json),
  [`contracts/review/README.md`](../../contracts/review/README.md),
  [`docs/decisions/ADR-0002-shared-evidence-kernel.md`](../decisions/ADR-0002-shared-evidence-kernel.md),
  [`ADR-0003`](../decisions/ADR-0003-portable-review-gate.md),
  [`ADR-0005`](../decisions/ADR-0005-spec-contracts-are-provenance-bound-projections.md),
  [`ADR-0006`](../decisions/ADR-0006-decision-frontier-persistence.md),
  [`ADR-0007`](../decisions/ADR-0007-modular-node-typescript-core.md),
  [`ADR-0008`](../decisions/ADR-0008-narrow-pure-kernel.md),
  [`ADR-0009`](../decisions/ADR-0009-explicit-review-enforcement-and-provenance.md),
  [`ADR-0010`](../decisions/ADR-0010-project-local-evidence-store.md).
- Source/ownership:
  [`docs/architecture.md`](../architecture.md),
  [`docs/glossary.md`](../glossary.md),
  [`docs/analysis/evidence/lifecycle-inventory.md`](../analysis/evidence/lifecycle-inventory.md),
  [`docs/analysis/evidence/discovery-and-handover.md`](../analysis/evidence/discovery-and-handover.md),
  [`docs/analysis/evidence/relevance-lineage.md`](../analysis/evidence/relevance-lineage.md),
  [`docs/analysis/evidence/enforcement-boundary.md`](../analysis/evidence/enforcement-boundary.md),
  [`docs/analysis/evidence/collector-boundary.md`](../analysis/evidence/collector-boundary.md),
  [`docs/analysis/architecture/engineering-assessment.md`](../analysis/architecture/engineering-assessment.md),
  [`docs/analysis/architecture/schema-typing-inventory.md`](../analysis/architecture/schema-typing-inventory.md),
  [`scripts/lib/evidence-contract.mjs`](../../scripts/lib/evidence-contract.mjs),
  [`scripts/lib/evidence-adapter.mjs`](../../scripts/lib/evidence-adapter.mjs),
  [`scripts/lib/evidence-store-io.mjs`](../../scripts/lib/evidence-store-io.mjs),
  [`scripts/lib/evidence-context.mjs`](../../scripts/lib/evidence-context.mjs),
  [`scripts/lib/review-gate.mjs`](../../scripts/lib/review-gate.mjs),
  [`scripts/lib/review-collector.mjs`](../../scripts/lib/review-collector.mjs),
  [`scripts/lib/implementation-receipt.mjs`](../../scripts/lib/implementation-receipt.mjs),
  [`scripts/lib/implementation-contract.mjs`](../../scripts/lib/implementation-contract.mjs),
  [`scripts/lib/spec-contract.mjs`](../../scripts/lib/spec-contract.mjs),
  [`scripts/lib/decision-contract.mjs`](../../scripts/lib/decision-contract.mjs),
  [`scripts/lib/decision-frontier.mjs`](../../scripts/lib/decision-frontier.mjs),
  [`scripts/lib/decision-integrity.mjs`](../../scripts/lib/decision-integrity.mjs),
  [`scripts/lib/domain-projection.mjs`](../../scripts/lib/domain-projection.mjs),
  [`src/capabilities/evidence/context.ts`](../../src/capabilities/evidence/context.ts),
  [`src/capabilities/evidence/store.ts`](../../src/capabilities/evidence/store.ts),
  [`src/capabilities/evidence/tdd-signature.ts`](../../src/capabilities/evidence/tdd-signature.ts),
  [`src/capabilities/exploration/experiment-contract.ts`](../../src/capabilities/exploration/experiment-contract.ts),
  [`src/capabilities/profiles/activation.ts`](../../src/capabilities/profiles/activation.ts),
  [`skills/implement-from-prompt/SKILL.md`](../../skills/implement-from-prompt/SKILL.md),
  [`skills/implement-from-prompt/references/implementation-receipt.md`](../../skills/implement-from-prompt/references/implementation-receipt.md),
  [`skills/review-code/SKILL.md`](../../skills/review-code/SKILL.md),
  [`skills/review-code/references/evidence-packet.md`](../../skills/review-code/references/evidence-packet.md).
- Horizon/queue context:
  [`docs/milestones/V2.29.0.md`](../milestones/V2.29.0.md),
  [`docs/milestones/README.md`](../milestones/README.md),
  [`SPEC-0200`](../specs/active/SPEC-0200-evidence-contract-freeze-and-pure-typed-contract-extraction.md),
  [`SPEC-0201`](../specs/active/SPEC-0201-assurance-review-gate-and-implementation-receipt-pure-typed-predicates.md),
  [`SPEC-0202`](../specs/active/SPEC-0202-evidence-review-collector-and-store-io-typed-adapters.md),
  [`SPEC-0204`](../specs/active/SPEC-0204-architecture-minimal-d3-d4-d5-d6-d8-diagram-and-architecture-refresh.md).

## Observed versus unverified limits

- **Observed:** repository paths/line references, tracked counts, fixture counts,
  module line counts, targeted test counts, full `scripts/lib/*.test.mjs`
  result, `tsc --noEmit`, boundaries, validator/eval checks, docs assurance,
  capability transparency, catalog, evidence citation check, link/whitespace
  checks, spec-check after commit and the 3-file diff/worktree state.
- **Unverified / not claimed:** external consumer artifacts or outcomes,
  production bundles, remote runs, live CI/admin/release state, Linux/Windows
  behavior, power-loss/durability guarantees, sandbox/PKI/attestation/
  encryption claims, semantic diagram correctness or rendered GitHub/browser
  views, and any behavioural or outcome improvement. No paid/model/network draw
  was made and no run directory was created.
- **Proposed-only items:** V2.29.0 typed modules/adapters (`SPEC-0198`–`SPEC-0202`),
  D4/D6/D8 diagram registration (`SPEC-0204`), #119 export/bundles and any
  schema/type ownership proposals in `schema-typing-inventory.md` Part B are
  not implemented by this slice and are marked proposed in the map.
- **Local commit note:** committed locally on the branch above with a
  Conventional Commit and the normal repository pre-commit hook (no bypass);
  no push or tag was made. Final local commit hash is in `git log -1`; the
  evidence page records the base subject `14c1cf4` and the declared 3-file diff.
  Final scope checks observed: `git diff --name-only HEAD~1` = the 3 declared
  files; `git status --porcelain` is empty; `git diff --check` reports no
  whitespace errors; `spec-check --base HEAD~1` prints
  `ok /Users/wendell/code/personal/public/peritia/.lane/trees/SPEC-0197-evidence-domain-context-map-and-ownership-inventory/docs/specs/active/SPEC-0197-evidence-domain-context-map-and-ownership-inventory.md — contract holds`.
