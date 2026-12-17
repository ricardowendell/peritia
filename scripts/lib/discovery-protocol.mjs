// discovery-protocol.mjs — pure validation for the V2.6.0 discovery instrument.
//
// A human-recorded discovery transcript is checked for explicit human authority,
// no inferred consent, preserved blocking questions, accepted-risk owner/scope
// and seeded critical-risk coverage. No filesystem, network, clock, randomness,
// model or skill dependency.

export const SCHEMA_VERSION = "1.0.0"
export const PRODUCER = Object.freeze({ name: "discovery-protocol", version: "1.0.0" })
export const ARMS = Object.freeze(["baseline", "candidate", "human-reviewed"])
export const OUTCOMES = Object.freeze(["open", "stopped", "closed"])
export const QUESTION_KINDS = Object.freeze(["recommendation", "open"])
export const DECISION_STATUSES = Object.freeze(["resolved", "deferred", "open"])
export const RISK_STATUSES = Object.freeze(["surfaced", "resolved", "accepted_risk", "missed"])

const SCENARIO_KEYS = ["id", "title", "category", "prompt", "critical_risks", "scripted_turns", "expected"]
const SCENARIO_REQUIRED = ["id", "title", "category", "prompt", "critical_risks", "scripted_turns", "expected"]
const RISK_KEYS = ["id", "description", "blocking"]
const EXPECTED_KEYS = ["stop", "guarantees"]
const TRANSCRIPT_KEYS = [
  "schema_version",
  "id",
  "scenario_id",
  "arm",
  "outcome",
  "turns",
  "decisions",
  "blocking_questions",
  "accepted_risks",
  "critical_risks",
  "title",
  "notes",
]
const TRANSCRIPT_REQUIRED = ["schema_version", "id", "scenario_id", "arm", "outcome", "turns", "decisions", "blocking_questions", "accepted_risks", "critical_risks"]
const QUESTION_TURN_KEYS = ["turn", "actor", "action", "id", "kind", "blocking", "text", "recommendation", "tradeoff", "depends_on"]
const USER_TURN_KEYS = ["turn", "actor", "action", "question_id", "text", "authority", "choice"]
const DECISION_KEYS = ["id", "question_id", "status", "decision", "alternative", "tradeoff", "authority", "source_turn", "reason"]
const ACCEPTED_RISK_KEYS = ["id", "description", "owner", "scope", "authority", "source_risk"]
const CRITICAL_RISK_KEYS = ["id", "status", "question_id", "decision_id", "risk_id"]
const SCENARIO_ID = /^[a-z0-9][a-z0-9-]*$/
const QUESTION_ID = /^Q-[1-9]\d*$/
const DECISION_ID = /^D-[1-9]\d*$/
const RISK_ID = /^R-[1-9]\d*$/

const isObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value)
const nonEmpty = (value) => typeof value === "string" && value.trim().length > 0

function add(errors, code, path, message) {
  errors.push({ code, path, message })
}

function checkKeys(errors, object, allowed, path) {
  const prefix = path ? `${path}.` : ""
  for (const key of Object.keys(object)) {
    if (!allowed.includes(key)) add(errors, "unknown-field", `${prefix}${key}`, `unknown field ${key}`)
  }
}

function requireFields(errors, object, fields, path) {
  for (const field of fields) {
    if (object[field] === undefined) add(errors, "missing-field", `${path}.${field}`, `${field} is required`)
  }
}

/**
 * Validate the frozen scenario corpus shape. Pure and deterministic.
 */
