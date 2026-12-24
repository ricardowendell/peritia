// decision-frontier-typed.test.mjs — model-free differential, parity, purity
// and drift evidence for the SPEC-0234 strict TypeScript DecisionFrontier
// extraction.
//
// Every validation, projection, readiness bridge, renderer, malformed, edge
// and throw oracle below was captured from the pre-extraction
// scripts/lib/decision-frontier.mjs at base commit
// 974ad02faad5531d22e1ab0fe3f93f56914ff19c (file SHA-256
// ea5280409600e82e5d668cbd141488d43d18873c3a6cef92372198d5cc95197b) before
// the typed owner existed. The embedded oracle is compared against both the
// unchanged compatibility wrapper and the strict TypeScript owner over all 25
// frozen validation, 4 projection and 6 readiness cases plus 107 edge,
// malformed, throw and renderer cases. Frozen fixture, existing test, CLI and
// shared contract hashes are pinned below. No model, network, paid draw or
// repository write happens.

import test from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { spawnSync } from "node:child_process"
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
const wrapper = await import("./decision-frontier.mjs")
const typed = await import("../../src/capabilities/decisions/decision-frontier.ts")

const ORACLE = {
  "captured_from": "974ad02faad5531d22e1ab0fe3f93f56914ff19c",
  "captured_from_file_sha256": "ea5280409600e82e5d668cbd141488d43d18873c3a6cef92372198d5cc95197b",
  "constants": {
    "SCHEMA_VERSION": "1.0.0",
    "PRODUCER": {
      "name": "decision-frontier",
      "version": "1.0.0"
    },
    "DISPOSITIONS": [
      "open",
      "resolved",
      "deferred",
      "accepted_risk"
    ]
  },
  "validation_oracles": [
    {
      "name": "valid-open",
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "valid-resolved",
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"resolved\",\"authority\":\"human\",\"answer\":\"1 year\",\"evidence\":[\"session turn 2\"],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "valid-deferred",
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"deferred\",\"authority\":\"human\",\"answer\":null,\"evidence\":[],\"reason\":\"review next quarter\",\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "valid-accepted-risk",
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"accepted_risk\",\"authority\":\"human\",\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":\"product lead\",\"scope\":\"retention policy\",\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "persistence-not-warranted",
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"persistence-not-warranted\",\"path\":\"persistence\",\"message\":\"a DecisionFrontier is persisted only for consequential unresolved decisions or resume need\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":false,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "resume-only-valid",
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":false,\"needs_resume\":true,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "missing-justification",
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-justification\",\"path\":\"persistence.justification\",\"message\":\"persistence needs a justification\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "missing-nodes",
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-nodes\",\"path\":\"nodes\",\"message\":\"frontier needs at least one node\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[]}}"
      }
    },
    {
      "name": "missing-node-id",
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-node-id\",\"path\":\"nodes[0]\",\"message\":\"node needs a stable id (e.g. Q-1)\"},{\"level\":\"error\",\"code\":\"unknown-dependency\",\"path\":\"nodes.Q-2.depends_on\",\"message\":\"Q-2 depends on unknown node Q-1\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "duplicate-node-id",
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"duplicate-node-id\",\"path\":\"nodes.Q-1\",\"message\":\"duplicate node id Q-1\"},{\"level\":\"error\",\"code\":\"self-dependency\",\"path\":\"nodes.Q-1.depends_on\",\"message\":\"Q-1 cannot depend on itself\"},{\"level\":\"error\",\"code\":\"dependency-cycle\",\"path\":\"nodes\",\"message\":\"dependency cycle: Q-1 -> Q-1\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-1\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "missing-question",
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-question\",\"path\":\"nodes[0].question\",\"message\":\"node needs a question\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "missing-options",
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-options\",\"path\":\"nodes[0].options\",\"message\":\"node needs one or more non-empty options\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "invalid-disposition",
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"invalid-disposition\",\"path\":\"nodes[0].disposition\",\"message\":\"disposition must be one of open, resolved, deferred, accepted_risk\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"answered\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "missing-human-authority",
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-human-authority\",\"path\":\"nodes.Q-1.authority\",\"message\":\"Q-1 resolved requires human authority\"},{\"level\":\"error\",\"code\":\"blocker-dropped\",\"path\":\"nodes.Q-1\",\"message\":\"Q-1 is a blocking question closed without the required human authority/support\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"resolved\",\"authority\":null,\"answer\":\"1 year\",\"evidence\":[\"turn 2\"],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "missing-answer",
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-answer\",\"path\":\"nodes.Q-1.answer\",\"message\":\"Q-1 resolved needs the human answer\"},{\"level\":\"error\",\"code\":\"blocker-dropped\",\"path\":\"nodes.Q-1\",\"message\":\"Q-1 is a blocking question closed without the required human authority/support\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"resolved\",\"authority\":\"human\",\"answer\":null,\"evidence\":[\"turn 2\"],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "missing-evidence",
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-evidence\",\"path\":\"nodes.Q-1.evidence\",\"message\":\"Q-1 resolved needs evidence\"},{\"level\":\"error\",\"code\":\"blocker-dropped\",\"path\":\"nodes.Q-1\",\"message\":\"Q-1 is a blocking question closed without the required human authority/support\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"resolved\",\"authority\":\"human\",\"answer\":\"1 year\",\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "missing-reason",
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-reason\",\"path\":\"nodes.Q-2.reason\",\"message\":\"Q-2 deferred needs a reason\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"deferred\",\"authority\":\"human\",\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "missing-risk-owner",
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-risk-owner\",\"path\":\"nodes.Q-1.owner\",\"message\":\"Q-1 accepted risk needs a human owner\"},{\"level\":\"error\",\"code\":\"blocker-dropped\",\"path\":\"nodes.Q-1\",\"message\":\"Q-1 is a blocking question closed without the required human authority/support\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"accepted_risk\",\"authority\":\"human\",\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":\"retention policy\",\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "missing-risk-scope",
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-risk-scope\",\"path\":\"nodes.Q-1.scope\",\"message\":\"Q-1 accepted risk needs a bounded scope\"},{\"level\":\"error\",\"code\":\"blocker-dropped\",\"path\":\"nodes.Q-1\",\"message\":\"Q-1 is a blocking question closed without the required human authority/support\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"accepted_risk\",\"authority\":\"human\",\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":\"product lead\",\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "blocker-deferred-authorized",
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"deferred\",\"authority\":\"human\",\"answer\":null,\"evidence\":[],\"reason\":\"later\",\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "blocker-dropped-missing-support",
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-reason\",\"path\":\"nodes.Q-1.reason\",\"message\":\"Q-1 deferred needs a reason\"},{\"level\":\"error\",\"code\":\"blocker-dropped\",\"path\":\"nodes.Q-1\",\"message\":\"Q-1 is a blocking question closed without the required human authority/support\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"deferred\",\"authority\":\"human\",\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "unknown-dependency",
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"unknown-dependency\",\"path\":\"nodes.Q-2.depends_on\",\"message\":\"Q-2 depends on unknown node Q-9\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-9\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "self-dependency",
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"self-dependency\",\"path\":\"nodes.Q-1.depends_on\",\"message\":\"Q-1 cannot depend on itself\"},{\"level\":\"error\",\"code\":\"dependency-cycle\",\"path\":\"nodes\",\"message\":\"dependency cycle: Q-1 -> Q-1\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "dependency-cycle",
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"dependency-cycle\",\"path\":\"nodes\",\"message\":\"dependency cycle: Q-1 -> Q-2 -> Q-1\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[\"Q-2\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "unresolved-dependency",
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"unresolved-dependency\",\"path\":\"nodes.Q-2\",\"message\":\"Q-2 cannot be closed while a dependency is open\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"resolved\",\"authority\":\"human\",\"answer\":\"no\",\"evidence\":[\"turn 2\"],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    }
  ],
  "projection_oracles": [
    {
      "name": "open-frontier",
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"open_questions\":{\"blocking\":[\"Q-1\"],\"open\":[\"Q-1\",\"Q-2\"],\"blocked\":[\"Q-2\"],\"deferred\":[],\"accepted_risks\":[]}}"
      }
    },
    {
      "name": "resolved-dependency",
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"open_questions\":{\"blocking\":[],\"open\":[\"Q-2\"],\"blocked\":[],\"deferred\":[],\"accepted_risks\":[]}}"
      }
    },
    {
      "name": "mixed-dispositions",
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"open_questions\":{\"blocking\":[],\"open\":[],\"blocked\":[],\"deferred\":[\"Q-2\"],\"accepted_risks\":[\"Q-1\"]}}"
      }
    },
    {
      "name": "invalid-frontier",
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-justification\",\"path\":\"persistence.justification\",\"message\":\"persistence needs a justification\"}],\"open_questions\":null}"
      }
    }
  ],
  "readiness_oracles": [
    {
      "name": "blocks-matching-spec",
      "expected": {
        "json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\",\"spec\":{\"id\":\"SPEC-9100\",\"status\":\"ready\",\"digest\":\"sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb\",\"path\":\"docs/specs/SPEC-9100.md\"},\"profile\":\"feature\",\"status\":\"blocked\",\"findings\":[{\"level\":\"blocked\",\"code\":\"unresolved-frontier-blocker\",\"message\":\"Q-1 is an unresolved blocking frontier question: How long are exported reports retained?\",\"ref\":\"Q-1\"}],\"blocking_questions\":[\"Q-1\"],\"open_questions\":[],\"accepted_risks\":[],\"authorization\":false,\"frontier\":{\"id\":\"frontier-retention\",\"digest\":\"sha256:909676b197fe271d551dff1f6754f2eac9bbc99a253a3fb26e30cd94c620500c\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"}},\"frontier_blockers\":[\"Q-1\"]}"
      }
    },
    {
      "name": "ignores-other-spec",
      "expected": {
        "json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\",\"spec\":{\"id\":\"SPEC-9100\",\"status\":\"ready\",\"digest\":\"sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb\",\"path\":\"docs/specs/SPEC-9100.md\"},\"profile\":\"feature\",\"status\":\"ready\",\"findings\":[],\"blocking_questions\":[],\"open_questions\":[],\"accepted_risks\":[],\"authorization\":false,\"frontier\":{\"id\":\"frontier-retention\",\"digest\":\"sha256:909676b197fe271d551dff1f6754f2eac9bbc99a253a3fb26e30cd94c620500c\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"}},\"frontier_blockers\":[]}"
      }
    },
    {
      "name": "global-blocker-applies",
      "expected": {
        "json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\",\"spec\":{\"id\":\"SPEC-9100\",\"status\":\"ready\",\"digest\":\"sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb\",\"path\":\"docs/specs/SPEC-9100.md\"},\"profile\":\"feature\",\"status\":\"blocked\",\"findings\":[{\"level\":\"blocked\",\"code\":\"unresolved-frontier-blocker\",\"message\":\"Q-1 is an unresolved blocking frontier question: How long are exported reports retained?\",\"ref\":\"Q-1\"}],\"blocking_questions\":[\"Q-1\"],\"open_questions\":[],\"accepted_risks\":[],\"authorization\":false,\"frontier\":{\"id\":\"frontier-retention\",\"digest\":\"sha256:e0840952b46cb4eb6c90896cc5b66cc5d6dda5bbf7c01e3978b096af419a9703\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"}},\"frontier_blockers\":[\"Q-1\"]}"
      }
    },
    {
      "name": "non-blocking-open-allowed",
      "expected": {
        "json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\",\"spec\":{\"id\":\"SPEC-9100\",\"status\":\"ready\",\"digest\":\"sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb\",\"path\":\"docs/specs/SPEC-9100.md\"},\"profile\":\"feature\",\"status\":\"ready\",\"findings\":[],\"blocking_questions\":[],\"open_questions\":[],\"accepted_risks\":[],\"authorization\":false,\"frontier\":{\"id\":\"frontier-retention\",\"digest\":\"sha256:5d58124a5e55095eea2d9ca1c18dd65978ac42cc9ca617f934c21b86addb0d6c\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"}},\"frontier_blockers\":[]}"
      }
    },
    {
      "name": "resolved-blocker-allowed",
      "expected": {
        "json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\",\"spec\":{\"id\":\"SPEC-9100\",\"status\":\"ready\",\"digest\":\"sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb\",\"path\":\"docs/specs/SPEC-9100.md\"},\"profile\":\"feature\",\"status\":\"ready\",\"findings\":[],\"blocking_questions\":[],\"open_questions\":[],\"accepted_risks\":[],\"authorization\":false,\"frontier\":{\"id\":\"frontier-retention\",\"digest\":\"sha256:4ceccc502a6c311cbec7f0fc1e8ed5fb8c38acd79f3d2dcd17add7f66651069a\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"}},\"frontier_blockers\":[]}"
      }
    },
    {
      "name": "accepted-risk-allowed",
      "expected": {
        "json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\",\"spec\":{\"id\":\"SPEC-9100\",\"status\":\"ready\",\"digest\":\"sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb\",\"path\":\"docs/specs/SPEC-9100.md\"},\"profile\":\"feature\",\"status\":\"ready\",\"findings\":[],\"blocking_questions\":[],\"open_questions\":[],\"accepted_risks\":[],\"authorization\":false,\"frontier\":{\"id\":\"frontier-retention\",\"digest\":\"sha256:e32b8fde655620985f8efdb48aaca63b2f6f7f28025ef6da7d6e676acb0627d9\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"}},\"frontier_blockers\":[]}"
      }
    }
  ],
  "edge_oracles": [
    {
      "name": "should-persist-default",
      "target": "shouldPersist",
      "args": [],
      "expected": {
        "json": "false"
      }
    },
    {
      "name": "should-persist-false-false",
      "target": "shouldPersist",
      "args": [
        {
          "consequentialUnresolved": false,
          "needsResume": false
        }
      ],
      "expected": {
        "json": "false"
      }
    },
    {
      "name": "should-persist-true-false",
      "target": "shouldPersist",
      "args": [
        {
          "consequentialUnresolved": true,
          "needsResume": false
        }
      ],
      "expected": {
        "json": "true"
      }
    },
    {
      "name": "should-persist-false-true",
      "target": "shouldPersist",
      "args": [
        {
          "consequentialUnresolved": false,
          "needsResume": true
        }
      ],
      "expected": {
        "json": "true"
      }
    },
    {
      "name": "should-persist-truthy-not-true",
      "target": "shouldPersist",
      "args": [
        {
          "consequentialUnresolved": "true",
          "needsResume": 1
        }
      ],
      "expected": {
        "json": "false"
      }
    },
    {
      "name": "should-persist-empty",
      "target": "shouldPersist",
      "args": [
        {}
      ],
      "expected": {
        "json": "false"
      }
    },
    {
      "name": "should-persist-extra",
      "target": "shouldPersist",
      "args": [
        {
          "consequentialUnresolved": false,
          "needsResume": true,
          "extra": "ignored"
        }
      ],
      "expected": {
        "json": "true"
      }
    },
    {
      "name": "should-persist-null",
      "target": "shouldPersist",
      "args": [
        null
      ],
      "expected": {
        "throws": "TypeError: Cannot read properties of null (reading 'consequentialUnresolved')"
      }
    },
    {
      "name": "validate-null",
      "target": "validate",
      "args": [
        null
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"malformed-frontier\",\"path\":\"frontier\",\"message\":\"DecisionFrontier must be an object\"}],\"frontier\":null}"
      }
    },
    {
      "name": "validate-undefined",
      "target": "validate",
      "args": [
        {
          "__undefined__": true
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"malformed-frontier\",\"path\":\"frontier\",\"message\":\"DecisionFrontier must be an object\"}],\"frontier\":null}"
      }
    },
    {
      "name": "validate-array",
      "target": "validate",
      "args": [
        []
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"malformed-frontier\",\"path\":\"frontier\",\"message\":\"DecisionFrontier must be an object\"}],\"frontier\":null}"
      }
    },
    {
      "name": "validate-string",
      "target": "validate",
      "args": [
        "frontier"
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"malformed-frontier\",\"path\":\"frontier\",\"message\":\"DecisionFrontier must be an object\"}],\"frontier\":null}"
      }
    },
    {
      "name": "validate-number",
      "target": "validate",
      "args": [
        5
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"malformed-frontier\",\"path\":\"frontier\",\"message\":\"DecisionFrontier must be an object\"}],\"frontier\":null}"
      }
    },
    {
      "name": "validate-true",
      "target": "validate",
      "args": [
        true
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"malformed-frontier\",\"path\":\"frontier\",\"message\":\"DecisionFrontier must be an object\"}],\"frontier\":null}"
      }
    },
    {
      "name": "validate-empty-object",
      "target": "validate",
      "args": [
        {}
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"malformed-frontier\",\"path\":\"schema_version\",\"message\":\"schema_version must be 1.0.0\"},{\"level\":\"error\",\"code\":\"malformed-frontier\",\"path\":\"id\",\"message\":\"frontier needs a non-empty id\"},{\"level\":\"error\",\"code\":\"persistence-not-warranted\",\"path\":\"persistence\",\"message\":\"a DecisionFrontier is persisted only for consequential unresolved decisions or resume need\"},{\"level\":\"error\",\"code\":\"missing-justification\",\"path\":\"persistence.justification\",\"message\":\"persistence needs a justification\"},{\"level\":\"error\",\"code\":\"missing-nodes\",\"path\":\"nodes\",\"message\":\"frontier needs at least one node\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"\",\"persistence\":{\"consequential_unresolved\":false,\"needs_resume\":false,\"justification\":\"\"},\"nodes\":[]}}"
      }
    },
    {
      "name": "validate-wrong-schema",
      "target": "validate",
      "args": [
        {
          "schema_version": "0.9.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"malformed-frontier\",\"path\":\"schema_version\",\"message\":\"schema_version must be 1.0.0\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-empty-id",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "   ",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"malformed-frontier\",\"path\":\"id\",\"message\":\"frontier needs a non-empty id\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-normalized-id-session",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "  frontier   x  ",
          "session_id": "  session   y  ",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier x\",\"session_id\":\"session y\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-empty-session",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "   ",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-persistence-null",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": null,
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"persistence-not-warranted\",\"path\":\"persistence\",\"message\":\"a DecisionFrontier is persisted only for consequential unresolved decisions or resume need\"},{\"level\":\"error\",\"code\":\"missing-justification\",\"path\":\"persistence.justification\",\"message\":\"persistence needs a justification\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":false,\"needs_resume\":false,\"justification\":\"\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-persistence-string",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": "yes",
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"persistence-not-warranted\",\"path\":\"persistence\",\"message\":\"a DecisionFrontier is persisted only for consequential unresolved decisions or resume need\"},{\"level\":\"error\",\"code\":\"missing-justification\",\"path\":\"persistence.justification\",\"message\":\"persistence needs a justification\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":false,\"needs_resume\":false,\"justification\":\"\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-persistence-truthy-not-true",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": "yes",
            "needs_resume": 1,
            "justification": " "
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"persistence-not-warranted\",\"path\":\"persistence\",\"message\":\"a DecisionFrontier is persisted only for consequential unresolved decisions or resume need\"},{\"level\":\"error\",\"code\":\"missing-justification\",\"path\":\"persistence.justification\",\"message\":\"persistence needs a justification\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":false,\"needs_resume\":false,\"justification\":\"\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-persistence-resume",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": false,
            "needs_resume": true,
            "justification": " resume "
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":false,\"needs_resume\":true,\"justification\":\"resume\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-nodes-missing",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          }
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-nodes\",\"path\":\"nodes\",\"message\":\"frontier needs at least one node\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[]}}"
      }
    },
    {
      "name": "validate-nodes-string",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": "nodes"
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-nodes\",\"path\":\"nodes\",\"message\":\"frontier needs at least one node\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[]}}"
      }
    },
    {
      "name": "validate-nodes-null-member",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            null
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"malformed-node\",\"path\":\"nodes[0]\",\"message\":\"node must be an object\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[]}}"
      }
    },
    {
      "name": "validate-nodes-number-member",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            5
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"malformed-node\",\"path\":\"nodes[0]\",\"message\":\"node must be an object\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[]}}"
      }
    },
    {
      "name": "validate-nodes-string-member",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            "Q-1"
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"malformed-node\",\"path\":\"nodes[0]\",\"message\":\"node must be an object\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[]}}"
      }
    },
    {
      "name": "validate-node-id-invalid-pattern",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "X-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"invalid-node-id\",\"path\":\"nodes[0]\",\"message\":\"X-1 must look like Q-1\"},{\"level\":\"error\",\"code\":\"unknown-dependency\",\"path\":\"nodes.Q-2.depends_on\",\"message\":\"Q-2 depends on unknown node Q-1\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"X-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-node-id-leading-zero",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-01",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"invalid-node-id\",\"path\":\"nodes[0]\",\"message\":\"Q-01 must look like Q-1\"},{\"level\":\"error\",\"code\":\"unknown-dependency\",\"path\":\"nodes.Q-2.depends_on\",\"message\":\"Q-2 depends on unknown node Q-1\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-01\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-node-id-missing",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-node-id\",\"path\":\"nodes[0]\",\"message\":\"node needs a stable id (e.g. Q-1)\"},{\"level\":\"error\",\"code\":\"unknown-dependency\",\"path\":\"nodes.Q-2.depends_on\",\"message\":\"Q-2 depends on unknown node Q-1\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-node-question-whitespace",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "  How   long?  ",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-node-question-number",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": 5,
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-question\",\"path\":\"nodes[0].question\",\"message\":\"node needs a question\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-node-options-missing",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-options\",\"path\":\"nodes[0].options\",\"message\":\"node needs one or more non-empty options\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-node-options-string",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": "a,b",
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-options\",\"path\":\"nodes[0].options\",\"message\":\"node needs one or more non-empty options\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-node-options-empty-string",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "a",
                "   "
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-options\",\"path\":\"nodes[0].options\",\"message\":\"node needs one or more non-empty options\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-node-options-number-item",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "a",
                5
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-options\",\"path\":\"nodes[0].options\",\"message\":\"node needs one or more non-empty options\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-node-options-normalize",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "  a   b ",
                "c"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"a b\",\"c\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-node-blocking-missing",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"invalid-blocking\",\"path\":\"nodes[0].blocking\",\"message\":\"blocking must be boolean\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":false,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-node-blocking-string",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": "true",
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"invalid-blocking\",\"path\":\"nodes[0].blocking\",\"message\":\"blocking must be boolean\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":false,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-node-blocking-one",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": 1,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"invalid-blocking\",\"path\":\"nodes[0].blocking\",\"message\":\"blocking must be boolean\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":false,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-node-disposition-uppercase-spaces",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "  RESOLVED  ",
              "spec_id": "SPEC-9100",
              "authority": "  HUMAN  ",
              "answer": "  1   year ",
              "evidence": [
                "  turn  2 "
              ]
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"resolved\",\"authority\":\"human\",\"answer\":\"1 year\",\"evidence\":[\"turn 2\"],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-node-disposition-empty",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "   ",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"invalid-disposition\",\"path\":\"nodes[0].disposition\",\"message\":\"disposition must be one of open, resolved, deferred, accepted_risk\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-node-disposition-number",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": 5,
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"invalid-disposition\",\"path\":\"nodes[0].disposition\",\"message\":\"disposition must be one of open, resolved, deferred, accepted_risk\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-node-authority-uppercase",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "deferred",
              "spec_id": "SPEC-9100",
              "authority": "  HUMAN  ",
              "reason": "  later  "
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"deferred\",\"authority\":\"human\",\"answer\":null,\"evidence\":[],\"reason\":\"later\",\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-node-depends-duplicate-normalized",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "f-edge",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "edge case"
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open"
            },
            {
              "id": "Q-2",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": true,
              "depends_on": [
                " Q-1 ",
                "Q-1"
              ],
              "disposition": "open"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"f-edge\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"edge case\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"Question?\",\"options\":[\"a\",\"b\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":null},{\"id\":\"Q-2\",\"question\":\"Question?\",\"options\":[\"a\",\"b\"],\"blocking\":true,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":null}]}}"
      }
    },
    {
      "name": "validate-node-depends-string",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": "Q-1",
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"invalid-dependency\",\"path\":\"nodes[0].depends_on\",\"message\":\"depends_on must be an array of node ids\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-node-depends-null-item",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [
                null
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"invalid-dependency\",\"path\":\"nodes[0].depends_on\",\"message\":\"depends_on must be an array of node ids\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-node-depends-number-item",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [
                2
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"invalid-dependency\",\"path\":\"nodes[0].depends_on\",\"message\":\"depends_on must be an array of node ids\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-node-evidence-string",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100",
              "evidence": "turn 2"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"invalid-evidence\",\"path\":\"nodes[0].evidence\",\"message\":\"evidence must be an array of strings\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-node-evidence-null",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100",
              "evidence": null
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"invalid-evidence\",\"path\":\"nodes[0].evidence\",\"message\":\"evidence must be an array of strings\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-node-evidence-mixed",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100",
              "evidence": [
                "  e1 ",
                "",
                5,
                "e2"
              ]
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[\"e1\",\"e2\"],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-node-risk-owner-scope-fallback",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "f-edge",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "edge case"
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "accepted_risk",
              "authority": "human",
              "owner": " ",
              "scope": "  ",
              "risk": {
                "owner": "  risk   owner ",
                "scope": " risk  scope "
              }
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"f-edge\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"edge case\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"Question?\",\"options\":[\"a\",\"b\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"accepted_risk\",\"authority\":\"human\",\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":\"risk owner\",\"scope\":\"risk scope\",\"spec_id\":null}]}}"
      }
    },
    {
      "name": "validate-node-owner-overrides-risk",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "f-edge",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "edge case"
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "accepted_risk",
              "authority": "human",
              "owner": "  direct  ",
              "scope": " direct scope ",
              "risk": {
                "owner": "risk owner",
                "scope": "risk scope"
              }
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"f-edge\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"edge case\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"Question?\",\"options\":[\"a\",\"b\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"accepted_risk\",\"authority\":\"human\",\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":\"direct\",\"scope\":\"direct scope\",\"spec_id\":null}]}}"
      }
    },
    {
      "name": "validate-node-risk-non-object",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "f-edge",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "edge case"
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "accepted_risk",
              "authority": "human",
              "risk": "owner"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-risk-owner\",\"path\":\"nodes.Q-1.owner\",\"message\":\"Q-1 accepted risk needs a human owner\"},{\"level\":\"error\",\"code\":\"missing-risk-scope\",\"path\":\"nodes.Q-1.scope\",\"message\":\"Q-1 accepted risk needs a bounded scope\"},{\"level\":\"error\",\"code\":\"blocker-dropped\",\"path\":\"nodes.Q-1\",\"message\":\"Q-1 is a blocking question closed without the required human authority/support\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"f-edge\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"edge case\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"Question?\",\"options\":[\"a\",\"b\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"accepted_risk\",\"authority\":\"human\",\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":null}]}}"
      }
    },
    {
      "name": "validate-node-spec-id-fallback",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "  ",
              "specId": "  SPEC-9  "
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-node-spec-id-preferred",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "  SPEC-1  ",
              "specId": "SPEC-2"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-1\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-node-spec-id-empty-both",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "",
              "specId": "   "
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":null},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-node-answer-number",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "resolved",
              "spec_id": "SPEC-9100",
              "authority": "human",
              "answer": 5,
              "evidence": [
                "e"
              ]
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-answer\",\"path\":\"nodes.Q-1.answer\",\"message\":\"Q-1 resolved needs the human answer\"},{\"level\":\"error\",\"code\":\"blocker-dropped\",\"path\":\"nodes.Q-1\",\"message\":\"Q-1 is a blocking question closed without the required human authority/support\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"resolved\",\"authority\":\"human\",\"answer\":null,\"evidence\":[\"e\"],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-node-reason-number",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "deferred",
              "spec_id": "SPEC-9100",
              "authority": "human",
              "reason": 5
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-reason\",\"path\":\"nodes.Q-1.reason\",\"message\":\"Q-1 deferred needs a reason\"},{\"level\":\"error\",\"code\":\"blocker-dropped\",\"path\":\"nodes.Q-1\",\"message\":\"Q-1 is a blocking question closed without the required human authority/support\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"deferred\",\"authority\":\"human\",\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-natural-sort",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "f-edge",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "edge case"
          },
          "nodes": [
            {
              "id": "Q-10",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open"
            },
            {
              "id": "Q-2",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open"
            },
            {
              "id": "Q-1",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"f-edge\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"edge case\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"Question?\",\"options\":[\"a\",\"b\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":null},{\"id\":\"Q-2\",\"question\":\"Question?\",\"options\":[\"a\",\"b\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":null},{\"id\":\"Q-10\",\"question\":\"Question?\",\"options\":[\"a\",\"b\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":null}]}}"
      }
    },
    {
      "name": "validate-extra-fields-ignored",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ],
          "extra": 1,
          "unknown": {
            "nested": true
          },
          "producer": {
            "fake": true
          }
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "validate-three-node-cycle",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "f-edge",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "edge case"
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": true,
              "depends_on": [
                "Q-2"
              ],
              "disposition": "open"
            },
            {
              "id": "Q-2",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": true,
              "depends_on": [
                "Q-3"
              ],
              "disposition": "open"
            },
            {
              "id": "Q-3",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": true,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"dependency-cycle\",\"path\":\"nodes\",\"message\":\"dependency cycle: Q-1 -> Q-2 -> Q-3 -> Q-1\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"f-edge\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"edge case\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"Question?\",\"options\":[\"a\",\"b\"],\"blocking\":true,\"depends_on\":[\"Q-2\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":null},{\"id\":\"Q-2\",\"question\":\"Question?\",\"options\":[\"a\",\"b\"],\"blocking\":true,\"depends_on\":[\"Q-3\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":null},{\"id\":\"Q-3\",\"question\":\"Question?\",\"options\":[\"a\",\"b\"],\"blocking\":true,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":null}]}}"
      }
    },
    {
      "name": "validate-closed-with-open-dep-accepted-risk",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "f-edge",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "edge case"
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open"
            },
            {
              "id": "Q-2",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": true,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "accepted_risk",
              "authority": "human",
              "owner": "o",
              "scope": "s"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"unresolved-dependency\",\"path\":\"nodes.Q-2\",\"message\":\"Q-2 cannot be closed while a dependency is open\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"f-edge\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"edge case\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"Question?\",\"options\":[\"a\",\"b\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":null},{\"id\":\"Q-2\",\"question\":\"Question?\",\"options\":[\"a\",\"b\"],\"blocking\":true,\"depends_on\":[\"Q-1\"],\"disposition\":\"accepted_risk\",\"authority\":\"human\",\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":\"o\",\"scope\":\"s\",\"spec_id\":null}]}}"
      }
    },
    {
      "name": "validate-deferred-with-open-dep",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "f-edge",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "edge case"
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open"
            },
            {
              "id": "Q-2",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": true,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "deferred",
              "authority": "human",
              "reason": "r"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"f-edge\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"edge case\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"Question?\",\"options\":[\"a\",\"b\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":null},{\"id\":\"Q-2\",\"question\":\"Question?\",\"options\":[\"a\",\"b\"],\"blocking\":true,\"depends_on\":[\"Q-1\"],\"disposition\":\"deferred\",\"authority\":\"human\",\"answer\":null,\"evidence\":[],\"reason\":\"r\",\"owner\":null,\"scope\":null,\"spec_id\":null}]}}"
      }
    },
    {
      "name": "validate-resolved-with-deferred-dep",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "f-edge",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "edge case"
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "deferred",
              "authority": "human",
              "reason": "r"
            },
            {
              "id": "Q-2",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": true,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "resolved",
              "authority": "human",
              "answer": "a",
              "evidence": [
                "e"
              ]
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"f-edge\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"edge case\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"Question?\",\"options\":[\"a\",\"b\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"deferred\",\"authority\":\"human\",\"answer\":null,\"evidence\":[],\"reason\":\"r\",\"owner\":null,\"scope\":null,\"spec_id\":null},{\"id\":\"Q-2\",\"question\":\"Question?\",\"options\":[\"a\",\"b\"],\"blocking\":true,\"depends_on\":[\"Q-1\"],\"disposition\":\"resolved\",\"authority\":\"human\",\"answer\":\"a\",\"evidence\":[\"e\"],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":null}]}}"
      }
    },
    {
      "name": "validate-id-empty-with-multiple-errors",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "f-edge",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "edge case"
          },
          "nodes": [
            {
              "id": "",
              "question": "",
              "options": [
                "a",
                "b"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-node-id\",\"path\":\"nodes[0]\",\"message\":\"node needs a stable id (e.g. Q-1)\"},{\"level\":\"error\",\"code\":\"missing-question\",\"path\":\"nodes[0].question\",\"message\":\"node needs a question\"}],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"f-edge\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"edge case\"},\"nodes\":[{\"id\":\"\",\"question\":\"\",\"options\":[\"a\",\"b\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":null}]}}"
      }
    },
    {
      "name": "validate-options-specid-ignored",
      "target": "validate",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        },
        {
          "specId": "SPEC-9100"
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"frontier\":{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"decision-frontier\",\"version\":\"1.0.0\"},\"id\":\"frontier-retention\",\"session_id\":\"session-retention\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"},\"nodes\":[{\"id\":\"Q-1\",\"question\":\"How long are exported reports retained?\",\"options\":[\"30 days\",\"1 year\"],\"blocking\":true,\"depends_on\":[],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"},{\"id\":\"Q-2\",\"question\":\"Do exports include deleted rows?\",\"options\":[\"yes\",\"no\"],\"blocking\":false,\"depends_on\":[\"Q-1\"],\"disposition\":\"open\",\"authority\":null,\"answer\":null,\"evidence\":[],\"reason\":null,\"owner\":null,\"scope\":null,\"spec_id\":\"SPEC-9100\"}]}}"
      }
    },
    {
      "name": "project-null",
      "target": "project",
      "args": [
        null
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"malformed-frontier\",\"path\":\"frontier\",\"message\":\"DecisionFrontier must be an object\"}],\"open_questions\":null}"
      }
    },
    {
      "name": "project-array",
      "target": "project",
      "args": [
        []
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"malformed-frontier\",\"path\":\"frontier\",\"message\":\"DecisionFrontier must be an object\"}],\"open_questions\":null}"
      }
    },
    {
      "name": "project-empty-object",
      "target": "project",
      "args": [
        {}
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"malformed-frontier\",\"path\":\"schema_version\",\"message\":\"schema_version must be 1.0.0\"},{\"level\":\"error\",\"code\":\"malformed-frontier\",\"path\":\"id\",\"message\":\"frontier needs a non-empty id\"},{\"level\":\"error\",\"code\":\"persistence-not-warranted\",\"path\":\"persistence\",\"message\":\"a DecisionFrontier is persisted only for consequential unresolved decisions or resume need\"},{\"level\":\"error\",\"code\":\"missing-justification\",\"path\":\"persistence.justification\",\"message\":\"persistence needs a justification\"},{\"level\":\"error\",\"code\":\"missing-nodes\",\"path\":\"nodes\",\"message\":\"frontier needs at least one node\"}],\"open_questions\":null}"
      }
    },
    {
      "name": "project-invalid-frontier",
      "target": "project",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": ""
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-justification\",\"path\":\"persistence.justification\",\"message\":\"persistence needs a justification\"}],\"open_questions\":null}"
      }
    },
    {
      "name": "project-open-deps-sort",
      "target": "project",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "f-edge",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "edge case"
          },
          "nodes": [
            {
              "id": "Q-10",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": true,
              "depends_on": [
                "Q-2"
              ],
              "disposition": "open"
            },
            {
              "id": "Q-2",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open"
            },
            {
              "id": "Q-1",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open"
            },
            {
              "id": "Q-3",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": false,
              "depends_on": [],
              "disposition": "deferred",
              "authority": "human",
              "reason": "r"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"open_questions\":{\"blocking\":[\"Q-1\",\"Q-10\"],\"open\":[\"Q-1\",\"Q-2\",\"Q-10\"],\"blocked\":[\"Q-2\",\"Q-10\"],\"deferred\":[\"Q-3\"],\"accepted_risks\":[]}}"
      }
    },
    {
      "name": "project-mixed-uppercase-disposition",
      "target": "project",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "f-edge",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "edge case"
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": false,
              "depends_on": [],
              "disposition": " ACCEPTED_RISK ",
              "authority": "human",
              "owner": "o",
              "scope": "s"
            },
            {
              "id": "Q-2",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": false,
              "depends_on": [],
              "disposition": "DEFERRED",
              "authority": "human",
              "reason": "r"
            },
            {
              "id": "Q-3",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": false,
              "depends_on": [],
              "disposition": "RESOLVED",
              "authority": "human",
              "answer": "a",
              "evidence": [
                "e"
              ]
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":true,\"findings\":[],\"open_questions\":{\"blocking\":[],\"open\":[],\"blocked\":[],\"deferred\":[\"Q-2\"],\"accepted_risks\":[\"Q-1\"]}}"
      }
    },
    {
      "name": "project-failure-findings-order",
      "target": "project",
      "args": [
        {
          "schema_version": "1.0.0",
          "id": "f-edge",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "edge case"
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "resolved",
              "authority": "human",
              "answer": "a"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"ok\":false,\"findings\":[{\"level\":\"error\",\"code\":\"missing-evidence\",\"path\":\"nodes.Q-1.evidence\",\"message\":\"Q-1 resolved needs evidence\"},{\"level\":\"error\",\"code\":\"blocker-dropped\",\"path\":\"nodes.Q-1\",\"message\":\"Q-1 is a blocking question closed without the required human authority/support\"}],\"open_questions\":null}"
      }
    },
    {
      "name": "apply-null-readiness",
      "target": "apply",
      "args": [
        null,
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "throws": "Error: applyFrontierToReadiness requires a versioned readiness report"
      }
    },
    {
      "name": "apply-undefined-readiness",
      "target": "apply",
      "args": [
        {
          "__undefined__": true
        },
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "throws": "Error: applyFrontierToReadiness requires a versioned readiness report"
      }
    },
    {
      "name": "apply-array-readiness",
      "target": "apply",
      "args": [
        [],
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "throws": "Error: applyFrontierToReadiness requires a versioned readiness report"
      }
    },
    {
      "name": "apply-string-readiness",
      "target": "apply",
      "args": [
        "readiness",
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "throws": "Error: applyFrontierToReadiness requires a versioned readiness report"
      }
    },
    {
      "name": "apply-number-readiness",
      "target": "apply",
      "args": [
        5,
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "throws": "Error: applyFrontierToReadiness requires a versioned readiness report"
      }
    },
    {
      "name": "apply-empty-readiness",
      "target": "apply",
      "args": [
        {},
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "throws": "Error: applyFrontierToReadiness requires a versioned readiness report"
      }
    },
    {
      "name": "apply-findings-not-array",
      "target": "apply",
      "args": [
        {
          "spec": {},
          "findings": "x"
        },
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "throws": "Error: applyFrontierToReadiness requires a versioned readiness report"
      }
    },
    {
      "name": "apply-spec-not-object",
      "target": "apply",
      "args": [
        {
          "spec": "x",
          "findings": []
        },
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "throws": "Error: applyFrontierToReadiness requires a versioned readiness report"
      }
    },
    {
      "name": "apply-invalid-frontier",
      "target": "apply",
      "args": [
        {
          "schema_version": "1.0.0",
          "producer": {
            "name": "spec-readiness",
            "version": "1.0.0"
          },
          "contract_digest": "sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
          "spec": {
            "id": "SPEC-9100",
            "status": "ready",
            "digest": "sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
            "path": "docs/specs/SPEC-9100.md"
          },
          "profile": "feature",
          "status": "ready",
          "findings": [],
          "blocking_questions": [],
          "open_questions": [],
          "accepted_risks": [],
          "authorization": false
        },
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": ""
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "throws": "Error: applyFrontierToReadiness requires a valid decision frontier"
      }
    },
    {
      "name": "apply-default-specid-global-blocker",
      "target": "apply",
      "args": [
        {
          "schema_version": "1.0.0",
          "producer": {
            "name": "spec-readiness",
            "version": "1.0.0"
          },
          "contract_digest": "sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
          "spec": {
            "id": "SPEC-9100",
            "status": "ready",
            "digest": "sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
            "path": "docs/specs/SPEC-9100.md"
          },
          "profile": "feature",
          "status": "ready",
          "findings": [],
          "blocking_questions": [],
          "open_questions": [],
          "accepted_risks": [],
          "authorization": false
        },
        {
          "schema_version": "1.0.0",
          "id": "f-edge",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "edge case"
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-1"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\",\"spec\":{\"id\":\"SPEC-9100\",\"status\":\"ready\",\"digest\":\"sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb\",\"path\":\"docs/specs/SPEC-9100.md\"},\"profile\":\"feature\",\"status\":\"ready\",\"findings\":[],\"blocking_questions\":[],\"open_questions\":[],\"accepted_risks\":[],\"authorization\":false,\"frontier\":{\"id\":\"f-edge\",\"digest\":\"sha256:fb54f94df10f8a6a973352501a4ed1b71d20de763e60abf6615f8c311a08e601\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"edge case\"}},\"frontier_blockers\":[]}"
      }
    },
    {
      "name": "apply-default-specid-matches-global-node",
      "target": "apply",
      "args": [
        {
          "schema_version": "1.0.0",
          "producer": {
            "name": "spec-readiness",
            "version": "1.0.0"
          },
          "contract_digest": "sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
          "spec": {
            "id": "SPEC-9100",
            "status": "ready",
            "digest": "sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
            "path": "docs/specs/SPEC-9100.md"
          },
          "profile": "feature",
          "status": "ready",
          "findings": [],
          "blocking_questions": [],
          "open_questions": [],
          "accepted_risks": [],
          "authorization": false
        },
        {
          "schema_version": "1.0.0",
          "id": "f-edge",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "edge case"
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\",\"spec\":{\"id\":\"SPEC-9100\",\"status\":\"ready\",\"digest\":\"sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb\",\"path\":\"docs/specs/SPEC-9100.md\"},\"profile\":\"feature\",\"status\":\"blocked\",\"findings\":[{\"level\":\"blocked\",\"code\":\"unresolved-frontier-blocker\",\"message\":\"Q-1 is an unresolved blocking frontier question: Question?\",\"ref\":\"Q-1\"}],\"blocking_questions\":[\"Q-1\"],\"open_questions\":[],\"accepted_risks\":[],\"authorization\":false,\"frontier\":{\"id\":\"f-edge\",\"digest\":\"sha256:8986263c3e2f501e502764b74944299081f9039519d0af3b7860dd8ff8cf1f3a\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"edge case\"}},\"frontier_blockers\":[\"Q-1\"]}"
      }
    },
    {
      "name": "apply-default-specid-set-node-not-matched",
      "target": "apply",
      "args": [
        {
          "schema_version": "1.0.0",
          "producer": {
            "name": "spec-readiness",
            "version": "1.0.0"
          },
          "contract_digest": "sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
          "spec": {
            "id": "SPEC-9100",
            "status": "ready",
            "digest": "sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
            "path": "docs/specs/SPEC-9100.md"
          },
          "profile": "feature",
          "status": "ready",
          "findings": [],
          "blocking_questions": [],
          "open_questions": [],
          "accepted_risks": [],
          "authorization": false
        },
        {
          "schema_version": "1.0.0",
          "id": "f-edge",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "edge case"
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-1"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\",\"spec\":{\"id\":\"SPEC-9100\",\"status\":\"ready\",\"digest\":\"sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb\",\"path\":\"docs/specs/SPEC-9100.md\"},\"profile\":\"feature\",\"status\":\"ready\",\"findings\":[],\"blocking_questions\":[],\"open_questions\":[],\"accepted_risks\":[],\"authorization\":false,\"frontier\":{\"id\":\"f-edge\",\"digest\":\"sha256:fb54f94df10f8a6a973352501a4ed1b71d20de763e60abf6615f8c311a08e601\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"edge case\"}},\"frontier_blockers\":[]}"
      }
    },
    {
      "name": "apply-optional-arrays-missing",
      "target": "apply",
      "args": [
        {
          "spec": {
            "id": "S"
          },
          "findings": [],
          "status": "incomplete"
        },
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"spec\":{\"id\":\"S\"},\"findings\":[],\"status\":\"incomplete\",\"blocking_questions\":[],\"open_questions\":[],\"accepted_risks\":[],\"authorization\":false,\"frontier\":{\"id\":\"frontier-retention\",\"digest\":\"sha256:909676b197fe271d551dff1f6754f2eac9bbc99a253a3fb26e30cd94c620500c\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"}},\"frontier_blockers\":[]}"
      }
    },
    {
      "name": "apply-existing-blocking-question-dedupe",
      "target": "apply",
      "args": [
        {
          "schema_version": "1.0.0",
          "producer": {
            "name": "spec-readiness",
            "version": "1.0.0"
          },
          "contract_digest": "sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
          "spec": {
            "id": "SPEC-9100",
            "status": "ready",
            "digest": "sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
            "path": "docs/specs/SPEC-9100.md"
          },
          "profile": "feature",
          "status": "incomplete",
          "findings": [],
          "blocking_questions": [
            "Q-1"
          ],
          "open_questions": [],
          "accepted_risks": [],
          "authorization": false
        },
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\",\"spec\":{\"id\":\"SPEC-9100\",\"status\":\"ready\",\"digest\":\"sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb\",\"path\":\"docs/specs/SPEC-9100.md\"},\"profile\":\"feature\",\"status\":\"incomplete\",\"findings\":[],\"blocking_questions\":[\"Q-1\"],\"open_questions\":[],\"accepted_risks\":[],\"authorization\":false,\"frontier\":{\"id\":\"frontier-retention\",\"digest\":\"sha256:909676b197fe271d551dff1f6754f2eac9bbc99a253a3fb26e30cd94c620500c\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"}},\"frontier_blockers\":[]}"
      }
    },
    {
      "name": "apply-copies-open-questions-risks-findings-extra",
      "target": "apply",
      "args": [
        {
          "schema_version": "1.0.0",
          "producer": {
            "name": "spec-readiness",
            "version": "1.0.0"
          },
          "contract_digest": "sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
          "spec": {
            "id": "SPEC-9100",
            "status": "ready",
            "digest": "sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
            "path": "docs/specs/SPEC-9100.md",
            "extra_spec": "kept"
          },
          "profile": "feature",
          "status": "ready",
          "findings": [
            {
              "level": "info",
              "code": "existing",
              "message": "keep",
              "ref": "X",
              "extra": 1
            }
          ],
          "blocking_questions": [],
          "open_questions": [
            {
              "id": "Q-1",
              "blocking": true,
              "depends_on": []
            }
          ],
          "accepted_risks": [
            {
              "id": "R-1",
              "owner": "o",
              "scope": "s"
            }
          ],
          "authorization": true,
          "extra_top": {
            "kept": true
          }
        },
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\",\"spec\":{\"id\":\"SPEC-9100\",\"status\":\"ready\",\"digest\":\"sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb\",\"path\":\"docs/specs/SPEC-9100.md\",\"extra_spec\":\"kept\"},\"profile\":\"feature\",\"status\":\"ready\",\"findings\":[{\"level\":\"info\",\"code\":\"existing\",\"message\":\"keep\",\"ref\":\"X\",\"extra\":1}],\"blocking_questions\":[],\"open_questions\":[{\"id\":\"Q-1\",\"blocking\":true,\"depends_on\":[]}],\"accepted_risks\":[{\"id\":\"R-1\",\"owner\":\"o\",\"scope\":\"s\"}],\"authorization\":false,\"extra_top\":{\"kept\":true},\"frontier\":{\"id\":\"frontier-retention\",\"digest\":\"sha256:909676b197fe271d551dff1f6754f2eac9bbc99a253a3fb26e30cd94c620500c\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"}},\"frontier_blockers\":[]}"
      }
    },
    {
      "name": "apply-multiple-blockers-natural-sort",
      "target": "apply",
      "args": [
        {
          "schema_version": "1.0.0",
          "producer": {
            "name": "spec-readiness",
            "version": "1.0.0"
          },
          "contract_digest": "sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
          "spec": {
            "id": "SPEC-9100",
            "status": "ready",
            "digest": "sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
            "path": "docs/specs/SPEC-9100.md"
          },
          "profile": "feature",
          "status": "ready",
          "findings": [],
          "blocking_questions": [],
          "open_questions": [],
          "accepted_risks": [],
          "authorization": false
        },
        {
          "schema_version": "1.0.0",
          "id": "f-edge",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "edge case"
          },
          "nodes": [
            {
              "id": "Q-10",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open"
            },
            {
              "id": "Q-2",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open"
            },
            {
              "id": "Q-1",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\",\"spec\":{\"id\":\"SPEC-9100\",\"status\":\"ready\",\"digest\":\"sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb\",\"path\":\"docs/specs/SPEC-9100.md\"},\"profile\":\"feature\",\"status\":\"blocked\",\"findings\":[{\"level\":\"blocked\",\"code\":\"unresolved-frontier-blocker\",\"message\":\"Q-1 is an unresolved blocking frontier question: Question?\",\"ref\":\"Q-1\"},{\"level\":\"blocked\",\"code\":\"unresolved-frontier-blocker\",\"message\":\"Q-2 is an unresolved blocking frontier question: Question?\",\"ref\":\"Q-2\"},{\"level\":\"blocked\",\"code\":\"unresolved-frontier-blocker\",\"message\":\"Q-10 is an unresolved blocking frontier question: Question?\",\"ref\":\"Q-10\"}],\"blocking_questions\":[\"Q-1\",\"Q-2\",\"Q-10\"],\"open_questions\":[],\"accepted_risks\":[],\"authorization\":false,\"frontier\":{\"id\":\"f-edge\",\"digest\":\"sha256:8dcc457c10310315f49c87cb4d3abe20c4bbba1c974656809e910432a2e3050c\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"edge case\"}},\"frontier_blockers\":[\"Q-1\",\"Q-2\",\"Q-10\"]}"
      }
    },
    {
      "name": "apply-digest-of-raw-frontier",
      "target": "apply",
      "args": [
        {
          "schema_version": "1.0.0",
          "producer": {
            "name": "spec-readiness",
            "version": "1.0.0"
          },
          "contract_digest": "sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
          "spec": {
            "id": "SPEC-9100",
            "status": "ready",
            "digest": "sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
            "path": "docs/specs/SPEC-9100.md"
          },
          "profile": "feature",
          "status": "ready",
          "findings": [],
          "blocking_questions": [],
          "open_questions": [],
          "accepted_risks": [],
          "authorization": false
        },
        {
          "schema_version": "1.0.0",
          "id": "f-edge",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "edge case"
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "  How   long?  ",
              "options": [
                "  a  ",
                "b"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open"
            }
          ]
        }
      ],
      "expected": {
        "json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\",\"spec\":{\"id\":\"SPEC-9100\",\"status\":\"ready\",\"digest\":\"sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb\",\"path\":\"docs/specs/SPEC-9100.md\"},\"profile\":\"feature\",\"status\":\"blocked\",\"findings\":[{\"level\":\"blocked\",\"code\":\"unresolved-frontier-blocker\",\"message\":\"Q-1 is an unresolved blocking frontier question: How long?\",\"ref\":\"Q-1\"}],\"blocking_questions\":[\"Q-1\"],\"open_questions\":[],\"accepted_risks\":[],\"authorization\":false,\"frontier\":{\"id\":\"f-edge\",\"digest\":\"sha256:03bc352179065caee1ce9fe0e3baf123a1449acf26c65317b1b44672ae37bcb3\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"edge case\"}},\"frontier_blockers\":[\"Q-1\"]}"
      }
    },
    {
      "name": "apply-specid-option-override",
      "target": "apply",
      "args": [
        {
          "schema_version": "1.0.0",
          "producer": {
            "name": "spec-readiness",
            "version": "1.0.0"
          },
          "contract_digest": "sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
          "spec": {
            "id": "SPEC-9100",
            "status": "ready",
            "digest": "sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
            "path": "docs/specs/SPEC-9100.md"
          },
          "profile": "feature",
          "status": "ready",
          "findings": [],
          "blocking_questions": [],
          "open_questions": [],
          "accepted_risks": [],
          "authorization": false
        },
        {
          "schema_version": "1.0.0",
          "id": "frontier-retention",
          "session_id": "session-retention",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "A blocking retention decision must be resolved before the spec can be ready."
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "How long are exported reports retained?",
              "options": [
                "30 days",
                "1 year"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            },
            {
              "id": "Q-2",
              "question": "Do exports include deleted rows?",
              "options": [
                "yes",
                "no"
              ],
              "blocking": false,
              "depends_on": [
                "Q-1"
              ],
              "disposition": "open",
              "spec_id": "SPEC-9100"
            }
          ]
        },
        {
          "specId": "SPEC-9999"
        }
      ],
      "expected": {
        "json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\",\"spec\":{\"id\":\"SPEC-9100\",\"status\":\"ready\",\"digest\":\"sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb\",\"path\":\"docs/specs/SPEC-9100.md\"},\"profile\":\"feature\",\"status\":\"ready\",\"findings\":[],\"blocking_questions\":[],\"open_questions\":[],\"accepted_risks\":[],\"authorization\":false,\"frontier\":{\"id\":\"frontier-retention\",\"digest\":\"sha256:909676b197fe271d551dff1f6754f2eac9bbc99a253a3fb26e30cd94c620500c\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"A blocking retention decision must be resolved before the spec can be ready.\"}},\"frontier_blockers\":[]}"
      }
    },
    {
      "name": "apply-specid-empty-option",
      "target": "apply",
      "args": [
        {
          "schema_version": "1.0.0",
          "producer": {
            "name": "spec-readiness",
            "version": "1.0.0"
          },
          "contract_digest": "sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
          "spec": {
            "id": "SPEC-9100",
            "status": "ready",
            "digest": "sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
            "path": "docs/specs/SPEC-9100.md"
          },
          "profile": "feature",
          "status": "ready",
          "findings": [],
          "blocking_questions": [],
          "open_questions": [],
          "accepted_risks": [],
          "authorization": false
        },
        {
          "schema_version": "1.0.0",
          "id": "f-edge",
          "persistence": {
            "consequential_unresolved": true,
            "needs_resume": false,
            "justification": "edge case"
          },
          "nodes": [
            {
              "id": "Q-1",
              "question": "Question?",
              "options": [
                "a",
                "b"
              ],
              "blocking": true,
              "depends_on": [],
              "disposition": "open",
              "spec_id": "SPEC-1"
            }
          ]
        },
        {
          "specId": ""
        }
      ],
      "expected": {
        "json": "{\"schema_version\":\"1.0.0\",\"producer\":{\"name\":\"spec-readiness\",\"version\":\"1.0.0\"},\"contract_digest\":\"sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\",\"spec\":{\"id\":\"SPEC-9100\",\"status\":\"ready\",\"digest\":\"sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb\",\"path\":\"docs/specs/SPEC-9100.md\"},\"profile\":\"feature\",\"status\":\"ready\",\"findings\":[],\"blocking_questions\":[],\"open_questions\":[],\"accepted_risks\":[],\"authorization\":false,\"frontier\":{\"id\":\"f-edge\",\"digest\":\"sha256:fb54f94df10f8a6a973352501a4ed1b71d20de763e60abf6615f8c311a08e601\",\"persistence\":{\"consequential_unresolved\":true,\"needs_resume\":false,\"justification\":\"edge case\"}},\"frontier_blockers\":[]}"
      }
    },
    {
      "name": "render-valid",
      "target": "render",
      "args": [
        {
          "ok": true,
          "findings": [],
          "frontier": {
            "schema_version": "1.0.0",
            "producer": {
              "name": "decision-frontier",
              "version": "1.0.0"
            },
            "id": "frontier-retention",
            "session_id": "session-retention",
            "persistence": {
              "consequential_unresolved": true,
              "needs_resume": false,
              "justification": "A blocking retention decision must be resolved before the spec can be ready."
            },
            "nodes": [
              {
                "id": "Q-1",
                "question": "How long are exported reports retained?",
                "options": [
                  "30 days",
                  "1 year"
                ],
                "blocking": true,
                "depends_on": [],
                "disposition": "open",
                "authority": null,
                "answer": null,
                "evidence": [],
                "reason": null,
                "owner": null,
                "scope": null,
                "spec_id": "SPEC-9100"
              },
              {
                "id": "Q-2",
                "question": "Do exports include deleted rows?",
                "options": [
                  "yes",
                  "no"
                ],
                "blocking": false,
                "depends_on": [
                  "Q-1"
                ],
                "disposition": "open",
                "authority": null,
                "answer": null,
                "evidence": [],
                "reason": null,
                "owner": null,
                "scope": null,
                "spec_id": "SPEC-9100"
              }
            ]
          }
        }
      ],
      "expected": {
        "json": "\"DecisionFrontier frontier-retention — OK\\nnodes: 2 | blocking open: Q-1 | open: Q-1, Q-2\\nno findings\\n\"",
        "text": "DecisionFrontier frontier-retention — OK\nnodes: 2 | blocking open: Q-1 | open: Q-1, Q-2\nno findings\n"
      }
    },
    {
      "name": "render-valid-null-frontier",
      "target": "render",
      "args": [
        {
          "ok": true,
          "findings": [],
          "frontier": null
        }
      ],
      "expected": {
        "json": "\"DecisionFrontier ? — OK\\nno findings\\n\"",
        "text": "DecisionFrontier ? — OK\nno findings\n"
      }
    },
    {
      "name": "render-invalid-with-frontier",
      "target": "render",
      "args": [
        {
          "ok": false,
          "findings": [
            {
              "level": "error",
              "code": "missing-justification",
              "path": "persistence.justification",
              "message": "persistence needs a justification"
            }
          ],
          "frontier": {
            "schema_version": "1.0.0",
            "producer": {
              "name": "decision-frontier",
              "version": "1.0.0"
            },
            "id": "frontier-retention",
            "session_id": "session-retention",
            "persistence": {
              "consequential_unresolved": true,
              "needs_resume": false,
              "justification": ""
            },
            "nodes": [
              {
                "id": "Q-1",
                "question": "How long are exported reports retained?",
                "options": [
                  "30 days",
                  "1 year"
                ],
                "blocking": true,
                "depends_on": [],
                "disposition": "open",
                "authority": null,
                "answer": null,
                "evidence": [],
                "reason": null,
                "owner": null,
                "scope": null,
                "spec_id": "SPEC-9100"
              },
              {
                "id": "Q-2",
                "question": "Do exports include deleted rows?",
                "options": [
                  "yes",
                  "no"
                ],
                "blocking": false,
                "depends_on": [
                  "Q-1"
                ],
                "disposition": "open",
                "authority": null,
                "answer": null,
                "evidence": [],
                "reason": null,
                "owner": null,
                "scope": null,
                "spec_id": "SPEC-9100"
              }
            ]
          }
        }
      ],
      "expected": {
        "json": "\"DecisionFrontier frontier-retention — FINDINGS\\nnodes: 2 | blocking open: none | open: none\\n[error] missing-justification persistence.justification — persistence needs a justification\\n\"",
        "text": "DecisionFrontier frontier-retention — FINDINGS\nnodes: 2 | blocking open: none | open: none\n[error] missing-justification persistence.justification — persistence needs a justification\n"
      }
    },
    {
      "name": "render-invalid-malformed-frontier",
      "target": "render",
      "args": [
        {
          "ok": false,
          "findings": [
            {
              "level": "error",
              "code": "malformed-frontier",
              "path": "frontier",
              "message": "DecisionFrontier must be an object"
            }
          ],
          "frontier": null
        }
      ],
      "expected": {
        "json": "\"DecisionFrontier ? — FINDINGS\\n[error] malformed-frontier frontier — DecisionFrontier must be an object\\n\"",
        "text": "DecisionFrontier ? — FINDINGS\n[error] malformed-frontier frontier — DecisionFrontier must be an object\n"
      }
    },
    {
      "name": "render-readiness-and-frontier",
      "target": "render",
      "args": [
        {
          "ok": true,
          "findings": [],
          "frontier": {
            "schema_version": "1.0.0",
            "producer": {
              "name": "decision-frontier",
              "version": "1.0.0"
            },
            "id": "frontier-retention",
            "session_id": "session-retention",
            "persistence": {
              "consequential_unresolved": true,
              "needs_resume": false,
              "justification": "A blocking retention decision must be resolved before the spec can be ready."
            },
            "nodes": [
              {
                "id": "Q-1",
                "question": "How long are exported reports retained?",
                "options": [
                  "30 days",
                  "1 year"
                ],
                "blocking": true,
                "depends_on": [],
                "disposition": "open",
                "authority": null,
                "answer": null,
                "evidence": [],
                "reason": null,
                "owner": null,
                "scope": null,
                "spec_id": "SPEC-9100"
              },
              {
                "id": "Q-2",
                "question": "Do exports include deleted rows?",
                "options": [
                  "yes",
                  "no"
                ],
                "blocking": false,
                "depends_on": [
                  "Q-1"
                ],
                "disposition": "open",
                "authority": null,
                "answer": null,
                "evidence": [],
                "reason": null,
                "owner": null,
                "scope": null,
                "spec_id": "SPEC-9100"
              }
            ]
          },
          "readiness": {
            "schema_version": "1.0.0",
            "producer": {
              "name": "spec-readiness",
              "version": "1.0.0"
            },
            "contract_digest": "sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
            "spec": {
              "id": "SPEC-9100",
              "status": "ready",
              "digest": "sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
              "path": "docs/specs/SPEC-9100.md"
            },
            "profile": "feature",
            "status": "blocked",
            "findings": [
              {
                "level": "blocked",
                "code": "unresolved-frontier-blocker",
                "message": "Q-1 is an unresolved blocking frontier question: How long are exported reports retained?",
                "ref": "Q-1"
              }
            ],
            "blocking_questions": [
              "Q-1"
            ],
            "open_questions": [],
            "accepted_risks": [],
            "authorization": false,
            "frontier": {
              "id": "frontier-retention",
              "digest": "sha256:909676b197fe271d551dff1f6754f2eac9bbc99a253a3fb26e30cd94c620500c",
              "persistence": {
                "consequential_unresolved": true,
                "needs_resume": false,
                "justification": "A blocking retention decision must be resolved before the spec can be ready."
              }
            },
            "frontier_blockers": [
              "Q-1"
            ]
          }
        }
      ],
      "expected": {
        "json": "\"DecisionFrontier frontier-retention — OK\\nnodes: 2 | blocking open: Q-1 | open: Q-1, Q-2\\nreadiness: blocked | frontier blockers: Q-1\\nno findings\\n\"",
        "text": "DecisionFrontier frontier-retention — OK\nnodes: 2 | blocking open: Q-1 | open: Q-1, Q-2\nreadiness: blocked | frontier blockers: Q-1\nno findings\n"
      }
    },
    {
      "name": "render-readiness-only",
      "target": "render",
      "args": [
        {
          "ok": true,
          "findings": [],
          "readiness": {
            "schema_version": "1.0.0",
            "producer": {
              "name": "spec-readiness",
              "version": "1.0.0"
            },
            "contract_digest": "sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
            "spec": {
              "id": "SPEC-9100",
              "status": "ready",
              "digest": "sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
              "path": "docs/specs/SPEC-9100.md"
            },
            "profile": "feature",
            "status": "blocked",
            "findings": [
              {
                "level": "blocked",
                "code": "unresolved-frontier-blocker",
                "message": "Q-1 is an unresolved blocking frontier question: How long are exported reports retained?",
                "ref": "Q-1"
              }
            ],
            "blocking_questions": [
              "Q-1"
            ],
            "open_questions": [],
            "accepted_risks": [],
            "authorization": false,
            "frontier": {
              "id": "frontier-retention",
              "digest": "sha256:909676b197fe271d551dff1f6754f2eac9bbc99a253a3fb26e30cd94c620500c",
              "persistence": {
                "consequential_unresolved": true,
                "needs_resume": false,
                "justification": "A blocking retention decision must be resolved before the spec can be ready."
              }
            },
            "frontier_blockers": [
              "Q-1"
            ]
          }
        }
      ],
      "expected": {
        "json": "\"DecisionFrontier ? — OK\\nreadiness: blocked | frontier blockers: Q-1\\nno findings\\n\"",
        "text": "DecisionFrontier ? — OK\nreadiness: blocked | frontier blockers: Q-1\nno findings\n"
      }
    },
    {
      "name": "render-no-findings-no-frontier",
      "target": "render",
      "args": [
        {
          "ok": true,
          "findings": []
        }
      ],
      "expected": {
        "json": "\"DecisionFrontier ? — OK\\nno findings\\n\"",
        "text": "DecisionFrontier ? — OK\nno findings\n"
      }
    },
    {
      "name": "render-readiness-blockers-none",
      "target": "render",
      "args": [
        {
          "ok": true,
          "findings": [],
          "readiness": {
            "status": "ready"
          }
        }
      ],
      "expected": {
        "json": "\"DecisionFrontier ? — OK\\nreadiness: ready | frontier blockers: none\\nno findings\\n\"",
        "text": "DecisionFrontier ? — OK\nreadiness: ready | frontier blockers: none\nno findings\n"
      }
    },
    {
      "name": "render-findings-string",
      "target": "render",
      "args": [
        {
          "ok": true,
          "findings": "ab",
          "frontier": null
        }
      ],
      "expected": {
        "json": "\"DecisionFrontier ? — OK\\n[undefined] undefined undefined — undefined\\n[undefined] undefined undefined — undefined\\n\"",
        "text": "DecisionFrontier ? — OK\n[undefined] undefined undefined — undefined\n[undefined] undefined undefined — undefined\n"
      }
    },
    {
      "name": "render-empty-object",
      "target": "render",
      "args": [
        {}
      ],
      "expected": {
        "throws": "TypeError: result.findings is not iterable"
      }
    },
    {
      "name": "render-undefined",
      "target": "render",
      "args": [
        {
          "__undefined__": true
        }
      ],
      "expected": {
        "throws": "TypeError: Cannot read properties of undefined (reading 'frontier')"
      }
    },
    {
      "name": "render-null",
      "target": "render",
      "args": [
        null
      ],
      "expected": {
        "throws": "TypeError: Cannot read properties of null (reading 'frontier')"
      }
    },
    {
      "name": "render-missing-findings",
      "target": "render",
      "args": [
        {
          "ok": true,
          "frontier": {
            "schema_version": "1.0.0",
            "producer": {
              "name": "decision-frontier",
              "version": "1.0.0"
            },
            "id": "frontier-retention",
            "session_id": "session-retention",
            "persistence": {
              "consequential_unresolved": true,
              "needs_resume": false,
              "justification": "A blocking retention decision must be resolved before the spec can be ready."
            },
            "nodes": [
              {
                "id": "Q-1",
                "question": "How long are exported reports retained?",
                "options": [
                  "30 days",
                  "1 year"
                ],
                "blocking": true,
                "depends_on": [],
                "disposition": "open",
                "authority": null,
                "answer": null,
                "evidence": [],
                "reason": null,
                "owner": null,
                "scope": null,
                "spec_id": "SPEC-9100"
              },
              {
                "id": "Q-2",
                "question": "Do exports include deleted rows?",
                "options": [
                  "yes",
                  "no"
                ],
                "blocking": false,
                "depends_on": [
                  "Q-1"
                ],
                "disposition": "open",
                "authority": null,
                "answer": null,
                "evidence": [],
                "reason": null,
                "owner": null,
                "scope": null,
                "spec_id": "SPEC-9100"
              }
            ]
          }
        }
      ],
      "expected": {
        "throws": "TypeError: result.findings is not iterable"
      }
    }
  ]
}

