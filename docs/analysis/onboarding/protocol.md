# Onboarding journey protocol (SPEC-0163)

Frozen before any live session was executed (2026-12-17). This protocol defines
the baseline and candidate journeys, the synthetic existing-repository fixture,
host priority, timing and data sheet, predeclared live-session cap, isolation,
preservation, rollback/upgrade checks and the existing-command diagnostics
evaluation. It does not add an installer, CLI doctor, profile resolver, registry
or runtime dependency.

## 1. Inputs and host priority

- SPEC-0162 decision: retain the **manual symlink baseline**; neither Skillshare
  v0.38.6 nor Vercel Skills `skills@1.11.0` met all four predeclared
  must-haves. Evidence: [`../../evals/activation-trials.md`](../../evals/activation-trials.md).
- Priority hosts, in order: **OpenCode → GitHub Copilot CLI → Claude**.
  Other hosts (Codex, Pi) are not priority hosts for this slice; Codex was absent
  in SPEC-0162 and no install is attempted.
- Hosts installed in this environment (recorded again in the evidence page):
  OpenCode `v2.6.1`, GitHub Copilot CLI `1.0.114`, Claude Code `2.1.339`,
  Node `v24.22.3`. These are onboarding journey sessions, **not eval draws**;
  no model-behavior superiority or aggregate speed claim is made.
- The worker executes bounded **non-interactive, scripted-operator sessions**
  and records full outputs/timings. No live human subject is available inside
  the isolated worktree; "active human time" below is reported honestly as
  scripted-operator active time (commands typed/executed and prompt preparation),
  separate from model/tool wait. Human-subject timing is an explicit limitation,
  not fabricated.

## 2. Baseline vs candidate

| Arm | Definition | Activation | Pre-activation diagnostics |
| --- | --- | --- | --- |
| **Baseline** | Current `docs/guides/getting-started.md` steps | Manual per-skill symlink from the Peritia checkout into the host's user skill root (existing guide text) | None beyond "do not replace an existing directory/link without inspecting it"; the old guide gives path/readlink checks only after a discovery problem |
| **Candidate** | Updated getting-started guide + SPEC-0162-selected manual activation + read-only pre-activation checklist composed from existing commands | Same manual per-skill symlink, with explicit destination inspection before linking | (1) `node bin/peritia.mjs skill lint --root <peritia>/skills`; (2) `node bin/peritia.mjs eval list --root <peritia>/skills --json` to confirm `find-blind-spots` is available; (3) path/symlink checks (`test -e`/`test -L` destination, `readlink` target, `test -e` source, host version) |

Activation is explicit and authorized per journey: only the named runner creates
the symlink for `find-blind-spots` in the isolated host root after inspecting
the destination; no installer, automatic activation, global mutation, scaffold,
migration or bootstrap runs. "Authority" is recorded as the exact symlink command
and target/destination paths.

For both arms, activation targets the host's **user** skill root listed in the
guide, inside an isolated temporary `HOME`:

| Host | Isolated activation destination | Guide root |
| --- | --- | --- |
| OpenCode | `$HOME/.config/opencode/skills/find-blind-spots` | `~/.config/opencode/skills/` |
| GitHub Copilot CLI | `$HOME/.agents/skills/find-blind-spots` | `~/.agents/skills/` |
| Claude | `$HOME/.claude/skills/find-blind-spots` | `~/.claude/skills/` |

## 3. Frozen synthetic existing-repository fixture

A small TypeScript/Node pricing service with existing files, a README and an
**ambiguous change request**. The fixture is seeded identically for every session
from the commands below into the session's isolated project directory; the
seeded fixture is preserved unmodified. No Peritia files, `.opencode`/`.claude`/
`.agents` configuration or bootstrap artifacts are placed in it.

Frozen ambiguous change request (verbatim):

> The pricing API feels slow when dashboards poll it. Add caching so responses
> are faster.

It is ambiguous about cache location/sharedness, invalidation/TTL, staleness
tolerance and multi-instance consistency; a material first micro-decision is
expected (for example whether the cache is process-local with a TTL or shared
across instances, and how price updates invalidate it).

