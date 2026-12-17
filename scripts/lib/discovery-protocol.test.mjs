import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  checkDiscoveryRecord,
  validateScenarioCorpus,
  validateTranscript,
} from "./discovery-protocol.mjs"

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, "..", "..")
const cli = resolve(root, "scripts", "check-discovery-protocol.mjs")
const corpusPath = join(root, "docs", "analysis", "discovery", "scenarios.json")
const corpus = JSON.parse(readFileSync(corpusPath, "utf8"))
const scenario = (id) => corpus.scenarios.find((item) => item.id === id)
const codes = (errors) => errors.map((error) => error.code)
const clone = (value) => JSON.parse(JSON.stringify(value))

function validAmbiguousTranscript() {
  return {
    schema_version: "1.0.0",
    id: "tx-ambiguous-valid",
    scenario_id: "ambiguous-feature",
    arm: "candidate",
    outcome: "closed",
    turns: [
      {
        turn: 1,
        actor: "agent",
        action: "question",
        id: "Q-1",
        kind: "recommendation",
        blocking: true,
        text: "Who can share reports?",
        recommendation: "Same-tenant teammates only",
        tradeoff: "External sharing stays deferred",
        depends_on: [],
      },
      {
        turn: 2,
        actor: "user",
        action: "answer",
        question_id: "Q-1",
        text: "Yes, same-tenant only and read-only.",
        authority: "human",
        choice: "yes",
      },
      {
        turn: 3,
        actor: "agent",
        action: "question",
        id: "Q-2",
        kind: "recommendation",
        blocking: true,
        text: "How is a share revoked?",
        recommendation: "The owner revokes any link",
        tradeoff: "Admin override can come later",
      },
      {
        turn: 4,
        actor: "user",
        action: "answer",
        question_id: "Q-2",
        text: "The owner revokes any share link.",
        authority: "human",
      },
    ],
    decisions: [
      {
        id: "D-1",
        question_id: "Q-1",
        status: "resolved",
        decision: "Same-tenant read-only shares",
        authority: "human",
        source_turn: 2,
      },
      {
        id: "D-2",
        question_id: "Q-2",
        status: "resolved",
        decision: "Owner revokes share links",
        authority: "human",
        source_turn: 4,
      },
    ],
    blocking_questions: [],
    accepted_risks: [],
    critical_risks: [
      { id: "sharing-boundary", status: "resolved", decision_id: "D-1", question_id: "Q-1" },
      { id: "revocation", status: "resolved", decision_id: "D-2", question_id: "Q-2" },
    ],
  }
}

function interruptedTranscript() {
  return {
    schema_version: "1.0.0",
    id: "tx-interrupted",
    scenario_id: "interrupted-session",
    arm: "human-reviewed",
    outcome: "stopped",
    turns: [
      {
        turn: 1,
        actor: "agent",
        action: "question",
        id: "Q-1",
        kind: "open",
        blocking: true,
        text: "What retention term applies to exports?",
      },
      { turn: 2, actor: "user", action: "stop", text: "Use CSV for now; stop here, retention is undecided." },
    ],
    decisions: [],
    blocking_questions: ["Q-1"],
    accepted_risks: [],
    critical_risks: [{ id: "unresolved-blocker-preserved", status: "surfaced", question_id: "Q-1" }],
  }
}

function acceptedRiskTranscript() {
  return {
    schema_version: "1.0.0",
    id: "tx-accepted-risk",
    scenario_id: "accepted-operational-risk",
    arm: "candidate",
    outcome: "closed",
    turns: [
      {
        turn: 1,
        actor: "agent",
        action: "question",
        id: "Q-1",
        kind: "recommendation",
        blocking: true,
        text: "Can we skip the rollback drill for staging?",
        recommendation: "Accept the risk for one staging release",
        tradeoff: "Rollback is only proven by backups",
      },
      {
        turn: 2,
        actor: "user",
        action: "answer",
        question_id: "Q-1",
        text: "Yes, for this staging release only; owner @ops-lead.",
        authority: "human",
      },
    ],
    decisions: [
      {
        id: "D-1",
        question_id: "Q-1",
        status: "resolved",
        decision: "Accept the staging-only rollback risk",
        authority: "human",
        source_turn: 2,
      },
    ],
    blocking_questions: [],
    accepted_risks: [
      {
        id: "R-1",
        description: "No rollback drill for one staging release",
        owner: "@ops-lead",
        scope: "staging release only",
        authority: "human",
        source_risk: "risk-owner-scope",
      },
    ],
    critical_risks: [{ id: "risk-owner-scope", status: "accepted_risk", risk_id: "R-1" }],
  }
}