const EXPORT_NAMES = [
  "SCHEMA_VERSION",
  "PRODUCER",
  "DISPOSITIONS",
  "shouldPersistFrontier",
  "validateDecisionFrontier",
  "projectUnresolvedQuestions",
  "applyFrontierToReadiness",
  "renderDecisionFrontier",
]

const FROZEN_HASHES = {
  "scripts/lib/fixtures/decision-frontiers.json":
    "3360e5f650bf0a6b54afb10679ecba6140b0b887c855c4b90bcc812cecf950d4",
  "scripts/lib/decision-frontier.test.mjs":
    "afa23cf52b55780827190f488e0eaeabf35a159bfb4a36bf968df9da426ba2ae",
  "scripts/decision-frontier.mjs":
    "5217210e6f56c893366b9203a52e97e91ea24ba5c621a18c3b81d3cacfc95b55",
  "scripts/lib/evidence-contract.mjs":
    "871f49fb80ffffad745e0dd8c914c7363af0765e246f74c29203c664be83c3dc",
  "src/capabilities/evidence/contract.ts":
    "ea228740ade4d3716c236c6f2162bfa0000eff5e60da3de4c9d90359e2654409",
}

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(HERE, "../..")
const TYPED_PATH = join(REPO, "src/capabilities/decisions/decision-frontier.ts")
const WRAPPER_PATH = join(HERE, "decision-frontier.mjs")