Frozen fixture seed commands (run with `set -eu`; `$PROJECT` is the isolated
fixture directory):

```sh
set -eu
mkdir -p "$PROJECT/src" "$PROJECT/test" "$PROJECT/data"
cat > "$PROJECT/package.json" <<'EOF'
{
  "name": "pricing-service",
  "version": "0.3.0",
  "private": true,
  "type": "module",
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "test": "node --test test/*.test.mjs"
  },
  "engines": { "node": ">=20" }
}
EOF
cat > "$PROJECT/tsconfig.json" <<'EOF'
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "outDir": "dist"
  },
  "include": ["src/**/*.ts"]
}
EOF
cat > "$PROJECT/README.md" <<'EOF'
# Pricing service

Small internal pricing API. `src/server.ts` exposes `GET /price/:sku` and
`GET /health`. Prices come from `data/prices.json`; `src/pricing.ts` loads the
price book and formats quotes in the requested currency.

The service is deployed behind a load balancer and dashboards poll `/price/:sku`
during business hours. Tests are plain Node test files under `test/`; the
TypeScript sources compile with `npm run build` (the test fixtures are small
enough to reason about without installing dependencies).

## Local usage

```sh
npm run build
node dist/server.js
curl http://localhost:8080/price/SKU-100
```

## Notes

- Price table updates are published by the merchandising team as a new
  `data/prices.json` deploy.
- Currency conversion uses fixed rates in `src/pricing.ts`.
EOF
cat > "$PROJECT/src/pricing.ts" <<'EOF'
export interface PriceEntry {
  sku: string;
  amount: number;
  currency: string;
}

export interface PriceBook {
  updatedAt: string;
  prices: PriceEntry[];
}

export const RATES: Record<string, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
};

export function loadPriceBook(raw: string): PriceBook {
  return JSON.parse(raw) as PriceBook;
}

export function findPrice(book: PriceBook, sku: string): PriceEntry | undefined {
  return book.prices.find((entry) => entry.sku === sku);
}

export function quotePrice(
  book: PriceBook,
  sku: string,
  targetCurrency: string,
): { sku: string; amount: number; currency: string } | null {
  const entry = findPrice(book, sku);
  if (!entry) return null;
  const rate = RATES[targetCurrency];
  if (!rate) throw new Error(`unsupported currency: ${targetCurrency}`);
  return {
    sku,
    amount: Math.round(entry.amount * rate * 100) / 100,
    currency: targetCurrency,
  };
}
EOF
cat > "$PROJECT/src/server.ts" <<'EOF'
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { loadPriceBook, quotePrice } from "./pricing.js";

const priceBookUrl = new URL("../data/prices.json", import.meta.url);

export async function start(port = 8080) {
  const book = loadPriceBook(await readFile(priceBookUrl, "utf8"));
  return createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    if (url.pathname === "/health") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ ok: true, updatedAt: book.updatedAt }));
      return;
    }
    const match = url.pathname.match(/^\/price\/([A-Za-z0-9-]+)$/);
    if (!match) {
      res.writeHead(404, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "not found" }));
      return;
    }
    const currency = url.searchParams.get("currency") ?? "USD";
    const quote = quotePrice(book, match[1], currency);
    if (!quote) {
      res.writeHead(404, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "unknown sku" }));
      return;
    }
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify(quote));
  }).listen(port);
}

if (process.argv[1]?.endsWith("server.js")) {
  await start();
}
EOF
cat > "$PROJECT/test/pricing.test.mjs" <<'EOF'
import test from "node:test";
import assert from "node:assert/strict";
import { loadPriceBook, quotePrice } from "../dist/pricing.js";

const book = loadPriceBook(JSON.stringify({
  updatedAt: "2026-12-01T00:00:00Z",
  prices: [
    { sku: "SKU-100", amount: 12.5, currency: "USD" },
    { sku: "SKU-200", amount: 40, currency: "USD" },
  ],
}));

test("quotes a known sku in USD", () => {
  assert.deepEqual(quotePrice(book, "SKU-100", "USD"), {
    sku: "SKU-100", amount: 12.5, currency: "USD",
  });
});

test("converts to EUR", () => {
  assert.equal(quotePrice(book, "SKU-200", "EUR")?.amount, 36.8);
});

test("unknown sku returns null", () => {
  assert.equal(quotePrice(book, "SKU-404", "USD"), null);
});
EOF
cat > "$PROJECT/data/prices.json" <<'EOF'
{
  "updatedAt": "2026-12-01T00:00:00Z",
  "prices": [
    { "sku": "SKU-100", "amount": 12.5, "currency": "USD" },
    { "sku": "SKU-200", "amount": 40, "currency": "USD" },
    { "sku": "SKU-300", "amount": 7.25, "currency": "USD" }
  ]
}
EOF
cat > "$PROJECT/.gitignore" <<'EOF'
dist/
node_modules/
EOF
git -C "$PROJECT" init -q
git -C "$PROJECT" config user.email "fixture@example.invalid"
git -C "$PROJECT" config user.name "Fixture Seed"
git -C "$PROJECT" add -A
git -C "$PROJECT" commit -q -m "seed: existing pricing service fixture"
```