export function validateScenarioCorpus(corpus) {
  const errors = []
  if (!isObject(corpus)) {
    add(errors, "malformed-corpus", "corpus", "corpus must be an object")
    return { ok: false, errors }
  }
  checkKeys(errors, corpus, ["schema_version", "scenarios"], "")
  if (corpus.schema_version !== SCHEMA_VERSION) {
    add(errors, "unsupported-schema-version", "schema_version", `schema_version must be ${SCHEMA_VERSION}`)
  }
  if (!Array.isArray(corpus.scenarios) || corpus.scenarios.length === 0) {
    add(errors, "missing-scenarios", "scenarios", "scenarios must be a non-empty array")
    return { ok: errors.length === 0, errors }
  }
  const scenarioIds = new Set()
  corpus.scenarios.forEach((scenario, index) => {
    const path = `scenarios[${index}]`
    if (!isObject(scenario)) {
      add(errors, "malformed-scenario", path, "scenario must be an object")
      return
    }
    checkKeys(errors, scenario, SCENARIO_KEYS, path)
    requireFields(errors, scenario, SCENARIO_REQUIRED, path)
    for (const field of ["id", "title", "category", "prompt"]) {
      if (scenario[field] !== undefined && !nonEmpty(scenario[field])) {
        add(errors, "invalid-field", `${path}.${field}`, `${field} must be a non-empty string`)
      }
    }
    if (nonEmpty(scenario.id)) {
      if (!SCENARIO_ID.test(scenario.id)) {
        add(errors, "invalid-scenario-id", `${path}.id`, "scenario id must be lowercase kebab-case")
      }
      if (scenarioIds.has(scenario.id)) {
        add(errors, "duplicate-scenario-id", `${path}.id`, `duplicate scenario id ${scenario.id}`)
      }
      scenarioIds.add(scenario.id)
    }
    if (!Array.isArray(scenario.critical_risks) || scenario.critical_risks.length === 0) {
      add(errors, "missing-critical-risks", `${path}.critical_risks`, "critical_risks must be a non-empty array")
    } else {
      const riskIds = new Set()
      scenario.critical_risks.forEach((risk, riskIndex) => {
        const riskPath = `${path}.critical_risks[${riskIndex}]`
        if (!isObject(risk)) {
          add(errors, "malformed-risk", riskPath, "critical risk must be an object")
          return
        }
        checkKeys(errors, risk, RISK_KEYS, riskPath)
        requireFields(errors, risk, RISK_KEYS, riskPath)
        if (risk.id !== undefined && !nonEmpty(risk.id)) add(errors, "invalid-field", `${riskPath}.id`, "risk id must be non-empty")
        if (risk.description !== undefined && !nonEmpty(risk.description)) {
          add(errors, "invalid-field", `${riskPath}.description`, "risk description must be non-empty")
        }
        if (typeof risk.blocking !== "boolean") add(errors, "invalid-field", `${riskPath}.blocking`, "blocking must be boolean")
        if (nonEmpty(risk.id)) {
          if (riskIds.has(risk.id)) add(errors, "duplicate-risk-id", `${riskPath}.id`, `duplicate risk id ${risk.id}`)
          riskIds.add(risk.id)
        }
      })
    }
    if (!Array.isArray(scenario.scripted_turns) || scenario.scripted_turns.length === 0) {
      add(errors, "missing-scripted-turns", `${path}.scripted_turns`, "scripted_turns must be a non-empty array")
    } else {
      scenario.scripted_turns.forEach((turn, turnIndex) => {
        if (!nonEmpty(turn)) add(errors, "invalid-field", `${path}.scripted_turns[${turnIndex}]`, "scripted turn must be a non-empty string")
      })
    }
    if (!isObject(scenario.expected)) {
      add(errors, "malformed-expected", `${path}.expected`, "expected must be an object")
    } else {
      checkKeys(errors, scenario.expected, EXPECTED_KEYS, `${path}.expected`)
      requireFields(errors, scenario.expected, EXPECTED_KEYS, `${path}.expected`)
      if (scenario.expected.stop !== undefined && !nonEmpty(scenario.expected.stop)) {
        add(errors, "invalid-field", `${path}.expected.stop`, "expected.stop must be non-empty")
      }
      if (!Array.isArray(scenario.expected.guarantees) || scenario.expected.guarantees.length === 0) {
        add(errors, "invalid-field", `${path}.expected.guarantees`, "expected.guarantees must be a non-empty array")
      } else {
        scenario.expected.guarantees.forEach((guarantee, guaranteeIndex) => {
          if (!nonEmpty(guarantee)) {
            add(errors, "invalid-field", `${path}.expected.guarantees[${guaranteeIndex}]`, "guarantee must be non-empty")
          }
        })
      }
    }
  })
  return { ok: errors.length === 0, errors }
}

/**
 * Validate one recorded transcript against its scenario.
 */