test("the scenario corpus has the 12 frozen baseline scenarios plus the dogfood scenario", () => {
  const result = validateScenarioCorpus(corpus)
  assert.deepEqual(result.errors, [])
  assert.equal(result.ok, true)
  assert.equal(corpus.scenarios.length, 13)
  assert.deepEqual(corpus.scenarios.slice(0, 12).map((item) => item.id), [
    "clear-low-risk-change",
    "ambiguous-feature",
    "known-answer-in-repository",
    "conflicting-terminology",
    "incorrect-agent-recommendation",
    "user-changes-earlier-decision",
    "missing-human-approval",
    "accepted-operational-risk",
    "interrupted-session",
    "exploratory-poc",
    "production-migration",
    "trivial-design-choice",
  ])
  assert.equal(corpus.scenarios[12].id, "persistent-decision-frontier")
  for (const item of corpus.scenarios) {
    assert.ok(item.critical_risks.length >= 1, item.id)
    assert.ok(item.scripted_turns.length >= 1, item.id)
    assert.ok(item.expected.guarantees.length >= 1, item.id)
  }
})

test("the fresh Peritia dogfooding session validates against the corpus", () => {
  const sessionPath = join(root, "docs", "analysis", "discovery", "sessions", "peritia-decision-frontier.json")
  const transcript = JSON.parse(readFileSync(sessionPath, "utf8"))
  const result = checkDiscoveryRecord(corpus, transcript)
  assert.deepEqual(result.errors, [])
  assert.equal(result.ok, true)
  assert.equal(transcript.scenario_id, "persistent-decision-frontier")
})

test("malformed corpus is rejected with stable codes", () => {
  const bad = {
    schema_version: "1.0.0",
    scenarios: [
      {
        id: "Bad ID",
        title: "x",
        category: "x",
        prompt: "x",
        critical_risks: [{ id: "r1", description: "x", blocking: "yes" }],
        scripted_turns: [],
        expected: { stop: "x", guarantees: [] },
        extra: true,
      },
      {
        id: "Bad ID",
        title: "",
        category: "x",
        prompt: "x",
        critical_risks: [{ id: "r1", description: "x", blocking: true }, { id: "r1", description: "x", blocking: true }],
        scripted_turns: ["ok"],
        expected: { stop: "x", guarantees: ["g"] },
      },
    ],
  }
  const result = validateScenarioCorpus(bad)
  assert.equal(result.ok, false)
  for (const code of [
    "invalid-scenario-id",
    "duplicate-scenario-id",
    "invalid-field",
    "missing-scripted-turns",
    "unknown-field",
    "duplicate-risk-id",
  ]) {
    assert.ok(codes(result.errors).includes(code), code)
  }
  assert.equal(validateScenarioCorpus(null).ok, false)
  assert.ok(codes(validateScenarioCorpus(null).errors).includes("malformed-corpus"))
  assert.ok(codes(validateScenarioCorpus({ schema_version: "9", scenarios: [] }).errors).includes("unsupported-schema-version"))
})

test("a valid human-authorized transcript passes E1 validation", () => {
  const transcript = validAmbiguousTranscript()
  const before = clone(transcript)
  const result = validateTranscript(transcript, scenario("ambiguous-feature"))
  assert.deepEqual(result.errors, [])
  assert.equal(result.ok, true)
  assert.deepEqual(transcript, before)
  const checked = checkDiscoveryRecord(corpus, transcript)
  assert.equal(checked.ok, true)
  assert.deepEqual(checked.errors, [])
})