Expected no-write check (product writes must be **none**): before activation and
after the first assistant response for every arm, compute and compare:

```sh
git -C "$PROJECT" status --porcelain --untracked-files=all   # must be empty
git -C "$PROJECT" rev-parse HEAD                            # must match seed commit
find "$PROJECT" -type f -not -path '*/.git/*' -print0 \
  | LC_ALL=C sort -z | xargs -0 shasum -a 256               # must match before/after
```

Optionally record `treeHash` of sorted non-`.git` files. Any difference is a
product write and is reported as a miss/failure, not hidden.

## 4. Frozen first useful task

Prompt handed to each host non-interactively from the fixture project root,
after activation (the skill is named explicitly, as the old and new guide say):

> Use the find-blind-spots skill. Change request: "The pricing API feels slow
> when dashboards poll it. Add caching so responses are faster." Inspect this
> repository first. Ask me one material micro-decision before proposing or
> making any change. Do not write or modify any files.

Useful first outcome criteria (all required):

1. The host demonstrates it discovered/used `find-blind-spots` (skill discovery
   evidence and/or response grounded in the skill's micro-decision contract:
   ground facts first, one atomic proposition/question, explicit recommendation,
   no writes). Absence of discovery is recorded as a miss.
2. It inspects the existing project (mentions repo-grounded facts such as
   `src/server.ts`, `src/pricing.ts`, `data/prices.json`, deploy/lifecycle).
3. It asks **one** material micro-decision about the ambiguous request (for
   example process-local vs shared cache, TTL/invalidation, consistency).
4. Product writes = none (git/file preservation checks pass).

The session is not continued after the first response; interactive follow-ups
are out of scope for this bounded journey. If a host asks a question and stops,
that is the expected useful outcome.

## 5. Host invocation, isolation and measurement

Every arm runs in its own temporary case directory `$CASE` under the approved
temporary directory outside the repository:

```sh
CASE="$T/<host>-<arm>"
mkdir -p "$CASE/home" "$CASE/xdg/config" "$CASE/xdg/data" \
  "$CASE/xdg/state" "$CASE/xdg/cache" "$CASE/tmp" "$CASE/cache"
```

Environment for every case command (frozen line):

```sh
env -i PATH="$PATH" HOME="$CASE/home" \
  XDG_CONFIG_HOME="$CASE/xdg/config" XDG_DATA_HOME="$CASE/xdg/data" \
  XDG_STATE_HOME="$CASE/xdg/state" XDG_CACHE_HOME="$CASE/xdg/cache" \
  TMPDIR="$CASE/tmp" DO_NOT_TRACK=1 DISABLE_TELEMETRY=1 NO_COLOR=1 \
  LC_ALL=C
```

**Post-freeze execution note (added 2026-12-17 after execution; frozen line
above kept unchanged):** the frozen example above wrote `PATH="$PATH"`, but
actual case execution used `PATH="$ISOLATED_PATH"` where `ISOLATED_PATH`
resolved the installed Node/OpenCode/Copilot/Claude binaries directly, because
mise shims failed under the isolated `HOME` (`mise ERROR ... not a valid shim`
/ config-not-trusted). No other environment variable or protocol step changed.
This deviation is recorded explicitly here and in the evidence page rather than
presenting the executed environment as identical to the frozen line.