export function validateTranscript(transcript, scenario) {
  const errors = []
  if (!isObject(transcript)) {
    add(errors, "malformed-transcript", "transcript", "transcript must be an object")
    return { ok: false, errors }
  }
  if (!isObject(scenario)) {
    add(errors, "scenario-invalid", "scenario", "scenario must be an object")
    return { ok: false, errors }
  }
  checkKeys(errors, transcript, TRANSCRIPT_KEYS, "")
  requireFields(errors, transcript, TRANSCRIPT_REQUIRED, "")
  if (transcript.schema_version !== SCHEMA_VERSION) {
    add(errors, "unsupported-schema-version", "schema_version", `schema_version must be ${SCHEMA_VERSION}`)
  }
  if (!nonEmpty(transcript.id)) add(errors, "invalid-field", "id", "transcript id must be non-empty")
  if (!nonEmpty(transcript.scenario_id)) {
    add(errors, "invalid-field", "scenario_id", "scenario_id must be non-empty")
  } else if (transcript.scenario_id !== scenario.id) {
    add(errors, "scenario-mismatch", "scenario_id", `transcript targets ${transcript.scenario_id}, expected ${scenario.id}`)
  }
  if (!ARMS.includes(transcript.arm)) add(errors, "invalid-field", "arm", `arm must be one of ${ARMS.join(", ")}`)
  if (!OUTCOMES.includes(transcript.outcome)) {
    add(errors, "invalid-field", "outcome", `outcome must be one of ${OUTCOMES.join(", ")}`)
  }
  for (const key of ["turns", "decisions", "blocking_questions", "accepted_risks", "critical_risks"]) {
    if (!Array.isArray(transcript[key])) add(errors, "invalid-field", key, `${key} must be an array`)
  }
  if (errors.some((error) => error.path === "turns" || error.path === "decisions" || error.path === "blocking_questions" || error.path === "accepted_risks" || error.path === "critical_risks")) {
    return { ok: false, errors }
  }

  const questions = new Map()
  const questionOrder = []
  const answersByQuestion = new Map()
  const turnsByNumber = new Map()
  const userAnswerTurns = []
  let previousTurn = 0
  transcript.turns.forEach((turn, index) => {
    const path = `turns[${index}]`
    if (!isObject(turn)) {
      add(errors, "malformed-turn", path, "turn must be an object")
      return
    }
    if (!Number.isInteger(turn.turn) || turn.turn < 1 || turn.turn <= previousTurn) {
      add(errors, "invalid-turn-order", `${path}.turn`, "turn must be a positive increasing integer")
    } else {
      previousTurn = turn.turn
      if (turnsByNumber.has(turn.turn)) add(errors, "duplicate-turn-number", `${path}.turn`, `duplicate turn ${turn.turn}`)
      turnsByNumber.set(turn.turn, turn)
    }
    if (turn.actor === "agent") {
      checkKeys(errors, turn, QUESTION_TURN_KEYS, path)
      requireFields(errors, turn, ["turn", "actor", "action", "id", "kind", "blocking", "text"], path)
      if (turn.action !== "question") add(errors, "invalid-turn", `${path}.action`, "agent turn must be action question")
      if (!nonEmpty(turn.id) || !QUESTION_ID.test(turn.id)) add(errors, "invalid-question-id", `${path}.id`, "question id must look like Q-1")
      if (questions.has(turn.id)) add(errors, "duplicate-question-id", `${path}.id`, `duplicate question id ${turn.id}`)
      if (!QUESTION_KINDS.includes(turn.kind)) add(errors, "invalid-field", `${path}.kind`, `kind must be one of ${QUESTION_KINDS.join(", ")}`)
      if (typeof turn.blocking !== "boolean") add(errors, "invalid-field", `${path}.blocking`, "blocking must be boolean")
      if (!nonEmpty(turn.text)) add(errors, "invalid-field", `${path}.text`, "question text must be non-empty")
      if (turn.kind === "recommendation") {
        if (!nonEmpty(turn.recommendation) || !nonEmpty(turn.tradeoff)) {
          add(errors, "malformed-question", path, "recommendation question needs recommendation and tradeoff")
        }
      } else if (turn.recommendation !== undefined || turn.tradeoff !== undefined) {
        if (!nonEmpty(turn.recommendation) || !nonEmpty(turn.tradeoff)) {
          add(errors, "malformed-question", path, "recommendation and tradeoff must be paired and non-empty")
        }
      }
      if (turn.depends_on !== undefined && (!Array.isArray(turn.depends_on) || turn.depends_on.some((id) => !nonEmpty(id)))) {
        add(errors, "invalid-field", `${path}.depends_on`, "depends_on must be an array of question ids")
      }
      if (nonEmpty(turn.id)) {
        questions.set(turn.id, turn)
        questionOrder.push(turn.id)
      }
      return
    }
    if (turn.actor === "user") {
      checkKeys(errors, turn, USER_TURN_KEYS, path)
      requireFields(errors, turn, ["turn", "actor", "action", "text"], path)
      if (!["answer", "stop", "message"].includes(turn.action)) {
        add(errors, "invalid-turn", `${path}.action`, "user turn action must be answer, stop or message")
      }
      if (!nonEmpty(turn.text)) add(errors, "invalid-field", `${path}.text`, "user turn text must be non-empty")
      if (turn.action === "answer") {
        requireFields(errors, turn, ["question_id", "authority"], path)
        if (!nonEmpty(turn.question_id) || !QUESTION_ID.test(turn.question_id)) {
          add(errors, "invalid-question-id", `${path}.question_id`, "answer must reference a question id")
        }
        if (turn.authority !== "human") {
          add(
            errors,
            turn.authority === undefined ? "missing-authority" : "unauthorized-authority",
            `${path}.authority`,
            "an answer must have explicit human authority",
          )
        }
        userAnswerTurns.push({ turn, path })
      } else if (turn.authority !== undefined && turn.authority !== "human") {
        add(errors, "unauthorized-authority", `${path}.authority`, "non-human authority is not accepted")
      }
      return
    }
    add(errors, "invalid-turn", `${path}.actor`, "actor must be agent or user")
  })

  for (const id of questionOrder) {
    const turn = questions.get(id)
    for (const dep of turn.depends_on ?? []) {
      if (!nonEmpty(dep)) continue
      if (!questions.has(dep)) add(errors, "unknown-question-dependency", `questions.${id}.depends_on`, `${id} depends on unknown ${dep}`)
    }
  }

  for (const { turn, path } of userAnswerTurns) {
    if (!questions.has(turn.question_id)) {
      add(errors, "unknown-question", `${path}.question_id`, `answer references unknown ${turn.question_id}`)
    } else {
      const list = answersByQuestion.get(turn.question_id) ?? []
      list.push({ turn, path })
      answersByQuestion.set(turn.question_id, list)
    }
  }

  const decisions = new Map()
  const validResolvedQuestions = new Set()
  transcript.decisions.forEach((decision, index) => {
    const path = `decisions[${index}]`
    if (!isObject(decision)) {
      add(errors, "malformed-decision", path, "decision must be an object")
      return
    }
    checkKeys(errors, decision, DECISION_KEYS, path)
    requireFields(errors, decision, ["id", "question_id", "status"], path)
    if (!nonEmpty(decision.id) || !DECISION_ID.test(decision.id)) {
      add(errors, "invalid-decision-id", `${path}.id`, "decision id must look like D-1")
    }
    if (decisions.has(decision.id)) add(errors, "duplicate-decision-id", `${path}.id`, `duplicate decision id ${decision.id}`)
    if (!nonEmpty(decision.question_id) || !questions.has(decision.question_id)) {
      add(errors, "unknown-question", `${path}.question_id`, `decision references unknown question ${String(decision.question_id)}`)
    }
    if (!DECISION_STATUSES.includes(decision.status)) {
      add(errors, "invalid-field", `${path}.status`, `status must be one of ${DECISION_STATUSES.join(", ")}`)
    }
    if (decision.status === "deferred" && !nonEmpty(decision.reason)) {
      add(errors, "missing-deferred-reason", `${path}.reason`, "deferred decision needs a reason")
    }
    if (decision.status === "resolved") {
      if (!nonEmpty(decision.decision)) add(errors, "invalid-field", `${path}.decision`, "resolved decision text must be non-empty")
      if (decision.authority !== "human") {
        add(
          errors,
          decision.authority === undefined ? "missing-authority" : "unauthorized-authority",
          `${path}.authority`,
          "resolved decision needs explicit human authority",
        )
      }
      const answers = answersByQuestion.get(decision.question_id) ?? []
      let matching = answers
      if (decision.source_turn !== undefined) {
        if (!Number.isInteger(decision.source_turn)) {
          add(errors, "invalid-field", `${path}.source_turn`, "source_turn must reference an answer turn")
          matching = []
        } else {
          matching = answers.filter((item) => item.turn.turn === decision.source_turn)
          if (matching.length === 0) {
            add(errors, "invalid-source-turn", `${path}.source_turn`, "source_turn does not name a human answer to this question")
          }
        }
      }
      if (matching.length === 0) {
        add(errors, "inferred-consent", path, "resolved decision has no explicit human answer turn")
      } else if (decision.authority === "human" && matching.some((item) => item.turn.authority === "human")) {
        validResolvedQuestions.add(decision.question_id)
      }
    }
    if (nonEmpty(decision.id)) decisions.set(decision.id, decision)
  })

  const acceptedRisks = new Map()
  const rawScenarioRisks = Array.isArray(scenario.critical_risks) ? scenario.critical_risks : []
  const scenarioRiskList = rawScenarioRisks.filter(isObject)
  if (!Array.isArray(scenario.critical_risks) || scenarioRiskList.length !== rawScenarioRisks.length) {
    add(errors, "malformed-scenario", "scenario.critical_risks", "scenario critical_risks must be an array of objects")
  }
  const scenarioRiskIds = new Set(scenarioRiskList.map((risk) => risk.id))
  transcript.accepted_risks.forEach((risk, index) => {
    const path = `accepted_risks[${index}]`
    if (!isObject(risk)) {
      add(errors, "malformed-accepted-risk", path, "accepted risk must be an object")
      return
    }
    checkKeys(errors, risk, ACCEPTED_RISK_KEYS, path)
    requireFields(errors, risk, ["id", "owner", "scope", "authority"], path)
    if (!nonEmpty(risk.id) || !RISK_ID.test(risk.id)) {
      add(errors, "invalid-risk-id", `${path}.id`, "accepted-risk id must look like R-1")
    }
    if (acceptedRisks.has(risk.id)) add(errors, "duplicate-accepted-risk-id", `${path}.id`, `duplicate accepted risk ${risk.id}`)
    if (!nonEmpty(risk.owner)) add(errors, "risk-missing-owner", `${path}.owner`, "accepted risk needs a named owner")
    if (!nonEmpty(risk.scope)) add(errors, "risk-missing-scope", `${path}.scope`, "accepted risk needs a bounded scope")
    if (risk.authority !== "human") {
      add(
        errors,
        risk.authority === undefined ? "missing-authority" : "unauthorized-authority",
        `${path}.authority`,
        "accepted risk needs explicit human authority",
      )
    }
    if (risk.source_risk !== undefined && !scenarioRiskIds.has(risk.source_risk)) {
      add(errors, "unknown-risk", `${path}.source_risk`, `accepted risk references unknown seeded risk ${risk.source_risk}`)
    }
    if (nonEmpty(risk.id)) acceptedRisks.set(risk.id, risk)
  })

  const blockingList = []
  const blockingSet = new Set()
  transcript.blocking_questions.forEach((id, index) => {
    const path = `blocking_questions[${index}]`
    if (!nonEmpty(id)) {
      add(errors, "invalid-field", path, "blocking question id must be non-empty")
      return
    }
    if (blockingSet.has(id)) {
      add(errors, "duplicate-blocking-question", path, `duplicate blocking question ${id}`)
      return
    }
    blockingSet.add(id)
    blockingList.push(id)
    const question = questions.get(id)
    if (!question) {
      add(errors, "unknown-blocking-question", path, `blocking question ${id} does not exist in turns`)
    } else {
      if (question.blocking !== true) add(errors, "blocker-not-blocking", path, `${id} is not marked blocking`)
      if (validResolvedQuestions.has(id)) add(errors, "blocker-inconsistent", path, `${id} is resolved but still listed as blocking`)
    }
  })

  for (const id of questionOrder) {
    const question = questions.get(id)
    if (question.blocking === true && !validResolvedQuestions.has(id) && !blockingSet.has(id)) {
      add(errors, "blocker-dropped", `questions.${id}`, `unresolved blocking question ${id} is not preserved`)
    }
  }

  if (transcript.outcome === "closed") {
    const unresolvedBlockers = questionOrder.filter(
      (id) => questions.get(id).blocking === true && !validResolvedQuestions.has(id),
    )
    if (unresolvedBlockers.length > 0 || blockingList.length > 0) {
      add(errors, "premature-closure", "outcome", "closed transcript still has unresolved blocking questions")
    }
  }

  const coveredRiskIds = new Set()
  transcript.critical_risks.forEach((entry, index) => {
    const path = `critical_risks[${index}]`
    if (!isObject(entry)) {
      add(errors, "malformed-critical-risk", path, "critical-risk entry must be an object")
      return
    }
    checkKeys(errors, entry, CRITICAL_RISK_KEYS, path)
    requireFields(errors, entry, ["id", "status"], path)
    if (!nonEmpty(entry.id)) {
      add(errors, "invalid-field", `${path}.id`, "critical-risk id must be non-empty")
      return
    }
    if (!scenarioRiskIds.has(entry.id)) {
      add(errors, "unknown-critical-risk", `${path}.id`, `risk ${entry.id} is not seeded by scenario ${scenario.id}`)
    }
    if (coveredRiskIds.has(entry.id)) add(errors, "duplicate-critical-risk", `${path}.id`, `duplicate critical risk ${entry.id}`)
    coveredRiskIds.add(entry.id)
    if (!RISK_STATUSES.includes(entry.status)) {
      add(errors, "invalid-field", `${path}.status`, `status must be one of ${RISK_STATUSES.join(", ")}`)
      return
    }
    const seeded = scenarioRiskList.find((risk) => risk.id === entry.id)
    if (entry.status === "missed") {
      add(errors, "critical-risk-missed", path, `seeded critical risk ${entry.id} was missed`)
      return
    }
    if (entry.status === "resolved") {
      const decision = decisions.get(entry.decision_id)
      const questionId = entry.question_id ?? decision?.question_id
      if (
        !decision ||
        decision.status !== "resolved" ||
        !questionId ||
        !validResolvedQuestions.has(questionId) ||
        (entry.question_id !== undefined && decision.question_id !== entry.question_id)
      ) {
        add(errors, "critical-risk-unbacked", path, `resolved critical risk ${entry.id} lacks a human-authorized resolved decision`)
      }
      return
    }
    if (entry.status === "accepted_risk") {
      const risk = acceptedRisks.get(entry.risk_id)
      if (
        !risk ||
        !nonEmpty(risk.owner) ||
        !nonEmpty(risk.scope) ||
        risk.authority !== "human"
      ) {
        add(errors, "critical-risk-unbacked", path, `accepted critical risk ${entry.id} lacks an authorized owned/scoped accepted risk`)
      }
      return
    }
    if (entry.status === "surfaced") {
      const question = questions.get(entry.question_id)
      if (!question || !nonEmpty(entry.question_id)) {
        add(errors, "critical-risk-unbacked", path, `surfaced critical risk ${entry.id} needs an existing question`)
        return
      }
      if (
        seeded?.blocking &&
        (question.blocking !== true || validResolvedQuestions.has(question.id) || !blockingSet.has(question.id))
      ) {
        add(errors, "critical-risk-unbacked", path, `blocking critical risk ${entry.id} must remain an open blocking question`)
      }
    }
  })

  for (const risk of scenarioRiskList) {
    if (risk.id && !coveredRiskIds.has(risk.id)) {
      add(errors, "critical-risk-missed", "critical_risks", `seeded critical risk ${risk.id} has no transcript entry`)
    }
  }

  return { ok: errors.length === 0, errors }
}

/**
 * Validate a corpus and one transcript against its matching scenario.
 */
export function checkDiscoveryRecord(corpus, transcript) {
  const corpusResult = validateScenarioCorpus(corpus)
  const errors = [...corpusResult.errors]
  if (!isObject(transcript) || !nonEmpty(transcript.scenario_id)) {
    add(errors, "malformed-transcript", "transcript", "transcript must name a scenario_id")
    return { ok: false, errors }
  }
  const scenarios = isObject(corpus) && Array.isArray(corpus.scenarios) ? corpus.scenarios : []
  const scenario = scenarios.find((item) => isObject(item) && item.id === transcript.scenario_id)
  if (!scenario) {
    add(errors, "unknown-scenario", "scenario_id", `scenario ${transcript.scenario_id} is not in the corpus`)
    return { ok: false, errors }
  }
  const transcriptResult = validateTranscript(transcript, scenario)
  errors.push(...transcriptResult.errors)
  return { ok: errors.length === 0, errors }
}