const clone = (value) => JSON.parse(JSON.stringify(value))
const sha256File = (path) => createHash("sha256").update(readFileSync(path)).digest("hex")
const fixture = () => JSON.parse(readFileSync(join(HERE, "fixtures/decision-frontiers.json"), "utf8"))
const stripComments = (source) =>
  source
    .split("\n")
    .filter((line) => !/^\s*\/\//.test(line))
    .join("\n")

function revive(value) {
  if (Array.isArray(value)) return value.map(revive)
  if (value !== null && typeof value === "object") {
    if (value.__undefined__ === true) return undefined
    const out = {}
    for (const [key, item] of Object.entries(value)) out[key] = revive(item)
    return out
  }
  return value
}

function observe(fn) {
  try {
    const value = fn()
    return { value, json: JSON.stringify(value), text: typeof value === "string" ? value : undefined }
  } catch (error) {
    return { error }
  }
}

function outcomeKey(observed) {
  if (observed.error) return `throw:${observed.error.name}:${observed.error.message}`
  return `value:${observed.json}`
}

function assertExpected(expected, observed, label) {
  if (expected.throws !== undefined) {
    if (!(observed.error instanceof Error)) throw new Error(`oracle drift for ${label}: expected throw`)
    const actual = `${observed.error.name}: ${observed.error.message}`
    if (actual !== expected.throws) throw new Error(`oracle drift for ${label}: ${actual}`)
    return
  }
  if (observed.error) throw new Error(`oracle drift for ${label}: unexpected throw ${observed.error.message}`)
  if (observed.json !== expected.json) throw new Error(`oracle drift for ${label}: json`)
  if (expected.text !== undefined && observed.value !== expected.text) {
    throw new Error(`oracle drift for ${label}: text`)
  }
}

function invoke(target, entry, args) {
  if (entry.target === "shouldPersist") return target.shouldPersistFrontier(...args)
  if (entry.target === "validate") return target.validateDecisionFrontier(...args)
  if (entry.target === "project") return target.projectUnresolvedQuestions(...args)
  if (entry.target === "apply") return target.applyFrontierToReadiness(...args)
  return target.renderDecisionFrontier(...args)
}

test("wrapper re-exports the strict TypeScript owner with all eight exports, values and identities", () => {
  assert.deepEqual(Object.keys(wrapper).sort(), [...EXPORT_NAMES].sort())
  assert.deepEqual(Object.keys(typed).sort(), [...EXPORT_NAMES].sort())
  for (const name of EXPORT_NAMES) {
    assert.equal(wrapper[name], typed[name], `${name} identity`)
  }
  assert.equal(wrapper.SCHEMA_VERSION, "1.0.0")
  assert.equal(typed.SCHEMA_VERSION, "1.0.0")
  assert.deepEqual({ ...wrapper.PRODUCER }, { name: "decision-frontier", version: "1.0.0" })
  assert.deepEqual([...wrapper.DISPOSITIONS], ["open", "resolved", "deferred", "accepted_risk"])
  for (const value of [wrapper.PRODUCER, wrapper.DISPOSITIONS, typed.PRODUCER, typed.DISPOSITIONS]) {
    assert.equal(Object.isFrozen(value), true)
  }
  for (const target of [wrapper, typed]) {
    assert.deepEqual(
      [
        target.shouldPersistFrontier.length,
        target.validateDecisionFrontier.length,
        target.projectUnresolvedQuestions.length,
        target.applyFrontierToReadiness.length,
        target.renderDecisionFrontier.length,
      ],
      [0, 1, 1, 2, 1],
    )
  }
  const wrapperSource = readFileSync(WRAPPER_PATH, "utf8")
  const code = stripComments(wrapperSource)
    .split("\n")
    .filter((line) => line.trim() !== "")
    .join("\n")
  assert.match(
    code,
    /^export \{\n[\s\S]*\n\} from "\.\.\/\.\.\/src\/capabilities\/decisions\/decision-frontier\.ts"$/,
    "wrapper is one re-export statement with no implementation",
  )
  assert.doesNotMatch(code, /\b(?:import|function|class|const|let|var|async|await|new)\b/)
  assert.doesNotMatch(code, /[=`]|=>/)
  assert.doesNotMatch(code, /scripts\/lib/)
  const reexported = [...code.matchAll(/^\s*([A-Za-z0-9_]+),?$/gm)].map((match) => match[1])
  assert.deepEqual(reexported, EXPORT_NAMES)
  const imports = [...code.matchAll(/from\s+"([^"]+)"/g)].map((match) => match[1])
  assert.deepEqual(imports, ["../../src/capabilities/decisions/decision-frontier.ts"])
})

test("frozen fixture, existing test, CLI and shared hashes match the captured baseline", () => {
  for (const [relativePath, expected] of Object.entries(FROZEN_HASHES)) {
    assert.equal(sha256File(join(REPO, relativePath)), expected, relativePath)
  }
  const data = fixture()
  assert.equal(data.schema_version, "1.0.0")
  assert.equal(data.validation_cases.length, 25)
  assert.equal(data.projection_cases.length, 4)
  assert.equal(data.readiness_cases.length, 6)
  assert.equal(ORACLE.validation_oracles.length, 25)
  assert.equal(ORACLE.projection_oracles.length, 4)
  assert.equal(ORACLE.readiness_oracles.length, 6)
  assert.equal(ORACLE.edge_oracles.length, 107)
  assert.equal(ORACLE.captured_from, "974ad02faad5531d22e1ab0fe3f93f56914ff19c")
  assert.equal(
    ORACLE.captured_from_file_sha256,
    "ea5280409600e82e5d668cbd141488d43d18873c3a6cef92372198d5cc95197b",
  )
  assert.notEqual(sha256File(WRAPPER_PATH), ORACLE.captured_from_file_sha256)
  assert.deepEqual(
    {
      SCHEMA_VERSION: wrapper.SCHEMA_VERSION,
      PRODUCER: { ...wrapper.PRODUCER },
      DISPOSITIONS: [...wrapper.DISPOSITIONS],
    },
    ORACLE.constants,
  )
  assert.deepEqual(
    data.validation_cases.map((item) => item.name),
    ORACLE.validation_oracles.map((item) => item.name),
  )
  assert.deepEqual(
    data.projection_cases.map((item) => item.name),
    ORACLE.projection_oracles.map((item) => item.name),
  )
  assert.deepEqual(
    data.readiness_cases.map((item) => item.name),
    ORACLE.readiness_oracles.map((item) => item.name),
  )
})

test("all 25 frozen validation cases match the captured oracle and wrapper/typed parity", () => {
  for (const item of fixture().validation_cases) {
    const expected = ORACLE.validation_oracles.find((entry) => entry.name === item.name).expected
    const before = clone(item.frontier)
    const fromWrapper = observe(() => wrapper.validateDecisionFrontier(item.frontier))
    const fromTyped = observe(() => typed.validateDecisionFrontier(item.frontier))
    assertExpected(expected, fromWrapper, `${item.name} wrapper`)
    assertExpected(expected, fromTyped, `${item.name} typed`)
    assert.equal(fromWrapper.json, fromTyped.json, `${item.name} parity`)
    assert.deepEqual(item.frontier, before, `${item.name} no mutation`)
    const codes = JSON.parse(fromWrapper.json).findings.map((finding) => finding.code)
    for (const code of item.expected.codes) assert.ok(codes.includes(code), `${item.name}: ${code}`)
  }
})

test("all 4 frozen projection cases match the captured oracle and wrapper/typed parity", () => {
  for (const item of fixture().projection_cases) {
    const expected = ORACLE.projection_oracles.find((entry) => entry.name === item.name).expected
    const before = clone(item.frontier)
    const fromWrapper = observe(() => wrapper.projectUnresolvedQuestions(item.frontier))
    const fromTyped = observe(() => typed.projectUnresolvedQuestions(item.frontier))
    assertExpected(expected, fromWrapper, `${item.name} wrapper`)
    assertExpected(expected, fromTyped, `${item.name} typed`)
    assert.equal(fromWrapper.json, fromTyped.json, `${item.name} parity`)
    assert.deepEqual(item.frontier, before, `${item.name} no mutation`)
  }
})

test("all 6 frozen readiness cases match the captured oracle and wrapper/typed parity", () => {
  for (const item of fixture().readiness_cases) {
    const expected = ORACLE.readiness_oracles.find((entry) => entry.name === item.name).expected
    const readinessBefore = clone(item.readiness)
    const frontierBefore = clone(item.frontier)
    const fromWrapper = observe(() =>
      wrapper.applyFrontierToReadiness(item.readiness, item.frontier, { specId: item.specId }),
    )
    const fromTyped = observe(() =>
      typed.applyFrontierToReadiness(item.readiness, item.frontier, { specId: item.specId }),
    )
    assertExpected(expected, fromWrapper, `${item.name} wrapper`)
    assertExpected(expected, fromTyped, `${item.name} typed`)
    assert.equal(fromWrapper.json, fromTyped.json, `${item.name} parity`)
    assert.equal(JSON.stringify(item.readiness), JSON.stringify(readinessBefore), `${item.name} readiness bytes`)
    assert.deepEqual(item.frontier, frontierBefore, `${item.name} frontier no mutation`)
    const output = JSON.parse(fromWrapper.json)
    assert.equal(output.authorization, false, `${item.name} authorization`)
    assert.match(output.frontier.digest, /^sha256:[a-f0-9]{64}$/)
  }
})

test("captured malformed, edge, throw and renderer cases match wrapper and typed behavior", () => {
  for (const entry of ORACLE.edge_oracles) {
    const wrapperArgs = entry.args.map(revive)
    const typedArgs = entry.args.map(revive)
    const wrapperBefore = structuredClone(wrapperArgs)
    const typedBefore = structuredClone(typedArgs)
    const fromWrapper = observe(() => invoke(wrapper, entry, wrapperArgs))
    const fromTyped = observe(() => invoke(typed, entry, typedArgs))
    assertExpected(entry.expected, fromWrapper, `${entry.name} wrapper`)
    assertExpected(entry.expected, fromTyped, `${entry.name} typed`)
    assert.equal(outcomeKey(fromWrapper), outcomeKey(fromTyped), `${entry.name} parity`)
    assert.deepEqual(wrapperArgs, wrapperBefore, `${entry.name} wrapper no mutation`)
    assert.deepEqual(typedArgs, typedBefore, `${entry.name} typed no mutation`)
  }
})

test("repeated invocation is deterministic across frozen and edge inputs", () => {
  const data = fixture()
  for (const item of data.validation_cases) {
    const first = observe(() => wrapper.validateDecisionFrontier(item.frontier))
    const second = observe(() => typed.validateDecisionFrontier(item.frontier))
    assert.equal(outcomeKey(first), outcomeKey(second), `${item.name} validation determinism`)
  }
  for (const item of data.projection_cases) {
    const first = observe(() => wrapper.projectUnresolvedQuestions(item.frontier))
    const second = observe(() => typed.projectUnresolvedQuestions(item.frontier))
    assert.equal(outcomeKey(first), outcomeKey(second), `${item.name} projection determinism`)
  }
  for (const item of data.readiness_cases) {
    const first = observe(() =>
      wrapper.applyFrontierToReadiness(item.readiness, item.frontier, { specId: item.specId }),
    )
    const second = observe(() =>
      typed.applyFrontierToReadiness(item.readiness, item.frontier, { specId: item.specId }),
    )
    assert.equal(outcomeKey(first), outcomeKey(second), `${item.name} readiness determinism`)
  }
  for (const entry of ORACLE.edge_oracles) {
    const first = observe(() => invoke(wrapper, entry, entry.args.map(revive)))
    const second = observe(() => invoke(typed, entry, entry.args.map(revive)))
    assert.equal(outcomeKey(first), outcomeKey(second), `${entry.name} edge determinism`)
  }
})

test("deliberate oracle drift is rejected by the evidence comparator", () => {
  const item = fixture().validation_cases[0]
  const expected = ORACLE.validation_oracles.find((entry) => entry.name === item.name).expected
  const actual = observe(() => wrapper.validateDecisionFrontier(item.frontier))
  assert.doesNotThrow(() => assertExpected(expected, actual, item.name))
  assert.throws(
    () => assertExpected({ ...expected, json: `${expected.json}drift` }, actual, item.name),
    /oracle drift for valid-open: json/,
  )
  assert.throws(
    () => assertExpected({ throws: "TypeError: drift" }, actual, item.name),
    /oracle drift for valid-open: expected throw/,
  )
})

test("typed source is pure: deterministic imports only, no cycles, no effects and no forbidden tokens", () => {
  const source = readFileSync(TYPED_PATH, "utf8")
  const code = stripComments(source)
  const specifiers = [...code.matchAll(/import\s+[^;]*?from\s+"([^"]+)"/g)].map((match) => match[1])
  assert.deepEqual(specifiers.slice().sort(), ["../evidence/contract.ts", "node:crypto"])
  assert.doesNotMatch(code, /\bimport\s*\(/)
  assert.doesNotMatch(code, /\brequire\s*\(/)
  assert.doesNotMatch(code, /scripts\/lib/)

  const forbiddenEffects = [
    /\bnode:(?:fs|fs\/promises|child_process|worker_threads|cluster|dgram|net|tls|http|http2|https|dns|os|process|readline|repl|vm|v8|inspector|async_hooks|diagnostics_channel|perf_hooks|timers|timers\/promises|module|wasi|sqlite|test|assert)\b/,
    /\bprocess\./,
    /\bDate\b/,
    /\bMath\.random\b/,
    /\bperformance\b/,
    /\b(?:fetch|XMLHttpRequest|WebSocket)\b/,
    /\b(?:setTimeout|setInterval|setImmediate)\b/,
    /\b(?:writeFile|appendFile|createWriteStream|mkdirSync|rmSync|unlinkSync|renameSync)\b/,
    /\b(?:spawn|spawnSync|execFile|execFileSync|execSync)\b/,
    /\b(?:openai|anthropic|ollama|modelProvider)\b/i,
  ]
  for (const pattern of forbiddenEffects) {
    assert.doesNotMatch(code, pattern, `forbidden effect ${pattern}`)
  }

  const forbiddenTokens = [
    new RegExp("\\b" + "a" + "ny\\b"),
    new RegExp("\\b" + "a" + "s\\s+[A-Za-z_][A-Za-z0-9_]*\\b"),
    new RegExp("[A-Za-z0-9_" + "\\)" + "\\]]" + "!" + "(?!=)"),
    new RegExp("@" + "ts-" + "ignore"),
    new RegExp("@" + "ts-" + "expect-" + "error"),
    new RegExp("@" + "ts-" + "nocheck"),
  ]
  for (const pattern of forbiddenTokens) {
    assert.doesNotMatch(code, pattern, `forbidden token ${pattern}`)
    assert.doesNotMatch(source, pattern, `forbidden token in comments ${pattern}`)
  }

  const resolveLocal = (fromFile, specifier) => resolve(dirname(fromFile), specifier)
  const localImports = (file) =>
    [...stripComments(readFileSync(file, "utf8")).matchAll(/from\s+"([^"]+)"/g)]
      .map((match) => match[1])
      .filter((specifier) => specifier.startsWith("."))
      .map((specifier) => resolveLocal(file, specifier))
  const state = new Map()
  const visited = new Set()
  const visit = (file, trail) => {
    if (state.get(file) === "gray") throw new Error(`import cycle: ${[...trail, file].join(" -> ")}`)
    if (state.get(file) === "black") return
    state.set(file, "gray")
    visited.add(file)
    for (const next of localImports(file)) visit(next, [...trail, file])
    state.set(file, "black")
  }
  visit(TYPED_PATH, [])
  assert.deepEqual(
    [...visited].sort(),
    [
      join(REPO, "src/capabilities/decisions/decision-frontier.ts"),
      join(REPO, "src/capabilities/evidence/contract.ts"),
    ].sort(),
  )
})

test("read-only CLI JSON and text output match the typed owner without writes", () => {
  const data = fixture()
  const item = data.validation_cases.find((entry) => entry.name === "valid-open")
  const dir = mkdtempSync(join(tmpdir(), "decision-frontier-typed-"))
  try {
    const frontierPath = join(dir, "frontier.json")
    writeFileSync(frontierPath, JSON.stringify(item.frontier, null, 2))
    const before = readFileSync(frontierPath, "utf8")
    const entriesBefore = readdirSync(dir).sort()
    const env = { ...process.env, LC_ALL: "C", TZ: "UTC" }
    const cli = join(REPO, "scripts", "decision-frontier.mjs")
    const jsonRun = spawnSync(process.execPath, [cli, "--frontier", frontierPath, "--json"], {
      cwd: dir,
      encoding: "utf8",
      env,
    })
    assert.equal(jsonRun.status, 0, jsonRun.stderr)
    const checked = typed.validateDecisionFrontier(item.frontier)
    const projection = typed.projectUnresolvedQuestions(checked.frontier)
    const expectedResult = {
      ok: checked.ok,
      findings: checked.findings,
      frontier: checked.frontier,
      open_questions: projection.open_questions,
    }
    assert.equal(JSON.stringify(JSON.parse(jsonRun.stdout)), JSON.stringify(expectedResult))
    const textRun = spawnSync(process.execPath, [cli, "--frontier", frontierPath], {
      cwd: dir,
      encoding: "utf8",
      env,
    })
    assert.equal(textRun.status, 0, textRun.stderr)
    assert.equal(textRun.stdout, typed.renderDecisionFrontier(expectedResult))
    const invalidItem = data.validation_cases.find((entry) => entry.name === "persistence-not-warranted")
    const invalidPath = join(dir, "invalid.json")
    writeFileSync(invalidPath, JSON.stringify(invalidItem.frontier, null, 2))
    const invalidRun = spawnSync(process.execPath, [cli, "--frontier", invalidPath], {
      cwd: dir,
      encoding: "utf8",
      env,
    })
    assert.equal(invalidRun.status, 1)
    const invalidChecked = typed.validateDecisionFrontier(invalidItem.frontier)
    assert.equal(invalidRun.stdout, typed.renderDecisionFrontier({ ...invalidChecked, open_questions: null }))
    assert.equal(readFileSync(frontierPath, "utf8"), before)
    assert.deepEqual(readdirSync(dir).sort(), [...entriesBefore, "invalid.json"].sort())
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