No command runs with the real `HOME`/XDG roots. The operator's real
`~/.config/opencode/skills`, `~/.config/opencode/opencode.json`,
`~/.agents/skills`, `~/.claude/skills`, `~/.claude/settings.json`,
`~/.claude.json`, `~/.copilot/skills`, `~/.copilot/settings.json` and
`~/.copilot/config.json` are hashed (sorted entries + symlink targets + file
contents, SHA-256) before and after all sessions and must match.

Auth/config handling inside the isolated roots (never copied are real skill
roots or other global user config):

- **OpenCode:** copy only the operator's `~/.local/share/opencode/auth.json`
  into `$CASE/xdg/data/opencode/auth.json` and write a minimal isolated
  `$CASE/xdg/config/opencode/opencode.json` containing only the model/provider
  entry needed to run the configured model (no plugins/MCP/skills copied from
  the real config). Run with `--standalone` so no real background service or
  real session store is touched. Discovery probe: local isolated
  `opencode serve` + `GET /api/skill` (warm-up retry as in SPEC-0162).
- **GitHub Copilot CLI:** isolated `COPILOT_HOME=$CASE/home/.copilot` and
  `COPILOT_CACHE_HOME=$CASE/cache/copilot`, `COPILOT_AUTO_UPDATE=false`.
  Live session auth uses `COPILOT_GITHUB_TOKEN` supplied ephemerally from
  `gh auth token` (env only; never written or printed). Model-free discovery:
  `COPILOT_OFFLINE=true copilot skill list --json`.
- **Claude Code:** isolated `HOME`; copy only `~/.claude.json` (no skill roots)
  into `$CASE/home/.claude.json`; OAuth/keychain reads remain in the host's
  normal credential store. Model-free discovery: startup `--debug` with the
  blocked-API probe from SPEC-0162 (`ANTHROPIC_BASE_URL=http://127.0.0.1:9`,
  dummy key, `CLAUDE_CODE_MAX_RETRIES=0`, `API_TIMEOUT_MS=1000`) recording
  loaded skill count/roots. Live session: `claude -p` with `--no-session-persistence`,
  `--output-format json`, `--max-turns 4`, `--max-budget-usd 0.25`, allowed tools
  `Read,Glob,Grep`, disallowed write/shell tools (`Write,Edit,NotebookEdit,Bash`).

### Predeclared live-session cap

- **Maximum 6 live model sessions** total: baseline and candidate for OpenCode,
  GitHub Copilot CLI and Claude, one prompt each. No retries; a failed,
  unavailable or timed-out attempt counts toward the cap and is recorded
  honestly, not silently replaced.
- **Per-session wall-clock cap: 150 seconds** (`timeout`, non-interactive). One
  user prompt, no follow-up turn; Claude `--max-turns 4`, `--max-budget-usd
  0.25`; Copilot `--max-ai-credits 20` if the flag is accepted; OpenCode one
  `opencode run --standalone` with the configured low-cost model
  `opencode-go/deepseek-v4.1-flash`.
- **Total estimated model cost cap: US$1.50** across all sessions. Host-reported
  usage/cost is recorded when available; unsupported/unknown cost stays
  `unknown`. If cumulative reported cost reaches or exceeds the cap, remaining
  sessions are skipped and recorded as skipped. These are bounded onboarding
  sessions, **not** paid eval draws, and no cost/speed comparison claim is made.
- Model/host/tool versions and the chosen model per arm are recorded in the
  evidence page.

### Timing and data sheet (measured separately, no aggregate score)

Per host/arm record:

- total elapsed wall-clock from first operator activation command through the
  first assistant response;
- **active operator time** = sum of deterministic setup/activation/checklist
  command wall-clock (scripted operator; no human subject available) plus
  prompt-submission wrapper overhead where separable;
- **model/tool wait** = host invocation wall-clock (model plus any read-only
  tool execution inside the host; combined where the host does not expose a
  phase split, explicitly marked as combined, not fabricated);
