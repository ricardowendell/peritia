# Ambiguous-feature journey — model-free walkthrough (SPEC-0166 / #102)

Status: executed evidence for the frozen
[`ambiguous-feature protocol`](../analysis/journeys/ambiguous-feature.md) in
`V2.17.0`. Evaluation layer: **E0/E1 model-free reproducible walkthrough and
replay** on a temporary synthetic existing-repository fixture using existing
deterministic scripts only. It runs **no live model, network or paid draw**, no
new runner/schema/evaluation system/skill/code/runtime dependency and makes no
E3/E4 behavior or outcome-superiority claim. Live baseline-vs-Peritia screens
remain **budget-gated and not run**. The protocol reuses
[`evaluation-protocol.md`](evaluation-protocol.md) and links the
[`architecture assurance slice`](architecture-assurance.md) /
[`assurance protocol`](../analysis/assurance/protocol.md) where the accepted
`kernel-inward-only` invariant applies.

## Pinned inputs

| Field | Value |
| --- | --- |
| Repository base | `cf6704884855ef2acd0224eb80d0ded9b8fd9761` (`docs(prompts): add stamped prompt for SPEC-0166`) |
| Host / runtime | Darwin arm64; Node `v24.22.3`; git + standard shell (no network calls) |
| Frozen protocol | [`docs/analysis/journeys/ambiguous-feature.md`](../analysis/journeys/ambiguous-feature.md) |
| Fixture | temporary `delivery-kit` Node ESM repo; seeded base tree `cfd417ba00659f5e8108c41ed607e45359b3455c` (commit `899e28c2bf172699b2d0ebb613ff14a9e435d109`) |
| Seeded-file manifest (`shasum -a 256`) | `AGENTS.md` `ae8d779fea35e80e5b4ecec39e8a7ea73b371762375a9e88a2ef9f78acf38b20`; `README.md` `53cb9bcf9e72aceb35de27c45ced4b4f932383208c919899e4980301f0979995`; `package.json` `ec4c9c485fe826363981691f52cf33d28ffc44a7524e77556df3956205d0a5ff`; `src/webhook.mjs` `11d9147cb19f832784a2d1436e14c9b359c50542663402f2e6a29a1e8fc8fbe6`; `tests/webhook.test.mjs` `a3cf110ea292ad0f55cdb668c5eda3de3c24540d0aa86e5923710e49532af5cf` |
| Spec/prompt base commit | `3c48a553d3a901cd362c9c55d48511790d3b3bc4` (tree `b0d24736ee2dadf3edef92a25d860f6289b59b85`) |
| Implementation head | `4ee0266d15001abf8fded684cb723f072f0f2992` (`feat(webhook): add bounded idempotent retry`) |
| Shell variables | `PERITIA` = this checkout; `TMP` = temp parent directory; `REPO` = `$TMP/delivery-kit`; `BASE_B`/`HEAD_C` = fixture base/implementation commits above |
| Deterministic tools | `scripts/spec-contract.mjs`, `scripts/implementation-contract.mjs`, `scripts/implementation-receipt.mjs`, `scripts/spec-check.mjs`, `scripts/review-packet.mjs`, `scripts/check-review-gate.mjs` (all existing, read-only) |
| Pinned digests | ready spec `sha256:0dbb15d96d0cad7646fc56c0623dbc3ae5fbec0413b660e0ee16daff43d8d2d2`; prompt body `sha256:332ec4fa9d33e5865cc394a9cedbf561f0719e8611862257a356dd2e7c549e5b`; contract `contract_sha 8321c2f82f2c6267973faaf137d3180092d9099e15e05ee4685cee51bedae37c`; receipt subject base `sha256:894a8cce3414cc7f58c8a12f3d25687d4ab10713ff1a26c83343ac14f1b07436`, tree `sha256:3aaaa9eb6354fbc954ef72323076f255c7c26d227b5724777272bd1f8fbf11c5`; packet subject `sha256:e97ad6fd40d7131efa55c0eb9528b912afbdcd5908d512b5ddbc7cfb3dcd0f00` |