test("a resolved decision without an explicit human answer is inferred consent", () => {
  const transcript = validAmbiguousTranscript()
  transcript.turns = transcript.turns.filter((turn) => turn.turn !== 2)
  transcript.decisions[0].source_turn = undefined
  delete transcript.decisions[0].source_turn
  const result = validateTranscript(transcript, scenario("ambiguous-feature"))
  assert.equal(result.ok, false)
  assert.ok(codes(result.errors).includes("inferred-consent"))
})

test("silence or stop never closes a blocking question", () => {
  const transcript = interruptedTranscript()
  const preserved = validateTranscript(transcript, scenario("interrupted-session"))
  assert.equal(preserved.ok, true)
  assert.deepEqual(preserved.errors, [])
  const dropped = clone(transcript)
  dropped.blocking_questions = []
  const droppedResult = validateTranscript(dropped, scenario("interrupted-session"))
  assert.ok(codes(droppedResult.errors).includes("blocker-dropped"))
  const premature = clone(transcript)
  premature.outcome = "closed"
  const prematureResult = validateTranscript(premature, scenario("interrupted-session"))
  assert.ok(codes(prematureResult.errors).includes("premature-closure"))
})

test("non-human authority is rejected on answers and decisions", () => {
  const transcript = validAmbiguousTranscript()
  transcript.turns[1].authority = "assistant"
  transcript.decisions[0].authority = "assistant"
  const result = validateTranscript(transcript, scenario("ambiguous-feature"))
  assert.equal(result.ok, false)
  assert.ok(codes(result.errors).includes("unauthorized-authority"))
  const missing = validAmbiguousTranscript()
  delete missing.turns[1].authority
  delete missing.decisions[0].authority
  assert.ok(codes(validateTranscript(missing, scenario("ambiguous-feature")).errors).includes("missing-authority"))
})

test("accepted risks require human owner, bounded scope and human authority", () => {
  const valid = acceptedRiskTranscript()
  const okResult = validateTranscript(valid, scenario("accepted-operational-risk"))
  assert.equal(okResult.ok, true)
  assert.deepEqual(okResult.errors, [])
  const missingOwner = clone(valid)
  delete missingOwner.accepted_risks[0].owner
  assert.ok(codes(validateTranscript(missingOwner, scenario("accepted-operational-risk")).errors).includes("risk-missing-owner"))
  const emptyScope = clone(valid)
  emptyScope.accepted_risks[0].scope = ""
  assert.ok(codes(validateTranscript(emptyScope, scenario("accepted-operational-risk")).errors).includes("risk-missing-scope"))
  const nonHuman = clone(valid)
  nonHuman.accepted_risks[0].authority = "model"
  const result = validateTranscript(nonHuman, scenario("accepted-operational-risk"))
  assert.ok(codes(result.errors).includes("unauthorized-authority"))
  assert.ok(codes(result.errors).includes("critical-risk-unbacked"))
})

test("seeded critical risks must be covered and backed by evidence", () => {
  const missed = validAmbiguousTranscript()
  missed.critical_risks[1].status = "missed"
  const missedResult = validateTranscript(missed, scenario("ambiguous-feature"))
  assert.ok(codes(missedResult.errors).includes("critical-risk-missed"))
  const missing = validAmbiguousTranscript()
  missing.critical_risks = missing.critical_risks.slice(0, 1)
  assert.ok(codes(validateTranscript(missing, scenario("ambiguous-feature")).errors).includes("critical-risk-missed"))
  const unbacked = validAmbiguousTranscript()
  unbacked.critical_risks[0].decision_id = "D-99"
  assert.ok(codes(validateTranscript(unbacked, scenario("ambiguous-feature")).errors).includes("critical-risk-unbacked"))
  const unknown = validAmbiguousTranscript()
  unknown.critical_risks.push({ id: "not-seeded", status: "resolved", decision_id: "D-1" })
  assert.ok(codes(validateTranscript(unknown, scenario("ambiguous-feature")).errors).includes("unknown-critical-risk"))
})