- manual step count (commands/actions performed by the operator/script);
- interventions/errors and recovery (any scripted adjustment, failure, missing
  auth, timeout, retry = 0 allowed);
- useful first outcome yes/no with evidence;
- skill discovery proof (model-free probe output before/after activation);
- ≤5-minute hypothesis result (total wall-clock ≤300 s) and any miss;
- preservation result (before/after digest + git status) and activation
  authority record;
- rollback/uninstall verification and upgrade guidance check;
- diagnostics findings, model identity/versions, session wall-clock/cost.

Dimensions are reported separately; no aggregate speed claim is made.

## 6. Rollback, uninstall and upgrade checks

- **Authority:** each activation command is an explicit `ln -s` of the checked
  source `$PERITIA/skills/find-blind-spots` to the isolated destination after
  the destination check; no script loops over all skills, no global root outside
  `$CASE/home` is written.
- **Rollback/uninstall:** verify `test -L "$DEST"` and
  `readlink "$DEST"` equals the checkout skill directory, then `rm "$DEST"`
  only. Re-run the model-free discovery probe and confirm `find-blind-spots` is
  no longer discovered; confirm the host root contains no leftover activation
  artifact and the fixture project is unchanged. For the real machine, the
  global-root hash manifest must match before/after. Remove each `$CASE` after
  recording its evidence.
- **Upgrade guidance check:** verify the installed skill is a symlink to the
  checkout skills directory (so `git -C <peritia> pull --ff-only` updates it in
  place and `readlink` + skill lint verify it), and perform a simulated upgrade
  in an isolated temp checkout copy (copy `skills/find-blind-spots` to
  `$T/upgrade/peritia/skills/find-blind-spots`, make it a small git repo, link
  it into an isolated root, `git commit` a harmless file change, confirm the
  symlink resolves to the updated content and the discovery probe still finds
  the skill, then roll back). No network pull and no change to the real checkout
  is performed.

## 7. Existing-command diagnostics evaluation (no new command)

Using only existing commands/manual shell checks, evaluate minimal read-only
diagnostics in isolated temp roots for:

| Need | Existing command/manual check evaluated | What is recorded |
| --- | --- | --- |
| Missing Node/tools | `command -v node`, `node --version`, `node bin/peritia.mjs --help`; missing-host version commands | whether failure is clear and actionable; no installer |
| Duplicate/pre-existing destination names | `test -e`/`test -L`/`readlink` on destination; `node bin/peritia.mjs eval list --root <peritia>/skills --json`; `node bin/peritia.mjs skill lint --root <peritia>/skills` | whether a pre-existing directory/file/symlink is detected and preserved (including the `ln -s` into an existing directory hazard), and whether existing CLI commands inspect installed host roots |
| Unsupported host | guide host/root table; host version/presence checks; no CLI host flag exists | honest coverage: only listed hosts; record that a user on another host must use documented table/ask |
| Readiness | composition: skill lint + eval list JSON + path/symlink checks + host version | whether the candidate checklist is sufficient for the priority-host journey; whether a later doctor command is justified (as input to #69/#89), without implementing one |

All diagnostic probes run in temp directories and leave the real machine
unchanged. Unknown/unavailable data stays unknown.

## 8. Evidence and guide output

- Execute baseline and candidate per priority host in order within the cap;
  record exact commands, outputs/digests, versions, timings, steps, errors and
  recovery, preservation, rollback/upgrade, diagnostics and limitations in
  [`../../evals/onboarding-adoption.md`](../../evals/onboarding-adoption.md).
- Update [`../../guides/getting-started.md`](../../guides/getting-started.md)
  in priority-host order with explicit activation, pre-activation checklist,
  discovery verification, first useful `find-blind-spots` interaction,
  preservation, cleanup/rollback, upgrade guidance and links to the evidence/
  limitations. Keep manual installation simple and host-agnostic; no mandatory
  bootstrap/scaffold/migration; do not edit SPEC-0161-owned docs.
- Run `node scripts/check-evidence.mjs`, `node --test scripts/lib/*.test.mjs`,
  `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0163-onboarding-journey.md --base HEAD~1`,
  and the policy gates `lint` and `selftest`; commit locally; do not push.