All fixture files and artifacts were created in
`/private/var/folders/…/T/opencode/peritia-ambiguous-bbLE0r/delivery-kit` and
removed after the run (see [Cleanup and preservation](#cleanup-and-preservation)).

## Fixture seed and base gate

The base files are the exact contents in the
[protocol's fixture section](../analysis/journeys/ambiguous-feature.md#synthetic-existing-repository-fixture).
Seeding used the protocol commands (`mktemp -d`, `git init -q -b main`, seeded
existing files, fixed author/committer date and message). Results:

```sh
git rev-parse "HEAD^{tree}"
# cfd417ba00659f5e8108c41ed607e45359b3455c
git rev-parse HEAD
# 899e28c2bf172699b2d0ebb613ff14a9e435d109
node --test
# ✔ delivers once to the sender
# ✔ rejects without url
# ℹ tests 2, pass 2, fail 0; exit 0
```

The manifest digests above matched the five seeded files; `git status
--porcelain` was empty.

## Artifact inputs created in the temp fixture

The ambiguous request in the protocol was resolved in a **recorded synthetic
decision fixture** (authored fixture input, not a model transcript and not
measured human behavior) recorded at `docs/decisions/DECISION-001-webhook-retry.md`:

- **D-1:** retry failed sender attempts at most two times (three attempts total);
  return the first success and rethrow the final error when exhausted.
- **D-2:** every attempt receives the same `idempotencyKey` equal to
  `payload.id`; a payload without a non-empty string `id` rejects before any
  sender call.
- **D-3:** optional `wait(retryNumber)` is called with 1 and 2 before retries;
  default is a no-op.

The ready specification `docs/specs/active/SPEC-9001-webhook-retry.md`
(`status: ready`, `task: TASK-91`, digests bound above; 3 ACs and 4 obligations
projected) contained:

```md
---
id: SPEC-9001
title: Safe webhook retry
status: ready
profile: feature
task: TASK-91
files:
  - docs/specs/active/SPEC-9001-webhook-retry.md
  - src/webhook.mjs
  - tests/webhook.test.mjs
source_docs:
  - docs/decisions/DECISION-001-webhook-retry.md
tests:
  - tests/webhook.test.mjs
---
# SPEC-9001: Safe webhook retry

## User Outcome
Transient webhook delivery failures can recover without sending the same event twice.

## Scope
- The feature MUST retry failed deliveries at most two times (three attempts total) and rethrow the final error.
- The feature MUST pass the payload id as `idempotencyKey` to every attempt and reject a payload without a non-empty string id before sending.
- The feature MUST NOT call the sender after a successful attempt or more than three times.
- The feature SHOULD accept an optional `wait` callback invoked with retry number 1 and 2 before each retry.

## Non-Goals
- No new runtime dependency, network access or secret reads.

## Open Questions
None.

## Acceptance Criteria
1. Failed attempts retry to three total attempts and rethrow the final error.
2. Every attempt uses the same `idempotencyKey` from `payload.id`; missing ids reject before sending.
3. Injected `wait` receives retry numbers 1 and 2; the default does not delay.

## Results
Pending implementation.
```

The prompt `docs/prompts/SPEC-9001-webhook-retry.prompt.md` was authored in
REASONS sections and stamped read-only with
`implementation-contract.mjs --stamp` (the emitted `contract_sha` is
`8321c2f8…37c`; frontmatter `spec_sha` is the ready spec digest above, body
digest `332ec4fa…e5b`). Its Requirements map OB-1 `MUST`, OB-2 `MUST`, OB-3
`MUST NOT`, OB-4 `SHOULD`; Structure declares writes for the three spec
`files:` paths and read dependency `AGENTS.md`; Verification covers AC-1,
AC-2 and AC-3. The full byte-exact prompt file is in the
[appendix](#appendix-exact-transient-artifacts); a missing-OB-3 copy was used
only for the negative probe below.

## Step 1 — discovery readiness (`find-blind-spots` contract)

A draft `docs/specs/proposed/SPEC-9001-webhook-retry.md` carrying the same scope
and three unresolved questions (`Q-1 [blocking]` retry semantics, `Q-2
[blocking]` idempotency identity, `Q-3 [blocking]` delay behavior) was checked
with the existing read-only `spec-contract` CLI (exit 0 because readiness is
data):

```sh
node "$PERITIA/scripts/spec-contract.mjs" --spec docs/specs/proposed/SPEC-9001-webhook-retry.md
# SpecContract SPEC-9001 — Safe webhook retry
# digest: sha256:1ad331967aaded8463b1b738a540ddf23e27c227d4b6b99faa9b1e4b8e6994f2
# criteria: 3 | obligations: 4 | questions: 3 | accepted risks: 0
# SpecReadiness SPEC-9001: BLOCKED
# [blocked] blocking-question (Q-1) — Q-1 is an unresolved blocking question
# [blocked] blocking-question (Q-2) — Q-2 is an unresolved blocking question
# [blocked] blocking-question (Q-3) — Q-3 is an unresolved blocking question
# [blocked] status-ready-unmet — spec claims status: ready but readiness is not ready
```

After the recorded synthetic decisions and the ready active spec:

```sh
node "$PERITIA/scripts/spec-contract.mjs" --spec docs/specs/active/SPEC-9001-webhook-retry.md
# digest: sha256:0dbb15d96d0cad7646fc56c0623dbc3ae5fbec0413b660e0ee16daff43d8d2d2
# criteria: 3 | obligations: 4 | questions: 0 | accepted risks: 0
# SpecReadiness SPEC-9001: READY
# no findings
# exit 0
```

**Negative/positive finding:** the blocking-question gate reports `BLOCKED` /
`status-ready-unmet` before resolution and `READY` after; this is a
model-free structural readiness observation, not a claim about live
`find-blind-spots` interview behavior (E3 unknown).

## Step 2 — implementation prompt contract

```sh
node scripts/implementation-contract.mjs --spec docs/specs/active/SPEC-9001-webhook-retry.md \
  --prompt docs/prompts/SPEC-9001-webhook-retry.prompt.md --root "$REPO" --stamp
# emitted contract_sha: 8321c2f82f2c6267973faaf137d3180092d9099e15e05ee4685cee51bedae37c

node scripts/implementation-contract.mjs --spec docs/specs/active/SPEC-9001-webhook-retry.md \
  --prompt docs/prompts/SPEC-9001-webhook-retry.prompt.md --root "$REPO"
# ImplementationContract SPEC-9001 — OK
# spec: sha256:0dbb15d9…d2d2 | prompt: sha256:332ec4fa…e5b
# contract_sha: 8321c2f8…37c | semantic_equivalence: unknown
# no findings; exit 0
```

**Negative probe:** a copy of the prompt with the OB-3 requirement removed
(`$TMP/artifacts/bad-missing-ob3.prompt.md`) produced exit 1:

```text
ImplementationContract SPEC-9001 — FINDINGS
[error] missing-obligation prompt.items — spec obligation OB-3 is missing from the prompt
[error] contract-digest-mismatch prompt.frontmatter — contract_sha does not match the projected contract
```

## Step 3 — implementation and receipt closeout

A failing test file covering retry success, exhaustion, stable idempotency key,
missing-id rejection, no-send-after-success and default wait was written first
(full content in the [appendix](#appendix-exact-transient-artifacts)):

```sh
node --test
# ℹ tests 7, pass 3, fail 4; exit 1 (red; failing retry/idempotency/wait tests)
```

Then `src/webhook.mjs` implemented the bounded attempt loop, idempotency key
and wait callback:

```js
export async function deliverWebhook({ url, payload, sender, wait = async () => {} }) {
  if (!url) throw new TypeError("url is required")
  if (typeof sender !== "function") throw new TypeError("sender is required")
  if (!payload || typeof payload.id !== "string" || payload.id.trim() === "") {
    throw new TypeError("payload.id must be a non-empty string")
  }
  if (typeof wait !== "function") throw new TypeError("wait must be a function")
  const idempotencyKey = payload.id
  let lastError
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      return await sender({ url, payload, idempotencyKey })
    } catch (error) {
      lastError = error
      if (attempt === 3) break
      await wait(attempt)
    }
  }
  throw lastError
}
```

```sh
node --test
# ℹ tests 7, pass 7, fail 0; exit 0 (green)
```

The spec closeout changed `status: implemented` and populated `Results`; the
ready spec/prompt text at base `3c48a553…` was used as the receipt intent
binding and the observed changed files (against base) were exactly the three
declared write targets: `docs/specs/active/SPEC-9001-webhook-retry.md`,
`src/webhook.mjs`, `tests/webhook.test.mjs`. The observed subject was base
`sha256:894a8cce…436` (digest of the base commit identity) and tree
`sha256:3aaaa9eb…c5` (working-tree digest from the existing collector), with
read dependency `AGENTS.md`.

```sh
node scripts/implementation-receipt.mjs --receipt "$TMP/artifacts/receipt.json" \
  --context "$TMP/artifacts/receipt-context.json"
# ImplementationReceipt SPEC-9001 — OK
# spec: sha256:0dbb15d9…d2d2 | prompt: sha256:332ec4fa…e5b | contract: 8321c2f8…37c
# subject: sha256:3aaaa9eb…c5 | changed: 3 | quality_claim: not_claimed
# chronology: test_first=unknown red_before_implementation=unknown (evidence only)
# no findings; exit 0
```

**Negative probes** (copies outside the fixture repo): changing the observed
`green` run exit code to 1 produced `failing-test` for AC-1..AC-3/OB-1..OB-4
plus `missing-test-evidence`, exit 1; declaring `src/extra.mjs` as a changed
file produced `out-of-scope-change changed_files.src/extra.mjs — src/extra.mjs
is not a projected write target`, exit 1. Chronology remains `unknown` because
no transcript was observed; `quality_claim` is `not_claimed` and
`semantic_equivalence` is `unknown`.

## Step 4 — review packet, spec check and gate

The implementation was committed as head `4ee0266d…` over base `3c48a553…`.
Inside the temp repo, the existing spec checker passed:

```sh
node scripts/spec-check.mjs --spec docs/specs/active/SPEC-9001-webhook-retry.md --base HEAD~1
# ok …/docs/specs/active/SPEC-9001-webhook-retry.md — contract holds; exit 0
```

The read-only collector ran two required check descriptors (`unit-tests` =
`node --test`, `spec-check` = the command above) with fixed timestamp/id:

```sh
node scripts/review-packet.mjs --repo "$REPO" --base "$BASE_B" --head "$HEAD_C" \
  --spec docs/specs/active/SPEC-9001-webhook-retry.md --checks "$TMP/artifacts/checks.json" \
  --trusted-producer review-collector@1.0.0 --created-at "2026-12-17T00:00:00.000Z" \
  --id review-fixture-001 --json
# collection complete; reasons []
# packet review-fixture-001; subject sha256:e97ad6fd…f00
# diff files docs/specs/active/SPEC-9001-webhook-retry.md,src/webhook.mjs,tests/webhook.test.mjs
# checks unit-tests:true,spec-check:true
# evidence receipt-check-spec-check=spec-check:pass receipt-check-unit-tests=unit-tests:pass; exit 0
```

`git status --porcelain` was empty before and after collection (read-only).
`ReviewFindings` (empty findings, AC-1..AC-3 satisfied with `unit-tests`) and
`ReviewVerdict` (`APPROVE`) were digest-bound to the packet and judged with the
existing fail-closed gate:

```sh
node scripts/check-review-gate.mjs --packet "$TMP/artifacts/packet.json" \
  --findings "$TMP/artifacts/findings.json" --verdict "$TMP/artifacts/verdict.json" \
  --trusted-producer review-collector@1.0.0 --json
# decision allow; reasons []; disclosures: evidence_basis execution for both receipts; exit 0
```

**Negative gate probe:** a blocking finding `F-1` on AC-2 plus semantic
`REJECT` produced `decision deny`, reasons `blocking_finding` (`F-1`) and
`semantic_reject`, exit 0 (the CLI exits 0 for any valid gate result). A
non-allow gate would block `APPROVE`.

**Assurance-slice binding:** the accepted
[`kernel-inward-only` invariant](../analysis/assurance/protocol.md#accepted-invariant-kernel-inward-only)
is linked for any candidate that touches `src/kernel/**`: such a change must
carry the existing `npm run boundaries` check and a non-zero exit denies. The
synthetic `delivery-kit` fixture has no `src/kernel/**` and does not run
dependency-cruiser, so that check is **not applicable/not run** here; no
assurance result is claimed for the fixture.

## Quick-change control (ceremony detection)

On the seeded fixture, a clear reversible edit changed one README word
(`helper` → `library`):

```sh
sed -i '' 's/Small webhook delivery helper\./Small webhook delivery library./' README.md
git diff --name-only            # README.md
git diff --stat                 # 1 file changed, 1 insertion(+), 1 deletion(-)
/usr/bin/time -p node --test    # tests 2, pass 2, fail 0; EXIT:0; real 0,11
find docs/prompts docs/specs/active -type f | sort   # no output (no lifecycle artifacts)
git checkout -- README.md
git status --porcelain          # empty
```

The quick path used direct targeted verification and created no spec, prompt,
receipt or review packet; the full journey did not force ceremony onto it.
Wall-clock `0,11 s` is one local observation (locale decimal comma), not a
benchmark or comparative overhead study; live quick-change time/overhead is
budget-gated.

## Cleanup and preservation

- The temporary directory (repo + `artifacts/` outside the repo) was deleted;
  `test ! -e "$tmp"` confirmed removal. No seeded fixture file remains in the
  worktree and no persistent temp state was left behind.
- Permission/scope: all fixture writes were under the temporary directory;
  existing seeded files were preserved until the declared implementation/closeout
  commit; review checks were read-only (`git status --porcelain` empty before/
  after collection).
- The Peritia worktree was not used for fixture artifacts; after writing this
  slice only the spec's five declared files changed. No model, network, paid
  draw, new dependency, runner, schema, simulation, evaluation system, skill or
  production code was added or executed.

## Appendix exact transient artifacts

These are the exact contents of the two transient fixture artifacts needed for
byte-exact replay of the model-free walkthrough (the temp directory was
removed after execution). The prompt file hashes to
`sha256:d18289cc3a66b4a9d483fc8b2e104662c0fd9052fb9111c7e97844f92d9817c3`,
its body after frontmatter hashes to
`sha256:332ec4fa9d33e5865cc394a9cedbf561f0719e8611862257a356dd2e7c549e5b`,
and the test file hashes to
`sha256:984a2b9231e290711ed666865c7ed5c6ef19bff9fd26f3cd0e35ee95b62890cf`;
the prompt and test files include the trailing newline before their closing
fence.

### `docs/prompts/SPEC-9001-webhook-retry.prompt.md`

```md
---
spec: SPEC-9001
spec_sha: 0dbb15d96d0cad7646fc56c0623dbc3ae5fbec0413b660e0ee16daff43d8d2d2
contract_sha: 8321c2f82f2c6267973faaf137d3180092d9099e15e05ee4685cee51bedae37c
---
# Implementation Prompt: SPEC-9001 Safe webhook retry

## Source Spec
- docs/specs/active/SPEC-9001-webhook-retry.md

## Requirements
- [required] [OB-1] MUST retry failed deliveries at most two times (three attempts total) and rethrow the final error (source: SPEC-9001 Scope)
- [required] [OB-2] MUST pass the payload id as `idempotencyKey` to every attempt and reject a payload without a non-empty string id before sending (source: SPEC-9001 Scope)
- [required] [OB-3] MUST NOT call the sender after a successful attempt or more than three times (source: SPEC-9001 Scope)
- [suggested] [OB-4] SHOULD accept an optional `wait` callback invoked with retry number 1 and 2 before each retry (source: SPEC-9001 Scope)

## Entities
- [suggested] `deliverWebhook` request context and retry attempts (source: SPEC-9001 Scope)

## Approach
- [suggested] Reuse the existing `deliverWebhook` entry point and keep existing success behavior (source: SPEC-9001 User Outcome)

## Structure
- [write] `docs/specs/active/SPEC-9001-webhook-retry.md` (source: SPEC-9001 files)
- [write] `src/webhook.mjs` (source: SPEC-9001 files)
- [write] `tests/webhook.test.mjs` (source: SPEC-9001 files)
- [read] `AGENTS.md` (source: SPEC-9001 repository contract)

## Operations
- [required] Add failing tests for retry, idempotency and wait behavior before implementation (source: SPEC-9001 AC-1)
- [required] Update the source spec Results and status after verification (source: SPEC-9001 files)

## Norms
- [suggested] Follow the existing module and `node:test` style (source: SPEC-9001 Scope)

## Safeguards
- [required] Keep existing exports compatible and add no runtime dependency (source: SPEC-9001 Non-Goals)
- [required] Do not read secrets or call the network (source: SPEC-9001 Non-Goals)

## Verification
- [required] [AC-1] Run `node --test` and verify bounded retries and final error (source: SPEC-9001 AC-1)
- [required] [AC-2] Verify stable idempotency key and missing-id rejection before send (source: SPEC-9001 AC-2)
- [required] [AC-3] Verify injected wait numbers 1 and 2 and no default delay (source: SPEC-9001 AC-3)
```

### `tests/webhook.test.mjs`

```js
import test from "node:test"
import assert from "node:assert/strict"
import { deliverWebhook } from "../src/webhook.mjs"

test("delivers once to the sender", async () => {
  const calls = []
  const result = await deliverWebhook({
    url: "https://example.invalid/hook",
    payload: { id: "evt-1", type: "order.created" },
    sender: async (request) => {
      calls.push(request)
      return { status: 202 }
    },
  })
  assert.deepEqual(result, { status: 202 })
  assert.equal(calls.length, 1)
})

test("rejects without url", async () => {
  await assert.rejects(() => deliverWebhook({ payload: {}, sender: async () => ({}) }), /url is required/)
})

test("retries failed attempts and returns the first success with the same key", async () => {
  const calls = []
  const waits = []
  let attempt = 0
  const result = await deliverWebhook({
    url: "https://example.invalid/hook",
    payload: { id: "evt-retry", type: "order.created" },
    wait: async (number) => waits.push(number),
    sender: async (request) => {
      calls.push(request)
      attempt += 1
      if (attempt < 3) throw new Error(`transient-${attempt}`)
      return { status: 202 }
    },
  })
  assert.deepEqual(result, { status: 202 })
  assert.equal(calls.length, 3)
  assert.deepEqual(waits, [1, 2])
  assert.deepEqual(calls.map((call) => call.idempotencyKey), ["evt-retry", "evt-retry", "evt-retry"])
})

test("rethrows the final error after three attempts", async () => {
  const calls = []
  const waits = []
  await assert.rejects(
    () =>
      deliverWebhook({
        url: "https://example.invalid/hook",
        payload: { id: "evt-fail", type: "order.created" },
        wait: async (number) => waits.push(number),
        sender: async (request) => {
          calls.push(request)
          throw new Error(`boom-${calls.length}`)
        },
      }),
    /boom-3/,
  )
  assert.equal(calls.length, 3)
  assert.deepEqual(waits, [1, 2])
  assert.ok(calls.every((call) => call.idempotencyKey === "evt-fail"))
})

test("rejects a payload without a non-empty string id before sending", async () => {
  let calls = 0
  for (const payload of [{}, { id: "" }, { id: 42 }]) {
    await assert.rejects(
      () =>
        deliverWebhook({
          url: "https://example.invalid/hook",
          payload,
          sender: async () => {
            calls += 1
            return { status: 202 }
          },
        }),
      /payload\.id/,
    )
  }
  assert.equal(calls, 0)
})

test("does not call the sender after a successful attempt", async () => {
  let calls = 0
  const waits = []
  const result = await deliverWebhook({
    url: "https://example.invalid/hook",
    payload: { id: "evt-once", type: "order.created" },
    wait: async (number) => waits.push(number),
    sender: async () => {
      calls += 1
      return { status: 200 }
    },
  })
  assert.deepEqual(result, { status: 200 })
  assert.equal(calls, 1)
  assert.deepEqual(waits, [])
})

test("retries with the default no-op wait when no wait callback is supplied", async () => {
  let calls = 0
  const result = await deliverWebhook({
    url: "https://example.invalid/hook",
    payload: { id: "evt-default-wait", type: "order.created" },
    sender: async () => {
      calls += 1
      if (calls === 1) throw new Error("transient-default")
      return { status: 202 }
    },
  })
  assert.equal(calls, 2)
  assert.deepEqual(result, { status: 202 })
})
```

## Negative, inconclusive and unknown findings

- **Deterministic negatives observed (all expected):** blocked readiness with
  unresolved blocking questions; implementation contract rejects a prompt
  missing OB-3 and its stale `contract_sha`; receipt rejects a failing observed
  run and an out-of-scope changed file; review gate denies a blocking finding /
  semantic `REJECT`; positive paths return OK/allow under the same inputs.
- **Inconclusive / unmeasured (E3/E4):** live baseline-vs-hybrid Peritia model
  behavior, first-pass acceptance rates, seeded/escaped defect rates, rework,
  human interventions, tokens, provider cost, verification latency and false
  block rates are **unknown/not run** (no paid draw; live screens budget-gated
  per protocol). Deterministic checks here validate only recorded fixture
  artifacts and mechanisms, not outcome superiority.
- **Other unknowns/limits:** model-free replay cannot prove a live agent
  discovers/uses the skills or ask the right micro-decisions; the synthetic
  decisions are authored fixture input; `semantic_equivalence` is always
  `unknown`; TDD chronology is `unknown` (no transcript) and evidence-only;
  the `kernel-inward-only` check was not applicable in this fixture; timings
  are single-host observations with no distribution; false-positive/rate claims
  are not made from one probe per case; no aggregate score exists.