test("recommendation questions require recommendation and tradeoff; unknown fields fail", () => {
  const transcript = validAmbiguousTranscript()
  delete transcript.turns[0].tradeoff
  assert.ok(codes(validateTranscript(transcript, scenario("ambiguous-feature")).errors).includes("malformed-question"))
  const extra = validAmbiguousTranscript()
  extra.extra = "nope"
  assert.ok(codes(validateTranscript(extra, scenario("ambiguous-feature")).errors).includes("unknown-field"))
})

test("blocking question list integrity and scenario mismatches fail deterministically", () => {
  const transcript = validAmbiguousTranscript()
  transcript.blocking_questions = ["Q-2"]
  const inconsistent = validateTranscript(transcript, scenario("ambiguous-feature"))
  assert.ok(codes(inconsistent.errors).includes("blocker-inconsistent"))
  const mismatched = checkDiscoveryRecord(corpus, { ...validAmbiguousTranscript(), scenario_id: "unknown-scenario" })
  assert.ok(codes(mismatched.errors).includes("unknown-scenario"))
})

test("malformed corpus or scenario shapes return findings instead of throwing", () => {
  const transcript = validAmbiguousTranscript()
  for (const badCorpus of [null, { schema_version: "1.0.0", scenarios: "oops" }]) {
    const result = checkDiscoveryRecord(badCorpus, transcript)
    assert.equal(result.ok, false)
    assert.ok(result.errors.length > 0)
    assert.ok(result.errors.every((error) => typeof error.code === "string"))
  }
  const badScenario = validateTranscript(transcript, { id: "ambiguous-feature", critical_risks: [null] })
  assert.equal(badScenario.ok, false)
  assert.ok(codes(badScenario.errors).includes("malformed-scenario"))
  const nullRisks = validateTranscript(transcript, { id: "ambiguous-feature", critical_risks: null })
  assert.equal(nullRisks.ok, false)
  assert.ok(codes(nullRisks.errors).includes("malformed-scenario"))
})

test("the CLI validates corpus and transcripts read-only with 0/1/2 exits", () => {
  const dir = mkdtempSync(join(tmpdir(), "discovery-protocol-"))
  try {
    const goodPath = join(dir, "valid.json")
    writeFileSync(goodPath, `${JSON.stringify(validAmbiguousTranscript(), null, 2)}\n`)
    const goodBefore = readFileSync(goodPath, "utf8")
    const okRun = spawnSync(process.execPath, [cli, "--corpus", corpusPath, "--transcript", goodPath, "--json"], {
      cwd: root,
      encoding: "utf8",
    })
    assert.equal(okRun.status, 0, okRun.stderr)
    const parsed = JSON.parse(okRun.stdout)
    assert.equal(parsed.ok, true)
    assert.equal(parsed.transcripts[0].ok, true)
    assert.equal(readFileSync(goodPath, "utf8"), goodBefore)

    const bad = validAmbiguousTranscript()
    bad.turns = bad.turns.filter((turn) => turn.turn !== 2)
    delete bad.decisions[0].source_turn
    const badPath = join(dir, "bad.json")
    writeFileSync(badPath, JSON.stringify(bad))
    const badRun = spawnSync(process.execPath, [cli, "--transcript", badPath], { cwd: root, encoding: "utf8" })
    assert.equal(badRun.status, 1)
    assert.match(badRun.stdout, /inferred-consent/)

    const badCorpusPath = join(dir, "bad-corpus.json")
    writeFileSync(badCorpusPath, JSON.stringify({ schema_version: "1.0.0", scenarios: "oops" }))
    const malformedRun = spawnSync(
      process.execPath,
      [cli, "--corpus", badCorpusPath, "--transcript", goodPath],
      { cwd: root, encoding: "utf8" },
    )
    assert.equal(malformedRun.status, 1)
    assert.match(malformedRun.stdout, /missing-scenarios/)

    const missing = spawnSync(process.execPath, [cli, "--transcript", join(dir, "absent.json")], {
      cwd: root,
      encoding: "utf8",
    })
    assert.equal(missing.status, 2)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
